// 인증 카드 배치 계산(REVISION_v24 §63-3 나 · 다) — 그리기 전 단계: 카드 픽셀의 네모들만 내줘요(그리기는 20-C3 시안 오케이 뒤).
//
// 정한 것:
//   - 크기: 4:5 = 1080×1350(피드) · 9:16 = 1080×1920(스토리) · 투명 스티커 = 1080×1080(바탕 없음 · 숫자만).
//   - 길 카드: 길 그림 자리(art) = 카드 넓이의 70%(가로 · 세로 모두 √0.7 배 · 가운데). 길은 그 안에 비율(ar) 그대로 · 긴 변을 꽉.
//   - 숫자 칸(거리 · 시간 · 페이스 세로로): 카드 폭 36% 의 세로 띠를 왼쪽 / 오른쪽에 둘 수 있어요. 사람이 고르지 않았으면(auto)
//     두 띠 안을 지나는 길 선의 양(4px 마다 찍은 점 수)을 세어 적은 쪽 — 같으면 오른쪽.
//   - 길이 없으면(실내 · 근력 · 짧은 길 · 가림 뒤 40% 아래) 트랙 카드: 같은 70% 자리에 트랙 그림 · 숫자는 트랙 안쪽 가운데.
//   - 기록 카드: 위 작은 글(날짜 · 훈련 이름) · 숫자 · 고른 칸(2열 × 3줄 · 6칸까지) · 아래 귀퉁이 표시(로봄).
import type { CardRoute, Side } from "./types";

export type Rect = { x: number; y: number; w: number; h: number };

export const CARD_SIZES = {
  feed: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
  sticker: { w: 1080, h: 1080 },
} as const;
export type CardSize = keyof typeof CARD_SIZES;
/** 어떤 카드를 그릴지: 길 카드(길이 없으면 트랙 카드) · 기록 카드. 카드 자료의 면 이름(types CardFace = "route" · "stats")과 다른 것이에요. */
export type LayoutFace = "route" | "record";

export const ROUTE_FILL = 0.7;
const PAD = 64;
const NUMBERS_W = 0.36;
const NUMBERS_H = 0.42;
const HEADER_H = 96;
const MARK = { w: 240, h: 64 };
const GAP = 24;
/** 숫자 칸 안의 몫: 거리(가장 큼) · 시간 · 페이스 */
const STAT_SHARES = [0.46, 0.27, 0.27];
const INK_STEP = 4;
const FIELD_COLS = 2;
const FIELD_MAX = 6;

export type LayoutInput = {
  face: LayoutFace;
  size: CardSize;
  /** 길 모양(maskRoute 결과). 없으면 트랙 카드 */
  route?: CardRoute | null;
  /** 숫자 자리: 사람이 고른 쪽 · auto(기본) = 길이 빈 쪽 */
  side?: Side | "auto";
  /** 기록 카드에 켠 칸 수(6칸까지 그려요) */
  fields?: number;
};

export type CardLayout = {
  face: "route" | "track" | "record" | "sticker";
  w: number;
  h: number;
  /** 바탕 없는 그림(투명 스티커) */
  transparent: boolean;
  side: Side;
  /** 위 작은 글(날짜 · 훈련 이름) */
  header: Rect | null;
  /** 길 · 트랙 그림 자리(카드의 70%) */
  art: Rect | null;
  /** 길 모양이 실제로 그려지는 네모(비율 = ar) */
  routeBox: Rect | null;
  /** 숫자 칸 전체 */
  numbers: Rect;
  /** [거리, 시간, 페이스] */
  stats: Rect[];
  /** 고른 칸들(기록 카드) */
  fields: Rect[];
  /** 귀퉁이 표시(로봄 러너 묶음 + "로봄") */
  mark: Rect | null;
};

function stack(box: Rect): Rect[] {
  const out: Rect[] = [];
  let y = box.y;
  for (const share of STAT_SHARES) {
    const h = box.h * share;
    out.push({ x: box.x, y, w: box.w, h });
    y += h;
  }
  return out;
}

/** 길 · 트랙 그림 자리: 카드 넓이의 70% · 가운데 */
function artRect(w: number, h: number): Rect {
  const k = Math.sqrt(ROUTE_FILL);
  return { x: (w - w * k) / 2, y: (h - h * k) / 2, w: w * k, h: h * k };
}

/** 길 모양(비율 ar)을 자리 안에 꽉 · 가운데 */
function fitRoute(art: Rect, ar: number): Rect {
  const ratio = Number.isFinite(ar) && ar > 0 ? ar : 1;
  const [w, h] = ratio >= art.w / art.h ? [art.w, art.w / ratio] : [art.h * ratio, art.h];
  return { x: art.x + (art.w - w) / 2, y: art.y + (art.h - h) / 2, w, h };
}

/** 숫자 띠(왼쪽 / 오른쪽) */
function numbersRect(w: number, h: number, side: Side): Rect {
  const colW = w * NUMBERS_W;
  const colH = h * NUMBERS_H;
  return { x: side === "left" ? PAD : w - PAD - colW, y: (h - colH) / 2, w: colW, h: colH };
}

function markRect(w: number, h: number, side: Side): Rect {
  return { x: side === "left" ? PAD : w - PAD - MARK.w, y: h - PAD - MARK.h, w: MARK.w, h: MARK.h };
}

/** 0~1000 칸 점 → 카드 픽셀(routeBox 안) */
export function routeToCard(pts: readonly (readonly [number, number])[], box: Rect): [number, number][] {
  const k = Math.max(box.w, box.h) / 1000;
  return pts.map(([x, y]) => [box.x + x * k, box.y + y * k]);
}

const contains = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** 왼쪽 · 오른쪽 숫자 띠 안을 지나는 길 선의 양(4px 마다 찍은 점 수) */
export function sideInk(route: CardRoute, layout: { w: number; h: number; routeBox: Rect | null }): Record<Side, number> {
  const ink: Record<Side, number> = { left: 0, right: 0 };
  if (!layout.routeBox || route.pts.length === 0) return ink;
  const cols: Record<Side, Rect> = { left: numbersRect(layout.w, layout.h, "left"), right: numbersRect(layout.w, layout.h, "right") };
  const pts = routeToCard(route.pts, layout.routeBox);
  const count = (x: number, y: number) => {
    if (contains(cols.left, x, y)) ink.left += 1;
    if (contains(cols.right, x, y)) ink.right += 1;
  };
  count(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / INK_STEP));
    for (let k = 1; k <= n; k += 1) count(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  }
  return ink;
}

/** 카드 자리 계산. 같은 입력 → 늘 같은 결과. */
export function layoutCard(input: LayoutInput): CardLayout {
  const size = CARD_SIZES[input.size] ?? CARD_SIZES.feed;
  const { w, h } = size;
  const chosen: Side | null = input.side === "left" || input.side === "right" ? input.side : null;

  if (input.size === "sticker") {
    const numbers = { x: PAD, y: PAD, w: w - 2 * PAD, h: h - 2 * PAD };
    return { face: "sticker", w, h, transparent: true, side: chosen ?? "right", header: null, art: null, routeBox: null, numbers, stats: stack(numbers), fields: [], mark: null };
  }

  const header: Rect = { x: PAD, y: PAD, w: w - 2 * PAD, h: HEADER_H };

  if (input.face === "route") {
    const art = artRect(w, h);
    const route = input.route && Array.isArray(input.route.pts) && input.route.pts.length >= 2 ? input.route : null;
    if (!route) {
      // 트랙 카드: 숫자는 트랙 안쪽 가운데
      const side = chosen ?? "right";
      const numbers = { x: art.x + art.w * 0.2, y: art.y + art.h * 0.25, w: art.w * 0.6, h: art.h * 0.5 };
      return { face: "track", w, h, transparent: false, side, header, art, routeBox: null, numbers, stats: stack(numbers), fields: [], mark: markRect(w, h, side) };
    }
    const routeBox = fitRoute(art, route.ar);
    let side: Side = chosen ?? "right";
    if (!chosen) {
      const ink = sideInk(route, { w, h, routeBox });
      side = ink.left < ink.right ? "left" : "right";
    }
    const numbers = numbersRect(w, h, side);
    return { face: "route", w, h, transparent: false, side, header, art, routeBox, numbers, stats: stack(numbers), fields: [], mark: markRect(w, h, side) };
  }

  // 기록 카드
  const side = chosen ?? "right";
  const mark = markRect(w, h, side);
  const numbers = { x: PAD, y: header.y + header.h + GAP * 2, w: w - 2 * PAD, h: h * 0.38 };
  const count = Math.max(0, Math.min(FIELD_MAX, Math.floor(Number(input.fields) || 0)));
  const fields: Rect[] = [];
  if (count > 0) {
    const top = numbers.y + numbers.h + GAP * 2;
    const bottom = mark.y - GAP * 2;
    const rows = Math.ceil(FIELD_MAX / FIELD_COLS);
    const cellW = (w - 2 * PAD - GAP * (FIELD_COLS - 1)) / FIELD_COLS;
    const cellH = (bottom - top - GAP * (rows - 1)) / rows;
    for (let i = 0; i < count; i += 1) {
      const [row, col] = [Math.floor(i / FIELD_COLS), i % FIELD_COLS];
      fields.push({ x: PAD + col * (cellW + GAP), y: top + row * (cellH + GAP), w: cellW, h: cellH });
    }
  }
  return { face: "record", w, h, transparent: false, side, header, art: null, routeBox: null, numbers, stats: stack(numbers), fields, mark };
}
