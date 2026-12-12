// 러닝 도구 식 한 곳(대개편 11b · research/tools-spec.md). 모두 브라우저 안 계산 — 서버·API 0.
// 다른 모듈을 부르지 않는다(node 시험에서 바로 읽음). 시간은 초, 거리는 km, 페이스는 초/km 로 주고받는다.
// 화면 글(단위·마일)은 부르는 쪽이 lib/format · useUnits() 로 만든다.

export const MILE_KM = 1.609344;

/** 대회 거리 4개(도구 칩 순서). key 는 주소(?d=)에 쓰는 이름. */
export const RACE_DISTANCES = [
  { key: "5k", label: "5K", km: 5 },
  { key: "10k", label: "10K", km: 10 },
  { key: "half", label: "하프", km: 21.0975 },
  { key: "full", label: "풀", km: 42.195 },
] as const;
export type RaceKey = (typeof RACE_DISTANCES)[number]["key"];

/** 주소·저장 글 → km. "half"·"10k" 같은 이름이나 "7.5" 같은 숫자(km). 못 읽으면 null. */
export function distanceKm(text: string | null | undefined): number | null {
  if (!text) return null;
  const named = RACE_DISTANCES.find((item) => item.key === text);
  if (named) return named.km;
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) && value > 0 && value <= 400 ? value : null;
}

const finite = (value: number) => Number.isFinite(value) && value > 0;
const round = (value: number, digits = 0) => { const f = 10 ** digits; return Math.round(value * f) / f; };

// ── 시간 칸 ──────────────────────────────────────────────

export type ClockCheck = { sec: number; error?: undefined } | { sec?: undefined; error: "empty" | "number" | "range" | "zero" };

/** 시·분·초 칸(글자 그대로) → 초. 빈칸은 0, 분·초는 0~59(넘으면 말없이 바꾸지 않고 "range"). 모두 비면 "empty". */
export function clockFromParts(h: string, m: string, s: string): ClockCheck {
  const parts = [h, m, s].map((part) => part.trim());
  if (parts.every((part) => part === "")) return { error: "empty" };
  if (parts.some((part) => part !== "" && !/^\d+$/.test(part))) return { error: "number" };
  const [hh, mm, ss] = parts.map((part) => (part === "" ? 0 : Number(part)));
  if (mm > 59 || ss > 59 || hh > 99) return { error: "range" };
  const sec = hh * 3600 + mm * 60 + ss;
  return sec > 0 ? { sec } : { error: "zero" };
}

/** 분·초 칸 → 초(페이스). 초는 0~59. */
export const paceFromParts = (m: string, s: string): ClockCheck => clockFromParts("", m, s);

/** 초 → 시·분·초 칸 글. 1시간 안쪽이면 시 칸은 "". */
export function partsOf(sec: number): { h: string; m: string; s: string } {
  const total = finite(sec) ? Math.round(sec) : 0;
  const h = Math.floor(total / 3600);
  return { h: h ? String(h) : "", m: String(Math.floor((total % 3600) / 60)), s: String(total % 60).padStart(2, "0") };
}

/** 주소의 "1:45:00"·"50:00"·"4:59" → 초. 못 읽으면 null. */
export function parseClock(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [, h, m, s] = match;
  if (Number(s) > 59 || (h !== undefined && Number(m) > 59)) return null;
  const sec = Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s);
  return sec > 0 ? sec : null;
}

/** 초 → "1:45:00" · "50:00" · "4:59"(반올림). */
export function clockText(sec: number): string {
  const total = finite(sec) ? Math.round(sec) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

// ── 1. 페이스 계산기 ─────────────────────────────────────

/** 기록 ÷ 거리 = 1km 페이스(초). */
export const paceOf = (sec: number, km: number) => (finite(sec) && finite(km) ? sec / km : 0);
/** 페이스 × 거리 = 기록(초). */
export const timeAt = (paceSec: number, km: number) => (finite(paceSec) && finite(km) ? paceSec * km : 0);
/** 1km 페이스(초) → 시속 km. */
export const speedOf = (paceSec: number) => (finite(paceSec) ? 3600 / paceSec : 0);
/** 시속 km → 1km 페이스(초). */
export const paceOfSpeed = (kmh: number) => (finite(kmh) ? 3600 / kmh : 0);

/** 같은 빠르기를 유지하면 대회 거리 4개 기록(예측이 아니라 곱하기). */
export function sameSpeedTimes(paceSec: number) {
  return RACE_DISTANCES.map((item) => ({ ...item, sec: timeAt(paceSec, item.km) }));
}

// ── 2. 기록 예측(리겔) ───────────────────────────────────

export const RIEGEL_EXPONENT = 1.06;

/** T₂ = T₁ × (D₂ ÷ D₁)^1.06 */
export function riegel(sec: number, fromKm: number, toKm: number, exponent = RIEGEL_EXPONENT): number {
  if (!finite(sec) || !finite(fromKm) || !finite(toKm)) return 0;
  return sec * (toKm / fromKm) ** exponent;
}

/** 리겔 식이 맞는 범위: 3분 이상 4시간 이하 기록. */
export const predictInRange = (sec: number) => sec >= 180 && sec <= 4 * 3600;

// ── 3. 다니엘스 방식(달리기 실력 숫자) ────────────────────

/** 빠르기 v(m/분)에 필요한 산소. */
export const vo2Cost = (v: number) => -4.6 + 0.182258 * v + 0.000104 * v * v;
/** t분 동안 버틸 수 있는 비율. */
export const sustainable = (tMin: number) => 0.8 + 0.1894393 * Math.exp(-0.012778 * tMin) + 0.2989558 * Math.exp(-0.1932605 * tMin);

/** 거리·기록 → 달리기 실력 숫자(VDOT 와 같은 식). */
export function runScore(sec: number, km: number): number {
  if (!finite(sec) || !finite(km)) return 0;
  const tMin = sec / 60;
  return vo2Cost((km * 1000) / tMin) / sustainable(tMin);
}

/** 필요 산소 → 빠르기(m/분). vo2Cost 의 역. */
export function speedForVo2(vo2: number): number {
  const a = 0.000104, b = 0.182258, c = -4.6 - vo2;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

/** 실력 숫자로 거리 기록(초) 예측 — 반으로 나눠 찾기(실력 숫자는 기록이 길수록 줄어드는 한 방향). */
export function danielsTime(score: number, km: number): number {
  if (!finite(score) || !finite(km)) return 0;
  let lo = 60, hi = 60 * 60 * 12;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (runScore(mid, km) > score) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 실력 숫자 → 훈련 페이스(초/km). 쉬운 달리기는 범위(느림~빠름). 마라톤은 같은 숫자로 예측한 풀코스 평균. */
export const TRAINING_RATIO = { easySlow: 0.62, easyFast: 0.7, threshold: 0.88, interval: 0.98, repetition: 1.05 } as const;
export function trainingPaces(score: number) {
  const at = (ratio: number) => 60000 / speedForVo2(score * ratio);
  return {
    easy: { slow: at(TRAINING_RATIO.easySlow), fast: at(TRAINING_RATIO.easyFast) },
    marathon: danielsTime(score, 42.195) / 42.195,
    threshold: at(TRAINING_RATIO.threshold),
    interval: at(TRAINING_RATIO.interval),
    repetition: at(TRAINING_RATIO.repetition),
  };
}

/** 화면에 보이는 실력 숫자(소수 한 자리). 훈련 페이스는 이 값으로 계산해 화면 숫자와 표가 맞는다. */
export const roundScore = (score: number) => round(score, 1);

/** 대회 기록 → 실력 숫자(한 자리) + 훈련 페이스. */
export function trainingFromRace(sec: number, km: number) {
  const score = roundScore(runScore(sec, km));
  return { score, paces: trainingPaces(score) };
}

/** 기록 예측 한 줄: 리겔·다니엘스 두 값과 범위(빠른 값~느린 값). */
export function predictRow(sec: number, fromKm: number, toKm: number) {
  const r = riegel(sec, fromKm, toKm);
  const d = danielsTime(runScore(sec, fromKm), toKm);
  return { riegel: r, daniels: d, fast: Math.min(r, d), slow: Math.max(r, d) };
}

// ── 4. 심박 구간(카르보넨) ───────────────────────────────

/** 나이 → 최대 심박(타나카 208 − 0.7 × 나이). */
export const maxHrOfAge = (age: number) => (finite(age) ? 208 - 0.7 * age : 0);

export const HR_ZONES = [
  { zone: 1, from: 0.5, to: 0.6, name: "회복", note: "걷듯 편하게" },
  { zone: 2, from: 0.6, to: 0.7, name: "쉬운 달리기", note: "말하며 달릴 수 있어요" },
  { zone: 3, from: 0.7, to: 0.8, name: "보통", note: "짧은 말만" },
  { zone: 4, from: 0.8, to: 0.9, name: "역치", note: "숨이 차요" },
  { zone: 5, from: 0.9, to: 1, name: "최대", note: "몇 분만" },
] as const;

/** 최대·안정 심박 → 5구간 경계(회/분, 반올림). 안정 심박이 없으면 0(최대 심박 % 방식). */
export function hrZones(maxHr: number, restHr = 0) {
  if (!finite(maxHr)) return [];
  const rest = finite(restHr) && restHr < maxHr ? restHr : 0;
  const at = (ratio: number) => Math.round(rest + (maxHr - rest) * ratio);
  return HR_ZONES.map((item) => ({ ...item, low: at(item.from), high: at(item.to) }));
}

// ── 5. 대회 구간표 ───────────────────────────────────────

/** 이븐(s=0)·네거티브(s=0.01~0.02) 앞·뒤 절반 페이스. 합은 목표와 같다. */
export function splitPaces(goalSec: number, km: number, s = 0) {
  const p = paceOf(goalSec, km);
  return { even: p, first: p * (1 + s / 2), second: p * (1 - s / 2) };
}

/** 그 지점(km)을 지나는 시각(초). */
export function passTime(goalSec: number, km: number, at: number, s = 0): number {
  const { first, second } = splitPaces(goalSec, km, s);
  const half = km / 2;
  const x = Math.min(Math.max(at, 0), km);
  return x <= half ? x * first : half * first + (x - half) * second;
}

/** 구간표: step km 마다 + 하프 지점 + 결승. */
export function splitTable(goalSec: number, km: number, s = 0, step = km > 21.1 ? 5 : 1) {
  if (!finite(goalSec) || !finite(km)) return [];
  const marks = new Set<number>();
  for (let x = step; x < km - 1e-9; x += step) marks.add(round(x, 3));
  if (km >= 10) marks.add(km / 2);
  marks.add(km);
  return [...marks].sort((a, b) => a - b).map((at) => ({ km: at, sec: passTime(goalSec, km, at, s), half: Math.abs(at - km / 2) < 1e-3 && at !== km, finish: at === km }));
}

// ── 6. 물·젤 계획 ────────────────────────────────────────

/** 달리는 시간에 맞는 시간당 탄수화물 기본값(g)과 범위. */
export function carbRate(sec: number) {
  const h = sec / 3600;
  if (h < 0.75) return { rate: 0, low: 0, high: 0 };
  if (h < 1) return { rate: 0, low: 0, high: 30 };
  if (h <= 2.5) return { rate: 45, low: 30, high: 60 };
  return { rate: 60, low: 60, high: 90 };
}

/** 젤 수 = 올림((시간 − 45분) × 시간당 g ÷ 젤 g). 첫 젤은 45분, 그 뒤 젤 g ÷ 시간당 g 마다. */
export function fuelPlan(sec: number, gelGrams = 25, ratePerHour = carbRate(sec).rate) {
  const h = sec / 3600;
  const ok = finite(sec) && finite(gelGrams);
  const count = ok && h >= 0.75 && finite(ratePerHour) ? Math.ceil(round((h - 0.75) * ratePerHour / gelGrams, 6)) : 0;
  const every = count ? (gelGrams / ratePerHour) * 3600 : 0;
  const times = Array.from({ length: count }, (_, i) => 45 * 60 + i * every);
  return {
    count,
    times,
    /** 물 시간당 0.4~0.8L → 대회 전체 범위(L, 소수 한 자리) */
    water: { low: round(h * 0.4, 1), high: round(h * 0.8, 1) },
    /** 2시간 넘으면 소금기(스포츠음료) */
    salt: h > 2,
  };
}

// ── 7. 러닝머신 ──────────────────────────────────────────

/** 러닝머신 표: 시속 from~to, step 간격 → 페이스(초/km). 마일 표면 시속 마일 → 초/마일. */
export function treadmillTable(from = 6, to = 16, step = 0.5) {
  const rows: { speed: number; pace: number }[] = [];
  for (let v = from; v <= to + 1e-9; v += step) rows.push({ speed: round(v, 1), pace: 3600 / v });
  return rows;
}

// ── 8. 더위·추위 보정 ────────────────────────────────────

export type HeatBand = { key: "cold" | "best" | "mild" | "warm" | "hot" | "stop"; low: number; high: number; label: string };

/** 기온(°C)·습도(%) → 느려지는 폭(어림 범위). 31°C 넘으면 숫자 없이 "stop". */
export function heatBand(tempC: number, humidity = 50): HeatBand {
  const t = Math.round(tempC);
  if (t >= 31) return { key: "stop", low: 0, high: 0, label: "빠른 훈련은 미루기" };
  if (t >= 26) return humidity > 70 ? { key: "hot", low: 0.06, high: 0.08, label: "많이 더워요" } : { key: "hot", low: 0.04, high: 0.08, label: "많이 더워요" };
  if (t >= 21) return { key: "warm", low: 0.02, high: 0.04, label: "더워요" };
  if (t >= 16) return { key: "mild", low: 0, high: 0.02, label: "조금 따뜻해요" };
  if (t >= 0) return { key: "best", low: 0, high: 0, label: "달리기 좋은 기온" };
  return { key: "cold", low: 0, high: 0.03, label: "추워요" };
}

/** 평소 페이스(초/km) → 보정 페이스 범위. stop 이면 null. */
export function heatPace(paceSec: number, tempC: number, humidity = 50) {
  const band = heatBand(tempC, humidity);
  if (band.key === "stop" || !finite(paceSec)) return { band, slow: null, fast: null };
  return { band, fast: paceSec * (1 + band.low), slow: paceSec * (1 + band.high) };
}

// ── 9. 트랙 ──────────────────────────────────────────────

export const TRACK_REPS = [200, 400, 800, 1000, 1200, 1600] as const;
/** 반복 거리(m) 시각 = 페이스(초/km) × 거리 ÷ 1000. */
export const repTime = (paceSec: number, meters: number) => (finite(paceSec) ? (paceSec * meters) / 1000 : 0);
/** 1레인 밖으로 한 레인마다 한 바퀴가 약 7.7m 길어짐(2π × 1.22m). */
export const LANE_EXTRA_M = 2 * Math.PI * 1.22;

// ── 10. 케이던스·보폭 ───────────────────────────────────

/** 보폭(m) = 빠르기(m/분) ÷ 케이던스(걸음/분). */
export function strideOf(paceSec: number, cadence: number): number {
  if (!finite(paceSec) || !finite(cadence)) return 0;
  return (1000 / (paceSec / 60)) / cadence;
}

// ── 11. 칼로리(ACSM 달리기 식) ──────────────────────────

/** VO₂(mL/kg/분) = 0.2·S + 0.9·S·G + 3.5 · kcal/분 = VO₂ × kg ÷ 1000 × 5. net 은 쉴 때 몫(3.5) 뺀 값. */
export function runKcal(kg: number, km: number, sec: number, grade = 0) {
  if (!finite(kg) || !finite(km) || !finite(sec)) return { total: 0, net: 0, rough: 0 };
  const min = sec / 60;
  const S = (km * 1000) / min;
  const G = Number.isFinite(grade) && grade > 0 ? grade : 0;
  const work = 0.2 * S + 0.9 * S * G;
  const perMin = (vo2: number) => (vo2 * kg) / 1000 * 5;
  return { total: perMin(work + 3.5) * min, net: perMin(work) * min, rough: kg * km };
}
