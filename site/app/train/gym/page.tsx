// 훈련 › 헬스(v2 틀 1차 진짜 주소 /train/gym/ · 64-7: 몸 지도 · 루틴 · 프로그램). 메뉴 칸은 근력(/train/strength/)이 켜진다.
// 화면은 components/train/TrainScreen 하나, 탭만 다르다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { TrainScreen } from "@/components/train/TrainScreen";
import { pageMeta } from "@/lib/seo";
import "../train.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).
import "@/components/plan-day/plan-day.css"; // 내 폰 미리보기(TrainPhone)가 쓰는 모양

export const metadata: Metadata = pageMeta({
  title: "헬스",
  description: "러너 헬스 · 부위별 그림과 동작 · 루틴. 로봄 훈련 화면 미리 보기.",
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
