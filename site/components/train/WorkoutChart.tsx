// 훈련 그림(손으로 그린 SVG): 가로 = 시간, 높이·색 = 강도 5단계, 반복 구간 위에 "× n" 괄호.
// 카드 그림은 늘 높이 44px(위 12px는 괄호 자리, 괄호가 없어도 비워 둔다) → 모든 카드의 바닥선이 같다.
// 쉬기·걷기는 회색 빗금, 오르막은 비스듬히 그린다. 파랑은 쓰지 않는다(REVISION §50, 보드 PcTrain25Run). 색은 train.css 의 --tr-lv1~5.
import { useId } from "react";
import type { Composition } from "@/data/train-compose";
import { LEVEL_NAMES, durationLabel, type Level } from "@/data/train-compose";

const HEIGHT: Record<Level, number> = { 1: 22, 2: 40, 3: 60, 4: 80, 5: 100 };

function Bars({ comp, h }: { comp: Composition; h: number }) {
  const hatch = `tr-hatch-${useId().replace(/:/g, "")}`;
  const starts = comp.segments.reduce<number[]>((list, seg, index) => [...list, index === 0 ? 0 : list[index - 1] + comp.segments[index - 1].sec], []);
  return (
    <svg className="tr-bars" viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" width="100%" height={h} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" className="tr-lv1b" />
          <rect width="2.6" height="6" className="tr-lv1" />
        </pattern>
      </defs>
      {comp.segments.map((seg, index) => {
        const x = (starts[index] / comp.total) * 1000 + 0.6;
        // 아주 짧은 구간도 보이게, 이웃과 사이는 1단위만 띄운다.
        const w = Math.max((seg.sec / comp.total) * 1000 - 1.2, 1.6);
        const bh = (HEIGHT[seg.level] / 100) * h;
        const title = <title>{`${seg.label} · ${durationLabel(seg.sec)}`}</title>;
        const fill = seg.level === 1 ? { fill: `url(#${hatch})` } : undefined;
        if (seg.hill) {
          const low = h - bh * 0.62;
          return <polygon key={index} className={`tr-lv${seg.level}`} style={fill} points={`${x},${h} ${x},${low} ${x + w},${h - bh} ${x + w},${h}`}>{title}</polygon>;
        }
        return <rect key={index} className={`tr-lv${seg.level}`} style={fill} x={x} y={h - bh} width={w} height={bh} rx={Math.min(2, w / 3)}>{title}</rect>;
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

/** 카드 속 작은 훈련 그림(높이 44px 고정) */
export function MiniChart({ comp }: { comp: Composition }) {
  return (
    <div className="tr-mini">
      <BracketMark comp={comp} />
      <Bars comp={comp} h={32} />
    </div>
  );
}

/** 자세히 보기의 큰 훈련 그림 + 시간 눈금 + 범례 */
export function BigChart({ comp, minutes, label }: { comp: Composition; minutes: number; label: string }) {
  const used = new Set(comp.segments.map((seg) => seg.level));
  return (
    <figure className="tr-big">
      <div className="tr-big-plot" role="img" aria-label={label}>
        <BracketMark comp={comp} />
        <Bars comp={comp} h={160} />
      </div>
      <div className="tr-big-axis" aria-hidden="true"><span>0분</span><span>{Math.round(minutes / 2)}분</span><span>{minutes}분</span></div>
      <figcaption className="tr-legend">
        {([1, 2, 3, 4, 5] as Level[]).filter((level) => used.has(level)).map((level) => <span key={level}><i className={`tr-lvbg${level}`} aria-hidden="true" />{LEVEL_NAMES[level]}</span>)}
        {comp.segments.some((seg) => seg.hill) && <span><i className="tr-lvbg-hill" aria-hidden="true" />비스듬히 = 오르막</span>}
      </figcaption>
    </figure>
  );
}
