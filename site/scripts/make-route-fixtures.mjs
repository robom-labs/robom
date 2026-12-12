#!/usr/bin/env node
// 시험 길 60개 만들기(WORK_PACKAGES_V2 9-6 20-D1 ① · REVISION §63-A ② · 63-3 합격선 "시험 길 60개 자동 시험").
// 20-P1 카드 계산(lib/runcard — 길 가림 · 단순화 · 배치) · 앱 시험 · 시안 그림이 같이 쓰는 **만든 길**이에요. 진짜 사람 기록이 아니에요.
//  - 좌표는 간단한 도형(직선 · 왕복 · 400m 트랙 · 타원 · 다각형 · 8자 · 바둑판)을 정해진 씨앗(SEED)의 난수로 흔들어 만들어요.
//    같은 코드 = 같은 파일(Math.random · 지금 시각을 안 씀).
//  - 출발 · 도착은 공개 장소만: data/places.json(공원 · 강변 · 운동장 …)과 data/race-venues.json(대회 출발 장소)의 좌표.
//    집 · 주소에서 시작하거나 끝나는 길은 없어요. 바탕 지도 자료(네이버 · 카카오 · 구글) 없음.
//  - 점 모양 = 앱 기록의 ActivityRoutePoint({ lat, lon, t } · t = 시작 뒤 초 · 소수 다섯째 자리) — 앱 솎기 규칙(10m 또는 5초,
//    1000점 넘으면 반으로 줄이고 간격 두 배)을 그대로 흉내 내요. 높이 시험 길 2개만 점에 ele(m)가 더 있어요(사이트 TrackPoint 의 ele).
//  - 시·군·구(regions)는 public/geo/region-shapes-v1.json 경계로 셈(lib/region-shape.ts regionAt).
//
//   node scripts/make-route-fixtures.mjs           tests/fixtures/run-routes.v1.json 을 새로 씀
//   node scripts/make-route-fixtures.mjs --check   파일이 코드와 같은지(다르면 끝 코드 1)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeShapes, regionAt } from "../lib/region-shape.ts";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = join(SITE, "tests", "fixtures", "run-routes.v1.json");
export const SEED = 20261212;

const PLACES = JSON.parse(readFileSync(join(SITE, "data", "places.json"), "utf8")).places;
const VENUES = JSON.parse(readFileSync(join(SITE, "data", "race-venues.json"), "utf8"));
const SHAPES = decodeShapes(JSON.parse(readFileSync(join(SITE, "public", "geo", "region-shapes-v1.json"), "utf8")));

// ── 난수(씨앗 고정) ──
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

// ── 좌표 ──
const M_LAT = 111_320;
const R = 6_371_000;
const rad = (d) => (d * Math.PI) / 180;
export function haversine(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
const toLatLon = (o, x, y) => ({ lat: o.lat + y / M_LAT, lon: o.lon + x / (M_LAT * Math.cos(rad(o.lat))) });
const toXY = (o, p) => [(p.lon - o.lon) * M_LAT * Math.cos(rad(o.lat)), (p.lat - o.lat) * M_LAT];
const r5 = (v) => Math.round(v * 1e5) / 1e5;

function placeOf(ref) {
  if (ref.startsWith("venue:")) {
    const id = ref.slice(6), v = VENUES[id];
    if (!v?.lat) throw new Error(`장소 없음: ${ref}`);
    return { ref, name: v.name, kind: "대회 출발 장소", lat: v.lat, lon: v.lng };
  }
  const p = PLACES.find((item) => item.id === ref);
  if (!p) throw new Error(`장소 없음: ${ref}`);
  return { ref, name: p.name, kind: p.kind, lat: p.lat, lon: p.lng };
}

// ── 도형(미터, x = 동 · y = 북, 출발 = 0,0) ──
const dir = (bearing) => [Math.sin(rad(bearing)), Math.cos(rad(bearing))];
const rot = ([x, y], deg) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return [x * c - y * s, x * s + y * c]; };

/** 굽이진 길: bearing 쪽으로 len m, 옆으로 wiggle m 만큼 천천히 굽음. */
function wavyPath(bearing, len, wiggle, phase = 0, step = 5) {
  const [dx, dy] = dir(bearing), [nx, ny] = [dy, -dx];
  const out = [];
  for (let s = 0; s <= len; s += step) {
    const w = wiggle * Math.sin((s / Math.max(len, 1)) * Math.PI * 2 + phase) * Math.sin((s / Math.max(len, 1)) * Math.PI);
    out.push([dx * s + nx * w, dy * s + ny * w]);
  }
  return out;
}

const SHAPE = {
  line: ({ wps }) => wps,
  /** 왕복: 갈 때 길과 같은 길(옆으로 lane m)로 돌아옴. 끝에 작은 돌기(turnLoop m)가 있을 수 있음. */
  outback: ({ bearing, len, wiggle = 30, lane = 3, turnLoop = 0 }) => {
    const out = wavyPath(bearing, len, wiggle);
    const [dx, dy] = dir(bearing), [nx, ny] = [dy, -dx];
    const end = out[out.length - 1];
    const turn = [];
    // 끝에서 옆으로 도는 작은 고리(앞 · sin + 옆 · (1 - cos)) — 끝점에서 시작해 끝점으로 돌아옴
    if (turnLoop > 0) for (let a = 10; a <= 360; a += 10) turn.push([end[0] + (dx * Math.sin(rad(a)) + nx * (1 - Math.cos(rad(a)))) * turnLoop, end[1] + (dy * Math.sin(rad(a)) + ny * (1 - Math.cos(rad(a)))) * turnLoop]);
    const back = out.slice().reverse().map(([x, y]) => [x + nx * lane, y + ny * lane]);
    return [...out, ...turn, ...back];
  },
  /** 400m 트랙(1레인): 직선 84.39m × 2 + 반지름 36.5m 반원 × 2. 출발 = 직선 시작. */
  track: ({ laps, rotate = 0, lane = 0 }) => {
    const r = 36.5 + 0.3 + lane * 1.22, s = 84.39;
    const one = [];
    for (let x = 0; x < s; x += 4) one.push([x, -r]);
    for (let a = -90; a < 90; a += 6) one.push([s + r * Math.cos(rad(a)), r * Math.sin(rad(a))]);
    for (let x = s; x > 0; x -= 4) one.push([x, r]);
    for (let a = 90; a < 270; a += 6) one.push([r * Math.cos(rad(a)), r * Math.sin(rad(a))]);
    const full = [];
    const whole = Math.floor(laps), part = laps - whole;
    for (let i = 0; i < whole; i += 1) full.push(...one);
    full.push(...one.slice(0, Math.round(one.length * part)));
    full.push(part ? one[Math.round(one.length * part) % one.length] : one[0]);
    // 트랙 가운데가 장소 좌표에 오게(출발 = 아래 직선 시작 · 장소에서 약 90m) 옮기고 돌림.
    return full.map(([x, y]) => rot([x - s / 2, y], rotate));
  },
  /** 타원 한 바퀴 이상(호수 둘레). 출발 = 타원 위 한 점. noise = 둘레 들쭉날쭉(m). */
  ellipse: ({ a, b, rotate = 0, laps = 1, noise = 0, seedOff = 0 }) => {
    const pts = [];
    const n = Math.max(60, Math.round((2 * Math.PI * Math.sqrt((a * a + b * b) / 2)) / 6));
    for (let i = 0; i <= n * laps; i += 1) {
      const th = (i / n) * 2 * Math.PI;
      const k = 1 + (noise ? (noise / Math.max(a, b)) * Math.sin(3 * th + seedOff) * Math.cos(5 * th) : 0);
      pts.push(rot([a * k * Math.cos(th) - a, b * k * Math.sin(th)], rotate));
    }
    return pts;
  },
  /** 들쭉날쭉한 다각형 둘레(공원 한 바퀴). r = 평균 반지름. */
  polygon: ({ r, corners, laps = 1, jag = 0.25, rotate = 0 }, rnd) => {
    const radii = Array.from({ length: corners }, () => r * (1 - jag + 2 * jag * rnd()));
    const corner = (i) => { const th = (i / corners) * 2 * Math.PI; const rr = radii[i % corners]; return [rr * Math.cos(th), rr * Math.sin(th)]; };
    const pts = [];
    for (let l = 0; l < laps; l += 1) for (let i = 0; i < corners; i += 1) {
      const [x1, y1] = corner(i), [x2, y2] = corner(i + 1);
      const seg = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(1, Math.round(seg / 6));
      for (let k = 0; k < steps; k += 1) pts.push([x1 + ((x2 - x1) * k) / steps, y1 + ((y2 - y1) * k) / steps]);
    }
    pts.push(corner(0));
    const [sx, sy] = corner(0);
    return pts.map(([x, y]) => rot([x - sx, y - sy], rotate));
  },
  /** 8자(두 고리가 출발점에서 만남). */
  eight: ({ r, rotate = 0 }) => {
    const pts = [];
    for (let i = 0; i <= 240; i += 1) {
      const th = (i / 240) * 2 * Math.PI;
      pts.push(rot([r * Math.sin(th), r * Math.sin(th) * Math.cos(th)], rotate));
    }
    return pts;
  },
  /** 바둑판 골목: 동 · 북으로 번갈아 block m 씩 steps 번 → 같은 꼴로 되돌아옴. */
  grid: ({ block, steps, rotate = 0 }) => {
    const pts = [[0, 0]];
    let x = 0, y = 0;
    for (let i = 0; i < steps; i += 1) { if (i % 2) y += block; else x += block * 1.4; pts.push([x, y]); }
    const back = pts.slice(0, -1).reverse().map(([px, py]) => [px - 6, py + 6]);
    return [...pts, ...back, [0, 0]].map((p) => rot(p, rotate));
  },
  /** 장소 → 장소: 두 번 꺾인 길. */
  p2p: ({ to, bend = 0.08 }, rnd, origin) => {
    const end = toXY(origin, placeOf(to));
    const len = Math.hypot(end[0], end[1]);
    const [nx, ny] = [end[1] / len, -end[0] / len];
    const o1 = (rnd() - 0.5) * 2 * bend * len, o2 = (rnd() - 0.5) * 2 * bend * len;
    return [[0, 0], [end[0] / 3 + nx * o1, end[1] / 3 + ny * o1], [(2 * end[0]) / 3 + nx * o2, (2 * end[1]) / 3 + ny * o2], end];
  },
};

/** 꼭짓점 사이를 step m 로 촘촘히. */
function densify(pts, step = 2) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i += 1) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 1; k <= n; k += 1) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  return out;
}

function sampler(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  let j = 1;
  const at = (d) => {
    if (d <= 0) return pts[0];
    if (d >= total) return pts[pts.length - 1];
    if (cum[j - 1] > d) j = 1;
    while (cum[j] < d) j += 1;
    const t = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t];
  };
  return { total, at };
}

// ── 앱 솎기 규칙(robom-app domains/tracking/route.ts 와 같은 값) ──
const THIN = { minMove: 10, minMs: 5000, max: 1000 };
function downsample(points, limit) {
  if (points.length <= limit) return points.slice();
  const last = points.length - 1, out = [];
  let prev = -1;
  for (let step = 0; step < limit; step += 1) {
    const i = Math.round((step * last) / (limit - 1));
    if (i === prev) continue;
    prev = i;
    out.push(points[i]);
  }
  return out;
}
function thin(fixes) {
  let pts = [], last = null, scale = 1;
  const t0 = fixes.length ? fixes[0].ms : 0; // 앱처럼 t = 첫 점부터 센 초(GPS 가 늦게 잡히면 세션 시작보다 늦음)
  for (const f of fixes) {
    if (last) {
      const dt = f.ms - last.ms;
      if (dt <= 0) continue;
      if (!(haversine(last, f) >= THIN.minMove * scale || dt >= THIN.minMs * scale)) continue;
    }
    const p = { lat: r5(f.lat), lon: r5(f.lon), t: Math.max(0, Math.round((f.ms - t0) / 1000)) };
    if (f.ele != null) p.ele = Math.round(f.ele * 10) / 10;
    pts.push(p);
    last = f;
    if (pts.length > THIN.max) { pts = downsample(pts, Math.floor(THIN.max / 2)); scale *= 2; }
  }
  return pts.length > THIN.max ? downsample(pts, THIN.max) : pts;
}

// ── 달리기 흉내(1초마다 GPS 한 점) ──
function simulate(spec, rnd) {
  const origin = placeOf(spec.place);
  const raw = SHAPE[spec.shape.type](spec.shape, rnd, origin);
  const path = sampler(densify(raw));
  const fx = spec.fx ?? {};
  const paceAt = (d, sec) => {
    for (const iv of fx.intervals ?? []) if (d >= iv.from * path.total && d < iv.to * path.total) return iv.pace;
    if (fx.runWalk) { const [runS, walkS, walkPace] = fx.runWalk; return sec % (runS + walkS) < runS ? spec.pace : walkPace; }
    if (fx.reps) { const [repM, jogM, fastPace, jogPace] = fx.reps; return d % (repM + jogM) < repM ? fastPace : jogPace; }
    return spec.pace * (1 + 0.04 * Math.sin(d / 700) + 0.02 * Math.sin(sec / 37));
  };
  const stops = (fx.stops ?? []).map((s) => ({ ...s, at: s.at * path.total, done: false }));
  const gaps = (fx.gaps ?? []).map(([a, b]) => [a * path.total, b * path.total]);
  const spikes = new Set();
  const drift = fx.drift ? { from: fx.drift.from * path.total, to: fx.drift.to * path.total, m: fx.drift.m } : null;
  const fixes = [];
  let ms = 0, d = 0, sec = 0, stoppedSec = 0;
  const jitter = fx.jitter ?? 2;
  const ar = { x: 0, y: 0 };
  const emit = (x, y, still) => {
    // 흔들림은 점마다 따로가 아니라 천천히 바뀌는 치우침(AR(1) · ρ 0.97) — 진짜 GPS 처럼 거리가 터무니없이 늘지 않게.
    ar.x = 0.97 * ar.x + 0.243 * gauss(rnd) * jitter; ar.y = 0.97 * ar.y + 0.243 * gauss(rnd) * jitter;
    let jx = ar.x * (still ? 0.8 : 1), jy = ar.y * (still ? 0.8 : 1);
    if (drift && d >= drift.from && d <= drift.to) { const k = Math.sin(((d - drift.from) / (drift.to - drift.from)) * Math.PI); jx += drift.m * k; jy -= drift.m * 0.4 * k; }
    if (spikes.has(fixes.length)) { const a = rnd() * 2 * Math.PI, m = 300 + rnd() * 500; jx += Math.cos(a) * m; jy += Math.sin(a) * m; }
    const p = toLatLon(origin, x + jx, y + jy);
    if (spec.ele) p.ele = spec.ele.base + spec.ele.amp * spec.ele.fn(d, path.total) + gauss(rnd) * 0.4;
    fixes.push({ ...p, ms });
  };
  // 출발 전 서 있기(GPS 잡는 중)
  for (let i = 0; i < (fx.startStill ?? 0); i += 1) { emit(0, 0, true); ms += 1000; sec += 1; stoppedSec += 1; }
  const n = Math.round(path.total * 2);
  for (const k of fx.spikes ?? []) spikes.add(Math.round(k * n * 0.4));
  while (d < path.total) {
    for (const s of stops) if (!s.done && d >= s.at) {
      s.done = true;
      const [x, y] = path.at(d);
      if (s.still) for (let i = 0; i < s.sec; i += 1) { emit(x, y, true); ms += 1000; sec += 1; }
      else { ms += s.sec * 1000; sec += s.sec; } // 손으로 멈춤: 그동안 점 없음
      stoppedSec += s.sec;
    }
    const inGap = gaps.some(([a, b]) => d >= a && d < b);
    if (!inGap) { const [x, y] = path.at(d); emit(x, y, false); }
    d += 1000 / paceAt(d, sec);
    ms += 1000; sec += 1;
  }
  const [ex, ey] = path.at(path.total);
  emit(ex, ey, false);
  for (let i = 0; i < (fx.endStill ?? 0); i += 1) { ms += 1000; sec += 1; stoppedSec += 1; emit(ex, ey, true); }
  return { origin, fixes, stoppedSec, pathM: path.total };
}

// ── 한 기록 ──
const KST = 9 * 3_600_000;
const kstToUtcIso = (local) => new Date(Date.parse(`${local}:00Z`) - KST).toISOString().replace(".000Z", "Z");

function splitsOf(points) {
  const out = [];
  let cum = 0, next = 1000, lastT = 0;
  for (let i = 1; i < points.length; i += 1) {
    const seg = haversine(points[i - 1], points[i]);
    while (cum + seg >= next) {
      const t = points[i - 1].t + ((next - cum) / seg) * (points[i].t - points[i - 1].t);
      out.push({ km: next / 1000, seconds: Math.round(t - lastT) });
      lastT = t; next += 1000;
    }
    cum += seg;
  }
  const rest = cum - (next - 1000);
  if (rest >= 10 && points.length > 1) out.push({ km: Math.round((cum / 1000) * 100) / 100, seconds: Math.round(points[points.length - 1].t - lastT) });
  return out;
}

function regionsOf(points) {
  const out = [];
  for (const p of points) {
    const key = regionAt(SHAPES, p.lat, p.lon);
    if (key && out[out.length - 1] !== key && !out.includes(key)) out.push(key);
  }
  return out;
}

function build(spec, index) {
  const rnd = mulberry32(SEED + index * 7919);
  const sim = simulate(spec, rnd);
  const routePoints = thin(sim.fixes);
  let lengthM = 0, maxGapM = 0, maxGapSec = 0;
  for (let i = 1; i < routePoints.length; i += 1) {
    const g = haversine(routePoints[i - 1], routePoints[i]);
    lengthM += g;
    maxGapM = Math.max(maxGapM, g);
    maxGapSec = Math.max(maxGapSec, routePoints[i].t - routePoints[i - 1].t);
  }
  const first = routePoints[0], last = routePoints[routePoints.length - 1];
  const elapsedSec = Math.round(sim.fixes[sim.fixes.length - 1].ms / 1000); // 세션 시작부터(늦게 잡힌 GPS 앞 시간 포함)
  const movingSec = Math.max(0, elapsedSec - sim.stoppedSec);
  const startedAt = kstToUtcIso(spec.start);
  const end = spec.shape.type === "p2p" ? placeOf(spec.shape.to) : sim.origin;
  return {
    id: spec.id,
    category: spec.cat,
    intent: spec.intent,
    synthetic: true,
    kind: spec.kind ?? "run",
    startedAt,
    completedAt: new Date(Date.parse(startedAt) + elapsedSec * 1000).toISOString().replace(".000Z", "Z"),
    timezoneId: "Asia/Seoul",
    durationMinutes: Math.round(movingSec / 60),
    distanceKm: Math.round(lengthM / 10) / 100,
    movingSec,
    elapsedSec,
    splits: splitsOf(routePoints),
    startPlace: { ref: sim.origin.ref, name: sim.origin.name, kind: sim.origin.kind, lat: sim.origin.lat, lon: sim.origin.lon },
    endPlace: { ref: end.ref, name: end.name, kind: end.kind, lat: end.lat, lon: end.lon },
    regions: regionsOf(routePoints),
    ...(spec.race ? { race: spec.race } : {}),
    facts: {
      pointCount: routePoints.length,
      lengthM: Math.round(lengthM),
      closed: haversine(first, last) < 60,
      under1km: lengthM < 1000,
      maxGapM: Math.round(maxGapM),
      maxGapSec,
      hasEle: routePoints.some((p) => p.ele != null),
    },
    routePoints,
  };
}

// ── 60개 ──
export const SPECS = [
  // 짧은 길(카드 · 짧은 기록 화면 경계: 200m · 60초 · 1km · 가린 뒤 40%)
  { id: "rt01-short-standing", cat: "short", intent: "거의 안 움직임(서서 GPS 흔들림만 · 60초 안) — 짧은 기록 화면 · 길 카드 0", place: "yeouido-hangang", start: "2026-12-05T07:10", pace: 1500, shape: { type: "line", wps: [[0, 0], [8, 3]] }, fx: { startStill: 40, jitter: 3 } },
  { id: "rt02-short-190m", cat: "short", intent: "200m 미만 · 60초 미만 — 짧은 기록 화면", place: "banpo-hangang", start: "2026-12-06T18:20", pace: 260, shape: { type: "line", wps: [[0, 0], [120, 40], [180, 55]] } },
  { id: "rt03-short-500m-outback", cat: "short", intent: "500m 왕복 — 1km 미만이라 길 카드 0(기록 카드만)", place: "jamsil-hangang", start: "2026-12-07T06:40", pace: 330, shape: { type: "outback", bearing: 70, len: 250, wiggle: 8 } },
  { id: "rt04-short-900m-loop", cat: "short", intent: "900m 한 바퀴 — 1km 바로 아래", place: "seokchon-lake", start: "2026-12-08T20:05", pace: 340, shape: { type: "ellipse", a: 160, b: 125, rotate: 20 } },
  { id: "rt05-short-1100m-line", cat: "short", intent: "1.1km 장소→장소(가족공원 → 한강) — 1km 바로 위 · 앞뒤 가림 뒤 남는 길이 40% 경계 근처", place: "yongsan-family-park", start: "2026-12-09T07:00", pace: 360, shape: { type: "p2p", to: "hangang-north-dongjakdaegyo-mapodaegyo", bend: 0.02 } },
  { id: "rt06-short-1600m-loop", cat: "short", intent: "1.6km 한 바퀴 — 가린 뒤 남는 길이 40% 위(길 카드 만들어짐)", place: "uirimji", start: "2026-11-28T16:30", pace: 350, shape: { type: "ellipse", a: 290, b: 220, rotate: -10, noise: 20 } },

  // 왕복
  { id: "rt07-outback-3k-river", cat: "outback", intent: "강변 3km 왕복 — 처음 · 끝이 같은 자리(가림 두 끝이 겹침)", place: "banpo-hangang", start: "2026-12-01T06:20", pace: 330, shape: { type: "outback", bearing: 100, len: 1500, wiggle: 40 } },
  { id: "rt08-outback-5k-river", cat: "outback", intent: "강변 5km 왕복", place: "jamsil-hangang", start: "2026-12-02T19:40", pace: 345, shape: { type: "outback", bearing: 250, len: 2500, wiggle: 60 } },
  { id: "rt09-outback-10k-stream", cat: "outback", intent: "천변 10km 왕복(대전)", place: "gapcheon", start: "2026-11-22T07:30", pace: 320, shape: { type: "outback", bearing: 200, len: 5000, wiggle: 120 } },
  { id: "rt10-outback-other-bank", cat: "outback", intent: "왕복인데 돌아올 때 건너편 길(옆으로 25m) — 선이 두 줄", place: "suyeonggang", start: "2026-11-29T08:00", pace: 335, shape: { type: "outback", bearing: 330, len: 2200, wiggle: 50, lane: 25 } },
  { id: "rt11-outback-turn-loop", cat: "outback", intent: "왕복 끝에 작은 고리(반지름 60m)를 돌고 옴", place: "taehwagang", start: "2026-11-30T17:10", pace: 325, shape: { type: "outback", bearing: 80, len: 2000, wiggle: 40, turnLoop: 60 } },
  { id: "rt12-outback-1600m", cat: "outback", intent: "짧은 왕복 1.6km — 가림 200m 두 번이 같은 곳", place: "jinju-namgang", start: "2026-12-03T06:55", pace: 360, shape: { type: "outback", bearing: 45, len: 800, wiggle: 15 } },

  // 400m 트랙
  { id: "rt13-track-1lap", cat: "track", intent: "트랙 1바퀴(400m) — 짧은 길", place: "sohn-kee-chung-park-track", start: "2026-12-04T19:00", pace: 300, shape: { type: "track", laps: 1, rotate: 15 } },
  { id: "rt14-track-5laps", cat: "track", intent: "트랙 5바퀴 2km — 길이 같은 자리를 겹쳐 지나감", place: "anyang-stadium-track", start: "2026-12-05T20:10", pace: 290, shape: { type: "track", laps: 5, rotate: -30 } },
  { id: "rt15-track-12-5laps", cat: "track", intent: "트랙 12.5바퀴 5km — 끝이 반대쪽 직선", place: "gudeok-stadium-track", start: "2026-12-06T06:30", pace: 280, shape: { type: "track", laps: 12.5, rotate: 60 } },
  { id: "rt16-track-25laps", cat: "track", intent: "트랙 25바퀴 10km — 점 1000개 넘어 반으로 줄인 기록", place: "jochiwon-sports-park-track", start: "2026-11-21T07:00", pace: 285, shape: { type: "track", laps: 25, rotate: 0 } },
  { id: "rt17-track-intervals", cat: "track", intent: "트랙 400m × 8 · 사이 90초 서서 쉼(점이 한 자리에 뭉침)", place: "gangneung-stadium-track", start: "2026-12-08T19:30", pace: 230, shape: { type: "track", laps: 8, rotate: 90 }, fx: { stops: [1, 2, 3, 4, 5, 6, 7].map((k) => ({ at: k / 8, sec: 90, still: true })) } },
  { id: "rt18-track-jitter", cat: "track", intent: "트랙 6바퀴 · GPS 흔들림 6m(트랙 선이 두꺼워짐)", place: "seosan-stadium-track", start: "2026-12-09T20:00", pace: 300, shape: { type: "track", laps: 6, rotate: 35 }, fx: { jitter: 6 } },

  // 한 바퀴
  { id: "rt19-loop-lake-2-5k", cat: "loop", intent: "호수 한 바퀴 2.5km — 처음 = 끝(빈틈 가운데가 집이 되는 꼴을 덧가림으로 흐림)", place: "seokchon-lake", start: "2026-12-10T06:10", pace: 340, shape: { type: "ellipse", a: 450, b: 340, rotate: 30, noise: 25 } },
  { id: "rt20-loop-lake-5k", cat: "loop", intent: "호수 한 바퀴 5km", place: "ilsan-lake", start: "2026-12-11T07:20", pace: 330, shape: { type: "ellipse", a: 900, b: 690, rotate: -15, noise: 40 } },
  { id: "rt21-loop-lake-3laps", cat: "loop", intent: "호수 1.8km × 3바퀴 — 같은 고리를 세 번", place: "suseongmot", start: "2026-11-27T18:40", pace: 335, shape: { type: "ellipse", a: 330, b: 250, rotate: 10, laps: 3, noise: 15 } },
  { id: "rt22-loop-figure8", cat: "loop", intent: "8자 — 출발점에서 길이 엇갈림", place: "olympic-park", start: "2026-11-26T06:50", pace: 345, shape: { type: "eight", r: 900, rotate: 25 } },
  { id: "rt23-loop-polygon-7k", cat: "loop", intent: "들쭉날쭉한 공원 둘레 7km", place: "seoul-forest", start: "2026-11-25T19:15", pace: 325, shape: { type: "polygon", r: 1150, corners: 9, jag: 0.3 } },
  { id: "rt24-loop-end-off", cat: "loop", intent: "한 바퀴인데 끝이 출발에서 약 40m 떨어짐(처음 · 끝 가림이 거의 같은 곳)", place: "yuldong-park", start: "2026-11-24T07:05", pace: 340, shape: { type: "line", wps: [[0, 0], [400, 350], [900, 300], [1100, -200], [700, -650], [150, -500], [-10, -40], [-35, -20]] } },

  // 장소 → 장소 · 곧은 길
  { id: "rt25-p2p-beach-to-beach", cat: "line", intent: "해변 → 해변 장소 사이(처음 ≠ 끝)", place: "haeundae-beach", start: "2026-11-23T06:45", pace: 330, shape: { type: "p2p", to: "gwangalli-beach", bend: 0.06 } },
  { id: "rt26-p2p-stream-to-park", cat: "line", intent: "천변 → 공원(전주) 장소 사이", place: "jeonjucheon", start: "2026-11-22T17:30", pace: 340, shape: { type: "p2p", to: "deokjin-park", bend: 0.1 } },
  { id: "rt27-grid-zigzag", cat: "line", intent: "바둑판 골목 지그재그로 갔다가 같은 꼴로 돌아옴(꺾임 많음 · 단순화 시험)", place: "cheonggyecheon", start: "2026-12-02T12:20", pace: 350, shape: { type: "grid", block: 160, steps: 12, rotate: 10 } },
  { id: "rt28-p2p-gentle-curve", cat: "line", intent: "강 → 호수(춘천) 완만한 굽은 길", place: "soyanggang", start: "2026-12-06T08:10", pace: 335, shape: { type: "p2p", to: "uiamho", bend: 0.15 } },
  { id: "rt29-thin-east-west", cat: "line", intent: "동서로 긴 6km 직선 왕복 — 가로세로 비가 아주 큼(배치 · 빈 쪽 찾기)", place: "ara-waterway", start: "2026-11-21T09:00", pace: 330, shape: { type: "outback", bearing: 90, len: 3000, wiggle: 4, lane: 3 } },

  // 긴 길
  { id: "rt30-long-15k", cat: "long", intent: "강변 15km 왕복", place: "yanghwa-hangang", start: "2026-11-29T06:00", pace: 340, shape: { type: "outback", bearing: 110, len: 7500, wiggle: 200 } },
  { id: "rt31-long-half", cat: "long", intent: "하프 21.1km 왕복", place: "gwangnaru-hangang", start: "2026-11-15T06:30", pace: 330, shape: { type: "outback", bearing: 255, len: 10550, wiggle: 300 } },
  { id: "rt32-long-30k-loop", cat: "long", intent: "30km 큰 둘레(세종) — 점 줄이기 여러 번", place: "sejong-lake", start: "2026-11-08T06:00", pace: 345, shape: { type: "polygon", r: 4700, corners: 14, jag: 0.2 } },
  { id: "rt33-long-full", cat: "long", intent: "풀 42.2km — 21.1km 왕복 두 번(구미 낙동강)", place: "gumi-nakdonggang", start: "2026-11-01T07:00", pace: 360, shape: { type: "outback", bearing: 170, len: 21100, wiggle: 500 } },
  { id: "rt34-long-slow-walkbreaks", cat: "long", intent: "25km 느린 장거리 · 걷기 쉼 섞임(제주 해안)", place: "aewol-coast", start: "2026-11-14T07:30", pace: 420, shape: { type: "outback", bearing: 60, len: 12500, wiggle: 350 }, fx: { runWalk: [1500, 120, 660] } },

  // GPS 흔들림
  { id: "rt35-jitter-mild", cat: "jitter", intent: "흔들림 3m 공원 한 바퀴", place: "boramae-park", start: "2026-12-03T19:20", pace: 335, shape: { type: "ellipse", a: 420, b: 300, rotate: 5, noise: 20 }, fx: { jitter: 3 } },
  { id: "rt36-jitter-heavy", cat: "jitter", intent: "흔들림 15m 천변 왕복(빌딩 · 다리 밑)", place: "anyangcheon", start: "2026-12-04T06:35", pace: 330, shape: { type: "outback", bearing: 20, len: 2500, wiggle: 50 }, fx: { jitter: 15 } },
  { id: "rt37-jitter-spikes", cat: "jitter", intent: "한 점씩 300~800m 튀는 점 3개", place: "yudeungcheon", start: "2026-12-05T17:45", pace: 330, shape: { type: "outback", bearing: 160, len: 3000, wiggle: 60 }, fx: { spikes: [0.2, 0.5, 0.8] } },
  { id: "rt38-jitter-drift", cat: "jitter", intent: "도심 1km 구간에서 길이 40m 옆으로 밀림(빌딩 숲)", place: "cheonggyecheon", start: "2026-12-07T07:15", pace: 340, shape: { type: "outback", bearing: 85, len: 2600, wiggle: 30 }, fx: { drift: { from: 0.15, to: 0.4, m: 40 } } },
  { id: "rt39-jitter-standing-start", cat: "jitter", intent: "출발 전 90초 서서 GPS 잡기 — 출발점에 점이 뭉침", place: "sincheon", start: "2026-12-08T06:05", pace: 330, shape: { type: "outback", bearing: 10, len: 2000, wiggle: 40 }, fx: { startStill: 90, jitter: 4 } },

  // 멈춤
  { id: "rt40-pause-traffic-lights", cat: "pause", intent: "신호등 6번 30~60초 서 있음(점이 한 자리에)", place: "yangjaecheon", start: "2026-12-09T19:00", pace: 335, shape: { type: "grid", block: 220, steps: 8, rotate: -20 }, fx: { stops: [0.12, 0.27, 0.41, 0.55, 0.7, 0.86].map((at, i) => ({ at, sec: 30 + i * 6, still: true })) } },
  { id: "rt41-pause-manual-12min", cat: "pause", intent: "손으로 12분 멈춤 — 그동안 점 없음(시각만 건너뜀)", place: "gapcheon-eco-lake-park", start: "2026-12-10T18:10", pace: 340, shape: { type: "ellipse", a: 700, b: 520, rotate: 40, noise: 30 }, fx: { stops: [{ at: 0.45, sec: 720, still: false }] } },
  { id: "rt42-pause-many-auto", cat: "pause", intent: "짧은 자동 멈춤 10번(8~20초)", place: "wonjucheon", start: "2026-11-30T07:40", pace: 335, shape: { type: "outback", bearing: 300, len: 2800, wiggle: 70 }, fx: { stops: Array.from({ length: 10 }, (_, i) => ({ at: 0.05 + i * 0.09, sec: 8 + ((i * 7) % 13), still: true })) } },
  { id: "rt43-pause-end-standing", cat: "pause", intent: "끝나고 3분 서 있다가 끔 — 도착점에 점이 뭉침", place: "musimcheon", start: "2026-12-01T20:20", pace: 330, shape: { type: "outback", bearing: 190, len: 2400, wiggle: 50 }, fx: { endStill: 180 } },

  // 끊긴 GPS(굴 · 다리 밑) — 점이 건너뜀
  { id: "rt44-gap-underpass-150m", cat: "gap", intent: "다리 밑 150m 끊김", place: "hongjecheon", start: "2026-12-02T06:25", pace: 330, shape: { type: "outback", bearing: 140, len: 2500, wiggle: 40 }, fx: { gaps: [[0.3, 0.33]] } },
  { id: "rt45-gap-tunnel-900m", cat: "gap", intent: "굴 900m 끊김 — 한 번에 900m 건너뜀", place: "bugak-skyway", start: "2026-12-03T07:00", pace: 360, shape: { type: "outback", bearing: 260, len: 3500, wiggle: 80 }, fx: { gaps: [[0.2, 0.33]] } },
  { id: "rt46-gap-late-start", cat: "gap", intent: "GPS 늦게 잡힘 — 첫 점이 출발에서 350m 지나서", place: "bulgwangcheon", start: "2026-12-04T18:30", pace: 335, shape: { type: "outback", bearing: 20, len: 2500, wiggle: 50 }, fx: { gaps: [[0, 0.07]] } },
  { id: "rt47-gap-lost-end", cat: "gap", intent: "끝 250m 신호 잃음 — 마지막 점만 도착에(마지막 한 칸이 김)", place: "oncheoncheon", start: "2026-12-05T06:15", pace: 330, shape: { type: "outback", bearing: 75, len: 2500, wiggle: 40 }, fx: { gaps: [[0.95, 1]] } },

  // 페이스 끝값
  { id: "rt48-pace-slow-walk", cat: "pace", kind: "walk", intent: "걷기 12'/km 3km — 5초 규칙으로 점이 촘촘", place: "namsan-south-loop", start: "2026-12-06T10:00", pace: 720, shape: { type: "outback", bearing: 30, len: 1500, wiggle: 60 } },
  { id: "rt49-pace-run-walk", cat: "pace", intent: "걷뛰 1분/1분 4km", place: "gyeongui-forest", start: "2026-12-07T19:30", pace: 380, shape: { type: "outback", bearing: 300, len: 2000, wiggle: 40 }, fx: { runWalk: [60, 60, 720] } },
  { id: "rt50-pace-very-fast", cat: "pace", intent: "아주 빠름 2'55\"/km 5km", place: "ttukseom-hangang", start: "2026-12-08T06:00", pace: 175, shape: { type: "outback", bearing: 245, len: 2500, wiggle: 50 } },
  { id: "rt51-pace-road-repeats", cat: "pace", intent: "길에서 400m 빠르게(3'00\") · 200m 천천히(7'00\") 반복", place: "sampae-hangang", start: "2026-12-09T06:40", pace: 330, shape: { type: "outback", bearing: 120, len: 2400, wiggle: 40 }, fx: { reps: [400, 200, 180, 420] } },

  // 시·군·구 넘기
  { id: "rt52-border-hangang-south", cat: "border", intent: "한강 남쪽 장소 → 장소: 영등포 → 동작 → 서초", place: "yeouido-hangang", start: "2026-12-10T06:30", pace: 330, shape: { type: "p2p", to: "banpo-hangang", bend: 0.03 } },
  { id: "rt53-border-seoul-gyeonggi", cat: "border", intent: "탄천 서울 송파 → 경기 성남(시 · 도도 넘음)", place: "tancheon-seoul", start: "2026-11-28T07:00", pace: 335, shape: { type: "p2p", to: "bundang-tancheon", bend: 0.04 } },
  { id: "rt54-border-outback", cat: "border", intent: "안양천 왕복이 이웃 구로 넘어갔다 돌아옴", place: "anyangcheon-gwangmyeonggyo-sinjeonggyo", start: "2026-11-27T06:45", pace: 335, shape: { type: "outback", bearing: 330, len: 3500, wiggle: 60 } },
  { id: "rt55-border-loop", cat: "border", intent: "한 바퀴가 구 경계에 걸침(구로 · 양천 · 영등포)", place: "mokgamcheon", start: "2026-11-26T19:10", pace: 340, shape: { type: "ellipse", a: 1500, b: 1100, rotate: 60, noise: 50 } },

  // 대회 날(진짜 대회 출발 장소 · 진짜 대회 날 — 대회 이름 찾기 시험용)
  { id: "rt56-raceday-seongnam-10k", cat: "raceday", intent: "2026-12-12 성남 헤리티지 런 10K 날 · 출발 장소(탄천종합운동장)에서 10.2km 한 바퀴", place: "venue:seongnam-heritage-run", start: "2026-12-12T08:30", pace: 300, shape: { type: "polygon", r: 1700, corners: 8, jag: 0.15, rotate: 200 }, race: { raceId: "seongnam-heritage-run", distance: "10K" } },
  { id: "rt57-raceday-bamseom-half", cat: "raceday", intent: "2026-12-13 밤섬 마라톤 하프 날 · 상암 평화광장 출발 21.3km 왕복", place: "venue:bamseom-marathon", start: "2026-12-13T09:00", pace: 320, shape: { type: "outback", bearing: 250, len: 10650, wiggle: 250 }, race: { raceId: "bamseom-marathon", distance: "하프" } },
  { id: "rt58-raceday-midnight-eve", cat: "raceday", intent: "대회 전날 밤 23:50(한국) 시작 · 자정을 넘김 — 달린 날 = 12-12 라 12-13 대회 아님", place: "venue:bamseom-marathon", start: "2026-12-12T23:50", pace: 340, shape: { type: "ellipse", a: 600, b: 450, rotate: 0, noise: 20 }, race: { raceId: null, distance: null } },

  // 높이
  { id: "rt59-ele-hill-repeats", cat: "elevation", intent: "언덕 300m 오르내리기 × 6(점에 높이 ele)", place: "namsan-north", start: "2026-12-11T06:20", pace: 400, shape: { type: "line", wps: Array.from({ length: 13 }, (_, i) => (i % 2 ? [210, 210] : [0, 0])) }, ele: { base: 120, amp: 45, fn: (d) => Math.abs(Math.sin((d / 300) * (Math.PI / 2))) } },
  { id: "rt60-ele-long-climb", cat: "elevation", intent: "산길 3.5km 오르고 내려옴 · 높이 +260m(점에 ele)", place: "hwangnyeongsan", start: "2026-11-20T07:10", pace: 480, shape: { type: "outback", bearing: 40, len: 3500, wiggle: 250 }, ele: { base: 40, amp: 260, fn: (d, total) => 1 - Math.abs(1 - (2 * d) / total) } },
];

export function buildFixtures() {
  const routes = SPECS.map(build);
  return {
    v: 1,
    note: "만든 시험 길(진짜 사람 기록 아님). scripts/make-route-fixtures.mjs 가 씨앗 고정 난수로 만든다. 출발 · 도착 = 공개 장소(data/places.json · data/race-venues.json). 점 = 앱 ActivityRoutePoint {lat, lon, t(시작 뒤 초)}(+ 높이 시험 길만 ele).",
    seed: SEED,
    count: routes.length,
    routes,
  };
}

/** 한 줄에 길 하나(차이 보기 쉽게). */
export function serialize(data) {
  const { routes, ...head } = data;
  return `{${Object.entries(head).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",")},"routes":[\n${routes.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = serialize(buildFixtures());
  if (process.argv.includes("--check")) {
    const same = readFileSync(OUT, "utf8") === text;
    console.log(same ? "시험 길 파일 = 코드 그대로" : "시험 길 파일이 코드와 달라요 — node scripts/make-route-fixtures.mjs 로 다시 만드세요");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(OUT, text);
  console.log(`시험 길 ${SPECS.length}개 → ${OUT} (${(text.length / 1024).toFixed(0)}KB)`);
}
