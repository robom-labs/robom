// v2 틀: 위치 한 창구(useHere · lib/region-store findMyRegion) — 이 창(sessionStorage)에 찾은 점·거절을 기억해
// 같은 창의 다른 화면이 다시 묻지 않는지. 진짜 브라우저 확인(두 화면 → 위치 요청 1번)은 scripts/e2e-page-frame.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

// 가짜 창: 위치 함수 부름을 센다. answer = "ok" | "denied", permission = Permissions API 값.
const world = { calls: 0, answer: "ok", permission: "prompt", coords: { latitude: 37.566_789, longitude: 126.901_234 } };
const target = new EventTarget();
globalThis.window = Object.assign(target, {
  localStorage: new MemoryStorage(),
  sessionStorage: new MemoryStorage(),
  dispatchEvent: target.dispatchEvent.bind(target),
  addEventListener: target.addEventListener.bind(target),
  removeEventListener: target.removeEventListener.bind(target),
});
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    geolocation: {
      getCurrentPosition(ok, fail) {
        world.calls += 1;
        setTimeout(() => (world.answer === "denied" ? fail({ code: 1, PERMISSION_DENIED: 1 }) : ok({ coords: world.coords, timestamp: Date.now() })), 1);
      },
    },
    permissions: { query: async () => ({ state: world.permission }) },
  },
});
globalThis.fetch = async () => ({ ok: false, json: async () => null }); // 경계 파일 없음 → 가까운 구청 좌표로

const store = await import("../lib/region-store.ts");
const { readHereNow } = await import("../lib/here.ts");

const reset = () => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.dispatchEvent(new Event("robom:forget"));
  Object.assign(world, { calls: 0, answer: "ok", permission: "prompt" });
};

test("처음 누르면 한 번 묻고, 같은 창에서 다시 누르면(다른 화면이라도) 묻지 않고 같은 점", async () => {
  reset();
  assert.equal(readHereNow().status, "idle", "누르기 전에는 묻지 않음");
  assert.equal(world.calls, 0);
  const first = await store.findMyRegion();
  assert.equal(world.calls, 1);
  assert.ok(first.ok);
  assert.deepEqual(first.point, { lat: 37.567, lng: 126.901 }, "소수 셋째 자리(약 100m)로 줄임");
  assert.equal(first.region.key, "서울 마포구");
  const saved = JSON.parse(window.sessionStorage.getItem(store.HERE_KEY));
  assert.equal(saved.lat, 37.567);
  assert.equal(saved.lng, 126.901);
  assert.equal(window.localStorage.getItem(store.HERE_KEY), null, "점은 이 창(sessionStorage)에만 — 탭을 닫으면 잊음");
  const second = await store.findMyRegion();
  assert.equal(world.calls, 1, "두 번째는 묻지 않음");
  assert.deepEqual(second.point, first.point);
  const here = readHereNow();
  assert.equal(here.status, "on");
  assert.deepEqual(here.point, first.point);
  assert.equal(here.region?.key, "서울 마포구");
});

test("다시 찾기(fresh)는 기억을 건너뛰고 새로 묻는다", async () => {
  reset();
  await store.findMyRegion();
  await store.findMyRegion({ fresh: true });
  assert.equal(world.calls, 2);
});

test("30분이 지난 점은 쓰지 않는다(다음에 누르면 다시 묻는다)", async () => {
  reset();
  await store.findMyRegion();
  const saved = JSON.parse(window.sessionStorage.getItem(store.HERE_KEY));
  window.sessionStorage.setItem(store.HERE_KEY, JSON.stringify({ ...saved, at: Date.now() - store.HERE_TTL_MS - 1 }));
  assert.equal(store.readHere(), null);
  await store.findMyRegion();
  assert.equal(world.calls, 2);
});

test("거절하면 이 창에서는 다시 조르지 않는다 · '다시 해 보기'(fresh)만 다시 묻는다", async () => {
  reset();
  world.answer = "denied";
  const first = await store.findMyRegion();
  assert.deepEqual(first, { ok: false, reason: "denied" });
  const again = await store.findMyRegion();
  assert.deepEqual(again, { ok: false, reason: "denied" });
  assert.equal(world.calls, 1, "거절 뒤 다시 누르면 묻지 않음");
  assert.equal(readHereNow().status, "denied");
  await store.findMyRegion({ fresh: true });
  assert.equal(world.calls, 2);
});

test("브라우저가 이미 막아 두었으면(Permissions API denied) 위치 함수를 부르지 않는다", async () => {
  reset();
  world.permission = "denied";
  const result = await store.findMyRegion();
  assert.deepEqual(result, { ok: false, reason: "denied" });
  assert.equal(world.calls, 0);
});

test("위치 쓰지 않기 · 로그아웃(robom:forget) 하면 이 창의 점을 잊는다", async () => {
  reset();
  await store.findMyRegion();
  store.stopLocating();
  assert.equal(window.sessionStorage.getItem(store.HERE_KEY), null);
  assert.equal(readHereNow().point, null);
  await store.findMyRegion();
  assert.equal(world.calls, 2);
  // 로그아웃: forgetThisBrowser 가 "robom:loc:" 로 시작하는 저장을 지우고 robom:forget 을 쏜다.
  assert.ok(store.HERE_KEY.startsWith("robom:loc:"));
  window.sessionStorage.removeItem(store.HERE_KEY);
  window.dispatchEvent(new Event("robom:forget"));
  assert.equal(readHereNow().status, "idle");
  assert.equal(readHereNow().point, null);
  const session = await readFile(new URL("../lib/auth/session.ts", import.meta.url), "utf8");
  assert.match(session, /"robom:loc:"/, "로그아웃이 robom:loc: 저장을 지움");
  assert.match(session, /robom:forget/, "로그아웃이 메모리도 지우라고 알림");
});

test("위치 함수(getCurrentPosition)를 부르는 곳은 region-store 하나(화면 쪽 사본 없음)", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const site = fileURLToPath(new URL("..", import.meta.url));
  const hits = [];
  const walk = (dir) => {
    for (const entry of readdirSync(join(site, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(rel);
      else if (/\.(tsx?|mjs|js)$/.test(entry.name) && readFileSync(join(site, rel), "utf8").includes("getCurrentPosition(")) hits.push(rel);
    }
  };
  for (const dir of ["app", "components", "lib"]) walk(dir);
  assert.deepEqual(hits, ["lib/region-store.ts"]);
});
