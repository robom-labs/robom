// 발 확대 그림(㉑ 64-6 가) — 발 아치 세우기 · 발가락 따로 들기처럼 온몸 그림으로는 안 보이는 작은 움직임.
// 오른발을 안쪽(엄지 쪽)에서 본 맨발 + 정강이 아래. 엄지는 앞, 둘째~새끼발가락은 엄지 뒤에 겹쳐 있다가 들면 위로 보인다.
// 단위 mm(바닥 0 · 뒤꿈치 뒤 0 · 발끝 쪽 +x). 색은 draw.ts PAINT(토큰)만.
import type { Drawn, FigureSpec, Frame, Mark, Shape } from "./draw";
import { arrowShapes, f1, hull, smooth, type P2 } from "./shape";

/** 발 한 컷: arch = 안쪽 아치 밑의 높이(mm) · draw = 앞발을 뒤꿈치 쪽으로 당긴 거리(mm) · big = 엄지 든 각도 · rest = 나머지 발가락 든 각도(도). */
export type FootPose = { arch: number; draw: number; big: number; rest: number };

const TOP = 270;
const FOOT_FLOOR = 186;
/** 정강이 위 끝이 틀 위에 닿게(잘린 그림), 발끝까지 칸의 약 78%. */
const SCALE = (FOOT_FLOOR - 0.6) / TOP;
const X0 = 2, X1 = 274;

export function footFrame(size: number): Frame {
  return { size, scale: SCALE, floorY: FOOT_FLOOR, ox: size / 2 - ((X0 + X1) / 2) * SCALE };
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** 컷 사이(t = 0 ~ 컷 수) 발 자세. */
export function footAt(spec: FigureSpec, t: number): FootPose {
  const list = spec.foot ?? [];
  const n = list.length;
  const i = ((Math.floor(t) % n) + n) % n;
  const e = ease(t - Math.floor(t));
  const a = list[i], b = list[(i + 1) % n];
  const m = (x: number, y: number) => x + (y - x) * e;
  return { arch: m(a.arch, b.arch), draw: m(a.draw, b.draw), big: m(a.big, b.big), rest: m(a.rest, b.rest) };
}

type Toe = { mtp: P2; len: number; r0: number; r1: number; base: number };
/** 엄지 · 둘째 ~ 새끼(먼 쪽일수록 조금 위 · 뒤 · 짧게). base = 바닥에 끝이 닿는 각도. */
function toes(draw: number): Toe[] {
  const mk = (back: number, up: number, len: number, r0: number, r1: number): Toe => {
    const mtp: P2 = [204 - draw - back, 16 + up];
    return { mtp, len, r0, r1, base: (Math.asin((r1 - mtp[1]) / len) * 180) / Math.PI };
  };
  return [mk(0, 0, 60, 12, 9.5), mk(5, 3.5, 54, 9, 7.6), mk(13, 6, 47, 8.4, 7), mk(22, 8, 41, 7.8, 6.4), mk(32, 10, 34, 7.2, 5.8)];
}

/** 발 몸통 바깥선(오목한 아치 포함). */
function footOutline(p: FootPose): P2[] {
  const h = p.arch, d = p.draw;
  // 앞발(x 140 넘는 곳)만 뒤로 당기고, 아치가 높아지면 발등도 조금 솟는다.
  const fwd = (x: number) => (x <= 140 ? 0 : Math.min(1, (x - 140) / 40));
  const dome = (x: number) => (x < 100 || x > 190 ? 0 : Math.sin(((x - 100) / 90) * Math.PI));
  const lift = Math.max(0, h - 10) * 0.45;
  const top = (x: number, y: number): P2 => [x - d * fwd(x), y + lift * dome(x)];
  const low = (x: number, y: number): P2 => [x - d * fwd(x), y];
  return [
    [4, TOP], [8, 215], [19, 160], [25, 120], [22, 84], [15, 54], [7, 36], [2, 19], [5, 7], [14, 1.2], [28, 0], [50, 0], [64, 1.2],
    low(78, h * 0.42), low(96, h * 0.86), low(114, h), low(132, h * 0.9), low(150, h * 0.5), low(164, 2), low(176, 0), low(194, 0), low(206, 3),
    top(212, 14), top(206, 32), top(182, 43), top(152, 55), top(124, 69), top(106, 84), [97, 102], [98, 135], [100, 185], [100, 232], [98, TOP],
  ];
}

const capsule = (a: P2, b: P2, r0: number, r1: number): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6, c: P2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], r = r0 + (r1 - r0) * t;
    for (let k = 0; k < 14; k++) pts.push([c[0] + Math.cos((k / 14) * Math.PI * 2) * r, c[1] + Math.sin((k / 14) * Math.PI * 2) * r]);
  }
  return hull(pts);
};

/** 발 한 컷 그리기(틀은 footFrame). glow = 힘 들어가는 근육 키(foot · shin) · marks = 작은 화살표(mm). */
export function drawFoot(p: FootPose, frame: Frame, opts: { glow?: readonly string[]; marks?: readonly Mark[] } = {}): Drawn {
  const k = frame.scale, fy = frame.floorY;
  const px = (v: P2): P2 => [frame.ox + v[0] * k, fy - v[1] * k];
  const shapes: Shape[] = [];
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const grow = (poly: P2[]) => { for (const [x, y] of poly) { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); } };
  const add = (mm: P2[], paint: Shape["paint"], part: string, extra: Partial<Shape> = {}, raw = false) => {
    const poly = mm.map(px);
    grow(poly);
    shapes.push({ d: raw ? smooth(poly) : smooth(hull(poly)), paint, part, ...extra });
  };
  const lit = (opts.glow ?? []).some((g) => g === "foot" || g === "shin");
  const tl = toes(p.draw);
  const tip = (t: Toe, lift: number): P2 => {
    const a = ((t.base + lift) * Math.PI) / 180;
    return [t.mtp[0] + Math.cos(a) * t.len, t.mtp[1] + Math.sin(a) * t.len];
  };
  const nail = (t: Toe, lift: number, paint: Shape["paint"]) => {
    const a = ((t.base + lift) * Math.PI) / 180, u: P2 = [Math.cos(a), Math.sin(a)], n: P2 = [-u[1], u[0]];
    const c: P2 = [t.mtp[0] + u[0] * (t.len - t.r1 * 0.9) + n[0] * t.r1 * 0.62, t.mtp[1] + u[1] * (t.len - t.r1 * 0.9) + n[1] * t.r1 * 0.62];
    const pts: P2[] = [];
    for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; pts.push([c[0] + u[0] * Math.cos(q) * t.r1 * 0.75 + n[0] * Math.sin(q) * t.r1 * 0.32, c[1] + u[1] * Math.cos(q) * t.r1 * 0.75 + n[1] * Math.sin(q) * t.r1 * 0.32]); }
    add(pts, paint, "nail", { opacity: 0.55 });
  };

  // 바닥 그림자
  const s0 = px([X0, 0]), s1 = px([X1 - 6, 0]);
  shapes.push({ d: `M${f1(s0[0])} ${f1(fy)}a${f1((s1[0] - s0[0]) / 2)} 2.6 0 1 0 ${f1(s1[0] - s0[0])} 0a${f1((s1[0] - s0[0]) / 2)} 2.6 0 1 0 ${f1(s0[0] - s1[0])} 0`, paint: "shadow", opacity: 0.08 });

  // 먼 발가락(새끼 → 둘째): 엄지 뒤에 겹침
  for (let i = tl.length - 1; i >= 1; i--) {
    const t = tl[i];
    add(capsule(t.mtp, tip(t, p.rest), t.r0, t.r1), "skinFar", "toe" + (i + 1), { edge: true });
    if (p.rest > 8) nail(t, p.rest, "light");
  }
  // 발 몸통 · 복사뼈
  const outline = footOutline(p);
  add(outline, "skin", "footR", { edge: true }, true);
  // 힘 들어가는 곳(발바닥 안쪽 아치): 그 자리만 코랄 쪽으로 물들이고 흐린 빛
  if (lit) {
    const arch: P2[] = [];
    for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2; arch.push([116 - p.draw * 0.4 + Math.cos(q) * 46, p.arch + 13 + Math.sin(q) * 11]); }
    add(arch, "glow", "footR", { glow: true, opacity: 0.55 });
    add(arch, "skinLit", "footR", { opacity: 0.85 });
  }
  const ank: P2[] = [];
  for (let i = 0; i < 14; i++) { const q = (i / 14) * Math.PI * 2; ank.push([60 + Math.cos(q) * 10, 78 + Math.sin(q) * 8]); }
  add(ank, "skinFar", "ankle", { opacity: 0.7 });
  // 빛 띠(정강이 앞 · 발등)
  add([[70, 250], [84, 250], [86, 130], [74, 112], [66, 130]], "light", "shine", { opacity: 0.2 });
  add([[112, 74], [150, 58], [178, 47], [176, 41], [146, 51], [108, 68]].map(([x, y]) => [x - p.draw * (x > 140 ? Math.min(1, (x - 140) / 40) : 0), y] as P2), "light", "shine", { opacity: 0.16 });
  // 엄지(가장 앞)
  const big = tl[0];
  add(capsule(big.mtp, tip(big, p.big), big.r0, big.r1), "skin", "toe1", { edge: true });
  nail(big, p.big, "light");

  const points: Record<string, P2> = {
    heel: px([14, 0]), ankle: px([60, 78]), arch: px([114, p.arch]), ball: px([186 - p.draw, 0]), shin: px([50, TOP]),
  };
  tl.forEach((t, i) => { points[i === 0 ? "big" : "toe" + (i + 1)] = px(tip(t, i === 0 ? p.big : p.rest)); });

  let marks: Drawn["marks"];
  for (const m of opts.marks ?? []) {
    const base = points[m.at];
    if (!base) continue;
    const at: P2 = [base[0] + (m.dx ?? 0) * k, base[1] - (m.dy ?? 0) * k];
    const len = (m.len ?? 30) * k;
    shapes.push(...arrowShapes(at, m.kind, len));
    const L = len / 2 + 5;
    marks = marks ?? { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    marks.x0 = Math.min(marks.x0, at[0] - L); marks.x1 = Math.max(marks.x1, at[0] + L); marks.y0 = Math.min(marks.y0, at[1] - L); marks.y1 = Math.max(marks.y1, at[1] + L);
  }
  return { shapes: shapes.filter((s) => s.d), box, marks, points, floorY: fy };
}
