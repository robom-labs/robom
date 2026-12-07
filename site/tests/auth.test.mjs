// 로그인·가입 단계 계약(R5 §4, REVISION_v24 §32): 갈 곳 정하기·다음 단계·돌아갈 곳 막기·콜백 순서·동의·나이·플랜 미리 보기.
// 서버 대신 가짜 창구(mocked client)를 넣는다. 빌드 없이 .ts 를 바로 불러온다(tests/support/ts-resolve.mjs).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const steps = await import("../lib/auth/steps.ts");
const consents = await import("../lib/auth/consents.ts");
const data = await import("../lib/auth/data.ts");
const { runCallback } = await import("../lib/auth/callback.ts");
const plan = await import("../data/welcome-plan.ts");
const providers = await import("../lib/auth/providers.ts");

const S = (patch = {}) => ({ ...steps.EMPTY_STATE, fresh: false, ...patch });

/** 가짜 Supabase 창구. 부른 순서를 calls 에 남긴다. */
function fakeBackend({ user = { id: "u1", provider: "kakao" }, state = null, rpcError = null, exchangeError = null, tables = {} } = {}) {
  const calls = [];
  return {
    calls,
    kind: "mock",
    async getUser() { calls.push("getUser"); return user; },
    onChange() { return () => {}; },
    async signInWithOAuth() { return { error: null }; },
    async exchangeCode(code) { calls.push(`exchange:${code}`); return { error: exchangeError }; },
    async signOut() {},
    async rpc(name, args) {
      calls.push(`rpc:${name}`);
      if (rpcError && (rpcError.only ?? name) === name) return { data: null, error: rpcError };
      if (name === "get_signup_state") return { data: state, error: null };
      return { data: args ?? true, error: null };
    },
    async select(table) { calls.push(`select:${table}`); return tables[table] ?? { data: [], error: null }; },
  };
}
function memoryStore(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { map, get: (key) => map.get(key) ?? null, set: (key, value) => map.set(key, value), remove: (key) => map.delete(key) };
}

test("필수 단계는 약관 → 프로필 순서이고, 둘 다 끝나면 가입 완료로 본다", () => {
  assert.equal(steps.missingRequiredStep(S()), "terms");
  assert.equal(steps.missingRequiredStep(S({ termsOk: true })), "profile");
  assert.equal(steps.missingRequiredStep(S({ termsOk: true, profileOk: true })), null);
  assert.equal(steps.signupComplete(S({ termsOk: true, profileOk: true })), true);
  assert.equal(steps.signupComplete(S({ termsOk: true, profileOk: true, deletionPending: true })), false);
  assert.equal(steps.firstOpenStep(S({ termsOk: true, profileOk: true })), "quiz");
  assert.equal(steps.firstOpenStep(S({ termsOk: true, profileOk: true, quizOk: true })), "app");
  assert.equal(steps.firstOpenStep(S({ termsOk: true, profileOk: true, quizOk: true, appSeen: true })), null);
  assert.equal(steps.firstOpenStep(S({ termsOk: true, profileOk: true, planOk: true })), "quiz", "플랜이 있어도 질문은 따로(플랜 단계 없음)");
  // §39: 가입은 4단계, 플랜 단계 없음.
  assert.deepEqual([...steps.WELCOME_STEPS], ["terms", "profile", "quiz", "app"]);
  assert.deepEqual(steps.WELCOME_STEPS.map((step) => steps.stepPath(step)), ["/welcome/terms/", "/welcome/profile/", "/welcome/quiz/", "/welcome/app/"]);
  assert.equal(steps.nextStep("quiz"), "app");
  assert.equal(steps.prevStep("app"), "quiz");
  assert.equal(steps.nextStep("app"), null);
});

test("로그인 직후 갈 곳: 새 사람은 빠진 단계, 다시 온 사람은 /today/ 또는 next, 탈퇴 대기는 안내", () => {
  assert.deepEqual(steps.callbackDestination(S()), { kind: "welcome", step: "terms" });
  assert.deepEqual(steps.callbackDestination(S({ termsOk: true })), { kind: "welcome", step: "profile" });
  assert.deepEqual(steps.callbackDestination(S({ termsOk: true, profileOk: true })), { kind: "member", path: "/today/" });
  assert.deepEqual(steps.callbackDestination(S({ termsOk: true, profileOk: true }), "/races/?m=3"), { kind: "member", path: "/races/?m=3" });
  // 가입 미완료면 next 보다 가입이 먼저.
  assert.deepEqual(steps.callbackDestination(S({ termsOk: true }), "/races/"), { kind: "welcome", step: "profile" });
  assert.deepEqual(steps.callbackDestination(S({ termsOk: true, profileOk: true, deletionPending: true })), { kind: "deletion" });
  // 약관 판이 바뀐 기존 회원(프로필 있음, 지금 판 동의 없음)은 약관만 다시.
  assert.deepEqual(steps.callbackDestination(S({ profileOk: true })), { kind: "welcome", step: "terms" });
});

test("돌아갈 곳(next)은 우리 사이트 안 경로만 받는다", () => {
  for (const ok of ["/races/", "/today/", "/races/2026-seoul/?tab=course#map", "/account/delete/"]) assert.ok(steps.safeNext(ok), ok);
  for (const bad of ["//evil.example", "https://evil.example/", "/\\evil.example", "javascript:alert(1)", "evil", "", null, undefined, "/auth/callback/", "/login/?next=/x", "/welcome/terms/", `/${"a".repeat(400)}`, "/x\u0000y"]) assert.equal(steps.safeNext(bad), null, String(bad));
});

test("가입 단계 화면 문지기: 앞 단계를 건너뛰지 못하고, 끝낸 필수 단계는 다시 묻지 않는다", () => {
  assert.equal(steps.guardStep("terms", S()), null);
  assert.equal(steps.guardStep("profile", S()), "terms");
  assert.equal(steps.guardStep("quiz", S()), "terms");
  assert.equal(steps.guardStep("app", S({ termsOk: true })), "profile");
  assert.equal(steps.guardStep("profile", S({ termsOk: true })), null);
  assert.equal(steps.guardStep("terms", S({ termsOk: true, profileOk: true })), "quiz");
  assert.equal(steps.guardStep("profile", S({ termsOk: true, profileOk: true })), "quiz");
  for (const step of ["quiz", "app"]) assert.equal(steps.guardStep(step, S({ termsOk: true, profileOk: true, quizOk: true, appSeen: true })), null, step);
  assert.equal(steps.guardStep("terms", S({ profileOk: true })), null, "약관 판이 바뀐 회원은 약관 화면에 머문다");
  assert.equal(steps.guardStep("quiz", S({ deletionPending: true })), "member");
  assert.equal(steps.memberPageRedirect(S({ termsOk: true })), "/welcome/profile/");
  assert.equal(steps.memberPageRedirect(S({ termsOk: true, profileOk: true })), null);
});

test("공급자 오류는 취소·다른 브라우저·오류로 나누고 값은 옮기지 않는다", () => {
  assert.equal(steps.classifyCallbackError("access_denied", "user cancelled"), "cancelled");
  assert.equal(steps.classifyCallbackError("exchange", "invalid flow state, no valid flow state found"), "other-browser");
  assert.equal(steps.classifyCallbackError("exchange", "code verifier missing"), "other-browser");
  assert.equal(steps.classifyCallbackError("server_error", "boom"), "error");
  assert.equal(steps.loginErrorFrom("cancelled"), "cancelled");
  assert.equal(steps.loginErrorFrom("<script>"), "error");
  assert.equal(steps.loginErrorFrom(null), null);
});

test("콜백은 코드를 먼저 세션으로 바꾸고, 그다음에 주소를 지운다", async () => {
  const backend = fakeBackend({ state: { terms_ok: false, profile_ok: false, fresh: true } });
  const order = [];
  const target = await runCallback({
    backend: { ...backend, exchangeCode: async (code) => { order.push(`exchange:${code}`); return { error: null }; } },
    search: "?code=abc&state=s", hash: "",
    scrub: () => order.push("scrub"),
    local: memoryStore(), session: memoryStore({ "robom:auth-pending": "kakao", "robom:auth-next": "/races/" }),
  });
  assert.deepEqual(order, ["exchange:abc", "scrub"]);
  assert.equal(target, "/welcome/terms/");
});

test("콜백: 다시 온 회원은 next 또는 /today/, 지난번 로그인 방법을 기억한다", async () => {
  const local = memoryStore();
  const session = memoryStore({ "robom:auth-pending": "google", "robom:auth-next": "/races/" });
  const target = await runCallback({ backend: fakeBackend({ user: { id: "u1", provider: "google" }, state: { terms_ok: true, profile_ok: true } }), search: "?code=x", hash: "", scrub() {}, local, session });
  assert.equal(target, "/races/");
  assert.equal(local.get("robom:last-provider"), "google");
  assert.equal(session.get("robom:auth-next"), null, "next 는 한 번 쓰고 지운다");
  assert.equal(session.get("robom:auth-pending"), null);
  const again = await runCallback({ backend: fakeBackend({ state: { terms_ok: true, profile_ok: true } }), search: "?code=y", hash: "", scrub() {}, local: memoryStore(), session: memoryStore() });
  assert.equal(again, "/today/");
});

test("콜백 오류: 취소·교환 실패·탈퇴 대기·로그인 값 없음", async () => {
  let scrubbed = 0;
  const base = { hash: "", scrub: () => { scrubbed += 1; }, local: memoryStore(), session: memoryStore() };
  assert.equal(await runCallback({ ...base, backend: fakeBackend(), search: "?error=access_denied&error_description=cancelled" }), "/login/?e=cancelled");
  assert.equal(await runCallback({ ...base, backend: fakeBackend({ exchangeError: { message: "invalid flow state" } }), search: "?code=z" }), "/login/?e=other-browser");
  assert.equal(await runCallback({ ...base, backend: fakeBackend({ exchangeError: { message: "500" } }), search: "?code=z" }), "/login/?e=error");
  assert.equal(await runCallback({ ...base, backend: fakeBackend({ user: null }), search: "" }), "/login/?e=error");
  assert.equal(await runCallback({ ...base, backend: fakeBackend({ state: { terms_ok: true, profile_ok: true, deletion_pending: true } }), search: "?code=q" }), "/login/?e=deleted");
  assert.equal(await runCallback({ ...base, backend: null, search: "?code=must-not-render" }), null, "로그인 값이 없는 빌드는 손님 안내에 머문다");
  assert.equal(scrubbed, 6, "어느 길로 끝나도 주소를 지운다");
});

test("콜백: 이 브라우저가 전에 다른 방법을 썼고 지금 빈 계정이 생겼으면 먼저 묻는다", async () => {
  const local = memoryStore({ "robom:last-provider": "kakao" });
  const target = await runCallback({ backend: fakeBackend({ user: { id: "new", provider: "google" }, state: { fresh: true } }), search: "?code=g", hash: "", scrub() {}, local, session: memoryStore({ "robom:auth-pending": "google" }) });
  assert.equal(target, "/login/?e=other-provider&p=kakao");
  assert.equal(local.get("robom:last-provider"), "kakao", "물어보는 동안 지난 방법을 덮어쓰지 않는다");
  const same = await runCallback({ backend: fakeBackend({ user: { id: "new", provider: "kakao" }, state: { fresh: true } }), search: "?code=k", hash: "", scrub() {}, local: memoryStore({ "robom:last-provider": "kakao" }), session: memoryStore() });
  assert.equal(same, "/welcome/terms/");
});

test("getOnboardingStep: RPC 가 기준, 없으면 본인 표로, 그것도 안 되면 약관부터(건너뛰지 않음)", async () => {
  const viaRpc = await data.getOnboardingStep(fakeBackend({ state: { terms_ok: true, profile_ok: true, quiz_ok: false, plan_ok: false, nickname: "새벽러너", region_label: "서울 마포구" } }));
  assert.equal(viaRpc.source, "rpc");
  assert.equal(viaRpc.step, "quiz");
  assert.equal(viaRpc.state.nickname, "새벽러너");

  const now = "2026-12-07T00:00:00Z";
  const rows = ["TERMS", "PRIVACY", "AGE14"].map((type) => ({ consent_type: type, consent_version: consents.CONSENT_VERSION, action: "ACCEPTED", occurred_at: now }));
  const viaTables = await data.getOnboardingStep(fakeBackend({ rpcError: { message: "Could not find the function", code: "PGRST202" }, tables: { user_consents: { data: rows, error: null }, profiles: { data: [], error: null } } }));
  assert.equal(viaTables.source, "tables");
  assert.equal(viaTables.step, "profile");

  const broken = await data.getOnboardingStep(fakeBackend({ rpcError: { message: "network" }, tables: { user_consents: { data: null, error: { message: "network" } } } }));
  assert.equal(broken.source, "fallback");
  assert.equal(broken.step, "terms");
});

test("RPC 이름은 adapter 한곳에 있고, 가입 저장은 complete_signup 으로 간다", async () => {
  assert.deepEqual(data.RPC, {
    signupState: "get_signup_state", recordConsent: "record_user_consent", checkNickname: "check_nickname_available", nicknameCheck: "nickname_check",
    completeSignup: "complete_signup", saveQuiz: "save_welcome_quiz", saveFirstPlan: "save_first_plan", markAppSeen: "mark_welcome_app_seen", requestDeletion: "request_account_deletion",
  });
  const backend = fakeBackend();
  assert.deepEqual(await data.completeSignup(backend, { nickname: "새벽러너", birthYear: 1995, birthdayPassed: null, regionCode: "인천 제물포구" }), { ok: true });
  assert.ok(backend.calls.includes("rpc:complete_signup"));
  const taken = await data.completeSignup(fakeBackend({ rpcError: { message: "이미 사용 중인 닉네임이에요.", code: "23505" } }), { nickname: "x", birthYear: 1990, birthdayPassed: null, regionCode: "서울 마포구" });
  assert.deepEqual(taken, { ok: false, reason: "taken" });
  const young = await data.completeSignup(fakeBackend({ rpcError: { message: "만 14세부터 가입할 수 있어요", code: "P0001" } }), { nickname: "x", birthYear: 2012, birthdayPassed: false, regionCode: "서울 마포구" });
  assert.deepEqual(young, { ok: false, reason: "too-young" });
  // 출생연도는 한 번만(v24_meet_safety): 서버가 BIRTH_YEAR_LOCKED 로 거절하면 화면은 "출생연도 변경 불가 · 고객센터 문의".
  const locked = await data.completeSignup(fakeBackend({ rpcError: { message: "출생연도 변경 · 고객센터", code: "BIRTH_YEAR_LOCKED" } }), { nickname: "x", birthYear: 1991, birthdayPassed: null, regionCode: "서울 마포구" });
  assert.deepEqual(locked, { ok: false, reason: "birth-locked" });
  const lockedByMessage = await data.completeSignup(fakeBackend({ rpcError: { message: "BIRTH_YEAR_LOCKED: 출생연도 변경 · 고객센터", code: "P0001" } }), { nickname: "x", birthYear: 1991, birthdayPassed: null, regionCode: "서울 마포구" });
  assert.deepEqual(lockedByMessage, { ok: false, reason: "birth-locked" });
  // 동의: 켠 줄만, 판과 함께.
  const consentBackend = fakeBackend();
  const recorded = [];
  consentBackend.rpc = async (name, args) => { recorded.push([name, args]); return { data: "id", error: null }; };
  await data.recordConsents(consentBackend, consents.WEB_CONSENTS.filter((item) => item.required));
  assert.deepEqual(recorded.map(([, args]) => args.next_consent_type), ["TERMS", "PRIVACY", "AGE14"]);
  assert.ok(recorded.every(([name, args]) => name === "record_user_consent" && args.next_consent_version === consents.CONSENT_VERSION && args.next_action === "ACCEPTED"));
  // 질문 답은 save_welcome_quiz 로.
  const quizBackend = fakeBackend();
  const sent = [];
  quizBackend.rpc = async (name, args) => { sent.push([name, args]); return { data: true, error: null }; };
  assert.equal(await data.saveQuizAnswers(quizBackend, { goals: ["finish", "health"], level: "none", days: [1, 3, 5] }), null);
  assert.deepEqual(sent, [["save_welcome_quiz", { p_answers: { goals: ["finish", "health"], level: "none", days: [1, 3, 5], race_id: null } }]]);
  // 저장된 답은 get_signup_state 의 quiz 로 돌아와 오늘·/plan/ 이 읽는다.
  assert.deepEqual(data.parseSignupState({ quiz: { goals: ["race"], level: "30min", days: [2, 4] } }).quiz, { goals: ["race"], level: "30min", days: [2, 4] });
});

test("동의 항목(§32): 웹 필수는 약관·개인정보·만 14세, 위치정보는 웹에서 묻지 않고, 건강 정보는 따로 선택", () => {
  assert.deepEqual(consents.REQUIRED_CONSENTS.map((item) => item.id), ["TERMS", "PRIVACY", "AGE14"]);
  assert.equal(consents.WEB_CONSENTS.some((item) => item.id === "LBS"), false);
  assert.ok(consents.CONSENTS.some((item) => item.id === "LBS" && !item.askOnWeb), "LBS 이름은 앱을 위해 남긴다");
  const health = consents.WEB_CONSENTS.find((item) => item.id === "HEALTH_DATA");
  assert.ok(health && !health.required && health.label === "건강 정보 · 심박 · 몸무게");
  assert.equal(consents.WEB_CONSENTS.find((item) => item.id === "MARKETING_PUSH").label, "소식 알림 · 대회 접수 · 새 기능");
  assert.equal(consents.LOCATION_TERMS_HREF, "/terms/location/");
  const ok = (type, action = "ACCEPTED", at = "2026-12-07T00:00:00Z", version = consents.CONSENT_VERSION) => ({ consent_type: type, consent_version: version, action, occurred_at: at });
  assert.deepEqual(consents.missingRequiredConsents([ok("TERMS"), ok("PRIVACY"), ok("AGE14")]), []);
  assert.deepEqual(consents.missingRequiredConsents([ok("TERMS"), ok("PRIVACY")]), ["AGE14"]);
  assert.deepEqual(consents.missingRequiredConsents([ok("TERMS", "ACCEPTED", undefined, "2026-01-old"), ok("PRIVACY"), ok("AGE14")]), ["TERMS"], "옛 판은 다시 묻는다");
  assert.deepEqual(consents.missingRequiredConsents([ok("TERMS"), ok("PRIVACY"), ok("AGE14"), ok("PRIVACY", "REVOKED", "2026-12-08T00:00:00Z")]), ["PRIVACY"], "철회가 더 늦으면 없는 것");
});

test("만 14세(§32): 경계 해는 생일을 한 번 더 묻고, 그 뒤 해는 막는다", () => {
  const year = 2026;
  assert.equal(consents.ageCheck(1990, year), "ok");
  assert.equal(consents.ageCheck(2011, year), "ok");
  assert.equal(consents.ageCheck(2012, year), "ask-birthday");
  assert.equal(consents.ageCheck(2012, year, true), "ok");
  assert.equal(consents.ageCheck(2012, year, false), "too-young");
  assert.equal(consents.ageCheck(2013, year, true), "too-young");
  assert.equal(consents.ageCheck(Number.NaN, year), "too-young");
});

test("공급자 버튼은 카카오 · 네이버 · Google 순서, 네이버는 custom:naver", () => {
  assert.deepEqual(providers.PROVIDERS.map((item) => item.key), ["kakao", "naver", "google"]);
  assert.equal(providers.providerInfo("naver").supabaseId, "custom:naver");
  assert.equal(providers.providerFromIdentity("custom:naver"), "naver");
  assert.equal(providers.providerFromIdentity("github"), null);
});

test("오늘 첫 방문의 플랜 고르기 3개는 질문 답의 요일로 같은 플랜을 만든다", () => {
  const monday = new Date(Date.UTC(2026, 11, 7)); // 2026-12-07 월
  assert.deepEqual(plan.PLAN_PICKS.map((item) => item.title), ["첫 5K", "10K 60분", "하프"]);
  const five = plan.buildPreviewPlan({ goals: ["finish"], level: "none", days: [1, 3, 5] }, monday, "5k");
  assert.equal(five.name, "첫 5K 완주");
  assert.equal(five.tier, "입문");
  assert.equal(five.weeks, 8);
  assert.deepEqual(five.week1.map((item) => item.date), ["2026-12-08", "2026-12-10", "2026-12-12"]);
  assert.match(five.week1[0].title, /^첫 달리기/);
  assert.equal(five.endOn, "2027-01-31");
  assert.deepEqual(five.inputs, { goals: ["finish"], level: "none", days: [1, 3, 5], raceId: null, pick: "5k" });
  assert.deepEqual(plan.buildPreviewPlan({ goals: ["finish"], level: "none", days: [5, 1, 3, 3] }, monday, "5k"), five, "같은 답이면 같은 플랜");
  const ten = plan.buildPreviewPlan(plan.DEFAULT_ANSWERS, monday, "10k");
  assert.equal(ten.name, "10K 60분");
  const half = plan.buildPreviewPlan({ goals: [], level: null, days: [0, 2, 4, 6] }, monday, "half");
  assert.equal(half.name, "하프 완주");
  assert.equal(half.weeks, 12);
  assert.equal(half.week1.at(-1).workoutId, "long-run", "주 3번 이상이면 마지막 날은 롱런");
  assert.equal(half.week1[0].today, true);
  assert.ok(JSON.stringify(plan.planJson(half)).length < 40000, "plan_json 40KB 한도");
  assert.equal(plan.planJson(half).source, "web-today-pick");
  assert.equal(plan.quizComplete({ goals: ["health"], level: "10min", days: [2] }), false);
  assert.equal(plan.quizComplete({ goals: ["health", "diet"], level: "10min", days: [2, 4] }), true);
  assert.equal(plan.quizComplete({ goals: ["finish", "record", "health", "diet"], level: "10min", days: [2, 4] }), false, "목표는 3개까지");
  assert.equal(plan.quizComplete({ goals: [], level: "10min", days: [2, 4] }), false, "목표는 1개 이상");
  // 예전 초안(goal 하나)도 읽는다.
  assert.deepEqual(plan.normalizeAnswers({ goal: "record", level: "30min", days: [3, 1, 9] }), { goals: ["record"], level: "30min", days: [1, 3], raceId: null });
  assert.deepEqual(plan.normalizeAnswers({ goals: ["race", "race", "x", "diet", "health", "finish"], level: "pro" }).goals, ["race", "diet", "health"]);
  // 목표가 플랜 고르기 순서를 정한다(§15-3).
  assert.equal(plan.orderedPicks(["race"])[0].key, "half");
  assert.equal(plan.orderedPicks(["health", "record"])[0].key, "10k");
  assert.equal(plan.orderedPicks(["diet"])[0].key, "5k");
  assert.deepEqual(plan.QUIZ_USES, ["→ 추천 플랜 · 훈련", "→ 페이스 구간", "→ 플랜 요일 · 알림"]);
  assert.match(plan.daysFeedback([1, 3, 5]), /하루씩 쉼/);
  assert.match(plan.daysFeedback([1, 2, 5]), /이틀 연속/);
  assert.equal(plan.kstToday(new Date("2026-12-06T16:30:00Z")).toISOString().slice(0, 10), "2026-12-07", "한국 날짜 기준");
});
