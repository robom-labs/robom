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
const world = { calls: 0, answer: "ok", permission: "prompt", dongFiles: false, coords: { latitude: 37.566_789, longitude: 126.901_234 } };
const MAPO = { latitude: 37.566_789, longitude: 126.901_234 };
const GURO = { latitude: 37.4954, longitude: 126.8874 }; // 구로구 구로동 쪽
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
// 받은 주소를 모두 적는다(좌표가 주소에 들어가지 않는지). 시·군·구 경계 파일은 없음 → 가까운 구청 좌표로.
// 동 자료(19-D1 과 같은 모양의 고정 자료)는 world.dongFiles 가 켜져 있을 때만 준다(없으면 "구까지만").
const fetched = [];
const DONG_FIXTURES = { "/geo/dong/11530.json": "11530.json", "/geo/dong/11470.json": "11470.json", "/geo/dong/27110.json": "27110.json", "/geo/dongs-v1.json": "dongs-v1.subset.json" };
globalThis.fetch = async (url) => {
  fetched.push(String(url));
  const name = world.dongFiles ? DONG_FIXTURES[String(url)] : null;
  if (!name) return { ok: false, json: async () => null };
  const body = JSON.parse(await readFile(new URL(`./fixtures/dong/${name}`, import.meta.url), "utf8"));
  return { ok: true, json: async () => body };
};

const store = await import("../lib/region-store.ts");
const { readHereNow, readWhereNow, basePointOf } = await import("../lib/here.ts");
const dongData = await import("../lib/dong-data.ts");
const site = await import("../lib/loc-auto-site.ts");
const terms = await import("../lib/loc-terms.ts");
const keys = await import("../lib/region-keys.ts");

const reset = () => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.dispatchEvent(new Event("robom:forget"));
  Object.assign(world, { calls: 0, answer: "ok", permission: "prompt", dongFiles: false, coords: MAPO });
  dongData.resetDongData();
  window.sessionStorage.removeItem("robom:loc:view");
  site.setLocAutoServerOn(false); // 스위치 loc.auto 기본 = 꺼짐
};

test("처음 누르면 한 번 묻고, 같은 창에서 다시 누르면(다른 화면이라도) 묻지 않고 같은 점", async () => {
  reset();
  assert.equal(readHereNow().status, "idle", "누르기 전에는 묻지 않음");
  assert.equal(world.calls, 0);
  const first = await store.findMyRegion();
  assert.equal(world.calls, 1);
  assert.ok(first.ok);
  assert.deepEqual(first.point, { lat: 37.566789, lng: 126.901234 }, "화면에는 기기가 알려 준 점 그대로(말씀 535)");
  assert.equal(first.region.key, "서울 마포구");
  const saved = JSON.parse(window.sessionStorage.getItem(store.HERE_KEY));
  assert.equal(saved.lat, 37.567, "저장은 소수 셋째 자리(약 100m)로 줄임");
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

test("30분 안 점 다시 쓰기 전 허락 확인: granted = 다시 씀(묻지 않음) · denied = loc:here 점을 지우고 거절 흐름(위치 함수 0번 · 다시 안 씀)", async () => {
  reset();
  world.permission = "granted";
  await store.findMyRegion();
  assert.equal(world.calls, 1);
  const again = await store.findMyRegion();
  assert.ok(again.ok, "granted: 30분 안 점을 다시 씀");
  assert.equal(world.calls, 1, "granted: 다시 묻지 않음");
  // 그사이 브라우저에서 위치 허락을 끔 → 누르면 점을 지우고 묻지 않음(막혀 있으니 위치 함수 0번)
  world.permission = "denied";
  const off = await store.findMyRegion();
  assert.equal(off.ok, false);
  assert.equal(off.reason, "denied");
  assert.equal(world.calls, 1, "denied: 위치 함수를 부르지 않음");
  const raw = window.sessionStorage.getItem(store.HERE_KEY) ?? "";
  assert.doesNotMatch(raw, /lat|lng|37\.|126\./, "denied: loc:here 에 점이 남지 않음");
  assert.equal(readHereNow().status, "denied");
  assert.equal(readHereNow().point, null, "거기서 나온 점도 없음");
  assert.equal(readWhereNow().here, null, "지금 위치 동네 없음");
  // 다시 허락해도 저절로 그 점을 쓰지 않음(지워졌으니) · 거절 기억 → 다시 해 보기(fresh)만 묻는다
  world.permission = "granted";
  assert.equal((await store.findMyRegion()).ok, false, "지운 점을 다시 쓰지 않음");
  assert.equal(world.calls, 1);
});

test("허락이 막힘(change 이벤트)으로 바뀌면 바로 loc:here 를 지운다 · 이벤트 구독은 처음 누른 뒤에만", async () => {
  reset();
  const status = Object.assign(new EventTarget(), { state: "granted" });
  let queries = 0;
  const before = navigator.permissions;
  navigator.permissions = { query: async () => { queries += 1; return status; } };
  try {
    window.dispatchEvent(new Event("robom:forget")); // 구독을 새로(이 시험의 가짜 상태에)
    assert.equal(queries, 0, "누르기 전에는 허락도 묻지 않음");
    await store.findMyRegion();
    await new Promise((done) => setTimeout(done, 5));
    assert.ok(queries >= 1, "누른 뒤에 구독");
    assert.equal(readHereNow().status, "on");
    status.state = "denied";
    status.dispatchEvent(new Event("change"));
    assert.equal(window.sessionStorage.getItem(store.HERE_KEY), null, "change → loc:here 지움");
    assert.equal(readHereNow().status, "denied");
    assert.equal(readHereNow().point, null);
  } finally {
    navigator.permissions = before;
  }
});

// 새로 고침 · 다른 쪽 = 모듈을 새로 읽음(bootLoc 이 한 번 돈다). 같은 저장소 · 새 메모리.
const freshStore = (tag) => import(`../lib/region-store.ts?boot=${tag}`);
const tick = () => new Promise((done) => setTimeout(done, 5));
const savePoint = () => window.sessionStorage.setItem(store.HERE_KEY, JSON.stringify({ mode: "found", key: "서울 마포구", lat: 37.567, lng: 126.901, at: Date.now(), dong: null, near: [] }));
const countingPermissions = (status) => {
  const counter = { queries: 0 };
  navigator.permissions = { query: async () => { counter.queries += 1; return status; } };
  return counter;
};

test("새로 고침(boot) + 앞서 찾은 점 + 허락 막힘(denied) = 점을 바로 지움", async () => {
  reset();
  savePoint();
  const before = navigator.permissions;
  const counter = countingPermissions({ state: "denied" });
  try {
    const fresh = await freshStore("denied");
    assert.equal(fresh.readLocation().status, "on", "읽을 때는 기억한 점");
    await tick();
    assert.ok(counter.queries >= 1, "점이 있으면 허락을 한 번 봄");
    assert.equal(window.sessionStorage.getItem(store.HERE_KEY), null, "denied → loc:here 지움");
    assert.equal(fresh.readLocation().status, "denied");
    assert.equal(fresh.readHere(), null, "다시 쓰지 않음");
  } finally {
    navigator.permissions = before;
  }
});

test("새로 고침(boot) + 점 + granted = 그대로 · change 감시가 걸려 그 뒤 막으면 지움", async () => {
  reset();
  savePoint();
  const before = navigator.permissions;
  const status = Object.assign(new EventTarget(), { state: "granted" });
  countingPermissions(status);
  try {
    const fresh = await freshStore("granted");
    assert.equal(fresh.readLocation().status, "on");
    await tick();
    assert.notEqual(window.sessionStorage.getItem(store.HERE_KEY), null, "granted → 점 유지");
    assert.equal(fresh.readLocation().status, "on");
    status.state = "denied";
    status.dispatchEvent(new Event("change"));
    assert.equal(window.sessionStorage.getItem(store.HERE_KEY), null, "change denied → 지움");
    assert.equal(fresh.readLocation().status, "denied");
  } finally {
    navigator.permissions = before;
  }
});

test("새로 고침(boot) + 점 없음 = permissions.query 0번 · 위치 함수 0번(누르기 전 요청 0)", async () => {
  reset();
  const before = navigator.permissions;
  const counter = countingPermissions({ state: "granted" });
  try {
    const fresh = await freshStore("none");
    assert.equal(fresh.readLocation().status, "idle");
    await tick();
    assert.equal(counter.queries, 0, "허락도 묻지 않음");
    assert.equal(world.calls, 0, "위치도 묻지 않음");
  } finally {
    navigator.permissions = before;
  }
});

test("Permissions API 가 없는 브라우저: 지금처럼 30분 안 점을 다시 씀 · 묻다가 PERMISSION_DENIED 면 점을 지움", async () => {
  reset();
  const before = navigator.permissions;
  navigator.permissions = undefined;
  try {
    await store.findMyRegion();
    assert.equal(world.calls, 1);
    assert.ok((await store.findMyRegion()).ok, "API 없음: 다시 씀");
    assert.equal(world.calls, 1, "API 없음: 다시 묻지 않음");
    world.answer = "denied";
    const off = await store.findMyRegion({ fresh: true });
    assert.equal(off.reason, "denied");
    assert.equal(world.calls, 2);
    assert.doesNotMatch(window.sessionStorage.getItem(store.HERE_KEY) ?? "", /lat|lng/, "PERMISSION_DENIED → 점 지움");
    assert.equal(readHereNow().point, null);
  } finally {
    navigator.permissions = before;
  }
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

// ── 말씀 535: 내 위치를 정확하게 ──
/** 기기 흉내: plan = [[기다림 ms, 위도, 경도, 오차 m], …]. 첫 답은 getCurrentPosition, 나머지는 watchPosition 으로 온다. */
const withDevice = async (plan, run, { watch = true } = {}) => {
  const geo = navigator.geolocation, one = geo.getCurrentPosition, seen = { get: 0, watch: 0, options: [], cleared: 0 };
  const pos = ([, latitude, longitude, accuracy]) => ({ coords: { latitude, longitude, accuracy }, timestamp: Date.now() });
  const timers = [];
  geo.getCurrentPosition = (ok, fail, options) => { seen.get += 1; seen.options.push(options); timers.push(setTimeout(() => ok(pos(plan[0])), plan[0][0])); };
  geo.watchPosition = (ok) => { seen.watch += 1; if (watch) for (const step of plan.slice(1)) timers.push(setTimeout(() => ok(pos(step)), step[0])); return 7; };
  geo.clearWatch = () => { seen.cleared += 1; };
  const t0 = performance.now();
  try { return await run(seen, () => performance.now() - t0); } finally { timers.forEach(clearTimeout); geo.getCurrentPosition = one; delete geo.watchPosition; delete geo.clearWatch; }
};

test("정밀 위치로 새로 재고, 15m 안이면 바로 끝낸다(1초 안) · 여러 답이면 가장 좋은 것", async () => {
  reset();
  await withDevice([[5, 37.5271, 126.9327, 9]], async (seen, took) => {
    const found = await store.findMyRegion({ fresh: true });
    assert.deepEqual(found.point, { lat: 37.5271, lng: 126.9327, acc: 9 });
    assert.ok(took() < 1000, `${took()}ms`);
    assert.equal(seen.options[0].enableHighAccuracy, true);
    assert.equal(seen.options[0].maximumAge, 0, "옛 자리를 돌려받지 않음");
    assert.equal(seen.watch, 0, "좋은 답이면 더 재지 않음");
  });
  await withDevice([[5, 37.529, 126.9327, 200], [20, 37.5275, 126.9327, 40], [40, 37.5271, 126.9327, 8]], async (seen, took) => {
    const found = await store.findMyRegion({ fresh: true });
    assert.deepEqual(found.point, { lat: 37.5271, lng: 126.9327, acc: 8 }, "200m → 40m → 8m 가운데 8m");
    assert.ok(took() < 1000);
    assert.equal(seen.cleared, seen.watch, "다 재면 기기 위치를 끈다");
  });
});

test("끝까지 나쁘면 8초에 가장 좋은 것과 그 오차를 준다", async () => {
  reset();
  await withDevice([[5, 37.528, 126.9327, 180], [20, 37.5278, 126.9327, 90], [40, 37.5272, 126.9327, 120]], async (_, took) => {
    const found = await store.findMyRegion({ fresh: true });
    assert.deepEqual(found.point, { lat: 37.5278, lng: 126.9327, acc: 90 });
    assert.ok(took() > 7000 && took() < 9500, `${took()}ms`);
  });
});

test("다시 누르면 늘 새 자리 · 같은 구 안에서 옮겨도 · 저장소에는 약 100m 로 줄인 점만", async () => {
  reset();
  const at = (lat) => withDevice([[5, lat, 126.932789, 8]], () => store.findMyRegion({ fresh: true }));
  assert.equal((await at(37.527123)).point.lat, 37.527123);
  store.setHome(store.readHere().key, null, "here");
  assert.equal(readWhereNow().fromHere, true, "잰 동네로 고정해도 기준은 내 자리(구청이 아님)");
  assert.equal(readHereNow().point.lat, 37.527123);
  assert.equal((await at(37.527456)).point.lat, 37.527456, "33m 옮긴 자리");
  assert.equal(readHereNow().point.lat, 37.527456);
  const all = [window.localStorage, window.sessionStorage].flatMap((s) => [...Array(s.length).keys()].map((i) => s.getItem(s.key(i)))).join();
  assert.doesNotMatch(all, /37\.527\d|126\.932\d|126\.933\d/, "정확한 점은 화면의 메모리에만");
  // 새로 고침: 줄인 점만 남고, 그만큼 어긋날 수 있다고 알린다(정확한 척하지 않음)
  const fresh = await import("../lib/region-store.ts?boot=535");
  assert.deepEqual(fresh.readHerePoint(), { lat: 37.527, lng: 126.933, acc: 100 });
});

test("고른 동네와 잰 자리는 따로 · 다른 동네를 고르면 잰 점은 잊는다 · 거절해도 고른 동네 그대로", async () => {
  reset();
  store.setHome("서울 영등포구");
  await withDevice([[5, 37.515321, 127.073187, 8]], () => store.findMyRegion({ fresh: true }));
  assert.deepEqual(store.readHerePoint(), { lat: 37.515321, lng: 127.073187, acc: 8 }, "점은 실제 자리");
  assert.equal(window.localStorage.getItem("robom:region:v1"), "서울 영등포구", "고른 동네는 그대로");
  store.dropHere();
  assert.equal(store.readHerePoint(), null);
  assert.equal(readHereNow().point, null);
  assert.equal(window.localStorage.getItem("robom:region:v1"), "서울 영등포구");
});

test("동네만 고르면 내 자리는 없다(구청을 내 위치라고 하지 않음)", () => {
  reset();
  store.setHome("서울 영등포구");
  assert.equal(readHereNow().point, null);
  assert.equal(readWhereNow().fromHere, false);
});

// ── ⑲ 19-F1: 동 · 내 동네 고정 · 기준점 4단 · 여행 칩 · 처음 온 사람 · 좌표 0 ──
// 동 · 조용히 찾기는 스위치 loc.auto 가 켜졌을 때만(기본 꺼짐 = 예전 동작: 누를 때만 · 시·군·구까지).
const COORD = /\b(3[3-8]\.\d{2,}|12[4-9]\.\d{2,}|13[01]\.\d{2,})/; // 한국 위도·경도 꼴 숫자
const storedText = () => JSON.stringify({ ...Object.fromEntries([...Array(window.localStorage.length).keys()].map((i) => [window.localStorage.key(i), window.localStorage.getItem(window.localStorage.key(i))])) });

test("스위치 켜짐 + 동 자료가 있으면: 구 → 그 구의 동 파일 하나 → 동 + 같은 구의 옆 동 4(가까운 순) · 주소에는 동네 코드만", async () => {
  reset();
  site.setLocAutoServerOn(true);
  Object.assign(world, { dongFiles: true, coords: GURO });
  fetched.length = 0;
  const found = await store.findMyRegion();
  assert.ok(found.ok);
  assert.equal(found.region.key, "서울 구로구");
  assert.equal(found.dong?.name, "구로동");
  assert.equal(found.near.length, 4);
  assert.ok(!found.near.some((dong) => dong.id === found.dong.id), "옆 동에 자기 동 없음");
  assert.equal(found.near[0].name, "가리봉동", "가장 가까운 옆 동이 먼저");
  // 위치를 찾을 때 받는 파일 2개까지: 시·군·구 경계(이 쪽에서 처음 한 번 — 앞 시험이 이미 받음) · 그 구의 동 경계 하나.
  assert.ok(fetched.length <= 2 && fetched.includes("/geo/dong/11530.json") && fetched.every((url) => url === "/geo/region-shapes-v1.json" || url === "/geo/dong/11530.json"), `받은 파일: ${fetched}`);
  assert.ok(fetched.every((url) => !COORD.test(url)), "주소에 좌표 0");
  const here = readHereNow();
  assert.equal(here.dong?.name, "구로동");
  assert.equal(here.near.length, 4);
  assert.ok(!COORD.test(storedText()), "localStorage 에 좌표 0");
});

test("스위치 켜짐이어도 동 자료가 없으면 구까지만(동을 지어내지 않음) · 근처 칩 0", async () => {
  reset();
  site.setLocAutoServerOn(true);
  world.coords = GURO;
  const found = await store.findMyRegion();
  assert.ok(found.ok);
  assert.equal(found.region.key, "서울 구로구");
  assert.equal(found.dong, null);
  assert.deepEqual(found.near, []);
  assert.equal(readHereNow().dong, null);
});

test("스위치 꺼짐(기본) = 예전 동작: 동 파일 0 · 동 0 · 동 저장 키 0 · 쓰는 키는 KEYS_WHEN_OFF 안", async () => {
  reset();
  Object.assign(world, { dongFiles: true, coords: GURO });
  fetched.length = 0;
  const found = await store.findMyRegion();
  assert.ok(found.ok);
  assert.equal(found.region.key, "서울 구로구");
  assert.equal(found.dong, null, "동을 찾지 않음");
  assert.deepEqual(found.near, []);
  assert.ok(!fetched.some((url) => url.startsWith("/geo/dong")), `동 파일을 받지 않음: ${fetched}`);
  store.setHome("서울 구로구", { id: "1153052000", name: "구로동" });
  assert.equal(window.localStorage.getItem("robom:region:v1"), "서울 구로구");
  assert.equal(window.localStorage.getItem(keys.HOME_DONG_KEY), null, "동 저장 키 0");
  assert.equal(store.readHome()?.dong, null);
  assert.equal(readHereNow().dong, null);
  assert.deepEqual(readHereNow().near, []);
  // 켜져 있을 때 남은 동 키가 있어도 꺼짐이면 보이지 않음
  window.localStorage.setItem(keys.HOME_DONG_KEY, JSON.stringify({ key: "서울 구로구", id: "1153052000", name: "구로동" }));
  assert.equal(store.readHome()?.dong, null);
  window.localStorage.removeItem(keys.HOME_DONG_KEY);
  store.setView("here");
  store.setView("home");
  store.stopLocating();
  const off = new Set(keys.KEYS_WHEN_OFF.map((item) => item.key));
  const used = [...[...Array(window.localStorage.length).keys()].map((i) => window.localStorage.key(i)), ...[...Array(window.sessionStorage.length).keys()].map((i) => window.sessionStorage.key(i))];
  assert.deepEqual(used.filter((key) => !off.has(key)), [], "꺼짐에서 쓴 키는 KEYS_WHEN_OFF 안");
  for (const item of keys.KEYS_WHEN_ON_ONLY) assert.equal(window[`${item.storage}Storage`].getItem(item.key), null, `${item.key} 0`);
});

test("내 동네 고정([맞아요]) = 시·군·구 열쇠 + 동 id·이름만(좌표 없음, 스위치 켜짐) · 같은 구를 다시 고르면 동은 그대로", async () => {
  reset();
  site.setLocAutoServerOn(true);
  store.setHome("서울 구로구", { id: "1153052000", name: "구로동" });
  assert.equal(window.localStorage.getItem("robom:region:v1"), "서울 구로구");
  assert.deepEqual(JSON.parse(window.localStorage.getItem("robom:region:dong:v1")), { key: "서울 구로구", id: "1153052000", name: "구로동" });
  assert.ok(!COORD.test(storedText()), "좌표 0");
  store.setRegion("서울 구로구");
  assert.equal(store.readHome()?.dong?.name, "구로동", "같은 구 → 동 그대로");
  store.setRegion("서울 양천구");
  assert.equal(store.readHome()?.dong, null, "다른 구 → 동 지움");
  store.setHome("없는 동네");
  assert.equal(store.readHome()?.region.key, "서울 양천구", "없는 열쇠는 무시");
  const all = [...keys.KEYS_WHEN_OFF, ...keys.KEYS_WHEN_ON_ONLY].map((item) => item.key);
  assert.equal(all.length, new Set(all).size);
  assert.ok([...all, ...keys.LOC_OLD_KEYS].every((key) => key.startsWith("robom:region:") || key.startsWith("robom:loc:")), "모든 저장 열쇠가 로그아웃 때 지워지는 이름");
});

test("기준점 4단(스위치 켜짐): 지금 위치로 보기 → 내 동의 가운데 → 시·군·구 가운데 → 없음", async () => {
  reset();
  site.setLocAutoServerOn(true);
  assert.equal(basePointOf(readWhereNow(), null), null, "④ 아무것도 없으면 기준 없음");
  store.setHome("서울 구로구");
  let base = basePointOf(readWhereNow(), readHereNow().point);
  assert.deepEqual([base.level, base.lat, base.lng], ["region", 37.495, 126.888], "③ 동이 없으면 시·군·구 가운데");
  store.setHome("서울 구로구", { id: "1153072000", name: "고척동" });
  base = basePointOf(readWhereNow(), null);
  assert.equal(base.level, "region", "동 자료를 받기 전에는 시·군·구 가운데(지어내지 않음)");
  world.dongFiles = true;
  await dongData.loadDongShapes("서울 구로구");
  base = basePointOf(readWhereNow(), null);
  assert.deepEqual([base.level, base.lat, base.lng], ["dong", 37.5011, 126.8613], "② 내 동(고척동)의 가운데");
  // 여행: 지금 위치가 마포구 → 내 동네(구로구)는 그대로, 여행 칩(away). [여기로 보기]를 눌러야 지금 위치 기준.
  world.coords = MAPO;
  await store.findMyRegion();
  let where = readWhereNow();
  assert.equal(where.away, true, "고정한 구 ≠ 지금 구 → 여행 칩");
  assert.equal(where.shown.region.key, "서울 구로구", "누르기 전엔 내 동네 그대로");
  assert.equal(basePointOf(where, readHereNow().point).level, "dong");
  store.setView("here");
  where = readWhereNow();
  assert.equal(where.shown.region.key, "서울 마포구");
  assert.equal(where.fromHere, true);
  assert.equal(window.localStorage.getItem("robom:region:v1"), "서울 구로구", "이 탭에서만 — 내 동네는 그대로");
  base = basePointOf(where, readHereNow().point);
  assert.deepEqual([base.level, base.lat, base.lng], ["here", 37.566789, 126.901234], "① 지금 위치로 보는 중이면 기기가 알려 준 그 점");
  store.setView("home");
  assert.equal(readWhereNow().shown.region.key, "서울 구로구", "[내 동네로] 한 번에");
  store.setView("nation");
  assert.equal(readWhereNow().shown, null, "전국으로 보기");
  assert.equal(basePointOf(readWhereNow(), null), null);
});

test("내 동네가 없고 지금 위치를 찾았으면 그 동네로 보인다(처음 온 사람) · 고르면 고정", async () => {
  reset();
  world.coords = GURO;
  await store.findMyRegion();
  const where = readWhereNow();
  assert.equal(where.home, null);
  assert.equal(where.shown.region.key, "서울 구로구");
  assert.equal(where.fromHere, true);
  assert.equal(where.away, false);
  assert.equal(window.localStorage.getItem("robom:region:v1"), null, "[맞아요] 전에는 고정하지 않음");
});

test("처음 온 사람: 스위치 꺼짐 · 위치 약관 기록 없음 = 자동 찾기 0번(브라우저 허락이 있어도)", async () => {
  reset();
  world.permission = "granted";
  terms.acceptLocTerms();
  const offSwitch = await import("../lib/region-store.ts?auto-switch-off");
  assert.equal(await offSwitch.autoLocateOnce(), null);
  assert.equal(world.calls, 0, "스위치 꺼짐 → 0번");
  assert.equal(window.sessionStorage.getItem(keys.AUTO_KEY), null);
  reset();
  site.setLocAutoServerOn(true);
  world.permission = "granted";
  const noTerms = await import("../lib/region-store.ts?auto-no-terms");
  assert.equal(terms.hasLocTerms(), false);
  assert.equal(await noTerms.autoLocateOnce(), null);
  assert.equal(world.calls, 0, "약관 기록 없음 → 0번(허락만으로는 아님)");
  window.localStorage.setItem(keys.LOC_TERMS_KEY, JSON.stringify({ v: "2025-01-v0", at: 1 }));
  assert.equal(terms.hasLocTerms(), false, "옛 판 기록은 없는 것");
  assert.equal(await noTerms.autoLocateOnce(), null);
  assert.equal(world.calls, 0);
});

test("처음 온 사람(스위치 켜짐 + 위치 약관 기록): 허락이 이미 있을 때만 조용히 한 번 · prompt 0번 · 이 탭에서 30분에 한 번 이하", async () => {
  reset();
  site.setLocAutoServerOn(true);
  terms.acceptLocTerms();
  world.coords = GURO;
  const fresh = await import("../lib/region-store.ts?auto-prompt");
  assert.equal(await fresh.autoLocateOnce(), null);
  assert.equal(world.calls, 0, "prompt → 묻지 않음");
  reset();
  site.setLocAutoServerOn(true);
  terms.acceptLocTerms();
  assert.equal(JSON.parse(window.localStorage.getItem(keys.LOC_TERMS_KEY)).v, terms.LOC_TERMS_VERSION);
  world.permission = "granted";
  const granted = await import("../lib/region-store.ts?auto-granted");
  const found = await granted.autoLocateOnce();
  assert.ok(found?.ok);
  assert.equal(world.calls, 1, "granted → 조용히 1번");
  assert.equal(await granted.autoLocateOnce(), null, "같은 쪽에서 두 번째는 없음");
  // 새 쪽(같은 탭): 찾은 점이 30분 안이면 묻지 않음
  const next = await import("../lib/region-store.ts?auto-next-page");
  assert.equal(await next.autoLocateOnce(), null);
  assert.equal(world.calls, 1);
  // 점이 지나도 30분 안에 한 번 물었으면 다시 묻지 않음
  window.sessionStorage.removeItem(store.HERE_KEY);
  const later = await import("../lib/region-store.ts?auto-later");
  assert.equal(await later.autoLocateOnce(), null);
  assert.equal(world.calls, 1, "탭 하나에서 30분에 1번 이하");
  const after = await import("../lib/region-store.ts?auto-after");
  assert.ok((await after.autoLocateOnce(Date.now() + store.HERE_TTL_MS + 1))?.ok, "30분 뒤에는 다시 한 번");
  assert.equal(world.calls, 2);
  // 거절 · "위치 쓰지 않기" 기록이 있으면 조르지 않음
  reset();
  site.setLocAutoServerOn(true);
  terms.acceptLocTerms();
  world.permission = "granted";
  window.localStorage.setItem("robom:loc:v3", JSON.stringify({ mode: "off", at: Date.now() }));
  const off = await import("../lib/region-store.ts?auto-off");
  assert.equal(await off.autoLocateOnce(), null);
  assert.equal(world.calls, 0);
});

test("옛 기록 옮기기: v2 '찾은 동네 이름' = 내 동네(고른 게 없을 때만) · 끄기는 v3", async () => {
  reset();
  window.localStorage.setItem("robom:loc:v2", JSON.stringify({ mode: "found", key: "부산 해운대구", at: 1 }));
  const moved = await import("../lib/region-store.ts?migrate-found");
  assert.equal(moved.readHome()?.region.key, "부산 해운대구");
  assert.equal(window.localStorage.getItem("robom:loc:v2"), null);
  reset();
  window.localStorage.setItem("robom:loc:v2", JSON.stringify({ mode: "off", at: 5 }));
  const off = await import("../lib/region-store.ts?migrate-off");
  assert.equal(off.readLocation().status, "off");
  assert.equal(JSON.parse(window.localStorage.getItem("robom:loc:v3")).mode, "off");
});

test("규칙: 좌표를 서버로 보내는 길 0 — 동네 · 위치 lib 와 동네 부품에 fetch(…좌표) · URL 좌표 · 저장 좌표 없음", async () => {
  const files = ["lib/region-store.ts", "lib/here.ts", "lib/dong-data.ts", "components/region/RegionPicker.tsx", "components/region/RegionSheet.tsx", "components/region/RegionChip.tsx", "components/shell/RegionPill.tsx"];
  for (const path of files) {
    const text = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    for (const call of text.matchAll(/fetch\(([^)]*)\)/g)) assert.doesNotMatch(call[1], /lat|lng|point|coords/, `${path}: fetch 주소에 좌표 없음 (${call[1]})`);
    assert.doesNotMatch(text, /[?&](lat|lng|lon|x|y)=/, `${path}: 주소 쿼리에 좌표 없음`);
    assert.doesNotMatch(text, /localStorage\.setItem\([^)]*(lat|lng|point)/, `${path}: localStorage 에 좌표 없음`);
    assert.doesNotMatch(text, /\.rpc\(|supabase/i, `${path}: 서버 호출 없음`);
  }
});
