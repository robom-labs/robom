// 장소 코스 선 출처 짧은 글(지도 출처 줄). 무거운 자료를 부르지 않아 화면 스크립트에 실려도 작다.
export type CourseOrigin = "osm" | "durunubi";
export const COURSE_CREDIT = "코스 © OpenStreetMap 기여자";
export const DURUNUBI_CREDIT = "코스 © 두루누비, 한국관광공사";
export const LINE_CREDIT: Readonly<Record<CourseOrigin, string>> = { osm: COURSE_CREDIT, durunubi: DURUNUBI_CREDIT };

/** 선 아래 작은 줄: 어떻게 달리는지 + 선 출처. */
export function courseSourceText(course: { origin: CourseOrigin; routeName?: string; loop: boolean }) {
  const how = course.loop ? "출발한 곳으로 돌아옴" : "끝에서 되돌아와 왕복";
  return course.origin === "durunubi"
    ? `${how}, 선 ${course.routeName ? `두루누비 ${course.routeName}` : "두루누비"}, 한국관광공사`
    : `${how}, 선 © OpenStreetMap 기여자`;
}

/** "4.2km · 한 바퀴" / "350m · 한 바퀴" / "2.3km · 편도". */
export function courseText(course: { km: number; loop: boolean; open?: boolean }) {
  if (course.open) return "왕복";
  const length = course.km < 1 ? `${Math.round(course.km * 100) * 10}m` : `${course.km.toFixed(1)}km`;
  return `${length}, ${course.loop ? "한 바퀴" : "편도"}`;
}

/** 공식 안내 링크 글(장소 자료 sourceUrl). */
export function sourceLinkText(url: string): string {
  return /(^|\.)data\.go\.kr\//.test(url.replace(/^https?:\/\//, "")) ? "한국관광공사 자료(공공데이터포털)" : "관리 기관 안내";
}

/** 실내 트랙 코스 칸 아래 줄. */
export const INDOOR_NOTE = "바깥 코스 선 없음, 지도에 건물 위치";

/** 코스 칸에 넘기는 값(서버는 places-courses placeCourseCard, 찾기 화면은 받은 선·카드 값으로 만든다). */
export type CourseBoxCard =
  | { kind: "line"; course: { km: number; loop: boolean; open?: boolean; origin: CourseOrigin; routeName?: string } }
  | { kind: "indoor"; text: string; note: string };
