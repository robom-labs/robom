"use client";
// 목록이 아닌 곳과 이어 주기: 놓는 곳(폰 미리보기 그림 등) · 끄는 곳(서랍 카드). 같은 <DragBoard> 안에서 DragList 와 같이 돌아요.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { DragItem, Pos } from "@/lib/drag";
import { useDragBoard, type DropInfo } from "./DragBoard";

export type DropState = "idle" | "ok" | "over" | "no";

export type DropZoneOptions<T extends DragItem> = {
  /** 놓는 곳 id(판 안에서 하나, 목록 id 와 겹치지 않게). */
  id: string;
  accepts?: (item: T, from: string) => boolean;
  /** 놓으면: 넣을 자리를 돌려주면 판이 넣고 되돌리기까지 해요(index 를 Infinity 로 주면 끝). 직접 처리했으면 아무것도 안 돌려줌. */
  onDrop?: (info: DropInfo<T>) => Pos | null | void;
};

/** 놓는 곳. ref 를 붙이고 data-drop 으로 테두리를 밝혀요(ok = 받을 수 있음 · over = 위에 있음 · no = 못 받음). */
export function useDropZone<T extends DragItem>({ id, accepts, onDrop }: DropZoneOptions<T>) {
  const board = useDragBoard();
  const { registerZone } = board;
  const latest = useRef({ accepts, onDrop });
  useLayoutEffect(() => { latest.current = { accepts, onDrop }; });
  const [el, setEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!el) return;
    return registerZone(id, {
      el,
      accepts: (item, from) => latest.current.accepts?.(item as T, from) ?? true,
      onDrop: (info) => latest.current.onDrop?.(info as DropInfo<T>),
    });
  }, [el, id, registerZone]);

  const s = board.session;
  const state: DropState = !s ? "idle" : s.target?.kind === "zone" && s.target.zone === id ? (s.target.refusal ? "no" : "over") : s.ok.has(id) ? "ok" : "idle";
  return { ref: setEl, state, dropProps: { "data-drop": state === "idle" ? undefined : state } };
}

/** 끄는 곳(서랍 카드): 끌어서 DragList · 놓는 곳에 넣어요. 마우스는 카드 아무 데나, 손가락은 길게 눌러. 키보드는 카드의 ＋ 버튼으로. */
export function useDragSource<T extends DragItem>(source: string, item: T | (() => T)) {
  const { press } = useDragBoard();
  return {
    "data-drag-source": "",
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      const control = (e.target as HTMLElement).closest("button, a, input, select, textarea, [data-drag-ignore]");
      if (control && control !== e.currentTarget && e.currentTarget.contains(control)) return; // 카드 안 ＋ 버튼 등은 그대로 누름
      press(e, { kind: "source", source, item: typeof item === "function" ? (item as () => T)() : item }, e.currentTarget, { onHandle: true, canSwipe: false });
    },
  };
}
