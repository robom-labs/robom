// 블록 줄 계정 맞추기(⑱-4 · ⑱-18): 기기 Days(robom:days:v1) ⇄ 서버 pullDays · pushDays(lib/live/sync-v2).
// store.ts 는 순수하게 두고, 여기서 ① 줄 모양 바꾸기 ② 지난번 뒤 바뀐 줄 고르기 ③ 받은 줄 합치기 ④ 한 번 맞추기(syncDays)를 해요.
// 맞춤 기억(robom:days-sync:v1)에는 since 와 줄 id → 보낸 updatedAt 만 둬요(몸 자료 없음).
// "폰과 맞춰짐 ✓"는 pushDays 가 ok 로 돌아오고 못 보낸 것이 하나도 없을 때(status "synced")만이에요. 그 밖은 "이 기기에 저장됨".
import type { LiveDb } from "../live/db";
import { serverSaveOn } from "../live/server-save";
import { kstToday, lineProblem, pullDays, pushDays, SYNC_ID, type DaysGone, type DaysLine, type SyncBlock, type SyncCode, type SyncLineInput } from "../live/sync-v2";
import { mergeDays, parseDays, type Days } from "./store";
import type { BlockLine } from "./types";

export const DAYS_SYNC_KEY = "robom:days-sync:v1";

/** 맞춤 기억: since = 서버가 준 nextSince, lines · gone = id → 서버에 있다고 아는 updatedAt(보냈거나 받은 것). */
export type DaysSyncMeta = { v: 1; since: string | null; lines: Record<string, number>; gone: Record<string, number>; /** 서버 시각 − 이 기기 시각(ms, 2초 넘게 다를 때만) */ off?: number };

/**
 * 한 번 맞춘 결과.
 * - local: 서버가 없는 빌드(이 기기에만) · guest: 로그인 안 함(기기 그대로) · error: 가져오기 · 보내기 실패
 * - pulled: 받기만 함(보낼 것이 없었음) · partial: 보냈지만 못 보낸 줄이 있음 · synced: pushDays ok + 못 보낸 것 0
 */
export type DaysSyncStatus = "local" | "guest" | "error" | "pulled" | "partial" | "synced";
export type DaysSkip = { id: string; code: SyncCode };
export type DaysSyncResult = { days: Days; meta: DaysSyncMeta; status: DaysSyncStatus; skipped: DaysSkip[]; lost: BlockLine[]; error?: string };

export const emptySyncMeta = (): DaysSyncMeta => ({ v: 1, since: null, lines: {}, gone: {} });

/** 화면 한 줄. "폰과 맞춰짐 ✓"는 synced 일 때만(pushDays 성공 직후). */
export const DAYS_SYNC_TEXT = { synced: "폰과 맞춰짐 ✓", saved: "이 기기에 저장됨" } as const;
export const isPhoneSynced = (status: DaysSyncStatus) => status === "synced";
export const daysSyncText = (status: DaysSyncStatus) => (isPhoneSynced(status) ? DAYS_SYNC_TEXT.synced : DAYS_SYNC_TEXT.saved);

// ── 모양 바꾸기 ──

/** 기기 줄 → 보낼 줄(블록은 그대로 실림 — 서버가 다시 검사). */
export function toSyncInput(line: BlockLine): SyncLineInput {
  const out: SyncLineInput = { id: line.id, date: line.date, slot: line.slot, blocks: line.blocks as unknown as SyncBlock[], updatedAt: line.updatedAt };
  if (line.name) out.name = line.name;
  return out;
}

/** 서버 줄 → 기기 줄. store.ts parseDays 와 같은 검사로 틀린 줄 · 블록은 버려요. */
export function fromDaysLines(lines: readonly DaysLine[]): BlockLine[] {
  return parseDays(JSON.stringify({ v: 1, lines, gone: [], mine: [], undo: null })).lines;
}

// ── 바뀐 것 고르기 ──

/** 지난번 맞춘 뒤 바뀐 줄(서버에 있다고 아는 updatedAt 보다 나중). */
export const changedLines = (days: Pick<Days, "lines">, meta: DaysSyncMeta) => days.lines.filter((line) => !(line.id in meta.lines) || meta.lines[line.id] < line.updatedAt);
/** 아직 안 보낸 지운 표시. */
export const unsentGone = (days: Pick<Days, "gone">, meta: DaysSyncMeta) => days.gone.filter((item) => !(item.id in meta.gone) || meta.gone[item.id] < item.at);

/** 기억을 지금 Days 에 있는 id 만 남겨 작게. */
function prune(meta: DaysSyncMeta, days: Days): DaysSyncMeta {
  const lineIds = new Set(days.lines.map((line) => line.id));
  const goneIds = new Set(days.gone.map((item) => item.id));
  return {
    v: 1, since: meta.since,
    lines: Object.fromEntries(Object.entries(meta.lines).filter(([id]) => lineIds.has(id))),
    gone: Object.fromEntries(Object.entries(meta.gone).filter(([id]) => goneIds.has(id))),
    ...(meta.off ? { off: meta.off } : {}),
  };
}

const known = (meta: DaysSyncMeta, lines: readonly { id: string; updatedAt: number }[], gone: readonly DaysGone[]): DaysSyncMeta => {
  const next = { ...meta, lines: { ...meta.lines }, gone: { ...meta.gone } };
  for (const line of lines) next.lines[line.id] = Math.max(next.lines[line.id] ?? 0, line.updatedAt);
  for (const item of gone) next.gone[item.id] = Math.max(next.gone[item.id] ?? 0, item.at);
  return next;
};

/** 받은 줄 · 지운 표시를 기기 Days 에 합쳐요(같은 줄은 나중 updatedAt 이 남음). 받은 것은 "서버에 있음"으로 기억. */
export function applyRemote(days: Days, remote: { lines: readonly DaysLine[]; gone: readonly DaysGone[] }, meta: DaysSyncMeta, now: number) {
  const lines = fromDaysLines(remote.lines);
  const merged = mergeDays(days, { lines, gone: remote.gone }, now, { unsent: (line) => !(line.id in meta.lines) || meta.lines[line.id] < line.updatedAt });
  return { days: merged.days, lost: merged.lost, meta: known(meta, lines, remote.gone) };
}

const GUEST_CODES = new Set(["AUTH_REQUIRED", "NOT_SIGNED_IN"]);

/**
 * 한 번 맞추기: 가져오기(since) → 합치기 → 바뀐 줄 · 지운 표시 보내기 → 서버가 이긴 것 다시 합치기.
 * 보내기 전 검사(lineProblem)에 걸린 줄은 빼고 skipped 로 알려요(멈추지 않음). 손님이면 기기 그대로.
 * 새 서버 저장 스위치(lib/live/server-save.ts)가 꺼져 있으면 받기 · 보내기 모두 안 하고 "local"(이 기기에 저장됨).
 */
export async function syncDays(db: LiveDb | null, days: Days, meta: DaysSyncMeta, now: number, today = kstToday(new Date(now)), on: () => boolean = serverSaveOn): Promise<DaysSyncResult> {
  const base = { days, meta, skipped: [] as DaysSkip[], lost: [] as BlockLine[] };
  if (!on() || !db) return { ...base, status: "local" };
  const pulled = await pullDays(db, meta.since);
  if (!pulled.ok) return { ...base, status: GUEST_CODES.has(pulled.error.code) ? "guest" : "error", error: pulled.error.code };

  const applied = applyRemote(days, pulled.data, meta, now);
  let current = applied.days;
  let lost = applied.lost;
  let nextMeta: DaysSyncMeta = { ...applied.meta, since: pulled.data.nextSince || meta.since };

  let skipped: DaysSkip[] = [];
  let sent = false;
  // 서버가 더 나중 것을 돌려주면 다시 합쳐 한 번 더 보내요.
  for (let round = 0; round < 2; round += 1) {
    skipped = [];
    const send: SyncLineInput[] = [];
    for (const line of changedLines(current, nextMeta)) {
      const input = toSyncInput(line);
      const problem = lineProblem(input, today);
      if (problem) skipped.push({ id: line.id, code: problem });
      else send.push(input);
    }
    const gone: DaysGone[] = [];
    for (const item of unsentGone(current, nextMeta)) {
      if (SYNC_ID.test(item.id) && Number.isFinite(item.at)) gone.push(item);
      else skipped.push({ id: item.id, code: "INVALID_INPUT" });
    }
    if (send.length === 0 && gone.length === 0) break;

    const pushed = await pushDays(db, { lines: send, gone }, today);
    if (!pushed.ok) {
      return { days: current, meta: prune(nextMeta, current), status: GUEST_CODES.has(pushed.error.code) ? "guest" : "error", skipped, lost, error: pushed.error.code };
    }
    sent = true;
    nextMeta = known(nextMeta, send, gone);
    if (!pushed.data.lines.length && !pushed.data.gone.length) break;
    const back = applyRemote(current, pushed.data, nextMeta, now);
    current = back.days;
    lost = [...lost, ...back.lost];
    nextMeta = back.meta;
  }
  const left = skipped.length || changedLines(current, nextMeta).length;
  return { days: current, meta: prune(nextMeta, current), status: left ? "partial" : sent ? "synced" : "pulled", skipped, lost };
}

// ── 기억 저장 ──

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const numbers = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, at]) => typeof at === "number" && Number.isFinite(at))) as Record<string, number>;
};

export function parseSyncMeta(raw: string | null): DaysSyncMeta {
  if (!raw) return emptySyncMeta();
  try {
    const data = JSON.parse(raw) as Partial<DaysSyncMeta> | null;
    if (!data || data.v !== 1) return emptySyncMeta();
    return { v: 1, since: typeof data.since === "string" && data.since ? data.since : null, lines: numbers(data.lines), gone: numbers(data.gone), ...(typeof data.off === "number" && Number.isFinite(data.off) && data.off ? { off: data.off } : {}) };
  } catch {
    return emptySyncMeta();
  }
}
/** 받은 때(next_since = 서버 시각 − 30초)로 이 기기 시계가 얼마나 다른지. 2초 안쪽이면 0. */
export function clockOff(since: string | null, now: number): number | null {
  const at = since ? Date.parse(since) : NaN;
  if (!Number.isFinite(at)) return null;
  const off = Math.round(at + 30_000 - now);
  return Math.abs(off) < 2000 ? 0 : off;
}
export const readSyncMeta = (store: Store | null = browserStore()) => parseSyncMeta(store?.getItem(DAYS_SYNC_KEY) ?? null);
export function writeSyncMeta(meta: DaysSyncMeta, store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.setItem(DAYS_SYNC_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}
/** 고친 때로 적을 시각: 이 기기 시계를 서버 시각에 맞춘 것(두 기기 시계가 달라도 나중 것이 남게). */
export const syncedNow = (now = Date.now()) => now + (readSyncMeta().off ?? 0);
