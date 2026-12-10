"use client";
// 표시 설정 한 창구(대개편 0-B · 12/9 급한 것 5). 설정 › 표시에서 고른 거리 단위·페이스·주 시작·시간 표시를 모든 화면이 여기서 읽는다.
// 이 브라우저(localStorage)에 둔다. 저장이 막힌 브라우저(사생활 보호 창 등)에서는 이번 화면 안에서만 기억한다.
// 화면은 숫자를 직접 "km" 로 붙이지 말고 useUnits() 의 km()·pace()·weekdays 를 쓴다(손님·회원 같음, 서버 렌더는 기본값 km·월요일).
import { useMemo, useSyncExternalStore } from "react";
import { formatClock, paceParts, weekDays } from "@/lib/format";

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

const MILE_KM = 1.609344;
const WEEK_MON = ["월", "화", "수", "목", "금", "토", "일"] as const;
const WEEK_SUN = ["일", "월", "화", "수", "목", "금", "토"] as const;
export type Parts = { value: string; unit: string };

/** km 숫자 → 화면 글(10 아래는 소수 한 자리). 마일 설정이면 mi. */
export function kmParts(km: number, prefs: Pick<DisplayPrefs, "unit"> = DEFAULT_DISPLAY): Parts {
  const raw = Number.isFinite(km) && km > 0 ? km : 0;
  const v = prefs.unit === "mile" ? raw / MILE_KM : raw;
  return { value: v < 10 ? v.toFixed(1) : String(Math.round(v)), unit: prefs.unit === "mile" ? "mi" : "km" };
}

const toSec = (text: string) => { const m = /^(\d+):(\d{2})$/.exec(text.trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** "6:20~6:50"·"4:45"(1km당) → 설정대로("10:12~11:00" /mi, "8.9~9.5" km/h). 읽을 수 없는 글은 그대로 /km. */
export function paceTextParts(text: string, prefs: Pick<DisplayPrefs, "unit" | "pace"> = DEFAULT_DISPLAY): Parts {
  const pieces = text.split("~").map(toSec);
  if (pieces.some((sec) => sec === null)) return { value: text, unit: "/km" };
  const parts = (pieces as number[]).map((sec) => paceParts(sec, prefs));
  // 시속은 느린 페이스가 작은 숫자라, 작은 값부터 다시 줄 세운다.
  const values = prefs.pace === "speed" ? parts.map((p) => p.value).sort((x, y) => Number(x) - Number(y)) : parts.map((p) => p.value);
  return { value: values.join("~"), unit: parts[0].unit };
}

/** 화면에서 쓰는 묶음: const u = useUnits(); u.km(4.2).value + u.km(4.2).unit */
export function useUnits() {
  const prefs = useDisplayPrefs();
  return useMemo(() => ({
    prefs,
    km: (km: number) => kmParts(km, prefs),
    kmText: (km: number) => { const p = kmParts(km, prefs); return `${p.value}${p.unit}`; },
    pace: (text: string) => paceTextParts(text, prefs),
    clock: (date: Date) => formatClock(date, prefs),
    week: (anchor: Date) => weekDays(anchor, prefs),
    /** 주 시작 요일부터 7글자 */
    weekdays: prefs.weekStart === "sun" ? WEEK_SUN : WEEK_MON,
  }), [prefs]);
}
