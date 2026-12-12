// 앱 → 웹 기록 넘기기(lib/records/app-inbox.ts): 여는 곳(앱 UA · https robom.kr · 맨 위 창) · 한도 · 모르는 칸 버림 · 심박/GPS 버림 · 같은 id 한 번 · 합치기.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const A = await import("../lib/records/app-inbox.ts");
const R = await import("../lib/records/index.ts");

const APP_UA = "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 RobomApp/0.24.0";
const CHROME_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const TODAY = "2026-12-11";
const NOW = Date.UTC(2026, 11, 11, 12, 0, 0);
const T0 = Date.UTC(2026, 11, 11, 10, 0, 0);
const memStore = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
function fakeWindow({ userAgent = APP_UA, origin = "https://robom.kr", top = "self" } = {}) {
  const events = [];
  const win = { navigator: { userAgent }, location: { origin }, dispatchEvent(event) { events.push(event.type); return true; } };
  win.top = top === "self" ? win : {};
  return { win, events };
}
const install = (win, store = memStore()) => ({ store, close: A.installAppRecords({ win, store, today: () => TODAY, now: () => NOW, origins: ["https://robom.kr", "https://www.robom.kr"] }) });
const timer = (over = {}) => ({ id: "t1", date: TODAY, km: 5, sec: 1800, from: "timer", origin: "timer", kind: "run", startAt: T0, elapsedSec: 1850, nonstopMin: 30, blockId: "b1", feeling: "right", ...over });

test("여는 곳: 앱 UA + https robom.kr + 맨 위 창일 때만 열리고 준비 신호를 보내요", () => {
  const { win, events } = fakeWindow();
  const { close } = install(win);
  assert.equal(typeof win.robomAppRecords, "function");
  assert.deepEqual(events, ["robom:app-records-ready"]);
  close();
  assert.equal("robomAppRecords" in win, false);
  for (const place of [{ userAgent: CHROME_UA }, { origin: "http://robom.kr" }, { origin: "https://evil.example" }, { origin: "https://robom.kr.evil.example" }, { top: "other" }]) {
    const other = fakeWindow(place);
    install(other.win);
    assert.equal("robomAppRecords" in other.win, false, JSON.stringify(place));
    assert.deepEqual(other.events, []);
  }
});

test("받기: 넣은 수 · 뺀 수를 그대로 돌려주고 기기 기록에 실려요", async () => {
  const { win } = fakeWindow();
  const { store } = install(win);
  const got = await win.robomAppRecords([timer(), { ...timer({ id: "bad" }), km: 400 }, timer({ id: "g1", kind: "strength", km: 0, sec: 900, strength: { moves: 8, sets: 2 }, startAt: undefined, nonstopMin: undefined })]);
  assert.deepEqual(got, { ok: true, added: 2, rejected: 1, duplicate: 0, merged: 0, rejectedAt: [1] });
  const log = R.readLog(store);
  assert.equal(log.length, 2);
  const t = log.find((run) => run.id === "app:t1");
  assert.deepEqual({ from: t.from, origin: t.origin, startAt: t.startAt, elapsedSec: t.elapsedSec, nonstopMin: t.nonstopMin, blockId: t.blockId, kind: t.kind, feeling: t.feeling }, { from: "timer", origin: "timer", startAt: T0, elapsedSec: 1850, nonstopMin: 30, blockId: "b1", kind: "run", feeling: "right" });
  assert.deepEqual(log.find((run) => run.id === "app:g1").strength, { moves: 8, sets: 2 });
});

test("한도: 묶음 수 · 글자 길이 · 숫자 범위 · 부르는 수", async () => {
  const P = (over) => A.parseAppRecord(timer(over), TODAY, NOW);
  assert.ok(P({}));
  assert.equal(P({ km: 300.1 }), null);
  assert.equal(P({ km: -1 }), null);
  assert.equal(P({ sec: 59 }), null);
  assert.equal(P({ sec: 86_401 }), null);
  assert.ok(P({ sec: 60, km: 0.2, nonstopMin: 1 }));
  assert.ok(P({ sec: 86_400, elapsedSec: 86_400 }));
  assert.equal(P({ sec: 300, km: 5 }), null, "1km 1분");
  assert.equal(P({ id: "x".repeat(81) }), null);
  assert.equal(P({ id: "a b" }), null);
  assert.equal(P({ blockId: "<script>" }), null);
  assert.equal(P({ date: "2026-12-13" }), null);
  assert.equal(P({ date: "2025-01-01" }), null);
  assert.equal(P({ elapsedSec: 100 }), null, "멈춘 시간 포함이 움직인 시간보다 짧음");
  assert.equal(P({ nonstopMin: 31 }), null);
  assert.equal(P({ startAt: NOW + 2 * 86_400_000 }), null);
  assert.equal(P({ from: "quick" }), null);
  assert.equal(P({ origin: "watch" }), null, "from 과 다른 출처");
  assert.equal(P({ kind: "swim" }), null);
  assert.equal(P({ feeling: "great" }), null);
  assert.equal(P({ strength: { moves: 8, sets: 2 } }), null, "달리기에 근력 칸");
  assert.equal(P({ kind: "strength", km: 0, strength: { moves: 61, sets: 2 } }), null);
  assert.equal(P({ splits: Array.from({ length: 301 }, () => ({ sec: 300, elev: 0 })) }), null);
  const s = memStore();
  assert.deepEqual(A.receiveAppRecords("nope", s, TODAY, NOW), { ok: false, reason: "bad-input" });
  assert.deepEqual(A.receiveAppRecords(Array.from({ length: 51 }, (_, i) => timer({ id: `t${i}` })), s, TODAY, NOW), { ok: false, reason: "too-many" });
  assert.deepEqual(A.receiveAppRecords([timer()], null, TODAY, NOW), { ok: false, reason: "unavailable" });
  const { win } = fakeWindow();
  install(win);
  for (let i = 0; i < 50; i += 1) await win.robomAppRecords([]);
  assert.deepEqual(await win.robomAppRecords([]), { ok: false, reason: "too-many-calls" });
});

test("모르는 칸 · 심박 · GPS 길은 버려요", () => {
  const run = A.parseAppRecord(timer({ hrAvg: 158, hrMax: 176, line: [[37.5, 127]], points: [{ lat: 37.5, lon: 127, hr: 150 }], lat: 37.5, lon: 127, hash: "x", serverId: "s", keepApart: ["y"], kmFrom: "watch", matchAsked: true, weightKg: 70, evil: "1", cadence: 176, elevGainM: 12 }), TODAY, NOW);
  assert.ok(run);
  for (const key of ["hrAvg", "hrMax", "line", "points", "lat", "lon", "hash", "serverId", "keepApart", "kmFrom", "matchAsked", "weightKg", "evil"]) assert.equal(key in run, false, key);
  assert.equal(run.cadence, 176);
  assert.equal(run.elevGainM, 12);
  const store = memStore();
  A.receiveAppRecords([timer({ hrAvg: 158, line: [[37.5, 127]] })], store, TODAY, NOW);
  const raw = [...store.data.values()].join("");
  assert.ok(!raw.includes("hrAvg") && !raw.includes("37.5"));
});

test("같은 기록이 두 번 오면 id 로 한 번만", () => {
  const store = memStore();
  assert.equal(A.receiveAppRecords([timer(), timer()], store, TODAY, NOW).duplicate, 1);
  const again = A.receiveAppRecords([timer()], store, TODAY, NOW);
  assert.deepEqual({ added: again.added, duplicate: again.duplicate }, { added: 0, duplicate: 1 });
  assert.equal(R.readLog(store).length, 1);
});

test("합치기를 거쳐요: 타이머 + 워치는 카드 하나, 뼈대는 타이머", () => {
  const store = memStore();
  A.receiveAppRecords([timer()], store, TODAY, NOW);
  const got = A.receiveAppRecords([timer({ id: "w1", from: "watch", origin: "watch", km: 5.3, startAt: T0 + 60_000, elapsedSec: undefined, blockId: undefined, cadence: 176, elevGainM: 12 })], store, TODAY, NOW);
  assert.equal(got.merged, 1);
  const cards = R.mergeLog(R.readLog(store));
  assert.equal(cards.length, 1);
  assert.equal(cards[0].run.id, "app:t1");
  assert.equal(cards[0].run.blockId, "b1");
  assert.equal(cards[0].run.cadence, 176);
  assert.equal(cards[0].run.hrAvg ?? null, null);
  assert.equal(cards[0].distanceChoice.watchKm, 5.3);
});

// 앱 빌드 19: 블록 줄 하루 = 기록 하나(kind "mixed" + blockResults, #218 block_results 모양).
const dayBlocks = [
  { id: "warm-1", kind: "warmup", planned_sec: 600, actual_sec: 610, done: true },
  { id: "walk-easy-30-5_5", kind: "run", planned_sec: 1800, actual_sec: 1850, done: true },
  { id: "rest-1", kind: "rest", planned_sec: 120, actual_sec: 120, done: true },
  { id: "str-1", kind: "strength", planned_sec: 900, actual_sec: 0, done: false },
];
const mixed = (over = {}) => timer({ id: "t-seq1", kind: "mixed", blockId: undefined, blockResults: dayBlocks, ...over });

test("블록 줄 하루(mixed): 받아서 블록 결과를 그대로 두고, 기기 기록 종류는 움직인 블록으로(달리기 > 걷기 > 근력)", () => {
  const run = A.parseAppRecord(mixed(), TODAY, NOW);
  assert.ok(run);
  assert.equal(run.kind, "run");
  assert.deepEqual(run.blockResults, dayBlocks);
  assert.equal(A.parseAppRecord(mixed({ km: 2, blockResults: [{ ...dayBlocks[1], kind: "walk" }, dayBlocks[0]] }), TODAY, NOW).kind, "walk");
  assert.equal(A.parseAppRecord(mixed({ km: 0, blockResults: [dayBlocks[0], dayBlocks[3]] }), TODAY, NOW).kind, "strength");
  // 거절된 뒤 앱이 kind 를 바꿔 다시 보내도 블록 결과는 남아요.
  assert.deepEqual(A.parseAppRecord(mixed({ kind: "run" }), TODAY, NOW).blockResults, dayBlocks);
});

test("블록 결과 검사(서버 block_results_ok 와 같음): 틀리면 그 기록만 거절 · mixed 는 블록 결과가 꼭", () => {
  const bad = [
    mixed({ blockResults: undefined }),
    mixed({ blockResults: [] }),
    mixed({ blockResults: Array.from({ length: 21 }, (_, i) => ({ ...dayBlocks[0], id: `b${i}` })) }),
    mixed({ blockResults: [{ ...dayBlocks[0], id: "walk-easy-30-5.5" }] }),
    mixed({ blockResults: [dayBlocks[0], dayBlocks[0]] }),
    mixed({ blockResults: [{ ...dayBlocks[0], kind: "mixed" }] }),
    mixed({ blockResults: [{ ...dayBlocks[0], planned_sec: -1 }] }),
    mixed({ blockResults: [{ ...dayBlocks[0], done: "yes" }] }),
    mixed({ blockResults: [{ ...dayBlocks[0], hr: 150 }] }),
  ];
  for (const [index, item] of bad.entries()) assert.equal(A.parseAppRecord(item, TODAY, NOW), null, `bad ${index}`);
});
