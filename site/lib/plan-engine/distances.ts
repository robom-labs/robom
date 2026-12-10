// 거리 8칸(3K · 5K · 10K · 15K · 20K · 하프 · 풀 · 직접 1~100km)과 목표 시간 띠(MASTER_PLAN_V2 3-5 표).
// 지금 엔진의 4칸 표(PEAK_KM · LONG_CAP · TAPER · WEEK_RANGE · GOAL_RANGE)를 거리(km)로 계산하는 함수로 바꿨다(⑥-2).
import { HALF_KM, MARATHON_KM, equivalentTime } from "./paces";
import type { LevelIndex } from "./levels";

export type DistKey = "3k" | "5k" | "10k" | "15k" | "20k" | "half" | "full" | "custom";
export type DistSlot = { key: DistKey; name: string; km: number };

export const DIST_SLOTS: readonly DistSlot[] = [
  { key: "3k", name: "3K", km: 3 },
  { key: "5k", name: "5K", km: 5 },
  { key: "10k", name: "10K", km: 10 },
  { key: "15k", name: "15K", km: 15 },
  { key: "20k", name: "20K", km: 20 },
  { key: "half", name: "하프", km: HALF_KM },
  { key: "full", name: "풀", km: MARATHON_KM },
  { key: "custom", name: "직접", km: 0 },
];
export const CUSTOM_KM = { min: 1, max: 100 } as const;

/** km → 이름 있는 칸(소수점 오차 0.01km 안). 없으면 null(직접). */
export function slotOf(km: number): DistSlot | null {
  return DIST_SLOTS.find((slot) => slot.key !== "custom" && Math.abs(slot.km - km) < 0.01) ?? null;
}
/** 화면에 쓰는 거리 이름: 이름 있는 칸이면 그 이름, 아니면 "12.5km". */
export function distName(km: number) {
  const slot = slotOf(km);
  if (slot) return slot.name;
  return `${Math.round(km * 10) / 10}km`;
}
export const isValidKm = (km: number) => Number.isFinite(km) && km >= CUSTOM_KM.min && km <= CUSTOM_KM.max;

// ── 목표 시간 띠 ──
type Band = { min: number; max: number };
const NAMED_BAND: Partial<Record<DistKey, Band>> = {
  "3k": { min: 9 * 60, max: 30 * 60 },
  "5k": { min: 14 * 60, max: 60 * 60 },
  "10k": { min: 28 * 60, max: 100 * 60 },
  "15k": { min: 45 * 60, max: 150 * 60 },
  "20k": { min: 60 * 60, max: 200 * 60 },
  half: { min: 62 * 60, max: 210 * 60 },
  full: { min: 130 * 60, max: 420 * 60 },
};
const FOUR_HOURS = 4 * 3600;

/** 한 칸(초): 5km 까지 15초 · 10km 까지 30초 · 그 위 1분(4시간 넘으면 5분). */
export function bandStep(km: number, sec: number) {
  if (km <= 5 + 1e-9) return 15;
  if (km <= 10 + 1e-9) return 30;
  return sec < FOUR_HOURS ? 60 : 300;
}

/** 거리 km 의 목표 시간 띠(초). 이름 있는 거리는 표 그대로, 직접 거리는 10K 띠(28:00 ~ 10분/km)를 환산. */
export function goalBand(km: number): Band {
  const slot = slotOf(km);
  const named = slot ? NAMED_BAND[slot.key] : undefined;
  if (named) return named;
  const rawMin = equivalentTime(28 * 60, 10, km);
  const rawMax = km * (km > MARATHON_KM ? 720 : 600);
  const step = bandStep(km, rawMin);
  const min = Math.ceil(rawMin / step) * step;
  const maxStep = bandStep(km, rawMax);
  return { min, max: Math.max(min + maxStep, Math.floor(rawMax / maxStep) * maxStep) };
}

/** 띠의 모든 칸(초) — 화면의 띠 · 전수 검사가 쓴다. 풀은 4시간 안쪽 1분 · 그 뒤 5분. */
export function bandValues(km: number): number[] {
  const { min, max } = goalBand(km);
  const out: number[] = [];
  let at = min;
  while (at <= max) {
    out.push(at);
    const step = bandStep(km, at);
    // 4시간에서 5분 칸으로 넘어갈 때 5분 경계에 맞춘다.
    at = step === 300 ? Math.floor(at / 300) * 300 + 300 : at + step;
  }
  return out;
}

/** 띠 안의 가장 가까운 칸으로. */
export function snapGoal(km: number, sec: number) {
  const values = bandValues(km);
  return values.reduce((best, value) => (Math.abs(value - sec) < Math.abs(best - sec) ? value : best), values[0]);
}
export function inBand(km: number, sec: number) {
  const { min, max } = goalBand(km);
  return sec >= min && sec <= max;
}

// ── 플랜 길이 · 거리 ──
export type WeekRange = { min: number; from: number; to: number };
const WEEK_TABLE: readonly [number, WeekRange][] = [
  [3, { min: 3, from: 4, to: 8 }],
  [5, { min: 4, from: 6, to: 10 }],
  [10, { min: 6, from: 8, to: 12 }],
  [15, { min: 6, from: 9, to: 14 }],
  [HALF_KM, { min: 6, from: 10, to: 16 }],
  [30, { min: 8, from: 12, to: 18 }],
  [MARATHON_KM, { min: 12, from: 14, to: 20 }],
  [Infinity, { min: 14, from: 16, to: 24 }],
];
/** 거리마다 플랜 길이(주): 최소 · 알맞은 범위. */
export function weekRange(km: number): WeekRange {
  return WEEK_TABLE.find(([upTo]) => km <= upTo + 0.01)![1];
}
export const MAX_WEEKS = 24;

/** 수준별 가장 많이 달리는 주의 거리(km, 주 4번 기준). 5K · 10K · 하프 · 풀 네 점 사이를 log(km)로 잇는다. */
const PEAK_ANCHORS: readonly [number, readonly number[]][] = [
  [5, [15, 20, 28, 40, 50, 65]],
  [10, [20, 26, 33, 48, 60, 80]],
  [HALF_KM, [24, 32, 42, 55, 68, 90]],
  [MARATHON_KM, [34, 44, 56, 72, 85, 110]],
];
export function peakKm(km: number, level: LevelIndex) {
  const first = PEAK_ANCHORS[0];
  const last = PEAK_ANCHORS[PEAK_ANCHORS.length - 1];
  if (km <= first[0]) return first[1][level] * Math.max(0.75, Math.pow(km / first[0], 0.3));
  if (km >= last[0]) return Math.min(160, last[1][level] * (1 + 0.3 * Math.log2(km / last[0])));
  const upper = PEAK_ANCHORS.findIndex(([at]) => at >= km);
  const [k0, v0] = PEAK_ANCHORS[upper - 1];
  const [k1, v1] = PEAK_ANCHORS[upper];
  const t = Math.log(km / k0) / Math.log(k1 / k0);
  return v0[level] + (v1[level] - v0[level]) * t;
}

/** 롱런 가장 길게(km). 5K 10 · 10K 16 · 하프 19 · 풀 32, 그 위는 45km 까지. */
export function longCapKm(km: number) {
  if (km <= 3) return 8;
  if (km <= 5) return 8 + (km - 3);
  if (km <= 10) return 10 + (km - 5) * 1.2;
  if (km <= HALF_KM) return 16 + ((km - 10) / (HALF_KM - 10)) * 3;
  if (km <= MARATHON_KM) return 19 + ((km - HALF_KM) / (MARATHON_KM - HALF_KM)) * 13;
  return Math.min(45, 32 + (km - MARATHON_KM) * 0.25);
}
/** 롱런 가장 오래(분): 입문 · 초급 2시간 반 · 그 위 3시간 · 풀 넘는 거리는 3시간 반. */
export function longCapMin(km: number, level: LevelIndex) {
  if (km > MARATHON_KM) return 210;
  return level <= 1 ? 150 : 180;
}
/** 마지막 줄이기 주들(가장 많은 주 대비). */
export function taperRatios(km: number): readonly number[] {
  return km > HALF_KM + 0.01 ? [0.8, 0.6, 0.4] : [0.75, 0.5];
}
