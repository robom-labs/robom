// 러닝 도구 계산(lib/tools-engine) · 내 값(lib/me-values) 시험 — MASTER_PLAN_V2 ⑥-4 · ⑨ 11b.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../lib/tools-engine/index.ts");
const M = await import("../lib/me-values/index.ts");
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ""} ${a} ≠ ${b}`);

test("도구 20개 · 5묶음 · 주소는 기획안 표 그대로 · 입력 3개 이하", () => {
  assert.equal(T.TOOLS.length, 20);
  assert.deepEqual(T.TOOLS.map((tool) => tool.slug), ["pace", "predict", "splits", "convert", "vdot", "heart-rate", "vo2max", "load", "fuel", "carb-load", "taper", "cutoff", "heat", "sweat", "calorie", "age-grade", "cadence", "treadmill", "gap", "shoes"]);
  assert.equal(new Set(T.TOOLS.map((tool) => tool.slug)).size, 20);
  for (const tool of T.TOOLS) {
    assert.ok(tool.inputs.length >= 1 && tool.inputs.length <= 3, tool.slug);
    assert.ok(T.TOOL_GROUP_NAME[tool.group], tool.slug);
    assert.equal(T.toolHref(tool.slug), `/tools/${tool.slug}/`);
    if (!tool.ready) assert.ok(tool.note, `${tool.slug} 닫힌 까닭`);
  }
  assert.deepEqual(Object.keys(T.TOOL_GROUP_NAME).map((group) => T.toolsOf(group).length), [4, 4, 4, 4, 4]);
  assert.deepEqual(T.TOOLS.filter((tool) => !tool.ready).map((tool) => tool.slug), ["age-grade"]);
  assert.equal(T.TOOL_REDIRECTS["/tools/race-time/"], "/tools/predict/");
});

test("페이스 3방향: 둘 → 하나 · 틀린 입력은 오류 한 줄", () => {
  const a = T.solvePace({ km: 10, sec: 3000 });
  assert.ok(a.ok && a.pace === 300 && a.solved === "pace");
  const b = T.solvePace({ km: 21.0975, pace: 300 });
  assert.ok(b.ok && b.solved === "sec");
  near(b.sec, 6329.25, 0.01);
  const c = T.solvePace({ sec: 3600, pace: 360 });
  assert.ok(c.ok && c.km === 10 && c.solved === "km");
  for (const bad of [{ km: 10 }, { km: 0, sec: 100 }, { km: 10, sec: 600 }, { km: 10, pace: 60 }, { sec: 90000, pace: 120 }, { km: Number.NaN, sec: 3000 }]) {
    const made = T.solvePace(bad);
    assert.equal(made.ok, false, JSON.stringify(bad));
    assert.ok(made.error && !made.error.includes("\n"));
  }
});

test("기록 예측(리겔 1.06) · 스플릿 합 = 목표 기록 · 단위 · 트랙 랩", () => {
  const p = T.predictTime(10, 3000, 21.0975);
  assert.ok(p.ok);
  near(p.sec, 3000 * (21.0975 / 10) ** 1.06, 1e-6);
  assert.equal(T.predictTime(10, 3000, 0).ok, false);
  for (const plan of ["even", "negative", "positive"]) {
    for (const [km, every] of [[42.195, 5], [10, 1], [21.0975, 1], [5, 0.4]]) {
      const made = T.splits(km, km * 330, plan, every);
      assert.ok(made.ok);
      near(made.rows.reduce((sum, row) => sum + row.pace * row.len, 0), km * 330, 1e-6, `${plan} ${km}`);
      near(made.rows.reduce((sum, row) => sum + row.len, 0), km, 1e-9);
      assert.equal(made.rows.at(-1).at, km * 330);
      const first = made.rows[0].pace;
      const last = made.rows.at(-2).pace;
      if (plan === "negative") assert.ok(first > last, "앞 느리게");
      if (plan === "positive") assert.ok(first < last, "앞 빠르게");
      if (plan === "even") near(first, 330, 1e-9);
    }
  }
  near(T.kmToMile(42.195), 26.2188, 0.001);
  near(T.mileToKm(T.kmToMile(7)), 7, 1e-12);
  near(T.pacePerMile(300), 482.8, 0.05);
  near(T.pacePerKm(T.pacePerMile(300)), 300, 1e-9);
  const laps = T.trackLaps(240);
  assert.deepEqual(laps.laps, [{ m: 200, sec: 48 }, { m: 400, sec: 96 }, { m: 800, sec: 192 }]);
});

test("훈련 페이스 · 심박 구간 · VO2max · 주간 부하", () => {
  const made = T.trainingPaces(10, 3000);
  assert.ok(made.ok);
  const { paces } = made;
  near(paces.vdot, 40, 1, "10K 50:00 ≈ VDOT 40");
  assert.ok(paces.repeat < paces.interval && paces.interval < paces.tempo && paces.tempo < paces.marathon && paces.marathon < paces.easy[0] && paces.easy[0] < paces.easy[1]);
  const z = T.heartZones({ age: 40 });
  assert.ok(z.ok && z.hrMax === 180 && z.hrRest === 60 && z.fromAge && z.zones.length === 5);
  assert.deepEqual([z.zones[0].lo, z.zones[4].hi], [120, 180]);
  const z2 = T.heartZones({ hrMax: 190, hrRest: 50 });
  assert.ok(z2.ok && !z2.fromAge && z2.zones[2].lo === 148);
  assert.equal(T.heartZones({}).ok, false);
  assert.equal(T.heartZones({ hrMax: 125, hrRest: 130 }).ok, false);
  near(T.vo2maxCooper(2400).vo2max, 42.37, 0.01);
  assert.equal(T.vo2maxCooper(500).ok, false);
  near(T.vo2maxRace(10, 3000).vo2max, paces.vdot, 1e-9);
  const load = T.weeklyLoad([30, 32, 28, 30], 40);
  assert.ok(load.ok && load.verdict === "급히 늘어남");
  near(load.ratio, 40 / 30, 1e-9);
  near(load.nextMax, 44, 1e-9);
  assert.equal(T.weeklyLoad([30, 30], 31).verdict, "알맞음");
  assert.equal(T.weeklyLoad([30, 30], 10).verdict, "줄어듦");
  near(T.weeklyLoad([8], 8).nextMax, 9.5, 1e-9);
  assert.equal(T.weeklyLoad([], 10).ok, false);
});

test("보급 · 카보로딩 · 테이퍼 · 제한시간", () => {
  const short = T.fuelPlan(10, 3000);
  assert.ok(short.ok && short.gels === 0);
  const full = T.fuelPlan(42.195, 4 * 3600);
  assert.ok(full.ok && full.gels >= 5 && full.gels <= 10);
  assert.deepEqual(full.perHour, [60, 90]);
  near(full.at[0].sec, 2700, 1e-9);
  assert.ok(full.at.at(-1).sec <= 4 * 3600 - 20 * 60 + 1e-6);
  for (let i = 1; i < full.at.length; i += 1) assert.ok(full.at[i].km > full.at[i - 1].km);
  const half = T.fuelPlan(21.0975, 2 * 3600);
  assert.deepEqual(half.perHour, [30, 60]);
  const carb = T.carbLoad(60);
  assert.deepEqual([carb.perDayG, carb.days], [[480, 600], 3]);
  assert.equal(T.carbLoad(10).ok, false);
  const taper = T.taperPlan("2027-03-21", "2027-03-01", 42.195, 60);
  assert.ok(taper.ok && taper.dday === 20);
  assert.deepEqual(taper.weeks.map((week) => [week.from, week.to, week.km]), [["2027-03-01", "2027-03-07", 48], ["2027-03-08", "2027-03-14", 36], ["2027-03-15", "2027-03-21", 24]]);
  assert.equal(T.taperPlan("2027-03-21", "2027-03-01", 10, 30).weeks.length, 2);
  assert.equal(T.taperPlan("2027-03-01", "2027-03-21", 10, 30).error, "대회 날이 지났어요");
  assert.equal(T.taperPlan("없음", "2027-03-21", 10, 30).ok, false);
  const cut = T.cutoffCheck(42.195, 400, 5 * 3600, [{ km: 21.0975, sec: 2.5 * 3600 }, { km: 35, sec: 4 * 3600 + 600 }]);
  assert.ok(cut.ok && cut.pass);
  near(cut.margin, 5 * 3600 - 42.195 * 400, 1e-9);
  assert.equal(T.cutoffCheck(42.195, 440, 5 * 3600).pass, false);
  const gate = T.cutoffCheck(42.195, 420, 5 * 3600, [{ km: 21.0975, sec: 8700 }]);
  assert.ok(gate.ok && !gate.pass && !gate.gates[0].pass && gate.margin > 0);
  near(gate.needPace, 8700 / 21.0975, 1e-9);
});

test("더위 보정 · 땀 · 칼로리", () => {
  const cool = T.heatPace(300, 10, { humidity: 50 });
  assert.ok(cool.ok && cool.pace === 300 && cool.slowPct === 0 && !cool.tooHot);
  const hot = T.heatPace(300, 30, { dewC: 22 });
  assert.ok(hot.ok && hot.pace > 300 && hot.slowPct === 6);
  near(hot.pace, 318, 1e-9);
  assert.equal(T.heatPace(300, 38, { dewC: 28 }).tooHot, true);
  assert.equal(T.heatPace(300, 20, {}).ok, false);
  assert.equal(T.heatPace(300, 20, { dewC: 25 }).ok, false);
  const sweat = T.sweatRate(70, 69.2, 0.5, 60);
  assert.ok(sweat.ok);
  near(sweat.perHourL, 1.3, 1e-9);
  near(sweat.lossPct, (0.8 / 70) * 100, 1e-9);
  assert.equal(T.sweatRate(70, 71, 0.2, 60).ok, false);
  assert.equal(T.calories(60, 10).kcal, 600);
  assert.equal(T.calories(60, 0).ok, false);
});

test("케이던스 · 트레드밀 · 언덕 보정 · 러닝화", () => {
  const c = T.cadence(180, 300);
  near(c.intervalMs, 333.333, 0.001);
  near(c.strideM, 1000 / 300 / 3, 1e-12);
  assert.equal(T.cadence(180).strideM, null);
  assert.equal(T.cadence(90).ok, false);
  const flat = T.treadmill(12, 0);
  assert.ok(flat.ok && flat.pace === 300 && flat.flatPace === 300);
  const up = T.treadmill(10, 2);
  near(up.flatKmh, 10.9, 1e-9);
  assert.ok(up.flatPace < up.pace);
  near(T.paceToKmh(T.kmhToPace(11.3)), 11.3, 1e-12);
  near(T.gradePace(300, 0).factor, 1, 1e-12);
  const hill = T.gradePace(360, 5);
  assert.ok(hill.ok && hill.factor > 1.2 && hill.factor < 1.4 && hill.flatPace < 360);
  const down = T.gradePace(300, -5);
  assert.ok(down.factor < 1 && down.flatPace > 300);
  assert.equal(T.gradePace(300, 50).ok, false);
  const shoes = T.shoeMileage([{ shoe: "가", km: 10 }, { shoe: "가", km: 5.5 }, { shoe: "나", km: 7 }, { km: 3 }, { shoe: "가", km: Number.NaN }], [{ name: "가", startKm: 590 }, { name: "나" }, { name: "다", startKm: 810 }]);
  assert.deepEqual(shoes, [{ name: "가", km: 605.5, left: 195, state: "곧 교체 시기" }, { name: "나", km: 7, left: 793, state: "괜찮음" }, { name: "다", km: 810, left: 0, state: "교체 신호" }]);
});

test("주소 공유: 같은 값 = 같은 주소 = 같은 결과", () => {
  const query = T.encodeState({ t: 3000, km: 10, plan: "negative", bad: Number.NaN, "나쁜열쇠": 1, empty: "" });
  assert.equal(query, "km=10&plan=negative&t=3000");
  const back = T.decodeState(`?${query}&x=9`, { km: "n", t: "n", plan: "s" });
  assert.deepEqual(back, { km: 10, t: 3000, plan: "negative" });
  assert.deepEqual(T.solvePace({ km: back.km, sec: back.t }), T.solvePace({ km: 10, sec: 3000 }));
  assert.deepEqual(T.decodeState("km=abc&plan=" + "가".repeat(41), { km: "n", plan: "s" }), {});
  assert.equal(T.encodeState({ pace: 301.23456 }), "pace=301.235");
});

test("내 값: 올바른 칸만 남김 · 기기 먼저 · 훈련 페이스와 최대심박이 나옴", () => {
  assert.equal(M.ME_STORAGE_KEY, "robom:me:v1");
  assert.deepEqual(M.parseMe(""), {});
  assert.deepEqual(M.parseMe("{깨짐"), {});
  assert.deepEqual(M.cleanMe({ race: { km: 10, sec: 3000.4, date: "2026-11-01" }, hrMax: 188.4, hrRest: 52, weightKg: 63.44, age: 41, 다른것: 1 }), { race: { km: 10, sec: 3000, date: "2026-11-01" }, hrMax: 188, hrRest: 52, weightKg: 63.4, age: 41 });
  assert.deepEqual(M.cleanMe({ race: { km: 10, sec: 600 }, hrMax: 300, hrRest: 20, weightKg: 5, age: 150 }), {});
  assert.deepEqual(M.cleanMe({ race: { km: 10, sec: 3000, date: "어제" }, hrMax: 150, hrRest: 105 }).race, { km: 10, sec: 3000 });
  assert.deepEqual(M.cleanMe({ hrMax: 125, hrRest: 105 }), { hrMax: 125, hrRest: 105 });
  assert.deepEqual(M.cleanMe({ hrMax: 120, hrRest: 110 }), { hrMax: 120, hrRest: 110 });
  assert.deepEqual(M.mergeMe({ weightKg: 60 }, { weightKg: 70, age: 35 }), { weightKg: 60, age: 35 });
  assert.deepEqual(M.mergeMe({}, null), {});
  const me = M.cleanMe({ race: { km: 10, sec: 3000 }, age: 40 });
  near(M.meVdot(me), 40, 1);
  assert.deepEqual(M.mePaces(me), T.trainingPaces(10, 3000).paces);
  assert.equal(M.meHrMax(me), 180);
  assert.equal(M.meHrMax({ hrMax: 191, age: 40 }), 191);
  assert.equal(M.mePaces({}), null);
  assert.deepEqual(M.meMissing(me, ["race", "hrMax", "weightKg"]), ["weightKg"]);
  // 도구 목록이 가리키는 내 값 칸은 모두 있는 칸.
  for (const tool of T.TOOLS) for (const key of tool.me) assert.ok(["race", "hrMax", "hrRest", "weightKg", "age"].includes(key), tool.slug);
  assert.deepEqual(M.readMe(), {}, "서버에서는 빈 값");
});

test("내 페이스 한 값(정모 거르기): 도구 화면 \"내 페이스\"와 같은 값 · 기록 없으면 null", () => {
  // 도구 화면에서 "내 페이스"를 받는 도구(제한시간 체크)는 내 값의 최근 기록(race)에서 채워요.
  const cutoff = T.TOOLS.find((tool) => tool.slug === "cutoff");
  assert.ok(cutoff.inputs.includes("내 페이스") && cutoff.me.includes("race"));
  for (const race of [{ km: 10, sec: 3000 }, { km: 5, sec: 1499 }, { km: 21.0975, sec: 6543 }, { km: 42.195, sec: 14_400 }]) {
    const me = M.cleanMe({ race });
    const tool = T.solvePace({ km: me.race.km, sec: me.race.sec });
    assert.ok(tool.ok);
    assert.equal(M.mePace(me), tool.pace, `${race.km}km ${race.sec}초`);
  }
  assert.equal(M.mePace(M.cleanMe({ race: { km: 10, sec: 3000 } })), 300);
  assert.equal(M.mePace({}), null);
  assert.equal(M.mePace({ hrMax: 190 }), null);
});
