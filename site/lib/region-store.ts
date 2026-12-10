"use client";
// 고른 동네를 브라우저에 기억한다(localStorage). 날씨·러닝 점수, 대회 순서, 장소 기본 지역이 이 값을 따른다.
// 아직 안 골랐으면 "전국"(NATION_REGION) — 첫 화면은 서울을 보여 주고(§47), 다른 화면은 "동네 고르기".
// 현재 위치(REVISION §47·§48, 대개편 0-B): 사람이 "내 위치로 찾기"를 누르면 그 자리가 든 시·군·구(§57 경계 기준)가 기본 동네다.
// 좌표는 이 브라우저 안에서 동네를 찾는 데만 쓰고 서버로 보내거나 저장하지 않는다. 기억하는 건 찾은 시·군·구 이름과 "쓰지 않기"·"거절" 여부.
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

/** 사람이 동네를 직접 고른다. 현재 위치로 찾은 동네와 다르면 "고른 동네가 먼저"가 되고, 찾은 동네는 기억해 둔다
 *  (알약 › "현재 위치로 돌아가기"를 누르면 다시 묻지 않고 돌아간다). 찾은 동네와 같으면 현재 위치를 그대로 둔다(가입 프로필). */
export function setRegion(key: string) {
  if (!findRegion(key)) return;
  bootLoc();
  if (loc.status === "on" && loc.key && loc.key !== key) {
    writeLoc({ mode: "off", key: loc.key, at: Date.now() });
    setLoc({ status: "off", key: null, found: loc.key, at: loc.at });
  }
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
  const key = useSyncExternalStore(subscribeAndLocate, () => { bootLoc(); return loc.status === "on" && loc.key ? loc.key : memoryKey ?? readKey(); }, () => NATION_KEY);
  return findRegion(migrateRegionKey(key)) ?? NATION_REGION;
}

// ── 현재 위치 (flow-new "위치 반복 묻기" 고침 설계) ──
// - 들어오자마자 묻지 않는다. 사람이 "내 위치로 찾기"를 누를 때만 브라우저 물음창이 뜬다(findMyRegion 하나).
// - 찾은 시·군·구 이름만 이 브라우저에 기억한다(robom:loc:v2). 좌표·정확도는 저장하지도 보내지도 않는다.
// - 거절도 기억해서(mode "denied") 다음에 누르면 "허락하는 법" 안내로 바로 간다.
const LOC_V2 = "robom:loc:v2";
const LOC_V1 = "robom:loc:v1"; // 옛 값("off")은 v2 로 옮기고 지운다.
type LocRecord = { mode: "found" | "off" | "denied"; key?: string; at: number };
export type LocStatus = "idle" | "asking" | "on" | "off" | "denied" | "far" | "error" | "unsupported";
/** key = 지금 쓰는 현재 위치 동네(on 일 때만), found = 전에 찾아 둔 동네(꺼 둔 뒤에도 기억), at = 찾은 때. */
export type LocState = { status: LocStatus; key: string | null; found: string | null; at: number | null };
const SERVER_LOC: LocState = { status: "idle", key: null, found: null, at: null };
let loc: LocState = SERVER_LOC;
let booted = false;

// 위치 상태는 따로 알린다: "robom:region"은 사람이 동네를 골랐다는 뜻으로도 읽힌다(장소 지도의 첫 배율).
const LOC_EVENT = "robom:loc";
function setLoc(next: LocState) {
  loc = next;
  window.dispatchEvent(new Event(LOC_EVENT));
}

function readLoc(): LocRecord | null {
  try {
    const raw = window.localStorage.getItem(LOC_V2);
    if (raw) {
      const value = JSON.parse(raw) as Partial<LocRecord>;
      if (value && (value.mode === "found" || value.mode === "off" || value.mode === "denied")) {
        const key = typeof value.key === "string" && findRegion(value.key) ? value.key : undefined;
        if (value.mode === "found" && !key) return null;
        return { mode: value.mode, key, at: Number(value.at) || 0 };
      }
      return null;
    }
    const old = window.localStorage.getItem(LOC_V1);
    window.localStorage.removeItem(`${LOC_V1}:asked`);
    if (old === "off") {
      const moved: LocRecord = { mode: "off", at: Date.now() };
      window.localStorage.setItem(LOC_V2, JSON.stringify(moved));
      window.localStorage.removeItem(LOC_V1);
      return moved;
    }
  } catch { /* 저장 막힘: 이번 화면에서만 */ }
  return null;
}

function writeLoc(record: LocRecord) {
  try { window.localStorage.setItem(LOC_V2, JSON.stringify(record)); window.localStorage.removeItem(LOC_V1); } catch { /* 이번 화면에서만 */ }
}

function bootLoc() {
  if (booted) return;
  booted = true;
  if (!WEB_LOCATE_ENABLED) { loc = { ...SERVER_LOC, status: "off" }; return; }
  if (!("geolocation" in navigator)) { loc = { ...SERVER_LOC, status: "unsupported" }; return; }
  const record = readLoc();
  if (!record) return; // idle: 아직 한 번도 안 찾음 — 묻지 않고 기다린다.
  if (record.mode === "found") loc = { status: "on", key: record.key!, found: record.key!, at: record.at };
  else loc = { status: record.mode, key: null, found: record.key ?? null, at: record.at || null };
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

export type FindResult =
  | { ok: true; region: Region; point: { lat: number; lng: number } }
  | { ok: false; reason: "off" | "denied" | "far" | "error" | "unsupported" };

// 같은 화면에서 동시에 두 번 눌러도 물음창은 한 번(약속 하나를 같이 기다린다).
let inflight: Promise<FindResult> | null = null;

/** 위치를 묻는 유일한 곳(사람이 누를 때만 부른다). 찾으면 시·군·구 이름만 기억하고, 받은 좌표는 부른 화면에 돌려줄 뿐 저장하지 않는다.
 *  point 는 소수 다섯째 자리(약 1m)로 줄인 값 — 거리순 정렬처럼 그 화면 메모리에서만 쓴다. */
export function findMyRegion(): Promise<FindResult> {
  if (typeof window === "undefined" || !WEB_LOCATE_ENABLED) return Promise.resolve({ ok: false, reason: "off" });
  bootLoc();
  if (!("geolocation" in navigator)) { setLoc({ ...loc, status: "unsupported", key: null }); return Promise.resolve({ ok: false, reason: "unsupported" }); }
  if (inflight) return inflight;
  const before = loc;
  setLoc({ ...loc, status: "asking" });
  inflight = new Promise<FindResult>((done) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!inKorea(latitude, longitude)) { done({ ok: false, reason: "far" }); return; }
        void regionFromPoint(latitude, longitude).then((region) => done(region
          ? { ok: true, region, point: { lat: Math.round(latitude * 1e5) / 1e5, lng: Math.round(longitude * 1e5) / 1e5 } }
          : { ok: false, reason: "error" }));
      },
      (error) => done({ ok: false, reason: error.code === error.PERMISSION_DENIED ? "denied" : "error" }),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  }).then((result) => {
    inflight = null;
    if (result.ok) {
      const at = Date.now();
      writeLoc({ mode: "found", key: result.region.key, at });
      setLoc({ status: "on", key: result.region.key, found: result.region.key, at });
    } else if (result.reason === "denied") {
      writeLoc({ mode: "denied", key: before.found ?? undefined, at: Date.now() });
      setLoc({ status: "denied", key: null, found: before.found, at: before.at });
    } else {
      // 못 찾음·나라 밖: 기억하지 않는다(다음에 누르면 다시 찾는다). 전에 찾은 동네가 켜져 있었으면 그대로 둔다.
      setLoc(before.status === "on" ? before : { ...before, status: result.reason, key: null });
    }
    return result;
  });
  return inflight;
}

/** 예전 이름(설정·동네 칸): 사람이 눌러서 찾기. */
export function startLocating(manual?: boolean) {
  void manual; // 예전 인자(설정 화면). 이제는 늘 사람이 누를 때만 부른다.
  void findMyRegion();
}

/** 가입 › 프로필 "내 위치 확인하기"(§57): 같은 창구를 쓴다 → 찾은 동네가 사이트 전체에 남는다. */
export async function locateRegionOnce(): Promise<{ ok: true; region: Region } | { ok: false; reason: "off" | "denied" | "far" | "error" | "unsupported" }> {
  const result = await findMyRegion();
  return result.ok ? { ok: true, region: result.region } : result;
}

/** "위치 쓰지 않기": 다시 묻지 않고, 찾아 둔 동네 이름은 "현재 위치로 돌아가기"를 위해 남긴다. */
export function stopLocating(remember?: boolean) {
  void remember; // 예전 인자. 이제는 늘 기억한다.
  bootLoc();
  const keep = loc.status === "on" ? loc.key : null;
  writeLoc({ mode: "off", key: loc.found ?? undefined, at: Date.now() });
  setLoc({ status: "off", key: null, found: loc.found, at: loc.at });
  // 위치로 보던 동네를 그대로 이어 보이게, 고른 동네가 없으면 그 동네를 고른 것으로 남긴다.
  if (keep && readKey() === NATION_KEY && !memoryKey) saveRegion(keep);
}

/** 찾아 둔 동네로 돌아가기(묻지 않음). 찾아 둔 게 없으면 새로 찾는다. */
export function resumeLocation() {
  bootLoc();
  if (!loc.found) { void findMyRegion(); return; }
  const at = loc.at ?? Date.now();
  writeLoc({ mode: "found", key: loc.found, at });
  setLoc({ status: "on", key: loc.found, found: loc.found, at });
}

function subscribeAndLocate(onChange: () => void) {
  const offRegion = subscribe(onChange);
  window.addEventListener(LOC_EVENT, onChange);
  bootLoc(); // 기억한 상태만 읽는다. 위치는 묻지 않는다.
  return () => { offRegion(); window.removeEventListener(LOC_EVENT, onChange); };
}

/** 현재 위치 상태(알약·첫 화면 카드의 "현재 위치 · 부산 해운대구", 동네 고르기 창의 위치 칸). */
export function useLocation(): LocState {
  return useSyncExternalStore(subscribeAndLocate, () => { bootLoc(); return loc; }, () => SERVER_LOC);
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
