// 장소 종류마다 다른 색과 그림(MASTER_PLAN §15-8: 강변·공원·호수·언덕·트랙이 한눈에 구분되게). 목록 표시·종류 칩·지도 핀이 같은 색·그림을 쓴다.
// 그림은 24칸 선 그림(path d) 하나씩. 지도 핀 안에는 흰 선으로, 목록에서는 종류 색 동그라미 안에 그린다.
import { Fragment, type CSSProperties } from "react";
import type { PlaceKind } from "@/data/places";

export const KIND_COLOR: Record<PlaceKind, string> = {
  강변: "var(--blue)",
  하천: "#0e8fa8",
  호수: "var(--d-half)",
  공원: "var(--green)",
  해변: "var(--gold)",
  숲길: "var(--green-ink)",
  둘레길: "var(--d-trail)",
  성곽길: "#8a5a44",
  언덕: "var(--d-trail-ink)",
  운동장: "var(--navy)",
  실내: "var(--blue-ink)",
};

/** 종류 그림(24칸). 강변 = 물결 두 줄, 하천 = 굽은 물줄기, 호수 = 둥근 물과 잔물결, 공원 = 나무, 해변 = 해와 물결, 숲길 = 나무 두 그루,
 *  둘레길 = 한 바퀴 화살표, 성곽길 = 성가퀴(톱니 담), 언덕 = 봉우리, 운동장 = 트랙, 실내 = 지붕 아래 트랙. */
export const KIND_GLYPH: Record<PlaceKind, string> = {
  강변: "M3 9.5c2-2 3.5-2 5.5 0s3.5 2 5.5 0 3.5-2 5.5 0M3 15.5c2-2 3.5-2 5.5 0s3.5 2 5.5 0 3.5-2 5.5 0",
  하천: "M7 3c0 4 5 4 5 9s-5 5-5 9M13 3c0 4 5 4 5 9s-5 5-5 9",
  호수: "M3.5 13c0-3.3 3.8-5.5 8.5-5.5s8.5 2.2 8.5 5.5-3.8 5.5-8.5 5.5-8.5-2.2-8.5-5.5zM8.5 13h7",
  공원: "M12 21v-5M12 3l-6 8h3.5L6 16h12l-3.5-5H18z",
  해변: "M3.5 18c2-2 3.5-2 5.5 0s3.5 2 5.5 0 3.5-2 5.5 0M7.5 13a4.5 4.5 0 0 1 9 0M12 4v2.5M5.5 7l1.5 1.5M18.5 7L17 8.5",
  숲길: "M7.5 20v-3.5M16.5 20v-3.5M7.5 4l-4 7h2.5l-2.5 5.5h8l-2.5-5.5h2.5zM16.5 7l-3.5 5.5h7z",
  둘레길: "M18.5 12a6.5 6.5 0 1 1-2-4.7M18.5 4v4h-4",
  성곽길: "M3 20V9h3V6h3v3h2V6h2v3h2V6h3v3h3v11zM10 20v-4a2 2 0 0 1 4 0v4",
  언덕: "M2.5 19l6.5-10 3.5 5 2.5-3 6.5 8z",
  운동장: "M8 5.5h8a6.5 6.5 0 0 1 0 13H8a6.5 6.5 0 0 1 0-13zM8.5 9.5h7a2.5 2.5 0 0 1 0 5h-7a2.5 2.5 0 0 1 0-5z",
  실내: "M2.5 10.5L12 4l9.5 6.5M8.5 12.5h7a3.5 3.5 0 0 1 0 7h-7a3.5 3.5 0 0 1 0-7z",
};

/**
 * 종류 칩(§54, 11개): 트랙 · 강변 · 하천 · 바다 · 공원 · 호수 · 언덕 · 숲길 · 둘레길 · 성곽길 · 실내. 자료 종류와 1:1(이름만 트랙 = 운동장, 바다 = 해변).
 * 칩·지도 핀·목록 표시가 같은 색·그림을 쓴다. 실내(겨울 비닐하우스 트랙 포함)는 운영 기간 안에만 실내로 셈(placesOn).
 */
export const KIND_FILTERS = [
  { id: "트랙", kinds: ["운동장"], icon: "운동장" },
  { id: "강변", kinds: ["강변"], icon: "강변" },
  { id: "하천", kinds: ["하천"], icon: "하천" },
  { id: "바다", kinds: ["해변"], icon: "해변" },
  { id: "공원", kinds: ["공원"], icon: "공원" },
  { id: "호수", kinds: ["호수"], icon: "호수" },
  { id: "언덕", kinds: ["언덕"], icon: "언덕" },
  { id: "숲길", kinds: ["숲길"], icon: "숲길" },
  { id: "둘레길", kinds: ["둘레길"], icon: "둘레길" },
  { id: "성곽길", kinds: ["성곽길"], icon: "성곽길" },
  { id: "실내", kinds: ["실내"], icon: "실내" },
] as const satisfies readonly { id: string; kinds: readonly PlaceKind[]; icon: PlaceKind }[];
export type KindFilterId = (typeof KIND_FILTERS)[number]["id"];
const FILTER_OF = new Map<PlaceKind, (typeof KIND_FILTERS)[number]>(KIND_FILTERS.flatMap((filter) => filter.kinds.map((kind) => [kind, filter] as const)));
/** 그 종류가 들어가는 칩. */
export function kindFilter(kind: PlaceKind) { return FILTER_OF.get(kind) ?? KIND_FILTERS[0]; }
/** 칩·핀에 쓰는 색·그림의 종류(같은 칩이면 같은 그림). */
export const kindIconOf = (kind: PlaceKind): PlaceKind => kindFilter(kind).icon;
/** 화면에 적는 종류 이름(칩 이름과 같게: 운동장 → 트랙, 해변 → 바다). */
export const kindName = (kind: PlaceKind): string => kindFilter(kind).id;

/** 종류 색을 CSS 변수(--kc)로 넘긴다. */
export function kindStyle(kind: PlaceKind): CSSProperties {
  return { ["--kc" as string]: KIND_COLOR[kind] } as CSSProperties;
}

/** 종류 색 동그라미 안의 흰 선 그림. 말(종류 이름)은 옆에 따로 적는다. */
export function KindIcon({ kind, size = 20 }: { kind: PlaceKind; size?: number }) {
  return (
    <span className="pl-kicon" style={{ ...kindStyle(kind), width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={Math.round(size * 0.68)} height={Math.round(size * 0.68)}><path d={KIND_GLYPH[kind]} /></svg>
    </span>
  );
}

/** 종류 표시: 그림 + 이름. */
export function KindLabel({ kind }: { kind: PlaceKind }) {
  return <span className="pl-kind"><KindIcon kind={kindIconOf(kind)} size={18} />{kindName(kind)}</span>;
}

/** 코스 설명: "~"(구간 잇기) 뒤에서 줄을 바꿀 수 있게(<wbr>). 한글 붙여 쓰기(keep-all)에서는 "(선암호수공원~신선산~…)" 이
 *  한 낱말이 되어 좁은 카드에서 한 줄을 거의 다 쓰고 끝만 셋째 줄로 넘어가던 것(WebKit fitcheck lines). */
export function CourseText({ text }: { text: string }) {
  const parts = text.split("~");
  return <span>{parts.map((part, i) => (i < parts.length - 1 ? <Fragment key={i}>{part}~<wbr /></Fragment> : <Fragment key={i}>{part}</Fragment>))}</span>;
}

