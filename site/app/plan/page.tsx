// 내 플랜(⑱-3 · ⑱-4 · ⑱-16 · ⑱-18): 서랍 · 주간 판 · 내 폰 미리보기에서 블록을 넣고 옮겨요. 저장은 이 기기.
// 손님 · 회원 모두 같은 판(미리 보기 가림 없음 — 회원도 만들기 · 판을 써요, findings 4-1 P3).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { PlanBoard } from "./PlanBoard";
import "./plan.css";
import "@/components/plan-day/plan-day.css";

export const metadata: Metadata = pageMeta({
  title: "내 플랜",
  description: "달리기 · 걷기 · 준비 · 드릴 · 근력 · 마무리 블록을 끌어 놓아 일주일을 짜는 로봄 내 플랜 화면이에요. 고친 하루는 폰 미리보기에 바로 보여요.",
  path: "/plan/",
  index: false,
});

export default function PlanPage() {
  return (
    <AppShell active="plan" mainClassName="pd-main">
      <PlanBoard />
    </AppShell>
  );
}
