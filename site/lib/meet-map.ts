// 정모 지도 계산(⑲ 19-M1 틀 · ⑳ 20-M1 이 넓힘): 웹 메르카토르 투영 · 맞춤 배율 · 화면 안 범위 · 핀 묶음.
// 네이버 지도와 그린 지도(열쇠가 없을 때)가 같은 배율 규칙(256px × 2^zoom)을 쓴다 → 같은 묶음 · 같은 "지도 안" 판정.
// 전부 이 기기 안 계산. 범위 · 좌표는 서버로 가지 않는다(서버엔 시·군·구 이름만 — lib/meet-find regionsNear · regionsInBounds).

export type LatLng = { lat: number; lng: number };
export type Bounds = { south: number; west: number; north: number; east: number };
export type View = { center: LatLng; zoom: number; width: number; height: number };

const TILE = 256;
const clampLat = (lat: number) => Math.max(-85, Math.min(85, lat));

/** 세계 픽셀(배율 zoom). */
export function worldPx(point: LatLng, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const s = Math.sin((clampLat(point.lat) * Math.PI) / 180);
  return { x: ((point.lng + 180) / 360) * scale, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale };
}
export function fromWorld(x: number, y: number, zoom: number): LatLng {
  const scale = TILE * 2 ** zoom;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng };
}
/** 화면 자리(지도 상자 왼쪽 위 = 0,0). */
export function toScreen(point: LatLng, view: View) {
  const p = worldPx(point, view.zoom);
  const c = worldPx(view.center, view.zoom);
  return { x: p.x - c.x + view.width / 2, y: p.y - c.y + view.height / 2 };
}
export function fromScreen(x: number, y: number, view: View): LatLng {
  const c = worldPx(view.center, view.zoom);
  return fromWorld(c.x + x - view.width / 2, c.y + y - view.height / 2, view.zoom);
}
/** 화면에 보이는 범위. */
export function viewBounds(view: View): Bounds {
  const nw = fromScreen(0, 0, view);
  const se = fromScreen(view.width, view.height, view);
  return { north: nw.lat, west: nw.lng, south: se.lat, east: se.lng };
}
export const inBounds = (point: LatLng, b: Bounds) => point.lat >= b.south && point.lat <= b.north && point.lng >= b.west && point.lng <= b.east;

/** 점들이 다 들어가는 배율(정수 · 6~17) + 가운데. pad = 가장자리 여유(px). 점이 하나면 배율 15. */
export function fitView(points: readonly LatLng[], width: number, height: number, pad = 48): { center: LatLng; zoom: number } {
  if (points.length === 0) return { center: { lat: 36.35, lng: 127.85 }, zoom: 7 };
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const box = { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) };
  const center = { lat: (box.north + box.south) / 2, lng: (box.east + box.west) / 2 };
  if (points.length === 1) return { center, zoom: 15 };
  for (let zoom = 17; zoom >= 6; zoom -= 1) {
    const a = worldPx({ lat: box.north, lng: box.west }, zoom);
    const b = worldPx({ lat: box.south, lng: box.east }, zoom);
    if (b.x - a.x <= width - pad * 2 && b.y - a.y <= height - pad * 2) return { center, zoom };
  }
  return { center, zoom: 6 };
}

// ── 핀 묶음(63-1 가: 알약이 30% 넘게 겹치면 숫자 묶음) ──

export type PinBox = { w: number; h: number };
export type Placed<T> = { x: number; y: number; items: T[] };

/** 두 상자(가운데 x,y · 같은 크기)의 겹친 넓이 비율(작은 쪽 기준). */
export function overlapShare(a: { x: number; y: number }, b: { x: number; y: number }, box: PinBox) {
  const ox = Math.max(0, box.w - Math.abs(a.x - b.x));
  const oy = Math.max(0, box.h - Math.abs(a.y - b.y));
  return (ox * oy) / (box.w * box.h);
}

/**
 * 화면 자리로 핀을 놓고, 30% 넘게 겹치면 한 묶음으로 합친다(앞에 온 핀의 자리를 묶음 자리로 — 고른 핀 · 오늘 · 빠른 시각 순으로 넣어 줌).
 * keepApart = 묶음과 핀도 서로 겹치지 않게(그린 지도 · 글자 겹침 0). 합친 뒤 다시 겹치면 또 합친다.
 */
export function groupPins<T>(points: readonly { x: number; y: number; item: T }[], box: PinBox, limit = 0.3, keepApart = true): Placed<T>[] {
  let groups: Placed<T>[] = [];
  for (const point of points) {
    const hit = groups.find((group) => overlapShare(group, point, box) > (keepApart ? 0 : limit));
    if (hit && (keepApart || overlapShare(hit, point, box) > limit)) hit.items.push(point.item);
    else groups.push({ x: point.x, y: point.y, items: [point.item] });
  }
  for (let round = 0; round < 4; round += 1) {
    const merged: Placed<T>[] = [];
    let changed = false;
    for (const group of groups) {
      const hit = merged.find((other) => overlapShare(other, group, box) > (keepApart ? 0 : limit));
      if (hit) { hit.items.push(...group.items); changed = true; } else merged.push({ ...group, items: [...group.items] });
    }
    groups = merged;
    if (!changed) break;
  }
  return groups;
}
