// 인증 카드 길 가림(lib/runcard/route) 시험용 길 60개 — 만든 좌표(서울 근처 가짜 길 · 진짜 사람 길 아님).
// 20-D1 이 시험 길 파일을 내면 `loadRoutes()` 만 그 파일을 읽게 바꾸면 돼요(모양: { id, kind, pts: [위도, 경도][] }).
// 같은 씨앗 → 늘 같은 길(Math.random 안 씀).

const R = 6371008.8;
const BASE = [37.55, 126.98];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 기준점에서 동쪽 x m · 북쪽 y m → [위도, 경도] */
function toLatLon(origin, x, y) {
  const lat = origin[0] + (y / R) * (180 / Math.PI);
  const lon = origin[1] + (x / (R * Math.cos((origin[0] * Math.PI) / 180))) * (180 / Math.PI);
  return [lat, lon];
}

/** 미터 점들을 step m 마다 다시 찍고 GPS 흔들림(±jitter m)을 더해요 */
function densify(xy, step, rand, jitter) {
  const out = [];
  for (let i = 0; i < xy.length - 1; i += 1) {
    const [x0, y0] = xy[i];
    const [x1, y1] = xy[i + 1];
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t + (rand() - 0.5) * 2 * jitter, y0 + (y1 - y0) * t + (rand() - 0.5) * 2 * jitter]);
    }
  }
  const last = xy[xy.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

function origin(rand) {
  return [BASE[0] + (rand() - 0.5) * 0.15, BASE[1] + (rand() - 0.5) * 0.2];
}

function loop(rand, figureEight) {
  const length = 2000 + rand() * 8000;
  const xy = [];
  const n = 400;
  if (figureEight) {
    // 8 자: 한가운데(= 출발)를 길 중간에 한 번 더 지나요
    const a = length / (2 * Math.PI * 1.2);
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * 2 * Math.PI;
      xy.push([a * Math.sin(t), a * 0.6 * Math.sin(2 * t)]);
    }
  } else {
    const rx = length / (2 * Math.PI) * (0.7 + rand() * 0.6);
    const ry = (length / (2 * Math.PI)) ** 2 / rx;
    const phase = rand() * 2 * Math.PI;
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * 2 * Math.PI;
      const wob = 1 + 0.08 * Math.sin(5 * t + phase);
      xy.push([rx * wob * (Math.cos(t) - 1), ry * wob * Math.sin(t)]);
    }
  }
  return densify(xy, 6 + rand() * 6, rand, 2);
}

function outAndBack(rand) {
  const half = 1000 + rand() * 4000;
  const heading = rand() * 2 * Math.PI;
  const legs = [[0, 0]];
  let [x, y, h] = [0, 0, heading];
  for (let walked = 0; walked < half; walked += 250) {
    h += (rand() - 0.5) * 0.8;
    x += 250 * Math.cos(h);
    y += 250 * Math.sin(h);
    legs.push([x, y]);
  }
  const back = legs.slice(0, -1).reverse().map(([px, py]) => [px + (rand() - 0.5) * 8, py + (rand() - 0.5) * 8]);
  return densify([...legs, ...back], 8, rand, 2);
}

function track(rand) {
  // 400m 트랙(직선 84.39m · 반지름 36.5m) 3~25 바퀴 · 출발 = 아래 직선 가운데
  const laps = 3 + Math.floor(rand() * 23);
  const straight = 84.39;
  const r = 36.5;
  const turn = rand() * Math.PI;
  const one = [];
  const n = 80;
  for (let i = 0; i < n; i += 1) {
    const s = (i / n) * (2 * straight + 2 * Math.PI * r);
    let px;
    let py;
    if (s < straight / 2) [px, py] = [s, -r];
    else if (s < straight / 2 + Math.PI * r) {
      const a = (s - straight / 2) / r - Math.PI / 2;
      [px, py] = [straight / 2 + r * Math.cos(a), r * Math.sin(a)];
    } else if (s < (3 * straight) / 2 + Math.PI * r) [px, py] = [straight / 2 - (s - straight / 2 - Math.PI * r), r];
    else if (s < (3 * straight) / 2 + 2 * Math.PI * r) {
      const a = (s - (3 * straight) / 2 - Math.PI * r) / r + Math.PI / 2;
      [px, py] = [-straight / 2 + r * Math.cos(a), r * Math.sin(a)];
    } else [px, py] = [-straight / 2 + (s - (3 * straight) / 2 - 2 * Math.PI * r), -r];
    one.push([px * Math.cos(turn) - py * Math.sin(turn), px * Math.sin(turn) + py * Math.cos(turn)]);
  }
  const xy = [];
  for (let lap = 0; lap < laps; lap += 1) for (const [px, py] of one) xy.push([px + (rand() - 0.5) * 3, py + (rand() - 0.5) * 3]);
  xy.push(xy[0]);
  return xy;
}

function short(rand, i) {
  const length = 150 + rand() * 800; // 150~950m
  if (i % 2 === 0) {
    const r = length / (2 * Math.PI);
    const xy = [];
    for (let k = 0; k <= 60; k += 1) xy.push([r * (Math.cos((k / 60) * 2 * Math.PI) - 1), r * Math.sin((k / 60) * 2 * Math.PI)]);
    return densify(xy, 5, rand, 1);
  }
  const h = rand() * 2 * Math.PI;
  return densify([[0, 0], [length * Math.cos(h), length * Math.sin(h)]], 5, rand, 1);
}

function straightLine(rand, i) {
  const length = 1200 + rand() * 7000;
  const bearings = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const h = i < 4 ? bearings[i] : rand() * 2 * Math.PI;
  return densify([[0, 0], [length * Math.cos(h), length * Math.sin(h)]], 10, rand, i < 4 ? 0 : 1.5);
}

/** 끊긴 GPS: 빈 구간 · 튀는 점 · 같은 점 여러 번 · 숫자가 아닌 점 */
function broken(rand, i) {
  const base = i % 2 === 0 ? loop(rand, false) : outAndBack(rand);
  const out = [];
  for (let k = 0; k < base.length; k += 1) {
    const p = base[k];
    if (k > 20 && k < base.length - 20 && k % 97 === 0) {
      k += 15 + Math.floor(rand() * 40); // 신호 끊김: 점이 한동안 없음
      continue;
    }
    out.push(p);
    if (k % 53 === 0) out.push([p[0], p[1]], [p[0], p[1]]); // 같은 점
    if (k > 30 && k % 211 === 0) out.push([p[0] + 3000 * (rand() - 0.5), p[1] + 3000 * (rand() - 0.5)]); // 튀는 점
  }
  return out;
}

const KINDS = [
  ["loop", 10],
  ["out-and-back", 10],
  ["track", 10],
  ["short", 10],
  ["broken", 10],
  ["straight", 10],
];

/** 시험 길 60개: { id, kind, pts: [위도, 경도][] } */
export function loadRoutes() {
  const routes = [];
  let seed = 20261212;
  for (const [kind, count] of KINDS) {
    for (let i = 0; i < count; i += 1) {
      const rand = rng((seed += 7919));
      const o = origin(rand);
      let xy;
      if (kind === "loop") xy = loop(rand, i >= 7);
      else if (kind === "out-and-back") xy = outAndBack(rand);
      else if (kind === "track") xy = track(rand);
      else if (kind === "short") xy = short(rand, i);
      else if (kind === "broken") xy = broken(rand, i);
      else xy = straightLine(rand, i);
      const pts = xy.map(([x, y]) => toLatLon(o, x, y));
      if (kind === "broken" && i % 3 === 0) pts.splice(10, 0, [Number.NaN, o[1]], [o[0], Number.POSITIVE_INFINITY]);
      routes.push({ id: `test-${kind}-${i}`, kind, pts });
    }
  }
  return routes;
}

/** 두 [위도, 경도] 사이 큰 원 거리(m) — 시험이 라이브러리와 따로 재는 자 */
export function haversine(a, b) {
  const toRad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toRad;
  const dLon = (b[1] - a[1]) * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toRad) * Math.cos(b[0] * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
