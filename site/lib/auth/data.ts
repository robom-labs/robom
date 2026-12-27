// 서버 자료 창구(adapter). RPC·표 이름은 여기 한곳에만 적는다 — 이름이 바뀌면 이 표만 고친다.
// 쓰기는 전부 RPC(R5 §2-2): record_user_consent(이미 운영에 있음), complete_signup·get_signup_state·save_welcome_quiz·
// save_first_plan·mark_welcome_app_seen(v24_web_signup migration 으로 새로 생김), request_account_deletion(이미 있음).
import type { AuthBackend, BackendError } from "./backend";
import { missingRequiredConsents, type ConsentItem, type ConsentRow } from "./consents";
import { EMPTY_STATE, firstOpenStep, type SignupState, type WelcomeStep } from "./steps";

export const RPC = {
  signupState: "get_signup_state",
  recordConsent: "record_user_consent",
  checkNickname: "check_nickname_available",
  /** §15-24 중복 확인(v24_nickname_unique). 옛 check_nickname_available 는 앱 0.23.8 이 써서 남김. */
  nicknameCheck: "nickname_check",
  completeSignup: "complete_signup",
  saveQuiz: "save_welcome_quiz",
  saveFirstPlan: "save_first_plan",
  markAppSeen: "mark_welcome_app_seen",
  requestDeletion: "request_account_deletion",
} as const;

export const TABLE = { consents: "user_consents", profiles: "profiles", plans: "plans", deletionJobs: "deletion_jobs" } as const;

type RawState = { quiz?: unknown; terms_ok?: boolean; profile_ok?: boolean; quiz_ok?: boolean; plan_ok?: boolean; app_seen?: boolean; deletion_pending?: boolean; fresh?: boolean; nickname?: string | null; region_label?: string | null };

export function parseSignupState(raw: RawState | null | undefined): SignupState {
  if (!raw || typeof raw !== "object") return EMPTY_STATE;
  return {
    termsOk: raw.terms_ok === true,
    profileOk: raw.profile_ok === true,
    quizOk: raw.quiz_ok === true,
    planOk: raw.plan_ok === true,
    appSeen: raw.app_seen === true,
    deletionPending: raw.deletion_pending === true,
    fresh: raw.fresh === true,
    nickname: raw.nickname ?? null,
    regionLabel: raw.region_label ?? null,
    quiz: raw.quiz ?? null,
  };
}

export type OnboardingResult = { state: SignupState; step: WelcomeStep | null; source: "rpc" | "tables" | "fallback" };

/**
 * 내 가입 단계. 서버 RPC get_signup_state 가 기준이다.
 * RPC 가 아직 없으면(migration 전) 이미 있는 표(user_consents·profiles·deletion_jobs)를 본인 권한으로 읽어 계산하고,
 * 그것도 안 되면 "처음부터"(약관)로 본다 — 필수 단계를 건너뛰는 쪽으로는 절대 틀리지 않게.
 */
export async function getOnboardingStep(backend: AuthBackend): Promise<OnboardingResult> {
  const viaRpc = await backend.rpc<RawState>(RPC.signupState);
  if (!viaRpc.error && viaRpc.data) {
    const state = parseSignupState(viaRpc.data);
    return { state, step: firstOpenStep(state), source: "rpc" };
  }
  // profiles 는 공개 프로필이라 남의 줄도 읽힌다 → 본인 줄만(13 → 10). 로그인 정보가 없으면 "프로필 없음"으로 본다.
  const me = await backend.getUser().catch(() => null);
  const [consents, profiles, jobs] = await Promise.all([
    backend.select<ConsentRow>(TABLE.consents, "consent_type,consent_version,action,occurred_at"),
    me ? backend.select<{ nickname: string | null }>(TABLE.profiles, "nickname", { user_id: me.id }) : Promise.resolve({ data: [] as { nickname: string | null }[], error: null }),
    backend.select<{ status: string }>(TABLE.deletionJobs, "status"),
  ]);
  if (consents.error || profiles.error) {
    const state = { ...EMPTY_STATE, fresh: false };
    return { state, step: "terms", source: "fallback" };
  }
  const rows = consents.data ?? [];
  const profile = (profiles.data ?? [])[0];
  const state: SignupState = {
    termsOk: missingRequiredConsents(rows).length === 0,
    profileOk: Boolean(profile?.nickname),
    quizOk: false,
    planOk: false,
    appSeen: false,
    deletionPending: (jobs.data ?? []).some((job) => job.status === "REQUESTED" || job.status === "PROCESSING"),
    fresh: rows.length === 0 && !profile,
    nickname: profile?.nickname ?? null,
    regionLabel: null,
  };
  return { state, step: firstOpenStep(state), source: "tables" };
}

/** 켠 동의 줄마다 한 번씩 기록한다. 선택 항목을 끄면 아무것도 쓰지 않는다(거부는 기록하지 않음). */
export async function recordConsents(backend: AuthBackend, items: readonly ConsentItem[]): Promise<BackendError | null> {
  for (const item of items) {
    const { error } = await backend.rpc(RPC.recordConsent, { next_consent_type: item.id, next_consent_version: item.version, next_action: "ACCEPTED" });
    if (error) return error;
  }
  return null;
}

export type NicknameCheck = { valid: boolean; available: boolean; nickname: string };
export async function checkNickname(backend: AuthBackend, nickname: string): Promise<NicknameCheck | null> {
  const { data, error } = await backend.rpc<NicknameCheck>(RPC.checkNickname, { next_nickname: nickname });
  return error ? null : data;
}

export type SignupInput = { nickname: string; birthYear: number; birthdayPassed: boolean | null; regionCode: string; avatarColor?: string };
/** taken = 저장 때 남이 먼저 가져감(화면은 "방금 다른 분이 쓰기 시작했어요"). banned = 금지어. */
export type SignupResult = { ok: true } | { ok: false; reason: "taken" | "too-young" | "birth-locked" | "invalid" | "banned" | "error" };

export async function completeSignup(backend: AuthBackend, input: SignupInput): Promise<SignupResult> {
  const { error } = await backend.rpc(RPC.completeSignup, {
    p_nickname: input.nickname,
    p_birth_year: input.birthYear,
    p_birthday_passed: input.birthdayPassed,
    p_region_code: input.regionCode,
    p_avatar_color: input.avatarColor ?? null,
    p_install_id: "web",
  });
  if (!error) return { ok: true };
  // 출생연도는 한 번만 저장(v24_meet_safety 의 lock_birth_year 트리거·set_birth_year_once). 바꾸려 하면 BIRTH_YEAR_LOCKED.
  if (/BIRTH_YEAR_LOCKED/.test(`${error.code ?? ""} ${error.message}`)) return { ok: false, reason: "birth-locked" };
  // 닉네임(v24_nickname_unique): 저장 때 서버가 다시 확인한 결과
  if (/NICKNAME_BANNED/.test(error.message)) return { ok: false, reason: "banned" };
  if (/NICKNAME_INVALID/.test(error.message)) return { ok: false, reason: "invalid" };
  if (error.code === "23505" || /사용 중|taken|duplicate/.test(error.message)) return { ok: false, reason: "taken" };
  if (/14세|too young|age/.test(error.message)) return { ok: false, reason: "too-young" };
  if (/닉네임|nickname|invalid/.test(error.message)) return { ok: false, reason: "invalid" };
  return { ok: false, reason: "error" };
}

/** 질문 3개 답(목표 1~3개·지금 실력·요일). 오늘 첫 방문·/plan/·앱이 읽도록 서버 user_settings.settings.welcome_quiz 에 둔다. */
// monthKm: 내 정보 › 내 목표의 "한 달 거리 목표"(§49). 서버 함수는 정해 둔 키만 검사하고 묶음 그대로 저장하므로 표·함수 변경 없이 month_km 로 더한다.
// 목표가 없으면 키를 아예 보내지 않는다(묶음째 저장이라 빼면 지워진다).
export type QuizPayload = { goals: string[]; level: string | null; days: number[]; raceId?: string | null; monthKm?: number | null };
export async function saveQuizAnswers(backend: AuthBackend, answers: QuizPayload): Promise<BackendError | null> {
  const { error } = await backend.rpc(RPC.saveQuiz, { p_answers: { goals: answers.goals, level: answers.level, days: answers.days, race_id: answers.raceId ?? null, ...(answers.monthKm != null ? { month_km: answers.monthKm } : {}) } });
  return error;
}

export type FirstPlanPayload = { title: string; startOn: string; endOn: string; engineVersion: number; plan: unknown };
export async function saveFirstPlan(backend: AuthBackend, payload: FirstPlanPayload): Promise<BackendError | null> {
  const { error } = await backend.rpc(RPC.saveFirstPlan, { p_title: payload.title, p_start_on: payload.startOn, p_end_on: payload.endOn, p_engine_version: payload.engineVersion, p_plan: payload.plan });
  return error;
}

export async function markAppSeen(backend: AuthBackend): Promise<void> {
  await backend.rpc(RPC.markAppSeen);
}

export async function requestDeletion(backend: AuthBackend): Promise<BackendError | null> {
  const { error } = await backend.rpc(RPC.requestDeletion);
  return error;
}

/** 오늘 화면에 쓸 내 자료. 없으면 빈 값(첫 방문 모습). 예시 숫자는 절대 넣지 않는다. */
export type MemberToday = { userId: string | null; nickname: string | null; regionLabel: string | null; plan: { title: string; startOn: string; endOn: string; plan: unknown } | null; state: SignupState; /** 서버의 가입 상태를 바로 읽었나(못 읽어 모자란 값으로 채운 것이 아님) */ sure: boolean };
export async function loadMemberToday(backend: AuthBackend): Promise<MemberToday> {
  const { state, source } = await getOnboardingStep(backend);
  const user = await backend.getUser().catch(() => null);
  const plans = await backend.select<{ title: string; start_on: string; end_on: string; plan_json: unknown }>(TABLE.plans, "title,start_on,end_on,plan_json", { status: "active" });
  const row = plans.error ? null : (plans.data ?? [])[0] ?? null;
  return {
    userId: user?.id ?? null,
    nickname: state.nickname ?? null,
    regionLabel: state.regionLabel ?? null,
    plan: row ? { title: row.title, startOn: row.start_on, endOn: row.end_on, plan: row.plan_json } : null,
    state,
    sure: source === "rpc",
  };
}
