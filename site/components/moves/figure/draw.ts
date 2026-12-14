// 동작 그림 — 뼈대(body.ts)를 화면 모양(SVG path)으로. React 없이 계산만(시험 · 확인 그림에서 같이 씀).
// 색은 로봄 토큰(CSS 변수)만. 선 없는 납작한 면 + 같은 색 계열의 옅은 테두리 · 먼 쪽 팔다리는 조금 어둡게.
import { FOOT, HEAD, SEG, add, apply, at, fillPose, mixPose, pose3d, type FullPose, type PoseSpec, type Rig, type V3 } from "./body";

export type Prop =
  | { kind: "roller"; under: string; t?: number }
  | { kind: "box"; under: "R" | "L"; h: number; w?: number }
  | { kind: "bench"; under: string; h: number; w?: number }
  | { kind: "wall" }
  /** 문틀 기둥: 그 관절(팔뚝) 바로 뒤에 세로 기둥. */
  | { kind: "post"; at: string }
  | { kind: "dumbbell" }
  | { kind: "band"; at: "knee" | "ankle" | "thigh" };

export type FigureSpec = {
  /** 핵심 자세 2~3컷(시작 · 중간 · 끝). */
  cuts: readonly PoseSpec[];
  /** 컷끼리 x 를 맞추는 관절(이동하는 동작은 pelvis). 기본 ankleR. */
  anchor?: string;
  props?: readonly Prop[];
  /** 매트를 깔지(빈 칸 = 발 말고 다른 곳이 바닥에 닿는 컷이 있으면 깖). */
  mat?: boolean;
  /** 컷마다 폼롤러가 닿는 자리(0 = 마디 시작 ~ 1 = 끝). 굴리는 동작에서 몸이 롤러 위를 오가는 것. */
  rollT?: readonly number[];
  /** 움직임이 작은 동작: 바뀌는 곳에 작은 화살표(글 없음). */
  marks?: readonly Mark[];
};

/** 화살표: at = 관절 이름 또는 "roller". dx · dy = 그 자리에서 비킨 거리(cm, 위 +). cuts = 그릴 컷(빈 칸 = 첫 컷). */
export type Mark = {
  at: string;
  kind: "up" | "down" | "left" | "right" | "lr" | "ud" | "spin";
  cuts?: readonly number[];
  dx?: number;
  dy?: number;
  len?: number;
};

/** 힘 들어가는 곳 — 근육 키(data/train-gym Muscle) → 빛낼 부위. */
export const GLOW_PARTS: Record<string, readonly string[]> = {
  quads: ["thighR", "thighL"], hams: ["thighR", "thighL"], add: ["thighR", "thighL"],
  gmax: ["shorts"], gmed: ["shorts"], hipf: ["shorts", "thighR", "thighL"],
  calf: ["shinR", "shinL"], shin: ["shinR", "shinL"], foot: ["footR", "footL"],
  core: ["shirtLow"], lowb: ["shirtLow"], lats: ["shirtUp"], sho: ["shirtUp", "armR", "armL"],
};

export type Paint = "skin" | "skinFar" | "skinLit" | "shirt" | "shirtFar" | "shirtLit" | "shorts" | "shortsFar" | "shortsLit" | "hair" | "shoe" | "shoeFar" | "sole" | "floor" | "mat" | "shadow" | "prop" | "propDark" | "propLight" | "band" | "glow" | "light" | "bg" | "arrow" | "wall";

/** 칠하는 색 = 토큰만. 테두리는 면 색을 먹색 쪽으로 조금 섞은 것. */
/** 색 = 토큰만. 사람 색(--mf-*)은 move-figure.css 의 .mf 가 정한다 — 라이트 · 다크에서 사람이 같은 사람으로 보이게(바탕 · 바닥 · 소품만 테마를 따름). */
export const PAINT: Record<Paint, string> = {
  bg: "var(--mf-bg)",
  skin: "var(--mf-skin)",
  skinFar: "color-mix(in srgb, var(--mf-skin) 84%, var(--mf-line))",
  skinLit: "color-mix(in srgb, var(--mf-skin) 52%, var(--coral))",
  shirt: "var(--coral)",
  shirtLit: "var(--coral-strong)",
  shirtFar: "color-mix(in srgb, var(--coral) 80%, var(--mf-line))",
  shorts: "var(--mf-ink)",
  shortsFar: "var(--mf-ink-far)",
  shortsLit: "color-mix(in srgb, var(--mf-ink) 58%, var(--coral))",
  hair: "var(--mf-hair)",
  shoe: "var(--mf-shoe)",
  shoeFar: "color-mix(in srgb, var(--mf-shoe) 86%, var(--mf-line))",
  sole: "color-mix(in srgb, var(--line) 55%, var(--faint))",
  wall: "var(--mf-wall)",
  floor: "var(--c-line)",
  mat: "color-mix(in srgb, var(--c-line) 70%, var(--c-surface))",
  shadow: "var(--mf-line)",
  prop: "var(--mf-prop)",
  propDark: "var(--mf-hair)",
  propLight: "var(--mf-shoe)",
  band: "var(--mf-band)",
  arrow: "var(--coral-strong)",
  glow: "var(--coral)",
  light: "var(--mf-shoe)",
};

/** line = 선만 · edge = 옅은 테두리(팔다리 · 머리 · 신발) · glow = 흐린 빛. */
/** 힘 들어가는 곳은 같은 조각을 코랄 쪽으로 물들이고 밑에 흐린 빛을 깐다. */
const GLOW_PAINT: Partial<Record<Paint, Paint>> = { skin: "skinLit", skinFar: "skinLit", shorts: "shorts", shirt: "shirt" };

export type Shape = { d: string; paint: Paint; part?: string; line?: boolean; edge?: boolean; opacity?: number; glow?: boolean; width?: number };
/** box = 몸 + 소품(칸 채움을 재는 곳) · marks = 화살표가 차지하는 곳(없으면 빈 칸). */
export type Drawn = { shapes: Shape[]; box: Box; marks?: Box; points: Record<string, [number, number]>; floorY: number };
export type Box = { x0: number; x1: number; y0: number; y1: number };
/** 그림 틀: 크기(viewBox) · 배율 · 바닥 높이 · 가로 자리 · 매트 범위(누운 동작). */
export type Frame = { size: number; scale: number; floorY: number; ox: number; mat?: [number, number] };

export const VIEW = 240;
const FLOOR_Y = 216;
/** 칸 채움(몸 + 소품이 차지하는 긴 쪽 / 칸). */
export const FILL = 0.76;
const MARGIN = 12;

type P2 = [number, number];

// ── 모양 도구 ──
function hull(pts: P2[]): P2[] {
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
function smooth(poly: P2[]): string {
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

const lerpProfile = (prof: readonly (readonly [number, number])[], t: number) => {
  for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const [t0, r0] = prof[i - 1]; const [t1, r1] = prof[i]; return r0 + ((r1 - r0) * (t - t0)) / (t1 - t0 || 1); }
  return prof[prof.length - 1][1];
};

const PROFILE = {
  thigh: [[0, 7.9], [0.35, 7.2], [0.8, 5.5], [1, 5.0]],
  shin: [[0, 4.9], [0.22, 5.4], [0.6, 4.1], [1, 3.0]],
  upperArm: [[0, 4.7], [0.3, 4.3], [1, 3.2]],
  forearm: [[0, 3.3], [0.3, 3.4], [1, 2.4]],
  hand: [[0, 2.6], [0.55, 3.3], [1, 2.5]],
  neck: [[0, 5.2], [1, 4.4]],
} as const;

export type Camera = { yaw: number; k: number; ox: number; floorY: number; lift: number };

function cam(c: Camera) {
  const co = Math.cos((c.yaw * Math.PI) / 180), si = Math.sin((c.yaw * Math.PI) / 180);
  return {
    p: (v: V3): P2 => [(v[0] * co - v[2] * si) * c.k + c.ox, c.floorY - (v[1] - c.lift) * c.k],
    depth: (v: V3) => v[0] * si + v[2] * co,
  };
}

// ── 3D 점 묶음(몸 겉) ──
const ring = (m: number[], o: V3, y: number, front: number, back: number, half: number, n = 14): V3[] => {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const pw = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.8);
    out.push(at(m, o, [pw(c) * (c > 0 ? front : back), y, pw(s) * half]));
  }
  return out;
};

function torsoRings(rig: Rig) {
  const { P, L, C } = rig.frames;
  const { pelvis, waist } = rig.joints;
  return {
    crotch: ring(P, pelvis, -10.5, 6, 7.5, 12.5),
    hipLow: ring(P, pelvis, -7.5, 8.4, 11, 15.4),
    hipTop: ring(P, pelvis, 5, 9, 9.6, 14.8),
    hem: ring(L, pelvis, 6.5, 9.6, 10, 15.3),
    waist: ring(L, pelvis, 16, 9.2, 9.2, 13.8),
    chest: ring(C, waist, 13, 11.6, 10.2, 15),
    shoulder: ring(C, waist, 23.5, 9, 9.6, 15.2),
    collar: ring(C, waist, 28, 5, 4.6, 7),
  };
}

function ellipsoid(m: number[], o: V3, r: V3, keep: (x: number, y: number, z: number) => boolean, nLat = 9, nLon = 14): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= nLat; i++) {
    const th = (i / nLat) * Math.PI;
    for (let j = 0; j < nLon; j++) {
      const ph = (j / nLon) * Math.PI * 2;
      const x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      if (keep(x, y, z)) out.push(at(m, o, [x * r[0], y * r[1], z * r[2]]));
    }
  }
  return out;
}

// 신발(발 틀 안 좌표): 뒤꿈치 컵 · 발목 깃 · 발등 · 둥근 앞코 · 두꺼운 밑창.
const SHOE: V3[] = (() => {
  const pts: V3[] = [];
  for (const z of [-4.4, 4.4]) {
    pts.push([FOOT.heel - 1.2, FOOT.sole - 0.6, z * 0.9], [FOOT.heel - 1.8, FOOT.sole + 3, z * 0.9], [FOOT.heel - 1.2, 2.2, z * 0.85], [-2, 4.2, z * 0.85], [2.5, 3.6, z * 0.85],
      [8, 1.4, z * 0.95], [13, -1.6, z], [17.5, -3.4, z * 0.8], [FOOT.toe + 0.6, -5.2, z * 0.6], [FOOT.toe + 0.9, FOOT.sole + 0.8, z * 0.55], [FOOT.ball + 2, FOOT.sole - 0.6, z], [0, FOOT.sole - 0.6, z]);
  }
  return pts;
})();
const SOLE: V3[] = (() => {
  const pts: V3[] = [];
  for (const z of [-4.4, 4.4]) pts.push([FOOT.heel - 1.2, FOOT.sole - 0.6, z], [FOOT.heel - 1.8, FOOT.sole + 1.8, z], [FOOT.toe + 0.9, FOOT.sole + 1.6, z * 0.55], [FOOT.ball + 2, FOOT.sole - 0.6, z]);
  return pts;
})();

type Circles = { centers: V3[]; radii: number[] };
type Piece = { pts3?: V3[]; circles?: Circles; paint: Paint; part: string };
type Group = { depth: number; pieces: Piece[]; order: number };

function limbPts(a: V3, b: V3, prof: readonly (readonly [number, number])[], t0 = 0, t1 = 1, grow = 0): Circles {
  const centers: V3[] = [], radii: number[] = [];
  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    centers.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    radii.push(lerpProfile(prof, t) + grow);
  }
  return { centers, radii };
}

/** 한 자세 → 겉 조각들(아직 화면 좌표 아님). 팔 · 다리는 사슬 하나씩(먼 마디 → 가까운 마디 순서로 위에). */
function bodyGroups(rig: Rig, depthOf: (v: V3) => number): { groups: Group[]; lows: V3[]; limbs: Record<string, Circles> } {
  const j = rig.joints, f = rig.frames;
  const rings = torsoRings(rig);
  const limbs: Record<string, Circles> = {};
  const groups: Group[] = [];
  const coreDepth = (depthOf(j.pelvis) + depthOf(j.neck)) / 2;
  const sideDepth = (s: "R" | "L") => (depthOf(j["hip" + s]) + depthOf(j["shoulder" + s])) / 2;
  const far = (s: "R" | "L") => sideDepth(s) < coreDepth - 2;
  const mean = (...vs: V3[]) => vs.reduce((acc, v) => acc + depthOf(v), 0) / vs.length;
  let order = 0;
  for (const s of ["R", "L"] as const) {
    const isFar = far(s);
    const skin: Paint = isFar ? "skinFar" : "skin";
    const thigh = limbPts(j["hip" + s], j["knee" + s], PROFILE.thigh);
    const shin = limbPts(j["knee" + s], j["ankle" + s], PROFILE.shin);
    const ua = limbPts(j["shoulder" + s], j["elbow" + s], PROFILE.upperArm);
    const fa = limbPts(j["elbow" + s], j["wrist" + s], PROFILE.forearm);
    const hand = limbPts(j["wrist" + s], j["hand" + s], PROFILE.hand);
    Object.assign(limbs, { ["thigh" + s]: thigh, ["shin" + s]: shin, ["arm" + s]: ua, ["forearm" + s]: fa, ["hand" + s]: hand });
    const shorts = limbPts(j["hip" + s], j["knee" + s], PROFILE.thigh, 0, 0.32, 0.35);
    const sleeve = limbPts(j["shoulder" + s], j["elbow" + s], PROFILE.upperArm, 0, 0.28, 0.3);
    const F = f["F" + s];
    groups.push({ depth: mean(j["hip" + s], j["knee" + s], j["ankle" + s]), order: order++, pieces: [
      { paint: skin, part: "thigh" + s, circles: thigh },
      { paint: isFar ? "shortsFar" : "shorts", part: "cuff" + s, circles: shorts },
      { paint: skin, part: "shin" + s, circles: shin },
      { pts3: SHOE.map((v) => at(F, j["ankle" + s], v)), paint: isFar ? "shoeFar" : "shoe", part: "foot" + s },
      { pts3: SOLE.map((v) => at(F, j["ankle" + s], v)), paint: "sole", part: "sole" + s },
    ] });
    groups.push({ depth: mean(j["shoulder" + s], j["elbow" + s], j["wrist" + s]), order: order++, pieces: [
      { paint: skin, part: "arm" + s, circles: ua },
      { paint: isFar ? "shirtFar" : "shirt", part: "sleeve" + s, circles: sleeve },
      { paint: skin, part: "forearm" + s, circles: fa },
      { paint: skin, part: "hand" + s, circles: hand },
    ] });
  }
  // 몸통 · 목 · 머리 = 한 덩어리
  const N = f.N;
  const headC = j.head;
  const neck = limbPts(j.neck, add(j.neck, apply(N, [0, SEG.neck + 3, 0])), PROFILE.neck);
  // 머리 = 뒤통수(큰 타원) + 얼굴 · 턱(작은 타원) + 코. 머리카락은 뒤통수 위 · 뒤만.
  const skull = at(N, headC, [-1.2, 1.4, 0]);
  const jaw = at(N, headC, [3.2, -4.6, 0]);
  const skullR: V3 = [HEAD.rx, HEAD.ry - 1.2, HEAD.rz];
  const jawR: V3 = [6.8, 6.8, 6.6];
  const headPts = [...ellipsoid(N, skull, skullR, () => true), ...ellipsoid(N, jaw, jawR, () => true, 6, 10)];
  const viewDir = (v: V3) => depthOf(apply(N, v));
  const hairPts = ellipsoid(N, skull, [HEAD.rx + 0.9, HEAD.ry - 0.2, HEAD.rz + 0.9], (x, y, z) => y > 0.38 || (x < -0.15 && y > -0.35) || (x < -0.55 && y > -0.8) || (Math.abs(z) > 0.8 && x < 0.35 && y > -0.05));
  const facePts = [
    ...ellipsoid(N, skull, skullR, (x, y, z) => x > 0.05 && y < 0.36 && viewDir([x, y, z]) > -0.35, 12, 18),
    ...ellipsoid(N, jaw, jawR, (x, y, z) => viewDir([x, y, z]) > -0.35 || x > 0.2, 6, 10),
  ];
  const nose: V3[] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; nose.push(at(N, headC, [HEAD.rx - 0.2 + Math.cos(a) * 1.4, -2.4 + Math.sin(a) * 2.1, 0])); }
  const side = Math.abs(viewDir([0, 0, 1])) > 0.55;
  const facing = viewDir([1, 0, 0]);
  const earAt = (zs: number): V3[] => { const e = at(N, headC, [-1.6, -2.4, zs * (HEAD.rz - 0.5)]); const out: V3[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; out.push(at(N, e, [Math.cos(a) * 1.7, Math.sin(a) * 2.6, zs * 0.8])); } return out; };
  const ear: V3[] = side ? earAt(Math.sign(viewDir([0, 0, 1]))) : [];
  // 앞 · 3/4 모습: 양쪽 귀가 머리 옆으로 조금 보이고, 코 · 턱 밑에 옅은 그림자 하나씩(얼굴이 빈 달걀로 안 보이게)
  const ears: V3[][] = !side && facing > 0.3 ? [earAt(1), earAt(-1)] : [];
  const shade = (o: V3, rx: number, ry: number): V3[] => { const out: V3[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; out.push(at(N, headC, [o[0], o[1] + Math.sin(a) * ry, o[2] + Math.cos(a) * rx])); } return out; };
  const noseShade = facing > 0.45 ? shade([HEAD.rx - 0.5, -3.4, -0.6], 1.1, 0.9) : [];
  const chinShade = facing > 0.2 ? shade([3.2, -11.6, 0], 4.2, 1.2) : [];
  const shirtLow = [...rings.hem, ...rings.waist, ...rings.chest];
  const shirtUp = [...rings.waist, ...rings.chest, ...rings.shoulder, ...rings.collar];
  groups.push({ depth: coreDepth, order: order++, pieces: [
    { paint: "skin", part: "neck", circles: neck },
    ...(chinShade.length ? [{ pts3: chinShade, paint: "skinFar" as Paint, part: "chin" }] : []),
    { pts3: [...rings.crotch, ...rings.hipLow, ...rings.hipTop, ...rings.hem], paint: "shorts", part: "shorts" },
    { pts3: shirtLow, paint: "shirt", part: "shirtLow" },
    { pts3: shirtUp, paint: "shirt", part: "shirtUp" },
    ...ears.map((e) => ({ pts3: e, paint: "skinFar" as Paint, part: "ear" })),
    { pts3: [...headPts, ...(side ? nose : [])], paint: "skin", part: "head" },
    { pts3: hairPts, paint: "hair", part: "hair" },
    ...(facePts.length > 6 ? [{ pts3: [...facePts, ...(side ? nose : [])], paint: "skin" as Paint, part: "face" }] : []),
    ...(ear.length ? [{ pts3: ear, paint: "skinFar" as Paint, part: "ear" }] : []),
    ...(noseShade.length ? [{ pts3: noseShade, paint: "skinFar" as Paint, part: "nose" }] : []),
  ] });
  // 바닥에 닿는지 볼 낮은 점들
  const lows: V3[] = [...rings.crotch, ...rings.hipLow, ...rings.hipTop, ...rings.waist, ...rings.chest, ...rings.shoulder, ...headPts];
  for (const s of ["R", "L"] as const) for (const v of SOLE) lows.push(at(f["F" + s], j["ankle" + s], v));
  for (const l of Object.values(limbs)) l.centers.forEach((c, i) => lows.push([c[0], c[1] - l.radii[i], c[2]]));
  return { groups, lows, limbs };
}

export type Posed = { full: FullPose; rig: Rig; groups: Group[]; lows: V3[]; limbs: Record<string, { centers: V3[]; radii: number[] }>; lift: number; props: PropGeo[] };
type PropGeo = { kind: Prop["kind"]; center?: V3; r?: number; a?: V3; b?: V3; x0?: number; x1?: number; top?: number; z?: number };

/** 닿는 곳 이름 → 그 자리에서 가장 낮은 겉 점의 높이(바닥 0 기준). */
export function contactHeights(posed: Posed): Record<string, number> {
  const j = posed.rig.joints, f = posed.rig.frames;
  const lift = posed.lift;
  const out: Record<string, number> = {};
  for (const s of ["R", "L"] as const) {
    const F = f["F" + s];
    out["heel" + s] = at(F, j["ankle" + s], [FOOT.heel - 1, FOOT.sole - 0.6, 0])[1] - lift;
    out["toe" + s] = Math.min(at(F, j["ankle" + s], [FOOT.toe + 0.8, FOOT.sole + 1.2, 0])[1], at(F, j["ankle" + s], [FOOT.toe - 2, FOOT.sole - 0.3, 0])[1]) - lift;
    out["ball" + s] = at(F, j["ankle" + s], [FOOT.ball, FOOT.sole - 0.6, 0])[1] - lift;
    out["knee" + s] = j["knee" + s][1] - 5.0 - lift;
    out["hand" + s] = Math.min(...posed.limbs["hand" + s].centers.map((c, i) => c[1] - posed.limbs["hand" + s].radii[i])) - lift;
    out["elbow" + s] = j["elbow" + s][1] - 3.4 - lift;
    out["shin" + s] = Math.min(...posed.limbs["shin" + s].centers.map((c, i) => c[1] - posed.limbs["shin" + s].radii[i])) - lift;
  }
  const rings = torsoRings(posed.rig);
  const minY = (pts: V3[]) => Math.min(...pts.map((p) => p[1])) - lift;
  out.seat = minY([...rings.crotch, ...rings.hipLow]);
  out.back = minY([...rings.chest, ...rings.shoulder]);
  const capLow = (name: string, upto: number) => { const l = posed.limbs[name]; return Math.min(...l.centers.slice(0, upto).map((c, i) => c[1] - l.radii[i])) - lift; };
  out.side = Math.min(minY([...rings.hipLow, ...rings.chest]), capLow("thighR", 2), capLow("thighL", 2));
  for (const s of ["R", "L"] as const) out["shoulder" + s] = capLow("arm" + s, 2);
  out.front = minY([...rings.chest, ...rings.waist]);
  out.head = minY(ellipsoid(posed.rig.frames.N, posed.rig.joints.head, [HEAD.rx, HEAD.ry, HEAD.rz], () => true));
  return out;
}

const segPoint = (posed: Posed, under: string, t: number): { c: V3; r: number } => {
  if (under.startsWith("foot")) {
    const sd = under.slice(4) as "R" | "L";
    const F = posed.rig.frames["F" + sd], an = posed.rig.joints["ankle" + sd];
    return { c: at(F, an, [FOOT.heel + (FOOT.ball - FOOT.heel) * t, FOOT.sole - 0.6, 0]), r: 0 };
  }
  const l = posed.limbs[under];
  if (l) {
    const i = Math.round(t * (l.centers.length - 1));
    return { c: l.centers[i], r: l.radii[i] };
  }
  const rings = torsoRings(posed.rig);
  const pts = under === "back" ? [...rings.chest, ...rings.shoulder] : under === "seat" ? rings.hipLow : under === "side" ? rings.chest : rings.waist;
  const low = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  return { c: [low[0], low[1], low[2]], r: 0 };
};

/** 자세 하나를 세우기: 가장 낮은 곳(폼롤러 포함)이 바닥. */
export function place(spec: PoseSpec, props: readonly Prop[] = [], yaw?: number): Posed {
  const full = fillPose(spec);
  if (yaw !== undefined && spec.yaw === undefined) full.yaw = yaw;
  return placeFull(full, props);
}

/** 폼롤러 반지름(cm): 보통 · 가장 굵게. */
export const ROLLER = 8.5, ROLLER_MAX = 12;

export function placeFull(full: FullPose, props: readonly Prop[] = []): Posed {
  const rig = pose3d(full);
  const c = cam({ yaw: full.yaw, k: 1, ox: 0, floorY: 0, lift: 0 });
  const { groups, lows, limbs } = bodyGroups(rig, c.depth);
  const posed: Posed = { full, rig, groups, lows, limbs, lift: 0, props: [] };
  let minY = Math.min(...lows.map((p) => p[1]));
  for (const prop of props) {
    if (prop.kind === "roller") {
      const { c: p, r } = segPoint(posed, prop.under, prop.t ?? 0.5);
      const center: V3 = [p[0], p[1] - r - ROLLER, p[2]];
      posed.props.push({ kind: "roller", center, r: ROLLER });
      minY = Math.min(minY, center[1] - ROLLER);
    }
  }
  const supports: PropGeo[] = [];
  for (const prop of props) {
    if (prop.kind !== "box" && prop.kind !== "bench") continue;
    const under = prop.kind === "box" ? "foot" + prop.under : prop.under;
    let top: number, x: number, z = 0;
    if (under.startsWith("foot")) {
      const s = under.slice(4) as "R" | "L";
      const F = rig.frames["F" + s], an = rig.joints["ankle" + s];
      const heel = at(F, an, [FOOT.heel - 1, FOOT.sole - 0.6, 0]), ball = at(F, an, [FOOT.ball, FOOT.sole - 0.6, 0]), toe = at(F, an, [FOOT.toe + 0.8, FOOT.sole + 1.2, 0]);
      top = Math.min(heel[1], ball[1], toe[1]);
      x = (heel[0] + toe[0]) / 2;
      z = an[2];
    } else {
      const { c: p } = segPoint(posed, under, 0.5);
      top = p[1];
      x = p[0];
      z = p[2];
    }
    const w = prop.w ?? (prop.kind === "box" ? 40 : 56);
    supports.push({ kind: prop.kind, x0: x - w / 2, x1: x + w / 2, top, z });
    minY = Math.min(minY, top - prop.h);
  }
  posed.lift = minY - full.air;
  // 폼롤러는 몸과 바닥 사이에 꼭 낀다: 몸이 다른 곳(손 · 발)으로 떠 있으면 그 틈만큼 조금 굵어진다(지름 15 → 많아야 22).
  for (const r of posed.props) {
    if (r.kind !== "roller" || !r.center || !r.r) continue;
    const top = r.center[1] + r.r;
    const rad = Math.min(ROLLER_MAX, Math.max(ROLLER, (top - minY) / 2));
    r.r = rad;
    r.center = [r.center[0], top - rad, r.center[2]];
  }
  posed.props.push(...supports);
  for (const prop of props) {
    if (prop.kind === "box" || prop.kind === "bench") {
      continue;
    } else if (prop.kind === "dumbbell") {
      for (const s of ["R", "L"] as const) {
        const A = rig.frames["A" + s];
        const h = limbs["hand" + s].centers[2];
        posed.props.push({ kind: "dumbbell", a: at(A, h, [0, 0, 8]), b: at(A, h, [0, 0, -8]), center: h, r: 5.2 });
      }
    } else if (prop.kind === "band") {
      const j = rig.joints;
      const pt = (s: "R" | "L"): V3 => prop.at === "thigh" ? add(j["knee" + s], apply(rig.frames["T" + s], [0, SEG.thigh * 0.2, 0]))
        : prop.at === "knee" ? add(j["knee" + s], apply(rig.frames["S" + s], [0, -SEG.shin * 0.25, 0])) : add(j["ankle" + s], [0, 1.5, 0]);
      const pa = pt("R"), pb = pt("L");
      posed.props.push({ kind: "band", a: pa, b: pb });
    } else if (prop.kind === "post") {
      const p = rig.joints[prop.at] ?? rig.joints.wristR;
      posed.props.push({ kind: "post", center: [p[0] - 3, 0, p[2]], x0: p[0] - 3 });
    } else if (prop.kind === "wall") {
      const hands = [limbs.handR, limbs.handL].flatMap((l) => l.centers.map((cc, i) => cc[0] + l.radii[i]));
      posed.props.push({ kind: "wall", x0: Math.max(...hands) + 0.4 });
    }
  }
  return posed;
}

/** 한 동작의 모든 컷(+ 컷 사이 자세)을 같은 틀에 넣는 틀 계산. 컷마다 크기 · 바닥 높이가 같다. */
export function frameFor(spec: FigureSpec, steps = 4): Frame {
  let x0 = Infinity, x1 = -Infinity, top = -Infinity;
  for (const { posed, ax } of allPoses(spec, steps)) {
    const b = rawBox(posed);
    x0 = Math.min(x0, b.x0 - ax); x1 = Math.max(x1, b.x1 - ax); top = Math.max(top, b.top);
  }
  // 자세마다 칸을 FILL 만큼 채운다(가로 · 세로 중 긴 쪽). 바닥선은 늘 같은 높이.
  const scale = Math.min((VIEW * FILL) / Math.max(x1 - x0, top), (FLOOR_Y - MARGIN) / top, (VIEW - MARGIN * 2) / (x1 - x0));
  const ox = VIEW / 2 - ((x0 + x1) / 2) * scale;
  const mat: [number, number] | undefined = needsMat(spec) ? [ox + (x0 - 6) * scale, ox + (x1 + 6) * scale] : undefined;
  return { size: VIEW, scale, floorY: FLOOR_Y, ox, mat };
}

/** 컷 i 에서 다음 컷으로 e 만큼 간 자리의 소품(폼롤러 닿는 자리만 바뀜). */
export function propsAt(spec: FigureSpec, i: number, e = 0): readonly Prop[] {
  const props = spec.props ?? [];
  const rt = spec.rollT;
  if (!rt) return props;
  const n = spec.cuts.length;
  const t = rt[i % n] + (rt[(i + 1) % n] - rt[i % n]) * e;
  return props.map((p) => (p.kind === "roller" ? { ...p, t } : p));
}

function allPoses(spec: FigureSpec, steps: number) {
  const fulls = spec.cuts.map((c) => fillPose(c));
  const out: { posed: Posed; ax: number }[] = [];
  const n = fulls.length;
  for (let i = 0; i < n; i++) {
    const a = fulls[i], b = fulls[(i + 1) % n];
    for (let k = 0; k < steps; k++) {
      if (n === 1 && k > 0) break;
      const posed = placeFull(mixPose(a, b, k / steps), propsAt(spec, i, k / steps));
      out.push({ posed, ax: anchorX(posed, spec.anchor) });
    }
  }
  return out;
}

export function anchorX(posed: Posed, anchor = "ankleR"): number {
  const c = cam({ yaw: posed.full.yaw, k: 1, ox: 0, floorY: 0, lift: 0 });
  const roller = anchor === "roller" ? posed.props.find((p) => p.kind === "roller")?.center : undefined;
  const j = roller ?? posed.rig.joints[anchor] ?? posed.rig.joints.pelvis;
  return c.p(j)[0];
}

/** 카메라 보기(크기 1) 기준 몸 · 소품이 차지하는 칸. top = 바닥 위 가장 높은 곳. */
export function rawBox(posed: Posed): { x0: number; x1: number; top: number } {
  const c = cam({ yaw: posed.full.yaw, k: 1, ox: 0, floorY: 0, lift: posed.lift });
  const xs: number[] = [];
  let top = 0;
  const addPt = (v: V3, r = 0) => { const p = c.p(v); xs.push(p[0] - r, p[0] + r); top = Math.max(top, -p[1] + r); };
  for (const g of posed.groups) for (const pc of g.pieces) {
    const circles = pc.circles;
    if (circles) circles.centers.forEach((cc, i) => addPt(cc, circles.radii[i]));
    else pc.pts3?.forEach((v) => addPt(v));
  }
  for (const pr of posed.props) {
    if (pr.center && pr.r) addPt(pr.center, pr.r);
    if (pr.a) addPt(pr.a, 5.2);
    if (pr.b) addPt(pr.b, 5.2);
    if (pr.x0 !== undefined && pr.kind !== "wall") { xs.push(pr.x0, pr.x1 ?? pr.x0); }
  }
  return { x0: Math.min(...xs), x1: Math.max(...xs), top };
}

/** 한 자세를 틀 안에 그리기. */
export function drawPosed(posed: Posed, frame: Frame, anchorShift: number, opts: { glow?: readonly string[]; mat?: boolean; matX?: [number, number]; marks?: readonly Mark[] } = {}): Drawn {
  const k = frame.scale;
  const c = cam({ yaw: posed.full.yaw, k, ox: frame.ox - anchorShift * k, floorY: frame.floorY, lift: posed.lift });
  const shapes: Shape[] = [];
  const glowSet = new Set((opts.glow ?? []).flatMap((m) => GLOW_PARTS[m] ?? []));
  const toPoly = (pc: Piece): P2[] => {
    const circles = pc.circles;
    const pts: P2[] = [];
    if (circles) {
      circles.centers.forEach((cc, i) => {
        const p = c.p(cc); const r = circles.radii[i] * k;
        for (let a = 0; a < 12; a++) pts.push([p[0] + Math.cos((a / 12) * Math.PI * 2) * r, p[1] + Math.sin((a / 12) * Math.PI * 2) * r]);
      });
    } else pc.pts3?.forEach((v) => pts.push(c.p(v)));
    return hull(pts);
  };
  /** 빛(왼쪽 위)을 받는 쪽에 옅은 띠 하나 — 납작한 면에 부피를 준다. */
  const LIGHT: P2 = [-0.55, -0.83];
  const highlight = (pc: Piece): string => {
    if (pc.part === "face" || pc.part === "ear" || pc.part === "nose" || pc.part === "chin" || pc.part.startsWith("sole") || pc.part.startsWith("sleeve") || pc.paint.startsWith("shorts")) return "";
    const pts: P2[] = [];
    if (pc.circles) {
      const cs = pc.circles.centers.map((v) => c.p(v));
      const ax: P2 = [cs[cs.length - 1][0] - cs[0][0], cs[cs.length - 1][1] - cs[0][1]];
      const al = Math.hypot(ax[0], ax[1]) || 1;
      const u: P2 = [ax[0] / al, ax[1] / al];
      const dot = LIGHT[0] * u[0] + LIGHT[1] * u[1];
      let n: P2 = [LIGHT[0] - dot * u[0], LIGHT[1] - dot * u[1]];
      const nl = Math.hypot(n[0], n[1]);
      n = nl < 0.2 ? LIGHT : [n[0] / nl, n[1] / nl];
      cs.forEach((p, i) => {
        if (i === 0 || i === cs.length - 1) return;
        const r = pc.circles!.radii[i] * k;
        const q: P2 = [p[0] + n[0] * r * 0.45, p[1] + n[1] * r * 0.45];
        for (let a = 0; a < 8; a++) pts.push([q[0] + Math.cos((a / 8) * Math.PI * 2) * r * 0.32, q[1] + Math.sin((a / 8) * Math.PI * 2) * r * 0.32]);
      });
    } else if (pc.pts3 && pc.pts3.length > 6) {
      const base = pc.pts3.map((v) => c.p(v));
      const cx = base.reduce((a, p) => a + p[0], 0) / base.length, cy = base.reduce((a, p) => a + p[1], 0) / base.length;
      const span = Math.max(...base.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      for (const p of base) pts.push([cx + (p[0] - cx) * 0.5 + LIGHT[0] * span * 0.28, cy + (p[1] - cy) * 0.5 + LIGHT[1] * span * 0.28]);
    }
    return pts.length > 2 ? smooth(hull(pts)) : "";
  };
  const box: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const grow = (poly: P2[]) => { for (const [x, y] of poly) { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); } };

  // 바닥 · 그림자 · 매트
  const fy = frame.floorY;
  const bodyX: number[] = [];
  for (const g of posed.groups) for (const pc of g.pieces) for (const p of toPoly(pc)) bodyX.push(p[0]);
  const bx0 = Math.min(...bodyX), bx1 = Math.max(...bodyX);
  if (opts.mat) {
    const [m0, m1] = opts.matX ?? [bx0 - 8, bx1 + 8];
    shapes.push({ d: `M${(m0).toFixed(1)} ${(fy - 1.2).toFixed(1)}H${(m1).toFixed(1)}V${(fy + 1.6).toFixed(1)}H${(m0).toFixed(1)}Z`, paint: "mat" });
  }
  shapes.push({ d: `M${((bx0 + bx1) / 2 - (bx1 - bx0) * 0.46).toFixed(1)} ${fy.toFixed(1)}a${((bx1 - bx0) * 0.46).toFixed(1)} 2.6 0 1 0 ${((bx1 - bx0) * 0.92).toFixed(1)} 0a${((bx1 - bx0) * 0.46).toFixed(1)} 2.6 0 1 0 ${(-(bx1 - bx0) * 0.92).toFixed(1)} 0`, paint: "shadow", opacity: 0.08 });

  // 소품(몸 뒤)
  for (const pr of posed.props) {
    if (pr.kind === "wall" && pr.x0 !== undefined) {
      const x = c.p([pr.x0, 0, 0])[0];
      shapes.push({ d: `M${x.toFixed(1)} 0H${frame.size}V${fy.toFixed(1)}H${x.toFixed(1)}Z`, paint: "wall" });
      shapes.push({ d: `M${(x + 1).toFixed(1)} 0V${fy.toFixed(1)}`, paint: "prop", line: true, width: 2 });
    }
    if (pr.kind === "post" && pr.center) {
      // 문틀: 세로 기둥(앞면 + 옆면) — 사람 팔뚝 굵기쯤
      const pc = c.p(pr.center), w = 7 * k;
      shapes.push({ d: `M${f1(pc[0] - w / 2)} 0H${f1(pc[0] + w / 2)}V${f1(fy)}H${f1(pc[0] - w / 2)}Z`, paint: "prop" });
      shapes.push({ d: `M${f1(pc[0] - w / 2)} 0H${f1(pc[0] - w / 2 + 2.2 * k)}V${f1(fy)}H${f1(pc[0] - w / 2)}Z`, paint: "propDark", opacity: 0.6 });
    }
    if ((pr.kind === "box" || pr.kind === "bench") && pr.x0 !== undefined && pr.x1 !== undefined && pr.top !== undefined) {
      const xa = c.p([pr.x0, 0, pr.z ?? 0])[0], xb = c.p([pr.x1, 0, pr.z ?? 0])[0], yt = c.p([0, pr.top, 0])[1];
      grow([[xa, yt], [xb, fy]]);
      const rr = 2.4 * k;
      const slab = (y0: number, y1: number, x0 = xa, x1 = xb) => `M${(x0 + rr).toFixed(1)} ${y0.toFixed(1)}H${(x1 - rr).toFixed(1)}Q${x1.toFixed(1)} ${y0.toFixed(1)} ${x1.toFixed(1)} ${(y0 + rr).toFixed(1)}V${y1.toFixed(1)}H${x0.toFixed(1)}V${(y0 + rr).toFixed(1)}Q${x0.toFixed(1)} ${y0.toFixed(1)} ${(x0 + rr).toFixed(1)} ${y0.toFixed(1)}Z`;
      if (pr.kind === "box") {
        shapes.push({ d: slab(yt, fy), paint: "prop" });
        shapes.push({ d: slab(yt, yt + 3.2 * k), paint: "propDark" });
        shapes.push({ d: `M${(xa + 4 * k).toFixed(1)} ${(yt + 7 * k).toFixed(1)}H${(xb - 4 * k).toFixed(1)}`, paint: "light", line: true, width: 1.6 * k, opacity: 0.25 });
      } else {
        // 의자: 다리 굵기 = 사람 정강이쯤, 윗판은 반바지 색
        const pad = 6.5 * k, leg = 5.6 * k;
        shapes.push({ d: `M${(xa + 3 * k).toFixed(1)} ${(yt + pad).toFixed(1)}h${leg.toFixed(1)}V${fy.toFixed(1)}h${(-leg).toFixed(1)}ZM${(xb - 3 * k - leg).toFixed(1)} ${(yt + pad).toFixed(1)}h${leg.toFixed(1)}V${fy.toFixed(1)}h${(-leg).toFixed(1)}Z`, paint: "prop" });
        shapes.push({ d: slab(yt, yt + pad), paint: "propDark" });
        shapes.push({ d: `M${(xa + 4 * k).toFixed(1)} ${(yt + 1.8 * k).toFixed(1)}H${(xb - 4 * k).toFixed(1)}`, paint: "light", line: true, width: 1.4 * k, opacity: 0.3 });
      }
    }
  }

  // 몸: 깊이 순서(먼 것 먼저)
  const groups = [...posed.groups].sort((a, b) => a.depth - b.depth || a.order - b.order);
  const db = posed.props.filter((p) => p.kind === "dumbbell");
  const drawnDb = new Set<PropGeo>();
  const dumbbell = (pr: PropGeo) => {
    if (!pr.a || !pr.b) return;
    const pa = c.p(pr.a), pb = c.p(pr.b);
    shapes.push({ d: `M${pa[0].toFixed(1)} ${pa[1].toFixed(1)}L${pb[0].toFixed(1)} ${pb[1].toFixed(1)}`, paint: "propDark", line: true, width: 3.4 * k });
    for (const p of [pa, pb]) { shapes.push({ d: circlePath(p, 5.2 * k), paint: "prop" }); grow([[p[0] - 5.2 * k, p[1] - 5.2 * k], [p[0] + 5.2 * k, p[1] + 5.2 * k]]); }
    drawnDb.add(pr);
  };
  const glowDone = new Set<string>();
  const rollers = posed.props.filter((p) => p.kind === "roller" && p.center && p.r);
  /** 폼롤러 = 원통(길이 40cm). 옆모습에서도 길이가 보이게 먼 쪽 끝을 위 · 옆으로 비껴 그린다(3/4 각도). */
  const roller = (pr: PropGeo) => {
    const p = c.p(pr.center!), r = pr.r! * k;
    const L = 20 * k, co = Math.cos(((posed.full.yaw + 32) * Math.PI) / 180);
    const q: P2 = [p[0] + L * 0.55 * Math.sign(co || 1), p[1] - L * 0.42];
    grow([[Math.min(p[0], q[0]) - r, Math.min(p[1], q[1]) - r], [Math.max(p[0], q[0]) + r, p[1] + r]]);
    const body: P2[] = [];
    for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; body.push([p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r], [q[0] + Math.cos(t) * r, q[1] + Math.sin(t) * r]); }
    shapes.push({ d: smooth(hull(body)), paint: "prop" });
    shapes.push({ d: `M${f1(p[0] - r * 0.2)} ${f1(p[1] - r * 0.98)}L${f1(q[0] - r * 0.2)} ${f1(q[1] - r * 0.98)}`, paint: "light", line: true, width: 2.2 * k, opacity: 0.22 });
    shapes.push({ d: circlePath(p, r), paint: "propDark" });
    shapes.push({ d: circlePath(p, r * 0.78), paint: "prop" });
    shapes.push({ d: circlePath(p, r * 0.3), paint: "propDark", opacity: 0.7 });
  };
  for (const g of groups) {
    for (let i = rollers.length - 1; i >= 0; i--) if (c.depth(rollers[i].center!) <= g.depth) { roller(rollers[i]); rollers.splice(i, 1); }
    for (const pr of db) if (!drawnDb.has(pr) && pr.center && c.depth(pr.center) - 1 <= g.depth && g.pieces.some((p) => p.part.startsWith("hand"))) {
      const side = g.pieces[0].part.slice(-1);
      const mine = posed.limbs["hand" + side]?.centers[2] === pr.center;
      if (mine) dumbbell(pr);
    }
    for (const pc of g.pieces) {
      const poly = toPoly(pc);
      if (poly.length < 3) continue;
      grow(poly);
      const d = smooth(poly);
      const lit = glowSet.has(pc.part) && (pc.paint.startsWith("skin") || pc.part === "shorts" || pc.part.startsWith("shirt")) && GLOW_PAINT[pc.paint];
      if (lit && !glowDone.has(pc.part)) {
        glowDone.add(pc.part);
        shapes.push({ d, paint: "glow", part: pc.part, glow: true, opacity: 0.55 });
      }
      shapes.push({ d, paint: lit ? GLOW_PAINT[pc.paint]! : pc.paint, part: pc.part, edge: pc.part.startsWith("foot") });
      const hi = highlight(pc);
      if (hi) shapes.push({ d: hi, paint: "light", part: pc.part, opacity: pc.paint.startsWith("short") || pc.paint === "hair" ? 0.1 : 0.2 });
    }
  }
  for (const pr of db) if (!drawnDb.has(pr)) dumbbell(pr);
  for (const pr of rollers) roller(pr);
  for (const pr of posed.props) if (pr.kind === "band" && pr.a && pr.b) {
    const pa = c.p(pr.a), pb = c.p(pr.b);
    const cx = (pa[0] + pb[0]) / 2, cy = (pa[1] + pb[1]) / 2;
    const rx = Math.max(Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) / 2 + 5.5 * k, 6 * k);
    const ar = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), ang = (ar * 180) / Math.PI;
    const ux = Math.cos(ar) * rx, uy = Math.sin(ar) * rx, ry = 2.6 * k;
    shapes.push({ d: `M${f1(cx - ux)} ${f1(cy - uy)}A${f1(rx)} ${f1(ry)} ${ang.toFixed(1)} 1 0 ${f1(cx + ux)} ${f1(cy + uy)}A${f1(rx)} ${f1(ry)} ${ang.toFixed(1)} 1 0 ${f1(cx - ux)} ${f1(cy - uy)}`, paint: "band", line: true, width: 3 * k, opacity: 1, part: "band" });
  }
  const points: Record<string, [number, number]> = {};
  for (const [name, v] of Object.entries(posed.rig.joints)) points[name] = c.p(v);
  let mbox: Box | undefined;
  for (const m of opts.marks ?? []) {
    const src = m.at === "roller" ? posed.props.find((p) => p.kind === "roller")?.center : posed.rig.joints[m.at];
    if (!src) continue;
    const base = c.p(src);
    const p: P2 = [base[0] + (m.dx ?? 0) * k, base[1] - (m.dy ?? 0) * k];
    for (const sh of arrowShapes(p, m.kind, (m.len ?? 20) * k)) { shapes.push(sh); }
    const L = ((m.len ?? 20) * k) / 2 + 5;
    mbox = mbox ?? { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    mbox.x0 = Math.min(mbox.x0, p[0] - L); mbox.x1 = Math.max(mbox.x1, p[0] + L); mbox.y0 = Math.min(mbox.y0, p[1] - L); mbox.y1 = Math.max(mbox.y1, p[1] + L);
  }
  return { shapes: shapes.filter((s) => s.d), box, marks: mbox, points, floorY: fy };
}

const f1 = (n: number) => n.toFixed(1);
/** 화살표(코랄 선 + 끝 삼각형). spin = 3/4 바퀴 돌아가는 화살표. */
function arrowShapes(p: P2, kind: Mark["kind"], len: number): Shape[] {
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

function circlePath(p: P2, r: number) {
  return `M${(p[0] - r).toFixed(1)} ${p[1].toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
}

/** 매트가 필요한 동작: 발 말고 다른 곳이 바닥에 닿는 컷이 있으면. */
export const needsMat = (spec: FigureSpec): boolean => spec.mat ?? spec.cuts.some((c) => (c.touch ?? []).some((t) => !/^(heel|toe|ball)/.test(t)));

/** 동작 하나 → 컷마다 그린 것(같은 틀). */
export function drawFigure(spec: FigureSpec, opts: { glow?: readonly string[]; frame?: Frame; only?: number; marks?: boolean } = {}): { frame: Frame; cuts: Drawn[] } {
  const frame = opts.frame ?? frameFor(spec);
  const idx = opts.only === undefined ? spec.cuts.map((_, i) => i) : [Math.max(0, Math.min(spec.cuts.length - 1, opts.only))];
  const cuts = idx.map((i) => {
    const posed = placeFull(fillPose(spec.cuts[i]), propsAt(spec, i));
    const marks = opts.marks === false ? [] : (spec.marks ?? []).filter((m) => (m.cuts ?? [0]).includes(i));
    return drawPosed(posed, frame, anchorX(posed, spec.anchor), { glow: opts.glow, mat: !!frame.mat, matX: frame.mat, marks });
  });
  return { frame, cuts };
}

/** 움직이는 그림 한 장면: t = 0 ~ 컷 수(컷 사이는 천천히 시작해 천천히 멈춤). */
export function drawTween(spec: FigureSpec, t: number, frame: Frame, opts: { glow?: readonly string[] } = {}): Drawn {
  const posed = tweenPose(spec, t);
  return drawPosed(posed, frame, anchorX(posed, spec.anchor), { glow: opts.glow, mat: !!frame.mat, matX: frame.mat });
}

export function tweenPose(spec: FigureSpec, t: number): Posed {
  const fulls = spec.cuts.map((c) => fillPose(c));
  const n = fulls.length;
  const i = ((Math.floor(t) % n) + n) % n;
  const local = t - Math.floor(t);
  const e = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
  return placeFull(mixPose(fulls[i], fulls[(i + 1) % n], e), propsAt(spec, i, e));
}
