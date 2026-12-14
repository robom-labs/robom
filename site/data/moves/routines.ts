// 루틴 틀 판 2(㉑ 21-D2 · REVISION §64-2 · 64-3 다): 루틴 = 칸(부위 · 꼴) + 먼저 쓸 동작 순서.
// 준비 7 · 마무리 6(칸 + 후보에서 돌려 뽑기) · 드릴 4 · 근력 12(밴드 15분 · §64-3 나 표 전부) · 풀어 주기 3(바닥 · 폼롤러, 자동 아님) + 옛 프로그램 6.
// 원본은 data/moves/routines.json(lib/kit 이 받는 하나뿐인 틀 원본 · 부위 · 초점 = 사전 이름), 동작은 data/moves/moves.json, 뽑기 · 분 맞추기는 lib/kit.
// 옛 루틴 id 24 · 프로그램 id 6 은 그대로 풀려요(저장 키) — 폼롤러 8분(cooldown-foam-8)만 풀어 주기 새 id 로 이어 줘요.
// 내 루틴(고친 루틴)은 여기 값을 바꾸지 않아요.
import raw from "./routines.json";
import { MOVE_LIST } from "./index";
import { DEFAULT_TEMPO_SEC, SEC_PER_METER, repWorkSec } from "./tempo";

export { DEFAULT_TEMPO_SEC, SEC_PER_METER };

export type RoutineKind = "warmup" | "cooldown" | "drill" | "strength" | "release";
/** lib/kit setupKey: 자리(서서만 · 바닥 OK) × 도구(맨몸 · 밴드). */
export type SetupKey = "stand-none" | "stand-band" | "floor-none" | "floor-band";
/** 칸마다 조합별로 먼저 쓸 동작(앞이 먼저 · 조합 안 · 그 수준에서 되는 것만 씀 · 없으면 lib/kit 이 칸 후보에서 뽑음). */
export type Prefer = Partial<Record<SetupKey, string[]>>;
/** 후보 한 개: id, 또는 [id, 이 수준부터](lib/kit SlotCandidate 와 같음). */
export type SlotMove = string | [string, number];
/** 준비 · 마무리 칸 한 개: 맡는 부위(사전 이름 · 온몸 = whole) · 후보(앞이 먼저). */
export type SlotSpec = { parts: string[]; moves: SlotMove[] };

/** 동작 한 줄: reps · sec · m 중 하나(그 동작 기준의 단위). 양쪽 동작은 한쪽 값. */
export type RoutineItem = { slot?: string; move: string; reps?: number; sec?: number; m?: number; sets: number; restSec?: number };
/**
 * 준비 · 마무리 틀의 칸(lib/kit EasySlot): fill = 걷기 · 조깅 분 · fixed = 이 동작 · only = 이 틀에서는 이 후보만(제자리 틀) ·
 * sets = [초급까지, 중급부터] · restSec = 쉬기(초) · prefer = 먼저 쓸 동작(프로그램).
 */
export type EasyStep = { slot: string; fill?: number; fixed?: string; only?: string[]; sets?: [number, number]; restSec?: number; prefer?: string[] };
/** 근력 칸(lib/kit StrengthSlot · 부위 = 사전 이름) + 칸 세트 · 쉬기(없으면 lib/kit 수준 규칙) + 조합마다 먼저 쓸 동작. */
export type StrengthStep = { slot: string; part: string; patterns?: string[]; alt?: true; flip?: true; sets?: number; restSec?: number; prefer?: Prefer };

type Base = { id: string; name: string; minutes: number };
export type EasyRoutine = Base & { kind: "warmup" | "cooldown"; slots: EasyStep[]; spot?: true };
export type StrengthRoutine = Base & { kind: "strength"; focus: string; band?: true; slots: StrengthStep[] };
export type FixedRoutine = Base & { kind: "drill" | "release"; items: RoutineItem[]; floor?: true; from?: string };
export type Routine = EasyRoutine | StrengthRoutine | FixedRoutine;

/** 프로그램 하루의 칸: 근력 칸 + 옛 동작(from) · 옛 값. from 이 없는 칸 = 첫걸음 ~ 입문 분이 모자라 더한 칸(lib/kit 이 칸 후보에서 뽑음). */
export type ProgramStep = StrengthStep & { from?: string; reps?: number; sec?: number };
export type StrengthProgram = Base & { kind: "strength"; weeks: number; phases: { A: ProgramStep[]; B: ProgramStep[] }[] };
/** 스트레칭 · 고관절: 서서 틀(마무리 칸) · 바닥 판은 풀어 주기(floor). */
export type EasyProgram = Base & { kind: "cooldown"; weeks: number; floor: string; slots: EasyStep[] };
export type Program = StrengthProgram | EasyProgram;

/** 틀 고르는 규칙(지금은 lib/kit templates.ts 상수와 같은 값 — 시험이 맞춰 봄). */
export type RoutinePick = {
  warmup: { ladder: string[]; walk: string[]; strength: string; race: string; cold: string; coldBelowC: number };
  cooldown: { ladder: string[]; long: string };
  strength: { fallback: string };
};

type RoutinesDoc = {
  version: number;
  asOf: string;
  note: string;
  kinds: { id: RoutineKind; name: string }[];
  slots: { warmup: Record<string, SlotSpec>; cooldown: Record<string, SlotSpec> };
  routines: Routine[];
  programs: Program[];
  pick: RoutinePick;
  aliases: Record<string, string>;
  names: Record<string, string>;
};
const doc = raw as unknown as RoutinesDoc;

export const ROUTINES: readonly Routine[] = doc.routines;
export const PROGRAMS: readonly Program[] = doc.programs;
export const ROUTINE_KINDS = doc.kinds;
export const ROUTINE_SLOTS = doc.slots;
/** 옛 id → 새 id(폼롤러 8분 → 풀어 주기). */
export const ROUTINE_ALIASES: Readonly<Record<string, string>> = doc.aliases;
export const ROUTINE_PICK: Readonly<RoutinePick> = doc.pick;

/** 동작 바꾸는 사이(초) · m 동작 1m 당 초(가고 걸어 돌아오기) · 횟수 동작 기본 1회 초. lib/kit dose.ts 와 같음. */
export const SWITCH_SEC = 10;

/** id 로 루틴 찾기 — 옛 id 도 풀려요(이어 준 id 먼저 봄). */
export const routineById = (id: string) => ROUTINES.find((routine) => routine.id === (ROUTINE_ALIASES[id] ?? id));
export const routinesOf = (kind: RoutineKind) => ROUTINES.filter((routine) => routine.kind === kind);
/** 옛 프로그램 id(data/train-gym.ts PROGRAMS) → 같은 틀. */
export const programById = (id: string) => PROGRAMS.find((program) => program.id === id);

const moveByName = new Map(MOVE_LIST.map((move) => [move.name, move.id]));
/** 옛 이름(train-gym MOVES · PROGRAMS · 헬스 루틴) → 사전 id. 근육 지도 · 프로그램이 사전을 읽을 때 써요. */
export const moveIdByName = (name: string): string | undefined => doc.names[name] ?? moveByName.get(name);

/** 동작 한 줄의 시간(초): 세트 × (일 × 양쪽 + 쉬기) + 바꾸는 사이. lib/kit itemSeconds 와 같은 셈. */
export function itemSeconds(item: RoutineItem): number {
  const dose = MOVE_LIST.find((move) => move.id === item.move)?.dose;
  const side = dose?.perSide ? 2 : 1;
  const work = item.sec ?? (item.reps != null ? repWorkSec(item.reps, dose?.tempoSec) : (item.m ?? 0) * SEC_PER_METER);
  return item.sets * (work * side + (item.restSec ?? 0)) + SWITCH_SEC;
}

/** 줄이 정해진 루틴(드릴 · 풀어 주기 · 내 루틴)의 전체 시간(초). */
export const routineSeconds = (routine: { items: readonly RoutineItem[] }) => routine.items.reduce((sum, item) => sum + itemSeconds(item), 0);
