const PA271 = /* @__PURE__ */ (() => {
  const RL = { F: { x: [40, 15, 8], b: [30, 30, 10], s: [18, 90, 15] }, R: { x: [40, 15, 8], b: [30, 30, 15], s: [15, 120, 20] }, E: { x: [45, 15, 8], b: [30, 30, 15], s: [15, 90, 15] } };
  const r5 = (v) => Math.round(v / 5) * 5;
  const make = (o = {}) => {
    const Q = [], H = [], T = { L: 0, sk: -1, i: -1, c: {}, on: null, back: -1e9, qz: 0, w: [], es: 0, km5: 0, ld: 0, le: -1, D: [] };
    const av = (n, A = H) => {
      let s = 0, c = 0;
      for (let j = A.length - 1; j >= 0 && c < n; j--) {
        s += A[j];
        c++;
      }
      return c >= n * 0.75 && s > 0 ? c / s * 1e3 : null;
    };
    const tgt = (z) => [r5((z.b[0] + z.b[1]) / 2), r5((z.b[0] + z.b[1]) / 2)], aim = (z, side) => z.k === "E" || z.k === "J" ? r5(side > 0 ? z.b[1] : z.b[0]) : tgt(z)[0];
    return { T, Q, av, o, step(z) {
      const lv = o.lv || "보통", O = [], v = z.v === void 0 ? Math.max(0, (z.d - T.ld) / Math.max(0.2, z.e - T.le)) : z.v;
      T.ld = z.d;
      T.le = z.e;
      const m5 = Math.floor(z.d / 5e3);
      if (m5 !== T.km5) {
        T.km5 = m5;
        T.w.length = 0;
        T.bn = 0;
        if (T.on && (T.on.vb || T.on.n > 2) && !(T.on.ly === "z" && ++T.es > 2)) {
          T.on.vb = 0;
          T.on.n = 0;
        }
      }
      if (z.i !== T.i) {
        const G = T.G;
        if (G && G.b && !z.b && G.t >= 15 && G.m > 0) {
          const pa2 = Math.round(G.t / G.m * 1e3);
          if (G.sg < 60 || G.sg < 120 && !G.sd && (pa2 >= G.b[1] + 5 || pa2 <= G.b[0] - 5)) O.push({ k: "say", w: "last", pa: pa2, g: 0, e: z.e });
          if (G.k === "F") {
            const mid = (G.b[0] + G.b[1]) / 2, x = pa2 > G.b[1] + 10 ? 1 : 0, L = T.LG;
            if (x && L && L.x === x && Math.abs(L.b[0] - G.b[0]) < 3 && !T.asked && z.sg >= 30 && z.more) {
              T.asked = 1;
              const to = r5(Math.max(mid - 30, Math.min(mid + 30, (pa2 + L.pa) / 2)));
              O.push({ k: "ask", s: x, to, e: z.e });
            }
            T.LG = { x, pa: pa2, b: G.b };
          }
        }
        T.G = { b: z.b, k: z.k, sg: z.sg, t: 0, m: 0 };
        T.i = z.i;
        Q.length = H.length = 0;
        T.bn = 0;
        T.c = {};
        T.on = null;
      }
      if (z.b && !z.off && v > 1.389) {
        T.G.t++;
        T.G.m += v;
      }
      if (!z.b || z.off || z.sg < 60) {
        T.on = null;
        return O;
      }
      T.D.push(v);
      if (T.D.length > 3) T.D.shift();
      if (z.st || T.D.reduce((a, b) => a + b, 0) / T.D.length < 1.389) {
        if (z.e > T.sk) {
          const m = av(60, Q);
          for (let j = 0; m && j < 20 && Q.length && Q.at(-1) < 0.85 * 1e3 / m; j++) Q.pop(), H.pop();
        }
        T.sk = z.e + 8;
        T.qz = z.e + 30;
        T.c = {};
        if (T.on) T.on.in = 0;
        return O;
      }
      if (z.ac > 20) {
        T.c = {};
        T.qz = Math.max(T.qz, z.e + 10);
        return O;
      }
      if (z.up != null && z.up >= 3) T.hz = z.e + 30;
      if (z.se < 10 || z.e <= T.sk) return O;
      {
        const up = z.up == null ? 0 : Math.max(-6, Math.min(6, z.up));
        Q.push(v);
        const w = 1e3 / Math.max(0.3, v), [l, h] = z.b;
        H.push(1e3 / ((up > 0 || z.e < (T.hz || 0)) && w > h ? z.e < (T.hz || 0) ? h : Math.max(h, w - 8 * up) : up < 0 && w < l ? Math.min(l, w - 8 * up) : w));
        if (Q.length > 130) Q.shift(), H.shift();
      }
      const R = RL[z.k === "J" ? "E" : z.k], p15 = av(15), p30 = av(30), pS = av(R.s[1]), ez = z.k === "E" || z.k === "J", [lo, hi] = z.b, raw = (n) => av(n, Q);
      const out = (p2) => p2 === null ? 0 : p2 > hi ? p2 - hi : p2 < lo ? p2 - lo : 0, mute = (s2) => s2 > 0 ? z.e < (T.hz || 0) || z.k === "J" : z.up != null && z.up <= -3;
      {
        const p2 = p30 ?? p15;
        if (p2 !== null) {
          T.tot = (T.tot || 0) + 1;
          if (!out(p2)) T.inb = (T.inb || 0) + 1;
        }
      }
      if (T.on) {
        const n = T.on, p2 = p30 ?? p15, pr = raw(30) ?? raw(15);
        if (p2 === null) return O;
        const s2 = n.s, ins = 5, ok = s2 > 0 ? p2 <= hi - ins : p2 >= lo + ins;
        n.in = ok ? n.in + 1 : 0;
        if (n.in >= 8) {
          O.push({ k: "say", w: "ok", pa: r5(pr), g: 0, e: z.e });
          T.on = null;
          T.back = z.e;
          T.bn = (T.bn || 0) + 1;
          T.c = {};
          return O;
        }
        const quiet = z.e < T.qz || z.se < 30 || z.lf < 10 || mute(s2);
        if (quiet) return O;
        const a = raw(15), q = a === null ? pr : s2 > 0 ? Math.min(pr, a) : Math.max(pr, a), pa2 = r5(q), g2 = s2 > 0 ? pa2 - aim(z, 1) : aim(z, -1) - pa2, wt = n.vb ? 120 : n.n === 1 ? 30 : n.n === 2 ? 60 : 120;
        if (o.hot && s2 > 0) return O;
        if (z.e - n.t >= wt) {
          if (out(q) * s2 <= 0 || g2 < 5) {
            n.t = z.e - wt + 5;
            return O;
          }
          n.t = z.e;
          if (n.n >= 3 || T.w.length >= 4 + (n.n > 1 ? 1 : 0)) {
            n.vb++;
            if (n.vb <= 3 && !(s2 > 0 && z.k === "E")) O.push({ k: "vib", s: s2, pa: pa2, g: g2, e: z.e });
          } else {
            n.n++;
            T.w.push(z.e);
            O.push({ k: "say", w: (n.n > 1 && n.g - g2 >= 10 ? "in" : s2 > 0 ? "sl" : "fa") + (n.n > 1 && n.g - g2 >= 10 ? "" : n.n), s: s2, pa: pa2, g: g2, e: z.e });
            n.g = g2;
            n.pa = pa2;
          }
        }
        return O;
      }
      const C = T.c, cnt = (k, p2, lim, sec) => {
        const d = out(p2), s2 = d > 0 ? 1 : -1, a = Math.abs(d);
        if (p2 === null || a <= lim) {
          C[k] = 0;
          return 0;
        }
        C[k] = C[k] > 0 === s2 > 0 && C[k] ? C[k] + s2 : s2;
        return Math.abs(C[k]) >= sec ? s2 : 0;
      };
      let s = 0, p = raw(30) ?? raw(15), ly = "";
      if (!(ez && out(p15) > 0)) s = cnt("x", p15, R.x[0], R.x[2]), s && (p = raw(15), ly = "x");
      else C.x = 0;
      if (ez) {
        const d = out(av(60));
        C.z = d > 60 ? (C.z || 0) + 1 : 0;
        if (!s && C.z >= 60 && z.k === "E" && T.es < 2) {
          s = 1;
          p = raw(60);
          ly = "z";
        }
      }
      {
        const q = ez && out(p30) > 0 ? (C.b = 0, 0) : cnt("b", p30, R.b[0], R.b[2]);
        if (!s && q) s = q, ly = "b";
      }
      if (lv !== "조금만") {
        const q = ez && out(pS) > 0 ? (C.s = 0, 0) : cnt("s", pS, lv === "꼼꼼히" ? R.s[0] - 5 : R.s[0], R.s[2]);
        if (!s && q && !(q > 0 && z.up === null && C.s < 90) && out(p30) * q > 0) s = q, ly = "s";
      }
      if (!s || z.e < 60 || z.se < 30 || z.lf < 10 || z.e < T.qz || z.e - T.back < (ly !== "x" && T.bn > 1 ? 180 : 60) || mute(s)) return O;
      const pa = r5(p), g = s > 0 ? pa - aim(z, 1) : aim(z, -1) - pa;
      if (g < 5) return O;
      if (ly === "z") T.es++;
      T.on = { s, n: 1, t: z.e, g, pa, in: 0, ly, vb: T.w.length >= 6 ? 1 : 0 };
      T.c = {};
      T.G.sd = 1;
      if (T.w.length >= 6) O.push({ k: "vib", s, pa, g, e: z.e, ly });
      else {
        T.w.push(z.e);
        O.push({ k: "say", w: s > 0 ? "sl1" : "fa1", s, pa, g, e: z.e, ly });
      }
      return O;
    }, now: () => T.on, cur(z) {
      const n = T.on;
      if (!n || !z || !z.b) return null;
      const a = av(15, Q), b = av(30, Q) ?? a;
      if (b === null) return { s: n.s, pa: n.pa, g: n.g };
      const q = n.ly === "x" || a === null ? a ?? b : n.s > 0 ? Math.min(a, b) : Math.max(a, b), pa = r5(q);
      return { s: n.s, pa, g: n.s > 0 ? pa - aim(z, 1) : aim(z, -1) - pa };
    }, drop() {
      const n = T.on;
      if (!n) return;
      if (n.n < 2) {
        T.on = null;
        T.c = {};
      }
    }, pct: () => T.tot ? Math.round(100 * (T.inb || 0) / T.tot) : null };
  };
  const line = (L, j, race) => {
    const w = (s2) => s2.b && s2.b.length ? s2.b[1] - s2.b[0] : 0, F = (s2) => w(s2) && (/^[tfr]$/.test(s2.k) || w(s2) < 30), s = L[j];
    if (!w(s)) return null;
    if (race) return "R";
    if (F(s)) return "F";
    return (j === 0 || j === L.length - 1) && L.some((q) => F(q) || q.k === "h") ? "J" : "E";
  };
  return { make, RL, r5, line };
})();
if (typeof module !== "undefined") module.exports = PA271;
