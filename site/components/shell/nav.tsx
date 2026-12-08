// 메뉴 한곳 정의. 왼쪽 메뉴·아이콘 줄·아래 탭·더보기가 모두 이 목록을 쓴다(묶음·순서·아이콘은 24판 보드 PcSide·TabBar 와 같다).
import type { NavIconName } from "../nav-icons";

export type NavKey = "today" | "log" | "train" | "plan" | "races" | "places" | "meet" | "me" | "premium" | "help" | "settings";
export type NavItem = { key: NavKey; label: string; href: string; icon: NavIconName };
export type NavGroup = { label: string; items: readonly NavItem[] };

const item = (key: NavKey, label: string, href: string): NavItem => ({ key, label, href, icon: key });

/** 왼쪽 메뉴 묶음: 달리기 / 대회·사람 / 나. */
export const NAV_GROUPS: readonly NavGroup[] = [
  { label: "달리기", items: [item("today", "오늘", "/today/"), item("log", "기록", "/log/"), item("train", "훈련", "/train/"), item("plan", "플랜", "/plan/")] },
  { label: "대회·사람", items: [item("races", "대회", "/races/"), item("places", "러닝 코스", "/places/"), item("meet", "모임", "/meet/")] },
  { label: "나", items: [item("me", "내 정보", "/me/"), item("premium", "프리미엄", "/premium/"), item("help", "고객센터", "/help/"), item("settings", "설정", "/settings/")] },
];

export const NAV_ALL: readonly NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
/** 예전 이름(앞 두 묶음 / 나). */
export const NAV_MAIN: readonly NavItem[] = NAV_GROUPS.slice(0, 2).flatMap((group) => group.items);
export const NAV_SUB: readonly NavItem[] = NAV_GROUPS[2].items;

/** 휴대폰 아래 탭 5개(앱과 같은 순서: 오늘·대회·[훈련 = 가운데 솟은 버튼]·플랜·모임). 나머지는 윗줄 메뉴 버튼의 시트에 둔다. */
export const NAV_TABS: readonly NavKey[] = ["today", "races", "train", "plan", "meet"];
