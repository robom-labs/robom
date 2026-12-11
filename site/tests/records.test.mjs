// 기록 lib(lib/records) 시험 — MASTER_PLAN_V2 ⑥-5 · ⑨ 4: 파일 가져오기 · 10초 적기 · 달 보기 · 연속 주 · 개인 최고.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/records/index.ts");
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} ≠ ${b}`);

// ── 시험 자료 만들기: 북쪽으로 곧게, 1km 5분(초속 3.333m), 5초마다 한 점 ──
const M_PER_DEG = (Math.PI / 180) * 6_371_008.8;
const START = Date.UTC(2026, 11, 5, 21, 30, 0); // 한국 12/6 06:30
/** km 를 pace(초/km)로 달린 점들. pauseAt(m)에서 pauseSec 만큼 서 있음. */
function course({ km = 5, pace = 300, step = 5, pauseAt = null, pauseSec = 0, climb = 0 } = {}) {
  const speed = 1000 / pace;
  const points = [];
  let t = 0;
  let paused = false;
  for (let d = 0; d <= km * 1000 + 1e-6; d += speed * step) {
    if (pauseAt !== null && !paused && d >= pauseAt) {
      paused = true;
      for (let w = step; w <= pauseSec; w += step) points.push({ t: START + (t + w) * 1000, d, lat: 37.5 + d / M_PER_DEG, lon: 127, ele: 20 + (climb * d) / (km * 1000) });
      t += pauseSec;
    }
    points.push({ t: START + t * 1000, d, lat: 37.5 + d / M_PER_DEG, lon: 127, ele: 20 + (climb * d) / (km * 1000) });
    t += step;
  }
  return points.sort((a, b) => a.t - b.t);
}
const iso = (ms) => new Date(ms).toISOString();
const gpxOf = (points, { time = true, type = "running", hr = 150 } = {}) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Robom &amp; Test" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">\n<trk><name>아침 달리기</name><type>${type}</type><trkseg>\n` +
  points.map((p) => `<trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}"><ele>${p.ele.toFixed(1)}</ele>${time ? `<time>${iso(p.t)}</time>` : ""}<extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${hr}</gpxtpx:hr><gpxtpx:cad>86</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions></trkpt>`).join("\n") +
  `\n</trkseg></trk></gpx>`;
const tcxOf = (points, sport = "Running") =>
  `<?xml version="1.0"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="${sport}"><Id>${iso(points[0].t)}</Id><Lap><Track>\n` +
  points.map((p, i) => `<Trackpoint><Time>${iso(p.t)}</Time><Position><LatitudeDegrees>${p.lat}</LatitudeDegrees><LongitudeDegrees>${p.lon}</LongitudeDegrees></Position><AltitudeMeters>${p.ele}</AltitudeMeters><DistanceMeters>${p.d.toFixed(2)}</DistanceMeters><HeartRateBpm><Value>${140 + (i % 2) * 20}</Value></HeartRateBpm><Extensions><ns3:TPX><ns3:RunCadence>88</ns3:RunCadence></ns3:TPX></Extensions></Trackpoint>`).join("\n") +
  `\n</Track></Lap><Creator><Name>Forerunner 265</Name></Creator></Activity></Activities></TrainingCenterDatabase>`;

/** FIT 파일 만들기(규격대로: 머리 14 · 정의 줄 · 자료 줄 · 끝 CRC 2). big = 기록 줄을 큰 끝(빅 엔디안)으로. */
function fitOf(points, { big = false, sport = 1, compressed = false } = {}) {
  const out = [];
  const u8 = (v) => out.push(v & 0xff);
  const put = (v, n, be) => {
    const b = [];
    for (let i = 0; i < n; i += 1) b.push(Number((BigInt.asUintN(n * 8, BigInt(Math.trunc(v))) >> BigInt(8 * i)) & 0xffn));
    out.push(...(be ? b.reverse() : b));
  };
  const define = (local, global, fields, be = false) => {
    u8(0x40 | local); u8(0); u8(be ? 1 : 0); put(global, 2, be); u8(fields.length);
    for (const [num, size, base] of fields) { u8(num); u8(size); u8(base); }
  };
  // 파일 정보(0): 만든 곳 = 1(Garmin)
  define(0, 0, [[1, 2, 0x84]]);
  u8(0); put(1, 2);
  // 모르는 줄(999): 건너뛰어야 함
  define(2, 999, [[0, 4, 0x86], [1, 1, 0x02]]);
  u8(2); put(12345, 4); u8(7);
  // 기록(20): 시각 · 위도 · 경도 · 거리 · 심박 · 케이던스 · 높이
  define(1, 20, [[253, 4, 0x86], [0, 4, 0x85], [1, 4, 0x85], [5, 4, 0x86], [3, 1, 0x02], [4, 1, 0x02], [2, 2, 0x84]], big);
  // 줄인 시각용 정의(3): 시각 칸 없이 거리 · 심박만
  if (compressed) define(3, 20, [[5, 4, 0x86], [3, 1, 0x02]]);
  const fitSec = (ms) => Math.round((ms - Date.UTC(1989, 11, 31)) / 1000);
  points.forEach((p, i) => {
    if (compressed && i > 0 && i % 2 === 1) {
      u8(0x80 | (3 << 5) | (fitSec(p.t) & 0x1f)); put(Math.round(p.d * 100), 4); u8(152);
      return;
    }
    u8(1); put(fitSec(p.t), 4, big); put(Math.round((p.lat * 2 ** 31) / 180), 4, big); put(Math.round((p.lon * 2 ** 31) / 180), 4, big);
    put(Math.round(p.d * 100), 4, big); u8(i === 0 ? 0xff : 152); u8(87); put(Math.round((p.ele + 500) * 5), 2, big);
  });
  // 세션(18): 종목
  define(4, 18, [[5, 1, 0x00]]);
  u8(4); u8(sport);
  const head = [14, 0x20, 0, 0, 0, 0, 0, 0, 0x2e, 0x46, 0x49, 0x54, 0, 0];
  new DataView(Uint8Array.from(head).buffer).setUint32(4, out.length, true);
  const sized = Uint8Array.from(head);
  new DataView(sized.buffer).setUint32(4, out.length, true);
  return Uint8Array.from([...sized, ...out, 0, 0]);
}

const okRun = (result) => {
  assert.ok(result.ok, result.ok ? "" : result.error);
  return result.run;
};

test("GPX: 5km · 1km 5분 · 2분 멈춤 → 거리 · 움직인 시간 · 1km 구간 · 한국 날짜", () => {
  const run = okRun(R.importFile("morning.gpx", gpxOf(course({ pauseAt: 2500, pauseSec: 120, climb: 40 }))));
  assert.equal(run.source, "gpx");
  assert.equal(run.creator, "Robom & Test");
  near(run.km, 5, 0.01, "거리");
  near(run.sec, 1500, 6, "움직인 시간(멈춘 2분은 빼요)");
  near(run.elapsedSec, 1620, 6, "처음부터 끝까지");
  near(run.paceSec, 300, 2, "페이스");
  assert.equal(run.date, "2026-12-06", "UTC 12/5 21:30 = 한국 12/6");
  assert.equal(run.startIso, "2026-12-05T21:30:00.000Z");
  assert.equal(run.splits.length, 5);
  for (const split of run.splits) near(split.sec, 300, 6, "1km 구간");
  near(run.splits.reduce((sum, split) => sum + split.sec, 0), run.sec, 2, "구간 합 = 움직인 시간");
  near(run.elevGainM, 40, 4, "오르막");
  near(run.splits.reduce((sum, split) => sum + split.elev, 0), 40, 1, "구간 오르내림 합");
  assert.equal(run.hrAvg, 150);
  assert.equal(run.hrMax, 150);
  assert.equal(run.cadence, 172, "한 발 86 → 두 발 172");
  assert.ok(run.line.length >= 2 && run.line.length <= 201, `선 점 ${run.line.length}`);
  assert.deepEqual(run.line[0], [37.5, 127]);
});

test("GPX: 마지막 칸은 남은 거리 · 위치가 튄 점은 버려요", () => {
  const run = okRun(R.importFile("a.gpx", gpxOf(course({ km: 3.4 }))));
  near(run.km, 3.4, 0.02);
  assert.equal(run.splits.length, 4);
  near(run.splits[3].sec, 120, 8, "남은 400m");
  const points = course({ km: 2 });
  points[100] = { ...points[100], lat: points[100].lat + 0.05 }; // 5.5km 튐
  const jumped = okRun(R.importFile("a.gpx", gpxOf(points)));
  near(jumped.km, 2, 0.05, "튄 점은 거리에 안 들어가요");
});

test("TCX: 기기가 적은 누적 거리 · 심박 · 케이던스(접두어 붙은 칸)", () => {
  const run = okRun(R.importFile("run.tcx", tcxOf(course({ km: 10, pace: 330 }))));
  assert.equal(run.source, "tcx");
  assert.equal(run.creator, "Forerunner 265");
  near(run.km, 10, 0.02);
  near(run.sec, 3300, 6);
  assert.equal(run.splits.length, 10);
  near(run.hrAvg, 150, 1);
  assert.equal(run.hrMax, 160);
  assert.equal(run.cadence, 176);
});

test("FIT: 작은 끝 · 큰 끝 · 줄인 시각 · 모르는 줄 건너뛰기 · 값 없음 칸", () => {
  const points = course({ km: 5, pace: 360, step: 4 });
  for (const option of [{}, { big: true }, { compressed: true }]) {
    const bytes = fitOf(points, option);
    assert.equal(R.sniffKind("x.fit", bytes), "fit");
    const track = R.parseFit(bytes);
    assert.equal(track.points.length, points.length, JSON.stringify(option));
    assert.equal(track.sport, "running");
    assert.equal(track.creator, "Garmin");
    assert.equal(track.points[0].hr, null, "0xFF = 값 없음");
    near(track.points[2].lat, points[2].lat, 1e-6);
    near(track.points[2].ele, points[2].ele, 0.2);
    assert.equal(track.points[2].t, points[2].t);
    assert.equal(track.points[1].t, points[1].t, "줄인 시각도 같은 때");
    const run = okRun(R.importFile("watch.fit", bytes));
    near(run.km, 5, 0.01);
    near(run.sec, 1800, 6);
    assert.equal(run.hrAvg, 152);
    if (!option.compressed) assert.equal(run.cadence, 174);
    assert.equal(run.date, "2026-12-06");
  }
});

test("틀린 파일에는 까닭 한 줄(가짜 숫자 없음)", () => {
  const E = R.IMPORT_ERROR;
  const err = (result) => {
    assert.equal(result.ok, false);
    return result.error;
  };
  assert.equal(err(R.importFile("photo.jpg", "not a track")), E.kind);
  assert.equal(err(R.importFile("x.fit", new Uint8Array([1, 2, 3]))), E.kind);
  assert.equal(err(R.importFile("course.gpx", gpxOf(course({ km: 5 }), { time: false }))), E.noTime);
  assert.equal(err(R.importFile("empty.gpx", `<gpx version="1.1"><trk><trkseg></trkseg></trk></gpx>`)), E.empty);
  assert.equal(err(R.importFile("short.gpx", gpxOf(course({ km: 0.1 })))), E.short);
  assert.equal(err(R.importFile("car.gpx", gpxOf(course({ km: 20, pace: 100 })))), E.fast);
  assert.match(err(R.importFile("bike.gpx", gpxOf(course({ km: 20, pace: 200 }), { type: "cycling" }))), /^자전거 기록이에요/);
  assert.match(err(R.importFile("bike.tcx", tcxOf(course({ km: 20, pace: 200 }), "Biking"))), /^자전거 기록이에요/);
  const cut = fitOf(course({ km: 1 })).slice(0, 120);
  new DataView(cut.buffer).setUint32(4, 100000, true);
  assert.equal(err(R.importFile("cut.fit", cut)), E.broken);
  for (const text of Object.values(E)) assert.ok(text.length <= 60 && !/[A-Za-z]{6,}/.test(text.replace(/GPX|TCX|FIT/g, "")), text);
});

test("서버에 보내는 요약: 좌표 · 원본 없음 · 서버 범위 안 · 파일 지문", async () => {
  const text = gpxOf(course({ pauseAt: 1000, pauseSec: 60 }));
  const bytes = new TextEncoder().encode(text);
  const result = await R.importBlob({ name: "a.gpx", size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
  assert.ok(result.ok);
  assert.match(result.hash, /^[a-f0-9]{64}$/);
  assert.equal(result.hash, await R.fileHash(bytes));
  const input = R.logRunInput(result.run, result.hash);
  assert.deepEqual(Object.keys(input).sort(), ["avg_hr", "cadence_spm", "completed_at", "distance_km", "duration_sec", "elevation_gain_m", "file_kind", "import_hash", "kind", "max_hr", "source"]);
  for (const banned of ["file", "gpx", "points", "route", "polyline", "track", "coords", "lat", "lon", "file_name"]) assert.ok(!(banned in input), banned);
  assert.equal(input.source, "FILE_IMPORT");
  assert.equal(input.file_kind, "gpx");
  assert.match(String(input.distance_km), /^\d{1,3}(\.\d{1,3})?$/);
  assert.ok(input.duration_sec >= 60 && input.duration_sec <= 86400);
  assert.equal(input.completed_at, new Date(START + result.run.elapsedSec * 1000).toISOString());
  assert.equal(R.logRunInput({ ...result.run, sec: 30 }, result.hash), null, "1분보다 짧으면 서버가 안 받아요");
  assert.equal(R.logRunInput(result.run, "xyz"), null);
  const big = await R.importBlob({ name: "a.gpx", size: R.IMPORT_MAX_BYTES + 1, arrayBuffer: async () => { throw new Error("읽으면 안 됨"); } });
  assert.equal(big.error, R.IMPORT_ERROR.big);
  assert.ok(R.sameRun({ date: "2026-12-06", km: 5, sec: 1500 }, { date: "2026-12-06", km: 5.1, sec: 1520 }));
  assert.ok(!R.sameRun({ date: "2026-12-06", km: 5, sec: 1500 }, { date: "2026-12-07", km: 5, sec: 1500 }));
  assert.ok(!R.sameRun({ date: "2026-12-06", km: 5, sec: 1500 }, { date: "2026-12-06", km: 6, sec: 1500 }));
});

test("10초 적기: 거리 · 시간 → 페이스, 틀리면 오류 한 줄", () => {
  const Q = R.QUICK_ERROR;
  const base = { date: "2026-12-10", today: "2026-12-11" };
  const good = R.quickRun({ ...base, km: "5", time: "28:30", feel: 4 });
  assert.deepEqual({ ...good }, { ok: true, km: 5, sec: 1710, paceSec: 342, date: "2026-12-10", feel: 4 });
  assert.equal(R.parseKm("5,2 km"), 5.2);
  assert.equal(R.parseKm("21.0975"), null, "소수 셋째 자리까지(서버와 같음)");
  assert.equal(R.parseKm("21.097"), 21.097);
  assert.equal(R.parseKm("다섯"), null);
  assert.equal(R.parseDuration("1:02:30"), 3750);
  assert.equal(R.parseDuration("28"), 1680);
  assert.equal(R.parseDuration("28분 30초"), 1710);
  assert.equal(R.parseDuration("1시간 2분"), 3720);
  assert.equal(R.parseDuration("28:75"), null);
  assert.equal(R.parseDuration("1:75:00"), null);
  assert.equal(R.parseDuration("90:00"), 5400, "시간 없이 90분");
  const err = (input) => R.quickRun({ ...base, ...input }).error;
  assert.equal(err({ km: "", time: "28:30" }), Q.km);
  assert.equal(err({ km: "0.05", time: "28:30" }), Q.kmRange);
  assert.equal(err({ km: "400", time: "28:30" }), Q.kmRange);
  assert.equal(err({ km: "5", time: "abc" }), Q.time);
  assert.equal(err({ km: "0.2", time: "0:30" }), Q.timeRange);
  assert.equal(err({ km: "10", time: "15:00" }), Q.fast);
  assert.equal(err({ km: "1", time: "45:00" }), Q.slow);
  assert.equal(err({ km: "5", time: "28:30", date: "2026-12-12" }), Q.date);
  assert.equal(R.quickRun({ ...base, km: "5", time: "28:30", feel: 9 }).feel, null);
});

test("기기 저장(robom:log:v1): 적기 · 파일 · 같은 파일 두 번 막기 · 지우기 · 깨진 값", () => {
  const map = new Map();
  const store = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => void map.set(key, value) };
  assert.deepEqual(R.readLog(store), []);
  const quick = R.quickRun({ km: "5", time: "28:30", date: "2026-12-10", today: "2026-12-11" });
  const a = R.addQuick(quick, store, 1000);
  assert.equal(a.from, "quick");
  const run = okRun(R.importFile("a.gpx", gpxOf(course({ km: 3 }))));
  const first = R.addImported(run, "a".repeat(64), store, 2000);
  assert.equal(first.duplicate, false);
  const again = R.addImported(run, "a".repeat(64), store, 3000);
  assert.equal(again.duplicate, true);
  assert.equal(again.run.id, first.run.id);
  const all = R.readLog(store);
  assert.deepEqual(all.map((item) => item.date), ["2026-12-10", "2026-12-06"], "새 날짜가 앞");
  assert.ok(!map.get(R.LOG_STORAGE_KEY).includes("37.5"), "좌표는 기기에도 안 남겨요");
  assert.ok(R.markSynced(a.id, "srv-1", store));
  assert.equal(R.readLog(store).find((item) => item.id === a.id).serverId, "srv-1");
  assert.ok(R.removeRun(a.id, store));
  assert.ok(!R.removeRun(a.id, store));
  assert.equal(R.readLog(store).length, 1);
  assert.deepEqual(R.parseLog("{깨짐"), []);
  assert.deepEqual(R.parseLog(JSON.stringify({ v: 1, runs: [{ id: "x", date: "어제", km: 5, sec: 10, from: "quick", at: 1 }, { id: "y", date: "2026-12-01", km: -1, sec: 10, from: "quick", at: 1 }] })), []);
  assert.equal(R.addQuick(quick, { getItem: () => null, setItem: () => { throw new Error("꽉 참"); } }), null, "저장이 안 되면 됐다고 하지 않아요");
  assert.equal(R.addQuick(quick, null), null);
});

const lite = (id, date, km, sec = km * 330) => ({ id, date, km, sec });

test("연속 주: 일요일 ~ 토요일 · 이번 주를 아직 안 달렸어도 안 끊김 · 가장 길었던 주", () => {
  // 2026-12-11 은 금요일. 이번 주 = 12/6(일) ~ 12/12(토)
  const runs = [lite("a", "2026-11-17", 5), lite("b", "2026-11-22", 5), lite("c", "2026-11-28", 8), lite("d", "2026-12-01", 5), lite("e", "2026-10-01", 5), lite("f", "2026-10-06", 5), lite("g", "2026-10-13", 5), lite("h", "2026-10-20", 5), lite("i", "2026-10-27", 5)];
  const before = R.streak(runs, "2026-12-11");
  assert.deepEqual(before, { weeks: 3, best: 5, thisWeek: false, since: "2026-11-15" }, "11/15 · 11/22 · 11/29 주");
  const after = R.streak([...runs, lite("z", "2026-12-07", 3)], "2026-12-11");
  assert.deepEqual(after, { weeks: 4, best: 5, thisWeek: true, since: "2026-11-15" });
  assert.equal(R.streak(runs, "2026-12-13").weeks, 0, "한 주를 통째로 쉬면 끊겨요");
  assert.deepEqual(R.streak([], "2026-12-11"), { weeks: 0, best: 0, thisWeek: false, since: null });
  assert.equal(R.streak([lite("x", "2026-12-20", 5)], "2026-12-11").weeks, 0, "앞날 기록은 안 세요");
  assert.equal(R.streak([lite("a", "2026-12-06", 5), lite("b", "2026-12-05", 5)], "2026-12-06").weeks, 2, "일요일과 토요일은 다른 주");
  const cells = R.recentWeeks([...runs, lite("z", "2026-12-07", 3), lite("z2", "2026-12-07", 2)], "2026-12-11", 6);
  assert.deepEqual(cells.map((cell) => cell.start), ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06"]);
  assert.deepEqual(cells.map((cell) => cell.done), [false, false, true, true, true, true]);
  assert.deepEqual(cells[5], { start: "2026-12-06", km: 5, runs: 2, days: 1, done: true, current: true });
  assert.equal(cells[3].km, 13);
});

test("개인 최고: 구간 자료가 있으면 기록 안의 가장 빠른 구간 · 없으면 거의 같은 거리만", () => {
  const split = (secs) => secs.map((sec) => ({ sec, elev: 0 }));
  const runs = [
    lite("easy5", "2026-11-01", 5, 1650),
    lite("fast5", "2026-11-08", 5.02, 1500),
    lite("ten", "2026-11-15", 10, 3300),
    { ...lite("prog", "2026-11-20", 8, 2520), splits: split([360, 345, 330, 315, 300, 300, 290, 280]) },
    lite("six", "2026-11-25", 6, 1500), // 5km 보다 20% 길어요: 구간 자료 없이 5K 기록으로 세지 않아요
  ];
  const bests = R.personalBests(runs);
  assert.deepEqual(bests.byDistance.map((best) => best.key), ["1k", "5k", "10k"]);
  const [k1, k5, k10] = bests.byDistance;
  assert.deepEqual([k1.runId, k1.sec, k1.whole], ["prog", 280, false], "1K = 빌드업의 마지막 1km");
  assert.deepEqual([k5.runId, k5.sec], ["prog", 1485], "5K = 빌드업의 마지막 5km(315+300+300+290+280)");
  assert.deepEqual([k10.runId, k10.sec, k10.whole], ["ten", 3300, true]);
  assert.deepEqual(bests.longest, { km: 10, runId: "ten", date: "2026-11-15" });
  near(R.timeAt(runs[1], 5000).sec, 1500 * (5 / 5.02), 0.01, "5.02km → 5km 만큼의 시간");
  assert.equal(R.timeAt(runs[4], 5000), null);
  assert.equal(R.timeAt(lite("bad", "2026-11-01", 5, 100), 5000), null, "말이 안 되는 페이스는 안 세요");

  const added = lite("new5", "2026-12-06", 5, 1440);
  assert.deepEqual(R.newBests(runs, added), [{ key: "5k", label: "5K", sec: 1440, gainSec: 45 }]);
  assert.deepEqual(R.newBests(runs, lite("slow5", "2026-12-06", 5, 1700)), []);
  assert.deepEqual(R.newBests([], lite("first", "2026-12-06", 12, 4200)), [{ key: "longest", label: "가장 긴 달리기", km: 12, gainSec: null }]);
  assert.deepEqual(R.newBests([], lite("first10", "2026-12-06", 10, 3300)).map((best) => [best.key, best.gainSec]), [["10k", null], ["longest", null]]);
});

test("달 보기: 일요일부터 · 색 단계 · 이번 달 합계 · 지난달 같은 날까지와 견주기", () => {
  const runs = [lite("a", "2026-12-01", 5, 1650), lite("b", "2026-12-06", 12, 4200), lite("c", "2026-12-06", 3, 1080), lite("d", "2026-12-10", 21.1, 7500), lite("p1", "2026-11-05", 8, 2700), lite("p2", "2026-11-25", 30, 10800), lite("n", "2026-12-20", 9, 0)];
  const view = R.monthView(runs, "2026-12", "2026-12-11");
  assert.equal(view.weeks.length, 5, "2026년 12월: 12/1 화 ~ 12/31 목");
  assert.ok(view.weeks.every((week) => week.length === 7));
  assert.equal(view.weeks[0][0].date, "2026-11-29");
  assert.equal(view.weeks[0][0].inMonth, false);
  assert.equal(view.weeks[4][6].date, "2027-01-02");
  const cell = (date) => view.weeks.flat().find((item) => item.date === date);
  assert.deepEqual(cell("2026-12-06"), { date: "2026-12-06", day: 6, inMonth: true, km: 15, runs: 2, level: 3, today: false, future: false, ids: ["b", "c"] });
  assert.equal(cell("2026-12-01").level, 2);
  assert.equal(cell("2026-12-10").level, 4);
  assert.equal(cell("2026-12-11").today, true);
  assert.equal(cell("2026-12-12").future, true);
  assert.equal(cell("2026-12-02").level, 0);
  assert.deepEqual([R.dayLevel(0), R.dayLevel(4.9), R.dayLevel(5), R.dayLevel(9.9), R.dayLevel(17.9), R.dayLevel(18)], [0, 1, 2, 2, 3, 4]);
  assert.deepEqual(view.totals, { km: 50.1, runs: 5, days: 4, sec: 14430, paceSec: Math.round(14430 / 41.1), longestKm: 21.1 });
  assert.equal(view.diffKm, 42.1, "지난달 11일까지는 8km");
  assert.deepEqual([view.prevKey, view.nextKey], ["2026-11", "2027-01"]);
  assert.equal(R.monthView(runs, "2026-11", "2026-12-11").diffKm, 38, "지난 달을 볼 때는 그 앞 달 전체와");
  assert.equal(R.shiftMonth("2026-01", -1), "2025-12");
  assert.equal(R.monthView([], "2027-02", "2026-12-11").weeks.length, 5, "2027년 2월: 월요일 시작 28일");
});
