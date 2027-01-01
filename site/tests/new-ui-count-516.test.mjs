/** 근력에서 숫자를 세는 소리(말씀 516): 화면에 보이는 숫자를 처음부터 끝까지 빠짐없이, 한 번씩만 읽는다. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const src = readFileSync(new URL("../ui/js/gc516.js", import.meta.url), "utf8");

/** 가짜 시계와 가짜 소리 장치. 읽은 것을 [시각, 이름, 길이]로 적는다. */
function make() {
  const W = { t: 0, said: [], stops: 0 };
  class Ctx {
    state = "running";
    destination = {};
    get currentTime() { return W.t; }
    resume() { return Promise.resolve(); }
    decodeAudioData(_b, ok) { ok({}); }
    createGain() { return { gain: { setTargetAtTime() {} }, connect: (x) => x }; }
    createBufferSource() {
      return { connect: (x) => x, stop() { W.stops++; }, start(_w, off, len) { W.said.push([W.t, W.name(off), len - 0.08]); } };
    }
  }
  const g = {
    window: null, document: { hidden: false, querySelector: () => null }, addEventListener() {}, setTimeout: () => 0, clearTimeout() {},
    fetch: () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }),
    Audio: class { pause() {} play() { return Promise.resolve(); } },
    Snd: { cur: null, play(k) { W.old = k; return {}; }, stop() {} },
  };
  g.window = g;
  g.AudioContext = Ctx;
  vm.createContext(g);
  vm.runInContext(src, g);
  W.name = (off) => Object.entries(g.GC.at).find(([, [a]]) => Math.abs(Math.max(0, a - 0.02) - off) < 1e-6)?.[0];
  W.g = g;
  return W;
}

/** 운동 하나를 끝까지: step = { wk, hd, s, v, prep, first } */
function run(W, steps, { dt = 0.06, x = 1, stall = 0 } = {}) {
  const m = {};
  const shown = [];
  steps.forEach((s, i) => {
    let e = 0, k = 0;
    while (e < s.s) {
      if (s.wk && !s.hd) shown.push(Math.min(s.v, Math.floor(e / (s.s / s.v)) + 1));
      const before = W.said.length;
      W.g.GC.tell(m, { i, wk: s.wk, hd: !!s.hd, e, s: s.s, v: s.v, x, run: true, wt: 0, first: !i, prep: !!s.prep });
      if (W.said.length > before && s.wk && !s.hd) assert.equal(W.said.at(-1)[1], `n${shown.at(-1)}`, "화면의 숫자와 같다");
      const d = dt + (stall && ++k % 9 === 0 ? stall : 0);
      W.t += d;
      e += d * x;
    }
  });
  return W.said.map((z) => z[1]);
}

test("숫자 소리는 1부터 40까지 다 있고 서로 안 겹친다", async () => {
  const at = make().g.GC.at;
  for (let n = 1; n <= 40; n++) assert.ok(at[`n${n}`]?.[1] > 0.15 && at[`n${n}`][1] < 1, `n${n}`);
  for (const k of ["ready", "rest", "next", "half", "done"]) assert.ok(at[k], k);
  const L = Object.values(at).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < L.length; i++) assert.ok(L[i][0] >= L[i - 1][0] + L[i - 1][1] + 0.1);
});

test("4회부터 40회까지, 빠른 동작과 느린 동작, 느리게 켠 때까지 전부 센다", async () => {
  for (const rep of [1.3, 1.8, 2.2, 3, 4, 5.6, 10.6]) for (let v = 4; v <= 40; v++) for (const x of [1, 0.5]) for (const stall of [0, 0.35]) {
    const W = make();
    await W.g.GC.load();
    const said = run(W, [{ wk: true, s: rep * v, v }], { x, stall });
    assert.deepEqual(said, Array.from({ length: v }, (_, i) => `n${i + 1}`), `${rep}초 ${v}회 ${x}배 ${stall}`);
    for (let i = 1; i < W.said.length; i++) assert.ok(W.said[i][0] - W.said[i - 1][0] > W.said[i - 1][2] - 0.02, "앞 숫자를 끊지 않는다");
    assert.ok(W.said.at(-1)[0] + W.said.at(-1)[2] < rep * v / x + 0.4, "마지막 숫자도 들린다");
  }
});

test("쉬는 시간은 셋, 둘, 하나. 짧은 준비에서는 말과 안 겹친다", async () => {
  for (const s of [3, 4, 6, 10, 18, 60]) {
    const W = make();
    await W.g.GC.load();
    const said = run(W, [{ wk: false, s, v: 10 }]);
    assert.equal(said[0], "ready");
    assert.deepEqual(said.slice(1), s < 4 ? ["n2", "n1"] : ["n3", "n2", "n1"], `${s}초`);
  }
});

test("버티기는 반과 마지막 다섯을 센다", async () => {
  for (const [s, want] of [[10, ["n3", "n2", "n1"]], [15, ["n5", "n4", "n3", "n2", "n1"]], [30, ["half", "n5", "n4", "n3", "n2", "n1"]], [120, ["half", "n5", "n4", "n3", "n2", "n1"]]]) {
    const W = make();
    await W.g.GC.load();
    assert.deepEqual(run(W, [{ wk: true, hd: true, s, v: s }]), want, `${s}초`);
  }
});

test("멈췄다 계속하면 셋, 둘, 하나 뒤에 하던 숫자부터", async () => {
  const W = make();
  await W.g.GC.load();
  const m = {}, z = { i: 0, wk: true, hd: false, s: 20, v: 10, x: 1, run: true, wt: 0 };
  for (let e = 0; e < 5; e += 0.06) { W.t += 0.06; W.g.GC.tell(m, { ...z, e }); }
  for (const wt of [3, 3, 2, 2, 1, 1]) { W.t += 0.5; W.g.GC.tell(m, { ...z, e: 5, run: false, wt }); }
  for (let e = 5; e < 20; e += 0.06) { W.t += 0.06; W.g.GC.tell(m, { ...z, e }); }
  assert.deepEqual(W.said.map((q) => q[1]), ["n1", "n2", "n3", "n2", "n1", "n3", "n4", "n5", "n6", "n7", "n8", "n9", "n10"]);
});

test("소리를 도중에 켜면 지난 숫자를 몰아 읽지 않는다", async () => {
  const W = make();
  await W.g.GC.load();
  const m = {};
  W.g.GC.tell(m, { i: 3, wk: true, hd: false, e: 22.8, s: 40, v: 10, x: 1, run: true, wt: 0 });
  W.g.GC.tell(m, { i: 3, wk: true, hd: false, e: 25.2, s: 40, v: 10, x: 1, run: true, wt: 0 });
  assert.equal(W.said.length, 0);
  W.g.GC.tell(m, { i: 3, wk: true, hd: false, e: 26.03, s: 40, v: 10, x: 1, run: true, wt: 0 });
  assert.deepEqual(W.said.map((q) => q[1]), ["n7"]);
});

test("휴대폰과 PC가 같은 규칙으로 세고, PC 화면도 올라가는 숫자를 보여 준다", () => {
  const rd = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(rd("ui/js/strength.js"), /GC\.tell\(/);
  assert.match(rd("ui-pc/js/pc241_gym.js"), /gyTell:\(m,z\)=>GC\.tell\(m,z\)/);
  for (const f of ["ui/js/strength.js", "ui-pc/js/pc241_gym.js"]) assert.doesNotMatch(rd(f), /Math\.min\(15, ?(cnt|n)\)/, f);
  assert.match(rd("ui-pc/js/pc257_gym.js"), /z\.moving&&!st\.hold\?z\.rep:z\.left/);
});
