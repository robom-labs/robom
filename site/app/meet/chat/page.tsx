// 톡방 목록(§55, 카톡 채팅 목록처럼): 내 톡방 · 방 찾기(내 위치 기준) · 방 만들기. 방을 누르면 방 창(/meet/chat/room/)이 따로 뜬다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { TalkDock } from "@/components/talk/TalkDock";
import { ChatBoard } from "./ChatBoard";
import "../meet.css";
import "../meet-v3.css";
import "./chat.css";

export const metadata: Metadata = pageMeta({
  title: "톡방",
  description: "내 주변 러너 톡방을 찾고, 방마다 따로 뜨는 창에서 이야기를 나누는 로봄 톡방이에요. 나쁜 말 거르기와 전화번호 가림이 함께 돌아가요.",
  path: "/meet/chat/",
  index: false,
});

export default function ChatPage() {
  return (
    <AppShell active="chat" preview>
      <ChatBoard />
      <TalkDock />
    </AppShell>
  );
}
