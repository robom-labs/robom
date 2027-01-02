// 571 러닝 계획과 훈련: 하루를 고치면 그날만 바뀌는지, 직접 정한 페이스, 거리를 못 잰 러닝, 회복런의 km, 한 번 뛰는 훈련의 글, 보급 롱런.
//   node --test tests/fx571-run.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const part = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b); };
const run = (env, code) => new Function(...Object.keys(env), code)(...Object.values(env));
const plain = (v) => JSON.parse(JSON.stringify(v));

/* 한 주: 2027-01-03(일)부터. 오늘은 월요일. 1km에 7분 */
const TODAY = "2027-01-04", K = (d) => `2027-01-0${d}`;
function plan(days, o = {}) {
  const g = { window: {}, S: {}, TODAY, PC: !!o.pc };
  vm.createContext(g);
  vm.runInContext(`
    const pd = (k) => new Date(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8, 10)), dadd = (t, n) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + n);
    const iso = (t) => t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    const document = { querySelector: (q) => (PC && q.includes("body.pcx") ? {} : null) }, WB5 = () => false, A = {}, re = () => {}, save = () => {}, toast = () => {}, TS = {}, closeSheet = () => {};
    let n9 = 0; const P9 = { LID: { e: "easy", l: "long", t: "tempo", f: "int" }, NM: { e: "이지런", l: "롱런", t: "템포런", f: "인터벌" } };
    const PR = { id: "p", lv: 1, p: { nv: 0, dist: 10, goal: 3600 }, W: [] }, Plan = { d: {}, save() {}, mk: (k, id, m, src) => ({ u: "n" + ++n9, k, id, m, src }) };
    const T9 = { on9: () => PR, st9: () => ({ L: [] }), redo() {}, r12() {}, snap: () => 0, undo: () => 0, say9() {}, DK: () => T9.k, W9: { i: 0 }, ks7: () => [0, 1, 2, 3, 4, 5, 6].map((i) => iso(dadd(pd("2027-01-03"), i))), F9: () => null, dw: (k) => pd(k).getDay(), fill9() {} };
    const PG5 = { rcs: () => [], rkm: () => 0, r1: (x) => Math.round(x * 10) / 10, kv: (x) => x.nk ? 0 : x.done && x.dk ? x.dk : x.kx && x.kq === x.m ? x.kx : Math.round(x.m / 7), kmr: (p, x) => x.m / 7, wd1: (k) => "일월화수목금토"[pd(k).getDay()] };
    ${read("../ui/js/nm374.js")}
  `, g);
  const P = vm.runInContext("Plan", g), N = g.window.NM7, W = [3, 4, 5, 6, 7, 8, 9].map(K);
  for (const d in days) P.d[K(d)] = [].concat(days[d]).map((x, i) => ({ u: d + "." + i, k: "run", src: "p9", pid: "p", id: "easy", ...x }));
  return { N, P, W, PR: vm.runInContext("PR", g), see: () => plain(Object.fromEntries(W.filter((k) => P.d[k]).map((k) => [+k.slice(-1), P.d[k].filter((x) => x.k === "run").map((x) => N.kind(x) + N.val(x, k)).join("+")]))) };
}
const WEEK = { 4: { g: "t", m: 28 }, 6: { g: "e", m: 35 }, 8: { g: "l", lg: 1, m: 49 } };

test("하루를 1km 늘리면 그날만 1km, 한 주는 보이는 날의 합", () => {
  const { N, W, see } = plan(WEEK);
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t4", 6: "e5", 8: "l7" }, 16]);
  N.day(K(4), 5);
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t5", 6: "e5", 8: "l7" }, 17]);
  N.day(K(8), 6);
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t5", 6: "e5", 8: "l6" }, 16]);
});
test("종류를 바꾸거나 쉬어도 다른 날은 종류도 km도 그대로", () => {
  const { N, W, see } = plan(WEEK);
  N.turn(K(6), "l");
  assert.deepEqual(see(), { 4: "t4", 6: "l5", 8: "l7" });
  N.turn(K(8), "x");
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t4", 6: "l5" }, 9]);
  const b = plan({ ...WEEK, 8: { g: "l", lg: 1, m: 147 } }); // 21km 롱런을 인터벌로: 그날만 10km로 줄고 다른 날은 그대로
  b.N.turn(K(8), "f");
  assert.deepEqual(b.see(), { 4: "t4", 6: "e5", 8: "f10" });
  const c = plan({ ...WEEK, 8: { g: "l", lg: 1, m: 147 } }, { pc: 1 }); // PC는 하던 대로: 남는 11km를 다른 날이 나눈다
  c.N.turn(K(8), "f");
  assert.deepEqual([c.N.sum(c.W), c.see()[8]], [30, "f10"]);
});
test("하루에 둘: 휴대폰은 더 넣은 러닝도 그대로 두고, PC는 하나로", () => {
  const two = { ...WEEK, 8: [WEEK[8], { g: "f", m: 42, src: "own" }] }, a = plan(two), b = plan(two, { pc: 1 });
  a.N.day(K(4), 5); b.N.day(K(4), 5);
  assert.deepEqual([a.see(), a.N.sum(a.W)], [{ 4: "t5", 6: "e5", 8: "l7+f6" }, 23]);
  assert.deepEqual(b.see(), { 4: "t5", 6: "e5", 8: "l7" });
});
test("한 주 km: 고른 날 수대로 나누고 합은 적은 km. 더 못 줄이는 값은 뛴 것에 남은 날마다 1km", () => {
  const { N, P, W } = plan(WEEK);
  for (const v of [10, 30, 61]) { N.week_(K(4), v); assert.deepEqual([N.sum(W), Object.keys(P.d).length], [v, 3]); }
  assert.equal(N.least(W), 3);
  P.d[K(4)][0].done = 1; P.d[K(4)][0].dk = 5.2;
  assert.equal(N.least(W), 8); // 5.2를 올려 6, 남은 이틀 2
});
test("기록만 바꿀 때: 계획이 다시 짜며 달라진 날을 적어 둔 km로 되돌린다", () => {
  const { N, P, W, see } = plan(WEEK);
  P.d[K(4)][0].m = 35; P.d[K(6)][0].m = 42; // 새 페이스로 다시 짜여 5, 6km가 됐다
  N.keep({ [K(4)]: 4, [K(6)]: 5, [K(8)]: 7 });
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t4", 6: "e5", 8: "l7" }, 16]);
});
test("쉬는 중인 날: 종류를 눌러도 쌓이지 않고, 재개하면 하루에 하나", () => {
  for (const pc of [0, 1]) {
    const { N, W, PR: p, see } = plan(WEEK, { pc });
    N.day(K(4), 5);
    p.off = [K(6), K(9)]; N.sweep();
    assert.deepEqual([see(), N.sum(W)], [{ 4: "t5", 6: "", 8: "" }, 5]);
    for (const g of ["f", "h", "l"]) assert.equal(N.turn(K(8), g), false);
    assert.equal(N.put(K(8), "e", 5), false);
    assert.deepEqual([see(), p.rst[K(8)].length, N.sum(W)], [{ 4: "t5", 6: "", 8: "" }, 1, 5]);
    delete p.off; N.sweep();
    assert.deepEqual([see(), N.sum(W)], [{ 4: "t5", 6: "e5", 8: "l7" }, 17]);
  }
});
test("쉬는 날에 러닝이 또 생겨 있어도 빼 둔 것과 겹치지 않는다", () => {
  const { N, P, W, PR: p, see } = plan(WEEK);
  N.day(K(4), 5);
  p.off = [K(6), K(9)]; N.sweep();
  P.d[K(8)] = [{ u: "z", k: "run", src: "p9", pid: "p", id: "int", g: "f", m: 56, kx: 8, kq: 56 }]; N.sweep();
  delete p.off; N.sweep();
  assert.deepEqual([see(), N.sum(W)], [{ 4: "t5", 6: "e5", 8: "f8" }, 18]);
});
test("쉬는 날은 한 주에 뛰는 날 수에 들지 않는다", () => {
  const { N, PR } = plan(WEEK), a = N.runs(K(4)).max;
  PR.off = [K(8), K(9)]; N.hold(K(4)); N.sweep();
  assert.equal(N.runs(K(4)).max, a - 1);
});
test("날마다의 km를 적어 두었다가 되돌린다: 지난 날과 쉬는 날은 빼고", () => {
  const { N, P, W, see } = plan({ 3: { g: "e", m: 21 }, ...WEEK }), B = plain(N.kms(W));
  assert.deepEqual(B, { [K(4)]: 4, [K(6)]: 5, [K(8)]: 7 });
  P.d[K(8)][0].m = 56;
  N.keep(B);
  assert.deepEqual(see(), { 3: "e3", 4: "t4", 6: "e5", 8: "l7" });
});
test("입문의 뛰는 날: 옮긴 날도 보이는 그대로, 쉬는 날과 대회 날과 지난 날은 계획대로", () => {
  const R = (o = {}) => [{ k: "run", src: "p9", ...o }], W = [3, 4, 5, 6, 7, 8, 9].map(K), d = {};
  const days = (cfg, off = [], rc = []) => [...run({ get: () => ({ days: cfg }), T9: { ks7: () => W, dw: (k) => +k.slice(-1) - 3 }, NM7: { resting: (k) => off.includes(k), race: (k) => rc.includes(k) }, TODAY, Plan: { d } }, `${part(read("../ui/js/wk5.js"), "const nvD = (pr, i) => {", "}, nvS = ")}};return nvD`)({}, 0)].sort();
  d[K(4)] = R(); d[K(8)] = R(); d[K(9)] = R({ hd: 1 }); // 수요일을 토요일로 옮겼다
  assert.deepEqual(days([1, 3, 5]), [1, 5, 6]);
  assert.deepEqual(days([1, 3, 5], [K(6)]), [1, 3, 5, 6]);
  assert.deepEqual(days([0, 1, 2, 3, 5], [], [K(5)]), [0, 1, 2, 5, 6]);
  d[K(6)] = [{ k: "run", src: "own" }]; // 직접 담은 러닝이 있는 날은 건드리지 않는다
  assert.deepEqual(days([1, 3, 5]), [1, 3, 5, 6]);
});

const train = read("../ui/js/train.js");
test("직접 정한 페이스: 줄과 창에 적는 페이스가 그 값(위아래 10초)", () => {
  const ms = (v) => `${v / 60 | 0}'${String(v % 60).padStart(2, "0")}"`, R9 = { sg: () => 0, main: () => ({ n: "f" }), bnd: (x) => [x.i.pc - 10, x.i.pc + 10] };
  const pbx = run({ R9, b5: () => [494, 524], N5: { pr: (a, b) => `${ms(a)}~${ms(b)}` }, T9: { pb: () => "내 기록" } }, `const ${part(train, "pbx = (x, d, mi) => {", ", p5 = ")};return pbx`);
  assert.equal(pbx({ g: "f", i: { v: "f5", pc: 280 } }), `4'30"~4'50"`);
  assert.equal(pbx({ g: "f", i: { v: "f5" } }), "내 기록");
  assert.equal(pbx({ g: "f", i: 97 }), "내 기록");
  assert.equal(pbx({ g: "e", i: { v: "e0" } }), `8'14"~8'44"`);
});

const pg5 = read("../ui/js/pg5.js");
test("회복런은 적힌 회복런 페이스로 세고, 짜임이 다른 훈련은 따로 센다", () => {
  const kmr = run({ P9: { segs: (g, m, v, o) => ({ v: o.i && o.i.v }) }, vdL: () => 1, b5v: () => [494, 524], mid: () => 455, segk: (p, s) => (s.v === "f5" ? 6 : 8) }, `const ${part(pg5, "kmc = {}, kmr = (p, x, o) => {", ", fast = ")};return kmr`), p = { dist: 10, goal: 3600 };
  assert.equal(Math.round(kmr(p, { g: "e", m: 45, i: { v: "e0" } })), 5); // 45분 ÷ 8'29"
  assert.deepEqual([kmr(p, { g: "f", m: 45, i: { v: "f5" } }), kmr(p, { g: "f", m: 45, i: { v: "f6" } })], [6, 8]);
});
test("위치 없이 시간만 잰 러닝: 보이는 날에서만 표시가 붙고 km는 0. 손으로 누른 완료는 예전처럼 어림", () => {
  const real = part(read("../ui-src/real-b.js"), "window.RX8 =", "/** 그 기록이 기록 화면의"), kv = (x) => (x.nk ? 0 : x.dk || 5);
  const seen = (L, log) => { const window = {}; run({ window, RC: log.map((r) => [0, 0, 0, 0, 0, { dt: "k", r }]), B: { log: { kind: (r) => r.kind } }, N5: { pf: String }, PG5: { kv }, FREE_: "자유 러닝" }, real); return plain(window.RX8("k", L)); };
  const x = { u: "a", k: "run", done: 1, did: 38, m: 38 }, r = { id: "r1", kind: "run", sec: 2280, blockId: "a" };
  assert.equal(seen([{ ...x, dk: 0 }], [{ ...r, km: 0 }])[0].nk, 1);
  assert.equal(seen([x], [{ ...r, km: 0 }])[0].nk, 1, "앱은 계획에 거리를 안 적고 기록만 있다");
  assert.equal(seen([{ ...x, dk: 0 }], [])[0].nk, 1);
  assert.equal(seen([x], [])[0].nk, undefined, "손으로 완료");
  assert.deepEqual([seen([x], [{ ...r, km: 5.02 }])].map(([y]) => [y.nk, y.dk])[0], [null, 5.02].map((v) => v ?? undefined));
  assert.ok(pg5.includes("if (x.nk) return 0;"));
});

test("한 번만 뛰는 훈련의 설명에는 사이에 쉬는 조깅을 적지 않는다", () => {
  const src = part(read("../ui/js/st222.js"), "  const rs6 = (s, g) => {", "  function cF(q)"), one = [["e", "천천히", 5], ["f", "1.2km 빠르게", 6], ["e", "천천히", 5]], two = [["e", "천천히", 5], ["f", "400m 빠르게", 2], ["x", "조깅", 1.5], ["f", "400m 빠르게", 2], ["e", "천천히", 5]];
  const how = (L, d) => run({ document: { querySelector: () => null }, segs: () => L.map(([c, n, m]) => ({ c, n, m })), L0: () => ({}), P9: {}, T9: {} }, `${src};return how`)({ id: "x", m: 20, lk: "x" }, d);
  assert.equal(how(one, "1.2km 빠르게, 3분 조깅"), "1.2km 빠르게");
  assert.equal(how(two, "400m 빠르게, 90초 조깅"), "2회, 400m 빠르게, 90초 조깅");
});

test("보급 롱런: 25분마다 1분 보급, 끝은 달리기, 합은 고른 시간", () => {
  const src = part(read("../ui/js/more.js"), '"물과 젤 연습 롱런": ', "\n  } }]"), mk = run({ ev: (k, ...L) => Array.from({ length: k }, () => L).flat() }, `return {${src}}}]}`)["물과 젤 연습 롱런"][2].mk, see = (m) => mk(m).map((q) => q[1]);
  assert.deepEqual(see(60), [25, 1, 25, 1, 8]);
  assert.deepEqual(see(90), [25, 1, 25, 1, 25, 1, 12]);
  for (let m = 20; m <= 165; m++) { const L = mk(m); assert.equal(L.reduce((t, q) => t + q[1], 0), m); assert.equal(L.at(-1)[0], "l"); assert.ok(m < 31 || L.at(-1)[1] >= 5); assert.ok(L.filter((q) => q[0] === "l").slice(0, -1).every((q) => q[1] === 25)); }
});
