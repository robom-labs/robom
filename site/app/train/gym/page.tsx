// 훈련 › 근력 운동(v2 틀 1차 진짜 주소 /train/gym/). 화면은 components/train/TrainScreen 하나, 탭만 다르다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainScreen } from "@/components/train/TrainScreen";
import { pageMeta } from "@/lib/seo";
import "../train.css";
import "@/components/plan-day/plan-day.css"; // 내 폰 미리보기(TrainPhone)가 쓰는 모양

export const metadata: Metadata = pageMeta({
  title: "근력 운동",
  description: "러너 근력 운동 · 부위별 그림과 동작. 로봄 훈련 화면 미리 보기.",
  path: "/train/gym/",
  index: false,
});

export default function TrainGymPage() {
  return (
    <AppShell active="gym" preview mainClassName="tr-main">
      <TrainScreen tab="gym" />
    </AppShell>
  );
}
