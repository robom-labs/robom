// 훈련 강도 묶음(⑥-4): 훈련 페이스(VDOT) · 심박 구간 · VO2max 추정 · 주간 거리 · 부하.
import { karvonenZones, tanakaMaxHr, type Zone } from "@/lib/insights/zones";
import { paceSetFromRace, type PaceSet } from "@/lib/plan-engine/paces";
import { LIMIT, fail, num, ok, type Result } from "./result";

/** 훈련 페이스: 기록 하나 → 이지 · 마라톤 · 템포 · 인터벌 · 반복(계산은 plan-engine/paces 한 곳). */
export function trainingPaces(km: number, sec: number): Result<{ paces: PaceSet }> {
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(sec, ...LIMIT.sec) || !num(sec / km, ...LIMIT.pace)) return fail("기록을 다시 확인해 주세요");
  return ok({ paces: paceSetFromRace(km, sec) });
}

/** 심박 구간 Z1~Z5(여유심박법). 최대심박은 직접 넣거나 나이로(208 − 0.7 × 나이). 안정심박이 없으면 60 으로 본다. */
export function heartZones(input: { age?: number | null; hrMax?: number | null; hrRest?: number | null }): Result<{ hrMax: number; hrRest: number; fromAge: boolean; zones: Zone[] }> {
  const { age, hrMax, hrRest } = input;
  if (hrMax == null && age == null) return fail("나이나 최대심박을 넣어 주세요");
  if (hrMax != null && !num(hrMax, 120, 230)) return fail("최대심박은 120~230");
  if (hrMax == null && !num(age, 10, 90)) return fail("나이는 10~90");
  if (hrRest != null && !num(hrRest, 30, 110)) return fail("안정심박은 30~110");
  const max = Math.round(hrMax ?? tanakaMaxHr(age!));
  const rest = Math.round(hrRest ?? 60);
  if (rest >= max) return fail("안정심박이 최대심박보다 낮아야 해요");
  return ok({ hrMax: max, hrRest: rest, fromAge: hrMax == null, zones: karvonenZones(max, rest) });
}

/** VO2max 추정 — 12분 달리기(쿠퍼): (m − 504.9) / 44.73. */
export function vo2maxCooper(meters: number): Result<{ vo2max: number }> {
  if (!num(meters, 1000, 5000)) return fail("12분 동안 달린 거리는 1,000~5,000m");
  return ok({ vo2max: (meters - 504.9) / 44.73 });
}
/** VO2max 추정 — 대회 기록에서(= VDOT). */
export function vo2maxRace(km: number, sec: number): Result<{ vo2max: number }> {
  const made = trainingPaces(km, sec);
  return made.ok ? ok({ vo2max: made.paces.vdot }) : made;
}

export type LoadVerdict = "줄어듦" | "알맞음" | "빨리 느는 중" | "급히 늘어남";
/** 주간 거리 · 부하: 지난 주들(최대 4주) 평균과 이번 주. 다음 주는 최근 최고 주의 +10%(또는 +1.5km)까지. */
export function weeklyLoad(pastKm: readonly number[], thisKm: number): Result<{ avg: number; ratio: number; verdict: LoadVerdict; nextMax: number }> {
  const past = pastKm.slice(-4);
  if (!past.length || past.some((km) => !num(km, 0, 400))) return fail("지난 주 거리를 넣어 주세요");
  if (!num(thisKm, 0, 400)) return fail("이번 주 거리는 0~400km");
  const avg = past.reduce((sum, km) => sum + km, 0) / past.length;
  if (avg <= 0) return fail("지난 주 거리가 0이에요");
  const ratio = thisKm / avg;
  const verdict: LoadVerdict = ratio < 0.8 ? "줄어듦" : ratio <= 1.1 ? "알맞음" : ratio <= 1.3 ? "빨리 느는 중" : "급히 늘어남";
  const top = Math.max(thisKm, ...past);
  return ok({ avg, ratio, verdict, nextMax: Math.max(top * 1.1, top + 1.5) });
}
