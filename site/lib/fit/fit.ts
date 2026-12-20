// 시간에 맞춘 훈련(⑱-1 · ⑱-2 · ⑱-8): 종류 × 오늘 쓸 분 × 수준(또는 걷기 빠르기) → 준비 + 본운동 + 마무리.
// 수준은 "얼마나 빨리"(페이스 · 반복 하나의 길이 · 쉬는 법 · 힘든 몫 상한), 분은 "얼마나 오래"(반복 수 · 채우기).
import type { BlockWorkout, FitLevel, RunKind, WalkKind, WalkSpeed } from "../blocks/types";
import { RUN_KIND_NAME, WALK_KIND_NAME } from "../blocks/types";
import { mePaces, type MeValues } from "../me-values";
import { LEVELS } from "../plan-engine/levels";
import { paceOf, paceSetFor10k, type PaceSet } from "../plan-engine/paces";
import { flatten, type Effort, type PaceOf, type RestStep, type Step, type StepKind } from "../plan-engine/steps";

export type FitMode = "run" | "walk";
export type FitKind = RunKind | WalkKind;

/** fitToTime 이 받는 분의 범위(표 [직접]은 15~240, 블록 줄 줄이기는 10분까지). */
export const FIT_MIN = 10;
export const FIT_MAX = 240;

/** 힘든 몫(세기 2 이상 구간 시간 ÷ 전체) 상한. 첫걸음 ~ 입문 20% … 선수급 45%(⑱-1). */
export const HARD_CAP: Record<FitLevel, number> = { 0: 0.2, 1: 0.2, 2: 0.2, 3: 0.2, 4: 0.25, 5: 0.3, 6: 0.35, 7: 0.4, 8: 0.45 };
/** 걷기는 빠르게 · 오르막 조각이 절반까지(인터벌 걷기 3분 + 3분). */
export const WALK_HARD_CAP = 0.5;
/** ease 한 단계 = 힘든 몫 상한 −5%p(느낌 "힘들었어요", ⑱-2). */
export const EASE_STEP = 0.05;

const clampMin = (min: number) => Math.min(FIT_MAX, Math.max(FIT_MIN, Math.round(Number.isFinite(min) ? min : FIT_MIN)));
const half = (value: number) => Math.round(value * 2) / 2;

/** 준비 · 마무리 분: 전체에 비례(20분 5 + 3, 60분 12 + 8), 가장 짧아도 3분 · 가장 길어도 15 · 10분. */
export function warmCool(min: number) {
  const t = clampMin(min);
  return {
    warm: Math.min(15, Math.max(3, Math.round(5 + 0.175 * (t - 20)))),
    cool: Math.min(10, Math.max(3, Math.round(3 + 0.125 * (t - 20)))),
  };
}

// ── 고를 수 있는 종류(⑱-2 표) ──
export type FitChoice = { mode: FitMode; kind: FitKind };
const RUN6: FitChoice[] = (["easy", "tempo", "interval", "lsd", "recovery", "race"] as const).map((kind) => ({ mode: "run", kind }));
/** 그 수준에서 고를 수 있는 종류. 첫걸음 0~2는 ⑱-2 표의 것만, 입문부터 6종류. */
export function fitKinds(level: FitLevel): FitChoice[] {
  if (level === 0) return [{ mode: "walk", kind: "easy" }, { mode: "walk", kind: "brisk" }, { mode: "walk", kind: "loosen" }];
  if (level === 1) return [{ mode: "run", kind: "walkrun" }, { mode: "walk", kind: "easy" }, { mode: "walk", kind: "loosen" }];
  if (level === 2) return [{ mode: "run", kind: "easy" }, { mode: "run", kind: "walkrun" }, { mode: "run", kind: "walkrunLong" }, { mode: "walk", kind: "loosen" }];
  return RUN6.map((choice) => ({ ...choice }));
}

/** 종류마다 맞는 시간(분): LSD 60분부터(입문 40분부터) · 회복 40분까지 · 길게 걷기 60분부터 · 풀어 주며 걷기 40분까지. */
export function timeRange(mode: FitMode, kind: FitKind, level?: FitLevel): [number, number] {
  if (mode === "walk") {
    if (kind === "long") return [60, FIT_MAX];
    if (kind === "loosen") return [15, 40];
    return [15, FIT_MAX];
  }
  if (kind === "lsd") return [level === 3 ? 40 : 60, FIT_MAX];
  if (kind === "recovery") return [15, 40];
  if (kind === "walkrunLong") return [40, FIT_MAX];
  return [15, FIT_MAX];
}
export const inRange = (mode: FitMode, kind: FitKind, min: number, level?: FitLevel) => {
  const [lo, hi] = timeRange(mode, kind, level);
  return min >= lo && min <= hi;
};
/** 범위 밖 칸을 누르면 가는 가장 가까운 시간(5분 단위). */
export function nearestTime(mode: FitMode, kind: FitKind, min: number, level?: FitLevel) {
  const [lo, hi] = timeRange(mode, kind, level);
  return Math.min(hi, Math.max(lo, Math.round(min / 5) * 5));
}

// ── 걷뛰 비율 칩(⑱-9) ──
export type WalkRunRatio = "30s:2" | "1:2" | "1:1" | "2:1" | "3:1" | "5:1";
export const WALKRUN_RATIOS: readonly { id: WalkRunRatio; run: number; walk: number; label: string }[] = [
  { id: "30s:2", run: 0.5, walk: 2, label: "30초:2분" },
  { id: "1:2", run: 1, walk: 2, label: "1:2" },
  { id: "1:1", run: 1, walk: 1, label: "1:1" },
  { id: "2:1", run: 2, walk: 1, label: "2:1" },
  { id: "3:1", run: 3, walk: 1, label: "3:1" },
  { id: "5:1", run: 5, walk: 1, label: "5:1" },
];
export function defaultRatio(level: FitLevel, kind: FitKind): WalkRunRatio {
  if (level === 0) return "30s:2";
  if (level === 1) return "1:2";
  if (level === 2) return kind === "walkrunLong" ? "5:1" : "3:1";
  return "5:1";
}
/** 구간 배열에서 걷뛰 비율 칩을 거꾸로 찾기(블록 줄을 다시 만들 때 비율을 지킴). */
export function ratioOf(steps: readonly Step[]): WalkRunRatio | null {
  for (const step of steps) {
    if (!step.rest || step.rest.kind !== "walk" || step.min == null || step.rest.min == null) continue;
    const found = WALKRUN_RATIOS.find((ratio) => ratio.run === step.min && ratio.walk === step.rest?.min);
    if (found) return found.id;
  }
  return null;
}

// ── 걷기 빠르기 · 박자(⑱-5 · ⑱-8) ──
export const WALK_SPEEDS: readonly WalkSpeed[] = ["easy", "brisk", "fast"];
/** 걷기 빠르기 → 초/km. */
export const WALK_SPEED_PACE: Record<WalkSpeed, number> = { easy: 720, brisk: 600, fast: 525 };
/** 걷기 박자 기본값(걸음/분): 편하게 110 · 빠르게 120 · 아주 빠르게 135. */
export const WALK_CADENCE: Record<WalkSpeed, number> = { easy: 110, brisk: 120, fast: 135 };
export const walkCadence = (speed: WalkSpeed) => WALK_CADENCE[speed];
const FASTER_WALK: Record<WalkSpeed, number> = { easy: 600, brisk: 525, fast: 480 };

/** 걷기 구간 종류 → 초/km. 걷기 훈련은 warmup · cooldown · walk · long · recovery(천천히) · tempo(빠르게 조각) · hill 을 씀. */
export function walkPaceOf(speed: WalkSpeed): PaceOf {
  const base = WALK_SPEED_PACE[speed];
  return (kind: StepKind) => {
    if (kind === "warmup" || kind === "cooldown" || kind === "recovery" || kind === "jog") return WALK_SPEED_PACE.easy;
    if (kind === "tempo") return FASTER_WALK[speed];
    if (kind === "hill") return base + 150;
    return base;
  };
}

// ── 페이스 ──
/** 첫걸음 단계의 기준 10K(초): 페이스 숫자는 숨 기준 안내 뒤에 숨기지만 거리 셈에는 씀. */
const FIRST_STEP_10K: Record<0 | 1 | 2, number> = { 0: 110 * 60, 1: 95 * 60, 2: 85 * 60 };
/** 수준 기준 페이스. */
export const levelPaces = (level: FitLevel): PaceSet => paceSetFor10k(level >= 3 ? LEVELS[level - 3].basis10k : FIRST_STEP_10K[level as 0 | 1 | 2]);
/** 내 기록 페이스가 있으면 그것, 없으면 수준 기준. */
export const fitPaces = (level: FitLevel, me?: MeValues | null): PaceSet => (me ? mePaces(me) : null) ?? levelPaces(level);

/** 훈련 하나의 구간 → 초/km(걷기는 빠르기, 달리기는 페이스 묶음). */
export function workoutPaceOf(workout: Pick<BlockWorkout, "mode" | "level" | "speed">, paces?: PaceSet | null): PaceOf {
  if (workout.mode === "walk") return walkPaceOf(workout.speed ?? "easy");
  return paceOf(paces ?? levelPaces(workout.level ?? 5));
}

/** 모두 몇 초 · m · 힘든 몫(세기 2 이상, 사이 구간 빼고). */
export function fitStats(workout: Pick<BlockWorkout, "mode" | "level" | "speed" | "steps">, paces?: PaceSet | null) {
  const flat = flatten(workout.steps, workoutPaceOf(workout, paces));
  const sec = flat.reduce((sum, item) => sum + item.sec, 0);
  const m = flat.reduce((sum, item) => sum + item.m, 0);
  const hardSec = flat.filter((item) => !item.rest && item.effort >= 2).reduce((sum, item) => sum + item.sec, 0);
  return { sec, m, hardSec, hardShare: sec > 0 ? hardSec / sec : 0 };
}

// ── 만들기 ──
export type FitInput = {
  mode: FitMode;
  kind: FitKind;
  /** 오늘 쓸 분(10~240, 반올림). */
  min: number;
  /** 달리기 수준(없으면 중급). 걷기에도 주면 빠르기 기본값을 정함. */
  level?: FitLevel;
  /** 걷기 빠르기(없으면 빠르게 걷기 종류는 빠르게, 그 밖엔 편하게). */
  speed?: WalkSpeed;
  /** 내 페이스(fitPaces). 없으면 수준 기준. */
  paces?: PaceSet | null;
  /** 걷뛰 · 길게 걷뛰 비율 칩. */
  ratio?: WalkRunRatio;
  /** 힘든 몫을 몇 단계 낮출지(0~2, 느낌 조절). */
  ease?: 0 | 1 | 2;
  /** 거리 회차(완주 날): 있으면 본운동은 이 거리 그대로, 분은 준비 · 마무리(3~5분)만 바꿈. */
  goalKm?: number;
};

type Ctx = { T: number; warm: number; cool: number; M: number; pace: PaceOf; budget: number; warmKind: StepKind; coolKind: StepKind; filler: StepKind };
type Piece = { kind: StepKind; min?: number; m?: number; effort: Effort };

const minutes = (piece: Piece | RestStep, pace: PaceOf) => flatten([{ ...piece }], pace)[0].sec / 60;

/** 반복 수: 시간 · 힘든 몫 · 40번 안. */
function repsFor(ctx: Ctx, piece: Piece, rest: RestStep | null) {
  const p = minutes(piece, ctx.pace);
  const r = rest ? minutes(rest, ctx.pace) : 0;
  const byTime = Math.floor((ctx.M + r + 1e-9) / (p + r));
  const byHard = piece.effort >= 2 ? Math.floor((ctx.budget + 1e-9) / p) : Infinity;
  return Math.max(0, Math.min(byTime, byHard, 40));
}
const set = (piece: Piece, rest: RestStep | null, n: number): Step => (n >= 2 && rest ? { ...piece, reps: n, rest } : { ...piece });

/** 길이 후보(짧은 것부터) 가운데 반복 want 번 이상 되는 가장 긴 것. 없으면 2번 → 1번 → 시간 조각. */
function bestSet(ctx: Ctx, pieces: Piece[], restOf: (piece: Piece) => RestStep, want: number): Step {
  for (const need of [want, 2, 1]) {
    for (let i = pieces.length - 1; i >= 0; i -= 1) {
      const n = repsFor(ctx, pieces[i], restOf(pieces[i]));
      if (n >= need) return set(pieces[i], restOf(pieces[i]), n);
    }
  }
  const first = pieces[0];
  return { kind: first.kind, min: Math.max(0.5, Math.floor(Math.min(ctx.budget, ctx.M) * 2) / 2), effort: first.effort };
}

/** 준비 + (채우기) + 본운동 + 마무리. 남는 1분 이상은 본운동 앞 채우기, 그보다 작으면 마무리에. */
function assemble(ctx: Ctx, main: Step[]): Step[] {
  const used = main.reduce((sum, step) => sum + flatten([step], ctx.pace).reduce((s, item) => s + item.sec, 0) / 60, 0);
  const left = ctx.M - used;
  const out: Step[] = [{ kind: ctx.warmKind, min: ctx.warm, effort: 1 }];
  let cool = ctx.cool;
  // 채우기가 준비와 같은 종류(걷기)면 준비에 합침.
  if (left >= 1 && ctx.filler === ctx.warmKind) out[0] = { ...out[0], min: ctx.warm + half(left) };
  else if (left >= 1) out.push({ kind: ctx.filler, min: half(left), effort: 1 });
  else if (left > 0) cool += half(left);
  out.push(...main);
  out.push({ kind: ctx.coolKind, min: cool, effort: 1 });
  return out;
}

const jog = (min: number): RestStep => ({ kind: "jog", min, effort: 1 });
const walkRest = (min: number): RestStep => ({ kind: "walk", min, effort: 1 });
const INTERVAL_REST: Record<number, number> = { 200: 1, 400: 1.5, 800: 2, 1000: 2.5, 1200: 3 };
const INTERVAL_LENGTHS: Record<4 | 5 | 6 | 7 | 8, number[]> = { 4: [200, 400], 5: [200, 400, 800, 1000], 6: [400, 800, 1000], 7: [400, 800, 1000, 1200], 8: [400, 800, 1000, 1200] };
const REST_FACTOR: Record<4 | 5 | 6 | 7 | 8, number> = { 4: 1, 5: 1, 6: 1, 7: 0.75, 8: 0.5 };
const TEMPO_CONTINUOUS: Record<4 | 5 | 6 | 7 | 8, number> = { 4: 10, 5: 20, 6: 25, 7: 30, 8: 30 };
const TEMPO_REP: Record<4 | 5 | 6 | 7 | 8, number> = { 4: 5, 5: 8, 6: 10, 7: 12, 8: 15 };
const RACE_LENGTHS: Record<4 | 5 | 6 | 7 | 8, number[]> = { 4: [1000], 5: [1000, 2000], 6: [1000, 2000], 7: [1000, 2000, 3000], 8: [1000, 2000, 3000] };

function walkrunMain(ctx: Ctx, long: boolean, ratioId: WalkRunRatio): Step[] {
  const ratio = WALKRUN_RATIOS.find((item) => item.id === ratioId) ?? WALKRUN_RATIOS[1];
  const piece: Piece = { kind: long ? "long" : "easy", min: ratio.run, effort: 1 };
  const n = repsFor(ctx, piece, walkRest(ratio.walk));
  if (n < 1) return [{ kind: piece.kind, min: Math.max(0.5, half(ctx.M)), effort: 1 }];
  return [set(piece, walkRest(ratio.walk), n)];
}

function runMain(ctx: Ctx, kind: RunKind, level: FitLevel, ratio: WalkRunRatio | undefined): Step[] {
  const M = ctx.M;
  if (kind === "walkrun" || kind === "walkrunLong") return walkrunMain(ctx, kind === "walkrunLong", ratio ?? defaultRatio(level, kind));
  // 첫걸음: 걷뛰가 바탕. 첫걸음 3의 편하게 달리기는 30분까지 이어서, 넘으면 10분 달리고 1분 걷기.
  if (level <= 2) {
    if (level === 2 && kind !== "lsd") {
      if (M <= 30) return [{ kind: "easy", min: M, effort: 1 }];
      return [set({ kind: "easy", min: 10, effort: 1 }, walkRest(1), repsFor(ctx, { kind: "easy", min: 10, effort: 1 }, walkRest(1)))];
    }
    return walkrunMain(ctx, kind === "lsd", ratio ?? defaultRatio(level, kind === "lsd" ? "walkrunLong" : "walkrun"));
  }
  if (kind === "easy") return [{ kind: "easy", min: M, effort: 1 }];
  if (kind === "recovery") return [{ kind: "recovery", min: M, effort: 1 }];
  if (kind === "lsd") return [{ kind: "long", min: M, effort: 1 }];
  const lv = level as 3 | 4 | 5 | 6 | 7 | 8;
  if (kind === "tempo") {
    if (lv === 3) return [bestSet(ctx, [{ kind: "tempo", min: 2, effort: 2 }], () => walkRest(2), 2)];
    const H = Math.floor(Math.min(ctx.budget, M) + 1e-9);
    if (H <= TEMPO_CONTINUOUS[lv]) return [{ kind: "tempo", min: Math.max(1, H), effort: 2 }];
    const step = bestSet(ctx, [{ kind: "tempo", min: TEMPO_REP[lv], effort: 2 }], () => jog(lv === 8 ? 1.5 : 2), 2);
    return (step.reps ?? 1) >= 2 ? [step] : [{ kind: "tempo", min: Math.max(1, Math.min(H, TEMPO_CONTINUOUS[lv])), effort: 2 }];
  }
  if (kind === "interval") {
    if (lv === 3) return [bestSet(ctx, [{ kind: "interval", min: 1, effort: 2 }], () => walkRest(2), 2)];
    const pieces = INTERVAL_LENGTHS[lv].map((m): Piece => ({ kind: "interval", m, effort: 3 }));
    return [bestSet(ctx, pieces, (piece) => jog(Math.max(0.5, half((INTERVAL_REST[piece.m ?? 400] ?? 2) * REST_FACTOR[lv]))), 4)];
  }
  // 대회 연습: 목표(없으면 마라톤과 템포 사이) 페이스 조각.
  if (lv === 3) return [bestSet(ctx, [{ kind: "race", min: 3, effort: 2 }], () => walkRest(1), 2)];
  const pieces = RACE_LENGTHS[lv].map((m): Piece => ({ kind: "race", m, effort: 2 }));
  return [bestSet(ctx, pieces, () => jog(lv === 8 ? 1.5 : 2), 2)];
}

function walkMain(ctx: Ctx, kind: WalkKind): Step[] {
  const M = ctx.M;
  if (kind === "interval") return [bestSet(ctx, [{ kind: "tempo", min: 3, effort: 2 }], () => walkRest(3), 2)];
  if (kind === "hill") return [bestSet(ctx, [{ kind: "hill", min: 2, effort: 2 }], () => walkRest(3), 2)];
  if (kind === "long") return [{ kind: "long", min: M, effort: 1 }];
  if (kind === "loosen") return [{ kind: "recovery", min: M, effort: 1 }];
  return [{ kind: "walk", min: M, effort: 1 }];
}

const RUN_ONLY = new Set<FitKind>(["tempo", "lsd", "recovery", "race", "walkrun", "walkrunLong"]);
const WALK_ONLY = new Set<FitKind>(["brisk", "hill", "long", "loosen"]);
const SPEED_ORDER: Record<WalkSpeed, number> = { easy: 0, brisk: 1, fast: 2 };

/** 종류 × 분 × 수준(또는 빠르기) → 블록 안 훈련(steps[] = 준비 + 본운동 + 마무리). 어떤 조합에도 훈련이 나와요. */
export function fitToTime(input: FitInput): BlockWorkout {
  if (input.goalKm != null && input.goalKm > 0) {
    return finishWorkout({ km: input.goalKm, level: input.level, paces: input.paces, style: input.kind === "walkrun" ? "walkrun" : "run", min: input.min });
  }
  const T = clampMin(input.min);
  const { warm, cool } = warmCool(T);
  const ease = Math.max(0, Math.min(2, input.ease ?? 0));
  const walkMode = input.mode === "walk" ? !RUN_ONLY.has(input.kind) : WALK_ONLY.has(input.kind);
  if (walkMode) {
    const kind = (RUN_ONLY.has(input.kind) ? "easy" : input.kind) as WalkKind;
    let speed: WalkSpeed = input.speed ?? (kind === "brisk" || (input.level ?? 0) >= 3 ? "brisk" : "easy");
    if (kind === "brisk" && SPEED_ORDER[speed] < 1) speed = "brisk";
    const ctx: Ctx = { T, warm, cool, M: T - warm - cool, pace: walkPaceOf(speed), budget: (WALK_HARD_CAP - ease * EASE_STEP) * (T - 0.25), warmKind: "warmup", coolKind: "cooldown", filler: "walk" };
    const out: BlockWorkout = { mode: "walk", kind, min: T, speed, steps: assemble(ctx, walkMain(ctx, kind)), source: "fit" };
    if (input.level != null) out.level = input.level;
    return out;
  }
  const level = input.level ?? 5;
  const kind = input.kind as RunKind;
  const paces = input.paces ?? levelPaces(level);
  const firstStep = level <= 2 || kind === "walkrun" || kind === "walkrunLong";
  const cap = HARD_CAP[level] - ease * EASE_STEP;
  const ctx: Ctx = {
    T, warm, cool, M: T - warm - cool, pace: paceOf(paces), budget: cap * (T - 0.25),
    warmKind: firstStep ? "walk" : "warmup", coolKind: firstStep ? "walk" : "cooldown", filler: firstStep ? "walk" : "easy",
  };
  return { mode: "run", kind, min: T, level, steps: assemble(ctx, runMain(ctx, kind, level, input.ratio)), source: "fit" };
}

// ── 완주 날: 거리로 정하는 회차(⑱-2) ──
/** 준비 · 마무리 기본 5분(줄여도 3분까지). [걷뛰로 가기]는 4분 달리고 1분 걷기. */
export const FINISH_SIDE = 5;
export const FINISH_SIDE_MIN = 3;
export const FINISH_WALKRUN = { run: 4, walk: 1 } as const;
export type FinishStyle = "run" | "walkrun";

/**
 * 완주 회차: 준비(걷기) → 거리 본운동(편하게) → 마무리(걷기). min 은 어림 분이고, 본운동은 거리를 채우면 끝.
 * min 을 주면(오늘 N분 · 블록 줄 줄이기) 준비 · 마무리만 3~5분 안에서 바꾸고 거리는 그대로.
 */
export function finishWorkout(o: { km: number; level?: FitLevel; paces?: PaceSet | null; style?: FinishStyle; min?: number }): BlockWorkout {
  const level = o.level ?? 3;
  const pace = paceOf(o.paces ?? levelPaces(level));
  const m = Math.round(o.km * 1000);
  let main: Step = { kind: "easy", m, effort: 1 };
  if (o.style === "walkrun") {
    const cycleM = ((FINISH_WALKRUN.run * 60) / pace("easy") + (FINISH_WALKRUN.walk * 60) / pace("walk")) * 1000;
    const n = Math.min(40, Math.max(2, Math.ceil(m / cycleM)));
    main = { kind: "easy", min: FINISH_WALKRUN.run, effort: 1, reps: n, rest: walkRest(FINISH_WALKRUN.walk) };
  }
  const mainMin = flatten([main], pace).reduce((sum, item) => sum + item.sec, 0) / 60;
  const side = o.min != null && Number.isFinite(o.min) ? Math.min(FINISH_SIDE, Math.max(FINISH_SIDE_MIN, Math.floor((o.min - mainMin) / 2))) : FINISH_SIDE;
  const steps: Step[] = [{ kind: "walk", min: side, effort: 1 }, main, { kind: "walk", min: side, effort: 1 }];
  return { mode: "run", kind: o.style === "walkrun" ? "walkrun" : "easy", min: Math.round(side * 2 + mainMin), level, steps, source: "fit", goalKm: o.km };
}
/** 걸릴 시간은 넓게만("40~50분쯤"): 어림 분의 −10% ~ +15%, 5분 단위. */
export function finishTimeRange(workout: Pick<BlockWorkout, "min">): [number, number] {
  return [Math.floor((workout.min * 0.9) / 5) * 5, Math.ceil((workout.min * 1.15) / 5) * 5];
}

// ── 글자 ──
const amount = (step: Pick<Step, "m" | "min">) => {
  if (step.m != null) return step.m >= 1000 ? `${step.m / 1000}km` : `${step.m}m`;
  const min = step.min ?? 0;
  return min < 1 ? `${Math.round(min * 60)}초` : `${min}분`;
};
/** "인터벌 30분" · "빠르게 걷기 30분". */
export const fitTitle = (workout: Pick<BlockWorkout, "mode" | "kind" | "min">) =>
  `${workout.mode === "walk" ? WALK_KIND_NAME[workout.kind as WalkKind] : RUN_KIND_NAME[workout.kind as RunKind]} ${workout.min}분`;
/** 본운동 한 줄: "400m × 4" · "1:2 × 8" · "템포 18분". */
export function fitLabel(workout: Pick<BlockWorkout, "steps">): string {
  const inner = workout.steps.slice(1, -1);
  const repeated = inner.find((step) => (step.reps ?? 1) > 1);
  if (repeated) {
    const ratio = (repeated.kind === "easy" || repeated.kind === "long") && repeated.rest?.kind === "walk" ? ratioOf([repeated]) : null;
    return `${ratio ?? amount(repeated)} × ${repeated.reps}`;
  }
  const main = inner.reduce<Step | null>((best, step) => (!best || step.effort > best.effort || (step.effort === best.effort && (step.min ?? 0) > (best.min ?? 0)) ? step : best), null) ?? workout.steps[0];
  const NAME: Partial<Record<StepKind, string>> = { easy: "이지런", long: "LSD", recovery: "회복", walk: "걷기", tempo: "지속주", interval: "빠르게", race: "목표 페이스", hill: "오르막" };
  return `${NAME[main.kind] ?? main.kind} ${amount(main)}`;
}
