/** 헬스 전수 점검(571): 고친 뒤 쉬는 시간, 실제로 한 세트, 서서 하는 동작, 고른 시간과 열리는 운동 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const src = read("ui/js/strength.js");
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

/** 진짜 동작표와 진짜 셈(sfit, xset, xfix, GS)을 그대로 돌린다 */
function make() {
  const g = { window: {}, S: {}, document: { querySelector: () => null } };
  vm.createContext(g);
  vm.runInContext(`
    ${read("ui/js/moves.js").split("\n").find((l) => l.startsWith("const MOVES"))}
    const Stage = { rep: (k) => (/calf|toe/.test(k) ? 2 : 3) }, GU = {}, GP = {}, VR = {}, sbase = (k) => MOVES[k].hold || MOVES[k].reps || 10;
    const SETS = [], SRD = (id) => SET(id).rd || 3, srs = () => 20, EVEN = ["birddog", "bandw", "armdrv", "deadbug"], xnm = () => "전신 기본";
    const wsec = (k, v) => (MOVES[k].hold ? v : v * Stage.rep(k)), SET = (id) => xset(id);
    ${cut("function sfit(", "const sord = ")}
    ${cut("const xpar = ", ", xmul = ")}, xmul = () => [1, 1];
    ${cut("const XC = {}", "const hfk = ")}
    ${read("ui/js/gs519.js")}
    this.OUT = { GS, SET, xpar, xfix, xsec, sfit, xstr };
  `, g);
  return g.OUT;
}
const LISTS = ["squat.calf.plank.bridge", "squat.lunge.goodm.calf.toe", "kneeup.plank.birddog.sideplank.superm.deadbug", "pushup.superm.plank"];
/** 로봄이 정해 준 운동들(적힌 횟수와 세트까지 있는 id) */
const made = ({ SET, sfit, xstr }) => LISTS.flatMap((l) => [10, 15, 20, 25, 30, 40].flatMap((m) => {
  const mv = l.split("."), f = sfit(m, mv);
  if (!f) return [];
  const id = xstr(m, "p", "rn", mv, { ...Object.fromEntries(f.q.map((z) => [z.k, z.v])), rd: f.rd });
  return SET(id).m === m ? [id] : [];
}));

test("횟수, 동작을 고쳐도 손대지 않은 쉬는 시간, 세트, 횟수는 그대로이고 분만 바뀐다", () => {
  const X = make(), ids = made(X), edit = {
    more: (q) => q.map((z, i) => (i ? z : { ...z, v: z.v + 1 })),
    drop: (q) => q.slice(1),
    add: (q) => [...q, { k: "sldl", v: 8 }],
    swap: (q) => q.map((z, i) => (i ? z : { k: "sldl", v: 8 })),
  };
  assert.ok(ids.length >= 10, String(ids.length));
  for (const id of ids) for (const [n, f] of Object.entries(edit)) {
    const a = X.SET(id), q = f(a.q), b = X.SET(X.xfix(id, q, a.rd, a.rs));
    assert.deepEqual([b.rs, b.rd], [a.rs, a.rd], `${n} ${id}`);
    assert.deepEqual(b.q.map((z) => z.k + z.v).join(), q.map((z) => z.k + z.v).join(), `${n} ${id}`);
    assert.equal(b.m, Math.max(1, Math.round(X.xsec(q, a.rd, a.rs) / 60)), `${n} ${id}`);
    assert.equal(X.GS.sec(X.GS.of(b.id)) > 0 && X.GS.of(b.id).L[0].s, a.rs, "진행도 같은 쉬는 시간");
  }
});

test("고쳤다가 되돌리면 처음 id 그대로이고, 예전에 저장한 id도 그대로 읽는다", () => {
  const X = make();
  for (const id of made(X)) {
    const a = X.SET(id), up = X.SET(X.xfix(id, a.q.map((z, i) => (i ? z : { ...z, v: z.v + 1 })), a.rd, a.rs));
    assert.equal(X.xfix(up.id, a.q, up.rd, up.rs), id);
  }
  const old = X.SET("x20.p.rn~squat:8.calf:10.plank:20.rd:2");
  assert.deepEqual([old.rd, old.q.map((z) => z.v).join()], [2, "8,10,20"]);
});

test("고친 운동에 세트와 휴식을 따로 정했다 되돌려도 고친 그대로 돌아온다", () => {
  const X = make(), a = X.SET(made(X)[0]);
  const id = X.xfix(a.id, a.q.slice(1), a.rd, a.rs + 3), c = X.GS.of(id);
  assert.match(id, /\.rs:\d+/);
  c.L[0].n += 1;
  const on = X.GS.id(c);
  assert.match(on, /\.gs:/);
  assert.equal(X.GS.home(on), id);
  assert.equal(X.GS.home(X.GS.moves(on, c.L.map((z) => z.k))), id);
});

test("세트는 실제로 한 것만 센다", () => {
  const { GS } = make(), W = (...r) => r.map((n) => ({ t: "work", r: n }));
  assert.equal(GS.did(new Set([1])), 1);
  assert.equal(GS.did(new Set([1, 2, 3])), 3);
  assert.equal(GS.did(new Set()), 1, "하나도 못 채우고 멈춰도 0세트로 적지 않음");
  assert.equal(GS.did(new Set([2, 3]), W(1, 1, 2)), 1, "이어 하기: 2세트의 나머지는 앞 기록에 있다");
  assert.equal(GS.did(new Set([3, 4]), W(1, 1, 2, 2)), 2, "세트를 다 하고 멈췄으면 빼지 않음");
  assert.equal(GS.did(new Set([3, 1, 2]), W(1, 2, 3, 1, 2)), 3, "한 동작씩 할 때도 같음");
  // 휴대폰, 태블릿, PC가 모두 이 셈을 쓴다
  assert.match(read("ui/js/warm.js"), /rd: GS\.did\(PL\.rn, PL\.st\.slice\(0, PL\.a0\)\)/);
  assert.match(read("ui/js/w90.js"), /window\.GS\.did\(rn\)/);
  assert.match(read("ui-pc/js/pc241_gym.js"), /sets:X\.gyGs\(\)\.did\(rn\)/);
  assert.match(read("ui-src/real-b-more.js"), /o\.rd \|\| \(f && f\[2\]\.rd\) \|\| SRD\(o\.id\)/);
});

test("사이드 레그 레이즈는 서서 하는 동작", () => {
  const FLR = new Function(`${cut("const FLR = ", ", flr = ")}; return FLR;`)();
  assert.ok(!FLR.includes("sideleg"));
  assert.match(read("ui/js/gl549.js"), /sideleg: "서서 /);
});

test("목록에 적힌 것과 열리는 것이 한 곳에서 나온다", () => {
  const r = read("ui/js/r90.js"), t = read("ui/js/tr5.js"), w = read("ui/js/wk5.js");
  // 「기본」은 R9.bs 하나로. 목록의 눕는 동작 수도, 여는 것도, 분 단추도
  assert.match(r, /const sidb = \(e, m\) => B5\[e\.c\] === e\.id \? bs\(e\.c, m\) : sid\(e, m\)/);
  assert.match(t, /A\.t5s = \(c\) => go\("sn9", \{ e: ST\.find\(\(e\) => e\.c === c\)\.id, m: smn\(\) \}\)/);
  // 부위: 단추에 적는 분과 열리는 분
  assert.match(r, /\$\{q\.n\} \$\{w\.m\}분 만들기/);
  // 헬스만 계획: 적는 분은 진짜 걸리는 분
  assert.match(w, /Plan\.mk\("str", id, hmin\(id\), "own"\)/);
  // 별: 고친 헬스는 번호가 아니라 고친 그대로
  assert.match(r, /R9\.own9\(cur\(\)\.p\)\) return A\.ssv9\(\)/);
});
