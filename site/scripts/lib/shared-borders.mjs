// 맞닿은 경계를 같이 줄이기(19-D1 · §57): 행정동 고리들을 이웃과 나누는 "변 조각"(갈림점에서 갈림점까지)으로 자르고
// 조각마다 한 번만 Douglas-Peucker 로 줄인다(선분까지 거리 · 경도는 cos 위도). 이웃 두 고리가 같은 선을 쓰므로 줄인 뒤에도
// 틈 · 겹침이 없다. 그 뒤 묶음(동 · 시·군·구)마다 dissolve 하면 안쪽 변이 똑같이 지워져, 동 경계(build-dong-shapes.mjs)와
// 시·군·구 경계(build-region-shapes.mjs)가 같은 선 위에 놓인다. 두 스크립트가 이 파일 하나를 같이 쓴다.
// 좌표는 정수 [위도, 경도](1e-5도 단위).

const Q = 1e5;
const M_PER_UNIT = 1.11195; // 1e-5도(위도) ≈ 1.11195m

/** 정수 좌표 [위도, 경도] 하나를 수 하나로(Map 열쇠용). 경도 정수는 2^25 보다 작다. */
export const pack = (p) => p[0] * 33554432 + p[1];

/** 같은 묶음 안에서 두 번(서로 반대 방향) 나오는 변은 안쪽 경계 → 지운다. 남은 변을 이어 닫힌 고리로. 잃은 변 수도 돌려준다. */
export function dissolve(rings) {
  const count = new Map();
  const edges = [];
  for (const ring of rings) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i], b = ring[i + 1];
      const ka = pack(a), kb = pack(b);
      if (ka === kb) continue;
      const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      count.set(k, (count.get(k) ?? 0) + 1);
      edges.push([a, b, k]);
    }
  }
  const out = new Map();
  let kept = 0;
  for (const [a, b, k] of edges) {
    if (count.get(k) !== 1) continue;
    kept++;
    const s = pack(a);
    if (!out.has(s)) out.set(s, { p: a, next: [] });
    out.get(s).next.push(b);
  }
  const result = [];
  let used = 0;
  for (const [start, node] of out) {
    while (node.next.length) {
      const ring = [node.p];
      let cur = start;
      for (let guard = 0; guard < 1e7; guard++) {
        const n = out.get(cur);
        if (!n || !n.next.length) break;
        const nb = n.next.pop();
        ring.push(nb);
        used++;
        cur = pack(nb);
        if (cur === start) break;
      }
      if (ring.length >= 4 && pack(ring[ring.length - 1]) === start) result.push(ring);
    }
  }
  return { rings: result, lostEdges: kept - used };
}

/** 점 p 에서 선분 ab 까지 거리(m). */
function segDist(p, a, b, kx) {
  const ay = a[0] * M_PER_UNIT, ax = a[1] * M_PER_UNIT * kx;
  const by = b[0] * M_PER_UNIT - ay, bx = b[1] * M_PER_UNIT * kx - ax;
  const py = p[0] * M_PER_UNIT - ay, px = p[1] * M_PER_UNIT * kx - ax;
  const len = by * by + bx * bx;
  const t = len ? Math.max(0, Math.min(1, (py * by + px * bx) / len)) : 0;
  return Math.hypot(py - t * by, px - t * bx);
}

/** 열린 선(양 끝 고정)을 tol m 로 줄인다. */
function simplifyLine(pts, tol) {
  if (pts.length <= 2) return pts;
  const kx = Math.cos((pts[0][0] / Q) * Math.PI / 180);
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let best = -1, bestD = tol;
    for (let i = s + 1; i < e; i++) {
      const d = segDist(pts[i], pts[s], pts[e], kx);
      if (d > bestD) { bestD = d; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** 닫힌 고리(닫는 점 없음, 0번 고정)를 줄인다 — 0번에서 가장 먼 점으로 둘로 나눠 줄이고, 적어도 세 점은 남긴다. */
function simplifyClosed(pts, tol) {
  if (pts.length <= 3) return pts;
  const kx = Math.cos((pts[0][0] / Q) * Math.PI / 180);
  let far = 1, farD = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = segDist(pts[i], pts[0], pts[0], kx);
    if (d > farD) { farD = d; far = i; }
  }
  const a = simplifyLine(pts.slice(0, far + 1), tol);
  const b = simplifyLine([...pts.slice(far), pts[0]], tol);
  let out = [...a, ...b.slice(1, -1)];
  if (out.length < 3) {
    let third = -1, thirdD = -1;
    for (let i = 1; i < pts.length; i++) {
      if (i === far) continue;
      const d = segDist(pts[i], pts[0], pts[far], kx);
      if (d > thirdD) { thirdD = d; third = i; }
    }
    out = [pts[0], pts[Math.min(far, third)], pts[Math.max(far, third)]];
  }
  return out;
}

/**
 * 닫힌 정수 고리들(마지막 점 = 첫 점)을 맞닿은 변 조각마다 한 번씩 tol m 로 줄인다. 같은 순서 · 같은 꼴(닫힌 고리)로 돌려준다.
 * 줄여서 두 점 이하로 무너진 고리는 따로 줄인다(fallback 수에 셈 — 이 고리만 이웃과 선이 다를 수 있음).
 */
export function simplifyShared(rings, tol) {
  const open = rings.map((r) => r.slice(0, -1));
  // 갈림점: 여러 고리에서 서로 다른 이웃 쌍으로 나오는 점(TopoJSON 과 같은 방법).
  const JUNCTION = -1;
  const seen = new Map();
  for (const r of open) {
    const n = r.length;
    for (let i = 0; i < n; i++) {
      const k = pack(r[i]);
      const a = pack(r[(i + n - 1) % n]), b = pack(r[(i + 1) % n]);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const was = seen.get(k);
      if (was === undefined) seen.set(k, [lo, hi]);
      else if (was !== JUNCTION && (was[0] !== lo || was[1] !== hi)) seen.set(k, JUNCTION);
    }
  }
  const isJunction = (p) => seen.get(pack(p)) === JUNCTION;
  const cache = new Map();
  const stats = { arcs: 0, pointsIn: 0, pointsOut: 0, fallback: 0 };
  const arcSimplified = (arc) => {
    const m = arc.length - 1;
    const f0 = pack(arc[0]), f1 = pack(arc[1]), b0 = pack(arc[m]), b1 = pack(arc[m - 1]);
    const forward = f0 < b0 || (f0 === b0 && f1 <= b1);
    const key = forward ? `${f0},${f1},${m}` : `${b0},${b1},${m}`;
    let s = cache.get(key);
    if (!s) {
      s = simplifyLine(forward ? arc : [...arc].reverse(), tol);
      cache.set(key, s);
      stats.arcs++; stats.pointsIn += arc.length; stats.pointsOut += s.length;
    }
    return forward ? s : [...s].reverse();
  };
  const closedSimplified = (ring) => {
    let start = 0;
    for (let i = 1; i < ring.length; i++) if (pack(ring[i]) < pack(ring[start])) start = i;
    const n = ring.length;
    const forward = pack(ring[(start + 1) % n]) <= pack(ring[(start + n - 1) % n]);
    const rot = [];
    for (let i = 0; i < n; i++) rot.push(ring[(start + (forward ? i : n - i)) % n]);
    const key = `R${pack(rot[0])},${pack(rot[1])},${n}`;
    let s = cache.get(key);
    if (!s) {
      s = simplifyClosed(rot, tol);
      cache.set(key, s);
      stats.arcs++; stats.pointsIn += n; stats.pointsOut += s.length;
    }
    return s;
  };
  const result = open.map((ring) => {
    const n = ring.length;
    const js = [];
    for (let i = 0; i < n; i++) if (isJunction(ring[i])) js.push(i);
    let out;
    if (!js.length) out = closedSimplified(ring);
    else {
      out = [];
      for (let t = 0; t < js.length; t++) {
        const from = js[t], to = t + 1 < js.length ? js[t + 1] : js[0] + n;
        const arc = [];
        for (let i = from; i <= to; i++) arc.push(ring[i % n]);
        const s = arcSimplified(arc);
        for (let i = 0; i < s.length - 1; i++) out.push(s[i]);
      }
    }
    if (new Set(out.map(pack)).size < 3) { stats.fallback++; out = simplifyClosed(ring, tol); }
    return [...out, out[0]];
  });
  return { rings: result, stats };
}
