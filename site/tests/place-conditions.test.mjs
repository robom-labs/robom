// 코스 조건 자료(D2): 모든 장소가 같은 다섯 칸(바닥·밤 조명·신호 건널목·식수대·화장실), 값은 정해진 모양이거나 null(모름 → 화면에서 숨김).
// 출처(OSM ODbL · 공중화장실 표준데이터)가 적혀 있고, 선이 없는 곳(실내)은 선에서 잰 칸이 모두 null, 두루누비 선은 신호 null.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = async (name) => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));
const doc = await read("place-conditions.json");
const { places, asOf } = await read("places.json");
const { courses } = await read("places-courses.json");
const KEYS = ["lit", "signals", "surface", "toilet", "water"];

test("코스 조건: 모든 장소 한 줄 · 같은 다섯 칸 · 출처와 기준일", () => {
  assert.match(doc.source, /OpenStreetMap/);
  assert.match(doc.source, /공중화장실표준데이터/);
  assert.match(doc.license, /^https:\/\/opendatacommons\.org\/licenses\/odbl\//);
  assert.match(doc.toiletSource, /이용허락범위 제한 없음/);
  assert.match(doc.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(doc.asOf >= asOf, "조건 기준일은 장소 자료 기준일 이후");
  assert.equal(doc.count, places.length);
  assert.deepEqual(Object.keys(doc.conditions).sort(), places.map((place) => place.id).sort(), "장소마다 한 줄, 남는 줄 없음");
  for (const place of places) {
    const row = doc.conditions[place.id];
    assert.deepEqual(Object.keys(row).sort(), KEYS, `${place.id}: 다섯 칸`);
    assert.ok(row.surface === null || ["포장", "흙길", "트랙", "데크", "섞임"].includes(row.surface), `${place.id}: 바닥 ${row.surface}`);
    assert.ok(row.lit === null || ["전 구간", "일부", "없음"].includes(row.lit), `${place.id}: 조명 ${row.lit}`);
    assert.ok(row.signals === null || (Number.isInteger(row.signals) && row.signals >= 0 && row.signals < 100), `${place.id}: 신호 ${row.signals}`);
    for (const [key, limit] of [["water", 300], ["toilet", 500]]) {
      const value = row[key];
      if (value === null) continue;
      assert.deepEqual(Object.keys(value), ["meters"], `${place.id}.${key}: 모양`);
      assert.ok(Number.isInteger(value.meters) && value.meters >= 0 && value.meters <= limit, `${place.id}.${key}: ${value.meters}m(${limit}m 안)`);
    }
    const course = courses[place.id];
    if (!course) for (const key of KEYS) assert.equal(row[key], null, `${place.id}: 선이 없으면 ${key} 모름`);
    else if (course.durunubi) for (const key of ["signals", "surface", "lit"]) assert.equal(row[key], null, `${place.id}: 두루누비 선은 OSM 길 태그가 없어 ${key} 모름`);
    else assert.ok(Number.isInteger(row.signals), `${place.id}: OSM 길로 만든 선은 신호 수가 있음`);
  }
});

test("코스 조건: 채운 몫이 줄지 않는다(바닥·조명·화장실)", () => {
  const filled = (key) => places.filter((place) => doc.conditions[place.id][key] !== null).length / places.length;
  assert.ok(filled("surface") >= 0.45, `바닥 ${(filled("surface") * 100).toFixed(0)}%`);
  assert.ok(filled("toilet") >= 0.85, `화장실 ${(filled("toilet") * 100).toFixed(0)}%`);
  assert.ok(filled("signals") >= 0.9, `신호 ${(filled("signals") * 100).toFixed(0)}%`);
});
