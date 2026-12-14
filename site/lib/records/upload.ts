// 앱 기록 → 계정 올리기(⑱-4, 서버 log_run · supabase/migrations/20261212110000_v2s_log_run_app.sql).
// 올리는 것은 요약 숫자뿐: GPS 길 · 워치 원자료 · 심박은 기기에만(심박 칸은 처음부터 싣지 않고, 서버도 거절).
// 출처: 로봄 앱 타이머 = APP_TIMER · 헬스 커넥트(워치) = HEALTH_CONNECT. 옛 HEALTH_LINKED(앱 0.23.8)는 쓰지 않아요.
// 운영 서버는 피리님 DB 백업 뒤에야 이 migration 을 받아요 → 그 전에는 서버가 새 값을 거절해요.
//   그래서 올리기는 **조용히 실패**해요: 오류를 던지지 않고, 기기 기록은 그대로 두고(지우거나 바꾸지 않음), 다음에 다시 올리면 돼요.
//   올라가면 기기 기록에 serverId 만 적어요(markSynced). 같은 기록은 같은 열쇠(uuid)라 두 번 올려도 서버에 한 줄.
import type { LiveDb } from "../live/db";
import { LIVE_RPC } from "../live/api";
import { jsonbBytes } from "../live/sync-v2";
import { FEELING_SCORE, kindOf, markSynced, originOf, type DeviceRun } from "./quick";

/** log_run 이 받는 출처. 앞 둘은 옛것, 뒤 둘은 앱 기록(20261212110000). */
export const LOG_RUN_SOURCES = ["SELF_LOGGED", "FILE_IMPORT", "APP_TIMER", "HEALTH_CONNECT"] as const;
export type LogRunSource = (typeof LOG_RUN_SOURCES)[number];
export const APP_RUN_SOURCES = ["APP_TIMER", "HEALTH_CONNECT"] as const;
export type AppRunSource = (typeof APP_RUN_SOURCES)[number];
/** 앞 셋은 모든 출처, 뒤 다섯은 앱 출처만(mixed = 하루 블록 줄 한 번, block_results 꼭). */
export const LOG_RUN_KINDS = ["run", "walk", "recovery", "strength", "warmup", "cooldown", "drill", "mixed"] as const;
export type LogRunKind = (typeof LOG_RUN_KINDS)[number];
export const BLOCK_RESULT_KINDS = ["warmup", "run", "walk", "drill", "strength", "cooldown", "rest"] as const;
export type BlockResultKind = (typeof BLOCK_RESULT_KINDS)[number];
/** 블록 하나의 결과(서버 block_results_ok 와 같은 칸 · 같은 한도). */
export type BlockResult = { id: string; kind: BlockResultKind; planned_sec: number; actual_sec: number; done: boolean };
export const BLOCK_RESULT_LIMITS = { items: 20, bytes: 4000, sec: 86_400 } as const;

/** 서버 log_run 의 p(모두 snake_case). 심박(avg_hr · max_hr)은 손 기록 · 파일에서만 — 앱 출처면 서버가 거절해요. */
export type LogRunInput = {
  id?: string;
  source?: LogRunSource;
  kind?: LogRunKind;
  completed_at: string;
  duration_sec: number;
  distance_km?: number;
  feel?: 1 | 2 | 3 | 4 | 5;
  note?: string;
  title?: string;
  place_id?: string;
  plan_session_id?: string;
  avg_hr?: number;
  max_hr?: number;
  elevation_gain_m?: number;
  cadence_spm?: number;
  file_kind?: "gpx" | "tcx" | "fit";
  import_hash?: string;
  block_results?: BlockResult[];
};

const BLOCK_ID = /^[A-Za-z0-9_-]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const secOk = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= BLOCK_RESULT_LIMITS.sec;

/** 서버 block_results_ok 와 같은 검사. 맞으면 true. */
export function blockResultsOk(list: unknown): list is BlockResult[] {
  if (!Array.isArray(list) || list.length < 1 || list.length > BLOCK_RESULT_LIMITS.items || jsonbBytes(list) > BLOCK_RESULT_LIMITS.bytes) return false;
  const ids = new Set<string>();
  for (const item of list) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const keys = Object.keys(item);
    if (keys.length !== 5 || !["id", "kind", "planned_sec", "actual_sec", "done"].every((key) => keys.includes(key))) return false;
    const b = item as Record<string, unknown>;
    if (typeof b.id !== "string" || !BLOCK_ID.test(b.id) || ids.has(b.id)) return false;
    if (!(BLOCK_RESULT_KINDS as readonly unknown[]).includes(b.kind) || !secOk(b.planned_sec) || !secOk(b.actual_sec) || typeof b.done !== "boolean") return false;
    ids.add(b.id);
  }
  return true;
}

/** 기기 기록 → 앱 출처(타이머 · 워치가 아니면 null). */
export function appSourceOf(run: Pick<DeviceRun, "from" | "origin">): AppRunSource | null {
  const origin = originOf(run);
  return origin === "timer" ? "APP_TIMER" : origin === "watch" ? "HEALTH_CONNECT" : null;
}

/** 같은 사람 · 같은 기기 기록 → 늘 같은 uuid(다시 올려도 서버에 한 줄). 사람 id 를 섞어 다른 사람 기록과 겹치지 않게. */
export async function appRunUuid(userId: string, runId: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`robom-app-run:${userId}:${runId}`)));
  const b = digest.slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x80; // 이름에서 만든 uuid(v8)
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * 앱 기록 한 줄 → log_run 입력. 서버가 받지 않을 모양이면 null(올리지 않음).
 * 종류: 블록 결과가 둘 이상 = mixed · 하나면 그 블록 종류(쉬기 블록은 기록 아님) · 없으면 기록 종류(run · walk · strength).
 * 심박 · 길 · 구간(splits)은 싣지 않아요. 느낌(feeling)은 FEELING_SCORE 눈금(1~5)으로 실어요(총괄 12/12).
 */
export function appRunInput(run: DeviceRun, id: string, blockResults?: readonly BlockResult[] | null, nowMs: number = Date.now()): LogRunInput | null {
  const source = appSourceOf(run);
  if (!source || !UUID.test(id)) return null;
  const blocks = blockResults && blockResults.length ? [...blockResults] : null;
  if (blocks && !blockResultsOk(blocks)) return null;
  let kind: LogRunKind = kindOf(run);
  if (blocks && blocks.length > 1) kind = "mixed";
  else if (blocks) {
    if (blocks[0].kind === "rest") return null;
    kind = blocks[0].kind;
  }
  const sec = Math.round(run.sec);
  if (!(sec >= 60 && sec <= 86_400) || typeof run.startAt !== "number" || !Number.isFinite(run.startAt)) return null;
  const end = run.startAt + Math.max(sec, Math.round(run.elapsedSec ?? sec)) * 1000;
  if (end > nowMs + 10 * 60_000 || end < nowMs - 3 * 365 * 86_400_000) return null;
  const input: LogRunInput = { id, source, kind, completed_at: new Date(end).toISOString(), duration_sec: sec };
  if (run.km > 0) {
    if (run.km > 300) return null;
    input.distance_km = Number(run.km.toFixed(3));
  }
  const feel = run.feeling ? FEELING_SCORE[run.feeling] : undefined;
  if (feel) input.feel = feel;
  if (typeof run.cadence === "number" && run.cadence >= 60 && run.cadence <= 260) input.cadence_spm = Math.round(run.cadence);
  if (typeof run.elevGainM === "number" && run.elevGainM >= 0 && run.elevGainM <= 10_000) input.elevation_gain_m = Math.round(run.elevGainM);
  if (blocks) input.block_results = blocks.map(({ id: blockId, kind: blockKind, planned_sec, actual_sec, done }) => ({ id: blockId, kind: blockKind, planned_sec, actual_sec, done }));
  return input;
}

export type AppUploadResult =
  | { ok: true; serverId: string; duplicate: boolean }
  /** kept = 기기 기록은 그대로. not-app = 타이머 · 워치 기록 아님 · bad-input = 서버가 받지 않을 모양 · server = 서버가 거절했거나 닿지 않음(새 값을 아직 모르는 서버 포함) */
  | { ok: false; kept: true; reason: "not-app" | "bad-input" | "server" };

type Store = Pick<Storage, "getItem" | "setItem">;

/**
 * 앱 기록 한 줄을 계정에 올리기. 오류를 던지지 않아요 — 실패하면 { ok:false, kept:true } 만 돌려주고 기기 기록은 손대지 않아요.
 * 이미 올린 기록(serverId 있음)은 다시 부르지 않아요.
 */
export async function uploadAppRun(
  db: LiveDb,
  run: DeviceRun,
  userId: string,
  options: { blockResults?: readonly BlockResult[] | null; store?: Store | null; now?: number } = {},
): Promise<AppUploadResult> {
  if (run.serverId) return { ok: true, serverId: run.serverId, duplicate: true };
  if (!appSourceOf(run)) return { ok: false, kept: true, reason: "not-app" };
  try {
    const input = appRunInput(run, await appRunUuid(userId, run.id), options.blockResults, options.now ?? Date.now());
    if (!input) return { ok: false, kept: true, reason: "bad-input" };
    const result = await db.rpc<Record<string, unknown>>(LIVE_RPC.logRun, { p: input });
    const serverId = result.error || !result.data ? "" : String(result.data.id ?? "");
    if (!UUID.test(serverId)) return { ok: false, kept: true, reason: "server" };
    if (options.store === undefined) markSynced(run.id, serverId);
    else markSynced(run.id, serverId, options.store);
    return { ok: true, serverId, duplicate: result.data?.duplicate === true };
  } catch {
    return { ok: false, kept: true, reason: "server" };
  }
}
