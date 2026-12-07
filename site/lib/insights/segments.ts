// 개인 기록 갱신(MASTER_PLAN §17-7, R7 F16): 기록 안에서 1K·5K·10K·하프·풀을 가장 빨리 지난 구간을 찾는다(무료).
// 누적 거리·시간 점(오름차순)에서 거리 d 를 지난 가장 짧은 시간: 두 포인터 + 직선 보간.
import type { RunMetrics } from "./types";

/** dist(m)·time(초) 누적 배열에서 meters 를 가장 빨리 지난 구간. 기록이 meters 보다 짧으면 null. */
export function fastestSegment(dist: readonly number[], time: readonly number[], meters: number) {
  const n = dist.length;
  if (n < 2 || dist[n - 1] - dist[0] < meters - 1e-6) return null;
  let best: { sec: number; startM: number; endM: number } | null = null;
  let i = 0;
  for (let j = 1; j < n; j += 1) {
    const startM = dist[j] - meters;
    if (startM < dist[0] - 1e-6) continue;
    while (i + 1 < j && dist[i + 1] <= startM) i += 1;
    const span = dist[i + 1] - dist[i];
    const startT = span > 0 ? time[i] + ((startM - dist[i]) / span) * (time[i + 1] - time[i]) : time[i];
    const sec = time[j] - startT;
    if (!best || sec < best.sec) best = { sec, startM, endM: dist[j] };
  }
  return best;
}

/** 1km 구간 초 → 100m 마다의 누적 점(구간 안은 고른 페이스로 본다). */
export function seriesFromSplits(km: number, splits: readonly { sec: number }[]) {
  const dist: number[] = [0];
  const time: number[] = [0];
  let from = 0;
  let t = 0;
  splits.forEach((split, index) => {
    const to = Math.min(km * 1000, (index + 1) * 1000);
    const len = to - from;
    const steps = Math.max(1, Math.round(len / 100));
    for (let s = 1; s <= steps; s += 1) {
      dist.push(from + (len * s) / steps);
      time.push(t + (split.sec * s) / steps);
    }
    from = to;
    t += split.sec;
  });
  return { dist, time };
}

export const PR_TARGETS = [
  { key: "1k", label: "1K", meters: 1000 },
  { key: "5k", label: "5K", meters: 5000 },
  { key: "10k", label: "10K", meters: 10000 },
  { key: "half", label: "하프", meters: 21097.5 },
  { key: "full", label: "풀", meters: 42195 },
] as const;

export type PrSegment = { key: string; label: string; meters: number; sec: number; runId: string; date: string; kind: RunMetrics["kind"]; startKm: number; whole: boolean };

/** 기록들에서 거리마다 가장 빠른 구간. 1km 구간 자료가 있는 기록만 본다. */
export function findPrSegments(runs: readonly RunMetrics[]): PrSegment[] {
  const out: PrSegment[] = [];
  for (const target of PR_TARGETS) {
    let best: PrSegment | null = null;
    for (const run of runs) {
      if (!run.splits || run.km * 1000 < target.meters - 1) continue;
      const { dist, time } = seriesFromSplits(run.km, run.splits);
      const seg = fastestSegment(dist, time, target.meters);
      if (seg && (!best || seg.sec < best.sec)) best = { key: target.key, label: target.label, meters: target.meters, sec: seg.sec, runId: run.id, date: run.date, kind: run.kind, startKm: seg.startM / 1000, whole: Math.abs(run.km * 1000 - target.meters) < 60 };
    }
    if (best) out.push(best);
  }
  return out;
}
