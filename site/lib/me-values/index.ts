// "내 값"(MASTER_PLAN_V2 ⑥-4) — 한 번 넣은 최근 기록 · 최대심박 · 안정심박 · 몸무게 · 나이를 모든 도구 · 플랜 · 훈련이 같이 쓴다.
// 기기(localStorage `robom:me:v1`)가 먼저고, 회원 프로필 값이 있으면 빈 칸만 채운다. 전부 서버 없이 계산.
import { isFitLevel, type FitLevel } from "@/lib/blocks/types";
import { tanakaMaxHr } from "@/lib/insights/zones";
import { paceSetFromRace, vdotOf, type PaceSet } from "@/lib/plan-engine/paces";

export const ME_STORAGE_KEY = "robom:me:v1";

export type MeRace = { km: number; sec: number; /** 달린 날(YYYY-MM-DD). 없어도 됨. */ date?: string };
/** 거리별 최고 기록(시안 2판 LogB): 직접 넣은 것만 여기에. 기록에서 나온 값은 lib/records/best 가 그때그때 센다. */
export const BEST_KM = { k5: 5, k10: 10, half: 21.0975, full: 42.195 } as const;
export type BestKey = keyof typeof BEST_KM;
export type MeBest = { sec: number; /** 넣은 날(YYYY-MM-DD) */ date: string };
export type MeValues = {
  race?: MeRace;
  bests?: Partial<Record<BestKey, MeBest>>;
  hrMax?: number;
  hrRest?: number;
  weightKg?: number;
  age?: number;
  /** 내 수준 9단계(⑱-1 · ⑱-2, 0~8). 수준 칩으로 고르거나 기록 화면 "○○로 올릴까요?" [네]로 정해요. 없으면 기록으로 정해요. */
  fitLevel?: FitLevel;
};

/** 받는 범위(밖이면 그 칸만 버린다). */
export const ME_RANGE = {
  km: [1, 100],
  /** 페이스(초/km) 2:00~15:00 */
  pace: [120, 900],
  hrMax: [120, 230],
  hrRest: [30, 110],
  weightKg: [30, 200],
  age: [10, 90],
} as const;

const within = (value: unknown, [lo, hi]: readonly [number, number]): value is number => typeof value === "number" && Number.isFinite(value) && value >= lo && value <= hi;

/** 아무 값이나 받아 올바른 칸만 남긴다. */
export function cleanMe(input: unknown): MeValues {
  if (!input || typeof input !== "object") return {};
  const raw = input as Record<string, unknown>;
  const out: MeValues = {};
  const race = raw.race as Record<string, unknown> | undefined;
  if (race && within(race.km, ME_RANGE.km) && typeof race.sec === "number" && race.sec > 0 && within(race.sec / race.km, ME_RANGE.pace)) {
    out.race = { km: race.km, sec: Math.round(race.sec) };
    if (typeof race.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(race.date)) out.race.date = race.date;
  }
  if (raw.bests && typeof raw.bests === "object") {
    const bests: NonNullable<MeValues["bests"]> = {};
    for (const key of Object.keys(BEST_KM) as BestKey[]) {
      const best = (raw.bests as Record<string, unknown>)[key] as Record<string, unknown> | undefined;
      if (best && typeof best.sec === "number" && within(best.sec / BEST_KM[key], ME_RANGE.pace) && typeof best.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(best.date)) bests[key] = { sec: Math.round(best.sec), date: best.date };
    }
    if (Object.keys(bests).length) out.bests = bests;
  }
  if (within(raw.hrMax, ME_RANGE.hrMax)) out.hrMax = Math.round(raw.hrMax);
  if (within(raw.hrRest, ME_RANGE.hrRest)) out.hrRest = Math.round(raw.hrRest);
  if (out.hrMax != null && out.hrRest != null && out.hrRest >= out.hrMax) delete out.hrRest;
  if (within(raw.weightKg, ME_RANGE.weightKg)) out.weightKg = Math.round(raw.weightKg * 10) / 10;
  if (within(raw.age, ME_RANGE.age)) out.age = Math.round(raw.age);
  if (isFitLevel(raw.fitLevel)) out.fitLevel = raw.fitLevel;
  return out;
}

export function parseMe(raw: string | null | undefined): MeValues {
  if (!raw) return {};
  try { return cleanMe(JSON.parse(raw)); } catch { return {}; }
}

/** 기기 값이 먼저. 프로필은 빈 칸만 채운다. */
export function mergeMe(device: MeValues, profile: MeValues | null | undefined): MeValues {
  return cleanMe({ ...(profile ?? {}), ...device });
}

// ── 기기 저장(브라우저에서만) ──
const EVENT = "robom:me";
const FORGET_EVENT = "robom:forget";
let memory: string | null = null;

export function readMe(): MeValues {
  if (memory !== null) return parseMe(memory);
  if (typeof window === "undefined") return {};
  try { return parseMe(window.localStorage.getItem(ME_STORAGE_KEY)); } catch { return {}; }
}

/** 저장한다. 브라우저 저장에 실패하면 false(이번 화면에서는 바뀐 값을 쓴다). */
export function saveMe(values: MeValues): boolean {
  const raw = JSON.stringify(cleanMe(values));
  let ok = true;
  try { window.localStorage.setItem(ME_STORAGE_KEY, raw); memory = null; } catch { ok = false; memory = raw; }
  window.dispatchEvent(new Event(EVENT));
  return ok;
}

export function subscribeMe(onChange: () => void) {
  // 로그아웃(lib/auth/session forgetThisBrowser → "robom:forget"): 저장을 지운 뒤 이 화면 메모리 값도 비우고 다시 읽는다.
  const onForget = () => { memory = null; onChange(); };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(FORGET_EVENT, onForget);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); window.removeEventListener(FORGET_EVENT, onForget); };
}

// ── 내 값에서 나오는 것 ──
/** 최근 기록의 VDOT. 기록이 없으면 null. */
export const meVdot = (me: MeValues) => (me.race ? vdotOf(me.race.km, me.race.sec) : null);
/** 내 훈련 페이스 한 벌. 기록이 없으면 null(화면은 범위만 보인다). */
export const mePaces = (me: MeValues): PaceSet | null => (me.race ? paceSetFromRace(me.race.km, me.race.sec) : null);
/** 최대심박: 직접 넣은 값 → 없으면 나이로(208 − 0.7 × 나이). */
export const meHrMax = (me: MeValues) => me.hrMax ?? (me.age != null ? Math.round(tanakaMaxHr(me.age)) : null);
/** 빈 칸 이름(도구가 "이 값이 필요해요" 한 줄을 고를 때). */
export function meMissing(me: MeValues, need: readonly (keyof MeValues)[]) {
  return need.filter((key) => (key === "hrMax" ? meHrMax(me) == null : me[key] == null));
}
