"use client";
// 훈련 쪽의 작은 브라우저 상태: 고른 훈련·탭.
// 고른 훈련·탭: 들어올 때의 #조각(#tempo-run, #gym, #diet)으로 시작한다. 찾기(⌘K)에서 /train/#id 로 들어와도 그 훈련이 열린다.
import { useSyncExternalStore } from "react";

// 고른 것은 이 화면 안에서만 기억한다(주소를 바꾸면 앱 라우터가 쪽 자료를 다시 받으려 해서 정적 배포에서 404 가 난다).
// 들어올 때의 #조각과, 찾기처럼 밖에서 #조각을 바꾸는 이동(hashchange)은 그대로 따른다.
const PICK_EVENT = "robom:train-pick";
let picked: string | null = null;

function readHash() {
  try { return decodeURIComponent(window.location.hash.slice(1)); } catch { return ""; }
}
function subscribePick(onChange: () => void) {
  const onHash = () => { picked = null; onChange(); };
  window.addEventListener("hashchange", onHash);
  window.addEventListener(PICK_EVENT, onChange);
  return () => { window.removeEventListener("hashchange", onHash); window.removeEventListener(PICK_EVENT, onChange); };
}
const pickSnapshot = () => picked ?? readHash();

export function useHash() {
  return useSyncExternalStore(subscribePick, pickSnapshot, () => "");
}

/** 탭·훈련을 고른다(주소는 그대로, 스크롤도 그대로). */
export function setHash(value: string) {
  picked = value;
  window.dispatchEvent(new Event(PICK_EVENT));
}
