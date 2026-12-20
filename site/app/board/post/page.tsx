// ⑲ 게시판 글(62-6). 글 id 는 주소 ?id= (정적 사이트 — 톡방 ?room= 과 같은 방식). 검색 노출 안 함.
import type { Metadata } from "next";
import { BoardPost } from "@/components/board/BoardPost";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import "@/components/board/board.css";
import "@/components/board/runcard.css";

export const metadata: Metadata = pageMeta({
  title: "게시판 글",
  description: "로봄 게시판 글과 댓글이에요.",
  path: "/board/post/",
  index: false,
});

export default function BoardPostPage() {
  return (
    <AppShell active="board" mainClassName="bd-page-post">
      <BoardPost />
    </AppShell>
  );
}
