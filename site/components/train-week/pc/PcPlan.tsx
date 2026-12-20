"use client";
// 내 플랜(PC): 두 주 × 일곱 칸 · 칸 바로 아래로 펼쳐지는 고르기 판 · 고른 날 상세.
import { useEffect, useRef, useState } from "react";
import type { DayCell, TrainWeekApi, WeekView } from "@/lib/train-week/types";
import { PcCell } from "./PcCell";
import { PcDay } from "./PcDay";
import { Ic } from "./icons";
import { PcPicker } from "./PcPicker";

export function PcPlan({ api, day, onDay }: { api: TrainWeekApi; day: string | null; onDay: (date: string) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const closed = useRef<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // 판이 닫히면 초점은 누른 ＋ 로. 빈 칸에 담아 그 ＋ 가 없어졌으면 담은 훈련 이름으로.
  useEffect(() => {
    if (pick !== null || closed.current === null) return;
    const back = opener.current?.isConnected ? opener.current : box.current?.querySelector<HTMLElement>(`[data-date="${closed.current}"] .twp-name`);
    closed.current = null;
    back?.focus();
  }, [pick]);
  const cells = api.weeks.flatMap((week) => week.cells);
  const shown = cells.find((cell) => cell.date === day && !cell.empty)
    ?? cells.find((cell) => cell.isToday && !cell.empty)
    ?? cells.find((cell) => !cell.isPast && !cell.empty)
    ?? null;
  const open = (cell: DayCell, button: HTMLElement) => {
    opener.current = button;
    setPick((prev) => (prev === cell.date ? null : cell.date));
  };
  const close = () => {
    closed.current = pick;
    setPick(null);
  };
  return (
    <div ref={box} className="twp-plan">
      {api.weeks.map((week, index) => {
        const column = week.cells.findIndex((cell) => cell.date === pick && cell.canEdit);
        return (
          <section key={week.sunday} className="twp-week" aria-label={`${week.title} ${week.range}`}>
            <WeekHead api={api} week={week} arrows={index === 0} />
            <div className="twp-days">
              {week.cells.map((cell) => (
                <PcCell key={cell.date} api={api} cell={cell} on={shown?.date === cell.date} picking={pick === cell.date} onPick={() => onDay(cell.date)} onAdd={(button) => open(cell, button)} />
              ))}
            </div>
            {column >= 0 && <PcPicker key={pick} api={api} cell={week.cells[column]} column={column} onClose={close} />}
          </section>
        );
      })}
      <PcDay api={api} cell={shown} />
    </div>
  );
}

function WeekHead({ api, week, arrows }: { api: TrainWeekApi; week: WeekView; arrows: boolean }) {
  return (
    <div className="twp-week-head">
      <h2>{week.title}</h2>
      <span className="twp-range">{week.range}</span>
      {week.sum && <span className="twp-sum">{week.sum}</span>}
      <span className="twp-week-do">
        {week.canFill && <button type="button" className="twp-btn twp-btn--navy" onClick={() => api.fillWeek(week.sunday)}>내 기록에 맞게 채우기 · 주 {api.record.perWeek}번</button>}
        {week.canFill && week.canCopy && <button type="button" className="twp-btn" onClick={() => api.copyLastWeek(week.sunday)}>{week.copyName}</button>}
        {/* 두 주가 늘 다 보이니 이번 주에서는 ▶ 를 못 눌러요(셋째 주는 담을 수 없는 빈 칸뿐). */}
        {arrows && (
          <>
            <button type="button" className="twp-round" aria-label="한 주 앞으로" disabled={!api.canPrevWeek} onClick={() => api.shiftWeek(-1)}><Ic name="left" /></button>
            <button type="button" className="twp-round" aria-label="한 주 뒤로" disabled={api.weekOffset >= 0} onClick={() => api.shiftWeek(1)}><Ic name="right" /></button>
          </>
        )}
      </span>
    </div>
  );
}
