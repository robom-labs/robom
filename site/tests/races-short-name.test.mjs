// 대회 달력 칸 짧은 이름(lib/race-short-name.ts, REVISION §53) 단위 시험.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { shortRaceName, textEm } from "../lib/race-short-name.ts";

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
