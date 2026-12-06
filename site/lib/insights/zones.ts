// 심박 구간 자동(R7 F12): HR_k = 안정 + k·(최대 − 안정), 1구간 50~60% … 5구간 90~100% (카르보넨).
// 최대 심박: 최근 1년 힘든 달리기 3번 이상이면 그 심박들의 99.5번째 백분위(220 − 나이 + 15 넘는 값 버림), 아니면 타나카 208 − 0.7·나이 "나이 공식(추정)".
// 안정 심박: 안정 시 심박(없으면 잠잘 때 심박) 14일 중앙값.
import { median } from "./stats";

export const tanakaMaxHr = (age: number) => 208 - 0.7 * age;
export const KARVONEN_CUTS = [0.5, 0.6, 0.7, 0.8, 0.9, 1] as const;

export type Zone = { name: string; lo: number; hi: number };

export function karvonenZones(hrMax: number, hrRest: number, cuts: readonly number[] = KARVONEN_CUTS): Zone[] {
  const at = (f: number) => Math.round(hrRest + f * (hrMax - hrRest));
  return cuts.slice(0, -1).map((f, i) => ({ name: `${i + 1}구간`, lo: at(f), hi: at(cuts[i + 1]) }));
}

export function percentile(values: readonly number[], p: number) {
  const s = [...values].sort((a, b) => a - b);
  const rank = (p / 100) * (s.length - 1);
  const lo = Math.floor(rank);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (rank - lo);
}

/** hardRuns: 힘든 달리기마다 심박 표본(또는 최고 심박). */
export function estimateHrMax(hardRuns: readonly (readonly number[])[], age: number) {
  if (hardRuns.length >= 3) {
    const cap = 220 - age + 15;
    const values = hardRuns.flat().filter((v) => v <= cap);
    if (values.length) return { hrMax: Math.round(percentile(values, 99.5)), from: "기록" as const };
  }
  return { hrMax: Math.round(tanakaMaxHr(age)), from: "나이 공식(추정)" as const };
}

export const estimateHrRest = (last14: readonly number[]) => (last14.length ? Math.round(median(last14)) : null);
