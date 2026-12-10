// 대회 준비 묶음(⑥-4): 보급 계획 · 카보로딩 · D-day · 테이퍼 · 제한시간 체크.
import { addDaysIso } from "@/lib/dates";
import { taperRatios } from "@/lib/plan-engine/distances";
import { LIMIT, fail, num, ok, type Result } from "./result";

/** 보급 계획: 시간당 탄수 30~60g(2시간 반 넘으면 60~90g). 첫 젤은 45분 뒤, 마지막 20분은 먹지 않는다. */
export function fuelPlan(km: number, sec: number, gelCarbG = 25): Result<{ perHour: [number, number]; totalG: [number, number]; gels: number; at: { km: number; sec: number }[] }> {
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(sec, ...LIMIT.sec) || !num(sec / km, ...LIMIT.pace)) return fail("예상 기록을 다시 확인해 주세요");
  if (!num(gelCarbG, 10, 60)) return fail("젤 하나의 탄수는 10~60g");
  const hours = sec / 3600;
  if (hours < 1.25) return ok({ perHour: [0, 30] as [number, number], totalG: [0, Math.round(30 * hours)] as [number, number], gels: 0, at: [] });
  const perHour: [number, number] = hours > 2.5 ? [60, 90] : [30, 60];
  const first = 45 * 60;
  const last = sec - 20 * 60;
  const target = perHour[0] * ((last - first) / 3600 + 0.5);
  const gels = Math.max(1, Math.round(target / gelCarbG));
  const gap = gels > 1 ? (last - first) / (gels - 1) : 0;
  const at = Array.from({ length: gels }, (_, i) => {
    const t = first + gap * i;
    return { km: Math.round((t / sec) * km * 2) / 2, sec: t };
  });
  return ok({ perHour, totalG: [Math.round(perHour[0] * hours), Math.round(perHour[1] * hours)] as [number, number], gels, at });
}

/** 카보로딩: 대회 3일 전부터 하루 몸무게 × 8~10g. */
export function carbLoad(weightKg: number): Result<{ perDayG: [number, number]; days: number; riceBowls: [number, number] }> {
  if (!num(weightKg, 30, 200)) return fail("몸무게는 30~200kg");
  const perDayG: [number, number] = [Math.round(weightKg * 8), Math.round(weightKg * 10)];
  // 밥 한 공기(210g) = 탄수 약 65g — 감을 잡는 용도.
  return ok({ perDayG, days: 3, riceBowls: [Math.round(perDayG[0] / 65), Math.round(perDayG[1] / 65)] as [number, number] });
}

const dayNo = (iso: string) => Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400000);
const isIso = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(dayNo(value));

/** D-day · 테이퍼: 대회 날 → 남은 날과 마지막 줄이기 주(하프 이하 2주 75 · 50%, 그보다 길면 3주 80 · 60 · 40%). */
export function taperPlan(raceDate: string, today: string, km: number, peakWeekKm: number): Result<{ dday: number; weeks: { from: string; to: string; ratio: number; km: number }[] }> {
  if (!isIso(raceDate) || !isIso(today)) return fail("대회 날을 골라 주세요");
  const dday = dayNo(raceDate) - dayNo(today);
  if (dday < 0) return fail("대회 날이 지났어요");
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(peakWeekKm, 5, 400)) return fail("가장 많이 달린 주는 5~400km");
  const ratios = taperRatios(km);
  const weeks = ratios.map((ratio, i) => {
    const to = addDaysIso(raceDate, -7 * (ratios.length - 1 - i));
    return { from: addDaysIso(to, -6), to, ratio, km: Math.round(peakWeekKm * ratio) };
  });
  return ok({ dday, weeks });
}

/** 제한시간 체크: 내 페이스로 관문 · 제한시간을 지나는지. margin = 남는 시간(초, 음수면 못 지남). */
export function cutoffCheck(km: number, pace: number, limitSec: number, gates: readonly { km: number; sec: number }[] = []): Result<{ finishSec: number; pass: boolean; margin: number; needPace: number; gates: { km: number; at: number; margin: number; pass: boolean }[] }> {
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  if (!num(limitSec, 60, LIMIT.sec[1])) return fail("제한시간을 넣어 주세요");
  if (gates.some((gate) => !num(gate.km, 0.1, km) || !num(gate.sec, 60, limitSec))) return fail("관문 거리 · 시간을 다시 확인해 주세요");
  const rows = gates.map((gate) => ({ km: gate.km, at: gate.km * pace, margin: gate.sec - gate.km * pace, pass: gate.km * pace <= gate.sec }));
  const finishSec = km * pace;
  const needPace = Math.min(limitSec / km, ...gates.map((gate) => gate.sec / gate.km));
  return ok({ finishSec, pass: finishSec <= limitSec && rows.every((row) => row.pass), margin: limitSec - finishSec, needPace, gates: rows });
}
