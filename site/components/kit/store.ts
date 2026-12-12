"use client";
// 자리 · 도구 기억(§64-1 · 64-8): 이 브라우저 안 한 칸(robom:strength:setup:v1)에만. 손님 기본 = 서서만 · 맨몸.
// 칩 = 오늘만 · [계속 이렇게] = 기본 · 같은 쪽 3일 = 기본(되돌리기) — 규칙은 lib/kit setup.ts 그대로.
// 주소 · 서버 요청에는 넣지 않아요. 저장이 막힌 브라우저는 이번 화면 안에서만 기억해요.
import { useMemo, useSyncExternalStore } from "react";
import { chooseToday, isTodayOnly, keepToday, readSetup, setDefault, setupFor, toggleToday, undoPromote, type KitSetup, type KitPick, type KitRecent, type KitSetupState, type ToggleResult } from "@/lib/kit";
import { todayInKorea } from "@/lib/dates";
import { KIT_EVENT } from "@/lib/blocks/kit-store";
import { KIT_SETUP_KEY } from "./model";
import { STRENGTH_RECENT_KEY, parseRecent, pruneStrength, recentFor, rememberStrength } from "./recent";

const RECENT_EVENT = "robom:strength-recent";

/** 따라 하기 화면(lib/blocks/kit-store)과 같은 알림 — 거기서 칩을 바꿔도 탭이 따라와요. */
const EVENT = KIT_EVENT;
let memory: string | null = null;

function readRaw(): string {
  if (memory !== null) return memory;
  try { return window.localStorage.getItem(KIT_SETUP_KEY) ?? ""; } catch { return ""; }
}

export function parseKitSetup(raw: string): KitSetupState {
  if (!raw) return readSetup(null);
  try { return readSetup(JSON.parse(raw)); } catch { return readSetup(null); }
}

function write(state: KitSetupState) {
  const raw = JSON.stringify(state);
  try { window.localStorage.setItem(KIT_SETUP_KEY, raw); memory = null; } catch { memory = raw; }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

const noSubscribe = () => () => {};
/** 오늘(한국 날짜). 서버에서 굽는 동안은 null — 날짜로 씨앗을 쓰는 목록은 브라우저에서만 그려요(굽는 날 ≠ 보는 날). */
export const useKitToday = () => useSyncExternalStore(noSubscribe, todayInKorea, () => null);

export type KitSetupView = { state: KitSetupState; setup: KitSetup; today: boolean };

export function useKitSetup(date: string | null): KitSetupView {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => {
    const state = parseKitSetup(raw);
    const day = date ?? "";
    return { state, setup: setupFor(state, day), today: date ? isTodayOnly(state, date) : false };
  }, [raw, date]);
}

const current = () => parseKitSetup(readRaw());

/** 칩 한 번 = 그 줄 반대쪽(오늘만). 3일 이어지면 기본이 바뀌고 바뀌기 전 기본을 돌려줘요([되돌리기]). */
export function toggleKit(which: "floor" | "band", date: string): ToggleResult {
  const result = toggleToday(current(), which, date);
  write(result.state);
  return result;
}
export function chooseKitToday(setup: KitSetup, date: string): ToggleResult {
  const result = chooseToday(current(), setup, date);
  write(result.state);
  return result;
}
/** [계속 이렇게] */
export const keepKit = (date: string) => write(keepToday(current(), date));
/** [되돌리기] */
export const undoKit = (previous: KitSetup, date: string) => write(undoPromote(current(), previous, date));
/** 설정 › 근력: 기본값 */
export const setKitDefault = (setup: KitSetup) => write(setDefault(current(), setup));

// ── 최근 3일(robom:strength:recent:v1 · components/kit/recent.ts) ──

function readRecentRaw(): string {
  try { return window.localStorage.getItem(STRENGTH_RECENT_KEY) ?? ""; } catch { return ""; }
}
function subscribeRecent(onChange: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === STRENGTH_RECENT_KEY) onChange(); };
  window.addEventListener(RECENT_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(RECENT_EVENT, onChange); window.removeEventListener("storage", onStorage); };
}

/** lib/kit 에 넘길 최근 목록(오늘 것 · 3일 넘은 것 빼고). */
export function useStrengthRecent(date: string | null): KitRecent {
  const raw = useSyncExternalStore(subscribeRecent, readRecentRaw, () => "");
  return useMemo(() => (date ? recentFor(parseRecent(raw, date), date) : []), [raw, date]);
}

const storage = () => { try { return window.localStorage; } catch { return null; } };
/** [따라 하기]: 고른 틀 id · 동작 id 를 남기고 3일 넘은 것은 지워요. */
export function rememberKitStrength(date: string, template: string | null, picks: readonly KitPick[]) {
  if (!template) return;
  if (rememberStrength(date, template, picks, storage())) window.dispatchEvent(new Event(RECENT_EVENT));
}
/** 탭을 열 때 3일 넘은 것 지우기. */
export const pruneKitStrength = (date: string) => pruneStrength(date, storage());
