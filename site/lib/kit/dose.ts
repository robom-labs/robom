// 한 줄의 시간 셈과 분 맞추기(§64-2 라 · 64-3 나): 목표 분 ±20%.
// 시간 셈은 data/moves/routines.ts 의 itemSeconds 와 같아요(바꾸면 둘 다).
// 1회 시간 · 1m 시간은 한 곳(data/moves/tempo)에서 가져와요 — 루틴 짐작 = 웹 타이머 = 앱 글과 같은 값.
import { DEFAULT_TEMPO_SEC, SEC_PER_METER, repSec, repWorkSec } from "../../data/moves/tempo";
import type { KitDose, KitItem, KitMove } from "./types";

export { DEFAULT_TEMPO_SEC, SEC_PER_METER };
export const SWITCH_SEC = 10;
/** 목표 분 ± 몫. */
export const TIME_SLACK = 0.2;
/** 루틴은 가장 짧아도 3분(12/12 탑 결정 · 걷기 전 3분도 3분 아래로 안 내려감). */
export const MIN_SECONDS = 180;
/** 아래 선: 목표의 -20% 와 3분 중 긴 쪽. */
export const lowLine = (target: number) => Math.max(target * (1 - TIME_SLACK), MIN_SECONDS);

/**
 * 화면에 보일 분 = 잰 분(12/12 탑 결정 · 목표 분이 아님): 초 ÷ 60 을 반올림(0.5 는 올림 · Math.round), 1분보다 적으면 1분 ·
 * 목록이 비면(0초) 0분. 예: 410초 → 7분 · 450초 → 8분 · 20초 → 1분. 프로그램 · 틀 화면도 이 값을 써요.
 */
export const shownMinutes = (seconds: number) => (seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0);

/** 동작 한 줄의 시간(초): 세트 × (일 × 양쪽 + 쉬기) + 바꾸는 사이. */
export function itemSeconds(item: Pick<KitItem, "reps" | "sec" | "m" | "sets" | "restSec">, dose: KitDose | undefined): number {
  const side = dose?.perSide ? 2 : 1;
  const work = item.sec ?? (item.reps != null ? repWorkSec(item.reps, dose?.tempoSec) : (item.m ?? 0) * SEC_PER_METER);
  return item.sets * (work * side + (item.restSec ?? 0)) + SWITCH_SEC;
}

export function totalSeconds(items: readonly KitItem[], byId: ReadonlyMap<string, KitMove>): number {
  return items.reduce((sum, item) => sum + itemSeconds(item, byId.get(item.move)?.dose), 0);
}

/** 동작 기준으로 한 줄 만들기(값 · 세트는 부르는 쪽이 고쳐 씀). */
export function itemOf(slot: string, move: KitMove, value: number, sets: number): KitItem {
  const unit = move.dose.unit;
  return { slot, move: move.id, [unit]: value, sets, ...(move.aid ? { aid: true as const } : {}) };
}

/** 값 하나를 절반으로(쉬운 걸로의 마지막 단계): 횟수는 1 이상 · 초는 5초 단위 · m 는 5m 단위. */
export function halfValue(unit: KitDose["unit"], value: number): number {
  if (unit === "reps") return Math.max(1, Math.round(value / 2));
  return Math.max(5, Math.round(value / 2 / 5) * 5);
}

export type FitOptions = {
  /** 걷기 · 조깅처럼 분으로 늘이고 줄이는 줄의 자리(첫째만 씀) */
  filler?: number;
  /** 늘릴 수 있는 가장 많은 세트(0 이면 세트를 늘리지 않음) */
  maxSets: number;
  /** 줄일 때 남길 가장 적은 세트 */
  minSets: number;
  /** 줄을 빼더라도 남길 가장 적은 수 */
  minItems: number;
  /** 늘릴 수 있는 가장 긴 쉬기(초, 0 이면 안 늘림) */
  maxRest: number;
  /** 빼면 안 되는 줄(앞에서부터 몇 개) */
  keepHead?: number;
};

/**
 * 목표 초에 맞추기 — 늘 같은 순서라 결과가 정해져 있어요.
 * 넘치면: 걷기 줄 줄이기 → 뒤 칸 빼기 → 세트 줄이기. 모자라면: 걷기 줄 늘리기 → 세트 더하기 → 쉬기 더하기.
 */
export function fitItems(source: readonly KitItem[], target: number, byId: ReadonlyMap<string, KitMove>, opts: FitOptions): KitItem[] {
  const items = source.map((item) => ({ ...item }));
  const lo = lowLine(target);
  const hi = target * (1 + TIME_SLACK);
  const total = () => totalSeconds(items, byId);
  const fill = opts.filler != null ? items[opts.filler] : undefined;
  if (fill && (fill.sec != null || fill.reps != null)) {
    const dose = byId.get(fill.move)?.dose;
    const rest = total() - itemSeconds(fill, dose);
    const per = (dose?.perSide ? 2 : 1) * fill.sets;
    const sec = Math.min(900, Math.max(30, (target - rest - SWITCH_SEC) / per));
    // 초 동작은 15초 단위, 횟수 동작(팔 벌려 딛기)은 1회 시간으로 나눈 횟수(10회부터는 5회 단위: 51회 → 50회).
    if (fill.sec != null) fill.sec = Math.round(sec / 15) * 15;
    else {
      const reps = sec / repSec(dose?.tempoSec);
      fill.reps = reps >= 10 ? Math.round(reps / 5) * 5 : Math.max(1, Math.round(reps));
    }
  }
  // 넘침: 뒤 칸부터 빼기(걷기 줄 · 앞머리는 남김).
  const keep = opts.keepHead ?? 1;
  while (total() > hi && items.length > opts.minItems) {
    let drop = -1;
    for (let i = items.length - 1; i >= keep; i -= 1) if (i !== indexOfFill(items, fill)) { drop = i; break; }
    if (drop < 0) break;
    items.splice(drop, 1);
  }
  // 넘침: 세트 줄이기(뒤에서부터).
  for (let guard = 0; total() > hi && guard < 100; guard += 1) {
    const at = lastIndex(items, (item) => item !== fill && item.sets > opts.minSets);
    if (at < 0) break;
    items[at].sets -= 1;
  }
  // 모자람: 세트 더하기 — 더했을 때 목표에 가장 가까워지는 줄(같으면 앞 줄). 아래 선을 넘은 뒤에도 더 가까워지면 더해요.
  for (let guard = 0; opts.maxSets > 0 && guard < 100; guard += 1) {
    const now = total();
    let best = -1;
    let bestGap = Infinity;
    items.forEach((item, i) => {
      if (item === fill || item.sets >= opts.maxSets) return;
      const one = (itemSeconds(item, byId.get(item.move)?.dose) - SWITCH_SEC) / item.sets;
      const gap = Math.abs(now + one - target);
      if (gap < bestGap) { best = i; bestGap = gap; }
    });
    if (best < 0 || (now >= lo && bestGap >= Math.abs(now - target))) break;
    items[best].sets += 1;
  }
  // 모자람: 쉬기 더하기(15초씩 · 앞 줄부터 돌아가며) — 목표에 더 가까워질 때만.
  for (let guard = 0, i = 0; opts.maxRest > 0 && guard < 400; guard += 1, i += 1) {
    if (items.every((each) => each === fill || (each.restSec ?? 0) >= opts.maxRest)) break;
    const item = items[i % items.length];
    if (item === fill || (item.restSec ?? 0) >= opts.maxRest) continue;
    const now = total();
    if (now >= lo && Math.abs(now + 15 * item.sets - target) >= Math.abs(now - target)) break;
    item.restSec = (item.restSec ?? 0) + 15;
  }
  return items;
}

const indexOfFill = (items: KitItem[], fill: KitItem | undefined) => (fill ? items.indexOf(fill) : -1);
function lastIndex<T>(list: readonly T[], test: (item: T) => boolean): number {
  for (let i = list.length - 1; i >= 0; i -= 1) if (test(list[i])) return i;
  return -1;
}

/** 첫걸음 ~ 입문이 모자랄 때 쓸 한도: 첫걸음(0~2) 1세트 · 입문(3) 2세트까지 · 쉬기 60초까지(12/12 탑 결정). */
export const LOW_MAX_REST = 60;
export const lowMaxSets = (level: number) => (level <= 2 ? 1 : 2);

/** 같은 칸에서 더할 동작 한 줄(slot = 그 칸 · 칸 순서 · ★ 낮은 것 먼저로 부르는 쪽이 줄 세움). */
export type ExtraItem = { slot: string; item: KitItem };

export type GrowOptions = {
  /** 늘릴 수 있는 가장 많은 세트 */
  maxSets: number;
  /** 늘릴 수 있는 가장 긴 쉬기(초) */
  maxRest: number;
  /** 걷기 · 조깅 줄(분으로 맞춘 줄 — 쉬기 · 세트를 안 붙임) */
  isFill?: (item: KitItem) => boolean;
  extras: readonly ExtraItem[];
  /** 아래 선(초) — 없으면 lowLine(target) */
  lo?: number;
};

/**
 * 첫걸음 ~ 입문이 목표 분의 아래 선(-20%)에 못 미칠 때 채우는 순서(12/12 탑 결정) — 아래 선에 닿으면 바로 멈춰요.
 * 1) 같은 칸의 다음 후보(★ 낮은 것) 한 줄 더하기 → 2) 쉬기 늘리기(15초씩 · 60초까지) → 3) 세트 더하기(첫걸음 1 · 입문 2까지).
 * 4) 그래도 모자라면 그 시간 그대로(억지로 늘리지 않음 · ⑱ 초보 부담 없게). 어느 단계도 위 선(+20%)을 넘기지 않아요.
 */
export function growLow(source: readonly KitItem[], target: number, byId: ReadonlyMap<string, KitMove>, opts: GrowOptions): KitItem[] {
  const items = source.map((item) => ({ ...item }));
  const lo = opts.lo ?? lowLine(target);
  const hi = target * (1 + TIME_SLACK);
  const total = () => totalSeconds(items, byId);
  const fill = opts.isFill ?? (() => false);
  // 1) 같은 칸 다음 후보.
  for (const extra of opts.extras) {
    if (total() >= lo) break;
    if (items.some((item) => item.move === extra.item.move)) continue;
    if (total() + itemSeconds(extra.item, byId.get(extra.item.move)?.dose) > hi) continue;
    const at = lastIndex(items, (item) => item.slot === extra.slot);
    items.splice(at < 0 ? items.length : at + 1, 0, { ...extra.item });
  }
  // 2) 쉬기(앞 줄부터 돌아가며 15초씩).
  for (let guard = 0, i = 0; opts.maxRest > 0 && total() < lo && guard < 400; guard += 1, i += 1) {
    if (items.every((each) => fill(each) || (each.restSec ?? 0) >= opts.maxRest)) break;
    const item = items[i % items.length];
    if (fill(item) || (item.restSec ?? 0) >= opts.maxRest) continue;
    if (total() + 15 * item.sets > hi) continue;
    item.restSec = (item.restSec ?? 0) + 15;
  }
  // 3) 세트(더했을 때 목표에 가장 가까운 줄 · 같으면 앞 줄).
  for (let guard = 0; total() < lo && guard < 100; guard += 1) {
    const now = total();
    let best = -1;
    let bestGap = Infinity;
    items.forEach((item, i) => {
      if (fill(item) || item.sets >= opts.maxSets) return;
      const one = (itemSeconds(item, byId.get(item.move)?.dose) - SWITCH_SEC) / item.sets;
      if (now + one > hi) return;
      const gap = Math.abs(now + one - target);
      if (gap < bestGap) [best, bestGap] = [i, gap];
    });
    if (best < 0) break;
    items[best].sets += 1;
  }
  return items;
}

/**
 * 블록은 가장 짧아도 3분(⑱-1 탑 결정 · 수준과 상관없이): 채운 뒤에도 잰 시간이 3분(MIN_SECONDS) 아래면
 * 같은 순서로 3분까지만 더 채워요 — 1) 같은 칸 다음 후보 → 2) 쉬기(15초씩 · 60초까지). 세트는 더하지 않고, 위 선(+20%)은 그대로.
 * 그래서 블록의 보이는 분(shownMinutes)은 늘 3분 이상이에요(동작 한 줄의 분은 1 ~ 2분이어도 괜찮음).
 */
export function growToFloor(items: readonly KitItem[], target: number, byId: ReadonlyMap<string, KitMove>, opts: GrowOptions): KitItem[] {
  if (totalSeconds(items, byId) >= MIN_SECONDS) return [...items];
  return growLow(items, target, byId, { ...opts, lo: MIN_SECONDS, maxSets: 0, maxRest: LOW_MAX_REST });
}
