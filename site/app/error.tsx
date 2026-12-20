"use client";
// 화면을 그리다 멈췄을 때(오류 쪽). 막다른 길이 되지 않게 "다시 시도"와 갈 곳, 문의 메일을 둔다.
// 화면 파일을 못 받은 때(신호 끊김 · 새 판이 올라가 옛 파일이 없음)는 쪽을 새로 열어야만 낫는다 → 한 번은 스스로, 그다음은 단추로.
import { useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import { ErrorScreen } from "@/components/states/States";
import { isMissingFile, shouldReopen } from "@/lib/missing-file";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [reopening] = useState(() => typeof window !== "undefined" && shouldReopen(error, {
    online: navigator.onLine,
    openedBy: (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type,
  }));
  // 잠깐 쉬고 연다: 끊긴 신호가 돌아올 틈.
  useEffect(() => {
    if (!reopening) return;
    const wait = window.setTimeout(() => window.location.reload(), 900);
    return () => window.clearTimeout(wait);
  }, [reopening]);
  useEffect(() => { document.title = "화면을 못 그렸어요 | 로봄"; }, []);
  // 고칠 수 있게 개발자 도구에는 원인을 남긴다.
  useEffect(() => { console.error(error); }, [error]);
  // 대개편 0-B: 오류가 나도 메뉴·아래 탭이 있는 틀 안에서(막다른 길 없음).
  if (reopening) return <AppShell>{null}</AppShell>;
  return <AppShell><ErrorScreen framed onRetry={isMissingFile(error) ? () => window.location.reload() : reset} /></AppShell>;
}
