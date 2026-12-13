"use client";
// 방이 열리는 최소 인원(서버 스위치 meet.room_min_members)을 화면이 읽는 훅. 회원은 LiveMeetProvider 가 읽은 값,
// 손님은 같은 스위치를 한 번 읽는다(누구나 읽기). 서버가 없는 빌드 · 못 읽음 = 옛 3명.
import { useEffect, useState } from "react";
import { useLiveDb } from "./live-db";
import { ROOM_MIN_OLD, getRoomMin } from "@/lib/live/chat-list";
import type { LiveDb } from "@/lib/live";

let cache: { db: LiveDb; value: Promise<number> } | null = null;

/** liveMin = 회원 화면이면 그 값(LiveMeetState.roomMin), 손님이면 null. */
export function useRoomMin(liveMin: number | null): number {
  const db = useLiveDb();
  const [guestMin, setGuestMin] = useState<number | null>(null);
  useEffect(() => {
    if (liveMin !== null || !db) return;
    if (!cache || cache.db !== db) cache = { db, value: getRoomMin(db) };
    let alive = true;
    void cache.value.then((value) => { if (alive) setGuestMin(value); });
    return () => { alive = false; };
  }, [db, liveMin]);
  return liveMin ?? guestMin ?? ROOM_MIN_OLD;
}
