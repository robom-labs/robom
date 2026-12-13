// [오늘은 쉬기](⑱-2 · ⑱-7): 쉬는 날도 이어 가기에 한 것으로 쳐요. 못 한 날 빨간 표시 · "실패" 글은 없어요.
// 손님(또는 서버에 못 보낸 때)은 이 기기 robom:rest:v1 에 날짜만 둬요. 로그인하면 아직 안 보낸 날을 한 번 서버(setRestDay)로 보내요.
// 회원의 쉬는 날 = 서버 pullSync().restDays → restDates() + 이 기기에서 아직 안 보낸 날.
import type { LiveDb } from "../live/db";
import { serverSaveOn } from "../live/server-save";
import { kstToday, setRestDay, type SyncRestDay } from "../live/sync-v2";
import { activeStreak, type ActiveDay, type Streak } from "./streak";

export const REST_STORAGE_KEY = "robom:rest:v1";
export const REST_EVENT = "robom:rest";
/** 이 기기에 기억하는 쉬는 날 수의 위(넘으면 옛 날부터). */
export const REST_KEEP = 400;

/** dates = 이 기기에서 쉬기로 한 날, pushed = 그중 서버에 보낸 날. 날짜('YYYY-MM-DD')만 둬요. */
export type DeviceRest = { v: 1; dates: string[]; pushed: string[] };

export const emptyRest = (): DeviceRest => ({ v: 1, dates: [], pushed: [] });
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const dates = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && DATE.test(item)))].sort().slice(-REST_KEEP) : []);

export function parseRest(raw: string | null): DeviceRest {
  if (!raw) return emptyRest();
  try {
    const data = JSON.parse(raw) as Partial<DeviceRest> | null;
    if (!data || data.v !== 1) return emptyRest();
    const kept = dates(data.dates);
    return { v: 1, dates: kept, pushed: dates(data.pushed).filter((date) => kept.includes(date)) };
  } catch {
    return emptyRest();
  }
}

/** 쉬는 날 더하기(아직 안 보냄). */
export const addRest = (rest: DeviceRest, date: string): DeviceRest =>
  DATE.test(date) ? { v: 1, dates: dates([...rest.dates, date]), pushed: rest.pushed.filter((item) => item !== date) } : rest;
/** 쉬는 날 빼기(되돌리기). */
export const dropRest = (rest: DeviceRest, date: string): DeviceRest => ({ v: 1, dates: rest.dates.filter((item) => item !== date), pushed: rest.pushed.filter((item) => item !== date) });
/** 서버에 아직 안 보낸 날. */
export const unpushedRest = (rest: DeviceRest) => rest.dates.filter((date) => !rest.pushed.includes(date));
/** 서버에 보냈다고 적기. */
export const markRestPushed = (rest: DeviceRest, sent: readonly string[]): DeviceRest => ({ ...rest, pushed: dates([...rest.pushed, ...sent.filter((date) => rest.dates.includes(date))]) });

/** 받은 쉬는 날 줄을 가진 것에 합쳐요(같은 날은 rev 큰 쪽 · 같으면 새로 받은 쪽). */
export function mergeRestDays(had: readonly SyncRestDay[], incoming: readonly SyncRestDay[]): SyncRestDay[] {
  const byDate = new Map<string, SyncRestDay>();
  for (const day of had) byDate.set(day.date, day);
  for (const day of incoming) {
    const old = byDate.get(day.date);
    if (!old || day.rev >= old.rev) byDate.set(day.date, day);
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * 이어 가기에 넣을 쉬는 날. 회원이고 서버 것을 받았으면 서버 쉬는 날(restDates) + 이 기기에서 아직 안 보낸 날,
 * 아니면(손님 · 아직 못 받음) 이 기기 날짜.
 */
export function restDaysFor(device: DeviceRest, server: readonly string[] | null): string[] {
  if (!server) return [...device.dates];
  return [...new Set([...server, ...unpushedRest(device)])].sort();
}

/** 기기 기록 → activeStreak 입력(움직인 기록만 셈 — 0km 라도 시간이 있으면). */
export const activeDays = (runs: readonly { date: string; km: number; sec: number }[]): ActiveDay[] => runs.map((run) => ({ date: run.date, km: run.km, sec: run.sec }));

/** 기록 화면의 이어 간 주: 기록 + 쉬는 날(주 단위, 쉬는 날도 한 것). */
export const logStreak = (runs: readonly { date: string; km: number; sec: number }[], restDays: readonly string[], today: string): Streak => activeStreak(activeDays(runs), restDays, today);

/** 오늘 움직인 기록이 있나. */
export const movedOn = (runs: readonly { date: string; km: number; sec: number }[], date: string) => runs.some((run) => run.date === date && (run.km > 0 || run.sec > 0));

/** [오늘은 쉬기] 자리: button(누를 수 있음) · resting("오늘은 쉬는 날이에요") · hidden(오늘 기록이 있음). */
export type RestCard = "button" | "resting" | "hidden";
export function restCard(runs: readonly { date: string; km: number; sec: number }[], restDays: readonly string[], today: string): RestCard {
  if (movedOn(runs, today)) return "hidden";
  return restDays.includes(today) ? "resting" : "button";
}

/**
 * 로그인한 뒤 이 기기에서 아직 안 보낸 쉬는 날을 한 번 서버로 보내요(날짜 차례로). 받은 줄은 days 로.
 * 날짜가 서버 범위 밖이라 영영 못 보내는 날은 보낸 것으로 쳐서 다시 안 보내요(기기 기록에는 남음).
 * 그 밖의 오류(로그인 풀림 · 연결)는 거기서 멈추고 error 코드를 줘요 — 다음에 다시.
 * 새 서버 저장 스위치가 꺼져 있으면 아무것도 안 보내요(기기 날짜 그대로 · 보낸 표시도 안 함).
 */
export async function pushDeviceRest(db: LiveDb, rest: DeviceRest, today = kstToday(), on: () => boolean = serverSaveOn): Promise<{ rest: DeviceRest; days: SyncRestDay[]; error: string | null }> {
  if (!on()) return { rest, days: [], error: null };
  const sent: string[] = [];
  const days: SyncRestDay[] = [];
  let error: string | null = null;
  for (const date of unpushedRest(rest)) {
    const result = await setRestDay(db, date, true, undefined, today);
    if (result.ok) {
      sent.push(date);
      days.push(result.data.day);
    } else if (result.error.code === "SYNC_DATE_RANGE" || result.error.code === "INVALID_INPUT") sent.push(date);
    else {
      error = result.error.code;
      break;
    }
  }
  return { rest: markRestPushed(rest, sent), days, error };
}

// ── 기기 저장 ──

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
export const readRest = (store: Store | null = browserStore()) => parseRest(store?.getItem(REST_STORAGE_KEY) ?? null);
/** 저장. 안 되면 false(화면은 됐다고 하지 않아요). */
export function writeRest(rest: DeviceRest, store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.setItem(REST_STORAGE_KEY, JSON.stringify(rest));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(REST_EVENT));
    return true;
  } catch {
    return false;
  }
}
export function subscribeRest(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === REST_STORAGE_KEY) callback();
  };
  window.addEventListener(REST_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(REST_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
