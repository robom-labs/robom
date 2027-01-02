/** 운동 설정(말씀 519): 횟수, 세트, 세트 사이, 동작 사이. 하나씩, 여럿, 모두. 바꾸면 시간도, 실제 진행도 같이. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const src = read("ui/js/strength.js");
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

/** 화면의 셈만 떼어 돌린다: 운동 id를 읽고 쓰는 것과 설정의 셈 */
function make() {
  const g = { window: {}, S: {}, document: { querySelector: () => null } };
  vm.createContext(g);
  vm.runInContext(`
    const MOVES = { squat: { n: "스쿼트", reps: 10 }, calf: { n: "카프 레이즈", reps: 12 }, plank: { n: "플랭크", hold: 30 }, lunge: { n: "런지", reps: 8, side: 1 }, bridge: { n: "브릿지", reps: 10 } };
    const EVEN = ["calf"], Stage = { rep: (k) => (k === "calf" ? 2 : 3) }, GU = {}, GP = {}, VR = {}, sbase = (k) => MOVES[k].hold || MOVES[k].reps;
    const SETS = [{ id: "w1", n: "전신 근력", mv: ["squat", "plank"] }], SRD = (id) => SET(id).rd || 3, XC = {}, hd_ = (k) => MOVES[k].hold, srs = () => 20;
    const wsec = (k, v) => (MOVES[k].hold ? v : v * Stage.rep(k)), xnm = (by, g) => (by === "s" ? SET(g).n : "전신 기본"), xmul = () => [1, 1];
    const sfit = (m, mv) => ({ rd: 3, rs: 24, q: mv.map((k) => ({ k, v: sbase(k) })) });
    const SET = (id) => (/^x\\d/.test(id) ? xset(id) : SETS.find((x) => x.id === id));
    ${cut("const xpar = ", ", xmul = ")};
    ${cut("function xset(id)", "const xsec = ")}
    ${cut("const xsec = ", "const hfk")}
    ${read("ui/js/gs519.js")}
    this.GS2 = { GS, SET, xpar };
  `, g);
  return g.GS2;
}
const ID = "x15.p.rn~squat.calf.plank.lunge";
const sum = (GS, c) => Math.round(GS.steps(c).reduce((s, x) => s + x.s, 0));
const tune = (GS, c, sel, f, d) => GS.who(c, sel.map((i) => c.L[i]), f).forEach((z) => { z[f] = GS.step(f, z, d); });

test("누르면 시간이 반드시 바뀐다: 하나, 둘, 모두 x 네 칸 x 두 순서", () => {
  const { GS } = make();
  for (const o of ["c", "s"]) for (const sel of [[], [0], [1], [2], [3], [0, 2]]) for (const [f] of GS.F) for (const d of [-1, 1]) {
    const c = GS.of(ID); c.o = o;
    const on = GS.who(c, sel.map((i) => c.L[i]), f).some((z) => GS.step(f, z, d) !== z[f]), a = GS.sec(c);
    tune(GS, c, sel, f, d);
    assert.equal(Math.sign(GS.sec(c) - a), on ? d : 0, `${o} ${sel} ${f} ${d}`);
  }
});

test("id에 적었다 읽어도 그대로이고, 분과 진행 시간이 같다", () => {
  const { GS, SET } = make();
  const c = GS.of(ID);
  tune(GS, c, [0], "n", 1); tune(GS, c, [1], "v", -1); tune(GS, c, [], "s", 1); tune(GS, c, [2], "m", -1); c.o = "s";
  const id = GS.id(c), b = GS.of(id);
  assert.deepEqual(JSON.parse(JSON.stringify(b.L)), JSON.parse(JSON.stringify(c.L)));
  assert.equal(b.o, "s");
  assert.equal(SET(id).m, Math.round(sum(GS, c) / 60));
  assert.equal(sum(GS, b), GS.sec(c));
  assert.match(id, /^x\d+\.p\.rn~/);
});

test("처음 값으로 돌아오면 처음 id 그대로", () => {
  const { GS } = make();
  for (const at of [ID, "x20.p.rn~squat:8.calf:10.plank:20.rd:2", "w1"]) {
    const c = GS.of(at); tune(GS, c, [], "n", 1);
    const id = GS.id(c);
    assert.notEqual(id, at);
    assert.equal(GS.home(id), at);
    const e = GS.of(id); tune(GS, e, [], "n", -1);
    assert.equal(GS.id(e), at);
  }
});

test("동작을 빼고 더하고 옮겨도 남은 동작의 설정은 그대로", () => {
  const { GS } = make();
  const c = GS.of(ID); tune(GS, c, [3], "n", 1); tune(GS, c, [0], "m", 1);
  const id = GS.moves(GS.id(c), ["lunge", "squat", "bridge"]), d = GS.of(id);
  assert.deepEqual(d.L.map((z) => z.k).join(), "lunge,squat,bridge");
  assert.equal(d.L[0].n, 4); assert.equal(d.L[1].n, 3); assert.equal(d.L[1].m, 25); assert.equal(d.L[0].m, 24);
});

test("잘못 적힌 글은 버리거나 범위 안으로", () => {
  const { GS, SET } = make();
  assert.equal(SET("x15.p.rn~squat.calf.gs:zz").gs, undefined);
  const z = GS.of("x15.p.rn~squat.calf.rd:3.gs:c_15_0_squat-99-9999--5-0_calf-2-20-20-0").L[0];
  assert.ok(z.n <= 10 && z.s <= 300 && z.m >= 0);
});

test("진행과 시간은 한 곳의 셈을 쓴다", () => {
  assert.match(src, /st\.push\(\.\.\.GS\.steps\(L\)\)/);
  assert.match(read("ui-pc/js/pc241_gym.js"), /steps:\(id,at\)=>\{const g=X\.gyGs\(\),L=g\.steps\(g\.of\(id\)\)/);
});

test("태블릿 따라 하기도 같은 셈으로 간다: 차례, 쉬기, 준비 시간", () => {
  const w = read("ui/js/w90.js");
  assert.match(w, /window\.GS\.steps\(c\)/);
  assert.match(w, /F\.t = F\.tt = nx\.rs;/);
  assert.match(w, /r0 = L\[0\]\.rs/);
});
