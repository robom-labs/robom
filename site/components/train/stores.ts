"use client";
// 훈련 쪽의 작은 브라우저 상태 두 가지.
// 1) 고른 훈련·탭: 들어올 때의 #조각(#tempo-run, #gym, #diet)으로 시작한다. 찾기(⌘K)에서 /train/#id 로 들어와도 그 훈련이 열린다.
// 2) 사전 체험으로 연 프리미엄 훈련(이 브라우저에만, localStorage). 저장이 막혀 있어도 화면은 그대로 움직인다.
import { useSyncExternalStore } from "react";
import { TASTE_LIMIT } from "@/lib/site";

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

// ── 사전 체험 ──
const TASTE_KEY = "robom:train:taste:v1";
const TASTE_EVENT = "robom:train-taste";
let memory: string[] = [];
let cacheRaw: string | null = null;
let cacheList: string[] = [];

function readTasteRaw() {
  try { return window.localStorage.getItem(TASTE_KEY); } catch { return null; }
}
function tasteSnapshot(): string[] {
  const raw = readTasteRaw();
  if (raw === null) return memory;
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      const parsed: unknown = JSON.parse(raw);
      cacheList = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, TASTE_LIMIT) : [];
    } catch { cacheList = []; }
  }
  return cacheList;
}
const EMPTY: string[] = [];
function subscribeTaste(onChange: () => void) {
  window.addEventListener(TASTE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(TASTE_EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export function useTaste() {
  return useSyncExternalStore(subscribeTaste, tasteSnapshot, () => EMPTY);
}

/** 프리미엄 훈련 하나를 사전 체험으로 연다. 이미 3개를 열었으면 false. */
export function openTaste(id: string) {
  const now = tasteSnapshot();
  if (now.includes(id)) return true;
  if (now.length >= TASTE_LIMIT) return false;
  const next = [...now, id];
  memory = next;
  try { window.localStorage.setItem(TASTE_KEY, JSON.stringify(next)); } catch { /* 저장이 막힌 브라우저: 이 화면 안에서만 기억 */ }
  window.dispatchEvent(new Event(TASTE_EVENT));
  return true;
}
