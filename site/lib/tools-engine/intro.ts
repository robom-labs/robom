// 입문 도구 계산(MASTER_PLAN_V2 ⑱-9 · findings 5-1 3-2). 전부 브라우저 안 계산 · 몸 값은 기기에만.
// 숫자는 공개 근거가 있는 것만: 걷기 빠르기(CADENCE-Adults 2019) · MET(Compendium 2011) · 해 시각(NOAA 식) · 트랙(세계육상 레인 폭 1.22m)
// · 초보 프로그램 길이(⑱-2: 걷기부터 4주 · 처음 달리기 8주 · 5K 첫 완주 8주).
import type { WalkSpeed } from "@/lib/blocks/types";
import type { Phase } from "@/lib/train-timer";
import { fail, num, ok, type Result } from "./result";

// ── 걷뛰 타이머 ──
export type WalkRunRatio = { key: string; label: string; run: number; walk: number };
/** 달리기 : 걷기 비율 칩(⑱-9 훈련 · 러닝/걷기). 초. */
export const WALK_RUN_RATIOS: readonly WalkRunRatio[] = [
  { key: "r30w120", label: "30초:2분", run: 30, walk: 120 },
  { key: "1-2", label: "1:2", run: 60, walk: 120 },
  { key: "1-1", label: "1:1", run: 60, walk: 60 },
  { key: "2-1", label: "2:1", run: 120, walk: 60 },
  { key: "3-1", label: "3:1", run: 180, walk: 60 },
  { key: "5-1", label: "5:1", run: 300, walk: 60 },
];
export const WALK_RUN_MINUTES = [10, 20, 30, 40] as const;

/** 전체 시간(분) + 비율 → 달리기 · 걷기 차례(train-timer Phase). 남는 시간은 마지막 걷기에 붙인다(전체 = 넣은 분). */
export function walkRunPlan(totalMin: number, ratioKey: string): Result<{ phases: Phase[]; rounds: number; run: number; walk: number; totalSec: number }> {
  const ratio = WALK_RUN_RATIOS.find((item) => item.key === ratioKey);
  if (!ratio) return fail("달리기 : 걷기 비율을 골라 주세요");
  if (!num(totalMin, 5, 90)) return fail("전체 시간은 5~90분");
  const total = Math.round(totalMin * 60);
  const rounds = Math.max(1, Math.floor(total / (ratio.run + ratio.walk)));
  const phases: Phase[] = [];
  for (let i = 0; i < rounds; i += 1) {
    phases.push({ type: "work", name: "달리기", sec: ratio.run, group: i, rep: i + 1, reps: rounds });
    phases.push({ type: "rest", name: "걷기", sec: ratio.walk, group: i, rep: i + 1, reps: rounds });
  }
  const left = total - rounds * (ratio.run + ratio.walk);
  if (left > 0) phases[phases.length - 1] = { ...phases[phases.length - 1], sec: ratio.walk + left };
  if (left < 0) phases[phases.length - 1] = { ...phases[phases.length - 1], sec: Math.max(1, ratio.walk + left) };
  return ok({ phases, rounds, run: ratio.run, walk: ratio.walk, totalSec: phases.reduce((sum, phase) => sum + phase.sec, 0) });
}

// ── 내 편한 속도(말하기 시험) ──
export type Breath = "talk" | "short" | "none";
export const BREATH_NAME: Record<Breath, string> = { talk: "말 술술", short: "짧은 말", none: "말 못 함" };
export type EasyVerdict = "keep" | "slower" | "walk";
/** 3분 뛰어 본 숨 + (선택) 그때 속도 km/h → 그대로 · 더 천천히 · 걷기 섞기. 편한 속도는 "말 술술"일 때만 정한다. */
export function easyPace(breath: Breath, kmh?: number | null): Result<{ verdict: EasyVerdict; easyKmh: number | null; pace: number | null }> {
  if (!(breath in BREATH_NAME)) return fail("숨 얼굴을 골라 주세요");
  if (kmh != null && !num(kmh, 3, 20)) return fail("속도는 3~20km/h");
  const verdict: EasyVerdict = breath === "talk" ? "keep" : breath === "short" ? "slower" : "walk";
  const easyKmh = verdict === "keep" && kmh != null ? kmh : null;
  return ok({ verdict, easyKmh, pace: easyKmh ? 3600 / easyKmh : null });
}

// ── 걷기 빠르기(두드려 재기) · 케이던스 소리 ──
/** 분당 걸음 → 걷기 빠르기 3단(CADENCE-Adults: 100걸음 ≈ 보통 세기 · 130걸음 ≈ 센 세기). */
export const walkBand = (spm: number): WalkSpeed => (spm < 100 ? "easy" : spm < 130 ? "brisk" : "fast");
/** 두드린 때(ms) → 분당 걸음. 마지막 12번의 간격 가운데 값으로(한 번 늦게 눌러도 덜 흔들림). 4번 넘게 두드려야. */
export function tapCadence(times: readonly number[]): Result<{ spm: number; band: WalkSpeed; taps: number }> {
  const recent = times.slice(-13);
  if (recent.length < 5) return fail("발 디딜 때마다 5번 넘게 두드려 주세요");
  const gaps = recent.slice(1).map((t, i) => t - recent[i]).filter((gap) => gap > 0).sort((a, b) => a - b);
  if (gaps.length < 4) return fail("다시 두드려 주세요");
  const mid = gaps[Math.floor(gaps.length / 2)];
  const spm = Math.round(60000 / mid);
  if (!num(spm, 40, 250)) return fail("간격이 너무 길거나 짧아요. 다시 두드려 주세요");
  return ok({ spm, band: walkBand(spm), taps: recent.length });
}
/** 케이던스 소리 범위(⑱-9): 달리기 150~220 · 걷기 100~150. */
export const METRONOME_RANGE = { run: [150, 220], walk: [100, 150] } as const;
export function metronome(bpm: number, mode: "run" | "walk"): Result<{ intervalMs: number }> {
  const [lo, hi] = METRONOME_RANGE[mode];
  if (!num(bpm, lo, hi)) return fail(`${mode === "run" ? "달리기" : "걷기"}는 ${lo}~${hi}`);
  return ok({ intervalMs: 60000 / bpm });
}

// ── 주 몇 번 · 무슨 요일 ──
export const WEEKDAY = ["월", "화", "수", "목", "금", "토", "일"] as const;
const better = (a: readonly number[], b: readonly number[]) => {
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
};
/** 주 n번 + 안 되는 요일(0 = 월 … 6 = 일) → 달리는 요일. 이틀 연달아 뛰지 않게, 그 안에서 가장 고르게(다음 주 월요일과의 사이까지 봄). */
export function pickRunDays(count: number, blocked: readonly number[]): Result<{ days: number[] }> {
  if (![2, 3, 4].includes(count)) return fail("주 2 · 3 · 4번 중에 골라 주세요");
  const off = new Set(blocked.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6));
  let best: { days: number[]; score: number[] } | null = null;
  for (let mask = 0; mask < 128; mask += 1) {
    const days = [0, 1, 2, 3, 4, 5, 6].filter((day) => mask & (1 << day));
    if (days.length !== count || days.some((day) => off.has(day))) continue;
    if (days.some((day, i) => i > 0 && day - days[i - 1] === 1)) continue;
    const gaps = days.map((day, i) => (i + 1 < days.length ? days[i + 1] : days[0] + 7) - day);
    // 가장 짧은 사이가 길수록 · 주말(토 · 일)을 하나 넣을수록 · 앞 요일일수록
    const score = [Math.min(...gaps), days.some((day) => day >= 5) ? 1 : 0, -days.reduce((sum, day) => sum * 8 + day, 0)];
    if (!best || better(score, best.score)) best = { days, score };
  }
  if (!best) return fail("안 되는 요일이 많아요. 하나를 풀거나 횟수를 줄여 주세요");
  return ok({ days: best.days });
}

// ── 처음 준비물 ──
export type KitItem = { key: string; label: string };
/** 그림 체크 카드 3줄(findings 5-1 #4). 상품 · 브랜드 없음. */
export function firstKit(when: "day" | "night"): { must: KitItem[]; nice: KitItem[]; night: KitItem[] } {
  return {
    must: [{ key: "shoes", label: "운동화" }, { key: "socks", label: "양말" }, { key: "clothes", label: "편한 옷" }],
    nice: [{ key: "pocket", label: "폰 넣을 곳" }, { key: "cap", label: "모자" }, { key: "water", label: "물" }],
    night: when === "night" ? [{ key: "bright", label: "밝은 옷" }, { key: "lamp", label: "라이트" }] : [],
  };
}

// ── 러닝화 고르기 ──
export type ShoeSurface = "road" | "treadmill" | "trail";
export type ShoePick = { kind: "road" | "trail"; wide: boolean; rotate: boolean; checks: readonly string[] };
/** 어디서 · 주 몇 번 · 발볼 → 종류 카드 + 매장에서 볼 것(편한 느낌이 먼저 — Nigg 2015 · 여러 켤레 번갈아 — Malisoux 2015). */
export function shoePick(surface: ShoeSurface, perWeek: number, width: "normal" | "wide"): Result<ShoePick> {
  if (!["road", "treadmill", "trail"].includes(surface)) return fail("어디서 달리는지 골라 주세요");
  if (!num(perWeek, 1, 7)) return fail("주 1~7번");
  return ok({ kind: surface === "trail" ? "trail" : "road", wide: width === "wide", rotate: perWeek >= 4, checks: ["comfort", "thumb", "evening", width === "wide" ? "wide" : "width"] });
}

// ── 몇 바퀴 ──
/** 레인 n 한 바퀴(m): 400 + 2π × 1.22 × (n − 1). */
export const laneLapM = (lane: number) => 400 + 2 * Math.PI * 1.22 * (lane - 1);
/** 목표 거리(km) 또는 목표 분 + 1km 시간(초) → 바퀴 수. */
export function lapsFor(lane: number, target: { km: number } | { min: number; pace: number }): Result<{ lapM: number; meters: number; laps: number; whole: number }> {
  if (!Number.isInteger(lane) || !num(lane, 1, 8)) return fail("레인은 1~8");
  let meters: number;
  if ("km" in target) {
    if (!num(target.km, 0.2, 42.195)) return fail("목표 거리는 0.2~42km");
    meters = target.km * 1000;
  } else {
    if (!num(target.min, 5, 180)) return fail("목표 시간은 5~180분");
    if (!num(target.pace, 180, 1200)) return fail("1km 시간은 3~20분");
    meters = (target.min * 60 * 1000) / target.pace;
  }
  const lapM = laneLapM(lane);
  const laps = meters / lapM;
  return ok({ lapM, meters, laps, whole: Math.round(laps * 10) / 10 });
}

// ── 30분 달리기까지 · 첫 대회 ──
export type RunNow = "none" | "short" | "mid" | "long";
/** 수준 고르기와 같은 물음(⑱-2): 아직 · 1~5분 · 10~20분 · 30분 넘게. */
export const RUN_NOW_NAME: Record<RunNow, string> = { none: "아직", short: "1~5분", mid: "10~20분", long: "30분 넘게" };
/** 초보 프로그램 길이(⑱-2). 10~20분이면 8주 프로그램의 뒤 절반부터. */
export const PROGRAM_WEEKS = { walk: 4, firstRun: 8, first5k: 8 } as const;

export function toThirty(now: RunNow, perWeek: number): Result<{ weeks: number; steps: { name: string; weeks: number }[]; sessions: number }> {
  if (!(now in RUN_NOW_NAME)) return fail("지금 얼마나 이어 달리는지 골라 주세요");
  if (perWeek !== 2 && perWeek !== 3) return fail("주 2번이나 3번");
  const steps =
    now === "none" ? [{ name: "걷기부터", weeks: PROGRAM_WEEKS.walk }, { name: "처음 달리기", weeks: PROGRAM_WEEKS.firstRun }]
    : now === "short" ? [{ name: "처음 달리기", weeks: PROGRAM_WEEKS.firstRun }]
    : now === "mid" ? [{ name: "처음 달리기 뒤 절반", weeks: PROGRAM_WEEKS.firstRun / 2 }]
    : [];
  const weeks = steps.reduce((sum, step) => sum + step.weeks, 0);
  return ok({ weeks, steps, sessions: weeks * perWeek });
}

const dayNo = (iso: string) => Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400000);
const isoOf = (no: number) => new Date(no * 86400000).toISOString().slice(0, 10);
const isIso = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(dayNo(value));

export type RaceLite = { id: string; name: string; date: string; sido: string };
/** 지금 단계 → 5K 완주까지 몇 주(걷기부터 4주 + 5K 첫 완주 8주 …) + 그 뒤 열리는 5K 대회 3개(날짜 순). */
export function firstRace(now: RunNow, perWeek: number, today: string, races: readonly RaceLite[]): Result<{ weeks: number; readyOn: string; races: RaceLite[] }> {
  if (!(now in RUN_NOW_NAME)) return fail("지금 얼마나 이어 달리는지 골라 주세요");
  if (perWeek !== 2 && perWeek !== 3) return fail("주 2번이나 3번");
  if (!isIso(today)) return fail("오늘 날짜를 읽지 못했어요");
  const weeks = now === "none" ? PROGRAM_WEEKS.walk + PROGRAM_WEEKS.first5k : now === "short" ? PROGRAM_WEEKS.first5k : now === "mid" ? PROGRAM_WEEKS.first5k / 2 : 0;
  const readyOn = isoOf(dayNo(today) + weeks * 7);
  const after = races.filter((race) => isIso(race.date) && race.date >= readyOn).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "ko"));
  return ok({ weeks, readyOn, races: after.slice(0, 3) });
}

// ── 내 속도로 5K는 ──
/** 1km 시간(초) → 3K · 5K · 10K 걸리는 시간. */
export function myRaceTimes(pace: number): Result<{ rows: { km: number; sec: number }[] }> {
  if (!num(pace, 180, 1200)) return fail("1km 시간은 3~20분");
  return ok({ rows: [3, 5, 10].map((km) => ({ km, sec: Math.round(pace * km) })) });
}

// ── 해 지기 전에(NOAA 해 위치 식, 한국 시각 UTC+9) ──
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
/** 그날 해 뜸 · 해 짐(그 자리의 한국 시각, 0시부터 분). 극지처럼 해가 안 지면 null. */
export function sunTimes(date: string, lat: number, lng: number): { rise: number; set: number } | null {
  if (!isIso(date) || !num(lat, -66, 66) || !num(lng, -180, 180)) return null;
  const n = dayNo(date) - dayNo(`${date.slice(0, 4)}-01-01`) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa = Math.cos(rad(90.833)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
  if (cosHa < -1 || cosHa > 1) return null;
  const ha = deg(Math.acos(cosHa));
  const kst = 9 * 60;
  return { rise: Math.round(720 - 4 * (lng + ha) - eq + kst), set: Math.round(720 - 4 * (lng - ha) - eq + kst) };
}
/** 달릴 분 → 해 지기 전에 끝나려면 몇 시까지 나가야 하나. */
export function daylight(date: string, lat: number, lng: number, runMin: number): Result<{ rise: number; set: number; startBy: number }> {
  if (!num(runMin, 5, 240)) return fail("달릴 시간은 5~240분");
  const sun = sunTimes(date, lat, lng);
  if (!sun) return fail("날짜를 다시 골라 주세요");
  return ok({ ...sun, startBy: sun.set - Math.round(runMin) });
}

// ── 밥 먹고 언제 뛰지 ──
export type MealSize = "snack" | "meal" | "big";
export const MEAL_NAME: Record<MealSize, string> = { snack: "간식", meal: "보통", big: "든든히" };
/** 먹고 기다리는 시간(분). 운동 전 식사 1~4시간(ACSM 2016) 안에서 양에 따라. */
export const MEAL_WAIT: Record<MealSize, readonly [number, number]> = { snack: [30, 60], meal: [120, 180], big: [180, 240] };
export function afterMeal(ateAt: number, size: MealSize): Result<{ from: number; to: number; wait: readonly [number, number] }> {
  if (!num(ateAt, 0, 1439)) return fail("먹은 시각을 넣어 주세요");
  if (!(size in MEAL_WAIT)) return fail("얼마나 먹었는지 골라 주세요");
  const wait = MEAL_WAIT[size];
  return ok({ from: (ateAt + wait[0]) % 1440, to: (ateAt + wait[1]) % 1440, wait });
}

// ── 걷기와 달리기(Compendium 2011 MET) ──
export const MOVES = [
  { key: "walk", name: "걷기", kmh: 4.8, met: 3.5 },
  { key: "brisk", name: "빠른 걷기", kmh: 6.4, met: 5.0 },
  // 걷뛰 = 1분 뛰고 2분 걷기(8 · 4.8km/h)의 평균 빠르기, MET 는 "jog/walk combination"
  { key: "walkrun", name: "걷기, 달리기", kmh: (8 + 4.8 * 2) / 3, met: 6.0 },
  { key: "run", name: "달리기", kmh: 8.0, met: 8.3 },
] as const;
/** 시간(분) + 몸무게(없으면 60kg) → 4가지 간 거리 · 쓴 열량. 살 빠지는 양은 말하지 않음. */
export function walkVsRun(minutes: number, weightKg?: number | null): Result<{ rows: { key: string; name: string; km: number; kcal: number }[]; weightKg: number; assumed: boolean }> {
  if (!num(minutes, 5, 300)) return fail("시간은 5~300분");
  if (weightKg != null && !num(weightKg, 30, 200)) return fail("몸무게는 30~200kg");
  const kg = weightKg ?? 60;
  const h = minutes / 60;
  return ok({ rows: MOVES.map((move) => ({ key: move.key, name: move.name, km: Math.round(move.kmh * h * 10) / 10, kcal: Math.round(move.met * kg * h) })), weightKg: kg, assumed: weightKg == null });
}

// ── 만 보는 몇 km ──
/** 걸음 수 + 키(없으면 165cm) → km(보폭 = 키 × 0.413) · 분당 100걸음으로 걸으면 몇 분. */
export function stepsToKm(steps: number, heightCm?: number | null): Result<{ km: number; strideM: number; minutes: number; assumed: boolean }> {
  if (!num(steps, 100, 100000)) return fail("걸음 수는 100~100,000");
  if (heightCm != null && !num(heightCm, 100, 230)) return fail("키는 100~230cm");
  const strideM = ((heightCm ?? 165) * 0.413) / 100;
  return ok({ km: Math.round(steps * strideM / 100) / 10, strideM: Math.round(strideM * 100) / 100, minutes: Math.round(steps / 100), assumed: heightCm == null });
}

// ── 뛰기 전 · 뒤 5분 ──
const move = (name: string, sec: number, group: number): Phase => ({ type: "work", name, sec, group, rep: 1, reps: 1 });
/** 5분 따라 하기(동작 6개). 전 = 몸 데우기 · 뒤 = 천천히 풀기. */
export function warmupPhases(when: "before" | "after"): Phase[] {
  const list: [string, number][] = when === "before"
    ? [["제자리 걷기", 60], ["팔 크게 돌리기", 30], ["다리 앞뒤 흔들기", 60], ["무릎 높이 들기", 45], ["엉덩이 차기", 45], ["가볍게 뛰기", 60]]
    : [["천천히 걷기", 120], ["종아리 늘이기", 40], ["허벅지 앞 늘이기", 40], ["허벅지 뒤 늘이기", 40], ["엉덩이 늘이기", 30], ["숨 고르기", 30]];
  return list.map(([name, sec], i) => move(name, sec, i));
}
