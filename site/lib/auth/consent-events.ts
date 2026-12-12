// 동의 기록 쌓기 창구(서버 20261212150000_v2s_consent_events · 앱 19-A1 동의 거두기와 같은 함수).
// 동의·거두기를 차례대로 쌓고(record_consent_event), 종류마다 마지막 상태를 읽는다(my_consent_state).
// 옛 record_user_consent(가입 화면 · 방 규칙)는 그대로 쓰고, 서버가 새 표에도 한 줄 같이 남긴다.
import type { AuthBackend, BackendError } from "./backend";

export const CONSENT_EVENT_RPC = { record: "record_consent_event", state: "my_consent_state" } as const;

export type ConsentAction = "accept" | "withdraw";
export type ConsentState = { consentType: string; consentVersion: string; state: "accepted" | "withdrawn"; decidedAt: string };
/** NOT_READY = 서버에 함수가 아직 없음(migration 전). */
export type ConsentEventError = "AUTH_REQUIRED" | "ACCOUNT_NOT_WRITABLE" | "INVALID_CONSENT" | "RATE_LIMITED" | "NOT_READY" | "ERROR";

type RawState = { consent_type?: unknown; consent_version?: unknown; state?: unknown; decided_at?: unknown };

export function parseConsentState(raw: RawState | null | undefined): ConsentState | null {
  if (!raw || typeof raw !== "object") return null;
  const { consent_type, consent_version, state, decided_at } = raw;
  if (typeof consent_type !== "string" || typeof consent_version !== "string" || typeof decided_at !== "string") return null;
  if (state !== "accepted" && state !== "withdrawn") return null;
  return { consentType: consent_type, consentVersion: consent_version, state, decidedAt: decided_at };
}

const CODES = ["AUTH_REQUIRED", "ACCOUNT_NOT_WRITABLE", "INVALID_CONSENT", "RATE_LIMITED"] as const;
export function consentEventError(error: BackendError): ConsentEventError {
  const hit = CODES.find((code) => error.message?.includes(code) || error.code === code);
  if (hit) return hit;
  if (error.code === "PGRST202" || /Could not find the function/i.test(error.message ?? "")) return "NOT_READY";
  return "ERROR";
}

export type RecordResult = { ok: true; state: ConsentState; recorded: boolean } | { ok: false; reason: ConsentEventError };

/** 내 동의 한 줄(user_id 는 서버가 로그인한 사람으로 넣음). 지금 상태와 같으면 서버가 새 줄을 쓰지 않고 recorded=false. */
export async function recordConsentEvent(backend: AuthBackend, consentType: string, consentVersion: string, action: ConsentAction): Promise<RecordResult> {
  const { data, error } = await backend.rpc<RawState & { recorded?: unknown }>(CONSENT_EVENT_RPC.record, {
    p_consent_type: consentType,
    p_consent_version: consentVersion,
    p_action: action,
  });
  if (error) return { ok: false, reason: consentEventError(error) };
  const state = parseConsentState(data);
  if (!state) return { ok: false, reason: "ERROR" };
  return { ok: true, state, recorded: data?.recorded === true };
}

export type StateResult = { ok: true; states: ConsentState[] } | { ok: false; reason: ConsentEventError };

/** 종류마다 마지막 상태(새 폰 첫 로그인 때 이것으로 채움). 옛 동의만 있는 회원도 서버가 accepted 로 돌려줌. */
export async function myConsentState(backend: AuthBackend): Promise<StateResult> {
  const { data, error } = await backend.rpc<RawState[]>(CONSENT_EVENT_RPC.state);
  if (error) return { ok: false, reason: consentEventError(error) };
  const states = (Array.isArray(data) ? data : []).map(parseConsentState).filter((row): row is ConsentState => row !== null);
  return { ok: true, states };
}

/** 그 종류가 지금 동의 상태인가(판을 주면 그 판이어야 함). 줄이 없으면 동의 아님. */
export function isAccepted(states: readonly ConsentState[], consentType: string, consentVersion?: string): boolean {
  const row = states.find((item) => item.consentType === consentType);
  return Boolean(row && row.state === "accepted" && (consentVersion === undefined || row.consentVersion === consentVersion));
}
