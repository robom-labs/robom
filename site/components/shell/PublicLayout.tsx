// 첫 화면·로그인·안내 문서용 틀: 왼쪽 메뉴 대신 윗줄 메뉴(워드마크 · 기능 · 대회 · 러닝 코스 · 프리미엄 · 고객센터 · 로그인 · 앱 받기).
// bare(첫 화면, REVISION §47): 윗줄은 로고만.
import type { ReactNode } from "react";
import { SITE_BUILD_SHA, SITE_VERSION } from "@/app/app-data";
import { PublicAccountLink } from "@/components/auth/ShellAuth";
import { PREMIUM_VISIBLE, SUPPORT_EMAIL } from "@/lib/site";
import { RobomLogo } from "../brand/RobomLogo";
import { IconMore } from "../icons";
import { A } from "../ui/A";
import { AppLink, OverlayButton } from "./OverlayButton";
import { ShellOverlays } from "./ShellOverlays";

export type PublicNavKey = "features" | "races" | "places" | "premium" | "help" | "login";

const ALL_LINKS: { key: PublicNavKey; label: string; href: string }[] = [
  { key: "features", label: "기능", href: "/#features" },
  { key: "races", label: "대회", href: "/races/" },
  { key: "places", label: "러닝 코스", href: "/places/" },
  { key: "premium", label: "프리미엄", href: "/premium/" },
  { key: "help", label: "고객센터", href: "/help/" },
];
// ㉒ §65-3: paid 가 아니면 프리미엄 칸 없음(형을 적은 배열을 거른다 · 형이 string 으로 넓어지지 않게).
const LINKS = ALL_LINKS.filter((link) => PREMIUM_VISIBLE || link.key !== "premium");

export function PublicNav({ current, bare = false }: { current?: PublicNavKey; bare?: boolean }) {
  return (
    <header className="pub-nav" data-bare={bare || undefined}>
      <div className="pub-nav-in">
        <A className="pub-brand" href="/" aria-label="로봄 첫 화면"><RobomLogo width={bare ? 116 : 100} title={null} /><small>러닝 코치</small></A>
        {/* 첫 화면(§47)은 로고만: 시작하기·앱 받기가 화면 안에 있고, 둘러볼 길은 아래 안내 띠와 바닥글에 진짜 링크로 둔다. */}
        {!bare && <>
        <nav className="pub-links" aria-label="주요 메뉴">
          {LINKS.map((link) => <A key={link.key} href={link.href} aria-current={link.key === current ? "page" : undefined}>{link.label}</A>)}
        </nav>
        <div className="pub-nav-r">
          <PublicAccountLink current={current === "login"} />
          <AppLink className="ui-btn ui-btn--dark ui-btn--sm pub-get">앱 받기</AppLink>
          <OverlayButton overlay="menu" className="ui-iconbtn pub-menu" aria-label="메뉴 열기" title="메뉴"><IconMore size={20} /></OverlayButton>
        </div>
        </>}
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="pub-foot">
      <div className="pub-foot-in">
        <div className="pub-foot-brand">
          <RobomLogo width={104} title="로봄" />
          <p>로봄 · 러닝 코치</p>
        </div>
        <nav className="pub-foot-links" aria-label="안내">
          <A href="/races/">전국 대회 달력</A>
          <A href="/places/">러닝 코스</A>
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
        </nav>
        <p className="pub-foot-meta" data-copy="legal" data-nosnippet data-build-sha={SITE_BUILD_SHA}>날씨 자료: 기상청 · © 2026 로봄 · 웹 v{SITE_VERSION} · build {SITE_BUILD_SHA.slice(0, 7)}</p>
      </div>
    </footer>
  );
}

export function PublicLayout({ children, current, mainClassName, bare = false }: { children: ReactNode; current?: PublicNavKey; mainClassName?: string; bare?: boolean }) {
  return (
    <div className="pub">
      <PublicNav current={current} bare={bare} />
      <main id="main" className={mainClassName}>{children}</main>
      <PublicFooter />
      <ShellOverlays variant="public" />
    </div>
  );
}
