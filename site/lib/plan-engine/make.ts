// 플랜 만들기(MASTER_PLAN_V2 3-5 · ⑥-2). 거리 1~100km · 목표 종류 6 · 수준 6 · 주 2~7번.
// 짜는 법은 지금 엔진(data/plan-maker.ts)의 원칙을 그대로 넓혔다: 바탕 → 스피드 → 대회 연습 → 줄이기,
// 늘릴 때는 한 주 8%(10% 안), 4주마다 가벼운 주, 롱런은 한 주의 약 1/3, 강한 날은 롱런 · 서로 떨어뜨리기.
// 페이스는 "목표로 당기기"(progression.ts): 지금 실력에서 목표 실력으로 주마다 조금씩(주 1.5% 안).
import { addDaysIso as addDays, calendarWeekNumber, dayNumber, mondayToSunday, sundayIndex, weekSaturday, weekSunday } from "../dates";
import { distName, goalBand, isValidKm, longCapKm, longCapMin, peakKm, taperRatios, weekRange, MAX_WEEKS } from "./distances";
import { judge, type Judgement } from "./difficulty";
import { GOAL_RULES, planName, type GoalKind } from "./goals";
import { LEVELS, levelFromRecord, type LevelIndex } from "./levels";
import { HALF_KM, equivalentTime, formatTime, paceSet, timeAt, vdotOf, type PaceSet } from "./paces";
import { weeklyBasis } from "./progression";
import {
  build as buildSession, easyRun, finalRun, fitTo, longFinish, longRun, qualityFor, recoveryRun, stridesRun, walkRun,
  type PlanSession, type QualitySlot,
} from "./sessions";

export type PlanInput = {
  /** 거리(km, 1~100). 하프 21.0975 · 풀 42.195. */
  km: number;
  goal: GoalKind;
  /** 목표 기록(초). 기록 목표는 꼭, 나머지는 없어도 됨. */
  goalSec: number | null;
  /** 수준. 최근 기록(recent)이 있으면 기록으로 정한다. */
  level?: LevelIndex | null;
  /** 최근 기록 하나(거리 km · 초). */
  recent?: { km: number; sec: number } | null;
  mode: "race" | "period";
  /** 대회 날(YYYY-MM-DD). mode = race. */
  raceDate?: string | null;
  /** 기간(주). mode = period. */
  weeks?: number;
  /** 달리는 요일(저장 번호 월 = 0 … 일 = 6, 가입 답과 같음), 2~7개. */
  weekdays: readonly number[];
  /** 오늘(YYYY-MM-DD). */
  today: string;
  /** 시작 날. 없으면 오늘. 1주차는 이 날 ~ 그 주 토요일. */
  start?: string;
  /** 짧은 플랜(훈련 › 프로그램): 10K 까지는 4주도 되고, 8주까지는 마지막 줄이기가 한 주. */
  short?: boolean;
};

export type PhaseKey = "base" | "speed" | "race" | "taper";
export const PHASE_NAME: Record<PhaseKey, string> = { base: "바탕", speed: "스피드", race: "대회 연습", taper: "줄이기" };

export type PlanWeek = {
  n: number;
  sunday: string;
  start: string;
  end: string;
  days: number;
  phase: PhaseKey;
  light: boolean;
  race: boolean;
  km: number;
  /** 그 주 페이스(목표로 당기기). */
  paces: PaceSet;
  sessions: PlanSession[];
};

export type Plan = {
  ok: true;
  name: string;
  km: number;
  distName: string;
  goal: GoalKind;
  goalSec: number | null;
  level: LevelIndex;
  start: string;
  end: string;
  perWeek: number;
  weeks: PlanWeek[];
  phases: { key: PhaseKey; from: number; to: number }[];
  /** 지금 페이스 · 마지막 주 페이스. */
  paces: PaceSet;
  goalPaces: PaceSet;
  /** 지금 실력으로 본 그 거리 예상 기록(초). */
  predicted: number;
  /** 목표 기록이 있을 때 난이도. */
  judgement: Judgement | null;
  peakKm: number;
  longestKm: number;
  finalLabel: string;
  /** 짧은 꼬리표(문장 아님): "짧은 플랜" · "시작 12/20(일)". */
  tags: string[];
};
export type PlanResult = Plan | { ok: false; error: string };

export const MIN_DAYS = 2;
export const MAX_DAYS = 7;
/** 주 횟수만 알 때 쓰는 요일 묶음(저장 번호 월 = 0). */
export const DAY_SETS: Record<number, readonly number[]> = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [0, 1, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };

const roundHalf = (value: number) => Math.round(value * 2) / 2;
/** 다음 주에 늘릴 수 있는 가장 많은 거리: 10% 또는 1.5km 중 큰 쪽. */
export const growthCap = (km: number) => Math.max(km * 1.1, km + 1.5);
const shortDate = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const SHORT_KM = 10.01;
const SHORT_WEEKS = 8;
const SHORT_MIN = 4;
/** 주간 거리: 늘리는 주(한 주 +8%, 4주마다 가벼운 주) → 줄이기 주. */
function weekVolumes(n: number, km: number, peak: number, raceOnly: boolean, short = false) {
  const base = short && km <= SHORT_KM && n <= SHORT_WEEKS ? taperRatios(km).slice(-1) : taperRatios(km);
  const ratios = raceOnly ? [...base, 0.3] : base;
  const taper = ratios.slice(-Math.max(1, Math.min(ratios.length, n - 2)));
  const build = n - taper.length;
  const volumes: number[] = [];
  const lights: boolean[] = [];
  const isLight = (index: number) => build >= 6 && index % 4 === 3 && index < build - 1;
  const steps = Array.from({ length: build }, (_, index) => index).filter((index) => index > 0 && !isLight(index)).length;
  let level = Math.max(peak * 0.62, peak / Math.pow(1.08, steps));
  for (let index = 0; index < build; index += 1) {
    if (isLight(index)) { volumes.push(level * 0.8); lights.push(true); continue; }
    if (index > 0) level = Math.min(peak, level * 1.08);
    volumes.push(level);
    lights.push(false);
  }
  // 줄이기 주는 마지막 늘린 주 기준(짧은 플랜에서 줄이기 주가 더 많아지지 않게).
  const top = Math.max(...volumes.filter((_, index) => !lights[index]), peak * 0.62);
  for (const ratio of taper) { volumes.push(top * ratio); lights.push(false); }
  return { volumes, lights, build };
}

function phasesFor(n: number, build: number) {
  const base = Math.max(1, Math.round(build * 0.45));
  const speed = Math.max(build >= 3 ? 1 : 0, Math.round(build * 0.3));
  const race = Math.max(0, build - base - speed);
  const list: { key: PhaseKey; from: number; to: number }[] = [];
  let at = 1;
  for (const [key, count] of [["base", base], ["speed", speed], ["race", race], ["taper", n - build]] as [PhaseKey, number][]) {
    if (count <= 0) continue;
    list.push({ key, from: at, to: at + count - 1 });
    at += count;
  }
  return list;
}

/** 두 요일(달력 칸 번호) 사이 날 수(주를 돌아). */
const gap = (a: number, b: number) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);

/** 강한 날 고르기: 롱런 · 롱런 전날 · 회복 날을 빼고, 롱런과 서로 이틀 이상 떨어지게, 먼 날부터. */
function pickHardDays(others: readonly number[], longDay: number, recDay: number | null, max: number) {
  const eve = (longDay + 6) % 7;
  const pool = others.filter((day) => day !== eve && day !== recDay);
  const picked: number[] = [];
  const sorted = [...pool].sort((a, b) => gap(b, longDay) - gap(a, longDay) || a - b);
  for (const day of sorted) {
    if (picked.length >= max) break;
    if (gap(day, longDay) < 2) continue;
    if (picked.some((other) => gap(day, other) < 2)) continue;
    picked.push(day);
  }
  // 롱런 바로 전날밖에 없으면(주 2~3번) 그날이라도.
  if (!picked.length && max > 0) {
    const fallback = others.filter((day) => day !== recDay).sort((a, b) => gap(b, longDay) - gap(a, longDay))[0];
    if (fallback != null && gap(fallback, longDay) >= 1) picked.push(fallback);
  }
  return picked.sort((a, b) => a - b);
}

export function makePlan(input: PlanInput): PlanResult {
  const { km } = input;
  if (!isValidKm(km)) return { ok: false, error: "거리 1~100km" };
  const rule = GOAL_RULES[input.goal];
  if (!rule) return { ok: false, error: "목표 종류 선택" };
  const stored = [...new Set(input.weekdays)].filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  if (stored.length < MIN_DAYS || stored.length > MAX_DAYS) return { ok: false, error: `요일 ${MIN_DAYS}~${MAX_DAYS}개 선택` };
  if (!ISO.test(input.today) || (input.start && !ISO.test(input.start))) return { ok: false, error: "날짜 확인" };
  if (rule.needsTime && input.goalSec == null) return { ok: false, error: "목표 기록 선택" };
  const band = goalBand(km);
  if (input.goalSec != null && (input.goalSec < band.min || input.goalSec > band.max)) return { ok: false, error: `${distName(km)} 목표 ${formatTime(band.min)}~${formatTime(band.max)}` };
  if (input.recent && (!isValidKm(input.recent.km) || !(input.recent.sec > 0))) return { ok: false, error: "최근 기록 확인" };

  // 수준: 최근 기록이 있으면 기록으로, 없으면 고른 수준(없으면 중급).
  const level: LevelIndex = input.recent ? levelFromRecord(input.recent.km, input.recent.sec) : input.level ?? 2;
  const now10k = input.recent ? equivalentTime(input.recent.sec, input.recent.km, 10) : LEVELS[level].basis10k;
  const nowVdot = vdotOf(10, now10k);
  const predicted = timeAt(nowVdot, km);
  const goalSec = input.goalSec;

  const daySet = stored.map(mondayToSunday).sort((a, b) => a - b);
  const days = daySet.length;
  const table = weekRange(km);
  const range = input.short && km <= SHORT_KM ? { ...table, min: Math.min(table.min, SHORT_MIN) } : table;
  const tags: string[] = [];

  let start = input.start ?? input.today;
  let n: number;
  let end: string;
  if (input.mode === "race") {
    const raceDay = input.raceDate ?? "";
    if (!ISO.test(raceDay)) return { ok: false, error: "대회 날 선택" };
    if (raceDay <= start) return { ok: false, error: "대회 날이 지났어요" };
    n = calendarWeekNumber(start, raceDay);
    if (n < range.min) return { ok: false, error: `대회까지 ${n}주 · ${distName(km)} ${range.min}주 이상` };
    if (n > range.to) {
      start = addDays(weekSunday(raceDay), -(range.to - 1) * 7);
      tags.push(`시작 ${shortDate(start)}(일)`);
      n = range.to;
    } else if (n < range.from) tags.push("짧은 플랜");
    end = raceDay;
  } else {
    n = Math.max(range.min, Math.min(MAX_WEEKS, Math.round(input.weeks ?? range.from)));
    end = addDays(weekSunday(start), n * 7 - 1);
  }

  const race = input.mode === "race";
  const finalKm = race || km <= HALF_KM + 0.01 ? km : HALF_KM;
  const finalLabel = rule.final(finalKm, race);
  const longDay = daySet.includes(6) ? 6 : daySet.includes(0) ? 0 : daySet[daySet.length - 1];
  const finalDate = race ? end : addDays(weekSunday(end), longDay);

  const scale = Math.pow(days / 4, 0.8) * rule.volume;
  const peak = peakKm(km, level) * scale;
  const raceOnly = sundayIndex(finalDate) <= 1 && n >= 3;
  const { volumes, lights, build } = weekVolumes(n, km, peak, raceOnly, input.short);
  const phases = phasesFor(n, build);
  const phaseAt = (week: number) => phases.find((item) => week >= item.from && week <= item.to)!.key;

  // 목표로 당기기: 주마다 10K 환산 기준 기록.
  const goal10k = goalSec != null ? equivalentTime(goalSec, km, 10) : null;
  const basisByWeek = weeklyBasis(now10k, goal10k, n, build);
  const goalPace = goalSec != null ? goalSec / km : null;
  const pacesAt = (index: number) => paceSet(vdotOf(10, basisByWeek[index]), goalPace);
  const judgement = goalSec != null ? judge(km, goalSec, predicted, build, n - build) : null;

  const others = daySet.filter((day) => day !== longDay);
  const recDay = others.includes((longDay + 1) % 7) ? (longDay + 1) % 7 : null;
  const levelHard = rule.hard ? LEVELS[level].hard[1] : 0;
  const hardDays = pickHardDays(others, longDay, recDay, Math.max(0, Math.min(levelHard, days - 1)));
  const longShare = ({ 2: 0.45, 3: 0.4, 4: 0.36, 5: 0.32, 6: 0.28, 7: 0.25 } as Record<number, number>)[days] + (km > HALF_KM + 0.01 ? 0.1 : km > 10 ? 0.03 : 0);
  const walkLevel = level === 0 || (rule.walkStart && level <= 1);
  const firstSunday = weekSunday(start);
  const firstDays = dayNumber(weekSaturday(start)) - dayNumber(start) + 1;
  const phaseOrder: Record<PhaseKey, number> = { base: 0, speed: 0, race: 0, taper: 0 };
  const hasGoalPace = goalPace != null;

  const weeks: PlanWeek[] = volumes.map((target, index) => {
    const week = index + 1;
    const phase = phaseAt(week);
    const paces = pacesAt(index);
    const sunday = addDays(firstSunday, index * 7);
    const from = index === 0 ? start : sunday;
    const to = week === n ? end : addDays(sunday, 6);
    const open = daySet.filter((day) => { const date = addDays(sunday, day); return date >= from && date <= to; });
    const sessions: PlanSession[] = [];
    const put = (day: number, made: Omit<PlanSession, "day" | "date">) => sessions.push({ day, date: addDays(sunday, day), ...made });
    // 다시 시작: 늘리는 주의 앞 40%는 걷뛰기(입문 · 초급)나 이지만.
    const restartEarly = rule.walkStart && index < Math.max(1, Math.round(build * 0.4));
    const walk = walkLevel && (phase === "base" || restartEarly || level === 0);
    const order = phaseOrder[phase];
    // 걷뛰기 단계는 플랜 전체로 이어 오른다(1:2 → … → 8:1).
    const stage = Math.min(5, Math.floor((Math.min(index, build - 1) * 6) / Math.max(1, build)));

    if (index === 0 && firstDays < 7) {
      const list = firstDays <= 3 ? open.slice(-2) : open;
      const each = Math.max(walk ? 2 : 3, Math.min(longCapKm(km) * 0.5, target / Math.max(3, days)));
      for (const day of list) put(day, walk ? walkRun(each, paces, 0) : easyRun(each, paces));
    } else if (!(raceOnly && week === n)) {
      phaseOrder[phase] += 1;
      const longCap = Math.min(longCapKm(km), (longCapMin(km, level) * 60) / paces.easy[1]);
      const longKm = Math.max(walk ? 3.5 : 5, Math.min(longCap, target * longShare));
      // 이 주 강한 훈련 수: 바탕 · 줄이기 1개, 스피드 · 대회 연습은 수준만큼.
      let hardCount = phase === "base" || phase === "taper" ? Math.min(1, hardDays.length) : hardDays.length;
      if (restartEarly || level === 0 || !rule.hard) hardCount = 0;
      const todayHard = hardDays.slice(0, hardCount);
      const slot: QualitySlot = phase === "speed" ? "speed" : phase === "race" ? "race" : phase === "taper" ? "taper" : "base";
      const ctx = { km, level, paces, order, hills: rule.hills, goalPace: hasGoalPace, budget: Math.max(3, target * 0.2) };
      const made = new Map<number, Omit<PlanSession, "day" | "date">>();
      // 강한 훈련은 그 주 몫(첫째 22% · 둘째 18% · 셋째 15%) 안으로.
      todayHard.forEach((day, which) => made.set(day, fitTo(qualityFor(slot, which, ctx), Math.max(4, target * [0.22, 0.18, 0.15][which]), paces)));
      // 선수급 · 마스터즈가 강한 날을 다 못 채우면 스피드 · 대회 연습 단계의 롱런을 끝 빠르게로(강한 훈련 하나로 셈).
      const wantHard = phase === "speed" || phase === "race" ? Math.min(levelHard, LEVELS[level].hard[1]) : 0;
      const longIsHard = rule.hard && !walk && level >= 3 && todayHard.length < wantHard && km >= 10;
      const longSession = longIsHard
        ? longFinish(longKm, paces, Math.max(2, Math.round(longKm * (km > HALF_KM ? 0.3 : 0.2))), phase === "race" && hasGoalPace)
        : longRun(longKm, paces, walk, stage);
      const hardKm = [...made.values()].reduce((sum, item) => sum + item.km, 0);
      const recKm = recDay !== null && open.includes(recDay) ? Math.max(3, target * 0.12) : 0;
      const easyDays = others.filter((day) => !made.has(day) && day !== recDay);
      const easyKm = easyDays.length ? Math.max(3, Math.min(longKm * 0.65, (target - longSession.km - hardKm - recKm) / easyDays.length)) : 3;
      // 강한 훈련이 없는 주(주 2번 · 꾸준히 · 살 빼기)는 이지런 하나에 스트라이드를 붙여 다리를 깨운다.
      const strideDay = !walk && phase !== "taper" && made.size === 0 ? easyDays[0] ?? null : null;
      for (const day of open) {
        const isRec = day === recDay && !(index === 0 && day < longDay);
        if (day === longDay) put(day, longSession);
        else if (made.has(day)) put(day, made.get(day)!);
        else if (isRec) put(day, walk ? walkRun(Math.max(2, recKm * 0.8), paces, Math.max(0, stage - 1)) : recoveryRun(recKm, paces));
        else if (walk) put(day, walkRun(easyKm, paces, stage));
        else if (day === strideDay) put(day, stridesRun(easyKm, paces, 6));
        else put(day, easyRun(easyKm, paces));
      }
    }

    // 마지막 날 전날 · 그 뒤는 쉼. 마지막 날을 넣는다.
    const kept = sessions.filter((item) => item.date < addDays(finalDate, -1));
    const isFinalWeek = finalDate >= from && finalDate <= to;
    if (isFinalWeek) {
      const hardFinal = rule.hard && !(level === 0 && !race);
      const made = finalRun(finalLabel, finalKm, goalPace != null ? { ...paces, race: goalPace } : paces, hardFinal);
      kept.push({ day: sundayIndex(finalDate), date: finalDate, ...made });
    }
    return {
      n: week, sunday, start: from, end: to, days: dayNumber(to) - dayNumber(from) + 1,
      phase, light: lights[index], race: isFinalWeek, km: 0, paces, sessions: kept,
    };
  });

  // 마지막 날 2~6일 전에는 짧게 2번만: 이지런 · 조깅 + 스트라이드 × 4.
  const last = weeks[weeks.length - 1].paces;
  const shortKm = Math.max(3, peak * 0.09);
  const near = weeks.flatMap((week) => week.sessions).filter((item) => item.date >= addDays(finalDate, -6) && item.date < finalDate);
  const shortTwo = near.slice(-2);
  shortTwo.forEach((item, i) => {
    const made = i === shortTwo.length - 1 ? stridesRun(shortKm, last, 4, 2, "jog") : easyRun(shortKm, last);
    Object.assign(item, made);
  });
  const sumKm = (list: readonly PlanSession[]) => Math.round(list.reduce((sum, item) => sum + item.km, 0) * 10) / 10;
  for (const week of weeks) {
    week.sessions = week.sessions.filter((item) => !near.includes(item) || shortTwo.includes(item));
    week.km = sumKm(week.sessions);
  }
  // 한 주에 10% 넘게 늘지 않게(앞 두 주 가운데 많은 주 기준, 짧은 1주차는 빼고): 이지런 → 롱런 → 강한 훈련 순서로 줄인다.
  // 주 15km 아래는 훈련 하나의 가장 작은 크기(워밍업 + 반복 2번 + 쿨다운) 때문에 1.5km 까지는 둔다.
  weeks.forEach((week, index) => {
    const before = weeks.slice(Math.max(0, index - 2), index).filter((item) => item.days === 7);
    if (!before.length || week.race) return;
    const cap = growthCap(Math.max(...before.map((item) => item.km)));
    let over = week.km - cap;
    if (over <= 0) return;
    const longest = Math.max(0, ...week.sessions.filter((item) => item.kind === "easy" && item.title === "이지런").map((item) => item.km));
    const trim = (item: PlanSession, floor: number) => {
      while (over > 0 && item.km > floor) {
        const next = Math.max(floor, Math.floor((item.km - Math.max(over, 0.5)) * 2) / 2);
        const remade = item.kind === "long" ? longRun(next, week.paces, false, 0) : item.kind === "recovery" ? recoveryRun(next, week.paces) : easyRun(next, week.paces);
        if (remade.km >= item.km) break;
        over -= item.km - remade.km;
        Object.assign(item, remade);
      }
    };
    for (const item of week.sessions) if (item.kind === "easy" && item.title === "이지런") trim(item, 3);
    // 걷뛰기는 반복 수를 줄인다(가장 적게 2번).
    for (const item of week.sessions) {
      if (!item.title.includes("걷뛰기")) continue;
      while (over > 0 && (item.steps[1].reps ?? 1) > 2) {
        const steps = item.steps.map((step, i) => (i === 1 ? { ...step, reps: (step.reps ?? 1) - 1 } : step));
        const remade = buildSession(item.kind, item.workout, item.hard, item.title.replace(/× \d+$/, `× ${steps[1].reps}`), steps, week.paces);
        over -= item.km - remade.km;
        Object.assign(item, remade);
      }
    }
    for (const item of week.sessions) if (item.kind === "recovery") trim(item, 3);
    for (const item of week.sessions) if (item.kind === "long" && item.title === "롱런") trim(item, Math.max(5, longest + 0.5));
    // 그래도 넘치면 강한 훈련(롱런 끝 빠르게 포함)을 줄인다.
    for (const item of week.sessions) {
      if (over <= 0 || !item.hard || item.kind === "race") continue;
      const fitted = item.title.startsWith("롱런 +")
        ? longFinish(Math.max(5, longest + 0.5, item.km - over), week.paces, (item.steps[1].m ?? 0) / 1000, item.steps[1].kind === "race")
        : fitTo(item, Math.max(0, item.km - over), week.paces);
      if (fitted.km >= item.km) continue;
      over -= item.km - fitted.km;
      Object.assign(item, fitted);
    }
    week.km = sumKm(week.sessions);
  });

  const all = weeks.flatMap((week) => week.sessions);
  return {
    ok: true,
    name: planName(input.goal, km, goalSec, days),
    km,
    distName: distName(km),
    goal: input.goal,
    goalSec,
    level,
    start,
    end,
    perWeek: days,
    weeks,
    phases,
    paces: weeks[0].paces,
    goalPaces: last,
    predicted,
    judgement,
    peakKm: Math.round(Math.max(...weeks.map((week) => week.km))),
    longestKm: roundHalf(Math.max(0, ...all.filter((item) => item.kind === "long" || (item.workout === "lsd" && item.kind === "quality")).map((item) => item.km))),
    finalLabel,
    tags,
  };
}
