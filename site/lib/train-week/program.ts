// 프로그램: 플랜 엔진(makePlan)과 저장 모양(StoredPlan)을 그대로 쓰고, 화면이 읽는 주 · 한 바퀴 · 오늘 훈련으로 바꿔요. 저장은 하지 않아요.
import { addDaysIso, calendarWeekNumber, dayNumber, daysUntil, SUNDAY_FIRST, weekSunday } from "../dates";
import { DAY_SETS, DIST_SLOTS, goalBand, MAX_DAYS, MIN_DAYS, type LevelIndex, type PhaseKey, type Plan, type PlanSession, type PlanWeek } from "../plan-engine";
import { sessionOn } from "../plan-store/adjust";
import { programBlockId } from "../plan-day/adapter";
import type { FitLevel } from "../blocks/types";
import type { KitSetup } from "../kit/types";
import { createStored, type StoredPlan } from "../plan-store/store";
import { gymItem, type GymMin } from "./gym";
import { runItem } from "./item";
import { nameOfSteps } from "./library";
import { minWeeks } from "./race-link";
import type { DistKey, GymItem, ProgramView, ProgramWeek, RunItem, TagKey, Tone } from "./types";

const KM = Object.fromEntries(DIST_SLOTS.map((slot) => [slot.key, slot.km])) as Record<DistKey, number>;
const PHASE: Record<PhaseKey, { name: string; tone: Tone }> = {
  base: { name: "기초", tone: "easy" },
  // 시안 2판 TrainD: 기초 · 쌓기 · 다지기 · 조절
  speed: { name: "쌓기", tone: "interval" },
  race: { name: "다지기", tone: "race" },
  taper: { name: "조절", tone: "rest" },
};
const shortDay = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
/** 엔진의 거리 이름 "풀" → "풀코스". */
const fullName = (text: string) => text.replace(/풀(?!코스)(?=\s|$)/g, "풀코스");

/** 고를 수 있는 주: 4 · 8 · 12 가운데 엔진이 되는 것, 없으면 가장 짧은 주부터 셋. */
export function weekChoices(dist: DistKey, rec: boolean): number[] {
  const min = minWeeks(dist, rec);
  const fit = [4, 8, 12].filter((weeks) => weeks >= min);
  return fit.length ? fit : [min, min + 2, min + 4];
}

export type ProgramInput = {
  dist: DistKey;
  nowSec: number | null;
  goalSec: number | null;
  /** 한 번에 달리는 분(기록이 없을 때 수준을 정함) */
  runMin: number;
  perWeek: number;
  /** 고른 요일(0 = 일 … 6 = 토). 없으면 주 몇 번에 맞춘 기본 요일 */
  weekdays?: readonly number[];
  period: { kind: "weeks"; weeks: number } | { kind: "race"; date: string };
  today: string;
};

/** 프로그램 만들기(저장은 부르는 쪽). 기록 · 목표가 엔진 범위 밖이면 가까운 값으로 당겨요. */
export function makeProgram(input: ProgramInput): { ok: true; stored: StoredPlan } | { ok: false; problem: string } {
  const km = KM[input.dist];
  const min = minWeeks(input.dist, input.nowSec != null);
  const { period, today } = input;
  if (period.kind === "race") {
    if (period.date <= today) return { ok: false, problem: "지난 대회" };
    if (calendarWeekNumber(today, period.date) < min) return { ok: false, problem: `${min}주부터` };
  } else if (period.weeks < min) return { ok: false, problem: `${min}주부터` };

  const band = goalBand(km);
  const clamp = (sec: number | null) => (sec != null && Number.isFinite(sec) && sec > 0 ? Math.max(band.min, Math.min(band.max, sec)) : null);
  const now = clamp(input.nowSec);
  const goal = clamp(input.goalSec);
  const perWeek = Math.max(MIN_DAYS, Math.min(MAX_DAYS, Math.round(input.perWeek) || 3));
  const level: LevelIndex = input.runMin >= 30 ? 1 : 0;
  const made = createStored(
    {
      km,
      goal: goal != null ? "record" : "finish",
      goalSec: goal,
      ...(now != null ? { recent: { km, sec: now } } : { level }),
      ...(period.kind === "race" ? { mode: "race" as const, raceDate: period.date } : { mode: "period" as const, weeks: period.weeks }),
      weekdays: input.weekdays && input.weekdays.length >= MIN_DAYS ? [...input.weekdays].sort((a, b) => a - b) : DAY_SETS[perWeek],
      short: true,
      today,
    },
    // 시계를 읽지 않게 만든 때는 그날 0시(한국)로.
    dayNumber(today) * 86_400_000 - 9 * 3_600_000,
  );
  return made.ok ? made : { ok: false, problem: made.error };
}

/** 그날 훈련의 묶음 · 이름. 마지막 날은 엔진이 붙인 이름("10K 대회" · "10K 기록 재기"). */
export function programName(session: Pick<PlanSession, "kind" | "steps" | "title">): { tag: TagKey; name: string } {
  return session.kind === "race" ? { tag: "rp", name: fullName(session.title) } : nameOfSteps(session.steps, session.kind);
}

/** 화면 훈련 모양으로. 페이스는 그 주 것(목표로 조금씩 당긴 값), 기록 없이 만든 프로그램은 페이스 숫자를 안 보여요. */
function itemOf(stored: StoredPlan, session: PlanSession, week: PlanWeek): RunItem {
  const rec = !!stored.input.recent;
  // 블록 수준: 기록이 있으면 엔진 수준 + 3(입문 3 ~ 선수급 8), 없으면 걷기·달리기 1 · 30분 달리기 2.
  const level = (stored.plan.level + (rec ? 3 : 1)) as FitLevel;
  return runItem({ ...programName(session), steps: session.steps, ability: { rec, paces: week.paces, level }, source: "program", ref: `${stored.id}:${session.date}` });
}

/** 힘든 날(롱런 · 강한 훈련 · 대회): 그 전날에는 하체를 두지 않아요. */
const isHard = (session: PlanSession | null) => !!session && (session.hard || session.kind === "long" || session.kind === "race");

/** '근력 같이 · 주 2번': 쉬운 날에 코어, 쉬는 날에 하체 기초(내일 힘든 날 빼고). 쉬는 날이 없으면 다른 쉬운 날에 종아리 · 발. 대회 주는 하체를 빼요. */
function gymDays(plan: Plan, week: PlanWeek): Map<string, string> {
  const out = new Map<string, string>();
  const dates = Array.from({ length: 7 }, (_, day) => addDaysIso(week.sunday, day)).filter((date) => date >= week.start && date <= week.end && date >= plan.start && date <= plan.end);
  const easy = dates.filter((date) => {
    const session = sessionOn(plan, date);
    return session && !isHard(session) && sessionOn(plan, addDaysIso(date, 1))?.kind !== "race";
  });
  if (easy[0]) out.set(easy[0], "coreA");
  const rest = week.race ? undefined : dates.find((date) => !sessionOn(plan, date) && !isHard(sessionOn(plan, addDaysIso(date, 1))));
  if (rest) out.set(rest, "leg");
  else if (easy[1]) out.set(easy[1], "calfA");
  return out;
}

/** '근력 같이' 를 켰는지 · 분 · 자리와 도구. */
export type ProgramGym = { gym: boolean; gymMin: GymMin; setup?: KitSetup };
/** '근력 같이 · 주 2번': 프로그램 탭 · 달력 · 오늘 · 타이머가 모두 이 값을 써요. */
export const programGym = (gym: boolean, setup: KitSetup): ProgramGym => ({ gym, gymMin: 10, setup });

/** 주마다 일~토 7칸. km · 분은 엔진이 계산한 값의 합. */
export function programWeeks(stored: StoredPlan, today: string, opts: ProgramGym): ProgramWeek[] {
  const { plan } = stored;
  return plan.weeks.map((week) => {
    const gyms = opts.gym ? gymDays(plan, week) : new Map<string, string>();
    const days = Array.from({ length: 7 }, (_, day) => {
      const date = addDaysIso(week.sunday, day);
      const session = week.sessions.find((item) => item.date === date) ?? null;
      const gymId = gyms.get(date);
      const gym: GymItem | null = gymId ? gymItem(gymId, opts.gymMin, opts.setup) : null;
      return { date, dayName: SUNDAY_FIRST[day], isToday: date === today, run: session ? itemOf(stored, session, week) : null, gym, done: stored.marks[date]?.state === "done" };
    });
    return {
      n: week.n,
      phase: week.phase,
      phaseName: PHASE[week.phase].name,
      tone: PHASE[week.phase].tone,
      range: `${shortDay(week.start)} ~ ${shortDay(week.end)}`,
      km: week.km,
      min: week.sessions.reduce((sum, item) => sum + item.min, 0),
      now: today >= week.start && today <= week.end,
      past: week.end < today,
      days,
    };
  });
}

/** 트랙 한 바퀴: 한 주가 한 구간(길이는 모두 같음). */
export const programLap = (weeks: readonly ProgramWeek[]): ProgramView["lap"] =>
  weeks.map((week) => ({ n: week.n, tone: week.tone, weight: 1, now: week.now, past: week.past }));

/** 그날의 프로그램 훈련(쉬는 날 · 프로그램 밖이면 null). */
export const programSession = (stored: StoredPlan, date: string): PlanSession | null => sessionOn(stored.plan, date);

/** 그날의 프로그램 훈련을 화면 모양으로. */
export function programRun(stored: StoredPlan, date: string): RunItem | null {
  const session = programSession(stored, date);
  const week = stored.plan.weeks.find((item) => item.sunday === weekSunday(date));
  return session && week ? itemOf(stored, session, week) : null;
}

/** 그날의 프로그램 훈련(러닝 · 근력). programWeeks 의 그날 칸과 같은 값이에요. */
export type ProgramDay = { run: RunItem | null; gym: GymItem | null };
export function programDay(stored: StoredPlan, date: string, opts: ProgramGym): ProgramDay {
  const week = stored.plan.weeks.find((item) => item.sunday === weekSunday(date));
  const gymId = week && opts.gym ? gymDays(stored.plan, week).get(date) : undefined;
  return { run: programRun(stored, date), gym: gymId ? gymItem(gymId, opts.gymMin, opts.setup) : null };
}
/** 그날 프로그램 근력의 블록 id(러닝 블록 id 뒤에 -gym). 저장하지 않는 블록이라 날마다 같은 값이어야 끝낸 표시가 남아요. */
export const programGymBlockId = (planId: string, date: string) => `${programBlockId(planId, date)}-gym`;

/** 등록한 프로그램 머리 줄. 시작 전이면 now = 0, 끝난 뒤(마지막 날 다음 날부터)에는 null. */
export function programOn(stored: StoredPlan, today: string): ProgramView["on"] {
  const { plan, input } = stored;
  if (today > plan.end) return null;
  return {
    id: stored.id,
    title: fullName(plan.name),
    weeks: plan.weeks.length,
    now: today < plan.start ? 0 : plan.weeks.find((week) => week.sunday === weekSunday(today))?.n ?? 0,
    leftDays: Math.max(0, daysUntil(plan.end, today)),
    raceDate: input.mode === "race" ? input.raceDate ?? null : null,
  };
}
