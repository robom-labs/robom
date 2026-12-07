"use client";
// 대회 코스 지도 한 장(MASTER_PLAN §15-23·§15-19). 바탕은 늘 네이버 지도(열쇠 빌드), 코스는 그 위 폴리라인.
// 열쇠가 없거나 못 불러오면 같은 선을 그린 지도(KoreaMap) 위에 그린다 — 두 쪽 모두 같은 움직임:
// 끌기, ⌘/Ctrl+휠·손가락 모으기(협조 모드, components/map/ux), +/−, 명령(코스 전체 보기·km 지점으로),
// 선 위에 마우스 → 그 km 를 표시(onHoverKm), 밖에서 받은 km(구간 목록·높이 그래프)는 점으로 표시, 17배율부터 1km 눈금.
// 코스 선이 없는 종목은 venue 를 주면 같은 지도·단추에 출발·도착 장소 핀 하나만 놓는다(선·km 없음, query 가 있으면 네이버 주소 찾기로 핀을 옮김).
// 열쇠는 빌드 환경 변수(NEXT_PUBLIC_NAVER_MAP_KEY_ID)로만 받는다.
import { useEffect, useMemo, useRef, useState } from "react";
import type { RaceCourse } from "@/data/race-detail-courses";
import { NAVER_KEY_ID, loadNaver as loadNaverShared, refusedListeners } from "@/components/WebMap";
import { KoreaMap, project, type MapFrame, type MapPin } from "@/components/KoreaMap";
import { attachNaverUX, type WheelMode } from "@/components/map/ux";
import { metersPerPx } from "@/components/map/lod";
import { cumulativeKm, kmText, lineBounds, nearestKm, pointAtKm, turnaround } from "@/lib/race-course";

// ── 이 쪽에서 쓰는 네이버 지도 JS v3 부분 ──
type NLatLng = { lat(): number; lng(): number };
type NBounds = { extend(point: NLatLng): NBounds };
type NMap = {
  fitBounds(bounds: NBounds, margin?: { top: number; right: number; bottom: number; left: number }): void;
  setCenter(center: NLatLng): void;
  setZoom(zoom: number, effect?: boolean): void;
  getZoom(): number;
  morph?(coord: NLatLng, zoom?: number): void;
  setSize?(size: unknown): void;
  destroy(): void;
};
type NService = {
  Status: { OK: unknown };
  geocode(options: { query: string }, callback: (status: unknown, response: { v2?: { addresses?: { x: string; y: string }[] } }) => void): void;
};
type NOverlay = { setMap(map: NMap | null): void; setPosition?(position: NLatLng): void; setIcon?(icon: { content: string; anchor: unknown }): void };
type NMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown> & { center: NLatLng; zoom: number }) => NMap;
  LatLng: new (lat: number, lng: number) => NLatLng;
  LatLngBounds: new (sw: NLatLng, ne: NLatLng) => NBounds;
  Point: new (x: number, y: number) => unknown;
  Size?: new (width: number, height: number) => unknown;
  Marker: new (options: { position: NLatLng; map: NMap | null; title?: string; icon?: { content: string; anchor: unknown }; zIndex?: number; clickable?: boolean }) => NOverlay;
  Polyline: new (options: { map: NMap; path: NLatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: string; strokeLineJoin?: string; zIndex?: number; clickable?: boolean }) => NOverlay;
  Event: { addListener(target: unknown, type: string, listener: (event?: { coord?: NLatLng }) => void): unknown; removeListener(listener: unknown): void };
};
const loadNaver = () => loadNaverShared() as unknown as Promise<NMaps>;

/** 지도에 시키는 일. n 이 바뀔 때마다 한 번. */
export type CourseMapAction = { kind: "fit" } | { kind: "focus"; km: number };
export type CourseMapCommand = CourseMapAction & { n: number };

const FOCUS_ZOOM = 16;
const TICK_ZOOM = 17;
const HOVER_PX = 22;

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const tag = (cls: string, text: string) => `<div class="rdm-tag ${cls}">${escapeHtml(text)}</div>`;
function measure(html: string) {
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
  box.innerHTML = html;
  document.body.append(box);
  const node = box.firstElementChild as HTMLElement | null;
  const size = node ? { w: node.offsetWidth, h: node.offsetHeight } : { w: 0, h: 0 };
  box.remove();
  return size;
}

/** 코스 하나의 미리 센 값(선 누적 km·반환점·범위). */
export function useCourseGeometry(course: RaceCourse) {
  return useMemo(() => {
    const cum = cumulativeKm(course.line);
    const total = cum[cum.length - 1];
    const turn = turnaround(course.line, cum);
    const [s, w, n, e] = lineBounds(course.line);
    // 장소 핀 하나(선 길이 0)는 둘레 동네까지 보이게 더 넓게.
    const least = total < 0.05 ? 0.005 : 0.002;
    const padLat = Math.max((n - s) * 0.08, least), padLng = Math.max((e - w) * 0.08, least);
    return { cum, total, turn, bounds: [s - padLat, w - padLng, n + padLat, e + padLng] as [number, number, number, number] };
  }, [course]);
}

type Props = {
  course: RaceCourse;
  label: string;
  wheel: WheelMode;
  /** 표시할 지점(구간 목록·높이 그래프·지도 위 마우스). null 이면 없음. */
  hoverKm: number | null;
  onHoverKm: (km: number | null) => void;
  command: CourseMapCommand | null;
  className?: string;
  /** 코스 선 대신 출발·도착 장소 핀(course.line[0])만. label 은 핀 글자, query 는 네이버 주소 찾기 말(좌표가 대략일 때만). */
  venue?: { label: string; query?: string | null };
};

export function CourseMap({ course, label, wheel, hoverKm, onHoverKm, command, className, venue }: Props) {
  const geo = useCourseGeometry(course);
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<NMaps | null>(null);
  const [broken, setBroken] = useState(false);
  const naver = Boolean(maps) && !broken;
  const live = useRef({ course, geo, hoverKm, onHoverKm, venue });
  useEffect(() => { live.current = { course, geo, hoverKm, onHoverKm, venue }; });

  // 1) 열쇠가 있을 때만, 지도 상자가 화면에 들어오면 스크립트를 부른다.
  useEffect(() => {
    const node = rootRef.current;
    if (!NAVER_KEY_ID || !node || typeof IntersectionObserver === "undefined") return;
    let alive = true;
    const onRefused = () => { if (alive) setBroken(true); };
    refusedListeners.add(onRefused);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadNaver().then((loaded) => { if (alive) setMaps(loaded); }).catch(() => { if (alive) setBroken(true); });
    }, { rootMargin: "160px" });
    observer.observe(node);
    return () => { alive = false; refusedListeners.delete(onRefused); observer.disconnect(); };
  }, []);

  // 2) 네이버 지도: 지도 하나를 만들고, 코스가 바뀌면 선·표시만 다시 놓는다.
  const nref = useRef<{ map: NMap; maps: NMaps; draw: () => void; here: NOverlay | null; showHere: (km: number | null) => void; fit: () => void; focus: (km: number) => void } | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!maps || !canvas || !root || broken) return;
    let map: NMap;
    try {
      const first = live.current.course.line[0];
      map = new maps.Map(canvas, { center: new maps.LatLng(first[0], first[1]), zoom: 13, scaleControl: false, zoomControl: false, mapDataControl: false });
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    const ux = attachNaverUX(maps, map, root, { wheel });
    // 지도 상자 크기를 네이버 지도에 알려 준다(스타일이 늦게 붙거나 크게 보기에서 크기가 바뀌면, 모른 채로는 선이 상자 일부에서 잘려 그려진다).
    const fitSize = () => { const rect = canvas.getBoundingClientRect(); if (rect.width > 0 && rect.height > 0 && maps.Size) { try { map.setSize?.(new maps.Size(rect.width, rect.height)); } catch { /* 옛 스크립트 */ } } };
    fitSize();
    const sizer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fitSize);
    sizer?.observe(canvas);
    const icon = (content: string) => { const { w, h } = measure(content); return { content, anchor: new maps.Point(w / 2, h / 2) }; };
    let overlays: NOverlay[] = [];
    let ticks: NOverlay[] = [];
    const setTicks = () => { const on = map.getZoom() >= TICK_ZOOM; ticks.forEach((tick) => tick.setMap(on ? map : null)); root.dataset.zoom = String(map.getZoom()); };
    const boundsOf = () => {
      const [s, w, n, e] = live.current.geo.bounds;
      return new maps.LatLngBounds(new maps.LatLng(s, w), new maps.LatLng(n, e));
    };
    const state = {
      map, maps, here: null as NOverlay | null,
      fit: () => map.fitBounds(boundsOf(), { top: 56, right: 24, bottom: 24, left: 24 }),
      focus: (km: number) => {
        const { course: c, geo: g } = live.current;
        const at = pointAtKm(c.line, km, g.cum);
        const coord = new maps.LatLng(at[0], at[1]);
        if (map.morph) map.morph(coord, FOCUS_ZOOM); else { map.setCenter(coord); map.setZoom(FOCUS_ZOOM, true); }
      },
      showHere: (km: number | null) => {
        const { course: c, geo: g } = live.current;
        if (km == null) { state.here?.setMap(null); return; }
        const at = pointAtKm(c.line, km, g.cum);
        const content = tag("rdm-here", `${kmText(km)}km`);
        if (!state.here) state.here = new maps.Marker({ map, position: new maps.LatLng(at[0], at[1]), title: `${kmText(km)}km 지점`, icon: icon(content), zIndex: 60, clickable: false });
        else { state.here.setPosition?.(new maps.LatLng(at[0], at[1])); state.here.setIcon?.(icon(content)); state.here.setMap(map); }
      },
      draw: () => {
        overlays.forEach((item) => item.setMap(null));
        ticks.forEach((item) => item.setMap(null));
        overlays = []; ticks = [];
        const { course: c, geo: g, venue: v } = live.current;
        if (v) {
          const at = c.line[0];
          const pin = new maps.Marker({ map, position: new maps.LatLng(at[0], at[1]), title: v.label, icon: icon(tag("rdm-start rdm-venue", v.label)), zIndex: 40, clickable: false });
          overlays.push(pin);
          state.fit();
          const service = (maps as unknown as { Service?: NService }).Service;
          if (v.query && service) {
            const asked = c;
            service.geocode({ query: v.query }, (status, response) => {
              const hit = status === service.Status.OK ? response.v2?.addresses?.[0] : undefined;
              if (!hit || live.current.course !== asked || nref.current !== state) return;
              const found = new maps.LatLng(Number(hit.y), Number(hit.x));
              pin.setPosition?.(found);
              map.setCenter(found);
              map.setZoom(15, true);
              root.dataset.found = "1";
            });
          }
          setTicks();
          return;
        }
        const path = c.line.map(([lat, lng]) => new maps.LatLng(lat, lng));
        overlays.push(new maps.Polyline({ map, path, strokeColor: "#ffffff", strokeWeight: 9, strokeOpacity: 0.9, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 1, clickable: false }));
        overlays.push(new maps.Polyline({ map, path, strokeColor: "#f35f46", strokeWeight: 5, strokeOpacity: 0.95, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 2, clickable: false }));
        const big = g.total > 12 ? 5 : 0;
        for (let km = 1; km < g.total - 0.3; km += 1) {
          const at = pointAtKm(c.line, km, g.cum);
          const marker = new maps.Marker({ map: null, position: new maps.LatLng(at[0], at[1]), title: `${km}km`, icon: icon(tag("rdm-km", String(km))), zIndex: 10, clickable: false });
          if (big && km % big === 0) { marker.setMap(map); overlays.push(marker); } else ticks.push(marker);
        }
        for (const [index, spot] of (c.water ?? []).entries()) overlays.push(new maps.Marker({ map, position: new maps.LatLng(spot[0], spot[1]), title: `급수대 ${index + 1}`, icon: icon(tag("rdm-water", "급수")), zIndex: 20, clickable: false }));
        if (g.turn) overlays.push(new maps.Marker({ map, position: new maps.LatLng(g.turn.at[0], g.turn.at[1]), title: "반환점", icon: icon(tag("rdm-turn", `반환 ${kmText(g.turn.km)}km`)), zIndex: 30, clickable: false }));
        const start = c.line[0], end = c.line[c.line.length - 1];
        const loop = Math.abs(start[0] - end[0]) + Math.abs(start[1] - end[1]) < 0.001;
        overlays.push(new maps.Marker({ map, position: new maps.LatLng(end[0], end[1]), title: "도착", icon: icon(tag("rdm-end", loop ? "출발·도착" : "도착")), zIndex: 40, clickable: false }));
        if (!loop) overlays.push(new maps.Marker({ map, position: new maps.LatLng(start[0], start[1]), title: "출발", icon: icon(tag("rdm-start", "출발")), zIndex: 41, clickable: false }));
        setTicks();
        state.fit();
        state.showHere(live.current.hoverKm);
      },
    };
    nref.current = state;
    state.draw();
    // 선 위 마우스 → km(선에서 22px 안일 때만).
    let raf = 0;
    const onMove = (event?: { coord?: NLatLng }) => {
      const coord = event?.coord;
      if (!coord) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const { course: c, geo: g, hoverKm: h, onHoverKm: set, venue: v } = live.current;
        if (v) return;
        const hit = nearestKm(c.line, [coord.lat(), coord.lng()], g.cum, h);
        const near = hit.m <= HOVER_PX * metersPerPx(coord.lat(), map.getZoom());
        set(near ? Math.round(hit.km * 10) / 10 : null);
      });
    };
    const listeners = [
      maps.Event.addListener(map, "zoom_changed", setTicks),
      maps.Event.addListener(map, "mousemove", onMove),
      maps.Event.addListener(map, "mouseout", () => live.current.onHoverKm(null)),
    ];
    // 인증 실패(401) 뒤에는 네이버 스크립트 안쪽이 비어 지우기가 던질 수 있다 → 하나씩 감싸 그린 지도로 조용히 돌아간다.
    const quiet = (run: () => void) => { try { run(); } catch { /* 이미 망가진 지도 */ } };
    return () => {
      cancelAnimationFrame(raf);
      sizer?.disconnect();
      listeners.forEach((listener) => quiet(() => maps.Event.removeListener(listener)));
      quiet(() => ux.destroy());
      overlays.forEach((item) => quiet(() => item.setMap(null)));
      ticks.forEach((item) => quiet(() => item.setMap(null)));
      quiet(() => state.here?.setMap(null));
      nref.current = null;
      quiet(() => map.destroy());
    };
  }, [maps, broken, wheel]);

  // 코스가 바뀌면 다시 그린다(네이버). 표시 지점·명령은 따로.
  useEffect(() => { nref.current?.draw(); }, [course]);
  useEffect(() => { nref.current?.showHere(hoverKm); }, [hoverKm]);

  // 3) 그린 지도(열쇠 없음·실패): 같은 선·표시, 명령은 frame 으로.
  const [framed, setFramed] = useState<{ course: RaceCourse; frame: MapFrame; n: number }>(() => ({ course, frame: { key: `fit:${course.distanceLabel}:0`, bounds: geo.bounds }, n: 0 }));
  if (framed.course !== course) setFramed({ course, frame: { key: `fit:${course.distanceLabel}:${framed.n + 1}`, bounds: geo.bounds }, n: framed.n + 1 });
  const frame = framed.frame;
  const setFrame = (next: MapFrame) => setFramed((prev) => ({ ...prev, frame: next }));
  const lastCommand = useRef<number | null>(command?.n ?? null);
  useEffect(() => {
    if (!command || command.n === lastCommand.current) return;
    lastCommand.current = command.n;
    const state = nref.current;
    if (command.kind === "fit") {
      if (state) state.fit(); else setFrame({ key: `fit:${command.n}`, bounds: live.current.geo.bounds });
    } else {
      if (state) state.focus(command.km);
      else { const at = pointAtKm(live.current.course.line, command.km, live.current.geo.cum); setFrame({ key: `km:${command.n}`, view: { lat: at[0], lng: at[1], zoom: FOCUS_ZOOM } }); }
    }
  }, [command]);

  const pins = useMemo<MapPin[]>(() => {
    const out: MapPin[] = [];
    const start = course.line[0];
    if (venue) return [{ id: "start", lat: start[0], lng: start[1], label: venue.label, caption: venue.label, color: "#1d3047", rank: 3 }];
    out.push({ id: "start", lat: start[0], lng: start[1], label: "출발·도착", caption: "출발·도착", color: "#1d3047", rank: 3 });
    if (geo.turn) out.push({ id: "turn", lat: geo.turn.at[0], lng: geo.turn.at[1], label: `반환 ${kmText(geo.turn.km)}km`, caption: `반환 ${kmText(geo.turn.km)}km`, color: "#1d3047", rank: 2 });
    (course.water ?? []).forEach((spot, index) => out.push({ id: `water-${index}`, lat: spot[0], lng: spot[1], label: "급수", caption: "급수", color: "#2f6fe4", rank: 1 }));
    if (hoverKm != null) { const at = pointAtKm(course.line, hoverKm, geo.cum); out.push({ id: "here", lat: at[0], lng: at[1], label: `${kmText(hoverKm)}km`, rank: 9 }); }
    return out;
  }, [course, geo, hoverKm, venue]);
  const lines = useMemo(() => (venue ? [] : [{ id: course.distanceLabel, path: course.line }]), [course, venue]);

  // 그린 지도 위 마우스 → km(그 지도의 평면 좌표로 계산).
  const planeLine = useMemo(() => course.line.map(([lat, lng]) => project(lat, lng)), [course]);
  const onDrawnMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (naver || venue || event.pointerType !== "mouse" || event.buttons) return;
    const svg = rootRef.current?.querySelector<SVGSVGElement>(".kmap > svg");
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    let best = { d: Infinity, km: 0 };
    for (let i = 1; i < planeLine.length; i += 1) {
      const [ax, ay] = planeLine[i - 1], [bx, by] = planeLine[i];
      const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
      const t = len > 0 ? Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.y - ay) * dy) / len)) : 0;
      const d = Math.hypot(ax + dx * t - p.x, ay + dy * t - p.y);
      const km = geo.cum[i - 1] + (geo.cum[i] - geo.cum[i - 1]) * t;
      if (d < best.d - 1e-9 || (Math.abs(d - best.d) < 1e-9 && hoverKm != null && Math.abs(km - hoverKm) < Math.abs(best.km - hoverKm))) best = { d, km };
    }
    const px = best.d * ctm.a;
    onHoverKm(px <= HOVER_PX ? Math.round(best.km * 10) / 10 : null);
  };

  return (
    <div ref={rootRef} className={`rdm rcm${className ? ` ${className}` : ""}`} data-engine={naver ? "naver" : "drawn"} data-line={`${course.distanceLabel}:${venue ? "venue" : course.line.length}`} onPointerMove={onDrawnMove} onPointerLeave={() => { if (!naver) onHoverKm(null); }}>
      {!naver && (
        <KoreaMap
          pins={pins}
          selectedId={hoverKm != null ? "here" : null}
          fit="pins"
          frame={frame}
          lines={lines}
          wheel={wheel}
          label={label}
          controls="full"
          padding={{ top: 52, bottom: 24 }}
          className="rcm-drawn"
        />
      )}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="rdm-canvas" role="region" data-fitcheck-skip aria-label={label} hidden={!naver} />}
    </div>
  );
}
