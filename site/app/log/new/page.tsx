// 기록 넣기(⑱-7 [+ 기록]): 달리기 · 걷기 · 근력 → 날짜 · 시간 · 거리(선택, 몇 바퀴) · 느낌. 이 기기에 저장해요.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { LogNew } from "./LogNew";
import "../sync.css";

export const metadata: Metadata = pageMeta({
  title: "기록 넣기",
  description: "달리기 · 걷기 · 근력을 날짜 · 시간 · 거리 · 느낌으로 적어요.",
  path: "/log/new/",
  index: false,
});

export default function LogNewPage() {
  return (
    <AppShell active="log" preview>
      <LogNew />
    </AppShell>
  );
}
