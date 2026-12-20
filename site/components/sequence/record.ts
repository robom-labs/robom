// 끝난 운동 → 기기 기록(sequence summary 어댑터) + 느낌 한 번(⑱-2) + 공유 카드 값(지도 선 없음).
import { DONE_STORAGE_KEY, parseDone, writeDone } from "@/app/today/day-model";
import { finishedToday, todayLineDate, type SeqState } from "@/lib/sequence";
import { readLog, writeLog, type DeviceRun } from "@/lib/records/quick";
import { programBlockId } from "@/lib/plan-day/adapter";
import { markDone, readPlan, writePlan } from "@/lib/plan-store/store";
import type { CardRun } from "@/lib/share-card";
import type { Feel } from "@/lib/blocks/types";
import { FEEL_SCORE } from "./screen";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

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

/**
 * 오늘 줄(today-<날짜>)을 마치면 끝까지 한 블록을 "오늘 끝낸 블록"(robom:today-done:v1)에 남겨요 — 오늘 카드 · 훈련표 · 폰이 같이 읽어요.
 * 근력만 한 날처럼 달리기 기록이 없는 운동도 끝낸 것으로 보이게. 다른 줄 · 날짜가 다른 줄은 건드리지 않아요.
 * 프로그램 러닝을 끝까지 했으면 프로그램(robom:plan:v2)의 그날에도 완료를 남겨요(runId = 방금 저장한 달리기 기록).
 */
export function markTodayDone(state: Pick<SeqState, "lineId" | "runs" | "startDay">, runId?: string, store: Store | null = browserStore()) {
  const ids = finishedToday(state);
  const date = todayLineDate(state.lineId);
  if (!store || !date || date !== state.startDay || !ids.length) return false;
  const plan = readPlan(store);
  if (plan && ids.includes(programBlockId(plan.id, date))) writePlan(markDone(plan, date, runId), store);
  const done = parseDone(store.getItem(DONE_STORAGE_KEY), date);
  return writeDone({ ...done, ids: [...new Set([...done.ids, ...ids])] }, store);
}

/** 기록 → 공유 카드 값. 지도 선은 싣지 않아요(차례대로 진행은 길을 재지 않음). */
export const cardRunOf = (run: Pick<DeviceRun, "date" | "km" | "sec">, title: string): CardRun => ({ date: run.date, km: run.km, sec: run.sec, title });
