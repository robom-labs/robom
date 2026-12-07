// 대회 준비 점검(R7 F17): 최근 8주 가장 긴 달리기 · 최근 6주 주평균 거리 · 최근 8주 중 주 3회 이상 달린 주.
// 다 맞으면 "잘 됨", 1~2개 모자라면 "거의 됨", 3개면 "보충 필요". 남은 주(줄이는 주 빼고) 동안 롱런을 한 주 10%씩 늘려 닿는지도 본다.
import { daysBetween } from "./stats";

export const RACE_NEEDS = [
  { upTo: 5_000, longKm: 6, weeklyKm: 10, steadyWeeks: 5, taper: 1, peakLongKm: 8 },
  { upTo: 10_000, longKm: 10, weeklyKm: 15, steadyWeeks: 5, taper: 1, peakLongKm: 12 },
  { upTo: 21_097.5, longKm: 16, weeklyKm: 25, steadyWeeks: 6, taper: 2, peakLongKm: 18 },
  { upTo: 42_195, longKm: 28, weeklyKm: 40, steadyWeeks: 6, taper: 2, peakLongKm: 32 },
] as const;

export const needsFor = (meters: number) => RACE_NEEDS.find((need) => meters <= need.upTo + 1) ?? RACE_NEEDS[RACE_NEEDS.length - 1];

export type ReadyStatus = "잘 됨" | "거의 됨" | "보충 필요";

export function raceReadiness(input: { meters: number; today: string; raceDate: string; longestKm8w: number; weeklyKm6w: number; steadyWeeks8w: number }) {
  const need = needsFor(input.meters);
  const items = [
    { key: "long", label: "가장 긴 달리기", now: input.longestKm8w, need: need.longKm, ok: input.longestKm8w >= need.longKm },
    { key: "weekly", label: "주평균 거리", now: input.weeklyKm6w, need: need.weeklyKm, ok: input.weeklyKm6w >= need.weeklyKm },
    { key: "steady", label: "주 3회 넘은 주", now: input.steadyWeeks8w, need: need.steadyWeeks, ok: input.steadyWeeks8w >= need.steadyWeeks },
  ] as const;
  const missing = items.filter((item) => !item.ok).length;
  const status: ReadyStatus = missing === 0 ? "잘 됨" : missing <= 2 ? "거의 됨" : "보충 필요";
  const weeksLeft = Math.max(0, Math.floor(daysBetween(input.today, input.raceDate) / 7));
  const build = Math.max(0, weeksLeft - need.taper);
  // 줄이기 전 최고 롱런(peakLongKm)까지 한 주 10%씩 늘리면 몇 주 걸리나(지금 가장 긴 달리기는 최근 4주 기준이 아니라 8주 기준)
  const start = Math.max(1, Math.min(input.longestKm8w, need.peakLongKm));
  const weeksToPeak = start >= need.peakLongKm ? 0 : Math.ceil(Math.log(need.peakLongKm / start) / Math.log(1.1));
  return { status, items, missing, weeksLeft, buildWeeks: build, peakLongKm: need.peakLongKm, weeksToPeak, onTime: weeksToPeak <= build };
}
