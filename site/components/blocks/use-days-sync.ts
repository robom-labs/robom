"use client";
// 블록 줄 계정 맞추기 훅(⑱-4): 로그인했을 때 · 화면이 다시 보일 때 · 기기 줄이 바뀐 뒤 잠깐 있다가 한 번씩 syncDays.
// 저장은 저절로(전송 단추 없음). 상태는 이 파일의 작은 가게에 두고 useSyncExternalStore 로 읽어요(효과 안에서 setState 안 함).
// "폰과 맞춰짐 ✓"는 lib/blocks/sync 의 daysSyncText(status) 가 synced(pushDays ok · 못 보낸 것 0)일 때만 줘요.
import { useEffect, useSyncExternalStore } from "react";
import { useServerSave } from "@/components/account/use-server-save";
import { useSession } from "@/lib/auth/session";
import { getLiveDb } from "@/lib/live";
import { serverSaveOn } from "@/lib/live/server-save";
import { mergeDays, readDays, subscribeDays, writeDays } from "@/lib/blocks/store";
import { clockOff, daysSyncText, readSyncMeta, syncDays, writeSyncMeta, type DaysSyncStatus } from "@/lib/blocks/sync";

export type DaysSyncView = { status: DaysSyncStatus; text: string; busy: boolean; skipped: number };

const IDLE: DaysSyncView = { status: "local", text: daysSyncText("local"), busy: false, skipped: 0 };
let view: DaysSyncView = IDLE;
let running: Promise<DaysSyncStatus> | null = null;
let again = false;
let writing = false;
const listeners = new Set<() => void>();
const setView = (next: DaysSyncView) => {
  view = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** 지금 이 파일이 받은 것을 적는 중인가(내가 고친 것이 아님). */
export const daysSyncWriting = () => writing;

/** 한 번 맞추기(겹치면 끝난 뒤 한 번 더). 기다리는 동안 기기 줄이 바뀌었으면 그 위에 합쳐요(나중 updatedAt 이 남음). */
export function runDaysSync(): Promise<DaysSyncStatus> {
  // 새 서버 저장 스위치가 꺼져 있으면(방침 30일 알림 전) 서버를 안 불러요 — 블록 줄은 기기에만.
  if (!serverSaveOn()) return Promise.resolve("local");
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      setView({ ...view, busy: true });
      const before = readDays();
      const beforeText = JSON.stringify(before);
      const base = readSyncMeta();
      const sinceBefore = base.since;
      const result = await syncDays(await getLiveDb(), before, base, Date.now());
      if (result.status !== "local" && result.status !== "guest" && result.status !== "error") {
        const now = readDays();
        const days = JSON.stringify(now) === beforeText ? result.days : mergeDays(now, result.days, Date.now()).days;
        // 바뀐 것이 있을 때만 적어요(적으면 알림이 가서 또 맞추게 되니까).
        if (JSON.stringify(days) !== JSON.stringify(now)) {
          writing = true;
          writeDays(days);
          writing = false;
        }
        const off = result.meta.since === sinceBefore ? null : clockOff(result.meta.since, Date.now());
        writeSyncMeta(off === null ? result.meta : { ...result.meta, off: off || undefined });
      }
      setView({ status: result.status, text: daysSyncText(result.status), busy: false, skipped: result.skipped.length });
    } while (again);
    return view.status;
  })().finally(() => {
    running = null;
  });
  return running;
}

/** 블록 줄 맞추기를 켜고 지금 상태를 돌려줘요. 플랜 판처럼 robom:days:v1 을 쓰는 화면에서 한 번 부르면 돼요. */
export function useDaysSync(): DaysSyncView {
  const session = useSession();
  // 스위치가 꺼져 있으면 손님처럼(기기에만 · "이 기기에 저장됨") — "폰과 맞춰짐"은 안 나와요.
  const saving = useServerSave();
  const signedIn = session.status === "signed-in" && saving;
  useEffect(() => {
    if (!signedIn) return;
    void runDaysSync();
    let timer: number | undefined;
    const onVisible = () => {
      if (document.visibilityState === "visible") void runDaysSync();
    };
    const offDays = subscribeDays(() => {
      if (writing) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void runDaysSync(), 3000);
    });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      offDays();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [signedIn]);
  const current = useSyncExternalStore(subscribe, () => view, () => IDLE);
  return signedIn ? current : IDLE;
}
