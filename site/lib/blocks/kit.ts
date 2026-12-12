// 블록 줄 ↔ lib/kit 잇기(㉑ 21-P2 · §64-3 다 · 라 · 64-7 · 64-8). 순수 함수만 — 자료(틀 · 동작)는 부르는 쪽이 넘겨요(lib/blocks/kit-data.ts).
// 블록에는 틀 id(routineId)만 담겨요. 동작 목록은 시작하는 기기에서 그 기기의 자리 · 도구 · 날짜 · 최근 기록으로 만들어요(startLine).
// 만든 목록은 진행 상태(기기 저장)에만 들어가고 블록 줄 · 서버로는 안 가요.
import {
  buildCooldown,
  buildStrength,
  buildWarmup,
  easierOf,
  easyOk,
  easyTemplateById,
  fitToSetup,
  inSetup,
  outsideSetup,
  programTemplate,
  SEC_PER_METER,
  shownMinutes,
  strengthTemplateById,
  swapCandidates,
  totalSeconds,
  indexMoves,
  type EasierResult,
  type KitItem,
  type KitKind,
  type KitLevel,
  type KitMove,
  type KitNext,
  type KitRecent,
  type KitRoutines,
  type KitSetup,
  type PlainItem,
} from "../kit";
import type { Block, BlockKind, BlockLine, MoveRef } from "./types";

export type KitData = {
  routines: KitRoutines;
  moves: readonly KitMove[];
  /** routines.json aliases(옛 id → 새 id) */
  aliases: Readonly<Record<string, string>>;
  /** 프로그램 id → 종류 */
  programs: Readonly<Record<string, "strength" | "cooldown">>;
  /** 줄이 정해진 틀(드릴 · 풀어 주기) */
  fixed: Readonly<Record<string, { kind: "drill" | "release"; name: string; minutes: number; moves: MoveRef[] }>>;
  names: Readonly<Record<string, string>>;
};

// ── 옛 블록 id 풀기 ──

/**
 * 옛 블록 자리 id(⑱-17 line.ts 가 블록에 담던 이름 · 오늘 N분의 근력 10분) → routines.json 판 2 틀 id.
 * routines.json aliases 에는 폼롤러 8분 하나만 있어서, 블록 자리 이름은 여기서 이어 줘요.
 */
export const OLD_SLOT_IDS: Readonly<Record<string, string>> = {
  "warmup-5": "warmup-easy-5",
  "warmup-8": "warmup-dynamic-8",
  "warmup-12": "warmup-interval-12",
  "warmup-walk-3": "warmup-walk-3",
  "cooldown-5": "cooldown-stretch-5",
  "cooldown-10": "cooldown-full-10",
  "cooldown-long-15": "cooldown-long-15",
  "cooldown-walk-3": "cooldown-walk-3",
  "strength-10": "strength-beginner-10",
};

/** 블록에 담긴 id → 지금 틀 id: aliases → 옛 블록 자리 → 프로그램(근력 = 첫 단계 A 날 · 마무리 = program-id) → 그대로. */
export function templateIdOf(id: string, data: Pick<KitData, "aliases" | "programs">): string {
  const alias = data.aliases[id] ?? OLD_SLOT_IDS[id];
  if (alias) return alias;
  const program = data.programs[id];
  if (program === "strength") return `${id}:0A`;
  if (program === "cooldown") return programTemplate(id);
  return id;
}

// ── 앞뒤 블록 ──

/** 달린 훈련 → lib/kit run 꼬리표(인터벌 · 언덕 뒤 = 종아리 · 엉덩이 먼저 · 긴 달리기 뒤 = 장거리 뒤). */
function runTag(block: Block | undefined): string | undefined {
  const kind = block?.workout?.kind;
  if (kind === "interval") return "interval";
  if (kind === "hill") return "hill";
  if (kind === "lsd" || kind === "walkrunLong" || kind === "long") return "long";
  return undefined;
}
const nextOf = (kind: BlockKind | undefined): KitNext | undefined =>
  kind === "run" || kind === "walk" || kind === "strength" || kind === "drill" ? kind : undefined;

/** 준비는 바로 다음 블록, 마무리는 바로 앞 블록을 봐요(제안 블록은 건너뜀). */
export function neighborOf(line: Pick<BlockLine, "blocks">, index: number): { next?: KitNext; run?: string } {
  const blocks = line.blocks;
  const kind = blocks[index]?.kind;
  const step = kind === "cooldown" ? -1 : 1;
  let at = index + step;
  while (blocks[at]?.suggested) at += step;
  const other = blocks[at];
  return { next: nextOf(other?.kind), run: runTag(other) };
}

// ── 시작할 때 목록 만들기 ──

export type KitStart = {
  data: KitData;
  /** 이 기기의 오늘 자리 · 도구(근력만 씀 · 준비 · 마무리는 늘 서서 · 맨몸) */
  setup: KitSetup;
  /** 그날("YYYY-MM-DD") */
  date: string;
  level: KitLevel;
  /** 종류별 최근 목록(새것 먼저) — 기기 안 값 */
  recent?: (kind: "warmup" | "cooldown" | "strength", salt: string) => KitRecent;
  tempC?: number | null;
};

export type KitBuilt = {
  blockId: string;
  kind: "warmup" | "cooldown" | "strength" | "fixed";
  template: string | null;
  /** 잰 분(lib/kit 결과 .minutes) — 화면은 늘 이 값 */
  minutes: number;
  items: KitItem[];
  moves: MoveRef[];
};

/** lib/kit 한 줄 → 진행 화면 동작 줄(MoveRef). m 동작은 1m = 1초로(lib/kit SEC_PER_METER). */
export const moveRefOf = (item: Pick<KitItem, "move" | "reps" | "sec" | "m" | "sets" | "restSec">): MoveRef => ({
  moveId: item.move,
  ...(item.reps != null ? { reps: item.reps } : { sec: item.sec ?? Math.round((item.m ?? 0) * SEC_PER_METER) }),
  sets: item.sets,
  restSec: item.restSec ?? 0,
});
const kitItemOf = (ref: MoveRef): KitItem => ({ slot: "", move: ref.moveId, ...(ref.reps != null ? { reps: ref.reps } : { sec: ref.sec ?? 0 }), sets: ref.sets, restSec: ref.restSec });

/**
 * 블록 하나의 목록을 만들어요. 동작 줄이 이미 있는 블록(옛 블록 · 내 루틴)은 그대로 두고 null.
 * 준비 · 마무리 = buildWarmup · buildCooldown(다음 블록이 근력이면 제자리 틀) · 근력 = buildStrength · 드릴 · 풀어 주기 = 정해진 줄.
 */
export function buildKitBlock(line: Pick<BlockLine, "blocks">, index: number, ctx: KitStart): KitBuilt | null {
  const block = line.blocks[index];
  if (!block || block.moves?.length) return null;
  const { data } = ctx;
  const id = block.routineId ? templateIdOf(block.routineId, data) : undefined;
  const salt = block.id;
  const fixed = id ? data.fixed[id] : undefined;
  if (fixed) {
    const items = fixed.moves.map(kitItemOf);
    return { blockId: block.id, kind: "fixed", template: id!, minutes: shownMinutes(totalSeconds(items, indexMoves(data.moves))), items, moves: fixed.moves.map((ref) => ({ ...ref })) };
  }
  if (block.kind === "warmup" || block.kind === "cooldown") {
    const around = neighborOf(line, index);
    const saved = id ? easyTemplateById(data.routines, id) : undefined;
    // 다음 블록이 근력이면 블록에 담긴 틀보다 제자리 틀(근력만 하는 날 · §64-9 1).
    const template = saved?.kind === block.kind && !(block.kind === "warmup" && around.next === "strength") ? saved.id : undefined;
    const input = {
      moves: data.moves,
      routines: data.routines,
      date: ctx.date,
      minutes: block.min,
      level: ctx.level,
      next: around.next,
      run: around.run,
      template,
      recent: ctx.recent?.(block.kind, salt) ?? [],
      salt,
      tempC: ctx.tempC ?? null,
    };
    const made = block.kind === "warmup" ? buildWarmup(input) : buildCooldown(input);
    return { blockId: block.id, kind: block.kind, template: made.template, minutes: made.minutes, items: made.items, moves: made.items.map(moveRefOf) };
  }
  if (block.kind === "strength") {
    const saved = id ? strengthTemplateById(data.routines, id) : undefined;
    const made = buildStrength({
      moves: data.moves,
      routines: data.routines,
      date: ctx.date,
      minutes: block.min,
      setup: ctx.setup,
      focus: saved?.focus ?? "full",
      template: saved?.id,
      level: ctx.level,
      recent: ctx.recent?.("strength", salt) ?? [],
      salt,
    });
    return { blockId: block.id, kind: "strength", template: made.template, minutes: made.minutes, items: made.items, moves: made.items.map(moveRefOf) };
  }
  return null;
}

/**
 * 시작하는 기기에서 줄의 목록을 채운 사본(넘겨받은 줄은 그대로). 채운 블록의 분 = 잰 분(0분이면 블록 분 그대로).
 * 이 사본은 진행 상태(기기 저장)에만 써요 — 블록 줄 저장 · 서버로 보내지 않아요.
 */
export function startLine<L extends Pick<BlockLine, "blocks">>(line: L, ctx: KitStart): { line: L; built: KitBuilt[] } {
  const built: KitBuilt[] = [];
  const blocks = line.blocks.map((block, index) => {
    if (block.suggested) return block;
    const made = buildKitBlock(line, index, ctx);
    if (!made || !made.moves.length) return block;
    built.push(made);
    return { ...block, min: made.minutes > 0 ? made.minutes : block.min, moves: made.moves };
  });
  return { line: { ...line, blocks }, built };
}

/** 줄의 수준: 달리기 · 걷기 블록이 만든 수준 중 가장 높은 것, 없으면 fallback(회원 수준 · 기본 입문 3 · ★2 · 1세트). */
export function kitLevelOf(line: Pick<BlockLine, "blocks">, fallback: KitLevel = 3): KitLevel {
  const levels = line.blocks.map((block) => block.workout?.level).filter((level): level is NonNullable<typeof level> => typeof level === "number");
  return (levels.length ? Math.max(...levels) : fallback) as KitLevel;
}

/** 틀이 맡는 블록인가(동작 줄 없이 틀 id 로 시작할 때 목록을 만드는 블록). */
export const isKitBlock = (block: Pick<Block, "kind" | "moves" | "routineId">) =>
  !block.moves?.length && (block.kind === "warmup" || block.kind === "cooldown" || block.kind === "strength" || (!!block.routineId && (block.kind === "drill")));

// ── 타이머 [다른 동작으로] · [쉬운 걸로] (§64-3 라) ──

/** 블록 종류 → lib/kit 바꾸기 종류(드릴 · 쉬기는 없음 = 버튼 없음). */
export const kitKindOf = (kind: BlockKind): KitKind | null => (kind === "warmup" || kind === "cooldown" || kind === "strength" ? kind : null);

export type MoveChoices = {
  /** 같은 부위 · 오늘 조합 안 · 수준 안 · 이 블록에 없는 동작 3개까지(없으면 빈 칸 = 버튼 숨김) */
  swap: string[];
  /** 쉬운 동작 · 아니면 절반. 바꿀 것이 없으면 null(버튼 숨김) */
  easier: EasierResult | null;
};

/** 지금 동작의 바꾸기 후보 · 쉬운 걸로. 고르는 규칙은 전부 lib/kit(swapCandidates · easierOf). */
export function moveChoices(moveId: string, blockKind: BlockKind, ctx: { data: KitData; setup: KitSetup; level: KitLevel }, exclude: readonly string[] = [], value?: number): MoveChoices {
  const kind = kitKindOf(blockKind);
  if (!kind) return { swap: [], easier: null };
  const base = { moves: ctx.data.moves, routines: ctx.data.routines, setup: ctx.setup, level: ctx.level, kind };
  const swap = swapCandidates(moveId, { ...base, exclude });
  const easy = easierOf(moveId, base, value);
  const same = easy.kind === "half" && value != null && easy.value >= value;
  return { swap, easier: same ? null : easy };
}

// ── 편집기 서랍 · 내 루틴 [맞추기] (§64-7) ──

export type DrawerKind = "warmup" | "cooldown" | "strength";
export type DrawerTab = "moves" | "release";
export type DrawerModel = {
  /** 내 조합 안(먼저) */
  inside: KitMove[];
  /** [전체]를 누르면 더 보이는 것(근력만 · 준비 · 마무리는 늘 비어요) */
  outside: KitMove[];
  /** 풀어 주기 탭이 있는가(마무리 서랍) */
  tabs: DrawerTab[];
};

const WARM_GROUPS = new Set<KitMove["group"]>(["warmup", "drill"]);
const COOL_GROUPS = new Set<KitMove["group"]>(["stretch"]);

/**
 * 서랍 목록: 근력 = 오늘 조합 안(꼭 필요한 것 · 덤벨 · 폼롤러 없음) 먼저 · [전체]로 나머지.
 * 준비 · 마무리 = 서서 · 맨몸만(대답과 상관없음) · 마무리의 바닥 늘이기 · 폼롤러는 풀어 주기 탭.
 */
export function drawerModel(kind: DrawerKind, tab: DrawerTab, setup: KitSetup, moves: readonly KitMove[]): DrawerModel {
  if (kind === "strength") {
    const all = moves.filter((move) => move.group === "strength");
    const ok = (move: KitMove) => inSetup(move, setup) && !move.need;
    return { inside: all.filter(ok), outside: all.filter((move) => !ok(move)), tabs: ["moves"] };
  }
  const tabs: DrawerTab[] = kind === "cooldown" ? ["moves", "release"] : ["moves"];
  if (tab === "release" && kind === "cooldown") return { inside: moves.filter((move) => (move.group === "stretch" || move.group === "foam") && !easyOk(move)), outside: [], tabs };
  const groups = kind === "warmup" ? WARM_GROUPS : COOL_GROUPS;
  return { inside: moves.filter((move) => groups.has(move.group) && easyOk(move)), outside: [], tabs };
}

const plainOf = (ref: MoveRef): PlainItem => ({ move: ref.moveId, ...(ref.reps != null ? { reps: ref.reps } : { sec: ref.sec ?? 0 }), sets: ref.sets, restSec: ref.restSec });
const refOf = (item: PlainItem): MoveRef => ({ moveId: item.move, ...(item.reps != null ? { reps: item.reps } : { sec: item.sec ?? Math.round((item.m ?? 0) * SEC_PER_METER) }), sets: item.sets, restSec: item.restSec ?? 0 });

/** 내 루틴에서 오늘 조합 밖 동작(작은 점). 없으면 [맞추기]도 숨김. */
export const mineOutside = (moves: readonly MoveRef[], setup: KitSetup, data: Pick<KitData, "moves">) => outsideSetup(moves.map(plainOf), data.moves, setup);

/** 내 루틴 [맞추기]: 조합 밖 동작만 lib/kit fitToSetup 으로 바꾼 새 줄(사람이 누를 때만). */
export function fitMine(moves: readonly MoveRef[], setup: KitSetup, level: KitLevel, data: Pick<KitData, "moves">): { moves: MoveRef[]; changed: { from: string; to: string }[] } {
  const result = fitToSetup(moves.map(plainOf), data.moves, setup, level);
  return { moves: result.items.map(refOf), changed: result.changed };
}

/**
 * 고른 것 → 진행 화면에 넣을 값. 다른 동작 · 쉬운 동작: 단위가 같으면 지금 값 그대로, 다르면 새 동작 기준 값(m 는 초로).
 * 절반: 같은 동작 · lib/kit 이 준 절반 값 · was = 줄이기 전 값.
 */
export function changeOf(
  pick: { kind: "swap" | "move"; move: string } | Extract<EasierResult, { kind: "half" }>,
  current: { reps?: number; sec: number },
  data: Pick<KitData, "moves">,
): { moveId: string; reps?: number; sec?: number; was?: number } {
  const now = current.reps != null ? { unit: "reps" as const, value: current.reps } : { unit: "sec" as const, value: current.sec };
  if (pick.kind === "half") return { moveId: pick.move, ...(pick.unit === "reps" ? { reps: pick.value } : { sec: pick.value }), was: now.value };
  const dose = data.moves.find((move) => move.id === pick.move)?.dose;
  const unit = dose?.unit === "reps" ? "reps" : "sec";
  const value = unit === now.unit ? now.value : Math.round((dose?.value ?? now.value) * (dose?.unit === "m" ? SEC_PER_METER : 1));
  return { moveId: pick.move, ...(unit === "reps" ? { reps: value } : { sec: value }) };
}
