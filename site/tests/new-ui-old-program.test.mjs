// 새 화면(/m/): 옛 프로그램이 있는 사람이 새 계획을 만들면 그날부터는 새 계획만 보이고, 옛 프로그램은 지워지지 않는다.
//   node --experimental-strip-types --test tests/new-ui-old-program.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const box = new Map();
const localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: (k) => void box.delete(k) };
globalThis.window = Object.assign(new EventTarget(), { localStorage });
globalThis.localStorage = localStorage;
await import("../ui-src/b.ts");
const S = await import("../lib/plan-store/store.ts");
const Old = await import("../lib/train-week/today.ts");
const { readSettings, abilityOf } = await import("../lib/train-week/settings.ts");
const { readDays } = await import("../lib/blocks/store.ts");
const { readMe } = await import("../lib/me-values/index.ts");
const { todaySetup } = await import("../lib/blocks/kit-store.ts");
const { plan } = globalThis.RB.b;

const START = "2026-12-13", TODAY = "2026-12-28", KEY = "robom:plan:v2"; // 일요일에 시작, 셋째 주 월요일
const env = {
  knownRun: () => ({ a: 1, b: 999 }), customRun: (title) => title, group: () => "easy",
  segs: (id, min) => [{ c: "e", m: min, n: "편하게" }], moves: () => ({ rounds: 1, rest: 0, list: [] }), strId: () => "leg", anyStr: () => "leg",
};
const made = S.createStored({ km: 10, goal: "record", goalSec: 52 * 60, level: 4, mode: "period", weeks: 10, weekdays: [0, 1, 2, 3, 5, 6], today: START }, 1);
assert.ok(made.ok);
assert.ok(S.writePlan(S.markDone(made.stored, TODAY)));
await plan.ready();
const p9 = (st, more = {}) => ({ n: 1, L: [{ id: 1, st, start: TODAY, ...more }] });
const load = (p) => plan.load(env, TODAY, [], plan.from(p));
const old = (d, test) => Object.entries(d).filter(([k]) => test(k)).flatMap(([k, L]) => L.filter((x) => x.pg).map((x) => [k, x.u, !!x.done])).sort((a, b) => (a[1] < b[1] ? -1 : 1));
const before = (k) => k < TODAY, after = (k) => k >= TODAY;

test("새 계획이 시작하는 날: 하고 있거나 기다리는 것만, 멈춘 것과 보기 계획은 아님", () => {
  assert.equal(plan.from(p9("on")), TODAY);
  assert.equal(plan.from(p9("wait", { start: "2027-01-04" })), "2027-01-04");
  for (const p of [undefined, {}, p9("stop"), p9("done"), p9("on", { df: 1 })]) assert.equal(plan.from(p), null);
});

test("새 계획부터는 옛 훈련이 안 보이고, 지난날과 이미 한 것은 그대로", () => {
  const all = load(null).d, cut = load(p9("on")).d;
  assert.ok(old(all, after).length > 10 && old(all, before).length > 3);
  assert.deepEqual(old(cut, before), old(all, before));
  assert.deepEqual(old(cut, after), old(all, after).filter(([, , done]) => done));
  assert.ok(old(cut, after).some(([k]) => k === TODAY), "오늘 이미 한 것");
});

test("안 고친 옛 훈련은 저장해도 옛 프로그램 것으로 남고, 고친 것만 내 것이 됨", () => {
  const { d } = load(null), n = old(d, () => true).length;
  assert.deepEqual(plan.save(d, env, TODAY, null, []).hidden, []);
  assert.equal(old(d, () => true).length, n);
  assert.equal(box.get("robom:days:v1"), undefined, "내 훈련 줄에는 아무것도 안 적힘");
});

test("가린 채 저장해도 옛 프로그램은 살아 있고, 새 계획을 멈추면 모두 다시 나옴", () => {
  const all = load(null).d, text = box.get(KEY), { d } = load(p9("on"));
  (d["2026-12-29"] ??= []).push({ u: "n1", k: "run", id: "이지런", n: "이지런", m: 30, src: "p9", pid: 1, wk: 0, j: 0, o: "0.0", g: "e" });
  const r = plan.save(d, env, TODAY, null, []);
  assert.deepEqual([r.ok, r.hidden], [true, []]);
  assert.equal(box.get(KEY), text, "옛 프로그램 저장은 한 글자도 안 바뀜");
  assert.deepEqual(old(load(p9("stop")).d, () => true), old(all, () => true));
  assert.ok(load(p9("on")).d["2026-12-29"].some((x) => x.u === "n1"));
});

test("만드는 순간 바로 가리고 새 계획을 다시 놓음(한 번만)", () => {
  const src = readFileSync(new URL("../ui-src/real-b.js", import.meta.url), "utf8"), a = src.indexOf("Plan.save = ((f) => function () {"), b = src.indexOf("})(Plan.save);", a);
  assert.ok(a > 0 && b > a);
  const log = [], UI = {}, Plan = { save: () => { log.push("save"); return true; } };
  const T9 = { on9: () => UI.p9?.L[0].st === "on", wt9: () => 0, fill9: () => { log.push("fill"); Plan.save(); } };
  new Function("Plan", "B", "S", "T9", "log", `let DRY = 0, OLD = "x", FROM = null; const pull = () => { log.push("pull"); FROM = B.plan.from(S.p9); };${src.slice(a, b)}})(Plan.save);`)(Plan, { plan }, UI, T9, log);
  Plan.save();
  assert.deepEqual(log.splice(0), ["save"]);
  UI.p9 = p9("on");
  Plan.save();
  assert.deepEqual(log.splice(0), ["save", "pull", "fill", "save"]);
  UI.p9 = p9("stop");
  Plan.save();
  assert.deepEqual(log.splice(0), ["save", "pull"]);
});

// ── 되돌릴 수 있어야 한다: 새 화면을 쓴 뒤 옛 화면(lib/train-week/today.ts)이 같은 저장을 읽어 날마다 무엇을 보여 주는지 ──
const dates = made.stored.plan.weeks.flatMap((week) => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${week.sunday}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10)));
const oldInput = (date) => { const settings = readSettings(); return { days: readDays(), stored: S.readPlan(), settings, ability: abilityOf(settings, readMe()), date, setup: todaySetup(date) }; };
const oldDay = (date) => { const v = Old.todayView(oldInput(date), "/"); return [v.side, v.run && [v.run.name, v.run.min], v.gyms.map((gym) => gym.name), v.done]; };
const oldProgram = (date) => { const { run, gym } = Old.programToday(oldInput(date)); return [run?.name, run?.min, gym?.name]; };
const oldScreen = () => Object.fromEntries(dates.map((date) => [date, oldDay(date)]));
const fresh = () => { box.clear(); S.writePlan(S.markDone(made.stored, TODAY)); return { text: box.get(KEY), was: oldScreen(), program: dates.map(oldProgram) }; };
const EDIT = "2026-12-29";

test("되돌리기 ①: 새 화면을 열고 저장만 됐으면 옛 화면은 하루도 안 바뀜. 새 화면에서 끝낸 날은 끝낸 날로", () => {
  const { text, was } = fresh();
  assert.ok(Object.values(was).filter(([side, run]) => side === "program" && run).length > 30);
  for (let i = 0; i < 3; i += 1) plan.save(load(null).d, env, TODAY, null, []);
  assert.deepEqual(oldScreen(), was);
  assert.equal(box.get(KEY), text);
  const { d } = load(null);
  d[EDIT].find((x) => x.k === "run").done = 1;
  plan.save(d, env, EDIT, null, []);
  assert.deepEqual(oldScreen(), { ...was, [EDIT]: [...was[EDIT].slice(0, 3), true] });
});

test("되돌리기 ②: 하루만 고치면 옛 화면에는 고친 그날이 나오고, 나머지 날은 옛 프로그램 그대로", () => {
  const { text, was, program } = fresh();
  const { d } = load(null), x = d[EDIT].find((item) => item.k === "run"), min = x.m + 7;
  x.m = min;
  const { hidden } = plan.save(d, env, TODAY, null, []);
  assert.deepEqual(hidden, [x.u]);
  const now = oldScreen();
  assert.deepEqual([now[EDIT][0], now[EDIT][1][1]], ["mine", min]);
  assert.deepEqual({ ...now, [EDIT]: 0 }, { ...was, [EDIT]: 0 });
  assert.deepEqual([box.get(KEY), dates.map(oldProgram)], [text, program]);
  // 새 화면을 다시 열어도 고친 하루가 한 번만
  assert.deepEqual(plan.load(env, TODAY, hidden, null).d[EDIT].filter((item) => item.k === "run").map((item) => item.m), [min]);
});

test("되돌리기 ③: 새 계획을 만들어도 옛 프로그램은 모든 날에 그대로이고, 새 훈련을 넣은 날만 옛 화면에서 둘 가운데 고름", () => {
  const { text, was, program } = fresh();
  const first = load(null).d, x = first[EDIT].find((item) => item.k === "run"), min = x.m + 7;
  x.m = min;
  const { hidden } = plan.save(first, env, TODAY, null, []); // 새 계획 앞에 하루를 고쳐 둔 사람
  const { d } = plan.load(env, TODAY, hidden, plan.from(p9("on"))), mine = ["2026-12-30", "2027-01-05"];
  for (const [j, k] of mine.entries()) (d[k] ??= []).push({ u: `n${j}`, k: "run", id: "이지런", n: "이지런", m: 33, src: "p9", pid: 1, wk: j, j: 0, o: `${j}.0`, g: "e" });
  assert.deepEqual(plan.save(d, env, TODAY, null, hidden).hidden, hidden);
  assert.deepEqual([box.get(KEY), dates.map(oldProgram)], [text, program]);
  const now = oldScreen();
  assert.deepEqual([now[EDIT][0], now[EDIT][1][1]], ["mine", min], "고친 하루");
  for (const k of mine) { assert.equal(now[k][1][1], 33); assert.equal(Old.todayView(oldInput(k), "/").canSwitch, !!was[k][1] || !!was[k][2].length); }
  const rest = (v) => Object.fromEntries(Object.entries(v).filter(([k]) => k !== EDIT && !mine.includes(k)));
  assert.deepEqual(rest(now), rest(was));
});
