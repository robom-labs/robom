// 플랜 시작하기 안내(§57): 거리 · 실력 · 요일로 오늘부터 시작하는 플랜을 짜고, 오늘 화면과 같은 모양(week1)으로 저장한다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const start = await import("../data/plan-start.ts");

test("거리마다 정한 주 수로, 오늘(화) 시작 · 1주차는 그 주 토요일까지", () => {
  for (const dist of ["5K", "10K", "하프", "풀"]) {
    const plan = start.buildStartPlan({ dist, level: 1, weekdays: [1, 3, 5] }, "2026-12-08");
    assert.ok(plan, dist);
    assert.equal(plan.start, "2026-12-08", `${dist} 시작 날`);
    assert.equal(plan.weeks[0].end, "2026-12-12", `${dist} 1주차 끝 = 토`);
    assert.equal(plan.perWeek, 3);
  }
});

test("요일이 2~6개가 아니면 짜지 않는다", () => {
  assert.equal(start.buildStartPlan({ dist: "5K", level: 0, weekdays: [5] }, "2026-12-08"), null);
});

test("저장 모양: week1 은 월 = 0 번호 요일 · 분 · 설명, 이름과 입력값을 같이 담는다", () => {
  const choice = { dist: "10K", level: 1, weekdays: [1, 3, 5, 6] };
  const plan = start.buildStartPlan(choice, "2026-12-08");
  const json = start.startPlanJson(plan, choice);
  assert.equal(json.source, "web-plan-start");
  assert.deepEqual(json.inputs.days, [1, 3, 5, 6]);
  assert.ok(json.week1.length > 0);
  for (const s of json.week1) {
    assert.ok(Number.isInteger(s.day) && s.day >= 0 && s.day <= 6);
    assert.ok([1, 3, 5, 6].includes(s.day), `${s.date} 고른 요일`);
    assert.ok(s.minutes > 0 && s.title);
  }
  assert.ok(JSON.stringify(json).length < 40_000, "40KB 안");
});
