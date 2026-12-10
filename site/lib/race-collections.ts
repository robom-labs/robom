// 대회 모아 보기(달·지역·거리·이번 주말)와 대회 ↔ 러닝 코스 가까운 곳 잇기. SEO_PLAN 5-6·5-8.
// 어떤 모아 보기 쪽이 있는지는 대회 자료만으로 정한다(굽는 날이 바뀌어도 주소가 생기거나 사라지지 않게 — 사이트맵이 자료에서만 나온다).
// 쪽 안의 "다가오는 대회 / 끝난 대회" 나누기만 굽는 날(RACES_TODAY) 기준이다. scripts/site-routes.mjs 가 같은 규칙으로 주소를 만든다.
import { PLACES, type Place } from "@/data/places";
import { venueOf } from "@/data/race-detail-courses";
import { RACES, type DistanceGroup, type Race } from "@/data/races";
import { SIDO, distanceKm, locate, sidoByName, type Sido } from "@/data/regions";
import { dayNumber, daysUntil, monthLabel } from "./dates";

/** 달 모아 보기: 날짜가 나온 대회가 2개 이상인 달만(1개뿐인 달은 그 대회 쪽이면 충분하다). */
export const RACE_MONTHS: readonly { key: string; label: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const race of RACES) if (race.date) counts.set(race.date.slice(0, 7), (counts.get(race.date.slice(0, 7)) ?? 0) + 1);
  return [...counts].filter(([, count]) => count >= 2).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, count]) => ({ key, label: monthLabel(key), count }));
})();

/** 지역 모아 보기: 대회가 하나라도 있는 시·도(행정 순서). */
export const RACE_REGIONS: readonly { sido: Sido; count: number }[] = SIDO.map((sido) => ({ sido, count: RACES.filter((race) => race.sido === sido.name).length })).filter((item) => item.count > 0);

export type DistanceKey = "full" | "half" | "10k" | "5k" | "trail";
/** 거리 모아 보기 5가지. 트레일은 산길 대회 전체(종목 거리와 관계없이). */
export const RACE_DISTANCES: readonly { key: DistanceKey; label: string; title: string; about: string }[] = [
  { key: "full", label: "풀코스", title: "풀코스 마라톤 대회", about: "42.195km 풀코스 종목이 있는 대회" },
  { key: "half", label: "하프", title: "하프 마라톤 대회", about: "21.0975km 하프 종목이 있는 대회" },
  { key: "10k", label: "10K", title: "10km 달리기 대회", about: "10km 종목이 있는 대회" },
  { key: "5k", label: "5K", title: "5km 달리기 대회", about: "처음 나가기 좋은 5km 종목이 있는 대회" },
  { key: "trail", label: "트레일", title: "트레일 러닝 대회", about: "산길·숲길을 달리는 트레일 대회" },
];

export function hasDistance(race: Pick<Race, "kind" | "distances">, key: DistanceKey) {
  if (key === "trail") return race.kind === "trail" || race.distances.some((item) => item.group === "trail");
  return race.distances.some((item) => item.group === (key as DistanceGroup));
}

const byDate = (a: Race, b: Race) => (a.date! < b.date! ? -1 : a.date! > b.date! ? 1 : a.name < b.name ? -1 : 1);

/** 모아 보기 한 묶음을 굽는 날 기준으로 나눈다: 다가오는(가까운 날 순) · 끝난(최근 순) · 날짜 발표 전(지난 대회 날 순). */
export function splitRaces(list: readonly Race[], today: string) {
  const dated = list.filter((race) => race.date);
  return {
    upcoming: dated.filter((race) => daysUntil(race.date!, today) >= 0).sort(byDate),
    ended: dated.filter((race) => daysUntil(race.date!, today) < 0).sort((a, b) => byDate(b, a)),
    tba: list.filter((race) => !race.date).sort((a, b) => ((a.prevDate ?? "9") < (b.prevDate ?? "9") ? -1 : (a.prevDate ?? "9") > (b.prevDate ?? "9") ? 1 : a.name < b.name ? -1 : 1)),
  };
}

const isoOf = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/** 이번 주말(토·일). 오늘이 토·일이면 오늘이 든 주말, 아니면 다가오는 토·일. 그다음 주말도 함께 준다. */
export function weekendsFrom(today: string) {
  const day = dayNumber(today);
  const dow = new Date(day * 86_400_000).getUTCDay(); // 0 일 … 6 토
  const saturday = dow === 6 ? day : dow === 0 ? day - 1 : day + (6 - dow);
  return [0, 7].map((offset) => ({ sat: isoOf(saturday + offset), sun: isoOf(saturday + offset + 1) }));
}

export function racesOnWeekend(weekend: { sat: string; sun: string }, today: string) {
  return RACES.filter((race) => race.date && race.date >= weekend.sat && race.date <= weekend.sun && race.date >= today).sort(byDate);
}

/** 대회 위치: 출발 장소 좌표(사람이 확인한 것)가 있으면 그것, 없으면 시·군·구 가운데. 시·도밖에 모르면 null(거리를 지어내지 않는다). */
export function racePoint(race: Pick<Race, "id" | "sido" | "city">): { lat: number; lng: number; basis: "venue" | "city" } | null {
  const venue = venueOf(race.id);
  if (venue?.lat != null && venue.lng != null) return { lat: venue.lat, lng: venue.lng, basis: "venue" };
  const spot = locate(race.sido, race.city);
  return spot.exact ? { lat: spot.lat, lng: spot.lng, basis: "city" } : null;
}

export const placePath = (place: Pick<Place, "id" | "sido">) => `/places/${sidoByName(place.sido)!.slug}/${place.id}/`;

/** 대회 가까운 러닝 코스로 보여 줄 곧은 거리 한도(12/9 점검: 춘천 대회에 "원주천 약 63km"는 가깝지 않음). */
export const NEAR_PLACE_KM = 30;

/** 대회 가까운 러닝 코스 n곳(같은 시·도 안에서, 곧은 거리 maxKm 안). 위치를 모르면 그 시·도 코스를 코스 길이가 알려진 곳 먼저. */
export function placesNearRace(race: Pick<Race, "id" | "sido" | "city">, count = 3, maxKm = NEAR_PLACE_KM) {
  const point = racePoint(race);
  const pool = PLACES.filter((place) => place.sido === race.sido);
  if (!point) return { basis: "sido" as const, items: pool.slice().sort((a, b) => Number(Boolean(b.course)) - Number(Boolean(a.course))).slice(0, count).map((place) => ({ place, km: null })) };
  return {
    basis: point.basis,
    items: pool.map((place) => ({ place, km: distanceKm(point, place) })).filter((item) => item.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, count),
  };
}

/** 러닝 코스 가까운 다가오는 대회(위치를 아는 대회만, 50km 안, 가까운 날 순). */
export function racesNearPlace(place: Pick<Place, "lat" | "lng" | "sido">, today: string, count = 4, radiusKm = 50) {
  return RACES.filter((race) => race.date && daysUntil(race.date, today) >= 0)
    .map((race) => {
      const point = racePoint(race);
      return { race, km: point ? distanceKm(point, place) : null, basis: point?.basis ?? null };
    })
    .filter((item): item is { race: Race; km: number; basis: "venue" | "city" } => item.km !== null && item.km <= radiusKm)
    .sort((a, b) => byDate(a.race, b.race))
    .slice(0, count);
}

export const kmLabel = (km: number) => (km < 1 ? "1km 안" : km < 10 ? `약 ${km.toFixed(1)}km` : `약 ${Math.round(km)}km`);
