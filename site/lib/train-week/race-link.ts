// 대회 상세의 [이 대회로 프로그램 짜기]와 옛 플랜 만들기 주소(/plan/new/)가 훈련 › 프로그램으로 넘기는 값.
//   새 주소: /train/?race=<대회 id>&dist=full,half,10k#program · 옛 주소: ?dist=10K&date=2027-03-14 도 읽어요.
import { raceIdNow } from "@/lib/race-moved";
import { calendarWeekNumber } from "../dates";
import { DIST_SLOTS, weekRange } from "../plan-engine";
import type { DistKey } from "./types";

const PROGRAM_PATH = "/train/";
/** 긴 종목부터. */
const LONG_FIRST: readonly DistKey[] = ["full", "half", "10k", "5k"];
const OLD_NAME: Record<string, DistKey> = { 풀: "full", 풀코스: "full", 하프: "half", "10K": "10k", "5K": "5k" };

/** 가장 짧은 주 수. 10K 는 기록이 있는 사람(이미 달리는 사람)이면 4주부터. */
export const minWeeks = (dist: DistKey, rec: boolean) => (dist === "10k" && rec ? 4 : weekRange(DIST_SLOTS.find((slot) => slot.key === dist)!.km).min);

/** 대회 상세가 거는 주소. 종목은 긴 것부터 모두 실어요(고르는 것은 훈련 화면이 내 기록을 보고). */
export function raceProgramHref(race: { id: string; groups: readonly string[] }): string {
  const dists = LONG_FIRST.filter((key) => race.groups.includes(key));
  return `${PROGRAM_PATH}?race=${encodeURIComponent(race.id)}${dists.length ? `&dist=${dists.join(",")}` : ""}#program`;
}

/** 옛 주소를 열면 값 그대로 넘겨요(넘어가는 동안 옛 화면이 비치지 않게 가려요). window.__robomStay 는 시험이 옛 화면 자체를 볼 때만(lib/launch 와 같은 꼴). */
export const OLD_PLAN_SCRIPT = `if(!window.__robomStay){document.documentElement.style.visibility="hidden";location.replace(${JSON.stringify(PROGRAM_PATH)}+location.search+"#program")}`;

export type RaceAsk = { race: string; date: string; dists: readonly DistKey[] };
/** 주소의 ?값 → 부탁받은 대회. 대회도 거리도 날짜도 없으면 null. */
export function readRaceAsk(search: string): RaceAsk | null {
  if (!search) return null;
  const q = new URLSearchParams(search);
  const race = raceIdNow(q.get("race") ?? "");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get("date") ?? "") ? q.get("date")! : "";
  const names = (q.get("dist") ?? "").split(",").map((name) => OLD_NAME[name] ?? name);
  const dists = LONG_FIRST.filter((key) => names.includes(key));
  return race || date || dists.length ? { race, date, dists } : null;
}

/** 그 대회에서 달릴 거리: 내 대회에서 고른 종목은 그대로. 없으면 내 기록의 거리 → 긴 종목 순서로, 남은 주에 준비할 수 있는 것부터. */
export function distForRace(dists: readonly DistKey[], picked: DistKey | null, record: DistKey, today: string, date: string | null, rec = false): DistKey | null {
  if (picked && dists.includes(picked)) return picked;
  const wanted = dists.includes(record) ? [record, ...dists] : dists;
  const weeks = date ? calendarWeekNumber(today, date) : null;
  return (weeks === null ? undefined : wanted.find((key) => weeks >= minWeeks(key, rec))) ?? wanted[0] ?? null;
}
