// 폰 아래 탭(틀 1차 A안 · ⑲ 62-2 시안 Top): 오늘 · 훈련 · 기록(가운데 코랄) · 대회 · 모임. "전체" 칸은 없앴다(→ 머리줄 프로필 → "나").
// 칸 목록은 nav.tsx NAV_TAB_ITEMS 하나(읽기만). 틀(AppShell) · "나" 전체 메뉴(MeHub)가 같이 쓴다.
import { NAV_GROUPS, NAV_TAB_ITEMS, type NavKey } from "./nav";

export const PHONE_TABS: readonly NavKey[] = NAV_TAB_ITEMS.map((entry) => entry.key);
export const PHONE_TAB_CENTER: NavKey = NAV_TAB_ITEMS.find((entry) => entry.center)?.key ?? "log";
/** 아래 탭이 곧바로 여는 메뉴 줄(주소가 같은 줄: 오늘 · 내 플랜 · 기록 · 대회 · 피드). "나" 전체 메뉴는 이 줄만 빼고 그린다. */
export const PHONE_TAB_LINES: readonly NavKey[] = NAV_GROUPS.flatMap((group) => group.items)
  .filter((entry) => NAV_TAB_ITEMS.some((tab) => tab.href === entry.href))
  .map((entry) => entry.key);
