// 준비 · 마무리 틀(§64-2 나 · 다): 칸(부위) 순서 + 칸마다 후보. 루틴 id 는 옛 id 그대로(저장해 둔 블록이 안 깨짐).
// 자료 방의 routines.json 판 2(21-D2)가 나오면 이 표를 그 자료에서 읽게 바꿔요 — id · 칸 · 후보는 같게.
import type { KitLevel } from "./types";

/** 후보 한 개: id, 또는 [id, 이 수준부터]. */
export type SlotCandidate = string | readonly [string, KitLevel];

/**
 * 준비 칸 8개 · 후보 33동작(§64-2 나 표 31 + T 칸에 러너 팔치기 · 서서 무릎 · 팔꿈치).
 * 5분 넘는 틀은 칸마다 후보 4개 이상(12/12 총괄 결정) → 최근 2번을 빼도 2개 넘게 남아 날짜 씨앗이 섞어요.
 * "후보 2개면 번갈아"는 후보가 모자란 칸(P 걷기 칸 · D 첫걸음 · S)의 마지막 길로만 남아요.
 */
export const WARMUP_SLOTS: Readonly<Record<string, readonly SlotCandidate[]>> = {
  // P 몸 데우기(온몸): 잔발 · 하이 니는 중급부터(§64-2 라). 온몸 동작이 걷기 · 조깅 · 팔 벌려 딛기 3개뿐이라 초급까지는 P 칸이 3개(제자리 틀은 2개).
  P: ["brisk-walk", "easy-jog", "step-jack", ["high-knees", 5], ["fast-feet", 5]],
  // A 발목 · 종아리
  A: ["ankle-circle", "calf-pump", "heel-toe-walk", "calf-raise"],
  // H 고관절 · 엉덩이
  H: ["hip-circle", "leg-swing-side", "knee-hug", "leg-cradle", "side-shuffle", "lunge-reach", "carioca"],
  // B 다리 뒤
  B: ["leg-swing-front", "toy-soldier", "good-morning", "butt-kicks"],
  // F 다리 앞
  F: ["walking-lunge", "quad-pull", "squat", "reverse-lunge", "side-lunge"],
  // T 몸통 · 팔: 표의 3개 + 서서 맨몸 근력 중 가볍게 움직이는 2개(러너 팔치기 · 서서 무릎 · 팔꿈치).
  T: ["torso-twist", "lunge-twist", "arm-circle", "arm-swing", "standing-knee-elbow"],
  // D 드릴: 첫걸음 ~ 입문은 A 마치만 · 스킵 등은 초급부터 · 잔발은 중급부터.
  D: ["a-march", ["a-skip", 4], ["high-knees", 4], ["butt-kicks", 4], ["carioca", 4], ["fast-feet", 5]],
  // S 가속: 초급부터(가속 동작은 하나뿐).
  S: [["strides", 4]],
};

/**
 * 마무리 칸 8개 · 후보 22동작(§64-2 다 표 20 + G 칸에 무릎 당겨 안기 · 다리 안아 올리기 — 둘 다 서서 맨몸 엉덩이 준비 동작).
 * 칸마다 표의 부위(C · K 종아리 · 발 / Q 다리 · 엉덩이 / M · N 다리 / G 엉덩이 / U 코어 · 상체) 안에서 4개 이상 — 표의 동작이 먼저 적혀 있어요.
 * 칸끼리 후보를 나눠 써서(C ↔ K · Q ↔ G) 같은 칸이 둘인 틀(C C K K · Q Q G G)도 둘째 칸에 2개 넘게 남게 K · G 는 5개.
 * W(걷기 · 숨)는 서서 맨몸 온몸 정리 동작이 2개뿐이라 번갈아요(분이 있는 W 는 천천히 걷기로 고정).
 */
export const COOLDOWN_SLOTS: Readonly<Record<string, readonly SlotCandidate[]>> = {
  W: ["slow-walk", "deep-breath"],
  C: ["calf-stretch", "soleus-stretch", "standing-shin-stretch", "standing-toe-stretch"],
  K: ["standing-shin-stretch", "standing-toe-stretch", "ankle-circle", "soleus-stretch", "calf-stretch"],
  Q: ["quad-stretch", "standing-hip-flexor-stretch", "it-band-stretch", "standing-figure-four", "adductor-stretch"],
  M: ["standing-hamstring-stretch", "forward-fold", "wide-fold", "adductor-stretch"],
  N: ["adductor-stretch", "wide-fold", "forward-fold", "standing-hamstring-stretch"],
  G: ["standing-figure-four", "it-band-stretch", "standing-hip-flexor-stretch", "knee-hug", "leg-cradle"],
  U: ["side-bend-stretch", "standing-twist", "standing-cat-cow", "chest-opener", "cross-arm-stretch"],
};

/** 틀의 칸 하나: fill = 걷기 · 조깅으로 채울 분 · fixed = 이 동작으로 · only = 이 틀에서는 이 후보만 · sets = 가속 횟수 [초급, 중급부터]. */
export type EasySlot = { slot: string; fill?: number; fixed?: string; only?: readonly string[]; sets?: readonly [number, number] };
export type EasyTemplate = { id: string; kind: "warmup" | "cooldown"; name: string; minutes: number; slots: readonly EasySlot[]; spot?: true };

const s = (slot: string, extra: Omit<EasySlot, "slot"> = {}): EasySlot => ({ slot, ...extra });
const list = (text: string) => text.split(" ").map((slot) => s(slot));

export const WARMUP_TEMPLATES: readonly EasyTemplate[] = [
  { id: "warmup-walk-3", kind: "warmup", name: "걷기 전", minutes: 3, slots: list("A H B") },
  { id: "warmup-easy-5", kind: "warmup", name: "가볍게", minutes: 5, slots: [s("P", { fill: 1 }), ...list("A H B F")] },
  { id: "warmup-dynamic-8", kind: "warmup", name: "동적", minutes: 8, slots: [s("P", { fill: 2 }), ...list("A H H B F T")] },
  { id: "warmup-cold-10", kind: "warmup", name: "추운 날", minutes: 10, slots: [s("P", { fill: 3 }), ...list("A H H B F T"), s("P", { fill: 1 })] },
  { id: "warmup-interval-12", kind: "warmup", name: "인터벌 전", minutes: 12, slots: [s("P", { fill: 4, fixed: "easy-jog" }), ...list("A H B F T D D"), s("S", { sets: [2, 3] })] },
  { id: "warmup-race-15", kind: "warmup", name: "대회 날", minutes: 15, slots: [s("P", { fill: 6, fixed: "easy-jog" }), ...list("A H H B F T D D"), s("S", { sets: [4, 4] })] },
  // 근력만 하는 날(새 틀): 제자리 동작만 — P 는 팔 벌려 딛기 · 제자리 걷기.
  { id: "warmup-spot-5", kind: "warmup", name: "근력 전", minutes: 5, slots: [s("P", { fill: 1, only: ["step-jack", "brisk-walk"] }), ...list("A H B F T")], spot: true },
];

export const COOLDOWN_TEMPLATES: readonly EasyTemplate[] = [
  { id: "cooldown-walk-3", kind: "cooldown", name: "걷기 뒤", minutes: 3, slots: [s("W", { fill: 1, fixed: "slow-walk" }), ...list("C Q")] },
  { id: "cooldown-stretch-5", kind: "cooldown", name: "스트레칭", minutes: 5, slots: [s("W", { fill: 1, fixed: "slow-walk" }), ...list("C Q M G")] },
  { id: "cooldown-calf-foot-6", kind: "cooldown", name: "종아리 · 발", minutes: 6, slots: list("W C C K K") },
  { id: "cooldown-hip-8", kind: "cooldown", name: "고관절", minutes: 8, slots: list("W Q Q G G N U") },
  { id: "cooldown-full-10", kind: "cooldown", name: "온몸", minutes: 10, slots: [s("W", { fill: 2, fixed: "slow-walk" }), ...list("C C K Q M N G U")] },
  // 장거리 뒤: 걷기 3분 · 모든 칸 한 번 + Q · M · G 둘째 동작 · U 둘 · 숨 고르기.
  { id: "cooldown-long-15", kind: "cooldown", name: "장거리 뒤", minutes: 15, slots: [s("W", { fill: 3, fixed: "slow-walk" }), ...list("C K Q M N G U Q M G U"), s("W", { fixed: "deep-breath" })] },
];

/** 근력만 하는 날 준비 틀 · 추운 날 틀(5℃ 아래 흐린 제안). */
export const SPOT_WARMUP = "warmup-spot-5";
export const COLD_WARMUP = "warmup-cold-10";
export const COLD_BELOW_C = 5;
/** 분으로 고르는 사다리(그 분 이하에서 가장 긴 틀). 대회 날 틀은 대회 날에만, 종아리 · 고관절 · 추운 날은 id 로만. */
export const WARMUP_LADDER = ["warmup-walk-3", "warmup-easy-5", "warmup-dynamic-8", "warmup-interval-12"] as const;
/** 걷기 앞 준비: 걷기 전 3분 → 가볍게 → 동적(드릴 · 가속 · 조깅 없음). */
export const WALK_LADDER = ["warmup-walk-3", "warmup-easy-5", "warmup-dynamic-8"] as const;
export const COOLDOWN_LADDER = ["cooldown-walk-3", "cooldown-stretch-5", "cooldown-full-10", "cooldown-long-15"] as const;

/** 칸이 맡는 부위(§64-2 나 · 다 표의 "부위" 칸). 드릴 · 가속은 자세 · 속도라 부위 없음. */
export const SLOT_PARTS: Readonly<Record<string, readonly string[]>> = {
  P: ["whole"], A: ["foot"], H: ["hip"], B: ["leg"], F: ["leg"], T: ["core", "upper"], D: [], S: [],
  W: ["whole"], C: ["foot"], K: ["foot"], Q: ["leg", "hip"], M: ["leg"], N: ["leg"], G: ["hip"], U: ["core", "upper"],
};

export const EASY_TEMPLATES: readonly EasyTemplate[] = [...WARMUP_TEMPLATES, ...COOLDOWN_TEMPLATES];
export const easyTemplateById = (id: string) => EASY_TEMPLATES.find((item) => item.id === id);

/** 칸의 후보 id(그 수준에서 열린 것만). */
export function slotCandidates(kind: "warmup" | "cooldown", slot: string, level: KitLevel): string[] {
  const table = kind === "warmup" ? WARMUP_SLOTS : COOLDOWN_SLOTS;
  return (table[slot] ?? []).filter((item) => typeof item === "string" || level >= item[1]).map((item) => (typeof item === "string" ? item : item[0]));
}

/** 준비(31) · 마무리(20) 후보 전부(수준 문 없이). */
export function allCandidates(kind: "warmup" | "cooldown"): string[] {
  const table = kind === "warmup" ? WARMUP_SLOTS : COOLDOWN_SLOTS;
  return [...new Set(Object.values(table).flatMap((items) => items.map((item) => (typeof item === "string" ? item : item[0]))))];
}
