// 실력 예측(MASTER_PLAN §17-2, 공식은 research-v24/R7 §3 F1·F2·F4).
// 근거 3가지 — 최근 기록(대니얼스 VDOT, 리겔은 견주기용) · 기기 VO2max(내 기록으로 맞춘 차이) · 같은 심박 속도(효율) —
// 마다 예상 시간 Tᵢ 와 오차 σᵢ 를 정하고, 무게 1/σᵢ² 로 로그 평균을 내 가운데 값과 범위(약 68%)를 낸다.
import { clamp, median } from "./stats";

// ── F1. 리겔 ──
export const RIEGEL_EXPONENT = 1.06;

/** 리겔 공식: 거리 d1(m)을 t1 초에 달렸을 때 거리 d2 의 예상 초. */
export function riegel(t1: number, d1: number, d2: number, exponent = RIEGEL_EXPONENT) {
  return t1 * (d2 / d1) ** exponent;
}

/** 풀코스는 아마추어에게 너무 빠르게 나와 주간 거리로 지수를 올린다(R7 F1): 40km 미만 1.10, 60km 미만 1.08. */
export function riegelExponent(meters: number, weeklyKm: number | null) {
  if (meters < 42_000 || weeklyKm == null) return RIEGEL_EXPONENT;
  return weeklyKm < 40 ? 1.1 : weeklyKm < 60 ? 1.08 : RIEGEL_EXPONENT;
}

// ── F2. 대니얼스·길버트 ──
/** 속도 v(m/분)로 달릴 때 드는 산소(ml/kg/분) */
export const vo2Cost = (v: number) => -4.6 + 0.182258 * v + 0.000104 * v * v;
/** t 분 동안 버틸 수 있는 VO2max 비율 */
export const sustainableFraction = (minutes: number) => 0.8 + 0.1894393 * Math.exp(-0.012778 * minutes) + 0.2989558 * Math.exp(-0.1932605 * minutes);

/** 기록(거리 m, 초) → VDOT */
export function vdotFromRace(meters: number, seconds: number) {
  const minutes = seconds / 60;
  return vo2Cost(meters / minutes) / sustainableFraction(minutes);
}

/** VDOT → 거리 m 의 예상 초(이분법 60번, 시간이 길수록 VDOT 가 작아진다). */
export function raceTimeFromVdot(vdot: number, meters: number) {
  let lo = meters * 0.12;
  let hi = meters * 1.8;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (vdotFromRace(meters, mid) > vdot) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 산소 vo2(ml/kg/분)를 쓰는 속도(m/분): 이차식 0.000104v² + 0.182258v − (4.6 + vo2) = 0 */
export function speedAtVo2(vo2: number) {
  const a = 0.000104;
  const b = 0.182258;
  return (-b + Math.sqrt(b * b + 4 * a * (4.6 + vo2))) / (2 * a);
}

// ── 기기 VO2max → VDOT (R7 F2) ──
/** 기기 값과 내 기록 VDOT 의 차(offset)를 자르는 폭. 손목 기기는 아마추어 기록보다 꽤 높게 나오는 일이 많아 넉넉히 둔다. */
export const DEVICE_OFFSET_LIMIT = 10;

/** 대회마다 (VDOT_대회 − 그날 기기 VO2max)의 중앙값, ±한도로 자름. 대회가 없으면 0. */
export function deviceOffset(pairs: readonly { raceVdot: number; deviceVo2max: number }[]) {
  if (!pairs.length) return 0;
  return clamp(median(pairs.map((p) => p.raceVdot - p.deviceVo2max)), -DEVICE_OFFSET_LIMIT, DEVICE_OFFSET_LIMIT);
}

/** VDOT_기기 = 최근 28일 기기 VO2max 중앙값 + offset. 한 번에 3 넘게 뛴 값은 버린다. */
export function vdotFromDevice(recentVo2max: readonly number[], offset: number) {
  const kept: number[] = [];
  for (const v of recentVo2max) if (!kept.length || Math.abs(v - kept[kept.length - 1]) <= 3) kept.push(v);
  return kept.length ? median(kept) + offset : null;
}

// ── F4. 근거 합치기 ──
export type BaseKey = "race" | "device" | "hr";
export type Base = { key: BaseKey; sec: number; sigma: number };

export const SIGMA = { device: 0.06, deviceWithOffset: 0.045, hr: 0.05, floor: 0.015 } as const;
/** 대회 기록의 오차: 0.02 + 0.015·|ln(D2/D1)| + 0.01·(지난 주 ÷ 8) */
export const raceSigma = (fromMeters: number, toMeters: number, weeksAgo: number) => 0.02 + 0.015 * Math.abs(Math.log(toMeters / fromMeters)) + 0.01 * (weeksAgo / 8);

export type Blend = { center: number; low: number; high: number; sigma: number; shares: { key: BaseKey; sec: number; share: number }[] };

export function blendBases(bases: readonly Base[]): Blend | null {
  const used = bases.filter((b) => Number.isFinite(b.sec) && b.sec > 0 && b.sigma > 0);
  if (!used.length) return null;
  const w = used.map((b) => 1 / b.sigma ** 2);
  const total = w.reduce((s, v) => s + v, 0);
  const L = used.reduce((s, b, i) => s + w[i] * Math.log(b.sec), 0) / total;
  const sigmaC = Math.sqrt(1 / total);
  const spread = Math.sqrt(used.reduce((s, b, i) => s + w[i] * (Math.log(b.sec) - L) ** 2, 0) / total);
  const sigma = Math.max(SIGMA.floor, Math.sqrt(sigmaC ** 2 + spread ** 2));
  const center = Math.exp(L);
  return { center, low: center * (1 - sigma), high: center * (1 + sigma), sigma, shares: used.map((b, i) => ({ key: b.key, sec: b.sec, share: w[i] / total })) };
}

/** 보여 줄 때 맞추는 단위: 5K·10K 10초, 하프·풀 1분 */
export const roundFor = (meters: number, seconds: number) => {
  const unit = meters > 15_000 ? 60 : 10;
  return Math.round(seconds / unit) * unit;
};

export type PredictInput = {
  /** 가장 좋은 최근 기록(26주 안 대회·최선 기록) */
  race: { meters: number; sec: number; weeksAgo: number } | null;
  /** 기기 VDOT(offset 반영)과 offset 이 있었는지 */
  device: { vdot: number; withOffset: boolean } | null;
  /** 심박으로 본 VO2max(F3) */
  hrVdot: number | null;
  /** 풀코스 보정용: 최근 8주 가장 긴 달리기(km) */
  longestKm?: number | null;
};

export type Prediction = Blend & { meters: number; raceVdot: number | null; riegelSec: number | null; nowVdot: number };

/** 거리 하나의 예측. 근거가 하나도 없으면 null. */
export function predictRace(meters: number, input: PredictInput): Prediction | null {
  const bases: Base[] = [];
  let raceVdot: number | null = null;
  let riegelSec: number | null = null;
  if (input.race) {
    raceVdot = vdotFromRace(input.race.meters, input.race.sec);
    riegelSec = riegel(input.race.sec, input.race.meters, meters);
    bases.push({ key: "race", sec: raceTimeFromVdot(raceVdot, meters), sigma: raceSigma(input.race.meters, meters, input.race.weeksAgo) });
  }
  if (input.device) bases.push({ key: "device", sec: raceTimeFromVdot(input.device.vdot, meters), sigma: input.device.withOffset ? SIGMA.deviceWithOffset : SIGMA.device });
  if (input.hrVdot != null) bases.push({ key: "hr", sec: raceTimeFromVdot(input.hrVdot, meters), sigma: SIGMA.hr });
  let blend = blendBases(bases);
  if (!blend) return null;
  // 풀코스: 최근 8주 가장 긴 달리기가 25km 안 되면 가운데 +3%, σ +0.02 (R7 F4)
  if (meters > 42_000 && input.longestKm != null && input.longestKm < 25) {
    const center = blend.center * 1.03;
    const sigma = blend.sigma + 0.02;
    blend = { ...blend, center, sigma, low: center * (1 - sigma), high: center * (1 + sigma) };
  }
  return { ...blend, meters, raceVdot, riegelSec, nowVdot: vdotFromRace(meters, blend.center) };
}
