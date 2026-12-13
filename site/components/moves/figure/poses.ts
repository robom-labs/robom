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
const bridgeUp = legs([40, -33], [40, -33]);
const supine: PoseSpec = { pel: -90, tor: -90, head: -90, ua: both(92), fa: both(92) };
const sideLie: PoseSpec = { pel: 90, tor: 90, head: 90, roll: -90, tilt: -4.2 };
const quad: PoseSpec = { pel: 90, tor: 62, head: 72, th: both(0), sh: both(-90), ft: both(-175), ua: both(0), fa: both(0), touch: ["kneeR", "handR"] };
const plank: PoseSpec = { pel: 84.8, tor: 84.8, head: 80, th: both(-84.8), ft: both(-84.8), ua: both(0), fa: both(90), touch: ["toeR", "elbowR"] };
const hinge = { pel: 70, tor: 74, head: 62, th: both(6), sh: both(-8), ft: both(0), ua: both(0), fa: both(4) } satisfies PoseSpec;

// ── 스트레칭 · 폼롤러 ──
const halfR = ik(42, -41);
const kneelHalf: PoseSpec = { yaw: 15, th: [halfR[0], 0], sh: [halfR[1], -88], ft: [0, -178], touch: ["heelR", "kneeL"] };

export const FIGURES: Record<string, FigureSpec> = {
  "brisk-walk": { anchor: "pelvis", cuts: [walk1, mirror(walk1)] },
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
  bridge: {
    anchor: "ankleR",
    cuts: [
      { ...supine, ...bridgeDown, ft: both(0), touch: ["back", "heelR", "toeR"] },
      { ...supine, pel: -122, tor: -122, head: -100, ...bridgeUp, ft: both(0), ua: both(90), fa: both(90), touch: ["head", "heelR", "toeR"] },
    ],
  },
  "single-leg-bridge": {
    anchor: "ankleR",
    cuts: [
      { ...supine, th: [bridgeDown.th![0], 125], sh: [bridgeDown.sh![0], 125], ft: [0, 120], touch: ["back", "heelR", "toeR"] },
      { ...supine, pel: -122, tor: -122, head: -100, th: [bridgeUp.th![0], 128], sh: [bridgeUp.sh![0], 128], ft: [0, 122], ua: both(90), fa: both(90), touch: ["head", "heelR", "toeR"] },
    ],
  },
  clamshell: {
    anchor: "pelvis",
    marks: [{ at: "kneeR", kind: "up", dx: 8, dy: 12, len: 16 }],
    props: [{ kind: "band", at: "thigh" }],
    // 엉덩이 60° · 무릎 95° 굽혀 무릎은 앞, 발은 몸과 한 줄로 붙임. 밴드는 무릎 위 허벅지. 2컷 = 위 무릎만 열림.
    cuts: [
      { ...sideLie, yaw: 30, th: both(60), sh: both(-35), ft: both(-35), ua: [-87, 90], fa: [-80, 210], touch: ["side"] },
      { ...sideLie, yaw: 30, th: both(60), sh: both(-35), ft: both(-35), ha: [30, 0], hr: [40, 0], ua: [-87, 90], fa: [-80, 210], touch: ["side"] },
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
};
