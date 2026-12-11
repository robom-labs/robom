// 쪽이 있는 도구(/tools/ 탭 칸 · 사이트맵 · 프리렌더가 같이 읽음 — scripts/site-routes.mjs 가 아래 "slug" 줄을 읽는다).
// 주소는 ⑥-4 표 그대로(/tools/<slug>/). 옛 #128 주소(/tools/training-pace/ · /tools/track/ · /tools/calories/)는 새 주소를 canonical 로 둔다(MOVED_TOOL_PAGES).
import { toolHref } from "@/lib/tools-engine/registry";

export const OPEN_TOOL_SLUGS: readonly string[] = [
  "pace", "predict", "splits", "heart-rate", "fuel", "heat", "cadence", "treadmill", "vdot", "calorie", "convert",
  "walk-run", "easy-pace", "walk-tap", "week-days", "first-kit", "shoe-pick", "laps", "to-30min", "my-5k", "first-race", "daylight", "after-meal", "walk-vs-run", "steps-km", "warmup",
  "shoes", "cutoff", "taper", "sweat", "water", "cheer", "go-out", "vo2max", "load", "carb-load", "gap", "reverse-goal", "trail",
];

/** 옛 주소 → ⑥-4 새 주소(옛 쪽은 canonical 새 주소 · noindex · 사이트맵에서 뺌). */
export const MOVED_TOOL_PAGES: Readonly<Record<string, string>> = { "/tools/training-pace/": "/tools/vdot/", "/tools/track/": "/tools/convert/", "/tools/calories/": "/tools/calorie/" };

export const isOpenTool = (slug: string) => OPEN_TOOL_SLUGS.includes(slug);
export const openToolHref = (slug: string) => toolHref(slug);
