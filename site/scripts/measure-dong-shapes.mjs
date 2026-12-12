// 동 판정 정답률 재기(19-D1): 줄인 경계(region-shapes-v1 → dong/<코드>.json, 화면과 같은 판정 함수)가
// 원본 그대로의 행정동 경계(번호 동은 묶은 뒤)와 같은 동을 고르는지 점을 많이 찍어 잰다.
// 쓰는 법: node --experimental-strip-types scripts/measure-dong-shapes.mjs <원본.geojson> [--dir <site 폴더>] [--per 100] [--near 60] [--seed 20261212] [--fixture <파일>]
//   --per    시·군·구마다 그 안에 고르게 찍는 점 수(전국 231곳 × per)
//   --near   시·군·구마다 동 경계(이웃 동과 맞닿은 선) 0~50m 안에 찍는 점 수
//   --fixture 고정 시험 점을 그 파일로 씀(tests/fixtures/dong-points.json)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeShapes, regionAt } from "../lib/region-shape.ts";
import { decodeDongs, dongAt } from "../lib/dong-shape.ts";
import { loadSource, pack, Q } from "./lib/dong-source.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const src = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!src) { console.error("원본 geojson 경로를 주세요"); process.exit(1); }
const DIR = resolve(opt("--dir", resolve(here, "..")));
const PER = Number(opt("--per", "100"));
const NEAR = Number(opt("--near", "60"));
const SEED = Number(opt("--seed", "20261212"));
const FIXTURE = opt("--fixture", null);

// 고정 씨앗 난수(mulberry32)
let s = SEED >>> 0;
const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const { groups, keys } = loadSource(src);
const regionShapes = decodeShapes(JSON.parse(readFileSync(resolve(DIR, "public/geo/region-shapes-v1.json"), "utf8")));
const filesTs = readFileSync(resolve(DIR, "lib/dong-files.ts"), "utf8");
const DONG_FILES = JSON.parse(filesTs.match(/DONG_FILES: Record<string, string> = (\{.*\});/)[1]);
const fileCache = new Map();
const dongsOf = (key) => {
  if (!fileCache.has(key)) fileCache.set(key, DONG_FILES[key] ? decodeDongs(JSON.parse(readFileSync(resolve(DIR, `public/geo/dong/${DONG_FILES[key]}.json`), "utf8"))) : null);
  return fileCache.get(key);
};

// ── 원본 그대로의 경계(정답) ──────────────────────────────────────────────────────────────
for (const g of groups) {
  let minY = Infinity, minX = Infinity, maxY = -Infinity, maxX = -Infinity;
  for (const r of g.rings) for (const [y, x] of r) { if (y < minY) minY = y; if (y > maxY) maxY = y; if (x < minX) minX = x; if (x > maxX) maxX = x; }
  g.box = [minY, minX, maxY, maxX];
}
const CELL = 2000; // 0.02도 칸
const grid = new Map();
for (const g of groups) for (let cy = Math.floor(g.box[0] / CELL); cy <= Math.floor(g.box[2] / CELL); cy++) for (let cx = Math.floor(g.box[1] / CELL); cx <= Math.floor(g.box[3] / CELL); cx++) {
  const k = cy * 100000 + cx;
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(g);
}
function insideInt(rings, y, x) {
  let hit = false;
  for (const r of rings) for (let i = 1; i < r.length; i++) { // 닫힌 고리
    const yi = r[i][0], xi = r[i][1], yj = r[i - 1][0], xj = r[i - 1][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
/** 원본 경계로 그 점의 동(정수 좌표 1e-5도, 소수 허용). */
function truthAt(y, x) {
  const list = grid.get(Math.floor(y / CELL) * 100000 + Math.floor(x / CELL)) ?? [];
  for (const g of list) {
    if (y < g.box[0] || y > g.box[2] || x < g.box[1] || x > g.box[3]) continue;
    if (insideInt(g.rings, y, x)) return g;
  }
  return null;
}

const byKey = new Map();
for (const g of groups) { if (!byKey.has(g.key)) byKey.set(g.key, []); byKey.get(g.key).push(g); }

// ── 점 찍기 ───────────────────────────────────────────────────────────────────────────────
const points = []; // { y, x, truth, kind, off }
if (FIXTURE) {
  for (const p of JSON.parse(readFileSync(FIXTURE, "utf8")).points) {
    const t = truthAt(p.lat * Q, p.lng * Q);
    points.push({ y: p.lat * Q, x: p.lng * Q, truth: t, kind: p.kind, off: p.off ?? null });
  }
} else {
  // 1) 시·군·구마다 고르게: 그 동네 동들의 상자 안에 찍고 원본 경계 안에 든 것만
  for (const key of [...keys].sort()) {
    const list = byKey.get(key);
    const box = list.reduce((b, g) => [Math.min(b[0], g.box[0]), Math.min(b[1], g.box[1]), Math.max(b[2], g.box[2]), Math.max(b[3], g.box[3])], [Infinity, Infinity, -Infinity, -Infinity]);
    let n = 0;
    for (let guard = 0; n < PER && guard < PER * 2000; guard++) {
      const y = box[0] + rand() * (box[2] - box[0]), x = box[1] + rand() * (box[3] - box[1]);
      const t = truthAt(y, x);
      if (!t || t.key !== key) continue;
      points.push({ y, x, truth: t, kind: "random" });
      n++;
    }
  }
  // 2) 동 경계 가까이: 이웃 동(다른 묶음)과 맞닿은 원본 변 위의 아무 점에서 수직으로 0~50m
  const owners = new Map();
  for (const g of groups) for (const r of g.rings) for (let i = 1; i < r.length; i++) {
    const a = pack(r[i - 1]), b = pack(r[i]);
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!owners.has(k)) owners.set(k, { a: r[i - 1], b: r[i], gs: [] });
    owners.get(k).gs.push(g);
  }
  const borderByKey = new Map();
  for (const e of owners.values()) {
    if (e.gs.length !== 2 || e.gs[0].id === e.gs[1].id) continue;
    const kx = Math.cos((e.a[0] / Q) * Math.PI / 180);
    const len = Math.hypot((e.b[0] - e.a[0]) * 1.11195, (e.b[1] - e.a[1]) * 1.11195 * kx);
    if (len <= 0) continue;
    for (const key of new Set(e.gs.map((g) => g.key))) {
      if (!borderByKey.has(key)) borderByKey.set(key, { edges: [], cum: [], total: 0 });
      const B = borderByKey.get(key);
      B.total += len; B.edges.push(e); B.cum.push(B.total);
    }
  }
  for (const key of [...keys].sort()) {
    const B = borderByKey.get(key);
    if (!B) continue;
    let n = 0;
    for (let guard = 0; n < NEAR && guard < NEAR * 50; guard++) {
      const target = rand() * B.total;
      let lo = 0, hi = B.cum.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (B.cum[mid] < target) lo = mid + 1; else hi = mid; }
      const e = B.edges[lo];
      const t = rand();
      const kx = Math.cos((e.a[0] / Q) * Math.PI / 180);
      const py = e.a[0] + t * (e.b[0] - e.a[0]), px = e.a[1] + t * (e.b[1] - e.a[1]);
      const dyM = (e.b[0] - e.a[0]) * 1.11195, dxM = (e.b[1] - e.a[1]) * 1.11195 * kx;
      const len = Math.hypot(dyM, dxM);
      const off = rand() * 50 * (rand() < 0.5 ? -1 : 1); // m, 양쪽
      const y = py + (-dxM / len) * off / 1.11195, x = px + (dyM / len) * off / 1.11195 / kx;
      const tr = truthAt(y, x);
      if (!tr) continue; // 바다
      points.push({ y, x, truth: tr, kind: "near", off: Math.abs(off) });
      n++;
    }
  }
}

// ── 판정 ──────────────────────────────────────────────────────────────────────────────────
const stat = () => ({ n: 0, ok: 0, dongOnly: 0, regionWrong: 0, none: 0 });
const total = { random: stat(), near: stat() };
const perKey = new Map();
const buckets = [[0, 5], [5, 10], [10, 20], [20, 30], [30, 50]].map(([a, b]) => ({ a, b, ...stat() }));
const misses = [];
for (const p of points) {
  if (!p.truth) continue;
  const lat = p.y / Q, lng = p.x / Q;
  const key = regionAt(regionShapes, lat, lng);
  const got = key ? dongAt(dongsOf(key) ?? [], lat, lng) : null;
  const only = dongAt(dongsOf(p.truth.key), lat, lng);
  const ok = !!got && got.id === p.truth.id && key === p.truth.key;
  const add = (st) => { st.n++; if (ok) st.ok++; if (only?.id === p.truth.id) st.dongOnly++; if (key !== p.truth.key) st.regionWrong++; if (!got) st.none++; };
  add(total[p.kind]);
  if (!perKey.has(p.truth.key)) perKey.set(p.truth.key, { random: stat(), near: stat() });
  add(perKey.get(p.truth.key)[p.kind]);
  if (p.kind === "near") for (const b of buckets) if (p.off >= b.a && p.off < b.b) add(b);
  if (!ok && misses.length < 60) misses.push(`${p.kind} ${lat.toFixed(5)},${lng.toFixed(5)} 정답 ${p.truth.key} ${p.truth.name} → ${key ?? "-"} ${got?.name ?? "-"}${p.off != null ? ` (경계 ${p.off.toFixed(1)}m)` : ""}`);
}
const pct = (a, n) => (n ? Math.round((a / n) * 10000) / 100 : null);
const view = (st) => ({ n: st.n, correct: pct(st.ok, st.n), dongOnly: pct(st.dongOnly, st.n), regionWrong: st.regionWrong, none: st.none });

// 가운데 점이 원본 경계에서도 제 동 안인가 · 줄인 경계 판정도 제 동인가
let centerOutside = 0, centerSelf = 0;
const lists = JSON.parse(readFileSync(resolve(DIR, "public/geo/dongs-v1.json"), "utf8"));
for (const row of lists.d) {
  const [id, , si, lat, lng] = row;
  const t = truthAt(lat * Q, lng * Q);
  if (!t || t.id !== id) centerOutside++;
  if (dongAt(dongsOf(lists.sgg[si][0]), lat, lng)?.id === id) centerSelf++;
}

const all = { n: total.random.n + total.near.n, ok: total.random.ok + total.near.ok, dongOnly: total.random.dongOnly + total.near.dongOnly, regionWrong: total.random.regionWrong + total.near.regionWrong, none: total.random.none + total.near.none };
const worst = (kind) => [...perKey].map(([k, v]) => [k, pct(v[kind].ok, v[kind].n), pct(v[kind].dongOnly, v[kind].n), v[kind].n]).filter((x) => x[3]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0].localeCompare(b[0])).slice(0, 10);
const report = {
  seed: SEED, per: PER, near: NEAR,
  random: view(total.random),
  nearBoundary: view(total.near),
  nearByDistance: buckets.map((b) => ({ m: `${b.a}-${b.b}`, ...view(b) })),
  all: view(all),
  worst: "[동네, 정답률(시·군·구부터), 정답률(동 파일만), 점 수]",
  worstRandom: worst("random"),
  worstNear: worst("near"),
  centers: { entries: lists.d.length, outsideTruth: centerOutside, selfOk: centerSelf },
  misses,
};
console.log(JSON.stringify(report, null, 1));
if (opt("--write-fixture", null)) {
  // 고정 시험 점: 고르게 찍은 점 중 앞에서부터(시·군·구마다 2개) + 경계 가까이 점 중 20m 넘게 떨어진 것(시·군·구마다 1개)
  const pick = [];
  const seenR = new Map(), seenN = new Map();
  for (const p of points) {
    const k = p.truth.key;
    if (p.kind === "random" && (seenR.get(k) ?? 0) < 2) { seenR.set(k, (seenR.get(k) ?? 0) + 1); pick.push(p); }
    if (p.kind === "near" && p.off > 20 && (seenN.get(k) ?? 0) < 1) { seenN.set(k, 1); pick.push(p); }
  }
  const out = {
    about: "19-D1 동 판정 고정 시험 점: scripts/measure-dong-shapes.mjs --write-fixture 로 원본(admdongkor ver20261001) 경계에서 정답을 정함",
    seed: SEED,
    points: pick.map((p) => ({ kind: p.kind, lat: Math.round(p.y) / Q, lng: Math.round(p.x) / Q, ...(p.off != null ? { off: Math.round(p.off * 10) / 10 } : {}), key: p.truth.key, id: p.truth.id, name: p.truth.name })),
  };
  // 반올림한 자리에서 정답이 바뀌면 뺀다
  out.points = out.points.filter((q) => truthAt(q.lat * Q, q.lng * Q)?.id === q.id);
  writeFileSync(opt("--write-fixture"), `${JSON.stringify(out, null, 0).replace(/\},\{/g, "},\n{")}\n`);
  console.log(`고정 시험 점 ${out.points.length}개 → ${opt("--write-fixture")}`);
}
