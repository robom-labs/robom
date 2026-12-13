// 대회 코스 지도 계산(lib/race-course.ts, MASTER_PLAN §15-23) 단위 시험: 자료 읽기, 종목 주소 이름, 기본 종목 고르기, km ↔ 자리.
// 시험용 가짜 코스는 tests/fixtures/race-courses.fixture.json(진짜 대회 자료 아님).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { circleBounds, courseCredit, courseOptions, courseSlug, cumulativeKm, elevationAt, kmText, labelKm, lineBounds, radiusKmFor, meters, nearestKm, parseRaceCourses, parseRaceVenues, pickCourse, pointAtKm, remembersDistancePick, segmentKms, turnaround } from "../lib/race-course.ts";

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
  assert.equal(list[1].direction, "known", "방향 known");
  assert.deepEqual(list[1].turnarounds, [2], "반환점: 처음·끝·밖·글자는 버리고 겹침 없이");
  assert.equal("laps" in list[1], false, "1바퀴는 칸 없음");
  assert.equal(list[0].direction, "unknown", "모르는 방향 값은 unknown(화살표 없음)");
  assert.equal(list[0].laps, 2);
  assert.equal("turnarounds" in list[0], false);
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
      // 12/11 부터 새로 넣거나 다시 본 선(checked 2026-12-11 이후)은 출처와 상관없이 ±3%(v2 ⑥-9).
      const tolerance = course.source === "official_gpx" || course.checked >= "2026-12-11" ? 0.03 : 0.05;
      assert.ok(Math.abs(km - course.distanceKm) / course.distanceKm <= tolerance, `${id} ${course.distanceLabel}: 길이 ${km.toFixed(2)}km`);
      assert.ok(course.line.length < 1500, `${id} ${course.distanceLabel}: 점 1500개 미만`);
      assert.ok(race.kind === "road" || course.source === "official_gpx", `${id}: 트레일은 주최 측 GPX 만`);
      assert.match(course.officialCourseUrl ?? "", /^https?:\/\//, `${id}: 공식 코스 쪽 링크`);
    }
    // 달리는 방향(v2 ⑯-5): 모든 선에 known/unknown 을 적고, 반환점·바퀴 수는 읽은 값과 같아야(버린 값 없음).
    for (const raw of list) {
      const course = all[id].find((c) => c.distanceLabel === raw.distanceLabel);
      assert.ok(raw.direction === "known" || raw.direction === "unknown", `${id} ${raw.distanceLabel}: 방향 값(known/unknown)`);
      assert.deepEqual(course.turnarounds ?? [], raw.turnarounds ?? [], `${id} ${raw.distanceLabel}: 반환점 점 번호`);
      assert.equal(course.laps ?? 1, raw.laps ?? 1, `${id} ${raw.distanceLabel}: 바퀴 수`);
      // 반환점은 선이 크게 꺾이는 곳(공식 "반환" 표시 — 같은 길 되돌아가기 또는 다리를 건너 맞은편 둔치로): 앞뒤 150m 로 잰 방향이 60° 이상 바뀐다.
      const cum = cumulativeKm(course.line);
      const heading = (a, b) => [(b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]];
      for (const i of course.turnarounds ?? []) {
        const at = course.line[i];
        const u = heading(pointAtKm(course.line, Math.max(0, cum[i] - 0.15), cum), at);
        const v = heading(at, pointAtKm(course.line, Math.min(cum.at(-1), cum[i] + 0.15), cum));
        const turn = (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)))) * 180) / Math.PI;
        assert.ok(turn >= 60, `${id} ${raw.distanceLabel}: ${cum[i].toFixed(2)}km 반환점에서 꺾임 ${Math.round(turn)}°`);
      }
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

test("장소 좌표 근거(basis): 없거나 모르는 값이면 올해 공식", () => {
  const v = parseRaceVenues({
    a: { name: "광장", lat: 37.5, lng: 127, checked: "2026-12-10", basis: "last-year" },
    b: { name: "광장", lat: 37.5, lng: 127, checked: "2026-12-10", basis: "approx" },
    c: { name: "광장", lat: 37.5, lng: 127, checked: "2026-12-10" },
    d: { name: "광장", lat: 37.5, lng: 127, checked: "2026-12-10", basis: "guess" },
  });
  assert.deepEqual([v.a.basis, v.b.basis, v.c.basis, v.d.basis], ["last-year", "approx", "official-2027", "official-2027"]);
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

test("장소 자료: 좌표가 있는 장소마다 basis(어디서 온 장소인지)와 짧은 이름", async () => {
  const raw = JSON.parse(await readFile(new URL("../data/race-venues.json", import.meta.url), "utf8"));
  const BASIS = new Set(["official-2027", "official-same", "last-year", "approx"]);
  let spots = 0;
  for (const [id, v] of Object.entries(raw)) {
    if (v.lat == null || v.lng == null || !v.name) {
      assert.equal(v.basis, undefined, `${id}: 좌표 없는 장소엔 basis 없음`);
      continue;
    }
    spots += 1;
    assert.ok(BASIS.has(v.basis), `${id}: basis ${v.basis}`);
    assert.ok(v.name.length <= 24, `${id}: 이름은 짧은 명사구(${v.name})`);
    assert.doesNotMatch(v.name, /[()"'“”‘’]|대략|지난 대회|예정/, `${id}: 이름에 괄호·따옴표·바탕 말 없음 → basis 로(${v.name})`);
    assert.match(v.url ?? "", /^https?:\/\//, `${id}: 공식 쪽 링크`);
  }
  assert.ok(spots >= 100);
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

test("종목 버튼 → 내 종목 기억: 손님이 지금 보이는 내 대회에서 고를 때만(회원·확인 중은 그대로)", () => {
  assert.equal(remembersDistancePick("signed-out", "race-a", "race-a"), true, "손님 · 내 대회(예시 러너의 대회 포함)");
  assert.equal(remembersDistancePick("unconfigured", "race-a", "race-a"), true, "로그인 기능 없는 빌드 = 손님");
  assert.equal(remembersDistancePick("signed-in", "race-a", "race-a"), false, "회원은 그대로");
  assert.equal(remembersDistancePick("loading", "race-a", "race-a"), false, "확인 중에는 기억하지 않음");
  assert.equal(remembersDistancePick("signed-out", "race-b", "race-a"), false, "내 대회가 아닌 대회");
  assert.equal(remembersDistancePick("signed-out", "", ""), false, "내 대회 없음");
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

test("선이 없는 종목: 종목 거리 → 지도 반지름(5K 1.5 · 10K 2.5 · 하프 5 · 풀 10), 거리 없는 이름은 null", () => {
  assert.equal(labelKm("5K"), 5);
  assert.equal(labelKm("10K"), 10);
  assert.equal(labelKm("하프"), 21.0975);
  assert.equal(labelKm("풀"), 42.195);
  assert.equal(labelKm("트레일 28K"), 28);
  assert.equal(labelKm("7.5K"), 7.5);
  assert.equal(labelKm("건강달리기"), null);
  assert.equal(labelKm("챌린지"), null);
  assert.equal(radiusKmFor(5), 1.5);
  assert.equal(radiusKmFor(10), 2.5);
  assert.equal(radiusKmFor(21.0975), 5);
  assert.equal(radiusKmFor(42.195), 10);
  assert.ok(radiusKmFor(28) > 5 && radiusKmFor(28) < 10, "트레일 28K: 하프와 풀 사이");
  assert.ok(radiusKmFor(100) <= 20, "아주 긴 거리도 20km 까지");
  const [s, w, n, e] = circleBounds(37.5, 127, 2.5, 1);
  near((n - s) * 111.32 / 2, 2.5, 0.01, "남북 반지름 km");
  near((e - w) * 111.32 * Math.cos((37.5 * Math.PI) / 180) / 2, 2.5, 0.01, "동서 반지름 km");
});
