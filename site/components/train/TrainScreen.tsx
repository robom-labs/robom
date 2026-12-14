"use client";
// 훈련 화면 틀: 맨 위는 러닝·근력·식단 탭 하나뿐(머리 글·날짜 줄은 없앴다, REVISION §50).
// v2 틀 1차: 탭마다 진짜 주소 /train/run/ · /train/gym/ · /train/diet/ (옛 /train/#gym · #diet 는 /train/ 이 넘긴다 — app/train/page.tsx).
// 러닝 탭 안에서 고른 훈련은 여전히 #조각(/train/run/#yasso-800). 차례대로 진행(?run=)은 SequenceHost(#190). 쪽 제목(h1 "훈련")은 화면 읽기용으로만 둔다.
import { A } from "@/components/ui/A";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { DietTab } from "./DietTab";
import { GymTab } from "./GymTab";
import { RunTab } from "./RunTab";
import { useHash } from "./stores";

export type TrainTab = "run" | "gym" | "diet";
export const TRAIN_TABS: readonly { value: TrainTab; label: string; href: string }[] = [
  { value: "run", label: "러닝", href: "/train/run/" },
  { value: "gym", label: "근력", href: "/train/gym/" },
  { value: "diet", label: "식단", href: "/train/diet/" },
];

export function TrainScreen({ tab }: { tab: TrainTab }) {
  const hash = useHash();
  return (
    <div className="tr">
      <h1 className="sr-only" id="page-title">훈련</h1>
      <SequenceHost />
      <nav className="tr-tabs" aria-label="훈련 종류">
        <div className="ui-seg">
          {TRAIN_TABS.map((item) => <A key={item.value} href={item.href} className="ui-seg-btn" aria-current={item.value === tab ? "page" : undefined}>{item.label}</A>)}
        </div>
      </nav>
      {tab === "run" ? <RunTab hash={hash} /> : tab === "gym" ? <GymTab /> : <DietTab />}
    </div>
  );
}
