// 메뉴 한곳 정의. 왼쪽 메뉴·아이콘 줄·아래 탭·더보기가 모두 이 목록을 쓴다(순서와 아이콘은 보드 PcSide 와 같다).
import type { ComponentType } from "react";
import { IconHelp, IconLog, IconMe, IconMeet, IconPlaces, IconPlan, IconPremium, IconRaces, IconSettings, IconToday, IconTrain, type IconProps } from "../icons";

export type NavKey = "today" | "log" | "train" | "plan" | "races" | "places" | "meet" | "me" | "premium" | "help" | "settings";
export type NavItem = { key: NavKey; label: string; href: string; Icon: ComponentType<IconProps> };

export const NAV_MAIN: readonly NavItem[] = [
  { key: "today", label: "오늘", href: "/today/", Icon: IconToday },
  { key: "log", label: "기록", href: "/log/", Icon: IconLog },
  { key: "train", label: "훈련", href: "/train/", Icon: IconTrain },
  { key: "plan", label: "플랜", href: "/plan/", Icon: IconPlan },
  { key: "races", label: "대회", href: "/races/", Icon: IconRaces },
  { key: "places", label: "장소", href: "/places/", Icon: IconPlaces },
  { key: "meet", label: "모임", href: "/meet/", Icon: IconMeet },
];

export const NAV_SUB: readonly NavItem[] = [
  { key: "me", label: "내 정보", href: "/me/", Icon: IconMe },
  { key: "premium", label: "프리미엄", href: "/premium/", Icon: IconPremium },
  { key: "help", label: "고객센터", href: "/help/", Icon: IconHelp },
  { key: "settings", label: "설정", href: "/settings/", Icon: IconSettings },
];

/** 휴대폰 아래 탭 5개(앱과 같은 순서). 나머지는 "더보기"에 둔다. */
export const NAV_TABS: readonly NavKey[] = ["today", "races", "train", "plan", "meet"];
export const NAV_ALL: readonly NavItem[] = [...NAV_MAIN, ...NAV_SUB];
