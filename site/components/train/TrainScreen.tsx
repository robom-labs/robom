"use client";
// 훈련 화면 틀: 맨 위는 러닝·헬스·식단 탭 하나뿐(머리 글·날짜 줄은 없앴다, REVISION §50). 탭은 주소 #gym · #diet 로도 열린다.
// 쪽 제목(h1 "훈련")은 화면 읽기용으로만 둔다.
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { Segmented } from "@/components/ui";
import { DietTab } from "./DietTab";
import { GymTab } from "./GymTab";
import { RunTab } from "./RunTab";
import { setHash, useHash } from "./stores";

type Tab = "run" | "gym" | "diet";
const TABS = [{ value: "run", label: "러닝" }, { value: "gym", label: "헬스" }, { value: "diet", label: "식단" }] as const;

export function TrainScreen() {
  const hash = useHash();
  const tab: Tab = hash === "gym" || hash === "diet" ? hash : "run";
  return (
    <div className="tr">
      <h1 className="sr-only" id="page-title">훈련</h1>
      <SequenceHost />
      <div className="tr-tabs">
        <Segmented label="훈련 종류" value={tab} onChange={(value) => setHash(value === "run" ? "" : value)} options={TABS} />
      </div>
      {tab === "run" ? <RunTab hash={hash} /> : tab === "gym" ? <GymTab /> : <DietTab />}
    </div>
  );
}
