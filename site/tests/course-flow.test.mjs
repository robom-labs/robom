import { readFileSync } from "node:fs";
// 코스 선 달리는 방향(lib/course-flow.ts, v2 ⑯-5) 단위 시험: 모양 고르기(한 바퀴 · 여러 바퀴 · 왕복 · 편도 · 방향 모름), 화살표 자리, 나란히 두 줄, 흐르는 빛.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { arrowMarks, flowDash, flowShape, offsetRight, screenLength } from "../lib/course-flow.ts";
import { parseRaceCourses } from "../lib/race-course.ts";

const loop = [[37.5, 127.0], [37.5, 127.01], [37.51, 127.01], [37.51, 127.0], [37.5, 127.0]];
const out = [[37.5, 127.0], [37.5, 127.01], [37.5, 127.02], [37.5, 127.01], [37.5, 127.0]];

test("모양: 방향을 모르면 선만(화살표 · 반환점 없음)", () => {
  const shape = flowShape({ line: out, direction: "unknown", turnarounds: [2] });
  assert.equal(shape.kind, "unknown");
  assert.equal(shape.arrows, false);
  assert.deepEqual(shape.turns, []);
  assert.equal(shape.legs.length, 1);
  assert.equal(flowShape({ line: out }).kind, "unknown", "방향 칸이 없어도 unknown");
});

test("모양: 한 바퀴 · 편도 · 왕복 · 여러 바퀴", () => {
  const one = flowShape({ line: loop, direction: "known" });
  assert.equal(one.kind, "loop");
  assert.equal(one.sameEnds, true);
  const oneway = flowShape({ line: [[37.5, 127.0], [37.6, 127.1]], direction: "known" });
  assert.equal(oneway.kind, "oneway");
  assert.equal(oneway.sameEnds, false);
  const back = flowShape({ line: out, direction: "known", turnarounds: [2] });
  assert.equal(back.kind, "outback");
  assert.deepEqual(back.legs.map((leg) => [leg.back, leg.path.length]), [[false, 3], [true, 3]], "반환점에서 가는 줄 · 오는 줄");
  assert.deepEqual(back.turns, [out[2]]);
  const twice = flowShape({ line: [...loop, ...loop.slice(1)], direction: "known", laps: 2 });
  assert.equal(twice.kind, "laps");
  assert.equal(twice.laps, 2);
  assert.equal(twice.legs[0].path.length, loop.length, "여러 바퀴면 한 바퀴만 그림");
  const twiceOut = flowShape({ line: [...out, ...out.slice(1)], direction: "known", laps: 2, turnarounds: [2, 6] });
  assert.equal(twiceOut.kind, "outback");
  assert.equal(twiceOut.turns.length, 1, "둘째 바퀴 반환점은 같은 자리라 한 번만");
  assert.equal(twiceOut.laps, 2);
});

test("화살표 자리: 간격 · 방향(도)", () => {
  const marks = arrowMarks([[0, 0], [100, 0], [100, 100]], 40, 20);
  assert.deepEqual(marks.map((m) => [Math.round(m.x), Math.round(m.y), Math.round(m.angle)]), [[20, 0, 0], [60, 0, 0], [100, 0, 0], [100, 40, 90], [100, 80, 90]]);
  assert.deepEqual(arrowMarks([[0, 0], [10, 0]], 0), []);
});

test("오른쪽으로 밀기: 왕복 두 줄이 나란히(서로 반대쪽)", () => {
  const go = offsetRight([[0, 0], [100, 0]], 4);
  const back = offsetRight([[100, 0], [0, 0]], 4);
  assert.equal(go[0][1], 4, "동쪽으로 가면 오른쪽 = 화면 아래");
  assert.equal(back[0][1], -4, "돌아오면 반대쪽");
  assert.equal(Math.round(screenLength(go)), 100);
});

test("흐르는 빛: 길이를 100 × N 으로(이음매 없음)", () => {
  // 630px · 210px 마다 → 점 3개(pathLength 300), 점 길이 = 화면 1px(둥근 끝이라 동그란 점).
  assert.deepEqual(flowDash(630, 210), { pathLength: 300, dasharray: "0.48 99.52" });
  const short = flowDash(50, 210);
  assert.equal(short.pathLength, 100);
});

test("진짜 대회 코스 전부: 방향을 아는 선은 화살표, 왕복은 가는 줄과 오는 줄", async () => {
  const all = parseRaceCourses(JSON.parse(await readFile(new URL("../data/race-courses.json", import.meta.url), "utf8")));
  let n = 0;
  for (const list of Object.values(all)) for (const course of list) {
    const shape = flowShape(course);
    assert.equal(shape.arrows, course.direction === "known");
    if (shape.kind === "outback") assert.ok(shape.legs.some((leg) => leg.back), `${course.raceId} ${course.distanceLabel}: 오는 줄`);
    assert.ok(shape.legs.every((leg) => leg.path.length > 1));
    n += 1;
  }
  assert.ok(n >= 94);
});

test("오르막은 왕복이면 갔다가 돌아오는 만큼 한 번만 센다(남산구간 738m → 369m)", () => {
  const s = readFileSync(new URL("../ui/js/cs8.js", import.meta.url), "utf8");
  const up = /up8 = (\(c\) => \{[\s\S]*?\n {2}\})/.exec(s)[1];
  const rkm9 = (c) => (c.l ? c.km : +(c.km * 2).toFixed(1));
  const f = new Function("X", "nl8", `return ${up}`)(() => ({ rkm9 }), () => false);
  assert.equal(f({ km: 4.2, l: false, r: { uk: 43.92857142857142 } }), 369, "212m 오르고 157m 내려오는 길을 왕복");
  assert.equal(f({ km: 2, l: true, r: { uk: 33 } }), 66, "한 바퀴는 그대로");
});
