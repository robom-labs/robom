// 장소 안내 자료(place-info.json)를 부르는 쪽: 서버(코스 상세·시·도 쪽·카드 값)와 자료 안내.
// 안내 줄 만들기·종류는 data/place-info.ts(자료 없이). 찾기 화면의 고른 코스 칸은 이 파일 대신 시·도 조각을 받는다(build/place-panel-plugin.ts).
import raw from "./place-info.json";
import { placeFactsOf, type PlaceFact, type PlaceInfo, type PlaceInfoCredits } from "./place-info";
import type { Place } from "./places";

export { PLACE_FACT_EMPTY, type PlaceFact, type PlaceInfo } from "./place-info";

const data = raw as unknown as { asOf: string; source: string; sourceUrl: string; license: string; licenseUrl: string; areaSource?: string; facilitySource?: string; places: Record<string, PlaceInfo> };
export const PLACE_INFO_CREDIT = { text: data.source, license: data.license, url: data.sourceUrl, licenseUrl: data.licenseUrl } as const;
/** 일대(행정동 경계) · 가까운 화장실·주차장(표준데이터) 출처 글 */
export const PLACE_AREA_CREDIT = data.areaSource ?? "";
export const PLACE_FACILITY_CREDIT = data.facilitySource ?? "";
export const PLACE_INFO_AS_OF = data.asOf;
export const PLACE_INFO: Readonly<Record<string, PlaceInfo>> = data.places;
export const PLACE_INFO_CREDITS: PlaceInfoCredits = { info: PLACE_INFO_CREDIT, area: PLACE_AREA_CREDIT, facility: PLACE_FACILITY_CREDIT };
const NO_INFO: PlaceInfo = { found: false, checked: data.asOf };

export function placeInfo(id: string): PlaceInfo {
  return data.places[id] ?? NO_INFO;
}

export function placeFacts(place: Pick<Place, "id" | "sido" | "city" | "fee" | "hours">): PlaceFact[] {
  return placeFactsOf(place, placeInfo(place.id), PLACE_FACILITY_CREDIT);
}

/** 화장실 안내가 "있음…"·"N곳"이면 지도 "지도에 더 보기" 층의 화장실 점에도 쓴다(공식 안내로 확인한 것만). */
export function amenitiesOf(place: Pick<Place, "id" | "amenities">): Place["amenities"] {
  const toilet = placeInfo(place.id).toilet;
  if (!toilet || !/^(있음|\d+곳|실내외 \d+곳|옥외 화장실 있음)/.test(toilet) || place.amenities?.toilet) return place.amenities;
  return { ...place.amenities, toilet: true };
}
