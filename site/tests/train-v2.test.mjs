// 훈련 v2 자료(data/train-v2) 검사: 달리기 훈련 수준 6 × 종류 6 칸 채움 · 구간 배열 올바름 · 시간 범위, 헬스 루틴 수준별 개수 · 시간 맞음.
//   node --experimental-strip-types --test tests/train-v2.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { RUN_WORKOUTS, runWorkoutsOf, runWorkoutById } = await import("../data/train-v2/run-workouts.ts");
const { GYM_ROUTINES, routineSeconds, gymRoutinesOf } = await import("../data/train-v2/gym-routines.ts");
const { MOVES } = await import("../data/train-gym.ts");
const { stepProblem, flatten, totals, WORKOUT_KINDS } = await import("../lib/plan-engine/steps.ts");
const { paceSetFor10k, paceOf } = await import("../lib/plan-engine/paces.ts");
const { LEVELS } = await import("../lib/plan-engine/levels.ts");

const LEVEL_IDS = [0, 1, 2, 3, 4, 5];
const paceFor = (level) => paceOf(paceSetFor10k(LEVELS[level].basis10k));
const minutesOf = (workout) => totals(workout.steps, paceFor(workout.level)).sec / 60;
const allEfforts = (step) => [step.effort, ...(step.rest ? [step.rest.effort] : [])];

test("달리기 훈련: 72개 이상 · 칸마다 2개 이상", () => {
  assert.ok(RUN_WORKOUTS.length >= 72, `모두 ${RUN_WORKOUTS.length}개`);
  for (const level of LEVEL_IDS)
    for (const kind of WORKOUT_KINDS) {
      const list = runWorkoutsOf(level, kind);
      assert.ok(list.length >= 2, `${LEVELS[level].name} × ${kind}: ${list.length}개`);
    }
});

test("달리기 훈련: id · 이름 겹치지 않음, id 는 영문 소문자 kebab", () => {
  const ids = RUN_WORKOUTS.map((workout) => workout.id);
  const names = RUN_WORKOUTS.map((workout) => workout.name);
  assert.equal(new Set(ids).size, ids.length, "id 겹침");
  assert.equal(new Set(names).size, names.length, "이름 겹침");
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
  for (const id of ids) assert.equal(runWorkoutById(id)?.id, id);
  assert.equal(runWorkoutById("없음"), null);
});

test("달리기 훈련: 모든 구간 올바름(stepProblem)", () => {
  for (const workout of RUN_WORKOUTS) {
    assert.ok(workout.steps.length > 0, workout.id);
    for (const step of workout.steps) assert.equal(stepProblem(step), null, `${workout.id}: ${stepProblem(step)}`);
  }
});

test("입문: 1분 뛰고 2분 걷기가 있고 강도는 2까지 · 20~40분", () => {
  const runWalk = RUN_WORKOUTS.find((workout) => workout.name === "1분 뛰고 2분 걷기");
  assert.ok(runWalk, "1분 뛰고 2분 걷기 없음");
  assert.equal(runWalk.level, 0);
  assert.ok(
    runWalk.steps.some((step) => step.kind === "easy" && step.min === 1 && step.effort === 1 && (step.reps ?? 1) >= 2 && step.rest?.kind === "walk" && step.rest.min === 2 && step.rest.effort === 1),
    "1:2 걷뛰기 구간 없음",
  );
  for (const workout of RUN_WORKOUTS.filter((item) => item.level === 0)) {
    for (const step of workout.steps) for (const effort of allEfforts(step)) assert.ok(effort <= 2, `${workout.id}: 강도 ${effort}`);
    const minutes = minutesOf(workout);
    assert.ok(minutes >= 20 && minutes <= 40, `${workout.id}: ${minutes.toFixed(1)}분`);
  }
});

test("선수급: 세게(강도 3) 구간이 3개 이상인 훈련이 2개 이상", () => {
  const hard = RUN_WORKOUTS.filter((workout) => workout.level === 5).filter((workout) => flatten(workout.steps, paceFor(5)).filter((item) => item.effort === 3).length >= 3);
  assert.ok(hard.length >= 2, `${hard.length}개`);
});

test("달리기 훈련: 시간 15~240분 · LSD 60~180분(초급부터) · 회복 20~45분", () => {
  for (const workout of RUN_WORKOUTS) {
    const minutes = minutesOf(workout);
    assert.ok(minutes >= 15 && minutes <= 240, `${workout.id}: ${minutes.toFixed(1)}분`);
    if (workout.kind === "lsd" && workout.level > 0) assert.ok(minutes >= 60 && minutes <= 180, `${workout.id}: LSD ${minutes.toFixed(1)}분`);
    if (workout.kind === "recovery") assert.ok(minutes >= 20 && minutes <= 45, `${workout.id}: 회복 ${minutes.toFixed(1)}분`);
  }
});

test("헬스 루틴: 수준마다 3개 이상 · 러너 기본 루틴 10 · 20 · 30분(맨몸 · 집)", () => {
  for (const level of LEVEL_IDS) assert.ok(gymRoutinesOf(level).length >= 3, `${LEVELS[level].name}: ${gymRoutinesOf(level).length}개`);
  for (const minutes of [10, 20, 30]) {
    const basic = GYM_ROUTINES.find((routine) => routine.name === `러너 기본 루틴 ${minutes}분`);
    assert.ok(basic, `러너 기본 루틴 ${minutes}분 없음`);
    assert.equal(basic.minutes, minutes);
    assert.equal(basic.place, "home");
    assert.equal(basic.level, 0);
  }
  const ids = GYM_ROUTINES.map((routine) => routine.id);
  const names = GYM_ROUTINES.map((routine) => routine.name);
  assert.equal(new Set(ids).size, ids.length, "id 겹침");
  assert.equal(new Set(names).size, names.length, "이름 겹침");
});

test("헬스 루틴: 동작 시간 합이 minutes ±30% · 동작 · 부위는 train-gym 과 같음", () => {
  const byName = new Map(MOVES.map((move) => [move.name, move]));
  for (const routine of GYM_ROUTINES) {
    const sec = routineSeconds(routine);
    const target = routine.minutes * 60;
    assert.ok(sec >= target * 0.7 && sec <= target * 1.3, `${routine.id}: ${(sec / 60).toFixed(1)}분 / ${routine.minutes}분`);
    for (const move of routine.moves) {
      const known = byName.get(move.name);
      assert.ok(known, `${routine.id}: 모르는 동작 ${move.name}`);
      assert.equal(move.part, known.muscle, `${routine.id}: ${move.name} 부위`);
      assert.ok((move.reps == null) !== (move.sec == null), `${routine.id}: ${move.name} 횟수 또는 초 하나만`);
      assert.ok(Number.isInteger(move.sets) && move.sets >= 1 && move.restSec >= 0, `${routine.id}: ${move.name}`);
    }
    if (routine.place === "home") for (const move of routine.moves) assert.equal(byName.get(move.name).tool, "맨몸", `${routine.id}: 집 루틴에 ${move.name}`);
  }
});
