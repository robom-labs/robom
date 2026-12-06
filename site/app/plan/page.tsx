// 플랜(미리 보기): 예시 러너 피리의 "10K 50분 깨기" 10주 플랜. LAYOUT_MAP "5. 플랜" · 보드 PcPlan.
// 주 버튼은 오른쪽 고른 날의 "휴대폰으로 보내기"(플랜이 없을 때는 머리줄 "맞춤 플랜 만들기").
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { PlanScreen } from "./PlanScreen";
import "./plan.css";

export const metadata: Metadata = pageMeta({
  title: "플랜",
  description: "목표에 맞춘 10주 플랜을 달력·주간 거리·오늘 훈련으로 한눈에 보는 로봄 플랜 화면이에요. 예시 러너의 10K 50분 깨기 플랜을 미리 보여 줘요.",
  path: "/plan/",
  index: false,
});

export default function PlanPage() {
  return (
    <AppShell active="plan" preview>
      <PlanScreen />
    </AppShell>
  );
}
