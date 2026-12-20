// 앱 기록 올리기 한 번(lib/records/app-upload.ts): 회원만 · 타이머 · 워치 기록만 · 요약만(심박 · 길 · 구간 없음) · 같은 기록 한 줄 ·
// 실패하면 기기 기록 그대로 · 던지지 않음 · 서버가 아직 안 받으면(운영 백업 전) 잠깐 쉬었다 다음에 다시.
//   node --experimental-strip-types --test tests/app-upload.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const A = await import("../lib/records/app-upload.ts");
const S = await import("../lib/live/server-save.ts");
const Q = await import("../lib/records/quick.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const NOW = Date.UTC(2026, 11, 12, 3, 0, 0);
const T0 = NOW - 2 * 3_600_000;
const memStore = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const run = (over = {}) => ({ id: "app:t-1", date: "2026-12-12", km: 5, sec: 1800, from: "timer", origin: "timer", kind: "run", at: NOW, startAt: T0, elapsedSec: 1860, feeling: "right", ...over });
const seed = (runs) => { const store = memStore(); Q.putRecords(runs, store); return store; };
/** 서버 흉내: ok = 받음(같은 id 면 duplicate) · "invalid" = 운영 백업 전 · "throw" = 연결 끊김 */
function fakeDb(mode = "ok") {
  const calls = [];
  const seen = new Set();
  return {
    calls,
    rpc: async (fn, args) => {
      calls.push({ fn, args: structuredClone(args) });
      if (mode === "throw") throw new Error("network");
      if (mode === "invalid") return { data: null, error: { code: "P0001", message: "INVALID_INPUT" } };
      const id = args.p.id;
      const duplicate = seen.has(id);
      seen.add(id);
      return { data: { id, duplicate }, error: null };
    },
  };
}
// 켜짐(시행일 뒤) = 옛 그대로. 기본값(꺼짐)은 아래 "스위치" 시험이 봐요.
const fresh = () => A.makeAppUploader({ now: () => NOW, coolMs: 5 * 60_000, on: () => true });

test("손님(로그인 안 함)은 아무것도 올리지 않음", async () => {
  const db = fakeDb();
  const store = seed([run()]);
  const result = await fresh().pass({ db, userId: null, store });
  assert.equal(db.calls.length, 0);
  assert.deepEqual(result, { tried: 0, sent: 0, kept: 0, skipped: "guest" });
  assert.equal(Q.readLog(store)[0].serverId, undefined);
});

test("타이머 · 워치 기록만 · 이미 올린 것은 빼고 · 요약만(심박 · 길 · 구간 없음 · 느낌은 눈금으로)", async () => {
  const db = fakeDb();
  const store = seed([
    run({ hrAvg: 150, hrMax: 180, splits: [{ sec: 300, elev: 1 }], line: [[37.5, 127]] }),
    run({ id: "app:w-1", from: "watch", origin: "watch", startAt: T0 - 86_400_000, date: "2026-12-11" }),
    run({ id: "q-1", from: "quick", origin: undefined }),
    run({ id: "f-1", from: "gpx", origin: undefined, hash: "a".repeat(64) }),
    run({ id: "app:t-0", serverId: "99999999-9999-4999-8999-999999999999" }),
  ]);
  const result = await fresh().pass({ db, userId: USER, store });
  assert.equal(result.sent, 2);
  assert.deepEqual(db.calls.map((c) => c.fn), ["log_run", "log_run"]);
  assert.deepEqual(db.calls.map((c) => c.args.p.source).sort(), ["APP_TIMER", "HEALTH_CONNECT"]);
  for (const { args } of db.calls) {
    const keys = Object.keys(args.p);
    for (const banned of ["avg_hr", "max_hr", "splits", "line", "feeling", "hrAvg"]) assert.equal(keys.includes(banned), false, banned);
  }
  assert.deepEqual(db.calls.map((c) => c.args.p.feel), [3, 3], "느낌 right → 3");
  const byId = new Map(Q.readLog(store).map((r) => [r.id, r]));
  assert.match(byId.get("app:t-1").serverId, /^[0-9a-f-]{36}$/);
  assert.match(byId.get("app:w-1").serverId, /^[0-9a-f-]{36}$/);
  assert.equal(byId.get("q-1").serverId, undefined);
  assert.equal(byId.get("app:t-1").hrAvg, 150, "기기 기록은 그대로(올리기만 안 함)");
});

test("같은 기록은 한 번: 두 번째 한 번은 부르지 않고 · 다른 기기에서 다시 보내도 같은 uuid", async () => {
  const db = fakeDb();
  const store = seed([run()]);
  const up = fresh();
  await up.pass({ db, userId: USER, store });
  await up.pass({ db, userId: USER, store });
  assert.equal(db.calls.length, 1, "serverId 가 적혀 다시 안 부름");
  const other = seed([run()]);
  await fresh().pass({ db, userId: USER, store: other });
  assert.equal(db.calls.length, 2);
  assert.equal(db.calls[0].args.p.id, db.calls[1].args.p.id, "같은 사람 · 같은 기록 = 같은 열쇠");
  assert.equal(Q.readLog(other)[0].serverId, Q.readLog(store)[0].serverId);
});

for (const mode of ["invalid", "throw"]) {
  test(`서버가 안 받으면(${mode}): 던지지 않고 기기 기록 그대로 · 첫 실패에서 멈춤 · 쉬는 동안 안 부르고 · 쉰 뒤 다시`, async () => {
    const db = fakeDb(mode);
    const store = seed([run(), run({ id: "app:t-2", startAt: T0 + 60_000 })]);
    const before = store.getItem(Q.LOG_STORAGE_KEY);
    let clock = NOW;
    const up = A.makeAppUploader({ now: () => clock, coolMs: 5 * 60_000, on: () => true });
    const first = await up.pass({ db, userId: USER, store });
    assert.equal(db.calls.length, 1, "첫 실패에서 멈춤(서버를 두드리지 않음)");
    assert.deepEqual(first, { tried: 1, sent: 0, kept: 2, skipped: null });
    assert.equal(store.getItem(Q.LOG_STORAGE_KEY), before, "기기 기록 한 글자도 안 바뀜");
    clock += 60_000;
    assert.deepEqual(await up.pass({ db, userId: USER, store }), { tried: 0, sent: 0, kept: 2, skipped: "cooling" });
    assert.equal(db.calls.length, 1);
    clock += 5 * 60_000;
    await up.pass({ db, userId: USER, store });
    assert.equal(db.calls.length, 2, "쉰 뒤 다시 올려 봄");
  });
}

test("서버가 받지 않을 모양(시작 시각 없음 등)은 건너뛰고 다음 기록은 올림 · 쉬지 않음", async () => {
  const db = fakeDb();
  const store = seed([run({ id: "app:t-x", startAt: undefined, elapsedSec: undefined }), run({ id: "app:t-2" })]);
  const result = await fresh().pass({ db, userId: USER, store });
  assert.equal(db.calls.length, 1);
  assert.deepEqual(result, { tried: 1, sent: 1, kept: 1, skipped: null });
});

test("느낌 눈금 한 곳(FEELING_SCORE): easy 2 · right 3 · hard 4 · 없으면 안 실음", async () => {
  assert.deepEqual({ ...Q.FEELING_SCORE }, { easy: 2, right: 3, hard: 4 });
  const db = fakeDb();
  const store = seed([run({ id: "app:e", feeling: "easy", startAt: T0 - 3e6 }), run({ id: "app:h", feeling: "hard", startAt: T0 - 2e6 }), run({ id: "app:n", feeling: undefined, startAt: T0 - 1e6 })]);
  await fresh().pass({ db, userId: USER, store });
  assert.deepEqual(db.calls.map((c) => c.args.p.feel), [2, 4, undefined]);
  assert.equal("feel" in db.calls[2].args.p, false);
});

test("한 번에 올리는 수에 한도(오래된 것부터)", async () => {
  const db = fakeDb();
  const runs = Array.from({ length: A.APP_UPLOAD_BATCH + 5 }, (_, i) => run({ id: `app:t-${i}`, startAt: T0 - (i + 1) * 3_600_000, at: NOW - i }));
  const store = seed(runs);
  const result = await fresh().pass({ db, userId: USER, store });
  assert.equal(result.sent, A.APP_UPLOAD_BATCH);
  assert.equal(result.kept, 5);
});

test("한 번이 도는 동안 또 부르면 겹치지 않음", async () => {
  const db = fakeDb();
  const store = seed([run()]);
  const up = fresh();
  const [a, b] = await Promise.all([up.pass({ db, userId: USER, store }), up.pass({ db, userId: USER, store })]);
  assert.equal(db.calls.length, 1);
  assert.deepEqual([a.skipped, b.skipped], [null, "busy"]);
});

test("블록 줄 하루(mixed): 기기 기록의 블록 결과가 그대로 block_results 로 · 종류는 mixed", async () => {
  const blockResults = [
    { id: "warm-1", kind: "warmup", planned_sec: 600, actual_sec: 610, done: true },
    { id: "run-1", kind: "run", planned_sec: 1800, actual_sec: 1850, done: true },
  ];
  const db = fakeDb();
  const store = seed([run({ id: "app:t-seq1", blockResults })]);
  await fresh().pass({ db, userId: USER, store });
  assert.equal(db.calls.length, 1);
  assert.equal(db.calls[0].args.p.kind, "mixed");
  assert.deepEqual(db.calls[0].args.p.block_results, blockResults);
});

test("스위치: 새 서버 저장은 기본 꺼짐(방침 30일 알림 전) → 회원이어도 rpc 0건 · 기기 기록 그대로", async () => {
  assert.equal(S.SERVER_SAVE_ON, false);
  assert.equal(S.serverSaveOn(), false);
  const db = fakeDb();
  const store = seed([run(), run({ id: "app:w-1", from: "watch", origin: "watch" })]);
  const before = JSON.stringify(Q.readLog(store));
  const result = await A.makeAppUploader({ now: () => NOW }).pass({ db, userId: USER, store });
  assert.deepEqual(result, { tried: 0, sent: 0, kept: 0, skipped: "off" });
  assert.equal(db.calls.length, 0, "서버 호출 0");
  assert.equal(JSON.stringify(Q.readLog(store)), before, "기기 기록 그대로(serverId 없음)");
});

test("스위치: 켜면 옛 그대로 올려요(같은 기록 둘 → log_run 둘)", async () => {
  const db = fakeDb();
  const store = seed([run(), run({ id: "app:w-1", from: "watch", origin: "watch" })]);
  const result = await A.makeAppUploader({ now: () => NOW, on: () => true }).pass({ db, userId: USER, store });
  assert.equal(result.sent, 2);
  assert.deepEqual(db.calls.map((c) => c.fn), ["log_run", "log_run"]);
});

test("스위치: 앱 기록 받는 부품은 꺼져 있으면 서버 쪽(getLiveDb · 올리기)을 열지 않아요", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../components/records/AppRecordsInbox.tsx", import.meta.url), "utf8");
  const guard = src.indexOf("if (!saving || !userId || !inApp()) return;");
  assert.ok(src.includes("const saving = useServerSave();"), "스위치를 훅으로 봄");
  assert.ok(guard > 0, "스위치 먼저 봄");
  assert.ok(guard < src.indexOf("getLiveDb"), "스위치가 서버 열기보다 먼저");
});
