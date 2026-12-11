// 쪽이 있는 도구(/tools/ 탭 칸 · 사이트맵 · 프리렌더가 같이 읽음 — scripts/site-routes.mjs 가 아래 "slug" 줄을 읽는다).
// ⑥-4 주소와 다른 이름으로 먼저 열린 쪽(옛 #128)은 그 쪽으로 이어 둔다(TOOL_PAGE_ALIAS).
import { toolHref } from "@/lib/tools-engine/registry";

export const OPEN_TOOL_SLUGS: readonly string[] = [
  "pace", "predict", "splits", "heart-rate", "fuel", "heat", "cadence", "treadmill", "vdot", "calorie", "convert",
  "walk-run", "easy-pace", "walk-tap", "week-days", "first-kit", "shoe-pick", "laps", "to-30min", "my-5k", "first-race", "daylight", "after-meal", "walk-vs-run", "steps-km", "warmup",
  "shoes", "cutoff", "taper", "sweat", "water", "cheer", "go-out", "vo2max", "load", "carb-load", "gap", "reverse-goal", "trail",
];

/** ⑥-4 주소 → 이미 있는 쪽. */
export const TOOL_PAGE_ALIAS: Readonly<Record<string, string>> = { vdot: "/tools/training-pace/", calorie: "/tools/calories/", convert: "/tools/track/" };

export const isOpenTool = (slug: string) => OPEN_TOOL_SLUGS.includes(slug);
export const openToolHref = (slug: string) => TOOL_PAGE_ALIAS[slug] ?? toolHref(slug);
