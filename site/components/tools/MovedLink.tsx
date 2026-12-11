"use client";
// 옛 도구 주소의 새 주소 링크: 받은 주소의 값(?… · #…)을 그대로 실어 같은 결과가 열리게 한다(누를 때 붙임).
import type { MouseEvent } from "react";
import { buttonClass } from "@/components/ui/Button";

export function MovedLink({ to, label }: { to: string; label: string }) {
  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    window.location.assign(`${to}${window.location.search}${window.location.hash}`);
  };
  return <a className={buttonClass({ variant: "primary", size: "lg" })} href={to} onClick={go}>{label}</a>;
}
