// 정모 자리의 이름을 우리 지도 자료(OpenStreetMap)에서 찾는다: 아파트 단지와 동 번호, 이름난 건물, 숙소, 공원, 역 출구(말씀 529).
// 자료는 public/geo/near/ 의 작은 조각(scripts/build-near.py). 핀이 있는 조각 하나만 받는다. 화면 이름은 부르지 않는 셈만 둔다.
const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", V = Object.fromEntries([...AL].map((c, i) => [c, i]));
/** 글로 줄인 테두리를 [위, 오른쪽, …](소수 다섯째 자리, 조각의 왼쪽 아래에서)로. */
export const ring = (s) => {
  const o = [];
  for (let i = 0, y = 0, x = 0, k = 0; i < s.length; k ^= 1) {
    let v = 0, h = 0, c;
    do { c = V[s[i++]]; v |= (c & 31) << h; h += 5; } while (c & 32);
    v = v & 1 ? -((v + 1) >> 1) : v >> 1;
    if (k) o.push(y, x += v); else y += v;
  }
  return o;
};
const inside = (R, y, x) => { let c = false; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if (R[i] > y !== R[j] > y && x < (R[j + 1] - R[i + 1]) * (y - R[i]) / (R[j] - R[i]) + R[i + 1]) c = !c; return c; };
const M = 1.112; // 소수 다섯째 자리 하나가 몇 m
/** 테두리까지 몇 m(k 는 경도를 줄이는 비). */
const edge = (R, y, x, k) => {
  let m = 1e9;
  for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) {
    const ax = (R[j + 1] - x) * k, ay = R[j] - y, dx = (R[i + 1] - R[j + 1]) * k, dy = R[i] - R[j], t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return m * M;
};
/** 땅속에 있는 것은 모이는 자리가 아니다. 그 위의 역이나 길 이름이 맞다. */
const UNDER = /지하 ?(쇼핑|상가|도상가|상점|주차장|차도|보도|공간)/;
/** 받은 조각을 셈하기 좋게: 무엇(k), 이름(n), 동(d), 테두리(R), 네모(b), 넓이(s). */
export const open = (j) => {
  const F = [], add = (k, n, d, e) => { const R = ring(e), b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < R.length; i += 2) { b[0] = Math.min(b[0], R[i]); b[1] = Math.min(b[1], R[i + 1]); b[2] = Math.max(b[2], R[i]); b[3] = Math.max(b[3], R[i + 1]); } F.push({ k, n: j.n[n] || "", d, R, b, s: (b[2] - b[0]) * (b[3] - b[1]) }); };
  for (const [n, d, e] of j.a) add("a", n, d, e);
  for (const e of j.r) add("r", -1, "", e);
  for (const k of ["h", "b", "g", "c"]) for (const [n, e] of j[k]) if (!UNDER.test(j.n[n])) add(k, n, "", e);
  return { o: j.o, F, P: j.p.filter((p) => !UNDER.test(j.n[p[1]])).map(([k, n, y, x]) => ({ k, n: j.n[n], y, x })) };
};
/** 글자 너비(한글 하나가 1). */
const wide = (s) => [...s].reduce((n, c) => n + (c > "\u1100" ? 1 : c === " " ? 0.3 : 0.62), 0);
/** 긴 단지 이름을 줄인다: 끝의 「아파트」, 그래도 길면 앞의 마을 이름, 그래도 길면 줄임표. 동 번호는 늘 남긴다. */
export const short = (n, tail = "") => {
  if (n.length > 13) n = n.replace(/ ?아파트(?= |$)/, "").trim() || n;
  while (n.length > 15) { const i = n.indexOf(" "); if (i < 0 || n.length - i - 1 < 6) break; n = n.slice(i + 1); }
  if (wide(n + tail) > 17.5) { while (wide(n + tail) > 16.5) n = n.slice(0, -1); n = `${n.trim()}…`; }
  return n + tail;
};
const label = (f) => (f.k === "a" ? short(f.n, `${f.d ? ` ${f.d}동` : ""} 앞`) : f.k === "h" ? (f.n ? short(f.n, " 앞") : "") : short(f.n));
/** 그 자리의 이름. sure: 그 건물, 단지, 출구. near: 공원과 바로 옆 건물(역이나 로봄 장소가 먼저다). */
export const nameIn = (T, at) => {
  const y = Math.round(at[0] * 1e5) - T.o[0], x = Math.round(at[1] * 1e5) - T.o[1], k = Math.cos((at[0] * Math.PI) / 180), by = (L) => L.reduce((p, q) => (!p || q.s < p.s ? q : p), null);
  const B = T.F.filter((f) => y > f.b[0] - 60 && y < f.b[2] + 60 && x > f.b[1] - 70 && x < f.b[3] + 70), I = B.filter((f) => inside(f.R, y, x)), P = T.P.map((p) => [Math.hypot(p.y - y, (p.x - x) * k) * M, p]).filter((p) => p[0] < 40).sort((p, q) => p[0] - q[0]);
  const exit = P.find((p) => p[1].k === "x");
  if (exit?.[0] < 15) return { sure: short(exit[1].n) };
  const site = by(I.filter((f) => f.k === "c")), home = by(I.filter((f) => "ahbr".includes(f.k))), D = B.filter((f) => "ahb".includes(f.k) && f.n).map((f) => [f === home ? 0 : edge(f.R, y, x, k), f]).sort((p, q) => p[0] - q[0]);
  if (home?.n) return { sure: label(home) };
  if (!home && D[0]?.[0] < 12) return { sure: label(D[0][1]) };
  if (site) { const d = D.find((q) => q[1].k === "a"); return { sure: d?.[0] < 45 && d[1].d ? label(d[1]) : short(site.n, " 앞") }; }
  const park = by(I.filter((f) => f.k === "g"));
  if (park) return { near: short(park.n) };
  if (home) return { home: 1 }; // 이름 없는 집
  if (exit) return { near: short(exit[1].n) };
  const p = P.find((q) => q[1].k !== "x"), b = D[0]?.[0] < 40 ? D[0] : null;
  if (p && (!b || p[0] < b[0])) return { near: p[1].k === "h" ? short(p[1].n, " 앞") : short(p[1].n) };
  if (b) return { near: label(b[1]) };
  const c = T.F.filter((f) => f.k === "c" && y > f.b[0] - 40 && y < f.b[2] + 40 && x > f.b[1] - 45 && x < f.b[3] + 45).map((f) => [edge(f.R, y, x, k), f.n]).sort((p, q) => p[0] - q[0])[0];
  return { near: c?.[0] < 30 ? short(c[1], " 앞") : "" }; // 단지 바로 옆 길
};
/**
 * 저장할 자리: 서버가 적는 눈금(소수 넷째, 약 10m) 가운데 집과 숙소 밖에서 가장 가까운 곳. 화면의 핀은 그대로 둔다.
 * 집에서 2m 떨어진 눈금이 먼저이고, 좁은 골목이라 없으면 집 바로 옆 눈금. 집 밖을 가리켰으면 10m 안에서 찾는다(530).
 */
export const outOf = (T, at) => {
  const Y = Math.round(at[0] * 1e4), X = Math.round(at[1] * 1e4), k = Math.cos((at[0] * Math.PI) / 180), H = T.F.filter((f) => "arh".includes(f.k)), L = [];
  for (let a = -18; a <= 18; a++) for (let b = -22; b <= 22; b++) L.push([Math.hypot(Y + a - at[0] * 1e4, (X + b - at[1] * 1e4) * k) * 10 * M, (Y + a) * 10 - T.o[0], (X + b) * 10 - T.o[1], Y + a, X + b]);
  L.sort((p, q) => p[0] - q[0]);
  const free = (gap) => ([, y, x]) => !H.some((f) => y > f.b[0] - 3 && y < f.b[2] + 3 && x > f.b[1] - 3 && x < f.b[3] + 3 && (inside(f.R, y, x) || (gap && edge(f.R, y, x, k) < gap))) && !T.P.some((p) => p.k === "h" && Math.hypot(p.y - y, (p.x - x) * k) * M < 12);
  const most = free(0)([0, at[0] * 1e5 - T.o[0], at[1] * 1e5 - T.o[1]]) ? 10 : 25, near = L.filter((q) => q[0] <= most), g = near.find(free(2)) || near.find(free(0.5)) || near.find(free(0)) || L.find(free(2)) || L[0];
  return [g[3] / 1e4, g[4] / 1e4];
};
/**
 * 만나는 곳 지도의 크기(534). 핀 둘레에 읽을 수 있는 이름이 둘 이상 보이게: 보통은 길모퉁이까지 보이는 NEAR,
 * 둘레(약 650m x 370m)에 집, 가게, 역 출구가 드문 산과 깊은 공원은 한 단계 멀리 FAR.
 */
export const NEAR = 15.8, FAR = 14.8;
export const zoomIn = (T, at) => {
  const y = Math.round(at[0] * 1e5) - T.o[0], x = Math.round(at[1] * 1e5) - T.o[1], wide = 294 / Math.cos((at[0] * Math.PI) / 180), S = new Set(), add = (a, b, n) => { if (n && Math.abs(b - x) < wide && a - y < 137 && y - a < 196) S.add(n); };
  for (const p of T.P) add(p.y, p.x, p.n);
  for (const f of T.F) if ("ach".includes(f.k)) add((f.b[0] + f.b[2]) / 2, (f.b[1] + f.b[3]) / 2, f.n);
  return S.size > 3 ? NEAR : FAR;
};
/** 조각의 이름: 한 칸은 0.025도. 큰 칸(0.2도)부터 잘게 나뉘어 있어 있는 것을 찾는다. */
export const tileOf = (keys, at) => { const i = Math.floor(at[0] * 40 + 1e-7), j = Math.floor(at[1] * 40 + 1e-7); for (const [c, s] of [["d", 1], ["c", 2], ["b", 4], ["a", 8]]) { const k = `${c}${i - (i % s)}_${j - (j % s)}`; if (keys.has(k)) return k; } return ""; };
/** 화면이 쓰는 것: name(자리) 은 받은 것이 있을 때만 바로 답하고, ready(자리) 는 그 조각을 받는다. */
export const nearNames = (get) => {
  const T = new Map(), W = new Map();
  let keys = null, asked = null;
  const ready = async (at) => {
    asked ??= get("index").then((L) => { keys = new Set(L); }).catch(() => { asked = null; });
    await asked;
    const k = keys && tileOf(keys, at);
    if (!k || T.has(k)) return;
    if (!W.has(k)) W.set(k, get(k).then((j) => { if (T.size > 5) T.delete(T.keys().next().value); T.set(k, open(j)); }).catch(() => {}).finally(() => W.delete(k)));
    await W.get(k);
  };
  const tile = (at) => keys && T.get(tileOf(keys, at));
  const Z = new Map(), id = (at) => at.join();
  /** 지도의 크기. 아직 모르면 null. 한 번 정한 크기는 바꾸지 않는다(보는 동안 지도가 움직이지 않게). */
  const zoom = (at) => { if (!Z.has(id(at))) { const t = tile(at); if (t) Z.set(id(at), zoomIn(t, at)); else if (keys && !tileOf(keys, at)) Z.set(id(at), FAR); } return Z.get(id(at)) ?? null; };
  /** 크기가 정해질 때까지 기다린다. ms 안에 자료가 안 오면 NEAR. */
  const zoomed = (at, ms = 700) => Promise.race([ready(at), new Promise((r) => setTimeout(r, ms))]).then(() => { if (zoom(at) === null) Z.set(id(at), NEAR); return zoom(at); });
  return { ready, zoom, zoomed, name: (at) => { const t = tile(at); return t ? nameIn(t, at) : null; }, out: (at) => { const t = tile(at); return t ? outOf(t, at) : [Math.round(at[0] * 1e4) / 1e4, Math.round(at[1] * 1e4) / 1e4]; } };
};
