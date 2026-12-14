// 포인터 끌기의 순수 부분: 누름 → 끌기/밀어 빼기/스크롤 가르기, 놓일 자리 찾기, 비켜 주기 · 코랄 선 자리.
// 부품(components/drag)은 재고(getBoundingClientRect) 이벤트만 넘기고, 판단은 여기서 해요(DOM 없이 시험).
import { canDrop, type DragItem, type Lists, type Pos, type Refusal, type RuleOf } from "./model";

/** 폰 · 태블릿 길게 누르기(⑱-16 "길게 눌러 끌기"). */
export const LONG_PRESS_MS = 400;
/** 길게 누르기 전 이만큼 움직이면 스크롤(또는 밀기)로 봐요. */
export const TOUCH_SLOP = 8;
/** 마우스는 손잡이를 잡고 이만큼 움직이면 끌기 시작(그냥 누름은 클릭). */
export const MOUSE_START = 4;
/** 옆으로 밀어 빼기: 줄 너비의 이 비율 또는 이 px 넘게 밀고 떼면 빠짐. */
export const SWIPE_RATIO = 0.35;
export const SWIPE_MIN_PX = 88;

export type PointerKind = "mouse" | "pen" | "touch";

export type Gesture =
  | { phase: "idle" }
  | { phase: "press"; touch: boolean; x0: number; y0: number; t0: number; canSwipe: boolean; width: number }
  | { phase: "drag"; x0: number; y0: number }
  | { phase: "swipe"; x0: number; dx: number; width: number }
  /** 누르기 전 움직임 → 브라우저 스크롤에 맡김(손 뗄 때까지 아무것도 안 함). */
  | { phase: "scroll" };

export type GestureEvent =
  | { type: "down"; pointer: PointerKind; x: number; y: number; t: number; onHandle: boolean; canSwipe?: boolean; width?: number }
  | { type: "move"; x: number; y: number; t: number }
  | { type: "timer"; t: number }
  | { type: "up" }
  | { type: "cancel" };

export type GestureOut = {
  g: Gesture;
  /** 이번에 끌기가 시작됨. */
  start?: boolean;
  /** 끄는 중 움직임(시작 포함). */
  drag?: { x: number; y: number };
  /** 밀기 중 가로 거리. */
  swipe?: number;
  /** 끝: 놓기 · 취소 · 밀어서 빼기 · 밀기 되돌림 · 그냥 누름(클릭). */
  end?: "drop" | "cancel" | "remove" | "snap" | "click";
};

export const GESTURE_IDLE: Gesture = { phase: "idle" };

export const swipeGone = (dx: number, width: number) => Math.abs(dx) >= Math.max(SWIPE_MIN_PX, width * SWIPE_RATIO);

export function gestureStep(g: Gesture, ev: GestureEvent): GestureOut {
  if (ev.type === "down") {
    if (g.phase !== "idle") return { g };
    const touch = ev.pointer === "touch";
    if (!touch && !ev.onHandle) return { g }; // PC 는 손잡이로만
    return { g: { phase: "press", touch, x0: ev.x, y0: ev.y, t0: ev.t, canSwipe: touch && !!ev.canSwipe, width: ev.width ?? 0 } };
  }
  if (ev.type === "cancel") {
    if (g.phase === "drag") return { g: GESTURE_IDLE, end: "cancel" };
    if (g.phase === "swipe") return { g: GESTURE_IDLE, end: "snap" };
    return { g: GESTURE_IDLE };
  }
  if (ev.type === "up") {
    if (g.phase === "drag") return { g: GESTURE_IDLE, end: "drop" };
    if (g.phase === "swipe") return { g: GESTURE_IDLE, end: swipeGone(g.dx, g.width) ? "remove" : "snap" };
    if (g.phase === "press") return { g: GESTURE_IDLE, end: "click" };
    return { g: GESTURE_IDLE };
  }
  if (ev.type === "timer") {
    if (g.phase === "press" && g.touch && ev.t - g.t0 >= LONG_PRESS_MS) return { g: { phase: "drag", x0: g.x0, y0: g.y0 }, start: true, drag: { x: g.x0, y: g.y0 } };
    return { g };
  }
  // move
  if (g.phase === "drag") return { g, drag: { x: ev.x, y: ev.y } };
  if (g.phase === "swipe") {
    const dx = ev.x - g.x0;
    return { g: { ...g, dx }, swipe: dx };
  }
  if (g.phase !== "press") return { g };
  const dx = ev.x - g.x0;
  const dy = ev.y - g.y0;
  const dist = Math.hypot(dx, dy);
  if (!g.touch) return dist > MOUSE_START ? { g: { phase: "drag", x0: g.x0, y0: g.y0 }, start: true, drag: { x: ev.x, y: ev.y } } : { g };
  if (ev.t - g.t0 >= LONG_PRESS_MS) return { g: { phase: "drag", x0: g.x0, y0: g.y0 }, start: true, drag: { x: ev.x, y: ev.y } };
  if (dist <= TOUCH_SLOP) return { g };
  if (g.canSwipe && Math.abs(dx) > Math.abs(dy) * 1.5) return { g: { phase: "swipe", x0: g.x0, dx, width: g.width }, swipe: dx };
  return { g: { phase: "scroll" } };
}

// ── 놓일 자리 ──
export type Span = { start: number; size: number };
export type Box = { left: number; top: number; width: number; height: number };

/** 끌고 있는 점이 줄 사이 몇 번째 틈인가(0 ~ 개수). 각 칸 가운데를 넘으면 다음 틈. */
export function gapAt(spans: readonly Span[], p: number): number {
  for (let i = 0; i < spans.length; i += 1) if (p < spans[i].start + spans[i].size / 2) return i;
  return spans.length;
}

/** 틈 번호 → 끝난 뒤 자리. 같은 목록에서 아래로 옮기면 자기 자리가 빠지니 하나 줄어요. */
export const gapToIndex = (sameList: boolean, fromIndex: number, gap: number) => (sameList && gap > fromIndex ? gap - 1 : gap);

export const inBox = (box: Box, x: number, y: number) => x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height;

/** 겹친 놓는 곳 중 가장 작은 것(폰 미리보기 안의 목록이 미리보기보다 먼저). */
export function pickZone<Z extends { id: string; box: Box }>(zones: readonly Z[], x: number, y: number): Z | null {
  let best: Z | null = null;
  for (const zone of zones) {
    if (!inBox(zone.box, x, y)) continue;
    if (!best || zone.box.width * zone.box.height < best.box.width * best.box.height) best = zone;
  }
  return best;
}

/** 끄는 것: 목록 안 아이템(from) 또는 목록 밖(source, 예: 서랍). */
export type DragFrom = { pos: Pos } | { source: string };
export const fromList = (from: DragFrom) => ("pos" in from ? from.pos.list : from.source);

/** 재어 둔 놓는 곳. kind=list 면 spans(아이템 칸, 목록 기준) 를 가짐.
 *  id = 화면 위 한 곳, list = 자료 목록 id(같은 목록을 두 곳에 그릴 수 있음: 주간 판 월 + 폰 미리보기 월). 없으면 id. */
export type Measured = { id: string; list?: string; kind: "list" | "zone"; box: Box; axis: "x" | "y"; spans: Span[] };

export type Target =
  | { kind: "list"; zone: string; pos: Pos; refusal: Refusal | null }
  | { kind: "zone"; zone: string; refusal: Refusal | null }
  | null;

/** 점(x, y — 문서 기준)에서 놓일 곳. 목록 규칙은 model.canDrop 그대로. zoneOk 는 목록이 아닌 놓는 곳의 accepts. */
export function targetAt<T extends DragItem>(
  zones: readonly Measured[], x: number, y: number,
  drag: { item: T; from: DragFrom; copy: boolean },
  lists: Lists<T>, rule: RuleOf<T>,
  zoneOk: (zone: string, item: T, from: string) => boolean = () => true,
): Target {
  const zone = pickZone(zones, x, y);
  if (!zone) return null;
  const from = fromList(drag.from);
  if (zone.kind === "zone") return { kind: "zone", zone: zone.id, refusal: zoneOk(zone.id, drag.item, from) ? null : "refused" };
  const list = zone.list ?? zone.id;
  const p = zone.axis === "y" ? y - zone.box.top : x - zone.box.left;
  const gap = gapAt(zone.spans, p);
  const same = "pos" in drag.from && drag.from.pos.list === list && !drag.copy;
  const index = gapToIndex(same, "pos" in drag.from ? drag.from.pos.index : -1, gap);
  const copy = drag.copy || !("pos" in drag.from);
  return { kind: "list", zone: zone.id, pos: { list, index }, refusal: canDrop(lists, rule, drag.item, from, list, copy) };
}

export const sameTarget = (a: Target, b: Target) =>
  a === b || (!!a && !!b && a.kind === b.kind && a.refusal === b.refusal &&
    (a.kind === "list" ? b.kind === "list" && a.zone === b.zone && a.pos.list === b.pos.list && a.pos.index === b.pos.index : b.kind === "zone" && a.zone === b.zone));

/** 비켜 주기: 그 목록 i 번째 아이템이 끄는 것 크기만큼 몇 칸 밀리나(-1 · 0 · 1). */
export function shiftOf(list: string, i: number, from: DragFrom, to: Pos | null, copy: boolean): -1 | 0 | 1 {
  const own = "pos" in from ? from.pos : null;
  const moving = !!own && !copy;
  if (to && own && moving && own.list === to.list && list === to.list) {
    const f = own.index, t = to.index;
    if (t > f && i > f && i <= t) return -1;
    if (t < f && i >= t && i < f) return 1;
    return 0;
  }
  if (own && moving && list === own.list && i > own.index) return -1; // 빠져나간 목록은 틈을 메워요
  if (to && list === to.list && i >= to.index && !(own && moving && own.list === to.list)) return 1;
  return 0;
}

/** 코랄 선이 들어갈 빈칸(목록 기준 시작 · 크기). size = 끄는 것 크기, gap = 줄 사이 간격, pad = 목록 앞 여백. */
export function slotSpan(spans: readonly Span[], list: string, from: DragFrom, to: Pos, copy: boolean, size: number, gap: number, pad = 0): Span {
  const own = "pos" in from ? from.pos : null;
  if (own && !copy && own.list === list) {
    const f = own.index, t = to.index;
    if (t === f) return { start: spans[f]?.start ?? pad, size };
    if (t > f) { const s = spans[t]; return { start: s ? s.start + s.size - size : pad, size }; }
    return { start: spans[t]?.start ?? pad, size };
  }
  const t = to.index;
  if (t < spans.length) return { start: spans[t].start, size };
  const last = spans[spans.length - 1];
  return { start: last ? last.start + last.size + gap : pad, size };
}

/** 화면 끝 가까이 끌면 저절로 스크롤(px/프레임). edge 안쪽일수록 빨라요. */
export function autoScroll(p: number, viewport: number, edgeStart = 56, edgeEnd = 56, max = 18): number {
  if (p < edgeStart) return -Math.ceil(max * Math.min(1, (edgeStart - p) / edgeStart));
  if (p > viewport - edgeEnd) return Math.ceil(max * Math.min(1, (p - (viewport - edgeEnd)) / edgeEnd));
  return 0;
}

// ── 안쪽 스크롤 상자(좁은 화면에서 가로로 미는 주간 판 등) ──
/** 끄는 동안 안쪽 상자가 스크롤되면 놓는 곳 상자만 다시 재요. 아이템 칸(spans)은 목록 기준이라 그대로(비켜 주기 transform 이 섞이지 않게). */
export function reboxZones(zones: readonly Measured[], boxOf: (zone: Measured) => Box | null): Measured[] {
  return zones.map((zone) => {
    const box = boxOf(zone);
    return box ? { ...zone, box } : zone;
  });
}

/** 안쪽 상자 끝 가까이 끌면 그 상자를 저절로 스크롤(px/프레임). 더 갈 곳이 없으면 0. */
export function edgeScroll(p: number, start: number, size: number, scrolled: number, room: number, edge = 40, max = 14): number {
  if (room <= 0 || p < start || p > start + size) return 0;
  const step = autoScroll(p - start, size, edge, edge, max);
  if (step < 0) return scrolled > 0 ? Math.max(step, -scrolled) : 0;
  if (step > 0) return scrolled < room ? Math.min(step, room - scrolled) : 0;
  return 0;
}
