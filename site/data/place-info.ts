// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의): 한국관광공사 TourAPI 에서 받은 사실만(scripts/fill-place-info.mjs → data/place-info.json).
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
  checked: string;
};

const data = raw as unknown as { asOf: string; source: string; sourceUrl: string; license: string; licenseUrl: string; places: Record<string, PlaceInfo> };
export const PLACE_INFO_CREDIT = { text: data.source, license: data.license, url: data.sourceUrl, licenseUrl: data.licenseUrl } as const;
export const PLACE_INFO_AS_OF = data.asOf;
export const PLACE_INFO: Readonly<Record<string, PlaceInfo>> = data.places;
const NO_INFO: PlaceInfo = { found: false, checked: data.asOf };

export function placeInfo(id: string): PlaceInfo {
  return data.places[id] ?? NO_INFO;
}

/** 빈 칸에 쓰는 말(모든 장소에 같은 말). */
export const PLACE_FACT_EMPTY = "공식 안내 없음";

/** 고른 장소 칸의 안내 줄. 모든 장소에 같은 줄이 같은 차례로 나온다. empty 면 value 는 "공식 안내 없음"(주소는 시·군·구까지). */
export type PlaceFact = { key: "address" | "hours" | "closed" | "fee" | "parking" | "toilet" | "tel"; label: string; value: string; empty: boolean };

export function placeFacts(place: Pick<Place, "id" | "sido" | "city" | "fee" | "hours">): PlaceFact[] {
  const info = placeInfo(place.id);
  const row = (key: PlaceFact["key"], label: string, value: string | null | undefined, empty = PLACE_FACT_EMPTY): PlaceFact =>
    value ? { key, label, value, empty: false } : { key, label, value: empty, empty: true };
  return [
    row("address", "주소", info.address, `${place.sido} ${place.city} · 상세 주소 ${PLACE_FACT_EMPTY}`),
    // 사람이 공식 안내로 확인한 값(places.json)이 먼저, 없으면 TourAPI.
    row("hours", "개방 시간", place.hours ?? info.hours),
    row("closed", "쉬는 날", info.closed),
    row("fee", "요금", place.fee ?? info.fee),
    row("parking", "주차", info.parking),
    row("toilet", "화장실", info.toilet),
    row("tel", "문의", info.tel),
  ];
}

/** 화장실 안내가 "있음…"이면 지도 "지도에 더 보기" 층의 화장실 점에도 쓴다(공식 안내로 확인한 것만). */
export function amenitiesOf(place: Pick<Place, "id" | "amenities">): Place["amenities"] {
  const toilet = placeInfo(place.id).toilet;
  if (!toilet?.startsWith("있음") || place.amenities?.toilet) return place.amenities;
  return { ...place.amenities, toilet: true };
}
