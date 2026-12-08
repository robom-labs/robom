"use client";
// 오늘 날짜(한국). 정적 HTML은 구운 날(RENDER_DAY: 빌드 날과 자료 기준일 중 늦은 날)로 그려지고,
// 브라우저에서 진짜 오늘로 바뀐다(하이드레이션 어긋남 없이).
import { useSyncExternalStore } from "react";
import { todayInKorea } from "./dates";
import { DATA_AS_OF, RENDER_DAY } from "./render-day";

const noop = () => () => {};

export { DATA_AS_OF, RENDER_DAY };

export function useToday() {
  return useSyncExternalStore(noop, () => todayInKorea(), () => RENDER_DAY);
}

/** 브라우저에서만 true. 서버 렌더와 첫 하이드레이션에서는 false. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

const tick = (onChange: () => void) => { const timer = window.setInterval(onChange, 20_000); return () => window.clearInterval(timer); };

/** 지금 한국 시각(시·분). 서버 렌더와 첫 하이드레이션에서는 null, 브라우저에서 1분마다 바뀐다. */
export function useKoreaClock() {
  const minute = useSyncExternalStore(tick, () => Math.floor(Date.now() / 60_000), () => 0);
  if (!minute) return null;
  const at = new Date(minute * 60_000 + 9 * 3_600_000);
  return { hour: at.getUTCHours(), minute: at.getUTCMinutes() };
}
