// 찾는 말마다 한 쪽(PLAN_355). 주소 조각은 여기 한 곳에만: 쪽 파일과 사이트맵(scripts/site-routes.mjs)이 같이 읽는다.
/** 체감 온도 쪽: 주소, 부르는 말, 옷차림 단계(data/outfit-v24.json levels 순서). */
export const TEMPS = [
  ["minus-15", "영하 15도", 0], ["minus-10", "영하 10도", 1], ["minus-5", "영하 5도", 2], ["minus-3", "영하 3도", 3],
  ["0", "0도", 4], ["5", "5도", 5], ["10", "10도", 6], ["15", "15도", 7], ["18", "18도", 8], ["20", "20도", 9], ["25", "25도", 10], ["30", "30도", 11],
];
/** 계절과 날씨 쪽: 주소, 부르는 말, 옷차림 단계 처음과 끝, 뒤에 붙는 말. */
export const SEASONS = [
  ["winter", "겨울", 0, 5, "영하 15도부터 5도까지"], ["spring-fall", "봄 가을", 6, 8, "10도부터 18도까지"], ["summer", "여름", 9, 11, "20도부터 30도까지"],
];
/** 1km 페이스(초). */
export const PACES = [210, 240, 270, 300, 330, 360, 390, 420, 450, 480, 510, 540];
/** 목표 기록: 종목, 초, 별명. */
export const GOALS = [
  ["full", 10800, "서브3"], ["full", 12600, "서브330"], ["full", 14400, "서브4"], ["full", 16200, "서브430"], ["full", 18000, "서브5"],
  ["half", 5400, ""], ["half", 6300, ""], ["half", 7200, ""], ["half", 8100, ""], ["half", 9000, ""],
  ["10k", 2400, ""], ["10k", 2700, ""], ["10k", 3000, ""], ["10k", 3600, ""], ["10k", 4200, ""],
  ["5k", 1200, ""], ["5k", 1500, ""], ["5k", 1800, ""],
];
export const WEEKS = [10, 15, 20, 30, 40, 50, 60, 80, 100];
/** 코스 길이: 주소, 부르는 거리, 담는 범위(km, 끝은 빼고). */
export const LENGTHS = [["1km", 1, 0.7, 1.5], ["2km", 2, 1.5, 2.5], ["3km", 3, 2.5, 4], ["5km", 5, 4, 100]];
/** 코스 종류: 주소, 부르는 말, 장소 종류. */
export const KINDS = [["river", "강변", "강변"], ["stream", "하천", "하천"], ["lake", "호수", "호수"], ["beach", "바다", "해변"], ["park", "공원", "공원"], ["forest", "숲길", "숲길"], ["track", "운동장", "운동장"]];

export const paceSlug = (sec) => `${Math.floor(sec / 60)}-${String(sec % 60).padStart(2, "0")}`;
/** @param {readonly [string, number, ...string[]] | readonly (string | number)[]} goal */
export const goalSlug = (goal) => { const sec = Number(goal[1]); return `${goal[0]}-${Math.floor(sec / 3600)}-${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}`; };

export const searchRoutes = [
  ...TEMPS.map(([slug]) => `/guide/what-to-wear/${slug}/`), ...SEASONS.map(([slug]) => `/guide/what-to-wear/${slug}/`),
  ...PACES.map((sec) => `/tools/pace/${paceSlug(sec)}/`), ...GOALS.map((goal) => `/tools/splits/${goalSlug(goal)}/`),
  "/guide/training/", ...WEEKS.map((km) => `/guide/training/${km}km/`),
  ...LENGTHS.map(([slug]) => `/places/length/${slug}/`), ...KINDS.map(([slug]) => `/places/kind/${slug}/`),
];
