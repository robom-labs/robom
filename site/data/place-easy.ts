// 걷기 길 분류 · 초보 딱지 5 · 처음 달리기 좋은 곳(⑱-8 · 시안 판 Easy ⑤). 원본 data/place-easy.json 은
// scripts/build-place-easy.mjs 가 이미 있는 자료(장소 · 코스 선 · 코스 조건)로만 만든다 — 모르면 딱지를 달지 않음.
import raw from "./place-easy.json";

export type EasyLabel = "평지" | "한 바퀴" | "신호 없음" | "화장실" | "밝은 길";
/** 코스 화면 맨 위 칩: 달리기 · 걷뛰 · 걷기. */
export type EasyMode = "run" | "runwalk" | "walk";
export type PlaceEasy = { modes: EasyMode[]; labels: EasyLabel[]; firstRun?: true };

const data = raw as unknown as { asOf: string; source: string; labels: EasyLabel[]; count: number; places: Record<string, PlaceEasy> };

export const EASY_LABELS = data.labels;
export const EASY_MODES: readonly { id: EasyMode; name: string }[] = [
  { id: "run", name: "달리기" },
  { id: "runwalk", name: "걷기·달리기" },
  { id: "walk", name: "걷기" },
];
export const PLACE_EASY_AS_OF = data.asOf;
const NONE: PlaceEasy = { modes: [], labels: [] };

export const placeEasy = (id: string): PlaceEasy => data.places[id] ?? NONE;
/** 처음 달리기 좋은 곳 id(딱지 많은 순). */
export const FIRST_RUN_IDS: readonly string[] = Object.entries(data.places)
  .filter(([, row]) => row.firstRun)
  .sort((a, b) => b[1].labels.length - a[1].labels.length)
  .map(([id]) => id);
