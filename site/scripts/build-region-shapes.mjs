// 현재 위치 → 시·군·구 찾기용 경계(REVISION §57). 좌표가 "어느 시·군·구 경계 안"인지로 고르려고 만든다.
// 원본: 통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor(CC BY 4.0) HangJeongDong_ver20261001.geojson
//       커밋 3bc00489b76696db864bdbea4b19985cdfa8b403(2026-10-17) · sha256 아래 SHA256(다르면 멈춤)
// 받기: curl -fL -o HangJeongDong_ver20261001.geojson https://raw.githubusercontent.com/vuski/admdongkor/3bc00489b76696db864bdbea4b19985cdfa8b403/ver20261001/HangJeongDong_ver20261001.geojson
// 쓰는 법: node scripts/build-region-shapes.mjs <원본.geojson> [--tol 10]  → public/geo/region-shapes-v1.json
// 1) 전국 행정동 테두리를 이웃과 나누는 "변 조각"(갈림점에서 갈림점까지)으로 자르고 조각마다 한 번만 약 tol m 로 줄인다
//    (Douglas-Peucker, 선분까지 거리 · scripts/lib/shared-borders.mjs). 이웃 시·군·구가 같은 선을 써서 틈 · 겹침이 없다.
// 2) 행정동을 data/regions.ts 의 동네 열쇠로 묶어 같은 동네 안 맞닿은 변을 지워 테두리만 남기고
// 3) 동네마다 [위도·경도 고리…] 로 적는다(정수: 1e-5도 단위, 앞 점과의 차이, 닫는 점 포함 — 형식은 예전 그대로).
// 동 경계(19-D1 scripts/build-dong-shapes.mjs)도 같은 원본 · 같은 폭 · 같은 조각으로 만들어, 시·군·구 → 동 판정의 선이 겹친다.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { dissolve, simplifyShared } from "./lib/shared-borders.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const src = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!src) { console.error("원본 geojson 경로를 주세요"); process.exit(1); }
const TOL = Number(opt("--tol", "10")); // 미터 — 동 경계 파일과 같은 폭이어야 두 선이 겹친다
const OUT = resolve(opt("--out", resolve(here, "..")));
const SHA256 = "843ece3a0b3429742cd4a1b699cc13987a88b5e5401f382e7fdaaa194ea5e605";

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
const buf = readFileSync(src);
const sha = createHash("sha256").update(buf).digest("hex");
if (sha !== SHA256 && !args.includes("--any-source")) throw new Error(`원본이 admdongkor ver20261001(3bc0048) 파일이 아니에요: sha256 ${sha}`);
const geo = JSON.parse(buf.toString("utf8"));
const rings = [];
const owner = [];
for (const f of geo.features) {
  const key = keyOf(f.properties);
  if (!KEYS.has(key)) throw new Error(`동네 목록에 없는 열쇠 ${key} (${f.properties.adm_nm})`);
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) for (const ring of poly) {
    const r = [];
    for (const [lng, lat] of ring) {
      const pt = [Math.round(lat * Q), Math.round(lng * Q)];
      if (!r.length || r[r.length - 1][0] !== pt[0] || r[r.length - 1][1] !== pt[1]) r.push(pt);
    }
    if (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1]) r.push(r[0]);
    if (r.length >= 4) { rings.push(r); owner.push(key); }
  }
}
const { rings: simple, stats } = simplifyShared(rings, TOL);
const byKey = new Map();
simple.forEach((r, i) => { if (!byKey.has(owner[i])) byKey.set(owner[i], []); byKey.get(owner[i]).push(r); });
const missing = [...KEYS].filter((k) => !byKey.has(k));
if (missing.length) throw new Error(`경계가 없는 동네: ${missing.join(", ")}`);

const shapes = {};
let pts = 0, lost = 0;
for (const key of [...KEYS]) {
  const d = dissolve(byKey.get(key));
  lost += d.lostEdges;
  shapes[key] = d.rings.filter((r) => r.length >= 4).map((r) => {
    pts += r.length;
    const flat = [];
    let py = 0, px = 0;
    for (const [y, x] of r) { flat.push(y - py, x - px); py = y; px = x; }
    return flat;
  });
}
if (lost) throw new Error(`테두리 잇기에서 변 ${lost}개를 잃었어요`);
const outFile = resolve(OUT, "public/geo/region-shapes-v1.json");
writeFileSync(outFile, JSON.stringify({ v: 1, q: Q, credit: `통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor ver20261001(커밋 3bc0048) · CC BY 4.0 · 로봄이 시·군·구로 합치고 맞닿은 경계를 같이 약 ${TOL}m 로 단순화`, shapes }));
console.log(`동네 ${Object.keys(shapes).length}곳 · 점 ${pts} · 변 조각 ${stats.arcs}(점 ${stats.pointsIn} → ${stats.pointsOut}) · 따로 줄인 고리 ${stats.fallback} · ${outFile}`);
