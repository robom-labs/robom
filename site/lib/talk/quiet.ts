// 톡방 알림 끄기(시안 2판 MeetC ⋯ → 알림 끄기): 끈 방은 안 읽은 수를 모임 탭 · 톡 탭 숫자에 더하지 않고, 줄의 숫자는 회색으로.
// 이 브라우저 localStorage 에만(방 id 목록) · 로그아웃하면 "robom.talk." 묶음과 함께 지운다(lib/auth/session.ts).
import { useSyncExternalStore } from "react";

export const QUIET_KEY = "robom.talk.quiet.v1";
const MAX = 100;
const EMPTY: readonly string[] = [];

let cache: readonly string[] | null = null;
const listeners = new Set<() => void>();

function read(): readonly string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(window.localStorage.getItem(QUIET_KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 80).slice(0, MAX) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => { if (event.key === QUIET_KEY || event.key === null) { cache = null; fn(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

/** 알림을 끈 방 id 목록. */
export function useQuietRooms(): readonly string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** 그 방 알림 끄기(on) · 켜기(!on). */
export function setRoomQuiet(roomId: string, on: boolean) {
  const now = read().filter((id) => id !== roomId);
  cache = on ? [roomId, ...now].slice(0, MAX) : now;
  try { window.localStorage.setItem(QUIET_KEY, JSON.stringify(cache)); } catch { /* 꽉 참 · 막힘: 이번 화면에서만 */ }
  for (const fn of listeners) fn();
}
