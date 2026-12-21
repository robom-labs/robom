"use client";
// 내 플랜(모바일, 시안 2판 TrainA): 이번 주 → 오늘 카드(트랙 고리 · 분 · 이름 · [시작]) → 남은 날 한 줄씩(월요일부터) → 다음 주(접힘).
// 빈 날 ＋ → 고르기 판(여덟 칸). 넣으면 아래에 「○○를 넣었어요 되돌리기」.
import { useState } from "react";
import { IconCheck } from "@/components/icons";
import { A } from "@/components/ui/A";
import type { DayCell, Tone, TrainWeekApi } from "@/lib/train-week/types";
import { BottomSheet } from "./BottomSheet";
import { gymOf } from "./model";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const day = (date: string) => { const [y, m, d] = date.split("-").map(Number); return new Date(y, m - 1, d); };

/** 트랙 고리(경기장 모양). big = 오늘 카드. */
export function Track({ tone, w = 44, big = false, label }: { tone: Tone; w?: number; big?: boolean; label?: React.ReactNode }) {
  const h = Math.round(w * 0.5);
  const sw = big ? 12 : 3.4;
  const dash = tone === "interval" ? `${w * 0.09} ${w * 0.05}` : tone === "tempo" || tone === "lsd" ? `${w * 0.16} ${w * 0.04}` : undefined;
  if (tone === "strength") {
    return (
      <span className="t3-gym" data-big={big || undefined} style={{ width: w, height: h }} aria-hidden="true">
        {big && label != null && <span className="t3-track-in">{label}</span>}
        <svg width={big ? h * 0.36 : h * 0.8} height={big ? h * 0.36 : h * 0.8} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" /></svg>
      </span>
    );
  }
  return (
    <span className="t3-track" style={{ width: w, height: h }} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={(h - sw) / 2} fill={big ? `var(--t-${tone}-tint)` : "none"} stroke={`var(--t-${tone})`} strokeWidth={sw} strokeDasharray={dash} />
        <path d={`M${w / 2} ${h - sw * 1.1} V${h}`} stroke="var(--navy)" strokeWidth={big ? 3 : 1.6} />
      </svg>
      {label != null && <span className="t3-track-in">{label}</span>}
    </span>
  );
}

/** 오늘 주(월~일)와 다음 주. 값은 일요일부터 두 주씩 와요. */
function mondayWeeks(api: TrainWeekApi) {
  const [a, b] = api.weeks;
  if (!a) return { now: [] as DayCell[], next: [] as DayCell[] };
  const sunday = a.cells[0]?.isToday;
  if (sunday) return { now: [a.cells[0]], next: [...a.cells.slice(1), ...(b ? [b.cells[0]] : [])] };
  return { now: [...a.cells.slice(1), ...(b ? [b.cells[0]] : [])], next: b ? b.cells.slice(1) : [] };
}

const amount = (cell: DayCell) => {
  const run = cell.run?.item;
  if (run && run.km && (run.tone === "lsd" || run.tone === "easy") && run.km >= 8) return `${Math.round(run.km)}km`;
  return `${cell.min}분`;
};
const toneOf = (cell: DayCell): Tone => cell.run?.item.tone ?? (cell.gyms.length ? "strength" : "rest");
/** 줄 이름은 짧은 이름(이지런 · 지속주 · LSD …). 분은 오른쪽 양에. */
const nameOf = (cell: DayCell) => cell.run?.item.tagName || cell.run?.item.name || (cell.gyms.length ? "근력" : "");

export function PlanV3({ api, onPick }: { api: TrainWeekApi; onPick: (date: string) => void }) {
  const [open, setOpen] = useState(false);
  const { now, next } = mondayWeeks(api);
  const today = now.find((cell) => cell.isToday) ?? null;
  const rest = now.filter((cell) => !cell.isToday);
  const view = api.todayView;
  const week = api.weeks[0];
  return (
    <section className="t3p" aria-label="이번 주">
      <p className="t3p-cap">이번 주</p>
      {week?.canFill && <button type="button" className="t3p-fill" onClick={() => api.fillWeek(week.sunday)}>내 기록에 맞게 채우기</button>}
      {today && (
        <div className="t3p-today">
          <p className="t3p-today-d"><b>오늘</b> {DAYS[day(today.date).getDay()]} {day(today.date).getDate()}</p>
          {today.empty ? (
            <button type="button" className="t3p-today-add" onClick={() => onPick(today.date)}><span className="t3p-plus" aria-hidden="true">+</span>오늘 훈련 넣기</button>
          ) : (
            <div className="t3p-today-in">
              <button type="button" className="t3p-ring" onClick={() => today.run ? api.select({ kind: "run", item: today.run.item, date: today.date }) : today.gyms[0] && api.select({ kind: "gym", item: gymOf(api, today.gyms[0]), date: today.date })} aria-label={`${nameOf(today)} ${today.min}분 자세히`}>
                <Track tone={toneOf(today)} w={156} big label={<><b className="num">{today.min}</b><small>분</small></>} />
              </button>
              <div className="t3p-today-r">
                <b>{nameOf(today)}{today.gyms.length > 0 && today.run ? <small> + 근력</small> : null}</b>
                {view.done
                  ? <span className="t3p-done"><IconCheck size={18} strokeWidth={2.6} />완료</span>
                  : <A className="t3p-go" href={view.startHref}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" /></svg>시작</A>}
              </div>
            </div>
          )}
        </div>
      )}
      <ol className="t3p-days">{rest.map((cell) => <Row key={cell.date} api={api} cell={cell} onPick={onPick} />)}</ol>
      {next.length > 0 && (
        <>
          <button type="button" className="t3p-next" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>다음 주</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined }}><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {open && <ol className="t3p-days">{next.map((cell) => <Row key={cell.date} api={api} cell={cell} onPick={onPick} />)}</ol>}
        </>
      )}
    </section>
  );
}

function Row({ api, cell, onPick }: { api: TrainWeekApi; cell: DayCell; onPick: (date: string) => void }) {
  const d = day(cell.date);
  const date = <span className="t3p-date"><b>{DAYS[d.getDay()]}</b><span>{d.getDate()}</span></span>;
  if (cell.empty) {
    return (
      <li className="t3p-row" data-past={cell.isPast || undefined}>
        {date}
        <span className="t3p-rest">{cell.log || (cell.state === "done" ? "완료" : "쉼")}</span>
        {cell.canEdit && <button type="button" className="t3p-add" onClick={() => onPick(cell.date)} aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일 훈련 넣기`}>+</button>}
      </li>
    );
  }
  const open = () => (cell.run ? api.select({ kind: "run", item: cell.run.item, date: cell.date }) : cell.gyms[0] && api.select({ kind: "gym", item: gymOf(api, cell.gyms[0]), date: cell.date }));
  return (
    <li className="t3p-row" data-past={cell.isPast || undefined}>
      <button type="button" className="t3p-row-in" onClick={open}>
        {date}
        <Track tone={toneOf(cell)} />
        <b className="t3p-name">{nameOf(cell)}{cell.run && cell.gyms.length > 0 ? <small> + 근력</small> : null}</b>
        {cell.state === "done" ? <span className="t3p-ok"><IconCheck size={16} strokeWidth={2.6} /></span> : <span className="t3p-amt">{amount(cell)}</span>}
      </button>
    </li>
  );
}

/** 빈 날 ＋ → 여덟 칸(러닝 종류 + 근력 + 쉼). 근력은 근력 목록으로. */
export function PickTiles({ api, date, onClose, onGym, onPut }: { api: TrainWeekApi; date: string; onClose: () => void; onGym: () => void; onPut: (name: string) => void }) {
  const d = day(date);
  const seen = new Set<string>();
  const runs = api.menu.filter((item) => { const key = item.tagName || item.name; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 6);
  return (
    <BottomSheet title={`${DAYS[d.getDay()]}요일 ${d.getDate()}`} onClose={onClose} anchor={date}>
      <div className="t3p-tiles">
        {runs.map((item) => (
          <button key={item.key} type="button" className="t3p-tile" onClick={() => { api.put({ kind: "run", item }, date); onPut(item.tagName || item.name); onClose(); }}>
            <Track tone={item.tone} w={40} /><span>{item.tagName || item.name}</span>
          </button>
        ))}
        <button type="button" className="t3p-tile" onClick={onGym}><Track tone="strength" w={40} /><span>근력</span></button>
        <button type="button" className="t3p-tile" onClick={onClose}>
          <span className="t3p-moon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg></span><span>쉼</span>
        </button>
      </div>
    </BottomSheet>
  );
}
