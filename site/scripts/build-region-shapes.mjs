// 현재 위치 → 시·군·구 찾기용 경계(REVISION §57). 좌표가 "어느 시·군·구 경계 안"인지로 고르려고 만든다.
// 원본: 통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor(CC BY 4.0) HangJeongDong_ver20261001.geojson
// 쓰는 법: node scripts/build-region-shapes.mjs <원본.geojson>  → public/geo/region-shapes-v1.json
// 1) 행정동을 data/regions.ts 의 동네 열쇠로 묶고 2) 같은 동네 안 동끼리 맞닿은 변을 지워 테두리만 남긴 뒤
// 3) 약 20m 단위로 줄이고(Douglas-Peucker) 4) 동네마다 [위도·경도 고리…] 로 적는다(정수: 1e-5도 단위, 앞 점과의 차이).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = process.argv[2];
if (!src) { console.error("원본 geojson 경로를 주세요"); process.exit(1); }

// data/regions.ts 의 열쇠 목록(타입스크립트를 실행하지 않고 RAW 문자열에서 읽는다).
const regionsTs = readFileSync(resolve(here, "../data/regions.ts"), "utf8");
const raw = regionsTs.slice(regionsTs.indexOf("const RAW"), regionsTs.indexOf("export const REGIONS"));
const KEYS = new Set();
for (const m of raw.matchAll(/^\s*(\S+): "([^"]+)"/gm)) for (const item of m[2].split("|")) KEYS.add(`${m[1]} ${item.split(" ")[0]}`);

const SIDO = { 서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천", 대전광역시: "대전", 울산광역시: "울산", 세종특별자치시: "세종", 경기도: "경기", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남", 전북특별자치도: "전북", 전남광주통합특별시: "전남광주", 광주광역시: "전남광주", 전라남도: "전남광주", 경상북도: "경북", 경상남도: "경남", 제주특별자치도: "제주" };

function keyOf(p) {
  const sido = SIDO[p.sidonm];
  if (!sido) throw new Error(`모르는 시·도 ${p.sidonm}`);
  let city = String(p.sggnm).replace(/\s+/g, "");
  const general = city.match(/^(.+?시)(.+[구])$/); // 수원시장안구 → 수원시
  if (general) city = general[1];
  if (sido === "제주" && /애월읍/.test(p.adm_nm)) city = "애월읍";
  return `${sido} ${city}`;
}

const Q = 1e5; // 1e-5도 ≈ 1m
const geo = JSON.parse(readFileSync(src, "utf8"));
const byKey = new Map();
for (const f of geo.features) {
  const key = keyOf(f.properties);
  if (!KEYS.has(key)) throw new Error(`동네 목록에 없는 열쇠 ${key} (${f.properties.adm_nm})`);
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  if (!byKey.has(key)) byKey.set(key, []);
  for (const poly of polys) for (const ring of poly) byKey.get(key).push(ring.map(([lng, lat]) => [Math.round(lat * Q), Math.round(lng * Q)]));
}
const missing = [...KEYS].filter((k) => !byKey.has(k));
if (missing.length) throw new Error(`경계가 없는 동네: ${missing.join(", ")}`);

// 같은 동네 안에서 두 번(서로 반대 방향) 나오는 변은 안쪽 경계 → 지운다. 남은 변을 이어 고리로.
function dissolve(rings) {
  const id = (p) => `${p[0]},${p[1]}`;
  const count = new Map();
  const edges = [];
  for (const ring of rings) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i], b = ring[i + 1];
      if (id(a) === id(b)) continue;
      const k = id(a) < id(b) ? `${id(a)}|${id(b)}` : `${id(b)}|${id(a)}`;
      count.set(k, (count.get(k) ?? 0) + 1);
      edges.push([a, b, k]);
    }
  }
  const out = new Map(); // 시작점 → [끝점…]
  for (const [a, b, k] of edges) {
    if (count.get(k) !== 1) continue;
    const s = id(a);
    if (!out.has(s)) out.set(s, []);
    out.get(s).push(b);
  }
  const result = [];
  for (const [start, nexts] of out) {
    while (nexts.length) {
      const ring = [start.split(",").map(Number)];
      let cur = start;
      for (let guard = 0; guard < 1e6; guard++) {
        const list = out.get(cur);
        if (!list || !list.length) break;
        const nb = list.pop();
        ring.push(nb);
        cur = id(nb);
        if (cur === start) break;
      }
      if (ring.length >= 4 && id(ring[ring.length - 1]) === start) result.push(ring);
    }
  }
  return result;
}

function simplify(points, tol) {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    const [ay, ax] = points[s], [by, bx] = points[e];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let best = -1, bestD = tol;
    for (let i = s + 1; i < e; i++) {
      const [py, px] = points[i];
      const d = len ? Math.abs(dy * px - dx * py + bx * ay - by * ax) / len : Math.hypot(px - ax, py - ay);
      if (d > bestD) { bestD = d; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  const outPts = points.filter((_, i) => keep[i]);
  return outPts.length >= 4 ? outPts : points.slice(0, 4);
}

const TOL = 20; // 약 20m
const shapes = {};
let pts = 0;
for (const key of [...KEYS]) {
  const rings = dissolve(byKey.get(key)).map((r) => simplify(r, TOL)).filter((r) => r.length >= 4);
  shapes[key] = rings.map((r) => {
    pts += r.length;
    const flat = [];
    let py = 0, px = 0;
    for (const [y, x] of r) { flat.push(y - py, x - px); py = y; px = x; }
    return flat;
  });
}
const outFile = resolve(here, "../public/geo/region-shapes-v1.json");
writeFileSync(outFile, JSON.stringify({ v: 1, q: Q, credit: "통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor ver20261001 · CC BY 4.0 · 로봄이 시·군·구로 합치고 단순화", shapes }));
console.log(`동네 ${Object.keys(shapes).length}곳 · 점 ${pts} · ${outFile}`);
