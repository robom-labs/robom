// 초보 길(components/easy/first-steps.ts) 시험 — MASTER_PLAN_V2 ⑱-2 · ⑱-9 · 판 Easy ①②③.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const E = await import("../components/easy/first-steps.ts");
const P = await import("../lib/plan-engine/index.ts");

test("고르기 5칸 · 프로그램은 주 2번 · 회차 수 = 주 × 2 · 모든 회차가 steps[] 로 문제 없음", () => {
  assert.deepEqual(E.PICKS.map((pick) => pick.id), ["walk", "walkrun", "run30", "easy", "record"]);
  for (const program of Object.values(E.PROGRAMS)) {
    assert.equal(program.perWeek, 2);
    if (program.weeks > 0) assert.equal(program.sessions.length, program.weeks * 2, program.name);
    for (const session of program.sessions) {
      for (const step of session.steps) assert.equal(P.stepProblem?.(step) ?? null, null, `${program.name} ${session.name}`);
      const sec = session.steps.reduce((sum, step) => sum + ((step.min ?? 0) * (step.reps ?? 1) + (step.rest?.min ?? 0) * Math.max(0, (step.reps ?? 1) - 1)) * 60, 0);
      assert.equal(Math.round(sec / 60), session.min + (session.steps[0].kind === "walk" && !session.walk ? 6 : 0), `${session.name} 분`);
    }
  }
  assert.equal(E.PROGRAMS.walkrun.sessions[0].name, `걷뛰 ${E.PROGRAMS.walkrun.sessions[0].min}분`);
  assert.equal(E.PROGRAMS.walkrun.sessions.at(-1).name, "편하게 30분");
});

test("진행: 한 것만 센다(못 한 날은 쌓이지 않음) · 힘들었어요는 같은 회차 한 번 더 · 이번 주 2칸까지", () => {
  const base = { pick: "walkrun", startedDay: "2026-12-07", log: [] };
  let state = base;
  assert.equal(E.progressOf(state, "2026-12-11").index, 0);
  state = { ...state, log: [{ day: "2026-12-08", kind: "done", runMin: 1 }] };
  assert.equal(E.progressOf(state, "2026-12-11").index, 1);
  state = { ...state, log: [...state.log, { day: "2026-12-09", kind: "done", runMin: 1, feel: "hard", hold: true }] };
  assert.equal(E.progressOf(state, "2026-12-11").index, 1, "힘들었어요 → 앞으로 가지 않음");
  state = { ...state, log: [...state.log, { day: "2026-12-10", kind: "rest" }] };
  const now = E.progressOf(state, "2026-12-11");
  assert.equal(now.weekDone, 2, "쉬기도 이번 주 칸");
  assert.equal(now.week, 1);
  assert.equal(now.doneToday, false);
  assert.equal(E.progressOf(state, "2026-12-14").weekDone, 0, "새 주(월요일)");
  const all = { ...base, log: Array.from({ length: 16 }, (_, index) => ({ day: `2026-12-${String(index + 1).padStart(2, "0")}`, kind: "done", runMin: 1 })) };
  const end = E.progressOf(all, "2026-12-31");
  assert.equal(end.finished, true);
  assert.equal(end.week, 8);
});

test("시간 도장: 이어 달린 분으로 저절로 · 사다리 8칸 · 달린 날 수", () => {
  assert.deepEqual(E.STAMPS.map((stamp) => stamp.name), ["첫 걷기", "첫 걷뛰", "5분 이어 달리기", "10분 이어 달리기", "20분 이어 달리기", "30분 이어 달리기", "첫 3km", "첫 5K"]);
  const log = [
    { day: "2026-11-28", kind: "done", walk: true },
    { day: "2026-11-30", kind: "done", runMin: 1 },
    { day: "2026-12-05", kind: "done", runMin: 5 },
    { day: "2026-12-05", kind: "done", runMin: 3 },
    { day: "2026-12-06", kind: "rest" },
  ];
  assert.deepEqual(E.stampsOf(log), { walk: "2026-11-28", walkrun: "2026-11-30", run5: "2026-12-05" });
  assert.equal(E.daysOf(log), 3);
  const walkrun = E.PROGRAMS.walkrun.sessions[0];
  assert.equal(E.runMinDone(walkrun, 20 * 60), 1);
  const easy30 = E.PROGRAMS.easy.sessions[0];
  assert.equal(E.runMinDone(easy30, 3 * 60 + 12 * 60 + 30), 12, "일찍 끝내면 한 만큼");
  assert.equal(E.runMinDone(E.PROGRAMS.walk.sessions[0], 1200), 0);
});

test("주 첫날은 월요일", () => {
  assert.equal(E.weekStart("2026-12-11"), "2026-12-07");
  assert.equal(E.weekStart("2026-12-13"), "2026-12-07");
  assert.equal(E.weekStart("2026-12-14"), "2026-12-14");
});
