(() => {
  const { sin, cos, PI, hypot, abs, min, max, sign, acos, sqrt } = Math, rad = (d) => d * PI / 180;
  const M = (a, b) => {
    const r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    return r;
  };
  const V = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const Rx = (a) => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)], Ry = (a) => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], Rz = (a) => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => hypot(...a), unit = (a) => {
    const n = len(a) || 1;
    return mul(a, 1 / n);
  }, clamp = (x, a, b) => min(b, max(a, x));
  const ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const HIP = 0.935, KNEE = 0.505, ANK = 0.085, HX = 0.088, SX = 0.182, SH = 1.392, ELB = 1.107, WR = 0.857, S1 = 1.06, S2 = 1.22;
  const JR = { root: [0, 0, HIP], spine1: [0, 0, S1], spine2: [0, 0, S2], head: [0, 0.012, 1.55], uarm: [SX, 0, SH], farm: [SX, 0, ELB], hand: [SX, 0, WR], thigh: [HX, 0, HIP], shank: [HX, 0, KNEE], foot: [HX, 0, ANK], toe: [HX, -0.125, 0.012] };
  const BONES = ["root", "spine1", "spine2", "head"], PAR = { spine1: "root", spine2: "spine1", head: "spine2" }, J = { root: JR.root, spine1: JR.spine1, spine2: JR.spine2, head: JR.head };
  for (const [s, g] of [["L", 1], ["R", -1]]) for (const [b, p] of [["uarm", "spine2"], ["farm", "uarm"], ["hand", "farm"], ["thigh", "root"], ["shank", "thigh"], ["foot", "shank"], ["toe", "foot"]]) {
    const n = b + "_" + s;
    BONES.push(n);
    PAR[n] = p === "root" || p === "spine2" ? p : p + "_" + s;
    J[n] = [JR[b][0] * g, JR[b][1], JR[b][2]];
  }
  const BI = Object.fromEntries(BONES.map((b, i) => [b, i])), LT = HIP - KNEE, LS = KNEE - ANK, LU = SH - ELB, LF = ELB - WR;
  function pchip(X, Y, xs) {
    const n = X.length, h = [], d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) {
      h[i] = X[i + 1] - X[i];
      d[i] = (Y[i + 1] - Y[i]) / h[i];
    }
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let k = 1; k < n - 1; k++) if (d[k - 1] * d[k] > 0) {
      const a = 2 * h[k] + h[k - 1], b = h[k] + 2 * h[k - 1];
      m[k] = (a + b) / (a / d[k - 1] + b / d[k]);
    }
    return xs.map((x) => {
      let i = 0;
      while (i < n - 2 && x > X[i + 1]) i++;
      const t = (x - X[i]) / h[i], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h[i] * m[i + 1];
    });
  }
  function loft(o, A, U, W, keys, { ring = 36, seg = 30, eu = 2, ep = 2, en = 2, d0 = 0, d1 = 0, nd = 7, raw = false } = {}) {
    let rows = raw ? keys.map((k) => [...k]) : (() => {
      const s = [...Array(seg)].map((_, i) => keys[0][0] + (keys.at(-1)[0] - keys[0][0]) * i / (seg - 1)), c = [1, 2, 3, 4].map((k) => pchip(keys.map((r) => r[0]), keys.map((r) => r[k]), s));
      return s.map((x, i) => [x, ...c.map((q) => q[i])]);
    })();
    const p0 = [...rows[0]], p1 = [...rows.at(-1)];
    if (d0) {
      const r = rows[0], a = [];
      for (let k = 1; k < nd; k++) {
        const f = k / nd * PI / 2;
        a.push([r[0] - d0 * sin(f), r[1], r[2], r[3] * cos(f), r[4] * cos(f)]);
      }
      rows = a.reverse().concat(rows);
      p0[0] = r[0] - d0;
    }
    if (d1) {
      const r = rows.at(-1);
      for (let k = 1; k < nd; k++) {
        const f = k / nd * PI / 2;
        rows.push([r[0] + d1 * sin(f), r[1], r[2], r[3] * cos(f), r[4] * cos(f)]);
      }
      p1[0] = r[0] + d1;
    }
    const at = (s, u, v) => add(add(o, mul(A, s)), add(mul(U, u), mul(W, v))), vs = [at(p0[0], p0[1], p0[2])], fs = [];
    for (const r of rows) for (let j = 0; j < ring; j++) {
      const t = 2 * PI * j / ring, c = cos(t), s = sin(t), cu = sign(c) * abs(c) ** (2 / eu), sv = s >= 0 ? abs(s) ** (2 / ep) : -(abs(s) ** (2 / en));
      vs.push(at(r[0], r[1] + r[3] * cu, r[2] + r[4] * sv));
    }
    vs.push(at(p1[0], p1[1], p1[2]));
    const nr = rows.length, L = 1 + (nr - 1) * ring, P = vs.length - 1;
    for (let j = 0; j < ring; j++) {
      const k = (j + 1) % ring;
      fs.push([0, 1 + j, 1 + k]);
      for (let i = 0; i < nr - 1; i++) {
        const a = 1 + i * ring, b = a + ring;
        fs.push([a + j, b + j, b + k], [a + j, b + k, a + k]);
      }
      fs.push([L + j, P, L + k]);
    }
    return [vs, fs];
  }
  function parts() {
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], D = [0, 0, -1], F = [0, -1, 0], P = [];
    const put = (n, r) => P.push([n, ...r]);
    put("torso", loft([0, 0, 0], Z, X, Y, [[0.872, 0, 0.01, 0.088, 0.074], [0.9, 0, 0.015, 0.14, 0.103], [0.94, 0, 0.019, 0.16, 0.116], [0.985, 0, 0.016, 0.158, 0.112], [1.04, 0, 6e-3, 0.14, 0.097], [1.1, 0, -3e-3, 0.127, 0.087], [1.17, 0, -5e-3, 0.135, 0.093], [1.25, 0, -4e-3, 0.157, 0.109], [1.32, 0, 0, 0.172, 0.12], [1.37, 0, 6e-3, 0.173, 0.116], [1.405, 0, 0.011, 0.163, 0.105], [1.435, 0, 0.015, 0.142, 0.09], [1.462, 0, 0.017, 0.104, 0.072], [1.486, 0, 0.017, 0.068, 0.058], [1.505, 0, 0.016, 0.054, 0.052]], { ring: 72, seg: 84, eu: 2.2, ep: 2.15, en: 2.15, d0: 0.022, d1: 0.012 }));
    const nk = [0, 0.02, 1.462], nx = unit(sub([0, 0.012, 1.575], nk));
    put("neck", loft(nk, nx, X, unit(cross(nx, X)), [[0, 0, 0, 0.055, 0.053], [0.05, 0, 0, 0.05, 0.049], [0.113, 0, 0, 0.047, 0.047]], { seg: 14, d0: 0.03, d1: 0.03 }));
    const ah = 0.116, rows = [];
    for (let i = 0; i < 46; i++) {
      const p = rad(-84 + 168 * i / 45), g = 1 + 0.105 * sin(p);
      rows.push([ah * sin(p), 0, 0.013 * sin(p), 0.075 * cos(p) * g, 0.095 * cos(p) * g]);
    }
    put("head", loft([0, 7e-3, 1.641], Z, X, Y, rows, { ring: 56, raw: true, d0: ah * (1 - sin(rad(84))), d1: ah * (1 - sin(rad(84))), nd: 4 }));
    put("uarm", loft([SX, 0, SH], D, X, Y, [[0, 0, 0, 0.054, 0.056], [0.07, 0, 0, 0.051, 0.054], [0.17, 0, 0, 0.044, 0.047], [LU, 0, 0, 0.037, 0.039]], { ring: 40, d0: 0.054, d1: 0.037 }));
    put("farm", loft([SX, 0, ELB], D, X, Y, [[0, 0, 0, 0.037, 0.039], [0.055, 0, 0, 0.041, 0.044], [0.14, 0, 0, 0.033, 0.036], [LF, 0, 0, 0.025, 0.028]], { ring: 36, d0: 0.037, d1: 0.026 }));
    put("hand", loft([SX, 0, WR], D, X, Y, [[0, 0, 0, 0.0235, 0.027], [0.035, 0, -4e-3, 0.019, 0.035], [0.078, 0, -3e-3, 0.0165, 0.039], [0.12, 0, 0, 0.0145, 0.036], [0.15, 0, 1e-3, 0.012, 0.028]], { seg: 20, ring: 28, eu: 2.5, ep: 2.5, en: 2.5, d0: 0.022, d1: 0.017 }));
    const ta = [SX - 4e-3, -0.026, WR - 0.03], tb = [SX - 0.01, -0.055, WR - 0.088], tx = unit(sub(tb, ta));
    put("hand", loft(ta, tx, X, unit(cross(tx, X)), [[0, 0, 0, 0.014, 0.0145], [len(sub(tb, ta)), 0, 0, 0.011, 0.0115]], { ring: 18, seg: 8, d0: 0.014, d1: 0.011, nd: 5 }));
    put("thigh", loft([HX, 0, HIP], D, X, Y, [[0, 0, 0, 0.086, 0.088], [0.08, 0, -3e-3, 0.085, 0.09], [0.2, 0, -6e-3, 0.077, 0.083], [0.32, 0, -3e-3, 0.063, 0.067], [LT, 0, 0, 0.052, 0.054]], { ring: 52, seg: 44, d0: 0.086, d1: 0.052 }));
    put("shank", loft([HX, 0, KNEE], D, X, Y, [[0, 0, 0, 0.052, 0.054], [0.07, 0, 6e-3, 0.053, 0.056], [0.15, 0, 0.012, 0.05, 0.056], [0.26, 0, 8e-3, 0.039, 0.044], [0.36, 0, 3e-3, 0.032, 0.035], [LS, 0, 0, 0.031, 0.033]], { ring: 48, seg: 44, d0: 0.052, d1: 0.031 }));
    put("foot", loft([HX, 0, 0], F, X, Z, [[-0.066, 0, 0.042, 0.033, 0.04], [-0.035, 0, 0.056, 0.041, 0.055], [0, 0, 0.066, 0.045, 0.065], [0.045, 0, 0.055, 0.047, 0.054], [0.09, 0, 0.042, 0.05, 0.041], [0.125, 0, 0.034, 0.052, 0.033]], { seg: 28, ring: 44, eu: 2.6, ep: 2, en: 5, d0: 0.018, d1: 0.022 }));
    put("toe", loft([HX, 0, 0], F, X, Z, [[0.1, 0, 0.033, 0.051, 0.033], [0.14, 0, 0.031, 0.051, 0.03], [0.175, 0, 0.03, 0.045, 0.026], [0.194, 0, 0.029, 0.036, 0.021]], { seg: 16, ring: 44, eu: 2.6, ep: 2, en: 5, d0: 0.02, d1: 0.02 }));
    return P;
  }
  const BUMP = [["torso", [0.075, -0.11, 1.315], [0.055, 0.06, 0.045], 0.013], ["torso", [0, -0.12, 1.31], [0.011, 0.06, 0.055], -6e-3], ["torso", [0.034, -0.11, 1.205], [0.024, 0.05, 0.021], 5e-3], ["torso", [0.033, -0.105, 1.145], [0.023, 0.05, 0.021], 5e-3], ["torso", [0.031, -0.1, 1.083], [0.022, 0.05, 0.022], 5e-3], ["torso", [0, -0.11, 1.12], [8e-3, 0.05, 0.13], -4e-3], ["torso", [0.115, 0.05, 1.24], [0.045, 0.06, 0.085], 0.012], ["torso", [0.06, 0.085, 1.36], [0.045, 0.05, 0.055], 8e-3], ["torso", [0, 0.11, 1.2], [0.016, 0.06, 0.2], -9e-3], ["torso", [0.03, 0.1, 1.09], [0.018, 0.05, 0.09], 6e-3], ["torso", [0.072, 0.115, 0.925], [0.055, 0.07, 0.055], 0.024], ["torso", [0, 0.13, 0.93], [0.012, 0.06, 0.06], -0.012], ["torso", [0.06, 0.04, 1.435], [0.04, 0.05, 0.025], 0.01], ["torso", [0.125, -0.03, 1.02], [0.03, 0.06, 0.03], 5e-3], ["thigh", [0.088, -0.09, 0.75], [0.03, 0.05, 0.12], 9e-3], ["thigh", [0.045, -0.05, 0.6], [0.025, 0.045, 0.045], 0.01], ["thigh", [0.132, -0.045, 0.655], [0.022, 0.05, 0.075], 9e-3], ["thigh", [0.06, 0.08, 0.72], [0.024, 0.05, 0.11], 9e-3], ["thigh", [0.115, 0.075, 0.72], [0.024, 0.05, 0.11], 9e-3], ["thigh", [0.088, 0.09, 0.7], [7e-3, 0.04, 0.1], -5e-3], ["thigh", [0.088, -0.06, 0.508], [0.024, 0.03, 0.028], 7e-3], ["shank", [0.088, -0.06, 0.5], [0.024, 0.03, 0.026], 6e-3], ["shank", [0.058, 0.06, 0.395], [0.028, 0.045, 0.06], 0.015], ["shank", [0.118, 0.055, 0.41], [0.026, 0.045, 0.055], 0.011], ["shank", [0.088, 0.07, 0.36], [6e-3, 0.03, 0.06], -5e-3], ["shank", [0.088, 0.03, 0.22], [0.02, 0.03, 0.07], 3e-3], ["uarm", [0.235, 0, 1.375], [0.04, 0.06, 0.055], 0.014], ["uarm", [0.19, -0.06, 1.36], [0.03, 0.03, 0.045], 6e-3], ["uarm", [0.182, -0.05, 1.225], [0.026, 0.03, 0.05], 0.01], ["uarm", [0.195, 0.05, 1.25], [0.028, 0.03, 0.06], 0.01], ["farm", [0.21, -0.01, 1.05], [0.025, 0.035, 0.05], 7e-3], ["farm", [0.16, -0.01, 1.04], [0.02, 0.03, 0.05], 4e-3], ["head", [0, -0.1, 1.665], [0.045, 0.03, 0.012], 4e-3], ["head", [0, -0.115, 1.635], [0.01, 0.03, 0.02], 7e-3], ["head", [0, -0.1, 1.575], [0.022, 0.03, 0.014], 5e-3], ["head", [0.032, -0.1, 1.645], [0.016, 0.03, 0.012], -5e-3]];
  const B = { BONES, J };
  B.build = () => {
    const L = window.BODYLOW, r = (k) => Uint8Array.from(atob(L[k]), (c) => c.charCodeAt(0)), p = new Int16Array(r("pos").buffer);
    B.pos = Array.from({ length: L.n }, (_, i) => [p[i * 3] / 16e3, p[i * 3 + 1] / 16e3, p[i * 3 + 2] / 16e3]);
    B.si = [...r("si")];
    B.sw = [...r("sw")].map((x) => x / 255);
    for (let i = 0; i < L.n; i++) {
      const t = B.sw[i * 4] + B.sw[i * 4 + 1] + B.sw[i * 4 + 2] + B.sw[i * 4 + 3];
      for (let k = 0; k < 4; k++) B.sw[i * 4 + k] /= t;
    }
    B.waist = L.waist;
    B.low = B.pos.map((_, i) => i);
    return B;
  };
  B.build1 = () => {
    const D = window.BODYBIN, u = (k) => {
      const s = atob(D[k]), a = new Uint8Array(s.length);
      for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
      return a.buffer;
    }, NM = ["torso", "neck", "head", "uarm", "farm", "hand", "thigh", "shank", "foot", "toe"], p = new Int16Array(u("pos")), q = new Int8Array(u("nor")), N = D.n, pos = [], nor = [];
    for (let i = 0; i < N; i++) {
      pos.push([p[i * 3] / 16e3, p[i * 3 + 1] / 16e3, p[i * 3 + 2] / 16e3]);
      nor.push([q[i * 3] / 127, q[i * 3 + 1] / 127, q[i * 3 + 2] / 127]);
    }
    B.part = [...new Uint8Array(u("part"))];
    const pn = B.part.map((k) => NM[k]);
    B.pos = pos;
    B.nor = nor;
    B.pn = pn;
    B.idx = [...new Uint16Array(u("idx"))];
    B.si = [...new Uint8Array(u("si"))];
    B.sw = [...new Uint8Array(u("sw"))].map((x) => x / 255);
    B.src = [...new Uint16Array(u("src"))];
    for (let i = 0; i < N; i++) {
      const t = B.sw[i * 4] + B.sw[i * 4 + 1] + B.sw[i * 4 + 2] + B.sw[i * 4 + 3];
      for (let k = 0; k < 4; k++) B.sw[i * 4 + k] /= t;
    }
    B.cloth = pos.map((p2, i) => pn[i] === "foot" || pn[i] === "toe" ? p2[2] < 0.02 ? 3 : 2 : pn[i] === "torso" && p2[2] < 1 || pn[i] === "thigh" && p2[2] > 0.7 ? 1 : 0);
    {
      let w = 0;
      for (let i = 0; i < N; i++) {
        const p2 = pos[i];
        if (pn[i] === "torso" && Math.abs(p2[2] - (HIP + 0.115)) < 0.02) w = max(w, abs(p2[0]));
      }
      B.waist = w;
    }
    B.low = [];
    for (let i = 0; i < N; i += 5) B.low.push(i);
    return B;
  };
  B.build0 = () => {
    const pos = [], idx = [], pn = [], px = [];
    for (const [n, v, f] of parts()) for (const s of ["torso", "neck", "head"].includes(n) ? ["C"] : ["L", "R"]) {
      const o = pos.length;
      for (const p of v) {
        let q = [...p], e = [0, 0, 0];
        for (const [bn, c, r, h] of BUMP) {
          if (bn !== n) continue;
          const x = n === "torso" || n === "head" ? abs(p[0]) : p[0], g = Math.exp(-(((x - c[0]) / r[0]) ** 2 + ((p[1] - c[1]) / r[1]) ** 2 + ((p[2] - c[2]) / r[2]) ** 2));
          e = [e[0] + g * h, 0, 0];
        }
        if (e[0]) {
          const cx = n === "torso" || n === "head" || n === "neck" ? 0 : J[n + "_L"][0], d = unit([p[0] - cx, p[1], 0]);
          q = add(q, mul(d, e[0]));
        }
        if (s === "R") q[0] *= -1;
        pos.push(q);
        pn.push(n);
        px.push(s === "C" ? n : n + "_" + s);
      }
      let vol = 0;
      for (const t of f) vol += dot(v[t[0]], cross(v[t[1]], v[t[2]]));
      if (vol < 0) for (const t of f) [t[1], t[2]] = [t[2], t[1]];
      for (const t of f) idx.push(...s === "R" ? [t[0] + o, t[2] + o, t[1] + o] : [t[0] + o, t[1] + o, t[2] + o]);
    }
    const N = pos.length, nor = pos.map(() => [0, 0, 0]);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], n = cross(sub(pos[b], pos[a]), sub(pos[c], pos[a]));
      for (const k of [a, b, c]) nor[k] = add(nor[k], n);
    }
    for (let i = 0; i < N; i++) nor[i] = unit(nor[i]);
    const si = [], sw = [];
    for (let i = 0; i < N; i++) {
      const z = pos[i][2], p = px[i];
      if (p === "torso") {
        const a = ss(S1 - 0.075, S1 + 0.075, z), b = ss(S2 - 0.075, S2 + 0.075, z);
        si.push(0, 1, 2, 0);
        sw.push(1 - a, a * (1 - b), a * b, 0);
      } else if (p === "neck") {
        const h = ss(1.475, 1.585, z);
        si.push(2, 3, 0, 0);
        sw.push(1 - h, h, 0, 0);
      } else {
        si.push(BI[p], 0, 0, 0);
        sw.push(1, 0, 0, 0);
      }
    }
    B.part = pn.map((n) => ["torso", "neck", "head", "uarm", "farm", "hand", "thigh", "shank", "foot", "toe"].indexOf(n));
    B.pos = pos;
    B.nor = nor;
    B.pn = pn;
    B.idx = idx;
    B.si = si;
    B.sw = sw;
    B.cloth = pos.map((p, i) => pn[i] === "foot" || pn[i] === "toe" ? p[2] < 0.02 ? 3 : 2 : pn[i] === "torso" && p[2] < 1 || pn[i] === "thigh" && p[2] > 0.7 ? 1 : 0);
    {
      let w = 0;
      for (let i = 0; i < N; i++) {
        const p = pos[i];
        if (pn[i] === "torso" && Math.abs(p[2] - (HIP + 0.115)) < 0.02) w = max(w, abs(p[0]));
      }
      B.waist = w;
    }
    B.low = [];
    for (let i = 0; i < N; i += 5) B.low.push(i);
    return B;
  };
  B.region = (n) => B.pos.map((p, i) => {
    const [x, y, z] = p, f = -B.nor[i][1], b = B.nor[i][1], k = B.pn[i], t = (HIP - z) / LT, u = (KNEE - z) / LS;
    switch (n) {
      case "quads":
        return k === "thigh" ? ss(-0.25, 0.55, f) * ss(-0.02, 0.2, t) * (1 - ss(0.72, 1.04, t)) : 0;
      case "glutes":
        return k === "torso" ? ss(0.08, 0.7, b) * ss(0.835, 0.895, z) * (1 - ss(0.985, 1.065, z)) : k === "thigh" ? ss(0.08, 0.7, b) * (1 - ss(0.02, 0.22, t)) : 0;
      case "hams":
        return k === "thigh" ? ss(-0.2, 0.55, b) * ss(0.12, 0.3, t) * (1 - ss(0.8, 1, t)) : 0;
      case "calves":
        return k === "shank" ? ss(-0.3, 0.5, b) * ss(-0.05, 0.1, u) * (1 - ss(0.5, 0.82, u)) : 0;
      case "shin":
        return k === "shank" ? ss(0.1, 0.6, f) * ss(0.05, 0.15, u) * (1 - ss(0.6, 0.9, u)) : 0;
      case "core":
        return k === "torso" ? ss(-0.45, 0.35, f) * ss(0.945, 1.02, z) * (1 - ss(1.23, 1.3, z)) : 0;
      case "side":
        return k === "torso" ? ss(0.35, 0.8, abs(B.nor[i][0])) * ss(0.945, 1.02, z) * (1 - ss(1.23, 1.33, z)) : 0;
      case "back":
        return k === "torso" ? ss(0.15, 0.75, b) * ss(1.02, 1.1, z) * (1 - ss(1.36, 1.44, z)) : 0;
      case "chest":
        return k === "torso" ? ss(0.15, 0.7, f) * ss(1.24, 1.29, z) * (1 - ss(1.36, 1.41, z)) : 0;
      case "shoulders":
        return k === "uarm" ? 1 - ss(0.15, 0.5, (SH - z) / LU) : 0;
      case "arms":
        return k === "uarm" ? ss(0.2, 0.4, (SH - z) / LU) : 0;
      case "hipside": {
        const o = B.nor[i][0] * (x < 0 ? -1 : 1);
        return k === "torso" ? ss(0.4, 0.85, o) * ss(0.86, 0.9, z) * (1 - ss(0.99, 1.05, z)) : k === "thigh" ? ss(0.3, 0.8, o) * (1 - ss(0.05, 0.3, t)) : 0;
      }
      case "inner": {
        const o = -B.nor[i][0] * (x < 0 ? -1 : 1);
        return k === "thigh" ? ss(0.1, 0.7, o) * ss(0.05, 0.2, t) * (1 - ss(0.6, 0.9, t)) : 0;
      }
      case "ankle":
        return k === "shank" ? ss(0.62, 0.85, u) : k === "foot" ? 1 : 0;
    }
    return 0;
  });
  const TRI = { root: ["pitch", "roll", "yaw"], spine: ["flex", "side", "twist"], head: ["flex", "side", "twist"] }, LIMB = { shoulder: ["flex", "abd", "rot"], elbow: ["flex"], wrist: ["pron", "flex"], hip: ["flex", "abd", "rot"], knee: ["flex"], ankle: ["flex"], toe: ["ext"], heel: ["lift"] };
  B.expand = (p) => {
    const d = { "pos.x": 0, "pos.y": 0, "pos.z": 0 };
    const put = (k, n, v) => [].concat(v).forEach((x, i) => d[k + "." + n[i]] = x);
    for (const k in TRI) put(k, TRI[k], [0, 0, 0]);
    for (const k in LIMB) for (const s of "LR") put(k + "_" + s, LIMB[k], LIMB[k].map(() => 0));
    for (const k in p) {
      if (k === "pos") put(k, ["x", "y", "z"], p[k]);
      else if (TRI[k]) put(k, TRI[k], p[k]);
      else if (LIMB[k]) for (const s of "LR") put(k + "_" + s, LIMB[k], p[k]);
      else put(k, LIMB[k.slice(0, -2)], p[k]);
    }
    return d;
  };
  B.mirror = (p) => {
    const o = {};
    for (const k in p) {
      if (TRI[k]) {
        const v = [].concat(p[k]);
        o[k] = [v[0], -(v[1] || 0), -(v[2] || 0)];
      } else if (/_L$/.test(k)) o[k.slice(0, -1) + "R"] = p[k];
      else if (/_R$/.test(k)) o[k.slice(0, -1) + "L"] = p[k];
      else o[k] = p[k];
    }
    return o;
  };
  B.fk = (q, feet) => {
    const r = (k) => rad(q[k]), R = {}, P = {};
    R.root = M(M(Rz(r("root.yaw")), Ry(r("root.roll"))), Rx(r("root.pitch")));
    P.root = add(J.root, [q["pos.x"], q["pos.y"], q["pos.z"]]);
    const ch = (n, Rl, ex) => {
      const p = PAR[n];
      let o = sub(J[n], J[p]);
      if (ex) o = add(o, ex);
      R[n] = M(R[p], Rl);
      P[n] = add(P[p], V(R[p], o));
    };
    const sp = M(M(Rz(r("spine.twist") / 2), Ry(r("spine.side") / 2)), Rx(r("spine.flex") / 2));
    ch("spine1", sp);
    ch("spine2", sp);
    ch("head", M(M(Rz(r("head.twist")), Ry(r("head.side"))), Rx(r("head.flex"))));
    for (const [s, g] of [["L", 1], ["R", -1]]) {
      const Rs = M(M(Rx(-r(`shoulder_${s}.flex`)), Ry(-g * r(`shoulder_${s}.abd`))), Rz(g * r(`shoulder_${s}.rot`))), up = acos(clamp(V(Rs, [0, 0, -1])[2] * -1, -1, 1)) * 180 / PI, el = 0.035 * ss(70, 165, up);
      ch("uarm_" + s, Rs, [-g * 0.012 * el / 0.035, 0, el]);
      ch("farm_" + s, Rx(-r(`elbow_${s}.flex`)));
      ch("hand_" + s, M(Rz(-g * r(`wrist_${s}.pron`)), Ry(g * r(`wrist_${s}.flex`))));
      ch("thigh_" + s, M(M(Rx(-r(`hip_${s}.flex`)), Ry(-g * r(`hip_${s}.abd`))), Rz(g * r(`hip_${s}.rot`))));
      ch("shank_" + s, Rx(r(`knee_${s}.flex`)));
      if (feet === "flat") {
        const S = R["shank_" + s];
        let h = [S[0], S[3], 0];
        h = len(h) < 1e-3 ? [1, 0, 0] : unit(h);
        const c = cross([0, 0, 1], h), Rf = [h[0], c[0], 0, h[1], c[1], 0, h[2], c[2], 1], Rt = M(Rf, Rx(r(`heel_${s}.lift`)));
        const pf = add(P["shank_" + s], V(S, sub(J["foot_" + s], J["shank_" + s])));
        R["foot_" + s] = Rt;
        P["foot_" + s] = pf;
        R["toe_" + s] = Rf;
        P["toe_" + s] = add(pf, V(Rt, sub(J["toe_" + s], J["foot_" + s])));
      } else {
        ch("foot_" + s, Rx(-r(`ankle_${s}.flex`)));
        ch("toe_" + s, Rx(-r(`toe_${s}.ext`)));
      }
    }
    return { R, P };
  };
  const q4 = (m) => {
    const t = m[0] + m[4] + m[8];
    let q;
    if (t > 0) {
      const s = sqrt(t + 1) * 2;
      q = [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s];
    } else if (m[0] > m[4] && m[0] > m[8]) {
      const s = sqrt(1 + m[0] - m[4] - m[8]) * 2;
      q = [(m[7] - m[5]) / s, s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s];
    } else if (m[4] > m[8]) {
      const s = sqrt(1 + m[4] - m[0] - m[8]) * 2;
      q = [(m[2] - m[6]) / s, (m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s];
    } else {
      const s = sqrt(1 + m[8] - m[0] - m[4]) * 2;
      q = [(m[3] - m[1]) / s, (m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4];
    }
    return q;
  }, m9 = (q) => {
    const n = hypot(...q), [w, x, y, z] = q.map((v) => v / n);
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  };
  B.blend = (a, b, k) => {
    const R = {}, P = {};
    for (const n of BONES) {
      const u = q4(a.R[n]);
      let v = q4(b.R[n]);
      if (u.reduce((s, x, i) => s + x * v[i], 0) < 0) v = v.map((x) => -x);
      R[n] = m9(u.map((x, i) => x * (1 - k) + v[i] * k));
      P[n] = PAR[n] ? add(P[PAR[n]], V(R[PAR[n]], sub(J[n], J[PAR[n]]))) : add(mul(a.P[n], 1 - k), mul(b.P[n], k));
    }
    const o = { R, P };
    B.shift(o, [0, 0, -B.minz(o) + -0]);
    return o;
  };
  B.shift = (b, d) => {
    for (const k in b.P) b.P[k] = add(b.P[k], d);
  };
  B.minz = (b) => {
    // 점 오천 개를 한 줄로 펴 둔 표에서 훑는다(값은 그대로)
    let m = 9, F = B.fl_;
    if (!F || F.p !== B.pos || F.l !== B.low) {
      const q = new Float64Array(B.low.length * 3), s = new Uint8Array(B.low.length * 4), w = new Float64Array(B.low.length * 4);
      B.low.forEach((i, a) => {
        for (let k = 0; k < 3; k++) q[a * 3 + k] = B.pos[i][k];
        for (let k = 0; k < 4; k++) {
          s[a * 4 + k] = B.si[i * 4 + k];
          w[a * 4 + k] = B.sw[i * 4 + k];
        }
      });
      F = B.fl_ = { p: B.pos, l: B.low, q, s, w, n: B.low.length };
    }
    const T = new Float64Array(BONES.length * 4), { q: Q, s: I, w: W, n: N } = F;
    BONES.forEach((n, a) => {
      const R = b.R[n], j = J[n], p = b.P[n];
      T[a * 4] = R[6];
      T[a * 4 + 1] = R[7];
      T[a * 4 + 2] = R[8];
      T[a * 4 + 3] = p[2] - (R[6] * j[0] + R[7] * j[1] + R[8] * j[2]);
    });
    for (let a = 0, c = 0, e = 0; a < N; a++, c += 3) {
      const x = Q[c], y = Q[c + 1], h = Q[c + 2];
      let z = 0;
      for (const f = e + 4; e < f; e++) {
        const w = W[e];
        if (w) {
          const t = I[e] * 4;
          z += w * (T[t] * x + T[t + 1] * y + T[t + 2] * h + T[t + 3]);
        }
      }
      if (z < m) m = z;
    }
    return m;
  };
  const two = (p0, p2, L1, L2, hint, fb) => {
    const d = sub(p2, p0), D = len(d), u = mul(d, 1 / D), c = clamp(D, abs(L1 - L2) + 1e-4, L1 + L2 - 1e-5), a = (L1 * L1 - L2 * L2 + c * c) / (2 * c), h = sqrt(max(L1 * L1 - a * a, 0));
    let q = sub(hint, p0);
    q = sub(q, mul(u, dot(q, u)));
    if (len(q) < 1e-4) q = sub(fb, mul(u, dot(fb, u)));
    q = unit(q);
    return [add(add(p0, mul(u, a)), mul(q, h)), q];
  };
  const lR = (a, b, h) => {
    const z = mul(unit(sub(b, a)), -1), y = unit(cross(z, h)), x = cross(y, z);
    return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  };
  const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  B.com = (b) => {
    const P = b.P, R = b.R, W = [[add(P.head, mul([R.head[2], R.head[5], R.head[8]], 0.1)), 0.081], [mix(P.root, P.spine2, 0.45), 0.3], [mix(P.spine2, P.head, 0.5), 0.197]];
    for (const s of "LR") W.push([mix(P["uarm_" + s], P["farm_" + s], 0.5), 0.028], [mix(P["farm_" + s], P["hand_" + s], 0.5), 0.016], [P["hand_" + s], 6e-3], [mix(P["thigh_" + s], P["shank_" + s], 0.43), 0.1], [mix(P["shank_" + s], P["foot_" + s], 0.43), 0.0465], [P["foot_" + s], 0.0145]);
    return W.reduce((a, [p, w]) => add(a, mul(p, w)), [0, 0, 0]);
  };
  const legTo = (b, d, an, Rf, Rt, tp) => {
    const f = [-Rf[1], -Rf[4], -Rf[7]], hp = b.P["thigh_" + d], [kn, pp] = two(hp, an, LT, LS, add(b.P["shank_" + d], mul(f, 0.14)), f), h = unit(cross(pp, unit(sub(an, hp))));
    b.R["thigh_" + d] = lR(hp, kn, h);
    b.R["shank_" + d] = lR(kn, an, h);
    b.P["shank_" + d] = kn;
    b.R["foot_" + d] = Rt;
    b.P["foot_" + d] = an;
    b.R["toe_" + d] = Rf;
    b.P["toe_" + d] = tp;
  };
  const armTo = (b, d, w, Rh, hint) => {
    const sh = b.P["uarm_" + d];
    let D = sub(w, sh);
    if (len(D) > LU + LF - 4e-3) w = add(sh, mul(unit(D), LU + LF - 4e-3));
    const [el, pp] = two(sh, w, LU, LF, hint, [0, 1, 0]), h = unit(cross(unit(sub(w, sh)), pp));
    b.R["uarm_" + d] = lR(sh, el, h);
    b.R["farm_" + d] = lR(el, w, h);
    b.P["farm_" + d] = el;
    b.R["hand_" + d] = Rh || b.R["farm_" + d];
    b.P["hand_" + d] = w;
  };
  const move = (b, d, keep) => {
    for (const k in b.P) if (!keep.test(k)) b.P[k] = add(b.P[k], d);
  };
  const onOne = (b, d) => {
    const g = d === "L" ? 1 : -1, Rf = Rz(rad(g * 7)), an = [g * 0.02, 0.03, J["foot_" + d][2]], tp = add(an, V(Rf, sub(J["toe_" + d], J["foot_" + d]))), mid = mix(an, tp, 0.42), D0 = min(len(sub(b.P["thigh_" + d], b.P["foot_" + d])), LT + LS - 2e-3), kp = new RegExp("^(foot|toe)_" + d + "$");
    for (let i = 0; i < 4; i++) {
      const c = B.com(b);
      move(b, [mid[0] - c[0], mid[1] - c[1], 0], kp);
      const h = b.P["thigh_" + d], o = [h[0] - an[0], h[1] - an[1]], z = an[2] + sqrt(max(0.01, D0 * D0 - o[0] * o[0] - o[1] * o[1]));
      move(b, [0, 0, z - h[2]], kp);
      legTo(b, d, an, Rf, Rf, tp);
    }
  };
  const onTwo = (b) => {
    const F = "LR".split("").map((d) => ({ d, an: b.P["foot_" + d], Rt: b.R["foot_" + d], Rf: b.R["toe_" + d], tp: b.P["toe_" + d] })), q = F.map((f) => mix(f.an, f.tp, 0.4)), v = [q[1][0] - q[0][0], q[1][1] - q[0][1]], l2 = v[0] * v[0] + v[1] * v[1];
    for (let i = 0; i < 3; i++) {
      const c = B.com(b), t = clamp(((c[0] - q[0][0]) * v[0] + (c[1] - q[0][1]) * v[1]) / l2, 0.12, 0.88), e = [q[0][0] + v[0] * t - c[0], q[0][1] + v[1] * t - c[1]], n = Math.hypot(...e), k = n > 0.035 ? (n - 0.035) / n : 0;
      move(b, [e[0] * k, e[1] * k, 0], /^(foot|toe)_/);
      let dz = 0;
      for (const f of F) {
        const h = b.P["thigh_" + f.d], o = Math.hypot(h[0] - f.an[0], h[1] - f.an[1]), mz = f.an[2] + sqrt(max(0.01, (LT + LS - 3e-3) ** 2 - o * o));
        dz = max(dz, h[2] - mz);
      }
      if (dz) move(b, [0, 0, -dz], /^(foot|toe)_/);
      for (const f of F) legTo(b, f.d, f.an, f.Rf, f.Rt, f.tp);
    }
  };
  const post = (b, m) => {
    if (m.bal === "B") onTwo(b);
    else if (m.bal) onOne(b, m.bal);
    if (m.four) {
      const d = m.four, o = d === "L" ? "R" : "L", h = b.P["thigh_" + o], k = b.P["shank_" + o], u = sub(h, k), U = unit(u), nv = unit(sub([0, -0.25, 1], mul(U, dot([0, -0.25, 1], U)))), t = add(add(add(k, mul(u, 0.2)), mul(nv, 0.112)), [(o === "L" ? 1 : -1) * 0.03, 0, 0]), hp = b.P["thigh_" + d], g = d === "L" ? 1 : -1, D = sub(t, hp), L = len(D), [kn, pp] = two(hp, L > LT + LS ? add(hp, mul(unit(D), LT + LS - 0.01)) : t, LT, LS, add(hp, [g * 0.6, -0.42, 0.12]), [g, 0, 0]), x = unit(cross(pp, unit(sub(t, hp))));
      b.R["thigh_" + d] = lR(hp, kn, x);
      b.R["shank_" + d] = lR(kn, t, x);
      b.P["shank_" + d] = kn;
      b.P["foot_" + d] = t;
      b.R["foot_" + d] = b.R["shank_" + d];
      b.R["toe_" + d] = b.R["shank_" + d];
      b.P["toe_" + d] = add(t, V(b.R["shank_" + d], sub(J["toe_" + d], J["foot_" + d])));
    }
    for (const d of m.hips || "") {
      const g = d === "L" ? 1 : -1, r = b.R.root, at = (p) => add(b.P.root, V(r, sub(p, J.root))), w = at([g * (B.waist + 0.026), 0.045, HIP + 0.115]), dir = unit(V(r, [-g * 0.34, -0.86, -0.36])), z = mul(dir, -1);
      let x = V(r, [g, 0, 0]);
      x = unit(sub(x, mul(z, dot(x, z))));
      const y = cross(z, x);
      armTo(b, d, w, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], add(b.P["uarm_" + d], V(r, [g * 0.34, 0.24, -0.2])));
    }
    if (m.chest) for (const d of "LR") {
      const g = d === "L" ? 1 : -1, r = b.R.spine2, at = (x2, y2, z2) => add(b.P.spine2, V(r, sub([x2, y2, z2], J.spine2))), w = at(g * 0.11, -0.2, 1.23), dir = unit(V(r, [-g * 0.72, -0.42, 0.52])), z = mul(dir, -1);
      let x = V(r, [g * 0.5, -0.85, 0]);
      x = unit(sub(x, mul(z, dot(x, z))));
      const y = cross(z, x);
      armTo(b, d, w, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], at(g * 0.5, -0.1, 1.12));
    }
    if (m.grab) {
      const d = m.grab, R = b.R["foot_" + d];
      armTo(b, d, add(b.P["foot_" + d], V(R, [0, -0.055, 0.075])), null, add(b.P["uarm_" + d], [(d === "L" ? 1 : -1) * 0.1, 0.3, -0.15]));
    }
    return b;
  };
  B.solver = (m) => {
    const f = B.solve0(m);
    return m.bal || m.hips || m.grab || m.chest || m.four ? (s) => post(f(s), m) : f;
  };
  B.solve0 = (m) => {
    const feet = m.feet || "flat", pin = m.pin || "toes", plant = m.plant || [], fly = m.fly, qs = m.K.map(B.expand);
    const base = (q) => {
      const b = B.fk(q, feet);
      const c = pin === "toes" ? mul(add(b.P.toe_L, b.P.toe_R), 0.5) : pin === "hands" ? mul(add(b.P.hand_L, b.P.hand_R), 0.5) : b.P.root;
      B.shift(b, [-c[0], -c[1], -B.minz(b) + (q["pos.z"] || 0)]);
      return b;
    };
    const st = qs.map(base), A = st[0];
    for (const L of plant) if (/^foot/.test(L)) {
      const d = L.slice(5), z = J["toe_" + d][2] - A.P["toe_" + d][2];
      A.P["toe_" + d] = add(A.P["toe_" + d], [0, 0, z]);
    }
    return (s) => {
      const n = qs.length;
      let i = Math.floor(s), t = s - i, a = (i % n + n) % n, c = m.loop ? (a + 1) % n : min(a + 1, n - 1), q = {};
      if (m.loop) {
        const p = (a - 1 + n) % n, d = (a + 2) % n;
        for (const k in qs[0]) {
          const y0 = qs[p][k], y1 = qs[a][k], y2 = qs[c][k], y3 = qs[d][k];
          q[k] = 0.5 * (2 * y1 + (y2 - y0) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t * t + (3 * y1 - y0 - 3 * y2 + y3) * t * t * t);
        }
      } else for (const k in qs[0]) q[k] = qs[a][k] * (1 - t) + qs[c][k] * t;
      if (!plant.length) return base(q);
      const b = B.fk(q, feet), r0 = add(mul(st[a].P.root, 1 - t), mul(st[c].P.root, t));
      B.shift(b, sub(r0, b.P.root));
      for (const L of plant) {
        const [k, d] = L.split("_");
        if (k === "foot") {
          const Rf = A.R["toe_" + d], Rt = M(Rf, Rx(rad(q[`heel_${d}.lift`]))), tp = A.P["toe_" + d], an = sub(tp, V(Rt, sub(J["toe_" + d], J["foot_" + d]))), hp = b.P["thigh_" + d], [kn, pp] = two(hp, an, LT, LS, add(b.P["shank_" + d], mul([-Rf[1], -Rf[4], -Rf[7]], 0.14)), [-Rf[1], -Rf[4], -Rf[7]]), h = unit(cross(pp, unit(sub(an, hp))));
          b.R["thigh_" + d] = lR(hp, kn, h);
          b.R["shank_" + d] = lR(kn, an, h);
          b.P["shank_" + d] = kn;
          b.R["foot_" + d] = Rt;
          b.P["foot_" + d] = an;
          b.R["toe_" + d] = Rf;
          b.P["toe_" + d] = tp;
        } else {
          const w = A.P["hand_" + d], sh = b.P["uarm_" + d], [el, pp] = two(sh, w, LU, LF, b.P["farm_" + d], [0, 0, -1]), h = unit(cross(unit(sub(w, sh)), pp));
          b.R["uarm_" + d] = lR(sh, el, h);
          b.R["farm_" + d] = lR(el, w, h);
          b.P["farm_" + d] = el;
          b.R["hand_" + d] = A.R["hand_" + d];
          b.P["hand_" + d] = w;
        }
      }
      return b;
    };
  };
  window.RBody = B;
})();
