"use client";
// 대회 접수 알림(미리 보기, 3개까지)과 "내 대회"를 이 브라우저에 기억한다(localStorage). 저장이 막혀 있으면 이번 화면에서만 기억한다.
// 진짜 알림은 새 로봄 앱에서 온다. 웹은 고른 것을 기억해 두는 일만 한다.
import { useSyncExternalStore } from "react";

const ALERTS_KEY = "robom:race-alerts:v1";
const MINE_KEY = "robom:my-race:v1";
const EVENT = "robom:race-prefs";
const memory = new Map<string, string>();

function read(key: string) {
  try { return window.localStorage.getItem(key) ?? memory.get(key) ?? ""; } catch { return memory.get(key) ?? ""; }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try { if (value) window.localStorage.setItem(key, value); else window.localStorage.removeItem(key); } catch { /* 저장이 막혀 있으면 이번 화면에서만 */ }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

const useKey = (key: string) => useSyncExternalStore(subscribe, () => read(key), () => "");

/** 알림을 켠 대회 id 목록(켠 차례대로). */
export function useRaceAlerts(): string[] {
  const raw = useKey(ALERTS_KEY);
  return raw ? raw.split(",").filter(Boolean) : [];
}

export function setRaceAlerts(ids: string[]) {
  write(ALERTS_KEY, ids.join(","));
}

/** 내 대회 id. 없으면 "". */
export function useMyRace(): string {
  return useKey(MINE_KEY);
}

export function setMyRace(id: string) {
  write(MINE_KEY, id);
}
