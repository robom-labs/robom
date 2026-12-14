// 서랍(⑱-18): 탭 달리기 · 걷기 · 준비 · 드릴 · 근력 · 마무리 · 내 루틴. 카드 → 블록(넣을 때 새 id).
// 달리기 · 걷기는 fitToTime 으로 시간에 맞춰 만들고, 준비 · 드릴 · 근력 · 마무리는 동작 사전(data/moves) id 로 짠 루틴이에요.
import { SEC_PER_REP } from "../../data/train-v2/gym-routines";
import { WALK_KINDS, type Block, type BlockKind, type FitLevel, type MoveRef, type RunKind, type WalkKind } from "../blocks/types";
import { fitKinds, fitTitle, fitToTime, timeRange, type FitMode } from "../fit/fit";
import { BLOCK_MIN } from "../fit/line";
import { KIT_DATA } from "../blocks/kit-data";
import { templateIdOf } from "../blocks/kit";

export type DrawerTab = "run" | "walk" | "warmup" | "drill" | "strength" | "cooldown" | "mine";
export const DRAWER_TABS: readonly { id: DrawerTab; label: string }[] = [
  { id: "run", label: "달리기" },
  { id: "walk", label: "걷기" },
  { id: "warmup", label: "준비" },
  { id: "drill", label: "드릴" },
  { id: "strength", label: "근력" },
  { id: "cooldown", label: "마무리" },
  { id: "mine", label: "내 루틴" },
];
/** 카드 시간 칩(분). */
export const DRAWER_TIMES = [20, 30, 45, 60] as const;

/** 서랍 달리기 · 걷기 카드 종류: 수준에서 고를 수 있는 달리기 종류 · 걷기 6종류. */
export function workoutKinds(mode: FitMode, level: FitLevel): (RunKind | WalkKind)[] {
  if (mode === "walk") return [...WALK_KINDS];
  const run = fitKinds(level).filter((choice) => choice.mode === "run").map((choice) => choice.kind);
  return run.length ? run : ["walkrun"];
}

/** 그 종류에 맞는 시간 칩(맞지 않는 시간은 빼요 — LSD 20분 같은 것). */
export const kindTimes = (mode: FitMode, kind: RunKind | WalkKind, level: FitLevel) => {
  const [lo, hi] = timeRange(mode, kind, level);
  const ok = DRAWER_TIMES.filter((min) => min >= lo && min <= hi);
  return ok.length ? ok : [lo];
};

/** 달리기 · 걷기 블록(아직 id 없음). */
export function workoutBlock(mode: FitMode, kind: RunKind | WalkKind, min: number, level: FitLevel): Omit<Block, "id"> {
  const workout = fitToTime({ mode, kind, min, level });
  return { kind: mode, title: fitTitle(workout), min: workout.min, workout };
}

// ── 루틴(⑱-17 처음부터 든 루틴 가운데 동작 사전으로 짤 수 있는 것) ──
export type RoutineGroup = "warmup" | "drill" | "strength" | "cooldown";
export type DrawerRoutine = { id: string; name: string; group: RoutineGroup; min: number; moves: readonly string[] };

/** 옛 제안 블록 자리 id(warmup-5 · strength-10 …)는 그대로 둬요 — 시작할 때 routines.json aliases 로 lib/kit 틀이 돼요(21-P2 · #247). */
export const ROUTINES: readonly DrawerRoutine[] = [
  { id: "warmup-5", name: "5분 가볍게", group: "warmup", min: 5, moves: ["brisk-walk", "leg-swing-front", "leg-swing-side", "hip-circle", "ankle-circle"] },
  { id: "warmup-8", name: "8분 동적", group: "warmup", min: 8, moves: ["brisk-walk", "leg-swing-front", "leg-swing-side", "walking-lunge", "lunge-twist", "inchworm"] },
  { id: "warmup-12", name: "12분 드릴 포함", group: "warmup", min: 12, moves: ["easy-jog", "leg-swing-front", "leg-swing-side", "worlds-greatest", "a-skip", "high-knees", "strides"] },
  { id: "warmup-walk-3", name: "걷기 전 3분", group: "warmup", min: 3, moves: ["ankle-circle", "hip-circle", "leg-swing-front"] },
  { id: "drill-6", name: "기본 드릴 6분", group: "drill", min: 6, moves: ["a-march", "a-skip", "high-knees", "butt-kicks", "carioca"] },
  { id: "drill-cadence", name: "케이던스 드릴", group: "drill", min: 6, moves: ["high-knees", "a-skip", "strides"] },
  { id: "strength-10", name: "초보 10분", group: "strength", min: 10, moves: ["squat", "bridge", "calf-raise", "plank"] },
  { id: "strength-core-10", name: "코어 10분", group: "strength", min: 10, moves: ["plank", "side-plank", "dead-bug", "bird-dog"] },
  { id: "strength-hip", name: "엉덩이", group: "strength", min: 12, moves: ["bridge", "clamshell", "side-leg-raise", "band-walk", "single-leg-bridge"] },
  { id: "strength-calf", name: "종아리 · 발목", group: "strength", min: 10, moves: ["calf-raise", "single-calf-raise", "toe-raise", "single-leg-balance"] },
  { id: "cooldown-5", name: "5분 스트레칭", group: "cooldown", min: 5, moves: ["calf-stretch", "quad-stretch", "hamstring-stretch", "hip-flexor-stretch"] },
  { id: "cooldown-10", name: "10분 온몸", group: "cooldown", min: 10, moves: ["calf-stretch", "soleus-stretch", "quad-stretch", "hamstring-stretch", "hip-flexor-stretch", "figure-four", "childs-pose"] },
  { id: "cooldown-foam-8", name: "폼롤러 8분", group: "cooldown", min: 8, moves: ["roll-calf", "roll-quad", "roll-hams", "roll-glute"] },
  { id: "cooldown-long-15", name: "장거리 뒤 15분", group: "cooldown", min: 15, moves: ["roll-calf", "roll-quad", "calf-stretch", "hamstring-stretch", "pigeon", "butterfly", "supine-twist", "childs-pose"] },
  { id: "cooldown-walk-3", name: "걷기 뒤 3분", group: "cooldown", min: 3, moves: ["calf-stretch", "quad-stretch"] },
];
/** id 로 루틴 찾기. 제안 블록은 lib/kit 틀 id(warmup-easy-5 …)를 달고 오므로, 옛 자리 id 의 aliases 가 그 틀이면 같은 루틴이에요. */
export const routineById = (id: string | undefined) =>
  (id ? ROUTINES.find((routine) => routine.id === id) ?? ROUTINES.find((routine) => templateIdOf(routine.id, KIT_DATA) === id) : undefined) ?? null;

/** 동작 사전 한 줄에서 쓰는 것만. */
export type MoveDoseLite = { unit: "reps" | "sec" | "m"; value: number; sets: number; perSide: boolean };
export type MoveOf = (id: string) => { name: string; dose: MoveDoseLite } | undefined;

const REST_SEC: Record<RoutineGroup, number> = { warmup: 0, drill: 20, strength: 45, cooldown: 0 };

/** 사전 기준 → 블록 안 동작 한 줄. 거리(m) 드릴은 초로(20m = 15초쯤). */
export function moveRef(id: string, group: RoutineGroup, moveOf: MoveOf): MoveRef | null {
  const move = moveOf(id);
  if (!move) return null;
  const { unit, value, sets } = move.dose;
  const base = unit === "reps" ? { reps: Math.max(1, Math.round(value)) } : { sec: unit === "sec" ? Math.max(5, Math.round(value)) : value <= 30 ? 15 : 20 };
  return { moveId: id, ...base, sets: Math.max(1, Math.round(sets)), restSec: sets > 1 ? REST_SEC[group] : 0 };
}

const KIND_OF: Record<RoutineGroup, BlockKind> = { warmup: "warmup", drill: "drill", strength: "strength", cooldown: "cooldown" };

/** 루틴 → 블록(아직 id 없음). 사전에 없는 동작은 빼요. */
export function routineBlock(routine: DrawerRoutine, moveOf: MoveOf): Omit<Block, "id"> {
  const moves = routine.moves.map((id) => moveRef(id, routine.group, moveOf)).filter((ref): ref is MoveRef => !!ref);
  return { kind: KIND_OF[routine.group], title: routine.name, min: routine.min, routineId: routine.id, ...(moves.length ? { moves } : {}) };
}

/** 동작 줄이 걸리는 초(횟수 × 3초, 세트 사이 쉬기). 양쪽 동작은 두 번. */
export function movesSeconds(moves: readonly MoveRef[], sides: (id: string) => boolean = () => false) {
  return moves.reduce((sum, ref) => {
    const one = (ref.sec ?? (ref.reps ?? 0) * SEC_PER_REP) * (sides(ref.moveId) ? 2 : 1);
    return sum + one * ref.sets + ref.restSec * Math.max(0, ref.sets - 1);
  }, 0);
}

/** 세트를 바꾼 동작 블록: 모든 동작 세트 ± 1(1~20), 분은 동작 시간에 비례해 바꿔요(블록 최소분 지킴). */
export function withSets(block: Block, delta: number, sides?: (id: string) => boolean): Block {
  if (!block.moves?.length) return block;
  const before = movesSeconds(block.moves, sides);
  const moves = block.moves.map((ref) => ({ ...ref, sets: Math.min(20, Math.max(1, ref.sets + delta)), restSec: ref.restSec || (ref.sets + delta > 1 ? 20 : 0) }));
  const after = movesSeconds(moves, sides);
  const min = before > 0 ? Math.max(BLOCK_MIN[block.kind], Math.round((block.min * after) / before)) : block.min;
  return { ...block, moves, min };
}

/** 흐린 제안을 넣을 때 동작이 비었으면 같은 id 루틴의 동작으로 채워요. */
export function fillMoves(block: Block, moveOf: MoveOf): Block {
  if (block.moves?.length) return block;
  const routine = routineById(block.routineId);
  if (!routine) return block;
  const filled = routineBlock(routine, moveOf);
  return filled.moves ? { ...block, moves: filled.moves } : block;
}
