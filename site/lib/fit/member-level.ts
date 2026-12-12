// 회원 수준(근력 탭 · 따라 하기 동작 목록 고르기용): 서버에서 settings.fit_level 을 읽기만 해요.
// 서버로 보내는 값 0(읽기 my_fit_level · 없으면 sync_pull 만, 쓰기 0). 읽은 값은 부르는 쪽 메모리에만 — 새 기기 저장 칸 없음.
// 손님 · 값 없음 · 틀린 값 · 가져오기 실패 = 입문(3).
// 깜빡임 막기: 회원은 값을 최대 400ms 기다려요. 늦거나 실패면 3 으로 정하고, 그 탭에서는 뒤에 온 값으로 다시 그리지 않아요(levelStep).
import { isFitLevel, type FitLevel } from "../blocks/types";
import { LIVE_RPC_LATER } from "../live/api";
import { pullSync } from "../live/sync-v2";
import type { LiveDb } from "../live/db";

/** 손님 · 값 없음일 때 수준: 입문(★2 까지 · 1세트 · 뜀 0). */
export const GUEST_LEVEL: FitLevel = 3;

/** 회원 수준을 기다리는 가장 긴 시간(ms). 넘으면 3. */
export const LEVEL_WAIT_MS = 400;

/** settings 에서 fit_level 만(0~8 정수만 · 아니면 null). */
export function levelFromSettings(settings: unknown): FitLevel | null {
  if (!settings || typeof settings !== "object") return null;
  const value = (settings as { fit_level?: unknown }).fit_level;
  return isFitLevel(value) ? value : null;
}

/** 로그인한 회원이고 값이 맞으면 그 수준, 아니면 입문(3). */
export function memberLevel(signedIn: boolean, settings: unknown): FitLevel {
  if (!signedIn) return GUEST_LEVEL;
  return levelFromSettings(settings) ?? GUEST_LEVEL;
}

/** my_fit_level 이 서버에 없다(PGRST202)는 것을 한 번 알면 기억해 두는 칸. */
export type LevelReadMemo = { missing: boolean };
/** 이 페이지(브라우저 탭 · 사이트 안 이동 포함) 메모리에만 — 기기 저장 칸 없음. 새로 고치면 한 번 다시 물어봐요. */
const pageMemo: LevelReadMemo = { missing: false };

/**
 * 수준을 읽는 서버 함수는 여기 한 곳이에요: 먼저 내 fit_level 만 주는 my_fit_level(인자 없음 · 본인 값 · 없으면 null).
 * 그 함수가 아직 서버에 없으면(PGRST202 · 1차 배포 전) 기억해 두고, 그 뒤로는 바로 가져오기(sync_pull)의 settings 로 가요.
 */
async function readLevelSettings(db: LiveDb, memo: LevelReadMemo): Promise<{ ok: true; settings: unknown } | { ok: false }> {
  if (!memo.missing) {
    const small = await db.rpc<unknown>(LIVE_RPC_LATER.myFitLevel);
    if (!small.error) return { ok: true, settings: { fit_level: small.data } };
    if (small.error.code !== "PGRST202") return { ok: false };
    memo.missing = true;
  }
  const result = await pullSync(db);
  return result.ok ? { ok: true, settings: result.data.settings?.settings } : { ok: false };
}

/** 서버에서 fit_level 만 한 번 읽어요. 실패면 null. 읽기만 하고 다른 서버 함수는 부르지 않아요(memo 는 시험용으로 바꿔 끼울 수 있어요). */
export async function pullFitLevel(db: LiveDb, memo: LevelReadMemo = pageMemo): Promise<{ ok: boolean; level: FitLevel | null }> {
  const result = await readLevelSettings(db, memo);
  if (!result.ok) return { ok: false, level: null };
  return { ok: true, level: levelFromSettings(result.settings) };
}

/** 회원 수준 상태: 기다리는 중 → 제때 받음(그 수준) · 늦음/실패(3). 정해지면 다시 안 바뀌어요. */
export type LevelState =
  | { kind: "waiting" }
  | { kind: "ready"; level: FitLevel }
  | { kind: "late"; level: FitLevel };

/** 상태를 바꾸는 일: 값 받음(시작부터 at ms 뒤 · 값 없으면 null) · 실패 · 400ms 다 됨. */
export type LevelEvent =
  | { type: "got"; at: number; level: FitLevel | null }
  | { type: "failed" }
  | { type: "timeout" };

export const LEVEL_WAITING: LevelState = { kind: "waiting" };
const LATE: LevelState = { kind: "late", level: GUEST_LEVEL };

/** 시간 규칙(순수 함수): 400ms 안에 받으면 그 값, 늦거나 실패면 3. 한 번 정해지면 뒤에 오는 일은 무시해요. */
export function levelStep(state: LevelState, event: LevelEvent): LevelState {
  if (state.kind !== "waiting") return state;
  if (event.type === "got" && event.at <= LEVEL_WAIT_MS) return { kind: "ready", level: event.level ?? GUEST_LEVEL };
  return LATE;
}

/** 화면에 쓸 값: 손님은 바로 3(기다림 없음) · 회원(또는 아직 모름)은 정해질 때까지 pending. */
export function levelView(who: "guest" | "member" | "unknown", state: LevelState): { level: FitLevel; pending: boolean } {
  if (who === "guest") return { level: GUEST_LEVEL, pending: false };
  if (state.kind === "waiting") return { level: GUEST_LEVEL, pending: true };
  return { level: state.level, pending: false };
}
