// 근력 루틴 아홉: 필요한 것 없이 집에서 되는 동작. 동작은 data/moves/moves.json 의 id, 이름도 사전 이름.
// 설정 › 근력의 자리 · 도구를 따라요: 서서만이면 바닥 동작 자리에 서서 하는 동작, 밴드가 있으면 밴드 동작(고른 곳만).
// 시간은 lib/kit 의 시간 세기(itemSeconds)로 재고, 세트 사이 쉬는 초를 골라 적은 분에 맞춰요.
import { moveById } from "../../data/moves";
import { itemSeconds } from "../kit/dose";
import { STAND_NONE } from "../kit/filter";
import type { KitSetup } from "../kit/types";
import type { Block, MoveRef } from "../blocks/types";
import type { GymGroup, GymItem, GymMoveRow } from "./types";

export type GymMin = 10 | 15 | 20;

/** 동작 한 줄: 사전 id · 횟수 또는 초(양쪽 동작은 한쪽) · 하는 동안 볼 짧은 말(사전의 하는 법 · 흔한 실수에서). */
type Dose = { move: string; reps?: number; sec?: number };
/** stand = 서서만일 때(바닥 동작에는 꼭 있음) · band = 밴드가 있을 때 먼저(모두 서서 하는 동작). */
type Row = Dose & { stand?: Dose; band?: Dose };
type Routine = { id: string; name: string; group: GymGroup; use: string; legs: boolean; rows: readonly Row[] };

const ROUTINES: readonly Routine[] = [
  { id: "wake", name: "달리기 전 몸풀기", group: "pre", use: "엉덩이 · 발목", legs: false, rows: [{ move: "leg-swing-front", reps: 10 }, { move: "walking-lunge", reps: 5 }, { move: "bridge", reps: 12, stand: { move: "standing-kickback", reps: 8 } }, { move: "calf-pump", reps: 20 }] },
  { id: "coreA", name: "코어", group: "post", use: "후반 자세 지키기", legs: false, rows: [{ move: "plank", sec: 40, stand: { move: "knee-drive-hold", sec: 20 } }, { move: "dead-bug", reps: 8, stand: { move: "standing-knee-elbow", reps: 10 }, band: { move: "band-overhead-march", reps: 10 } }, { move: "bird-dog", reps: 8, stand: { move: "standing-wood-chop", reps: 8 } }, { move: "side-plank", sec: 30, stand: { move: "standing-side-crunch", reps: 10 } }] },
  { id: "calfA", name: "종아리 · 발", group: "post", use: "발목 탄성", legs: false, rows: [{ move: "calf-raise", reps: 15 }, { move: "single-calf-raise", reps: 10 }, { move: "short-foot", reps: 10 }, { move: "toe-raise", reps: 15 }] },
  { id: "leg", name: "하체 기초", group: "rest", use: "착지 충격 받아 내기", legs: true, rows: [{ move: "squat", reps: 12, band: { move: "band-squat", reps: 12 } }, { move: "reverse-lunge", reps: 10 }, { move: "split-squat", reps: 10 }, { move: "side-lunge", reps: 8 }] },
  { id: "one", name: "한 발 안정", group: "rest", use: "골반 흔들림 잡기", legs: true, rows: [{ move: "single-leg-rdl", reps: 8 }, { move: "side-leg-raise", reps: 12, stand: { move: "standing-abduction", reps: 12 }, band: { move: "band-standing-abduction", reps: 12 } }, { move: "single-leg-balance", sec: 30 }, { move: "fire-hydrant", reps: 12, stand: { move: "hip-hike", reps: 10 } }] },
  { id: "hip", name: "엉덩이 · 햄스트링", group: "rest", use: "땅을 밀어내는 힘", legs: true, rows: [{ move: "bridge", reps: 15, stand: { move: "reverse-lunge", reps: 8 } }, { move: "single-leg-bridge", reps: 8, stand: { move: "single-leg-rdl", reps: 8 } }, { move: "good-morning", reps: 12 }, { move: "donkey-kick", reps: 12, stand: { move: "standing-kickback", reps: 12 }, band: { move: "band-kickback", reps: 12 } }] },
  { id: "knee", name: "무릎 보강", group: "fix", use: "무릎 앞쪽 부담 줄이기", legs: false, rows: [{ move: "squat", reps: 10 }, { move: "standing-abduction", reps: 10, band: { move: "band-standing-abduction", reps: 10 } }, { move: "fire-hydrant", reps: 12, stand: { move: "hip-hike", reps: 10 } }, { move: "hamstring-walkout", reps: 8, stand: { move: "good-morning", reps: 12 }, band: { move: "band-hamstring-curl", reps: 10 } }] },
  { id: "ankle", name: "발목 · 종아리 보강", group: "fix", use: "착지 안정", legs: false, rows: [{ move: "bent-knee-calf-raise", reps: 12 }, { move: "ankle-circle", reps: 10 }, { move: "single-leg-balance", sec: 30 }, { move: "toe-raise", reps: 15 }] },
  { id: "pelvis", name: "골반 보강", group: "fix", use: "골반 수평 지키기", legs: false, rows: [{ move: "side-plank", sec: 30, stand: { move: "standing-abduction", reps: 10 } }, { move: "good-morning", reps: 12 }, { move: "hip-hike", reps: 10 }, { move: "bird-dog", reps: 8, stand: { move: "knee-drive-hold", sec: 20 } }] },
];

const TIPS: Readonly<Record<string, string>> = {
  "leg-swing-front": "작게 시작하기",
  "walking-lunge": "무릎은 발끝 쪽",
  bridge: "허리 젖히지 않기",
  "calf-pump": "리듬 있게 번갈아",
  plank: "엉덩이 처지지 않게",
  "dead-bug": "허리는 바닥에",
  "bird-dog": "골반 수평 그대로",
  "side-plank": "몸은 일직선",
  "calf-raise": "천천히 내려오기",
  "single-calf-raise": "끝까지 올라가기",
  "short-foot": "발가락은 편 채",
  "toe-raise": "천천히 내리기",
  squat: "엉덩이 뒤로 빼기",
  "reverse-lunge": "상체는 세우기",
  "split-squat": "앞발로 밀기",
  "side-lunge": "뒤꿈치 붙이기",
  "single-leg-rdl": "골반은 정면",
  "side-leg-raise": "다리는 살짝 뒤로",
  "single-leg-balance": "무릎 살짝 굽히기",
  "fire-hydrant": "몸통은 그대로",
  "single-leg-bridge": "골반 높이 맞추기",
  "good-morning": "등은 곧게",
  "donkey-kick": "허리 꺾지 않기",
  "standing-abduction": "몸 기울지 않게",
  "hamstring-walkout": "엉덩이 든 채로",
  "bent-knee-calf-raise": "무릎 각도 그대로",
  "ankle-circle": "발목만 돌리기",
  "hip-hike": "엉덩이로 올리기",
  "knee-drive-hold": "상체는 곧게",
  "standing-knee-elbow": "등 굽히지 않기",
  "standing-wood-chop": "골반도 같이 돌기",
  "standing-side-crunch": "반동 없이 접기",
  "standing-kickback": "허리 젖히지 않기",
  "band-overhead-march": "허리 젖히지 않기",
  "band-squat": "무릎은 밴드 밖으로",
  "band-standing-abduction": "발끝은 앞으로",
  "band-kickback": "상체는 세우기",
  "band-hamstring-curl": "허벅지는 그대로",
};

export const GYM_GROUPS: readonly { key: GymGroup; name: string }[] = [
  { key: "pre", name: "달리기 전" },
  { key: "post", name: "달린 뒤" },
  { key: "rest", name: "쉬는 날" },
  { key: "fix", name: "보강" },
];

const routineOf = (id: string) => ROUTINES.find((routine) => routine.id === id) ?? null;
const minutesOf = (group: GymGroup, gymMin: GymMin) => (group === "pre" ? 5 : group === "rest" ? Math.max(15, gymMin) : gymMin);
const setsFor = (min: number) => (min <= 5 ? 1 : min <= 10 ? 2 : min <= 15 ? 3 : 4);

const inPlace = (row: Dose, setup: KitSetup) => setup.floor || moveById(row.move)?.stance === "stand";
/** 자리 · 도구에 맞는 줄: 밴드가 있으면 밴드 동작, 바닥이 안 되면 서서 하는 동작. */
const rowsIn = (routine: Routine, setup: KitSetup): Dose[] => routine.rows.map((row) => (setup.band && row.band) || (inPlace(row, setup) ? row : row.stand ?? row));

/** 동작 줄을 모두 하는 초(쉬기 · 바꾸는 사이 포함). */
export const gymSeconds = (refs: readonly MoveRef[]) => refs.reduce((sum, ref) => sum + itemSeconds(ref, moveById(ref.moveId)?.dose), 0);

/** 세트 사이 쉬는 초: 5초 단위 10~45 가운데 적은 분에 가장 가까운 값. */
function refsFor(rows: readonly Dose[], min: number): MoveRef[] {
  const sets = setsFor(min);
  const make = (restSec: number): MoveRef[] => rows.map((row) => ({ moveId: row.move, ...(row.reps != null ? { reps: row.reps } : { sec: row.sec ?? 30 }), sets, restSec }));
  let best = make(10);
  for (let rest = 15; rest <= 45; rest += 5) {
    const next = make(rest);
    if (Math.abs(gymSeconds(next) - min * 60) < Math.abs(gymSeconds(best) - min * 60)) best = next;
  }
  return best;
}

function rowsOf(refs: readonly MoveRef[]): GymMoveRow[] {
  return refs.map((ref, index) => {
    const move = moveById(ref.moveId);
    const value = ref.reps != null ? `${ref.reps}회` : `${ref.sec ?? 0}초`;
    return { n: index + 1, moveId: ref.moveId, name: move?.name ?? ref.moveId, amount: move?.dose.perSide ? `좌우 ${value}` : value, sets: ref.sets, tip: TIPS[ref.moveId] ?? "" };
  });
}

const itemFrom = (routine: Routine, min: number, refs: readonly MoveRef[]): GymItem => ({
  id: routine.id,
  name: routine.name,
  group: routine.group,
  min,
  sets: Math.max(1, ...refs.map((ref) => ref.sets)),
  use: routine.use,
  legs: routine.legs,
  moves: rowsOf(refs),
  refs,
});

/** 시간 · 자리 · 도구에 맞춘 루틴 하나(자리 · 도구를 안 넘기면 서서만 · 맨몸). 모르는 id 면 null. */
export function gymItem(id: string, gymMin: GymMin, setup: KitSetup = STAND_NONE): GymItem | null {
  const routine = routineOf(id);
  if (!routine) return null;
  const min = minutesOf(routine.group, gymMin);
  return itemFrom(routine, min, refsFor(rowsIn(routine, setup), min));
}

/** 근력 탭: 달리기 전 · 달린 뒤 · 쉬는 날 · 보강. */
export const gymGroups = (gymMin: GymMin, setup: KitSetup = STAND_NONE): { key: GymGroup; name: string; items: GymItem[] }[] =>
  GYM_GROUPS.map((group) => ({ ...group, items: ROUTINES.filter((routine) => routine.group === group.key).map((routine) => gymItem(routine.id, gymMin, setup)!) }));

const PREFIX = "tw:";

/** 루틴 → 블록(동작 줄까지 담아 타이머가 그대로 씀). 같은 줄에 둘 이상 들 수 있어 블록 id 는 부르는 쪽이 바꿔도 돼요. */
export const gymBlock = (item: GymItem): Block => ({
  id: `${PREFIX}${item.id}`,
  kind: "strength",
  title: item.name,
  min: item.min,
  moves: item.refs.map((ref) => ({ ...ref })),
  routineId: `${PREFIX}${item.id}`,
});

const routineOfBlock = (block: Block) => (block.kind === "strength" && block.routineId?.startsWith(PREFIX) ? routineOf(block.routineId.slice(PREFIX.length)) : null);

/** 담아 둔 근력을 지금 자리 · 도구로: 맞지 않는 동작이 있으면 담을 때의 분에 맞춰 동작 줄을 새로 짜요. 맞으면(또는 이 화면의 루틴이 아니면) 그대로. */
export function gymInSetup(block: Block, setup: KitSetup): Block {
  const routine = routineOfBlock(block);
  if (!routine || !block.moves?.length) return block;
  const rows = rowsIn(routine, setup);
  const same = block.moves.every((ref) => rows.some((row) => row.move === ref.moveId));
  return same ? block : { ...block, moves: refsFor(rows, block.min) };
}

/** 블록 → 루틴. 담을 때의 분과 동작 줄을 그대로 살려요(동작 줄이 없으면 gymMin 으로 새로). 이 화면의 루틴이 아니면 null. */
export function gymOfBlock(block: Block, gymMin: GymMin, setup: KitSetup = STAND_NONE): GymItem | null {
  const routine = routineOfBlock(block);
  if (!routine) return null;
  return block.moves?.length ? itemFrom(routine, block.min, block.moves) : gymItem(routine.id, gymMin, setup);
}
