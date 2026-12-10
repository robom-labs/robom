// 페이스 계산은 여기 한 곳(WORK_PACKAGES_V2 2장 v2 규칙 7). 도구 · 훈련 · 오늘 · 플랜이 같은 숫자를 보인다.
// 기록 하나 → VDOT(대니얼스 · 길버트, lib/insights/predict 의 식을 그대로 씀) → 다섯 페이스(도구와 같은 이름):
//   이지 E · 마라톤 M · 템포 T · 인터벌 I · 반복 R  (+ 회복 · 목표)
// 거리 사이 환산도 VDOT 로 한다(풀코스까지). 풀코스보다 긴 거리는 풀코스 환산에서 리겔(1.06)로 늘린다.
import { raceTimeFromVdot, riegel, speedAtVo2, sustainableFraction, vdotFromRace } from "../insights/predict";
import type { StepKind } from "./steps";

export const MARATHON_KM = 42.195;
export const HALF_KM = 21.0975;
/** 걷기 페이스(초/km). 걷뛰기 그림 · 시간 계산에만 쓴다. */
export const WALK_PACE = 600;

/** 초/km 묶음. easy 는 [빠른 쪽, 느린 쪽]. */
export type PaceSet = {
  vdot: number;
  easy: readonly [number, number];
  recovery: number;
  marathon: number;
  tempo: number;
  interval: number;
  repeat: number;
  /** 목표 페이스(목표 기록이 있을 때). 없으면 null. */
  race: number | null;
};

/** 거리 km 를 sec 초에 달린 기록 → VDOT. 풀코스보다 길면 풀코스로 환산해서 잰다. */
export function vdotOf(km: number, sec: number) {
  if (km > MARATHON_KM) return vdotFromRace(MARATHON_KM * 1000, riegel(sec, km, MARATHON_KM));
  return vdotFromRace(km * 1000, sec);
}

/** VDOT → 거리 km 예상 기록(초). */
export function timeAt(vdot: number, km: number) {
  if (km > MARATHON_KM) return riegel(raceTimeFromVdot(vdot, MARATHON_KM * 1000), MARATHON_KM, km);
  return raceTimeFromVdot(vdot, km * 1000);
}

/** 거리 fromKm 기록 sec → 거리 toKm 예상 기록(초). */
export const equivalentTime = (sec: number, fromKm: number, toKm: number) => (fromKm === toKm ? sec : timeAt(vdotOf(fromKm, sec), toKm));

const paceAtFraction = (vdot: number, fraction: number) => 60_000 / speedAtVo2(vdot * fraction);

/** VDOT 의 몇 %로 달리는지(대니얼스): 이지 59~74% · 회복 55% · 템포 = 60분 버티는 비율(약 88%) · 인터벌 98%. */
export const FRACTION = { easyFast: 0.74, easySlow: 0.59, recovery: 0.55, interval: 0.98 } as const;

/** VDOT → 페이스 묶음. goalPace(초/km)가 있으면 race 에 넣는다. */
export function paceSet(vdot: number, goalPace: number | null = null): PaceSet {
  return {
    vdot,
    easy: [paceAtFraction(vdot, FRACTION.easyFast), paceAtFraction(vdot, FRACTION.easySlow)],
    recovery: paceAtFraction(vdot, FRACTION.recovery),
    marathon: timeAt(vdot, MARATHON_KM) / MARATHON_KM,
    tempo: paceAtFraction(vdot, sustainableFraction(60)),
    interval: paceAtFraction(vdot, FRACTION.interval),
    // 반복(R)은 1마일 대회 페이스.
    repeat: timeAt(vdot, 1.609344) / 1.609344,
    race: goalPace,
  };
}

/** 기록 하나(거리 km · 초)로 페이스 묶음. */
export const paceSetFromRace = (km: number, sec: number, goalPace: number | null = null) => paceSet(vdotOf(km, sec), goalPace);
/** 10K 기록(초)으로 페이스 묶음. */
export const paceSetFor10k = (sec10k: number, goalPace: number | null = null) => paceSetFromRace(10, sec10k, goalPace);

/** 구간 종류 → 초/km. 목표 페이스가 없으면 race 는 마라톤과 템포 사이(그 거리 대회 페이스를 모를 때). */
export function stepPace(kind: StepKind, paces: PaceSet): number {
  switch (kind) {
    case "warmup":
    case "cooldown":
    case "easy":
      return (paces.easy[0] + paces.easy[1]) / 2;
    case "long":
      return paces.easy[1] - (paces.easy[1] - paces.easy[0]) * 0.3;
    case "recovery":
      return paces.recovery;
    case "jog":
      return paces.easy[1];
    case "walk":
      return Math.max(WALK_PACE, paces.recovery + 60);
    case "marathon":
      return paces.marathon;
    case "tempo":
      return paces.tempo;
    case "interval":
    case "hill":
      return paces.interval;
    case "repeat":
    case "stride":
      return paces.repeat;
    case "race":
      return paces.race ?? (paces.marathon + paces.tempo) / 2;
  }
}

/** 구간 종류 → 초/km 함수(steps.ts 의 PaceOf). */
export const paceOf = (paces: PaceSet) => (kind: StepKind) => stepPace(kind, paces);

// ── 글자 ──
/** 초/km → "5:05". 5초 단위로 반올림하지 않는다(화면이 고름). */
export function formatPace(secPerKm: number) {
  const value = Math.round(secPerKm);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}
/** 초 → "52:10" · "1:55:00". */
export function formatTime(seconds: number) {
  const value = Math.round(seconds);
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const s = value % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
/** "1:55:00" · "52:10" · "50"(분) → 초. 알 수 없으면 null. */
export function parseTime(text: string): number | null {
  const parts = text.trim().split(":").map((part) => part.trim());
  if (!parts.length || parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
  const nums = parts.map(Number);
  if (nums.length === 1) return nums[0] * 60;
  if (nums.length === 2) return nums[1] < 60 ? nums[0] * 60 + nums[1] : null;
  if (nums.length === 3) return nums[1] < 60 && nums[2] < 60 ? nums[0] * 3600 + nums[1] * 60 + nums[2] : null;
  return null;
}
/** 5초 단위 반올림(화면에 범위를 보일 때). */
export const round5 = (sec: number) => Math.round(sec / 5) * 5;
