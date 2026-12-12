// 블록 줄을 시간에 맞추기(⑱-16): "오늘 N분" → 블록 전체를 비율대로 줄이고/늘림 · 달리기 앞뒤 준비/마무리 제안.
import { BLOCK_NAME, type Block, type BlockKind, type BlockLine, type FitLevel, type MoveRef, type RunKind } from "../blocks/types";
import { KIT_DATA, KIT_NAMES, KIT_ROUTINES } from "../blocks/kit-data";
import { templateIdOf } from "../blocks/kit";
import { cooldownTemplateFor, easyTemplateById, warmupTemplateFor, type KitNext, type KitRoutines } from "../kit";
import type { PaceSet } from "../plan-engine/paces";
import { fitToTime, fitTitle, ratioOf } from "./fit";

/** 블록마다 가장 짧은 분(준비 · 마무리 3분은 꼭 지킴). */
export const BLOCK_MIN: Record<BlockKind, number> = { warmup: 3, cooldown: 3, run: 10, walk: 10, drill: 3, strength: 5, rest: 1 };

const scaleMove = (move: MoveRef, factor: number): MoveRef => ({
  ...move,
  ...(move.reps != null ? { reps: Math.max(1, Math.round(move.reps * factor)) } : {}),
  ...(move.sec != null ? { sec: Math.max(5, Math.round((move.sec * factor) / 5) * 5) } : {}),
});

function remake(block: Block, min: number, paces?: PaceSet | null): Block {
  if (!block.workout) return { ...block, min };
  const old = block.workout;
  const ratio = ratioOf(old.steps) ?? undefined;
  const made = fitToTime({ mode: old.mode, kind: old.kind, min, level: old.level, speed: old.speed, paces, ratio, goalKm: old.goalKm });
  const workout = old.source === "program" ? { ...made, source: "program" as const, ...(old.ref ? { ref: old.ref } : {}) } : { ...made, ...(old.ref ? { ref: old.ref } : {}) };
  return { ...block, min: workout.min, workout };
}

/**
 * 틀 블록(동작 줄 없이 틀 id 만)의 분이 바뀌면: 준비 · 마무리 사다리 틀이면 그 분에 맞는 사다리 틀로 다시 골라요(분 → 틀).
 * 제자리 · 대회 날 · 추운 날 · 장거리 뒤 · 근력 틀은 그대로 두고 분만(시작할 때 lib/kit 이 그 분에 맞춰요).
 */
function retemplate(block: Block, min: number): Block {
  if ((block.kind !== "warmup" && block.kind !== "cooldown") || !block.routineId) return { ...block, min };
  const routines = KIT_ROUTINES;
  const id = templateIdOf(block.routineId, KIT_DATA);
  const ladder = block.kind === "warmup" ? routines.pick.warmup.ladder : routines.pick.cooldown.ladder.filter((item) => item !== routines.pick.cooldown.long);
  if (!ladder.includes(id)) return { ...block, min };
  const pick = (block.kind === "warmup" ? warmupTemplateFor : cooldownTemplateFor)({ routines, minutes: min });
  if (pick.id === id) return { ...block, min };
  const title = block.title === routineTitle(block.kind, id) || block.title === routineTitle(block.kind, block.routineId) ? routineTitle(block.kind, pick.id) : block.title;
  return { ...block, min, routineId: pick.id, title };
}

/**
 * 블록 줄 전체를 target 분으로(제안 블록은 셈 밖 · 그대로).
 * 비율대로 나눈 뒤 블록 최소분을 지키고, 남거나 모자란 분은 큰 블록부터 1분씩 맞춰요. 최소분 합이 target 보다 크면 최소분 합이 돼요.
 * 달리기 · 걷기 블록은 fitToTime 으로 다시 만들고(걷뛰 비율 · 빠르기 · 수준 유지), 동작 블록은 횟수 · 초를 같은 비율로 · 틀 블록은 retemplate.
 */
export function fitLine(line: BlockLine, target: number, opts: { paces?: PaceSet | null; now?: number } = {}): BlockLine {
  const all = line.blocks.filter((block) => !block.suggested);
  const allTotal = all.reduce((sum, block) => sum + block.min, 0);
  let goal = Math.round(target);
  if (!all.length || allTotal <= 0 || !(goal > 0)) return line;
  // 거리 회차(완주 날)는 본운동을 그대로 두고 준비 · 마무리(3~5분)만 맞춤 → 남은 분을 다른 블록에 나눔.
  const fixed = new Map<string, Block>();
  for (const block of all) if (block.workout?.goalKm != null) fixed.set(block.id, remake(block, Math.round((block.min * goal) / allTotal), opts.paces));
  goal -= [...fixed.values()].reduce((sum, block) => sum + block.min, 0);
  const active = all.filter((block) => !fixed.has(block.id));
  const total = active.reduce((sum, block) => sum + block.min, 0);
  const factor = total > 0 ? Math.max(0, goal) / total : 1;
  const mins = new Map<string, number>();
  for (const block of active) mins.set(block.id, Math.max(BLOCK_MIN[block.kind], Math.round(block.min * factor)));
  // 큰 블록(달리기 · 걷기 먼저)부터 1분씩.
  const order = [...active].sort((a, b) => Number(b.kind === "run" || b.kind === "walk") - Number(a.kind === "run" || a.kind === "walk") || b.min - a.min);
  let diff = goal - [...mins.values()].reduce((sum, value) => sum + value, 0);
  for (let guard = 0; diff !== 0 && guard < 10_000; guard += 1) {
    const step = diff > 0 ? 1 : -1;
    const pick = order.find((block) => step > 0 || (mins.get(block.id) ?? 0) > BLOCK_MIN[block.kind]);
    if (!pick) break;
    mins.set(pick.id, (mins.get(pick.id) ?? 0) + step);
    diff -= step;
    order.push(order.splice(order.indexOf(pick), 1)[0]);
  }
  const blocks = line.blocks.map((block) => {
    if (block.suggested) return block;
    const done = fixed.get(block.id);
    if (done) return done;
    const min = mins.get(block.id) ?? block.min;
    if (block.kind === "run" || block.kind === "walk") return remake(block, min, opts.paces);
    if (!block.moves?.length) return retemplate(block, min);
    const ratio = block.min > 0 ? min / block.min : 1;
    return { ...block, min, moves: block.moves.map((move) => scaleMove(move, ratio)) };
  });
  return { ...line, blocks, updatedAt: opts.now ?? Date.now() };
}

// ── 저절로 넣어 주기(㉑ 21-P2: 자리 이름 대신 lib/kit 틀 id) ──
// 블록에는 틀 id(routineId)만 담아요. 분 → 틀은 routines.json 판 2 의 pick(lib/kit warmupTemplateFor · cooldownTemplateFor)으로 골라요.
// 동작 목록은 시작하는 기기에서 lib/blocks/kit.ts startLine 이 만들어요(블록 줄 · 서버에는 동작 id 가 없음).

/** 입문 · 초급(과 첫걸음)은 제안 블록이 기본으로 들어가 있어요(뺄 수 있음). */
export const autoInsertDefault = (level: FitLevel) => level <= 4;

/** 훈련에 맞춘 준비 · 마무리 분(⑱-16 규칙 그대로): 조깅 5 · 5 / 인터벌 · 템포 · 대회 연습 12 · 10 / 긴 달리기 5 · 장거리 뒤 / 걷기 3 · 3. */
function aroundRule(block: Pick<Block, "kind" | "workout">): { warm: number; cool: number; next: KitNext; run?: string } | null {
  if (block.kind === "walk" || block.workout?.mode === "walk") return { warm: 3, cool: 3, next: "walk" };
  if (block.kind !== "run") return null;
  const kind = block.workout?.kind as RunKind | undefined;
  if (kind === "interval" || kind === "tempo" || kind === "race") return { warm: 12, cool: 10, next: "run", ...(kind === "interval" ? { run: "interval" } : {}) };
  if (kind === "lsd" || kind === "walkrunLong") return { warm: 5, cool: 15, next: "run", run: "long" };
  return { warm: 5, cool: 5, next: "run" };
}

/** 달리기 · 걷기 블록 앞뒤 틀 id [준비, 마무리]. 달리기 · 걷기가 아니면 null. */
export function routinesFor(block: Pick<Block, "kind" | "workout">, routines: KitRoutines = KIT_ROUTINES): [string, string] | null {
  const rule = aroundRule(block);
  if (!rule) return null;
  const warm = warmupTemplateFor({ routines, minutes: rule.warm, next: rule.next, run: rule.run });
  const cool = cooldownTemplateFor({ routines, minutes: rule.cool, next: rule.next, run: rule.run });
  return [warm.id, cool.id];
}

/** 근력 앞 준비 = 제자리 틀(routines.pick.warmup.strength · 집 안에서 조깅 · 가속 없음). */
export const spotWarmupId = (routines: KitRoutines = KIT_ROUTINES) => warmupTemplateFor({ routines, minutes: 5, next: "strength" }).id;

/** 제안 블록 제목: 블록 이름 · 틀 이름(분은 안 넣어요 — 보이는 분은 만든 뒤 잰 분). */
export const routineTitle = (kind: "warmup" | "cooldown" | "strength", id: string) => `${BLOCK_NAME[kind]} · ${KIT_NAMES[id] ?? id}`;

const slotBlock = (id: string, kind: "warmup" | "cooldown", template: string, suggested: boolean, routines: KitRoutines): Block => {
  const found = easyTemplateById(routines, template);
  return { id, kind, title: routineTitle(kind, template), min: found?.minutes ?? BLOCK_MIN[kind], routineId: template, suggested };
};

/** 달리기 · 걷기 블록 앞뒤의 제안 블록. auto 면 바로 들어간 블록(suggested: false). 달리기 · 걷기가 아니면 null. */
export function suggestAround(block: Block, opts: { auto?: boolean; routines?: KitRoutines } = {}): { before: Block; after: Block } | null {
  const routines = opts.routines ?? KIT_ROUTINES;
  const ids = routinesFor(block, routines);
  if (!ids) return null;
  const suggested = !opts.auto;
  return { before: slotBlock(`${block.id}-wu`, "warmup", ids[0], suggested, routines), after: slotBlock(`${block.id}-cd`, "cooldown", ids[1], suggested, routines) };
}

/** 근력 블록 앞 제자리 준비(줄 맨 앞이거나 쉬기 뒤일 때만 — 달린 뒤 근력은 몸이 이미 데워짐). */
export function suggestBeforeStrength(block: Block, prev: Block | undefined, opts: { auto?: boolean; routines?: KitRoutines } = {}): Block | null {
  if (block.kind !== "strength" || (prev && prev.kind !== "rest")) return null;
  const routines = opts.routines ?? KIT_ROUTINES;
  return slotBlock(`${block.id}-wu`, "warmup", spotWarmupId(routines), !opts.auto, routines);
}

/** 블록 줄의 달리기 · 걷기마다, 바로 앞에 준비 · 바로 뒤에 마무리가 없으면 제안 블록을 끼움. 이미 있는 제안은 다시 넣지 않음. */
export function withSuggestions(line: BlockLine, opts: { auto?: boolean; routines?: KitRoutines } = {}): BlockLine {
  const out: Block[] = [];
  const ids = new Set(line.blocks.map((block) => block.id));
  line.blocks.forEach((block, index) => {
    const around = suggestAround(block, opts);
    const prev = line.blocks[index - 1];
    const next = line.blocks[index + 1];
    const spot = suggestBeforeStrength(block, prev, opts);
    if (spot && !ids.has(spot.id)) out.push(spot);
    if (around && prev?.kind !== "warmup" && !ids.has(around.before.id)) out.push(around.before);
    out.push(block);
    if (around && next?.kind !== "cooldown" && !ids.has(around.after.id)) out.push(around.after);
  });
  return out.length === line.blocks.length ? line : { ...line, blocks: out };
}

/** 제안 블록을 한 번 눌러 넣기. */
export function acceptSuggestion(line: BlockLine, blockId: string): BlockLine {
  return { ...line, blocks: line.blocks.map((block) => (block.id === blockId ? { ...block, suggested: false } : block)) };
}

/** 프로그램 · 오늘 N분이 블록을 만들 때 쓰는 제목. */
export const blockTitle = (block: Pick<Block, "workout" | "title">) => (block.workout ? fitTitle(block.workout) : block.title);
