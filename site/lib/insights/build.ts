// 자료 한 묶음(InsightsSource) → 화면이 쓰는 분석 값 전부. 순수 함수(같은 자료면 늘 같은 값).
// 미리 보기와 로그인한 사람의 자료가 같은 길로 계산된다.
import type { InsightsSource, RunMetrics } from "./types";
import { RACE_DISTANCES } from "./format";
import { deviceOffset, predictRace, vdotFromDevice, vdotFromRace, type Prediction } from "./predict";
import { efficiencyTrend, hrVo2max, steadyPoints, weeklyEfficiency, paceAtHr } from "./efficiency";
import { goalFeasibility } from "./goal";
import { dailyLoads, ewmaRatio, loadBand, loadChangeLine } from "./load";
import { readiness } from "./readiness";
import { cadenceBySpeed, formOfRun, formOfRuns } from "./form";
import { shoeWear } from "./shoes";
import { heatSum, personalHeat, heatSlowdownPct } from "./heat";
import { estimateHrMax, estimateHrRest, karvonenZones } from "./zones";
import { thresholdEstimate } from "./threshold";
import { findPrSegments } from "./segments";
import { raceReadiness } from "./race-ready";
import { monthlyReport, prevMonth } from "./report";
import { sleepEffect } from "./sleep";
import { daysBetween, dayNumber, isoOfDay, median, mondayOf } from "./stats";

const within = (iso: string, today: string, days: number) => daysBetween(iso, today) >= 0 && daysBetween(iso, today) < days;

export function buildInsights(src: InsightsSource) {
  const today = src.today;
  const age = +today.slice(0, 4) - src.profile.birthYear;
  const runs = [...src.runs].sort((a, b) => a.date.localeCompare(b.date));

  // ── 심박 기준(F12) ──
  const hard = runs.filter((r) => (r.kind === "race" || r.kind === "interval" || r.kind === "test") && r.hrMax != null).map((r) => [r.hrMax!]);
  const max = src.profile.hrMax ? { hrMax: src.profile.hrMax, from: "직접 입력" as const } : estimateHrMax(hard, age);
  const restValues = src.days.filter((d) => within(d.date, today, 14)).map((d) => d.restingHr ?? d.sleepHrLow).filter((v): v is number => v != null);
  const hrRest = estimateHrRest(restValues) ?? 60;
  const hrMax = max.hrMax;
  const zones = karvonenZones(hrMax, hrRest);

  // ── 근거: 최근 기록(26주 안 가장 높은 VDOT) ──
  const results = src.results.filter((r) => within(r.date, today, 182));
  const best = results.reduce<(typeof results)[number] | null>((top, r) => (!top || vdotFromRace(r.meters, r.sec) > vdotFromRace(top.meters, top.sec) ? r : top), null);
  // 기기 VO2max: 그날(±3일) 기기 값과 대회 VDOT 의 차
  const vo2At = (iso: string) => {
    const near = src.days.filter((d) => d.vo2max != null && Math.abs(daysBetween(iso, d.date)) <= 3).sort((a, b) => Math.abs(daysBetween(iso, a.date)) - Math.abs(daysBetween(iso, b.date)));
    return near[0]?.vo2max ?? null;
  };
  const pairs = results.map((r) => ({ raceVdot: vdotFromRace(r.meters, r.sec), deviceVo2max: vo2At(r.date) })).filter((p): p is { raceVdot: number; deviceVo2max: number } => p.deviceVo2max != null);
  const offset = deviceOffset(pairs);
  const recentVo2 = src.days.filter((d) => d.vo2max != null && within(d.date, today, 28)).map((d) => d.vo2max!);
  const deviceVdot = vdotFromDevice(recentVo2, offset);
  const steady = steadyPoints(runs, hrRest, hrMax);
  const hrModel = hrVo2max(steady, today, hrRest, hrMax);
  const longest8w = Math.max(0, ...runs.filter((r) => within(r.date, today, 56)).map((r) => r.km));

  const predictions = RACE_DISTANCES.map((d) => ({
    ...d,
    prediction: predictRace(d.meters, {
      race: best ? { meters: best.meters, sec: best.sec, weeksAgo: daysBetween(best.date, today) / 7 } : null,
      device: deviceVdot != null ? { vdot: deviceVdot, withOffset: pairs.length > 0 } : null,
      hrVdot: hrModel?.vdot ?? null,
      longestKm: longest8w,
    }),
  }));

  // ── 주 단위 ──
  const weeks = 12;
  const lastMonday = mondayOf(today);
  const weekStarts = Array.from({ length: weeks }, (_, i) => isoOfDay(dayNumber(lastMonday) - (weeks - 1 - i) * 7));
  const inWeek = (start: string) => runs.filter((r) => daysBetween(start, r.date) >= 0 && daysBetween(start, r.date) < 7);
  const weeklyKm = weekStarts.map((w) => inWeek(w).reduce((s, r) => s + r.km, 0));
  const vo2Weekly = weekStarts.map((w) => {
    const v = src.days.filter((d) => d.vo2max != null && daysBetween(w, d.date) >= 0 && daysBetween(w, d.date) < 7).map((d) => d.vo2max!);
    return { week: w, vo2max: v.length ? median(v) : null };
  });

  // ── 목표·준비 ──
  const goal = src.goal;
  const goalPred = goal ? predictRace(goal.meters, {
    race: best ? { meters: best.meters, sec: best.sec, weeksAgo: daysBetween(best.date, today) / 7 } : null,
    device: deviceVdot != null ? { vdot: deviceVdot, withOffset: pairs.length > 0 } : null,
    hrVdot: hrModel?.vdot ?? null,
    longestKm: longest8w,
  }) : null;
  const steadyWeeks4 = weekStarts.slice(-5, -1).every((w) => inWeek(w).length >= 3);
  const goalCheck = goal && goalPred ? goalFeasibility({ meters: goal.meters, centerSec: goalPred.center, goalSec: goal.goalSec, today, raceDate: goal.date, steadyWeeks: steadyWeeks4 }) : null;
  const weekly6 = weeklyKm.slice(-7, -1);
  const ready = goal ? raceReadiness({
    meters: goal.meters, today, raceDate: goal.date,
    longestKm8w: longest8w,
    weeklyKm6w: weekly6.reduce((s, v) => s + v, 0) / Math.max(1, weekly6.length),
    steadyWeeks8w: weekStarts.slice(-9, -1).filter((w) => inWeek(w).length >= 3).length,
  }) : null;

  // ── 훈련량 변화(F6) ──
  const loadFrom = isoOfDay(dayNumber(today) - 69);
  const loads = dailyLoads(runs, loadFrom, today, hrRest, hrMax, src.profile.sex);
  const ewma = ewmaRatio(loads.map((l) => l.load));
  const change = loadChangeLine(loads.map((l) => l.load));

  // ── 준비도(F7) ──
  const todayReady = readiness(src.days.filter((d) => daysBetween(d.date, today) >= 0), { loadRatio: ewma?.ratio ?? null });

  // ── 자세·케이던스(F8·F9) ──
  const recent = runs.filter((r) => within(r.date, today, 28));
  const form = formOfRuns(recent);
  const cadPoints = runs.filter((r) => r.cadence != null).map((r) => ({ v: (r.km * 1000) / (r.sec / 60), cadence: r.cadence! }));
  const cadModel = cadenceBySpeed(cadPoints);

  // ── 신발(F10) ──
  const shoes = src.shoes.map((shoe) => ({ ...shoe, ...shoeWear(runs.filter((r) => r.shoe === shoe.id), shoe.startKm, shoe.retireKm) }));

  // ── 더위(F11): 더운 날 실제 페이스가 같은 심박 예상보다 얼마나 느렸나 ──
  const coolEf = (() => {
    const cool = steady.filter((p) => { const r = runs.find((x) => x.date === p.date); return r?.tempC != null && r.dewC != null && heatSum(r.tempC, r.dewC) <= 100; });
    return cool.length >= 3 ? median(cool.map((p) => p.v / p.hr)) : null;
  })();
  const heatPoints = coolEf ? runs.filter((r) => r.hrAvg != null && r.tempC != null && r.dewC != null).map((r) => {
    const expected = coolEf * r.hrAvg!; // 서늘한 날이면 이 심박에서 낼 속도
    const actual = (r.km * 1000) / (r.sec / 60);
    return { sum: heatSum(r.tempC!, r.dewC!), slowPct: ((expected - actual) / expected) * 100, week: daysBetween(runs[0].date, r.date) / 7 };
  }) : [];
  const heat = personalHeat(heatPoints);
  // 효율 추세는 더운 날을 내 몸 기준으로 되돌려 본다(9월 더위 때문에 좋아진 것처럼 보이지 않게).
  const heatFix = (r: RunMetrics) => (r.tempC != null && r.dewC != null && heat.k != null ? 1 + (heat.k * Math.max(0, heatSum(r.tempC, r.dewC) - 100)) / 100 : 1);
  const effWeekly = weeklyEfficiency(runs, today, hrRest, hrMax, weeks, heatFix);
  const effTrend = efficiencyTrend(effWeekly);
  const easyHr = median(runs.filter((r) => (r.kind === "easy" || r.kind === "long") && r.hrAvg != null && within(r.date, today, 42)).map((r) => r.hrAvg!));

  // ── 역치(F13)·개인 기록(F16)·월 리포트·수면 ──
  const nowVdot = predictions.find((p) => p.key === "10k")?.prediction?.nowVdot ?? null;
  const raceHr = runs.filter((r) => (r.kind === "race" || r.kind === "test") && r.hrAvg != null && r.sec >= 45 * 60 && r.sec <= 75 * 60 && within(r.date, today, 182)).map((r) => r.hrAvg!);
  const threshold = nowVdot ? thresholdEstimate({ vdot: nowVdot, hrMax, steady: steady.filter((p) => within(p.date, today, 42)), raceHr: raceHr.length ? raceHr[raceHr.length - 1] : null }) : null;
  const prs = findPrSegments(runs);
  const month = prevMonth(today.slice(0, 7));
  const report = monthlyReport(runs, src.days, month);
  const sleep = sleepEffect(runs, src.days, hrRest, hrMax);

  return {
    today, hrMax, hrMaxFrom: max.from, hrRest, zones,
    best, offset, deviceVdot, hrModel, predictions, goal, goalPred, goalCheck, ready,
    weekStarts, weeklyKm, vo2Weekly, effWeekly, effTrend,
    paceAtRef: effTrend && Number.isFinite(easyHr) ? { hr: Math.round(easyHr), first: paceAtHr(effTrend.first, Math.round(easyHr)), last: paceAtHr(effTrend.last, Math.round(easyHr)) } : null,
    loads, ewma, loadBand: ewma ? loadBand(ewma.ratio) : null, change,
    readiness: todayReady,
    form, cadModel, shoes, heat, heatTable: heatSlowdownPct, threshold, prs, report, sleep,
  };
}

export type Insights = ReturnType<typeof buildInsights>;
export type DistancePrediction = { key: string; label: string; meters: number; prediction: Prediction | null };

/** 기록 하나의 자세 점수(기록 상세용) */
export const runForm = (run: RunMetrics) => formOfRun(run);
