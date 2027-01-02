/** 이번 주 거리의 나머지 흠(말씀 564, 566): 다음 주가 물려받는 숫자, 먼저 뛴 날의 계획, 걷기 기록 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const PG5 = read("../ui/js/pg5.js"), TN = read("../ui/js/tn12.js"), RB = read("../ui-src/real-b.js");
const TODAY = "2027-01-07";

test("다음 주들은 사람이 정한 숫자를 물려받는다: 더 뛴 만큼 뺀 숫자가 아니라", () => {
  const bK = vm.runInNewContext(`${cut(PG5, "const bK = (pr, i) => {", "  }, rcw = ")}}; bK`);
  // 이번 주를 50으로 정했고 이미 12km를 더 뛰어서, 나누는 데 쓰는 숫자는 38이다
  assert.equal(bK({ p: { km: 20 }, wk: { 0: { ks: 38 } }, kn9: { 0: 50 } }, 1), 50);
  assert.equal(bK({ p: { km: 20 }, wk: { 0: { ks: 38 } } }, 1), 38); // 전에 저장한 계획은 그대로
  assert.equal(bK({ p: { km: 20 }, wk: {} }, 3), 20);
});

test("적은 숫자는 그대로, - 와 + 는 다음 주도 같은 만큼만", () => {
  assert.match(TN, /kn9\(i, TYP \|\| Math\.max\(5, h7\.n \+ Math\.round\(g\) - h7\.w\)\)/);
  assert.match(TN, /HS = \{ id, L: \[\], w: w0, n: G\.bK\(pr, i \+ 1\) \}/);
});

/** 오늘의 계획 L 과 기록 R 로 met8 을 한 번 */
function met(L, R, p = { id: "p", start: TODAY }) {
  const g = { TODAY, FREE_: "free", Plan: { d: { [TODAY]: L } }, T9: { on9: () => p }, B: { log: { read: () => R, kind: (q) => q.kind || "run" } } };
  const f = vm.runInNewContext(`${cut(RB, "const met8 = () => {", "/** OLD: ")}; met8`, g);
  return { run: f, day: () => g.Plan.d[TODAY], p };
}
const easy = (o = {}) => ({ u: "n1", k: "run", src: "p9", pid: "p", n: "이지런", g: "e", ...o }), log = (o = {}) => ({ id: "r1", date: TODAY, km: 8.02, sec: 2640, ...o });

test("뛴 뒤에 계획을 짜면 그 러닝이 오늘 훈련이 된다", () => {
  const m = met([easy()], [log()]);
  m.run();
  assert.equal(m.day()[0].done, 1);
  assert.equal(m.day()[0].dk, 8.02);
});

test("앱으로 먼저 뛴 「자유 러닝」도 한 줄로 이어진다: 번호를 옮겨 기록이 따라온다", () => {
  const m = met([{ u: "f1", k: "run", id: "free", n: "자유 러닝", done: 1, did: 44, dk: 8.02 }, easy()], [log({ blockId: "f1" })]);
  m.run();
  assert.equal(m.day().length, 1);
  assert.deepEqual([m.day()[0].n, m.day()[0].u, m.day()[0].dk], ["이지런", "f1", 8.02]);
});

test("계획 하나에 한 번만: 저녁에 더 뛰려고 넣은 훈련은 안 끝난 것으로 남는다", () => {
  const p = { id: "p", start: TODAY }, m = met([], [log()], p);
  m.run(); // 계획이 아직 안 놓임
  assert.equal(p.mt8, undefined);
  const n = met([easy({ u: "x", done: 1, did: 20, dk: 3.3 })], [log()], p);
  n.run();
  n.day().push(easy({ u: "y" }));
  n.run();
  assert.equal(n.day()[1].done, undefined);
});

test("걷기 기록은 러닝 훈련을 끝내지 않는다", () => {
  const m = met([easy()], [log({ kind: "walk" })]);
  m.run();
  assert.equal(m.day()[0].done, undefined);
});

test("손으로 「완료」한 훈련은 그날의 러닝 기록과만 짝이 된다", () => {
  const g = { window: {}, FREE_: "free", PG5: { kv: (x) => x.dk ?? 4 }, N5: { pf: () => "" }, mmss: String, B: { log: { kind: (r) => r.kind || "run" } }, RC: [] };
  vm.runInNewContext(cut(RB, "window.RX8 = (k, L) => {", "/** 그 기록이 기록 화면의"), g);
  const x = { u: "a", k: "run", g: "e", done: 1 }, put = (...R) => { g.RC.splice(0, 9, ...R.map((r) => [0, 0, 0, 0, 0, { dt: TODAY, r }])); return g.window.RX8(TODAY, [x]); };
  assert.equal(put({ id: "w", km: 2.5, sec: 1800, kind: "walk" })[0].dk, undefined);
  assert.equal(put({ id: "w", km: 4, sec: 2800, kind: "walk" }, { id: "r", km: 6.3, sec: 2000 })[0].dk, 6.3);
});
