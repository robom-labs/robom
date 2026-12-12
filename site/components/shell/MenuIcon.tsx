// 메뉴 칸 그림 하나(왼쪽 메뉴·아래 탭·전체 시트가 같이 쓴다). 러닝 사전·근력·식단·피드는 24판 한 벌에 없어 공용 그림에서.
import { Glyph, IconBook, IconList } from "../icons";
import { NavIcon } from "../nav-icons";
import type { NavItem } from "./nav";

export function MenuIcon({ item, on, size }: { item: Pick<NavItem, "icon">; on: boolean; size: number }) {
  const stroke = size >= 28 ? 2 : 1.75;
  if (item.icon === "dict") return <IconBook size={size} />;
  if (item.icon === "gym") return <Glyph name="strength" size={size} strokeWidth={stroke + 0.15} />;
  if (item.icon === "diet") return <Glyph name="fuel" size={size} strokeWidth={stroke + 0.15} />;
  if (item.icon === "feed") return <IconList size={size} />;
  return <NavIcon name={item.icon} on={on} size={size} strokeWidth={stroke} />;
}
