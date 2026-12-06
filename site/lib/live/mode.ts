// 진짜 자료를 쓸까, 미리 보기를 쓸까(16단계 "실제로 작동").
// 진짜 = 빌드에 NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY 가 있고(lib/auth/config) + 로그인 + 가입 마침.
// 그 밖(손님·값 없는 빌드·시험 빌드)은 지금처럼 미리 보기와 위 띠 그대로. 값은 빌드 때 환경에서만 들어오고 저장소에는 없다.
import { getAuthBackend } from "@/lib/auth/backend";
import { AUTH_CONFIGURED } from "@/lib/auth/config";
import { liveDbFromClient, type LiveDb, type SupabaseLike } from "./db";

declare global {
  interface Window {
    /** 시험 전용: 가짜 로그인(__robomAuthMock)과 함께일 때만 쓰는 가짜 서버 창구. 운영 빌드에서는 아무도 넣지 않는다. */
    __robomLiveDb?: LiveDb;
  }
}

/** 이 빌드가 진짜 서버에 붙을 수 있나(값 두 개가 있나). */
export const LIVE_CONFIGURED = AUTH_CONFIGURED;

let cached: Promise<LiveDb | null> | null = null;

/** 로그인 세션을 쓰는 서버 창구. 붙을 수 없으면 null(= 미리 보기). */
export function getLiveDb(): Promise<LiveDb | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!cached) {
    cached = (async () => {
      if (window.__robomAuthMock) return window.__robomLiveDb ?? null;
      const backend = await getAuthBackend();
      const client = backend?.kind === "supabase" ? (backend.client as SupabaseLike | undefined) : undefined;
      return client ? liveDbFromClient(client) : null;
    })().catch(() => null);
  }
  return cached;
}

/**
 * RPC 만 쓰는 화면(내 목표)용 창구: 진짜 창구가 있으면 그것, 없으면 로그인 창구(가짜 포함)의 rpc 를 그대로 쓴다.
 * 표 읽기·Realtime 은 없다(빈 값).
 */
export async function getRpcDb(): Promise<LiveDb | null> {
  const db = await getLiveDb();
  if (db) return db;
  const backend = await getAuthBackend();
  if (!backend) return null;
  return {
    rpc: (fn, args) => backend.rpc(fn, args),
    query: async () => ({ data: [], error: null }),
    insert: async () => ({ data: null, error: { message: "NOT_CONFIGURED" } }),
    listen: () => () => {},
  };
}

export function resetLiveDbForTests() {
  cached = null;
}
