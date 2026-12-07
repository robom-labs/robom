// 가짜 창구: 시험·화면 캡처 전용. 브라우저에 window.__robomAuthMock 가 심겨 있을 때만 불러온다.
// 서버에 아무것도 보내지 않고, 이 브라우저 localStorage 안에서만 가입 단계를 흉내 낸다.
import type { AuthBackend, AuthUser, MockSeed, Result } from "./backend";
import { SESSION_STORAGE_KEY } from "./config";
import { PREVIEW_TAKEN_NICKNAMES, cleanNickname, nicknameRuleProblem, normalizeNickname } from "@/lib/live/nickname";

const DB_KEY = "robom-auth-mock:v1";

type MockDb = {
  signedIn: boolean;
  userId: string;
  provider: NonNullable<MockSeed["provider"]>;
  consents: { consent_type: string; consent_version: string; action: "ACCEPTED" | "REVOKED"; occurred_at: string }[];
  profile: { nickname: string; region_code: string; region_label: string; birth_year: number } | null;
  plans: { id: string; title: string; status: string; start_on: string; end_on: string; plan_json: unknown }[];
  appSeen: boolean;
  quiz: unknown;
  lockedBirthYear?: number;
  /** 마지막 닉네임 바꾼 때(30일 규칙 흉내). */
  nickChangedAt?: string;
  deletionPending: boolean;
  taken: string[];
  oauthOutcome: NonNullable<MockSeed["oauthOutcome"]>;
  failRpc: string[];
  /** 시험: 확인 때는 비었지만 저장 때 남이 먼저 가져간 이름(경쟁 흉내). */
  raceNicknames?: string[];
};

function seedDb(seed: MockSeed): MockDb {
  const state = seed.state ?? {};
  const now = new Date().toISOString();
  return {
    signedIn: seed.signedIn ?? false,
    userId: seed.userId ?? "00000000-0000-4000-8000-00000000a11c",
    provider: seed.provider ?? "kakao",
    consents: state.termsOk ? ["TERMS", "PRIVACY", "AGE14"].map((type) => ({ consent_type: type, consent_version: "2026-12-v1", action: "ACCEPTED" as const, occurred_at: now })) : [],
    profile: state.profileOk ? { nickname: seed.nickname ?? "새벽러너", region_code: "서울 마포구", region_label: seed.regionLabel ?? "서울 마포구", birth_year: 1995 } : null,
    plans: [],
    appSeen: state.appSeen ?? false,
    quiz: state.quizOk ? { goals: ["finish"], level: "none", days: [1, 3, 5] } : null,
    deletionPending: state.deletionPending ?? false,
    taken: seed.takenNicknames ?? [...PREVIEW_TAKEN_NICKNAMES],
    oauthOutcome: seed.oauthOutcome ?? "ok",
    failRpc: seed.failRpc ?? [],
    raceNicknames: seed.raceNicknames ?? [],
  };
}

export function createMockBackend(seed: MockSeed): AuthBackend {
  const listeners = new Set<() => void>();
  const read = (): MockDb => {
    try { const raw = window.localStorage.getItem(DB_KEY); if (raw) return JSON.parse(raw) as MockDb; } catch { /* 처음 */ }
    const db = seedDb(seed);
    write(db);
    return db;
  };
  const write = (db: MockDb) => {
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(db));
      if (db.signedIn) window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ mock: true, user: { id: db.userId } }));
      else window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch { /* 저장 막힘 */ }
  };
  const emit = () => listeners.forEach((listener) => listener());
  const ok = <T,>(data: T): Result<T> => ({ data, error: null });
  const fail = <T,>(message: string, code?: string): Result<T> => ({ data: null, error: { message, code } });

  return {
    kind: "mock",
    async getUser(): Promise<AuthUser | null> {
      const db = read();
      return db.signedIn ? { id: db.userId, provider: db.provider } : null;
    },
    onChange(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    async signInWithOAuth(provider, redirectTo) {
      const db = read();
      // 진짜 공급자 대신 곧바로 콜백으로 돌아온다(취소·오류도 흉내).
      const url = new URL(redirectTo);
      if (db.oauthOutcome === "cancel") { url.searchParams.set("error", "access_denied"); url.searchParams.set("error_description", "user cancelled"); }
      else if (db.oauthOutcome === "error") { url.searchParams.set("error", "server_error"); }
      else url.searchParams.set("code", `mock-${provider.key}`);
      window.setTimeout(() => window.location.assign(url.toString()), 400);
      return { error: null };
    },
    async exchangeCode(code) {
      if (!code.startsWith("mock-")) return { error: { message: "invalid flow state, no valid flow state found" } };
      const db = read();
      db.signedIn = true;
      db.provider = (code.slice(5) as MockDb["provider"]) || "kakao";
      write(db);
      emit();
      return { error: null };
    },
    async signOut() {
      const db = read();
      db.signedIn = false;
      write(db);
      emit();
    },
    async rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Result<T>> {
      const db = read();
      if (db.failRpc.includes(name)) return fail(`mock failure: ${name}`, "PGRST500");
      if (!db.signedIn && name !== "check_nickname_available" && name !== "nickname_check") return fail("authentication required", "42501");
      const taken = (value: string) => db.taken.some((item) => normalizeNickname(item) === normalizeNickname(value)) && !(db.profile && normalizeNickname(db.profile.nickname) === normalizeNickname(value));
      switch (name) {
        case "get_signup_state": {
          const required = ["TERMS", "PRIVACY", "AGE14"];
          const termsOk = required.every((type) => db.consents.some((row) => row.consent_type === type && row.action === "ACCEPTED"));
          return ok({
            terms_ok: termsOk, profile_ok: Boolean(db.profile), quiz_ok: Boolean(db.quiz), plan_ok: db.plans.some((plan) => plan.status === "active"), app_seen: db.appSeen,
            deletion_pending: db.deletionPending, fresh: db.consents.length === 0 && !db.profile,
            nickname: db.profile?.nickname ?? null, region_label: db.profile?.region_label ?? null, quiz: db.quiz,
          } as T);
        }
        case "record_user_consent": {
          db.consents.push({ consent_type: String(args.next_consent_type), consent_version: String(args.next_consent_version), action: args.next_action as "ACCEPTED", occurred_at: new Date().toISOString() });
          write(db);
          return ok(crypto.randomUUID() as T);
        }
        case "check_nickname_available": {
          const chosen = String(args.next_nickname ?? "").normalize("NFKC").trim().replace(/\s+/g, " ");
          const valid = chosen.length >= 2 && chosen.length <= 16 && /^[\p{L}\p{N}_. ]+$/u.test(chosen) && !["관리자", "운영자", "러닝봄", "runningbom", "robom", "admin", "support", "operator"].includes(chosen.toLowerCase());
          const available = valid && !db.taken.some((name) => name.toLowerCase() === chosen.toLowerCase());
          return ok({ valid, available, nickname: chosen } as T);
        }
        case "nickname_check": {
          const value = String(args.p ?? "");
          return ok({ status: nicknameRuleProblem(value) ?? (taken(value) ? "taken" : "ok") } as T);
        }
        case "get_nickname_status": {
          const next = db.nickChangedAt ? new Date(Date.parse(db.nickChangedAt) + 30 * 86_400_000) : null;
          const can = !next || next.getTime() <= Date.now();
          return ok({ nickname: db.profile?.nickname ?? null, can_change: Boolean(db.profile) && can, next_change_at: can ? null : next!.toISOString(), last_changed_at: db.nickChangedAt ?? null } as T);
        }
        case "change_nickname": {
          if (!db.profile) return fail("PROFILE_REQUIRED", "P0001");
          const value = cleanNickname(String(args.p_nickname ?? ""));
          const problem = nicknameRuleProblem(value);
          if (problem) return fail(problem === "banned" ? "NICKNAME_BANNED" : "NICKNAME_INVALID", "P0001");
          if (taken(value)) return fail("NICKNAME_TAKEN", "23505");
          if (normalizeNickname(value) === normalizeNickname(db.profile.nickname)) { db.profile.nickname = value; write(db); return ok({ ok: true, nickname: value, counted: false, next_change_at: null } as T); }
          if (db.nickChangedAt && Date.parse(db.nickChangedAt) + 30 * 86_400_000 > Date.now()) return fail("NICKNAME_CHANGE_TOO_SOON", "P0001");
          db.taken.push(db.profile.nickname);   // 예전 닉네임 30일 예약 흉내
          db.profile.nickname = value;
          db.nickChangedAt = new Date().toISOString();
          write(db);
          return ok({ ok: true, nickname: value, counted: true, next_change_at: new Date(Date.now() + 30 * 86_400_000).toISOString() } as T);
        }
        case "complete_signup": {
          const nickname = cleanNickname(String(args.p_nickname ?? ""));
          const problem = nicknameRuleProblem(nickname);
          if (problem) return fail(problem === "banned" ? "NICKNAME_BANNED" : "NICKNAME_INVALID", "P0001");
          if (taken(nickname) || db.raceNicknames?.some((item) => normalizeNickname(item) === normalizeNickname(nickname))) return fail("NICKNAME_TAKEN", "23505");
          const year = Number(args.p_birth_year);
          if (db.lockedBirthYear && db.lockedBirthYear !== year) return fail("출생연도 변경 · 고객센터", "BIRTH_YEAR_LOCKED");
          const boundary = new Date().getFullYear() - 14;
          if (year > boundary || (year === boundary && args.p_birthday_passed !== true)) return fail("만 14세부터 가입", "P0001");
          db.profile = { nickname, region_code: String(args.p_region_code), region_label: String(args.p_region_code), birth_year: year };
          write(db);
          return ok({ ok: true, nickname } as T);
        }
        case "save_first_plan": {
          db.plans = [{ id: crypto.randomUUID(), title: String(args.p_title), status: "active", start_on: String(args.p_start_on), end_on: String(args.p_end_on), plan_json: args.p_plan }];
          write(db);
          return ok(db.plans[0].id as T);
        }
        case "save_welcome_quiz": db.quiz = args.p_answers; write(db); return ok(true as T);
        case "mark_welcome_app_seen": db.appSeen = true; write(db); return ok(true as T);
        case "request_account_deletion": db.deletionPending = true; write(db); return ok(crypto.randomUUID() as T);
        default: return fail(`unknown rpc ${name}`, "PGRST202");
      }
    },
    async select<T>(table: string): Promise<Result<T[]>> {
      const db = read();
      if (!db.signedIn) return ok([] as T[]);
      if (table === "plans") return ok(db.plans.filter((plan) => plan.status === "active") as T[]);
      if (table === "user_consents") return ok(db.consents as T[]);
      if (table === "profiles") return ok((db.profile ? [{ nickname: db.profile.nickname, region_label: db.profile.region_label }] : []) as T[]);
      return ok([] as T[]);
    },
  };
}
