// 훈련량 변화(R7 F6, MASTER_PLAN §17-8 — "부상 위험"이라는 말과 위험 숫자는 쓰지 않는다).
// 하루 부하 = 심박이 있으면 TRIMP(배니스터), 없으면 sRPE(느낌 3·5·7 × 분 ÷ 3). 쉬는 날은 0.
// 지수 이동 평균(Williams 2017): 급성 A = 0.25·부하 + 0.75·A, 만성 C = 0.069·부하 + 0.931·C, 비율 A/C.
// 화면에는 비율 대신 사실 한 줄: "지난 4주보다 40% 많음 · 천천히 늘리기".
import type { RunKind, RunMetrics } from "./types";
import { dayNumber, isoOfDay, mean } from "./stats";

/** 배니스터 TRIMP: 분 × x × 0.64·e^(1.92x)(남) / 0.86·e^(1.67x)(여), x = 심박 예비 비율 */
export function trimp(minutes: number, hrAvg: number, hrRest: number, hrMax: number, sex: "f" | "m" | null = null) {
  const x = Math.max(0, Math.min(1, (hrAvg - hrRest) / (hrMax - hrRest)));
  const [k, e] = sex === "f" ? [0.86, 1.67] : [0.64, 1.92];
  return minutes * x * k * Math.exp(e * x);
}

/** 심박이 없을 때 느낌(쉬움 3 · 보통 5 · 힘듦 7) */
export const KIND_FEEL: Record<RunKind, 3 | 5 | 7> = { recovery: 3, easy: 3, long: 3, tempo: 5, interval: 7, test: 7, race: 7 };
export const srpe = (minutes: number, feel: number) => (minutes * feel) / 3;

export function runLoad(run: Pick<RunMetrics, "sec" | "hrAvg" | "kind">, hrRest: number, hrMax: number, sex: "f" | "m" | null = null) {
  const minutes = run.sec / 60;
  return run.hrAvg != null ? trimp(minutes, run.hrAvg, hrRest, hrMax, sex) : srpe(minutes, KIND_FEEL[run.kind]);
}

/** 날짜별 부하 칸(from ~ to, 하루 한 칸). */
export function dailyLoads(runs: readonly RunMetrics[], from: string, to: string, hrRest: number, hrMax: number, sex: "f" | "m" | null = null) {
  const start = dayNumber(from);
  const out = Array.from({ length: dayNumber(to) - start + 1 }, (_, i) => ({ date: isoOfDay(start + i), load: 0 }));
  for (const run of runs) {
    const i = dayNumber(run.date) - start;
    if (i >= 0 && i < out.length) out[i].load += runLoad(run, hrRest, hrMax, sex);
  }
  return out;
}

/** 지수 이동 평균 비율. 28일 자료 전이면 null("모으는 중"). */
export function ewmaRatio(loads: readonly number[]) {
  if (loads.length < 28) return null;
  let a = mean(loads.slice(0, 7));
  let c = mean(loads.slice(0, 28));
  for (const load of loads) { a = 0.25 * load + 0.75 * a; c = 0.069 * load + 0.931 * c; }
  return c > 0 ? { acute: a, chronic: c, ratio: a / c } : null;
}

/** 단순 비율(최근 7일 평균 ÷ 최근 28일 평균) — 견주기용. */
export function acuteChronic(loads: readonly number[]) {
  if (loads.length < 28) return null;
  const chronic = mean(loads.slice(-28));
  return chronic > 0 ? { acute: mean(loads.slice(-7)), chronic, ratio: mean(loads.slice(-7)) / chronic } : null;
}

export type LoadBand = "가볍게" | "알맞음" | "빨리 느는 중" | "급히 늘어남";
export function loadBand(ratio: number): LoadBand {
  if (ratio < 0.8) return "가볍게";
  if (ratio <= 1.3) return "알맞음";
  if (ratio <= 1.5) return "빨리 느는 중";
  return "급히 늘어남";
}

/** 사실 한 줄: 최근 7일 부하를 지난 4주 한 주 평균과 견준 %. */
export function loadChangeLine(loads: readonly number[]) {
  if (loads.length < 35) return null;
  const week = loads.slice(-7).reduce((s, v) => s + v, 0);
  const before = loads.slice(-35, -7);
  const usual = before.reduce((s, v) => s + v, 0) / 4;
  if (usual <= 0) return null;
  const pct = Math.round(((week - usual) / usual) * 100);
  const tail = pct > 30 ? " · 천천히 늘리기" : pct < -30 ? " · 쉬어 가는 주" : "";
  const head = Math.abs(pct) < 5 ? "지난 4주와 비슷" : `지난 4주보다 ${Math.abs(pct)}% ${pct > 0 ? "많음" : "적음"}`;
  return { pct, text: `${head}${tail}` };
}

/** 주간 거리가 2주 사이 30% 넘게 늘었는지(Nielsen 2014). weeklyKm: 오래된 주 → 이번 주 */
export function weeklyJump(weeklyKm: readonly number[]) {
  if (weeklyKm.length < 3) return null;
  const now = weeklyKm[weeklyKm.length - 1];
  const before = weeklyKm[weeklyKm.length - 3];
  return before > 0 ? ((now - before) / before) * 100 : null;
}
