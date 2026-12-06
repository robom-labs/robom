"use client";
// 기록 › 분석 탭(24판 PcHistory 분석 보기, LAYOUT_MAP §2 아래): 주간 거리 · 기록 예측(잰 거리 1개 무료) · 페이스 흐름 · 신발 누적 · 심박 구간 분석(프리미엄).
// 무료는 최근 4주 분석(24판 §0 표), 그보다 앞 주는 흐린 값 + "프리미엄" 칩으로 그 자리에 둔다.
import { useState } from "react";
import { IconChevronRight } from "@/components/icons";
import type { ReactNode } from "react";
import { A, PremiumChip } from "@/components/ui";
import { DAILY_KM, LOG_RUNS, RUN_TYPES, SHOES, TODAY_DAY, clock, dayOf, monthDayOf, shortDate, toSec, weekdayOf, type RunType } from "@/data/log";
import { previewRunner } from "@/data/preview-runner";

const FIRST_MONDAY = dayOf("2026-09-14");
const WEEKS = 12;
const FREE_WEEKS = 5; // 최근 4주 + 이번 주
const SCALE_KM = 36;
/** 이번 주(플랜 4주차) 계획 거리: 이지 6.0 + 템포 6.2 + 롱런 13.8 + 회복 4.3 */
const PLAN_KM = 30.3;
const THIS_MONDAY = TODAY_DAY - weekdayOf(TODAY_DAY);

type Week = { index: number; monday: number; km: number; runs: number; sec: number; locked: boolean; now: boolean };
const WEEK_LIST: Week[] = Array.from({ length: WEEKS }, (_, index) => {
  const monday = FIRST_MONDAY + index * 7;
  const days = DAILY_KM.slice(monday, monday + 7);
  const runs = LOG_RUNS.filter((r) => dayOf(r.date) >= monday && dayOf(r.date) < monday + 7);
  return { index, monday, km: days.reduce((s, v) => s + v, 0), runs: days.filter((v) => v > 0).length, sec: runs.reduce((s, r) => s + toSec(r.time), 0), locked: index < WEEKS - FREE_WEEKS, now: monday === THIS_MONDAY };
});
const AVG4 = WEEK_LIST.filter((w) => !w.locked && !w.now).reduce((s, w) => s + w.km, 0) / 4;
const md = (day: number) => { const [m, d] = monthDayOf(day); return `${m}.${d}`; };

// 페이스 흐름: 11월 2일 주 ~ 오늘
const X0 = dayOf("2026-11-02");
const X_SPAN = 34;
const P_FAST = 295;
const P_SLOW = 445;
const px = (day: number) => 12 + (74 * (day - X0)) / X_SPAN;
const py = (sec: number) => 6 + ((sec - P_FAST) / (P_SLOW - P_FAST)) * 82;
const TYPE_ORDER: RunType[] = ["easy", "tempo", "long", "recovery", "test"];

/** 흐린 값 + "프리미엄" 칩(화면 읽기에는 한 마디로 읽힌다). */
function Locked({ children }: { children: ReactNode }) {
  return <span className="ui-locked" role="img" aria-label="프리미엄에서 볼 수 있어요"><span className="ui-locked-value">{children}</span><PremiumChip /></span>;
}

export function LogAnalysis({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const [weekIndex, setWeekIndex] = useState(WEEKS - 1);
  const week = WEEK_LIST[weekIndex];
  const runs = LOG_RUNS;
  const sel = runs.find((r) => r.id === selectedId) ?? runs[0];

  return (
    <div className="lg-an">
      {/* 주간 거리 */}
      <section className="ui-card lg-weeks" aria-labelledby="lg-weeks-title">
        <div className="lg-card-head">
          <h2 id="lg-weeks-title" className="ui-card-title">주간 거리</h2>
          <span className="ui-meta"><i className="lg-avg-key" aria-hidden="true" />4주 평균 {AVG4.toFixed(1)}km</span>
        </div>
        <div className="lg-wchart">
          <div className="lg-wavg" style={{ bottom: `calc(24px + (100% - 52px) * ${(AVG4 / SCALE_KM).toFixed(4)})` }} aria-hidden="true" />
          <div className="lg-wlock" aria-hidden="true"><PremiumChip /><span>4주보다 앞 기록 분석</span></div>
          {WEEK_LIST.map((w) => {
            const height = `calc((100% - 52px) * ${(w.km / SCALE_KM).toFixed(4)})`;
            const label = w.now ? "이번 주" : md(w.monday);
            if (w.locked) {
              return (
                <div key={w.index} className="lg-wcol" data-locked role="img" aria-label={`${label} 주 거리는 프리미엄에서 볼 수 있어요`}>
                  <span className="lg-wbar" style={{ height }} />
                  <span className="lg-wlabel" aria-hidden="true">{label}</span>
                </div>
              );
            }
            return (
              <button key={w.index} type="button" className="lg-wcol" aria-pressed={w.index === weekIndex} onClick={() => setWeekIndex(w.index)} aria-label={`${label} 주 ${w.km.toFixed(1)}km`}>
                <span className="lg-wval num">{w.km.toFixed(1)}</span>
                {w.now && <span className="lg-wplan" style={{ height: `calc((100% - 52px) * ${(PLAN_KM / SCALE_KM).toFixed(4)})` }} />}
                <span className="lg-wbar" data-now={w.now || undefined} style={{ height }} />
                <span className="lg-wlabel">{label}</span>
              </button>
            );
          })}
        </div>
        <p className="lg-wsum" aria-live="polite">
          <b>{md(week.monday)} – {md(week.monday + 6)}</b>
          <span>거리 <b className="num">{week.km.toFixed(1)}km</b></span>
          <span>러닝 <b className="num">{week.runs}</b>회</span>
          <span>시간 <b className="num">{clock(week.sec)}</b></span>
          <span>평균 페이스 <b className="num">{week.km ? clock(week.sec / week.km) : "–"}</b></span>
          {week.now && <span>이번 주 계획 <b className="num">{PLAN_KM}km</b></span>}
        </p>
      </section>

      {/* 기록 예측: 잰 거리 1개 무료 */}
      <section className="ui-card lg-pred" aria-labelledby="lg-pred-title">
        <div className="lg-card-head">
          <h2 id="lg-pred-title" className="ui-card-title">기록 예측</h2>
          <span className="ui-meta">지금 실력으로</span>
        </div>
        <ul>
          <li><span className="ui-dist" data-g="10k">10K</span><span className="lg-pred-v"><b className="num">{previewRunner.best10k}</b><small>{previewRunner.paces.race10k}/km · 11월 20일</small></span><span className="ui-chip ui-chip--green">잰 기록</span></li>
          <li><span className="ui-dist" data-g="5k">5K</span><span className="lg-pred-v"><Locked>25:08</Locked></span></li>
          <li><span className="ui-dist" data-g="half">하프</span><span className="lg-pred-v"><Locked>{previewRunner.myRace.forecast}</Locked></span></li>
          <li><span className="ui-dist" data-g="full">풀</span><span className="lg-pred-v"><Locked>4:02:40</Locked></span></li>
        </ul>
        <p className="lg-pred-foot"><span>내 대회 · {previewRunner.myRace.name} {previewRunner.myRace.distance}</span><A href="/premium/">프리미엄 보기<IconChevronRight size={14} /></A></p>
      </section>

      {/* 페이스 흐름 */}
      <section className="ui-card lg-flow" aria-labelledby="lg-flow-title">
        <div className="lg-card-head">
          <h2 id="lg-flow-title" className="ui-card-title">페이스 흐름</h2>
          <ul className="lg-flow-keys">
            {TYPE_ORDER.map((type) => <li key={type}><i className="lg-dot" data-t={type} aria-hidden="true" />{RUN_TYPES[type]}</li>)}
          </ul>
        </div>
        <div className="lg-flow-plot">
          <div className="lg-flow-band" data-k="tempo" style={{ top: `${py(325)}%`, height: `${py(335) - py(325)}%` }}><span>템포 {previewRunner.paces.tempo}</span></div>
          <div className="lg-flow-band" data-k="easy" style={{ top: `${py(380)}%`, height: `${py(410) - py(380)}%` }}><span>편하게 {previewRunner.paces.easy}</span></div>
          {[300, 330, 360, 390, 420].map((sec) => <span key={sec} className="lg-flow-y" style={{ top: `${py(sec)}%` }}>{clock(sec)}</span>)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {TYPE_ORDER.map((type) => {
              const pts = runs.filter((r) => r.type === type).sort((a, b) => dayOf(a.date) - dayOf(b.date));
              return pts.length > 1 ? <polyline key={type} points={pts.map((r) => `${px(dayOf(r.date))},${py(toSec(r.pace))}`).join(" ")} className="lg-flow-line" data-t={type} vectorEffect="non-scaling-stroke" /> : null;
            })}
          </svg>
          {runs.map((r) => (
            <button
              key={r.id}
              type="button"
              className="lg-flow-dot"
              data-t={r.type}
              aria-pressed={r.id === sel.id}
              style={{ left: `${px(dayOf(r.date))}%`, top: `${py(toSec(r.pace))}%` }}
              onClick={() => onSelect(r.id)}
              aria-label={`${shortDate(r.date)} ${r.name} ${r.pace}/km`}
            ><i /></button>
          ))}
          <div className="lg-flow-tip" data-right={px(dayOf(sel.date)) > 60 || undefined} style={{ left: `${px(dayOf(sel.date))}%`, top: `${py(toSec(sel.pace))}%` }} aria-live="polite">
            <small>{shortDate(sel.date)} {sel.name} · {sel.km.toFixed(1)}km</small><b className="num">{sel.pace}</b>
          </div>
          {[0, 7, 14, 21, 28].map((d) => <span key={d} className="lg-flow-x" style={{ left: `${px(X0 + d)}%` }}>{md(X0 + d)}</span>)}
        </div>
      </section>

      {/* 신발 */}
      <section className="ui-card lg-shoes" aria-labelledby="lg-shoes-title">
        <div className="lg-card-head">
          <h2 id="lg-shoes-title" className="ui-card-title">신발 누적 거리</h2>
          <span className="ui-meta">2켤레</span>
        </div>
        <ul>
          {(Object.keys(SHOES) as (keyof typeof SHOES)[]).map((id) => {
            const shoe = SHOES[id];
            const ratio = shoe.now / shoe.max;
            const alert = ratio > 0.95;
            return (
              <li key={id}>
                <div className="row-between"><b>{shoe.name}</b>{alert ? <span className="lg-shoe-alert">바꿀 때가 됐어요</span> : <span className="ui-meta">{shoe.since}</span>}</div>
                <div className="lg-shoe-bar" data-alert={alert || undefined}><span style={{ width: `${Math.min(100, ratio * 100).toFixed(1)}%` }} /></div>
                <div className="row-between"><span><b className="num">{shoe.now}</b> / {shoe.max}km</span><span className="ui-meta">{shoe.max - shoe.now}km 남음</span></div>
              </li>
            );
          })}
        </ul>
        <p className="lg-shoes-foot"><span>바꿀 때 알림 켜짐</span><span>신발 추가는 앱에서</span></p>
      </section>

      {/* 심박 구간 분석(프리미엄) */}
      <section className="ui-card lg-hrlock" aria-labelledby="lg-hrlock-title">
        <div className="lg-hrlock-art" aria-hidden="true">
          {[[14, 30, 34, 18, 4], [10, 34, 30, 22, 4], [12, 28, 36, 20, 4], [8, 32, 36, 21, 3]].map((row, i) => (
            <div key={i} className="lg-hrlock-row"><span className="num">{md(THIS_MONDAY - (3 - i) * 7)}</span><span className="lg-hrlock-bar">{row.map((w, z) => <i key={z} data-z={z + 1} style={{ width: `${w}%` }} />)}</span><span className="num">4:12:30</span></div>
          ))}
        </div>
        <div className="lg-hrlock-text">
          <h2 id="lg-hrlock-title" className="ui-card-title">심박 구간 분석 <PremiumChip /></h2>
          <ul>
            <li>주마다 구간별 시간</li>
            <li>편하게 달린 비율</li>
            <li>같은 페이스에서 심박 변화</li>
          </ul>
          <A className="lg-link" href="/premium/">프리미엄 보기<IconChevronRight size={14} /></A>
        </div>
      </section>
    </div>
  );
}
