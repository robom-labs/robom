"use client";
import { OverlayButton } from "@/components/shell/OverlayButton";
import { IcPin } from "@/components/meet/parts";
import type { MeetHome } from "@/lib/meet-near";
/** 맨 위 "내 위치" 한 줄(§55): 기준 동네 + 바꾸기(윗줄 동네 고르기 창 그대로). 좌표는 브라우저 안에서만. */
export function WhereBar({ home, live, what = "정모" }: { home: MeetHome; live: boolean; what?: string }) {
  const word = home.picked ? "내 위치 · 고른 동네" : live ? "내 동네" : "예시 동네";
  return (
    <p className="mt-where">
      <IcPin size={17} />
      <span className="mt-where-t"><b>{home.label}</b> 기준<small>{word} · 가까운 {what} 먼저</small></span>
      <OverlayButton overlay="region" className="mt-where-btn">바꾸기</OverlayButton>
    </p>
  );
}
