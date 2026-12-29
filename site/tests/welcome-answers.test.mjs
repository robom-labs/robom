// 가입(대개편 10) 계산 시험: 질문 4개 답 → 플랜 엔진 입력(makerSeed) · 주 몇 번 → 요일 · "다음"이 꺼진 이유 · 옛 길 프로필 본인만(13 → 10).
// 빌드 없이 .ts 를 바로 불러온다(tests/support/ts-resolve.mjs).
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const answers = await import("../components/welcome/answers.ts");
const maker = await import("../data/plan-maker.ts");
const plan = await import("../data/welcome-plan.ts");
const data = await import("../lib/auth/data.ts");

test("가입 답 읽기: 서버 모양(race_id·옛 goal 하나)도 지금 모양으로, 답이 없으면 null", () => {
  assert.equal(answers.signupAnswers(null), null);
  assert.equal(answers.signupAnswers({}), null, "목표·실력 둘 다 없으면 답 없음");
  assert.deepEqual(answers.signupAnswers({ goals: ["record", "race"], level: "30min", days: [5, 1, 3], race_id: "r1" }), { goals: ["record", "race"], level: "30min", days: [1, 3, 5], raceId: "r1" });
  assert.deepEqual(answers.signupAnswers({ goal: "health", level: "none" })?.goals, ["health"]);
});

test("주 몇 번 → 요일 묶음은 플랜 엔진 DAY_SETS 그대로(2~6번, 범위 밖은 가장자리로)", () => {
  for (const count of answers.COUNT_CHOICES) {
    assert.deepEqual(answers.daysForCount(count), [...maker.DAY_SETS[count]]);
    assert.equal(answers.daysForCount(count).length, count);
  }
  assert.deepEqual(answers.daysForCount(1), [...maker.DAY_SETS[2]]);
  assert.deepEqual(answers.daysForCount(9), [...maker.DAY_SETS[6]]);
  assert.deepEqual([answers.MIN_RUN_DAYS, answers.MAX_RUN_DAYS], [maker.MIN_DAYS, maker.MAX_DAYS]);
  // 처음 값(월·수·금 = 3번)과 같다 → 질문을 안 건드려도 ③·④가 맞음
  assert.deepEqual(plan.DEFAULT_ANSWERS.days, answers.daysForCount(3));
});

test("가입 답 → 플랜 엔진 입력: 실력 → 등급·기준 기록, 요일 그대로, 플랜이 실제로 만들어짐", () => {
  const cases = [["none", 0], ["10min", 0], ["30min", 1], ["recent", 2]];
  for (const [level, grade] of cases) {
    const seed = answers.makerSeed({ goals: ["finish"], level, days: [1, 3, 5] });
    assert.equal(seed.level, grade, level);
    assert.equal(seed.basis10k, maker.LEVEL_BASIS_10K[grade]);
  }
  const seed = answers.makerSeed({ goals: ["health", "diet"], level: "none", days: [6, 2, 2, 4], raceId: "x" });
  assert.deepEqual(seed.weekdays, [2, 4, 6], "중복 없이 차례대로");
  assert.deepEqual(seed.goals, ["health", "diet"]);
  assert.equal(seed.raceId, "x");
  assert.equal(seed.recent10k, null, "기록은 아직 안 받음(지어내지 않음)");
  assert.deepEqual(answers.makerSeed({ goals: ["finish"], level: null, days: [0] }).weekdays, answers.daysForCount(3), "요일이 모자라면 3번 묶음");
  const made = maker.makePlan({ dist: "5K", goal: null, mode: "period", raceDate: null, weeks: 8, today: "2026-12-10", ...seed });
  assert.notEqual(made.ok, false, JSON.stringify(made));
  assert.ok(made.weeks.length >= 8, "8주 플랜");
  // 플랜 안의 day 는 달력 칸(일 = 0) — 가입 값(월 = 0)으로 돌려서 견준다. 마지막 기록 재기 날은 엔진이 따로 정한다.
  const used = new Set(made.weeks.flatMap((week) => week.sessions.filter((session) => session.kind !== "race").map((session) => (session.day + 6) % 7)));
  assert.ok(used.size > 0);
  for (const day of used) assert.ok(seed.weekdays.includes(day), `가입 요일만 씀: ${day}`);
});

test('"다음"이 꺼진 이유: 빠진 것만, 폰은 지금 화면 것만', () => {
  const empty = { goals: [], level: null, days: [1, 3, 5] };
  assert.equal(answers.quizReason(empty), "1번 목표, 2번 실력을 골라 주세요");
  assert.equal(answers.quizReason({ ...empty, goals: ["finish"] }), "2번 실력을 골라 주세요");
  assert.equal(answers.quizReason({ goals: ["finish"], level: "none", days: [1] }), "4번 요일을 2일 이상 골라 주세요");
  assert.equal(answers.quizReason({ goals: ["finish"], level: "none", days: [1, 3] }), null);
  assert.equal(plan.quizComplete({ goals: ["finish"], level: "none", days: [1, 3] }), true, "이유가 없으면 저장 가능과 같음");
  assert.equal(answers.quizReason(empty, 0), "1번 목표를 골라 주세요");
  assert.equal(answers.quizReason(empty, 1), "2번 실력을 골라 주세요");
  assert.equal(answers.quizReason(empty, 2), null);
});

test("실력 한 줄은 받지 않은 기록을 약속하지 않는다", () => {
  for (const item of plan.LEVELS) assert.doesNotMatch(answers.levelNote(item.key), /기록 기준/);
  assert.match(answers.levelNote("recent"), /훈련에서 기록을 넣으면/);
});

test("옛 길(get_signup_state 없음): profiles 는 본인 줄만 읽는다(13 → 10)", async () => {
  const selects = [];
  const backend = {
    async getUser() { return { id: "me-1", provider: "kakao" }; },
    async rpc() { return { data: null, error: { message: "Could not find the function", code: "PGRST202" } }; },
    async select(table, columns, eq) {
      selects.push({ table, eq });
      if (table === "profiles") return { data: eq?.user_id === "me-1" ? [{ nickname: "나" }] : [{ nickname: "남" }, { nickname: "나" }], error: null };
      return { data: [], error: null };
    },
  };
  const result = await data.getOnboardingStep(backend);
  assert.deepEqual(selects.find((item) => item.table === "profiles")?.eq, { user_id: "me-1" });
  assert.equal(result.state.nickname, "나", "남의 닉네임을 내 것으로 보지 않음");
  // 로그인 정보가 없으면 프로필을 읽지 않고 "프로필 없음"으로(필수 단계를 건너뛰는 쪽으로 틀리지 않게)
  const none = await data.getOnboardingStep({ ...backend, async getUser() { return null; } });
  assert.equal(none.state.profileOk, false);
});

test("가입 화면 글: 질문 4개 · 위치 문구는 실제 동작대로 · 마지막 단계에 앱 준비 중 없음", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const terms = read("components/welcome/TermsStep.tsx");
  assert.doesNotMatch(terms, /웹은 사용 안 함/);
  assert.match(terms, /누를 때만/);
  assert.match(terms, /좌표는 이 기기에서만, 서버엔 시, 군, 구만/);
  assert.doesNotMatch(terms, /시·군·구 이름만 이 브라우저에|서버로 보내거나 저장하지 않아요/, "방침과 다른 옛 말 없음");
  assert.doesNotMatch(terms, /쪽을 열 때 한 번|이미 허락했다면/, "loc.auto 글은 켜는 날까지 없음(공지 30일 뒤)");
  const profile = read("components/welcome/ProfileStep.tsx");
  assert.match(profile, /좌표는 이 기기에서만 쓰고, 서버엔 시, 군, 구만 가요/, "프로필 위치 안내 = 약관 화면과 같은 뜻");
  assert.doesNotMatch(profile, /시·군·구 이름만 이 브라우저에|쪽을 열 때 한 번/, "프로필: 옛 말 · loc.auto 글 없음");
  assert.match(read("components/welcome/QuizStep.tsx"), /네 가지만 알려 주세요/);
  assert.doesNotMatch(read("components/welcome/WelcomeFrame.tsx"), /앱 준비 중|질문 3개/);
  assert.doesNotMatch(read("components/welcome/meta.ts"), /질문 3개/);
  assert.doesNotMatch(read("components/welcome/ProfileStep.tsx"), /저장하지 않아요/, "동네 이름은 기억하므로 '저장 안 함'이라 하지 않음");
});

test("가입 직후 권하는 낱말은 사전의 초보 낱말이고, 사전 화면이 열린 뒤에만 보인다", async () => {
  const source = readFileSync(new URL("../components/welcome/AppStep.tsx", import.meta.url), "utf8");
  const words = JSON.parse(source.match(/BEGINNER_WORDS = (\[[^\]]+\])/)[1]);
  const { TERMS } = await import("../data/dict/terms.ts");
  for (const word of words) assert.equal(TERMS.find((item) => item.word === word)?.level, "beginner", word);
  assert.match(source, /\{DICT_READY && \(/, "DICT_READY 스위치로 숨김");
});
