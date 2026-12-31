// 내 대회의 날짜와 거리(S.rcs): 대회 목록이 늦거나 안 와도 훈련이 대회 주를 아는지. ui-src/real-a-late.js 의 「대회」 칸만 떼어 돌린다. 빌드 없이 돈다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const text = readFileSync(new URL("../ui-src/real-a-late.js", import.meta.url), "utf8");
const part = text.slice(text.indexOf("// ── 대회 ──"), text.indexOf("/** 접수 상태(사이트와 같은 규칙"));
const ROW = { i: "yeosu", n: "여수 마라톤", s: "전남", c: "여수시", k: ["풀", "10K"], d: "2027-01-10", u: "https://example.com/" };
const OTHER = { i: "seoul", n: "서울 대회", s: "서울", c: "", k: ["10K"], d: "2027-03-01" };

/** 저장된 값으로 새로 연 화면. get: 목록 받기. */
function open(saved, { ids = [], get = () => new Promise(() => {}) } = {}) {
  const box = { console, JSON, Object, Array, Set, String, Error, setTimeout, clearTimeout, a: () => "", ic: () => "", tab: "today", cur: () => ({ n: "today" }), re() {}, wre_() { box.drawn += 1; }, drawn: 0, blk: 0,
    S: { races: [], ...structuredClone(saved) }, RACES: [], A: { rfav() {}, apply() {}, r7s() {} }, R: { train: () => "주간" }, window: {}, UID: { races: "races.json" }, $: () => null,
    REAL: { qt: String, safe: String }, RB: { raceAlerts: { read: () => ids.slice(), write: (v) => { ids.splice(0, 1e9, ...v); } } }, fetch: get,
    T9: { on9: () => box.S.p9?.L[0], wkN: () => 0, fill9() {} }, PG5: { blk() { box.blk += 1; } } };
  box.save = () => { box.disk = JSON.parse(JSON.stringify(box.S)); };
  vm.runInContext(`${part}\nthis.rload=rload;this.rkeep=rkeep;`, vm.createContext(box));
  return box;
}
const list = (...rows) => async () => ({ ok: true, json: async () => structuredClone(rows) });
const fresh = async () => { const p = open({ races: ["여수 마라톤"] }, { get: list(OTHER, ROW) }); await p.rload(); return p.disk; };

test("담은 대회는 날짜와 거리까지 저장되고, 목록이 없어도 그대로 안다", async () => {
  const disk = await fresh();
  assert.deepEqual(disk.rcs.map((x) => [x.id, x.n, x.d, x.k]), [["yeosu", "여수 마라톤", "2027-01-10", ["풀", "10K"]]]);
  const slow = open(disk);
  assert.equal(slow.RACES[0].d, "2027-01-10");
  assert.equal(slow.R.train(), "주간");
  const lost = open(disk, { get: async () => { throw new Error("offline"); } });
  await lost.rload();
  assert.deepEqual([...lost.S.races], ["여수 마라톤"]);
  assert.equal(lost.RACES.length, 1);
  const empty = open(disk, { get: list() });
  await empty.rload();
  assert.deepEqual([...empty.S.races], ["여수 마라톤"]);
});

test("목록이 와도 내 대회의 번호는 그대로고, 직접 적은 대회가 남는다", async () => {
  const own = { id: "", n: "동네 대회", d: "2027-02-07", k: ["10K"], own: 1 }, disk = await fresh();
  const p = open({ ...disk, races: [...disk.races, own.n], rcs: [...disk.rcs, own] }, { get: list(OTHER, ROW) });
  await p.rload();
  assert.deepEqual([...p.RACES].map((x) => x.n), ["여수 마라톤", "동네 대회", "서울 대회"]);
  assert.deepEqual([...p.S.races], ["여수 마라톤", "동네 대회"]);
  assert.equal(p.disk.rcs[1].own, 1);
  assert.equal(p.blk, 0);
});

test("날짜가 바뀌면 새 날짜로 다시 나누고, 이름만 바뀌면 나누지 않는다", async () => {
  const disk = { ...await fresh(), rk8: { "여수 마라톤": "풀" }, p9: { L: [{ lv: 1, rsg: "여수 마라톤" }] } };
  const day = open(disk, { get: list({ ...ROW, d: "2027-01-17" }) });
  await day.rload();
  assert.equal(day.disk.rcs[0].d, "2027-01-17");
  assert.equal(day.blk, 1);
  const name = open(disk, { get: list({ ...ROW, n: "여수 새 이름" }) });
  await name.rload();
  assert.deepEqual([[...name.S.races], name.S.rk8["여수 새 이름"], name.S.p9.L[0].rsg, name.blk], [["여수 새 이름"], "풀", "여수 새 이름", 0]);
});

test("날짜 없이 저장된 옛 모양은 목록이 올 때까지 훈련을 열지 않고, 오면 채운다", async () => {
  const p = open({ races: ["여수 마라톤"] }, { get: list(ROW) });
  assert.match(p.R.train(), /불러오는 중/);
  await p.rload();
  assert.equal(p.R.train(), "주간");
  assert.equal(p.drawn, 1);
  assert.equal(p.disk.rcs[0].d, "2027-01-10");
});

test("뺀 대회는 다시 살아나지 않고, 옛 화면에서 새로 담은 것은 들어온다", async () => {
  const ids = ["yeosu"], p = open({}, { ids, get: list(ROW, OTHER) });
  await p.rload();
  assert.deepEqual([...p.S.races], ["여수 마라톤"]);
  p.S.races = [];
  p.save();
  const q = open(p.disk, { ids, get: list(ROW, OTHER) });
  await q.rload();
  assert.equal(q.S.races.length, 0);
  ids.push("seoul");
  const r = open(q.disk, { ids, get: list(ROW, OTHER) });
  await r.rload();
  assert.deepEqual([...r.S.races], ["서울 대회"]);
});

test("목록 전에 담고 빼도 모르는 대회 id 는 지우지 않는다", async () => {
  const ids = ["yeosu", "seoul"], p = open(await fresh(), { ids });
  p.S.races = [];
  p.rkeep();
  assert.deepEqual(ids, ["seoul"]);
});
