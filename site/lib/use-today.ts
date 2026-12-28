"use client";
// 오늘 날짜(한국). 정적 HTML은 구운 날(RENDER_DAY: 빌드 날과 자료 기준일 중 늦은 날)로 그려지고,
// 브라우저에서 진짜 오늘로 바뀐다(하이드레이션 어긋남 없이).
import { useSyncExternalStore } from "react";
import { todayInKorea } from "./dates";
import { DATA_AS_OF, RENDER_DAY } from "./render-day";

const noop = () => () => {};

export { DATA_AS_OF, RENDER_DAY };

// 날이 바뀌면 스스로 다시 그려요: 밤에 켜 둔 화면에서 아침에 담아도 어제 칸에 들어가지 않게.
// 화면으로 돌아올 때 바로, 켜 둔 채면 20초 안에. 듣는 곳이 여럿이어도 시계는 하나만 돌아요.
const dayWatchers = new Set<() => void>();
let stopDay: (() => void) | null = null;
const watchDay = () => {
  let last = todayInKorea();
  const check = () => { const now = todayInKorea(); if (now !== last) { last = now; dayWatchers.forEach((tell) => tell()); } };
  const timer = window.setInterval(check, 20_000);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  window.addEventListener("pageshow", check);
  return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); window.removeEventListener("pageshow", check); };
};
const subscribeDay = (onChange: () => void) => {
  dayWatchers.add(onChange);
  stopDay ??= watchDay();
  return () => { dayWatchers.delete(onChange); if (dayWatchers.size === 0) { stopDay?.(); stopDay = null; } };
};

export function useToday() {
  return useSyncExternalStore(subscribeDay, () => todayInKorea(), () => RENDER_DAY);
}

/** 브라우저에서만 true. 서버 렌더와 첫 하이드레이션에서는 false. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** 지금 한국 시각 "2026-12-28T17:30". 서버 렌더와 첫 하이드레이션에서는 구운 날(날짜만), 브라우저에서 1분마다 바뀐다. */
export function useKoreaNow() {
  const minute = useSyncExternalStore(tick, () => Math.floor(Date.now() / 60_000), () => 0);
  return minute ? new Date(minute * 60_000 + 9 * 3_600_000).toISOString().slice(0, 16) : RENDER_DAY;
}

const tick = (onChange: () => void) => { const timer = window.setInterval(onChange, 20_000); return () => window.clearInterval(timer); };

/** 지금 한국 시각(시·분). 서버 렌더와 첫 하이드레이션에서는 null, 브라우저에서 1분마다 바뀐다. */
export function useKoreaClock() {
  const minute = useSyncExternalStore(tick, () => Math.floor(Date.now() / 60_000), () => 0);
  if (!minute) return null;
  const at = new Date(minute * 60_000 + 9 * 3_600_000);
  return { hour: at.getUTCHours(), minute: at.getUTCMinutes() };
}
