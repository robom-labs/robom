// 수면 × 기록(R7 F15): 달리기마다 전날 밤 수면 z(지난 28일 기준)로 "잘 잔 날"(z ≥ 0)·"못 잔 날"(z < −1)을 나눠
// 같은 심박 효율(속도 ÷ 심박)의 차를 본다. 각 5번 이상일 때만, 그 전엔 "모으는 중".
import type { DailyHealth, RunMetrics } from "./types";
import { daysBetween, mean, sd } from "./stats";
import { efficiencyOf, paceAtHr } from "./efficiency";

export function sleepEffect(runs: readonly RunMetrics[], days: readonly DailyHealth[], hrRest: number, hrMax: number) {
  const refHr = Math.round(hrRest + 0.65 * (hrMax - hrRest));
  const good: number[] = [];
  const poor: number[] = [];
  for (const run of runs) {
    if (run.hrAvg == null) continue;
    const night = days.find((d) => d.date === run.date);
    const past = days.filter((d) => daysBetween(d.date, run.date) > 0 && daysBetween(d.date, run.date) <= 28 && d.sleepMin != null).map((d) => d.sleepMin!);
    if (!night?.sleepMin || past.length < 14) continue;
    const z = (night.sleepMin - mean(past)) / Math.max(sd(past), 30);
    const ef = efficiencyOf(run.km, run.sec, run.hrAvg);
    if (z >= 0) good.push(ef);
    else if (z < -1) poor.push(ef);
  }
  if (good.length < 5 || poor.length < 5) return { ready: false as const, good: good.length, poor: poor.length };
  const diff = paceAtHr(mean(poor), refHr) - paceAtHr(mean(good), refHr);
  return { ready: true as const, good: good.length, poor: poor.length, refHr, secPerKm: diff };
}
