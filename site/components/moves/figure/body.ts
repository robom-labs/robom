// 동작 그림(MASTER_PLAN_V2 ⑰ · ⑱-17) — 같은 몸 뼈대 하나 + 자세(관절 각도)로 그린다. 그림 파일 없음.
// 단위 cm. 몸 키 약 170. 옆에서 본 평면 각도로 적고, 옆으로 벌리기 · 돌리기 · 몸 눕히기는 3D 로 돌려 그린다.
//
// 좌표: x = 앞(화면 오른쪽) · y = 위 · z = 몸의 오른쪽(옆 보기에서 보는 사람 쪽). R = 가까운 쪽, L = 먼 쪽.
// 자세 각도(도) — 화면 평면 기준이라 시계처럼 읽힌다:
//   팔다리(th 허벅지 · sh 정강이 · ua 위팔 · fa 아래팔): 0 = 아래(6시), +90 = 오른쪽(3시), -90 = 왼쪽, 180 = 위.
//   몸통(pel 골반 · tor 가슴 · head 머리): 0 = 위(12시), +90 = 오른쪽으로 눕힘, -90 = 왼쪽으로 눕힘.
//   발(ft): 0 = 발끝이 오른쪽(바닥과 나란히), +90 = 발끝이 위, -90 = 발끝이 아래.
// 관절 각도는 여기서 나온다: 무릎 = th - sh(0 이상 = 뒤로만 굽음) · 팔꿈치 = fa - ua(0 이상 = 앞으로만 굽음).

export type V3 = [number, number, number];
type M3 = number[];

export const SEG = { thigh: 42, shin: 42, lumbar: 20, thorax: 28, neck: 8, upperArm: 29, forearm: 25, hand: 8, hipHalf: 8.5, shoulderHalf: 15.5, shoulderDrop: 3 } as const;
export const HEAD = { rx: 10.2, ry: 11.6, rz: 9.2, lift: 10.5 } as const;
/** 발: 발목 기준 신발 바닥까지 7cm. 뒤꿈치 · 발끝(foot 틀 안 좌표). */
export const FOOT = { sole: -7, heel: -6, toe: 19, ball: 13 } as const;

export type Side = "R" | "L";
export type Pair = readonly [number, number];

/** 자료에 적는 자세 한 컷. 빈 칸은 기본값(바로 선 자세). */
export type PoseSpec = {
  /** 보는 방향(도): 0 = 옆, 90 = 정면. 몸 전체가 아니라 카메라가 돈다. */
  yaw?: number;
  /** 몸을 앞 방향 축으로 굴림(도): -90 = 왼쪽 옆으로 누워 오른쪽이 위. */
  roll?: number;
  /** 굴린 뒤 화면 평면에서 몸 전체를 기울임(도, + = 시계 방향). 옆으로 누운 자세를 비스듬히 들 때. */
  tilt?: number;
  pel?: number;
  tor?: number;
  head?: number;
  /** 몸통 옆으로 굽힘(+ = 오른쪽) · 비틀기(+ = 가슴이 왼쪽으로 돎). */
  bend?: number;
  twist?: number;
  th?: Pair;
  sh?: Pair;
  ft?: Pair;
  ua?: Pair;
  fa?: Pair;
  /** 다리 · 팔 옆으로 벌림(+ = 바깥), 안팎 돌림(+ = 바깥으로). */
  ha?: Pair;
  hr?: Pair;
  sa?: Pair;
  sr?: Pair;
  /** 공중에 뜬 높이(cm) — 스킵 · 조깅처럼 두 발이 다 뜬 순간. */
  air?: number;
  /** 발바닥 굴림(+ = 다리를 벌린 만큼 발바닥을 다시 바닥과 나란히). 다리를 넓게 벌리고 설 때. */
  fr?: Pair;
  /** 바닥에 닿는 곳(시험이 확인): heelR · toeR · ballR · kneeR · handR · elbowR · seat · back · side … */
  touch?: readonly string[];
};

export type Joints = Record<string, V3>;
export type Frames = Record<string, M3>;
export type Rig = { joints: Joints; frames: Frames; angles: Angles };
export type Angles = {
  knee: Pair; elbow: Pair; ankle: Pair; hip: Pair; shoulder: Pair; neck: number; spine: number;
};

const rad = (d: number) => (d * Math.PI) / 180;
export const mul = (a: M3, b: M3): M3 => {
  const o = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
};
export const apply = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const rx = (d: number): M3 => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const ry = (d: number): M3 => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const rz = (d: number): M3 => { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const at = (m: M3, origin: V3, v: V3): V3 => add(origin, apply(m, v));

const S_SIGN: Record<Side, number> = { R: 1, L: -1 };
const idx = (side: Side) => (side === "R" ? 0 : 1);

/** 빈 칸을 채운 자세(모든 각도가 숫자). */
export type FullPose = Required<Omit<PoseSpec, "touch">> & { touch: readonly string[] };

export function fillPose(p: PoseSpec): FullPose {
  const pel = p.pel ?? 0;
  const tor = p.tor ?? pel;
  const th = p.th ?? ([-pel, -pel] as Pair);
  const sh = p.sh ?? th;
  const ft = p.ft ?? ([sh[0], sh[1]] as Pair);
  const ua = p.ua ?? ([3 - tor, 3 - tor] as Pair);
  const fa = p.fa ?? ([ua[0] + 10, ua[1] + 10] as Pair);
  return {
    yaw: p.yaw ?? 0, roll: p.roll ?? 0, tilt: p.tilt ?? 0, pel, tor, head: p.head ?? tor, bend: p.bend ?? 0, twist: p.twist ?? 0,
    th, sh, ft, ua, fa,
    ha: p.ha ?? [0, 0], hr: p.hr ?? [0, 0], sa: p.sa ?? [7, 7], sr: p.sr ?? [0, 0], fr: p.fr ?? [0, 0], air: p.air ?? 0,
    touch: p.touch ?? [],
  };
}

/** 두 자세 사이(t 0~1) — 움직이는 그림용. 각도를 그대로 섞는다. */
export function mixPose(a: FullPose, b: FullPose, t: number): FullPose {
  const m = (x: number, y: number) => x + (y - x) * t;
  const mp = (x: Pair, y: Pair): Pair => [m(x[0], y[0]), m(x[1], y[1])];
  return {
    yaw: m(a.yaw, b.yaw), roll: m(a.roll, b.roll), tilt: m(a.tilt, b.tilt), pel: m(a.pel, b.pel), tor: m(a.tor, b.tor), head: m(a.head, b.head), bend: m(a.bend, b.bend), twist: m(a.twist, b.twist),
    th: mp(a.th, b.th), sh: mp(a.sh, b.sh), ft: mp(a.ft, b.ft), ua: mp(a.ua, b.ua), fa: mp(a.fa, b.fa),
    ha: mp(a.ha, b.ha), hr: mp(a.hr, b.hr), sa: mp(a.sa, b.sa), sr: mp(a.sr, b.sr), fr: mp(a.fr, b.fr), air: m(a.air, b.air),
    touch: t < 0.5 ? a.touch : b.touch,
  };
}

/** 관절 각도(해부 기준). 무릎 · 팔꿈치는 0 이상이어야 바르게 굽은 것. */
export function anglesOf(p: FullPose): Angles {
  const two = (f: (i: number) => number): Pair => [f(0), f(1)];
  return {
    knee: two((i) => p.th[i] - p.sh[i]),
    elbow: two((i) => p.fa[i] - p.ua[i]),
    ankle: two((i) => p.ft[i] - p.sh[i]),
    hip: two((i) => p.th[i] + p.pel),
    shoulder: two((i) => p.ua[i] + p.tor),
    neck: p.head - p.tor,
    spine: p.tor - p.pel,
  };
}

/** 앞으로 계산: 골반 가운데 = 원점. */
export function pose3d(p: FullPose): Rig {
  const a = anglesOf(p);
  const base = mul(rz(-p.tilt), rx(p.roll));
  const P = mul(base, rz(-p.pel));
  const half = mul(mul(rz(-a.spine / 2), rx(p.bend / 2)), ry(p.twist / 2));
  const Lf = mul(P, half);
  const C = mul(Lf, half);
  const N = mul(C, rz(-a.neck));
  const pelvis: V3 = [0, 0, 0];
  const waist = at(Lf, pelvis, [0, SEG.lumbar, 0]);
  const neck = at(C, waist, [0, SEG.thorax, 0]);
  const head = at(N, neck, [0, SEG.neck + HEAD.lift, 0]);
  const joints: Joints = { pelvis, waist, neck, head };
  const frames: Frames = { P, L: Lf, C, N };
  for (const side of ["R", "L"] as Side[]) {
    const s = S_SIGN[side];
    const i = idx(side);
    const hip = at(P, pelvis, [0, -1, s * SEG.hipHalf]);
    const T = mul(mul(mul(P, rz(a.hip[i])), rx(-s * p.ha[i])), ry(-s * p.hr[i]));
    const knee = at(T, hip, [0, -SEG.thigh, 0]);
    const Sh = mul(T, rz(-a.knee[i]));
    const ankle = at(Sh, knee, [0, -SEG.shin, 0]);
    const F = mul(mul(Sh, rz(a.ankle[i])), rx(s * p.fr[i]));
    const shoulder = at(C, neck, [0, -SEG.shoulderDrop, s * SEG.shoulderHalf]);
    const U = mul(mul(mul(C, rz(a.shoulder[i])), rx(-s * p.sa[i])), ry(-s * p.sr[i]));
    const elbow = at(U, shoulder, [0, -SEG.upperArm, 0]);
    const Fa = mul(U, rz(a.elbow[i]));
    const wrist = at(Fa, elbow, [0, -SEG.forearm, 0]);
    const hand = at(Fa, wrist, [0, -SEG.hand, 0]);
    Object.assign(joints, {
      ["hip" + side]: hip, ["knee" + side]: knee, ["ankle" + side]: ankle,
      ["heel" + side]: at(F, ankle, [FOOT.heel, FOOT.sole, 0]), ["toe" + side]: at(F, ankle, [FOOT.toe, FOOT.sole + 1.5, 0]), ["ball" + side]: at(F, ankle, [FOOT.ball, FOOT.sole, 0]),
      ["shoulder" + side]: shoulder, ["elbow" + side]: elbow, ["wrist" + side]: wrist, ["hand" + side]: hand,
    });
    Object.assign(frames, { ["T" + side]: T, ["S" + side]: Sh, ["F" + side]: F, ["U" + side]: U, ["A" + side]: Fa });
  }
  return { joints, frames, angles: a };
}

/** 다리 두 마디 거꾸로 풀기: 엉덩이 → 발목 벡터(옆 평면 x 앞 · y 위)에서 th · sh. 무릎은 늘 앞으로 굽는다. */
export function legIK(dx: number, dy: number): [number, number] {
  const d = Math.min(Math.hypot(dx, dy), SEG.thigh + SEG.shin - 1e-6);
  const phi = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const alpha = (Math.acos(d / (SEG.thigh + SEG.shin)) * 180) / Math.PI;
  return [phi + alpha, phi - alpha];
}
