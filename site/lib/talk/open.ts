// 방 열기 한 곳(⑱-19): 폰이 아니면 화면 아래 톡 창으로(보던 화면 그대로), 폰은 열린 방 칩에 더하고 방 창(같은 탭)으로.
import { openRoomWindow } from "@/lib/meet-room-window";
import { openTalk } from "./store";

/** 톡 창을 쓰는 너비(폰 = 768 아래는 방 창). */
export const TALK_DOCK_MIN = 768;

export function openRoomTalk(roomId: string) {
  if (typeof window === "undefined" || !roomId) return;
  openTalk(roomId);
  if (window.innerWidth < TALK_DOCK_MIN) openRoomWindow(roomId);
}
