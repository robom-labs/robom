// 기록(⑱-7 판 Sync): 이 기기의 기록 — 수기 · 파일 · 로봄 타이머 · 앱. 겹친 타이머 + 워치는 카드 하나.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { LogSync } from "./LogSync";
import "./sync.css";
import "@/components/train-week/mobile/plan-v3.css";
import "./log-v3.css";

export const metadata: Metadata = pageMeta({
  title: "기록",
  description: "걷기 · 달리기 · 근력 기록을 한 번에 적고, GPX · TCX · FIT 파일을 불러와요. 타이머와 워치 기록이 겹치면 하나로 합쳐요.",
  path: "/log/",
  index: false,
});

export default function LogPage() {
  return (
    <AppShell active="log" preview>
      <LogSync />
    </AppShell>
  );
}
