// 그린 하늘(24판 Main 히어로) — 첫 화면 점수 카드 배경. 오늘 화면은 2차부터 하늘 창(SkyWindow) · 하루 하늘 띠(DayBand)를 쓴다.
// 그림에는 사람이 없다(캐릭터는 옷차림 칸에만). 하늘 6가지는 진짜 날씨와 시각으로 고른다(lib/today-model skyKind).
import type { SkyKind } from "@/lib/today-model";
import "./sky.css";

/** 비 세기 → 그림 단계(0 없음 · 1 약한 비 · 2 보통 비 · 3 강한 비 이상). 기상청 1시간 강수량 기준(lib/weather/rain-text). */
function rainLevel(kind: SkyKind, mm: number): 0 | 1 | 2 | 3 {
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
