// 최고 기록 네 줄(lib/records/best.ts): 기기 기록에서 세기 · 넣은 값 먼저 · 훈련 페이스는 가장 잘 달린 줄로.
//   node --experimental-strip-types --test tests/best-records.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const B = await import("../lib/records/best.ts");
const M = await import("../lib/me-values/index.ts");
const run = (over) => ({ id: "x" + Math.random(), date: "2026-11-01", km: 10, sec: 3120, from: "gpx", kind: "run", at: 0, ...over });

test("거리에 맞는 기록만 · 조금 긴 것은 같은 페이스로 줄임 · 걷기와 짧은 것은 뺌", () => {
  const best = B.bestsOf([run({}), run({ km: 10.2, sec: 3111, date: "2026-11-08" }), run({ km: 9.8, sec: 2000 }), run({ kind: "walk", sec: 1500 }), run({ km: 5, sec: 1478 })], {});
  assert.deepEqual(best.k10, { sec: 3050, date: "2026-11-08", typed: false });
  assert.equal(best.k5.sec, 1478);
  assert.equal(best.half, null);
  assert.equal(best.full, null);
});

test("넣은 값이 먼저 · 넣은 날 뒤에 더 빨리 달리면 그 기록 · 지우면 기록에서", () => {
  const me = { bests: { k10: { sec: 3200, date: "2026-11-10" } } };
  assert.equal(B.bestsOf([run({ sec: 3000 })], me).k10.sec, 3200, "전에 잘못 잰 빠른 기록은 안 씀");
  assert.equal(B.bestsOf([run({ sec: 3000, date: "2026-11-20" })], me).k10.sec, 3000);
  assert.equal(B.bestsOf([run({ sec: 3000, date: "2026-11-20" })], B.withBest([run({ sec: 3000 })], me, "k10", null, "2026-12-01")).k10.sec, 3000);
});

test("저장하면 훈련 페이스 기록은 네 줄 가운데 가장 잘 달린 것 · 다른 내 값은 그대로", () => {
  const next = B.withBest([run({ km: 5, sec: 1800 })], { hrMax: 185, race: { km: 5, sec: 1800 } }, "half", 6970, "2026-12-22");
  assert.deepEqual(next.race, { km: 21.0975, sec: 6970, date: "2026-12-22" });
  assert.equal(next.hrMax, 185);
  assert.deepEqual(M.cleanMe(JSON.parse(JSON.stringify(next))), next, "저장했다 읽어도 그대로");
});

test("말이 안 되는 값은 그 줄만 버림", () => {
  assert.equal(M.cleanMe({ bests: { k5: { sec: 10, date: "2026-01-01" } } }).bests, undefined);
  assert.deepEqual(M.cleanMe({ bests: { k5: { sec: 1500, date: "2026-01-01" }, half: { sec: 1, date: "x" } } }).bests, { k5: { sec: 1500, date: "2026-01-01" } });
});
