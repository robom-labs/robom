// 코스 조건(카드 아이콘 · 지도 거르기용): 바닥 · 밤 조명 · 신호 건널목 · 식수대 · 화장실. 원본은 data/place-conditions.json(D2 자료 묶음).
// 모든 장소가 같은 다섯 칸을 갖는다. 자료로 정할 수 없는 칸은 null — 화면은 그 칸을 숨긴다("확인 중"으로 보이지 않게).
// 출처: OpenStreetMap(ODbL, 코스 선이 지나는 길의 surface·lit 태그와 그 길 위 신호 건널목 · 식수대·화장실 점),
//       공공데이터포털 전국공중화장실표준데이터(이용허락범위 제한 없음). 지어낸 값 없음.
// 장소 쪽에서만 쓰므로 places.ts 와 나눠 둔다(모임·오늘 묶음이 무거워지지 않게).
import raw from "./place-conditions.json";

/** 코스 대부분(태그 있는 길이의 70% 이상)의 바닥. 여러 가지가 섞였으면 "섞임". */
export type PlaceSurface = "포장" | "흙길" | "트랙" | "데크" | "섞임";
/** 밤 조명이 켜진 길이 몫: 90% 이상 "전 구간", 30% 이상 "일부", 그 밑은 "없음". */
export type PlaceLit = "전 구간" | "일부" | "없음";

export type PlaceConditions = {
  surface: PlaceSurface | null;
  lit: PlaceLit | null;
  /** 코스 선에서 12m 안의 신호 건널목 수(0 = OSM 에 신호 건널목 없음). OSM 길로 만든 선만, 두루누비 선은 null. */
  signals: number | null;
  /** 코스 선에서 가장 가까운 식수대까지(300m 안만). */
  water: { meters: number } | null;
  /** 코스 선에서 가장 가까운 공중화장실까지(500m 안만). */
  toilet: { meters: number } | null;
};

const data = raw as { asOf: string; source: string; license: string; toiletSource: string; count: number; conditions: Record<string, PlaceConditions> };

export const PLACE_CONDITIONS_AS_OF = data.asOf;
export const PLACE_CONDITIONS_CREDIT = { text: data.source, license: data.license, toilet: data.toiletSource } as const;
const NONE: PlaceConditions = { surface: null, lit: null, signals: null, water: null, toilet: null };

/** 그 장소의 조건(없는 장소면 다섯 칸 모두 null). */
export function placeConditions(id: string): PlaceConditions {
  return data.conditions[id] ?? NONE;
}
