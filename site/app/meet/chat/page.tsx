// 톡방: 내 방 목록 · 대화 · 방 정보(다음 정모·규칙·멤버 러닝 온도·신고·나가기). 미리 보기(예시 대화, 지어낸 닉네임)다.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import { ChatBoard } from "./ChatBoard";
import "../meet.css";
import "./chat.css";

export const metadata: Metadata = pageMeta({
  title: "톡방",
  description: "동네 러너 톡방에서 다음 정모를 확인하고 이야기를 나누는 로봄 톡방 화면 미리 보기예요. 나쁜 말 거르기와 전화번호 가림이 함께 돌아가요.",
  path: "/meet/chat/",
  index: false,
});

export default function ChatPage() {
  return (
    <AppShell active="meet" preview bleed>
      <ChatBoard />
    </AppShell>
  );
}
