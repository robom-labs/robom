"use client";
// 화면 위에 뜨는 것(찾기·동네 고르기·휴대폰에서 이어 하기·더보기)을 어디서든 열기 위한 작은 신호 통로.
export type OverlayName = "search" | "region" | "phone" | "more" | "menu" | "login";

const EVENT = "robom:overlay";

export function openOverlay(name: OverlayName) {
  window.dispatchEvent(new CustomEvent<OverlayName>(EVENT, { detail: name }));
}

export function onOverlay(handler: (name: OverlayName) => void) {
  const listener = (event: Event) => handler((event as CustomEvent<OverlayName>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
