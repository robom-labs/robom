// 기록 지도 그림(네이버 지도 느낌: 밝은 땅·흰 길·하늘색 물·연두 공원·한글 지명). 진짜 지도 열쇠 없이 그리는 그림이다.
// 장면마다 760×440 칸에 물·공원·길·지명과 달린 길(점 목록)을 둔다. 달린 길은 거리 비율로 km 표시·출발·도착을 찾는다.
import type { SceneId } from "@/data/log";

export type Pt = readonly [number, number];
export type ShapeKind = "water" | "park" | "sand" | "plaza" | "road" | "major" | "bridge";
export type Shape = { kind: ShapeKind; d: string };
export type LabelKind = "water" | "park" | "area" | "road" | "spot";
export type Label = { x: number; y: number; text: string; kind: LabelKind; rotate?: number };
export type Scene = { place: string; grid: { rotate: number; minor: string; major: string }; shapes: Shape[]; labels: Label[]; route: Pt[]; naver: string };

export const MAP_W = 760;
export const MAP_H = 440;

const r1 = (v: number) => Math.round(v * 10) / 10;
const fn = (x0: number, x1: number, f: (x: number) => number, step = 10): Pt[] => {
  const out: Pt[] = [];
  for (let x = x0; x <= x1 + 1e-9; x += step) out.push([r1(x), r1(f(x))]);
  return out;
};
export const linePath = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join(" ");
const band = (x0: number, x1: number, top: (x: number) => number, bottom: (x: number) => number) => `${linePath(fn(x0, x1, top))} ${fn(x0, x1, bottom).reverse().map(([x, y]) => `L${x} ${y}`).join(" ")}Z`;
const blob = (cx: number, cy: number, rx: number, ry: number, wob = 0.12, seed = 1) => {
  const pts: Pt[] = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const k = 1 + wob * Math.sin(a * 3 + seed) + wob * 0.5 * Math.cos(a * 5 + seed * 2);
    pts.push([r1(cx + Math.cos(a) * rx * k), r1(cy + Math.sin(a) * ry * k)]);
  }
  return `${linePath(pts)}Z`;
};
/** 선을 옆으로 d 만큼 민다(진행 방향 오른쪽이 +). */
export function offset(points: readonly Pt[], d: number): Pt[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [r1(p[0] - (dy / len) * d), r1(p[1] + (dx / len) * d)];
  });
}
/** 갔다가 같은 길로 돌아오기: 오른쪽 차선으로 가고, 끝에서 돌아 반대 차선으로 온다. */
function outBack(points: readonly Pt[], gap: number): Pt[] {
  const out = offset(points, gap / 2);
  const back = offset([...points].reverse(), gap / 2);
  const end = points[points.length - 1];
  const prev = points[points.length - 2];
  const len = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
  const tip: Pt = [r1(end[0] + ((end[0] - prev[0]) / len) * gap * 0.6), r1(end[1] + ((end[1] - prev[1]) / len) * gap * 0.6)];
  return [...out, tip, ...back];
}
const gridLines = (step: number, majorEvery: number) => {
  let minor = "";
  let major = "";
  for (let i = -6; i <= 14; i += 1) {
    const v = i * step;
    const seg = `M${v} -400 V840 M-400 ${v} H1160 `;
    if (i % majorEvery === 0) major += seg; else minor += seg;
  }
  return { minor, major };
};

// ── 망원한강공원 ──
const mwNorth = (x: number) => 284 - 26 * ((x - 390) / 380) ** 2;
const mwSouth = (x: number) => 414 - 28 * ((x - 330) / 440) ** 2;
const mwParkTop = (x: number) => 218 - 22 * ((x - 390) / 350) ** 2;
const mangwon: Scene = {
  place: "망원한강공원",
  grid: { rotate: -5, ...gridLines(86, 2) },
  shapes: [
    { kind: "water", d: band(-20, 780, mwNorth, mwSouth) },
    { kind: "park", d: band(30, 740, mwParkTop, (x) => mwNorth(x) - 2) },
    { kind: "park", d: band(420, 780, (x) => mwSouth(x) + 1, (x) => mwSouth(x) + 20) },
    { kind: "park", d: blob(318, 362, 46, 15, 0.1, 2) },
    { kind: "park", d: blob(612, 348, 28, 9, 0.1, 4) },
    { kind: "park", d: blob(188, 150, 44, 24, 0.12, 1) },
    { kind: "park", d: blob(608, 60, 44, 26, 0.12, 3) },
    { kind: "major", d: linePath(fn(-20, 780, (x) => mwParkTop(x) - 9)) },
    { kind: "major", d: "M-20 434 H780" },
    { kind: "bridge", d: "M62 190 L76 440" },
    { kind: "bridge", d: "M322 205 L332 440" },
    { kind: "bridge", d: "M640 195 L652 440" },
  ],
  labels: [
    { x: 470, y: 352, text: "한 강", kind: "water" },
    { x: 318, y: 390, text: "선유도공원", kind: "park" },
    { x: 612, y: 372, text: "밤섬", kind: "park" },
    { x: 98, y: 330, text: "성산대교", kind: "road", rotate: 84 },
    { x: 352, y: 316, text: "양화대교", kind: "road" },
    { x: 690, y: 300, text: "서강대교", kind: "road" },
    { x: 188, y: 155, text: "망원유수지", kind: "park" },
    { x: 250, y: 92, text: "망원동", kind: "area" },
    { x: 452, y: 150, text: "합정동", kind: "area" },
    { x: 520, y: 52, text: "서교동", kind: "area" },
    { x: 608, y: 65, text: "와우산", kind: "park" },
    { x: 640, y: 428, text: "여의도한강공원", kind: "park" },
    { x: 440, y: 226, text: "망원한강공원", kind: "spot" },
  ],
  route: outBack(fn(118, 640, (x) => (mwParkTop(x) + mwNorth(x)) / 2 + 1), 23),
  naver: "망원한강공원",
};

// ── 망원 ↔ 여의도 ──
const myNorth = (x: number) => 196 + 0.09 * x;
const mySouth = (x: number) => myNorth(x) + 108;
const myRoute: Pt[] = [...fn(70, 540, (x) => myNorth(x) - 17), [556, 230], [574, 276], [590, mySouth(590) + 14], ...fn(605, 715, (x) => mySouth(x) + 15)];
const mangwonYeouido: Scene = {
  place: "망원 ↔ 여의도",
  grid: { rotate: 5, ...gridLines(70, 3) },
  shapes: [
    { kind: "water", d: band(-20, 780, myNorth, mySouth) },
    { kind: "park", d: band(20, 760, (x) => myNorth(x) - 32, (x) => myNorth(x) - 2) },
    { kind: "park", d: band(470, 780, (x) => mySouth(x) + 2, (x) => mySouth(x) + 30) },
    { kind: "water", d: band(470, 780, (x) => mySouth(x) + 112, (x) => mySouth(x) + 124) },
    { kind: "park", d: blob(640, 395, 46, 18, 0.06, 2) },
    { kind: "park", d: blob(170, 282, 40, 13, 0.1, 5) },
    { kind: "major", d: linePath(fn(-20, 780, (x) => myNorth(x) - 40)) },
    { kind: "major", d: linePath(fn(470, 780, (x) => mySouth(x) + 38)) },
    { kind: "bridge", d: `M150 ${r1(myNorth(150) - 40)} L162 ${r1(mySouth(162) + 6)}` },
    { kind: "bridge", d: `M380 ${r1(myNorth(380) - 40)} L388 ${r1(mySouth(388) + 6)}` },
    { kind: "bridge", d: `M552 ${r1(myNorth(552) - 40)} L596 ${r1(mySouth(596) + 34)}` },
    { kind: "bridge", d: `M716 ${r1(myNorth(716) - 40)} L728 ${r1(mySouth(728) + 34)}` },
  ],
  labels: [
    { x: 330, y: 284, text: "한 강", kind: "water" },
    { x: 170, y: 306, text: "선유도공원", kind: "park" },
    { x: 140, y: 120, text: "망원동", kind: "area" },
    { x: 330, y: 120, text: "합정동", kind: "area" },
    { x: 540, y: 116, text: "마포", kind: "area" },
    { x: 612, y: 226, text: "마포대교", kind: "road", rotate: 62 },
    { x: 640, y: 400, text: "여의도공원", kind: "park" },
    { x: 690, y: 356, text: "여의도", kind: "area" },
    { x: 220, y: 196, text: "망원한강공원", kind: "spot" },
    { x: 660, y: 334, text: "여의도한강공원", kind: "spot" },
  ],
  route: outBack(myRoute, 12),
  naver: "망원한강공원",
};

// ── 경의선숲길 ──
const gyLine = (t: number): Pt => [r1(70 + 640 * t), r1(400 - 330 * t + 18 * Math.sin(t * 7))];
const gyPts: Pt[] = Array.from({ length: 41 }, (_, i) => gyLine(i / 40));
const gyeongui: Scene = {
  place: "경의선숲길",
  grid: { rotate: 28, ...gridLines(64, 3) },
  shapes: [
    { kind: "park", d: `${linePath(offset(gyPts, -20))} ${[...offset(gyPts, 20)].reverse().map(([x, y]) => `L${x} ${y}`).join(" ")}Z` },
    { kind: "park", d: blob(600, 330, 60, 40, 0.14, 2) },
    { kind: "major", d: "M-20 200 L780 250" },
    { kind: "major", d: "M330 -20 L410 460" },
    { kind: "plaza", d: blob(372, 224, 16, 12, 0.05, 1) },
  ],
  labels: [
    { x: 380, y: 214, text: "경의선숲길", kind: "spot", rotate: -27 },
    { x: 372, y: 260, text: "홍대입구역", kind: "road" },
    { x: 180, y: 250, text: "연남동", kind: "area" },
    { x: 560, y: 120, text: "동교동", kind: "area" },
    { x: 220, y: 70, text: "연희동", kind: "area" },
    { x: 600, y: 336, text: "성미산", kind: "park" },
    { x: 150, y: 194, text: "양화로", kind: "road", rotate: 3.6 },
  ],
  route: outBack(gyPts.slice(4, 37), 9),
  naver: "경의선숲길",
};

// ── 대전 갑천 ──
const gcCenter = (x: number) => 40 + 0.5 * x + 22 * Math.sin(x / 120);
const gapcheon: Scene = {
  place: "대전 갑천",
  grid: { rotate: 0, ...gridLines(76, 3) },
  shapes: [
    { kind: "water", d: band(-20, 780, (x) => gcCenter(x) - 34, (x) => gcCenter(x) + 34) },
    { kind: "park", d: band(-20, 780, (x) => gcCenter(x) - 64, (x) => gcCenter(x) - 35) },
    { kind: "park", d: band(-20, 780, (x) => gcCenter(x) + 35, (x) => gcCenter(x) + 56) },
    { kind: "park", d: blob(230, 40, 120, 52, 0.08, 2) },
    { kind: "major", d: linePath(fn(-20, 780, (x) => gcCenter(x) - 72)) },
    { kind: "bridge", d: `M330 ${r1(gcCenter(330) - 80)} L352 ${r1(gcCenter(352) + 62)}` },
    { kind: "bridge", d: `M560 ${r1(gcCenter(560) - 80)} L548 ${r1(gcCenter(548) + 62)}` },
  ],
  labels: [
    { x: 470, y: 290, text: "갑 천", kind: "water", rotate: 22 },
    { x: 230, y: 44, text: "한밭수목원", kind: "park" },
    { x: 330, y: 176, text: "엑스포다리", kind: "road", rotate: 80 },
    { x: 590, y: 300, text: "대덕대교", kind: "road", rotate: -84 },
    { x: 560, y: 110, text: "만년동", kind: "area" },
    { x: 180, y: 300, text: "둔산동", kind: "area" },
    { x: 600, y: 420, text: "도룡동", kind: "area" },
  ],
  route: outBack(fn(80, 660, (x) => gcCenter(x) - 49), 11),
  naver: "대전 갑천 산책로",
};

// ── 부산 광안리 ──
const glCoast = (x: number) => 250 + 0.0006 * (x - 380) ** 2 - 0.06 * x;
const gwangalli: Scene = {
  place: "부산 광안리",
  grid: { rotate: 10, ...gridLines(72, 3) },
  shapes: [
    { kind: "water", d: `${linePath(fn(-20, 780, (x) => glCoast(x) + 26))} L780 460 L-20 460Z` },
    { kind: "sand", d: band(-20, 780, glCoast, (x) => glCoast(x) + 27) },
    { kind: "major", d: linePath(fn(-20, 780, (x) => glCoast(x) - 18)) },
    { kind: "bridge", d: "M-20 400 C 200 340, 520 360, 780 300" },
  ],
  labels: [
    { x: 380, y: 236, text: "광안리해수욕장", kind: "spot" },
    { x: 560, y: 372, text: "광안대교", kind: "road", rotate: -8 },
    { x: 320, y: 420, text: "바 다", kind: "water" },
    { x: 620, y: 120, text: "민락동", kind: "area" },
    { x: 140, y: 120, text: "남천동", kind: "area" },
    { x: 380, y: 90, text: "광안동", kind: "area" },
  ],
  route: outBack(fn(110, 640, (x) => glCoast(x) + 8), 10),
  naver: "광안리해수욕장",
};

export const SCENES: Record<SceneId, Scene> = { mangwon, "mangwon-yeouido": mangwonYeouido, gyeongui, gapcheon, gwangalli };

// ── 길 위의 위치 ──
export function routeLengths(points: readonly Pt[]) {
  const acc = [0];
  for (let i = 1; i < points.length; i += 1) acc.push(acc[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return acc;
}
/** 길 비율(0~1) 위치와 그 자리의 진행 방향 오른쪽 단위 벡터. */
export function pointAt(points: readonly Pt[], acc: readonly number[], frac: number) {
  const target = Math.max(0, Math.min(1, frac)) * acc[acc.length - 1];
  let i = 1;
  while (i < acc.length - 1 && acc[i] < target) i += 1;
  const a = points[i - 1];
  const b = points[i];
  const seg = acc[i] - acc[i - 1] || 1;
  const t = (target - acc[i - 1]) / seg;
  const dx = (b[0] - a[0]) / seg;
  const dy = (b[1] - a[1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, nx: -dy, ny: dx };
}
/** 길의 비율 a~b 부분. */
export function sliceRoute(points: readonly Pt[], acc: readonly number[], a: number, b: number): Pt[] {
  const total = acc[acc.length - 1];
  const lo = Math.max(0, a) * total;
  const hi = Math.min(1, b) * total;
  if (hi <= lo) return [];
  const start = pointAt(points, acc, a);
  const end = pointAt(points, acc, b);
  const mid = points.filter((_, i) => acc[i] > lo && acc[i] < hi);
  return [[r1(start.x), r1(start.y)], ...mid, [r1(end.x), r1(end.y)]];
}
