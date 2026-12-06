"use client";
// 표시 설정(단위·페이스·주 시작 요일·시간·옷차림). 웹에서 진짜로 저장되는 유일한 설정이라 이 브라우저(localStorage)에 둔다.
// 저장이 막힌 브라우저(사생활 보호 창 등)에서는 이번 화면 안에서만 기억한다. 다른 쪽에서도 readDisplayPrefs()/useDisplayPrefs()로 읽을 수 있다.
import { useMemo, useSyncExternalStore } from "react";

export const DISPLAY_STORAGE_KEY = "robom:display:v1";
const EVENT = "robom:display";

export type DisplayPrefs = {
  unit: "km" | "mile";
  pace: "per" | "speed";
  weekStart: "mon" | "sun";
  clock: "ampm" | "24h";
  coach: "bom" | "hangyeol";
  outfit: "light" | "fit" | "warm";
};

export const DEFAULT_DISPLAY: DisplayPrefs = { unit: "km", pace: "per", weekStart: "mon", clock: "ampm", coach: "bom", outfit: "fit" };

export const DISPLAY_OPTIONS: { [K in keyof DisplayPrefs]: { label: string; options: readonly { value: DisplayPrefs[K]; label: string }[] } } = {
  unit: { label: "거리 단위", options: [{ value: "km", label: "km" }, { value: "mile", label: "마일" }] },
  pace: { label: "페이스 표시", options: [{ value: "per", label: "1km당 시간" }, { value: "speed", label: "시속" }] },
  weekStart: { label: "주 시작 요일", options: [{ value: "mon", label: "월요일" }, { value: "sun", label: "일요일" }] },
  clock: { label: "시간 표시", options: [{ value: "ampm", label: "오전·오후" }, { value: "24h", label: "24시간" }] },
  coach: { label: "옷차림 캐릭터", options: [{ value: "bom", label: "봄" }, { value: "hangyeol", label: "한결" }] },
  outfit: { label: "옷차림 고르기", options: [{ value: "light", label: "가볍게" }, { value: "fit", label: "알맞게" }, { value: "warm", label: "따뜻하게" }] },
};

function clean(raw: unknown): DisplayPrefs {
  const out = { ...DEFAULT_DISPLAY };
  if (!raw || typeof raw !== "object") return out;
  for (const key of Object.keys(DEFAULT_DISPLAY) as (keyof DisplayPrefs)[]) {
    const value = (raw as Record<string, unknown>)[key];
    if (DISPLAY_OPTIONS[key].options.some((option) => option.value === value)) (out as Record<string, unknown>)[key] = value;
  }
  return out;
}

let memory: string | null = null;

function readRaw() {
  if (memory !== null) return memory;
  try { return window.localStorage.getItem(DISPLAY_STORAGE_KEY) ?? ""; } catch { return ""; }
}

export function parseDisplay(raw: string): DisplayPrefs {
  if (!raw) return { ...DEFAULT_DISPLAY };
  try { return clean(JSON.parse(raw)); } catch { return { ...DEFAULT_DISPLAY }; }
}

export function readDisplayPrefs(): DisplayPrefs {
  return parseDisplay(readRaw());
}

/** 저장한다. 브라우저 저장에 실패하면 false(이번 화면에서는 바뀐 값을 쓴다). */
export function saveDisplayPrefs(prefs: DisplayPrefs): boolean {
  const raw = JSON.stringify(clean(prefs));
  let ok = true;
  try { window.localStorage.setItem(DISPLAY_STORAGE_KEY, raw); memory = null; } catch { ok = false; memory = raw; }
  window.dispatchEvent(new Event(EVENT));
  return ok;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export function useDisplayPrefs(): DisplayPrefs {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => parseDisplay(raw), [raw]);
}

export function samePrefs(a: DisplayPrefs, b: DisplayPrefs) {
  return (Object.keys(DEFAULT_DISPLAY) as (keyof DisplayPrefs)[]).every((key) => a[key] === b[key]);
}
