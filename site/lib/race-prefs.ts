"use client";
// 대회 접수 알림(미리 보기, 3개까지)과 "내 대회"를 이 브라우저에 기억한다(localStorage). 저장이 막혀 있으면 이번 화면에서만 기억한다.
// 진짜 알림은 새 로봄 앱에서 온다. 웹은 고른 것을 기억해 두는 일만 한다.
// 아직 아무것도 고른 적 없는 손님(미리 보기)은 예시 러너 피리의 내 대회·알림 2개(data/preview-runner)로 시작한다 — 오늘·대회·설정이 같은 값.
// 로그인한 회원에게는 피리 값을 쓰지 않는다.
import { useSyncExternalStore } from "react";
import { previewRunner } from "@/data/preview-runner";
import { useSession } from "@/lib/auth/session";

const ALERTS_KEY = "robom:race-alerts:v1";
const MINE_KEY = "robom:my-race:v1";
const EVENT = "robom:race-prefs";
const memory = new Map<string, string>();

/** 고른 적이 없으면 null(빈 문자열 "" 은 "다 지움"). */
function read(key: string): string | null {
  try { return window.localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try { window.localStorage.setItem(key, value); } catch { /* 저장이 막혀 있으면 이번 화면에서만 */ }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

const useKey = (key: string) => useSyncExternalStore(subscribe, () => read(key), () => null);

/** 미리 보기 손님인지(로그인 안 함 · 로그인 준비 전 빌드). */
function usePreviewGuest() {
  const status = useSession().status;
  return status === "signed-out" || status === "unconfigured";
}

const PREVIEW_ALERTS: string[] = [...previewRunner.raceAlerts];
const NONE: string[] = [];

/** 알림을 켠 대회 id 목록(켠 차례대로). 고른 적 없는 손님은 피리의 알림 2개. */
export function useRaceAlerts(): string[] {
  const raw = useKey(ALERTS_KEY);
  const guest = usePreviewGuest();
  if (raw === null) return guest ? PREVIEW_ALERTS : NONE;
  return raw ? raw.split(",").filter(Boolean) : NONE;
}

export function setRaceAlerts(ids: string[]) {
  write(ALERTS_KEY, ids.join(","));
}

/** 내 대회 id. 없으면 "". 고른 적 없는 손님은 피리의 내 대회(안중근 하프). */
export function useMyRace(): string {
  const raw = useKey(MINE_KEY);
  const guest = usePreviewGuest();
  if (raw === null) return guest ? previewRunner.myRace.raceId : "";
  return raw;
}

export function setMyRace(id: string) {
  write(MINE_KEY, id);
}

const MINE_DISTANCE_KEY = "robom:my-race-distance:v1";

/** 내 대회에서 고른 종목(예: "하프"). 그 대회가 내 대회가 아니면 null. 고른 적 없는 손님은 피리의 종목(안중근 하프). */
export function useMyRaceDistance(raceId: string): string | null {
  const mine = useMyRace();
  const raw = useKey(MINE_DISTANCE_KEY);
  const guest = usePreviewGuest();
  if (mine !== raceId) return null;
  if (raw) { const [id, label] = raw.split("|"); if (id === raceId && label) return label; }
  return guest && raceId === previewRunner.myRace.raceId ? previewRunner.myRace.distance : null;
}

export function setMyRaceDistance(raceId: string, label: string) {
  write(MINE_DISTANCE_KEY, `${raceId}|${label}`);
}
