// 장소의 코스 선(네이버 지도 위 폴리라인). [위도, 경도] 순서. 원본은 data/places-courses.json.
// 선은 OpenStreetMap 의 길(footway·path·cycleway·pedestrian·track, 트랙은 leisure=track)을 이어 만든 것만 싣는다(24판 §13·§14).
// 지어낸 선이나 다른 서비스(네이버·카카오·스트라바·가민·두루누비 등)의 코스를 베낀 선은 넣지 않는다.
// OSM 자료는 ODbL 이라 선을 그릴 때 지도 출처에 "코스 © OpenStreetMap 기여자"를 적고, /places/photo-credits/ 에 출처를 둔다.
// 싣기 전 검수(12/7, robom-site-work/place-courses/CHECK_NOTES.md): 장소에서 300m 안 · 점 사이 60m 이하 · km = 하버사인 합 ·
// 종류에 맞는 길이 · 점 400개 미만 · 모양을 눈으로 확인. 72개 중 70개를 실었다. 단위 시험: tests/place-courses.test.mjs
import raw from "./places-courses.json";

export type PlaceCourse = {
  path: readonly (readonly [number, number])[];
  source: string;
  /** 선 길이(km, 하버사인 합). */
  km: number;
  /** 한 바퀴(시작·끝이 50m 안). false 면 장소에서 시작하는 편도 구간(왕복으로 달림). */
  loop: boolean;
};

type RawCourse = { path: [number, number][]; km: number; loop: boolean; osmWays: number[] };
const data = raw as unknown as { asOf: string; source: string; license: string; count: number; courses: Record<string, RawCourse> };

/** 선 출처 문구(ODbL). */
export const PLACE_COURSE_SOURCE = data.source;
export const PLACE_COURSE_LICENSE_URL = data.license;
export const PLACE_COURSES_AS_OF = data.asOf;
/** 지도 출처 줄에 적는 짧은 글. */
export const COURSE_CREDIT = "코스 © OpenStreetMap 기여자";

export const PLACE_COURSES: Readonly<Record<string, PlaceCourse>> = Object.fromEntries(
  Object.entries(data.courses).map(([id, course]) => [id, { path: course.path, source: data.source, km: course.km, loop: course.loop }]),
);

export function placeCourse(id: string): PlaceCourse | null {
  return PLACE_COURSES[id] ?? null;
}

/** "4.2km · 한 바퀴" / "350m · 한 바퀴" / "2.3km · 편도". */
export function courseText(course: Pick<PlaceCourse, "km" | "loop">) {
  const length = course.km < 1 ? `${Math.round(course.km * 100) * 10}m` : `${course.km.toFixed(1)}km`;
  return `${length} · ${course.loop ? "한 바퀴" : "편도"}`;
}
