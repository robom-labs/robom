"use client";
// /plan/new/ 두 갈래: ?step= 이면 플랜 시작하기 안내(4단계), 아니면 맞춤 플랜 만들기. 둘 다 이 기기에 저장하고 내 플랜(/plan/)으로.
// ✕ · Esc = 그만두고 내 플랜으로(만들던 값은 저장하지 않음).
import { useEffect, useSyncExternalStore } from "react";
import { IconClose } from "@/components/icons";
import { A } from "@/components/ui";
import { QUERY_NAV_EVENT } from "@/lib/query-nav";
import { PlanStart } from "@/components/plan/PlanStart";
import { saveDevicePlan } from "@/components/plan-day/save-plan";
import { startInput, type StartChoice } from "@/data/plan-start";
import { PlanMaker, type RacePick } from "./PlanMaker";
import type { Dist } from "@/data/plan-maker";

// ? 만 바뀐 뒤로 · 앞으로는 틀이 popstate 를 막고 QUERY_NAV_EVENT 로 알려요(다루는 표시는 PlanStart 가 떠 있을 때만 붙어요).
const subscribe = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  window.addEventListener(QUERY_NAV_EVENT, callback);
  return () => { window.removeEventListener("popstate", callback); window.removeEventListener(QUERY_NAV_EVENT, callback); };
};
const useStepMode = () => useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).has("step"), () => false);

const leave = () => window.location.assign("/plan/");

export function PlanNew({ races }: { races: Record<Dist, RacePick[]> }) {
  const stepMode = useStepMode();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return; // 창이 열려 있으면 창만 닫혀요
      leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const onStart = (_plan: unknown, choice: StartChoice) => {
    const saved = saveDevicePlan(startInput(choice));
    if (saved.ok) leave();
    return saved.ok;
  };
  return (
    <div className="pn-wrap">
      <A className="pn-close" href="/plan/" aria-label="그만두고 내 플랜으로"><IconClose size={22} /></A>
      {stepMode ? <PlanStart onStart={onStart} /> : <PlanMaker races={races} onSaved={leave} />}
    </div>
  );
}
