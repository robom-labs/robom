// 앱 기록 → 계정 올리기(lib/records/upload.ts): 출처 · 종류 · 블록 결과 · 심박 안 실음 · 조용히 실패(기기 기록 그대로) · 서버 migration 과 같은 한도.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const U = await import("../lib/records/upload.ts");
const Q = await import("../lib/records/quick.ts");

const MIGRATION = readFileSync(new URL("../../supabase/migrations/20261212110000_v2s_log_run_app.sql", import.meta.url), "utf8");
const USER = "00000000-0000-4000-8000-0000000000a1";
const NOW = Date.UTC(2026, 11, 12, 3, 0, 0);
const T0 = NOW - 2 * 3_600_000;
const ID = "11111111-1111-4111-8111-111111111111";
const memStore = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const timer = (over = {}) => ({ id: "app:t-1", date: "2026-12-12", km: 5.0123, sec: 1800, from: "timer", origin: "timer", kind: "run", at: NOW, startAt: T0, elapsedSec: 1860, blockId: "b1", feeling: "right", cadence: 172.4, elevGainM: 12.2, ...over });
const watch = (over = {}) => timer({ id: "app:w-1", from: "watch", origin: "watch", km: 5.1, elapsedSec: 1830, blockId: undefined, feeling: undefined, ...over });
const blocks = (n) => Array.from({ length: n }, (_, i) => ({ id: `b${i + 1}`, kind: ["warmup", "run", "cooldown"][i % 3], planned_sec: 600, actual_sec: 590 + i, done: true }));

test("출처: 타이머 = APP_TIMER · 워치 = HEALTH_CONNECT · 그 밖은 올리지 않음", () => {
  assert.equal(U.appRunInput(timer(), ID, null, NOW).source, "APP_TIMER");
  assert.equal(U.appRunInput(watch(), ID, null, NOW).source, "HEALTH_CONNECT");
  for (const from of ["quick", "gpx", "fit"]) assert.equal(U.appRunInput(timer({ from, origin: undefined }), ID, null, NOW), null, from);
  assert.deepEqual([...U.LOG_RUN_SOURCES], ["SELF_LOGGED", "FILE_IMPORT", "APP_TIMER", "HEALTH_CONNECT"]);
});

// 571: 오르막도 서버로 보내지 않기로 해서 elevation_gain_m 을 뺐다
test("요약 숫자만: 심박 · 길 · 구간 · 오르막은 싣지 않음 · 느낌은 1~5 눈금으로(총괄 12/12)", () => {
  const input = U.appRunInput(timer({ hrAvg: 150, hrMax: 180, splits: [{ sec: 300, elev: 1 }], line: [[37.5, 127]] }), ID, null, NOW);
  assert.deepEqual(Object.keys(input).sort(), ["cadence_spm", "completed_at", "distance_km", "duration_sec", "feel", "id", "kind", "source"]);
  assert.deepEqual(input, { id: ID, source: "APP_TIMER", kind: "run", completed_at: new Date(T0 + 1860_000).toISOString(), duration_sec: 1800, distance_km: 5.012, feel: 3, cadence_spm: 172 });
  const walk = U.appRunInput(watch({ kind: "walk", km: 0, cadence: 20 }), ID, null, NOW);
  assert.equal(walk.kind, "walk");
  assert.equal("distance_km" in walk, false, "거리 0 = 거리 없음");
  assert.equal("cadence_spm" in walk, false, "서버 범위(60~260) 밖은 뺌");
});

test("종류: 블록 결과 둘 이상 = mixed · 하나 = 그 블록 · 쉬기만 = 안 올림", () => {
  assert.equal(U.appRunInput(timer(), ID, blocks(3), NOW).kind, "mixed");
  assert.deepEqual(U.appRunInput(timer(), ID, blocks(3), NOW).block_results, blocks(3));
  assert.equal(U.appRunInput(timer({ kind: "strength", km: 0 }), ID, [{ id: "w1", kind: "warmup", planned_sec: 600, actual_sec: 610, done: true }], NOW).kind, "warmup");
  assert.equal(U.appRunInput(timer({ kind: "strength", km: 0 }), ID, null, NOW).kind, "strength");
  assert.equal(U.appRunInput(timer(), ID, [{ id: "r1", kind: "rest", planned_sec: 60, actual_sec: 60, done: true }], NOW), null);
});

test("블록 결과 검사 = 서버 block_results_ok", () => {
  assert.ok(U.blockResultsOk(blocks(1)) && U.blockResultsOk(blocks(20)));
  const bad = [
    [], blocks(21), "x", [null], [{ ...blocks(1)[0], hr: 150 }], [{ id: "b1", kind: "run", planned_sec: 600, actual_sec: 600 }],
    [{ ...blocks(1)[0], kind: "swim" }], [{ ...blocks(1)[0], planned_sec: 12.5 }], [{ ...blocks(1)[0], actual_sec: -1 }], [{ ...blocks(1)[0], actual_sec: 86_401 }],
    [{ ...blocks(1)[0], done: "yes" }], [{ ...blocks(1)[0], id: "x".repeat(65) }], [{ ...blocks(1)[0], id: "한글" }], [blocks(1)[0], { ...blocks(2)[1], id: "b1" }],
  ];
  for (const list of bad) assert.equal(U.blockResultsOk(list), false, JSON.stringify(list).slice(0, 80));
  assert.equal(U.appRunInput(timer(), ID, blocks(21), NOW), null);
  // 서버와 같은 한도 · 이름
  assert.match(MIGRATION, /jsonb_array_length\(b\) not between 1 and 20 or octet_length\(b::text\) > 4000/);
  assert.match(MIGRATION, /'warmup', 'run', 'walk', 'drill', 'strength', 'cooldown', 'rest'/);
  assert.match(MIGRATION, /'run', 'walk', 'recovery', 'strength', 'warmup', 'cooldown', 'drill', 'mixed'/);
  assert.match(MIGRATION, /source not in \('APP_TIMER', 'HEALTH_CONNECT'\) or \(avg_hr is null and max_hr is null\)/);
});

test("서버가 받지 않을 모양은 null(1분 미만 · 시작 시각 없음 · 미래 · 300km 넘음 · uuid 아님)", () => {
  assert.equal(U.appRunInput(timer({ sec: 59, elapsedSec: 59 }), ID, null, NOW), null);
  assert.equal(U.appRunInput(timer({ startAt: undefined }), ID, null, NOW), null);
  assert.equal(U.appRunInput(timer({ startAt: NOW + 3_600_000 }), ID, null, NOW), null);
  assert.equal(U.appRunInput(timer({ km: 301 }), ID, null, NOW), null);
  assert.equal(U.appRunInput(timer(), "app:t-1", null, NOW), null);
});

test("열쇠: 같은 사람 · 같은 기록 = 같은 uuid, 사람이 다르면 다름", async () => {
  const a = await U.appRunUuid(USER, "app:t-1");
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(await U.appRunUuid(USER, "app:t-1"), a);
  assert.notEqual(await U.appRunUuid("00000000-0000-4000-8000-0000000000b1", "app:t-1"), a);
  assert.notEqual(await U.appRunUuid(USER, "app:t-2"), a);
});

const fakeDb = (reply) => {
  const calls = [];
  return { calls, rpc: async (fn, args) => { calls.push({ fn, args }); return typeof reply === "function" ? reply(fn, args) : reply; } };
};

test("올리기 성공: log_run 한 번 · 기기 기록에 serverId 만 적음 · 다시 부르면 서버 안 부름", async () => {
  const store = memStore();
  Q.putRecords([timer()], store);
  const db = fakeDb((fn, args) => ({ data: { id: args.p.id, duplicate: false, session_done: false }, error: null }));
  const got = await U.uploadAppRun(db, Q.readLog(store)[0], USER, { store, now: NOW });
  assert.equal(got.ok, true);
  assert.equal(db.calls.length, 1);
  assert.equal(db.calls[0].fn, "log_run");
  assert.equal(db.calls[0].args.p.source, "APP_TIMER");
  for (const key of ["avg_hr", "max_hr", "hr", "hrAvg", "hrMax"]) assert.equal(key in db.calls[0].args.p, false, key);
  const saved = Q.readLog(store)[0];
  assert.equal(saved.serverId, got.serverId);
  assert.deepEqual({ ...saved, serverId: undefined }, { ...timer(), serverId: undefined }, "다른 칸은 그대로");
  const again = await U.uploadAppRun(db, saved, USER, { store, now: NOW });
  assert.deepEqual(again, { ok: true, serverId: got.serverId, duplicate: true });
  assert.equal(db.calls.length, 1);
});

test("조용히 실패: 새 값을 모르는 서버 · 오류 · 끊김 → ok:false · 기기 기록 그대로 · 던지지 않음", async () => {
  const cases = [
    { data: null, error: { message: "INVALID_INPUT", code: "P0001", hint: "거리·시간 확인" } }, // migration 전 운영 서버
    { data: null, error: { message: 'new row for relation "activities" violates check constraint "activities_source_check"', code: "23514" } },
    { data: { id: "not-a-uuid" }, error: null },
    () => { throw new Error("network down"); },
    () => Promise.reject(new Error("timeout")),
  ];
  for (const reply of cases) {
    const store = memStore();
    Q.putRecords([watch()], store);
    const before = store.data.get(Q.LOG_STORAGE_KEY);
    const got = await U.uploadAppRun(fakeDb(reply), Q.readLog(store)[0], USER, { store, now: NOW });
    assert.deepEqual(got, { ok: false, kept: true, reason: "server" });
    assert.equal(store.data.get(Q.LOG_STORAGE_KEY), before, "기기 기록 한 글자도 안 바뀜");
  }
  const db = fakeDb({ data: null, error: null });
  assert.deepEqual(await U.uploadAppRun(db, timer({ from: "quick", origin: undefined }), USER, { store: memStore(), now: NOW }), { ok: false, kept: true, reason: "not-app" });
  assert.deepEqual(await U.uploadAppRun(db, timer({ startAt: undefined }), USER, { store: memStore(), now: NOW }), { ok: false, kept: true, reason: "bad-input" });
  assert.equal(db.calls.length, 0, "올리지 않을 기록은 서버를 부르지 않음");
});
