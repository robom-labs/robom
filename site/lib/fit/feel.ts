// 끝난 느낌 한 번(⑱-2: 쉬웠어요 · 딱 좋아요 · 힘들었어요) → 다음 훈련을 한 단계만 쉽게/세게.
// 한 단계 = 걷기 빠르기 · 걷뛰 비율 칩 · 힘든 몫(ease) · 5분 중 그 훈련에 맞는 하나.
import type { Feel, WalkSpeed } from "../blocks/types";
import { nearestTime, timeRange, WALK_SPEEDS, WALKRUN_RATIOS, defaultRatio, type FitInput } from "./fit";

export type FeelChange = "time" | "hard" | "ratio" | "speed" | null;
const HARD_KINDS = new Set(["tempo", "interval", "race"]);

function withTime(input: FitInput, delta: number): { input: FitInput; change: FeelChange } {
  const [lo, hi] = timeRange(input.mode, input.kind, input.level);
  const min = Math.min(hi, Math.max(lo, nearestTime(input.mode, input.kind, input.min + delta, input.level)));
  return min === input.min ? { input, change: null } : { input: { ...input, min }, change: "time" };
}

export function adjustAfterFeel(input: FitInput, feel: Feel): { input: FitInput; change: FeelChange } {
  if (feel === "right" || input.goalKm != null) return { input, change: null };
  const up = feel === "easy";
  if (input.mode === "walk") {
    const speed: WalkSpeed = input.speed ?? (input.kind === "brisk" ? "brisk" : "easy");
    const next = WALK_SPEEDS[WALK_SPEEDS.indexOf(speed) + (up ? 1 : -1)];
    if (next) return { input: { ...input, speed: next }, change: "speed" };
    return withTime(input, up ? 5 : -5);
  }
  if (input.kind === "walkrun" || input.kind === "walkrunLong") {
    const ratio = input.ratio ?? defaultRatio(input.level ?? 1, input.kind);
    const next = WALKRUN_RATIOS[WALKRUN_RATIOS.findIndex((item) => item.id === ratio) + (up ? 1 : -1)];
    if (next) return { input: { ...input, ratio: next.id }, change: "ratio" };
    return withTime(input, up ? 5 : -5);
  }
  if (HARD_KINDS.has(input.kind)) {
    const ease = input.ease ?? 0;
    if (up && ease > 0) return { input: { ...input, ease: (ease - 1) as 0 | 1 }, change: "hard" };
    if (!up && ease < 2) return { input: { ...input, ease: (ease + 1) as 1 | 2 }, change: "hard" };
  }
  return withTime(input, up ? 5 : -5);
}
