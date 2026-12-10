// 그린 하늘 + 러닝 점수 게이지 + 24시간 띠(24판 PcToday·Main 히어로). 오늘 화면과 첫 화면 점수 카드가 같이 쓴다.
// 그림에는 사람이 없다(캐릭터는 옷차림 칸에만). 하늘 6가지는 진짜 날씨와 시각으로 고른다(lib/today-model skyKind).
import type { CSSProperties } from "react";
import type { ScoredHour } from "@/lib/score";
import { GRADE, hourLabel, rangeLabel, windowWhy, type Run, type SkyKind } from "@/lib/today-model";
import { RAIN_POP_LINE, rainIntensity, type RainIntensity } from "@/lib/weather/rain-text";
import "./sky.css";

/** 비 세기 → 그림 단계(0 없음 · 1 약한 비 · 2 보통 비 · 3 강한 비 이상). 기상청 1시간 강수량 기준(lib/weather/rain-text). */
export function rainLevel(kind: SkyKind, mm: number): 0 | 1 | 2 | 3 {
  if (kind !== "rain") return 0;
  return mm >= 15 ? 3 : mm >= 3 ? 2 : 1;
}

// 빗방울 자리(0..1): 씨앗마다 같은 자리라 그릴 때마다 흔들리지 않는다.
const DROP_SPOTS = Array.from({ length: 48 }, (_, index) => [((index * 0.618034) % 1), ((index * 0.381966 + (index % 3) * 0.17) % 1)] as const);
const DROP = { 1: { n: 14, len: 0, w: 2.2 }, 2: { n: 28, len: 22, w: 1.8 }, 3: { n: 48, len: 38, w: 2.4 } } as const;

/** 점수 카드 배경(§57, Claude Design 시안 "점수 카드 배경 · 비 세기 3가지"): 하늘 + 둥근 언덕 두 겹 + 달리기 길 점선. 비는 세기마다 다른 그림. */
export function SkyScene({ kind, seed, tower, wide = true, rainMm = 0 }: { kind: SkyKind; seed: number; tower: boolean; wide?: boolean; rainMm?: number }) {
  const W = wide ? 1120 : 560;
  const H = wide ? 392 : 280;
  const k = (seed % 7) / 7;
  const y1 = H * 0.7;
  const y2 = H * 0.82;
  const back = `M0 ${y1} C${W * 0.2} ${y1 - 46 - k * 20} ${W * 0.4} ${y1 - 14} ${W * 0.6} ${y1 - 4} S${W * 0.85} ${y1 - 44 + k * 16} ${W} ${y1 - 18} V${H} H0Z`;
  const front = `M0 ${y2} C${W * 0.24} ${y2 - 30} ${W * 0.46} ${y2 - 10 + k * 8} ${W * 0.7} ${y2} S${W * 0.9} ${y2 - 22} ${W} ${y2 - 12} V${H} H0Z`;
  const trail = `M${W * 0.06} ${H - 8} C${W * 0.26} ${H - 34} ${W * 0.44} ${H - 26} ${W * 0.6} ${H - 20} S${W * 0.86} ${H - 36} ${W * 0.96} ${H - 28}`;
  const level = rainLevel(kind, rainMm);
  const drop = level ? DROP[level] : null;
  const tx = W * (0.68 + k * 0.08);
  return (
    <div className="sky-scene" aria-hidden="true">
      <div className="sky-sun" />
      {kind === "night" && <div className="sky-stars" />}
      <i className="sky-cl c1" /><i className="sky-cl c2" /><i className="sky-cl c3" />
      <svg className="sky-land" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
        {tower && <path className="tw" d={`M${tx} ${y1 - 30} l4 -64 h4 l4 64 Z M${tx - 6} ${y1 - 74} h28 v10 h-28 Z`} />}
        <path className="back" d={back} />
        <path className="front" d={front} />
        <circle className="tree" cx={W * (0.12 + k * 0.05)} cy={y2 - 16} r={wide ? 14 : 9} />
        <circle className="tree" cx={W * (0.86 - k * 0.04)} cy={y2 - 20} r={wide ? 11 : 7} />
        <path className="trail" d={trail} />
        {level >= 2 && [0.18, 0.5, 0.78].map((x) => <ellipse key={x} className="pud" cx={W * x} cy={H - 10} rx={level === 3 ? 16 : 11} ry={3} />)}
      </svg>
      {drop && (
        <svg className="sky-drops" data-lvl={level} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" focusable="false">
          {[0, 1].map((copy) => (
            <g key={copy} className="fall" style={{ transform: `translateY(${copy ? -100 : 0}%)` }}>
              {DROP_SPOTS.slice(0, drop.n).map(([x, y], index) => drop.len
                ? <line key={index} x1={x * W} y1={y * H} x2={x * W - drop.len * 0.26} y2={y * H + drop.len} strokeWidth={drop.w} />
                : <circle key={index} cx={x * W} cy={y * H} r={drop.w * 0.8} />)}
            </g>
          ))}
        </svg>
      )}
      {kind === "snow" && Array.from({ length: 14 }, (_, index) => <i key={index} className="sky-flake" style={{ left: `${(index * 37) % 100}%`, animationDelay: `${-(index * 0.6)}s`, animationDuration: `${7 + (index % 4)}s` }} />)}
    </div>
  );
}

/** 반원 게이지(0~100). 큰 숫자는 안쪽에. score 가 없으면 빈 게이지. */
export function ScoreGauge({ score, levelKey, id }: { score: number | null; levelKey: keyof typeof GRADE; id: string }) {
  const g = GRADE[levelKey];
  const cx = 170;
  const cy = 176;
  const R = 136;
  const s = score ?? 0;
  const th = Math.PI * (1 - s / 100);
  let ticks = "";
  for (let v = 0; v <= 100; v += 5) {
    const a = Math.PI * (1 - v / 100);
    const r0 = R + 13;
    const r1 = R + (v % 25 === 0 ? 20 : 16);
    ticks += `M${(cx + r0 * Math.cos(a)).toFixed(1)} ${(cy - r0 * Math.sin(a)).toFixed(1)}L${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy - r1 * Math.sin(a)).toFixed(1)}`;
  }
  return (
    <div className="sky-gauge">
      <svg viewBox="0 0 340 196" aria-hidden="true" focusable="false">
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={g.g0} /><stop offset="1" stopColor={g.c} /></linearGradient></defs>
        <path className="tk" d={ticks} />
        <path className="trk" d="M34 176A136 136 0 0 1 306 176" pathLength={100} />
        {score != null && <path className="prg" d="M34 176A136 136 0 0 1 306 176" pathLength={100} stroke={`url(#${id})`} strokeDasharray={`${s} 100`} />}
        {score != null && <circle cx={(cx + R * Math.cos(th)).toFixed(1)} cy={(cy - R * Math.sin(th)).toFixed(1)} r="12" fill="#fff" stroke={g.c} strokeWidth="5" />}
      </svg>
      <span className="sky-gz l">0</span><span className="sky-gz r">100</span>
      <div className="sky-gin"><span className="k">지금 러닝 점수</span><span className="sc"><span className="num n">{score ?? "–"}</span><b>점</b></span></div>
    </div>
  );
}

const MARKS_WIDE: [number, string][] = [[0, "자정"], [3, "새벽 3시"], [6, "오전 6시"], [9, "오전 9시"], [12, "정오"], [15, "오후 3시"], [18, "오후 6시"], [21, "밤 9시"], [24, "자정"]];
const MARKS_NARROW: [number, string][] = [[0, "자정"], [6, "오전 6시"], [12, "정오"], [18, "오후 6시"], [24, "자정"]];
const pct = (value: number) => `${(value * 100).toFixed(3)}%`;
const STEPS: readonly RainIntensity[] = ["약한 비", "보통 비", "강한 비", "매우 강한 비"];
/** 비 막대 눈금 0~4: 기상청 세기 4단계(lib/weather/rain-text rainIntensity)와 같게. */
export const rainStep = (mm: number) => { const word = rainIntensity(mm); return word ? STEPS.indexOf(word) + 1 : 0; };
/** 띠 아래 칸 숫자(mm): 1 미만은 "<1", 아니면 반올림. 비가 없으면 빈칸(위 % 줄도 0%는 빈칸 — §4-18 숫자 0 안 찍음). */

/** 24시간 띠: 점수 색 한 줄 + 비 막대 고정 5칸 한 줄, 좋은 시간 괄호와 이유, 지금 선. */
/** 비 띠(simple): 비 확률 40% 이상(또는 비가 오는) 시간을 이어 묶어 한 번만 "비 60% · 약한 비"로 쓴다. 숫자 줄 대신. */
export function rainRuns(day: Pick<ScoredHour, "hour" | "pop" | "rain">[]) {
  const runs: { a: number; b: number; pop: number; mm: number }[] = [];
  for (const hour of day) {
    const wet = hour.pop >= RAIN_POP_LINE || hour.rain > 0;
    const last = runs.at(-1);
    if (!wet) continue;
    if (last && last.b === hour.hour) { last.b = hour.hour + 1; last.pop = Math.max(last.pop, hour.pop); last.mm = Math.max(last.mm, hour.rain); }
    else runs.push({ a: hour.hour, b: hour.hour + 1, pop: hour.pop, mm: hour.rain });
  }
  return runs;
}

/** 24시간 점수 띠(첫 화면·오늘 화면이 같이 씀, §47·§48). 색 막대만 두고, 비 오는 때만 물방울과 "비 60%".
 *  시간마다 점수·비 확률·양은 막대에 마우스를 올렸을 때만(title). */
export function ScoreBand({ day, now, best, label, narrow = false }: { day: ScoredHour[]; now: number | null; best: Run | null; label: string; narrow?: boolean }) {
  const good = best && best.avg >= 70 ? best : null;
  const gap = narrow ? 0.15 : 0.07; // 폰 띠(약 300px)에서 "지금" 알약과 옆 시각 글자가 겹치지 않을 거리
  const marks = (narrow ? MARKS_NARROW : MARKS_WIDE).filter(([hour]) => now == null || Math.abs(hour / 24 - now) > (hour % 24 === 0 ? gap + 0.04 : gap));
  return (
    <>
      <div className="sky-band" role="img" aria-label={label}>
        <span className="why" style={whyAt(good)}>{good ? `${good.avg}점 · ${windowWhy(good)}` : "70점 넘는 시간 없음"}</span>
        {good && <span className="bk" style={{ left: pct(good.a / 24), width: `calc(${pct((good.b - good.a) / 24)} - 2px)` }} />}
        {now != null && <span className="nw" style={{ left: pct(now) }} />}
        <div className="srow">
          {day.map((hour) => <i key={hour.time} title={hourTip(hour)} style={{ background: GRADE[hour.level.key].c, opacity: good && hour.hour >= good.a && hour.hour < good.b ? 1 : 0.6 }} />)}
        </div>
        <div className="sky-rain-runs" data-empty={rainRuns(day).length === 0 || undefined}>
          {rainRuns(day).map((run) => {
            const word = rainIntensity(run.mm);
            const hours = run.b - run.a;
            return (
              <span key={run.a} style={{ left: pct(run.a / 24), width: pct(hours / 24) }} data-short={hours < 4 || undefined} title={`${rangeLabel(run.a, run.b)} 비 ${Math.round(run.pop)}%${word ? ` · ${word}` : ""}`}>
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z" fill="currentColor" /></svg>
                <b>{hours < 4 ? `${Math.round(run.pop)}%` : `비 ${Math.round(run.pop)}%${word && hours >= 6 ? ` · ${word}` : ""}`}</b>
              </span>
            );
          })}
        </div>
      </div>
      <div className="sky-axis" aria-hidden="true">
        {marks.map(([hour, text]) => <span key={hour} className={hour % 6 ? "minor" : undefined} style={{ left: pct(hour / 24), transform: hour === 0 ? "none" : hour === 24 ? "translateX(-100%)" : "translateX(-50%)" }}>{text}</span>)}
        {now != null && <span className="nwl" style={{ left: pct(now), transform: "translateX(-50%)" }}>지금</span>}
      </div>
    </>
  );
}

export function RainLegend() {
  return (
    <div className="sky-rleg" aria-hidden="true"><b>비</b><span>물방울이 있는 때만 비 소식 · 시간마다 점수·비는 아래 날씨 자세히에서</span></div>
  );
}

/** 막대 하나에 마우스를 올렸을 때: "오후 3시 · 62점 · 비 60% · 약한 비". */
function hourTip(hour: ScoredHour) {
  const word = hour.rain > 0 ? rainIntensity(hour.rain) : "";
  return `${hourLabel(hour.hour)} · ${hour.score}점 · 비 ${Math.round(hour.pop)}%${word ? ` · ${word}` : ""}`;
}

/** 좋은 시간 이유 글자: 가운데에 두되, 띠 양 끝 근처면 끝에 맞춰 밖으로 넘치지 않게. */
function whyAt(good: Run | null): CSSProperties {
  if (!good) return { left: "50%" };
  const mid = (good.a + good.b) / 48;
  if (mid < 0.3) return { left: pct(Math.max(0, good.a / 24)), transform: "none" };
  if (mid > 0.7) return { left: pct(good.b / 24), transform: "translateX(-100%)" };
  return { left: pct(mid) };
}

export const bandLabel = (best: Run | null, rainText: string) => `24시간 러닝 점수.${best ? ` 가장 좋은 때 ${rangeLabel(best.a, best.b)} ${best.avg}점.` : ""}${rainText ? ` ${rainText}.` : ""}`;
