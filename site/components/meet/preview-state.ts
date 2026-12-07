// 미리 보기 화면 상태(보통 · 제재 중 · 만 19세 미만). 손님 화면에는 고르는 칸을 두지 않고 주소로만 연다(12/7 결정 A):
// /meet/?state=sanction · /meet/chat/?state=teen — 검수·디자인 확인용.
import { useSyncExternalStore } from "react";
import type { PreviewState } from "./parts";

function read(): PreviewState {
  const value = new URLSearchParams(window.location.search).get("state");
  return value === "sanction" || value === "teen" ? value : "normal";
}
function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export function usePreviewStateParam(): PreviewState {
  return useSyncExternalStore(subscribe, read, () => "normal");
}
