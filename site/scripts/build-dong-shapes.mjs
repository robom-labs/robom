// 동 자료(REVISION §62-A ②, 19-D1): 동 찾기 목록 + 시·군·구마다 동 경계 파일. build-region-shapes.mjs 의 짝.
// 원본: 통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor ver20261001
//       (커밋 3bc00489b76696db864bdbea4b19985cdfa8b403 · 2026-10-17 · CC BY 4.0) — scripts/lib/dong-source.mjs 의 SOURCE(sha256 확인)
// 받기: curl -fL -o HangJeongDong_ver20261001.geojson https://raw.githubusercontent.com/vuski/admdongkor/3bc00489b76696db864bdbea4b19985cdfa8b403/ver20261001/HangJeongDong_ver20261001.geojson
// 쓰는 법: node scripts/build-dong-shapes.mjs <원본.geojson> [--tol 10] [--out <site 폴더>]
//   → public/geo/dongs-v1.json      동 찾기 목록(찾기 칸을 처음 누를 때 받음)
//     public/geo/dong/<코드>.json   시·군·구 하나의 동 경계(현재 위치를 찾을 때 그 구 하나만 받음)
//     lib/dong-files.ts             동네 열쇠 → 경계 파일 코드
// 1) 같은 이름에 번호만 다른 행정동을 한 동으로 묶고(scripts/lib/dong-merge.mjs 규칙 · 이름을 지어내지 않음) 묶음 안의 맞닿은 변을 지운다.
// 2) 전국 동 테두리를 이웃 동과 나누는 "변 조각"(갈림점에서 갈림점까지)으로 자르고, 조각마다 한 번만 약 tol m 로 줄인다
//    (Douglas-Peucker, 선분까지 거리). 이웃 두 동이 같은 선을 쓰므로 줄인 뒤에도 틈 · 겹침이 없다.
// 3) 동마다 가운데 점 = 줄인 경계 안에서 테두리와 가장 먼 점(묶음의 가운데).
// 동 이름은 공개 자료 파일(public/geo)에만 둔다 — 화면 글(check-copy 가 세는 data/)이 아니다.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { aliasesOf } from "./lib/dong-merge.mjs";
import { loadSource, pack, Q, SOURCE } from "./lib/dong-source.mjs";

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

// ── 2) 변 조각으로 자르고 조각마다 한 번 줄이기 ────────────────────────────────────────────
const open = (ring) => ring.slice(0, -1); // 닫는 점 뺀 꼴
const ringsOpen = groups.map((g) => g.rings.map(open));

// 갈림점: 여러 고리에서 서로 다른 이웃 쌍으로 나오는 점(TopoJSON 과 같은 방법).
const JUNCTION = -1;
const seen = new Map();
for (const rings of ringsOpen) for (const r of rings) {
  const n = r.length;
  for (let i = 0; i < n; i++) {
    const k = pack(r[i]);
    const a = pack(r[(i + n - 1) % n]), b = pack(r[(i + 1) % n]);
    const was = seen.get(k);
    if (was === undefined) seen.set(k, [a < b ? a : b, a < b ? b : a]);
    else if (was !== JUNCTION && (was[0] !== Math.min(a, b) || was[1] !== Math.max(a, b))) seen.set(k, JUNCTION);
  }
}
const isJunction = (p) => seen.get(pack(p)) === JUNCTION;

/** 점 p 에서 선분 ab 까지 거리(m). 경도는 cos(위도) 배율. */
function segDist(p, a, b, kx) {
  const ay = a[0] * M_PER_UNIT, ax = a[1] * M_PER_UNIT * kx;
  const by = b[0] * M_PER_UNIT - ay, bx = b[1] * M_PER_UNIT * kx - ax;
  const py = p[0] * M_PER_UNIT - ay, px = p[1] * M_PER_UNIT * kx - ax;
  const len = by * by + bx * bx;
  const t = len ? Math.max(0, Math.min(1, (py * by + px * bx) / len)) : 0;
  return Math.hypot(py - t * by, px - t * bx);
}

/** 열린 선(양 끝 고정)을 tol m 로 줄인다. */
function simplifyLine(pts, tol) {
  if (pts.length <= 2) return pts;
  const kx = Math.cos((pts[0][0] / Q) * Math.PI / 180);
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let best = -1, bestD = tol;
    for (let i = s + 1; i < e; i++) {
      const d = segDist(pts[i], pts[s], pts[e], kx);
      if (d > bestD) { bestD = d; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** 닫힌 고리(닫는 점 없음, 0번 고정)를 줄인다 — 0번에서 가장 먼 점으로 둘로 나눠 줄이고, 적어도 세 점은 남긴다. */
function simplifyClosed(pts, tol) {
  if (pts.length <= 3) return pts;
  const kx = Math.cos((pts[0][0] / Q) * Math.PI / 180);
  let far = 1, farD = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = segDist(pts[i], pts[0], pts[0], kx);
    if (d > farD) { farD = d; far = i; }
  }
  const a = simplifyLine(pts.slice(0, far + 1), tol);
  const b = simplifyLine([...pts.slice(far), pts[0]], tol);
  let out = [...a, ...b.slice(1, -1)];
  if (out.length < 3) {
    // 아주 작은 섬: 0번 · 가장 먼 점 · 그 선분에서 가장 먼 점
    let third = -1, thirdD = -1;
    for (let i = 1; i < pts.length; i++) {
      if (i === far) continue;
      const d = segDist(pts[i], pts[0], pts[far], kx);
      if (d > thirdD) { thirdD = d; third = i; }
    }
    out = [pts[0], pts[Math.min(far, third)], pts[Math.max(far, third)]];
  }
  return out;
}

const arcCache = new Map();
let arcCount = 0, arcPtsIn = 0, arcPtsOut = 0;
/** 조각 하나(양 끝이 갈림점)를 정해진 방향으로 줄인 결과를 돌려준다(같은 조각은 한 번만 계산). */
function arcSimplified(arc) {
  const m = arc.length - 1;
  const f0 = pack(arc[0]), f1 = pack(arc[1]), b0 = pack(arc[m]), b1 = pack(arc[m - 1]);
  const forward = f0 < b0 || (f0 === b0 && f1 <= b1);
  const key = forward ? `${f0},${f1},${m}` : `${b0},${b1},${m}`;
  let s = arcCache.get(key);
  if (!s) {
    const canon = forward ? arc : [...arc].reverse();
    s = simplifyLine(canon, TOL);
    arcCache.set(key, s);
    arcCount++; arcPtsIn += arc.length; arcPtsOut += s.length;
  }
  return forward ? s : [...s].reverse();
}
/** 갈림점이 없는 고리(섬 · 둘레가 한 이웃뿐인 동): 가장 작은 점에서 시작해 정해진 방향으로 줄인다. */
function closedSimplified(ring) {
  let start = 0;
  for (let i = 1; i < ring.length; i++) if (pack(ring[i]) < pack(ring[start])) start = i;
  const n = ring.length;
  const nextK = pack(ring[(start + 1) % n]), prevK = pack(ring[(start + n - 1) % n]);
  const forward = nextK <= prevK;
  const rot = [];
  for (let i = 0; i < n; i++) rot.push(ring[(start + (forward ? i : n - i)) % n]);
  const key = `R${pack(rot[0])},${pack(rot[1])},${n}`;
  let s = arcCache.get(key);
  if (!s) {
    s = simplifyClosed(rot, TOL);
    arcCache.set(key, s);
    arcCount++; arcPtsIn += n; arcPtsOut += s.length;
  }
  return s; // 방향은 짝홀 판정에 상관없다
}

let fallbackRings = 0;
function simplifyRing(ring) {
  const n = ring.length;
  const js = [];
  for (let i = 0; i < n; i++) if (isJunction(ring[i])) js.push(i);
  let out;
  if (!js.length) out = closedSimplified(ring);
  else {
    out = [];
    for (let t = 0; t < js.length; t++) {
      const from = js[t], to = t + 1 < js.length ? js[t + 1] : js[0] + n;
      const arc = [];
      for (let i = from; i <= to; i++) arc.push(ring[i % n]);
      const s = arcSimplified(arc);
      for (let i = 0; i < s.length - 1; i++) out.push(s[i]);
    }
  }
  if (new Set(out.map(pack)).size < 3) { fallbackRings++; out = simplifyClosed(ring, TOL); }
  return out;
}

const simplified = ringsOpen.map((rings) => rings.map(simplifyRing).filter((r) => r.length >= 3));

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
  arcs: arcCount, arcPtsIn, arcPtsOut, fallbackRings, points: pts,
  listBytes: Buffer.byteLength(listBody),
  files: sizes.length, filesBytes: total, largest: sizes.slice(0, 5),
}, null, 1));
