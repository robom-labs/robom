"use client";
// 고른 날 블록 줄(⑱-16): 큰 카드 · 카드 사이 "→" · ≡ 끌기(폰은 길게 눌러) · ⋯ 메뉴 · ×(PC) · 누르면 펼쳐 시간 · 세트 · 동작 순서(또 끌기).
// 줄 맨 아래 전체 시간 + [오늘 N분](fitLine). 흐린 제안 블록은 한 번 눌러 넣어요.
import { useState, type PointerEvent } from "react";
import { DragBoard, DragHandle, DragList, DragMenu, DragRemove, type ChangeInfo, type DragRowApi } from "@/components/drag";
import type { Days } from "@/lib/blocks/store";
import { dayLines } from "@/lib/blocks/store";
import type { Block, BlockLine, MoveRef } from "@/lib/blocks/types";
import { BLOCK_MIN } from "@/lib/fit/line";
import { dayLists, dayMinutes, dayWarn, warnLabel, warnOn } from "@/lib/plan-day";
import { moveById, doseLabel } from "@/data/moves";
import { BlockArt, blockSub, dayLabel, fullName, kindColor } from "./parts";
import { SLOT_NAME, Warn } from "./WeekBoard";

export type LineActions = {
  open: string | null;
  setOpen: (id: string | null) => void;
  accept: (blockId: string) => void;
  setMin: (blockId: string, min: number) => void;
  setSets: (blockId: string, delta: number) => void;
  setOrder: (blockId: string, moveIds: string[]) => void;
  fit: (lineId: string, min: number) => void;
  save: (lineId: string, name: string) => void;
};

const FIT_CHOICES = [20, 30, 45, 60] as const;

export function DayLine({ days, date, today, actions, idBase }: { days: Days; date: string; today: string; actions: LineActions; idBase: string }) {
  const lists = dayLists(days, date);
  const lines = dayLines(days, date);
  const total = dayMinutes(lines);
  const warn = dayWarn(days, date);
  const real = lists.filter((item) => !item.extra);
  const extra = lists.find((item) => item.extra);
  return (
    <section className="pd-line" aria-labelledby={`${idBase}-h`}>
      <header className="pd-line-h">
        <h2 id={`${idBase}-h`}>{date === today ? "오늘" : dayLabel(date)}{date === today ? <small> {dayLabel(date)}</small> : null}</h2>
        <span className="pd-line-total"><b className="num">{total}</b>분{warnOn(warn) ? <Warn label={warnLabel(warn)} /> : null}</span>
      </header>
      {real.map((item, at) => (
        <div key={item.key} className="pd-line-part">
          {real.length > 1 && item.slot ? <span className={`pd-slot${at > 0 ? " pd-slot--split" : ""}`}>{SLOT_NAME[item.slot]}</span> : null}
          <DragList<Block>
            id={item.key}
            label={`${dayLabel(date)}${item.slot ? ` ${SLOT_NAME[item.slot]}` : ""} 블록 줄`}
            className="pd-rows"
            rowClassName="pd-row-li"
            itemLabel={(block) => fullName(block)}
            empty={<span className="pd-rows-empty">비어 있어요</span>}
            renderItem={(block, row) => <BlockRow block={block} row={row} actions={actions} last={row.index === row.total - 1} />}
          />
          {item.line ? <LineFoot line={item.line} actions={actions} /> : null}
        </div>
      ))}
      {extra && lines.length === 1 ? (
        <div className="pd-line-part pd-line-extra">
          <span className="pd-slot pd-slot--split">{extra.slot ? SLOT_NAME[extra.slot] : ""}</span>
          <DragList<Block> id={extra.key} label={`${dayLabel(date)} ${extra.slot ? SLOT_NAME[extra.slot] : ""} 줄`} className="pd-rows pd-rows--extra" empty={<span className="pd-rows-empty">{extra.slot === "am" ? "아침" : "저녁"} 줄</span>} renderItem={() => null} />
        </div>
      ) : null}
    </section>
  );
}

function LineFoot({ line, actions }: { line: BlockLine; actions: LineActions }) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const has = line.blocks.some((block) => !block.suggested);
  if (!has) return null;
  return (
    <div className="pd-foot">
      <div className="pd-fit" role="group" aria-label="오늘 쓸 시간에 맞추기">
        <span className="pd-fit-l">오늘</span>
        {FIT_CHOICES.map((min) => (
          <button key={min} type="button" className="pd-time" onClick={() => actions.fit(line.id, min)}><span className="num">{min}</span>분</button>
        ))}
      </div>
      {naming ? (
        <form className="pd-save" onSubmit={(e) => { e.preventDefault(); actions.save(line.id, name); setNaming(false); setName(""); }}>
          <label className="sr-only" htmlFor={`save-${line.id}`}>하루 이름</label>
          <input id={`save-${line.id}`} className="pd-input" value={name} maxLength={40} placeholder="이름" autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="pd-btn">저장</button>
          <button type="button" className="pd-btn pd-btn--ghost" onClick={() => setNaming(false)}>그만</button>
        </form>
      ) : (
        <button type="button" className="pd-btn" onClick={() => setNaming(true)}>내 하루 저장</button>
      )}
    </div>
  );
}

function BlockRow({ block, row, actions, last }: { block: Block; row: DragRowApi; actions: LineActions; last: boolean }) {
  const open = actions.open === block.id;
  return (
    <>
      <div className="pd-row" data-blk={kindColor(block.kind)} data-suggested={block.suggested ? "" : undefined} data-open={open ? "" : undefined}>
        <DragHandle row={row} />
        <button type="button" className="pd-row-main" aria-expanded={open} onClick={() => actions.setOpen(open ? null : block.id)}>
          <BlockArt block={block} />
          <span className="pd-row-t">
            <b>{fullName(block)}</b>
            <small>{blockSub(block)}</small>
          </span>
          <span className="pd-row-min"><b className="num">{block.min}</b>분</span>
        </button>
        <span className="pd-row-acts">
          {block.suggested ? (
            <button type="button" className="pd-btn pd-btn--sm" onClick={() => actions.accept(block.id)}>넣기</button>
          ) : null}
          <DragMenu row={row} />
          <DragRemove row={row} />
        </span>
      </div>
      {open ? <BlockEdit block={block} actions={actions} /> : null}
      {!last ? <span className="pd-then" aria-hidden="true">→</span> : null}
    </>
  );
}

type MoveItem = MoveRef & { id: string };

function BlockEdit({ block, actions }: { block: Block; actions: LineActions }) {
  const lo = BLOCK_MIN[block.kind];
  const step = block.kind === "run" || block.kind === "walk" ? 5 : 1;
  const stop = (e: PointerEvent) => e.stopPropagation(); // 안쪽 동작 끌기가 바깥 블록 끌기를 깨우지 않게
  const moves: MoveItem[] = (block.moves ?? []).map((ref) => ({ ...ref, id: ref.moveId }));
  const onMoves = (next: Readonly<Record<string, readonly MoveItem[]>>, info: ChangeInfo<MoveItem>) => {
    if (info.change.kind === "remove" && !info.undo) return; // 동작 빼기는 여기서 안 함(블록 줄의 ⋯ 가 따로)
    actions.setOrder(block.id, (next.moves ?? []).map((item) => item.moveId));
  };
  const goalKm = block.workout?.goalKm;
  return (
    <div className="pd-edit" onPointerDown={stop}>
      <div className="pd-step" role="group" aria-label={`${fullName(block)} 시간`}>
        <span className="pd-step-l">시간</span>
        <button type="button" className="pd-step-b" aria-label="시간 줄이기" disabled={goalKm != null || block.min - step < lo} onClick={() => actions.setMin(block.id, block.min - step)}>−</button>
        <b className="num pd-step-v">{block.min}분</b>
        <button type="button" className="pd-step-b" aria-label="시간 늘리기" disabled={goalKm != null || block.min + step > 240} onClick={() => actions.setMin(block.id, block.min + step)}>+</button>
      </div>
      {moves.length ? (
        <>
          <div className="pd-step" role="group" aria-label={`${fullName(block)} 세트`}>
            <span className="pd-step-l">세트</span>
            <button type="button" className="pd-step-b" aria-label="세트 줄이기" disabled={moves.every((ref) => ref.sets <= 1)} onClick={() => actions.setSets(block.id, -1)}>−</button>
            <b className="num pd-step-v">{Math.max(...moves.map((ref) => ref.sets))}</b>
            <button type="button" className="pd-step-b" aria-label="세트 늘리기" disabled={moves.every((ref) => ref.sets >= 20)} onClick={() => actions.setSets(block.id, 1)}>+</button>
          </div>
          <DragBoard<MoveItem> lists={{ moves }} onChange={onMoves} itemLabel={(item) => moveById(item.moveId)?.name ?? item.moveId}>
            <DragList<MoveItem>
              id="moves"
              label={`${fullName(block)} 동작 순서`}
              className="pd-moves"
              rowClassName="pd-move-li"
              swipeRemove={false}
              renderItem={(item, row) => {
                const move = moveById(item.moveId);
                return (
                  <div className="pd-move">
                    <DragHandle row={row} />
                    <span className="pd-move-n">{move?.name ?? item.moveId}</span>
                    <span className="pd-move-d num">{move ? doseLabel({ unit: item.reps != null ? "reps" : "sec", value: item.reps ?? item.sec ?? 0, sets: item.sets, perSide: move.dose.perSide }) : ""}</span>
                  </div>
                );
              }}
            />
          </DragBoard>
        </>
      ) : null}
    </div>
  );
}
