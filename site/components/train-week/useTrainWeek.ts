"use client";
import type { Tab, TrainWeekApi } from "@/lib/train-week/types";
/** 훈련 화면의 값 · 저장 · 계산(총괄이 만드는 중). */
export function useTrainWeek(start: Tab): TrainWeekApi {
  throw new Error(`useTrainWeek(${start}): 만드는 중`);
}
