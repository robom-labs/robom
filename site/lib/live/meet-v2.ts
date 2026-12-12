// 대개편 v2 — 8 모임·톡방의 서버 창구(13 서버 2차 함수 + ov13 피드). 화면 틀 없이 쓰는 자료 층.
// 서버 이름은 api.ts 의 LIVE_RPC 한곳에서 꺼낸다. 서버가 다시 검사하므로 여기 검사는 "보내기 전에 같은 한 줄을 미리 보여 주기"용이다
// (범위 · 오류 코드 · 한 줄은 서버 create_meetup_at · create_feed_post · add_feed_comment 와 같게 — tests/meet-v2.test.mjs 가 migration 과 맞춰 봄).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { COMMUNITY_RULES, LIVE_RPC, meetupTimeProblem } from "./api";
import type { LiveResult, LiveMessage, MeetupStatus, RoomStatus } from "./types";

type Row = Record<string, unknown>;
const fail = (code: string, text: string): { ok: false; error: LiveError } => ({ ok: false, error: { code, text } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  return { ok: true, data: map(result.data as T) };
}
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const numOrNull = (value: unknown) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 방 규칙 3줄 동의 → 앱과 같은 "소통 이용 규칙" 동의도 남김(api.ts joinRoom 과 같은 길 · 실패해도 들어가기는 계속). */
async function agreeCommunityRules(db: LiveDb): Promise<void> {
  await db.rpc(LIVE_RPC.recordConsent, { next_consent_type: COMMUNITY_RULES.type, next_consent_version: COMMUNITY_RULES.version, next_action: "ACCEPTED" });
}

// ── 정모 열기 2단계(create_meetup_at) ──────────────────────────────────────────────────────────────

/** 서버 create_meetup_at 과 같은 범위(20261211090100_v2s_meet_core.sql). */
export const MEETUP_V2_LIMITS = {
  paceMinSec: 150, paceMaxSec: 779, paceGroupsMax: 6,
  distanceMinM: 500, distanceMaxM: 100_000,
  capacityMin: 2, capacityMax: 100,
  minMembersMin: 2, minMembersMax: 10, minMembersDefault: 2,
  titleMin: 2, titleMax: 40, pinLabelMin: 2, pinLabelMax: 40,
  /** 눈에 띄는 것: 서버는 40자까지 받고, 화면 입력 칸은 30자. */
  pinHintMax: 40, pinHintInputMax: 30,
  /** list_meetups_in: 한 번에 시 · 군 · 구 1~30곳 · 200줄까지. */
  listRegionsMax: 30, listMax: 200,
  lat: [33, 39], lon: [124, 132],
} as const;
/** 걷뛰(걷기 + 뛰기) 조. */
export const WALKRUN = "walkrun";
/** 서버 오류 코드 → 같은 한 줄(서버 hint 와 같은 글). */
export const MEETUP_V2_TEXT = {
  MEETUP_PLACE_REQUIRED: "지도에서 장소 하나",
  MEETUP_CAPACITY: "최대 인원 2~100명",
  MEETUP_MIN_MEMBERS: "최소 인원 2~10명 · 최대 인원 이하",
  MEETUP_DISTANCE: "거리 0.5~100km",
  MEETUP_PACE: "페이스 2:30~12:59 · 6조까지",
  PIN_OUT_OF_AREA: "국내 지도 안에서만",
  PIN_LABEL: "장소 이름 2~40자",
  PIN_HINT: "눈에 띄는 것 40자까지",
  PIN_HINT_PRIVATE: "공공장소 설명만(연락처·집 주소 X)",
  TITLE: "제목 2~40자",
} as const;

/** "5:30" → 330초. 2:30~12:59 밖이거나 꼴이 틀리면 null. */
export function paceSeconds(label: string): number | null {
  const m = /^([2-9]|1[0-2]):([0-5][0-9])$/.exec(label);
  if (!m) return null;
  const sec = Number(m[1]) * 60 + Number(m[2]);
  return sec >= MEETUP_V2_LIMITS.paceMinSec && sec <= MEETUP_V2_LIMITS.paceMaxSec ? sec : null;
}
/** 페이스 조가 서버 pace_groups_ok 를 통과하는지(1~6조 · 겹침 없음 · 2:30~12:59 또는 걷뛰). */
export function paceGroupsOk(groups: readonly string[]): boolean {
  if (groups.length < 1 || groups.length > MEETUP_V2_LIMITS.paceGroupsMax) return false;
  if (new Set(groups).size !== groups.length) return false;
  return groups.every((g) => g === WALKRUN || paceSeconds(g) !== null);
}
/** 빠른 조 → 느린 조, 걷뛰는 맨 뒤(정모 카드 페이스 띠 순서). */
export function sortPaceGroups(groups: readonly string[]): string[] {
  return [...groups].sort((a, b) => (paceSeconds(a) ?? 10_000) - (paceSeconds(b) ?? 10_000));
}

/** hint = 눈에 띄는 것 한 줄(⑲ · 고를 수 있음 · 서버 40자 · 입력 30자). 서버에 pin_hint 칸이 들어간 뒤에만 화면이 보냄. */
export type MeetupPin = { lat: number; lon: number; label: string; hint?: string | null };
/** 빈칸 줄이기(서버와 같음). 빈 글이면 null = 보내지 않음. */
export function cleanPinHint(hint: string | null | undefined): string | null {
  const clean = String(hint ?? "").trim().replace(/\s+/g, " ");
  return clean ? clean : null;
}
export type CreateMeetupV2Input = {
  /** 정모 장소(meet_places) 고르기 또는 지도 핀 — 둘 중 하나만. */
  placeId?: string | null;
  pin?: MeetupPin | null;
  /** 눈에 띄는 것("남문 앞" · "2번 출구 쪽") — 장소 고르기에도 핀에도. pin.hint 가 있으면 그것을 씀. */
  hint?: string | null;
  /** 핀일 때 화면이 아는 동네('서울 마포구'). 없거나 틀리면 서버가 가장 가까운 동네. */
  regionCode?: string | null;
  startsAt: string;
  title: string;
  description?: string;
  beginnerWelcome?: boolean;
  /** 크루 방 정모면 그 방 id. */
  roomId?: string | null;
  paceGroups?: string[] | null;
  distanceM?: number | null;
  capacity: number;
  minMembers?: number | null;
  /** 정모 방도 같이(참석하면 저절로 들어가고 취소하면 나감 · 정모 3일 뒤 닫힘). */
  withRoom?: boolean;
};
export type CreatedMeetupV2 = {
  meetupId: string; status: MeetupStatus; masked: boolean; maskKinds: string[];
  meetPlaceId: string | null; regionCode: string | null; roomId: string | null; pin: MeetupPin | null;
  /** 눈에 띄는 것(있을 때만). */
  hint?: string;
};
/** 보낼 눈에 띄는 것(pin.hint 먼저, 없으면 hint) — 빈칸 줄인 값 또는 null. */
export function meetupHint(input: Pick<CreateMeetupV2Input, "pin" | "hint">): string | null {
  return cleanPinHint(input.pin?.hint) ?? cleanPinHint(input.hint);
}

/** 보내기 전에 서버와 같은 줄로 검사. 문제 없으면 null. */
export function meetupV2Problem(input: CreateMeetupV2Input, now = new Date()): LiveError | null {
  const L = MEETUP_V2_LIMITS;
  const hasPlace = Boolean(input.placeId);
  const hasPin = Boolean(input.pin);
  if (hasPlace === hasPin) return { code: "MEETUP_PLACE_REQUIRED", text: MEETUP_V2_TEXT.MEETUP_PLACE_REQUIRED };
  if (hasPlace && !UUID.test(String(input.placeId))) return { code: "MEETUP_PLACE_NOT_PUBLIC", text: "공공장소만" };
  if (input.pin) {
    const { lat, lon, label } = input.pin;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < L.lat[0] || lat > L.lat[1] || lon < L.lon[0] || lon > L.lon[1]) {
      return { code: "PIN_OUT_OF_AREA", text: MEETUP_V2_TEXT.PIN_OUT_OF_AREA };
    }
    const clean = String(label ?? "").trim().replace(/\s+/g, " ");
    if ([...clean].length < L.pinLabelMin || [...clean].length > L.pinLabelMax) return { code: "PIN_LABEL", text: MEETUP_V2_TEXT.PIN_LABEL };
  }
  const hint = meetupHint(input);
  if (hint && [...hint].length > L.pinHintMax) return { code: "PIN_HINT", text: MEETUP_V2_TEXT.PIN_HINT };
  const time = meetupTimeProblem(input.startsAt, now);
  if (time) return { code: "INVALID_INPUT", text: time };
  const title = String(input.title ?? "").trim();
  if ([...title].length < L.titleMin || [...title].length > L.titleMax) return { code: "INVALID_INPUT", text: MEETUP_V2_TEXT.TITLE };
  if (!Number.isInteger(input.capacity) || input.capacity < L.capacityMin || input.capacity > L.capacityMax) {
    return { code: "MEETUP_CAPACITY", text: MEETUP_V2_TEXT.MEETUP_CAPACITY };
  }
  const min = input.minMembers ?? L.minMembersDefault;
  if (!Number.isInteger(min) || min < L.minMembersMin || min > L.minMembersMax || min > input.capacity) {
    return { code: "MEETUP_MIN_MEMBERS", text: MEETUP_V2_TEXT.MEETUP_MIN_MEMBERS };
  }
  if (input.distanceM !== null && input.distanceM !== undefined
      && (!Number.isInteger(input.distanceM) || input.distanceM < L.distanceMinM || input.distanceM > L.distanceMaxM)) {
    return { code: "MEETUP_DISTANCE", text: MEETUP_V2_TEXT.MEETUP_DISTANCE };
  }
  if (input.paceGroups && !paceGroupsOk(input.paceGroups)) return { code: "MEETUP_PACE", text: MEETUP_V2_TEXT.MEETUP_PACE };
  return null;
}

/** 서버가 아는 칸만(모르는 칸이 있으면 서버가 INVALID_INPUT). 빈 값은 빼고 보낸다. */
export function meetupV2Payload(input: CreateMeetupV2Input): Record<string, unknown> {
  const p: Record<string, unknown> = { starts_at: input.startsAt, title: input.title.trim(), capacity: input.capacity };
  if (input.placeId) p.place_id = input.placeId;
  const hint = meetupHint(input);
  if (input.pin) p.pin = { lat: input.pin.lat, lon: input.pin.lon, label: input.pin.label.trim().replace(/\s+/g, " "), ...(hint ? { hint } : {}) };
  else if (hint) p.hint = hint;
  if (input.regionCode) p.region_code = input.regionCode;
  if (input.description) p.description = input.description;
  if (input.beginnerWelcome !== undefined) p.beginner_welcome = input.beginnerWelcome;
  if (input.roomId) p.room_id = input.roomId;
  if (input.paceGroups && input.paceGroups.length) p.pace_groups = [...input.paceGroups];
  if (input.distanceM !== null && input.distanceM !== undefined) p.distance_m = input.distanceM;
  if (input.minMembers !== null && input.minMembers !== undefined) p.min_members = input.minMembers;
  if (input.withRoom !== undefined) p.with_room = input.withRoom;
  return p;
}

export async function createMeetupAt(db: LiveDb, input: CreateMeetupV2Input, now = new Date()): Promise<LiveResult<CreatedMeetupV2>> {
  const problem = meetupV2Problem(input, now);
  if (problem) return { ok: false, error: problem };
  return done(await db.rpc<Row>(LIVE_RPC.createMeetupAt, { p: meetupV2Payload(input) }), (raw) => {
    const pin = raw?.pin as Row | null | undefined;
    const kinds = raw?.mask_kinds;
    return {
      meetupId: String(raw?.meetup_id),
      status: (raw?.status as MeetupStatus) ?? "recruiting",
      masked: raw?.masked === true,
      maskKinds: Array.isArray(kinds) ? kinds.map(String) : [],
      meetPlaceId: str(raw?.meet_place_id),
      regionCode: str(raw?.region_code),
      roomId: str(raw?.room_id),
      pin: toPin(pin),
      ...(str(raw?.hint) ? { hint: String(raw?.hint) } : {}),
    };
  });
}

/** 서버 pin → 화면 모양. hint 는 있을 때만 붙임(옛 모양 그대로). */
function toPin(pin: Row | null | undefined): MeetupPin | null {
  if (!pin || typeof pin !== "object") return null;
  const hint = str(pin.hint);
  return { lat: num(pin.lat), lon: num(pin.lon), label: String(pin.label ?? ""), ...(hint ? { hint } : {}) };
}

// ── 여러 동네 정모 목록(list_meetups_in · ⑲) ─────────────────────────────────────────────────────────
// 내 좌표는 보내지 않음: 기기 안에서 기준점 둘레의 시 · 군 · 구 이름(1~30곳)만 보내고, 거리 · 거르기는 받은 뒤 기기 안에서.

export type MeetupInRegion = {
  id: string; hostId: string; roomId: string | null; placeId: string; regionCode: string | null;
  title: string; description: string; startsAt: string; status: MeetupStatus; masked: boolean; beginnerWelcome: boolean;
  /** 새 칸이 비면(옛 정모) 옛 칸 값. */
  capacity: number; goingCount: number; minMembers: number | null; distanceM: number | null;
  paceGroups: string[]; paceLabel: string | null;
  /** 지도 핀(서버가 소수 넷째 자리 ≈ 10m 로 줄여 줌 · hint 는 있을 때만) 또는 null = 기준 장소로 보여 줌. */
  pin: MeetupPin | null;
  /** 눈에 띄는 것(핀 정모 · 장소 고르기 정모 둘 다). */
  hint: string | null;
  place: { name: string; category: string | null; lat: number; lon: number } | null;
  mine: string | null;
  attendanceCheckedAt: string | null;
};

export function toMeetupInRegion(row: Row): MeetupInRegion {
  const groups = Array.isArray(row.pace_groups) ? row.pace_groups.map(String) : [];
  const pinLat = numOrNull(row.pin_lat);
  const pinLon = numOrNull(row.pin_lon);
  const placeLat = numOrNull(row.place_lat);
  const placeLon = numOrNull(row.place_lon);
  return {
    id: String(row.id), hostId: String(row.host_id), roomId: str(row.room_id), placeId: String(row.meet_place_id), regionCode: str(row.region_code),
    title: String(row.title ?? ""), description: String(row.description ?? ""), startsAt: String(row.starts_at),
    status: (row.status as MeetupStatus) ?? "recruiting", masked: row.masked === true, beginnerWelcome: row.beginner_welcome === true,
    capacity: num(row.capacity2 ?? row.capacity), goingCount: num(row.going_count2 ?? row.going_count),
    minMembers: numOrNull(row.min_members2), distanceM: numOrNull(row.distance_m2 ?? row.distance_m),
    paceGroups: groups.length ? groups : row.pace_label ? [String(row.pace_label)] : [], paceLabel: str(row.pace_label),
    pin: pinLat !== null && pinLon !== null ? toPin({ lat: pinLat, lon: pinLon, label: row.pin_label, hint: row.pin_hint }) : null,
    hint: str(row.pin_hint),
    place: row.place_name && placeLat !== null && placeLon !== null ? { name: String(row.place_name), category: str(row.place_category), lat: placeLat, lon: placeLon } : null,
    mine: str(row.my_status),
    attendanceCheckedAt: str(row.attendance_checked_at),
  };
}

/** 시 · 군 · 구 여러 곳의 정모(모집 중 · 확정, 날짜순). 회원만 · 만 19세 미만은 0줄(서버 RLS). */
export async function listMeetupsIn(db: LiveDb, regionCodes: readonly string[], options: { from?: string | null; limit?: number } = {}): Promise<LiveResult<MeetupInRegion[]>> {
  const codes = [...new Set(regionCodes.map((c) => String(c ?? "").trim()).filter((c) => c.length >= 2 && c.length <= 40))];
  if (codes.length === 0) return { ok: true, data: [] };
  if (codes.length > MEETUP_V2_LIMITS.listRegionsMax) return fail("INVALID_INPUT", "동네 1~30곳");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? MEETUP_V2_LIMITS.listMax), 1), MEETUP_V2_LIMITS.listMax);
  return done(await db.rpc<Row[]>(LIVE_RPC.listMeetupsIn, { p_region_codes: codes, p_from: options.from ?? null, p_limit: limit }), (rows) =>
    (rows ?? []).map(toMeetupInRegion));
}

// ── 손님용 정모 수(meetup_counts_in · ⑲) ───────────────────────────────────────────────────────────
// 손님도 부름. 동네 · 날짜별 "수"만(제목 · 시각 · 핀 · 연 사람 · id 없음) → "구로구 이번 주 정모 5개" · 가입하고 보기.

export type MeetupCountLine = { regionCode: string; day: string; weekday: number; meetups: number };
export type MeetupCounts = { lines: MeetupCountLine[]; total: number; byRegion: Record<string, number> };

export async function meetupCountsIn(db: LiveDb, regionCodes: readonly string[], options: { from?: string | null; days?: number } = {}): Promise<LiveResult<MeetupCounts>> {
  const codes = [...new Set(regionCodes.map((c) => String(c ?? "").trim()).filter((c) => c.length >= 2 && c.length <= 40))];
  if (codes.length === 0) return { ok: true, data: { lines: [], total: 0, byRegion: {} } };
  if (codes.length > MEETUP_V2_LIMITS.listRegionsMax) return fail("INVALID_INPUT", "동네 1~30곳");
  if (options.from && !/^\d{4}-\d{2}-\d{2}$/.test(options.from)) return fail("INVALID_INPUT", "오늘부터 14일 안");
  const days = Math.min(Math.max(Math.trunc(options.days ?? 7), 1), 14);
  const args: Record<string, unknown> = { p_region_codes: codes, p_days: days };
  if (options.from) args.p_from = options.from;
  return done(await db.rpc<Row[]>(LIVE_RPC.meetupCountsIn, args), (rows) => {
    const lines = (rows ?? []).map((row) => ({ regionCode: String(row.region_code), day: String(row.day).slice(0, 10), weekday: num(row.weekday), meetups: num(row.meetups) }));
    const byRegion: Record<string, number> = {};
    for (const line of lines) byRegion[line.regionCode] = (byRegion[line.regionCode] ?? 0) + line.meetups;
    return { lines, total: lines.reduce((a, b) => a + b.meetups, 0), byRegion };
  });
}

// ── 톡방 4묶음(list_room_groups) · 동네 방 · 대회 방 ─────────────────────────────────────────────────

export const ROOM_GROUP_KEYS = ["mine", "dong", "meetup_race", "topic"] as const;
export type RoomGroupKey = (typeof ROOM_GROUP_KEYS)[number];
/** 방 5종(+ 옛 크루 방). 서버 room_type_of 와 같은 값. */
export type RoomTypeV2 = "dong" | "race" | "meetup" | "topic" | "crew";
export type RoomGroupLine = {
  group: RoomGroupKey;
  /** 동네 방이 아직 없으면 null(들어가기 = joinDongRoom). */
  roomId: string | null;
  title: string;
  roomType: RoomTypeV2;
  status: RoomStatus;
  memberCount: number;
  joined: boolean;
  /** 들어간 방만(안 들어간 방은 null — 글 내용은 멤버만 봄). 99에서 멈춤. */
  unread: number | null;
  last: { body: string; sender: string | null; at: string } | null;
  regionCode: string | null;
  sido: string | null;
  meetupId: string | null;
  meetupStartsAt: string | null;
  raceId: string | null;
  raceDate: string | null;
  closesAt: string | null;
  sortAt: string | null;
};
export type RoomGroups = Record<RoomGroupKey, RoomGroupLine[]>;

const ROOM_TYPES = new Set<RoomTypeV2>(["dong", "race", "meetup", "topic", "crew"]);
export function toRoomGroupLine(row: Row): RoomGroupLine | null {
  const group = String(row.grp) as RoomGroupKey;
  if (!(ROOM_GROUP_KEYS as readonly string[]).includes(group)) return null;
  const type = String(row.room_type ?? "topic") as RoomTypeV2;
  const at = str(row.last_at);
  return {
    group,
    roomId: str(row.room_id),
    title: String(row.title ?? ""),
    roomType: ROOM_TYPES.has(type) ? type : "topic",
    status: (row.status as RoomStatus) ?? "paused",
    memberCount: num(row.member_count),
    joined: row.joined === true,
    unread: row.joined === true ? num(row.unread) : null,
    last: row.joined === true && at && row.last_body !== null && row.last_body !== undefined ? { body: String(row.last_body), sender: str(row.last_sender), at } : null,
    regionCode: str(row.region_code),
    sido: str(row.sido),
    meetupId: str(row.meetup_id),
    meetupStartsAt: str(row.meetup_starts_at),
    raceId: str(row.race_id),
    raceDate: str(row.race_date)?.slice(0, 10) ?? null,
    closesAt: str(row.closes_at),
    sortAt: str(row.sort_at),
  };
}

/** 줄들을 4묶음으로. 묶음 안 순서는 서버 순서(최근 말 · 들어간 때 먼저) 그대로. */
export function groupRoomLines(lines: readonly RoomGroupLine[]): RoomGroups {
  const out: RoomGroups = { mine: [], dong: [], meetup_race: [], topic: [] };
  for (const line of lines) out[line.group].push(line);
  return out;
}

/** 내 방의 안 읽은 수 합(같은 방이 여러 묶음에 나와도 한 번). 99+ 표시는 화면이. */
export function unreadTotal(groups: RoomGroups): number {
  const seen = new Map<string, number>();
  for (const key of ROOM_GROUP_KEYS) for (const line of groups[key]) if (line.roomId && line.joined && line.unread) seen.set(line.roomId, line.unread);
  return [...seen.values()].reduce((a, b) => a + b, 0);
}

/** 톡방 4묶음(회원만). regionCode 가 없으면 내 프로필 동네. */
export async function listRoomGroups(db: LiveDb, regionCode: string | null = null): Promise<LiveResult<RoomGroups>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.roomGroups, { p_region_code: regionCode }), (rows) =>
    groupRoomLines((rows ?? []).map(toRoomGroupLine).filter((line): line is RoomGroupLine => line !== null)));
}

export type JoinedRoomV2 = { roomId: string; status: RoomStatus; memberCount: number | null; already: boolean };
const toJoined = (raw: Row | null): JoinedRoomV2 => ({
  roomId: String(raw?.room_id ?? ""),
  status: (raw?.status as RoomStatus) ?? "open",
  memberCount: raw?.member_count === undefined || raw?.member_count === null ? null : num(raw.member_count),
  already: raw?.already === true,
});

/** 우리 동네 방(시·군·구). 아직 없으면 서버가 만들고 들어감. */
export async function joinDongRoom(db: LiveDb, regionCode: string, rulesAgreed: boolean): Promise<LiveResult<JoinedRoomV2>> {
  if (!rulesAgreed) return fail("RULES_REQUIRED", "규칙 3줄 동의 필요");
  if (!regionCode.trim()) return fail("INVALID_REGION", "동네를 다시 골라 주세요");
  await agreeCommunityRules(db);
  return done(await db.rpc<Row>(LIVE_RPC.joinDongRoom, { p_region_code: regionCode, p_rules_agreed: true }), toJoined);
}

/** 대회 방(운영이 만든 방). 없으면 ROOM_NOT_FOUND "대회 방 준비 중". */
export async function joinRaceRoom(db: LiveDb, raceId: string, rulesAgreed: boolean): Promise<LiveResult<JoinedRoomV2>> {
  if (!rulesAgreed) return fail("RULES_REQUIRED", "규칙 3줄 동의 필요");
  if (!raceId.trim()) return fail("ROOM_NOT_FOUND", "대회 방 준비 중");
  await agreeCommunityRules(db);
  return done(await db.rpc<Row>(LIVE_RPC.joinRaceRoom, { p_race_id: raceId, p_rules_agreed: true }), toJoined);
}

/** 이전 말 더 보기의 기준: 지금 가진 말 중 가장 오래된 시각(없으면 null = 처음 불러오기). api.listMessages({ before }) 에 넘김. */
export function olderCursor(messages: readonly Pick<LiveMessage, "createdAt">[]): string | null {
  let oldest: string | null = null;
  for (const m of messages) if (oldest === null || Date.parse(m.createdAt) < Date.parse(oldest)) oldest = m.createdAt;
  return oldest;
}
/** 앞에 붙일 옛 말 + 지금 말(같은 id 는 한 번). */
export function mergeOlder<T extends Pick<LiveMessage, "id">>(older: readonly T[], current: readonly T[]): T[] {
  const have = new Set(current.map((m) => m.id));
  return [...older.filter((m) => !have.has(m.id)), ...current];
}

// ── 피드(ov13 함수 7개) ────────────────────────────────────────────────────────────────────────────

/** 서버 create_feed_post 와 같은 값. */
export const FEED_TOPICS = ["러닝일상", "대회후기", "러닝화", "질문", "응원"] as const;
export const FEED_REGIONS = ["서울", "경기", "인천", "부산", "대구", "대전", "광주", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"] as const;
export const FEED_POST_MAX = 300;
export const FEED_COMMENT_MAX = 200;
export const FEED_PAGE_MAX = 50;
export type FeedScope = "all" | "region" | "rooms" | "mine";
export type FeedPost = {
  id: string; authorId: string; authorNickname: string; authorColor: string | null; body: string; topic: string | null; region: string | null;
  createdAt: string; editedAt: string | null; run: { km: number | null; sec: number | null; paceSec: number | null } | null;
  cheerCount: number; commentCount: number; cheered: boolean; mine: boolean;
};
export type FeedCursor = { before: string; beforeId: string };
export type FeedComment = { id: string; postId: string; authorId: string; authorNickname: string; authorColor: string | null; body: string; createdAt: string; editedAt: string | null; mine: boolean };

export function toFeedPost(row: Row): FeedPost {
  const km = numOrNull(row.run_km), sec = numOrNull(row.run_sec), pace = numOrNull(row.run_pace_sec);
  return {
    id: String(row.id), authorId: String(row.author_id), authorNickname: String(row.author_nickname ?? ""), authorColor: str(row.author_color),
    body: String(row.body ?? ""), topic: str(row.topic), region: str(row.region),
    createdAt: String(row.created_at), editedAt: str(row.edited_at),
    run: km === null && sec === null ? null : { km, sec, paceSec: pace },
    cheerCount: num(row.cheer_count), commentCount: num(row.comment_count), cheered: row.cheered === true, mine: row.mine === true,
  };
}
const toFeedComment = (row: Row): FeedComment => ({
  id: String(row.id), postId: String(row.post_id), authorId: String(row.author_id), authorNickname: String(row.author_nickname ?? ""),
  authorColor: str(row.author_color), body: String(row.body ?? ""), createdAt: String(row.created_at), editedAt: str(row.edited_at), mine: row.mine === true,
});

/** 피드 한 쪽. next 가 있으면 다음 쪽 기준(마지막 줄의 시각 · id). */
export async function listFeed(db: LiveDb, options: { scope?: FeedScope; region?: string | null; cursor?: FeedCursor | null; limit?: number } = {}): Promise<LiveResult<{ posts: FeedPost[]; next: FeedCursor | null }>> {
  const scope = options.scope ?? "all";
  if (scope === "region" && !options.region) return fail("INVALID_INPUT", "보기 확인");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 20), 1), FEED_PAGE_MAX);
  return done(await db.rpc<Row[]>(LIVE_RPC.listFeed, {
    p_scope: scope, p_region: scope === "region" ? options.region : null,
    p_before: options.cursor?.before ?? null, p_before_id: options.cursor?.beforeId ?? null, p_limit: limit,
  }), (rows) => {
    const posts = (rows ?? []).map(toFeedPost);
    const last = posts.at(-1);
    return { posts, next: posts.length === limit && last ? { before: last.createdAt, beforeId: last.id } : null };
  });
}

export type CreateFeedPostInput = { body: string; topic?: string | null; region?: string | null; activityId?: string | null; runKm?: number | null; runSec?: number | null };
export function feedPostProblem(input: CreateFeedPostInput): LiveError | null {
  const body = String(input.body ?? "").trim();
  if ([...body].length < 1 || [...body].length > FEED_POST_MAX) return { code: "INVALID_INPUT", text: "글 300자까지" };
  if (input.topic && !(FEED_TOPICS as readonly string[]).includes(input.topic)) return { code: "INVALID_INPUT", text: "글 300자까지" };
  if (input.region && !(FEED_REGIONS as readonly string[]).includes(input.region)) return { code: "INVALID_INPUT", text: "글 300자까지" };
  if (input.runKm !== null && input.runKm !== undefined && (!Number.isFinite(input.runKm) || input.runKm < 0 || input.runKm > 300)) return { code: "INVALID_INPUT", text: "글 300자까지" };
  if (input.runSec !== null && input.runSec !== undefined && (!Number.isInteger(input.runSec) || input.runSec < 60 || input.runSec > 86_400)) return { code: "INVALID_INPUT", text: "글 300자까지" };
  return null;
}
export async function createFeedPost(db: LiveDb, input: CreateFeedPostInput): Promise<LiveResult<{ id: string; masked: boolean; warning: string | null }>> {
  const problem = feedPostProblem(input);
  if (problem) return { ok: false, error: problem };
  return done(await db.rpc<Row>(LIVE_RPC.createFeedPost, {
    p_body: input.body.trim(), p_topic: input.topic ?? null, p_region: input.region ?? null,
    p_activity_id: input.activityId ?? null, p_run_km: input.activityId ? null : input.runKm ?? null, p_run_sec: input.activityId ? null : input.runSec ?? null,
  }), (raw) => ({ id: String(raw?.id), masked: raw?.masked === true, warning: str(raw?.warning) }));
}

export async function cheerPost(db: LiveDb, postId: string, on = true): Promise<LiveResult<{ cheered: boolean; cheerCount: number }>> {
  return done(await db.rpc<Row>(LIVE_RPC.cheerPost, { p_post_id: postId, p_on: on }), (raw) => ({ cheered: raw?.cheered === true, cheerCount: num(raw?.cheer_count) }));
}

export async function addFeedComment(db: LiveDb, postId: string, body: string): Promise<LiveResult<{ id: string; masked: boolean; warning: string | null }>> {
  const text = String(body ?? "").trim();
  if ([...text].length < 1 || [...text].length > FEED_COMMENT_MAX) return fail("INVALID_INPUT", "댓글 200자까지");
  return done(await db.rpc<Row>(LIVE_RPC.addFeedComment, { p_post_id: postId, p_body: text }), (raw) => ({ id: String(raw?.id), masked: raw?.masked === true, warning: str(raw?.warning) }));
}

/** 댓글(오래된 것부터). after 로 더 보기. */
export async function listFeedComments(db: LiveDb, postId: string, options: { after?: string | null; limit?: number } = {}): Promise<LiveResult<FeedComment[]>> {
  return done(await db.rpc<Row[]>(LIVE_RPC.listFeedComments, { p_post_id: postId, p_after: options.after ?? null, p_limit: Math.min(Math.max(Math.trunc(options.limit ?? 50), 1), 100) }),
    (rows) => (rows ?? []).map(toFeedComment));
}

export async function deleteFeedPost(db: LiveDb, postId: string): Promise<LiveResult<boolean>> {
  return done(await db.rpc<boolean>(LIVE_RPC.deleteFeedPost, { p_post_id: postId }), (raw) => raw === true);
}
export async function deleteFeedComment(db: LiveDb, commentId: string): Promise<LiveResult<boolean>> {
  return done(await db.rpc<boolean>(LIVE_RPC.deleteFeedComment, { p_comment_id: commentId }), (raw) => raw === true);
}

// ── 보이는 동안만(용량: 숨긴 탭은 받지 않음) ──────────────────────────────────────────────────────────

type VisibilityDoc = {
  visibilityState: string;
  addEventListener(type: "visibilitychange", fn: () => void): void;
  removeEventListener(type: "visibilitychange", fn: () => void): void;
};
type Timers = { setInterval(fn: () => void, ms: number): unknown; clearInterval(id: unknown): void };
const realTimers: Timers = { setInterval: (fn, ms) => setInterval(fn, ms), clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>) };

/** 화면이 보일 때만 every 마다 run(보이게 되면 바로 한 번). 방 목록 · 안 읽은 수(60초). 끄는 함수를 돌려줌. */
export function pollWhileVisible(doc: VisibilityDoc, run: () => void, every = 60_000, timers: Timers = realTimers): () => void {
  let timer: unknown = null;
  const stop = () => { if (timer !== null) { timers.clearInterval(timer); timer = null; } };
  const sync = () => {
    if (doc.visibilityState === "visible") {
      if (timer === null) { run(); timer = timers.setInterval(run, every); }
    } else stop();
  };
  doc.addEventListener("visibilitychange", sync);
  sync();
  return () => { stop(); doc.removeEventListener("visibilitychange", sync); };
}

/** 화면이 보일 때만 구독(방 안 실시간). 숨기면 끊고, 다시 보이면 다시 구독 + onResume(놓친 말 다시 받기). */
export function subscribeWhileVisible(doc: VisibilityDoc, subscribe: () => () => void, onResume?: () => void): () => void {
  let off: (() => void) | null = null;
  let started = false;
  const sync = () => {
    if (doc.visibilityState === "visible") {
      if (!off) { off = subscribe(); if (started) onResume?.(); started = true; }
    } else if (off) { off(); off = null; }
  };
  doc.addEventListener("visibilitychange", sync);
  sync();
  return () => { if (off) { off(); off = null; } doc.removeEventListener("visibilitychange", sync); };
}
