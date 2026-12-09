"use client";
// 현재 위치 칸(REVISION §47·§48). 첫 화면 점수 카드와 동네 고르기 창이 같이 쓴다.
// 위치는 이 브라우저 안에서 가까운 시·군·구를 찾는 데만 쓰고 서버로 보내거나 저장하지 않는다(lib/region-store).
import { findRegion } from "@/data/regions";
import { startLocating, stopLocating, useLocation } from "@/lib/region-store";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { IconPin } from "../icons";
import "./locate.css";

const SAY: Partial<Record<string, string>> = {
  denied: "브라우저에서 위치 허락이 꺼져 있어요",
  far: "위치는 국내에서만 찾을 수 있어요",
  error: "위치를 못 찾았어요",
};

export function LocateChip({ className = "" }: { className?: string }) {
  const loc = useLocation();
  if (!WEB_LOCATE_ENABLED || loc.status === "unsupported") return null;
  const region = loc.key ? findRegion(loc.key) : null;
  if (loc.status === "on" && region) {
    return (
      <div className={`loc-chip ${className}`} data-state="on">
        <span className="loc-here"><IconPin size={15} />현재 위치</span>
        <button type="button" className="loc-off" onClick={() => stopLocating(true)}><span className="loc-x" aria-hidden="true">×</span><span className="loc-t">현재 위치 쓰지 않기</span></button>
      </div>
    );
  }
  return (
    <div className={`loc-chip ${className}`} data-state={loc.status}>
      <button type="button" className="loc-on" onClick={() => startLocating(true)} disabled={loc.status === "asking"} aria-busy={loc.status === "asking" || undefined}>
        <IconPin size={15} /><span className="loc-t">{loc.status === "asking" ? "위치 찾는 중" : "현재 위치로 보기"}</span>
      </button>
      {SAY[loc.status] && <span className="loc-say" role="status">{SAY[loc.status]}</span>}
    </div>
  );
}

/** 처음 위치를 물을 때 한 줄 안내와 약관 링크(위치정보법: 무엇에 쓰는지 먼저 알린다). */
export function LocateNotice() {
  const loc = useLocation();
  if (!WEB_LOCATE_ENABLED || loc.status !== "asking" || !loc.firstAsk) return null;
  return (
    <p className="loc-notice" role="status">
      <IconPin size={16} />
      <span>가까운 동네 날씨를 보여 드리려고 위치를 물어요. 위치는 이 브라우저 안에서만 쓰고 저장하거나 보내지 않아요. <a href="/terms/location/">위치기반서비스 이용약관</a></span>
    </p>
  );
}
