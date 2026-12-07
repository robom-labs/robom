"use client";
// "올해 달린 거리"(24판 §40, MASTER_PLAN §4-2, 조사 R6): 12달 막대 + 고른 달 달력 + 그달 요약. 한 해 네모 격자(53주×7일)를 대신한다.
// 막대는 진짜 버튼(←→ 로 옮기고 누르면 그달), 올리거나 초점이 가면 말풍선. 달린 날은 코랄 동그라미 한 가지 크기, 헬스는 남색 점, 오늘은 남색 테.
// 색은 코랄 3단계 + 남색만(파란색 없음). 자료는 예시 러너 피리(미리 보기).
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { IconChevronLeft, IconChevronRight } from "@/components/icons";
import { A } from "@/components/ui";
import { LOG_YEAR_GOAL_KM, WEEKDAYS, clock, logView, toSec, type LogView } from "@/data/log";
import { usePreviewClock } from "@/lib/use-preview-clock";

/** 월 목표: 올해 목표 거리 ÷ 12(목표가 있을 때만 점선). */
const MONTH_GOAL: number | null = LOG_YEAR_GOAL_KM ? Math.round(LOG_YEAR_GOAL_KM / 12) : null;
type Month = { m: number; km: number; runs: number; gyms: number; sec: number; future: boolean };
const kmText = (km: number) => km.toFixed(1);

/** 그날의 한 해(진짜 오늘의 해, 미리 보기 시계로 민 기록 — data/log 의 logView). */
function yearModel(L: LogView) {
  const { cum: CUM, dayOf, monthDayOf, weekdayOf } = L.frame;
  const TODAY_DAY = L.todayDay;
  const DAILY_KM = L.daily;
  const DAILY_GYM = L.dailyGym;
  const LOG_YEAR = L.frame.year;
  const TODAY_MONTH = monthDayOf(TODAY_DAY)[0];
  const RUNS = L.runs;

  const MONTHS: Month[] = Array.from({ length: 12 }, (_, i) => {
    const a = CUM[i];
    const b = Math.min(CUM[i + 1], TODAY_DAY + 1);
    const days = a <= TODAY_DAY ? DAILY_KM.slice(a, b) : [];
    const timed = RUNS.filter((r) => monthDayOf(dayOf(r.date))[0] === i + 1);
    const km = days.reduce((s, v) => s + v, 0);
    return { m: i + 1, km, runs: days.filter((v) => v > 0).length, gyms: DAILY_GYM.slice(a, b).split("").filter((c) => c === "1").length, sec: timed.length === days.filter((v) => v > 0).length ? timed.reduce((s, r) => s + toSec(r.time), 0) : 0, future: a > TODAY_DAY };
  });
  const YEAR_KM = MONTHS.reduce((s, m) => s + m.km, 0);
  const MAX_KM = Math.max(...MONTHS.map((m) => m.km), MONTH_GOAL ?? 0);
  const tipOf = (m: Month) => [`${m.m}월`, `${kmText(m.km)}km`, `${m.runs}회`, m.sec && m.km ? `평균 ${clock(m.sec / m.km)}/km` : "", m.gyms ? `헬스 ${m.gyms}회` : ""].filter(Boolean).join(" · ");

  function compareText(m: Month) {
    if (m.m === 1) return null;
    const prev = MONTHS[m.m - 2];
    if (m.m === TODAY_MONTH) {
      // 이번 달: 지난달 같은 날까지와 견준다.
      const upto = TODAY_DAY - CUM[m.m - 1];
      const before = DAILY_KM.slice(CUM[m.m - 2], CUM[m.m - 2] + upto + 1).reduce((s, v) => s + v, 0);
      const diff = m.km - before;
      return { label: "지난달 같은 때보다", diff };
    }
    return { label: `${prev.m}월보다`, diff: m.km - prev.km };
  }
  return { CUM, dayOf, monthDayOf, weekdayOf, TODAY_DAY, DAILY_KM, DAILY_GYM, LOG_YEAR, TODAY_MONTH, RUNS, MONTHS, YEAR_KM, MAX_KM, tipOf, compareText };
}

export function YearCard({ onPickRun }: { onPickRun: (id: string) => void }) {
  const L = logView(usePreviewClock());
  const { CUM, dayOf, weekdayOf, TODAY_DAY, DAILY_KM, DAILY_GYM, LOG_YEAR, TODAY_MONTH, RUNS, MONTHS, YEAR_KM, MAX_KM, tipOf, compareText } = useMemo(() => yearModel(L), [L]);
  const [month, setMonth] = useState(TODAY_MONTH);
  const barsRef = useRef<HTMLDivElement>(null);
  const sel = MONTHS[month - 1];
  const cmp = compareText(sel);
  const first = CUM[month - 1];
  const last = CUM[month] - 1;
  const lead = weekdayOf(first);
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: last - first + 1 }, (_, i) => first + i)];
  let longest: { day: number; km: number } | null = null;
  for (let d = first; d <= Math.min(last, TODAY_DAY); d += 1) if (DAILY_KM[d] > 0 && (!longest || DAILY_KM[d] > longest.km)) longest = { day: d, km: DAILY_KM[d] };
  const longestRun = longest ? RUNS.find((r) => dayOf(r.date) === longest!.day) : undefined;
  const goalRatio = MONTH_GOAL ? Math.min(1, sel.km / MONTH_GOAL) : 0;

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, m: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const past = MONTHS.filter((x) => !x.future).map((x) => x.m);
    const next = event.key === "ArrowRight" ? past.find((x) => x > m) : [...past].reverse().find((x) => x < m);
    if (!next) return;
    setMonth(next);
    barsRef.current?.querySelector<HTMLButtonElement>(`[data-m="${next}"]`)?.focus();
  };

  return (
    <section className="ui-card lg-year" aria-labelledby="lg-year-title">
      <div className="lg-year-head">
        <h2 id="lg-year-title">올해 달린 거리</h2>
        <p><span className="lg-year-nav">
          {/* 해 바꾸기 ‹ 2026 ›(§4-2, 보드 PcHistory): 기록이 있는 해만 누름. 지금 자료는 올해뿐이라 둘 다 꺼 둠(보드와 같게). */}
          <button type="button" className="lg-year-a" disabled aria-label={`${LOG_YEAR - 1}년 (기록 없음)`} title={`${LOG_YEAR - 1}년 기록 없음`}><IconChevronLeft size={16} /></button>
          <span className="lg-year-y">{LOG_YEAR}</span>
          <button type="button" className="lg-year-a" disabled aria-label={`${LOG_YEAR + 1}년 (아직 안 옴)`}><IconChevronRight size={16} /></button>
        </span><span>합계 <b className="num">{Math.round(YEAR_KM).toLocaleString("ko-KR")}</b>km</span></p>
      </div>
      <div className="lg-bars12" ref={barsRef} role="group" aria-label="달마다 달린 거리">
        {MONTH_GOAL && <div className="lg-goal" style={{ bottom: `calc(var(--lab) + var(--bar) * ${(MONTH_GOAL / MAX_KM).toFixed(4)})` }} aria-hidden="true" />}
        {MONTH_GOAL && <span className="lg-goal-lab" style={{ bottom: `calc(var(--lab) + var(--bar) * ${(MONTH_GOAL / MAX_KM).toFixed(4)} + 3px)` }} aria-hidden="true"><span className="long">월 </span>목표 {MONTH_GOAL}<span className="long">km</span></span>}
        {MONTHS.map((m) => (
          <button
            key={m.m}
            type="button"
            data-m={m.m}
            className="lg-mbar"
            data-now={m.m === TODAY_MONTH || undefined}
            data-future={m.future || undefined}
            aria-pressed={m.m === month}
            aria-label={m.future ? `${m.m}월 아직 오지 않은 달` : `${m.m}월 ${kmText(m.km)}킬로미터, ${m.runs}회`}
            disabled={m.future}
            onClick={() => setMonth(m.m)}
            onKeyDown={(event) => onKey(event, m.m)}
          >
            <span className="lg-mbar-col" aria-hidden="true">
              {!m.future && m.km > 0 && <span className="lg-mbar-km num">{Math.round(m.km)}</span>}
              <i style={{ height: `${((m.km / MAX_KM) * 100).toFixed(1)}%` }} />
            </span>
            <span className="lg-mbar-lab" aria-hidden="true"><span className="long">{m.m}월</span><span className="short">{m.m}</span></span>
            {!m.future && <span className="lg-mbar-tip" aria-hidden="true">{tipOf(m)}</span>}
          </button>
        ))}
      </div>

      <div className="lg-month">
        <div className="lg-cal">
          <h3>{month}월 기록</h3>
          <table className="lg-cal-grid">
            <caption className="sr-only">{month}월 달력</caption>
            <thead><tr>{WEEKDAYS.map((w) => <th key={w} scope="col" className="lg-cal-wd">{w}</th>)}</tr></thead>
            <tbody>
              {Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) => (
                <tr key={row}>
                  {Array.from({ length: 7 }, (_, col) => {
                    const day = cells[row * 7 + col];
                    if (day == null) return <td key={col} className="lg-cal-cell" />;
                    const d = day - first + 1;
                    const km = day <= TODAY_DAY ? DAILY_KM[day] : 0;
                    const gym = day <= TODAY_DAY && DAILY_GYM[day] === "1";
                    const run = km > 0 ? RUNS.find((r) => dayOf(r.date) === day) : undefined;
                    const state = day > TODAY_DAY ? "future" : km > 0 ? "run" : "rest";
                    const label = `${month}월 ${d}일${km > 0 ? ` · 러닝 ${kmText(km)}km${run ? ` · ${run.time} · ${run.pace}/km` : ""}` : ""}${gym ? " · 헬스" : ""}${day === TODAY_DAY ? " · 오늘" : ""}`;
                    const inner = <><b className="lg-cal-d">{d}</b>{gym && <i className="lg-cal-gym" aria-hidden="true" />}</>;
                    const common = { className: "lg-cal-day", "data-s": state, "data-today": day === TODAY_DAY || undefined, title: label };
                    return (
                      <td key={col} className="lg-cal-cell">
                        {run?.detail ? <A href={`/log/${run.detail}/`} aria-label={label} {...common}>{inner}</A>
                          : run ? <button type="button" aria-label={label} {...common} onClick={() => onPickRun(run.id)}>{inner}</button>
                            : <span {...common}>{inner}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="lg-cal-key" aria-label="달력 보는 법">
            <li><i className="k-run" />달린 날</li>
            <li><i className="k-gym" />헬스</li>
            <li><i className="k-today" />오늘</li>
          </ul>
        </div>

        <div className="lg-msum" aria-live="polite">
          <p className="lg-msum-t">{month}월 · 달린 날 <b>{sel.runs}일</b> · 헬스 <b>{sel.gyms}일</b></p>
          <p className="lg-msum-km"><span>{month === TODAY_MONTH ? "지금까지" : "한 달"}</span><b className="num">{kmText(sel.km)}</b><small>km</small></p>
          {cmp && <p className="lg-msum-cmp" data-up={cmp.diff >= 0 || undefined}>{cmp.label} <b>{cmp.diff >= 0 ? "+" : "−"}{kmText(Math.abs(cmp.diff))}km</b></p>}
          {MONTH_GOAL && (
            <div className="lg-msum-goal">
              <p><span>월 목표 {MONTH_GOAL}km</span><b>{Math.round(goalRatio * 100)}%</b></p>
              <div className="lg-msum-bar" role="img" aria-label={`월 목표 ${MONTH_GOAL}km 중 ${kmText(sel.km)}km`}><span style={{ width: `${(goalRatio * 100).toFixed(1)}%` }} /></div>
            </div>
          )}
          {longest && (
            <p className="lg-msum-long">
              <span>가장 길게 달린 날</span>
              {longestRun?.detail
                ? <A href={`/log/${longestRun.detail}/`}>{month}월 {longest.day - first + 1}일 · <b className="num">{kmText(longest.km)}</b>km</A>
                : <b>{month}월 {longest.day - first + 1}일 · <span className="num">{kmText(longest.km)}</span>km</b>}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
