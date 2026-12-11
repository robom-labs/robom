// "내 루틴"(⑱-17): 고친 루틴을 기기에만 저장(localStorage 키 하나 `robom:routines:v1`). 원본 자료는 그대로.
// 자료 루틴을 고치면 `my-<원본 id>` 로 하나 생기고(Routine.mine=true), [원래대로] = 그 하나를 지움.
import type { MoveRef, Routine } from "@/lib/blocks/types";
import { LIMITS, moveOf, routineMinutes, routineOf, unitOf } from "./index";

export const MY_ROUTINES_KEY = "robom:routines:v1";
const EVENT = "robom:routines";
const PREFIX = "my-";
/** 한 루틴의 동작 줄 최대(화면 · 저장 크기 지킴). */
export const MAX_MOVES = 30;
export const MAX_MINE = 50;

export const mineIdOf = (baseId: string) => (baseId.startsWith(PREFIX) ? baseId : `${PREFIX}${baseId}`);
export const baseIdOf = (id: string) => (id.startsWith(PREFIX) ? id.slice(PREFIX.length) : id);
export const isMineId = (id: string) => id.startsWith(PREFIX);

const inRange = (value: unknown, [lo, hi]: readonly [number, number]): value is number => typeof value === "number" && Number.isInteger(value) && value >= lo && value <= hi;

/** 아무 값이나 받아 올바른 동작 줄만 남긴다(사전에 없는 동작 · 범위 밖 값은 버림). */
export function cleanRef(input: unknown): MoveRef | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (typeof raw.moveId !== "string" || !moveOf(raw.moveId)) return null;
  if (!inRange(raw.sets, LIMITS.sets) || !inRange(raw.restSec, LIMITS.rest)) return null;
  const ref: MoveRef = { moveId: raw.moveId, sets: raw.sets, restSec: raw.restSec };
  if (inRange(raw.reps, LIMITS.reps)) ref.reps = raw.reps;
  else if (inRange(raw.sec, LIMITS.sec)) ref.sec = raw.sec;
  else if (inRange(raw.m, LIMITS.m)) ref.m = raw.m;
  else return null;
  return ref;
}

export function cleanRoutine(input: unknown): Routine | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (typeof raw.id !== "string" || !isMineId(raw.id) || !routineOf(baseIdOf(raw.id))) return null;
  const base = routineOf(baseIdOf(raw.id))!;
  const moves = Array.isArray(raw.moves) ? raw.moves.slice(0, MAX_MOVES).map(cleanRef).filter((ref): ref is MoveRef => !!ref) : [];
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 30) : base.name;
  return { id: raw.id, name, group: base.group, min: routineMinutes(moves), moves, mine: true };
}

export function parseMine(text: string | null | undefined): Routine[] {
  if (!text) return [];
  try {
    const doc = JSON.parse(text) as { routines?: unknown };
    const list = Array.isArray(doc?.routines) ? doc.routines : [];
    const seen = new Set<string>();
    return list.map(cleanRoutine).filter((routine): routine is Routine => !!routine && !seen.has(routine.id) && !!seen.add(routine.id)).slice(0, MAX_MINE);
  } catch {
    return [];
  }
}
export const serializeMine = (list: readonly Routine[]) => JSON.stringify({ v: 1, routines: list });

/** 고친 동작 줄로 내 루틴 만들기(원본 id 는 그대로 두고 내 것 id). */
export function makeMine(base: Routine, moves: readonly MoveRef[]): Routine {
  const clean = moves.map(cleanRef).filter((ref): ref is MoveRef => !!ref).slice(0, MAX_MOVES);
  return { id: mineIdOf(base.id), name: base.name, group: base.group, min: routineMinutes(clean), moves: clean, mine: true };
}
export const upsertMine = (list: readonly Routine[], routine: Routine) => [routine, ...list.filter((item) => item.id !== routine.id)].slice(0, MAX_MINE);
export const removeMine = (list: readonly Routine[], id: string) => list.filter((item) => item.id !== mineIdOf(id));
/** 원본과 같은 줄인가(같으면 내 루틴을 남기지 않음). */
export function sameMoves(a: readonly MoveRef[], b: readonly MoveRef[]) {
  if (a.length !== b.length) return false;
  return a.every((ref, i) => {
    const other = b[i];
    return ref.moveId === other.moveId && unitOf(ref) === unitOf(other) && (ref.reps ?? ref.sec ?? ref.m) === (other.reps ?? other.sec ?? other.m) && ref.sets === other.sets && ref.restSec === other.restSec;
  });
}
/** 열 때 보여 줄 루틴: 내 것이 있으면 내 것, 없으면 원본. */
export function pickRoutine(id: string, mine: readonly Routine[]): { routine: Routine; base: Routine } | null {
  const base = routineOf(baseIdOf(id));
  if (!base) return null;
  const own = mine.find((item) => item.id === mineIdOf(base.id));
  return { routine: own ?? base, base };
}

// ── 기기 저장(브라우저에서만) ──
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const store = (): Store | null => {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
};
export function readMine(storage: Store | null = store()): Routine[] {
  try { return parseMine(storage?.getItem(MY_ROUTINES_KEY)); } catch { return []; }
}
export function writeMine(list: readonly Routine[], storage: Store | null = store()) {
  try {
    if (list.length) storage?.setItem(MY_ROUTINES_KEY, serializeMine(list));
    else storage?.removeItem(MY_ROUTINES_KEY);
  } catch { /* 저장 칸이 꽉 차거나 막힘: 화면 값은 그대로 */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}
/** 다른 탭 · 같은 쪽 다른 부품이 바꾼 것을 듣기. */
export function onMineChange(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => { if (event.key === MY_ROUTINES_KEY || event.key === null) listener(); };
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener("storage", onStorage); };
}
