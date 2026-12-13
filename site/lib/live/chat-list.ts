// 대개편 v2 8 모임·톡방 1차 — 톡방 목록 자료(마지막 말 · 안 읽은 수)와 "방이 열리는 최소 인원" 스위치를 화면이 읽는 창구.
// 서버 이름·모양은 13 서버 2차(20261211090100_v2s_meet_core.sql)와 같다: 스위치 feature_flags `meet.room_min_members`
// (꺼짐 = 옛 3명, 켜짐 = payload.min 을 1~3 으로 · 없으면 1 — runningbom_private.room_min_members() 와 같은 계산), 목록은 list_room_groups.
// 숫자는 서버 값만 쓴다. 못 읽으면 옛 규칙(3명)으로 둔다(지어낸 숫자 금지).
import type { LiveDb } from "./db";
import { LIVE_TABLE } from "./api";
import type { RoomGroups } from "./meet-v2";

/** 스위치 이름(서버 feature_flags.key). */
export const ROOM_MIN_FLAG = "meet.room_min_members";
/** 스위치가 꺼졌거나 못 읽을 때의 옛 규칙(v24_meet_safety: 3명이 모여야 대화). */
export const ROOM_MIN_OLD = 3;

/** feature_flags 한 줄 → 방이 열리는 최소 인원. 서버 room_min_members() 와 같은 계산. */
export function roomMinOf(row: { enabled?: unknown; payload?: unknown } | null | undefined): number {
  if (!row || row.enabled !== true) return ROOM_MIN_OLD;
  const raw = row.payload && typeof row.payload === "object" ? (row.payload as Record<string, unknown>).min : undefined;
  const text = raw === null || raw === undefined ? "" : String(raw);
  const min = /^[0-9]{1,2}$/.test(text) ? Number(text) : 1;
  return Math.min(ROOM_MIN_OLD, Math.max(1, min));
}

/** 서버 스위치를 한 번 읽는다(누구나 읽기 · 손님도). 실패하면 옛 3명. */
export async function getRoomMin(db: LiveDb): Promise<number> {
  try {
    const { data, error } = await db.query<Record<string, unknown>>(LIVE_TABLE.featureFlags, { select: "key,enabled,payload", filters: [{ col: "key", op: "eq", value: ROOM_MIN_FLAG }], limit: 1 });
    if (error) return ROOM_MIN_OLD;
    return roomMinOf(data?.[0] ?? null);
  } catch {
    return ROOM_MIN_OLD;
  }
}

/** 방 목록 한 줄의 마지막 말(내 방만). sender 는 닉네임. */
export type RoomLast = { body: string; sender: string | null; at: string };

/** list_room_groups 결과 → 내 방의 안 읽은 수 · 마지막 말. 서버가 그 함수를 아직 모르면(운영 적용 전) 화면은 옛 길을 쓴다. */
export function roomReads(groups: RoomGroups): { unread: Map<string, number>; last: Map<string, RoomLast> } {
  const unread = new Map<string, number>();
  const last = new Map<string, RoomLast>();
  for (const key of ["mine", "dong", "meetup_race", "topic"] as const) {
    for (const line of groups[key]) {
      if (!line.roomId || !line.joined) continue;
      if (!unread.has(line.roomId)) unread.set(line.roomId, line.unread ?? 0);
      if (line.last && !last.has(line.roomId)) last.set(line.roomId, line.last);
    }
  }
  return { unread, last };
}

const KST = 9 * 3_600_000;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"] as const;
const dayNo = (ms: number) => Math.floor((ms + KST) / 86_400_000);

/** 목록 오른쪽 작은 시각(카톡처럼): 오늘 "오전 7:05" · 어제 "어제" · 6일 안 "월" · 그 전 "12월 3일". */
export function listTime(iso: string, now = new Date()): string {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return "";
  const diff = dayNo(now.getTime()) - dayNo(at);
  const kst = new Date(at + KST);
  if (diff <= 0) {
    const hour = kst.getUTCHours();
    return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
  }
  if (diff === 1) return "어제";
  if (diff < 7) return WEEK[kst.getUTCDay()];
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}

/** 마지막 말 → 목록 한 줄(내가 보낸 말은 "나"). */
export function lastLine(last: RoomLast, myNickname: string | null, now = new Date()): { who: string; text: string; time: string } {
  const who = last.sender === null ? "" : myNickname !== null && last.sender === myNickname ? "나" : last.sender;
  // 이모티콘만 보낸 말은 글이 비어 있다.
  return { who, text: last.body.trim() || "이모티콘", time: listTime(last.at, now) };
}
