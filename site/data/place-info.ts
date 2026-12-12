// 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의): 한국관광공사 TourAPI 에서 받은 사실, TourAPI 에 없는 칸은 관리 기관 공식 안내(official = 칸별 근거 주소),
// 주소가 없으면 행정동 경계로 찾은 "… 일대", 주차·화장실 안내가 없으면 표준데이터의 1km 안 가장 가까운 공중화장실·주차장(scripts/fill-place-info.mjs → data/place-info.json).
// 모든 장소가 한 줄씩 있다. 못 찾은 곳은 found:false — 화면은 같은 칸을 같은 차례로 두고 "공식 안내 없음"으로 적는다(칸이 사라지지 않게).
// 이 파일은 자료(place-info.json)를 부르지 않는다 — 자료는 data/place-info-data.ts(서버·카드 값), 찾기 화면의 고른 코스 칸은 시·도 조각(data/place-panel.ts).
// places.ts 와 나눠 둔 까닭: 장소 안내는 장소 쪽에서만 쓰므로, 장소 이름만 쓰는 다른 쪽(모임·오늘)의 묶음이 무거워지지 않게.
import type { Place } from "./places";

/** 안내 출처(자료 머리): 화면 출처 줄에 쓴다. */
export type PlaceInfoCredits = { info: { text: string; license: string; url: string; licenseUrl: string }; area: string; facility: string };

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

/** 빈 칸에 쓰는 말(모든 장소에 같은 말). */
export const PLACE_FACT_EMPTY = "공식 안내 없음";

/** 고른 장소 칸의 안내 줄. 모든 장소에 같은 줄이 같은 차례로 나온다. empty 면 value 는 "공식 안내 없음"(주소는 시·군·구까지). */
export type PlaceFact = { key: "address" | "hours" | "closed" | "fee" | "parking" | "toilet" | "tel"; label: string; value: string; empty: boolean; basis?: "area" | "near" };

const nearText = (near: { name: string; meters: number }) => `${near.name} · ${near.meters >= 1000 ? `${(near.meters / 1000).toFixed(1)}km` : `${near.meters}m`}`;

/** 장소 안내 줄. info = 그 곳 안내(서버는 data/place-info-data.ts, 찾기 화면은 받은 시·도 조각), facilityCredit = 표준데이터 출처 글(없으면 빈 글). */
export function placeFactsOf(place: Pick<Place, "sido" | "city" | "fee" | "hours">, info: PlaceInfo, facilityCredit: string): PlaceFact[] {
  const row = (key: PlaceFact["key"], label: string, value: string | null | undefined, empty = PLACE_FACT_EMPTY): PlaceFact =>
    value ? { key, label, value, empty: false } : { key, label, value: empty, empty: true };
  // 공식 안내가 없을 때 쓰는 진짜 값: 주소 → 행정동 "… 일대", 주차·화장실 → 1km 안 가장 가까운 공영 시설(이름 · 거리).
  // 표준데이터로 1km 안을 찾아봤는데 없으면 모든 장소에 같은 말 "공식 안내 없음 · 1km 안 공중화장실(주차장) 자료 없음"(출처 줄도 같이).
  const near = (key: "parking" | "toilet", label: string, value: string | undefined, spot: PlaceInfo["nearParking"]): PlaceFact =>
    value ? row(key, label, value)
      : spot ? { key, label, value: `가까운 곳 ${nearText(spot)}`, empty: false, basis: "near" }
      : facilityCredit ? { ...row(key, label, null, `${PLACE_FACT_EMPTY} · 1km 안 ${key === "toilet" ? "공중화장실" : "주차장"} 자료 없음`), basis: "near" }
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

