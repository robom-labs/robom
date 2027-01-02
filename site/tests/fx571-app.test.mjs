// 사이트와 앱이 주고받기(571): 계획의 km를 그대로 보내고, 달리는 중에는 새로 시작하지 않고, 먼저 온 기록에 빠진 칸을 채운다
//   node --experimental-strip-types --test tests/fx571-app.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const A = await import("../lib/records/app-inbox.ts");
const Q = await import("../lib/records/quick.ts");
const R = await import("../ui-src/b-run.ts");
const U = await import("../lib/records/upload.ts");
const Docs = await import("../lib/account-sync/docs.ts");

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), src = read("../ui-src/real-b-more.js");
const part = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, `${from} 자리를 못 찾음`); return src.slice(a, b).replace(/^export /gm, ""); };

// ── 계획의 km(app-4) ──
const far = (x, o = {}) => {
  const line = /^\s+far: (.*),$/m.exec(read("../ui/js/nm374.js"))[1];
  return new Function("open", "nv", "P9", "T9", "val", `return ${line};`)((y) => !y.done && !y.race, () => !!o.nv, { flat: (L) => L }, { sg9: () => o.sg || [{ n: "run", m: x.m }] }, (y) => y.kx || Math.round(y.m / 7.6))(x, ...(o.m === undefined ? [] : [o.m]));
};
test("이지런과 롱런은 하루 창에 보이던 km에서 끝난다", () => {
  assert.equal(far({ g: "e", m: 38, kx: 5, kq: 38 }), 5);
  assert.equal(far({ g: "l", m: 91, src: "p9" }), 12);
});
test("시간으로 끝나는 것은 그대로 시간에: 빠른 훈련, 걷기를 섞은 것, 시간으로 짠 계획, 분을 바꾼 것, 이미 한 것", () => {
  const e = { g: "e", m: 38, kx: 5, kq: 38 };
  assert.equal(far({ ...e, g: "t" }), 0);
  assert.equal(far(e, { sg: [{ n: "run", m: 5 }, { n: "walk", m: 1 }] }), 0);
  assert.equal(far(e, { nv: 1 }), 0);
  assert.equal(far(e, { m: 20 }), 0);
  assert.equal(far(e, { m: 38 }), 5);
  assert.equal(far({ ...e, done: 1 }), 0);
  assert.equal(far({ ...e, kq: 30 }), 0, "손으로 고른 km가 아니고 새 계획도 아니면 시간");
  assert.ok(!far(undefined));
});
test("앱으로 보내는 말과 휴대폰 웹의 달리는 화면이 같은 셈을 쓴다", () => {
  assert.match(part("const runq =", "const strq ="), /km: \(G && G\[1\]\) \|\| \(!G && NM7\.far\(x9, m\)\) \|\| L\?\.km \|\| 0/);
  assert.match(read("../ui/js/n90.js"), /X\.tk = NM7\.far\(Run\.o\.x \|\| Run\.o\.u && \(Plan\.find\(Run\.o\.u\) \|\| \[\]\)\[2\], Run\.o\.m\) \|\| x && x\.km \|\| 0/);
});

// ── 달리는 중에 또 시작(app-5) ──
const app = (busy, o = {}) => {
  const w = { post: [], ran: 0, S: { apn: "그대로", apq: "그대로" } };
  const env = {
    BX: { own: () => true, app: { build: 132, ...o }, busy, post: (m) => w.post.push(m) }, S: w.S, QU: { on: 0, log: [] }, WC: { c: 0, cm: 10 }, PL: {}, Run: {}, Snd: { stop() {} }, COURSES: [], TODAY: "2027-01-04",
    Plan: { find: () => null }, runq: (r) => ({ u: "", k: "run", id: r.n, n: r.n }), voice: () => ({}), keep() {}, wcback() {}, save() {}, paint() {}, $: () => 0, cur: () => ({ n: "today" }), closeSheet: () => { w.closed = 1; }, toff() {}, qstep() {},
    X: { gpsOn: false, terms: { has: () => true } }, lft: () => [], sheet() {}, a: () => "", A: {}, native: () => w.post.push({ t: "start", items: ["native"] }),
  };
  return Object.assign(w, new Function(...Object.keys(env), `let SENT = [];\n${part("export function go(f, o, Q)", "// ── 앱의 달리기 ──")}\n${part("function hand(o)", "const FULL =")}\nreturn { hand, go };`)(...Object.values(env)));
};
test("앱이 달리는 중이면 시작을 보내지 않고 달리는 화면을 연다. 달리던 것의 이름표는 그대로", () => {
  const w = app(true);
  assert.equal(w.hand({ n: "자유 러닝", m: 30 }), true);
  w.go(() => w.ran++, { n: "자유 러닝" });
  assert.deepEqual(w.post, [{ t: "run-open", go: false }, { t: "run-open", go: false }]);
  assert.deepEqual([w.S.apq, w.S.apn, w.ran, w.closed], ["그대로", "그대로", 0, 1]);
});
test("달리는 중이 아니면 전과 같이 시작한다. 태블릿은 달리기 화면이 없다", () => {
  const w = app(false);
  w.hand({ n: "자유 러닝", m: 30 });
  assert.deepEqual(w.post.map((m) => m.t), ["start"]);
  assert.equal(w.S.apq[0].n, "자유 러닝");
  const t = app(true, { tablet: true });
  assert.equal(t.hand({ n: "자유 러닝" }), false);
  assert.equal(t.post.length, 0);
});
test("달리는 중인지는 앱이 알려 주는 대로: 막대가 없어도(busy) 달리는 중", () => {
  const line = /m\.t === "run"\) (BX\.busy = .*?);/.exec(read("../ui-src/real-b.js"))[1];
  const f = (m) => { const BX = {}; new Function("BX", "m", line)(BX, m); return BX.busy; };
  assert.deepEqual([{ on: true, e: 3 }, { on: false }, { on: false, busy: true }].map(f), [true, false, true]);
});

// ── 기록에 빠진 칸(app-7) ──
const APP = { id: "app:t-run-1", date: "2027-01-02", km: 5.43, sec: 2013, from: "timer", origin: "timer", kind: "run" };
const mem = (L = []) => { const d = new Map([["robom:log:v1", JSON.stringify({ v: 1, runs: L })]]); return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => d.set(k, String(v)) }; };
const SPL = [385, 393, 369, 348, 356], PATH = [[37.5145, 127.1], [37.5245, 127.1]];

test("앱 기록함이 먼저: 「끝남」이 구간과 길을 이어 적는다. 있는 것은 안 바꾼다", () => {
  const done = { date: APP.date, km: APP.km, sec: APP.sec, splits: SPL, path: PATH };
  const add = R.lacks(APP, done);
  assert.deepEqual(add.splits.map((s) => s.sec), SPL);
  assert.equal(add.line.length, 2);
  assert.deepEqual(R.lacks({ ...APP, splits: [{ sec: 1, elev: 0 }], line: PATH }, done), {});
  assert.deepEqual(R.lacks(APP, { ...done, splits: [], path: [] }), {});
});
test("「끝남」이 먼저: 뒤에 온 앱 기록의 케이던스와 시작한 때를 이어 적는다", () => {
  const T = Date.parse("2027-01-02T07:00:00+09:00"), store = mem([{ ...APP, at: 5, feeling: "right", splits: [{ sec: 385, elev: 0 }], nonstopMin: 20 }]);
  const r = A.receiveAppRecords([{ ...APP, id: "t-run-1", startAt: T, elapsedSec: 2100, nonstopMin: 33, cadence: 172 }], store, "2027-01-02", T + 4e6);
  assert.equal(r.ok, true);
  const L = Q.readLog(store);
  assert.equal(L.length, 1, "두 줄이 되지 않는다");
  assert.deepEqual([L[0].cadence, L[0].startAt, L[0].elapsedSec, L[0].nonstopMin, L[0].feeling, L[0].at, L[0].splits.length], [172, T, 2100, 20, "right", 5, 1]);
});
test("길과 구간은 계정 맞춤에도 서버로 올리는 기록에도 없다", () => {
  const run = { ...APP, at: 5, startAt: Date.now() - 4e6, splits: SPL.map((sec) => ({ sec, elev: 0 })), line: PATH, up: 777 };
  const out = JSON.stringify([Docs.shareRun(run), U.appRunInput(run, "3f2b8c1e-7a4d-4e9b-9c55-0a1b2c3d4e5f")]);
  assert.doesNotMatch(out, /splits|line|37\.5|385|777|"up"|elevation/);
});
test("오르막은 「끝남」에서 이어 적고 상세에 보인다. 못 잰 것은 칸이 없다", () => {
  const done = { date: APP.date, km: APP.km, sec: APP.sec, up: 77.4 };
  assert.deepEqual(R.lacks(APP, done), { up: 77 });
  assert.deepEqual(R.lacks({ ...APP, up: 0 }, done), {});
  assert.equal(R.runRecord(done).up, 77);
  for (const up of [undefined, null, NaN, -1, 99_999]) assert.ok(!("up" in R.runRecord({ ...done, up })));
  const me = read("../ui/js/me.js");
  assert.match(me, /up >= 0 \? \[\["오르막", up \+ "m"\]\] : \[\]/);
  assert.match(part("LEFT.push(() => {", "if (!n)"), /feel: fl, up: x\.up \}/);
});

// ── 같은 날 거의 같은 달리기 둘, 자정을 넘긴 자유 러닝(571) ──
const same = (L, key) => new Function("L", "key", "day", `${part("  const mine = key &&", "  let n = 0, ran = null;")}\nreturn { mine, mate };`)(L, key, "2027-01-02");
test("같은 날 30:00 4.98km와 5.01km: 번호로 제 기록을 찾고, 남의 번호 기록은 집지 않는다", () => {
  const run = (sec, km) => ({ k: "run", sec, km }), one = { ...APP, id: "app:t-run-1", km: 4.98, sec: 1800, blockId: "u1" }, two = { ...APP, id: "app:t-run-2", km: 5.01, sec: 1800 };
  const b = same([run(1800, 5.01)], "run-2");
  assert.equal(b.mine, "app:t-run-2");
  assert.equal(b.mate([one], run(1800, 5.01), 5.01), undefined, "기록함에 둘째가 아직 없다");
  assert.equal(b.mate([one, two], run(1800, 5.01), 5.01).id, two.id);
  assert.equal(same([run(1800, 4.98)], "run-1").mate([two, one], run(1800, 4.98), 4.98).id, one.id);
});
test("번호가 없는 옛 기록과 달리기가 둘인 하루는 전처럼 시간과 거리로 찾는다", () => {
  const run = { k: "run", sec: 1800, km: 5 }, old = { id: "qabc", date: "2027-01-02", km: 5.01, sec: 1801 };
  assert.equal(same([run], "run-9").mate([old], run, 5).id, old.id);
  const day = same([run, { ...run, km: 3 }], "seq-1");
  assert.equal(day.mine, "");
  assert.equal(day.mate([{ ...old, id: "app:t-seq-1-a" }], run, 5).id, "app:t-seq-1-a");
});
test("계획에 없던 달리기는 시작할 때의 이름으로 적는다", () => {
  assert.match(src, /kin = f \|\| tfind\(x\.k, id, day\)/);
  assert.match(src, /if \(!kin && !tied && x\.k === "run" && s\?\.n\) z\.n = s\.n;/);
});
