// 회원 수준(lib/fit/member-level.ts) 시험: 서버 sync_pull 의 settings.fit_level 을 읽기만 해서 근력 목록 수준으로 써요.
// ① 회원 6 → 수준 6 규칙 목록(수준 3과 다른 예 하나) ② 손님 → 3 ③ 값 없음 · 틀린 값 → 3
// ④ 서버로 보내는 값 0: 가짜 db 로 부른 이름이 sync_pull 하나뿐 · 인자 없음 ⑤ 줄 수준 → 회원 수준 → 3 차례.
// ⑥ 깜빡임 막기 시간 규칙(levelStep): 400ms 안 → 그 값 · 늦음 · 실패 → 3 · 정해지면 뒤에 온 값 무시 · 손님은 기다림 없음.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const L = await import("../lib/fit/member-level.ts");
const K = await import("../lib/kit/index.ts");
const M = await import("../components/kit/model.ts");
const B = await import("../lib/blocks/kit.ts");
const { KIT_DATA, KIT_MOVES, KIT_ROUTINES } = await import("../lib/blocks/kit-data.ts");
const { LIVE_RPC, LIVE_RPC_LATER } = await import("../lib/live/api.ts");

const DATE = "2026-12-14";
const ask = (extra) => ({ moves: KIT_MOVES, routines: KIT_ROUTINES, setup: { floor: true, band: true }, focus: "full", minutes: 20, date: DATE, ...extra });
const plain = (list) => JSON.stringify(list);

function fakeDb(answer) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) { calls.push({ fn, args }); return typeof answer === "function" ? answer(fn) : answer; },
    async query() { throw new Error("query 를 쓰면 안 됨"); },
    async insert() { throw new Error("insert 를 쓰면 안 됨"); },
    listen() { throw new Error("listen 을 쓰면 안 됨"); },
  };
}
const pulled = (settings) => ({ data: { now: "n", next_since: "s", full: true, lines: [], settings: settings === undefined ? null : { settings, rev: 1, updated_at: "u" } }, error: null });

test("회원 fit_level 6 → 근력 목록 = buildStrength 수준 6 그대로 · 수준 3과 다른 조합이 있음", () => {
  const level = L.memberLevel(true, { fit_level: 6 });
  assert.equal(level, 6);
  const mine = M.strengthList(ask({ level }));
  assert.equal(plain(mine), plain(K.buildStrength({ ...ask({}), level: 6, reroll: 0, recent: [] })));
  // 하루 줄(준비 · 근력 · 마무리)도 같은 수준으로: 근력 칸 = 수준 6 목록.
  assert.equal(plain(M.strengthDay({ ...ask({ level }), data: KIT_DATA }).routine), plain(mine));
  // 수준 6 과 3 이 다른 목록을 만드는 조합이 적어도 하나(세트 · 별 · 뜀 규칙이 다름).
  let differs = 0;
  for (const setup of K.KIT_SETUPS) for (const focus of M.FOCUS_CHIPS) for (const minutes of M.MINUTE_CHIPS) {
    const at = (lv) => plain(M.strengthList(ask({ setup, focus: focus.value, minutes, level: lv })));
    if (at(6) !== at(3)) differs += 1;
  }
  assert.ok(differs > 0, "수준 6 과 3 이 늘 같으면 수준을 안 쓰는 것");
  assert.notEqual(plain(M.strengthList(ask({ level: 6 }))), plain(M.strengthList(ask({}))), "기본 조합(바닥 OK · 밴드 · 온몸 20분)에서도 다름");
});

test("손님 → 3(서버 값이 있어도 안 씀)", () => {
  assert.equal(L.memberLevel(false, { fit_level: 6 }), 3);
  assert.equal(L.memberLevel(false, null), 3);
  assert.equal(L.GUEST_LEVEL, 3);
  assert.equal(M.strengthList(ask({})).items.length > 0, true);
  assert.equal(plain(M.strengthList(ask({ level: L.memberLevel(false, { fit_level: 6 }) }))), plain(M.strengthList(ask({}))));
});

test("값 없음 · 틀린 값 → 3 · 맞는 값 0~8 정수만", () => {
  for (const settings of [null, undefined, {}, "6", 6, { fit_level: null }, { fit_level: "6" }, { fit_level: 9 }, { fit_level: -1 }, { fit_level: 2.5 }, { fit_level: Number.NaN }]) {
    assert.equal(L.levelFromSettings(settings), null, JSON.stringify(settings));
    assert.equal(L.memberLevel(true, settings), 3, JSON.stringify(settings));
  }
  for (const level of [0, 1, 2, 3, 4, 5, 6, 7, 8]) assert.equal(L.memberLevel(true, { fit_level: level }), level);
});

const NO_FN = { data: null, error: { code: "PGRST202", message: "Could not find the function public.my_fit_level" } };
const byFn = (answers) => (fn) => answers[fn];

test("서버 읽기: my_fit_level 하나(인자 없음) · 쓰기 0", async () => {
  assert.equal(LIVE_RPC_LATER.myFitLevel, "my_fit_level");
  assert.ok(!Object.values(LIVE_RPC).includes("my_fit_level"), "서버에 들어오기 전에는 LIVE_RPC 에 없음(live-sql 시험)");
  const db = fakeDb(byFn({ my_fit_level: { data: 6, error: null } }));
  assert.deepEqual(await L.pullFitLevel(db, { missing: false }), { ok: true, level: 6 });
  assert.deepEqual(db.calls, [{ fn: "my_fit_level", args: {} }]);
  // 없음(null) · 틀린 값 → null(→ 3), sync_pull 로 넘어가지 않음.
  for (const data of [null, 12, "6", 2.5]) {
    const one = fakeDb(byFn({ my_fit_level: { data, error: null } }));
    assert.deepEqual(await L.pullFitLevel(one, { missing: false }), { ok: true, level: null }, JSON.stringify(data));
    assert.deepEqual(one.calls.map((call) => call.fn), ["my_fit_level"]);
  }
  // 다른 오류(로그인 끊김 등)는 실패 → 3, sync_pull 로 넘어가지 않음.
  const denied = fakeDb(byFn({ my_fit_level: { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } } }));
  assert.deepEqual(await L.pullFitLevel(denied, { missing: false }), { ok: false, level: null });
  assert.deepEqual(denied.calls.map((call) => call.fn), ["my_fit_level"]);
});

test("함수가 아직 없으면(PGRST202) sync_pull 로 넘어감 · 부른 것 = my_fit_level → sync_pull · 쓰기 0", async () => {
  const db = fakeDb(byFn({ my_fit_level: NO_FN, sync_pull: pulled({ fit_level: 6, voice_on: true }) }));
  assert.deepEqual(await L.pullFitLevel(db, { missing: false }), { ok: true, level: 6 });
  assert.deepEqual(db.calls, [{ fn: "my_fit_level", args: {} }, { fn: LIVE_RPC.syncPull, args: {} }]);
  assert.equal(LIVE_RPC.syncPull, "sync_pull");
  assert.deepEqual(await L.pullFitLevel(fakeDb(byFn({ my_fit_level: NO_FN, sync_pull: pulled(undefined) })), { missing: false }), { ok: true, level: null });
  assert.deepEqual(await L.pullFitLevel(fakeDb(byFn({ my_fit_level: NO_FN, sync_pull: pulled({ fit_level: 12 }) })), { missing: false }), { ok: true, level: null });
  const failed = fakeDb(byFn({ my_fit_level: NO_FN, sync_pull: { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } } }));
  assert.deepEqual(await L.pullFitLevel(failed, { missing: false }), { ok: false, level: null });
  assert.deepEqual(failed.calls.map((call) => call.fn), ["my_fit_level", "sync_pull"]);
  // 새 코드 두 파일: 쓰기 함수 · 기기 저장 칸 0, rpc 는 my_fit_level 읽기 한 줄뿐.
  for (const file of ["../lib/fit/member-level.ts", "../components/kit/member-level.ts"]) {
    const src = readFileSync(new URL(file, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "").replace("db.rpc<unknown>(LIVE_RPC_LATER.myFitLevel)", "");
    assert.doesNotMatch(src, /\bput[A-Z]\w*\(|\bdeleteLine\(|\brevert\w*\(|\.rpc\(|\.insert\(|localStorage|sessionStorage/, file);
  }
  // 어떤 서버 읽기를 쓰는지는 한 곳(readLevelSettings)뿐.
  const lib = readFileSync(new URL("../lib/fit/member-level.ts", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.equal(lib.match(/\bpullSync\(/g)?.length, 1);
  assert.equal(lib.match(/LIVE_RPC_LATER\.myFitLevel/g)?.length, 1);
});

test("PGRST202 를 한 번 받으면 기억: 다음부터는 my_fit_level 없이 바로 sync_pull", async () => {
  const memo = { missing: false };
  const db = fakeDb(byFn({ my_fit_level: NO_FN, sync_pull: pulled({ fit_level: 5 }) }));
  assert.deepEqual(await L.pullFitLevel(db, memo), { ok: true, level: 5 });
  assert.equal(memo.missing, true);
  assert.deepEqual(await L.pullFitLevel(db, memo), { ok: true, level: 5 });
  assert.deepEqual(await L.pullFitLevel(db, memo), { ok: true, level: 5 });
  assert.deepEqual(db.calls.map((call) => call.fn), ["my_fit_level", "sync_pull", "sync_pull", "sync_pull"], "없는 함수는 한 번만");
  // 다른 오류는 기억하지 않아요(다음에 다시 my_fit_level).
  const other = { missing: false };
  await L.pullFitLevel(fakeDb(byFn({ my_fit_level: { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } } })), other);
  assert.equal(other.missing, false);
});

test("수준 차례: 줄에 적힌 수준 → 회원 수준 → 3", () => {
  const runLine = { blocks: [{ id: "r", kind: "run", title: "달리기", min: 30, workout: { level: 4 } }, { id: "s", kind: "strength", title: "근력", min: 10 }] };
  const bare = { blocks: [{ id: "s", kind: "strength", title: "근력", min: 10 }] };
  assert.equal(B.kitLevelOf(runLine, 6), 4, "줄 수준이 이김");
  assert.equal(B.kitLevelOf(bare, L.memberLevel(true, { fit_level: 6 })), 6, "줄에 없으면 회원 수준");
  assert.equal(B.kitLevelOf(bare, L.memberLevel(false, null)), 3, "손님은 3");
  assert.equal(B.kitLevelOf(bare), 3, "인자 없으면 예전처럼 3");
});

test("시간 규칙: 200ms 에 값 6 → 6 으로 그림(기다림 끝)", () => {
  assert.equal(L.LEVEL_WAIT_MS, 400);
  const waiting = L.LEVEL_WAITING;
  assert.deepEqual(L.levelView("member", waiting), { level: 3, pending: true }, "기다리는 동안은 뼈대만");
  const got = L.levelStep(waiting, { type: "got", at: 200, level: 6 });
  assert.deepEqual(got, { kind: "ready", level: 6 });
  assert.deepEqual(L.levelView("member", got), { level: 6, pending: false });
  // 400ms 가 다 돼도 이미 정해진 값은 그대로.
  assert.equal(L.levelStep(got, { type: "timeout" }), got);
  // 제때 왔지만 값이 없으면 3.
  assert.deepEqual(L.levelStep(waiting, { type: "got", at: 120, level: null }), { kind: "ready", level: 3 });
});

test("시간 규칙: 600ms 에 값 → 3 · 뒤에 온 값은 무시(다시 안 그림)", () => {
  // 시계가 먼저 끝난 경우.
  const late = L.levelStep(L.LEVEL_WAITING, { type: "timeout" });
  assert.deepEqual(late, { kind: "late", level: 3 });
  assert.equal(L.levelStep(late, { type: "got", at: 600, level: 6 }), late);
  assert.deepEqual(L.levelView("member", L.levelStep(late, { type: "got", at: 600, level: 6 })), { level: 3, pending: false });
  // 시계보다 값이 먼저 들어와도(at 600) 늦은 값이라 3.
  const lateGot = L.levelStep(L.LEVEL_WAITING, { type: "got", at: 600, level: 6 });
  assert.deepEqual(lateGot, { kind: "late", level: 3 });
  assert.equal(L.levelStep(lateGot, { type: "got", at: 700, level: 7 }), lateGot);
  // 딱 400ms 는 제때.
  assert.deepEqual(L.levelStep(L.LEVEL_WAITING, { type: "got", at: 400, level: 5 }), { kind: "ready", level: 5 });
});

test("시간 규칙: 실패 → 3 · 뒤에 온 값 무시", () => {
  const failed = L.levelStep(L.LEVEL_WAITING, { type: "failed" });
  assert.deepEqual(failed, { kind: "late", level: 3 });
  assert.deepEqual(L.levelView("member", failed), { level: 3, pending: false });
  assert.equal(L.levelStep(failed, { type: "got", at: 100, level: 6 }), failed);
});

test("시간 규칙: 손님 → 3 · 기다림 없음(상태와 상관없이)", () => {
  for (const state of [L.LEVEL_WAITING, { kind: "ready", level: 6 }, { kind: "late", level: 3 }]) {
    assert.deepEqual(L.levelView("guest", state), { level: 3, pending: false }, JSON.stringify(state));
  }
  // 아직 누군지 모를 때(세션 불러오는 중)는 회원처럼 최대 400ms 기다려요.
  assert.deepEqual(L.levelView("unknown", L.LEVEL_WAITING), { level: 3, pending: true });
});
