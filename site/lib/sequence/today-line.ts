// 오늘 할 것 한 줄의 id = "today-<날짜>". 저장된 블록 줄이 아니라 그때그때 만든 줄이에요(lib/train-week/today composeToday).
import type { BlockLine } from "../blocks/types";
import type { SeqState } from "./machine";

const HEAD = "today-";
/** "today-2026-12-20" → "2026-12-20". 다른 줄 id 면 null. */
export const todayLineDate = (id: string): string | null => (/^today-\d{4}-\d{2}-\d{2}$/.test(id) ? id.slice(HEAD.length) : null);

const isMoving = (kind: string) => kind === "run" || kind === "walk";
const keyOf = (block: { id: string; kind: string; title: string; min: number }) => `${block.id}|${block.title}|${isMoving(block.kind) ? block.min : ""}`;
/**
 * 멈춘 진행이 지금 만든 줄과 같은 훈련인가. 오늘 줄은 하루 내내 id 가 같아서, 멈춘 뒤 훈련을 바꿨으면 옛것을 이어 열지 않게 내용까지 봐요.
 * 순서는 안 봐요(진행하다 남은 블록 순서를 바꿀 수 있음). 동작 블록의 분은 시작할 때 다시 재서 빼요.
 */
export function sameLine(state: Pick<SeqState, "blocks">, line: Pick<BlockLine, "blocks">) {
  const now = line.blocks.filter((block) => !block.suggested).map(keyOf).sort();
  const kept = state.blocks.map(keyOf).sort();
  return now.length === kept.length && now.every((key, index) => key === kept[index]);
}

/** 오늘 줄에서 끝까지 한 블록 id(건너뛴 것 · 중간에 그만둔 것은 빼요). 다른 줄이면 빈 목록. */
export const finishedToday = (state: Pick<SeqState, "lineId" | "runs">) =>
  todayLineDate(state.lineId) ? state.runs.filter((run) => run.state === "done" && !run.partial).map((run) => run.id) : [];
