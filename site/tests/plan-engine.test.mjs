// 플랜 엔진(lib/plan-engine, MASTER_PLAN_V2 3-5 · ⑥-2) 단위 시험 + 전수 검사. 빌드 없이 .ts 를 바로 불러온다.
//   node --experimental-strip-types --test tests/plan-engine.test.mjs
// 전수 검사 합격선(WORK_PACKAGES_V2 3장 "2 플랜"): 10K 28:00~1:40:00 을 30초씩 전부 만들기 성공 · 거리 8 × 수준 6 × 주 2~7번 × 시작 요일 4 · 실패 0.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const E = await import("../lib/plan-engine/index.ts");
const P = await import("../lib/insights/predict.ts");
const dates = await import("../lib/dates.ts");

const TODAY = "2026-12-08"; // 화요일
// 시작 요일 4가지: 일 · 화 · 목 · 토.
const STARTS = ["2026-12-13", "2026-12-08", "2026-12-10", "2026-12-12"];
const HALF = 21.0975;
const FULL = 42.195;
// 거리 8칸: 이름 있는 7 + 직접(여러 값).
const DISTANCES = [3, 5, 10, 15, 20, HALF, FULL];
const CUSTOM = [1, 7.5, 12.5, 30, 50, 100];

test("페이스: 수준마다 반복 < 인터벌 < 템포 < 마라톤 < 이지(빠른 쪽) < 이지(느린 쪽) < 회복 · VDOT 식은 insights 와 같다", () => {
  for (const level of E.LEVELS) {
    const p = E.paceSetFor10k(level.basis10k);
    const order = [p.repeat, p.interval, p.tempo, p.marathon, p.easy[0], p.easy[1], p.recovery];
    for (let i = 1; i < order.length; i += 1) assert.ok(order[i - 1] < order[i], `${level.name} ${i}`);
    assert.equal(p.vdot, P.vdotFromRace(10_000, level.basis10k));
  }
  // 10K 50:00 ≈ VDOT 40 근처, 템포 ≈ 4:55~5:05.
  const p = E.paceSetFor10k(50 * 60);
  assert.ok(p.vdot > 39 && p.vdot < 41, `vdot ${p.vdot}`);
  assert.ok(p.tempo > 290 && p.tempo < 310, `tempo ${p.tempo}`);
  // 환산은 되돌려도 같다.
  for (const [from, to] of [[5, 10], [10, HALF], [HALF, FULL], [3, 15], [FULL, 100]]) {
    const there = E.equivalentTime(25 * 60 * from / 5, from, to);
    const back = E.equivalentTime(there, to, from);
    assert.ok(Math.abs(back - 25 * 60 * from / 5) < 0.5, `${from}→${to}`);
  }
  assert.equal(E.formatPace(305.4), "5:05");
  assert.equal(E.formatTime(3725), "1:02:05");
  assert.equal(E.parseTime("52:10"), 3130);
  assert.equal(E.parseTime("1:55:00"), 6900);
  assert.equal(E.parseTime("50"), 3000);
  assert.equal(E.parseTime("5:75"), null);
});

test("수준 6단계 한 벌: 이름 · 기준 기록 75 · 65 · 55 · 45 · 40 · 35분 · 경계는 빠른 쪽", () => {
  assert.deepEqual(E.LEVEL_NAMES, ["입문", "초급", "중급", "고급", "마스터즈", "선수급"]);
  assert.deepEqual(E.LEVELS.map((level) => level.basis10k / 60), [75, 65, 55, 45, 40, 35]);
  assert.deepEqual(E.LEVELS.map((level) => level.hard), [[0, 0], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3]]);
  const at = (min) => E.levelFrom10k(min * 60);
  assert.deepEqual([90, 70.02, 70, 60.5, 60, 50.5, 50, 42.6, 42.5, 37.6, 37.5, 30].map(at), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  // 기준 기록은 제 수준으로 돌아온다.
  for (const level of E.LEVELS) assert.equal(E.levelFrom10k(level.basis10k), level.index);
  // 다른 거리 기록도 10K 로 환산해 같은 수준.
  assert.equal(E.levelFromRecord(5, 26 * 60), E.levelFrom10k(E.equivalentTime(26 * 60, 5, 10)));
  assert.equal(E.levelFromRecord(FULL, 2 * 3600 + 50 * 60), 5);
});

test("거리 8칸 · 목표 시간 띠: 표 그대로, 풀은 4시간 안쪽 1분 · 그 뒤 5분, 직접 1~100km", () => {
  assert.deepEqual(E.DIST_SLOTS.map((slot) => slot.name), ["3K", "5K", "10K", "15K", "20K", "하프", "풀", "직접"]);
  const table = { 3: [9, 30], 5: [14, 60], 10: [28, 100], 15: [45, 150], 20: [60, 200], [HALF]: [62, 210], [FULL]: [130, 420] };
  for (const km of DISTANCES) {
    const band = E.goalBand(km);
    assert.deepEqual([band.min / 60, band.max / 60], table[km], `${km}`);
    const values = E.bandValues(km);
    assert.equal(values[0], band.min);
    assert.equal(values[values.length - 1], band.max);
  }
  const steps = (km) => { const v = E.bandValues(km); return new Set(v.slice(1).map((value, i) => value - v[i])); };
  assert.deepEqual([...steps(3)], [15]);
  assert.deepEqual([...steps(5)], [15]);
  assert.deepEqual([...steps(10)], [30]);
  assert.deepEqual([...steps(15)], [60]);
  assert.deepEqual([...steps(HALF)], [60]);
  assert.deepEqual([...steps(FULL)].sort((a, b) => a - b), [60, 300]);
  assert.equal(E.bandValues(10).length, 145, "10K 28:00~1:40:00 30초 = 145칸");
  assert.ok(E.bandValues(FULL).includes(4 * 3600) && E.bandValues(FULL).includes(4 * 3600 + 300) && !E.bandValues(FULL).includes(4 * 3600 + 60));
  for (const km of [1, 1.5, 2, 7.5, 12.5, 30, 50, 75, 100]) {
    const band = E.goalBand(km);
    assert.ok(band.min > 0 && band.max > band.min && E.bandValues(km).length >= 2, `직접 ${km}km`);
  }
  assert.equal(E.distName(HALF), "하프");
  assert.equal(E.distName(12.5), "12.5km");
  assert.equal(E.snapGoal(10, 50 * 60 + 14), 50 * 60);
  assert.equal(E.isValidKm(0.5), false);
  assert.equal(E.isValidKm(100), true);
  assert.equal(E.isValidKm(101), false);
});

test("난이도: 1.00 이상 여유 · 0.97 알맞음 · 0.92 도전 · 그 아래 무리 · 주 1.5% 넘게 당기면 무리 + 기간 늘리기 · 목표 낮추기", () => {
  const pred = 60 * 60;
  assert.equal(E.judge(10, 61 * 60, pred, 10).verdict, "easy");
  assert.equal(E.judge(10, 59 * 60, pred, 10).verdict, "fit");
  assert.equal(E.judge(10, 57 * 60, pred, 10).verdict, "push");
  const over = E.judge(10, 54 * 60, pred, 10, 2);
  assert.equal(over.verdict, "over");
  assert.equal(over.longerWeeks, null, "0.92 아래는 기간으로 못 풂");
  assert.ok(over.lowerGoal >= pred * 0.92 && over.lowerGoal > 54 * 60);
  assert.equal(E.judge(10, over.lowerGoal, pred, 10, 2).verdict === "over", false, "낮춘 목표는 무리가 아님");
  // 비율은 도전인데 기간이 짧아 주 1.5% 넘음 → 무리, 기간을 늘리면 풀림.
  const short = E.judge(10, 56 * 60, pred, 3, 2);
  assert.equal(short.verdict, "over");
  assert.ok(short.longerWeeks > 5);
  assert.notEqual(E.judge(10, 56 * 60, pred, short.longerWeeks - 2, 2).verdict, "over");
});

test("목표 종류 6가지: 대회 없는 플랜도 제 이름(전부 '10K 완주'가 되지 않음)", () => {
  assert.deepEqual([...E.GOAL_KINDS], ["finish", "record", "steady", "weight", "restart", "trail"]);
  const names = E.GOAL_KINDS.map((goal) => {
    const plan = E.makePlan({ km: 10, goal, goalSec: goal === "record" ? 50 * 60 : null, level: 2, mode: "period", weeks: 8, weekdays: [1, 3, 5, 6], today: TODAY });
    assert.ok(plan.ok, `${goal}: ${plan.error}`);
    return plan.name;
  });
  assert.equal(new Set(names).size, 6, names.join(" / "));
  assert.equal(names.filter((name) => name.includes("완주")).length, 1);
  assert.equal(E.makePlan({ km: 10, goal: "record", goalSec: null, mode: "period", weeks: 8, weekdays: [1, 3], today: TODAY }).ok, false, "기록 목표는 시간이 꼭");
});

test("목표로 당기기: 훈련 페이스가 주마다 목표 쪽으로, 주 1.5% 안, 줄이기 주는 그대로", () => {
  const plan = E.makePlan({ km: 10, goal: "record", goalSec: 55 * 60, recent: { km: 10, sec: 58 * 60 + 10 }, mode: "period", weeks: 8, weekdays: [1, 3, 5, 6], today: TODAY });
  assert.ok(plan.ok);
  assert.equal(E.LEVELS[plan.level].name, "중급");
  const tempo = plan.weeks.map((week) => week.paces.tempo);
  for (let i = 1; i < tempo.length; i += 1) {
    assert.ok(tempo[i] <= tempo[i - 1] + 1e-9, "느려지지 않음");
    assert.ok(tempo[i - 1] / tempo[i] - 1 <= 0.0151, "주 1.5% 안");
  }
  assert.ok(tempo[0] > tempo[tempo.length - 1], "목표 쪽으로 빨라짐");
  // 목표가 없으면 지금 실력 그대로.
  const flat = E.weeklyBasis(3500, null, 6, 4);
  assert.deepEqual(flat, [3500, 3500, 3500, 3500, 3500, 3500]);
  // 너무 먼 목표는 1.5%씩만(닿지 않음).
  const far = E.weeklyBasis(3600, 3000, 6, 4);
  assert.ok(far[4] > 3000 && Math.abs(far[0] / far[1] - 1.015) < 1e-9);
});

// ── 전수 검사 ──
const MAX_HARD = [0, 1, 2, 2, 3, 3];
function checkPlan(plan, input, label) {
  assert.ok(plan.ok, `${label}: ${plan.error}`);
  const chosen = new Set(input.weekdays.map(dates.mondayToSunday));
  const all = plan.weeks.flatMap((week) => week.sessions);
  const range = E.weekRange(input.km);
  assert.ok(plan.weeks.length >= range.min && plan.weeks.length <= E.MAX_WEEKS, `${label}: 주 ${plan.weeks.length}`);
  const final = all[all.length - 1];
  assert.equal(final.kind, "race", `${label}: 마지막 날`);
  assert.equal(final.title, plan.finalLabel);
  let prev = "";
  for (const item of all) {
    assert.ok(item.date > prev, `${label}: 날짜 순서 ${item.date}`);
    prev = item.date;
    assert.ok(item.date >= plan.start && item.date <= plan.end, `${label}: 기간 밖 ${item.date}`);
    if (item !== final || input.mode !== "race") assert.ok(chosen.has(item.day), `${label}: 고르지 않은 요일 ${item.date}`);
    assert.ok(item.km > 0 && item.min > 0 && item.steps.length > 0, `${label}: 빈 훈련 ${item.title}`);
    for (const step of item.steps) assert.equal(E.stepProblem(step), null, `${label}: ${item.title}`);
    if (plan.level === 0 && item !== final) assert.ok(item.steps.every((step) => step.effort <= 2), `${label}: 입문 세게 ${item.title}`);
  }
  // 강한 날은 붙지 않음(마지막 날 빼고) · 주에 수준 한도 안.
  const hard = all.filter((item) => item.hard && item !== final);
  for (let i = 1; i < hard.length; i += 1) assert.ok(dates.dayNumber(hard[i].date) - dates.dayNumber(hard[i - 1].date) >= 2, `${label}: 강한 날 붙음 ${hard[i].date}`);
  plan.weeks.forEach((week, index) => {
    const count = week.sessions.filter((item) => item.hard && item !== final).length;
    assert.ok(count <= MAX_HARD[plan.level], `${label}: ${week.n}주 강한 훈련 ${count}`);
    const p = week.paces;
    assert.ok(p.repeat < p.interval && p.interval < p.tempo && p.tempo < p.marathon && p.marathon < p.easy[0], `${label}: 페이스 순서`);
    // 롱런이 그 주 이지런보다 길다.
    const long = week.sessions.find((item) => item.kind === "long");
    const easy = week.sessions.filter((item) => item.kind === "easy" && item.title === "이지런");
    if (long) for (const item of easy) assert.ok(long.km >= item.km, `${label}: ${week.n}주 롱런 ${long.km} < 이지런 ${item.km}`);
    // 한 주에 10%(주 15km 아래는 1.5km) 넘게 늘지 않음 — 앞 두 주 가운데 많은 주 기준, 짧은 1주차 · 대회 주 빼고. +0.5 는 0.5km 반올림 몫.
    const before = plan.weeks.slice(Math.max(0, index - 2), index).filter((item) => item.days === 7);
    if (before.length && !week.race) {
      const ref = Math.max(...before.map((item) => item.km));
      assert.ok(week.km <= Math.max(ref * 1.1, ref + 1.5) + 0.5, `${label}: ${week.n}주 ${week.km}km 늘어남(앞 ${ref}km)`);
    }
  });
}

test("전수 검사 ①: 10K 28:00~1:40:00 30초씩 × 수준 6 — 전부 만들기 성공", () => {
  let made = 0;
  const verdicts = new Map();
  for (const goalSec of E.bandValues(10)) {
    for (const level of E.LEVELS) {
      const input = { km: 10, goal: "record", goalSec, level: level.index, mode: "period", weeks: 10, weekdays: [1, 3, 5, 6], today: TODAY };
      const plan = E.makePlan(input);
      checkPlan(plan, input, `10K ${E.formatTime(goalSec)} ${level.name}`);
      verdicts.set(plan.judgement.verdict, (verdicts.get(plan.judgement.verdict) ?? 0) + 1);
      made += 1;
    }
  }
  assert.equal(made, 145 * 6);
  assert.deepEqual([...verdicts.keys()].sort(), ["easy", "fit", "over", "push"], "네 판정이 다 나옴");
});

test("전수 검사 ②: 거리 8(직접 6값) × 수준 6 × 주 2~7번 × 시작 요일 4 × 목표 종류 6 — 실패 0", () => {
  let made = 0;
  for (const km of [...DISTANCES, ...CUSTOM]) {
    for (const level of E.LEVELS) {
      const predicted = E.timeAt(E.paceSetFor10k(level.basis10k).vdot, km);
      for (let days = 2; days <= 7; days += 1) {
        for (const start of STARTS) {
          for (const goal of E.GOAL_KINDS) {
            const goalSec = goal === "record" || goal === "finish" ? E.snapGoal(km, Math.min(E.goalBand(km).max, Math.max(E.goalBand(km).min, predicted * 0.97))) : null;
            const input = { km, goal, goalSec, level: level.index, mode: "period", weeks: E.weekRange(km).from, weekdays: E.DAY_SETS[days], today: TODAY, start };
            checkPlan(E.makePlan(input), input, `${E.distName(km)} ${level.name} 주${days} ${start} ${goal}`);
            made += 1;
          }
        }
      }
    }
  }
  assert.equal(made, 13 * 6 * 6 * 4 * 6);
});

test("전수 검사 ③: 대회 날로 — 거리 8 × 수준 6 × 주 2~7번 × 대회 요일 4(가장 짧은 · 알맞은 · 긴 기간)", () => {
  let made = 0;
  for (const km of [...DISTANCES, 12.5, 50]) {
    const range = E.weekRange(km);
    for (const level of E.LEVELS) {
      for (let days = 2; days <= 7; days += 1) {
        for (const weeks of [range.min, range.from, range.to + 3]) {
          for (const shift of [0, 1, 4, 6]) {
            const raceDate = dates.addDaysIso(dates.weekSunday(TODAY), (weeks - 1) * 7 + shift);
            const input = { km, goal: "finish", goalSec: null, level: level.index, mode: "race", raceDate, weekdays: E.DAY_SETS[days], today: TODAY };
            checkPlan(E.makePlan(input), input, `${E.distName(km)} ${level.name} 주${days} 대회 ${raceDate}`);
            made += 1;
          }
        }
      }
    }
  }
  assert.ok(made > 2000);
});

test("틀린 입력은 이유 한 줄", () => {
  const base = { km: 10, goal: "finish", goalSec: null, level: 2, mode: "period", weeks: 8, weekdays: [1, 3, 5], today: TODAY };
  assert.equal(E.makePlan({ ...base, km: 0.5 }).error, "거리 1~100km");
  assert.equal(E.makePlan({ ...base, weekdays: [1] }).error, "요일 2~7개 선택");
  assert.match(E.makePlan({ ...base, goalSec: 20 * 60 }).error, /^10K 목표 28:00~1:40:00$/);
  assert.equal(E.makePlan({ ...base, mode: "race", raceDate: "2026-12-01" }).error, "대회 날이 지났어요");
  assert.match(E.makePlan({ ...base, mode: "race", raceDate: "2026-12-20" }).error, /^대회까지 3주 · 10K 6주 이상$/);
});
