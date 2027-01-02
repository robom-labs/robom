// 새 화면(/m/)을 앱으로 열었을 때: 끝난 달리기는 달린 날에 한 번만, 앱에 보내는 구간은 앱이 받는 수 안으로, 못 저장한 것을 저장했다고 하지 않는다.
//   node --experimental-strip-types --test tests/new-ui-app-done.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lacks } from "../ui-src/b-run.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), src = read("../ui-src/real-b-more.js");
const part = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b).replace(/^export /gm, ""); };
const world = (d = {}) => {
  const w = { d, log: [], said: [], S: {}, n: 0 };
  const find = (u) => { for (const [k, L] of Object.entries(w.d)) { const i = L.findIndex((x) => x.u === u); if (i >= 0) return [k, i, L[i]]; } return null; };
  const env = {
    S: w.S, TODAY: "2026-12-28", T0: "2026-12-28", FREE_: "자유 러닝", SENT: [], LEFT: [],
    dadd: (t, n) => new Date(Date.parse(t) + n * 864e5), iso: (t) => t.toISOString().slice(0, 10),
    B: { log: { read: () => w.log, patch: (id, v) => Object.assign(w.log.find((r) => r.id === id), v) } },
    X: { lacks, saveRun: (r, id) => { const q = { id: id || `r${w.log.length}`, ...r }; w.log.push(q); return q; }, addRun: (r) => { w.log.push(r); return r; }, feel: (id, v) => Object.assign(w.log.find((r) => r.id === id), { feel: v }) },
    Plan: { get d() { return w.d; }, find, mk: (k, id, m) => ({ u: `n${++w.n}`, k, id, n: id, m }), save: () => true },
    tfind: (k, id, day) => (w.d[day] || []).find((x) => !x.done && x.k === k && x.id === id), dsrt() {},
    dlog: (k, id, m, u) => { const f = u && find(u), x = f && !f[2].done ? f[2] : { u: `n${++w.n}`, k, id, n: id, m }; if (!(w.d["2026-12-28"] ||= []).includes(x) && (!f || f[2].done)) w.d["2026-12-28"].push(x); x.done = 1; x.did = m; return x; },
    toast: (t) => w.said.push(t), re() {}, save() {}, SET: () => ({ mv: [1, 2] }), SRD: () => 3, onward() {},
  };
  const code = `${part("const FULL =", "/** 앱이 준 것")}\n${part("const wrote =", "/** 휴대폰 화면에서 끝낸 근력도")}\nreturn { done };`;
  return Object.assign(w, new Function(...Object.keys(env), code)(...Object.values(env)));
};
const msg = (o = {}, x = {}) => ({ t: "done", id: "a1", date: "2026-12-28", items: [{ u: "", k: "warm", sec: 300 }, { u: "p1", k: "run", sec: 1800, km: 5, done: true, ...x }], ...o });
const plan = (day) => ({ [day]: [{ u: "p1", k: "run", id: "이지런", n: "이지런", m: 30 }] });

test("같은 결과가 다시 오면 새로 적지 않고 느낌만 고친다", () => {
  const w = world(plan("2026-12-28"));
  w.done(msg());
  w.done(msg());
  w.done(msg({}, { feel: 2 }));
  assert.equal(w.d["2026-12-28"].length, 1);
  assert.deepEqual([w.d["2026-12-28"][0].done, w.d["2026-12-28"][0].fl, w.log.length, w.log[0].feel], [1, 2, 1, 2]);
  assert.deepEqual(w.said, ["저장했어요"], "알림도 한 번만");
});
test("어제 달린 것은 어제에. 없는 날, 앞날, 너무 오래된 날은 오늘에", () => {
  const w = world(plan("2026-12-27"));
  w.done(msg({ date: "2026-12-27" }));
  assert.deepEqual([w.d["2026-12-27"].length, w.d["2026-12-27"][0].done, w.log[0].date, w.d["2026-12-28"]], [1, 1, "2026-12-27", undefined]);
  for (const [i, date] of [undefined, "2027-01-03", "2020-01-01", "x"].entries()) w.done(msg({ id: `b${i}`, date }, { u: "", km: 6 + i }));
  assert.deepEqual(w.log.slice(1).map((r) => r.date), Array(4).fill("2026-12-28"));
});
test("다른 달리기는 따로 적고, 5초가 안 되는 것은 적지 않는다", () => {
  const w = world();
  w.done(msg({}, { u: "" }));
  w.done(msg({ id: "a2" }, { u: "", sec: 2400, km: 7 }));
  w.done(msg({ id: "a3" }, { u: "", sec: 3, km: 0.01 }));
  assert.equal(w.log.length, 2);
  const n = w.d["2026-12-28"].length;
  w.done(msg({ id: "a4" }, { u: "", sec: 42, km: 0.1 }));
  assert.deepEqual([w.log.length, w.d["2026-12-28"].length], [3, n], "짧은 것은 기록에만, 계획에는 안 들어간다");
});
test("앱이 받는 구간 수를 넘으면 남은 시간을 한 구간으로 묶어 전체 시간은 그대로", () => {
  const f = (app) => new Function("BX", "sum", `${part("const fitSegs =", "/** 고른 코치를")}\nreturn fitSegs;`)({ app }, (L, g) => L.reduce((s, x) => s + g(x), 0));
  const L = Array.from({ length: 69 }, (_, i) => ({ c: i % 2 ? "k" : "e", sec: 300, m: 5, label: "가" }));
  const out = f({})(L);
  assert.equal(out.length, 60);
  assert.equal(out.reduce((s, x) => s + x.sec, 0), 69 * 300);
  assert.equal(f({ segs: 400 })(L).length, 69);
  assert.equal(f({})(L.slice(0, 60)).length, 60);
});
test("앱에 보내는 말하는 간격은 앱이 아는 값만", () => {
  const v = (t, build = 116, ct = "cg") => new Function("tv", "S", "C90", "BX", "W", `${part("const TONE =", "const wcq =")}\nreturn voice();`)(() => t, { coach: "f4", ct, cg: "f", races: ["가", "나"] }, { te: () => ["숨", "자세"] }, { own: () => build >= 117 }, [{ t: -3, w: 2, mm: 0, sn: null, pm: undefined, H: 7 }]);
  assert.deepEqual([0, 1, 2, 3].map((t) => v(t).talk), [0, 1, 1, 2]);
  assert.deepEqual([0, 1, 2, 3].map((t) => v(t, 117).talk), [0, 1, 2, 3], "117부터는 화면 그대로");
  assert.deepEqual(v(3).c9, { coach: "cg", sex: "f", topics: ["숨", "자세"], races: 2, w: { t: -3, w: 2, mm: 0 } }, "고른 코치 그대로");
  assert.equal(v(3, 117, "kb").c9.coach, "dj");
  assert.deepEqual([v(3).tone, v(3).topics], ["친구", ["호흡", "자세"]]);
});
test("거리를 못 재는 실내에서는 시간으로 끝난다", () => {
  assert.match(read("../ui/js/n90.js"), /tkm = \(\) => \{\s*if \(Run\.nl \|\| Run\.ind\) return 0;/);
  assert.match(src, /const goal = \(\) => \(!blind\(\) && /);
});
test("앱에서 파일을 못 넘기면 저장했다고 하지 않는다", () => {
  assert.match(read("../ui-src/real-a.js"), /if \(!REAL\.canSave\) throw/);
  assert.match(read("../ui-src/real-a.js"), /REAL\.post\(\{ t: "save", name,/, "t 가 맨 앞");
  assert.match(read("../ui/js/fin207.js"), /if \(REAL\.save\) await REAL\.save\(b, n\);/);
});

test("색 띠는 앱의 시계 자리만큼 같이 늘어난다(고정 높이로 적으면 앱에서 흰 줄이 생긴다)", () => {
  for (const [f, want] of [["../ui/css/th236.css", 3], ["../ui/css/p300.css", 2]]) {
    const css = read(f), hit = [...css.matchAll(/([^{}]*\[data-th=band\][^{}]*)\{([^{}]*)\}/g)].filter(([, sel, b]) => /mo5bk[^,]*::before|\.nv7[^,]*::before|\.lv\.f12\s*$/.test(sel) && /(?:^|;)height:|background(?:-size)?:[^;]*100% /.test(b));
    assert.equal(hit.length, want, `${f} 띠 자리 수`);
    for (const [, , b] of hit) assert.match(b, /calc\(\d+px \+ var\(--tbh\)\)/, b.slice(0, 160));
  }
});

test("위쪽 탭을 여러 번 오가도 뒤로 가기는 처음 탭 하나만 쌓인다", () => {
  const src = read("../ui/js/nav.js").split("{\n  const o = A.lgo;")[0], TS = { t: "prog" }, FT = { t: "race" }, MT = { t: "jm" }, NAV = { L: [] };
  const stack = [{ n: "train" }], now = () => ({ tab: "train", stack: stack.map((x) => ({ ...x })), s: [TS.t, FT.t, MT.t] });
  NAV.put = () => NAV.L.push(now());
  const A = { tt: (v) => { TS.t = v; }, ft: (v) => { FT.t = v; }, mt: (v) => { MT.t = v; } };
  new Function("A", "TS", "FT", "MT", "NAV", "stack", "tab", "cur", src)(A, TS, FT, MT, NAV, stack, "train", () => stack.at(-1));
  for (const v of ["run", "str", "run", "str"]) A.tt(v);
  assert.equal(NAV.L.length, 1);
  assert.equal(NAV.L[0].s[0], "prog");
  A.tt("prog");
  assert.equal(NAV.L.length, 0, "처음 탭으로 돌아오면 비운다");
  stack.push({ n: "rn9" });
  A.tt("run");
  assert.equal(NAV.L.length, 1, "안쪽 화면에서는 돌아갈 자리를 남긴다");
});

/** 앱 117: 화면이 줄을 이끌고 달리기 차례만 앱에 넘긴다. */
const relay = (build = 117, qu = {}, left = [], tablet = false) => {
  const w = { post: [], step: [], n: "today", S: {}, QU: { on: 0, log: [], c: 0, ...qu } }, x = { u: "p1", k: "run", id: "이지런", n: "이지런", done: 1, did: 30 };
  const env = {
    BX: { own: () => build >= 117, app: { build, tablet }, post: (m) => w.post.push(m) }, S: w.S, QU: w.QU, WC: { c: 1, cm: 10 }, PL: {}, Run: {}, Snd: { stop: () => { w.quiet = 1; } }, COURSES: [], TODAY: "2026-12-28",
    Plan: { find: (u) => (u === "p1" ? ["2026-12-28", 0, x] : null) }, runq: (o) => ({ u: o.u || "", k: "run", id: o.n, n: o.n, m: 30, segs: [] }), voice: () => ({}), keep() {}, wcback() {}, save() {}, paint: () => { w.painted = 1; }, $: () => 0,
    cur: () => ({ n: w.n }), closeSheet() {}, toff() {}, qstep: (o) => w.step.push(o),
  };
  return Object.assign(w, { x }, new Function(...Object.keys(env), `let SENT = [];\n${part("function hand(o)", "const FULL =")}\nreturn { hand, onward };`)(...Object.values(env)));
};
const end = (o = {}) => ({ startAt: Date.now() - 18e5, items: [{ u: "p1", k: "run", sec: 1800, km: 5, ...o }] });

test("앱 117에는 달리기 하나만 보내고 줄은 비워 둔다(저장하지 않고 나와도 남는 것이 없다)", () => {
  assert.equal(relay(116).hand({ n: "이지런", u: "p1" }), false, "옛 앱은 지금 그대로");
  const w = relay(117, { on: 1, c: 1, log: [{ k: "str", u: "s1" }] });
  assert.equal(w.hand({ n: "이지런", u: "p1" }), true);
  assert.deepEqual([w.post.length, w.post[0].t, w.post[0].items.map((i) => i.k)], [1, "start", ["run"]]);
  assert.deepEqual([w.QU.on, w.QU.log.length, w.quiet], [0, 0, 1]);
  assert.deepEqual([w.S.apn.on, w.S.apn.c, w.S.apn.cm, w.S.apn.log.length], [1, 1, 10, 1]);
});
test("앱이 끝났다고 하면 다음 차례를 한 번만 잇는다", () => {
  const w = relay(117, { on: 1, c: 1, log: [{ k: "str", u: "s1" }] });
  w.hand({ n: "이지런", u: "p1" });
  w.onward(end(), 0, w.x, "2026-12-28", true);
  w.onward(end(), 0, w.x, "2026-12-28", true);
  assert.equal(w.step.length, 1);
  assert.deepEqual([w.QU.on, w.QU.c, w.QU.cm, w.QU.log.length, w.step[0].u, w.step[0].km, w.step[0].app], [1, 1, 10, 1, "p1", 5, 1]);
});
test("오래된 결과, 다른 날, 다른 달리기, 동작을 하는 중에는 적기만 하고 화면을 바꾸지 않는다", () => {
  const f = (m, day = "2026-12-28", n = "today") => { const w = relay(); w.hand({ n: "이지런", u: "p1" }); w.n = n; w.onward(m, 0, w.x, day, true); return w.step.length; };
  assert.equal(f(end()), 1);
  assert.equal(f({ ...end(), startAt: Date.now() - 3 * 36e5 }), 0);
  assert.equal(f(end(), "2026-12-27"), 0);
  assert.equal(f(end({ u: "p2" })), 0);
  assert.equal(f(end(), "2026-12-28", "player"), 0);
});

test("태블릿 앱에는 start 를 보내지 않는다(달리기 화면이 없어 눌러도 아무 일이 없다)", () => {
  const go = (app, own = true) => { let ran = 0, sent = 0; new Function("BX", "X", "Run", "lft", "native", "sheet", "A", "closeSheet", "f", `${part("export function go(f, o, Q)", "// ── 앱의 달리기 ──")}\n${part("const inRun =", "/** 앱의 달리기가 끝났다")}\ngo(f, { n: "이지런" });`)({ app, own: () => own }, { gpsOn: false, terms: { has: () => true } }, {}, () => [], () => sent++, () => {}, {}, () => {}, () => ran++); return [ran, sent]; };
  assert.deepEqual(go({ build: 116, tablet: true }, false), [1, 0]);
  assert.deepEqual(go({ build: 117, tablet: true }), [1, 0]);
  assert.deepEqual(go({ build: 116 }, false), [0, 1], "휴대폰 옛 앱은 그대로 앱이 달린다");
  const w = relay(117, {}, [], true);
  assert.equal(w.hand({ n: "이지런", u: "p1" }), false);
  assert.equal(w.post.length, 0);
  assert.match(read("../ui/js/w90.js"), /window\.ReactNativeWebView \? "" : `<button class="n8-p"/, "앱 안에서는 「폰에서 열기」를 숨긴다");
});
test("쉬는 조깅을 거리로 적은 훈련만 구간 이름에 거리를 붙인다", () => {
  const LS = [["", "", [["200m 반복", "200m 인터벌", "200m 빠르게, 200m 조깅"], ["400m 반복", "", "400m 빠르게, 90초 조깅"], ["1km 반복", "", "1km 빠르게, 2분 조깅"], ["야소 800", "", "800m와 같은 시간 조깅"], ["이지런", "", "대화하며 편하게"]]]];
  const f = new Function("window", `${part("const jogFar =", "const runq =")}\nreturn jogFar;`)({ GO222: { LS } });
  assert.deepEqual(["200m 반복", "400m 반복", "1km 반복", "야소 800", "이지런", "없는 훈련"].map(f), ["200m", "", "", "", "", ""]);
});
test("앱이 잰 거리를 계획에도 적는다. 1km 아래는 소수 한 자리로 보인다", () => {
  const w = world(plan("2026-12-28"));
  w.done(msg({}, { sec: 240, km: 0.42 }));
  assert.equal(w.d["2026-12-28"][0].dk, 0.42);
  const w2 = world(plan("2026-12-28"));
  w2.done(msg({}, { km: 0 }));
  assert.equal("dk" in w2.d["2026-12-28"][0], false, "못 쟀으면 0km 라고 적지 않는다");
  assert.match(read("../ui-pc/js/pc241_api.js"), /km:run\?x\.rk&&!nv\(\)\?\+x\.dk\.toFixed\(1\):RN\(\)\.r1\(RN\(\)\.kv\(x\)\):0/, "PC 묶음도 같은 셈. 실제로 뛴 기록은 그 거리 그대로(564)");
  const r1 = new Function(`${/const r1 = .*;/.exec(read("../ui/js/pg5.js"))[0]}\nreturn r1;`)();
  assert.deepEqual([0, 0.04, 0.42, 0.84, 0.95, 0.99, 1.4, 5.04].map(r1), [0, 0, 0.4, 0.8, 1, 1, 1, 5]);
});
test("태블릿 앱은 틀을 시계 자리만큼 내린다. 브라우저에서는 0이라 그대로", () => {
  const css = read("../ui-src/real.css");
  assert.match(css, /#app#app\.wide\{top:env\(safe-area-inset-top\);height:calc\(100% - env\(safe-area-inset-top\)\)/);
  assert.match(css, /#wm>\.p98\{top:calc\(0px - env\(safe-area-inset-top\)\)/, "배경 그림도 맨 위까지");
  assert.match(read("../ui/js/wide.js"), /PCK = \(\) => window\.KIND === "pc" \|\| ON && /, "좁게 나눈 태블릿은 휴대폰처럼 시작한다");
  assert.equal(/[^.\w]innerHeight/.test(read("../ui/js/w90.js")), false, "높이는 WIDE.iH() 로 잰다");
});
test("시작 화면이 열리고 닫힐 때 앱 117에만, 바뀔 때만 알린다", () => {
  const b = read("../ui-src/real-b.js"), code = b.slice(b.indexOf("const hubbed ="), b.indexOf("if (REAL.msgs) {"));
  const run = (own) => { const sent = []; let open = false; const f = new Function("$", "BX", `${code}\nreturn hubbed;`)(() => open, { own: () => own, post: (m) => sent.push(m) }); f(); f(); open = true; f(); f(); open = false; f(); return sent; };
  assert.deepEqual(run(true), [false, true, false].map((on) => ({ t: "hub", on })));
  assert.deepEqual(run(false), []);
});
// 566: 기록함으로 먼저 온 기록은 계획을 읽을 때 그날의 안 뛴 훈련을 끝낸 것으로 바꾼다. 그 뒤에 「끝남」이 온다
test("계획한 훈련을 앱으로 뛰면 계획에도 기록에도 한 번만 들어간다", () => {
  const w = world(plan("2026-12-28")), p1 = w.d["2026-12-28"][0];
  w.log.push({ id: "app:t-a1", date: "2026-12-28", km: 5.004, sec: 1801 });
  Object.assign(p1, { done: 1, did: 30 });
  w.done(msg());
  assert.deepEqual([w.d["2026-12-28"].length, p1.done, p1.dk, w.log.length, w.log[0].blockId], [1, 1, 5, 1, "p1"]);
});
test("자유 러닝이 먼저 오면 안 뛴 훈련은 안 뛴 것으로 돌아간다", () => {
  const w = world(plan("2026-12-28")), p1 = w.d["2026-12-28"][0], r = { id: "app:t-a1", date: "2026-12-28", km: 3, sec: 1200 };
  let u;
  Object.defineProperty(r, "blockId", { enumerable: true, get: () => u, set: (v) => { u = v; if (v !== "p1") delete p1.done; } }); // 기록에 번호가 붙으면 계획을 다시 읽는다
  w.log.push(r);
  p1.done = 1;
  w.done(msg({}, { u: "", sec: 1200, km: 3 }));
  assert.equal(p1.done, undefined);
  assert.deepEqual(w.d["2026-12-28"].map((x) => [x.id, x.done || 0]), [["이지런", 0], ["자유 러닝", 1]]);
  assert.equal(w.log.length, 1);
});
test("같은 훈련을 정말 두 번 뛰면 두 줄", () => {
  const w = world(plan("2026-12-28"));
  w.done(msg());
  w.log.push({ id: "app:t-a2", date: "2026-12-28", km: 5, sec: 1700 });
  w.done(msg({ id: "a2" }, { sec: 1700 }));
  assert.deepEqual([w.d["2026-12-28"].length, w.log.length], [2, 2]);
});
test("「끝남」이 먼저 오면 앱 기록함과 같은 번호로 적는다(뒤에 온 같은 기록이 걸러진다)", () => {
  const w = world();
  w.done(msg({ id: "run-17" }, { u: "" }));
  assert.equal(w.log[0].id, "app:t-run-17");
});
test("기록을 지우면 그 기록이 끝낸 훈련도 안 뛴 것으로. 자유 러닝 줄은 빠진다", () => {
  const b = read("../ui-src/real-b.js"), i = b.indexOf("RB.undone = "), code = b.slice(i, b.indexOf("\n};", i) + 3);
  const run = (d, log, id) => {
    const Plan = { d, save() {}, find: (u) => { for (const [k, L] of Object.entries(Plan.d)) { const n = L.findIndex((x) => x.u === u); if (n >= 0) return [k, n, L[n]]; } return null; } }, RB = {};
    new Function("RB", "B", "Plan", "FREE_", code)(RB, { log: { read: () => log, remove: (q) => log.splice(log.findIndex((r) => r.id === q), 1) } }, Plan, "자유 러닝");
    RB.undone(id);
    return [Plan.d.a.map((x) => [x.u, x.done || 0, x.dk ?? null]), log.length];
  };
  const two = () => ({ a: [{ u: "p1", id: "롱런", done: 1, did: 60, dk: 8 }, { u: "f1", id: "자유 러닝", done: 1, dk: 3 }] });
  assert.deepEqual(run(two(), [{ id: "r1", blockId: "p1" }], "r1"), [[["p1", 0, null], ["f1", 1, 3]], 0]);
  assert.deepEqual(run(two(), [{ id: "r1", blockId: "f1" }], "r1"), [[["p1", 1, 8]], 0]);
  assert.deepEqual(run(two(), [{ id: "r1", blockId: "p1" }, { id: "r2", blockId: "p1" }], "r1"), [[["p1", 1, 8], ["f1", 1, 3]], 1], "같은 훈련의 기록이 또 있으면 계획은 그대로");
  assert.deepEqual(run(two(), [{ id: "r1" }], "r1"), [[["p1", 1, 8], ["f1", 1, 3]], 0]);
});
test("앱에서 짧은 기록에 「저장」을 누르면 기록에 남고, 계획의 훈련은 그대로", () => {
  const w = world(plan("2026-12-28"));
  w.done(msg({}, { sec: 29, km: 0.08 }));
  w.done(msg({}, { sec: 29, km: 0.08 }));
  assert.deepEqual([w.log.length, w.log[0].sec, w.log[0].km, w.log[0].blockId], [1, 29, 0.08, undefined]);
  assert.equal(w.d["2026-12-28"][0].done, undefined);
});
