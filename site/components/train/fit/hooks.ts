"use client";
// 훈련 고르기 화면이 읽는 기기 값: 내 값(수준) · 블록 줄 · 기록 · 화면 고른 것(달리기/걷기 · 빠르기 · 비율 · 보기) · 화면 폭.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DAYS_STORAGE_KEY, parseDays, subscribeDays } from "@/lib/blocks/store";
import { isFitLevel, type FitLevel, type WalkSpeed } from "@/lib/blocks/types";
import { WALKRUN_RATIOS, type WalkRunRatio } from "@/lib/fit";
import { ME_STORAGE_KEY, parseMe, subscribeMe } from "@/lib/me-values";
import { LOG_STORAGE_KEY, parseLog, subscribeLog } from "@/lib/records/quick";

const read = (key: string) => {
  try { return window.localStorage.getItem(key) ?? ""; } catch { return ""; }
};
const none = () => "";

export function useMe() {
  const raw = useSyncExternalStore(subscribeMe, () => read(ME_STORAGE_KEY), none);
  return useMemo(() => parseMe(raw), [raw]);
}

export function useDays() {
  const raw = useSyncExternalStore(subscribeDays, () => read(DAYS_STORAGE_KEY), none);
  return useMemo(() => parseDays(raw || null), [raw]);
}

export function useLogRuns() {
  const raw = useSyncExternalStore(subscribeLog, () => read(LOG_STORAGE_KEY), none);
  return useMemo(() => parseLog(raw || null), [raw]);
}

// ── 화면 고른 것(기기 한 곳) ──
export const FIT_VIEW_KEY = "robom:train-fit:v1";
const VIEW_EVENT = "robom:train-fit";
export type FitView = { mode: "run" | "walk"; speed: WalkSpeed; ratio: WalkRunRatio | null; screen: "easy" | "all" | null; browse: FitLevel | null };
const START: FitView = { mode: "run", speed: "brisk", ratio: null, screen: null, browse: null };

export function parseView(raw: string): FitView {
  if (!raw) return START;
  try {
    const data = JSON.parse(raw) as Partial<FitView>;
    return {
      mode: data.mode === "walk" ? "walk" : "run",
      speed: data.speed === "easy" || data.speed === "fast" ? data.speed : "brisk",
      ratio: WALKRUN_RATIOS.some((item) => item.id === data.ratio) ? (data.ratio as WalkRunRatio) : null,
      screen: data.screen === "easy" || data.screen === "all" ? data.screen : null,
      browse: isFitLevel(data.browse) ? data.browse : null,
    };
  } catch {
    return START;
  }
}
let memory: string | null = null;
const readView = () => memory ?? read(FIT_VIEW_KEY);
const subscribeView = (callback: () => void) => {
  window.addEventListener(VIEW_EVENT, callback);
  return () => window.removeEventListener(VIEW_EVENT, callback);
};

export function useFitView(): [FitView, (patch: Partial<FitView>) => void] {
  const raw = useSyncExternalStore(subscribeView, readView, none);
  const view = useMemo(() => parseView(raw), [raw]);
  const set = useCallback((patch: Partial<FitView>) => {
    const next = JSON.stringify({ ...parseView(readView()), ...patch });
    try { window.localStorage.setItem(FIT_VIEW_KEY, next); memory = null; } catch { memory = next; }
    window.dispatchEvent(new Event(VIEW_EVENT));
  }, []);
  return [view, set];
}

/** 화면 폭(브라우저에서만 · 서버 렌더는 false). */
export function useWide(query: string) {
  const subscribe = useCallback((callback: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", callback);
    return () => list.removeEventListener("change", callback);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
