"use client";
// 배지 모음(왼쪽)에서 고른 배지를 오른쪽 "고른 배지" 칸과 나눠 쓰는 작은 저장소. 화면 안에서만 기억한다.
import { useSyncExternalStore } from "react";

const DEFAULT_ID = "t_dawn";
let selected = DEFAULT_ID;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function selectBadge(id: string, reveal = false) {
  selected = id;
  listeners.forEach((listener) => listener());
  if (!reveal) return;
  // 넓은 화면은 오른쪽 칸, 좁은 화면은 배지 모음 아래 칸으로 데려간다.
  window.requestAnimationFrame(() => {
    const target = document.getElementById("me-badge-detail");
    if (!target) return;
    const box = target.getBoundingClientRect();
    if (box.top < 80 || box.bottom > window.innerHeight) target.scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  });
}

export function useSelectedBadge() {
  return useSyncExternalStore(subscribe, () => selected, () => DEFAULT_ID);
}
