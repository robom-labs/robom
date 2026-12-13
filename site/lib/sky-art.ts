// 하늘 그림 자료(오늘 2차): 하늘 창 5가지 때 · 하루 하늘 띠 날씨 표시 · 하늘 그림 18장(6 날씨 × 낮·노을·밤) 고르기.
// 그림은 public/sky/{wide,tall}/sky-<날씨>-<시간>-<폭>.webp(scripts/build-sky-art.mjs 가 만들고 data/sky-art.json 에 용량을 적음).
// 날씨 나누기는 lib/today-model.ts skyKind · skyWord 와 같은 기준(WMO 코드 · 비 0.3mm · 확률 60%)만 쓴다. 때(5가지) 고르기는 화면 쪽 계산이 한다.
import table from "@/data/sky-art.json";
import type { HourWeather } from "./score";

/** 그림 날씨 6가지(art-v25 이름): 맑음 · 구름 · 흐림 · 비 · 눈 · 안개 */
export type ArtWeather = "clear" | "cloud" | "overcast" | "rain" | "snow" | "fog";
/** 그림 시간 3가지: 낮 · 노을 · 밤 */
export type ArtTime = "day" | "sunset" | "night";
export type ArtOrient = "wide" | "tall";
export type SkyArt = { weather: ArtWeather; time: ArtTime };

export const ART_WEATHERS = table.weathers as readonly ArtWeather[];
export const ART_TIMES = table.times as readonly ArtTime[];
export const ART_WEATHER_WORD: Record<ArtWeather, string> = { clear: "맑음", cloud: "구름", overcast: "흐림", rain: "비", snow: "눈", fog: "안개" };
export const SKY_ART_WIDTHS = table.widths as Record<ArtOrient, readonly number[]>;
/** 폭마다 한 장 용량 상한(바이트). 시험이 public/sky 파일을 이 값과 견준다. */
export const SKY_ART_BUDGET = table.budget as Record<ArtOrient, Record<string, number>>;
/** 파일마다 실제 용량(바이트): "wide/sky-clear-day" → 폭 순서대로 */
export const SKY_ART_BYTES = table.bytes as Record<string, readonly number[]>;

/** 한 시간 날씨 → 그림 날씨. 눈·비 기준은 skyKind, 흐림·안개·구름은 skyWord 와 같다. */
export function artWeather(hour: Pick<HourWeather, "code" | "rain" | "pop"> & { snow?: number }): ArtWeather {
  const c = hour.code;
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  if (hour.rain >= 0.3 || hour.pop >= 60 || (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) return "rain";
  if (c === 45 || c === 48) return "fog";
  if (c === 3) return "overcast";
  if (c >= 1) return "cloud";
  return "clear";
}

// ── 하늘 창 5가지 때(시안 Today 판 diorama 의 day · dawn · dusk · night · rain) ──
export type SkyMode = "day" | "dawn" | "dusk" | "night" | "rain";
export const SKY_MODES: readonly SkyMode[] = ["day", "dawn", "dusk", "night", "rain"];
/** SVG 5겹(하늘 · 먼 산 · 도시 · 강 · 둔치 길) 색. sky = 위·가운데·아래, 나머지는 겹마다 [앞, 뒤]. ink = 그 위 글자색. */
export type SkyPalette = { sky: [string, string, string]; far: string; city: [string, string]; river: [string, string]; lawn: [string, string]; path: string; tree: [string, string]; ink: string };
export const SKY_WINDOW: Record<SkyMode, { label: string; time: ArtTime; palette: SkyPalette }> = {
  day: { label: "낮", time: "day", palette: { sky: ["#7cc4f0", "#cfe9fa", "#fff1e2"], far: "#a9c4de", city: ["#c6d6e6", "#aebfd3"], river: ["#9ed2f2", "#d9effb"], lawn: ["#bfe3b4", "#9fd392"], path: "#ffe9dc", tree: ["#6fbf7c", "#4fa565"], ink: "#1d3047" } },
  dawn: { label: "새벽", time: "sunset", palette: { sky: ["#f7a488", "#ffd2b8", "#fff0e0"], far: "#d9a9a6", city: ["#e3b9ae", "#cf9f97"], river: ["#f9c7ad", "#ffe7d8"], lawn: ["#d8d6a6", "#c2c48c"], path: "#fff0e4", tree: ["#9bb878", "#7fa062"], ink: "#1d3047" } },
  dusk: { label: "노을", time: "sunset", palette: { sky: ["#5d5596", "#f08a6a", "#fbd0a8"], far: "#7d6a9c", city: ["#6a5f93", "#54497a"], river: ["#f2a183", "#f9d3b6"], lawn: ["#8fae8a", "#73966f"], path: "#f8dccb", tree: ["#5f8f68", "#487a54"], ink: "#fff" } },
  night: { label: "밤", time: "night", palette: { sky: ["#0c1730", "#1c2b4d", "#32456f"], far: "#1b2945", city: ["#22314f", "#18243c"], river: ["#22365c", "#31487a"], lawn: ["#1f3a3a", "#183030"], path: "#3a4a68", tree: ["#1d3b36", "#16302c"], ink: "#fff" } },
  rain: { label: "비", time: "day", palette: { sky: ["#7d8ca3", "#aab6c6", "#d5dce5"], far: "#8d9bb0", city: ["#9aa7b9", "#8492a6"], river: ["#93a6bd", "#c3cfdc"], lawn: ["#a4bfa6", "#8cab8f"], path: "#dfe4ea", tree: ["#6d9a78", "#598465"], ink: "#1d3047" } },
};

/** 때 + 그 시각 날씨 → 그림 한 장. 새벽은 노을 그림을 같이 쓴다(새벽 그림 없음). 비 때는 눈이 아니면 비 그림, 해가 없으면 밤 비. */
export function skyArtFor(mode: SkyMode, weather: ArtWeather, light = true): SkyArt {
  if (mode === "rain") return { weather: weather === "snow" ? "snow" : "rain", time: light ? "day" : "night" };
  return { weather, time: SKY_WINDOW[mode].time };
}

const base = (art: SkyArt, orient: ArtOrient) => `/sky/${orient}/sky-${art.weather}-${art.time}`;
export const skyArtSrc = (art: SkyArt, orient: ArtOrient, width: number) => `${base(art, orient)}-${width}.webp`;

/**
 * 첫 화면에 실리는 그림은 이 한 장뿐: <picture> 하나에 세로(폰) · 가로 source 두 줄, 브라우저가 폭에 맞는 파일 하나만 받는다.
 * 다른 때 · 날씨 그림은 미리 받지 않는다(하늘 띠는 SVG 한 장).
 */
export function skyPicture(art: SkyArt) {
  const set = (orient: ArtOrient) => SKY_ART_WIDTHS[orient].map((width) => `${skyArtSrc(art, orient, width)} ${width}w`).join(", ");
  return {
    sources: [
      { media: "(orientation: portrait)", type: "image/webp", srcSet: set("tall") },
      { media: "(orientation: landscape)", type: "image/webp", srcSet: set("wide") },
    ],
    src: skyArtSrc(art, "wide", SKY_ART_WIDTHS.wide[0]),
    sizes: "100vw",
  };
}

// ── 하루 하늘 띠(SVG 한 장): 0~24시 하늘 색 · 시간마다 그릴 날씨 표시 ──
/** 하루 하늘 색 [시각, 색] — 시안 skyband 값. 해 뜨고 지는 시각은 화면 쪽이 그 동네 값으로 옮긴다. */
export const DAY_STRIP_STOPS: readonly (readonly [number, string])[] = [
  [0, "#0f1a33"], [5.2, "#24345a"], [6.6, "#e9967f"], [7.6, "#ffd9bf"], [9, "#bfe2f8"], [12.5, "#8fcdf3"],
  [15.5, "#bfe2f8"], [16.8, "#ffc9a3"], [17.6, "#ef8a69"], [18.6, "#3a3f73"], [20, "#18274a"], [24, "#0f1a33"],
];
/** 그림 날씨 → 띠 위 표시. cloud = 구름 색(없으면 안 그림), fall = 떨어지는 것(비 줄 · 눈 점), haze = 안개 띠 불투명도. 비 오는 시간 아래 파란 줄은 lib/score isRainy 기준. */
export type StripMark = { cloud: string | null; fall: "rain" | "snow" | null; haze: number };
export const STRIP_MARKS: Record<ArtWeather, StripMark> = {
  clear: { cloud: null, fall: null, haze: 0 },
  cloud: { cloud: "#ffffff", fall: null, haze: 0 },
  overcast: { cloud: "#c3ccd9", fall: null, haze: 0 },
  rain: { cloud: "#93a2bb", fall: "rain", haze: 0 },
  snow: { cloud: "#c3ccd9", fall: "snow", haze: 0 },
  fog: { cloud: null, fall: null, haze: 0.5 },
};
export const STRIP_RAIN_LINE = "#cfe0f7";
export const stripMark = (hour: Parameters<typeof artWeather>[0]) => STRIP_MARKS[artWeather(hour)];
