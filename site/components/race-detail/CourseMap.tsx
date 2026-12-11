"use client";
// 대회 코스 지도 한 장(MASTER_PLAN §15-23·§15-19). 바탕은 늘 네이버 지도(열쇠 빌드), 코스는 그 위 폴리라인.
// 열쇠가 없거나 못 불러오면 같은 선을 그린 지도(KoreaMap) 위에 그린다 — 두 쪽 모두 같은 움직임:
// 끌기, ⌘/Ctrl+휠·손가락 모으기(협조 모드, components/map/ux), +/−, 명령(코스 전체 보기·km 지점으로),
// 선 위에 마우스 → 그 km 를 표시(onHoverKm), 밖에서 받은 km(구간 목록·높이 그래프)는 점으로 표시, 17배율부터 1km 눈금.
// 코스 선이 없는 종목은 venue 를 주면 같은 지도·단추에 출발·도착 장소 핀 하나 + 원(ring)만 놓는다(선·km 없음):
// 장소를 알면 핀 + 종목 거리 반지름 점선 원(칩 "10K · 반지름 2.5km"), 모르면 핀 없이 시·군·구 둘레 점 원 + "?" + 칩 "장소 미정".
// 지도 범위는 선이 있으면 선 전체, 원이 있으면 원 전체(v2 ⑨ "핀만 있으면 종목 거리 반지름"). 출처는 지도 오른쪽 아래 ⓘ 하나.
// 열쇠는 빌드 환경 변수(NEXT_PUBLIC_NAVER_MAP_KEY_ID)로만 받는다.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { RaceCourse } from "@/data/race-detail-courses";
import { NAVER_KEY_ID, loadNaver as loadNaverShared, refusedListeners } from "@/components/WebMap";
import { KoreaMap, project, type MapFrame, type MapPin, type MapRing } from "@/components/KoreaMap";
import { InfoDot } from "@/components/InfoDot";
import { attachNaverUX, type WheelMode } from "@/components/map/ux";
import { addFlowOverlay } from "@/components/map/flow-overlay";
import { flowShape } from "@/lib/course-flow";
import { metersPerPx } from "@/components/map/lod";
import { circleBounds, cumulativeKm, kmText, lineBounds, nearestKm, pointAtKm, turnaround } from "@/lib/race-course";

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
type NOverlay = { setMap(map: NMap | null): void; setPosition?(position: NLatLng): void; setIcon?(icon: { content: string; anchor: unknown }): void };
type NMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown> & { center: NLatLng; zoom: number }) => NMap;
  LatLng: new (lat: number, lng: number) => NLatLng;
  LatLngBounds: new (sw: NLatLng, ne: NLatLng) => NBounds;
  Point: new (x: number, y: number) => unknown;
  Size?: new (width: number, height: number) => unknown;
  Marker: new (options: { position: NLatLng; map: NMap | null; title?: string; icon?: { content: string; anchor: unknown }; zIndex?: number; clickable?: boolean }) => NOverlay;
  Polyline: new (options: { map: NMap; path: NLatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: string; strokeLineJoin?: string; zIndex?: number; clickable?: boolean }) => NOverlay;
  Circle?: new (options: { map: NMap; center: NLatLng; radius: number; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeStyle?: string; fillColor?: string; fillOpacity?: number; clickable?: boolean; zIndex?: number }) => NOverlay;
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

/** 선이 없는 종목의 원: 장소를 알면 종목 거리 반지름(dash), 모르면 시·군·구 둘레(dot). */
export type CourseRing = { radiusKm: number; tone: "dash" | "dot"; chip?: string };
/** 원도 모를 때(거리 없는 종목) 장소 핀 둘레 반지름(km). */
const PIN_ONLY_KM = 1.5;

/** 코스 하나의 미리 센 값(선 누적 km·반환점·범위). 장소 핀 하나(선 길이 0)는 원(없으면 1.5km) 전체가 보이게. */
export function useCourseGeometry(course: RaceCourse, ringKm?: number | null) {
  return useMemo(() => {
    const cum = cumulativeKm(course.line);
    const total = cum[cum.length - 1];
    const turn = turnaround(course.line, cum);
    if (total < 0.05) {
      const [lat, lng] = course.line[0];
      return { cum, total, turn, bounds: circleBounds(lat, lng, ringKm ?? PIN_ONLY_KM) };
    }
    const [s, w, n, e] = lineBounds(course.line);
    const padLat = Math.max((n - s) * 0.08, 0.002), padLng = Math.max((e - w) * 0.08, 0.002);
    return { cum, total, turn, bounds: [s - padLat, w - padLng, n + padLat, e + padLng] as [number, number, number, number] };
  }, [course, ringKm]);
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
  /** 코스 선 대신 출발·도착 장소(course.line[0]). label 은 핀 글자(null = 장소 미정이라 핀 없음), ring 은 그 둘레 원. */
  venue?: { label: string | null; ring?: CourseRing | null };
  /** ⓘ 안에 넣을 출처(코스 출처 · 공식 코스도 링크). 그린 지도는 경계 출처와 같은 ⓘ 하나에. */
  credit?: ReactNode;
};

export function CourseMap({ course, label, wheel, hoverKm, onHoverKm, command, className, venue, credit }: Props) {
  const ring = venue?.ring ?? null;
  const geo = useCourseGeometry(course, ring?.radiusKm);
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
          const center = new maps.LatLng(at[0], at[1]);
          const r = v.ring;
          if (r && maps.Circle) {
            const dot = r.tone === "dot";
            overlays.push(new maps.Circle({ map, center, radius: r.radiusKm * 1000, strokeColor: dot ? "#5c6b80" : "#2f6fe4", strokeWeight: 2, strokeOpacity: 0.9, strokeStyle: dot ? "shortdot" : "dash", fillColor: dot ? "#5c6b80" : "#2f6fe4", fillOpacity: 0.07, clickable: false, zIndex: 5 }));
            if (r.chip) {
              const top = new maps.LatLng(at[0] + r.radiusKm / 111.32, at[1]);
              overlays.push(new maps.Marker({ map, position: top, title: r.chip, icon: icon(tag(`rdm-ring-chip${dot ? " rdm-ring-chip--dot" : ""}`, r.chip)), zIndex: 30, clickable: false }));
            }
            if (dot) overlays.push(new maps.Marker({ map, position: center, title: "장소 미정", icon: icon(tag("rdm-q", "?")), zIndex: 30, clickable: false }));
          }
          if (v.label) overlays.push(new maps.Marker({ map, position: center, title: v.label, icon: icon(tag("rdm-start rdm-venue", v.label)), zIndex: 40, clickable: false }));
          state.fit();
          setTicks();
          return;
        }
        // 선 + 달리는 방향(v2 ⑯-5): 흐르는 화살표 · 출발 ▶ · 도착 깃발 · 반환점 ↩ · 칩 "× N바퀴"를 덧그림 하나로(글 이름표 없음).
        const flow = addFlowOverlay(maps, map, [{ shape: flowShape(c), options: { width: 7 } }]);
        if (flow) overlays.push(flow as NOverlay);
        else {
          const path = c.line.map(([lat, lng]) => new maps.LatLng(lat, lng));
          overlays.push(new maps.Polyline({ map, path, strokeColor: "#ffffff", strokeWeight: 9, strokeOpacity: 0.9, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 1, clickable: false }));
          overlays.push(new maps.Polyline({ map, path, strokeColor: "#f35f46", strokeWeight: 5, strokeOpacity: 0.95, strokeLineCap: "round", strokeLineJoin: "round", zIndex: 2, clickable: false }));
        }
        const big = g.total > 12 ? 5 : 0;
        for (let km = 1; km < g.total - 0.3; km += 1) {
          const at = pointAtKm(c.line, km, g.cum);
          const marker = new maps.Marker({ map: null, position: new maps.LatLng(at[0], at[1]), title: `${km}km`, icon: icon(tag("rdm-km", String(km))), zIndex: 10, clickable: false });
          if (big && km % big === 0) { marker.setMap(map); overlays.push(marker); } else ticks.push(marker);
        }
        for (const [index, spot] of (c.water ?? []).entries()) overlays.push(new maps.Marker({ map, position: new maps.LatLng(spot[0], spot[1]), title: `급수대 ${index + 1}`, icon: icon(tag("rdm-water", "급수")), zIndex: 20, clickable: false }));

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
    if (venue) return venue.label ? [{ id: "start", lat: start[0], lng: start[1], label: venue.label, caption: venue.label, color: "#1d3047", rank: 3 }] : [];
    // 출발 ▶ · 도착 깃발 · 반환점 ↩ 은 선과 함께 그린다(KoreaMap 의 direction 선) — 글 이름표 핀은 두지 않는다.
    (course.water ?? []).forEach((spot, index) => out.push({ id: `water-${index}`, lat: spot[0], lng: spot[1], label: "급수", caption: "급수", color: "#2f6fe4", rank: 1 }));
    if (hoverKm != null) { const at = pointAtKm(course.line, hoverKm, geo.cum); out.push({ id: "here", lat: at[0], lng: at[1], label: `${kmText(hoverKm)}km`, rank: 9 }); }
    return out;
  }, [course, geo, hoverKm, venue]);
  const rings = useMemo<MapRing[]>(() => (ring ? [{ id: "ring", lat: course.line[0][0], lng: course.line[0][1], radiusKm: ring.radiusKm, tone: ring.tone, chip: ring.chip }] : []), [course, ring]);
  const lines = useMemo(() => (venue ? [] : [{ id: course.distanceLabel, path: course.line, direction: course.direction, turnarounds: course.turnarounds, laps: course.laps }]), [course, venue]);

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
    <div ref={rootRef} className={`rdm rcm${className ? ` ${className}` : ""}`} data-engine={naver ? "naver" : "drawn"} data-line={`${course.distanceLabel}:${venue ? "venue" : course.line.length}`} data-ring={ring?.tone} onPointerMove={onDrawnMove} onPointerLeave={() => { if (!naver) onHoverKm(null); }}>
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
          rings={rings}
          creditInfo={credit}
        />
      )}
      {naver && credit && <InfoDot place="map" label="지도 출처">{credit}</InfoDot>}
      {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="rdm-canvas" role="region" data-fitcheck-skip aria-label={label} hidden={!naver} />}
    </div>
  );
}
