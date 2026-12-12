// 동작 60개 자세 자료(id = data/moves/moves.json 의 id). 컷 2~3개 = 시작 · (중간) · 끝.
// 각도 읽는 법은 body.ts 맨 위. R = 보는 사람 쪽 팔다리, L = 먼 쪽.
import { legIK, type Pair, type PoseSpec } from "./body";
import type { FigureSpec } from "./draw";

const ik = legIK;
/** 두 다리 IK → th · sh 묶음. */
const legs = (r: [number, number], l: [number, number]): Pick<PoseSpec, "th" | "sh"> => {
  const a = ik(r[0], r[1]), b = ik(l[0], l[1]);
  return { th: [a[0], b[0]], sh: [a[1], b[1]] };
};
const both = (v: number): Pair => [v, v];
const FEET = ["heelR", "toeR", "heelL", "toeL"];
const STAND: PoseSpec = { yaw: 18, touch: FEET };
/** 달릴 때 팔: R 이 뒤로 갈 때(앞다리 = R). */
const runArms = (back: number, fwd: number, rFwd: boolean): Pick<PoseSpec, "ua" | "fa"> =>
  rFwd ? { ua: [fwd, back], fa: [fwd + 85, back + 80] } : { ua: [back, fwd], fa: [back + 80, fwd + 85] };
const mirror = (p: PoseSpec): PoseSpec => {
  const sw = (x?: Pair): Pair | undefined => (x ? [x[1], x[0]] : undefined);
  const touch = p.touch?.map((t) => (t.endsWith("R") ? t.slice(0, -1) + "L" : t.endsWith("L") ? t.slice(0, -1) + "R" : t));
  return { ...p, th: sw(p.th), sh: sw(p.sh), ft: sw(p.ft), ua: sw(p.ua), fa: sw(p.fa), ha: sw(p.ha), hr: sw(p.hr), sa: sw(p.sa), sr: sw(p.sr), fr: sw(p.fr), touch };
};

// ── 준비 운동 ──
const walk1: PoseSpec = { yaw: 15, tor: 4, head: 2, th: [24, -14], sh: [8, -32], ft: [14, -25], ...runArms(-28, 30, false), touch: ["heelR", "toeL"] };
const jog1: PoseSpec = { yaw: 15, pel: 4, tor: 8, head: 4, th: [12, 28], sh: [-8, -52], ft: [0, -38], ...runArms(-30, 34, false), touch: ["heelR", "ballR"] };
const swingArms: PoseSpec = { sa: [70, 70], ua: [8, 8], fa: [18, 18] };
const lungeLow = legs([36, -46], [-40, -36]);
const lunge1: PoseSpec = { yaw: 15, th: [20.1, -23.5], sh: [20.1, -46.1], ft: [0, -50], touch: ["heelR", "toeR", "toeL"] };
const lunge2: PoseSpec = { yaw: 15, ...lungeLow, ft: [0, -55], touch: ["heelR", "toeR", "toeL"] };

// ── 드릴 ──
// 드릴 셋은 3/4(yaw 30)로 두 다리가 갈라져 보이게: 1컷 앞다리 · 2컷 반대 다리(먼 쪽). 마치 = 꼿꼿 · 발바닥 붙음, 스킵 = 발끝 · 2컷 뜬 순간, 하이 니 = 앞으로 기울고 무릎 더 높이.
const march1: PoseSpec = { yaw: 30, tor: 0, th: [90, -2], sh: [0, -2], ft: [10, 0], ...runArms(-35, 45, false), touch: ["heelL", "ballL"] };
const skip1: PoseSpec = { yaw: 30, tor: 4, th: [100, -6], sh: [8, -8], ft: [16, -30], ...runArms(-45, 55, false), touch: ["ballL"] };
const knees1: PoseSpec = { yaw: 30, pel: 8, tor: 12, head: 4, th: [112, -10], sh: [-5, -22], ft: [0, -34], ...runArms(-55, 70, false), touch: ["ballL"] };
const kicks1: PoseSpec = { yaw: 15, pel: 3, tor: 6, th: [4, -4], sh: [-140, -10], ft: [-165, -18], ...runArms(-38, 44, true), touch: ["ballL"] };
const stride1: PoseSpec = { yaw: 15, pel: 4, tor: 9, head: 5, th: [34, -26], sh: [12, -54], ft: [10, -72], ...runArms(-46, 56, false), touch: ["heelR", "toeL"] };

// ── 근력 ──
const squatLow = { pel: 38, tor: 40, th: both(88), sh: both(-28), ft: both(0), head: 20 } satisfies PoseSpec;
const bridgeDown = legs([52, -4], [52, -4]);
const supine: PoseSpec = { pel: -90, tor: -90, head: -90, ua: both(92), fa: both(92) };
const sideLie: PoseSpec = { pel: 90, tor: 90, head: 90, roll: -90, tilt: -4.2 };
const quad: PoseSpec = { pel: 90, tor: 62, head: 72, th: both(0), sh: both(-90), ft: both(-175), ua: both(0), fa: both(0), touch: ["kneeR", "handR"] };
const plank: PoseSpec = { pel: 84.8, tor: 84.8, head: 80, th: both(-84.8), ft: both(-84.8), ua: both(0), fa: both(90), touch: ["toeR", "elbowR"] };
const hinge = { pel: 70, tor: 74, head: 62, th: both(6), sh: both(-8), ft: both(0), ua: both(0), fa: both(4) } satisfies PoseSpec;

// ── 스트레칭 · 폼롤러 ──
const halfR = ik(42, -41);
const kneelHalf: PoseSpec = { yaw: 15, th: [halfR[0], 0], sh: [halfR[1], -88], ft: [0, -178], touch: ["heelR", "kneeL"] };

// ── ㉑ 새 동작(21-F1) ──
/** 팔을 몸통에 붙여 적은 각도(rel) → 몸통이 tor 만큼 숙었을 때의 화면 각도. */
const lean = (tor: number, ua: Pair, fa: Pair): Pick<PoseSpec, "ua" | "fa"> => ({ ua: [ua[0] - tor, ua[1] - tor], fa: [fa[0] - tor, fa[1] - tor] });
/** 손 허리 · 손 머리 뒤 · W(팔꿈치 옆구리 · 손 위) · 가슴 앞 깍지. */
const HIPS = { sa: both(45), ua: both(0), fa: both(110), sr: both(-90) } satisfies PoseSpec;
const HEAD = { sa: both(75), ua: both(20), fa: both(165), sr: both(70) } satisfies PoseSpec;
const WARMS = { sa: both(40), ua: both(0), fa: both(110), sr: both(90) } satisfies PoseSpec;
const CHEST = { sa: both(30), ua: both(15), fa: both(130), sr: both(-70) } satisfies PoseSpec;
const SOFT = { th: both(10), sh: both(-6), ft: both(0) } satisfies PoseSpec;
// 브리지: 어깨 · 위팔은 매트에(사진 뼈대와 같이), 엉덩이만 듦. 팔은 몸 옆 바닥에 손바닥을 대고 발 쪽으로.
const bridgeArms = { ua: both(77), fa: both(90) } satisfies PoseSpec;
const bridgeTop: PoseSpec = { pel: -122, tor: -122, head: -78, ...legs([40, -26], [40, -26]), ft: both(0), ...bridgeArms, touch: ["back", "head", "elbowR", "handR", "heelR", "toeR"] };
const bridgeLow: PoseSpec = { ...supine, ...bridgeDown, ft: both(0), ...bridgeArms, touch: ["back", "elbowR", "handR", "heelR", "toeR"] };
const prone: PoseSpec = { pel: 90, tor: 90, head: 96, th: both(-90), sh: both(-90), ft: both(-172), ua: both(88), fa: both(88), touch: ["front"] };
const highPlank: PoseSpec = { pel: 67, tor: 67, head: 71, th: both(-67), sh: both(-67), ft: both(-125), ua: both(0), fa: both(0), touch: ["toeR", "handR"] };
const quadToes: PoseSpec = { ...quad, ft: both(-150) };
const brisk: FigureSpec = { anchor: "pelvis", cuts: [walk1, mirror(walk1)] };

export const FIGURES: Record<string, FigureSpec> = {
  "brisk-walk": brisk,
  "easy-jog": { anchor: "pelvis", cuts: [jog1, mirror(jog1)] },
  "leg-swing-front": {
    anchor: "ankleL",
    cuts: [
      { yaw: 15, tor: -4, ...swingArms, th: [60, 0], sh: [52, 0], ft: [70, 0], touch: ["heelL", "toeL"] },
      { yaw: 15, tor: 8, ...swingArms, th: [-30, 0], sh: [-38, 0], ft: [-42, 0], touch: ["heelL", "toeL"] },
    ],
  },
  "leg-swing-side": {
    anchor: "ankleL",
    cuts: [
      { yaw: 90, bend: -6, ...swingArms, ha: [36, 0], touch: ["heelL", "toeL"] },
      { yaw: 90, bend: 4, ...swingArms, th: [14, 0], sh: [14, 0], ft: [14, 0], ha: [-22, 0], touch: ["heelL", "toeL"] },
    ],
  },
  "hip-circle": {
    anchor: "ankleL",
    marks: [{ at: "kneeR", kind: "spin", dx: 0, dy: 0, len: 34, cuts: [0, 1] }],
    cuts: [
      { yaw: 40, ...swingArms, th: [92, 0], sh: [0, 0], ft: [-8, 0], touch: ["heelL", "toeL"] },
      { yaw: 40, ...swingArms, th: [70, 0], sh: [-14, 0], ft: [-20, 0], ha: [50, 0], hr: [30, 0], touch: ["heelL", "toeL"] },
    ],
  },
  "walking-lunge": { anchor: "ballL", cuts: [{ ...STAND, yaw: 15, ua: [-10, 12], fa: [0, 22] }, { ...lunge2, ua: [-22, 24], fa: [-6, 40] }] },
  "lunge-twist": {
    anchor: "ballL",
    cuts: [
      { ...lunge2, yaw: 25, ua: both(84), fa: both(88), sa: both(-12) },
      { ...lunge2, yaw: 25, twist: -50, ua: both(84), fa: both(88), sa: both(-12) },
    ],
  },
  inchworm: {
    anchor: "ballR",
    cuts: [
      { ...STAND, yaw: 10 },
      { yaw: 10, pel: 95, tor: 138, head: 150, th: both(0), sh: both(0), ft: both(0), ua: both(-2), fa: both(4), touch: ["heelR", "toeR", "handR"] },
      { yaw: 10, pel: 70.5, tor: 70.5, head: 78, th: both(-70.5), ft: both(-70.5), ua: both(0), fa: both(0), touch: ["toeR", "handR"] },
    ],
  },
  "worlds-greatest": {
    anchor: "ballL",
    cuts: [
      { yaw: 25, pel: 50, tor: 78, head: 80, th: [90, -47.6], sh: [0, -88.5], ft: [0, -60], ua: [-2, -6], fa: [4, 0], touch: ["heelR", "toeL", "handR"] },
      { yaw: 25, pel: 50, tor: 96.8, head: 40, twist: -60, th: [90, -47.6], sh: [0, -88.5], ft: [0, -60], ua: [-6, -4], fa: [-4, 2], sa: [96, 7], touch: ["heelR", "toeL", "handL"] },
    ],
  },
  "ankle-circle": {
    anchor: "ankleL",
    marks: [{ at: "ankleR", kind: "spin", dx: 8, dy: -2, len: 26, cuts: [0, 1] }],
    cuts: [
      { yaw: 25, th: [41, 0], sh: [11, 0], ft: [-48, 0], touch: ["heelL", "toeL"] },
      { yaw: 25, th: [41, 0], sh: [11, 0], ft: [30, 0], touch: ["heelL", "toeL"] },
    ],
  },
  "a-march": { anchor: "pelvis", cuts: [march1, mirror(march1)] },
  "a-skip": { anchor: "pelvis", cuts: [skip1, { ...mirror(skip1), air: 6, touch: [] }] },
  "high-knees": { anchor: "pelvis", cuts: [knees1, { ...mirror(knees1), air: 4, touch: [] }] },
  "butt-kicks": { anchor: "pelvis", cuts: [kicks1, mirror(kicks1)] },
  carioca: {
    anchor: "pelvis",
    marks: [{ at: "ankleL", kind: "left", dx: -26, dy: 6, len: 22, cuts: [0, 1] }],
    cuts: [
      { yaw: 90, twist: 25, ...swingArms, th: [-4.7, 0], sh: [-10.7, -6], ft: [-10.7, -6], ha: [-18, 12], hr: [-20, 0], touch: ["ballL"] },
      { yaw: 90, twist: -25, ...swingArms, th: [4, 0], sh: [-4, -6], ft: [-14, -6], ha: [-18, 12], hr: [20, 0], touch: ["ballR", "ballL"] },
    ],
  },
  strides: { anchor: "pelvis", cuts: [stride1, mirror(stride1)] },

  squat: {
    cuts: [
      { ...STAND, ua: both(80), fa: both(86) },
      { ...STAND, ...squatLow, ua: both(92), fa: both(95) },
    ],
  },
  lunge: { anchor: "ankleR", cuts: [{ ...lunge1, ua: both(-6), fa: both(6) }, { ...lunge2, ua: both(-6), fa: both(6) }] },
  "step-up": {
    anchor: "ankleR",
    props: [{ kind: "box", under: "R", h: 30 }],
    cuts: [
      { yaw: 15, ...legs([26, -52], [-4, -82]), ft: [0, 0], ua: [12, -14], fa: [30, 0], touch: ["heelL", "toeL"] },
      { yaw: 15, th: [2, 88], sh: [2, -2], ft: [0, 0], ua: [-16, 18], fa: [0, 40], touch: [] },
    ],
  },
  // 브리지 2컷(12/12 고침): 어깨 · 위팔이 매트에 닿고 엉덩이만 듦(전에는 머리만 닿고 어깨 · 팔이 떠 있었음). 사진 자세 뼈대.
  bridge: { anchor: "ankleR", cuts: [bridgeLow, bridgeTop] },
  "single-leg-bridge": {
    anchor: "ankleR",
    cuts: [
      { ...bridgeLow, th: [bridgeDown.th![0], 125], sh: [bridgeDown.sh![0], 125], ft: [0, 120] },
      { ...bridgeTop, th: [bridgeTop.th![0], 124], sh: [bridgeTop.sh![0], 124], ft: [0, 118] },
    ],
  },
  clamshell: {
    anchor: "pelvis",
    marks: [{ at: "kneeR", kind: "up", dx: 8, dy: 12, len: 16 }],
    props: [{ kind: "band", at: "thigh" }],
    // 옆으로 누움(12/12 고침): 아래 어깨 · 옆구리가 매트에, 아래 팔은 머리 밑 베개 · 위 손은 가슴 앞 바닥을 짚음.
    // 엉덩이 55° · 무릎 95° 굽혀 무릎은 앞, 발은 몸과 한 줄로 붙임. 밴드는 무릎 위 허벅지. 2컷 = 위 무릎만 열림.
    cuts: [
      { ...sideLie, yaw: 20, th: both(55), sh: both(-40), ft: both(-40), ua: [60, 175], fa: [70, 320], sa: [-30, 7], touch: ["side", "shoulderL"] },
      { ...sideLie, yaw: 20, th: both(55), sh: both(-40), ft: both(-40), ha: [32, 0], hr: [40, 0], ua: [60, 175], fa: [70, 320], sa: [-30, 7], touch: ["side", "shoulderL"] },
    ],
  },
  "side-leg-raise": {
    anchor: "pelvis",
    cuts: [
      { ...sideLie, th: [-90, -60], sh: [-90, -150], ft: [-90, -150], ua: [-87, 90], fa: [-80, 210], touch: ["side", "shoulderL"] },
      { ...sideLie, th: [-96, -60], sh: [-96, -150], ft: [-96, -150], ha: [36, 0], ua: [-87, 90], fa: [-80, 210], touch: ["side", "shoulderL"] },
    ],
  },
  "band-walk": {
    anchor: "ankleL",
    marks: [{ at: "ankleR", kind: "left", dx: -16, dy: -4, len: 20, cuts: [0, 1] }],
    props: [{ kind: "band", at: "knee" }],
    cuts: [
      { yaw: 90, pel: 22, tor: 26, th: both(40), sh: both(-16), ft: both(0), ha: both(8), fr: both(8), ua: both(30), fa: both(110), touch: FEET },
      { yaw: 90, pel: 22, tor: 26, th: both(40), sh: both(-16), ft: both(0), ha: both(18), fr: both(18), ua: both(30), fa: both(110), touch: FEET },
    ],
  },
  "hip-thrust": {
    anchor: "ankleR",
    props: [{ kind: "bench", under: "back", h: 40 }, { kind: "dumbbell" }],
    cuts: [
      { pel: -31.5, tor: -41.5, head: -30, ...legs([54, -14], [54, -14]), ft: both(0), ua: both(40), fa: both(100), touch: ["heelR", "toeR"] },
      { pel: -85, tor: -85, head: -60, ...legs([42, -40], [42, -40]), ft: both(0), ua: both(70), fa: both(130), touch: ["heelR", "toeR"] },
    ],
  },
  rdl: {
    props: [{ kind: "dumbbell" }],
    cuts: [
      { ...STAND, ua: both(0), fa: both(4) },
      { ...STAND, ...hinge },
    ],
  },
  "bulgarian-split-squat": {
    anchor: "ankleR",
    props: [{ kind: "bench", under: "footL", h: 42 }, { kind: "dumbbell" }],
    cuts: [
      { yaw: 15, tor: 4, th: [31, -34], sh: [0.5, -114], ft: [0, -140], ua: both(0), fa: both(4), touch: ["heelR", "toeR"] },
      { yaw: 15, pel: 14, tor: 16, ...legs([30, -46], [-54, -6]), ft: [0, -150], ua: both(0), fa: both(4), touch: ["heelR", "toeR"] },
    ],
  },
  "calf-raise": { props: [{ kind: "wall" }], marks: [{ at: "heelR", kind: "up", dx: -9, dy: 10, len: 16 }], cuts: [{ ...STAND, tor: 4, ua: both(70), fa: both(80) }, { ...STAND, tor: 4, ft: both(-42), ua: both(70), fa: both(80), touch: ["toeR", "toeL"] }] },
  "single-calf-raise": {
    props: [{ kind: "wall" }],
    marks: [{ at: "heelR", kind: "up", dx: -9, dy: 10, len: 16 }],
    cuts: [
      { yaw: 18, tor: 4, th: [0, -4], sh: [0, -76], ft: [0, -90], ua: both(70), fa: both(80), touch: ["heelR", "toeR"] },
      { yaw: 18, tor: 4, th: [0, -4], sh: [0, -76], ft: [-44, -90], ua: both(70), fa: both(80), touch: ["toeR"] },
    ],
  },
  "bent-knee-calf-raise": {
    marks: [{ at: "heelR", kind: "up", dx: -9, dy: 10, len: 16 }],
    cuts: [
      { ...STAND, pel: 10, tor: 12, th: both(26), sh: both(-12), ft: both(0), ua: both(-8), fa: both(60) },
      { ...STAND, pel: 10, tor: 12, th: both(26), sh: both(-12), ft: both(-40), ua: both(-8), fa: both(60), touch: ["toeR", "toeL"] },
    ],
  },
  "toe-raise": { marks: [{ at: "toeR", kind: "up", dx: 4, dy: 12, len: 16 }], cuts: [{ ...STAND }, { ...STAND, tor: -2, ft: both(34), touch: ["heelR", "heelL"] }] },
  "single-leg-balance": {
    anchor: "ankleR",
    cuts: [
      { yaw: 22, th: [6, 30], sh: [-2, -40], ft: [0, -50], ua: both(-4), fa: both(6), touch: ["heelR", "toeR"] },
      { yaw: 22, ...swingArms, th: [8, 70], sh: [0, -16], ft: [0, -30], touch: ["heelR", "toeR"] },
    ],
  },
  plank: {
    anchor: "elbowR",
    cuts: [
      { ...plank, pel: 72, tor: 72, head: 76, th: both(-72), sh: both(-92), ft: both(-178), touch: ["kneeR", "elbowR"] },
      plank,
    ],
  },
  "side-plank": {
    anchor: "ankleR",
    cuts: [
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, bend: -39, th: both(90), ft: both(90), sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["side", "elbowR"] },
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, tilt: 14, th: both(90), ft: both(90), sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["elbowR"] },
    ],
  },
  "dead-bug": {
    anchor: "pelvis",
    cuts: [
      { ...supine, th: both(180), sh: both(90), ft: both(90), ua: both(180), fa: both(180), touch: ["back"] },
      { ...supine, th: [180, 100], sh: [90, 100], ft: [90, 100], ua: [262, 180], fa: [262, 180], touch: ["back"] },
    ],
  },
  "bird-dog": {
    anchor: "kneeR",
    cuts: [quad, { ...quad, th: [0, -90], sh: [-90, -90], ft: [-175, -90], ua: [92, 0], fa: [92, 0], touch: ["kneeR", "handL"] }],
  },

  "calf-stretch": {
    anchor: "ankleR",
    marks: [{ at: "neck", kind: "right", dx: -26, dy: 4, len: 18 }],
    props: [{ kind: "wall" }],
    cuts: [
      { yaw: 12, pel: 10, tor: 14, th: [14.3, -12.5], sh: [10.5, -12.5], ft: [0, 0], ua: both(76), fa: both(84), touch: ["heelR", "heelL", "toeL"] },
      { yaw: 12, pel: 22, tor: 24, th: [35.8, -9.7], sh: [-3.5, -34.3], ft: [0, 0], ua: both(66), fa: both(80), touch: ["heelR", "heelL", "toeL"] },
    ],
  },
  "soleus-stretch": {
    anchor: "ankleR",
    props: [{ kind: "wall" }],
    cuts: [
      { yaw: 12, pel: 8, tor: 10, ...legs([16, -82], [-26, -80]), ft: [0, 0], ua: both(76), fa: both(84), touch: ["heelR", "heelL", "toeL"] },
      { yaw: 12, pel: 8, tor: 10, ...legs([26, -62], [-18, -60]), ft: [0, 0], ua: both(76), fa: both(84), touch: ["heelR", "heelL", "toeL"] },
    ],
  },
  "quad-stretch": {
    anchor: "ankleL",
    cuts: [
      { yaw: 22, th: [-2, 0], sh: [-96, 0], ft: [-116, 0], ua: [-30, 4], fa: [-12, 12], sa: [7, 50], touch: ["heelL", "toeL"] },
      { yaw: 22, th: [-4, 0], sh: [-146, 0], ft: [-170, 0], ua: [-32, 4], fa: [-16, 12], sa: [7, 50], touch: ["heelL", "toeL"] },
    ],
  },
  "hamstring-stretch": {
    anchor: "pelvis",
    cuts: [
      { ...supine, th: [150, 90], sh: [70, 90], ft: [80, 90], ua: both(120), fa: both(150), touch: ["back"] },
      { ...supine, th: [172, 90], sh: [172, 90], ft: [175, 90], ua: both(112), fa: both(140), touch: ["back"] },
    ],
  },
  "hip-flexor-stretch": {
    anchor: "kneeL",
    cuts: [
      kneelHalf,
      { ...kneelHalf, th: [ik(50, -36)[0], -18], sh: [ik(50, -36)[1], -88], ft: [0, -178], ua: [180, 0], fa: [180, 6], tor: -6, touch: ["heelR", "kneeL"] },
    ],
  },
  "figure-four": {
    anchor: "pelvis",
    cuts: [
      { ...supine, th: [150, 144], sh: [60, 34], ft: [70, 34], hr: [60, 0], touch: ["back", "heelL"] },
      { ...supine, th: [176, 176], sh: [80, 80], ft: [90, 90], hr: [60, 0], ua: both(128), fa: both(158), touch: ["back"] },
    ],
  },
  pigeon: {
    anchor: "pelvis",
    cuts: [
      // 앞다리: 허벅지 앞 · 정강이는 몸 앞을 가로질러 바닥에. 뒷다리: 뒤로 곧게. 1컷 상체 세움 · 2컷 앞으로 숙임.
      { yaw: -40, pel: 4, tor: 0, head: 0, th: [70, -80], sh: [-20, -80], ft: [-10, -172], hr: [85, 0], ua: both(10), fa: both(20), touch: [] },
      { yaw: -40, pel: 60, tor: 96, head: 100, th: [70, -80], sh: [-20, -80], ft: [-10, -172], hr: [85, 0], ua: both(73.5), fa: both(73.5), touch: [] },
    ],
  },

  butterfly: {
    anchor: "pelvis",
    marks: [{ at: "kneeR", kind: "down", dx: 6, dy: 16, len: 14 }],
    cuts: [
      { yaw: 84, pel: -8, tor: -4, head: 0, th: both(146.8), sh: both(6.8), ft: both(-14), ha: both(55), hr: both(30), ua: both(30), fa: both(50), touch: ["seat"] },
      { yaw: 84, pel: 10, tor: 52, head: 60, th: both(146.3), sh: both(6.3), ft: both(-14), ha: both(60), hr: both(30), ua: both(50), fa: both(60), touch: ["seat"] },
    ],
  },

  "adductor-stretch": {
    anchor: "pelvis",
    cuts: [
      { yaw: 90, ha: both(28), fr: both(28), ua: both(20), fa: both(90), touch: FEET },
      { yaw: 90, pel: 24, tor: 22, th: [60, 0], sh: [-16, 0], ft: [-5.2, 0], ha: [30, 46], fr: [30, 46], ua: both(40), fa: both(100), touch: FEET },
    ],
  },
  "side-bend-stretch": {
    anchor: "pelvis",
    cuts: [
      { yaw: 90, ha: both(6), sa: [172, 10], ua: both(0), fa: [0, 10], touch: FEET },
      { yaw: 90, ha: both(6), bend: -28, sa: [172, 10], ua: both(0), fa: [0, 10], touch: FEET },
    ],
  },
  "childs-pose": {
    anchor: "kneeR",
    cuts: [
      quad,
      { pel: 65, tor: 83, head: 120, th: both(75), sh: both(-90), ft: both(-178), ua: both(68.5), fa: both(68.5), touch: ["kneeR", "handR"] },
    ],
  },
  "cat-cow": {
    anchor: "kneeR",
    cuts: [
      { ...quad, pel: 35, tor: 79, head: 135 },
      { ...quad, pel: 100, tor: 58.5, head: 30 },
    ],
  },
  "supine-twist": {
    anchor: "pelvis",
    marks: [{ at: "kneeR", kind: "down", dx: 10, dy: 8, len: 18 }],
    cuts: [
      { ...supine, ...bridgeDown, ft: both(0), sa: both(90), ua: both(90), fa: both(90), touch: ["back", "heelR"] },
      { ...supine, roll: -72, twist: -72, ...bridgeDown, ft: both(0), sa: both(90), ua: both(90), fa: both(90), touch: [] },
    ],
  },
  "foot-stretch": {
    anchor: "pelvis",
    cuts: [
      { yaw: 20, pel: -8, tor: -2, head: 4, th: [ik(34, -2)[0], 90], sh: [ik(34, -2)[1], 90], ft: [0, 90], ua: both(40), fa: both(70), touch: ["seat", "heelR"] },
      { yaw: 20, pel: 29, tor: 34, head: 40, th: [ik(34, -2)[0], 90], sh: [ik(34, -2)[1], 90], ft: [26, 90], ua: both(56), fa: both(64), touch: ["seat", "heelR"] },
    ],
  },
  "shin-stretch": {
    anchor: "kneeR",
    cuts: [
      { yaw: 15, pel: 0, tor: 0, th: both(0), sh: both(-90), ft: both(-178), ua: both(0), fa: both(6), touch: ["kneeR", "shinR"] },
      { yaw: 15, pel: -10, tor: -6, th: both(60), sh: both(-90), ft: both(-178), ua: both(-30), fa: both(-20), touch: ["kneeR", "shinR"] },
    ],
  },
  "chest-stretch": {
    // 문틀 기둥에 팔 90-90(위팔 옆으로 · 아래팔 위로), 2컷은 팔은 그대로 몸만 반대로 돌림.
    anchor: "elbowR",
    marks: [{ at: "neck", kind: "right", dx: 22, dy: 10, len: 18 }],
    props: [{ kind: "post", at: "elbowR" }],
    cuts: [
      { ...STAND, yaw: 60, sa: [90, 7], sr: [90, 0], ua: [0, 0], fa: [90, 10] },
      { ...STAND, yaw: 60, twist: -30, sa: [90, 7], sr: [90, 0], ua: [-8, 0], fa: [90, 10] },
    ],
  },
  "roll-calf": {
    anchor: "roller",
    rollT: [0.3, 0.8],
    marks: [{ at: "roller", kind: "lr", dy: 30, len: 26, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "shinR" }],
    cuts: [
      { pel: -40, tor: -40, head: -20, th: both(90), sh: both(90), ft: both(100), ua: both(-30), fa: both(-30), touch: ["handR"] },
      { pel: -40, tor: -40, head: -20, th: both(88), sh: both(88), ft: both(100), ua: both(-24), fa: both(-24), touch: ["handR"] },
    ],
  },
  "roll-quad": {
    anchor: "roller",
    rollT: [0.2, 0.75],
    marks: [{ at: "roller", kind: "lr", dy: 30, len: 26, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "thighR", t: 0.4 }],
    cuts: [
      { ...plank, pel: 92, tor: 80, th: both(-92), sh: both(-92), ft: both(-170), touch: ["elbowR"] },
      { ...plank, pel: 92, tor: 80, th: both(-92), sh: both(-92), ft: both(-170), touch: ["elbowR"] },
    ],
  },
  "roll-hams": {
    anchor: "roller",
    rollT: [0.25, 0.8],
    marks: [{ at: "roller", kind: "lr", dy: 30, len: 26, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "thighR", t: 0.6 }],
    cuts: [
      { pel: -40, tor: -40, head: -20, th: both(88), sh: both(88), ft: both(100), ua: both(-22.2), fa: both(-22.2), touch: ["handR"] },
      { pel: -40, tor: -40, head: -20, th: both(88), sh: both(88), ft: both(100), ua: both(-26), fa: both(-26), touch: ["handR"] },
    ],
  },
  "roll-glute": {
    anchor: "roller",
    marks: [{ at: "roller", kind: "lr", dy: 0, len: 26, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "seat" }],
    cuts: [
      { pel: -48, tor: -48, head: -24, th: [131.9, 121.1], sh: [17.6, 6.9], ft: both(0), hr: [60, 0], ua: both(-25), fa: both(-25), touch: ["heelL", "handR"] },
      { pel: -52, tor: -52, head: -26, th: [132.3, 120.5], sh: [20.8, 9.1], ft: both(0), hr: [60, 0], ua: both(-30), fa: both(-30), touch: ["heelL", "handR"] },
    ],
  },
  "roll-adductor": {
    anchor: "roller",
    rollT: [0.3, 0.8],
    marks: [{ at: "roller", kind: "lr", dy: 32, len: 26, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "thighR", t: 0.55 }],
    cuts: [
      { yaw: 50, pel: 74, tor: 86.8, head: 84, th: [-74, -74], sh: [-164, -74], ft: [-164, -154], ha: [64, 0], hr: [90, 0], ua: both(0), fa: both(90), touch: ["elbowR", "toeL"] },
      { yaw: 50, pel: 73, tor: 89.8, head: 86, th: [-73, -73], sh: [-163, -73], ft: [-163, -153], ha: [72, 0], hr: [90, 0], ua: both(0), fa: both(90), touch: ["elbowR", "toeL"] },
    ],
  },

  "roll-upper-back": {
    anchor: "ankleR",
    marks: [{ at: "roller", kind: "lr", dy: 0, len: 30, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "back" }],
    cuts: [
      { ...supine, pel: -110, tor: -96, head: -70, ...legs([46, -26], [46, -26]), ft: both(0), ua: both(200), fa: both(330), touch: ["heelR", "toeR"] },
      { ...supine, pel: -120, tor: -100, head: -74, ...legs([42, -34], [42, -34]), ft: both(0), ua: both(200), fa: both(330), touch: ["heelR", "toeR"] },
    ],
  },
  "roll-lats": {
    anchor: "roller",
    props: [{ kind: "roller", under: "side" }],
    marks: [{ at: "roller", kind: "lr", dy: 0, len: 30, cuts: [0, 1] }],
    cuts: [
      { pel: -90, tor: -90, head: -90, roll: 90, th: both(90), ft: both(90), sa: [170, 0], ua: [90, 88], fa: [90, 98], touch: [] },
      { pel: -90, tor: -90, head: -90, roll: 90, th: [90, 130], sh: [90, 60], ft: [90, 60], sa: [170, 0], ua: [90, 88], fa: [90, 98], touch: [] },
    ],
  },

  "roll-foot": {
    anchor: "ankleL",
    rollT: [0.95, 0.05],
    marks: [{ at: "roller", kind: "lr", dy: 30, len: 24, cuts: [0, 1] }],
    props: [{ kind: "roller", under: "footR" }, { kind: "wall" }],
    cuts: [
      { ...STAND, th: [49.8, 0], sh: [-6.2, 0], ft: [0, 0], ua: both(72), fa: both(80), touch: ["heelL", "toeL"] },
      { ...STAND, th: [58, 0], sh: [6, 0], ft: [0, 0], ua: both(72), fa: both(80), touch: ["heelL", "toeL"] },
    ],
  },

  // ── ㉑ 새 동작(21-F1) — 준비 · 드릴 ──
  "arm-circle": {
    marks: [{ at: "handR", kind: "spin", dx: 0, dy: 0, len: 30, cuts: [0, 1] }],
    cuts: [{ ...STAND, yaw: 60, sa: both(66), ua: both(60), fa: both(60) }, { ...STAND, yaw: 60, sa: both(66), ua: both(-55), fa: both(-55) }],
  },
  "torso-twist": {
    anchor: "pelvis",
    cuts: [
      { yaw: 75, ...SOFT, ha: both(8), fr: both(8), twist: 45, sa: both(30), ua: both(20), fa: both(70), touch: FEET },
      { yaw: 75, ...SOFT, ha: both(8), fr: both(8), twist: -45, sa: both(30), ua: both(20), fa: both(70), touch: FEET },
    ],
  },
  "knee-hug": {
    anchor: "ankleL",
    cuts: [
      { yaw: 18, th: [62, 0], sh: [-16, 0], ft: [0, 0], ua: both(30), fa: both(60), touch: ["heelL", "toeL"] },
      { yaw: 18, tor: -3, th: [124, -2], sh: [-6, -2], ft: [-24, 0], ua: both(15), fa: both(85), touch: ["heelL", "toeL"] },
    ],
  },
  "quad-pull": {
    anchor: "ankleL",
    cuts: [
      { yaw: 22, th: [-12, 0], sh: [-44, 0], ft: [-62, 0], ua: [12, -12], fa: [24, 0], touch: ["toeR", "heelL", "toeL"] },
      { yaw: 22, th: [-4, 0], sh: [-146, 0], ft: [-170, 0], ua: [-32, 165], fa: [-16, 170], sa: [7, 14], touch: ["heelL", "toeL"] },
    ],
  },
  "toy-soldier": {
    anchor: "ankleL",
    cuts: [
      { ...STAND, ua: both(88), fa: both(90) },
      { yaw: 18, th: [80, -2], sh: [80, -2], ft: [68, 0], ua: both(88), fa: both(90), touch: ["heelL", "toeL"] },
    ],
  },
  "side-shuffle": {
    anchor: "pelvis",
    marks: [{ at: "ankleL", kind: "left", dx: -26, dy: 6, len: 22, cuts: [0, 1] }],
    cuts: [
      { yaw: 90, pel: 14, tor: 16, th: both(32), sh: both(-12), ft: both(0), ha: both(18), fr: both(18), ua: both(30), fa: both(100), touch: FEET },
      { yaw: 90, pel: 14, tor: 16, th: both(32), sh: both(-12), ft: both(0), ha: both(4), fr: both(4), ua: both(30), fa: both(100), touch: FEET },
    ],
  },
  "calf-pump": {
    marks: [{ at: "heelR", kind: "up", dx: -9, dy: 10, len: 16, cuts: [0] }, { at: "heelL", kind: "up", dx: -9, dy: 10, len: 16, cuts: [1] }],
    cuts: [
      { ...STAND, th: [22, 0], sh: [-22, 0], ft: [-24, 0], ua: [8, -8], fa: [20, 4], touch: ["toeR", "heelL", "toeL"] },
      { ...STAND, th: [0, 22], sh: [0, -22], ft: [0, -24], ua: [-8, 8], fa: [4, 20], touch: ["toeL", "heelR", "toeR"] },
    ],
  },
  "leg-cradle": {
    anchor: "ankleL",
    cuts: [
      { yaw: 70, th: [60, 0], sh: [-20, 0], ft: [0, 0], hr: [30, 0], ha: [10, 0], ua: both(20), fa: both(60), touch: ["heelL", "toeL"] },
      { yaw: 70, th: [88, -2], sh: [0, -2], ft: [10, 0], hr: [75, 0], ha: [25, 0], ua: [30, 35], fa: [80, 95], sa: [20, -10], touch: ["heelL", "toeL"] },
    ],
  },
  "lunge-reach": {
    anchor: "ballL",
    cuts: [{ ...lunge2, yaw: 18, ua: both(-6), fa: both(6) }, { ...lunge2, yaw: 18, tor: -8, head: -4, ua: [-6, 172], fa: [6, 176] }],
  },
  "step-jack": {
    anchor: "pelvis",
    cuts: [{ yaw: 90, touch: FEET }, { yaw: 90, ha: both(14), fr: both(14), sa: both(165), ua: both(0), fa: both(0), touch: FEET }],
  },
  "slow-walk": brisk,
  "fast-feet": {
    anchor: "pelvis",
    cuts: [
      { yaw: 30, pel: 12, tor: 16, th: [44, 14], sh: [0, -14], ft: [-10, -25], ...runArms(-30, 40, false), touch: ["ballL"] },
      { yaw: 30, pel: 12, tor: 16, th: [14, 44], sh: [-14, 0], ft: [-25, -10], ...runArms(-30, 40, true), touch: ["ballR"] },
    ],
  },

  // ── ㉑ 새 동작 — 근력 · 서서 맨몸 ──
  "reverse-lunge": {
    anchor: "ankleL",
    cuts: [{ ...STAND, ...CHEST }, { ...mirror(lunge2), yaw: 18, ...CHEST }],
  },
  "side-lunge": {
    anchor: "pelvis",
    cuts: [
      { yaw: 90, ha: both(28), fr: both(28), ...CHEST, touch: FEET },
      { yaw: 90, pel: 30, tor: 32, th: [50, 0], sh: [-30, 0], ft: [-5, 0], ha: [28, 44], fr: [28, 44], ...CHEST, ...lean(32, CHEST.ua, CHEST.fa), touch: FEET },
    ],
  },
  "split-squat": { anchor: "ankleR", cuts: [{ ...lunge1, yaw: 25, ...HIPS }, { ...lunge2, yaw: 25, ...HIPS }] },
  "good-morning": {
    cuts: [
      { ...STAND, ...SOFT, ...CHEST },
      { ...STAND, pel: 68, tor: 72, head: 62, th: both(12), sh: both(-8), ft: both(0), ...CHEST, ...lean(72, CHEST.ua, CHEST.fa) },
    ],
  },
  "standing-abduction": {
    anchor: "ankleL",
    cuts: [{ yaw: 90, ...HIPS, touch: FEET }, { yaw: 90, ...HIPS, ha: [34, 0], touch: ["heelL", "toeL"] }],
  },
  "standing-kickback": {
    anchor: "ankleL",
    props: [{ kind: "wall" }],
    cuts: [
      { yaw: 12, pel: 8, tor: 12, ft: both(0), ua: both(68), fa: both(78), touch: FEET },
      { yaw: 12, pel: 14, tor: 18, th: [-34, 2], sh: [-38, 2], ft: [-60, 0], ua: both(66), fa: both(76), touch: ["heelL", "toeL"] },
    ],
  },
  "single-leg-rdl": {
    anchor: "ankleL",
    cuts: [
      { yaw: 15, th: [-6, 4], sh: [-60, -2], ft: [-70, 0], ua: both(0), fa: both(4), touch: ["heelL", "toeL"] },
      { yaw: 15, pel: 80, tor: 82, head: 72, th: [-84, 10], sh: [-84, -6], ft: [-90, 0], ua: both(0), fa: both(4), touch: ["heelL", "toeL"] },
    ],
  },
  "hip-hike": {
    anchor: "ankleL",
    marks: [{ at: "hipR", kind: "ud", dx: 0, dy: 16, len: 18, cuts: [0, 1] }],
    cuts: [
      // 골반 기울기 = 몸 전체 굴림(roll) + 디딘 다리 · 몸통을 거꾸로 세움(ha · bend). 든 다리는 무릎을 살짝 굽혀 바닥에서 띄움.
      { yaw: 90, roll: 18, bend: -18, ha: [18, -18], th: [20, 0], sh: [-26, 0], ft: [0, 0], ...HIPS, touch: ["heelL", "toeL"] },
      { yaw: 90, roll: -18, bend: 18, ha: [-18, 18], th: [20, 0], sh: [-26, 0], ft: [0, 0], ...HIPS, touch: ["heelL", "toeL"] },
    ],
  },
  "standing-knee-elbow": {
    anchor: "ankleL",
    cuts: [
      { yaw: 50, ...HEAD, touch: FEET },
      { yaw: 50, tor: 22, twist: -30, th: [100, 0], sh: [10, 0], ft: [20, 0], ...lean(22, HEAD.ua, HEAD.fa), sa: HEAD.sa, sr: HEAD.sr, touch: ["heelL", "toeL"] },
    ],
  },
  "knee-drive-hold": {
    anchor: "ankleL",
    cuts: [{ ...STAND }, { yaw: 18, th: [92, 0], sh: [2, 0], ft: [10, 0], ...runArms(-30, 60, false), touch: ["heelL", "toeL"] }],
  },
  "standing-side-crunch": {
    anchor: "ankleL",
    cuts: [
      { yaw: 90, sa: [75, 45], ua: [20, 0], fa: [165, 110], sr: [70, -90], touch: FEET },
      { yaw: 90, bend: 22, th: [70, 0], sh: [-10, 0], ft: [0, 0], ha: [45, 0], hr: [20, 0], sa: [75, 45], ua: [20, 0], fa: [165, 110], sr: [70, -90], touch: ["heelL", "toeL"] },
    ],
  },
  "standing-wood-chop": {
    anchor: "pelvis",
    cuts: [
      { yaw: 70, twist: 35, ha: both(8), fr: both(8), ua: both(150), fa: both(152), sa: [-25, 45], touch: FEET },
      { yaw: 70, twist: -35, pel: 16, tor: 30, th: both(40), sh: both(-14), ft: both(0), ha: both(8), fr: both(8), ua: both(30), fa: both(32), sa: [40, -25], touch: FEET },
    ],
  },
  "arm-swing": (() => {
    const c: PoseSpec = { yaw: 12, ...SOFT, ...runArms(-45, 55, true), touch: FEET };
    return { cuts: [c, mirror(c)] };
  })(),
  "ytw-raise": {
    cuts: [
      { yaw: 40, pel: 55, tor: 58, head: 46, th: both(22), sh: both(-10), ft: both(0), ...lean(58, both(170), both(172)), sa: both(30), touch: FEET },
      { yaw: 40, pel: 55, tor: 58, head: 46, th: both(22), sh: both(-10), ft: both(0), ...lean(58, both(0), both(0)), sa: both(90), touch: FEET },
    ],
  },
  "w-pull": {
    cuts: [{ ...STAND, yaw: 80, sa: both(168), ua: both(0), fa: both(0) }, { ...STAND, yaw: 80, ...WARMS }],
  },
  "palm-press": {
    cuts: [{ ...STAND, yaw: 55 }, { ...STAND, yaw: 55, sa: both(70), ua: both(20), fa: both(115), sr: both(-85) }],
  },
  "short-foot": {
    marks: [{ at: "arch", kind: "up", dx: 0, dy: 26, len: 26, cuts: [1] }],
    foot: [{ arch: 10, draw: 0, big: 0, rest: 0 }, { arch: 24, draw: 6, big: 0, rest: 0 }],
    cuts: [{ ...STAND }, { ...STAND }],
  },
  "toe-yoga": {
    marks: [{ at: "big", kind: "up", dx: -12, dy: 18, len: 26, cuts: [0] }, { at: "toe3", kind: "up", dx: -10, dy: 22, len: 26, cuts: [1] }],
    foot: [{ arch: 12, draw: 0, big: 40, rest: 0 }, { arch: 12, draw: 0, big: 0, rest: 38 }],
    cuts: [{ ...STAND }, { ...STAND }],
  },
  "heel-toe-walk": {
    anchor: "pelvis",
    cuts: [
      { ...STAND, th: [10, -6], sh: [10, -6], ft: [-40, -46], ua: [-15, 15], fa: [0, 25], touch: ["toeR", "toeL"] },
      { ...STAND, th: [8, -6], sh: [8, -6], ft: [36, 30], ua: [15, -15], fa: [25, 0], touch: ["heelR", "heelL"] },
    ],
  },
  pogo: {
    anchor: "pelvis",
    marks: [{ at: "ankleR", kind: "ud", dx: 14, dy: 4, len: 18, cuts: [1] }],
    cuts: [
      { yaw: 18, th: both(8), sh: both(-6), ft: both(-28), ua: both(-10), fa: both(40), touch: ["ballR", "ballL"] },
      { yaw: 18, th: both(4), sh: both(-2), ft: both(-45), ua: both(-14), fa: both(36), air: 10, touch: [] },
    ],
  },

  // ── ㉑ 새 동작 — 근력 · 서서 밴드(코랄 고리 밴드) ──
  "monster-walk": (() => {
    const c: PoseSpec = { yaw: 35, pel: 18, tor: 22, th: [44, 6], sh: [-4, -42], ft: both(0), ha: both(14), fr: both(14), ua: both(30), fa: both(100), touch: FEET };
    return { anchor: "pelvis", props: [{ kind: "band", at: "knee" }], cuts: [c, mirror(c)] } satisfies FigureSpec;
  })(),
  "band-standing-abduction": {
    anchor: "ankleL",
    props: [{ kind: "band", at: "ankle" }],
    cuts: [{ yaw: 90, ...HIPS, touch: FEET }, { yaw: 90, ...HIPS, ha: [30, 0], touch: ["heelL", "toeL"] }],
  },
  "band-kickback": {
    anchor: "ankleL",
    props: [{ kind: "band", at: "ankle" }, { kind: "wall" }],
    cuts: [
      { yaw: 12, pel: 8, tor: 12, ft: both(0), ua: both(68), fa: both(78), touch: FEET },
      { yaw: 12, pel: 12, tor: 16, th: [-28, 2], sh: [-30, 2], ft: [-50, 0], ua: both(66), fa: both(76), touch: ["heelL", "toeL"] },
    ],
  },
  "band-knee-drive": {
    anchor: "ankleL",
    props: [{ kind: "band", at: "foot" }],
    cuts: [{ ...STAND, ...HIPS }, { yaw: 18, ...HIPS, th: [92, 0], sh: [0, 0], ft: [5, 0], touch: ["heelL", "toeL"] }],
  },
  "band-squat": {
    props: [{ kind: "band", at: "thigh" }],
    cuts: [
      { ...STAND, yaw: 35, ha: both(6), fr: both(6), ua: both(80), fa: both(86) },
      { ...STAND, yaw: 35, ...squatLow, ha: both(14), fr: both(14), ua: both(92), fa: both(95) },
    ],
  },
  "band-hamstring-curl": {
    anchor: "ankleL",
    props: [{ kind: "band", at: "ankle" }, { kind: "wall" }],
    cuts: [
      { yaw: 12, pel: 6, tor: 8, ua: both(72), fa: both(82), touch: FEET },
      { yaw: 12, pel: 6, tor: 8, th: [-2, 0], sh: [-115, 0], ft: [-135, 0], ua: both(72), fa: both(82), touch: ["heelL", "toeL"] },
    ],
  },
  "band-overhead-march": (() => {
    const c: PoseSpec = { yaw: 35, th: [90, 0], sh: [0, 0], ft: [8, 0], sa: both(150), ua: both(0), fa: both(0), touch: ["heelL", "toeL"] };
    return { anchor: "pelvis", props: [{ kind: "band", at: "hand" }], cuts: [c, mirror(c)] } satisfies FigureSpec;
  })(),
  "band-pull-apart": {
    props: [{ kind: "band", at: "hand" }],
    cuts: [{ ...STAND, yaw: 55, ua: both(90), fa: both(90), sa: both(12) }, { ...STAND, yaw: 55, ua: both(0), fa: both(0), sa: both(90) }],
  },
  "band-pull-down": {
    props: [{ kind: "band", at: "hand" }],
    cuts: [{ ...STAND, yaw: 80, sa: both(150), ua: both(0), fa: both(0) }, { ...STAND, yaw: 80, ...WARMS }],
  },
  "band-external-rotation": {
    props: [{ kind: "band", at: "hand" }],
    cuts: [{ ...STAND, yaw: 75, ua: both(0), fa: both(90), sr: both(-10) }, { ...STAND, yaw: 75, ua: both(0), fa: both(90), sr: both(55) }],
  },
  "band-row": {
    props: [{ kind: "band", at: "hand" }],
    cuts: [
      { ...STAND, yaw: 25, ua: both(90), fa: both(90), sa: both(8) },
      { ...STAND, yaw: 25, ua: [-40, 90], fa: [92, 90], sa: [20, 8] },
    ],
  },

  // ── ㉑ 새 동작 — 근력 · 바닥 ──
  "fire-hydrant": { anchor: "kneeL", cuts: [{ ...quad, yaw: -45, touch: ["kneeR", "kneeL", "handR"] }, { ...quad, yaw: -45, ha: [60, 0], touch: ["kneeL", "handR"] }] },
  "donkey-kick": { anchor: "kneeL", cuts: [{ ...quad, yaw: 10 }, { ...quad, yaw: 10, th: [-88, 0], sh: [-178, -90], ft: [-178, -175], touch: ["kneeL", "handR"] }] },
  "bridge-march": {
    anchor: "ankleL",
    cuts: [
      { ...bridgeTop, touch: ["back", "head", "elbowR", "heelL", "toeL"] },
      { ...bridgeTop, th: [122, bridgeTop.th![1]], sh: [36, bridgeTop.sh![1]], ft: [36, 0], touch: ["back", "head", "elbowR", "heelL", "toeL"] },
    ],
  },
  "side-plank-abduction": {
    anchor: "ankleR",
    cuts: [
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, tilt: 14, th: both(90), ft: both(90), sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["elbowR"] },
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, tilt: 14, th: both(90), ft: both(90), ha: [0, 34], sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["elbowR"] },
    ],
  },
  "hamstring-walkout": {
    anchor: "neck",
    cuts: [
      { ...bridgeTop },
      { ...bridgeTop, pel: -110, tor: -114, head: -80, ...legs([60, -18], [60, -18]), ft: both(20), touch: ["back", "head", "elbowR", "heelR"] },
    ],
  },
  "side-lying-adductor": {
    anchor: "pelvis",
    cuts: [
      { ...sideLie, tilt: -3, th: [-10, -90], sh: [-100, -90], ft: [-100, -90], ha: [-20, 0], ua: [-87, 90], fa: [-80, 210], touch: ["side", "shoulderL"] },
      { ...sideLie, tilt: -3, th: [-10, -90], sh: [-100, -90], ft: [-100, -90], ha: [-20, -22], ua: [-87, 90], fa: [-80, 210], touch: ["side", "shoulderL"] },
    ],
  },
  "bear-hold": {
    anchor: "handR",
    marks: [{ at: "kneeR", kind: "up", dx: 0, dy: -8, len: 14, cuts: [1] }],
    cuts: [{ ...quadToes, touch: ["kneeR", "handR", "toeR"] }, { ...quadToes, pel: 96, tor: 72, head: 78, th: both(24), sh: both(-84), ft: both(-130), touch: ["toeR", "handR"] }],
  },
  "leg-lower": {
    anchor: "pelvis",
    cuts: [
      { ...supine, th: both(180), sh: both(180), ft: both(160), ...bridgeArms, touch: ["back", "elbowR", "handR"] },
      { ...supine, th: [108, 180], sh: [108, 180], ft: [88, 160], ...bridgeArms, touch: ["back", "elbowR", "handR"] },
    ],
  },
  superman: {
    anchor: "pelvis",
    cuts: [prone, { ...prone, tor: 66, head: 62, th: both(-110), sh: both(-110), ft: both(-178), ua: both(96), fa: both(96), touch: ["seat"] }],
  },
  "push-up": {
    anchor: "ballR",
    cuts: [highPlank, { ...highPlank, pel: 80, tor: 80, head: 82, th: both(-80), sh: both(-80), ft: both(-110), ua: both(-70), fa: both(35) }],
  },
  "prone-y": {
    anchor: "pelvis",
    cuts: [
      { ...prone, yaw: 40, ua: both(77), fa: both(83), sa: both(30), touch: ["front", "handR"] },
      { ...prone, yaw: 40, tor: 82, head: 86, ua: both(104), fa: both(104), sa: both(30), touch: ["seat"] },
    ],
  },
  "shoulder-tap": {
    anchor: "ballR",
    cuts: [
      { ...highPlank, yaw: 20, pel: 69, tor: 69, head: 73, th: both(-69), sh: both(-69), ft: both(-105), ha: both(10), fr: both(10) },
      { ...highPlank, yaw: 20, pel: 69, tor: 69, head: 73, th: both(-69), sh: both(-69), ft: both(-105), ha: both(10), fr: both(10), ua: [70, 0], fa: [170, 0], sa: [-30, 7], touch: ["toeR", "handL"] },
    ],
  },
  "band-bridge": {
    anchor: "ankleR",
    props: [{ kind: "band", at: "thigh" }],
    cuts: [{ ...bridgeLow, ha: both(4) }, { ...bridgeTop, ha: both(9) }],
  },
  "band-dead-bug": {
    anchor: "pelvis",
    props: [{ kind: "band", at: "hand" }],
    cuts: [
      { ...supine, yaw: 20, th: both(180), sh: both(90), ft: both(90), ua: both(180), fa: both(180), sa: both(14), touch: ["back"] },
      { ...supine, yaw: 20, th: [100, 180], sh: [100, 90], ft: [80, 90], ua: both(180), fa: both(180), sa: both(14), touch: ["back"] },
    ],
  },
  "pallof-press": {
    // 가슴 높이 기둥에 건 밴드를 옆에 두고 섬: 기둥 ↔ 두 손. 몸이 돌아가지 않게 버팀.
    props: [{ kind: "post", at: "neck", side: -70 }, { kind: "band", at: "post" }],
    cuts: [
      { yaw: 60, ...SOFT, ha: both(8), fr: both(8), ua: both(20), fa: both(150), touch: FEET },
      { yaw: 60, ...SOFT, ha: both(8), fr: both(8), ua: both(86), fa: both(88), touch: FEET },
    ],
  },
  "nordic-curl": {
    anchor: "kneeR",
    cuts: [
      { yaw: 15, th: both(0), sh: both(-90), ft: both(-178), ua: both(0), fa: both(6), touch: ["kneeR", "shinR"] },
      { yaw: 15, pel: 55, tor: 55, head: 50, th: both(55), sh: both(-90), ft: both(-178), ua: both(70), fa: both(80), touch: ["kneeR", "shinR"] },
    ],
  },
  "copenhagen-plank": {
    anchor: "elbowR",
    props: [{ kind: "bench", under: "footL", h: 40 }],
    cuts: [
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, tilt: 2, bend: -36, th: [90, 90], ft: both(90), ha: [-12, 12], sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["side", "elbowR"] },
      { pel: -90, tor: -90, head: -90, roll: 90, yaw: -20, tilt: 6, th: [90, 90], ft: both(90), sa: [90, 0], ua: [90, 88], fa: [180, 98], touch: ["elbowR"] },
    ],
  },

  // ── ㉑ 새 동작 — 마무리 늘이기(서서) ──
  "deep-breath": {
    marks: [{ at: "waist", kind: "right", dx: 14, dy: 0, len: 12, cuts: [1] }],
    cuts: [
      { ...STAND, yaw: 30, tor: 4, head: 6, sa: both(30), ua: both(10), fa: both(100), sr: both(-80) },
      { ...STAND, yaw: 30, tor: -6, head: -6, sa: both(30), ua: both(4), fa: both(94), sr: both(-80) },
    ],
  },
  "standing-hamstring-stretch": {
    anchor: "ankleR",
    cuts: [
      { yaw: 15, ...legs([30, -78], [-8, -82]), ft: [60, 0], ...HIPS, touch: ["heelR", "heelL", "toeL"] },
      { yaw: 15, pel: 48, tor: 52, head: 44, ...legs([38, -60], [2, -62]), ft: [60, 0], ...lean(52, both(40), both(70)), touch: ["heelR", "heelL", "toeL"] },
    ],
  },
  "standing-figure-four": {
    anchor: "ankleL",
    cuts: [
      { yaw: 30, pel: 8, tor: 12, th: [95, 22], sh: [-5, -12], ft: [5, 0], hr: [75, 0], ...lean(12, both(80), both(90)), touch: ["heelL", "toeL"] },
      { yaw: 30, pel: 34, tor: 40, th: [105, 56], sh: [0, -22], ft: [10, 0], hr: [75, 0], ...lean(40, both(90), both(100)), touch: ["heelL", "toeL"] },
    ],
  },
  "standing-hip-flexor-stretch": {
    anchor: "ankleR",
    marks: [{ at: "pelvis", kind: "right", dx: 16, dy: 0, len: 14, cuts: [1] }],
    cuts: [
      { yaw: 18, th: [20.1, -23.5], sh: [20.1, -46.1], ft: [0, -50], ...HIPS, touch: ["heelR", "toeR", "toeL"] },
      { yaw: 18, tor: -4, ...legs([30, -70], [-48, -58]), ft: [0, -55], ...HIPS, touch: ["heelR", "toeR", "toeL"] },
    ],
  },
  "it-band-stretch": {
    anchor: "pelvis",
    cuts: [
      { yaw: 90, ha: [-8, 6], touch: FEET },
      { yaw: 90, ha: [-8, 6], bend: -20, sa: [168, 7], ua: [0, 0], fa: [0, 10], touch: FEET },
    ],
  },
  "forward-fold": {
    cuts: [
      { ...STAND, ...SOFT },
      { ...STAND, pel: 86, tor: 122, head: 150, th: both(14), sh: both(-6), ft: both(0), ua: both(4), fa: both(6) },
    ],
  },
  "wide-fold": {
    anchor: "pelvis",
    cuts: [
      { yaw: 45, ha: both(24), fr: both(24), ...HIPS, touch: FEET },
      { yaw: 45, pel: 80, tor: 100, head: 120, th: both(4), sh: both(4), ft: both(0), ha: both(24), fr: both(24), ua: both(0), fa: both(2), sa: both(14), touch: FEET },
    ],
  },
  "standing-shin-stretch": {
    anchor: "ankleL",
    cuts: [{ ...STAND, ...HIPS }, { yaw: 18, ...HIPS, th: [-16, 6], sh: [-36, -4], ft: [-110, 0], touch: ["toeR", "heelL", "toeL"] }],
  },
  "standing-toe-stretch": {
    anchor: "ankleL",
    cuts: [{ ...STAND, ...HIPS }, { yaw: 18, ...HIPS, th: [-20, 6], sh: [-40, -4], ft: [-55, 0], touch: ["toeR", "heelL", "toeL"] }],
  },
  "chest-opener": {
    cuts: [
      { ...STAND, yaw: 30, ua: both(-20), fa: both(-20), sa: both(4) },
      { ...STAND, yaw: 30, tor: -8, head: -10, ua: both(-55), fa: both(-55), sa: both(4) },
    ],
  },
  "cross-arm-stretch": {
    cuts: [
      { ...STAND, yaw: 75 },
      { ...STAND, yaw: 75, ua: [90, 50], fa: [90, 130], sa: [-80, -30] },
    ],
  },
  "standing-twist": {
    anchor: "pelvis",
    cuts: [
      { yaw: 75, ...SOFT, sa: both(20), ua: both(45), fa: both(120), sr: both(-60), touch: FEET },
      { yaw: 75, ...SOFT, sa: both(20), ua: both(45), fa: both(120), sr: both(-60), twist: -55, touch: FEET },
    ],
  },
  "standing-cat-cow": {
    cuts: [
      { ...STAND, pel: 40, tor: 74, head: 110, th: both(42), sh: both(-18), ft: both(0), ...lean(74, both(70), both(70)) },
      { ...STAND, pel: 40, tor: 40, head: 18, th: both(42), sh: both(-18), ft: both(0), ...lean(40, both(30), both(30)) },
    ],
  },
};
