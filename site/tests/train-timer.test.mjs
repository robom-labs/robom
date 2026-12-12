// 따라 하기 타이머(lib/train-timer) 시험 — MASTER_PLAN_V2 3-6 · ⑥-4.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../lib/train-timer/index.ts");
const G = await import("../data/train-v2/gym-routines.ts");
const W = await import("../data/train-v2/run-workouts.ts");
const E = await import("../lib/plan-engine/index.ts");

test("근력 루틴 20개: 세트마다 하기 → 쉬기 · 마지막 쉬기 없음 · 시간 합이 루틴 시간과 맞음", () => {
  for (const routine of G.GYM_ROUTINES) {
    const phases = T.gymPhases(routine);
    assert.equal(phases.filter((phase) => phase.type === "work").length, routine.moves.reduce((sum, move) => sum + move.sets, 0), routine.id);
    assert.equal(phases[0].type, "work");
    assert.equal(phases.at(-1).type, "work", `${routine.id}: 쉬기로 끝나지 않아요`);
    for (const phase of phases) assert.ok(Number.isInteger(phase.sec) && phase.sec >= 1 && phase.rep >= 1 && phase.rep <= phase.reps, `${routine.id} ${phase.name}`);
    const last = routine.moves.at(-1);
    assert.equal(T.totalSec(phases), G.routineSeconds(routine) - last.restSec, `${routine.id}: 합 = 루틴 시간 − 마지막 쉬기`);
    phases.forEach((phase, index) => index && assert.ok(!(phase.type === "rest" && phases[index - 1].type === "rest"), `${routine.id}: 쉬기가 두 번 이어지지 않아요`));
  }
  const one = T.gymPhases({ id: "x", name: "x", level: 0, minutes: 1, place: "home", moves: [{ name: "스쿼트", part: "quads", sets: 2, reps: 10, restSec: 20 }, { name: "플랭크", part: "core", sets: 1, sec: 30, restSec: 15 }] });
  assert.deepEqual(one.map((phase) => [phase.type, phase.name, phase.sec, phase.rep, phase.reps, phase.count ?? null]), [["work", "스쿼트", 30, 1, 2, 10], ["rest", "쉬기", 20, 1, 2, null], ["work", "스쿼트", 30, 2, 2, 10], ["rest", "쉬기", 20, 2, 2, null], ["work", "플랭크", 30, 1, 1, null]]);
});

test("러닝 훈련 90개: 트랙 그림과 같은 구간 · 시간 합이 같음", () => {
  const paces = E.pacesFromVdot ? E.pacesFromVdot(45) : null;
  const paceOf = paces && E.stepPace ? (kind) => E.stepPace(kind, paces) : () => 330;
  const list = W.RUN_WORKOUTS ?? Object.values(W).find((value) => Array.isArray(value) && value[0]?.steps);
  assert.ok(list.length >= 90);
  for (const workout of list) {
    const flat = E.flatten(workout.steps, paceOf);
    const phases = T.runPhases(workout.steps, paceOf);
    assert.equal(phases.length, flat.length, workout.id);
    assert.ok(Math.abs(T.totalSec(phases) - E.totals(workout.steps, paceOf).sec) <= phases.length * 0.5 + 1e-6, `${workout.id}: 반올림만큼만 달라요`);
    phases.forEach((phase, index) => {
      assert.equal(phase.name, E.STEP_NAME[flat[index].kind]);
      assert.equal(phase.type, flat[index].rest ? "rest" : "work");
      assert.ok(Number.isInteger(phase.sec) && phase.sec >= 1);
    });
  }
  const phases = T.runPhases([{ kind: "warmup", min: 10, effort: 1 }, { kind: "interval", m: 400, effort: 3, reps: 3, rest: { kind: "jog", min: 1, effort: 1 } }, { kind: "cooldown", min: 5, effort: 1 }], () => 300);
  assert.deepEqual(phases.map((phase) => [phase.type, phase.name, phase.sec, phase.rep, phase.reps]), [["work", "워밍업", 600, 1, 1], ["work", "인터벌", 120, 1, 3], ["rest", "조깅", 60, 1, 3], ["work", "인터벌", 120, 2, 3], ["rest", "조깅", 60, 2, 3], ["work", "인터벌", 120, 3, 3], ["work", "쿨다운", 300, 1, 1]]);
  assert.equal(phases[1].m, 400);
});

const P = [{ type: "work", name: "A", sec: 30, group: 0, rep: 1, reps: 2 }, { type: "rest", name: "쉬기", sec: 10, group: 0, rep: 1, reps: 2 }, { type: "work", name: "A", sec: 30, group: 0, rep: 2, reps: 2 }, { type: "work", name: "B", sec: 4, group: 1, rep: 1, reps: 1 }];

test("지난 초 → 지금 차례 · 남은 초 · 다음 차례 · 끝", () => {
  const at = (sec) => T.timerAt(P, sec);
  assert.deepEqual([at(0).index, at(0).left, at(0).ratio, at(0).next.name, at(0).total], [0, 30, 0, "쉬기", 74]);
  assert.deepEqual([at(29.2).index, at(29.2).left], [0, 1], "0.8초 남아도 1");
  assert.deepEqual([at(30).index, at(30).left, at(30).phase.type], [1, 10, "rest"], "딱 끝난 때는 다음 차례");
  assert.deepEqual([at(55).index, at(55).left], [2, 15]);
  assert.equal(at(55).ratio, 0.5);
  assert.deepEqual([at(71).index, at(71).next], [3, null]);
  assert.deepEqual([at(74).finished, at(74).left, at(74).ratio, at(999).elapsed], [true, 0, 1, 74]);
  assert.equal(at(-5).elapsed, 0);
  assert.deepEqual([T.timerAt([], 3).finished, T.timerAt([], 3).phase], [true, null]);
  assert.deepEqual([0, 1, 2, 3, 4, 99].map((index) => T.startOf(P, index)), [0, 30, 40, 70, 74, 74]);
  for (let index = 0; index < P.length; index += 1) assert.equal(T.timerAt(P, T.startOf(P, index)).index, index, "건너뛰면 그 차례의 처음");
});

test("소리 낼 때: 차례 시작 · 끝나기 3 · 2 · 1초 전 · 끝(사이를 통째로 받아 빠뜨리지 않음)", () => {
  const all = T.cuesBetween(P, -1, 74);
  assert.deepEqual(all.filter((cue) => cue.type === "start").map((cue) => [cue.at, cue.phase.name]), [[0, "A"], [30, "쉬기"], [40, "A"], [70, "B"]]);
  assert.deepEqual(all.filter((cue) => cue.type === "count").map((cue) => [cue.at, cue.n]), [[27, 3], [28, 2], [29, 1], [37, 3], [38, 2], [39, 1], [67, 3], [68, 2], [69, 1]], "4초짜리 차례는 세지 않아요");
  assert.deepEqual(all.at(-1), { at: 74, type: "finish" });
  assert.deepEqual(all.map((cue) => cue.at), [...all.map((cue) => cue.at)].sort((a, b) => a - b));
  // 잘게 나눠 받아도 합이 같아요(겹치지도 빠지지도 않음)
  const pieces = [];
  let from = -1;
  for (const to of [0, 0.4, 26.9, 27, 29.5, 31, 31, 45.2, 69.99, 73, 80]) {
    pieces.push(...T.cuesBetween(P, from, to));
    from = to;
  }
  assert.deepEqual(pieces, all);
  assert.deepEqual(T.cuesBetween(P, 30, 30), []);
  assert.deepEqual(T.cuesBetween([], -1, 10), []);
});

test("시계: 시작 · 멈춤 · 다시 · 건너뛰기(벽시계 기준)", () => {
  let clock = T.newClock();
  assert.equal(T.clockSec(clock, 5000), 0);
  assert.equal(T.running(clock), false);
  clock = T.startClock(clock, 1000);
  assert.equal(T.startClock(clock, 9000), clock, "두 번 눌러도 처음 시작 그대로");
  assert.equal(T.clockSec(clock, 11_000), 10);
  assert.equal(T.running(clock), true);
  clock = T.pauseClock(clock, 11_000);
  assert.equal(T.clockSec(clock, 60_000), 10, "멈춘 동안은 안 흘러요");
  assert.equal(T.pauseClock(clock, 20_000), clock);
  clock = T.resumeClock(clock, 41_000);
  assert.equal(T.clockSec(clock, 46_000), 15, "화면이 꺼졌다 켜져도 벽시계로 셈");
  assert.equal(T.resumeClock(clock, 50_000), clock);
  clock = T.seekClock(clock, 46_000, T.startOf(P, 2));
  assert.equal(T.clockSec(clock, 46_000), 40);
  assert.equal(T.clockSec(clock, 47_500), 41.5);
  const paused = T.seekClock(T.pauseClock(clock, 48_000), 99_000, 0);
  assert.equal(T.clockSec(paused, 99_000), 0, "멈춘 채 처음으로");
  assert.equal(T.clockSec(T.resumeClock(paused, 100_000), 103_000), 3);
  assert.equal(T.seekClock(T.newClock(), 1, 30).startedAt, null);
});
