// 찾기(⌘K)용 목록: 대회·장소·훈련. 찾기를 처음 열 때만 불러온다(첫 화면을 가볍게).
import placesRaw from "./places.json";
import racesRaw from "./races-search.json";
import { SIDO } from "./regions";
import { PURPOSES, WORKOUT_LIBRARY } from "./train-library";

export type SearchKind = "race" | "place" | "workout";
export type SearchItem = { kind: SearchKind; title: string; sub: string; href: string; text: string };

const slugOf = new Map(SIDO.map((sido) => [sido.name as string, sido.slug]));
const norm = (value: string) => value.toLowerCase().replace(/\s+/g, "");

const races: SearchItem[] = (racesRaw as [string, string, string, string | null, string | null][]).map(([id, name, sido, city, date]) => ({
  kind: "race", title: name, sub: `${sido}${city ? ` ${city}` : ""} · ${date ? `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일` : "날짜 미정"}`,
  href: `/races/${id}/`, text: norm(`${name}${sido}${city ?? ""}`),
}));

const places: SearchItem[] = (placesRaw as { places: { id: string; name: string; kind: string; sido: string; city: string }[] }).places.map((place) => ({
  kind: "place", title: place.name, sub: `${place.sido} ${place.city} · ${place.kind}`,
  href: `/places/${slugOf.get(place.sido)}/#${place.id}`, text: norm(`${place.name}${place.sido}${place.city}${place.kind}`),
}));

// 훈련은 /train/ 이 쓰는 훈련법 라이브러리(data/train-library.ts) 그대로.
const workouts: SearchItem[] = WORKOUT_LIBRARY.map((workout) => ({
  kind: "workout", title: workout.name, sub: `${PURPOSES[workout.purpose]} · ${workout.desc}`, href: `/train/run/#${workout.id}`, text: norm(`${workout.name}${PURPOSES[workout.purpose]}`),
}));

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = { race: "대회", place: "장소", workout: "훈련" };

/** 낱말이 모두 들어 있는 항목을 종류별로 최대 6개씩 돌려준다. 빈 검색어면 추천(가까운 대회·대표 장소·기본 훈련). */
export function search(query: string, limit = 6): SearchItem[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(norm);
  if (!words.length) return [...races.slice(0, 4), ...places.filter((_, index) => index % 23 === 0).slice(0, 4), ...workouts.slice(0, 3)];
  const hit = (list: SearchItem[]) => {
    const matched = list.filter((item) => words.every((word) => item.text.includes(word)));
    const starts = matched.filter((item) => norm(item.title).startsWith(words[0]));
    return [...starts, ...matched.filter((item) => !starts.includes(item))].slice(0, limit);
  };
  return [...hit(races), ...hit(places), ...hit(workouts)];
}
