// 로봄 메뉴 아이콘 한 벌(24판). 24px 격자, 둥근 선 1.75, 켜짐 = 채움.
// 원본: design-board-v23-work/tmpV24/nav_icons.py (보드 PcSide·PcTop·TabBar·Icons 와 같은 그림). 손으로 고치지 말고 원본을 고친 뒤 다시 옮긴다.
import type { ReactNode } from "react";

export type NavIconName = "today" | "today_night" | "log" | "train" | "plan" | "races" | "places" | "meet" | "chat" | "tools" | "me" | "premium" | "help" | "settings";

const ICONS: Record<NavIconName, { off: ReactNode; on: ReactNode }> = {
  today: {
    off: <><path d="M2.5 17h19" /><path d="M6.25 17a5.75 5.75 0 0 1 11.5 0" /><path d="M5.41 11.47L3.57 9.93M12.00 8.40L12.00 6.00M18.59 11.47L20.43 9.93" /></>,
    on: <><path d="M2.5 17h19" /><path d="M6.25 17a5.75 5.75 0 0 1 11.5 0z" fill="currentColor" /><path d="M5.41 11.47L3.57 9.93M12.00 8.40L12.00 6.00M18.59 11.47L20.43 9.93" /></>,
  },
  today_night: {
    off: <><path d="M2.75 16.75h18.5" /><path d="M13.6 4.4a5.5 5.5 0 1 0 5 7.7 4.4 4.4 0 0 1-5-7.7z" /><path d="M7.75 20.25h8.5" /></>,
    on: <><path d="M2.75 16.75h18.5" /><path d="M13.6 4.4a5.5 5.5 0 1 0 5 7.7 4.4 4.4 0 0 1-5-7.7z" fill="currentColor" /><path d="M7.75 20.25h8.5" strokeOpacity=".45" /></>,
  },
  log: {
    off: <><circle cx="6" cy="18.25" r="2.25" /><path d="M8.25 18.25h6.5a3.25 3.25 0 0 0 0-6.5h-5.5a3.25 3.25 0 0 1 0-6.5h6.25" /><circle cx="18" cy="5.25" r="2.25" /></>,
    on: <><circle cx="6" cy="18.25" r="2.25" fill="currentColor" /><path d="M8.25 18.25h6.5a3.25 3.25 0 0 0 0-6.5h-5.5a3.25 3.25 0 0 1 0-6.5h6.25" /><circle cx="18" cy="5.25" r="2.75" fill="currentColor" stroke="none" /><circle cx="18" cy="5.25" r="1" fill="#fff" stroke="none" /></>,
  },
  train: {
    off: <><path d="M8.25 7.4l2.65 1.55 1.9-2.05c.33-.36.88-.4 1.26-.1l1.9 1.5c1.42 1.12 3 1.9 4.6 2.33c.93.25 1.57 1.1 1.57 2.07v3.05a1.5 1.5 0 0 1-1.5 1.5H8.4a1.5 1.5 0 0 1-1.5-1.5V8.18c0-.68.75-1.1 1.35-.78z" /><path d="M6.9 14.1h15.15" /><path d="M13.1 9.85l1.15-1.05M15.15 11.15l1.15-1.05" /><path d="M1.75 10.25h3.25M2.75 13.75h2.25" /></>,
    on: <><path d="M8.25 7.4l2.65 1.55 1.9-2.05c.33-.36.88-.4 1.26-.1l1.9 1.5c1.42 1.12 3 1.9 4.6 2.33c.93.25 1.57 1.1 1.57 2.07v3.05a1.5 1.5 0 0 1-1.5 1.5H8.4a1.5 1.5 0 0 1-1.5-1.5V8.18c0-.68.75-1.1 1.35-.78z" fill="currentColor" /><path d="M7.6 14.1h13.75" stroke="#fff" strokeWidth="1.5" /><path d="M13.1 9.85l1.15-1.05M15.15 11.15l1.15-1.05" stroke="#fff" strokeWidth="1.5" /><path d="M1.75 10.25h3.25M2.75 13.75h2.25" /></>,
  },
  plan: {
    off: <><path d="M7 5h10a3.25 3.25 0 0 1 3.25 3.25v9a3.25 3.25 0 0 1-3.25 3.25H7a3.25 3.25 0 0 1-3.25-3.25v-9A3.25 3.25 0 0 1 7 5z" /><path d="M8.25 3v3.75M15.75 3v3.75M3.75 9.75h16.5" /><path d="M8.6 14.6l2.35 2.35 4.45-4.6" /></>,
    on: <><path d="M7 5h10a3.25 3.25 0 0 1 3.25 3.25v9a3.25 3.25 0 0 1-3.25 3.25H7a3.25 3.25 0 0 1-3.25-3.25v-9A3.25 3.25 0 0 1 7 5z" fill="currentColor" /><path d="M8.25 3v3.75M15.75 3v3.75" /><path d="M5 9.75h14" stroke="#fff" strokeOpacity=".6" strokeWidth="1.4" /><path d="M8.6 14.6l2.35 2.35 4.45-4.6" stroke="#fff" strokeWidth="2" /></>,
  },
  races: {
    off: <><path d="M5.5 5.25h13a2.75 2.75 0 0 1 2.75 2.75v8a2.75 2.75 0 0 1-2.75 2.75h-13A2.75 2.75 0 0 1 2.75 16V8A2.75 2.75 0 0 1 5.5 5.25z" /><circle cx="5.9" cy="8.4" r="1.1" fill="currentColor" stroke="none" /><circle cx="18.1" cy="8.4" r="1.1" fill="currentColor" stroke="none" /><circle cx="5.9" cy="15.6" r="1.1" fill="currentColor" stroke="none" /><circle cx="18.1" cy="15.6" r="1.1" fill="currentColor" stroke="none" /><path d="M10.1 10.4l2.15-1.65v6.9M10.1 15.65h4.3" /></>,
    on: <><path d="M5.5 5.25h13a2.75 2.75 0 0 1 2.75 2.75v8a2.75 2.75 0 0 1-2.75 2.75h-13A2.75 2.75 0 0 1 2.75 16V8A2.75 2.75 0 0 1 5.5 5.25z" fill="currentColor" /><circle cx="5.9" cy="8.4" r="1.1" fill="#fff" stroke="none" /><circle cx="18.1" cy="8.4" r="1.1" fill="#fff" stroke="none" /><circle cx="5.9" cy="15.6" r="1.1" fill="#fff" stroke="none" /><circle cx="18.1" cy="15.6" r="1.1" fill="#fff" stroke="none" /><path d="M10.1 10.4l2.15-1.65v6.9M10.1 15.65h4.3" stroke="#fff" strokeWidth="2.1" /></>,
  },
  places: {
    off: <><path d="M15.25 15.6s4.75-4.05 4.75-7.85a4.75 4.75 0 1 0-9.5 0c0 3.8 4.75 7.85 4.75 7.85z" /><circle cx="15.25" cy="7.75" r="1.7" /><path d="M3.5 20.25c2.6 0 3.2-3.5 6.1-3.5 1.6 0 2.4 1 3.9.75" /></>,
    on: <><path d="M15.25 15.6s4.75-4.05 4.75-7.85a4.75 4.75 0 1 0-9.5 0c0 3.8 4.75 7.85 4.75 7.85z" fill="currentColor" /><circle cx="15.25" cy="7.75" r="1.75" fill="#fff" stroke="none" /><path d="M3.5 20.25c2.6 0 3.2-3.5 6.1-3.5 1.6 0 2.4 1 3.9.75" /></>,
  },
  meet: {
    off: <><circle cx="8.75" cy="8.5" r="3.25" /><path d="M2.75 19.5c.45-3.55 2.85-5.6 6-5.6s5.55 2.05 6 5.6" /><circle cx="16.4" cy="7.4" r="2.75" /><path d="M15.9 12.9c2.85.05 4.95 1.95 5.35 5.3" /></>,
    on: <><circle cx="16.4" cy="7.4" r="2.75" fill="currentColor" fillOpacity=".45" /><path d="M15.9 12.9c2.85.05 4.95 1.95 5.35 5.3" /><circle cx="8.75" cy="8.5" r="3.25" fill="currentColor" /><path d="M2.75 19.5c.45-3.55 2.85-5.6 6-5.6s5.55 2.05 6 5.6z" fill="currentColor" /></>,
  },
  // 톡방(§55·§56): 말풍선 둘(방 목록). 같은 격자·선. 원본 nav_icons.py 에는 다음 보드 손질 때 옮긴다.
  chat: {
    off: <><path d="M6.25 4.75h8.5a3.25 3.25 0 0 1 3.25 3.25v3.5a3.25 3.25 0 0 1-3.25 3.25H10l-3.75 3v-3h0a3.25 3.25 0 0 1-3.25-3.25V8a3.25 3.25 0 0 1 3.25-3.25z" /><path d="M18 9.75h.25A2.75 2.75 0 0 1 21 12.5v2.75A2.75 2.75 0 0 1 18.25 18H18v2.25l-3-2.25h-2.5" /></>,
    on: <><path d="M6.25 4.75h8.5a3.25 3.25 0 0 1 3.25 3.25v3.5a3.25 3.25 0 0 1-3.25 3.25H10l-3.75 3v-3h0a3.25 3.25 0 0 1-3.25-3.25V8a3.25 3.25 0 0 1 3.25-3.25z" fill="currentColor" /><path d="M18 9.75h.25A2.75 2.75 0 0 1 21 12.5v2.75A2.75 2.75 0 0 1 18.25 18H18v2.25l-3-2.25h-2.5" /><path d="M7.25 9.75h6.5" stroke="#fff" strokeWidth="1.6" /></>,
  },
  // 러닝 도구(§56): 초시계(페이스 계산기 · 기온별 복장 같은 도구 모음). 같은 격자·선. 원본 nav_icons.py 에는 다음 보드 손질 때 옮긴다.
  tools: {
    off: <><circle cx="12" cy="13.5" r="7.25" /><path d="M9.75 3.25h4.5M12 3.25v3" /><path d="M12 13.5V9.6M12 13.5l2.6 1.5" /><path d="M18.1 7.4l1.4-1.4" /></>,
    on: <><circle cx="12" cy="13.5" r="7.25" fill="currentColor" /><path d="M9.75 3.25h4.5M12 3.25v3" /><path d="M12 13.5V9.6M12 13.5l2.6 1.5" stroke="#fff" strokeWidth="2" /><path d="M18.1 7.4l1.4-1.4" /></>,
  },
  me: {
    off: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="9.9" r="3.1" /><path d="M6.4 18.45c1.25-2.45 3.25-3.7 5.6-3.7s4.35 1.25 5.6 3.7" /></>,
    on: <><circle cx="12" cy="12" r="9" fill="currentColor" /><circle cx="12" cy="9.9" r="3.1" fill="#fff" stroke="none" /><path d="M6.4 18.45c1.25-2.45 3.25-3.7 5.6-3.7s4.35 1.25 5.6 3.7" stroke="#fff" strokeWidth="1.9" /></>,
  },
  premium: {
    off: <><path d="M4 7.75l4 3.75 4-6.25 4 6.25 4-3.75-1.6 9.5H5.6z" /><path d="M6 20.25h12" /></>,
    on: <><path d="M4 7.75l4 3.75 4-6.25 4 6.25 4-3.75-1.6 9.5H5.6z" fill="currentColor" /><circle cx="12" cy="12.6" r="1.25" fill="#fff" stroke="none" /><path d="M6 20.25h12" /></>,
  },
  help: {
    off: <><path d="M12 3.75c4.7 0 8.5 3.25 8.5 7.4s-3.8 7.4-8.5 7.4c-1.05 0-2.05-.16-2.98-.46L4.6 20l1.15-3.95C4.3 14.75 3.5 13.05 3.5 11.15c0-4.15 3.8-7.4 8.5-7.4z" /><path d="M9.85 9.35a2.25 2.25 0 1 1 3.2 2.05c-.6.3-1.05.75-1.05 1.45v.35" /><path d="M12 15.75v.01" strokeWidth="2.2" /></>,
    on: <><path d="M12 3.75c4.7 0 8.5 3.25 8.5 7.4s-3.8 7.4-8.5 7.4c-1.05 0-2.05-.16-2.98-.46L4.6 20l1.15-3.95C4.3 14.75 3.5 13.05 3.5 11.15c0-4.15 3.8-7.4 8.5-7.4z" fill="currentColor" /><path d="M9.85 9.35a2.25 2.25 0 1 1 3.2 2.05c-.6.3-1.05.75-1.05 1.45v.35" stroke="#fff" /><path d="M12 15.75v.01" stroke="#fff" strokeWidth="2.3" /></>,
  },
  settings: {
    off: <><path d="M9.98 5.40 L10.67 3.10 L13.33 3.10 L14.02 5.40 L15.24 5.91 L17.35 4.77 L19.23 6.65 L18.09 8.76 L18.60 9.98 L20.90 10.67 L20.90 13.33 L18.60 14.02 L18.09 15.24 L19.23 17.35 L17.35 19.23 L15.24 18.09 L14.02 18.60 L13.33 20.90 L10.67 20.90 L9.98 18.60 L8.76 18.09 L6.65 19.23 L4.77 17.35 L5.91 15.24 L5.40 14.02 L3.10 13.33 L3.10 10.67 L5.40 9.98 L5.91 8.76 L4.77 6.65 L6.65 4.77 L8.76 5.91Z" /><circle cx="12" cy="12" r="2.9" /></>,
    on: <><path d="M9.98 5.40 L10.67 3.10 L13.33 3.10 L14.02 5.40 L15.24 5.91 L17.35 4.77 L19.23 6.65 L18.09 8.76 L18.60 9.98 L20.90 10.67 L20.90 13.33 L18.60 14.02 L18.09 15.24 L19.23 17.35 L17.35 19.23 L15.24 18.09 L14.02 18.60 L13.33 20.90 L10.67 20.90 L9.98 18.60 L8.76 18.09 L6.65 19.23 L4.77 17.35 L5.91 15.24 L5.40 14.02 L3.10 13.33 L3.10 10.67 L5.40 9.98 L5.91 8.76 L4.77 6.65 L6.65 4.77 L8.76 5.91Z" fill="currentColor" /><circle cx="12" cy="12" r="2.9" fill="#fff" stroke="none" /></>,
  },
};

const UTIL = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.25 4.25" /></>,
  pin: <><path d="M12 21s6.75-5.9 6.75-11.1a6.75 6.75 0 1 0-13.5 0C5.25 15.1 12 21 12 21z" /><circle cx="12" cy="9.9" r="2.4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12.00 5.10L12.00 3.00M16.88 7.12L18.36 5.64M18.90 12.00L21.00 12.00M16.88 16.88L18.36 18.36M12.00 18.90L12.00 21.00M7.12 16.88L5.64 18.36M5.10 12.00L3.00 12.00M7.12 7.12L5.64 5.64" /></>,
  rain: <><path d="M7.25 15.5a4.25 4.25 0 0 1-.4-8.48A5.6 5.6 0 0 1 17.6 8.1a3.75 3.75 0 0 1-.1 7.4z" /><path d="M8.5 18.25l-.75 2M12.25 18.25l-.75 2M16 18.25l-.75 2" /></>,
  bell: <><path d="M6.25 16.25V11a5.75 5.75 0 1 1 11.5 0v5.25l1.5 2H4.75z" /><path d="M10 20.75a2.2 2.2 0 0 0 4 0" /></>,
  phone: <><path d="M8.5 2.75h7a2 2 0 0 1 2 2v14.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z" /><path d="M11 18h2" /></>,
  chev: <><path d="M9.5 6.5l5.5 5.5-5.5 5.5" /></>,
  qr: <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" /><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5z" /></>,
} as const;
export type UtilIconName = keyof typeof UTIL;

type Common = { size?: number; strokeWidth?: number; className?: string };

/** 메뉴 아이콘. on 이면 채운 그림(켜짐). 색은 부모의 color 를 따른다. */
export function NavIcon({ name, on = false, size = 22, strokeWidth = 1.75, className }: Common & { name: NavIconName; on?: boolean }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name][on ? "on" : "off"]}
    </svg>
  );
}

/** 윗줄·카드에 쓰는 작은 아이콘(같은 격자와 선). */
export function UtilIcon({ name, size = 18, strokeWidth = 1.75, className }: Common & { name: UtilIconName }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {UTIL[name]}
    </svg>
  );
}
