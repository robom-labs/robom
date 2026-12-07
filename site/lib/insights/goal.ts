// 내 대회 목표 가능성(R7 F5): 목표 VDOT 과 지금 VDOT 의 차 Δ 를, 남은 훈련 주에 꾸준히 훈련하면 올릴 수 있는 VDOT G 와 견준다.
// W = 대회까지 주 − 2(줄이는 기간), G = min(4, W/5)(대니얼스: 4~6주 꾸준하면 VDOT 1), 최근 4주 주 3회 미만이면 G ÷ 2.
import { raceTimeFromVdot, vdotFromRace } from "./predict";
import { daysBetween } from "./stats";

export type GoalStatus = "가능" | "도전 가능" | "빠듯" | "어려움";

export type GoalCheck = {
  status: GoalStatus;
  /** 목표 − 예상 가운데(초). 양수면 여유, 음수면 더 줄여야 할 시간 */
  marginSec: number;
  weeks: number;
  delta: number;
  gain: number;
  /** 어려움일 때 현실 목표(초) */
  realisticSec: number | null;
};

export function goalFeasibility(input: { meters: number; centerSec: number; goalSec: number; today: string; raceDate: string; steadyWeeks?: boolean }): GoalCheck {
  const weeks = Math.max(0, Math.floor(daysBetween(input.today, input.raceDate) / 7));
  const train = Math.max(0, weeks - 2);
  const gain = Math.min(4, train / 5) / (input.steadyWeeks === false ? 2 : 1);
  const now = vdotFromRace(input.meters, input.centerSec);
  const delta = vdotFromRace(input.meters, input.goalSec) - now;
  const status: GoalStatus = delta <= 0 ? "가능" : delta <= gain / 2 ? "도전 가능" : delta <= gain ? "빠듯" : "어려움";
  return { status, marginSec: input.goalSec - input.centerSec, weeks, delta, gain, realisticSec: status === "어려움" ? raceTimeFromVdot(now + gain, input.meters) : null };
}
