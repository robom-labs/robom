// 선 아이콘 모음(둥근 끝). 메뉴·윗줄 아이콘은 24판 한 벌(nav-icons.tsx)과 같은 그림이다. 이모지는 쓰지 않는다.
import type { ReactNode, SVGProps } from "react";
import { NavIcon, UtilIcon, type NavIconName, type UtilIconName } from "./nav-icons";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function make(children: ReactNode) {
  return function Icon({ size = 20, ...rest }: IconProps) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
        {children}
      </svg>
    );
  };
}

// ── 메뉴·윗줄: 24판 한 벌(components/nav-icons.tsx)을 그대로 쓴다. 쪽 안에서는 꺼진(선) 그림이다. ──
function fromNav(name: NavIconName) {
  return function Icon({ size = 20, strokeWidth, className }: IconProps) {
    return <NavIcon name={name} size={size} strokeWidth={typeof strokeWidth === "number" ? strokeWidth : 1.75} className={className} />;
  };
}
function fromUtil(name: UtilIconName) {
  return function Icon({ size = 20, strokeWidth, className }: IconProps) {
    return <UtilIcon name={name} size={size} strokeWidth={typeof strokeWidth === "number" ? strokeWidth : 1.75} className={className} />;
  };
}
export const IconToday = fromNav("today");
export const IconLog = fromNav("log");
export const IconTrain = fromNav("train");
export const IconPlan = fromNav("plan");
export const IconRaces = fromNav("races");
export const IconPlaces = fromNav("places");
export const IconMeet = fromNav("meet");
export const IconMe = fromNav("me");
export const IconPremium = fromNav("premium");
export const IconHelp = fromNav("help");
export const IconSettings = fromNav("settings");
export const IconSearch = fromUtil("search");
export const IconBell = fromUtil("bell");
export const IconPin = fromUtil("pin");
export const IconRain = fromUtil("rain");
export const IconSun = fromUtil("sun");
export const IconStar = make(<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" />);

// ── 그 밖 ──
export const IconMenu = make(<path d="M4 7h16M4 12h16M4 17h16" />);
export const IconPlus = make(<path d="M12 5v14M5 12h14" />);
/** 전체 메뉴(윗줄 ▦): 네 칸. */
export const IconGrid = make(<><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>);
/** 러닝 사전(메뉴 · 대개편 0-B). */
export const IconBook = make(<path d="M5 18.5V5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2 2 2 0 0 0 2 2h12v-4M9 7h6M9 10.5h4" />);
export const IconFlag = make(<path d="M5.5 21V4M5.5 4.5h11.5l-2.5 4 2.5 4H5.5" />);
export const IconClose = make(<path d="M6 6l12 12M18 6L6 18" />);
export const IconChevronDown = make(<path d="M6 9l6 6 6-6" />);
export const IconChevronRight = make(<path d="M9 6l6 6-6 6" />);
export const IconChevronLeft = make(<path d="M15 6l-6 6 6 6" />);
export const IconArrowRight = make(<path d="M5 12h14M13 6l6 6-6 6" />);
export const IconArrowUp = make(<path d="M12 19V5M6 11l6-6 6 6" />);
export const IconExternal = make(<><path d="M14 5h5v5M19 5l-8 8" /><path d="M18 14v3.5A1.5 1.5 0 0 1 16.5 19h-10A1.5 1.5 0 0 1 5 17.5v-10A1.5 1.5 0 0 1 6.5 6H10" /></>);
export const IconCheck = make(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconPhone = make(<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>);
export const IconMore = make(<><circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" /></>);
export const IconList = make(<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />);
export const IconCalendar = make(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>);
export const IconMap = make(<><path d="M9 4.5L3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z" /><path d="M9 4.5v13M15 6.5v13" /></>);
export const IconFilter = make(<path d="M4 6h16M7 12h10M10 18h4" />);
export const IconClock = make(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const IconLock = make(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>);
export const IconMail = make(<><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4.5 7.5l7.5 5.5 7.5-5.5" /></>);
export const IconInfo = make(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.1" /></>);
export const IconWind = make(<path d="M3.5 9h10a2.5 2.5 0 1 0-2.5-2.5M3.5 13h14a2.5 2.5 0 1 1-2.5 2.5M3.5 17h6" />);
export const IconDrop = make(<path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z" />);
export const IconShirt = make(<path d="M8.5 4L4 6.5l1.8 3.5 1.7-.8V20h9V9.2l1.7.8L20 6.5 15.5 4a3.5 3.5 0 0 1-7 0z" />);
export const IconRoute = make(<><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" /></>);
export const IconChart = make(<><path d="M4 19.5h16" /><path d="M5 15l4.5-5 3.5 3 6-7" /></>);
export const IconDevices = make(<><rect x="2.5" y="5" width="13" height="9.5" rx="1.8" /><path d="M6 18h6M9 14.5V18" /><rect x="16.5" y="9" width="5" height="10.5" rx="1.5" /></>);
export const IconDownload = make(<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />);
export const IconUserOff = make(<><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" /></>);
export const IconTrash = make(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />);
export const IconRefund = make(<><path d="M4 12a8 8 0 1 0 2.5-5.8" /><path d="M4 4.5v4h4" /><path d="M9.5 10l2.5 3 2.5-3M9.5 13.5h5M12 13v3.5" /></>);
export const IconSortArrow = make(<path d="M12 18V6M7 11l5-5 5 5" />);
export const IconPlay = make(<path d="M7 4.5v15l12-7.5z" />);
export const IconWifiOff = make(<><path d="M3 3l18 18" /><path d="M8.5 15.5a5 5 0 0 1 7 0M5 12a10 10 0 0 1 3.5-2.3M19 12a10 10 0 0 0-5.5-2.9M12 19.5v.1" /></>);

// ── 대개편 새 아이콘 30개(OVERHAUL_PLAN ④-4, 시안 보드 "디자인 규칙 ②" 와 같은 그림). 24판 둥근 선. ──
// 이름으로 꺼내 쓴다: <Glyph name="easy" size={20} />. 그림만 있는 버튼에는 꼭 이름표(aria-label)를 단다(IconButton 이 강제).
const GLYPH_PATHS = {
  // 훈련 7
  easy: "M3 13c2-3 4-3 6 0s4 3 6 0 4-3 6 0",
  tempo: "M4.5 17a8 8 0 1 1 15 0M12 16l3.5-4.5M9 20h6",
  interval: "M3 18h3v-8h4v8h4V6h4v12h3",
  lsd: "M4 20c3-6 7-2 9-8s5-6 7-8M4 20h.01M20 4h.01",
  rest: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  strength: "M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11",
  race: "M6 21V4M6 4h11l-2 4 2 4H6",
  // 코스 조건 6
  dist: "M4 17h16M4 14v6M20 14v6M8 17v-2M12 17v-3M16 17v-2",
  surface: "M4 20l5-16M20 20l-5-16M12 5v2M12 10v3M12 16v3",
  nosignal: "M9 3h6v14H9zM12 7v.01M12 11v.01M4 4l16 16",
  light: "M9 21h6M12 17v4M7 10a5 5 0 0 1 10 0c0 2-1 3-2 4H9c-1-1-2-2-2-4z",
  toilet: "M8 3.5a1.5 1.5 0 1 0 0 .01M16 3.5a1.5 1.5 0 1 0 0 .01M6 8h4l1 6H9v6H7v-6H5zM14 8h4v6h-1v6h-2v-6h-1z",
  water: "M4 8h10a3 3 0 0 1 3 3v2M4 6v5h4M17 16.5s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5z",
  // 도구 12
  calc: "M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01",
  predict: "M4 19l5-6 4 3 7-9M15 7h5v5",
  pace: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4",
  zones: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10zM8 11h2l1-2 2 4 1-2h2",
  split: "M4 6h16M4 12h16M4 18h16M10 4v16",
  fuel: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM9 15h6",
  treadmill: "M3 17h15l3-6M6 17l-1 3M17 17l1 3M10 7a2 2 0 1 0 0-.01M9 10l-2 3h4l2-2",
  heat: "M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 16v-4M17 4l2-1M18 8h2",
  cadence: "M8 3c2 0 3 2 3 4.5S10 11 8 11s-2-2-2-4 0-4 2-4zM16 12c2 0 3 2 3 4.5S18 20 16 20s-2-2-2-4 0-4 2-4z",
  shoes: "M3 17c0-3 1-6 3-8l3 3 4-1 5 3c2 .8 3 1.8 3 3v1H3zM3 20h18M14 6l2-2M17 8l2-1",
  kcal: "M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-6 1-8z",
  outfit: "M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3a4 4 0 0 1-8 0z",
  // 사전 주제 5 (훈련·기록·장비·대회·몸)
  dictTraining: "M3 17c0-3 1-6 3-8l3 3 4-1 5 3c2 .8 3 1.8 3 3v1H3zM3 20h18",
  dictRecord: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4",
  dictGear: "M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3a4 4 0 0 1-8 0z",
  dictRace: "M6 21V4M6 4h11l-2 4 2 4H6",
  dictBody: "M12 6.5a2 2 0 1 0 0-.01M7 10h10M12 10v5M9 21l3-6 3 6",
} as const;

export type GlyphName = keyof typeof GLYPH_PATHS;
export const GLYPH_NAMES = Object.keys(GLYPH_PATHS) as GlyphName[];

/** 훈련 7 · 코스 조건 6 · 도구 12 · 사전 주제 5 묶음(견본·검사용). */
export const GLYPH_GROUPS: Record<"workout" | "course" | "tool" | "dict", readonly GlyphName[]> = {
  workout: ["easy", "tempo", "interval", "lsd", "rest", "strength", "race"],
  course: ["dist", "surface", "nosignal", "light", "toilet", "water"],
  tool: ["calc", "predict", "pace", "zones", "split", "fuel", "treadmill", "heat", "cadence", "shoes", "kcal", "outfit"],
  dict: ["dictTraining", "dictRecord", "dictGear", "dictRace", "dictBody"],
};

export function Glyph({ name, size = 20, strokeWidth = 1.9, ...rest }: IconProps & { name: GlyphName }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={GLYPH_PATHS[name]} />
    </svg>
  );
}
export const IconRefresh = make(<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />);
export const IconShare = make(<path d="M12 4v11M8 8l4-4 4 4M5 13v6h14v-6" />);
