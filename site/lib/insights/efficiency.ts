// 달리기 효율(R7 F3). 효율 EF = 속도(m/분) ÷ 평균 심박(Friel). 12주 추세 = 같은 심박에서 빨라지는지.
// 심박으로 본 VO2max: 최근 6주 안정 창으로 v = a + b·HR 을 맞춘 뒤 기준 심박(안정 + 75% 예비량)의 속도 v_ref 를 구해
// VO2max_HR = 3.5 + (VO2(v_ref) − 3.5) ÷ 0.75 (Swain: %HRR ≈ %VO2R). 창이 8개 안 되면 쓰지 않는다.
import type { RunMetrics } from "./types";
import { vo2Cost } from "./predict";
import { daysBetween, dayNumber, isoOfDay, linearFit, mean, mondayOf } from "./stats";

/** 효율(m/분 per bpm) */
export const efficiencyOf = (km: number, sec: number, hr: number) => (km * 1000) / (sec / 60) / hr;

/** 효율로 본 '심박 hr 에서의 페이스'(초/km) */
export const paceAtHr = (efficiency: number, hr: number) => 60_000 / (efficiency * hr);

/** 안정 창: 심박이 예비량 60~90% 안인 달리기. 미리 보기는 기록 하나를 창 하나로 본다(앱은 1분 창, R7 F3). */
export type SteadyPoint = { date: string; hr: number; v: number };
export function steadyPoints(runs: readonly RunMetrics[], hrRest: number, hrMax: number): SteadyPoint[] {
  const lo = hrRest + 0.6 * (hrMax - hrRest);
  const hi = hrRest + 0.9 * (hrMax - hrRest);
  return runs.filter((r) => r.hrAvg != null && r.hrAvg >= lo && r.hrAvg <= hi && r.kind !== "interval").map((r) => ({ date: r.date, hr: r.hrAvg!, v: (r.km * 1000) / (r.sec / 60) }));
}

/** 심박으로 본 VO2max(=VDOT 로 씀). 최근 6주 창, 8개 미만이면 null. */
export function hrVo2max(points: readonly SteadyPoint[], today: string, hrRest: number, hrMax: number) {
  const recent = points.filter((p) => daysBetween(p.date, today) >= 0 && daysBetween(p.date, today) < 42);
  if (recent.length < 8) return null;
  const fit = linearFit(recent.map((p) => p.hr), recent.map((p) => p.v));
  if (!fit || fit.b <= 0) return null;
  const hrRef = hrRest + 0.75 * (hrMax - hrRest);
  const vRef = fit.a + fit.b * hrRef;
  return { vdot: 3.5 + (vo2Cost(vRef) - 3.5) / 0.75, vRef, hrRef, fit };
}

export type EffPoint = { week: string; efficiency: number | null; runs: number };

/** 주마다(월요일 시작) 편한 달리기(이지·롱런, 심박 예비량 60~80%)의 효율 평균. 강도가 섞이면 효율이 흔들려 템포는 뺀다.
 *  weeks 개, 오래된 주 → 이번 주. adjust 로 더운 날을 서늘한 날 기준으로 되돌릴 수 있다. */
export function weeklyEfficiency(runs: readonly RunMetrics[], today: string, hrRest: number, hrMax: number, weeks = 12, adjust?: (run: RunMetrics) => number): EffPoint[] {
  const lo = hrRest + 0.6 * (hrMax - hrRest);
  const hi = hrRest + 0.8 * (hrMax - hrRest);
  const last = mondayOf(today);
  return Array.from({ length: weeks }, (_, i) => {
    const week = isoOfDay(dayNumber(last) - (weeks - 1 - i) * 7);
    const inWeek = runs.filter((r) => (r.kind === "easy" || r.kind === "long") && r.hrAvg != null && r.hrAvg >= lo && r.hrAvg <= hi && daysBetween(week, r.date) >= 0 && daysBetween(week, r.date) < 7);
    const values = inWeek.map((r) => efficiencyOf(r.km, r.sec, r.hrAvg!) * (adjust ? adjust(r) : 1));
    return { week, efficiency: values.length ? mean(values) : null, runs: values.length };
  });
}

/** 효율 추세: 직선으로 맞춘 처음·끝 값과 바뀐 비율(%). 점이 3개 미만이면 null. */
export function efficiencyTrend(points: readonly EffPoint[]) {
  const xs: number[] = [];
  const ys: number[] = [];
  points.forEach((p, i) => { if (p.efficiency != null) { xs.push(i); ys.push(p.efficiency); } });
  if (xs.length < 3) return null;
  const fit = linearFit(xs, ys);
  if (!fit) return null;
  const first = fit.a;
  const last = fit.a + fit.b * (points.length - 1);
  return { first, last, changePct: ((last - first) / first) * 100, perWeekPct: (fit.b / first) * 100 };
}

/** 후반 늘어짐(디커플링, %) = (EF 전반 − EF 후반) ÷ EF 전반 × 100. 5% 미만이면 잘 버팀(Friel). */
export const decoupling = (efFirstHalf: number, efSecondHalf: number) => ((efFirstHalf - efSecondHalf) / efFirstHalf) * 100;
