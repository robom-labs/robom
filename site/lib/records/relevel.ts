// 내 수준 다시 계산(⑱-7): 최근 6주 기록 → 10K 환산 · 편한 페이스 · 주간 거리 → 수준(FitLevel 0~8).
// 지금 수준과 다르면 "○○로 올릴까요?" 한 번만 묻고, 멋대로 바꾸지 않아요. 안 고르고 닫았거나 [아니요]면 6주 동안 다시 안 물어요.
//  10K 환산: lib/train-connect 의 raceFromRuns 결(3km 넘는 것 · 리겔로 견줘 가장 좋은 하나 → 편한 달리기가 실력으로 잡히지 않게).
//  첫걸음(기록에 3km 넘는 쓸 만한 달리기가 없을 때): 쉬지 않고 이어 달린 가장 긴 분 → 30분+ 입문 · 10분+ 첫걸음 3 · 1분+ 첫걸음 2 · 그 밖 첫걸음 1.
//  내리기는 조심: 가장 좋은 기록이 지금보다 2단계 넘게 낮을 때만 한 단계 내리자고 물어요(쉬는 6주가 실력으로 잡히지 않게).
import { FIT_LEVEL_NAME, type FitLevel } from "../blocks/types";
import { addDaysIso } from "../dates";
import { levelFromRecord } from "../plan-engine/levels";
import { equivalentTime } from "../plan-engine/paces";
import { raceFromRuns } from "../train-connect";
import { kindOf, type DeviceRun } from "./quick";

export const RELEVEL_DAYS = 42;
export const RELEVEL_STORAGE_KEY = "robom:relevel:v1";

type RunIn = Pick<DeviceRun, "date" | "km" | "sec"> & Partial<Pick<DeviceRun, "kind" | "nonstopMin">>;

export type Relevel = {
  /** 계산한 수준. 6주 안에 기록이 없으면 null */
  level: FitLevel | null;
  /** race = 10K 환산 · nonstop = 이어 달린 분 */
  basis: "race" | "nonstop" | null;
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

export function firstStepLevel(nonstopMin: number): FitLevel {
  return nonstopMin >= 30 ? 3 : nonstopMin >= 10 ? 2 : nonstopMin >= 1 ? 1 : 0;
}

export function relevel(runs: readonly RunIn[], today: string): Relevel {
  const recent = runs.filter((run) => inWindow(run.date, today) && (run.sec > 0 || run.km > 0));
  const running = recent.filter((run) => kindOf(run) === "run" && run.sec > 0);
  const race = raceFromRuns(running, today);
  const paces = running.filter((run) => run.km >= 1).map((run) => run.sec / run.km).filter((pace) => pace >= 150 && pace <= 900);
  const easy = median(paces);
  const weeklyKm = Math.round((running.reduce((sum, run) => sum + run.km, 0) / (RELEVEL_DAYS / 7)) * 10) / 10;
  const nonstopMin = running.reduce((max, run) => Math.max(max, run.nonstopMin ?? Math.floor(run.sec / 60)), 0);
  const base = { easyPace: easy === null ? null : Math.round(easy), weeklyKm, nonstopMin, count: recent.length };
  if (!recent.length) return { level: null, basis: null, race: null, tenK: null, ...base };
  if (race) {
    const level = (levelFromRecord(race.km, race.sec) + 3) as FitLevel;
    return { level, basis: "race", race: { km: race.km, sec: race.sec, date: race.date ?? today }, tenK: Math.round(equivalentTime(race.sec, race.km, 10)), ...base };
  }
  return { level: firstStepLevel(nonstopMin), basis: "nonstop", race: null, tenK: null, ...base };
}

export type RelevelMemory = { askedAt: string; to: FitLevel; answer: "yes" | "no" | null };
export type RelevelOffer = { to: FitLevel; up: boolean; text: string };

/** 받침이 있으면(ㄹ 빼고) "으로". */
const ro = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "로";
  const tail = code % 28;
  return tail === 0 || tail === 8 ? "로" : "으로";
};

/**
 * 물을지 정해요. 계산 수준이 지금과 같거나, 6주 안에 이미 물었고 [네]가 아니었으면 null.
 * 지금이 입문(3)보다 위인데 쓸 만한 달리기(10K 환산)가 없으면 묻지 않아요(걷기만 한 6주로 내리지 않게).
 */
export function relevelOffer(result: Relevel, current: FitLevel, memory: RelevelMemory | null, today: string): RelevelOffer | null {
  if (result.level === null || result.level === current) return null;
  if (memory && memory.answer !== "yes" && inWindow(memory.askedAt, today)) return null;
  if (result.basis === "nonstop" && current > 3) return null;
  let to = result.level;
  if (to < current) {
    if (current - to < 2) return null;
    to = (current - 1) as FitLevel;
  }
  const name = FIT_LEVEL_NAME[to];
  const up = to > current;
  return { to, up, text: up ? `${name}${ro(name)} 올릴까요?` : `${name}${ro(name)} 맞출까요?` };
}

/** 보였으면(대답 없이 닫아도) 적어 둬요. */
export const markAsked = (offer: RelevelOffer, today: string, answer: RelevelMemory["answer"] = null): RelevelMemory => ({ askedAt: today, to: offer.to, answer });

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
    if (!raw || typeof raw.askedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.askedAt) || typeof raw.to !== "number" || raw.to < 0 || raw.to > 8) return null;
    return { askedAt: raw.askedAt, to: raw.to as FitLevel, answer: raw.answer === "yes" || raw.answer === "no" ? raw.answer : null };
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
