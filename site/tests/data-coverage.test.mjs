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

test("장소: 모든 장소에 장소 안내 줄이 있다(found:true = TourAPI 값 · found:false = TourAPI 밖: 관리 기관 안내·일대만)", () => {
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
    } else {
      // TourAPI 에 없는 곳: 관리 기관 공식 안내로 넣은 칸(근거 주소 있는 것)과 일대·가까운 곳만.
      const extra = Object.keys(info).filter((key) => !["checked", "found", "area", "official", "nearToilet", "nearParking"].includes(key));
      for (const key of extra) assert.ok(info.official?.[key], `${place.id}.${key}: TourAPI 밖 값은 공식 안내 근거 주소가 있다`);
    }
    for (const [key, url] of Object.entries(info.official ?? {})) {
      assert.ok(isFilled(info[key]), `${place.id}.${key}: 근거만 있고 값 없음`);
      assert.match(url, /^https?:\/\/\S+$/, `${place.id}.${key}: 근거 주소`);
    }
    assert.ok(typeof info.area === "string" && info.area.startsWith(place.sido), `${place.id}: 행정동 일대 → node scripts/fill-place-info.mjs --boundary <행정동 경계>`);
    for (const key of ["nearToilet", "nearParking"]) if (info[key]) {
      assert.ok(info[key].name && info[key].meters > 0 && info[key].meters <= 1000, `${place.id}.${key}: 1km 안 이름·거리`);
    }
  }
});

test("장소: 관리 기관 공식 안내 줄은 모두 근거 주소·확인한 날이 있다", async () => {
  const rows = JSON.parse(await readFile(new URL("../data/corrections/place-info-official.json", import.meta.url), "utf8"));
  const ids = new Set(places.map((place) => place.id));
  for (const row of rows) {
    assert.ok(ids.has(row.id), `${row.id}: 없는 장소`);
    assert.ok(["address", "hours", "closed", "fee", "parking", "toilet", "tel"].includes(row.field), `${row.id}.${row.field}`);
    assert.ok(isFilled(row.value), `${row.id}.${row.field}: 값`);
    assert.match(row.source_url, /^https?:\/\/\S+$/, `${row.id}.${row.field}: 근거 주소`);
    assert.match(row.checked, DAY, `${row.id}.${row.field}: 확인한 날`);
    assert.doesNotMatch(row.source_url, /naver\.|kakao\.|google\.|namu\.wiki|blog\./, `${row.id}.${row.field}: 공식 쪽 근거만`);
  }
});

test("장소 안내 칸: 일대·가까운 곳 손질", async () => {
  const { areaLabel, nearestOf, parseCsv, facilityPoints, applyOfficial, inGeometry } = await import("../scripts/fill-place-info.mjs");
  assert.equal(areaLabel({ sido: "경기", city: "성남시" }, { adm_nm: "경기도 성남시분당구 수내1동", sggnm: "성남시분당구" }), "경기 성남시 분당구 수내1동");
  assert.equal(areaLabel({ sido: "인천", city: "서해구" }, { adm_nm: "인천광역시 서구 청라2동", sggnm: "서구" }), "인천 서해구 청라2동");
  assert.equal(areaLabel({ sido: "세종", city: "세종시" }, { adm_nm: "세종특별자치시 보람동", sggnm: "세종시" }), "세종 보람동");
  const square = { type: "Polygon", coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]], [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1], [0.5, 0.5]]] };
  assert.equal(inGeometry(1.5, 1.5, square), true);
  assert.equal(inGeometry(0.7, 0.7, square), false, "구멍 안은 밖");
  const csv = "\uFEFF화장실명,소재지도로명주소,WGS84위도,WGS84경도\n\"여의나루역, 공중화장실\",서울,37.5271,126.9326\n먼 화장실,서울,37.60,126.93\n";
  const toilets = facilityPoints(parseCsv(csv), "toilet");
  assert.equal(toilets.length, 2);
  assert.deepEqual(nearestOf(toilets, 37.5285, 126.933), { name: "여의나루역, 공중화장실", meters: 160 });
  assert.equal(nearestOf(toilets, 37.70, 126.93), null, "1km 밖은 비움");
  const api = facilityPoints([{ prkplceNm: "여의나루 공영주차장", latitude: "37.527", longitude: "126.932" }], "parking");
  assert.equal(api[0].name, "여의나루 공영주차장");
  // 출처 글에 자료 기준(해 범위)이 붙는다. CSV 안에 원래 깨진 글자가 있어도 UTF-8 은 UTF-8 로 읽는다.
  const { yearRange, facilitySourceText } = await import("../scripts/fill-place-info.mjs");
  const dated = facilityPoints(parseCsv("화장실명,위도,경도,데이터기준일자\n가,37.5,127.0,2019-05-01\n나  다,37.6,127.0,2020-01-02\n"), "toilet");
  assert.equal(dated[1].name, "나 다", "띄어쓰기 겹침은 하나로");
  assert.deepEqual(yearRange(dated), { from: "2019", to: "2020" });
  assert.equal(facilitySourceText({ toilet: { from: "2019", to: "2020" }, parking: { from: "2026", to: "2026" } }), "공공데이터포털 전국공중화장실표준데이터(자료 기준 2019~2020년)·전국주차장정보표준데이터(자료 기준 2026년) · 이용허락범위 제한 없음");
  const tour = { found: true, hours: "상시 개방", checked: "2026-12-07" };
  const rows = [{ id: "x", field: "hours", value: "06:00~22:00", source_url: "https://a.go.kr" }, { id: "x", field: "fee", value: "무료", source_url: "https://a.go.kr" }];
  assert.deepEqual(applyOfficial(tour, rows), { found: true, hours: "상시 개방", fee: "무료", official: { fee: "https://a.go.kr" }, checked: "2026-12-07" }, "TourAPI 값이 먼저");
  assert.deepEqual(applyOfficial({ found: false, fee: "무료", official: { fee: "https://a.go.kr" }, checked: "2026-12-07" }, []), { found: false, checked: "2026-12-07" }, "근거 줄을 빼면 값도 빠진다");
});

test("장소: 안내 7줄이 모든 장소에 같은 차례로 나온다(없으면 '공식 안내 없음')", async () => {
  const { placeFacts, PLACE_FACT_EMPTY } = await import("../data/place-info-data.ts");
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

// 채운 비율 바닥(2026-12-08 두 번째로 채운 뒤 값에서 조금 내림). 비율이 이 밑으로 내려가면 = 새 항목에 칸을 안 채운 것.
const FLOOR = {
  "races|city": 0.97,
  "races|organizer": 0.88,
  "races|prevDate": 0.63,
  "races|지난 5년 날씨": 0.97,
  "races (날짜 나온 대회)|startTime": 0.85,
  "races (날짜 나온 대회)|venue": 0.95,
  "races (날짜 나온 대회)|distances": 0.88,
  "races (날짜 나온 대회)|fee": 0.6,
  "races (날짜 나온 대회)|organizer": 0.95,
  "races (날짜 나온 대회)|registrationUrl": 0.7,
  "places|장소 안내 줄(place-info)": 1,
  "places|TourAPI 짝": 0.6,
  "places|안내 address": 0.78,
  "places|안내 hours": 0.68,
  "places|안내 closed": 0.58,
  "places|안내 fee": 0.57,
  "places|안내 parking": 0.64,
  "places|안내 toilet": 0.48,
  "places|관리 기관 공식 안내로 채운 장소": 0.2,
  "places|주소 또는 행정동 일대": 1,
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
