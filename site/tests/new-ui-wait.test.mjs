// 연결이 끊긴 채일 때: 「불러오는 중」은 통틀어 8초까지, 그 뒤에는 「다시」, 늦게라도 오면 저절로. 빌드 없이 돈다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import vm from "node:vm";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, `자를 곳을 못 찾음: ${a}`); return s.slice(i, j); };
const tickle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)); };
const clock = (t) => { mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1e6 }); t.after(() => mock.timers.reset()); };

/** 기다림을 재는 시계와 자료 파일을 받는 길. calls: 진짜로 나간 요청. */
function waits() {
  const calls = [], on = {};
  const box = { REAL: {}, Promise, Response, Map, Date, setTimeout, clearTimeout, location: { pathname: "/" }, addEventListener: (k, f) => { on[k] = f; },
    fetch: (u, o) => new Promise((ok, no) => calls.push({ u, o, ok: (v) => ok(new Response(JSON.stringify(v))), no })) };
  box.window = box;
  vm.runInContext(cut(read("ui-src/real-a.js"), "const WAIT = 8e3", "/** 넓은 틀(ui/js/wide*.js"), vm.createContext(box));
  return { box, REAL: box.REAL, calls, on };
}

test("기다리는 시간은 여러 단계로 나뉘어도 처음부터 이어서 8초다", (t) => {
  clock(t);
  const { REAL } = waits();
  let drawn = 0;
  const draw = () => { drawn += 1; };
  assert.equal(REAL.slow("meet", draw), false);
  mock.timers.tick(5000);
  assert.equal(REAL.slow("meet", draw), false, "다음 단계나 다른 탭에서 돌아와도 새로 재지 않는다");
  mock.timers.tick(3100);
  assert.equal(drawn, 1, "8초에 한 번만 다시 그린다");
  assert.equal(REAL.slow("meet", draw), true);
  REAL.slow0("meet");
  assert.equal(REAL.past("meet"), false);
  assert.equal(REAL.slow("meet", draw), false, "「다시」를 누르면 새로 잰다");
});

test("자료 파일: 답 없는 요청은 두고 새로 물어, 먼저 온 답을 모두에게 한 벌씩 준다", async () => {
  const { box, REAL, calls } = waits();
  const a = box.fetch("data/races.json"), b = box.fetch("data/races.json");
  assert.equal(calls.length, 1, "같은 파일을 두 번 묻지 않는다");
  REAL.kick();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].o.cache, "reload");
  calls[0].no(new Error("끊김"));
  await tickle();
  calls[1].ok([1, 2]);
  assert.deepEqual(await (await a).json(), [1, 2]);
  assert.deepEqual(await (await b).json(), [1, 2]);
  REAL.kick();
  assert.equal(calls.length, 2, "다 받은 것은 다시 묻지 않는다");
});

test("자료 파일: 묻는 것이 모두 실패해야 실패다. 그 뒤에는 새로 묻는다", async () => {
  const { box, on, calls } = waits();
  const a = box.fetch("data/races.json").then(() => "받음", () => "못 받음");
  on.online();
  calls[0].no(new Error("끊김"));
  calls[1].no(new Error("끊김"));
  assert.equal(await a, "못 받음");
  box.fetch("data/races.json");
  assert.equal(calls.length, 3);
});

test("자료 파일이 아닌 것은 그대로 지나간다", () => {
  const { box, REAL, calls } = waits();
  box.fetch("/", { method: "HEAD" });
  box.fetch("https://example.com/data/x.json");
  REAL.kick();
  assert.equal(calls.length, 2);
});

/** 모임의 load. ask 는 부를 때마다 하나씩 쌓인다. */
function meet() {
  const asks = [];
  const { REAL } = waits();
  REAL.deep = () => {};
  const box = { REAL, Promise, Date, setTimeout, clearTimeout, live: {}, going: null, tries: 0, G: { k: "load" }, BX: { who: { id: "a", status: "member" }, waitDraw() {} },
    ask: () => new Promise((ok) => asks.push(ok)) };
  const text = cut(read("ui-src/real-b-meet.js"), "let turn = 0, asked = null;", "/** ").replace(/\n};\n[\s\S]*$/, "\n};\n");
  vm.runInContext(`${text}\nthis.load = load;`, vm.createContext(box));
  return { box, asks };
}

test("모임: 답 없는 요청이 걸려 있어도 「다시」는 새로 묻고, 8초 뒤에는 저절로 풀린다", async (t) => {
  clock(t);
  const { box, asks } = meet();
  box.load();
  box.load();
  assert.equal(asks.length, 1, "받는 중이면 겹쳐 묻지 않는다");
  box.load(1);
  assert.equal(asks.length, 2, "「다시」");
  box.BX.who = { id: "b", status: "member" };
  box.load();
  assert.equal(asks.length, 3, "사람이 바뀌면 앞사람 것을 기다리지 않는다");
  mock.timers.tick(8000);
  await tickle();
  box.load();
  assert.equal(asks.length, 4, "8초가 지나면 다음에 열 때 새로 묻는다");
});

/** 대회 목록 받기. */
test("대회: 8초 답이 없으면 못 받은 것으로, 늦게 오면 그 목록으로", async (t) => {
  clock(t);
  let give;
  const box = { console, JSON, Object, Array, Set, String, Error, Promise, setTimeout, clearTimeout, a: () => "", ic: () => "", tab: "find", cur: () => ({ n: "find" }), re() {}, wre_() { box.drawn += 1; }, drawn: 0,
    S: { races: [] }, RACES: [], A: { rfav() {}, apply() {}, r7s() {} }, R: { train: () => "" }, window: {}, UID: { races: "races.json" }, $: () => null,
    REAL: { qt: String, safe: String }, RB: { raceAlerts: { read: () => [], write() {} } }, fetch: () => new Promise((ok) => { give = ok; }), T9: { on9: () => null, wkN: () => 0, fill9() {} }, PG5: { blk() {} } };
  box.save = () => {};
  const late = read("ui-src/real-a-late.js");
  vm.runInContext(`${late.slice(late.indexOf("// ── 대회 ──"), late.indexOf("/** 접수 상태(사이트와 같은 규칙"))}\nthis.rload = rload; this.state = () => RCS.s;`, vm.createContext(box));
  const p = box.rload();
  assert.equal(box.state(), "wait");
  mock.timers.tick(8000);
  assert.equal(box.state(), "err");
  assert.ok(box.drawn > 0, "「다시」를 바로 그린다");
  give({ ok: true, json: async () => [{ i: "seoul", n: "서울 대회", s: "서울", c: "", k: ["10K"], d: "2027-03-01" }] });
  await p;
  assert.equal(box.state(), "ok");
});

test("연결이 끊긴 화면은 어디서나 같은 말과 같은 단추 하나", () => {
  const box = { $: () => null };
  const ui = read("ui/js/ui.js");
  vm.runInContext(`${cut(ui, "const net0 =", "\nconst R = {}")}\nthis.net0 = net0; this.off0 = off0;`, vm.createContext(box));
  assert.match(box.net0('data-a="x"'), /<b>인터넷 연결 없음<\/b><button class="k5go" data-a="x">다시 시도<\/button>/);
  assert.equal(box.off0("인터넷 연결을 확인해 주세요"), true);
  assert.equal(box.off0("잠시 뒤에 다시 해 주세요"), false, "서버가 알려 준 까닭은 그 말 그대로");
  assert.equal(box.off0(""), false);
  for (const [f, n] of [["ui-src/real-a.js", 1], ["ui-src/real-a-late.js", 2], ["ui-src/real-b.js", 1], ["ui-src/real-b-meet.js", 7], ["ui/js/r218.js", 1], ["ui/js/cs8.js", 2], ["ui/js/p246_sa.js", 1]])
    assert.ok(read(f).split("net0(a(").length > n, `${f} 이 net0 을 쓴다`);
  for (const f of ["ui/js/r218.js", "ui/js/cs8.js", "ui/js/w90.js", "ui/js/p246_sa.js", "ui-src/real-a-late.js"])
    assert.doesNotMatch(read(f), /대회를 (못 받았|불러오지 못했)어요|코스를 불러올 수 없어요/, f);
});

test("태블릿과 PC도 말은 같다. 못 받은 것을 「없음」이나 빈 칸으로 두지 않는다", () => {
  const w = read("ui/js/w90.js");
  assert.match(read("ui/js/cs8.js"), /NOI9 = \(\) => "인터넷 연결 없음"/);
  assert.match(w, /raceState\(\) === "err" \? N\.ly\.c && nc8\(\) === 2 \? "" : bad8\(NOI9\(\), "다시 시도", "ragain"\)/);
  assert.match(w, /nc8\(\) === 2 \? bad8\(NOI9\(\), "다시 시도", "n8re"\)/);
  assert.match(read("ui-pc/js/pc257_course.js"), /P\(\)\.late\(\)\?X\.empty\('인터넷 연결 없음'/);
  assert.match(read("ui-pc/js/pc257_race.js"), /인터넷 연결 없음<\/h1>.{0,90}다시 시도/);
  assert.match(read("ui-src/real-pc.js"), /b\("인터넷 연결 없음", "", '<button class="x_cta" data-do="pcre">다시 시도/);
});

test("정모를 못 받았을 때 정모가 없는 화면(여기서 모이기)을 열지 않는다", () => {
  assert.match(read("ui-src/real-b-meet.js"), /&& !G\.mErr && !JM\.some\(\(x\) => !x\.off\)\)\) return Q\.page\(\)/);
});

test("대회를 못 받으면 0개로 읽히는 줄을 두지 않는다", () => {
  const r = read("ui-pc/js/pc257_race.js"), m = read("ui-pc/js/pc257_myrace.js");
  assert.match(r, /const off=\(\)=>!R\(\)\.months\(\)\.some\(m=>m\.n\)&&!!pc_\.raceState&&pc_\.raceState\(\)!=='ok'/);
  assert.match(r, /off\(\)\?'':mrow\(s\)/);
  assert.match(r, /off\(\)\?'':stat\(s\)/);
  assert.match(m, /i==null&&err\(\)\)return`[^`]*인터넷 연결 없음[^`]*data-do="r_ag">다시 시도/);
  assert.match(read("ui/js/w90.js"), /strp8 = \(\) => \{\n\s*if \(!N\.ly\.r \|\| .{0,60}raceState\(\) === "err"\) return ""/);
});
