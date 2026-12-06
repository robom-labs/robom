"use client";
// 동네를 아직 안 고른 사람("전국")에게 점수 자리에서 보여 주는 "동네 고르기"(§1-3 지방 먼저 · §4-1 상태 · §4-15).
// 예시는 지방을 섞고(부산 해운대 · 대구 수성 · 광주 · 대전 · 제주 애월 · 춘천), 나머지는 동네 고르기 창.
import { REGION_EXAMPLES, findRegion } from "@/data/regions";
import { setRegion } from "@/lib/region-store";
import { openOverlay } from "../shell/overlay-bus";
import "./region-pick.css";

export function RegionPick({ className }: { className?: string }) {
  return (
    <div className={`rg-pick${className ? ` ${className}` : ""}`} role="group" aria-label="내 동네 고르기">
      <p className="rg-pick-t"><b>내 동네 고르기</b><span>지금 점수 · 비 · 좋은 시간</span></p>
      <div className="rg-pick-chips">
        {REGION_EXAMPLES.map((key) => <button key={key} type="button" className="rg-pick-chip" onClick={() => setRegion(key)}>{findRegion(key)?.label ?? key}</button>)}
        <button type="button" className="rg-pick-chip rg-pick-more" onClick={() => openOverlay("region")}>다른 동네</button>
      </div>
    </div>
  );
}
