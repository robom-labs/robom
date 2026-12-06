// 더위·습도 페이스 보정(R7 F11). 이슬점은 마그누스 식, S = 기온(°F) + 이슬점(°F).
// 느려짐(해들리 표, 띠의 위쪽 값): ≤100 0 · ≤110 0.5% · ≤120 1% · ≤130 2% · ≤140 3% · ≤150 4.5% · ≤160 6% · ≤170 8% · ≤180 10% · 그 위 "기록 욕심 내지 않기".
// 내 몸 기준: S > 100 인 달리기가 15개 이상이면 (실제 페이스 − 같은 심박 예상 페이스)% 를 max(0, S − 100)에 회귀해 기울기 k. 15개 전엔 표와 반씩.
export const cToF = (c: number) => c * 1.8 + 32;

/** 마그누스 이슬점(°C) */
export function dewPoint(tempC: number, humidity: number) {
  const g = Math.log(humidity / 100) + (17.62 * tempC) / (243.12 + tempC);
  return (243.12 * g) / (17.62 - g);
}

export const heatSum = (tempC: number, dewC: number) => cToF(tempC) + cToF(dewC);

const STEPS: readonly (readonly [number, number])[] = [[100, 0], [110, 0.5], [120, 1], [130, 2], [140, 3], [150, 4.5], [160, 6], [170, 8], [180, 10]];

/** 표로 본 느려짐(%). 180 넘으면 null(기록 욕심 내지 않기). */
export function heatSlowdownPct(tempC: number, dewC: number) {
  const s = heatSum(tempC, dewC);
  for (const [upTo, pct] of STEPS) if (s <= upTo) return pct;
  return null;
}

/** 내 몸 기준 느려짐(%). points: 더운 날(S > 100) 달리기의 (S, 실제가 예상보다 느린 %) */
export function personalHeat(points: readonly { sum: number; slowPct: number }[]) {
  const hot = points.filter((p) => p.sum > 100);
  if (!hot.length) return { k: null as number | null, n: 0, mix: 0 };
  const x = hot.map((p) => p.sum - 100);
  const k = hot.reduce((s, p, i) => s + x[i] * p.slowPct, 0) / x.reduce((s, v) => s + v * v, 0);
  return { k, n: hot.length, mix: hot.length >= 15 ? 1 : 0.5 };
}

/** 오늘 날씨에 맞춘 페이스(초/km). personal 이 있으면 표와 섞는다. */
export function heatAdjustedPace(paceSec: number, tempC: number, dewC: number, personal?: { k: number | null; mix: number }) {
  const table = heatSlowdownPct(tempC, dewC) ?? 10;
  const s = heatSum(tempC, dewC);
  const mine = personal?.k != null ? personal.k * Math.max(0, s - 100) : table;
  const mix = personal?.k != null ? personal.mix : 0;
  return paceSec * (1 + ((1 - mix) * table + mix * mine) / 100);
}
