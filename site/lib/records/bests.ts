// 개인 최고: 거리별 가장 빠른 기록 + 가장 길게 달린 날. 새 기록을 넣었을 때 무엇이 깨졌는지도 알려 줘요.
// 1km 구간 자료가 있는 기록은 기록 안의 가장 빠른 구간을 찾고(lib/insights/segments), 없는 기록(10초 적기)은
// 거리가 그 종목과 거의 같을 때만 세요(짧게 달린 기록을 늘려서 세지 않아요).
import { fastestSegment, PR_TARGETS, seriesFromSplits } from "../insights/segments";
import type { RunLite } from "./types";

export type BestRun = RunLite & { splits?: readonly { sec: number }[] | null };
export type BestKey = (typeof PR_TARGETS)[number]["key"];
export type Best = {
  key: BestKey;
  label: string;
  meters: number;
  sec: number;
  runId: string;
  date: string;
  /** 기록 전체가 그 거리였는지(false 면 더 긴 기록 안의 한 구간) */
  whole: boolean;
};
export type Bests = {
  byDistance: Best[];
  /** 가장 길게 달린 기록 */
  longest: { km: number; runId: string; date: string } | null;
};

/** 구간 자료가 없을 때 "그 거리를 달렸다"고 보는 폭: 1% 짧게 ~ 3% 길게(GPS 오차 · 대회 코스 여유). */
const NEAR_LO = 0.99;
const NEAR_HI = 1.03;
const usable = (run: BestRun) => run.km > 0 && run.sec > 0 && run.sec / run.km >= 120 && run.sec / run.km <= 1500;

/** 기록 하나가 그 거리에서 낸 시간(초). 못 세면 null. */
export function timeAt(run: BestRun, meters: number): { sec: number; whole: boolean } | null {
  if (!usable(run)) return null;
  const runM = run.km * 1000;
  const whole = runM >= meters * NEAR_LO && runM <= meters * NEAR_HI;
  if (run.splits && run.splits.length > 0 && runM >= meters - 1) {
    const { dist, time } = seriesFromSplits(run.km, run.splits);
    const seg = fastestSegment(dist, time, meters);
    if (seg) return { sec: seg.sec, whole };
  }
  // 구간 자료가 없으면: 거의 같은 거리일 때만, 그 거리만큼의 시간으로(평균 페이스 그대로)
  return whole ? { sec: (run.sec * meters) / runM, whole: true } : null;
}

export function personalBests(runs: readonly BestRun[]): Bests {
  const byDistance: Best[] = [];
  for (const target of PR_TARGETS) {
    let best: Best | null = null;
    for (const run of runs) {
      const hit = timeAt(run, target.meters);
      if (hit && (!best || hit.sec < best.sec - 1e-9)) best = { key: target.key, label: target.label, meters: target.meters, sec: hit.sec, runId: run.id, date: run.date, whole: hit.whole };
    }
    if (best) byDistance.push({ ...best, sec: Math.round(best.sec) });
  }
  let longest: Bests["longest"] = null;
  for (const run of runs) if (usable(run) && (!longest || run.km > longest.km)) longest = { km: run.km, runId: run.id, date: run.date };
  return { byDistance, longest };
}

export type NewBest = { key: BestKey | "longest"; label: string; sec?: number; km?: number; /** 앞 기록보다 줄인 초(처음이면 null) */ gainSec: number | null };

/** 새 기록 하나를 더했을 때 새로 생기거나 깨진 개인 최고. 축하 한 줄 · 공유 카드에 써요. */
export function newBests(before: readonly BestRun[], added: BestRun): NewBest[] {
  const old = personalBests(before);
  const now = personalBests([...before, added]);
  const out: NewBest[] = [];
  for (const best of now.byDistance) {
    if (best.runId !== added.id) continue;
    const prev = old.byDistance.find((item) => item.key === best.key);
    if (!prev || best.sec < prev.sec) out.push({ key: best.key, label: best.label, sec: best.sec, gainSec: prev ? prev.sec - best.sec : null });
  }
  if (now.longest && now.longest.runId === added.id && (!old.longest || added.km > old.longest.km)) out.push({ key: "longest", label: "가장 긴 달리기", km: added.km, gainSec: null });
  return out;
}
