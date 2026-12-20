"use client";
// 기록 › 분석 탭의 워치·건강 분석 칸(MASTER_PLAN §17-4·§17-7, 보드 PcHistory 분석 보기).
// 위: 실력 예측 · 내 대회 목표 · VO2max 12주 · 달리기 효율 · 대회 준비 점검 · 훈련량 변화 / 개인 기록 · 월 리포트(무료)
// "더 보기" 안: 페이스별 케이던스 · 자세 점수 · 날씨 영향 · 수면 영향 · 오르막 보정 · 역치 · 내 심박 구간.
// 기록 숫자는 무료, 엮은 분석·예측은 프리미엄(사전 체험 3번). 위험·진단 말은 쓰지 않는다.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 모든 칸이 열리고 "무료" 칩도 없어요. 정해 둔 숫자뿐인 줄은 숨겨요.
import { useState, type ReactNode } from "react";
import { DistanceChip } from "@/components/ui";
import { IconChevronRight } from "@/components/icons";
import { clockText, gapText, paceText, rangeText, signed } from "@/lib/insights/format";
import { roundFor, vdotFromRace } from "@/lib/insights/predict";
import { gradeAdjustedRun } from "@/lib/insights/grade";
import { heatAdjustedPace, heatSlowdownPct } from "@/lib/insights/heat";
import { NOT_GIVEN, SOURCE_NAMES } from "@/lib/insights/devices";
import { daysBetween } from "@/lib/insights/stats";
import type { Insights } from "@/lib/insights/build";
import { LOCKS_ON } from "@/lib/unlock";
import { InsightCard, LockedBody, PremiumState } from "./Premium";
import { Meter, RangeBar, Spark } from "./charts";
import { useInsights, useInsightsSource } from "./state";

export const md = (iso: string) => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일`;
const dot = (iso: string) => `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}`;
const GROUP = { "5k": "5k", "10k": "10k", half: "half", full: "full" } as const;
const KIND_NAME: Record<string, string> = { easy: "이지런", tempo: "지속주", long: "LSD", recovery: "회복런", interval: "인터벌", test: "기록 측정", race: "대회" };

function Row({ k, v, sub }: { k: ReactNode; v: ReactNode; sub?: ReactNode }) {
  return <li className="ins-row"><span className="ins-row-k">{k}</span><span className="ins-row-v">{v}{sub && <small>{sub}</small>}</span></li>;
}

// ── 실력 예측 ──
function PredictCard({ ins }: { ins: Insights }) {
  const src = useInsightsSource();
  const best = ins.best;
  const shares = ins.predictions.find((p) => p.key === "half")?.prediction?.shares ?? [];
  const share = (key: string) => Math.round((shares.find((s) => s.key === key)?.share ?? 0) * 100);
  const lastVo2 = [...src.days].reverse().find((d) => d.vo2max != null)?.vo2max;
  const rows = ins.predictions.filter((p) => p.prediction);
  return (
    <section className="ui-card ins-card" data-span={8} aria-labelledby="ins-pred-t">
      <div className="ins-head">
        <h2 id="ins-pred-t" className="ui-card-title">실력 예측<PremiumState id="predict" /></h2>
        <span className="ui-meta">{md(ins.today)} 기준 · 근거 {shares.length}가지</span>
      </div>
      {best && (
        <p className="ins-measured">
          <DistanceChip label={best.label} group={best.meters === 5000 ? "5k" : best.meters === 10000 ? "10k" : best.meters > 30000 ? "full" : "half"} />
          <b className="num">{clockText(best.sec)}</b><span>잰 기록 · {md(best.date)}</span>{LOCKS_ON && <span className="ui-chip ui-chip--green">무료</span>}
        </p>
      )}
      <LockedBody id="predict" label="실력 예측">
        <ul className="ins-pred">
          {rows.map((p) => {
            const pr = p.prediction!;
            const low = roundFor(p.meters, pr.low);
            const high = roundFor(p.meters, pr.high);
            const mine = ins.goal && Math.abs(ins.goal.meters - p.meters) < 50;
            return (
              <li key={p.key}>
                <DistanceChip label={p.label} group={GROUP[p.key]} />
                <b className="num">{rangeText(low, high)}</b>
                <span>{mine ? <span className="ui-chip ui-chip--coral">내 대회</span> : `${paceText((low / p.meters) * 1000)}~${paceText((high / p.meters) * 1000)}/km`}</span>
              </li>
            );
          })}
        </ul>
        <div className="ins-bases">
          <p className="ins-sub">근거 {shares.length}가지 · 기여</p>
          <ul>
            {best && <Row k="최근 기록" v={<b className="num">{share("race")}%</b>} sub={`${best.label} ${clockText(best.sec)} · ${md(best.date)}`} />}
            {ins.deviceVdot != null && <Row k="VO2max" v={<b className="num">{share("device")}%</b>} sub={`${lastVo2?.toFixed(1)} · 갤럭시 워치 추정 · 내 기록으로 보정`} />}
            {ins.hrModel && <Row k="심박 효율" v={<b className="num">{share("hr")}%</b>} sub={`${Math.round(ins.hrModel.hrRef)}bpm에서 ${paceText(60_000 / ins.hrModel.vRef)}/km`} />}
          </ul>
        </div>
      </LockedBody>
    </section>
  );
}

// ── 내 대회 목표 ──
function GoalCard({ ins }: { ins: Insights }) {
  const g = ins.goal;
  const pr = ins.goalPred;
  const c = ins.goalCheck;
  if (!g || !pr || !c) return null;
  const dday = daysBetween(ins.today, g.date);
  const center = roundFor(g.meters, pr.center);
  const lo = Math.floor((Math.min(pr.low, g.goalSec) - 120) / 300) * 300;
  const hi = Math.ceil((Math.max(pr.high, g.goalSec) + 120) / 300) * 300;
  const margin = c.marginSec >= 0 ? `여유 ${gapText(c.marginSec)}` : `목표까지 ${gapText(c.marginSec)}`;
  const need = ins.ready;
  return (
    <InsightCard id="goal" title="내 대회 목표" meta={`D-${dday}`} span={4}>
      <p className="ins-goal-name"><b>{g.name.replace(/^제\d+회 /, "")} {g.label}</b><small>{md(g.date)} · 목표 {clockText(g.goalSec)}</small></p>
      <p className="ins-goal-st"><span className="ins-status" data-s={c.status}>{c.status === "가능" ? "목표 가능" : c.status}</span><span>예상 {clockText(center).replace(/:00$/, "")} · {margin}</span></p>
      <RangeBar lo={lo} hi={hi} band={[pr.low, pr.high]} mark={g.goalSec} label={`예상 ${rangeText(pr.low, pr.high)}, 목표 ${clockText(g.goalSec)}`} ticks={[{ at: lo, text: clockText(lo).replace(/:00$/, "") }, { at: g.goalSec, text: `목표 ${clockText(g.goalSec).replace(/:00$/, "")}` }, { at: hi, text: clockText(hi).replace(/:00$/, "") }]} />
      {need && <p className="ins-goal-need"><small>남은 {need.weeksLeft}주 필요</small><b>LSD {need.peakLongKm}km · 주 {Math.max(need.items[1].need, Math.round(need.items[1].now))}km 유지</b></p>}
      {c.realisticSec && <p className="ins-goal-need"><small>현실 목표</small><b className="num">{clockText(roundFor(g.meters, c.realisticSec))}</b></p>}
    </InsightCard>
  );
}

// ── VO2max 12주 ──
function Vo2Card({ ins }: { ins: Insights }) {
  const values = ins.vo2Weekly.map((w) => w.vo2max);
  const got = values.filter((v): v is number => v != null);
  if (got.length < 2) return null;
  const first = got[0];
  const last = got[got.length - 1];
  const lo = Math.floor(Math.min(...got) - 0.5);
  const hi = Math.ceil(Math.max(...got) + 0.5);
  return (
    <InsightCard id="vo2" title="VO2max 12주" meta="갤럭시 워치 추정" span={8}>
      <div className="ins-trend">
        <p className="ins-big"><b className="num">{last.toFixed(1)}</b><span>{signed(last - first, 1)} · 12주</span></p>
        <div className="ins-plot">
          <span className="ins-y t">{hi}</span>
          <span className="ins-y b">{lo}</span>
          <div className="ins-area"><Spark values={values} lo={lo} hi={hi} tone="blue" /></div>
          <div className="ins-x" aria-hidden="true">{ins.vo2Weekly.map((w, i) => (i % 3 === 0 || i === values.length - 1 ? <span key={w.week} style={{ left: `${(i / (values.length - 1)) * 100}%` }}>{i === values.length - 1 ? "이번 주" : dot(w.week)}</span> : null))}</div>
        </div>
      </div>
      <p className="ins-foot">주마다 가운데 값 · 기기 추정값</p>
    </InsightCard>
  );
}

// ── 달리기 효율 ──
function EffCard({ ins }: { ins: Insights }) {
  const ref = ins.paceAtRef;
  if (!ref) return null;
  const values = ins.effWeekly.map((w) => (w.efficiency == null ? null : 60_000 / (w.efficiency * ref.hr)));
  const got = values.filter((v): v is number => v != null);
  const diff = ref.last - ref.first;
  return (
    <InsightCard id="eff" title="달리기 효율" meta={`같은 심박 ${ref.hr}`} span={4}>
      <p className="ins-big"><b className="num">{paceText(ref.last)}</b><small>/km</small><span>{signed(Math.round(diff))}초 · 12주</span></p>
      <div className="ins-plot ins-plot--sm">
        <span className="ins-y t">{paceText(Math.min(...got))}</span>
        <span className="ins-y b">{paceText(Math.max(...got))}</span>
        <div className="ins-area"><Spark values={values} lo={Math.min(...got) - 3} hi={Math.max(...got) + 3} tone="green" invert /></div>
      </div>
      <p className="ins-foot">이지런 · LSD · 더운 날 보정</p>
    </InsightCard>
  );
}

// ── 대회 준비 점검 ──
function ReadyCard({ ins }: { ins: Insights }) {
  const r = ins.ready;
  const g = ins.goal;
  if (!r || !g) return null;
  const unit = (key: string) => (key === "steady" ? "주" : "km");
  return (
    <InsightCard id="ready" title="대회 준비 점검" meta={`${g.name.replace(/^제\d+회 /, "").replace(/ 마라톤$/, "")} ${g.label}까지 ${r.weeksLeft}주`} span={8}>
      <p className="ins-ready-st"><span className="ins-status" data-s={r.status === "잘 됨" ? "가능" : r.status === "거의 됨" ? "빠듯" : "어려움"}>{r.status}</span><span>{r.items.filter((i) => i.ok).length} / {r.items.length} 맞음</span></p>
      <ul className="ins-ready">
        {r.items.map((item) => (
          <li key={item.key}>
            <span className="ins-row-k">{item.label}</span>
            <Meter now={item.now} need={item.need} ok={item.ok} />
            <b className="num">{item.key === "weekly" ? item.now.toFixed(1) : item.now}</b><span>/ {item.need}{unit(item.key)}</span>
            <em data-ok={item.ok || undefined}>{item.ok ? "맞음" : "늘리기"}</em>
          </li>
        ))}
      </ul>
      <p className="ins-foot">LSD {r.peakLongKm}km까지 한 주 10%씩 · {r.weeksToPeak ? `${r.weeksToPeak}주` : "지금도 충분"} · 줄이는 주 빼고 {r.buildWeeks}주</p>
    </InsightCard>
  );
}

// ── 훈련량 변화 ──
function LoadCard({ ins }: { ins: Insights }) {
  const change = ins.change;
  if (!change) return null;
  const weeks = ins.weeklyKm;
  const avg4 = weeks.slice(-5, -1).reduce((s, v) => s + v, 0) / 4;
  return (
    <InsightCard id="load" title="훈련량 변화" meta="심박 기준 훈련량" span={4}>
      <p className="ins-big"><b className="num">{signed(change.pct)}%</b><span>지난 4주보다</span></p>
      <ul className="ins-rows">
        <Row k="지난 4주 평균" v={<><b className="num">{avg4.toFixed(1)}</b>km/주</>} />
        <Row k="최근 7일" v={<><b className="num">{weeks[weeks.length - 1].toFixed(1)}</b>km</>} />
        <Row k="늘리는 속도" v={ins.loadBand ?? "모으는 중"} />
      </ul>
      <p className="ins-foot">{change.text}</p>
    </InsightCard>
  );
}

// ── 개인 기록(무료) ──
function PrCard({ ins }: { ins: Insights }) {
  const src = useInsightsSource();
  const rows = ins.prs.map((p) => {
    const rec = src.results.find((r) => Math.abs(r.meters - p.meters) < 50 && r.sec < p.sec);
    return rec ? { label: p.label, sec: rec.sec, date: rec.date, note: md(rec.date) } : { label: p.label, sec: p.sec, date: p.date, note: p.whole ? md(p.date) : `${md(p.date)} · ${KIND_NAME[p.kind] ?? "달리기"} 안` };
  });
  return (
    <InsightCard id="pr" title="개인 기록" meta="자동으로 찾음" span={4} free>
      <ul className="ins-rows ins-pr">
        {rows.map((r) => (
          <li key={r.label} className="ins-row">
            <span className="ins-row-k">{r.label}</span>
            <span className="ins-row-v"><b className="num">{clockText(r.sec)}</b>{daysBetween(r.date, ins.today) < 28 ? <span className="ui-chip ui-chip--coral">최근 갱신</span> : null}<small>{r.note}</small></span>
          </li>
        ))}
      </ul>
    </InsightCard>
  );
}

// ── 월 리포트(무료 요약 + 프리미엄 자세히) ──
function ReportCard({ ins }: { ins: Insights }) {
  const src = useInsightsSource();
  const r = ins.report;
  const m = +r.month.slice(5, 7);
  const prev = m === 1 ? 12 : m - 1;
  const prevKm = r.vsPrevPct == null ? null : r.km / (1 + r.vsPrevPct / 100);
  const pr = src.results.filter((x) => x.date.startsWith(r.month)).sort((a, b) => vdotFromRace(b.meters, b.sec) - vdotFromRace(a.meters, a.sec))[0];
  const hours = Math.floor(r.sec / 3600);
  const mins = Math.round((r.sec % 3600) / 60);
  return (
    <section className="ui-card ins-card" data-span={8} aria-labelledby="ins-rep-t">
      <div className="ins-head">
        <h2 id="ins-rep-t" className="ui-card-title">{m}월 리포트{LOCKS_ON && <span className="ins-free">무료</span>}</h2>
        <span className="ui-meta">{m === 12 ? 1 : m + 1}월 리포트 · 진행 중</span>
      </div>
      <div className="ins-rep">
        <dl className="ins-rep-sum">
          <div><dt>거리</dt><dd><span><b className="num">{r.km.toFixed(1)}</b>km</span>{prevKm != null && <small>{prev}월 {prevKm.toFixed(1)}km</small>}</dd></div>
          <div><dt>시간</dt><dd><span><b className="num">{hours}:{String(mins).padStart(2, "0")}</b>시간</span>{r.paceSec && <small>평균 {paceText(r.paceSec)}/km</small>}</dd></div>
          <div><dt>달린 날</dt><dd><span><b className="num">{r.runs}</b>일</span>{r.longest && <small>가장 긴 {r.longest.km.toFixed(1)}km</small>}</dd></div>
          <div className="w2"><dt>가장 좋았던 날</dt><dd className="ins-rep-best">{pr ? <><b>{md(pr.date)} · {pr.label} {clockText(pr.sec)}</b><small>개인 기록 갱신</small></> : r.best ? <><b>{md(r.best.date)} · {KIND_NAME[r.best.kind]} {r.best.km.toFixed(1)}km</b><small>같은 심박 가장 빠름</small></> : "—"}</dd></div>
        </dl>
        <div className="ins-rep-more">
          <p className="ins-sub">자세히<PremiumState id="report" /></p>
          <LockedBody id="report" label={`${m}월 리포트 자세히`}>
            <ul className="ins-rows">
              {r.vo2max && <Row k="VO2max" v={<b className="num">{r.vo2max.start.toFixed(1)} → {r.vo2max.end.toFixed(1)}</b>} />}
              {ins.paceAtRef && <Row k={`${ins.paceAtRef.hr}bpm 페이스`} v={<b className="num">{paceText(ins.paceAtRef.first)} → {paceText(ins.paceAtRef.last)}</b>} />}
              {r.best && <Row k="같은 심박 가장 빠른 날" v={<b>{md(r.best.date)} {KIND_NAME[r.best.kind]}</b>} />}
            </ul>
          </LockedBody>
        </div>
      </div>
    </section>
  );
}

/** 신발 칸 안에 붙는 교체 신호 한 줄(프리미엄). 기록 탭의 신발 카드에 끼워 쓴다. */
export function ShoeSignalLine() {
  const ins = useInsights();
  const worn = ins.shoes.find((s) => s.signal !== "괜찮음") ?? ins.shoes[0];
  if (!worn) return null;
  return (
    <div className="ins-shoe">
      <p className="ins-sub">교체 신호<PremiumState id="shoe" /></p>
      <LockedBody id="shoe" label="신발 교체 신호">
        <p className="ins-shoe-t"><b>{worn.name} · {worn.signal}</b><small>{worn.cadenceChange != null ? `같은 페이스 케이던스 ${signed(worn.cadenceChange, 1)}` : `거리 기준 · 접지 ${NOT_GIVEN}`}</small></p>
      </LockedBody>
    </div>
  );
}

// ── 더 보기 ──
function CadenceCard({ ins }: { ins: Insights }) {
  const src = useInsightsSource();
  const pts = src.runs.filter((r) => r.cadence != null).map((r) => ({ pace: r.sec / r.km, cad: r.cadence! }));
  const model = ins.cadModel;
  if (!model || pts.length < 4) return null;
  const pLo = 300;
  const pHi = 450;
  const cLo = 158;
  const cHi = 184;
  const x = (p: number) => ((pHi - p) / (pHi - pLo)) * 100;
  const y = (c: number) => ((cHi - c) / (cHi - cLo)) * 100;
  const at = model.at(330);
  return (
    <InsightCard id="cad" title="페이스별 케이던스" meta={`휴대폰으로 잰 기록 ${pts.length}번`} span={8}>
      <div className="ins-cad">
        <div className="ins-plot ins-plot--cad">
          <span className="ins-y t">{cHi}</span>
          <span className="ins-y b">{cLo}</span>
          <div className="ins-area ins-area--bg" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1={x(pHi)} y1={y(model.at(pHi).cadence)} x2={x(pLo)} y2={y(model.at(pLo).cadence)} className="ins-fit" vectorEffect="non-scaling-stroke" />
            </svg>
            {pts.map((p, i) => <i key={i} className="ins-pt" style={{ left: `${x(p.pace)}%`, top: `${y(p.cad)}%` }} />)}
          </div>
          <div className="ins-x" aria-hidden="true">{[450, 420, 390, 360, 330, 300].map((p) => <span key={p} style={{ left: `${x(p)}%` }}>{paceText(p)}</span>)}</div>
        </div>
        <ul className="ins-rows">
          <Row k="5:30 페이스" v={<><b className="num">{Math.round(at.cadence)}</b>spm</>} />
          <Row k="보폭 · 같은 페이스" v={<><b className="num">{at.strideM.toFixed(2)}</b>m</>} />
          <Row k="빨라질 때" v={`1km당 10초에 +${(model.c1 * ((60000 / 320) - (60000 / 330))).toFixed(1)}spm`} />
        </ul>
      </div>
    </InsightCard>
  );
}

function FormCard({ ins }: { ins: Insights }) {
  const f = ins.form;
  if (!f) return null;
  const cad = f.parts.find((p) => p.key === "cadence");
  const word = ["", "많이 아쉬움", "아쉬움", "보통", "좋음", "아주 좋음"];
  return (
    <InsightCard id="form" title="자세 점수" meta="최근 4주 · 편한 달리기" span={4}>
      <p className="ins-big"><b className="num">{f.level} / 5</b><span>{f.label}</span></p>
      <ul className="ins-rows">
        {cad && <Row k="케이던스" v={<><b className="num">{Math.round(cad.value)}</b>spm · {word[cad.points]}</>} />}
        <Row k="지면 접촉 · 수직 진폭" v={<span className="ins-na">{NOT_GIVEN}</span>} />
      </ul>
      {f.fix && <p className="ins-fix"><small>고칠 점 1개 · 갤럭시 기준</small><b>{f.fix.key === "cadence" && cad ? `케이던스 ${Math.round(cad.value)} → ${Math.round(cad.value) + 3}` : f.fix.text}</b></p>}
    </InsightCard>
  );
}

function WeatherCard({ ins }: { ins: Insights }) {
  const h = ins.heat;
  if (h.k == null) return null;
  const easy = ins.paceAtRef?.last ?? 400;
  const cases = [{ k: "25° · 이슬점 18°", t: 25, d: 18 }, { k: "28° · 습도 70%", t: 28, d: 22 }, { k: "15° · 이슬점 8°", t: 15, d: 8 }];
  return (
    <InsightCard id="heat" title="날씨 영향" meta={`더운 날 기록 ${h.n}번`} span={4}>
      <ul className="ins-rows">
        {cases.map((c) => <Row key={c.k} k={c.k} v={<b className="num">+{Math.round(heatAdjustedPace(easy, c.t, c.d, h) - easy)}초/km</b>} />)}
      </ul>
      <p className="ins-foot">내 몸 기준 · 같은 심박 {ins.paceAtRef?.hr ?? ""} 페이스 · 더위 표 {heatSlowdownPct(28, 22)}%</p>
    </InsightCard>
  );
}

function SleepCard({ ins }: { ins: Insights }) {
  const s = ins.sleep;
  return (
    <InsightCard id="sleep" title="수면 영향" meta="최근 12주" span={4}>
      <ul className="ins-rows">
        {s.ready
          ? <Row k="못 잔 다음 날" v={<b className="num">+{Math.round(s.secPerKm)}초/km</b>} sub={`${s.refHr}bpm 페이스`} />
          : <Row k="잘 잔 날 · 못 잔 날" v={<b className="num">{s.good} · {s.poor}</b>} sub="각 5번부터 비교" />}
        <Row k="HRV" v={<span className="ins-na">{NOT_GIVEN}</span>} />
        <Row k="준비도" v={ins.readiness ? `${ins.readiness.level} · 갤럭시 기준` : "모으는 중"} />
      </ul>
    </InsightCard>
  );
}

function GradeCard() {
  const src = useInsightsSource();
  const rows = src.runs.filter((r) => r.elevGainM != null && r.elevGainM >= 8 && r.splits).slice(-3).reverse().map((r) => {
    const segs = r.splits!.map((s, i) => ({ meters: Math.min(1000, (r.km - i) * 1000), sec: s.sec, elev: s.elev }));
    return { id: r.id, date: r.date, kind: r.kind, up: r.elevGainM!, pace: r.sec / r.km, flat: gradeAdjustedRun(segs) ?? r.sec / r.km };
  });
  if (!rows.length) return null;
  return (
    <InsightCard id="grade" title="오르막 보정" meta="평지 환산" span={4}>
      <ul className="ins-rows">
        {rows.map((r) => <Row key={r.id} k={`${dot(r.date)} ${KIND_NAME[r.kind]} · +${r.up}m`} v={<b className="num">{paceText(r.pace)} → {paceText(r.flat)}</b>} />)}
      </ul>
      <p className="ins-foot">휴대폰 고도 · {SOURCE_NAMES.galaxy} 기록은 고도 없음</p>
    </InsightCard>
  );
}

function ThresholdCard({ ins }: { ins: Insights }) {
  const t = ins.threshold;
  if (!t) return null;
  return (
    <InsightCard id="lt" title="역치 추정" meta={`${t.from} 기준`} span={4}>
      <ul className="ins-rows">
        <Row k="역치 페이스" v={<><b className="num">{paceText(t.paceSec)}</b>/km</>} sub="±5초" />
        {t.hr && <Row k="역치 심박" v={<><b className="num">{t.hr}</b>bpm</>} sub="±3" />}
        {/* 내 역치로 계산한 값이 아니라 정해 둔 숫자라 열린 화면에서는 숨겨요(가짜 값 금지). */}
        {LOCKS_ON && <Row k="지속주 목표" v={<b className="num">5:25~5:35</b>} sub="역치보다 조금 느리게" />}
      </ul>
    </InsightCard>
  );
}

function ZonesCard({ ins }: { ins: Insights }) {
  const word = ["회복", "편함", "보통", "힘듦", "아주 힘듦"];
  return (
    <InsightCard id="zones" title="내 심박 구간" meta={`최대 ${ins.hrMax} · 잠잘 때 ${ins.hrRest}`} span={4} free>
      <ol className="ins-zones">
        {[...ins.zones].reverse().map((z, i) => <li key={z.name} data-z={5 - i}><i aria-hidden="true" /><b>{z.name}</b><span className="num">{z.lo}~{z.hi}</span><small>{word[4 - i]}</small></li>)}
      </ol>
      <p className="ins-foot">자동 · 최대는 {ins.hrMaxFrom}</p>
    </InsightCard>
  );
}

const MORE_LIST = "페이스별 케이던스 · 자세 점수 · 날씨 · 수면 · 오르막 보정 · 페이스 흐름 · 역치 · 심박 구간";

/** 분석 탭 전체 배치. 기록 탭이 가진 칸(주간 거리·신발·페이스 흐름·심박 구간 분석)은 자리만 받아 끼운다. hrLock 이 없으면 그 자리도 없다. */
export function InsightsAnalysis({ weeks, shoes, flow, hrLock }: { weeks: ReactNode; shoes: ReactNode; flow: ReactNode; hrLock?: ReactNode }) {
  const ins = useInsights();
  const [more, setMore] = useState(false);
  return (
    <div className="ins-an">
      <PredictCard ins={ins} />
      <GoalCard ins={ins} />
      <Vo2Card ins={ins} />
      <EffCard ins={ins} />
      <ReadyCard ins={ins} />
      <LoadCard ins={ins} />
      <div className="ins-slot" data-span={8}>{weeks}</div>
      <PrCard ins={ins} />
      <ReportCard ins={ins} />
      <div className="ins-slot" data-span={4}>{shoes}</div>
      <div className="ins-more" data-span={12}>
        <button type="button" className="ins-more-btn" aria-expanded={more} aria-controls="ins-more-body" onClick={() => setMore(!more)}>
          <b>{more ? "접기" : "분석 더 보기"}</b><span>{MORE_LIST}</span><IconChevronRight size={16} className="ins-more-ic" />
        </button>
      </div>
      <div id="ins-more-body" className="ins-more-body" hidden={!more}>
        <CadenceCard ins={ins} />
        <FormCard ins={ins} />
        <WeatherCard ins={ins} />
        <SleepCard ins={ins} />
        <GradeCard />
        <div className="ins-slot" data-span={8}>{flow}</div>
        <ThresholdCard ins={ins} />
        <ZonesCard ins={ins} />
        {hrLock ? <div className="ins-slot" data-span={8}>{hrLock}</div> : null}
      </div>
    </div>
  );
}

