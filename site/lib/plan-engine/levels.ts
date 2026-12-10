// 수준 6단계 한 벌(MASTER_PLAN_V2 3-5 표 · ⑮). 10K 로 환산한 기록으로 정한다.
// 엔진 기준 기록 75 · 65 · 55 · 45 · 40 · 35분 — 최근 기록이 없으면 이 값으로 페이스를 낸다.
import { equivalentTime } from "./paces";

export type LevelIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type LevelKey = "intro" | "novice" | "mid" | "adv" | "masters" | "elite";

export type Level = {
  index: LevelIndex;
  key: LevelKey;
  name: string;
  /** 엔진 기준 10K 기록(초). */
  basis10k: number;
  /** 이 수준의 10K 환산 범위(초). slower 보다 빠르고 faster 이상이면 이 수준. 입문은 위가 없고 선수급은 아래가 없다. */
  faster: number;
  slower: number;
  /** 주에 강한 훈련 [가장 적게, 가장 많이]. */
  hard: readonly [number, number];
};

export const LEVELS: readonly Level[] = [
  { index: 0, key: "intro", name: "입문", basis10k: 75 * 60, faster: 70 * 60, slower: Infinity, hard: [0, 0] },
  { index: 1, key: "novice", name: "초급", basis10k: 65 * 60, faster: 60 * 60, slower: 70 * 60, hard: [1, 1] },
  { index: 2, key: "mid", name: "중급", basis10k: 55 * 60, faster: 50 * 60, slower: 60 * 60, hard: [1, 2] },
  { index: 3, key: "adv", name: "고급", basis10k: 45 * 60, faster: 42.5 * 60, slower: 50 * 60, hard: [2, 2] },
  { index: 4, key: "masters", name: "마스터즈", basis10k: 40 * 60, faster: 37.5 * 60, slower: 42.5 * 60, hard: [2, 3] },
  { index: 5, key: "elite", name: "선수급", basis10k: 35 * 60, faster: 0, slower: 37.5 * 60, hard: [3, 3] },
];

export const LEVEL_NAMES = LEVELS.map((level) => level.name);

/** 10K 환산 기록(초) → 수준. 경계 값은 빠른 쪽 수준(60:00 = 중급, 70:00 = 초급). */
export function levelFrom10k(sec10k: number): LevelIndex {
  for (const level of LEVELS) if (sec10k > level.faster) return level.index;
  return 5;
}

/** 아무 거리 기록 하나 → 수준. */
export const levelFromRecord = (km: number, sec: number): LevelIndex => levelFrom10k(equivalentTime(sec, km, 10));

export const isLevel = (value: unknown): value is LevelIndex => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 5;
