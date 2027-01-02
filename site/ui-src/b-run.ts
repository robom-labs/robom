// 끝난 달리기 → 기기 기록 한 줄(robom:log:v1). 1km마다와 달린 길은 이 기기에만 남아요(계정에 올릴 때 빠져요).
import type { DeviceRun } from "@/lib/records/quick";
import type { Point } from "./b-gps";

/** 길을 많아야 80점으로. 처음과 끝은 남겨요. */
export function thin(path: readonly Point[], max = 80): Point[] {
  const round = (p: Point): Point => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5];
  if (path.length <= max) return path.map(round);
  return Array.from({ length: max }, (_, i) => round(path[Math.round((i * (path.length - 1)) / (max - 1))]));
}

export type RunDone = { date: string; km: number; sec: number; path?: readonly Point[]; splits?: readonly number[]; /** 앱이 잰 오르막(m) */ up?: number; blockId?: string; feel?: number | null; startAt?: number; elapsedSec?: number; indoor?: boolean };
/** 1분이 안 되거나 말이 안 되는 값이면 null(기록에 안 남겨요). 앱에서 「기록이 짧아요」에 「저장」을 누른 것만 더 짧아도 남겨요(min). */
export function runRecord(done: RunDone, min = 60): Omit<DeviceRun, "id" | "at"> | null {
  const sec = Math.round(done.sec);
  const km = Math.round(Math.max(0, done.km) * 1000) / 1000;
  if (!(sec >= min && sec <= 86_400) || !(km >= 0 && km <= 300)) return null;
  const splits = (done.splits ?? []).filter((value) => value > 0 && value < 7200).slice(0, 300).map((value) => ({ sec: Math.round(value), elev: 0 }));
  const line = done.path && done.path.length > 1 && !done.indoor ? thin(done.path) : null;
  return {
    date: done.date, km, sec, from: "timer", origin: "timer", kind: "run",
    ...(done.blockId ? { blockId: done.blockId } : {}),
    ...(done.startAt ? { startAt: done.startAt } : {}),
    ...(done.elapsedSec ? { elapsedSec: Math.round(done.elapsedSec) } : {}),
    ...(done.feel != null && FEEL[done.feel] ? { feeling: FEEL[done.feel], feel: SCORE[done.feel] } : {}),
    ...(splits.length ? { splits } : {}),
    ...(line ? { line } : {}),
    ...(typeof done.up === "number" && done.up >= 0 && done.up <= 10_000 ? { up: Math.round(done.up) } : {}),
  };
}
/** 이미 적힌 기록에 없는 1km마다와 길, 오르막만(571). 앱 기록함으로 먼저 온 기록에는 셋 다 안 실려 온다. 셋 다 이 기기에만 남아요. */
export function lacks(old: Pick<DeviceRun, "splits" | "line" | "up">, done: RunDone): Pick<DeviceRun, "splits" | "line" | "up"> {
  const run = runRecord(done);
  return { ...(run?.splits && !old.splits?.length ? { splits: run.splits } : {}), ...(run?.line && !old.line?.length ? { line: run.line } : {}), ...(run?.up !== undefined && old.up == null ? { up: run.up } : {}) };
}
/** 새 화면의 느낌 0 가뿐, 1 적당, 2 힘듦. */
export const FEEL = ["easy", "right", "hard"] as const;
export const SCORE = [2, 3, 4] as const;
