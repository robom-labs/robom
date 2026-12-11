"use client";
// 옛 도구 주소 → 새 주소: 열리자마자 받은 값(?… · #…)을 그대로 실어 넘긴다(location.replace — 정적 배포라 301 이 없음, meta refresh 는 쿼리를 잃어 안 씀).
// 스크립트가 꺼진 경우를 위해 새 주소 링크는 그대로 둔다(누를 때도 값을 붙임).
import { useEffect, type MouseEvent } from "react";
import { buttonClass } from "@/components/ui/Button";

export function MovedLink({ to, label }: { to: string; label: string }) {
  useEffect(() => {
    window.location.replace(`${to}${window.location.search}${window.location.hash}`);
  }, [to]);
  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    window.location.assign(`${to}${window.location.search}${window.location.hash}`);
  };
  return <a className={buttonClass({ variant: "primary", size: "lg" })} href={to} onClick={go}>{label}</a>;
}
