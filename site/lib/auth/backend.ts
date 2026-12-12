// 로그인 서버와 이야기하는 창구 하나. 진짜는 Supabase(supabase-backend.ts), 시험·화면 캡처는 가짜(mock-backend.ts).
// 화면 코드는 이 모양만 알고, 어느 쪽이 붙었는지 모른다.
import { AUTH_CONFIGURED } from "./config";
import type { ProviderInfo, ProviderKey } from "./providers";

export type AuthUser = { id: string; provider: ProviderKey | null };
export type BackendError = { message: string; code?: string };
export type Result<T> = { data: T | null; error: BackendError | null };

export interface AuthBackend {
  readonly kind: "supabase" | "mock";
  getUser(): Promise<AuthUser | null>;
  onChange(callback: () => void): () => void;
  /** 공급자 화면으로 보낸다(브라우저가 떠남). 떠나지 못하면 error. */
  signInWithOAuth(provider: ProviderInfo, redirectTo: string): Promise<{ error: BackendError | null }>;
  /** /auth/callback/?code= 의 코드를 세션으로 바꾼다(PKCE). */
  exchangeCode(code: string): Promise<{ error: BackendError | null }>;
  signOut(scope: "local" | "global"): Promise<void>;
  rpc<T>(name: string, args?: Record<string, unknown>): Promise<Result<T>>;
  /** 내 줄만 읽기(RLS가 본인 것만 돌려준다). eq 는 열=값 조건. */
  select<T>(table: string, columns: string, eq?: Record<string, string | boolean>): Promise<Result<T[]>>;
  /** 진짜 창구만: 앱이 넘긴 짧게 사는 열쇠(access_token)로 이 화면을 로그인시킨다(lib/auth/app-handoff.ts). 갱신 열쇠는 받지 않는다. */
  adoptAccessToken?(accessToken: string): Promise<{ error: BackendError | null }>;
  /** 진짜 창구만: 같은 세션의 Supabase 클라이언트(모임·톡방 자료·Realtime, lib/live). 가짜 창구에는 없다. */
  readonly client?: unknown;
}

/** 시험·화면 캡처가 브라우저에 미리 심는 가짜 설정. 로그인 값이 들어간 운영 빌드는 이 값이 있어도 가짜를 쓰지 않는다(S4). */
export type MockSeed = {
  signedIn?: boolean;
  userId?: string;
  provider?: ProviderKey;
  state?: Partial<{ termsOk: boolean; profileOk: boolean; quizOk: boolean; planOk: boolean; appSeen: boolean; deletionPending: boolean }>;
  nickname?: string;
  regionLabel?: string;
  takenNicknames?: string[];
  /** 시험: 확인 때는 비었지만 저장(complete_signup) 때 남이 먼저 가져간 닉네임(§15-24 경쟁 흉내). */
  raceNicknames?: string[];
  /** 다음 공급자 로그인을 실패·취소로 끝내기. */
  oauthOutcome?: "ok" | "cancel" | "error";
  /** RPC 를 실패시키기(빈 값이면 정상). */
  failRpc?: string[];
};

declare global {
  interface Window { __robomAuthMock?: MockSeed }
}

let cached: Promise<AuthBackend | null> | null = null;

/** 붙은 창구. 로그인 값이 없는 빌드면 null(= 로그인 준비 중). */
export function getAuthBackend(): Promise<AuthBackend | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!cached) {
    cached = (async () => {
      // S4(대개편 0-B): 가짜 창구는 로그인 값이 없는 빌드(시험·미리 보기)에서만. 운영 빌드에는 값이 글자로 박혀
      // 이 조건이 늘 거짓이 되므로 묶는 도구가 아래 줄과 가짜 창구 파일을 통째로 뺀다(운영 JS 에 mock-backend 없음).
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL && window.__robomAuthMock) return (await import("./mock-backend")).createMockBackend(window.__robomAuthMock);
      if (!AUTH_CONFIGURED) return null;
      return (await import("./supabase-backend")).createSupabaseBackend();
    })().catch(() => null);
  }
  return cached;
}

/** 지금 브라우저에 로그인 창구가 붙을 수 있나(가짜 포함). 첫 렌더 뒤에만 부른다. */
export function authAvailable() {
  return typeof window !== "undefined" && (AUTH_CONFIGURED || (!process.env.NEXT_PUBLIC_SUPABASE_URL && Boolean(window.__robomAuthMock)));
}

/** 시험에서 창구를 새로 만들게 한다. */
export function resetAuthBackendForTests() {
  cached = null;
}
