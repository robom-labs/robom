// 내 플랜 판 고치기(순수): 끌어 놓기 한 일(lib/drag Change) → 블록 줄 저장 고치기(lib/blocks/store).
// 저장 함수가 되돌리기(바로 전 한 번)를 남겨요. 여기서 더하는 일(저절로 넣어 주기 · 오늘 N분 · 블록 안 고치기)도 한 번에 되돌려져요.
import * as store from "../blocks/store";
import { acceptSuggested, copyBlock, findBlock, insertBlock, moveBlock, removeBlock, type Days, type Edit, type EditKind } from "../blocks/store";
import type { Block, BlockLine } from "../blocks/types";
import type { Change } from "../drag/model";
import { fitLine, suggestAround } from "../fit/line";
import { fillMoves, withSets, type MoveOf } from "./drawer";
import { targetOf } from "./keys";

/** 저절로 넣어 주기(⑱-16): 늘 넣기 · 묻기(흐린 제안) · 안 넣기. */
export type AutoMode = "always" | "ask" | "never";
export const AUTO_MODES: readonly { id: AutoMode; label: string }[] = [
  { id: "always", label: "늘 넣기" },
  { id: "ask", label: "묻기" },
  { id: "never", label: "안 넣기" },
];

/** 서랍 "내 루틴" 카드의 끄는 곳 이름. */
export const MINE_SOURCE = "mine:";

const fail = (reason: Extract<Edit, { ok: false }>["reason"]): Edit => ({ ok: false, reason });

/** 줄들을 바꾼 새 Days + 되돌리기(바로 전 줄). 저장의 commit 과 같은 모양이고, 빈 줄은 지운 표시를 남겨요. */
export function withLines(days: Days, lines: BlockLine[], now: number, what: EditKind = "reorder", undo = true): Days {
  const kept = lines.filter((line) => line.blocks.length > 0);
  const dropped = lines.filter((line) => line.blocks.length === 0).map((line) => ({ id: line.id, at: now }));
  return { ...days, lines: kept, gone: [...days.gone, ...dropped].slice(-300), undo: undo ? { lines: days.lines, gone: days.gone, at: now, what } : days.undo };
}

const putLine = (days: Days, line: BlockLine, now: number, what: EditKind = "reorder") =>
  withLines(days, days.lines.map((item) => (item.id === line.id ? line : item)), now, what);

/** 달리기 · 걷기 앞뒤 준비 · 마무리(⑱-16): 바로 앞이 준비 · 바로 뒤가 마무리가 아닐 때만. ask = 흐린 제안. */
export function aroundBlock(line: BlockLine, blockId: string, auto: AutoMode, moveOf?: MoveOf): BlockLine {
  if (auto === "never") return line;
  const index = line.blocks.findIndex((block) => block.id === blockId);
  if (index < 0) return line;
  const around = suggestAround(line.blocks[index], { auto: auto === "always" });
  if (!around) return line;
  const ids = new Set(line.blocks.map((block) => block.id));
  const fill = (block: Block) => (moveOf && !block.suggested ? fillMoves(block, moveOf) : block);
  const blocks = [...line.blocks];
  if (line.blocks[index + 1]?.kind !== "cooldown" && !ids.has(around.after.id)) blocks.splice(index + 1, 0, fill(around.after));
  if (line.blocks[index - 1]?.kind !== "warmup" && !ids.has(around.before.id)) blocks.splice(index, 0, fill(around.before));
  return blocks.length === line.blocks.length ? line : { ...line, blocks };
}

/** 넣기(서랍 → 칸 · 폰 미리보기 · ＋): 넣고 나서 저절로 넣어 주기까지 한 번의 되돌리기로. */
export function addBlock(days: Days, block: Omit<Block, "id"> & { id?: string }, key: string, index: number | undefined, now: number, auto: AutoMode, moveOf?: MoveOf): Edit {
  const target = targetOf(days, key, index);
  if (!target) return fail("no-line");
  const before = new Set(days.lines.flatMap((line) => line.blocks.map((item) => item.id)));
  const done = insertBlock(days, block, target, now);
  if (!done.ok) return done;
  const made = done.days.lines.flatMap((line) => line.blocks).find((item) => !before.has(item.id));
  if (!made || auto === "never") return done;
  const found = findBlock(done.days, made.id);
  if (!found) return done;
  const next = aroundBlock(found.line, made.id, auto, moveOf);
  if (next === found.line) return done;
  return { ok: true, days: { ...done.days, lines: done.days.lines.map((line) => (line.id === next.id ? { ...next, updatedAt: now } : line)) } };
}

/** 끌어 놓기 판이 알려 준 한 일 → 저장 고치기. 되돌리기는 저장의 undoDays 로 해요. */
export function applyDrag(days: Days, change: Change<Block>, now: number, opts: { auto?: AutoMode; moveOf?: MoveOf } = {}): Edit {
  switch (change.kind) {
    case "remove":
      return removeBlock(days, change.item.id, now);
    case "move": {
      const target = targetOf(days, change.to.list, change.to.index);
      return target ? moveBlock(days, change.item.id, target, now) : fail("no-line");
    }
    case "copy": {
      const target = targetOf(days, change.to.list, change.to.index);
      return target ? copyBlock(days, change.source.id, target, now) : fail("no-line");
    }
    case "add": {
      if (change.source.startsWith(MINE_SOURCE)) return insertSaved(days, change.source.slice(MINE_SOURCE.length), change.to.list, change.to.index, now);
      return addBlock(days, change.item, change.to.list, change.to.index, now, opts.auto ?? "never", opts.moveOf);
    }
  }
}

/** 서랍 "내 루틴"(내 하루 저장)을 그 줄에 한 번에. */
export function insertSaved(days: Days, savedId: string, key: string, index: number | undefined, now: number): Edit {
  const target = targetOf(days, key, index);
  return target ? store.useSaved(days, savedId, target, now) : fail("no-line");
}

/** 흐린 제안 한 번 눌러 넣기(동작이 비었으면 같은 루틴 동작으로 채움). */
export function acceptBlock(days: Days, blockId: string, now: number, moveOf?: MoveOf): Edit {
  const done = acceptSuggested(days, blockId, now);
  if (!done.ok || !moveOf) return done;
  return { ok: true, days: { ...done.days, lines: done.days.lines.map((line) => ({ ...line, blocks: line.blocks.map((block) => (block.id === blockId ? fillMoves(block, moveOf) : block)) })) } };
}

/** [오늘 N분](⑱-16): 그 줄 전체를 비율대로(fitLine — 준비 · 마무리 3분 지킴, 완주 거리 그대로). */
export function fitDay(days: Days, lineId: string, min: number, now: number): Edit {
  const line = days.lines.find((item) => item.id === lineId);
  if (!line) return fail("no-line");
  const next = fitLine(line, min, { now });
  if (next === line) return fail("same");
  return { ok: true, days: putLine(days, next, now) };
}

/** 블록 하나의 분 바꾸기(블록 안 고치기). 달리기 · 걷기는 fitToTime 으로 다시, 동작 블록은 횟수 · 초를 같은 비율로. */
export function setBlockMin(days: Days, blockId: string, min: number, now: number): Edit {
  const found = findBlock(days, blockId);
  if (!found) return fail("no-block");
  const fitted = fitLine({ ...found.line, blocks: [{ ...found.block, suggested: false }] }, min, { now }).blocks[0];
  const block = { ...fitted, ...(found.block.suggested ? { suggested: true } : {}) };
  if (block.min === found.block.min && JSON.stringify(block) === JSON.stringify(found.block)) return fail("same");
  return { ok: true, days: putLine(days, { ...found.line, blocks: found.line.blocks.map((item) => (item.id === blockId ? block : item)), updatedAt: now }, now) };
}

/** 동작 블록 세트 ± 1. */
export function setBlockSets(days: Days, blockId: string, delta: number, now: number, sides?: (id: string) => boolean): Edit {
  const found = findBlock(days, blockId);
  if (!found || !found.block.moves?.length) return fail("no-block");
  const block = withSets(found.block, delta, sides);
  if (JSON.stringify(block.moves) === JSON.stringify(found.block.moves)) return fail("same");
  return { ok: true, days: putLine(days, { ...found.line, blocks: found.line.blocks.map((item) => (item.id === blockId ? block : item)), updatedAt: now }, now) };
}

/** 블록 안 동작 순서(또 끌기). moveIds = 새 순서. */
export function setMoveOrder(days: Days, blockId: string, moveIds: readonly string[], now: number): Edit {
  const found = findBlock(days, blockId);
  const moves = found?.block.moves;
  if (!found || !moves?.length) return fail("no-block");
  const next = moveIds.map((id) => moves.find((ref) => ref.moveId === id)).filter((ref): ref is NonNullable<typeof ref> => !!ref);
  if (next.length !== moves.length) return fail("no-block");
  if (next.every((ref, at) => ref === moves[at])) return fail("same");
  return { ok: true, days: putLine(days, { ...found.line, blocks: found.line.blocks.map((item) => (item.id === blockId ? { ...item, moves: next } : item)), updatedAt: now }, now) };
}

/** 그만두기: 그 플랜에서 온 블록을 모두 빼요(되돌리기 없음 — 플랜도 같이 지워져요). */
export function dropProgram(days: Days, planId: string, now: number): Days {
  // 플랜 블록 + 그 옆에 붙은 흐린 제안(id 가 "pg-플랜-날짜-wu/cd").
  const mine = (block: Block) => block.program?.id === planId || (!!block.suggested && block.id.startsWith(`pg-${planId}-`));
  if (!days.lines.some((line) => line.blocks.some(mine))) return days;
  const lines = days.lines.map((line) => (line.blocks.some(mine) ? { ...line, blocks: line.blocks.filter((block) => !mine(block)), updatedAt: now } : line));
  return withLines({ ...days, undo: null }, lines, now, "remove", false);
}
