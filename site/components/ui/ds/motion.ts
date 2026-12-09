"use client";
// 줄임 모드 판단(OVERHAUL_PLAN ④-5). 아래 중 하나라도 맞으면 움직임·3D·꽃가루를 끈다.
//  1) 기기 "움직임 줄이기"  2) 데이터 절약 모드  3) 느린 기기(메모리 4GB 이하 또는 CPU 4개 이하)  4) 설정에서 직접 끔
// 설정 스위치는 9번 묶음이 만든다 — 저장 이름과 setMotionPref() 만 여기서 정해 둔다.
import { useSyncExternalStore } from "react";

export const MOTION_STORAGE_KEY = "robom:motion:v1";
const EVENT = "robom:motion";

export type MotionPref = "auto" | "reduce" | "full";

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** 설정 값(auto 가 기본). 저장이 막힌 브라우저에서는 auto. */
export function readMotionPref(): MotionPref {
  try {
    const raw = window.localStorage.getItem(MOTION_STORAGE_KEY);
    return raw === "reduce" || raw === "full" ? raw : "auto";
  } catch {
    return "auto";
  }
}

export function setMotionPref(pref: MotionPref) {
  try {
    if (pref === "auto") window.localStorage.removeItem(MOTION_STORAGE_KEY);
    else window.localStorage.setItem(MOTION_STORAGE_KEY, pref);
  } catch { /* 저장이 막혀도 이번 화면엔 이벤트로 알린다 */ }
  window.dispatchEvent(new Event(EVENT));
}

/** 느린 기기로 볼지(설정과 무관한 기기 조건만). 서버에서는 false. */
export function isLowEndDevice(nav: NavigatorHints | undefined = typeof navigator === "undefined" ? undefined : navigator) {
  if (!nav) return false;
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return true;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) return true;
  return false;
}

/** 지금 줄임 모드인지. 서버·첫 그리기에서는 true(움직임 없는 쪽이 안전). */
export function shouldReduceMotion(): boolean {
  if (typeof window === "undefined") return true;
  const pref = readMotionPref();
  if (pref === "reduce") return true;
  const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  if (osReduce) return true; // 기기 설정은 "켜기"로도 이기지 않는다
  if (pref === "full") return false;
  return isLowEndDevice();
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  query?.addEventListener?.("change", onChange);
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    query?.removeEventListener?.("change", onChange);
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 부품 안에서: const reduce = useReducedMotion(); */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, shouldReduceMotion, () => true);
}
