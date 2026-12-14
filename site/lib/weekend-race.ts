// 오늘 화면 "이번 주말 대회" 한 줄(MASTER 3-4 순서 끝 "가까운 코스 · 주말 대회"). 대회 자료(data/races)와 동네 좌표(data/regions)만 쓴다.
// 주말 고르기는 lib/race-collections weekendsFrom 과 같은 규칙(오늘이 토·일이면 오늘이 든 주말, 아니면 다가오는 토·일)이지만,
// 그 파일은 대회 코스 선 자료(수백 KB)를 같이 불러 오늘 화면이 무거워지므로 가벼운 계산만 여기 둔다.
import { RACES, type Race } from "@/data/races";
import { distanceKm, locate } from "@/data/regions";
import { dayNumber, daysUntil } from "./dates";

const isoOf = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/** 이번 주말 · 다음 주말(토 · 일). */
export function weekendPair(today: string) {
  const day = dayNumber(today);
  const dow = new Date(day * 86_400_000).getUTCDay();
  const saturday = dow === 6 ? day : dow === 0 ? day - 1 : day + (6 - dow);
  return [0, 7].map((offset) => ({ sat: isoOf(saturday + offset), sun: isoOf(saturday + offset + 1) }));
}

/**
 * 이번 주말 대회 중 내 동네에서 가장 가까운 하나(대회 자리는 시·군·구 가운데, 시·도만 알면 같은 시·도를 먼저).
 * 이번 주말에 없으면 다음 주말(next = true). 둘 다 없으면 null(지어내지 않음).
 */
export function weekendRaceNear(today: string, here: { lat: number; lng: number; sido: string }, list: readonly Race[] = RACES) {
  const far = (race: Race) => { const spot = locate(race.sido, race.city); return spot.exact ? distanceKm(here, spot) : race.sido === here.sido ? 500 : 5000; };
  for (const [index, weekend] of weekendPair(today).entries()) {
    const on = list.filter((race) => race.date && race.date >= weekend.sat && race.date <= weekend.sun && race.date >= today);
    if (!on.length) continue;
    const race = [...on].sort((a, b) => far(a) - far(b) || (a.date! < b.date! ? -1 : a.date! > b.date! ? 1 : a.name < b.name ? -1 : 1))[0];
    return { race, next: index > 0, days: daysUntil(race.date!, today) };
  }
  return null;
}
