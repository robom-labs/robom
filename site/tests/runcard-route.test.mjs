// 인증 카드 길 가림(lib/runcard/route.ts) 시험 — REVISION_v24 §63-A ② · 20-P1.
// 시험 길 60개(tests/support/runcard-routes.mjs · 20-D1 파일이 오면 바꿔 끼움)에서:
// 처음 · 끝 가림 + 덧가림이 결과에 없음 · 같은 기록 = 같은 모양 · 좌표 0 · 점 120개 이하 · 0~1000 정수 · 짧은 길 / 40% 아래 = 없음.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";
import { haversine, loadRoutes } from "./support/runcard-routes.mjs";

register("./support/ts-resolve.mjs", import.meta.url);
const Route = await import("../lib/runcard/route.ts");
const RC = await import("../lib/runcard/index.ts");

const ROUTES = loadRoutes();
const FORBIDDEN = /lat|lon|lng|gpx|hr|kcal|weight|heart|calor|time|speed|ele|alt/i;
const finite = (p) => Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** 결과 JSON 안의 숫자를 모두 꺼내요 */
function numbersIn(value, out = []) {
  if (typeof value === "number") out.push(value);
  else if (Array.isArray(value)) for (const v of value) numbersIn(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) numbersIn(v, out);
  return out;
}
function segDist(c, a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / len2));
  return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]);
}
function keysIn(value, out = []) {
  if (Array.isArray(value)) for (const v of value) keysIn(v, out);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) out.push(k), keysIn(v, out);
  return out;
}

test("시험 길 60개가 있어요(한 바퀴 · 왕복 · 트랙 · 짧은 길 · 끊긴 GPS · 직선 각 10개)", () => {
  assert.equal(ROUTES.length, 60);
  for (const kind of ["loop", "out-and-back", "track", "short", "broken", "straight"]) assert.equal(ROUTES.filter((r) => r.kind === kind).length, 10, kind);
  assert.equal(new Set(ROUTES.map((r) => r.id)).size, 60);
});

test("FNV-1a 와 덧가림: 알려진 값 · 0~100m · 같은 씨앗 = 같은 값", () => {
  assert.equal(Route.fnv1a(""), 0x811c9dc5);
  assert.equal(Route.fnv1a("a"), 0xe40c292c);
  assert.equal(Route.fnv1a("foobar"), 0xbf9cf968);
  const seen = new Set();
  for (let i = 0; i < 300; i += 1) {
    const [a, b] = Route.extraTrim(`rec-${i}`);
    for (const v of [a, b]) assert.ok(Number.isInteger(v) && v >= 0 && v <= 100, `${v}`);
    assert.deepEqual(Route.extraTrim(`rec-${i}`), [a, b]);
    seen.add(a);
  }
  assert.ok(seen.size > 50, "씨앗마다 값이 고르게 달라요");
});

for (const trim of [200, 500, 1000]) {
  test(`길 60개 · 가림 ${trim}m: 앞뒤 가림 + 덧가림이 결과에 없고, 출발 · 도착에서 가림 거리 안의 점이 없어요`, () => {
    let made = 0;
    for (const route of ROUTES) {
      const info = Route.inspectRoute(route.pts, { trim, seed: route.id });
      const { result } = info;
      const real = route.pts.filter(finite);
      if (route.kind === "short") {
        assert.deepEqual(result, { route: null, reason: "too_short" }, route.id);
        continue;
      }
      if (result.route === null) {
        // 트랙(반지름 200m 안에 다 들어감) · 가림 1km 의 짧은 길은 남는 길이 모자라요
        assert.equal(result.reason, "too_little_left", `${route.id}: ${result.reason}`);
        assert.ok(info.keptLength < 0.4 * info.total + 1e-6, `${route.id}: ${info.keptLength} / ${info.total}`);
        continue;
      }
      made += 1;
      const [extraA, extraB] = Route.extraTrim(route.id);
      // ① 길 따라: 남긴 길은 [trim + 덧가림, 전체 − trim − 덧가림] 안
      assert.ok(info.keptFrom >= trim + extraA - 1e-6, `${route.id} 앞 ${info.keptFrom}`);
      assert.ok(info.keptTo <= info.total - trim - extraB + 1e-6, `${route.id} 뒤 ${info.keptTo}`);
      assert.ok(info.keptLength >= 0.4 * info.total, `${route.id} 40%`);
      // ② 둥글게: 남긴 길의 모든 점이 출발 · 도착에서 (trim + 덧가림) 밖
      const S = info.toLocal(real[0]);
      const E = info.toLocal(real[real.length - 1]);
      for (const p of info.kept) {
        assert.ok(Math.hypot(p[0] - S[0], p[1] - S[1]) >= trim + extraA - 0.01, `${route.id} 남긴 길이 출발 가까이`);
        assert.ok(Math.hypot(p[0] - E[0], p[1] - E[1]) >= trim + extraB - 0.01, `${route.id} 남긴 길이 도착 가까이`);
      }
      // ③ 결과 점을 미터로 되돌려도(단순화 15m + 칸 반올림만큼 오차) 출발 · 도착에서 trim 밖
      for (const g of result.route.pts) {
        const p = info.fromGrid(g);
        assert.ok(Math.hypot(p[0] - S[0], p[1] - S[1]) >= trim + extraA - info.metresPerCell, `${route.id} 결과 점이 출발 가까이`);
        assert.ok(Math.hypot(p[0] - E[0], p[1] - E[1]) >= trim + extraB - info.metresPerCell, `${route.id} 결과 점이 도착 가까이`);
      }
      // 점 사이 선도 단순화 허용(15m) + 반 칸 넘게 가림 안으로 들어가지 않아요
      const grid = result.route.pts.map((g) => info.fromGrid(g));
      for (let i = 1; i < grid.length; i += 1) {
        for (const [C, r] of [[S, trim + extraA], [E, trim + extraB]]) {
          assert.ok(segDist(C, grid[i - 1], grid[i]) >= r - Route.SIMPLIFY_M - info.metresPerCell, `${route.id} 선이 가림 안으로`);
        }
      }
      // ④ 미터 자가 라이브러리 밖 자(하버사인)와 맞아요
      const mid = real[Math.floor(real.length / 2)];
      const M = info.toLocal(mid);
      const byHav = haversine(real[0], mid);
      assert.ok(Math.abs(Math.hypot(M[0] - S[0], M[1] - S[1]) - byHav) <= Math.max(0.5, byHav * 0.005), `${route.id} 자`);
    }
    assert.ok(made >= (trim === 200 ? 35 : 20), `길 카드가 만들어진 길 ${made}개`);
  });
}

test("가림 200m: 원래 길의 처음 · 끝 200m 점들과 결과 점들이 겹치지 않아요(결과 점을 미터로 되돌려 비교)", () => {
  for (const route of ROUTES) {
    const info = Route.inspectRoute(route.pts, { trim: 200, seed: route.id });
    if (!info.result.route) continue;
    const [extraA, extraB] = Route.extraTrim(route.id);
    const real = route.pts.filter(finite);
    const local = real.map((p) => info.toLocal(p));
    const S = local[0];
    const E = local[local.length - 1];
    // 원래 길(튀는 점 빼기 전)의 길 따라 처음 · 끝 200m 점들 — 출발 · 도착에서 200m 안에 있어요
    const along = [0];
    for (let i = 1; i < local.length; i += 1) along.push(along[i - 1] + Math.hypot(local[i][0] - local[i - 1][0], local[i][1] - local[i - 1][1]));
    const total = along[along.length - 1];
    const head = local.filter((_, i) => along[i] <= 200);
    const tail = local.filter((_, i) => along[i] >= total - 200);
    assert.ok(head.length > 0 && tail.length > 0, route.id);
    for (const h of head) assert.ok(Math.hypot(h[0] - S[0], h[1] - S[1]) <= 200 + 1e-6, route.id);
    for (const t of tail) assert.ok(Math.hypot(t[0] - E[0], t[1] - E[1]) <= 200 + 1e-6, route.id);
    // 결과 점(꼭짓점)은 단순화로 움직이지 않고 칸 반올림만큼만 움직여요 → 출발 · 도착에서 200m + 덧가림 − 반 칸 밖
    for (const g of info.result.route.pts) {
      const p = info.fromGrid(g);
      assert.ok(Math.hypot(p[0] - S[0], p[1] - S[1]) >= 200 + extraA - info.metresPerCell, `${route.id} 출발`);
      assert.ok(Math.hypot(p[0] - E[0], p[1] - E[1]) >= 200 + extraB - info.metresPerCell, `${route.id} 도착`);
      const nearestHead = Math.min(...head.map((h) => Math.hypot(h[0] - p[0], h[1] - p[1])), ...tail.map((h) => Math.hypot(h[0] - p[0], h[1] - p[1])));
      assert.ok(nearestHead > 0, `${route.id} 결과 점이 가린 점 위에`);
    }
  }
});

test("같은 기록 = 같은 모양 · 다른 기록 = 덧가림이 달라요", () => {
  for (const route of ROUTES) {
    const a = RC.maskRoute(route.pts, { trim: 200, seed: route.id });
    const b = RC.maskRoute(route.pts.map((p) => [p[0], p[1]]), { trim: 200, seed: route.id });
    assert.deepEqual(a, b, route.id);
    assert.equal(JSON.stringify(a), JSON.stringify(b));
  }
  const loop = ROUTES.find((r) => r.kind === "loop");
  const shapes = new Set(["x1", "x2", "x3", "x4", "x5"].map((seed) => JSON.stringify(RC.maskRoute(loop.pts, { trim: 200, seed }).route.pts)));
  assert.ok(shapes.size > 1, "씨앗이 다르면 덧가림이 달라 모양이 달라요");
});

test("결과에는 좌표 · 시각 · 속도 · 높이가 없어요: 0~1000 정수 점 120개 이하 · ar · trim 만", () => {
  for (const route of ROUTES) {
    for (const trim of [0, 200, 500, 1000]) {
      const { route: out } = RC.maskRoute(route.pts, { trim, seed: route.id });
      if (!out) continue;
      assert.deepEqual(Object.keys(out).sort(), ["ar", "pts", "trim"]);
      assert.equal(out.trim, trim);
      assert.ok(out.pts.length >= 2 && out.pts.length <= 120, `${route.id} 점 ${out.pts.length}`);
      for (const p of out.pts) {
        assert.equal(p.length, 2);
        for (const v of p) assert.ok(Number.isInteger(v) && v >= 0 && v <= 1000, `${route.id} ${v}`);
      }
      assert.ok(Math.max(...out.pts.flat()) === 1000, "긴 변이 0~1000 을 다 써요");
      assert.ok(Number.isFinite(out.ar) && out.ar > 0, `${route.id} ar ${out.ar}`);
      const json = JSON.stringify(out);
      for (const key of keysIn(JSON.parse(json))) assert.ok(!FORBIDDEN.test(key) || key === "trim", `${route.id} 이름 ${key}`);
      // 정수가 아닌 숫자는 ar 하나뿐이고, 어느 위도 · 경도와도 같지 않아요
      const floats = numbersIn(JSON.parse(json)).filter((n) => !Number.isInteger(n));
      assert.ok(floats.length <= 1, `${route.id} 소수 ${floats}`);
      for (const n of floats) {
        for (const p of route.pts.filter(finite)) {
          assert.ok(Math.abs(n - p[0]) > 1e-4 && Math.abs(n - p[1]) > 1e-4, `${route.id} 좌표처럼 보이는 숫자 ${n}`);
        }
      }
      assert.ok(!/\d+\.\d{4,}/.test(json), `${route.id} 긴 소수 없음`);
    }
  }
});

test("가림 끔(0): 덧가림도 없고 길 전체 · 출발 점이 그대로", () => {
  const route = ROUTES.find((r) => r.kind === "loop");
  const info = Route.inspectRoute(route.pts, { trim: 0, seed: route.id });
  assert.ok(info.result.route);
  assert.equal(info.keptFrom, 0);
  assert.ok(Math.abs(info.keptTo - info.total) < 1e-6);
  assert.ok(Math.abs(info.keptLength - info.total) < 1e-6);
});

test("짧은 길 · 40% 아래 = 길 카드 없음(까닭과 함께)", () => {
  const line = (metres) => {
    const pts = [];
    for (let m = 0; m <= metres; m += 10) pts.push([37.5 + (m / 6371008.8) * (180 / Math.PI), 127]);
    return pts;
  };
  assert.deepEqual(RC.maskRoute(line(990), { seed: "a" }), { route: null, reason: "too_short" });
  assert.deepEqual(RC.maskRoute(line(990), { trim: 0, seed: "a" }), { route: null, reason: "too_short" }, "끔이어도 1km 아래는 없음");
  // 1.2km · 가림 500m → 남는 길 ≤ 200m(17%)
  assert.deepEqual(RC.maskRoute(line(1200), { trim: 500, seed: "a" }), { route: null, reason: "too_little_left" });
  // 1.2km · 가림 200m → 남는 길 600~800m(50~67%) → 있음
  assert.ok(RC.maskRoute(line(1200), { trim: 200, seed: "a" }).route);
  // 3km · 가림 1km → 남는 길 ≤ 1km(33%)
  assert.equal(RC.maskRoute(line(3000), { trim: 1000, seed: "a" }).reason, "too_little_left");
  // 한 바퀴 3km 를 가림 200m 로 → 있음
  assert.ok(RC.maskRoute(ROUTES.find((r) => r.kind === "loop").pts, { trim: 200, seed: "a" }).route);
});

test("끊긴 GPS · 같은 점 · 길이 0 · 이상한 값에도 던지지 않아요", () => {
  const P = [37.5, 127];
  const cases = [
    [[], "no_points"],
    [[P], "no_points"],
    [[P, P, P, P], "too_short"],
    [[[Number.NaN, 1], [2, Number.POSITIVE_INFINITY]], "no_points"],
    [[[91, 0], [-91, 0]], "no_points"],
    [null, "no_points"],
    [undefined, "no_points"],
  ];
  for (const [pts, reason] of cases) assert.deepEqual(RC.maskRoute(pts, { seed: "x" }), { route: null, reason }, JSON.stringify(pts));
  // 물체 꼴 {lat, lon} · {lat, lng} 도 받아요
  const loop = ROUTES.find((r) => r.kind === "loop");
  const asObj = loop.pts.map(([lat, lon]) => ({ lat, lon }));
  const asLng = loop.pts.map(([lat, lon]) => ({ lat, lng: lon }));
  const want = RC.maskRoute(loop.pts, { seed: loop.id });
  assert.deepEqual(RC.maskRoute(asObj, { seed: loop.id }), want);
  assert.deepEqual(RC.maskRoute(asLng, { seed: loop.id }), want);
  // 모르는 가림 값 → 기본 200m 로(더 가리는 쪽)
  assert.deepEqual(RC.maskRoute(loop.pts, { trim: 123, seed: loop.id }), want);
  // 아주 긴 길(점 3만 개)도 120개 이하로
  const long = [];
  for (let i = 0; i < 30000; i += 1) long.push([37.5 + i * 0.00002 + 0.0003 * Math.sin(i / 7), 127 + 0.002 * Math.sin(i / 300)]);
  const out = RC.maskRoute(long, { seed: "long" }).route;
  assert.ok(out && out.pts.length <= 120 && out.pts.length >= 10, `${out?.pts.length}`);
});

test("튀는 점(GPS 튐)은 길이 · 모양에서 빠져요", () => {
  const pts = [];
  for (let m = 0; m <= 3000; m += 10) pts.push([37.5 + (m / 6371008.8) * (180 / Math.PI), 127]);
  const clean = Route.inspectRoute(pts, { seed: "s" });
  const spiky = pts.slice();
  spiky.splice(150, 0, [37.5 + 0.0135, 127 + 0.02]); // 2km 쯤 튄 점 하나
  const info = Route.inspectRoute(spiky, { seed: "s" });
  assert.ok(Math.abs(info.total - clean.total) < 1, `${info.total} vs ${clean.total}`);
  assert.deepEqual(info.result, clean.result);
});

test("북쪽이 위 · 비율(ar) 그대로", () => {
  // 북쪽으로 2km 간 뒤 동쪽으로 1km: 가로 ÷ 세로 ≈ 0.5
  const pts = [];
  const dLat = (m) => (m / 6371008.8) * (180 / Math.PI);
  const dLon = (m) => dLat(m) / Math.cos((37.5 * Math.PI) / 180);
  for (let m = 0; m <= 2000; m += 10) pts.push([37.5 + dLat(m), 127]);
  for (let m = 10; m <= 1000; m += 10) pts.push([37.5 + dLat(2000), 127 + dLon(m)]);
  const { route } = RC.maskRoute(pts, { trim: 0, seed: "n" });
  assert.ok(Math.abs(route.ar - 0.5) < 0.01, `${route.ar}`);
  const first = route.pts[0];
  const last = route.pts[route.pts.length - 1];
  assert.deepEqual(first, [0, 1000], "출발 = 아래 왼쪽(남쪽 = 아래)");
  assert.deepEqual(last, [500, 0], "도착 = 위 오른쪽");
});
