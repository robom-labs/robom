"use client";
// 정모 지도 한 장(⑲ 19-M1 틀 · ⑳ 20-M1 이 핀 2판 · 시트를 더함): MeetMap(items, selectedId, onSelect, onBounds).
// 빌드에 네이버 지도 열쇠가 있으면 네이버 지도 위에, 없거나 못 불러오면 그린 지도(같은 배율 규칙)에 같은 핀을 그린다.
// 핀 묶음 · 지도 안 범위는 lib/meet-map(기기 안 계산). 범위 · 좌표는 부른 쪽에도 기기 안 계산에만 쓴다.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { NAVER_KEY_ID, loadNaver, onNaverRefused, type NaverMaps } from "../WebMap";
import { fitView, fromScreen, toScreen, type LatLng, type View } from "@/lib/meet-map";
import { CLUSTER_ZOOM_TO, CONTROL_STRIP, EDGE, areaBounds, layoutPins, pinParts, type MapBounds, type MeetMapItem, type PinView } from "@/lib/meet-pins";

export type { CountPinItem, MapBounds, MeetMapItem, MeetPinItem, PinView } from "@/lib/meet-pins";

/** 지금 화면 + 사람이 옮겼는가. */
type Shown = View & { byUser: boolean };

type NaverMapLike = {
  getCenter(): { lat(): number; lng(): number }; setCenter(center: unknown): void; getZoom(): number; setZoom(zoom: number, effect?: boolean): void;
  panTo(center: unknown): void; destroy(): void;
};
type NaverMarkerLike = { setMap(map: unknown): void };
type NaverEvents = { addListener(target: unknown, type: string, listener: () => void): unknown; removeListener(listener: unknown): void };

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function pinHtml(pin: PinView) {
  const shift = pin.dx ? ` style="--mm-dx:${Math.round(pin.dx)}px"` : "";
  if (pin.content.kind === "group") return `<span class="mm-pin mm-pin--group" data-on="${pin.selected}"><b class="num">${pin.content.count}</b></span>`;
  if (pin.content.kind === "count") {
    const item = pin.content.item;
    return `<span class="mm-pin mm-pin--count"><small>${escapeHtml(item.name)}</small>${item.count === null ? "<em>있어요</em>" : `<b class="num">${item.count}</b>`}</span>`;
  }
  const { item, more } = pin.content;
  const p = pinParts(item, pin.selected);
  return `<span class="mm-pin mm-pin--meet" data-mid="${escapeHtml(item.id)}" data-on="${pin.selected}"${p.weekend ? " data-weekend" : ""}${p.today ? " data-today" : ""}${shift}>`
    + `<i class="mm-day">${p.day}</i>${p.date ? `<span class="mm-dd num">${p.date}</span>` : ""}<small>${p.word}</small><b class="num">${p.clock}</b>${more > 0 ? `<em class="num">+${more}</em>` : ""}</span>`;
}

function PinFace({ pin }: { pin: PinView }): ReactNode {
  if (pin.content.kind === "group") return <span className="mm-pin mm-pin--group" data-on={pin.selected}><b className="num">{pin.content.count}</b></span>;
  if (pin.content.kind === "count") {
    const item = pin.content.item;
    return <span className="mm-pin mm-pin--count"><small>{item.name}</small>{item.count === null ? <em>있어요</em> : <b className="num">{item.count}</b>}</span>;
  }
  const { item, more } = pin.content;
  const p = pinParts(item, pin.selected);
  return (
    <span className="mm-pin mm-pin--meet" data-mid={item.id} data-on={pin.selected} data-weekend={p.weekend || undefined} data-today={p.today || undefined}
      style={pin.dx ? ({ "--mm-dx": `${Math.round(pin.dx)}px` } as CSSProperties) : undefined}>
      <i className="mm-day">{p.day}</i>{p.date && <span className="mm-dd num">{p.date}</span>}<small>{p.word}</small><b className="num">{p.clock}</b>{more > 0 && <em className="num">+{more}</em>}
    </span>
  );
}

export function MeetMap({
  items, selectedId, onSelect, onBounds, center, me = null, className, label = "정모 지도", fitKey, hoverId = null,
}: {
  items: readonly MeetMapItem[];
  selectedId: string | null;
  /** 핀 한 개 → [id] · 묶음 → 그 안의 id 들. */
  onSelect: (ids: string[]) => void;
  /** 지도가 멈출 때마다(byUser = 사람이 끌기 · 확대 · 축소). */
  onBounds?: (bounds: MapBounds, byUser: boolean) => void;
  /** 처음 가운데(기준점). 핀이 있으면 기준점과 가까운 핀들이 다 들게 맞춘다. */
  center: LatLng | null;
  /** 파란 점(지금 위치로 보는 중일 때만 — 약 100m 로 뭉갠 점). */
  me?: LatLng | null;
  className?: string;
  label?: string;
  /** 이 값이 바뀌면 다시 맞춤(기준점 · 거르기 · ◎). 다시 찾기 뒤에는 그대로(사람이 고른 화면을 지킴). */
  fitKey?: string;
  /** PC 목록 줄에 마우스를 올린 정모 — 그 핀이 커진다(63-1 나). */
  hoverId?: string | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [maps, setMaps] = useState<NaverMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const mapRef = useRef<NaverMapLike | null>(null);
  const markersRef = useRef<NaverMarkerLike[]>([]);
  /** 네이버: 사람이 지도를 옮겼나(끌기 · 집기 · ＋−). 멈출 때(idle) 한 번 읽고 지운다. 코드가 옮긴 것(맞춤 · 고른 핀으로)은 false. */
  const userRef = useRef(false);
  const quietUntil = useRef(0);
  const boundsRef = useRef(onBounds);
  const selectRef = useRef(onSelect);
  const useNaver = Boolean(maps) && !broken;

  // 상자 크기(ResizeObserver 가 처음 한 번 + 바뀔 때마다 알려 줌)
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize((prev) => (prev && Math.abs(prev.width - r.width) < 1 && Math.abs(prev.height - r.height) < 1 ? prev : { width: Math.round(r.width), height: Math.round(r.height) }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 네이버 지도 스크립트(열쇠가 있을 때만 · 화면에 들어오면)
  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const stop = onNaverRefused(() => setBroken(true));
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded); }).catch(() => { /* 그린 지도로 남는다 */ });
    }, { rootMargin: "120px" });
    observer.observe(node);
    return () => { alive = false; stop(); observer.disconnect(); };
  }, []);

  // 맞춤: 기준점 + 가까운 핀 8개(없으면 기준점 배율 14). fitKey 가 바뀔 때만 다시 맞춘다.
  const noItems = items.length === 0;
  const centerLat = center?.lat;
  const centerLng = center?.lng;
  const fitTarget = useMemo(() => {
    const near = items.filter((item) => item.kind === "meet").slice(0, 8) as MeetMapItem[];
    return [...(center ? [center] : []), ...(near.length ? near : items.slice(0, 12))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, centerLat, centerLng, noItems]);
  const fitted: View | null = useMemo(() => {
    if (!size) return null;
    const fit = fitTarget.length > 1 ? fitView(fitTarget, size.width, size.height, CONTROL_STRIP + EDGE.top) : { center: fitTarget[0] ?? { lat: 36.35, lng: 127.85 }, zoom: fitTarget.length ? 14 : 7 };
    return { ...fit, ...size };
  }, [fitTarget, size]);
  /** 맞춘 뒤 옮긴 화면(base = 그때의 맞춤 — 다시 맞추면 버림). byUser = 사람이 옮김(→ [이 지역에서 다시 찾기]). */
  const [own, setOwn] = useState<{ base: View; view: Shown } | null>(null);
  const view: Shown | null = useMemo(() => (own && own.base === fitted ? own.view : fitted ? { ...fitted, byUser: false } : null), [own, fitted]);
  const moveTo = (next: Shown) => { if (fitted) setOwn({ base: fitted, view: next }); };
  const fittedRef = useRef(fitted);
  const viewRef = useRef(view);
  useEffect(() => { boundsRef.current = onBounds; selectRef.current = onSelect; fittedRef.current = fitted; viewRef.current = view; });
  const hasView = view !== null;

  // 네이버: 맞춘 화면으로
  useEffect(() => {
    const map = mapRef.current;
    if (!fitted || !map || !maps) return;
    userRef.current = false;
    quietUntil.current = Date.now() + 900;
    map.setZoom(fitted.zoom, false);
    map.setCenter(new maps.LatLng(fitted.center.lat, fitted.center.lng));
  }, [fitted, maps]);

  // 네이버 지도 만들기
  useEffect(() => {
    const canvas = canvasRef.current;
    const start = viewRef.current;
    if (!maps || !canvas || broken || !hasView || mapRef.current || !start) return;
    const events = maps.Event as unknown as NaverEvents;
    const listeners: unknown[] = [];
    try {
      const map = new maps.Map(canvas, { center: new maps.LatLng(start.center.lat, start.center.lng), zoom: start.zoom, minZoom: 7, scaleControl: false, zoomControl: false, mapDataControl: false }) as unknown as NaverMapLike;
      mapRef.current = map;
      const byHand = () => { userRef.current = true; };
      listeners.push(events.addListener(map, "dragend", byHand), events.addListener(map, "pinchend", byHand));
      listeners.push(events.addListener(map, "zoom_changed", () => { if (Date.now() > quietUntil.current) userRef.current = true; }));
      listeners.push(events.addListener(map, "idle", () => {
        const c = map.getCenter();
        const node = rootRef.current?.getBoundingClientRect();
        const base = fittedRef.current;
        if (!node || !base) return;
        const next: Shown = { center: { lat: c.lat(), lng: c.lng() }, zoom: map.getZoom(), width: Math.round(node.width), height: Math.round(node.height), byUser: userRef.current };
        userRef.current = false;
        setOwn({ base, view: next });
        boundsRef.current?.({ ...areaBounds(next), zoom: next.zoom }, next.byUser);
      }));
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    return () => { listeners.forEach((listener) => events.removeListener(listener)); mapRef.current?.destroy(); mapRef.current = null; };
  }, [maps, broken, hasView]);
  useEffect(() => () => { markersRef.current.forEach((marker) => marker.setMap(null)); }, []);

  // 목록 · 시트에서 고르면 그 핀을 가운데로(핀을 눌러 고른 것은 그대로) — 고른 값이 바뀐 그 렌더에서 바로.
  const [tapped, setTapped] = useState<string | null>(null);
  const [seen, setSeen] = useState<string | null>(selectedId);
  const [focus, setFocus] = useState<{ lat: number; lng: number; seq: number } | null>(null);
  if (seen !== selectedId) {
    setSeen(selectedId);
    if (tapped) setTapped(null);
    const item = selectedId && tapped !== selectedId ? items.find((entry) => entry.id === selectedId) : undefined;
    if (item && useNaver) setFocus((prev) => ({ lat: item.lat, lng: item.lng, seq: (prev?.seq ?? 0) + 1 }));
    else if (item && view) moveTo({ ...view, center: { lat: item.lat, lng: item.lng }, zoom: Math.max(view.zoom, 14), byUser: false });
  }
  useEffect(() => {
    const map = mapRef.current;
    if (!focus || !map || !maps) return;
    userRef.current = false;
    quietUntil.current = Date.now() + 900;
    map.panTo(new maps.LatLng(focus.lat, focus.lng));
  }, [focus, maps]);

  const pins = useMemo(() => (view && useNaver ? layoutPins(items, view, selectedId) : []), [items, view, selectedId, useNaver]);

  /** 핀 누름: 묶음은 멀리서 보면 그 자리로 확대, 가까우면 그 정모들을 위로 올림. */
  const press = (pin: PinView) => {
    if (pin.content.kind === "group" && view && view.zoom < CLUSTER_ZOOM_TO) {
      const at = fromScreen(pin.x, pin.y, view);
      const zoom = Math.min(CLUSTER_ZOOM_TO, view.zoom + 2);
      const map = mapRef.current;
      if (map && maps && useNaver) { userRef.current = false; quietUntil.current = Date.now() + 900; map.setZoom(zoom, false); map.setCenter(new maps.LatLng(at.lat, at.lng)); return; }
      moveTo({ ...view, center: at, zoom, byUser: false });
      return;
    }
    setTapped(pin.ids[0]);
    selectRef.current(pin.ids);
  };
  const pressRef = useRef(press);
  useEffect(() => { pressRef.current = press; });

  // 네이버 마커 다시 그리기
  useEffect(() => {
    const map = mapRef.current;
    if (!useNaver || !map || !maps || !view) return;
    const events = maps.Event as unknown as NaverEvents;
    markersRef.current.forEach((marker) => marker.setMap(null));
    const listeners: unknown[] = [];
    markersRef.current = pins.map((pin) => {
      const at = fromScreen(pin.x, pin.y, view);
      const marker = new maps.Marker({ position: new maps.LatLng(at.lat, at.lng), map: map as never, icon: { content: `<div class="mm-at" data-kind="${pin.content.kind}">${pinHtml(pin)}</div>`, anchor: new maps.Point(0, 0) }, zIndex: pin.selected ? 300 : pin.content.kind === "group" ? 200 : 100 }) as unknown as NaverMarkerLike;
      listeners.push(events.addListener(marker, "click", () => pressRef.current(pin)));
      return marker;
    });
    return () => { listeners.forEach((listener) => events.removeListener(listener)); };
  }, [pins, useNaver, maps, view]);

  // 그린 지도: 멈춘 범위를 알림
  const viewLat = view?.center.lat;
  const viewLng = view?.center.lng;
  const viewZoom = view?.zoom;
  const viewW = view?.width;
  const viewH = view?.height;
  useEffect(() => {
    const now = viewRef.current;
    if (useNaver || !now) return;
    boundsRef.current?.({ ...areaBounds(now), zoom: now.zoom }, now.byUser);
  }, [viewLat, viewLng, viewZoom, viewW, viewH, useNaver]);

  // 그린 지도 끌기 · 키
  const drag = useRef<{ x: number; y: number; start: Shown } | null>(null);
  const [dragView, setDragView] = useState<Shown | null>(null);
  const shown = dragView ?? view;
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (useNaver || !view || (event.target as HTMLElement).closest("button")) return;
    drag.current = { x: event.clientX, y: event.clientY, start: view };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setDragView({ ...d.start, center: fromScreen(d.start.width / 2 - (event.clientX - d.x), d.start.height / 2 - (event.clientY - d.y), d.start), byUser: true });
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dragView) moveTo(dragView);
    setDragView(null);
  };
  const zoomBy = (step: number) => {
    const map = mapRef.current;
    if (useNaver && map) { userRef.current = true; quietUntil.current = 0; map.setZoom(map.getZoom() + step, true); return; }
    if (view) moveTo({ ...view, zoom: Math.min(18, Math.max(7, view.zoom + step)), byUser: true });
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (useNaver || !view) return;
    const step = 64;
    const keys: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (keys[event.key]) { event.preventDefault(); moveTo({ ...view, center: fromScreen(view.width / 2 + keys[event.key][0], view.height / 2 + keys[event.key][1], view), byUser: true }); }
    else if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomBy(1); }
    else if (event.key === "-") { event.preventDefault(); zoomBy(-1); }
  };
  const drawnPins = useMemo(() => (shown && !useNaver ? layoutPins(items, shown, selectedId) : []), [items, shown, selectedId, useNaver]);

  // 목록 줄에 마우스 → 그 핀 크게(네이버 마커 · 그린 지도 같은 class · 다시 그리지 않고 표시만)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll(".mm-pin[data-hover]").forEach((node) => node.removeAttribute("data-hover"));
    if (!hoverId) return;
    root.querySelectorAll(".mm-pin[data-mid]").forEach((node) => { if ((node as HTMLElement).dataset.mid === hoverId) node.setAttribute("data-hover", ""); });
  }, [hoverId, pins, drawnPins]);
  const meAt = shown && me && !useNaver ? toScreen(me, shown) : null;

  return (
    <div ref={rootRef} className={`mm-map${className ? ` ${className}` : ""}`} data-engine={useNaver ? "naver" : "drawn"} role="group" aria-label={label} tabIndex={useNaver ? -1 : 0} onKeyDown={onKey}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {!useNaver && shown && <DrawnGround view={shown} />}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="mm-canvas" data-fitcheck-skip hidden={!useNaver} />}
      {!useNaver && meAt && <span className="mm-me" style={{ left: meAt.x, top: meAt.y }} aria-hidden="true" />}
      {!useNaver && drawnPins.map((pin) => (
        <button key={pin.key} type="button" className="mm-at mm-hit" data-kind={pin.content.kind} style={{ left: pin.x, top: pin.y, zIndex: pin.selected ? 3 : 2 }} aria-pressed={pin.selected}
          aria-label={pin.content.kind === "meet" ? `${pin.content.item.label}${pin.content.more ? ` 외 ${pin.content.more}개` : ""}` : pin.content.kind === "group" ? `정모 ${pin.content.count}개` : `${pin.content.item.name} 이번 주 정모 ${pin.content.item.count ?? "있어요"}`}
          onClick={() => press(pin)}>
          <PinFace pin={pin} />
        </button>
      ))}
      <span className="mm-zoom">
        <button type="button" onClick={() => zoomBy(1)} aria-label="지도 크게"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="지도 작게"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14" /></svg></button>
      </span>
    </div>
  );
}

/** 그린 지도 바탕: 지도 배율에 붙은 길 격자(움직이면 같이 움직임). 글자 없음. */
function DrawnGround({ view }: { view: View }) {
  const lines: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
  const step = 2 ** Math.max(0, 22 - view.zoom) * 0.00002; // 배율이 1 오르면 간격 반
  const nw = fromScreen(0, 0, view);
  const se = fromScreen(view.width, view.height, view);
  for (let lng = Math.floor(nw.lng / step) * step, i = 0; lng <= se.lng && i < 80; lng += step, i += 1) {
    const { x } = toScreen({ lat: view.center.lat, lng }, view);
    lines.push({ x1: x, y1: 0, x2: x, y2: view.height, major: Math.round(lng / step) % 4 === 0 });
  }
  for (let lat = Math.floor(se.lat / step) * step, i = 0; lat <= nw.lat && i < 80; lat += step, i += 1) {
    const { y } = toScreen({ lat, lng: view.center.lng }, view);
    lines.push({ x1: 0, y1: y, x2: view.width, y2: y, major: Math.round(lat / step) % 4 === 0 });
  }
  return (
    <svg className="mm-ground" width={view.width} height={view.height} viewBox={`0 0 ${view.width} ${view.height}`} aria-hidden="true">
      <rect width={view.width} height={view.height} className="mm-ground-bg" />
      {lines.filter((line) => !line.major).map((line, index) => <line key={`n${index}`} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className="mm-road-s" />)}
      {lines.filter((line) => line.major).map((line, index) => <line key={`j${index}`} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className="mm-road" />)}
    </svg>
  );
}
