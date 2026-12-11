// 동작 사전 1.0(MASTER_PLAN_V2 ⑱-17 · 시안 판 Move ④): 묶음 5개 · 60동작.
// 원본은 data/moves/moves.json. 근육 키는 data/train-gym.ts 의 Muscle(근육 지도 ⑱-6 에 그대로 색칠),
// 근력 20동작의 id 는 data/train-gym.ts MOVES 의 id 와 같다(같은 동작 = 같은 id).
// 화면은 lib/moves 어댑터가 lib/blocks/types 의 Move 로 바꿔 읽는다(id 는 그대로 둠 — 내 루틴 저장 키).
import raw from "./moves.json";
import type { Muscle } from "../train-gym";
import type { MovePurpose } from "../../lib/blocks/types";

export type MoveGroup = "warmup" | "drill" | "strength" | "stretch" | "foam";
export type MoveEquipment = "없음" | "밴드" | "덤벨" | "폼롤러";
/** 목적 = 약속 자료형(lib/blocks/types)의 8개 키 그대로. */
export type { MovePurpose };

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
  dose: MoveDose;
  /** 하는 법 3줄 */
  how: string[];
  /** 흔한 실수 한 줄 */
  mistake: string;
  easier: MoveAlt;
  harder: MoveAlt;
  /** 그림 이름(시작 · 끝 2~3컷). 그림이 나오기 전에는 빈 칸. */
  art: string[];
};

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
