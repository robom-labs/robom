// 메뉴 칸 그림 하나(왼쪽 메뉴·아래 탭·전체 시트가 같이 쓴다). 러닝 사전은 24판 한 벌에 없어 따로 그린 책 그림.
// 시안 2판(TabA · PcA): 오늘 = 해, 훈련 = 아령, 대회 = 트로피, 모임 = 두 사람. 선 그림 하나(켜지면 굵게 · 색은 칸이 정함).
import type { ReactNode } from "react";
import { IconBook } from "../icons";
import { NavIcon } from "../nav-icons";
import type { NavItem } from "./nav";

const V3: Partial<Record<string, ReactNode>> = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  plan: <path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />,
  train: <path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />,
  races: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4V7a3 3 0 0 0 3 3M17 5.5h3V7a3 3 0 0 1-3 3M12 14v3.5M8.5 20h7M9.5 17.5h5" />,
  meet: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6 6 0 0 1 3.5 5.5" /></>,
};

export function MenuIcon({ item, on, size }: { item: Pick<NavItem, "icon">; on: boolean; size: number }) {
  if (item.icon === "dict") return <IconBook size={size} />;
  const v3 = V3[item.icon];
  if (v3) return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{v3}</svg>;
  return <NavIcon name={item.icon} on={on} size={size} strokeWidth={size >= 28 ? 2 : 1.75} />;
}
