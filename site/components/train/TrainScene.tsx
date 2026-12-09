// 훈련 자세히 보기의 큰 그림(REVISION §57, 보드 PcTrain26Detail): 훈련 장소마다 손으로 그린 풍경 + 달리는 로봄 러너 모양.
// 사진·실제 사람·AI 장소 사진은 쓰지 않는다. 색은 로봄 코랄·남색 계열만(파랑 없음). 글자가 없는 꾸밈 그림이라 화면 읽기에서는 숨긴다.
import type { Place, Purpose } from "@/data/train-library";

type Kind = Place | "hill";

/** 달리는 모양(머리·몸·팔·다리 선). 빠른 훈련은 몸을 더 앞으로 숙인다. */
function Runner({ x, y, fast }: { x: number; y: number; fast: boolean }) {
  const lean = fast ? 7 : 3;
  return (
    <g className="trs-runner" transform={`translate(${x} ${y})`}>
      <circle cx={lean + 2} cy={-52} r={8.5} />
      <g fill="none" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${lean} -40 L-2 -14`} />
        <path d={fast ? "M-2 -14 L14 -2 L10 12" : "M-2 -14 L10 -1 L8 10"} />
        <path d={fast ? "M-2 -14 L-18 -4 L-30 -10" : "M-2 -14 L-14 -2 L-22 -8"} />
        <path d={fast ? `M${lean - 1} -34 L${lean + 15} -26 L${lean + 22} -36` : `M${lean - 1} -34 L${lean + 12} -26 L${lean + 16} -34`} />
        <path d={fast ? `M${lean - 1} -34 L${lean - 15} -28 L${lean - 22} -18` : `M${lean - 1} -34 L${lean - 11} -27 L${lean - 15} -19`} />
      </g>
    </g>
  );
}

function Tree({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <rect className="trs-trunk" x={x - r * 0.16} y={y} width={r * 0.32} height={r * 1.2} rx={r * 0.1} />
      <circle className="trs-leaf" cx={x} cy={y} r={r} />
    </g>
  );
}

function Scene({ kind }: { kind: Kind }) {
  switch (kind) {
    case "track":
      return (
        <>
          <path className="trs-far" d="M0 128 Q110 96 230 116 T420 104 V236 H0Z" />
          <ellipse className="trs-track" cx={210} cy={196} rx={236} ry={74} />
          <ellipse className="trs-lane" cx={210} cy={196} rx={212} ry={60} />
          <ellipse className="trs-lane" cx={210} cy={196} rx={188} ry={47} />
          <ellipse className="trs-field" cx={210} cy={196} rx={162} ry={34} />
          <rect className="trs-line" x={290} y={150} width={4} height={30} rx={2} />
        </>
      );
    case "hill":
      return (
        <>
          <path className="trs-far" d="M0 150 L120 70 L210 120 L300 54 L420 130 V236 H0Z" />
          <path className="trs-near" d="M0 236 L0 196 Q180 190 420 96 V236Z" />
          <path className="trs-path" d="M40 236 Q200 200 420 112 L420 124 Q210 214 70 236Z" />
          <Tree x={70} y={176} r={14} />
          <Tree x={372} y={120} r={12} />
        </>
      );
    case "mill":
      return (
        <>
          <rect className="trs-wall" x={0} y={0} width={420} height={236} />
          <rect className="trs-window" x={36} y={28} width={140} height={92} rx={10} />
          <path className="trs-far" d="M40 120 Q90 82 130 104 T172 96 V116 H40Z" />
          <rect className="trs-floor" x={0} y={196} width={420} height={40} />
          <path className="trs-mill" d="M180 200 L380 200 L392 186 L196 186Z" />
          <rect className="trs-mill-post" x={360} y={112} width={8} height={78} rx={4} />
          <rect className="trs-mill-post" x={336} y={104} width={52} height={14} rx={6} />
        </>
      );
    case "park":
      return (
        <>
          <circle className="trs-sun" cx={330} cy={64} r={28} />
          <path className="trs-far" d="M0 150 Q90 104 190 140 T420 120 V236 H0Z" />
          <path className="trs-near" d="M0 184 Q120 146 240 178 T420 166 V236 H0Z" />
          <path className="trs-path" d="M150 236 C190 202 250 198 300 182 S380 164 420 162 L420 174 C380 176 330 190 300 200 S210 216 190 236Z" />
          <Tree x={64} y={146} r={18} />
          <Tree x={106} y={160} r={12} />
          <Tree x={372} y={138} r={15} />
        </>
      );
    default:
      // 어디서나: 강변·동네 길
      return (
        <>
          <circle className="trs-sun" cx={84} cy={60} r={24} />
          <g className="trs-far">
            <rect x={196} y={70} width={40} height={86} rx={4} />
            <rect x={244} y={96} width={34} height={60} rx={4} />
            <rect x={286} y={56} width={46} height={100} rx={4} />
            <rect x={340} y={88} width={36} height={68} rx={4} />
          </g>
          <path className="trs-river" d="M0 168 Q140 150 260 166 T420 160 V186 Q300 178 200 190 T0 192Z" />
          <rect className="trs-near" x={0} y={192} width={420} height={44} />
          <rect className="trs-line" x={0} y={210} width={420} height={4} rx={2} />
        </>
      );
  }
}

/** 장소(언덕 훈련은 언덕) 풍경 + 달리는 모양. 크기는 CSS 가 정한다(가로 420 : 세로 236). */
export function TrainScene({ place, purpose, fast }: { place: Place; purpose: Purpose; fast: boolean }) {
  const kind: Kind = purpose === "hill" ? "hill" : place;
  const runner = kind === "hill" ? { x: 250, y: 168 } : kind === "track" ? { x: 300, y: 206 } : kind === "mill" ? { x: 280, y: 186 } : kind === "park" ? { x: 262, y: 196 } : { x: 230, y: 208 };
  return (
    <svg className="tr-scene" data-kind={kind} viewBox="0 0 420 236" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect className="trs-sky" width={420} height={236} />
      <Scene kind={kind} />
      <Runner x={runner.x} y={runner.y} fast={fast} />
    </svg>
  );
}
