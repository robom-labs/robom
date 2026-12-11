// 동작 사전 · 루틴(⑱-17) — 자료 방 자료(data/moves/*)를 약속 자료형(lib/blocks/types 의 Move · MoveRef · Routine)으로 맞추는 어댑터,
// 거르기, 루틴 시간 합, 루틴 고치기의 ± 규칙. 화면 없이 시험해요(tests/moves.test.mjs).
import { MOVE_LIST, moveById as entryById, type MoveAlt, type MoveEntry, type MoveEquipment, type MovePurpose as DataPurpose } from "@/data/moves";
import { itemSeconds, ROUTINES, type Routine as DataRoutine, type RoutineItem } from "@/data/moves/routines";
import { MOVES as GYM_MOVES, MUSCLES, type Muscle } from "@/data/train-gym";
import { MOVE_GROUP_NAME, type Move, type MoveGear, type MoveGroup, type MovePurpose, type MoveRef, type Routine } from "@/lib/blocks/types";

// ── 이름표 ──
export const MOVE_GROUPS: readonly MoveGroup[] = ["warmup", "drill", "strength", "stretch", "foam"];
export const GROUP_SHORT: Record<MoveGroup, string> = { warmup: "준비", drill: "드릴", strength: "근력", stretch: "스트레칭", foam: "폼롤러" };
export { MOVE_GROUP_NAME };
export const PURPOSES: readonly MovePurpose[] = ["warm", "knee", "calf", "ankle", "hip", "core", "form", "speed"];
export const PURPOSE_NAME: Record<MovePurpose, string> = { warm: "몸풀기", knee: "무릎", calf: "종아리", ankle: "발목", hip: "엉덩이 · 고관절", core: "코어 · 허리", form: "자세", speed: "박자" };
export const GEARS: readonly MoveGear[] = ["none", "band", "dumbbell", "foam"];
export const GEAR_NAME: Record<MoveGear, string> = { none: "맨몸", band: "밴드", dumbbell: "덤벨", foam: "폼롤러" };
export const ROUTINE_GROUP_NAME: Record<Routine["group"], string> = { warmup: "준비 운동", drill: "드릴", strength: "근력", cooldown: "마무리" };
export const ROUTINE_GROUPS: readonly Routine["group"][] = ["warmup", "drill", "strength", "cooldown"];

const MUSCLE_NAME = new Map<string, string>(MUSCLES.map((part) => [part.key, part.name]));
export const muscleName = (key: string) => MUSCLE_NAME.get(key) ?? key;
/** 사전에 나오는 근육(13곳 중 동작이 있는 곳, 몸 지도 순서). */
export const MOVE_MUSCLES: readonly Muscle[] = MUSCLES.map((part) => part.key).filter((key) => MOVE_LIST.some((move) => move.muscles.includes(key)));

// ── 어댑터: 자료 → 약속 자료형 ──
/** 자료의 목적 낱말(11) → 약속 목적(8). 허벅지는 무릎 쪽(허벅지 근력 = 무릎 지킴), 허리는 코어 쪽. */
export const PURPOSE_FROM_DATA: Record<DataPurpose, MovePurpose> = {
  몸풀기: "warm", 무릎: "knee", 허벅지: "knee", 종아리: "calf", 발목: "ankle", 엉덩이: "hip", 고관절: "hip", 코어: "core", 허리: "core", 자세: "form", 박자: "speed",
};
export const GEAR_FROM_DATA: Record<MoveEquipment, MoveGear> = { 없음: "none", 밴드: "band", 덤벨: "dumbbell", 폼롤러: "foam" };

const GYM = new Map(GYM_MOVES.map((move) => [move.id, move]));
/** 그림이 있는 동작만(가짜 그림 없음): 지금은 근력 표의 사진 3컷이 있는 동작. */
export function artOf(id: string): string[] | undefined {
  return GYM.get(id)?.photos ? [1, 2, 3].map((n) => `/train/${id}-${n}.webp`) : undefined;
}

const altMove = (alt: MoveAlt | undefined) => (alt && "move" in alt && alt.move && entryById(alt.move) ? alt.move : undefined);

export function toMove(entry: MoveEntry): Move {
  const purposes = [...new Set(entry.purposes.map((tag) => PURPOSE_FROM_DATA[tag]).filter(Boolean))];
  const { unit, value, sets, perSide } = entry.dose;
  const move: Move = {
    id: entry.id, name: entry.name, group: entry.group, muscles: [...entry.muscles], purposes, gear: GEAR_FROM_DATA[entry.equipment] ?? "none",
    sets, mistake: entry.mistake,
  };
  if (unit === "reps") move.reps = value; else if (unit === "sec") move.sec = value; else move.m = value;
  if (perSide) move.sides = true;
  const easier = altMove(entry.easier);
  const harder = altMove(entry.harder);
  if (easier) move.easier = easier;
  if (harder) move.harder = harder;
  const art = artOf(entry.id);
  if (art) move.art = art;
  return move;
}

export const toMoveRef = (item: RoutineItem): MoveRef => {
  const ref: MoveRef = { moveId: item.move, sets: item.sets, restSec: item.restSec ?? 0 };
  if (item.reps != null) ref.reps = item.reps; else if (item.sec != null) ref.sec = item.sec; else if (item.m != null) ref.m = item.m;
  return ref;
};
export const toRoutineItem = (ref: MoveRef): RoutineItem => ({ move: ref.moveId, reps: ref.reps, sec: ref.sec, m: ref.m, sets: ref.sets, restSec: ref.restSec });
export const toRoutine = (routine: DataRoutine): Routine => ({ id: routine.id, name: routine.name, group: routine.kind, min: routine.minutes, moves: routine.items.map(toMoveRef) });

export const MOVES: readonly Move[] = MOVE_LIST.map(toMove);
const MOVE_MAP = new Map(MOVES.map((move) => [move.id, move]));
export const moveOf = (id: string) => MOVE_MAP.get(id);
export const ROUTINE_LIST: readonly Routine[] = ROUTINES.map(toRoutine);
export const routineOf = (id: string) => ROUTINE_LIST.find((routine) => routine.id === id);

/** 자세히 쪽에만 쓰는 글: 하는 법(근력 표에 있는 동작) · 쉬운/센 버전이 사전 밖이면 짧은 글. */
export function moveExtra(id: string): { how: string[]; easierText?: string; harderText?: string } {
  const entry = entryById(id);
  const text = (alt: MoveAlt | undefined) => (alt && "text" in alt && alt.text ? alt.text : undefined);
  return { how: [...(GYM.get(id)?.steps ?? [])], easierText: text(entry?.easier), harderText: text(entry?.harder) };
}

// ── 값 · 시간 ──
export type DoseUnit = "reps" | "sec" | "m";
export const unitOf = (ref: Pick<MoveRef, "reps" | "sec" | "m">): DoseUnit => (ref.reps != null ? "reps" : ref.sec != null ? "sec" : "m");
export const valueOf = (ref: Pick<MoveRef, "reps" | "sec" | "m">) => ref.reps ?? ref.sec ?? ref.m ?? 0;
export const UNIT_WORD: Record<DoseUnit, string> = { reps: "회", sec: "초", m: "m" };
/** "12회" · "30초" · "20m". */
export const valueLabel = (ref: Pick<MoveRef, "reps" | "sec" | "m">) => `${valueOf(ref)}${UNIT_WORD[unitOf(ref)]}`;
/** 카드 기준: "12회 × 2 · 양쪽". */
export function doseText(move: Pick<Move, "reps" | "sec" | "m" | "sets" | "sides">) {
  return `${valueLabel(move)}${move.sets > 1 ? ` × ${move.sets}` : ""}${move.sides ? " · 양쪽" : ""}`;
}

/** 동작 한 줄 초(자료 방 셈 그대로: 세트 × (일 × 양쪽 + 쉬기) + 바꾸는 사이). */
export const refSeconds = (ref: MoveRef) => itemSeconds(toRoutineItem(ref));
export const routineSeconds = (moves: readonly MoveRef[]) => moves.reduce((sum, ref) => sum + refSeconds(ref), 0);
/** 루틴 분(올림, 1분부터). */
export const routineMinutes = (moves: readonly MoveRef[]) => (moves.length ? Math.max(1, Math.ceil(routineSeconds(moves) / 60)) : 0);
/** "8:30" — 위에 늘 보이는 전체 시간. */
export function clock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ── ± 규칙(루틴 고치기) ──
export type Field = "value" | "sets" | "rest";
export const LIMITS = { reps: [1, 100], sec: [5, 600], m: [5, 200], sets: [1, 10], rest: [0, 300] } as const;
const stepFor = (field: Field, unit: DoseUnit, now: number, dir: 1 | -1) => {
  if (field === "sets") return 1;
  if (field === "value" && unit === "reps") return 1;
  if (field === "value" && unit === "m") return 5;
  // 초: 1분 안은 5초, 1분부터는 15초(내려갈 때 60 → 55 로 이어지게).
  return dir > 0 ? (now >= 60 ? 15 : 5) : now > 60 ? 15 : 5;
};
/** 한 칸 올리거나 내린 새 줄(범위 밖이면 그대로 같은 값). */
export function bump(ref: MoveRef, field: Field, dir: 1 | -1): MoveRef {
  const unit = unitOf(ref);
  const now = field === "value" ? valueOf(ref) : field === "sets" ? ref.sets : ref.restSec;
  const [lo, hi] = field === "value" ? LIMITS[unit] : field === "sets" ? LIMITS.sets : LIMITS.rest;
  const next = Math.min(hi, Math.max(lo, now + dir * stepFor(field, unit, now, dir)));
  if (field === "sets") return { ...ref, sets: next };
  if (field === "rest") return { ...ref, restSec: next };
  return { ...ref, [unit]: next };
}
export function canBump(ref: MoveRef, field: Field, dir: 1 | -1) {
  const after = bump(ref, field, dir);
  return field === "value" ? valueOf(after) !== valueOf(ref) : field === "sets" ? after.sets !== ref.sets : after.restSec !== ref.restSec;
}
/** 사전에서 동작을 루틴에 넣을 때: 그 동작 기준 그대로, 쉬기는 근력 30초 · 나머지 0. */
export function refFromMove(move: Move): MoveRef {
  const ref: MoveRef = { moveId: move.id, sets: move.sets, restSec: move.group === "strength" && move.sets > 1 ? 30 : 0 };
  if (move.reps != null) ref.reps = move.reps; else if (move.sec != null) ref.sec = move.sec; else ref.m = move.m ?? 20;
  return ref;
}

// ── 거르기 ──
export type MoveFilter = { group?: MoveGroup | null; muscle?: string | null; purpose?: MovePurpose | null; gear?: MoveGear | null; q?: string };
const norm = (text: string) => text.replace(/\s+/g, "").toLowerCase();
export function filterMoves(moves: readonly Move[], filter: MoveFilter): Move[] {
  const q = norm(filter.q ?? "");
  return moves.filter((move) =>
    (!filter.group || move.group === filter.group)
    && (!filter.muscle || move.muscles.includes(filter.muscle))
    && (!filter.purpose || move.purposes.includes(filter.purpose))
    && (!filter.gear || move.gear === filter.gear)
    && (!q || norm(move.name).includes(q) || move.muscles.some((key) => norm(muscleName(key)).includes(q))));
}
export const filterCount = (filter: MoveFilter) => [filter.muscle, filter.purpose, filter.gear].filter(Boolean).length;

/** 이 동작이 든 루틴(자료 루틴 + 넘겨준 내 루틴). */
export const routinesWith = (moveId: string, routines: readonly Routine[] = ROUTINE_LIST) => routines.filter((routine) => routine.moves.some((ref) => ref.moveId === moveId));

// ── 주소 ──
export const MOVES_PATH = "/dict/moves/";
export const ROUTINES_PATH = "/dict/routines/";
export const movePath = (id: string) => `${MOVES_PATH}${id}/`;
export const routineHref = (id: string) => `${ROUTINES_PATH}?r=${encodeURIComponent(id)}`;
