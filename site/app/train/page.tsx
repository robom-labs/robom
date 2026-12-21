// 훈련: 오늘 시간에 맞춘 러닝이 먼저 열리는 훈련 화면. 내 플랜 · 근력 · 프로그램 탭도 같은 화면이에요. 저장은 이 기기.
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
  title: "훈련",
  description: "오늘 시간과 내 기록에 맞춘 이지런 · 지속주 · 인터벌 · LSD, 러너 근력, 5K부터 풀코스까지 프로그램. 로봄 훈련.",
  path: "/train/",
  index: false,
});

const races = upcomingRaces(RACES, RACES_TODAY).map((race) => ({ id: race.id, name: race.name, date: race.date! }));

export default function TrainPage() {
  return (
    <AppShell active="train" mainClassName="tw-main">
      <h1 className="sr-only" id="page-title">훈련</h1>
      <TrainWeek start="run" races={races} />
    </AppShell>
  );
}
