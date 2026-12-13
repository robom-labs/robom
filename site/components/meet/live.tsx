"use client";
// 모임·톡방 진짜 자료(16단계). 로그인 + 가입 마침 + 서버 값이 있는 빌드에서만 MemberGate 가 이 Provider 로 화면을 감싼다.
// 화면(MeetBoard·ChatBoard)은 useLiveMeet() 가 null 이면 지금 미리 보기 그대로, 값이 있으면 서버 자료로 같은 모양을 그린다.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  getMeetEligibility, getMyTempHistory, getMySanction, listMeetPlaces, listMeetups, listMessages, listMyRooms, listRoomMembers, listRooms,
  getRoomEvents, listRecentMeetups, listUnreadCounts, subscribeRoomMessages, touchRoom, type RecentMeetup, type LiveDb, type LiveMeetPlace, type LiveMeetup, type LiveMember, type LiveMessage, type LiveRoom,
  type MeetEligibility, type MyRoom, type MySanction, type RoomEvent, type TempLine,
} from "@/lib/live";
import { splitRegion } from "@/lib/live/view";
import { listRoomGroups, mergeOlder, olderCursor } from "@/lib/live/meet-v2";
import { ROOM_MIN_OLD, getRoomMin, roomReads, type RoomLast } from "@/lib/live/chat-list";

export type LiveMe = { id: string; nickname: string; regionKey: string | null; sido: string; city: string; label: string };

export type LiveMeetState = {
  db: LiveDb;
  me: LiveMe;
  status: "loading" | "ready" | "error";
  error: string | null;
  eligibility: MeetEligibility | null;
  sanction: MySanction | null;
  rooms: LiveRoom[];
  myRooms: MyRoom[];
  meetups: LiveMeetup[];
  places: LiveMeetPlace[];
  tempLines: TempLine[];
  /** 방 id → 안 읽은 톡 수(내 방만). */
  unread: Map<string, number>;
  /** 방 id → 마지막 말(내 방만 · 서버 list_room_groups 가 있을 때만, 없으면 빈 지도). */
  lastByRoom: Map<string, RoomLast>;
  /** 방이 열리는 최소 인원(서버 스위치 meet.room_min_members · 꺼짐 = 옛 3명). */
  roomMin: number;
  /** 지난 정모(출석 확인 · 칭찬). */
  recent: RecentMeetup[];
  refresh: () => Promise<void>;
  /** 방 목록만 가볍게(안 읽은 수 · 마지막 말). 톡방 목록이 보일 때 60초마다. */
  refreshRooms: () => Promise<void>;
};

const Ctx = createContext<LiveMeetState | null>(null);
export const useLiveMeet = () => useContext(Ctx);

/** 서버 창구가 붙는 빌드인가 — 작은 조각 live-db.ts 에 있다(모든 쪽에 실리는 곳은 그쪽을 부른다). */
export { useLiveDb } from "./live-db";

export function LiveMeetProvider({ db, user, children }: { db: LiveDb; user: { id: string; nickname: string | null; regionLabel: string | null }; children: ReactNode }) {
  const me = useMemo<LiveMe>(() => {
    const region = user.regionLabel ? splitRegion(user.regionLabel) : null;
    return { id: user.id, nickname: user.nickname ?? "러너", regionKey: user.regionLabel, sido: region?.sido ?? "서울", city: region?.city ?? "", label: user.regionLabel ?? "동네 미정" };
  }, [user.id, user.nickname, user.regionLabel]);
  type Data = Omit<LiveMeetState, "db" | "me" | "refresh" | "refreshRooms">;
  const [state, setState] = useState<Data>({ status: "loading", error: null, eligibility: null, sanction: null, rooms: [], myRooms: [], meetups: [], places: [], tempLines: [], unread: new Map(), lastByRoom: new Map(), roomMin: ROOM_MIN_OLD, recent: [] });

  /** 안 읽은 수 · 마지막 말: 서버 list_room_groups 한 번(v2). 그 함수가 아직 없거나 내 방이 안 오면 옛 길(방마다 세기, 10개까지). */
  const fetchReads = useCallback(async (myRooms: MyRoom[]): Promise<{ unread: Map<string, number>; lastByRoom: Map<string, RoomLast> }> => {
    const groups = await listRoomGroups(db, me.regionKey);
    if (groups.ok && (groups.data.mine.length > 0 || myRooms.length === 0)) {
      const reads = roomReads(groups.data);
      return { unread: reads.unread, lastByRoom: reads.last };
    }
    return { unread: await listUnreadCounts(db, me.id, myRooms), lastByRoom: new Map() };
  }, [db, me.id, me.regionKey]);

  const fetchAll = useCallback(async (): Promise<Data | { status: "error"; error: string }> => {
    const [eligibility, myRooms, rooms, meetups, places, temps, sanction, recent, roomMin] = await Promise.all([
      getMeetEligibility(db),
      listMyRooms(db, me.id),
      listRooms(db),
      listMeetups(db, { userId: me.id, limit: 200 }),
      listMeetPlaces(db, { regionCode: me.regionKey, limit: 100 }),
      getMyTempHistory(db, { limit: 20 }),
      getMySanction(db, me.id),
      listRecentMeetups(db, me.id),
      getRoomMin(db),
    ]);
    const reads = myRooms.ok ? await fetchReads(myRooms.data) : { unread: new Map<string, number>(), lastByRoom: new Map<string, RoomLast>() };
    if (!eligibility.ok) return { status: "error", error: eligibility.error.text };
    return {
      status: "ready",
      error: null,
      eligibility: eligibility.data,
      sanction: sanction.ok ? sanction.data : null,
      // 만 19세 미만은 서버가 방·정모를 주지 않는다(RLS). 실패한 칸은 빈 목록으로.
      myRooms: myRooms.ok ? myRooms.data : [],
      rooms: rooms.ok ? rooms.data : [],
      meetups: meetups.ok ? meetups.data : [],
      places: places.ok ? places.data : [],
      tempLines: temps.ok ? temps.data : [],
      unread: reads.unread,
      lastByRoom: reads.lastByRoom,
      roomMin,
      recent: recent.ok ? recent.data : [],
    };
  }, [db, me.id, me.regionKey, fetchReads]);
  const apply = useCallback((next: Awaited<ReturnType<typeof fetchAll>>) => {
    setState((prev) => ("eligibility" in next ? next : { ...prev, status: "error", error: next.error }));
  }, []);
  const refresh = useCallback(async () => { apply(await fetchAll()); }, [apply, fetchAll]);
  const myRoomsNow = state.myRooms;
  const refreshRooms = useCallback(async () => {
    const reads = await fetchReads(myRoomsNow);
    setState((prev) => (prev.status === "ready" ? { ...prev, ...reads } : prev));
  }, [fetchReads, myRoomsNow]);

  useEffect(() => {
    let alive = true;
    void fetchAll().then((next) => { if (alive) apply(next); });
    return () => { alive = false; };
  }, [fetchAll, apply]);

  const value = useMemo<LiveMeetState>(() => ({ db, me, refresh, refreshRooms, ...state }), [db, me, refresh, refreshRooms, state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export type LiveRoomData = {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  messages: LiveMessage[];
  members: LiveMember[];
  events: RoomEvent[];
  names: Map<string, string>;
  /** Realtime 연결 상태(SUBSCRIBED 가 아니면 "끊김" 표시). */
  realtime: string;
  add: (message: LiveMessage) => void;
  reload: () => Promise<void>;
  /** 더 오래된 말이 서버에 있을 수 있나(지난번에 꽉 차게 받았나). */
  hasOlder: boolean;
  olderBusy: boolean;
  /** [이전 말 더 보기]: 가진 말 중 가장 오래된 것보다 앞의 말 PAGE 개. 새로 붙은 개수를 돌려준다. */
  loadOlder: () => Promise<number>;
};

/** 처음 받는 말 수 · [이전 말 더 보기] 한 번에 더 받는 수(3-1 용량: 처음 적게 · 위로 50개씩). */
export const ROOM_PAGE = 50;

/** 고른 방 하나(멤버일 때만 대화·멤버·방 알림을 읽고 새 말을 실시간으로 받는다). */
export function useLiveRoom(live: LiveMeetState | null, roomId: string | null, joined: boolean): LiveRoomData {
  type Loaded = { roomId: string; ok: boolean; error: string | null; messages: LiveMessage[]; members: LiveMember[]; events: RoomEvent[]; more: boolean };
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [realtime, setRealtime] = useState<{ roomId: string; status: string } | null>(null);
  const db = live?.db ?? null;
  const active = db && roomId && joined ? roomId : null;

  const fetchRoom = useCallback(async (target: string): Promise<Loaded> => {
    const [msgs, mems, evs] = await Promise.all([listMessages(db!, target, { limit: ROOM_PAGE }), listRoomMembers(db!, target), getRoomEvents(db!, target, 30)]);
    if (msgs.ok) void touchRoom(db!, target);
    return { roomId: target, ok: msgs.ok, error: msgs.ok ? null : msgs.error.text, messages: msgs.ok ? msgs.data : [], members: mems.ok ? mems.data : [], events: evs.ok ? evs.data : [], more: msgs.ok && msgs.data.length >= ROOM_PAGE };
  }, [db]);

  const reload = useCallback(async () => { if (active) setLoaded(await fetchRoom(active)); }, [active, fetchRoom]);

  useEffect(() => {
    if (!active || !db) return;
    let alive = true;
    void fetchRoom(active).then((next) => { if (alive) setLoaded(next); });
    const stop = subscribeRoomMessages(db, active, (message) => {
      setLoaded((prev) => (prev && prev.roomId === active && !prev.messages.some((item) => item.id === message.id) ? { ...prev, messages: [...prev.messages, message] } : prev));
    }, (status) => setRealtime({ roomId: active, status }));
    return () => { alive = false; stop(); };
  }, [active, db, fetchRoom]);

  const mine = loaded && active && loaded.roomId === active ? loaded : null;
  const messages = useMemo(() => mine?.messages ?? [], [mine]);
  const members = useMemo(() => mine?.members ?? [], [mine]);
  const events = useMemo(() => mine?.events ?? [], [mine]);
  const names = useMemo(() => {
    const map = new Map(members.map((member) => [member.userId, member.nickname]));
    if (live) map.set(live.me.id, live.me.nickname);
    return map;
  }, [members, live]);
  const add = useCallback((message: LiveMessage) => {
    setLoaded((prev) => (prev && prev.roomId === message.roomId && !prev.messages.some((item) => item.id === message.id) ? { ...prev, messages: [...prev.messages, message] } : prev));
  }, []);
  const [olderBusy, setOlderBusy] = useState(false);
  const loadOlder = useCallback(async () => {
    if (!db || !mine || !mine.more || olderBusy) return 0;
    const before = olderCursor(mine.messages);
    if (!before) return 0;
    const target = mine.roomId;
    setOlderBusy(true);
    const older = await listMessages(db, target, { before, limit: ROOM_PAGE });
    setOlderBusy(false);
    if (!older.ok) return 0;
    const have = new Set(mine.messages.map((message) => message.id));
    const added = older.data.filter((message) => !have.has(message.id)).length;
    setLoaded((prev) => (prev && prev.roomId === target ? { ...prev, messages: mergeOlder(older.data, prev.messages), more: older.data.length >= ROOM_PAGE } : prev));
    return added;
  }, [db, mine, olderBusy]);
  const status: LiveRoomData["status"] = !active ? "idle" : !mine ? "loading" : mine.ok ? "ready" : "error";
  return { status, error: mine?.error ?? null, messages, members, events, names, realtime: realtime && realtime.roomId === active ? realtime.status : "", add, reload, hasOlder: Boolean(mine?.more), olderBusy, loadOlder };
}
