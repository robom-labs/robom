"use client";
// 대회 상세의 지도 한 장(페이지마다 지도 1개). 네이버 지도 JS v3 를 쓰고, 열쇠가 없거나 못 불러오면(봇·오프라인 포함) 받은 SVG 대체 지도를 그대로 둔다.
// - 코스 선이 있으면: 네이버 지도 위 폴리라인 + km 표시 + 출발·도착 + 급수대(알 때만).
// - 코스 선이 없으면: 출발 장소 마커. 장소 이름을 네이버 지도 주소 찾기(geocoder)로 찾아보고, 못 찾으면 시·군·구 자리에 핀을 둔다(그렇게 적는다).
// 지도 상자가 화면에 들어왔을 때만 스크립트를 부른다(사용량 아끼기). 열쇠는 빌드 환경 변수(NEXT_PUBLIC_NAVER_MAP_KEY_ID)로만 받는다.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RaceCourse } from "@/data/race-detail-courses";

const NAVER_KEY_ID = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ?? "";
const NAVER_SRC = "https://oapi.map.naver.com/openapi/v3/maps.js";

// ── 이 쪽에서 쓰는 네이버 지도 JS v3 부분만 적은 타입 ──
type LatLng = { readonly __latlng?: never };
type Bounds = { extend(point: LatLng): Bounds };
type MapInstance = { fitBounds(bounds: Bounds, margin?: { top: number; right: number; bottom: number; left: number }): void; setCenter(center: LatLng): void; setZoom(zoom: number): void; destroy(): void };
type Overlay = { setMap(map: MapInstance | null): void };
type Maps = {
  Map: new (element: HTMLElement, options: { center: LatLng; zoom: number; scaleControl?: boolean; mapDataControl?: boolean; zoomControl?: boolean }) => MapInstance;
  LatLng: new (lat: number, lng: number) => LatLng;
  LatLngBounds: new (southWest: LatLng, northEast: LatLng) => Bounds;
  Point: new (x: number, y: number) => unknown;
  Marker: new (options: { position: LatLng; map: MapInstance; title?: string; icon?: { content: string; anchor: unknown }; zIndex?: number }) => Overlay;
  Polyline: new (options: { map: MapInstance; path: LatLng[]; strokeColor: string; strokeWeight: number; strokeOpacity?: number; strokeLineCap?: string; strokeLineJoin?: string }) => Overlay;
  Service?: {
    Status: { OK: unknown };
    geocode(options: { query: string }, callback: (status: unknown, response: { v2?: { addresses?: { x: string; y: string }[] } }) => void): void;
  };
};
type NaverWindow = Window & { naver?: { maps?: Maps }; navermap_authFailure?: () => void };

let loading: Promise<Maps> | null = null;
let refused = false;
/** 열쇠 인증 실패는 스크립트가 온 뒤에 알려질 수도 있어서, 이미 떠 있는 지도에도 알린다. */
const refusedListeners = new Set<() => void>();

/** 네이버 지도 스크립트(주소 찾기 포함)를 한 번만 싣는다. 실패하면 reject → SVG 대체 지도로 남는다. */
function loadNaver(): Promise<Maps> {
  const win = window as NaverWindow;
  if (refused) return Promise.reject(new Error("naver map refused"));
  if (win.naver?.maps) return Promise.resolve(win.naver.maps);
  if (loading) return loading;
  loading = new Promise<Maps>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { loading = null; script.remove(); reject(new Error("naver map unavailable")); };
    const timer = window.setTimeout(fail, 12_000);
    win.navermap_authFailure = () => { refused = true; window.clearTimeout(timer); fail(); refusedListeners.forEach((listener) => listener()); };
    script.src = `${NAVER_SRC}?ncpKeyId=${encodeURIComponent(NAVER_KEY_ID)}&submodules=geocoder`;
    script.async = true;
    script.onload = () => { window.clearTimeout(timer); const maps = win.naver?.maps; if (maps) resolve(maps); else fail(); };
    script.onerror = () => { window.clearTimeout(timer); fail(); };
    document.head.append(script);
  });
  return loading;
}

const DEG = Math.PI / 180;
function meters(a: readonly [number, number], b: readonly [number, number]) {
  const h = Math.sin(((b[0] - a[0]) * DEG) / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(((b[1] - a[1]) * DEG) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

/** 선을 따라 every km 마다의 자리. */
export function kmMarks(line: readonly (readonly [number, number])[], every: number) {
  const marks: { km: number; at: readonly [number, number] }[] = [];
  let done = 0;
  let next = every * 1000;
  for (let index = 1; index < line.length; index += 1) {
    const step = meters(line[index - 1], line[index]);
    while (step > 0 && done + step >= next) {
      const t = (next - done) / step;
      marks.push({ km: next / 1000, at: [line[index - 1][0] + (line[index][0] - line[index - 1][0]) * t, line[index - 1][1] + (line[index][1] - line[index - 1][1]) * t] });
      next += every * 1000;
    }
    done += step;
  }
  return marks;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const tag = (cls: string, text: string) => `<div class="rdm-tag ${cls}">${escapeHtml(text)}</div>`;

/** 표시 하나의 실제 크기(px)를 재서 가운데를 그 자리에 맞춘다(넘쳐 보이지 않게). */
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

type Props = {
  label: string;
  /** 지도를 못 쓸 때 보여 줄 SVG 지도. */
  fallback: ReactNode;
} & (
  | { mode: "course"; course: RaceCourse }
  | { mode: "start"; center: { lat: number; lng: number }; venueQuery: string | null; venueName: string | null; placeLabel: string }
);

export function RaceNaverMap(props: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [maps, setMaps] = useState<Maps | null>(null);
  const [broken, setBroken] = useState(false);
  const [found, setFound] = useState(false);
  const propsRef = useRef(props);
  useEffect(() => { propsRef.current = props; });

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

  // 2) 지도를 만들고 코스 선 또는 출발 장소 마커를 놓는다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!maps || !canvas || broken) return;
    const current = propsRef.current;
    const overlays: Overlay[] = [];
    let map: MapInstance;
    let alive = true;
    const icon = (content: string) => { const { w, h } = measure(content); return { content, anchor: new maps.Point(w / 2, h / 2) }; };
    try {
      const first = current.mode === "course" ? current.course.line[0] : [current.center.lat, current.center.lng] as const;
      map = new maps.Map(canvas, { center: new maps.LatLng(first[0], first[1]), zoom: current.mode === "course" ? 13 : 12, scaleControl: false, zoomControl: false });
    } catch {
      queueMicrotask(() => setBroken(true));
      return;
    }
    if (current.mode === "course") {
      const { course } = current;
      const path = course.line.map(([lat, lng]) => new maps.LatLng(lat, lng));
      overlays.push(new maps.Polyline({ map, path, strokeColor: "#f35f46", strokeWeight: 6, strokeOpacity: 0.95, strokeLineCap: "round", strokeLineJoin: "round" }));
      const every = course.distanceKm <= 12 ? 1 : 5;
      for (const mark of kmMarks(course.line, every)) {
        if (mark.km >= course.distanceKm - 0.3) continue;
        overlays.push(new maps.Marker({ map, position: new maps.LatLng(mark.at[0], mark.at[1]), title: `${mark.km}km`, icon: icon(tag("rdm-km", String(mark.km))), zIndex: 10 }));
      }
      for (const [index, spot] of (course.water ?? []).entries()) {
        overlays.push(new maps.Marker({ map, position: new maps.LatLng(spot[0], spot[1]), title: `급수대 ${index + 1}`, icon: icon(tag("rdm-water", "급수")), zIndex: 20 }));
      }
      const start = course.line[0];
      const end = course.line.at(-1)!;
      const loop = meters(start, end) < 80;
      overlays.push(new maps.Marker({ map, position: new maps.LatLng(end[0], end[1]), title: "도착", icon: icon(tag("rdm-end", loop ? "출발·도착" : "도착")), zIndex: 30 }));
      if (!loop) overlays.push(new maps.Marker({ map, position: new maps.LatLng(start[0], start[1]), title: "출발", icon: icon(tag("rdm-start", "출발")), zIndex: 31 }));
      const bounds = new maps.LatLngBounds(path[0], path[0]);
      path.forEach((point) => bounds.extend(point));
      map.fitBounds(bounds, { top: 40, right: 30, bottom: 30, left: 30 });
    } else {
      const { center, venueQuery, venueName, placeLabel } = current;
      const place = (lat: number, lng: number, text: string) => {
        overlays.push(new maps.Marker({ map, position: new maps.LatLng(lat, lng), title: text, icon: icon(tag("rdm-start", text)), zIndex: 30 }));
      };
      // 먼저 시·군·구 자리를 보여 주고(넓게), 장소 이름을 찾으면 그 자리로 옮긴다.
      place(center.lat, center.lng, placeLabel);
      map.setZoom(11);
      if (venueQuery && maps.Service) {
        maps.Service.geocode({ query: venueQuery }, (status, response) => {
          const hit = status === maps.Service!.Status.OK ? response.v2?.addresses?.[0] : undefined;
          if (!alive || !hit) return;
          overlays.splice(0).forEach((overlay) => overlay.setMap(null));
          place(Number(hit.y), Number(hit.x), venueName ?? "출발 장소");
          map.setCenter(new maps.LatLng(Number(hit.y), Number(hit.x)));
          map.setZoom(15);
          setFound(true);
        });
      }
    }
    return () => {
      alive = false;
      overlays.forEach((overlay) => overlay.setMap(null));
      map.destroy();
    };
  }, [maps, broken]);

  const naver = Boolean(maps) && !broken;
  return (
    <>
      <div ref={rootRef} className="rdm" data-engine={naver ? "naver" : "drawn"}>
        {!naver && props.fallback}
        {NAVER_KEY_ID && !broken && <div ref={canvasRef} className="rdm-canvas" role="region" aria-label={props.label} hidden={!naver} />}
      </div>
      {props.mode === "start" && (
        <p className="rd-start-note">
          {found ? `핀은 네이버 지도에서 찾은 ${props.venueName} 자리예요 · 모이는 곳은 공식 안내를 따라 주세요` : `핀은 ${props.placeLabel} 자리예요${props.venueName ? " · 정확한 모이는 곳은 공식 안내를 따라 주세요" : ""}`}
        </p>
      )}
    </>
  );
}
