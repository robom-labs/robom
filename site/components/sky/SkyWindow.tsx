// 오늘 2차(T2-W): 하늘 창 — 지금 하늘을 그림으로(MASTER 3-4 · ④-2 · 판 Today). 5가지 때(낮 · 새벽 · 노을 · 밤 · 비)마다
// 겹 그림(SVG 5겹: 하늘 · 산 · 도시 · 강 · 길) + 구름 흐름 · 빗줄기 · 눈만 CSS 로 움직인다(움직임 줄이기면 멈춤).
// 그 위에 하늘 그림 18장(T2-D public/sky, lib/sky-art skyPicture) 중 지금 그림 한 장만 먼저 받는다(LCP). 다른 때 그림은 받지 않는다.
// 색은 tokens.css 의 --sky-* 만. 그림 위 글(점수 · 알약)은 children 으로 받고, 그림은 DOM 맨 뒤(그림 아래 풀이 글 0).
import { useId, type ReactNode } from "react";
import { skyPicture } from "@/lib/sky-art";
import { skyArt, type SkyCond, type SkyTime } from "@/lib/today-sky";
import "./sky-window.css";

const B1 = [[6, 122, 22, 60], [30, 108, 18, 74], [50, 128, 26, 54], [200, 110, 20, 72], [222, 96, 16, 86], [240, 118, 28, 64], [272, 104, 18, 78], [300, 124, 30, 58], [336, 100, 16, 82], [354, 116, 24, 66], [410, 108, 20, 74], [434, 122, 30, 60]] as const;
const B2 = [[18, 136, 30, 46], [86, 130, 22, 52], [112, 140, 30, 42], [186, 136, 22, 46], [258, 134, 24, 48], [322, 138, 26, 44], [382, 130, 26, 52], [456, 136, 24, 46]] as const;
const STARS = [[30, 24, 1.3], [78, 52, 1], [132, 18, 1.1], [188, 40, 1.4], [236, 14, 1], [268, 58, 1], [300, 26, 1.2], [352, 12, 1], [452, 60, 1.1], [104, 84, 0.9], [430, 22, 1.2]] as const;
const TREES = [[34, 206, 1], [66, 210, 0.75], [150, 204, 0.85], [418, 208, 1.1], [452, 212, 0.8]] as const;
const DROPS = [[40, 96], [86, 132], [132, 92], [178, 150], [224, 104], [270, 138], [316, 98], [362, 146], [408, 110], [454, 140], [62, 170], [204, 176], [298, 172], [386, 180], [20, 140], [440, 92], [150, 190], [340, 200]] as const;
// 불 켜진 창: 건물마다 4개, 늘 같은 자리(씨앗 고정 — 그릴 때마다 흔들리지 않게).
const LIT = (() => {
  let seed = 11;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return [...B1, ...B2].flatMap(([x, y, w]) => Array.from({ length: 4 }, () => [x + 3 + Math.floor(next() * Math.max(1, w - 8)), y + 5 + Math.floor(next() * 30), next() < 0.4 ? 0.5 : next() < 0.5 ? 0.7 : 0.9] as const));
})();

function Cloud({ x, y, k, className }: { x: number; y: number; k: number; className: string }) {
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx="0" cy="0" rx="26" ry="9" /><circle cx="-9" cy="-6" r="9" /><circle cx="4" cy="-10" r="12" /><circle cx="16" cy="-4" r="8" />
    </g>
  );
}

/** 겹 그림 하나(480×260 좌표, 칸에 맞춰 가운데를 잘라 채움). 때마다 색 토큰만 바뀐다(.tw[data-time]). */
export function SkyDiorama({ time, snow = false, rain = 0 }: { time: SkyTime; snow?: boolean; rain?: 0 | 1 | 2 | 3 }) {
  const id = useId().replace(/:/g, "");
  const lit = time === "night" || time === "dusk";
  return (
    <svg className="tw-art-svg" viewBox="0 0 480 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="tw-s1" /><stop offset=".62" className="tw-s2" /><stop offset="1" className="tw-s3" /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="tw-r1" /><stop offset="1" className="tw-s3" /></linearGradient>
        <radialGradient id={`${id}g`} cx=".5" cy=".5" r=".5"><stop offset="0" className="tw-glow" /><stop offset="1" className="tw-glow0" /></radialGradient>
      </defs>
      <rect width="480" height="260" fill={`url(#${id}s)`} />
      {time === "night" && <g className="tw-star">{STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>}
      {time === "night" && <><circle cx="392" cy="54" r="46" fill={`url(#${id}g)`} opacity=".3" /><circle className="tw-moon" cx="392" cy="54" r="19" /><circle className="tw-moon-cut" cx="401" cy="48" r="17" /></>}
      {time === "dusk" && <><circle cx="372" cy="118" r="70" fill={`url(#${id}g)`} opacity=".8" /><circle className="tw-sun" cx="372" cy="118" r="24" /></>}
      {(time === "day" || time === "dawn") && <><circle cx="386" cy="58" r="64" fill={`url(#${id}g)`} /><circle className="tw-sun" cx="386" cy="58" r="23" /></>}
      <g className="tw-drift">
        {time === "rain"
          ? <><Cloud x={120} y={58} k={2.2} className="tw-cl" /><Cloud x={300} y={46} k={2.6} className="tw-cl" /><Cloud x={420} y={78} k={1.8} className="tw-cl" /></>
          : time === "night" ? <Cloud x={120} y={70} k={1.3} className="tw-cl tw-cl-dim" />
          : <><Cloud x={96} y={54} k={1.7} className="tw-cl" /><Cloud x={232} y={34} k={1.15} className="tw-cl tw-cl-dim" /><Cloud x={300} y={84} k={0.9} className="tw-cl tw-cl-dim" /></>}
      </g>
      <path className="tw-far" d="M0 150 C40 128 70 120 100 126 C130 100 160 96 186 112 C214 124 250 132 290 122 C340 108 400 118 480 134 V190 H0z" />
      <g className="tw-city">{B1.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.5" />)}</g>
      <g className="tw-city2">{B2.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.5" />)}</g>
      {lit && <g className="tw-lit">{LIT.map(([x, y, o], index) => <rect key={index} x={x} y={y} width="2.6" height="3.4" opacity={o} />)}</g>}
      <rect x="0" y="178" width="480" height="30" fill={`url(#${id}r)`} />
      <path className="tw-ripple" d="M40 188 h34M120 196 h22M210 186 h40M330 194 h28M410 188 h36" />
      <path className="tw-bridge" d="M250 176 H480 M262 176 q18 -16 36 0 q18 -16 36 0 q18 -16 36 0 q18 -16 36 0 q18 -16 36 0 q18 -16 36 0" />
      <path className="tw-lawn" d="M0 204 C80 194 180 198 260 204 S400 198 480 206 V260 H0z" />
      <path className="tw-path" d="M-10 236 C90 214 210 214 300 226 S430 246 490 232 V262 H-10z" />
      <path className="tw-lane" d="M-6 248 C96 226 208 226 298 238 S428 256 488 244" />
      {TREES.map(([x, y, k]) => (
        <g key={x} className="tw-tree" transform={`translate(${x} ${y}) scale(${k})`}><rect x="-1.6" y="-4" width="3.2" height="12" rx="1" /><circle cx="0" cy="-14" r="12" /><circle cx="-7" cy="-9" r="8" className="tw-tree2" /><circle cx="7" cy="-10" r="7" /></g>
      ))}
      {[108, 372].map((x) => (
        <g key={x}><path className="tw-pole" d={`M${x} 224 V196 q0 -6 7 -6`} /><circle className={lit ? "tw-lamp tw-lamp-on" : "tw-lamp"} cx={x + 8} cy="191" r="3" />{lit && <circle cx={x + 8} cy="191" r="13" fill={`url(#${id}g)`} opacity=".7" />}</g>
      ))}
      {rain > 0 && (
        <g className="tw-rain" data-lvl={rain}>
          {[0, 1].map((copy) => <g key={copy} className="tw-fall" style={{ transform: `translateY(${copy ? -100 : 0}%)` }}>{DROPS.slice(0, rain === 1 ? 9 : rain === 2 ? 14 : 18).map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y} l-5 13`} />)}</g>)}
        </g>
      )}
      {snow && <g className="tw-snow">{DROPS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />)}</g>}
    </svg>
  );
}

/** 하늘 창 그림 칸: 그 때 · 하늘의 그림 한 장(<picture> 하나 — 폰 세로 · 넓은 가로 중 폭에 맞는 파일 하나만, 첫 화면이라 먼저 받음).
 *  그림 위에 빗줄기 · 눈만 겹 그림에서 빌려 움직인다. 그림을 못 받으면(오류) 그 자리에 겹 그림이 보이도록 겹 그림을 밑에 깐다. */
function Art({ time, cond, dark, rain }: { time: SkyTime; cond: SkyCond; dark: boolean; rain: 0 | 1 | 2 | 3 }) {
  const pic = skyPicture(skyArt(time, cond, dark));
  return (
    <>
      <SkyDiorama time={time} snow={cond === "snow"} rain={rain} />
      <picture className="tw-art-pic">
        {pic.sources.map((source) => <source key={source.media} media={source.media} type={source.type} srcSet={source.srcSet} sizes={pic.sizes} />)}
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 배포라 next/image 최적화를 쓰지 않는다. */}
        <img className="tw-art-img" src={pic.src} sizes={pic.sizes} alt="" width={1920} height={1080} loading="eager" fetchPriority="high" decoding="async" draggable={false} />
      </picture>
    </>
  );
}

/** 하늘 창: 그림(맨 뒤) 위에 점수 한 줄 · 한마디 · 알약 3개 · 로봄 러너(children). time 이 null 이면 날씨 받는 중 바탕. */
export function SkyWindow({ time, cond, dark, rain = 0, label, className, children }: { time: SkyTime | null; cond: SkyCond; dark: boolean; rain?: 0 | 1 | 2 | 3; label: string; className?: string; children?: ReactNode }) {
  return (
    <section className={`tw${className ? ` ${className}` : ""}`} data-time={time ?? "wait"} data-dark={dark || undefined} aria-label={label}>
      <div className="tw-in">{children}</div>
      <div className="tw-art" aria-hidden="true">{time && <Art time={time} cond={cond} dark={dark} rain={rain} />}</div>
    </section>
  );
}
