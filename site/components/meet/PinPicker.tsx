"use client";
// 장소 추가 요청의 "지도에서 핀 고르기"(보드 PcMeet 4). 가운데 핀은 그대로, 지도를 움직여 맞춘다(끌기 · 화살표 키 · +/−).
// 빌드에 네이버 지도 열쇠가 있으면 네이버 지도 위에서, 없거나 못 불러오면 그린 지도(내 동네 로봄 장소 점 + 길 격자)에서 고른다.
// 공공장소만(공원 · 강변 · 트랙 · 역 출구). 집 · 건물 안 · 숙소는 안 됨 — 운영팀이 좌표를 보고 승인·거절한다.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { PLACES } from "@/data/places";
import { NAVER_KEY_ID, loadNaver, onNaverRefused, type NaverMaps } from "../WebMap";
import { IcShield } from "./parts";

export type LatLng = { lat: number; lng: number };
const W = 560;
const H = 280;
/** 그린 지도 배율: 가로 560칸에 담는 경도(약 3.5km · 1.8km · 0.9km). */
const SPANS = [0.04, 0.02, 0.01];
const KIND_COLOR: Record<string, string> = { 강변: "#5b8dff", 하천: "#5b8dff", 호수: "#5b8dff", 해변: "#5b8dff", 성곽길: "#a0703c", 공원: "#1fbf75", 숲길: "#1fbf75", 둘레길: "#1fbf75", 언덕: "#a0703c", 운동장: "#f35f46", 실내: "#8b5cf6" };
const round = (value: number) => Math.round(value * 10_000) / 10_000;
export const clampKorea = (point: LatLng): LatLng => ({ lat: round(Math.min(38.9, Math.max(33.1, point.lat))), lng: round(Math.min(131.9, Math.max(124.1, point.lng))) });
export const naverMapLink = (point: LatLng) => `https://map.naver.com/p/?c=${point.lng.toFixed(5)},${point.lat.toFixed(5)},17,0,0,0,dh`;

type NaverMapLike = { getCenter(): { lat(): number; lng(): number }; setCenter(center: unknown): void; panTo?(center: unknown): void; getZoom(): number; setZoom(zoom: number): void; destroy(): void };
type NaverEvents = { addListener(target: unknown, type: string, listener: () => void): unknown; removeListener(listener: unknown): void };

/** ⑲ 정모 열기 1단계(62-5 가)에서 더 받는 것: top = 지도 위 찾기 칸 · onLocate = [현재 위치] 단추 · bare = 아래 두 줄(공공장소 · 네이버 지도 링크)과 좌표 글을 빼고 부른 쪽이 칩으로.
 *  지도를 한 번 누르면 그 점이 가운데로(그린 지도 · 네이버 지도 둘 다). jump = 이 값이 바뀌면 그 점으로 옮김(찾기 칸에서 고른 장소). */
export function PinPicker({ value, onChange, label = "장소 핀 고르기", top, onLocate, bare = false, jump }: { value: LatLng; onChange: (point: LatLng) => void; label?: string; top?: ReactNode; onLocate?: () => void; bare?: boolean; jump?: LatLng | null }) {
  const [zoom, setZoom] = useState(1);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; start: LatLng } | null>(null);
  // 네이버 지도
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<NaverMapLike | null>(null);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; });
  const startRef = useRef(value);
  const clickRef = useRef<unknown>(null);
  const tapRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const stop = onNaverRefused(() => setBroken(true));
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded); }).catch(() => { /* 그린 지도로 남는다 */ });
    }, { rootMargin: "80px" });
    observer.observe(node);
    return () => { alive = false; stop(); observer.disconnect(); };
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!maps || !canvas || broken) return;
    let idle: unknown = null;
    const events = maps.Event as unknown as NaverEvents;
    try {
      const map = new maps.Map(canvas, { center: new maps.LatLng(startRef.current.lat, startRef.current.lng), zoom: 16, minZoom: 8, scaleControl: false, zoomControl: false, mapDataControl: false }) as unknown as NaverMapLike;
      mapRef.current = map;
      idle = events.addListener(map, "idle", () => { const c = map.getCenter(); onChangeRef.current(clampKorea({ lat: c.lat(), lng: c.lng() })); });
      clickRef.current = events.addListener(map, "click", ((event: { coord?: { lat(): number; lng(): number } }) => { if (event?.coord) map.panTo?.(event.coord); }) as unknown as () => void);
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    return () => { if (idle) events.removeListener(idle); if (clickRef.current) events.removeListener(clickRef.current); mapRef.current?.destroy(); mapRef.current = null; };
  }, [maps, broken]);
  const useNaver = Boolean(maps) && !broken;
  useEffect(() => {
    if (!jump) return;
    const next = clampKorea(jump);
    if (useNaver && mapRef.current && maps) mapRef.current.setCenter(new maps.LatLng(next.lat, next.lng));
    onChangeRef.current(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump?.lat, jump?.lng]);

  // 그린 지도: 한 칸 = 몇 도
  const lngPerUnit = SPANS[zoom] / W;
  const latPerUnit = lngPerUnit * Math.cos((value.lat * Math.PI) / 180);
  const toXY = (point: LatLng) => [W / 2 + (point.lng - value.lng) / lngPerUnit, H / 2 - (point.lat - value.lat) / latPerUnit] as const;
  const move = (dx: number, dy: number) => {
    const next = clampKorea({ lat: value.lat + dy * latPerUnit, lng: value.lng - dx * lngPerUnit });
    if (useNaver && mapRef.current && maps) mapRef.current.setCenter(new maps.LatLng(next.lat, next.lng));
    onChange(next);
  };
  const zoomBy = (step: number) => {
    if (useNaver && mapRef.current) { mapRef.current.setZoom(mapRef.current.getZoom() + step); return; }
    setZoom((z) => Math.min(SPANS.length - 1, Math.max(0, z + step)));
  };
  const onDown = (event: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: event.clientX, y: event.clientY, start: value };
    tapRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const scale = Math.max(W / rect.width, H / rect.height); // slice 맞춤
    const dx = (event.clientX - d.x) * scale;
    const dy = (event.clientY - d.y) * scale;
    onChange(clampKorea({ lat: d.start.lat + dy * latPerUnit, lng: d.start.lng - dx * lngPerUnit }));
  };
  const onUp = (event?: PointerEvent<SVGSVGElement>) => {
    const tap = tapRef.current;
    const start = drag.current?.start;
    drag.current = null;
    tapRef.current = null;
    const rect = svgRef.current?.getBoundingClientRect();
    // 끌지 않고 한 번 누름 → 그 점이 가운데로
    if (event && tap && start && rect && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 6) {
      const scale = Math.max(W / rect.width, H / rect.height);
      const dx = (event.clientX - (rect.left + rect.width / 2)) * scale;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * scale;
      onChange(clampKorea({ lat: start.lat - dy * latPerUnit, lng: start.lng + dx * lngPerUnit }));
    }
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = 24;
    const keys: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (keys[event.key]) { event.preventDefault(); move(...keys[event.key]); }
    else if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomBy(1); }
    else if (event.key === "-") { event.preventDefault(); zoomBy(-1); }
  };

  // 길 격자(경도·위도 일정 간격) — 지도를 움직이면 같이 움직인다.
  const major = SPANS[zoom] / 4;
  const minor = major / 4;
  const lines = (step: number) => {
    const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const left = value.lng - (W / 2) * lngPerUnit, right = value.lng + (W / 2) * lngPerUnit;
    const top = value.lat + (H / 2) * latPerUnit, bottom = value.lat - (H / 2) * latPerUnit;
    for (let lng = Math.ceil(left / step) * step; lng <= right; lng += step) { const [x] = toXY({ lat: value.lat, lng }); out.push({ x1: x, y1: 0, x2: x, y2: H }); }
    for (let lat = Math.ceil(bottom / step) * step; lat <= top; lat += step) { const [, y] = toXY({ lat, lng: value.lng }); out.push({ x1: 0, y1: y, x2: W, y2: y }); }
    return out;
  };
  const near = PLACES.filter((place) => Math.abs(place.lat - value.lat) < (H / 2) * latPerUnit && Math.abs(place.lng - value.lng) < (W / 2) * lngPerUnit).slice(0, 40);

  return (
    <div className="pp">
      <div ref={rootRef} className="pp-map" data-engine={useNaver ? "naver" : "drawn"} role="group" aria-label={`${label} · 지도를 끌거나 화살표 키로 옮기기`} tabIndex={0} onKeyDown={onKey}>
        {!useNaver && (
          <svg ref={svgRef} className="pp-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => onUp()}>
            <rect width={W} height={H} fill="#f6efe8" />
            {lines(minor).map((line, index) => <line key={`n${index}`} {...line} stroke="#ece3da" strokeWidth={1.2} />)}
            {lines(major).map((line, index) => <line key={`j${index}`} {...line} stroke="#e3d8cd" strokeWidth={9} />)}
            {lines(major).map((line, index) => <line key={`w${index}`} {...line} stroke="#fff" strokeWidth={6} />)}
            {near.map((place) => { const [x, y] = toXY({ lat: place.lat, lng: place.lng }); return <g key={place.id}><circle cx={x} cy={y} r={14} fill={KIND_COLOR[place.kind] ?? "#1fbf75"} opacity={0.14} /><circle cx={x} cy={y} r={5.5} fill={KIND_COLOR[place.kind] ?? "#1fbf75"} stroke="#fff" strokeWidth={2}><title>{place.name}</title></circle></g>; })}
          </svg>
        )}
        {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="pp-canvas" data-fitcheck-skip hidden={!useNaver} />}
        {top && <div className="pp-top">{top}</div>}
        {!bare && <span className="pp-hint" aria-hidden="true">지도를 움직여 핀 맞추기</span>}
        <span className="pp-pin" aria-hidden="true"><i /><svg width="34" height="42" viewBox="0 0 34 42"><path d="M17 40C17 40 3 25 3 16A14 14 0 0 1 31 16C31 25 17 40 17 40Z" fill="#e5482e" stroke="#fff" strokeWidth="2.5" /><circle cx="17" cy="16" r="5" fill="#fff" /></svg></span>
        <span className="pp-zoom"><button type="button" onClick={() => zoomBy(1)} aria-label="지도 크게" disabled={!useNaver && zoom >= SPANS.length - 1}>+</button><button type="button" onClick={() => zoomBy(-1)} aria-label="지도 작게" disabled={!useNaver && zoom <= 0}>−</button></span>
        {onLocate && <button type="button" className="pp-locate" onClick={onLocate} aria-label="현재 위치"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="8" /></svg></button>}
        {!bare && <span className="pp-xy num" aria-live="polite">{value.lat.toFixed(4)}, {value.lng.toFixed(4)}</span>}
      </div>
      {!bare && <p className="pp-pub"><IcShield size={15} /><span><b>공공장소만</b> · 집·건물 안 안 됨</span></p>}
      {!bare && <p className="pp-row"><a href={naverMapLink(value)} target="_blank" rel="noopener noreferrer">네이버 지도로 확인</a></p>}
    </div>
  );
}
