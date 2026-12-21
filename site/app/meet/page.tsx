// 모임: 이번 주 내 동네에서 같이 뛸 정모를 찾는다(미리 보기 · 예시 러너 피리, 서울 마포구). 장소만 진짜 공공 장소다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { TalkDock } from "@/components/talk/TalkDock";
import { MeetBoard } from "./MeetBoard";
import "./meet.css";
import "./find.css";
import "./meet-v3.css";
import "@/components/train-week/mobile/plan-v3.css";

export const metadata: Metadata = pageMeta({
  title: "모임 · 동네 정모",
  description: "내 동네 정모를 먼저, 가까운 구와 전국 시·도 정모를 이어서 보고 참석을 정하는 로봄 모임 화면 미리 보기예요.",
  path: "/meet/",
  index: false,
});

// /meet/?mine=1(내 정모)은 같은 정적 HTML 이라 첫 그림 전에 <html data-meet-mine="1"> 을 단다 → meet.css 가 붙기 전 제목을 "내 정모"로(바뀌는 글 0 · 높이 같음).
// 붙은 뒤 MeetBoard 가 이 표시를 지우고 React 가 그린다.
const MINE_FLAG = `try{if(new URLSearchParams(location.search).get("mine")==="1")document.documentElement.dataset.meetMine="1"}catch(e){}`;

export default function MeetPage() {
  return (
    <AppShell active="meet" preview>
      <script dangerouslySetInnerHTML={{ __html: MINE_FLAG }} />
      <MeetBoard />
      <TalkDock />
    </AppShell>
  );
}
