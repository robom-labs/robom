"use client";
// 기록 상세(24판 PcRunDetail·RunDetail, LAYOUT_MAP §3). 틀 E: 빵부스러기 → 머리(이름·칩·날짜·장소, 코랄 "공유 카드 만들기") →
// 지도 2/3 + 핵심 숫자 1/3 → 왼쪽(목표와 실제 · 1km마다 · 심박 구간/케이던스 · 더 깊이(프리미엄)) / 오른쪽(코치 · 그때 날씨 · 신발 · 기록 출처).
// 그래프 세 개(페이스·심박·고도)와 지도 위 점은 같은 위치를 함께 따라간다. 숫자는 예시 러너 피리의 기록(미리 보기)이다.
import { useMemo, useState, type PointerEvent } from "react";
import { IconChevronLeft, IconChevronRight, IconDownload, IconExternal, IconTrash } from "@/components/icons";
import { IconRobom, IconShare, IconWatch } from "@/components/log/LogIcons";
import { HIDE_KM, type RouteBand } from "@/components/log/RouteMap";
import { RunMap } from "@/components/log/RunMap";
import { SCENES } from "@/components/log/scenes";
import { openOverlay } from "@/components/shell/overlay-bus";
import { A, Chip, Modal, PremiumChip, Segmented, buttonClass, toast } from "@/components/ui";
import { HR_ZONES, LOG_ALL, RUN_TYPES, SHOES, clock, fullDate, shiftDetail, toSec, WEEKDAYS, type RunDetail, type Split } from "@/data/log";
import { dowOf } from "@/lib/preview-clock";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { previewRunner } from "@/data/preview-runner";
import { ChartToggles, ExtraCharts, RunWatchCards } from "@/components/insights/RunWatch";
import { CertBox } from "@/components/board/CertBox";
import { sameDayRecords } from "@/lib/board/cert-records";
import { useToday } from "@/lib/use-today";
import { detailCertRecords } from "./cert-records";

/** 피리의 연속 주(오늘 화면과 같은 이야기) */
const STREAK_WEEKS = 6;
const PREVIEW_NOTE = "미리 보기 · 새 앱에서 가능";
const ZONE_COLORS = ["#c3cedd", "var(--blue)", "var(--green)", "var(--gold)", "var(--coral)"];
const naverSearch = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
const md = (iso: string) => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${WEEKDAYS[dowOf(iso)]}`;

function phaseOf(d: RunDetail, km: number): RouteBand["tone"] {
  if (!d.target) return "run";
  let from = 0;
  for (const phase of d.target.phases) {
    if (km <= from + phase.km + 1e-9) return phase.tone;
    from += phase.km;
  }
  return "cool";
}

export function RunDetailView({ detail: storyDetail }: { detail: RunDetail }) {
  // 정적 쪽은 이야기 날짜로 그려지고, 브라우저에서 미리 보기 시계로 날짜(달린 날·다음 훈련·앞뒤 기록)를 민다.
  const pc = usePreviewClock();
  const d = useMemo(() => shiftDetail(storyDetail, pc), [storyDetail, pc]);
  const r = d.run;
  const [cursor, setCursor] = useState(() => d.series.km.findIndex((km) => km >= Math.min(3.5, r.km / 2)));
  const [zoneTab, setZoneTab] = useState<"hr" | "cad">(d.zones || !d.cadence ? "hr" : "cad");
  const [share, setShare] = useState(false);

  const cursorKm = d.series.km[cursor];
  const activeSplit = d.splits.findIndex((s) => cursorKm <= s.to + 1e-9);
  const bands: RouteBand[] = useMemo(() => {
    if (!d.target) return [];
    let from = 0;
    return d.target.phases.map((phase) => { const band = { from, to: from + phase.km, tone: phase.tone }; from += phase.km; return band; });
  }, [d.target]);
  const pickSplit = (index: number) => {
    const s = d.splits[index];
    const mid = (s.from + s.to) / 2;
    setCursor(d.series.km.findIndex((km) => km >= mid - 1e-9));
  };
  const typeLabel = RUN_TYPES[r.type].split("·")[0];
  // ⑳ 인증 카드(20-P2): 이 기록 + 같은 날 기록(6개까지 · 짧은 기록 빼고). 길 · 심박 · 칼로리는 카드에 없어요.
  const today = useToday();
  const certRecords = useMemo(() => sameDayRecords(detailCertRecords(r, d.splits, storyDetail.run.date, LOG_ALL, RUN_TYPES), r.date), [r, d.splits, storyDetail.run.date]);
  const meta = `${fullDate(r.date)} · ${r.start} · ${r.place}`;

  return (
    <div className="lgd">
      <nav className="ui-crumb" aria-label="현재 위치">
        <A href="/log/">기록</A><span aria-hidden="true">›</span><span aria-current="page">{md(r.date).replace(/ .$/, "")} {r.name}</span>
      </nav>
      <header className="ui-head lgd-head">
        <div>
          <h1 id="page-title">{d.title}</h1>
          <div className="lgd-chips">
            <Chip tone="coral">{typeLabel}</Chip>
            {d.planName && <Chip tone="line">{d.planName}</Chip>}
            <Chip tone={d.chip.tone}>{d.chip.tone === "green" && <span aria-hidden="true">✓</span>}{d.chip.text}</Chip>
          </div>
          <p className="ui-head-meta">{meta}</p>
        </div>
        <div className="ui-head-actions">
          <button type="button" className={buttonClass({ variant: "primary" })} onClick={() => setShare(true)} aria-haspopup="dialog"><IconShare size={18} />공유 카드 만들기</button>
        </div>
      </header>

      {/* 위 띠: 지도 2/3 + 핵심 숫자 1/3 */}
      <div className="lgd-top">
        <section className="lgd-map" aria-label="달린 길">
          <RunMap run={r} path={d.path} km={r.km} label={`${r.place} ${r.km.toFixed(2)}km 달린 길 · 출발·도착 200m 가림`} bands={bands} splits={d.splits} activeSplit={activeSplit} cursorKm={cursorKm} onPickSplit={pickSplit} />
          {d.target && (
            <ul className="lgd-map-key" aria-label="길 색">
              {d.target.phases.some((p) => p.tone !== "main") && <li><i data-t="warm" />워밍업·쿨다운</li>}
              <li><i data-t="main" />{d.target.phases.find((p) => p.tone === "main")?.label}</li>
            </ul>
          )}
          <p className="lgd-map-now" aria-live="polite">
            <b className="num">{cursorKm.toFixed(2)}<small>km</small></b>
            <span>페이스 <b className="num">{clock(d.series.pace[cursor])}</b></span>
            {d.series.hr && <span>심박 <b className="num">{d.series.hr[cursor]}</b></span>}
            <span>고도 <b className="num">{Math.round(d.series.elev[cursor])}m</b></span>
          </p>
          <div className="lgd-map-foot">
            <span className="lgd-hide">출발·도착 {HIDE_KM * 1000}m 가림</span>
            <span className="lgd-osm">예시 길 © OpenStreetMap</span>
            <a className="lgd-naver" href={naverSearch(SCENES[r.scene].naver)} target="_blank" rel="noopener noreferrer">네이버 지도에서 보기<IconExternal size={13} /></a>
          </div>
        </section>
        <section className="lgd-nums" aria-label="핵심 숫자">
          <p className="lgd-nums-km"><small>거리</small><b className="num">{r.km.toFixed(2)}</b><span>km</span></p>
          <dl>
            <div><dt>시간</dt><dd className="num">{r.time}</dd></div>
            <div><dt>평균 페이스</dt><dd><span className="num">{r.pace}</span><small>/km</small></dd></div>
            {r.hr != null && <div><dt>평균 심박</dt><dd><span className="num">{r.hr}</span><small>bpm</small></dd></div>}
            <div><dt>케이던스</dt>{r.cad != null ? <dd><span className="num">{r.cad}</span><small>spm</small></dd> : <dd className="lgd-na">이 기기는 안 줌</dd>}</div>
            <div><dt>오르막</dt><dd><span className="num">{r.elev}</span><small>m</small></dd></div>
            <div><dt>소모</dt><dd><span className="num">{d.kcal}</span><small>kcal</small></dd></div>
          </dl>
          <p className="lgd-xp"><b className="num">+{d.xp} XP</b><span>{r.km.toFixed(1)}km</span><A href="/me/" className="lgd-lv">Lv.{previewRunner.level}<IconChevronRight size={14} /></A></p>
        </section>
      </div>

      {/* 워치 자료: 달리기 자세 · 자세 점수 · 심폐(components/insights) */}
      <RunWatchCards runId={r.id} />

      <div className="lgd-cols">
        <div className="lgd-left">
          {d.target ? <TargetCard d={d} /> : null}
          <SplitsCard d={d} cursor={cursor} setCursor={setCursor} activeSplit={activeSplit} pickSplit={pickSplit} />
          {(d.zones || d.cadence) && <ZonesCard d={d} tab={zoneTab} setTab={setZoneTab} />}
          <DeeperCard d={d} />
        </div>
        <div className="lgd-right">
          {certRecords.length > 0 && (
            <section className="ui-card lgd-cert" aria-labelledby="lgd-cert-title">
              <div className="lgd-card-head"><h2 id="lgd-cert-title" className="ui-card-title">기록 카드</h2></div>
              {/* 이 화면 기록은 미리 보기(예시 러너) 자료라 [인증] 없음 — 진짜 내 기록 화면이 생기면 mine 을 켜요. */}
              <CertBox records={certRecords} today={today} mine={false} />
            </section>
          )}
          <CoachCard d={d} />
          <WeatherCard d={d} />
          <ShoeCard d={d} />
          <SourceCard d={d} />
        </div>
      </div>

      <div className="lgd-bottom">
        <div className="lgd-quiet">
          {r.src === "merged" && <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => toast(PREVIEW_NOTE)}>기록 나누기</button>}
          <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => toast(PREVIEW_NOTE)}><IconDownload size={15} />GPX 내보내기</button>
          <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => toast(PREVIEW_NOTE)}><IconTrash size={15} />지우기</button>
        </div>
        <nav className="lgd-pager" aria-label="다른 기록">
          {d.older ? <A className={buttonClass({ variant: "secondary", size: "sm" })} href={`/log/${d.older.slug}/`}><IconChevronLeft size={15} />{d.older.label}</A> : <span />}
          {d.prev ? <A className={buttonClass({ variant: "secondary", size: "sm" })} href={`/log/${d.prev.slug}/`}>{d.prev.label}<IconChevronRight size={15} /></A> : <span />}
        </nav>
      </div>

      {/* 휴대폰: 코랄은 화면 맨 아래 고정 버튼 하나 */}
      <div className="lgd-fab"><button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true })} onClick={() => setShare(true)} aria-haspopup="dialog"><IconShare size={18} />공유 카드 만들기</button></div>

      <ShareModal d={d} open={share} onClose={() => setShare(false)} />
    </div>
  );
}

// ── 목표와 실제 ──
function TargetCard({ d }: { d: RunDetail }) {
  const t = d.target!;
  // 느린 쪽이 왼쪽, 빠른 쪽이 오른쪽(보드와 같다).
  const slow = t.high + 25;
  const fast = t.low - 15;
  const pos = (sec: number) => `${Math.max(2, Math.min(98, ((slow - sec) / (slow - fast)) * 100)).toFixed(1)}%`;
  const ok = t.actual >= t.low && t.actual <= t.high;
  const total = t.phases.reduce((s, p) => s + p.sec, 0);
  return (
    <section className="ui-card lgd-target" aria-labelledby="lgd-target-title">
      <div className="lgd-card-head"><h2 id="lgd-target-title" className="ui-card-title">목표와 실제</h2><span className="ui-meta">{t.label}</span></div>
      <div className="lgd-target-nums">
        <p><small>목표</small><b className="num lgd-green">{t.range}</b><span>/km</span></p>
        <p className="r"><small>실제</small><b className="num" data-ok={ok || undefined}>{clock(t.actual)}</b><span>/km</span></p>
      </div>
      <div className="lgd-gauge" role="img" aria-label={`목표 ${t.range}, 실제 ${clock(t.actual)}${ok ? ", 목표 안" : t.actual < t.low ? ", 목표보다 빠름" : ", 목표보다 느림"}`}>
        <span className="lgd-gauge-band" style={{ left: pos(t.high), width: `calc(${pos(t.low)} - ${pos(t.high)})` }} />
        <span className="lgd-gauge-dot" style={{ left: pos(t.actual) }} />
        <span className="lgd-gauge-l" style={{ left: 0 }}>{clock(slow)}</span>
        <span className="lgd-gauge-l g" style={{ left: pos(t.high) }}>{clock(t.high)}</span>
        <span className="lgd-gauge-l g" style={{ left: pos(t.low) }}>{clock(t.low)}</span>
        <span className="lgd-gauge-l" style={{ right: 0 }}>{clock(fast)}</span>
      </div>
      <div className="lgd-phases">
        {t.phases.map((p) => <span key={p.label} data-t={p.tone} style={{ flexGrow: p.sec / total }} />)}
      </div>
      <ul className="lgd-phase-list">
        {t.phases.map((p) => <li key={p.label}><b><i data-t={p.tone} />{p.label}</b><span className="num">{p.km.toFixed(2)}km · {clock(p.sec)} · {clock(p.sec / p.km)}</span></li>)}
      </ul>
    </section>
  );
}

// ── 1km마다: 표 + 페이스·심박·고도 그래프(같은 위치) ──
const CW = 600;
function linePoints(values: readonly number[], kms: readonly number[], total: number, lo: number, hi: number, h: number, invert = false) {
  return values.map((v, i) => {
    const x = (kms[i] / total) * CW;
    const t = (v - lo) / (hi - lo || 1);
    const y = invert ? t * h : h - t * h;
    return `${x.toFixed(1)},${Math.max(0, Math.min(h, y)).toFixed(1)}`;
  }).join(" ");
}

function SplitsCard({ d, cursor, setCursor, activeSplit, pickSplit }: { d: RunDetail; cursor: number; setCursor: (i: number) => void; activeSplit: number; pickSplit: (i: number) => void }) {
  const r = d.run;
  const { km, pace, hr, elev } = d.series;
  const paceLo = Math.min(...pace) - 8;
  const paceHi = Math.max(...pace) + 8;
  const elevLo = Math.min(...elev) - 2;
  const elevHi = Math.max(...elev) + 3;
  const hrLo = hr ? Math.min(100, Math.min(...hr) - 5) : 0;
  const hrHi = hr ? Math.max(180, Math.max(...hr) + 4) : 1;
  const splitPaces = d.splits.map((s) => s.pace);
  const best = Math.min(...d.splits.filter((s) => s.to - s.from > 0.99).map((s) => s.pace));
  const barW = (s: Split) => `${(40 + (60 * (Math.max(...splitPaces) - s.pace)) / (Math.max(...splitPaces) - Math.min(...splitPaces) || 1)).toFixed(1)}%`;
  const x = (k: number) => `${((k / r.km) * 100).toFixed(2)}%`;
  const active = d.splits[activeSplit];
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    const frac = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const want = frac * r.km;
    let nearest = 0;
    for (let i = 1; i < km.length; i += 1) if (Math.abs(km[i] - want) < Math.abs(km[nearest] - want)) nearest = i;
    if (nearest !== cursor) setCursor(nearest);
  };
  const ticks = Array.from({ length: Math.floor(r.km) + 1 }, (_, i) => i).filter((i) => r.km <= 8 || i % 2 === 0);
  const avgPace = toSec(r.pace);
  const target = d.target;

  return (
    <section className="ui-card lgd-splits" aria-labelledby="lgd-splits-title">
      <div className="lgd-card-head">
        <h2 id="lgd-splits-title" className="ui-h2">1km마다</h2>
        <p className="lgd-now" aria-hidden="true">
          <span className="ui-chip ui-chip--navy num">{km[cursor].toFixed(2)}km</span>
          <span className="ui-chip ui-chip--line"><i className="k-p" />페이스 <b className="num">{clock(pace[cursor])}</b></span>
          {hr && <span className="ui-chip ui-chip--line"><i className="k-h" />심박 <b className="num">{hr[cursor]}</b></span>}
          <span className="ui-chip ui-chip--line"><i className="k-e" />고도 <b className="num">{Math.round(elev[cursor])}m</b></span>
        </p>
      </div>
      <div className="lgd-split-grid">
        <table className="lgd-table">
          <caption className="sr-only">1km마다 페이스·심박·케이던스·고도</caption>
          <thead><tr><th scope="col">구간</th><th scope="col" className="lgd-bar-h">빠르기</th><th scope="col" className="r">페이스</th>{hr && <th scope="col" className="r">심박</th>}<th scope="col" className="r">케이던스</th><th scope="col" className="r">고도</th></tr></thead>
          <tbody>
            {d.splits.map((s, i) => {
              const tone = phaseOf(d, (s.from + s.to) / 2);
              return (
                <tr key={s.label} aria-current={i === activeSplit ? "true" : undefined}>
                  <th scope="row"><button type="button" onClick={() => pickSplit(i)} aria-pressed={i === activeSplit}><b className="num">{s.label}</b>{s.to - s.from > 0.99 && <small>km</small>}</button></th>
                  <td className="lgd-bar"><span data-t={tone} style={{ width: barW(s) }} /></td>
                  <td className="r"><b className="num" data-best={s.pace === best || undefined}>{clock(s.pace)}</b></td>
                  {hr && <td className="r num">{s.hr}</td>}
                  <td className="r num" aria-label={s.cad == null ? "없음" : undefined}>{s.cad ?? ""}</td>
                  <td className="r num">{s.elev > 0 ? "+" : s.elev < 0 ? "−" : ""}{Math.abs(s.elev)}<small>m</small></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ChartToggles runId={r.id} />
        <div className="lgd-charts" onPointerMove={move} onPointerDown={move} role="img" aria-label={`페이스·${hr ? "심박·" : ""}고도 그래프. 평균 페이스 ${r.pace}${r.hr ? `, 평균 심박 ${r.hr}` : ""}, 오르막 ${r.elev}m`}>
          <div className="lgd-chart" data-k="pace">
            <p><b>페이스</b><span>평균 <b className="num">{r.pace}</b></span></p>
            <div className="lgd-plot">
              {target && (() => {
                // 목표 범위가 그래프 밖으로 나가면 그래프 안쪽까지만 칠한다.
                const top = Math.max(0, Math.min(100, ((target.low - paceLo) / (paceHi - paceLo)) * 100));
                const bottom = Math.max(0, Math.min(100, ((target.high - paceLo) / (paceHi - paceLo)) * 100));
                return bottom > top ? <span className="lgd-tband" style={{ top: `${top}%`, height: `${bottom - top}%` }} /> : null;
              })()}
              {active && <span className="lgd-kband" style={{ left: x(active.from), width: `calc(${x(active.to)} - ${x(active.from)})` }} />}
              <svg viewBox={`0 0 ${CW} 100`} preserveAspectRatio="none" aria-hidden="true">
                <line x1="0" x2={CW} y1={((avgPace - paceLo) / (paceHi - paceLo)) * 100} y2={((avgPace - paceLo) / (paceHi - paceLo)) * 100} className="lgd-avg" vectorEffect="non-scaling-stroke" />
                <polyline points={linePoints(pace, km, r.km, paceLo, paceHi, 100, true)} className="lgd-line" data-k="pace" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="lgd-ylab" style={{ top: 0 }}>{clock(paceLo + 8)}</span>
              <span className="lgd-ylab" style={{ bottom: 0 }}>{clock(paceHi - 8)}</span>
              <span className="lgd-cur" style={{ left: x(km[cursor]) }}><i style={{ top: `${((pace[cursor] - paceLo) / (paceHi - paceLo)) * 100}%` }} /></span>
            </div>
          </div>
          {hr && (
            <div className="lgd-chart" data-k="hr">
              <p><b>심박</b><span>평균 <b className="num">{r.hr}</b></span></p>
              <div className="lgd-plot">
                {HR_ZONES.slice(1).map((zone, z) => {
                  const top = Math.max(0, (hrHi - Math.min(hrHi, zone.hi)) / (hrHi - hrLo)) * 100;
                  const bottom = Math.max(0, (hrHi - Math.max(hrLo, zone.lo)) / (hrHi - hrLo)) * 100;
                  return <span key={zone.name} className="lgd-zband" style={{ top: `${top}%`, height: `${bottom - top}%`, background: ZONE_COLORS[z + 1] }} />;
                })}
                {active && <span className="lgd-kband" style={{ left: x(active.from), width: `calc(${x(active.to)} - ${x(active.from)})` }} />}
                <svg viewBox={`0 0 ${CW} 100`} preserveAspectRatio="none" aria-hidden="true">
                  <polyline points={linePoints(hr, km, r.km, hrLo, hrHi, 100)} className="lgd-line" data-k="hr" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="lgd-ylab" style={{ top: 0 }}>{hrHi}</span>
                <span className="lgd-ylab" style={{ bottom: 0 }}>{hrLo}</span>
                <span className="lgd-cur" style={{ left: x(km[cursor]) }}><i style={{ top: `${((hrHi - hr[cursor]) / (hrHi - hrLo)) * 100}%` }} /></span>
              </div>
            </div>
          )}
          <ExtraCharts runId={r.id} km={r.km} splits={d.splits} cursorKm={km[cursor]} />
          <div className="lgd-chart lgd-chart--short" data-k="elev">
            <p><b>고도</b><span>오르막 <b className="num">{r.elev}m</b></span></p>
            <div className="lgd-plot">
              {active && <span className="lgd-kband" style={{ left: x(active.from), width: `calc(${x(active.to)} - ${x(active.from)})` }} />}
              <svg viewBox={`0 0 ${CW} 60`} preserveAspectRatio="none" aria-hidden="true">
                <polygon points={`0,60 ${linePoints(elev, km, r.km, elevLo, elevHi, 60)} ${CW},60`} className="lgd-area" />
                <polyline points={linePoints(elev, km, r.km, elevLo, elevHi, 60)} className="lgd-line" data-k="elev" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="lgd-ylab" style={{ top: 0 }}>{Math.round(elevHi)}m</span>
              <span className="lgd-cur" style={{ left: x(km[cursor]) }}><i style={{ top: `${((elevHi - elev[cursor]) / (elevHi - elevLo)) * 100}%` }} /></span>
            </div>
            <div className="lgd-xaxis" aria-hidden="true">{ticks.map((t) => <span key={t} style={{ left: x(t) }}>{t === 0 ? "0" : `${t}km`}</span>)}</div>
          </div>
        </div>
      </div>
      <ul className="lgd-split-keys">
        {target && <>{target.phases.some((p) => p.tone !== "main") && <li><i data-t="warm" />워밍업·쿨다운</li>}<li><i data-t="main" />{target.phases.find((p) => p.tone === "main")?.label}</li><li><i data-t="target" />목표 {target.range}</li></>}
        <li><i data-t="best" />가장 빠른 km</li>
      </ul>
    </section>
  );
}

// ── 심박 구간 · 케이던스 ──
function ZonesCard({ d, tab, setTab }: { d: RunDetail; tab: "hr" | "cad"; setTab: (t: "hr" | "cad") => void }) {
  const r = d.run;
  const total = toSec(r.time);
  const cad = d.cadence;
  const cadLo = cad ? Math.min(...cad.perMinute) - 4 : 0;
  const cadHi = cad ? Math.max(...cad.perMinute) + 3 : 1;
  const mainZone = d.zones ? d.zones.indexOf(Math.max(...d.zones)) : -1;
  const mainLabel = d.target?.phases.find((p) => p.tone === "main")?.label;
  return (
    <section className="ui-card lgd-zones" aria-labelledby="lgd-zones-title">
      <div className="lgd-card-head">
        <h2 id="lgd-zones-title" className="ui-card-title">{d.zones && cad ? "심박 구간 · 케이던스" : d.zones ? "심박 구간" : "케이던스"}</h2>
        {d.zones && cad ? <Segmented label="보기" value={tab} onChange={setTab} options={[{ value: "hr", label: "심박 구간" }, { value: "cad", label: "케이던스" }]} /> : <span className="ui-meta">{cad ? "로봄 · 휴대폰" : "케이던스 · 이 기기는 안 줌"}</span>}
      </div>
      {tab === "hr" && d.zones ? (
        <div>
          <dl className="lgd-big2"><div><dt>평균</dt><dd><b className="num">{r.hr}</b><small>bpm</small></dd></div><div><dt>최고</dt><dd><b className="num">{d.hrMax}</b><small>bpm</small></dd></div></dl>
          <div className="lgd-zbar" aria-hidden="true">{d.zones.map((sec, z) => <span key={z} style={{ flexGrow: Math.max(sec, total * 0.012), background: ZONE_COLORS[z] }} />)}</div>
          <ul className="lgd-zlist">
            {HR_ZONES.map((zone, z) => (
              <li key={zone.name} data-on={z === mainZone || undefined}>
                <b><i style={{ background: ZONE_COLORS[z] }} />{zone.name}</b>
                <span className="ui-meta">{zone.range}{z === mainZone && mainLabel && <span className="ui-chip ui-chip--gold">{mainLabel}</span>}</span>
                <b className="num r">{clock(d.zones![z])}</b>
                <span className="ui-meta r">{Math.round((d.zones![z] / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      ) : cad ? (
        <div>
          <dl className="lgd-big2 lgd-big3"><div><dt>평균</dt><dd><b className="num">{cad.avg}</b><small>spm</small></dd></div><div><dt>최고</dt><dd><b className="num">{cad.max}</b><small>spm</small></dd></div><div><dt>보폭</dt><dd><b className="num">{cad.stride.toFixed(2)}</b><small>m</small></dd></div></dl>
          <div className="lgd-cad" role="img" aria-label={`분마다 케이던스, 평균 ${cad.avg}, 최고 ${cad.max}`}>
            <span className="lgd-ylab" style={{ top: 0 }}>{cadHi}</span>
            <span className="lgd-ylab" style={{ bottom: 0 }}>{cadLo}</span>
            <svg viewBox={`0 0 ${CW} 100`} preserveAspectRatio="none" aria-hidden="true">
              <polygon points={`0,100 ${cad.perMinute.map((v, i) => `${((i / Math.max(1, cad.perMinute.length - 1)) * CW).toFixed(1)},${(100 - ((v - cadLo) / (cadHi - cadLo)) * 100).toFixed(1)}`).join(" ")} ${CW},100`} className="lgd-area" data-k="cad" />
              <polyline points={cad.perMinute.map((v, i) => `${((i / Math.max(1, cad.perMinute.length - 1)) * CW).toFixed(1)},${(100 - ((v - cadLo) / (cadHi - cadLo)) * 100).toFixed(1)}`).join(" ")} className="lgd-line" data-k="cad" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="lgd-xaxis" aria-hidden="true">{[0, 10, 20, 30, 40, 50, 60, 70, 80].filter((m) => m < cad.perMinute.length - 3).map((m) => <span key={m} style={{ left: `${(m / Math.max(1, cad.perMinute.length - 1)) * 100}%` }}>{m === 0 ? "0" : `${m}분`}</span>)}</div>
        </div>
      ) : null}
    </section>
  );
}

// ── 더 깊이(프리미엄): 심박 구간 분석 + 지난번의 나 ──
function DeeperCard({ d }: { d: RunDetail }) {
  const r = d.run;
  return (
    <section className="ui-card lgd-deep" aria-labelledby="lgd-deep-title">
      <div className="lgd-card-head"><h2 id="lgd-deep-title" className="ui-card-title">더 깊이 보기 <PremiumChip /></h2><span className="ui-meta">최근 {RUN_TYPES[r.type].split("·")[0]} 3번과 비교</span></div>
      <div className="lgd-deep-art" aria-hidden="true">
        <div className="lgd-deep-rows">
          {[[8, 30, 32, 26, 4], [6, 28, 36, 26, 4], [7, 24, 38, 27, 4]].map((row, i) => <span key={i}>{row.map((w, z) => <i key={z} style={{ width: `${w}%`, background: ZONE_COLORS[z] }} />)}</span>)}
        </div>
        <svg viewBox="0 0 300 80" preserveAspectRatio="none"><path d="M0 60 C 40 30, 80 50, 120 34 S 200 20, 240 30 S 290 40, 300 22" className="lgd-deep-line" /><path d="M0 50 C 50 40, 90 58, 130 44 S 210 34, 250 44 S 290 30, 300 34" className="lgd-deep-line b" /></svg>
        <p><b className="num">−4 bpm</b><b className="num">−0:06</b><b className="num">+3 spm</b></p>
      </div>
      <div className="lgd-deep-text">
        <ul>
          <li>같은 페이스에서 심박이 얼마나 내려왔는지</li>
          <li>지난번의 나와 구간마다 앞섬·뒤처짐</li>
          <li>달리는 중 목소리 안내</li>
        </ul>
        <A className="lgd-link" href="/premium/">프리미엄 보기<IconChevronRight size={14} /></A>
      </div>
    </section>
  );
}

// ── 오른쪽 칸 ──
function CoachCard({ d }: { d: RunDetail }) {
  const next = d.coach.next;
  return (
    <section className="ui-card lgd-coach" aria-labelledby="lgd-coach-title">
      <h2 id="lgd-coach-title" className="lgd-coach-h"><span aria-hidden="true">봄</span>코치 한마디</h2>
      <p className="lgd-coach-t">{d.coach.text}</p>
      <dl className="lgd-coach-2">
        <div><dt>가장 빠른 km</dt><dd><b className="num">{clock(d.coach.fastest.pace)}</b><small>{d.coach.fastest.label}</small></dd></div>
        {d.coach.mainHr != null
          ? <div><dt>{d.coach.mainLabel}</dt><dd><b className="num">{d.coach.mainHr}</b><small>bpm</small></dd></div>
          : <div><dt>평균 케이던스</dt><dd>{d.cadence ? <><b className="num">{d.cadence.avg}</b><small>spm</small></> : "이 기기는 안 줌"}</dd></div>}
      </dl>
      {next.name && (
        <A className="lgd-next" href={next.today ? "/today/" : "/plan/"}>
          <span><small>다음 훈련 · {md(next.date)}</small><b>{next.name}</b></span>
          {next.today && <span className="ui-chip ui-chip--coral">오늘</span>}
          <IconChevronRight size={16} />
        </A>
      )}
    </section>
  );
}

function WeatherCard({ d }: { d: RunDetail }) {
  const w = d.weather;
  return (
    <section className="ui-card lgd-weather" aria-labelledby="lgd-weather-title">
      <div className="lgd-card-head"><h2 id="lgd-weather-title" className="ui-card-title">그때 날씨</h2><span className="ui-meta">{d.run.start} · {w.sky}</span></div>
      <dl className="lgd-w">
        <div><dt>기온</dt><dd className="num">{w.temp}°</dd></div>
        <div><dt>체감</dt><dd className="num">{w.feel}</dd></div>
        <div><dt>러닝 점수</dt><dd><span className="num lgd-green">{w.score}</span><small>점</small></dd></div>
        <div><dt>바람</dt><dd>{w.wind}</dd></div>
        <div><dt>습도</dt><dd>{w.humidity}%</dd></div>
        <div><dt>미세먼지</dt><dd>{w.pm}</dd></div>
      </dl>
    </section>
  );
}

function ShoeCard({ d }: { d: RunDetail }) {
  const s = d.shoe;
  const alert = s.after / s.max > 0.95;
  const other = Object.values(SHOES).find((shoe) => shoe.name !== s.name)!;
  return (
    <section className="ui-card lgd-shoe" aria-labelledby="lgd-shoe-title">
      <div className="lgd-card-head"><h2 id="lgd-shoe-title" className="ui-card-title">신발</h2><span className="ui-meta">이번 달리기 +{s.add.toFixed(1)}km</span></div>
      <p className="lgd-shoe-name"><b>{s.name}</b><small>{s.since} · 러닝 {s.runs}회</small></p>
      <div className="lgd-shoe-bar" data-alert={alert || undefined}><span style={{ width: `${Math.min(100, (s.after / s.max) * 100).toFixed(1)}%` }} /></div>
      <p className="row-between lgd-shoe-km"><span><b className="num">{s.after}</b> / {s.max}km</span>{alert ? <span className="lgd-alert">교체 시기</span> : <span className="ui-meta">{s.max - s.after}km 남음</span>}</p>
      <p className="row-between lgd-shoe-other"><span className="ui-meta">다른 신발 <b>{other.name}</b></span><span className="ui-meta"><b className="num">{other.now}</b> / {other.max}km</span></p>
    </section>
  );
}

function SourceCard({ d }: { d: RunDetail }) {
  const r = d.run;
  const merged = r.src === "merged";
  const rows: { what: string; from: "watch" | "robom" }[] = merged
    ? [{ what: "거리 · 페이스 · 심박", from: "watch" }, { what: "달린 길 · 휴대폰 GPS", from: "robom" }, { what: "구간 · 목표 페이스", from: "robom" }]
    : r.src === "watch"
      ? [{ what: `거리 · 페이스 · ${r.hr ? "심박 · " : ""}케이던스`, from: "watch" }, { what: "달린 길 · 워치 GPS", from: "watch" }]
      : [{ what: "거리 · 페이스 · 케이던스", from: "robom" }, { what: "달린 길 · 휴대폰 GPS", from: "robom" }, { what: "구간 · 목표 페이스", from: "robom" }];
  const name = { watch: "갤럭시 워치", robom: "로봄" } as const;
  return (
    <section className="ui-card lgd-source" aria-labelledby="lgd-source-title">
      <div className="lgd-card-head"><h2 id="lgd-source-title" className="ui-card-title">기록 출처</h2>{merged ? <Chip tone="green">합친 기록</Chip> : <Chip>{r.src === "watch" ? "워치 기록" : "로봄 기록"}</Chip>}</div>
      {merged && d.robom && (
        <div className="lgd-src2">
          <div data-s="watch"><p><IconWatch size={16} /><b>갤럭시 워치</b><small>헬스 커넥트</small></p><span><b className="num">{r.km.toFixed(2)}</b>km · {r.time} · {r.pace}/km</span></div>
          <span className="lgd-plus" aria-hidden="true">+</span>
          <div data-s="robom"><p><IconRobom size={16} /><b>로봄</b><small>{previewRunner.phone}</small></p><span><b className="num">{d.robom.km.toFixed(2)}</b>km · {d.robom.time} · {d.robom.pace}/km</span></div>
        </div>
      )}
      <ul className="lgd-src-rows">
        {rows.map((row) => <li key={row.what}><span>{row.what}</span><b data-s={row.from}><i />{name[row.from]}</b></li>)}
        {!r.hr && <li><span>심박</span><span className="ui-meta">워치 없이 달림</span></li>}
      </ul>
      {merged && <p className="lgd-src-xp"><span>XP · 거리 · 배지는 한 번만</span><b className="num">+{d.xp} XP</b></p>}
    </section>
  );
}

// ── 공유 카드 창 ──
function ShareModal({ d, open, onClose }: { d: RunDetail; open: boolean; onClose: () => void }) {
  const r = d.run;
  const [show, setShow] = useState({ route: true, pace: true, date: true });
  const [design, setDesign] = useState<"map" | "num">("map");
  const scene = SCENES[r.scene];
  // 공유 카드에도 출발·도착 200m 는 그리지 않는다. 길을 카드 칸에 맞춰 줄인다.
  const route = useMemo(() => {
    const pts = scene.route;
    const k0 = Math.floor((HIDE_KM / r.km) * pts.length);
    const k1 = Math.ceil((1 - HIDE_KM / r.km) * pts.length);
    const vis = pts.slice(k0, k1);
    const xs = vis.map((p) => p[0]);
    const ys = vis.map((p) => p[1]);
    const minX = Math.min(...xs); const maxX = Math.max(...xs); const minY = Math.min(...ys); const maxY = Math.max(...ys);
    const scale = Math.min(220 / (maxX - minX || 1), 110 / (maxY - minY || 1));
    const ox = 20 + (220 - (maxX - minX) * scale) / 2;
    const oy = 15 + (110 - (maxY - minY) * scale) / 2;
    return vis.map(([x, y]) => `${(ox + (x - minX) * scale).toFixed(1)},${(oy + (y - minY) * scale).toFixed(1)}`).join(" ");
  }, [scene, r.km]);
  const flip = (key: keyof typeof show) => setShow({ ...show, [key]: !show[key] });
  const send = () => { onClose(); openOverlay("phone"); };

  return (
    <Modal open={open} onClose={onClose} title="공유 카드 만들기" wide labelledBy="lgd-share-title">
      <div className="lgd-share">
        <figure className="lgd-card-prev" data-design={design} aria-label="공유 카드 미리 보기">
          <div className="lgd-card-top"><b>로봄</b>{show.date && <span className="num">{r.date.replaceAll("-", ".")}</span>}</div>
          {design === "map" && show.route && <svg viewBox="0 0 260 140" aria-hidden="true"><polyline points={route} className="lgd-card-route" /></svg>}
          {design === "num" && <p className="lgd-card-big num">{r.pace}<small>/km</small></p>}
          <figcaption>
            <small>{d.title} · {r.place}</small>
            <p className="lgd-card-km"><b className="num">{r.km.toFixed(2)}</b><span>km</span></p>
            <p className="lgd-card-sub"><span><small>시간</small><b className="num">{r.time}</b></span>{show.pace && <span><small>평균</small><b className="num">{r.pace}</b></span>}<em>{STREAK_WEEKS}주 연속</em></p>
          </figcaption>
        </figure>
        <div className="lgd-share-opts">
          <p className="ui-label" id="lgd-design-l">디자인</p>
          <div className="lgd-designs" role="group" aria-labelledby="lgd-design-l">
            <button type="button" aria-pressed={design === "map"} onClick={() => setDesign("map")}>지도</button>
            <button type="button" aria-pressed={design === "num"} onClick={() => setDesign("num")}>숫자</button>
            <button type="button" disabled>사진 <PremiumChip /></button>
            <button type="button" disabled>영상 <PremiumChip /></button>
          </div>
          <p className="ui-label" id="lgd-show-l">넣을 것</p>
          <div className="lgd-shows" role="group" aria-labelledby="lgd-show-l">
            <button type="button" className="ui-chip" aria-pressed={show.route} onClick={() => flip("route")}>달린 길</button>
            <button type="button" className="ui-chip" aria-pressed={show.pace} onClick={() => flip("pace")}>평균 페이스</button>
            <button type="button" className="ui-chip" aria-pressed={show.date} onClick={() => flip("date")}>날짜</button>
          </div>
          <p className="lgd-share-note">출발·도착 200m 가림</p>
          <div className="lgd-share-acts">
            <button type="button" className={buttonClass({ variant: "primary" })} data-overlay="phone" onClick={send}>휴대폰으로 보내기</button>
            <button type="button" className={buttonClass({ variant: "secondary" })} onClick={() => toast(PREVIEW_NOTE)}>링크 복사</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

