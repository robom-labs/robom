"use client";
// 내 플랜(모바일): 한 주를 하루 한 줄로. 빈 날은 ＋, 든 날은 ⋯(옮기기 · 더 담기 · 비우기).
// 줄을 길게 누르면 끌려요 — 다른 날 줄에 놓으면 옮겨지고, 아래 오늘 띠에 놓으면 오늘 할 것이 돼요.
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconChevronLeft, IconChevronRight, IconClose, IconMore } from "@/components/icons";
import type { CellGym, CellRun, DayCell, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { dayLong, gymOf, weekdayOf } from "./model";

type Props = { api: TrainWeekApi; /** 고르기 판이 열린 날 */ picking: string | null; onPick: (date: string) => void };

export function WeekList({ api, picking, onPick }: Props) {
  const [menu, setMenu] = useState<string | null>(null);
  // 값은 두 주씩 와요. 폰은 첫 주만 보여요.
  const week = api.weeks[0];
  if (!week) return null;
  const go = (by: -1 | 1) => { setMenu(null); api.shiftWeek(by); };
  return (
    <section className="twm-week" aria-label={`${week.title} ${week.range}`}>
      <header className="twm-week-head">
        <button type="button" className="twm-round" onClick={() => go(-1)} disabled={!api.canPrevWeek} aria-label="앞 주"><IconChevronLeft size={20} /></button>
        <div className="twm-week-title" aria-live="polite">
          <h2>{week.title}</h2>
          <p><span>{week.range}</span>{week.sum && <span>{week.sum}</span>}</p>
        </div>
        <button type="button" className="twm-round" onClick={() => go(1)} disabled={!api.canNextWeek} aria-label="뒤 주"><IconChevronRight size={20} /></button>
      </header>
      {week.canFill && (
        <div className="twm-fill">
          <button type="button" className="twm-btn twm-btn--dark" onClick={() => api.fillWeek(week.sunday)}>내 기록에 맞게 채우기 · 주 {api.record.perWeek}번</button>
          {week.canCopy && <button type="button" className="twm-btn" onClick={() => api.copyLastWeek(week.sunday)}>{week.copyName}</button>}
        </div>
      )}
      <ol className="twm-days">
        {week.cells.map((cell) => (
          <DayRow key={cell.date} api={api} cell={cell} picking={picking === cell.date} open={menu === cell.date} onMenu={(open) => setMenu(open ? cell.date : null)} onPick={onPick} />
        ))}
      </ol>
    </section>
  );
}

function DayRow({ api, cell, picking, open, onMenu, onPick }: { api: TrainWeekApi; cell: DayCell; picking: boolean; open: boolean; onMenu: (open: boolean) => void; onPick: (date: string) => void }) {
  const { active, over } = useDragState();
  const { run, gyms, extra } = cell;
  // 끝낸 날은 그대로 두고, 못 한 날(안 함)은 남은 날로 옮길 수 있어요.
  const movable = !cell.empty && cell.state !== "done" && (cell.canEdit || cell.state === "missed");
  const home = typeof active?.from === "object" && active.from.date === cell.date;
  const target = !!active && cell.canEdit && !home;
  // 줄을 잡으면 러닝이, 러닝이 없는 날은 근력이 끌려요.
  const grab = useGrab(!movable ? null
    : run ? { kind: "run", item: run.item, from: { date: cell.date, blockId: run.blockId } }
      : gyms[0] ? { kind: "gym", item: gymOf(api, gyms[0]), from: { date: cell.date, blockId: gyms[0].blockId } } : null);
  const names = [run?.item.name, ...extra.map((one) => one.item.name), ...gyms.map((gym) => gym.name)].filter(Boolean).join(", ");
  const openDetail = () => {
    if (run) api.select({ kind: "run", item: run.item, date: cell.date });
    else if (gyms[0]) api.select({ kind: "gym", item: gymOf(api, gyms[0]), date: cell.date });
  };
  const panel = `twm-menu-${cell.date}`;
  return (
    <li
      className="twm-day" data-twm-day={cell.date} data-tw-drop={cell.canEdit || home ? cell.date : undefined}
      data-today={cell.isToday || undefined} data-past={cell.isPast || undefined} data-picking={picking || undefined} data-slim={(cell.empty && !cell.canEdit) || undefined}
      data-target={target || undefined} data-over={(target && over === cell.date) || undefined} data-home={home || undefined}
    >
      <div className="twm-card" {...grab}>
        <span className="twm-date" aria-hidden="true"><b>{cell.dayName}</b><span className="num">{cell.dayNum}</span></span>
        {cell.empty ? (
          cell.canEdit ? (
            <button type="button" className="twm-main twm-main--add" onClick={() => onPick(cell.date)} aria-label={`${dayLong(cell.date)} 훈련 담기`}>
              <ProgramLine cell={cell} />
              <span className="twm-plus" aria-hidden="true"><PlusIcon /></span>
            </button>
          ) : <span className="twm-main twm-main--rest">{cell.log ? <span className="twm-log">{cell.log}</span> : cell.program && cell.state !== "done" ? <ProgramLine cell={cell} /> : cell.state !== "done" && <span className="twm-rest">쉼</span>}{cell.state === "done" && <span className="twm-state" data-state="done"><IconCheck size={14} strokeWidth={2.6} />완료</span>}</span>
        ) : (
          <button type="button" className="twm-main" onClick={openDetail} aria-label={`${dayLong(cell.date)} ${names} ${cell.min}분${cell.state === "done" ? " 완료" : cell.state === "missed" ? " 안 함" : ""}`}>
            <span className="twm-lines">
              {run && <RunLine run={run} />}
              {extra.map((one) => <RunLine key={one.blockId} run={one} />)}
              {gyms.map((gym) => <GymLine key={gym.blockId} api={api} cell={cell} gym={gym} movable={movable} />)}
              {cell.warn && <span className="twm-warn">{cell.warn}</span>}
              <ProgramLine cell={cell} />
            </span>
            {cell.state === "done" && <span className="twm-state" data-state="done"><IconCheck size={14} strokeWidth={2.6} />완료</span>}
            {cell.state === "missed" && <span className="twm-state" data-state="missed">안 함</span>}
            <span className="twm-min"><span className="num">{cell.min}</span>분</span>
          </button>
        )}
        {movable && (
          <button type="button" className="twm-dots" data-nodrag="" onClick={() => onMenu(!open)} aria-expanded={open} aria-controls={panel} aria-label={`${dayLong(cell.date)} 옮기기 · 비우기`}><IconMore size={24} strokeWidth={2.4} /></button>
        )}
      </div>
      {open && movable && <MovePanel id={panel} api={api} cell={cell} onDone={() => onMenu(false)} onPick={onPick} />}
    </li>
  );
}

const RunLine = ({ run }: { run: CellRun }) => <span className="twm-line"><i style={{ background: `var(--t-${run.item.tone})` }} /><b>{run.item.name}</b></span>;

function GymLine({ api, cell, gym, movable }: { api: TrainWeekApi; cell: DayCell; gym: CellGym; movable: boolean }) {
  const { onPointerDown, ...grab } = useGrab(movable ? { kind: "gym", item: gymOf(api, gym), from: { date: cell.date, blockId: gym.blockId } } : null);
  // 줄 전체는 러닝을 끌어요. 근력 글을 잡으면 근력만.
  return <span className="twm-line twm-line--gym" {...grab} onPointerDown={onPointerDown && ((event) => { onPointerDown(event); event.stopPropagation(); })}><i /><b>{gym.name}</b></span>;
}

const ProgramLine = ({ cell }: { cell: DayCell }) => (cell.program ? <span className="twm-prog">프로그램 · {cell.program.name}</span> : null);

function MovePanel({ id, api, cell, onDone, onPick }: { id: string; api: TrainWeekApi; cell: DayCell; onDone: () => void; onPick: (date: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // 아래 오늘 띠에 가려 열리면 다 보이게 올려요(여백은 scroll-margin).
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, []);
  const groups = [
    { name: "이번 주", days: api.dayChoices.filter((day) => !day.nextWeek) },
    { name: "다음 주", days: api.dayChoices.filter((day) => day.nextWeek) },
  ];
  const parts = [
    ...[cell.run, ...cell.extra].filter((run) => run !== null).map((run) => ({ key: run.blockId, name: run.item.name, tone: run.item.tone as string, off: () => api.takeOut({ kind: "run", item: run.item, from: { date: cell.date, blockId: run.blockId } }) })),
    ...cell.gyms.map((gym) => ({ key: gym.blockId, name: gym.name, tone: "strength", off: () => api.takeOut({ kind: "gym", item: gymOf(api, gym), from: { date: cell.date, blockId: gym.blockId } }) })),
  ];
  return (
    <div className="twm-move" id={id} ref={box}>
      {groups.map((group) => group.days.some((day) => day.date !== cell.date) && (
        <div key={group.name} className="twm-move-week" role="group" aria-label={`${group.name}로 옮기기`}>
          <span className="twm-move-name">{group.name}로</span>
          <div className="twm-move-days">
            {group.days.map((day) => (
              <button
                key={day.date} type="button" className="twm-dayc" style={{ gridColumn: weekdayOf(day.date) + 1 }} data-today={day.isToday || undefined}
                disabled={day.date === cell.date} onClick={() => { api.moveDay(cell.date, day.date); onDone(); }} aria-label={`${dayLong(day.date)}로 옮기기`}
              ><span>{day.isToday ? "오늘" : dayShort(day.date)}</span></button>
            ))}
          </div>
        </div>
      ))}
      {parts.length > 1 && (
        <div className="twm-parts">
          {parts.map((part) => <button key={part.key} type="button" className="twm-part" onClick={part.off} aria-label={`${part.name} 빼기`}><i style={{ background: `var(--t-${part.tone})` }} /><span>{part.name}</span><IconClose size={16} strokeWidth={2.2} /></button>)}
        </div>
      )}
      <div className="twm-move-end">
        {cell.canEdit && <button type="button" className="twm-btn twm-btn--dark" onClick={() => { onDone(); onPick(cell.date); }}><PlusIcon size={16} />더 담기</button>}
        <button type="button" className="twm-btn" onClick={() => { api.clearDay(cell.date); onDone(); }}>비우기</button>
      </div>
    </div>
  );
}

const dayShort = (date: string) => ["일", "월", "화", "수", "목", "금", "토"][weekdayOf(date)];
export const PlusIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
);
