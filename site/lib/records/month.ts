// 달 보기(색칠 달력) + 이번 달 합계. 달력은 일요일부터(사이트 공통).
import { addDaysIso, dayNumber, isoOfDay, sundayIndex } from "../dates";
import type { RunLite } from "./types";

export type DayCell = {
  /** yyyy-mm-dd */
  date: string;
  /** 날짜 숫자 */
  day: number;
  /** 이 달의 날인지(앞뒤 달의 채움 칸은 false) */
  inMonth: boolean;
  km: number;
  runs: number;
  /** 색 단계 0(안 달림) ~ 4 */
  level: 0 | 1 | 2 | 3 | 4;
  today: boolean;
  future: boolean;
  /** 그날 기록 id 들(눌러서 열기) */
  ids: string[];
};

export type MonthTotals = { km: number; runs: number; days: number; sec: number; /** 평균 페이스(초/km, 없으면 null) */ paceSec: number | null; longestKm: number };
export type MonthView = {
  /** yyyy-mm */
  key: string;
  /** 주 줄(일 ~ 토) */
  weeks: DayCell[][];
  totals: MonthTotals;
  /** 지난달 같은 날까지와 견준 km 차이(이번 달을 보고 있을 때만, 아니면 지난달 전체와) */
  diffKm: number;
  prevKey: string;
  nextKey: string;
};

/** 하루 km → 색 단계: 5km 아래 1 · 10km 아래 2 · 18km 아래 3 · 그 위 4. */
export const dayLevel = (km: number): DayCell["level"] => (km <= 0 ? 0 : km < 5 ? 1 : km < 10 ? 2 : km < 18 ? 3 : 4);

const valid = (run: RunLite) => run.km > 0 && /^\d{4}-\d{2}-\d{2}$/.test(run.date);
const pad = (n: number) => String(n).padStart(2, "0");
export const shiftMonth = (key: string, by: number) => {
  const index = Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
};
const lastDay = (key: string) => Number(isoOfDay(dayNumber(`${shiftMonth(key, 1)}-01`) - 1).slice(8, 10));

export function monthTotals(runs: readonly RunLite[], key: string, untilDay = 31): MonthTotals {
  const mine = runs.filter((run) => valid(run) && run.date.slice(0, 7) === key && Number(run.date.slice(8, 10)) <= untilDay);
  const km = mine.reduce((sum, run) => sum + run.km, 0);
  const timed = mine.filter((run) => run.sec > 0);
  const sec = timed.reduce((sum, run) => sum + run.sec, 0);
  const timedKm = timed.reduce((sum, run) => sum + run.km, 0);
  return {
    km: Math.round(km * 10) / 10,
    runs: mine.length,
    days: new Set(mine.map((run) => run.date)).size,
    sec,
    paceSec: timedKm > 0 ? Math.round(sec / timedKm) : null,
    longestKm: mine.reduce((max, run) => Math.max(max, run.km), 0),
  };
}

/** key(yyyy-mm) 달의 달력. */
export function monthView(runs: readonly RunLite[], key: string, today: string): MonthView {
  const first = `${key}-01`;
  const count = lastDay(key);
  const start = addDaysIso(first, -sundayIndex(first));
  const rows = Math.ceil((sundayIndex(first) + count) / 7);
  const byDay = new Map<string, { km: number; ids: string[] }>();
  for (const run of runs) {
    if (!valid(run)) continue;
    const slot = byDay.get(run.date) ?? { km: 0, ids: [] };
    slot.km += run.km;
    slot.ids.push(run.id);
    byDay.set(run.date, slot);
  }
  const weeks: DayCell[][] = [];
  for (let row = 0; row < rows; row += 1) {
    const week: DayCell[] = [];
    for (let col = 0; col < 7; col += 1) {
      const date = addDaysIso(start, row * 7 + col);
      const slot = byDay.get(date);
      const km = slot ? Math.round(slot.km * 10) / 10 : 0;
      week.push({ date, day: Number(date.slice(8, 10)), inMonth: date.slice(0, 7) === key, km, runs: slot?.ids.length ?? 0, level: dayLevel(km), today: date === today, future: date > today, ids: slot?.ids ?? [] });
    }
    weeks.push(week);
  }
  const totals = monthTotals(runs, key);
  const prevKey = shiftMonth(key, -1);
  const sameDay = today.slice(0, 7) === key ? Number(today.slice(8, 10)) : 31;
  const diffKm = Math.round((totals.km - monthTotals(runs, prevKey, sameDay).km) * 10) / 10;
  return { key, weeks, totals, diffKm, prevKey, nextKey: shiftMonth(key, 1) };
}
