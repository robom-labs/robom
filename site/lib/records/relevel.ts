// 내 기록 다시 보기(⑱-7 → QA W1): 최근 6주 기록 → 10K 환산 · 편한 페이스 · 주간 거리.
// 적어 둔 기록보다 1분 넘게 빠르게 달렸으면 "10K 50분으로 바꿀까요?" 한 번만 묻고, 멋대로 바꾸지 않아요. 느린 쪽으로는 묻지 않아요.
// [지금 그대로]면 6주 동안 다시 안 물어요(그때 물은 것보다 더 빨라지면 다시 물어요).
//  10K 환산: lib/train-connect 의 raceFromRuns 결(3km 넘는 것 · 리겔로 견줘 가장 좋은 하나 → 편한 달리기가 실력으로 잡히지 않게).
import { addDaysIso } from "../dates";
import { equivalentTime } from "../plan-engine/paces";
import { raceFromRuns } from "../train-connect";
import { distOf, limitsOf, minutesText } from "../train-week/settings";
import type { RecordView } from "../train-week/types";
import { kindOf, type DeviceRun } from "./quick";

export const RELEVEL_DAYS = 42;
export const RELEVEL_STORAGE_KEY = "robom:relevel:v1";

type RunIn = Pick<DeviceRun, "date" | "km" | "sec"> & Partial<Pick<DeviceRun, "kind" | "nonstopMin">>;

export type Relevel = {
  /** 6주 안 가장 좋은 달리기 하나(3km 넘는 것). 없으면 null */
  race: { km: number; sec: number; date: string } | null;
  /** 10K 환산(초) */
  tenK: number | null;
  /** 편한 페이스(초/km, 달리기 페이스의 가운데 값) */
  easyPace: number | null;
  /** 6주 평균 주간 달린 거리(km) */
  weeklyKm: number;
  /** 쉬지 않고 이어 달린 가장 긴 분 */
  nonstopMin: number;
  /** 6주 안 기록 수(종류 모두) */
  count: number;
};

/** 6주 안: 오늘 포함 42일(오늘 - 41일 ~ 오늘). */
export const inWindow = (date: string, today: string) => date > addDaysIso(today, -RELEVEL_DAYS) && date <= today;

const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export function relevel(runs: readonly RunIn[], today: string): Relevel {
  const recent = runs.filter((run) => inWindow(run.date, today) && (run.sec > 0 || run.km > 0));
  const running = recent.filter((run) => kindOf(run) === "run" && run.sec > 0);
  const race = raceFromRuns(running, today);
  const paces = running.filter((run) => run.km >= 1).map((run) => run.sec / run.km).filter((pace) => pace >= 150 && pace <= 900);
  const easy = median(paces);
  const weeklyKm = Math.round((running.reduce((sum, run) => sum + run.km, 0) / (RELEVEL_DAYS / 7)) * 10) / 10;
  const nonstopMin = running.reduce((max, run) => Math.max(max, run.nonstopMin ?? Math.floor(run.sec / 60)), 0);
  const base = { easyPace: easy === null ? null : Math.round(easy), weeklyKm, nonstopMin, count: recent.length };
  if (!race) return { race: null, tenK: null, ...base };
  return { race: { km: race.km, sec: race.sec, date: race.date ?? today }, tenK: Math.round(equivalentTime(race.sec, race.km, 10)), ...base };
}

/** to = 물은 기록(분) */
export type RelevelMemory = { askedAt: string; to: number; answer: "yes" | "no" | null };
/** to = 바꿀 기록(분) · race = 그대로 저장할 값 */
export type RecordOffer = { to: number; race: { km: number; sec: number; date: string }; text: string };

/** 물을지 정해요. 거리 기록으로 맞추는 사람만, 적어 둔 기록보다 1분 넘게 빠를 때. 아직 안 적었으면 최근 달리기로 정할지 물어요. */
export function recordOffer(result: Relevel, view: Pick<RecordView, "mode" | "dist" | "distName" | "now" | "fresh">, memory: RelevelMemory | null, today: string): RecordOffer | null {
  if (view.mode !== "rec" || !result.race) return null;
  const { km } = distOf(view.dist);
  const { lo, hi } = limitsOf(view.dist);
  const same = Math.abs(result.race.km - km) < 0.06;
  const sec = same ? result.race.sec : Math.round(equivalentTime(result.race.sec, result.race.km, km));
  const to = Math.floor(sec / 60);
  if (to < lo || to > hi || (!view.fresh && to >= view.now)) return null;
  if (memory && memory.answer !== "yes" && inWindow(memory.askedAt, today) && to >= memory.to) return null;
  return { to, race: { km, sec, date: result.race.date }, text: `${view.distName} ${minutesText(to)}으로 ${view.fresh ? "정할까요?" : "바꿀까요?"}` };
}

/** 보였으면(대답 없이 닫아도) 적어 둬요. */
export const markAsked = (offer: Pick<RecordOffer, "to">, today: string, answer: RelevelMemory["answer"] = null): RelevelMemory => ({ askedAt: today, to: offer.to, answer });

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function readRelevelMemory(store: Store | null = browserStore()): RelevelMemory | null {
  try {
    const raw = JSON.parse(store?.getItem(RELEVEL_STORAGE_KEY) ?? "null") as Partial<RelevelMemory> | null;
    if (!raw || typeof raw.askedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.askedAt) || typeof raw.to !== "number" || !(raw.to > 8)) return null; // 8까지는 옛 수준 번호
    return { askedAt: raw.askedAt, to: raw.to, answer: raw.answer === "yes" || raw.answer === "no" ? raw.answer : null };
  } catch {
    return null;
  }
}

export function saveRelevelMemory(memory: RelevelMemory, store: Store | null = browserStore()) {
  try {
    store?.setItem(RELEVEL_STORAGE_KEY, JSON.stringify(memory));
    return !!store;
  } catch {
    return false;
  }
}
