// 571 PC와 휴대폰이 어긋나던 것: 헬스 계획 요일, 쉬었다 재개, 더 뛸 것 없는 주의 합, 기록 지우기와 훈련의 완료, PB 시간, 지난 날 더하기, QR의 횟수.
//   node --experimental-strip-types --test tests/fx571-pc.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const part = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b); };
const run = (env, code) => new Function(...Object.keys(env), code)(...Object.values(env));

test("헬스 계획: PC에서 고른 월수금은 휴대폰에도 월수금으로 저장되고, 다시 열면 그대로 눌려 있다", () => {
  const S = {}, A = { ho7() { this.t = { m: 30, days: [0, 2, 4] }; S.ho7 = this.t; }, ho7m: (m) => { S.ho7.m = m; }, ho7d: (d) => { const L = S.ho7.days; S.ho7.days = (L.includes(d) ? L.filter((x) => x !== d) : [...L, d]).sort(); }, ho7g() {} };
  const X = run({ S, A, X: { calm: (f) => f() } }, `return {${part(read("../ui-pc/js/pc241_gym.js"), " gyPlan:", " gyPlanOff:")}}`);
  assert.equal(X.gyPlan(), null);
  // PC 화면의 번호: 일 0, 월 1, 수 3, 금 5. 저장되는 번호: 월 0, 수 2, 금 4, 일 6
  for (const [pc, saved] of [[[1, 3, 5], [0, 2, 4]], [[0, 6], [5, 6]], [[2, 4], [1, 3]]]) {
    X.gyPlanSet(20, pc);
    assert.deepEqual([S.ho7.m, S.ho7.days, X.gyPlan().days], [20, saved, pc]);
  }
});

const num = (o) => {
  const TR = { rest: () => ({ run: () => o.ran }) }, X = { first: () => o.first, d: (k, i) => k + i, nv: () => false, week: () => ({ done: o.done, days: ["a", "b"] }), month: () => ({ done: o.done }), today: 0 };
  const N = { wipe: (K) => { o.wiped = K; return K.length > 0; }, on: (k) => (o.hand || []).includes(k), left: () => o.left, sum: () => o.sum };
  const src = read("../ui-pc/js/pc374_num.js"), sums = part(src, "{const w=X.week,m=X.month", "\nconst old="), rest = part(src, " rest:(k,n)=>", "\n");
  return run({ X, N, TR, nv: () => false, mdays: () => ["a"] }, `${sums};const old={rest:TR.rest},plan=(say,run)=>({say,run});return {X,...{${rest}}}`);
};
test("며칠 쉬기: 계획이 비운 날은 다시 지우지 않는다(재개하면 돌아온다). 손으로 고친 주와 계획이 없을 때만 지운다", () => {
  let o = { ran: true, hand: [5] };
  assert.equal(num(o).rest(3, 4).run(), true);
  assert.deepEqual(o.wiped, [5]);
  o = { ran: true };
  assert.equal(num(o).rest(3, 4).run(), true);
  assert.deepEqual(o.wiped, []);
  o = { ran: false };
  num(o).rest(3, 4).run();
  assert.deepEqual(o.wiped, [3, 4, 5, 6]);
});
test("합계: 더 뛸 것이 남았으면 칸의 합(정수), 안 남았으면 뛴 거리 그대로", () => {
  assert.equal(num({ done: 41.7, sum: 42, left: false }).X.week().km, 41.7);
  assert.equal(num({ done: 103.6, sum: 104, left: false }).X.month().km, 103.6);
  assert.equal(num({ done: 30.4, sum: 35, left: true }).X.week().km, 35);
  assert.equal(num({ done: 0, sum: 92, left: true }).X.month().km, 92);
  const src = part(read("../ui/js/nm374.js"), "const left =", "\n"), left = (L, race = 0) => run({ seen: () => L, PG5: { rkm: () => race } }, `${src};return left`)(["k"]);
  assert.equal(left([{ k: "run", done: 1 }, { k: "str" }]), false);
  assert.equal(left([{ k: "run", done: 1 }, { k: "run" }]), true);
  assert.equal(left([], 10), true, "대회가 남은 날");
});

const real = read("../ui-src/real-b.js");
const undone = (d, log) => {
  const RB = {}, Plan = { d, save() {}, find: (u) => { for (const [k, L] of Object.entries(d)) { const i = L.findIndex((x) => x.u === u); if (i >= 0) return [k, i, L[i]]; } } };
  run({ RB, Plan, FREE_: "자유 러닝", B: { log: { read: () => log, remove: (id) => log.splice(log.findIndex((r) => r.id === id), 1) } } }, part(real, "RB.undone =", "A.gylx ="));
  return RB.undone;
};
test("번호 없는 기록으로 끝낸 훈련: 그 기록을 지우면 안 뛴 것으로, 다른 기록을 지우면 그대로", () => {
  const d = { k: [{ u: "a", k: "run", done: 1, did: 43, dk: 8.02, rid: "r1" }] }, log = [{ id: "r1" }, { id: "r2" }], f = undone(d, log);
  f("r2");
  assert.deepEqual(d.k[0], { u: "a", k: "run", done: 1, did: 43, dk: 8.02, rid: "r1" });
  f("r1");
  assert.deepEqual([d.k, log], [[{ u: "a", k: "run" }], []]);
  assert.match(part(real, "const met8 =", "\n};"), /x\.rid = r\.id/, "완료로 맞출 때 기록의 번호를 적는다");
});
test("지난 날에 손으로 더한 줄: 그 기록을 지우면 줄도 빠진다", () => {
  const d = { k: [{ u: "a", k: "run", done: 1, hnd: 1 }, { u: "b", k: "run", done: 1 }] };
  undone(d, [{ id: "r1", blockId: "a" }, { id: "r2", blockId: "b" }])("r1");
  assert.deepEqual(d.k.map((x) => x.u), ["b"]);
});
test("지난 날 「러닝 기록 추가」: 훈련에 보이는 그 거리로 기록 하나, 두 번 안 적고, 입문은 시간만", () => {
  const add = (nv) => {
    const log = [], A = {}, x = { u: "a", did: 30 };
    run({ A, T9: { on9: () => ({ p: { nv } }) }, PG5: { r1: Math.round, kv: () => 4.6 }, Plan: { find: () => 1 }, B: { log: { read: () => log } }, gym9: { addRun: (r) => log.push(r) } }, part(real, "A.rnlg =", "A.gylg ="));
    A.rnlg("2026-12-28", x);
    A.rnlg("2026-12-28", x);
    return log;
  };
  assert.deepEqual(add(0), [{ date: "2026-12-28", km: 5, sec: 1800, from: "quick", origin: "manual", kind: "run", blockId: "a" }]);
  assert.deepEqual(add(1).map((r) => [r.km, r.sec]), [[0, 1800]]);
  assert.match(part(read("../ui/js/t90.js"), "A.ps90 =", "A.ad9 ="), /redo\(\);\s+if \(A\.rnlg\) A\.rnlg\(k, x\);[\s\S]+undo\(s\)\(\);\s+if \(A\.gylx\) A\.gylx\(x\.u\)/, "계획을 적은 뒤에 기록, 되돌리면 기록도");
});

test("PB: 배지의 「최고」와 같은 시간", () => {
  const best = (L) => run({ runs_: () => L.map(([km, s, k], id) => ({ x: { km, s, k }, id })), api: { t: (s) => s } }, `return ({${part(read("../ui-pc/js/pc241_fn.js"), " best(){", "\n")}}).best()`).filter((x) => !x.l).map((x) => [x.n, x.v, x.day]);
  assert.deepEqual(best([[10.3, 3000, "a"]]), [["10km", 2913, "a"]]);
  assert.deepEqual(best([[21.1, 6900, "a"]]), [["하프", 6899, "a"]]);
  assert.deepEqual(best([[5.2, 1560, "a"], [10.3, 3090, "b"]]), [["5km", 1500, "a"], ["10km", 3000, "b"]]);
  assert.deepEqual(best([[9.95, 3000, "a"]]), [["10km", 3000, "a"]], "조금 모자란 것은 적힌 시간 그대로");
  assert.deepEqual(best([[7, 2000, "a"]]), [], "그 거리를 뛴 적이 없으면 줄이 없다");
});

test("QR로 온 한 주의 횟수는 이 휴대폰의 수준이 아니라 QR의 수준으로 센다", () => {
  const code = part(read("../ui/js/tn12.js"), "const q5 = window.Q5 =", ", p5s ="), seg = (v) => ({ L: [1], rep: v, pair: [{ t: "1km" }] });
  const Q5 = run({ window: {}, document: { querySelector: () => null }, GN: {}, R9: { sg: () => seg(10) }, T9: { sg9: (x, vd) => seg(vd ? 5 : 10) } }, `${code};return q5`), x = { k: "run", g: "f", m: 54 };
  assert.deepEqual([Q5(x), Q5(x, 200)], ["1km 10회", "1km 5회"]);
  assert.match(read("../ui/js/w1_read.js"), /q = Q5\(x, vd\)/);
});
