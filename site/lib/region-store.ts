"use client";
// 내 동네와 지금 위치 — 한 곳(REVISION §62-1 · §62-A ③ · 19-F1). 화면은 이 파일 대신 lib/here.ts 의 훅(useHere · useWhere · useBasePoint)을 쓴다.
//
// 두 가지를 따로 들고 있다.
//  ① 내 동네(고정): 사람이 [맞아요]·동·구를 눌러 정한 곳. 시·군·구 열쇠는 robom:region:v1, 동(id·이름만, 좌표 없음)은 robom:region:dong:v1(localStorage).
//     서버(회원)에는 지금처럼 시·군·구만 — 동은 이 기기에만(§62-A ①).
//  ② 지금 위치(이 탭): 기기가 알려 준 점 그대로는 이 화면의 메모리(exact)에만 둔다. 화면의 점과 거리는 모두 이 점으로 그린다(말씀 535).
//     이 탭(sessionStorage)에는 약 100m 로 줄인 점(소수 셋째 자리)·그 점의 구·동·옆 동만 30분. 탭을 닫으면 잊는다.
//     [여기로 보기]를 누르면 이 탭에서만 지금 위치 동네로 보고(robom:loc:view), [내 동네로] 한 번에 돌아온다.
// 보이는 동네 = 이 탭의 보기(전국 · 지금 위치) → 내 동네 → (내 동네가 없으면) 지금 위치 → 전국.
// 위치를 묻는 곳은 findMyRegion 하나. 화면이 열릴 때 묻지 않는다 — 단 스위치 loc.auto 가 켜져 있고(lib/loc-auto-site) 이 기기에
// 위치 약관 동의 기록(lib/loc-terms)과 브라우저 위치 허락이 다 있을 때만 autoLocateOnce 가 조용히 한 번(이 탭에서 30분에 한 번 이하).
// 스위치가 꺼져 있으면(기본) 예전 동작: 누를 때만 · 시·군·구까지 — 동을 찾지도 기억하지도 않는다(동 저장 키 0).
// 저장 키 목록은 lib/region-keys.ts 한 곳. 좌표는 서버 · 주소 · 저장 열쇠 어디에도 두지 않는다(localStorage 에는 좌표 0).
import { useSyncExternalStore } from "react";
import { NATION_KEY, NATION_REGION, REGIONS, findRegion, migrateRegionKey, type Region } from "@/data/regions";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { decodeShapes, regionAt, type DecodedShapes, type RegionShapes } from "@/lib/region-shape";
import { dongFromPoint, nearDongs, peekDongShapes, type DongPick } from "@/lib/dong-data";
import { locAutoSnapshot, subscribeLocAuto } from "@/lib/loc-auto-site";
import { forgetLocTerms, hasLocTerms } from "@/lib/loc-terms";
import { AUTO_KEY, HERE_KEY, HOME_DONG_KEY, HOME_KEY, LOC_OLD_KEYS, LOC_RECORD_KEY, VIEW_KEY } from "@/lib/region-keys";

export type { DongPick };

const STORAGE_KEY = HOME_KEY;
const DONG_KEY = HOME_DONG_KEY;
/** 스위치 loc.auto(동 · 조용히 찾기). 꺼짐이면 동을 읽지도 쓰지도 않는다. */
const dongOn = () => locAutoSnapshot();
const EVENT = "robom:region";

// ── ① 내 동네 ──
// 저장이 막힌 브라우저에서도 같은 화면 안에서는 고른 값이 유지되게 한다.
let memoryKey: string | null = null;
let memoryDong: { key: string; id: string; name: string } | null | undefined;

function readKey() {
  if (memoryKey) return memoryKey;
  try { return window.localStorage.getItem(STORAGE_KEY) ?? NATION_KEY; } catch { return NATION_KEY; }
}

function readDong(key: string): DongPick | null {
  if (!dongOn()) return null;
  let value = memoryDong;
  if (value === undefined) {
    try {
      const raw = window.localStorage.getItem(DONG_KEY);
      value = raw ? (JSON.parse(raw) as { key: string; id: string; name: string }) : null;
    } catch { value = null; }
  }
  return value && value.key === key && typeof value.id === "string" && typeof value.name === "string" ? { id: value.id, name: value.name } : null;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

function writeHome(key: string, dong: DongPick | null) {
  memoryKey = key;
  const on = dongOn();
  if (on) memoryDong = dong ? { key, ...dong } : null;
  try {
    window.localStorage.setItem(STORAGE_KEY, key);
    // 동 키는 스위치가 켜져 있을 때만 쓰고 지운다(꺼짐 = 동 저장 키 0).
    if (on && dong) window.localStorage.setItem(DONG_KEY, JSON.stringify({ key, id: dong.id, name: dong.name }));
    else if (on) window.localStorage.removeItem(DONG_KEY);
  } catch { /* 저장이 막혀 있으면 이번 화면에서만 바뀐다 */ }
}

/** 내 동네로 고정한다([맞아요] · 근처 칩 · 찾기 줄). 이 탭의 "여기로 보기"도 풀린다(고른 곳이 바로 보이게).
 *  view "here" = 방금 잰 위치가 그 동네일 때: 동네는 고정하고 보기는 지금 위치 그대로(점을 구청으로 바꾸지 않게). */
export function setHome(key: string, dong: DongPick | null = null, view: RegionView = "home") {
  const region = findRegion(migrateRegionKey(key));
  if (!region) return;
  bootLoc();
  writeHome(region.key, dong);
  writeView(view === "here" && loc.status === "on" ? view : null);
  window.dispatchEvent(new Event(EVENT));
}

/** 예전 이름(시·군·구만). 같은 시·군·구를 다시 고르면 동은 그대로 둔다. */
export function setRegion(key: string) {
  const region = findRegion(migrateRegionKey(key));
  if (!region) return;
  setHome(region.key, readKey() === region.key ? readDong(region.key) : null);
}

/** 내 동네(고정). 없으면 null. */
export function readHome(): { region: Region; dong: DongPick | null } | null {
  if (typeof window === "undefined") return null;
  bootLoc();
  const region = findRegion(migrateRegionKey(readKey()));
  return region ? { region, dong: readDong(region.key) } : null;
}

// ── ② 지금 위치(이 탭) ──
const [LOC_V2, LOC_V1, LOC_V1_ASKED] = LOC_OLD_KEYS; // 옛 기록: v2 found(동네 이름) → 내 동네로 옮김, off·denied → v3
const LOC_V3 = LOC_RECORD_KEY; // "위치 쓰지 않기"·거절만(이름 · 좌표 없음)
type LocRecord = { mode: "off" | "denied"; at: number };
export type LocStatus = "idle" | "asking" | "on" | "off" | "denied" | "far" | "error" | "unsupported";
/** key = 이 탭에서 찾은 지금 위치 동네(on 일 때만), found = 이 탭에서 마지막에 찾은 동네, at = 찾은 때. */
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

function readLocRecord(): LocRecord | null {
  try {
    const raw = window.localStorage.getItem(LOC_V3);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<LocRecord>;
    return value && (value.mode === "off" || value.mode === "denied") ? { mode: value.mode, at: Number(value.at) || 0 } : null;
  } catch { return null; }
}

function writeLocRecord(record: LocRecord | null) {
  try {
    if (record) window.localStorage.setItem(LOC_V3, JSON.stringify(record));
    else window.localStorage.removeItem(LOC_V3);
  } catch { /* 이번 화면에서만 */ }
}

/** 옛 기록 옮기기: v2 "found"(찾은 동네 이름) = 그동안 그 동네로 봤으니 내 동네로(이미 고른 게 없을 때만). */
function migrateOld() {
  try {
    const raw = window.localStorage.getItem(LOC_V2);
    window.localStorage.removeItem(LOC_V1_ASKED);
    if (window.localStorage.getItem(LOC_V1) === "off" && !raw) writeLocRecord({ mode: "off", at: Date.now() });
    window.localStorage.removeItem(LOC_V1);
    if (!raw) return;
    window.localStorage.removeItem(LOC_V2);
    const value = JSON.parse(raw) as { mode?: string; key?: string; at?: number };
    if (value?.mode === "found" && typeof value.key === "string" && findRegion(value.key) && window.localStorage.getItem(STORAGE_KEY) === null) {
      window.localStorage.setItem(STORAGE_KEY, value.key);
    } else if (value?.mode === "off" || value?.mode === "denied") {
      writeLocRecord({ mode: value.mode, at: Number(value.at) || Date.now() });
    }
  } catch { /* 저장 막힘 */ }
}

function bootLoc() {
  if (booted) return;
  booted = true;
  window.addEventListener(FORGET_EVENT, forgetAll);
  migrateOld();
  if (!WEB_LOCATE_ENABLED) { loc = { ...SERVER_LOC, status: "off" }; return; }
  if (!("geolocation" in navigator)) { loc = { ...SERVER_LOC, status: "unsupported" }; return; }
  const here = readHere();
  if (here?.mode === "found") {
    loc = { status: "on", key: here.key, found: here.key, at: here.at };
    // 새로 고침 · 다른 쪽: 앞서 누른 점이 있을 때만 허락을 한 번 보고(막혔으면 바로 지움) change 감시도 건다. 점이 없으면 묻지 않는다.
    watchPermission();
    void permissionState().then((state) => { if (state === "denied") forgetHerePoint(); });
    return;
  }
  if (here?.mode === "denied") { loc = { ...SERVER_LOC, status: "denied" }; return; }
  const record = readLocRecord();
  if (record) loc = { ...SERVER_LOC, status: record.mode, at: record.at || null };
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

// ── 이 탭에서 찾은 점(v2 ⑥-1) ──
// 키가 "robom:loc:" 로 시작 → 로그아웃 때 forgetThisBrowser(S9)가 지운다(그때 "robom:forget" 신호로 메모리도 지움).
export { HERE_KEY };
/** 찾은 점을 다시 쓰는 시간(30분). 지나면 다음에 누를 때 새로 묻는다. */
export const HERE_TTL_MS = 30 * 60_000;
/** 좌표를 줄이는 자리 수: 소수 셋째 자리 ≈ 100m. */
export const HERE_DIGITS = 3;
/** acc = 점이 어긋날 수 있는 거리(m). 기기가 알려 준 값, 새로 고쳐 줄인 점만 남았으면 100. 기기가 안 알려 주면 없음. */
export type HerePoint = { lat: number; lng: number; acc?: number };
type HereFound = { mode: "found"; key: string; lat: number; lng: number; at: number; dong: DongPick | null; near: DongPick[] };
type HereRecord = HereFound | { mode: "denied"; at: number };
// sessionStorage 가 막힌 브라우저: 이 화면 메모리에만.
let hereMemory: HereRecord | null = null;
/** 기기가 알려 준 점 그대로. 이 화면의 메모리에만 있다(어디에도 저장하거나 보내지 않음). at 은 저장된 기억과 같은 때여야 쓴다. */
let exact: (HerePoint & { at: number }) | null = null;
/** 줄인 점은 이만큼 어긋날 수 있다(m). */
const ROUND_M = 100;

/** 좌표를 약 100m 로 줄인다(소수 셋째 자리). */
export function roundPoint(lat: number, lng: number): HerePoint {
  const k = 10 ** HERE_DIGITS;
  return { lat: Math.round(lat * k) / k, lng: Math.round(lng * k) / k };
}

const asPick = (value: unknown): DongPick | null => {
  const pick = value as Partial<DongPick> | null;
  return pick && typeof pick.id === "string" && typeof pick.name === "string" ? { id: pick.id, name: pick.name } : null;
};

/** 이 탭의 위치 기억(점은 30분 안, 거절은 탭을 닫을 때까지). 없거나 지났으면 null. */
export function readHere(now = Date.now()): HereRecord | null {
  let record: HereRecord | null = hereMemory;
  try {
    const raw = window.sessionStorage.getItem(HERE_KEY);
    record = raw ? (JSON.parse(raw) as HereRecord) : hereMemory;
  } catch { /* 저장 막힘: 메모리 값 */ }
  if (!record || typeof record !== "object") return null;
  if (record.mode === "denied") return { mode: "denied", at: Number(record.at) || now };
  if (record.mode !== "found" || !findRegion(record.key) || !Number.isFinite(record.lat) || !Number.isFinite(record.lng)) return null;
  if (!(now - record.at < HERE_TTL_MS && now >= record.at)) return null;
  // 스위치가 꺼져 있으면 동 · 옆 동은 없는 것으로(켜져 있을 때 남은 값이라도 보이지 않음).
  const near = dongOn() && Array.isArray(record.near) ? record.near.map(asPick).filter((item): item is DongPick => Boolean(item)) : [];
  return { mode: "found", key: record.key, ...roundPoint(record.lat, record.lng), at: record.at, dong: dongOn() ? asPick(record.dong) : null, near };
}

/** 화면에 쓰는 점: 이 화면에서 잰 그대로, 새로 고친 뒤라 없으면 줄인 점(약 100m). 30분이 지났으면 null. */
export function readHerePoint(): HerePoint | null {
  const record = readHere();
  if (record?.mode !== "found") return null;
  if (exact && exact.at === record.at) return { lat: exact.lat, lng: exact.lng, ...(exact.acc === undefined ? {} : { acc: exact.acc }) };
  return { lat: record.lat, lng: record.lng, acc: ROUND_M };
}

/** keep=false: 이 화면의 메모리에만(새로 고치면 잊음). */
function writeHere(record: HereRecord | null, keep = true) {
  hereMemory = record;
  if (record?.mode !== "found") exact = null;
  try {
    if (record && keep) window.sessionStorage.setItem(HERE_KEY, JSON.stringify(record));
    else window.sessionStorage.removeItem(HERE_KEY);
  } catch { /* 저장 막힘: 메모리에만 */ }
}

// ── 이 탭의 보기: 지금 위치 동네로 보기("여기로 보기") · 전국으로 보기. 없으면 내 동네. ──
export type RegionView = "home" | "here" | "nation";
let viewMemory: RegionView = "home";

function readView(): RegionView {
  try {
    const raw = window.sessionStorage.getItem(VIEW_KEY);
    return raw === "here" || raw === "nation" ? raw : raw === null ? viewMemory : "home";
  } catch { return viewMemory; }
}

function writeView(view: RegionView | null) {
  viewMemory = view ?? "home";
  try {
    if (view && view !== "home") window.sessionStorage.setItem(VIEW_KEY, view);
    else window.sessionStorage.removeItem(VIEW_KEY);
  } catch { /* 메모리에만 */ }
}

/** 이 탭에서만 보기를 바꾼다. here = 지금 위치 동네(찾아 둔 게 있을 때만) · home = 내 동네로 · nation = 전국. 내 동네는 그대로. */
export function setView(view: RegionView) {
  bootLoc();
  if (view === "here" && loc.status !== "on") return;
  writeView(view);
  window.dispatchEvent(new Event(EVENT));
}

/** 보이는 동네 열쇠: 이 탭의 보기 → 내 동네 → 지금 위치 → 전국. */
function shownKey() {
  const view = readView();
  const hereKey = loc.status === "on" ? loc.key : null;
  if (view === "nation") return NATION_KEY;
  if (view === "here" && hereKey) return hereKey;
  const home = readKey();
  if (findRegion(migrateRegionKey(home))) return home;
  return hereKey ?? NATION_KEY;
}

export function useRegion(): Region {
  const key = useSyncExternalStore(subscribeAndLocate, () => { bootLoc(); return shownKey(); }, () => NATION_KEY);
  return findRegion(migrateRegionKey(key)) ?? NATION_REGION;
}

/** 이 탭의 보기(구독 없이 한 번 읽기). */
export function readRegionView(): RegionView {
  if (typeof window === "undefined") return "home";
  bootLoc();
  return readView();
}

/** 브라우저가 이미 막아 둔 위치인지(Permissions API). 모르면 false — 그때는 눌렀을 때 브라우저가 판단한다. */
async function permissionState(): Promise<PermissionState | null> {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
    return status?.state ?? null;
  } catch { return null; }
}

export type FindResult =
  | { ok: true; region: Region; point: HerePoint; dong: DongPick | null; near: DongPick[] }
  | { ok: false; reason: "off" | "denied" | "far" | "error" | "unsupported" };

/** 근처 동 칩 수(폰 3 · PC 4 — 화면이 CSS 로 넷째를 숨김). */
export const NEAR_DONGS = 4;

// 같은 화면에서 동시에 두 번 눌러도 물음창은 한 번(약속 하나를 같이 기다린다).
let inflight: Promise<FindResult> | null = null;

/** 위치를 묻는 유일한 곳. 화면은 `useHere().locate()` 로 부른다(사람이 누를 때 · 허락이 이미 있을 때 autoLocateOnce).
 *  - 이 탭에서 30분 안에 찾은 점이 있으면 묻지 않고 그 점을 돌려준다(같은 탭의 다른 화면도 같은 점).
 *  - 이 탭에서 거절했거나 브라우저가 막아 두었으면 다시 조르지 않는다({ ok:false, reason:"denied" }).
 *  - fresh: 사람이 "다시 찾기"·"다시 해 보기"를 눌렀을 때만 — 기억을 건너뛰고 새로 묻는다.
 *  찾으면 시·군·구(경계) → 그 구의 동 경계 파일 하나 → 동. point 는 기기가 알려 준 그대로(새로 고친 뒤 기억을 다시 쓰면 약 100m 로 줄인 값). 서버로 보내지 않는다. */
export function findMyRegion(options: { fresh?: boolean } = {}): Promise<FindResult> {
  if (typeof window === "undefined" || !WEB_LOCATE_ENABLED) return Promise.resolve({ ok: false, reason: "off" });
  bootLoc();
  if (!("geolocation" in navigator)) { setLoc({ ...loc, status: "unsupported", key: null }); return Promise.resolve({ ok: false, reason: "unsupported" }); }
  if (inflight) return inflight;
  watchPermission();
  if (!options.fresh) {
    const saved = readHere();
    const region = saved?.mode === "found" ? findRegion(saved.key) : undefined;
    if (saved?.mode === "found" && region) {
      const reuse = (): FindResult => {
        if (loc.status !== "on" || loc.key !== region.key) setLoc({ status: "on", key: region.key, found: region.key, at: saved.at });
        return { ok: true, region, point: readHerePoint() ?? { lat: saved.lat, lng: saved.lng, acc: ROUND_M }, dong: saved.dong, near: saved.near };
      };
      // 30분 안 점을 다시 쓰기 전에 브라우저 허락을 본다: 그사이 막았으면(denied) 점을 지우고 묻는 길로(거절 흐름).
      // Permissions API 가 없는 브라우저는 그대로 다시 쓴다(묻다가 PERMISSION_DENIED 면 그때 지움).
      if (typeof navigator.permissions?.query !== "function") return Promise.resolve(reuse());
      inflight = permissionState().then((state) => {
        inflight = null;
        if (state !== "denied") return reuse();
        writeHere(null);
        return askNow();
      });
      return inflight;
    }
    if (saved?.mode === "denied") {
      setLoc({ ...loc, status: "denied", key: null });
      return Promise.resolve({ ok: false, reason: "denied" });
    }
  }
  return askNow();
}

// 브라우저 위치 허락이 "막음"으로 바뀌면(설정에서 끔) 이 탭의 점을 바로 지운다. 처음 누른 뒤에만 건다(누르기 전에는 아무것도 묻지 않음).
// change 이벤트를 모르는 브라우저는 누를 때 확인(findMyRegion)으로 충분.
let permissionWatched = false;
function watchPermission() {
  if (permissionWatched) return;
  permissionWatched = true;
  void Promise.resolve()
    .then(() => navigator.permissions?.query({ name: "geolocation" as PermissionName }))
    .then((status) => {
      status?.addEventListener?.("change", () => { if (status.state === "denied") forgetHerePoint(); });
    })
    .catch(() => { /* 모름: 누를 때 확인 */ });
}

/** 위치 허락이 막혔을 때: 이 탭의 점(loc:here)과 거기서 나온 지금 위치를 지운다. 내 동네는 그대로. */
function forgetHerePoint() {
  const saved = readHere();
  if (saved?.mode === "found") writeHere(null);
  if (loc.status === "on") setLoc({ ...loc, status: "denied", key: null });
  window.dispatchEvent(new Event(EVENT));
}

/** 이 안이면 더 기다리지 않는다(m). */
const GOOD_M = 15;
/** 더 정확한 답을 기다리는 시간. 그동안 온 것 가운데 가장 정확한 것을 쓴다. */
const BEST_MS = 8_000;
/** 아무 답도 없을 때 기다리는 끝. */
const LAST_MS = 15_000;

/** 지금 자리를 정밀하게 잰다. 첫 답이 넓으면(와이파이 · 기지국) 이어 받아 가장 정확한 것을 고른다. 옛 자리는 받지 않는다.
 *  - 이어 받기(watchPosition)는 첫 답이 넓거나, 허락이 이미 있는데 1초 안에 답이 없을 때만. 물음창이 떠 있는 동안은 시간을 세지 않는다.
 *  - 로봄 앱 안: 앱이 고른 답 하나로 끝낸다(앱이 스스로 여러 번 잰다). */
function measure(granted: boolean): Promise<GeolocationPosition | { code: number }> {
  const geo = navigator.geolocation;
  const inApp = "ReactNativeWebView" in window;
  const options = { enableHighAccuracy: true, maximumAge: 0, timeout: LAST_MS };
  return new Promise((done) => {
    let best: GeolocationPosition | null = null;
    let over = false;
    let late = false;
    let watch: number | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let soon: ReturnType<typeof setTimeout> | undefined;
    // 정확도를 모르는 답은 그대로 쓴다.
    const off = (p: GeolocationPosition) => (Number.isFinite(p.coords.accuracy) ? p.coords.accuracy : 0);
    const end = (error?: { code: number }) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearTimeout(soon);
      if (watch !== null) geo.clearWatch?.(watch);
      done(best ?? error ?? { code: 3 });
    };
    let failed: { code: number } | undefined;
    const count = () => { timer ??= setTimeout(() => { late = true; if (best || failed) end(failed); }, BEST_MS); };
    const take = (p: GeolocationPosition) => {
      if (over) return;
      if (!best || off(p) <= off(best)) best = p;
      if (inApp || late || off(best) <= GOOD_M) { end(); return; }
      count();
      more();
    };
    const more = () => {
      if (over || watch !== null || inApp || typeof geo.watchPosition !== "function") return;
      watch = -1; // 부르는 사이에 답이 와도 한 번만
      const id = geo.watchPosition(take, () => { /* 첫 물음(getCurrentPosition)의 답을 따른다 */ }, options);
      if (over) geo.clearWatch?.(id); else watch = id;
    };
    if (granted) { count(); soon = setTimeout(more, 1_000); }
    // 거절은 바로 끝. 잠깐 못 찾은 것(2)은 이어 받기를 기다리고, 시간이 다 됐으면(3) 그때까지의 가장 좋은 것.
    geo.getCurrentPosition(take, (error) => {
      if (error.code !== 2 || late || inApp || typeof geo.watchPosition !== "function") { end(error); return; }
      failed = error;
      count();
      more();
    }, options);
  });
}

function askNow(): Promise<FindResult> {
  const before = loc;
  setLoc({ ...loc, status: "asking" });
  inflight = permissionState().then(async (state): Promise<FindResult> => {
    if (state === "denied") return { ok: false, reason: "denied" };
    const found = await measure(state === "granted");
    if (!("coords" in found)) return { ok: false, reason: found.code === 1 ? "denied" : "error" }; // 1 = PERMISSION_DENIED
    const { latitude, longitude, accuracy } = found.coords;
    if (!inKorea(latitude, longitude)) return { ok: false, reason: "far" };
    const region = await regionFromPoint(latitude, longitude);
    if (!region) return { ok: false, reason: "error" };
    // 동: 스위치가 켜져 있을 때만 그 구의 동 경계 파일 하나(주소에는 동네 코드만). 꺼짐 · 파일 없음 = null — 구까지만.
    const dong = dongOn() ? await dongFromPoint(region.key, latitude, longitude) : null;
    const shapes = dongOn() ? peekDongShapes(region.key) : null;
    const near = shapes ? nearDongs(shapes, { lat: latitude, lng: longitude }, dong?.id ?? null, NEAR_DONGS) : [];
    return { ok: true, region, point: { lat: latitude, lng: longitude, ...(Number.isFinite(accuracy) ? { acc: accuracy } : {}) }, dong, near };
  }).then((result) => {
    inflight = null;
    if (result.ok) {
      const at = Date.now();
      exact = { ...result.point, at };
      writeHere({ mode: "found", key: result.region.key, ...roundPoint(result.point.lat, result.point.lng), at, dong: result.dong, near: result.near }, !(result.point.acc! > ROUND_M)); // 오차가 더 큰 점은 새로 고친 뒤 100m 인 척하지 않게 남기지 않는다
      writeLocRecord(null);
      setLoc({ status: "on", key: result.region.key, found: result.region.key, at });
      window.dispatchEvent(new Event(EVENT));
    } else if (result.reason === "denied") {
      writeHere({ mode: "denied", at: Date.now() });
      writeLocRecord({ mode: "denied", at: Date.now() });
      setLoc({ status: "denied", key: null, found: before.found, at: before.at });
    } else {
      // 못 찾음·나라 밖: 기억하지 않는다(다음에 누르면 다시 찾는다). 전에 찾은 동네가 켜져 있었으면 그대로 둔다.
      setLoc(before.status === "on" ? before : { ...before, status: result.reason, key: null });
    }
    return result;
  });
  return inflight;
}

// ── 처음 온 사람(§62-1 흐름 2): 스위치 켜짐 + 이 기기의 위치 약관 동의 + 브라우저 허락이 다 있으면 조용히 한 번 ──
let autoTried = false;
let autoMemory = 0;

function readAuto() {
  try { return Number(window.sessionStorage.getItem(AUTO_KEY)) || autoMemory; } catch { return autoMemory; }
}

/** 조용히 한 번 찾는다(물음창 없음). 이 탭에서 30분에 한 번 이하. 셋 다 있을 때만:
 *  ① 스위치 loc.auto 켜짐(기본 꺼짐) ② 이 기기에 지금 판 위치 약관 동의 기록 ③ 브라우저 위치 허락 "granted"(허락만으로는 아님).
 *  "위치 쓰지 않기"·거절 기록이 있으면 아무것도 하지 않는다. 조건이 모자라면 시도로 치지 않는다(스위치가 나중에 켜질 수 있음). */
export async function autoLocateOnce(now = Date.now()): Promise<FindResult | null> {
  if (typeof window === "undefined" || !WEB_LOCATE_ENABLED) return null;
  bootLoc();
  if (!dongOn() || !hasLocTerms()) return null;
  if (autoTried) return null;
  autoTried = true;
  if (loc.status !== "idle") return null;
  const last = readAuto();
  if (last && now - last < HERE_TTL_MS && now >= last) return null;
  if ((await permissionState()) !== "granted") return null;
  autoMemory = now;
  try { window.sessionStorage.setItem(AUTO_KEY, String(now)); } catch { /* 메모리에만 */ }
  return findMyRegion();
}

/** 예전 이름(설정·동네 칸): 사람이 눌러서 찾기. */
export function startLocating(manual?: boolean) {
  void manual; // 예전 인자(설정 화면). 이제는 늘 사람이 누를 때만 부른다.
  void findMyRegion();
}

/** 가입 › 프로필: 같은 창구를 쓴다. */
export async function locateRegionOnce(): Promise<{ ok: true; region: Region; dong: DongPick | null } | { ok: false; reason: "off" | "denied" | "far" | "error" | "unsupported" }> {
  const result = await findMyRegion();
  return result.ok ? { ok: true, region: result.region, dong: result.dong } : result;
}

/** "위치 쓰지 않기": 이 탭의 점·보기를 잊고, 다시 저절로 찾지 않는다. 지금 위치로 보던 동네는 내 동네가 없을 때만 내 동네로 남긴다. */
export function stopLocating(remember?: boolean) {
  void remember; // 예전 인자. 이제는 늘 기억한다.
  bootLoc();
  const keep = loc.status === "on" ? loc.key : null;
  const saved = readHere();
  const keepDong = keep && saved?.mode === "found" ? saved.dong : null;
  writeHere(null);
  writeView(null);
  writeLocRecord({ mode: "off", at: Date.now() });
  setLoc({ status: "off", key: null, found: loc.found, at: loc.at });
  if (keep && !findRegion(migrateRegionKey(readKey()))) writeHome(keep, keepDong);
  window.dispatchEvent(new Event(EVENT));
}

/** 사람이 다른 동네를 골랐다: 이 탭에서 잰 점을 잊는다(거절, 「쓰지 않기」 기록은 그대로). 그 동네를 보겠다는 뜻이라 지도와 거리는 그 동네 기준이 된다. */
export function dropHere() {
  bootLoc();
  if (loc.status !== "on") return;
  writeHere(null);
  setLoc({ status: "idle", key: null, found: loc.found, at: loc.at });
  window.dispatchEvent(new Event(EVENT));
}

/** 예전 이름: 다시 찾기(이 탭에 찾아 둔 게 있으면 묻지 않음). */
export function resumeLocation() {
  void findMyRegion();
}

function subscribeAndLocate(onChange: () => void) {
  const offRegion = subscribe(onChange);
  const offAuto = subscribeLocAuto(onChange); // 스위치가 켜지면 동이 보이기 시작
  window.addEventListener(LOC_EVENT, onChange);
  bootLoc(); // 기억한 상태만 읽는다. 위치는 묻지 않는다.
  return () => { offRegion(); offAuto(); window.removeEventListener(LOC_EVENT, onChange); };
}

/** 위치·동네 바뀜을 듣는다(lib/here.ts 가 씀). */
export function subscribeLocation(onChange: () => void) {
  return subscribeAndLocate(onChange);
}

// 로그아웃(S9 forgetThisBrowser)이 저장을 지운 뒤 쏘는 신호: 이 화면 메모리의 동네·위치도 처음으로.
const FORGET_EVENT = "robom:forget";
function forgetAll() {
  hereMemory = null;
  exact = null;
  memoryKey = null;
  memoryDong = undefined;
  viewMemory = "home";
  autoMemory = 0;
  permissionWatched = false; // 다음에 누르면 다시 건다
  forgetLocTerms();
  loc = { ...SERVER_LOC, status: loc.status === "unsupported" || !WEB_LOCATE_ENABLED ? loc.status : "idle" };
  window.dispatchEvent(new Event(LOC_EVENT));
  window.dispatchEvent(new Event(EVENT));
}

/** 지금 위치 상태(구독 없이 한 번 읽기). */
export function readLocation(): LocState {
  if (typeof window === "undefined") return SERVER_LOC;
  bootLoc();
  return loc;
}

/** 지금 위치 상태(동네 고르기 · 설정의 위치 칸). */
export function useLocation(): LocState {
  return useSyncExternalStore(subscribeAndLocate, () => { bootLoc(); return loc; }, () => SERVER_LOC);
}

/** 보이는 동네가 있는지(없으면 "전국"). */
export function useRegionChosen() {
  return useRegion().key !== NATION_KEY;
}

/** 회원의 가입 동네(이름 "부산 해운대구" 또는 열쇠)를, 이 브라우저에서 아직 내 동네가 없을 때만 내 동네로 쓴다. */
export function adoptRegion(labelOrKey: string | null | undefined) {
  if (!labelOrKey) return;
  try { if (window.localStorage.getItem(STORAGE_KEY) !== null) return; } catch { /* 저장이 막혀 있으면 이번 화면에서만 */ }
  if (memoryKey) return;
  const region = REGIONS.find((item) => item.key === migrateRegionKey(labelOrKey) || item.label === labelOrKey);
  if (region) { writeHome(region.key, null); window.dispatchEvent(new Event(EVENT)); }
}
