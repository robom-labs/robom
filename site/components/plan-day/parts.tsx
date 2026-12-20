"use client";
// 내 플랜 판 작은 부품: 블록 그림(트랙 · 동작 그림) · 짧은 이름 · 날짜 글자 · 주간 칸 칩.
import type { KeyboardEvent } from "react";
import { useCallback } from "react";
import { TrackArt } from "@/components/train/TrackArt";
import { useDragBoard, type DragRowApi } from "@/components/drag";
import { BLOCK_COLOR, BLOCK_NAME, RUN_KIND_NAME, WALK_KIND_NAME, type Block, type BlockKind, type RunKind, type WalkKind } from "@/lib/blocks/types";
import { fitLabel } from "@/lib/fit/fit";
import { SUNDAY_FIRST, sundayIndex } from "@/lib/dates";

/** 주간 칸 칩에 들어가는 짧은 이름(80px 칸에서 한 줄). */
const RUN_SHORT: Record<RunKind, string> = { easy: "이지런", tempo: "지속주", interval: "인터벌", lsd: "LSD", recovery: "회복런", race: "대회", walkrun: "걷기·달리기", walkrunLong: "길게 걷기·달리기" };
const WALK_SHORT: Record<WalkKind, string> = { easy: "걷기", brisk: "빠른 걷기", interval: "인터벌", hill: "오르막", long: "긴 걷기", loosen: "풀기" };
const KIND_SHORT: Record<BlockKind, string> = { warmup: "준비", run: "달리기", walk: "걷기", drill: "드릴", strength: "근력", cooldown: "마무리", rest: "쉬기" };

export function shortName(block: Block) {
  const workout = block.workout;
  if (workout?.goalKm != null) return `${workout.goalKm}K 완주`;
  if (workout) return workout.mode === "walk" ? WALK_SHORT[workout.kind as WalkKind] ?? "걷기" : RUN_SHORT[workout.kind as RunKind] ?? "달리기";
  return KIND_SHORT[block.kind];
}

/** 블록 한 줄 이름(카드 제목): 훈련 이름 또는 루틴 이름. */
export function fullName(block: Block) {
  const workout = block.workout;
  if (workout?.goalKm != null) return `${workout.goalKm}K 완주`;
  if (workout) return workout.mode === "walk" ? WALK_KIND_NAME[workout.kind as WalkKind] ?? block.title : RUN_KIND_NAME[workout.kind as RunKind] ?? block.title;
  return block.title || BLOCK_NAME[block.kind];
}

/** 카드 아래 작은 글: 본운동 한 줄 · 동작 수. */
export function blockSub(block: Block) {
  if (block.workout) return block.workout.goalKm != null ? `${block.workout.goalKm}km` : fitLabel(block.workout);
  if (block.moves?.length) return `${BLOCK_NAME[block.kind]} · 동작 ${block.moves.length}`;
  return BLOCK_NAME[block.kind];
}

export const kindColor = (kind: BlockKind) => BLOCK_COLOR[kind];

const svg = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false };
const PATHS: Record<BlockKind, string> = {
  warmup: "M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-7.5z",
  run: "M13 4a1.5 1.5 0 1 0 0-.01M9 20l3-6 3 2v5M7 12l3-4h4l2 3 3 1",
  walk: "M12 4a1.5 1.5 0 1 0 0-.01M10 21l2-7 2 2v5M9 12l2-4h2l1 4 2 1",
  drill: "M4 18h3v-5H4zM10.5 18h3V9h-3zM17 18h3V5h-3z",
  strength: "M3 12h2M19 12h2M5 8v8M19 8v8M7 10v4M17 10v4M7 12h10",
  cooldown: "M4 12h16M7 8l-3 4 3 4M17 8l3 4-3 4",
  rest: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
};
export function KindIcon({ kind, size = 20 }: { kind: BlockKind; size?: number }) {
  return <svg {...svg} width={size} height={size}><path d={PATHS[kind]} /></svg>;
}

/** 블록 그림: 달리기 · 걷기는 트랙(구간에서 그림), 그 밖엔 종류 그림. */
export function BlockArt({ block, w = 56 }: { block: Block; w?: number }) {
  const steps = block.workout?.steps;
  return (
    <span className="pd-art" data-blk={kindColor(block.kind)} aria-hidden="true">
      {steps?.length ? <TrackArt steps={steps} mode="mini" w={w} still noPins mid="" label="" /> : <KindIcon kind={block.kind} size={w >= 56 ? 22 : 18} />}
    </span>
  );
}

/** "수 12/9". */
export function dayLabel(date: string) {
  return `${SUNDAY_FIRST[sundayIndex(date)]} ${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
}

/**
 * 주간 칸 칩(⑱-3): 칩 크기 트랙 + 종류 색 + 분. 칩 전체가 손잡이(PC 잡고 끌기 · 키보드 스페이스) — 80px 칸에 ≡ · ⋯ 자리가 없어서예요.
 * 누르면(끌지 않고) 그날을 골라 아래 블록 줄에서 펼쳐요. ⋯ · × 는 블록 줄 · 폰 미리보기에.
 */
export function ChipHandle({ block, row, onOpen }: { block: Block; row: DragRowApi; onOpen: () => void }) {
  const { registerHandle, handleKey, handleBlur, helpId } = useDragBoard();
  const { inst, id } = row;
  const ref = useCallback((el: HTMLButtonElement | null) => {
    registerHandle(inst, id, el);
    return () => registerHandle(inst, id, null);
  }, [registerHandle, inst, id]);
  return (
    <button
      ref={ref}
      type="button"
      className="pd-chip"
      data-blk={kindColor(block.kind)}
      data-drag-handle=""
      data-suggested={block.suggested ? "" : undefined}
      aria-label={`${fullName(block)} ${block.min}분${block.suggested ? " 제안" : ""} 옮기기`}
      aria-describedby={helpId}
      aria-pressed={row.lifted}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => handleKey(e, inst, id, row.axis)}
      onBlur={() => handleBlur(id)}
      onClick={onOpen}
    >
      <BlockArt block={block} />
      <span className="pd-chip-t"><b className="num">{block.min}</b><small>분</small></span>
      <span className="pd-chip-n">{shortName(block)}</span>
    </button>
  );
}
