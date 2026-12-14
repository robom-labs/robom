// 앱 틀(v2 틀 1차 · 판 Frames · ⑱-15): 왼쪽 메뉴 5묶음 13줄(≥1440, 늘 펼침) · 아이콘 줄 8칸 + 옆으로 펼침(768–1439, 태블릿 세로·가로) · 아래 5칸 A안(<768) + 윗줄 + 본문.
// ⑲ 62-2: 폰 윗줄 = [로고] … [동네 칩] [프로필 동그라미] 3덩어리(찾기 · 종 · ▦ 없음). 프로필 → "나"(/me/, 옛 "전체" 시트 · 틀 1차 ▦ 를 합침).
//   태블릿·PC 윗줄은 그대로(찾기 칸 ⌘K · 동네 알약 · 종 · 프리미엄). PC "나" = 왼쪽 맨 아래 이름(MeMenu) 하나.
// 쓰는 법: <AppShell active="races">…</AppShell>   회원 화면(미리 보기)은 preview 를 켠다. 약관·404 처럼 메뉴 칸이 없는 쪽은 active 없이.
// preview 화면은 MemberGate 가 감싼다: 손님은 미리 보기 그대로, 로그인한 회원은 내 자료·빈 상태(components/auth).
// 앱 안(UA "RobomApp/" → html[data-robom-app], app/layout 머리 스크립트)에서는 아래 5칸 · 왼쪽 메뉴를 숨긴다 — 앱이 제 탭을 그리고, 나머지는 윗줄 프로필 → "나".
import type { ReactNode } from "react";
import { SITE_BUILD_SHA } from "@/app/app-data";
import "@/components/auth/auth.css";
import "@/components/notice/terms-notice.css";
import { MemberGate } from "@/components/auth/MemberGate";
import { MemberHint } from "@/components/auth/SessionHint";
import { PREMIUM_STATUS_SHORT, PREMIUM_VISIBLE } from "@/lib/site";
import { RobomLogo, RobomMascot } from "../brand/RobomLogo";
import { NavIcon, UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import { NAV_GROUPS, NAV_TAB_ITEMS, isOn, type NavItem, type NavKey } from "./nav";
import { ProfileButton } from "./ProfileButton";
import { MenuIcon } from "./MenuIcon";
import { MeMenu } from "./MeMenu";
import { NotifyBell } from "./NotifyBell";
import { OverlayButton, ShortcutHint } from "./OverlayButton";
import { OfflineBand } from "@/components/states/States";
import { TermsNoticeBand } from "@/components/notice/TermsNoticeBand";
import { PreviewBanner } from "./PreviewBanner";
import { RailFly } from "./RailFly";
import { RegionPill } from "./RegionPill";
import { ShellOverlays } from "./ShellOverlays";
import { SideFold } from "./SideFold";
import AppRecordsInbox from "@/components/records/AppRecordsInbox";

function NavLink({ item, active }: { item: NavItem; active?: NavKey }) {
  return (
    <A className="sh-it" href={item.href} aria-current={item.key === active ? "page" : undefined}>
      <span className="sh-ic"><MenuIcon item={item} on={item.key === active} size={22} /></span><span className="sh-lb">{item.label}</span>
      {item.short && <span className="sh-lb-s">{item.short}</span>}
    </A>
  );
}

/** 바닥글(v2 틀 1차): 법 3개 + 환불 안내(결제 단계에만 · PREMIUM_VISIBLE) + 검색으로 많이 찾는 쪽 3개 + 출처 한 줄. 빌드 번호는 화면에 쓰지 않고 표시(data-build-sha)로만.
 *  고객센터·계정 지우기는 "나" 메뉴·설정에서. */
export function LegalFooter({ className = "sh-foot" }: { className?: string }) {
  return (
    <footer className={className}>
      <A href="/terms/">이용약관</A>
      <A href="/privacy/"><b>개인정보 처리방침</b></A>
      <A href="/terms/location/">위치기반서비스 이용약관</A>
      {/* ㉒ §65-3 나: open 단계에는 바닥글에서도 /refund/ 를 뺀다. */}
      {PREMIUM_VISIBLE && <A href="/refund/">환불 안내</A>}
      <A href="/races/weekend/">이번 주말 대회</A>
      <A href="/tools/pace/">페이스 계산기</A>
      <A href="/guide/what-to-wear/">기온별 러닝 복장</A>
      <span className="sh-foot-meta" data-copy="legal" data-nosnippet data-build-sha={SITE_BUILD_SHA}>날씨: 기상청 · © 2026 로봄</span>
    </footer>
  );
}

/** termsNotice: 첫 화면(/) · 오늘(/today/)만 켠다 — 약관이 바뀐다는 알림 한 줄(#271 TERMS_22_NOTICE · 없으면 안 그림). */
export function AppShell({ active, children, preview = false, bleed = false, mainClassName, termsNotice = false }: { active?: NavKey; children: ReactNode; preview?: boolean; bleed?: boolean; mainClassName?: string; termsNotice?: boolean }) {
  return (
    <div className="sh">
      <aside className="sh-side" aria-label="로봄 메뉴">
        <A className="sh-brand" href="/" aria-label="로봄 첫 화면">
          <RobomLogo className="wm-full" width={98} title={null} />
          <RobomMascot className="wm-rail" height={40} />
        </A>
        <div className="sh-scroll" id="sh-scroll">
          {NAV_GROUPS.map((group) => (
            <nav key={group.key} className="sh-grp" aria-label={group.label} data-grp={group.key}>
              <div className="sh-cap" aria-hidden="true">{group.label}</div>
              {group.rail ? (
                <>
                  <div className="sh-full">{group.items.map((entry) => <NavLink key={entry.key} item={entry} active={active} />)}</div>
                  <RailFly group={group} active={active} on={isOn(group.rail, active)} />
                </>
              ) : group.items.map((entry) => <NavLink key={entry.key} item={entry} active={active} />)}
            </nav>
          ))}
          <SideFold />
        </div>
        <div className="sh-sfoot">
          <MeMenu active={active} />
        </div>
      </aside>

      <div className="sh-main">
        <header className="sh-top">
          <A className="sh-top-brand" href="/" aria-label="로봄 첫 화면"><RobomLogo width={66} mascot={26} title={null} /></A>
          <OverlayButton overlay="search" className="sh-find" aria-label="대회·장소·훈련 찾기" aria-keyshortcuts="Meta+K Control+K">
            <UtilIcon name="search" size={18} /><span>대회·장소·훈련 찾기</span><ShortcutHint />
          </OverlayButton>
          <div className="sh-top-r">
            <RegionPill />
            <NotifyBell />
            <ProfileButton current={active === "me"} />
            {/* ㉒ §65-3: open 단계에는 머리줄 프리미엄 버튼을 그리지 않는다(PREMIUM_VISIBLE 이 참일 때만). */}
            {PREMIUM_VISIBLE && <A className="sh-pm" href="/premium/" aria-label={`프리미엄 · ${PREMIUM_STATUS_SHORT}`} aria-current={active === "premium" ? "page" : undefined}><NavIcon name="premium" on size={17} />프리미엄<span>{PREMIUM_STATUS_SHORT}</span></A>}
          </div>
        </header>
        {preview && <MemberHint />}
        {preview && <PreviewBanner />}
        <OfflineBand />
        {termsNotice && <TermsNoticeBand />}
        <main id="main" className={`sh-page${bleed ? " sh-page--bleed" : ""}${mainClassName ? ` ${mainClassName}` : ""}`}>{preview && active ? <MemberGate page={active}>{children}</MemberGate> : children}</main>
        <LegalFooter />
      </div>

      {/* 폰 아래 5칸(틀 1차 A안 · ⑲ 62-2 시안 Top): 오늘 · 훈련 · ＋기록(가운데 코랄 동그라미) · 대회 · 모임. "전체"는 머리줄 프로필 → "나". 앱 안에서는 숨김(앱이 제 탭을 그린다). */}
      <nav className="sh-tabs" aria-label="아래 메뉴">
        {NAV_TAB_ITEMS.map((entry) => {
          const on = isOn(entry, active);
          return (
            <A key={entry.key} href={entry.href} aria-current={on ? "page" : undefined} className={entry.center ? "sh-tab-rec" : undefined}>
              <span className="sh-tab-ic">{entry.center ? <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5.5v13M5.5 12h13" /></svg> : <MenuIcon item={entry} on={on} size={28} />}</span>
              <span className="sh-tab-lb">{entry.label}</span>
            </A>
          );
        })}
      </nav>
      <ShellOverlays active={active} />
      {/* 앱 → 웹 기록 받기: 앱 UA(RobomApp/)일 때만 묶음을 불러요. 보통 브라우저는 아무 일도 안 해요. */}
      <AppRecordsInbox />
    </div>
  );
}
