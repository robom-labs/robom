// 준비 운동 · 마무리 운동 짜기(§64-2): 늘 서서 · 맨몸 · 꼭 필요한 것 없음(자리 · 도구 대답과 상관없음).
// 틀(칸 순서) + 칸마다 후보에서 돌려 뽑기 · 날짜 씨앗 · [↻] 다시 뽑기 · 목표 분 ±20%.
import { fitItems, growLow, growToFloor, itemOf, lowLine, lowMaxSets, LOW_MAX_REST, shownMinutes, totalSeconds, type ExtraItem } from "./dose";
import { autoOk, easyOk, indexMoves } from "./filter";
import { drawOne, freshPool, picksOf, placesOf, previousAt } from "./pick";
import { kitSeed, seededRandom } from "./rng";
import { easyTemplateById, slotCandidates, type EasySlot, type EasyTemplate, type KitRoutines } from "./templates";
import type { KitItem, KitLevel, KitMove, KitNext, KitRecent } from "./types";

export type EasyInput = {
  moves: readonly KitMove[];
  /** 틀 묶음(routines.json 판 2에서 부르는 쪽이 만들어 넘김) */
  routines: KitRoutines;
  /** 그날("YYYY-MM-DD") — 같은 날 · 같은 블록은 다시 열어도 같은 목록 */
  date: string;
  /** 블록 분(fitToTime 이 준 분) */
  minutes: number;
  level: KitLevel;
  /** 어떤 블록 앞(준비) · 뒤(마무리)인지: 근력뿐이면 제자리 틀 · 걷기면 3분 틀 */
  next?: KitNext;
  /** 달린 훈련: interval · hill 뒤 = 종아리 · 엉덩이 칸 먼저 · long 뒤 = 장거리 뒤 틀 · race = 대회 날 틀 */
  run?: string;
  /** 블록에 담긴 틀 id(있으면 그 틀) */
  template?: string;
  /** 같은 종류의 최근 목록(새것 먼저, 앞 2개만 봄) */
  recent?: KitRecent;
  /** [↻] 누른 수 */
  reroll?: number;
  /** 블록 id 등 — 같은 날 다른 블록이면 다른 목록 */
  salt?: string;
  /** 오늘 화면 날씨 기온(℃, 기기 안 값) — 5℃ 아래면 추운 날 틀을 흐리게 제안 */
  tempC?: number | null;
};

export type EasyRoutine = {
  template: string;
  kind: "warmup" | "cooldown";
  items: KitItem[];
  seconds: number;
  /** 화면에 보일 분 = 잰 분(shownMinutes · 짧은 날도 그대로 "7분") */
  minutes: number;
  /** 블록이 바란 분(가장 짧아도 3분) */
  target: number;
  /** 흐리게 보여 줄 다른 틀(추운 날) */
  suggest: string | null;
};

const FILL_MOVES = new Set(["brisk-walk", "easy-jog", "step-jack", "slow-walk"]);
/** 걷기 날의 P 칸: 걷기 · 팔 벌려 딛기만(조깅 · 뜀 없음). */
const WALK_FILL = new Set(["brisk-walk", "step-jack"]);

/**
 * 그 분 이하에서 가장 긴 틀. 그 틀에 걷기 칸(P · W)이 없고 분이 더 길면 한 칸 위 틀을 써서
 * 마지막 칸을 빼거나 걷기 분을 줄여 맞춰요(사이 분 4 · 6 · 7분 …). 자료에 없는 id 는 건너뜀.
 */
function ladderPick(routines: KitRoutines, kind: EasyTemplate["kind"], ids: readonly string[], minutes: number): EasyTemplate {
  const list = ids.map((id) => easyTemplateById(routines, id)).filter((item): item is EasyTemplate => item?.kind === kind);
  if (!list.length) {
    const any = routines.easy.find((item) => item.kind === kind);
    if (!any) throw new Error(`lib/kit: ${kind} 틀이 없어요(routines 를 넘겨 주세요)`);
    return any;
  }
  let at = 0;
  list.forEach((item, i) => {
    if (item.minutes <= minutes) at = i;
  });
  const best = list[at];
  if (minutes > best.minutes && !best.slots.some((slot) => slot.fill) && at + 1 < list.length) return list[at + 1];
  return best;
}

type TemplateQuery = Pick<EasyInput, "routines" | "minutes" | "next" | "run" | "template">;
const byKind = (routines: KitRoutines, id: string | undefined, kind: EasyTemplate["kind"]) => {
  const found = id ? easyTemplateById(routines, id) : undefined;
  return found?.kind === kind ? found : undefined;
};

/** 준비 틀 고르기(규칙 = routines.pick.warmup): 블록 틀 id → 근력뿐 = 제자리 → 걷기 = 걷기 사다리 → 대회 날 → 그 분 이하에서 가장 긴 틀. */
export function warmupTemplateFor(input: TemplateQuery): EasyTemplate {
  const { routines } = input;
  const rule = routines.pick.warmup;
  const saved = byKind(routines, input.template, "warmup");
  if (saved) return saved;
  if (input.next === "strength") return byKind(routines, rule.strength, "warmup") ?? ladderPick(routines, "warmup", rule.ladder, input.minutes);
  if (input.next === "walk") return ladderPick(routines, "warmup", rule.walk, input.minutes);
  if (input.run === "race") return byKind(routines, rule.race, "warmup") ?? ladderPick(routines, "warmup", rule.ladder, input.minutes);
  return ladderPick(routines, "warmup", rule.ladder, input.minutes);
}

/** 마무리 틀 고르기(규칙 = routines.pick.cooldown): 블록 틀 id → 긴 달리기 = 장거리 뒤 → 그 분 이하에서 가장 긴 틀. */
export function cooldownTemplateFor(input: TemplateQuery): EasyTemplate {
  const { routines } = input;
  const rule = routines.pick.cooldown;
  const saved = byKind(routines, input.template, "cooldown");
  if (saved) return saved;
  if (input.run === "long") return byKind(routines, rule.long, "cooldown") ?? ladderPick(routines, "cooldown", rule.ladder, input.minutes);
  return ladderPick(routines, "cooldown", rule.ladder, input.minutes);
}

/** 인터벌 · 언덕 뒤: 걷기 다음에 종아리 · 발 · 엉덩이 칸(C · K · G)을 먼저. */
function weighted(template: EasyTemplate, run: string | undefined): EasyTemplate["slots"] {
  if (template.kind !== "cooldown" || (run !== "interval" && run !== "hill")) return template.slots;
  const rank = (slot: string, i: number) => (i === 0 ? 0 : i === template.slots.length - 1 && slot === "W" ? 3 : "CKG".includes(slot) ? 1 : 2);
  return template.slots
    .map((slot, i) => ({ slot, i, r: rank(slot.slot, i) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((item) => item.slot);
}

/** 걷기 분을 맡는 칸(틀에서 fill 이 있는 첫 칸)의 차례. */
const fillIndex = (slots: readonly EasySlot[]) => slots.findIndex((slot) => slot.fill);

/**
 * 한 칸에 넣을 수 있는 후보(씨앗 · 최근 기록 전): 서서 · 맨몸 · 꼭 필요한 것 없음 · 수준 문 · 제자리 틀은 길 동작 0 ·
 * 걷기 날 P 는 걷기 · 팔 벌려 딛기 · 걷기 분을 맡는 첫 칸은 걷기 · 조깅 · 팔 벌려 딛기 · 틀이 정한 only.
 * 화면 서랍 · 시험이 같은 거르기를 쓰게 내보내요.
 */
export function easySlotPool(
  routines: KitRoutines,
  template: EasyTemplate,
  index: number,
  level: KitLevel,
  moves: readonly KitMove[] | ReadonlyMap<string, KitMove>,
  next?: KitNext,
): KitMove[] {
  const byId = moves instanceof Map ? (moves as ReadonlyMap<string, KitMove>) : indexMoves(moves as readonly KitMove[]);
  const spec = template.slots[index];
  const kind = template.kind;
  if (!spec) return [];
  if (spec.slot === "S" && level < 4) return [];
  if (next === "walk" && (spec.slot === "D" || spec.slot === "S")) return [];
  const walkDay = next === "walk" && kind === "warmup";
  const isFill = index === fillIndex(template.slots);
  const ok = (move: KitMove | undefined): move is KitMove =>
    !!move &&
    easyOk(move) &&
    autoOk(move, kind, level) &&
    !(template.spot && move.space === "lane") &&
    !(walkDay && spec.slot === "P" && !WALK_FILL.has(move.id)) &&
    // 걷기 분을 맡는 첫 P · W 칸은 걷기 · 조깅 · 팔 벌려 딛기만(하이 니 · 잔발은 둘째 P 칸에서).
    !(isFill && !FILL_MOVES.has(move.id));
  const fixed = spec.fixed ? byId.get(spec.fixed) : undefined;
  if (ok(fixed)) return [fixed];
  return slotCandidates(routines, kind, spec.slot, level)
    .filter((id) => !spec.only || spec.only.includes(id))
    .map((id) => byId.get(id))
    .filter(ok);
}

/** 걷기 칸이 아닌 칸의 한 줄: 첫걸음 ~ 입문 횟수 0.8배 · 늘이기 20초(초급부터 30초) · 틀의 세트 · 쉬기. */
function easyItem(spec: EasySlot, move: KitMove, level: KitLevel): KitItem {
  const dose = move.dose;
  let value = dose.value;
  if (dose.unit === "reps" && level <= 3) value = Math.max(1, Math.round(value * 0.8));
  if (dose.unit === "sec" && move.group === "stretch") value = level <= 3 ? 20 : 30;
  const sets = spec.sets ? (level >= 5 ? spec.sets[1] : spec.sets[0]) : dose.sets;
  return { ...itemOf(spec.slot, move, value, sets), ...(spec.restSec ? { restSec: spec.restSec } : {}) };
}

/** 다시 해 볼 횟수: 칸끼리 후보를 나눠 써서 뒤 칸에 직전 동작만 남으면 씨앗을 바꿔 다시(같은 입력 = 같은 결과). */
const DRAW_TRIES = 16;

/**
 * 한 번 뽑기(다시 뽑기 없이). 후보 2개 이상인 칸이 직전과 같은 동작이 되거나 목록이 직전과 똑같으면
 * 씨앗 끝에 "#1 · #2 …"를 붙여 다시 뽑아요(§64-2 바). 다 안 되면 직전과 같은 칸이 가장 적은 목록.
 */
function drawEasy(input: EasyInput, template: EasyTemplate, byId: Map<string, KitMove>, recent: KitRecent, reroll: number): KitItem[] {
  let best: KitItem[] = [];
  let bestMiss = Infinity;
  for (let attempt = 0; attempt < DRAW_TRIES; attempt += 1) {
    const { items, miss } = drawEasyOnce(input, template, byId, recent, reroll, attempt);
    if (miss === 0) return items;
    if (miss < bestMiss) [best, bestMiss] = [items, miss];
  }
  return best;
}

function drawEasyOnce(input: EasyInput, template: EasyTemplate, byId: Map<string, KitMove>, recent: KitRecent, reroll: number, attempt: number): { items: KitItem[]; miss: number } {
  const level = input.level;
  const salt = attempt ? `${input.salt ?? ""}#${attempt}` : input.salt;
  const rand = seededRandom(kitSeed(input.date, template.id, salt, reroll));
  let miss = 0;
  const slots = weighted(template, input.run);
  const ordered: EasyTemplate = { ...template, slots };
  const places = placesOf(slots.map((item) => item.slot));
  const fillAt = fillIndex(slots);
  const taken = new Set<string>();
  const items: KitItem[] = [];
  const pools: KitMove[][] = [];
  let filler: number | undefined;
  slots.forEach((spec, i) => {
    const pool = easySlotPool(input.routines, ordered, i, level, byId, input.next);
    pools.push(pool);
    const move = spec.fixed && pool.length === 1 && pool[0].id === spec.fixed && !taken.has(spec.fixed) ? pool[0] : drawOne(freshPool(pool, recent, places[i], taken, true), rand);
    if (!move) return;
    if (pool.length >= 2 && move.id === previousAt(recent[0], places[i])) miss += 1;
    taken.add(move.id);
    const dose = move.dose;
    let value = dose.value;
    if (dose.unit === "reps" && level <= 3) value = Math.max(1, Math.round(value * 0.8));
    if (dose.unit === "sec" && move.group === "stretch") value = level <= 3 ? 20 : 30;
    let sets = dose.sets;
    if (spec.sets) sets = level >= 5 ? spec.sets[1] : spec.sets[0];
    const rest = spec.restSec;
    if (spec.fill && FILL_MOVES.has(move.id) && dose.unit !== "m") {
      // 걷기 칸: 분을 채움(횟수 동작이면 1회 시간으로 나눠 횟수로).
      value = dose.unit === "sec" ? spec.fill * 60 : Math.max(1, Math.round((spec.fill * 60) / (dose.tempoSec ?? 3)));
      sets = 1;
      if (i === fillAt) filler = items.length;
    }
    items.push({ ...itemOf(spec.slot, move, value, sets), ...(rest ? { restSec: rest } : {}) });
  });
  const target = input.minutes * 60;
  const low = level <= 3;
  // 초급부터: 세트 2까지(쉬기 없음). 첫걸음 ~ 입문: 넘칠 때만 줄이고, 모자라면 growLow 순서로.
  let fitted = fitItems(items, target, byId, { filler, maxSets: low ? 0 : 2, minSets: 1, minItems: 3, maxRest: 0, keepHead: 1 });
  // 그래도 모자라면(초급부터는 세트 2까지 다 쓴 뒤 · 3분 틀이 3분 아래 등) 같은 칸 다음 후보부터 같은 순서로.
  if (low || totalSeconds(fitted, byId) < lowLine(target)) {
    // 더할 동작: 최근 2번에 없던 것 → ★ 낮은 것 → 칸 후보 순서(정렬이 안정이라 후보 순서가 남음).
    const recentIds = recent.slice(0, 2).map((list) => new Set(list.map((pick) => pick.move)));
    const stale = (move: KitMove) => recentIds.filter((ids) => ids.has(move.id)).length;
    const used = new Set(fitted.map((item) => item.move));
    const extras: ExtraItem[] = [];
    slots.forEach((spec, i) => {
      if (spec.fill || spec.fixed || spec.slot === "D" || spec.slot === "S") return;
      const next = [...pools[i]].filter((move) => !used.has(move.id)).sort((x, y) => stale(x) - stale(y) || x.stars - y.stars)[0];
      if (next) {
        extras.push({ slot: spec.slot, item: easyItem(spec, next, level) });
        used.add(next.id);
      }
    });
    const fillMove = filler != null ? items[filler]?.move : undefined;
    const limits = low ? { maxSets: lowMaxSets(level), maxRest: LOW_MAX_REST } : { maxSets: 2, maxRest: 0 };
    const grow = { ...limits, isFill: (item: KitItem) => item.move === fillMove, extras };
    // 블록은 가장 짧아도 3분(⑱-1): 그래도 3분 아래면 같은 순서(다음 후보 → 쉬기 60초까지)로 3분까지.
    fitted = growToFloor(growLow(fitted, target, byId, grow), target, byId, grow);
  }
  const same = (list: readonly { move: string }[] | undefined) => !!list && list.length === fitted.length && list.every((pick, i) => pick.move === fitted[i].move);
  if (same(recent[0])) miss += 1;
  return { items: fitted, miss };
}

function buildEasy(input: EasyInput, template: EasyTemplate): EasyRoutine {
  const byId = indexMoves(input.moves);
  const base = input.recent ?? [];
  const times = Math.max(0, Math.floor(input.reroll ?? 0));
  // [↻]: 앞서 뽑은 목록들을 새것부터 "최근"으로 두고 다시 뽑아요 → 후보가 2개 이상인 칸은 늘 바뀜.
  const shown: KitRecent[number][] = [];
  let items = drawEasy(input, template, byId, base, 0);
  for (let r = 1; r <= times; r += 1) {
    shown.unshift(picksOf(items));
    items = drawEasy(input, template, byId, [...shown, ...base], r);
  }
  // 추운 날(routines.pick.warmup.cold · coldBelowC): 제자리 틀 · 추운 날 틀이 아니면 흐리게 제안.
  const { cold, coldBelowC } = input.routines.pick.warmup;
  const chilly = template.kind === "warmup" && !!easyTemplateById(input.routines, cold) && input.tempC != null && input.tempC < coldBelowC && !template.spot && template.id !== cold;
  const seconds = totalSeconds(items, byId);
  return { template: template.id, kind: template.kind, items, seconds, minutes: shownMinutes(seconds), target: input.minutes, suggest: chilly ? cold : null };
}

/** 준비 운동 목록. */
export const buildWarmup = (input: EasyInput): EasyRoutine => buildEasy({ ...input, minutes: Math.max(3, input.minutes) }, warmupTemplateFor(input));
/** 마무리 운동 목록. */
export const buildCooldown = (input: EasyInput): EasyRoutine => buildEasy({ ...input, minutes: Math.max(3, input.minutes) }, cooldownTemplateFor(input));
