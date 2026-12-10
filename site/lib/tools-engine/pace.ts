// 페이스 · 기록 묶음(⑥-4): 페이스 3방향 · 기록 예측 · 스플릿(페이스 밴드) · 단위 · 트랙 랩.
import { RIEGEL_EXPONENT, riegel } from "@/lib/insights/predict";
import { LIMIT, MILE_KM, fail, num, ok, type Result } from "./result";

/** 거리 · 시간 · 페이스 중 둘 → 나머지 하나. 셋 다 주면 거리 · 시간으로 페이스를 다시 잰다. */
export function solvePace(input: { km?: number | null; sec?: number | null; pace?: number | null }): Result<{ km: number; sec: number; pace: number; solved: "km" | "sec" | "pace" }> {
  const { km, sec, pace } = input;
  const has = [km, sec, pace].filter((value) => value != null).length;
  if (has < 2) return fail("거리 · 시간 · 페이스 중 둘을 넣어 주세요");
  if (km != null && !num(km, ...LIMIT.km)) return fail("거리는 0.1~100km");
  if (sec != null && !num(sec, ...LIMIT.sec)) return fail("시간을 다시 확인해 주세요");
  if (pace != null && !num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  if (km != null && sec != null) {
    const value = sec / km;
    return num(value, ...LIMIT.pace) ? ok({ km, sec, pace: value, solved: "pace" as const }) : fail("페이스가 2:00~15:00 밖이에요");
  }
  if (km != null && pace != null) return ok({ km, sec: km * pace, pace, solved: "sec" as const });
  const value = sec! / pace!;
  return num(value, ...LIMIT.km) ? ok({ km: value, sec: sec!, pace: pace!, solved: "km" as const }) : fail("거리가 0.1~100km 밖이에요");
}

/** 기록 예측(리겔 T2 = T1 × (D2/D1)^1.06). */
export function predictTime(fromKm: number, fromSec: number, toKm: number): Result<{ sec: number; pace: number; exponent: number }> {
  if (!num(fromKm, 1, 100) || !num(toKm, 1, 100)) return fail("거리는 1~100km");
  if (!num(fromSec, ...LIMIT.sec) || !num(fromSec / fromKm, ...LIMIT.pace)) return fail("기록을 다시 확인해 주세요");
  const sec = riegel(fromSec, fromKm, toKm);
  return ok({ sec, pace: sec / toKm, exponent: RIEGEL_EXPONENT });
}

export type SplitPlan = "even" | "negative" | "positive";
export type Split = { km: number; /** 이 구간 길이(km) */ len: number; pace: number; /** 지나는 시각(초) */ at: number };

/** 스플릿 · 페이스 밴드. even = 고르게 · negative = 앞 느리게(뒤 빠르게) · positive = 앞 빠르게. spread = 앞뒤 차이(기본 3%). */
export function splits(km: number, sec: number, plan: SplitPlan = "even", every = 1, spread = 0.03): Result<{ rows: Split[]; pace: number }> {
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(sec, ...LIMIT.sec) || !num(sec / km, ...LIMIT.pace)) return fail("목표 기록을 다시 확인해 주세요");
  if (!num(every, 0.2, 10)) return fail("구간은 0.2~10km");
  const count = Math.ceil(km / every - 1e-9);
  const lens = Array.from({ length: count }, (_, i) => Math.min(every, km - i * every));
  const tilt = plan === "even" ? 0 : plan === "negative" ? spread : -spread;
  // 거리 가운데를 기준으로 앞은 +tilt/2, 뒤는 −tilt/2 만큼 곧게 기울인 뒤, 합이 목표 기록이 되게 맞춘다.
  const raw = lens.map((len, i) => {
    const mid = (i * every + len / 2) / km;
    return 1 + tilt * (0.5 - mid);
  });
  const scale = sec / lens.reduce((sum, len, i) => sum + len * raw[i], 0);
  let at = 0;
  const rows = lens.map((len, i) => {
    const pace = raw[i] * scale;
    at += pace * len;
    return { km: Math.min(km, (i + 1) * every), len, pace, at };
  });
  rows[rows.length - 1].at = sec;
  return ok({ rows, pace: sec / km });
}

/** 단위: km ↔ mile, 분/km ↔ 분/mile. */
export const kmToMile = (km: number) => km / MILE_KM;
export const mileToKm = (mile: number) => mile * MILE_KM;
export const pacePerMile = (pacePerKm: number) => pacePerKm * MILE_KM;
export const pacePerKm = (pacePerMileSec: number) => pacePerMileSec / MILE_KM;

export const TRACK_LAPS = [200, 400, 800] as const;
/** 트랙 랩: 페이스(초/km) → 200 · 400 · 800m 랩 시간(초). */
export function trackLaps(pace: number): Result<{ laps: { m: number; sec: number }[] }> {
  if (!num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  return ok({ laps: TRACK_LAPS.map((m) => ({ m, sec: (pace * m) / 1000 })) });
}
