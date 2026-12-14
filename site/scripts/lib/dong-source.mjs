// 행정동 원본 읽기(19-D1): build-dong-shapes.mjs(만들기)와 measure-dong-shapes.mjs(정답률 재기)가 같이 쓴다.
// 원본은 아래 SOURCE 하나로 못 박는다(다른 파일이면 sha256 이 달라 멈춤).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { groupDongs } from "./dong-merge.mjs";
import { dissolve, pack } from "./shared-borders.mjs";

export { pack };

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

/** 원본 sha256 이 SOURCE 와 같은지. */
export function checkSource(path) {
  const buf = readFileSync(path);
  const sha = createHash("sha256").update(buf).digest("hex");
  if (sha !== SOURCE.sha256) throw new Error(`원본이 ${SOURCE.version}(${SOURCE.commit.slice(0, 7)}) 파일이 아니에요: sha256 ${sha}`);
  return buf;
}

/**
 * 원본 geojson → { groups, dongCount }. groups: 묶은 동 [{ id, name, key, sgg, sggName, rule, members:[{code,name}], rings(묶은 원본 닫힌 정수 고리), raw(묶기 전 행정동 고리) }]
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
    const raw = members.flatMap((m) => m.rings);
    let rings = raw;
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
      raw,
      lostEdges,
    };
  });
  return { groups, dongCount: dongs.length, keys };
}
