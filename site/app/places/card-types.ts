// 러닝 코스 카드 자료의 모양과 가벼운 도움 함수(무거운 자료 파일을 부르지 않는다 — 화면 스크립트에 실려도 작다).
import type { Place, PlaceKind } from "@/data/places";

/** 코스 길이: 선 길이(km)와 한 바퀴인지. 선이 없으면(실내 등) null. */
export type CourseLen = { km: number; loop: boolean; open?: boolean } | null;

/** 목록 작은 사진: 사진 · 코스 그림(76px 틀에 맞춘 선) · 없음(종류 그림). */
export type PlaceThumbData =
  | { kind: "photo"; src: string; fit?: "contain" }
  | { kind: "course"; d: string; start: [number, number]; end: [number, number]; loop: boolean }
  | null;

export type LengthBand = "short" | "mid" | "long";

/** 찾기 화면 카드 한 장에 쓰는 값(서버에서 만든다, card-data.ts). */
export type PlaceCardData = {
  len: CourseLen;
  /** 한 줄 설명(data/place-summary.ts placeSummary). */
  say: string;
  /** 한 번 달리는 거리의 길이 칩(3km 미만 · 3~5km · 5km 이상). 선이 없으면 null. */
  band: LengthBand | null;
  /** 코스 선이 있는지(지도 핀 순서·코스 칸). */
  line: boolean;
  /** 실내 트랙 코스 칸 글(선 없음). */
  indoor: string | null;
  amen?: Place["amenities"];
  thumb: PlaceThumbData;
  /** 폰 목록 그림(시안 2판 RaceC): 96×64 칸에 맞춘 코스 선. 선이 없으면 없음. */
  art?: { d: string; start: [number, number]; end: [number, number]; loop: boolean };
};

const MILE_KM = 1.609344;

/** 길이 글: 1km 아래는 m(트랙 한 바퀴 400m — 단위 설정과 상관없이), 그 위는 km 또는 마일(소수 한 자리). */
export function lengthText(km: number, unit: "km" | "mile" = "km") {
  if (km < 1) return `${Math.round(km * 100) * 10}m`;
  return unit === "mile" ? `${(km / MILE_KM).toFixed(1)}mi` : `${km.toFixed(1)}km`;
}

/** 카드의 코스 줄: "코스 2.3km · 왕복 4.6km" / "한 바퀴 2.4km" / "트랙 한 바퀴 400m" / "실내 · 바깥 코스 없음". (data/place-summary.ts placeLengthText 와 같은 글, 단위만 설정대로) */
export function lengthLine(len: CourseLen, kind: PlaceKind, unit: "km" | "mile" = "km") {
  if (!len) return kind === "실내" ? "실내, 바깥 코스 없음" : "코스 선 없음";
  if (len.open) return "왕복으로 달리는 길"; // 길이를 모르는 길(546)
  if (len.loop) return `${kind === "운동장" ? "트랙 " : ""}한 바퀴 ${lengthText(len.km, unit)}`;
  return `코스 ${lengthText(len.km, unit)}, 왕복 ${lengthText(len.km * 2, unit)}`;
}

/** 코스 칸 글: "4.2km · 한 바퀴" / "2.3km · 편도"(data/places-courses.ts courseText 와 같은 글, 단위만 설정대로). */
export function courseLine(len: { km: number; loop: boolean; open?: boolean }, unit: "km" | "mile" = "km") {
  if (len.open) return "왕복";
  return `${lengthText(len.km, unit)}, ${len.loop ? "한 바퀴" : "편도"}`;
}

/** 선 점을 많아야 max 개로 줄인다(작은 그림용, 처음·끝 점은 그대로). */
export function thinPath<T>(path: readonly T[], max: number): T[] {
  if (path.length <= max) return [...path];
  const step = (path.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => path[Math.round(i * step)]);
}
