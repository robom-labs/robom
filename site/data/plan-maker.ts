// 맞춤 플랜 만들기(/plan/new): 고른 값으로 브라우저에서 바로 플랜을 짠다. 서버·저장 없음(미리 보기).
// 주는 달력 주(일요일 ~ 토요일, REVISION §48 1절·§51 7-1). 플랜은 오늘(또는 정한 날) 시작하고, 1주차는 시작 날 ~ 그 주 토요일이다.
// 짜는 법은 널리 쓰는 기본 원칙만 쓴다: 바탕 → 스피드 → 대회 연습 → 줄이기 4단계, 늘릴 때는 한 주 10% 안,
// 4주마다 가벼운 주, 롱런은 한 주 거리의 약 1/3, 힘든 날은 롱런과 떨어뜨리기. 페이스는 기준 기록을
// 리겔 공식(T2 = T1 × (D2/D1)^1.06)으로 다른 거리로 바꿔 계산한다. 숫자를 지어내 약속하지 않는다.
import { addDaysIso, calendarWeekNumber, dayNumber, mondayToSunday, sundayIndex, weekSaturday, weekSunday } from "../lib/dates";

export type Dist = "5K" | "10K" | "하프" | "풀";
export const DISTS: readonly Dist[] = ["5K", "10K", "하프", "풀"];
export const DIST_KM: Record<Dist, number> = { "5K": 5, "10K": 10, 하프: 21.0975, 풀: 42.195 };
export const DIST_GROUP: Record<Dist, "5k" | "10k" | "half" | "full"> = { "5K": "5k", "10K": "10k", 하프: "half", 풀: "full" };

export const MAKER_LEVELS = ["입문", "초급", "중급", "고급"] as const;

/** 가입 질문 Q1 목표(여러 개 1~3개, MASTER_PLAN §15-3). 열쇠는 가입 화면(s4-auth)과 같다. */
export const GOALS = [
  { key: "finish", title: "완주" },
  { key: "record", title: "기록" },
  { key: "health", title: "건강" },
  { key: "diet", title: "다이어트" },
  { key: "race", title: "대회" },
] as const;
export type GoalKey = (typeof GOALS)[number]["key"];
export const goalTitles = (keys: readonly GoalKey[]) => GOALS.filter((item) => keys.includes(item.key)).map((item) => item.title).join(" · ");
/** 건강·다이어트만 고르면 빠른 훈련 없이 편하게 오래(대회·기록·완주가 없을 때). */
export const easyOnly = (keys: readonly GoalKey[]) => keys.length > 0 && keys.every((key) => key === "health" || key === "diet");
/** 등급마다 기준 10K 기록(초). 기록을 직접 넣으면 그 값을 쓴다. */
export const LEVEL_BASIS_10K = [75 * 60, 65 * 60, 55 * 60, 45 * 60] as const;

/** 거리마다 플랜 길이(주): 최소 · 알맞은 범위. */
export const WEEK_RANGE: Record<Dist, { min: number; from: number; to: number }> = {
  "5K": { min: 4, from: 6, to: 10 },
  "10K": { min: 6, from: 8, to: 12 },
  하프: { min: 6, from: 10, to: 16 },
  풀: { min: 12, from: 14, to: 20 },
};
/** 목표 기록으로 고를 수 있는 범위(초)와 한 번 누를 때 바뀌는 양. */
export const GOAL_RANGE: Record<Dist, { min: number; max: number; step: number }> = {
  "5K": { min: 14 * 60, max: 60 * 60, step: 15 },
  "10K": { min: 30 * 60, max: 100 * 60, step: 30 },
  하프: { min: 65 * 60, max: 210 * 60, step: 60 },
  풀: { min: 140 * 60, max: 420 * 60, step: 300 },
};

/** 등급별 가장 많이 달리는 주의 거리(km, 주 4번 기준). */
const PEAK_KM: Record<Dist, readonly [number, number, number, number]> = {
  "5K": [15, 20, 28, 40],
  "10K": [20, 26, 33, 48],
  하프: [24, 32, 42, 55],
  풀: [34, 44, 56, 72],
};
const LONG_CAP: Record<Dist, number> = { "5K": 10, "10K": 16, 하프: 19, 풀: 32 };
const TAPER: Record<Dist, readonly number[]> = { "5K": [0.75, 0.5], "10K": [0.75, 0.5], 하프: [0.75, 0.5], 풀: [0.8, 0.6, 0.4] };

/** 주 횟수만 알 때 쓰는 요일 묶음(저장 번호 월 = 0, 가입 답과 같다). 롱런은 토, 회복런은 다음 날 일요일(§51 7-3).
 *  2번 수·토 · 3번 화·목·토 · 4번 화·목·토·일 · 5번 월·화·목·토·일 · 6번 월·화·수·목·토·일. */
export const DAY_SETS: Record<number, readonly number[]> = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [0, 1, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6] };
/** 한 주에 달리는 횟수 범위. */
export const MIN_DAYS = 2;
export const MAX_DAYS = 6;

export type MakerInput = {
  dist: Dist;
  /** 목표 기록(초). null 이면 완주가 목표. */
  goal: number | null;
  mode: "race" | "period";
  /** 대회 날(YYYY-MM-DD). mode = race 일 때. */
  raceDate: string | null;
  /** 기간(주). mode = period 일 때. */
  weeks: number;
  /** 달리는 요일(저장 번호 월 = 0 … 일 = 6, 가입 답과 같음), 2~6개. 롱런은 토, 없으면 일, 없으면 그 주 마지막 날. */
  weekdays: readonly number[];
  /** 가입 목표(여러 개). 건강·다이어트만이면 빠른 훈련 없이 짠다. */
  goals: readonly GoalKey[];
  level: 0 | 1 | 2 | 3;
  /** 최근 10K 기록(초). null 이면 등급 기준값. */
  recent10k: number | null;
  /** 오늘(YYYY-MM-DD). */
  today: string;
  /** 시작 날(YYYY-MM-DD). 없으면 오늘. 1주차는 이 날 ~ 그 주 토요일(달력 주). */
  start?: string;
};

export type PhaseKey = "base" | "speed" | "race" | "taper";
export const PHASE_NAME: Record<PhaseKey, string> = { base: "바탕", speed: "스피드", race: "대회 연습", taper: "줄이기" };

export type MadeKind = "easy" | "long" | "rec" | "quality" | "walkrun" | "jog" | "race";
/** day = 달력 칸 번호(일 = 0 … 토 = 6). */
export type MadeSession = { day: number; date: string; kind: MadeKind; title: string; detail: string; pace: string; km: number; min: number };
/** 달력 주 하나. sunday = 그 주 일요일, start = 그 주 플랜 첫날(1주차는 시작 날), end = 플랜 마지막 날(보통 토요일, 마지막 주는 대회 날).
 *  days = 그 주에 플랜이 든 날 수(7이 아니면 짧은 주: "1주차(4일)"). light = 회복 주, race = 대회(또는 기록 재기)가 든 주. */
export type MadeWeek = { n: number; sunday: string; start: string; end: string; days: number; phase: PhaseKey; light: boolean; race: boolean; km: number; key: string; sessions: MadeSession[] };
export type Paces = { easy: string; rec: string; tempo: string; interval: string; race: string | null; basis: number };
export type MadePlan = {
  ok: true;
  name: string;
  dist: Dist;
  weeks: MadeWeek[];
  start: string;
  end: string;
  perWeek: number;
  peakKm: number;
  longestKm: number;
  paces: Paces;
  phases: { key: PhaseKey; from: number; to: number }[];
  notes: string[];
  finalLabel: string;
};
export type MakerResult = MadePlan | { ok: false; error: string };

// ── 시간·날짜 ──
export function formatTime(seconds: number) {
  const value = Math.round(seconds);
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const s = value % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
export const formatPace = (secondsPerKm: number) => { const v = Math.round(secondsPerKm); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`; };
/** "1:55:00", "52:10", "50" (분) → 초. 알 수 없으면 null. */
export function parseTime(text: string): number | null {
  const parts = text.trim().split(":").map((part) => part.trim());
  if (!parts.length || parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
  const nums = parts.map(Number);
  if (nums.length === 1) return nums[0] * 60;
  if (nums.length === 2) return nums[1] < 60 ? nums[0] * 60 + nums[1] : null;
  if (nums.length === 3) return nums[1] < 60 && nums[2] < 60 ? nums[0] * 3600 + nums[1] * 60 + nums[2] : null;
  return null;
}
const DAY = 86_400_000;
export const isoOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
export const addDays = addDaysIso;
export const shortDate = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;

/** 목표 이름에 쓰는 짧은 기록: 10K 50분, 5K 24:30, 하프 1:55, 풀 4시간. */
export function goalShort(dist: Dist, seconds: number) {
  const raw = Math.round(seconds);
  // 49:59 → "50분" (그 시간 안이 목표).
  const t = raw % 60 === 59 ? raw + 1 : raw;
  if (dist === "5K" || dist === "10K") return t % 60 ? formatTime(t) : `${t / 60}분`;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  if (s) return formatTime(t);
  return m ? `${h}:${String(m).padStart(2, "0")}` : `${h}시간`;
}

// ── 페이스 ──
const riegel = (time: number, fromKm: number, toKm: number) => time * Math.pow(toKm / fromKm, 1.06);
const r5 = (value: number) => Math.round(value / 5) * 5;
export function pacesFor(basis10k: number, dist: Dist, goal: number | null): Paces {
  const marathon = riegel(basis10k, 10, 42.195) / 42.195;
  const half = riegel(basis10k, 10, 21.0975) / 21.0975;
  const five = riegel(basis10k, 10, 5) / 5;
  return {
    easy: `${formatPace(r5(marathon + 40))}~${formatPace(r5(marathon + 70))}`,
    rec: formatPace(marathon + 85),
    tempo: `${formatPace(r5(half - 2))}~${formatPace(r5(half + 8))}`,
    interval: formatPace(five - 15),
    race: goal ? formatPace(goal / DIST_KM[dist]) : null,
    basis: basis10k,
  };
}
/** 기준 기록으로 본 그 거리 예상 기록(초). */
export const predictedTime = (basis10k: number, dist: Dist) => riegel(basis10k, 10, DIST_KM[dist]);

// ── 주간 거리 ──
const roundHalf = (value: number) => Math.round(value * 2) / 2;
const paceSeconds = (pace: string) => { const [m, s] = pace.split("~")[0].split(":").map(Number); return m * 60 + s; };
const minutesFor = (km: number, pace: string) => Math.max(10, Math.round((km * paceSeconds(pace)) / 60 / 5) * 5);
/** 힘든 훈련은 준비·마무리를 편한 속도로 달리므로 두 페이스의 가운데로 시간을 잰다. */
const mixedPace = (hard: string, easy: string) => formatPace((paceSeconds(hard) + paceSeconds(easy)) / 2);

/** raceOnly: 마지막 주가 대회 날 하나뿐(일·월요일 대회)이면 그 주는 대회만 두고, 줄이기 주를 한 주 앞으로 당긴다. */
function weekVolumes(n: number, dist: Dist, peak: number, raceOnly = false) {
  const ratios = raceOnly ? [...TAPER[dist], 0.3] : TAPER[dist];
  const taper = ratios.slice(-Math.max(1, Math.min(ratios.length, n - 2)));
  const build = n - taper.length;
  const volumes: number[] = [];
  const lights: boolean[] = [];
  // 가벼운 주를 빼고 몇 번 늘리는지 센 뒤, 마지막에 가장 많은 주가 되도록 시작 거리를 맞춘다(한 주 +8%, 10% 안).
  const isLight = (index: number) => build >= 6 && index % 4 === 3 && index < build - 1;
  const steps = Array.from({ length: build }, (_, index) => index).filter((index) => index > 0 && !isLight(index)).length;
  let level = Math.max(peak * 0.62, peak / Math.pow(1.08, steps));
  for (let index = 0; index < build; index += 1) {
    if (isLight(index)) { volumes.push(level * 0.8); lights.push(true); continue; }
    if (index > 0) level = Math.min(peak, level * 1.08);
    volumes.push(level);
    lights.push(false);
  }
  for (const ratio of taper) { volumes.push(peak * ratio); lights.push(false); }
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

// ── 힘든 훈련 고르기 ──
type Quality = { title: string; detail: string; pace: string; factor: number };
function qualityFor(dist: Dist, phase: PhaseKey, order: number, level: number, paces: Paces, goal: boolean): Quality {
  const race = paces.race;
  if (level === 0) {
    if (phase === "base") return { title: `걷뛰기 · 뛰기 ${Math.min(5, 1 + order)}분`, detail: `뛰기 ${Math.min(5, 1 + order)}분 + 걷기 1분 반복`, pace: paces.easy, factor: 1 };
    if (phase === "speed") return { title: "이지런 + 빠르게 20초 × 6", detail: "편하게 달린 뒤 20초씩 빠르게, 사이는 걷기", pace: paces.easy, factor: 1 };
  }
  if (phase === "base") {
    if (order < 2) return { title: "이지런 + 빠르게 20초 × 6", detail: "편하게 달린 뒤 20초씩 빠르게, 사이는 천천히", pace: paces.easy, factor: 1 };
    const minutes = Math.min(25, 15 + (order - 2) * 5);
    return { title: `템포런 ${minutes}분`, detail: `준비 10분 · 템포 ${minutes}분 · 마무리 5분`, pace: paces.tempo, factor: 1 };
  }
  if (phase === "speed") {
    const sets: Record<Dist, [string, string, "int" | "tempo"][]> = {
      "5K": [["400m × 8", "400m 빠르게 + 천천히 1:30", "int"], ["800m × 5", "800m 빠르게 + 천천히 2:00", "int"], ["1km × 4", "1km 빠르게 + 천천히 2:30", "int"]],
      "10K": [["800m × 5", "800m 빠르게 + 천천히 2:00", "int"], ["1km × 5", "1km 빠르게 + 천천히 2:30", "int"], ["1.2km × 4", "1.2km 빠르게 + 천천히 2:30", "int"]],
      하프: [["템포런 25분", "준비 10분 · 템포 25분 · 마무리 5분", "tempo"], ["1.6km × 3", "1.6km 템포 + 천천히 2:00", "tempo"], ["템포런 30분", "준비 10분 · 템포 30분 · 마무리 5분", "tempo"]],
      풀: [["템포런 30분", "준비 10분 · 템포 30분 · 마무리 5분", "tempo"], ["1.6km × 4", "1.6km 템포 + 천천히 2:00", "tempo"], ["템포런 35분", "준비 10분 · 템포 35분 · 마무리 5분", "tempo"]],
    };
    const [name, detail, kind] = sets[dist][order % 3];
    return { title: kind === "int" ? `인터벌 ${name}` : name.startsWith("템포") ? name : `크루즈 ${name}`, detail, pace: kind === "int" ? paces.interval : paces.tempo, factor: 1 };
  }
  if (phase === "race") {
    if (!goal || !race) return { title: "꾸준히 오래 달리기", detail: "편하게보다 조금 빠르게, 끝까지 고르게", pace: paces.tempo.split("~")[1] ?? paces.tempo, factor: 1.05 };
    const sets: Record<Dist, string[]> = { "5K": ["목표 페이스 1km × 4", "목표 페이스 1km × 5"], "10K": ["목표 페이스 2km × 3", "목표 페이스 3km × 2"], 하프: ["목표 페이스 6km", "목표 페이스 8km", "목표 페이스 10km"], 풀: ["목표 페이스 10km", "목표 페이스 14km", "목표 페이스 16km"] };
    const list = sets[dist];
    return { title: list[Math.min(order, list.length - 1)], detail: "준비 10분 · 대회 날 속도 · 마무리 5분", pace: race, factor: 1.1 };
  }
  if (level === 0 || !race) return { title: "이지런 + 빠르게 20초 × 4", detail: "짧게 몸만 깨우기", pace: paces.easy, factor: 0.8 };
  return { title: "목표 페이스 2km × 2", detail: "짧게 몸만 깨우기", pace: race, factor: 0.8 };
}

/** 건강·다이어트 목표: 빠른 날 없이 편하게 오래 + 짧게 빠르게(스트라이드)만. */
function gentleFor(phase: PhaseKey, order: number, level: number, paces: Paces): Quality {
  if (level === 0 && phase === "base") return { title: `걷뛰기 · 뛰기 ${Math.min(5, 1 + order)}분`, detail: `뛰기 ${Math.min(5, 1 + order)}분 + 걷기 1분 반복`, pace: paces.easy, factor: 1 };
  if (phase === "taper") return { title: "이지런 + 빠르게 20초 × 4", detail: "짧게 몸만 깨우기", pace: paces.easy, factor: 0.8 };
  if (order % 2 === 0) return { title: "이지런 + 빠르게 20초 × 6", detail: "편하게 달린 뒤 20초씩 빠르게", pace: paces.easy, factor: 1 };
  return { title: "꾸준히 오래 달리기", detail: "말할 수 있는 속도로 끝까지", pace: paces.easy, factor: 1.1 };
}

export function makePlan(input: MakerInput): MakerResult {
  const { dist, goal, level } = input;
  const stored = [...new Set(input.weekdays)].filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  if (stored.length < MIN_DAYS || stored.length > MAX_DAYS) return { ok: false, error: `요일 ${MIN_DAYS}~${MAX_DAYS}개 선택` };
  // 안에서는 달력 칸 번호(일 = 0 … 토 = 6)로 짠다.
  const daySet = stored.map(mondayToSunday).sort((a, b) => a - b);
  const days = daySet.length;
  const gentle = easyOnly(input.goals) && goal === null;
  const range = WEEK_RANGE[dist];
  const basis = input.recent10k ?? LEVEL_BASIS_10K[level];
  if (goal !== null && (goal < GOAL_RANGE[dist].min || goal > GOAL_RANGE[dist].max)) return { ok: false, error: `${dist} 목표 기록 ${formatTime(GOAL_RANGE[dist].min)}~${formatTime(GOAL_RANGE[dist].max)}` };

  // 시작은 오늘(또는 정한 날). 주는 달력 주(일 ~ 토)로 센다.
  let start = input.start ?? input.today;
  let n: number;
  let end: string;
  const notes: string[] = [];
  if (input.mode === "race") {
    if (!input.raceDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.raceDate)) return { ok: false, error: "대회 날 선택" };
    const raceDay = input.raceDate;
    if (raceDay <= start) return { ok: false, error: "대회 날이 지났어요 · 다른 대회 선택" };
    n = calendarWeekNumber(start, raceDay);
    if (n < range.min) return { ok: false, error: `대회까지 ${n}주 · ${dist}는 ${range.min}주 이상 필요` };
    if (n > range.to) {
      // 너무 이르면 알맞은 길이만큼 앞에서 시작(일요일). 그 전엔 편하게.
      start = addDays(weekSunday(raceDay), -(range.to - 1) * 7);
      notes.push(`${shortDate(start)}(일) 시작 · 그 전엔 편하게`);
      n = range.to;
    } else if (n < range.from) notes.push(`${n}주 · 짧은 플랜이라 늘리는 양 줄임`);
    end = raceDay;
  } else {
    n = Math.max(range.min, Math.min(24, input.weeks));
    end = addDays(weekSunday(start), n * 7 - 1);
  }

  const paces = pacesFor(basis, dist, goal);
  if (goal) {
    const ratio = goal / predictedTime(basis, dist);
    if (ratio < 0.92) notes.push("지금 실력보다 꽤 빠른 목표 · 목표 늦추기나 기간 늘리기 권장");
    else if (ratio > 1.05) notes.push("지금 실력에 넉넉한 목표");
  }

  // 롱런은 토, 없으면 일, 없으면 그 주 마지막 날. 회복런은 롱런 다음 날.
  const longDay = daySet.includes(6) ? 6 : daySet.includes(0) ? 0 : daySet[daySet.length - 1];
  const eve = (longDay + 6) % 7;
  const gap = (a: number, b: number) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);
  const others = daySet.filter((day) => day !== longDay);
  // 센 날: 롱런과 가장 먼 요일, 롱런 바로 전날은 피함(§51 7-3). 주 2번이면 센 날 없이 이지런에 스트라이드.
  const pool = others.filter((day) => day !== eve).length ? others.filter((day) => day !== eve) : others;
  const qualityDay = days >= 3 ? pool.reduce((best, day) => (gap(day, longDay) > gap(best, longDay) ? day : best), pool[0]) : null;
  const secondQuality = days >= 5 && level >= 2 && !gentle && qualityDay !== null
    ? others.find((day) => day !== qualityDay && day !== eve && gap(day, longDay) >= 2 && gap(day, qualityDay) >= 2) ?? null
    : null;
  const recDay = others.includes((longDay + 1) % 7) && (longDay + 1) % 7 !== qualityDay ? (longDay + 1) % 7 : null;
  const longShare = ({ 2: 0.45, 3: 0.4, 4: 0.36, 5: 0.32, 6: 0.28 } as Record<number, number>)[days] + (dist === "풀" ? 0.1 : dist === "하프" ? 0.03 : 0);

  const finalLabel = input.mode === "race" ? `${dist} 대회` : gentle ? `${dist === "풀" ? "하프" : dist} 끝까지 달리기` : dist === "풀" ? "하프 기록 재기" : `${dist} 기록 재기`;
  const finalKm = input.mode === "race" ? DIST_KM[dist] : dist === "풀" ? DIST_KM["하프"] : DIST_KM[dist];
  // 마지막 날: 대회 날. 대회가 없으면 마지막 주의 롱런 요일(기록 재기).
  const finalDate = input.mode === "race" ? end : addDays(weekSunday(end), longDay);

  const scale = Math.pow(days / 4, 0.8) * (goal ? 1 : 0.9) * (gentle ? 0.9 : 1);
  const peak = PEAK_KM[dist][level] * scale;
  // 일·월요일이 마지막 날이면 그 주엔 그날만 남으므로 줄이기 주를 한 주 앞당긴다.
  const raceOnly = sundayIndex(finalDate) <= 1 && n >= 3;
  const { volumes, lights, build } = weekVolumes(n, dist, peak, raceOnly);
  const phases = phasesFor(n, build);
  const phaseAt = (week: number) => phases.find((item) => week >= item.from && week <= item.to)!.key;
  const phaseOrder: Record<PhaseKey, number> = { base: 0, speed: 0, race: 0, taper: 0 };
  const firstSunday = weekSunday(start);
  const firstDays = dayNumber(weekSaturday(start)) - dayNumber(start) + 1;
  const shortKm = Math.max(3, peak * 0.09);

  const weeks: MadeWeek[] = volumes.map((target, index) => {
    const week = index + 1;
    const phase = phaseAt(week);
    const sunday = addDays(firstSunday, index * 7);
    const from = index === 0 ? start : sunday;
    const to = week === n ? end : addDays(sunday, 6);
    const sessions: MadeSession[] = [];
    const push = (day: number, kind: MadeKind, title: string, detail: string, pace: string, km: number, min?: number) =>
      sessions.push({ day, date: addDays(sunday, day), kind, title, detail, pace, km: roundHalf(km), min: min ?? minutesFor(km, pace) });
    // 이 주에 플랜이 든 날 가운데 달리는 요일.
    const open = daySet.filter((day) => { const date = addDays(sunday, day); return date >= from && date <= to; });

    if (index === 0 && firstDays < 7) {
      // 짧은 1주차: 편하게만(몸 풀기). 남은 날이 3일 이하면 1~2번만.
      const list = firstDays <= 3 ? open.slice(-2) : open;
      const km = Math.max(level === 0 ? 2 : 3, Math.min(LONG_CAP[dist] * 0.5, target / Math.max(3, days)));
      for (const day of list) {
        if (level === 0) push(day, "walkrun", "걷뛰기 · 뛰기 1분", "뛰기 1분 + 걷기 1분 반복 · 첫 주 몸 풀기", paces.easy, km);
        else push(day, "easy", "몸 풀기 이지런", "첫 주 · 편하게", paces.easy, km);
      }
    } else if (!(raceOnly && week === n)) {
      const order = phaseOrder[phase]++;
      const quality = gentle ? gentleFor(phase, order, level, paces) : qualityFor(dist, phase, order, level, paces, goal !== null);
      const walk = level === 0 && phase === "base";
      // 롱런은 이지런(최소 3km)보다 늘 길게.
      const longKm = Math.max(level === 0 ? 3.5 : 5, Math.min(LONG_CAP[dist], target * longShare));
      const qualityKm = qualityDay === null ? 0 : Math.max(level === 0 ? 3 : 4, target * 0.2 * quality.factor);
      const secondKm = secondQuality !== null && (phase === "speed" || phase === "race") ? Math.max(4, target * 0.16) : 0;
      const recKm = recDay !== null ? Math.max(3, target * 0.12) : 0;
      const easyDays = others.filter((day) => day !== qualityDay && day !== recDay && !(secondKm && day === secondQuality));
      // 이지런은 롱런보다 한참 짧게(롱런의 65% 안). 그래서 한 주 합은 목표보다 조금 적을 수 있다.
      const easyKm = easyDays.length ? Math.max(3, Math.min(longKm * 0.65, (target - longKm - qualityKm - secondKm - recKm) / easyDays.length)) : 3;
      const raceTail = phase === "race" && goal && paces.race && (dist === "하프" || dist === "풀") ? ` · 마지막 ${dist === "풀" ? 6 : 3}km 목표 페이스` : "";
      for (const day of open) {
        // 1주차 일요일은 그 전 롱런이 없으니 회복런 대신 이지런.
        const isRec = day === recDay && !(index === 0 && day < longDay);
        if (day === longDay) push(day, "long", walk ? "긴 걷뛰기" : "롱런", `편하게 오래${raceTail}`, paces.easy, longKm);
        else if (day === qualityDay) push(day, walk ? "walkrun" : "quality", quality.title, quality.detail, quality.pace, qualityKm, minutesFor(qualityKm, mixedPace(quality.pace, paces.easy)));
        else if (secondKm && day === secondQuality) push(day, "quality", "템포런 20분", "준비 10분 · 템포 20분 · 마무리 5분", paces.tempo, secondKm, minutesFor(secondKm, mixedPace(paces.tempo, paces.easy)));
        else if (isRec) push(day, "rec", "회복런", "아주 편하게", paces.rec, recKm);
        else if (qualityDay === null && !walk && phase !== "taper") push(day, "easy", "이지런 + 빠르게 20초 × 6", "편하게 달린 뒤 20초씩 빠르게, 사이는 천천히", paces.easy, easyKm);
        else push(day, "easy", "이지런", "편하게", paces.easy, easyKm);
      }
    }

    // 마지막 날 전날과 그 뒤는 쉰다. 마지막 날(대회 · 기록 재기)을 넣는다.
    const kept = sessions.filter((item) => item.date < addDays(finalDate, -1));
    if (finalDate >= from && finalDate <= to) {
      const finalPace = paces.race ?? paces.tempo;
      kept.push({
        day: sundayIndex(finalDate), date: finalDate, kind: "race", title: finalLabel,
        detail: goal ? `목표 ${formatTime(goal)} · ${finalPace}/km · 첫 1km는 5초 느리게` : "끝까지 고르게",
        pace: finalPace, km: roundHalf(finalKm), min: Math.round((goal ?? predictedTime(basis, dist) * 1.05) * (finalKm / DIST_KM[dist]) / 60),
      });
    }
    return {
      n: week, sunday, start: from, end: to, days: dayNumber(to) - dayNumber(from) + 1,
      phase, light: lights[index], race: finalDate >= from && finalDate <= to, km: 0, key: "", sessions: kept,
    };
  });

  // 마지막 날 2~6일 전(주가 넘어가도)에는 짧게 2번만: 이지런 · 조깅 + 빠르게 20초 × 4(§51 7-5).
  const near = weeks.flatMap((week) => week.sessions).filter((item) => item.date >= addDays(finalDate, -6) && item.date < finalDate);
  const shortTwo = near.slice(-2);
  shortTwo.forEach((item, i) => Object.assign(item, i === shortTwo.length - 1
    ? { kind: "jog", title: "조깅 + 빠르게 20초 × 4", detail: "다리만 깨우기" }
    : { kind: "easy", title: "이지런", detail: "편하게 짧게" }, { pace: paces.easy, km: roundHalf(shortKm), min: minutesFor(shortKm, paces.easy) }));
  for (const week of weeks) {
    week.sessions = week.sessions.filter((item) => !near.includes(item) || shortTwo.includes(item));
    week.km = Math.round(week.sessions.reduce((sum, item) => sum + item.km, 0) * 10) / 10;
    const longest = week.sessions.reduce<MadeSession | null>((best, item) => (!best || item.km > best.km ? item : best), null);
    week.key = !week.sessions.length
      ? "몸 풀기 주 · 다음 주부터 시작"
      : week.sessions.filter((item) => item.kind === "quality" || item.kind === "race").map((item) => item.title)
        .concat(longest?.kind === "long" ? [`롱런 ${longest.km}km`] : []).join(" · ") || "편하게 달리기";
  }

  const name = goal ? `${dist} ${goalShort(dist, goal)} 깨기` : gentle ? `${dist} 꾸준히${input.goals.includes("diet") ? " · 체중 관리" : ""}` : `${dist} 완주`;
  return {
    ok: true,
    name,
    dist,
    weeks,
    start,
    end,
    perWeek: days,
    peakKm: Math.round(Math.max(...weeks.map((week) => week.km))),
    longestKm: Math.max(...weeks.flatMap((week) => week.sessions.filter((item) => item.kind === "long").map((item) => item.km)), 0),
    paces,
    phases,
    notes,
    finalLabel,
  };
}
