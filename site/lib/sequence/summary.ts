// 끝 → 한 운동 기록 요약(⑱-16 "기록은 한 운동으로 묶고 블록마다 요약"). 안 한 블록은 표시 없이 빠져요.
import { readLog, writeLog, type DeviceRun } from "../records/quick";
import type { WorkoutLite } from "../records/types";
import type { BlockKind } from "../blocks/types";
import type { SeqState } from "./machine";
import { todayLineDate } from "./today-line";

export type BlockSummary = {
  id: string;
  kind: BlockKind;
  title: string;
  /** 실제로 한 초 */
  sec: number;
  /** 달리기 · 걷기 거리(m): 잰 값, 없으면 구간 계획으로 짐작(estimated) */
  m?: number;
  estimated?: boolean;
  /** 동작 블록의 끝낸 세트 수 */
  sets?: number;
  /** 끝까지 안 하고 멈춘 블록 */
  partial?: boolean;
};

export type WorkoutSummary = { id: string; lineId: string; title: string; date: string; startedAt: number | null; endedAt: number | null; sec: number; blocks: BlockSummary[] };

/** 끝난(또는 멈춘) 상태 → 요약. 1초도 안 한 블록은 빠져요. */
export function summarize(state: SeqState): WorkoutSummary {
  const blocks: BlockSummary[] = [];
  state.runs.forEach((run, index) => {
    const block = state.blocks[index];
    const sec = Math.round(run.sec);
    if (sec < 1 || (run.state !== "done" && run.state !== "now")) return;
    const item: BlockSummary = { id: block.id, kind: block.kind, title: block.title, sec };
    if (block.kind === "run" || block.kind === "walk") {
      item.m = Math.round(run.m ?? run.estM);
      if (run.m === null) item.estimated = true;
    }
    if (block.phases.some((phase) => phase.moveId)) item.sets = run.sets;
    if (run.partial || run.state === "now") item.partial = true;
    blocks.push(item);
  });
  return { id: state.id, lineId: state.lineId, title: state.title, date: state.startDay, startedAt: state.startedAt, endedAt: state.endedAt, sec: blocks.reduce((sum, item) => sum + item.sec, 0), blocks };
}

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

/**
 * 요약 → 기기 기록(robom:log:v1) 한 줄. 거리 = 달리기 · 걷기 블록 합, 시간 = 그 블록들의 초.
 * 달리기 · 걷기 거리가 없는 운동(근력만 등)은 달리기 기록에 넣지 않고 null. 같은 운동은 두 번 넣지 않아요.
 */
export function recordWorkout(summary: WorkoutSummary, store: Store | null = browserStore(), now: number = summary.endedAt ?? 0): { run: DeviceRun; duplicate: boolean } | null {
  const moving = summary.blocks.filter((block) => (block.kind === "run" || block.kind === "walk") && (block.m ?? 0) > 0);
  const km = Math.round(moving.reduce((sum, block) => sum + (block.m ?? 0), 0) / 10) / 100;
  const sec = moving.reduce((sum, block) => sum + block.sec, 0);
  if (!(km >= 0.01) || km > 300 || sec < 1 || sec > 86_400 || !store) return null;
  const all = readLog(store);
  const same = all.find((run) => run.workout?.id === summary.id);
  if (same) return { run: same, duplicate: true };
  const workout: WorkoutLite = { id: summary.id, ...(todayLineDate(summary.lineId) ? { lineId: summary.lineId } : {}), title: summary.title, blocks: summary.blocks.map(({ kind, title, sec: blockSec, m, estimated, sets }) => ({ kind, title, sec: blockSec, ...(m !== undefined ? { m } : {}), ...(estimated ? { estimated } : {}), ...(sets !== undefined ? { sets } : {}) })) };
  const run: DeviceRun = { id: `w-${summary.id}`, date: summary.date, km, sec, from: "timer", at: now, workout };
  return writeLog([run, ...all], store) ? { run, duplicate: false } : null;
}
