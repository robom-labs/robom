// ⑲ 게시판 목록(62-6). 서버 스위치 board.enabled · 사이트 설정이 꺼져 있으면 "준비 중"만(가짜 동작 없음). 검색 노출 안 함.
import type { Metadata } from "next";
import { BoardList } from "@/components/board/BoardList";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import "@/components/board/board.css";
import "@/components/board/runcard.css";

export const metadata: Metadata = pageMeta({
  title: "게시판",
  description: "러닝 질문 · 잡담 · 훈련 · 장비 · 대회 이야기를 나누는 로봄 게시판이에요.",
  path: "/board/",
  index: false,
});

export default function BoardPage() {
  return (
    <AppShell active="board">
      <BoardList />
    </AppShell>
  );
}
