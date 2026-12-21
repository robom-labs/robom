"use client";
// 달력 한 칸: 날짜 · 러닝(종류 색) · 근력 · 귀띔 · 프로그램 흐린 한 줄 · 모두 몇 분.
import { Fragment } from "react";
import type { CellGym, CellRun, DayCell, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { Ic } from "./icons";
import { canTake, dayLabel, gymPayload, runPayload } from "./payload";

type Props = { api: TrainWeekApi; cell: DayCell; on: boolean; picking: boolean; onPick: () => void; onAdd: (button: HTMLElement) => void };

export function PcCell({ api, cell, on, picking, onPick, onAdd }: Props) {
  const { active, over } = useDragState();
  const take = canTake(cell);
  const label = dayLabel(cell);
  const add = (event: React.MouseEvent<HTMLButtonElement>) => { event.stopPropagation(); onAdd(event.currentTarget); };
  return (
    <div
      className="twp-cell" data-date={cell.date} role="group" aria-label={`${label}${cell.isToday ? " 오늘" : ""}`}
      data-tw-drop={cell.canEdit ? cell.date : undefined}
      data-today={cell.isToday || undefined} data-past={cell.isPast || undefined} data-on={(on && !cell.empty) || undefined} data-picking={picking || undefined}
      data-hot={(active && cell.canEdit) || undefined} data-over={(active && over === cell.date) || undefined}
      onClick={cell.empty ? undefined : onPick}
    >
      <div className="twp-cell-top">
        <span className="twp-date">{cell.dayName} <b>{cell.dayNum}</b></span>
        {cell.canEdit && !cell.empty && <button type="button" className="twp-add" data-nodrag="" aria-label={`${label} 훈련 담기`} aria-expanded={picking} onClick={add}><i><Ic name="plus" size={15} w={2.4} /></i></button>}
      </div>
      {cell.state === "done" && (!cell.empty || cell.isPast) && <span className="twp-state" data-state="done">완료</span>}
      {cell.state === "missed" && <span className="twp-state" data-state="missed">안 함</span>}
      {cell.log && <span className="twp-log">{cell.log}</span>}
      {cell.run && <RunChip api={api} cell={cell} run={cell.run} take={take} drag={take} onPick={onPick} />}
      {cell.extra.map((run) => <RunChip key={run.blockId} api={api} cell={cell} run={run} take={take} drag={false} onPick={onPick} />)}
      {cell.gyms.map((gym) => <GymChip key={gym.blockId} api={api} cell={cell} gym={gym} take={take} onPick={onPick} />)}
      {cell.warn && <span className="twp-warn">{cell.warn}</span>}
      {cell.empty && cell.canEdit && <button type="button" className="twp-add-big" aria-label={`${label} 훈련 담기`} aria-expanded={picking} onClick={add}><Ic name="plus" size={24} w={2.2} /></button>}
      {cell.empty && !cell.canEdit && cell.isPast && cell.state !== "done" && <span className="twp-rest">쉼</span>}
      {cell.program && <span className="twp-prog"><i>프로그램<b className="sr-only"> · </b></i><Name name={cell.program.name} /></span>}
      {!cell.empty && cell.min > 0 && <span className="twp-tot"><b>{cell.min}</b>분</span>}
    </div>
  );
}

/** 이름은 칸 너비에 한 줄로. 길면 "800m 인터벌 / × 4" · "10km / 대회 페이스주" 처럼 뜻이 이어지는 조각끼리만 나눠요. */
const pieces = (name: string) => name.replace(/ (?=[+×·] )/g, "\n").replace(/(인터벌|페이스) (?=\d)/g, "$1\n").replace(/(\d(?:km|m|분)) (?=대회 페이스주|회복 걷기|쉐이크아웃런)/g, "$1\n").split("\n");
const Name = ({ name }: { name: string }) => pieces(name).map((piece, index) => <Fragment key={index}>{index > 0 && " "}<span>{piece}</span></Fragment>);

/** 시안 2판 PcB: 칸에는 종류 이름만(분은 아래 줄에). "20분 지속주" → "지속주", "70분 LSD" → "LSD". 낱말마다 한 덩이라 좁은 칸에서도 낱말 안에서 끊기지 않아요. */
const short = (name: string) => name.replace(/^\d+분 /, "").replace(/ /g, "\n");

/** 칩 전체가 이름 단추(어디를 잡아도 끌려요). × 는 이름 줄을 덮지 않게 분 줄 오른쪽에. */
function Chip({ name, min, label, onPick, onOut }: { name: string; min: number; label: string; onPick: () => void; onOut?: () => void }) {
  return (
    <>
      <button type="button" className="twp-name" onClick={(event) => { event.stopPropagation(); onPick(); }}><b><Name name={short(name)} /></b><span className="twp-min">{min}분</span></button>
      {onOut && <button type="button" className="twp-x" data-nodrag="" aria-label={`${label} ${name} 빼기`} onClick={(event) => { event.stopPropagation(); onOut(); }}><Ic name="x" size={14} w={2.2} /></button>}
    </>
  );
}

function RunChip({ api, cell, run, take, drag, onPick }: { api: TrainWeekApi; cell: DayCell; run: CellRun; take: boolean; drag: boolean; onPick: () => void }) {
  const payload = runPayload(cell.date, run);
  const grab = useGrab(drag ? payload : null);
  const { active } = useDragState();
  const moving = active?.kind === "run" && typeof active.from === "object" && active.from.blockId === run.blockId;
  return (
    <div className="twp-chip" data-tone={run.item.tone} data-moving={moving || undefined} {...grab}>
      <Chip name={run.item.name} min={run.item.min} label={dayLabel(cell)} onPick={onPick} onOut={take ? () => api.takeOut(payload) : undefined} />
    </div>
  );
}

function GymChip({ api, cell, gym, take, onPick }: { api: TrainWeekApi; cell: DayCell; gym: CellGym; take: boolean; onPick: () => void }) {
  const payload = gymPayload(api, cell.date, gym);
  const grab = useGrab(take ? payload : null);
  const { active } = useDragState();
  const moving = active?.kind === "gym" && active.from?.blockId === gym.blockId;
  return (
    <div className="twp-chip" data-tone="strength" data-moving={moving || undefined} {...grab}>
      <Chip name={gym.name} min={gym.min} label={dayLabel(cell)} onPick={onPick} onOut={take ? () => api.takeOut(payload) : undefined} />
    </div>
  );
}
