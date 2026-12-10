// 러닝 도구 식(대개편 11b) — research/tools-spec.md 의 검산값을 그대로 확인한다. node --experimental-strip-types --test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RACE_DISTANCES, carbRate, clockFromParts, clockText, danielsTime, distanceKm, fuelPlan, heatBand, heatPace, hrZones, maxHrOfAge,
  paceOf, paceOfSpeed, parseClock, partsOf, passTime, predictInRange, predictRow, repTime, riegel, runKcal, runScore, sameSpeedTimes,
  speedOf, splitPaces, splitTable, strideOf, timeAt, trainingFromRace, treadmillTable,
} from "../lib/tools/formulas.ts";

const km = (key) => RACE_DISTANCES.find((item) => item.key === key).km;

test("시간 칸: 시·분·초 → 초, 분·초 60 넘으면 말없이 바꾸지 않고 range(12/9 '1시간 75분')", () => {
  assert.deepEqual(clockFromParts("1", "45", "0"), { sec: 6300 });
  assert.deepEqual(clockFromParts("", "50", "00"), { sec: 3000 });
  assert.deepEqual(clockFromParts("1", "75", "00"), { error: "range" });
  assert.deepEqual(clockFromParts("0", "0", "60"), { error: "range" });
  assert.deepEqual(clockFromParts("", "", ""), { error: "empty" });
  assert.deepEqual(clockFromParts("0", "0", "0"), { error: "zero" });
  assert.deepEqual(clockFromParts("-1", "0", "0"), { error: "number" });
  assert.deepEqual(partsOf(6300), { h: "1", m: "45", s: "00" });
  assert.deepEqual(partsOf(299), { h: "", m: "4", s: "59" });
  assert.equal(parseClock("1:45:00"), 6300);
  assert.equal(parseClock("50:00"), 3000);
  assert.equal(parseClock("4:59"), 299);
  assert.equal(parseClock("1:75:00"), null);
  assert.equal(parseClock("abc"), null);
  assert.equal(clockText(6300), "1:45:00");
  assert.equal(clockText(298.6), "4:59");
  assert.equal(distanceKm("half"), 21.0975);
  assert.equal(distanceKm("7.5"), 7.5);
  assert.equal(distanceKm("-3"), null);
  assert.equal(distanceKm("x"), null);
});

test("1. 페이스 계산기: 12/9 검산(10K 50:00 → 5:00 · 하프 1:45:00 → 4:59 · 풀 3:59:59 → 5:41)", () => {
  assert.equal(clockText(paceOf(3000, 10)), "5:00");
  assert.equal(clockText(paceOf(6300, km("half"))), "4:59");
  assert.equal(clockText(paceOf(3 * 3600 + 59 * 60 + 59, km("full"))), "5:41");
  assert.equal(clockText(paceOf(2 * 3600, km("half"))), "5:41");
  assert.equal(clockText(timeAt(300, km("full"))), "3:30:59");
  assert.equal(speedOf(300), 12);
  assert.equal(paceOfSpeed(12), 300);
  assert.deepEqual(sameSpeedTimes(300).map((row) => clockText(row.sec)), ["25:00", "50:00", "1:45:29", "3:30:59"]);
});

test("2. 기록 예측: 10K 50:00 → 리겔 5K 23:59 · 하프 1:50:19 · 풀 3:50:01 / 다니엘스 하프 1:50:52 · 풀 3:49:34", () => {
  assert.equal(clockText(riegel(3000, 10, 5)), "23:59");
  assert.equal(clockText(riegel(3000, 10, km("half"))), "1:50:19");
  assert.equal(clockText(riegel(3000, 10, km("full"))), "3:50:01");
  const half = predictRow(3000, 10, km("half"));
  assert.equal(clockText(half.daniels), "1:50:52");
  assert.equal(clockText(half.fast), "1:50:19");
  assert.equal(clockText(half.slow), "1:50:52");
  assert.equal(clockText(danielsTime(runScore(3000, 10), km("full"))), "3:49:34");
  assert.equal(predictInRange(179), false);
  assert.equal(predictInRange(4 * 3600 + 1), false);
  assert.equal(predictInRange(3000), true);
});

test("3. 훈련 페이스: 10K 50:00 → 실력 숫자 40.0 · 역치 5:06 · 인터벌 4:40 · 반복 4:25 · 마라톤 약 5:27", () => {
  assert.equal(runScore(3000, 10).toFixed(1), "40.0");
  const { score, paces } = trainingFromRace(3000, 10);
  assert.equal(score, 40);
  assert.equal(clockText(paces.threshold), "5:06");
  assert.equal(clockText(paces.interval), "4:40");
  assert.equal(clockText(paces.repetition), "4:25");
  assert.equal(clockText(paces.marathon), "5:27");
  assert.ok(paces.easy.slow > paces.easy.fast && paces.easy.fast > paces.marathon, "쉬운 달리기가 마라톤보다 느림");
});

test("4. 심박 구간: 40세 · 안정 60 → 최대 180 · 경계 120/132/144/156/168/180, 안정 없으면 최대 % 방식", () => {
  assert.equal(maxHrOfAge(40), 180);
  const zones = hrZones(180, 60);
  assert.deepEqual(zones.map((zone) => [zone.low, zone.high]), [[120, 132], [132, 144], [144, 156], [156, 168], [168, 180]]);
  assert.deepEqual(hrZones(180).map((zone) => zone.low), [90, 108, 126, 144, 162]);
  assert.deepEqual(hrZones(0), []);
});

test("5. 구간표: 이븐·네거티브 합이 목표와 같고, 하프 지점·결승이 들어간다", () => {
  const goal = 2 * 3600;
  const even = splitTable(goal, km("half"), 0);
  assert.equal(even.length, 23); // 1~21km + 하프 지점 + 결승
  assert.equal(clockText(even.at(-1).sec), "2:00:00");
  assert.ok(even.some((row) => row.half), "하프 지점");
  const neg = splitPaces(goal, km("half"), 0.01);
  assert.ok(neg.first > neg.even && neg.second < neg.even);
  assert.equal(Math.round(passTime(goal, km("half"), km("half"), 0.01)), goal);
  const full = splitTable(4 * 3600, km("full"), 0.02);
  assert.deepEqual(full.slice(0, 2).map((row) => row.km), [5, 10]);
  assert.equal(Math.round(full.at(-1).sec), 4 * 3600);
  assert.ok(full.find((row) => row.half).sec > 2 * 3600, "뒤를 빠르게면 하프 지점이 절반보다 늦다");
});

test("6. 물·젤: 4:00 풀코스 · 젤 25g · 시간당 45g → 6개, 첫 젤 45분 · 45분 안쪽은 0개", () => {
  const plan = fuelPlan(4 * 3600, 25, 45);
  assert.equal(plan.count, 6);
  assert.equal(plan.times[0], 45 * 60);
  assert.ok(plan.times.at(-1) < 4 * 3600);
  assert.deepEqual(plan.water, { low: 1.6, high: 3.2 });
  assert.equal(plan.salt, true);
  assert.equal(fuelPlan(40 * 60, 25).count, 0);
  assert.deepEqual(carbRate(30 * 60), { rate: 0, low: 0, high: 0 });
  assert.equal(carbRate(2 * 3600).rate, 45);
  assert.equal(carbRate(4 * 3600).low, 60);
});

test("7. 러닝머신: 시속 10 → 6:00 · 12 → 5:00, 표 6~16km/h 0.5 간격 21줄", () => {
  assert.equal(clockText(paceOfSpeed(10)), "6:00");
  const rows = treadmillTable();
  assert.equal(rows.length, 21);
  assert.equal(rows[0].speed, 6);
  assert.equal(rows.at(-1).speed, 16);
});

test("8. 더위·추위: 칸 경계 · 31°C 넘으면 숫자 없음 · 습도 70% 넘으면 위쪽", () => {
  assert.equal(heatBand(12).key, "best");
  assert.deepEqual([heatBand(18).low, heatBand(18).high], [0, 0.02]);
  assert.deepEqual([heatBand(23).low, heatBand(23).high], [0.02, 0.04]);
  assert.deepEqual([heatBand(28, 60).low, heatBand(28, 80).low], [0.04, 0.06]);
  assert.equal(heatBand(31).key, "stop");
  assert.equal(heatBand(-3).key, "cold");
  const hot = heatPace(300, 28, 50);
  assert.equal(clockText(hot.fast), "5:12");
  assert.equal(clockText(hot.slow), "5:24");
  assert.equal(heatPace(300, 33).slow, null);
});

test("9. 트랙: 페이스 × 0.4 = 400m (5:00 → 2:00, 4:00 → 96초)", () => {
  assert.equal(repTime(300, 400), 120);
  assert.equal(repTime(240, 400), 96);
  assert.equal(repTime(240, 200), 48);
});

test("10. 케이던스: 6:00/km · 165걸음 → 보폭 1.01m", () => {
  assert.equal(strideOf(360, 165).toFixed(2), "1.01");
});

test("11. 칼로리: 60kg · 10km · 60분 → 약 660kcal, 쉴 때 몫 빼면 약 600kcal", () => {
  const kcal = runKcal(60, 10, 3600);
  assert.equal(Math.round(kcal.total), 663);
  assert.equal(Math.round(kcal.net), 600);
  assert.equal(kcal.rough, 600);
  assert.deepEqual(runKcal(0, 10, 3600), { total: 0, net: 0, rough: 0 });
});
