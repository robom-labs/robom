// 앱 틀: 왼쪽 메뉴(≥1280) · 아이콘 줄(768–1279) · 아래 탭(<768) + 윗줄 + 본문. 24판 보드 PcSide·PcTop·TabBar 를 따른다.
// 쓰는 법: <AppShell active="races">…</AppShell>   회원 화면(미리 보기)은 preview 를 켠다.
// preview 화면은 MemberGate 가 감싼다: 손님은 미리 보기 그대로, 로그인한 회원은 내 자료·빈 상태(components/auth).
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import type { ReactNode } from "react";
import { SITE_BUILD_SHA, SITE_VERSION } from "@/app/app-data";
import "@/components/auth/auth.css";
import { MemberGate } from "@/components/auth/MemberGate";
import { MemberHint } from "@/components/auth/SessionHint";
import { ShellAccount } from "@/components/auth/ShellAuth";
import { INSTALL_QR_SRC, PREMIUM_STATUS_SHORT, SUPPORT_EMAIL } from "@/lib/site";
import { RobomLogo, RobomMascot } from "../brand/RobomLogo";
import { IconChevronRight, IconMenu } from "../icons";
import { NavIcon, UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import { NAV_ALL, NAV_GROUPS, NAV_TABS, type NavItem, type NavKey } from "./nav";
import { NotifyBell } from "./NotifyBell";
import { OverlayButton, ShortcutHint } from "./OverlayButton";
import { PreviewBanner } from "./PreviewBanner";
import { LocateNotice } from "../region/LocateChip";
import { RegionPill } from "./RegionPill";
import { ShellOverlays } from "./ShellOverlays";

function NavLink({ item, active }: { item: NavItem; active: NavKey }) {
  const on = item.key === active;
  return (
    <A className="sh-it" href={item.href} aria-current={on ? "page" : undefined}>
      <span className="sh-ic"><NavIcon name={item.icon} on={on} size={22} /></span><span className="sh-lb">{item.label}</span>
    </A>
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
      <A href="/refund/">환불 안내</A>
      <A href="/help/">고객센터</A>
      <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      <span className="sh-foot-meta" data-nosnippet data-build-sha={SITE_BUILD_SHA}>날씨 자료: 기상청 · © 2026 로봄 · 웹 v{SITE_VERSION} · build {SITE_BUILD_SHA.slice(0, 7)}</span>
    </footer>
  );
}

export function AppShell({ active, children, preview = false, bleed = false }: { active: NavKey; children: ReactNode; preview?: boolean; bleed?: boolean }) {
  const tabs = NAV_TABS.map((key) => NAV_ALL.find((item) => item.key === key)!);
  const inMore = !NAV_TABS.includes(active);
  return (
    <div className="sh">
      <aside className="sh-side" aria-label="로봄 메뉴">
        <A className="sh-brand" href="/" aria-label="로봄 첫 화면">
          <RobomLogo className="wm-full" width={98} title={null} />
          <RobomMascot className="wm-rail" height={40} />
          <small>러닝 코치</small>
        </A>
        <div className="sh-scroll">
          {NAV_GROUPS.map((group) => (
            <nav key={group.label} className="sh-grp" aria-label={group.label}>
              <div className="sh-cap" aria-hidden="true">{group.label}</div>
              {group.items.map((item) => <NavLink key={item.key} item={item} active={active} />)}
            </nav>
          ))}
        </div>
        <div className="sh-sfoot">
          <OverlayButton overlay="phone" className="sh-phone" aria-label="휴대폰에서 달리기: QR 보기">
            <span className="sh-qr"><img src={INSTALL_QR_SRC} alt="" width={46} height={46} /></span>
            <span className="sh-phone-ic"><UtilIcon name="phone" size={22} /></span>
            <span className="sh-phone-text"><b className="long">휴대폰에서 달리기</b><b className="short">휴대폰</b><small>타이머·목소리 코치</small><em>QR로 앱 열기<IconChevronRight size={13} strokeWidth={2.4} /></em></span>
          </OverlayButton>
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
            <A className="sh-pm" href="/premium/" aria-label={`프리미엄 · ${PREMIUM_STATUS_SHORT}`}><NavIcon name="premium" on size={17} />프리미엄<span>{PREMIUM_STATUS_SHORT}</span></A>
            <OverlayButton overlay="more" className="sh-menu" aria-label={inMore ? "메뉴 열기 (지금 화면 포함)" : "메뉴 열기"} data-on={inMore || undefined}><IconMenu size={24} strokeWidth={2.2} /></OverlayButton>
          </div>
        </header>
        {preview && <MemberHint />}
        {preview && <PreviewBanner />}
        <main id="main" className={`sh-page${bleed ? " sh-page--bleed" : ""}`}>{preview ? <MemberGate page={active}>{children}</MemberGate> : children}</main>
        <LegalFooter />
      </div>

      <nav className="sh-tabs" aria-label="아래 메뉴">
        {tabs.map((item) => {
          const on = item.key === active;
          return <A key={item.key} href={item.href} aria-current={on ? "page" : undefined} data-center={item.key === "train" || undefined}><span className="sh-tab-ic"><NavIcon name={item.icon} on={on || item.key === "train"} size={28} strokeWidth={2} /></span><span className="sh-tab-lb">{item.label}</span></A>;
        })}
      </nav>
      <ShellOverlays active={active} />
      <LocateNotice />
    </div>
  );
}
