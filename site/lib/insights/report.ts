// 월 리포트(MASTER_PLAN §17-7): 거리·시간·횟수·가장 긴 날(무료 요약) + VO2max 변화·효율 변화·가장 좋았던 날(프리미엄 자세히).
import type { DailyHealth, RunMetrics } from "./types";
import { efficiencyOf } from "./efficiency";
import { mean } from "./stats";

export function monthOf(iso: string) { return iso.slice(0, 7); }
export function prevMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export function monthlyReport(runs: readonly RunMetrics[], days: readonly DailyHealth[], month: string) {
  const inMonth = runs.filter((r) => monthOf(r.date) === month);
  const before = runs.filter((r) => monthOf(r.date) === prevMonth(month));
  const km = inMonth.reduce((sum, r) => sum + r.km, 0);
  const sec = inMonth.reduce((sum, r) => sum + r.sec, 0);
  const prevKm = before.reduce((sum, r) => sum + r.km, 0);
  const longest = inMonth.reduce<RunMetrics | null>((best, r) => (!best || r.km > best.km ? r : best), null);
  const vo2 = days.filter((d) => monthOf(d.date) === month && d.vo2max != null).map((d) => d.vo2max!);
  const rhr = days.filter((d) => monthOf(d.date) === month && d.restingHr != null);
  const firstHalf = rhr.slice(0, Math.ceil(rhr.length / 2)).map((d) => d.restingHr!);
  const secondHalf = rhr.slice(Math.ceil(rhr.length / 2)).map((d) => d.restingHr!);
  // 가장 좋았던 날: 편한 심박(150 이하) 기록 중 효율이 가장 높은 날. 없으면 가장 빠른 기록.
  const easy = inMonth.filter((r) => r.hrAvg != null && r.hrAvg <= 150);
  const best = easy.length
    ? easy.reduce((top, r) => (efficiencyOf(r.km, r.sec, r.hrAvg!) > efficiencyOf(top.km, top.sec, top.hrAvg!) ? r : top))
    : inMonth.reduce<RunMetrics | null>((top, r) => (!top || r.sec / r.km < top.sec / top.km ? r : top), null);
  return {
    month,
    km,
    sec,
    runs: inMonth.length,
    paceSec: km ? sec / km : null,
    longest: longest ? { date: longest.date, km: longest.km } : null,
    vsPrevPct: prevKm ? ((km - prevKm) / prevKm) * 100 : null,
    vo2max: vo2.length >= 2 ? { start: vo2[0], end: vo2[vo2.length - 1], change: vo2[vo2.length - 1] - vo2[0] } : null,
    restingHrChange: firstHalf.length && secondHalf.length ? mean(secondHalf) - mean(firstHalf) : null,
    best: best ? { date: best.date, id: best.id, kind: best.kind, km: best.km, paceSec: best.sec / best.km, hr: best.hrAvg } : null,
  };
}
