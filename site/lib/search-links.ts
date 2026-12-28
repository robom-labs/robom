// 찾는 말 쪽끼리 잇는 줄. 이름은 여기서만 정한다.
import { GOALS, KINDS, LENGTHS, PACES, SEASONS, TEMPS, WEEKS, goalSlug, paceSlug } from "./search-slugs.mjs";
import { DIST, paceWord, timeWord, type DistKey } from "./pace-math";

export const goalName = ([dist, sec, nick]: readonly [string, number, string]) => nick || `${DIST[dist as DistKey].name} ${timeWord(sec)}`;
export const WEAR_LINKS = TEMPS.map(([slug, name]) => ({ href: `/guide/what-to-wear/${slug}/`, label: String(name) }));
export const SEASON_LINKS = SEASONS.map(([slug, name]) => ({ href: `/guide/what-to-wear/${slug}/`, label: String(name) }));
export const PACE_LINKS = PACES.map((sec) => ({ href: `/tools/pace/${paceSlug(sec)}/`, label: paceWord(sec) }));
export const GOAL_LINKS = GOALS.map((goal) => ({ href: `/tools/splits/${goalSlug(goal as [string, number, string])}/`, label: goalName(goal as [string, number, string]) }));
export const WEEK_LINKS = WEEKS.map((km) => ({ href: `/guide/training/${km}km/`, label: `${km}km` }));
export const LENGTH_LINKS = LENGTHS.map(([slug, km]) => ({ href: `/places/length/${slug}/`, label: `${km}km` }));
export const KIND_LINKS = KINDS.map(([slug, name]) => ({ href: `/places/kind/${slug}/`, label: String(name) }));
