// 근력 짜기(§64-3 나): buildStrength(분, 자리 · 도구, 초점, 수준, 최근 기록).
// 오늘 조합 안 동작만 · 칸(부위 · 꼴) · 최근 2번 빼기 · 꼴 번갈아 · 밴드 1/3 이상 · 수준 문 · 목표 분 ±20%.
import { fitItems, itemOf, totalSeconds } from "./dose";
import { byId as sortById, indexMoves, setsFor, strengthOk } from "./filter";
import { drawOne, freshStep, picksOf, placesOf, prefer, previousAt, type SlotPlace } from "./pick";
import { kitSeed, seededRandom } from "./rng";
import type { KitItem, KitLevel, KitMove, KitPart, KitPattern, KitRecent, KitSetup } from "./types";

/** 초점 8(온몸 · 부위 5 · 무릎 지킴 · 발목) + 밴드 15분(밴드일 때만). */
export type KitFocus = "full" | "leg" | "hip" | "core" | "upper" | "foot" | "knee" | "ankle" | "band";
export const KIT_FOCUSES: readonly Exclude<KitFocus, "band">[] = ["full", "leg", "hip", "core", "upper", "foot", "knee", "ankle"];

/** 칸: 부위 · (있으면) 꼴 · 번갈아 쓸 꼴 두 무리(flip 이면 거꾸로 시작). */
export type StrengthSlot = { slot: string; part: KitPart; patterns?: readonly KitPattern[]; alt?: boolean; flip?: boolean; band?: true };
type Table = { minutes: number; slots: readonly StrengthSlot[] };

/**
 * 부위마다 돌려 쓰는 꼴 무리(차례대로 돌아요): 다리(앉기 · 런지 → 접기 → 모으기) · 엉덩이(옆 ↔ 뒤) ·
 * 코어(앞 버티기 → 옆 버티기 · 돌리기 → 뒤로 밀기) · 상체(밀기 ↔ 당기기) · 종아리 · 발(뒤꿈치 ↔ 발끝 · 발 · 균형).
 * 오늘 조합 · 수준에 동작이 없는 무리는 건너뛰어요 → 서서만이면 다리 · 코어도 두 무리 번갈아(모으기 · 뒤로 밀기는 바닥 동작뿐).
 */
export const ALTERNATE: Readonly<Record<KitPart, readonly (readonly KitPattern[])[]>> = {
  leg: [["squat", "lunge"], ["hinge"], ["adduct"]],
  hip: [["abduct"], ["extend", "hinge", "knee-drive"]],
  core: [["front-hold"], ["side-hold", "rotate"], ["extend"]],
  upper: [["push"], ["pull"]],
  foot: [["heel-raise"], ["toe-raise", "foot", "balance"]],
};

const a = (slot: string, part: KitPart, flip = false): StrengthSlot => ({ slot, part, alt: true, ...(flip ? { flip } : {}) });
const p = (slot: string, part: KitPart, ...patterns: KitPattern[]): StrengthSlot => ({ slot, part, patterns });
const four = (part: KitPart): Table => ({ minutes: 10, slots: [a(`${part}-1`, part), a(`${part}-2`, part, true), { slot: `${part}-3`, part }, { slot: `${part}-4`, part }] });

/** 초점 × 분 → 칸(§64-3 나 표). */
export const STRENGTH_TABLES: Readonly<Record<KitFocus, readonly Table[]>> = {
  full: [
    { minutes: 10, slots: [a("leg", "leg"), a("hip", "hip"), a("core", "core"), a("calf", "foot")] },
    { minutes: 15, slots: [a("leg", "leg"), a("hip", "hip"), a("core", "core"), a("calf", "foot"), a("upper", "upper")] },
    {
      minutes: 20,
      slots: [a("leg", "leg"), p("hip-side", "hip", "abduct"), p("hip-back", "hip", "extend", "hinge", "knee-drive"), p("core-front", "core", "front-hold"), p("core-side", "core", "side-hold", "rotate"), p("calf", "foot", "heel-raise"), a("upper", "upper")],
    },
    {
      minutes: 30,
      slots: [a("leg", "leg"), a("leg-2", "leg", true), a("hip", "hip"), a("hip-2", "hip", true), a("core", "core"), a("core-2", "core", true), p("calf", "foot", "heel-raise"), p("foot", "foot", "foot", "toe-raise", "balance"), a("upper", "upper")],
    },
  ],
  leg: [four("leg")],
  hip: [four("hip")],
  core: [four("core")],
  upper: [four("upper")],
  foot: [four("foot")],
  knee: [{ minutes: 12, slots: [p("leg-squat", "leg", "squat"), p("hip-side", "hip", "abduct"), p("hip-back", "hip", "extend", "hinge"), p("balance", "foot", "balance"), p("leg-lunge", "leg", "lunge")] }],
  ankle: [{ minutes: 8, slots: [p("balance", "foot", "balance"), p("toe", "foot", "toe-raise"), p("heel", "foot", "heel-raise"), p("foot", "foot", "foot")] }],
  // 밴드 15분(옛 "장비 있는 날 15분"): 칸 전부 밴드 먼저.
  band: [{ minutes: 15, slots: [a("hip", "hip"), a("hip-2", "hip", true), a("leg", "leg"), p("hip-3", "hip", "extend"), a("upper", "upper"), a("upper-2", "upper", true)] }],
};

/** 옛 근력 루틴 id → 초점 · 분(저장해 둔 블록을 열 때). 밴드 15분은 밴드일 때만. */
export const STRENGTH_ROUTINES: Readonly<Record<string, { focus: KitFocus; minutes: number }>> = {
  "strength-beginner-10": { focus: "full", minutes: 10 },
  "strength-core-10": { focus: "core", minutes: 10 },
  "strength-glute-12": { focus: "hip", minutes: 12 },
  "strength-calf-8": { focus: "foot", minutes: 8 },
  "strength-ankle-8": { focus: "ankle", minutes: 8 },
  "strength-knee-12": { focus: "knee", minutes: 12 },
  "strength-full-20": { focus: "full", minutes: 20 },
  "strength-gear-15": { focus: "band", minutes: 15 },
};

/** 밴드 칸을 먼저 채울 부위 순서(엉덩이 · 상체 먼저). */
const BAND_ORDER: Record<KitPart, number> = { hip: 0, upper: 1, leg: 2, core: 3, foot: 9 };
/** 밴드 몫을 따지지 않는 초점(종아리 · 발목). */
const NO_BAND_SHARE: readonly KitFocus[] = ["foot", "ankle"];

export type StrengthInput = {
  moves: readonly KitMove[];
  date: string;
  minutes: number;
  setup: KitSetup;
  focus: KitFocus;
  level: KitLevel;
  /** 최근 근력 목록(새것 먼저, 앞 2개만 봄) */
  recent?: KitRecent;
  reroll?: number;
  salt?: string;
};

export type StrengthRoutine = { focus: KitFocus; minutes: number; items: KitItem[]; seconds: number };

/** 초점 · 분 → 칸 표(그 분 이하에서 가장 긴 표, 없으면 가장 짧은 표). 밴드 15분은 밴드가 없으면 null. */
export function strengthTableFor(focus: KitFocus, minutes: number, setup: KitSetup): Table | null {
  if (focus === "band" && !setup.band) return null;
  const tables = STRENGTH_TABLES[focus] ?? STRENGTH_TABLES.full;
  let best = tables[0];
  for (const table of tables) if (table.minutes <= minutes && table.minutes >= best.minutes) best = table;
  return best;
}

/** 이 꼴이 부위의 몇 번째 무리인지(없으면 -1). */
export const groupOf = (part: KitPart, pattern: KitPattern | null | undefined) => (pattern ? ALTERNATE[part].findIndex((group) => group.includes(pattern)) : -1);

/**
 * 이번 칸이 쓸 무리: 직전에 이 칸이 쓴 무리의 다음(동작이 있는 무리만 돌아요 · 끝이면 처음으로).
 * 처음이면 씨앗 동전(0 · 1)번째 무리, flip 칸은 그 다음 — 무리가 둘이면 예전 "번갈아"와 같아요.
 */
export function nextGroup(available: readonly number[], last: number, coin: number, flip: boolean): number {
  if (!available.length) return -1;
  if (last < 0) return available[(coin + (flip ? 1 : 0)) % available.length];
  return available.find((group) => group > last) ?? available[0];
}

/** 칸마다 밴드로 채울 칸 고르기: 칸 수의 1/3(올림), 엉덩이 · 상체 먼저, 밴드 후보가 있는 칸만. */
function bandSlots(slots: readonly StrengthSlot[], focus: KitFocus, pools: KitMove[][], setup: KitSetup): Set<number> {
  const out = new Set<number>();
  if (!setup.band || NO_BAND_SHARE.includes(focus)) return out;
  const need = focus === "band" ? slots.length : Math.ceil(slots.length / 3);
  const order = slots.map((slot, i) => ({ i, r: BAND_ORDER[slot.part] })).filter(({ i }) => pools[i].some((move) => move.gear === "band"));
  order.sort((x, y) => x.r - y.r || x.i - y.i);
  for (const { i } of order.slice(0, need)) out.add(i);
  return out;
}

/**
 * 칸 후보 고르기. 밴드 칸은 밴드 후보가 3단계(직전 같은 칸과 다름) 안에서 남으면 그쪽, 아니면 칸 후보 전부.
 * wish(정한 꼴 · 번갈아 꼴)에 맞는 동작이 남는 가장 엄한 단계를 먼저 — 꼴 무리에 동작이 하나뿐이어도 번갈아 지켜요.
 */
function poolFor(pool: KitMove[], recent: KitRecent, place: SlotPlace, taken: Set<string>, band: boolean, wish: (move: KitMove) => boolean): KitMove[] {
  if (band) {
    const banded = freshStep(pool.filter((move) => move.gear === "band"), recent, place, taken, wish);
    if (banded.pool.length && banded.step <= 3) return banded.pool;
  }
  return freshStep(pool, recent, place, taken, wish).pool;
}

function drawStrength(input: StrengthInput, table: Table, byId: Map<string, KitMove>, recent: KitRecent, reroll: number): KitItem[] {
  const { setup, level, focus } = input;
  const rand = seededRandom(kitSeed(input.date, `strength-${focus}-${table.minutes}`, input.salt, reroll));
  const coin = rand() < 0.5 ? 0 : 1;
  const all = input.moves.filter((move) => strengthOk(move, setup, level)).sort(sortById);
  const pools = table.slots.map((slot) => all.filter((move) => move.part === slot.part));
  const bands = bandSlots(table.slots, focus, pools, setup);
  const places = placesOf(table.slots.map((slot) => slot.slot));
  const taken = new Set<string>();
  const used = new Set<string>();
  const usedGroup = new Set<string>();
  const items: KitItem[] = [];
  table.slots.forEach((slot, i) => {
    const before = byId.get(previousAt(recent[0], places[i]) ?? "");
    // 꼴 돌려 쓰기: 직전에 이 칸이 쓴 무리의 다음 무리(오늘 후보에 동작이 있는 무리만).
    const groups = ALTERNATE[slot.part];
    const available = groups.map((_, g) => g).filter((g) => pools[i].some((move) => groupOf(slot.part, move.pattern) === g));
    const phase = nextGroup(available, before ? groupOf(slot.part, before.pattern) : -1, coin, !!slot.flip);
    const fixed = (move: KitMove) => !slot.patterns || (!!move.pattern && slot.patterns.includes(move.pattern));
    const turn = (move: KitMove) => !slot.alt || phase < 0 || groupOf(slot.part, move.pattern) === phase;
    // 바닥 OK 면 코어는 바닥 먼저: 바닥 코어가 이 꼴에 하나뿐이어도(옆 버티기 = 사이드 플랭크) 최근 2번 빼기보다 바닥을 앞에 둬요(직전과 다름은 지킴).
    const want = (move: KitMove) => fixed(move) && turn(move);
    const floorWant = (move: KitMove) => want(move) && move.stance === "floor";
    const floorFirst = setup.floor && slot.part === "core" && pools[i].some((move) => floorWant(move) && !taken.has(move.id));
    const fresh = poolFor(pools[i], recent, places[i], taken, bands.has(i), floorFirst ? floorWant : want);
    const wishes: ((move: KitMove) => boolean)[] = [fixed, turn];
    // 칸이 여럿인 부위는 이 목록에서 아직 안 쓴 무리를 먼저(다리 3칸이면 앉기 · 접기 · 모으기가 다 나올 수 있게).
    wishes.push((move) => !usedGroup.has(`${slot.part}:${groupOf(slot.part, move.pattern)}`));
    wishes.push((move) => !move.pattern || !used.has(`${slot.part}:${move.pattern}`));
    if (setup.floor && slot.part === "core") wishes.push((move) => move.stance === "floor");
    if (setup.floor && slot.part === "hip") {
      const stance = before ? (before.stance === "floor" ? "stand" : "floor") : coin ? "floor" : "stand";
      wishes.push((move) => move.stance === stance);
    }
    const move = drawOne(prefer(fresh, wishes), rand);
    if (!move) return;
    taken.add(move.id);
    if (move.pattern) used.add(`${slot.part}:${move.pattern}`);
    const group = groupOf(slot.part, move.pattern);
    if (group >= 0) usedGroup.add(`${slot.part}:${group}`);
    items.push(itemOf(slot.slot, move, move.dose.value, setsFor(level, move.dose.sets)));
  });
  const maxSets = level <= 3 ? 0 : level === 4 ? 3 : 4;
  return fitItems(items, input.minutes * 60, byId, { maxSets, minSets: 1, minItems: Math.min(3, items.length), maxRest: 90, keepHead: 1 });
}

/** 근력 목록. 표가 없으면(밴드 15분인데 밴드가 없음) 빈 목록. */
export function buildStrength(input: StrengthInput): StrengthRoutine {
  const minutes = Math.max(5, input.minutes);
  const table = strengthTableFor(input.focus, minutes, input.setup);
  if (!table) return { focus: input.focus, minutes, items: [], seconds: 0 };
  const byId = indexMoves(input.moves);
  const base = input.recent ?? [];
  const run = { ...input, minutes };
  // [↻]: 준비 · 마무리와 같은 방법(앞서 뽑은 목록을 최근으로).
  const shown: KitRecent[number][] = [];
  let items = drawStrength(run, table, byId, base, 0);
  for (let r = 1; r <= Math.max(0, Math.floor(input.reroll ?? 0)); r += 1) {
    shown.unshift(picksOf(items));
    items = drawStrength(run, table, byId, [...shown, ...base], r);
  }
  return { focus: input.focus, minutes, items, seconds: totalSeconds(items, byId) };
}
