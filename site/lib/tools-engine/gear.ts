// 달리기 · 장비 묶음(⑥-4): 케이던스(박자 소리 포함) · 트레드밀 변환 · 언덕 보정(GAP) · 러닝화 주행거리.
import { LIMIT, fail, num, ok, type Result } from "./result";

/** 케이던스(박자 소리): 분당 걸음 → 똑딱 간격(ms). 페이스를 주면 보폭(m)도. 소리는 화면이 Web Audio 로. */
export function cadence(spm: number, pace?: number | null): Result<{ intervalMs: number; strideM: number | null }> {
  if (!num(spm, 120, 230)) return fail("케이던스는 120~230");
  if (pace != null && !num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  return ok({ intervalMs: 60000 / spm, strideM: pace != null ? 1000 / pace / (spm / 60) : null });
}

/** km/h ↔ 페이스(초/km). */
export const kmhToPace = (kmh: number) => 3600 / kmh;
export const paceToKmh = (pace: number) => 3600 / pace;

// ACSM 달리기 식: VO2 = 0.2·v + 0.9·v·경사 + 3.5 (v m/분). 같은 힘의 평지 속도 = v × (1 + 4.5 × 경사).
/** 트레드밀 변환: 속도(km/h) + 경사(%) → 페이스, 같은 힘의 평지 페이스. */
export function treadmill(kmh: number, inclinePct = 0): Result<{ pace: number; flatPace: number; flatKmh: number }> {
  if (!num(kmh, 4, 30)) return fail("속도는 4~30km/h");
  if (!num(inclinePct, 0, 15)) return fail("경사는 0~15%");
  const flatKmh = kmh * (1 + 4.5 * (inclinePct / 100));
  return ok({ pace: kmhToPace(kmh), flatPace: kmhToPace(flatKmh), flatKmh });
}

/** 달리기 힘(J/kg/m) — Minetti 2002 다항식. i = 경사(오르막 +, 0.1 = 10%). */
export const runCost = (i: number) => 155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6;

/** 언덕 보정(GAP): 경사에서의 페이스 → 같은 힘의 평지 페이스. factor > 1 = 평지보다 힘듦. */
export function gradePace(pace: number, gradePct: number): Result<{ flatPace: number; factor: number }> {
  if (!num(pace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  if (!num(gradePct, -30, 30)) return fail("경사는 −30~30%");
  const factor = runCost(gradePct / 100) / runCost(0);
  return ok({ flatPace: pace / factor, factor });
}

export type ShoeState = "괜찮음" | "곧 교체 시기" | "교체 신호";
/** 러닝화 주행거리: 기록(신발 이름 · km)을 신발별로 더한다. 600km 부터 "곧", 800km 부터 "교체 신호". */
export function shoeMileage(runs: readonly { shoe?: string | null; km: number }[], shoes: readonly { name: string; startKm?: number; retireKm?: number }[]): { name: string; km: number; left: number; state: ShoeState }[] {
  return shoes.map((shoe) => {
    const retire = shoe.retireKm ?? 800;
    const km = (shoe.startKm ?? 0) + runs.reduce((sum, run) => (run.shoe === shoe.name && Number.isFinite(run.km) && run.km > 0 ? sum + run.km : sum), 0);
    const state: ShoeState = km >= retire ? "교체 신호" : km >= retire * 0.75 ? "곧 교체 시기" : "괜찮음";
    return { name: shoe.name, km: Math.round(km * 10) / 10, left: Math.max(0, Math.round(retire - km)), state };
  });
}
