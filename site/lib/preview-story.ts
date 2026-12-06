// 미리 보기 러너 "피리"의 숫자 하나(이번 주 · 겨울 시즌 · 내 대회 D-day · 대회 알림). 모든 미리 보기 화면이 여기 값을 읽는다.
// 이번 주와 시즌은 플랜 자료(data/plan: 10주 플랜 + 옮김·건너뜀)에서 미리 보기 시계(lib/preview-clock)로 계산한다.
import { PAST_MOVES, PAST_SKIPS, PLAN_START, SESSIONS, sessionKey } from "../data/plan";
import { previewRunner } from "../data/preview-runner";
import { daysUntil } from "./dates";
import { PREVIEW_TODAY, isoPlus, previewDaysUntil } from "./preview-clock";

const TODAY_INDEX = daysUntil(PREVIEW_TODAY, PLAN_START);
const NOW_WEEK = Math.floor(TODAY_INDEX / 7) + 1;
const SEASON_FROM = "2026-12-01";

const placed = SESSIONS.map((session) => {
  const key = sessionKey(session);
  const at = PAST_MOVES[key] ?? session.day;
  const index = (session.week - 1) * 7 + at;
  const skip = PAST_SKIPS.includes(key);
  return { ...session, date: isoPlus(PLAN_START, index), skip, done: index < TODAY_INDEX && !skip };
});
const thisWeek = placed.filter((item) => item.week === NOW_WEEK);
const round1 = (value: number) => Math.round(value * 10) / 10;

/** 이번 주(플랜 4주차) 달리기: 한 것 / 할 것(건너뛴 것 뺌), 거리 km, 시간 분. */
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

/** 겨울 시즌(12월 1일부터) 달린 거리. */
export const PREVIEW_SEASON = {
  name: previewRunner.season.name,
  goalKm: previewRunner.season.goalKm,
  km: round1(placed.filter((item) => item.done && item.date >= SEASON_FROM).reduce((sum, item) => sum + item.km, 0)),
} as const;

/** 내 대회까지 남은 날(미리 보기 시계 기준). */
export const PREVIEW_RACE_LEFT = previewDaysUntil(previewRunner.myRace.date);

/** 미리 보기 속 대회 접수 알림(3개 한도 중 사용 수). */
export const PREVIEW_ALERTS = { used: previewRunner.raceAlerts.length, limit: previewRunner.limits.raceAlerts } as const;
