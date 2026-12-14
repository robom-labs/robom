// 동 자료(REVISION §62-A ②, 19-D1): 동 찾기 목록 + 시·군·구마다 동 경계 파일. build-region-shapes.mjs 의 짝.
// 원본: 통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor ver20261001
//       (커밋 3bc00489b76696db864bdbea4b19985cdfa8b403 · 2026-10-17 · CC BY 4.0) — scripts/lib/dong-source.mjs 의 SOURCE(sha256 확인)
// 받기: curl -fL -o HangJeongDong_ver20261001.geojson https://raw.githubusercontent.com/vuski/admdongkor/3bc00489b76696db864bdbea4b19985cdfa8b403/ver20261001/HangJeongDong_ver20261001.geojson
// 쓰는 법: node scripts/build-dong-shapes.mjs <원본.geojson> [--tol 10] [--out <site 폴더>]
//   → public/geo/dongs-v1.json      동 찾기 목록(찾기 칸을 처음 누를 때 받음)
//     public/geo/dong/<코드>.json   시·군·구 하나의 동 경계(현재 위치를 찾을 때 그 구 하나만 받음)
//     lib/dong-files.ts             동네 열쇠 → 경계 파일 코드
// 1) 같은 이름에 번호만 다른 행정동을 한 동으로 묶는다(scripts/lib/dong-merge.mjs 규칙 · 이름을 지어내지 않음).
// 2) 전국 행정동 테두리를 이웃과 나누는 "변 조각"(갈림점에서 갈림점까지)으로 자르고, 조각마다 한 번만 약 tol m 로 줄인 뒤
//    (Douglas-Peucker, 선분까지 거리 · scripts/lib/shared-borders.mjs) 묶음 안쪽 변을 지운다. 이웃 동이 같은 선을 쓰므로
//    줄인 뒤에도 틈 · 겹침이 없고, 같은 방법으로 만든 시·군·구 경계(build-region-shapes.mjs)와도 선이 겹친다.
// 3) 동마다 가운데 점 = 줄인 경계 안에서 테두리와 가장 먼 점(묶음의 가운데).
// 동 이름은 공개 자료 파일(public/geo)에만 둔다 — 화면 글(check-copy 가 세는 data/)이 아니다.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { aliasesOf } from "./lib/dong-merge.mjs";
import { loadSource, Q, SOURCE } from "./lib/dong-source.mjs";
import { dissolve, simplifyShared } from "./lib/shared-borders.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const src = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!src) { console.error("원본 geojson 경로를 주세요"); process.exit(1); }
const TOL = Number(opt("--tol", "10")); // 미터 — 20m 보다 동 경계 0~50m 점 정답률이 1%p 높고 파일은 1KB(gzip) 남짓 큼(PR 글의 표)
const OUT = resolve(opt("--out", resolve(here, "..")));

const M_PER_UNIT = 1.11195; // 1e-5도(위도) ≈ 1.11195m
const { groups, dongCount, keys } = loadSource(src);
const lost = groups.reduce((s, g) => s + g.lostEdges, 0);
if (lost) throw new Error(`묶음 경계 잇기에서 변 ${lost}개를 잃었어요`);

// ── 2) 원래 행정동 테두리를 이웃과 나누는 변 조각마다 한 번 줄인 뒤(scripts/lib/shared-borders.mjs), 묶음마다 안쪽 변을 지운다 ──
// 시·군·구 경계(build-region-shapes.mjs)도 같은 원본 · 같은 폭으로 같은 조각을 줄이므로 두 파일의 선이 겹친다.
const open = (ring) => ring.slice(0, -1); // 닫는 점 뺀 꼴
const allRaw = [];
const owner = [];
groups.forEach((g, gi) => { for (const r of g.raw) { allRaw.push(r); owner.push(gi); } });
const { rings: simpleRaw, stats } = simplifyShared(allRaw, TOL);
const perGroup = groups.map(() => []);
simpleRaw.forEach((r, i) => perGroup[owner[i]].push(r));
let lostAfter = 0;
const simplified = perGroup.map((rings, gi) => {
  let out = rings;
  if (groups[gi].members.length > 1) { const d = dissolve(rings); out = d.rings; lostAfter += d.lostEdges; }
  return out.map(open).filter((r) => r.length >= 3);
});
if (lostAfter) throw new Error(`줄인 뒤 묶음 경계 잇기에서 변 ${lostAfter}개를 잃었어요`);

/** 점 p 에서 선분 ab 까지 거리(m). 경도는 cos(위도) 배율. */
function segDist(p, a, b, kx) {
  const ay = a[0] * M_PER_UNIT, ax = a[1] * M_PER_UNIT * kx;
  const by = b[0] * M_PER_UNIT - ay, bx = b[1] * M_PER_UNIT * kx - ax;
  const py = p[0] * M_PER_UNIT - ay, px = p[1] * M_PER_UNIT * kx - ax;
  const len = by * by + bx * bx;
  const t = len ? Math.max(0, Math.min(1, (py * by + px * bx) / len)) : 0;
  return Math.hypot(py - t * by, px - t * bx);
}

// ── 3) 가운데 점: 줄인 경계 안에서 테두리와 가장 먼 점 ─────────────────────────────────────
function insideInt(rings, y, x) {
  let hit = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [yi, xi] = r[i], [yj, xj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
function edgeDist(rings, y, x, kx) {
  let best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const d = segDist([y, x], r[j], r[i], kx);
    if (d < best) best = d;
  }
  return best;
}
function centerOf(rings) {
  let minY = Infinity, minX = Infinity, maxY = -Infinity, maxX = -Infinity;
  for (const r of rings) for (const [y, x] of r) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  const kx = Math.cos(((minY + maxY) / 2 / Q) * Math.PI / 180);
  let best = null, bestD = -1;
  const N = 24;
  let cy = (maxY - minY) / N, cx = (maxX - minX) / N;
  const tryAt = (y, x) => { if (insideInt(rings, y, x)) { const d = edgeDist(rings, y, x, kx); if (d > bestD) { bestD = d; best = [y, x]; } } };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) tryAt(minY + i * cy, minX + j * cx);
  if (!best) {
    // 아주 가는 꼴: 가장 큰 고리의 가운데 위도로 가로선을 긋고 가장 긴 안쪽 구간의 가운데
    const big = rings.reduce((a, r) => (r.length > a.length ? r : a));
    const y = (Math.min(...big.map((p) => p[0])) + Math.max(...big.map((p) => p[0]))) / 2;
    const xs = [];
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [yi, xi] = r[i], [yj, xj] = r[j];
      if ((yi > y) !== (yj > y)) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    let w = -1;
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > w) { w = xs[i + 1] - xs[i]; best = [y, (xs[i] + xs[i + 1]) / 2]; }
    return best.map(Math.round);
  }
  for (let round = 0; round < 4; round++) {
    const [by, bx] = best;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) tryAt(by + (i * cy) / 4, bx + (j * cx) / 4);
    cy /= 4; cx /= 4;
  }
  return best;
}
/** 가운데 점을 1e-4도(약 11m)로 맞춘다 — 찾기 목록과 경계 파일이 같은 값을 쓴다. 맞춘 점이 밖으로 나가면 그대로 둔다. */
function roundCenter(rings, p) {
  const r = [Math.round(p[0] / 10) * 10, Math.round(p[1] / 10) * 10];
  return insideInt(rings, r[0], r[1]) ? r : p.map(Math.round);
}

// ── 쓰기 ─────────────────────────────────────────────────────────────────────────────────
const credit = `${SOURCE.name} · ${SOURCE.version}(커밋 ${SOURCE.commit.slice(0, 7)}, ${SOURCE.commitDate}) · 로봄이 번호 동을 묶고 약 ${TOL}m 로 단순화`;
const byKey = new Map();
groups.forEach((g, i) => {
  g.simple = simplified[i];
  g.center = roundCenter(g.simple, centerOf(g.simple));
  if (!byKey.has(g.key)) byKey.set(g.key, []);
  byKey.get(g.key).push(g);
});
const missing = [...keys].filter((k) => !byKey.has(k));
if (missing.length) throw new Error(`동이 없는 동네: ${missing.join(", ")}`);

// 경계 파일 이름: 시·군·구 코드 5자리(일반구가 있는 시는 시 코드 — 수원시 41110). 코드가 겹치는 곳(제주 애월읍 = 제주시 안)은 그 동네의 가장 작은 행정동 코드.
const fileOf = new Map();
const used = new Set();
const orderedKeys = [...keys].sort((a, b) => {
  const city = (k) => byKey.get(k)[0].sggName.split(" ")[0] === k.split(" ")[1] ? 0 : 1;
  return city(a) - city(b) || a.localeCompare(b);
});
for (const key of orderedKeys) {
  const sggs = new Set(byKey.get(key).map((g) => g.sgg));
  const codes = sggs.size === 1 ? sggs : new Set([...sggs].map((c) => `${c.slice(0, 4)}0`));
  if (codes.size !== 1) throw new Error(`${key} 의 코드가 하나가 아니에요: ${[...codes]}`);
  let code = [...codes][0];
  if (used.has(code)) code = byKey.get(key).map((g) => g.id).sort()[0];
  used.add(code);
  fileOf.set(key, code);
}

const dongDir = resolve(OUT, "public/geo/dong");
mkdirSync(dongDir, { recursive: true });
for (const f of readdirSync(dongDir)) if (f.endsWith(".json")) rmSync(resolve(dongDir, f));
const sizes = [];
let pts = 0;
for (const key of [...keys].sort()) {
  const list = byKey.get(key).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const d = list.map((g) => [g.id, g.name, g.center[0], g.center[1], g.simple.map((r) => {
    pts += r.length;
    const flat = [];
    let py = 0, px = 0;
    for (const [y, x] of r) { flat.push(y - py, x - px); py = y; px = x; }
    return flat;
  })]);
  const body = JSON.stringify({ v: 1, q: Q, key, tol: TOL, credit, d });
  writeFileSync(resolve(dongDir, `${fileOf.get(key)}.json`), body);
  sizes.push([key, fileOf.get(key), Buffer.byteLength(body)]);
}

// 동 찾기 목록: sgg = [동네 열쇠, 시·군·구 이름, 시·군·구 코드], d = [id, 이름, sgg 번호, 위도, 경도, 별칭[], 묶인 다른 코드[]]
const sggRows = [];
const sggIndex = new Map();
const sorted = [...groups].sort((a, b) => a.key.localeCompare(b.key) || a.sgg.localeCompare(b.sgg) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
const rows = sorted.map((g) => {
  const sk = `${g.key}|${g.sgg}`;
  if (!sggIndex.has(sk)) { sggIndex.set(sk, sggRows.length); sggRows.push([g.key, g.sggName, g.sgg]); }
  const row = [g.id, g.name, sggIndex.get(sk), g.center[0] / Q, g.center[1] / Q];
  const aliases = aliasesOf(g);
  const others = g.members.map((m) => m.code).filter((c) => c !== g.id);
  if (aliases.length || others.length) row.push(aliases);
  if (others.length) row.push(others);
  return row;
});
const list = {
  v: 1,
  credit,
  source: { repo: SOURCE.repo, version: SOURCE.version, commit: SOURCE.commit, date: SOURCE.commitDate, sha256: SOURCE.sha256 },
  fields: { sgg: ["동네 열쇠", "시·군·구", "시·군·구 코드"], d: ["id", "이름", "sgg 번호", "위도", "경도", "찾기 별칭", "묶인 행정동 코드"] },
  sgg: sggRows,
  d: rows,
};
const listBody = JSON.stringify(list);
writeFileSync(resolve(OUT, "public/geo/dongs-v1.json"), listBody);

const filesTs = `// 만든 곳: scripts/build-dong-shapes.mjs — 손으로 고치지 않아요.
/** 동네 열쇠 → 동 경계 파일 코드(public/geo/dong/<코드>.json). */
export const DONG_FILES: Record<string, string> = ${JSON.stringify(Object.fromEntries([...fileOf].sort((a, b) => a[0].localeCompare(b[0]))), null, 0).replace(/","/g, '", "')};

/** 그 동네의 동 경계 파일 주소(없으면 null). 주소에는 동네 코드만 든다(좌표 없음). */
export const dongFileUrl = (key: string) => (DONG_FILES[key] ? \`/geo/dong/\${DONG_FILES[key]}.json\` : null);
`;
mkdirSync(resolve(OUT, "lib"), { recursive: true });
writeFileSync(resolve(OUT, "lib/dong-files.ts"), filesTs);

sizes.sort((a, b) => b[2] - a[2]);
const total = sizes.reduce((s, x) => s + x[2], 0);
const merged = groups.filter((g) => g.members.length > 1);
console.log(JSON.stringify({
  tol: TOL,
  dongs: dongCount,
  entries: groups.length,
  mergedGroups: merged.length,
  mergedMembers: merged.reduce((s, g) => s + g.members.length, 0),
  rules: Object.fromEntries(["number", "plain", "composite", "ga", "single"].map((r) => [r, groups.filter((g) => g.rule === r).length])),
  arcs: stats.arcs, arcPtsIn: stats.pointsIn, arcPtsOut: stats.pointsOut, fallbackRings: stats.fallback, points: pts,
  listBytes: Buffer.byteLength(listBody),
  files: sizes.length, filesBytes: total, largest: sizes.slice(0, 5),
}, null, 1));
