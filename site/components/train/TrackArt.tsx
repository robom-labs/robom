// 트랙 그림(MASTER_PLAN_V2 ⑯-4) — 훈련 하나 = 트랙 한 바퀴. 훈련 자료의 steps[] 에서 저절로 그린다(그림 파일 없음).
// 견본: v2/canvas/check/REF_track_arrows.png · v2/canvas/build.py track() (12/11 총괄). SVG + CSS 만(WebGL 없음).
//   길이 = 시간 · 색 = 구간 종류(훈련 색 토큰) · 강도 = 안쪽 레인부터 채운 줄 수(1~4) — 색만으로 나누지 않음
// mode
//   mini: 납작한 트랙 · 출발선(세로 줄 + ▶) · 가운데 "45분". w < 72 면 글 · 출발선 없이 고리만(주간 7칸).
//   big : 2.5D(세로 0.5배) · 받침 · 잔디 · 레인 줄 · 구간이 강도만큼 솟은 블록 · 방향 화살표 + 흐르는 빛 · 체크무늬 출발선 · 묶음 번호 깃발
//   live: 어두운 바탕 · 지난 구간 진하게 / 지금 구간 빛남 / 남은 구간 흐리게 · 흰 점(코랄 테두리)이 지금 자리 · 가운데 큰 시간
// 크기는 4가지만(⑱-1): size = chip 56×36(주간 칸 · 달력) · card 120×76(목록 · 표) · large 320×200(자세히) · live(앱 전체 폭).
//   한 줄 안에서는 한 크기만. 옛 mode(mini · big · live)는 그대로 받아요(mini → card, w < 72 면 chip · big → large).
// 그림 아래에 풀이 글 · 범례를 두지 않는다(구간 줄은 화면이 그림 밖에 따로: 번호 · 이름 · 시간 · 내 페이스).
import { paceOf, paceSetFor10k, type PaceSet } from "@/lib/plan-engine/paces";
import { STEP_NAME, type Step } from "@/lib/plan-engine/steps";
import { LANES, ariaOf, drawSpan, groupStarts, segAt, segments, stableId, stadium, type Seg } from "./track-geometry";
import "./track-art.css";

export type TrackArtMode = "mini" | "big" | "live";
export type TrackArtSize = "chip" | "card" | "large" | "live";
/** 정한 크기(px). live 는 앱 전체 폭이라 비율만 정함. */
export const TRACK_SIZES: Record<Exclude<TrackArtSize, "live">, { w: number; h: number }> = { chip: { w: 56, h: 36 }, card: { w: 120, h: 76 }, large: { w: 320, h: 200 } };
/** 옛 mode · w → 크기 하나. */
export function sizeOf(mode: TrackArtMode | undefined, w?: number): TrackArtSize {
  if (mode === "big") return "large";
  if (mode === "live") return "live";
  return w != null && w < 72 ? "chip" : "card";
}

export type TrackArtProps = {
  steps: readonly Step[];
  /** 크기 4가지(이것을 쓰세요). 없으면 mode · w 로 정해요. */
  size?: TrackArtSize;
  /** 옛 이름(mini · big · live). */
  mode?: TrackArtMode;
  /** 설계 너비(px). 그림은 부모 너비에 맞춰 늘고 줄지만 비율 · 줄 굵기는 이 값으로 정한다. mini 72 미만 = 고리만. */
  w?: number;
  /** live: 그림 높이(설계 px). 없으면 너비의 0.62. 폰 전체 화면에서는 더 높게 그려 가운데를 채워요. */
  h?: number;
  /** 구간 길이(시간)를 잴 페이스. 없으면 중급 기준(10K 55분). */
  paces?: PaceSet;
  /** 가운데 글자. mini 는 없으면 "총 분". live 는 큰 시간("1:12"). */
  mid?: string;
  /** live: 가운데 아래 작은 글자("빠르게 4/8"). */
  sub?: string;
  /** live: 지금 자리(0~1). */
  now?: number;
  /** big: 번호 깃발 없이. */
  noPins?: boolean;
  /** 움직임 멈춤(움직임 줄이기는 CSS 가 알아서 멈춤). */
  still?: boolean;
  /** 화면 읽기 이름(없으면 구간으로 만듦). */
  label?: string;
  className?: string;
};

const DEFAULT_PACES = paceSetFor10k(55 * 60);
const DEFAULT_W = { live: 300 } as const;
const r1 = (n: number) => n.toFixed(1);
const r2 = (n: number) => n.toFixed(2);

/** "45분" → 숫자 · 단위 둘로(숫자는 기울인 숫자 글꼴). */
function splitMid(mid: string): [string, string] {
  const m = /^([\d:.~–\-′″]+)(.*)$/.exec(mid);
  return m ? [m[1], m[2]] : ["", mid];
}

/** 흐르는 빛(견본 _flowpath): 길 길이를 100 × N 으로 보고 100 마다 점 하나 → CSS 가 600(점 간격의 정수배)을 밀어도 이음매가 없다. */
function FlowPath({ d, L, period, sw }: { d: string; L: number; period: number; sw: number }) {
  const n = Math.max(1, Math.round(L / Math.max(period, 1)));
  const a = Math.min(40, Math.max(0.4, (100 * n) / Math.max(L, 1)));
  return <path className="ta-flow" d={d} pathLength={100 * n} strokeWidth={r1(sw)} strokeDasharray={`${r2(a)} ${r2(100 - a)}`} />;
}

function Big({ segs, w, id, noPins, boxH }: { segs: Seg[]; w: number; id: string; noPins?: boolean; boxH?: number }) {
  const m = Math.round(w * 0.045);
  const Wd = w - 2 * m;
  const k = 0.5;
  const Ro = Wd * 0.3;
  const S = Wd - 2 * Ro;
  const th = Ro * 0.42;
  const Ri = Ro - th;
  const lw = th / LANES;
  const pins = !noPins;
  const top = pins ? 52 : 14;
  const slab = Math.max(7, Math.round(w * 0.022));
  const cyT = top + Ro * k;
  const h = Math.round(top + 2 * Ro * k + slab + 16);
  const cx = w / 2;
  const { pt, arc, L } = stadium(cx, 0, S, Ri + th / 2);
  const lap = (R: number) => `${arc(0, 1, R)}z`;
  const gap = Math.max(2, w * 0.006) / L;
  const un = Math.max(1.5, w * 0.0056);
  const minf = 5 / L;
  const drawn = segs.map((seg) => {
    const [a, b] = drawSpan(seg, gap, minf);
    return { seg, a, b, H: seg.lanes * un, y: pt((a + b) / 2, Ri).y };
  });
  // 뒤(위)에서 앞(아래)으로 그려야 앞 블록이 뒤를 가린다.
  const order = [...drawn].sort((p, q) => p.y - q.y);
  const nch = Math.max(10, Math.round(L / 46));
  const cs = lw * 0.3;
  const cwd = lw * 0.46;
  return (
    <svg className="ta ta-big" viewBox={boxH && boxH > h ? `0 ${r1(-(boxH - h) / 2)} ${w} ${boxH}` : `0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><path d={lap(Ri)} /></clipPath>
        <filter id={`${id}b`} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <ellipse className="ta-shadow" cx={cx} cy={r1(cyT + Ro * k + slab + 2)} rx={r1(Wd * 0.47)} ry={r1(Ro * k * 0.3)} filter={`url(#${id}b)`} />
      <g transform={`translate(0 ${r1(cyT + slab)}) scale(1 ${k})`}><path className="ta-slab" d={lap(Ro)} /></g>
      <rect className="ta-slab" x={r1(cx - S / 2 - Ro)} y={r1(cyT)} width={r1(S + 2 * Ro)} height={slab} />
      <g transform={`translate(0 ${r1(cyT)}) scale(1 ${k})`}>
        <path className="ta-ground-fill" d={lap(Ro)} />
        <path className="ta-grass" d={lap(Ri)} />
        <g clipPath={`url(#${id}c)`}>
          {Array.from({ length: 20 }, (_, i) => (
            <rect key={i} className="ta-grass-stripe" x={r1(cx - S / 2 - Ri + i * Wd * 0.07)} y={r1(-Ri)} width={r1(Wd * 0.035)} height={r1(2 * Ri)} />
          ))}
        </g>
        {Array.from({ length: LANES + 1 }, (_, i) => (
          <path key={i} className="ta-lane-line" d={lap(Ri + i * lw)} strokeWidth={1.6} />
        ))}
        {order.map(({ seg, a, b, H }, index) => {
          const d = arc(a, b, Ri + (seg.lanes * lw) / 2);
          const sw = seg.lanes * lw - 1.2;
          const layers: number[] = [];
          for (let j = 0; j < H; j += 1.5) layers.push(j);
          return (
            <g key={index} className={`ta-k-${seg.code}`} data-no={seg.no}>
              {layers.map((j) => (
                <path key={j} className="ta-dk" d={d} strokeWidth={r2(sw)} transform={`translate(0 ${r1(-j / k)})`} />
              ))}
              <path className="ta-c" d={d} strokeWidth={r2(sw)} transform={`translate(0 ${r1(-H / k)})`} />
            </g>
          );
        })}
        {/* 방향 화살표(안쪽 레인, 블록 위) */}
        {Array.from({ length: nch }, (_, i) => {
          const tt = (i + 0.5) / nch;
          if (tt < 0.03) return null;
          const p = pt(tt, Ri + lw / 2);
          const Hc = drawn.find((item) => item.seg.t0 <= tt && tt < item.seg.t1)?.H ?? un;
          return (
            <path
              key={i}
              className="ta-chev"
              d={`M${r1(-cs)} ${r1(-cs)} L${r1(cs * 0.7)} 0 L${r1(-cs)} ${r1(cs)}`}
              transform={`translate(${r1(p.x)} ${r1(p.y - Hc / k)}) rotate(${r1(p.a)})`}
              strokeWidth={r1(Math.max(1.6, lw * 0.2))}
            />
          );
        })}
        {/* 흐르는 빛(움직임 줄이기면 꺼짐) */}
        <FlowPath d={lap(Ri + lw / 2)} L={L} period={L / 6} sw={lw * 0.3} />
        {/* 체크무늬 출발선 */}
        {Array.from({ length: LANES }, (_, r) =>
          [0, 1].map((c) => (
            <rect key={`${r}${c}`} className={(r + c) % 2 === 0 ? "ta-check-dark" : "ta-check-light"} x={r1(cx - cwd + c * cwd)} y={r1(Ri + r * lw)} width={r1(cwd)} height={r1(lw)} />
          )),
        )}
      </g>
      {pins &&
        groupStarts(segs).map((g) => {
          const p = pt(g.t + 0.004, Ri + lw / 2);
          const yT = cyT + p.y * k - g.lanes * un;
          return (
            <g key={g.no} className="ta-pin">
              <path className="ta-pin-pole" d={`M${r1(p.x)} ${r1(yT)} V${r1(yT - 20)}`} strokeWidth={2.4} />
              <circle className="ta-pin-foot" cx={r1(p.x)} cy={r1(yT)} r={3} />
              <circle className="ta-pin-head" cx={r1(p.x)} cy={r1(yT - 32)} r={13} strokeWidth={2.5} />
              <text className="ta-pin-no" x={r1(p.x)} y={r1(yT - 26.6)} textAnchor="middle" fontSize={15}>{g.no}</text>
            </g>
          );
        })}
    </svg>
  );
}

/** 달리는 화면에서 띠의 굵기(트랙 폭의 몇 배): 힘들수록 굵게. 한 줄짜리도 또렷하게 보이게 조금 굵게. */
const LIVE_LANES: Record<1 | 2 | 3 | 4, number> = { 1: 0.4, 2: 0.58, 3: 0.78, 4: 0.96 };

function Flat({ segs, w, h: fixedH, id, live, now, mid, sub }: { segs: Seg[]; w: number; h?: number; id: string; live: boolean; now: number; mid?: string; sub?: string }) {
  const tiny = w < 72;
  // 달리는 트랙은 실제 운동장처럼 조금 더 길쭉하게(가로 : 세로 = 1.73 : 1), 둘레 여백은 번짐이 들어갈 만큼만.
  const h = fixedH ?? Math.round(w * (tiny ? 0.66 : live ? 0.59 : 0.62));
  const m = Math.max(2, w * (live ? 0.016 : 0.035));
  const Ro = h / 2 - m;
  const th = Ro * (live ? 0.44 : tiny ? 0.62 : 0.5);
  const Ri = Ro - th;
  const lw = th / LANES;
  const S = w - 2 * m - 2 * Ro;
  const cx = w / 2;
  const cy = h / 2;
  const { pt, arc, band, L } = stadium(cx, cy, S, Ri + th / 2);
  const gap = Math.max(tiny ? 0.9 : 1.1, w * (live ? 0.0125 : 0.011)) / L;
  const minf = (tiny ? 1.6 : live ? 4 : 2.6) / L;
  const cur = live && now >= 0 ? segAt(segs, now) : -1;
  const lwd = Math.max(1.6, w * 0.013);
  const [num, unit] = mid ? splitMid(mid) : ["", ""];
  // 달리는 중에는 안쪽 빈 곳을 꽉 채우게(글자 수에 맞춰), 나머지는 곧은 부분 안에 들어가게.
  const fs = live ? Math.min(Ri * 1.2, ((S + 2 * Ri) * 0.82) / (Math.max(4, num.length) * 0.48)) : Math.min(Ri * 1.28, S > 0 ? S * 0.46 : Ri);
  const ufs = Math.max(12.5, fs * 0.52);
  const curSeg = cur >= 0 ? segs[cur] : null;
  const arrow = th * (live ? 0.15 : 0.21);
  const x0 = cx + lwd * 1.3;
  const ym = cy + Ri + th * 0.5;
  return (
    <svg className={`ta ta-${live ? "live" : "mini"}${tiny ? " ta-tiny" : ""}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {live && (
        <defs>
          <filter id={`${id}g`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={r1(w * 0.016)} /></filter>
        </defs>
      )}
      <path className="ta-ground" d={`${arc(0, 1, Ri + th / 2)}z`} strokeWidth={r2(th)} />
      {live && (
        <>
          <path className="ta-field" d={`${arc(0, 1, Ri)}z`} />
          {Array.from({ length: LANES - 1 }, (_, i) => <path key={i} className="ta-lane-faint" d={`${arc(0, 1, Ri + (i + 1) * lw)}z`} strokeWidth={0.8} />)}
          <path className="ta-edge" d={`${arc(0, 1, Ro - 0.75)}z`} strokeWidth={1.5} />
          <path className="ta-edge" d={`${arc(0, 1, Ri + 0.75)}z`} strokeWidth={1.5} />
        </>
      )}
      {segs.map((seg, index) => {
        const [a, b] = drawSpan(seg, gap, minf);
        const state = cur < 0 ? "" : index === cur ? " ta-now" : seg.t1 <= now ? " ta-done" : " ta-next";
        if (live) {
          // 달리는 화면: 안쪽 줄에 붙은 띠, 모서리는 둥글게. 지금 구간만 은은하게 번져요.
          const [r0, r1out] = [Ri + 3, Ri + LIVE_LANES[seg.lanes] * th - 1.4];
          const round = Math.max(0.5, Math.min(5.5, ((b - a) * L) / 2 - 0.3, (r1out - r0) / 2 - 0.3));
          const shape = band(a, b, r0, r1out, round);
          return (
            <g key={index} className={`ta-k-${seg.code}${state}`} data-no={seg.no}>
              {index === cur && <path className="ta-b ta-glow" d={shape} strokeWidth={r2(round * 2 + w * 0.02)} filter={`url(#${id}g)`} />}
              <path className="ta-b" d={shape} strokeWidth={r2(round * 2)} />
            </g>
          );
        }
        const d = arc(a, b, Ri + (seg.lanes * lw) / 2);
        const sw = seg.lanes * lw - 0.6;
        return (
          <g key={index} className={`ta-k-${seg.code}${state}`} data-no={seg.no}>
            <path className="ta-c" d={d} strokeWidth={r2(sw)} />
          </g>
        );
      })}
      {!tiny && (
        <>
          <path className="ta-ink-line" d={`M${r1(cx)} ${r1(cy + Ri - 1)} V${r1(cy + Ro + 1)}`} strokeWidth={r1(lwd)} />
          <path className="ta-ink-fill" d={`M${r1(x0)} ${r1(ym - arrow)} L${r1(x0 + arrow * 1.7)} ${r1(ym)} L${r1(x0)} ${r1(ym + arrow)}z`} strokeWidth={1.2} />
        </>
      )}
      {curSeg && (() => {
        // 지금 자리: 흰 점 + 테마 색 고리, 바깥에 트랙 색 한 줄을 둘러 같은 색 구간 위에서도 또렷하게.
        const p = pt(now, Ri + (LIVE_LANES[curSeg.lanes] * th + 1.6) / 2);
        const rr = Math.max(lw * 1.15, 6);
        return (
          <>
            <circle className="ta-halo" cx={r1(p.x)} cy={r1(p.y)} r={r1(rr * 2.1)} />
            <circle className="ta-dot-edge" cx={r1(p.x)} cy={r1(p.y)} r={r1(rr * 1.25 + 2.2)} />
            <circle className="ta-dot" cx={r1(p.x)} cy={r1(p.y)} r={r1(rr)} strokeWidth={r1(rr * 0.5)} />
          </>
        );
      })()}
      {!tiny && mid && (
        <text className="ta-mid" x={r1(cx)} y={r1(cy + fs * 0.34 - (sub ? fs * 0.18 : 0))} textAnchor="middle">
          <tspan className="ta-num" fontSize={r1(fs)}>{num}</tspan>
          <tspan className="ta-unit" fontSize={r1(ufs)} dx={1.5}>{unit}</tspan>
        </text>
      )}
      {!tiny && live && sub && (
        <text className="ta-sub" x={r1(cx)} y={r1(cy + fs * 0.34 + ufs * 0.9)} textAnchor="middle" fontSize={r1(Math.max(11, ufs * 0.85))}>{sub}</text>
      )}
    </svg>
  );
}

export function TrackArt({ steps, size, mode, w, h, paces = DEFAULT_PACES, mid, sub, now, noPins, still, label, className }: TrackArtProps) {
  const kind: TrackArtSize = size ?? sizeOf(mode, w);
  const fixed = kind === "live" ? null : TRACK_SIZES[kind];
  // 크기를 주면 정한 px, 옛 mode 로 w 를 준 곳만 그 w 를 그대로(깨지지 않게).
  const width = size || w == null ? fixed?.w ?? w ?? DEFAULT_W.live : w;
  const height = kind === "live" ? h : size || w == null ? fixed?.h : undefined;
  const { segs, totalSec } = segments(steps, paceOf(paces));
  const id = stableId(steps, `${kind}${width}`);
  const center = (kind === "card" || kind === "chip") && mid === undefined && totalSec > 0 ? `${Math.round(totalSec / 60)}분` : mid;
  return (
    <figure className={`ta-wrap ta-size-${kind}${still ? " ta-still" : ""}${className ? ` ${className}` : ""}`} data-size={kind} role="img" aria-label={label ?? ariaOf(steps, STEP_NAME)}>
      {kind === "large" ? (
        <Big segs={segs} w={width} id={id} noPins={noPins} boxH={height} />
      ) : (
        <Flat segs={segs} w={width} h={height} id={id} live={kind === "live"} now={now ?? -1} mid={center} sub={sub} />
      )}
    </figure>
  );
}

export default TrackArt;
