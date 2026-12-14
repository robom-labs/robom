"use client";
// 그려서 보여 주는 한국 지도(시·도 경계 SVG + 좌표 핀). 지도 열쇠가 없거나 봇·자바스크립트 없는 환경에서도 보인다.
// 경계 출처는 data/korea-map.json 의 credit(통계청 SGIS → vuski/admdongkor, CC BY 4.0)이며 지도 아래에 늘 표시한다.
// 네이버 지도처럼 움직인다(MASTER_PLAN §15-19): 휠 확대(커서 자리 중심) · 끌어서 이동 · 두 번 눌러 확대 · 손가락 모으기 · +/− · 키보드,
// 배율 6~19, 배율마다 보이는 것(components/map/lod.ts) — 시·도 동그라미 → 묶음 → 핀 → 이름표 → 코스 선 굵게·1km·편의 시설.
// 핀과 글자는 px 크기로 그린 뒤 배율만큼 줄여(scale) 어느 배율에서도 같은 눈 크기(글자 12~14px)로 또렷하게 보인다.
import { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import map from "@/data/korea-map.json";
import { AMENITIES, AMENITY_COLOR, AMENITY_GLYPH, type AmenityId } from "./map/glyphs";
import {
  MAX_ZOOM, MIN_ZOOM, kmTicks, lodItems, mapMode, modeFeatures, textWidth,
  type LodItem, type MapBounds, type MapFrame, type MapLine, type MapPin, type MapView,
} from "./map/lod";
import { attachMapUX, type WheelMode } from "./map/ux";
import { flowSvg } from "./map/course-flow-svg";
import { flowShape } from "@/lib/course-flow";
import { InfoDot } from "./InfoDot";
import "./korea-map.css";

export type { MapFrame, MapLine, MapPin, MapView } from "./map/lod";
/** 지도 위에 겹쳐 놓은 것(카드 등)이 가리는 자리(px). 핀이 그 밑으로 들어가지 않게 비워 둔다. */
export type MapPadding = { top?: number; right?: number; bottom?: number; left?: number };
/** 지도가 멈췄을 때 알려 주는 자리와 보이는 범위. */
export type MapViewState = { view: MapView; bounds: MapBounds };
/** 지도에게 묻는 길: view() = 누르는 순간 지금 보이는 자리(멈춤 알림을 기다리지 않음). 아직 크기를 못 쟀으면 null. */
export type MapHandle = { view(): MapViewState | null };
/** 지도 위 원 하나(km 반지름). dash = 종목 거리 반지름(장소를 앎), dot = 장소를 모름(시·군·구 둘레, 가운데 "?"). chip 은 원 위 칩 글. */
export type MapRing = { id: string; lat: number; lng: number; radiusKm: number; tone: "dash" | "dot"; chip?: string };

const { kx, ox, ky, oy } = map.projection;
const [BOX_W, BOX_H] = map.box;
/** 땅이 그려진 범위(지도 틀 좌표). */
const LAND = { x0: 20, y0: 10, x1: 380, y1: 510 };
const DOT_R = 6.5;
/** 지도 틀 1칸 = 1px 일 때의 네이버 배율. 배율 = log2(k) + Z0. */
const Z0 = Math.log2((kx * 360) / 256);
const kOfZoom = (zoom: number) => 2 ** (zoom - Z0);
const zoomOfK = (k: number) => Math.log2(k) + Z0;
/** 범위에 맞출 때 가장 가까이(한 점만 있어도 동네가 보이게). */
const FIT_MAX_ZOOM = 14;

/** 위도·경도를 지도 틀(400×520) 좌표로 바꾼다. */
export function project(lat: number, lng: number): [number, number] {
  return [lng * kx + ox, lat * ky + oy];
}
const unproject = (x: number, y: number) => ({ lat: (y - oy) / ky, lng: (x - ox) / kx });

/** 시·도 이름표 자리의 위도·경도(시·도마다 핀 하나를 놓을 때 쓴다). */
export function sidoLabelPoint(name: string): { lat: number; lng: number } | null {
  const shape = map.sido.find((item) => item.name === name);
  return shape ? unproject(shape.label[0], shape.label[1]) : null;
}
/** 핀 옆 지역 이름 글자. 12면 WebKit 768px 폭에서 svg가 조금 줄어 11.2px로 그려져(fitcheck small) 13으로 둔다. */
const CAPTION_SIZE = 13;
/** 전국 배율 시·도 동그라미 자리: 이름표 자리에서 가까이 붙은 시·도(서울·인천·경기, 대전·세종)는 조금 벌린다(위도, 경도 도). */
const BUBBLE_NUDGE: Record<string, readonly [number, number]> = { 서울: [0.1, 0.02], 인천: [0, -0.2], 경기: [-0.18, 0.2], 세종: [0.12, -0.1], 대전: [-0.1, 0.1] };
export function sidoBubblePoint(name: string) {
  const point = sidoLabelPoint(name);
  if (!point) return null;
  const [dLat, dLng] = BUBBLE_NUDGE[name] ?? [0, 0];
  return { lat: point.lat + dLat, lng: point.lng + dLng };
}

export const KOREA_MAP_CREDIT: string = map.credit;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const isCount = (pin: MapPin) => Boolean(pin.count);
const GLYPH_R = 11;
const pinRadius = (pin: LodItem) => (pin.kind === "bubble" ? (pin.count! > 99 ? 19 : 17) : isCount(pin) ? (pin.count! > 99 ? 14 : 12) : pin.glyph ? GLYPH_R : DOT_R);

type Box = { x0: number; y0: number; x1: number; y1: number };
/** 보여 줄 범위(viewBox). k 는 배율(px/칸)이고, 상자 크기를 재기 전(서버 렌더)에는 null 이다. */
type View = { x: number; y: number; w: number; h: number; k: number | null };
const sameView = (a: View, b: View) => Math.abs(a.x - b.x) < 0.05 && Math.abs(a.y - b.y) < 0.05 && Math.abs(a.w - b.w) < 0.05;
const MOVE_MS = 340;
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const DRAG_PX = 4;

/** 그린 지도의 움직임 상태: 가야 할 곳(target)과 가는 중(from·now), 사람이 옮긴 자리(user). */
type Motion = { target: View; sizeKey: string; frameKey: string; from: View | null; now: View | null; user: View | null };

export function KoreaMap({
  pins, selectedId, onSelect, sido, fit = "korea", label, className, names, padding, frame, lod = false, wheel = "cooperative",
  lines, amenities, onView, onHome, controls = "full", interactive = true, credits, creditInfo, rings, ref,
}: {
  pins: readonly MapPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** 강조할 시·도 이름(예: "부산"). */
  sido?: string | null;
  /** "korea" 전국, "pins" 핀이 모인 곳으로 당겨 보기(frame 이 없을 때). */
  fit?: "korea" | "pins";
  label: string;
  className?: string;
  /** 시·도 이름을 지도에 적을지. 기본은 전국 보기에서만 적는다. */
  names?: boolean;
  padding?: MapPadding;
  /** 어디를 보일지(key 가 바뀔 때만 옮긴다). 없으면 fit 으로 정한다. */
  frame?: MapFrame;
  /** 배율별 보기(시·도 동그라미 → 묶음 → 핀 → 이름표). */
  lod?: boolean;
  wheel?: WheelMode;
  /** 코스 선(가까이 가면 굵게 + 1km). */
  lines?: readonly MapLine[];
  /** 켜 둔 편의 시설 층(17배율부터 핀 옆 점). */
  amenities?: readonly AmenityId[];
  onView?: (state: MapViewState) => void;
  /** 있으면 "전국 보기" 단추를 두고, 누르면 전국으로 돌아간 뒤 부른다. */
  onHome?: () => void;
  controls?: "full" | "zoom" | "none";
  /** false 면 움직이지 않는 그림(아주 작은 미리 보기). */
  interactive?: boolean;
  /** 지도 출처 줄 앞에 더 적을 글(코스 선을 그렸을 때 "코스 © OpenStreetMap 기여자" 등). */
  credits?: readonly string[];
  /** 있으면 출처 상자 대신 ⓘ 단추 하나(누르면 이 글 + 경계 출처). 지도 위를 가리지 않는다(v2 5 대회 B-8). */
  creditInfo?: ReactNode;
  /** 원(선이 없는 종목의 반지름 · 장소 미정 둘레). */
  rings?: readonly MapRing[];
  /** 지금 자리를 읽는 길(MapHandle). */
  ref?: Ref<MapHandle>;
}) {
  const figureRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [creditOpen, setCreditOpen] = useState(false);
  const creditId = useId();
  const extraCredit = credits?.length ? [...new Set(credits)].join(" · ") : "";

  useEffect(() => {
    const node = svgRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 40 || rect.height < 40) return;
      setSize((prev) => (prev && Math.abs(prev.w - rect.width) < 1 && Math.abs(prev.h - rect.height) < 1 ? prev : { w: rect.width, h: rect.height }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const padTop = padding?.top ?? 0;
  const padRight = padding?.right ?? 0;
  const padBottom = padding?.bottom ?? 0;
  const padLeft = padding?.left ?? 0;

  // 어디를 보일지: frame 이 없으면 fit 으로(핀이 바뀌면 다시 맞춘다 — 예전과 같은 동작).
  const fitPoints = useMemo(() => pins.map((pin) => project(pin.lat, pin.lng)), [pins]);
  const autoKey = fit === "pins" ? `pins:${pins.map((pin) => pin.id).join(",")}` : "korea";
  const frameKey = frame?.key ?? autoKey;
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const fitRef = useRef({ fit, fitPoints });
  fitRef.current = { fit, fitPoints };

  // 가야 할 범위(viewBox). frame key·상자 크기·덮는 칸(padding)이 바뀔 때만 다시 센다.
  const target = useMemo<View>(() => {
    const current = frameRef.current;
    const { fit: fitNow, fitPoints: points } = fitRef.current;
    let box: Box | null = null;
    let center: [number, number] | null = null;
    let kWant: number | null = null;
    let kCap = 8;
    if (current?.view) {
      center = project(current.view.lat, current.view.lng);
      kWant = kOfZoom(clamp(current.view.zoom, MIN_ZOOM, MAX_ZOOM));
    } else if (current?.bounds) {
      const [s, w, n, e] = current.bounds;
      const [x0, y1] = project(s, w);
      const [x1, y0] = project(n, e);
      box = { x0, y0, x1, y1 };
      kCap = kOfZoom(current.maxZoom ?? FIT_MAX_ZOOM);
    } else if (!current?.korea && fitNow === "pins" && points.length) {
      const xs = points.map((point) => point[0]);
      const ys = points.map((point) => point[1]);
      box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
      kCap = 16;
    }
    const located = Boolean(box || center);
    if (!box && !center) box = LAND;
    if (center) box = { x0: center[0], y0: center[1], x1: center[0], y1: center[1] };
    const b = box!;
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    if (!size) {
      if (!located) return { x: 0, y: 0, w: BOX_W, h: BOX_H, k: null };
      // 너무 좁게 당기지 않고(최소 약 40km), 흔한 화면 비율(4:3)에 맞춘다.
      let w = kWant ? Math.max(640 / kWant, 44) : Math.max(b.x1 - b.x0 + 28, 44);
      let h = kWant ? (w * 3) / 4 : Math.max(b.y1 - b.y0 + 28, 33);
      if (w / h < 4 / 3) w = (h * 4) / 3; else h = (w * 3) / 4;
      return { x: cx - w / 2, y: cy - h / 2, w, h, k: null };
    }
    const edge = located ? 30 : 12;
    const roomW = Math.max(size.w - padLeft - padRight - edge * 2, 80);
    const roomH = Math.max(size.h - padTop - padBottom - edge * 2, 80);
    const k = kWant ?? Math.min(roomW / Math.max(b.x1 - b.x0, 1), roomH / Math.max(b.y1 - b.y0, 1), kCap);
    const w = size.w / k;
    const h = size.h / k;
    // 정한 자리(view)는 상자 가운데 그대로(주소에 저장한 자리가 새로고침마다 밀리지 않게), 범위 맞추기는 덮는 칸을 비켜서.
    if (kWant) return { x: cx - w / 2, y: cy - h / 2, w, h, k };
    return { x: cx - (padLeft - padRight) / (2 * k) - w / 2, y: cy - (padTop - padBottom) / (2 * k) - h / 2, w, h, k };
    // frameKey 로 frame·fit 이 바뀐 때를 안다(frame 객체가 새로 만들어져도 key 가 같으면 다시 맞추지 않는다).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey, size, padTop, padRight, padBottom, padLeft]);

  // 가장 멀리 볼 수 있는 배율 = 전국이 꽉 차게 보이는 배율(그보다 멀리 가면 바다·이웃 나라만 넓어진다).
  const kMin = useMemo(() => {
    if (!size) return kOfZoom(MIN_ZOOM);
    // 덮는 칸(padding)을 비우고 맞춘 처음 자리가 그보다 멀면 거기까지.
    return Math.min((size.w - 24) / (LAND.x1 - LAND.x0), (size.h - 24) / (LAND.y1 - LAND.y0), target.k ?? Infinity);
  }, [size, target.k]);
  const kMax = kOfZoom(MAX_ZOOM);

  // 범위가 바뀌면 지금 보이는 곳에서 새 범위로 부드럽게 옮긴다(상자 크기가 바뀐 때와 첫 측정은 바로 맞춘다).
  // 사람이 옮긴 자리(user)는 frame key 가 바뀔 때까지 지킨다(상자 크기가 바뀌면 같은 가운데·배율로 다시 잰다).
  const sizeKey = size ? `${Math.round(size.w)}x${Math.round(size.h)}` : "";
  const [motion, setMotion] = useState<Motion>({ target, sizeKey, frameKey, from: null, now: null, user: null });
  let current = motion;
  if (motion.target !== target || motion.sizeKey !== sizeKey || motion.frameKey !== frameKey) {
    const shown = motion.user ?? motion.now ?? motion.target;
    if (motion.frameKey === frameKey && motion.user && size && motion.user.k) {
      const { user } = motion;
      const cx = user.x + user.w / 2;
      const cy = user.y + user.h / 2;
      const w = size.w / user.k!;
      const h = size.h / user.k!;
      current = { target, sizeKey, frameKey, from: null, now: null, user: { x: cx - w / 2, y: cy - h / 2, w, h, k: user.k } };
    } else {
      const smooth = motion.sizeKey === sizeKey && Boolean(target.k && shown.k) && !sameView(shown, target);
      current = { target, sizeKey, frameKey, from: smooth ? shown : null, now: smooth ? shown : null, user: null };
    }
    setMotion(current);
  }
  const from = current.from;
  useEffect(() => {
    if (!from) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let frameId = requestAnimationFrame(function step(now: number) {
      const t = still ? 1 : Math.min((now - started) / MOVE_MS, 1);
      if (t >= 1) { setMotion((prev) => (prev.target === target ? { ...prev, from: null, now: null } : prev)); return; }
      const eased = 1 - (1 - t) ** 3;
      // 폭은 배율로(같은 빠르기로 당겨지게), 자리는 폭에 맞춰 옮긴다.
      const ratio = target.w / from.w;
      const left = Math.abs(ratio - 1) < 0.002 ? 1 - eased : (from.w * ratio ** eased - target.w) / (from.w - target.w);
      const w = target.w + (from.w - target.w) * left;
      const view: View = { x: target.x + (from.x - target.x) * left, y: target.y + (from.y - target.y) * left, w, h: target.h + (from.h - target.h) * left, k: target.k && from.k ? (target.k * target.w) / w : target.k };
      setMotion((prev) => (prev.target === target && !prev.user ? { ...prev, now: view } : prev));
      frameId = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frameId);
  }, [from, target]);
  const view = current.user ?? current.now ?? target;
  const moving = !current.user && Boolean(current.now);

  // 화면 1px 이 지도 몇 칸인지. 핀과 글자는 px 로 그린 뒤 이 값으로 줄여 늘 같은 크기로 보이게 한다.
  // 크기를 재기 전(서버 렌더)에는 가장 좁은 폭 360px 로 어림한다(지도 상자가 그보다 넓으면 글자가 12px 아래로 줄지 않게).
  const unit = view.k ? 1 / view.k : view.w / 360;
  // 크기를 재기 전(서버 렌더)에는 600px 폭으로 어림한다.
  const zoom = zoomOfK(view.k ?? 600 / view.w);
  const mode = mapMode(zoom);
  const features = modeFeatures(mode);
  const bounds = useMemo<MapBounds | null>(() => {
    if (!view.k) return null;
    const nw = unproject(view.x, view.y);
    const se = unproject(view.x + view.w, view.y + view.h);
    return [se.lat, nw.lng, nw.lat, se.lng];
  }, [view.x, view.y, view.w, view.k, view.h]);

  // ── 사람이 움직이기: 배율 바꾸기·옮기기(지도 엔진) ──
  const liveRef = useRef({ view, size, kMin });
  useEffect(() => { liveRef.current = { view, size, kMin }; });
  const setUser = useCallback((next: View) => {
    const keep = (v: View): View => {
      // 땅에서 너무 멀리 가지 않게 가운데를 땅 범위(+ 여유) 안에 둔다.
      const cx = clamp(v.x + v.w / 2, LAND.x0 - 40, LAND.x1 + 40);
      const cy = clamp(v.y + v.h / 2, LAND.y0 - 40, LAND.y1 + 40);
      return { ...v, x: cx - v.w / 2, y: cy - v.h / 2 };
    };
    const kept = keep(next);
    liveRef.current = { ...liveRef.current, view: kept };
    setMotion((prev) => ({ ...prev, from: null, now: null, user: kept }));
  }, []);
  const zoomBy = useCallback((delta: number, at?: { x: number; y: number }) => {
    const { view: v, size: s, kMin: lo } = liveRef.current;
    if (!v.k || !s) return;
    const k1 = clamp(v.k * 2 ** delta, lo, kMax);
    if (Math.abs(k1 - v.k) < 1e-9) return;
    const ax = at?.x ?? s.w / 2;
    const ay = at?.y ?? s.h / 2;
    const mx = v.x + ax / v.k;
    const my = v.y + ay / v.k;
    setUser({ x: mx - ax / k1, y: my - ay / k1, w: s.w / k1, h: s.h / k1, k: k1 });
  }, [kMax, setUser]);
  const panBy = useCallback((dx: number, dy: number) => {
    const { view: v } = liveRef.current;
    if (!v.k) return;
    setUser({ ...v, x: v.x + dx / v.k, y: v.y + dy / v.k });
  }, [setUser]);
  /** 범위가 다 보이게 옮긴다(묶음·시·도 동그라미를 누를 때). */
  const showBounds = useCallback((points: readonly { lat: number; lng: number }[]) => {
    const { size: s } = liveRef.current;
    if (!s || !points.length) return;
    const xy = points.map((point) => project(point.lat, point.lng));
    const xs = xy.map((p) => p[0]);
    const ys = xy.map((p) => p[1]);
    const roomW = Math.max(s.w - padLeft - padRight - 120, 80);
    const roomH = Math.max(s.h - padTop - padBottom - 120, 80);
    const k = clamp(Math.min(roomW / Math.max(Math.max(...xs) - Math.min(...xs), 0.01), roomH / Math.max(Math.max(...ys) - Math.min(...ys), 0.01)), liveRef.current.kMin, kOfZoom(16));
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2 - (padLeft - padRight) / (2 * k);
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2 - (padTop - padBottom) / (2 * k);
    setUser({ x: cx - s.w / k / 2, y: cy - s.h / k / 2, w: s.w / k, h: s.h / k, k });
  }, [padTop, padRight, padBottom, padLeft, setUser]);

  // 단추·휠·키보드(공통 지도 움직임, components/map/ux.ts)
  const onHomeRef = useRef(onHome);
  useEffect(() => { onHomeRef.current = onHome; });
  const hasHome = Boolean(onHome);
  const uxRef = useRef<ReturnType<typeof attachMapUX> | null>(null);
  useEffect(() => {
    const host = figureRef.current;
    if (!host || !interactive) return;
    const ux = attachMapUX(host, {
      getView() {
        const { view: v } = liveRef.current;
        if (!v.k) return null;
        return { ...unproject(v.x + v.w / 2, v.y + v.h / 2), zoom: zoomOfK(v.k) };
      },
      zoomBy,
      panBy,
      home: hasHome ? () => {
        const { size: s } = liveRef.current;
        if (s) {
          const k = Math.min((s.w - 24) / (LAND.x1 - LAND.x0), (s.h - 24) / (LAND.y1 - LAND.y0), 8);
          setUser({ x: (LAND.x0 + LAND.x1) / 2 - s.w / k / 2, y: (LAND.y0 + LAND.y1) / 2 - s.h / k / 2, w: s.w / k, h: s.h / k, k });
        }
        onHomeRef.current?.();
      } : undefined,
      minZoom: () => zoomOfK(liveRef.current.kMin),
    }, { wheel, controls, scaleAt: "left" });
    uxRef.current = ux;
    return () => { ux.destroy(); uxRef.current = null; };
  }, [interactive, wheel, controls, hasHome, zoomBy, panBy, setUser]);
  useEffect(() => { uxRef.current?.setInset({ top: padTop, right: padRight, bottom: padBottom, left: padLeft }); }, [padTop, padRight, padBottom, padLeft]);
  useEffect(() => { uxRef.current?.refresh(); }, [view]);
  // 축척 막대는 아래 출처 글 위에(출처 글 높이는 폭 따라 1~2줄).
  useEffect(() => {
    const credit = figureRef.current?.querySelector<HTMLElement>(".kmap-credit");
    const visible = credit && credit.getClientRects().length > 0;
    figureRef.current?.style.setProperty("--kmap-credit-h", visible ? `${credit.offsetHeight + 8}px` : "0px");
  }, [size, creditOpen, extraCredit]);

  // 누르는 순간 지금 자리(사람이 막 옮겨 아직 멈춤을 안 알린 자리도). 휠·끌기·글쇠는 liveRef 를 바로 바꾼다.
  useImperativeHandle(ref, () => ({
    view() {
      const v = liveRef.current.view;
      if (!v.k) return null;
      const nw = unproject(v.x, v.y);
      const se = unproject(v.x + v.w, v.y + v.h);
      return { view: { ...unproject(v.x + v.w / 2, v.y + v.h / 2), zoom: zoomOfK(v.k) }, bounds: [se.lat, nw.lng, nw.lat, se.lng] };
    },
  }), []);

  // 지도가 멈추면 자리·범위를 알린다(목록이 지도 안 장소로 따라 바뀌게, 주소에 저장).
  // 사람이 그새 지도를 움직였으면(휠·끌기·글쇠는 liveRef 를 바로 바꾸고, 다시 그리기·이 타이머 지우기는 그 뒤에 온다) 지난 자리는 알리지 않는다:
  // 안 그러면 "사람이 옮긴 멈춤"으로 지난 자리(예: 전국)가 잡혀 "이 지역에서 다시 찾기"가 그 넓은 자리로 찾는다.
  const onViewRef = useRef(onView);
  useEffect(() => { onViewRef.current = onView; });
  useEffect(() => {
    if (moving || !view.k || !bounds) return;
    const timer = window.setTimeout(() => {
      if (liveRef.current.view !== view) return;
      onViewRef.current?.({ view: { ...unproject(view.x + view.w / 2, view.y + view.h / 2), zoom: zoomOfK(view.k!) }, bounds });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [moving, view, bounds]);

  // 고른 핀이 화면 밖(또는 덮는 칸 밑)이면 그리로 옮긴다(목록에서 골랐을 때).
  const selectedPin = pins.find((pin) => pin.id === selectedId) ?? null;
  const selLat = selectedPin?.lat;
  const selLng = selectedPin?.lng;
  useEffect(() => {
    const { view: v, size: s } = liveRef.current;
    if (selLat === undefined || selLng === undefined || !v.k || !s) return;
    const [px, py] = project(selLat, selLng);
    const sx = (px - v.x) * v.k;
    const sy = (py - v.y) * v.k;
    if (sx >= padLeft + 24 && sx <= s.w - padRight - 24 && sy >= padTop + 40 && sy <= s.h - padBottom - 24) return;
    const k = v.k;
    const cx = px - (padLeft - padRight) / (2 * k);
    const cy = py - (padTop - padBottom) / (2 * k);
    setUser({ ...v, x: cx - v.w / 2, y: cy - v.h / 2 });
  }, [selLat, selLng, padTop, padRight, padBottom, padLeft, setUser]);

  // ── 끌기·손가락 모으기·두 번 눌러 확대 ──
  const pointers = useRef(new Map<number, { x: number; y: number; sx: number; sy: number }>());
  const dragRef = useRef<{ moved: boolean; pinch: number | null }>({ moved: false, pinch: null });
  const suppressClick = useRef(false);
  const local = (event: { clientX: number; clientY: number }) => {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : { x: 0, y: 0 };
  };
  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!interactive || (event.pointerType === "mouse" && event.button !== 0)) return;
    const at = local(event);
    pointers.current.set(event.pointerId, { ...at, sx: at.x, sy: at.y });
    if (pointers.current.size === 1) dragRef.current = { moved: false, pinch: null };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      dragRef.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      dragRef.current.moved = true;
    }
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const point = pointers.current.get(event.pointerId);
    if (!point) return;
    const at = local(event);
    if (pointers.current.size >= 2 && dragRef.current.pinch) {
      point.x = at.x; point.y = at.y;
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 0) zoomBy(Math.log2(dist / dragRef.current.pinch), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      dragRef.current.pinch = dist;
      return;
    }
    if (!dragRef.current.moved && Math.hypot(at.x - point.sx, at.y - point.sy) < DRAG_PX) return;
    if (!dragRef.current.moved) {
      dragRef.current.moved = true;
      try { svgRef.current?.setPointerCapture(event.pointerId); } catch { /* 이미 놓음 */ }
    }
    panBy(point.x - at.x, point.y - at.y);
    point.x = at.x; point.y = at.y;
  };
  const onPointerEnd = (event: PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size < 2) dragRef.current.pinch = null;
    if (dragRef.current.moved && pointers.current.size === 0) {
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
  };
  const onClickCapture = (event: ReactMouseEvent) => { if (suppressClick.current) { event.stopPropagation(); event.preventDefault(); } };
  const onDoubleClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (!interactive) return;
    event.preventDefault();
    zoomBy(event.shiftKey ? -1 : 1, local(event));
  };

  // ── 배율에 맞춰 보일 것(components/map/lod.ts) ──
  const lodResult = useMemo(() => lodItems(pins, zoom, { lod, keep: selectedId, bounds: size ? bounds : null, pointOf: sidoBubblePoint }),
    [pins, zoom, lod, selectedId, bounds, size]);
  const groups = lodResult.groups;
  const items = lodResult.items;

  // 묶음 핀끼리 겹치면 조금씩 밀어 낸다(수도권·충청권처럼 시·도가 붙어 있는 곳).
  const placed = useMemo(() => {
    const k = view.k;
    const list = items.map((item) => { const [x, y] = project(item.lat, item.lng); return { pin: item, x, y }; });
    if (!k) return list;
    const counted = list.filter((item) => isCount(item.pin));
    for (let round = 0; round < 16; round += 1) {
      let moved = false;
      for (let i = 0; i < counted.length; i += 1) {
        for (let j = i + 1; j < counted.length; j += 1) {
          const a = counted[i];
          const b = counted[j];
          const need = (pinRadius(a.pin) + pinRadius(b.pin) + 3) / k;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const gap = Math.hypot(dx, dy) || 0.01;
          if (gap >= need) continue;
          const push = (need - gap) / 2;
          a.x -= (dx / gap) * push; a.y -= (dy / gap) * push;
          b.x += (dx / gap) * push; b.y += (dy / gap) * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return list;
  }, [items, view.k]);

  // 핀 아래 이름: 서로, 또 다른 핀과 겹치지 않는 것만 적는다(시·도 동그라미·큰 묶음 → 중요한 장소 순).
  // 배율별 보기(lod)에서 장소 하나하나의 이름은 15배율부터(그 전에는 고른 것·마우스 올린 것만 이름표).
  const captions = useMemo(() => {
    const k = view.k;
    const wants = (item: (typeof placed)[number]) => Boolean(item.pin.caption) && item.pin.id !== selectedId && (!lod || isCount(item.pin) || features.names === "all");
    // 크기를 재기 전(서버 렌더·자바스크립트 없는 환경)에는 묶음 핀 이름만 핀 아래에 적는다.
    if (!k || !size) return placed.filter((item) => wants(item) && isCount(item.pin)).map((item) => ({ id: item.pin.id, x: item.x, y: item.y + (pinRadius(item.pin) + 10) * unit, text: item.pin.caption!, anchor: "middle" as const, strong: true }));
    if (moving) return [];
    const toScreen = (item: { x: number; y: number }) => [(item.x - view.x) * k, (item.y - view.y) * k] as const;
    const taken: Box[] = placed.map((item) => {
      const [sx, sy] = toScreen(item);
      const r = pinRadius(item.pin) + 1;
      return { x0: sx - r, y0: sy - r, x1: sx + r, y1: sy + r };
    });
    const out: { id: string; x: number; y: number; text: string; anchor: "middle" | "start" | "end"; strong: boolean }[] = [];
    const order = placed.filter(wants).sort((a, b) => (b.pin.count ?? 1) - (a.pin.count ?? 1) || (b.pin.rank ?? 0) - (a.pin.rank ?? 0));
    const maxX = size.w - padRight - 2;
    const maxY = size.h - padBottom - 2;
    for (const item of order) {
      const text = item.pin.caption!;
      const [sx, sy] = toScreen(item);
      const r = pinRadius(item.pin);
      const width = textWidth(text, CAPTION_SIZE) + 4;
      // 아래 → 오른쪽 → 왼쪽 → 위 순서로 빈자리를 찾는다.
      const spots = [
        { box: { x0: sx - width / 2, y0: sy + r + 3, x1: sx + width / 2, y1: sy + r + 18 }, anchor: "middle" as const, tx: sx, ty: sy + r + 11 },
        { box: { x0: sx + r + 3, y0: sy - 8, x1: sx + r + 5 + width, y1: sy + 8 }, anchor: "start" as const, tx: sx + r + 5, ty: sy },
        { box: { x0: sx - r - 5 - width, y0: sy - 8, x1: sx - r - 3, y1: sy + 8 }, anchor: "end" as const, tx: sx - r - 5, ty: sy },
        { box: { x0: sx - width / 2, y0: sy - r - 18, x1: sx + width / 2, y1: sy - r - 3 }, anchor: "middle" as const, tx: sx, ty: sy - r - 10 },
      ];
      const spot = spots.find(({ box }) => box.x0 >= padLeft + 2 && box.y0 >= padTop + 2 && box.x1 <= maxX && box.y1 <= maxY && !taken.some((other) => overlaps(box, other)));
      if (!spot) continue;
      taken.push(spot.box);
      out.push({ id: item.pin.id, x: view.x + spot.tx / k, y: view.y + spot.ty / k, text, anchor: spot.anchor, strong: isCount(item.pin) });
    }
    return out;
  }, [placed, view, size, selectedId, moving, padTop, padRight, padBottom, padLeft, unit, lod, features.names]);

  // 시·도 동그라미가 보일 때는 땅 위 시·도 이름을 따로 적지 않는다(동그라미 아래에 적는다). 가까이 가면(13배율~) 시·도 이름은 뺀다.
  const showNames = (names ?? fit === "korea") && !(lod && mode === "sido" && items.some((item) => item.kind === "bubble")) && zoom < 13;
  // 글자는 px 크기로 적고 묶음째 줄인다(아주 작은 글자 크기를 그대로 쓰면 글자 사이가 어긋난다).
  const nameSize = view.k ? clamp(9.5 * view.k, 12, 14) : 12; // 글자 12px 이상(§15-1)
  // 땅 위 시·도 이름은 숫자 핀·고른 핀이 그 자리를 덮으면 적지 않는다(핀이 글자를 가리지 않게).
  const nameCovered = (point: readonly number[]) => placed.some((item) => (isCount(item.pin) || item.pin.id === selectedId)
    && Math.abs(item.x - point[0]) < (pinRadius(item.pin) + textWidth("경기", nameSize) / 2 + 2) * unit && Math.abs(item.y - point[1]) < (pinRadius(item.pin) + 9) * unit);
  const selected = placed.find((item) => item.pin.id === selectedId);
  const hovered = hoverId && hoverId !== selectedId ? placed.find((item) => item.pin.id === hoverId) : undefined;
  const place = (item: { x: number; y: number }) => `translate(${item.x.toFixed(3)} ${item.y.toFixed(3)}) scale(${unit.toFixed(6)})`;

  /** 핀 위에 뜨는 이름표. 지도 밖으로 나가지 않게 좌우로 밀고, 위에 자리가 없으면 아래에 둔다. */
  function tag(item: (typeof placed)[number], tone: "on" | "hover") {
    const width = textWidth(item.pin.label, 12.5) + 20;
    const rise = tone === "on" ? 33 : pinRadius(item.pin) + 7;
    let shift = 0;
    let below = false;
    if (view.k && size) {
      const sx = (item.x - view.x) * view.k;
      const sy = (item.y - view.y) * view.k;
      shift = clamp(0, 6 + width / 2 - sx, size.w - 6 - width / 2 - sx);
      below = sy - rise - 26 < 6;
    }
    const top = below ? pinRadius(item.pin) + 7 : -rise - 26;
    return (
      <g className={`kmap-tag kmap-tag--${tone}`} transform={place(item)} aria-hidden="true">
        <rect x={shift - width / 2} y={top} width={width} height={26} rx={9} />
        <text x={shift} y={top + 13.5} textAnchor="middle" dominantBaseline="central" fontSize={12.5}>{item.pin.label}</text>
      </g>
    );
  }

  const enter = (id: string) => (event: PointerEvent) => { if (event.pointerType === "mouse") setHoverId(id); };
  const pick = (item: LodItem) => {
    const group = groups.get(item.id);
    if (group) { showBounds(group); return; }
    onSelect?.(item.id);
  };
  const clickable = (item: LodItem) => Boolean(groups.get(item.id) || onSelect);

  // 코스 선: 굵기는 배율 따라(17~ 굵게), 1km 표시와 출발점은 가까이에서.
  const drawnLines = (lines ?? []).filter((line) => line.path.length > 1);
  const lineWidth = features.thickLines ? 8 : 5;
  const amenityOn = features.amenities && Boolean(amenities?.length);
  const compactCredit = Boolean(size && size.h < 260);

  return (
    <figure ref={figureRef} className={`kmap${className ? ` ${className}` : ""}`} data-zoom={size ? zoom.toFixed(2) : undefined} data-mode={size ? mode : undefined}>
      <svg
        ref={svgRef}
        viewBox={`${view.x.toFixed(3)} ${view.y.toFixed(3)} ${view.w.toFixed(3)} ${view.h.toFixed(3)}`}
        role="img"
        aria-label={label}
        preserveAspectRatio="xMidYMid meet"
        tabIndex={interactive ? 0 : undefined}
        data-wheel={interactive ? wheel : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onDoubleClick={onDoubleClick}
      >
        <rect x={view.x - view.w} y={view.y - view.h} width={view.w * 3} height={view.h * 3} className="kmap-sea" />
        {map.sido.map((shape) => (
          <path key={shape.name} d={shape.d} className="kmap-land" data-on={shape.name === sido || undefined} strokeWidth={0.9 * unit} />
        ))}
        {showNames && map.sido.filter((shape) => (fit === "korea" || shape.name !== sido) && !nameCovered(shape.label)).map((shape) => (
          <g key={shape.name} transform={place({ x: shape.label[0], y: shape.label[1] })} aria-hidden="true">
            <text className="kmap-name" fontSize={Number(nameSize.toFixed(2))} textAnchor="middle" dominantBaseline="central">{shape.name}</text>
          </g>
        ))}
        {drawnLines.map((line) => {
          const d = line.path.map(([lat, lng], index) => { const [x, y] = project(lat, lng); return `${index ? "L" : "M"}${x.toFixed(4)} ${y.toFixed(4)}`; }).join("");
          // 자료로만 있는 선(검수 전): 얇고 옅게, 출발 · 1km 표시 없음(달리는 차례 없음).
          if (line.faint) return <path key={line.id} d={d} className="kmap-fline" data-on={line.id.split("~")[0] === selectedId || undefined} strokeWidth={3 * unit} style={line.color ? { stroke: line.color } : undefined} aria-hidden="true" />;
          if (line.direction) {
            // 달리는 방향이 있는 선: 화면 px 로 그려(화살표 간격이 배율과 상관없이 같게) scale(unit) 으로 지도 평면에 얹는다.
            const px = ([lat, lng]: readonly [number, number]) => { const [x, y] = project(lat, lng); return [x / unit, y / unit] as const; };
            const html = flowSvg(flowShape({ line: line.path, direction: line.direction, turnarounds: line.turnarounds, laps: line.laps }), px, { width: Math.max(lineWidth, 7), color: line.color });
            return (
              <g key={line.id} className="kmap-line" aria-hidden="true">
                {line.id === selectedId && <path d={d} className="kmap-line-halo" strokeWidth={(lineWidth + 12) * unit} style={line.color ? { stroke: line.color } : undefined} />}
                <g transform={`scale(${unit.toFixed(6)})`} dangerouslySetInnerHTML={{ __html: html }} />
              </g>
            );
          }
          return (
            <g key={line.id} className="kmap-line" aria-hidden="true">
              {line.id === selectedId && <path d={d} className="kmap-line-halo" strokeWidth={(lineWidth + 12) * unit} style={line.color ? { stroke: line.color } : undefined} />}
              <path d={d} className="kmap-line-case" strokeWidth={(lineWidth + 4) * unit} />
              <path d={d} className="kmap-line-main" strokeWidth={lineWidth * unit} style={line.color ? { stroke: line.color } : undefined} />
            </g>
          );
        })}
        {features.kmTicks && drawnLines.filter((line) => !line.faint).flatMap((line) => kmTicks(line.path).map((mark) => {
          const [x, y] = project(mark.at[0], mark.at[1]);
          return (
            <g key={`${line.id}-${mark.km}`} className="kmap-km" transform={place({ x, y })} aria-hidden="true">
              <circle r={12} />
              <text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={13}>{mark.km}</text>
            </g>
          );
        }))}
        {features.start && drawnLines.filter((line) => !line.direction && !line.faint).map((line) => {
          const [x, y] = project(line.path[0][0], line.path[0][1]);
          // 출발점이 고른 핀 바로 밑이면(28px 안) 알약을 오른쪽으로 비켜 핀에 가리지 않게.
          const dx = selected && line.id === selectedId && Math.hypot(selected.x - x, selected.y - y) / unit < 28 ? 40 : 0;
          return (
            <g key={`${line.id}-start`} className="kmap-start" transform={place({ x, y })} aria-hidden="true">
              <rect x={dx - 22} y={-12} width={44} height={24} rx={12} />
              <text textAnchor="middle" dominantBaseline="central" x={dx} y={0.5} fontSize={12}>출발</text>
            </g>
          );
        })}
        {(rings ?? []).map((ring) => {
          const [cx, cy] = project(ring.lat, ring.lng);
          const ry = (ring.radiusKm / 111.32) * Math.abs(ky);
          const rx = (ring.radiusKm / (111.32 * Math.cos((ring.lat * Math.PI) / 180))) * Math.abs(kx);
          const chipW = ring.chip ? textWidth(ring.chip, 12.5) + 22 : 0;
          return (
            <g key={ring.id} className="kmap-ring-area" data-tone={ring.tone} aria-hidden="true">
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} strokeWidth={2 * unit} strokeDasharray={ring.tone === "dot" ? `${1.5 * unit} ${5 * unit}` : `${8 * unit} ${6 * unit}`} />
              {ring.tone === "dot" && (
                <g className="kmap-ring-q" transform={place({ x: cx, y: cy })}>
                  <circle r={17} />
                  <text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={19}>?</text>
                </g>
              )}
              {ring.chip && (
                <g className="kmap-ring-chip" transform={place({ x: cx, y: cy - ry })}>
                  <rect x={-chipW / 2} y={-14} width={chipW} height={28} rx={14} />
                  <text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={12.5}>{ring.chip}</text>
                </g>
              )}
            </g>
          );
        })}
        {captions.map((caption) => (
          <g key={caption.id} transform={place(caption)} aria-hidden="true">
            <text className="kmap-caption" data-strong={caption.strong || undefined} fontSize={CAPTION_SIZE} strokeWidth={3} textAnchor={caption.anchor} dominantBaseline="central">{caption.text}</text>
          </g>
        ))}
        {placed.filter((item) => item.pin.id !== selectedId).map((item) => {
          const r = pinRadius(item.pin);
          const counted = isCount(item.pin);
          const mix = item.pin.mix && item.pin.mix.length ? item.pin.mix : null;
          const ring = 2 * Math.PI * (r - 1.5);
          let at = 0;
          return (
            <g
              key={item.pin.id}
              className="kmap-pin"
              data-kind={item.pin.kind}
              transform={place(item)}
              onClick={clickable(item.pin) ? () => pick(item.pin) : undefined}
              onPointerEnter={enter(item.pin.id)}
              onPointerLeave={() => setHoverId((prev) => (prev === item.pin.id ? null : prev))}
              data-click={clickable(item.pin) ? "" : undefined}
              data-hover={hoverId === item.pin.id || undefined}
            >
              {!size && <title>{item.pin.label}</title>}
              {clickable(item.pin) && <circle r={Math.max(16, r + 3)} className="kmap-hit" />}
              <circle r={r} className="kmap-dot" style={!counted && item.pin.color ? ({ ["--pin" as string]: item.pin.color } as CSSProperties) : undefined} />
              {/* 묶음 테두리: 종류 비율 색 */}
              {counted && mix && mix.map(({ color, share }) => {
                const len = share * ring;
                const offset = at;
                at += len;
                return <circle key={color} r={r - 1.5} className="kmap-ring" style={{ stroke: color }} strokeDasharray={`${len.toFixed(2)} ${(ring - len).toFixed(2)}`} strokeDashoffset={(-offset).toFixed(2)} transform="rotate(-90)" />;
              })}
              {counted && <text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={item.pin.kind === "bubble" ? 15 : r > 12 ? 13 : 14}>{item.pin.count}</text>}
              {!counted && item.pin.glyph && <path d={item.pin.glyph} className="kmap-glyph" transform="scale(0.62) translate(-12 -12)" />}
              {amenityOn && !counted && item.pin.amenities && (
                <g className="kmap-amen" transform={`translate(${r + 4} ${-r})`}>
                  {AMENITIES.filter((id) => amenities!.includes(id) && item.pin.amenities?.[id]).map((id, index) => (
                    <g key={id} transform={`translate(${index * 20} 0)`}>
                      <circle r={9} cx={9} cy={9} style={{ fill: AMENITY_COLOR[id] }} />
                      <path d={AMENITY_GLYPH[id]} transform="translate(2.5 2.5) scale(0.54)" />
                    </g>
                  ))}
                </g>
              )}
            </g>
          );
        })}
        {selected && (
          <g className="kmap-pin kmap-pin--on" transform={place(selected)}>
            {!size && <title>{selected.pin.label}</title>}
            <path d="M0 0C-7-8-10.5-12.5-10.5-17.5a10.5 10.5 0 1 1 21 0C10.5-12.5 7-8 0 0z" />
            <circle cy={-17.5} r={4} className="kmap-pin-dot" />
          </g>
        )}
        {selected && tag(selected, "on")}
        {hovered && tag(hovered, "hover")}
      </svg>
      {/* 출처는 꼭 적는다. 지도가 낮으면(260px 미만) 한 줄 + "ⓘ 출처" 로 접고, 누르면 전체 글을 펼친다. */}
      {creditInfo ? (
        <InfoDot place="map" label="지도 출처">
          {creditInfo}
          <span className="kmap-credit-info">{KOREA_MAP_CREDIT}</span>
        </InfoDot>
      ) : compactCredit ? (
        <figcaption className="kmap-credit kmap-credit--compact" data-open={creditOpen || undefined}>
          {extraCredit && <span className="kmap-credit-extra">{extraCredit}</span>}
          <span className="kmap-credit-full" id={creditId} hidden={!creditOpen}>{KOREA_MAP_CREDIT}</span>
          <span className="kmap-credit-row">
            {!creditOpen && <span>경계 통계청 SGIS · CC BY 4.0</span>}
            <button type="button" className="kmap-credit-btn" aria-expanded={creditOpen} aria-controls={creditId} onClick={() => setCreditOpen((open) => !open)}>{creditOpen ? "접기" : "ⓘ 출처"}</button>
          </span>
        </figcaption>
      ) : (
        <figcaption className="kmap-credit">{extraCredit && <span className="kmap-credit-extra">{extraCredit} · </span>}{KOREA_MAP_CREDIT}</figcaption>
      )}
    </figure>
  );
}
