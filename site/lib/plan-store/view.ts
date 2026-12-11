// 플랜 화면이 읽는 모양: 오늘 카드 → 이번 주 7칸 → 전체 주(MASTER_PLAN_V2 3-5). 계산만 하고 글은 만들지 않아요.
import { addDaysIso, weekSunday } from "../dates";
import type { PlanSession, PlanWeek } from "../plan-engine";
import { sessionOn } from "./adjust";
import type { StoredPlan } from "./store";

export type DayState = "done" | "missed" | "today" | "todo" | "rest";
export type WeekDay = {
  date: string;
  /** 일 = 0 … 토 = 6 */
  day: number;
  session: PlanSession | null;
  state: DayState;
  /** 플랜 밖의 날(시작 전 · 끝난 뒤) */
  outside: boolean;
};

const stateOf = (stored: StoredPlan, date: string, today: string, session: PlanSession | null): DayState => {
  const mark = stored.marks[date]?.state;
  if (mark === "done") return "done";
  if (!session) return mark === "missed" ? "missed" : "rest";
  if (date === today) return "today";
  return date < today ? "missed" : "todo";
};

/** 그 주(일요일 날짜)의 7칸. */
export function weekDays(stored: StoredPlan, sunday: string, today: string): WeekDay[] {
  return Array.from({ length: 7 }, (_, day) => {
    const date = addDaysIso(sunday, day);
    const session = sessionOn(stored.plan, date);
    return { date, day, session, state: stateOf(stored, date, today, session), outside: date < stored.plan.start || date > stored.plan.end };
  });
}

export type TodayCard = {
  /** before = 시작 전 · run = 오늘 훈련 있음 · done = 오늘 훈련 함 · rest = 쉬는 날 · after = 플랜 끝 */
  state: "before" | "run" | "done" | "rest" | "after";
  session: PlanSession | null;
  week: PlanWeek | null;
  /** 다음 훈련(오늘 것을 했거나 쉬는 날일 때 보여 줘요) */
  next: PlanSession | null;
  /** 이번 주 한 훈련 수 / 이번 주 훈련 수 */
  weekDone: number;
  weekPlanned: number;
};

export function todayCard(stored: StoredPlan, today: string): TodayCard {
  const plan = stored.plan;
  const sunday = weekSunday(today);
  const week = plan.weeks.find((item) => item.sunday === sunday) ?? null;
  const session = sessionOn(plan, today);
  const next = plan.weeks.flatMap((item) => item.sessions).find((item) => item.date > today) ?? null;
  const weekPlanned = week ? week.sessions.length : 0;
  const weekDone = week ? week.sessions.filter((item) => stored.marks[item.date]?.state === "done").length : 0;
  const state: TodayCard["state"] = today < plan.start ? "before" : today > plan.end ? "after" : !session ? "rest" : stored.marks[today]?.state === "done" ? "done" : "run";
  return { state, session, week, next, weekDone, weekPlanned };
}

export type PlanProgress = {
  /** 지금 주차(시작 전 0 · 끝난 뒤 = 전체 주 수) */
  weekNow: number;
  weeks: number;
  /** 어제까지 있던 훈련 가운데 한 수 / 있던 수 */
  done: number;
  planned: number;
  /** 한 훈련의 거리 합(km) */
  doneKm: number;
  /** 대회(마지막 날)까지 남은 날. 끝났으면 0 */
  daysLeft: number;
};

export function planProgress(stored: StoredPlan, today: string): PlanProgress {
  const plan = stored.plan;
  const all = plan.weeks.flatMap((week) => week.sessions);
  const past = all.filter((item) => item.date <= today);
  const did = all.filter((item) => stored.marks[item.date]?.state === "done");
  const sunday = weekSunday(today);
  const weekNow = today < plan.start ? 0 : today > plan.end ? plan.weeks.length : plan.weeks.find((week) => week.sunday === sunday)?.n ?? plan.weeks.length;
  const left = Math.round((Date.UTC(+plan.end.slice(0, 4), +plan.end.slice(5, 7) - 1, +plan.end.slice(8, 10)) - Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))) / 86_400_000);
  return {
    weekNow,
    weeks: plan.weeks.length,
    done: did.length,
    planned: past.filter((item) => item.date < today || stored.marks[item.date]?.state === "done").length,
    doneKm: Math.round(did.reduce((sum, item) => sum + item.km, 0) * 10) / 10,
    daysLeft: Math.max(0, left),
  };
}

/** 요일 옮기기에서 고를 수 있는 날: 오늘부터 그 주 토요일까지, 대회 날 앞, 플랜 안. */
export function moveTargets(stored: StoredPlan, from: string, today: string): string[] {
  const plan = stored.plan;
  const item = sessionOn(plan, from);
  if (!item || item.kind === "race" || from < today) return [];
  const race = plan.weeks.flatMap((week) => week.sessions).find((one) => one.kind === "race")?.date ?? null;
  const sunday = weekSunday(from);
  const out: string[] = [];
  for (let day = 0; day < 7; day += 1) {
    const date = addDaysIso(sunday, day);
    if (date === from || date < today || date < plan.start || date > plan.end || (race && date >= race)) continue;
    out.push(date);
  }
  return out;
}
