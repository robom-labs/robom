// ⑲ 게시판 글쓰기(62-6): 말머리 → 제목 → 본문 · 쓰던 글 저장 · ?id= 면 내 글 고치기. 검색 노출 안 함.
import type { Metadata } from "next";
import { BoardWrite } from "@/components/board/BoardWrite";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import "@/components/board/board.css";
import "@/components/board/runcard.css";

export const metadata: Metadata = pageMeta({
  title: "게시판 글쓰기",
  description: "로봄 게시판에 글을 써요.",
  path: "/board/write/",
  index: false,
});

export default function BoardWritePage() {
  return (
    <AppShell active="board">
      <BoardWrite />
    </AppShell>
  );
}
