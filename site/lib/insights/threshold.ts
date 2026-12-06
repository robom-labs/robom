// 역치 추정(R7 F13, 프리미엄). 역치 속도: VO2(v_T) = VDOT × %max(60분)(≈ 0.888, 대니얼스 T 페이스).
// 역치 심박: ① 최근 10K~하프 기록(45~75분)의 평균 심박 ② 안정 창 회귀 v = a + b·HR 에서 HR_T = (v_T − a)/b. 둘 다 있으면 평균, [0.80, 0.95]×최대로 자름.
import { speedAtVo2, sustainableFraction } from "./predict";
import { clamp, linearFit } from "./stats";

export const thresholdSpeed = (vdot: number) => speedAtVo2(vdot * sustainableFraction(60));
export const thresholdPace = (vdot: number) => 60_000 / thresholdSpeed(vdot);

export function thresholdEstimate(input: { vdot: number; hrMax: number; steady: readonly { hr: number; v: number }[]; raceHr: number | null }) {
  const vT = thresholdSpeed(input.vdot);
  const fit = input.steady.length >= 4 ? linearFit(input.steady.map((p) => p.hr), input.steady.map((p) => p.v)) : null;
  const fromFit = fit && fit.b > 0 ? (vT - fit.a) / fit.b : null;
  const parts = [input.raceHr, fromFit].filter((v): v is number => v != null);
  const hr = parts.length ? clamp(parts.reduce((s, v) => s + v, 0) / parts.length, 0.8 * input.hrMax, 0.95 * input.hrMax) : null;
  return { paceSec: 60_000 / vT, hr: hr == null ? null : Math.round(hr), from: input.raceHr != null && fromFit != null ? "기록 + 심박" : fromFit != null ? "심박" : input.raceHr != null ? "기록" : "VDOT" };
}
