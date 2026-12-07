// 분석 칸의 작은 그래프(손으로 그린 SVG). 글자는 SVG 밖 HTML 로 둬서 12px 아래로 줄지 않게 한다.

/** 주마다 값 선 그래프(빈 주는 건너뜀). values: 오래된 주 → 이번 주 */
export function Spark({ values, lo, hi, tone = "navy", invert = false }: { values: readonly (number | null)[]; lo: number; hi: number; tone?: "navy" | "coral" | "blue" | "green"; invert?: boolean }) {
  const n = values.length;
  const x = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 50);
  const y = (v: number) => { const t = (v - lo) / (hi - lo || 1); return (invert ? t : 1 - t) * 100; };
  const pts = values.map((v, i) => (v == null ? null : `${x(i).toFixed(2)},${y(v).toFixed(2)}`)).filter(Boolean).join(" ");
  const last = [...values].reverse().findIndex((v) => v != null);
  const li = last < 0 ? -1 : n - 1 - last;
  return (
    <div className="ins-spark" data-tone={tone} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={pts} className="ins-spark-line" vectorEffect="non-scaling-stroke" />
      </svg>
      {li >= 0 && <i className="ins-spark-dot" style={{ left: `${x(li)}%`, top: `${y(values[li]!)}%` }} />}
    </div>
  );
}

/** 가로 범위 막대: 축 lo~hi 위에 범위(band)와 표시(mark) */
export function RangeBar({ lo, hi, band, mark, ticks, label }: { lo: number; hi: number; band: [number, number]; mark: number; ticks: readonly { at: number; text: string }[]; label: string }) {
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100)).toFixed(2)}%`;
  return (
    <div className="ins-rbar" role="img" aria-label={label}>
      <div className="ins-rbar-track">
        <span className="ins-rbar-band" style={{ left: pos(band[0]), width: `calc(${pos(band[1])} - ${pos(band[0])})` }} />
        <span className="ins-rbar-mark" style={{ left: pos(mark) }} />
      </div>
      <div className="ins-rbar-ticks" aria-hidden="true">{ticks.map((t) => <span key={t.text} style={{ left: pos(t.at) }}>{t.text}</span>)}</div>
    </div>
  );
}

/** 진행 막대(지금 / 필요) */
export function Meter({ now, need, ok }: { now: number; need: number; ok: boolean }) {
  return <span className="ins-meter" data-ok={ok || undefined} aria-hidden="true"><i style={{ width: `${Math.min(100, (now / need) * 100).toFixed(1)}%` }} /></span>;
}
