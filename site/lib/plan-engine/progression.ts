// 목표로 당기기(MASTER_PLAN_V2 3-5 · ⑥-2): 훈련 페이스가 "지금 실력 → 목표 실력"을 주마다 조금씩 따라간다.
// 한 주에 당기는 속도는 1.5% 안(difficulty.ts MAX_WEEKLY_GAIN). 넘으면 목표에 다 닿지 않고 1.5%씩만 당긴다(판정 = 무리).
// 줄이기 주는 마지막으로 닿은 실력을 그대로 쓴다. 목표가 없거나 이미 빠르면 지금 실력 그대로(느리게 만들지 않음).
import { MAX_WEEKLY_GAIN, neededGain } from "./difficulty";

/**
 * 주마다 10K 환산 기준 기록(초).
 * @param now10k 지금 10K 환산
 * @param goal10k 목표 10K 환산(없으면 null)
 * @param weeks 모두 몇 주
 * @param build 늘리는 주 수(줄이기 주 빼고)
 */
export function weeklyBasis(now10k: number, goal10k: number | null, weeks: number, build: number): number[] {
  if (goal10k == null || goal10k >= now10k) return Array.from({ length: weeks }, () => now10k);
  const gain = Math.min(MAX_WEEKLY_GAIN, neededGain(goal10k, now10k, build));
  return Array.from({ length: weeks }, (_, index) => Math.max(goal10k, now10k / Math.pow(1 + gain, Math.min(index, build))));
}
