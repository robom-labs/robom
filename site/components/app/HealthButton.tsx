"use client";
// 로봄 앱 웹 화면에서만 쓰는 부품: 앱인지(useRobomApp)와 헬스 커넥트 다리 버튼(HealthButton). 다리는 lib/app/bridge.
// useRobomApp 은 서버·첫 하이드레이션에서 false, 마운트 뒤 진짜 값 — 첫 그림(보통 QR 버튼)과 하이드레이션이 어긋나지 않는다.
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "@/components/ui";
import { callHealth, healthMessage, isRobomApp, type HealthAction } from "@/lib/app/bridge";

const noop = () => () => {};

export function useRobomApp(): boolean {
  return useSyncExternalStore(noop, () => isRobomApp(), () => false);
}

/** 앱에 헬스 커넥트 연결·가져오기를 부탁하는 버튼. 기다리는 동안 막고(최대 30초), 답은 짧은 알림으로. */
export function HealthButton({ action, className, children }: { action: HealthAction; className?: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const result = await callHealth(action);
    setBusy(false);
    toast(healthMessage(action, result));
  };
  return <button type="button" className={className} onClick={run} disabled={busy} aria-busy={busy || undefined} data-health={action}>{children}</button>;
}
