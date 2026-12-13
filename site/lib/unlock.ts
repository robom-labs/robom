// 22-P1(REVISION §65-1 · 65-3): 훈련 · 플랜 · 기록 · 분석의 잠금을 스위치 하나로 풀어요.
// 잠금은 LAUNCH_PHASE 가 "paid" 일 때만 켜져요. "open" · "notice" 는 흐린 값 · 자물쇠 · "사전 체험" · 남은 개수 · 무료 한도가 없어요.
// 옛 잠금 길은 지우지 않고 그대로 둬요 — "paid" 로 빌드하면 옛 화면이 다시 나와요.
// 화면은 이 파일의 값만 읽어요. 이 브라우저 저장 칸은 여기서 읽지도 쓰지도 않아요.
import { PREMIUM_VISIBLE, TASTE_LIMIT } from "./site";

/** 잠금을 켜 둘지. PREMIUM_VISIBLE(= LAUNCH_PHASE === "paid")과 같아요. 화면은 단계를 직접 읽지 않고 이것만 봐요. */
export const LOCKS_ON: boolean = PREMIUM_VISIBLE;

/** 분석 칸 하나가 열렸는지 + 사전 체험 남은 수. 잠금이 꺼져 있으면 늘 열림이고 센 칸(taste)은 보지 않아요. */
export function insightUnlock(id: string, taste: readonly string[], locksOn: boolean = LOCKS_ON): { open: boolean; left: number } {
  if (!locksOn) return { open: true, left: 0 };
  return { open: taste.includes(id), left: Math.max(0, TASTE_LIMIT - taste.length) };
}

/** 러닝 훈련 카드 · 자세히 보기의 잠금(대회 속도 훈련 3개). 잠금이 꺼져 있으면 아무것도 안 잠가요. */
export function workoutLocked(workout: { premium?: boolean }, locksOn: boolean = LOCKS_ON): boolean {
  return locksOn && Boolean(workout.premium);
}

/** 내 훈련에 하나 더 담을 수 있는지. 잠금이 꺼져 있으면 화면은 개수를 막지 않아요(천장은 서버가 지켜요). */
export function canSaveMore(count: number, limit: number, locksOn: boolean = LOCKS_ON): boolean {
  return !locksOn || count < limit;
}

/** 기록 › 분석 주간 거리에서 흐리게 둘 주인지(앞쪽 주). 잠금이 꺼져 있으면 모든 주가 보여요. */
export function weekLocked(index: number, weeks: number, freeWeeks: number, locksOn: boolean = LOCKS_ON): boolean {
  return locksOn && index < weeks - freeWeeks;
}

/** 플랜 고르기의 헬스 카드. 잠금이 꺼져 있으면 내용(주차표)이 있는 것만 보여요 — 이름뿐인 것은 숨겨요. */
export function shownGymPlans<T extends { free: boolean }>(plans: readonly T[], locksOn: boolean = LOCKS_ON): readonly T[] {
  return locksOn ? plans : plans.filter((plan) => plan.free);
}
