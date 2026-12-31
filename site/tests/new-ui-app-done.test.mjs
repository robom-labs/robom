// 새 화면(/m/)을 앱으로 열었을 때: 끝난 달리기는 달린 날에 한 번만, 앱에 보내는 구간은 앱이 받는 수 안으로, 못 저장한 것을 저장했다고 하지 않는다.
//   node --experimental-strip-types --test tests/new-ui-app-done.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), src = read("../ui-src/real-b-more.js");
const part = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b).replace(/^export /gm, ""); };
const world = (d = {}) => {
  const w = { d, log: [], said: [], S: {}, n: 0 };
  const find = (u) => { for (const [k, L] of Object.entries(w.d)) { const i = L.findIndex((x) => x.u === u); if (i >= 0) return [k, i, L[i]]; } return null; };
  const env = {
    S: w.S, TODAY: "2026-12-28", T0: "2026-12-28", FREE_: "자유 러닝", SENT: [], LEFT: [],
    dadd: (t, n) => new Date(Date.parse(t) + n * 864e5), iso: (t) => t.toISOString().slice(0, 10),
    B: { log: { read: () => w.log, patch: (id, v) => Object.assign(w.log.find((r) => r.id === id), v) } },
    X: { saveRun: (r) => { const q = { id: `r${w.log.length}`, ...r }; w.log.push(q); return q; }, addRun: (r) => { w.log.push(r); return r; }, feel: (id, v) => Object.assign(w.log.find((r) => r.id === id), { feel: v }) },
    Plan: { get d() { return w.d; }, find, mk: (k, id, m) => ({ u: `n${++w.n}`, k, id, n: id, m }), save: () => true },
    tfind: (k, id, day) => (w.d[day] || []).find((x) => !x.done && x.k === k && x.id === id), dsrt() {},
    dlog: (k, id, m, u) => { const f = u && find(u), x = f && !f[2].done ? f[2] : { u: `n${++w.n}`, k, id, n: id, m }; if (!f) (w.d["2026-12-28"] ||= []).push(x); x.done = 1; x.did = m; return x; },
    toast: (t) => w.said.push(t), re() {}, save() {}, SET: () => ({ mv: [1, 2] }), SRD: () => 3,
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
test("다른 달리기는 따로 적고, 1분이 안 되는 것은 적지 않는다", () => {
  const w = world();
  w.done(msg({}, { u: "" }));
  w.done(msg({ id: "a2" }, { u: "", sec: 2400, km: 7 }));
  w.done(msg({ id: "a3" }, { u: "", sec: 42, km: 0.1 }));
  assert.equal(w.log.length, 2);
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
  const v = (t) => new Function("tv", "S", "C90", `${part("const TONE =", "const wcq =")}\nreturn voice();`)(() => t, { coach: "f4", ct: "cg" }, { te: () => ["숨", "자세"] });
  assert.deepEqual([0, 1, 2, 3].map((t) => v(t).talk), [0, 1, 1, 2]);
  assert.deepEqual([v(3).tone, v(3).topics], ["친구", ["호흡", "자세"]]);
});
test("거리를 못 재는 실내에서는 시간으로 끝난다", () => {
  assert.match(read("../ui/js/n90.js"), /tkm = \(\) => \{\s*if \(Run\.nl \|\| Run\.ind\) return 0;/);
  assert.match(src, /const goal = \(\) => \(!blind\(\) && /);
});
test("앱에서 파일을 못 넘기면 저장했다고 하지 않는다", () => {
  assert.match(read("../ui-src/real-a.js"), /if \(!REAL\.canSave\) throw/);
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
