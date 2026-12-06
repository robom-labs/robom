// 내 정보·설정 미리 보기에만 쓰는 예시 러너 "피리"의 더 자세한 자료. 디자인 보드 PcMe·PcSettings 와 같은 숫자다.
// 진짜 회원 자료가 아니다. 화면에는 늘 "미리 보기" 띠가 함께 보인다. 공통 값(레벨·온도·내 대회)은 preview-runner 에서 읽는다.
// 날짜는 이야기 날짜(12/6 기준)로 적었다. 화면은 meStory(clock)·StoryDate 로 진짜 오늘에 맞춰 민 날짜·거리(올해·시즌)를 쓴다.
import { PREVIEW_HALF_FORECAST_SEC, previewRunner } from "./preview-runner";
import { DAILY_GYM, DAILY_KM, storyDayIndex } from "./log-daily";
import { PREVIEW_WEEK, SEASON_FROM, SEASON_TO, previewSeason, previewYear } from "../lib/preview-story";
import { dottedIso, isoPlus, storyDateText, type PreviewClock } from "../lib/preview-clock";

export type BadgeFamilyKey = "first" | "race" | "distance" | "streak" | "explore" | "time" | "record" | "gym" | "together" | "season";

export type Badge = {
  id: string;
  family: BadgeFamilyKey;
  name: string;
  /** 받는 법 */
  how: string;
  /** 받은 날("2026. 11. 8"). 아직이면 없음 */
  date?: string;
  /** 아직 못 받은 배지: 지금 어디까지, 얼마나 남았나, 몇 % */
  progress?: { now: string; left: string; pct: number };
  /** 배지 그림 가운데 글자(짧게) */
  mark: string;
  xp: number;
  title: string;
  go?: { href: string; label: string };
};

export type BadgeFamily = { key: BadgeFamilyKey; name: string; span: number; hue: string; ink: string };

export const BADGE_FAMILIES: readonly BadgeFamily[] = [
  { key: "first", name: "처음", span: 5, hue: "#f35f46", ink: "#c2321a" },
  { key: "race", name: "대회", span: 3, hue: "#1d3047", ink: "#1d3047" },
  { key: "distance", name: "누적 거리", span: 8, hue: "#e59a00", ink: "#7a5200" },
  { key: "streak", name: "꾸준함", span: 5, hue: "#1fbf75", ink: "#0a6a3c" },
  { key: "explore", name: "탐험", span: 3, hue: "#5b8dff", ink: "#2c5bd6" },
  { key: "time", name: "시간과 날씨", span: 4, hue: "#6a4fd6", ink: "#4b34a8" },
  { key: "record", name: "내 최고 기록", span: 4, hue: "#e2563c", ink: "#a8301a" },
  { key: "gym", name: "헬스", span: 2, hue: "#139a9a", ink: "#0b6b6b" },
  { key: "together", name: "함께", span: 2, hue: "#d94f86", ink: "#a32c5e" },
  { key: "season", name: "시즌 한정", span: 3, hue: "#3d9ad6", ink: "#1f6699" },
];

export const BADGES: readonly Badge[] = [
  { id: "f_run", family: "first", name: "첫 달리기", how: "로봄으로 처음 달리기", date: "2024. 9. 7", mark: "1", xp: 30, title: "첫 달리기" },
  { id: "f_5k", family: "first", name: "첫 5K", how: "한 번에 5km 달리기", date: "2024. 10. 12", mark: "5K", xp: 50, title: "5K 러너" },
  { id: "f_10k", family: "first", name: "첫 10K", how: "한 번에 10km 달리기", date: "2025. 4. 19", mark: "10K", xp: 100, title: "10K 러너" },
  { id: "f_half", family: "first", name: "첫 하프", how: "한 번에 21.1km 달리기", date: "2026. 10. 18", mark: "21.1", xp: 200, title: "하프 러너" },
  { id: "f_full", family: "first", name: "첫 풀", how: "한 번에 42.195km 달리기", progress: { now: "가장 길게 21.1km", left: "21.1km 더", pct: 50 }, mark: "42", xp: 300, title: "풀코스 러너" },
  { id: "r_1", family: "race", name: "첫 완주", how: "대회 1번 완주", progress: { now: "안중근 평화 마라톤 하프", left: "3월 7일", pct: 0 }, mark: "1", xp: 100, title: "대회 완주자", go: { href: "/races/ahn-jung-geun-peace-marathon/", label: "내 대회 보기" } },
  { id: "r_5", family: "race", name: "대회 5번", how: "대회 5번 완주", progress: { now: "0 / 5번", left: "5번 남음", pct: 0 }, mark: "5", xp: 150, title: "대회 단골" },
  { id: "r_10", family: "race", name: "대회 10번", how: "대회 10번 완주", progress: { now: "0 / 10번", left: "10번 남음", pct: 0 }, mark: "10", xp: 300, title: "대회 10번" },
  { id: "d_100", family: "distance", name: "100km", how: "모두 합쳐 100km 달리기", date: "2024. 12. 1", mark: "100", xp: 30, title: "100km 러너" },
  { id: "d_500", family: "distance", name: "500km", how: "모두 합쳐 500km 달리기", date: "2025. 6. 14", mark: "500", xp: 50, title: "500km 러너" },
  { id: "d_1000", family: "distance", name: "1,000km", how: "모두 합쳐 1,000km 달리기", date: "2025. 11. 8", mark: "1K", xp: 100, title: "1,000km 러너" },
  { id: "d_2000", family: "distance", name: "2,000km", how: "모두 합쳐 2,000km 달리기", date: "2026. 8. 15", mark: "2K", xp: 150, title: "2,000km 러너" },
  { id: "y_1300", family: "distance", name: "올해 1,300km", how: "2026년에 1,300km 달리기", progress: { now: "1,284 / 1,300km", left: "16km 남음", pct: 99 }, mark: "1.3K", xp: 100, title: "올해 1,300km", go: { href: "/plan/", label: "오늘 롱런 90분 보기" } },
  { id: "d_5000", family: "distance", name: "5,000km", how: "모두 합쳐 5,000km 달리기", progress: { now: "2,416 / 5,000km", left: "2,584km 남음", pct: 48 }, mark: "5K", xp: 200, title: "5,000km 러너" },
  { id: "d_earth", family: "distance", name: "지구 한 바퀴", how: "모두 합쳐 40,075km 달리기", progress: { now: "2,416 / 40,075km", left: "37,659km 남음", pct: 6 }, mark: "40K", xp: 300, title: "지구 한 바퀴" },
  { id: "s_4", family: "streak", name: "4주 연속", how: "주 3회 이상, 4주 이어서", date: "2026. 11. 15", mark: "4주", xp: 50, title: "4주 연속" },
  { id: "s_8", family: "streak", name: "8주 연속", how: "주 3회 이상, 8주 이어서", progress: { now: "6 / 8주", left: "2주 남음", pct: 75 }, mark: "8주", xp: 80, title: "8주 연속", go: { href: "/plan/", label: "다음 주 훈련 보기" } },
  { id: "s_12", family: "streak", name: "12주 연속", how: "주 3회 이상, 12주 이어서", progress: { now: "6 / 12주", left: "6주 남음", pct: 50 }, mark: "12주", xp: 120, title: "석 달 개근" },
  { id: "s_26", family: "streak", name: "26주 연속", how: "주 3회 이상, 26주 이어서", progress: { now: "6 / 26주", left: "20주 남음", pct: 23 }, mark: "26주", xp: 200, title: "반년 개근" },
  { id: "s_52", family: "streak", name: "52주 연속", how: "주 3회 이상, 52주 이어서", progress: { now: "6 / 52주", left: "46주 남음", pct: 12 }, mark: "52주", xp: 300, title: "일 년 개근" },
  { id: "e_10", family: "explore", name: "새 코스 10곳", how: "서로 다른 코스 10곳 달리기", date: "2026. 9. 21", mark: "10", xp: 50, title: "코스 탐험가" },
  { id: "e_5", family: "explore", name: "시·도 5곳", how: "시·도 5곳에서 달리기", progress: { now: "서울·경기·부산·대전 4곳", left: "1곳 남음", pct: 80 }, mark: "5", xp: 100, title: "전국 러너", go: { href: "/places/", label: "다른 지역 코스 보기" } },
  { id: "e_bridge", family: "explore", name: "한강 다리 모두", how: "한강 다리를 모두 지나기", progress: { now: "12 / 31개", left: "19개 남음", pct: 39 }, mark: "31", xp: 200, title: "한강 정복자" },
  { id: "t_dawn", family: "time", name: "새벽 러너", how: "오전 6시 전에 20번 달리기", date: "2026. 11. 8", mark: "6AM", xp: 80, title: "새벽 러너" },
  { id: "t_night", family: "time", name: "밤 러너", how: "밤 9시 넘어 20번 달리기", date: "2026. 7. 3", mark: "9PM", xp: 80, title: "밤 러너" },
  { id: "t_rain", family: "time", name: "비 오는 날", how: "비 오는 날 5번 달리기", date: "2026. 7. 18", mark: "비", xp: 50, title: "빗속 러너" },
  { id: "t_snow", family: "time", name: "첫눈 러닝", how: "첫눈 오는 날 달리기", progress: { now: "올겨울 첫눈", left: "첫눈 오는 날", pct: 0 }, mark: "눈", xp: 80, title: "첫눈 러너" },
  { id: "p_pb", family: "record", name: "기록 깨기", how: "내 최고 기록 새로 쓰기", date: "2026. 11. 20", mark: "PB", xp: 50, title: "기록 깬 러너" },
  { id: "p_600", family: "record", name: "6:00 벽", how: "10K를 1km 6분 안쪽으로", date: "2025. 5. 3", mark: "6:00", xp: 50, title: "6분 벽 넘음" },
  { id: "p_530", family: "record", name: "5:30 벽", how: "10K를 1km 5분 30초 안쪽으로", date: "2026. 6. 6", mark: "5:30", xp: 100, title: "5:30 벽 넘음" },
  { id: "p_500", family: "record", name: "5:00 벽", how: "10K를 1km 5분 안쪽으로", progress: { now: "지금 1km 5:13", left: "13초 남음", pct: 57 }, mark: "5:00", xp: 150, title: "5분 벽 넘음", go: { href: "/plan/", label: "10K 50분 깨기 플랜 보기" } },
  { id: "g_prog", family: "gym", name: "프로그램 완주", how: "헬스 프로그램 하나 끝까지", progress: { now: "러너 엉덩이 6주 · 3 / 6주", left: "3주 남음", pct: 50 }, mark: "6주", xp: 100, title: "프로그램 완주" },
  { id: "g_4w", family: "gym", name: "4주 개근", how: "헬스를 4주 동안 빠짐없이", progress: { now: "3 / 4주", left: "1주 남음", pct: 75 }, mark: "4주", xp: 80, title: "헬스 개근", go: { href: "/train/", label: "헬스 훈련 보기" } },
  { id: "c_meet5", family: "together", name: "정모 5번", how: "정모에 5번 참석", progress: { now: "4 / 5번", left: "1번 남음", pct: 80 }, mark: "5", xp: 80, title: "정모 단골", go: { href: "/meet/", label: "정모 보러 가기" } },
  { id: "c_cheer", family: "together", name: "응원 100번", how: "다른 러너에게 응원 100번", date: "2026. 10. 3", mark: "100", xp: 50, title: "응원 대장" },
  { id: "z_blossom", family: "season", name: "벚꽃 러닝", how: "2026 벚꽃 필 때 5번 달리기", date: "2026. 4. 5", mark: "봄", xp: 80, title: "벚꽃 러너" },
  { id: "z_winter", family: "season", name: "겨울 눈꽃", how: "겨울 시즌에 200km 달리기", progress: { now: "12.2 / 200km · 2월 28일까지", left: "187.8km 남음", pct: 6 }, mark: "200", xp: 150, title: "겨울 러너" },
  { id: "z_newyear", family: "season", name: "새해 첫 달리기", how: "2027년 1월 1일에 달리기", progress: { now: "1월 1일 하루", left: "1월 1일", pct: 0 }, mark: "1.1", xp: 50, title: "새해 첫 러너" },
];

export const BADGES_GOT = BADGES.filter((badge) => badge.date).length;
export const BADGES_TOTAL = BADGES.length;
export const badgeById = (id: string) => BADGES.find((badge) => badge.id === id);
export const familyOf = (key: BadgeFamilyKey) => BADGE_FAMILIES.find((family) => family.key === key)!;

const p = previewRunner;

// ── 미리 보기 시계로 민 값 ──
const n = (value: number) => value.toLocaleString("ko-KR");
/** "2026. 11. 8" 이야기 날짜 → 민 날짜 "2026. 11. 9" */
export const shiftDotted = (clock: PreviewClock, text: string) => storyDateText(clock.at(dottedIso(text)), "dotted");
/** 이야기 기록에서 [from, to) 진짜 날짜 동안 헬스 한 날 수. */
function gymDays(clock: PreviewClock, from: string, to: string) {
  const a = Math.max(0, storyDayIndex(isoPlus(from, -clock.offset)));
  const b = Math.min(DAILY_GYM.length, storyDayIndex(isoPlus(to, -clock.offset)));
  let count = 0;
  for (let day = a; day < b; day += 1) if (DAILY_GYM[day] === "1") count += 1;
  return count;
}
/** 이야기 기록에서 [from, to) 진짜 날짜 동안 가장 길게 달린 하루(km). */
function longestDay(clock: PreviewClock, from: string, to: string) {
  const a = Math.max(0, storyDayIndex(isoPlus(from, -clock.offset)));
  const b = Math.min(DAILY_KM.length, storyDayIndex(isoPlus(to, -clock.offset)));
  let best = 0;
  for (let day = a; day < b; day += 1) best = Math.max(best, DAILY_KM[day]);
  return best;
}
/** 시즌 목표를 넘은 날(진짜 날짜). 못 넘었으면 null. */
function seasonReachedOn(clock: PreviewClock, goalKm: number, end: string) {
  let km = 0;
  for (let iso = SEASON_FROM; iso < end; iso = isoPlus(iso, 1)) {
    const index = storyDayIndex(isoPlus(iso, -clock.offset));
    km += index >= 0 && index < DAILY_KM.length ? DAILY_KM[index] : 0;
    if (km >= goalKm) return iso;
  }
  return null;
}
const NEW_YEAR = "2027-01-01";

/** 그날의 내 정보 값: 배지(받은 날·진행), 올해 결산, 누적 표, 시즌. 12/6 이면 적어 둔 값 그대로다. */
export function meStory(clock: PreviewClock) {
  const year = previewYear(clock);
  const season = previewSeason(clock);
  const yearHours = Math.round((year.km * meYear.hours) / 1284);
  const yearRuns = year.runs;
  const yearTimes = Math.round((meYear.top.times * yearRuns) / meYear.runs);
  const trips = year.km / 400;
  const yearCard = { year: year.year, km: year.km.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), compare: trips >= 1 ? `서울→부산 ${Math.floor(trips)}번` : `서울→부산 ${Math.round(trips * 100)}%`, hours: yearHours, runs: yearRuns, top: { place: meYear.top.place, times: yearTimes }, goalKm: year.goalKm };
  const yearLong = longestDay(clock, `${year.year}-01-01`, clock.today);
  const totals: Record<string, { km: string; hours: string; runs: string; gym: string; long: string }> = {
    [`${year.year}년`]: { km: n(Math.round(year.km)), hours: n(yearHours), runs: n(yearRuns), gym: n(gymDays(clock, `${year.year}-01-01`, clock.today)), long: yearLong.toFixed(1) },
    전체: { ...meTotals.전체 },
  };
  const seasonEnd = clock.today > SEASON_TO ? isoPlus(SEASON_TO, 1) : clock.today;
  const reachedOn = season.reached ? seasonReachedOn(clock, season.goalKm, seasonEnd) : null;
  const newYearIndex = storyDayIndex(isoPlus(NEW_YEAR, -clock.offset));
  const newYearRan = clock.today > NEW_YEAR && newYearIndex >= 0 && newYearIndex < DAILY_KM.length && DAILY_KM[newYearIndex] > 0;
  const raceLeft = clock.daysUntil(p.myRace.date);
  const badges: Badge[] = BADGES.map((badge) => {
    if (badge.date) return { ...badge, date: shiftDotted(clock, badge.date) };
    if (badge.id === "y_1300") {
      return year.reached
        ? { ...badge, how: `${year.year}년에 1,300km 달리기`, progress: undefined, date: storyDateText(clock.yesterday, "dotted") }
        : { ...badge, how: `${year.year}년에 1,300km 달리기`, progress: { now: `${n(Math.round(year.km))} / ${n(year.goalKm)}km`, left: `${n(Math.round(year.left))}km 남음`, pct: Math.round((year.km / year.goalKm) * 100) } };
    }
    if (badge.id === "z_winter") {
      if (reachedOn) return { ...badge, progress: undefined, date: storyDateText(reachedOn, "dotted") };
      return { ...badge, progress: season.ended ? { now: `${season.km} / ${season.goalKm}km · 시즌 끝남`, left: "끝남", pct: Math.round((season.km / season.goalKm) * 100) } : { now: `${season.km} / ${season.goalKm}km · 2월 28일까지`, left: `${season.left.toFixed(1)}km 남음`, pct: Math.round((season.km / season.goalKm) * 100) } };
    }
    if (badge.id === "z_newyear") {
      if (newYearRan) return { ...badge, progress: undefined, date: storyDateText(NEW_YEAR, "dotted") };
      if (clock.today === NEW_YEAR) return { ...badge, progress: { now: "1월 1일 하루", left: "오늘", pct: 0 } };
      if (clock.today > NEW_YEAR) return { ...badge, progress: { now: "1월 1일 하루", left: "지나감", pct: 0 } };
    }
    if (badge.id === "r_1" && raceLeft < 0) return { ...badge, progress: { now: "다음 대회", left: "대회 고르기", pct: 0 } };
    return badge;
  });
  return {
    badges,
    badgesGot: badges.filter((badge) => badge.date).length,
    year: yearCard,
    totals,
    season: { ...meSeason, km: season.km, ended: season.ended, reached: season.reached, left: season.left },
    yearLeft: year.left,
    yearKm: year.km,
  };
}
export type MeStory = ReturnType<typeof meStory>;

export const meProfile = {
  nickname: p.nickname,
  region: p.region,
  together: "함께한 지 2년 3개월",
  /** 지금 쓰는 칭호 = 새벽 러너 배지 */
  titleBadge: "t_dawn",
  reps: ["t_dawn", "d_2000", "f_half"] as const,
  totals: { km: "2,416", runs: "352" },
};

export const meLevel = {
  level: p.level,
  xp: p.xp,
  toNextKm: 26,
  nextFrame: 30,
  running: { tier: p.tier.running, best: `10K ${p.best10k}`, step: "3 / 6단계", toNext: `고급까지 ${p.tier.toNext.replace("고급까지 ", "")}` },
  /** measuredOn: 이야기 날짜(화면은 "11. 28 측정"처럼 민 날짜). */
  strength: { tier: p.tier.strength, tests: "측정 6가지", step: "3 / 6단계", measuredOn: "2026-11-28" },
};

/** 겨울 시즌(진짜 날짜 12/1 ~ 2/28): 달린 거리는 lib/preview-story 의 previewSeason(clock)(12/6 이면 12.2 / 200km). */
export const meSeason = { name: "겨울 시즌 1", range: "12. 1 ~ 2. 28", end: SEASON_TO, goalKm: p.season.goalKm, condition: "러닝 온도 30° 이상", rewards: ["겨울 눈꽃 배지", "칭호 “겨울 러너”", "눈꽃 배번"] };

/** 올해 결산(12/6 이야기: 2026년 1,284.0km · 136시간 · 186회 · 망원한강공원 73번). 해가 바뀌면 meStory(clock).year 가 새해부터 다시 센다. */
export const meYear = { year: 2026, km: "1,284.0", compare: "서울→부산 3번", hours: 136, runs: 186, top: { place: "망원한강공원", times: 73 }, goalKm: p.year.goalKm };

/** 내 목표: 하프 1:55:00. 시간은 초. */
export const meGoal = { distance: "하프", km: 21.0975, target: 6900, now: PREVIEW_HALF_FORECAST_SEC, start: 7710, weekRuns: PREVIEW_WEEK.runsDone, weekGoalRuns: PREVIEW_WEEK.runsPlanned, weekGoalKm: PREVIEW_WEEK.kmPlanned };

export type BestRow = { event: string; group: "1k" | "5k" | "10k" | "half" | "full" | "long"; time?: string; pace?: string; better?: string; date?: string; where?: string; unit?: string };
export const meBests: readonly BestRow[] = [
  { event: "1km", group: "1k", time: "4:41", pace: "4:41", better: "6초 빨라짐", date: "2026. 10. 29", where: "난지한강공원 · 서울" },
  { event: "5K", group: "5k", time: "25:12", pace: "5:02", better: "38초 빨라짐", date: "2026. 9. 12", where: "일산호수공원 · 경기 고양" },
  { event: "10K", group: "10k", time: "52:10", pace: "5:13", better: "1분 20초 빨라짐", date: "2026. 11. 20", where: "월드컵공원 평화광장 · 서울 마포" },
  { event: "하프", group: "half", time: "2:08:30", pace: "6:05", better: "첫 기록", date: "2026. 10. 18", where: "망원~잠실 한강 · 서울" },
  { event: "풀", group: "full" },
  { event: "가장 길게", group: "long", time: "21.1", unit: "km", pace: "6:05", better: "3.1km 더 멀리", date: "2026. 10. 18", where: "망원~잠실 한강 · 서울" },
];

export const meTotals = {
  "2026년": { km: "1,284", hours: "136", runs: "186", gym: "65", long: "21.1" },
  전체: { km: "2,416", hours: "256", runs: "352", gym: "119", long: "21.1" },
} as const;
export type TotalsKey = keyof typeof meTotals;

/** 최근 8주(오래된 주 → 이번 주). run = 주 3회 이상 달린 주, save = 보호권 쓴 주, rest = 쉰 주. 이번 주는 진행 중. */
export const meStreak = { weeks: 6, thisWeek: { runs: PREVIEW_WEEK.runsDone, goal: 3 }, toBadge: 2, bars: [
  { state: "rest", runs: 1 }, { state: "run", runs: 3 }, { state: "run", runs: 4 }, { state: "run", runs: 3 },
  { state: "run", runs: 4 }, { state: "run", runs: 3 }, { state: "run", runs: 4 }, { state: "now", runs: 2 },
] as const };

export const meShoes = [
  { name: "데일리 쿠션화", use: "이지런·롱런", km: 588, max: 600 },
  { name: "대회용 카본화", use: "템포런·대회", km: 142, max: 400 },
] as const;

export const meDevices = [
  { kind: "phone", name: p.phone, sub: "로봄 앱 · 오늘 8:12", state: "연결됨" },
  { kind: "watch", name: "갤럭시 워치", sub: "헬스 커넥트", storyDate: "2026-12-03", state: "연결됨" },
  { kind: "pc", name: "이 PC", sub: "웹 · 미리 보기", state: "지금 보는 중" },
] as const;

/** 모임에서 보이는 나: 러닝 온도는 여기서만 작게(24판 §7). */
export const meSocial = { temperature: p.temperature, word: "따뜻함", recent: "+0.8°", praise: [
  { text: "약속 시간 지킴", n: 4 },
  { text: "친절한 답", n: 3 },
  { text: "페이스 맞춤", n: 2 },
] };

export const mePrivacy = [
  { label: "기록 공개 범위", value: "친구" },
  { label: "집 주변 300m 가리기", value: "켜짐" },
  { label: "레벨·온도 보이기", value: "켜짐" },
  { label: "차단한 러너", value: "없음" },
] as const;

/** 레벨 길: 10레벨마다 바뀌는 테두리. */
export const LEVEL_TIERS = [
  { from: 1, range: "1–9", color: "#b9c3cf" },
  { from: 10, range: "10–19", color: "#5b8dff" },
  { from: 20, range: "20–29", color: "#f35f46" },
  { from: 30, range: "30–39", color: "#8b5cf6" },
  { from: 40, range: "40–49", color: "#1fbf75" },
  { from: 50, range: "50–59", color: "#ffb21a" },
  { from: 60, range: "끝", color: "#1d3047" },
] as const;

export const XP_RULES = [
  { what: "러닝 1km", note: "", xp: "+10" },
  { what: "헬스 10분", note: "하루 60분까지", xp: "+10" },
  { what: "플랜 지키기", note: "한 주 목표", xp: "+100" },
  { what: "연속 주", note: "최대 +100", xp: "+10씩" },
  { what: "대회 완주", note: "", xp: "+500" },
  { what: "실력 측정", note: "한 달 1번", xp: "+50" },
  { what: "배지", note: "배지마다 다름", xp: "+30~300" },
] as const;

/** 초 → "1:55:00" / "52:10" */
export function hms(total: number) {
  const t = Math.round(total);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + `:${String(s).padStart(2, "0")}`;
}

/** 1km당 페이스 "5:27" */
export function paceOf(seconds: number, km: number) {
  const per = Math.round(seconds / km);
  return `${Math.floor(per / 60)}:${String(per % 60).padStart(2, "0")}`;
}
