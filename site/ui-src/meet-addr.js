// 정모 자리의 주소(말씀 530). 이름 아래 한 줄은 우리 자료로 아는 데까지(시와 구, 동). 도로 번호는 우리 자료에 없으므로 적지 않는다. 모르면 빈 글.
// 1월 28일부터 건물 이름이 없는 자리는 네이버의 도로명 주소(없으면 지번)를 장소 이름으로 쓴다.
import { decodeDongs, dongAt } from "../lib/dong-shape.ts";

/** 핀이 든 동의 경계로 「서울 송파구 잠실동」. 좌표는 기기 밖으로 나가지 않는다. get 은 geo/ 밑의 파일을 받는 일. */
export function areaFinder(get) {
  const files = new Map();
  let boxes = null, wait = null;
  const hits = ([lat, lng]) => (boxes || []).filter((b) => lat * 1e5 > b[2] - 300 && lat * 1e5 < b[4] + 300 && lng * 1e5 > b[3] - 300 && lng * 1e5 < b[5] + 300);
  const load = async (b) => { try { const f = await get(`dong/${b[0]}.json`); files.set(b[0], decodeDongs(f).map((d) => ({ ...d, sgg: b[1] }))); } catch { files.delete(b[0]); } };
  const ready = async (at) => {
    if (!boxes) { try { boxes = (await (wait ||= get("dong-box.json"))).s; } catch { wait = null; return; } }
    await Promise.all(hits(at).map((b) => { if (!files.has(b[0])) files.set(b[0], load(b)); return files.get(b[0]); })); // 받는 중이면 같이 기다린다
  };
  /** 아직 못 받았으면 null, 나라 밖이면 빈 글. */
  const name = (at) => {
    if (!boxes) return null;
    const H = hits(at), L = H.map((b) => files.get(b[0]));
    if (!L.every(Array.isArray)) return null;
    const d = dongAt(L.flat(), at[0], at[1]);
    return d ? `${{ "세종 세종시": "세종", "제주 애월읍": "제주 제주시" }[d.sgg] || d.sgg} ${d.name.replace(/·/g, ",")}` : "";
  };
  return { ready, name };
}

/** 가장 가까운 동으로 짐작한 이름(「우이동, ○○역 근처」)이 경계로 안 동과 다르면 맞는 동으로. 「성수2가3동」과 「성수동」처럼 같은 동이면 그대로. */
export const rightDong = (name, area) => {
  const m = /^([가-힣\d.·,]+?(?:동|읍|면|가))(?=$|, | 근처$)/.exec(name || ""), d = (area || "").split(" ").pop(), stem = (t) => t.replace(/[\d.·,]+(가|동)?/g, "").replace(/(본동|동)$/, "");
  return m && d && stem(m[1]) !== stem(d) ? d + name.slice(m[1].length) : name;
};
/** 네이버 답(reverseGeocode 의 v2)에서 장소 이름으로 쓸 짧은 주소. 도로명이 먼저, 없으면 지번, 없으면 빈 글. */
export function addressOf(found) {
  const pick = (k) => (found?.results || []).find((r) => r.name === k && r.land?.number1), road = pick("roadaddr"), r = road || pick("addr");
  if (!r || (road && !r.land.name)) return "";
  const { area3, area4 } = r.region, l = r.land, no = l.number1 + (l.number2 ? `-${l.number2}` : ""), v = (q) => q?.name || "";
  return road ? `${l.name} ${no} 앞` : `${v(area4) || v(area3)} ${l.type === "2" ? "산" : ""}${no}`;
}
