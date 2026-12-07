"use client";
// 화면을 그리다 멈췄을 때(오류 쪽). 막다른 길이 되지 않게 "다시 시도"와 갈 곳, 문의 메일을 둔다.
import { useEffect } from "react";
import { ErrorScreen } from "@/components/states/States";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { document.title = "화면을 못 그렸어요 | 로봄"; }, []);
  // 고칠 수 있게 개발자 도구에는 원인을 남긴다.
  useEffect(() => { console.error(error); }, [error]);
  return <ErrorScreen onRetry={reset} />;
}
