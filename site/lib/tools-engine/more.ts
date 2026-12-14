// 공통 · 고수 새 도구 계산(MASTER_PLAN_V2 ⑱-9): 물 얼마나 · 응원 시각표 · 출발해요 · 목표에서 거꾸로 · 트레일 환산 거리 · 러닝화 남은 거리.
import { predictTime } from "./pace";
import { trainingPaces } from "./intensity";
import { LIMIT, fail, num, ok, type Result } from "./result";

// ── 물 얼마나 ──
export type WaterLevel = "around" | "carry" | "drink";
/** 달릴 분 + 기온 → 전후 한 컵 · 들고 뛰기 · 들고 뛰며 시간당 0.4~0.8L(ACSM 2007).
 *  60분 아래는 전후만, 90분부터 마시며. 26℃부터(더위 보정 표에서 느려지기 시작하는 칸) 한 단계 올림. */
export function waterPlan(minutes: number, tempC: number): Result<{ level: WaterLevel; perHourL: readonly [number, number] | null; hot: boolean }> {
  if (!num(minutes, 10, 600)) return fail("달릴 시간은 10~600분");
  if (!num(tempC, -20, 45)) return fail("기온은 −20~45℃");
  const hot = tempC >= 26;
  const base = minutes < 60 ? 0 : minutes < 90 ? 1 : 2;
  const level = (["around", "carry", "drink"] as const)[Math.min(2, base + (hot ? 1 : 0))];
  return ok({ level, perHourL: level === "drink" ? [0.4, 0.8] as const : null, hot });
}

// ── 응원 시각표 ──
/** 출발 시각(0시부터 분) + 거리 + 예상 기록(초) → 5km마다(마지막은 결승) 지나는 시각(분, 24시 넘으면 그대로 더함). 고른 페이스. */
export function cheerTimes(startMin: number, km: number, sec: number, every = 5): Result<{ points: { km: number; at: number }[]; pace: number }> {
  if (!num(startMin, 0, 1439)) return fail("출발 시각을 넣어 주세요");
  if (!num(km, 1, 100)) return fail("거리는 1~100km");
  if (!num(sec, ...LIMIT.sec) || !num(sec / km, ...LIMIT.pace)) return fail("예상 기록을 다시 확인해 주세요");
  const pace = sec / km;
  const points: { km: number; at: number }[] = [];
  for (let d = every; d < km - 0.05; d += every) points.push({ km: d, at: startMin + (pace * d) / 60 });
  points.push({ km, at: startMin + sec / 60 });
  return ok({ points: points.map((point) => ({ km: Math.round(point.km * 100) / 100, at: Math.round(point.at) })), pace });
}

// ── 출발해요 ──
/** 지금 시각(분) + 달릴 분 → 끝나는 시각. 카드 글은 화면이 만든다(서버에 아무것도 안 남김). */
export function goOut(nowMin: number, minutes: number): Result<{ start: number; end: number }> {
  if (!num(nowMin, 0, 1439)) return fail("출발 시각을 넣어 주세요");
  if (!num(minutes, 5, 300)) return fail("달릴 시간은 5~300분");
  return ok({ start: Math.round(nowMin), end: Math.round(nowMin + minutes) % 1440 });
}

// ── 목표에서 거꾸로 ──
export const GOAL_DISTANCES = [{ key: "5k", km: 5, label: "5K" }, { key: "10k", km: 10, label: "10K" }, { key: "half", km: 21.0975, label: "하프" }, { key: "full", km: 42.195, label: "풀" }] as const;
/** 목표(거리 · 기록) → 다른 거리에서 필요한 기록(리겔 거꾸로) + 훈련 페이스(VDOT). */
export function reverseGoal(km: number, sec: number): Result<{ need: { key: string; label: string; km: number; sec: number }[]; vdot: number; easy: readonly [number, number]; tempo: number; interval: number }> {
  const paces = trainingPaces(km, sec);
  if (!paces.ok) return paces;
  const need = GOAL_DISTANCES.filter((item) => Math.abs(item.km - km) > 0.01).map((item) => {
    const made = predictTime(km, sec, item.km);
    return { key: item.key, label: item.label, km: item.km, sec: made.ok ? made.sec : Number.NaN };
  }).filter((row) => Number.isFinite(row.sec));
  const p = paces.paces;
  return ok({ need, vdot: p.vdot, easy: p.easy, tempo: p.tempo, interval: p.interval });
}

// ── 트레일 환산 거리(ITRA 노력 점수: km + 오르막 m ÷ 100) ──
export function trailEffort(km: number, upM: number, flatPace?: number | null): Result<{ effortKm: number; sec: number | null }> {
  if (!num(km, 1, 400)) return fail("거리는 1~400km");
  if (!num(upM, 0, 30000)) return fail("오르막 합은 0~30,000m");
  if (flatPace != null && !num(flatPace, ...LIMIT.pace)) return fail("페이스는 2:00~15:00");
  const effortKm = km + upM / 100;
  return ok({ effortKm: Math.round(effortKm * 10) / 10, sec: flatPace != null ? Math.round(effortKm * flatPace) : null });
}

// ── 러닝화 남은 거리 ──
/** 지금까지 km + 한 주 km → 600km 부터 "곧", 800km 부터 "교체 신호"(gear.ts shoeMileage 와 같은 선) · 남은 주. */
export function shoeLife(nowKm: number, weekKm: number, retireKm = 800): Result<{ leftKm: number; weeks: number | null; state: "괜찮음" | "곧 교체 시기" | "교체 신호"; ratio: number }> {
  if (!num(nowKm, 0, 5000)) return fail("지금까지 거리는 0~5,000km");
  if (!num(weekKm, 1, 300)) return fail("한 주 거리는 1~300km");
  if (!num(retireKm, 300, 1500)) return fail("바꿀 거리는 300~1,500km");
  const leftKm = Math.max(0, Math.round(retireKm - nowKm));
  const state = nowKm >= retireKm ? "교체 신호" : nowKm >= retireKm * 0.75 ? "곧 교체 시기" : "괜찮음";
  return ok({ leftKm, weeks: leftKm > 0 ? Math.ceil(leftKm / weekKm) : null, state, ratio: Math.min(1, nowKm / retireKm) });
}
