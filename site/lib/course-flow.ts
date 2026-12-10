// 코스 선의 달리는 방향(v2 ⑯-5 흐르는 화살표) 계산만 하는 곳 — 지도 · 화면 없이 시험한다(tests/course-flow.test.mjs).
// 대회 코스 · 러닝 코스 · 정모 코스가 같이 쓴다. 그리는 쪽: 그린 지도(KoreaMap)와 네이버 지도 덧그림(components/map/flow-overlay).
// 자료 뜻(data/race-detail-courses.ts RaceCourse): 점 순서 = 달리는 순서, direction(known/unknown), turnarounds(반환점 점 번호), laps(바퀴 수).
// 여기서는 "@/..." 를 쓰지 않는다(node 시험이 바로 읽게).

export type FlowPoint = readonly [number, number];

/** 지도 한 벌 7칸(시안 Races 판) 중 선이 있는 다섯 가지. */
export type FlowKind = "loop" | "laps" | "outback" | "oneway" | "unknown";

/** 방향 자료(코스 · 정모 · 달린 길 모두 이 모양만 있으면 된다). */
export type FlowInput = {
  line: readonly FlowPoint[];
  direction?: "known" | "unknown";
  turnarounds?: readonly number[];
  laps?: number;
};

/** 그릴 한 줄: 가는 길(back=false) · 오는 길(back=true). */
export type FlowLeg = { path: FlowPoint[]; back: boolean };

export type FlowShape = {
  kind: FlowKind;
  /** 화살표를 그리는지(방향을 모르면 false — 틀린 방향을 그리지 않는다). */
  arrows: boolean;
  /** 그릴 줄들. 여러 바퀴면 한 바퀴만(같은 길을 겹쳐 그리지 않음). */
  legs: FlowLeg[];
  start: FlowPoint;
  end: FlowPoint;
  /** 출발과 도착이 같은 자리(80m 안)인지 — 같으면 ▶ 와 ⚑ 를 나란히. */
  sameEnds: boolean;
  /** 반환점 ↩ 자리(첫 바퀴 안)와 그 km. */
  turns: FlowPoint[];
  turnKms: number[];
  /** 2 이상이면 칩 "× N바퀴". */
  laps: number;
};

const DEG = Math.PI / 180;
function meters(a: FlowPoint, b: FlowPoint) {
  const h = Math.sin(((b[0] - a[0]) * DEG) / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(((b[1] - a[1]) * DEG) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** 선을 바퀴 수로 나눈 첫 바퀴(점 번호 끝, 끝 점). */
function firstLap(line: readonly FlowPoint[], laps: number) {
  if (laps < 2) return { path: [...line], last: line.length - 1 };
  const cum = [0];
  for (let i = 1; i < line.length; i += 1) cum.push(cum[i - 1] + meters(line[i - 1], line[i]));
  const goal = cum[cum.length - 1] / laps;
  const path: FlowPoint[] = [line[0]];
  for (let i = 1; i < line.length; i += 1) {
    if (cum[i] >= goal) {
      const f = cum[i] > cum[i - 1] ? (goal - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
      path.push([line[i - 1][0] + f * (line[i][0] - line[i - 1][0]), line[i - 1][1] + f * (line[i][1] - line[i - 1][1])]);
      return { path, last: i - 1 };
    }
    path.push(line[i]);
  }
  return { path, last: line.length - 1 };
}

/** 코스 자료 → 그릴 모양(①한 바퀴 ②여러 바퀴 ③왕복 ④편도 ⑤방향 모름). */
export function flowShape(input: FlowInput): FlowShape {
  const line = input.line;
  const laps = Number.isInteger(input.laps) && (input.laps as number) >= 2 ? (input.laps as number) : 1;
  const start = line[0];
  const end = line[line.length - 1];
  const sameEnds = line.length > 1 && meters(start, end) <= 80;
  const known = input.direction === "known";
  const lap = firstLap(line, laps);
  const turnIdx = [...new Set(input.turnarounds ?? [])].filter((i) => Number.isInteger(i) && i > 0 && i < line.length - 1 && i <= lap.last).sort((a, b) => a - b);
  const turns = turnIdx.map((i) => line[i]);
  const cum = [0];
  for (let i = 1; i < line.length; i += 1) cum.push(cum[i - 1] + meters(line[i - 1], line[i]));
  const turnKms = turnIdx.map((i) => Math.round(cum[i] / 100) / 10);
  let legs: FlowLeg[];
  // 가는 줄 · 오는 줄로 나누는 것은 출발 = 도착(되돌아오는 코스)일 때만. 편도에 반환점이 있으면(서울마라톤 등) 선 한 줄 + ↩ 표시.
  const twoWay = known && turnIdx.length > 0 && sameEnds;
  if (twoWay) {
    legs = [];
    let from = 0;
    for (const [n, i] of turnIdx.entries()) {
      legs.push({ path: lap.path.slice(from, i + 1), back: n % 2 === 1 });
      from = i;
    }
    legs.push({ path: lap.path.slice(from), back: turnIdx.length % 2 === 1 });
    legs = legs.filter((leg) => leg.path.length > 1);
  } else {
    legs = [{ path: lap.path, back: false }];
  }
  const kind: FlowKind = !known ? "unknown" : twoWay ? "outback" : laps > 1 ? "laps" : sameEnds ? "loop" : "oneway";
  return { kind, arrows: known, legs, start, end, sameEnds, turns: known ? turns : [], turnKms: known ? turnKms : [], laps };
}

// ── 화면 좌표(px)에서: 화살표 자리 · 나란히 두 줄 · 흐르는 빛 ──
export type ScreenPoint = readonly [number, number];
export type ArrowMark = { x: number; y: number; angle: number };

/** 화면 선을 따라 every px 마다 화살표 자리(첫 자리는 first px). angle 은 도(°), 달리는 쪽. */
export function arrowMarks(points: readonly ScreenPoint[], every = 70, first = every / 2): ArrowMark[] {
  const out: ArrowMark[] = [];
  if (!(every > 0)) return out;
  let walked = 0;
  let next = first;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    while (seg > 0 && walked + seg >= next) {
      const f = (next - walked) / seg;
      out.push({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, angle: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI });
      next += every;
      if (out.length > 4000) return out;
    }
    walked += seg;
  }
  return out;
}

/** 화면 선을 달리는 쪽 기준 오른쪽으로 d px 밀기(왕복의 가는 줄 · 오는 줄이 나란히 보이게). */
export function offsetRight(points: readonly ScreenPoint[], d: number): ScreenPoint[] {
  if (points.length < 2 || !d) return [...points];
  const normal = (a: ScreenPoint, b: ScreenPoint): [number, number] => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  };
  return points.map((p, i) => {
    const a = normal(points[Math.max(0, i - 1)], points[Math.max(1, i)]);
    const b = normal(points[Math.min(points.length - 2, i)], points[Math.min(points.length - 1, i + 1)]);
    let nx = a[0] + b[0], ny = a[1] + b[1];
    const len = Math.hypot(nx, ny);
    if (len < 1e-6) { nx = a[0]; ny = a[1]; } else { nx /= len; ny /= len; }
    // 화면 y 는 아래로 자라므로 (-dy, dx) 가 달리는 쪽의 오른쪽. 꺾인 곳에서 너무 멀리 튀지 않게 2배까지만.
    const cos = Math.max(0.5, nx * a[0] + ny * a[1]);
    return [p[0] + (nx * d) / cos, p[1] + (ny * d) / cos] as const;
  });
}

/** 화면 선 길이(px). */
export function screenLength(points: readonly ScreenPoint[]) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

/**
 * 흐르는 빛(점 하나가 period px 마다): 선 길이를 100 × N 으로 보고 100 마다 점 하나 → 600 을 밀어도 이음매가 없다(시안 _flowpath).
 * 돌려주는 값은 SVG path 의 pathLength · stroke-dasharray.
 */
export function flowDash(lengthPx: number, period = 210) {
  const n = Math.max(1, Math.round(lengthPx / Math.max(period, 1)));
  const dot = Math.min(40, Math.max(0.4, (100 * n) / Math.max(lengthPx, 1)));
  return { pathLength: 100 * n, dasharray: `${dot.toFixed(2)} ${(100 - dot).toFixed(2)}` };
}

/** SVG 선 d. */
export function pathD(points: readonly ScreenPoint[]) {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
}
