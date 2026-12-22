// 프로그램: 엔진 · 저장 모양 그대로.  node --experimental-strip-types --test tests/train-week-*.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const P = await import("../lib/train-week/program.ts");
const { nameOfSteps } = await import("../lib/train-week/library.ts");
const { parseStored, markDone } = await import("../lib/plan-store/store.ts");
const { addDaysIso, dayNumber, sundayIndex } = await import("../lib/dates.ts");

const TODAY = "2026-12-20";
const DISTS = ["5k", "10k", "half", "full"];
const base = { dist: "10k", nowSec: 52 * 60, goalSec: 48 * 60, runMin: 30, perWeek: 4, period: { kind: "weeks", weeks: 8 }, today: TODAY };
const make = (patch = {}) => {
  const made = P.makeProgram({ ...base, ...patch });
  assert.ok(made.ok, JSON.stringify({ patch, made }));
  return made.stored;
};
const opts = { gym: true, gymMin: 10 };

test("고를 수 있는 주: 고른 주는 모두 그 주 수 그대로 만들어짐", () => {
  assert.deepEqual(DISTS.map((dist) => P.weekChoices(dist, false)), [[4, 8, 12], [8, 12], [8, 12], [12]]);
  assert.deepEqual(P.weekChoices("10k", true), [4, 8, 12], "기록이 있으면 10K 는 4주부터");
  for (const dist of DISTS) for (const weeks of P.weekChoices(dist)) assert.equal(make({ dist, weeks, nowSec: null, goalSec: null, period: { kind: "weeks", weeks } }).plan.weeks.length, weeks);
});

test("거리 · 횟수 · 기록 · 요일을 바꿔도 다 만들어짐: 이름 · 7칸 · 합이 맞음", () => {
  for (const dist of DISTS) for (const perWeek of [1, 2, 3, 5, 7]) for (const [nowSec, goalSec, runMin] of [[null, null, 1], [null, null, 30], [3600, null, 30], [60, 1, 30], [1e6, 1e6, 30], [null, 3000, 20]]) for (const today of [TODAY, "2026-12-24", "2026-12-26"]) {
    const stored = make({ dist, perWeek, nowSec, goalSec, runMin, today, period: { kind: "weeks", weeks: 12 } });
    assert.ok(parseStored(JSON.stringify(stored)), "저장했다 읽히는 모양");
    const weeks = P.programWeeks(stored, today, opts);
    assert.equal(weeks.length, 12);
    assert.equal(weeks.filter((week) => week.now).length, 1);
    for (const week of weeks) {
      assert.equal(week.days.length, 7);
      assert.equal(sundayIndex(week.days[0].date), 0);
      assert.ok(["기초", "쌓기", "다지기", "조절"].includes(week.phaseName)); // 시안 2판 TrainD
      const runs = week.days.flatMap((day) => (day.run ? [day.run] : []));
      assert.equal(runs.length, stored.plan.weeks[week.n - 1].sessions.length);
      for (const run of runs) assert.doesNotMatch(run.name, /걷뛰|지속주|LSD|회복런|템포(?!런)|스트라이드|조깅|목표 페이스|마라톤|풀(?!코스)|NaN|undefined/, run.name);
      assert.ok(Math.abs(runs.reduce((sum, run) => sum + run.min, 0) - week.min) <= runs.length, "훈련 분의 합 = 주 분");
      if (nowSec != null) assert.ok(Math.abs(runs.reduce((sum, run) => sum + run.km, 0) - week.km) <= runs.length * 0.31, "훈련 거리의 합 = 주 거리");
    }
  }
});

test("대회 날에 맞추기: 마지막 날 = 대회 · 짧은 까닭", () => {
  const date = "2027-02-28";
  const stored = make({ period: { kind: "race", date } });
  assert.equal(P.programSession(stored, date).kind, "race");
  assert.equal(P.programRun(stored, date).name, "10K 대회");
  assert.deepEqual(P.programOn(stored, TODAY), { id: stored.id, title: "10K 48분 깨기", weeks: 11, now: 1, leftDays: 70, raceDate: date });
  assert.equal(P.programRun(make({ dist: "full", nowSec: null, goalSec: null, period: { kind: "race", date: "2027-04-04" } }), "2027-04-04").name, "풀코스 대회");
  assert.deepEqual(P.makeProgram({ ...base, period: { kind: "race", date: addDaysIso(TODAY, 7) } }), { ok: false, problem: "4주부터" });
  assert.deepEqual(P.makeProgram({ ...base, period: { kind: "race", date: TODAY } }), { ok: false, problem: "지난 대회" });
  assert.deepEqual(P.makeProgram({ ...base, dist: "full", period: { kind: "weeks", weeks: 8 } }), { ok: false, problem: "12주부터" });
});

test("멀리 있는 대회: 시작 전에는 0주 차 · 끝난 뒤에는 등록한 것 없음", () => {
  const stored = make({ period: { kind: "race", date: "2027-09-05" } });
  assert.ok(stored.plan.start > TODAY);
  assert.equal(P.programOn(stored, TODAY).now, 0);
  assert.equal(P.programOn(stored, stored.plan.start).now, 1);
  assert.equal(P.programOn(stored, stored.plan.end).leftDays, 0);
  assert.equal(P.programOn(stored, addDaysIso(stored.plan.end, 1)), null);
  assert.equal(P.programSession(stored, TODAY), null);
  assert.equal(P.programRun(stored, TODAY), null);
});

test("기록이 없으면 페이스 · 거리 숫자를 안 보임 · 한 번에 30분이 안 되면 걷기·달리기로 시작", () => {
  const stored = make({ nowSec: null, goalSec: null, runMin: 5 });
  const runs = P.programWeeks(stored, TODAY, opts).flatMap((week) => week.days).flatMap((day) => (day.run ? [day.run] : []));
  assert.match(runs[0].name, /달리기 \+ \d+분 걷기/);
  for (const run of runs) { assert.equal(run.km, null); assert.equal(run.pace, ""); }
});

test("근력 같이: 주 2번까지 · 하체는 쉬는 날, 다음 날 힘든 훈련이 없을 때 · 대회 뒤에는 없음 · 끄면 0", () => {
  for (const dist of DISTS) for (const perWeek of [2, 3, 4, 5, 6, 7]) {
    const stored = make({ dist, perWeek, nowSec: null, goalSec: null, period: { kind: "weeks", weeks: 12 } });
    const weeks = P.programWeeks(stored, TODAY, opts);
    let total = 0;
    for (const week of weeks) {
      const gyms = week.days.filter((day) => day.gym);
      assert.ok(gyms.length <= 2);
      total += gyms.length;
      for (const day of gyms) {
        assert.ok(day.date <= stored.plan.end);
        if (!day.gym.legs) continue;
        assert.equal(day.run, null);
        const next = P.programSession(stored, addDaysIso(day.date, 1));
        assert.ok(!next || !(next.hard || next.kind === "long" || next.kind === "race"), day.date);
      }
    }
    assert.ok(total >= weeks.length, `${dist} 주 ${perWeek}번: 근력 ${total}번`);
    assert.ok(P.programWeeks(stored, TODAY, { gym: false, gymMin: 10 }).every((week) => week.days.every((day) => !day.gym)));
  }
});

test("했어요 표시 · 지난 주 · 한 바퀴", () => {
  const stored = make();
  const first = stored.plan.weeks[0].sessions[0].date;
  const later = addDaysIso(TODAY, 14);
  const weeks = P.programWeeks(markDone(stored, first, undefined, 0), later, opts);
  assert.ok(weeks[0].days.find((day) => day.date === first).done);
  const lap = P.programLap(weeks);
  assert.deepEqual(lap.map((item) => item.n), weeks.map((_, index) => index + 1));
  assert.deepEqual(lap.filter((item) => item.past).map((item) => item.n), [1, 2]);
  assert.deepEqual(lap.filter((item) => item.now).map((item) => item.n), [3]);
  assert.equal(dayNumber(stored.plan.start), dayNumber(TODAY));
});

test("달력에 담았다 되읽어도 같은 이름(마지막 날 빼고)", () => {
  for (const dist of DISTS) for (const nowSec of [null, 3600]) {
    const stored = make({ dist, nowSec, goalSec: null, period: { kind: "weeks", weeks: 12 } });
    for (const session of stored.plan.weeks.flatMap((week) => week.sessions)) {
      if (session.kind === "race") continue;
      const run = P.programRun(stored, session.date);
      assert.deepEqual(nameOfSteps(run.workout.steps, run.workout.kind), { tag: run.tag, name: run.name });
    }
  }
});

test("그날 훈련(programDay) = 프로그램 탭의 그날 칸, 프로그램 밖은 빈 값", () => {
  const { stored } = P.makeProgram({ dist: "10k", nowSec: 52 * 60, goalSec: 48 * 60, runMin: 60, perWeek: 3, period: { kind: "weeks", weeks: 8 }, today: TODAY });
  for (const setup of [{ floor: false, band: false }, { floor: true, band: true }]) for (const on of [true, false]) {
    const opts = P.programGym(on, setup);
    const days = P.programWeeks(stored, TODAY, opts).flatMap((week) => week.days);
    for (const day of days) assert.deepEqual(P.programDay(stored, day.date, opts), { run: day.run, gym: day.gym }, day.date);
    assert.equal(days.some((day) => day.gym), on);
  }
  assert.deepEqual(P.programDay(stored, "2020-01-01", P.programGym(true, { floor: false, band: false })), { run: null, gym: null });
});
