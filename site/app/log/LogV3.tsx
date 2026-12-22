"use client";
// 기록(시안 2판 LogA): [달린 날 | 최고 기록] 칸 · 달 넘기기 · 그달 큰 km · 월요일부터 달력(한 날 = 색 동그라미, 오늘 = 테두리) · 색 설명 · 최근 줄.
import { useState } from "react";
import type { LogCard } from "@/lib/records/merge";
import { CHIP_LABEL, chipOf, monthCells, monthSummary, type KindChip } from "@/lib/records/screen";

const WEEK_MON = ["월", "화", "수", "목", "금", "토", "일"];
const DAY_OF = ["일", "월", "화", "수", "목", "금", "토"];
const shiftMonth = (key: string, by: number) => {
  const [y, m] = key.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, "0")}`;
};
const Chev = ({ left }: { left?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>;

export function LogSeg({ on, onChange }: { on: "days" | "best"; onChange: (next: "days" | "best") => void }) {
  return (
    <div className="l3-seg" role="group" aria-label="기록 보기">
      <button type="button" aria-pressed={on === "days"} onClick={() => onChange("days")}>달린 날</button>
      <button type="button" aria-pressed={on === "best"} onClick={() => onChange("best")}>최고 기록</button>
    </div>
  );
}

export function LogMonth({ cards, today, onOpen }: { cards: readonly LogCard[]; today: string; onOpen: (card: LogCard) => void }) {
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const runs = cards.map((card) => card.run);
  const sun = monthCells(runs, month);
  const lead = sun.findIndex(Boolean);
  const cells = [...Array.from({ length: (lead + 6) % 7 }, () => null), ...sun.slice(lead)];
  const sum = monthSummary(runs, month);
  const kinds = (Object.keys(CHIP_LABEL) as Exclude<KindChip, "all">[]).filter((kind) => cells.some((cell) => cell?.chip === kind));
  const recent = cards.filter((card) => card.run.date.startsWith(`${month}-`)).sort((a, b) => b.run.date.localeCompare(a.run.date) || b.run.at - a.run.at);
  const first = runs.map((run) => run.date.slice(0, 7)).sort()[0] ?? thisMonth;
  return (
    <section className="l3-month" aria-label={`${Number(month.slice(5))}월 기록`}>
      <div className="l3-mhead">
        <h2>{`${Number(month.slice(5))}월`}{month.slice(0, 4) !== today.slice(0, 4) && <small>{month.slice(0, 4)}</small>}</h2>
        <button type="button" className="l3-arrow" aria-label="지난달" disabled={month <= first} onClick={() => setMonth(shiftMonth(month, -1))}><Chev left /></button>
        <button type="button" className="l3-arrow" aria-label="다음 달" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))}><Chev /></button>
      </div>
      <p className="l3-km"><b className="num">{sum.km.toFixed(1)}</b><span>km</span></p>
      <div className="l3-cal" role="grid" aria-label={`${Number(month.slice(5))}월 달린 날`}>
        <div className="l3-row" role="row">{WEEK_MON.map((day) => <span key={day} role="columnheader">{day}</span>)}</div>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) => (
          <div key={row} className="l3-row" role="row">
            {Array.from({ length: 7 }, (_, col) => {
              const cell = cells[row * 7 + col];
              if (!cell) return <span key={col} role="gridcell" />;
              const after = cell.date > today;
              return (
                <span key={col} role="gridcell" className="l3-day" data-kind={cell.chip ?? undefined} data-today={cell.date === today || undefined} data-after={after || undefined}
                  aria-label={cell.chip ? `${cell.day}일 ${CHIP_LABEL[cell.chip]}` : undefined}>{cell.day}</span>
              );
            })}
          </div>
        ))}
      </div>
      {kinds.length > 0 && (
        <ul className="l3-lgd" aria-label="색">
          {kinds.map((kind) => <li key={kind} data-kind={kind}>{CHIP_LABEL[kind]}</li>)}
        </ul>
      )}
      {recent.length > 0 && <>
        <h3 className="l3-lab">최근</h3>
        <ul className="l3-recent">
          {recent.map((card) => {
            const run = card.run;
            const kind = chipOf(run);
            const day = DAY_OF[new Date(`${run.date}T00:00:00Z`).getUTCDay()];
            return (
              <li key={run.id}>
                <button type="button" className="l3-line" data-kind={kind} onClick={() => onOpen(card)}>
                  <i aria-hidden="true" />
                  <b>{`${Number(run.date.slice(5, 7))}월 ${Number(run.date.slice(8, 10))}일 ${day}`}</b>
                  <small>{CHIP_LABEL[kind]}</small>
                  <span className="l3-line-km">{run.km > 0 ? <><b>{run.km.toFixed(1)}</b>km</> : null}</span>
                  <Chev />
                </button>
              </li>
            );
          })}
        </ul>
      </>}
    </section>
  );
}
