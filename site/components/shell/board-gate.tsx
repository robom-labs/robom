"use client";
// 메뉴 칸 gate(⑲ 게시판): 판정은 lib/live/board-site 한 곳. 첫 그림 · 서버 렌더 = 숨김, 브라우저가 붙은 뒤 서버 스위치를 한 번 묻고 켜짐이면 보임.
// 무거운 서버 창구(lib/live/board · mode)는 gate 칸이 있을 때만 나중에 불러온다(모든 쪽에 실리는 틀을 가볍게).
import { useEffect, useSyncExternalStore } from "react";
import { A, type AProps } from "@/components/ui/A";
import { boardMenuCheck, boardMenuServerSnapshot, boardMenuSnapshot, subscribeBoardMenu, type BoardGateName } from "@/lib/live/board-site";

const askServer = async () => {
  const [{ getLiveDb }, { boardOn }] = await Promise.all([import("@/lib/live/mode"), import("@/lib/live/board")]);
  return boardOn(await getLiveDb());
};

/** gate 칸을 지금 보여도 되나(gate 없으면 늘 true). */
export function useGateOpen(gate: BoardGateName | undefined): boolean {
  const open = useSyncExternalStore(subscribeBoardMenu, boardMenuSnapshot, boardMenuServerSnapshot);
  useEffect(() => { if (gate) boardMenuCheck(askServer); }, [gate]);
  return !gate || open;
}

/** gate 가 닫혀 있으면 아무것도 그리지 않는 링크. */
export function GatedLink({ gate, ...props }: AProps & { gate?: BoardGateName }) {
  return useGateOpen(gate) ? <A {...props} /> : null;
}
