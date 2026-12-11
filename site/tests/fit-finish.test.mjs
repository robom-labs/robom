// 완주 날(⑱-2 끝 · ⑱-13) 시험 — 거리로 정하는 회차 · 80% 검사 · 여기까지 도장 · 대회 날 맞추기.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const F = await import("../lib/fit/index.ts");
const S = await import("../lib/plan-engine/steps.ts");
const D = await import("../data/train-v2/programs.ts");

const mainOf = (workout) => workout.steps.slice(1, -1);
const program = (id) => D.PROGRAMS.find((item) => item.id === id);

test("완주 회차: 준비 5분 → 거리 본운동(편하게) → 마무리 5분", () => {
  for (const km of [5, 10]) {
    const workout = F.finishWorkout({ km, level: 3 });
    assert.equal(workout.goalKm, km);
    assert.equal(workout.steps.length, 3);
    assert.deepEqual([workout.steps[0].min, workout.steps[2].min], [5, 5]);
    assert.deepEqual(mainOf(workout), [{ kind: "easy", m: km * 1000, effort: 1 }]);
    for (const step of workout.steps) assert.equal(S.stepProblem(step), null);
    const stats = F.fitStats(workout, F.levelPaces(3));
    assert.ok(Math.abs(stats.sec / 60 - workout.min) <= 1, `어림 분 ${workout.min}`);
    assert.equal(stats.hardShare, 0);
    const [lo, hi] = F.finishTimeRange(workout);
    assert.ok(lo < workout.min && hi > workout.min && lo % 5 === 0 && hi % 5 === 0);
  }
});

test("[걷뛰로 가기] = 4분 달리고 1분 걷기 반복, 거리는 그대로", () => {
  const workout = F.finishWorkout({ km: 5, level: 3, style: "walkrun" });
  assert.equal(workout.goalKm, 5);
  assert.equal(workout.kind, "walkrun");
  const [set] = mainOf(workout);
  assert.deepEqual([set.kind, set.min, set.rest.kind, set.rest.min], ["easy", 4, "walk", 1]);
  const stats = F.fitStats(workout, F.levelPaces(3));
  const runWalkM = stats.m - S.flatten([workout.steps[0], workout.steps[2]], F.workoutPaceOf(workout)).reduce((sum, item) => sum + item.m, 0);
  assert.ok(runWalkM >= 5000, `반복이 거리를 덮음 ${Math.round(runWalkM)}m`);
});

test("fitToTime · fitLine · quickPick · 느낌 조정은 거리 회차 본운동을 건드리지 않음", () => {
  const base = F.fitToTime({ mode: "run", kind: "easy", level: 3, min: 30, goalKm: 5 });
  assert.equal(base.goalKm, 5);
  for (const min of [10, 15, 30, 60, 120]) {
    const workout = F.fitToTime({ mode: "run", kind: "easy", level: 3, min, goalKm: 5 });
    assert.deepEqual(mainOf(workout), mainOf(base), `${min}분`);
    assert.ok(workout.steps[0].min >= 3 && workout.steps[2].min >= 3);
  }
  const block = { id: "f", kind: "run", title: "첫 5K", min: base.min, workout: base };
  const line = { id: "l", date: "2026-12-11", slot: null, blocks: [block, { id: "s", kind: "strength", title: "근력", min: 10 }], updatedAt: 0 };
  for (const target of [20, 40, 120]) {
    const fitted = F.fitLine(line, target);
    const finish = fitted.blocks.find((item) => item.id === "f");
    assert.deepEqual(mainOf(finish.workout), mainOf(base), `${target}분`);
    assert.equal(finish.workout.goalKm, 5);
    assert.ok(finish.workout.steps[0].min >= 3 && finish.workout.steps[2].min >= 3);
  }
  const picked = F.quickPick({ min: 20, level: 3, planWorkout: base });
  assert.equal(picked.pick.workout.goalKm, 5);
  assert.deepEqual(mainOf(picked.pick.workout), mainOf(base));
  assert.ok(picked.pick.star);
  assert.equal(picked.others.length, 2);
  const input = { mode: "run", kind: "easy", level: 3, min: 45, goalKm: 5 };
  for (const feel of ["easy", "right", "hard"]) assert.deepEqual(F.adjustAfterFeel(input, feel), { input, change: null });
});

test("합격(⑱-13): 5K · 10K 첫 완주 마지막 날 = goalKm 5.0 · 10.0 회차(주 2 · 3번), 나머지 주는 10% 안", () => {
  for (const [id, km] of [["5k-first-8", 5], ["10k-first-10", 10]]) {
    const prog = program(id);
    assert.equal(prog.goalKm, km);
    for (const perWeek of [2, 3]) {
      const weeks = F.programWeeks(prog, perWeek);
      const last = weeks[weeks.length - 1];
      const finish = last[last.length - 1];
      assert.equal(finish.goalKm, km, `${id} ×${perWeek}`);
      const workout = F.programWorkout(prog, perWeek, weeks.length, last.length - 1);
      assert.equal(workout.goalKm, km);
      assert.equal(workout.source, "program");
      assert.deepEqual(mainOf(workout), [{ kind: "easy", m: km * 1000, effort: 1 }]);
      // 완주 날은 하나 · 마지막 주에만.
      assert.equal(weeks.flat().filter((spec) => spec.goalKm != null).length, 1);
      const counted = weeks.map((week) => week.filter((spec) => spec.goalKm == null).reduce((sum, spec) => sum + spec.min, 0));
      for (let i = 1; i < counted.length; i += 1) assert.ok(counted[i] <= counted[i - 1] * 1.1 + 1e-9, `${id} ×${perWeek} ${i + 1}주`);
      // 완주 주 다른 날은 절반쯤 · 주 전체는 전 주보다 늘지 않음.
      const before = weeks[weeks.length - 2];
      const others = last.filter((spec) => spec.goalKm == null);
      assert.equal(others.length, perWeek - 1);
      for (const spec of others) assert.ok(spec.min <= 20, `${id} ×${perWeek} 완주 주 ${spec.min}분`);
      assert.ok(counted[counted.length - 1] <= counted[counted.length - 2] * 0.6 + 1e-9);
      assert.ok(before.every((spec) => spec.goalKm == null));
      assert.ok(F.restBeforeFinish(finish));
    }
  }
  // 완주 날이 없는 프로그램은 그대로 시간 회차.
  for (const id of ["walk-start-4", "first-run-8", "easy-2x", "restart-4", "brisk-walk-6", "walk-to-run-8"]) {
    assert.ok(F.programWeeks(program(id), 3).flat().every((spec) => spec.goalKm == null), id);
  }
  assert.equal(D.finishProgramFor(5).id, "5k-first-8");
  assert.equal(D.finishProgramFor(10).id, "10k-first-10");
  assert.equal(D.finishProgramFor(21.0975), null);
});

test("전 주 기준: 가장 긴 회차가 목표의 80%쯤(5K 4km · 10K 8km), 프로그램대로면 닿음", () => {
  for (const [id, km] of [["5k-first-8", 5], ["10k-first-10", 10]]) {
    for (const perWeek of [2, 3]) {
      const longest = F.plannedLongest(program(id), perWeek);
      assert.ok(longest.km >= km * 0.8, `${id} ×${perWeek} ${longest.km.toFixed(2)}km`);
      assert.equal(F.finishCheck(km, longest).ready, true);
    }
  }
  assert.equal(F.finishCheck(5, { km: 4 }).ready, true);
  const short = F.finishCheck(5, { km: 3.2 });
  assert.equal(short.ready, false);
  assert.deepEqual(short.ask, ["moreWeek", "walkrunFinish", "justTry"]);
  assert.equal(short.needKm, 4);
  // 거리 기록이 없으면 시간으로(5K 30분 · 10K 60분).
  assert.equal(F.finishCheck(5, { min: 30 }).ready, true);
  assert.equal(F.finishCheck(10, { min: 50 }).ready, false);
  assert.equal(F.finishCheck(10, {}).ready, false);
});

test("고르기: [한 주 더] 1주 늘어남 · [걷뛰로 완주] · [그냥 해 보기], 한 번만 물음", () => {
  const prog = program("5k-first-8");
  let state = F.FINISH_START;
  assert.ok(F.shouldAsk(state, F.finishCheck(5, { km: 3 })));
  state = F.applyFinishChoice(state, "moreWeek");
  assert.equal(state.asked, true);
  assert.ok(!F.shouldAsk(state, F.finishCheck(5, { km: 3 })));
  const longer = F.programWeeks(prog, 3, state);
  assert.equal(longer.length, prog.weeks.length + 1);
  assert.equal(longer[longer.length - 1].at(-1).goalKm, 5);
  const counted = longer.map((week) => week.filter((spec) => spec.goalKm == null).reduce((sum, spec) => sum + spec.min, 0));
  for (let i = 1; i < counted.length; i += 1) assert.ok(counted[i] <= counted[i - 1] * 1.1 + 1e-9);
  const walkrun = F.applyFinishChoice(F.FINISH_START, "walkrunFinish");
  const weeks = F.programWeeks(prog, 2, walkrun);
  const workout = F.programWorkout(prog, 2, weeks.length, 1, null, walkrun);
  assert.equal(workout.kind, "walkrun");
  assert.equal(workout.goalKm, 5);
  const tried = F.applyFinishChoice(F.FINISH_START, "justTry");
  assert.equal(F.programWeeks(prog, 3, tried).length, prog.weeks.length);
});

test("못 채운 날: 간 만큼 기록 + 여기까지 도장, [다음 주 다시]는 몇 번이든, 실패 글 없음", () => {
  assert.deepEqual(F.STAMP_IDS, { first5k: "first-5k", first10k: "first-10k", thisFar: "this-far" });
  const done = F.finishResult(5, 5.02);
  assert.equal(done.finished, true);
  assert.equal(done.stamp, "first-5k");
  assert.equal(F.finishResult(10, 10).stamp, "first-10k");
  const part = F.finishResult(10, 3.4);
  assert.equal(part.finished, false);
  assert.equal(part.stamp, "this-far");
  assert.equal(part.km, 3.4);
  assert.ok(part.canRetry);
  for (const result of [done, part, F.finishResult(5, 0)]) assert.ok(!/실패|못 했|실패했/.test(JSON.stringify(result)));
  const prog = program("10k-first-10");
  let state = F.FINISH_START;
  for (let i = 1; i <= 3; i += 1) {
    state = F.retryFinish(state);
    const weeks = F.programWeeks(prog, 3, state);
    assert.equal(weeks.length, prog.weeks.length + i);
    assert.equal(weeks.flat().filter((spec) => spec.goalKm != null).length, 1, "완주 날은 하나(맨 뒤)");
    assert.equal(weeks.at(-1).at(-1).goalKm, 10);
    const counted = weeks.map((week) => week.filter((spec) => spec.goalKm == null).reduce((sum, spec) => sum + spec.min, 0));
    for (let w = 1; w < counted.length; w += 1) assert.ok(counted[w] <= counted[w - 1] * 1.1 + 1e-9, `다시 ${i}: ${w + 1}주`);
  }
});

test("대회가 플랜에 있으면 그날이 완주 날: 주 수를 대회 날에서 거꾸로", () => {
  const prog = program("5k-first-8");
  // 시작 2026-12-13(일)이 든 주부터 대회 2027-02-27(토)이 든 주까지 = 11주.
  const roomy = F.alignToRace(prog, "2026-12-13", "2027-02-27");
  assert.equal(roomy.weeks, 11);
  assert.equal(roomy.padWeeks, 3);
  assert.equal(roomy.skipWeeks, 0);
  assert.equal(roomy.walkrun, false);
  assert.equal(roomy.finishDate, "2027-02-27");
  const tight = F.alignToRace(prog, "2026-12-13", "2027-01-16");
  assert.equal(tight.weeks, 5);
  assert.equal(tight.skipWeeks, 3);
  assert.equal(tight.walkrun, true);
  assert.equal(F.alignToRace(prog, "2026-12-13", "2026-12-01"), null);
  assert.equal(F.alignToRace(program("first-run-8"), "2026-12-13", "2027-02-27"), null);
  for (const align of [roomy, tight]) {
    const weeks = F.programWeeks(prog, 3, { ...F.FINISH_START, padWeeks: align.padWeeks, skipWeeks: align.skipWeeks, style: align.walkrun ? "walkrun" : "run" });
    assert.equal(weeks.length, align.weeks);
    assert.equal(weeks.at(-1).at(-1).goalKm, 5);
    const counted = weeks.map((week) => week.filter((spec) => spec.goalKm == null).reduce((sum, spec) => sum + spec.min, 0));
    for (let w = 1; w < counted.length; w += 1) assert.ok(counted[w] <= counted[w - 1] * 1.1 + 1e-9);
  }
});
