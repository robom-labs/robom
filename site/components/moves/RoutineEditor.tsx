"use client";
// 루틴 고치기(⑱-17 · 판 Move ③): 동작 줄을 끌어 순서 바꾸기 · 빼기 · 복사(#188 DragBoard) · 횟수/초 · 세트 · 쉬는 초 ±(44px)
// · [동작 더하기](사전 동작 칸을 시트 또는 옆 칸으로) · 위에 늘 보이는 전체 시간.
// 자료를 들고 있지 않아요: routine 을 받아 그리고, 바뀌면 onChange(새 동작 줄). 저장(내 루틴)은 부르는 쪽 — RoutineScreen · 플랜 블록.
// 다른 루틴으로 바꿀 때는 key 를 바꿔 주세요(<RoutineEditor key={id} …/>).
import "./moves.css";
import { useId, useMemo, useState, type ReactNode } from "react";
import { DragBoard, DragHandle, DragList, DragMenu, DragRemove, type DragRowApi } from "@/components/drag";
import { IconClose } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, IconButton, Sheet } from "@/components/ui/ds";
import type { Move, MoveGroup, MoveRef, Routine } from "@/lib/blocks/types";
import { bump, canBump, clock, moveOf, movePath, refFromMove, routineSeconds, ROUTINE_GROUP_NAME, unitOf, UNIT_WORD, valueLabel, valueOf, type Field } from "@/lib/moves";
import { MAX_MOVES, sameMoves } from "@/lib/moves/mine";
import { MoveBrowser } from "./MoveBrowser";
import { MinusIcon, PlusIcon } from "./MoveParts";

export type RoutineEditorProps = {
  /** 그릴 루틴(동작 줄 = routine.moves). 이름 · 묶음 · mine 도 씀. */
  routine: Routine;
  /** 줄이 바뀔 때마다(옮기기 · 빼기 · 복사 · 넣기 · ± · 되돌리기) 새 동작 줄. */
  onChange: (moves: MoveRef[]) => void;
  /** 원본 줄. 주면 고친 뒤 [원래대로] 가 보여요. */
  original?: readonly MoveRef[];
  /** [원래대로] 를 누르면(없으면 onChange(original)). */
  onReset?: () => void;
  /** [동작 더하기]: 아래 시트(폰 · 태블릿, 기본) 또는 옆 칸(PC). */
  picker?: "sheet" | "side";
  /** 제목 칸 수준(쪽 안 h2 · 블록 안 h3). */
  headingLevel?: 2 | 3;
  /** 제목 옆 꼬리(저장됨 표시 등). */
  status?: ReactNode;
  className?: string;
};

type Row = MoveRef & { id: string };
let seq = 0;
const rowId = () => `mr${Date.now().toString(36)}${(seq++).toString(36)}`;
const toRows = (moves: readonly MoveRef[]): Row[] => moves.map((ref) => ({ ...ref, id: rowId() }));
const toRefs = (rows: readonly Row[]): MoveRef[] => rows.map((row) => { const ref: MoveRef & { id?: string } = { ...row }; delete ref.id; return ref; });
const LIST = "moves";
/** 루틴 묶음 → 사전 묶음(시트를 열 때 처음 고른 칩). */
const PICK_GROUP: Record<Routine["group"], MoveGroup> = { warmup: "warmup", drill: "drill", strength: "strength", cooldown: "stretch" };

function Stepper({ label, value, onDown, onUp, canDown, canUp, name }: { label: string; value: string; onDown: () => void; onUp: () => void; canDown: boolean; canUp: boolean; name: string }) {
  return (
    <div className="rt-step" role="group" aria-label={`${name} ${label}`}>
      <span className="rt-step-k">{label}</span>
      <button type="button" className="rt-step-b" aria-label={`${label} 줄이기`} disabled={!canDown} onClick={onDown}><MinusIcon /></button>
      <output className="rt-step-v" aria-live="polite">{value}</output>
      <button type="button" className="rt-step-b" aria-label={`${label} 늘리기`} disabled={!canUp} onClick={onUp}><PlusIcon /></button>
    </div>
  );
}

function RowView({ row, api, open, onToggle, onBump }: { row: Row; api: DragRowApi; open: boolean; onToggle: () => void; onBump: (field: Field, dir: 1 | -1) => void }) {
  const move = moveOf(row.moveId);
  const name = move?.name ?? row.moveId;
  const unit = unitOf(row);
  const summary = `${valueLabel(row)}${row.sets > 1 ? ` × ${row.sets}` : ""}${row.restSec ? ` · 쉬기 ${row.restSec}초` : ""}`;
  const panel = useId();
  return (
    <div className="rt-row" data-open={open || undefined}>
      <DragHandle row={api} className="rt-h" />
      <button type="button" className="rt-row-main" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        <span className="rt-row-name">{name}</span>
      </button>
      <span className="rt-row-sub">{summary}{move?.sides ? " · 양쪽" : ""}</span>
      <DragMenu row={api} className="rt-m" />
      <DragRemove row={api} className="rt-x" />
      {open && (
        <div className="rt-row-edit" id={panel}>
          <Stepper name={name} label={unit === "reps" ? "횟수" : unit === "sec" ? "시간" : "거리"} value={`${valueOf(row)}${UNIT_WORD[unit]}`}
            onDown={() => onBump("value", -1)} onUp={() => onBump("value", 1)} canDown={canBump(row, "value", -1)} canUp={canBump(row, "value", 1)} />
          <Stepper name={name} label="세트" value={`${row.sets}세트`}
            onDown={() => onBump("sets", -1)} onUp={() => onBump("sets", 1)} canDown={canBump(row, "sets", -1)} canUp={canBump(row, "sets", 1)} />
          <Stepper name={name} label="쉬기" value={`${row.restSec}초`}
            onDown={() => onBump("rest", -1)} onUp={() => onBump("rest", 1)} canDown={canBump(row, "rest", -1)} canUp={canBump(row, "rest", 1)} />
          {move && <A className="rt-row-link" href={movePath(move.id)}>사전에서 보기</A>}
        </div>
      )}
    </div>
  );
}

export function RoutineEditor({ routine, onChange, original, onReset, picker = "sheet", headingLevel = 2, status, className }: RoutineEditorProps) {
  const [rows, setRows] = useState<Row[]>(() => toRows(routine.moves));
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const titleId = useId();
  const H = headingLevel === 2 ? "h2" : "h3";

  // 부르는 쪽 값이 바뀌면([원래대로] · 다른 탭에서 고침) 줄을 다시 만든다. 같은 줄이면 id 를 지켜요(끌기 · 되돌리기).
  // 다른 루틴을 열 때는 부르는 쪽이 key 를 바꿔 새로 그려요.
  const [seen, setSeen] = useState(routine.moves);
  if (seen !== routine.moves) {
    setSeen(routine.moves);
    if (!sameMoves(toRefs(rows), routine.moves)) setRows(toRows(routine.moves));
  }

  const commit = (next: Row[]) => { setRows(next); onChange(toRefs(next)); };
  const total = useMemo(() => routineSeconds(rows), [rows]);
  const changed = !!original && !sameMoves(toRefs(rows), original);
  const full = rows.length >= MAX_MOVES;

  const add = (move: Move) => {
    if (full) return;
    const row = { ...refFromMove(move), id: rowId() };
    commit([...rows, row]);
    setAdding(false);
  };
  const reset = () => { if (onReset) onReset(); else if (original) commit(toRows(original)); };

  const pickerBody = (side: boolean) => (
    <MoveBrowser
      mode="pick"
      initialGroup={PICK_GROUP[routine.group]}
      onPick={add}
      drag={side ? { source: "drawer", makeItem: (move) => ({ ...refFromMove(move), id: rowId() }) } : undefined}
    />
  );

  return (
    <section className={["rt", picker === "side" && adding ? "rt--side" : "", className].filter(Boolean).join(" ")} aria-labelledby={titleId}>
      <DragBoard<Row>
        lists={{ [LIST]: rows }}
        onChange={(next) => commit([...(next[LIST] ?? [])])}
        itemLabel={(row) => moveOf(row.moveId)?.name ?? row.moveId}
        rule={() => ({ max: MAX_MOVES })}
        newId={() => rowId()}
        className="rt-board"
      >
        <div className="rt-body">
          <header className="rt-head">
            <div className="rt-title">
              <span className="rt-group" data-group={routine.group}>{ROUTINE_GROUP_NAME[routine.group]}</span>
              <H className="rt-name" id={titleId}>{routine.name}</H>
              {status}
            </div>
            <p className="rt-total" aria-live="polite">
              <span className="rt-total-k">전체</span>
              <span className="rt-total-v" data-sec={total}>{clock(total)}</span>
              <span className="rt-total-n">동작 {rows.length}</span>
            </p>
            {changed && <Button variant="secondary" size="sm" className="rt-reset" onClick={reset}>원래대로</Button>}
          </header>
          <DragList<Row>
            id={LIST}
            label={`${routine.name} 동작 줄`}
            itemLabel={(row) => moveOf(row.moveId)?.name ?? row.moveId}
            className="rt-list"
            rowClassName="rt-li"
            empty={<span className="rt-empty">동작을 더해 주세요</span>}
            renderItem={(row, api) => (
              <RowView
                row={row}
                api={api}
                open={openRow === row.id}
                onToggle={() => setOpenRow((now) => (now === row.id ? null : row.id))}
                onBump={(field, dir) => commit(rows.map((item) => (item.id === row.id ? { ...bump(item, field, dir), id: item.id } : item)))}
              />
            )}
          />
          <div className="rt-foot">
            <Button variant="secondary" icon={<PlusIcon />} onClick={() => setAdding((v) => !v)} disabled={full} aria-expanded={picker === "side" ? adding : undefined}>
              동작 더하기
            </Button>
          </div>
        </div>
        {picker === "side" && adding && (
          <aside className="rt-side" aria-label="동작 더하기">
            <div className="rt-side-head">
              <span className="rt-side-t">동작 더하기</span>
              <IconButton label="닫기" onClick={() => setAdding(false)}><IconClose size={22} /></IconButton>
            </div>
            {pickerBody(true)}
          </aside>
        )}
      </DragBoard>
      {picker === "sheet" && (
        <Sheet open={adding} onClose={() => setAdding(false)} title="동작 더하기" size="lg" className="rt-sheet">
          {pickerBody(false)}
        </Sheet>
      )}
    </section>
  );
}
