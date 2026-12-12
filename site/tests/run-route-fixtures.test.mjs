// 시험 길 60개(tests/fixtures/run-routes.v1.json · scripts/make-route-fixtures.mjs · WORK_PACKAGES_V2 9-6 20-D1 ①) 점검.
// 20-P1(lib/runcard) · 앱 시험 · 시안 그림이 믿고 쓰도록: 코드와 파일이 같음 · 앱 점 모양 · 공개 장소에서 출발/도착 · 갈래 수 · 시·군·구.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildFixtures, haversine, serialize } from "../scripts/make-route-fixtures.mjs";

const text = await readFile(new URL("./fixtures/run-routes.v1.json", import.meta.url), "utf8");
const data = JSON.parse(text);
const ROUTES = data.routes;
const PLACES = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8")).places;
const VENUES = JSON.parse(await readFile(new URL("../data/race-venues.json", import.meta.url), "utf8"));
const SHAPES = JSON.parse(await readFile(new URL("../public/geo/region-shapes-v1.json", import.meta.url), "utf8"));

test("파일 = 만드는 코드 그대로(씨앗 고정 · 두 번 만들어도 같음)", () => {
  // regions 는 시·군·구 경계 파일(public/geo/region-shapes-v1.json — 19-D1 이 다시 만들 수 있음)로 세는 값이라 여기선 빼고 견줌.
  // 경계가 바뀌면 node scripts/make-route-fixtures.mjs 로 다시 만들면 돼요(점은 그대로).
  const strip = (all) => ({ ...all, routes: all.routes.map((route) => Object.fromEntries(Object.entries(route).filter(([key]) => key !== "regions"))) });
  const once = buildFixtures();
  assert.deepEqual(strip(once), strip(data));
  assert.equal(serialize(once), serialize(buildFixtures()));
});

test("60개 · 이름 겹침 없음 · 갈래마다 개수", () => {
  assert.equal(ROUTES.length, 60);
  assert.equal(data.count, 60);
  assert.equal(new Set(ROUTES.map((route) => route.id)).size, 60);
  const count = {};
  for (const route of ROUTES) count[route.category] = (count[route.category] ?? 0) + 1;
  assert.deepEqual(count, { short: 6, outback: 6, track: 6, loop: 6, line: 5, long: 5, jitter: 5, pause: 4, gap: 4, pace: 4, border: 4, raceday: 3, elevation: 2 });
  for (const route of ROUTES) {
    assert.equal(route.synthetic, true, route.id);
    assert.ok(route.intent.length > 0, route.id);
  }
});

test("점 모양 = 앱 ActivityRoutePoint {lat, lon, t} (높이 시험 길만 ele) · 2~1000점 · 소수 다섯째 · t 는 늘기만", () => {
  for (const route of ROUTES) {
    const pts = route.routePoints;
    assert.ok(pts.length >= 2 && pts.length <= 1000, `${route.id}: ${pts.length}점`);
    const allowEle = route.category === "elevation";
    assert.equal(route.facts.hasEle, allowEle, route.id);
    let prevT = -1;
    for (const p of pts) {
      assert.deepEqual(Object.keys(p), allowEle ? ["lat", "lon", "t", "ele"] : ["lat", "lon", "t"], route.id);
      assert.ok(p.lat > 33 && p.lat < 39 && p.lon > 124 && p.lon < 132, `${route.id}: 한국 밖`);
      assert.equal(Math.round(p.lat * 1e5) / 1e5, p.lat);
      assert.equal(Math.round(p.lon * 1e5) / 1e5, p.lon);
      assert.ok(Number.isInteger(p.t) && p.t >= prevT, `${route.id}: t`);
      prevT = p.t;
    }
    assert.equal(pts[0].t, 0, route.id);
    // t = 첫 점부터 센 초(앱과 같음). GPS 가 늦게 잡힌 길만 세션 시간이 더 김
    if (route.id === "rt46-gap-late-start") assert.ok(route.elapsedSec - pts.at(-1).t > 60, route.id);
    else assert.ok(route.elapsedSec >= pts.at(-1).t && route.elapsedSec - pts.at(-1).t <= route.facts.maxGapSec, route.id); // 마지막 GPS 점이 솎여 빠질 수 있음
    assert.ok(route.movingSec <= route.elapsedSec, route.id);
    assert.equal(route.timezoneId, "Asia/Seoul");
    assert.equal(Date.parse(route.completedAt) - Date.parse(route.startedAt), route.elapsedSec * 1000, route.id);
  }
});

test("출발 · 도착 = 공개 장소(공원 · 강변 · 운동장 · 대회 출발 장소) — 집 · 주소에서 시작/끝 없음", () => {
  const known = (ref) => (ref.startsWith("venue:") ? VENUES[ref.slice(6)] : PLACES.find((place) => place.id === ref));
  for (const route of ROUTES) {
    for (const place of [route.startPlace, route.endPlace]) {
      const src = known(place.ref);
      assert.ok(src, `${route.id}: ${place.ref}`);
      assert.equal(place.lat, src.lat);
      assert.equal(place.lon, src.lng);
    }
    const first = route.routePoints[0], last = route.routePoints.at(-1);
    // 늦게 잡힌 GPS(rt46)만 첫 점이 출발에서 350m 지나서 — 그래도 공개 장소의 길 위
    assert.ok(haversine(first, route.startPlace) < (route.id === "rt46-gap-late-start" ? 500 : 250), `${route.id}: 첫 점`);
    assert.ok(Math.min(haversine(last, route.endPlace), haversine(last, route.startPlace)) < 250, `${route.id}: 끝 점`);
  }
});

test("길이 · 사실 칸이 점과 맞음 · 1km 미만 = 짧은 길 갈래 안에만", () => {
  for (const route of ROUTES) {
    let m = 0, gap = 0;
    for (let i = 1; i < route.routePoints.length; i += 1) {
      const g = haversine(route.routePoints[i - 1], route.routePoints[i]);
      m += g; gap = Math.max(gap, g);
    }
    assert.equal(route.facts.lengthM, Math.round(m), route.id);
    assert.equal(route.facts.maxGapM, Math.round(gap), route.id);
    assert.equal(route.distanceKm, Math.round(m / 10) / 100, route.id);
    assert.equal(route.facts.under1km, m < 1000, route.id);
    if (route.facts.under1km) assert.ok(["short", "track"].includes(route.category), route.id);
    const splitSum = route.splits.reduce((sum, split) => sum + split.seconds, 0);
    assert.ok(Math.abs(splitSum - route.routePoints.at(-1).t) <= route.splits.length + 1, `${route.id}: 구간 합`);
  }
  const short = ROUTES.filter((route) => route.category === "short");
  assert.deepEqual(short.map((route) => route.facts.under1km), [true, true, true, true, false, false], "1km 아래 4 · 위 2(경계 양쪽)");
  const gaps = Object.fromEntries(ROUTES.filter((route) => route.category === "gap").map((route) => [route.id, route.facts.maxGapM]));
  assert.ok(gaps["rt44-gap-underpass-150m"] >= 120 && gaps["rt45-gap-tunnel-900m"] >= 800 && gaps["rt47-gap-lost-end"] >= 200, JSON.stringify(gaps));
  assert.ok(ROUTES.find((route) => route.id === "rt16-track-25laps").facts.pointCount < 1000, "1000점 넘어 반으로 줄인 기록");
  assert.ok(ROUTES.find((route) => route.id === "rt33-long-full").distanceKm > 42);
});

test("시·군·구: 경계 자료에 있는 열쇠만 · 넘기 갈래는 2곳 이상 · 대회 날 길은 대회 시·군·구에서 출발", () => {
  const keys = new Set(Object.keys(SHAPES.shapes));
  for (const route of ROUTES) {
    assert.ok(route.regions.length >= 1, route.id);
    for (const key of route.regions) assert.ok(keys.has(key), `${route.id}: ${key}`);
  }
  for (const route of ROUTES.filter((item) => item.category === "border")) assert.ok(route.regions.length >= 2, route.id);
  assert.equal(ROUTES.find((route) => route.id === "rt56-raceday-seongnam-10k").regions[0], "경기 성남시");
  assert.equal(ROUTES.find((route) => route.id === "rt57-raceday-bamseom-half").regions[0], "서울 마포구");
});
