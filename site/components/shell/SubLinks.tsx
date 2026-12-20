"use client";
// 왼쪽 메뉴 큰 칸 아래의 작은 칸들. 훈련은 한 화면 안에서 탭이 바뀌므로 펼친 탭을 따라 켜요.
import { useSyncExternalStore } from "react";
import { noTrainTab, readTrainTab, subscribeTrainTab } from "@/lib/train-week/tab-now";
import { GatedLink } from "./board-gate";
import type { NavItem, NavKey } from "./nav";

export function SubLinks({ item, active }: { item: Pick<NavItem, "key" | "label" | "subs">; active?: NavKey }) {
  const tab = useSyncExternalStore(subscribeTrainTab, readTrainTab, noTrainTab);
  const open = item.key === "train" ? tab : null;
  return (
    <div className="sh-subs" role="group" aria-label={`${item.label} 안`}>
      {item.subs?.map((sub) => {
        const here = open ? sub.key === open : !!sub.on && sub.on === active;
        return <GatedLink key={sub.key} gate={sub.gate} href={sub.href} aria-current={here ? "page" : undefined}>{sub.label}</GatedLink>;
      })}
    </div>
  );
}
