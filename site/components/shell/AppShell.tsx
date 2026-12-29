// 읽는 쪽의 틀(378): 위 메뉴 + 본문 + 바닥글 + 휴대폰 하단 메뉴. 새 화면(/m/)과 같은 모양이고 고른 테마를 따라간다(lib/skin.ts · styles/tokens.css 맨 아래).
// 쓰는 법: <AppShell active="races">…</AppShell>   회원 화면(미리 보기)은 preview 를 켠다. 약관 · 404 처럼 메뉴 칸이 없는 쪽은 active 없이.
// preview 화면은 MemberGate 가 감싼다: 손님은 미리 보기 그대로, 로그인한 회원은 내 자료 · 빈 상태(components/auth).
import type { ReactNode } from "react";
import { SITE_BUILD_SHA } from "@/app/app-data";
import "@/components/auth/auth.css";
import "@/components/notice/terms-notice.css";
import { MemberGate } from "@/components/auth/MemberGate";
import { MemberHint } from "@/components/auth/SessionHint";
import { A } from "../ui/A";
import type { NavKey } from "./nav";
import { SiteTabs, SiteTop } from "./SiteBars";
import { OfflineBand } from "@/components/states/States";
import { TermsNoticeBand } from "@/components/notice/TermsNoticeBand";
import { PreviewBanner } from "./PreviewBanner";
import { ShellOverlays } from "./ShellOverlays";
import { DockAnywhere } from "@/components/talk/DockAnywhere";
import AccountSync from "@/components/account/AccountSync";
import AppRecordsInbox from "@/components/records/AppRecordsInbox";

/** 바닥글: 앞 셋은 많이 찾는 쪽, 뒤는 새 화면 바닥글과 같은 여섯. */
const FOOT = [["이번 주말 대회", "/races/weekend/"], ["페이스 계산기", "/tools/pace/"], ["기온별 러닝 복장", "/guide/what-to-wear/"], ["문의하기", "/support/"], ["이용약관", "/terms/"], ["개인정보 처리방침", "/privacy/"], ["위치기반서비스 약관", "/terms/location/"], ["사진 출처", "/places/photo-credits/"], ["오픈소스", "/licenses/"]] as const;

export function LegalFooter() {
  return (
    <footer className="sh-foot">
      <b className="sh-foot-b">로봄</b>
      {FOOT.map(([label, href]) => <A key={href} href={href} data-copy="legal">{label}</A>)}
      <span className="sh-foot-meta" data-copy="legal" data-nosnippet data-build-sha={SITE_BUILD_SHA}>날씨 자료: 기상청, © 2026 로봄</span>
    </footer>
  );
}

/** 옛 기능 화면의 자리. 읽는 쪽(대회 하나 · 장소 하나 · 도구 · 사전 …)은 여기 없다. */
const TOOL_PAGES: readonly NavKey[] = ["today", "train", "plan", "log", "me", "settings", "meet", "chat", "board"];

/** termsNotice: 첫 화면(/) · 오늘(/today/)만 켠다 — 약관이 바뀐다는 알림 한 줄(#271 TERMS_22_NOTICE · 없으면 안 그림). */
export function AppShell({ active, children, preview = false, bleed = false, mainClassName, termsNotice = false, tools }: { active?: NavKey; children: ReactNode; preview?: boolean; bleed?: boolean; mainClassName?: string; termsNotice?: boolean; /** 대회 목록 · 코스 지도 */ tools?: boolean }) {
  return (
    <div className="sh">
      <SiteTop active={active} tools={tools ?? Boolean(active && TOOL_PAGES.includes(active))} />
      <div className="sh-main">
        {/* 시안 2판은 로그인한 회원 화면이라 띠가 없다. 손님(예시 러너를 보는 중)에게만 미리 보기 띠. */}
        {preview && <MemberHint />}
        {preview && <PreviewBanner />}
        <OfflineBand />
        {termsNotice && <TermsNoticeBand />}
        <main id="main" className={`sh-page${bleed ? " sh-page--bleed" : ""}${mainClassName ? ` ${mainClassName}` : ""}`}>{preview && active ? <MemberGate page={active}>{children}</MemberGate> : children}</main>
        <LegalFooter />
      </div>

      <SiteTabs active={active} />
      <ShellOverlays active={active} />
      {/* 모임 화면은 스스로 톡 창을 그려요. 다른 화면은 열어 둔 창이 있을 때만(PC · 태블릿 가로). */}
      {active !== "meet" && <DockAnywhere />}
      {/* 앱 → 웹 기록 받기: 앱 UA(RobomApp/)일 때만 묶음을 불러요. 보통 브라우저는 아무 일도 안 해요. */}
      <AppRecordsInbox />
      <AccountSync />
    </div>
  );
}
