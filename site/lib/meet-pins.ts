// 정모 지도 핀 2판 자리 계산(⑳ 20-M1 · REVISION_v24 §63-1 가). 화면(MeetMap)과 시험이 같이 쓴다 — 전부 이 기기 안 계산.
// 알약 = [요일 동그라미] 오전 6:30 · 고른 알약 = 남색 · 크게 · 날짜 · 겹치면 숫자 묶음 · 같은 자리 "+2". 겹친 알약 0 · 묶음 수의 합 = 칸 안 정모 수.
import { clockParts, isWeekend } from "./meet-find";
import { fromScreen, metersBetween, placePins, toScreen, type Bounds, type Box, type PinNode, type View } from "./meet-map";

/** 정모 핀 하나. diff = 오늘에서 며칠 뒤(0 = 오늘). time = "06:30"(24시 — 화면엔 오전/오후로만). */
export type MeetPinItem = { kind: "meet"; id: string; lat: number; lng: number; time: string; weekday: string; month: number; day: number; diff: number; label: string };
export type CountPinItem = { kind: "count"; id: string; lat: number; lng: number; name: string; count: number | null };
export type MeetMapItem = MeetPinItem | CountPinItem;
export type MapBounds = Bounds & { zoom: number };

/** 알약(63-1 가): 높이 32 · 고른 알약 40 · 꼬리 6. 묶음 동그라미 44(흰 테 3). 손님 개수 동그라미 76. */
const PILL_H = 32;
const PILL_ON_H = 40;
const TAIL = 6;
const GROUP_D = 50;
const COUNT_D = 82;
/** 핀 자리(꼬리 끝)가 들어갈 수 있는 칸: 알약은 좌우로 밀어서라도 지도 안에 다 보이게 한다. */
export const EDGE = { x: GROUP_D / 2 + 5, top: PILL_ON_H + TAIL + 4, bottom: GROUP_D / 2 + 4 };
/** 오른쪽 단추 줄(＋ − · 아래 ◎ — 너비 44 + 여백): 핀 · 글자가 단추 밑에 깔리지 않게 이 줄에는 그리지 않는다. */
export const CONTROL_STRIP = 60;
/** 이 배율보다 멀면 묶음을 누를 때 그 자리로 확대(가까우면 아래 시트에 그 정모들). */
export const CLUSTER_ZOOM_TO = 15;
/** 같은 자리 = 30m 안(알약 끝 "+2"). */
const SAME_SPOT_M = 30;

/** 핀 한 개 · 묶음 하나의 그림(네이버 마커 HTML 과 그린 지도가 같은 class). dx = 알약을 지도 안으로 민 만큼(꼬리는 제자리). */
export type PinView = {
  key: string; x: number; y: number; dx: number; ids: string[]; selected: boolean;
  content: { kind: "meet"; item: MeetPinItem; more: number } | { kind: "group"; count: number } | { kind: "count"; item: CountPinItem };
};

/** 알약 글: 요일 동그라미(오늘이면 "오늘") · 고르면 날짜 · 오전/오후 · 시각 · 같은 자리 +N. */
export function pinParts(item: MeetPinItem, on: boolean) {
  const { word, clock } = clockParts(item.time);
  const today = item.diff === 0;
  return { day: today ? "오늘" : item.weekday, date: on && !today ? `${item.month}/${item.day} ·` : null, word, clock, today, weekend: isWeekend(item.weekday) };
}

/** 글자 너비 어림(px · 넉넉히). 한글 = 글자 크기, 숫자 ≈ 0.62em, 쌍점 · 빗금 · 가운뎃점 ≈ 0.4em. */
function textW(text: string, size: number) {
  let w = 0;
  for (const ch of text) w += /[0-9+]/.test(ch) ? size * 0.62 : /[:/· ]/.test(ch) ? size * 0.4 : size;
  return w;
}
/** 알약 너비 어림(CSS .mm-pin--meet 와 같은 칸 · 여유 12%). */
export function pillWidth(item: MeetPinItem, on: boolean, more: number) {
  const p = pinParts(item, on);
  const gap = on ? 5 : 4;
  const day = p.today ? textW("오늘", on ? 14 : 13) + 12 : on ? 28 : 24;
  let w = (on ? 6 + 13 : 4 + 9) + day + gap + textW(p.word, on ? 14 : 13) + gap + textW(p.clock, on ? 20 : 17);
  if (p.date) w += gap + textW(p.date, 15);
  if (more > 0) w += gap + 2 + 10 + textW(`+${more}`, 13);
  return Math.ceil(w * 1.12 + 4);
}

/** 지도 상자에서 핀 자리(꼬리 끝)가 들 수 있는 칸 — 이 칸이 "지도 안"(목록 · 개수 · 다시 찾기가 같은 칸을 씀). */
export function pinArea(view: View) {
  return { left: EDGE.x, right: view.width - CONTROL_STRIP - EDGE.x, top: EDGE.top, bottom: view.height - EDGE.bottom };
}
/** pinArea 를 위도 · 경도 범위로(이 기기 안 계산에만). */
export function areaBounds(view: View): Bounds {
  const a = pinArea(view);
  const nw = fromScreen(a.left, a.top, view);
  const se = fromScreen(a.right, a.bottom, view);
  return { north: nw.lat, west: nw.lng, south: se.lat, east: se.lng };
}

type Meet = MeetPinItem;
/** 같은 자리(30m 안)에 다 모였나. */
const sameSpot = (items: readonly Meet[]) => items.every((item) => metersBetween(item, items[0]) <= SAME_SPOT_M);

/**
 * 지도 상자 안 핀 자리(63-1 가). 순서 = 고른 핀 > 오늘 > 빠른 날 · 시각. 겹치면 합침(겹친 알약 0):
 *  고른 핀이 든 자리 · 같은 자리 정모들 = 알약 하나 + "+N" · 그 밖 = 숫자 묶음. 자리마다 든 정모 수의 합 = 칸 안 정모 수.
 */
export function layoutPins(items: readonly MeetMapItem[], view: View, selectedId: string | null): PinView[] {
  const area = pinArea(view);
  const inside = (p: { x: number; y: number }) => p.x >= area.left && p.x <= area.right && p.y >= area.top && p.y <= area.bottom;
  const meets = items.filter((item): item is Meet => item.kind === "meet")
    .sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId) || a.diff - b.diff || a.time.localeCompare(b.time) || a.id.localeCompare(b.id))
    .map((item) => ({ ...toScreen(item, view), item }))
    .filter(inside);
  const shape = (node: PinNode<Meet>) => {
    const head = node.items[0];
    const on = head.id === selectedId;
    if (node.items.length === 1 || on || sameSpot(node.items)) return { pill: true, on, more: node.items.length - 1 };
    return { pill: false, on: false, more: 0 };
  };
  const right = view.width - CONTROL_STRIP;
  const shiftOf = (x: number, w: number) => (x - w / 2 < 4 ? 4 + w / 2 - x : x + w / 2 > right ? right - w / 2 - x : 0);
  const boxOf = (node: PinNode<Meet>): Box => {
    const s = shape(node);
    if (!s.pill) return { x: node.x, y: node.y, w: GROUP_D, h: GROUP_D };
    const w = pillWidth(node.items[0], s.on, s.more);
    const h = s.on ? PILL_ON_H : PILL_H;
    return { x: node.x + shiftOf(node.x, w), y: node.y - (h + TAIL) / 2, w, h: h + TAIL };
  };
  const out: PinView[] = [];
  for (const node of placePins(meets, boxOf)) {
    const s = shape(node);
    const ids = node.items.map((item) => item.id);
    const selected = selectedId !== null && ids.includes(selectedId);
    if (s.pill) {
      const w = pillWidth(node.items[0], s.on, s.more);
      out.push({ key: ids.join("+"), x: node.x, y: node.y, dx: shiftOf(node.x, w), ids, selected: s.on, content: { kind: "meet", item: node.items[0], more: s.more } });
    } else out.push({ key: ids.join("+"), x: node.x, y: node.y, dx: 0, ids, selected, content: { kind: "group", count: node.items.length } });
  }
  // 손님 개수 동그라미(시·군·구마다 하나 · 0개 동네는 부른 쪽이 뺌): 겹치면 뒤의 것을 빼서 글자 겹침 0.
  const counts = items.filter((item): item is CountPinItem => item.kind === "count").map((item) => ({ ...toScreen(item, view), item }))
    .filter((p) => p.x >= COUNT_D / 2 && p.x <= view.width - CONTROL_STRIP - COUNT_D / 2 && p.y >= COUNT_D / 2 && p.y <= view.height - COUNT_D / 2);
  const kept: { x: number; y: number; item: CountPinItem }[] = [];
  for (const p of counts) if (!kept.some((other) => boxesOverlapPx(other, p, COUNT_D))) kept.push(p);
  for (const p of kept) out.push({ key: `c-${p.item.id}`, x: p.x, y: p.y, dx: 0, ids: [p.item.id], selected: false, content: { kind: "count", item: p.item } });
  return out;
}
const boxesOverlapPx = (a: { x: number; y: number }, b: { x: number; y: number }, d: number) => Math.abs(a.x - b.x) < d + 4 && Math.abs(a.y - b.y) < d + 4;

