// 옷차림 마네킹 자료(오늘 2차): 체감 12단계(data/outfit-v24.json levels) × 날씨 5칸 → 그림 한 장 + 이름표 5자리.
// 그림 고르기는 lib/outfit.ts outfitFor → wantedArtId → outfitArt 를 그대로 부른다(화면 mannequinFor 와 같은 규칙). 여기서는 그 그림의 옷 이름을 마네킹 자리에 나눠 담기만 한다.
// 단계 경계(-12·-8·…·28°)·비/밤 띠(R1~3·N1~3 · RN1~3 · SN1~3)·폭염(H1, 체감 31° 이상)은 모두 lib/outfit.ts · data/outfit-v24.json 값이다. 새 기준을 만들지 않는다.
import data from "@/data/outfit-v24.json";
import { OUTFIT_LEVELS, outfitArt, outfitFor, partOf, wantedArtId, type OutfitPic, type Who } from "./outfit";

/** 마네킹 이름표 5자리: 머리 · 윗옷 · 장갑 · 아래 · 양말. */
export type SlotKey = "head" | "top" | "hand" | "bottom" | "feet";
export const MANNEQUIN_SLOTS: readonly { key: SlotKey; label: string }[] = [
  { key: "head", label: "머리" },
  { key: "top", label: "윗옷" },
  { key: "hand", label: "장갑" },
  { key: "bottom", label: "아래" },
  { key: "feet", label: "양말" },
];

/** 날씨 5칸: 낮 L · 밤 N · 비 R · 비 오는 밤 RN · 눈 SN. */
export type OutfitWeather = "day" | "night" | "rain" | "rain_night" | "snow";
export const OUTFIT_WEATHERS: readonly OutfitWeather[] = ["day", "night", "rain", "rain_night", "snow"];

export type MannequinTag = { slot: SlotKey; label: string; item: string | null; at: Record<Who, number[] | null> };
export type OutfitCell = {
  level: string;
  range: string;
  weather: OutfitWeather;
  /** 지금 보여 줄 그림 id(L01~L12 · N1~3 · R1~3 · RN1~3 · SN1~3) */
  pic: string;
  pics: Record<Who, OutfitPic>;
  tags: MannequinTag[];
  /** 5자리 밖 옷·소품(LED 팔밴드 · 선글라스 · 토시 …) — 챙길 것 알약 쪽 */
  extra: string[];
  /** 이 칸에 맞는 그림이 아직 없으면 바라는 그림 id(빠진 그림 목록과 같은 id) */
  want: string | null;
};

// 단계마다 가운데 체감 온도(양 끝 단계는 경계에서 2° 바깥). 폭염(31°) 아래로 둬서 단계 그림만 본다.
const FEEL = OUTFIT_LEVELS.map((level) => (level.min == null ? (level.max as number) - 2 : level.max == null ? level.min + 2 : (level.min + level.max) / 2));

/** 날씨 칸 → outfitFor 가 읽는 한 시간 값(그 칸이 뜻하는 것만 켬). */
function hourOf(feel: number, weather: OutfitWeather) {
  const wet = weather === "rain" || weather === "rain_night";
  return {
    feel,
    pop: wet || weather === "snow" ? 80 : 0,
    rain: wet ? 1 : 0,
    snow: weather === "snow" ? 1 : 0,
    code: wet ? 61 : weather === "snow" ? 73 : 0,
    light: weather !== "night" && weather !== "rain_night",
    wind: 0, uv: 0, pm25: null, humidity: 50,
  };
}

const slotOf = (item: string): SlotKey | null => {
  if (/장갑/.test(item)) return "hand";
  const part = partOf(item);
  return part === "gear" ? null : part;
};

export function outfitCell(levelIndex: number, weather: OutfitWeather): OutfitCell {
  const level = OUTFIT_LEVELS[levelIndex];
  const fit = outfitFor(hourOf(FEEL[levelIndex], weather), "fit", "w");
  const wanted = wantedArtId(fit);
  const art = outfitArt(wanted);
  // 자료에 그 그림이 없으면 칸은 outfitFor 그림을 두고 want 로 가리킨다(아래 OUTFIT_ART_MISSING, 지금은 0).
  const id = art ? art.id : fit.sit ? fit.sit.id : level.id;
  const pics = (art ?? fit.sit ?? level).pics as Record<Who, OutfitPic>;
  const items: string[] = [...(art ? art.items : fit.items)];
  const text: Record<SlotKey, string[]> = { head: [], top: [], hand: [], bottom: [], feet: [] };
  const extra: string[] = [];
  for (const item of items) { const slot = slotOf(item); if (slot) text[slot].push(item); else extra.push(item); }
  // "양말" 자리는 양말만: 그림 옷의 러닝화(눈 SN 미끄럼 방지 러닝화)는 extra 로.
  if (text.feet.some((item) => /양말/.test(item))) { extra.push(...text.feet.filter((item) => !/양말/.test(item))); text.feet = text.feet.filter((item) => /양말/.test(item)); }
  // 양말이 그림 옷 이름에 없으면 그 단계 "발" 글(lib/outfit.ts outfitParts 와 같은 자리).
  if (!text.feet.length) { const sock = (level.wear as string[][]).find(([part]) => part === "발")?.[1]; if (sock) text.feet.push(sock); }
  const dotAt = (who: Who, names: string[]) => pics[who].dots.find((dot) => names.includes(dot.item))?.at ?? null;
  const tags = MANNEQUIN_SLOTS.map(({ key, label }) => ({
    slot: key, label, item: text[key].length ? text[key].join(" · ") : null,
    at: { w: dotAt("w", text[key]), m: dotAt("m", text[key]) },
  }));
  return { level: level.id, range: level.range, weather, pic: id, pics, tags, extra, want: art ? null : wanted };
}

/** 12단계 × 날씨 5칸 = 60칸. */
export const OUTFIT_GRID: readonly OutfitCell[] = OUTFIT_LEVELS.flatMap((_, index) => OUTFIT_WEATHERS.map((weather) => outfitCell(index, weather)));

/** 아직 없는 옷 그림(같은 러너 · 여 w / 남 m 두 장씩). 12/14 RN1~3 · SN1~3 · H1 이 들어와 비어 있어야 한다. */
export type MissingArt = { id: string; when: string; now: string; levels: string[]; files: string[] };
const missingFrom = (weather: OutfitWeather, when: string): MissingArt[] => {
  const byWant = new Map<string, MissingArt>();
  for (const cell of OUTFIT_GRID) {
    if (cell.weather !== weather || !cell.want) continue;
    const row = byWant.get(cell.want) ?? { id: cell.want, when: `${when} · ${data.situations.find((sit) => sit.id === cell.pic)?.when.split(" · ")[1] ?? cell.range}`, now: cell.pic, levels: [], files: (["w", "m"] as const).map((who) => `/outfit/v24/${who}_${cell.want}.webp`) };
    row.levels.push(cell.level);
    byWant.set(cell.want, row);
  }
  return [...byWant.values()];
};
export const OUTFIT_ART_MISSING: readonly MissingArt[] = [
  ...missingFrom("rain_night", "비 오는 밤"),
  ...missingFrom("snow", "눈"),
  ...(outfitArt("H1") ? [] : [{ id: "H1", when: "폭염 · 체감 31° 이상", now: "L12", levels: ["L12"], files: ["/outfit/v24/w_H1.webp", "/outfit/v24/m_H1.webp"] }]),
];
