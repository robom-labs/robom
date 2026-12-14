// 동작 그림 모양 도구(draw.ts · foot.ts 가 같이 씀): 볼록 껍질 · 매끈한 닫힌 선 · 화살표 · 원.
import type { Mark, Shape } from "./draw";

export type P2 = [number, number];

// ── 모양 도구 ──
export function hull(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up: P2[] = [];
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/** 닫힌 매끈한 선(꼭짓점 사이 가운데를 지나는 2차 곡선). 너무 가까운 점은 뺀다. */
export function smooth(poly: P2[]): string {
  let pts: P2[] = [];
  for (const q of poly) { const last = pts[pts.length - 1]; if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 1.4) pts.push(q); }
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1.4) pts.pop();
  // 거의 곧은 곳의 점은 뺀다(세 점이 만드는 삼각형이 아주 작으면) — 글 크기를 줄이고 모양은 그대로.
  for (let pass = 0; pass < 2 && pts.length > 6; pass++) {
    const keep: P2[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = keep.length ? keep[keep.length - 1] : pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      if (area > 0.35 || pts.length - (i - keep.length) <= 6) keep.push(b);
    }
    pts = keep;
  }
  if (pts.length < 3) return "";
  const f = (n: number) => (Math.round(n * 10) / 10).toString();
  const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = pts.length;
  let d = "";
  const m0 = mid(pts[n - 1], pts[0]);
  d += `M${f(m0[0])} ${f(m0[1])}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + "Z";
}

export const f1 = (n: number) => n.toFixed(1);
/** 화살표(코랄 선 + 끝 삼각형). spin = 3/4 바퀴 돌아가는 화살표. */
export function arrowShapes(p: P2, kind: Mark["kind"], len: number): Shape[] {
  const W = 2.8, H = 5.2;
  const head = (tip: P2, dir: P2): Shape => {
    const n: P2 = [-dir[1], dir[0]];
    const b: P2 = [tip[0] - dir[0] * H * 1.3, tip[1] - dir[1] * H * 1.3];
    return { d: `M${f1(tip[0])} ${f1(tip[1])}L${f1(b[0] + n[0] * H)} ${f1(b[1] + n[1] * H)}L${f1(b[0] - n[0] * H)} ${f1(b[1] - n[1] * H)}Z`, paint: "arrow" };
  };
  if (kind === "spin") {
    const r = len / 2, a0 = (200 * Math.PI) / 180, a1 = (-70 * Math.PI) / 180;
    const s0: P2 = [p[0] + Math.cos(a0) * r, p[1] + Math.sin(a0) * r], s1: P2 = [p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r];
    const dir: P2 = [-Math.sin(a1), Math.cos(a1)];
    const tip: P2 = [s1[0] + dir[0] * 2, s1[1] + dir[1] * 2];
    return [{ d: `M${f1(s0[0])} ${f1(s0[1])}A${f1(r)} ${f1(r)} 0 1 1 ${f1(s1[0])} ${f1(s1[1])}`, paint: "arrow", line: true, width: W }, head(tip, dir)];
  }
  const dir: P2 = kind === "up" || kind === "ud" ? [0, -1] : kind === "down" ? [0, 1] : kind === "left" ? [-1, 0] : [1, 0];
  const a: P2 = [p[0] - (dir[0] * len) / 2, p[1] - (dir[1] * len) / 2], b: P2 = [p[0] + (dir[0] * len) / 2, p[1] + (dir[1] * len) / 2];
  const both = kind === "lr" || kind === "ud";
  const a2: P2 = both ? [a[0] + dir[0] * H, a[1] + dir[1] * H] : a, b2: P2 = [b[0] - dir[0] * H, b[1] - dir[1] * H];
  const out: Shape[] = [{ d: `M${f1(a2[0])} ${f1(a2[1])}L${f1(b2[0])} ${f1(b2[1])}`, paint: "arrow", line: true, width: W }, head(b, dir)];
  if (both) out.push(head(a, [-dir[0], -dir[1]]));
  return out;
}

export function circlePath(p: P2, r: number) {
  return `M${(p[0] - r).toFixed(1)} ${p[1].toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
}
