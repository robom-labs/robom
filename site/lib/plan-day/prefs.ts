// 내 플랜 판 기기 값: 저절로 넣어 주기(늘 넣기 · 묻기 · 안 넣기) · 플랜 세션을 넣은 주. 몸 자료는 없어요.
import type { FitLevel } from "../blocks/types";
import { autoInsertDefault } from "../fit/line";
import type { Seeded } from "./adapter";
import { AUTO_MODES, type AutoMode } from "./edit";

export const DAY_PREFS_KEY = "robom:plan-day:v1";
export const DAY_PREFS_EVENT = "robom:plan-day";

export type DayPrefs = { auto?: AutoMode; seeded?: Seeded };

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function parsePrefs(raw: string | null): DayPrefs {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") return {};
    const out: DayPrefs = {};
    if (AUTO_MODES.some((mode) => mode.id === data.auto)) out.auto = data.auto as AutoMode;
    const seeded = data.seeded as Partial<Seeded> | undefined;
    if (seeded && typeof seeded.plan === "string" && Array.isArray(seeded.weeks)) out.seeded = { plan: seeded.plan, weeks: seeded.weeks.filter((week): week is string => typeof week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(week)) };
    return out;
  } catch {
    return {};
  }
}

export const readPrefsRaw = (store: Store | null = browserStore()) => store?.getItem(DAY_PREFS_KEY) ?? null;

export function writePrefs(prefs: DayPrefs, store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.setItem(DAY_PREFS_KEY, JSON.stringify(prefs));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(DAY_PREFS_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function subscribePrefs(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === DAY_PREFS_KEY) callback(); };
  window.addEventListener(DAY_PREFS_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(DAY_PREFS_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** 고른 값이 없으면: 입문 · 초급(과 첫걸음)은 늘 넣기, 그 밖엔 묻기(⑱-16). */
export const autoOf = (prefs: DayPrefs, level: FitLevel | null) => prefs.auto ?? (level != null && autoInsertDefault(level) ? "always" : "ask");
