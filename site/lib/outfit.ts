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
  const parts = outfitParts(level, sit ? sit.items : null, conds);
  return { level, sit, pic, items, parts, wear: level.wear, groups, tips, conds, label: sit ? sit.when.split(" · ")[0] : null };
}

// ── §59 부위별 한 줄: 머리·상의·하의·신발·소품. 그림에 보이는 옷과 맞추고, 짧은 이유 한 줄을 붙인다. ──
export type PartKey = "head" | "top" | "bottom" | "feet" | "gear";
export type OutfitPart = { key: PartKey; label: string; item: string; why: string };
export const PART_LABEL: Record<PartKey, string> = { head: "머리", top: "상의", bottom: "하의", feet: "신발", gear: "소품" };
const PART_ORDER: PartKey[] = ["head", "top", "bottom", "feet", "gear"];

/** 옷 이름 → 부위. 그림 번호 점도 이 부위 번호를 쓴다. */
export function partOf(item: string): PartKey {
  if (/양말|러닝화|신발/.test(item)) return "feet";
  if (/장갑|팔밴드|선글라스|토시|라이트/.test(item)) return "gear";
  if (/비니|모자|헤어밴드|귀마개|넥워머|마스크/.test(item)) return "head";
  if (/타이츠|반바지|바지/.test(item)) return "bottom";
  return "top";
}

const wearOf = (level: OutfitLevel, part: string) => (level.wear as string[][]).find(([name]) => name === part)?.[1] ?? null;

function whyOf(key: PartKey, index: number, item: string | null, rainy: boolean, night: boolean): string {
  if (key === "head") {
    if (!item) return "뛰면 머리는 금방 데워져요";
    if (rainy) return "챙이 빗물을 눈에서 막아요";
    if (index <= 2) return "귀·얼굴이 제일 먼저 시려요";
    if (index <= 4) return "귀가 시리지 않게 덮어요";
    return "햇빛과 땀을 막아 줘요";
  }
  if (key === "top") {
    if (rainy) return /방수/.test(item ?? "") ? "비가 몸까지 스미지 않게" : "젖어도 빨리 말라요";
    if (index <= 1) return "두 겹으로 몸 열을 지켜요";
    if (index <= 5) return "겉옷이 찬바람을 막아요";
    if (index <= 7) return "뛰면 금방 데워져요, 얇게";
    return "땀이 빨리 말라 덜 더워요";
  }
  if (key === "bottom") {
    if (index <= 4) return "허벅지가 식으면 다리가 무거워요";
    if (index <= 6) return "무릎을 따뜻하게 감싸요";
    return "다리는 금방 데워져요";
  }
  if (key === "feet") {
    if (rainy) return "젖은 양말은 물집이 잘 생겨요";
    if (index <= 2) return "두꺼운 양말로 발가락이 덜 시려요";
    if (index >= 9) return "얇은 양말이라 땀이 덜 차요";
    return "러닝 양말이 물집을 막아요";
  }
  if (!item) return "손이 시리지 않은 날이에요";
  if (night && /팔밴드/.test(item)) return "밤엔 차와 자전거가 나를 보게";
  if (/선글라스/.test(item)) return "눈부심과 자외선을 막아요";
  if (index <= 2) return "손이 제일 먼저 얼어요";
  return "손이 따뜻하면 덜 추워요";
}

/** 그림 한 장(단계 또는 밤·비 상황)에 맞춘 부위 다섯 줄. sitItems 가 있으면 그림 속 옷 이름을 쓴다. */
export function outfitParts(level: OutfitLevel, sitItems: readonly string[] | null, conds: readonly string[] = []): OutfitPart[] {
  const index = data.levels.findIndex((item) => item.id === level.id);
  const rainy = conds.includes("rain") || conds.includes("snow_ice");
  const night = conds.includes("night");
  const text: Record<PartKey, string[]> = { head: [], top: [], bottom: [], feet: [], gear: [] };
  if (sitItems) {
    for (const item of sitItems) text[partOf(item)].push(item);
  } else {
    const head = wearOf(level, "머리"); const face = wearOf(level, "얼굴·목");
    if (head) text.head.push(head);
    if (face) (/선글라스/.test(face) ? text.gear : text.head).push(face);
    const top = wearOf(level, "윗옷"); if (top) text.top.push(top);
    const bottom = wearOf(level, "아래옷"); if (bottom) text.bottom.push(bottom);
    const hand = wearOf(level, "손"); if (hand) text.gear.unshift(hand);
  }
  const sock = wearOf(level, "발");
  text.feet = [`흰 러닝화${sock ? ` + ${sock}` : ""}`];
  return PART_ORDER.map((key) => {
    const item = text[key].length ? text[key].join(" · ") : null;
    return { key, label: PART_LABEL[key], item: item ?? "없어도 돼요", why: whyOf(key, index, item, rainy, night) };
  });
}
