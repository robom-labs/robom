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
    this.OUT = { GS, SET, xpar, xfix, xsec, xtm, sfit, xstr };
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
  assert.match(read("ui-pc/js/pc241_gym.js"), /slog\(id,m,u,r\.sec,r\.at,/);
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

// ── 멈추기와 이어 하기, PC 따라 하기 ──
const warm = read("ui/js/warm.js"), SLOG = warm.slice(warm.indexOf("const slog = "), warm.indexOf("const pdone = "));
/** 진짜 slog을 작은 계획표 위에서 */
function plan(GS, item) {
  const d = { today: [item] }, TODAY = "today", tdl = () => d[TODAY];
  let n = 0;
  const Plan = { d, save: () => 1, mk: (k, id, m) => ({ u: `n${++n}`, k, id, m, n: "헬스" }), find: (u) => { const x = d.today.find((y) => y.u === u); return x && ["today", 0, x]; } };
  const tfind = (k, id) => d.today.find((x) => !x.done && x.id === id), dlog = (k, id, m, u) => { const x = Plan.find(u)?.[2] || tfind(k, id) || d.today[d.today.push(Plan.mk(k, id, m)) - 1]; x.done = 1; x.did = m; return x; };
  return { d, slog: new Function("GS", "Plan", "TODAY", "tdl", "tfind", "dlog", "dsrt", `${SLOG} return slog;`)(GS, Plan, TODAY, tdl, tfind, dlog, () => 0) };
}
const sumOf = (st) => st.reduce((t, z) => t + z.s, 0), ran = (st, a0, at, ez) => { const L = st.slice(a0, at).filter((z) => z.t === "work"); return { st, a0, ez, dm: new Set(L.map((z) => z.k.replace("_R", ""))), rn: new Set(L.map((z) => z.r)) }; };

test("멈추면 남은 분은 남은 차례의 합이고, 이어서 끝내면 기록은 하나", () => {
  const { GS, xstr } = make(), id = xstr(20, "p", "rn", ["squat", "lunge", "calf"], { squat: 8, lunge: 8, calf: 10, rd: 3 }), st = GS.steps(GS.of(id)), { d, slog } = plan(GS, { u: "a", k: "str", id, m: 20, n: "하체 기본" });
  // 건너뛰며 2분만 하고 10번째 차례에서
  const one = slog(id, 2, "a", 120, 10, ran(st, 0, 10)), left = d.today.find((x) => x.u === "a");
  assert.equal(left.m, Math.round(sumOf(st.slice(10)) / 60));
  assert.deepEqual({ ...left.at }, { id, i: 10 });
  assert.deepEqual([one.left, one.z.did, one.sum.s], ["a", 2, 120]);
  // 한 번 더 멈췄다가
  const two = slog(id, 1, "a", 60, 14, ran(st, 10, 14));
  assert.equal(two.z.u, one.z.u, "앞부분은 한 줄로 모은다");
  assert.equal(two.sum.s, 180);
  const end = slog(id, 5, "a", 300, 0, ran(st, 14, st.length));
  assert.deepEqual([end.sum.s, end.sum.c, end.sum.rd], [480, 3, 3], "시간, 동작, 세트를 두 번 세지 않는다");
  assert.equal(end.was, one.z.u, "앞 기록을 이 기록으로 합친다");
  assert.deepEqual(d.today.map((x) => [x.u, x.m, x.done, x.did, x.at]), [["a", 20, 1, 8, undefined]]);
  // 적는 곳은 세 화면 모두 합치는 길(gyjn)을 지난다
  assert.match(read("ui-src/real-b.js"), /const put = \(m\) => A\.gyjn\(u, was, sec, moves, sets\) \|\|/);
  assert.match(read("ui-src/real-b-more.js"), /A\.gyjn\(u, was, sec, moves, sets\) \|\| !!X\.addRun/);
});

test("쉬운 동작으로 바꾸고 멈춰도 그 자리에서 그 동작으로 이어진다", () => {
  const { GS, xstr } = make(), id = xstr(20, "p", "rn", ["squat", "sldl", "lunge", "calf"], { squat: 8, sldl: 8, lunge: 8, calf: 10, rd: 3 }), st = GS.steps(GS.of(id)), at = st.findIndex((z) => z.t === "work" && z.k === "sldl"), say = (L) => L.map((z) => z.t + z.k + z.r).join();
  const eased = GS.ease(st, at - 1, { sldl: "goodm" });
  assert.equal(eased.length, st.length - 6);
  assert.ok(!eased.some((z) => /^sldl/.test(z.k)));
  // 2세트 런지를 하다 멈춤: 그 앞의 쉼부터
  const now = eased.findIndex((z) => z.t === "work" && z.k === "lunge" && z.r === 2), stop = GS.stop(eased, now, 1), { d, slog } = plan(GS, { u: "a", k: "str", id, m: 20, n: "하체" });
  slog(id, 9, "a", 540, stop, ran(eased, 0, stop, { sldl: "goodm" }));
  const keep = d.today.find((x) => x.u === "a"), again = GS.ease(GS.steps(GS.of(id)), keep.at.i, keep.at.ez);
  assert.deepEqual([again[keep.at.i].k, again[keep.at.i].r, again[keep.at.i].t], ["lunge", 2, "rest"]);
  assert.equal(say(again.slice(keep.at.i)), say(eased.slice(stop)));
  assert.equal(keep.m, Math.round(sumOf(eased.slice(stop)) / 60));
  // 이미 있는 동작으로 바뀌어도(런지 → 스쿼트) 자리를 헷갈리지 않는다
  const two = GS.ease(st, st.findIndex((z) => z.k === "lunge"), { lunge: "squat" }), i = two.map((z, j) => j).filter((j) => two[j].t === "rest" && two[j].r === 2 && two[j].k === "squat")[1];
  assert.equal(say(GS.ease(st, two[i].o, { lunge: "squat" }).slice(two[i].o)), say(two.slice(i)));
  // 새로 고쳐도 같은 길
  assert.match(read("ui/js/p246_sa.js"), /i: PL\.st\[PL\.i\]\.o \?\? PL\.i, ez: PL\.ez/);
});

/** PC의 헬스(겉모습 없는 쪽)를 그대로 불러온다. 시계는 손으로 돌린다 */
function pc() {
  const X = make(), g = { t: 0, tick: null }, api = {};
  const sb = { window: { pc_: { api, F: {} } }, GS: X.GS, SET: X.SET, MOVES: {}, CUE: {}, performance: { now: () => g.t }, setInterval: (f) => ((g.tick = f), 1), clearInterval: () => 0, document: { hidden: false, addEventListener: () => 0, removeEventListener: () => 0 } };
  vm.createContext(sb);
  vm.runInContext(read("ui-pc/js/pc241_gym.js"), sb);
  const G = sb.window.pc_.F.gym;
  Object.assign(api, { gyPar: X.xpar, gyFit: X.xtm, gyRe: X.xfix, gySet: X.SET, gyMake: () => "만든 것", gyOld: () => "", gyMove: (k) => ({ k, n: k, tint: [] }), gyMus: (x) => x, gyBody: (x) => x });
  /** n초 흐름 */
  const run = (sec) => { for (let i = 0; i < sec * 10; i++) { g.t += 100; g.tick?.(); } };
  return { X, G, run };
}

test("PC: 쉬는 시간도 한 시간이다. 끝까지 하면 적힌 시간과 같다", () => {
  const { X, G, run } = pc(), id = X.xstr(10, "p", "rn", ["squat", "plank"], { squat: 8, plank: 20, rd: 2 }), st = G.steps(id);
  let end = null;
  G.player(st, { onEnd: (r) => (end = r) });
  run(sumOf(st) + 5);
  assert.ok(Math.abs(end.sec - sumOf(st)) <= 2, `${end.sec} ${sumOf(st)}`);
  assert.ok(sumOf(st) > sumOf(st.filter((z) => z.t === "work")) + 30, "쉬는 시간이 있는 운동");
  assert.deepEqual([end.ok, end.at, end.moves.length, end.rounds.length], [true, 0, 2, 2]);
});

test("PC: 닫으면 이어 할 자리를 주고, 그 자리에서 시작한다. 쉬기만 했으면 적지 않는다", () => {
  const { X, G, run } = pc(), id = X.xstr(10, "p", "rn", ["squat", "plank"], { squat: 8, plank: 20, rd: 4 }), st = G.steps(id);
  let end = null;
  const a = G.player(st, { onEnd: (r) => (end = r) }), want = sumOf(st.slice(0, 4)) + 3;
  assert.equal(a.keeps(), false);
  run(want);
  assert.equal(a.keeps(), true);
  a.stop();
  assert.deepEqual([end.ok, end.at, end.a0], [true, 4, 0]);
  const b = G.player(G.steps(id), { onEnd: (r) => (end = r), at: 4 });
  assert.equal(b.see().i, 4);
  run(sumOf(st.slice(4)) + 5);
  assert.deepEqual([end.ok, end.at, end.a0], [true, 0, 4]);
  assert.ok(Math.abs(end.sec - sumOf(st.slice(4))) <= 2);
  const c = G.player(G.steps(id), { onEnd: (r) => (end = r) });
  for (let i = 0; i < 8; i++) c.more(10);
  run(70);
  assert.equal(c.keeps(), false);
});

test("PC: 고친 운동에서 시간을 누르면 동작과 횟수는 그대로이고 시간만 맞는다", () => {
  const { X, G } = pc(), id = X.xstr(22, "p", "rn", ["calf", "squat", "plank", "bridge", "crunch"], { calf: 11, squat: 9, plank: 20, bridge: 8, crunch: 9, rd: 3 }), q0 = X.SET(id).q.map((z) => z.k + z.v).join();
  for (const m of [10, 15, 20, 30, 40]) {
    const r = G.time(id, m);
    assert.ok(r.ok, r.why);
    assert.equal(X.SET(r.id).q.map((z) => z.k + z.v).join(), q0);
    assert.ok(Math.abs(X.GS.sec(X.GS.of(r.id)) - m * 60) <= 30, `${m} ${X.GS.sec(X.GS.of(r.id))}`);
  }
  const far = G.time(X.xstr(5, "p", "rn", ["calf", "squat"], { calf: 11, squat: 9, rd: 3 }), 60);
  assert.deepEqual([far.ok, far.why], [false, "동작을 더하면 더 길게 할 수 있어요"]);
  assert.match(read("ui/js/r90.js"), /B = xtm\(o\.q, o\.rs, m\)/, "휴대폰도 같은 셈");
});

test("PC: 변경 중이면 부위, 서서만, 시간이 모두 계획에도 적히고, 첫 번째 쪽은 몸과 같은 왼쪽", () => {
  const t = read("ui-pc/js/pc257_gym.js"), line = (k) => t.split("\n").find((l) => l.startsWith(` ${k}:`));
  for (const k of ["gy_p", "gy_m"]) assert.match(line(k), /to\(s\);/, k);
  assert.match(line("gy_fs"), /O\.gy_p\(/);
  assert.match(t, /z\.other\?'오른쪽':'왼쪽'/);
});
