// 구간에 적힌 거리와 계획에 적힌 온 거리대로 끝난다(571, 앱-가 · 넷-3 · 넷-7 · 넷-14). 휴대폰 웹의 달리는 화면과 앱으로 보내는 말
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), src = read("../ui/js/n90.js"), nm = read("../ui/js/nm374.js"), me = read("../ui/js/me.js"), rb = read("../ui-src/real-b-more.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const NM7 = new Function(`return { cool: ${/^\s+cool: (.*),$/m.exec(nm)[1]}, named: ${/^\s+named: (.*),$/m.exec(nm)[1]} };`)();
const code = cut(src, "const one1 = () =>", ", dfm = (v)");

/** 1초에 한 번 도는 달리는 화면의 셈 그대로(n90.js loop): 길 재기 → 구간 맞추기 → 끝 보기. 구간마다 달린 거리와 시간 */
const run = (sg, tk, pace, o = {}) => {
  const Run = { sg: sg.map((s) => ({ ...s })), e: 0, km: 0, sp: 1, o: {}, nl: 0, ind: 0, ...o }, X = { tk };
  Run.T = Run.sg.reduce((a, s) => a + s.m, 0) * 60;
  const KT = new Function("Run", `${cut(me, "const KT = {", "const nm7 =")} return KT;`)(Run);
  const P3 = () => { if (X.p3?.s !== Run.sg) X.p3 = { o: Run.o, L: Run.sg, s: Run.sg }; return X.p3.L; };
  const m = new Function("Run", "X", "NM7", "KT", "P3", `${code}; return { tkm, gkm, fit9, seg9, dst };`)(Run, X, NM7, KT, P3);
  for (let i = 0; i < 40000; i++) {
    Run.e += 1;
    let b = 0, s = Run.sg[0];
    for (const x of Run.sg) { s = x; if (b + x.m * 60 > Run.e) break; b += x.m * 60; }
    if (!Run.nl && !Run.ind && !o.blind) Run.km += 1 / (typeof pace === "function" ? pace(s) : pace);
    KT.go();
    m.seg9();
    const K = m.gkm();
    if (K && !m.tkm()) m.fit9(K);
    if (K ? Run.km >= K : Run.e >= Run.T) { let a = 0; return { km: Run.km, e: Run.e, seg: Run.sg.map((z) => { const q = a, w = Math.min(Run.e, a += z.m * 60); return [+(KT.k(w) - KT.k(q)).toFixed(2), Math.round(w - q)]; }), sg: Run.sg, PL: P3() }; }
  }
  return null;
};
// 계획이 짠 모양 그대로: 템포런 8km, 1km씩 레이스페이스, 200m씩
const TEMPO = [{ c: "e", m: 10, n: "천천히" }, { c: "t", m: 12, n: "12분" }, { c: "x", m: 2, n: "2분" }, { c: "t", m: 12, n: "12분" }, { c: "x", m: 2, n: "2분" }, { c: "e", m: 18, n: "천천히" }];
const RACEP = [{ c: "e", m: 5, n: "천천히" }, { c: "t", m: 6, n: "1km" }, { c: "x", m: 2, n: "2분" }, { c: "t", m: 6, n: "1km" }, { c: "e", m: 6, n: "천천히" }];

test("템포런 8km: 분으로 적힌 구간은 그 시간, 끝은 8km. 느려도 빨라도", () => {
  for (const p of [300, 390, 540]) {
    const r = run(TEMPO, 8, p);
    assert.ok(Math.abs(r.km - 8) < 0.005, `${p}: ${r.km}`);
    assert.deepEqual(r.seg.slice(0, 5).map((s) => s[1]), [600, 720, 120, 720, 120]);
  }
});
test("km로 적힌 구간은 그 거리에서: 1km 레이스페이스 두 번, 온 거리 4km", () => {
  for (const p of [330, 390, 540]) {
    const r = run(RACEP, 4, p);
    assert.ok(Math.abs(r.seg[1][0] - 1) <= 0.011 && Math.abs(r.seg[3][0] - 1) <= 0.011, `${p}: ${JSON.stringify(r.seg)}`);
    assert.ok(Math.abs(r.seg[1][1] - p) <= 2, `${p}: ${r.seg[1][1]}초`);
    assert.equal(r.sg[1].m9, 6, "이름에 쓰는 길이는 그대로");
    assert.equal(r.PL[1].m, 6);
  }
});
test("마무리 조깅에 들어서기 전에 온 거리를 넘었으면 마무리 조깅은 적힌 시간만큼", () => {
  const r = run(RACEP, 3, 300);
  assert.equal(r.seg.at(-1)[1], 360);
  assert.ok(r.km > 3 && r.seg.slice(0, 4).reduce((a, s) => a + s[0], 0) > 3);
  assert.ok(Math.abs(r.seg[3][0] - 1) <= 0.011, "온 거리를 넘어도 남은 1km를 다 한다");
});
test("위치를 못 쓰거나 실내면 적힌 시간대로", () => {
  for (const o of [{ nl: 1 }, { ind: 1 }, { blind: 1 }]) {
    const r = run(RACEP, 4, 390, o);
    assert.equal(r.e, 25 * 60, JSON.stringify(o));
    assert.deepEqual(r.seg.map((s) => s[1]), [300, 360, 120, 360, 360]);
  }
});
test("이름에 적힌 거리: 앱 run/workout.ts namedMeters 와 같은 셈", () => {
  for (const [n, sec, v] of [["1km", 336, 1], ["800m", 268, 0.8], ["1km 빠르게", 336, 1], ["편하게 1km", 400, 1], ["5km째", 360, 1], ["3km 구간", 360, 1], ["2km 숨차게", 720, 2], ["12분", 720, 0], ["5km 속도로", 600, 0], ["풀코스 속도로", 600, 0], ["1km", 60, 0], ["1km", 900, 0], ["천천히", 300, 0]]) assert.equal(NM7.named(n, sec), v, `${n} ${sec}`);
});

// ── 앱으로 보내는 말 ──
const farn = new Function(`${cut(rb, "const FAST =", "/** 빠른 구간의 목표")} return farn;`)();
test("앱이 거리로 읽는 이름으로 보낸다(넷-3). 쉬는 구간과 분으로 적힌 것은 그대로", () => {
  assert.deepEqual([["1km", "f"], ["2km", "t"], ["1km", "r"], ["800m", "f"], ["5km", "z"], ["편하게 1km", "e"], ["200m", "rest"], ["12분", "t"], ["천천히 5분", "e"], ["풀코스 페이스", "r"]].map(([n, k]) => farn(n, k)),
    ["1km 빠르게", "2km 숨차게", "1km 레이스", "800m 빠르게", "5km 힘껏", "1km 편하게", "200m", "12분", "천천히 5분", "풀코스 페이스"]);
  for (const k of "fhtrz") assert.doesNotMatch(farn("1km", k), /속도/);
});
const aim = (o = {}) => new Function("S", "BX", "R9", "T9", "P9", `${cut(rb, "const aimq =", "const runq =")} return aimq;`)({ pa7: o.pa7 }, { app: o.build ? { build: o.build } : null }, { bnd: (x, k) => (k === "h" ? null : [330.4, 345.2]) }, { vd9: () => 40, me9: () => ({ dist: "10" }) }, { band: () => [300, 310] });
test("빠른 구간의 목표 페이스를 화면에 보이던 띠 그대로 보낸다(넷-7)", () => {
  const x = { g: "t", m: 50 };
  assert.deepEqual(aim({ build: 133 })(x, "t", 10), { lo: 330, hi: 345 });
  for (const k of ["e", "l", "h", "rest", "walk", "run", "x"]) assert.equal(aim({ build: 133 })(x, k, 10), 0, k);
  assert.deepEqual(aim({ build: 133 })(null, "f", 4, { g: "f" }), { lo: 300, hi: 310 });
  assert.equal(aim({ build: 133 })(null, "f", 4, { g: "h" }), 0, "언덕은 페이스가 없다");
});
test("페이스 알림을 끄거나 진동만 고른 사람: 그 설정을 모르는 앱(132판까지)에는 페이스를 안 보낸다", () => {
  const x = { g: "t", m: 50 };
  for (const pa7 of [1, 2]) assert.equal(aim({ pa7, build: 132 })(x, "t", 10), 0);
  for (const pa7 of [1, 2]) assert.ok(aim({ pa7, build: 133 })(x, "t", 10));
  for (const pa7 of [undefined, 0]) assert.ok(aim({ pa7, build: 132 })(x, "t", 10));
});
test("위치가 없으면 남은 거리 대신 남은 시간(넷-14)", () => {
  assert.match(src, /sd = free \|\| tk \|\| gk \|\| !gp9\(\) \? 0 : dst\(s\)/);
  assert.match(src, /gp9 = \(\) => !Run\.nl && !Run\.ind/);
});
