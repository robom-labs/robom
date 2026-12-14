// 훈련 › 근력(v2 틀 1차 진짜 주소 /train/strength/ · 21-W1 ㉑ 키트). 화면은 components/train/TrainScreen 하나, 탭만 다르다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainScreen } from "@/components/train/TrainScreen";
import { pageMeta } from "@/lib/seo";
import "../train.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).
import "@/components/plan-day/plan-day.css"; // 내 폰 미리보기(TrainPhone)가 쓰는 모양

export const metadata: Metadata = pageMeta({
  title: "근력",
  description: "러너 근력 · 자리와 도구에 맞춘 맨몸 · 밴드 동작. 로봄 훈련 화면 미리 보기.",
  path: "/train/strength/",
  index: false,
});

export default function TrainStrengthPage() {
  return (
    <AppShell active="gym" preview mainClassName="tr-main">
      <TrainScreen tab="strength" />
    </AppShell>
  );
}
