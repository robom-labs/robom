// 톡방 방 창(REVISION §55): 카톡처럼 방 하나만 꽉 찬 창. PC는 톡방 목록에서 따로 뜨는 작은 창(420×760), 폰은 같은 탭 화면 전체.
// 공통 틀(왼쪽 메뉴·윗줄·아래 탭) 없이 대화만. 방은 주소 ?room=<id> 로 고른다(정적 사이트). 회원이면 MemberGate 가 서버 자료·실시간으로 바꾼다.
import type { Metadata } from "next";
import "@/components/auth/auth.css";
import { MemberGate } from "@/components/auth/MemberGate";
import { ShellOverlays } from "@/components/shell/ShellOverlays";
import { pageMeta } from "@/lib/seo";
import { ChatBoard } from "../ChatBoard";
import "../../meet.css";
import "../../meet-v3.css";
import "../chat.css";

export const metadata: Metadata = pageMeta({
  title: "톡방 대화",
  description: "로봄 톡방 대화 창이에요. 나쁜 말 거르기와 전화번호 가림이 함께 돌아가요.",
  path: "/meet/chat/room/",
  index: false,
});

export default function ChatRoomPage() {
  return (
    <div className="mc-winpage">
      <main id="main" className="mc-winmain">
        <MemberGate page="meet"><ChatBoard mode="room" /></MemberGate>
      </main>
      <ShellOverlays active="meet" />
    </div>
  );
}
