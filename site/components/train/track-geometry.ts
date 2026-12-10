// 트랙 그림(⑯-4)의 계산만 모은 곳 — 화면 없이 시험할 수 있게 TrackArt.tsx 와 나눴다.
// 훈련 하나 = 트랙 한 바퀴. 출발선(아래 가운데)에서 시계 반대 방향(화면에서 아래 → 오른쪽 → 위 → 왼쪽)으로 돌아 다시 출발선 = 도착.
// 구간 = 트랙 위 색 띠: 길이 = 시간 비율 · 색 = 훈련 색(--t-*) · 강도 = 줄 수(가볍게 1줄 · 보통 2줄 · 세게 3줄) + 구간 번호.
import { flatten, type Effort, type FlatStep, type PaceOf, type Step, type StepKind } from "@/lib/plan-engine/steps";

/** 400m 트랙 1레인 모양(m): 직선 84.39 · 곡선 반지름 36.5. */
export const STRAIGHT = 84.39;
export const RADIUS = 36.5;

export type Pt = { x: number; y: number; /** 달리는 방향(라디안, 화면 기준) */ a: number };

/** 구간 종류 → 훈련 색 이름(styles/tokens.css 의 --t-<이름>). 색만으로 나누지 않고 줄 수 · 번호를 같이 쓴다. */
export const KIND_TONE: Record<StepKind, "easy" | "lsd" | "tempo" | "interval" | "race" | "rest"> = {
  warmup: "rest",
  cooldown: "rest",
  jog: "rest",
  walk: "rest",
  recovery: "easy",
  easy: "easy",
  long: "lsd",
  marathon: "race",
  race: "race",
  tempo: "tempo",
  interval: "interval",
  repeat: "interval",
  stride: "interval",
  hill: "interval",
};

/**
 * 바퀴의 t(0~1) 지점. offset = 1레인에서 바깥(+) · 안(−)으로 떨어진 거리(m).
 * 출발 = 아래 직선 가운데(0, r). 화면 y 는 아래가 +. 시계 반대 방향 = 오른쪽으로 출발.
 */
export function pointAt(t: number, offset = 0): Pt {
  const r = RADIUS + offset;
  const half = STRAIGHT / 2;
  const curve = Math.PI * RADIUS;
  const lap = 2 * STRAIGHT + 2 * curve;
  let d = (((t % 1) + 1) % 1) * lap;
  // ① 아래 직선 오른쪽 반
  if (d <= half) return { x: d, y: r, a: 0 };
  d -= half;
  // ② 오른쪽 곡선(아래 → 위)
  if (d <= curve) {
    const th = Math.PI / 2 - (d / curve) * Math.PI;
    return { x: half + r * Math.cos(th), y: r * Math.sin(th), a: th - Math.PI / 2 };
  }
  d -= curve;
  // ③ 위 직선(오른쪽 → 왼쪽)
  if (d <= STRAIGHT) return { x: half - d, y: -r, a: Math.PI };
  d -= STRAIGHT;
  // ④ 왼쪽 곡선(위 → 아래)
  if (d <= curve) {
    const th = -Math.PI / 2 - (d / curve) * Math.PI;
    return { x: -half + r * Math.cos(th), y: r * Math.sin(th), a: th - Math.PI / 2 };
  }
  d -= curve;
  // ⑤ 아래 직선 왼쪽 반(출발선까지)
  return { x: -half + d, y: r, a: 0 };
}

/** 2.5D: 위아래를 눌러 눕힌 트랙(tilt = 세로 비율, 1 = 위에서 본 그대로). */
export const project = (p: Pt, tilt: number): Pt => ({ x: p.x, y: p.y * tilt, a: Math.atan2(Math.sin(p.a) * tilt, Math.cos(p.a)) });

const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

/** t0 → t1 구간의 선(촘촘한 점으로). */
export function arcPath(t0: number, t1: number, offset: number, tilt = 1): string {
  const span = Math.max(0, t1 - t0);
  const count = Math.max(2, Math.ceil(span * 240));
  const parts: string[] = [];
  for (let i = 0; i <= count; i += 1) {
    const p = project(pointAt(t0 + (span * i) / count, offset), tilt);
    parts.push(`${i ? "L" : "M"}${fmt(p.x)} ${fmt(p.y)}`);
  }
  return parts.join("");
}

/** 바퀴 전체 선(트랙 바닥 · 바깥 테두리). */
export const lapPath = (offset: number, tilt = 1) => `${arcPath(0, 1, offset, tilt)}Z`;

export type Piece = {
  t0: number;
  t1: number;
  kind: StepKind;
  tone: (typeof KIND_TONE)[StepKind];
  effort: Effort;
  /** 구간 번호(1부터) = steps[] 의 몇 번째 + 1. */
  no: number;
  rest: boolean;
  build: boolean;
  sec: number;
};

export type Layout = {
  pieces: Piece[];
  /** 구간 번호마다 깃발 자리(그 구간의 처음). */
  marks: { no: number; t: number; tone: Piece["tone"]; effort: Effort }[];
  totalSec: number;
};

/** 펼친 구간 → 바퀴 위 자리. 아주 짧은 구간(20초 스트라이드)도 보이게 가장 짧게 minFrac 을 준다. */
export function layout(steps: readonly Step[], paceOf: PaceOf, minFrac = 0.006): Layout {
  const flat: FlatStep[] = flatten(steps, paceOf).filter((item) => item.sec > 0);
  const totalSec = flat.reduce((sum, item) => sum + item.sec, 0);
  if (!flat.length || totalSec <= 0) return { pieces: [], marks: [], totalSec: 0 };
  // 짧은 구간을 minFrac 로 올리고 나머지를 그만큼 줄인다.
  const raw = flat.map((item) => item.sec / totalSec);
  const small = raw.map((value) => value < minFrac);
  const lifted = small.filter(Boolean).length * minFrac;
  const restSum = raw.reduce((sum, value, i) => (small[i] ? sum : sum + value), 0);
  const scale = restSum > 0 ? Math.max(0, 1 - lifted) / restSum : 0;
  const fracs = raw.map((value, i) => (small[i] ? minFrac : value * scale));
  const norm = fracs.reduce((sum, value) => sum + value, 0);
  const pieces: Piece[] = [];
  const marks: Layout["marks"] = [];
  let at = 0;
  flat.forEach((item, i) => {
    const t0 = at;
    const t1 = at + fracs[i] / norm;
    at = t1;
    const piece: Piece = { t0, t1, kind: item.kind, tone: KIND_TONE[item.kind], effort: item.effort, no: item.group + 1, rest: item.rest, build: item.build, sec: item.sec };
    pieces.push(piece);
    if (!marks.some((mark) => mark.no === piece.no)) marks.push({ no: piece.no, t: t0, tone: piece.tone, effort: piece.effort });
  });
  return { pieces, marks, totalSec };
}

/** 구간 사이 틈(같은 색이 이어져도 나뉘어 보이게). 짧은 구간은 틈도 작게. */
export const gapOf = (piece: Piece) => Math.min(0.0035, (piece.t1 - piece.t0) * 0.22);

/** 강도 → 레인 자리(줄 수). 가볍게 1줄 · 보통 2줄 · 세게 3줄. step = 줄 사이(m). */
export function laneOffsets(effort: Effort, step: number): number[] {
  if (effort === 1) return [0];
  if (effort === 2) return [-step / 2, step / 2];
  return [-step, 0, step];
}

/** 진행(0~1) → 지금 구간 번호(앱 달리는 중). */
export function pieceAt(pieces: readonly Piece[], progress: number) {
  const t = Math.max(0, Math.min(0.999999, progress));
  return pieces.findIndex((piece) => t >= piece.t0 && t < piece.t1);
}

/** 화면 읽기 프로그램용 한 줄(그림 아래 글이 아님 — aria-label 에만). */
export function ariaOf(steps: readonly Step[], names: Record<StepKind, string>): string {
  return steps
    .map((step) => {
      const size = step.m != null ? (step.m >= 1000 ? `${step.m / 1000}km` : `${step.m}m`) : step.min != null && step.min < 1 ? `${Math.round(step.min * 60)}초` : `${step.min}분`;
      return `${names[step.kind]} ${size}${step.reps && step.reps > 1 ? ` × ${step.reps}` : ""}`;
    })
    .join(", ");
}
