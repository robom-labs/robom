// 폰 아래 탭(시안 2판 FrameA): 오늘 · 훈련 · ▶(가운데 코랄, 오늘 훈련 시작) · 대회 · 모임. 기록은 내 정보 › 러닝 기록과 PC 왼쪽 메뉴에.
// 틀(AppShell) · "나" 전체 메뉴(MeHub)가 같이 쓴다.
import { NAV_TABS, type NavItem, type NavKey } from "./nav";

export const PHONE_TABS: readonly NavKey[] = NAV_TABS;
/** 가운데 ▶ 칸은 메뉴 항목이 아니라 오늘 할 것 시작(?run=today, components/sequence/SequenceHost). 앞에서 두 칸 뒤에 끼운다. */
export const PHONE_RUN_AT = 2;
export const PHONE_RUN_HREF = "/plan/?run=today";
/** 아래 탭 이름: 폰 탭 전용 이름(tabLabel)이 있으면 그것, 없으면 메뉴 이름. */
export const phoneTabLabel = (entry: Pick<NavItem, "label" | "tabLabel">) => entry.tabLabel ?? entry.label;
