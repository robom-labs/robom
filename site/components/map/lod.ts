// 지도 배율별로 무엇을 보일지(MASTER_PLAN §15-19 표) — 네이버 지도(WebMap)와 그린 지도(KoreaMap)가 같은 규칙을 쓴다.
// 이 파일은 계산만 한다(화면·네이버 지도 없이 시험할 수 있게). 단위 시험: tests/map-lod.test.mjs
//
// | 배율    | 모드     | 보이는 것                                                     |
// | 6~8     | sido     | 시·도 동그라미 + 장소 수                                       |
// | 9~12    | cluster  | 가까운 것끼리 묶음(숫자, 테두리 = 종류 비율 색)                 |
// | 13~14   | pins     | 핀 하나하나(종류 그림), 이름은 고른 것·마우스 올린 것만          |
// | 15~16   | labels   | 핀 + 이름표(겹치면 덜 중요한 이름 숨김), 코스 선, 출발점         |
// | 17~19   | course   | 코스 선 굵게 + 1km 표시, 화장실·급수대·조명 점                  |
// 고른 핀은 어느 배율에서도 묶지 않는다. 화면 밖 핀은 그리지 않는다.

/** 지도에 놓는 점 하나. */
export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** 있으면(1 이어도) 숫자가 적힌 묶음 핀으로 그린다(부르는 쪽이 미리 센 것, 예: 시·도별 대회 수). */
  count?: number;
  /** 핀 아래에 적어 둘 짧은 이름. 자리가 있을 때만 그린다. */
  caption?: string;
  /** 점 색(CSS 색 값). 없으면 남색. */
  color?: string;
  /** 점 안에 그릴 흰 선 그림(24칸 SVG path d). */
  glyph?: string;
  /** 시·도 이름. 있으면 전국 배율(6~8)에서 시·도 동그라미로 모은다. */
  group?: string;
  /** 이름표가 겹칠 때 먼저 남길 순서(클수록 중요). */
  rank?: number;
  /** 확인된 편의 시설(자료에 있을 때만). 17배율부터 핀 옆 점으로. */
  amenities?: { toilet?: boolean; water?: boolean; light?: boolean };
};

/** [남, 서, 북, 동] (위도·경도). */
export type MapBounds = readonly [number, number, number, number];
/** 지도 자리: 가운데와 배율. */
export type MapView = { lat: number; lng: number; zoom: number };
/** 지도에 그릴 선(코스 등). path 는 [위도, 경도] 순서. credit: 선을 그릴 때 지도 출처 줄에 더할 글(예: OSM 자료 "코스 © OpenStreetMap 기여자"). */
/**
 * 코스 선. direction 이 있으면 달리는 방향을 그린다(v2 ⑯-5: 흐르는 화살표 · 출발 ▶ · 도착 깃발 · 반환점 ↩ · 칩 "× N바퀴",
 * lib/course-flow · components/map/course-flow-svg). path 순서 = 달리는 순서. direction 이 "unknown" 이면 선만.
 */
export type MapLine = {
  id: string; path: readonly (readonly [number, number])[]; color?: string; credit?: string;
  direction?: "known" | "unknown"; turnarounds?: readonly number[]; laps?: number;
  /**
   * 자료로만 있는 선(v2 6+7 2차, 검수 전): 얇고 옅게, 출발 · 1km 표시 없음(달리는 차례가 없는 선). 한 곳이 여러 조각이면 id 를 "<곳 id>~<n>" 로 —
   * 그 곳을 고르면 조각이 다 보인다.
   */
  faint?: boolean;
};
/**
 * 지도를 어디로 보낼지. key 가 바뀔 때만 옮긴다(그 사이 사람이 끌고 당긴 자리는 지키고, 걸러도 다시 맞추지 않는다).
 * korea: 전국, bounds: 이 범위가 다 보이게(maxZoom 까지만 당김), view: 이 가운데·배율.
 */
export type MapFrame = { key: string; korea?: boolean; bounds?: MapBounds; view?: MapView; maxZoom?: number };

export const MIN_ZOOM = 6;
export const MAX_ZOOM = 19;
/** 전국이 한눈에 보이는 범위. */
export const KOREA_BOUNDS: MapBounds = [33.1, 125.0, 38.6, 130.0];

export type MapMode = "sido" | "cluster" | "pins" | "labels" | "course";

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/** 배율 → 모드(§15-19 표). 소수 배율(그린 지도)은 내려서 본다. */
export function mapMode(zoom: number): MapMode {
  const z = Math.floor(zoom + 1e-6);
  if (z <= 8) return "sido";
  if (z <= 12) return "cluster";
  if (z <= 14) return "pins";
  if (z <= 16) return "labels";
  return "course";
}

/** 모드마다 그리는 것. names: "all" = 이름표 다(겹치면 숨김), "focus" = 고른 것·마우스 올린 것만. */
export function modeFeatures(mode: MapMode) {
  const deep = mode === "course";
  const near = mode === "labels" || deep;
  return {
    names: near ? ("all" as const) : ("focus" as const),
    lines: near,
    start: near,
    thickLines: deep,
    kmTicks: deep,
    amenities: deep,
  };
}

// ── 지도에 더 보기(겹쳐 그리는 층)와 지도 모양 ──
export type LayerId = "course" | "bike" | "toilet" | "water" | "light";
/** minZoom: 이 배율부터 보인다. 더 멀리서 누르면 이 배율까지 당긴다(회색으로 막지 않는다). */
export const LAYERS: readonly { id: LayerId; label: string; minZoom: number }[] = [
  { id: "course", label: "코스 선", minZoom: 15 },
  { id: "bike", label: "자전거길", minZoom: 11 },
  { id: "toilet", label: "화장실", minZoom: 17 },
  { id: "water", label: "급수대", minZoom: 17 },
  { id: "light", label: "야간 조명", minZoom: 17 },
];
export type MapTypeId = "normal" | "satellite" | "terrain";
export const MAP_TYPES: readonly { id: MapTypeId; label: string }[] = [
  { id: "normal", label: "일반" },
  { id: "satellite", label: "위성" },
  { id: "terrain", label: "지형" },
];

/** 층을 켤 때 가야 할 배율. 이미 보이는 배율이면 그대로(null). */
export function layerZoomTarget(layer: LayerId, zoom: number): number | null {
  const min = LAYERS.find((item) => item.id === layer)?.minZoom ?? MIN_ZOOM;
  return zoom + 1e-6 >= min ? null : min;
}

// ── 화면 좌표(웹 메르카토르 px) ──
const TILE = 256;
/** 그 배율에서 세계 지도 위 px 자리(네이버·구글과 같은 메르카토르). */
export function worldPx(lat: number, lng: number, zoom: number): [number, number] {
  const size = TILE * 2 ** zoom;
  const sin = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return [((lng + 180) / 360) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size];
}

/** 1px 이 몇 m 인지(그 위도에서). */
export function metersPerPx(lat: number, zoom: number) {
  return (156_543.033_92 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

/** 축척 막대: maxPx 안에 들어가는 가장 큰 1·2·5 단위 거리. */
export function scaleBar(lat: number, zoom: number, maxPx = 96) {
  const per = metersPerPx(lat, zoom);
  const most = per * maxPx;
  const power = 10 ** Math.floor(Math.log10(most));
  const step = [5, 2, 1].map((n) => n * power).find((m) => m <= most) ?? power;
  return { meters: step, px: Math.round(step / per), label: step >= 1000 ? `${step / 1000}km` : `${step}m` };
}

export function inBounds(point: { lat: number; lng: number }, bounds: MapBounds, margin = 0) {
  const [south, west, north, east] = bounds;
  const dLat = (north - south) * margin;
  const dLng = (east - west) * margin;
  return point.lat >= south - dLat && point.lat <= north + dLat && point.lng >= west - dLng && point.lng <= east + dLng;
}

/** 점들을 다 담는 범위(조금 넓혀서, 한 점이어도 너무 당겨지지 않게 약 2km). */
export function boundsOf(points: readonly { lat: number; lng: number }[], pad = 0.01): MapBounds | null {
  if (!points.length) return null;
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  for (const p of points) { s = Math.min(s, p.lat); n = Math.max(n, p.lat); w = Math.min(w, p.lng); e = Math.max(e, p.lng); }
  return [s - pad, w - pad * 1.2, n + pad, e + pad * 1.2];
}

// ── 묶기 ──
/** 묶음 테두리 색 비율: 색마다 몇 곳인지(많은 순). */
export type ColorMix = readonly { color: string; share: number }[];
export type LodKind = "bubble" | "cluster" | "pin";
export type LodItem = MapPin & { kind: LodKind; mix?: ColorMix };
export const CLUSTER_PREFIX = "cluster:";
export const BUBBLE_PREFIX = "sido:";
/** 화면에서 이 거리(px) 안에 모인 핀을 하나로 묶는다. */
export const CLUSTER_CELL_PX = 64;
const DEFAULT_COLOR = "#1d3047";

export function colorMix(pins: readonly MapPin[]): ColorMix {
  const counts = new Map<string, number>();
  for (const pin of pins) counts.set(pin.color ?? DEFAULT_COLOR, (counts.get(pin.color ?? DEFAULT_COLOR) ?? 0) + (pin.count ?? 1));
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  return [...counts].map(([color, n]) => ({ color, share: n / total })).sort((a, b) => b.share - a.share || a.color.localeCompare(b.color));
}

/** 테두리용 conic-gradient(네이버 지도 HTML 마커). */
export function ringGradient(mix: ColorMix) {
  if (mix.length <= 1) return mix[0]?.color ?? DEFAULT_COLOR;
  let at = 0;
  const stops = mix.map(({ color, share }) => { const from = at; at += share * 100; return `${color} ${from.toFixed(1)}% ${at.toFixed(1)}%`; });
  return `conic-gradient(${stops.join(", ")})`;
}

const groupLabel = (items: readonly MapPin[]) => {
  const total = items.reduce((sum, item) => sum + (item.count ?? 1), 0);
  return `${items.map((item) => item.label).slice(0, 3).join(", ")}${items.length > 3 ? " 등" : ""} ${total}곳`;
};

/** 지금 배율에서 가까운 핀을 화면 칸(64px)으로 묶는다. 이미 묶음인 핀(count)과 고른 핀은 묶지 않는다. */
export function clusterPins(pins: readonly MapPin[], zoom: number, keep?: string | null) {
  const z = Math.floor(zoom + 1e-6);
  const cells = new Map<string, MapPin[]>();
  const items: LodItem[] = [];
  for (const pin of pins) {
    if (pin.count || pin.id === keep) { items.push({ ...pin, kind: pin.count ? "cluster" : "pin" }); continue; }
    const [x, y] = worldPx(pin.lat, pin.lng, z);
    const key = `${z}:${Math.floor(x / CLUSTER_CELL_PX)}:${Math.floor(y / CLUSTER_CELL_PX)}`;
    const list = cells.get(key);
    if (list) list.push(pin); else cells.set(key, [pin]);
  }
  const groups = new Map<string, MapPin[]>();
  for (const [key, list] of cells) {
    if (list.length === 1) { items.push({ ...list[0], kind: "pin" }); continue; }
    const id = `${CLUSTER_PREFIX}${key}`;
    groups.set(id, list);
    const lat = list.reduce((sum, item) => sum + item.lat, 0) / list.length;
    const lng = list.reduce((sum, item) => sum + item.lng, 0) / list.length;
    items.push({ id, lat, lng, count: list.length, label: groupLabel(list), kind: "cluster", mix: colorMix(list) });
  }
  return { items, groups };
}

/** 시·도 동그라미: group(시·도)마다 하나, 자리는 pointOf(시·도 이름표 자리). group 없는 핀과 고른 핀은 그대로. */
export function sidoBubbles(pins: readonly MapPin[], pointOf: (group: string) => { lat: number; lng: number } | null, keep?: string | null) {
  const byGroup = new Map<string, MapPin[]>();
  const items: LodItem[] = [];
  for (const pin of pins) {
    if (pin.id === keep || !pin.group || pin.count) { items.push({ ...pin, kind: pin.count ? "cluster" : "pin" }); continue; }
    const list = byGroup.get(pin.group);
    if (list) list.push(pin); else byGroup.set(pin.group, [pin]);
  }
  const groups = new Map<string, MapPin[]>();
  for (const [group, list] of byGroup) {
    const point = pointOf(group) ?? { lat: list.reduce((s, p) => s + p.lat, 0) / list.length, lng: list.reduce((s, p) => s + p.lng, 0) / list.length };
    const id = `${BUBBLE_PREFIX}${group}`;
    groups.set(id, list);
    items.push({ id, lat: point.lat, lng: point.lng, count: list.length, label: `${group} ${list.length}곳`, caption: group, kind: "bubble", mix: colorMix(list) });
  }
  return { items, groups };
}

/**
 * 배율에 맞춰 보일 것을 고른다.
 * - lod 를 끄면(묶지 않는 지도) 핀을 그대로 둔다.
 * - bounds 를 주면 그 범위(+ 가장자리 20%) 밖 핀은 뺀다(고른 핀은 늘 남김). 묶기는 범위를 거르기 전 전체로 해서 숫자가 흔들리지 않게 한다.
 */
export function lodItems(pins: readonly MapPin[], zoom: number, options: { lod: boolean; keep?: string | null; bounds?: MapBounds | null; pointOf?: (group: string) => { lat: number; lng: number } | null }) {
  const { lod, keep, bounds, pointOf } = options;
  const mode = mapMode(zoom);
  let out: { items: LodItem[]; groups: Map<string, MapPin[]> };
  if (!lod) out = { items: pins.map((pin) => ({ ...pin, kind: pin.count ? "cluster" : "pin" })), groups: new Map() };
  else if (mode === "sido" && pointOf && pins.some((pin) => pin.group)) out = sidoBubbles(pins, pointOf, keep);
  else if (mode === "sido" || mode === "cluster") out = clusterPins(pins, zoom, keep);
  else out = { items: pins.map((pin) => ({ ...pin, kind: pin.count ? "cluster" : "pin" })), groups: new Map() };
  if (bounds) out.items = out.items.filter((item) => item.id === keep || inBounds(item, bounds, 0.2));
  return { mode, ...out };
}

/** 숫자 핀끼리 화면에서 겹치면 조금씩 벌린다(메르카토르 px, 그 배율 기준). 자리만 바꾼 새 목록을 돌려준다. */
export function spreadCounts<T extends { lat: number; lng: number; count?: number }>(items: readonly T[], zoom: number, radius: (item: T) => number): T[] {
  const size = TILE * 2 ** zoom;
  const out = items.map((item) => { const [x, y] = worldPx(item.lat, item.lng, zoom); return { item, x, y }; });
  const counted = out.filter((entry) => entry.item.count);
  for (let round = 0; round < 16; round += 1) {
    let moved = false;
    for (let i = 0; i < counted.length; i += 1) {
      for (let j = i + 1; j < counted.length; j += 1) {
        const a = counted[i];
        const b = counted[j];
        const need = radius(a.item) + radius(b.item) + 3;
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
  return out.map(({ item, x, y }) => {
    if (!item.count) return item;
    const lng = (x / size) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * y) / size;
    const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { ...item, lat, lng };
  });
}

// ── 이름표 겹침 숨기기 ──
export type LabelBox = { id: string; x0: number; y0: number; x1: number; y1: number; rank?: number };
const hit = (a: LabelBox, b: LabelBox) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** 겹치는 이름표 중 덜 중요한 것을 숨긴다. 남기는 순서: keep(고른 것·마우스 올린 것) → rank 큰 것 → 들어온 순서. blocked = 핀 등 이름표가 덮으면 안 되는 자리. */
export function placeLabels(boxes: readonly LabelBox[], keep: readonly string[] = [], blocked: readonly LabelBox[] = []) {
  const order = boxes.map((box, index) => ({ box, index })).sort((a, b) => {
    const ka = keep.indexOf(a.box.id);
    const kb = keep.indexOf(b.box.id);
    if (ka !== kb) return (ka < 0 ? Infinity : ka) - (kb < 0 ? Infinity : kb);
    return (b.box.rank ?? 0) - (a.box.rank ?? 0) || a.index - b.index;
  });
  const taken: LabelBox[] = [];
  const shown = new Set<string>();
  for (const { box } of order) {
    const forced = keep.includes(box.id);
    if (!forced && (taken.some((other) => hit(box, other)) || blocked.some((other) => other.id !== box.id && hit(box, other)))) continue;
    taken.push(box);
    shown.add(box.id);
  }
  return shown;
}

/** 글자 폭 어림(px). 한글은 한 칸, 숫자·영문은 반 칸 남짓. */
export function textWidth(text: string, size: number) {
  let em = 0;
  for (const ch of text) em += ch === " " ? 0.3 : ch.charCodeAt(0) > 0x2e7f ? 0.97 : /[()·.,]/.test(ch) ? 0.36 : 0.6;
  return em * size;
}

// ── 코스 1km 표시 ──
const DEG = Math.PI / 180;
export function meters(a: readonly [number, number], b: readonly [number, number]) {
  const h = Math.sin(((b[0] - a[0]) * DEG) / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(((b[1] - a[1]) * DEG) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}
/** 선을 따라 every km 마다의 자리(끝에 너무 붙은 것은 뺌). */
export function kmTicks(line: readonly (readonly [number, number])[], every = 1) {
  const marks: { km: number; at: [number, number] }[] = [];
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
  return marks.filter((mark) => done - mark.km * 1000 > 150);
}

// ── 주소창에 자리 저장(?c=위도,경도&z=배율) ──
export function viewQuery(view: MapView) {
  return `c=${view.lat.toFixed(5)},${view.lng.toFixed(5)}&z=${Math.round(view.zoom * 10) / 10}`;
}
/** 주소의 ?c=&z= 를 읽는다. 우리나라 밖이거나 틀리면 null. */
export function parseViewQuery(search: string): MapView | null {
  const params = new URLSearchParams(search);
  const c = params.get("c");
  const z = Number(params.get("z"));
  if (!c || !Number.isFinite(z)) return null;
  const [lat, lng] = c.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (!inBounds({ lat, lng }, KOREA_BOUNDS, 0.3)) return null;
  return { lat, lng, zoom: clampZoom(z) };
}

/**
 * "이 지역에서 다시 찾기"로 찾을 자리: 누르는 순간 지도에서 읽은 지금 자리가 먼저, 못 읽으면 마지막 멈춤 자리.
 * 멈춤 알림은 지도가 멈추고 조금 뒤에 오므라, 옮긴 직후 누르면 마지막 멈춤은 그 전 자리다.
 */
export function searchAreaOf<T extends { view: MapView; bounds: MapBounds }>(now: T | null | undefined, stopped: T | null | undefined): T | null {
  return now ?? stopped ?? null;
}

/** 범위를 상자(px)에 담는 배율(메르카토르). */
export function zoomToFit(bounds: MapBounds, width: number, height: number) {
  const [s, w, n, e] = bounds;
  for (let z = MAX_ZOOM; z > MIN_ZOOM; z -= 0.25) {
    const [x0, y1] = worldPx(s, w, z);
    const [x1, y0] = worldPx(n, e, z);
    if (x1 - x0 <= width && y1 - y0 <= height) return z;
  }
  return MIN_ZOOM;
}

/** 휠 한 번(또는 손가락 모으기)의 배율 변화. 마우스 휠 한 칸(약 100) = 1단계, 트랙패드는 잘게. */
export function wheelZoomDelta(deltaY: number, deltaMode: number, pinch: boolean) {
  const px = deltaMode === 1 ? deltaY * 33 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const delta = -px / (pinch ? 60 : 100);
  return Math.max(-1, Math.min(1, delta));
}
