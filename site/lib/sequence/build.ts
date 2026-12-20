// 블록 줄 → 차례대로 진행할 블록 · 차례(⑱-16). 달리기 · 걷기는 train-timer 의 구간, 동작 블록은 동작 · 세트 · 쉬는 초.
import { repWorkSec } from "../../data/moves/tempo";
import { WALK_PACE } from "../plan-engine/paces";
import type { PaceOf, StepKind } from "../plan-engine/steps";
import { runPhases, type Phase } from "../train-timer";
import type { Block, BlockKind, BlockLine, MoveRef, RunKind } from "../blocks/types";

/** 차례 하나: train-timer 의 Phase + 양쪽 동작의 쪽 · 동작 id · [한 번 더]로 더한 것 · 거리로 정한 구간의 거리 글("400m") · 맞출 페이스 글("5:50~6:40/km"). */
export type SeqPhase = Phase & { side?: "left" | "right"; moveId?: string; extra?: boolean; goal?: string; pace?: string };

/** train = 훈련 종류(이지런 · 지속주 …): 훈련 화면과 같은 색을 고를 때 봐요. */
export type SeqBlock = { id: string; kind: BlockKind; title: string; min: number; phases: SeqPhase[]; train?: RunKind };

/** 동작 사전에서: 이름 · 양쪽 여부 · 1회 시간(초, 없으면 기본 3초 — data/moves/tempo). */
export type MoveInfo = { name: string; sides?: boolean; repSec?: number };
export type BuildOptions = {
  /** 구간 종류 → 초/km(m 로 적힌 구간 · 거리 짐작). 없으면 달리기 390 · 걷기 WALK_PACE. */
  paceOf?: PaceOf;
  /** 동작 사전에서 이름 · 양쪽 여부. 없으면 id 를 이름으로. */
  moveOf?: (moveId: string) => MoveInfo | undefined;
  /** 달리기 구간 종류 → 화면 · 소리에 쓸 이름. 없으면 plan-engine STEP_NAME. */
  nameOf?: (kind: StepKind) => string;
  /** 거리로 정한 구간의 거리 글(km · 마일 설정). 없으면 "400m". */
  goalOf?: (m: number) => string;
  /** 구간 종류 → 맞출 페이스 글. 기록이 없으면 빈 글(화면에 안 보여요). */
  paceTextOf?: (kind: StepKind) => string;
};

const whole = (sec: number) => Math.max(1, Math.round(sec));
const DEFAULT_RUN_PACE = 390;

/** 동작 줄 → 차례. 세트마다 하기(양쪽이면 왼 · 오른) → 쉬기, 맨 마지막 쉬기는 없어요(gymPhases 와 같은 규칙). */
export function movePhases(moves: readonly MoveRef[], moveOf?: BuildOptions["moveOf"]): SeqPhase[] {
  const out: SeqPhase[] = [];
  moves.forEach((ref, group) => {
    const info = moveOf?.(ref.moveId);
    const name = info?.name ?? ref.moveId;
    const sec = whole(ref.sec ?? repWorkSec(ref.reps ?? 0, info?.repSec));
    const sets = Math.max(1, Math.round(ref.sets));
    for (let set = 1; set <= sets; set += 1) {
      const work = { type: "work" as const, name, sec, group, rep: set, reps: sets, moveId: ref.moveId, ...(ref.reps ? { count: ref.reps } : {}) };
      if (info?.sides) out.push({ ...work, side: "left" }, { ...work, side: "right" });
      else out.push(work);
      if (ref.restSec > 0) out.push({ type: "rest", name: "쉬기", sec: whole(ref.restSec), group, rep: set, reps: sets, moveId: ref.moveId });
    }
  });
  if (out.length && out[out.length - 1].type === "rest") out.pop();
  return out;
}

export function blockPhases(block: Block, options: BuildOptions = {}): SeqPhase[] {
  const workout = block.workout;
  if ((block.kind === "run" || block.kind === "walk") && workout && workout.steps.length > 0) {
    const fallback: PaceOf = (kind) => (workout.mode === "walk" || kind === "walk" ? WALK_PACE : DEFAULT_RUN_PACE);
    const phases = runPhases(workout.steps, options.paceOf ?? fallback);
    const { nameOf, goalOf = (m: number) => `${m}m`, paceTextOf } = options;
    if (phases.length) return phases.map((phase) => {
      const step = workout.steps[phase.group];
      const m = phase.type === "rest" ? step?.rest?.m : step?.m;
      const pace = phase.kind ? paceTextOf?.(phase.kind) : "";
      return { ...phase, ...(nameOf && phase.kind ? { name: nameOf(phase.kind) } : {}), ...(m != null ? { goal: goalOf(m) } : {}), ...(pace ? { pace } : {}) };
    });
  }
  if (block.moves && block.moves.length > 0) {
    const phases = movePhases(block.moves, options.moveOf);
    if (phases.length) return phases;
  }
  return [{ type: block.kind === "rest" ? "rest" : "work", name: block.title, sec: whole(block.min * 60), group: 0, rep: 1, reps: 1 }];
}

/** 줄 → 진행할 블록(흐린 제안 블록은 빼요). */
export function buildBlocks(line: Pick<BlockLine, "blocks">, options: BuildOptions = {}): SeqBlock[] {
  return line.blocks.filter((block) => !block.suggested).map((block) => ({ id: block.id, kind: block.kind, title: block.title, min: block.min, phases: blockPhases(block, options), ...(block.workout ? { train: block.workout.kind as RunKind } : {}) }));
}
