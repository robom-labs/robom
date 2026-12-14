// 끝난 운동 → 기기 기록(sequence summary 어댑터) + 느낌 한 번(⑱-2) + 공유 카드 값(지도 선 없음).
import { readLog, writeLog, type DeviceRun } from "@/lib/records/quick";
import type { CardRun } from "@/lib/share-card";
import type { Feel } from "@/lib/blocks/types";
import { FEEL_SCORE } from "./screen";

type Store = Pick<Storage, "getItem" | "setItem">;

const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

/** 기록 한 줄의 느낌을 바꿔 써요(같은 느낌이면 그대로). 못 찾으면 false. */
export function setRunFeel(runId: string, feel: Feel, store: Store | null = browserStore()) {
  if (!store) return false;
  const all = readLog(store);
  const index = all.findIndex((run) => run.id === runId);
  if (index < 0) return false;
  const score = FEEL_SCORE[feel];
  if (all[index].feel === score) return true;
  return writeLog(all.map((run, at) => (at === index ? { ...run, feel: score } : run)), store);
}

/** 기록 → 공유 카드 값. 지도 선은 싣지 않아요(차례대로 진행은 길을 재지 않음). */
export const cardRunOf = (run: Pick<DeviceRun, "date" | "km" | "sec">, title: string): CardRun => ({ date: run.date, km: run.km, sec: run.sec, title });
