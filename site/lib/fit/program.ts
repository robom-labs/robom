// 초보 · 걷기 프로그램 엔진(⑱-2 · ⑱-8). 회차는 fitToTime 입력(종류 · 분 · 수준)으로만 적고 훈련은 여기서 만들어요.
// 주마다 늘리는 양(분 합)은 10% 안쪽: 자료가 넘으면 그 주 회차를 같은 비율로 줄여요(엔진이 지킴).
import type { Block, BlockWorkout, FitLevel, WalkSpeed } from "../blocks/types";
import type { PaceSet } from "../plan-engine/paces";
import { FIT_MIN, fitTitle, fitToTime, type FitKind, type FitMode, type WalkRunRatio } from "./fit";

/** 회차 하나 = fitToTime 입력(페이스는 쓰는 사람 것). */
export type FitSpec = { mode: FitMode; kind: FitKind; min: number; level?: FitLevel; speed?: WalkSpeed; ratio?: WalkRunRatio };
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
  weeks: ProgramWeek[];
};

export const MAX_WEEK_GROWTH = 0.1;
const sum = (specs: readonly FitSpec[]) => specs.reduce((total, spec) => total + spec.min, 0);

/** 주마다 회차(10% 규칙을 지킨 것). */
export function programWeeks(program: Program, perWeek: 2 | 3): FitSpec[][] {
  const out: FitSpec[][] = [];
  for (const week of program.weeks) {
    let specs = (perWeek === 3 ? week.s3 : week.s2).map((spec) => ({ ...spec }));
    const prev = out[out.length - 1];
    if (prev) {
      const limit = sum(prev) * (1 + MAX_WEEK_GROWTH);
      const total = sum(specs);
      if (total > limit + 1e-9) {
        const factor = limit / total;
        specs = specs.map((spec) => ({ ...spec, min: Math.max(FIT_MIN, Math.floor(spec.min * factor)) }));
      }
    }
    out.push(specs);
  }
  return out;
}

/** week 는 1부터. 끝없는 프로그램은 돌아가며, 끝난 프로그램은 null. */
export function programWeek(program: Program, perWeek: 2 | 3, week: number): FitSpec[] | null {
  const weeks = programWeeks(program, perWeek);
  if (week < 1) return null;
  if (program.repeat) return weeks[(week - 1) % weeks.length];
  return weeks[week - 1] ?? null;
}

/** 프로그램 회차 → 블록 안 훈련(source: program). paces 는 내 페이스(없으면 수준 기준). */
export function programWorkout(program: Program, perWeek: 2 | 3, week: number, index: number, paces?: PaceSet | null): BlockWorkout {
  const spec = programWeek(program, perWeek, week)?.[index];
  if (!spec) throw new Error(`no session: ${program.id} ${week} ${index}`);
  return { ...fitToTime({ ...spec, paces }), source: "program", ref: program.id };
}

/** 프로그램 회차 → 블록(옮겨도 프로그램 자리는 program 칸에 남음). */
export function programBlock(program: Program, perWeek: 2 | 3, week: number, index: number, id: string, paces?: PaceSet | null): Block {
  const workout = programWorkout(program, perWeek, week, index, paces);
  return { id, kind: workout.mode === "walk" ? "walk" : "run", title: fitTitle(workout), min: workout.min, workout, program: { id: program.id, week, index } };
}
