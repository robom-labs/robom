// 훈련 화면이 엔진 · 자료를 잇는 곳(MASTER_PLAN_V2 3-6 "카드 그리드 + 거르기 · 넣기 진짜 저장(기기 먼저) · 내 페이스").
//  ① 훈련 카드: 자료 90개 → 카드(분 · km · 구간 페이스) · 거르기 · 내 수준에 맞는 것 먼저
//  ② 내 페이스: 내 값(robom:me:v1)의 최근 기록 → 페이스, 없으면 그 수준의 기준 페이스
//  ③ 플랜에 넣기: 고른 훈련을 내 플랜의 그날에 넣기(기기 저장 모양 그대로)
//  ④ 오늘 식판: 플랜의 오늘 훈련 → 식판 종류
//  ⑤ 기록 → 내 값: 기록에서 "최근 기록 하나"로 쓸 만한 것 고르기
// 전부 계산이에요(저장은 lib/plan-store · lib/me-values 가 해요).
import { trayFor, type TrayKind } from "../../data/train-v2/diet-tray";
import { RUN_WORKOUTS, type RunWorkout } from "../../data/train-v2/run-workouts";
import { addDaysIso, sundayIndex } from "../dates";
import { mePaces, type MeRace, type MeValues } from "../me-values";
import { levelFromRecord, LEVELS, type LevelIndex } from "../plan-engine/levels";
import { paceOf, paceSetFor10k, type PaceSet } from "../plan-engine/paces";
import type { PlanSession, SessionKind } from "../plan-engine/sessions";
import { flatten, type Step, type WorkoutKind } from "../plan-engine/steps";
import { sessionOn } from "../plan-store/adjust";
import type { StoredPlan } from "../plan-store/store";

// ── ② 내 페이스 ──

export type MyPaces = {
  paces: PaceSet;
  level: LevelIndex;
  /** mine = 내 최근 기록에서 · level = 그 수준의 기준(내 값이 없을 때) */
  from: "mine" | "level";
};

/** 내 값에 최근 기록이 있으면 그 페이스 · 수준, 없으면 고른 수준(없으면 초급)의 기준 페이스. */
export function myPaces(me: MeValues, pickedLevel: LevelIndex | null = null): MyPaces {
  const mine = mePaces(me);
  if (mine && me.race) return { paces: mine, level: levelFromRecord(me.race.km, me.race.sec), from: "mine" };
  const level = pickedLevel ?? 1;
  return { paces: paceSetFor10k(LEVELS[level].basis10k), level, from: "level" };
}

// ── ① 훈련 카드 ──

export type WorkoutCard = {
  workout: RunWorkout;
  /** 모두 몇 분(반올림) · 몇 km(0.1) */
  min: number;
  km: number;
  /** 가장 센 강도(1~3) */
  effort: 1 | 2 | 3;
  /** 본훈련(가장 센 구간)의 페이스(초/km) */
  mainPace: number;
  /** 내 수준과의 차이(0 = 내 수준, +1 = 한 단계 위) */
  gap: number;
};

export function workoutCard(workout: RunWorkout, mine: MyPaces): WorkoutCard {
  const flat = flatten(workout.steps, paceOf(mine.paces));
  const sec = flat.reduce((sum, item) => sum + item.sec, 0);
  const m = flat.reduce((sum, item) => sum + item.m, 0);
  const effort = flat.reduce<number>((max, item) => Math.max(max, item.effort), 1) as 1 | 2 | 3;
  const main = flat.filter((item) => item.effort === effort && !item.rest);
  const mainSec = main.reduce((sum, item) => sum + item.sec, 0);
  const mainM = main.reduce((sum, item) => sum + item.m, 0);
  return { workout, min: Math.round(sec / 60), km: Math.round(m / 100) / 10, effort, mainPace: mainM > 0 ? Math.round(mainSec / (mainM / 1000)) : 0, gap: workout.level - mine.level };
}

export type WorkoutFilter = {
  kind?: WorkoutKind | null;
  /** 수준. "mine" = 내 수준과 위아래 한 단계 */
  level?: LevelIndex | "mine" | null;
  place?: RunWorkout["place"] | null;
  /** 이 분 안에 끝나는 것 */
  maxMin?: number | null;
};

/** 거르고 줄 세우기: 내 수준에 가까운 것 → 짧은 것 → 자료 순서. */
export function workoutCards(filter: WorkoutFilter, mine: MyPaces, list: readonly RunWorkout[] = RUN_WORKOUTS): WorkoutCard[] {
  const order = new Map(list.map((workout, index) => [workout.id, index]));
  return list
    .filter((workout) => !filter.kind || workout.kind === filter.kind)
    .filter((workout) => filter.level == null || (filter.level === "mine" ? Math.abs(workout.level - mine.level) <= 1 : workout.level === filter.level))
    .filter((workout) => !filter.place || workout.place === filter.place || workout.place === "any")
    .map((workout) => workoutCard(workout, mine))
    .filter((card) => filter.maxMin == null || card.min <= filter.maxMin)
    .sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap) || a.min - b.min || order.get(a.workout.id)! - order.get(b.workout.id)!);
}

/** 거르기 칩에 붙일 개수(종류마다 몇 개가 남는지). */
export function kindCounts(filter: Omit<WorkoutFilter, "kind">, mine: MyPaces, list: readonly RunWorkout[] = RUN_WORKOUTS) {
  const out: Record<WorkoutKind, number> = { easy: 0, tempo: 0, interval: 0, lsd: 0, recovery: 0, race: 0 };
  for (const card of workoutCards(filter, mine, list)) out[card.workout.kind] += 1;
  return out;
}

// ── ③ 플랜에 넣기 ──

const SESSION_KIND: Record<WorkoutKind, SessionKind> = { easy: "easy", tempo: "quality", interval: "quality", lsd: "long", recovery: "recovery", race: "quality" };

/** 훈련 자료 하나 → 그날의 플랜 훈련(그 주 페이스로 분 · km 계산). */
export function sessionFrom(workout: RunWorkout, date: string, paces: PaceSet): PlanSession {
  const flat = flatten(workout.steps, paceOf(paces));
  const sec = flat.reduce((sum, item) => sum + item.sec, 0);
  const m = flat.reduce((sum, item) => sum + item.m, 0);
  const kind = SESSION_KIND[workout.kind];
  return { day: sundayIndex(date), date, kind, workout: workout.kind, hard: kind === "quality", title: workout.name, km: Math.round(m / 100) / 10, min: Math.round(sec / 60), steps: workout.steps.map((step): Step => ({ ...step, ...(step.rest ? { rest: { ...step.rest } } : {}) })) };
}

export type PutResult = { ok: true; stored: StoredPlan; replaced: string | null } | { ok: false; error: string };

/**
 * 고른 훈련을 내 플랜의 그날에 넣어요. 그날 훈련이 있으면 바꿔 넣고(replaced = 빠진 훈련 이름), 대회 날 · 지난 날 · 플랜 밖은 안 돼요.
 * 강한 훈련을 넣는데 앞뒤 날이 강한 훈련 · 대회면 넣지 않아요(강한 날이 이틀 이어지지 않게).
 */
export function putWorkout(input: StoredPlan, workout: RunWorkout, date: string, today: string): PutResult {
  const stored = JSON.parse(JSON.stringify(input)) as StoredPlan;
  const plan = stored.plan;
  if (date < today) return { ok: false, error: "지난 날에는 넣을 수 없어요." };
  const week = plan.weeks.find((item) => date >= item.sunday && date <= addDaysIso(item.sunday, 6));
  if (!week || date < plan.start || date > plan.end) return { ok: false, error: "플랜 안의 날에만 넣을 수 있어요." };
  const there = week.sessions.find((item) => item.date === date) ?? null;
  if (there?.kind === "race") return { ok: false, error: "대회 날에는 넣을 수 없어요." };
  const made = sessionFrom(workout, date, week.paces);
  if (made.hard) {
    const near = [-1, 1].map((step) => sessionOn(plan, addDaysIso(date, step))).find((item) => item && (item.kind === "race" || item.kind === "quality"));
    if (near) return { ok: false, error: `${near.date === addDaysIso(date, -1) ? "앞" : "다음"} 날이 강한 훈련이에요. 다른 날을 골라 주세요.` };
  }
  week.sessions = [...week.sessions.filter((item) => item.date !== date), made].sort((a, b) => (a.date < b.date ? -1 : 1));
  week.km = Math.round(week.sessions.reduce((sum, item) => sum + item.km, 0) * 10) / 10;
  stored.changes = [...stored.changes, { on: today, kind: "swap" as const, date, title: workout.name, text: there ? `훈련(${there.title})을 훈련(${workout.name})으로 바꿨어요.` : `훈련(${workout.name})을 넣었어요.`, by: "menu" as const }].slice(-60);
  return { ok: true, stored, replaced: there?.title ?? null };
}

// ── ④ 오늘 식판 ──

/** 플랜의 오늘 → 식판 종류. 플랜이 없으면 쉬는 날 식판. gymToday = 오늘 근력만 하는 날. */
export function trayToday(stored: StoredPlan | null, today: string, gymToday = false): TrayKind {
  if (!stored) return "rest";
  const plan = stored.plan;
  const run = sessionOn(plan, today);
  const race = plan.weeks.flatMap((week) => week.sessions).find((item) => item.kind === "race" && item.date >= today) ?? null;
  const raceIn = race ? Math.round((Date.parse(race.date) - Date.parse(today)) / 86_400_000) : null;
  const before = sessionOn(plan, addDaysIso(today, -1));
  const afterBig = !!before && (before.kind === "long" || before.kind === "race") && stored.marks[before.date]?.state === "done";
  return trayFor({ run: run?.kind ?? null, gym: gymToday, raceIn, afterBig });
}

// ── ⑤ 기록 → 내 값 ──

/**
 * 기록들에서 "최근 기록 하나"로 쓸 만한 것: 90일 안 · 3km 넘는 것 가운데 환산 실력(같은 거리로 바꾼 기록)이 가장 좋은 것.
 * 편하게 달린 기록이 실력으로 잡히지 않게, 가장 좋은 하나만 권해요. 없으면 null.
 */
export function raceFromRuns(runs: readonly { date: string; km: number; sec: number }[], today: string): MeRace | null {
  const from = addDaysIso(today, -90);
  let best: { run: MeRace; level10k: number } | null = null;
  for (const run of runs) {
    if (run.date < from || run.date > today || run.km < 3 || run.km > 100 || run.sec <= 0) continue;
    const pace = run.sec / run.km;
    if (pace < 150 || pace > 600) continue;
    // 리겔 식으로 10km 기록으로 바꿔 견줘요(거리가 달라도 같은 자로)
    const level10k = run.sec * (10 / run.km) ** 1.06;
    if (!best || level10k < best.level10k) best = { run: { km: run.km, sec: run.sec, date: run.date }, level10k };
  }
  return best?.run ?? null;
}
