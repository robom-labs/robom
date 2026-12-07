"use client";
// 훈련 화면 틀: 머리줄(훈련 + 러닝·헬스·식단) 아래에 고른 탭을 그린다. 탭은 주소 #gym · #diet 로도 열린다.
import { PageHeader, Segmented } from "@/components/ui";
import { previewRunner } from "@/data/preview-runner";
import { useMemberView } from "@/components/auth/member";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { DietTab } from "./DietTab";
import { GymTab } from "./GymTab";
import { RunTab } from "./RunTab";
import { setHash, useHash } from "./stores";

type Tab = "run" | "gym" | "diet";
const TABS = [{ value: "run", label: "러닝" }, { value: "gym", label: "헬스" }, { value: "diet", label: "식단" }] as const;

export function TrainScreen() {
  const hash = useHash();
  const tab: Tab = hash === "gym" || hash === "diet" ? hash : "run";
  const { month, day: date, weekday } = usePreviewClock().day;
  const session = previewRunner.plan.todaySession;
  const sub = tab === "gym" ? "롱런 뒤 옆 엉덩이 30분" : tab === "diet" ? "탄수 챙기는 날" : `${session.name} ${session.minutes}분`;
  // 로그인한 회원에게는 예시 러너의 날짜·오늘 훈련을 내 것처럼 보이지 않는다(QA 2).
  const member = useMemberView().status === "member";
  return (
    <div className="tr">
      <PageHeader
        title="훈련"
        meta={member ? <>훈련법 · 헬스 · 식단 · 플랜 고르면 오늘 훈련</> : <>{month}월 {date}일 {weekday} · 오늘은 {sub}</>}
        action={<Segmented label="훈련 종류" value={tab} onChange={(value) => setHash(value === "run" ? "" : value)} options={TABS} />}
      />
      {tab === "run" ? <RunTab hash={hash} /> : tab === "gym" ? <GymTab /> : <DietTab />}
    </div>
  );
}
