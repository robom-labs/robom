// 아이패드 아이콘 줄(768–1279)의 묶음 칸(훈련·모임): 누르면 옆으로 펼침. 브라우저 popover 라 자바스크립트 없이
// 바깥 누르기·Esc 로 닫힌다. PC(≥1280)에서는 숨고 묶음 안 줄이 그대로 다 보인다.
import { A } from "../ui/A";
import { MenuIcon } from "./MenuIcon";
import type { NavGroup, NavKey } from "./nav";

export function RailFly({ group, active, on }: { group: NavGroup; active?: NavKey; on: boolean }) {
  const rail = group.rail!;
  const id = `sh-fly-${group.key}`;
  return (
    <>
      <button type="button" className="sh-it sh-rail" popoverTarget={id} aria-current={on ? "true" : undefined} aria-label={`${rail.label} 펼치기`}>
        <span className="sh-ic"><MenuIcon item={rail} on={on} size={22} /></span><span className="sh-lb">{rail.label}</span>
      </button>
      <div className="sh-fly" id={id} popover="auto" data-grp={group.key} role="group" aria-label={rail.label}>
        <p className="sh-fly-cap">{rail.label}</p>
        {group.items.map((entry) => (
          <A key={entry.key} href={entry.href} aria-current={entry.key === active ? "page" : undefined}>
            <MenuIcon item={entry} on={entry.key === active} size={20} />{entry.label}
          </A>
        ))}
      </div>
    </>
  );
}
