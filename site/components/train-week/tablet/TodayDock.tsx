"use client";
// 태블릿 아래 넓은 띠(늘 붙어 있음): 이번 주 7칸 + 오늘 할 일. [시작]은 휴대폰에서만이라, 눕힌 휴대폰이 이 화면을 볼 때만 나와요.
// 오늘 할 일을 누르면 띠 위로 오늘 화면이 펼쳐져요.
// 7칸과 오늘 칸은 끌어 놓는 곳이에요. 펼친 동안에도 띠는 그대로 있어, 오늘 것을 다른 날로 끌 수 있어요.
import { useEffect, useRef, type RefObject } from "react";
import { IconChevronDown, IconClose } from "@/components/icons";
import { codeOf } from "@/components/train/track-geometry";
import { A } from "@/components/ui/A";
import { paceSplit } from "@/lib/train-week/item";
import type { DayCell, TodayView, TrainWeekApi } from "@/lib/train-week/types";
import { usePhone } from "@/lib/use-phone";
import { useDragState } from "../drag";
import { CareLine, SideTabs, StartButton, TodayList, UndoBar } from "../parts";
import { dayLabel, swapText } from "./bits";

function StripDay({ cell, onOpen }: { cell: DayCell; onOpen: () => void }) {
  const { active, over } = useDragState();
  const from = active && typeof active.from === "object" ? active.from.date : null;
  const hot = !!active && cell.canEdit && from !== cell.date;
  const inside = [cell.run?.item.name, ...cell.gyms.map((gym) => gym.name)].filter(Boolean).join(", ");
  return (
    <button type="button" className="twt-slot" data-tw-drop={cell.canEdit || from === cell.date ? cell.date : undefined} data-today={cell.isToday || undefined} data-past={cell.isPast || undefined} data-hot={hot || undefined} data-over={(hot && over === cell.date) || undefined}
      aria-label={`${cell.isToday ? "오늘, " : ""}${dayLabel(cell.date)} ${inside || "비었음"}`} onClick={onOpen}>
      <span>{cell.dayName}</span>
      <span className="twt-dots">
        {cell.run && <i style={{ background: `var(--t-${cell.run.item.tone})` }} />}
        {cell.gyms.length > 0 && <i data-gym="" />}
        {!cell.run && !cell.gyms.length && <i data-none="" />}
      </span>
    </button>
  );
}

export function TodayDock({ api, open, setOpen, boxRef, onDay }: { api: TrainWeekApi; open: boolean; setOpen: (open: boolean) => void; boxRef: RefObject<HTMLButtonElement | null>; onDay: (cell: DayCell) => void }) {
  const { active, over } = useDragState();
  const view = api.todayView;
  const mine = active?.from === "program-today" || (typeof active?.from === "object" && active.from.date === api.today);
  const hot = !!active && !mine;
  const swap = hot && active.kind === "run" && view.run && view.run.key !== active.item.key ? swapText(view.run.name) : "";
  const first = view.run ?? view.gyms[0] ?? null;
  const phone = usePhone();
  const undo = api.canUndo && !open && !active; // 펼친 오늘에는 제 머리줄에 있어요
  const restGyms = view.run ? view.gyms.length : view.gyms.length - 1;
  return (
    <div className="twt-dock" role="region" aria-label="이번 주 · 오늘" data-undo={undo || undefined}>
      <div className="twt-slots">{api.strip.map((cell) => <StripDay key={cell.date} cell={cell} onOpen={() => onDay(cell)} />)}</div>
      <button type="button" ref={boxRef} className="twt-now" data-tw-drop="phone" data-hot={hot || undefined} data-over={(hot && over === "phone") || undefined} aria-expanded={open} aria-controls={open ? "twt-today" : undefined} onClick={() => setOpen(!open)}>
        {hot ? (
          <span className="twt-now-drop"><b>놓기</b>{swap && <span>{swap}</span>}</span>
        ) : first ? (
          <>
            <span className="twt-now-min"><span>오늘</span><span><b className="num">{view.totalMin}</b>분</span></span>
            <i className="twt-now-dot" style={{ background: `var(--t-${view.run ? view.run.tone : "strength"})` }} />
            <span className="twt-now-t"><b>{first.name.replace(/ × /g, "\u00a0×\u00a0")}</b>{view.done ? <span>완료</span> : restGyms > 0 && <span data-gym="">근력 {restGyms}</span>}</span>
          </>
        ) : <span className="twt-now-t"><b>훈련 담기</b></span>}
        {!hot && <IconChevronDown size={20} className="twt-now-ic" />}
      </button>
      {undo && <UndoBar api={api} />}
      {phone && view.startHref && <A className="twt-go" data-tw-drop="phone" href={view.startHref} data-done={view.done || undefined} aria-label={view.done ? "다시 시작" : `시작, 모두 ${view.totalMin}분`}>{view.done ? "다시" : "시작"}</A>}
    </div>
  );
}

/** 오늘 할 것의 속: 구간이 하나면 거리 · 페이스, 여럿이면 구간 줄(트랙의 번호와 같음), 근력만 있으면 동작 줄. */
function TodayParts({ view }: { view: TodayView }) {
  const { run } = view;
  if (run && run.rows.length === 1 && run.km !== null) {
    return (
      <dl className="twt-facts">
        <div><dt>거리</dt><dd><b className="num">{run.dist?.value}</b>{run.dist?.unit}</dd></div>
        {run.pace && <div><dt>페이스</dt><dd><b className="num">{paceSplit(run.pace).value}</b>{paceSplit(run.pace).unit}</dd></div>}
      </dl>
    );
  }
  if (run) {
    return (
      <ol className="tw-steps">
        {run.rows.map((row) => {
          const step = run.steps[row.n - 1];
          return (
            <li key={row.n}>
              <b className="tw-num tw-steps-n">{row.n}</b><i className={step && `ta-k-${codeOf(step.kind, step.effort)}`} style={{ background: `var(--ta-c, var(--t-${row.tone}))` }} />
              <span className="tw-steps-t"><b>{row.label}</b>{row.sub && <span>{row.sub}</span>}</span>
              {row.pace ? <span className="tw-num tw-steps-p">{row.pace}</span> : row.effort && <span className="tw-lab">{row.effort}</span>}
            </li>
          );
        })}
      </ol>
    );
  }
  const moves = view.gyms[0]?.item?.moves ?? [];
  if (!moves.length) return null;
  return (
    <ol className="tw-steps" data-gym="">
      {moves.map((move) => <li key={`${move.n}-${move.moveId}`}><b className="tw-num tw-steps-n">{move.n}</b><span className="tw-steps-t"><b>{move.name}</b></span><span className="twt-amount">{move.amount}{move.sets > 1 && ` × ${move.sets}`}</span></li>)}
    </ol>
  );
}

/** 띠 위로 펼친 오늘 화면: 왼쪽 할 일(트랙 · 근력) · 오른쪽 시간 · 구간 · 준비 운동. */
export function TodaySheet({ api, onClose }: { api: TrainWeekApi; onClose: () => void }) {
  const box = useRef<HTMLDivElement | null>(null);
  const { active } = useDragState();
  const view = api.todayView;
  const care = view.care.show && view.care.on;
  const split = [`본 운동 ${view.mainMin}`, care && view.care.warm > 0 && `준비 ${view.care.warm}`, care && view.care.cool > 0 && `마무리 ${view.care.cool}`].filter(Boolean);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && !active) onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, onClose]);
  return (
    <>
      <div className="twt-scrim" aria-hidden="true" onClick={onClose} />
      <section ref={box} id="twt-today" className="twt-today" data-tw-drop="phone" aria-label="오늘" tabIndex={-1} data-empty={view.empty || undefined}>
        <div className="twt-today-head">
          <div><span>{view.label}요일</span><h2>오늘</h2></div>
          <UndoBar api={api} />
          <button type="button" className="twt-close" aria-label="닫기" onClick={onClose}><IconClose size={20} /></button>
        </div>
        <div className="twt-today-body">
          <TodayList api={api} layout="tablet" />
          <div className="twt-today-do">
            <SideTabs api={api} layout="tablet" />
            {!view.empty && <p className="twt-total"><span><b className="num">{view.totalMin}</b>분</span>{split.length > 1 && <span>{split.join(" · ")}</span>}</p>}
            <TodayParts view={view} />
            <CareLine api={api} layout="tablet" />
            <StartButton api={api} layout="tablet" />
          </div>
        </div>
      </section>
    </>
  );
}
