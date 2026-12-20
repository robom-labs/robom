// 트랙 그림(⑯-4)의 계산만 모은 곳 — 화면 없이 시험할 수 있게 TrackArt.tsx 와 나눴다.
// 견본: v2/canvas/build.py 의 TRK · _stad · track(12/11 총괄). 그 계산을 그대로 옮겼다.
// 훈련 하나 = 트랙 한 바퀴. 출발 = 아래 직선 한가운데, 화면에서 시계 반대 방향(아래 → 오른쪽 → 위 → 왼쪽).
// 트랙은 4레인. 구간 하나 = 안쪽 레인부터 n줄을 채운 띠(n = 구간 종류의 강도 1~4). 길이 = 시간 비율.
import { flatten, type FlatStep, type PaceOf, type Step, type StepKind } from "@/lib/plan-engine/steps";

export const LANES = 4;

/** 견본 TRK 의 구간 종류 12가지: 글자 → 강도(줄 수) · 이름. 색은 track-art.css 의 .ta-k-<글자>(훈련 색 토큰). */
export type TrackCode = "w" | "e" | "l" | "t" | "i" | "f" | "j" | "k" | "r" | "R" | "c" | "x";
export const TRK: Record<TrackCode, { lanes: 1 | 2 | 3 | 4; name: string }> = {
  w: { lanes: 1, name: "워밍업" },
  e: { lanes: 2, name: "이지런" },
  l: { lanes: 2, name: "LSD" },
  t: { lanes: 3, name: "지속주" },
  i: { lanes: 4, name: "빠르게" },
  f: { lanes: 3, name: "질주" },
  j: { lanes: 1, name: "천천히" },
  k: { lanes: 1, name: "걷기" },
  r: { lanes: 3, name: "대회 페이스" },
  R: { lanes: 4, name: "대회" },
  c: { lanes: 1, name: "쿨다운" },
  x: { lanes: 1, name: "쉼" },
};

/** steps[] 의 구간 종류 → 견본 글자. 대회 페이스를 세게(강도 3) 적은 구간은 "대회"(기록 측정 · 대회 날). */
export function codeOf(kind: StepKind, effort: number): TrackCode {
  switch (kind) {
    case "warmup": return "w";
    case "easy": return "e";
    case "long": return "l";
    case "tempo": return "t";
    case "interval":
    case "repeat":
    case "hill": return "i";
    case "stride": return "f";
    case "jog":
    case "recovery": return "j";
    case "walk": return "k";
    case "marathon": return "r";
    case "race": return effort >= 3 ? "R" : "r";
    case "cooldown": return "c";
  }
}

export type Pt = { x: number; y: number; /** 달리는 방향(도, 화면 기준) */ a: number };
export type Stadium = { pt: (t: number, r: number) => Pt; arc: (t0: number, t1: number, r: number) => string; /** 모서리가 둥근 띠(안쪽 줄 · 바깥 줄 · 모서리 반지름). 같은 색 선(2r)을 둘러 둥글게 해요. */ band: (t0: number, t1: number, r0: number, r1: number, round: number) => string; L: number };

const f2 = (n: number) => n.toFixed(2);

/** 경기장 모양. 가운데 줄(반지름 R0)을 t(0~1)로 걷는다. S = 직선 길이. */
export function stadium(cx: number, cy: number, S: number, R0: number): Stadium {
  const half = S / 2;
  const L = 2 * S + 2 * Math.PI * R0;
  const cuts = [half, half + Math.PI * R0, half + Math.PI * R0 + S, half + 2 * Math.PI * R0 + S, L];
  const pt = (t: number, R: number): Pt => {
    const d = t >= 1 ? L : Math.max(0, t) * L;
    if (d <= cuts[0]) return { x: cx + d, y: cy + R, a: 0 };
    if (d <= cuts[1]) {
      const a = Math.PI / 2 - (d - cuts[0]) / R0;
      return { x: cx + half + R * Math.cos(a), y: cy + R * Math.sin(a), a: (a * 180) / Math.PI - 90 };
    }
    if (d <= cuts[2]) return { x: cx + half - (d - cuts[1]), y: cy - R, a: 180 };
    if (d <= cuts[3]) {
      const a = -Math.PI / 2 - (d - cuts[2]) / R0;
      return { x: cx - half + R * Math.cos(a), y: cy + R * Math.sin(a), a: (a * 180) / Math.PI - 90 };
    }
    return { x: cx - half + (d - cuts[3]), y: cy + R, a: 0 };
  };
  const arc = (t0: number, t1in: number, R: number) => {
    const t1 = Math.min(t1in, 1);
    const d0 = t0 * L;
    const d1 = t1 * L;
    const start = pt(t0, R);
    const out = [`M${f2(start.x)} ${f2(start.y)}`];
    let prev = d0;
    for (const b of [...cuts.filter((c) => d0 < c && c < d1), d1]) {
      const mid = (prev + b) / 2;
      const p = pt(b / L, R);
      const curve = (cuts[0] < mid && mid <= cuts[1]) || (cuts[2] < mid && mid <= cuts[3]);
      out.push(curve ? `A${f2(R)} ${f2(R)} 0 0 0 ${f2(p.x)} ${f2(p.y)}` : `L${f2(p.x)} ${f2(p.y)}`);
      prev = b;
    }
    return out.join(" ");
  };
  const band = (t0: number, t1: number, r0: number, r1: number, round: number) => {
    const [a, b, lo, hi] = [t0 + round / L, t1 - round / L, r0 + round, r1 - round];
    if (b <= a || hi <= lo) return "";
    const back: string[] = [];
    let prev = b * L;
    const start = pt(b, lo);
    back.push(`L${f2(start.x)} ${f2(start.y)}`);
    for (const c of [...cuts.filter((cut) => a * L < cut && cut < b * L).reverse(), a * L]) {
      const mid = (prev + c) / 2;
      const p = pt(c / L, lo);
      const curve = (cuts[0] < mid && mid <= cuts[1]) || (cuts[2] < mid && mid <= cuts[3]);
      back.push(curve ? `A${f2(lo)} ${f2(lo)} 0 0 1 ${f2(p.x)} ${f2(p.y)}` : `L${f2(p.x)} ${f2(p.y)}`);
      prev = c;
    }
    return `${arc(a, b, hi)} ${back.join(" ")}z`;
  };
  return { pt, arc, band, L };
}

export type Seg = {
  code: TrackCode;
  lanes: 1 | 2 | 3 | 4;
  /** 바퀴 위 자리(0~1). */
  t0: number;
  t1: number;
  /** 구간 번호(1부터) = steps[] 의 몇 번째 + 1 = 아래 구간 줄의 번호. */
  no: number;
  sec: number;
};

/** steps[] → 바퀴 위 구간(시간 비율). */
export function segments(steps: readonly Step[], paceOf: PaceOf): { segs: Seg[]; totalSec: number } {
  const flat: FlatStep[] = flatten(steps, paceOf).filter((item) => item.sec > 0);
  const totalSec = flat.reduce((sum, item) => sum + item.sec, 0);
  if (!flat.length) return { segs: [], totalSec: 0 };
  let t = 0;
  const segs = flat.map((item) => {
    const code = codeOf(item.kind, item.effort);
    const t1 = Math.min(1, t + item.sec / totalSec);
    const seg: Seg = { code, lanes: TRK[code].lanes, t0: t, t1, no: item.group + 1, sec: item.sec };
    t = t1;
    return seg;
  });
  return { segs, totalSec };
}

/** 그릴 자리: 양 끝에 작은 틈, 아주 짧으면 가운데를 두고 minf 만큼. */
export function drawSpan(seg: Seg, gap: number, minf: number): [number, number] {
  let a = seg.t0 + gap / 2;
  let b = seg.t1 - gap / 2;
  if (b - a < minf) {
    const mid = (seg.t0 + seg.t1) / 2;
    a = mid - minf / 2;
    b = mid + minf / 2;
  }
  return [a, b];
}

/** 진행(0~1) → 지금 구간 번째(앱 달리는 중). */
export function segAt(segs: readonly Seg[], now: number) {
  return segs.findIndex((seg) => seg.t0 <= now && now < seg.t1 + (seg === segs[segs.length - 1] ? 1e-9 : 0));
}

/** 묶음(구간 번호)마다 시작 자리 — big 의 번호 깃발. */
export function groupStarts(segs: readonly Seg[]) {
  const out: { no: number; t: number; lanes: number }[] = [];
  for (const seg of segs) if (!out.some((item) => item.no === seg.no)) out.push({ no: seg.no, t: seg.t0, lanes: seg.lanes });
  return out;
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

/** 같은 훈련 → 같은 id(clipPath · filter 이름이 겹치지 않게, 서버 · 브라우저가 같은 값). */
export function stableId(steps: readonly Step[], mode: string) {
  const text = mode + JSON.stringify(steps);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `ta${(h >>> 0).toString(36)}`;
}
