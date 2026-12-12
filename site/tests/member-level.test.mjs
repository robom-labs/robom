// 회원 수준(lib/fit/member-level.ts) 시험: 서버 sync_pull 의 settings.fit_level 을 읽기만 해서 근력 목록 수준으로 써요.
// ① 회원 6 → 수준 6 규칙 목록(수준 3과 다른 예 하나) ② 손님 → 3 ③ 값 없음 · 틀린 값 → 3
// ④ 서버로 보내는 값 0: 가짜 db 로 부른 이름이 sync_pull 하나뿐 · 인자 없음 ⑤ 줄 수준 → 회원 수준 → 3 차례.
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
const { LIVE_RPC } = await import("../lib/live/api.ts");

const DATE = "2026-12-14";
const ask = (extra) => ({ moves: KIT_MOVES, routines: KIT_ROUTINES, setup: { floor: true, band: true }, focus: "full", minutes: 20, date: DATE, ...extra });
const plain = (list) => JSON.stringify(list);

function fakeDb(answer) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) { calls.push({ fn, args }); return typeof answer === "function" ? answer() : answer; },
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

test("서버로 보내는 값 0: 가짜 db 에 부른 것 = sync_pull 하나 · 인자 {} · 쓰기 0", async () => {
  const db = fakeDb(pulled({ fit_level: 6, voice_on: true }));
  assert.deepEqual(await L.pullFitLevel(db), { ok: true, level: 6 });
  assert.deepEqual(db.calls, [{ fn: LIVE_RPC.syncPull, args: {} }]);
  assert.equal(LIVE_RPC.syncPull, "sync_pull");
  // 설정 줄이 없거나 · 값이 틀리면 null(→ 3) · 실패도 null.
  assert.deepEqual(await L.pullFitLevel(fakeDb(pulled(undefined))), { ok: true, level: null });
  assert.deepEqual(await L.pullFitLevel(fakeDb(pulled({ fit_level: 12 }))), { ok: true, level: null });
  const failed = fakeDb({ data: null, error: { code: "42501", message: "AUTH_REQUIRED" } });
  assert.deepEqual(await L.pullFitLevel(failed), { ok: false, level: null });
  assert.deepEqual(failed.calls.map((call) => call.fn), ["sync_pull"]);
  // 새 코드 두 파일은 가져오기(pullSync)만 부르고 · 기기 저장 칸을 새로 만들지 않아요.
  for (const file of ["../lib/fit/member-level.ts", "../components/kit/member-level.ts"]) {
    const src = readFileSync(new URL(file, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\bput[A-Z]\w*\(|\bdeleteLine\(|\brevert\w*\(|\.rpc\(|\.insert\(|localStorage|sessionStorage/, file);
  }
});

test("수준 차례: 줄에 적힌 수준 → 회원 수준 → 3", () => {
  const runLine = { blocks: [{ id: "r", kind: "run", title: "달리기", min: 30, workout: { level: 4 } }, { id: "s", kind: "strength", title: "근력", min: 10 }] };
  const bare = { blocks: [{ id: "s", kind: "strength", title: "근력", min: 10 }] };
  assert.equal(B.kitLevelOf(runLine, 6), 4, "줄 수준이 이김");
  assert.equal(B.kitLevelOf(bare, L.memberLevel(true, { fit_level: 6 })), 6, "줄에 없으면 회원 수준");
  assert.equal(B.kitLevelOf(bare, L.memberLevel(false, null)), 3, "손님은 3");
  assert.equal(B.kitLevelOf(bare), 3, "인자 없으면 예전처럼 3");
});
