"use client";
// 톡 창은 어디서든(시안 2판 PcD2): 모임 밖 화면에서도 열어 둔 톡 창이 그대로 떠 있어요.
// PC · 태블릿 가로(1024~)에서, 열어 둔 창이 있을 때만 톡 창 묶음을 불러요(없으면 아무것도 안 불러 가벼움).
import { lazy, Suspense, useSyncExternalStore } from "react";
import { talkStore } from "@/lib/talk/store";

const TalkDock = lazy(() => import("./TalkDock").then((mod) => ({ default: mod.TalkDock })));
const WIDE = "(min-width: 1024px)";
const subscribeWide = (fn: () => void) => { const query = window.matchMedia(WIDE); query.addEventListener("change", fn); return () => query.removeEventListener("change", fn); };

export function DockAnywhere() {
  // 모임 쪽(/meet/ · /meet/chat/)은 그 화면이 톡 창을 그려요: 두 번 그리지 않게.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches && !window.location.pathname.startsWith("/meet"), () => false);
  const any = useSyncExternalStore((fn) => talkStore().subscribe(fn), () => talkStore().get().wins.length > 0, () => false);
  return wide && any ? <Suspense fallback={null}><TalkDock /></Suspense> : null;
}
