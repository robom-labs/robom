// 앱 틀: 왼쪽 메뉴(≥1280) · 아이콘 줄(768–1279) · 아래 탭(<768) + 윗줄 + 본문(대개편 0-B, OVERHAUL_PLAN ④-6 · 결정 1).
// ⑲ 62-2: 폰 윗줄 = [로고] … [동네 칩] [프로필 동그라미] 3덩어리(찾기 · 종 · ▦ 없음). 프로필 → "나"(/me/, 옛 "전체" 시트를 합침).
//   태블릿·PC 윗줄은 그대로(찾기 칸 ⌘K · 동네 알약 · 종 · 프리미엄).
// 쓰는 법: <AppShell active="races">…</AppShell>   회원 화면(미리 보기)은 preview 를 켠다. 약관·404 처럼 메뉴 칸이 없는 쪽은 active 없이.
// preview 화면은 MemberGate 가 감싼다: 손님은 미리 보기 그대로, 로그인한 회원은 내 자료·빈 상태(components/auth).
import type { ReactNode } from "react";
import { SITE_BUILD_SHA, SITE_VERSION } from "@/app/app-data";
import "@/components/auth/auth.css";
import "@/components/notice/terms-notice.css";
import { MemberGate } from "@/components/auth/MemberGate";
import { ShellAccount } from "@/components/auth/ShellAuth";
import { MemberHint } from "@/components/auth/SessionHint";
import { PREMIUM_STATUS_SHORT, PREMIUM_VISIBLE, SUPPORT_EMAIL } from "@/lib/site";
import { RobomLogo, RobomMascot } from "../brand/RobomLogo";
import { NavIcon, UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import { NAV_ALL, NAV_SIDE, isOn, type NavItem, type NavKey } from "./nav";
import { PHONE_RUN_AT, PHONE_RUN_HREF, PHONE_TABS, phoneTabLabel } from "./phone-tabs";
import { SideMe } from "./SideMe";
import { ProfileButton } from "./ProfileButton";
import { SubLinks } from "./SubLinks";
import { MenuIcon } from "./MenuIcon";
import { NotifyBell } from "./NotifyBell";
import { OverlayButton, ShortcutHint } from "./OverlayButton";
import { OfflineBand } from "@/components/states/States";
import { TermsNoticeBand } from "@/components/notice/TermsNoticeBand";
import { PreviewBanner } from "./PreviewBanner";
import { RegionPill } from "./RegionPill";
import { ShellOverlays } from "./ShellOverlays";
import { DockAnywhere } from "@/components/talk/DockAnywhere";
import AccountSync from "@/components/account/AccountSync";
import AppRecordsInbox from "@/components/records/AppRecordsInbox";

function NavLink({ item, active }: { item: NavItem; active?: NavKey }) {
  const on = isOn(item, active);
  // 묶음 안의 다른 쪽(훈련 › 러닝, 모임 › 톡방)에 있으면 큰 칸은 "true"(그 묶음 안), 작은 칸이 "page".
  const subHere = item.subs?.find((sub) => sub.on === active);
  const current = on ? (!subHere || subHere.href === item.href ? "page" : "true") : undefined;
  return (
    <>
      <A className="sh-it" href={item.href} aria-current={current}>
        <span className="sh-ic"><MenuIcon item={item} on={on} size={22} /></span><span className="sh-lb">{item.label}</span>
      </A>
      {on && item.subs && <SubLinks item={item} active={active} />}
    </>
  );
}

export function LegalFooter({ className = "sh-foot" }: { className?: string }) {
  return (
    <footer className={className}>
      <A href="/races/weekend/">이번 주말 대회</A>
      <A href="/tools/pace/">페이스 계산기</A>
      <A href="/guide/what-to-wear/">기온별 러닝 복장</A>
      <A href="/terms/">이용약관</A>
      <A href="/privacy/">개인정보 처리방침</A>
      <A href="/terms/location/">위치기반서비스 이용약관</A>
      {/* ㉒ §65-3 나: open 단계에는 바닥글에서도 /refund/ 를 뺀다. */}
      {PREMIUM_VISIBLE && <A href="/refund/">환불 안내</A>}
      <A href="/help/">고객센터</A>
      <A href="/account/delete/">계정 지우기</A>
      <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      <span className="sh-foot-meta" data-copy="legal" data-nosnippet data-build-sha={SITE_BUILD_SHA}>날씨 자료: 기상청 · © 2026 로봄 · 웹 v{SITE_VERSION} · build {SITE_BUILD_SHA.slice(0, 7)}</span>
    </footer>
  );
}

/** termsNotice: 첫 화면(/) · 오늘(/today/)만 켠다 — 약관이 바뀐다는 알림 한 줄(#271 TERMS_22_NOTICE · 없으면 안 그림). */
export function AppShell({ active, children, preview = false, bleed = false, mainClassName, termsNotice = false }: { active?: NavKey; children: ReactNode; preview?: boolean; bleed?: boolean; mainClassName?: string; termsNotice?: boolean }) {
  const tabs = PHONE_TABS.map((key) => NAV_ALL.find((entry) => entry.key === key)!);
  return (
    <div className="sh">
      <aside className="sh-side" aria-label="로봄 메뉴">
        <SideMe current={active === "me"} />
        <div className="sh-scroll">
          {NAV_SIDE.map((group, index) => (
            <nav key={index} className="sh-grp" aria-label={index === 0 ? "메뉴" : "도움"}>
              {group.map((entry) => <NavLink key={entry.key} item={entry} active={active} />)}
            </nav>
          ))}
        </div>
        <div className="sh-sfoot">
          <A className="sh-brand" href="/" aria-label="로봄 첫 화면">
            <RobomLogo className="wm-full" width={76} title={null} />
            <RobomMascot className="wm-rail" height={32} />
          </A>
          <nav className="sh-slinks" aria-label="앱">
            <OverlayButton overlay="phone" className="sh-phone" aria-label="로봄 앱 받기: QR 보기"><UtilIcon name="phone" size={16} /><span>앱 받기</span></OverlayButton>
          </nav>
          <ShellAccount />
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
        {/* 시안 2판은 로그인한 회원 화면이라 띠가 없다. 손님(예시 러너를 보는 중)에게만 미리 보기 띠. */}
        {preview && <MemberHint />}
        {preview && <PreviewBanner />}
        <OfflineBand />
        {termsNotice && <TermsNoticeBand />}
        <main id="main" className={`sh-page${bleed ? " sh-page--bleed" : ""}${mainClassName ? ` ${mainClassName}` : ""}`}>{preview && active ? <MemberGate page={active}>{children}</MemberGate> : children}</main>
        <LegalFooter />
      </div>

      {/* 휴대폰 아래 5칸(⑲ 62-2 · 시안 Top): 오늘 · 훈련 · 기록(가운데 코랄) · 대회 · 모임. "전체"는 머리줄 프로필 → "나"로 합쳤다. 손님도 다섯 칸 모두 열린다. */}
      <nav className="sh-tabs" aria-label="아래 메뉴">
        {tabs.flatMap((entry, index) => {
          const on = isOn(entry, active);
          const link = (
            <A key={entry.key} href={entry.href} aria-current={on ? "page" : undefined}>
              <span className="sh-tab-ic"><MenuIcon item={entry} on={on} size={24} /></span>
              <span className="sh-tab-lb">{phoneTabLabel(entry)}</span>
            </A>
          );
          // 가운데 ▶: 오늘 할 것 시작(휴대폰 타이머)
          return index === PHONE_RUN_AT ? [<A key="run" href={PHONE_RUN_HREF} className="sh-tab-run" aria-label="오늘 훈련 시작"><span className="sh-tab-ic"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg></span></A>, link] : [link];
        })}
      </nav>
      <ShellOverlays active={active} />
      {/* 모임 화면은 스스로 톡 창을 그려요. 다른 화면은 열어 둔 창이 있을 때만(PC · 태블릿 가로). */}
      {active !== "meet" && <DockAnywhere />}
      {/* 앱 → 웹 기록 받기: 앱 UA(RobomApp/)일 때만 묶음을 불러요. 보통 브라우저는 아무 일도 안 해요. */}
      <AppRecordsInbox />
      <AccountSync />
    </div>
  );
}
