// 가입 단계와 갈 곳 정하기. 화면·네트워크 없이 계산만 해서 단위 시험으로 지킨다(R5 §4-1, §4-3).
// REVISION_v24 §39: 가입은 4단계(약관 → 프로필 → 질문 3개 → 휴대폰). 첫 플랜은 오늘 첫 방문의 "플랜 고르기"에서 원하는 사람만.

export const WELCOME_STEPS = ["terms", "profile", "quiz", "app"] as const;
export type WelcomeStep = (typeof WELCOME_STEPS)[number];

export const STEP_LABELS: Record<WelcomeStep, string> = { terms: "약관", profile: "프로필", quiz: "질문", app: "휴대폰" };
/** 꼭 해야 하는 단계. 나머지는 "나중에 할게요"로 건너뛸 수 있다. */
export const REQUIRED_STEPS: readonly WelcomeStep[] = ["terms", "profile"];

export const stepPath = (step: WelcomeStep) => `/welcome/${step}/`;
export const stepIndex = (step: WelcomeStep) => WELCOME_STEPS.indexOf(step);

/** 서버가 알려 주는 내 가입 상태(get_signup_state). 모르면 false 로 둔다. */
export type SignupState = {
  termsOk: boolean;
  profileOk: boolean;
  /** 질문 3개 답을 저장했나(건너뛰면 false 지만 다시 끌고 가지 않는다). */
  quizOk: boolean;
  /** 진행 중인 플랜이 있나(오늘 화면 체크리스트에만 쓴다). */
  planOk: boolean;
  appSeen: boolean;
  deletionPending: boolean;
  /** 가입을 처음 시작하는 빈 계정인가(동의·프로필 줄이 하나도 없음). */
  fresh: boolean;
  nickname?: string | null;
  regionLabel?: string | null;
  /** 질문 3개 답 그대로(서버 welcome_quiz: goals[]·level·days[]). 화면에서 normalizeAnswers 로 읽는다. */
  quiz?: unknown;
};

export const EMPTY_STATE: SignupState = { termsOk: false, profileOk: false, quizOk: false, planOk: false, appSeen: false, deletionPending: false, fresh: true };

/** 필수 두 단계(약관·프로필)를 마치면 가입 완료로 본다. 질문·휴대폰 안내는 오늘 화면 체크리스트로만 다시 권한다. */
export const signupComplete = (state: SignupState) => state.termsOk && state.profileOk && !state.deletionPending;

/** 빠진 필수 단계. 다 했으면 null. */
export function missingRequiredStep(state: SignupState): WelcomeStep | null {
  if (!state.termsOk) return "terms";
  if (!state.profileOk) return "profile";
  return null;
}

/** 이어서 할 첫 단계(선택 단계까지). 가입 흐름 안에서 "다음"이 어디인지 정할 때 쓴다. */
export function firstOpenStep(state: SignupState): WelcomeStep | null {
  return missingRequiredStep(state) ?? (!state.quizOk ? "quiz" : !state.appSeen ? "app" : null);
}

export function nextStep(step: WelcomeStep): WelcomeStep | null {
  return WELCOME_STEPS[stepIndex(step) + 1] ?? null;
}
export function prevStep(step: WelcomeStep): WelcomeStep | null {
  return WELCOME_STEPS[stepIndex(step) - 1] ?? null;
}

/**
 * 돌아갈 곳(next)은 우리 사이트 안 경로만 받는다: "/"로 시작, "//"·"/\"·제어 문자 금지, 가입·콜백 화면 금지.
 * 받을 수 없으면 null.
 */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string" || value.length > 300) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\\]/.test(value)) return null;
  if (/^\/(auth|login|welcome)(\/|$|\?)/.test(value)) return null;
  try {
    const url = new URL(value, "https://robom.kr");
    if (url.origin !== "https://robom.kr") return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export type Destination =
  | { kind: "deletion" }
  | { kind: "welcome"; step: WelcomeStep }
  | { kind: "member"; path: string };

/** 로그인 직후(콜백) 갈 곳: 탈퇴 대기 → 안내 / 필수 빠짐 → 그 단계 / 처음 가입 → 다음 선택 단계 / 다시 온 사람 → next 또는 /today/. */
export function callbackDestination(state: SignupState, next?: string | null): Destination {
  if (state.deletionPending) return { kind: "deletion" };
  const missing = missingRequiredStep(state);
  if (missing) return { kind: "welcome", step: missing };
  return { kind: "member", path: safeNext(next) ?? "/today/" };
}

/**
 * 가입 단계 화면에 들어왔을 때 그대로 둘지, 다른 곳으로 보낼지.
 * - 앞의 필수 단계가 비었으면 그 단계로(약관 없이 프로필 못 감).
 * - 필수가 끝난 사람이 약관·프로필 화면을 다시 열면 다음 선택 단계로(두 번 묻지 않음).
 * - 선택 단계(질문·휴대폰)는 언제든 열 수 있다.
 */
export function guardStep(step: WelcomeStep, state: SignupState): WelcomeStep | "member" | null {
  if (state.deletionPending) return "member";
  const missing = missingRequiredStep(state);
  if (missing && stepIndex(step) > stepIndex(missing)) return missing;
  if (!missing && (step === "terms" || step === "profile")) return "quiz";
  return null;
}

/** 회원 화면(오늘·기록 등)에서: 가입을 덜 마쳤으면 빠진 단계로 보낸다. */
export function memberPageRedirect(state: SignupState): string | null {
  if (state.deletionPending) return null;
  const missing = missingRequiredStep(state);
  return missing ? stepPath(missing) : null;
}

/** 로그인 화면에 붙는 ?e= 값. 화면 문구는 LoginPanel 이 정한다. 모르는 값은 "error". */
export type LoginError = "cancelled" | "error" | "other-browser" | "storage" | "other-provider" | "deleted" | "full";
export function loginErrorFrom(raw: string | null | undefined): LoginError | null {
  if (!raw) return null;
  return (["cancelled", "error", "other-browser", "storage", "other-provider", "deleted", "full"] as const).find((item) => item === raw) ?? "error";
}

/** 공급자·Supabase 가 돌려준 error 값을 우리 종류로 바꾼다. 값 자체는 화면·기록에 남기지 않는다. */
export function classifyCallbackError(error: string | null, description?: string | null): LoginError {
  const text = `${error ?? ""} ${description ?? ""}`.toLowerCase();
  if (/access_denied|cancel|user_denied|consent/.test(text)) return "cancelled";
  if (/code verifier|code_verifier|pkce|flow state|bad_code_verifier|invalid flow/.test(text)) return "other-browser";
  return "error";
}
