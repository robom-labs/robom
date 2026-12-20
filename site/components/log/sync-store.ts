"use client";
// 기록 화면이 기기 저장(기록 · 플랜 · 내 기록)을 읽는 훅. 서버 · 첫 그림은 undefined(아직 모름) → 화면은 뼈대만.
import { useMemo, useSyncExternalStore } from "react";
import { LOG_STORAGE_KEY, parseLog, subscribeLog, type DeviceRun } from "@/lib/records/quick";
import { readRelevelMemory, RELEVEL_STORAGE_KEY, type RelevelMemory } from "@/lib/records/relevel";
import { ME_STORAGE_KEY, readMe, subscribeMe } from "@/lib/me-values";
import { readSettings, recordView, subscribeSettings, TRAIN_WEEK_KEY } from "@/lib/train-week/settings";
import type { RecordView } from "@/lib/train-week/types";
import { parseStored, PLAN_STORAGE_KEY, subscribePlan, type StoredPlan } from "@/lib/plan-store/store";

/** 기록 바꿀지 물은 기억(robom:relevel:v1)을 적은 뒤 쏘는 신호. */
export const LEVEL_EVENT = "robom:relevel";

const raw = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const server = () => undefined;

function subscribeLevel(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RELEVEL_STORAGE_KEY) callback();
  };
  window.addEventListener(LEVEL_EVENT, callback);
  window.addEventListener("storage", onStorage);
  const offMe = subscribeMe(callback);
  const offSettings = subscribeSettings(callback);
  return () => {
    window.removeEventListener(LEVEL_EVENT, callback);
    window.removeEventListener("storage", onStorage);
    offMe();
    offSettings();
  };
}

/** 기기 기록(새 것이 앞). 아직 모르면 undefined. */
export function useDeviceLog(): DeviceRun[] | undefined {
  const text = useSyncExternalStore<string | null | undefined>(subscribeLog, () => raw(LOG_STORAGE_KEY), server);
  return useMemo(() => (text === undefined ? undefined : parseLog(text)), [text]);
}

/** 기기 플랜(없으면 null). 아직 모르면 undefined. */
export function useDevicePlan(): StoredPlan | null | undefined {
  const text = useSyncExternalStore<string | null | undefined>(subscribePlan, () => raw(PLAN_STORAGE_KEY), server);
  return useMemo(() => (text === undefined ? undefined : parseStored(text)), [text]);
}

/** 훈련 화면 맨 위에 적어 둔 내 기록 · 바꿀지 물은 기억. */
export function useMyRecord(): { view: RecordView; memory: RelevelMemory | null } | undefined {
  const text = useSyncExternalStore<string | undefined>(subscribeLevel, () => `${raw(ME_STORAGE_KEY)}|${raw(TRAIN_WEEK_KEY)}|${raw(RELEVEL_STORAGE_KEY)}`, server);
  return useMemo(() => (text === undefined ? undefined : { view: recordView(readSettings(), readMe()), memory: readRelevelMemory() }), [text]);
}

export const levelChanged = () => window.dispatchEvent(new Event(LEVEL_EVENT));
