"use client";
// 아래 고정 막대([오늘 30분] · [시작] 같은 주 버튼 줄 · 배치 틀의 서랍 시트) 높이를 틀 전체에 알린다 → CSS 변수 --dock-h.
// 토스트(.ds-toasts · .ui-toasts)는 하단바 + --dock-h + 안전 영역 위에 뜬다 — 막대와 겹침 0.
// 쓰는 법(화면 묶음): 아래 고정 막대 요소에 ref 를 달고 한 줄.
//   const ref = useRef<HTMLDivElement>(null); useDockHeight(ref);
// 막대가 보이지 않으면(display:none · 넓은 화면) 0 으로 센다. 화면을 떠나면 지운다.
// JS 없이 쓰려면 CSS 로 :root:has(.내-막대) { --dock-h: 72px; } 도 된다.
import { useEffect, type RefObject } from "react";

export const DOCK_VAR = "--dock-h";

export function useDockHeight(ref: RefObject<HTMLElement | null>, on = true) {
  useEffect(() => {
    const node = ref.current;
    if (!on || !node) return;
    const root = document.documentElement;
    const write = () => {
      const box = node.getBoundingClientRect();
      const fixed = getComputedStyle(node).position === "fixed";
      // 화면 아래에 붙은 동안만 센다(막대 위쪽 ~ 화면 아래, 하단바 높이 포함 — 토스트 CSS 가 하단바를 따로 더하므로 그만큼은 뺀다).
      const tabs = document.querySelector(".sh-tabs");
      const tabsTop = tabs && getComputedStyle(tabs).display !== "none" ? tabs.getBoundingClientRect().top : window.innerHeight;
      const height = fixed && box.height > 0 ? Math.max(0, Math.round(tabsTop - box.top)) : 0;
      root.style.setProperty(DOCK_VAR, `${height}px`);
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(node);
    window.addEventListener("resize", write);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", write);
      root.style.removeProperty(DOCK_VAR);
    };
  }, [ref, on]);
}
