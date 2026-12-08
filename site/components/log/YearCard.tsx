"use client";
// 두 조각(§49, §52 11-5): part="year" 올해 12달 막대(분석 칸 맨 위) · part="month" 고른 달 달력 + 그달 훈련 나눔(목록 칸).
// 고른 달은 기록 화면 전체의 기준이다(§49): 막대를 누르면 그 달 목록으로 간다(LogScreen 이 가진 값).
// 달력은 일요일부터, 토요일 파랑·일요일 빨강(§48 1절). 월 목표 점선은 회원이 적은 목표가 있을 때만 그린다(근거 없는 숫자 없음).
// 자료는 data/log 의 한 벌(LOG_ALL)에서 나온 logView — 막대·달력·요약·목록이 같은 숫자.
import { useMemo, useRef, type KeyboardEvent } from "react";
import { A } from "@/components/ui";
import { RUN_TYPES, logView, type LogView, type RunType } from "@/data/log";
import { WEEKDAYS_SUN, sundayIndex } from "@/lib/dates";
import { usePreviewClock } from "@/lib/use-preview-clock";

const kmText = (km: number) => km.toFixed(1);
const pad = (n: number) => String(n).padStart(2, "0");
/** 훈련 나눔 순서와 이름(훈련 화면과 같은 이름). */
const TYPE_ORDER: { key: RunType; name: string }[] = [
  { key: "easy", name: RUN_TYPES.easy }, { key: "tempo", name: "템포런" }, { key: "long", name: RUN_TYPES.long },
  { key: "recovery", name: RUN_TYPES.recovery }, { key: "test", name: RUN_TYPES.test },
];

type Month = { m: number; key: string; km: number; runs: number; gyms: number; pace: string; future: boolean };

function yearModel(L: LogView) {
  const year = L.frame.year;
  const todayMonth = +L.clock.today.slice(5, 7);
  const months: Month[] = Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${pad(i + 1)}`;
    const s = L.monthStats(key);
    return { m: i + 1, key, km: s.km, runs: s.runs, gyms: s.gyms, pace: s.pace, future: i + 1 > todayMonth };
  });
  return { year, todayMonth, months, yearKm: months.reduce((s, m) => s + m.km, 0), yearRuns: months.reduce((s, m) => s + m.runs, 0) };
}

export function YearCard({ part, monthKey, onMonth, goalKm, onPickRun }: { part: "year" | "month"; monthKey: string; onMonth: (key: string) => void; goalKm: number | null; onPickRun: (id: string) => void }) {
  const L = logView(usePreviewClock());
  const { year, todayMonth, months, yearKm, yearRuns } = useMemo(() => yearModel(L), [L]);
  const barsRef = useRef<HTMLDivElement>(null);
  const month = +monthKey.slice(5, 7);
  const sel = months[month - 1];
  const stats = L.monthStats(monthKey);
  const maxKm = Math.max(...months.map((m) => m.km), goalKm ?? 0, 1);
  const { cum, isoOfDay } = L.frame;
  const first = cum[month - 1];
  const last = cum[month] - 1;
  const lead = sundayIndex(isoOfDay(first));
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: last - first + 1 }, (_, i) => first + i)];
  const runOn = (day: number) => L.runs.filter((r) => L.frame.dayOf(r.date) === day);
  let longest: { day: number; km: number } | null = null;
  for (let d = first; d <= Math.min(last, L.todayDay); d += 1) if (L.daily[d] > 0 && (!longest || L.daily[d] > longest.km)) longest = { day: d, km: L.daily[d] };
  const longestRun = longest ? runOn(longest.day).sort((a, b) => b.km - a.km)[0] : undefined;
  const planned = L.runs.filter((r) => r.date.startsWith(monthKey) && r.plan).length;
  const tip = (m: Month) => [`${m.m}월`, `${kmText(m.km)}km`, `${m.runs}회`, m.runs ? `평균 ${m.pace}/km` : "", m.gyms ? `헬스 ${m.gyms}회` : ""].filter(Boolean).join(" · ");

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, m: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const past = months.filter((x) => !x.future).map((x) => x.m);
    const next = event.key === "ArrowRight" ? past.find((x) => x > m) : [...past].reverse().find((x) => x < m);
    if (!next) return;
    onMonth(months[next - 1].key);
    barsRef.current?.querySelector<HTMLButtonElement>(`[data-m="${next}"]`)?.focus();
  };

  if (part === "year") return (
    <section className="ui-card lg-year" aria-labelledby="lg-year-title">
      <div className="lg-year-head">
        <h2 id="lg-year-title">{year}년 달린 거리</h2>
        <p><span>합계 <b className="num">{Math.round(yearKm).toLocaleString("ko-KR")}</b>km · {yearRuns}회</span></p>
      </div>
      <div className="lg-bars12" ref={barsRef} role="group" aria-label="달마다 달린 거리 · 누르면 그달 기록으로">
        {goalKm && <div className="lg-goal" style={{ bottom: `calc(var(--lab) + var(--bar) * ${(goalKm / maxKm).toFixed(4)})` }} aria-hidden="true" />}
        {goalKm && <span className="lg-goal-lab" style={{ bottom: `calc(var(--lab) + var(--bar) * ${(goalKm / maxKm).toFixed(4)} + 3px)` }} aria-hidden="true"><span className="long">월 </span>목표 {goalKm}<span className="long">km</span></span>}
        {months.map((m) => (
          <button
            key={m.m}
            type="button"
            data-m={m.m}
            className="lg-mbar"
            data-now={m.m === todayMonth || undefined}
            data-future={m.future || undefined}
            aria-pressed={m.m === month}
            aria-label={m.future ? `${m.m}월 아직 오지 않은 달` : `${m.m}월 ${kmText(m.km)}킬로미터, ${m.runs}회`}
            disabled={m.future}
            onClick={() => onMonth(m.key)}
            onKeyDown={(event) => onKey(event, m.m)}
          >
            <span className="lg-mbar-col" aria-hidden="true">
              {!m.future && m.km > 0 && <span className="lg-mbar-km num">{Math.round(m.km)}</span>}
              <i style={{ height: `${((m.km / maxKm) * 100).toFixed(1)}%` }} />
            </span>
            <span className="lg-mbar-lab" aria-hidden="true"><span className="long">{m.m}월</span><span className="short">{m.m}</span></span>
            {!m.future && <span className="lg-mbar-tip" aria-hidden="true">{tip(m)}</span>}
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <section className="ui-card lg-year" data-part="month" aria-label={`${month}월 달력과 훈련 나눔`}>
      <div className="lg-month">
        <div className="lg-cal">
          <h3>{month}월 달력</h3>
          <table className="lg-cal-grid">
            <caption className="sr-only">{month}월 달력</caption>
            <thead><tr>{WEEKDAYS_SUN.map((w, i) => <th key={w} scope="col" className="lg-cal-wd" data-dow={i === 0 ? "sun" : i === 6 ? "sat" : undefined}>{w}</th>)}</tr></thead>
            <tbody>
              {Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) => (
                <tr key={row}>
                  {Array.from({ length: 7 }, (_, col) => {
                    const day = cells[row * 7 + col];
                    if (day == null) return <td key={col} className="lg-cal-cell" />;
                    const d = day - first + 1;
                    const km = day <= L.todayDay ? L.daily[day] : 0;
                    const gym = day <= L.todayDay && L.dailyGym[day] === "1";
                    const run = km > 0 ? runOn(day)[0] : undefined;
                    const state = day > L.todayDay ? "future" : km > 0 ? "run" : "rest";
                    const label = `${month}월 ${d}일${km > 0 ? ` · 러닝 ${kmText(km)}km${run ? ` · ${run.time} · ${run.pace}/km` : ""}` : ""}${gym ? " · 헬스" : ""}${day === L.todayDay ? " · 오늘" : ""}`;
                    const inner = <><b className="lg-cal-d">{d}</b>{gym && <i className="lg-cal-gym" aria-hidden="true" />}</>;
                    const common = { className: "lg-cal-day", "data-s": state, "data-dow": col === 0 ? "sun" : col === 6 ? "sat" : undefined, "data-today": day === L.todayDay || undefined, title: label };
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
          <h3 className="lg-msum-t">{month}월 훈련 나눔</h3>
          {sel.runs + sel.gyms === 0 ? (
            <p className="lg-msum-none">{month}월에는 기록이 없어요</p>
          ) : (
            <>
              <div className="lg-mix" role="img" aria-label={`${month}월 훈련: ${TYPE_ORDER.filter((t) => stats.types[t.key]).map((t) => `${t.name} ${stats.types[t.key]}회`).concat(stats.gyms ? [`헬스 ${stats.gyms}회`] : []).join(", ")}`}>
                {TYPE_ORDER.filter((t) => stats.types[t.key]).map((t) => <span key={t.key} data-t={t.key} style={{ flexGrow: stats.types[t.key] }} />)}
                {stats.gyms > 0 && <span data-t="gym" style={{ flexGrow: stats.gyms }} />}
              </div>
              <ul className="lg-mix-key">
                {TYPE_ORDER.filter((t) => stats.types[t.key]).map((t) => <li key={t.key}><i className="lg-dot" data-t={t.key} aria-hidden="true" />{t.name}<b className="num">{stats.types[t.key]}회</b></li>)}
                {stats.gyms > 0 && <li><i className="lg-dot" data-t="gym" aria-hidden="true" />헬스<b className="num">{stats.gyms}회</b></li>}
              </ul>
              {planned > 0 && <p className="lg-msum-plan">플랜대로 달린 날 <b className="num">{planned}</b>일</p>}
              {longest && (
                <p className="lg-msum-long">
                  <span>가장 길게 달린 날</span>
                  {longestRun?.detail
                    ? <A href={`/log/${longestRun.detail}/`}>{month}월 {longest.day - first + 1}일 · <b className="num">{kmText(longest.km)}</b>km</A>
                    : longestRun
                      ? <button type="button" onClick={() => onPickRun(longestRun.id)}>{month}월 {longest.day - first + 1}일 · <b className="num">{kmText(longest.km)}</b>km</button>
                      : <b>{month}월 {longest.day - first + 1}일 · <span className="num">{kmText(longest.km)}</span>km</b>}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
