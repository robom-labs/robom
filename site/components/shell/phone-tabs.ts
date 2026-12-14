// 폰 아래 탭(⑲ 62-2 · 시안 Top): 오늘 · 훈련 · 기록(가운데 코랄) · 대회 · 모임. "전체" 칸은 없앴다(→ 머리줄 프로필 → "나").
// 메뉴 목록(nav.tsx NAV_TABS)은 읽기만 하고, 가운데에 기록 칸을 끼운다. 틀(AppShell) · "나" 전체 메뉴(MeHub)가 같이 쓴다.
import { NAV_TABS, type NavKey } from "./nav";

export const PHONE_TABS: readonly NavKey[] = [...NAV_TABS.slice(0, 2), "log", ...NAV_TABS.slice(2)];
export const PHONE_TAB_CENTER: NavKey = "log";
