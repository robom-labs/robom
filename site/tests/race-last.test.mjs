// 대회 빈칸(말씀 382): 올해 값이 없으면 지난 대회 값에 해를 적는다 · 새 화면 목록에는 날짜를 모르는 대회도 있다 · 접수 주소가 이어져 있다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { uiRaces } from "../scripts/lib/ui-data.mjs";

const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const text = (path) => readFile(new URL(path, import.meta.url), "utf8");
const { races } = await json("../data/races.json");
const venues = await json("../data/race-venues.json");
const last = await json("../data/race-last.json");
const factory = (await json("../../race-factory/last-editions.json")).last;
const rows = new Map(uiRaces(races, venues, () => [37.5, 127], last).map((row) => [row.i, row]));

test("지난 대회 값: 대회마다 해와 출처와 확인한 날이 있고 꼴이 맞다", () => {
  const ids = new Set(races.map((race) => race.id));
  for (const [id, item] of Object.entries(factory)) {
    assert.ok(ids.has(id), `${id}: 있는 대회`);
    assert.ok(item.edition === null || (item.edition >= 2020 && item.edition <= 2027), `${id}: 해`);
    assert.match(item.source, /^https?:\/\//, `${id}: 출처`);
    assert.match(item.checked, /^\d{4}-\d{2}-\d{2}$/, `${id}: 확인한 날`);
    if (item.start) assert.match(item.start, /^([01]\d|2[0-3]):[0-5]\d$/, `${id}: 출발 시각`);
    if (item.course) assert.doesNotMatch(item.course, /·|→/, `${id}: 코스 글`);
    if (item.capacity) assert.ok(item.capacity >= 50 && item.capacity <= 60_000, `${id}: 정원`);
  }
});

test("새 화면 자료: 날짜를 모르는 대회도 들어 있고, 지난 대회가 열린 달에 묶는다", () => {
  assert.equal(rows.size, races.length);
  for (const race of races) {
    const row = rows.get(race.id);
    assert.match(row.d, /^\d{4}-\d{2}-\d{2}$/, race.id);
    assert.equal(row.nd ?? 0, race.date ? 0 : race.prevDate ? 1 : 2, `${race.id}: 날짜 미정 표시`);
    if (race.date) assert.equal(row.d, race.date, race.id);
    else if (race.prevDate) assert.equal(row.d.slice(5, 7), race.prevDate.slice(5, 7), `${race.id}: 지난 대회의 달`);
    // 올해 값이 있으면 지난 대회 값을 함께 보내지 않는다.
    if (race.venue) assert.equal(row.h?.v, undefined, race.id);
    if (race.startTime) assert.equal(row.h?.t, undefined, race.id);
    if (race.distances.length) assert.equal(row.h?.k, undefined, race.id);
    assert.match(row.u, /^https?:\/\//, `${race.id}: 접수 또는 공식 주소`);
  }
});

test("새 화면: 참가 신청과 공식 사이트 버튼에 주소가 이어져 있고, PC 지도는 진짜 자리를 쓴다", async () => {
  assert.match(await text("../ui-src/real-a-late.js"), /url: x\.u, u: x\.u,/);
  assert.match(await text("../ui-pc/js/pc241_fn.js"), /if\(x\.at&&typeof M9!=='undefined'\)\{const q=M9\.pj\(x\.at\[0\],x\.at\[1\]\)/);
  assert.match(await text("../ui-pc/js/pc257_race.js"), /info\(s\.id\)\.exact\)\?\[\{id:'v'/, "자리를 모르면 대회장 핀을 찍지 않는다");
});
