// 러닝 온도 계산(data/meet-temp.ts) 단위 시험. `node --experimental-strip-types --test` 로 돈다.
import assert from "node:assert/strict";
import test from "node:test";
import { PREVIEW_LEDGER, TEMP_START, computeTemp, tempBand } from "../data/meet-temp.ts";

const T = (events, opts = {}) => computeTemp(events, { today: "2026-12-05", ...opts });

test("36.5°에서 시작하고 사건마다 정해진 만큼 바뀐다", () => {
  assert.equal(TEMP_START, 36.5);
  assert.equal(T([]).value, 36.5);
  assert.equal(T([{ date: "2026-12-01", kind: "attend" }]).value, 36.7);
  assert.equal(T([{ date: "2026-12-01", kind: "host_ok" }]).value, 36.8);
  assert.equal(T([{ date: "2026-12-01", kind: "noshow" }]).value, 35.5);
  assert.equal(T([{ date: "2026-12-01", kind: "late_cancel" }]).value, 36.2);
  assert.equal(T([{ date: "2026-12-01", kind: "report_light" }]).value, 35.5);
  assert.equal(T([{ date: "2026-12-01", kind: "report_heavy" }]).value, 34.5);
  assert.equal(T([{ date: "2026-12-01", kind: "report_severe" }]).value, 31.5);
  assert.equal(T([{ date: "2026-12-01", kind: "kicked" }]).value, 36);
  assert.equal(T([{ date: "2026-12-01", kind: "crew_month" }]).value, 36.6);
});

test("하루에 오르는 합계는 +0.6까지", () => {
  const day = "2026-12-01";
  const result = T([
    { date: day, kind: "attend" }, { date: day, kind: "host_ok" },
    { date: day, kind: "praise", from: "a" }, { date: day, kind: "praise", from: "b" }, { date: day, kind: "praise", from: "c" },
  ]);
  assert.equal(result.value, 37.1);
  assert.ok(result.lines.some((line) => line.note === "하루 최대 +0.6" && line.applied === 0));
  // 다음 날은 다시 오른다. 내림은 상한과 상관없다.
  assert.equal(T([{ date: day, kind: "host_ok" }, { date: day, kind: "host_ok" }, { date: "2026-12-02", kind: "attend" }, { date: "2026-12-02", kind: "noshow" }]).value, 36.3);
});

test("같은 사람의 칭찬은 30일에 1번만 센다", () => {
  const events = [
    { date: "2026-10-01", kind: "praise", from: "a" },
    { date: "2026-10-20", kind: "praise", from: "a" },
    { date: "2026-10-20", kind: "praise", from: "b" },
    { date: "2026-10-31", kind: "praise", from: "a" },
  ];
  const result = T(events, { today: "2026-11-01" });
  assert.equal(result.value, 36.8);
  assert.equal(result.lines[1].note, "같은 사람 칭찬 · 30일에 1번");
  assert.equal(result.lines[1].applied, 0);
  assert.equal(result.lines[3].applied, 0.1, "30일이 지나면 다시 센다");
});

test("제재 기간에는 오르지 않고, 내림은 적용된다", () => {
  const sanctions = [{ from: "2026-11-01", to: "2026-11-07" }];
  const result = T([
    { date: "2026-11-03", kind: "attend" },
    { date: "2026-11-03", kind: "late_cancel" },
    { date: "2026-11-08", kind: "attend" },
  ], { sanctions });
  assert.equal(result.lines[0].applied, 0);
  assert.equal(result.lines[0].note, "제재 중 · 안 오름");
  assert.equal(result.value, 36.4);
});

test("0°~99° 안에 머문다", () => {
  const low = Array.from({ length: 10 }, (_, index) => ({ date: `2026-11-${String(index + 1).padStart(2, "0")}`, kind: "report_severe" }));
  assert.equal(T(low).value, 0);
  const high = [];
  for (let day = 0; day < 400; day += 1) {
    const iso = new Date(Date.UTC(2025, 0, 1) + day * 86_400_000).toISOString().slice(0, 10);
    high.push({ date: iso, kind: "attend" }, { date: iso, kind: "host_ok" });
  }
  assert.equal(T(high, { today: "2026-02-05" }).value, 99);
});

test("3개월 쉬면 그 뒤 한 달에 0.1씩 36.5° 쪽으로 돌아간다", () => {
  const events = [{ date: "2026-01-01", kind: "host_ok" }, { date: "2026-01-01", kind: "attend" }];
  assert.equal(T(events, { today: "2026-03-31" }).value, 37, "90일 안에는 그대로");
  assert.equal(T(events, { today: "2026-05-01" }).value, 36.9, "90일 + 30일 → −0.1");
  assert.equal(T(events, { today: "2026-07-30" }).value, 36.6);
  assert.equal(T(events, { today: "2027-06-01" }).value, 36.5, "36.5°를 넘어가지 않는다");
  const low = T([{ date: "2026-01-01", kind: "noshow" }], { today: "2026-06-01" });
  assert.equal(low.value, 35.7, "낮은 온도는 위로 돌아간다");
  assert.ok(low.lines.some((line) => line.kind === "drift"));
});

test("색 구간과 한 단어", () => {
  assert.deepEqual(tempBand(35.9), { band: "blue", word: "조심" });
  assert.deepEqual(tempBand(36.0), { band: "green", word: "보통" });
  assert.deepEqual(tempBand(37.9), { band: "green", word: "보통" });
  assert.deepEqual(tempBand(38.0), { band: "orange", word: "따뜻" });
  assert.deepEqual(tempBand(41.9), { band: "orange", word: "따뜻" });
  assert.deepEqual(tempBand(42.0), { band: "coral", word: "뜨거움" });
});

test("미리 보기 원장은 38.2°이고 '왜 바뀌었나' 줄을 남긴다", () => {
  const result = T(PREVIEW_LEDGER);
  assert.equal(result.value, 38.2);
  assert.equal(result.lines.length, PREVIEW_LEDGER.length);
  assert.ok(result.lines.some((line) => line.note === "같은 사람 칭찬 · 30일에 1번"));
  assert.ok(result.lines.some((line) => line.note === "하루 최대 +0.6"));
});
