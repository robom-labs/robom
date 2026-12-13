// 블록 줄을 시간에 맞추기(⑱-16): "오늘 N분" → 블록 전체를 비율대로 줄이고/늘림 · 달리기 앞뒤 준비/마무리 제안.
import type { Block, BlockKind, BlockLine, FitLevel, MoveRef, RunKind } from "../blocks/types";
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
 * 블록 줄 전체를 target 분으로(제안 블록은 셈 밖 · 그대로).
 * 비율대로 나눈 뒤 블록 최소분을 지키고, 남거나 모자란 분은 큰 블록부터 1분씩 맞춰요. 최소분 합이 target 보다 크면 최소분 합이 돼요.
 * 달리기 · 걷기 블록은 fitToTime 으로 다시 만들고(걷뛰 비율 · 빠르기 · 수준 유지), 동작 블록은 횟수 · 초를 같은 비율로.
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
    const ratio = block.min > 0 ? min / block.min : 1;
    return { ...block, min, ...(block.moves ? { moves: block.moves.map((move) => scaleMove(move, ratio)) } : {}) };
  });
  return { ...line, blocks, updatedAt: opts.now ?? Date.now() };
}

// ── 저절로 넣어 주기 ──
/** 제안 블록이 쓰는 루틴 자리 이름(자료 방이 같은 id 로 루틴을 채워요, ⑱-17). */
export const ROUTINE_SLOTS = {
  "warmup-5": { min: 5, name: "5분 가볍게", group: "warmup" },
  "warmup-12": { min: 12, name: "12분 인터벌 전(드릴 포함)", group: "warmup" },
  "warmup-walk-3": { min: 3, name: "걷기 전 3분", group: "warmup" },
  "cooldown-5": { min: 5, name: "5분 스트레칭", group: "cooldown" },
  "cooldown-10": { min: 10, name: "10분 온몸", group: "cooldown" },
  "cooldown-long-15": { min: 15, name: "장거리 뒤 15분", group: "cooldown" },
  "cooldown-walk-3": { min: 3, name: "걷기 뒤 3분", group: "cooldown" },
  "strength-10": { min: 10, name: "초보 10분", group: "strength" },
} as const;
export type RoutineSlot = keyof typeof ROUTINE_SLOTS;
export const SUGGEST_ROUTINE_IDS = Object.keys(ROUTINE_SLOTS) as RoutineSlot[];

/** 입문 · 초급(과 첫걸음)은 제안 블록이 기본으로 들어가 있어요(뺄 수 있음). */
export const autoInsertDefault = (level: FitLevel) => level <= 4;

/** 훈련에 맞춘 준비 · 마무리 자리: 조깅 → 5분 가볍게 / 인터벌 · 템포 · 대회 연습 → 동적 12분 / 걷기 → 3분 / 장거리 → 뒤 15분. */
export function routinesFor(block: Pick<Block, "kind" | "workout">): [RoutineSlot, RoutineSlot] | null {
  if (block.kind === "walk" || block.workout?.mode === "walk") return ["warmup-walk-3", "cooldown-walk-3"];
  if (block.kind !== "run") return null;
  const kind = block.workout?.kind as RunKind | undefined;
  if (kind === "interval" || kind === "tempo" || kind === "race") return ["warmup-12", "cooldown-10"];
  if (kind === "lsd" || kind === "walkrunLong") return ["warmup-5", "cooldown-long-15"];
  return ["warmup-5", "cooldown-5"];
}

const slotBlock = (id: string, slot: RoutineSlot, suggested: boolean): Block => {
  const info = ROUTINE_SLOTS[slot];
  return { id, kind: info.group === "warmup" ? "warmup" : info.group === "cooldown" ? "cooldown" : "strength", title: info.name, min: info.min, routineId: slot, suggested };
};

/** 달리기 · 걷기 블록 앞뒤의 제안 블록. auto 면 바로 들어간 블록(suggested: false). 달리기 · 걷기가 아니면 null. */
export function suggestAround(block: Block, opts: { auto?: boolean } = {}): { before: Block; after: Block } | null {
  const slots = routinesFor(block);
  if (!slots) return null;
  const suggested = !opts.auto;
  return { before: slotBlock(`${block.id}-wu`, slots[0], suggested), after: slotBlock(`${block.id}-cd`, slots[1], suggested) };
}

/** 블록 줄의 달리기 · 걷기마다, 바로 앞에 준비 · 바로 뒤에 마무리가 없으면 제안 블록을 끼움. 이미 있는 제안은 다시 넣지 않음. */
export function withSuggestions(line: BlockLine, opts: { auto?: boolean } = {}): BlockLine {
  const out: Block[] = [];
  const ids = new Set(line.blocks.map((block) => block.id));
  line.blocks.forEach((block, index) => {
    const around = suggestAround(block, opts);
    const prev = line.blocks[index - 1];
    const next = line.blocks[index + 1];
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
