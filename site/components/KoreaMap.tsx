"use client";
// 그려서 보여 주는 한국 지도(시·도 경계 SVG + 좌표 핀). 지도 열쇠가 없거나 봇·자바스크립트 없는 환경에서도 보인다.
// 경계 출처는 data/korea-map.json 의 credit(통계청 SGIS → vuski/admdongkor, CC BY 4.0)이며 지도 아래에 늘 표시한다.
// 브라우저에서는 지도 상자의 실제 크기를 재서 핀·글자를 늘 같은 눈 크기(px)로 그리고, 상자 비율에 맞춰 화면을 채운다.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import map from "@/data/korea-map.json";
import "./korea-map.css";

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** 2 이상이면 숫자가 적힌 묶음 핀으로 그린다. */
  count?: number;
  /** 핀 아래에 적어 둘 짧은 이름. 자리가 있을 때만 그린다. */
  caption?: string;
  /** 점 색(CSS 색 값). 없으면 남색. */
  color?: string;
  /** 점 안에 그릴 흰 선 그림(24칸 SVG path d). 있으면 점을 조금 크게 그린다(장소 종류 그림 등). */
  glyph?: string;
};
/** 지도 위에 겹쳐 놓은 것(카드 등)이 가리는 자리(px). 핀이 그 밑으로 들어가지 않게 비워 둔다. */
export type MapPadding = { top?: number; right?: number; bottom?: number; left?: number };

const { kx, ox, ky, oy } = map.projection;
const [BOX_W, BOX_H] = map.box;
/** 땅이 그려진 범위(지도 틀 좌표). */
const LAND = { x0: 20, y0: 10, x1: 380, y1: 510 };
/** 가장 가까이 당겨 볼 때의 배율(px/칸). 1칸은 약 1.2km — 시·도 경계만 있는 지도라 더 당기면 빈 화면이 된다. */
const MAX_ZOOM = 16;
const DOT_R = 6.5;

/** 위도·경도를 지도 틀(400×520) 좌표로 바꾼다. */
export function project(lat: number, lng: number): [number, number] {
  return [lng * kx + ox, lat * ky + oy];
}

/** 시·도 이름표 자리의 위도·경도(시·도마다 핀 하나를 놓을 때 쓴다). */
export function sidoLabelPoint(name: string): { lat: number; lng: number } | null {
  const shape = map.sido.find((item) => item.name === name);
  return shape ? { lat: (shape.label[1] - oy) / ky, lng: (shape.label[0] - ox) / kx } : null;
}

export const KOREA_MAP_CREDIT: string = map.credit;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const isCluster = (pin: MapPin) => Boolean(pin.count && pin.count > 1);
const GLYPH_R = 11;
const pinRadius = (pin: MapPin) => (isCluster(pin) ? (pin.count! > 99 ? 14 : 12) : pin.glyph ? GLYPH_R : DOT_R);

/** 글자 폭 어림(px). 한글은 한 칸, 숫자·영문은 반 칸 남짓. */
function textWidth(text: string, size: number) {
  let em = 0;
  for (const ch of text) em += ch === " " ? 0.3 : ch.charCodeAt(0) > 0x2e7f ? 0.97 : /[()·.,]/.test(ch) ? 0.36 : 0.6;
  return em * size;
}

type Box = { x0: number; y0: number; x1: number; y1: number };
/** 보여 줄 범위(viewBox). k 는 배율(px/칸)이고, 상자 크기를 재기 전(서버 렌더)에는 null 이다. */
type View = { x: number; y: number; w: number; h: number; k: number | null };
const sameView = (a: View, b: View) => Math.abs(a.x - b.x) < 0.05 && Math.abs(a.y - b.y) < 0.05 && Math.abs(a.w - b.w) < 0.05;
const MOVE_MS = 340;
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

export function KoreaMap({ pins, selectedId, onSelect, sido, fit = "korea", label, className, names, padding }: {
  pins: readonly MapPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** 강조할 시·도 이름(예: "부산"). */
  sido?: string | null;
  /** "korea" 전국, "pins" 핀이 모인 곳으로 당겨 보기 */
  fit?: "korea" | "pins";
  label: string;
  className?: string;
  /** 시·도 이름을 지도에 적을지. 기본은 전국 보기에서만 적는다. */
  names?: boolean;
  padding?: MapPadding;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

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

  const points = useMemo(() => pins.map((pin) => ({ pin, xy: project(pin.lat, pin.lng) })), [pins]);
  const padTop = padding?.top ?? 0;
  const padRight = padding?.right ?? 0;
  const padBottom = padding?.bottom ?? 0;
  const padLeft = padding?.left ?? 0;

  // 가야 할 범위. 지역을 바꾸거나 겹침 카드가 뜨면 이 값이 바뀌고, 화면은 아래에서 부드럽게 따라간다.
  const target = useMemo<View>(() => {
    const located = fit === "pins" && points.length > 0;
    let target: Box = LAND;
    if (located) {
      const xs = points.map((point) => point.xy[0]);
      const ys = points.map((point) => point.xy[1]);
      target = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    }
    const cx = (target.x0 + target.x1) / 2;
    const cy = (target.y0 + target.y1) / 2;
    if (!size) {
      if (!located) return { x: 0, y: 0, w: BOX_W, h: BOX_H, k: null };
      // 너무 좁게 당기지 않고(최소 약 40km), 흔한 화면 비율(4:3)에 맞춘다.
      let w = Math.max(target.x1 - target.x0 + 28, 44);
      let h = Math.max(target.y1 - target.y0 + 28, 33);
      if (w / h < 4 / 3) w = (h * 4) / 3; else h = (w * 3) / 4;
      return { x: cx - w / 2, y: cy - h / 2, w, h, k: null };
    }
    const edge = located ? 30 : 12;
    const roomW = Math.max(size.w - padLeft - padRight - edge * 2, 80);
    const roomH = Math.max(size.h - padTop - padBottom - edge * 2, 80);
    const k = Math.min(roomW / Math.max(target.x1 - target.x0, 1), roomH / Math.max(target.y1 - target.y0, 1), located ? MAX_ZOOM : 8);
    const w = size.w / k;
    const h = size.h / k;
    return { x: cx - (padLeft - padRight) / (2 * k) - w / 2, y: cy - (padTop - padBottom) / (2 * k) - h / 2, w, h, k };
  }, [fit, points, size, padTop, padRight, padBottom, padLeft]);

  // 범위가 바뀌면 지금 보이는 곳에서 새 범위로 부드럽게 옮긴다(상자 크기가 바뀐 때와 첫 측정은 바로 맞춘다).
  const sizeKey = size ? `${Math.round(size.w)}x${Math.round(size.h)}` : "";
  const [motion, setMotion] = useState<{ target: View; sizeKey: string; from: View | null; now: View | null }>({ target, sizeKey, from: null, now: null });
  let current = motion;
  if (motion.target !== target || motion.sizeKey !== sizeKey) {
    const shown = motion.now ?? motion.target;
    const smooth = motion.sizeKey === sizeKey && Boolean(target.k && shown.k) && !sameView(shown, target);
    current = { target, sizeKey, from: smooth ? shown : null, now: smooth ? shown : null };
    setMotion(current);
  }
  const from = current.from;
  useEffect(() => {
    if (!from) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      const t = still ? 1 : Math.min((now - started) / MOVE_MS, 1);
      if (t >= 1) { setMotion((prev) => (prev.target === target ? { ...prev, from: null, now: null } : prev)); return; }
      const eased = 1 - (1 - t) ** 3;
      // 폭은 배율로(같은 빠르기로 당겨지게), 자리는 폭에 맞춰 옮긴다.
      const ratio = target.w / from.w;
      const left = Math.abs(ratio - 1) < 0.002 ? 1 - eased : (from.w * ratio ** eased - target.w) / (from.w - target.w);
      const w = target.w + (from.w - target.w) * left;
      const view: View = { x: target.x + (from.x - target.x) * left, y: target.y + (from.y - target.y) * left, w, h: target.h + (from.h - target.h) * left, k: target.k && from.k ? (target.k * target.w) / w : target.k };
      setMotion((prev) => (prev.target === target ? { ...prev, now: view } : prev));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, target]);
  const view = current.now ?? target;
  const moving = Boolean(current.now);

  // 화면 1px 이 지도 몇 칸인지. 핀과 글자는 px 로 그린 뒤 이 값으로 줄여 늘 같은 크기로 보이게 한다.
  const unit = view.k ? 1 / view.k : view.w / 400;

  // 묶음 핀끼리 겹치면 조금씩 밀어 낸다(수도권·충청권처럼 시·도가 붙어 있는 곳).
  const placed = useMemo(() => {
    const k = view.k;
    const items = points.map((point) => ({ ...point, x: point.xy[0], y: point.xy[1] }));
    if (!k) return items;
    const groups = items.filter((item) => isCluster(item.pin));
    for (let round = 0; round < 16; round += 1) {
      let moved = false;
      for (let i = 0; i < groups.length; i += 1) {
        for (let j = i + 1; j < groups.length; j += 1) {
          const a = groups[i];
          const b = groups[j];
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
    return items;
  }, [points, view.k]);

  // 핀 아래 이름은 서로, 또 다른 핀과 겹치지 않는 것만 적는다(큰 묶음 먼저).
  const captions = useMemo(() => {
    const k = view.k;
    // 크기를 재기 전(서버 렌더·자바스크립트 없는 환경)에는 묶음 핀 이름만 핀 아래에 적는다.
    if (!k || !size) return placed.filter((item) => item.pin.caption && isCluster(item.pin) && item.pin.id !== selectedId).map((item) => ({ id: item.pin.id, x: item.x, y: item.y + (pinRadius(item.pin) + 10) * unit, text: item.pin.caption!, anchor: "middle" as const, strong: true }));
    if (moving) return [];
    const toScreen = (item: { x: number; y: number }) => [(item.x - view.x) * k, (item.y - view.y) * k] as const;
    const taken: Box[] = placed.map((item) => {
      const [sx, sy] = toScreen(item);
      const r = pinRadius(item.pin) + 1;
      return { x0: sx - r, y0: sy - r, x1: sx + r, y1: sy + r };
    });
    const out: { id: string; x: number; y: number; text: string; anchor: "middle" | "start" | "end"; strong: boolean }[] = [];
    const order = placed.filter((item) => item.pin.caption && item.pin.id !== selectedId).sort((a, b) => (b.pin.count ?? 1) - (a.pin.count ?? 1));
    const maxX = size.w - padRight - 2;
    const maxY = size.h - padBottom - 2;
    for (const item of order) {
      const text = item.pin.caption!;
      const [sx, sy] = toScreen(item);
      const r = pinRadius(item.pin);
      const width = textWidth(text, 12) + 4;
      // 아래 → 오른쪽 → 왼쪽 → 위 순서로 빈자리를 찾는다.
      const spots = [
        { box: { x0: sx - width / 2, y0: sy + r + 3, x1: sx + width / 2, y1: sy + r + 18 }, anchor: "middle" as const, tx: sx, ty: sy + r + 11 },
        { box: { x0: sx + r + 3, y0: sy - 8, x1: sx + r + 5 + width, y1: sy + 8 }, anchor: "start" as const, tx: sx + r + 5, ty: sy },
        { box: { x0: sx - r - 5 - width, y0: sy - 8, x1: sx - r - 3, y1: sy + 8 }, anchor: "end" as const, tx: sx - r - 5, ty: sy },
        { box: { x0: sx - width / 2, y0: sy - r - 18, x1: sx + width / 2, y1: sy - r - 3 }, anchor: "middle" as const, tx: sx, ty: sy - r - 10 },
      ];
      const spot = spots.find(({ box }) => box.x0 >= 2 && box.y0 >= 2 && box.x1 <= maxX && box.y1 <= maxY && !taken.some((other) => overlaps(box, other)));
      if (!spot) continue;
      taken.push(spot.box);
      out.push({ id: item.pin.id, x: view.x + spot.tx / k, y: view.y + spot.ty / k, text, anchor: spot.anchor, strong: isCluster(item.pin) });
    }
    return out;
  }, [placed, view, size, selectedId, moving, padRight, padBottom, unit]);

  const showNames = names ?? fit === "korea";
  // 글자는 px 크기로 적고 묶음째 줄인다(아주 작은 글자 크기를 그대로 쓰면 글자 사이가 어긋난다).
  const nameSize = view.k ? clamp(9.5 * view.k, 9.5, 12.5) : fit === "korea" ? 9.5 : 12;
  const selected = placed.find((item) => item.pin.id === selectedId);
  const hovered = hoverId && hoverId !== selectedId ? placed.find((item) => item.pin.id === hoverId) : undefined;
  const place = (item: { x: number; y: number }) => `translate(${item.x.toFixed(2)} ${item.y.toFixed(2)}) scale(${unit.toFixed(4)})`;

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

  return (
    <figure className={`kmap${className ? ` ${className}` : ""}`}>
      <svg ref={svgRef} viewBox={`${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
        <rect x={view.x - 400} y={view.y - 400} width={view.w + 800} height={view.h + 800} className="kmap-sea" />
        {map.sido.map((shape) => (
          <path key={shape.name} d={shape.d} className="kmap-land" data-on={shape.name === sido || undefined} strokeWidth={0.9 * unit} />
        ))}
        {showNames && map.sido.filter((shape) => fit === "korea" || shape.name !== sido).map((shape) => (
          <g key={shape.name} transform={place({ x: shape.label[0], y: shape.label[1] })} aria-hidden="true">
            <text className="kmap-name" fontSize={Number(nameSize.toFixed(2))} textAnchor="middle" dominantBaseline="central">{shape.name}</text>
          </g>
        ))}
        {captions.map((caption) => (
          <g key={caption.id} transform={place(caption)} aria-hidden="true">
            <text className="kmap-caption" data-strong={caption.strong || undefined} fontSize={12} strokeWidth={3} textAnchor={caption.anchor} dominantBaseline="central">{caption.text}</text>
          </g>
        ))}
        {placed.filter((item) => item.pin.id !== selectedId).map((item) => (
          <g
            key={item.pin.id}
            className="kmap-pin"
            transform={place(item)}
            onClick={onSelect ? () => onSelect(item.pin.id) : undefined}
            onPointerEnter={enter(item.pin.id)}
            onPointerLeave={() => setHoverId((prev) => (prev === item.pin.id ? null : prev))}
            data-click={onSelect ? "" : undefined}
            data-hover={hoverId === item.pin.id || undefined}
          >
            {!size && <title>{item.pin.label}</title>}
            {onSelect && <circle r={16} className="kmap-hit" />}
            <circle r={pinRadius(item.pin)} className="kmap-dot" style={item.pin.color ? ({ ["--pin" as string]: item.pin.color } as CSSProperties) : undefined} />
            {isCluster(item.pin) && <text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={pinRadius(item.pin) > 12 ? 13 : 14}>{item.pin.count}</text>}
            {!isCluster(item.pin) && item.pin.glyph && <path d={item.pin.glyph} className="kmap-glyph" transform="scale(0.62) translate(-12 -12)" />}
          </g>
        ))}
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
      <figcaption className="kmap-credit">{KOREA_MAP_CREDIT}</figcaption>
    </figure>
  );
}
