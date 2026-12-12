// 준비 운동 · 마무리 운동 짜기(§64-2): 늘 서서 · 맨몸 · 꼭 필요한 것 없음(자리 · 도구 대답과 상관없음).
// 틀(칸 순서) + 칸마다 후보에서 돌려 뽑기 · 날짜 씨앗 · [↻] 다시 뽑기 · 목표 분 ±20%.
import { fitItems, itemOf, totalSeconds } from "./dose";
import { autoOk, easyOk, indexMoves } from "./filter";
import { drawOne, freshPool, picksOf, placesOf } from "./pick";
import { kitSeed, seededRandom } from "./rng";
import {
  COLD_BELOW_C,
  COLD_WARMUP,
  COOLDOWN_LADDER,
  SPOT_WARMUP,
  WALK_LADDER,
  WARMUP_LADDER,
  easyTemplateById,
  slotCandidates,
  type EasyTemplate,
} from "./templates";
import type { KitItem, KitLevel, KitMove, KitNext, KitRecent } from "./types";

export type EasyInput = {
  moves: readonly KitMove[];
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
  /** 흐리게 보여 줄 다른 틀(추운 날) */
  suggest: string | null;
};

const FILL_MOVES = new Set(["brisk-walk", "easy-jog", "step-jack", "slow-walk"]);
/** 걷기 날의 P 칸: 걷기 · 팔 벌려 딛기만(조깅 · 뜀 없음). */
const WALK_FILL = new Set(["brisk-walk", "step-jack"]);

/**
 * 그 분 이하에서 가장 긴 틀. 그 틀에 걷기 칸(P · W)이 없고 분이 더 길면 한 칸 위 틀을 써서
 * 마지막 칸을 빼거나 걷기 분을 줄여 맞춰요(사이 분 4 · 6 · 7분 …).
 */
function ladderPick(ids: readonly string[], minutes: number): EasyTemplate {
  const list = ids.map((id) => easyTemplateById(id)!);
  let at = 0;
  list.forEach((item, i) => {
    if (item.minutes <= minutes) at = i;
  });
  const best = list[at];
  if (minutes > best.minutes && !best.slots.some((slot) => slot.fill) && at + 1 < list.length) return list[at + 1];
  return best;
}

/** 준비 틀 고르기: 블록 틀 id → 근력뿐 = 제자리 → 걷기 = 3분(5분부터는 동적 8분까지) → 대회 날 → 그 분 이하에서 가장 긴 틀. */
export function warmupTemplateFor(input: Pick<EasyInput, "minutes" | "next" | "run" | "template">): EasyTemplate {
  const saved = input.template ? easyTemplateById(input.template) : undefined;
  if (saved?.kind === "warmup") return saved;
  if (input.next === "strength") return easyTemplateById(SPOT_WARMUP)!;
  if (input.next === "walk") return ladderPick(WALK_LADDER, input.minutes);
  if (input.run === "race") return easyTemplateById("warmup-race-15")!;
  return ladderPick(WARMUP_LADDER, input.minutes);
}

/** 마무리 틀 고르기: 블록 틀 id → 긴 달리기 = 장거리 뒤 → 그 분 이하에서 가장 긴 틀(걷기 뒤 3분이 맨 아래). */
export function cooldownTemplateFor(input: Pick<EasyInput, "minutes" | "next" | "run" | "template">): EasyTemplate {
  const saved = input.template ? easyTemplateById(input.template) : undefined;
  if (saved?.kind === "cooldown") return saved;
  if (input.run === "long") return easyTemplateById("cooldown-long-15")!;
  return ladderPick(COOLDOWN_LADDER, input.minutes);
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

/** 한 번 뽑기(다시 뽑기 없이). */
function drawEasy(input: EasyInput, template: EasyTemplate, byId: Map<string, KitMove>, recent: KitRecent, reroll: number): KitItem[] {
  const kind = template.kind;
  const level = input.level;
  const rand = seededRandom(kitSeed(input.date, template.id, input.salt, reroll));
  const slots = weighted(template, input.run);
  const places = placesOf(slots.map((item) => item.slot));
  const taken = new Set<string>();
  const items: KitItem[] = [];
  let filler: number | undefined;
  slots.forEach((spec, i) => {
    if (spec.slot === "S" && level < 4) return;
    if (input.next === "walk" && (spec.slot === "D" || spec.slot === "S")) return;
    const walkDay = input.next === "walk" && kind === "warmup";
    const ok = (move: KitMove | undefined): move is KitMove =>
      !!move &&
      easyOk(move) &&
      autoOk(move, kind, level) &&
      !(template.spot && move.space === "lane") &&
      !(walkDay && spec.slot === "P" && !WALK_FILL.has(move.id)) &&
      // 걷기 분을 맡는 첫 P · W 칸은 걷기 · 조깅 · 팔 벌려 딛기만(하이 니 · 잔발은 둘째 P 칸에서).
      !(spec.fill && filler == null && !FILL_MOVES.has(move.id));
    const fixed = spec.fixed ? byId.get(spec.fixed) : undefined;
    let move: KitMove | undefined;
    if (ok(fixed) && !taken.has(fixed.id)) move = fixed;
    else {
      const pool = slotCandidates(kind, spec.slot, level).map((id) => byId.get(id)).filter(ok);
      move = drawOne(freshPool(pool, recent, places[i], taken), rand);
    }
    if (!move) return;
    taken.add(move.id);
    const dose = move.dose;
    let value = dose.value;
    if (dose.unit === "reps" && level <= 3) value = Math.max(1, Math.round(value * 0.8));
    if (dose.unit === "sec" && move.group === "stretch") value = level <= 3 ? 20 : 30;
    let sets = dose.sets;
    if (spec.sets) sets = level >= 5 ? spec.sets[1] : spec.sets[0];
    if (spec.fill && dose.unit === "sec" && FILL_MOVES.has(move.id)) {
      value = spec.fill * 60;
      sets = 1;
      filler ??= items.length;
    }
    items.push(itemOf(spec.slot, move, value, sets));
  });
  return fitItems(items, input.minutes * 60, byId, { filler, maxSets: 2, minSets: 1, minItems: 3, maxRest: 0, keepHead: 1 });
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
  const cold = template.kind === "warmup" && input.tempC != null && input.tempC < COLD_BELOW_C && !template.spot && template.id !== COLD_WARMUP;
  return { template: template.id, kind: template.kind, items, seconds: totalSeconds(items, byId), suggest: cold ? COLD_WARMUP : null };
}

/** 준비 운동 목록. */
export const buildWarmup = (input: EasyInput): EasyRoutine => buildEasy({ ...input, minutes: Math.max(3, input.minutes) }, warmupTemplateFor(input));
/** 마무리 운동 목록. */
export const buildCooldown = (input: EasyInput): EasyRoutine => buildEasy({ ...input, minutes: Math.max(3, input.minutes) }, cooldownTemplateFor(input));
