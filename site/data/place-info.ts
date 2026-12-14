// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의): 한국관광공사 TourAPI 에서 받은 사실, TourAPI 에 없는 칸은 관리 기관 공식 안내(official = 칸별 근거 주소),
// 주소가 없으면 행정동 경계로 찾은 "… 일대", 주차·화장실 안내가 없으면 표준데이터의 1km 안 가장 가까운 공중화장실·주차장(scripts/fill-place-info.mjs → data/place-info.json).
// 모든 장소가 한 줄씩 있다. 못 찾은 곳은 found:false — 화면은 같은 칸을 같은 차례로 두고 "공식 안내 없음"으로 적는다(칸이 사라지지 않게).
// places.ts 와 나눠 둔 까닭: 장소 안내는 장소 쪽에서만 쓰므로, 장소 이름만 쓰는 다른 쪽(모임·오늘)의 묶음이 무거워지지 않게.
import raw from "./place-info.json";
import type { Place } from "./places";

export type PlaceInfo = {
  found: boolean;
  contentId?: string;
  title?: string;
  address?: string;
  tel?: string;
  homepage?: string;
  hours?: string;
  closed?: string;
  fee?: string;
  parking?: string;
  toilet?: string;
  /** TourAPI 에 없어 관리 기관 공식 안내로 넣은 칸 → 근거 주소 */
  official?: Partial<Record<"address" | "hours" | "closed" | "fee" | "parking" | "toilet" | "tel", string>>;
  /** 장소 좌표가 든 행정동("서울 서대문구 홍은2동") — 주소가 없을 때 "… 일대"로 */
  area?: string;
  nearToilet?: { name: string; meters: number };
  nearParking?: { name: string; meters: number };
  checked: string;
};

const data = raw as unknown as { asOf: string; source: string; sourceUrl: string; license: string; licenseUrl: string; areaSource?: string; facilitySource?: string; places: Record<string, PlaceInfo> };
export const PLACE_INFO_CREDIT = { text: data.source, license: data.license, url: data.sourceUrl, licenseUrl: data.licenseUrl } as const;
/** 일대(행정동 경계) · 가까운 화장실·주차장(표준데이터) 출처 글 */
export const PLACE_AREA_CREDIT = data.areaSource ?? "";
export const PLACE_FACILITY_CREDIT = data.facilitySource ?? "";
export const PLACE_INFO_AS_OF = data.asOf;
export const PLACE_INFO: Readonly<Record<string, PlaceInfo>> = data.places;
const NO_INFO: PlaceInfo = { found: false, checked: data.asOf };

export function placeInfo(id: string): PlaceInfo {
  return data.places[id] ?? NO_INFO;
}

/** 빈 칸에 쓰는 말(모든 장소에 같은 말). */
export const PLACE_FACT_EMPTY = "공식 안내 없음";

/** 안내 칸 ⓘ 출처 글 한 묶음 + 빈 칸 말. 찾기 화면의 고른 코스 칸은 이 값과 안내 줄을 빌드 때 시·도 조각에 담아 받는다
 *  (build/place-panel-plugin.ts — 칸이 이 파일 · place-info.json 을 부르지 않게). */
export type PlaceInfoMeta = { text: string; url: string; license: string; licenseUrl: string; area: string; facility: string; asOf: string; empty: string };
export const PLACE_INFO_META: PlaceInfoMeta = { text: data.source, url: data.sourceUrl, license: data.license, licenseUrl: data.licenseUrl, area: PLACE_AREA_CREDIT, facility: PLACE_FACILITY_CREDIT, asOf: data.asOf, empty: PLACE_FACT_EMPTY };

/** 고른 장소 칸의 안내 줄. 모든 장소에 같은 줄이 같은 차례로 나온다. empty 면 value 는 "공식 안내 없음"(주소는 시·군·구까지). */
export type PlaceFact = { key: "address" | "hours" | "closed" | "fee" | "parking" | "toilet" | "tel"; label: string; value: string; empty: boolean; basis?: "area" | "near" };

const nearText = (near: { name: string; meters: number }) => `${near.name} · ${near.meters >= 1000 ? `${(near.meters / 1000).toFixed(1)}km` : `${near.meters}m`}`;

export function placeFacts(place: Pick<Place, "id" | "sido" | "city" | "fee" | "hours">): PlaceFact[] {
  const info = placeInfo(place.id);
  const row = (key: PlaceFact["key"], label: string, value: string | null | undefined, empty = PLACE_FACT_EMPTY): PlaceFact =>
    value ? { key, label, value, empty: false } : { key, label, value: empty, empty: true };
  // 공식 안내가 없을 때 쓰는 진짜 값: 주소 → 행정동 "… 일대", 주차·화장실 → 1km 안 가장 가까운 공영 시설(이름 · 거리).
  // 표준데이터로 1km 안을 찾아봤는데 없으면 모든 장소에 같은 말 "공식 안내 없음 · 1km 안 공중화장실(주차장) 자료 없음"(출처 줄도 같이).
  const near = (key: "parking" | "toilet", label: string, value: string | undefined, spot: PlaceInfo["nearParking"]): PlaceFact =>
    value ? row(key, label, value)
      : spot ? { key, label, value: `가까운 곳 ${nearText(spot)}`, empty: false, basis: "near" }
      : PLACE_FACILITY_CREDIT ? { ...row(key, label, null, `${PLACE_FACT_EMPTY} · 1km 안 ${key === "toilet" ? "공중화장실" : "주차장"} 자료 없음`), basis: "near" }
      : row(key, label, null);
  return [
    info.address ? row("address", "주소", info.address)
      : info.area ? { key: "address", label: "주소", value: `${info.area} 일대`, empty: false, basis: "area" }
      : row("address", "주소", null, `${place.sido} ${place.city} · 상세 주소 ${PLACE_FACT_EMPTY}`),
    // 사람이 공식 안내로 확인한 값(places.json)이 먼저, 없으면 TourAPI·관리 기관 안내.
    row("hours", "개방 시간", place.hours ?? info.hours),
    row("closed", "쉬는 날", info.closed),
    row("fee", "요금", place.fee ?? info.fee),
    near("parking", "주차", info.parking, info.nearParking),
    near("toilet", "화장실", info.toilet, info.nearToilet),
    row("tel", "문의", info.tel),
  ];
}

/** 화장실 안내가 "있음…"·"N곳"이면 지도 "지도에 더 보기" 층의 화장실 점에도 쓴다(공식 안내로 확인한 것만). */
export function amenitiesOf(place: Pick<Place, "id" | "amenities">): Place["amenities"] {
  const toilet = placeInfo(place.id).toilet;
  if (!toilet || !/^(있음|\d+곳|실내외 \d+곳|옥외 화장실 있음)/.test(toilet) || place.amenities?.toilet) return place.amenities;
  return { ...place.amenities, toilet: true };
}
