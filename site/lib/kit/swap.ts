// 바꾸기 — 조합 안에서만(§64-3 라 · 다): [다른 동작으로] 후보 3개까지 · [쉬운 걸로](없으면 횟수 · 초 절반) · 내 루틴 [맞추기].
// 순서는 씨앗 없이 늘 같아요(같은 칸 후보 순서 → 같은 꼴 → 다른 꼴 → 모으기 ↔ 벌리기 → ★ 가까운 것 → id).
import { halfValue } from "./dose";
import { autoOk, byId as sortById, easyOk, inSetup, indexMoves, strengthOk, type KitKind } from "./filter";
import { allCandidates, slotCandidates, type KitRoutines } from "./templates";
import type { KitDose, KitLevel, KitMove, KitSetup } from "./types";

export type SwapContext = {
  moves: readonly KitMove[];
  /** 틀 묶음(준비 · 마무리 칸 후보를 읽음) */
  routines: KitRoutines;
  /** 근력은 오늘 조합, 준비 · 마무리는 무엇을 넣어도 서서 · 맨몸 */
  setup: KitSetup;
  level: KitLevel;
  kind: KitKind;
  /** 이 루틴에 이미 있는 동작(후보에서 뺌) */
  exclude?: readonly string[];
  /** 준비 · 마무리의 칸(있으면 그 칸 후보 먼저) */
  slot?: string;
};

/** 이 종류의 자동 문을 지나는가(근력 = 조합 안 · 준비 · 마무리 = 서서 · 맨몸 후보). */
function kindOk(move: KitMove, ctx: Pick<SwapContext, "routines" | "setup" | "level" | "kind">): boolean {
  if (ctx.kind === "strength") return strengthOk(move, ctx.setup, ctx.level);
  return easyOk(move) && autoOk(move, ctx.kind, ctx.level) && allCandidates(ctx.routines, ctx.kind).includes(move.id);
}

/** 꼴 가까움: 같은 꼴 0 · 다른 꼴 1 · 모으기 ↔ 벌리기는 반대 움직임이라 2(같은 부위 다른 동작 뒤로). */
function patternRank(base: KitMove["pattern"], other: KitMove["pattern"]): number {
  if (base && other === base) return 0;
  const pair = new Set([base, other]);
  return pair.has("adduct") && pair.has("abduct") ? 2 : 1;
}

/** [다른 동작으로]: 같은 부위(같은 꼴 먼저) · 오늘 조합 안 · 내 수준 안 · 이 루틴에 없는 동작 3개까지. */
export function swapCandidates(id: string, ctx: SwapContext, limit = 3): string[] {
  const all = indexMoves(ctx.moves);
  const base = all.get(id);
  if (!base) return [];
  const skip = new Set([id, ...(ctx.exclude ?? [])]);
  const slotList = ctx.kind !== "strength" && ctx.slot ? slotCandidates(ctx.routines, ctx.kind, ctx.slot, ctx.level) : null;
  const inSlot = slotList ? new Set(slotList) : null;
  // 같은 칸 후보는 자료(routines.json)의 후보 순서대로.
  const slotRank = (move: KitMove) => (slotList ? (slotList.includes(move.id) ? slotList.indexOf(move.id) : slotList.length) : 0);
  const pool = ctx.moves.filter((move) => !skip.has(move.id) && kindOk(move, ctx) && (move.part === base.part || !!inSlot?.has(move.id)));
  const rank = (move: KitMove) => [inSlot?.has(move.id) ? 0 : 1, patternRank(base.pattern, move.pattern), Math.abs(move.stars - base.stars)];
  return [...pool]
    .sort((x, y) => {
      const rx = rank(x);
      const ry = rank(y);
      return rx[0] - ry[0] || slotRank(x) - slotRank(y) || rx[1] - ry[1] || rx[2] - ry[2] || sortById(x, y);
    })
    .slice(0, limit)
    .map((move) => move.id);
}

/** [쉬운 걸로] 결과: 쉬운 동작 · 아니면 같은 동작을 절반으로. 늘 무언가를 돌려줘요(죽은 버튼 0). */
export type EasierResult = { kind: "move"; move: string } | { kind: "half"; move: string; unit: KitDose["unit"]; value: number };

/**
 * 쉬운 동작이 조합 안이면 그 동작, 아니면 한 단계 더 쉬운 것, 그래도 없으면 횟수(초) 절반.
 * value = 지금 줄의 값(없으면 동작 기준 값).
 */
export function easierOf(id: string, ctx: Omit<SwapContext, "exclude" | "slot">, value?: number): EasierResult {
  const all = indexMoves(ctx.moves);
  const base = all.get(id);
  const seen = new Set([id]);
  let now = base;
  for (let step = 0; now && step < 6; step += 1) {
    const next = now.easier?.move ? all.get(now.easier.move) : undefined;
    if (!next || seen.has(next.id)) break;
    seen.add(next.id);
    if (kindOk(next, ctx)) return { kind: "move", move: next.id };
    now = next;
  }
  const unit = base?.dose.unit ?? "reps";
  return { kind: "half", move: id, unit, value: halfValue(unit, value ?? base?.dose.value ?? 2) };
}

/** 내 루틴 한 줄(data/moves/routines.ts 의 RoutineItem 꼴). */
export type PlainItem = { move: string; reps?: number; sec?: number; m?: number; sets: number; restSec?: number };

const FAMILY: Record<KitMove["group"], "warm" | "cool" | "strength"> = { warmup: "warm", drill: "warm", stretch: "cool", foam: "cool", strength: "strength" };

/** 내 루틴에서 오늘 조합 밖 동작(작은 점을 찍을 것). 모르는 id 도 밖으로 셈. */
export function outsideSetup(items: readonly PlainItem[], moves: readonly KitMove[], setup: KitSetup): string[] {
  const all = indexMoves(moves);
  return items.filter((item) => {
    const move = all.get(item.move);
    return !move || !inSetup(move, setup);
  }).map((item) => item.move);
}

/**
 * [맞추기]: 내 루틴의 조합 밖 동작만 같은 부위 · 같은 묶음(근력 · 준비 · 마무리)의 조합 안 동작으로 바꿔요.
 * 단위가 같으면 값 · 세트를 그대로, 다르면 새 동작 기준 값 · 세트는 그대로. 바꿀 것이 없으면 그 줄은 그대로(changed 에 안 들어감).
 * 내 루틴은 저절로 바꾸지 않아요 — 사람이 [맞추기]를 누를 때만 불러요.
 */
export function fitToSetup(items: readonly PlainItem[], moves: readonly KitMove[], setup: KitSetup, level: KitLevel): { items: PlainItem[]; changed: { from: string; to: string }[] } {
  const all = indexMoves(moves);
  const used = new Set(items.map((item) => item.move));
  const changed: { from: string; to: string }[] = [];
  const out = items.map((item) => {
    const base = all.get(item.move);
    if (!base || inSetup(base, setup)) return item;
    const family = FAMILY[base.group];
    const ok = (move: KitMove) =>
      !used.has(move.id) && FAMILY[move.group] === family && inSetup(move, setup) && autoOk(move, family === "strength" ? "strength" : family === "warm" ? "warmup" : "cooldown", level);
    const pool = moves.filter((move) => move.part === base.part && ok(move));
    pool.sort((x, y) => Number(x.pattern !== base.pattern) - Number(y.pattern !== base.pattern) || Math.abs(x.stars - base.stars) - Math.abs(y.stars - base.stars) || sortById(x, y));
    let pick = pool[0];
    if (!pick) {
      // 같은 부위가 없으면 쉬운 동작 고리에서 조합 안인 것.
      for (let now: KitMove | undefined = base, step = 0; now && step < 6 && !pick; step += 1) {
        const next: KitMove | undefined = now.easier?.move ? all.get(now.easier.move) : undefined;
        if (next && ok(next)) pick = next;
        now = next;
      }
    }
    if (!pick) return item;
    used.add(pick.id);
    changed.push({ from: item.move, to: pick.id });
    const sameUnit = pick.dose.unit === base.dose.unit && item[pick.dose.unit] != null;
    const value = sameUnit ? item[pick.dose.unit]! : pick.dose.value;
    return { move: pick.id, [pick.dose.unit]: value, sets: item.sets, ...(item.restSec != null ? { restSec: item.restSec } : {}) } as PlainItem;
  });
  return { items: out, changed };
}
