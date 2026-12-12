// 앱으로 하루 보내기(⑱-4 "PC에서 짜고 폰에서 바로"): 웹뷰 postMessage 로 {"type":"robom:day"} 한 통.
// 앱은 이미 {"type":"robom:run","title","steps"} 를 받아요(parseSiteRun). 같은 결 · 같은 한도로 만들어요.
// 몸 자료(몸무게 · 키 · 나이 · 심박)는 싣지 않아요.
import { STEP_KINDS, type Step, type StepKind } from "../plan-engine/steps";
import { BLOCK_KINDS, RUN_KINDS, WALK_KINDS, type BlockKind, type BlockLine } from "./types";
import { repSec } from "../../data/moves/tempo";

/** 앱 검사와 같은 한도(robom-app run/workout.ts okPart · parseSiteRun). */
export const DAY_LIMITS = { steps: 60, min: 600, m: 100_000, reps: 40, title: 40, lines: 2, blocks: 20, moves: 40, sets: 20, moveSec: 3600, restSec: 600, repSec: 10, moveM: 1000, chars: 100_000 } as const;

type Part = { kind: StepKind; min?: number; m?: number; effort: 1 | 2 | 3 };
export type DayStep = Part & { reps?: number; rest?: Part; build?: boolean };
/** repSec = 횟수 동작의 1회 시간(초, 한쪽 기준 · data/moves/tempo). 앱 타이머는 reps × repSec 를 써요(없으면 3초). */
/** reps · sec · m(거리 드릴, 1m = 1초) 중 꼭 하나. */
export type DayMove = { moveId: string; name: string; reps?: number; repSec?: number; sec?: number; m?: number; sets: number; restSec: number; sides?: boolean };
export type DayBlock = {
  id: string;
  kind: BlockKind;
  title: string;
  min: number;
  workout?: { mode: "run" | "walk"; kind: string; min: number; steps: DayStep[] };
  moves?: DayMove[];
};
export type DayMessage = { type: "robom:day"; v: 1; date: string; lines: { id: string; slot: "am" | "pm" | null; blocks: DayBlock[] }[] };

const cut = (text: string) => Array.from(text.trim()).slice(0, DAY_LIMITS.title).join("");
const isNum = (value: unknown, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value > 0 && value <= max;
const isInt = (value: unknown, low: number, high: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;
const KINDS = new Set<string>([...RUN_KINDS, ...WALK_KINDS]);

/** 앱 okPart 와 같은 검사: 종류 · 강도 1~3 · 분(0~600] 또는 m(0~100000] 중 하나. */
function okPart(value: unknown): value is Part {
  if (!value || typeof value !== "object") return false;
  const part = value as Record<string, unknown>;
  if (!STEP_KINDS.includes(part.kind as StepKind)) return false;
  if (part.effort !== 1 && part.effort !== 2 && part.effort !== 3) return false;
  return isNum(part.min, DAY_LIMITS.min) !== isNum(part.m, DAY_LIMITS.m);
}
function okStep(value: unknown): value is DayStep {
  if (!okPart(value)) return false;
  const step = value as Record<string, unknown>;
  if (step.reps !== undefined && !isInt(step.reps, 1, DAY_LIMITS.reps)) return false;
  return step.rest === undefined || okPart(step.rest);
}
function okMove(value: unknown): value is DayMove {
  if (!value || typeof value !== "object") return false;
  const move = value as Record<string, unknown>;
  if (typeof move.moveId !== "string" || !move.moveId || typeof move.name !== "string" || !move.name.trim()) return false;
  if (!isInt(move.sets, 1, DAY_LIMITS.sets) || !(typeof move.restSec === "number" && isInt(move.restSec, 0, DAY_LIMITS.restSec))) return false;
  if ([move.reps, move.sec, move.m].filter((value) => value !== undefined).length !== 1) return false;
  if (move.m !== undefined && !isInt(move.m, 1, DAY_LIMITS.moveM)) return false;
  if (move.reps !== undefined && !isInt(move.reps, 1, DAY_LIMITS.reps)) return false;
  if (move.sec !== undefined && !isInt(move.sec, 1, DAY_LIMITS.moveSec)) return false;
  if (move.repSec !== undefined && (move.reps === undefined || typeof move.repSec !== "number" || !(move.repSec > 0 && move.repSec <= DAY_LIMITS.repSec))) return false;
  return move.sides === undefined || typeof move.sides === "boolean";
}
function okBlock(value: unknown): value is DayBlock {
  if (!value || typeof value !== "object") return false;
  const block = value as Record<string, unknown>;
  if (typeof block.id !== "string" || !block.id || !BLOCK_KINDS.includes(block.kind as BlockKind) || typeof block.title !== "string" || !isNum(block.min, DAY_LIMITS.min)) return false;
  if (block.workout !== undefined) {
    const workout = block.workout as Record<string, unknown> | null;
    if (!workout || (workout.mode !== "run" && workout.mode !== "walk") || !KINDS.has(workout.kind as string) || !isNum(workout.min, DAY_LIMITS.min)) return false;
    if (!Array.isArray(workout.steps) || workout.steps.length === 0 || workout.steps.length > DAY_LIMITS.steps || !workout.steps.every(okStep)) return false;
  }
  if (block.moves !== undefined && (!Array.isArray(block.moves) || block.moves.length > DAY_LIMITS.moves || !block.moves.every(okMove))) return false;
  return true;
}

const cleanPart = (part: Part): Part => ({ kind: part.kind, effort: part.effort, ...(part.min !== undefined ? { min: part.min } : { m: part.m }) });
const cleanStep = (step: Step): DayStep => ({ ...cleanPart(step), ...(step.reps !== undefined ? { reps: step.reps } : {}), ...(step.rest ? { rest: cleanPart(step.rest) } : {}), ...(step.build ? { build: true } : {}) });

export type ToDayResult = { ok: true; msg: DayMessage; json: string } | { ok: false; reason: "no-blocks" | "too-many" | "bad-block"; blockId?: string };

/**
 * 그날 블록 줄 → 앱 메시지. 흐린 제안 블록은 빼요. 제목은 40자로 자르고,
 * 앱 한도를 넘는 블록(구간 60개 · 분 600 · m 100000 · 반복 40)은 몰래 고치지 않고 실패로 돌려줘요.
 */
export function toDayMessage(date: string, lines: readonly BlockLine[], moveName: (moveId: string) => { name: string; sides?: boolean; repSec?: number } | undefined = () => undefined): ToDayResult {
  const day = lines.filter((line) => line.date === date).map((line) => ({ ...line, blocks: line.blocks.filter((block) => !block.suggested) })).filter((line) => line.blocks.length > 0);
  if (day.length === 0) return { ok: false, reason: "no-blocks" };
  if (day.length > DAY_LIMITS.lines || day.some((line) => line.blocks.length > DAY_LIMITS.blocks)) return { ok: false, reason: "too-many" };
  const msg: DayMessage = { type: "robom:day", v: 1, date, lines: [] };
  for (const line of day) {
    const blocks: DayBlock[] = [];
    for (const block of line.blocks) {
      const out: DayBlock = { id: block.id, kind: block.kind, title: cut(block.title) || "운동", min: block.min };
      if (block.workout && !block.workout.steps.every(okStep)) return { ok: false, reason: "bad-block", blockId: block.id };
      if (block.workout) out.workout = { mode: block.workout.mode, kind: block.workout.kind, min: block.workout.min, steps: block.workout.steps.map(cleanStep) };
      if (block.moves?.length) {
        out.moves = block.moves.map((ref) => {
          const info = moveName(ref.moveId);
          return { moveId: ref.moveId, name: cut(info?.name ?? ref.moveId), sets: ref.sets, restSec: ref.restSec, ...(ref.reps !== undefined ? { reps: ref.reps, repSec: repSec(info?.repSec) } : ref.sec !== undefined ? { sec: ref.sec } : { m: ref.m }), ...(info?.sides ? { sides: true } : {}) };
        });
      }
      if (!okBlock(out)) return { ok: false, reason: "bad-block", blockId: block.id };
      blocks.push(out);
    }
    msg.lines.push({ id: line.id, slot: line.slot, blocks });
  }
  const json = JSON.stringify(msg);
  if (json.length > DAY_LIMITS.chars) return { ok: false, reason: "too-many" };
  return { ok: true, msg, json };
}

/** 앱 쪽과 같은 검사로 되읽기(되받기 시험 · 앱 방 견본). 틀리면 null. */
export function parseDayMessage(raw: string): DayMessage | null {
  if (typeof raw !== "string" || raw.length > DAY_LIMITS.chars) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const msg = data as Record<string, unknown>;
  if (msg.type !== "robom:day" || msg.v !== 1 || typeof msg.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(msg.date)) return null;
  if (!Array.isArray(msg.lines) || msg.lines.length === 0 || msg.lines.length > DAY_LIMITS.lines) return null;
  for (const line of msg.lines as unknown[]) {
    if (!line || typeof line !== "object") return null;
    const item = line as Record<string, unknown>;
    if (typeof item.id !== "string" || !(item.slot === "am" || item.slot === "pm" || item.slot === null)) return null;
    if (!Array.isArray(item.blocks) || item.blocks.length === 0 || item.blocks.length > DAY_LIMITS.blocks || !item.blocks.every(okBlock)) return null;
  }
  const lines = (msg.lines as DayMessage["lines"]).map((line) => ({ ...line, blocks: line.blocks.map((block) => ({ ...block, title: cut(block.title) || "운동" })) }));
  return { type: "robom:day", v: 1, date: msg.date, lines };
}

type Bridge = { postMessage: (data: string) => void };

/** 앱 웹뷰 안이면 보내고 true. 웹뷰가 없으면 아무 일도 안 하고 false(보낸 척하지 않아요). */
export function sendDayToApp(result: ToDayResult, target: unknown = typeof window === "undefined" ? undefined : window) {
  if (!result.ok) return false;
  const bridge = (target as { ReactNativeWebView?: Bridge } | undefined)?.ReactNativeWebView;
  if (!bridge || typeof bridge.postMessage !== "function") return false;
  try {
    bridge.postMessage(result.json);
    return true;
  } catch {
    return false;
  }
}
