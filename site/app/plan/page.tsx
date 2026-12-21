// 내 플랜: 내가 짜는 2주 달력이 먼저 열리는 훈련 화면. 러닝 · 근력 · 프로그램 탭도 같은 화면이에요. 저장은 이 기기.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainWeek } from "@/components/train-week/TrainWeek";
import { RACES, RACES_TODAY, upcomingRaces } from "@/data/races";
import { pageMeta } from "@/lib/seo";
import "@/components/train-week/parts/parts.css";
import "@/components/train-week/parts/run.css";
import "@/components/train-week/parts/gym.css";
import "@/components/train-week/pc/pc.css";
import "@/components/train-week/tablet/tablet.css";
import "@/components/train-week/mobile/mobile.css";
import "@/components/train-week/mobile/plan-v3.css";

export const metadata: Metadata = pageMeta({
  title: "내 플랜",
  description: "내 기록에 맞춰 이번 주와 다음 주 러닝 · 근력을 달력에 담고, 오늘 할 훈련을 바로 시작하는 로봄 내 플랜.",
  path: "/plan/",
  index: false,
});

const races = upcomingRaces(RACES, RACES_TODAY).map((race) => ({ id: race.id, name: race.name, date: race.date! }));

export default function PlanPage() {
  return (
    <AppShell active="plan" mainClassName="tw-main">
      <h1 className="sr-only" id="page-title">내 플랜</h1>
      <TrainWeek start="plan" races={races} />
    </AppShell>
  );
}
