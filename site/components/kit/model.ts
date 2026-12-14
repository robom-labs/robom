// 사이트 근력 탭 · 사전 동작 거르기(21-W1 · REVISION §64-7 · 64-8)의 계산 — 순수 함수만(자료는 부르는 쪽이 넘겨요).
// 짜기 · 거르기 규칙은 lib/kit 한 벌을 그대로 써요. 여기는 화면 말(칩 낱말) · 사전 거르기 · 카드 아이콘 고르기뿐.
// 자리 · 도구 값은 기기 안(robom:strength:setup:v1)에만 — 주소 · 요청에 넣지 않아요(§64-8).
import { startLine, moveRefOf, type KitBuilt, type KitData } from "@/lib/blocks/kit";
import type { BlockLine } from "@/lib/blocks/types";
import { buildStrength, inSetup, type KitGear, type KitLevel, type KitMove, type KitNeed, type KitPart, type KitRecent, type KitRoutines, type KitSetup, type StrengthRoutine } from "@/lib/kit";

/** 기기 안 한 칸(앱과 같은 이름 · lib/kit KitSetupState 꼴). */
export const KIT_SETUP_KEY = "robom:strength:setup:v1";

/** 손님 · 값 없음 수준 = 입문(★2 까지 · 1세트 · 뜀 0 · §64-8). 회원은 sync_pull settings.fit_level(components/kit/member-level · 읽기만). */
export const SITE_LEVEL: KitLevel = 3;

/** 칩 낱말(어디서나 같은 넷 · §64-1). */
export const PLACE_WORD = { stand: "서서만", floor: "바닥 OK" } as const;
export const TOOL_WORD = { none: "맨몸", band: "밴드" } as const;
export const placeWord = (setup: KitSetup) => (setup.floor ? PLACE_WORD.floor : PLACE_WORD.stand);
export const toolWord = (setup: KitSetup) => (setup.band ? TOOL_WORD.band : TOOL_WORD.none);

/** 근력 탭 부위 칩(초점) · 분 칩(§64-7). */
export const FOCUS_CHIPS = [
  { value: "full", label: "온몸" },
  { value: "leg", label: "다리" },
  { value: "hip", label: "엉덩이" },
  { value: "core", label: "코어" },
  { value: "upper", label: "상체" },
  { value: "foot", label: "종아리 · 발" },
] as const;
export type SiteFocus = (typeof FOCUS_CHIPS)[number]["value"];
export const MINUTE_CHIPS = [10, 15, 20, 30] as const;
export type SiteMinutes = (typeof MINUTE_CHIPS)[number];

export type StrengthAsk = { moves: readonly KitMove[]; routines: KitRoutines; setup: KitSetup; focus: SiteFocus; minutes: number; date: string; reroll?: number; recent?: KitRecent; level?: KitLevel };

/** 근력 목록 한 벌(lib/kit buildStrength · 회원 수준, 없으면 입문). recent = 이 기기 최근 목록(robom:kit:recent:v1 근력 · 오늘 이 블록 것 빼고) → 최근 2개에 나온 동작은 뒤로. */
export function strengthList(ask: StrengthAsk): StrengthRoutine {
  return buildStrength({ moves: ask.moves, routines: ask.routines, date: ask.date, minutes: ask.minutes, setup: ask.setup, focus: ask.focus, level: ask.level ?? SITE_LEVEL, reroll: ask.reroll ?? 0, recent: ask.recent ?? [] });
}

export type DayBuilt = KitBuilt & { title: string };
export type StrengthDay = { routine: StrengthRoutine; line: BlockLine; built: DayBuilt[] };

/**
 * 근력 탭 하루 줄(§64-2 · 64-9 ①): 준비(제자리 · 서서 맨몸) → 근력(탭에 보이는 목록 그대로) → 마무리(서서 늘이기, 30분이면 5분 · 아니면 3분).
 * 준비 · 마무리는 따라 하기(21-P2)와 같은 lib/blocks startLine 으로 만들어요 — 자리 · 도구 대답과 상관없이 늘 서서 · 맨몸.
 */
export function strengthDay(ask: StrengthAsk & { data: KitData }): StrengthDay {
  const routine = strengthList(ask);
  const base: BlockLine = {
    id: `kit-${ask.date}`, date: ask.date, slot: null, name: `근력 ${ask.minutes}분`, updatedAt: 0,
    blocks: [
      { id: "kit-warmup", kind: "warmup", title: "준비", min: 5 },
      { id: "kit-strength", kind: "strength", title: "근력", min: routine.minutes || ask.minutes, ...(routine.template ? { routineId: routine.template } : {}), moves: routine.items.map(moveRefOf) },
      { id: "kit-cooldown", kind: "cooldown", title: "마무리", min: ask.minutes >= 30 ? 5 : 3 },
    ],
  };
  const made = startLine(base, { data: ask.data, setup: ask.setup, date: ask.date, level: ask.level ?? SITE_LEVEL });
  const strength: KitBuilt = { blockId: "kit-strength", kind: "strength", template: routine.template, minutes: routine.minutes, items: routine.items, moves: routine.items.map(moveRefOf) };
  const title = (id: string) => base.blocks.find((block) => block.id === id)?.title ?? "";
  const built = [made.built.find((block) => block.kind === "warmup"), strength, made.built.find((block) => block.kind === "cooldown")]
    .filter((block): block is KitBuilt => !!block)
    .map((block) => ({ ...block, title: title(block.blockId) }));
  return { routine, line: made.line, built };
}

/** 한 줄 기준 글: "2 × 10회" · "1 × 30초" · "2 × 20m". */
export function itemDose(item: { reps?: number; sec?: number; m?: number; sets: number }): string {
  const [value, unit] = item.sec != null ? [item.sec, "초"] : item.m != null ? [item.m, "m"] : [item.reps ?? 0, "회"];
  return `${item.sets} × ${value}${unit}`;
}

/** 목록 동작들이 쓰는 근육(근육 지도 빛 · 겹침 없이 · 첫째 근육 먼저). */
export function musclesOfList(ids: readonly string[], musclesOf: (id: string) => readonly string[] | undefined): string[] {
  const out: string[] = [];
  for (const id of ids) for (const key of (musclesOf(id) ?? []).slice(0, 2)) if (!out.includes(key)) out.push(key);
  return out;
}

// ── 러닝 사전 › 동작 거르기(§64-7) ──

/** 사전 묶음 5: 준비 · 드릴 · 근력 · 마무리(서서 · 맨몸 늘이기) · 풀어 주기(바닥 늘이기 · 폼롤러). */
export const DICT_GROUPS = [
  { value: "warmup", label: "준비" },
  { value: "drill", label: "드릴" },
  { value: "strength", label: "근력" },
  { value: "cooldown", label: "마무리" },
  { value: "release", label: "풀어 주기" },
] as const;
export type DictGroup = (typeof DICT_GROUPS)[number]["value"];
export const DICT_PARTS = [
  { value: "leg", label: "다리" },
  { value: "hip", label: "엉덩이" },
  { value: "core", label: "코어" },
  { value: "upper", label: "상체" },
  { value: "foot", label: "종아리 · 발" },
] as const satisfies readonly { value: KitPart; label: string }[];
export const DICT_STANCES = [
  { value: "stand", label: PLACE_WORD.stand },
  { value: "floor", label: PLACE_WORD.floor },
] as const;
export const DICT_GEARS = [
  { value: "none", label: TOOL_WORD.none },
  { value: "band", label: TOOL_WORD.band },
  { value: "dumbbell", label: "덤벨" },
  { value: "foam", label: "폼롤러" },
] as const satisfies readonly { value: KitGear; label: string }[];

export function dictGroupOf(move: Pick<KitMove, "group" | "stance" | "gear">): DictGroup {
  if (move.group === "stretch") return move.stance === "stand" && move.gear === "none" ? "cooldown" : "release";
  if (move.group === "foam") return "release";
  return move.group;
}

/** 거르기: 줄마다 고른 값 중 하나(빈 줄 = 전부) · 뜀 없음. */
export type DictFilter = { stance: readonly KitMove["stance"][]; gear: readonly KitGear[]; part: readonly KitPart[]; group: readonly DictGroup[]; noJump: boolean };
export const ALL_FILTER: DictFilter = { stance: [], gear: [], part: [], group: [], noJump: false };

/** 내 조합 미리 고름: 조합은 포함 관계(바닥 OK ⊃ 서서만 · 밴드 ⊃ 맨몸) — lib/kit inSetup 과 같은 동작이 남아요. */
export function mySetupFilter(setup: KitSetup): DictFilter {
  return { ...ALL_FILTER, stance: setup.floor ? ["stand", "floor"] : ["stand"], gear: setup.band ? ["none", "band"] : ["none"] };
}

export const isAllFilter = (filter: DictFilter) => !filter.stance.length && !filter.gear.length && !filter.part.length && !filter.group.length && !filter.noJump;

export function matchDict(move: KitMove, filter: DictFilter): boolean {
  if (filter.stance.length && !filter.stance.includes(move.stance)) return false;
  if (filter.gear.length && !filter.gear.includes(move.gear)) return false;
  if (filter.part.length && !(move.part !== "whole" && filter.part.includes(move.part))) return false;
  if (filter.group.length && !filter.group.includes(dictGroupOf(move))) return false;
  if (filter.noJump && move.jump) return false;
  return true;
}

/** 한 줄에서 값 하나 켜고 끄기(새 값). */
export function toggleIn<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** 카드 아이콘(§64-7): 자리 · 도구 · 짚어도 됨 · 꼭 필요한 것. 꼭 필요한 것이 없으면 벽 · 기둥 아이콘 0. */
export type CardIcon = { kind: "stand" | "floor" | KitGear | "aid" | KitNeed; label: string };
export const NEED_WORD: Record<KitNeed, string> = { step: "계단", chair: "의자", frame: "문틀", anchor: "걸 곳" };
export const GEAR_WORD: Record<KitGear, string> = { none: TOOL_WORD.none, band: TOOL_WORD.band, dumbbell: "덤벨", foam: "폼롤러" };
export function cardIcons(move: Pick<KitMove, "stance" | "gear" | "aid" | "need">): CardIcon[] {
  const out: CardIcon[] = [
    move.stance === "floor" ? { kind: "floor", label: PLACE_WORD.floor } : { kind: "stand", label: PLACE_WORD.stand },
    { kind: move.gear, label: GEAR_WORD[move.gear] },
  ];
  if (move.aid) out.push({ kind: "aid", label: "짚어도 됨" });
  if (move.need) out.push({ kind: move.need, label: NEED_WORD[move.need] });
  return out;
}

/** 이 동작이 오늘 조합 안인가(사전 카드 흐리게 표시 없이 · 거르기와 같은 뜻). */
export const inMySetup = (move: KitMove, setup: KitSetup) => inSetup(move, setup);
