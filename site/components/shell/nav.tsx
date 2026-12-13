// 메뉴 한곳 정의(v2 틀 1차, MASTER_PLAN_V2 3-1 · 판 Frames). 왼쪽 메뉴·아이콘 줄·아래 탭·전체 시트가 모두 이 목록을 쓴다.
// PC 왼쪽 = 5묶음 13줄을 늘 펼침: 달리기(오늘·기록) / 훈련(내 플랜·러닝·근력·식단) / 둘러보기(대회·러닝 코스) /
//   모임(피드·톡방·정모) / 도움(러닝 도구·러닝 사전). "나"(내 정보·설정·고객센터·(결제 단계에만 프리미엄)·앱 받기·로그아웃)는 맨 아래 내 이름을 누르면.
// 아이패드(768–1279) = 아이콘 + 이름 8줄(오늘·기록·훈련·대회·코스·모임·도구·사전), 훈련·모임은 누르면 옆으로 펼침.
// 폰(<768) = 아래 5칸 A안: 오늘 · 훈련 · ＋기록(가운데 큰 동그라미) · 대회·코스 · 모임. "전체"는 윗줄 ▦.
import { PREMIUM_VISIBLE } from "@/lib/site";
import type { NavIconName } from "../nav-icons";

export type NavKey = "today" | "log" | "train" | "gym" | "diet" | "plan" | "races" | "places" | "feed" | "meet" | "chat" | "tools" | "dict" | "me" | "premium" | "help" | "settings";
export type NavIcon = NavIconName | "dict" | "gym" | "diet" | "feed";
export type NavItem = { key: NavKey; label: string; href: string; icon: NavIcon; also?: readonly NavKey[]; short?: string; hidden?: boolean };
/** 묶음. rail = 아이패드 아이콘 줄에서 묶음 하나로 접어 보일 때의 칸(누르면 옆으로 펼침). 없으면 줄마다 한 칸. */
export type NavGroup = { key: string; label: string; items: readonly NavItem[]; rail?: NavItem };
/** 예전 이름(전체 시트의 작은 칸). */
export type NavSub = { key: string; label: string; href: string; on?: NavKey };

const item = (key: NavKey, label: string, href: string, more: Partial<NavItem> = {}): NavItem => ({ key, label, href, icon: key as NavIcon, ...more });

/** 러닝 사전 쪽(14번 묶음)이 생기면 true. 그 전에는 메뉴에 칸을 그리지 않는다(없는 쪽으로 보내지 않게). */
export const DICT_READY = true;

export const NAV_GROUPS: readonly NavGroup[] = [
  { key: "run", label: "달리기", items: [item("today", "오늘", "/today/"), item("log", "기록", "/log/")] },
  {
    key: "train", label: "훈련",
    rail: item("train", "훈련", "/plan/", { also: ["plan", "gym", "diet"] }),
    items: [
      item("plan", "내 플랜", "/plan/"),
      item("train", "러닝", "/train/run/"),
      item("gym", "근력", "/train/gym/"),
      item("diet", "식단", "/train/diet/"),
    ],
  },
  { key: "look", label: "둘러보기", items: [item("races", "대회", "/races/"), item("places", "러닝 코스", "/places/", { short: "코스" })] },
  {
    key: "meet", label: "모임",
    rail: item("meet", "모임", "/meet/feed/", { also: ["feed", "chat"] }),
    items: [item("feed", "피드", "/meet/feed/"), item("chat", "톡방", "/meet/chat/"), item("meet", "정모", "/meet/")],
  },
  { key: "help", label: "도움", items: [item("tools", "러닝 도구", "/tools/", { short: "도구" }), item("dict", "러닝 사전", "/dict/", { short: "사전", hidden: !DICT_READY })] },
].map((group) => ({ ...group, items: group.items.filter((entry) => !entry.hidden) }));

/** 메뉴 칸은 아니지만 켜짐·찾기에 쓰는 곳: 프리미엄. ㉒ §65-3: open 단계에는 빈 목록(아이콘 파일은 그대로 둠). */
export const NAV_EXTRA: readonly NavItem[] = PREMIUM_VISIBLE ? [item("premium", "프리미엄", "/premium/")] : [];

/** 맨 아래 내 이름을 누르면 여는 "나" 메뉴(PC) · 전체 시트의 "나" 묶음. 앱 받기·로그아웃은 그 메뉴가 따로 붙인다.
 *  프리미엄 칸은 NAV_EXTRA 에서만 온다(open 단계엔 없음 · 같은 칸을 두 번 정의하지 않게). */
export const NAV_ME: readonly NavItem[] = [item("me", "내 정보", "/me/"), item("settings", "설정", "/settings/"), item("help", "고객센터", "/help/"), ...NAV_EXTRA];

export const NAV_ALL: readonly NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...NAV_ME];
/** 예전 이름(앞 묶음 / 나). */
export const NAV_MAIN: readonly NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
export const NAV_SUB: readonly NavItem[] = NAV_ME;

/** 폰 아래 5칸(A안). center = 가운데 큰 동그라미. */
export type TabItem = NavItem & { center?: boolean };
export const NAV_TAB_ITEMS: readonly TabItem[] = [
  item("today", "오늘", "/today/"),
  item("train", "훈련", "/plan/", { also: ["plan", "gym", "diet"] }),
  { ...item("log", "기록", "/log/"), center: true },
  item("races", "대회·코스", "/races/", { also: ["places"] }),
  item("meet", "모임", "/meet/feed/", { also: ["feed", "chat"] }),
];
/** 예전 이름(아래 탭 열쇠). */
export const NAV_TABS: readonly NavKey[] = NAV_TAB_ITEMS.map((entry) => entry.key);

/** 지금 쪽(active)이 이 메뉴 칸에 드는가. */
export const isOn = (entry: Pick<NavItem, "key" | "also">, active: NavKey | undefined) => !!active && (entry.key === active || !!entry.also?.includes(active));
/** 지금 쪽이 아래 5칸 중 하나가 아니면 윗줄 ▦(전체)가 켜진다. */
export const inMoreTab = (active: NavKey | undefined) => !NAV_TAB_ITEMS.some((entry) => isOn(entry, active));
