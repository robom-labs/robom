"use client";
// 고른 동네를 브라우저에 기억한다(localStorage). 날씨·러닝 점수, 대회 순서, 장소 기본 지역이 이 값을 따른다.
// 아직 안 골랐으면 "전국"(NATION_REGION, §1-3 지방 먼저: 서울을 기본값으로 쓰지 않음) — 화면은 날씨 대신 "동네 고르기".
import { useSyncExternalStore } from "react";
import { NATION_KEY, NATION_REGION, REGIONS, findRegion, migrateRegionKey, type Region } from "@/data/regions";

const STORAGE_KEY = "robom:region:v1";
const EVENT = "robom:region";

function readKey() {
  try { return window.localStorage.getItem(STORAGE_KEY) ?? NATION_KEY; } catch { return NATION_KEY; }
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
  const key = useSyncExternalStore(subscribe, () => memoryKey ?? readKey(), () => NATION_KEY);
  return findRegion(migrateRegionKey(key)) ?? NATION_REGION;
}

/** 사람이 동네를 골랐는지(안 골랐으면 "전국"). */
export function useRegionChosen() {
  return useRegion().key !== NATION_KEY;
}

/** 회원의 가입 동네(이름 "부산 해운대구" 또는 열쇠)를, 이 브라우저에서 아직 동네를 안 골랐을 때만 기본으로 쓴다. */
export function adoptRegion(labelOrKey: string | null | undefined) {
  if (!labelOrKey) return;
  try { if (window.localStorage.getItem(STORAGE_KEY) !== null) return; } catch { /* 저장이 막혀 있으면 이번 화면에서만 */ }
  if (memoryKey) return;
  const region = REGIONS.find((item) => item.key === migrateRegionKey(labelOrKey) || item.label === labelOrKey);
  if (region) setRegion(region.key);
}
