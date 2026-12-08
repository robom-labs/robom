// 대회 코스 선 가져오기: 코스 조사 결과(race-courses.json, 작업 폴더)에서 사람이 공식 코스 그림과 맞춰 본 것만 data/race-courses.json 으로 옮긴다.
// 쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [확인한 대회id:종목,...]   (둘째 값이 없으면 전부)
// 옮기는 칸: raceId·source·edition·checked·distanceLabel·distanceKm·summary·line·elevation·water·gpxUrl·officialCourseUrl (경유점·메모는 뺀다).
// 같은 폴더에 race-venues.json(대회 출발·도착 장소 + 선이 없는 종목의 이유)이 있으면 data/race-venues.json 으로 함께 옮긴다(전체 옮길 때만).
// 확인 기록은 작업 폴더 race-courses/CHECK_NOTES.md·REPORT.md.
//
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
if (!src) { console.error("쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [id:종목,...] | --factory"); process.exit(1); }
const keep = only ? new Set(only.split(",")) : null;
const raw = JSON.parse(await readFile(src, "utf8"));
const FIELDS = ["raceId", "source", "edition", "checked", "distanceLabel", "distanceKm", "summary", "line", "elevation", "water", "gpxUrl", "officialCourseUrl"];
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
  const VFIELDS = ["name", "lat", "lng", "checked", "url", "reason", "events"];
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
  const FIELDS = ["raceId", "source", "edition", "checked", "distanceLabel", "distanceKm", "summary", "line", "elevation", "water", "gpxUrl", "officialCourseUrl"];
  const body = Object.entries(courses).filter(([, list]) => list.length).map(([id, list]) => `  ${JSON.stringify(id)}: [\n${list.map((item) => {
    const row = {};
    for (const key of FIELDS) if (item[key] !== undefined && !(Array.isArray(item[key]) && !item[key].length)) row[key] = item[key];
    return `    ${JSON.stringify(row)}`;
  }).join(",\n")}\n  ]`).join(",\n");
  await writeFile(new URL("../data/race-courses.json", import.meta.url), `{\n${body}\n}\n`);
}

async function writeVenues(venues) {
  const VFIELDS = ["name", "lat", "lng", "checked", "url", "reason", "events"];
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
      if (at > -1 && JSON.stringify(now[at]) === JSON.stringify(course)) continue;
      if (at > -1) now[at] = course; else now.push(course);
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
    if (inKorea(lat, lng) && race.venue && (!venue.checked || checked >= venue.checked)) Object.assign(venue, { name: race.venue, lat, lng });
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
