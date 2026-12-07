// 대회 코스 선 가져오기: 코스 조사 결과(race-courses.json, 작업 폴더)에서 사람이 공식 코스 그림과 맞춰 본 것만 data/race-courses.json 으로 옮긴다.
// 쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [확인한 대회id:종목,...]   (둘째 값이 없으면 전부)
// 옮기는 칸: raceId·source·edition·checked·distanceLabel·distanceKm·summary·line·elevation·water·gpxUrl·officialCourseUrl (경유점·메모는 뺀다).
// 확인 기록은 작업 폴더 race-courses/CHECK_NOTES.md.
import { readFile, writeFile } from "node:fs/promises";

const [src, only] = process.argv.slice(2);
if (!src) { console.error("쓰는 법: node scripts/import-race-courses.mjs <race-courses.json> [id:종목,...]"); process.exit(1); }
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
