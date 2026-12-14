// 합치기(⑱-7): 로봄 타이머 기록 + 워치 · 파일 기록이 같은 달리기면 카드 하나.
//  같은 달리기 = 시작 시각 차이 10분 안(10:00 포함) + 겹친 시간이 긴 쪽의 70% 넘게.
//  뼈대(구간 · 훈련 연결 · 시간 · 거리)는 타이머, 심박 · 발걸음 · 고도는 워치. 거리가 3% 넘게 다르면 [워치 거리로] 제안.
//  [따로 두기]는 keepApart 에 적어 다시 묶지 않아요. 같은 파일 두 번은 지문(hash)으로 하나.
import { originOf, patchRun, readLog, type DeviceRun } from "./quick";

export const MERGE_START_GAP_SEC = 10 * 60;
export const MERGE_OVERLAP = 0.7;
export const MERGE_DISTANCE_GAP = 0.03;

export type DistanceChoice = { timerKm: number; watchKm: number; /** 타이머 값 대비 차이(0.05 = 5%) */ gap: number; using: "timer" | "watch" };

export type LogCard = {
  /** 화면에 보이는 한 줄(묶였으면 타이머 뼈대 + 워치 값) */
  run: DeviceRun;
  timer: DeviceRun | null;
  watch: DeviceRun | null;
  /** 작은 ⌚ 표시 */
  merged: boolean;
  startGapSec: number | null;
  overlap: number | null;
  distanceChoice: DistanceChoice | null;
};

const span = (run: DeviceRun): [number, number] | null => {
  if (typeof run.startAt !== "number" || !Number.isFinite(run.startAt)) return null;
  const sec = run.elapsedSec ?? run.sec;
  return sec > 0 ? [run.startAt, run.startAt + sec * 1000] : null;
};

/** 두 기록이 같은 달리기인지: 시작 차이(초) · 겹침 비율. 시작 시각이 없으면 null. */
export function overlapOf(a: DeviceRun, b: DeviceRun): { startGapSec: number; overlap: number } | null {
  const x = span(a);
  const y = span(b);
  if (!x || !y) return null;
  const shared = Math.max(0, Math.min(x[1], y[1]) - Math.max(x[0], y[0]));
  const longer = Math.max(x[1] - x[0], y[1] - y[0]);
  return { startGapSec: Math.abs(x[0] - y[0]) / 1000, overlap: longer > 0 ? shared / longer : 0 };
}

const keptApart = (a: DeviceRun, b: DeviceRun) => !!a.keepApart?.includes(b.id) || !!b.keepApart?.includes(a.id);

export function sameActivity(timer: DeviceRun, watch: DeviceRun) {
  if (keptApart(timer, watch)) return null;
  const o = overlapOf(timer, watch);
  if (!o || o.startGapSec > MERGE_START_GAP_SEC || o.overlap <= MERGE_OVERLAP) return null;
  return o;
}

const isTimer = (run: DeviceRun) => originOf(run) === "timer";
const isWatch = (run: DeviceRun) => originOf(run) === "watch" || originOf(run) === "file";

/** 묶인 카드 한 장의 값. */
export function mergeTwo(timer: DeviceRun, watch: DeviceRun, o: { startGapSec: number; overlap: number }): LogCard {
  const gap = timer.km > 0 ? Math.abs(watch.km - timer.km) / timer.km : watch.km > 0 ? Infinity : 0;
  const offer = watch.km > 0 && gap > MERGE_DISTANCE_GAP + 1e-9;
  const using = offer && timer.kmFrom === "watch" ? "watch" : "timer";
  const run: DeviceRun = {
    ...timer,
    km: using === "watch" ? watch.km : timer.km,
    hrAvg: watch.hrAvg ?? timer.hrAvg ?? null,
    hrMax: watch.hrMax ?? timer.hrMax ?? null,
    cadence: watch.cadence ?? timer.cadence ?? null,
    elevGainM: watch.elevGainM ?? timer.elevGainM ?? null,
  };
  return { run, timer, watch, merged: true, startGapSec: o.startGapSec, overlap: o.overlap, distanceChoice: offer ? { timerKm: timer.km, watchKm: watch.km, gap, using } : null };
}

const single = (run: DeviceRun): LogCard => ({ run, timer: isTimer(run) ? run : null, watch: isWatch(run) ? run : null, merged: false, startGapSec: null, overlap: null, distanceChoice: null });

/**
 * 기록들 → 카드들(새 것이 앞). 타이머 하나에 워치 · 파일 하나까지(겹침이 가장 큰 것). 지문이 같은 파일 기록은 하나만.
 */
export function mergeLog(runs: readonly DeviceRun[]): LogCard[] {
  const seenHash = new Set<string>();
  const list = runs.filter((run) => {
    if (!run.hash) return true;
    if (seenHash.has(run.hash)) return false;
    seenHash.add(run.hash);
    return true;
  });
  const pairs: { timer: DeviceRun; watch: DeviceRun; o: { startGapSec: number; overlap: number } }[] = [];
  for (const timer of list.filter(isTimer)) for (const watch of list.filter(isWatch)) {
    const o = sameActivity(timer, watch);
    if (o) pairs.push({ timer, watch, o });
  }
  pairs.sort((a, b) => b.o.overlap - a.o.overlap || a.o.startGapSec - b.o.startGapSec);
  const used = new Set<string>();
  const cardOf = new Map<string, LogCard>();
  for (const pair of pairs) {
    if (used.has(pair.timer.id) || used.has(pair.watch.id)) continue;
    used.add(pair.timer.id);
    used.add(pair.watch.id);
    cardOf.set(pair.timer.id, mergeTwo(pair.timer, pair.watch, pair.o));
  }
  const cards: LogCard[] = [];
  for (const run of list) {
    if (cardOf.has(run.id)) cards.push(cardOf.get(run.id)!);
    else if (!used.has(run.id)) cards.push(single(run));
  }
  return cards;
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** [따로 두기]: 두 기록에 서로를 적어 다시 묶이지 않게. */
export function keepApart(timerId: string, watchId: string, store?: Store | null) {
  const all = readLog(store);
  const timer = all.find((run) => run.id === timerId);
  const watch = all.find((run) => run.id === watchId);
  if (!timer || !watch) return false;
  const a = patchRun(timerId, { keepApart: [...new Set([...(timer.keepApart ?? []), watchId])], kmFrom: undefined }, store);
  const b = patchRun(watchId, { keepApart: [...new Set([...(watch.keepApart ?? []), timerId])] }, store);
  return !!a && !!b;
}

/** [워치 거리로] · 되돌리기. 타이머 값은 지우지 않아요. */
export function chooseWatchDistance(timerId: string, on: boolean, store?: Store | null) {
  return !!patchRun(timerId, { kmFrom: on ? "watch" : undefined }, store);
}
