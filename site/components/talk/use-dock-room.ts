"use client";
// 톡 창 하나의 서버 자료(⑱-19 무게): 펼친 창만 실시간으로 받는다(subscribeWhileVisible — 화면이 숨으면 끊고 다시 보이면 놓친 말 다시 받기).
// 접힌 띠 · ＋N 묶음은 아무것도 받지 않는다(숫자는 방 목록 60초 한 번 — lib/talk/poll). 접어도 받은 말은 들고 있어 다시 펼치면 바로 보이고, 그 사이 말만 다시 받는다.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listMessages, listRoomMembers, sendChat, subscribeRoomMessages, touchRoom, type LiveMember, type LiveMessage, type LiveResult, type SentMessage } from "@/lib/live";
import { subscribeWhileVisible } from "@/lib/live/meet-v2";
import type { LiveMeetState } from "@/components/meet/live";

/** 처음 받는 말 수(작은 창 · 3-1 용량). */
export const DOCK_PAGE = 30;

export type DockRoomData = {
  status: "idle" | "loading" | "ready" | "error";
  messages: LiveMessage[];
  members: LiveMember[];
  names: Map<string, string>;
  /** 실시간 상태(SUBSCRIBED 가 아니면 끊김). 접힌 창은 "". */
  realtime: string;
  send: (body: string) => Promise<LiveResult<SentMessage>>;
};

export function useDockRoom(live: LiveMeetState | null, roomId: string, active: boolean): DockRoomData {
  const db = live?.db ?? null;
  const on = Boolean(db && active);
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [members, setMembers] = useState<LiveMember[] | null>(null);
  const [status, setStatus] = useState<DockRoomData["status"]>("idle");
  const [realtime, setRealtime] = useState("");
  const membersAsked = useRef(false);

  const add = useCallback((message: LiveMessage) => {
    setMessages((prev) => (prev.some((item) => item.id === message.id) ? prev : [...prev, message]));
  }, []);
  const load = useCallback(async () => {
    if (!db) return;
    const result = await listMessages(db, roomId, { limit: DOCK_PAGE });
    if (!result.ok) { setStatus("error"); return; }
    setMessages((prev) => {
      const have = new Map(prev.map((item) => [item.id, item]));
      for (const item of result.data) have.set(item.id, item);
      return [...have.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).slice(-DOCK_PAGE * 2);
    });
    setStatus("ready");
    void touchRoom(db, roomId);
  }, [db, roomId]);

  useEffect(() => {
    if (!on || !db) return;
    queueMicrotask(() => { void load(); });
    if (!membersAsked.current) {
      membersAsked.current = true;
      void listRoomMembers(db, roomId).then((result) => { if (result.ok) setMembers(result.data); });
    }
    return subscribeWhileVisible(document, () => subscribeRoomMessages(db, roomId, add, setRealtime), () => { void load(); });
  }, [on, db, roomId, add, load]);

  const names = useMemo(() => {
    const map = new Map((members ?? []).map((member) => [member.userId, member.nickname]));
    if (live) map.set(live.me.id, live.me.nickname);
    return map;
  }, [members, live]);

  const send = useCallback(async (body: string): Promise<LiveResult<SentMessage>> => {
    if (!db || !live) return { ok: false, error: { code: "NETWORK", text: "연결 확인" } };
    const result = await sendChat(db, roomId, body);
    if (result.ok) add({ id: result.data.id, roomId, senderId: live.me.id, body: result.data.body, stickerId: null, masked: result.data.masked, maskKinds: result.data.maskKinds, createdAt: new Date().toISOString() });
    return result;
  }, [db, live, roomId, add]);

  return { status: on && status === "idle" ? "loading" : status, messages, members: members ?? [], names, realtime: on ? realtime : "", send };
}
