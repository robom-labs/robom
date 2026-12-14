// "이 훈련 했어요?"(⑱-7): 워치 · 파일로 불러온 기록이 그날 플랜 블록과 비슷하면 한 번 물어요.
// 비슷함 = 날짜 같음 · 종류 같음(달리기 · 걷기 · 근력) · 시간이 계획 분의 ±30% 안. 가장 가까운 블록 하나.
import type { Block, BlockLine } from "../blocks/types";
import { recordKindOf } from "./manual";
import { kindOf, originOf, patchRun, type DeviceRun } from "./quick";

export const MATCH_TIME_GAP = 0.3;

export type MatchCandidate = { lineId: string; block: Block; /** 계획 분 대비 차이(0.1 = 10%) */ gap: number };

/**
 * 물을 후보 하나 또는 null. 손으로 적은 기록 · 이미 블록에 이은 기록 · 이미 물은 기록은 묻지 않아요.
 * doneBlockIds = 이미 기록이 이어진 블록(다른 기록의 blockId).
 */
export function matchCandidate(run: DeviceRun, lines: readonly BlockLine[], doneBlockIds: ReadonlySet<string> = new Set()): MatchCandidate | null {
  const origin = originOf(run);
  // 블록 줄 하루(blockResults)는 이미 블록마다 이어져 있어 묻지 않아요.
  if (origin === "manual" || run.blockId || run.blockResults?.length || run.matchAsked || run.sec <= 0) return null;
  const kind = kindOf(run);
  let best: MatchCandidate | null = null;
  for (const line of lines) {
    if (line.date !== run.date) continue;
    for (const block of line.blocks) {
      if (block.suggested || block.min <= 0 || doneBlockIds.has(block.id) || recordKindOf(block) !== kind) continue;
      const plan = block.min * 60;
      const gap = Math.abs(run.sec - plan) / plan;
      if (gap > MATCH_TIME_GAP + 1e-9) continue;
      if (!best || gap < best.gap) best = { lineId: line.id, block, gap };
    }
  }
  return best;
}

/** 기록 하나가 이은 블록 id: 한 블록 기록(blockId) + 앱 블록 줄 하루의 done 블록(쉬기 · 건너뛴 블록은 빼요). */
export const linkedBlocks = (run: Pick<DeviceRun, "blockId" | "blockResults">): string[] => [
  ...(run.blockId ? [run.blockId] : []),
  ...(run.blockResults ?? []).filter((block) => block.done && block.kind !== "rest").map((block) => block.id),
];

/** 기록들에서 이미 이어진 블록 id. */
export const doneBlocks = (runs: readonly DeviceRun[]) => new Set(runs.flatMap(linkedBlocks));

type Store = Pick<Storage, "getItem" | "setItem">;

/** 대답: [네] = 블록에 잇기, [아니요] = 다시 묻지 않기만. */
export function answerMatch(runId: string, blockId: string | null, store?: Store | null) {
  return !!patchRun(runId, blockId ? { blockId, matchAsked: true } : { matchAsked: true }, store);
}
