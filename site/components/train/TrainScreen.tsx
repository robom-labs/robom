"use client";
// 훈련 화면 틀: 맨 위는 러닝·근력·헬스·식단 탭 하나뿐(머리 글·날짜 줄은 없앴다, REVISION §50). 탭은 주소 #gym · #diet 로도 열린다.
// 쪽 제목(h1 "훈련")은 화면 읽기용으로만 둔다. 근력(#strength, 21-W1 · Kit ⑧) = 자리 · 도구 칩으로 짜는 맨몸 · 밴드 근력.
// 헬스(#gym, 몸 지도 · 루틴 · 프로그램)는 64-7 결정대로 따로 둔다(근력 탭 맨 아래 [헬스 기록] · 합칠지는 다음 패치).
import { lazy, Suspense } from "react";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { Segmented } from "@/components/ui";
import { DietTab } from "./DietTab";
import { GymTab } from "./GymTab";
import { RunTab } from "./RunTab";
import { setHash, useHash } from "./stores";

// 근력 탭(사전 133동작 · 그림 · lib/kit)은 누를 때만 받아요 — 러닝 탭을 가볍게.
const StrengthTab = lazy(() => import("@/components/kit/StrengthTab").then((mod) => ({ default: mod.StrengthTab })));

type Tab = "run" | "strength" | "gym" | "diet";
const TABS = [{ value: "run", label: "러닝" }, { value: "strength", label: "근력" }, { value: "gym", label: "헬스" }, { value: "diet", label: "식단" }] as const;

export function TrainScreen() {
  const hash = useHash();
  const tab: Tab = hash === "strength" || hash === "gym" || hash === "diet" ? hash : "run";
  return (
    <div className="tr">
      <h1 className="sr-only" id="page-title">훈련</h1>
      <SequenceHost />
      <div className="tr-tabs">
        <Segmented label="훈련 종류" value={tab} onChange={(value) => setHash(value === "run" ? "" : value)} options={TABS} />
      </div>
      {tab === "run" ? <RunTab hash={hash} /> : tab === "strength" ? <Suspense fallback={<p className="kt-wait" aria-busy="true" />}><StrengthTab /></Suspense> : tab === "gym" ? <GymTab /> : <DietTab />}
    </div>
  );
}
