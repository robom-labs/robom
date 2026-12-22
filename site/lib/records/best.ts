// 최고 기록(시안 2판 LogB): 5km · 10km · 하프 · 풀 네 줄. 직접 넣은 값(robom:me:v1 의 bests)과 기기 기록에서 센 값 중 하나.
// 훈련 페이스는 네 줄 가운데 가장 잘 달린 것(VDOT) 하나로 정해요 — 오늘 · 훈련 · 도구가 같이 쓰는 내 값의 최근 기록(race).
import { BEST_KM, type BestKey, type MeBest, type MeValues } from "@/lib/me-values";
import { vdotOf } from "@/lib/plan-engine/paces";
import { kindOf, type DeviceRun } from "./quick";

export const BEST_ROWS: readonly { key: BestKey; name: string; part: number }[] = [
  { key: "k5", name: "5km", part: 0.12 },
  { key: "k10", name: "10km", part: 0.24 },
  { key: "half", name: "하프", part: 0.5 },
  { key: "full", name: "풀", part: 1 },
];
export type Best = MeBest & { typed: boolean };

/** 그 거리로 볼 기록: 조금 짧거나(GPS 0.5%) 5%까지 긴 것. 긴 만큼은 같은 페이스로 줄여서 재요. */
function fromRuns(runs: readonly DeviceRun[], key: BestKey): MeBest | null {
  const km = BEST_KM[key];
  let best: MeBest | null = null;
  for (const run of runs) {
    if (kindOf(run) !== "run" || !(run.sec > 0) || run.km < km * 0.995 || run.km > km * 1.05) continue;
    const sec = Math.round(run.km > km ? run.sec * (km / run.km) : run.sec);
    if (!best || sec < best.sec) best = { sec, date: run.date };
  }
  return best;
}

/** 넣은 값이 먼저(잘못 잰 기록을 고칠 수 있게). 넣은 날 뒤에 더 빨리 달렸으면 그 기록. */
export function bestsOf(runs: readonly DeviceRun[], me: MeValues): Record<BestKey, Best | null> {
  const out = {} as Record<BestKey, Best | null>;
  for (const { key } of BEST_ROWS) {
    const typed = me.bests?.[key];
    const later = fromRuns(typed ? runs.filter((run) => run.date > typed.date) : runs, key);
    out[key] = typed && !(later && later.sec < typed.sec) ? { ...typed, typed: true } : later ? { ...later, typed: false } : null;
  }
  return out;
}

/** 훈련 페이스를 정할 기록 하나(네 줄 가운데 VDOT 이 가장 높은 것). */
export function raceFromBests(bests: Record<BestKey, Best | null>): NonNullable<MeValues["race"]> | null {
  let top: { v: number; race: NonNullable<MeValues["race"]> } | null = null;
  for (const { key } of BEST_ROWS) {
    const best = bests[key];
    if (!best) continue;
    const v = vdotOf(BEST_KM[key], best.sec);
    if (!top || v > top.v) top = { v, race: { km: BEST_KM[key], sec: best.sec, date: best.date } };
  }
  return top?.race ?? null;
}

/** 줄 하나를 넣거나(sec) 지우면(null) 바뀔 내 값 전체. */
export function withBest(runs: readonly DeviceRun[], me: MeValues, key: BestKey, sec: number | null, today: string): MeValues {
  const bests = { ...me.bests };
  if (sec === null) delete bests[key];
  else bests[key] = { sec, date: today };
  const next: MeValues = { ...me, bests };
  const race = raceFromBests(bestsOf(runs, next));
  return race ? { ...next, race } : next;
}
