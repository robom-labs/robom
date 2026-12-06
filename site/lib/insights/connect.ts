// 기기 연결(MASTER_PLAN §17-6·§17-8, research-v24/R7 §2). 비밀 값은 저장소에 두지 않는다.
// 가민: OAuth 2.0 + PKCE. 브라우저가 code_verifier 를 만들어 이 탭(sessionStorage)에만 두고, 가민 허락 화면으로 보낸다.
// 가민이 /connect/garmin/callback/ 으로 돌려보내면 code·state·verifier 를 서버 함수에 넘긴다.
// 토큰 교환(client_secret 필요)은 나중에 Supabase Edge Function 이 한다 → exchangeGarminCode 는 지금은 모양만 정한 자리(stub).
// 가민 기본 연결(Starter)은 지난 기록을 주지 않는다: 연결 뒤 "새 달리기부터 자동".

/** 공개 Client ID(빌드 값). 없으면 "가민 승인 대기". */
export const GARMIN_CLIENT_ID = (process.env.NEXT_PUBLIC_GARMIN_CLIENT_ID ?? "").trim();
/** 가민 허락 화면·토큰 주소(R7 §2-3, 승인 뒤 포털 문서로 다시 확인). 토큰 주소는 서버만 쓴다. */
export const GARMIN_AUTHORIZE_URL = "https://connect.garmin.com/oauth2Confirm";
export const GARMIN_TOKEN_URL = "https://connectapi.garmin.com/di-oauth2-service/oauth/token";
export const GARMIN_CALLBACK_PATH = "/connect/garmin/callback/";
const PKCE_KEY = "robom:garmin:pkce:v1";

/** RFC 7636: 43~128자 [A-Za-z0-9-._~] */
const VERIFIER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

export function base64Url(bytes: Uint8Array) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomVerifier(length = 64, random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = random(length);
  return Array.from(bytes, (b) => VERIFIER_CHARS[b % VERIFIER_CHARS.length]).join("");
}

/** code_challenge = BASE64URL(SHA256(verifier)) */
export async function s256Challenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export function garminAuthorizeUrl(input: { clientId: string; redirectUri: string; challenge: string; state: string }) {
  const q = new URLSearchParams({ client_id: input.clientId, response_type: "code", code_challenge: input.challenge, code_challenge_method: "S256", redirect_uri: input.redirectUri, state: input.state });
  return `${GARMIN_AUTHORIZE_URL}?${q.toString()}`;
}

export type PkceRecord = { verifier: string; state: string; createdAt: number };

/** 가민 연결 시작: verifier·state 를 이 탭에만 두고, 가민 허락 주소를 돌려준다. Client ID 가 없으면 null. */
export async function startGarminConnect(origin: string, storage: Pick<Storage, "setItem"> | null = typeof window === "undefined" ? null : window.sessionStorage) {
  if (!GARMIN_CLIENT_ID) return null;
  const verifier = randomVerifier();
  const state = randomVerifier(32);
  const record: PkceRecord = { verifier, state, createdAt: Date.now() };
  try { storage?.setItem(PKCE_KEY, JSON.stringify(record)); } catch { /* 저장이 막히면 돌아왔을 때 다시 시작 */ }
  return garminAuthorizeUrl({ clientId: GARMIN_CLIENT_ID, redirectUri: `${origin}${GARMIN_CALLBACK_PATH}`, challenge: await s256Challenge(verifier), state });
}

/** 돌아온 주소의 code·state 를 이 탭의 기록과 맞춰 본다(10분 안, state 같음). 맞으면 기록은 지운다. */
export function readGarminCallback(search: string, storage: Pick<Storage, "getItem" | "removeItem"> | null, now = Date.now()) {
  const q = new URLSearchParams(search);
  const error = q.get("error");
  if (error) return { ok: false as const, reason: error === "access_denied" ? ("denied" as const) : ("garmin" as const) };
  const code = q.get("code");
  const state = q.get("state");
  let record: PkceRecord | null = null;
  try { const raw = storage?.getItem(PKCE_KEY); record = raw ? (JSON.parse(raw) as PkceRecord) : null; } catch { record = null; }
  try { storage?.removeItem(PKCE_KEY); } catch { /* 없음 */ }
  if (!code || !state) return { ok: false as const, reason: "missing" as const };
  if (!record || record.state !== state || now - record.createdAt > 10 * 60_000) return { ok: false as const, reason: "state" as const };
  return { ok: true as const, code, verifier: record.verifier };
}

// ── 서버 함수 자리(구현 전) ──
export type GarminExchangeRequest = { code: string; codeVerifier: string; redirectUri: string };
export type GarminExchangeResult =
  | { ok: true; garminUserId: string; deviceLabel: string | null; connectedAt: string; history: "none" }
  | { ok: false; reason: "not-implemented" | "unauthorized" | "invalid-code" | "server" };

/**
 * Supabase Edge Function `garmin-callback`(로그인 필요)이 할 일: 사용자 확인 → code + code_verifier + client_secret 으로
 * GARMIN_TOKEN_URL 에 토큰 교환 → 가민 사용자 ID 저장(토큰은 Vault) → 연결됨. 지금은 서버가 없어 not-implemented 를 돌려준다.
 */
export async function exchangeGarminCode(request: GarminExchangeRequest): Promise<GarminExchangeResult> {
  void request;
  return { ok: false, reason: "not-implemented" };
}

/** 연결 끊기(서버: DELETE …/user/registration → 토큰 지우기). 지금은 자리만. 가져온 기록은 남는다. */
export async function disconnectGarmin(): Promise<{ ok: boolean }> {
  return { ok: false };
}

/** 연결 상태(화면 글자). 가민은 지난 기록 없음 → "새 달리기부터 자동". */
export type LinkState = "waiting" | "ready" | "connected" | "backfilling" | "off" | "app";
export function lastSyncText(iso: string | null, now: Date) {
  if (!iso) return null;
  const min = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "방금 가져옴";
  if (min < 60) return `${min}분 전 가져옴`;
  if (min < 24 * 60) return `${Math.round(min / 60)}시간 전 가져옴`;
  return `${Math.round(min / (24 * 60))}일 전 가져옴`;
}
