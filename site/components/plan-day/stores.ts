"use client";
// 내 플랜 판이 읽는 기기 값: 블록 줄 · 기기 플랜 · 판 기기 값 · 오늘 · 화면 꼴. 정적 HTML(서버)에서는 비어 있고 브라우저에서 채워요.
import { useMemo, useSyncExternalStore } from "react";
import { DAYS_STORAGE_KEY, parseDays, subscribeDays } from "@/lib/blocks/store";
import { todayInKorea } from "@/lib/dates";
import { DAY_PREFS_KEY, parsePrefs, subscribePrefs } from "@/lib/plan-day";
import { parseStored, PLAN_STORAGE_KEY, subscribePlan } from "@/lib/plan-store";

const readRaw = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const noSub = () => () => {};

export function useDays() {
  const raw = useSyncExternalStore(subscribeDays, () => readRaw(DAYS_STORAGE_KEY), () => null);
  return useMemo(() => parseDays(raw), [raw]);
}

export function useStoredPlan() {
  const raw = useSyncExternalStore(subscribePlan, () => readRaw(PLAN_STORAGE_KEY), () => null);
  return useMemo(() => parseStored(raw), [raw]);
}

export function useDayPrefs() {
  const raw = useSyncExternalStore(subscribePrefs, () => readRaw(DAY_PREFS_KEY), () => null);
  return useMemo(() => parsePrefs(raw), [raw]);
}

/** 오늘(한국). 서버 · 하이드레이션 중에는 "" — 날짜 글자가 빌드 날로 굳지 않게. */
export const useToday = () => useSyncExternalStore(noSub, () => todayInKorea(), () => "");

/** 화면 꼴(⑱-18): 폰 ~599 · 태블릿 세로 600~1023 · 태블릿 가로 1024~1439 · PC 1440~. 서버는 null. */
export type Layout = "phone" | "tall" | "wide" | "pc";
const QUERIES = ["(min-width: 1440px)", "(min-width: 1024px)", "(min-width: 600px)"] as const;
function layoutNow(): Layout {
  if (window.matchMedia(QUERIES[0]).matches) return "pc";
  if (window.matchMedia(QUERIES[1]).matches) return "wide";
  if (window.matchMedia(QUERIES[2]).matches) return "tall";
  return "phone";
}
function subscribeLayout(callback: () => void) {
  const lists = QUERIES.map((query) => window.matchMedia(query));
  lists.forEach((list) => list.addEventListener("change", callback));
  return () => lists.forEach((list) => list.removeEventListener("change", callback));
}
export const useLayout = () => useSyncExternalStore<Layout | null>(subscribeLayout, layoutNow, () => null);

/** 움직임 줄이기(＋ 넣기 날아가기 움직임을 끔). */
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
