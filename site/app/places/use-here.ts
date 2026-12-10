"use client";
// 러닝 코스의 "내 위치"(§54). 대개편 0-B: 위치를 묻는 곳은 lib/region-store 의 findMyRegion 하나뿐이고,
// 이 화면에 들어왔다고 묻지 않는다. 사람이 "내 위치"를 누르면 같은 창구로 묻고, 받은 좌표는 이 화면 메모리에만 둔다(저장·전송 안 함).
// 그 전에는 동네(현재 위치로 찾아 둔 시·군·구 또는 고른 동네) 기준으로 거리를 잰다.
import { useSyncExternalStore } from "react";
import { findMyRegion, inKorea } from "@/lib/region-store";

export { inKorea };

export type HereStatus = "idle" | "asking" | "on" | "denied" | "error" | "unsupported" | "off";
export type HereState = { status: HereStatus; lat: number | null; lng: number | null };

const EVENT = "robom:here";
const SERVER: HereState = { status: "idle", lat: null, lng: null };
let here: HereState = SERVER;

function set(next: HereState) {
  here = next;
  window.dispatchEvent(new Event(EVENT));
}

/** 사람이 "내 위치"를 눌렀을 때만 부른다. */
export function locateHere(manual = true) {
  void manual; // 예전 인자: 이제는 늘 사람이 누를 때만 부른다.
  set({ status: "asking", lat: here.lat, lng: here.lng });
  void findMyRegion().then((result) => {
    if (result.ok) set({ status: "on", lat: result.point.lat, lng: result.point.lng });
    else set({ status: result.reason === "far" ? "error" : result.reason, lat: null, lng: null });
  });
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** 내 위치(이 화면 메모리에만). 서버 렌더·첫 렌더·누르기 전은 idle. */
export function useHere(): HereState {
  return useSyncExternalStore(subscribe, () => here, () => SERVER);
}
