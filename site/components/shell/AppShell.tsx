// 앱 틀: 왼쪽 메뉴(≥1200) · 아이콘 줄(768–1199) · 아래 탭(<768) + 윗줄 + 본문.
// 쓰는 법: <AppShell active="races">…</AppShell>   회원 화면(미리 보기)은 preview 를 켠다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import type { ReactNode } from "react";
import { SITE_BUILD_SHA, SITE_VERSION } from "@/app/app-data";
import { INSTALL_QR_SRC, SUPPORT_EMAIL } from "@/lib/site";
import { Wordmark } from "../brand/Wordmark";
import { IconBell, IconMe, IconMore, IconPhone, IconPremium, IconSearch } from "../icons";
import { A } from "../ui/A";
import { NAV_ALL, NAV_MAIN, NAV_SUB, NAV_TABS, type NavItem, type NavKey } from "./nav";
import { NoticeButton, OverlayButton, ShortcutHint } from "./OverlayButton";
import { PreviewBanner } from "./PreviewBanner";
import { RegionPill } from "./RegionPill";
import { ShellOverlays } from "./ShellOverlays";

function NavLink({ item, active }: { item: NavItem; active: NavKey }) {
  return (
    <A className="sh-it" href={item.href} aria-current={item.key === active ? "page" : undefined}>
      <item.Icon size={20} /><span>{item.label}</span>
    </A>
  );
}

export function LegalFooter({ className = "sh-foot" }: { className?: string }) {
  return (
    <footer className={className}>
      <A href="/terms/">이용약관</A>
      <A href="/privacy/">개인정보 처리방침</A>
      <A href="/refund/">환불 안내</A>
      <A href="/help/">고객센터</A>
      <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      <span className="sh-foot-meta" data-nosnippet data-build-sha={SITE_BUILD_SHA}>© 2026 로봄 · 웹 v{SITE_VERSION} · build {SITE_BUILD_SHA.slice(0, 7)}</span>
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
          <Wordmark className="wm-full" width={118} title={null} />
          <Wordmark className="wm-rail" width={58} title={null} />
          <small>러닝 코치</small>
        </A>
        <nav className="sh-nav" aria-label="주 메뉴">
          {NAV_MAIN.map((item) => <NavLink key={item.key} item={item} active={active} />)}
        </nav>
        <div className="sh-sep" />
        <nav className="sh-nav" aria-label="내 정보와 도움말">
          {NAV_SUB.map((item) => <NavLink key={item.key} item={item} active={active} />)}
        </nav>
        <div className="sh-grow" />
        <OverlayButton overlay="phone" className="sh-phone" aria-label="휴대폰에서 달리기: QR 보기">
          <img src={INSTALL_QR_SRC} alt="" width={54} height={54} />
          <IconPhone size={20} />
          <span className="sh-phone-text"><b className="long">휴대폰에서 달리기</b><b className="short">휴대폰</b><small>타이머·목소리 코치는 앱에서</small></span>
        </OverlayButton>
        <A className="sh-who" href="/login/">
          <span className="sh-who-ava"><IconMe size={20} /></span>
          <span><b>로그인</b><small>새 앱과 함께 열려요</small></span>
        </A>
      </aside>

      <div className="sh-main">
        <header className="sh-top">
          <A className="sh-top-brand" href="/" aria-label="로봄 첫 화면"><Wordmark width={84} title={null} /></A>
          <OverlayButton overlay="search" className="sh-find" aria-label="대회·장소·훈련 찾기" aria-keyshortcuts="Meta+K Control+K">
            <IconSearch size={18} /><span>대회·장소·훈련 찾기</span><ShortcutHint />
          </OverlayButton>
          <div className="sh-top-r">
            <RegionPill />
            <NoticeButton className="ui-iconbtn sh-bell" message="알림은 새 로봄 앱에서 받을 수 있어요" aria-label="알림" title="알림"><IconBell size={19} /></NoticeButton>
            <A className="sh-pm" href="/premium/"><IconPremium size={16} />프리미엄 보기</A>
          </div>
        </header>
        {preview && <PreviewBanner />}
        <main id="main" className={`sh-page${bleed ? " sh-page--bleed" : ""}`}>{children}</main>
        <LegalFooter />
      </div>

      <nav className="sh-tabs" aria-label="아래 메뉴">
        {tabs.map((item) => (
          <A key={item.key} href={item.href} aria-current={item.key === active ? "page" : undefined}><item.Icon size={22} />{item.label}</A>
        ))}
        <OverlayButton overlay="more" aria-label={inMore ? "더보기 (지금 화면 포함)" : "더보기"} style={inMore ? { color: "var(--coral-ink)", fontWeight: 900 } : undefined}><IconMore size={22} />더보기</OverlayButton>
      </nav>
      <ShellOverlays active={active} />
    </div>
  );
}
