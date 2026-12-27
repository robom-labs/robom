// 로그아웃하면 이 브라우저의 "사람에 딸린" 저장을 지운다(lib/auth/session.ts PERSON_KEYS · 방침 8번 표).
// 계산기 값(robom:tool:<도구>:v1) · 기기 훈련 기록(robom:log:v1) · 날짜별 블록 줄(robom:days:v1) · 멈춘 자리(robom:seq:v1)도.
// 쉬는 날(robom:rest:v1) · 블록 줄 맞춤 기억(robom:days-sync:v1)도 — 다음 사람 계정으로 앞사람 것이 올라가지 않게.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(index) { return [...this.#map.keys()][index] ?? null; }
  getItem(key) { return this.#map.has(key) ? this.#map.get(key) : null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
  clear() { this.#map.clear(); }
}

const target = new EventTarget();
globalThis.window = Object.assign(target, {
  localStorage: new MemoryStorage(),
  sessionStorage: new MemoryStorage(),
  location: { origin: "http://localhost", href: "http://localhost/" },
  navigator: { userAgent: "node" },
  __robomAuthMock: { signedIn: true },
  dispatchEvent: target.dispatchEvent.bind(target),
  addEventListener: target.addEventListener.bind(target),
  removeEventListener: target.removeEventListener.bind(target),
});

const { signOut } = await import("../lib/auth/session.ts");
const { toolStorageKey } = await import("../lib/tools/state.ts");
const { LOG_STORAGE_KEY } = await import("../lib/records/quick.ts");
const { DAYS_STORAGE_KEY } = await import("../lib/blocks/store.ts");
const { SEQ_STORAGE_KEY } = await import("../lib/sequence/saved.ts");
const { SETUP_STORAGE_KEY, RECENT_STORAGE_KEY } = await import("../lib/blocks/kit-store.ts");
const { REST_STORAGE_KEY } = await import("../lib/records/rest.ts");
const { DAYS_SYNC_KEY } = await import("../lib/blocks/sync.ts");

const TOOL_IDS = ["cadence", "calories", "fuel", "heart", "heat", "pace", "predict", "splits", "track", "training", "treadmill"];

test("로그아웃: 계산기 값 · 기기 훈련 기록 · 날짜별 블록 줄 · 멈춘 자리를 지우고, 사람과 상관없는 값은 남긴다", async () => {
  const local = window.localStorage;
  const gone = [...TOOL_IDS.map(toolStorageKey), LOG_STORAGE_KEY, DAYS_STORAGE_KEY, SEQ_STORAGE_KEY, SETUP_STORAGE_KEY, RECENT_STORAGE_KEY];
  assert.deepEqual([SETUP_STORAGE_KEY, RECENT_STORAGE_KEY], ["robom:strength:setup:v1", "robom:kit:recent:v1"]);
  assert.deepEqual([LOG_STORAGE_KEY, DAYS_STORAGE_KEY, SEQ_STORAGE_KEY], ["robom:log:v1", "robom:days:v1", "robom:seq:v1"]);
  assert.equal(toolStorageKey("heart"), "robom:tool:heart:v1");
  const kept = ["robom:last-provider", "robom:seq-sound", "robom:run-theme", "robom:weather:v3:seoul"];
  for (const key of [...gone, ...kept]) local.setItem(key, "1");

  await signOut();

  for (const key of gone) assert.equal(local.getItem(key), null, `로그아웃 뒤 남음: ${key}`);
  for (const key of kept) assert.equal(local.getItem(key), "1", `지우면 안 됨: ${key}`);
});

test("방침 8번 표: 근력 자리 · 도구(robom:strength:setup:v1) · 따라 하기 최근 목록(robom:kit:recent:v1) = 이 기기에만 · 로그아웃 때 지움", async () => {
  const { readFile } = await import("node:fs/promises");
  const rows = (await readFile(new URL("../data/legal.ts", import.meta.url), "utf8")).replace(/",\s+"/g, '","');
  assert.match(rows, /\["robom:strength:setup:v1","[^"]*이 기기에만, 서버로 안 보냄","로그아웃하거나 사이트 데이터를 지울 때"\]/);
  assert.match(rows, /\["robom:kit:recent:v1","[^"]*종류마다 4번[^"]*이 기기에만, 서버로 안 보냄","로그아웃하거나 사이트 데이터를 지울 때"\]/);
});

test("로그아웃: 쉬는 날 · 블록 줄 맞춤 기억을 지운다(다음 사람이 로그인해도 앞사람 것이 계정으로 안 올라감)", async () => {
  const local = window.localStorage;
  local.clear();
  window.__robomAuthMock = { signedIn: true };
  // 키 이름은 쓰는 쪽 상수에서 가져와요. 상수 글자가 바뀌면 PERSON_KEYS 접두어(robom:rest: · robom:days-sync:)와 방침 표도 같이 봐야 해서 글자도 박아 둬요.
  assert.deepEqual([REST_STORAGE_KEY, DAYS_SYNC_KEY], ["robom:rest:v1", "robom:days-sync:v1"]);
  // 훈련 화면 설정도 같이(목표 · 오늘 고른 훈련표가 다음 사람에게 안 보이게).
  const gone = [REST_STORAGE_KEY, DAYS_SYNC_KEY, DAYS_STORAGE_KEY, "robom:train-week:v1"];
  const kept = ["robom:last-provider", "robom:plan-day:v1", "robom:train-fit:v1", "robom:relevel:v1"];
  local.setItem(REST_STORAGE_KEY, JSON.stringify({ v: 1, dates: ["2026-12-13"], pushed: [] }));
  local.setItem(DAYS_SYNC_KEY, JSON.stringify({ v: 1, since: null, lines: { a: 1 }, gone: {} }));
  for (const key of [DAYS_STORAGE_KEY, "robom:train-week:v1", ...kept]) local.setItem(key, "1");

  await signOut();

  for (const key of gone) assert.equal(local.getItem(key), null, `로그아웃 뒤 남음: ${key}`);
  for (const key of kept) assert.equal(local.getItem(key), "1", `지우면 안 됨: ${key}`);
});

test("다른 계정으로 로그인: 로그아웃 없이 로그인이 풀린 뒤라도 앞사람 것을 먼저 지운다 · 같은 사람과 손님이 쓰던 것은 그대로", async () => {
  const { currentSession } = await import("../lib/auth/session.ts");
  const local = window.localStorage, OWNER = "robom:owner:v1";
  window.__robomAuthMock.signedIn = true;
  const { getAuthBackend } = await import("../lib/auth/backend.ts");
  const backend = await getAuthBackend();
  const as = async (id) => { backend.getUser = async () => ({ id, provider: "kakao" }); await currentSession(); };
  local.clear();
  // 손님이 쓰던 것 → 처음 로그인한 사람 것
  local.setItem(LOG_STORAGE_KEY, "손님 때 기록");
  await as("user-a");
  assert.equal(local.getItem(LOG_STORAGE_KEY), "손님 때 기록");
  assert.equal(local.getItem(OWNER), "user-a");
  // 같은 사람이 다시
  await as("user-a");
  assert.equal(local.getItem(LOG_STORAGE_KEY), "손님 때 기록");
  // 다른 사람: 사람에 딸린 것은 비우고, 새 로그인과 화면 취향은 남긴다
  for (const key of ["robom:ui:v1", "robom:plan:v2", "robom:days:v1"]) local.setItem(key, "앞사람");
  for (const key of ["robom-auth", "robom:theme:v1"]) local.setItem(key, "지금");
  let told = 0;
  window.addEventListener("robom:forget", () => { told += 1; });
  await as("user-b");
  for (const key of [LOG_STORAGE_KEY, "robom:ui:v1", "robom:plan:v2", "robom:days:v1"]) assert.equal(local.getItem(key), null, `앞사람 것이 남음: ${key}`);
  for (const key of ["robom-auth", "robom:theme:v1"]) assert.equal(local.getItem(key), "지금", `지우면 안 됨: ${key}`);
  assert.equal(local.getItem(OWNER), "user-b");
  assert.equal(told, 1, "열린 화면에 알림");
});
