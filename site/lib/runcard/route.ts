// 길 가림(REVISION_v24 §63-A ②): 기기 안의 달린 길(위도 · 경도 — 메모리에서만) → 좌표 없는 "길 모양"(0~1000 칸 정수 점).
//
// 차례:
//   0. 고르기: 숫자가 아닌 점 · 범위 밖 점을 버리고, 같은 자리 점(0.5m 안)을 합치고, 혼자 멀리 튄 점(GPS 튐)을 빼요.
//   1. 전체 길이 1km 미만 → 길 카드 없음("too_short").
//   2. 앞뒤 가림: 길 따라 처음 · 끝을 trim(200 · 500 · 1000m) + 덧가림(끝마다 0~100m · 기록 씨앗의 FNV-1a 로 정함 — 같은 기록 = 늘 같은 값)만큼 잘라요.
//      끔(0)이면 덧가림도 없어요.
//   3. 둥근 가림(더한 것): 남은 길 가운데 출발점 · 도착점에서 (trim + 덧가림) 반지름 안을 지나는 부분도 잘라요.
//      한 바퀴 · 8자 · 트랙처럼 길이 집 근처를 다시 지나도 그 자리가 그림에 남지 않게. 잘려서 여러 조각이 되면 가장 긴 조각 하나만 남겨요
//      (조각 끝이 여럿이면 원의 가운데 = 집을 거꾸로 찾을 수 있어서).
//   4. 남은 조각이 전체의 40% 아래 → 길 카드 없음("too_little_left").
//   5. 단순화(더글러스-포이커 15m · 점이 120개를 넘으면 허용 거리를 1.5배씩 키워 다시) → 북쪽 위 · 긴 변을 0~1000 정수 칸에 · 비율 ar.
// 결과에는 시각 · 속도 · 높이 · 점마다의 값 · 좌표가 없어요. Math.random · Date.now 를 쓰지 않아요.
import { TRIM_OPTIONS, type CardRoute, type TrimOption } from "./types";

export const EARTH_R = 6371008.8;
/** 이보다 짧은 길은 길 카드가 없어요(m) */
export const ROUTE_MIN_M = 1000;
/** 가린 뒤 남아야 하는 몫 */
export const ROUTE_MIN_LEFT = 0.4;
export const ROUTE_MAX_POINTS = 120;
export const GRID = 1000;
/** 단순화 허용 거리(m) */
export const SIMPLIFY_M = 15;
/** 덧가림 최대(m · 끝마다) */
export const EXTRA_MAX_M = 100;
export const DEFAULT_TRIM: TrimOption = 200;
/** 이만큼 가까운 이웃 점은 같은 점(m) */
const SAME_M = 0.5;
/** 앞뒤 이웃에서 이만큼 넘게 떨어졌는데 이웃끼리는 가까운 점 = 튄 점(m) */
const SPIKE_M = 300;
const SPIKE_RATIO = 0.2;
const AR_MIN = 0.01;
const AR_MAX = 100;

/** 기기의 점: [위도, 경도] 또는 { lat, lon } · { lat, lng } */
export type DevicePoint = readonly [number, number] | { readonly lat: number; readonly lon?: number; readonly lng?: number };
export type MaskReason = "no_points" | "too_short" | "too_little_left";
export type MaskResult = { route: CardRoute; reason: null } | { route: null; reason: MaskReason };
/** trim: 200 · 500 · 1000 · 0(끔). 모르는 값은 200. seed: 기록 id 처럼 기록마다 늘 같은 글자. */
export type MaskOptions = { trim?: number; seed: string };

type XY = [number, number];

/** FNV-1a 32비트(UTF-8 바이트 기준 · 앱의 다른 언어 구현과 같은 값) */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  const mix = (byte: number) => {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };
  for (const ch of String(text)) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x80) mix(code);
    else if (code < 0x800) {
      mix(0xc0 | (code >> 6));
      mix(0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      mix(0xe0 | (code >> 12));
      mix(0x80 | ((code >> 6) & 0x3f));
      mix(0x80 | (code & 0x3f));
    } else {
      mix(0xf0 | (code >> 18));
      mix(0x80 | ((code >> 12) & 0x3f));
      mix(0x80 | ((code >> 6) & 0x3f));
      mix(0x80 | (code & 0x3f));
    }
  }
  return hash >>> 0;
}

/** 덧가림 [출발 쪽, 도착 쪽](m · 0~100 정수). 같은 씨앗 = 늘 같은 값. */
export function extraTrim(seed: string): [number, number] {
  return [fnv1a(`${seed}|start`) % (EXTRA_MAX_M + 1), fnv1a(`${seed}|end`) % (EXTRA_MAX_M + 1)];
}

function trimOption(trim: number | undefined): TrimOption {
  return (TRIM_OPTIONS as readonly number[]).includes(trim as number) ? (trim as TrimOption) : DEFAULT_TRIM;
}

function readPoint(point: DevicePoint | null | undefined): XY | null {
  if (!point || typeof point !== "object") return null;
  let lat: unknown;
  let lon: unknown;
  if (Array.isArray(point)) [lat, lon] = point;
  else {
    const p = point as { lat?: unknown; lon?: unknown; lng?: unknown };
    lat = p.lat;
    lon = p.lon ?? p.lng;
  }
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [lat, lon];
}

const dist = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: XY, b: XY, t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function segDist(p: XY, a: XY, b: XY): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}

function dedupe(points: XY[]): XY[] {
  const out: XY[] = [];
  for (const p of points) if (out.length === 0 || dist(out[out.length - 1], p) >= SAME_M) out.push(p);
  return out;
}

/** 혼자 멀리 튄 점 빼기(처음 · 끝 점은 그대로) */
function dropSpikes(points: XY[]): XY[] {
  if (points.length < 3) return points.slice();
  const out: XY[] = [points[0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = out[out.length - 1];
    const cur = points[i];
    const next = points[i + 1];
    const near = Math.min(dist(prev, cur), dist(cur, next));
    if (near > SPIKE_M && dist(prev, next) < SPIKE_RATIO * near) continue;
    out.push(cur);
  }
  out.push(points[points.length - 1]);
  return out;
}

function cumulative(points: XY[]): number[] {
  const along = [0];
  for (let i = 1; i < points.length; i += 1) along.push(along[i - 1] + dist(points[i - 1], points[i]));
  return along;
}

/** 길 따라 [from, to] 구간(m)의 점들과 각 점의 길 따라 거리 */
function slice(points: XY[], along: number[], from: number, to: number): { pts: XY[]; at: number[] } {
  const pts: XY[] = [];
  const at: number[] = [];
  const pointAt = (s: number): XY => {
    let i = 1;
    while (i < along.length - 1 && along[i] < s) i += 1;
    const span = along[i] - along[i - 1];
    return span > 0 ? lerp(points[i - 1], points[i], (s - along[i - 1]) / span) : points[i];
  };
  pts.push(pointAt(from));
  at.push(from);
  for (let i = 0; i < points.length; i += 1) {
    if (along[i] > from && along[i] < to) {
      pts.push(points[i]);
      at.push(along[i]);
    }
  }
  pts.push(pointAt(to));
  at.push(to);
  return { pts, at };
}

type Circle = { c: XY; r: number };
type Piece = { pts: XY[]; from: number; to: number; len: number; open: boolean };

/** 선분 a→b 가운데 원들 밖에 있는 t 구간들([u, v] · 0~1) */
function outside(a: XY, b: XY, circles: Circle[]): [number, number][] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const A = dx * dx + dy * dy;
  const inside: [number, number][] = [];
  for (const { c, r } of circles) {
    const fx = a[0] - c[0];
    const fy = a[1] - c[1];
    const B = 2 * (fx * dx + fy * dy);
    const C = fx * fx + fy * fy - r * r;
    if (A === 0) {
      if (C < 0) inside.push([0, 1]);
      continue;
    }
    const disc = B * B - 4 * A * C;
    if (disc <= 0) continue;
    const root = Math.sqrt(disc);
    const t1 = Math.max(0, (-B - root) / (2 * A));
    const t2 = Math.min(1, (-B + root) / (2 * A));
    if (t2 > t1) inside.push([t1, t2]);
  }
  inside.sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  let u = 0;
  for (const [t1, t2] of inside) {
    if (t1 > u) out.push([u, t1]);
    u = Math.max(u, t2);
  }
  if (u < 1) out.push([u, 1]);
  return out.filter(([s, e]) => e - s > 1e-12);
}

/** 원 밖의 조각들 */
function clipPieces(pts: XY[], at: number[], circles: Circle[]): Piece[] {
  const pieces: Piece[] = [];
  let cur: Piece | null = null;
  for (let k = 0; k < pts.length - 1; k += 1) {
    const [p, q] = [pts[k], pts[k + 1]];
    const segLen = dist(p, q);
    if (segLen === 0) continue;
    const outs = outside(p, q, circles);
    if (outs.length === 0 && cur) cur.open = false;
    for (const [u, v] of outs) {
      const end = lerp(p, q, v);
      if (cur && cur.open && u === 0) {
        cur.pts.push(end);
        cur.to = at[k] + v * (at[k + 1] - at[k]);
        cur.len += (v - u) * segLen;
      } else {
        cur = { pts: [lerp(p, q, u), end], from: at[k] + u * (at[k + 1] - at[k]), to: at[k] + v * (at[k + 1] - at[k]), len: (v - u) * segLen, open: true };
        pieces.push(cur);
      }
      cur.open = v === 1;
    }
  }
  return pieces;
}

/** 더글러스-포이커(되부름 없이) — 남는 점은 원래 점 가운데서만 */
export function simplify(points: readonly XY[], tolerance: number): XY[] {
  const n = points.length;
  if (n <= 2) return points.slice();
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [i, j] = stack.pop() as [number, number];
    let worst = -1;
    let index = -1;
    for (let k = i + 1; k < j; k += 1) {
      const d = segDist(points[k], points[i], points[j]);
      if (d > worst) {
        worst = d;
        index = k;
      }
    }
    if (index > 0 && worst > tolerance) {
      keep[index] = 1;
      stack.push([i, index], [index, j]);
    }
  }
  return points.filter((_, k) => keep[k] === 1);
}

/** 시험 · 살펴보기용 속 값(기기 메모리 안에서만 — 카드 · 네트워크로 보내지 않아요) */
export type RouteInspection = {
  result: MaskResult;
  /** 고른 길(튄 점 뺀 것)의 전체 길이(m) */
  total: number;
  /** 남긴 조각이 길 따라 어디서 시작 · 끝나는지(m) · 그 길이(단순화 전) */
  keptFrom: number;
  keptTo: number;
  keptLength: number;
  /** 남긴 조각(단순화 전 · 지역 미터) */
  kept: XY[];
  /** 0~1000 칸 하나가 몇 m 인지 */
  metresPerCell: number;
  /** [위도, 경도] → 이 길의 지역 미터(동쪽 x · 북쪽 y) */
  toLocal: (point: DevicePoint) => XY;
  /** 0~1000 칸 점 → 지역 미터 */
  fromGrid: (point: readonly [number, number]) => XY;
};

export function inspectRoute(points: readonly DevicePoint[] | null | undefined, options: MaskOptions): RouteInspection {
  const trim = trimOption(options?.trim);
  const seed = String(options?.seed ?? "");
  const raw = (Array.isArray(points) ? points : []).map(readPoint).filter((p): p is XY => p !== null);
  const origin = raw[0] ?? ([0, 0] as XY);
  const kx = Math.cos((origin[0] * Math.PI) / 180) * EARTH_R * (Math.PI / 180);
  const ky = EARTH_R * (Math.PI / 180);
  const toLocal = (point: DevicePoint): XY => {
    const p = readPoint(point);
    if (!p) return [Number.NaN, Number.NaN];
    let dLon = p[1] - origin[1];
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    return [dLon * kx, (p[0] - origin[0]) * ky];
  };
  const base: RouteInspection = { result: { route: null, reason: "no_points" }, total: 0, keptFrom: 0, keptTo: 0, keptLength: 0, kept: [], metresPerCell: 0, toLocal, fromGrid: () => [Number.NaN, Number.NaN] };
  if (raw.length < 2) return base;

  const path = dedupe(dropSpikes(dedupe(raw.map((p) => toLocal(p)))));
  const along = cumulative(path);
  const total = along[along.length - 1];
  base.total = total;
  if (path.length < 2 || total < ROUTE_MIN_M) return { ...base, result: { route: null, reason: "too_short" } };

  let piece: Piece;
  if (trim === 0) piece = { pts: path, from: 0, to: total, len: total, open: false };
  else {
    const [extraA, extraB] = extraTrim(seed);
    const from = trim + extraA;
    const to = total - trim - extraB;
    if (to - from < ROUTE_MIN_LEFT * total) return { ...base, result: { route: null, reason: "too_little_left" } };
    const span = slice(path, along, from, to);
    const circles: Circle[] = [
      { c: path[0], r: from },
      { c: path[path.length - 1], r: trim + extraB },
    ];
    const pieces = clipPieces(span.pts, span.at, circles);
    const longest = pieces.reduce<Piece | null>((best, p) => (best === null || p.len > best.len ? p : best), null);
    if (!longest) return { ...base, result: { route: null, reason: "too_little_left" } };
    piece = longest;
  }
  const kept = piece.pts;
  const withKept = { ...base, keptFrom: piece.from, keptTo: piece.to, keptLength: piece.len, kept };
  if (piece.len < ROUTE_MIN_LEFT * total) return { ...withKept, result: { route: null, reason: "too_little_left" } };

  let tolerance = SIMPLIFY_M;
  let simple = simplify(kept, tolerance);
  while (simple.length > ROUTE_MAX_POINTS) {
    tolerance *= 1.5;
    simple = simplify(kept, tolerance);
  }
  const xs = simple.map((p) => p[0]);
  const ys = simple.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [w, h] = [maxX - minX, maxY - minY];
  const long = Math.max(w, h);
  if (!(long > 0)) return { ...withKept, result: { route: null, reason: "too_little_left" } };
  const scale = GRID / long;
  const clampGrid = (v: number) => Math.min(GRID, Math.max(0, Math.round(v)));
  const grid: [number, number][] = [];
  for (const [x, y] of simple) {
    const g: [number, number] = [clampGrid((x - minX) * scale), clampGrid((maxY - y) * scale)];
    const last = grid[grid.length - 1];
    if (!last || last[0] !== g[0] || last[1] !== g[1]) grid.push(g);
  }
  if (grid.length < 2) return { ...withKept, result: { route: null, reason: "too_little_left" } };
  const ratio = h > 0 ? w / h : AR_MAX;
  const ar = Math.round(Math.min(AR_MAX, Math.max(AR_MIN, ratio)) * 1000) / 1000;
  return {
    ...withKept,
    metresPerCell: long / GRID,
    fromGrid: (g) => [minX + g[0] / scale, maxY - g[1] / scale],
    result: { route: { pts: grid, ar, trim }, reason: null },
  };
}

/** 달린 길 → 카드에 넣을 길 모양(또는 없음 + 까닭). 같은 점들 · 같은 설정 · 같은 씨앗 → 늘 같은 결과. */
export function maskRoute(points: readonly DevicePoint[] | null | undefined, options: MaskOptions): MaskResult {
  return inspectRoute(points, options).result;
}
