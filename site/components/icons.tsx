// 선 아이콘 모음(1.8px, 둥근 끝). 메뉴 아이콘은 디자인 보드 PcSide·PcTop 과 같은 그림이다. 이모지는 쓰지 않는다.
import type { ReactNode, SVGProps } from "react";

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

// ── 메뉴(PcSide) ──
export const IconToday = make(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></>);
export const IconLog = make(<><path d="M4 19.5h16" /><rect x="5.5" y="11" width="3" height="6" rx="1" /><rect x="10.5" y="6" width="3" height="11" rx="1" /><rect x="15.5" y="9" width="3" height="8" rx="1" /></>);
export const IconTrain = make(<><circle cx="12" cy="13" r="7.5" /><path d="M12 13V8.8M9.5 2.8h5M18.2 6.6l1.5-1.5" /></>);
export const IconPlan = make(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14.5l2.4 2.4 4.6-4.6" /></>);
export const IconRaces = make(<path d="M6 21V4M6 4.5c3-1.6 5 1.6 8 0s4-.6 4-.6v8.6s-1 -1-4 .6-5-1.6-8 0" />);
export const IconPlaces = make(<><path d="M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5z" /><circle cx="12" cy="10" r="2.6" /></>);
export const IconMeet = make(<><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.8V16H6.5A2.5 2.5 0 0 1 4 13.5z" /><path d="M8.5 9h7M8.5 12h4.5" /></>);
export const IconMe = make(<><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" /></>);
export const IconPremium = make(<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" />);
export const IconHelp = make(<><circle cx="12" cy="12" r="9" /><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2M12 17.2v.1" /></>);
export const IconSettings = make(<><circle cx="12" cy="12" r="3.2" /><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.5 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.5z" /></>);

// ── 윗줄(PcTop) ──
export const IconSearch = make(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>);
export const IconBell = make(<><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>);
export const IconPin = IconPlaces;
export const IconStar = IconPremium;

// ── 그 밖 ──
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
