// 훈련(24판 PcTrain·Train, LAYOUT_MAP §4): 러닝 훈련법 40가지 · 헬스 · 식단. 훈련법은 누구나 보는 공개 지식,
// 오늘 플랜·내 훈련·예시 페이스는 예시 러너 피리(미리 보기)다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainScreen } from "@/components/train/TrainScreen";
import { WORKOUT_LIBRARY } from "@/data/train-library";
import { pageMeta } from "@/lib/seo";
import "./train.css";

export const metadata: Metadata = pageMeta({
  title: "훈련",
  description: `이지런·템포런·야소 800·크루즈 인터벌까지 러닝 훈련법 ${WORKOUT_LIBRARY.length}가지를 목적·시간·난이도·장소로 골라 구조 그림과 예시 페이스로 보여 주는 로봄 훈련 화면이에요. 러너 헬스와 롱런 날 식단도 함께 있어요.`,
  path: "/train/",
  index: false,
});

export default function TrainPage() {
  return (
    <AppShell active="train" preview>
      <TrainScreen />
    </AppShell>
  );
}
