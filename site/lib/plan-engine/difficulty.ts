// 난이도 판정(MASTER_PLAN_V2 3-5): 목표 기록 ÷ 지금 예상 기록.
//   1.00 이상 "여유" · 0.97~1.00 "알맞음" · 0.92~0.97 "도전" · 0.92 아래 "무리"
// 그리고 목표로 당기는 속도가 주 1.5%를 넘으면(⑥-2) 비율과 상관없이 "무리".
// "무리"면 [기간 늘리기] [목표 낮추기] 에 넣을 값을 같이 낸다.
import { goalBand, bandValues, MAX_WEEKS } from "./distances";

export type Verdict = "easy" | "fit" | "push" | "over";
export const VERDICT_NAME: Record<Verdict, string> = { easy: "여유", fit: "알맞음", push: "도전", over: "무리" };

/** 한 주에 당기는 속도 상한(⑥-2: 주 1~1.5% 안). */
export const MAX_WEEKLY_GAIN = 0.015;
/** 기간 늘리기 · 목표 낮추기를 계산할 때 쓰는 편한 속도. */
export const COMFY_WEEKLY_GAIN = 0.01;
export const RATIO = { easy: 1, fit: 0.97, push: 0.92 } as const;

export type Judgement = {
  verdict: Verdict;
  /** 목표 ÷ 지금 예상. */
  ratio: number;
  /** 목표까지 한 주에 당겨야 하는 속도(0.012 = 1.2%). 이미 빠르면 0. */
  weeklyGain: number;
  /** 무리일 때: 이 주 수면 알맞게 닿음(MAX_WEEKS 넘으면 null). */
  longerWeeks: number | null;
  /** 무리일 때: 지금 주 수로 닿는 목표(띠 칸에 맞춤). */
  lowerGoal: number | null;
};

/** 목표까지 한 주에 당길 속도. */
export const neededGain = (goalSec: number, predictedSec: number, buildWeeks: number) =>
  goalSec >= predictedSec ? 0 : Math.pow(predictedSec / goalSec, 1 / Math.max(1, buildWeeks)) - 1;

/**
 * @param km 거리
 * @param goalSec 목표 기록(초)
 * @param predictedSec 지금 예상 기록(초)
 * @param buildWeeks 늘리는 주 수(줄이기 주 빼고)
 * @param taperWeeks 줄이기 주 수(기간 늘리기 값에 더함)
 */
export function judge(km: number, goalSec: number, predictedSec: number, buildWeeks: number, taperWeeks = 0): Judgement {
  const ratio = goalSec / predictedSec;
  const weeklyGain = neededGain(goalSec, predictedSec, buildWeeks);
  let verdict: Verdict = ratio >= RATIO.easy ? "easy" : ratio >= RATIO.fit ? "fit" : ratio >= RATIO.push ? "push" : "over";
  if (weeklyGain > MAX_WEEKLY_GAIN + 1e-9) verdict = "over";
  if (verdict !== "over") return { verdict, ratio, weeklyGain, longerWeeks: null, lowerGoal: null };

  // 기간 늘리기: 비율이 0.92 이상일 때만 기간으로 풀린다.
  let longerWeeks: number | null = null;
  if (ratio >= RATIO.push) {
    const need = Math.ceil(Math.log(predictedSec / goalSec) / Math.log(1 + COMFY_WEEKLY_GAIN)) + taperWeeks;
    longerWeeks = need <= MAX_WEEKS ? Math.max(need, buildWeeks + taperWeeks + 1) : null;
  }
  // 목표 낮추기: 비율 0.92 이상 · 주 1% 로 닿는 가장 빠른 칸.
  const floor = Math.max(predictedSec * RATIO.push, predictedSec / Math.pow(1 + COMFY_WEEKLY_GAIN, Math.max(1, buildWeeks)));
  const band = goalBand(km);
  const lowerGoal = bandValues(km).find((value) => value >= floor) ?? band.max;
  return { verdict, ratio, weeklyGain, longerWeeks, lowerGoal };
}
