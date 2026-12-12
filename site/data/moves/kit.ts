// 사전(moves.json 판 2) → lib/kit 이 읽는 동작 꼴(KitMove). 값만 옮겨요 — 계산은 lib/kit 에만 있어요.
// 부위 이름은 사전이 원본(hip · foot · 12/12 탑 결정) — lib/kit 도 같은 이름이라 그대로 넘겨요(모르는 이름만 막음).
// JSON 을 불러오지 않는 파일이라 시험(node)에서도 바로 불러요.
import type { KitMove, KitPart } from "../../lib/kit/types";
import type { KitRoutines, KitSlotSpec, EasySlot, EasyTemplate, StrengthSlot, StrengthTemplate } from "../../lib/kit/templates";

/** 사전 부위 → lib/kit 부위(같은 이름). 온몸(whole)도 그대로. */
export const KIT_PART: Readonly<Record<string, KitPart | "whole">> = { leg: "leg", hip: "hip", core: "core", upper: "upper", foot: "foot", whole: "whole" };

type DictMove = Omit<KitMove, "part" | "easier"> & { part: string; easier?: { move?: string; text?: string } | null };

/** 사전 동작 한 개 → KitMove(계산이 보는 칸만). */
export function toKitMove(move: DictMove): KitMove {
  const part = KIT_PART[move.part];
  if (!part) throw new Error(`모르는 부위 ${move.part} (${move.id})`);
  const easier = move.easier?.move ? { move: move.easier.move } : move.easier?.text ? { text: move.easier.text } : null;
  return {
    id: move.id,
    name: move.name,
    group: move.group,
    stance: move.stance,
    gear: move.gear,
    need: move.need ?? null,
    aid: move.aid,
    space: move.space,
    jump: move.jump,
    part,
    pattern: move.pattern ?? null,
    stars: move.stars,
    dose: move.dose,
    easier,
  };
}

export const toKitMoves = (moves: readonly DictMove[]): KitMove[] => moves.map(toKitMove);

// ── routines.json 판 2 → lib/kit 틀 묶음(KitRoutines) ──
// tests/support/routines-kit.mjs 와 같은 꼴 바꾸기(값은 그대로 · 자료에만 쓰는 칸 prefer · from · reps · sec 은 뺌).
// 사이트 화면(훈련 › 근력 · 21-W1)이 씀. 시험(kit-site.test)이 두 어댑터가 같은 값을 내는지 맞춰 봐요.

type DocSlot = { slot: string; prefer?: unknown; from?: unknown; reps?: unknown; sec?: unknown } & Record<string, unknown>;
type DocRoutine = { id: string; kind: string; name: string; minutes: number; focus?: string; band?: boolean; spot?: boolean; slots?: DocSlot[] };
type DocProgram = { id: string; kind: string; name: string; minutes: number; slots?: DocSlot[]; phases?: { A: DocSlot[]; B: DocSlot[] }[] };
export type KitRoutinesDoc = { version: number; slots: { warmup: Record<string, KitSlotSpec>; cooldown: Record<string, KitSlotSpec> }; routines: DocRoutine[]; programs: DocProgram[] };

const omit = (slot: DocSlot, keys: readonly string[]) => Object.fromEntries(Object.entries(slot).filter(([key]) => !keys.includes(key)));
const easySlot = (slot: DocSlot) => omit(slot, ["prefer"]) as unknown as EasySlot;
const strengthSlot = (slot: DocSlot) => omit(slot, ["prefer", "from", "reps", "sec"]) as unknown as StrengthSlot;

/** routines.json 판 2 → KitRoutines. programs = true 면 옛 프로그램 6도 틀로 펴요(기본은 옛 루틴 · 제자리 틀만). */
export function kitRoutinesOf(doc: KitRoutinesDoc, { programs = false }: { programs?: boolean } = {}): KitRoutines {
  if (doc.version !== 2) throw new Error(`routines.json 판 ${doc.version} — lib/kit 은 판 2가 필요해요`);
  const slots = {
    warmup: Object.fromEntries(Object.entries(doc.slots.warmup).map(([slot, spec]) => [slot, { parts: spec.parts, moves: spec.moves }])),
    cooldown: Object.fromEntries(Object.entries(doc.slots.cooldown).map(([slot, spec]) => [slot, { parts: spec.parts, moves: spec.moves }])),
  };
  const easy: EasyTemplate[] = [];
  const strength: StrengthTemplate[] = [];
  for (const routine of doc.routines) {
    if (routine.kind === "warmup" || routine.kind === "cooldown") {
      easy.push({ id: routine.id, kind: routine.kind, name: routine.name, minutes: routine.minutes, slots: (routine.slots ?? []).map(easySlot), ...(routine.spot ? { spot: true as const } : {}) });
    } else if (routine.kind === "strength") {
      strength.push({ id: routine.id, name: routine.name, focus: routine.focus ?? "full", minutes: routine.minutes, slots: (routine.slots ?? []).map(strengthSlot), ...(routine.band ? { band: true as const } : {}) });
    }
  }
  if (programs) {
    for (const program of doc.programs) {
      if (program.kind === "cooldown") {
        easy.push({ id: `program-${program.id}`, kind: "cooldown", name: program.name, minutes: program.minutes, slots: (program.slots ?? []).map(easySlot) });
        continue;
      }
      (program.phases ?? []).forEach((phase, i) => {
        for (const day of ["A", "B"] as const)
          strength.push({ id: `${program.id}:${i}${day}`, name: program.name, focus: `program:${program.id}:${i}:${day}`, minutes: program.minutes, slots: phase[day].map(strengthSlot) });
      });
    }
  }
  return { slots, easy, strength };
}
