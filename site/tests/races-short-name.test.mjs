// 대회 달력 칸 짧은 이름(lib/race-short-name.ts, REVISION §53) 단위 시험.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { raceCellName, raceCellTiny, shortRaceName, textEm } from "../lib/race-short-name.ts";

test("shortRaceName: 회차·연도·꼬리를 떼고 칸 폭 안에서", () => {
  assert.equal(shortRaceName("부산 금정산성 트레일런"), "금정산성");
  assert.equal(shortRaceName("경주 통포 트레일런"), "경주 통포");
  assert.equal(shortRaceName("제5회 밤섬 마라톤"), "밤섬");
  assert.equal(shortRaceName("2026 금산 송년 무료 초청 마라톤 축제"), "금산 송년");
  assert.equal(shortRaceName("제36회 진주마라톤대회"), "진주");
  assert.equal(shortRaceName("2026 GOLD RUN RACE (금산)"), "GOLD");
  assert.equal(shortRaceName("부산브릿지마라톤 BUSAN BRIDGE MARATHON"), "부산브릿");
  assert.equal(shortRaceName("MBN 서울마라톤"), "MBN 서울");
  assert.equal(shortRaceName("2026 이순신 런 페스타", 2.5), "이순");
});

test("모든 대회 이름이 칸 폭(PC 4.5 · 폰 2.5) 안이고 비지 않는다", async () => {
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  for (const race of races) {
    for (const budget of [4.5, 2.5]) {
      const short = shortRaceName(race.name, budget);
      assert.ok(short.length > 0, `${race.name} 비었음`);
      assert.ok(textEm(short) <= budget, `${race.name} → ${short} (${textEm(short)})`);
    }
  }
});

// v2 5 대회 B-7: 달력 칸 이름 = 지역 + 종류(잘린 말 대신).
test("raceCellName: 지역 + 종류", () => {
  const road = (group) => [{ label: group, group }];
  assert.equal(raceCellName({ sido: "경기", city: "하남시", kind: "trail", distances: [] }), "하남 트레일");
  assert.equal(raceCellName({ sido: "인천", city: "서구", kind: "road", distances: road("half") }), "인천 하프");
  assert.equal(raceCellName({ sido: "인천", city: null, kind: "road", distances: [...road("10k"), ...road("half")] }), "인천 하프");
  assert.equal(raceCellName({ sido: "강원", city: "춘천시", kind: "road", distances: road("full") }), "춘천 마라톤");
  assert.equal(raceCellName({ sido: "부산", city: "해운대구", kind: "trail", distances: [] }), "부산 트레일");
  assert.equal(raceCellName({ sido: "서울", city: "중구", kind: "road", distances: road("5k") }), "서울 5K");
  assert.equal(raceCellName({ sido: "서울", city: "영등포구", kind: "road", distances: [] }), "영등포 런");
  assert.equal(raceCellTiny({ sido: "부산", city: "부산진구", kind: "road", distances: [] }), "부산진");
});

test("모든 대회의 칸 이름이 칸 폭(PC 5.4 · 폰 3.4) 안이고 비지 않는다", async () => {
  const { races } = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  for (const race of races) {
    const name = raceCellName(race);
    const tiny = raceCellTiny(race);
    assert.ok(name && textEm(name) <= 5.4, `${race.name} → ${name}`);
    assert.ok(tiny && textEm(tiny) <= 3.4, `${race.name} → ${tiny}`);
  }
});
