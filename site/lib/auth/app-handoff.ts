// 앱 → 웹 화면 로그인 넘기기(앱 방 부탁 A3). 로봄 앱(안드로이드 웹 화면, UA 에 "RobomApp/")이 가진 Supabase 세션으로
// 이 사이트 화면이 같은 사람으로 로그인한다.
//
// 길: 앱이 웹 화면 안에서 직접 함수를 부른다 — window.robomAppHandoff({ access_token }) → Promise<{ ok } | { ok: false, reason }>.
//   - **access_token(짧게 사는 열쇠)만 받는다. refresh_token 은 받지 않는다**(같이 보내면 bad-input).
//     까닭: 갱신 열쇠를 앱과 웹이 같이 쓰면 한쪽이 갱신한 뒤 다른 쪽의 옛 열쇠가 "다시 쓰임"으로 잡혀 세션 전체(앱 포함)가 끊길 수 있다.
//     그래서 웹은 스스로 갱신하지 않고, 열쇠가 끝나 가면 조용히 손님 화면이 된다 → 앱이 새 열쇠로 다시 부르면 돌아온다.
//   - 토큰은 주소(쿼리·#조각)·방문 기록·화면·console 어디에도 남기지 않는다. postMessage 도 듣지 않는다(다른 창이 못 부름).
//   - 함수는 ① UA 가 RobomApp/<숫자> ② 이 사이트 주소(robom.kr) ③ 맨 위 창(iframe 아님)일 때만 생긴다. 보통 브라우저·다른 사이트에는 없다.
//   - 실패하면 조용히 { ok: false } — 화면은 손님 모습 그대로, 오류 창 없음. 한 화면에서 200번까지(앱을 하루 내내 켜 두어도 시간마다 새 열쇠를 받게) · 한 번에 하나만.
// 앱 쪽 부르는 법(웹 화면 injectJavaScript 등 · 주소가 https://robom.kr/ 일 때만):
//   (window.robomAppHandoff ? Promise.resolve() : new Promise(r => addEventListener("robom:app-handoff-ready", r, { once: true })))
//     .then(() => window.robomAppHandoff({ access_token: "…" }))
//   다시 부를 때: 웹 화면이 새로 뜰 때마다 · 앱이 열쇠를 갱신할 때마다(TOKEN_REFRESHED) · 끝나기 5분 전.
import { SITE_ORIGIN } from "../site";
import type { AuthBackend } from "./backend";

export const APP_UA = /\bRobomApp\/\d/;
export const HANDOFF_FN = "robomAppHandoff";
export const HANDOFF_READY_EVENT = "robom:app-handoff-ready";
export const HANDOFF_MAX_CALLS = 200;

export type HandoffTokens = { access_token: string; userId: string };
export type HandoffFailure = "bad-input" | "busy" | "too-many" | "unavailable" | "rejected";
export type HandoffResult = { ok: true } | { ok: false; reason: HandoffFailure };

/** 받아 주는 사이트 주소. 운영 = robom.kr · www. 미리 보기 빌드는 NEXT_PUBLIC_APP_HANDOFF_ORIGINS(쉼표, https 만)로 더함. */
export function handoffOrigins(extra = process.env.NEXT_PUBLIC_APP_HANDOFF_ORIGINS ?? ""): string[] {
  const www = SITE_ORIGIN.replace("https://", "https://www.");
  const more = extra.split(",").map((value) => value.trim().replace(/\/$/, "")).filter((value) => /^https:\/\/[a-z0-9.-]+$/i.test(value));
  return [SITE_ORIGIN, www, ...more];
}

export type HandoffPlace = { userAgent: string; origin: string; isTop: boolean };

/** 함수를 열어도 되는 곳인가: 앱 UA + 이 사이트 주소 + 맨 위 창. */
export function handoffAllowed(place: HandoffPlace, origins = handoffOrigins()): boolean {
  return APP_UA.test(place.userAgent) && place.isTop && origins.includes(place.origin);
}

const JWT = /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/;

/** 토큰 안의 사람 id(sub) — 서명은 서버가 확인한다. 여기서는 "다른 사람으로 바뀌나"만 미리 본다. */
export function tokenSubject(accessToken: string): string | null {
  try {
    const part = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "="))) as { sub?: unknown };
    return typeof json.sub === "string" && /^[0-9a-f-]{36}$/i.test(json.sub) ? json.sub : null;
  } catch {
    return null;
  }
}

/** 앱이 넘긴 값 검사: access_token 한 칸만(다른 칸 — refresh_token 포함 — 이 있으면 안 받음), JWT 모양, 사람 id 있음. 틀리면 null. */
export function parseHandoff(input: unknown): HandoffTokens | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const keys = Object.keys(input);
  if (keys.length !== 1 || keys[0] !== "access_token") return null;
  const { access_token } = input as Record<string, unknown>;
  if (typeof access_token !== "string" || access_token.length > 8192 || !JWT.test(access_token)) return null;
  const userId = tokenSubject(access_token);
  return userId ? { access_token, userId } : null;
}

export type HandoffWindow = {
  navigator: { userAgent: string };
  location: { origin: string };
  top: unknown;
  dispatchEvent(event: Event): boolean;
} & Record<string, unknown>;

export type HandoffDeps = {
  win: HandoffWindow;
  getBackend(): Promise<AuthBackend | null>;
  /** 지금 로그인한 사람 id(없으면 null). */
  currentUserId(): string | null;
  /** 다른 사람으로 바뀔 때 앞사람 것을 그 사람 칸으로 옮김(lib/auth/owner.ts). false = 자리가 없어 못 옮김(그대로 둠). */
  setAside(): Promise<boolean>;
  /** 로그인 상태를 다시 읽음(화면 갱신). */
  refresh(): Promise<void>;
  origins?: string[];
};

/** 조건이 맞으면 window.robomAppHandoff 를 열고 준비 신호를 보낸다. 돌려주는 함수 = 닫기. 조건이 안 맞으면 아무것도 안 함. */
export function installAppHandoff(deps: HandoffDeps): () => void {
  const { win } = deps;
  const place = { userAgent: String(win.navigator?.userAgent ?? ""), origin: String(win.location?.origin ?? ""), isTop: win.top === win };
  if (!handoffAllowed(place, deps.origins) || Object.prototype.hasOwnProperty.call(win, HANDOFF_FN)) return () => {};

  let calls = 0;
  let busy = false;
  const handoff = async (input: unknown): Promise<HandoffResult> => {
    calls += 1;
    if (calls > HANDOFF_MAX_CALLS) return { ok: false, reason: "too-many" };
    if (busy) return { ok: false, reason: "busy" };
    const tokens = parseHandoff(input);
    if (!tokens) return { ok: false, reason: "bad-input" };
    busy = true;
    try {
      const backend = await deps.getBackend();
      if (!backend?.adoptAccessToken) return { ok: false, reason: "unavailable" };
      const before = deps.currentUserId();
      if (before && before !== tokens.userId && !(await deps.setAside())) return { ok: false, reason: "rejected" };
      const { error } = await backend.adoptAccessToken(tokens.access_token);
      return error ? { ok: false, reason: "rejected" } : { ok: true };
    } catch {
      return { ok: false, reason: "rejected" };
    } finally {
      busy = false;
      try { await deps.refresh(); } catch { /* 화면은 지금 모습 그대로 */ }
    }
  };
  Object.defineProperty(win, HANDOFF_FN, { value: handoff, configurable: true, enumerable: false, writable: false });
  try { win.dispatchEvent(new Event(HANDOFF_READY_EVENT)); } catch { /* 신호를 못 보내도 앱이 함수를 찾을 수 있음 */ }
  return () => { if (win[HANDOFF_FN] === handoff) delete win[HANDOFF_FN]; };
}
