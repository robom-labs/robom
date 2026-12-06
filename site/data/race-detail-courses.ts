// 대회 상세(/races/<id>/) 전용: 대회 코스 선과 높이. (R1 §3·§8, REVISION §14)
// 담는 것은 ① 주최 측 공식 GPX ② 해마다 같은 코스를 오픈스트리트맵(OSM) 길 위에 우리가 따라 그린 선뿐이다.
// 공식 코스 그림은 복사하지 않고 링크만 둔다. 선이 확실하지 않으면 넣지 않는다(지어낸 코스 금지).
// 화면에서는 네이버 지도 위 폴리라인(km 표시·출발/도착·급수대)으로 그리고, 지도를 못 쓰면 같은 선을 SVG 로 그린다.
// 선이 없는 대회는 화면에서 출발 장소 지도 + "공식 코스도 보기" + "코스 공개되면 알려 드려요"로 바뀐다.
//
// 지금은 비어 있다: OSM 자료를 직접 받아 대 보지 않은 채 기억만으로 그린 선은 "확실하다"고 할 수 없어서다.
// race-factory/detail/ 의 코스 작업(R1 §8-3 6·7번)이 끝나면 여기에 대회 id 로 더한다.

/** 선을 어디서 얻었나. */
export type CourseSource = "official_gpx" | "traced_official_image" | "traced_prev_edition";

export type RaceCourse = {
  /** races.json 의 대회 id */
  raceId: string;
  source: CourseSource;
  /** 어느 해 대회의 코스인지(지난 대회 코스 기준). */
  edition: number;
  /** 사람이 지도에서 마지막으로 확인한 날(YYYY-MM-DD). */
  checked: string;
  /** 어느 종목 코스인지(예: "하프"). */
  distanceLabel: string;
  distanceKm: number;
  /** 코스 한마디(예: "평탄한 강변 왕복"). 선·높이로 정한다. */
  summary: string;
  /** [위도, 경도] 점들. 첫 점이 출발. 출발·도착 200m 는 사생활과 상관없는 대회 코스라 그대로 둔다. */
  line: readonly (readonly [number, number])[];
  /** [km, 높이 m] 점들(Copernicus DEM). 없으면 오르막 그래프 칸을 숨긴다. */
  elevation?: readonly (readonly [number, number])[];
  /** 급수대 자리 [위도, 경도](공식 안내에 위치가 있을 때만). */
  water?: readonly (readonly [number, number])[];
  /** 공식 GPX 주소(있을 때만). */
  gpxUrl?: string;
};

export const COURSE_SOURCE_LABEL: Record<CourseSource, string> = {
  official_gpx: "주최 측 GPX",
  traced_official_image: "공식 코스도를 따라 그린 선",
  traced_prev_edition: "지난 대회 코스를 따라 그린 선",
};

/** 코스 선이 있는 대회. 확실한 것만 넣는다. */
export const RACE_COURSES: Readonly<Record<string, RaceCourse>> = {};

export function courseOf(raceId: string): RaceCourse | null {
  return RACE_COURSES[raceId] ?? null;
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
