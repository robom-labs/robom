// 연속 주: 한 번이라도 달린 주가 몇 주 이어졌는지. 한 주는 일요일 ~ 토요일(사이트 달력 · 플랜과 같아요).
import { addDaysIso, dayNumber, weekSunday } from "../dates";
import type { RunLite } from "./types";

export type WeekCell = {
  /** 그 주 일요일 yyyy-mm-dd */
  start: string;
  km: number;
  runs: number;
  /** 달린 날 수 */
  days: number;
  done: boolean;
  /** 오늘이 든 주 */
  current: boolean;
};

export type Streak = {
  /** 지금 이어지는 주 수. 이번 주를 아직 안 달렸으면 지난주까지를 세요(이번 주가 끝나기 전에는 끊기지 않아요) */
  weeks: number;
  /** 지금까지 가장 길었던 주 수 */
  best: number;
  /** 이번 주에 달렸는지 */
  thisWeek: boolean;
  /** 이어진 첫 주의 일요일(없으면 null) */
  since: string | null;
};

const valid = (run: RunLite) => run.km > 0 && /^\d{4}-\d{2}-\d{2}$/.test(run.date);

/** 달린 주(일요일 날짜)의 모음. 오늘보다 뒤 날짜의 기록은 세지 않아요. */
function doneWeeks(runs: readonly RunLite[], today: string) {
  const set = new Set<string>();
  for (const run of runs) if (valid(run) && run.date <= today) set.add(weekSunday(run.date));
  return set;
}

export function streak(runs: readonly RunLite[], today: string): Streak {
  const weeks = doneWeeks(runs, today);
  const thisSunday = weekSunday(today);
  const thisWeek = weeks.has(thisSunday);
  let cursor = thisWeek ? thisSunday : addDaysIso(thisSunday, -7);
  let count = 0;
  let since: string | null = null;
  while (weeks.has(cursor)) {
    count += 1;
    since = cursor;
    cursor = addDaysIso(cursor, -7);
  }
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const day of [...weeks].map(dayNumber).sort((a, b) => a - b)) {
    run = prev !== null && day - prev === 7 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return { weeks: count, best, thisWeek, since };
}

/** 최근 n 주(옛 주 → 이번 주)의 칸. 연속 주 점 줄 · 주간 막대에 써요. */
export function recentWeeks(runs: readonly RunLite[], today: string, n = 12): WeekCell[] {
  const thisSunday = weekSunday(today);
  const first = addDaysIso(thisSunday, -(n - 1) * 7);
  const cells: WeekCell[] = Array.from({ length: n }, (_, index) => ({ start: addDaysIso(first, index * 7), km: 0, runs: 0, days: 0, done: false, current: index === n - 1 }));
  const days = cells.map(() => new Set<string>());
  for (const run of runs) {
    if (!valid(run) || run.date > today) continue;
    const index = (dayNumber(weekSunday(run.date)) - dayNumber(first)) / 7;
    if (index < 0 || index >= n) continue;
    cells[index].km += run.km;
    cells[index].runs += 1;
    days[index].add(run.date);
  }
  cells.forEach((cell, index) => {
    cell.km = Math.round(cell.km * 10) / 10;
    cell.days = days[index].size;
    cell.done = cell.runs > 0;
  });
  return cells;
}

/** 움직인 기록 하나(달리기 · 걷기 · 근력, 거리가 없어도 시간이 있으면). */
export type ActiveDay = { date: string; km: number; sec: number };

/**
 * ⑱-2 이어 가기: 한 주에 한 번이면 이어져요. 달리기뿐 아니라 걷기 · 근력(0km라도 시간이 있으면) · [오늘은 쉬기]를 누른 날도 한 것으로 쳐요.
 * 옛 streak(달린 주만)은 그대로 두고 새 함수로 더해요.
 */
export function activeStreak(records: readonly ActiveDay[], restDays: readonly string[], today: string): Streak {
  const days: RunLite[] = [];
  records.forEach((item, index) => {
    if (item.km > 0 || item.sec > 0) days.push({ id: `a${index}`, date: item.date, km: 1, sec: item.sec });
  });
  restDays.forEach((date, index) => days.push({ id: `r${index}`, date, km: 1, sec: 0 }));
  return streak(days, today);
}
