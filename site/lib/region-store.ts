"use client";
// 고른 동네를 브라우저에 기억한다(localStorage). 날씨·러닝 점수, 대회 순서, 장소 기본 지역이 이 값을 따른다.
import { useSyncExternalStore } from "react";
import { DEFAULT_REGION_KEY, findRegion, migrateRegionKey, type Region } from "@/data/regions";

const STORAGE_KEY = "robom:region:v1";
const EVENT = "robom:region";

function readKey() {
  try { return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_REGION_KEY; } catch { return DEFAULT_REGION_KEY; }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export function setRegion(key: string) {
  if (!findRegion(key)) return;
  try { window.localStorage.setItem(STORAGE_KEY, key); } catch { /* 저장이 막혀 있으면 이번 화면에서만 바뀐다 */ }
  memoryKey = key;
  window.dispatchEvent(new Event(EVENT));
}

// 저장이 막힌 브라우저에서도 같은 화면 안에서는 고른 값이 유지되게 한다.
let memoryKey: string | null = null;

export function useRegion(): Region {
  const key = useSyncExternalStore(subscribe, () => memoryKey ?? readKey(), () => DEFAULT_REGION_KEY);
  return findRegion(migrateRegionKey(key)) ?? findRegion(DEFAULT_REGION_KEY)!;
}
