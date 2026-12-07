// 대회 상세(/races/<id>/) 전용: 대회 코스 선과 높이. (R1 §3·§8, REVISION §14, MASTER_PLAN §15-23)
// 담는 것은 ① 주최 측 공식 GPX ② 공식 코스 그림을 오픈스트리트맵(OSM) 길 위에 우리가 따라 그린 선뿐이다.
// 공식 코스 그림은 복사하지 않고 링크만 둔다(officialCourseUrl). 선이 확실하지 않으면 넣지 않는다(지어낸 코스 금지).
// 한 대회에 종목마다 코스가 따로 있을 수 있다(하프·10K…). distanceLabel 은 races.json distances[].label 과 같다.
// 자료: data/race-courses.json — scripts/import-race-courses.mjs 가 코스 조사 결과에서 사람이 공식 그림과 맞춰 본 것만 옮긴다
// (확인 기록: 작업 폴더 race-courses/CHECK_NOTES.md). 읽는 곳은 lib/race-course.ts parseRaceCourses 하나.
// 화면에서는 네이버 지도 위 폴리라인으로 그리고, 지도를 못 쓰면 같은 선을 그린 지도(KoreaMap) 위에 그린다.
import raw from "./race-courses.json";
import { parseRaceCourses } from "../lib/race-course";

/** 선을 어디서 얻었나. */
export type CourseSource = "official_gpx" | "traced_official_image" | "traced_prev_edition";

export type RaceCourse = {
  /** races.json 의 대회 id */
  raceId: string;
  source: CourseSource;
  /** 어느 해 대회의 코스인지. */
  edition: number;
  /** 사람이 공식 코스 그림과 마지막으로 맞춰 본 날(YYYY-MM-DD). */
  checked: string;
  /** 어느 종목 코스인지(races.json distances[].label 과 같은 말, 예: "하프"). */
  distanceLabel: string;
  distanceKm: number;
  /** 코스 한마디(예: "평탄한 강변 왕복"). */
  summary: string;
  /** [위도, 경도] 점들. 첫 점이 출발. */
  line: readonly (readonly [number, number])[];
  /** [km, 높이 m] 점들. 없으면 오르막 그래프 칸을 숨긴다. */
  elevation?: readonly (readonly [number, number])[];
  /** 급수대 자리 [위도, 경도](공식 안내에 위치가 있을 때만). */
  water?: readonly (readonly [number, number])[];
  /** 공식 GPX 주소(있을 때만). */
  gpxUrl?: string;
  /** 공식 코스 안내 쪽(링크만). */
  officialCourseUrl?: string;
};

export const COURSE_SOURCE_LABEL: Record<CourseSource, string> = {
  official_gpx: "주최 측 GPX",
  traced_official_image: "공식 코스도를 따라 그린 선",
  traced_prev_edition: "지난 대회 코스를 따라 그린 선",
};

/** "공식 코스도를 따라 그린 선 · 2027 대회 기준 · 12/7 확인 · © OpenStreetMap 기여자"(GPX 는 OSM 줄 없이). */
export function courseCredit(course: RaceCourse) {
  const [, month, day] = course.checked.split("-").map(Number);
  const parts = [COURSE_SOURCE_LABEL[course.source], `${course.edition} 대회 기준`, `${month}/${day} 확인`];
  if (course.source !== "official_gpx") parts.push("© OpenStreetMap 기여자");
  return parts;
}

/** 코스 선이 있는 대회(대회 id → 종목별 코스, 긴 것부터). 확실한 것만 넣는다. */
export const RACE_COURSES: Readonly<Record<string, readonly RaceCourse[]>> = parseRaceCourses(raw);

const NONE: readonly RaceCourse[] = [];
export function coursesOf(raceId: string): readonly RaceCourse[] {
  return RACE_COURSES[raceId] ?? NONE;
}

/** 대표 코스 하나(가장 긴 종목). 핵심 칸·알림 칸에서 "코스 있음"을 볼 때. */
export function courseOf(raceId: string): RaceCourse | null {
  return coursesOf(raceId)[0] ?? null;
}

/** 오르막을 다 합친 높이(m). 2m 보다 작은 흔들림은 세지 않는다. */
export function totalClimb(elevation: readonly (readonly [number, number])[]) {
  let climb = 0;
  let base = elevation[0]?.[1] ?? 0;
  for (const [, height] of elevation) {
    if (height - base >= 2) { climb += height - base; base = height; } else if (height < base) base = height;
  }
  return Math.round(climb);
}
