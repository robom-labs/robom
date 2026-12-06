"use client";
// 달린 길 지도. 네이버 지도 JS v3 위에 달린 길(폴리라인)·출발·도착·km 표시를 얹는다(24판 §10, 12/6 "지도는 전부 네이버 지도").
// 집이 드러나지 않게 출발·도착 200m 는 그리지 않는다. 열쇠가 없거나(봇·오프라인 포함) 지도를 못 부르면 그린 지도(RouteMap)로 남는다.
// 네이버 지도는 지도 상자가 화면에 들어왔을 때 한 번만 부른다(WebMap 과 같은 스크립트·같은 인증 실패 처리).
import { useEffect, useRef, useState } from "react";
import { NAVER_KEY_ID, loadNaver, refusedListeners } from "@/components/WebMap";
import { attachNaverUX } from "@/components/map/ux";
import type { RunEntry, Split } from "@/data/log";
import { HIDE_KM, RouteMap, type RouteBand } from "./RouteMap";

export type LatLng = readonly [number, number];

// ── 네이버 지도 JS v3 에서 이 지도가 쓰는 부분만 적은 타입 ──
type NLatLng = { readonly __latlng?: never };
type NPoint = { readonly __point?: never };
type NBounds = { extend(point: NLatLng): NBounds };
type NIcon = { content: string; anchor: NPoint };
type NMap = { fitBounds(bounds: NBounds, margin?: { top: number; right: number; bottom: number; left: number }): void; setCenter(center: NLatLng): void; setZoom(zoom: number): void; destroy(): void };
type NOverlay = { setMap(map: NMap | null): void };
type NPolyline = NOverlay & { setPath(path: NLatLng[]): void };
type NMarker = NOverlay & { setPosition(position: NLatLng): void; setIcon(icon: NIcon): void; setVisible(visible: boolean): void };
type NMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => NMap;
  LatLng: new (lat: number, lng: number) => NLatLng;
  LatLngBounds: new (southWest: NLatLng, northEast: NLatLng) => NBounds;
  Point: new (x: number, y: number) => NPoint;
  Polyline: new (options: { map: NMap; path: NLatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: string; strokeLineJoin?: string; zIndex?: number; clickable?: boolean }) => NPolyline;
  Marker: new (options: { position: NLatLng; map: NMap; icon?: NIcon; zIndex?: number; clickable?: boolean; title?: string }) => NMarker;
  Event: { addListener(target: NMarker, type: string, listener: () => void): unknown };
  Position?: Record<string, number>;
};

const TONE_COLOR: Record<RouteBand["tone"], string> = { run: "#f35f46", main: "#f35f46", warm: "#5b8dff", cool: "#5b8dff" };

function haversine(a: LatLng, b: LatLng) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
/** 길 위 거리 계산기: 거리(km, 기록 기준) → 좌표, 구간 잘라 내기. */
export function geoRoute(path: readonly LatLng[], km: number) {
  const acc = [0];
  for (let i = 1; i < path.length; i += 1) acc.push(acc[i - 1] + haversine(path[i - 1], path[i]));
  const total = acc[acc.length - 1] || 1;
  const at = (k: number): LatLng => {
    const want = (Math.max(0, Math.min(km, k)) / km) * total;
    let i = 1;
    while (i < acc.length - 1 && acc[i] < want) i += 1;
    const seg = acc[i] - acc[i - 1] || 1;
    const t = (want - acc[i - 1]) / seg;
    return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t];
  };
  const slice = (a: number, b: number): LatLng[] => {
    const lo = (Math.max(0, a) / km) * total;
    const hi = (Math.min(km, b) / km) * total;
    if (hi <= lo) return [];
    return [at(a), ...path.filter((_, i) => acc[i] > lo && acc[i] < hi), at(b)];
  };
  return { at, slice };
}

const html = (cls: string, text = "", attrs = "") => `<div class="${cls}"${attrs}>${text}</div>`;

export function RunMap({
  run, path, km, label, mini = false, bands, splits, activeSplit = null, cursorKm = null, onPickSplit,
}: {
  run: RunEntry;
  /** 달린 길(위도, 경도). 없으면 장소(run.at)만 찍는다. */
  path: readonly LatLng[] | null;
  km: number;
  label: string;
  mini?: boolean;
  bands?: readonly RouteBand[];
  splits?: readonly Split[];
  activeSplit?: number | null;
  cursorKm?: number | null;
  onPickSplit?: (index: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<NMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const mapRef = useRef<NMap | null>(null);
  const activeRef = useRef<NPolyline[]>([]);
  const cursorRef = useRef<NMarker | null>(null);
  const kmRefs = useRef<NMarker[]>([]);
  const pickRef = useRef(onPickSplit);
  useEffect(() => { pickRef.current = onPickSplit; });

  // 1) 열쇠가 있을 때만, 지도 상자가 화면에 들어오면 네이버 지도를 부른다.
  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const onRefused = () => setBroken(true);
    refusedListeners.add(onRefused);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded as unknown as NMaps); }).catch(() => { /* 그린 지도로 남는다 */ });
    }, { rootMargin: "160px" });
    observer.observe(node);
    return () => { alive = false; refusedListeners.delete(onRefused); observer.disconnect(); };
  }, []);

  // 2) 지도·달린 길·출발·도착·km 표시를 놓는다(기록이 바뀌면 다시).
  const splitKey = splits?.map((s) => s.to).join(",") ?? "";
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!maps || !canvas || broken) return;
    const overlays: NOverlay[] = [];
    let map: NMap;
    try {
      map = new maps.Map(canvas, mini
        ? { center: new maps.LatLng(37.55, 126.91), zoom: 14, draggable: false, pinchZoom: false, scrollWheel: false, keyboardShortcuts: false, disableDoubleClickZoom: true, disableTwoFingerTapZoom: true, zoomControl: false, mapDataControl: false, scaleControl: false }
        : { center: new maps.LatLng(37.55, 126.91), zoom: 14, scrollWheel: false, zoomControl: true, zoomControlOptions: { position: maps.Position?.RIGHT_CENTER ?? 6 }, mapDataControl: false, scaleControl: false });
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    mapRef.current = map;
    // 공통 움직임(§15-19): 큰 지도만 +/−·축척, 휠은 쪽 스크롤(⌘/Ctrl+휠·누른 뒤 확대), 키보드. 작은 미리 보기는 움직이지 않는다.
    const ux = !mini && rootRef.current ? attachNaverUX(maps, map, rootRef.current, { wheel: "cooperative" }) : null;
    const L = (p: LatLng) => new maps.LatLng(p[0], p[1]);

    if (!path) {
      // 달린 길이 없는 기록: 장소만 찍는다.
      const place = run.at ?? [37.5546, 126.8956];
      overlays.push(new maps.Marker({ position: L(place), map, icon: { content: html("lgn-place", "", ` title="${run.place}"`), anchor: new maps.Point(9, 9) } }));
      map.setCenter(L(place));
      map.setZoom(13);
    } else {
      const geo = geoRoute(path, km);
      const visible = geo.slice(HIDE_KM, km - HIDE_KM);
      overlays.push(new maps.Polyline({ map, path: visible.map(L), strokeColor: "#ffffff", strokeWeight: mini ? 9 : 10, strokeOpacity: 1, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 1, clickable: false }));
      const parts = bands?.length ? bands : [{ from: 0, to: km, tone: "run" as const }];
      for (const band of parts) {
        const pts = geo.slice(Math.max(HIDE_KM, band.from), Math.min(km - HIDE_KM, band.to));
        if (pts.length > 1) overlays.push(new maps.Polyline({ map, path: pts.map(L), strokeColor: TONE_COLOR[band.tone], strokeWeight: mini ? 5 : 6, strokeOpacity: 1, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 2, clickable: false }));
      }
      // 고른 구간(남색 테두리)은 비워 두었다가 3) 에서 채운다.
      activeRef.current = [
        new maps.Polyline({ map, path: [], strokeColor: "#1d3047", strokeWeight: 12, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 3, clickable: false }),
        new maps.Polyline({ map, path: [], strokeColor: "#ff8a70", strokeWeight: 6, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 4, clickable: false }),
      ];
      overlays.push(...activeRef.current);
      const start = geo.at(HIDE_KM);
      const end = geo.at(km - HIDE_KM);
      overlays.push(new maps.Marker({ position: L(start), map, zIndex: 50, clickable: false, icon: { content: mini ? html("lgn-dot", "", ' data-k="start"') : html("lgn-end lgn-end--below", "출발", ' data-k="start"'), anchor: mini ? new maps.Point(7, 7) : new maps.Point(24, -8) } }));
      overlays.push(new maps.Marker({ position: L(end), map, zIndex: 51, clickable: false, icon: { content: mini ? html("lgn-dot", "", ' data-k="end"') : html("lgn-end", "도착", ' data-k="end"'), anchor: mini ? new maps.Point(7, 7) : new maps.Point(24, 34) } }));
      kmRefs.current = [];
      // 갔다 오기 길은 가는 길·오는 길 km 표시가 같은 자리에 겹친다 → 가는 길은 왼쪽 위, 오는 길은 오른쪽 아래로 조금 비켜 놓는다.
      const outAndBack = haversine(path[0], path[path.length - 1]) < 80;
      for (let k = 1; k < km - HIDE_KM; k += 1) {
        // 출발·도착 표시와 겹치는 km 표시는 뺀다(갔다 오기 길은 끝 가까운 km 이 출발 자리와 같다).
        if (km - k < HIDE_KM + 0.35 || (outAndBack && Math.min(k, km - k) < HIDE_KM + 0.35)) continue;
        const index = splits ? splits.findIndex((s) => Math.abs(s.to - k) < 1e-6) : -1;
        const size = mini ? 18 : 24;
        const shift = outAndBack ? (k <= km / 2 ? 1 : -1) * (mini ? 10 : 13) : 0;
        const marker = new maps.Marker({ position: L(geo.at(k)), map, zIndex: 40 + k, clickable: !mini && index >= 0, title: `${k}km`, icon: { content: html(mini ? "lgn-km lgn-km--mini" : "lgn-km", String(k)), anchor: new maps.Point(size / 2 + shift, size / 2 + shift) } });
        if (!mini && index >= 0) maps.Event.addListener(marker, "click", () => pickRef.current?.(index));
        kmRefs.current.push(marker);
        overlays.push(marker);
      }
      if (!mini) {
        cursorRef.current = new maps.Marker({ position: L(start), map, zIndex: 90, clickable: false, icon: { content: html("lgn-cur"), anchor: new maps.Point(11, 11) } });
        cursorRef.current.setVisible(false);
        overlays.push(cursorRef.current);
      }
      const lats = visible.map((p) => p[0]);
      const lngs = visible.map((p) => p[1]);
      map.fitBounds(new maps.LatLngBounds(new maps.LatLng(Math.min(...lats), Math.min(...lngs)), new maps.LatLng(Math.max(...lats), Math.max(...lngs))), mini ? { top: 40, right: 18, bottom: 22, left: 18 } : { top: 64, right: 56, bottom: 72, left: 36 });
    }
    return () => {
      ux?.destroy();
      overlays.forEach((overlay) => overlay.setMap(null));
      activeRef.current = [];
      cursorRef.current = null;
      kmRefs.current = [];
      map.destroy();
      mapRef.current = null;
    };
    // splitKey 로 구간이 바뀐 때만 다시 그린다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps, broken, path, km, mini, bands, run, splitKey]);

  // 3) 고른 구간·따라가는 점만 움직인다.
  const activeFrom = activeSplit != null && splits?.[activeSplit] ? splits[activeSplit].from : null;
  const activeTo = activeSplit != null && splits?.[activeSplit] ? splits[activeSplit].to : null;
  useEffect(() => {
    if (!maps || !path || !mapRef.current) return;
    const geo = geoRoute(path, km);
    const L = (p: LatLng) => new maps.LatLng(p[0], p[1]);
    const seg = activeFrom != null && activeTo != null ? geo.slice(Math.max(HIDE_KM, activeFrom), Math.min(km - HIDE_KM, activeTo)).map(L) : [];
    activeRef.current.forEach((line) => line.setPath(seg));
    if (cursorRef.current && cursorKm != null) {
      cursorRef.current.setPosition(L(geo.at(Math.max(HIDE_KM, Math.min(km - HIDE_KM, cursorKm)))));
      cursorRef.current.setVisible(true);
    }
  }, [maps, path, km, activeFrom, activeTo, cursorKm, splitKey]);

  const useNaver = Boolean(maps) && !broken;
  return (
    <div ref={rootRef} className="lgn" data-engine={useNaver ? "naver" : "drawn"}>
      {!useNaver && <RouteMap scene={run.scene} km={km} label={label} mini={mini} bands={bands} splits={splits} activeSplit={activeSplit} cursorKm={cursorKm} onPickSplit={onPickSplit} />}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="lgn-canvas" role="region" data-fitcheck-skip aria-label={label} hidden={!useNaver} />}
    </div>
  );
}
