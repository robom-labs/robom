"use client";
// 현재 위치 칸(REVISION §47·§48 → 대개편 0-B "위치는 한 번만" → v2 ⑯ "화면 안 위치 줄 삭제").
// - full: 설정 › 동네 칸. [내 위치로 찾기]를 눌러야 브라우저가 묻는다. (동네 고르기 창은 2판 RegionSheet 가 따로 그린다.)
// - compact: 아무것도 그리지 않는다(v2 ⑯). 위치 상태는 윗줄 동네 알약 하나 — 화면마다 있던 "현재 위치로 보기" 줄을 없앴다.
//   예전에 부르던 화면(첫 화면 점수 카드·대회 머리줄)이 아직 import 하므로 이름은 남긴다. 새 화면은 쓰지 말 것.
// 위치는 이 브라우저 안에서만 쓴다(lib/region-store): 찾은 시·군·구 이름, 그리고 이 창에서만 30분 동안 약 100m 로 줄인 점.
// "다시 찾기"·"다시 해 보기"만 기억을 건너뛰고 새로 묻는다(fresh). 처음 [내 위치로 찾기]는 이 창에서 찾아 둔 게 있으면 묻지 않는다.
import { useState } from "react";
import { findRegion } from "@/data/regions";
import { findMyRegion, resumeLocation, stopLocating, useLocation, type LocState } from "@/lib/region-store";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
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
      <p className="loc-line"><IconPin size={16} /><span>내 위치로 가까운 동네 날씨·대회를 볼까요? 위치는 이 기기 안에서만, <b>찾은 위치는 이 탭에서 30분만</b> 써요 · 내 동네는 [맞아요]·직접 고를 때만 저장 <a href="/terms/location/">위치기반서비스 이용약관</a></span></p>
      <div className="loc-row">
        {loc.status === "off" && found
          ? <button type="button" className="loc-btn loc-btn--main" onClick={resumeLocation}>현재 위치로 돌아가기 · {findRegion(loc.found!)?.city}</button>
          : <button type="button" className="loc-btn loc-btn--main" onClick={() => void findMyRegion()} disabled={asking} aria-busy={asking || undefined}><IconPin size={16} />{asking ? "위치 찾는 중" : "내 위치로 찾기"}</button>}
      </div>
      {SAY[loc.status] && <p className="loc-say" role="status">{SAY[loc.status]}</p>}
    </div>
  );
}

export function LocateChip({ className = "", variant = "compact" }: { className?: string; variant?: "compact" | "full" }) {
  const loc = useLocation();
  if (!WEB_LOCATE_ENABLED || loc.status === "unsupported") return null;
  return variant === "full" ? <FullChip loc={loc} className={className} /> : null;
}

/** 예전 "처음 물을 때 한 줄 안내". 이제 이유는 [내 위치로 찾기] 버튼 옆에 늘 보이므로 아무것도 그리지 않는다(첫 화면이 아직 부른다). */
export function LocateNotice() {
  return null;
}
