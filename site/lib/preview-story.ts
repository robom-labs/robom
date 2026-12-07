// 미리 보기 러너 "피리"의 숫자 하나(이번 주 · 겨울 시즌 · 내 대회 D-day · 대회 알림). 모든 미리 보기 화면이 여기 값을 읽는다.
// 이번 주는 플랜 자료(data/plan: 10주 플랜 + 옮김·건너뜀)에서 이야기 날짜(12/6)로 계산한다 — 오늘에서 떨어진 날수 그대로라
// 어느 날 보아도 같다(달리기 2/3회 · 12.2/26km). 시즌과 D-day 는 진짜 날짜에 걸리므로 미리 보기 시계(lib/preview-clock)를 받는다.
import { PAST_MOVES, PAST_SKIPS, PLAN_START, SESSIONS, sessionKey } from "../data/plan";
import { DAILY_KM, storyDayIndex } from "../data/log-daily";
import { previewRunner } from "../data/preview-runner";
import { daysUntil } from "./dates";
import { PREVIEW_ANCHOR, isoPlus, previewClock, type PreviewClock } from "./preview-clock";

const TODAY_INDEX = daysUntil(PREVIEW_ANCHOR, PLAN_START);
const NOW_WEEK = Math.floor(TODAY_INDEX / 7) + 1;

const placed = SESSIONS.map((session) => {
  const key = sessionKey(session);
  const at = PAST_MOVES[key] ?? session.day;
  const index = (session.week - 1) * 7 + at;
  const skip = PAST_SKIPS.includes(key);
  return { ...session, date: isoPlus(PLAN_START, index), skip, done: index < TODAY_INDEX && !skip };
});
const thisWeek = placed.filter((item) => item.week === NOW_WEEK);
const round1 = (value: number) => Math.round(value * 10) / 10;

/** 이번 주(플랜 4주차) 달리기: 한 것 / 할 것(건너뛴 것 뺌), 거리 km, 시간 분. 날짜와 상관없이 늘 같다. */
export const PREVIEW_WEEK = {
  week: NOW_WEEK,
  runsDone: thisWeek.filter((item) => item.done).length,
  runsPlanned: thisWeek.filter((item) => !item.skip).length,
  kmDone: round1(thisWeek.filter((item) => item.done).reduce((sum, item) => sum + item.km, 0)),
  kmPlanned: Math.round(thisWeek.filter((item) => !item.skip).reduce((sum, item) => sum + item.km, 0)),
  minutesDone: thisWeek.filter((item) => item.done).reduce((sum, item) => sum + item.min, 0),
} as const;

/** "달리기 2/3회" */
export const PREVIEW_WEEK_RUNS = `달리기 ${PREVIEW_WEEK.runsDone}/${PREVIEW_WEEK.runsPlanned}회`;

/** 겨울 시즌(진짜 날짜 12월 1일 ~ 2월 28일). 이 창이 지나면 시즌은 끝남(거리는 2월 28일까지 합에서 멈춘다). */
export const SEASON_FROM = "2026-12-01";
export const SEASON_TO = "2027-02-28";

export type PreviewSeason = { name: string; goalKm: number; km: number; from: string; to: string; ended: boolean; reached: boolean; left: number };

/** 겨울 시즌 달린 거리: 이야기 날마다 기록(data/log-daily)을 민 날짜로 보아, 시즌 첫날부터 어제까지(오늘 롱런은 아직) 더한다. */
export function previewSeason(clock: PreviewClock = previewClock()): PreviewSeason {
  const end = clock.today > SEASON_TO ? isoPlus(SEASON_TO, 1) : clock.today;
  const { km } = storyKmBetween(clock, SEASON_FROM, end);
  const goalKm = previewRunner.season.goalKm;
  return { name: previewRunner.season.name, goalKm, km, from: SEASON_FROM, to: SEASON_TO, ended: clock.today > SEASON_TO, reached: km >= goalKm, left: round1(Math.max(0, goalKm - km)) };
}

/** 이야기 날마다 기록(DAILY_KM 칸)에서 진짜 날짜 [from, to) 사이를 더한다. 이야기보다 앞선 날(2026-01-01 앞)은 기록 없음. */
export function storyKmBetween(clock: PreviewClock, from: string, to: string) {
  const a = Math.max(0, storyDayIndex(isoPlus(from, -clock.offset)));
  const b = Math.min(DAILY_KM.length, storyDayIndex(isoPlus(to, -clock.offset)));
  let km = 0;
  let runs = 0;
  for (let day = a; day < b; day += 1) if (DAILY_KM[day] > 0) { km += DAILY_KM[day]; runs += 1; }
  return { km: round1(km), runs };
}

/** 올해(진짜 오늘의 해, 1월 1일 ~ 어제) 달린 거리와 연 목표. 12월엔 1,284km 그대로, 해가 바뀌면 새해 1월 1일부터 다시 센다. */
export function previewYear(clock: PreviewClock = previewClock()) {
  const year = +clock.today.slice(0, 4);
  const { km, runs } = storyKmBetween(clock, `${year}-01-01`, clock.today);
  const goalKm = previewRunner.year.goalKm;
  return { year, km, runs, goalKm, reached: km >= goalKm, left: Math.max(0, goalKm - km) };
}

/** 내 대회까지 남은 날(진짜 날짜 — 대회 날짜는 밀지 않는다). 지난 날은 음수. */
export const previewRaceLeft = (clock: PreviewClock = previewClock()) => clock.daysUntil(previewRunner.myRace.date);

/** 미리 보기 속 대회 접수 알림(3개 한도 중 사용 수). */
export const PREVIEW_ALERTS = { used: previewRunner.raceAlerts.length, limit: previewRunner.limits.raceAlerts } as const;
