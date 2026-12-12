// 행정동 원본 읽기(19-D1): build-dong-shapes.mjs(만들기)와 measure-dong-shapes.mjs(정답률 재기)가 같이 쓴다.
// 원본은 아래 SOURCE 하나로 못 박는다(다른 파일이면 sha256 이 달라 멈춤).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { groupDongs } from "./dong-merge.mjs";

export const SOURCE = {
  name: "통계청 SGIS 행정동 경계(공공누리 제1유형) · 가공 vuski/admdongkor(CC BY 4.0)",
  repo: "https://github.com/vuski/admdongkor",
  version: "ver20261001",
  commit: "3bc00489b76696db864bdbea4b19985cdfa8b403",
  commitDate: "2026-10-17",
  file: "ver20261001/HangJeongDong_ver20261001.geojson",
  url: "https://raw.githubusercontent.com/vuski/admdongkor/3bc00489b76696db864bdbea4b19985cdfa8b403/ver20261001/HangJeongDong_ver20261001.geojson",
  bytes: 34652038,
  sha256: "843ece3a0b3429742cd4a1b699cc13987a88b5e5401f382e7fdaaa194ea5e605",
};

const here = dirname(fileURLToPath(import.meta.url));

/** data/regions.ts 의 동네 열쇠(타입스크립트를 실행하지 않고 RAW 문자열에서 읽는다 — build-region-shapes.mjs 와 같은 방법). */
export function regionKeys() {
  const regionsTs = readFileSync(resolve(here, "../../data/regions.ts"), "utf8");
  const raw = regionsTs.slice(regionsTs.indexOf("const RAW"), regionsTs.indexOf("export const REGIONS"));
  const keys = new Set();
  for (const m of raw.matchAll(/^\s*(\S+): "([^"]+)"/gm)) for (const item of m[2].split("|")) keys.add(`${m[1]} ${item.split(" ")[0]}`);
  return keys;
}

const SIDO = { 서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천", 대전광역시: "대전", 울산광역시: "울산", 세종특별자치시: "세종", 경기도: "경기", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남", 전북특별자치도: "전북", 전남광주통합특별시: "전남광주", 광주광역시: "전남광주", 전라남도: "전남광주", 경상북도: "경북", 경상남도: "경남", 제주특별자치도: "제주" };

/** 행정동 → 동네 열쇠(build-region-shapes.mjs 의 keyOf 와 같은 규칙: 일반구는 시로, 제주 애월읍은 따로). */
export function keyOf(p) {
  const sido = SIDO[p.sidonm];
  if (!sido) throw new Error(`모르는 시·도 ${p.sidonm}`);
  let city = String(p.sggnm).replace(/\s+/g, "");
  const general = city.match(/^(.+?시)(.+[구])$/);
  if (general) city = general[1];
  if (sido === "제주" && /애월읍/.test(p.adm_nm)) city = "애월읍";
  return `${sido} ${city}`;
}

/** 보이는 시·군·구 이름: "청주시상당구" → "청주시 상당구". */
export const sggLabel = (sggnm) => String(sggnm).replace(/\s+/g, "").replace(/^(.+?시)(.+구)$/, "$1 $2");

export const Q = 1e5; // 1e-5도 ≈ 1.1m
/** 정수 좌표 [위도, 경도] 하나를 수 하나로(Map 열쇠용). 경도 정수는 2^25 보다 작다. */
export const pack = (p) => p[0] * 33554432 + p[1];

/** 원본 sha256 이 SOURCE 와 같은지. */
export function checkSource(path) {
  const buf = readFileSync(path);
  const sha = createHash("sha256").update(buf).digest("hex");
  if (sha !== SOURCE.sha256) throw new Error(`원본이 ${SOURCE.version}(${SOURCE.commit.slice(0, 7)}) 파일이 아니에요: sha256 ${sha}`);
  return buf;
}

/** 같은 묶음 안에서 두 번(서로 반대 방향) 나오는 변은 안쪽 경계 → 지운다. 남은 변을 이어 닫힌 고리로(build-region-shapes.mjs 의 dissolve). */
export function dissolve(rings) {
  const count = new Map();
  const edges = [];
  for (const ring of rings) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i], b = ring[i + 1];
      const ka = pack(a), kb = pack(b);
      if (ka === kb) continue;
      const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      count.set(k, (count.get(k) ?? 0) + 1);
      edges.push([a, b, k]);
    }
  }
  const out = new Map();
  let kept = 0;
  for (const [a, b, k] of edges) {
    if (count.get(k) !== 1) continue;
    kept++;
    const s = pack(a);
    if (!out.has(s)) out.set(s, { p: a, next: [] });
    out.get(s).next.push(b);
  }
  const result = [];
  let used = 0;
  for (const [start, node] of out) {
    while (node.next.length) {
      const ring = [node.p];
      let cur = start;
      for (let guard = 0; guard < 1e7; guard++) {
        const n = out.get(cur);
        if (!n || !n.next.length) break;
        const nb = n.next.pop();
        ring.push(nb);
        used++;
        cur = pack(nb);
        if (cur === start) break;
      }
      if (ring.length >= 4 && pack(ring[ring.length - 1]) === start) result.push(ring);
    }
  }
  return { rings: result, lostEdges: kept - used };
}

/**
 * 원본 geojson → { groups, dongCount }. groups: 묶은 동 [{ id, name, key, sgg, sggName, rule, members:[{code,name}], rings(닫힌 정수 고리) }]
 */
export function loadSource(path, { verify = true } = {}) {
  const buf = verify ? checkSource(path) : readFileSync(path);
  const geo = JSON.parse(buf.toString("utf8"));
  const keys = regionKeys();
  const dongs = [];
  for (const f of geo.features) {
    const p = f.properties;
    const key = keyOf(p);
    if (!keys.has(key)) throw new Error(`동네 목록에 없는 열쇠 ${key} (${p.adm_nm})`);
    if (!/^\d{8}00$/.test(p.adm_cd2) || p.adm_cd2.slice(0, 5) !== p.sgg) throw new Error(`코드가 이상해요 ${p.adm_nm} ${p.adm_cd2}`);
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    const rings = [];
    for (const poly of polys) for (const ring of poly) {
      const r = [];
      for (const [lng, lat] of ring) {
        const pt = [Math.round(lat * Q), Math.round(lng * Q)];
        if (!r.length || pack(r[r.length - 1]) !== pack(pt)) r.push(pt);
      }
      if (pack(r[0]) !== pack(r[r.length - 1])) r.push(r[0]);
      if (r.length >= 4) rings.push(r);
    }
    dongs.push({ code: p.adm_cd2, name: p.adm_nm.split(" ").pop(), sgg: p.sgg, sggName: sggLabel(p.sggnm), key, rings });
  }
  const groups = groupDongs(dongs).map((g) => {
    const members = g.members;
    const keySet = new Set(members.map((m) => m.key));
    if (keySet.size !== 1) throw new Error(`묶음이 두 동네에 걸쳐요: ${g.name} ${[...keySet]}`);
    let rings = members.flatMap((m) => m.rings);
    let lostEdges = 0;
    if (members.length > 1) ({ rings, lostEdges } = dissolve(rings));
    return {
      id: members.map((m) => m.code).sort()[0],
      name: g.name,
      key: members[0].key,
      sgg: g.sgg,
      sggName: members[0].sggName,
      rule: g.rule,
      members: members.map((m) => ({ code: m.code, name: m.name })),
      rings,
      lostEdges,
    };
  });
  return { groups, dongCount: dongs.length, keys };
}
