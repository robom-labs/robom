// 장소 안내의 모양과 칸 만들기(lib — 자료 파일 없이 — 값은 부르는 쪽이 넘긴다). 서버 쪽은 data/place-info.ts(원본 전체),
// 찾기 화면의 고른 코스 칸은 시·도 몫만 받은 값(data/place-panel.ts, v2 6+7 2차)을 넘긴다.
import type { Place } from "../data/places";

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

/** 안내 출처 글(자료 파일 머리): TourAPI · 행정동 경계 · 가까운 시설 표준데이터. */
export type PlaceInfoMeta = { text: string; url: string; license: string; licenseUrl: string; area: string; facility: string; asOf: string };

/** 빈 칸에 쓰는 말(모든 장소에 같은 말). */
export const PLACE_FACT_EMPTY = "공식 안내 없음";

/** 고른 장소 칸의 안내 줄. 모든 장소에 같은 줄이 같은 차례로 나온다. empty 면 value 는 "공식 안내 없음"(주소는 시·군·구까지). */
export type PlaceFact = { key: "address" | "hours" | "closed" | "fee" | "parking" | "toilet" | "tel"; label: string; value: string; empty: boolean; basis?: "area" | "near" };

const nearText = (near: { name: string; meters: number }) => `${near.name} · ${near.meters >= 1000 ? `${(near.meters / 1000).toFixed(1)}km` : `${near.meters}m`}`;

/** 안내 줄(모든 장소에 같은 줄이 같은 차례로). info = 그 장소 안내(없으면 null), meta = 출처 글. */
export function factsOf(place: Pick<Place, "sido" | "city" | "fee" | "hours">, info: PlaceInfo | null, meta: Pick<PlaceInfoMeta, "facility">): PlaceFact[] {
  info ??= { found: false, checked: "" };
  const row = (key: PlaceFact["key"], label: string, value: string | null | undefined, empty = PLACE_FACT_EMPTY): PlaceFact =>
    value ? { key, label, value, empty: false } : { key, label, value: empty, empty: true };
  // 공식 안내가 없을 때 쓰는 진짜 값: 주소 → 행정동 "… 일대", 주차·화장실 → 1km 안 가장 가까운 공영 시설(이름 · 거리).
  // 표준데이터로 1km 안을 찾아봤는데 없으면 모든 장소에 같은 말 "공식 안내 없음 · 1km 안 공중화장실(주차장) 자료 없음"(출처 줄도 같이).
  const near = (key: "parking" | "toilet", label: string, value: string | undefined, spot: PlaceInfo["nearParking"]): PlaceFact =>
    value ? row(key, label, value)
      : spot ? { key, label, value: `가까운 곳 ${nearText(spot)}`, empty: false, basis: "near" }
      : meta.facility ? { ...row(key, label, null, `${PLACE_FACT_EMPTY} · 1km 안 ${key === "toilet" ? "공중화장실" : "주차장"} 자료 없음`), basis: "near" }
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
