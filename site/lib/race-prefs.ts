"use client";
// 대회 접수 알림(미리 보기 · 숨은 천장은 lib/race-alert-limit)과 "내 대회"를 이 브라우저에 기억한다(localStorage). 저장이 막혀 있으면 이번 화면에서만 기억한다.
// 진짜 알림은 새 로봄 앱에서 온다. 웹은 고른 것을 기억해 두는 일만 한다.
// 아직 아무것도 고른 적 없는 손님(미리 보기)은 예시 러너 피리의 내 대회·알림 2개로 시작한다 — 오늘·대회·설정이 같은 값.
// 예시 러너는 내 자료 한 창구 useRunner()(대개편 0-B)에서만 받는다: 회원·로그인 확인 중에는 피리 값을 쓰지 않는다(12/9 급한 것 4).
// 대회 상세에서 손님이 내 대회의 종목 버튼을 누르면 그 종목이 내 종목(useGuestDistancePick · 같은 저장).
// 화면은 useRacePrefsExample() 로 "지금 보이는 내 대회·알림이 예시인지"를 알고 '예시' 표시를 붙인다(12/9 대회 4번).
import { useMemo, useSyncExternalStore } from "react";
import { exampleOf, useRunner } from "@/lib/runner";
import { useSession } from "@/lib/auth/session";
import { remembersDistancePick } from "@/lib/race-course";
import { renameRaces } from "@/lib/race-moved";

const ALERTS_KEY = "robom:race-alerts:v1";
const MINE_KEY = "robom:my-race:v1";
const EVENT = "robom:race-prefs";
const memory = new Map<string, string>();

/** 고른 적이 없으면 null(빈 문자열 "" 은 "다 지움"). 합쳐져 없어진 대회 id 는 남은 대회 id 로 읽는다. */
function read(key: string): string | null {
  let raw: string | null;
  try { raw = window.localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { raw = memory.get(key) ?? null; }
  return raw && renameRaces(raw);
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

/** 미리 보기 손님의 예시 러너(피리). 회원·확인 중이면 null. 로그인한 사람은 회원 자료를 못 받아도(useRunner 가 손님으로 보더라도) 예시를 쓰지 않는다. */
function usePreviewExample() {
  const example = exampleOf(useRunner());
  const signedIn = useSession().status === "signed-in";
  return signedIn ? null : example;
}

const NONE: string[] = [];

/** 알림을 켠 대회 id 목록(켠 차례대로). 고른 적 없는 손님은 피리의 알림 2개. */
export function useRaceAlerts(): string[] {
  const raw = useKey(ALERTS_KEY);
  const example = usePreviewExample();
  if (raw === null) return example ? (example.raceAlerts as string[]) : NONE;
  return raw ? raw.split(",").filter(Boolean) : NONE;
}

/** 지금 보이는 내 대회·알림이 예시 러너 값인지(손님이 아직 아무것도 고르지 않음). 화면은 이때 '예시' 표시를 붙인다. */
export function useRacePrefsExample(): { mine: boolean; alerts: boolean } {
  const example = usePreviewExample();
  const alerts = useKey(ALERTS_KEY);
  const mine = useKey(MINE_KEY);
  return { mine: Boolean(example) && mine === null, alerts: Boolean(example) && alerts === null };
}

export function setRaceAlerts(ids: string[]) {
  write(ALERTS_KEY, ids.join(","));
}

/** 내 대회 id. 없으면 "". 고른 적 없는 손님은 피리의 내 대회(안중근 하프). */
export function useMyRace(): string {
  const raw = useKey(MINE_KEY);
  const example = usePreviewExample();
  if (raw === null) return example ? example.myRace.raceId : "";
  return raw;
}

export function setMyRace(id: string) {
  write(MINE_KEY, id);
}

const MINE_DISTANCE_KEY = "robom:my-race-distance:v1";

/** 내 대회에서 고른 종목(예: "하프"). 그 대회가 내 대회가 아니면 null.
 *  고른 적 없는 손님에게는 예시 러너(피리)의 종목을 "내 종목"으로 보이지 않는다(v2 5 대회 2차 · /races/ 와 같은 규칙) —
 *  손님이 내 대회(예시 러너의 대회 포함)에서 종목 버튼을 눌러 고르면(useGuestDistancePick) 그때부터 그 종목이 내 종목. */
export function useMyRaceDistance(raceId: string): string | null {
  const mine = useMyRace();
  const raw = useKey(MINE_DISTANCE_KEY);
  if (mine !== raceId || !raw) return null;
  const [id, label] = raw.split("|");
  return id === raceId && label ? label : null;
}

export function setMyRaceDistance(raceId: string, label: string) {
  write(MINE_DISTANCE_KEY, `${raceId}|${label}`);
}

/** 대회 상세 종목 버튼: 손님이 이 대회(내 대회 · 예시 러너의 대회 포함)에서 고른 종목을 내 종목으로 기억하는 함수. 아니면 null(회원은 그대로). */
export function useGuestDistancePick(raceId: string): ((label: string) => void) | null {
  const mine = useMyRace();
  const session = useSession().status;
  if (!remembersDistancePick(session, mine, raceId)) return null;
  return (label: string) => setMyRaceDistance(raceId, label);
}

// 시안 2판 RaceB 알림 판: 대회마다 세 가지(접수 마감 3일 전 · 접수 마감 전날 · 대회 전날). 켠 대회(ALERTS_KEY)는 그대로이고,
// 고른 적이 없으면 셋 다 켬. 값: "대회id|110,대회id|011" — 이 기기에만(로그인 전 찜 · 알림과 같은 자리, PERSON_KEYS "robom:race-alerts:").
const KINDS_KEY = "robom:race-alerts:kinds:v1";
export const RACE_ALERT_KINDS = ["접수 마감 3일 전", "접수 마감 전날", "대회 전날"] as const;
const ALL_ON = [true, true, true];
export function useRaceAlertKinds(raceId: string): boolean[] {
  const raw = useKey(KINDS_KEY);
  const hit = (raw ?? "").split(",").find((item) => item.startsWith(`${raceId}|`));
  return useMemo(() => (hit ? [...hit.slice(raceId.length + 1).padEnd(3, "1").slice(0, 3)].map((ch) => ch === "1") : ALL_ON), [hit, raceId]);
}
export function setRaceAlertKinds(raceId: string, kinds: boolean[]) {
  const rest = (read(KINDS_KEY) ?? "").split(",").filter((item) => item && !item.startsWith(`${raceId}|`));
  write(KINDS_KEY, [...rest, `${raceId}|${kinds.map((on) => (on ? "1" : "0")).join("")}`].slice(-200).join(","));
}
