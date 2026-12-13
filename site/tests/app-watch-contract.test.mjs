// 앱 방 계약(12/12) 고정: 워치(헬스 커넥트) 기록이 #183 robomAppRecords 로 들어오고 타이머 기록과 한 카드로 합쳐지는지 ·
// 워치 다리(lib/app-health.ts) 모양. 견본 기록은 앱 robom/run/deviceRecord.ts healthSessionToDeviceRun → recordOutbox sanitizeRecord 결과와 같은 칸.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const A = await import("../lib/records/app-inbox.ts");
const R = await import("../lib/records/index.ts");
const H = await import("../lib/app-health.ts");

const TODAY = "2026-12-12";
const NOW = Date.UTC(2026, 11, 12, 3, 0, 0);
const T0 = Date.UTC(2026, 11, 11, 22, 0, 0); // 한국 12/12 아침 7시
const memStore = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
// 앱 타이머 기록(보내는 칸 그대로)
const timer = (over = {}) => ({ id: "t-1765490400000", date: TODAY, km: 5.01, sec: 1800, from: "timer", origin: "timer", kind: "run", startAt: T0, elapsedSec: 1860, nonstopMin: 30, blockId: "b1", feeling: "right", ...over });
// 앱 워치 기록: id = stableId("w", 헬스 커넥트 세션 id) · elapsedSec = sec · 심박 · GPS · 걸음 수 · 앱 이름 없음 · 발걸음은 걸음 ÷ 시간
const watch = (over = {}) => ({ id: "w-0f8fad5b-d9cb-469f-a165-70867728950e", date: TODAY, km: 5.1, sec: 1830, from: "watch", origin: "watch", kind: "run", startAt: T0 + 20_000, elapsedSec: 1830, cadence: 172, ...over });

test("워치 기록(심박 · GPS 없음)이 그대로 들어가요", () => {
  const run = A.parseAppRecord(watch(), TODAY, NOW);
  assert.ok(run);
  assert.equal(run.id, "app:w-0f8fad5b-d9cb-469f-a165-70867728950e");
  assert.equal(R.originOf(run), "watch");
  assert.deepEqual({ from: run.from, kind: run.kind, km: run.km, sec: run.sec, startAt: run.startAt, elapsedSec: run.elapsedSec, cadence: run.cadence }, { from: "watch", kind: "run", km: 5.1, sec: 1830, startAt: T0 + 20_000, elapsedSec: 1830, cadence: 172 });
  for (const key of ["hrAvg", "hrMax", "steps", "app", "dataOrigin", "line", "points", "lat", "lon"]) assert.equal(key in run, false, key);
});

test("거리 없는 걷기(러닝머신 · 실내)도 받아요", () => {
  const run = A.parseAppRecord(watch({ id: "w-walk1", kind: "walk", km: 0, sec: 1200, elapsedSec: 1200, cadence: 110 }), TODAY, NOW);
  assert.ok(run);
  assert.deepEqual({ kind: run.kind, km: run.km }, { kind: "walk", km: 0 });
});

test("혹시 실려 온 심박 · 걸음 수 · 앱 이름은 버려요", () => {
  const run = A.parseAppRecord(watch({ hrAvg: 150, hrMax: 180, steps: 5300, app: "com.sec.android.app.shealth", dataOrigin: "com.garmin" }), TODAY, NOW);
  assert.ok(run);
  for (const key of ["hrAvg", "hrMax", "steps", "app", "dataOrigin"]) assert.equal(key in run, false, key);
});

test("같은 달리기의 타이머 + 워치가 한 묶음으로 와도 카드 하나 · 다시 보내도 한 번만", () => {
  const store = memStore();
  const got = A.receiveAppRecords([timer(), watch()], store, TODAY, NOW);
  assert.deepEqual(got, { ok: true, added: 2, rejected: 0, duplicate: 0, merged: 1, rejectedAt: [] });
  const cards = R.mergeLog(R.readLog(store));
  assert.equal(cards.length, 1);
  assert.equal(cards[0].merged, true);
  assert.equal(cards[0].timer.id, "app:t-1765490400000");
  assert.equal(cards[0].watch.id, "app:w-0f8fad5b-d9cb-469f-a165-70867728950e");
  assert.equal(cards[0].run.blockId, "b1", "뼈대는 타이머");
  assert.equal(cards[0].run.km, 5.01, "거리는 [워치 거리로] 고르기 전까지 타이머");
  assert.equal(cards[0].run.cadence, 172, "발걸음은 워치");
  assert.equal(cards[0].run.hrAvg ?? null, null);
  assert.equal(cards[0].distanceChoice?.watchKm ?? null, null, "3% 안이면 거리 제안 없음");
  // 앱 통(outbox)이 결과를 못 받아 같은 묶음을 다시 보내도
  const again = A.receiveAppRecords([timer(), watch()], store, TODAY, NOW);
  assert.deepEqual({ added: again.added, duplicate: again.duplicate, merged: again.merged }, { added: 0, duplicate: 2, merged: 0 });
  assert.equal(R.readLog(store).length, 2);
});

test("워치가 먼저 · 타이머가 나중에 와도 합쳐요", () => {
  const store = memStore();
  assert.equal(A.receiveAppRecords([watch()], store, TODAY, NOW).merged, 0);
  assert.equal(A.receiveAppRecords([timer()], store, TODAY, NOW).merged, 1);
  assert.equal(R.mergeLog(R.readLog(store)).length, 1);
});

test("다른 때 달린 워치 기록은 따로 카드", () => {
  const store = memStore();
  A.receiveAppRecords([timer(), watch({ id: "w-evening", startAt: T0 + 9 * 3_600_000 })], store, TODAY, NOW);
  assert.equal(R.mergeLog(R.readLog(store)).length, 2);
});

// ── 워치 다리(lib/app-health.ts) ──

const ORIGINS = ["https://robom.kr", "https://www.robom.kr"];
function appWindow({ origin = "https://robom.kr", top = "self", health = 1, app = true, bridge = true } = {}) {
  const sent = [];
  const listeners = new Map();
  const win = {
    location: { origin },
    __ROBOM_APP__: app ? { v: 1, health } : undefined,
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type); },
  };
  if (bridge) win.ReactNativeWebView = { postMessage: (text) => sent.push(text) };
  win.top = top === "self" ? win : {};
  return { win, sent, fire: (detail) => listeners.get("robom:health")?.({ type: "robom:health", detail }), listeners };
}

test("다리: 앱 안 · robom.kr · 맨 위 창일 때만 보내요(200자 안)", () => {
  const ok = appWindow();
  for (const action of ["status", "connect", "import"]) assert.equal(H.requestHealth(action, ok.win, ORIGINS), true, action);
  assert.deepEqual(ok.sent.map((text) => JSON.parse(text)), [{ type: "robom:health", action: "status" }, { type: "robom:health", action: "connect" }, { type: "robom:health", action: "import" }]);
  assert.ok(ok.sent.every((text) => text.length <= 200));
  assert.equal(H.requestHealth("delete", ok.win, ORIGINS), false);
  for (const place of [{ app: false }, { health: 0 }, { health: "1" }, { top: "other" }, { origin: "https://evil.example" }, { origin: "http://robom.kr" }, { bridge: false }]) {
    const other = appWindow(place);
    assert.equal(H.requestHealth("status", other.win, ORIGINS), false, JSON.stringify(place));
    assert.equal(other.sent.length, 0);
  }
  assert.equal(H.requestHealth("status", undefined, ORIGINS), false);
});

test("다리: 앱 답(healthReplyScript 모양)을 읽고 틀린 답은 버려요", () => {
  const reply = {
    action: "status", status: "ready", connected: true, lastImportAt: NOW - 3_600_000,
    found: { count: 2, km: 9.4, items: [{ kind: "run", km: 5.2, sec: 1830, date: TODAY, startAt: T0 }, { kind: "walk", km: 4.2, sec: 3000, date: "2026-12-11", startAt: T0 - 86_400_000 }] },
  };
  assert.deepEqual(H.parseHealthReply(reply), reply);
  assert.deepEqual(H.parseHealthReply({ action: "import", status: "ready", connected: true, lastImportAt: NOW, imported: { count: 2, km: 9.4 } }), { action: "import", status: "ready", connected: true, lastImportAt: NOW, imported: { count: 2, km: 9.4 } });
  assert.deepEqual(H.parseHealthReply({ action: "connect", status: "needs-install", connected: false, lastImportAt: null, error: "busy", hrAvg: 150 }), { action: "connect", status: "needs-install", connected: false, lastImportAt: null, error: "busy" });
  const bad = [
    null, [], "x", { ...reply, action: "delete" }, { ...reply, status: "ok" }, { ...reply, connected: 1 }, { ...reply, lastImportAt: "어제" },
    { ...reply, found: { ...reply.found, items: Array(6).fill(reply.found.items[0]) } }, { ...reply, found: { ...reply.found, items: [{ ...reply.found.items[0], kind: "swim" }] } },
    { ...reply, imported: { count: -1, km: 0 } }, { ...reply, error: "oops" },
  ];
  for (const detail of bad) assert.equal(H.parseHealthReply(detail), null, JSON.stringify(detail));
  // 받는 칸만(심박 · 길이 실려 와도 버림)
  const extra = H.parseHealthReply({ ...reply, found: { ...reply.found, items: [{ ...reply.found.items[0], hrAvg: 150, line: [[37.5, 127]] }] } });
  assert.deepEqual(Object.keys(extra.found.items[0]).sort(), ["date", "kind", "km", "sec", "startAt"]);
});

test("다리: 이벤트를 듣고 그만 듣기", () => {
  const { win, fire, listeners } = appWindow();
  const got = [];
  const stop = H.onHealthReply((reply) => got.push(reply), win);
  fire({ action: "status", status: "unavailable", connected: false, lastImportAt: null });
  fire({ action: "status", status: "??" });
  assert.deepEqual(got, [{ action: "status", status: "unavailable", connected: false, lastImportAt: null }]);
  stop();
  assert.equal(listeners.size, 0);
});

test("거리가 3% 넘게 다르면 [워치 거리로] 제안(값은 타이머 그대로)", () => {
  const store = memStore();
  A.receiveAppRecords([timer(), watch({ km: 5.3 })], store, TODAY, NOW);
  const [card] = R.mergeLog(R.readLog(store));
  assert.equal(card.run.km, 5.01);
  assert.equal(card.distanceChoice.watchKm, 5.3);
});
