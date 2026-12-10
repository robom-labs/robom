"use client";
// 상태 화면 부품 모음(LAYOUT_MAP 0-9, 보드 PcStates): 못 불러옴 카드, 불러오는 중 상자, 인터넷 끊김 띠, 오류 쪽 상자.
// 그 카드 안에서만 알리고 화면 전체를 막지 않는다. 숫자 0, "-", "정보 없음"을 그대로 찍지 않는다.
// CSS(states.css)는 이 파일 하나만 불러온다(여러 곳에서 CSS만 불러오면 빌드가 빈 조각을 만들어 정적 결과에서 404가 난다).
import { useSyncExternalStore, type ReactNode } from "react";
import { RobomLogo } from "@/components/brand/RobomLogo";
import { IconInfo, IconWifiOff } from "@/components/icons";
import { A } from "@/components/ui";
import { SUPPORT_EMAIL } from "@/lib/site";
import "./states.css";

/** 못 불러왔을 때 그 자리에 두는 카드. action 에는 "다시 시도" 버튼 하나를 넘긴다. */
export function ErrorCard({ title = "못 불러왔어요", children, action, tone = "error", compact }: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "error" | "offline";
  compact?: boolean;
}) {
  return (
    <div className="st-card" data-tone={tone} data-compact={compact || undefined} role="status">
      <span className="st-ic" aria-hidden="true">{tone === "offline" ? <IconWifiOff size={compact ? 18 : 22} /> : <IconInfo size={compact ? 18 : 22} />}</span>
      <div className="st-text">
        <b>{title}</b>
        {children && <p>{children}</p>}
      </div>
      {action && <div className="st-act">{action}</div>}
    </div>
  );
}

/** 불러오는 동안 자리를 먼저 잡는 회색 상자. 높이를 고정해 화면이 튀지 않게 한다. */
export function LoadingBlock({ lines = 3, height, label = "불러오는 중" }: { lines?: number; height?: number; label?: string }) {
  return (
    <div className="st-skel" role="status" aria-busy="true" style={height ? { minHeight: height } : undefined}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => <i key={index} aria-hidden="true" />)}
    </div>
  );
}

// ── 인터넷 끊김 띠: 위 막대 바로 아래 한 줄. 서버 렌더와 첫 렌더는 "연결됨"으로 그린다(하이드레이션이 어긋나지 않게). ──
function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => { window.removeEventListener("online", onChange); window.removeEventListener("offline", onChange); };
}

/** 이 화면을 받은 때. 브라우저에서 이 파일을 처음 읽을 때 한 번 정한다(서버에서는 쓰지 않는다). */
const LOADED_AT = typeof window === "undefined" ? null : new Date();

/** "오후 2:08" 처럼 적는다. */
export function clockText(date: Date) {
  const hour = date.getHours();
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function OfflineBand() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div className="st-offline" role="status">
      <IconWifiOff size={18} />
      <p><b>인터넷이 끊겼어요</b>{LOADED_AT && <span>{clockText(LOADED_AT)}에 받은 내용</span>}</p>
      <button type="button" className="st-offline-btn" onClick={() => window.location.reload()}>다시 연결</button>
    </div>
  );
}

/** 화면을 그리다 멈췄을 때 쪽 전체에 두는 상자(app/error.tsx). */
export function ErrorScreen({ onRetry, framed }: { onRetry: () => void; /** 앱 틀(AppShell) 안: 로고·<main> 없이 상자만 */ framed?: boolean }) {
  const box = (
      <section className="st-box" aria-labelledby="st-title">
        {!framed && <A href="/" aria-label="로봄 첫 화면"><RobomLogo width={104} title={null} /></A>}
        <span className="st-ic" aria-hidden="true"><IconInfo size={26} /></span>
        <h1 id="st-title">화면을 못 그렸어요</h1>
        <p>잠깐 문제 발생 · 다시 시도</p>
        <div className="st-go">
          <button type="button" className="ui-btn ui-btn--primary" onClick={onRetry}>다시 시도</button>
          <A className="ui-btn ui-btn--secondary" href="/today/">오늘로 가기</A>
          <A className="ui-btn ui-btn--secondary" href="/races/">대회</A>
        </div>
        <p className="st-mail">계속 안 되면 <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("화면 오류")}`}>{SUPPORT_EMAIL}</a></p>
      </section>
  );
  return framed ? <div className="st-page st-page--framed">{box}</div> : <main id="main" className="st-page">{box}</main>;
}
