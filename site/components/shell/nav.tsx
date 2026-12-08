// 메뉴 한곳 정의. 왼쪽 메뉴·아이콘 줄·아래 탭·더보기가 모두 이 목록을 쓴다(묶음·순서·아이콘은 24판 보드 PcSide·TabBar 와 같다).
import type { NavIconName } from "../nav-icons";

export type NavKey = "today" | "log" | "train" | "plan" | "races" | "places" | "meet" | "chat" | "tools" | "me" | "premium" | "help" | "settings";
export type NavItem = { key: NavKey; label: string; href: string; icon: NavIconName };
export type NavGroup = { label: string; items: readonly NavItem[] };

const item = (key: NavKey, label: string, href: string): NavItem => ({ key, label, href, icon: key });

/** 왼쪽 메뉴 묶음(REVISION §56): 달리기(폰 아래 탭과 같은 순서) / 둘러보기(+ 톡방 §55 · 러닝 도구) / 나.
 *  프리미엄은 윗줄 버튼 하나, 고객센터·앱 받기는 메뉴 아래 작은 줄 — Strava·NRC·가민·런데이처럼. */
export const NAV_GROUPS: readonly NavGroup[] = [
  { label: "달리기", items: [item("today", "오늘", "/today/"), item("plan", "플랜", "/plan/"), item("train", "훈련", "/train/"), item("log", "기록", "/log/")] },
  { label: "둘러보기", items: [item("races", "대회", "/races/"), item("places", "러닝 코스", "/places/"), item("meet", "모임", "/meet/"), item("chat", "톡방", "/meet/chat/"), item("tools", "러닝 도구", "/tools/")] },
  { label: "나", items: [item("me", "내 정보", "/me/"), item("settings", "설정", "/settings/")] },
];

/** 메뉴 칸은 아니지만 켜짐·찾기에 쓰는 곳: 프리미엄(윗줄 버튼) · 고객센터(메뉴 아래 작은 줄). */
export const NAV_EXTRA: readonly NavItem[] = [item("premium", "프리미엄", "/premium/"), item("help", "고객센터", "/help/")];

export const NAV_ALL: readonly NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...NAV_EXTRA];
/** 예전 이름(앞 두 묶음 / 나). */
export const NAV_MAIN: readonly NavItem[] = NAV_GROUPS.slice(0, 2).flatMap((group) => group.items);
export const NAV_SUB: readonly NavItem[] = NAV_GROUPS[2].items;

/** 휴대폰 아래 탭 5개(§52: 오늘·플랜·[훈련 = 가운데 솟은 버튼]·기록·대회). 나머지는 윗줄 ☰ 아래 시트(둘러보기·나 + 작은 줄)에 둔다. */
export const NAV_TABS: readonly NavKey[] = ["today", "plan", "train", "log", "races"];
