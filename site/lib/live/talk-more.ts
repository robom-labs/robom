// 톡의 답장 · 사진 · 투표 · 위치, 정모 고치기 · 자리 알림, 친구의 서버 창구. 화면 틀 없이 쓰는 자료 층.
// 서버 함수: supabase/migrations/20261227090000_v2s_talk_more.sql (스위치 일곱, 기본 꺼짐). 화면 쪽 문은 lib/site.ts NEW_UI_MORE_ON.
// 위치는 지도에서 고른 장소만 보낸다. 「지금 내 위치」를 보내는 길은 만들지 않는다.
import { LIVE_RPC, LIVE_TABLE } from "./api";
import { BAD_WORD_TEXT, hasBadWord } from "./bad-words";
import type { DbError, DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;
export const MORE_FLAGS = { reply: "talk.reply", photo: "talk.photo", poll: "talk.poll", place: "talk.place", edit: "meet.edit", seat: "meet.seat_alert", friend: "friend.on" } as const;
export type MoreKey = keyof typeof MORE_FLAGS;
export type MoreFlags = Record<MoreKey, boolean>;
export const MORE_OFF: MoreFlags = { reply: false, photo: false, poll: false, place: false, edit: false, seat: false, friend: false };
/** migration 과 같은 값(tests/talk-more.test.mjs 가 맞춰 봄). */
export const PHOTO = { bucket: "runningbom-talk", maxBytes: 204_800, maxSide: 1280 } as const;

export type Poll = { q: string; o: string[]; n: number[]; people: number; me: number[]; multi: boolean; closed: boolean };
export type Extra = {
  reply?: { id?: string; user_id?: string; body: string };
  photo?: { path?: string; w?: number; h?: number; held?: boolean };
  poll?: Poll;
  place?: { lat: number; lon: number; label: string };
};

const no = (error: DbError): { ok: false; error: LiveError } => ({ ok: false, error: toLiveError(error) ?? { code: "UNKNOWN", text: "잠시 뒤 다시 해 주세요" } });
const off = (code: string) => no({ message: code });
const done = <R, T>(result: DbResult<R>, map: (data: R) => T): LiveResult<T> => (result.error ? no(result.error) : { ok: true, data: map(result.data as R) });
const idOf = (raw: Row | null) => String(raw?.id ?? "");

export async function getMoreFlags(db: LiveDb): Promise<MoreFlags> {
  const keys = Object.keys(MORE_FLAGS) as MoreKey[];
  const result = await db.query<Row>(LIVE_TABLE.featureFlags, { select: "key,enabled", filters: [{ col: "key", op: "in", value: Object.values(MORE_FLAGS) }] });
  const on = new Set((result.data ?? []).filter((row) => row.enabled === true).map((row) => String(row.key)));
  return Object.fromEntries(keys.map((key) => [key, on.has(MORE_FLAGS[key])])) as MoreFlags;
}

export async function getExtras(db: LiveDb, ids: readonly string[]): Promise<LiveResult<Map<string, Extra>>> {
  if (!ids.length) return { ok: true, data: new Map() };
  return done(await db.rpc<Row[]>(LIVE_RPC.messageExtras, { p_message_ids: ids.slice(0, 100) }), (rows) => new Map((rows ?? []).map((row) => [String(row.message_id), (row.extra ?? {}) as Extra])));
}
const NO_WORD: { ok: false; error: LiveError } = { ok: false, error: { code: "BANNED_WORD", text: BAD_WORD_TEXT } };
export const sendReply = async (db: LiveDb, room: string, body: string, to: string): Promise<LiveResult<{ id: string; body: string; masked: boolean }>> =>
  hasBadWord(body) ? NO_WORD : done(await db.rpc<Row>(LIVE_RPC.sendReply, { p_room_id: room, p_body: body, p_reply_to: to }), (raw) => ({ id: idOf(raw), body: String(raw?.body ?? body), masked: raw?.masked === true }));
export const sendPoll = async (db: LiveDb, room: string, question: string, options: readonly string[]) =>
  hasBadWord(question, ...options) ? NO_WORD : done(await db.rpc<Row>(LIVE_RPC.sendPoll, { p_room_id: room, p_question: question, p_options: options, p_multi: false }), idOf);
export const votePoll = async (db: LiveDb, id: string, choices: readonly number[]) => done(await db.rpc<Poll>(LIVE_RPC.votePoll, { p_message_id: id, p_choices: choices }), (poll) => poll);
export const sendPlace = async (db: LiveDb, room: string, place: { lat: number; lon: number; label: string }) =>
  done(await db.rpc<Row>(LIVE_RPC.sendPlace, { p_room_id: room, p_place_lat: place.lat, p_place_lon: place.lon, p_label: place.label }), idOf);

/** 줄인 webp(못 만드는 기기는 jpg)를 비공개 통에 올리고 말을 만든다. 서버가 크기와 꼴을 다시 본다. */
export async function sendPhoto(db: LiveDb, me: string, room: string, photo: { file: Blob; w: number; h: number }): Promise<LiveResult<string>> {
  if (!["image/webp", "image/jpeg"].includes(photo.file.type) || photo.file.size > PHOTO.maxBytes) return off("PHOTO_TOO_BIG");
  if (!db.upload) return off("FEATURE_OFF");
  const path = `${me}/${room}/${crypto.randomUUID()}.${photo.file.type === "image/webp" ? "webp" : "jpg"}`;
  const up = await db.upload(PHOTO.bucket, path, photo.file);
  if (up.error) return no(up.error);
  return done(await db.rpc<Row>(LIVE_RPC.sendPhoto, { p_room_id: room, p_object_path: path, p_width: photo.w, p_height: photo.h }), idOf);
}
/** 한 시간만 열리는 주소. */
export const photoUrl = async (db: LiveDb, path: string) => (db.signedUrl ? db.signedUrl(PHOTO.bucket, path, 3600) : null);

export type MeetupPatch = { title?: string; description?: string; starts_at?: string; distance_m?: number | null; pace_groups?: string[] | null; capacity?: number; pin?: { lat: number; lon: number; label: string; hint?: string | null } };
export const editMeetup = async (db: LiveDb, id: string, patch: MeetupPatch) => done(await db.rpc<Row>(LIVE_RPC.editMeetup, { p_meetup_id: id, p: patch }), (raw) => ({ told: Array.isArray(raw?.told) && raw.told.length > 0 }));
export const setSeatAlert = async (db: LiveDb, id: string, on: boolean) => done(await db.rpc<boolean>(LIVE_RPC.setSeatAlert, { p_meetup_id: id, p_on: on }), (value) => value === true);
export const mySeatAlerts = async (db: LiveDb) => done(await db.rpc<string[]>(LIVE_RPC.mySeatAlerts), (rows) => (rows ?? []).map(String));
export const setFriend = async (db: LiveDb, id: string, on: boolean) => done(await db.rpc<boolean>(LIVE_RPC.setFriend, { p_user: id, p_on: on }), (value) => value === true);
export const myFriends = async (db: LiveDb) => done(await db.rpc<Row[]>(LIVE_RPC.myFriends), (rows) => (rows ?? []).map((row) => ({ id: String(row.user_id), name: String(row.nickname ?? "") })));
