// 장소의 코스 선(네이버 지도 위 폴리라인). [위도, 경도] 순서. 원본은 data/places-courses.json.
// 선은 실제 지도 자료로만 만든다: OpenStreetMap 의 길(footway·path·cycleway·pedestrian·track, 트랙은 leisure=track,
// 길이 없을 때는 경기장 테두리)을 이은 선, 또는 공공데이터포털로 받은 두루누비(한국관광공사) 코스 GPX 의 한 구간.
// 지어낸 선이나 다른 지도·앱(네이버·카카오·스트라바·가민 등)의 코스를 베낀 선은 넣지 않는다.
// 출처: OSM 선은 "코스 © OpenStreetMap 기여자"(ODbL), 두루누비 선은 "코스 © 두루누비·한국관광공사". /places/photo-credits/ 에 출처를 둔다.
// 실내 트랙(겨울 비닐하우스 트랙 포함)은 바깥 코스 선이 없어 선 대신 건물 위치와 "실내 트랙"을 같은 칸 모양으로 보인다.
// 싣기 전 검수(robom-site-work/place-courses/REPORT.md): 장소에서 300m 안 · 점 사이 60m 이하 · km = 하버사인 합 ·
// 종류에 맞는 길이 · 점 400개 미만 · 모양을 눈으로 확인. 단위 시험: tests/place-courses.test.mjs
import raw from "./places-courses.json";
import { PLACES, type Place } from "./places";

import { COURSE_CREDIT, DURUNUBI_CREDIT, INDOOR_NOTE, courseSourceText, courseText, type CourseOrigin } from "./course-credits";

export { COURSE_CREDIT, DURUNUBI_CREDIT, courseSourceText, courseText, type CourseOrigin };

export type PlaceCourse = {
  path: readonly (readonly [number, number])[];
  source: string;
  /** 선 길이(km, 하버사인 합). */
  km: number;
  /** 한 바퀴(시작·끝이 50m 안). false 면 장소에서 시작하는 편도 구간(왕복으로 달림). */
  loop: boolean;
  /** 선이 길의 일부일 뿐이라 길이를 모르는 곳(546). 한 바퀴도 아니고 「가다리~나다리 구간」도 아닌 길: 선을 만들 때 2km 안팎, 두루누비는 8km 에서 잘랐다. 길이를 적지 않는다. */
  open: boolean;
  /** 선 자료 출처: OpenStreetMap 또는 두루누비(한국관광공사). */
  origin: CourseOrigin;
  /** 지도 출처 줄에 적는 짧은 글. */
  credit: string;
  /** 두루누비 선이면 그 코스 이름. */
  routeName?: string;
};

type RawCourse = { path: [number, number][]; km: number; loop: boolean; osmWays?: number[]; durunubi?: { crsIdx: string; name: string } };
type RawData = {
  asOf: string; source: string; license: string; count: number;
  durunubi: { source: string; url: string; license: string; count: number };
  courses: Record<string, RawCourse>;
};
const data = raw as unknown as RawData;

/** OSM 선 출처 문구(ODbL). */
export const PLACE_COURSE_SOURCE = data.source;
export const PLACE_COURSE_LICENSE_URL = data.license;
export const PLACE_COURSES_AS_OF = data.asOf;
/** 두루누비 선 출처(한국관광공사, 공공데이터포털). */
export const DURUNUBI_SOURCE = data.durunubi.source;
export const DURUNUBI_URL = data.durunubi.url;
export const DURUNUBI_LICENSE = data.durunubi.license;

const NAMES = new Map(PLACES.map((place) => [place.id, place.name]));
const isOpen = (id: string, loop: boolean) => !loop && !/구간|~/.test(NAMES.get(id) ?? "");

export const PLACE_COURSES: Readonly<Record<string, PlaceCourse>> = Object.fromEntries(
  Object.entries(data.courses).map(([id, course]) => [
    id,
    course.durunubi
      ? { path: course.path, source: DURUNUBI_SOURCE, km: course.km, loop: course.loop, open: isOpen(id, course.loop), origin: "durunubi", credit: DURUNUBI_CREDIT, routeName: course.durunubi.name }
      : { path: course.path, source: data.source, km: course.km, loop: course.loop, open: isOpen(id, course.loop), origin: "osm", credit: COURSE_CREDIT },
  ]),
);

export function placeCourse(id: string): PlaceCourse | null {
  return PLACE_COURSES[id] ?? null;
}

// 바깥 코스 선이 없는 실내 트랙(자료 종류가 "실내"인 곳: 겨울 비닐하우스 트랙도 같은 자리라 철과 상관없이 같은 칸).
const INDOOR_IDS = new Set(PLACES.filter((place) => place.kind === "실내").map((place) => place.id));

/** 장소 칸의 코스 칸: 선이 있으면 선, 실내 트랙이면 건물 위치. 모든 장소가 둘 중 하나다(시험: tests/place-courses.test.mjs). */
export type PlaceCourseCard = { kind: "line"; course: PlaceCourse } | { kind: "indoor"; text: string; note: string };

export function placeCourseCard(place: Pick<Place, "id" | "course">): PlaceCourseCard | null {
  const course = placeCourse(place.id);
  if (course) return { kind: "line", course };
  if (INDOOR_IDS.has(place.id)) return { kind: "indoor", text: `실내 트랙${place.course ? ` · ${place.course.replace(/\s*\(.*\)$/, "")}` : ""}`, note: INDOOR_NOTE };
  return null;
}
