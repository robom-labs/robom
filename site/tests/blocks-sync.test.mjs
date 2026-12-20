// 블록 줄 계정 맞추기(lib/blocks/sync.ts) 시험 — 가짜 서버 창구로 syncDays 한 바퀴.
// 손님 · 처음 가져오기 · 이 기기 고침 보내기 · 서버가 나중이면 서버 것 · 지우기 전해짐 · 틀린 줄 빼기 · "폰과 맞춰짐 ✓"는 pushDays 성공 뒤에만.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const Y = await import("../lib/blocks/sync.ts");
const S = await import("../lib/blocks/store.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");
const SW = await import("../lib/live/server-save.ts");
// 켜짐(시행일 뒤) = 옛 그대로. 기본값(꺼짐)은 맨 아래 "스위치" 시험이 봐요.
const ON = () => true;

const TODAY = "2026-12-11";
const NOW = Date.UTC(2026, 11, 11, 3, 0, 0);
const blk = (id, min = 30) => ({ id, kind: "run", title: "이지런", min });
const line = (over = {}) => ({ id: "L1", date: TODAY, slot: null, blocks: [blk("b1")], updatedAt: 100, ...over });
const srv = (over = {}) => ({ id: "L1", date: TODAY, slot: null, seq: 0, name: null, blocks: [blk("b1")], schema_version: 1, client_ms: 100, rev: 1, updated_at: "2026-12-11T01:00:00Z", deleted: false, can_revert: false, ...over });
const days = (lines = [], gone = []) => ({ ...S.emptyDays(), lines, gone });

/** 가짜 서버: pull 답 · put 답(함수면 보낸 줄로 만듦). 부른 것은 calls 에. */
function fakeDb({ pull, put } = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) {
      calls.push({ fn, args });
      if (fn === LIVE_RPC.syncPull) return typeof pull === "function" ? pull(args) : pull ?? { data: { next_since: "S1", full: !args.p_since, lines: [] }, error: null };
      if (fn === LIVE_RPC.syncPutLines) return typeof put === "function" ? put(args) : put ?? { data: { results: args.p_lines.map((p) => ({ id: p.id, applied: true, rev: 1, updated_at: "x" })) }, error: null };
      throw new Error(`모르는 함수 ${fn}`);
    },
    async query() { throw new Error("query 안 씀"); },
    async insert() { throw new Error("insert 안 씀"); },
    listen() { return () => {}; },
  };
}
const AUTH = { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } };
const puts = (db) => db.calls.filter((c) => c.fn === LIVE_RPC.syncPutLines).flatMap((c) => c.args.p_lines);

test("모양: 기기 줄 ⇄ 보낼 줄 · 받은 틀린 줄은 버림", () => {
  assert.deepEqual(Y.toSyncInput(line({ name: "아침" })), { id: "L1", date: TODAY, slot: null, blocks: [blk("b1")], updatedAt: 100, name: "아침" });
  assert.equal("name" in Y.toSyncInput(line()), false);
  const back = Y.fromDaysLines([{ id: "A", date: TODAY, slot: "am", blocks: [blk("x"), { id: "bad", kind: "fly" }], updatedAt: 5 }, { id: "B", date: "nope", slot: null, blocks: [blk("y")], updatedAt: 1 }]);
  assert.deepEqual(back.map((l) => [l.id, l.blocks.map((b) => b.id)]), [["A", ["x"]]]);
});

test("바뀐 줄 고르기 · 기억 읽기(틀린 값은 빈 기억)", () => {
  const meta = { v: 1, since: "S", lines: { L1: 100, L2: 50 }, gone: { G1: 10 } };
  const d = days([line(), line({ id: "L2", updatedAt: 60 }), line({ id: "L3" })], [{ id: "G1", at: 10 }, { id: "G2", at: 20 }]);
  assert.deepEqual(Y.changedLines(d, meta).map((l) => l.id), ["L2", "L3"]);
  assert.deepEqual(Y.unsentGone(d, meta).map((g) => g.id), ["G2"]);
  assert.deepEqual(Y.parseSyncMeta("{bad"), Y.emptySyncMeta());
  assert.deepEqual(Y.parseSyncMeta(JSON.stringify({ v: 1, since: "S", lines: { a: 1, b: "x" }, gone: [] })), { v: 1, since: "S", lines: { a: 1 }, gone: {} });
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(Y.writeSyncMeta(meta, store), true);
  assert.deepEqual(Y.readSyncMeta(store), meta);
  assert.ok(mem.has(Y.DAYS_SYNC_KEY));
});

test("서버 없는 빌드 · 손님: 기기 그대로, 보내지 않음, 맞춰짐 아님", async () => {
  const d = days([line()]);
  const local = await Y.syncDays(null, d, Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(local.status, "local");
  assert.equal(local.days, d);
  const guest = fakeDb({ pull: AUTH });
  const r = await Y.syncDays(guest, d, Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(r.status, "guest");
  assert.equal(r.days, d);
  assert.deepEqual(r.meta, Y.emptySyncMeta());
  assert.equal(puts(guest).length, 0);
  assert.equal(Y.daysSyncText(r.status), "이 기기에 저장됨");
  const down = await Y.syncDays(fakeDb({ pull: { data: null, error: { code: "NETWORK", message: "Failed to fetch" } } }), d, Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(down.status, "error");
  assert.equal(Y.daysSyncText(down.status), "이 기기에 저장됨");
});

test("처음 가져오기: 빈 기기에 서버 줄이 들어오고 다시 보내지 않음(받기만 = 맞춰짐 아님)", async () => {
  const db = fakeDb({ pull: { data: { next_since: "S1", full: true, lines: [srv({ name: "아침", slot: "am" })] }, error: null } });
  const r = await Y.syncDays(db, S.emptyDays(), Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(r.status, "pulled");
  assert.deepEqual(r.days.lines, [{ id: "L1", date: TODAY, slot: "am", blocks: [blk("b1")], name: "아침", updatedAt: 100 }]);
  assert.deepEqual(r.meta, { v: 1, since: "S1", lines: { L1: 100 }, gone: {} });
  assert.deepEqual(db.calls[0].args, {}, "since 없으면 처음 전부");
  assert.equal(puts(db).length, 0);
  assert.equal(Y.isPhoneSynced(r.status), false);
  assert.equal(Y.daysSyncText(r.status), "이 기기에 저장됨");
  // 다음엔 since 로.
  const next = fakeDb();
  await Y.syncDays(next, r.days, r.meta, NOW, undefined, ON);
  assert.deepEqual(next.calls[0].args, { p_since: "S1" });
});

test("이 기기 고침 보내기: 바뀐 줄만 · pushDays ok 뒤에만 폰과 맞춰짐 ✓", async () => {
  const meta = { v: 1, since: "S0", lines: { L1: 100 }, gone: {} };
  const db = fakeDb();
  const d = days([line({ updatedAt: 200, blocks: [blk("b1", 40)] }), line({ id: "L2", date: "2026-12-12", updatedAt: 150 }), line({ id: "L0", date: "2026-12-10", updatedAt: 90 })]);
  const r = await Y.syncDays(db, d, { ...meta, lines: { ...meta.lines, L0: 90 } }, NOW, undefined, ON);
  assert.equal(r.status, "synced");
  assert.equal(Y.daysSyncText(r.status), "폰과 맞춰짐 ✓");
  assert.deepEqual(puts(db).map((p) => [p.id, p.client_ms]), [["L1", 200], ["L2", 150]], "안 바뀐 L0 은 안 보냄");
  assert.deepEqual(r.meta.lines, { L0: 90, L1: 200, L2: 150 });
  // 바로 다시 맞추면 보낼 게 없음 → 받기만(맞춰짐 글은 안 씀).
  const again = fakeDb();
  const r2 = await Y.syncDays(again, r.days, r.meta, NOW, undefined, ON);
  assert.equal(puts(again).length, 0);
  assert.equal(r2.status, "pulled");
  // 보내기가 실패하면 맞춰짐 아님 · 다음에 다시 보냄(기억 안 바뀜).
  const fails = fakeDb({ put: { data: null, error: { code: "NETWORK", message: "Failed to fetch" } } });
  const r3 = await Y.syncDays(fails, d, meta, NOW, undefined, ON);
  assert.equal(r3.status, "error");
  assert.equal(Y.daysSyncText(r3.status), "이 기기에 저장됨");
  assert.equal(r3.meta.lines.L1 ?? 0, 100);
  assert.equal(Y.changedLines(r3.days, r3.meta).length, 3);
});

test("서버가 나중이면 서버 것: 받은 줄이 이기고 이 기기 모습은 되돌리기에", async () => {
  const db = fakeDb({ pull: { data: { next_since: "S2", lines: [srv({ client_ms: 500, blocks: [blk("b9", 50)] })] }, error: null } });
  const mine = line({ updatedAt: 300 });
  const r = await Y.syncDays(db, days([mine]), { v: 1, since: "S1", lines: { L1: 100 }, gone: {} }, NOW, undefined, ON);
  assert.deepEqual(r.days.lines.map((l) => [l.id, l.updatedAt, l.blocks[0].id]), [["L1", 500, "b9"]]);
  assert.equal(puts(db).length, 0, "진 줄은 보내지 않음");
  assert.equal(r.days.undo?.what, "sync");
  assert.deepEqual(r.lost.map((l) => l.updatedAt), [300]);
  // 보낸 뒤 서버가 더 나중 것을 가지고 있었으면(applied=false) 그 줄로 바꿔 끼움 — 그래도 보내기는 ok.
  const won = fakeDb({ put: ({ p_lines }) => ({ data: { results: p_lines.map((p) => ({ id: p.id, applied: false, line: srv({ client_ms: 900, name: "서버" }) })) }, error: null }) });
  const r2 = await Y.syncDays(won, days([line({ updatedAt: 300 })]), { v: 1, since: "S1", lines: { L1: 100 }, gone: {} }, NOW, undefined, ON);
  assert.deepEqual(r2.days.lines.map((l) => [l.updatedAt, l.name]), [[900, "서버"]]);
  assert.equal(r2.meta.lines.L1, 900);
  assert.equal(r2.status, "synced");
});

test("지우기 전해짐: 이 기기 gone → 서버로 · 서버에서 지운 줄 → 이 기기에서 빠짐", async () => {
  const db = fakeDb({ pull: { data: { next_since: "S3", lines: [srv({ id: "L2", deleted: true, blocks: [], client_ms: 400 })] }, error: null } });
  const d = days([line({ id: "L2", updatedAt: 200 }), line({ id: "L3", updatedAt: 100 })], [{ id: "L1", at: 300 }]);
  const r = await Y.syncDays(db, d, { v: 1, since: "S2", lines: { L1: 100, L2: 200, L3: 100 }, gone: {} }, NOW, undefined, ON);
  assert.deepEqual(r.days.lines.map((l) => l.id), ["L3"], "서버에서 지운 L2 빠짐");
  assert.deepEqual(puts(db), [{ id: "L1", deleted: true, client_ms: 300 }], "지운 표시만 보내고 받은 지움은 되돌려 보내지 않음");
  assert.equal(r.status, "synced");
  assert.deepEqual(r.meta.gone, { L1: 300, L2: 400 });
  const again = fakeDb();
  await Y.syncDays(again, r.days, r.meta, NOW, undefined, ON);
  assert.equal(puts(again).length, 0, "한 번 보낸 지움은 다시 안 보냄");
});

test("틀린 줄은 빼고 나머지만 보냄 · 못 보낸 것이 있으면 맞춰짐 아님(partial)", async () => {
  const db = fakeDb();
  const bad = line({ id: "B1", date: "2020-01-01", updatedAt: 10 });
  const body = line({ id: "B2", updatedAt: 11, blocks: [{ ...blk("w"), weightKg: 70 }] });
  const good = line({ id: "OK", updatedAt: 12 });
  const r = await Y.syncDays(db, days([bad, body, good], [{ id: "bad id", at: 5 }]), Y.emptySyncMeta(), NOW, undefined, ON);
  assert.deepEqual(puts(db).map((p) => p.id), ["OK"]);
  assert.deepEqual(r.skipped, [{ id: "B1", code: "SYNC_DATE_RANGE" }, { id: "B2", code: "BODY_DATA_NOT_STORED" }, { id: "bad id", code: "INVALID_INPUT" }]);
  assert.equal(r.status, "partial");
  assert.equal(Y.daysSyncText(r.status), "이 기기에 저장됨");
  assert.deepEqual(r.days.lines.map((l) => l.id).sort(), ["B1", "B2", "OK"], "기기에서는 지우지 않음");
  // 보낼 줄이 모두 틀렸으면 서버를 부르지 않고 partial.
  const none = fakeDb();
  const r2 = await Y.syncDays(none, days([bad]), Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(puts(none).length, 0);
  assert.equal(r2.status, "partial");
  // 보내는 중 로그인이 풀리면 손님.
  const out = await Y.syncDays(fakeDb({ put: AUTH }), days([good]), Y.emptySyncMeta(), NOW, undefined, ON);
  assert.equal(out.status, "guest");
});

test("폰과 맞춰짐 ✓ 규칙: synced 하나만", () => {
  for (const status of ["local", "guest", "error", "pulled", "partial"]) assert.equal(Y.daysSyncText(status), "이 기기에 저장됨", status);
  assert.equal(Y.daysSyncText("synced"), "폰과 맞춰짐 ✓");
});

test("스위치: 새 서버 저장은 기본 꺼짐 → 회원이어도 pullDays · pushDays 0건, \"이 기기에 저장됨\"", async () => {
  assert.equal(SW.SERVER_SAVE_ON, false);
  const calls = [];
  const db = { async rpc(fn, args) { calls.push(fn); return { data: null, error: { code: "X", message: "x" } }; } };
  const d = days([line({ id: "L1", updatedAt: 300 })]);
  const r = await Y.syncDays(db, d, Y.emptySyncMeta(), NOW);
  assert.equal(calls.length, 0, "서버 호출 0");
  assert.equal(r.status, "local");
  assert.equal(Y.daysSyncText(r.status), "이 기기에 저장됨");
  assert.deepEqual(r.days, d, "기기 줄 그대로");
});

test("스위치: 블록 줄 · 쉬는 날 훅은 꺼져 있으면 서버를 열지 않아요(손님처럼 기기에만)", async () => {
  const { readFile } = await import("node:fs/promises");
  const days = await readFile(new URL("../components/blocks/use-days-sync.ts", import.meta.url), "utf8");
  assert.ok(days.indexOf('if (!serverSaveOn()) return Promise.resolve("local");') > 0 && days.indexOf('if (!serverSaveOn()) return Promise.resolve("local");') < days.indexOf("getLiveDb()"), "runDaysSync: 스위치 먼저");
  assert.match(days, /const saving = useServerSave\(\);\n  const signedIn = session\.status === "signed-in" && saving;/);
  const rest = await readFile(new URL("../components/log/rest-store.ts", import.meta.url), "utf8");
  assert.match(rest, /const saving = useServerSave\(\);\n  const user = saving && session\.status === "signed-in" \? session\.user\?\.id \?\? null : null;/);
});
