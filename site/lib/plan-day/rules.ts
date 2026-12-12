// 내 플랜 판 규칙(⑱-3 · ⑱-2 · ⑱-18): 하루 합계 · 힘든 훈련 둘 ! · 완주 전날 쉬기 ! · 프로그램 블록은 같은 주 안에서만.
// 막지 않고 알리기만(! 표시). 프로그램 주 밖 옮기기만 놓지 못하게 해요(저장 moveBlock 과 같은 규칙).
import { addDaysIso, weekSunday } from "../dates";
import { dayLines, type Days } from "../blocks/store";
import type { Block, BlockLine } from "../blocks/types";

const HARD_RUN = new Set(["tempo", "interval", "race"]);

/** 힘든 훈련(템포 · 인터벌 · 대회 연습 · 완주 날). 흐린 제안은 셈 밖. */
export function isHard(block: Pick<Block, "kind" | "workout" | "suggested">) {
  if (block.suggested || block.kind !== "run" || !block.workout) return false;
  return block.workout.goalKm != null || HARD_RUN.has(block.workout.kind);
}

/** 쉬기가 아닌 훈련이 있나(완주 전날 검사). */
const trains = (block: Block) => !block.suggested && block.kind !== "rest";
const isFinish = (block: Block) => !block.suggested && block.workout?.goalKm != null;

/** 하루 합계 분(제안 블록 뺌). */
export const dayMinutes = (lines: readonly Pick<BlockLine, "blocks">[]) =>
  lines.reduce((sum, line) => sum + line.blocks.filter((block) => !block.suggested).reduce((total, block) => total + block.min, 0), 0);

/** 하루 블록 수(색 점). */
export const dayCount = (lines: readonly Pick<BlockLine, "blocks">[]) => lines.reduce((sum, line) => sum + line.blocks.filter((block) => !block.suggested).length, 0);

export type DayWarn = {
  /** 힘든 훈련이 둘 이상. */
  hard: boolean;
  /** 다음 날이 완주 날인데 이날 훈련이 있음. */
  beforeFinish: boolean;
  /** 완주 날인데 전날 훈련이 있음. */
  finish: boolean;
};

export function dayWarn(days: Pick<Days, "lines">, date: string): DayWarn {
  const blocks = dayLines(days, date).flatMap((line) => line.blocks);
  const next = dayLines(days, addDaysIso(date, 1)).flatMap((line) => line.blocks);
  const prev = dayLines(days, addDaysIso(date, -1)).flatMap((line) => line.blocks);
  return {
    hard: blocks.filter(isHard).length >= 2,
    beforeFinish: next.some(isFinish) && blocks.some(trains),
    finish: blocks.some(isFinish) && prev.some(trains),
  };
}

export const warnOn = (warn: DayWarn) => warn.hard || warn.beforeFinish || warn.finish;

/** ! 에 붙는 짧은 이름(화면 읽기 · 툴팁). */
export function warnLabel(warn: DayWarn) {
  const out: string[] = [];
  if (warn.hard) out.push("힘든 훈련 둘");
  if (warn.beforeFinish) out.push("완주 전날은 쉬기");
  if (warn.finish) out.push("전날 쉬기");
  return out.join(" · ");
}

/** 프로그램 블록은 같은 주(일 ~ 토) 안에서만 옮겨요. */
export const programMoveOk = (block: Pick<Block, "program">, fromDate: string, toDate: string) => !block.program || weekSunday(fromDate) === weekSunday(toDate);
