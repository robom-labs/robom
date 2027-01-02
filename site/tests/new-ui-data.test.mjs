// 새 화면(/m/)의 자료: 계획 저장(훈련 하나씩), 오늘 옮기기 주소, 거리 재기, 끝난 달리기 기록.
//   node --experimental-strip-types --test tests/new-ui-data.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const P = await import("../ui-src/b-plan.ts");
const Q = await import("../ui-src/b-qr.ts");
const G = await import("../ui-src/b-gps.ts");
const R = await import("../ui-src/b-run.ts");
const Days = await import("../lib/blocks/store.ts");

const NOW = Date.UTC(2026, 11, 25, 3, 0, 0);
const DAY = "2026-12-25";
const NONE = { ids: new Set(), runs: new Map(), gyms: new Set() };
const env = {
  knownRun: () => ({ a: 10, b: 120 }), customRun: (title) => title, group: () => "easy",
  segs: (id, min) => [{ c: "e", m: min, n: "편하게" }],
  moves: () => ({ rounds: 2, rest: 30, list: [{ k: "squat", v: 12, hold: false }] }),
  strId: () => "leg", anyStr: () => "leg",
};
const run = (u, m = 30, more = {}) => ({ u, k: "run", id: "이지런", n: "이지런", m, ...more });
const read = (text) => Days.readDays({ getItem: () => text, setItem() {} });
const empty = () => read(null);
const ui = (days) => P.readUi(days, env, NONE);

test("담은 훈련이 저장을 거쳐도 그대로, 옛 화면도 읽는 블록으로 남음", () => {
  const days = P.writeUi(empty(), { [DAY]: [run("u1"), run("u2", 45)] }, env, NOW);
  const back = read(JSON.stringify({ v: 1, lines: days.lines, gone: days.gone }));
  assert.deepEqual(ui(back)[DAY].map((x) => [x.u, x.n, x.m]), [["u1", "이지런", 30], ["u2", "이지런", 45]]);
  assert.deepEqual(back.lines[0].blocks.map((block) => [block.kind, block.min, block.workout?.steps.length > 0]), [["run", 30, true], ["run", 45, true]]);
});

test("바뀐 것이 없으면 아무것도 안 적음", () => {
  const days = P.writeUi(empty(), { [DAY]: [run("u1")] }, env, NOW);
  const now = ui(days);
  assert.equal(P.writeUi(days, now, env, NOW + 1000, P.firstOf(now)), null);
});

test("옛 화면에서 짠 구간은 새 화면에서 끝냄 표시만 해도 살아 있음", () => {
  const steps = [{ kind: "warmup", min: 10, effort: 1 }, { kind: "tempo", min: 20, effort: 2 }, { kind: "cooldown", min: 5, effort: 1 }];
  const old = read(JSON.stringify({ v: 1, lines: [{ id: "l1", date: DAY, slot: null, updatedAt: 1, blocks: [{ id: "b1", kind: "run", title: "내 템포 35분", min: 35, workout: { mode: "run", kind: "tempo", min: 35, source: "custom", steps } }] }] }));
  const now = ui(old);
  const first = P.firstOf(now);
  now[DAY][0].done = 1;
  const block = P.writeUi(old, now, env, NOW, first).lines[0].blocks[0];
  assert.deepEqual(block.workout.steps.map((step) => [step.kind, step.min]), steps.map((step) => [step.kind, step.min]));
});

test("밀려난 것, 옮기기 전 자리, 정모 시각도 저장에 남고 망가진 것은 버림", () => {
  const out = { u: "u9", k: "run", id: "템포런", n: "템포런", m: 40, src: "p", must: 1, crs: 7 };
  const item = run("u1", 30, { ev: { k: "2026-12-27", y: out }, ho: { k: DAY, lg: 1 }, jt: "20:00" });
  const days = P.writeUi(empty(), { [DAY]: [item] }, env, NOW);
  const again = (change) => { const file = JSON.parse(JSON.stringify({ v: 1, lines: days.lines, gone: days.gone })); change?.(file.lines[0].blocks[0].ui); return ui(read(JSON.stringify(file)))[DAY][0]; };
  const back = again(), { crs, ...kept } = out;
  assert.equal(crs, 7);
  assert.deepEqual([back.ev, back.ho, back.jt], [{ k: "2026-12-27", y: kept }, { k: DAY, lg: 1 }, "20:00"]);
  for (const bad of [null, 3, {}, { k: 1, y: out }, { k: DAY, y: { ...out, m: 0 } }, { k: DAY, y: { u: "u9" } }]) assert.equal(again((box) => { box.ev = bad; }).ev, undefined, JSON.stringify(bad));
});

test("계획의 훈련은 어느 계획의 몇 주째인지, 걷고 뛰는 묶음, 고른 시각까지 저장에 남음(다시 열어도 한 벌)", () => {
  const seat = { src: "p9", g: "w", pid: 2, wk: 0, j: 1, o: "0.1", run: 1.5, t: "09:00", al: [30], w2: [[1, "0.0", 20]], race: 1, ev: 1 };
  const days = P.writeUi(empty(), { [DAY]: [{ ...run("u1", 20, seat), crs: 7, jm: 3, fl: "힘듦", nn: "<b>" }] }, env, NOW), text = JSON.stringify({ v: 1, lines: days.lines, gone: days.gone });
  const now = ui(read(text));
  assert.deepEqual(now[DAY], [run("u1", 20, seat)]);
  assert.equal(P.writeUi(days, now, env, NOW + 1000, P.firstOf(now)), null, "읽은 그대로면 안 적음");
  const file = JSON.parse(text);
  assert.ok(!/힘듦|"crs"|"jm"/.test(text), "느낌과 이 화면의 번호는 블록에 안 실음");
  file.lines[0].blocks[0].min = 25;
  const [moved] = ui(read(JSON.stringify(file)))[DAY];
  assert.deepEqual([moved.m, moved.src, moved.hd, moved.pid, moved.wk, moved.j, moved.o], [25, "p9", 1, 2, 0, 1, "0.1"]);
});

test("대회 날의 거리, 헬스 묶음, 이따가, 정모 시각은 저장과 기기 합치기를 거쳐도 남음", () => {
  const long = "x40.p.all~squat:14.lunge:12.calfb:16.sldl:10.slbr:12.pushup:10.sideplank:30.superm:14.bandw:20.goodm:14.rd:4";
  const mine = { [DAY]: [run("r1", 60, { src: "p", rc: 1, must: 1, rl: "10km", n: "봄 달리기" }), { ...run("s1", 40, { src: "p", sid: long, lt: 1 }), k: "str", id: long, n: "온몸 헬스" }, run("j-1", 50, { src: "j", jt: "20:00" })] };
  const mark = (days) => Object.fromEntries(ui(days)[DAY].map((x) => [x.u, [x.id, x.rl, x.sid, x.lt, x.jt, x.rc]]));
  const want = { r1: ["이지런", "10km", undefined, undefined, undefined, 1], s1: [long, undefined, long, 1, undefined, undefined], "j-1": ["이지런", undefined, undefined, undefined, "20:00", undefined] };
  const a = P.writeUi(empty(), mine, env, NOW), text = (days) => JSON.stringify({ v: 1, lines: days.lines, gone: days.gone });
  assert.deepEqual(mark(read(text(a))), want);
  // 다른 기기가 같은 날 다른 훈련을 더해도
  const now = ui(a), b = P.writeUi(read(text(a)), { [DAY]: [...now[DAY], run("u9", 20)] }, env, NOW + 1000, P.firstOf(now));
  now[DAY][0].m = 65;
  const c = P.writeUi(a, now, env, NOW + 2000);
  const both = Days.mergeLines(c, b);
  const got = mark(both);
  delete got.u9;
  assert.deepEqual(got, want);
  assert.equal(ui(both)[DAY].length, 4);
});

test("밀려나 지워진 훈련은 같은 이름으로 되살아나 저장에 남음", () => {
  const first = P.writeUi(empty(), { [DAY]: [run("u1")], "2026-12-27": [run("u2", 45)] }, env, NOW);
  const now = ui(first), gone = { ...now, "2026-12-27": [] };
  const cut = P.writeUi(first, gone, env, NOW + 1000, P.firstOf(now));
  assert.equal((ui(cut)["2026-12-27"] ?? []).length, 0);
  const live = P.writeUi(cut, { ...gone, "2026-12-27": [run("u2", 45)] }, env, NOW + 2000, P.firstOf(ui(cut)));
  assert.deepEqual(ui(read(JSON.stringify({ v: 1, lines: live.lines, gone: live.gone })))["2026-12-27"].map((x) => [x.u, x.m]), [["u2", 45]]);
});

test("오늘 옮기기: 보낸 그대로 열리고 같은 훈련은 한 번만", () => {
  const items = [{ u: "u1", k: "run", id: "이지런", m: 30 }, { u: "u1", k: "run", id: "이지런", m: 30 }, { u: "s1", k: "str", id: "leg", m: 20, rd: 3, mv: ["squat"] }];
  const text = Q.packToday(items);
  assert.match(text, /^[\w-]+$/);
  assert.deepEqual(Q.openToday(text), [items[0], items[2]]);
});

test("오늘 옮기기: 모르는 모양, 꺾쇠, 분 밖의 값, 열두 개 넘는 것은 버림", () => {
  const pack = (v, i) => Buffer.from(JSON.stringify({ v, i })).toString("base64url");
  const ok = { u: "a", k: "run", id: "이지런", m: 30 };
  assert.deepEqual(Q.openToday(pack(2, [ok])), []);
  for (const bad of [{ ...ok, m: 4 }, { ...ok, m: 361 }, { ...ok, m: 30.5 }, { ...ok, k: "x" }, { ...ok, id: "<img src=x>" }, { ...ok, u: "a b" }, null, 3]) assert.deepEqual(Q.openToday(pack(1, [bad])), [], JSON.stringify(bad));
  assert.equal(Q.openToday(pack(1, Array.from({ length: 20 }, (_, i) => ({ ...ok, u: `a${i}` })))).length, 12);
  for (const text of ["", "%%%", "e30", "a".repeat(9000)]) assert.deepEqual(Q.openToday(text), []);
});

const STEP = 10 / G.metersBetween([37.5, 127], [37.5001, 127]) * 0.0001;
const fix = (i, more = {}) => ({ lat: 37.5 + STEP * i, lon: 127, acc: 5, at: NOW + i * 3000, ...more });

test("거리 재기: 10m씩 100번이면 1km, 1km 빠르기는 5분", () => {
  const meter = G.makeMeter();
  for (let i = 0; i <= 100; i += 1) meter.add(fix(i));
  assert.ok(Math.abs(meter.km - 1) < 0.005, String(meter.km));
  assert.ok(Math.abs(meter.pace(NOW + 300_000) - 300) < 2, String(meter.pace(NOW + 300_000)));
});

test("거리 재기: 흐린 점, 튄 점, 서서 흔들리는 점, 멈춘 동안은 안 더함", () => {
  const meter = G.makeMeter();
  meter.add(fix(0));
  assert.equal(meter.add(fix(1, { acc: 80 })), false);
  assert.equal(meter.add(fix(300, { at: NOW + 6000 })), false);
  assert.equal(meter.add(fix(0.2, { at: NOW + 9000 })), false);
  assert.equal(meter.km, 0);
  meter.cut();
  meter.add(fix(200, { at: NOW + 600_000 }));
  assert.equal(meter.km, 0);
});

test("끝난 달리기: 1분 안쪽은 안 남기고, 길은 80점까지, 실내는 길 없음", () => {
  const path = Array.from({ length: 500 }, (_, i) => [37.5 + i / 1e4, 127]);
  assert.equal(R.runRecord({ date: DAY, km: 0.1, sec: 40 }), null);
  const made = R.runRecord({ date: DAY, km: 5.2104, sec: 1822.4, path, splits: [350, 0, 348], blockId: "u1", feel: 1 });
  assert.equal(made.line.length, 80);
  assert.deepEqual([made.km, made.sec, made.splits.length, made.feeling, made.blockId], [5.21, 1822, 2, "right", "u1"]);
  assert.equal(R.runRecord({ date: DAY, km: 3, sec: 1200, path, indoor: true }).line, undefined);
});

test("동작 그림마다 목록에 쓸 한 장면이 있음", () => {
  const ui = new URL("../ui/", import.meta.url), clips = new Function(`${readFileSync(new URL("js/mvs.js", ui), "utf8")};return MVS`)();
  for (const [k, clip] of Object.entries(clips)) {
    assert.ok(existsSync(new URL(`${clip[5] ? "mv2" : "mv"}/${k}.webp`, ui)), `${k} 움직이는 그림`);
    assert.ok(statSync(new URL(`still/${k}.webp`, ui)).size < 40_000, `${k} 한 장면은 작게`);
  }
});

test("끝낸 훈련의 거리는 기록에 적힌 거리예요. 분과 페이스로 어림하지 않아요", () => {
  const day = "2027-01-02", run = (km) => ({ ...NONE, runs: new Map([[day, [{ min: 31, km }]]]) });
  const one = (km) => { const x = { u: "a", k: "run", m: 30 }; P.markDone(day, [x], run(km)); return x; };
  assert.deepEqual([one(5).done, one(5).did, one(5).dk], [1, 31, 5]);
  assert.equal(one(5.018).dk, 5.02);
  assert.equal(one(0).dk, undefined); // 거리 없이 시간만 적은 기록
});
