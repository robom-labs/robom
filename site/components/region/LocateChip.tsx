"use client";
// 현재 위치 칸(REVISION §47·§48 → 대개편 0-B "위치는 한 번만").
// - full: 동네 고르기 창 맨 위. 이유를 먼저 보여 주고, [내 위치로 찾기]를 눌러야 브라우저가 묻는다.
// - compact: 첫 화면 점수 카드·대회 "가까운 순" 줄의 작은 칩. 처음이거나 막혀 있으면 동네 고르기 창(이유·허락하는 법)을 연다.
// 위치는 이 브라우저 안에서만 쓴다(lib/region-store): 찾은 시·군·구 이름, 그리고 이 창에서만 30분 동안 약 100m 로 줄인 점.
// "다시 찾기"·"다시 해 보기"만 기억을 건너뛰고 새로 묻는다(fresh). 처음 [내 위치로 찾기]는 이 창에서 찾아 둔 게 있으면 묻지 않는다.
import { useState } from "react";
import { findRegion } from "@/data/regions";
import { findMyRegion, resumeLocation, stopLocating, useLocation, type LocState } from "@/lib/region-store";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { openOverlay } from "../shell/overlay-bus";
import { IconPin } from "../icons";
import "./locate.css";

const SAY: Partial<Record<string, string>> = {
  far: "위치는 국내에서만 찾을 수 있어요",
  error: "위치를 못 찾았어요. 잠깐 뒤에 다시 해 볼게요",
};

const placeName = (key: string | null) => (key ? findRegion(key)?.label ?? null : null);

function foundDay(at: number | null) {
  if (!at) return null;
  const day = new Date(at + 9 * 3_600_000);
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 찾음`;
}

/** 위치가 막혔을 때 다시 허락하는 법(브라우저마다). */
function AllowHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div className="loc-help">
      <button type="button" className="loc-btn" aria-expanded={open} onClick={() => setOpen((now) => !now)}>허락하는 법</button>
      {open && (
        <ul className="loc-steps">
          <li><b>아이폰 사파리</b> 주소창 왼쪽 <b>가가</b> › 웹 사이트 설정 › 위치 › 허용. 안 되면 설정 › 개인정보 보호 › 위치 서비스 › Safari 웹 사이트 › 앱을 사용하는 동안</li>
          <li><b>크롬·삼성 인터넷</b> 주소창 왼쪽 자물쇠 › 권한 › 위치 › 허용</li>
          <li>허락한 뒤 <b>다시 해 보기</b>를 눌러요.</li>
        </ul>
      )}
    </div>
  );
}

function FullChip({ loc, className }: { loc: LocState; className: string }) {
  const asking = loc.status === "asking";
  const here = placeName(loc.key);
  const found = placeName(loc.found);
  if (loc.status === "on" && here) {
    return (
      <div className={`loc-box ${className}`} data-state="on">
        <p className="loc-line"><IconPin size={16} /><span><b>현재 위치 · {here}</b>{foundDay(loc.at) && <small> ({foundDay(loc.at)})</small>}</span></p>
        <div className="loc-row">
          <button type="button" className="loc-btn" onClick={() => void findMyRegion({ fresh: true })}>내 위치 다시 찾기</button>
          <button type="button" className="loc-btn" onClick={() => stopLocating()}>위치 쓰지 않기</button>
        </div>
      </div>
    );
  }
  if (loc.status === "denied") {
    return (
      <div className={`loc-box ${className}`} data-state="denied">
        <p className="loc-line" role="status"><IconPin size={16} /><span>브라우저에서 위치가 막혀 있어요. 아래에서 동네를 직접 골라도 돼요.</span></p>
        <div className="loc-row">
          <AllowHelp />
          <button type="button" className="loc-btn" onClick={() => void findMyRegion({ fresh: true })}>다시 해 보기</button>
        </div>
      </div>
    );
  }
  return (
    <div className={`loc-box ${className}`} data-state={loc.status}>
      <p className="loc-line"><IconPin size={16} /><span>내 위치로 가까운 동네 날씨·대회를 볼까요? 위치는 이 기기 안에서만 쓰고, <b>찾은 동네 이름만</b> 기억해요(대략의 위치는 이 창에서 30분만). <a href="/terms/location/">위치기반서비스 이용약관</a></span></p>
      <div className="loc-row">
        {loc.status === "off" && found
          ? <button type="button" className="loc-btn loc-btn--main" onClick={resumeLocation}>현재 위치로 돌아가기 · {findRegion(loc.found!)?.city}</button>
          : <button type="button" className="loc-btn loc-btn--main" onClick={() => void findMyRegion()} disabled={asking} aria-busy={asking || undefined}><IconPin size={16} />{asking ? "위치 찾는 중" : "내 위치로 찾기"}</button>}
      </div>
      {SAY[loc.status] && <p className="loc-say" role="status">{SAY[loc.status]}</p>}
    </div>
  );
}

function CompactChip({ loc, className }: { loc: LocState; className: string }) {
  const here = placeName(loc.key);
  if (loc.status === "on" && here) {
    return (
      <div className={`loc-chip ${className}`} data-state="on">
        <span className="loc-here"><IconPin size={15} />현재 위치</span>
        <button type="button" className="loc-off" onClick={() => stopLocating()}><span className="loc-t">현재 위치 쓰지 않기</span></button>
      </div>
    );
  }
  const asking = loc.status === "asking";
  // 처음(이유를 아직 안 봄)·막힘·꺼 둠은 동네 고르기 창으로: 이유·허락하는 법·돌아가기가 그 창에 있다.
  const viaSheet = loc.status === "idle" || loc.status === "denied" || loc.status === "off";
  return (
    <div className={`loc-chip ${className}`} data-state={loc.status}>
      <button type="button" className="loc-on" onClick={() => (viaSheet ? openOverlay("region") : void findMyRegion())} disabled={asking} aria-busy={asking || undefined}>
        <IconPin size={15} /><span className="loc-t">{asking ? "위치 찾는 중" : "현재 위치로 보기"}</span>
      </button>
      {SAY[loc.status] && <span className="loc-say" role="status">{SAY[loc.status]}</span>}
    </div>
  );
}

export function LocateChip({ className = "", variant = "compact" }: { className?: string; variant?: "compact" | "full" }) {
  const loc = useLocation();
  if (!WEB_LOCATE_ENABLED || loc.status === "unsupported") return null;
  return variant === "full" ? <FullChip loc={loc} className={className} /> : <CompactChip loc={loc} className={className} />;
}

/** 예전 "처음 물을 때 한 줄 안내". 이제 이유는 [내 위치로 찾기] 버튼 옆에 늘 보이므로 아무것도 그리지 않는다(첫 화면이 아직 부른다). */
export function LocateNotice() {
  return null;
}
