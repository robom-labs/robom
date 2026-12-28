// 대회 쪽 검색 제목 공식(SEO_PLAN 4-1): 찾는 말(해 + 대회 이름 + 접수·코스)을 앞에, 날짜·시·군, "로봄"은 끝(틀이 붙임).
// 날짜가 없는 대회는 "날짜 발표 전", 끝난 대회는 "지난 대회"를 정직하게 적는다. 날짜로 정해지는 것은 굽는 날(RACES_TODAY) 기준.
import type { Race } from "@/data/races";
import { daysUntil, formatDay } from "./dates";
import { briefName, fitTitle, TITLE_MAX } from "./seo-text";

/** 제목용 짧은 이름: 앞뒤의 해(2026)·회차(제36회)는 뺀다(본문·구조화 데이터에는 원래 이름). */
export function shortRaceName(name: string) {
  return name
    .replace(/제\s*\d+\s*회\s*/g, "")
    .replace(/(^|\s)(?:19|20)\d{2}(?:년)?(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim() || name;
}

/** 날짜 발표 전 대회가 가리킬 해: 11·12월에는 다음 해(사람들이 "2027 ○○마라톤"으로 찾음), 자료의 해가 더 늦으면 그 해. */
export function upcomingYear(race: Pick<Race, "year">, today: string) {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return Math.max(race.year, month >= 11 ? year + 1 : year);
}

/** 대회 상세 제목(" | 로봄" 은 틀이 붙인다). 끝난 대회는 사람들이 다음 해로 찾으므로 다음 해 + "날짜 발표 전". 자리가 모자라면 뒤(시, 군, 날짜)부터 뺀다. */
export function raceTitle(race: Pick<Race, "name" | "date" | "year" | "sido" | "city">, today: string) {
  const name = briefName(shortRaceName(race.name), TITLE_MAX - 12); // 앞의 해 5자와 뒤의 "접수와 코스" 7자
  // 날짜가 없다는 말은 길어도 빼지 않는다.
  const waiting = (when: number) => (name.length <= TITLE_MAX - 17 ? `${when} ${name} 일정, 날짜 발표 전` : `${when} ${name}, 날짜 발표 전`);
  if (!race.date) return waiting(upcomingYear(race, today));
  const year = Number(race.date.slice(0, 4));
  if (daysUntil(race.date, today) < 0) {
    const next = upcomingYear(race, today);
    return next > year ? waiting(next) : fitTitle([`${year} ${name} 코스`, "지난 대회"]);
  }
  return fitTitle([`${year} ${name} 접수와 코스`, formatDay(race.date), race.city ?? race.sido]);
}

/** 대회 목록·모음 쪽 제목의 해: 11·12월에는 다음 해. */
export function scheduleYear(today: string) {
  return Number(today.slice(5, 7)) >= 11 ? Number(today.slice(0, 4)) + 1 : Number(today.slice(0, 4));
}
