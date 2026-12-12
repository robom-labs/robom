// 회원 수준(근력 탭 · 따라 하기 동작 목록 고르기용): 서버 sync_pull 의 settings.fit_level 을 읽기만 해요.
// 서버로 보내는 값 0(새 upsert · rpc 칸 없음). 읽은 값은 부르는 쪽 메모리에만 — 새 기기 저장 칸 없음.
// 손님 · 값 없음 · 틀린 값 · 가져오기 실패 = 입문(3).
import { isFitLevel, type FitLevel } from "../blocks/types";
import { pullSync } from "../live/sync-v2";
import type { LiveDb } from "../live/db";

/** 손님 · 값 없음일 때 수준: 입문(★2 까지 · 1세트 · 뜀 0). */
export const GUEST_LEVEL: FitLevel = 3;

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

/** 이미 있는 가져오기(sync_pull) 한 번 → fit_level 만. 실패면 null. 다른 서버 함수는 부르지 않아요. */
export async function pullFitLevel(db: LiveDb): Promise<{ ok: boolean; level: FitLevel | null }> {
  const result = await pullSync(db);
  if (!result.ok) return { ok: false, level: null };
  return { ok: true, level: levelFromSettings(result.data.settings?.settings) };
}
