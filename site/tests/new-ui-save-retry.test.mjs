// 새 화면(/m/)의 계획 저장: 저장 자리가 꽉 차서 못 적은 고침은, 자리가 난 뒤의 다음 저장에서 적힌다.
//   node --experimental-strip-types --test tests/new-ui-save-retry.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const box = new Map();
let full = false;
const localStorage = { getItem: (k) => box.get(k) ?? null, setItem(k, v) { if (full) throw new Error("QuotaExceededError"); box.set(k, String(v)); }, removeItem: (k) => box.delete(k) };
globalThis.window = Object.assign(new EventTarget(), { localStorage });
globalThis.localStorage = localStorage;
await import("../ui-src/b.ts");
const { plan } = globalThis.RB.b;

const DAY = "2026-12-28";
const env = {
  knownRun: () => ({ a: 10, b: 120 }), customRun: (title) => title, group: () => "easy",
  segs: (id, min) => [{ c: "e", m: min, n: "편하게" }], moves: () => ({ rounds: 1, rest: 0, list: [] }), strId: () => "leg", anyStr: () => "leg",
};
const save = (d) => plan.save(d, env, DAY, null, []);
const read = () => plan.load(env, DAY).d[DAY].map((x) => [x.u, x.m]);

test("못 적은 고침은 다음 저장에서 적힘", () => {
  assert.equal(save({ [DAY]: [{ u: "u1", k: "run", id: "이지런", n: "이지런", m: 30 }] }).ok, true);
  const { d } = plan.load(env, DAY);
  d[DAY][0].m = 45;
  full = true;
  assert.equal(save(d).ok, false, "실패는 실패라고 알림");
  full = false;
  assert.equal(save(d).ok, true);
  assert.deepEqual(read(), [["u1", 45]]);
});
