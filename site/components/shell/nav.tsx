// 메뉴 한곳 정의(대개편 0-B, OVERHAUL_PLAN ④-6 · 결정 1). 왼쪽 메뉴·아이콘 줄·아래 탭·전체 시트가 모두 이 목록을 쓴다.
// 묶음: 달리기(오늘·훈련·기록) / 둘러보기(대회·러닝 코스·모임) / 도움(러닝 도구·러닝 사전) / 나(내 정보·설정·고객센터).
// "플랜"과 "훈련"은 메뉴에서 "훈련" 하나(안에 내 플랜·러닝·근력·프로그램). 식단 쪽(/train/ 의 옛 탭)은 자료만 남기고 메뉴에는 없어요. 주소 /plan/ /train/ 은 그대로.
import { PREMIUM_VISIBLE } from "@/lib/site";
import type { NavIconName } from "../nav-icons";
import { BOARD_SITE_OFF, type BoardGateName } from "@/lib/live/board-site";

export type NavKey = "today" | "log" | "train" | "plan" | "races" | "places" | "meet" | "chat" | "board" | "tools" | "dict" | "me" | "premium" | "help" | "settings";
/** 메뉴 칸 안의 작은 칸(훈련 › 내 플랜·러닝·근력·프로그램, 모임 › 정모·톡방). PC 왼쪽 메뉴에서 그 묶음을 볼 때만 펼친다. */
/** gate = 서버 스위치를 따르는 칸(지금 "board" = board.enabled). 틀(AppShell · "나" 메뉴)이 GatedLink 로 그려 꺼짐 · 첫 그림에서 숨긴다. */
export type NavSub = { key: string; label: string; href: string; on?: NavKey; gate?: BoardGateName };
/** tabLabel = 폰 아래 탭에서만 쓰는 이름(없으면 label). 틀(AppShell 아래 탭)이 읽는다. */
export type NavItem = { key: NavKey; label: string; tabLabel?: string; href: string; icon: NavIconName | "dict"; also?: readonly NavKey[]; subs?: readonly NavSub[]; hidden?: boolean };
export type NavGroup = { label: string; items: readonly NavItem[] };

const item = (key: NavKey, label: string, href: string, more: Partial<NavItem> = {}): NavItem => ({ key, label, href, icon: key === "dict" ? "dict" : (key as NavIconName), ...more });

/** 러닝 사전 쪽(14번 묶음)이 생기면 true 로 바꾼다. 그 전에는 메뉴에 칸을 그리지 않는다(없는 쪽으로 보내지 않게). */
export const DICT_READY = true;

/** ⑲ 게시판(62-6): 모임 묶음 맨 위. gate = 서버 스위치 board.enabled(기본 꺼짐)를 따름 · 사이트 설정 NEXT_PUBLIC_BOARD=0 이면 줄 자체가 없음. */
const BOARD_SUBS: readonly NavSub[] = !BOARD_SITE_OFF ? [{ key: "board", label: "게시판", href: "/board/", on: "board", gate: "board" }] : [];

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "달리기", items: [
      item("today", "오늘", "/today/"),
      item("train", "훈련", "/plan/", {
        also: ["plan"],
        subs: [
          { key: "plan", label: "내 플랜", href: "/plan/", on: "plan" },
          { key: "run", label: "러닝", href: "/train/", on: "train" },
          { key: "gym", label: "근력", href: "/train/#strength" },
          { key: "program", label: "프로그램", href: "/train/#program" },
        ],
      }),
      item("log", "기록", "/log/"),
    ],
  },
  {
    label: "둘러보기", items: [
      item("races", "대회", "/races/", { also: ["places"] }),
      item("places", "러닝 코스", "/places/"),
      item("meet", "모임", "/meet/", { also: ["chat", "board"], subs: [...BOARD_SUBS, { key: "meet", label: "정모", href: "/meet/", on: "meet" }, { key: "chat", label: "톡방", href: "/meet/chat/", on: "chat" }] }),
    ],
  },
  { label: "도움", items: [item("tools", "러닝 도구", "/tools/"), item("dict", "러닝 사전", "/dict/", { hidden: !DICT_READY })] },
  { label: "나", items: [item("me", "내 정보", "/me/"), item("settings", "설정", "/settings/"), item("help", "고객센터", "/help/")] },
].map((group) => ({ ...group, items: group.items.filter((entry) => !entry.hidden) }));

/** 시안 2판 PC 왼쪽 메뉴(PcA): 위에 내 사진 · 이름, 그 아래 오늘 · 훈련 · 대회 · 모임 · 기록, 줄 하나, 도구 · 설정. 묶음 이름 없음.
 *  러닝 코스는 대회 안(코스), 러닝 사전은 도구 안, 고객센터는 설정 안, 내 정보는 맨 위 사진. "나" 전체 메뉴(MeHub)는 NAV_GROUPS 그대로. */
const byKey = (key: NavKey) => NAV_GROUPS.flatMap((group) => group.items).find((entry) => entry.key === key);
export const NAV_SIDE: readonly (readonly NavItem[])[] = [
  (["today", "train", "races", "meet", "log"] as const).map((key) => byKey(key)).filter((entry): entry is NavItem => Boolean(entry)).map((entry) => ({ ...entry, subs: undefined })),
  [{ ...byKey("tools")!, label: "도구", also: ["dict"] }, { ...byKey("settings")!, also: ["help"] }],
];

/** 메뉴 칸은 아니지만 켜짐·찾기에 쓰는 곳: 프리미엄(윗줄 버튼). ㉒ §65-3: open 단계에는 빈 목록(아이콘 파일은 그대로 둠). */
export const NAV_EXTRA: readonly NavItem[] = PREMIUM_VISIBLE ? [item("premium", "프리미엄", "/premium/")] : [];

export const NAV_ALL: readonly NavItem[] = [...NAV_GROUPS.flatMap((group) => group.items), ...NAV_EXTRA];
/** 예전 이름(앞 두 묶음 / 나). */
export const NAV_MAIN: readonly NavItem[] = NAV_GROUPS.slice(0, 2).flatMap((group) => group.items);
export const NAV_SUB: readonly NavItem[] = NAV_GROUPS[NAV_GROUPS.length - 1].items;

/** 휴대폰 아래 탭(④-6): 오늘 · 훈련 · 대회 · 모임 + 다섯째 칸 "전체"(☰ 시트 — 도움·나·나머지). */
export const NAV_TABS: readonly NavKey[] = ["today", "train", "races", "meet"];

/** 지금 쪽(active)이 이 메뉴 칸에 드는가(훈련 = 훈련·플랜, 모임 = 모임·톡방). */
export const isOn = (entry: NavItem, active: NavKey | undefined) => !!active && (entry.key === active || !!entry.also?.includes(active));
/** 지금 쪽이 아래 탭 4칸 중 하나가 아니면 "전체" 칸이 켜진다. */
export const inMoreTab = (active: NavKey | undefined) => !NAV_TABS.some((key) => isOn(NAV_ALL.find((entry) => entry.key === key)!, active));
