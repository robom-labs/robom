// 초보 · 걷기 프로그램 엔진(⑱-2 · ⑱-8). 회차는 fitToTime 입력(종류 · 분 · 수준)으로만 적고 훈련은 여기서 만들어요.
// 주마다 늘리는 양(분 합)은 10% 안쪽: 자료가 넘으면 그 주 회차를 같은 비율로 줄여요(엔진이 지킴).
// 완주 날(goalKm 회차, ⑱-2)은 10% 셈에서 빼고, 그 주 다른 날은 절반쯤으로 줄이며, 다음 주 셈은 완주 전 주를 바탕으로 해요.
import type { Block, BlockWorkout, FitLevel, WalkSpeed } from "../blocks/types";
import type { PaceSet } from "../plan-engine/paces";
import { FIT_MIN, fitTitle, fitToTime, type FinishStyle, type FitKind, type FitMode, type WalkRunRatio } from "./fit";

/** 회차 하나 = fitToTime 입력(페이스는 쓰는 사람 것). */
export type FitSpec = {
  mode: FitMode;
  kind: FitKind;
  /** 분(완주 날은 어림 분). */
  min: number;
  level?: FitLevel;
  speed?: WalkSpeed;
  ratio?: WalkRunRatio;
  /** 완주 날: 이 거리(km)를 채우면 끝. 전날은 쉬어요. */
  goalKm?: number;
};
/** 한 주: 주 3번 · 주 2번 회차. */
export type ProgramWeek = { s3: FitSpec[]; s2: FitSpec[] };
export type Program = {
  id: string;
  name: string;
  /** 초보 프로그램 목록 · 걷기 프로그램 목록(둘 다면 하나로 겹침). */
  groups: ("beginner" | "walk")[];
  /** 시작 수준(첫 주 회차의 수준). */
  level: FitLevel;
  /** 몇 주(끝없는 프로그램은 반복 주 수). */
  length: number;
  /** 끝없이 반복(주 2번 가볍게). */
  repeat?: boolean;
  /** 완주 날이 있는 프로그램의 목표 거리(km). */
  goalKm?: number;
  weeks: ProgramWeek[];
};

export const MAX_WEEK_GROWTH = 0.1;
const sum = (specs: readonly FitSpec[]) => specs.reduce((total, spec) => total + spec.min, 0);
const round5 = (min: number) => Math.round(min / 5) * 5;
/** 완주 주의 다른 날 = 평소의 절반쯤(5분 단위, 15분부터). */
export const halfDay = (min: number) => Math.max(15, round5(min / 2));
/** 완주 날 전날은 쉬어요(플랜에 놓을 때 지킴). */
export const restBeforeFinish = (spec: Pick<FitSpec, "goalKm">) => spec.goalKm != null;

/** 완주 날 고르기 · 다시 하기 · 대회 맞추기를 담은 상태(프로그램마다 하나, 기기 · 계정에 저장). */
export type FinishState = {
  /** 80% 검사에서 한 번 물었나. */
  asked: boolean;
  /** [한 주 더] 누른 수. */
  extraWeeks: number;
  /** [다음 주 다시] 누른 수(몇 번이든). */
  retries: number;
  /** [걷뛰로 완주]면 walkrun. */
  style: FinishStyle;
  /** 대회 날에 맞추려고 앞에 넣은 가벼운 주 · 건너뛴 앞 주. */
  padWeeks: number;
  skipWeeks: number;
};
export const FINISH_START: FinishState = { asked: false, extraWeeks: 0, retries: 0, style: "run", padWeeks: 0, skipWeeks: 0 };

const hasFinish = (week: ProgramWeek) => week.s3.some((spec) => spec.goalKm != null) || week.s2.some((spec) => spec.goalKm != null);
const mapWeek = (week: ProgramWeek, fn: (specs: FitSpec[]) => FitSpec[]): ProgramWeek => ({ s3: fn(week.s3.map((spec) => ({ ...spec }))), s2: fn(week.s2.map((spec) => ({ ...spec }))) });
/** 완주 주에서 완주 날을 뺀 가벼운 주(다시 하기 전 주). */
const lightWeek = (week: ProgramWeek) => mapWeek(week, (specs) => specs.filter((spec) => spec.goalKm == null).map((spec) => ({ ...spec, min: halfDay(spec.min) })));
/** 한 주 더: 완주 전 주의 가장 긴 회차를 10%(5분 단위) 늘린 주. */
const longerWeek = (week: ProgramWeek) => mapWeek(week, (specs) => {
  const longest = specs.reduce((best, spec, index) => (spec.min > specs[best].min ? index : best), 0);
  return specs.map((spec, index) => (index === longest ? { ...spec, min: spec.min + Math.max(5, round5(spec.min * 0.1)) } : spec));
});

/** 상태를 담은 주 목록(자료의 주는 그대로 두고 새로 만듦). */
export function finishWeeks(program: Program, state?: FinishState | null): ProgramWeek[] {
  let weeks = program.weeks.slice();
  const at = weeks.findIndex(hasFinish);
  if (!state || at < 0) return weeks;
  const pre = weeks.slice(0, at);
  const finish = weeks[at];
  for (let i = 0; i < state.extraWeeks && pre.length; i += 1) pre.push(longerWeek(pre[pre.length - 1]));
  for (let i = 0; i < state.retries; i += 1) pre.push(lightWeek(finish));
  weeks = [...pre, finish, ...weeks.slice(at + 1)];
  if (state.padWeeks > 0) weeks = [...Array.from({ length: state.padWeeks }, () => weeks[0]), ...weeks];
  if (state.skipWeeks > 0) weeks = weeks.slice(Math.min(state.skipWeeks, weeks.findIndex(hasFinish)));
  if (state.style === "walkrun") weeks = weeks.map((week) => mapWeek(week, (specs) => specs.map((spec) => (spec.goalKm != null ? { ...spec, kind: "walkrun" } : spec))));
  return weeks;
}

/** 주마다 회차(10% 규칙 · 완주 주 규칙을 지킨 것). */
export function programWeeks(program: Program, perWeek: 2 | 3, state?: FinishState | null): FitSpec[][] {
  const out: FitSpec[][] = [];
  let base: number | null = null;
  for (const week of finishWeeks(program, state)) {
    let specs = (perWeek === 3 ? week.s3 : week.s2).map((spec) => ({ ...spec }));
    const finishWeek = specs.some((spec) => spec.goalKm != null);
    if (finishWeek) specs = specs.map((spec) => (spec.goalKm != null ? spec : { ...spec, min: halfDay(spec.min) }));
    const counted = sum(specs.filter((spec) => spec.goalKm == null));
    if (base != null && counted > base * (1 + MAX_WEEK_GROWTH) + 1e-9) {
      const factor = (base * (1 + MAX_WEEK_GROWTH)) / counted;
      specs = specs.map((spec) => (spec.goalKm != null ? spec : { ...spec, min: Math.max(FIT_MIN, Math.floor(spec.min * factor)) }));
    }
    // 다음 주 셈의 바탕: 완주 주는 빼고 그 전 주.
    if (!finishWeek) base = sum(specs);
    out.push(specs);
  }
  return out;
}

/** week 는 1부터. 끝없는 프로그램은 돌아가며, 끝난 프로그램은 null. */
export function programWeek(program: Program, perWeek: 2 | 3, week: number, state?: FinishState | null): FitSpec[] | null {
  const weeks = programWeeks(program, perWeek, state);
  if (week < 1) return null;
  if (program.repeat) return weeks[(week - 1) % weeks.length];
  return weeks[week - 1] ?? null;
}

/** 프로그램 회차 → 블록 안 훈련(source: program). paces 는 내 페이스(없으면 수준 기준). */
export function programWorkout(program: Program, perWeek: 2 | 3, week: number, index: number, paces?: PaceSet | null, state?: FinishState | null): BlockWorkout {
  const spec = programWeek(program, perWeek, week, state)?.[index];
  if (!spec) throw new Error(`no session: ${program.id} ${week} ${index}`);
  return { ...fitToTime({ ...spec, paces }), source: "program", ref: program.id };
}

/** 프로그램 회차 → 블록(옮겨도 프로그램 자리는 program 칸에 남음). */
export function programBlock(program: Program, perWeek: 2 | 3, week: number, index: number, id: string, paces?: PaceSet | null, state?: FinishState | null): Block {
  const workout = programWorkout(program, perWeek, week, index, paces, state);
  return { id, kind: workout.mode === "walk" ? "walk" : "run", title: fitTitle(workout), min: workout.min, workout, program: { id: program.id, week, index } };
}
