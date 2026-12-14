// 돌려 뽑기 한 칸(§64-2 라 · 64-3 나): 최근 2번에 쓴 동작을 빼고 뽑아요. 후보가 모자라면 한 단계씩 풀어요.
//   1) 최근 2번에 없던 동작 → 2) 직전 1번에 없던 동작 → 3) 직전 같은 칸(같은 차례)과 다른 동작 → 4) 이번 목록에 없는 동작.
// "없던"은 근력이면 목록 전체, 준비 · 마무리는 같은 칸에서만 봐요(bySlot) — 칸끼리 후보를 나눠 쓰는 마무리가 한 박자로 굳지 않게.
// 후보가 2개 이상이면 3)까지는 늘 남아서 "칸마다 직전과 같은 동작 0" 이 지켜져요.
import { pickIndex } from "./rng";
import type { KitItem, KitMove, KitPick, KitRecent } from "./types";

export type SlotPlace = { slot: string; nth: number };

/** 칸 이름 · 그 칸이 이 목록에서 몇 번째인지(H · H 처럼 같은 칸이 둘이면 0 · 1). */
export function placesOf(slots: readonly string[]): SlotPlace[] {
  const seen = new Map<string, number>();
  return slots.map((slot) => {
    const nth = seen.get(slot) ?? 0;
    seen.set(slot, nth + 1);
    return { slot, nth };
  });
}

/** 지난 목록에서 같은 칸 · 같은 차례에 쓴 동작. */
export function previousAt(list: readonly KitPick[] | undefined, place: SlotPlace): string | undefined {
  if (!list) return undefined;
  let nth = 0;
  for (const pick of list) {
    if (pick.slot !== place.slot) continue;
    if (nth === place.nth) return pick.move;
    nth += 1;
  }
  return undefined;
}

/** 최근 기록에 맞춰 남길 후보(1 → 4단계 중 처음으로 비지 않는 단계). */
export function freshPool(pool: readonly KitMove[], recent: KitRecent, place: SlotPlace, taken: ReadonlySet<string>, bySlot = false): KitMove[] {
  return freshStep(pool, recent, place, taken, undefined, bySlot).pool;
}

/** freshPool 과 같고, 몇 단계(1~4)에서 남았는지도 알려 줌. wish 가 있으면 3단계 안에서 wish 에 맞는 동작이 남는 가장 엄한 단계를 먼저. */
export function freshStep(
  pool: readonly KitMove[],
  recent: KitRecent,
  place: SlotPlace,
  taken: ReadonlySet<string>,
  wish?: (move: KitMove) => boolean,
  bySlot = false,
): { pool: KitMove[]; step: number } {
  const free = pool.filter((move) => !taken.has(move.id));
  const used = (list: readonly KitPick[] | undefined) => (list ?? []).filter((pick) => !bySlot || pick.slot === place.slot).map((pick) => pick.move);
  const last = new Set(used(recent[0]));
  const two = new Set([...last, ...used(recent[1])]);
  const before = previousAt(recent[0], place);
  const steps = [(move: KitMove) => !two.has(move.id), (move: KitMove) => !last.has(move.id), (move: KitMove) => move.id !== before].map((step) => free.filter(step));
  if (wish)
    for (let i = 0; i < steps.length; i += 1) if (steps[i].some(wish)) return { pool: steps[i], step: i + 1 };
  // 씨앗이 섞을 수 있게 2개 이상 남는 가장 엄한 단계 → 없으면 처음으로 비지 않는 단계.
  for (let i = 0; i < steps.length; i += 1) if (steps[i].length >= 2) return { pool: steps[i], step: i + 1 };
  for (let i = 0; i < steps.length; i += 1) if (steps[i].length) return { pool: steps[i], step: i + 1 };
  return { pool: free, step: 4 };
}

/** 바라는 것(앞이 먼저)을 차례로 걸러 보되, 비게 되는 거르기는 건너뜀. */
export function prefer(pool: KitMove[], wishes: readonly ((move: KitMove) => boolean)[]): KitMove[] {
  let out = pool;
  for (const wish of wishes) {
    const left = out.filter(wish);
    if (left.length) out = left;
  }
  return out;
}

/** 남은 후보에서 하나(씨앗 수). 후보가 없으면 undefined. */
export const drawOne = (pool: readonly KitMove[], rand: () => number) => (pool.length ? pool[pickIndex(rand, pool.length)] : undefined);

/** 기록에 남길 값(칸 · 동작만) — 부르는 쪽이 기기 안에 최근 2번을 둬요. */
export const picksOf = (items: readonly Pick<KitItem, "slot" | "move">[]): KitPick[] => items.map((item) => ({ slot: item.slot, move: item.move }));
