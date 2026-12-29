// 장소 코스 선(data/places-courses.json, OpenStreetMap · ODbL, 두루누비 · 한국관광공사): 선마다 검수 기준을 지키는지 본다.
// 실내 트랙을 뺀 모든 장소에 선이 있어야 한다(선 있는 곳·없는 곳이 섞이지 않게).
// 장소에서 300m 안으로 지나감 · 이웃한 점 60m 이하 · km = 하버사인 합 · 종류에 맞는 길이 · 점 400개 미만 · 한 바퀴 표시 = 시작·끝 50m 안.
// 그리고 출처 쪽(/places/photo-credits/)에 OSM·ODbL 출처가 있다. 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드를 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const data = JSON.parse(await readFile(new URL("../data/places-courses.json", import.meta.url), "utf8"));
const { places } = JSON.parse(await readFile(new URL("../data/places.json", import.meta.url), "utf8"));
const byId = new Map(places.map((place) => [place.id, place]));
const entries = Object.entries(data.courses);

const R = 6_371_008.8;
const rad = (deg) => (deg * Math.PI) / 180;
function haversine(a, b) {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** 점 p 에서 선분 ab 까지 거리(m, 그 자리 평면 근사). */
function segmentDistance(p, a, b) {
  const kx = 111_320 * Math.cos(rad(p[0]));
  const ky = 110_540;
  const ax = (a[1] - p[1]) * kx, ay = (a[0] - p[0]) * ky, bx = (b[1] - p[1]) * kx, by = (b[0] - p[0]) * ky;
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}
const isTrack = (place, course) => place.kind === "운동장" && course.loop && course.km < 0.6;

test("코스 선 자료: OSM 출처(ODbL) · 두루누비 출처 · 실내 트랙을 뺀 모든 장소에 선", () => {
  assert.equal(data.source, "© OpenStreetMap contributors (ODbL)");
  assert.match(data.license, /^https:\/\/opendatacommons\.org\/licenses\/odbl\//);
  assert.match(data.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(data.count, entries.length);
  assert.match(data.durunubi.source, /두루누비/);
  assert.match(data.durunubi.source, /한국관광공사/);
  assert.match(data.durunubi.url, /^https:\/\//);
  assert.equal(data.durunubi.count, entries.filter(([, course]) => course.durunubi).length);
  // 섞여 있으면 보기 나쁘다: 실내 트랙(바깥 선 없음, 건물 위치만)을 뺀 모든 장소에 선이 있어야 한다.
  const without = places.filter((place) => place.kind !== "실내" && !data.courses[place.id]).map((place) => place.id);
  assert.deepEqual(without, [], `선 없는 장소 ${without.length}곳`);
  for (const [id, course] of entries) {
    assert.ok(byId.has(id), `${id}: 있는 장소`);
    assert.notEqual(byId.get(id).kind, "실내", `${id}: 실내는 선 없음`);
    if (course.durunubi) {
      assert.deepEqual(Object.keys(course).sort(), ["durunubi", "km", "loop", "path"], `${id}: 모양(두루누비)`);
      assert.match(course.durunubi.crsIdx, /^T_CRS_MNG\d+$/, `${id}: 두루누비 코스 번호`);
      assert.ok(course.durunubi.name.length > 1, `${id}: 두루누비 코스 이름`);
    } else {
      assert.deepEqual(Object.keys(course).sort(), ["km", "loop", "osmWays", "path"], `${id}: 모양`);
      assert.ok(course.osmWays.length > 0 && course.osmWays.every((way) => Number.isInteger(way) && way > 0), `${id}: OSM 길 번호`);
    }
  }
});

test("코스 선마다: 장소 300m 안 · 점 간격 60m 이하 · km = 하버사인 합 · 종류에 맞는 길이 · 점 400개 미만 · 한 바퀴 표시", () => {
  for (const [id, course] of entries) {
    const place = byId.get(id);
    const at = `${id}(${place.name})`;
    const { path } = course;
    assert.ok(path.length >= 4 && path.length < 400, `${at}: 점 ${path.length}개`);
    for (const point of path) {
      assert.ok(point.length === 2 && point.every(Number.isFinite), `${at}: 좌표 모양`);
      assert.ok(point[0] > 33 && point[0] < 38.7 && point[1] > 124.5 && point[1] < 131, `${at}: 우리나라 안 ${point}`);
      assert.ok(point.every((value) => Math.abs(value * 1e6 - Math.round(value * 1e6)) < 1e-3), `${at}: 소수 6자리`);
    }
    const here = [place.lat, place.lng];
    let near = Infinity, length = 0, gap = 0, far = 0;
    for (let i = 1; i < path.length; i += 1) {
      const step = haversine(path[i - 1], path[i]);
      length += step;
      gap = Math.max(gap, step);
      near = Math.min(near, segmentDistance(here, path[i - 1], path[i]));
    }
    for (const point of path) far = Math.max(far, haversine(here, point));
    assert.ok(near <= 300, `${at}: 장소에서 ${Math.round(near)}m`);
    assert.ok(far <= 5000, `${at}: 장소에서 가장 먼 점 ${Math.round(far)}m`);
    assert.ok(gap <= 60, `${at}: 점 사이 ${Math.round(gap)}m`);
    assert.ok(Math.abs(length / 1000 - course.km) < 0.01, `${at}: km ${course.km} ≠ ${(length / 1000).toFixed(3)}`);
    const [min, max] = isTrack(place, course) ? [0.3, 0.5] : [0.8, 8];
    assert.ok(course.km >= min && course.km <= max, `${at}: 길이 ${course.km}km (${min}~${max})`);
    assert.equal(course.loop, haversine(path[0], path[path.length - 1]) <= 50, `${at}: 한 바퀴 표시`);
  }
});

// 앞서 한쪽 2.7km만 이은 선이라 「왕복 5.3km」로 보였다. 서울시 글은 한 바퀴 약 7km(mediahub.seoul.go.kr/archives/1206377).
test("안산자락길은 한 바퀴 도는 선", () => {
  const course = data.courses["ansan-jarakgil"];
  assert.equal(course.loop, true);
  assert.ok(course.km > 6 && course.km < 7.5, `${course.km}km`);
});

test("코스 선 출처 쪽: OSM · ODbL · 몇 곳인지", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `place-courses-${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const response = await worker.fetch(
    new Request("https://robom.kr/places/photo-credits", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200);
  const html = (await response.text()).replace(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, "").replace(/<!-- -->/g, "");
  assert.match(html, /id="courses"/);
  assert.match(html, /© OpenStreetMap 기여자/);
  assert.ok(html.includes(`href="${data.license}"`), "ODbL 링크");
  assert.ok(html.includes('href="https://www.openstreetmap.org/copyright"'), "OSM 저작권 안내 링크");
  assert.match(html, new RegExp(`코스 선 <span[^>]*>${entries.length}곳</span>`));
  const durunubi = entries.filter(([, course]) => course.durunubi).length;
  if (durunubi) {
    assert.match(html, /© 두루누비, 한국관광공사/, "두루누비 출처");
    assert.ok(html.includes(`href="${data.durunubi.url}"`), "두루누비 링크");
  }
});
