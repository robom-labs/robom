"use client";
// 손님 미리 보기의 "들어간 방 · 내가 만든 크루방"(§55). 톡방 목록과 따로 뜨는 방 창이 서로 다른 창이라
// 이 브라우저(localStorage)에 두고 나눠 본다. 회원은 서버 자료라 이걸 쓰지 않는다. 저장이 막혀 있으면 이번 화면에서만.
import { useSyncExternalStore } from "react";
import type { Room } from "@/data/meet-preview";

export type PreviewCrew = Room & { recruiting?: boolean };
export type PreviewRooms = { joined: string[]; crews: PreviewCrew[] };

const KEY = "robom:meet-preview-rooms:v1";
const EVENT = "robom:meet-preview-rooms";
let memory: string | null = null;
let cacheRaw: string | null | undefined;
let cacheValue: PreviewRooms | null = null;

function read(): string | null {
  try { return window.localStorage.getItem(KEY) ?? memory; } catch { return memory; }
}

function parse(raw: string | null, fallback: PreviewRooms): PreviewRooms {
  if (!raw) return fallback;
  try {
    const value = JSON.parse(raw) as Partial<PreviewRooms>;
    if (!Array.isArray(value.joined) || !Array.isArray(value.crews)) return fallback;
    return { joined: value.joined.filter((id): id is string => typeof id === "string"), crews: value.crews };
  } catch { return fallback; }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === KEY) onChange(); };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onStorage); window.removeEventListener("focus", onChange); };
}

export function usePreviewRooms(fallback: PreviewRooms): [PreviewRooms, (next: PreviewRooms | ((prev: PreviewRooms) => PreviewRooms)) => void] {
  const snapshot = () => {
    const raw = read();
    if (raw !== cacheRaw || !cacheValue) { cacheRaw = raw; cacheValue = parse(raw, fallback); }
    return raw ? cacheValue : fallback;
  };
  const value = useSyncExternalStore(subscribe, snapshot, () => fallback);
  const set = (next: PreviewRooms | ((prev: PreviewRooms) => PreviewRooms)) => {
    const resolved = typeof next === "function" ? next(snapshot()) : next;
    const raw = JSON.stringify(resolved);
    memory = raw;
    try { window.localStorage.setItem(KEY, raw); } catch { /* 이번 화면에서만 */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, set];
}
