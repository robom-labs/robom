// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의): 한국관광공사 TourAPI 에서 받은 사실, TourAPI 에 없는 칸은 관리 기관 공식 안내(official = 칸별 근거 주소),
// 주소가 없으면 행정동 경계로 찾은 "… 일대", 주차·화장실 안내가 없으면 표준데이터의 1km 안 가장 가까운 공중화장실·주차장(scripts/fill-place-info.mjs → data/place-info.json).
// 모든 장소가 한 줄씩 있다. 못 찾은 곳은 found:false — 화면은 같은 칸을 같은 차례로 두고 "공식 안내 없음"으로 적는다(칸이 사라지지 않게).
// places.ts 와 나눠 둔 까닭: 장소 안내는 장소 쪽에서만 쓰므로, 장소 이름만 쓰는 다른 쪽(모임·오늘)의 묶음이 무거워지지 않게.
import raw from "./place-info.json";
import type { Place } from "./places";
import { factsOf, type PlaceFact, type PlaceInfo, type PlaceInfoMeta } from "../lib/place-facts";

export { factsOf, PLACE_FACT_EMPTY } from "../lib/place-facts";
export type { PlaceFact, PlaceInfo, PlaceInfoMeta } from "../lib/place-facts";

const data = raw as unknown as { asOf: string; source: string; sourceUrl: string; license: string; licenseUrl: string; areaSource?: string; facilitySource?: string; places: Record<string, PlaceInfo> };
export const PLACE_INFO_CREDIT = { text: data.source, license: data.license, url: data.sourceUrl, licenseUrl: data.licenseUrl } as const;
/** 일대(행정동 경계) · 가까운 화장실·주차장(표준데이터) 출처 글 */
export const PLACE_AREA_CREDIT = data.areaSource ?? "";
export const PLACE_FACILITY_CREDIT = data.facilitySource ?? "";
export const PLACE_INFO_AS_OF = data.asOf;
/** 출처 글 한 묶음(안내 칸 ⓘ). */
export const PLACE_INFO_META: PlaceInfoMeta = { text: data.source, url: data.sourceUrl, license: data.license, licenseUrl: data.licenseUrl, area: PLACE_AREA_CREDIT, facility: PLACE_FACILITY_CREDIT, asOf: data.asOf };
export const PLACE_INFO: Readonly<Record<string, PlaceInfo>> = data.places;
const NO_INFO: PlaceInfo = { found: false, checked: data.asOf };

export function placeInfo(id: string): PlaceInfo {
  return data.places[id] ?? NO_INFO;
}

/** 안내 줄(원본 전체에서). */
export function placeFacts(place: Pick<Place, "id" | "sido" | "city" | "fee" | "hours">): PlaceFact[] {
  return factsOf(place, placeInfo(place.id), PLACE_INFO_META);
}

/** 화장실 안내가 "있음…"·"N곳"이면 지도 "지도에 더 보기" 층의 화장실 점에도 쓴다(공식 안내로 확인한 것만). */
export function amenitiesOf(place: Pick<Place, "id" | "amenities">): Place["amenities"] {
  const toilet = placeInfo(place.id).toilet;
  if (!toilet || !/^(있음|\d+곳|실내외 \d+곳|옥외 화장실 있음)/.test(toilet) || place.amenities?.toilet) return place.amenities;
  return { ...place.amenities, toilet: true };
}
