"use client";
// 동작 칸 · 루틴 쪽의 주소 값(?g · ?mu · ?p · ?e · ?id · ?r)을 화면 상태로: 주소가 하나뿐인 참값이라 공유 · 새로고침 · 뒤로에 그대로 남아요.
// 굽는 쪽(서버)은 빈 값으로 그리고, 브라우저가 주소 값으로 다시 그려요(useSyncExternalStore).
import { useSyncExternalStore } from "react";
import { MY_ROUTINES_KEY, onMineChange } from "@/lib/moves/mine";

const EVENT = "robom:moves-url";
function subscribe(change: () => void) {
  window.addEventListener("popstate", change);
  window.addEventListener(EVENT, change);
  return () => { window.removeEventListener("popstate", change); window.removeEventListener(EVENT, change); };
}
export function useSearch() {
  return useSyncExternalStore(subscribe, () => window.location.search, () => "");
}
/** 쪽을 옮기지 않고 주소의 ? 값만 바꿔요(history 한 칸을 더 쌓지 않음). */
export function patchSearch(values: Record<string, string | null | undefined>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) { if (value) url.searchParams.set(key, value); else url.searchParams.delete(key); }
  if (url.href === window.location.href) return;
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(EVENT));
}

/** 기기의 내 루틴 원문(바뀌면 다시 그림). 서버에서는 없음. */
export function useMineText() {
  return useSyncExternalStore(onMineChange, () => {
    try { return window.localStorage.getItem(MY_ROUTINES_KEY); } catch { return null; }
  }, () => null);
}

const noop = () => () => {};
/** 브라우저에서 살아났나(굽는 쪽 false). 시험이 data-ready 로 기다려요. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
