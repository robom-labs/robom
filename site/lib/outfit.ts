// 옷차림 v24(24판 §18): 체감 12단계 그림 + 밤·비 상황 그림 + 챙길 것·한마디.
// 자료는 data/outfit-v24.json 하나(outfit-art/tools/outfit_site_export.py 가 만듦). 고르는 규칙만 여기에.
import data from "@/data/outfit-v24.json";
import { isRainy, type HourWeather } from "./score";

export type Who = "w" | "m";
export type Sense = "light" | "fit" | "warm";
export type OutfitPic = { src: string; size: number[]; dots: { item: string; at: number[] }[] };
export type OutfitLevel = (typeof data.levels)[number];

export const OUTFIT_LEVELS = data.levels;
export const OUTFIT_CONDITIONS = data.conditions;
export const OUTFIT_ALWAYS = data.always;
const EDGES = [-12, -8, -4, 0, 4, 8, 12, 16, 20, 24, 28];

/** 체감 온도 → 0..11 (L01..L12) */
export const levelIndex = (feel: number) => { const index = EDGES.findIndex((edge) => feel < edge); return index === -1 ? EDGES.length : index; };

/** 가볍게 = 한 단계 따뜻한 쪽 옷(+1), 따뜻하게 = 한 단계 추운 쪽 옷(-1). 끝 단계는 그대로. */
export const shiftLevel = (index: number, sense: Sense) => Math.min(data.levels.length - 1, Math.max(0, index + (sense === "light" ? 1 : sense === "warm" ? -1 : 0)));

type Hour = Pick<HourWeather, "feel" | "pop" | "rain" | "light" | "wind" | "uv" | "code" | "pm25" | "humidity"> & { snow?: number };

const thunder = (code: number) => code >= 95 && code <= 99;
const snowy = (hour: Hour) => (hour.snow ?? 0) > 0 || (hour.code >= 71 && hour.code <= 77) || hour.code === 85 || hour.code === 86;

/** 지금 맞는 상황 이름들(gear.json conditions 의 id). 순서 = 중요한 것 먼저. */
export function conditionsOf(hour: Hour): string[] {
  const out: string[] = [];
  if (hour.rain >= 10 || thunder(hour.code)) out.push("rain_heavy");
  if (hour.pm25 != null && hour.pm25 > 75) out.push("dust_very_bad");
  if (hour.feel >= 31) out.push("heat");
  if (snowy(hour) || (hour.feel <= 0 && hour.rain > 0)) out.push("snow_ice");
  if (isRainy(hour)) out.push("rain");
  if (!hour.light) out.push("night");
  if (hour.feel < 4) out.push("cold");
  if (hour.light && hour.feel >= 20) out.push("warm");
  if (hour.wind >= 8) out.push("wind");
  if (hour.pm25 != null && hour.pm25 > 35 && hour.pm25 <= 75) out.push("dust");
  if (hour.light && hour.uv >= 6) out.push("uv");
  if (hour.humidity >= 80 && hour.feel >= 20) out.push("humid");
  return out;
}

const bandOf = (bands: Record<string, string[]>, id: string) => Object.keys(bands).find((key) => bands[key].includes(id)) ?? null;

/** 고른 시각·두께·사람 → 그림 한 장 + 입을 것 + 챙길 것 + 한마디. 그림 순서: 비 → 밤 → 단계. */
export function outfitFor(hour: Hour, sense: Sense, who: Who) {
  const level = data.levels[shiftLevel(levelIndex(hour.feel), sense)];
  const conds = conditionsOf(hour);
  const rainy = conds.includes("rain") || conds.includes("snow_ice");
  const sitId = rainy ? bandOf(data.bands.rain, level.id) : conds.includes("night") ? bandOf(data.bands.night, level.id) : null;
  const sit = sitId ? data.situations.find((item) => item.id === sitId) ?? null : null;
  const pic: OutfitPic = (sit ?? level).pics[who];
  const items = (sit ?? level).items;
  const picked = conds.map((id) => data.conditions.find((item) => item.id === id)!).filter(Boolean);
  const seen = new Set<string>(items);
  const fresh = (list: string[]) => list.filter((item) => { const have = seen.has(item) || items.some((on) => item.startsWith(on)); seen.add(item); return !have; });
  // 챙길 것 묶음: 상황마다(밤·비·추위·더위…) 걸칠 것 + 가져갈 것, 그다음 그 단계 기본.
  const groups = [
    ...picked.map((item) => ({ id: item.id, label: item.label, items: fresh([...item.wear, ...item.carry]) })),
    { id: "base", label: "그 밖에", items: fresh(level.carry) },
  ].filter((group) => group.items.length > 0);
  const tips = [...picked.flatMap((item) => item.tips), ...level.tips].slice(0, 2);
  return { level, sit, pic, items, wear: level.wear, groups, tips, conds, label: sit ? sit.when.split(" · ")[0] : null };
}
