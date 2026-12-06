// 기록(24판 PcHistory·History, LAYOUT_MAP §2). 예시 러너 피리의 기록으로 보여 주는 미리 보기다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { LogScreen } from "./LogScreen";
import "./log.css";

export const metadata: Metadata = pageMeta({
  title: "기록",
  description: "이번 달 거리와 1년 히트맵, 주마다 묶은 달리기 기록, 1km 구간과 페이스 흐름 분석을 큰 화면으로 보는 로봄 기록 화면 미리 보기예요.",
  path: "/log/",
  index: false,
});

export default function LogPage() {
  return (
    <AppShell active="log" preview>
      <LogScreen />
    </AppShell>
  );
}
