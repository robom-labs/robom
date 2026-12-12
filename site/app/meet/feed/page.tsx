// 모임 › 피드(v2 틀 1차 진짜 주소 /meet/feed/). 화면은 정모와 같은 MeetBoard, 보기만 피드.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { MeetBoard } from "../MeetBoard";
import "../meet.css";

export const metadata: Metadata = pageMeta({
  title: "모임 · 피드",
  description: "내 동네 러너들의 달리기 기록과 응원을 가까운 순으로 보는 로봄 모임 피드 미리 보기예요.",
  path: "/meet/feed/",
  index: false,
});

export default function MeetFeedPage() {
  return (
    <AppShell active="feed" preview>
      <MeetBoard view="feed" />
    </AppShell>
  );
}
