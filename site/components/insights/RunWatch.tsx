"use client";
// 기록 상세의 워치 자료(MASTER_PLAN §17-4, 보드 PcRunDetail "워치 자료"): 기본 숫자 바로 아래
// 왼쪽 "달리기 자세"(숫자는 무료) + "자세 점수 · 고칠 점 1개"(프리미엄), 오른쪽 "심폐"(VO2max·심박, 12주 추세는 프리미엄).
// 기기가 주지 않는 항목은 숨기지 않고 "이 기기는 안 줌" 회색 칸(§17-8: 갤럭시 헬스 커넥트는 케이던스·러닝 다이내믹스·파워·안정 시 심박·HRV 없음).
// 그래프 더 보기(케이던스·파워) 단추와 그 줄도 여기서 만든다.
import { useSyncExternalStore } from "react";
import { A } from "@/components/ui";
import { IconChevronRight } from "@/components/icons";
import { NOT_GIVEN, SOURCE_NAMES } from "@/lib/insights/devices";
import { formOfRun } from "@/lib/insights/form";
import { daysBetween } from "@/lib/insights/stats";
import type { RunMetrics } from "@/lib/insights/types";
import { InfoDot } from "@/components/InfoDot";
import { LockedBody, PremiumState } from "./Premium";
import { Spark } from "./charts";
import { useInsights, useInsightsSource } from "./state";

const KIND_FIX_SUB = "보폭은 그대로 · 발은 몸 바로 아래";

function useRun(id: string): RunMetrics | null {
  const src = useInsightsSource();
  return src.runs.find((r) => r.id === id) ?? null;
}

function Cell({ label, value, unit, note, wide }: { label: string; value: string | number; unit?: string; note?: string; wide?: boolean }) {
  return <div className="ins-m" data-w2={wide || undefined}><span>{label}</span><b className="num">{value}{unit && <small>{unit}</small>}</b>{note && <em>{note}</em>}</div>;
}
function NaCell({ label }: { label: string }) {
  return <div className="ins-m ins-m--na" data-w2><span>{label}</span><i>{NOT_GIVEN}</i></div>;
}

function FormNumbers({ run }: { run: RunMetrics }) {
  const watch = run.device !== "robom";
  const phoneCad = run.cadence != null;
  const fromTimer = run.cadenceSource === "robom";
  const hasDyn = run.gctMs != null;
  return (
    <section className="ui-card ins-fm" aria-labelledby="ins-fm-t">
      <div className="ins-head">
        <h2 id="ins-fm-t" className="ui-card-title">달리기 자세</h2>
        <span className="ui-meta">{watch ? SOURCE_NAMES[run.device] : SOURCE_NAMES.robom}{fromTimer && run.device !== "robom" ? " + 로봄 타이머" : ""}</span>
      </div>
      <div className="ins-g8">
        {phoneCad ? <Cell label="케이던스" value={run.cadence!} unit="spm" note={run.cadenceSource === "robom" ? "로봄 타이머" : SOURCE_NAMES[run.cadenceSource ?? run.device]} /> : <div className="ins-m ins-m--na"><span>케이던스</span><i>{NOT_GIVEN}</i></div>}
        {run.strideM != null ? <Cell label="보폭" value={run.strideM.toFixed(2)} unit="m" note="거리 ÷ 걸음" /> : <div className="ins-m ins-m--na"><span>보폭</span><i>{NOT_GIVEN}</i></div>}
        {hasDyn ? (
          <>
            <Cell label="지면 접촉 시간" value={run.gctMs!} unit="ms" />
            <Cell label="수직 진폭" value={run.vertOscCm!.toFixed(1)} unit="cm" />
          </>
        ) : <NaCell label="지면 접촉 · 수직 진폭 · 수직 비율" />}
        {run.powerW != null ? <Cell label="러닝 파워" value={run.powerW} unit="W" wide /> : <NaCell label="좌우 균형 · 러닝 파워" />}
        {!hasDyn && <A className="ins-m ins-m--go" href="/settings/#connect" data-w2><span>가민 · 애플워치 연결 때</span><b>자세 숫자 모두 보기<IconChevronRight size={15} /></b></A>}
      </div>
    </section>
  );
}

function FormScoreCard({ run }: { run: RunMetrics }) {
  const score = formOfRun(run);
  const base = run.gctMs != null ? "자세 숫자 기준" : "케이던스 · 보폭 기준";
  return (
    <section className="ui-card ins-fs" aria-labelledby="ins-fs-t">
      <div className="ins-head">
        <h2 id="ins-fs-t" className="ui-card-title">자세 점수 · 고칠 점 1개{score && <PremiumState id="run-form" />}</h2>
        {!score && <span className="ui-meta">이 기록은 자세 숫자 없음</span>}
      </div>
      {score ? (
        <LockedBody id="run-form" label="자세 점수">
          <div className="ins-fsb">
            <div className="ins-sc">
              <p className="ins-sc-v"><b className="num">{score.level} / 5</b><em>{score.label}</em></p>
              <p className="ins-st5" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} data-on={n <= score.level || undefined} />)}</p>
            </div>
            <div className="ins-fx1">
              <span>고칠 점<InfoDot label="고칠 점 기준">{base}</InfoDot></span>
              <b>{score.fix ? (score.fix.key === "cadence" && run.cadence ? `케이던스 ${run.cadence} → ${run.cadence + 3}` : score.fix.text) : "지금 자세 유지"}</b>
              <small>{score.fix?.key === "cadence" ? KIND_FIX_SUB : "다음 달리기에서 하나만"}</small>
            </div>
          </div>
        </LockedBody>
      ) : (
        <p className="ins-empty">케이던스는 로봄 앱으로 함께 달릴 때 · 자세 숫자는 가민 연결 때</p>
      )}
    </section>
  );
}

function CardioCard({ run }: { run: RunMetrics }) {
  const src = useInsightsSource();
  const ins = useInsights();
  const vo2Day = src.days.filter((d) => d.vo2max != null && daysBetween(d.date, run.date) >= 0 && daysBetween(d.date, run.date) <= 3).pop();
  const night = src.days.find((d) => d.date === run.date);
  const watch = run.device !== "robom";
  const values = ins.vo2Weekly.map((w) => w.vo2max);
  const got = values.filter((v): v is number => v != null);
  return (
    <section className="ui-card ins-cp" aria-labelledby="ins-cp-t">
      <div className="ins-head"><h2 id="ins-cp-t" className="ui-card-title">심폐</h2><span className="ui-meta">{watch ? SOURCE_NAMES[run.device] : "워치 없이 달림"}</span></div>
      <div className="ins-vo">
        <span>VO2max</span>
        {watch && vo2Day?.vo2max ? <p><b className="num">{vo2Day.vo2max.toFixed(1)}</b><em>ml/kg/min</em></p> : <p className="ins-na">{watch ? "이 달리기 뒤 값 없음" : NOT_GIVEN}</p>}
        <small>기기 추정 · 이 달리기 뒤</small>
      </div>
      <ul className="ins-rows ins-cp-rows">
        {run.hrAvg != null ? (
          <>
            <li className="ins-row"><span className="ins-row-k">평균 심박</span><span className="ins-row-v"><b className="num">{run.hrAvg}</b>bpm</span></li>
            {run.hrMax != null && <li className="ins-row"><span className="ins-row-k">최고 심박</span><span className="ins-row-v"><b className="num">{run.hrMax}</b>bpm</span></li>}
          </>
        ) : <li className="ins-row"><span className="ins-row-k">심박</span><span className="ins-row-v"><span className="ins-na">워치 없이 달림</span></span></li>}
        <li className="ins-row"><span className="ins-row-k">안정 시 심박</span><span className="ins-row-v">{night?.restingHr != null ? <><b className="num">{night.restingHr}</b>bpm</> : <span className="ins-na">{NOT_GIVEN}</span>}</span></li>
        {night?.restingHr == null && night?.sleepHrLow != null && <li className="ins-row"><span className="ins-row-k">잠잘 때 최저 심박<small>갤럭시 기준</small></span><span className="ins-row-v"><b className="num">{night.sleepHrLow}</b>bpm</span></li>}
      </ul>
      <div className="ins-cp-go">
        <p className="ins-sub">VO2max 12주 추세<PremiumState id="vo2" /></p>
        <LockedBody id="vo2" label="VO2max 12주 추세">
          <div className="ins-cp-spark"><Spark values={values} lo={Math.floor(Math.min(...got) - 0.5)} hi={Math.ceil(Math.max(...got) + 0.5)} tone="blue" /></div>
          <p className="ins-foot">{got[0]?.toFixed(1)} → {got[got.length - 1]?.toFixed(1)} · 12주</p>
        </LockedBody>
      </div>
    </section>
  );
}

/** 기록 상세 기본 숫자 바로 아래에 끼우는 워치 자료 칸 묶음. */
export function RunWatchCards({ runId }: { runId: string }) {
  const run = useRun(runId);
  if (!run) return null;
  return (
    <div className="ins-wt">
      <div className="ins-wt-l">
        <FormNumbers run={run} />
        <FormScoreCard run={run} />
      </div>
      <CardioCard run={run} />
    </div>
  );
}

// ── 그래프 더 보기: 케이던스 · 파워 ──
type Lines = { cad: boolean; pw: boolean };
let lines: Lines = { cad: false, pw: false };
const LINES_EVENT = "robom:insights-lines";
const subscribeLines = (fn: () => void) => { window.addEventListener(LINES_EVENT, fn); return () => window.removeEventListener(LINES_EVENT, fn); };
const OFF: Lines = { cad: false, pw: false };
function useLines() { return useSyncExternalStore(subscribeLines, () => lines, () => OFF); }
function flip(key: keyof Lines) { lines = { ...lines, [key]: !lines[key] }; window.dispatchEvent(new Event(LINES_EVENT)); }

/** 그래프 위 "그래프 더 보기" 단추. 기기가 안 주는 줄은 회색 알약. */
export function ChartToggles({ runId }: { runId: string }) {
  const run = useRun(runId);
  const on = useLines();
  if (!run) return null;
  const hasCad = run.cadence != null;
  const hasPw = run.powerW != null;
  return (
    <div className="ins-mt" role="group" aria-label="그래프 더 보기">
      <span className="ins-mt-lb">그래프 더 보기</span>
      {hasCad ? <button type="button" aria-pressed={on.cad} onClick={() => flip("cad")} style={{ ["--c" as string]: "var(--coral)" }}><i aria-hidden="true" />케이던스</button> : <span className="ins-mt-na"><b>케이던스</b> · {NOT_GIVEN}</span>}
      {hasPw ? <button type="button" aria-pressed={on.pw} onClick={() => flip("pw")} style={{ ["--c" as string]: "var(--gold)" }}><i aria-hidden="true" />파워</button> : <span className="ins-mt-na"><b>파워</b> · {NOT_GIVEN}</span>}
    </div>
  );
}

/** 켠 줄의 그래프(페이스·심박 그래프 아래). 구간마다 값, 고른 위치 세로선은 같이 따라간다. */
export function ExtraCharts({ runId, km, splits, cursorKm }: { runId: string; km: number; splits: readonly { from: number; to: number; cad: number | null }[]; cursorKm: number }) {
  const run = useRun(runId);
  const on = useLines();
  if (!run || !on.cad || run.cadence == null || splits.some((s) => s.cad == null)) return null;
  const cads = splits.map((s) => s.cad ?? 0);
  const lo = Math.min(...cads) - 3;
  const hi = Math.max(...cads) + 3;
  const pts = splits.map((s) => `${(((s.from + s.to) / 2 / km) * 600).toFixed(1)},${(100 - (((s.cad ?? lo) - lo) / (hi - lo)) * 100).toFixed(1)}`).join(" ");
  const at = splits.find((s) => cursorKm <= s.to + 1e-9) ?? splits[splits.length - 1];
  return (
    <div className="lgd-chart ins-xchart" data-k="cad">
      <p><b>케이던스</b><span>평균 <b className="num">{run.cadence}</b> · 지금 <b className="num">{at.cad}</b></span></p>
      <div className="lgd-plot">
        <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} className="lgd-line" data-k="cad" vectorEffect="non-scaling-stroke" /></svg>
        <span className="lgd-ylab" style={{ top: 0 }}>{hi}</span>
        <span className="lgd-ylab" style={{ bottom: 0 }}>{lo}</span>
        <span className="lgd-cur" style={{ left: `${((cursorKm / km) * 100).toFixed(2)}%` }} />
      </div>
    </div>
  );
}
