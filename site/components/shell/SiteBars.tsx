// 읽는 쪽의 위 메뉴와 하단 메뉴(378). 새 화면(/m/)과 이름 · 차례 · 모양이 같다: PC 와 태블릿은 위 여섯 칸, 휴대폰은 아래 다섯 칸.
// 주소는 옛 첫 화면 주소를 그대로 적는다: 사람이 누르면 lib/new-ui 의 연결 스크립트가 새 화면으로 바로 보내고, 검색 로봇은 전과 같은 길을 읽는다.
import { RobomMascot } from "../brand/RobomLogo";
import { UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import type { NavKey } from "./nav";
import { NotifyBell } from "./NotifyBell";
import { OverlayButton } from "./OverlayButton";
import { ProfileButton } from "./ProfileButton";
import { RegionPill } from "./RegionPill";

type Bar = { key: string; label: string; href: string; on: readonly NavKey[] };
/** 위 메뉴(ui-pc/js/pc257_frame.js 의 MENU 와 같은 차례). */
export const TOP_MENU: readonly Bar[] = [
  { key: "today", label: "오늘", href: "/today/", on: ["today"] },
  { key: "train", label: "훈련", href: "/train/", on: ["train", "plan"] },
  { key: "gym", label: "헬스", href: "/m/#gym", on: [] },
  { key: "race", label: "대회 코스", href: "/races/", on: ["races", "places"] },
  { key: "meet", label: "모임", href: "/meet/", on: ["meet", "chat", "board"] },
  { key: "rec", label: "기록", href: "/me/", on: ["log", "me"] },
];
/** 하단 메뉴(ui/js/ui.js 의 bar 와 같은 차례). 가운데는 오늘의 훈련 시작. */
const PHONE_MENU: readonly (Bar & { d: string })[] = [
  { ...TOP_MENU[0], d: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" },
  { ...TOP_MENU[1], d: "M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7" },
  { ...TOP_MENU[3], d: "M6 21V4h11l-2 4 2 4H6" },
  { ...TOP_MENU[4], d: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c1.9.9 3 2.9 3 5.5" },
];
const here = (bar: Bar, active?: NavKey) => (active && bar.on.includes(active) ? "page" as const : undefined);

/** tools: 옛 기능 화면(새 화면을 끄는 비상 때만 사람이 봄)에만 동네와 알림 단추를 둔다. 읽는 쪽에는 없다. */
export function SiteTop({ active, bare = false, tools = false }: { active?: NavKey; bare?: boolean; tools?: boolean }) {
  return (
    <header className="sh-top">
      <A className="sh-logo" href="/" aria-label="로봄, 첫 화면"><RobomMascot height={38} />로봄</A>
      <nav className="sh-nav" aria-label="메뉴">
        {TOP_MENU.map((bar) => <A key={bar.key} href={bar.href} aria-current={here(bar, active)}>{bar.label}</A>)}
      </nav>
      <div className="sh-top-r">
        {tools && <RegionPill />}
        {!bare && <OverlayButton overlay="search" className="sh-ib" aria-label="검색" aria-keyshortcuts="Meta+K Control+K"><UtilIcon name="search" size={22} /></OverlayButton>}
        {tools && <NotifyBell />}
        {!bare && <ProfileButton current={active === "me" || active === "settings"} />}
      </div>
    </header>
  );
}

export function SiteTabs({ active }: { active?: NavKey }) {
  const tabs = PHONE_MENU.map((bar) => (
    <A key={bar.key} href={bar.href} aria-current={here(bar, active)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={bar.d} /></svg>
      <span className="sh-tab-lb">{bar.label}</span>
    </A>
  ));
  return (
    <nav className="sh-tabs" aria-label="메뉴">
      {tabs.slice(0, 2)}
      <A href="/plan/?run=today" className="sh-tab-run" aria-label="오늘의 훈련 시작">
        {/* 트랙 모양 시작 단추. 색은 테마 넷이 같다(tokens.css 의 --run-*). */}
        <svg width="92" height="54" viewBox="0 0 92 54" aria-hidden="true"><rect x="1" y="1" width="90" height="52" rx="26" fill="var(--run-1)" /><g fill="none" stroke="var(--run-on)" strokeWidth="1.7"><rect x="5.5" y="5.5" width="81" height="43" rx="21.5" /><rect x="10" y="10" width="72" height="34" rx="17" /></g><rect x="14.5" y="14.5" width="63" height="25" rx="12.5" fill="var(--run-2)" /><path d="M34 40v12" stroke="var(--run-on)" strokeWidth="2.6" /><path d="M40.5 18.9v16.2a1.5 1.5 0 0 0 2.26 1.3l13.9-8.1a1.5 1.5 0 0 0 0-2.6l-13.9-8.1a1.5 1.5 0 0 0-2.26 1.3z" fill="var(--run-on)" /></svg>
      </A>
      {tabs.slice(2)}
    </nav>
  );
}
