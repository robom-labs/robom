// 대회 코스 지도 계산(lib/race-course.ts, MASTER_PLAN §15-23) 단위 시험: 자료 읽기, 종목 주소 이름, 기본 종목 고르기, km ↔ 자리.
// 시험용 가짜 코스는 tests/fixtures/race-courses.fixture.json(진짜 대회 자료 아님).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { courseCredit, courseOptions, courseSlug, cumulativeKm, elevationAt, kmText, lineBounds, meters, nearestKm, parseRaceCourses, parseRaceVenues, pickCourse, pointAtKm, segmentKms, turnaround } from "../lib/race-course.ts";

const fixture = JSON.parse(await readFile(new URL("./fixtures/race-courses.fixture.json", import.meta.url), "utf8"));
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b}`);

test("자료 읽기: 맞는 코스만, 긴 것부터, 읽지 않는 칸은 버림", () => {
  const all = parseRaceCourses(fixture);
  assert.deepEqual(Object.keys(all), ["fixture-race"]);
  const list = all["fixture-race"];
  assert.deepEqual(list.map((c) => c.distanceLabel), ["하프", "10K"], "모르는 출처·점 하나·다른 대회 id 는 버림, 긴 것부터");
  assert.equal(list[1].elevation.length, 3);
  assert.equal(list[0].gpxUrl, "https://example.com/a.gpx");
  assert.equal("waypoints" in list[1], false);
  assert.equal("notes" in list[1], false);
  assert.deepEqual(parseRaceCourses(null), {});
  assert.deepEqual(parseRaceCourses({ x: "nope" }), {});
});

test("진짜 자료(data/race-courses.json)도 같은 읽기로 모두 들어온다", async () => {
  const raw = JSON.parse(await readFile(new URL("../data/race-courses.json", import.meta.url), "utf8"));
  const all = parseRaceCourses(raw);
  const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8")).races;
  for (const [id, list] of Object.entries(raw)) {
    assert.equal(all[id].length, list.length, `${id}: 버린 코스 없음`);
    const race = races.find((r) => r.id === id);
    assert.ok(race, `${id}: races.json 에 있는 대회`);
    for (const course of all[id]) {
      assert.ok(race.distances.some((d) => d.label === course.distanceLabel), `${id} ${course.distanceLabel}: races.json 종목 이름과 같음`);
      const km = cumulativeKm(course.line).at(-1);
      // 공식 거리(트레일은 종목 이름과 다른 실거리)와 비교: 주최 측 GPX ±3%, 공식 코스 그림을 길 위에 경유점마다 따라 그린 선 ±5%(12/7 피리님 기준).
      const tolerance = course.source === "official_gpx" ? 0.03 : 0.05;
      assert.ok(Math.abs(km - course.distanceKm) / course.distanceKm <= tolerance, `${id} ${course.distanceLabel}: 길이 ${km.toFixed(2)}km`);
      assert.ok(course.line.length < 1500, `${id} ${course.distanceLabel}: 점 1500개 미만`);
      assert.ok(race.kind === "road" || course.source === "official_gpx", `${id}: 트레일은 주최 측 GPX 만`);
      assert.match(course.officialCourseUrl ?? "", /^https?:\/\//, `${id}: 공식 코스 쪽 링크`);
    }
  }
});

test("출발·도착 장소 자료 읽기: 좌표·확인 날·종목 이유", () => {
  const venues = parseRaceVenues({
    _note: "무시",
    a: { name: "평화광장", lat: 37.565, lng: 126.896, checked: "2026-12-07", url: "https://example.com/c", events: { "5K": { reason: "발표 전", url: "https://example.com/5" }, "10K": { reason: "" }, "36K": { reason: "다른 곳", name: "하도", lat: 33.51, lng: 126.9 } } },
    b: { name: "바다", lat: 10, lng: 10, checked: "2026-12-07", reason: "장소 미발표" },
    c: { name: "날 없음", lat: 37.5, lng: 127 },
  });
  assert.deepEqual(Object.keys(venues), ["a", "b"]);
  assert.equal(venues.a.lat, 37.565);
  assert.deepEqual(Object.keys(venues.a.events), ["5K", "36K"], "이유 없는 종목은 버림");
  assert.equal(venues.a.events["36K"].name, "하도", "종목만 다른 출발 장소");
  assert.equal(venues.b.lat, undefined, "한국 밖 좌표는 장소 없이");
  assert.equal(venues.b.reason, "장소 미발표");
  assert.deepEqual(parseRaceVenues(null), {});
});

test("공식 코스 기간(12/8~4/30) 대회: 모든 종목이 선 또는 출발·도착 장소(이유·공식 쪽)로 정해져 있다", async () => {
  const courses = parseRaceCourses(JSON.parse(await readFile(new URL("../data/race-courses.json", import.meta.url), "utf8")));
  const venues = parseRaceVenues(JSON.parse(await readFile(new URL("../data/race-venues.json", import.meta.url), "utf8")));
  const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8")).races.filter((r) => r.date && r.date >= "2026-12-08" && r.date <= "2027-04-30");
  assert.ok(races.length >= 55);
  let lines = 0, spots = 0;
  for (const race of races) {
    const venue = venues[race.id];
    assert.ok(venue, `${race.id}: 장소 자료`);
    assert.match(venue.url ?? "", /^https?:\/\//, `${race.id}: 공식 쪽 링크`);
    if (!race.distances.length) assert.ok(venue.reason, `${race.id}: 종목이 없으면 이유`);
    for (const { label } of race.distances) {
      const course = (courses[race.id] ?? []).find((c) => c.distanceLabel === label);
      const note = venue.events[label];
      assert.ok(Boolean(course) !== Boolean(note), `${race.id} ${label}: 선 또는 장소 하나만`);
      if (course) { lines += 1; continue; }
      spots += 1;
      assert.ok(note.reason.length >= 10, `${race.id} ${label}: 쉬운 말 이유`);
      // 장소 핀: 대회 장소 또는 그 종목만의 장소(주최 측이 장소를 발표하지 않은 대회만 없음 → 시·군·구 자리).
      if (venue.lat == null && note.lat == null) assert.match(note.reason, /발표|정해지지|안내/, `${race.id}: 장소 미발표 이유`);
    }
  }
  assert.equal(lines + spots, races.reduce((n, r) => n + r.distances.length, 0));
});

test("출처 줄: 따라 그린 선은 OSM 기여자, GPX 는 없음", () => {
  const [half, ten] = parseRaceCourses(fixture)["fixture-race"];
  assert.deepEqual(courseCredit(ten), ["공식 코스 그림을 따라 그린 선", "2027 대회 기준", "12/7 확인", "© OpenStreetMap 기여자"]);
  assert.equal(courseCredit(half).includes("© OpenStreetMap 기여자"), false);
});

test("종목 주소 이름(?course=)", () => {
  assert.equal(courseSlug("하프"), "half");
  assert.equal(courseSlug("풀"), "full");
  assert.equal(courseSlug("10K"), "10k");
  assert.equal(courseSlug("5km"), "5km");
  assert.equal(courseSlug("트레일 28K"), "trail-28k");
  assert.equal(courseSlug("32K"), "32k");
  assert.equal(courseSlug("  "), "course");
  const options = courseOptions([{ label: "10K" }, { label: "10k" }], []);
  assert.deepEqual(options.map((o) => o.slug), ["10k", "10k-2"], "겹치면 뒤에 숫자");
});

test("종목 버튼과 기본 종목: 주소 → 내 종목 → 코스 있는 가장 긴 것 → 첫 종목", () => {
  const courses = parseRaceCourses(fixture)["fixture-race"];
  const options = courseOptions([{ label: "풀" }, { label: "하프" }, { label: "10K" }, { label: "5K" }], courses);
  assert.deepEqual(options.map((o) => [o.label, o.slug, Boolean(o.course)]), [["풀", "full", false], ["하프", "half", true], ["10K", "10k", true], ["5K", "5k", false]]);
  assert.equal(pickCourse(options).label, "하프", "코스 있는 가장 긴 것(풀은 코스 없음)");
  assert.equal(pickCourse(options, { mine: "10K" }).label, "10K", "내 종목");
  assert.equal(pickCourse(options, { mine: "5K" }).label, "5K", "내 종목은 코스가 없어도");
  assert.equal(pickCourse(options, { query: "10k", mine: "하프" }).label, "10K", "주소가 먼저");
  assert.equal(pickCourse(options, { query: "nope" }).label, "하프", "모르는 주소는 무시");
  assert.equal(pickCourse(courseOptions([{ label: "5K" }, { label: "10K" }], [])).label, "5K", "코스가 하나도 없으면 첫 종목");
  assert.equal(pickCourse([]), null);
  const extra = courseOptions([{ label: "하프" }], courses);
  assert.deepEqual(extra.map((o) => o.label), ["하프", "10K"], "종목 목록에 없는 코스는 뒤에");
});

test("선 위 km → 자리(보간), 자리 → 가장 가까운 km", () => {
  const course = parseRaceCourses(fixture)["fixture-race"][1];
  const cum = cumulativeKm(course.line);
  const total = cum.at(-1);
  near(total, 10, 0.05, "가짜 10K 길이");
  assert.deepEqual(pointAtKm(course.line, 0, cum), course.line[0]);
  assert.deepEqual(pointAtKm(course.line, -3, cum), course.line[0]);
  assert.deepEqual(pointAtKm(course.line, 99, cum), course.line.at(-1));
  const at = pointAtKm(course.line, 1.25, cum);
  near(meters(course.line[0], at), 1250, 2, "1.25km 지점은 출발에서 1250m");
  const back = pointAtKm(course.line, total - 1.25, cum);
  near(meters(course.line[0], back), 1250, 2, "돌아오는 길 같은 자리");
  // 왕복이라 같은 자리에 두 km 가 겹침: prefer 에 가까운 쪽.
  near(nearestKm(course.line, at, cum, 1).km, 1.25, 0.01, "가는 길");
  near(nearestKm(course.line, at, cum, 9).km, total - 1.25, 0.01, "돌아오는 길");
  const off = nearestKm(course.line, [at[0] + 0.001, at[1]], cum);
  near(off.m, 111, 2, "선에서 위로 약 111m");
  for (const km of [0.3, 2.7, 4.9, 6.1, 8.8]) near(nearestKm(course.line, pointAtKm(course.line, km, cum), cum, km).km, km, 0.01, `${km}km 왕복`);
});

test("반환점·구간 목록·범위·높이", () => {
  const [half, ten] = parseRaceCourses(fixture)["fixture-race"];
  const turn = turnaround(ten.line);
  near(turn.km, 5, 0.05, "10K 반환 5km");
  assert.deepEqual(turn.at, ten.line[2]);
  assert.equal(turnaround([[37.5, 127], [37.5, 127.01], [37.6, 127.1]]), null, "출발·도착이 다르면 반환점 없음");
  assert.deepEqual(segmentKms(21.0975), [0, 5, 10, 15, 20, 21.1]);
  assert.deepEqual(segmentKms(10), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(segmentKms(5), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(segmentKms(28.08), [0, 5, 10, 15, 20, 25, 28.1]);
  assert.equal(kmText(21.0975), "21.1");
  assert.equal(kmText(10.02), "10");
  assert.deepEqual(lineBounds(half.line), [37.5, 127.0, 37.5, 127.119]);
  assert.equal(elevationAt(ten.elevation, 2.5), 20);
  assert.equal(elevationAt(ten.elevation, -1), 10);
  assert.equal(elevationAt(ten.elevation, 12), 10);
});
