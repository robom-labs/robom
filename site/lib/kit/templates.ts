// 틀(§64-2 나 · 다 · 64-3 나): 칸 순서 + 칸마다 후보 + 고르는 규칙. 값은 lib/kit 에 없어요 — 자료 방 routines.json 판 2(21-D2)가 하나뿐인 원본이고,
// 부르는 쪽이 그 문서를 kitRoutinesFrom 으로 틀 묶음(KitRoutines)으로 바꿔 넘겨요(이 폴더는 data/ 를 불러오지 않음 · 앱이 그대로 복사).
// 여기에는 틀의 꼴(자료형) · 문서 → 틀 묶음 바꾸기 · 틀을 읽는 계산만 있어요.
import type { KitLevel, KitPart, KitPattern } from "./types";

/** 후보 한 개: id, 또는 [id, 이 수준부터]. */
export type SlotCandidate = string | readonly [string, number];

/** 준비 · 마무리 칸 한 개: 맡는 부위(온몸 = whole · 드릴 · 가속은 없음) · 후보(앞이 먼저). */
export type KitSlotSpec = { parts: readonly (KitPart | "whole")[]; moves: readonly SlotCandidate[] };

/**
 * 준비 · 마무리 틀의 칸: fill = 걷기 · 조깅으로 채울 분 · fixed = 이 동작으로 · only = 이 틀에서는 이 후보만 ·
 * sets = 세트 [초급까지, 중급부터] · restSec = 쉬기(초). sets · restSec 이 없으면 동작 기준 값.
 */
export type EasySlot = { slot: string; fill?: number; fixed?: string; only?: readonly string[]; sets?: readonly [number, number]; restSec?: number };
export type EasyTemplate = { id: string; kind: "warmup" | "cooldown"; name: string; minutes: number; slots: readonly EasySlot[]; spot?: true };

/**
 * 근력 칸: 부위 · (있으면) 정한 꼴 · alt = 꼴 무리 돌려 쓰기(flip 이면 다음 무리부터) ·
 * sets · restSec = 이 칸의 세트 · 쉬기(없으면 수준 규칙 · 동작 기준).
 */
export type StrengthSlot = { slot: string; part: KitPart; patterns?: readonly KitPattern[]; alt?: boolean; flip?: boolean; sets?: number; restSec?: number };
/** 근력 틀: 초점(full · core …) · 분 · 칸 · band = 밴드일 때만(칸 전부 밴드 먼저). */
export type StrengthTemplate = { id: string; name?: string; focus: string; minutes: number; slots: readonly StrengthSlot[]; band?: true };

/**
 * 고르는 규칙(routines.json pick): 분으로 고르는 사다리(그 분 이하에서 가장 긴 틀) · 걷기 앞 사다리 ·
 * 근력뿐인 날(제자리) · 대회 날 · 추운 날(coldBelowC ℃ 아래면 흐리게 제안) · 장거리 뒤 틀 id · 초점 틀이 없을 때 쓸 초점.
 */
export type KitPickRules = {
  warmup: { ladder: readonly string[]; walk: readonly string[]; strength: string; race: string; cold: string; coldBelowC: number };
  cooldown: { ladder: readonly string[]; long: string };
  strength: { fallback: string };
};

/** 틀 묶음 — routines.json 판 2 문서를 kitRoutinesFrom 으로 바꿔 넘겨요(사이트 · 앱 같은 함수). */
export type KitRoutines = {
  slots: { warmup: Readonly<Record<string, KitSlotSpec>>; cooldown: Readonly<Record<string, KitSlotSpec>> };
  easy: readonly EasyTemplate[];
  strength: readonly StrengthTemplate[];
  pick: KitPickRules;
};

// ── routines.json 판 2 문서 → KitRoutines(꼴만 바꿔요 · 메우는 값 없음) ──

/** 자료 칸에만 쓰는 값(먼저 쓸 동작 · 옛 동작 · 옛 횟수 · 초)이 붙은 칸. */
type DocExtra = { prefer?: unknown; from?: string; reps?: number; sec?: number };
type DocRoutine =
  | { id: string; kind: "warmup" | "cooldown"; name: string; minutes: number; slots: readonly (EasySlot & DocExtra)[]; spot?: boolean }
  | { id: string; kind: "strength"; name: string; focus: string; minutes: number; slots: readonly (StrengthSlot & DocExtra)[]; band?: boolean }
  | { id: string; kind: "drill" | "release"; [key: string]: unknown };
type DocProgram =
  | { id: string; kind: "cooldown"; name: string; minutes: number; slots: readonly (EasySlot & DocExtra)[] }
  | { id: string; kind: "strength"; name: string; minutes: number; phases: readonly Readonly<Record<"A" | "B", readonly (StrengthSlot & DocExtra)[]>>[] };
/** routines.json 판 2 문서 중 lib/kit 이 읽는 부분(부르는 쪽이 JSON 을 읽어 넘김 · 이 폴더는 data/ 를 불러오지 않음). */
export type KitRoutinesDoc = {
  version: number;
  slots: { warmup: Readonly<Record<string, KitSlotSpec>>; cooldown: Readonly<Record<string, KitSlotSpec>> };
  routines: readonly DocRoutine[];
  programs: readonly DocProgram[];
  pick: KitPickRules;
};

/** 프로그램 하루 → 근력 틀 초점 이름(program:id:단계:날). */
export const programFocus = (program: string, phase: number, day: "A" | "B") => `program:${program}:${phase}:${day}`;
/** 마무리 프로그램 → 마무리 틀 id(program-id). */
export const programTemplate = (program: string) => `program-${program}`;

/** 자료에만 쓰는 칸 값 빼기. */
function bare<T extends object>(slot: T & DocExtra): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(slot)) if (key !== "prefer" && key !== "from" && key !== "reps" && key !== "sec") out[key] = value;
  return out as T;
}

/**
 * routines.json 판 2 → 틀 묶음. 하는 일은 꼴 바꾸기뿐: routines 를 종류로 나누고(드릴 · 풀어 주기는 안 씀),
 * 자료에만 쓰는 칸 값(prefer · from · reps · sec)을 빼고, 프로그램을 틀로 펴요
 * (마무리 프로그램 = 마무리 틀 program-id · 근력 프로그램 날 = 근력 틀 id:단계날 · 초점 program:id:단계:날). pick 은 그대로.
 */
export function kitRoutinesFrom(doc: KitRoutinesDoc): KitRoutines {
  if (doc.version !== 2) throw new Error(`lib/kit: routines.json 판 ${doc.version} — 판 2가 필요해요`);
  const spec = (table: Readonly<Record<string, KitSlotSpec>>) => Object.fromEntries(Object.entries(table).map(([slot, item]) => [slot, { parts: item.parts, moves: item.moves }]));
  const easy: EasyTemplate[] = [];
  const strength: StrengthTemplate[] = [];
  for (const routine of doc.routines) {
    if (routine.kind === "warmup" || routine.kind === "cooldown") {
      const { id, kind, name, minutes, spot } = routine;
      easy.push({ id, kind, name, minutes, slots: routine.slots.map((slot) => bare<EasySlot>(slot)), ...(spot ? { spot: true as const } : {}) });
    } else if (routine.kind === "strength") {
      const { id, name, focus, minutes, band } = routine;
      strength.push({ id, name, focus, minutes, slots: routine.slots.map((slot) => bare<StrengthSlot>(slot)), ...(band ? { band: true as const } : {}) });
    }
  }
  for (const program of doc.programs) {
    if (program.kind === "cooldown") {
      easy.push({ id: programTemplate(program.id), kind: "cooldown", name: program.name, minutes: program.minutes, slots: program.slots.map((slot) => bare<EasySlot>(slot)) });
      continue;
    }
    program.phases.forEach((phase, i) => {
      for (const day of ["A", "B"] as const)
        strength.push({ id: `${program.id}:${i}${day}`, name: program.name, focus: programFocus(program.id, i, day), minutes: program.minutes, slots: phase[day].map((slot) => bare<StrengthSlot>(slot)) });
    });
  }
  return { slots: { warmup: spec(doc.slots.warmup), cooldown: spec(doc.slots.cooldown) }, easy, strength, pick: doc.pick };
}

export const easyTemplateById = (routines: KitRoutines, id: string) => routines.easy.find((item) => item.id === id);
export const strengthTemplateById = (routines: KitRoutines, id: string) => routines.strength.find((item) => item.id === id);

const idOf = (item: SlotCandidate) => (typeof item === "string" ? item : item[0]);

/** 칸의 후보 id(그 수준에서 열린 것만 · 앞이 먼저). */
export function slotCandidates(routines: KitRoutines, kind: "warmup" | "cooldown", slot: string, level: KitLevel): string[] {
  return (routines.slots[kind][slot]?.moves ?? []).filter((item) => typeof item === "string" || level >= item[1]).map(idOf);
}

/** 칸이 맡는 부위(§64-2 나 · 다 표의 "부위" 칸). */
export const slotParts = (routines: KitRoutines, kind: "warmup" | "cooldown", slot: string): readonly string[] => routines.slots[kind][slot]?.parts ?? [];

/** 준비 · 마무리 후보 전부(수준 문 없이). */
export function allCandidates(routines: KitRoutines, kind: "warmup" | "cooldown"): string[] {
  return [...new Set(Object.values(routines.slots[kind]).flatMap((spec) => spec.moves.map(idOf)))];
}
