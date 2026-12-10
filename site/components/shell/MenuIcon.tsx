// 메뉴 칸 그림 하나(왼쪽 메뉴·아래 탭·전체 시트가 같이 쓴다). 러닝 사전은 24판 한 벌에 없어 따로 그린 책 그림.
import { IconBook } from "../icons";
import { NavIcon } from "../nav-icons";
import type { NavItem } from "./nav";

export function MenuIcon({ item, on, size }: { item: Pick<NavItem, "icon">; on: boolean; size: number }) {
  return item.icon === "dict" ? <IconBook size={size} /> : <NavIcon name={item.icon} on={on} size={size} strokeWidth={size >= 28 ? 2 : 1.75} />;
}
