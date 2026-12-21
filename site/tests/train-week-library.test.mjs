// 훈련 90 · 이름 짓기.  node --experimental-strip-types --test tests/train-week-*.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { LIBRARY, nameOfSteps } = await import("../lib/train-week/library.ts");
const { RUN_WORKOUTS } = await import("../data/train-v2/run-workouts.ts");
const E = await import("../lib/plan-engine/index.ts");

// 시안 2판(12/21): 이름은 이지런 · 롱런 · 템포런 · 인터벌 · 언덕 훈련 · 회복주. 옛 이름(지속주 · LSD · 회복런)이 옛말.
const OLD = /걷뛰|뛰고|뛰기|조깅|지속주|LSD|회복런|템포(?!런)|스트라이드|이지(?!런)|역치|프로그레션|꾸준히|빠르게|롱런 \d|롱런 \d|회복 \d|목표 페이스|마라톤|M 페이스|기록 측정|입문|초급/;
const step = (kind, value, extra = {}) => ({ kind, effort: 1, ...value, ...extra });

test("훈련 90: run-workouts 와 하나씩 짝 · 같은 구간 · 같은 순서", () => {
  assert.equal(LIBRARY.length, 90);
  assert.deepEqual(LIBRARY.map((item) => item.id), RUN_WORKOUTS.map((item) => item.id));
  LIBRARY.forEach((item, index) => {
    assert.equal(item.steps, RUN_WORKOUTS[index].steps, item.id);
    assert.equal(item.level, RUN_WORKOUTS[index].level, item.id);
  });
  assert.equal(new Set(LIBRARY.map((item) => item.id)).size, 90);
});

test("훈련 90: 옛말 없음 · 같은 수준에 같은 이름 없음", () => {
  for (const item of LIBRARY) assert.doesNotMatch(item.name, OLD, item.id);
  assert.equal(new Set(LIBRARY.map((item) => `${item.level}|${item.name}`)).size, 90);
  const name = (id) => LIBRARY.find((item) => item.id === id).name;
  assert.equal(name("intro-run-walk-1-2"), "1분 달리기 + 2분 걷기 × 8");
  assert.equal(name("novice-easy-30"), "30분 이지런");
  assert.equal(name("novice-recovery-run-walk"), "5분 달리기 + 1분 걷기 × 5");
  assert.equal(name("mid-recovery-30"), "30분 회복주");
});

test("훈련 90: 묶음이 구간과 맞음(이름 짓기도 같은 묶음)", () => {
  for (const item of LIBRARY) assert.equal(nameOfSteps(item.steps, RUN_WORKOUTS.find((run) => run.id === item.id).kind).tag, item.tag, `${item.id} ${item.name}`);
});

test("훈련 90: 적은 분 = 시간으로만 된 훈련은 구간 합 그대로 · 거리 훈련은 그 수준 기록으로 ±15%", () => {
  for (const item of LIBRARY) {
    const timed = item.steps.every((one) => one.m == null);
    const min = E.totals(item.steps, E.paceOf(E.paceSetFor10k(E.LEVELS[item.level].basis10k))).sec / 60;
    if (timed) assert.ok(Math.abs(min - item.min) <= 1, `${item.id} ${min} ${item.min}`);
    else assert.ok(Math.abs(min / item.min - 1) <= 0.15, `${item.id} ${min.toFixed(1)} ${item.min}`);
  }
});

test("이름 짓기: 약속한 꼴", () => {
  const P = E.paceSetFromRace(10, 52 * 60, 288);
  const of = (made) => nameOfSteps(made.steps, made.kind);
  assert.deepEqual(of(E.interval(800, 6, P)), { tag: "iv", name: "800m 인터벌 × 6" });
  assert.deepEqual(of(E.interval(1000, 5, P)), { tag: "iv", name: "1km 인터벌 × 5" });
  assert.deepEqual(of(E.repeats(200, 8, P)), { tag: "iv", name: "200m 인터벌 × 8" });
  assert.deepEqual(of(E.tempoRun(20, P)), { tag: "tp", name: "20분 템포런" });
  assert.deepEqual(of(E.cruise(1600, 4, P)), { tag: "tp", name: "크루즈 인터벌 1.6km × 4" });
  assert.deepEqual(of(E.hills(60, 8, P)), { tag: "hl", name: "언덕 인터벌 1분 × 8" });
  assert.deepEqual(of(E.hills(75, 8, P)), { tag: "hl", name: "언덕 인터벌 75초 × 8" });
  assert.deepEqual(of(E.racePace(2, 3, P)), { tag: "rp", name: "대회 페이스 2km × 3" });
  assert.deepEqual(of(E.racePace(8, 1, P)), { tag: "rp", name: "8km 대회 페이스주" });
  assert.deepEqual(of(E.racePace(2, 3, E.paceSetFor10k(3120))), { tag: "rp", name: "대회 페이스 2km × 3" });
  assert.deepEqual(of(E.finalRun("10K 대회", 10, P, true)), { tag: "rp", name: "10K 대회" });
  assert.deepEqual(of(E.finalRun("하프 대회", E.HALF_KM, P, true)), { tag: "rp", name: "하프 대회" });
  assert.deepEqual(of(E.finalRun("풀 대회", E.MARATHON_KM, P, true)), { tag: "rp", name: "풀코스 대회" });
  assert.deepEqual(nameOfSteps([step("easy", { min: 40 })], "easy"), { tag: "jog", name: "40분 이지런" });
  assert.deepEqual(nameOfSteps([step("easy", { min: 40 }), step("stride", { min: 1 / 3 }, { reps: 6, rest: step("jog", { min: 1 }) })], "jog"), { tag: "jog", name: "40분 이지런 + 질주 6회" });
  assert.deepEqual(nameOfSteps([step("long", { min: 90 })], "long"), { tag: "ls", name: "90분 롱런" });
  assert.match(of(E.longFinish(18, P, 4, true)).name, /^\d+분 롱런 \+ 대회 페이스 4km$/);
  assert.deepEqual(nameOfSteps([step("recovery", { min: 30 })], "recovery"), { tag: "rc", name: "30분 회복주" });
  assert.deepEqual(nameOfSteps([step("walk", { min: 30 })], "easy"), { tag: "wk", name: "30분 걷기" });
  const run12 = [step("walk", { min: 5 }), step("easy", { min: 1 }, { reps: 8, rest: step("walk", { min: 2 }) }), step("walk", { min: 5 })];
  assert.deepEqual(nameOfSteps(run12, "walkrun"), { tag: "wr", name: "1분 달리기 + 2분 걷기 × 8" });
  assert.deepEqual(nameOfSteps(run12, "long"), { tag: "ls", name: "1분 달리기 + 2분 걷기 × 8" });
});

test("이름 짓기: 엔진이 만든 모든 플랜의 모든 훈련에 옛말 · 이상한 수 없음", () => {
  const seen = new Set();
  for (const km of [5, 10, E.HALF_KM, E.MARATHON_KM]) for (const level of [0, 1, 2, 3, 4, 5]) for (const goal of ["finish", "steady", "restart", "trail"]) for (const days of [2, 3, 5, 7]) {
    const plan = E.makePlan({ km, goal, goalSec: null, level, mode: "period", weeks: 14, weekdays: E.DAY_SETS[days], today: "2026-12-20" });
    assert.ok(plan.ok);
    for (const session of plan.weeks.flatMap((week) => week.sessions)) seen.add(nameOfSteps(session.steps, session.kind).name);
  }
  assert.ok(seen.size > 60);
  for (const name of seen) {
    assert.doesNotMatch(name, OLD, name);
    assert.doesNotMatch(name, /NaN|undefined|null|\d\.\d{2,}/, name);
  }
});
