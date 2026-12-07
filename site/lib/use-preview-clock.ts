"use client";
// 미리 보기 하나의 시계(lib/preview-clock)를 화면에서 읽는 훅. 정적 HTML·첫 하이드레이션은 이야기를 써 둔 날(12/6)로 그리고,
// 브라우저에서 진짜 오늘(한국 시간)로 다시 그린다(useSyncExternalStore 의 서버 값 → 브라우저 값, 하이드레이션 어긋남 없음).
// 화면 시험(e2e)만 window.__robomPreviewToday 로 미리 보기의 날을 정할 수 있다 — 내 컴퓨터 주소(localhost·127.0.0.1)에서만 읽고,
// robom.kr 같은 운영 주소에서는 무시한다(날씨·대회 같은 진짜 날짜는 이 값과 상관없다).
import { useSyncExternalStore } from "react";
import { todayInKorea } from "./dates";
import { PREVIEW_ANCHOR, previewClock, type PreviewClock } from "./preview-clock";

declare global {
  interface Window { __robomPreviewToday?: string }
}

const noop = () => () => {};
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;

/** 시험 전용 날(내 컴퓨터 주소에서만). 없으면 null. */
function testDay() {
  const day = window.__robomPreviewToday;
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && LOCAL_HOST.test(window.location.hostname) ? day : null;
}

/** 미리 보기 속 오늘(진짜 오늘, 서버 렌더는 12/6). */
export function usePreviewToday() {
  return useSyncExternalStore(noop, () => testDay() ?? todayInKorea(), () => PREVIEW_ANCHOR);
}

export function usePreviewClock(): PreviewClock {
  return previewClock(usePreviewToday());
}
