// 미세먼지 · 초미세먼지 · 자외선: 받은 답 → 파일(scripts/air-forecast.mjs) → 내 동네(lib/weather/air.ts). 없는 값은 지어내지 않는다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AIR_GRADES, airGrade, airHere, airTime, airZones, parseGrades, sidoOf, toOutlook, toStations, toUv } from "../lib/weather/air.ts";
import { REGIONS } from "../data/regions.ts";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const places = JSON.parse(readFileSync(join(SITE, "data/air-stations.json"), "utf8")).s;
const NOW = Date.parse("2026-12-25T14:20:00+09:00");
const SEOUL = { key: "서울 강남구", lat: 37.517, lng: 127.047 };
const row = (stationName, pm10Value, pm25Value, dataTime = "2026-12-25 14:00", more = {}) => ({ stationName, sidoName: "서울", pm10Value, pm25Value, dataTime, ...more });

test("환경부 등급 경계: PM10 30 · 80 · 150, PM2.5 15 · 35 · 75", () => {
  assert.deepEqual([30, 31, 80, 81, 150, 151].map((v) => airGrade("pm10", v)), [0, 1, 1, 2, 2, 3]);
  assert.deepEqual([15, 16, 35, 36, 75, 76].map((v) => airGrade("pm25", v)), [0, 1, 1, 2, 2, 3]);
});

test("측정값: 「-」 · 점검 · 3시간 넘음 · 자리를 모르는 곳은 빼고, 그 물질만 다음 가까운 곳에서", () => {
  const s = toStations([
    row("강남구", "-", "19"), row("서초구", "40", "50", "2026-12-25 11:00"), row("송파구", "61", "22", "2026-12-25 13:00"),
    row("강동구", "33", "12", undefined, { pm10Flag: "점검및교정" }), row("모르는곳", "1", "1"), row("중구", "20", "10", undefined, { sidoName: "부산" }),
  ], places, NOW);
  assert.deepEqual(s.map((x) => [x[0], x[3], x[4]]), [["강남구", null, 19], ["송파구", 61, 22], ["강동구", null, 12]]);
  const here = airHere({ v: 1, fetchedAt: NOW, stations: s, outlook: {}, uv: null }, SEOUL, NOW);
  assert.deepEqual([here.pm25.station, here.pm25.value, here.pm10.station, here.pm10.value, here.pm10.at], ["강남구", 19, "송파구", 61, "2026-12-25T13:00"]);
  // 파일이 묵으면 브라우저에서도 3시간에 끊는다
  const later = airHere({ v: 1, fetchedAt: NOW, stations: s, outlook: {}, uv: null }, SEOUL, Date.parse("2026-12-25T17:01:00+09:00"));
  assert.deepEqual([later.pm10, later.pm25], [null, null]);
  // 20km 안에 없으면 비운다
  assert.equal(airHere({ v: 1, fetchedAt: NOW, stations: s, outlook: {}, uv: null }, { key: "부산 중구", lat: 35.1, lng: 129.03 }, NOW).pm10, null);
});

test("시각: 24:00 은 다음 날 0시, 이상한 글은 null", () => {
  assert.equal(airTime("2026-12-25 24:00"), "2026-12-26T00:00");
  assert.equal(airTime("-"), null);
});

test("예보 등급: 늦은 발표가 이기고, 고른 날만, 모르는 글은 뺀다", () => {
  assert.deepEqual(parseGrades("서울 : 매우나쁨,제주: 좋음, 경기북부 : 예보없음"), { 서울: 3, 제주: 0 });
  const r = (dataTime, informCode, informData, informGrade) => ({ dataTime, informCode, informData, informGrade });
  assert.deepEqual(toOutlook([
    r("2026-12-25 11시 발표", "PM25", "2026-12-25", "서울 : 나쁨"), r("2026-12-25 05시 발표", "PM25", "2026-12-25", "서울 : 보통"),
    r("2026-12-24 23시 발표", "PM10", "2026-12-25", "서울 : 보통"), r("2026-12-25 11시 발표", "O3", "2026-12-25", "서울 : 나쁨"), r("2026-12-25 11시 발표", "PM10", "2026-12-27", "서울 : 좋음"),
  ], ["2026-12-25", "2026-12-26"]), { "2026-12-25": { 서울: [1, 2] } });
});

test("권역: 모든 동네가 예보 권역에 들고, 자료마다 다른 곳은 두 권역이 같을 때만", () => {
  const known = new Set(["서울", "제주", "전남", "전북", "광주", "경남", "경북", "울산", "대구", "부산", "충남", "충북", "세종", "대전", "영동", "영서", "경기남부", "경기북부", "인천"]);
  for (const r of REGIONS) for (const z of airZones(r.key)) assert.ok(known.has(z), `${r.key} → ${z}`);
  assert.deepEqual([airZones("전남광주 북구"), airZones("전남광주 여수시"), airZones("강원 강릉시"), airZones("경기 고양시")], [["광주"], ["전남"], ["영동"], ["경기북부"]]);
  const here = (north, south) => airHere({ v: 1, fetchedAt: NOW, stations: [], uv: null, outlook: { "2026-12-25": { 경기북부: [1, north], 경기남부: [1, south] } } }, { key: "경기 구리시", lat: 37.59, lng: 127.13 }, NOW).days["2026-12-25"];
  assert.deepEqual([here(2, 2), here(2, 1)], [{ pm10: 1, pm25: 2 }, { pm10: 1, pm25: null }]);
  assert.equal(sidoOf("광주"), "전남광주");
});

test("자외선: 발표 시각부터 3시간마다 받은 값만, 빈 값은 없음", () => {
  const uv = toUv([{ areaNo: "1168000000", date: "2026122506", h0: "0", h3: "1", h6: "2", h9: "", h12: "0" }], { "서울 강남구": ["11680"], "부산 중구": ["26110"] });
  assert.deepEqual(airHere({ v: 1, fetchedAt: NOW, stations: [], outlook: {}, uv }, SEOUL, NOW).uv, { "2026-12-25T06": 0, "2026-12-25T09": 1, "2026-12-25T12": 2, "2026-12-25T18": 0 });
  assert.equal(uv.at["부산 중구"], undefined);
  // 새 코드의 줄이 없으면 옛 코드, 그것도 없으면 시 · 도
  const old = toUv([{ areaNo: "2917000000", date: "2026122506", h0: "4" }, { areaNo: "4600000000", date: "2026122506", h0: "5" }], { "전남광주 북구": ["12300", "29170"], "전남광주 여수시": ["12130", "46130"] });
  assert.deepEqual([old.at["전남광주 북구"][0], old.at["전남광주 여수시"][0]], [4, 5]);
});

test("측정소 표: 이름이 겹치지 않고 모든 동네의 20km 안에 한 곳은 있음", () => {
  assert.equal(new Set(places.map((p) => p[0])).size, places.length);
  for (const r of REGIONS) assert.ok(places.some((p) => Math.hypot((p[2] - r.lat) * 111, (p[3] - r.lng) * 88) <= 20), r.key);
  assert.equal(AIR_GRADES.length, 4);
});

const SECRET = "test+key/with=signs";
function run(mode) {
  const dir = mkdtempSync(join(tmpdir(), "air-")), out = join(dir, "weather-data/air.json");
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--import", "./tests/support/air-api-stub.mjs", "scripts/air-forecast.mjs"], { cwd: SITE, encoding: "utf8", env: { ...process.env, AIR_STUB: mode, AIR_OUT: out, AIR_RETRY_MS: "1", DATA_GO_KR_SERVICE_KEY: mode === "none" ? "" : SECRET } });
  const file = existsSync(out) ? readFileSync(out, "utf8") : null;
  rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 0, r.stderr);
  for (const s of [r.stdout, r.stderr, file ?? ""]) for (const k of [SECRET, encodeURIComponent(SECRET), new URLSearchParams({ a: SECRET }).toString().slice(2)]) assert.ok(!s.includes(k), "열쇠가 찍힘");
  return { file: file && JSON.parse(file), log: r.stdout, calls: (r.stdout.match(/^CALL (?!getUV)/gm) ?? []).length };
}
test("도구: 다 받으면 측정 · 등급 · 자외선이 한 파일에, 에어코리아 호출은 2번", () => {
  const { file, calls } = run("ok");
  assert.deepEqual(file.stations.map((s) => [s[0], s[3], s[4]]), [["강남구", 42, 19], ["건국동", 12, 9]]);
  assert.deepEqual(Object.values(file.outlook).map((d) => d["서울"]), [[1, 2], [0, 3]]);
  assert.equal(file.uv.at["서울 강남구"][2], 3);
  assert.ok(file.uv.at["부산 해운대구"], "그 구 줄이 없으면 시 · 도 줄");
  assert.equal(calls, 2);
});
test("도구: 새벽에는 어제 발표를 쓴다", () => { const { file, calls } = run("dawn"); assert.equal(Object.keys(file.outlook).length, 2); assert.equal(calls, 3); });
test("도구: 하나가 실패해도 나머지는 남고, 다 실패하면 빈 파일, 열쇠가 없으면 파일 없음, 늘 0으로 끝난다", () => {
  const noair = run("noair"); assert.deepEqual([noair.file.stations, noair.file.outlook], [[], {}]); assert.ok(noair.file.uv); assert.ok(noair.calls <= 12);
  const nouv = run("nouv"); assert.equal(nouv.file.uv, null); assert.equal(nouv.file.stations.length, 2);
  const { stations, outlook, uv } = run("keyerr").file; assert.deepEqual([stations, outlook, uv], [[], {}, null]);
  assert.equal(run("none").file, null);
});
