// 오늘(24판 PcToday·Main, LAYOUT_MAP §1). 날씨·러닝 점수는 고른 동네의 진짜 예보, 훈련·플랜은 예시 러너(미리 보기).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { TodayV3 } from "./TodayV3";
import "./today.css";
import "./today-v3.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).

export const metadata: Metadata = pageMeta({
  title: "오늘",
  description: "내 동네의 비 소식, 지금 러닝 점수와 하루 24시간 달리기 좋은 시간, 체감 온도에 맞춘 옷차림을 진짜 예보로 보여 주는 로봄 오늘 화면이에요.",
  path: "/today/",
  index: false,
});

export default function TodayPage() {
  return (
    <AppShell active="today" preview termsNotice>
      <TodayV3 />
    </AppShell>
  );
}
