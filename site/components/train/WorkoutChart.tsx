// 훈련 구조 그림(손으로 그린 SVG): 가로 = 시간, 높이·색 = 강도 5단계, 반복 구간 위에 "× n" 괄호.
// 작은 그림(카드)과 큰 그림(상세 칸) 두 크기. 색은 train.css 의 --tr-lv1~5.
import type { Composition } from "@/data/train-compose";
import { LEVEL_NAMES, durationLabel, type Level } from "@/data/train-compose";

const HEIGHT: Record<Level, number> = { 1: 20, 2: 38, 3: 58, 4: 78, 5: 100 };

function Bars({ comp, h }: { comp: Composition; h: number }) {
  const starts = comp.segments.reduce<number[]>((list, seg, index) => [...list, index === 0 ? 0 : list[index - 1] + comp.segments[index - 1].sec], []);
  return (
    <svg className="tr-bars" viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" width="100%" height={h} aria-hidden="true" focusable="false">
      {comp.segments.map((seg, index) => {
        const x = (starts[index] / comp.total) * 1000;
        const w = (seg.sec / comp.total) * 1000;
        const bh = (HEIGHT[seg.level] / 100) * h;
        // 아주 짧은 구간도 보이게, 이웃과 사이는 1단위만 띄운다.
        return (
          <rect key={index} className={`tr-lv${seg.level}`} x={x + 0.6} y={h - bh} width={Math.max(w - 1.2, 1.6)} height={bh} rx={Math.min(3, w / 3)}>
            <title>{`${seg.label} · ${durationLabel(seg.sec)}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function BracketMark({ comp }: { comp: Composition }) {
  if (!comp.bracket || !comp.bracket.label) return null;
  return (
    <span className="tr-brk" style={{ left: `${comp.bracket.start * 100}%`, width: `${comp.bracket.length * 100}%` }} aria-hidden="true">
      <b>{comp.bracket.label}</b>
    </span>
  );
}

/** 카드 속 작은 구조 그림 */
export function MiniChart({ comp }: { comp: Composition }) {
  return (
    <div className="tr-mini" data-brk={comp.bracket?.label ? "" : undefined}>
      <BracketMark comp={comp} />
      <Bars comp={comp} h={34} />
    </div>
  );
}

/** 상세 칸의 큰 구조 그림 + 시간 눈금 + 범례 */
export function BigChart({ comp, minutes, label }: { comp: Composition; minutes: number; label: string }) {
  const used = new Set(comp.segments.map((seg) => seg.level));
  return (
    <figure className="tr-big">
      <div className="tr-big-plot" role="img" aria-label={label}>
        <BracketMark comp={comp} />
        <Bars comp={comp} h={150} />
      </div>
      <div className="tr-big-axis" aria-hidden="true"><span>0분</span><span>{Math.round(minutes / 2)}분</span><span>{minutes}분</span></div>
      <figcaption className="tr-legend">
        {([1, 2, 3, 4, 5] as Level[]).filter((level) => used.has(level)).map((level) => <span key={level}><i className={`tr-lvbg${level}`} aria-hidden="true" />{LEVEL_NAMES[level]}</span>)}
      </figcaption>
    </figure>
  );
}

/** 오늘 띠의 짧은 구간 막대(천천히 · 본 훈련 · 마무리) */
export function PlanBar({ comp }: { comp: Composition }) {
  const parts: { kind: string; sec: number; label: string }[] = [];
  comp.rows.forEach((row) => parts.push({ kind: row.kind, sec: row.sec, label: `${row.name} ${durationLabel(row.sec)}` }));
  return (
    <div className="tr-planbar">
      <div className="tr-planbar-track" aria-hidden="true">
        {parts.map((part, index) => <i key={index} data-k={part.kind} style={{ flexGrow: part.sec }} />)}
      </div>
      <div className="tr-planbar-labels">
        {parts.map((part, index) => <span key={index}>{part.label}</span>)}
      </div>
    </div>
  );
}
