// 처음부터 들어 있는 루틴 24(MASTER_PLAN_V2 ⑱-17 · 시안 판 Move ⑤): 준비 6 · 마무리 6 · 드릴 4 · 근력 8.
// 원본은 data/moves/routines.json. 루틴 = 동작 줄(동작 id + 횟수/초/m · 세트 · 쉬는 초). 동작은 data/moves/moves.json.
// 고친 루틴은 "내 루틴"으로 따로 저장 — 여기 id 는 바꾸지 않는다(저장 키).
import raw from "./routines.json";
import { moveById } from "./index";
import { DEFAULT_TEMPO_SEC, repWorkSec } from "./tempo";

export { DEFAULT_TEMPO_SEC };

export type RoutineKind = "warmup" | "cooldown" | "drill" | "strength";
/** 동작 한 줄: reps · sec · m 중 하나(그 동작 기준의 단위). 양쪽 동작은 한쪽 값. */
export type RoutineItem = { move: string; reps?: number; sec?: number; m?: number; sets: number; restSec?: number };
export type Routine = { id: string; kind: RoutineKind; name: string; minutes: number; items: RoutineItem[] };

const doc = raw as unknown as { version: number; asOf: string; routines: Routine[] };
export const ROUTINES: readonly Routine[] = doc.routines;
export const ROUTINE_KINDS: readonly { id: RoutineKind; name: string }[] = [
  { id: "warmup", name: "준비 운동" },
  { id: "cooldown", name: "마무리" },
  { id: "drill", name: "드릴" },
  { id: "strength", name: "근력" },
];

/** 동작 바꾸는 사이(초) · m 동작 1m 당 초(가고 걸어 돌아오기) · 횟수 동작 기본 1회 초. */
export const SWITCH_SEC = 10;
export const SEC_PER_METER = 1;

export const routineById = (id: string) => ROUTINES.find((routine) => routine.id === id);
export const routinesOf = (kind: RoutineKind) => ROUTINES.filter((routine) => routine.kind === kind);

/** 동작 한 줄의 시간(초): 세트 × (일 × 양쪽 + 쉬기) + 바꾸는 사이. */
export function itemSeconds(item: RoutineItem): number {
  const dose = moveById(item.move)?.dose;
  const side = dose?.perSide ? 2 : 1;
  const work = item.sec ?? (item.reps != null ? repWorkSec(item.reps, dose?.tempoSec) : (item.m ?? 0) * SEC_PER_METER);
  return item.sets * (work * side + (item.restSec ?? 0)) + SWITCH_SEC;
}

/** 루틴 전체 시간(초). 고친 루틴(내 루틴)도 같은 셈. */
export const routineSeconds = (routine: Pick<Routine, "items">) => routine.items.reduce((sum, item) => sum + itemSeconds(item), 0);
