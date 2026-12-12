// 진짜 창구: @supabase/supabase-js 2.119.2(정확히 고정). 정적 사이트라 서버 없이 브라우저가 PKCE 로 로그인한다(R5 §1-5).
// - flowType 'pkce' 를 꼭 적는다(기본값이 문서에 없음).
// - detectSessionInUrl: false — 코드는 /auth/callback/ 에서 우리가 직접 바꾸고, 그다음에 주소를 지운다.
// - 세션은 이 브라우저 localStorage(SESSION_STORAGE_KEY)에. 쿠키·서버 없음. 비밀 열쇠 없음.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthBackend, AuthUser, BackendError } from "./backend";
import { SESSION_STORAGE_KEY, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import { providerFromIdentity } from "./providers";

/** 앱이 넘긴 세션의 갱신 열쇠 자리에 넣는 값(진짜 열쇠 아님 — 서버가 늘 거절한다). */
const APP_HANDOFF_NO_REFRESH = "robom-app-handoff";

function toError(error: { message?: string; code?: string } | null | undefined): BackendError | null {
  return error ? { message: error.message ?? "unknown", code: error.code } : null;
}

export function createSupabaseBackend(): AuthBackend {
  const client: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: SESSION_STORAGE_KEY },
  });

  return {
    kind: "supabase",
    client,
    async getUser(): Promise<AuthUser | null> {
      // getSession 은 저장된 값만 보고, 만료된 열쇠는 자동 갱신한다. 화면을 정하는 데는 이것으로 충분하고,
      // 실제 자료는 서버가 RLS 로 다시 확인한다.
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (!user) return null;
      const provider = providerFromIdentity((user.app_metadata?.provider as string | undefined) ?? user.identities?.[0]?.provider);
      return { id: user.id, provider };
    },
    onChange(callback) {
      const { data } = client.auth.onAuthStateChange(() => callback());
      return () => data.subscription.unsubscribe();
    },
    async signInWithOAuth(provider, redirectTo) {
      const { error } = await client.auth.signInWithOAuth({ provider: provider.supabaseId, options: { redirectTo } });
      return { error: toError(error) };
    },
    async exchangeCode(code) {
      const { error } = await client.auth.exchangeCodeForSession(code);
      return { error: toError(error) };
    },
    async adoptAccessToken(accessToken) {
      // 앱 안 웹 화면: 앱의 갱신 열쇠를 웹에 두지 않는다(둘이 같이 갱신하면 세션 전체가 끊길 수 있음). 자리만 채우는 값을 넣어
      // 웹은 갱신에 늘 실패 → 열쇠가 끝나면 조용히 손님 화면 → 앱이 새 열쇠로 다시 부름. 서버가 열쇠를 확인(getUser)한 뒤에만 저장된다.
      const { error } = await client.auth.setSession({ access_token: accessToken, refresh_token: APP_HANDOFF_NO_REFRESH });
      return { error: toError(error) };
    },
    async signOut(scope) {
      await client.auth.signOut({ scope });
    },
    async rpc<T>(name: string, args?: Record<string, unknown>) {
      const { data, error } = await client.rpc(name, args ?? {});
      return { data: (data ?? null) as T | null, error: toError(error) };
    },
    async select<T>(table: string, columns: string, eq?: Record<string, string | boolean>) {
      let query = client.from(table).select(columns);
      for (const [column, value] of Object.entries(eq ?? {})) query = query.eq(column, value);
      const { data, error } = await query;
      return { data: (data ?? null) as T[] | null, error: toError(error) };
    },
  };
}
