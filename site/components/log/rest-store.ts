"use client";
// [오늘은 쉬기] 훅(⑱-2 · ⑱-7): 손님은 이 기기(robom:rest:v1), 회원은 서버(setRestDay · pullSync().restDays).
// 로그인하면 이 기기에서 아직 안 보낸 날을 한 번 보내고, 화면이 다시 보일 때마다 바뀐 쉬는 날만 받아요.
// 서버 쪽 쉬는 날은 이 파일의 작은 가게에 두고 useSyncExternalStore 로 읽어요(효과 안에서 setState 안 함).
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useServerSave } from "@/components/account/use-server-save";
import { useSession } from "@/lib/auth/session";
import { getLiveDb } from "@/lib/live";
import { pullSync, restDates, setRestDay, type SyncRestDay } from "@/lib/live/sync-v2";
import { addRest, dropRest, mergeRestDays, parseRest, pushDeviceRest, readRest, REST_STORAGE_KEY, restDaysFor, subscribeRest, writeRest } from "@/lib/records/rest";

/** 쉬기를 어디에 적었나(되돌리기도 같은 곳에서). */
export type RestWhere = "server" | "device";

/** user = 받은 사람(다른 사람으로 로그인하면 새로 받음) · ready = 서버에서 한 번이라도 받음. */
type ServerRest = { user: string | null; days: SyncRestDay[]; since: string | null; ready: boolean };
let server: ServerRest = { user: null, days: [], since: null, ready: false };
let refreshing: Promise<void> | null = null;
const listeners = new Set<() => void>();
const setServer = (next: ServerRest) => {
  server = next;
  listeners.forEach((listener) => listener());
};
const subscribeServer = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const putDays = (days: readonly SyncRestDay[]) => setServer({ ...server, days: mergeRestDays(server.days, days) });

/** 이 기기의 안 보낸 날 보내기 → 바뀐 쉬는 날 받기. 겹쳐 부르면 하나만. */
function refreshRest(user: string): Promise<void> {
  refreshing ??= (async () => {
    if (server.user !== user) setServer({ user, days: [], since: null, ready: false });
    const db = await getLiveDb();
    if (!db) return;
    const device = readRest();
    if (device.dates.length > device.pushed.length) {
      const pushed = await pushDeviceRest(db, device);
      // 기다리는 동안 이 기기에서 바뀐 것은 지키고, 보낸 날만 적어요.
      const latest = readRest();
      writeRest({ ...latest, pushed: [...new Set([...latest.pushed, ...pushed.rest.pushed.filter((date) => latest.dates.includes(date))])].sort() });
      if (pushed.days.length) putDays(pushed.days);
    }
    const pulled = await pullSync(db, server.since);
    if (pulled.ok && server.user === user) setServer({ user, days: mergeRestDays(server.days, pulled.data.restDays), since: pulled.data.nextSince || server.since, ready: true });
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const rawRest = () => {
  try {
    return window.localStorage.getItem(REST_STORAGE_KEY);
  } catch {
    return null;
  }
};

export type RestDaysView = {
  /** 이어 가기에 넣을 쉬는 날. 아직 모르면 undefined. */
  dates: string[] | undefined;
  /** 쉬기: 회원은 서버에 먼저, 안 되면 이 기기에. 둘 다 안 되면 null(됐다고 하지 않음). */
  rest: (date: string) => Promise<RestWhere | null>;
  /** 되돌리기: 적은 곳에서 풀기. 안 되면 false. */
  unrest: (date: string, where: RestWhere) => Promise<boolean>;
};

export function useRestDays(): RestDaysView {
  const session = useSession();
  // 새 서버 저장 스위치가 꺼져 있으면(방침 30일 알림 전) 회원도 손님처럼 이 기기에만 적어요(서버 받기 · 보내기 0).
  const saving = useServerSave();
  const user = saving && session.status === "signed-in" ? session.user?.id ?? null : null;
  const signedIn = user !== null;
  const text = useSyncExternalStore<string | null | undefined>(subscribeRest, rawRest, () => undefined);
  const snapshot = useSyncExternalStore(subscribeServer, () => server, () => null);
  const mine = snapshot && user && snapshot.user === user ? snapshot : null;
  useEffect(() => {
    if (!user) return;
    void refreshRest(user);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshRest(user);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [user]);

  const dates = useMemo(() => {
    if (text === undefined) return undefined;
    const device = parseRest(text);
    if (!mine) return restDaysFor(device, null);
    // 서버 것을 다 받기 전에는 이 기기 날짜 + 지금까지 받은 날(방금 누른 쉬기 포함).
    const fromServer = restDates(mine.days);
    return mine.ready ? restDaysFor(device, fromServer) : [...new Set([...device.dates, ...fromServer])].sort();
  }, [text, mine]);

  return useMemo<RestDaysView>(() => ({
    dates,
    rest: async (date) => {
      if (signedIn) {
        const db = await getLiveDb();
        const result = db ? await setRestDay(db, date, true, Date.now()) : null;
        if (result?.ok && result.data.day.rest) {
          putDays([result.data.day]);
          return "server";
        }
        if (result?.ok) {
          // 다른 기기에서 더 나중에 쉬기를 풀어 둔 날: 서버 것을 그대로 보여 줘요.
          putDays([result.data.day]);
          return null;
        }
      }
      return writeRest(addRest(readRest(), date)) ? "device" : null;
    },
    unrest: async (date, where) => {
      if (where === "device") return writeRest(dropRest(readRest(), date));
      const db = await getLiveDb();
      // 처음 쉬기로 한 날은 서버에 되돌릴 이전 값이 없어(NOTHING_TO_REVERT) "쉬기 풀기"(rest=false)로 되돌려요.
      const result = db ? await setRestDay(db, date, false, Date.now()) : null;
      if (!result?.ok) return false;
      putDays([result.data.day]);
      return !result.data.day.rest;
    },
  }), [dates, signedIn]);
}
