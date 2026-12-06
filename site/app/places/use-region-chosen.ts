"use client";
// 사람이 동네를 직접 골랐는지. 안 골랐으면 장소는 "전국"에서 시작한다(LAYOUT_MAP 0-6: 서울을 기본값으로 쓰지 않는다).
// 저장 열쇠는 lib/region-store.ts 와 같다. 서버 렌더와 첫 렌더는 false.
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "robom:region:v1";
const EVENT = "robom:region";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

function read() {
  try { return window.localStorage.getItem(STORAGE_KEY) !== null; } catch { return false; }
}

// 저장이 막힌 브라우저에서도 이 화면에서 고르면 고른 것으로 본다.
let pickedHere = false;
function readChosen() {
  return pickedHere || read();
}
if (typeof window !== "undefined") window.addEventListener(EVENT, () => { pickedHere = true; });

export function useRegionChosen() {
  return useSyncExternalStore(subscribe, readChosen, () => false);
}
