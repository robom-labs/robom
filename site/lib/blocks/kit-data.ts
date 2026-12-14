// 블록 줄이 쓰는 lib/kit 자료 한 벌: 틀 = routines.json 판 2(kitRoutinesFrom) · 동작 = moves.json 판 2(KitMove 꼴).
// 값은 자료 방 원본 그대로 읽기만 해요(고치지 않음). 계산은 lib/kit · lib/blocks/kit.ts 에 있어요.
import routinesDoc from "../../data/moves/routines.json";
import movesDoc from "../../data/moves/moves.json";
import { toKitMoves } from "../../data/moves/kit";
import { kitRoutinesFrom, type KitMove, type KitRoutines, type KitRoutinesDoc } from "../kit";
import type { MoveRef } from "./types";

type FixedItem = { move: string; reps?: number; sec?: number; m?: number; sets: number; restSec?: number };
type DocRoutine = { id: string; kind: string; name: string; minutes: number; items?: FixedItem[] };
type Doc = { routines: readonly DocRoutine[]; programs: readonly { id: string; kind: string; name: string }[]; aliases: Record<string, string> };

const doc = routinesDoc as unknown as Doc;

/** 틀 묶음(준비 · 마무리 · 근력 · 프로그램). */
export const KIT_ROUTINES: KitRoutines = kitRoutinesFrom(routinesDoc as unknown as KitRoutinesDoc);
/** 계산이 읽는 동작 133개. */
export const KIT_MOVES: readonly KitMove[] = toKitMoves((movesDoc as unknown as { moves: Parameters<typeof toKitMoves>[0] }).moves);
/** 옛 루틴 id → 새 id(routines.json aliases · 폼롤러 8분 → 풀어 주기). */
export const KIT_ALIASES: Readonly<Record<string, string>> = doc.aliases ?? {};
/** 프로그램 id → 종류(근력 · 마무리). */
export const KIT_PROGRAMS: Readonly<Record<string, "strength" | "cooldown">> = Object.fromEntries(doc.programs.map((item) => [item.id, item.kind === "cooldown" ? "cooldown" : "strength"]));

/** 줄이 정해진 루틴(드릴 · 풀어 주기): id → 이름 · 분 · 동작 줄. 자동으로 뽑지 않는 틀이라 그대로 써요. */
export const KIT_FIXED: Readonly<Record<string, { kind: "drill" | "release"; name: string; minutes: number; moves: MoveRef[] }>> = Object.fromEntries(
  doc.routines
    .filter((item) => (item.kind === "drill" || item.kind === "release") && Array.isArray(item.items))
    .map((item) => [
      item.id,
      {
        kind: item.kind as "drill" | "release",
        name: item.name,
        minutes: item.minutes,
        moves: item.items!.map((row) => ({ moveId: row.move, ...(row.reps != null ? { reps: row.reps } : { sec: row.sec ?? row.m ?? 30 }), sets: row.sets, restSec: row.restSec ?? 0 })),
      },
    ]),
);
/** 모든 틀 이름(준비 · 마무리 · 근력 · 드릴 · 풀어 주기). */
export const KIT_NAMES: Readonly<Record<string, string>> = Object.fromEntries(doc.routines.map((item) => [item.id, item.name]));

/** 한 벌로 묶어 넘기기(lib/blocks/kit.ts 의 KitData). */
export const KIT_DATA = { routines: KIT_ROUTINES, moves: KIT_MOVES, aliases: KIT_ALIASES, programs: KIT_PROGRAMS, fixed: KIT_FIXED, names: KIT_NAMES };
