// 대개편 v2 ⑱ — 기기끼리 맞추기 서버 창구(supabase/migrations/20261212090000_v2s_sync.sql). 화면 틀 없이 쓰는 자료 층.
// 블록 줄 모양은 lib/blocks/types.ts(가지 v2/blocks-types 25d7511)의 BlockLine · Block 그대로 받는다 — 여기서는 서버가 보는 칸만 적는다.
// 서버가 다시 검사하므로 여기 검사는 "보내기 전에 같은 코드로 미리 막기"용(한도 · 이름은 tests/sync-v2.test.mjs 가 migration 과 맞춰 봄).
// 서버에 보내지 않는 것: 몸 자료(몸무게 · 키 · 나이 · 심박 최대값 …) · GPS 길 · 워치 원자료 — 열쇠 이름으로 막는다(BODY_DATA_NOT_STORED).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { LIVE_RPC } from "./api";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;
const fail = (code: string): { ok: false; error: LiveError } => ({ ok: false, error: { code, text: SYNC_TEXT[code as keyof typeof SYNC_TEXT] ?? "입력 확인" } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  return { ok: true, data: map(result.data as T) };
}
const num = (value: unknown, fallback = 0) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? fallback : Number(value));
const numOrNull = (value: unknown) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const str = (value: unknown) => (value === null || value === undefined ? null : String(value));
const obj = (value: unknown): Row => (value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {});

// ── 서버와 같은 한도 · 이름 ──────────────────────────────────────────────────────────────────────────

/** 스위치 sync.limits 가 꺼져 있을 때(기본)의 서버 한도. 켜면 서버 값이 이긴다(서버가 다시 검사).
 *  개수 한도(routines · workouts · favorites)는 스위치 sync.tier_limits(기본 꺼짐)로 무료 · 프리미엄을 나눌 수 있어 창구는 미리 세지 않는다 — 서버 SYNC_ITEMS_FULL 만 본다. */
export const SYNC_LIMITS = {
  lineBytes: 16384, itemBytes: 16384, maxDepth: 10, linesPerDay: 2, blocksPerLine: 12, movesPerRoutine: 40,
  routines: 50, workouts: 50, favorites: 500, batch: 31, dateBackDays: 400, dateAheadDays: 400, resumeBytes: 2000,
  mergeGapSec: 600, mergeOverlapPct: 70,
} as const;
export type SyncLimits = { [K in keyof typeof SYNC_LIMITS]: number };

/** 블록 종류 7(lib/blocks/types.ts BLOCK_KINDS 와 같은 순서 · 이름). */
export const SYNC_BLOCK_KINDS = ["warmup", "run", "walk", "drill", "strength", "cooldown", "rest"] as const;
export type SyncBlockKind = (typeof SYNC_BLOCK_KINDS)[number];
export type SyncSlot = "am" | "pm" | null;
export const SYNC_ITEM_KINDS = ["day", "routine", "workout"] as const;
export type SyncItemKind = (typeof SYNC_ITEM_KINDS)[number];
export const SYNC_FAVORITE_KINDS = ["course", "workout"] as const;
export type SyncFavoriteKind = (typeof SYNC_FAVORITE_KINDS)[number];

export const SYNC_ID = /^[A-Za-z0-9_-]{1,64}$/;
export const SYNC_FAVORITE_ID = /^[a-zA-Z0-9_-]{1,150}$/;
/** 서버 sync_doc_problem 과 같은 열쇠 목록(소문자로 바꾸고 _ - 빈칸을 뺀 뒤 비교). */
export const SYNC_BODY_KEY = /^(weight|weightkg|height|heightcm|age|birth|birthyear|birthday|bmi|bodyfat|bodyweight|hrmax|maxhr|heartratemax|restinghr|resthr|sex|gender|lat|lng|lon|latitude|longitude|latlng|coords|coordinates|polyline|gps|gpstrack|route|routepoints|trackpoints|points)$/;

/** 서버 오류 코드 → 화면 한 줄(서버 hint 와 같은 글). */
export const SYNC_TEXT = {
  INVALID_INPUT: "입력 확인",
  SYNC_TOO_BIG: "너무 큼",
  SYNC_TOO_DEEP: "너무 깊음",
  SYNC_TOO_MANY_BLOCKS: "블록 수 한도",
  BODY_DATA_NOT_STORED: "몸 자료 · 위치는 기기에만",
  SYNC_DATE_RANGE: "날짜 범위 밖",
  SYNC_DAY_FULL: "하루 줄 수 한도",
  SYNC_ITEMS_FULL: "저장 개수 한도",
  SYNC_BATCH_LIMIT: "한 번에 보내는 수 한도",
  NOTHING_TO_REVERT: "되돌릴 것 없음",
  NOT_FOUND: "없음",
  RUNS_NOT_SAME: "같은 달리기 아님",
  RUN_ALREADY_MERGED: "이미 합친 기록",
} as const;
export type SyncCode = keyof typeof SYNC_TEXT;

// ── 설정(운동 쪽만 · 서버 sync_settings_ok 와 같은 이름 · 범위) ──
export type SyncSettings = {
  metronome_on?: boolean; metronome_bpm?: number; metronome_walk_bpm?: number; metronome_by_block?: boolean;
  voice_on?: boolean; voice?: string; voice_volume?: number; music_duck?: boolean;
  /** 준비 · 마무리 저절로 넣기: 늘 넣기 · 묻기 · 안 넣기. */
  auto_blocks?: "always" | "ask" | "never";
  auto_advance?: boolean; auto_advance_sec?: number; countdown_sec?: number;
  fit_level?: number; walk_speed?: "easy" | "brisk" | "fast"; keep_screen_on?: boolean;
};
export type SyncSettingsPatch = { [K in keyof SyncSettings]?: SyncSettings[K] | null };
const SETTING_BOOL = ["metronome_on", "metronome_by_block", "voice_on", "music_duck", "auto_advance", "keep_screen_on"] as const;
export const SYNC_SETTING_RANGE = {
  metronome_bpm: [150, 220], metronome_walk_bpm: [90, 160], voice_volume: [0, 100], auto_advance_sec: [0, 30], countdown_sec: [0, 10], fit_level: [0, 8],
} as const;
export const SYNC_SETTING_KEYS = [...SETTING_BOOL, ...Object.keys(SYNC_SETTING_RANGE), "voice", "auto_blocks", "walk_speed"] as readonly string[];

// ── 자료 모양 ──────────────────────────────────────────────────────────────────────────────────────

/** 서버가 보는 블록 칸(나머지 칸은 그대로 실려 감 — lib/blocks Block). */
export type SyncBlock = { id: string; kind: SyncBlockKind } & Record<string, unknown>;
/** 보낼 블록 줄 = lib/blocks BlockLine(id · date · slot · blocks · name? · updatedAt) + 하루 안 차례 seq. */
export type SyncLineInput<B extends SyncBlock = SyncBlock> = {
  id: string; date: string; slot: SyncSlot; blocks: B[]; name?: string | null; updatedAt: number; seq?: number; schemaVersion?: number;
};
export type SyncLine<B extends SyncBlock = SyncBlock> = {
  id: string; date: string; slot: SyncSlot; seq: number; name: string | null; blocks: B[]; schemaVersion: number;
  /** 기기 시각(ms) — 서버에서 자른 값. lib/blocks BlockLine.updatedAt 에 넣으면 됨. */
  updatedAt: number; rev: number; serverAt: string; deleted: boolean; canRevert: boolean;
};
export type SyncPutResult = { id: string; applied: boolean; rev: number | null; serverAt: string | null; line: SyncLine | null };
export type SyncItem = {
  kind: SyncItemKind; id: string; name: string; body: Row; schemaVersion: number; updatedAt: number; rev: number; serverAt: string; deleted: boolean; canRevert: boolean;
};
export type SyncFavorite = { kind: SyncFavoriteKind; itemId: string; on: boolean; serverAt: string };
export type SyncResume = {
  lineId: string; date: string; blockIndex: number; stepIndex: number; sec: number; summary: Row | null; pausedAt: string;
  updatedAt: number; rev: number; serverAt: string; cleared: boolean;
};
export type RunMerge = {
  id: string; timerId: string; watchId: string; distanceFrom: "timer" | "watch"; startGapSec: number; overlapPct: number; split: boolean; serverAt: string;
  merged: {
    completedAt: string | null; durationSec: number | null; distanceKm: number | null; timerKm: number | null; watchKm: number | null;
    avgHr: number | null; maxHr: number | null; cadenceSpm: number | null; elevationGainM: number | null; planSessionId: string | null;
  } | null;
};
/** [오늘은 쉬기]로 정한 날(하루 한 줄). date 는 한국 날짜 'YYYY-MM-DD'(lib/records activeStreak 의 restDays 와 같은 꼴). */
export type SyncRestDay = { date: string; rest: boolean; updatedAt: number; rev: number; serverAt: string; canRevert: boolean };
export type SyncPull = {
  now: string; nextSince: string; full: boolean;
  lines: SyncLine[]; items: SyncItem[]; favorites: SyncFavorite[];
  settings: { settings: SyncSettings; rev: number; serverAt: string } | null;
  resume: SyncResume | null; merges: RunMerge[];
  /** 처음 가져오기엔 쉬는 날만, since 가져오기엔 쉬기를 푼 날(rest=false)도. */
  restDays: SyncRestDay[];
};

// ── 보내기 전 검사(서버와 같은 코드) ─────────────────────────────────────────────────────────────────

/** 서버 octet_length(jsonb::text) 와 같은 바이트 수(jsonb 글은 ": " · ", " 로 띄움). */
export function jsonbBytes(value: unknown): number {
  const text = (v: unknown): string => {
    if (v === null || v === undefined) return "null";
    if (Array.isArray(v)) return `[${v.map(text).join(", ")}]`;
    if (typeof v === "object") return `{${Object.entries(v as Row).filter(([, inner]) => inner !== undefined).map(([k, inner]) => `${JSON.stringify(k)}: ${text(inner)}`).join(", ")}}`;
    return JSON.stringify(v);
  };
  return new TextEncoder().encode(text(value)).length;
}

/** 서버 sync_doc_problem 과 같은 검사: 크기 → 깊이 → 몸 자료/위치 열쇠. 문제 없으면 null. */
export function docProblem(value: unknown, maxBytes: number, maxDepth: number): SyncCode | null {
  if (value === null || value === undefined) return "INVALID_INPUT";
  if (jsonbBytes(value) > maxBytes) return "SYNC_TOO_BIG";
  let deepest = 0;
  let bad = false;
  const walk = (v: unknown, depth: number) => {
    deepest = Math.max(deepest, depth);
    if (depth > maxDepth) return;
    if (Array.isArray(v)) { for (const inner of v) walk(inner, depth + 1); return; }
    if (v && typeof v === "object") {
      for (const [key, inner] of Object.entries(v as Row)) {
        if (SYNC_BODY_KEY.test(key.toLowerCase().replace(/[_\- ]/g, ""))) bad = true;
        walk(inner, depth + 1);
      }
    }
  };
  walk(value, 1);
  if (deepest > maxDepth) return "SYNC_TOO_DEEP";
  return bad ? "BODY_DATA_NOT_STORED" : null;
}

export function blocksProblem(blocks: unknown, maxBytes: number, limits: SyncLimits = SYNC_LIMITS): SyncCode | null {
  if (!Array.isArray(blocks)) return "INVALID_INPUT";
  if (blocks.length > limits.blocksPerLine) return "SYNC_TOO_MANY_BLOCKS";
  for (const block of blocks) {
    const b = block as Row | null;
    if (!b || typeof b !== "object" || Array.isArray(b) || typeof b.id !== "string" || [...b.id].length < 1 || [...b.id].length > 64
        || !(SYNC_BLOCK_KINDS as readonly string[]).includes(String(b.kind))) return "INVALID_INPUT";
  }
  return docProblem(blocks, maxBytes, limits.maxDepth);
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const dayIndex = (date: string) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86_400_000;
const realDate = (date: string) => DATE.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
/** 한국 날짜 'YYYY-MM-DD'. */
export const kstToday = (now = new Date()) => new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);

/** 블록 줄 하나(서버 sync_put_lines 와 같은 줄). today 는 한국 날짜. */
export function lineProblem(line: SyncLineInput, today = kstToday(), limits: SyncLimits = SYNC_LIMITS): SyncCode | null {
  if (!SYNC_ID.test(String(line.id ?? "")) || !Number.isFinite(line.updatedAt) || line.updatedAt < 0) return "INVALID_INPUT";
  if (!realDate(String(line.date ?? ""))) return "INVALID_INPUT";
  const diff = dayIndex(line.date) - dayIndex(today);
  if (diff < -limits.dateBackDays || diff > limits.dateAheadDays) return "SYNC_DATE_RANGE";
  if (line.slot !== null && line.slot !== undefined && line.slot !== "am" && line.slot !== "pm") return "INVALID_INPUT";
  if (line.seq !== undefined && (!Number.isInteger(line.seq) || line.seq < 0 || line.seq > 9)) return "INVALID_INPUT";
  if (line.name && [...line.name.trim()].length > 40) return "INVALID_INPUT";
  if (line.schemaVersion !== undefined && (!Number.isInteger(line.schemaVersion) || line.schemaVersion < 1 || line.schemaVersion > 100)) return "INVALID_INPUT";
  return blocksProblem(line.blocks, limits.lineBytes, limits);
}

/** 설정 고칠 칸(null = 지움)이 서버 sync_settings_ok 를 통과하는지. */
export function settingsProblem(patch: SyncSettingsPatch): SyncCode | null {
  const keys = Object.keys(patch);
  if (keys.length === 0) return "INVALID_INPUT";
  const body = docProblem(patch, 2000, 2);
  if (body) return body;
  for (const key of keys) {
    const value = (patch as Row)[key];
    if (!SYNC_SETTING_KEYS.includes(key)) return "INVALID_INPUT";
    if (value === null) continue;
    if ((SETTING_BOOL as readonly string[]).includes(key) && typeof value !== "boolean") return "INVALID_INPUT";
    const range = (SYNC_SETTING_RANGE as Record<string, readonly [number, number]>)[key];
    if (range && (!Number.isInteger(value) || (value as number) < range[0] || (value as number) > range[1])) return "INVALID_INPUT";
    if (key === "voice" && (typeof value !== "string" || !/^[a-z0-9_-]{1,24}$/.test(value))) return "INVALID_INPUT";
    if (key === "auto_blocks" && !["always", "ask", "never"].includes(String(value))) return "INVALID_INPUT";
    if (key === "walk_speed" && !["easy", "brisk", "fast"].includes(String(value))) return "INVALID_INPUT";
  }
  return null;
}

/** 같은 달리기인가(서버 merge_runs 와 같은 규칙): 시작 차이 ≤ gap 초 · 겹친 시간 > 짧은 쪽의 pct %. */
export function sameRun(
  a: { completedAt: string; durationSec: number },
  b: { completedAt: string; durationSec: number },
  limits: Pick<SyncLimits, "mergeGapSec" | "mergeOverlapPct"> = SYNC_LIMITS,
): { same: boolean; startGapSec: number; overlapPct: number } {
  const aEnd = Date.parse(a.completedAt) / 1000, bEnd = Date.parse(b.completedAt) / 1000;
  const aStart = aEnd - a.durationSec, bStart = bEnd - b.durationSec;
  const gap = Math.abs(Math.round(aStart - bStart));
  const overlap = Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
  const shorter = Math.max(1, Math.min(a.durationSec, b.durationSec));
  const overlapPct = Math.min(100, Math.floor((overlap * 100) / shorter));
  return { same: gap <= limits.mergeGapSec && overlap * 100 > limits.mergeOverlapPct * Math.min(a.durationSec, b.durationSec), startGapSec: gap, overlapPct };
}

// ── 보내는 모양 · 받는 모양 ───────────────────────────────────────────────────────────────────────────

/** BlockLine → 서버 줄. updatedAt(ms) 가 client_ms(나중 것이 남음의 기준). */
export function linePayload(line: SyncLineInput): Row {
  const p: Row = { id: line.id, date: line.date, slot: line.slot ?? null, blocks: line.blocks, client_ms: Math.max(0, Math.round(line.updatedAt)) };
  if (line.seq !== undefined) p.seq = line.seq;
  const name = line.name?.trim();
  if (name) p.name = name;
  if (line.schemaVersion !== undefined) p.schema_version = line.schemaVersion;
  return p;
}

export function toSyncLine(raw: unknown): SyncLine {
  const r = obj(raw);
  return {
    id: String(r.id ?? ""), date: String(r.date ?? ""), slot: r.slot === "am" || r.slot === "pm" ? r.slot : null, seq: num(r.seq),
    name: str(r.name), blocks: Array.isArray(r.blocks) ? (r.blocks as SyncBlock[]) : [], schemaVersion: num(r.schema_version, 1),
    updatedAt: num(r.client_ms), rev: num(r.rev), serverAt: String(r.updated_at ?? ""), deleted: r.deleted === true, canRevert: r.can_revert === true,
  };
}
export function toSyncItem(raw: unknown): SyncItem {
  const r = obj(raw);
  return {
    kind: String(r.kind) as SyncItemKind, id: String(r.id ?? ""), name: String(r.name ?? ""), body: obj(r.body), schemaVersion: num(r.schema_version, 1),
    updatedAt: num(r.client_ms), rev: num(r.rev), serverAt: String(r.updated_at ?? ""), deleted: r.deleted === true, canRevert: r.can_revert === true,
  };
}
export function toSyncResume(raw: unknown): SyncResume | null {
  if (!raw || typeof raw !== "object") return null;
  const r = obj(raw);
  return {
    lineId: String(r.line_id ?? ""), date: String(r.date ?? ""), blockIndex: num(r.block_index), stepIndex: num(r.step_index), sec: num(r.sec),
    summary: r.summary && typeof r.summary === "object" ? (r.summary as Row) : null, pausedAt: String(r.paused_at ?? ""),
    updatedAt: num(r.client_ms), rev: num(r.rev), serverAt: String(r.updated_at ?? ""), cleared: r.cleared === true,
  };
}
export function toRunMerge(raw: unknown): RunMerge {
  const r = obj(raw);
  const m = r.merged && typeof r.merged === "object" ? obj(r.merged) : null;
  return {
    id: String(r.id ?? ""), timerId: String(r.timer_id ?? ""), watchId: String(r.watch_id ?? ""), distanceFrom: r.distance_from === "watch" ? "watch" : "timer",
    startGapSec: num(r.start_gap_sec), overlapPct: num(r.overlap_pct), split: r.split === true, serverAt: String(r.updated_at ?? ""),
    merged: m && {
      completedAt: str(m.completed_at), durationSec: numOrNull(m.duration_sec), distanceKm: numOrNull(m.distance_km), timerKm: numOrNull(m.timer_km), watchKm: numOrNull(m.watch_km),
      avgHr: numOrNull(m.avg_hr), maxHr: numOrNull(m.max_hr), cadenceSpm: numOrNull(m.cadence_spm), elevationGainM: numOrNull(m.elevation_gain_m), planSessionId: str(m.plan_session_id),
    },
  };
}
const toFavorite = (raw: unknown): SyncFavorite => {
  const r = obj(raw);
  return { kind: String(r.kind) as SyncFavoriteKind, itemId: String(r.item_id ?? ""), on: r.on === true, serverAt: String(r.updated_at ?? "") };
};
export function toSyncRestDay(raw: unknown): SyncRestDay {
  const r = obj(raw);
  return { date: String(r.date ?? ""), rest: r.rest === true, updatedAt: num(r.client_ms), rev: num(r.rev), serverAt: String(r.updated_at ?? ""), canRevert: r.can_revert === true };
}
/** 쉬는 날 목록(이미 가진 것 + 새로 받은 것, 같은 날은 rev 큰 쪽) → activeStreak(records, restDays, today) 에 넣을 날짜들. */
export function restDates(days: readonly SyncRestDay[]): string[] {
  const latest = new Map<string, SyncRestDay>();
  for (const day of days) { const had = latest.get(day.date); if (!had || day.rev >= had.rev) latest.set(day.date, day); }
  return [...latest.values()].filter((day) => day.rest).map((day) => day.date).sort();
}
const toPutResult = (raw: unknown): SyncPutResult => {
  const r = obj(raw);
  return { id: String(r.id ?? ""), applied: r.applied === true, rev: numOrNull(r.rev), serverAt: str(r.updated_at), line: r.line ? toSyncLine(r.line) : null };
};

// ── 창구 ────────────────────────────────────────────────────────────────────────────────────────────

/** 가져오기: since(서버가 준 next_since) 뒤 바뀐 것만. 비우면 전부(지운 것 빼고). */
export async function pullSync(db: LiveDb, since?: string | null): Promise<LiveResult<SyncPull>> {
  return done(await db.rpc<Row>(LIVE_RPC.syncPull, since ? { p_since: since } : {}), (raw) => {
    const r = obj(raw);
    const s = r.settings && typeof r.settings === "object" ? obj(r.settings) : null;
    return {
      now: String(r.now ?? ""), nextSince: String(r.next_since ?? ""), full: r.full === true,
      lines: Array.isArray(r.lines) ? r.lines.map(toSyncLine) : [],
      items: Array.isArray(r.items) ? r.items.map(toSyncItem) : [],
      favorites: Array.isArray(r.favorites) ? r.favorites.map(toFavorite) : [],
      settings: s && { settings: obj(s.settings) as SyncSettings, rev: num(s.rev), serverAt: String(s.updated_at ?? "") },
      resume: toSyncResume(r.resume), merges: Array.isArray(r.merges) ? r.merges.map(toRunMerge) : [],
      restDays: Array.isArray(r.rest_days) ? r.rest_days.map(toSyncRestDay) : [],
    };
  });
}

/** 블록 줄 넣기 · 고치기(여러 줄 한 번에 — 날 옮기기는 두 줄). applied=false 면 line(서버 것)으로 바꿔 끼우면 됨. */
export async function putLines(db: LiveDb, lines: SyncLineInput[], today = kstToday()): Promise<LiveResult<SyncPutResult[]>> {
  if (lines.length === 0) return fail("INVALID_INPUT");
  if (lines.length > SYNC_LIMITS.batch) return fail("SYNC_BATCH_LIMIT");
  for (const line of lines) { const problem = lineProblem(line, today); if (problem) return fail(problem); }
  return done(await db.rpc<Row>(LIVE_RPC.syncPutLines, { p_lines: lines.map(linePayload) }), (raw) => (Array.isArray(obj(raw).results) ? (obj(raw).results as unknown[]).map(toPutResult) : []));
}
/** 블록 줄 지우기(지운 표시 — 되돌리기로 살릴 수 있음). */
export async function deleteLine(db: LiveDb, id: string, updatedAt: number): Promise<LiveResult<SyncPutResult>> {
  if (!SYNC_ID.test(id)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncPutLines, { p_lines: [{ id, deleted: true, client_ms: Math.max(0, Math.round(updatedAt)) }] }),
    (raw) => toPutResult((obj(raw).results as unknown[] | undefined)?.[0]));
}
/** 되돌리기 1단계(한 번 더 = 다시 하기). */
export async function revertLine(db: LiveDb, id: string): Promise<LiveResult<SyncLine>> {
  if (!SYNC_ID.test(id)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncRevertLine, { p_id: id }), toSyncLine);
}

export type SyncItemInput = { kind: SyncItemKind; id: string; name: string; body: Row; updatedAt: number; schemaVersion?: number };
/** 내 하루 저장(day: { blocks }) · 내 루틴(routine: { moves }) · 내 훈련(workout: { mode, … }). */
export async function putItem(db: LiveDb, item: SyncItemInput): Promise<LiveResult<{ applied: boolean; item: SyncItem | null }>> {
  const name = item.name?.trim() ?? "";
  if (!(SYNC_ITEM_KINDS as readonly string[]).includes(item.kind) || !SYNC_ID.test(item.id) || [...name].length < 1 || [...name].length > 40) return fail("INVALID_INPUT");
  const body = item.body ?? {};
  let problem: SyncCode | null = null;
  if (item.kind === "day") problem = blocksProblem(body.blocks, SYNC_LIMITS.itemBytes);
  else if (item.kind === "routine") {
    const moves = body.moves;
    if (!Array.isArray(moves) || moves.some((m) => !m || typeof m !== "object" || typeof (m as Row).moveId !== "string")) problem = "INVALID_INPUT";
    else if (moves.length > SYNC_LIMITS.movesPerRoutine) problem = "SYNC_TOO_MANY_BLOCKS";
  } else if (body.mode !== "run" && body.mode !== "walk") problem = "INVALID_INPUT";
  problem ??= docProblem(body, SYNC_LIMITS.itemBytes, SYNC_LIMITS.maxDepth);
  if (problem) return fail(problem);
  const p: Row = { kind: item.kind, id: item.id, name, body, client_ms: Math.max(0, Math.round(item.updatedAt)) };
  if (item.schemaVersion !== undefined) p.schema_version = item.schemaVersion;
  return done(await db.rpc<Row>(LIVE_RPC.syncPutItem, { p }), (raw) => ({ applied: obj(raw).applied === true, item: obj(raw).item ? toSyncItem(obj(raw).item) : null }));
}
export async function deleteItem(db: LiveDb, kind: SyncItemKind, id: string, updatedAt: number): Promise<LiveResult<{ applied: boolean; item: SyncItem | null }>> {
  if (!(SYNC_ITEM_KINDS as readonly string[]).includes(kind) || !SYNC_ID.test(id)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncPutItem, { p: { kind, id, deleted: true, client_ms: Math.max(0, Math.round(updatedAt)) } }),
    (raw) => ({ applied: obj(raw).applied === true, item: obj(raw).item ? toSyncItem(obj(raw).item) : null }));
}
export async function revertItem(db: LiveDb, kind: SyncItemKind, id: string): Promise<LiveResult<SyncItem>> {
  if (!(SYNC_ITEM_KINDS as readonly string[]).includes(kind) || !SYNC_ID.test(id)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncRevertItem, { p_kind: kind, p_id: id }), toSyncItem);
}

/** 즐겨찾기(코스 · 훈련) 켜고 끄기. 옛 saved_items(대회 · 신발)는 api.ts 그대로. */
export async function setFavorite(db: LiveDb, kind: SyncFavoriteKind, itemId: string, on: boolean): Promise<LiveResult<SyncFavorite>> {
  if (!(SYNC_FAVORITE_KINDS as readonly string[]).includes(kind) || !SYNC_FAVORITE_ID.test(itemId)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncSetFavorite, { p_kind: kind, p_item_id: itemId, p_on: on }), toFavorite);
}

/** 운동 쪽 설정 고친 칸만(null = 지움). */
export async function putSettings(db: LiveDb, patch: SyncSettingsPatch): Promise<LiveResult<{ settings: SyncSettings; rev: number; serverAt: string }>> {
  const problem = settingsProblem(patch);
  if (problem) return fail(problem);
  return done(await db.rpc<Row>(LIVE_RPC.syncPutSettings, { p_patch: patch }), (raw) => ({ settings: obj(obj(raw).settings) as SyncSettings, rev: num(obj(raw).rev), serverAt: String(obj(raw).updated_at ?? "") }));
}

export type SyncResumeInput = { lineId: string; date: string; blockIndex: number; stepIndex: number; sec: number; summary?: Row | null; pausedAt?: string; updatedAt: number };
/** 이어 하기 자리 올리기(멈출 때). 위치 · 몸 자료는 summary 에 넣지 않음. */
export async function putResume(db: LiveDb, input: SyncResumeInput): Promise<LiveResult<{ applied: boolean; resume: SyncResume | null }>> {
  const int = (v: number, hi: number) => Number.isInteger(v) && v >= 0 && v <= hi;
  if (!SYNC_ID.test(input.lineId) || !realDate(input.date) || !int(input.blockIndex, 99) || !int(input.stepIndex, 499) || !int(input.sec, 86400)) return fail("INVALID_INPUT");
  if (input.summary) { const problem = docProblem(input.summary, SYNC_LIMITS.resumeBytes, 4); if (problem) return fail(problem); }
  const p: Row = { line_id: input.lineId, date: input.date, block_index: input.blockIndex, step_index: input.stepIndex, sec: input.sec, client_ms: Math.max(0, Math.round(input.updatedAt)) };
  if (input.summary) p.summary = input.summary;
  if (input.pausedAt) p.paused_at = input.pausedAt;
  return done(await db.rpc<Row>(LIVE_RPC.syncPutResume, { p }), (raw) => ({ applied: obj(raw).applied === true, resume: toSyncResume(obj(raw).resume) }));
}
export async function clearResume(db: LiveDb, updatedAt?: number): Promise<LiveResult<{ applied: boolean; resume: SyncResume | null }>> {
  return done(await db.rpc<Row>(LIVE_RPC.syncClearResume, updatedAt === undefined ? {} : { p_client_ms: Math.max(0, Math.round(updatedAt)) }),
    (raw) => ({ applied: obj(raw).applied === true, resume: toSyncResume(obj(raw).resume) }));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 타이머 기록 + 워치 기록 → 한 카드. 같은 두 줄로 다시 부르면 거리 고르기만 바뀜([워치 거리로]). */
export async function mergeRuns(db: LiveDb, timerId: string, watchId: string, distanceFrom: "timer" | "watch" = "timer"): Promise<LiveResult<RunMerge>> {
  if (!UUID.test(timerId) || !UUID.test(watchId) || timerId === watchId) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.mergeRuns, { p_timer_id: timerId, p_watch_id: watchId, p_distance_from: distanceFrom }), toRunMerge);
}
/** [따로 두기]. */
export async function splitRuns(db: LiveDb, timerId: string): Promise<LiveResult<{ id: string; split: boolean }>> {
  if (!UUID.test(timerId)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.splitRuns, { p_timer_id: timerId }), (raw) => ({ id: String(obj(raw).id ?? ""), split: obj(raw).split === true }));
}

/** [오늘은 쉬기] 켜고 끄기(하루 한 줄 · 나중 것이 남음). 날짜는 오늘(한국)에서 400일 전 ~ 내일. applied=false 면 day(서버 것)로 바꿔 끼우면 됨. */
export async function setRestDay(db: LiveDb, date: string, rest: boolean, updatedAt?: number, today = kstToday()): Promise<LiveResult<{ applied: boolean; day: SyncRestDay }>> {
  if (!realDate(date) || typeof rest !== "boolean") return fail("INVALID_INPUT");
  const diff = dayIndex(date) - dayIndex(today);
  if (diff < -SYNC_LIMITS.dateBackDays || diff > 1) return fail("SYNC_DATE_RANGE");
  const args: Row = { p_date: date, p_rest: rest };
  if (updatedAt !== undefined) args.p_client_ms = Math.max(0, Math.round(updatedAt));
  return done(await db.rpc<Row>(LIVE_RPC.syncSetRestDay, args), (raw) => ({ applied: obj(raw).applied === true, day: toSyncRestDay(obj(raw).day) }));
}
/** 쉬는 날 되돌리기 1단계(한 번 더 = 다시 하기). */
export async function revertRestDay(db: LiveDb, date: string): Promise<LiveResult<SyncRestDay>> {
  if (!realDate(date)) return fail("INVALID_INPUT");
  return done(await db.rpc<Row>(LIVE_RPC.syncRevertRestDay, { p_date: date }), toSyncRestDay);
}

// ── lib/blocks store.ts 모양에 맞춘 얇은 창구(#192) ────────────────────────────────────────────────────
// store.ts Days 의 lines(BlockLine) · gone({id, at}) 를 그대로 주고받는다. 결과는 mergeLines(local, remote) 의 remote 로 바로 넣으면 됨.

/** lib/blocks BlockLine 과 같은 모양(블록은 서버가 보는 칸만 적음). */
export type DaysLine<B extends SyncBlock = SyncBlock> = { id: string; date: string; slot: SyncSlot; blocks: B[]; name?: string; updatedAt: number };
/** 지운 표시: store.ts Days.gone 과 같은 모양(at = 지운 기기 시각 ms). */
export type DaysGone = { id: string; at: number };
export type DaysPull<B extends SyncBlock = SyncBlock> = { lines: DaysLine<B>[]; gone: DaysGone[]; nextSince: string; full: boolean };
/** 보낸 결과: 서버가 이긴 것만(더 늦은 고침이 서버에 이미 있던 줄). 둘 다 비면 모두 들어감. */
export type DaysPush<B extends SyncBlock = SyncBlock> = { lines: DaysLine<B>[]; gone: DaysGone[]; sent: number };

/** 서버 줄 → BlockLine(지운 줄은 gone 으로 — daysFrom 이 나눔). */
export function toDaysLine<B extends SyncBlock = SyncBlock>(line: SyncLine<B>): DaysLine<B> {
  const out: DaysLine<B> = { id: line.id, date: line.date, slot: line.slot, blocks: line.blocks, updatedAt: line.updatedAt };
  if (line.name) out.name = line.name;
  return out;
}
/** 서버 줄 목록 → { lines(살아 있는 줄), gone(지운 줄) }. */
export function daysFrom<B extends SyncBlock = SyncBlock>(lines: readonly SyncLine<B>[]): { lines: DaysLine<B>[]; gone: DaysGone[] } {
  const live: DaysLine<B>[] = [], gone: DaysGone[] = [];
  for (const line of lines) {
    if (line.deleted) gone.push({ id: line.id, at: line.updatedAt });
    else live.push(toDaysLine(line));
  }
  return { lines: live, gone };
}

/** 가져오기(store.ts 모양): since(지난번 nextSince) 뒤 바뀐 줄만. 비우면 처음 전부. 날짜 범위는 since 로 충분해 따로 없음. */
export async function pullDays<B extends SyncBlock = SyncBlock>(db: LiveDb, since?: string | null): Promise<LiveResult<DaysPull<B>>> {
  const result = await pullSync(db, since);
  if (!result.ok) return result;
  const { lines, gone } = daysFrom(result.data.lines as SyncLine<B>[]);
  return { ok: true, data: { lines, gone, nextSince: result.data.nextSince, full: result.data.full } };
}

/** 보내기(store.ts 모양): 바뀐 줄(lines) + 지운 줄(gone)을 한 번에. 31개씩 나눠 보내고, 지운 표시를 먼저 보내 하루 줄 수 한도에 덜 걸리게 함.
 *  보내기 전 검사에 하나라도 걸리면 아무것도 안 보냄. 중간 묶음에서 서버가 거절하면 그 오류를 돌려줌(앞 묶음은 이미 들어감 — 다시 보내도 같은 결과). */
export async function pushDays<B extends SyncBlock = SyncBlock>(
  db: LiveDb, days: { lines?: readonly SyncLineInput<B>[]; gone?: readonly DaysGone[] }, today = kstToday(),
): Promise<LiveResult<DaysPush<B>>> {
  const lines = days.lines ?? [], gone = days.gone ?? [];
  for (const item of gone) if (!item || !SYNC_ID.test(item.id) || !Number.isFinite(item.at)) return fail("INVALID_INPUT");
  for (const line of lines) { const problem = lineProblem(line, today); if (problem) return fail(problem); }
  const payloads: Row[] = [
    ...gone.map((item) => ({ id: item.id, deleted: true, client_ms: Math.max(0, Math.round(item.at)) })),
    ...lines.map(linePayload),
  ];
  const won: DaysPush<B> = { lines: [], gone: [], sent: 0 };
  for (let start = 0; start < payloads.length; start += SYNC_LIMITS.batch) {
    const chunk = payloads.slice(start, start + SYNC_LIMITS.batch);
    const result = done(await db.rpc<Row>(LIVE_RPC.syncPutLines, { p_lines: chunk }), (raw) => (Array.isArray(obj(raw).results) ? (obj(raw).results as unknown[]).map(toPutResult) : []));
    if (!result.ok) return result;
    won.sent += chunk.length;
    const lost = result.data.filter((r) => !r.applied && r.line).map((r) => r.line as SyncLine<B>);
    const split = daysFrom(lost);
    won.lines.push(...split.lines);
    won.gone.push(...split.gone);
  }
  return { ok: true, data: won };
}
