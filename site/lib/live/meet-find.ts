// 정모 찾기 서버 창구(⑲ 19-M1 · 19-S2 #228 의 list_meetups_in · meetup_counts_in).
// 보내는 것은 시·군·구 이름(열쇠) 목록뿐 — 기준점 · 지도 범위 · 좌표는 보내지 않는다(62-A ① · 63-1 자료).
// 서버에 그 함수가 아직 없으면(PGRST202 · 운영 적용 전) missing 을 돌려주고, 화면은 그 기능을 숨기거나 옛 목록(listMeetups)을 쓴다.
// #228 이 next 에 들어오면 이름은 LIVE_RPC.listMeetupsIn · meetupCountsIn 과 같다(같은 함수 · 같은 인자 · tests/meet-find.test.mjs 가 SQL 과 맞춰 봄).
import type { DbError, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import type { MeetupStatus } from "./types";
import { LIVE_RPC } from "./api";
import { meetupV2Payload, meetupV2Problem, type CreateMeetupV2Input } from "./meet-v2";

export const MEET_FIND_RPC = { listMeetupsIn: "list_meetups_in", meetupCountsIn: "meetup_counts_in" } as const;
/** 한 번에 시·군·구 1~30곳 · 200줄(서버와 같음). */
export const MEET_FIND_LIMITS = { regionsMax: 30, listMax: 200 } as const;

type Row = Record<string, unknown>;
export type FindResult<T> = { ok: true; data: T } | { ok: false; missing: true } | { ok: false; missing: false; error: LiveError };

const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const numOrNull = (value: unknown) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const str = (value: unknown) => (value === null || value === undefined || value === "" ? null : String(value));

/** 서버에 함수가 없음(PostgREST "함수 못 찾음" · 스키마 캐시에 없음). */
export const isMissingFn = (error: DbError | null | undefined) => Boolean(error && (error.code === "PGRST202" || /could not find the function/i.test(error.message ?? "")));

/** 동네 이름 정리: 빈칸 · 겹침 빼기 · 2~40자. */
export function cleanCodes(codes: readonly string[]): string[] {
  return [...new Set(codes.map((code) => String(code ?? "").trim()).filter((code) => code.length >= 2 && code.length <= 40))];
}

export type FoundMeetup = {
  id: string; hostId: string; roomId: string | null; placeId: string; regionCode: string | null;
  title: string; startsAt: string; status: MeetupStatus; beginnerWelcome: boolean;
  capacity: number; goingCount: number; distanceM: number | null; paceGroups: string[];
  /** 지도 핀(소수 넷째 자리) 또는 null = 장소 자리. */
  pin: { lat: number; lon: number; label: string } | null;
  /** 눈에 띄는 것(있을 때만). */
  hint: string | null;
  place: { name: string; category: string | null; lat: number; lon: number } | null;
  mine: string | null;
};

export function toFoundMeetup(row: Row): FoundMeetup {
  const groups = Array.isArray(row.pace_groups) ? row.pace_groups.map(String) : [];
  const pinLat = numOrNull(row.pin_lat);
  const pinLon = numOrNull(row.pin_lon);
  const placeLat = numOrNull(row.place_lat);
  const placeLon = numOrNull(row.place_lon);
  return {
    id: String(row.id), hostId: String(row.host_id ?? ""), roomId: str(row.room_id), placeId: String(row.meet_place_id ?? ""), regionCode: str(row.region_code),
    title: String(row.title ?? ""), startsAt: String(row.starts_at), status: (row.status as MeetupStatus) ?? "recruiting", beginnerWelcome: row.beginner_welcome === true,
    capacity: num(row.capacity2 ?? row.capacity), goingCount: num(row.going_count2 ?? row.going_count), distanceM: numOrNull(row.distance_m2 ?? row.distance_m),
    paceGroups: groups.length ? groups : row.pace_label ? [String(row.pace_label)] : [],
    pin: pinLat !== null && pinLon !== null ? { lat: pinLat, lon: pinLon, label: String(row.pin_label ?? "") } : null,
    hint: str(row.pin_hint),
    place: row.place_name && placeLat !== null && placeLon !== null ? { name: String(row.place_name), category: str(row.place_category), lat: placeLat, lon: placeLon } : null,
    mine: str(row.my_status),
  };
}

/** 시·군·구 여러 곳의 정모(회원). 30곳 넘으면 30곳씩 나눠 부르고 합친다(전국으로 넓힐 때). */
export async function listMeetupsNear(db: LiveDb, regionCodes: readonly string[]): Promise<FindResult<FoundMeetup[]>> {
  const codes = cleanCodes(regionCodes);
  if (codes.length === 0) return { ok: true, data: [] };
  const chunks = Array.from({ length: Math.ceil(codes.length / MEET_FIND_LIMITS.regionsMax) }, (_, i) => codes.slice(i * MEET_FIND_LIMITS.regionsMax, (i + 1) * MEET_FIND_LIMITS.regionsMax));
  const results = await Promise.all(chunks.map((part) => db.rpc<Row[]>(MEET_FIND_RPC.listMeetupsIn, { p_region_codes: part, p_from: null, p_limit: MEET_FIND_LIMITS.listMax })));
  const out = new Map<string, FoundMeetup>();
  for (const result of results) {
    if (isMissingFn(result.error)) return { ok: false, missing: true };
    if (result.error) return { ok: false, missing: false, error: toLiveError(result.error)! };
    for (const row of result.data ?? []) { const meetup = toFoundMeetup(row); out.set(meetup.id, meetup); }
  }
  return { ok: true, data: [...out.values()] };
}

/** 손님용: 시·군·구마다 오늘부터 7일 정모 수 한 줄. 3개 이상이면 수 · 1~2개면 few("있어요") · 0개 동네는 줄 없음. */
export type RegionCount = { code: string; meetups: number | null; few: boolean };

export async function countMeetupsIn(db: Pick<LiveDb, "rpc">, regionCodes: readonly string[]): Promise<FindResult<RegionCount[]>> {
  const codes = cleanCodes(regionCodes).slice(0, MEET_FIND_LIMITS.regionsMax);
  if (codes.length === 0) return { ok: true, data: [] };
  const result = await db.rpc<Row[]>(MEET_FIND_RPC.meetupCountsIn, { p_region_codes: codes });
  if (isMissingFn(result.error)) return { ok: false, missing: true };
  if (result.error) return { ok: false, missing: false, error: toLiveError(result.error)! };
  return {
    ok: true,
    // 0개(이하) 줄은 few 표시가 있어도 버림 — "있어요"로 그리면 없는 정모를 있다고 하는 것.
    data: (result.data ?? []).flatMap((row) => {
      const n = numOrNull(row.meetups);
      if (n !== null && n <= 0) return [];
      const few = row.few === true || n === null || n < 3;
      return [{ code: String(row.region_code), meetups: few ? null : n, few }];
    }),
  };
}

/** 눈에 띄는 것 칸을 보여도 되는지: 같은 migration(#228)의 meetup_counts_in 이 있으면 pin_hint 도 있다. 없으면 칸을 숨긴다(가짜 동작 금지). */
export async function hintSupported(db: Pick<LiveDb, "rpc">): Promise<boolean> {
  const result = await db.rpc<Row[]>(MEET_FIND_RPC.meetupCountsIn, { p_region_codes: ["서울 중구"] });
  return !isMissingFn(result.error);
}

// ── 정모 열기 + 눈에 띄는 것(#228 create_meetup_at 의 pin.hint · 장소 고르기면 맨 위 hint) ──
// meet-v2.ts 의 검사 · 보낼 모양을 그대로 쓰고 hint 한 칸만 더한다. hint 가 비면 옛 모양 그대로(서버에 칸이 없어도 됨).

/** 서버 40자 · 입력 칸 30자(62-15 ⑨). */
export const PIN_HINT_INPUT_MAX = 30;
/** 입력 칸은 30자(서버는 1~40자 — 여유를 둠). */
export const cleanHint = (hint: string | null | undefined) => { const clean = String(hint ?? "").trim().replace(/\s+/g, " "); return clean ? [...clean].slice(0, PIN_HINT_INPUT_MAX).join("") : null; };

export function createPayload(input: CreateMeetupV2Input, hint: string | null): Record<string, unknown> {
  const p = meetupV2Payload(input);
  const h = cleanHint(hint);
  if (!h) return p;
  if (p.pin && typeof p.pin === "object") p.pin = { ...(p.pin as Row), hint: h };
  else p.hint = h;
  return p;
}

export type CreatedAt = { meetupId: string; status: MeetupStatus; regionCode: string | null };

/** create_meetup_at 한 번. 함수가 없으면(운영 적용 전) missing → 화면이 옛 create_meetup(로봄 장소) 길로. */
export async function createMeetupHere(db: LiveDb, input: CreateMeetupV2Input, hint: string | null, now = new Date()): Promise<FindResult<CreatedAt>> {
  const problem = meetupV2Problem(input, now);
  if (problem) return { ok: false, missing: false, error: problem };
  const result = await db.rpc<Row>(LIVE_RPC.createMeetupAt, { p: createPayload(input, hint) });
  if (isMissingFn(result.error)) return { ok: false, missing: true };
  if (result.error) return { ok: false, missing: false, error: toLiveError(result.error)! };
  const raw = result.data;
  // 정모 id 가 없는 답(함수가 아직 옛 모양 · 시험용 가짜 창구)은 연 것으로 치지 않음 → 화면이 옛 길로.
  if (!raw?.meetup_id) return { ok: false, missing: true };
  return { ok: true, data: { meetupId: String(raw.meetup_id), status: (raw?.status as MeetupStatus) ?? "recruiting", regionCode: str(raw?.region_code) } };
}
