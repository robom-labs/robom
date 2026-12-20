// 오늘 할 것 한 줄의 id = "today-<날짜>". 저장된 블록 줄이 아니라 그때그때 만든 줄이에요(lib/train-week/today composeToday).
import type { BlockLine } from "../blocks/types";
import type { SeqState } from "./machine";

const HEAD = "today-";
/** "today-2026-12-20" → "2026-12-20". 다른 줄 id 면 null. */
export const todayLineDate = (id: string): string | null => (/^today-\d{4}-\d{2}-\d{2}$/.test(id) ? id.slice(HEAD.length) : null);

/** 줄에 든 훈련 하나하나(블록 id · 이름 · 분). 순서는 안 봐요(진행하다 남은 블록 순서를 바꿀 수 있음). */
export const lineKey = (line: Pick<BlockLine, "blocks">) =>
  line.blocks.filter((block) => !block.suggested).map((block) => `${block.id}|${block.title}|${block.min}`).sort().join("\n");
/**
 * 멈춘 진행이 지금 만든 줄과 같은 훈련인가. 오늘 줄은 하루 내내 id 가 같아서, 멈춘 뒤 훈련이나 분이 바뀌었으면 옛것을 이어 열지 않아요.
 * 동작 블록의 분은 시작할 때 다시 재서 달라지므로, 진행에 적어 둔 시작할 때 줄(source)과 비교해요.
 */
export const sameLine = (state: Pick<SeqState, "source">, line: Pick<BlockLine, "blocks">) => state.source === lineKey(line);

/** 오늘 줄에서 끝까지 한 블록 id(건너뛴 것 · 중간에 그만둔 것은 빼요). 다른 줄이면 빈 목록. */
export const finishedToday = (state: Pick<SeqState, "lineId" | "runs">) =>
  todayLineDate(state.lineId) ? state.runs.filter((run) => run.state === "done" && !run.partial).map((run) => run.id) : [];

/** 화면에 적는 분은 원래 줄 그대로(동작을 채우며 다시 잰 분 말고) — 폰 카드의 전체 분(todayView.totalMin)과 시작 화면이 같은 수가 되게. */
export const keepMinutes = (made: BlockLine, line: BlockLine): BlockLine => {
  const min = new Map(line.blocks.map((block) => [block.id, block.min]));
  return { ...made, blocks: made.blocks.map((block) => ({ ...block, min: min.get(block.id) ?? block.min })) };
};
