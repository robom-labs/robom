// 시안 2판 옷차림: 체감 온도 · 비 · 밤 → 옷걸이 줄에 걸 옷(lib/wear-art 이름). 시안 날씨별 판과 같은 짝.
import type { Sense } from "./outfit";

export type WearKey =
  | "cap" | "beanie" | "band" | "sunglasses" | "gaiter"
  | "singlet" | "tee" | "longsleeve" | "windbreaker" | "vest" | "jacket" | "raincoat"
  | "shorts" | "halftights" | "tights" | "pants"
  | "gloves" | "mittens" | "socks" | "longsocks" | "armsleeves" | "light" | "bottle";

/** 체감 단계(낮은 쪽부터). 경계는 lib/outfit 의 12단계와 같다. */
const EDGES = [-12, -8, -4, 0, 4, 8, 12, 16, 20, 24, 28];
const LEVELS: WearKey[][] = [
  ["beanie", "gaiter", "longsleeve", "jacket", "pants", "mittens"], // -12 아래
  ["beanie", "gaiter", "longsleeve", "jacket", "pants", "mittens"], // -12 ~ -8
  ["beanie", "longsleeve", "jacket", "pants", "mittens"], // -8 ~ -4
  ["beanie", "longsleeve", "windbreaker", "pants", "gloves"], // -4 ~ 0
  ["beanie", "longsleeve", "windbreaker", "tights", "gloves"], // 0 ~ 4
  ["band", "longsleeve", "windbreaker", "tights", "gloves"], // 4 ~ 8
  ["band", "longsleeve", "vest", "tights", "socks"], // 8 ~ 12
  ["band", "longsleeve", "halftights", "socks"], // 12 ~ 16
  ["band", "tee", "armsleeves", "halftights", "socks"], // 16 ~ 20
  ["cap", "tee", "shorts", "socks"], // 20 ~ 24
  ["cap", "sunglasses", "singlet", "shorts", "socks"], // 24 ~ 28
  ["cap", "sunglasses", "singlet", "shorts", "socks", "bottle"], // 28 위
];

const levelOf = (feel: number) => { const i = EDGES.findIndex((edge) => feel < edge); return i === -1 ? EDGES.length : i; };

/** 그 시각에 입을 옷. sense: 가볍게(+1) · 알맞게 · 따뜻하게(-1). */
export function wearFor({ feel, rainy, night }: { feel: number; rainy: boolean; night: boolean }, sense: Sense = "fit"): WearKey[] {
  const i = Math.min(LEVELS.length - 1, Math.max(0, levelOf(feel) + (sense === "light" ? 1 : sense === "warm" ? -1 : 0)));
  let items = [...LEVELS[i]];
  if (rainy) items = feel >= 16 ? ["cap", "tee", "raincoat", "shorts", "socks"] : ["longsleeve", "raincoat", "tights", "gloves"];
  if (night && !items.includes("light")) items = [...items.filter((key) => key !== "sunglasses"), "light"];
  return items;
}
