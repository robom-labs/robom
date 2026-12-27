// 대개편 v2 ⑱ 톡 — 방장 · 권한 · 왕관 · 여러 창(⑱-19 · ⑱-20)의 서버 창구. 화면 틀 없이 쓰는 자료 층.
// 서버 함수: supabase/migrations/20261212100000_v2s_talk_roles.sql · 쓰는 법: work/v2-server/TALK_API.md.
// 서버 이름은 api.ts 의 LIVE_RPC("// v2s ⑱ 톡" 블록) 한곳. 여기 검사는 "보내기 전에 같은 한 줄을 미리"용이고 서버가 다시 검사한다
// (값 · 오류 코드는 migration 과 같게 — tests/talk-v2.test.mjs 가 migration 을 읽어 맞춰 봄).
//
// 무게 규칙(⑱-19, 무료 한도): 펼친 창만 실시간 구독(subscribeTalkRoom) · 접힌 띠 · 칩은 60초마다 숫자 함수 1번(pollTalkCounts).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { COMMUNITY_RULES, LIVE_RPC } from "./api";
import { pollWhileVisible } from "./meet-v2";
import type { LiveResult, RoomRole } from "./types";

type Row = Record<string, unknown>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROOM_ID = /^[a-z-]{2,30}$/;
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const strs = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

// ── 서버 값(migration 과 같음) ──────────────────────────────────────────────────────────────────────────

/** 방 딱지 6종(방장이 고름 · 방 찾기 칩). 순서 = 칩 순서. */
export const TALK_TAGS = ["beginner", "women", "walk", "dawn", "worker", "slow"] as const;
export type TalkTag = (typeof TALK_TAGS)[number];
export const TALK_TAG_LABEL: Record<TalkTag, string> = { beginner: "초보 환영", women: "여성만", walk: "걷기", dawn: "새벽", worker: "직장인", slow: "느리게" };
export const TALK_JOIN_MODES = ["open", "approval", "invite"] as const;
export type TalkJoinMode = (typeof TALK_JOIN_MODES)[number];
export const TALK_NOTIFY_MODES = ["all", "mention", "off"] as const;
export type TalkNotifyMode = (typeof TALK_NOTIFY_MODES)[number];
/** 잠깐 말 못 하게(분). 0 = 풀기. */
export const TALK_MUTE_MINUTES = [0, 10, 60, 1440] as const;
/** 천천히 모드(글 사이 초). 0 = 끔. */
export const TALK_SLOW_SECONDS = [0, 5, 10, 30, 60, 300] as const;
export const TALK_KICK_REASONS = ["rule_violation", "ad", "contact_request", "other"] as const;
export type TalkKickReason = (typeof TALK_KICK_REASONS)[number];
export const TALK_LIMITS = { coLeader: 3, coLeaderBig: 5, bigRoom: 100, notices: 3, meetupLeaders: 2, meetupNoticeMax: 200, reviewMax: 500, noteMax: 200, unreadCap: 99, countRoomsMax: 200 } as const;
/** 가려진 글의 서버 본문(원문은 운영만 봄). */
export const HIDDEN_BODY = "가려진 글";
/** 메시지 고를 칸(옛 MESSAGE_COLUMNS + 가림 칸). */
export const TALK_MESSAGE_COLUMNS = "id,room_id,sender_id,body,sticker_id,masked,mask_kinds,hidden_at,created_at";

/** ⑱-19 기기별 창 수. 폭은 옆 메뉴를 뺀 톡 창 자리. */
export const TALK_WINDOW_LIMITS = {
  pcWide: { minWidth: 1680, open: 4, strip: 1, total: 5, openWidth: 260, stripWidth: 150 },
  pc: { minWidth: 1440, open: 3, strip: 2, total: 5, openWidth: 260, stripWidth: 150 },
  tabletLandscape: { minWidth: 1024, open: 3, strip: 1, total: 4, openWidth: 280, stripWidth: 150 },
  tabletPortrait: { minWidth: 768, open: 2, strip: 0, total: 2, openWidth: 0, stripWidth: 0 },
  phone: { minWidth: 0, open: 1, strip: 0, total: 1, openWidth: 0, stripWidth: 0 },
} as const;
export type TalkDevice = keyof typeof TALK_WINDOW_LIMITS;
export function talkDeviceFor(width: number): TalkDevice {
  if (width >= 1680) return "pcWide";
  if (width >= 1440) return "pc";
  if (width >= 1024) return "tabletLandscape";
  if (width >= 768) return "tabletPortrait";
  return "phone";
}
/** 접힌 창 숫자 받는 간격(ms). */
export const TALK_POLL_MS = 60_000;

/** 서버 오류 코드 → 한 줄(서버 hint 가 숫자를 품으면 그걸 씀). */
export const TALK_ERROR_TEXT: Record<string, string> = {
  ROOM_LEADER_REQUIRED: "방장만",
  ROOM_MANAGER_REQUIRED: "방장 · 부방장만",
  CO_LEADER_LIMIT: "부방장 한도",
  NOTICE_LIMIT: "공지 3개까지",
  SLOW_MODE: "잠시 뒤에",
  ROOM_JOIN_APPROVAL: "승인 뒤 입장",
  ROOM_INVITE_ONLY: "초대 링크로만",
  INVITE_CODE_WRONG: "초대 링크 확인",
  JOIN_ALREADY_PENDING: "승인 기다리는 중",
  JOIN_REQUEST_NONE: "없는 요청",
  JOIN_REJECTED: "7일 뒤 다시",
  CREW_ROOM_ONLY: "크루방만",
  ROOM_BANNED: "이 방은 다시 못 들어감",
  MESSAGE_NOT_FOUND: "없는 말",
  NOT_ROOM_MEMBER: "방 멤버만",
  TALK_TAG_UNKNOWN: "없는 딱지",
  ROOM_CREATE_TOO_NEW: "가입 3일 뒤부터",
  ROOM_LEADER_LIMIT: "방장인 방 5개까지",
  MEETUP_LEADER_LIMIT: "정모 리더 2명까지",
  MEETUP_NOT_FOUND: "없는 정모",
  NOT_MEETUP_MEMBER: "정모 참가자만",
  REVIEW_NOT_ALLOWED: "요청 불가",
  REVIEW_ALREADY_OPEN: "이미 요청함",
  LEADER_OFFER_NONE: "물어본 적 없음",
  NOT_READY: "준비 중",
};
const HINT_FIRST = new Set(["SLOW_MODE", "CO_LEADER_LIMIT", "NOTICE_LIMIT", "MUTED", "ROOM_CREATE_TOO_NEW", "ROOM_LEADER_LIMIT", "MEETUP_LEADER_LIMIT"]);

function talkError(error: DbResult<unknown>["error"]): LiveError {
  const base = toLiveError(error)!;
  const raw = `${error?.message ?? ""}`;
  if (error?.code === "PGRST202" || error?.code === "42883" || /could not find the function|function .* does not exist/i.test(raw)) {
    return { ...base, code: "NOT_READY", text: TALK_ERROR_TEXT.NOT_READY };
  }
  const head = raw.trim().split(/[\s:]/)[0];
  const code = head in TALK_ERROR_TEXT ? head : base.code;
  const text = HINT_FIRST.has(code) && base.hint ? base.hint : TALK_ERROR_TEXT[code] ?? base.text;
  return { ...base, code, text };
}
const fail = (code: string, text = TALK_ERROR_TEXT[code] ?? "입력 확인"): { ok: false; error: LiveError } => ({ ok: false, error: { code, text } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: talkError(result.error) };
  return { ok: true, data: map(result.data as T) };
}
const badRoom = (roomId: string) => !ROOM_ID.test(roomId);
const badUuid = (id: string) => !UUID.test(id);

// ── 읽기 ────────────────────────────────────────────────────────────────────────────────────────────────

export type TalkCount = { roomId: string; unread: number; mentioned: boolean; lastAt: string | null; notifyMode: TalkNotifyMode; status: string };
export function toTalkCount(row: Row): TalkCount {
  return {
    roomId: String(row.room_id),
    unread: Math.min(TALK_LIMITS.unreadCap, Math.max(0, num(row.unread))),
    mentioned: row.mentioned === true,
    lastAt: str(row.last_at),
    notifyMode: (TALK_NOTIFY_MODES as readonly string[]).includes(String(row.notify_mode)) ? (row.notify_mode as TalkNotifyMode) : "all",
    status: String(row.status ?? "open"),
  };
}
/** 접힌 창 · 칩용 가벼운 숫자(실시간 없음). roomIds 없으면 내 방 전부(200개까지). */
export async function talkUnreadCounts(db: LiveDb, roomIds?: readonly string[] | null): Promise<LiveResult<TalkCount[]>> {
  const ids = roomIds ? [...new Set(roomIds)].filter((id) => !badRoom(id)).slice(0, TALK_LIMITS.countRoomsMax) : null;
  if (ids && ids.length === 0) return { ok: true, data: [] };
  return done(await db.rpc<Row[]>(LIVE_RPC.talkUnreadCounts, { p_room_ids: ids }), (rows) => (rows ?? []).map(toTalkCount));
}
/** "99+" 처럼 띠에 쓰는 글. 0 이면 빈 글. */
export function countLabel(count: Pick<TalkCount, "unread" | "notifyMode" | "mentioned">): string {
  if (count.notifyMode === "off" && !count.mentioned) return "";
  if (count.notifyMode === "mention" && !count.mentioned) return "";
  if (count.unread <= 0) return count.mentioned ? "@" : "";
  return count.unread >= TALK_LIMITS.unreadCap ? "99+" : String(count.unread);
}

export type TalkBadge = { role: RoomRole | null; crown: "gold" | "silver" | null; flag: boolean };
/** 왕관 · 깃발 한 곳(톡 글 이름 앞 · 멤버 목록 · 프로필 · 정모 참가자 줄). */
export async function talkBadges(db: LiveDb, target: { roomId?: string | null; meetupId?: string | null; userIds?: readonly string[] | null }): Promise<LiveResult<Map<string, TalkBadge>>> {
  if (!target.roomId && !target.meetupId) return fail("INVALID_INPUT", "방 또는 정모");
  if (target.roomId && badRoom(target.roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (target.meetupId && badUuid(target.meetupId)) return fail("MEETUP_NOT_FOUND");
  const users = target.userIds ? [...new Set(target.userIds)].filter((id) => !badUuid(id)) : null;
  return done(await db.rpc<Row[]>(LIVE_RPC.talkBadges, { p_room_id: target.roomId ?? null, p_meetup_id: target.meetupId ?? null, p_user_ids: users }), (rows) =>
    new Map((rows ?? []).map((row) => {
      const role = (["leader", "co_leader", "member"] as const).find((r) => r === row.role) ?? null;
      const crown = row.badge === "gold" || row.badge === "silver" ? row.badge : null;
      return [String(row.user_id), { role, crown, flag: row.flag === true }] as const;
    })));
}
/** 멤버 목록 줄 순서: 금 왕관 → 은 왕관 → 깃발 → 나머지(같으면 원래 순서). */
export function badgeOrder(badge: TalkBadge | undefined): number {
  if (!badge) return 3;
  return badge.crown === "gold" ? 0 : badge.crown === "silver" ? 1 : badge.flag ? 2 : 3;
}

export type TalkNotice = { id: string; body: string; senderId: string; createdAt: string };
export type TalkRoomInfo = {
  roomId: string; myRole: RoomRole | null; joinMode: TalkJoinMode; inviteCode: string | null; slowModeSec: number; tags: TalkTag[];
  notices: TalkNotice[]; myNotify: TalkNotifyMode; myMutedUntil: string | null; coLeaderCount: number; coLeaderLimit: number;
  pendingJoins: number | null; leaderOffer: { expiresAt: string } | null;
};
export function toTalkRoomInfo(raw: Row): TalkRoomInfo {
  const notices = Array.isArray(raw.notices) ? (raw.notices as Row[]) : [];
  const offer = raw.leader_offer && typeof raw.leader_offer === "object" ? (raw.leader_offer as Row) : null;
  return {
    roomId: String(raw.room_id),
    myRole: (["leader", "co_leader", "member"] as const).find((r) => r === raw.my_role) ?? null,
    joinMode: (TALK_JOIN_MODES as readonly string[]).includes(String(raw.join_mode)) ? (raw.join_mode as TalkJoinMode) : "open",
    inviteCode: str(raw.invite_code),
    slowModeSec: num(raw.slow_mode_sec),
    tags: strs(raw.tags).filter((t): t is TalkTag => (TALK_TAGS as readonly string[]).includes(t)),
    notices: notices.map((n) => ({ id: String(n.id), body: String(n.body ?? ""), senderId: String(n.sender_id), createdAt: String(n.created_at) })),
    myNotify: (TALK_NOTIFY_MODES as readonly string[]).includes(String(raw.my_notify)) ? (raw.my_notify as TalkNotifyMode) : "all",
    myMutedUntil: str(raw.my_muted_until),
    coLeaderCount: num(raw.co_leader_count),
    coLeaderLimit: num(raw.co_leader_limit, TALK_LIMITS.coLeader),
    pendingJoins: raw.pending_joins === null || raw.pending_joins === undefined ? null : num(raw.pending_joins),
    leaderOffer: offer ? { expiresAt: String(offer.expires_at) } : null,
  };
}
export async function talkRoomInfo(db: LiveDb, roomId: string): Promise<LiveResult<TalkRoomInfo>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  return done(await db.rpc<Row>(LIVE_RPC.talkRoomInfo, { p_room_id: roomId }), (raw) => toTalkRoomInfo(raw ?? {}));
}

export type TalkModLine = {
  id: string; source: "room" | "talk"; action: string; actorId: string | null; actorNickname: string | null; targetId: string | null;
  targetNickname: string | null; reason: string | null; note: string | null; messageId: string | null; createdAt: string;
};
export async function talkModLog(db: LiveDb, roomId: string, options: { limit?: number; before?: string | null } = {}): Promise<LiveResult<TalkModLine[]>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 50), 1), 200);
  return done(await db.rpc<Row[]>(LIVE_RPC.talkModLog, { p_room_id: roomId, p_limit: limit, p_before: options.before ?? null }), (rows) =>
    (rows ?? []).map((row) => ({
      id: String(row.id), source: row.source === "talk" ? "talk" : "room", action: String(row.action), actorId: str(row.actor_id), actorNickname: str(row.actor_nickname),
      targetId: str(row.target_id), targetNickname: str(row.target_nickname), reason: str(row.reason), note: str(row.note), messageId: str(row.message_id), createdAt: String(row.created_at),
    })));
}

export type TalkRoomCard = { roomId: string; title: string; sido: string | null; regionCode: string | null; memberCount: number; status: string; tags: TalkTag[]; joinMode: TalkJoinMode; slowModeSec: number };
export async function talkFindRooms(db: LiveDb, options: { tags?: readonly TalkTag[]; sido?: string | null; limit?: number } = {}): Promise<LiveResult<TalkRoomCard[]>> {
  const tags = [...new Set(options.tags ?? [])];
  if (tags.some((t) => !(TALK_TAGS as readonly string[]).includes(t))) return fail("TALK_TAG_UNKNOWN");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 30), 1), 100);
  return done(await db.rpc<Row[]>(LIVE_RPC.talkFindRooms, { p_tags: tags, p_sido: options.sido ?? null, p_limit: limit }), (rows) =>
    (rows ?? []).map((row) => ({
      roomId: String(row.room_id), title: String(row.title ?? ""), sido: str(row.sido), regionCode: str(row.region_code), memberCount: num(row.member_count),
      status: String(row.status ?? "open"), tags: strs(row.tags).filter((t): t is TalkTag => (TALK_TAGS as readonly string[]).includes(t)),
      joinMode: (TALK_JOIN_MODES as readonly string[]).includes(String(row.join_mode)) ? (row.join_mode as TalkJoinMode) : "open", slowModeSec: num(row.slow_mode_sec),
    })));
}

export async function talkJoinRequests(db: LiveDb, roomId: string): Promise<LiveResult<{ userId: string; nickname: string; createdAt: string }[]>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  return done(await db.rpc<Row[]>(LIVE_RPC.talkJoinRequests, { p_room_id: roomId }), (rows) =>
    (rows ?? []).map((row) => ({ userId: String(row.user_id), nickname: String(row.nickname ?? "러너"), createdAt: String(row.created_at) })));
}

export type TalkMeetupBoard = { leaders: string[]; notice: string | null; checkins: string[]; canManage: boolean };
export async function talkMeetupBoard(db: LiveDb, meetupId: string): Promise<LiveResult<TalkMeetupBoard>> {
  if (badUuid(meetupId)) return fail("MEETUP_NOT_FOUND");
  return done(await db.rpc<Row>(LIVE_RPC.talkMeetupBoard, { p_meetup_id: meetupId }), (raw) => ({
    leaders: strs(raw?.leaders), notice: str(raw?.notice), checkins: strs(raw?.checkins), canManage: raw?.can_manage === true,
  }));
}

/** 가려진 글인지(hidden_at 칸). 화면은 회색 한 줄 "가려진 글". */
export const isHidden = (row: Row) => row.hidden_at !== null && row.hidden_at !== undefined && row.hidden_at !== "";

/** @이름 불림(화면 강조용, 서버 talk_unread_counts 의 mentioned 와 같은 규칙: 본문에 "@닉네임"). */
export function mentions(body: string, nickname: string | null | undefined): boolean {
  const name = (nickname ?? "").trim();
  return name.length > 0 && body.includes(`@${name}`);
}

// ── 쓰기 ────────────────────────────────────────────────────────────────────────────────────────────────

export async function talkHideMessage(db: LiveDb, messageId: string, hide = true, reason: string | null = null): Promise<LiveResult<{ messageId: string; hidden: boolean }>> {
  if (badUuid(messageId)) return fail("MESSAGE_NOT_FOUND");
  return done(await db.rpc<Row>(LIVE_RPC.talkHideMessage, { p_message_id: messageId, p_hide: hide, p_reason: reason ? reason.slice(0, TALK_LIMITS.noteMax) : null }), (raw) => ({
    messageId: String(raw?.message_id ?? messageId), hidden: raw?.hidden === true,
  }));
}

export async function talkMute(db: LiveDb, roomId: string, userId: string, minutes: number, reason: string | null = null): Promise<LiveResult<string | null>> {
  if (badRoom(roomId) || badUuid(userId)) return fail("NOT_ROOM_MEMBER");
  if (!(TALK_MUTE_MINUTES as readonly number[]).includes(minutes)) return fail("INVALID_INPUT", "10분 · 1시간 · 1일");
  return done(await db.rpc<string | null>(LIVE_RPC.talkMute, { p_room_id: roomId, p_user: userId, p_minutes: minutes, p_reason: reason }), (raw) => str(raw));
}

function kickArgs(roomId: string, userId: string, reason: string, note: string | null) {
  if (badRoom(roomId) || badUuid(userId)) return fail("NOT_ROOM_MEMBER");
  if (!(TALK_KICK_REASONS as readonly string[]).includes(reason)) return fail("KICK_REASON_REQUIRED", "사유 선택");
  return { p_room_id: roomId, p_user: userId, p_reason: reason, p_note: note ? note.slice(0, TALK_LIMITS.noteMax) : null };
}
/** 내보내기(다시 들어올 수 있음). 방장 · 부방장. */
export async function talkKick(db: LiveDb, roomId: string, userId: string, reason: TalkKickReason, note: string | null = null): Promise<LiveResult<string>> {
  const args = kickArgs(roomId, userId, reason, note);
  if ("ok" in args) return args;
  return done(await db.rpc<string>(LIVE_RPC.talkKick, args), (raw) => String(raw));
}
/** 다시 못 들어오게(멤버면 내보내기까지). 방장만. 풀기 = 옛 lift_room_ban. */
export async function talkBan(db: LiveDb, roomId: string, userId: string, reason: TalkKickReason, note: string | null = null): Promise<LiveResult<string>> {
  const args = kickArgs(roomId, userId, reason, note);
  if ("ok" in args) return args;
  return done(await db.rpc<string>(LIVE_RPC.talkBan, args), (raw) => String(raw));
}

export async function talkSetCoLeader(db: LiveDb, roomId: string, userId: string, on: boolean): Promise<LiveResult<{ coLeaders: string[]; limit: number }>> {
  if (badRoom(roomId) || badUuid(userId)) return fail("NOT_ROOM_MEMBER");
  return done(await db.rpc<Row>(LIVE_RPC.talkSetCoLeader, { p_room_id: roomId, p_user: userId, p_on: on }), (raw) => ({ coLeaders: strs(raw?.co_leaders), limit: num(raw?.limit, TALK_LIMITS.coLeader) }));
}

export async function talkPinNotice(db: LiveDb, roomId: string, messageId: string, on = true): Promise<LiveResult<string[]>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (badUuid(messageId)) return fail("MESSAGE_NOT_FOUND");
  return done(await db.rpc<string[]>(LIVE_RPC.talkPinNotice, { p_room_id: roomId, p_message_id: messageId, p_on: on }), (raw) => strs(raw));
}

export async function talkSetJoinMode(db: LiveDb, roomId: string, mode: TalkJoinMode): Promise<LiveResult<{ joinMode: TalkJoinMode; inviteCode: string | null }>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (!(TALK_JOIN_MODES as readonly string[]).includes(mode)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.talkSetJoinMode, { p_room_id: roomId, p_mode: mode }), (raw) => ({ joinMode: (raw?.join_mode as TalkJoinMode) ?? mode, inviteCode: str(raw?.invite_code) }));
}

/** 초대 링크의 코드(영문 소문자 · 숫자 12자). */
export const INVITE_CODE = /^[a-z0-9]{12}$/;
export type TalkJoinState = "joined" | "pending" | "already";
/** 들어가기(누구나 = 옛 join_room 과 같음 · 승인 = 요청 · 초대 = 코드). 규칙 3줄 동의 없으면 부르지 않음. */
export async function talkJoin(db: LiveDb, roomId: string, rulesAgreed: boolean, inviteCode: string | null = null): Promise<LiveResult<{ state: TalkJoinState; status: string | null; memberCount: number | null }>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (!rulesAgreed) return fail("RULES_REQUIRED", "규칙 3줄 동의 필요");
  if (inviteCode !== null && !INVITE_CODE.test(inviteCode)) return fail("INVITE_CODE_WRONG");
  await db.rpc(LIVE_RPC.recordConsent, { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" });
  return done(await db.rpc<Row>(LIVE_RPC.talkJoin, { p_room_id: roomId, p_rules_agreed: true, p_invite_code: inviteCode }), (raw) => ({
    state: (["joined", "pending", "already"] as const).find((s) => s === raw?.state) ?? "joined",
    status: str(raw?.status),
    memberCount: raw?.member_count === null || raw?.member_count === undefined ? null : num(raw.member_count),
  }));
}

export async function talkDecideJoin(db: LiveDb, roomId: string, userId: string, approve: boolean): Promise<LiveResult<{ state: "joined" | "rejected" }>> {
  if (badRoom(roomId) || badUuid(userId)) return fail("JOIN_REQUEST_NONE");
  return done(await db.rpc<Row>(LIVE_RPC.talkDecideJoin, { p_room_id: roomId, p_user: userId, p_approve: approve }), (raw) => ({ state: raw?.state === "joined" ? "joined" : "rejected" }));
}

export async function talkSetSlowMode(db: LiveDb, roomId: string, seconds: number): Promise<LiveResult<number>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (!(TALK_SLOW_SECONDS as readonly number[]).includes(seconds)) return fail("INVALID_INPUT", "0 · 5 · 10 · 30 · 60 · 300초");
  return done(await db.rpc<number>(LIVE_RPC.talkSetSlowMode, { p_room_id: roomId, p_seconds: seconds }), (raw) => num(raw));
}

export async function talkSetRoomTags(db: LiveDb, roomId: string, tags: readonly TalkTag[]): Promise<LiveResult<TalkTag[]>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  const list = [...new Set(tags)];
  if (list.some((t) => !(TALK_TAGS as readonly string[]).includes(t))) return fail("TALK_TAG_UNKNOWN");
  return done(await db.rpc<string[]>(LIVE_RPC.talkSetRoomTags, { p_room_id: roomId, p_tags: list }), (raw) => strs(raw).filter((t): t is TalkTag => (TALK_TAGS as readonly string[]).includes(t)));
}

export async function talkSetNotify(db: LiveDb, roomId: string, mode: TalkNotifyMode): Promise<LiveResult<TalkNotifyMode>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  if (!(TALK_NOTIFY_MODES as readonly string[]).includes(mode)) return fail("INVALID_INPUT");
  return done(await db.rpc<string>(LIVE_RPC.talkSetNotify, { p_room_id: roomId, p_mode: mode }), (raw) => ((TALK_NOTIFY_MODES as readonly string[]).includes(String(raw)) ? (raw as TalkNotifyMode) : mode));
}

export async function talkSetMeetupLeader(db: LiveDb, meetupId: string, userId: string, on: boolean): Promise<LiveResult<string[]>> {
  if (badUuid(meetupId)) return fail("MEETUP_NOT_FOUND");
  if (badUuid(userId)) return fail("NOT_MEETUP_MEMBER");
  return done(await db.rpc<string[]>(LIVE_RPC.talkSetMeetupLeader, { p_meetup_id: meetupId, p_user: userId, p_on: on }), (raw) => strs(raw));
}

export async function talkMeetupCheckin(db: LiveDb, meetupId: string, userId: string, here: boolean): Promise<LiveResult<string[]>> {
  if (badUuid(meetupId)) return fail("MEETUP_NOT_FOUND");
  if (badUuid(userId)) return fail("NOT_MEETUP_MEMBER");
  return done(await db.rpc<string[]>(LIVE_RPC.talkMeetupCheckin, { p_meetup_id: meetupId, p_user: userId, p_here: here }), (raw) => strs(raw));
}

export async function talkSetMeetupNotice(db: LiveDb, meetupId: string, body: string): Promise<LiveResult<string | null>> {
  if (badUuid(meetupId)) return fail("MEETUP_NOT_FOUND");
  const text = body.trim();
  if (text.length > TALK_LIMITS.meetupNoticeMax) return fail("INVALID_INPUT", `${TALK_LIMITS.meetupNoticeMax}자까지`);
  return done(await db.rpc<string | null>(LIVE_RPC.talkSetMeetupNotice, { p_meetup_id: meetupId, p_body: text }), (raw) => str(raw));
}

/** "다시 봐 주세요"(당한 사람 → 운영, 방장을 거치지 않음). actionId = 알림의 action_id 또는 talkModLog 의 id. */
export async function talkAskReview(db: LiveDb, actionId: string, body: string): Promise<LiveResult<string>> {
  if (badUuid(actionId)) return fail("REVIEW_NOT_ALLOWED");
  const text = body.trim();
  if (text.length < 2 || text.length > TALK_LIMITS.reviewMax) return fail("INVALID_INPUT", `2~${TALK_LIMITS.reviewMax}자`);
  return done(await db.rpc<string>(LIVE_RPC.talkAskReview, { p_action_id: actionId, p_body: text }), (raw) => String(raw));
}

export async function talkAnswerLeaderOffer(db: LiveDb, roomId: string, accept: boolean): Promise<LiveResult<{ state: "leader" | "declined" }>> {
  if (badRoom(roomId)) return fail("ROOM_NOT_FOUND", "없는 방");
  return done(await db.rpc<Row>(LIVE_RPC.talkAnswerLeaderOffer, { p_room_id: roomId, p_accept: accept }), (raw) => ({ state: raw?.state === "leader" ? "leader" : "declined" }));
}

// ── 여러 창 무게 규칙 ──────────────────────────────────────────────────────────────────────────────────

type VisibilityDoc = Parameters<typeof pollWhileVisible>[0];
type Timers = Parameters<typeof pollWhileVisible>[3];

/** 접힌 창 · 칩: 보이는 동안 60초마다 숫자 함수 1번(방 여러 개를 한 번에). roomIds() 는 부를 때마다 지금 접힌 방들. */
export function pollTalkCounts(doc: VisibilityDoc, db: LiveDb, roomIds: () => readonly string[], onCounts: (counts: TalkCount[]) => void, every = TALK_POLL_MS, timers?: Timers): () => void {
  let busy = false;
  const run = () => {
    const ids = roomIds();
    if (busy || ids.length === 0) return;
    busy = true;
    void talkUnreadCounts(db, ids).then((res) => { if (res.ok) onCounts(res.data); }).finally(() => { busy = false; });
  };
  return timers ? pollWhileVisible(doc, run, every, timers) : pollWhileVisible(doc, run, every);
}

/** 펼친 창 하나 = 그 방만 실시간(새 말 INSERT + 가리기 · 고침 UPDATE). 끊는 함수를 돌려줌. */
export function subscribeTalkRoom(db: LiveDb, roomId: string, onInsert: (row: Row) => void, onUpdate?: (row: Row) => void, onStatus?: (status: string) => void): () => void {
  const offInsert = db.listen(`talk:${roomId}`, { table: "chat_messages", event: "INSERT", filter: `room_id=eq.${roomId}` }, (row) => { if (row && row.room_id === roomId) onInsert(row); }, onStatus);
  const offUpdate = onUpdate ? db.listen(`talk-u:${roomId}`, { table: "chat_messages", event: "UPDATE", filter: `room_id=eq.${roomId}` }, (row) => { if (row && row.room_id === roomId) onUpdate(row); }) : () => {};
  return () => { offInsert(); offUpdate(); };
}

/** 실시간이 안 되는 동안(무료 한도 200명이 찼거나 끊김) 15초마다 새로 읽기. status 를 구독의 상태 듣기에 준다. 아무 답이 없어도 읽고, 이어지면 놓친 말을 한 번 읽고 그친다. */
export function talkFallback(run: () => void, every = 15_000, timers: { setInterval(fn: () => void, ms: number): unknown; clearInterval(id: unknown): void } = { setInterval: (fn, ms) => setInterval(fn, ms), clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>) }): { status: (status: string) => void; stop: () => void } {
  let timer: unknown = null, over = false, gap = false;
  const end = () => { if (timer !== null) { timers.clearInterval(timer); timer = null; } };
  const begin = () => { if (!over && timer === null) timer = timers.setInterval(() => { gap = true; run(); }, every); };
  begin();
  return {
    status: (status) => {
      if (over) return;
      if (status === "SUBSCRIBED") { end(); if (gap) { gap = false; run(); } }
      else { gap = true; begin(); }
    },
    stop: () => { over = true; end(); },
  };
}

/** 한 사람의 실시간 · 요청 무게(⑱-19 계산 · PR 글 숫자와 같음). windows = 연 톡 창 전부(펼침 + 접힌 띠 + ＋N 칩 · 폰 칩). */
export function talkLoad(device: TalkDevice, windows: number): { sockets: number; channels: number; countCallsPerMin: number } {
  const all = Math.max(0, Math.trunc(windows));
  const open = Math.min(all, TALK_WINDOW_LIMITS[device].open);
  const folded = all - open;
  return { sockets: open > 0 ? 1 : 0, channels: open * 2, countCallsPerMin: folded > 0 ? 60_000 / TALK_POLL_MS : 0 };
}
