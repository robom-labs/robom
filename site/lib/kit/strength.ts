// 근력 짜기(§64-3 나): buildStrength(분, 자리 · 도구, 초점, 수준, 최근 기록).
// 오늘 조합 안 동작만 · 칸(부위 · 꼴) · 최근 2번 빼기 · 꼴 번갈아 · 밴드 1/3 이상 · 수준 문 · 목표 분 ±20%.
import { fitItems, growLow, growToFloor, itemOf, lowLine, lowMaxSets, LOW_MAX_REST, shownMinutes, totalSeconds, type ExtraItem } from "./dose";
import { byId as sortById, indexMoves, setsFor, strengthOk } from "./filter";
import { drawOne, freshStep, picksOf, placesOf, prefer, previousAt, type SlotPlace } from "./pick";
import { kitSeed, seededRandom } from "./rng";
import type { KitRoutines, StrengthSlot, StrengthTemplate } from "./templates";
import type { KitItem, KitLevel, KitMove, KitPart, KitPattern, KitRecent, KitSetup } from "./types";

/** 초점 이름(온몸 · 부위 5 · 무릎 지킴 · 발목 · 밴드). 어떤 초점에 어떤 틀이 있는지는 routines.json 이 정해요(프로그램 날 같은 다른 이름도 받음). */
export type KitFocus = "full" | "leg" | "hip" | "core" | "upper" | "foot" | "knee" | "ankle" | "band";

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

/** 밴드 칸을 먼저 채울 부위 순서(엉덩이 · 상체 먼저). */
const BAND_ORDER: Record<KitPart, number> = { hip: 0, upper: 1, leg: 2, core: 3, foot: 9 };
/** 밴드 몫을 따지지 않는 초점(종아리 · 발목). */
const NO_BAND_SHARE: readonly string[] = ["foot", "ankle"];

export type StrengthInput = {
  moves: readonly KitMove[];
  /** 틀 묶음(routines.json 판 2에서 부르는 쪽이 만들어 넘김) */
  routines: KitRoutines;
  date: string;
  minutes: number;
  setup: KitSetup;
  /** 초점(KitFocus 또는 자료의 다른 초점 이름) */
  focus: string;
  /** 틀 id(있으면 초점 · 분 대신 그 틀 — 저장해 둔 블록) */
  template?: string;
  level: KitLevel;
  /** 최근 근력 목록(새것 먼저, 앞 2개만 봄) */
  recent?: KitRecent;
  reroll?: number;
  salt?: string;
};

/** minutes = 화면에 보일 분 = 잰 분(shownMinutes · 틀이 없으면 0) · target = 바란 분(가장 짧아도 3분). */
export type StrengthRoutine = { focus: string; template: string | null; minutes: number; target: number; items: KitItem[]; seconds: number };

/**
 * 초점 · 분 → 근력 틀(그 초점의 틀 중 그 분 이하에서 가장 긴 것, 없으면 가장 짧은 것 · 초점 틀이 없으면 routines.pick.strength.fallback 초점).
 * band 틀(밴드 15분)은 밴드가 없으면 null.
 */
export function strengthTableFor(routines: KitRoutines, focus: string, minutes: number, setup: KitSetup): StrengthTemplate | null {
  let tables = routines.strength.filter((table) => table.focus === focus);
  if (!tables.length) tables = routines.strength.filter((table) => table.focus === routines.pick.strength.fallback);
  if (!tables.length) return null;
  const under = tables.filter((table) => table.minutes <= minutes);
  const pool = under.length ? under : tables;
  const best = pool.reduce((a, b) => (under.length ? (b.minutes > a.minutes ? b : a) : b.minutes < a.minutes ? b : a));
  if (best.band && !setup.band) return null;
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
function bandSlots(table: StrengthTemplate, pools: KitMove[][], setup: KitSetup): Set<number> {
  const out = new Set<number>();
  const slots = table.slots;
  if (!setup.band || NO_BAND_SHARE.includes(table.focus)) return out;
  const need = table.band ? slots.length : Math.ceil(slots.length / 3);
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

function drawStrength(input: StrengthInput, table: StrengthTemplate, byId: Map<string, KitMove>, recent: KitRecent, reroll: number): KitItem[] {
  const { setup, level } = input;
  const rand = seededRandom(kitSeed(input.date, `strength-${table.focus}-${table.minutes}`, input.salt, reroll));
  const coin = rand() < 0.5 ? 0 : 1;
  const all = input.moves.filter((move) => strengthOk(move, setup, level)).sort(sortById);
  const pools = table.slots.map((slot) => all.filter((move) => move.part === slot.part));
  const bands = bandSlots(table, pools, setup);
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
    items.push(strengthItem(slot, move, level));
  });
  const target = input.minutes * 60;
  const low = level <= 3;
  // 초급부터(지금 규칙): 세트 초급 3 · 중급부터 4까지 → 쉬기 90초까지.
  // 첫걸음 ~ 입문: 넘칠 때만 줄이고, 모자라면 같은 칸 다음 후보(★ 낮은 것) → 쉬기 60초 → 세트(첫걸음 1 · 입문 2).
  const limits = low ? { maxSets: lowMaxSets(level), maxRest: LOW_MAX_REST } : { maxSets: level === 4 ? 3 : 4, maxRest: 90 };
  const fitted = fitItems(items, target, byId, { maxSets: low ? 0 : limits.maxSets, minSets: 1, minItems: Math.min(3, items.length), maxRest: low ? 0 : limits.maxRest, keepHead: 1 });
  if (!low && totalSeconds(fitted, byId) >= lowLine(target)) return fitted;
  // 다음 후보도 오늘 칸 후보(조합 · 수준 · 정한 꼴) 안에서만 골라요(초급부터는 세트 · 쉬기를 다 쓰고도 모자랄 때만 여기로).
  // 더할 동작: 밴드 조합이면 밴드 먼저(밴드 1/3 지킴) → 최근 2번에 없던 것 → ★ 낮은 것 → id.
  const recentIds = recent.slice(0, 2).map((list) => new Set(list.map((pick) => pick.move)));
  const stale = (move: KitMove) => recentIds.filter((ids) => ids.has(move.id)).length;
  const share = setup.band && !NO_BAND_SHARE.includes(table.focus);
  const wantBand = (move: KitMove) => (share && move.gear === "band" ? 1 : 0);
  const extras: ExtraItem[] = [];
  table.slots.forEach((slot, i) => {
    const fixed = (move: KitMove) => !slot.patterns || (!!move.pattern && slot.patterns.includes(move.pattern));
    const next = pools[i].filter((move) => fixed(move) && !taken.has(move.id)).sort((x, y) => wantBand(y) - wantBand(x) || stale(x) - stale(y) || x.stars - y.stars || sortById(x, y))[0];
    if (next) {
      extras.push({ slot: slot.slot, item: strengthItem(slot, next, level) });
      taken.add(next.id);
    }
  });
  // 블록은 가장 짧아도 3분(⑱-1): 그래도 3분 아래면 같은 순서(다음 후보 → 쉬기 60초까지)로 3분까지.
  return growToFloor(growLow(fitted, target, byId, { ...limits, extras }), target, byId, { ...limits, extras });
}

/** 근력 한 줄: 칸에 세트 · 쉬기가 있으면 그 값, 없으면 수준 규칙(setsFor) · 동작 기준. */
function strengthItem(slot: StrengthSlot, move: KitMove, level: KitLevel): KitItem {
  const sets = slot.sets != null ? (level <= 3 ? Math.min(slot.sets, 1) : slot.sets) : setsFor(level, move.dose.sets);
  return { ...itemOf(slot.slot, move, move.dose.value, sets), ...(slot.restSec ? { restSec: slot.restSec } : {}) };
}

/** 근력 목록. 틀이 없으면(밴드 15분인데 밴드가 없음) 빈 목록. 가장 짧아도 3분. */
export function buildStrength(input: StrengthInput): StrengthRoutine {
  const minutes = Math.max(3, input.minutes);
  const saved = input.template ? input.routines.strength.find((table) => table.id === input.template) : undefined;
  const table = saved ? (saved.band && !input.setup.band ? null : saved) : strengthTableFor(input.routines, input.focus, minutes, input.setup);
  const focus = saved?.focus ?? input.focus;
  if (!table) return { focus, template: null, minutes: 0, target: minutes, items: [], seconds: 0 };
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
  const seconds = totalSeconds(items, byId);
  return { focus, template: table.id, minutes: shownMinutes(seconds), target: minutes, items, seconds };
}
