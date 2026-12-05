// 장소 종류마다 쓰는 색(목록의 색 점과 지도 핀이 같은 색을 쓴다). 색은 토큰만 쓴다.
import type { CSSProperties } from "react";
import type { PlaceKind } from "@/data/places";

export const KIND_COLOR: Record<PlaceKind, string> = {
  강변: "var(--blue)",
  호수: "var(--d-half)",
  공원: "var(--green)",
  해변: "var(--gold)",
  숲길: "var(--green-ink)",
  둘레길: "var(--d-trail)",
  언덕: "var(--d-trail-ink)",
  운동장: "var(--navy)",
};

/** 색 점에 종류 색을 넘긴다(CSS 변수 --kc). */
export function kindStyle(kind: PlaceKind): CSSProperties {
  return { ["--kc" as string]: KIND_COLOR[kind] } as CSSProperties;
}
