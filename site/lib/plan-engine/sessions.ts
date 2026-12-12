// 플랜의 하루 훈련을 구간 배열(steps[])로 짠다. 트랙 그림 · 앱 타이머가 이 배열을 그대로 읽는다.
// 시간(분) · 거리(km)는 구간 배열에서 계산한다(따로 적지 않음).
import { HALF_KM, paceOf, type PaceSet } from "./paces";
import { flatten, type Effort, type Step, type WorkoutKind } from "./steps";
import type { LevelIndex } from "./levels";

export type SessionKind = "easy" | "long" | "recovery" | "walkrun" | "quality" | "jog" | "race";

export type PlanSession = {
  /** 달력 칸 번호(일 = 0 … 토 = 6). */
  day: number;
  date: string;
  kind: SessionKind;
  /** 훈련 종류 6가지(훈련 색). */
  workout: WorkoutKind;
  /** 강한 훈련인가(주에 몇 번 세는 데 씀). */
  hard: boolean;
  title: string;
  km: number;
  min: number;
  steps: Step[];
};

type Made = Omit<PlanSession, "day" | "date">;

const roundHalf = (value: number) => Math.round(value * 2) / 2;
const round5 = (value: number) => Math.max(5, Math.round(value / 5) * 5);

/** steps[] → 하루 훈련(거리 · 시간 계산). */
export function build(kind: SessionKind, workout: WorkoutKind, hard: boolean, title: string, steps: Step[], paces: PaceSet): Made {
  const flat = flatten(steps, paceOf(paces));
  const sec = flat.reduce((sum, item) => sum + item.sec, 0);
  const m = flat.reduce((sum, item) => sum + item.m, 0);
  return { kind, workout, hard, title, km: roundHalf(m / 1000), min: Math.round(sec / 60), steps };
}

/** km 를 편한 속도로 달리는 분(5분 단위). */
const minutesFor = (km: number, pace: number) => round5((km * pace) / 60);
const easyPace = (paces: PaceSet) => (paces.easy[0] + paces.easy[1]) / 2;

export function easyRun(km: number, paces: PaceSet): Made {
  return build("easy", "easy", false, "이지런", [{ kind: "easy", min: minutesFor(km, easyPace(paces)), effort: 1 }], paces);
}

export function recoveryRun(km: number, paces: PaceSet): Made {
  return build("recovery", "recovery", false, "회복런", [{ kind: "recovery", min: minutesFor(km, paces.recovery), effort: 1 }], paces);
}

/** 이지런 + 스트라이드 20초 × n(사이 1분 조깅). strideEffort: 입문은 2. */
export function stridesRun(km: number, paces: PaceSet, n = 6, strideEffort: Effort = 2, kind: SessionKind = "easy"): Made {
  const strideMin = n * (1 / 3 + 1) - 1;
  const base = Math.max(10, minutesFor(km, easyPace(paces)) - strideMin);
  return build(kind, "easy", false, kind === "jog" ? `조깅 + 스트라이드 × ${n}` : `이지런 + 스트라이드 × ${n}`, [
    { kind: "easy", min: round5(base), effort: 1 },
    { kind: "stride", min: 1 / 3, effort: strideEffort, reps: n, rest: { kind: "jog", min: 1, effort: 1 } },
  ], paces);
}

/** 걷뛰기 단계(order 가 오를수록 뛰는 시간이 길어짐): 1:2 → 2:2 → 3:2 → 4:1 → 5:1 → 8:1. */
const WALKRUN = [[1, 2], [2, 2], [3, 2], [4, 1], [5, 1], [8, 1]] as const;
export function walkRun(km: number, paces: PaceSet, order: number, long = false): Made {
  const [run, walk] = WALKRUN[Math.max(0, Math.min(WALKRUN.length - 1, order))];
  const total = Math.max(20, minutesFor(km, (easyPace(paces) * run + Math.max(600, paces.recovery + 60) * walk) / (run + walk)));
  const n = Math.max(2, Math.min(40, Math.round((total - 10) / (run + walk))));
  return build(long ? "long" : "walkrun", long ? "lsd" : "easy", false, `${long ? "긴 걷뛰기" : "걷뛰기"} ${run}:${walk} × ${n}`, [
    { kind: "walk", min: 5, effort: 1 },
    { kind: "easy", min: run, effort: 1, reps: n, rest: { kind: "walk", min: walk, effort: 1 } },
    { kind: "walk", min: 5, effort: 1 },
  ], paces);
}

export function longRun(km: number, paces: PaceSet, walk: boolean, order: number): Made {
  if (walk) return walkRun(km, paces, order, true);
  const pace = paces.easy[1] - (paces.easy[1] - paces.easy[0]) * 0.3;
  return build("long", "lsd", false, "롱런", [{ kind: "long", min: minutesFor(km, pace), effort: 1 }], paces);
}

/** 롱런 끝 x km 를 마라톤(또는 목표) 페이스로 — 강한 훈련 하나로 센다. */
export function longFinish(km: number, paces: PaceSet, finishKm: number, race: boolean): Made {
  const pace = paces.easy[1] - (paces.easy[1] - paces.easy[0]) * 0.3;
  const head = Math.max(3, km - finishKm);
  const label = race && paces.race ? "목표 페이스" : "마라톤 페이스";
  return build("quality", "lsd", true, `롱런 + ${label} ${finishKm}km`, [
    { kind: "long", min: minutesFor(head, pace), effort: 1 },
    { kind: race && paces.race ? "race" : "marathon", m: finishKm * 1000, effort: 2 },
  ], paces);
}

const WU = (min: number): Step => ({ kind: "warmup", min, effort: 1 });
const CD = (min: number): Step => ({ kind: "cooldown", min, effort: 1 });

/** 템포 t 분(워밍업 10 · 쿨다운 10). */
export function tempoRun(minutes: number, paces: PaceSet): Made {
  return build("quality", "tempo", true, `템포 ${minutes}분`, [WU(10), { kind: "tempo", min: minutes, effort: 2 }, CD(10)], paces);
}

/** 크루즈 인터벌: 템포 페이스 d m × n, 사이 1~2분 조깅. */
export function cruise(meters: number, n: number, paces: PaceSet): Made {
  return build("quality", "tempo", true, `크루즈 ${meters / 1000}km × ${n}`, [
    WU(10),
    { kind: "tempo", m: meters, effort: 2, reps: n, rest: { kind: "jog", min: meters >= 2000 ? 2 : 1, effort: 1 } },
    CD(10),
  ], paces);
}

const INTERVAL_REST: Record<number, number> = { 200: 1, 400: 1.5, 600: 2, 800: 2, 1000: 2.5, 1200: 3, 1600: 3 };
/** 인터벌 d m × n(인터벌 페이스, 워밍업 15 · 쿨다운 10). */
export function interval(meters: number, n: number, paces: PaceSet): Made {
  return build("quality", "interval", true, `${meters}m × ${n}`, [
    WU(15),
    { kind: "interval", m: meters, effort: 3, reps: n, rest: { kind: "jog", min: INTERVAL_REST[meters] ?? 2, effort: 1 } },
    CD(10),
  ], paces);
}

/** 반복(R) d m × n. */
export function repeats(meters: number, n: number, paces: PaceSet): Made {
  return build("quality", "interval", true, `${meters}m × ${n} 반복`, [
    WU(15),
    { kind: "repeat", m: meters, effort: 3, reps: n, rest: { kind: "jog", min: meters <= 200 ? 1.5 : 2.5, effort: 1 } },
    CD(10),
  ], paces);
}

/** 언덕 s 초 × n(사이 내려오며 2분 조깅). */
export function hills(seconds: number, n: number, paces: PaceSet): Made {
  return build("quality", "interval", true, `언덕 ${seconds}초 × ${n}`, [
    WU(15),
    { kind: "hill", min: seconds / 60, effort: 3, reps: n, rest: { kind: "jog", min: 2, effort: 1 } },
    CD(10),
  ], paces);
}

/** 목표 페이스 연습: x km 한 번, 또는 d km × n(사이 2분 조깅). 목표가 없으면 마라톤 페이스. */
export function racePace(km: number, n: number, paces: PaceSet): Made {
  const kind = paces.race ? "race" : "marathon";
  const label = paces.race ? "목표 페이스" : "마라톤 페이스";
  const main: Step = n > 1
    ? { kind, m: km * 1000, effort: 2, reps: n, rest: { kind: "jog", min: 2, effort: 1 } }
    : { kind, m: km * 1000, effort: 2 };
  return build("quality", "race", true, n > 1 ? `${label} ${km}km × ${n}` : `${label} ${km}km`, [WU(10), main, CD(10)], paces);
}

/** 대회(또는 기록 재기 · 끝까지 달리기) 날. */
export function finalRun(title: string, km: number, paces: PaceSet, hardFinal: boolean): Made {
  const step: Step = hardFinal ? { kind: "race", m: Math.round(km * 1000), effort: 3 } : { kind: "easy", m: Math.round(km * 1000), effort: 2 };
  return build("race", "race", true, title, [step], paces);
}

// ── 강한 훈련 고르기 ──
export type QualitySlot = "speed" | "tempo" | "race" | "taper" | "base";
type Ctx = { km: number; level: LevelIndex; paces: PaceSet; order: number; hills: boolean; goalPace: boolean; budget: number };

/** 수준별 인터벌 총량(km)과 템포 길이(분). */
const I_VOLUME = [2, 3, 4, 5, 6, 8] as const;
const TEMPO_MIN = [10, 15, 20, 25, 30, 35] as const;

function intervalFor(ctx: Ctx): Made {
  const { km, level, paces, order } = ctx;
  if (ctx.hills) return hills(level >= 4 ? 75 : 60, Math.min(12, 6 + level + (order % 3)), paces);
  const lengths = km <= 5 ? [400, 800, 1000] : km <= 10 ? [800, 1000, 1200] : [1000, 1200, 1600];
  const meters = lengths[order % 3];
  const n = Math.max(3, Math.min(16, Math.round((I_VOLUME[level] * 1000) / meters)));
  return interval(meters, n, paces);
}

function tempoFor(ctx: Ctx): Made {
  const { level, paces, order } = ctx;
  if (order % 2 === 1 && level >= 2) {
    const meters = level >= 4 ? 2000 : 1600;
    const n = Math.max(3, Math.min(6, Math.round((TEMPO_MIN[level] + 10) / ((meters / 1000) * (paces.tempo / 60)))));
    return cruise(meters, n, paces);
  }
  return tempoRun(Math.min(45, TEMPO_MIN[level] + Math.min(order, 3) * 5), paces);
}

function raceFor(ctx: Ctx): Made {
  const { km, paces, order, level } = ctx;
  if (km <= 10 + 1e-9) {
    const piece = km <= 5 + 1e-9 ? 1 : km <= 7 ? 1.5 : 2;
    const n = Math.max(2, Math.min(6, Math.round((km * 0.6) / piece) + (order % 2)));
    return racePace(piece, n, paces);
  }
  const share = km <= HALF_KM + 0.01 ? 0.3 + 0.05 * Math.min(order, 3) : 0.22 + 0.04 * Math.min(order, 3);
  const cap = [6, 8, 10, 14, 16, 18][level];
  return racePace(Math.max(3, Math.min(cap, Math.round(km * share))), 1, paces);
}

/** 단계 · 몇 번째 강한 훈련(0 = 그 주 첫째)에 맞는 강한 훈련. */
export function qualityFor(slot: QualitySlot, which: number, ctx: Ctx): Made {
  const { paces, level, km } = ctx;
  // 스트라이드 날은 이지런 크기(수준마다 6~16km 안).
  const strideKm = Math.min(ctx.budget, 6 + level * 2);
  if (slot === "taper") return ctx.goalPace && level > 0 ? racePace(km <= 10 ? 1 : 2, 2, paces) : stridesRun(strideKm, paces, 4);
  if (slot === "base") return ctx.order < 2 || level === 0 ? stridesRun(strideKm, paces, 6) : tempoRun(Math.min(30, TEMPO_MIN[level]), paces);
  if (slot === "speed") {
    // 스피드 단계: 첫째 = 인터벌, 둘째 = 템포, 셋째(선수급) = 반복.
    if (which === 0) return km > HALF_KM + 0.01 && !ctx.hills ? tempoFor(ctx) : intervalFor(ctx);
    if (which === 1) return km > HALF_KM + 0.01 ? intervalFor(ctx) : tempoFor(ctx);
    return repeats(level >= 5 ? 400 : 200, level >= 5 ? 10 : 8, paces);
  }
  if (slot === "race") {
    if (which === 0) return raceFor(ctx);
    if (which === 1) return km <= 10 + 1e-9 ? intervalFor(ctx) : tempoFor(ctx);
    return km <= 10 + 1e-9 ? repeats(200, 8, paces) : intervalFor(ctx);
  }
  return tempoFor(ctx);
}

// ── 그 주 몫에 맞추기 ──
const MAIN_KINDS = new Set(["tempo", "interval", "repeat", "hill", "race", "marathon"]);

/** 구간 배열로 이름표를 다시 쓴다(반복 수 · 시간이 바뀌었을 때). */
function retitle(made: Made): string {
  const main = made.steps.find((step) => MAIN_KINDS.has(step.kind));
  if (!main) return made.title;
  const reps = main.reps ?? 1;
  const x = reps > 1 ? ` × ${reps}` : "";
  if (made.title.startsWith("롱런 +")) return made.title;
  switch (main.kind) {
    case "interval":
      return `${main.m}m${x}`;
    case "repeat":
      return `${main.m}m${x} 반복`;
    case "hill":
      return `언덕 ${Math.round((main.min ?? 0) * 60)}초${x}`;
    case "tempo":
      return main.m != null ? `크루즈 ${main.m / 1000}km${x}` : `템포 ${main.min}분`;
    case "race":
    case "marathon":
      return `${main.kind === "race" ? "목표 페이스" : "마라톤 페이스"} ${(main.m ?? 0) / 1000}km${x}`;
    default:
      return made.title;
  }
}

/** 한 번 줄이기: 반복 → 본훈련 시간 · 거리 → 워밍업 · 쿨다운. 더 못 줄이면 null. */
function shrinkOnce(steps: readonly Step[]): Step[] | null {
  const out = steps.map((step) => ({ ...step }));
  const main = out.find((step) => MAIN_KINDS.has(step.kind));
  if (main) {
    if ((main.reps ?? 1) > 2) { main.reps = (main.reps ?? 1) - 1; return out; }
    if (main.min != null && main.min > 10 && !main.reps) { main.min -= 5; return out; }
    if (main.m != null && main.m >= 2000 && !main.reps) { main.m -= 1000; return out; }
  }
  const warm = out.find((step) => step.kind === "warmup" && (step.min ?? 0) > 10);
  if (warm) { warm.min = (warm.min ?? 0) - 5; return out; }
  const cool = out.find((step) => step.kind === "cooldown" && (step.min ?? 0) > 5);
  if (cool) { cool.min = (cool.min ?? 0) - 5; return out; }
  return null;
}

/** 강한 훈련을 budget km 안으로(가장 작게는 반복 2번 · 템포 10분 · 워밍업 10 · 쿨다운 5). */
export function fitTo(made: Made, budgetKm: number, paces: PaceSet): Made {
  let current = made;
  while (current.km > budgetKm) {
    const steps = shrinkOnce(current.steps);
    if (!steps) break;
    const next = build(current.kind, current.workout, current.hard, current.title, steps, paces);
    current = { ...next, title: retitle(next) };
  }
  return current;
}
