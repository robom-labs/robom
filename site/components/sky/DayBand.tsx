"use client";
// 오늘 2차(T2-W): 하루 하늘 띠 — 0~24시가 한 줄(판 Today "SKYBAND"). 해가 지나가는 하늘(그 동네 해 뜨고 지는 시각),
// 구름 · 비 · 눈, 좋은 때 깃발 1·2·3, 비 오는 때 아래 파란 줄, 지금 바늘. 누르거나 끌면(또는 화살표 키) 그 시각 풍선(점수 · 기온 · 바람 · 비).
// [숫자]를 누르면 3시간마다 줄(표가 아닌 줄 단추). 막대 그래프 · 표 · 그림 아래 풀이 글 없음. 계산은 lib/today-sky.
// 풍선은 띠 아래(알약 줄 · 기온 · 깃발 · 시간 글자를 덮지 않게). 카드 바깥 누름은 풍선만 닫음(고른 시각 · 옷차림은 그대로, 누른 것도 그대로 받힘).
// 고른 시각을 다시 누름: 풍선이 열려 있으면 고름 풀기, 닫혀 있으면 다시 열기(띠 · 알약 · [숫자] 줄 모두). Esc · Enter/Space 도 풀기.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { bandStops, flagsOf, isDark, numberRows, rainRuns, sunAt, type StripHour, type SunHours } from "@/lib/today-sky";
import type { Run } from "@/lib/today-model";
import { windText } from "@/lib/weather/kma-level";
import { Glyph, skyGlyph } from "./glyphs";
import "./day-band.css";

const pct = (hour: number) => `${((hour / 24) * 100).toFixed(3)}%`;
/** "오후 3시" (12시간제, 오늘 화면 다른 곳과 같은 말) */
const part = (hour: number) => (hour === 0 || hour === 24 ? "밤" : hour < 6 ? "새벽" : hour < 12 ? "오전" : hour === 12 ? "낮" : hour < 18 ? "오후" : hour < 21 ? "저녁" : "밤");
export const tipHour = (hour: number) => `${part(hour)} ${hour % 12 || 12}시`;
/** 깃발 알약 시각: "13~15시" · "9시"(한 시간) — 띠 눈금(0 · 6 · 12 · 18 · 24시)과 같은 24시간 말 */
const runText = (a: number, b: number) => (b - a <= 1 ? `${a}시` : `${a}~${b}시`);
const AXIS = [0, 6, 12, 18, 24];

/** 그 시각 값을 한 줄 말로(읽어 주기 · 줄 단추 이름). 값은 예보 그대로 반올림만. */
export const hourSay = (cell: StripHour) => `${tipHour(cell.hour)} ${cell.score}점 ${cell.word}, 기온 ${Math.round(cell.temp)}도, 바람 ${windText(cell, 1)}, 비 ${Math.round(cell.pop)}%`;

export function DayBand({ strip, sun, ranks, now, selected, onSelect, title, from }: {
  strip: StripHour[]; sun: SunHours; ranks: readonly Run[]; now: number | null; selected: number | null; onSelect: (hour: number | null) => void; title: string; from: number;
}) {
  const [numbers, setNumbers] = useState(false);
  const flags = flagsOf(ranks);
  const rains = rainRuns(strip);
  const at = (hour: number) => strip.find((cell) => cell.hour === hour) ?? null;
  const current = selected != null ? at(selected) : null;
  const focusHour = selected ?? (now != null ? Math.floor(now) : flags[0]?.a ?? 12);
  const focusCell = at(focusHour) ?? strip[0];
  const stops = bandStops(sun);
  const gradient = `linear-gradient(90deg, ${stops.map((stop) => `var(--sky-band-${stop.tone}) ${pct(stop.at)}`).join(", ")})`;
  const sunNow = now != null ? sunAt(now, sun) : null;
  const moonAt = Math.min(23.2, sun.set + 3.6);
  const temps = strip.length ? [strip.reduce((a, b) => (b.temp < a.temp ? b : a)), strip.reduce((a, b) => (b.temp > a.temp ? b : a))] : [];
  // 구름 · 비 · 눈: 같은 하늘이 이어지는 묶음마다 두 시간에 하나(그림이 빽빽하지 않게).
  const marks = strip.filter((cell, index) => {
    if (cell.cond === "clear") return false;
    let start = index;
    while (start > 0 && strip[start - 1].cond === cell.cond) start -= 1;
    return (index - start) % 2 === 0;
  });

  const [tip, setTip] = useState(true);
  const pick = (hour: number) => { setTip(true); onSelect(Math.max(0, Math.min(23, hour))); };
  const again = () => (tip ? onSelect(null) : setTip(true));
  // [숫자] 줄: 3시간마다 + 띠에서 고른 시각. 줄을 누를 때는 줄 목록이 그대로(누른 줄 위 칸이 빠지며 밀리지 않게) — 그때 있던 덧칸을 붙들어 둔다.
  const [pinned, setPinned] = useState<number | null>(null);
  const baseRows = numberRows(from, null);
  const extraRow = selected != null && !baseRows.includes(selected) ? selected : pinned;
  const hourOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(23, Math.floor(((event.clientX - box.left) / Math.max(1, box.width)) * 24)));
  };
  // 고른 시각을 다시 누르면(끌지 않고 뗄 때) 풀림. 끌어서 다른 시각으로 가면 그대로 고름.
  const press = useRef<{ hour: number; off: boolean } | null>(null);
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const hour = hourOf(event);
    press.current = { hour, off: hour === selected };
    if (hour !== selected) pick(hour);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!(event.buttons & 1)) return;
    const hour = hourOf(event);
    if (press.current?.off && hour === press.current.hour) return;
    if (press.current) press.current.off = false;
    pick(hour);
  };
  const onUp = () => { if (press.current?.off) again(); press.current = null; };
  // 카드 바깥 누름: 풍선만 닫음(풍선이 열려 있을 때만 들음 · 누른 것은 막지 않음). Esc: 고름 풀기(고른 시각이 있을 때만 들음).
  // pointerdown 이 아니라 click 에서 닫는다 — 누르는 사이에 풍선 줄이 빠지며 아래가 올라가면 뗀 자리가 달라져 누른 것이 안 받히므로.
  const card = useRef<HTMLElement>(null);
  const open = selected != null;
  const shown = open && tip;
  useEffect(() => {
    if (!shown) return;
    const away = (event: Event) => { if (!(event.target instanceof Node && card.current?.contains(event.target))) setTip(false); };
    document.addEventListener("click", away, true);
    return () => document.removeEventListener("click", away, true);
  }, [shown]);
  useEffect(() => {
    if (!open) return;
    const esc = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onSelect(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onSelect]);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -3, PageUp: 3 };
    if (event.key in step) { event.preventDefault(); pick(focusHour + step[event.key]); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (open) onSelect(null); else pick(focusHour); }
    else if (event.key === "Home") { event.preventDefault(); pick(0); }
    else if (event.key === "End") { event.preventDefault(); pick(23); }
  };
  const tipLeft: CSSProperties | undefined = current ? { left: `clamp(0px, calc(${pct(current.hour + 0.5)} - 108px), calc(100% - 216px))` } : undefined;

  return (
    <section ref={card} className="ui-card db" aria-labelledby="db-title">
      <div className="db-hd">
        <h2 id="db-title" className="ui-card-title td-bh">{title}</h2>
        <div className="db-seg" role="group" aria-label="보기">
          <button type="button" aria-pressed={!numbers} onClick={() => setNumbers(false)}>그림</button>
          <button type="button" aria-pressed={numbers} onClick={() => setNumbers(true)}>숫자</button>
        </div>
      </div>
      {(flags.length > 0 || rains.length > 0) && (
        <div className="db-pills">
          {flags.map((flag) => (
            <button key={flag.no} type="button" className="db-rank" data-no={flag.no} aria-pressed={selected != null && selected >= flag.a && selected < flag.b} onClick={() => (selected != null && selected >= flag.a && selected < flag.b ? again() : pick(flag.a))} aria-label={`${flag.no}등 ${tipHour(flag.a)}부터 평균 ${flag.avg}점`}>
              <b>{flag.no}</b>{runText(flag.a, flag.b)}
            </button>
          ))}
          {rains.slice(0, 1).map((run) => <span key={run.a} className="db-rain"><Glyph name="drop" size={14} />{run.b >= 24 && run.a > 0 ? `${run.a}시~` : runText(run.a, run.b)}</span>)}
        </div>
      )}

      <div className="db-wrap">
        <div
          className="db-band" role="slider" tabIndex={0}
          aria-label={`${title} 시간별 날씨`} aria-valuemin={0} aria-valuemax={23} aria-valuenow={focusHour} aria-valuetext={focusCell ? hourSay(focusCell) : undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp} onPointerCancel={() => { press.current = null; }}
          onKeyDown={onKey}
        >
          <div className="db-sky" style={{ backgroundImage: gradient }}>
            <svg className="db-arc" viewBox="0 0 2400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={`M${sun.rise * 100} 100 Q${((sun.rise + sun.set) / 2) * 100} -70 ${sun.set * 100} 100`} /></svg>
            {sunNow && <i className="db-sun" style={{ left: pct(now ?? 0), top: `${15 + 85 * sunNow.y}%` }} />}
            {!(at(Math.floor(moonAt))?.cond === "rain") && <i className="db-moon" style={{ left: pct(moonAt) }} />}
            {marks.map((cell) => <span key={cell.hour} className="db-mark" data-cond={cell.cond} data-dark={isDark(cell.hour + 0.5, sun) || undefined} style={{ left: pct(cell.hour + 0.5) }}><Glyph name={skyGlyph(cell.cond, false)} size={18} strokeWidth={2.2} /></span>)}
            {temps.map((cell, index) => <span key={index} className="db-temp num" data-dark={isDark(cell.hour + 0.5, sun) || undefined} style={{ left: pct(cell.hour + 0.5) }}>{Math.round(cell.temp)}°</span>)}
            {current && <i className="db-pick" style={{ left: pct(current.hour), width: pct(1) }} />}
          </div>
          <div className="db-ground">
            {rains.map((run) => <i key={run.a} className="db-wet" style={{ left: pct(run.a), width: pct(run.b - run.a) }} />)}
            {flags.map((flag) => <i key={flag.no} className="db-good" data-no={flag.no} style={{ left: pct(flag.a), width: pct(flag.b - flag.a) }} />)}
          </div>
          {flags.map((flag) => <span key={flag.no} className="db-flag" data-no={flag.no} style={{ left: pct(flag.at) }}><b>{flag.no}</b></span>)}
          {now != null && <i className="db-now" style={{ left: pct(now) }} />}
        </div>
        <p className="db-axis" aria-hidden="true">{AXIS.map((hour) => <span key={hour} style={{ left: pct(hour) }}>{hour}시</span>)}</p>
        {current && tip && (
          <div className="db-tipline" aria-hidden="true">
            <i className="db-tip-arrow" style={{ "--at": pct(current.hour + 0.5) } as CSSProperties} />
            <div className="db-tip" style={tipLeft}>
              <p><b>{tipHour(current.hour)}</b><span className="db-sc" data-level={current.level}>{current.score}점</span></p>
              <p><span className="num">{Math.round(current.temp)}°</span><span>바람 {windText(current)}</span><span>비 {Math.round(current.pop)}%</span></p>
            </div>
          </div>
        )}
      </div>

      {numbers && (
        <>
          <div className="db-rows">
            <p className="db-row db-row-hd" aria-hidden="true"><span>시각</span><span /><span>기온</span><span>바람</span><span>비</span><span>점수</span></p>
            {numberRows(from, extraRow).map((hour) => {
              const cell = at(hour);
              if (!cell) return null;
              return (
                <button key={hour} type="button" className="db-row" aria-pressed={selected === hour} onClick={() => { setPinned(extraRow); if (selected === hour) again(); else pick(hour); }} aria-label={hourSay(cell)}>
                  <b>{hour}시</b><Glyph name={skyGlyph(cell.cond, isDark(hour + 0.5, sun))} size={20} /><span className="num">{Math.round(cell.temp)}°</span><span>{windText(cell)}</span><span>{Math.round(cell.pop)}%</span><b className="num" data-level={cell.level}>{cell.score}</b>
                </button>
              );
            })}
          </div>
          <a className="db-wear" href="#td-wear-title"><Glyph name="thermo" size={18} />이 시각 옷차림 보기</a>
        </>
      )}
    </section>
  );
}
