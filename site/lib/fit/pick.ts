// 오늘 N분(⑱-1 빠른 만들기): 시간 + 오늘 플랜 종류 + 어제 종류 + 느낌 → 추천 1 + 다른 것 2(+ 남으면 근력 10분).
// 규칙(짧게):
//  1. 어제 강했거나 길었으면(템포 · 인터벌 · 대회 연습 · LSD · 길게 걷뛰 · 인터벌/오르막/길게 걷기) 오늘 강한 것 · 긴 것은 뺌.
//  2. 느낌 "힘들었어요"면 강한 것 · 긴 것을 빼고 회복 · 풀어 주기를 맨 앞.
//  3. 남은 후보에 오늘 플랜 종류가 있으면 그것이 추천(★).
//  4. 아니면 느낌 "쉬웠어요"면 강한 것 먼저, 그 밖엔 편한 것 먼저. 어제와 같은 종류는 뒤로.
//  5. 오늘 시간이 그 종류의 가장 짧은 시간보다 짧으면 후보에서 뺌(LSD 30분은 없음).
//  6. 오늘 시간이 그 종류의 가장 긴 시간보다 길면 거기까지 하고, 남은 시간이 10분 넘으면 "근력 10분 더하기".
//  7. 오늘 플랜 회차가 완주 날(거리 회차)이면 그 거리 그대로 추천(★) — 시간은 준비 · 마무리만 맞춤.
import type { BlockWorkout, Feel, FitLevel, WalkSpeed } from "../blocks/types";
import type { PaceSet } from "../plan-engine/paces";
import { fitKinds, fitToTime, nearestTime, timeRange, type FitChoice, type FitKind, type FitMode } from "./fit";

export type QuickPickInput = {
  min: number;
  level: FitLevel;
  /** 달리기 | 걷기 칩(없으면 수준대로: 첫걸음 1은 걷기, 그 밖엔 수준의 종류 전부). */
  mode?: FitMode;
  speed?: WalkSpeed;
  planKind?: FitKind | null;
  /** 오늘 플랜 회차(있으면). 완주 날(goalKm)이면 거리 그대로 추천. */
  planWorkout?: BlockWorkout | null;
  yesterday?: FitKind | "strength" | "rest" | null;
  /** 지난 훈련 끝 느낌. */
  feel?: Feel | null;
  paces?: PaceSet | null;
};
export type QuickOption = { mode: FitMode; kind: FitKind; min: number; workout: BlockWorkout; star: boolean };
export type QuickPick = { pick: QuickOption; others: QuickOption[]; addStrength: { min: 10; routineId: "strength-beginner-10" } | null };

const HARD = new Set<string>(["run:tempo", "run:interval", "run:race", "walk:interval", "walk:hill"]);
const LONG = new Set<string>(["run:lsd", "run:walkrunLong", "walk:long"]);
const GENTLE = new Set<string>(["run:recovery", "walk:loosen"]);
/** 어제 한 것이 강했거나 길었나(종류 이름으로: 인터벌은 달리기 · 걷기 둘 다 강함). */
const HEAVY_KINDS = new Set<string>(["tempo", "interval", "race", "lsd", "walkrunLong", "hill", "long"]);
const key = (choice: FitChoice) => `${choice.mode}:${choice.kind}`;

/** 걷기 칩이면 걷기 6종류. */
const WALK6: FitChoice[] = (["easy", "brisk", "interval", "hill", "long", "loosen"] as const).map((kind) => ({ mode: "walk", kind }));
/** 강한 것을 빼서 후보가 3개 안 되면 채우는 것(달리는 사람에게 쉬는 날 풀어 주며 걷기, ⑱-8). */
const REFILL: FitChoice[] = [{ mode: "walk", kind: "loosen" }, { mode: "walk", kind: "easy" }];

export function quickPick(input: QuickPickInput): QuickPick {
  const { level, feel } = input;
  const min = Math.round(input.min);
  let pool: FitChoice[] = input.mode === "walk" ? WALK6 : fitKinds(level);
  if (input.mode === "run") pool = pool.filter((choice) => choice.mode === "run").length ? pool.filter((choice) => choice.mode === "run") : pool;
  // 5. 너무 짧으면 뺌.
  pool = pool.filter((choice) => timeRange(choice.mode, choice.kind, level)[0] <= min);
  // 1 · 2. 어제 강했거나 · 힘들었으면 강한 것 · 긴 것 뺌(모자라면 걷기로 채움).
  if ((input.yesterday && HEAVY_KINDS.has(input.yesterday)) || feel === "hard") {
    const light = pool.filter((choice) => !HARD.has(key(choice)) && !LONG.has(key(choice)));
    for (const extra of REFILL) if (light.length < 3 && !light.some((choice) => key(choice) === key(extra))) light.push(extra);
    pool = light;
  }
  const rank = (choice: FitChoice) => {
    const k = key(choice);
    let score = pool.indexOf(choice);
    if (feel === "hard" && GENTLE.has(k)) score -= 100;
    if (feel === "easy" && HARD.has(k)) score -= 50;
    if (feel !== "easy" && GENTLE.has(k) && feel !== "hard") score += 20;
    if (input.yesterday && choice.kind === input.yesterday) score += 30;
    if (input.planKind && choice.kind === input.planKind) score -= 1000;
    return score;
  };
  const sorted = [...pool].sort((a, b) => rank(a) - rank(b));
  const options = sorted.slice(0, 3).map((choice): QuickOption => {
    const at = Math.min(min, nearestTime(choice.mode, choice.kind, min, level));
    const workout = fitToTime({ mode: choice.mode, kind: choice.kind, min: at, level, speed: input.speed, paces: input.paces });
    return { mode: choice.mode, kind: choice.kind, min: workout.min, workout, star: !!input.planKind && choice.kind === input.planKind };
  });
  const plan = input.planWorkout;
  if (plan?.goalKm != null) {
    const workout = { ...fitToTime({ mode: plan.mode, kind: plan.kind, min, level: plan.level ?? level, paces: input.paces, goalKm: plan.goalKm }), source: plan.source, ...(plan.ref ? { ref: plan.ref } : {}) };
    const others = options.filter((option) => !(option.kind === plan.kind && option.mode === plan.mode)).slice(0, 2);
    return { pick: { mode: plan.mode, kind: plan.kind, min: workout.min, workout, star: true }, others, addStrength: null };
  }
  const pick = options[0];
  return { pick, others: options.slice(1), addStrength: min - pick.min >= 10 ? { min: 10, routineId: "strength-beginner-10" } : null };
}
