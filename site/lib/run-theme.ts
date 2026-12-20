"use client";
// 휴대폰 타이머 테마 5가지(⑳-2 판 Theme). 색 값은 시안의 .rt-<id> 그대로 — 여기 한 곳에만 두고, 화면은 var(--rt-*) 로만 읽어요.
// 고른 테마는 이 기기에만 저장(robom:run-theme). 저장이 막힌 브라우저는 이번 화면에서만 기억해요.
import { useMemo, useSyncExternalStore, type CSSProperties } from "react";

export const RUN_THEME_KEY = "robom:run-theme";
const EVENT = "robom:run-theme";

export type RunThemeId = "robom" | "midnight" | "neon" | "peach" | "dawn";
export type RunTheme = { id: RunThemeId; name: string; word: string; light: boolean; top: string; base: string; confetti: readonly string[]; vars: Readonly<Record<string, string>> };
/** 구간 색 이름(구간 색은 위쪽 빛 · 트랙 · 칩 세 곳에만 써요). */
export type Zone = "green" | "blue" | "orange" | "red" | "teal" | "gold" | "gray";

export const RUN_THEMES: readonly RunTheme[] = [
  {
    id: "robom", name: "로봄", word: "기본", light: false, top: "#0F1A2B", base: "#13243A", confetti: ["#F35F46", "#FFB21A", "#20B7A6", "#FFFFFF"],
    vars: {
      "bg": "linear-gradient(180deg,#0F1A2B 0%,#13243A 100%)", "ink": "#FFFFFF", "inkSub": "#B8C4D6", "hero": "#FFFFFF", "accent": "#F35F46", "accent2": "#FFB21A",
      "count3": "linear-gradient(180deg,#0F1A2B 0%,#13243A 100%)", "count2": "linear-gradient(180deg,#152847 0%,#1C3560 100%)", "count1": "linear-gradient(180deg,#1C3864 0%,#27508A 100%)", "ring": "#FFB21A", "start": "#FF8F72", "startInk": "#0F1A2B",
      "km": "#FF8F72", "kmInk": "#0F1A2B", "dark": "#000000", "darkInk": "#A9B4C4", "paused": "linear-gradient(180deg,#2A2F37 0%,#1C2027 100%)", "pausedInk": "#E8EBEF",
      "pausedSub": "#AEB4BD", "pausedTrack": "#8E96A3", "zone-green": "#3DD68C", "zone-blue": "#5B9BFF", "zone-orange": "#FF9F43", "zone-red": "#FF5D52",
      "zone-teal": "#2FD9C9", "zone-gold": "#FFC83D", "zone-gray": "#9AA5B5", "track-lane": "#1F2F4C", "track-now": "#FFFFFF", "track-nowRing": "#F35F46",
      "btn-main": "#FFFFFF", "btn-mainInk": "#0F1A2B", "btn-side": "rgba(255,255,255,.10)", "btn-sideInk": "#FFFFFF", "chip": "rgba(255,255,255,.10)", "surface": "rgba(255,255,255,.08)",
      "glow": "0.42",
    },
  },
  {
    id: "midnight", name: "미드나잇", word: "깔끔", light: false, top: "#000000", base: "#000000", confetti: ["#FFFFFF", "#BDBDBD", "#7A7A7A", "#FFFFFF"],
    vars: {
      "bg": "linear-gradient(180deg,#000000 0%,#000000 100%)", "ink": "#FFFFFF", "inkSub": "#ABABAB", "hero": "#FFFFFF", "accent": "#FFFFFF", "accent2": "#D6D6D6",
      "count3": "linear-gradient(180deg,#000000 0%,#000000 100%)", "count2": "linear-gradient(180deg,#0A0A0A 0%,#0F0F0F 100%)", "count1": "linear-gradient(180deg,#141414 0%,#1C1C1C 100%)", "ring": "#D6D6D6", "start": "#FFFFFF", "startInk": "#000000",
      "km": "#FFFFFF", "kmInk": "#000000", "dark": "#000000", "darkInk": "#9A9A9A", "paused": "linear-gradient(180deg,#121212 0%,#121212 100%)", "pausedInk": "#E0E0E0",
      "pausedSub": "#A0A0A0", "pausedTrack": "#808080", "zone-green": "#3DD68C", "zone-blue": "#5B9BFF", "zone-orange": "#FF9F43", "zone-red": "#FF5D52",
      "zone-teal": "#2FD9C9", "zone-gold": "#FFC83D", "zone-gray": "#9A9A9A", "track-lane": "#1A1A1A", "track-now": "#FFFFFF", "track-nowRing": "#000000",
      "btn-main": "#FFFFFF", "btn-mainInk": "#000000", "btn-side": "rgba(255,255,255,.12)", "btn-sideInk": "#FFFFFF", "chip": "rgba(255,255,255,.12)", "surface": "rgba(255,255,255,.09)",
      "glow": "0.3",
    },
  },
  {
    id: "neon", name: "네온", word: "스포티", light: false, top: "#0B120B", base: "#070A07", confetti: ["#C8FF2E", "#29E0FF", "#FFC23D", "#FFFFFF"],
    vars: {
      "bg": "linear-gradient(180deg,#0B120B 0%,#070A07 100%)", "ink": "#F2FFE0", "inkSub": "#A9B8A4", "hero": "#C8FF2E", "accent": "#29E0FF", "accent2": "#C8FF2E",
      "count3": "linear-gradient(180deg,#070A07 0%,#0A0F0A 100%)", "count2": "linear-gradient(180deg,#0C160C 0%,#112011 100%)", "count1": "linear-gradient(180deg,#122412 0%,#183418 100%)", "ring": "#29E0FF", "start": "#C8FF2E", "startInk": "#0B120B",
      "km": "#C8FF2E", "kmInk": "#0B120B", "dark": "#000000", "darkInk": "#86AB22", "paused": "linear-gradient(180deg,#161916 0%,#0E100E 100%)", "pausedInk": "#E4E8E2",
      "pausedSub": "#A3AAA0", "pausedTrack": "#828A80", "zone-green": "#3DDC84", "zone-blue": "#4FA3FF", "zone-orange": "#FF9F43", "zone-red": "#FF5D52",
      "zone-teal": "#2FE0CF", "zone-gold": "#FFD23D", "zone-gray": "#98A396", "track-lane": "#172417", "track-now": "#C8FF2E", "track-nowRing": "#0A0F0A",
      "btn-main": "#C8FF2E", "btn-mainInk": "#0A0F0A", "btn-side": "rgba(255,255,255,.10)", "btn-sideInk": "#F2FFE0", "chip": "rgba(255,255,255,.10)", "surface": "rgba(255,255,255,.07)",
      "glow": "0.4",
    },
  },
  {
    id: "peach", name: "피치", word: "포근", light: true, top: "#FFF4EA", base: "#FFD9C7", confetti: ["#E8452C", "#FFB21A", "#20B7A6", "#1D3047"],
    vars: {
      "bg": "linear-gradient(180deg,#FFF4EA 0%,#FFD9C7 100%)", "ink": "#1D3047", "inkSub": "#5B4650", "hero": "#1D3047", "accent": "#E8452C", "accent2": "#1D3047",
      "count3": "linear-gradient(180deg,#FFD3BE 0%,#FFBFA6 100%)", "count2": "linear-gradient(180deg,#FFE2D2 0%,#FFCFBA 100%)", "count1": "linear-gradient(180deg,#FFF4EA 0%,#FFE3D4 100%)", "ring": "#C2321A", "start": "#A82314", "startInk": "#FFFFFF",
      "km": "#A82314", "kmInk": "#FFFFFF", "dark": "#000000", "darkInk": "#D9B3A0", "paused": "linear-gradient(180deg,#F1ECE8 0%,#DDD6D1 100%)", "pausedInk": "#2B3340",
      "pausedSub": "#4F545C", "pausedTrack": "#6F747C", "zone-green": "#1F8A4F", "zone-blue": "#2C62C9", "zone-orange": "#C25700", "zone-red": "#C93421",
      "zone-teal": "#0F7D74", "zone-gold": "#8C6800", "zone-gray": "#6C7480", "track-lane": "#FBE6DA", "track-now": "#1D3047", "track-nowRing": "#FFFFFF",
      "btn-main": "#1D3047", "btn-mainInk": "#FFFFFF", "btn-side": "rgba(29,48,71,.08)", "btn-sideInk": "#1D3047", "chip": "rgba(29,48,71,.07)", "surface": "rgba(255,255,255,.55)",
      "glow": "0.3",
    },
  },
  {
    id: "dawn", name: "새벽", word: "차분", light: false, top: "#1B1640", base: "#9A4275", confetti: ["#FF8FB1", "#FFE08A", "#20B7A6", "#FFFFFF"],
    vars: {
      "bg": "linear-gradient(180deg,#1B1640 0%,#4A2C7A 55%,#9A4275 100%)", "ink": "#FFFFFF", "inkSub": "#DED5EE", "hero": "#FFFFFF", "accent": "#FF8FB1", "accent2": "#FFE08A",
      "count3": "linear-gradient(180deg,#120E2E 0%,#2A1D55 100%)", "count2": "linear-gradient(180deg,#1E1748 0%,#55307F 100%)", "count1": "linear-gradient(180deg,#2C1F5E 0%,#5E3489 60%,#9A4389 100%)", "ring": "#FF8FB1", "start": "#FF8FB1", "startInk": "#1B1640",
      "km": "#FF8FB1", "kmInk": "#1B1640", "dark": "#000000", "darkInk": "#C4B5E0", "paused": "linear-gradient(180deg,#26232F 0%,#3A3546 100%)", "pausedInk": "#ECEAF0",
      "pausedSub": "#B9B4C4", "pausedTrack": "#9C95AB", "zone-green": "#45E09A", "zone-blue": "#7FB2FF", "zone-orange": "#FFAA55", "zone-red": "#FF6B6B",
      "zone-teal": "#3FE3D3", "zone-gold": "#FFE08A", "zone-gray": "#B2ABC2", "track-lane": "#2E2358", "track-now": "#FFFFFF", "track-nowRing": "#FF8FB1",
      "btn-main": "#FFFFFF", "btn-mainInk": "#1B1640", "btn-side": "rgba(255,255,255,.12)", "btn-sideInk": "#FFFFFF", "chip": "rgba(255,255,255,.12)", "surface": "rgba(255,255,255,.09)",
      "glow": "0.4",
    },
  },
];

export const themeOf = (id: string | null | undefined): RunTheme => RUN_THEMES.find((theme) => theme.id === id) ?? RUN_THEMES[0];

/** 테마 → 겹침 화면 · 작은 미리보기에 다는 CSS 변수. */
export function themeVars(theme: RunTheme): CSSProperties {
  const out: Record<string, string> = { "--rt-base": theme.base };
  for (const [key, value] of Object.entries(theme.vars)) out[`--rt-${key}`] = value;
  return out as CSSProperties;
}

/** 고른 것: 테마 · 10초 뒤 숫자만 남기기(어두운 모드). 저장 글은 "neon" 또는 "neon dim". */
export type RunLook = { theme: RunTheme; dim: boolean };
export function parseRunLook(raw: string): RunLook {
  const [id, dim] = raw.split(" ");
  return { theme: themeOf(id), dim: dim === "dim" };
}

let memory: string | null = null;
const readRaw = () => {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(RUN_THEME_KEY) ?? "";
  } catch {
    return "";
  }
};

/** 바꾼 것만 저장해요. 저장이 막히면 false(이번 화면에서는 바뀐 것을 써요). */
export function saveRunLook(change: { id?: RunThemeId; dim?: boolean }): boolean {
  const now = parseRunLook(readRaw());
  const raw = `${change.id ?? now.theme.id}${change.dim ?? now.dim ? " dim" : ""}`;
  let ok = true;
  try {
    window.localStorage.setItem(RUN_THEME_KEY, raw);
    memory = null;
  } catch {
    ok = false;
    memory = raw;
  }
  window.dispatchEvent(new Event(EVENT));
  return ok;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useRunLook(): RunLook {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => parseRunLook(raw), [raw]);
}
