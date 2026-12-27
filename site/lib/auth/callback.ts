// /auth/callback/ 이 하는 일(R5 §4-2): ① 주소의 code·error 읽기 ② 코드 → 세션 ③ 그다음 주소 지우기
// ④ 내 가입 상태 ⑤ 갈 곳. 화면과 떼어 두어 가짜 창구로 단위 시험한다. 코드 값은 화면·기록에 남기지 않는다.
import type { AuthBackend } from "./backend";
import { LAST_PROVIDER_KEY, NEXT_KEY, PENDING_PROVIDER_KEY } from "./config";
import { getOnboardingStep } from "./data";
import { providerInfo } from "./providers";
import { callbackDestination, classifyCallbackError, stepPath } from "./steps";

export type KeyStore = { get(key: string): string | null; set(key: string, value: string): void; remove(key: string): void };

export type CallbackDeps = {
  backend: AuthBackend | null;
  search: string;
  hash: string;
  /** 주소에서 code·state·error 를 지운다. 코드 교환이 끝난 뒤에만 부른다. */
  scrub(): void;
  local: KeyStore;
  session: KeyStore;
  /** 이 기기에 둔 것을 이 사람에게 맞춘다. false = 자리가 없어 로그인을 멈춤(lib/auth/session settleOwner). */
  settle?(user: string): Promise<boolean>;
  /** 이미 그 까닭으로 멈췄는가. */
  full?(): boolean;
};

/** 갈 곳 주소. null 이면 로그인 값이 없는 빌드라 이 화면(손님 안내)에 머문다. */
export async function runCallback(deps: CallbackDeps): Promise<string | null> {
  const query = new URLSearchParams(deps.search);
  const fragment = new URLSearchParams(deps.hash.replace(/^#/, ""));
  const code = query.get("code");
  const error = query.get("error") ?? fragment.get("error");
  const description = query.get("error_description") ?? fragment.get("error_description");

  if (!deps.backend) { deps.scrub(); return null; }
  if (error) { deps.scrub(); return `/login/?e=${classifyCallbackError(error, description)}`; }

  if (code) {
    const exchanged = await deps.backend.exchangeCode(code);
    deps.scrub();
    if (exchanged.error) return `/login/?e=${classifyCallbackError("exchange", exchanged.error.message)}`;
  } else {
    deps.scrub();
  }

  const user = await deps.backend.getUser();
  if (!user) return deps.full?.() ? "/login/?e=full" : "/login/?e=error";
  if (deps.settle && !(await deps.settle(user.id))) return "/login/?e=full";

  const current = providerInfo(deps.session.get(PENDING_PROVIDER_KEY))?.key ?? user.provider;
  const previous = providerInfo(deps.local.get(LAST_PROVIDER_KEY))?.key ?? null;
  const { state } = await getOnboardingStep(deps.backend);

  // 다른 방법으로 처음 들어와 빈 계정이 막 생겼고, 이 브라우저는 전에 다른 방법을 썼다 → 먼저 물어본다(R5 §4-6).
  if (state.fresh && previous && current && previous !== current) return `/login/?e=other-provider&p=${previous}`;

  if (current) deps.local.set(LAST_PROVIDER_KEY, current);
  deps.session.remove(PENDING_PROVIDER_KEY);
  const next = deps.session.get(NEXT_KEY);
  deps.session.remove(NEXT_KEY);

  const goal = callbackDestination(state, next);
  if (goal.kind === "deletion") return "/login/?e=deleted";
  if (goal.kind === "welcome") return stepPath(goal.step);
  return goal.path;
}

export function browserStore(kind: "local" | "session"): KeyStore {
  const area = () => (kind === "local" ? window.localStorage : window.sessionStorage);
  return {
    get: (key) => { try { return area().getItem(key); } catch { return null; } },
    set: (key, value) => { try { area().setItem(key, value); } catch { /* 저장 막힘 */ } },
    remove: (key) => { try { area().removeItem(key); } catch { /* 저장 막힘 */ } },
  };
}
