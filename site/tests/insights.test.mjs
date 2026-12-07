// 워치·건강 자료 분석(lib/insights, MASTER_PLAN §17) 공식 단위 시험. 시험 값은 research-v24/R7 §3 의 예와 대니얼스 표.
// 빌드 없이 .ts 를 바로 불러온다(tests/support/ts-resolve.mjs + json-resolve.mjs).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const P = await import("../lib/insights/predict.ts");
const E = await import("../lib/insights/efficiency.ts");
const G = await import("../lib/insights/goal.ts");
const L = await import("../lib/insights/load.ts");
const R = await import("../lib/insights/readiness.ts");
const F = await import("../lib/insights/form.ts");
const S = await import("../lib/insights/shoes.ts");
const H = await import("../lib/insights/heat.ts");
const GR = await import("../lib/insights/grade.ts");
const Z = await import("../lib/insights/zones.ts");
const T = await import("../lib/insights/threshold.ts");
const SEG = await import("../lib/insights/segments.ts");
const RR = await import("../lib/insights/race-ready.ts");
const REP = await import("../lib/insights/report.ts");
const FMT = await import("../lib/insights/format.ts");
const DEV = await import("../lib/insights/devices.ts");
const { buildInsights } = await import("../lib/insights/build.ts");
const { insightsPreview } = await import("../data/insights-preview.ts");

const near = (actual, expected, tol, msg) => assert.ok(Math.abs(actual - expected) <= tol, `${msg ?? ""} ${actual} ≉ ${expected} ±${tol}`);
const sec = FMT.parseClock;

test("F2 대니얼스 VDOT: 10K 50:00 → 40.01, 그 VDOT 로 5K 24:06 · 하프 1:50:52 · 풀 3:49:34 (R7)", () => {
  const v = P.vdotFromRace(10000, 3000);
  near(v, 40.01, 0.005, "VDOT");
  near(P.raceTimeFromVdot(v, 5000), sec("24:06"), 1.5, "5K");
  near(P.raceTimeFromVdot(v, 21097.5), sec("1:50:52"), 2, "하프");
  near(P.raceTimeFromVdot(v, 42195), sec("3:49:34"), 3, "풀");
  near(P.raceTimeFromVdot(44, 21097.5), sec("1:42:12"), 2, "VDOT 44 하프");
  near(P.raceTimeFromVdot(v, 10000), 3000, 0.5, "거꾸로 다시 50:00");
});

test("F2 대니얼스 표 견주기: VDOT 30·40·50·60 의 5K·10K·하프·풀 (표 값 ±0.3%)", () => {
  const table = {
    30: ["30:40", "1:03:46", "2:21:04", "4:49:17"],
    40: ["24:08", "50:03", "1:50:59", "3:49:45"],
    50: ["19:57", "41:21", "1:31:35", "3:10:49"],
    60: ["17:03", "35:22", "1:18:09", "2:43:25"],
  };
  for (const [vdot, times] of Object.entries(table)) {
    [5000, 10000, 21097.5, 42195].forEach((m, i) => near(P.raceTimeFromVdot(+vdot, m), sec(times[i]), sec(times[i]) * 0.003, `VDOT ${vdot} ${m}m`));
  }
  // 50:00 10K 는 VDOT 약 40, 52:10(피리)은 약 38.1
  near(P.vdotFromRace(10000, sec("52:10")), 38.07, 0.01, "피리 10K");
});

test("F1 리겔: 10K 50:00 → 하프 1:50:19 · 풀 3:50:01, 풀은 주간 거리로 지수를 올린다", () => {
  near(P.riegel(3000, 10000, 21097.5), sec("1:50:19"), 1.5, "하프");
  near(P.riegel(3000, 10000, 42195), sec("3:50:01"), 2, "풀");
  near(P.riegel(sec("52:10"), 10000, 21097.5), sec("1:55:06"), 1.5, "피리 하프");
  assert.equal(P.riegelExponent(42195, 30), 1.1);
  assert.equal(P.riegelExponent(42195, 50), 1.08);
  assert.equal(P.riegelExponent(42195, 70), 1.06);
  assert.equal(P.riegelExponent(21097.5, 20), 1.06);
});

test("F2 기기 VO2max → VDOT: 대회와의 차 중앙값(±10 자름) + 28일 중앙값, 3 넘게 뛴 값은 버림", () => {
  assert.equal(P.deviceOffset([]), 0);
  near(P.deviceOffset([{ raceVdot: 38, deviceVo2max: 47 }, { raceVdot: 34, deviceVo2max: 47 }, { raceVdot: 37, deviceVo2max: 46 }]), -9, 1e-9, "중앙값");
  assert.equal(P.deviceOffset([{ raceVdot: 30, deviceVo2max: 50 }]), -10, "자름");
  near(P.vdotFromDevice([47, 47.2, 47.4], -9), 38.2, 1e-9);
  near(P.vdotFromDevice([47, 52, 47.4], 0), 47.2, 1e-9, "튄 값 버림");
});

test("F3 심박으로 본 VO2max: v_ref 180 m/분 → 40.9, 창이 8개 안 되면 쓰지 않음", () => {
  near(3.5 + (P.vo2Cost(180) - 3.5) / 0.75, 40.9, 0.05);
  const pts = Array.from({ length: 10 }, (_, i) => ({ date: `2026-11-${String(10 + i).padStart(2, "0")}`, hr: 130 + i * 3, v: 140 + i * 4 }));
  const model = E.hrVo2max(pts, "2026-11-30", 50, 190);
  assert.ok(model);
  near(model.hrRef, 155, 1e-9, "HR_ref = 50 + 0.75 × 140");
  near(model.vRef, 140 + ((155 - 130) / 3) * 4, 1e-6, "v_ref");
  assert.equal(E.hrVo2max(pts.slice(0, 7), "2026-11-30", 50, 190), null);
  near(E.efficiencyOf(10, 3000, 150), 200 / 150, 1e-9, "EF = 속도 ÷ 심박");
  near(E.paceAtHr(200 / 150, 150), 300, 1e-9);
  near(E.decoupling(1.2, 1.14), 5, 1e-9);
});

test("F4 근거 합치기: 대회 1:50:52 · 기기 1:42:12 · 심박 1:48:35 → 가운데 1:48:21, 범위 1:43:52~1:52:50, 기여 50·21·30% (R7)", () => {
  const blend = P.blendBases([
    { key: "race", sec: sec("1:50:52"), sigma: P.raceSigma(10000, 21097.5, 6) },
    { key: "device", sec: sec("1:42:12"), sigma: P.SIGMA.device },
    { key: "hr", sec: sec("1:48:35"), sigma: P.SIGMA.hr },
  ]);
  near(blend.center, sec("1:48:21"), 2, "가운데");
  near(blend.low, sec("1:43:52"), 3, "아래");
  near(blend.high, sec("1:52:50"), 3, "위");
  assert.deepEqual(blend.shares.map((s) => Math.round(s.share * 100)), [50, 21, 30]);
  // 근거 하나: 바닥 1.5% 아래로 좁아지지 않는다
  const one = P.blendBases([{ key: "race", sec: 6000, sigma: 0.01 }]);
  near(one.sigma, 0.015, 1e-12);
  assert.equal(P.blendBases([]), null);
  assert.equal(P.roundFor(5000, 1504), 1500);
  assert.equal(P.roundFor(21097.5, 6943), 6960);
});

test("F5 목표 가능성: 하프 목표 1:55 · 예상 1:48 → 가능 여유 7분, 예상 1:55:43(13주 남음) → 도전 가능, 멀면 어려움 + 현실 목표", () => {
  near(P.vdotFromRace(21097.5, sec("1:55:00")), 38.3, 0.05, "목표 VDOT");
  const ok = G.goalFeasibility({ meters: 21097.5, centerSec: sec("1:48:00"), goalSec: sec("1:55:00"), today: "2026-12-05", raceDate: "2027-03-07" });
  assert.equal(ok.status, "가능");
  assert.equal(ok.marginSec, 7 * 60);
  const piri = G.goalFeasibility({ meters: 21097.5, centerSec: sec("1:55:43"), goalSec: sec("1:55:00"), today: "2026-12-05", raceDate: "2027-03-07" });
  assert.equal(piri.weeks, 13);
  near(piri.gain, 2.2, 1e-9, "G = (13 − 2) / 5");
  assert.equal(piri.status, "도전 가능");
  const tight = G.goalFeasibility({ meters: 21097.5, centerSec: sec("2:00:00"), goalSec: sec("1:55:00"), today: "2026-12-05", raceDate: "2027-03-07" });
  assert.equal(tight.status, "빠듯");
  const hard = G.goalFeasibility({ meters: 21097.5, centerSec: sec("2:10:00"), goalSec: sec("1:55:00"), today: "2026-12-05", raceDate: "2027-03-07", steadyWeeks: false });
  assert.equal(hard.status, "어려움");
  near(hard.gain, 1.1, 1e-9, "주 3회 안 되면 G ÷ 2");
  assert.ok(hard.realisticSec > sec("1:55:00") && hard.realisticSec < sec("2:10:00"));
});

test("F6 훈련량 변화: TRIMP 50분·150·안정 50·최대 190(남) → 90, 지수 이동 평균, 위험 숫자 없이 사실 한 줄", () => {
  near(L.trimp(50, 150, 50, 190, "m"), 90, 0.2);
  near(L.srpe(30, 5), 50, 1e-9);
  const flat = Array(60).fill(50);
  near(L.ewmaRatio(flat).ratio, 1, 1e-9, "한결같으면 1");
  assert.equal(L.ewmaRatio(flat.slice(0, 20)), null, "28일 전엔 모으는 중");
  const jump = [...Array(53).fill(30), ...Array(7).fill(100)];
  assert.ok(L.ewmaRatio(jump).ratio > 1.5);
  assert.deepEqual(["가볍게", "알맞음", "알맞음", "빨리 느는 중", "급히 늘어남"], [0.7, 0.8, 1.3, 1.4, 1.6].map(L.loadBand));
  const week = (perDay) => Array(7).fill(perDay);
  const line = L.loadChangeLine([...week(10), ...week(10), ...week(10), ...week(10), ...week(14)]);
  assert.equal(line.text, "지난 4주보다 40% 많음 · 천천히 늘리기");
  assert.equal(L.loadChangeLine([...week(10), ...week(10), ...week(10), ...week(10), ...week(10)]).text, "지난 4주와 비슷");
  near(L.weeklyJump([20, 22, 30]), 50, 1e-9);
  assert.doesNotMatch(JSON.stringify(line), /위험|부상/);
});

test("F7 준비도: 갤럭시는 수면 + 잠잘 때 심박(갤럭시 기준), HRV 방식이 다르면 섞지 않음, 잠 5시간 미만이면 최대 보통", () => {
  const day = (i, patch = {}) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, restingHr: null, sleepHrLow: 50 + (i % 3) - 1, hrvMs: null, hrvMethod: null, sleepMin: 420 + ((i % 5) - 2) * 15, vo2max: null, spo2: null, respRate: null, weightKg: null, ...patch });
  const base = Array.from({ length: 29 }, (_, i) => day(i));
  const good = R.readiness(base);
  assert.equal(good.basis, "갤럭시 기준");
  assert.equal(good.hrKind, "잠잘 때 심박");
  assert.equal(good.level, "좋음");
  const meh = R.readiness([...base.slice(0, 28), day(28, { sleepHrLow: 51, sleepMin: 380 })]);
  assert.equal(meh.level, "보통");
  const bad = R.readiness([...base.slice(0, 28), day(28, { sleepHrLow: 55, sleepMin: 320 })]);
  assert.equal(bad.level, "쉬어 가기");
  const short = R.readiness([...base.slice(0, 28), day(28, { sleepMin: 290, sleepHrLow: 48 })]);
  assert.equal(short.level, "보통", "5시간 미만 덮어쓰기");
  // HRV: RMSSD 기준선에 애플 SDNN 오늘 값을 섞지 않는다
  const rmssd = base.map((d, i) => ({ ...d, restingHr: 52, hrvMs: 45 + (i % 4), hrvMethod: "rmssd" }));
  assert.equal(R.readiness(rmssd).basis, "HRV 포함");
  const mixed = [...rmssd.slice(0, 28), { ...rmssd[28], hrvMs: 30, hrvMethod: "sdnn" }];
  assert.ok(!R.readiness(mixed).parts.some((p) => p.key === "hrv"));
  assert.equal(R.readinessAdvice("보통", { kind: "tempo", title: "템포런 35분", minutes: 35 }), "템포런 대신 이지런 추천");
  assert.equal(R.readinessAdvice("보통", { kind: "long", title: "롱런 90분", minutes: 90 }), "롱런 90분 대신 60분 추천");
  assert.equal(R.readinessAdvice("쉬어 가기", { kind: "easy", title: "이지런 40분", minutes: 40 }), "쉬거나 20~30분 아주 가볍게");
});

test("F8 자세 점수: 가민 색 띠 5단계, 고칠 점은 가장 낮은 항목(수직 비율 > 접지 > 케이던스 > 균형), 갤럭시는 케이던스만", () => {
  assert.deepEqual([186, 178, 170, 158, 150].map(F.cadencePoints), [5, 4, 3, 2, 1]);
  assert.deepEqual([210, 230, 260, 290, 320].map(F.gctPoints), [5, 4, 3, 2, 1]);
  assert.deepEqual([5.8, 7.0, 8.0, 9.4, 10.5].map(F.vrPoints), [5, 4, 3, 2, 1]);
  assert.deepEqual([50.5, 51.5, 53].map(F.balancePoints), [3, 2, 1]);
  near(F.verticalRatio(8.6, 1.0), 8.6, 1e-9);
  const s = F.formScore({ cadence: 170, gctMs: 260, vertRatio: 9.0, balanceL: 50.5 });
  assert.equal(s.level, 3);
  assert.equal(s.fix.key, "vr");
  const tie = F.formScore({ cadence: 160, gctMs: 290, vertRatio: null, balanceL: null });
  assert.equal(tie.fix.key, "gct", "같으면 접지가 먼저");
  const galaxy = F.formScore({ cadence: 166, gctMs: null, vertRatio: null, balanceL: null });
  assert.ok(galaxy.cadenceOnly);
  assert.equal(galaxy.fix.text, "보폭 조금 줄이고 발 더 자주");
  assert.equal(F.formScore({ cadence: 180, gctMs: 230, vertRatio: 7, balanceL: 50 }).fix, null, "모두 4점 이상이면 고칠 점 없음");
  const cad = F.cadenceBySpeed([{ v: 150, cadence: 166 }, { v: 160, cadence: 169 }, { v: 170, cadence: 172 }, { v: 180, cadence: 175 }]);
  near(cad.c1, 0.3, 1e-9);
  near(cad.at(400).cadence, 166, 1e-9, "6:40 = 150 m/분");
  near(F.lateCadenceDrop([{ sec: 300, cad: 176 }, { sec: 300, cad: 176 }, { sec: 300, cad: 176 }, { sec: 302, cad: 175 }, { sec: 304, cad: 172 }]), -4, 1e-9);
});

test("F10 신발: 누적 480km(600의 80%) 넘으면 곧 교체 시기, 접지 +3% 그리고 케이던스 −2 그리고 300km 넘으면 교체 신호", () => {
  const run = (i, gct, cad) => ({ id: `s${i}`, date: `2026-10-${String(i + 1).padStart(2, "0")}`, kind: "easy", km: 10, sec: 4000 + (i % 3) * 20, gctMs: gct, cadence: cad });
  assert.equal(S.shoeWear([run(0, null, null)], 500).signal, "곧 교체 시기");
  assert.equal(S.shoeWear([run(0, null, null)], 100).signal, "괜찮음");
  const worn = [...Array.from({ length: 10 }, (_, i) => run(i, 250, 170)), ...Array.from({ length: 5 }, (_, i) => run(10 + i, 262, 167))];
  const w = S.shoeWear(worn, 250);
  assert.equal(w.signal, "교체 신호");
  near(w.gctChangePct, 4.8, 0.01);
  near(w.cadenceChange, -3, 1e-9);
});

test("F11 더위: 28°C·습도 70% → 이슬점 22.0 → 합 154 → 6% → 5:00 은 5:18 (R7), 표는 띠의 위쪽 값", () => {
  const dew = H.dewPoint(28, 70);
  near(dew, 22.0, 0.05);
  near(H.heatSum(28, dew), 154, 0.5);
  assert.equal(H.heatSlowdownPct(28, dew), 6);
  near(H.heatAdjustedPace(300, 28, dew), 318, 1e-9);
  assert.equal(H.heatSlowdownPct(5, 0), 0);
  assert.equal(H.heatSlowdownPct(38, 30), null, "180 넘으면 기록 욕심 내지 않기");
  // 내 몸 기준: 느려짐 % = k·(S − 100) 을 그대로 되찾는다, 15개 전엔 표와 반씩
  const pts = Array.from({ length: 16 }, (_, i) => ({ sum: 105 + i * 4, slowPct: 0.1 * (5 + i * 4) }));
  const mine = H.personalHeat(pts);
  near(mine.k, 0.1, 1e-9);
  assert.equal(mine.mix, 1);
  assert.equal(H.personalHeat(pts.slice(0, 10)).mix, 0.5);
});

test("F12 심박 구간 자동: 카르보넨 최대 188·안정 52 → 120/134/147/161/174/188, 기록 없으면 타나카 208 − 0.7·나이", () => {
  const zones = Z.karvonenZones(188, 52);
  assert.deepEqual(zones.map((z) => z.lo), [120, 134, 147, 161, 174]);
  assert.equal(zones[4].hi, 188);
  assert.deepEqual(Z.estimateHrMax([[180]], 32), { hrMax: 186, from: "나이 공식(추정)" });
  assert.equal(Z.estimateHrMax([[181, 183], [184], [182, 250]], 32).from, "기록");
  assert.equal(Z.estimateHrRest([50, 52, 51, 49, 60]), 51);
});

test("F13 역치: 역치 속도 = VDOT × %max(60분) 의 속도(VDOT 50 → 약 4:13/km), 심박은 기록·회귀 평균을 최대의 80~95% 로", () => {
  near(P.sustainableFraction(60), 0.888, 0.001);
  near(T.thresholdPace(50), sec("4:13"), 2);
  const steady = [{ hr: 130, v: 150 }, { hr: 140, v: 160 }, { hr: 150, v: 170 }, { hr: 160, v: 180 }];
  const est = T.thresholdEstimate({ vdot: 50, hrMax: 190, steady, raceHr: null });
  assert.equal(est.from, "심박");
  assert.equal(est.hr, Math.round(Math.min(0.95 * 190, Math.max(0.8 * 190, 130 + (T.thresholdSpeed(50) - 150)))));
  assert.equal(T.thresholdEstimate({ vdot: 40, hrMax: 190, steady: [], raceHr: 170 }).hr, 170);
});

test("F14 오르막 보정: 미네티 C(0) = 3.6, C(0.1) = 5.968, 평지는 그대로", () => {
  near(GR.minettiCost(0), 3.6, 1e-12);
  near(GR.minettiCost(0.1), 5.9682, 0.001);
  near(GR.gradeFactor(0.1), 1.6578, 0.001);
  near(GR.gradeAdjustedPace(400, 0), 400, 1e-12);
  near(GR.gradeAdjustedRun([{ meters: 1000, sec: 400, elev: 0 }, { meters: 1000, sec: 400, elev: 0 }]), 400, 1e-9);
  assert.ok(GR.gradeAdjustedRun([{ meters: 1000, sec: 420, elev: 30 }]) < 420, "오르막은 평지 환산이 더 빠르다");
  assert.equal(GR.equivalentDistance(10000, 100, 100), 10200);
});

test("F16 개인 기록 구간: 두 포인터로 1K·5K 가장 빠른 구간, 짧은 기록은 빼기", () => {
  const { dist, time } = SEG.seriesFromSplits(10, Array.from({ length: 10 }, (_, i) => ({ sec: i === 6 ? 270 : 300 })));
  near(SEG.fastestSegment(dist, time, 1000).sec, 270, 1e-9, "7번째 km");
  near(SEG.fastestSegment(dist, time, 5000).sec, 1470, 1e-9);
  assert.equal(SEG.fastestSegment(dist, time, 21097.5), null);
  const prs = SEG.findPrSegments([{ id: "a", date: "2026-11-20", kind: "test", km: 10, splits: Array(10).fill({ sec: 313, elev: 0 }) }]);
  assert.deepEqual(prs.map((p) => p.label), ["1K", "5K", "10K"]);
  assert.ok(prs[2].whole);
});

test("F17 대회 준비 점검: 하프는 8주 최장 16km · 6주 주평균 25km · 주 3회 넘은 주 6개", () => {
  const ok = RR.raceReadiness({ meters: 21097.5, today: "2026-12-05", raceDate: "2027-03-07", longestKm8w: 21.1, weeklyKm6w: 26.8, steadyWeeks8w: 7 });
  assert.equal(ok.status, "잘 됨");
  assert.equal(ok.weeksLeft, 13);
  const almost = RR.raceReadiness({ meters: 21097.5, today: "2026-12-05", raceDate: "2027-03-07", longestKm8w: 12.9, weeklyKm6w: 22, steadyWeeks8w: 7 });
  assert.equal(almost.status, "거의 됨");
  assert.equal(almost.weeksToPeak, 4, "12.9 → 18km 한 주 10%씩");
  assert.ok(almost.onTime);
  assert.equal(RR.raceReadiness({ meters: 42195, today: "2026-12-05", raceDate: "2026-12-20", longestKm8w: 15, weeklyKm6w: 20, steadyWeeks8w: 2 }).status, "보충 필요");
});

test("월 리포트·글자·기기 표", () => {
  const runs = [
    { id: "a", date: "2026-10-05", kind: "easy", km: 10, sec: 4000, hrAvg: 140 },
    { id: "b", date: "2026-11-02", kind: "easy", km: 6, sec: 2400, hrAvg: 140 },
    { id: "c", date: "2026-11-09", kind: "long", km: 12, sec: 4560, hrAvg: 142 },
  ];
  const rep = REP.monthlyReport(runs, [], "2026-11");
  assert.equal(rep.km, 18);
  assert.equal(rep.runs, 2);
  assert.equal(rep.longest.km, 12);
  near(rep.vsPrevPct, 80, 1e-9);
  assert.equal(rep.best.id, "c", "같은 심박에서 가장 빠른 날");
  assert.equal(REP.prevMonth("2027-01"), "2026-12");
  assert.equal(FMT.clockText(6943), "1:55:43");
  assert.equal(FMT.rangeText(6777, 7109), "1:53~1:58");
  assert.equal(FMT.gapText(43), "43초");
  assert.equal(FMT.gapText(90), "1분 30초");
  // 갤럭시(헬스 커넥트)는 케이던스·HRV·안정 시 심박·러닝 다이내믹스·달린 길을 안 준다(MASTER_PLAN §17-8)
  for (const key of ["cadence", "hrv", "rhr", "gct", "vo", "balance", "route"]) assert.equal(DEV.availability("galaxy", key), "no", key);
  for (const key of ["vo2max", "hr", "sleep", "spo2", "weight"]) assert.equal(DEV.availability("galaxy", key), "yes", key);
  assert.equal(DEV.availability("garmin", "gct"), "yes");
});

test("미리 보기 피리: 10K 52:10 · 주 약 28km · VO2max 47~48 · 갤럭시 워치 → 하프 예상 1:53~1:57 안팎, 목표 1:55 도전 가능", () => {
  const s = insightsPreview;
  const i = buildInsights(s);
  const half = i.predictions.find((p) => p.key === "half").prediction;
  assert.ok(half.center > sec("1:53:00") && half.center < sec("1:57:00"), `하프 가운데 ${FMT.clockText(half.center)}`);
  assert.ok(half.low > sec("1:52:00") && half.high < sec("1:59:00"), `하프 범위 ${FMT.rangeText(half.low, half.high)}`);
  near(i.predictions.find((p) => p.key === "10k").prediction.center, sec("52:10"), 40, "10K 예상은 잰 기록 근처");
  assert.deepEqual(half.shares.map((x) => x.key), ["race", "device", "hr"], "근거 3개");
  assert.ok(["가능", "도전 가능"].includes(i.goalCheck.status));
  const vo2 = s.days.filter((d) => d.vo2max != null && d.date >= "2026-11-07").map((d) => d.vo2max);
  assert.ok(vo2.length >= 8 && vo2.every((v) => v >= 46.8 && v <= 48), "최근 4주 VO2max 47~48");
  const weeks = i.weeklyKm.slice(0, -1);
  near(weeks.reduce((a, b) => a + b, 0) / weeks.length, 29, 3, "주평균 거리");
  assert.equal(s.runs.length >= 40, true, "12주 기록");
  assert.ok(s.runs.every((r) => r.device === "galaxy" || r.device === "robom"));
  assert.ok(s.runs.every((r) => r.gctMs == null && r.vertOscCm == null && r.balanceL == null && r.powerW == null), "러닝 다이내믹스·파워 없음");
  // 워치만으로 달린 기록은 케이던스 없음(휴대폰으로 함께 잰 합친 기록 r1 만 있다)
  assert.ok(s.runs.filter((r) => r.device === "galaxy" && r.id !== "r1").every((r) => r.cadence == null && r.elevGainM == null), "갤럭시는 케이던스·고도 없음");
  assert.ok(s.days.every((d) => d.hrvMs == null && d.restingHr == null), "갤럭시는 HRV·안정 시 심박 없음");
  assert.equal(i.readiness.basis, "갤럭시 기준");
  assert.equal(i.readiness.level, "보통");
  const r8 = s.runs.find((r) => r.id === "r8");
  assert.equal(r8.sec, sec("52:10"));
  assert.deepEqual(i.prs.map((p) => p.label), ["1K", "5K", "10K", "하프"]);
  assert.equal(FMT.clockText(i.prs.find((p) => p.key === "1k").sec), "4:41");
  assert.equal(FMT.clockText(i.prs.find((p) => p.key === "half").sec), "2:08:30");
  assert.equal(i.shoes.find((x) => x.id === "daily").totalKm.toFixed(0), "588");
  assert.equal(i.shoes.find((x) => x.id === "daily").signal, "곧 교체 시기");
});

test("가민 연결 PKCE: RFC 7636 예시 값, 허락 주소, 돌아온 state 확인(10분·같은 state), 비밀 없음", async () => {
  const C = await import("../lib/insights/connect.ts");
  assert.equal(await C.s256Challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  const v = C.randomVerifier();
  assert.match(v, /^[A-Za-z0-9\-._~]{64}$/);
  const url = new URL(C.garminAuthorizeUrl({ clientId: "abc", redirectUri: "https://robom.kr/connect/garmin/callback/", challenge: "xyz", state: "s1" }));
  assert.equal(url.origin + url.pathname, "https://connect.garmin.com/oauth2Confirm");
  assert.deepEqual(Object.fromEntries(url.searchParams), { client_id: "abc", response_type: "code", code_challenge: "xyz", code_challenge_method: "S256", redirect_uri: "https://robom.kr/connect/garmin/callback/", state: "s1" });
  const store = (rec) => { let raw = rec ? JSON.stringify(rec) : null; return { getItem: () => raw, removeItem: () => { raw = null; } }; };
  const rec = { verifier: "v".repeat(64), state: "s1", createdAt: 1_000_000 };
  assert.deepEqual(C.readGarminCallback("?code=c1&state=s1", store(rec), 1_000_000 + 60_000), { ok: true, code: "c1", verifier: rec.verifier });
  assert.equal(C.readGarminCallback("?code=c1&state=bad", store(rec), 1_000_000).reason, "state");
  assert.equal(C.readGarminCallback("?code=c1&state=s1", store(rec), 1_000_000 + 11 * 60_000).reason, "state", "10분 지남");
  assert.equal(C.readGarminCallback("?error=access_denied", store(rec)).reason, "denied");
  assert.deepEqual(await C.exchangeGarminCode({ code: "c", codeVerifier: "v", redirectUri: "r" }), { ok: false, reason: "not-implemented" });
  assert.equal(C.lastSyncText("2026-12-05T14:50:00+09:00", new Date("2026-12-05T15:00:00+09:00")), "10분 전 가져옴");
  const src = await (await import("node:fs/promises")).readFile(new URL("../lib/insights/connect.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /client_secret\s*[:=]\s*["'][^"']+["']/i, "비밀 값 없음");
});

test("하프 예측은 한 곳: preview-runner 의 예측 = 분석(buildInsights) 예측(하프 1분 단위)", async () => {
  const { buildInsights } = await import("../lib/insights/build.ts");
  const { insightsPreview } = await import("../data/insights-preview.ts");
  const { PREVIEW_HALF_FORECAST, PREVIEW_HALF_FORECAST_SEC, previewRunner } = await import("../data/preview-runner.ts");
  const half = buildInsights(insightsPreview).predictions.find((p) => p.key === "half").prediction;
  assert.equal(P.roundFor(21097.5, half.center), PREVIEW_HALF_FORECAST_SEC);
  assert.equal(previewRunner.myRace.forecast, PREVIEW_HALF_FORECAST);
  const s = PREVIEW_HALF_FORECAST_SEC;
  assert.equal(PREVIEW_HALF_FORECAST, `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);
});
