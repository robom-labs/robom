"use client";
// 러닝 코스의 "내 위치"(§54, §47 현재 위치와 같은 규칙): 들어오면 브라우저에 위치를 한 번 묻고, 받은 좌표는 이 화면 메모리에만 둔다.
// 서버로 보내지 않고 어디에도 저장하지 않는다(위치기반서비스 신고 전 규칙, OPS_CHECKLIST I3). 기억하는 건 §47 알약에서
// "현재 위치 쓰지 않기"를 골랐는지(robom:loc:v1 = "off") 하나 — 골랐으면 묻지 않고, 사람이 "내 위치 켜기"를 누를 때만 다시 묻는다.
import { useSyncExternalStore } from "react";

export type HereStatus = "idle" | "asking" | "on" | "denied" | "error" | "unsupported" | "off";
export type HereState = { status: HereStatus; lat: number | null; lng: number | null };

const LOC_KEY = "robom:loc:v1";
const EVENT = "robom:here";
let here: HereState = { status: "idle", lat: null, lng: null };
let booted = false;
const SERVER: HereState = { status: "idle", lat: null, lng: null };

function set(next: HereState) {
  here = next;
  window.dispatchEvent(new Event(EVENT));
}

/** 대한민국 안(대략의 상자)인가. 바깥이면 내 위치로 쓰지 않는다. */
export function inKorea(lat: number, lng: number) {
  return lat >= 32.8 && lat <= 38.8 && lng >= 124.3 && lng <= 132;
}

/** 위치를 묻는다. manual = 사람이 "내 위치 켜기"를 누름("쓰지 않기"를 지우고 다시 묻는다). */
export function locateHere(manual = false) {
  if (!("geolocation" in navigator)) { set({ status: "unsupported", lat: null, lng: null }); return; }
  if (manual) { try { window.localStorage.removeItem(LOC_KEY); } catch { /* 이번 화면에서만 */ } }
  set({ status: "asking", lat: here.lat, lng: here.lng });
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      if (!inKorea(latitude, longitude)) { set({ status: "error", lat: null, lng: null }); return; }
      set({ status: "on", lat: Math.round(latitude * 1e5) / 1e5, lng: Math.round(longitude * 1e5) / 1e5 });
    },
    (error) => set({ status: error.code === error.PERMISSION_DENIED ? "denied" : "error", lat: null, lng: null }),
    { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
  );
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  if (!booted) {
    booted = true;
    let off = false;
    try { off = window.localStorage.getItem(LOC_KEY) === "off"; } catch { /* 없음 */ }
    if (off) here = { status: "off", lat: null, lng: null };
    else queueMicrotask(() => locateHere(false));
  }
  return () => window.removeEventListener(EVENT, onChange);
}

/** 내 위치(브라우저 메모리에만). 서버 렌더·첫 렌더는 idle. */
export function useHere(): HereState {
  return useSyncExternalStore(subscribe, () => here, () => SERVER);
}
