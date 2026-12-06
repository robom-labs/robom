"use client";
// 지도 한 장. 기본은 그려서 보여 주는 지도(KoreaMap)이고, 빌드할 때 NEXT_PUBLIC_NAVER_MAP_KEY_ID 가 있으면 네이버 지도로 바꿔 보여 준다.
// 네이버 지도를 부르는 때: 지도 상자가 화면에 들어왔을 때(IntersectionObserver) 한 번. 그 전에는 스크립트를 싣지 않는다.
// 스크립트가 안 오거나 열쇠 인증이 실패하면 아무 말 없이 그린 지도로 남는다. 열쇠는 저장소에 두지 않는다(빌드 환경 변수로만).
// 고를 수 있는 것: cluster(가까운 핀을 숫자 묶음으로, 누르면 당겨 보기), focus(이 점을 가운데로 — 내 동네), lines(코스 선).
import { useEffect, useRef, useState } from "react";
import { KoreaMap, type MapPadding, type MapPin } from "./KoreaMap";
import "./web-map.css";

export type { MapPadding, MapPin } from "./KoreaMap";

export const NAVER_KEY_ID = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ?? "";
const NAVER_SRC = "https://oapi.map.naver.com/openapi/v3/maps.js";

// ── 네이버 지도 JS v3 에서 쓰는 부분만 적은 타입 ──
type NaverLatLng = { readonly __latlng?: never };
type NaverBounds = { extend(point: NaverLatLng): NaverBounds };
type NaverPoint = { readonly __point?: never };
type NaverIcon = { content: string; anchor: NaverPoint };
export type { NaverMaps };
type NaverMarker = { setMap(map: NaverMapInstance | null): void; setIcon(icon: NaverIcon): void; setZIndex(z: number): void };
type NaverMapInstance = {
  fitBounds(bounds: NaverBounds, margin?: { top: number; right: number; bottom: number; left: number }): void;
  setCenter(center: NaverLatLng): void;
  setZoom(zoom: number): void;
  getZoom(): number;
  panTo(center: NaverLatLng): void;
  panBy(offset: NaverPoint): void;
  destroy(): void;
};
type NaverPolyline = { setMap(map: NaverMapInstance | null): void };
type NaverMaps = {
  Map: new (element: HTMLElement, options: { center: NaverLatLng; zoom: number; minZoom?: number; scaleControl?: boolean; mapDataControl?: boolean; logoControl?: boolean; zoomControl?: boolean }) => NaverMapInstance;
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  LatLngBounds: new (southWest: NaverLatLng, northEast: NaverLatLng) => NaverBounds;
  Point: new (x: number, y: number) => NaverPoint;
  Marker: new (options: { position: NaverLatLng; map: NaverMapInstance; title?: string; icon?: NaverIcon; zIndex?: number }) => NaverMarker;
  Polyline: new (options: { map: NaverMapInstance; path: NaverLatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: "round"; strokeLineJoin?: "round"; zIndex?: number }) => NaverPolyline;
  Event: { addListener(target: NaverMarker | NaverMapInstance, type: string, listener: () => void): unknown; removeListener(listener: unknown): void };
};

/** 지도에 그릴 선(코스 등). path 는 [위도, 경도] 순서. */
export type MapLine = { id: string; path: readonly (readonly [number, number])[]; color?: string };
/** 가운데에 둘 점(내 동네 등). zoom 은 네이버 지도 배율(기본 12, 동네 하나가 보이는 정도). */
export type MapFocus = { lat: number; lng: number; zoom?: number };

const CLUSTER_PREFIX = "cluster:";
/** 이 배율부터는 묶지 않고 핀을 다 보인다. */
const CLUSTER_UNTIL_ZOOM = 15;
/** 화면에서 이 거리(px) 안에 모인 핀을 하나로 묶는다. */
const CLUSTER_CELL_PX = 64;

/** 지금 배율에서 가까운 핀을 묶는다. 이미 묶음인 핀(count)과 고른 핀은 묶지 않는다. */
function clusterPins(pins: readonly MapPin[], zoom: number, keep: string | null | undefined) {
  if (zoom >= CLUSTER_UNTIL_ZOOM) return { shown: [...pins], groups: new Map<string, MapPin[]>() };
  const degPerPx = 360 / (256 * 2 ** zoom);
  const cell = CLUSTER_CELL_PX * degPerPx;
  const cells = new Map<string, MapPin[]>();
  const shown: MapPin[] = [];
  for (const pin of pins) {
    if (pin.count || pin.id === keep) { shown.push(pin); continue; }
    // 위도는 경도보다 화면에서 길게 보이므로(우리나라 위도) 칸을 조금 줄인다.
    const key = `${Math.floor(pin.lng / cell)}:${Math.floor(pin.lat / (cell * 0.8))}`;
    cells.set(key, [...(cells.get(key) ?? []), pin]);
  }
  const groups = new Map<string, MapPin[]>();
  for (const [key, items] of cells) {
    if (items.length === 1) { shown.push(items[0]); continue; }
    const id = `${CLUSTER_PREFIX}${key}`;
    groups.set(id, items);
    const lat = items.reduce((sum, item) => sum + item.lat, 0) / items.length;
    const lng = items.reduce((sum, item) => sum + item.lng, 0) / items.length;
    shown.push({ id, lat, lng, count: items.length, label: `${items.map((item) => item.label).slice(0, 3).join(", ")}${items.length > 3 ? " 등" : ""} ${items.length}곳` });
  }
  return { shown, groups };
}
declare global {
  interface Window {
    naver?: { maps?: NaverMaps };
    /** 네이버 지도가 열쇠 인증에 실패하면 부르는 함수(네이버가 정한 이름). */
    navermap_authFailure?: () => void;
  }
}

let naverLoading: Promise<NaverMaps> | null = null;
/** 열쇠 인증이 실패했는지. 실패하면 이 방문에서는 다시 부르지 않고, 떠 있는 지도도 그린 지도로 돌린다. */
let naverRefused = false;
/** 열쇠 인증 실패를 듣는 곳(네이버 지도를 쓰는 부품 모두 같은 하나: WebMap·RaceNaverMap·SpotMap·기록 지도). */
export const refusedListeners = new Set<() => void>();
/** 열쇠 인증 실패를 듣는다(다른 지도 부품이 그린 지도로 돌아갈 때). 돌려준 함수로 그만 듣는다. */
export function onNaverRefused(listener: () => void) { refusedListeners.add(listener); return () => { refusedListeners.delete(listener); }; }

/** 네이버 지도 스크립트를 한 번만 싣는다. 실패하면 reject → 그린 지도로 남는다. */
export function loadNaver(): Promise<NaverMaps> {
  if (naverRefused) return Promise.reject(new Error("naver map refused"));
  if (window.naver?.maps) return Promise.resolve(window.naver.maps);
  if (naverLoading) return naverLoading;
  naverLoading = new Promise<NaverMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { naverLoading = null; script.remove(); reject(new Error("naver map unavailable")); };
    const timer = window.setTimeout(fail, 12_000);
    // 인증 실패는 스크립트가 온 뒤에 알려질 수도 있어서, 이미 만든 지도에도 알린다.
    window.navermap_authFailure = () => { naverRefused = true; window.clearTimeout(timer); fail(); refusedListeners.forEach((listener) => listener()); };
    // 주소 찾기(geocoder)도 함께: 대회 상세가 출발 장소 이름으로 자리를 찾는다. 사이트 전체에서 이 로더 하나만 쓴다.
    script.src = `${NAVER_SRC}?ncpKeyId=${encodeURIComponent(NAVER_KEY_ID)}&submodules=geocoder`;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      const maps = window.naver?.maps;
      if (maps) resolve(maps); else fail();
    };
    script.onerror = () => { window.clearTimeout(timer); fail(); };
    document.head.append(script);
  });
  return naverLoading;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function markerIcon(maps: NaverMaps, pin: MapPin, on: boolean): NaverIcon {
  const cluster = Boolean(pin.count && pin.count > 1);
  const glyph = !cluster && pin.glyph ? pin.glyph : "";
  const size = on ? 30 : cluster ? 28 : glyph ? 24 : 16;
  const inner = cluster && !on ? String(pin.count) : glyph ? `<svg viewBox="0 0 24 24" width="${on ? 18 : 15}" height="${on ? 18 : 15}" aria-hidden="true"><path d="${escapeHtml(glyph)}"/></svg>` : "";
  const content = `<div class="wmap-marker${on ? " wmap-marker--on" : ""}${cluster ? " wmap-marker--count" : ""}${glyph ? " wmap-marker--glyph" : ""}" title="${escapeHtml(pin.label)}"${pin.color && !on ? ` style="background:${escapeHtml(pin.color)}"` : ""}>${inner}</div>`;
  return { content, anchor: new maps.Point(size / 2, size / 2) };
}

export function WebMap({ pins, selectedId, onSelect, sido, fit = "korea", label, className, names, padding, cluster = false, focus = null, lines }: {
  pins: readonly MapPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** 강조할 시·도 이름(그린 지도에서만 쓴다). */
  sido?: string | null;
  /** "korea" 전국, "pins" 핀이 모인 곳으로 당겨 보기 */
  fit?: "korea" | "pins";
  /** 지도가 무엇을 보여 주는지(화면 읽기용). */
  label: string;
  className?: string;
  names?: boolean;
  padding?: MapPadding;
  /** 네이버 지도에서 가까운 핀을 숫자 묶음으로 보인다(누르면 당겨 본다). */
  cluster?: boolean;
  /** 이 점을 가운데로 두고 시작한다(fit 대신). 그린 지도는 fit 을 따른다. */
  focus?: MapFocus | null;
  /** 네이버 지도 위에 그릴 선(코스). 그린 지도에는 그리지 않는다. */
  lines?: readonly MapLine[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const mapRef = useRef<NaverMapInstance | null>(null);
  const markersRef = useRef<Map<string, { marker: NaverMarker; pin: MapPin }>>(new Map());
  const [zoom, setZoom] = useState(7);
  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; });

  // 1) 열쇠가 있을 때만, 지도 상자가 화면에 들어오면 네이버 지도 스크립트를 부른다.
  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const onRefused = () => setBroken(true);
    refusedListeners.add(onRefused);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded); }).catch(() => { /* 그린 지도로 남는다 */ });
    }, { rootMargin: "120px" });
    observer.observe(node);
    return () => { alive = false; refusedListeners.delete(onRefused); observer.disconnect(); };
  }, []);

  // 2) 스크립트가 오면 지도를 만든다. 네이버 로고·저작권 표시는 끄지 않는다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!maps || !canvas || broken) return;
    const markers = markersRef.current;
    let idle: unknown = null;
    try {
      const map = new maps.Map(canvas, { center: new maps.LatLng(36.2, 127.9), zoom: 7, minZoom: 6, scaleControl: false, zoomControl: false });
      mapRef.current = map;
      // 지도가 멈출 때마다 배율을 기억한다(묶음 다시 계산). 같은 값이면 다시 그리지 않는다.
      idle = maps.Event.addListener(map, "idle", () => setZoom(map.getZoom()));
    } catch {
      // 지도를 만들지 못하면 그린 지도로 돌아간다(상태 바꾸기는 효과 밖에서).
      queueMicrotask(() => setBroken(true));
      return;
    }
    return () => {
      if (idle) maps.Event.removeListener(idle);
      markers.forEach(({ marker }) => marker.setMap(null));
      markers.clear();
      mapRef.current?.destroy();
      mapRef.current = null;
    };
  }, [maps, broken]);

  // 3) 핀·가운데가 바뀌면 보는 범위를 맞춘다.
  const padTop = padding?.top ?? 0;
  const padRight = padding?.right ?? 0;
  const padBottom = padding?.bottom ?? 0;
  const padLeft = padding?.left ?? 0;
  const focusLat = focus?.lat;
  const focusLng = focus?.lng;
  const focusZoom = focus?.zoom ?? 12;
  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map || broken) return;
    if (focusLat !== undefined && focusLng !== undefined) {
      map.setZoom(focusZoom);
      map.setCenter(new maps.LatLng(focusLat, focusLng));
    } else if (fit === "pins" && pins.length) {
      const lats = pins.map((pin) => pin.lat);
      const lngs = pins.map((pin) => pin.lng);
      // 한 점뿐이어도 너무 당겨지지 않게 조금 넓힌다(약 2km).
      const bounds = new maps.LatLngBounds(new maps.LatLng(Math.min(...lats) - 0.01, Math.min(...lngs) - 0.012), new maps.LatLng(Math.max(...lats) + 0.01, Math.max(...lngs) + 0.012));
      map.fitBounds(bounds, { top: padTop + 40, right: padRight + 40, bottom: padBottom + 40, left: padLeft + 40 });
    } else {
      map.fitBounds(new maps.LatLngBounds(new maps.LatLng(33.1, 125.0), new maps.LatLng(38.6, 130.0)), { top: padTop + 8, right: padRight + 8, bottom: padBottom + 8, left: padLeft + 8 });
    }
  }, [maps, broken, pins, fit, focusLat, focusLng, focusZoom, padTop, padRight, padBottom, padLeft]);

  // 4) 마커를 놓는다(묶음이면 숫자 핀, 누르면 그 묶음이 다 보이게 당긴다). 고른 핀은 묶지 않고 크게.
  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map || broken) return;
    const markers = markersRef.current;
    markers.forEach(({ marker }) => marker.setMap(null));
    markers.clear();
    const { shown, groups } = cluster ? clusterPins(pins, zoom, selectedId) : { shown: pins, groups: new Map<string, MapPin[]>() };
    for (const pin of shown) {
      const on = pin.id === selectedId;
      const marker = new maps.Marker({ position: new maps.LatLng(pin.lat, pin.lng), map, title: pin.label, icon: markerIcon(maps, pin, on), zIndex: on ? 200 : pin.count ?? 1 });
      const group = groups.get(pin.id);
      maps.Event.addListener(marker, "click", () => {
        if (!group) { onSelectRef.current?.(pin.id); return; }
        const lats = group.map((item) => item.lat);
        const lngs = group.map((item) => item.lng);
        map.fitBounds(new maps.LatLngBounds(new maps.LatLng(Math.min(...lats), Math.min(...lngs)), new maps.LatLng(Math.max(...lats), Math.max(...lngs))), { top: padTop + 60, right: padRight + 60, bottom: padBottom + 60, left: padLeft + 60 });
      });
      markers.set(pin.id, { marker, pin });
    }
  }, [maps, broken, pins, cluster, zoom, selectedId, padTop, padRight, padBottom, padLeft]);

  // 5) 핀을 고르면(목록에서 골라도) 그 핀이 보이게 지도를 옮긴다. 겹쳐 놓은 칸(padding)이 가리지 않는 쪽 가운데로.
  useEffect(() => {
    const map = mapRef.current;
    const pin = pins.find((item) => item.id === selectedId);
    if (!maps || !map || broken || !pin || pin.count) return;
    map.setCenter(new maps.LatLng(pin.lat, pin.lng));
    const dx = (padRight - padLeft) / 2;
    const dy = (padBottom - padTop) / 2;
    if (dx || dy) map.panBy(new maps.Point(dx, dy));
  }, [maps, broken, pins, selectedId, padTop, padRight, padBottom, padLeft]);

  // 6) 선(코스)을 그린다.
  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map || broken || !lines?.length) return;
    const drawn = lines.filter((line) => line.path.length > 1).flatMap((line) => [
      new maps.Polyline({ map, path: line.path.map(([lat, lng]) => new maps.LatLng(lat, lng)), strokeColor: "#ffffff", strokeWeight: 9, strokeOpacity: 0.9, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 50 }),
      new maps.Polyline({ map, path: line.path.map(([lat, lng]) => new maps.LatLng(lat, lng)), strokeColor: line.color ?? "#f35f46", strokeWeight: 5, strokeOpacity: 1, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 51 }),
    ]);
    return () => drawn.forEach((line) => line.setMap(null));
  }, [maps, broken, lines]);

  const useNaver = Boolean(maps) && !broken;
  return (
    <div ref={rootRef} className={`wmap${className ? ` ${className}` : ""}`} data-engine={useNaver ? "naver" : "drawn"}>
      {!useNaver && <KoreaMap pins={pins} selectedId={selectedId} onSelect={onSelect} sido={sido} fit={fit} label={label} names={names} padding={padding} />}
      {/* data-fitcheck-skip: 네이버 지도 안(타일·출처 링크)은 우리가 고칠 수 없어 글자 맞춤 검사에서 뺀다 */}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="wmap-canvas" role="region" data-fitcheck-skip aria-label={label} hidden={!useNaver} />}
    </div>
  );
}
