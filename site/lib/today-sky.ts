// 오늘 2차(T2-P): 하늘 창 · 하루 하늘 띠의 계산만. 화면 부품(components/sky/SkyWindow · DayBand)은 여기 값을 그리기만 한다.
// 모두 고른 동네의 진짜 예보(ScoredHour)와 그 동네 좌표의 해 뜨고 지는 시각으로만 계산한다(숫자를 지어내지 않음).
import { SKY_MODES, artWeather, skyArtFor, type ArtWeather, type SkyArt, type SkyMode } from "./sky-art";
import type { ScoredHour } from "./score";
import type { LevelKey, Run } from "./today-model";
import { rains, snows, type HourLevel } from "./weather/kma-level";
import { RAIN_POP_LINE } from "./weather/rain-text";

// ── 해 뜨고 지는 시각 ──
/** 한국 시각(시 단위 소수). rise 6.9 = 오전 6시 54분. */
export type SunHours = { rise: number; set: number };

/** 그 날 그 좌표의 해 뜨고 지는 시각(한국 시각) — NOAA 근사식(scripts/kma-forecast.mjs 의 light 계산과 같은 식). */
export function sunHours(lat: number, lng: number, iso: string): SunHours {
  const rad = Math.PI / 180;
  const y = +iso.slice(0, 4);
  const m = +iso.slice(5, 7);
  const d = +iso.slice(8, 10);
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000) - Math.floor(Date.UTC(y, 0, 0) / 86_400_000);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  const ha = Math.acos(Math.min(1, Math.max(-1, cosHa))) / rad;
  const noon = 720 - 4 * lng - eq; // UTC 분
  return { rise: (noon - 4 * ha) / 60 + 9, set: (noon + 4 * ha) / 60 + 9 };
}

// ── 하늘 모양(구름·비) · 때(5가지) ──
// 그림 날씨 6가지 · 때 5가지 · 그림 경로는 자료 방 lib/sky-art(T2-D, #270) 것을 그대로 쓴다. 여기는 "시간마다 5가지 때 고르기"만.
/** 하늘 그림 18장의 날씨 6가지(art-v25/sky: 맑음 · 구름 · 흐림 · 비 · 눈 · 안개) = lib/sky-art ArtWeather. */
export type SkyCond = ArtWeather;
/** 하늘 창의 때 5가지(MASTER 3-4): 낮 · 새벽 · 노을 · 밤 · 비 = lib/sky-art SkyMode. */
export type SkyTime = SkyMode;
export const SKY_TIMES: readonly SkyTime[] = SKY_MODES;

type CondHour = Pick<ScoredHour, "code" | "rain" | "pop" | "grade"> & { snow?: number };

/** 한 시간 날씨 → 하늘 6가지. lib/sky-art artWeather 에 적설(snow > 0)만 더 본다(코드가 비여도 쌓이면 눈). */
export function skyCond(hour: CondHour): SkyCond {
  return snows(hour) ? "snow" : artWeather(hour);
}

/** 해 뜨기·지기 앞뒤 이만큼(시간)은 새벽·노을. */
export const TWILIGHT_H = 0.75;

/** 어두운 때인지(해 뜨기 전 · 진 뒤). 새벽·노을 띠 안은 밝은 쪽으로 본다. */
export const isDark = (at: number, sun: SunHours) => at < sun.rise - TWILIGHT_H || at > sun.set + TWILIGHT_H;

/** 그 시각(시 단위 소수)의 하늘 창 때. 비가 오면 "비", 아니면 해 뜨고 지는 시각으로 새벽 · 낮 · 노을 · 밤(눈은 때 그림 위에 눈송이). */
export function skyTime(at: number, cond: SkyCond, sun: SunHours): SkyTime {
  if (cond === "rain") return "rain";
  if (Math.abs(at - sun.rise) <= TWILIGHT_H) return "dawn";
  if (Math.abs(at - sun.set) <= TWILIGHT_H) return "dusk";
  return at > sun.rise && at < sun.set ? "day" : "night";
}

// ── 하늘 그림 18장(T2-D: public/sky/{wide,tall}/sky-<날씨>-<낮|sunset|밤>-<폭>.webp, lib/sky-art) ──
/** 그 때 · 하늘 · 어두움 → 그림 한 장(새벽은 노을 그림, 비 오는 밤은 비-밤). */
export const skyArt = (time: SkyTime, cond: SkyCond, dark: boolean): SkyArt => skyArtFor(time, cond, !dark);

// ── 비 세기 → 그림 단계 ──
/** 비 세기 → 하늘 창 빗줄기 단계(0 없음 · 1 약한 비 · 2 보통 비 · 3 강한 비 이상). 기상청 1시간 강수량 기준. */
export const rainLevel = (cond: SkyCond, mm: number | null, grade?: HourLevel): 0 | 1 | 2 | 3 => (cond !== "rain" ? 0 : mm == null ? grade?.rain ?? 1 : mm >= 15 ? 3 : mm >= 3 ? 2 : 1);

/** 비 오는 시간 묶음: 확률 40% 이상이거나 양이 있는 시간을 이어 묶는다([a, b) 시). */
export function rainRuns(day: readonly Pick<ScoredHour, "hour" | "pop" | "rain" | "grade">[]) {
  const runs: { a: number; b: number; pop: number; mm: number }[] = [];
  for (const hour of day) {
    if (!(hour.pop >= RAIN_POP_LINE || rains(hour))) continue;
    const last = runs.at(-1);
    if (last && last.b === hour.hour) { last.b = hour.hour + 1; last.pop = Math.max(last.pop, hour.pop); last.mm = Math.max(last.mm, hour.rain ?? 0); }
    else runs.push({ a: hour.hour, b: hour.hour + 1, pop: hour.pop, mm: hour.rain ?? 0 });
  }
  return runs;
}

// ── 하루 하늘 띠 자료 ──
export type StripHour = {
  hour: number;
  time: string;
  cond: SkyCond;
  sky: SkyTime;
  score: number;
  level: LevelKey;
  word: string;
  temp: number;
  feel: number;
  /** 숫자를 모르면 null(등급은 grade) */
  wind: number | null;
  pop: number;
  rain: number | null;
  grade?: HourLevel;
  snow: number;
  /** 비 오는 시간(띠 아래 파란 줄) */
  wet: boolean;
  /** 좋은 때 1·2·3등 안이면 그 등수, 아니면 null */
  rank: 1 | 2 | 3 | null;
};

/** 하루 24시간 → 띠 칸. 값은 예보 그대로(반올림은 그릴 때). ranks = topWindows 의 1·2·3등(그 날 것만). */
export function dayStrip(day: readonly ScoredHour[], sun: SunHours, ranks: readonly Run[] = []): StripHour[] {
  return day.map((hour) => {
    const cond = skyCond(hour);
    const index = ranks.findIndex((run) => hour.hour >= run.a && hour.hour < run.b);
    return {
      hour: hour.hour, time: hour.time, cond, sky: skyTime(hour.hour + 0.5, cond, sun),
      score: hour.score, level: hour.level.key, word: hour.level.word,
      temp: hour.temp, feel: hour.feel, wind: hour.wind, pop: hour.pop, rain: hour.rain, snow: hour.snow ?? 0, ...(hour.grade ? { grade: hour.grade } : {}),
      wet: hour.pop >= RAIN_POP_LINE || rains(hour),
      rank: index >= 0 && index < 3 ? ((index + 1) as 1 | 2 | 3) : null,
    };
  });
}

/** 띠 깃발 1·2·3: 그 묶음의 가운데 시각(0~24). */
export const flagsOf = (ranks: readonly Run[]) => ranks.slice(0, 3).map((run, index) => ({ no: (index + 1) as 1 | 2 | 3, at: (run.a + run.b) / 2, a: run.a, b: run.b, avg: run.avg }));

/** 하늘 띠 색 이름(tokens.css 의 --sky-band-<이름>). */
export type BandTone = "night" | "deep" | "dawn" | "peach" | "light" | "day" | "amber" | "dusk" | "violet" | "late";

/** 하루 띠의 하늘 색 멈춤점: 해 뜨고 지는 시각을 따라 밤 → 새벽 → 낮 → 노을 → 밤. at = 0..24 시. */
export function bandStops(sun: SunHours): { at: number; tone: BandTone }[] {
  const mid = (sun.rise + sun.set) / 2;
  const raw: { at: number; tone: BandTone }[] = [
    { at: 0, tone: "night" },
    { at: sun.rise - 1.4, tone: "deep" },
    { at: sun.rise, tone: "dawn" },
    { at: sun.rise + 1, tone: "peach" },
    { at: sun.rise + 2.2, tone: "light" },
    { at: mid, tone: "day" },
    { at: sun.set - 2.2, tone: "light" },
    { at: sun.set - 0.9, tone: "amber" },
    { at: sun.set, tone: "dusk" },
    { at: sun.set + 1, tone: "violet" },
    { at: sun.set + 2.4, tone: "late" },
    { at: 24, tone: "night" },
  ];
  // 멈춤점은 0..24 안에서 앞으로만 간다(극단 좌표에서도 SVG 가 깨지지 않게).
  let last = 0;
  return raw.map((stop) => { last = Math.min(24, Math.max(last, stop.at)); return { at: last, tone: stop.tone }; });
}

/** 해가 지나가는 길 위의 해 자리(0..1, 0..1): 해 뜰 때 왼쪽 바닥, 한낮에 꼭대기, 질 때 오른쪽 바닥. 밤이면 null. */
export function sunAt(at: number, sun: SunHours): { x: number; y: number } | null {
  if (at < sun.rise || at > sun.set) return null;
  const k = (at - sun.rise) / (sun.set - sun.rise);
  return { x: at / 24, y: 1 - 4 * k * (1 - k) };
}

/** [숫자로 보기] 줄: 3시간마다(오늘은 지금 시각부터, 내일은 새벽 6시부터) + 고른 시각. 0..23 오름차순, 겹치지 않게. */
export function numberRows(from: number, picked: number | null): number[] {
  const start = Math.max(0, Math.min(23, from));
  const set = new Set<number>([start]);
  for (let hour = Math.ceil(start / 3) * 3; hour <= 23; hour += 3) set.add(hour);
  if (picked != null && picked >= 0 && picked <= 23) set.add(picked);
  return [...set].sort((a, b) => a - b);
}
