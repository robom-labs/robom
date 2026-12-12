// 대회 화면 달력 아래 묶음 8(⑲ REVISION §62-4). 한 대회는 한 묶음에만 — 위에서부터 먼저 맞는 곳.
// 상태(접수 중 · 마감 임박 7일 · 접수 전 …)는 race-status.ts 의 배지 그대로 쓰고 새 규칙을 만들지 않는다.
// 날짜가 안 나온 대회는 접수 상태와 상관없이 ⑦ 날짜 미정(배지가 "공식 사이트 확인"이라 ⑤로 섞이지 않게).
// 순수 함수(브라우저 · 서버 · node --test 같이) — tests/race-groups.test.mjs 가 합 = 전체 · 겹침 0 을 잰다.
import type { RaceRow } from "@/data/races";
import { monthKey } from "@/lib/dates";
import type { Badge } from "./race-status";

export type GroupKey = "today" | "closing" | "open" | "soon" | "check" | "closed" | "tba" | "ended";
/** 처음 보이는 줄 수: all = 전부 · 숫자 = 그만큼 + [더 보기 N] · 0 = 접힘. */
export type GroupDef = { key: GroupKey; label: string; first: number | "all" };

export const RACE_GROUPS: readonly GroupDef[] = [
  { key: "today", label: "오늘 대회", first: "all" },
  { key: "closing", label: "마감 임박", first: 5 },
  { key: "open", label: "접수 중", first: 5 },
  { key: "soon", label: "접수 예정", first: 5 },
  { key: "check", label: "접수 확인 필요", first: 3 },
  { key: "closed", label: "접수 마감", first: 0 },
  { key: "tba", label: "날짜 미정", first: 0 },
  { key: "ended", label: "끝난 대회", first: 0 },
];

/** PC(1280 이상) 오른쪽 칸에 가는 묶음(①②). 나머지는 달력 아래. */
export const SIDE_GROUPS: readonly GroupKey[] = ["today", "closing"];

export type GroupRace = Pick<RaceRow, "id" | "name" | "date" | "regOpen" | "regClose"> & { badge: Badge; km?: number | null };

/** 대회 하나가 들어갈 묶음. */
export function groupOf(race: GroupRace, today: string): GroupKey {
  if (race.date && race.date === today) return "today";
  if (!race.date) return "tba";
  switch (race.badge.key) {
    case "closing": return "closing";
    case "open": return "open";
    case "soon": return "soon";
    case "closed": return "closed";
    case "ended": return "ended";
    default: return "check";
  }
}

const day = (iso: string | null | undefined) => iso?.slice(0, 10) ?? "9999-99-99";
const byName = (a: GroupRace, b: GroupRace) => a.name.localeCompare(b.name, "ko");
const byKm = (a: GroupRace, b: GroupRace) => (a.km ?? Infinity) - (b.km ?? Infinity);
const byDate = (a: GroupRace, b: GroupRace) => day(a.date).localeCompare(day(b.date)) || byKm(a, b) || byName(a, b);

/** 묶음 안 차례(§62-4 표): 오늘 = 가까운 순 · 마감 임박 = 마감 빠른 순 · 접수 예정 = 접수 시작 빠른 순 · 날짜 미정 = 가나다 · 끝남 = 최근 순 · 나머지 = 대회 날 빠른 순. */
const ORDER: Record<GroupKey, (a: GroupRace, b: GroupRace) => number> = {
  today: (a, b) => byKm(a, b) || byName(a, b),
  closing: (a, b) => day(a.regClose).localeCompare(day(b.regClose)) || byDate(a, b),
  open: byDate,
  soon: (a, b) => day(a.regOpen).localeCompare(day(b.regOpen)) || byDate(a, b),
  check: byDate,
  closed: byDate,
  tba: byName,
  ended: (a, b) => day(b.date).localeCompare(day(a.date)) || byName(a, b),
};

/** 달 기준 범위(§62-4 "달을 넘기면 묶음도 그 달 기준"): 이번 달이면 전부(오늘 · 다가오는 · 날짜 미정 · 끝남), 다른 달이면 그 달에 열리는 대회만. */
export function monthScope<T extends Pick<RaceRow, "date">>(races: readonly T[], month: string, thisMonth: string): T[] {
  return month === thisMonth ? [...races] : races.filter((race) => race.date && monthKey(race.date) === month);
}

/** 묶음 8로 나눠 묶음마다 차례대로. 모든 대회가 정확히 한 묶음에(빈 묶음도 키는 있음). */
export function groupRaces<T extends GroupRace>(races: readonly T[], today: string): Record<GroupKey, T[]> {
  const out = Object.fromEntries(RACE_GROUPS.map((group) => [group.key, [] as T[]])) as Record<GroupKey, T[]>;
  for (const race of races) out[groupOf(race, today)].push(race);
  for (const group of RACE_GROUPS) out[group.key].sort(ORDER[group.key]);
  return out;
}
