// 대회 상세(/races/<id>/) 전용: 대회 코스 선과 높이. (R1 §3·§8, REVISION §14, MASTER_PLAN §15-23)
// 담는 것은 ① 주최 측 공식 GPX ② 공식 코스 그림을 오픈스트리트맵(OSM) 길 위에 우리가 따라 그린 선뿐이다.
// 공식 코스 그림은 복사하지 않고 링크만 둔다(officialCourseUrl). 선이 확실하지 않으면 넣지 않는다(지어낸 코스 금지).
// 한 대회에 종목마다 코스가 따로 있을 수 있다(하프·10K…). distanceLabel 은 races.json distances[].label 과 같다.
// 자료: data/race-courses.json — scripts/import-race-courses.mjs 가 코스 조사 결과에서 사람이 공식 그림과 맞춰 본 것만 옮긴다
// (확인 기록: 작업 폴더 race-courses/CHECK_NOTES.md). 읽는 곳은 lib/race-course.ts parseRaceCourses 하나.
// 화면에서는 네이버 지도 위 폴리라인으로 그리고, 지도를 못 쓰면 같은 선을 그린 지도(KoreaMap) 위에 그린다.
// 선이 없는 종목(공식 코스 미발표·그림이 대략적·트레일 GPX 없음)은 지어내지 않고, 같은 틀에 출발·도착 장소 핀만 놓는다:
// data/race-venues.json(대회마다 장소 좌표·공식 쪽·종목별 이유) — 같은 import 스크립트가 옮긴다. 없으면 시·군·구 자리 + 네이버 주소 찾기.
import raw from "./race-courses.json";
import venuesRaw from "./race-venues.json";
import { parseRaceCourses, parseRaceVenues } from "../lib/race-course";

/** 선을 어디서 얻었나. */
export type CourseSource = "official_gpx" | "traced_official_image" | "traced_prev_edition";

/** 달리는 방향을 공식 자료로 확인했나(known) 아닌가(unknown). */
export type CourseDirection = "known" | "unknown";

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
  /** [위도, 경도] 점들. 점 순서 = 달리는 순서(첫 점 출발 · 끝 점 도착). 여러 바퀴면 모든 바퀴가 이어져 있다. */
  line: readonly (readonly [number, number])[];
  /**
   * 달리는 방향을 아는지(v2 ⑯-5 흐르는 화살표). known = 공식 자료(화살표·번호·km 표지 / 주최 측 GPX 기록 순서 /
   * 반환점 하나인 왕복 / 출발과 도착이 다른 편도)로 점 순서가 달리는 순서임을 확인. unknown = 공식 자료에 방향이 없음 → 화살표를 그리지 않는다.
   */
  direction: CourseDirection;
  /** 반환점(돌아서는 곳)의 line 점 번호. 없으면 칸 없음. */
  turnarounds?: readonly number[];
  /** 같은 길을 도는 바퀴 수(2 이상일 때만). line 은 모든 바퀴를 담는다. */
  laps?: number;
  /** [km, 높이 m] 점들. 없으면 오르막 그래프 칸을 숨긴다. */
  elevation?: readonly (readonly [number, number])[];
  /** 급수대 자리 [위도, 경도](공식 안내에 위치가 있을 때만). */
  water?: readonly (readonly [number, number])[];
  /** 공식 GPX 주소(있을 때만). */
  gpxUrl?: string;
  /** 공식 코스 안내 쪽(링크만). */
  officialCourseUrl?: string;
};

// 출처 글자·출처 줄·오르막 합은 lib/race-course.ts 에 둔다(화면 쪽 코드가 이 파일의 큰 JSON 을 함께 싣지 않게).
export { COURSE_SOURCE_LABEL, courseCredit, totalClimb } from "../lib/race-course";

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

/** 선이 없는 종목: 왜 없는지(쉬운 말)와 링크할 공식 쪽. 종목만 출발 장소가 다르면 그 자리. */
export type VenueNote = { reason: string; url?: string; name?: string; lat?: number; lng?: number };

/** 대회 출발·도착 장소(지도 핀). 공식 안내의 모이는 곳을 OSM·공식 코스도로 찾은 좌표. */
/** 장소 좌표의 근거: 올해 공식 · 공식(해마다 같음) · 지난 대회 · 대략. */
export type VenueBasis = "official-2027" | "official-same" | "last-year" | "approx";

export type RaceVenue = {
  raceId: string;
  /** 좌표 근거(자료에 없으면 official-2027). */
  basis: VenueBasis;
  /** 장소 이름과 좌표. 주최 측이 장소를 아직 발표하지 않았으면 없다. */
  name?: string;
  lat?: number;
  lng?: number;
  /** 사람이 확인한 날(YYYY-MM-DD). */
  checked: string;
  /** 공식 코스 안내 쪽(없으면 공식 사이트). */
  url?: string;
  /** 종목이 하나도 없는 대회의 이유. */
  reason?: string;
  /** 선이 없는 종목마다 이유(종목 이름 → 이유). */
  events: Readonly<Record<string, VenueNote>>;
};

/** 대회 id → 출발·도착 장소. */
export const RACE_VENUES: Readonly<Record<string, RaceVenue>> = parseRaceVenues(venuesRaw);

export function venueOf(raceId: string): RaceVenue | null {
  return RACE_VENUES[raceId] ?? null;
}
