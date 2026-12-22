// 훈련 화면 설정(이 기기에만): 기록 방식 · 목표 · 주 몇 번 · 오늘 시간 · 준비 운동과 마무리 · 오늘 무엇을 할지.
// "지금 기록"은 여기 두지 않아요 — 도구 · 플랜과 같이 쓰는 내 값(robom:me:v1 의 최근 기록) 하나예요.
import type { FitLevel } from "../blocks/types";
import type { MeValues } from "../me-values";
import { equivalentTime, paceSetFor10k, paceSetFromRace, type PaceSet } from "../plan-engine/paces";
import type { DistKey, RecordView, Side } from "./types";

export const TRAIN_WEEK_KEY = "robom:train-week:v1";
export const TRAIN_WEEK_EVENT = "robom:train-week";

export const DISTS: readonly { key: DistKey; name: string; km: number; min: number }[] = [
  { key: "5k", name: "5K", km: 5, min: 25 },
  { key: "10k", name: "10K", km: 10, min: 52 },
  { key: "half", name: "하프", km: 21.0975, min: 115 },
  { key: "full", name: "풀코스", km: 42.195, min: 240 },
];
export const distOf = (key: DistKey) => DISTS.find((item) => item.key === key) ?? DISTS[1];
/** 한 번에 달리는 분(기록 대신). */
export const RUN_STEPS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60] as const;
export const MENU_MIN = 20;
export const MENU_MAX = 120;
export const CARE_STEPS = [0, 3, 5, 10] as const;
export const GYM_STEPS = [10, 15, 20] as const;
export const WEEK_MIN = 2;
export const WEEK_MAX = 6;

export type Settings = {
  v: 1;
  mode: "rec" | "min";
  dist: DistKey;
  /** 거리마다 목표(분). 없는 거리는 기본 목표, null 은 목표 없음 */
  goals: Partial<Record<DistKey, number | null>>;
  run: number;
  goalRun: number | null;
  perWeek: number;
  runMin: number;
  gymMin: 10 | 15 | 20;
  care: boolean;
  warm: number;
  cool: number;
  /** 오늘 고른 쪽(날이 바뀌면 잊어요) */
  pick: { date: string; side: Side } | null;
  /** 오늘 프로그램 러닝을 폰에서 뺀 날 */
  skip: string | null;
  /** 오늘 프로그램 근력을 폰에서 뺀 날 */
  skipGym: string | null;
  programGym: boolean;
  /** 기록을 한 번이라도 정했나 */
  set: boolean;
  /** 내가 만든 러닝(시안 2판 TrainE 「훈련 만들기」, 이 기기에만 · 20개까지) */
  mine: readonly MyRun[];
};

/** 내가 만든 러닝: 구간(질주 · 회복 · 이지런 · 템포런, 거리 m 또는 초) 줄 × 반복. */
export type MyPartKind = "fast" | "rest" | "easy" | "tempo";
export type MyPart = { kind: MyPartKind; m?: number; sec?: number };
export type MyRun = { id: string; name: string; parts: readonly MyPart[]; reps: number };
export const MY_PART_KINDS: readonly MyPartKind[] = ["fast", "rest", "easy", "tempo"];
export const MY_PART_NAME: Record<MyPartKind, string> = { fast: "질주", rest: "회복", easy: "이지런", tempo: "템포런" };
const cleanPart = (value: unknown): MyPart | null => {
  const part = value as Partial<MyPart> | null;
  if (!part || !MY_PART_KINDS.includes(part.kind as MyPartKind)) return null;
  const m = typeof part.m === "number" && part.m >= 50 && part.m <= 42_195 ? Math.round(part.m) : undefined;
  const sec = typeof part.sec === "number" && part.sec >= 10 && part.sec <= 4 * 3600 ? Math.round(part.sec) : undefined;
  if (!m === !sec) return null;
  return { kind: part.kind as MyPartKind, ...(m ? { m } : { sec }) };
};
export function cleanMine(value: unknown): MyRun[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: Partial<MyRun> | null) => {
    if (!item || typeof item.id !== "string" || typeof item.name !== "string" || !Array.isArray(item.parts)) return [];
    const parts = item.parts.map(cleanPart).filter((part): part is MyPart => part !== null).slice(0, 8);
    const reps = typeof item.reps === "number" && item.reps >= 1 && item.reps <= 30 ? Math.round(item.reps) : 1;
    return parts.length ? [{ id: item.id.slice(0, 40), name: item.name.trim().slice(0, 30) || "내 훈련", parts, reps }] : [];
  }).slice(0, 20);
}

export const START: Settings = {
  v: 1, mode: "rec", dist: "10k", goals: {}, run: 10, goalRun: 30, perWeek: 3, runMin: 30, gymMin: 10,
  care: true, warm: 5, cool: 5, pick: null, skip: null, skipGym: null, programGym: true, set: false, mine: [],
};

const num = (value: unknown, lo: number, hi: number, or: number) => (typeof value === "number" && Number.isFinite(value) && value >= lo && value <= hi ? Math.round(value) : or);
const one = <T,>(value: unknown, list: readonly T[], or: T): T => (list.includes(value as T) ? (value as T) : or);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** 저장된 글자 → 설정. 틀린 칸만 처음 값으로. */
export function parseSettings(raw: string | null | undefined): Settings {
  if (!raw) return START;
  try {
    const data = JSON.parse(raw) as Partial<Settings> | null;
    if (!data || data.v !== 1) return START;
    const goals: Settings["goals"] = {};
    for (const { key } of DISTS) {
      const value = data.goals?.[key];
      if (value === null) goals[key] = null;
      else if (typeof value === "number" && value > 0 && value < 1000) goals[key] = Math.round(value);
    }
    const pick = data.pick && isDate(data.pick.date) && (data.pick.side === "mine" || data.pick.side === "program") ? { date: data.pick.date, side: data.pick.side } : null;
    return {
      v: 1,
      mode: data.mode === "min" ? "min" : "rec",
      dist: one(data.dist, DISTS.map((item) => item.key), START.dist),
      goals,
      run: one(data.run, RUN_STEPS as readonly number[], START.run),
      goalRun: data.goalRun === null ? null : one(data.goalRun, RUN_STEPS as readonly number[], 30),
      perWeek: num(data.perWeek, WEEK_MIN, WEEK_MAX, START.perWeek),
      runMin: num(data.runMin, MENU_MIN, MENU_MAX, START.runMin),
      gymMin: one(data.gymMin, GYM_STEPS, START.gymMin),
      care: data.care !== false,
      warm: one(data.warm, CARE_STEPS as readonly number[], START.warm),
      cool: one(data.cool, CARE_STEPS as readonly number[], START.cool),
      pick,
      skip: isDate(data.skip) ? data.skip : null,
      skipGym: isDate(data.skipGym) ? data.skipGym : null,
      programGym: data.programGym !== false,
      set: data.set === true,
      mine: cleanMine(data.mine),
    };
  } catch {
    return START;
  }
}

let memory: string | null = null;
const raw = () => {
  if (memory !== null) return memory;
  try { return typeof window === "undefined" ? "" : window.localStorage.getItem(TRAIN_WEEK_KEY) ?? ""; } catch { return ""; }
};
export const readSettingsRaw = raw;
export const readSettings = () => parseSettings(raw());
/** 저장. 브라우저 저장이 안 되면 false(이번 화면에서는 바뀐 값을 씀). */
export function saveSettings(patch: Partial<Settings>): boolean {
  const next = JSON.stringify({ ...readSettings(), ...patch, v: 1 });
  let ok = true;
  try { window.localStorage.setItem(TRAIN_WEEK_KEY, next); memory = null; } catch { ok = false; memory = next; }
  window.dispatchEvent(new Event(TRAIN_WEEK_EVENT));
  return ok;
}
export function subscribeSettings(callback: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === TRAIN_WEEK_KEY) callback(); };
  window.addEventListener(TRAIN_WEEK_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(TRAIN_WEEK_EVENT, callback); window.removeEventListener("storage", onStorage); };
}

// ── 기록 ──
/** 분 → "52분" · "1시간 55분". */
export function minutesText(min: number) {
  const value = Math.round(min);
  if (value < 60) return `${value}분`;
  const h = Math.floor(value / 60);
  return value % 60 ? `${h}시간 ${value % 60}분` : `${h}시간`;
}

/** 그 거리의 지금 기록(분). 같은 거리로 적은 기록은 "52분대"처럼 초를 버리고, 다른 거리는 환산해요. */
export function nowMinutes(me: MeValues, dist: DistKey): number | null {
  if (!me.race) return null;
  const { km } = distOf(dist);
  if (Math.abs(me.race.km - km) < 0.06) return Math.floor(me.race.sec / 60);
  return Math.round(equivalentTime(me.race.sec, me.race.km, km) / 60);
}
export const limitsOf = (dist: DistKey) => ({ lo: Math.round(distOf(dist).min * 0.55), hi: Math.round(distOf(dist).min * 1.7) });
export const defaultGoal = (now: number) => Math.round(now * 0.93);

export function recordView(settings: Settings, me: MeValues): RecordView {
  const dist = distOf(settings.dist);
  const fresh = !me.race && !settings.set;
  if (settings.mode === "min") {
    const { run: now, goalRun } = settings;
    const goal = goalRun != null && goalRun > now ? goalRun : null;
    const nextGoal = RUN_STEPS.find((step) => step >= Math.max(30, now + 10)) ?? RUN_STEPS[RUN_STEPS.length - 1];
    return {
      passed: goal == null && goalRun != null && now < RUN_STEPS[RUN_STEPS.length - 1], nextGoal, nextGoalText: minutesText(nextGoal),
      mode: "min", dist: dist.key, distName: dist.name, now, goal, nowText: minutesText(now), goalText: goal == null ? "" : minutesText(goal),
      gapText: goal == null ? "" : `${goal - now}분 남음`, mid: null, midText: "", perWeek: settings.perWeek, fresh,
      canNowDown: now > RUN_STEPS[0], canNowUp: now < RUN_STEPS[RUN_STEPS.length - 1],
      canGoalDown: goal != null && RUN_STEPS.some((step) => step > now && step < goal), canGoalUp: goal != null && goal < RUN_STEPS[RUN_STEPS.length - 1],
    };
  }
  const { lo, hi } = limitsOf(dist.key);
  const now = nowMinutes(me, dist.key) ?? dist.min;
  const saved = settings.goals[dist.key];
  const wanted = saved === undefined ? defaultGoal(now) : saved;
  const goal = wanted != null && wanted < now ? wanted : null;
  const far = goal != null && goal < now * 0.92;
  const mid = far ? Math.round(now * 0.96) : null;
  const nextGoal = Math.round(now * 0.96);
  return {
    passed: goal == null && typeof saved === "number", nextGoal, nextGoalText: minutesText(nextGoal),
    mode: "rec", dist: dist.key, distName: dist.name, now, goal, nowText: minutesText(now), goalText: goal == null ? "" : minutesText(goal),
    gapText: goal == null ? "" : `${minutesText(now - goal)} 남음`, mid, midText: mid == null ? "" : minutesText(mid), perWeek: settings.perWeek, fresh,
    canNowDown: now > lo, canNowUp: now < hi, canGoalDown: goal != null && goal > Math.round(lo * 0.9), canGoalUp: goal != null && goal < now - 1,
  };
}

// ── 실력(훈련을 맞추는 값) ──
export type Show = { unit: "km" | "mile"; pace: "per" | "speed" };
export type Ability = {
  rec: boolean;
  /** 1 = 한 번에 3분까지 · 2 = 20분까지 · 3 = 그 위(기록이 있으면 늘 3) */
  cls: 1 | 2 | 3;
  /** 한 번에 달리는 분 */
  run: number;
  paces: PaceSet;
  /** 훈련 90 의 여섯 칸 가운데 내 자리 */
  shelf: 0 | 1 | 2 | 3 | 4 | 5;
  level: FitLevel;
  perWeek: number;
  record: { km: number; sec: number } | null;
  goalSec: number | null;
  /** 설정 › 표시에서 고른 거리 단위 · 페이스 꼴(없으면 km · 1km당) */
  show?: Show;
};

const shelfOf = (min10k: number): Ability["shelf"] => (min10k >= 70 ? 0 : min10k >= 60 ? 1 : min10k >= 50 ? 2 : min10k >= 43 ? 3 : min10k >= 38 ? 4 : 5);

export function abilityOf(settings: Settings, me: MeValues, show?: Show): Ability {
  const view = recordView(settings, me);
  if (view.mode === "min") {
    const cls = view.now <= 3 ? 1 : view.now <= 20 ? 2 : 3;
    return { rec: false, cls, run: view.now, paces: paceSetFor10k((cls === 1 ? 95 : cls === 2 ? 85 : 75) * 60), shelf: view.now >= 30 ? 1 : 0, level: (cls - 1) as FitLevel, perWeek: view.perWeek, record: null, goalSec: null, show };
  }
  const { km } = distOf(view.dist);
  const exact = me.race && Math.abs(me.race.km - km) < 0.06 ? me.race.sec : view.now * 60;
  const goalSec = view.goal == null ? null : view.goal * 60;
  const shelf = shelfOf(equivalentTime(exact, km, 10) / 60);
  return { rec: true, cls: 3, run: 60, paces: paceSetFromRace(km, exact, (goalSec ?? exact) / km), shelf, level: (shelf + 3) as FitLevel, perWeek: view.perWeek, record: { km, sec: exact }, goalSec, show };
}
