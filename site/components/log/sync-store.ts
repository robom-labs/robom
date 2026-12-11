"use client";
// 기록 화면이 기기 저장(기록 · 플랜 · 내 수준)을 읽는 훅. 서버 · 첫 그림은 undefined(아직 모름) → 화면은 뼈대만.
import { useMemo, useSyncExternalStore } from "react";
import type { FitLevel } from "@/lib/blocks/types";
import { LOG_STORAGE_KEY, parseLog, subscribeLog, type DeviceRun } from "@/lib/records/quick";
import { readRelevelMemory, RELEVEL_STORAGE_KEY, type RelevelMemory } from "@/lib/records/relevel";
import { LEVEL_STORAGE_KEY, readLevel } from "@/lib/records/screen";
import { parseStored, PLAN_STORAGE_KEY, subscribePlan, type StoredPlan } from "@/lib/plan-store/store";

export const LEVEL_EVENT = "robom:level";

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
    if (event.key === null || event.key === LEVEL_STORAGE_KEY || event.key === RELEVEL_STORAGE_KEY) callback();
  };
  window.addEventListener(LEVEL_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LEVEL_EVENT, callback);
    window.removeEventListener("storage", onStorage);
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

/** 고른 수준 · 수준 묻기 기억. */
export function useLevelMemory(): { level: FitLevel | null; memory: RelevelMemory | null } | undefined {
  const text = useSyncExternalStore<string | undefined>(subscribeLevel, () => `${raw(LEVEL_STORAGE_KEY)}|${raw(RELEVEL_STORAGE_KEY)}`, server);
  return useMemo(() => (text === undefined ? undefined : { level: readLevel(), memory: readRelevelMemory() }), [text]);
}

export const levelChanged = () => window.dispatchEvent(new Event(LEVEL_EVENT));
