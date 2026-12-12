// 대회 코스 선 가져오기: 코스 조사 결과(race-courses.json, 작업 폴더)에서 사람이 공식 코스 그림과 맞춰 본 것만 data/race-courses.json 으로 옮긴다.
// 쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [확인한 대회id:종목,...]   (둘째 값이 없으면 전부)
// 옮기는 칸: raceId·source·edition·checked·distanceLabel·distanceKm·summary·line·elevation·water·gpxUrl·officialCourseUrl (경유점·메모는 뺀다).
// 같은 폴더에 race-venues.json(대회 출발·도착 장소 + 선이 없는 종목의 이유)이 있으면 data/race-venues.json 으로 함께 옮긴다(전체 옮길 때만).
// 확인 기록은 작업 폴더 race-courses/CHECK_NOTES.md·REPORT.md.
// 장소 basis(좌표가 있는 장소만): official-2027(올해 공식 안내) · official-same(공식 쪽에 "출발/도착 변동 없음") · last-year(지난 대회 공식 장소) · approx(대략 위치). 없으면 official-2027.
//
// 3차(12/11, 선 + 달리는 방향): node scripts/import-race-courses.mjs --v3 <.course-work/v3 폴더>
//   v3/existing-direction.json(있는 선의 방향 · 반환점 km · 바퀴 · 거꾸로면 뒤집기) → v3/venues · v3/events(새 선 또는 선이 없는 이유)를 더한다.
//   새 선은 v3lib.py save_course 가 길이 ±3% · 출발점 · 반환점을 검사한 것만 있다. 같은 자료로 여러 번 돌려도 결과가 같다.
// 자료 공장 흐름(자동 정리용): node scripts/import-race-courses.mjs --factory
//   race-factory/races-2027.json 의 코스 칸(course_url·gpx_url·venue_lat/venue_lng·course_notes, race-factory/factory/courses.mjs 설명)과
//   race-factory/courses/gpx-lines.json(주최 측 GPX 를 바꾼 선)을 지금 data/race-courses.json·race-venues.json 에 "더한다"(다른 대회는 그대로).
//   그리고 대회 종목이 바뀐 것을 맞춘다: 없어진 종목의 이유는 지우고, 모든 종목이 선 또는 이유를 가지면 "종목 등록 전" 같은 대회 이유를 지운다.
//   같은 자료로 여러 번 돌려도 결과가 같다.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [src, only] = process.argv.slice(2);
if (src === "--factory") {
  await importFromFactory();
  process.exit(0);
}
if (src === "--v3") {
  await importV3(only);
  process.exit(0);
}
if (!src) { console.error("쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [id:종목,...] | --factory"); process.exit(1); }
const keep = only ? new Set(only.split(",")) : null;
const raw = JSON.parse(await readFile(src, "utf8"));
const FIELDS = ["raceId", "source", "edition", "checked", "distanceLabel", "distanceKm", "summary", "line", "direction", "turnarounds", "laps", "elevation", "water", "gpxUrl", "officialCourseUrl"];
const out = {};
let n = 0;
for (const [id, list] of Object.entries(raw)) {
  for (const item of list) {
    if (keep && !keep.has(`${id}:${item.distanceLabel}`)) continue;
    const row = {};
    for (const key of FIELDS) if (item[key] !== undefined && !(Array.isArray(item[key]) && !item[key].length)) row[key] = item[key];
    (out[id] ??= []).push(row);
    n += 1;
  }
}
// 줄마다 한 코스(점 배열은 한 줄) — diff 를 읽기 쉽게.
const body = Object.entries(out).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((row) => `    ${JSON.stringify(row)}`).join(",\n")}\n  ]`).join(",\n");
await writeFile(new URL("../data/race-courses.json", import.meta.url), `{\n${body}\n}\n`);
console.log(`data/race-courses.json: 대회 ${Object.keys(out).length}개 · 코스 ${n}개`);

// 출발·도착 장소(선이 없는 종목은 이 핀과 이유만 보여 준다).
const venuesPath = join(dirname(src), "race-venues.json");
if (!keep && existsSync(venuesPath)) {
  const venues = JSON.parse(await readFile(venuesPath, "utf8"));
  const VFIELDS = ["name", "lat", "lng", "basis", "checked", "url", "reason", "events"];
  const rows = Object.entries(venues).map(([id, item]) => {
    const row = {};
    for (const key of VFIELDS) if (item[key] != null && !(typeof item[key] === "object" && !Object.keys(item[key]).length)) row[key] = item[key];
    return `  ${JSON.stringify(id)}: ${JSON.stringify(row)}`;
  });
  await writeFile(new URL("../data/race-venues.json", import.meta.url), `{\n${rows.join(",\n")}\n}\n`);
  console.log(`data/race-venues.json: 대회 ${rows.length}개`);
}

/** 줄마다 한 코스·한 대회(diff 를 읽기 쉽게) — 위 전체 옮기기와 같은 모양으로 쓴다. */
async function writeCourses(courses) {
  const FIELDS = ["raceId", "source", "edition", "checked", "distanceLabel", "distanceKm", "summary", "line", "direction", "turnarounds", "laps", "elevation", "water", "gpxUrl", "officialCourseUrl"];
  const body = Object.entries(courses).filter(([, list]) => list.length).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((item) => {
    const row = {};
    for (const key of FIELDS) if (item[key] !== undefined && !(Array.isArray(item[key]) && !item[key].length)) row[key] = item[key];
    return `    ${JSON.stringify(row)}`;
  }).join(",\n")}\n  ]`).join(",\n");
  await writeFile(new URL("../data/race-courses.json", import.meta.url), `{\n${body}\n}\n`);
}

async function writeVenues(venues) {
  const VFIELDS = ["name", "lat", "lng", "basis", "checked", "url", "reason", "events"];
  const rows = Object.entries(venues).map(([id, item]) => {
    const row = {};
    for (const key of VFIELDS) if (item[key] != null && !(typeof item[key] === "object" && !Object.keys(item[key]).length)) row[key] = item[key];
    return `  ${JSON.stringify(id)}: ${JSON.stringify(row)}`;
  });
  await writeFile(new URL("../data/race-venues.json", import.meta.url), `{\n${rows.join(",\n")}\n}\n`);
}

async function importFromFactory() {
  const factory = fileURLToPath(new URL("../../race-factory/", import.meta.url));
  const { siteDistance } = await import(new URL("../../race-factory/factory/courses.mjs", import.meta.url).href);
  const readJson = async (url) => JSON.parse(await readFile(url, "utf8"));
  const source = await readJson(join(factory, "races-2027.json"));
  const linesPath = join(factory, "courses", "gpx-lines.json");
  const lines = existsSync(linesPath) ? await readJson(linesPath) : {};
  const siteRaces = (await readJson(new URL("../data/races.json", import.meta.url))).races;
  const courses = await readJson(new URL("../data/race-courses.json", import.meta.url));
  const venues = await readJson(new URL("../data/race-venues.json", import.meta.url));
  const byId = new Map(siteRaces.map((race) => [race.id, race]));
  const lastChecked = (race) => (race.sources ?? []).map((item) => item.checked).filter(Boolean).sort().at(-1);
  const inKorea = (lat, lng) => lat > 33 && lat < 39 && lng > 124 && lng < 132;
  let changed = 0;

  // 1) 주최 측 GPX 선: 같은 대회·종목의 선을 바꾸고, 그 종목의 "선이 없는 이유"는 지운다.
  for (const [id, list] of Object.entries(lines)) {
    if (!byId.has(id)) continue;
    for (const course of list) {
      const now = (courses[id] ??= []);
      const at = now.findIndex((item) => item.distanceLabel === course.distanceLabel);
      // 같은 선이면 그대로(사람이 적은 방향 · 반환점 · 바퀴를 지키려고). 새 GPX 선은 주최 측 기록 순서 = 달리는 순서(direction known).
      if (at > -1 && JSON.stringify(now[at].line) === JSON.stringify(course.line)) continue;
      const row = { ...course, direction: course.direction ?? "known" };
      if (at > -1) now[at] = row; else now.push(row);
      changed += 1;
    }
  }

  // 2) 장소 좌표·종목별 이유(공식 페이지에서 본 것만 자료 공장에 적는다).
  for (const race of source) {
    if (!byId.has(race.id)) continue;
    const checked = lastChecked(race);
    const url = race.course_url ?? race.official_url;
    const lat = Number(race.venue_lat), lng = Number(race.venue_lng);
    const notes = race.course_notes && typeof race.course_notes === "object" ? race.course_notes : {};
    if (!inKorea(lat, lng) && !Object.keys(notes).length) continue;
    const venue = venues[race.id] ?? { checked, url, events: {} };
    const before = JSON.stringify(venue);
    if (inKorea(lat, lng) && race.venue && (!venue.checked || checked >= venue.checked)) Object.assign(venue, { name: race.venue, lat, lng, basis: race.venue_basis ?? venue.basis ?? "official-2027" });
    venue.events ??= {};
    for (const [raw, reason] of Object.entries(notes)) {
      const label = siteDistance(raw).label;
      if (typeof reason === "string" && reason.trim().length >= 10) venue.events[label] = { ...(venue.events[label] ?? {}), reason: reason.trim(), url };
    }
    if (checked && (!venue.checked || checked > venue.checked)) venue.checked = checked;
    venue.url ??= url;
    if (JSON.stringify(venue) !== before) { venues[race.id] = venue; changed += 1; }
  }

  // 3) 종목과 맞추기: 선이 생긴 종목·없어진 종목의 이유는 지우고, 모든 종목이 정해졌으면 대회 이유(예: "종목 등록 전")를 지운다.
  for (const [id, venue] of Object.entries(venues)) {
    const race = byId.get(id);
    if (!race) continue;
    const before = JSON.stringify(venue);
    const labels = new Set(race.distances.map((item) => item.label));
    const lined = new Set((courses[id] ?? []).map((item) => item.distanceLabel));
    for (const label of Object.keys(venue.events ?? {})) if (!labels.has(label) || lined.has(label)) delete venue.events[label];
    if (labels.size && venue.reason && [...labels].every((label) => lined.has(label) || venue.events?.[label]?.reason)) delete venue.reason;
    if (JSON.stringify(venue) !== before) changed += 1;
  }

  await writeCourses(courses);
  await writeVenues(venues);
  console.log(`자료 공장 코스 칸 옮김: 바뀐 곳 ${changed} · 코스 대회 ${Object.keys(courses).length}개 · 장소 대회 ${Object.keys(venues).length}개`);
}

/** 반환점 점 번호 i 를 앞뒤 3점 안에서 가장 크게 꺾이는 점으로 맞춘다(선을 줄일 때 km 로 고른 점이 한 칸 밀리는 것 바로잡기). */
function sharpestNear(line, i) {
  const rad = Math.PI / 180;
  const m = (a, b) => 12742000 * Math.asin(Math.sqrt(Math.min(1, Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2)));
  const cum = [0];
  for (let k = 1; k < line.length; k += 1) cum.push(cum[k - 1] + m(line[k - 1], line[k]));
  const at = (d) => {
    const x = Math.max(0, Math.min(cum.at(-1), d));
    let k = 1;
    while (k < line.length - 1 && cum[k] < x) k += 1;
    const f = cum[k] > cum[k - 1] ? (x - cum[k - 1]) / (cum[k] - cum[k - 1]) : 0;
    return [line[k - 1][0] + f * (line[k][0] - line[k - 1][0]), line[k - 1][1] + f * (line[k][1] - line[k - 1][1])];
  };
  const turn = (j) => {
    const p = line[j], a = at(cum[j] - 150), b = at(cum[j] + 150);
    const u = [(p[1] - a[1]) * Math.cos(p[0] * rad), p[0] - a[0]], v = [(b[1] - p[1]) * Math.cos(p[0] * rad), b[0] - p[0]];
    const n = Math.hypot(...u) * Math.hypot(...v);
    return n ? Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / n))) : 0;
  };
  let best = i;
  for (let j = Math.max(1, i - 3); j <= Math.min(line.length - 2, i + 3); j += 1) if (turn(j) > turn(best) + 1e-9) best = j;
  return best;
}

/** 선 위 km 마다 점 번호(가장 가까운 점). */
function kmIndex(line, km) {
  const R = 6371000, rad = Math.PI / 180;
  let walked = 0, best = 0, gap = Infinity;
  for (let i = 0; i < line.length; i += 1) {
    if (i) {
      const [a, b] = [line[i - 1], line[i]];
      const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
      walked += (2 * R * Math.asin(Math.sqrt(Math.min(1, h)))) / 1000;
    }
    if (Math.abs(walked - km) < gap) { gap = Math.abs(walked - km); best = i; }
  }
  return { index: best, gap, total: walked };
}

async function importV3(folder) {
  if (!folder) { console.error("쓰는 법: node scripts/import-race-courses.mjs --v3 <.course-work/v3 폴더>"); process.exit(1); }
  const { readdir } = await import("node:fs/promises");
  const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
  const siteRaces = (await readJson(new URL("../data/races.json", import.meta.url))).races;
  const byId = new Map(siteRaces.map((race) => [race.id, race]));
  const courses = await readJson(new URL("../data/race-courses.json", import.meta.url));
  const venues = await readJson(new URL("../data/race-venues.json", import.meta.url));
  const counts = { direction: 0, flipped: 0, lines: 0, notes: 0, venues: 0 };

  // 1) 있는 선의 방향(사람이 공식 그림과 맞춰 본 결과).
  const dirPath = join(folder, "existing-direction.json");
  if (existsSync(dirPath)) {
    for (const item of await readJson(dirPath)) {
      const course = (courses[item.raceId] ?? []).find((c) => c.distanceLabel === item.distanceLabel);
      if (!course || !["known", "unknown"].includes(item.direction)) continue;
      if (item.reverse && !course.direction) { // 처음 옮길 때만 뒤집는다(다시 돌려도 같은 결과).
         course.line = [...course.line].reverse(); counts.flipped += 1; }
      const total = kmIndex(course.line, 0).total;
      // 반환점 km 는 고치기 전 점 순서 기준 → 뒤집었으면 전체에서 뺀 km.
      const turns = (item.turnaroundKm ?? []).map((km) => kmIndex(course.line, item.reverse ? total - km : km))
        .filter((t) => t.gap <= 0.2 && t.index > 0 && t.index < course.line.length - 1).map((t) => t.index);
      course.direction = item.direction;
      if (turns.length) course.turnarounds = [...new Set(turns)].sort((a, b) => a - b); else delete course.turnarounds;
      if (Number.isInteger(item.laps) && item.laps >= 2) course.laps = item.laps; else delete course.laps;
      counts.direction += 1;
    }
  }

  // 2) 장소(공식 출발·도착).
  const list = async (sub) => (existsSync(join(folder, sub)) ? (await readdir(join(folder, sub))).filter((name) => name.endsWith(".json")).sort() : []);
  for (const name of await list("venues")) {
    const v = await readJson(join(folder, "venues", name));
    if (!byId.has(v.raceId)) continue;
    const venue = venues[v.raceId] ?? { checked: "2026-12-11", url: v.url, events: {} };
    const before = JSON.stringify(venue);
    Object.assign(venue, { name: v.name, lat: v.lat, lng: v.lng, basis: v.basis ?? venue.basis ?? "official-2027" });
    venue.url ??= v.url ?? byId.get(v.raceId).officialUrl;
    if (!venue.checked || venue.checked < "2026-12-11") venue.checked = "2026-12-11";
    if (JSON.stringify(venue) !== before) { venues[v.raceId] = venue; counts.venues += 1; }
  }

  // 3) 종목마다: 새 선 또는 선이 없는 이유.
  for (const name of await list("events")) {
    const e = await readJson(join(folder, "events", name));
    const raceId = e.row?.raceId ?? e.raceId;
    const race = byId.get(raceId);
    if (!race) continue;
    if (e.status === "no_line") {
      if ((courses[raceId] ?? []).some((c) => c.distanceLabel === e.distanceLabel)) continue;
      const venue = (venues[raceId] ??= { checked: "2026-12-11", url: e.url ?? race.officialUrl, events: {} });
      venue.events ??= {};
      venue.events[e.distanceLabel] = { reason: e.reason, url: e.url, ...(e.venue ?? {}) };
      counts.notes += 1;
      continue;
    }
    const row = { ...e.row };
    if (row.turnarounds) row.turnarounds = [...new Set(row.turnarounds.map((i) => sharpestNear(row.line, i)))].sort((a, b) => a - b);
    const now = (courses[raceId] ??= []);
    const at = now.findIndex((c) => c.distanceLabel === row.distanceLabel);
    if (at > -1) now[at] = row; else now.push(row);
    counts.lines += 1;
  }
  for (const name of await list("races")) {
    const note = await readJson(join(folder, "races", name));
    if (!byId.has(note.raceId) || byId.get(note.raceId).distances.length) continue;
    const venue = (venues[note.raceId] ??= { checked: "2026-12-11", url: note.url, events: {} });
    venue.reason = note.reason;
    venue.url ??= note.url;
  }

  // 4) 종목과 맞추기(--factory 와 같음): 선이 생긴 종목 · 없어진 종목의 이유는 지운다.
  for (const [id, venue] of Object.entries(venues)) {
    const race = byId.get(id);
    if (!race) continue;
    const labels = new Set(race.distances.map((item) => item.label));
    const lined = new Set((courses[id] ?? []).map((item) => item.distanceLabel));
    for (const label of Object.keys(venue.events ?? {})) if (!labels.has(label) || lined.has(label)) delete venue.events[label];
    if (labels.size && venue.reason && [...labels].every((label) => lined.has(label) || venue.events?.[label]?.reason)) delete venue.reason;
  }
  await writeCourses(courses);
  await writeVenues(venues);
  console.log(`3차 옮김: 방향 ${counts.direction}(뒤집음 ${counts.flipped}) · 새 선 ${counts.lines} · 선 없는 이유 ${counts.notes} · 장소 ${counts.venues}`);
}
