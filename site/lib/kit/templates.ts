// 틀(§64-2 나 · 다 · 64-3 나): 칸 순서 + 칸마다 후보. 표 값은 lib/kit 에 없어요 — 자료 방 routines.json 판 2(21-D2)가 하나뿐인 원본이고,
// 부르는 쪽이 동작 목록처럼 틀 묶음(KitRoutines)을 넘겨요(이 폴더는 data/ 를 불러오지 않음 · 앱이 그대로 복사).
// 여기에는 틀의 꼴(자료형)과 틀을 읽는 계산만 있어요.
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

/** 틀 묶음 — 부르는 쪽이 routines.json 에서 만들어 넘겨요. */
export type KitRoutines = {
  slots: { warmup: Readonly<Record<string, KitSlotSpec>>; cooldown: Readonly<Record<string, KitSlotSpec>> };
  easy: readonly EasyTemplate[];
  strength: readonly StrengthTemplate[];
};

/** 근력만 하는 날 준비 틀 · 추운 날 틀(5℃ 아래 흐린 제안) · 대회 날 · 장거리 뒤 틀 id(§64-2 나 · 다 고르는 규칙). */
export const SPOT_WARMUP = "warmup-spot-5";
export const COLD_WARMUP = "warmup-cold-10";
export const RACE_WARMUP = "warmup-race-15";
export const LONG_COOLDOWN = "cooldown-long-15";
export const COLD_BELOW_C = 5;
/** 분으로 고르는 사다리(그 분 이하에서 가장 긴 틀). 대회 날 틀은 대회 날에만, 종아리 · 고관절 · 추운 날은 id 로만. */
export const WARMUP_LADDER = ["warmup-walk-3", "warmup-easy-5", "warmup-dynamic-8", "warmup-interval-12"] as const;
/** 걷기 앞 준비: 걷기 전 3분 → 가볍게 → 동적(드릴 · 가속 · 조깅 없음). */
export const WALK_LADDER = ["warmup-walk-3", "warmup-easy-5", "warmup-dynamic-8"] as const;
export const COOLDOWN_LADDER = ["cooldown-walk-3", "cooldown-stretch-5", "cooldown-full-10", "cooldown-long-15"] as const;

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
