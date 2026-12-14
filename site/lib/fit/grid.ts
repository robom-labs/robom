// 훈련 고르기 화면(⑱-1 판 Fit)의 계산: 고르는 표(종류 × 시간) · 평소 시간 칸 · 수준 칩 글 · 본운동 페이스 · 넣기(블록 줄 저장).
// 화면 없이 시험할 수 있게 순수 함수만 둬요(저장 · 알림은 lib/blocks/store 의 writeDays 가 해요).
import { insertBlock, type Days, type Edit } from "../blocks/store";
import { FIT_LEVEL_NAME, TIME_CELLS, TIME_MAX, TIME_MIN, WALK_KINDS, type Block, type BlockWorkout, type FitLevel, type WalkSpeed } from "../blocks/types";
import { addDaysIso } from "../dates";
import { mePaces, type MeValues } from "../me-values";
import { LEVELS, levelFromRecord } from "../plan-engine/levels";
import { equivalentTime, formatTime, paceOf, type PaceSet } from "../plan-engine/paces";
import { flatten, type Step, type StepKind } from "../plan-engine/steps";
import type { Program } from "./program";
import { FIT_MAX, fitKinds, fitLabel, fitTitle, fitToTime, inRange, levelPaces, nearestTime, timeRange, walkPaceOf, type FitChoice, type FitKind, type FitMode, type WalkRunRatio } from "./fit";
import { KIT_DATA, KIT_ROUTINES } from "../blocks/kit-data";
import { templateIdOf } from "../blocks/kit";
import { BLOCK_MIN, suggestAround } from "./line";
import { toFitLevel } from "./level";

// ── 수준 ──

/** 내 수준: 고른 수준 → 없으면 최근 기록 → 없으면 null(칩이 "수준 고르기"). */
export function resolveLevel(me: MeValues): FitLevel | null {
  if (me.fitLevel != null) return me.fitLevel;
  return me.race ? toFitLevel(levelFromRecord(me.race.km, me.race.sec)) : null;
}

/** 기록에서 나온 수준이 이 수준과 같을 때만 기록 페이스, 아니면(구경 · 다른 수준) 그 수준의 기준 페이스. */
export function pacesFor(level: FitLevel, me: MeValues): PaceSet {
  const mine = mePaces(me);
  if (mine && me.race && toFitLevel(levelFromRecord(me.race.km, me.race.sec)) === level) return mine;
  return levelPaces(level);
}

/** 수준 칩 글: 이름 + 10K 기록(입문부터). "중급" · "10K 55:00". */
export function levelChip(level: FitLevel, me: MeValues): { name: string; tenK: string | null } {
  if (level < 3) return { name: FIT_LEVEL_NAME[level], tenK: null };
  const fromRace = me.race && toFitLevel(levelFromRecord(me.race.km, me.race.sec)) === level ? equivalentTime(me.race.sec, me.race.km, 10) : null;
  return { name: FIT_LEVEL_NAME[level], tenK: formatTime(Math.round(fromRace ?? LEVELS[level - 3].basis10k)) };
}

// ── 고르는 표 ──

const WALK6: FitChoice[] = WALK_KINDS.map((kind) => ({ mode: "walk", kind }));
/** 표의 줄: 달리기는 그 수준의 종류(첫걸음은 그 단계 종류만), 걷기는 6종류. */
export const gridKinds = (level: FitLevel, mode: FitMode): FitChoice[] => (mode === "walk" ? WALK6.map((choice) => ({ ...choice })) : fitKinds(level));

/** 범위 밖 칸 글: "60분부터" · "40분까지". */
export function rangeLabel(mode: FitMode, kind: FitKind, level: FitLevel): string {
  const [lo, hi] = timeRange(mode, kind, level);
  if (lo > TIME_MIN) return `${lo}분부터`;
  return hi < FIT_MAX ? `${hi}분까지` : "";
}

export type GridCell = {
  min: number;
  /** 이 종류에 맞는 시간인가(밖이면 흐리게 · 누르면 near 로). */
  ok: boolean;
  near: number;
  /** ok 일 때만. */
  workout: BlockWorkout | null;
  /** 칸 아래 한 줄: "400m × 4" · "60분부터". */
  label: string;
};
export type GridRow = { mode: FitMode; kind: FitKind; star: boolean; cells: GridCell[] };

export type GridInput = {
  level: FitLevel;
  mode: FitMode;
  /** 걷기 빠르기(걷기 칩일 때). */
  speed?: WalkSpeed;
  paces?: PaceSet | null;
  /** 걷뛰 · 길게 걷뛰 줄의 비율 칩. */
  ratio?: WalkRunRatio;
  /** 오늘 플랜에 잡힌 종류(★). */
  planKind?: FitKind | null;
  /** 칸 시간들(없으면 20 · 30 · 40 · 50 · 60 · 90). */
  mins?: readonly number[];
};

const WALKRUN = new Set<FitKind>(["walkrun", "walkrunLong"]);

/** 칸 하나: fitToTime 결과(범위 안) 또는 흐린 칸(범위 밖). */
export function gridCell(input: Omit<GridInput, "mins" | "planKind">, choice: FitChoice, min: number): GridCell {
  const { level } = input;
  const ok = inRange(choice.mode, choice.kind, min, level);
  const near = nearestTime(choice.mode, choice.kind, min, level);
  if (!ok) return { min, ok, near, workout: null, label: rangeLabel(choice.mode, choice.kind, level) };
  const workout = fitToTime({
    mode: choice.mode,
    kind: choice.kind,
    min,
    level,
    ...(choice.mode === "walk" && input.speed ? { speed: input.speed } : {}),
    paces: choice.mode === "run" ? input.paces ?? null : null,
    ...(WALKRUN.has(choice.kind) && input.ratio ? { ratio: input.ratio } : {}),
  });
  return { min, ok, near, workout, label: fitLabel(workout) };
}

/** 표 칸 글: 줄 머리에 종류가 있으니 앞 종류 말(이지 · 템포 · 회복 · 롱런 · 걷기 · 목표 페이스)은 빼고 "×" 둘레 빈칸도 붙여요. 폰 카드 · 읽어 주는 말은 원래 글 그대로. */
export function tableLabel(label: string): string {
  return label.replace(/^(?:이지|템포|회복|롱런|걷기|목표 페이스) (?=\S)/, "").replace(/ × /g, "×");
}

/** 종류 이름을 두 줄로 나눌 자리(마지막 빈칸): "오르막 · 계단 걷기" → ["오르막 · 계단", "걷기"]. 빈칸 없으면 한 덩이. */
export function nameLines(name: string): [string] | [string, string] {
  const at = name.lastIndexOf(" ");
  return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : [name];
}

/** 표 전체: 종류(줄) × 시간(칸). */
export function buildGrid(input: GridInput): GridRow[] {
  const mins = input.mins ?? TIME_CELLS;
  return gridKinds(input.level, input.mode).map((choice) => ({
    mode: choice.mode,
    kind: choice.kind,
    star: !!input.planKind && choice.kind === input.planKind,
    cells: mins.map((min) => gridCell(input, choice, min)),
  }));
}

/** [직접] 5분 단위(15~240). */
export const customMin = (min: number) => Math.min(TIME_MAX, Math.max(TIME_MIN, Math.round((Number.isFinite(min) ? min : 30) / 5) * 5));

/** 가장 가까운 시간 칸(같으면 짧은 쪽). */
export function snapCell(min: number): number {
  let best: number = TIME_CELLS[0];
  for (const cell of TIME_CELLS) if (Math.abs(cell - min) < Math.abs(best - min)) best = cell;
  return best;
}

/** 평소 쓰는 시간 칸: 최근 4주(오늘 포함 28날) 기록 분의 가운데 값 → 칸. 기록이 없으면 fallback(가입 때 고른 값, 없으면 30). */
export function usualMinutes(runs: readonly { date: string; sec: number }[], today: string, fallback = 30): number {
  const from = addDaysIso(today, -27);
  const mins = runs.filter((run) => run.date >= from && run.date <= today && run.sec >= 60).map((run) => run.sec / 60).sort((a, b) => a - b);
  if (!mins.length) return snapCell(fallback);
  const mid = mins.length % 2 ? mins[(mins.length - 1) / 2] : (mins[mins.length / 2 - 1] + mins[mins.length / 2]) / 2;
  return snapCell(mid);
}

// ── 자세히: 구간 줄 · 페이스 ──

const SIMPLE: Record<StepKind, string> = {
  warmup: "준비", cooldown: "마무리", easy: "편하게", long: "길게 편하게", recovery: "회복", jog: "천천히", walk: "걷기",
  marathon: "마라톤 페이스", tempo: "템포", interval: "빠르게", repeat: "빠르게", stride: "질주", hill: "오르막", race: "목표 페이스",
};
export const stepName = (kind: StepKind) => SIMPLE[kind];

const amountOf = (step: Pick<Step, "m" | "min">) => {
  if (step.m != null) return step.m >= 1000 ? `${step.m / 1000}km` : `${step.m}m`;
  return clockMin(step.min ?? 0);
};
/** 분 → "7분" · "1:30" · "30초". */
export function clockMin(min: number): string {
  const sec = Math.round(min * 60);
  if (sec < 60) return `${sec}초`;
  return sec % 60 === 0 ? `${sec / 60}분` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export type StepRow = { no: number; kind: StepKind; name: string; amount: string; reps: number; rest: string | null; time: string; main: boolean };

/** 구간 줄: ① 준비 7분 · ② 400m 빠르게 × 5(사이 천천히 1:30) · ③ 마무리 5분. time = 그 묶음 모두. */
export function stepRows(workout: Pick<BlockWorkout, "mode" | "level" | "speed" | "steps">, paces?: PaceSet | null): StepRow[] {
  const pace = workout.mode === "walk" ? walkPaceOf(workout.speed ?? "easy") : paceOf(paces ?? levelPaces(workout.level ?? 5));
  const flat = flatten(workout.steps, pace);
  const top = Math.max(...workout.steps.map((step) => step.effort));
  return workout.steps.map((step, index) => {
    const sec = flat.filter((item) => item.group === index).reduce((sum, item) => sum + item.sec, 0);
    const reps = Math.max(1, Math.round(step.reps ?? 1));
    return {
      no: index + 1,
      kind: step.kind,
      name: stepName(step.kind),
      amount: amountOf(step),
      reps,
      rest: step.rest && reps > 1 ? `${stepName(step.rest.kind)} ${amountOf(step.rest)}` : null,
      time: clockMin(sec / 60),
      main: index > 0 && index < workout.steps.length - 1 && step.effort === top,
    };
  });
}

/** 본운동 페이스(초/km) 범위: 편한 종류는 이지 범위, 그 밖엔 ±5초. 걷기는 빠르기 하나. */
export function mainPace(workout: Pick<BlockWorkout, "mode" | "level" | "speed" | "steps">, paces?: PaceSet | null): [number, number] {
  const inner = workout.steps.slice(1, -1);
  const pick = inner.length ? inner.reduce((best, step) => (step.effort > best.effort ? step : best), inner[0]) : workout.steps[0];
  if (workout.mode === "walk") {
    const sec = walkPaceOf(workout.speed ?? "easy")(pick.kind);
    return [sec, sec];
  }
  const set = paces ?? levelPaces(workout.level ?? 5);
  if (pick.kind === "easy" || pick.kind === "long" || pick.kind === "warmup" || pick.kind === "cooldown") return [Math.round(set.easy[0] / 5) * 5, Math.round(set.easy[1] / 5) * 5];
  const sec = paceOf(set)(pick.kind);
  return [Math.round(sec / 5) * 5 - 5, Math.round(sec / 5) * 5 + 5];
}

/** 초/km → km/h(소수 한 자리). */
export const kmh = (secPerKm: number) => Math.round((3600 / secPerKm) * 10) / 10;
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, "0")}`;
const MILE_KM = 1.609344;
/** 페이스 글: "5:10~5:20" + "/km", km/h 면 빠른 쪽이 큰 숫자라 작은 것부터. 마일 설정(mile)이면 "/mi" · "mph". */
export function paceText([fast, slow]: [number, number], speed: boolean, mile = false): { value: string; unit: string } {
  if (speed) {
    const per = (sec: number) => (mile ? Math.round((3600 / sec / MILE_KM) * 10) / 10 : kmh(sec));
    const a = per(slow);
    const b = per(fast);
    return { value: a === b ? a.toFixed(1) : `${a.toFixed(1)}~${b.toFixed(1)}`, unit: mile ? "mph" : "km/h" };
  }
  const f = mile ? fast * MILE_KM : fast;
  const s = mile ? slow * MILE_KM : slow;
  return { value: fast === slow ? mmss(f) : `${mmss(f)}~${mmss(s)}`, unit: mile ? "/mi" : "/km" };
}

// ── 넣기(블록 줄 저장) ──

const blockOf = (workout: BlockWorkout): Block => ({ id: "", kind: workout.mode === "walk" ? "walk" : "run", title: fitTitle(workout), min: workout.min, workout });

/**
 * 고른 훈련을 그날 블록 줄에 넣어요. 앞뒤에 준비 · 마무리 제안 블록(흐리게, suggested)도 같이(auto 면 바로 들어감).
 * 되돌리기는 넣기 전 모습 하나로(세 번 넣어도 한 번에 되돌림).
 */
export function addWorkoutToDay(days: Days, input: BlockWorkout | Block, date: string, now: number, opts: { auto?: boolean } = {}): Edit {
  const main: Block = "title" in input ? { ...input, id: "" } : blockOf(input);
  const before = new Set(days.lines.flatMap((line) => line.blocks.map((block) => block.id)));
  const first = insertBlock(days, main, { date }, now);
  if (!first.ok) return first;
  const line = first.days.lines.find((item) => item.blocks.some((block) => !before.has(block.id)));
  const index = line?.blocks.findIndex((block) => !before.has(block.id)) ?? -1;
  if (!line || index < 0) return first;
  const added = line.blocks[index];
  const around = suggestAround(added, opts);
  if (!around) return first;
  const prev = line.blocks[index - 1];
  const next = line.blocks[index + 1];
  let out: Edit = first;
  if (prev?.kind !== "warmup") out = insertBlock(out.days, around.before, { date, lineId: line.id, index }, now);
  if (!out.ok) return first;
  const at = out.days.lines.find((item) => item.id === line.id)?.blocks.findIndex((block) => block.id === added.id) ?? -1;
  if (next?.kind !== "cooldown" && at >= 0) {
    const after = insertBlock(out.days, around.after, { date, lineId: line.id, index: at + 1 }, now);
    if (after.ok) out = after;
  }
  return { ok: true, days: { ...out.days, undo: first.days.undo } };
}

/** "근력 10분 더하기"(오늘 N분에 시간이 남을 때). */
export function addStrengthToDay(days: Days, date: string, now: number): Edit {
  // 옛 자리 id "strength-10" → routines.json aliases → 근력 틀(초보 10분). 분은 자료의 틀 분.
  const id = "strength-10";
  const template = KIT_ROUTINES.strength.find((item) => item.id === templateIdOf(id, KIT_DATA));
  const min = template?.minutes ?? BLOCK_MIN.strength;
  return insertBlock(days, { kind: "strength", title: `근력 ${min}분`, min, routineId: id }, { date }, now);
}

/** 쉬운 화면의 내 프로그램: 시작 수준이 가까운 것부터 3개(걷기 칩이면 걷기 프로그램). */
export function programsFor(level: FitLevel, list: readonly Program[], mode: FitMode = "run"): Program[] {
  const pool = mode === "walk" ? list.filter((program) => program.groups.includes("walk")) : list;
  return [...pool].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level) || a.level - b.level).slice(0, 3);
}

/** 날짜 칩: 오늘 · 내일 · 모레. */
export const dayChoices = (today: string) => [today, addDaysIso(today, 1), addDaysIso(today, 2)];
