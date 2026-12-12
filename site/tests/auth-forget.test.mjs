// 로그아웃하면 이 브라우저의 "사람에 딸린" 저장을 지운다(lib/auth/session.ts PERSON_KEYS · 방침 8번 표).
// 계산기 값(robom:tool:<도구>:v1) · 기기 훈련 기록(robom:log:v1) · 날짜별 블록 줄(robom:days:v1) · 멈춘 자리(robom:seq:v1)도.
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
const { KIT_SETUP_KEY } = await import("../components/kit/model.ts");
const { STRENGTH_RECENT_KEY } = await import("../components/kit/recent.ts");
const { PRIVACY } = await import("../data/legal.ts");

const TOOL_IDS = ["cadence", "calories", "fuel", "heart", "heat", "pace", "predict", "splits", "track", "training", "treadmill"];

test("로그아웃: 계산기 값 · 기기 훈련 기록 · 날짜별 블록 줄 · 멈춘 자리를 지우고, 사람과 상관없는 값은 남긴다", async () => {
  const local = window.localStorage;
  const gone = [...TOOL_IDS.map(toolStorageKey), LOG_STORAGE_KEY, DAYS_STORAGE_KEY, SEQ_STORAGE_KEY, KIT_SETUP_KEY, STRENGTH_RECENT_KEY];
  assert.deepEqual([KIT_SETUP_KEY, STRENGTH_RECENT_KEY], ["robom:strength:setup:v1", "robom:strength:recent:v1"]);
  assert.deepEqual([LOG_STORAGE_KEY, DAYS_STORAGE_KEY, SEQ_STORAGE_KEY], ["robom:log:v1", "robom:days:v1", "robom:seq:v1"]);
  assert.equal(toolStorageKey("heart"), "robom:tool:heart:v1");
  const kept = ["robom:last-provider", "robom:seq-sound", "robom:weather:v3:seoul"];
  for (const key of [...gone, ...kept]) local.setItem(key, "1");

  await signOut();

  for (const key of gone) assert.equal(local.getItem(key), null, `로그아웃 뒤 남음: ${key}`);
  for (const key of kept) assert.equal(local.getItem(key), "1", `지우면 안 됨: ${key}`);
});

test("방침 8번 표: 근력 두 칸(robom:strength:setup:v1 · robom:strength:recent:v1) = 이 기기에만 · 지우는 때", () => {
  const rows = JSON.stringify(PRIVACY);
  assert.match(rows, /\["robom:strength:setup:v1","[^"]*이 기기에만, 서버로 안 보냄","로그아웃하거나 사이트 데이터를 지울 때"\]/);
  assert.match(rows, /\["robom:strength:recent:v1","[^"]*이 기기에만, 서버로 안 보냄","3일이 지나거나 로그아웃하거나 사이트 데이터를 지울 때"\]/);
});
