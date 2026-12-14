// 모임: 이번 주 내 동네에서 같이 뛸 정모를 찾는다(미리 보기 · 예시 러너 피리, 서울 마포구). 장소만 진짜 공공 장소다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { TalkDock } from "@/components/talk/TalkDock";
import { MeetBoard } from "./MeetBoard";
import "./meet.css";
import "./find.css";

export const metadata: Metadata = pageMeta({
  title: "모임 · 동네 정모",
  description: "내 동네 정모를 먼저, 가까운 구와 전국 시·도 정모를 이어서 보고 참석을 정하는 로봄 모임 화면 미리 보기예요.",
  path: "/meet/",
  index: false,
});

export default function MeetPage() {
  return (
    <AppShell active="meet" preview>
      <MeetBoard />
      <TalkDock />
    </AppShell>
  );
}
