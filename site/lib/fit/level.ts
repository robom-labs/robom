// 수준 고르기 그림 하나(⑱-2): "쉬지 않고 얼마나 달릴 수 있어요?" → 수준 9단계. 그리고 plan-engine 수준(0~5)과 오가기.
import type { FitLevel } from "../blocks/types";
import { levelFromRecord, type LevelIndex } from "../plan-engine/levels";

export type RunAnswer = "notYet" | "1to5" | "10to20" | "30plus" | "record10k";
export const RUN_ANSWERS: readonly { id: RunAnswer; label: string; level: FitLevel | null }[] = [
  { id: "notYet", label: "아직", level: 0 },
  { id: "1to5", label: "1~5분", level: 1 },
  { id: "10to20", label: "10~20분", level: 2 },
  { id: "30plus", label: "30분 넘게", level: 3 },
  { id: "record10k", label: "10K 기록 있음", level: null },
];

/** plan-engine 수준(입문 0 … 선수급 5) → 수준 9단계(입문 3 … 선수급 8). */
export const toFitLevel = (index: LevelIndex): FitLevel => (index + 3) as FitLevel;
/** 수준 9단계 → plan-engine 수준. 첫걸음(0~2)은 plan-engine 에 없어 null. */
export const toLevelIndex = (level: FitLevel): LevelIndex | null => (level >= 3 ? ((level - 3) as LevelIndex) : null);
/** 플랜 엔진에 넘길 수준(첫걸음은 입문으로). */
export const engineLevel = (level: FitLevel): LevelIndex => toLevelIndex(level) ?? 0;

/** 그림 답 → 수준. 기록 답은 기록(아무 거리)으로 10K 환산해 정하고, 기록이 없으면 입문. */
export function levelFromAnswer(answer: RunAnswer, record?: { km: number; sec: number } | null): FitLevel {
  if (answer === "record10k") return record && record.km > 0 && record.sec > 0 ? toFitLevel(levelFromRecord(record.km, record.sec)) : 3;
  return RUN_ANSWERS.find((item) => item.id === answer)?.level ?? 3;
}
