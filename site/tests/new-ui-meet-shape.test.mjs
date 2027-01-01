// 새 화면(/m/) 모임의 자료 꼴 바꾸기와 네이버 지도 배율.
//   node --experimental-strip-types --test tests/new-ui-meet-shape.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const S = await import("../ui-src/meet-shape.js");
const N = await import("../ui-src/map-nv.js");
const same = (x) => x;

test("찾기 목록: 서버 번호를 잃지 않고, 모르는 때는 지어내지 않음", () => {
  const now = Date.UTC(2026, 11, 27);
  const r = { id: "r9", title: "동네 러너", kind: "dong", sd: "대구", gu: "중구", count: 143, at: now - 30 * 60_000, last: "내일 봐요" };
  assert.deepEqual(S.findRow(r, same, now), ["동네 러너", "동네", "대구", "중구", 143, 30, "내일 봐요", "r9"]);
  assert.equal(S.findRow({ ...r, at: 0 }, same, now)[5], null);
});

test("거리를 안 정한 정모에 NaN 이나 자유km 이 안 보임", () => {
  const h = S.freeKm("<b>자유km</b><i>NaNkm</i>");
  assert.ok(!/NaN|자유km/.test(h), h);
});

test("응원 수는 내 것을 빼고 넘김", () => {
  assert.equal(S.othersCheer(4, true), 3);
  assert.equal(S.othersCheer(0, false), 0);
  assert.equal(S.othersCheer(0, true), 0);
});

test("네이버 배율: 소수 배율은 정수 배율과 늘임으로, 못 그리는 배율은 null", () => {
  for (const z of [6, 9.4, 12.5, 15, 16.8]) {
    const q = N.naverZoom(z, 390, 700);
    assert.ok(Number.isInteger(q.n) && q.s >= 0.7 && q.s <= 1.42);
    assert.ok(q.w * q.s >= 390 && q.h * q.s >= 700);
    assert.ok(Math.abs(q.n + Math.log2(q.s) - z) < 1e-9);
  }
  assert.equal(N.naverZoom(5.9, 390, 700), null);
});

test("우리 지도의 자리와 위도, 경도가 서로 맞음", () => {
  const U = 2 ** 23, la = 35.827, lo = 128.617;
  const x = (lo + 180) / 360 * U, y = (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * U;
  const [a, b] = N.toLatLng(x, y, U);
  assert.ok(Math.abs(a - la) < 1e-9 && Math.abs(b - lo) < 1e-9);
});

/** 지도 부품을 흉내 낸 캔버스. */
const canvas = () => ({ isConnected: true, offsetWidth: 390, offsetLeft: 0, offsetTop: 0, style: {}, before() {}, closest: () => null });
const setup = (load) => {
  const calls = [], M9 = { U: 2 ** 23, draw: (cv, v, o) => calls.push(o.nv ? "naver" : "own"), need: () => false };
  globalThis.document = { createElement: () => ({ style: {}, remove() {} }) };
  globalThis.getComputedStyle = () => ({ position: "static" });
  let refused = () => {};
  const u = N.naverUnder(M9, { load, onRefused: (f) => { refused = f; } }, () => true);
  return { M9, calls, u, refuse: () => refused(), v: () => ({ x: 7e6, y: 3.3e6, z: 14.2, w: 390, h: 300 }) };
};
const maps = { LatLng: class {}, Size: class {}, Map: class { setZoom() {} setCenter() {} setSize() {} } };

test("네이버가 뜨면 바탕은 네이버, 안 뜨거나 거절되면 우리 지도", async () => {
  const a = setup(() => Promise.resolve(maps));
  a.M9.draw(canvas(), a.v());
  assert.deepEqual(a.calls, []);
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(a.calls, ["naver"]);
  a.refuse();
  assert.deepEqual(a.calls, ["naver", "own"]);
  const b = setup(() => Promise.reject(new Error("x")));
  b.M9.draw(canvas(), b.v());
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(b.calls, ["own"]);
});

test("네이버가 늦게 와서 다시 그릴 때, 부른 쪽이 그 위에 그리는 길과 표시도 다시 그린다(533)", async () => {
  const late = setup(() => new Promise((r) => setTimeout(() => r(maps), 5))), after = () => late.calls.push("길");
  late.M9.draw(canvas(), late.v(), { after });
  assert.deepEqual(late.calls, []); // 처음 한 번은 부른 쪽이 스스로 그린다
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(late.calls, ["naver", "길"]);
  late.refuse();
  assert.deepEqual(late.calls, ["naver", "길", "own", "길"]);
  const no = setup(() => Promise.reject(new Error("x")));
  no.M9.draw(canvas(), no.v(), { after: () => no.calls.push("길") });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(no.calls, ["own", "길"]);
  // 지도를 그린 뒤 그 위에 덧그리는 곳은 모두 after 로 넘긴다
  const at = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.equal(at("../ui-pc/js/pc241_fn.js").match(/M9\.draw\([^;]*?after:top/g).length, 3);
  assert.match(at("../ui/js/o90.js"), /M9\.draw\(e, V, \{ bare: 1, after: top \}\)/);
});

test("늘인 네이버 조각은 화면 화소 하나만큼 겹쳐 이음선이 없다(533)", () => {
  for (const s of [0.71, 0.758, 1.1, 1.3195, 1.41]) for (const dpr of [1, 1.5, 2, 2.625, 2.75, 3]) assert.ok(Math.abs((N.overlap(s, dpr) - 1) * 256 * s * dpr - 1) < 0.02, `${s} ${dpr}`);
  assert.equal(N.overlap(1, 2), 1); // 안 늘이면 그대로
  const css = readFileSync(new URL("../ui-src/real.css", import.meta.url), "utf8");
  assert.match(css, /\.nv9 img\{filter:none!important\}/);
  assert.match(css, /scale\(var\(--o,1\)\)/);
});

test("작은 칸과 화면에 없는 그림(공유 그림)은 우리 지도", () => {
  const a = setup(() => Promise.resolve(maps));
  a.M9.draw(canvas(), { ...a.v(), w: 96 });
  a.M9.draw({ ...canvas(), isConnected: false }, a.v());
  assert.deepEqual(a.calls, ["own", "own"]);
});

test("정모 지도는 내 위치가 아니라 동네 가운데에서 열림, 고른 코스 자리는 그대로", () => {
  const here = [37.5561, 126.9012], mid = [37.5639, 126.9084], spot = [37.5133, 127.1001];
  assert.deepEqual(S.openAt(here.slice(), here, mid), mid);
  assert.deepEqual(S.openAt(spot, here, mid), spot);
  const made = S.openAt(here, here, mid);
  made[0] = 0;
  assert.equal(mid[0], 37.5639, "지도를 밀어도 동네 가운데 값은 안 바뀜");
});
