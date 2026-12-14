"use client";
// 지도 한 장. 기본은 그려서 보여 주는 지도(KoreaMap)이고, 빌드할 때 NEXT_PUBLIC_NAVER_MAP_KEY_ID 가 있으면 네이버 지도로 바꿔 보여 준다.
// 네이버 지도를 부르는 때: 지도 상자가 화면에 들어왔을 때(IntersectionObserver) 한 번. 그 전에는 스크립트를 싣지 않는다.
// 스크립트가 안 오거나 열쇠 인증이 실패하면 아무 말 없이 그린 지도로 남는다. 열쇠는 저장소에 두지 않는다(빌드 환경 변수로만).
//
// 진짜 네이버 지도처럼(MASTER_PLAN §15-19). 두 지도(네이버·그린 지도)가 같은 규칙으로 움직인다:
// - 배율 6~19, 끌기·두 번 눌러 확대·손가락 모으기, 우리 +/− 단추·축척 막대(components/map/ux.ts), 키보드 +/−·화살표.
// - wheel="direct"(지도가 주인공인 장소 화면): 휠 = 바로 확대. wheel="cooperative"(긴 쪽 안의 작은 지도, 기본): 휠은 쪽 스크롤,
//   ⌘/Ctrl+휠 또는 지도를 한 번 누른 뒤 확대, 그냥 굴리면 "⌘ + 스크롤로 확대" 1.5초.
// - lod(배율별 보기, components/map/lod.ts): 시·도 동그라미 → 묶음(종류 비율 테두리) → 핀 → 이름표(겹치면 숨김) → 코스 선·1km·편의 시설.
//   고른 핀은 묶지 않는다. 화면 안 핀만 그리고(지도가 멈출 때 idle 마다), 마커는 다시 쓴다.
// - layers: "지도에 더 보기" — 코스 선 · 자전거길(네이버 자전거 층) · 화장실 · 급수대 · 야간 조명, 지도 모양 일반·위성·지형.
//   멀리서 누른 층은 회색으로 막지 않고 그 층이 보이는 배율까지 당긴다.
// - lines: 코스 선. 선을 그리는 동안 선의 credit(OSM → "코스 © OpenStreetMap 기여자")을 지도 출처 줄에 적는다.
// - frame: 어디를 보일지(key 가 바뀔 때만 옮긴다), onView: 지도가 멈추면 자리·범위(목록 따라 바꾸기·주소 저장).
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";
import { preconnect } from "react-dom";
import { KoreaMap, sidoBubblePoint, type MapHandle, type MapPadding, type MapViewState } from "./KoreaMap";
import { AMENITIES, AMENITY_GLYPH, AMENITY_LABEL, type AmenityId } from "./map/glyphs";
import {
  BUBBLE_PREFIX, KOREA_BOUNDS, LAYERS, MAP_TYPES, boundsOf, meters, metersPerPx, spreadCounts, zoomToFit, kmTicks, layerZoomTarget, lodItems, mapMode, modeFeatures, placeLabels, ringGradient, textWidth, worldPx,
  type LabelBox, type LayerId, type LodItem, type MapBounds, type MapFrame, type MapLine, type MapPin, type MapTypeId, type MapView,
} from "./map/lod";
import { attachNaverUX, type WheelMode } from "./map/ux";
import { addFlowOverlay } from "./map/flow-overlay";
import { flowShape } from "@/lib/course-flow";
import "./web-map.css";

export type { MapHandle, MapPadding, MapViewState } from "./KoreaMap";
export type { MapFrame, MapLine, MapPin, MapView } from "./map/lod";
export type { WheelMode } from "./map/ux";

export const NAVER_KEY_ID = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ?? "";
const NAVER_SRC = "https://oapi.map.naver.com/openapi/v3/maps.js";

// ── 네이버 지도 JS v3 에서 쓰는 부분만 적은 타입 ──
type NaverLatLng = { lat(): number; lng(): number };
type NaverBounds = { extend(point: NaverLatLng): NaverBounds; getSW?(): NaverLatLng; getNE?(): NaverLatLng; getMin?(): { x: number; y: number }; getMax?(): { x: number; y: number } };
type NaverPoint = { readonly __point?: never };
type NaverIcon = { content: string; anchor: NaverPoint };
export type { NaverMaps };
type NaverMarker = { setMap(map: NaverMapInstance | null): void; setIcon(icon: NaverIcon): void; setZIndex(z: number): void; setPosition(position: NaverLatLng): void };
type NaverMapInstance = {
  fitBounds(bounds: NaverBounds, margin?: { top: number; right: number; bottom: number; left: number }): void;
  setCenter(center: NaverLatLng): void;
  setZoom(zoom: number, effect?: boolean): void;
  getZoom(): number;
  getCenter(): NaverLatLng;
  getBounds(): NaverBounds;
  panTo(center: NaverLatLng): void;
  panBy(offset: NaverPoint): void;
  setMapTypeId?(id: unknown): void;
  getProjection?(): { fromCoordToOffset?(coord: NaverLatLng): { x: number; y: number } };
  destroy(): void;
};
/** 네이버 지도의 지금 자리·범위(멈춤 알림과 누를 때 읽기가 같은 셈을 쓴다). */
function naverViewState(map: NaverMapInstance): MapViewState {
  const center = map.getCenter();
  const b = map.getBounds();
  const sw = b.getSW?.();
  const ne = b.getNE?.();
  const min = b.getMin?.();
  const max = b.getMax?.();
  const bounds: MapBounds = sw && ne ? [sw.lat(), sw.lng(), ne.lat(), ne.lng()] : min && max ? [min.y, min.x, max.y, max.x] : KOREA_BOUNDS;
  return { view: { lat: center.lat(), lng: center.lng(), zoom: map.getZoom() }, bounds };
}
type NaverPolyline = { setMap(map: NaverMapInstance | null): void };
type NaverLayer = { setMap(map: NaverMapInstance | null): void };
type NaverMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown> & { center: NaverLatLng; zoom: number }) => NaverMapInstance;
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  LatLngBounds: new (southWest: NaverLatLng, northEast: NaverLatLng) => NaverBounds;
  Point: new (x: number, y: number) => NaverPoint;
  Marker: new (options: { position: NaverLatLng; map: NaverMapInstance | null; title?: string; icon?: NaverIcon; zIndex?: number; clickable?: boolean }) => NaverMarker;
  Polyline: new (options: { map: NaverMapInstance; path: NaverLatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: "round"; strokeLineJoin?: "round"; zIndex?: number; clickable?: boolean }) => NaverPolyline;
  Event: { addListener(target: NaverMarker | NaverMapInstance, type: string, listener: () => void): unknown; removeListener(listener: unknown): void };
  BicycleLayer?: new () => NaverLayer;
  MapTypeId?: Record<string, unknown>;
};

/** 가운데에 둘 점(내 동네 등). zoom 은 네이버 지도 배율(기본 12, 동네 하나가 보이는 정도). */
export type MapFocus = { lat: number; lng: number; zoom?: number };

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
const pinSize = (item: LodItem, on: boolean, bold = false) => (bold ? (on ? 44 : item.glyph ? 34 : 20) : on ? 30 : item.glyph ? 24 : 16);
const ringSize = (item: LodItem) => (item.kind === "bubble" ? (item.count! > 99 ? 46 : 40) : item.count! > 99 ? 34 : 30);
const isGroup = (item: LodItem) => item.kind === "bubble" || item.kind === "cluster";

/** 마커 HTML. 크기 0 상자 가운데(0,0)가 그 자리이고, 핀·이름표·편의 시설 점은 그 둘레에 놓는다(anchor 0,0). */
function markerHtml(item: LodItem, on: boolean, name: boolean, dots: readonly AmenityId[], caption = true, bold = false) {
  if (isGroup(item)) {
    const d = ringSize(item);
    const ring = escapeHtml(ringGradient(item.mix ?? [{ color: item.color ?? "#1d3047", share: 1 }]));
    const under = caption && item.kind === "bubble" && item.caption ? `<em style="top:${d / 2 + 3}px">${escapeHtml(item.caption)}</em>` : "";
    return `<div class="wmap-o${item.kind === "bubble" ? " wmap-o--bubble" : ""}" title="${escapeHtml(item.label)}"><div class="wmap-ring" style="width:${d}px;height:${d}px;left:${-d / 2}px;top:${-d / 2}px;--ring:${ring}"><span>${item.count}</span></div>${under}</div>`;
  }
  const s = pinSize(item, on, bold);
  const g = bold ? (on ? 24 : 20) : on ? 18 : 15;
  const glyph = item.glyph ? `<svg viewBox="0 0 24 24" width="${g}" height="${g}" aria-hidden="true"><path d="${escapeHtml(item.glyph)}"/></svg>` : "";
  const label = name ? `<span class="wmap-name" style="top:${s / 2 + 3}px">${escapeHtml(item.label)}</span>` : "";
  const amen = dots.length ? `<span class="wmap-dots" style="left:${s / 2 + 3}px;top:${-s / 2}px">${dots.map((id) => `<i class="${id}" title="${AMENITY_LABEL[id]}"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="${AMENITY_GLYPH[id]}"/></svg></i>`).join("")}</span>` : "";
  const bg = item.color && !on ? ` style="background:${escapeHtml(item.color)};width:${s}px;height:${s}px;left:${-s / 2}px;top:${-s / 2}px"` : ` style="width:${s}px;height:${s}px;left:${-s / 2}px;top:${-s / 2}px"`;
  return `<div class="wmap-o${on ? " wmap-o--on" : ""}${bold ? " wmap-o--bold" : ""}" title="${escapeHtml(item.label)}"><div class="wmap-marker${on ? " wmap-marker--on" : ""}${glyph ? " wmap-marker--glyph" : ""}"${bg}>${glyph}</div>${label}${amen}</div>`;
}

/**
 * 전국 보기: 네이버 지도 배율은 정수라 fitBounds 는 한 단계 멀리(중국·일본까지) 잡힐 때가 많다 →
 * 전국이 맞는 배율을 반올림해(가장자리가 조금 잘려도 한반도가 크게) 한국 가운데에 둔다. 덮는 칸(padding)만큼 비켜 둔다.
 */
function showKorea(maps: NaverMaps, map: NaverMapInstance, host: HTMLElement, pad: { padTop: number; padRight: number; padBottom: number; padLeft: number }) {
  const rect = host.getBoundingClientRect();
  const zoom = Math.max(6, Math.round(zoomToFit(KOREA_BOUNDS, rect.width - pad.padLeft - pad.padRight - 8, rect.height - pad.padTop - pad.padBottom - 8)));
  map.setZoom(zoom);
  map.setCenter(new maps.LatLng((KOREA_BOUNDS[0] + KOREA_BOUNDS[2]) / 2, (KOREA_BOUNDS[1] + KOREA_BOUNDS[3]) / 2));
  const dx = (pad.padRight - pad.padLeft) / 2;
  const dy = (pad.padBottom - pad.padTop) / 2;
  if (dx || dy) map.panBy(new maps.Point(dx, dy));
}

const LAYER_COLOR: Record<LayerId, string> = { course: "#f35f46", bike: "#1fbf75", toilet: "#5c6b80", water: "#2c5bd6", light: "#a06b00" };
const ICON_LAYERS = "M12 3 3 8l9 5 9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5";

export function WebMap({
  pins, selectedId, onSelect, sido, fit = "korea", label, className, names, padding, cluster = false, lod: lodProp, focus = null, lines,
  wheel = "cooperative", layers = false, frame: frameProp, onView, onHome, bold = false, me = null, ref,
}: {
  pins: readonly MapPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** 강조할 시·도 이름(그린 지도에서만 쓴다). */
  sido?: string | null;
  /** "korea" 전국, "pins" 핀이 모인 곳으로 당겨 보기(frame 이 없을 때) */
  fit?: "korea" | "pins";
  /** 지도가 무엇을 보여 주는지(화면 읽기용). */
  label: string;
  className?: string;
  names?: boolean;
  padding?: MapPadding;
  /** 예전 이름(= lod). */
  cluster?: boolean;
  /** 배율별 보기: 시·도 동그라미 → 묶음 → 핀 → 이름표 → 코스 선(§15-19). */
  lod?: boolean;
  /** 이 점을 가운데로 두고 시작한다(fit 대신, frame 이 없을 때). */
  focus?: MapFocus | null;
  /** 지도 위에 그릴 선(코스). 고른 핀의 선은 늘, 나머지는 "코스 선" 층을 켜고 15배율부터. */
  lines?: readonly MapLine[];
  /** direct: 휠 = 바로 확대(지도가 주인공). cooperative(기본): 휠은 쪽 스크롤, ⌘/Ctrl+휠·누른 뒤 확대. */
  wheel?: WheelMode;
  /** "지도에 더 보기"(층·지도 모양) 단추를 둔다. */
  layers?: boolean;
  /** 어디를 보일지. key 가 바뀔 때만 옮긴다. */
  frame?: MapFrame;
  /** 지도가 멈추면 자리·범위를 알린다. */
  onView?: (state: MapViewState) => void;
  /** 있으면 "전국 보기" 단추. 누르면 전국으로 가고 부른다. */
  onHome?: () => void;
  /** 눈에 띄는 핀(러닝 코스 §54): 핀 34px·고른 핀 44px·흰 테 굵게·이름표는 13배율부터. 기본은 지금 모양 그대로. */
  bold?: boolean;
  /** 내 위치(파란 점). 브라우저 안에서만 받은 좌표 — 지도에 점만 찍고 어디에도 보내지 않는다. */
  me?: { lat: number; lng: number } | null;
  /** 지금 자리를 읽는 길(MapHandle): 누르는 순간 보이는 자리(네이버 지도·그린 지도 둘 다). */
  ref?: Ref<MapHandle>;
}) {
  const lod = lodProp ?? cluster;
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const mapRef = useRef<NaverMapInstance | null>(null);
  const [mapReady, setMapReady] = useState<NaverMapInstance | null>(null);
  const markersRef = useRef<Map<string, { marker: NaverMarker; html: string }>>(new Map());
  const poolRef = useRef<NaverMarker[]>([]);
  const markerIdRef = useRef(new Map<NaverMarker, string>());
  const [state, setState] = useState<MapViewState | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [on, setOn] = useState<readonly LayerId[]>([]);
  const [mapType, setMapType] = useState<MapTypeId>("normal");
  const [panelOpen, setPanelOpen] = useState(false);
  const onSelectRef = useRef(onSelect);
  const onViewRef = useRef(onView);
  const onHomeRef = useRef(onHome);
  useEffect(() => { onSelectRef.current = onSelect; onViewRef.current = onView; onHomeRef.current = onHome; });

  const padTop = padding?.top ?? 0;
  const padRight = padding?.right ?? 0;
  const padBottom = padding?.bottom ?? 0;
  const padLeft = padding?.left ?? 0;

  // ── 어디를 보일지: frame(부르는 쪽) > 층 누르면 당기기 > focus/fit ──
  const focusLat = focus?.lat;
  const focusLng = focus?.lng;
  const focusZoom = focus?.zoom ?? 12;
  const pinKey = fit === "pins" ? pins.map((pin) => pin.id).join(",") : "";
  // fit="pins" 는 코스 선 전체도 범위에 넣는다(핀만 맞추면 선이 지도 밖으로 나감 — 2-1 B-4). 선이 있으면 짧은 트랙도 보이게 16배율까지.
  const fitLines = fit === "pins" ? (lines ?? []).filter((line) => line.path.length > 1) : [];
  const lineKey = fitLines.map((line) => `${line.id}:${line.path.length}`).join(",");
  const baseFrame = useMemo<MapFrame>(() => {
    if (frameProp) return frameProp;
    if (focusLat !== undefined && focusLng !== undefined) return { key: `focus:${focusLat},${focusLng},${focusZoom}`, view: { lat: focusLat, lng: focusLng, zoom: focusZoom } };
    if (fit === "pins" && pins.length) {
      if (!fitLines.length) return { key: `pins:${pinKey}`, bounds: boundsOf(pins) ?? KOREA_BOUNDS, maxZoom: 14 };
      const points = [...pins, ...fitLines.flatMap((line) => line.path.map(([lat, lng]) => ({ lat, lng })))];
      return { key: `pins:${pinKey}|${lineKey}`, bounds: boundsOf(points, 0.0015) ?? KOREA_BOUNDS, maxZoom: 16 };
    }
    return { key: "korea", korea: true };
    // pinKey · lineKey 로 핀·선이 바뀐 때를 안다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameProp, focusLat, focusLng, focusZoom, fit, pinKey, lineKey]);
  const [jump, setJump] = useState<{ base: string; frame: MapFrame } | null>(null);
  const frame = jump && jump.base === baseFrame.key ? jump.frame : baseFrame;

  // 0) 열쇠가 있는 빌드는 네이버 지도 스크립트·지도 조각 주소에 미리 연결만 해 둔다(받지는 않음 — 받는 것은 아래 1)처럼 보일 때).
  //    연결(DNS·TLS)이 지도보다 먼저 끝나 있어 휴대폰 첫 화면 지도가 덜 늦다(대개편 6+7 1단계). 조각 그림은 crossorigin 으로 온다.
  if (NAVER_KEY_ID) {
    preconnect("https://oapi.map.naver.com");
    preconnect("https://nrbe.pstatic.net", { crossOrigin: "anonymous" });
  }
  // 1) 열쇠가 있을 때만, 지도 상자가 화면에 들어오면 네이버 지도 스크립트를 부른다.
  // 지도 여백(고른 장소 칸 자리). 지도를 만드는 효과보다 먼저 두어야 그 안에서 읽을 수 있다(react-hooks 규칙).
  const padRef = useRef({ padTop, padRight, padBottom, padLeft });
  useEffect(() => { padRef.current = { padTop, padRight, padBottom, padLeft }; });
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

  // 2) 스크립트가 오면 지도를 만든다. 네이버 로고·저작권 표시는 끄지 않는다. 공통 움직임(단추·휠·키보드)을 붙인다.
  const uxRef = useRef<ReturnType<typeof attachNaverUX> | null>(null);
  /** 지금 자리·범위를 알린다(네이버 지도는 처음 코드로 옮긴 뒤에는 idle 을 안 낼 때가 있어 직접 부른다). */
  const reportRef = useRef<(() => void) | null>(null);
  const hasHome = Boolean(onHome);
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = rootRef.current;
    if (!maps || !canvas || !host || broken) return;
    const markers = markersRef.current;
    const pool = poolRef.current;
    let idle: unknown = null;
    let map: NaverMapInstance;
    try {
      map = new maps.Map(canvas, { center: new maps.LatLng(36.2, 127.9), zoom: 7, minZoom: 6, maxZoom: 19, scaleControl: false, zoomControl: false, mapDataControl: true });
    } catch {
      // 지도를 만들지 못하면 그린 지도로 돌아간다(상태 바꾸기는 효과 밖에서).
      queueMicrotask(() => setBroken(true));
      return;
    }
    mapRef.current = map;
    const ux = attachNaverUX(maps, map, host, {
      wheel,
      inset: {},
      home: hasHome ? () => { showKorea(maps, map, host, padRef.current); onHomeRef.current?.(); window.setTimeout(() => reportRef.current?.(), 400); } : undefined,
    });
    uxRef.current = ux;
    // 지도가 멈출 때마다 배율·범위를 기억한다(화면 안 핀만 다시 그림, 목록·주소 갱신).
    const report = () => {
      const next = naverViewState(map);
      setState(next);
      onViewRef.current?.(next);
    };
    idle = maps.Event.addListener(map, "idle", report);
    reportRef.current = report;
    setMapReady(map);
    return () => {
      if (idle) maps.Event.removeListener(idle);
      reportRef.current = null;
      ux.destroy();
      uxRef.current = null;
      markers.forEach(({ marker }) => marker.setMap(null));
      markers.clear();
      pool.length = 0;
      map.destroy();
      mapRef.current = null;
      setMapReady(null);
    };
  }, [maps, broken, wheel, hasHome]);
  useEffect(() => { uxRef.current?.setInset({ top: padTop, right: padRight, bottom: padBottom, left: padLeft }); }, [mapReady, padTop, padRight, padBottom, padLeft]);

  // 3) frame key 가 바뀌면 그 자리로 옮긴다(걸러도·칸이 열려도 다시 맞추지 않는다).
  const frameRef = useRef(frame);
  useEffect(() => { frameRef.current = frame; });
  useEffect(() => {
    const map = mapReady;
    if (!maps || !map) return;
    const current = frameRef.current;
    const pad = padRef.current;
    // 옮긴 뒤 자리·범위를 알린다(목록·주소·배율별 보기가 바로 따라오게).
    const timer = window.setTimeout(() => reportRef.current?.(), 350);
    if (current.view) {
      // 정한 자리는 지도 가운데 그대로(주소에 저장한 자리가 새로고침마다 밀리지 않게).
      map.setZoom(current.view.zoom);
      map.setCenter(new maps.LatLng(current.view.lat, current.view.lng));
      return () => window.clearTimeout(timer);
    }
    if (current.korea || !current.bounds) { if (rootRef.current) showKorea(maps, map, rootRef.current, pad); return () => window.clearTimeout(timer); }
    const [s, w, n, e] = current.bounds;
    const edge = 40;
    map.fitBounds(new maps.LatLngBounds(new maps.LatLng(s, w), new maps.LatLng(n, e)), { top: pad.padTop + edge, right: pad.padRight + edge, bottom: pad.padBottom + edge, left: pad.padLeft + edge });
    if (!current.korea && current.maxZoom && map.getZoom() > current.maxZoom) map.setZoom(current.maxZoom);
    return () => window.clearTimeout(timer);
  }, [maps, mapReady, frame.key]);

  // 4) 마커: 배율별 보기 → 화면 안 것만 → 이름표 겹침 숨김 → 바뀐 것만 고쳐 쓰고(setIcon) 남는 마커는 모아 두었다 다시 쓴다.
  const zoom = state?.view.zoom ?? 7;
  const mode = mapMode(zoom);
  const features = modeFeatures(mode);
  const amenOn = useMemo(() => AMENITIES.filter((id) => on.includes(id)), [on]);
  const naverItems = useMemo(() => {
    if (!mapReady) return [];
    return lodItems(pins, zoom, { lod, keep: selectedId, bounds: state?.bounds ?? null, pointOf: sidoBubblePoint });
  }, [mapReady, pins, zoom, lod, selectedId, state]);
  const groupsRef = useRef(new Map<string, MapPin[]>());
  useEffect(() => {
    const map = mapReady;
    if (!maps || !map || Array.isArray(naverItems)) return;
    const { groups } = naverItems;
    groupsRef.current = groups;
    // 숫자 핀끼리 겹치면 조금씩 벌린다(수도권·충청권처럼 붙어 있는 시·도).
    const items = spreadCounts(naverItems.items, Math.round(zoom), (item) => (isGroup(item) ? ringSize(item) / 2 : pinSize(item, item.id === selectedId, bold) / 2));
    // 이름표: 15배율~ 다(겹치면 덜 중요한 것 숨김), 그 전에는 고른 것·마우스 올린 것만.
    const z = Math.round(zoom);
    const keep = [selectedId, hoverId].filter((id): id is string => Boolean(id));
    let named = new Set<string>(keep);
    if (lod && (features.names === "all" || (bold && mode === "pins"))) {
      const boxes: LabelBox[] = [];
      const blocked: LabelBox[] = [];
      for (const item of items) {
        if (isGroup(item)) continue;
        const [x, y] = worldPx(item.lat, item.lng, z);
        const s = pinSize(item, item.id === selectedId, bold) / 2;
        const w = textWidth(item.label, bold ? 13.5 : 12.5) + 14;
        blocked.push({ id: item.id, x0: x - s, y0: y - s, x1: x + s, y1: y + s });
        boxes.push({ id: item.id, x0: x - w / 2, y0: y + s + 3, x1: x + w / 2, y1: y + s + 23, rank: item.rank });
      }
      named = placeLabels(boxes, keep, blocked);
    } else if (!lod) {
      named = new Set(keep);
    }
    // 시·도 동그라미 아래 이름: 다른 동그라미나 이름과 겹치면 숨긴다(숫자는 늘 보임, 이름은 마우스 올리면 title).
    const circles: LabelBox[] = [];
    const captionBoxes: LabelBox[] = [];
    for (const item of items) {
      if (!isGroup(item)) continue;
      const [x, y] = worldPx(item.lat, item.lng, z);
      const r = ringSize(item) / 2;
      circles.push({ id: item.id, x0: x - r, y0: y - r, x1: x + r, y1: y + r });
      if (item.kind === "bubble" && item.caption) {
        const w = textWidth(item.caption, 12.5) + 12;
        captionBoxes.push({ id: item.id, x0: x - w / 2, y0: y + r + 3, x1: x + w / 2, y1: y + r + 21, rank: item.count });
      }
    }
    const captioned = placeLabels(captionBoxes, [], circles);
    const markers = markersRef.current;
    const seen = new Set<string>();
    for (const item of items) {
      const isOn = item.id === selectedId;
      const dots = features.amenities && item.amenities ? amenOn.filter((id) => item.amenities?.[id]) : [];
      const html = markerHtml(item, isOn, named.has(item.id) && !isGroup(item), dots, captioned.has(item.id), bold);
      const position = new maps.LatLng(item.lat, item.lng);
      const zIndex = isOn ? 300 : isGroup(item) ? 100 + Math.min(item.count ?? 0, 99) : named.has(item.id) ? 60 + (item.rank ?? 0) : 50;
      seen.add(item.id);
      const entry = markers.get(item.id);
      if (entry) {
        if (entry.html !== html) { entry.marker.setIcon({ content: html, anchor: new maps.Point(0, 0) }); entry.html = html; }
        entry.marker.setPosition(position);
        entry.marker.setZIndex(zIndex);
        continue;
      }
      let marker = poolRef.current.pop();
      if (marker) {
        marker.setPosition(position);
        marker.setIcon({ content: html, anchor: new maps.Point(0, 0) });
        marker.setZIndex(zIndex);
        marker.setMap(map);
      } else {
        const made = new maps.Marker({ position, map, icon: { content: html, anchor: new maps.Point(0, 0) }, zIndex });
        marker = made;
        maps.Event.addListener(made, "click", () => {
          const id = markerIdRef.current.get(made);
          if (!id) return;
          const group = groupsRef.current.get(id);
          if (!group) { onSelectRef.current?.(id); return; }
          const b = boundsOf(group, 0.004) ?? KOREA_BOUNDS;
          const pad = padRef.current;
          map.fitBounds(new maps.LatLngBounds(new maps.LatLng(b[0], b[1]), new maps.LatLng(b[2], b[3])), { top: pad.padTop + 60, right: pad.padRight + 60, bottom: pad.padBottom + 60, left: pad.padLeft + 60 });
          // 시·도 동그라미는 적어도 묶음이 풀리는 배율까지(9), 묶음은 한 단계 더 가까이.
          if (id.startsWith(BUBBLE_PREFIX) && map.getZoom() < 9) map.setZoom(9);
          window.setTimeout(() => reportRef.current?.(), 400);
        });
        maps.Event.addListener(made, "mouseover", () => { const id = markerIdRef.current.get(made); if (id) setHoverId(id); });
        maps.Event.addListener(made, "mouseout", () => { const id = markerIdRef.current.get(made); setHoverId((prev) => (prev === id ? null : prev)); });
      }
      markerIdRef.current.set(marker, item.id);
      markers.set(item.id, { marker, html });
    }
    for (const [id, entry] of markers) {
      if (seen.has(id)) continue;
      entry.marker.setMap(null);
      markerIdRef.current.delete(entry.marker);
      poolRef.current.push(entry.marker);
      markers.delete(id);
    }
  }, [maps, mapReady, naverItems, selectedId, hoverId, lod, zoom, features.names, features.amenities, amenOn, bold, mode]);

  // 4-1) 내 위치: 파란 점 + 연한 원(핀보다 아래, 누를 수 없음).
  const meLat = me?.lat;
  const meLng = me?.lng;
  useEffect(() => {
    const map = mapReady;
    if (!maps || !map || meLat === undefined || meLng === undefined) return;
    const marker = new maps.Marker({ map, position: new maps.LatLng(meLat, meLng), clickable: false, zIndex: 30, title: "내 위치", icon: { content: `<div class="wmap-me" title="내 위치"><i></i></div>`, anchor: new maps.Point(0, 0) } });
    return () => marker.setMap(null);
  }, [maps, mapReady, meLat, meLng]);

  // 5) 핀을 고르면(목록에서 골라도) 그 핀이 보이게 지도를 옮긴다. 이미 보이면 그대로(겹쳐 놓은 칸(padding) 밑이면 옮김).
  useEffect(() => {
    const map = mapReady;
    const pin = pins.find((item) => item.id === selectedId);
    if (!maps || !map || !pin || pin.count) return;
    const pad = padRef.current;
    const offset = map.getProjection?.()?.fromCoordToOffset?.(new maps.LatLng(pin.lat, pin.lng));
    const box = rootRef.current?.getBoundingClientRect();
    if (offset && box && offset.x >= pad.padLeft + 24 && offset.x <= box.width - pad.padRight - 24 && offset.y >= pad.padTop + 40 && offset.y <= box.height - pad.padBottom - 24) return;
    map.setCenter(new maps.LatLng(pin.lat, pin.lng));
    const dx = (pad.padRight - pad.padLeft) / 2;
    const dy = (pad.padBottom - pad.padTop) / 2;
    if (dx || dy) map.panBy(new maps.Point(dx, dy));
    // 핀 목록이 바뀐 때가 아니라 고른 핀이 바뀐 때만 옮긴다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps, mapReady, selectedId]);

  // 6) 선(코스): 고른 장소의 선은 늘, 나머지는 "코스 선" 층을 켜고 15배율부터. 17배율부터 굵게 + 1km 표시, 15배율부터 출발점.
  const selectedPin = pins.find((item) => item.id === selectedId);
  const selectedLat = selectedPin?.lat;
  const selectedLng = selectedPin?.lng;
  const selectedPoint = useMemo(() => (selectedLat === undefined || selectedLng === undefined ? null : { lat: selectedLat, lng: selectedLng }), [selectedLat, selectedLng]);
  const shownLines = useMemo(() => {
    const all = (lines ?? []).filter((line) => line.path.length > 1);
    if (!layers) return all;
    return all.filter((line) => line.id === selectedId || (line.faint && line.id.split("~")[0] === selectedId) || (on.includes("course") && features.lines));
  }, [lines, layers, selectedId, on, features.lines]);
  useEffect(() => {
    const map = mapReady;
    if (!maps || !map || !shownLines.length) return;
    // 선 모양은 보드 PcPlaces 그대로: 고른 장소 = 산호색 번짐(26%) + 흰 테두리 + 산호색 선, 다른 장소(코스 선 층) = 흰 테두리 + 옅은 산호색 가는 선.
    // 네이버 지도 바탕(길·물·공원 색) 위에서 읽히도록 흰 테두리를 늘 깐다. 17배율부터 한 단계 굵게.
    const deep = features.thickLines;
    const drawn: { setMap(map: NaverMapInstance | null): void }[] = [];
    // 다른 장소 선을 먼저, 고른 장소 선을 맨 위에.
    const ordered = [...shownLines].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId));
    for (const line of ordered) {
      const path = line.path.map(([lat, lng]) => new maps.LatLng(lat, lng));
      const color = line.color ?? "#f35f46";
      const on = line.id === selectedId || !layers;
      const stroke = (strokeColor: string, strokeWeight: number, strokeOpacity: number, zIndex: number) =>
        new maps.Polyline({ map, path, strokeColor, strokeWeight, strokeOpacity, strokeLineCap: "round", strokeLineJoin: "round", zIndex, clickable: false });
      if (line.faint) {
        // 자료로만 있는 선(검수 전): 얇고 옅게. 달리는 차례가 없어 출발 · 1km 표시를 두지 않는다.
        const mine = line.id.split("~")[0] === selectedId;
        const weight = deep ? 4 : 3;
        drawn.push(stroke("#ffffff", weight + 2, mine ? 0.9 : 0.6, mine ? 38 : 34), stroke(color, weight, mine ? 0.85 : 0.5, mine ? 39 : 35));
        continue;
      }
      if (on) {
        const weight = deep ? (bold ? 8 : 7) : bold ? 6 : 5;
        drawn.push(stroke(color, weight + 12, 0.26, 40));
        // 달리는 방향이 있는 선(v2 ⑯-5): 흰 테두리 · 선 · 흐르는 화살표 · ▶ · 깃발 · ↩ 를 덧그림 하나로. 못 만들면 폴리라인.
        const flow = line.direction ? addFlowOverlay(maps, map, [{ shape: flowShape({ line: line.path, direction: line.direction, turnarounds: line.turnarounds, laps: line.laps }), options: { width: Math.max(weight, 7), color } }]) : null;
        if (flow) drawn.push(flow);
        else drawn.push(stroke("#ffffff", weight + 4, 1, 41), stroke(color, weight, 1, 42));
      } else {
        const weight = deep ? 4 : 3;
        drawn.push(stroke("#ffffff", weight + 3, 0.8, 36), stroke(color, weight, 0.7, 37));
      }
      // 출발 알약은 출발점 가운데에. 고른 핀 바로 밑이면(28px 안) 오른쪽으로 비켜 핀에 가리지 않게.
      const pin = line.id === selectedId ? selectedPoint : null;
      const under = pin && meters([pin.lat, pin.lng], line.path[0]) / metersPerPx(pin.lat, zoom) < 28;
      if (features.start && !(line.direction && on)) drawn.push(new maps.Marker({ map, position: path[0], clickable: false, zIndex: on ? 46 : 45, icon: { content: `<div class="wmap-start">출발</div>`, anchor: new maps.Point(under ? -18 : 22, 12) } }));
      if (features.kmTicks && on) for (const mark of kmTicks(line.path)) drawn.push(new maps.Marker({ map, position: new maps.LatLng(mark.at[0], mark.at[1]), clickable: false, zIndex: 44, title: `${mark.km}km`, icon: { content: `<div class="wmap-km">${mark.km}</div>`, anchor: new maps.Point(12, 12) } }));
    }
    return () => drawn.forEach((item) => item.setMap(null));
  }, [maps, mapReady, shownLines, selectedId, selectedPoint, zoom, layers, features.thickLines, features.start, features.kmTicks, bold]);

  // 7) 자전거길(네이버 자전거 지도 층)과 지도 모양(일반·위성·지형).
  const bikeOn = on.includes("bike");
  useEffect(() => {
    const map = mapReady;
    if (!maps || !map || !bikeOn || !maps.BicycleLayer) return;
    const layer = new maps.BicycleLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [maps, mapReady, bikeOn]);
  useEffect(() => {
    const map = mapReady;
    if (!maps?.MapTypeId || !map?.setMapTypeId) return;
    const ids = maps.MapTypeId;
    // 위성은 길 이름이 함께 보이는 HYBRID(달릴 길을 찾기 쉽게).
    map.setMapTypeId(mapType === "satellite" ? ids.HYBRID ?? ids.SATELLITE : mapType === "terrain" ? ids.TERRAIN : ids.NORMAL);
  }, [maps, mapReady, mapType]);

  // ── 지도에 더 보기: 누르면 켜고, 멀리서 누르면 그 층이 보이는 배율까지 당긴다 ──
  // 누른 때의 최신 자리·frame 을 쓴다(지도가 막 움직인 직후에 눌러도 맞게).
  const latestRef = useRef({ state, baseKey: baseFrame.key });
  useEffect(() => { latestRef.current = { state, baseKey: baseFrame.key }; });
  const jumpTo = useCallback((id: LayerId, viewNow: MapView) => {
    const want = layerZoomTarget(id, viewNow.zoom);
    if (want === null) return;
    // 가운데: 고른 장소, 없으면 지금 가운데에서 가장 가까운 장소(빈 산·바다로 당기지 않게).
    const near = pins.filter((item) => !item.count).reduce<MapPin | null>((best, item) => {
      const d = (item.lat - viewNow.lat) ** 2 + ((item.lng - viewNow.lng) * 0.8) ** 2;
      return !best || d < (best.lat - viewNow.lat) ** 2 + ((best.lng - viewNow.lng) * 0.8) ** 2 ? item : best;
    }, null);
    const center = pins.find((item) => item.id === selectedId) ?? near ?? viewNow;
    setJump({ base: latestRef.current.baseKey, frame: { key: `layer:${id}:${Date.now()}`, view: { lat: center.lat, lng: center.lng, zoom: want } } });
  }, [pins, selectedId]);
  // 지도가 아직 멈추지 않아 자리를 모를 때 누르면, 멈춘 뒤에 당긴다.
  const [pendingLayer, setPendingLayer] = useState<LayerId | null>(null);
  const toggleLayer = useCallback((id: LayerId) => {
    const turningOn = !on.includes(id);
    setOn((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    if (!turningOn) return;
    const viewNow = latestRef.current.state?.view;
    if (viewNow) jumpTo(id, viewNow); else setPendingLayer(id);
  }, [on, jumpTo]);
  useEffect(() => {
    if (!pendingLayer || !state) return;
    // 효과 안에서 바로 상태를 바꾸지 않고 다음 차례에(연쇄 렌더 막기, react-hooks 규칙)
    const timer = window.setTimeout(() => { jumpTo(pendingLayer, state.view); setPendingLayer(null); }, 0);
    return () => window.clearTimeout(timer);
  }, [pendingLayer, state, jumpTo]);

  // 선을 그리고 있을 때만 그 선의 출처(OSM 코스 선 → "코스 © OpenStreetMap 기여자")를 지도 출처 줄에 더한다.
  const lineCredits = useMemo(() => [...new Set(shownLines.flatMap((line) => (line.credit ? [line.credit] : [])))], [shownLines]);

  const onDrawnView = useCallback((next: MapViewState) => { setState(next); onViewRef.current?.(next); }, []);
  // 누르는 순간 지금 자리: 네이버 지도면 지도에서 바로(getCenter·getBounds·getZoom), 아니면 그린 지도에게.
  const drawnRef = useRef<MapHandle>(null);
  useImperativeHandle(ref, () => ({
    view: () => (mapRef.current ? naverViewState(mapRef.current) : drawnRef.current?.view() ?? null),
  }), []);

  const useNaver = Boolean(maps) && !broken;
  const counts = useMemo(() => ({
    course: (lines ?? []).filter((line) => line.path.length > 1).length,
    toilet: pins.filter((pin) => pin.amenities?.toilet).length,
    water: pins.filter((pin) => pin.amenities?.water).length,
    light: pins.filter((pin) => pin.amenities?.light).length,
  }), [lines, pins]);
  // 켠 층 가운데 아직 보일 자료가 없는 것을 한 줄로(지어내지 않는다).
  const notes = on.flatMap((id) => {
    if (id === "bike") return useNaver ? [] : ["자전거길 · 네이버 지도에서"];
    const n = counts[id];
    if (n) return [];
    return [`${id === "course" ? "코스 선" : AMENITY_LABEL[id]} · 확인한 자료 준비 중`];
  });
  const style = { "--mx-top": `${padTop}px`, "--mx-right": `${padRight}px`, "--mx-bottom": `${padBottom}px`, "--mx-left": `${padLeft}px` } as CSSProperties;

  return (
    <div ref={rootRef} className={`wmap${className ? ` ${className}` : ""}`} data-engine={useNaver ? "naver" : "drawn"} data-layers={layers || undefined} data-zoom={state ? state.view.zoom.toFixed(2) : undefined} data-mode={state ? mode : undefined} style={style}>
      {!useNaver && (
        <KoreaMap
          pins={pins} selectedId={selectedId} onSelect={onSelect} sido={sido} fit={fit} label={label} names={names} padding={padding}
          frame={frame} lod={lod} wheel={wheel} lines={shownLines} amenities={amenOn} onView={onDrawnView} onHome={onHome} credits={lineCredits} ref={drawnRef}
        />
      )}
      {/* data-fitcheck-skip: 네이버 지도 안(타일·출처 링크)은 우리가 고칠 수 없어 글자 맞춤 검사에서 뺀다. 우리 단추·지도에 더 보기는 이 밖에 둔다. */}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="wmap-canvas" role="region" data-fitcheck-skip aria-label={label} hidden={!useNaver} />}
      {/* 네이버 지도 위 선 출처: 네이버 로고·저작권(왼쪽 아래) 반대편 오른쪽 아래 띠에, 우리 글이라 검사 대상(12px). 그린 지도는 KoreaMap 출처 줄에 붙인다. */}
      {useNaver && lineCredits.length > 0 && <p className="wmap-credit">{lineCredits.join(" · ")}</p>}
      {layers && (
        <div className="mapux-layers">
          <button type="button" className="mapux-layers-toggle" aria-expanded={panelOpen} aria-controls="mapux-layers-panel" onClick={() => setPanelOpen((open) => !open)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={ICON_LAYERS} /></svg>
            지도에 더 보기{on.length > 0 && <b>{on.length}</b>}
          </button>
          <div className="mapux-layers-panel" id="mapux-layers-panel" hidden={!panelOpen}>
            <h3>지도에 더 보기</h3>
            <ul className="mapux-layers-list">
              {LAYERS.map((layer) => (
                <li key={layer.id}>
                  <button type="button" className="mapux-layer" aria-pressed={on.includes(layer.id)} data-layer={layer.id} onClick={() => toggleLayer(layer.id)} style={{ ["--lc" as string]: LAYER_COLOR[layer.id] } as CSSProperties}>
                    <i aria-hidden="true" />{layer.label}
                  </button>
                </li>
              ))}
            </ul>
            <h3>지도 모양</h3>
            <div className="mapux-types" role="group" aria-label="지도 모양">
              {MAP_TYPES.map((type) => (
                <button key={type.id} type="button" className="mapux-type" aria-pressed={mapType === type.id} data-type={type.id} onClick={() => setMapType(type.id)}>{type.label}</button>
              ))}
            </div>
            {!useNaver && mapType !== "normal" && <p className="mapux-layers-note">위성·지형 · 네이버 지도에서</p>}
            {notes.map((note) => <p key={note} className="mapux-layers-note">{note}</p>)}
          </div>
        </div>
      )}
    </div>
  );
}
