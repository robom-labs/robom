"use client";
// 그리기 전 누름 살리기(짝: lib/early-tap-script.ts 의 EARLY_TAP_SCRIPT — 쪽 HTML 에서 누름을 적어 둠).
import { useEffect } from "react";

type EarlyWindow = Window & { __robomTapReady?: boolean; __robomTaps?: string[] };

/** 화면이 붙은 뒤: 그 전에 눌린 data-early-tap 단추를 다시 누른다(이 화면이 가진 이름만). */
export function useEarlyTap(names: readonly string[]) {
  const key = names.join(" ");
  useEffect(() => {
    const w = window as EarlyWindow;
    w.__robomTapReady = true;
    const taps = w.__robomTaps ?? [];
    for (const name of key.split(" ")) {
      const at = taps.indexOf(name);
      if (at < 0) continue;
      taps.splice(at, 1);
      document.querySelector<HTMLElement>(`[data-early-tap="${name}"]`)?.click();
    }
  }, [key]);
}
