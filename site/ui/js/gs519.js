/* 운동 설정(말씀 519)의 셈. 동작마다 횟수, 세트, 세트 사이, 동작 사이를 쥐고, 차례표와 시간이 모두 여기서 나온다.
   운동 id 끝의 「.gs:」 조각에 적는다. 그래서 훈련 계획, 이어 하기, PC와 휴대폰이 저절로 같은 값을 쓴다.
   gs:<순서>_<처음 분>_<처음 세트>_<동작>-<세트>-<세트 사이>-<동작 사이>-<처음 횟수>… (처음 것이 0이면 로봄이 정한 값) */
const GS = (() => {
  const F = [["v", "횟수"], ["n", "세트"], ["s", "세트 사이"], ["m", "동작 사이"]];
  const PK = { v: [8, 10, 12, 15, 20], h: [15, 30, 45, 60, 90], n: [1, 2, 3, 4, 5], s: [0, 30, 60, 90, 120], m: [0, 30, 60, 90, 120] };
  const hold = (k) => !!MOVES[k].hold, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, a, b, d) => Number.isFinite(+v) && v !== "" ? clamp(Math.round(+v), a, b) : d;
  const copy = (c) => ({ ...c, L: c.L.map((z) => ({ ...z })) });
  /** 처음 값: 로봄이 정해 준 횟수, 세트, 휴식. o: 계획에 따로 적힌 { rd, mv, vs } */
  const base = (id, o = {}) => {
    const x = SET(id), q = x.q || [], rd = o.rd || x.rd || SRD(x.id), mv = (o.mv || x.mv || q.map((z) => z.k)).filter((k) => MOVES[k]), rs = mv.length < 2 ? 60 : x.rs || 18;
    return { id, o: "c", L: mv.map((k, i) => ({ k, v: o.vs && o.vs[i] || (q.find((z) => z.k === k) || {}).v || sbase(k), n: rd, s: rs, m: rs })) };
  };
  const parse = (t) => {
    const [o, m, rd, ...L] = String(t || "").split("_"), M = {};
    if (!/^[cs]$/.test(o)) return null;
    for (const z of L) {
      const [k, n, s, g, v] = z.split("-");
      if (MOVES[k]) M[k] = { n: num(n, 1, 10, 2), s: num(s, 0, 300, 20), m: num(g, 0, 300, 20), v0: num(v, 0, 120, 0) };
    }
    return Object.keys(M).length ? { o, m0: num(m, 0, 60, 0), rd0: num(rd, 0, 10, 0), M } : null;
  };
  /** xset이 부른다: id에 적힌 설정을 푼다 */
  const read = (id, p) => {
    const g = parse(p.vs.gs);
    if (!g || !p.mv.length) return null;
    const d = Object.values(g.M)[0];
    return { id, o: g.o, L: p.mv.map((k) => { const z = g.M[k] || d; return { k, v: num(p.vs[k], hold(k) ? 10 : 4, hold(k) ? 120 : 40, sbase(k)), n: z.n, s: z.s, m: z.m }; }) };
  };
  const of = (id, o) => { const x = SET(id); return x.gs && !(o && (o.rd || o.mv)) ? copy(x.gs) : base(id, o); };
  /** 고치기 전의 운동 */
  const home = (id) => {
    const p = /^x\d/.test(id) ? xpar(id) : null, g = p && parse(p.vs.gs);
    if (!g) return id;
    if (p.by === "s") return p.g;
    const vs = {};
    for (const k of p.mv) if (g.M[k] && g.M[k].v0) vs[k] = g.M[k].v0;
    if (g.rd0) vs.rd = g.rd0;
    if (p.vs.rs) vs.rs = p.vs.rs;
    return xstr(g.m0 || p.m, p.by, p.g, p.mv, vs);
  };
  const body = (c) => JSON.stringify([c.o, c.L.map((z) => [z.k, z.v, z.n, z.s, z.m])]);
  /** 차례표. 진행과 시간이 모두 여기서 나온다 */
  const steps = (c) => {
    const st = [], put = (z, r, rest) => (MOVES[z.k].side ? [z.k, z.k + "_R"] : [z.k]).forEach((k, j) => {
      st.push({ t: "rest", k, s: j ? 6 : rest, v: z.v, r, N: z.n });
      st.push({ t: "work", k, v: z.v, s: hold(z.k) ? z.v : z.v * Stage.rep(z.k), r, N: z.n });
    });
    let p = null;
    if (c.o === "s") c.L.forEach((z) => { for (let r = 1; r <= z.n; r++) put(z, r, r > 1 ? z.s : p ? p.m : 10), p = z; });
    else for (let r = 1, R = Math.max(...c.L.map((z) => z.n)); r <= R; r++) c.L.filter((z) => z.n >= r).forEach((z, i) => { put(z, r, p ? i ? p.m : p.s : 10); p = z; });
    return st;
  };
  const sec = (c) => Math.round(steps(c).reduce((t, x) => t + x.s, 0)), min = (c) => Math.max(1, Math.round(sec(c) / 60));
  /** 설정을 적은 새 운동 id. 처음 값과 같으면 처음 id 그대로 */
  const id = (c) => {
    const h = home(c.id), hx = /^x\d/.test(h), p = hx ? xpar(h) : { m: 0, by: "s", g: h, vs: {} };
    if (body(base(h)) === body(c)) return h;
    const vs = { rd: Math.max(...c.L.map((z) => z.n)) };
    for (const z of c.L) vs[z.k] = z.v;
    vs.gs = [c.o, p.m, p.vs.rd || 0, ...c.L.map((z) => [z.k, z.n, z.s, z.m, p.vs[z.k] || 0].join("-"))].join("_");
    if (p.vs.rs) vs.rs = p.vs.rs;
    return xstr(min(c), p.by, p.g, c.L.map((z) => z.k), vs);
  };
  /** 동작이 더해지거나 빠지거나 순서가 바뀐 때. 남은 동작의 설정은 그대로 */
  const moves = (i, mv, vs = {}) => {
    const c = of(i), d = c.L[0], h = home(i), L = mv.map((k) => { const z = c.L.find((y) => y.k === k); return { ...(z || d), k, v: vs[k] || (z ? z.v : sbase(k)) }; }), p = /^x\d/.test(h) ? xpar(h) : null;
    const g = p && parse(xpar(i).vs.gs);
    if (!g) return "";
    const q = { rd: Math.max(...L.map((z) => z.n)), gs: [c.o, g.m0, g.rd0, ...L.map((z) => [z.k, z.n, z.s, z.m, (g.M[z.k] || {}).v0 || 0].join("-"))].join("_") };
    for (const z of L) q[z.k] = z.v;
    // 동작이 달라졌으면 고친 것이다(xfix와 같은 표시, 571)
    if (p.vs.rs || mv.join() !== p.mv.join()) q.rs = p.vs.rs || SET(h).rs;
    return xstr(min({ o: c.o, L }), p.by, p.g, mv, q);
  };
  const step = (f, z, d) => {
    if (f === "v") return clamp(z.v + d * (hold(z.k) ? 5 : EVEN.includes(z.k) ? 2 : 1), hold(z.k) ? 10 : 4, hold(z.k) ? 120 : 40);
    if (f === "n") return clamp(z.n + d, 1, 10);
    const v = z[f], u = d > 0 ? v < 60 ? 5 : 15 : v <= 60 ? 5 : 15;
    return clamp((d > 0 ? Math.floor(v / u) : Math.ceil(v / u)) * u + d * u, 0, 300);
  };
  /** 실제로 한 세트 수(571). R: 반 넘게 한 동작의 세트 번호(한 차례대로), b: 이어 하기 전에 지나간 차례. 그때 이미 센 세트의 나머지는 다시 안 센다 */
  const did = (R, b = []) => {
    const r = [...new Set(R)].filter(Boolean), w = b.filter((z) => z.t === "work").at(-1);
    return Math.max(1, r.length - (w && r[0] === w.r ? 1 : 0));
  };
  const len = (L) => L.reduce((t, z) => t + z.s, 0);
  /** 멈춘 자리에서 이어 할 차례(571). i: 하던 차례, e: 그 차례에서 지난 초. 반 넘게 한 동작은 그다음부터, 덜 했으면 그 동작 앞의 쉼부터. 남은 것이 1분도 안 되면 0 */
  const stop = (st, i, e) => {
    const s = st[i], at = s ? Math.max(0, s.t === "rest" ? i : e >= s.s / 2 ? i + 1 : i - 1) : 0;
    return len(st.slice(at)) < 60 ? 0 : at;
  };
  /** 그 차례부터 남은 분 */
  const left = (st, at) => Math.max(1, Math.round(len(st.slice(at)) / 60));
  /** 하다가 쉬운 동작으로 바꾼 차례표. i: 바꾼 차례(그 앞은 그대로), ez: { 처음 동작: 쉬운 동작 }. 칸 수가 줄어도 이어 할 자리를 찾게 처음 차례(o)를 달아 둔다 */
  const ease = (st, i, ez) => st.flatMap((z, j) => {
    const k = j < i ? "" : ez[z.k.replace("_R", "")], o = z.o ?? j;
    if (!k) return [{ ...z, o }];
    if (/_R$/.test(z.k) && j > i + 1) return [];
    const v = sbase(k);
    return [{ ...z, o, k, v, s: z.t === "rest" ? z.s : hold(k) ? v : v * Stage.rep(k) }];
  });
  const range = (L, f) => { const a = L.map((z) => z[f]), lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? `${lo}` : `${lo}~${hi}`; };
  /** 한 칸에 보일 값: [글, 단위][] */
  const val = (L, f) => {
    if (f !== "v") return [[range(L, f), f === "n" ? "" : "초"]];
    const r = L.filter((z) => !hold(z.k)), h = L.filter((z) => hold(z.k));
    return [r.length && [range(r, "v"), "회"], h.length && [range(h, "v"), "초"]].filter(Boolean);
  };
  /** 이 칸이 누구를 바꾸나. 돌아가며 할 때 세트 사이는 모두의 것, 쉴 일이 없으면 빈 목록 */
  const who = (c, sel, f) => {
    const P = sel.length ? sel : c.L;
    if (f === "s") return c.o === "c" && c.L.length > 1 ? Math.max(...c.L.map((z) => z.n)) > 1 ? c.L : [] : P.filter((z) => z.n > 1);
    if (f === "m") return P.filter((z) => z !== c.L[c.L.length - 1]);
    return P;
  };
  const rest = (c, z) => {
    const last = z === c.L[c.L.length - 1];
    if (c.o === "c") return last ? c.L.length > 1 ? "마지막 동작" : `휴식 ${z.s}초` : `휴식 ${z.m}초`;
    return z.n < 2 ? last ? "마지막 동작" : `휴식 ${z.m}초` : last || z.s === z.m ? `휴식 ${z.s}초` : `세트 사이 ${z.s}초, 동작 사이 ${z.m}초`;
  };
  const sets = (c) => `${range(c.L, "n")}세트`;
  const say = (c) => { const R = ["s", "m"].flatMap((f) => who(c, [], f).map((z) => z[f])), a = Math.min(...R), b = Math.max(...R); return sets(c) + (R.length ? `, 휴식 ${a === b ? a : a + "~" + b}초` : ""); };
  return { F, PK, hold, copy, base, read, of, home, same: (c) => body(c) === body(base(home(c.id))), steps, sec, min, id, moves, step, did, stop, left, ease, range, val, who, rest, sets, say, ms: (t) => [Math.floor(t / 60), t % 60] };
})();
window.GS = GS;
