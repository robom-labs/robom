// 훈련(24판 PcTrain·Train, LAYOUT_MAP §4): 러닝 훈련법 40가지 · 헬스 · 식단. 훈련법은 누구나 보는 공개 지식,
// 오늘 플랜·내 훈련·예시 페이스는 예시 러너 피리(미리 보기)다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainScreen } from "@/components/train/TrainScreen";
import { WORKOUT_LIBRARY } from "@/data/train-library";
import { pageMeta } from "@/lib/seo";
import "./train.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).
import "@/components/plan-day/plan-day.css"; // 내 폰 미리보기(TrainPhone)가 쓰는 모양

export const metadata: Metadata = pageMeta({
  title: "훈련",
  description: `러닝 훈련법 ${WORKOUT_LIBRARY.length}가지(이지런·템포런·야소 800·크루즈 인터벌) · 목적·시간·난이도·장소로 고르기 · 구조 그림과 예시 페이스 · 러너 헬스 · 롱런 날 식단. 로봄 훈련 화면 미리 보기.`,
  path: "/train/",
  index: false,
});

export default function TrainPage() {
  return (
    <AppShell active="train" preview mainClassName="tr-main">
      <TrainScreen />
    </AppShell>
  );
}
