/** 이번 주와 한 달의 km는 보이는 날의 합이다(말씀 374, 491, 564): 뛴 날은 뛴 거리, 남은 날은 계획. 고칠 때 계획 엔진에는 더 뛴 만큼 뺀 숫자가 간다 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const src = readFileSync(new URL("../ui/js/nm374.js", import.meta.url), "utf8");
const TODAY = "2027-01-02", WEEK = ["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", TODAY];

/** 계획 d = {날: km}, 뛴 것 r = {날: km} */
function make(d, r) {
  const g = { window: {}, S: {}, TODAY };
  vm.createContext(g);
  vm.runInContext(`
    const pd = (k) => new Date(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8, 10)), dadd = (t, n) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + n);
    const iso = (t) => t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    const P9 = { LID: { e: "easy" } }, Plan = { d: {}, mk: () => ({}) }, T9 = { on9: () => ({ p: { nv: 0, dist: 10 } }), st9: () => ({ L: [] }), redo() {} };
    const PG5 = { rcs: () => [], kv: (x) => x.v, rkm: () => 0, r1: (x) => Math.round(x * 10) / 10, kx: (v) => v };
    ${src.slice(0, src.indexOf("const N = window.NM7 = {"))}
    window.NM7 = { sum, more, ran }; })();
  `, g);
  const Plan = vm.runInContext("Plan", g);
  for (const k in d) Plan.d[k] = [{ k: "run", g: "e", m: 40, v: d[k], kx: d[k], kq: 40 }];
  // 진짜 이음(rx.js)과 같은 약속: 그날 뛴 것이 있으면 계획 자리에 done 과 rk, dk 를 단 것을 돌려준다
  g.RX8 = g.window.RX8 = (k, L) => r[k] == null ? L : [{ k: "run", done: 1, rk: 1, dk: r[k], rx: L.length ? 0 : 1 }];
  return g.window.NM7;
}

test("뛴 날은 뛴 거리로, 남은 날은 계획으로 더한다", () => {
  const N = make({ [WEEK[2]]: 5, [TODAY]: 8 }, { [WEEK[0]]: 10, [WEEK[2]]: 7 });
  assert.equal(N.sum(WEEK), 25); // 10 + 7 + 8
  assert.equal(N.ran(WEEK), 17);
  assert.equal(N.more(WEEK), 12); // 계획 13 보다 12 더
});

test("뛴 기록이 없으면 예전처럼 계획의 합", () => {
  const N = make({ [WEEK[2]]: 5, [TODAY]: 8 }, {});
  assert.equal(N.sum(WEEK), 13);
  assert.equal(N.more(WEEK), 0);
  assert.equal(N.ran(WEEK), 0);
});

test("계획보다 적게 뛴 날도 뛴 만큼만", () => {
  const N = make({ [WEEK[4]]: 12 }, { [WEEK[4]]: 4 });
  assert.equal(N.sum(WEEK), 4);
  assert.equal(N.more(WEEK), -8);
});

test("아직 오지 않은 날의 기록은 세지 않는다", () => {
  const N = make({ "2027-01-03": 6 }, { "2027-01-03": 99 });
  assert.equal(N.sum(["2027-01-03"]), 6);
  assert.equal(N.ran(["2027-01-03"]), 0);
});
