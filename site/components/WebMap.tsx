"use client";
// 지도 한 장. 기본은 그려서 보여 주는 지도(KoreaMap)이고, 빌드할 때 NEXT_PUBLIC_NAVER_MAP_KEY_ID 가 있으면 네이버 지도로 바꿔 보여 준다.
// 네이버 지도를 부르는 때: 지도 상자가 화면에 들어왔을 때(IntersectionObserver) 한 번. 그 전에는 스크립트를 싣지 않는다.
// 스크립트가 안 오거나 열쇠 인증이 실패하면 아무 말 없이 그린 지도로 남는다. 열쇠는 저장소에 두지 않는다(빌드 환경 변수로만).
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
  destroy(): void;
};
type NaverMaps = {
  Map: new (element: HTMLElement, options: { center: NaverLatLng; zoom: number; minZoom?: number; scaleControl?: boolean; mapDataControl?: boolean; logoControl?: boolean; zoomControl?: boolean }) => NaverMapInstance;
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  LatLngBounds: new (southWest: NaverLatLng, northEast: NaverLatLng) => NaverBounds;
  Point: new (x: number, y: number) => NaverPoint;
  Marker: new (options: { position: NaverLatLng; map: NaverMapInstance; title?: string; icon?: NaverIcon; zIndex?: number }) => NaverMarker;
  Event: { addListener(target: NaverMarker | NaverMapInstance, type: string, listener: () => void): unknown };
};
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
const refusedListeners = new Set<() => void>();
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
    script.src = `${NAVER_SRC}?ncpKeyId=${encodeURIComponent(NAVER_KEY_ID)}`;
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
  const size = on ? 30 : cluster ? 28 : 16;
  const content = `<div class="wmap-marker${on ? " wmap-marker--on" : ""}${cluster ? " wmap-marker--count" : ""}" title="${escapeHtml(pin.label)}"${pin.color && !on ? ` style="background:${escapeHtml(pin.color)}"` : ""}>${cluster && !on ? pin.count : ""}</div>`;
  return { content, anchor: new maps.Point(size / 2, size / 2) };
}

export function WebMap({ pins, selectedId, onSelect, sido, fit = "korea", label, className, names, padding }: {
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
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const mapRef = useRef<NaverMapInstance | null>(null);
  const markersRef = useRef<Map<string, { marker: NaverMarker; pin: MapPin }>>(new Map());
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedId);
  useEffect(() => { onSelectRef.current = onSelect; selectedRef.current = selectedId; });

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
    try {
      mapRef.current = new maps.Map(canvas, { center: new maps.LatLng(36.2, 127.9), zoom: 7, minZoom: 6, scaleControl: false, zoomControl: false });
    } catch {
      // 지도를 만들지 못하면 그린 지도로 돌아간다(상태 바꾸기는 효과 밖에서).
      queueMicrotask(() => setBroken(true));
      return;
    }
    return () => {
      markers.forEach(({ marker }) => marker.setMap(null));
      markers.clear();
      mapRef.current?.destroy();
      mapRef.current = null;
    };
  }, [maps, broken]);

  // 3) 핀이 바뀌면 마커를 다시 놓고 범위를 맞춘다.
  const padTop = padding?.top ?? 0;
  const padRight = padding?.right ?? 0;
  const padBottom = padding?.bottom ?? 0;
  const padLeft = padding?.left ?? 0;
  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map || broken) return;
    const markers = markersRef.current;
    markers.forEach(({ marker }) => marker.setMap(null));
    markers.clear();
    for (const pin of pins) {
      const on = pin.id === selectedRef.current;
      const marker = new maps.Marker({ position: new maps.LatLng(pin.lat, pin.lng), map, title: pin.label, icon: markerIcon(maps, pin, on), zIndex: on ? 200 : pin.count ?? 1 });
      maps.Event.addListener(marker, "click", () => onSelectRef.current?.(pin.id));
      markers.set(pin.id, { marker, pin });
    }
    if (fit === "pins" && pins.length) {
      const lats = pins.map((pin) => pin.lat);
      const lngs = pins.map((pin) => pin.lng);
      // 한 점뿐이어도 너무 당겨지지 않게 조금 넓힌다(약 2km).
      const bounds = new maps.LatLngBounds(new maps.LatLng(Math.min(...lats) - 0.01, Math.min(...lngs) - 0.012), new maps.LatLng(Math.max(...lats) + 0.01, Math.max(...lngs) + 0.012));
      map.fitBounds(bounds, { top: padTop + 40, right: padRight + 40, bottom: padBottom + 40, left: padLeft + 40 });
    } else {
      map.fitBounds(new maps.LatLngBounds(new maps.LatLng(33.1, 125.0), new maps.LatLng(38.6, 130.0)), { top: padTop + 8, right: padRight + 8, bottom: padBottom + 8, left: padLeft + 8 });
    }
  }, [maps, broken, pins, fit, padTop, padRight, padBottom, padLeft]);

  // 4) 고른 핀이 바뀌면 마커 모양만 바꾼다.
  useEffect(() => {
    if (!maps || broken) return;
    markersRef.current.forEach(({ marker, pin }) => {
      const on = pin.id === selectedId;
      marker.setIcon(markerIcon(maps, pin, on));
      marker.setZIndex(on ? 200 : pin.count ?? 1);
    });
  }, [maps, broken, selectedId, pins]);

  const useNaver = Boolean(maps) && !broken;
  return (
    <div ref={rootRef} className={`wmap${className ? ` ${className}` : ""}`} data-engine={useNaver ? "naver" : "drawn"}>
      {!useNaver && <KoreaMap pins={pins} selectedId={selectedId} onSelect={onSelect} sido={sido} fit={fit} label={label} names={names} padding={padding} />}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="wmap-canvas" role="region" aria-label={label} hidden={!useNaver} />}
    </div>
  );
}
