// 새 화면(/m/): 저장 자리가 꽉 찼을 때 「여기까지 저장」과 앱에서 받은 기록이 사라지지 않고, 「저장했어요」라고 하지 않는다.
//   node --experimental-strip-types --test tests/new-ui-save-full.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lacks } from "../ui-src/b-run.ts";

const src = readFileSync(new URL("../ui-src/real-b-more.js", import.meta.url), "utf8");
const part = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b).replace(/^export /gm, ""); };
// 화면 파일의 전역 이름을 흉내 낸다. log 는 기기 기록, full 이면 저장이 안 된다.
const world = (S = {}) => {
  const w = { full: false, log: [], said: [], A: {}, S, d: {}, more: null, n: 0 };
  const add = (r) => (w.full ? null : (w.log.unshift(r), r));
  const env = {
    A: w.A, S, TODAY: "2026-12-28", KIND: "phone", FREE_: "자유 달리기", SENT: [], T: { trk: null, t0: 1 }, Run: { o: { n: "이지런", m: 30, u: "p1", g: "e" }, km: 5, e: 1800, lu: null }, BX: {},
    B: { log: { read: () => w.log, patch: (id, v) => (w.full ? null : Object.assign(w.log.find((r) => r.id === id), v)) } },
    X: { lacks, saveRun: add, addRun: add },
    Plan: { get d() { return w.d; }, find: (u) => { for (const [k, L] of Object.entries(w.d)) { const i = L.findIndex((x) => x.u === u); if (i >= 0) return [k, i, L[i]]; } return null; }, mk: (k, n, m) => ({ u: `n${++w.n}`, k, n, id: n, m }), save: () => !w.full },
    dlog: (k, id, m, u) => { const x = Object.values(w.d).flat().find((y) => y.u === u) || { u: `n${++w.n}`, k, id }; x.done = 1; x.did = m; return x; },
    toast: (t, _, mo) => { w.said.push(t); w.more = mo || null; },
    SET: () => ({ mv: [1, 2] }), SRD: () => 3, save() {}, re() {}, closeSheet() {}, awake() {}, sheet() {}, a: () => "", mmss: String, go() {}, _bg() {}, cur: () => ({ n: "x" }),
  };
  const code = `${part("const FULL =", "/** 휴대폰 화면에서 끝낸 근력도")}\n${part("const draft =", "\nfunction tick()")}\n${part("const ended =", "const stat =")}\n${part("const unfinished =", "\n// ── 기록 ──")}\nreturn { done, ended, unfinished };`;
  return Object.assign(w, new Function(...Object.keys(env), code)(...Object.values(env)));
};
const OK = "저장했어요", draft = () => ({ d: "2026-12-28", o: { n: "이지런", m: 30, u: "p1", g: "e" }, e: 1500, km: 4, sp: [], at: 1 });
const plan = () => ({ "2026-12-28": [{ u: "p1", k: "run", id: "이지런", n: "이지런", m: 30 }] });

test("「여기까지 저장」: 못 적으면 남겨 두고, 자리가 나면 한 번만 적힘", () => {
  const w = world({ rdr: draft() });
  w.d = plan();
  w.unfinished();
  w.full = true;
  w.A.bres(0);
  assert.ok(w.S.rdr, "끝내지 못한 달리기가 남아 있음");
  assert.ok(!w.said.includes(OK));
  w.full = false;
  w.more[1]();
  assert.deepEqual([w.log.length, w.log[0].blockId, w.log[0].sec, w.S.rdr, w.said.at(-1)], [1, "p1", 1500, undefined, OK]);
  assert.deepEqual(w.d["2026-12-28"].map((x) => [x.u, x.done, x.did]), [["p1", 1, 25]]);
});

test("달리기를 끝낼 때 못 적으면 끝내지 못한 달리기로 남고, 다시 저장해도 할 것이 둘이 안 됨", () => {
  const w = world();
  w.d = plan();
  w.full = true;
  w.ended(() => { w.d["2026-12-28"][0].done = 1; })();
  assert.deepEqual([w.S.rdr.e, w.S.rdr.o.u, w.said.includes(OK)], [1800, "p1", false]);
  w.full = false;
  w.unfinished();
  w.A.bres(0);
  assert.deepEqual([w.log.length, w.d["2026-12-28"].length, w.S.rdr], [1, 1, undefined]);
});

test("앱 기록: 못 적으면 실패라고 알리고 [다시 저장]으로 모두 적힘(두 번 안 적힘)", () => {
  const w = world();
  w.d = plan();
  w.full = true;
  w.done([{ k: "run", u: "p1", sec: 1800, km: 5 }, { k: "str", id: "leg", u: "s1", sec: 600 }].map((x) => x));
  assert.ok(!w.said.includes(OK));
  assert.equal(w.log.length, 0);
  w.full = false;
  w.more[1]();
  const n = w.log.length;
  assert.ok(n >= 1);
  assert.equal(w.said.at(-1), OK);
  w.done([{ k: "run", u: "p1", sec: 1800, km: 5 }]);
  assert.equal(w.log.length, n, "같은 달리기는 한 번만");
});
