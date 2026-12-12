// 따라 하기 중 동작 바꾸기(§64-3 라 · 64-1 나 "남은 동작만"): [다른 동작으로] · [쉬운 걸로].
// 지금 동작의 남은 세트만 새 동작(또는 절반 값)으로 바꿔요. 끝낸 세트 · 뒤 동작 · 블록 줄 · 저장된 루틴은 그대로.
// 고르는 규칙은 lib/kit(lib/blocks/kit.ts moveChoices) — 여기는 진행 상태에 끼워 넣기만 해요. 순수 함수(시계는 넣어 주는 now).
import { movePhases, type BuildOptions, type SeqPhase } from "./build";
import { step, type SeqCue, type SeqState, type StepResult } from "./machine";

/** 바꾼 차례: was = 절반으로 줄이기 전 값(화면이 지운 숫자로 보여 줌). */
export type SwapPhase = SeqPhase & { was?: number };

export type MoveChange = {
  moveId: string;
  /** 새 값: 횟수 또는 초(둘 중 하나) */
  reps?: number;
  sec?: number;
  /** [쉬운 걸로] 절반일 때 줄이기 전 값 */
  was?: number;
};

/** 지금 하는 동작(하기 차례만 · 쉬기 차례면 null) — 화면이 버튼을 보일지 정할 때. */
export function currentMove(state: SeqState): { moveId: string; group: number; reps?: number; sec: number; others: string[] } | null {
  if (state.status !== "block") return null;
  const block = state.blocks[state.at];
  const phase = block?.phases[state.phase];
  if (!phase || phase.type !== "work" || !phase.moveId) return null;
  const others = [...new Set(block.phases.map((item) => item.moveId).filter((id): id is string => !!id && id !== phase.moveId))];
  return { moveId: phase.moveId, group: phase.group, ...(phase.count ? { reps: phase.count } : {}), sec: phase.sec, others };
}

/**
 * 지금 동작의 남은 세트를 바꿔요. 지금 세트 처음(양쪽 동작이면 왼쪽)부터 새로 시작하고, 앞 세트 · 다른 동작은 그대로.
 * 블록이 가는 중이 아니면 바꾸지 않아요(같은 상태 · cue 없음).
 */
export function replaceMove(state: SeqState, change: MoveChange, now: number, moveOf?: BuildOptions["moveOf"]): StepResult {
  const ticked = step(state, { type: "tick", now });
  const s = ticked.state;
  if (s.status !== "block") return ticked;
  const block = s.blocks[s.at];
  const phases = block.phases;
  const current = phases[s.phase];
  if (!current || current.type !== "work" || !current.moveId) return ticked;
  if (!(change.reps ?? change.sec)) return ticked;
  const group = current.group;
  const before = phases[s.phase - 1];
  const start = current.side === "right" && before?.side === "left" && before.group === group && before.rep === current.rep ? s.phase - 1 : s.phase;
  let end = s.phase;
  while (end < phases.length && phases[end].group === group) end += 1;
  const rest = phases.find((item) => item.type === "rest" && item.group === group);
  const left = Math.max(1, current.reps - current.rep + 1);
  const ref = { moveId: change.moveId, ...(change.reps ? { reps: change.reps } : { sec: change.sec }), sets: left, restSec: rest?.sec ?? 0 };
  const fresh: SwapPhase[] = movePhases([ref], moveOf).map((item) => ({ ...item, group, rep: item.rep + current.rep - 1, reps: current.reps, ...(change.was ? { was: change.was } : {}) }));
  // 뒤에 다른 동작이 있으면 원래처럼 마지막 세트 뒤에도 쉬기.
  if (end < phases.length && phases[end - 1]?.type === "rest" && fresh[fresh.length - 1]?.type !== "rest" && rest) fresh.push({ ...rest, rep: current.reps, reps: current.reps, moveId: change.moveId });
  const nextPhases = [...phases.slice(0, start), ...fresh, ...phases.slice(end)];
  const next: SeqState = {
    ...s,
    blocks: s.blocks.map((item, index) => (index === s.at ? { ...item, phases: nextPhases } : item)),
    phase: start,
    phaseSec: 0,
    mark: now,
    updatedAt: now,
  };
  const cues: SeqCue[] = [...ticked.cues, { type: "phase", index: start, phase: nextPhases[start] }];
  return { state: next, cues };
}
