// 작은 통계 도구(평균·표준편차·직선 맞추기). 분석 모듈이 같이 쓴다.

export const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

export function mean(values: readonly number[]) {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : NaN;
}

/** 표본 표준편차(n − 1) */
export function sd(values: readonly number[]) {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1));
}

export function median(values: readonly number[]) {
  if (!values.length) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** 최소제곱 직선 y = a + b·x. 점이 2개 미만이거나 x 가 모두 같으면 null. */
export function linearFit(xs: readonly number[], ys: readonly number[]): { a: number; b: number } | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i += 1) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (sxx === 0) return null;
  const b = sxy / sxx;
  return { a: my - b * mx, b };
}

/** 최소제곱 y = b0 + b1·x1 + b2·x2 (정규방정식 3×3). 풀 수 없으면 null. */
export function linearFit2(x1: readonly number[], x2: readonly number[], ys: readonly number[]): [number, number, number] | null {
  const n = ys.length;
  if (n < 4) return null;
  const s = { n, a: 0, b: 0, aa: 0, ab: 0, bb: 0, y: 0, ay: 0, by: 0 };
  for (let i = 0; i < n; i += 1) {
    s.a += x1[i]; s.b += x2[i]; s.aa += x1[i] * x1[i]; s.ab += x1[i] * x2[i]; s.bb += x2[i] * x2[i];
    s.y += ys[i]; s.ay += x1[i] * ys[i]; s.by += x2[i] * ys[i];
  }
  const m = [[s.n, s.a, s.b], [s.a, s.aa, s.ab], [s.b, s.ab, s.bb]];
  const v = [s.y, s.ay, s.by];
  const det = (q: number[][]) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-12) return null;
  const col = (k: number) => det(m.map((row, r) => row.map((cell, c) => (c === k ? v[r] : cell))));
  return [col(0) / d, col(1) / d, col(2) / d];
}

// ── 날짜(UTC 기준 날짜 수, 시간대와 무관) ──
export const dayNumber = (iso: string) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000);
export const isoOfDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
/** 월요일 = 0 */
export const weekdayIndex = (iso: string) => (new Date(dayNumber(iso) * 86_400_000).getUTCDay() + 6) % 7;
export const mondayOf = (iso: string) => isoOfDay(dayNumber(iso) - weekdayIndex(iso));
