// 공유 카드 자료(lib/share-card/run-card.ts): 날짜 · 거리 · 시간 · 페이스만, 지도는 선이 있을 때만.
//   node --experimental-strip-types --test tests/run-card.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/share-card/run-card.ts");

test("거리 · 시간 · 페이스와 날짜", () => {
  const m = R.runCard({ date: "2026-12-17", km: 10.2, sec: 3366, hrAvg: 150 });
  assert.equal(m.day, "12월 17일 목요일");
  assert.deepEqual([m.big, m.unit, ...m.sub], ["10.2", "km", "56:06", "5:30/km"]);
  assert.doesNotMatch(JSON.stringify(m), /150/, "심박은 안 실음");
  assert.deepEqual(R.looksFor(m), ["number", "photo"], "선이 없으면 지도 없음");
});

test("시간만 잰 달리기는 시간이 큰 숫자 · 아무것도 없으면 카드 없음", () => {
  const m = R.runCard({ date: "2026-12-17", km: 0, sec: 1800 });
  assert.deepEqual([m.big, m.unit, m.sub], ["30:00", "", []]);
  assert.equal(R.runCard({ date: "2026-12-17", km: 0, sec: 0 }), null);
});

test("선이 있으면 지도도 고를 수 있음 · 처음 모양은 숫자", () => {
  assert.deepEqual(R.looksFor(R.runCard({ date: "2026-12-17", km: 5, sec: 1500, line: [[37.5, 127], [37.51, 127.01]] })), ["number", "map", "photo"]);
});
