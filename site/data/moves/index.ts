// 동작 사전 2.0(⑱-17 · ㉑ §64-A): 묶음 5개 · 133동작 · 동작마다 꼬리표(자리 · 도구 · 꼭 필요 · 짚기 · 곳 · 뜀 · 부위 · 꼴 · ★).
// 원본은 data/moves/moves.json. 근육 키는 data/train-gym.ts 의 Muscle(근육 지도 ⑱-6 에 그대로 색칠),
// 옛 근력 27동작의 id 는 data/train-gym.ts MOVES 의 id 와 같다(같은 동작 = 같은 id).
// 기획 방 자료형이 따로 나오면 이 꼴을 그쪽에 맞춰 옮긴다(id 는 그대로 둠 — 내 루틴 저장 키).
import raw from "./moves.json";
import type { Muscle, MoveStars } from "../train-gym";
import type { MovePurpose } from "../../lib/blocks/types";

export type MoveGroup = "warmup" | "drill" | "strength" | "stretch" | "foam";
export type MoveEquipment = "없음" | "밴드" | "덤벨" | "폼롤러";
/** 목적 = 약속 자료형(lib/blocks/types)의 8개 키 그대로(허벅지 → 무릎 · 허리 → 코어 · 고관절 → 엉덩이로 접음). */
export type { MovePurpose };

/** 자리: 서서 = 발만 땅에 닿음 · 손 · 무릎 · 엉덩이 · 등이 닿으면 바닥. */
export type MoveStance = "stand" | "floor";
/** 도구: 묻는 것은 맨몸 · 밴드(고리 밴드 하나)뿐. 덤벨 · 폼롤러는 사전 거르기에만. */
export type MoveGear = "none" | "band" | "dumbbell" | "foam";
/** 꼭 필요한 것(계단 · 의자 · 문틀 · 밴드 걸 곳). 있으면 자동 루틴에 안 들어감 — 사전 · 내 루틴에서 직접 넣기만. 없으면 null. */
export type MoveNeed = "step" | "chair" | "frame" | "anchor";
/** 곳: 제자리 · 길(20m~) · 둘 다. 근력만 하는 날의 준비는 lane 0. */
export type MoveSpace = "spot" | "lane" | "both";
/** 부위 5곳(근력은 쓰는 근육 첫째로 정함) + 온몸(걷기 · 조깅 · 숨 고르기). */
export type MovePart = "leg" | "hip" | "core" | "upper" | "foot" | "whole";
/** 움직임 꼴(근력 돌려 뽑기): 앉기 · 접기 · 런지 · 옆 벌리기 · 안으로 모으기 · 뒤로 밀기 · 무릎 올리기 · 앞 버티기 · 옆 버티기 · 돌리기 · 밀기 · 당기기 · 뒤꿈치 들기 · 발끝 들기 · 발 · 균형. */
export type MovePattern =
  | "squat" | "hinge" | "lunge" | "abduct" | "adduct" | "extend" | "knee-drive" | "front-hold" | "side-hold"
  | "rotate" | "push" | "pull" | "heel-raise" | "toe-raise" | "foot" | "balance";

/** 기준: 횟수(reps) · 초(sec) · 거리(m) × 세트. perSide = 한쪽마다 그만큼. tempoSec = 횟수 동작의 1회 시간(초). */
export type MoveDose = { unit: "reps" | "sec" | "m"; value: number; sets: number; perSide: boolean; tempoSec?: number };
/** 쉬운/센 버전: 사전에 있는 동작이면 move(id), 없으면 짧은 글. */
export type MoveAlt = { move: string; text?: never } | { text: string; move?: never };

export type MoveEntry = {
  id: string;
  name: string;
  group: MoveGroup;
  /** 쓰는 근육(첫째가 주로 쓰는 곳) */
  muscles: Muscle[];
  purposes: MovePurpose[];
  equipment: MoveEquipment;
  stance: MoveStance;
  gear: MoveGear;
  need: MoveNeed | null;
  /** 벽 · 나무 · 난간을 짚어도 됨(없어도 되는 것만) */
  aid: boolean;
  space: MoveSpace;
  /** 뜀 동작(첫걸음 ~ 입문 자동 루틴에 0) */
  jump: boolean;
  part: MovePart;
  /** 근력만 값이 있음 */
  pattern: MovePattern | null;
  stars: MoveStars;
  dose: MoveDose;
  /** 하는 법 3줄 */
  how: string[];
  /** 흔한 실수 한 줄 */
  mistake: string;
  easier: MoveAlt;
  harder: MoveAlt;
  /** 그림 이름(시작 · 끝 2~3컷). 그림이 나오기 전에는 빈 칸 — 화면은 빈 칸이면 그 자리를 그리지 않음. 사진 · AI 그림은 넣지 않음. */
  art: string[];
};

/** 출처 한 줄(문서 머리 sources[]): 무엇에 썼는지(for)까지. 자료에만 두고 화면에는 내지 않음. */
export type MoveSource = { name: string; url: string; for: string };

type MovesDoc = { version: number; asOf: string; note: string; sources: MoveSource[]; groups: { id: MoveGroup; name: string }[]; moves: MoveEntry[] };
const doc = raw as unknown as MovesDoc;

export const MOVE_GROUPS = doc.groups;
export const MOVE_LIST: readonly MoveEntry[] = doc.moves;
export const MOVE_SOURCES = doc.sources;
export const MOVE_EQUIPMENT: readonly MoveEquipment[] = ["없음", "밴드", "덤벨", "폼롤러"];

const byId = new Map(MOVE_LIST.map((move) => [move.id, move]));
export const moveById = (id: string) => byId.get(id);
export const movesOf = (group: MoveGroup) => MOVE_LIST.filter((move) => move.group === group);
export const groupName = (group: MoveGroup) => MOVE_GROUPS.find((item) => item.id === group)?.name ?? group;

/** "다른 동작으로"(⑱-17): 같은 주 근육 또는 같은 목적을 가진 다른 동작, 같은 묶음 먼저. */
export function similarMoves(id: string, limit = 3): MoveEntry[] {
  const base = byId.get(id);
  if (!base) return [];
  const score = (move: MoveEntry) =>
    (move.muscles[0] === base.muscles[0] ? 2 : 0) + (move.purposes.some((tag) => base.purposes.includes(tag)) ? 1 : 0) + (move.group === base.group ? 1 : 0);
  return MOVE_LIST.filter((move) => move.id !== id && score(move) >= 2)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

/** 기준을 짧게: "12회 × 2" · "30초 × 2 · 양쪽" · "20m × 2". */
export function doseLabel(dose: Pick<MoveDose, "unit" | "value" | "sets" | "perSide">): string {
  const unit = dose.unit === "reps" ? "회" : dose.unit === "sec" ? "초" : "m";
  return `${dose.value}${unit}${dose.sets > 1 ? ` × ${dose.sets}` : ""}${dose.perSide ? " · 양쪽" : ""}`;
}
