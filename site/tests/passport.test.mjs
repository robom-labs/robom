// 러닝 여권 도장(components/passport/stamps.ts) 시험 — ⑱-9 · 완주 날 도장 id(lib/fit/finish STAMP_IDS)와 맞춤.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const S = await import("../components/passport/stamps.ts");
const F = await import("../lib/fit/finish.ts");

test("사다리 9칸(시간 6 + 거리 3) · 완주 날 도장 id 가 사다리에 있음 · this-far 는 사다리 밖", () => {
  assert.deepEqual(S.LADDER.map((stamp) => stamp.id), ["first-walk", "first-walkrun", "run-5min", "run-10min", "run-20min", "run-30min", "first-3k", "first-5k", "first-10k"]);
  assert.equal(new Set(S.LADDER.map((stamp) => stamp.id)).size, S.LADDER.length);
  for (const id of [F.STAMP_IDS.first5k, F.STAMP_IDS.first10k]) assert.ok(S.LADDER.some((stamp) => stamp.id === id), id);
  assert.equal(S.THIS_FAR, F.STAMP_IDS.thisFar);
  assert.ok(!S.LADDER.some((stamp) => stamp.id === "this-far"));
});

test("한 기록 → 저절로 받는 도장(이어 달린 분 · km)", () => {
  assert.deepEqual(S.stampsFromRun({ day: "2026-12-01", walk: true }), ["first-walk"]);
  assert.deepEqual(S.stampsFromRun({ day: "2026-12-01", runMin: 1 }), ["first-walk", "first-walkrun"]);
  assert.deepEqual(S.stampsFromRun({ day: "2026-12-01", runMin: 22, km: 3.2 }), ["first-walk", "first-walkrun", "run-5min", "run-10min", "run-20min", "first-3k"]);
  assert.ok(S.stampsFromRun({ day: "2026-12-01", runMin: 30, km: 4.96 }).includes("first-5k"), "GPS 50m 봐줌");
});

test("도장은 처음 받은 날 그대로 · 여기까지는 몇 번이든 · 다음 칸", () => {
  let passport = S.emptyPassport();
  passport = S.withStamp(passport, "first-walk", "2026-11-28");
  passport = S.withStamp(passport, "first-walk", "2026-12-01");
  assert.equal(passport.stamps["first-walk"].day, "2026-11-28");
  const finish = F.finishResult(5, 3.4);
  passport = S.withStamp(passport, finish.stamp, "2026-12-05", finish.km, 5);
  passport = S.withStamp(passport, "this-far", "2026-12-12", 4.1, 5);
  assert.deepEqual(passport.thisFar.map((item) => item.km), [3.4, 4.1]);
  const done = F.finishResult(5, 5);
  passport = S.withStamp(passport, done.stamp, "2026-12-19", done.km, 5);
  const ladder = S.ladderOf(passport, [{ day: "2026-11-30", runMin: 1 }]);
  assert.equal(ladder.got["first-5k"].day, "2026-12-19");
  assert.equal(ladder.got["first-walkrun"].day, "2026-11-30");
  assert.equal(ladder.next, "run-5min");
  assert.equal(ladder.count, 3);
  assert.equal(S.withStamp(passport, "nope", "2026-12-20"), passport, "모르는 id 는 그대로");
});
