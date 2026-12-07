// 자료 고르기(2026-12-07): 같은 종류의 항목은 같은 칸을 가진다. 어떤 항목은 있고 어떤 항목은 없는 칸이 생기면 여기서 실패한다.
// - 칸마다 "진짜 값" 또는 "분명한 빈 표시"(대회 null = 주최 측 발표 전 · 장소 안내 found:false = 공식 안내 없음)만 있다. undefined·"" 없음.
// - 채운 비율(scripts/data-coverage.mjs)이 아래 바닥 밑으로 내려가면 실패: 새 대회·장소를 넣을 때 채우기 스크립트를 같이 돌려야 한다
//   (대회: scripts/build-races.mjs → data-corrections · 지난 날씨 race-factory/detail/past_weather.py, 장소: scripts/fill-place-info.mjs).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";
import { coverage, isFilled, RACE_FIELDS } from "../scripts/data-coverage.mjs";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);

const readJson = async (name) => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));
const { races } = await readJson("races.json");
const weather = (await readJson("race-weather.json")).races;
const { places } = await readJson("places.json");
const placeInfo = await readJson("place-info.json");

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}\+09:00)?$/;

test("대회: 모든 대회에 같은 칸이 있다(값 또는 null = 주최 측 발표 전)", () => {
  for (const race of races) {
    for (const field of RACE_FIELDS) {
      assert.ok(field in race, `${race.id}.${field}: 칸이 없음(undefined)`);
      assert.notEqual(race[field], "", `${race.id}.${field}: 빈 글자 대신 null`);
    }
    assert.ok(Array.isArray(race.distances), `${race.id}: 종목은 배열(모르면 빈 배열)`);
    if (race.startTime != null) assert.match(race.startTime, /^\d{2}:\d{2}$/, `${race.id}: 출발 시각`);
    for (const field of ["date", "prevDate"]) if (race[field] != null) assert.match(race[field], DAY, `${race.id}.${field}`);
    for (const field of ["regOpen", "regClose"]) if (race[field] != null) assert.match(race[field], ISO, `${race.id}.${field}`);
    if (race.fee != null) {
      const labels = new Set(race.distances.map((item) => item.label));
      for (const [label, won] of Object.entries(race.fee)) {
        // 종목을 모르고 값 하나만 나온 대회는 "전체"(상세 참가비 표가 그 값을 보여 준다).
        assert.ok(labels.has(label) || (label === "전체" && !race.distances.length), `${race.id}: 참가비 종목 ${label} 이 종목 목록에 있음`);
        assert.ok(Number.isInteger(won) && won >= 0, `${race.id}: 참가비 ${label}`);
      }
    }
    if (race.capacity != null) assert.ok(Number.isInteger(race.capacity) && race.capacity > 0, `${race.id}: 정원`);
    if (race.registrationUrl != null) assert.match(race.registrationUrl, /^https?:\/\//, `${race.id}: 접수 주소`);
  }
});

test("대회: 날짜(올해든 작년이든)를 아는 대회는 모두 지난 5년 같은 날 날씨가 있다", () => {
  const missing = races.filter((race) => (race.date || race.prevDate) && !weather[race.id]).map((race) => race.id);
  assert.deepEqual(missing, [], "race-factory/detail/past_weather.py 로 채우기");
  for (const id of Object.keys(weather)) assert.ok(races.some((race) => race.id === id), `${id}: 없는 대회의 날씨`);
});

test("장소: 모든 장소에 장소 안내 줄이 있다(found:true = TourAPI 값 · found:false = 공식 안내 없음)", () => {
  assert.equal(placeInfo.license, "공공누리 제1유형");
  assert.match(placeInfo.source, /한국관광공사/);
  assert.match(placeInfo.asOf, DAY);
  const ids = new Set(places.map((place) => place.id));
  for (const id of Object.keys(placeInfo.places)) assert.ok(ids.has(id), `${id}: 없는 장소의 안내`);
  for (const place of places) {
    const info = placeInfo.places[place.id];
    assert.ok(info, `${place.id}: 장소 안내 줄 없음 → node scripts/fill-place-info.mjs`);
    assert.equal(typeof info.found, "boolean", `${place.id}: found`);
    assert.match(info.checked, DAY, `${place.id}: 확인한 날`);
    for (const [key, value] of Object.entries(info)) assert.ok(isFilled(value) || value === false, `${place.id}.${key}: 빈 값은 칸째 뺀다`);
    if (info.found) {
      assert.match(info.contentId, /^\d+$/, `${place.id}: TourAPI 항목`);
      assert.ok(info.address, `${place.id}: 찾은 곳은 주소가 있다`);
      if (info.homepage) assert.match(info.homepage, /^https?:\/\/[A-Za-z0-9.:-]+(\/\S*)?$/, `${place.id}: 누리집 주소`);
      for (const value of Object.values(info)) if (typeof value === "string") assert.doesNotMatch(value, /<[a-z/]|&nbsp;/i, `${place.id}: 태그 없는 글`);
    } else assert.deepEqual(Object.keys(info).sort(), ["checked", "found"], `${place.id}: 못 찾은 곳은 표시만`);
  }
});

test("장소: 안내 7줄이 모든 장소에 같은 차례로 나온다(없으면 '공식 안내 없음')", async () => {
  const { placeFacts, PLACE_FACT_EMPTY } = await import("../data/place-info.ts");
  const keys = ["address", "hours", "closed", "fee", "parking", "toilet", "tel"];
  for (const place of places) {
    const facts = placeFacts(place);
    assert.deepEqual(facts.map((fact) => fact.key), keys, place.id);
    for (const fact of facts) {
      assert.ok(fact.value.trim().length > 0, `${place.id}.${fact.key}: 글이 있다`);
      if (fact.empty) assert.ok(fact.value.includes(PLACE_FACT_EMPTY), `${place.id}.${fact.key}: 빈 칸은 같은 말`);
    }
  }
});

test("헬스 동작: 모든 동작에 순서와 잘된 자세 | 실수 짝이 있다", async () => {
  const { MOVES } = await import("../data/train-gym.ts");
  assert.ok(MOVES.length >= 20);
  for (const move of MOVES) {
    assert.ok(move.steps.length >= 3 && move.steps.every((text) => text.trim()), `${move.id}: 순서`);
    assert.equal(new Set(move.steps).size, move.steps.length, `${move.id}: 순서 줄 겹침 없음`);
    assert.ok(move.pairs.length >= 2 && move.pairs.every((pair) => pair.good.trim() && pair.bad.trim()), `${move.id}: 짝`);
    assert.doesNotMatch(JSON.stringify(move.pairs), /"실수 \d"|"잘된 자세"/, `${move.id}: 자리 글 대신 진짜 요령`);
  }
});

test("훈련법: 모든 훈련법에 설명·이런 분께·길이가 있다", async () => {
  const { WORKOUT_LIBRARY } = await import("../data/train-library.ts");
  for (const item of WORKOUT_LIBRARY) for (const field of ["name", "desc", "who", "minutes", "min", "max", "shape"]) assert.ok(isFilled(item[field]), `${item.id}.${field}`);
});

// 채운 비율 바닥(2026-12-07 채운 뒤 값에서 내림). 비율이 이 밑으로 내려가면 = 새 항목에 칸을 안 채운 것.
const FLOOR = {
  "races|city": 0.97,
  "races|organizer": 0.8,
  "races|prevDate": 0.64,
  "races|지난 5년 날씨": 0.98,
  "races (날짜 나온 대회)|startTime": 0.85,
  "races (날짜 나온 대회)|venue": 0.95,
  "races (날짜 나온 대회)|distances": 0.9,
  "races (날짜 나온 대회)|fee": 0.75,
  "races (날짜 나온 대회)|organizer": 0.9,
  "races (날짜 나온 대회)|registrationUrl": 0.9,
  "places|장소 안내 줄(place-info)": 1,
  "places|TourAPI 짝": 0.6,
  "places|안내 address": 0.6,
};

test("채운 비율이 바닥 밑으로 내려가지 않는다", async () => {
  const rows = await coverage();
  for (const [key, floor] of Object.entries(FLOOR)) {
    const row = rows.find((item) => `${item.set}|${item.field}` === key);
    assert.ok(row, `${key}: 점검 줄`);
    const ratio = row.filled / row.total;
    assert.ok(ratio >= floor, `${key}: ${row.filled}/${row.total} (${ratio.toFixed(2)}) < 바닥 ${floor}`);
  }
});
