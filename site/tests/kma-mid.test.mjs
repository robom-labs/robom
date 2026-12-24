// 앞으로 10일이 하루 여덟 번 배포 가운데 언제 봐도 끊기지 않는지, 나흘 뒤부터 기온이 있는지. scripts/kma-forecast.mjs 를 흉내 낸 답으로 통째로 돌린다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";
import { REGIONS } from "../data/regions.ts";
import { carryDays, carryTemps, midDays, midTemps, midTimes } from "../lib/weather/kma-mid-build.ts";

const SITE = fileURLToPath(new URL("..", import.meta.url));
const ZONES = JSON.parse(readFileSync(join(SITE, "data/kma-temp-zones.json"), "utf8")).zones;
const root = mkdtempSync(join(tmpdir(), "kma-"));
after(() => rmSync(root, { recursive: true, force: true }));
const SECRET = "test+key/with=signs";
let n = 0;
/** 배포 한 번. live = 그때 사이트에 올라가 있던 폴더. */
function deploy(at, { mode = "ok", live = "" } = {}) {
  const dir = join(root, String(n += 1)), log = `${dir}.log`;
  writeFileSync(log, "");
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--import", "./tests/support/kma-api-stub.mjs", "scripts/kma-forecast.mjs"], {
    cwd: SITE, encoding: "utf8", env: { ...process.env, KMA_OUT_DIR: join(dir, "kma"), KMA_RETRY_MS: "1", STUB_NOW: at, STUB_MODE: mode, STUB_LIVE: live && join(live, "kma-mid"), STUB_LOG: log, DATA_GO_KR_SERVICE_KEY: SECRET },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const k of [SECRET, encodeURIComponent(SECRET), new URLSearchParams({ a: SECRET }).toString().slice(2)]) assert.ok(!(r.stdout + r.stderr).includes(k), "열쇠가 찍힘");
  const calls = readFileSync(log, "utf8").split("\n").reduce((o, l) => { const k = l.split(" ")[0]; if (k) o[k] = (o[k] ?? 0) + 1; return o; }, {});
  return { dir, calls, out: r.stdout };
}
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
/** 화면(ui-src/real-a.js 의 ten)과 같은 규칙: 시간별 자료가 8줄 넘게 있으면 단기, 아니면 중기. 오늘부터 10일 가운데 없는 날 · 기온이 없는 날. */
function gaps(dir, at) {
  const hours = read(dir, "kma/59-127.json").hours, mid = read(dir, "kma-mid/11B00000.json").days;
  const ta = existsSync(join(dir, "kma-mid/ta.json")) ? read(dir, "kma-mid/ta.json") : null, temps = ta?.temps[ta.zones["서울 마포구"]] ?? {};
  const days = Array.from({ length: 10 }, (_, i) => new Date(Date.parse(at) + (9 + 24 * i) * 3_600_000).toISOString().slice(0, 10));
  const short = days.map((d, i) => i < 2 || hours.filter((h) => h.time.startsWith(d)).length > 7);
  return { none: days.filter((d, i) => !short[i] && !mid.some((m) => m.date === d)), cold: days.filter((d, i) => !short[i] && !temps[d]) };
}
const RUNS = ["02", "05", "08", "11", "14", "17", "20", "23"];

test("하루 여덟 번(제때 · 1시간 늦게): 오늘부터 10일이 날씨도 기온도 끊기지 않고, 기온은 새 발표 때만 받는다", () => {
  let live = deploy("2026-12-24T20:20:00+09:00").dir;
  const ta = [];
  for (const late of [20, 80]) for (const hour of RUNS) {
    const at = new Date(Date.parse(`2026-12-${late === 20 ? 25 : 26}T${hour}:00:00+09:00`) + late * 60_000).toISOString();
    const run = deploy(at, { live });
    assert.deepEqual(gaps(run.dir, at), { none: [], cold: [] }, `${hour}시 + ${late}분`);
    ta.push(run.calls.getMidTa ?? 0);
    live = run.dir;
  }
  const zones = new Set(Object.values(ZONES).map((z) => z[0])).size;
  assert.deepEqual(ta, [0, 0, 0, 0, 0, 0, zones, 0, 0, 0, 0, 0, 0, 0, zones, 0]);
});

test("지난 파일을 못 읽어도 배포는 나가고 10일이 이어진다", () => {
  for (const hour of ["05", "17", "20"]) { const at = `2026-12-25T${hour}:20:00+09:00`; assert.deepEqual(gaps(deploy(at, { mode: "nolive" }).dir, at), { none: [], cold: [] }, hour); }
});

test("최근 단기 발표가 비면 생기는 빈 날은 지난 파일에서 이어받고 발표 시각이 남는다", () => {
  const live = deploy("2026-12-25T17:20:00+09:00").dir, at = "2026-12-25T20:20:00+09:00";
  const run = deploy(at, { mode: "shortlate", live });
  assert.deepEqual(gaps(run.dir, at), { none: [], cold: [] });
  assert.equal(read(run.dir, "kma-mid/11B00000.json").days.find((d) => d.date === "2026-12-29").tmFc, "202612241800");
  assert.deepEqual(gaps(deploy(at, { mode: "shortlate" }).dir, at).none, ["2026-12-29"], "이어받을 것이 없으면 지어내지 않는다");
});

test("오늘 18시 발표가 아직 없으면 어제 발표로, 기온 승인이 안 됐으면 한 번만 부르고 비 확률은 그대로", () => {
  const at = "2026-12-25T18:35:00+09:00", live = deploy("2026-12-25T17:20:00+09:00").dir;
  assert.deepEqual(gaps(deploy(at, { mode: "midlate", live }).dir, at), { none: [], cold: [] });
  const denied = deploy("2026-12-25T20:20:00+09:00", { mode: "denied" });
  assert.equal(denied.calls.getMidTa, 1);
  assert.ok(!existsSync(join(denied.dir, "kma-mid/ta.json")));
  assert.match(denied.out, /중기기온 못 받음/);
  assert.deepEqual(gaps(denied.dir, "2026-12-25T20:20:00+09:00").none, []);
});

test("셈: 발표 시각, 사흘 넘은 발표와 지난 날은 안 씀, 기온은 둘 다 온 날만", () => {
  assert.deepEqual(midTimes(Date.parse("2026-12-25T18:29:00+09:00")), ["202612241800", "202612231800"]);
  assert.deepEqual(midTimes(Date.parse("2026-12-25T18:31:00+09:00")), ["202612251800", "202612241800"]);
  assert.deepEqual(midTimes(Date.parse("2027-01-01T00:10:00+09:00")), ["202612311800", "202612301800"]);
  assert.deepEqual(midDays({ rnSt5Am: 10, rnSt5Pm: 60, wf5Am: "맑음", wf5Pm: "비", rnSt8: 0 }, "202612241800"), [
    { date: "2026-12-29", pop: 60, am: { pop: 10, sky: "맑음" }, pm: { pop: 60, sky: "비" } }, { date: "2027-01-01", pop: 0 }]);
  assert.deepEqual(midTemps({ taMin5: -3, taMax5: 4, taMin6: 1, taMax7: 9 }, "202612241800"), { "2026-12-29": [-3, 4] });
  const now = Date.parse("2026-12-25T20:20:00+09:00"), prev = { tmFc: "202612241800", days: [{ date: "2026-12-24", pop: 1 }, { date: "2026-12-29", pop: 20 }, { date: "2026-12-30", pop: 30, tmFc: "202612221800" }, { date: "2026-12-31", pop: 40 }] };
  assert.deepEqual(carryDays([{ date: "2026-12-31", pop: 70 }], prev, now), [{ date: "2026-12-29", pop: 20, tmFc: "202612241800" }, { date: "2026-12-31", pop: 70 }]);
  assert.deepEqual(carryDays([], { days: "이상한 것" }, now), []);
  assert.deepEqual(carryTemps({}, prev, { "2026-12-29": [1, 2], "2026-12-30": [1, 2, "202612221800"] }, now), { "2026-12-29": [1, 2, "202612241800"] });
});

test("기온 구역 표: 모든 시 · 군 · 구에 구역이 있다", () => {
  for (const r of REGIONS) assert.match(ZONES[r.key]?.[0] ?? "", /^[12]1[A-H]\d{5}$/, r.key);
  assert.deepEqual([ZONES["서울 마포구"][1], ZONES["경기 광주시"][1], ZONES["전남광주 북구"][0], ZONES["대구 군위군"][0]], ["서울", "광주", "11F20501", "11H10707"]);
});

test("단기예보 마지막 하루의 비 · 바람 번호는 등급으로만 담기고 양 칸은 빈다", () => {
  for (const [hour, last, mode] of [["05", "2026-12-28", "ok"], ["17", "2026-12-29", "ok"], ["05", "2026-12-28", "shortlate"]]) {
    const { hours } = read(deploy(`2026-12-25T${hour}:20:00+09:00`, { mode }).dir, "kma/59-127.json");
    const far = hours.filter((h) => h.time > `${last}T00:00`), near = hours.filter((h) => h.time <= `${last}T00:00`);
    assert.ok(far.length >= 7);
    for (const h of far) assert.deepEqual([h.rain, h.wind, h.grade, h.feel], [null, null, { rain: 2, wind: 2 }, 3], h.time);
    for (const h of near) assert.deepEqual([h.rain, h.wind, "grade" in h], [0, 4.2, false], h.time);
  }
});
