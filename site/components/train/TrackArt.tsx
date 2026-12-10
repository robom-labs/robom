// 트랙 그림(MASTER_PLAN_V2 ⑯-4) — 훈련 하나 = 트랙 한 바퀴. 훈련 자료의 steps[] 에서 저절로 그린다(그림 파일 없음).
// 훈련 카드 · 자세히 · 플랜 주간 줄 · 오늘 할 일 · 앱이 이 부품 하나를 같이 쓴다. SVG + CSS 만(WebGL 없음).
//   길이 = 시간 비율 · 색 = 훈련 색(--t-*) · 강도 = 줄 수(1 · 2 · 3줄) + 구간 번호(색만으로 나누지 않음)
//   반복 = 줄무늬 · 빌드업 = 점점 굵고 짙게 · 방향 = 흐르는 화살표("움직임 줄이기"면 멈춤)
// 크기 셋: card(위에서 본 작은 트랙) · detail(2.5D 로 눕힌 트랙 + 구간 번호 깃발 + 출발선 러너) · run(점이 돌고 지금 구간이 빛남 + 가운데 큰 시간)
// 그림 아래에 풀이 글을 두지 않는다(구간 줄은 화면이 그림 밖에 따로 그림).
import { paceOf, paceSetFor10k, type PaceSet } from "@/lib/plan-engine/paces";
import { STEP_NAME, type Effort, type Step } from "@/lib/plan-engine/steps";
import { RADIUS, STRAIGHT, ariaOf, arcPath, gapOf, laneOffsets, lapPath, layout, pieceAt, pointAt, project, type Piece } from "./track-geometry";
import "./track-art.css";

export type TrackArtSize = "card" | "detail" | "run";

export type TrackArtProps = {
  steps: readonly Step[];
  /** 구간 길이(시간)를 잴 페이스. 없으면 중급 기준(10K 55분). */
  paces?: PaceSet;
  size?: TrackArtSize;
  /** run: 지금까지 몇 %(0~1). */
  progress?: number;
  /** run: 가운데 큰 시간 글자("12:34"). */
  center?: string;
  /** detail: 출발선에 세울 로봄 러너 그림 주소. */
  runnerSrc?: string;
  /** 화살표 멈춤(움직임 줄이기는 CSS 가 알아서 멈춤). */
  still?: boolean;
  /** 화면 읽기 이름(없으면 구간으로 만듦). */
  label?: string;
  className?: string;
};

const DEFAULT_PACES = paceSetFor10k(55 * 60);

type Dim = { tilt: number; gap: number; line: number; arrows: number; numbers: boolean; depth: number; pad: number };
const DIMS: Record<TrackArtSize, Dim> = {
  card: { tilt: 1, gap: 2.4, line: 1.9, arrows: 10, numbers: true, depth: 0, pad: 7 },
  detail: { tilt: 0.52, gap: 2.1, line: 1.7, arrows: 16, numbers: true, depth: 7, pad: 16 },
  run: { tilt: 1, gap: 2.2, line: 1.8, arrows: 14, numbers: false, depth: 0, pad: 8 },
};

/** 빌드업 구간은 넷으로 나눠 점점 굵고(1 → 3줄) 짙게. */
function split(piece: Piece): { t0: number; t1: number; effort: Effort; step: number }[] {
  if (!piece.build) return [{ t0: piece.t0, t1: piece.t1, effort: piece.effort, step: 0 }];
  const parts = 4;
  const span = (piece.t1 - piece.t0) / parts;
  const efforts: Effort[] = [1, 2, 2, 3];
  return efforts.map((effort, i) => ({ t0: piece.t0 + span * i, t1: piece.t0 + span * (i + 1), effort, step: i + 1 }));
}

export function TrackArt({ steps, paces = DEFAULT_PACES, size = "card", progress, center, runnerSrc, still, label, className }: TrackArtProps) {
  const dim = DIMS[size];
  const { pieces, marks } = layout(steps, paceOf(paces));
  const surface = dim.gap * 2 + dim.line + 3.2;
  const outer = RADIUS + surface / 2 + dim.pad;
  const halfW = STRAIGHT / 2 + outer;
  const top = -outer * dim.tilt - (size === "detail" ? 14 : 0);
  const height = outer * dim.tilt * 2 + dim.depth + (size === "detail" ? 14 : 0);
  const now = size === "run" && progress != null ? pieceAt(pieces, progress) : -1;
  const at = (t: number, offset: number) => project(pointAt(t, offset), dim.tilt);
  const aria = label ?? ariaOf(steps, STEP_NAME);
  const showNumbers = dim.numbers && (size !== "card" || marks.length <= 6);

  return (
    <svg
      className={`ta ta-${size}${now >= 0 ? " ta-live" : ""}${still ? " ta-still" : ""}${className ? ` ${className}` : ""}`}
      viewBox={`${-halfW} ${top} ${halfW * 2} ${height}`}
      role="img"
      aria-label={aria}
    >
      {/* 바닥(2.5D 는 옆면을 먼저 깔아 두께를 줌) */}
      {dim.depth > 0 && <path className="ta-side" d={lapPath(0)} transform={`translate(0 ${dim.depth}) scale(1 ${dim.tilt})`} strokeWidth={surface} fill="none" />}
      <path className="ta-ground" d={lapPath(0, dim.tilt)} strokeWidth={surface} fill="none" />
      <path className="ta-edge" d={lapPath(surface / 2, dim.tilt)} strokeWidth={0.5} fill="none" />
      <path className="ta-edge" d={lapPath(-surface / 2, dim.tilt)} strokeWidth={0.5} fill="none" />

      {/* 구간: 강도만큼 줄(1 · 2 · 3) */}
      {pieces.map((piece, index) => {
        const gap = gapOf(piece);
        return (
          <g key={index} className={`ta-piece ta-t-${piece.tone}${piece.rest ? " ta-rest" : ""}${index === now ? " ta-now" : ""}`} data-no={piece.no}>
            {split(piece).map((part) =>
              laneOffsets(part.effort, dim.gap).map((offset) => (
                <path
                  key={`${part.step}:${offset}`}
                  className={part.step ? `ta-line ta-b${part.step}` : "ta-line"}
                  d={arcPath(part.t0 + (part.step <= 1 ? gap / 2 : 0), part.t1 - (part.step === 0 || part.step === 4 ? gap / 2 : 0), offset, dim.tilt)}
                  strokeWidth={dim.line}
                  fill="none"
                />
              )),
            )}
          </g>
        );
      })}

      {/* 출발선 = 도착선(아래 가운데) */}
      {(() => {
        const a = at(0, -surface / 2);
        const b = at(0, surface / 2);
        return <line className="ta-start" x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={1.2} />;
      })()}

      {/* 흐르는 화살표(시계 반대 방향) — 트랙 안쪽 */}
      <g className="ta-arrows" aria-hidden="true">
        {Array.from({ length: dim.arrows }, (_, i) => {
          const p = at((i + 0.5) / dim.arrows, -surface / 2 - 3.2);
          const deg = (p.a * 180) / Math.PI;
          return (
            <path
              key={i}
              className="ta-arrow"
              style={{ animationDelay: `${((i / dim.arrows) * 2.4 - 2.4).toFixed(2)}s` }}
              d="M-1.4 -1.6L0.8 0L-1.4 1.6"
              transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${deg.toFixed(1)})`}
              strokeWidth={0.9}
              fill="none"
            />
          );
        })}
      </g>

      {/* 구간 번호(색만으로 나누지 않게). detail 은 세운 깃발. */}
      {showNumbers &&
        marks.map((mark) => {
          const t = mark.t + 0.012;
          if (size === "detail") {
            const base = at(t, surface / 2 + 1.5);
            return (
              <g key={mark.no} className={`ta-flag ta-t-${mark.tone}`} transform={`translate(${base.x.toFixed(2)} ${base.y.toFixed(2)})`}>
                <line className="ta-pole" x1={0} y1={0} x2={0} y2={-12} strokeWidth={0.7} />
                <rect className="ta-cloth" x={0} y={-12} width={7.6} height={6} rx={1} />
                <text className="ta-no" x={3.8} y={-7.6} fontSize={4.6} textAnchor="middle">{mark.no}</text>
              </g>
            );
          }
          const p = at(t, -surface / 2 - (size === "card" ? 8.4 : 6.8));
          return (
            <g key={mark.no} className={`ta-badge ta-t-${mark.tone}`} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}>
              <circle className="ta-badge-bg" r={size === "card" ? 4.4 : 3.6} />
              <text className="ta-no" y={size === "card" ? 2 : 1.6} fontSize={size === "card" ? 5.6 : 4.6} textAnchor="middle">{mark.no}</text>
            </g>
          );
        })}

      {/* 출발선의 로봄 러너(detail) */}
      {size === "detail" && runnerSrc && (() => {
        const p = at(0, surface / 2 + 2);
        return <image className="ta-runner" href={runnerSrc} x={p.x - 6} y={p.y - 15} width={12} height={15} />;
      })()}

      {/* 달리는 중: 점 + 가운데 큰 시간 */}
      {size === "run" && progress != null && (() => {
        const p = at(progress, 0);
        return <circle className="ta-dot" cx={p.x} cy={p.y} r={dim.line * 1.7} />;
      })()}
      {size === "run" && center && (
        <text className="ta-center" x={0} y={7} fontSize={21} textAnchor="middle">{center}</text>
      )}
    </svg>
  );
}

export default TrackArt;
