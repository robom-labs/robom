// 거르기(§64-A · 64-1 · 64-3): 조합은 포함 관계(바닥 OK ⊃ 서서 · 밴드 ⊃ 맨몸) · 자동 루틴 문 · 수준 문.
// 점수로 미는 게 아니라 걸러 내요 — 조합 밖 동작은 자동 루틴 · 바꾸기 후보에 0.
import type { KitLevel, KitMove, KitSetup, KitStars } from "./types";

export type KitKind = "warmup" | "cooldown" | "strength";

/** 서서 · 맨몸: 준비 · 마무리는 대답과 상관없이 늘 이 쌍. */
export const STAND_NONE: KitSetup = { floor: false, band: false };
/** 네 조합(서서 · 맨몸 → 바닥 · 밴드). */
export const KIT_SETUPS: readonly KitSetup[] = [
  { floor: false, band: false },
  { floor: false, band: true },
  { floor: true, band: false },
  { floor: true, band: true },
];
export const setupKey = (setup: KitSetup) => `${setup.floor ? "floor" : "stand"}-${setup.band ? "band" : "none"}`;

/** 오늘 조합 안인가: 자리(바닥 OK 면 서서도) · 도구(밴드면 맨몸도). 덤벨 · 폼롤러는 늘 밖. */
export function inSetup(move: KitMove, setup: KitSetup): boolean {
  const place = setup.floor || move.stance === "stand";
  const tool = move.gear === "none" || (setup.band && move.gear === "band");
  return place && tool;
}

/** 수준이 고를 수 있는 가장 높은 ★: 첫걸음 ~ 입문 ★2 · 초급 ★3 · 중급부터 ★5 까지(§64-3 나). */
export const maxStars = (level: KitLevel): KitStars => (level <= 3 ? 2 : level === 4 ? 3 : 5);
/** 세트 수: 첫걸음 ~ 입문 1 · 초급 2 · 중급부터 동작 기준(2 아래면 2). */
export const setsFor = (level: KitLevel, base: number) => (level <= 3 ? 1 : level === 4 ? 2 : Math.max(2, base));

/**
 * 뜀 동작 문(§64-A jump): 첫걸음 ~ 입문 자동 루틴에 0. 자동 근력에는 수준과 상관없이 0 —
 * 종아리 · 발 칸만 초급부터(지금 자료로는 pogo 하나).
 */
export function jumpOk(move: KitMove, kind: KitKind, level: KitLevel): boolean {
  if (!move.jump) return true;
  if (level <= 3) return false;
  return kind !== "strength" || move.part === "calf";
}

/** 자동 루틴에 들어가도 되나: 꼭 필요한 것(계단 · 의자 · 문틀 · 걸 곳) 없음 · 맨몸이나 밴드 · ★ 문 · 뜀 문. */
export function autoOk(move: KitMove, kind: KitKind, level: KitLevel): boolean {
  if (move.need) return false;
  if (move.gear !== "none" && move.gear !== "band") return false;
  if (move.stars > maxStars(level)) return false;
  return jumpOk(move, kind, level);
}

/** 준비 · 마무리 동작인가: 서서 · 맨몸 · 꼭 필요한 것 없음(대답과 상관없음). */
export const easyOk = (move: KitMove) => move.stance === "stand" && move.gear === "none" && !move.need;

/** 자동 근력 후보: 근력 묶음 · 오늘 조합 안 · 자동 문. */
export const strengthOk = (move: KitMove, setup: KitSetup, level: KitLevel) => move.group === "strength" && inSetup(move, setup) && autoOk(move, "strength", level);

/** 조합 × 부위 수 세기(§64-3 가 표): 수준 문 없이(★5 까지) 자동 근력 후보를 부위별로. */
export function countByPart(moves: readonly KitMove[], setup: KitSetup): Record<string, number> {
  const out: Record<string, number> = {};
  for (const move of moves) {
    if (move.group !== "strength" || !inSetup(move, setup) || move.need || (move.gear !== "none" && move.gear !== "band")) continue;
    out[move.part] = (out[move.part] ?? 0) + 1;
  }
  return out;
}

/** id 순으로(앱 · 사이트에서 동작 목록 순서가 달라도 같은 결과). */
export const byId = (a: KitMove, b: KitMove) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export const indexMoves = (moves: readonly KitMove[]) => new Map(moves.map((move) => [move.id, move]));
