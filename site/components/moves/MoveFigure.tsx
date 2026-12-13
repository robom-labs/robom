// 동작 그림(MASTER_PLAN_V2 ⑰ · ⑱-17): 사진 · 그림 파일 없이 코드로 그린 사람(인라인 SVG).
// 같은 몸 뼈대(figure/body.ts, 마디 길이 고정) + 동작마다 핵심 자세 2~3컷(figure/poses.ts) → figure/draw.ts 가 모양을 만든다.
// 색은 로봄 토큰(CSS 변수)만. 컷끼리 같은 틀(크기 · 배율 · 바닥 높이)이라 나란히 두어도 사람 크기가 같다.
// 근력 동작은 주로 쓰는 근육(moves.json muscles[0]) 자리가 은은하게 빛난다.
//   <MoveFigure id="squat" />            한 컷(기본 첫 컷) — 카드 · 루틴 편집기 줄
//   <MoveFigure id="squat" cut={1} />    둘째 컷
//   <MoveFigureCuts id="squat" />        컷 전부 나란히(사전 동작 쪽)
//   <MoveFigureLoop id="squat" />        컷 사이를 천천히 오가는 그림(진행 화면 타이머 아래) — MoveFigureLoop.tsx
// 그림이 없는 id 는 null(자리만 비움).
import { moveById } from "@/data/moves";
import { PAINT, drawFigure, type Drawn, type Frame, type Shape } from "./figure/draw";
import { FIGURES } from "./figure/poses";
import "./move-figure.css";

export const hasMoveFigure = (id: string): boolean => Object.hasOwn(FIGURES, id);
export const moveFigureCuts = (id: string): number => (hasMoveFigure(id) ? FIGURES[id].cuts.length : 0);

/** 빛낼 근육: 근력 동작만, 주로 쓰는 근육 하나. */
export function glowOf(id: string): readonly string[] {
  const move = moveById(id);
  return move?.group === "strength" ? move.muscles.slice(0, 1) : [];
}

type Drawing = { frame: Frame; cuts: Drawn[] };
const cache = new Map<string, Drawing>();
/** 동작 하나의 컷 전부(한 번 계산하면 기억). */
export function figureOf(id: string): Drawing | null {
  if (!hasMoveFigure(id)) return null;
  let hit = cache.get(id);
  if (!hit) {
    hit = drawFigure(FIGURES[id], { glow: glowOf(id) });
    cache.set(id, hit);
  }
  return hit;
}

function ShapePath({ s, filter, lite }: { s: Shape; filter: string; lite?: boolean }) {
  if (lite && s.paint === "light") return null;
  const color = PAINT[s.paint];
  if (s.line) return <path d={s.d} data-p={s.paint} style={{ fill: "none", stroke: color, strokeWidth: s.width ?? 1, strokeLinecap: "round", opacity: s.opacity }} />;
  return (
    <path
      d={s.d}
      data-p={s.paint}
      filter={s.glow ? `url(#${filter})` : undefined}
      style={{
        fill: color,
        opacity: s.opacity,
        stroke: s.edge ? `color-mix(in srgb, ${color} 70%, var(--mf-line))` : undefined,
        strokeWidth: s.edge ? 0.7 : undefined,
        strokeLinejoin: s.edge ? "round" : undefined,
      }}
    />
  );
}

export type FigureSvgProps = {
  drawn: Drawn;
  frame: Frame;
  /** 같은 화면에 여러 장일 때 겹치지 않는 이름(흐림 필터용). */
  uid: string;
  label?: string;
  /** 작은 그림: 반짝이는 결을 빼서 가볍게(목록 카드). */
  lite?: boolean;
  className?: string;
};

/** 그린 것 → SVG(정사각형, 부모 너비에 맞춤). */
export function FigureSvg({ drawn, frame, uid, label, lite, className }: FigureSvgProps) {
  const filter = `mf-g-${uid}`;
  return (
    <svg
      className={className ? `mf ${className}` : "mf"}
      viewBox={`0 0 ${frame.size} ${frame.size}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <filter id={filter} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      <rect className="mf-bg" width={frame.size} height={frame.size} />
      <path className="mf-floor" d={`M0 ${drawn.floorY}H${frame.size}`} />
      {drawn.shapes.map((s, i) => (
        <ShapePath key={i} s={s} filter={filter} lite={lite} />
      ))}
    </svg>
  );
}

const safe = (id: string) => id.replace(/[^a-z0-9-]/gi, "");

export type MoveFigureProps = {
  id: string;
  /** 몇째 컷(0부터). 없으면 첫 컷. */
  cut?: number;
  /** 화면 읽기 이름. 없으면 동작 이름 + "자세 그림". 옆에 이름 글자가 있으면 decorative 로 숨김. */
  label?: string;
  decorative?: boolean;
  lite?: boolean;
  className?: string;
};

/** 한 컷. */
export function MoveFigure({ id, cut = 0, label, decorative, lite, className }: MoveFigureProps) {
  const fig = figureOf(id);
  if (!fig) return null;
  const i = Math.max(0, Math.min(fig.cuts.length - 1, cut));
  const name = decorative ? undefined : (label ?? `${moveById(id)?.name ?? id} 자세 그림`);
  return <FigureSvg drawn={fig.cuts[i]} frame={fig.frame} uid={`${safe(id)}-${i}`} label={name} lite={lite} className={className} />;
}

/** 컷 전부 나란히(번호 순서 = 움직이는 순서). */
export function MoveFigureCuts({ id, className }: { id: string; className?: string }) {
  const fig = figureOf(id);
  if (!fig) return null;
  const name = moveById(id)?.name ?? id;
  const n = fig.cuts.length;
  return (
    <ol className={className ? `mf-cuts ${className}` : "mf-cuts"} data-n={n}>
      {fig.cuts.map((drawn, i) => (
        <li key={i}>
          <FigureSvg drawn={drawn} frame={fig.frame} uid={`${safe(id)}-c${i}`} label={`${name} ${i + 1}/${n}`} />
        </li>
      ))}
    </ol>
  );
}
