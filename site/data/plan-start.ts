// 플랜 시작하기 안내(§57)의 값과 계산. 화면은 components/plan/PlanStart.tsx. 빌드 없이 시험에서 바로 불러온다.
import { sundayToMonday, todayInKorea } from "../lib/dates";
import type { PlanInput } from "../lib/plan-engine/make";
import { DIST_KM, makePlan, type Dist, type MadePlan } from "./plan-maker";

/** 거리마다 처음 플랜 길이(주). 맞춤 만들기 WEEK_RANGE 의 알맞은 범위 안. */
export const START_WEEKS: Record<Dist, number> = { "5K": 8, "10K": 10, 하프: 12, 풀: 16 };
export const START_DISTS: readonly { dist: Dist; sub: string }[] = [
  { dist: "5K", sub: "첫 대회로 좋아요" },
  { dist: "10K", sub: "30분 달리면" },
  { dist: "하프", sub: "10K 달려 봤으면" },
  { dist: "풀", sub: "하프 달려 봤으면" },
];
/** 수준 한 벌(lib/plan-engine LEVELS 앞 넷): 입문 · 초급 · 중급 · 고급. 계산 기준 10K 75·65·55·45분과 같은 순서. */
export const START_LEVELS = [
  { name: "입문", sub: "30분을 쉬지 않고는 아직" },
  { name: "초급", sub: "30분은 달려요" },
  { name: "중급", sub: "10K 50~65분" },
  { name: "고급", sub: "10K 50분 안" },
] as const;
/** 수준마다 추천 주 횟수(§51 6절 ④). */
export const REC_COUNT = [3, 3, 4, 5] as const;
/** 화면 요일 줄: 일 ~ 토(달력 칸 번호 0~6). 저장은 월 = 0 번호. */
export const WEEK_ROW = ["일", "월", "화", "수", "목", "금", "토"] as const;
export const toSundayIdx = (mondayIdx: number) => (mondayIdx + 1) % 7;

export type StartChoice = { dist: Dist; level: 0 | 1 | 2 | 3; weekdays: number[] };

/** 고른 값 → 플랜(같은 값이면 늘 같은 결과, 날짜만 오늘 기준). */
export function buildStartPlan(choice: StartChoice, today = todayInKorea()): MadePlan | null {
  const made = makePlan({ dist: choice.dist, goal: null, mode: "period", raceDate: null, weeks: START_WEEKS[choice.dist], weekdays: choice.weekdays, goals: ["finish"], level: choice.level, recent10k: null, today });
  return made.ok ? made : null;
}

/** 서버 plans.plan_json(40KB 안). week1 은 오늘 화면과 같은 모양(day = 월 0 번호). */
export function startPlanJson(plan: MadePlan, choice: StartChoice) {
  const week1 = plan.weeks[0]?.sessions ?? [];
  return {
    inputs: { dist: choice.dist, level: choice.level, days: choice.weekdays, goals: ["finish"] },
    name: plan.name, weeks: plan.weeks.length, perWeek: plan.perWeek, goal: plan.finalLabel,
    week1: week1.map((s) => ({ day: sundayToMonday(s.day), date: s.date, title: s.title, minutes: s.min, detail: s.detail, km: s.km })),
    ladder: plan.weeks.map((w) => ({ week: w.n, start: w.start, km: Math.round(w.km), text: w.key })),
    source: "web-plan-start",
  };
}


/** 고른 값 → 기기 플랜 엔진 입력(lib/plan-engine, 내 플랜 판 · 오늘 화면이 쓰는 기기 저장). */
export function startInput(choice: StartChoice, today = todayInKorea()): PlanInput {
  return { km: DIST_KM[choice.dist], goal: "finish", goalSec: null, level: choice.level, recent: null, mode: "period", raceDate: null, weeks: START_WEEKS[choice.dist], weekdays: [...choice.weekdays], today };
}
