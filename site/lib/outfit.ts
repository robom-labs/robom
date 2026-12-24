// 옷차림 v24(24판 §18): 체감 12단계 그림 + 밤·비 상황 그림 + 챙길 것·한마디.
// 자료는 data/outfit-v24.json 하나(outfit-art/tools/outfit_site_export.py 가 만듦). 고르는 규칙만 여기에.
import data from "@/data/outfit-v24.json";
import { isRainy, type HourWeather } from "./score";
import { rainAtLeast, rains, snows, sureWind } from "./weather/kma-level";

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

type Hour = Pick<HourWeather, "feel" | "pop" | "rain" | "light" | "wind" | "uv" | "code" | "pm25" | "humidity" | "grade"> & { snow?: number };

const thunder = (code: number) => code >= 95 && code <= 99;
const snowy = (hour: Hour) => snows(hour) || (hour.code >= 71 && hour.code <= 77) || hour.code === 85 || hour.code === 86;

/** 지금 맞는 상황 이름들(gear.json conditions 의 id). 순서 = 중요한 것 먼저. */
export function conditionsOf(hour: Hour): string[] {
  const out: string[] = [];
  if (rainAtLeast(hour, 10) || thunder(hour.code)) out.push("rain_heavy");
  if (hour.pm25 != null && hour.pm25 > 75) out.push("dust_very_bad");
  if (hour.feel >= 31) out.push("heat");
  if (snowy(hour) || (hour.feel <= 0 && rains(hour))) out.push("snow_ice");
  if (isRainy(hour)) out.push("rain");
  if (!hour.light) out.push("night");
  if (hour.feel < 4) out.push("cold");
  if (hour.light && hour.feel >= 20) out.push("warm");
  if (sureWind(hour) >= 8) out.push("wind");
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
  if (/장갑|팔밴드|선글라스|토시|라이트|반사/.test(item)) return "gear";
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
  // 신발·양말: 그림 옷에 있으면(눈 SN 의 방한 양말 · 미끄럼 방지 러닝화 …) 그것, 없으면 흰 러닝화 + 그 단계 양말.
  const shoe = text.feet.find((item) => /러닝화|신발/.test(item)) ?? "흰 러닝화";
  const sock = text.feet.filter((item) => /양말/.test(item)).join(" · ") || wearOf(level, "발");
  text.feet = [`${shoe}${sock ? ` + ${sock}` : ""}`];
  return PART_ORDER.map((key) => {
    const item = text[key].length ? text[key].join(" · ") : null;
    return { key, label: PART_LABEL[key], item: item ?? "없어도 돼요", why: whyOf(key, index, item, rainy, night) };
  });
}

// ── 오늘 2차(T2-P): 마네킹 이름표 5 · 챙길 것 알약 3 ──
// 그림은 v24 실사 그림 한 장(OutfitPic) 그대로, 이름표는 그림 속 옷 점(dots)에 선으로 잇는다(MASTER ④-2 "기존 그림 + 좌표").
export type TagKey = "head" | "top" | "hand" | "bottom" | "feet";
export const TAG_LABEL: Record<TagKey, string> = { head: "머리", top: "윗옷", hand: "장갑", bottom: "아래", feet: "양말" };
export const TAG_ORDER: readonly TagKey[] = ["head", "top", "hand", "bottom", "feet"];
/** 점이 없는 옷(양말·맨손 등)의 자리: 그림 상자 안 비율(0..1). 540×900 v24 그림의 사람 자리. */
const TAG_HOME: Record<TagKey, [number, number]> = { head: [0.5, 0.06], top: [0.5, 0.3], hand: [0.31, 0.5], bottom: [0.45, 0.62], feet: [0.46, 0.95] };
/** 이름표에 비어 있을 때 쓰는 말(옷이 없는 부위). */
export const TAG_NONE = "없이";

export type MannequinTag = { key: TagKey; label: string; text: string; none: boolean; at: [number, number] };

/** 긴 옷 이름 → 이름표 한 마디: 괄호 덧말을 빼고, "A + B" 는 겉옷 B, "A · B" 는 A. */
export function tagText(item: string): string {
  const plain = item.replace(/\s*\([^)]*\)/g, "").trim();
  const layers = plain.split(" + ");
  const outer = layers[layers.length - 1];
  return outer.split(" · ")[0].trim();
}

/** 옷 이름에 맞는 그림 점: 같은 이름 → 이름이 서로 들어 있음. 없으면 null. */
function dotFor(pic: OutfitPic, items: readonly string[]): [number, number] | null {
  for (const item of items) {
    const name = item.replace(/\s*\([^)]*\)/g, "").trim();
    const dot = pic.dots.find((d) => d.item === name) ?? pic.dots.find((d) => name.includes(d.item) || d.item.includes(name));
    if (dot) return [dot.at[0], dot.at[1]];
  }
  return null;
}

/** 부위 다섯 줄(outfitParts) + 그림 한 장 → 이름표 다섯(머리 · 윗옷 · 장갑 · 아래 · 양말). 위에서 아래 순서. */
export function mannequinTags(parts: readonly OutfitPart[], pic: OutfitPic | null): MannequinTag[] {
  const part = (key: PartKey) => parts.find((item) => item.key === key) ?? null;
  const items = (key: PartKey) => { const found = part(key); return found && found.item !== "없어도 돼요" ? found.item.split(" · ").map((piece) => piece.trim()).filter(Boolean) : []; };
  const gear = items("gear");
  const glove = gear.filter((item) => /장갑/.test(item));
  const feet = items("feet").flatMap((item) => item.split(" + ")).map((item) => item.trim());
  const sock = feet.filter((item) => /양말/.test(item));
  const pieces: Record<TagKey, string[]> = {
    head: items("head"),
    top: items("top"),
    hand: glove,
    bottom: items("bottom"),
    feet: sock.length ? sock : feet,
  };
  return TAG_ORDER.map((key) => {
    const list = pieces[key];
    const none = list.length === 0;
    const at = (pic ? (key === "top" ? dotFor(pic, list.flatMap((item) => item.split(" + ")).reverse()) : dotFor(pic, list)) : null) ?? TAG_HOME[key];
    return { key, label: TAG_LABEL[key], text: none ? TAG_NONE : tagText(key === "top" ? list.join(" + ") : list[0]), none, at };
  });
}

/** 챙길 것 알약: 상황(비·밤·추위…)마다 가져갈 것 → 그 단계 기본 → 늘 챙길 것 순서로, 괄호 덧말을 뺀 이름 n개(겹침 없이). */
export function carryPills(conds: readonly string[], level: Pick<OutfitLevel, "carry">, n = 3): string[] {
  const fromConds = conds.flatMap((id) => data.conditions.find((item) => item.id === id)?.carry ?? []);
  const names = [...fromConds, ...level.carry, ...data.always.carry].map((item) => item.replace(/\s*\([^)]*\)/g, "").trim()).filter(Boolean);
  return [...new Set(names)].slice(0, n);
}

// ── 마네킹 그림 고르기(오늘 2차): 그 시각에 맞는 그림이 있으면 쓰고, 없으면 그림을 내보내지 않는다 ──
// 비 오는 밤 = RN<비 띠 번호>, 눈 = SN<비 띠 번호>, 폭염(체감 31° 이상, 비·밤 아님) = H1 — lib/outfit-grid 와 같은 규칙.
// 묶음 번호는 R 과 같다(levels.json: 1 = L01~L05, 2 = L06~L08, 3 = L09~L12). 12/14 부터 14장 모두 자료에 있다.
// 자료에 없는 그림 id 가 나오면 R · L12 그림으로 대신하지 않는다(빈칸 · 깨진 그림 · 맞지 않는 옷 그림 0).
type OutfitArtSource = { id: string; items: string[]; pics: Record<Who, OutfitPic> };
const ART_SOURCES: readonly OutfitArtSource[] = [...data.situations, ...data.levels] as readonly OutfitArtSource[];

/** 그 시각에 맞는 옷 그림 id(outfitFor 가 고른 것에 비 밤 · 눈 · 폭염을 더 나눈 것). */
export function wantedArtId(fit: { level: { id: string }; sit: { id: string } | null; conds: readonly string[] }): string {
  if (fit.sit && fit.sit.id.startsWith("R")) {
    if (fit.conds.includes("snow_ice")) return `SN${fit.sit.id.slice(1)}`;
    if (fit.conds.includes("night")) return `RN${fit.sit.id.slice(1)}`;
  }
  if (!fit.sit && fit.conds.includes("heat")) return "H1";
  return fit.sit?.id ?? fit.level.id;
}

/** 그림 id → 자료에 있는 그림(여 · 남) 또는 null. */
export const outfitArt = (id: string): OutfitArtSource | null => ART_SOURCES.find((item) => item.id === id) ?? null;

/** 마네킹 한 벌: 맞는 그림이 있으면 그 그림 + 그 그림 옷 이름표, 없으면 그림 없이 그 단계 기본 옷 이름표만(그 그림에만 있을 옷은 뺌). */
export function mannequinFor(fit: ReturnType<typeof outfitFor>, who: Who): { id: string; pic: OutfitPic | null; tags: MannequinTag[] } {
  const id = wantedArtId(fit);
  const art = outfitArt(id);
  if (art) {
    const parts = art.id === (fit.sit?.id ?? fit.level.id) ? fit.parts : outfitParts(fit.level, art.id === fit.level.id ? null : art.items, fit.conds);
    return { id, pic: art.pics[who], tags: mannequinTags(parts, art.pics[who]) };
  }
  return { id, pic: null, tags: mannequinTags(outfitParts(fit.level, null, fit.conds), null) };
}
