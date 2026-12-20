// 완주 날(⑱-2 끝): 5K · 10K 첫 완주의 마지막 날은 거리로 정하는 회차예요.
// 전 주 80% 검사 → 한 번 묻기 · 못 채운 날은 "여기까지" 도장 · [다음 주 다시] · 대회 날에 주 수 맞추기. "실패" 글은 없어요.
import { dayNumber, weekSunday } from "../dates";
import type { PaceSet } from "../plan-engine/paces";
import { fitStats, fitToTime } from "./fit";
import { FINISH_START, programWeeks, type FinishState, type Program } from "./program";

// ── 도장 id(러닝 여권) — 도장 사다리 자료가 아직 코드에 없어 id 만 내보내요 ──
export const STAMP_IDS = { first5k: "first-5k", first10k: "first-10k", thisFar: "this-far" } as const;
export type FinishStamp = (typeof STAMP_IDS)[keyof typeof STAMP_IDS];
const STAMP_BY_KM: Record<number, FinishStamp> = { 5: STAMP_IDS.first5k, 10: STAMP_IDS.first10k };

// ── 전 주 기준(80%) ──
export const READY_SHARE = 0.8;
/** 거리 기록이 없을 때 시간 기준(걷기 섞어도 이어 간 분): 5K 30분 · 10K 60분. */
export const READY_MIN: Record<number, number> = { 5: 30, 10: 60 };
export type FinishChoice = "moreWeek" | "walkrunFinish" | "justTry";
export const FINISH_CHOICES: readonly { id: FinishChoice; label: string }[] = [
  { id: "moreWeek", label: "한 주 더" },
  { id: "walkrunFinish", label: "걷고 뛰며 완주" },
  { id: "justTry", label: "그냥 해 보기" },
];

export type FinishCheck = { ready: boolean; needKm: number; needMin: number; ask: FinishChoice[] | null };

/** 전 주 가장 긴 회차(거리 km, 없으면 분)가 목표의 80%쯤인가. 못 왔으면 물을 고르기 셋. */
export function finishCheck(goalKm: number, longest: { km?: number | null; min?: number | null }): FinishCheck {
  const needKm = Math.round(goalKm * READY_SHARE * 10) / 10;
  const needMin = READY_MIN[goalKm] ?? Math.round(goalKm * 6);
  const ready = longest.km != null ? longest.km >= needKm - 1e-9 : longest.min != null ? longest.min >= needMin : false;
  return { ready, needKm, needMin, ask: ready ? null : FINISH_CHOICES.map((choice) => choice.id) };
}

/** 한 번만 물어요(무엇을 골라도 표시 없음). */
export const shouldAsk = (state: FinishState, check: FinishCheck) => !check.ready && !state.asked;

export function applyFinishChoice(state: FinishState, choice: FinishChoice): FinishState {
  if (choice === "moreWeek") return { ...state, asked: true, extraWeeks: state.extraWeeks + 1 };
  if (choice === "walkrunFinish") return { ...state, asked: true, style: "walkrun" };
  return { ...state, asked: true };
}

/** 계획대로라면 완주 전 주 가장 긴 회차(거리 · 분). 기록이 없을 때 finishCheck 에 넣어요. */
export function plannedLongest(program: Program, perWeek: 2 | 3, paces?: PaceSet | null, state?: FinishState | null): { km: number; min: number } {
  const weeks = programWeeks(program, perWeek, state);
  const at = weeks.findIndex((week) => week.some((spec) => spec.goalKm != null));
  const before = weeks[(at < 0 ? weeks.length : at) - 1] ?? [];
  let best = { km: 0, min: 0 };
  for (const spec of before) {
    const workout = fitToTime({ ...spec, paces });
    const km = fitStats(workout, paces).m / 1000;
    if (km > best.km) best = { km, min: workout.min };
  }
  return best;
}

// ── 끝난 뒤 ──
export type FinishResult = {
  finished: boolean;
  /** 완주면 first-5k · first-10k, 못 채웠으면 this-far(간 만큼). */
  stamp: FinishStamp;
  /** 간 거리(0.1km). */
  km: number;
  /** 도장 글: "첫 5K" · "여기까지 3.4km". */
  label: string;
  /** [다음 주 다시]를 보일까(몇 번이든). */
  canRetry: boolean;
};

/** 간 거리 → 완주 · 여기까지. 수기 · 워치 기록도 그 거리를 넘으면 완주(GPS 흔들림 50m 봐줌). */
export function finishResult(goalKm: number, doneKm: number): FinishResult {
  const km = Math.max(0, Math.round((Number.isFinite(doneKm) ? doneKm : 0) * 10) / 10);
  if (doneKm >= goalKm - 0.05) return { finished: true, stamp: STAMP_BY_KM[goalKm] ?? STAMP_IDS.thisFar, km, label: `첫 ${goalKm}K`, canRetry: false };
  return { finished: false, stamp: STAMP_IDS.thisFar, km, label: `여기까지 ${km}km`, canRetry: true };
}

/** [다음 주 다시]: 완주 날이 한 주 뒤로(그 주는 가볍게 되풀이). 몇 번이든. */
export const retryFinish = (state: FinishState): FinishState => ({ ...state, retries: state.retries + 1 });

// ── 대회가 플랜에 있으면 ──
export type RaceAlign = {
  /** 시작 주부터 대회 주까지 몇 주(대회 주 포함). */
  weeks: number;
  /** 남아서 앞에 넣는 가벼운 주. */
  padWeeks: number;
  /** 모자라서 건너뛰는 앞 주. */
  skipWeeks: number;
  /** 모자라면 걷뛰 완주를 권해요. */
  walkrun: boolean;
  /** 완주 날 = 대회 날. */
  finishDate: string;
};

/** 대회 날(5K · 10K)에서 거꾸로 주 수를 맞춰요. 완주 날이 없는 프로그램이거나 대회가 시작보다 앞이면 null. */
export function alignToRace(program: Program, start: string, raceDate: string): RaceAlign | null {
  if (program.goalKm == null) return null;
  const weeks = Math.floor((dayNumber(weekSunday(raceDate)) - dayNumber(weekSunday(start))) / 7) + 1;
  if (weeks < 1) return null;
  const length = program.weeks.length;
  const padWeeks = Math.max(0, weeks - length);
  const skipWeeks = Math.max(0, length - weeks);
  return { weeks, padWeeks, skipWeeks, walkrun: skipWeeks > 0, finishDate: raceDate };
}

/** 대회 맞추기를 상태에 담기(남으면 가벼운 주, 모자라면 걷뛰 완주). */
export const raceState = (align: RaceAlign, state: FinishState = FINISH_START): FinishState => ({
  ...state,
  padWeeks: align.padWeeks,
  skipWeeks: align.skipWeeks,
  style: align.walkrun ? "walkrun" : state.style,
});
