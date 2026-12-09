"use client";
// 고른 동네를 브라우저에 기억한다(localStorage). 날씨·러닝 점수, 대회 순서, 장소 기본 지역이 이 값을 따른다.
// 아직 안 골랐으면 "전국"(NATION_REGION) — 첫 화면은 서울을 보여 주고(§47), 다른 화면은 "동네 고르기".
// 현재 위치(REVISION §47·§48, 12/8 피리님 결정): 위치를 허락하면 그 자리가 든 시·군·구(§57 경계 기준)가 기본 동네다. 좌표는 이 브라우저 안에서
// 가까운 동네를 찾는 데만 쓰고 서버로 보내거나 저장하지 않는다(기억하는 건 "현재 위치 쓰지 않기"를 골랐는지 하나).
// 허락하지 않거나 실패하면 이 브라우저에서 고른 동네 → 가입 동네(adoptRegion) → 전국(첫 화면은 서울) 순서.
import { useSyncExternalStore } from "react";
import { NATION_KEY, NATION_REGION, REGIONS, findRegion, migrateRegionKey, type Region } from "@/data/regions";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { decodeShapes, regionAt, type DecodedShapes, type RegionShapes } from "@/lib/region-shape";

const STORAGE_KEY = "robom:region:v1";
const EVENT = "robom:region";

function readKey() {
  try { return window.localStorage.getItem(STORAGE_KEY) ?? NATION_KEY; } catch { return NATION_KEY; }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

/** 사람이 동네를 직접 고른다: 현재 위치는 쓰지 않음으로 바뀐다(알약에서 "현재 위치"를 다시 누르면 켠다). */
export function setRegion(key: string) {
  if (!findRegion(key)) return;
  if (loc.status !== "off") stopLocating(false);
  saveRegion(key);
}

function saveRegion(key: string) {
  if (!findRegion(key)) return;
  try { window.localStorage.setItem(STORAGE_KEY, key); } catch { /* 저장이 막혀 있으면 이번 화면에서만 바뀐다 */ }
  memoryKey = key;
  window.dispatchEvent(new Event(EVENT));
}

// 저장이 막힌 브라우저에서도 같은 화면 안에서는 고른 값이 유지되게 한다.
let memoryKey: string | null = null;

export function useRegion(): Region {
  const key = useSyncExternalStore(subscribeAndLocate, () => (loc.status === "on" && loc.key ? loc.key : memoryKey ?? readKey()), () => NATION_KEY);
  return findRegion(migrateRegionKey(key)) ?? NATION_REGION;
}

// ── 현재 위치 ──
const LOC_KEY = "robom:loc:v1"; // "off" = 현재 위치 쓰지 않기를 골랐음. 좌표는 어디에도 남기지 않는다.
export type LocStatus = "idle" | "asking" | "on" | "off" | "denied" | "far" | "error" | "unsupported";
export type LocState = { status: LocStatus; key: string | null; firstAsk: boolean };
let loc: LocState = { status: "idle", key: null, firstAsk: false };
let booted = false;
const SERVER_LOC: LocState = { status: "idle", key: null, firstAsk: false };

// 위치 상태는 따로 알린다: "robom:region"은 사람이 동네를 골랐다는 뜻으로도 읽힌다(장소 지도의 첫 배율).
const LOC_EVENT = "robom:loc";
function setLoc(next: LocState) {
  loc = next;
  window.dispatchEvent(new Event(LOC_EVENT));
}

function prefOff() {
  try { return window.localStorage.getItem(LOC_KEY) === "off"; } catch { return false; }
}

/** 위도·경도에서 가장 가까운 시·군·구(대표 좌표 기준, 짧은 거리라 평면 근사로 충분). */
export function nearestRegion(lat: number, lng: number, list: readonly Region[] = REGIONS): Region | null {
  let best: Region | null = null;
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  for (const region of list) {
    const d = (region.lat - lat) ** 2 + ((region.lng - lng) * k) ** 2;
    if (d < bestD) { bestD = d; best = region; }
  }
  return best;
}

// 시·군·구 경계(§57): 위치를 찾을 때 처음 한 번만 받는다. 못 받으면 가까운 구청 좌표로 고른다.
let shapesPromise: Promise<DecodedShapes | null> | null = null;
function loadShapes() {
  shapesPromise ??= fetch("/geo/region-shapes-v1.json")
    .then((res) => (res.ok ? res.json() : null))
    .then((data: RegionShapes | null) => (data ? decodeShapes(data) : null))
    .catch(() => { shapesPromise = null; return null; });
  return shapesPromise;
}

/** 좌표가 든 시·군·구(경계 안), 경계를 못 쓰면 가장 가까운 구청 좌표. */
export async function regionFromPoint(lat: number, lng: number): Promise<Region | null> {
  const shapes = await loadShapes();
  const key = shapes ? regionAt(shapes, lat, lng) : null;
  return (key && findRegion(key)) || nearestRegion(lat, lng);
}

/** 대한민국 안(대략의 상자)인가. 바깥이면 가까운 동네를 억지로 고르지 않는다. */
export function inKorea(lat: number, lng: number) {
  return lat >= 32.8 && lat <= 38.8 && lng >= 124.3 && lng <= 132;
}

/** 현재 위치로 동네 찾기. 사람이 누르면(manual) "쓰지 않기"를 지우고 다시 켠다. */
export function startLocating(manual = false) {
  if (!WEB_LOCATE_ENABLED) return;
  if (!("geolocation" in navigator)) { setLoc({ status: "unsupported", key: null, firstAsk: false }); return; }
  if (manual) { try { window.localStorage.removeItem(LOC_KEY); } catch { /* 이번 화면에서만 */ } }
  let firstAsk = false;
  try { firstAsk = window.localStorage.getItem(LOC_KEY) === null && window.localStorage.getItem(`${LOC_KEY}:asked`) === null; window.localStorage.setItem(`${LOC_KEY}:asked`, "1"); } catch { /* 없음 */ }
  setLoc({ status: "asking", key: loc.key, firstAsk });
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (loc.status === "off") return; // 기다리는 동안 "쓰지 않기"를 골랐다
      const { latitude, longitude } = position.coords;
      if (!inKorea(latitude, longitude)) { setLoc({ status: "far", key: null, firstAsk: false }); return; }
      void regionFromPoint(latitude, longitude).then((region) => {
        if (loc.status === "off") return;
        setLoc(region ? { status: "on", key: region.key, firstAsk: false } : { status: "error", key: null, firstAsk: false });
      });
    },
    (error) => { if (loc.status !== "off") setLoc({ status: error.code === error.PERMISSION_DENIED ? "denied" : "error", key: null, firstAsk: false }); },
    { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
  );
}

/** 한 번만 위치를 물어 시·군·구를 찾는다(가입 › 프로필 "내 위치 확인하기", §57). 화면 전체의 현재 위치 상태는 바꾸지 않는다.
 *  좌표는 이 함수 안에서만 쓰고 저장하거나 보내지 않는다. */
export function locateRegionOnce(): Promise<{ ok: true; region: Region } | { ok: false; reason: "off" | "denied" | "far" | "error" | "unsupported" }> {
  if (!WEB_LOCATE_ENABLED) return Promise.resolve({ ok: false, reason: "off" });
  if (!("geolocation" in navigator)) return Promise.resolve({ ok: false, reason: "unsupported" });
  return new Promise((done) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!inKorea(latitude, longitude)) { done({ ok: false, reason: "far" }); return; }
        void regionFromPoint(latitude, longitude).then((region) => done(region ? { ok: true, region } : { ok: false, reason: "error" }));
      },
      (error) => done({ ok: false, reason: error.code === error.PERMISSION_DENIED ? "denied" : "error" }),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  });
}

/** "현재 위치 쓰지 않기". remember=true 면 이 브라우저에서 다음에도 묻지 않는다. */
export function stopLocating(remember = true) {
  if (remember || loc.status === "on" || loc.status === "asking") { try { window.localStorage.setItem(LOC_KEY, "off"); } catch { /* 이번 화면에서만 */ } }
  // 위치로 보던 동네를 그대로 이어 보이게, 고른 동네가 없으면 그 동네를 고른 것으로 남긴다.
  const keep = loc.status === "on" ? loc.key : null;
  setLoc({ status: "off", key: null, firstAsk: false });
  if (keep && readKey() === NATION_KEY && !memoryKey) saveRegion(keep);
}

function subscribeAndLocate(onChange: () => void) {
  const offRegion = subscribe(onChange);
  window.addEventListener(LOC_EVENT, onChange);
  const off = () => { offRegion(); window.removeEventListener(LOC_EVENT, onChange); };
  if (!booted) {
    booted = true;
    if (!WEB_LOCATE_ENABLED) loc = { status: "off", key: null, firstAsk: false };
    else if (prefOff()) loc = { status: "off", key: null, firstAsk: false };
    else queueMicrotask(() => startLocating(false));
  }
  return off;
}

/** 현재 위치 상태(알약·첫 화면 카드의 "현재 위치 · 부산 해운대구"와 처음 물을 때 안내). */
export function useLocation(): LocState {
  return useSyncExternalStore(subscribeAndLocate, () => loc, () => SERVER_LOC);
}

/** 사람이 동네를 골랐는지(안 골랐으면 "전국"). */
export function useRegionChosen() {
  return useRegion().key !== NATION_KEY;
}

/** 회원의 가입 동네(이름 "부산 해운대구" 또는 열쇠)를, 이 브라우저에서 아직 동네를 안 골랐을 때만 기본으로 쓴다. */
export function adoptRegion(labelOrKey: string | null | undefined) {
  if (!labelOrKey) return;
  try { if (window.localStorage.getItem(STORAGE_KEY) !== null) return; } catch { /* 저장이 막혀 있으면 이번 화면에서만 */ }
  if (memoryKey) return;
  const region = REGIONS.find((item) => item.key === migrateRegionKey(labelOrKey) || item.label === labelOrKey);
  if (region) saveRegion(region.key);
}
