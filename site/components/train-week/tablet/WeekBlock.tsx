"use client";
// 태블릿 달력 한 주: 머리줄 + 일~토 7칸 + 그 줄 바로 아래에 펼치는 판(고르기 · 옮기기).
import { Fragment, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { IconChevronLeft, IconChevronRight, IconClose, IconMore } from "@/components/icons";
import type { CellRun, DayCell, TrainWeekApi, WeekView } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { GymRow, RunRow, Stepper } from "../parts";
import { canTake, dayLabel, gymPayload, toneVars, words } from "./bits";

/** 펼친 판 하나(두 주를 통틀어 하나만). */
export type Panel = { date: string; mode: "pick" | "move" } | null;
export type PickKind = "run" | "gym";
/** 아래 상세에 펼친 날(근력 줄을 눌렀으면 그 근력). */
export type OpenDay = { date: string; gym: string | null } | null;

export const PlusMark = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
);

type CellProps = { api: TrainWeekApi; cell: DayCell; take: boolean; onOpen: (gym: string | null) => void };

const Words = ({ name }: { name: string }) => <span className="twt-name">{words(name).map((word, i) => <Fragment key={i}>{i > 0 && " "}<span>{word}</span></Fragment>)}</span>;

/** 칸 속 훈련 하나: 이름 단추(누르면 열고, 칩 어디든 길게 누르면 끌어요)와 × 는 자리가 겹치지 않아요. 세로는 이름 아래 줄, 가로는 이름 옆. */
function RunBlock({ api, cell, take, run, onOpen }: CellProps & { run: CellRun }) {
  const payload = { kind: "run" as const, item: run.item, from: { date: cell.date, blockId: run.blockId } };
  return (
    <div className="twt-run" style={toneVars(run.item.tone)} {...useGrab(take ? payload : null)}>
      <button type="button" className="twt-open" aria-label={`${dayLabel(cell.date)} ${run.item.name} ${run.item.min}분`} onClick={() => onOpen(null)}>
        <Words name={run.item.name} />
        <span className="twt-min">{run.item.min}분</span>
      </button>
      {take && <button type="button" className="twt-x" data-nodrag="" aria-label={`${dayLabel(cell.date)} ${run.item.name} 빼기`} onClick={() => api.takeOut(payload)}><IconClose size={14} strokeWidth={2.2} /></button>}
    </div>
  );
}

function GymBlock({ api, cell, take, gym, onOpen }: CellProps & { gym: DayCell["gyms"][number] }) {
  const payload = gymPayload(api, cell, gym);
  return (
    <div className="twt-gym" {...useGrab(take ? payload : null)}>
      <button type="button" className="twt-open" aria-label={`${dayLabel(cell.date)} ${gym.name} ${gym.min}분`} onClick={() => onOpen(gym.id)}><Words name={gym.name} /><span className="twt-min">{gym.min}분</span></button>
      {take && <button type="button" className="twt-x" data-nodrag="" aria-label={`${dayLabel(cell.date)} ${gym.name} 빼기`} onClick={() => api.takeOut(payload)}><IconClose size={14} strokeWidth={2.2} /></button>}
    </div>
  );
}

function Day({ api, cell, take, on, panel, setPanel, onOpen }: CellProps & { on: boolean; panel: Panel; setPanel: (next: Panel) => void }) {
  const { active, over } = useDragState();
  const from = active && typeof active.from === "object" ? active.from.date : null;
  const hot = !!active && cell.canEdit && from !== cell.date; // 꺼낸 칸에 도로 놓으면 그대로예요(지난 요일도).
  const open = panel?.date === cell.date ? panel.mode : null;
  const label = dayLabel(cell.date);
  const toggle = (mode: "pick" | "move") => setPanel(open === mode ? null : { date: cell.date, mode });
  // 칸의 빈 곳을 눌러도 아래에 펼쳐요(단추는 제 일을 해요).
  const tap = (event: MouseEvent<HTMLElement>) => { if (!cell.empty && !(event.target as HTMLElement).closest("button")) onOpen(cell.run ? null : cell.gyms[0]?.id ?? null); };
  return (
    <li className="twt-day" data-twt-day={cell.date} data-tw-drop={cell.canEdit || from === cell.date ? cell.date : undefined} onClick={tap}
      data-today={cell.isToday || undefined} data-past={cell.isPast || undefined} data-on={on || undefined} data-open={open ?? undefined} data-hot={hot || undefined} data-over={(hot && over === cell.date) || undefined}>
      <div className="twt-day-top">
        <span className="twt-day-name">{cell.dayName} <b className="num">{cell.dayNum}</b>{cell.isToday && <span className="sr-only"> 오늘</span>}</span>
        {cell.canEdit && !cell.empty && <button type="button" className="twt-add" data-nodrag="" aria-label={`${label} 더 담기`} aria-expanded={open === "pick"} onClick={() => toggle("pick")}><i><PlusMark size={15} /></i></button>}
      </div>
      {cell.state === "done" && (!cell.empty || cell.isPast) && <span className="twt-state" data-done="">완료</span>}
      {cell.state === "missed" && <span className="twt-state">안 함</span>}
      {cell.log && <span className="twt-log">{cell.log}</span>}
      {cell.run && <RunBlock api={api} cell={cell} take={take} run={cell.run} onOpen={onOpen} />}
      {cell.extra.map((run) => <RunBlock key={run.blockId} api={api} cell={cell} take={take} run={run} onOpen={onOpen} />)}
      {cell.gyms.map((gym) => <GymBlock key={gym.blockId} api={api} cell={cell} take={take} gym={gym} onOpen={onOpen} />)}
      {cell.warn && <span className="twt-warn">{cell.warn}</span>}
      {cell.program && <span className="twt-prog"><span>프로그램</span> <b>{cell.program.name}</b></span>}
      {cell.empty && (cell.canEdit
        ? <button type="button" className="twt-fill-day" aria-label={`${label} 담기`} aria-expanded={open === "pick"} onClick={() => toggle("pick")}><PlusMark size={24} /></button>
        : cell.state !== "done" && <span className="twt-rest">쉼</span>)}
      {!cell.empty && (
        <div className="twt-day-foot">
          {take && <button type="button" className="twt-more" data-nodrag="" aria-label={`${label} 옮기기`} aria-expanded={open === "move"} onClick={() => toggle("move")}><IconMore size={20} strokeWidth={2} /></button>}
          {cell.min > 0 && <span className="twt-day-min"><b className="num">{cell.min}</b>분</span>}
        </div>
      )}
    </li>
  );
}

/** 주 줄 아래에 펼치는 판. 누른 칸을 꼬리가 가리켜요. */
function Drawer({ col, label, onClose, children, head }: { col: number; label: string; onClose: () => void; children: ReactNode; head?: ReactNode }) {
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest" });
  }, [col, label]);
  return (
    <div ref={box} className="twt-drawer" data-col={col} role="group" aria-label={label} tabIndex={-1} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
      <div className="twt-drawer-head">
        <b className="twt-drawer-title">{label}</b>
        {head}
        <button type="button" className="twt-close" aria-label="닫기" onClick={onClose}><IconClose size={20} /></button>
      </div>
      {children}
    </div>
  );
}

function PickDrawer({ api, cell, kind, setKind, onClose }: { api: TrainWeekApi; cell: DayCell; kind: PickKind; setKind: (kind: PickKind) => void; onClose: () => void }) {
  const head = (
    <>
      <div className="twt-seg" role="group" aria-label="러닝 · 근력">
        <button type="button" aria-pressed={kind === "run"} onClick={() => setKind("run")}>러닝</button>
        <button type="button" aria-pressed={kind === "gym"} onClick={() => setKind("gym")}>근력</button>
      </div>
      {kind === "run"
        ? <Stepper label="달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} />
        : <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />}
    </>
  );
  return (
    <Drawer col={cell.day} label={dayLabel(cell.date)} onClose={onClose} head={head}>
      <div className="twt-pick" data-kind={kind}>
        {kind === "run"
          ? api.menu.map((item) => <RunRow key={item.key} api={api} layout="tablet" item={item} target={cell.date} onPut={onClose} />)
          : api.gymGroups.flatMap((group) => group.items).map((item) => <GymRow key={item.id} api={api} layout="tablet" item={item} target={cell.date} onPut={onClose} />)}
      </div>
    </Drawer>
  );
}

function MoveDrawer({ api, cell, onClose, onMoved, onPick }: { api: TrainWeekApi; cell: DayCell; onClose: () => void; onMoved: (date: string) => void; onPick: () => void }) {
  const choices = api.dayChoices.filter((choice) => choice.date !== cell.date);
  const groups = [{ name: "이번 주", days: choices.filter((choice) => !choice.nextWeek) }, { name: "다음 주", days: choices.filter((choice) => choice.nextWeek) }];
  return (
    <Drawer col={cell.day} label={`${dayLabel(cell.date)} 옮기기`} onClose={onClose}>
      <div className="twt-move">
        {groups.map((group) => group.days.length > 0 && (
          <div key={group.name} className="twt-move-week" role="group" aria-label={group.name}>
            <span>{group.name}</span>
            <div>{group.days.map((choice) => <button key={choice.date} type="button" className="twt-move-day" data-today={choice.isToday || undefined} aria-label={`${dayLabel(choice.date)}로 옮기기`} onClick={() => { api.moveDay(cell.date, choice.date); onMoved(choice.date); }}><span>{choice.name}</span><b className="num">{Number(choice.date.slice(8, 10))}</b></button>)}</div>
          </div>
        ))}
        <div className="twt-move-more">
          {cell.canEdit && <button type="button" className="twt-btn" data-strong="" onClick={onPick}><PlusMark size={16} />더 담기</button>}
          <button type="button" className="twt-btn" onClick={() => { api.clearDay(cell.date); onClose(); }}>모두 빼기</button>
        </div>
      </div>
    </Drawer>
  );
}

export function WeekBlock({ api, week, first, openDay, onOpen, panel, setPanel, kind, setKind }: {
  api: TrainWeekApi; week: WeekView; /** 맨 위 줄에만 ◀ ▶ */ first: boolean; openDay: string | null; onOpen: (next: OpenDay) => void;
  panel: Panel; setPanel: (next: Panel) => void; kind: PickKind; setKind: (kind: PickKind) => void;
}) {
  const grid = useRef<HTMLUListElement | null>(null);
  const thisWeek = week.sunday === api.strip[0]?.date;
  const cell = panel ? week.cells.find((day) => day.date === panel.date) ?? null : null;
  // 판을 닫으면 눌렀던 칸의 단추로 초점을 돌려줘요.
  const close = () => {
    const date = panel?.date;
    setPanel(null);
    window.requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-twt-day="${date}"] :is(.twt-add, .twt-fill-day, .twt-more, .twt-open)`)?.focus({ preventScroll: true }));
  };
  return (
    <section className="twt-week" aria-label={`${week.title} ${week.range}`}>
      <div className="twt-week-head">
        <h2>{week.title}</h2>
        <span className="twt-range">{week.range}</span>
        {week.sum && <span className="twt-sum">{week.sum}</span>}
        <span className="twt-week-do">
          {week.canFill && <button type="button" className="twt-btn" data-strong="" onClick={() => api.fillWeek(week.sunday)}>내 기록에 맞게 채우기 · 주 {api.record.perWeek}번</button>}
          {week.canFill && week.canCopy && <button type="button" className="twt-btn" onClick={() => api.copyLastWeek(week.sunday)}>{week.copyName}</button>}
          {first && <button type="button" className="twt-arrow" aria-label="지난주" disabled={!api.canPrevWeek} onClick={() => { setPanel(null); api.shiftWeek(-1); }}><IconChevronLeft size={20} /></button>}
          {first && <button type="button" className="twt-arrow" aria-label="다음 주" disabled={!api.canNextWeek} onClick={() => { setPanel(null); api.shiftWeek(1); }}><IconChevronRight size={20} /></button>}
        </span>
      </div>
      <ul ref={grid} className="twt-grid">
        {week.cells.map((day) => <Day key={day.date} api={api} cell={day} take={canTake(day, thisWeek)} on={openDay === day.date} panel={panel} setPanel={setPanel} onOpen={(gym) => onOpen({ date: day.date, gym })} />)}
      </ul>
      {cell && panel?.mode === "pick" && cell.canEdit && <PickDrawer api={api} cell={cell} kind={kind} setKind={setKind} onClose={close} />}
      {cell && panel?.mode === "move" && !cell.empty && <MoveDrawer api={api} cell={cell} onClose={close} onMoved={(date) => { setPanel(null); onOpen({ date, gym: null }); }} onPick={() => setPanel({ date: cell.date, mode: "pick" })} />}
    </section>
  );
}

