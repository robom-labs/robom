const M90 = (() => {
  const { sin, cos, PI, hypot, abs, min, max, atan2, sqrt, floor, exp, tan } = Math, rad = (d) => d * PI / 180, cl = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => {
    const t = cl((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }, ej = (x) => {
    x = cl(x);
    return x * x * x * (x * (6 * x - 15) + 10);
  };
  const mm = (a, b) => {
    const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = a, [b0, b1, b2, b3, b4, b5, b6, b7, b8] = b;
    return [a0 * b0 + a1 * b3 + a2 * b6, a0 * b1 + a1 * b4 + a2 * b7, a0 * b2 + a1 * b5 + a2 * b8, a3 * b0 + a4 * b3 + a5 * b6, a3 * b1 + a4 * b4 + a5 * b7, a3 * b2 + a4 * b5 + a5 * b8, a6 * b0 + a7 * b3 + a8 * b6, a6 * b1 + a7 * b4 + a8 * b7, a6 * b2 + a7 * b5 + a8 * b8];
  }, mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]], ad = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sb = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = (a) => {
    const n = hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  };
  const q4 = (m) => {
    const t = m[0] + m[4] + m[8];
    let s;
    if (t > 0) {
      s = sqrt(t + 1) * 2;
      return [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s];
    }
    if (m[0] > m[4] && m[0] > m[8]) {
      s = sqrt(1 + m[0] - m[4] - m[8]) * 2;
      return [(m[7] - m[5]) / s, s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s];
    }
    if (m[4] > m[8]) {
      s = sqrt(1 + m[4] - m[0] - m[8]) * 2;
      return [(m[2] - m[6]) / s, (m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s];
    }
    s = sqrt(1 + m[8] - m[0] - m[4]) * 2;
    return [(m[3] - m[1]) / s, (m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4];
  }, m9 = (q) => {
    const n = hypot(q[0], q[1], q[2], q[3]), w = q[0] / n, x = q[1] / n, y = q[2] / n, z = q[3] / n;
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  }, mx = (a, b, k) => {
    const u = q4(a);
    let v = q4(b);
    if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3] < 0) v = v.map((x) => -x);
    return m9([u[0] * (1 - k) + v[0] * k, u[1] * (1 - k) + v[1] * k, u[2] * (1 - k) + v[2] * k, u[3] * (1 - k) + v[3] * k]);
  }, rz = (a) => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1], ra = (u, v) => {
    const c = dt(u, v), w = cr(u, v), k = 1 / (1 + max(c, -0.99)), [x, y, z] = w;
    return [c + k * x * x, k * x * y - z, k * x * z + y, k * x * y + z, c + k * y * y, k * y * z - x, k * x * z - y, k * y * z + x, c + k * z * z];
  };
  const B = window.RBody;
  let D, T, rn, scene, cam, geo, mesh, sk, uni, bb, BN, HF, TW, ALL, mid, mbl, HT, HB, CV, nT, pos, si, sw, arw = [], floor_, mat_, grp, LOW, ready = 0, post_, SHR = 2048;
  const dec = (k) => {
    const s = atob(D[k]), a = new Uint8Array(s.length);
    for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
    return a.buffer;
  };
  const PA = {};
  const TK = -0.4;
  function rig() {
    BN = D.bones;
    for (const b of BN) PA[b.n] = b.p;
    HF = D.half;
    TW = D.tw;
    ALL = [...BN.map((b) => b.n), ...HF.map((h) => "h_" + h), ...TW];
    const O = Object.fromEntries(BN.map((b) => [b.n, b]));
    for (const b of BN) b.H = mm(tr(b.R), b.A);
    rig.O = O;
    rig.I = Object.fromEntries(ALL.map((n, i) => [n, i]));
  }
  function mats(b, br = 0) {
    const O = rig.O, R = { ...b.R }, P = { ...b.P };
    for (const s of "LR") {
      const f = R["foot_" + s], t = R["toe_" + s];
      if (!f || !t) continue;
      const q = mm(tr(f), t), a = atan2(q[7], q[8]);
      if (abs(a) > 0.12) {
        const k = TK * min(abs(a) - 0.12, 0.5) * (a < 0 ? -1 : 1), c = cos(k), n = sin(k);
        R["toe_" + s] = mm(t, [1, 0, 0, 0, c, -n, 0, n, c]);
        P["toe_" + s] = ad(P["toe_" + s], [0, 0, 0.01 * abs(k)]);
      }
    }
    const J = B.J, OS = {};
    for (const s of "LR") {
      const g = s === "L" ? -1 : 1;
      for (const [k, r, N] of [[D.sx, R.spine2, ["uarm_", "farm_", "hand_"]], [D.hx, R.root, ["thigh_", "shank_", "foot_"]]]) {
        if (!k) continue;
        const x = g * k, d = [r[0] * x, r[3] * x, r[6] * x], Q = N[2] === "hand_" && b.fr && b.fr.includes(s) ? ad(P[N[2] + s], d) : P[N[2] + s], T0 = P["toe_" + s];
        for (const n of N) P[n + s] = ad(P[n + s], d);
        ik({ P, R }, N.map((n) => n + s), Q);
        if (N[2] === "foot_") P["toe_" + s] = T0;
      }
      OS[s] = [g * (D.sx || 0), 0, 0];
    }
    const UP = {};
    for (const s of "LR") {
      const T2 = R.spine2, d = un(sb(P["farm_" + s], P["uarm_" + s])), u = ss(0.12, 0.92, d[0] * T2[2] + d[1] * T2[5] + d[2] * T2[8]), v = [T2[2], T2[5], T2[8]];
      UP[s] = v.map((x) => x * u * 0.052);
      if (u > 0.01) {
        const Q = P["hand_" + s], e = un(sb(Q, P["farm_" + s])), bd = ss(0.1, 0.6, 1 - dt(d, e)), w = v.map((x) => x * u * 0.04);
        for (const n of ["uarm_", "farm_", "hand_"]) P[n + s] = ad(P[n + s], w);
        if (bd > 0) ik({ P, R }, ["uarm_" + s, "farm_" + s, "hand_" + s], ad(P["hand_" + s], w, -bd));
      }
    }
    const out = {}, U = {};
    for (const s of "LR") {
      const c = O["clav_" + s], Rs = b.R.spine2, p0 = ad(b.P.spine2, mv(Rs, sb(c.j, J.spine2))), a = un(mv(Rs, sb(ad(J["uarm_" + s], OS[s]), c.j))), d = un(ad(sb(P["uarm_" + s], p0), UP[s]));
      R["clav_" + s] = mm(mx([1, 0, 0, 0, 1, 0, 0, 0, 1], ra(a, d), 0.9), Rs);
      P["clav_" + s] = p0;
    }
    const put = (n, o, Rr) => {
      const J0 = J[o.n] || o.j, L = mm(Rr, o.A), t = ad(P[o.n], mv(Rr, sb(o.j, J0)));
      out[n] = [L, sb(t, mv(L, o.m))];
      U[n] = mm(Rr, o.R);
    };
    for (const o of BN) put(o.n, o, R[o.n]);
    for (const s of "LR") {
      const o = out["clav_" + s];
      if (o) o[1] = ad(o[1], UP[s], 0.8);
    }
    const tz = (a, c) => {
      const q = q4(mm(tr(R[a]), R[c]));
      return wr(2 * atan2(q[3], q[0])) * ss(0.05, 0.3, q[0] * q[0] + q[3] * q[3]);
    }, wr = (x) => x > PI ? x - 2 * PI : x < -PI ? x + 2 * PI : x;
    for (const s of "LR") {
      put("tfarm_" + s, O["farm_" + s], mm(R["farm_" + s], rz(0.6 * wr(tz("farm_" + s, "hand_" + s)))));
      put("tthigh_" + s, O["thigh_" + s], mm(R["thigh_" + s], rz(-0.55 * wr(tz("root", "thigh_" + s)))));
      put("tuarm_" + s, O["uarm_" + s], mm(R["uarm_" + s], rz(-0.5 * wr(tz("spine2", "uarm_" + s)))));
    }
    for (const h of HF) {
      const o = O[h], p = PA[h], hp = O[p], a = out["tfarm_" + h.slice(-1)] && /^hand/.test(h) ? "tfarm_" + h.slice(-1) : p, c = /^(thigh|uarm)/.test(h) ? "t" + h : h, H = o.H.map((x, i) => (x + hp.H[i]) / 2), L = mm(mx(U[a], U[c], 0.5), H), at2 = (n) => ad(out[n][1], mv(out[n][0], o.m)), q = ad(at2(a), at2(c)).map((x) => x / 2);
      if (/^uarm/.test(h)) {
        const T2 = R.spine2, d = un(sb(P["farm_" + h.slice(-1)], P[h])), u = ss(-0.1, 0.8, d[0] * T2[2] + d[1] * T2[5] + d[2] * T2[8]), k = 1 + 0.19 * u;
        for (let i = 0; i < 9; i++) L[i] *= k;
      }
      if (/^thigh/.test(h)) {
        const T2 = R.root, d = un(sb(P["shank_" + h.slice(-1)], P[h])), f = Math.sign(J["toe_" + h.slice(-1)][1] - J["foot_" + h.slice(-1)][1]) || 1, e = -(d[0] * T2[1] + d[1] * T2[4] + d[2] * T2[7]) * f, u = ss(0.1, 0.45, e);
        if (u > 0) {
          const c2 = [o.m[0], o.m[1] + f * 0.09, o.m[2]], w = ad(q, mv(L, sb(c2, o.m))), k = 1 - 0.07 * u;
          L[1] *= k;
          L[4] *= k;
          L[7] *= k;
          out["h_" + h] = [L, sb(w, mv(L, c2))];
          continue;
        }
      }
      out["h_" + h] = [L, sb(q, mv(L, o.m))];
    }
    if (br) for (const n of ["spine2", "h_spine2", "h_head"]) {
      const o = out[n];
      if (!o) continue;
      const c = rig.O.spine2.m, c1 = [c[0], c[1], c[2] + 0.12], w = ad(o[1], mv(o[0], c1)), k = 1 + br * 0.016 * (n === "spine2" ? 1 : 0.5);
      const L = mm(o[0], [1 + br * 8e-3, 0, 0, 0, k, 0, 0, 0, 1]);
      out[n] = [L, sb(w, mv(L, c1))];
    }
    return out;
  }
  // 뼈 자리를 한 줄로 편 표. 점마다 이름으로 찾던 것을 번호로 찾는다(값은 그대로)
  const flt = (M) => {
    const n = ALL.length, t = new Float64Array(n * 12);
    for (let i = 0, j = 0; i < n; i++, j += 12) {
      const m = M[ALL[i]], L = m[0], p = m[1];
      t[j] = L[0];
      t[j + 1] = L[1];
      t[j + 2] = L[2];
      t[j + 3] = p[0];
      t[j + 4] = L[3];
      t[j + 5] = L[4];
      t[j + 6] = L[5];
      t[j + 7] = p[1];
      t[j + 8] = L[6];
      t[j + 9] = L[7];
      t[j + 10] = L[8];
      t[j + 11] = p[2];
    }
    M.$t = t;
    return t;
  }, vz = (M, i) => {
    const T2 = M.$t || flt(M), a = i * 3, c = i * 4, x = pos[a], y = pos[a + 1], h = pos[a + 2];
    let z = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw[c + k];
      if (w) {
        const j = si[c + k] * 12 + 8;
        z += w * (T2[j] * x + T2[j + 1] * y + T2[j + 2] * h + T2[j + 3]);
      }
    }
    return z;
  };
  const vert = (M, i) => {
    const T2 = M.$t || flt(M), a = i * 3, c = i * 4, p = pos[a], q = pos[a + 1], r = pos[a + 2];
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw[c + k];
      if (!w) continue;
      const j = si[c + k] * 12;
      x += w * (T2[j] * p + T2[j + 1] * q + T2[j + 2] * r + T2[j + 3]);
      y += w * (T2[j + 4] * p + T2[j + 5] * q + T2[j + 6] * r + T2[j + 7]);
      z += w * (T2[j + 8] * p + T2[j + 9] * q + T2[j + 10] * r + T2[j + 11]);
    }
    return [x, y, z];
  };
  // 점이 가장 많이 따르는 뼈
  let dm_ = {};
  const dom = (v) => {
    if (dm_.s !== sw) {
      const n = sw.length / 4, d = new Uint8Array(n);
      for (let j = 0; j < n; j++) {
        let k = 0;
        for (let i = 1; i < 4; i++) if (sw[j * 4 + i] > sw[j * 4 + k]) k = i;
        d[j] = si[j * 4 + k];
      }
      dm_ = { s: sw, d, n: ALL.map((n2) => /foot|toe/.test(n2) ? n2.slice(-1) : "") };
    }
    return dm_.d[v];
  };
  // 이름이 맞는 뼈들, 그 뼈들을 따르는 만큼
  const ON = {}, onb = (re) => ON[re.source] || (ON[re.source] = ALL.map((n) => re.test(n))), wsum = (re, v) => {
    const on = onb(re), c = v * 4;
    let w = 0;
    for (let k = 0; k < 4; k++) if (on[si[c + k]]) w += sw[c + k];
    return w;
  };
  const VW = { stand: { y: 0, e: 3, a: [] }, crunch: { y: 60, e: 30, a: ["head"], mat: 1 }, squat: { y: 70, e: 7, a: ["hip"] }, lunge: { y: 70, e: 7, a: ["hip"] }, sldl: { y: -128, e: 7, a: ["head", "foot_R"] }, calf: { y: 150, e: 5, lo: 0.82, a: ["heel_L"] }, bridge: { y: 58, e: 3, a: ["belly"] }, deadbug: { y: 62, e: 17, a: ["foot", "hand"], mat: 1 }, plank: { y: 62, e: 1, a: [] }, sideplank: { y: -24, e: 12, a: ["side_L"], mat: 1 }, birddog: { y: 68, e: 11, a: ["foot", "hand"], mat: 1 }, pushup: { y: 48, e: 2, a: ["chestb"], mat: 1 }, sideleg: { y: 206, e: 6, a: ["foot_L"] }, toe: { y: 52, e: 7, lo: 0.82, a: ["toe_L"] }, calfb: { y: 112, e: 6, lo: 0.82, a: ["heel_L"] }, slbr: { y: -58, e: 3, a: ["belly"] }, kneeup: { y: 40, e: 6, a: ["knee_L"] }, armdrv: { y: 48, e: 6, a: ["elb_L", "elb_R"] }, goodm: { y: 109, e: 7, a: ["head"] }, superm: { y: 66, e: 24, a: ["hand_L", "foot_R"] }, bandw: { y: 150, e: 7, a: ["side_L"] }, march: { y: 44, e: 6, a: ["knee"] }, highk: { y: 58, e: 6, a: ["knee"] }, buttk: { y: 116, e: 6, a: ["foot"] }, legswing: { y: -66, e: 6, a: ["foot_L"] }, legsd: { y: -24, e: 6, a: ["foot_L"] }, armsw: { y: 58, e: 6, a: ["hand_L"] }, openarm: { y: 26, e: 10, a: ["hand"] }, twist: { y: 14, e: 14, a: ["elb_L"] }, hipcir: { y: 26, e: 15, a: ["hipo"] }, ankle: { y: 66, e: 8, a: ["toe_L"] }, lungetw: { y: 44, e: 12, a: ["elb_L"] }, sidelg: { y: 10, e: 7, a: ["side_L", "side_R"] }, hipopen: { y: 4, e: 9, a: ["knee_L"] }, hamsw: { y: -122, e: 7, a: ["hand_L"] }, walk: { y: 56, e: 6, a: [] }, calfst: { y: 74, e: 7, a: ["hipf"] }, soleus: { y: 74, e: 7, a: ["hipd"] }, hamst: { y: -122, e: 7, a: ["hip"] }, quadst: { y: 74, e: 6, a: ["foot_R"] }, hipflx: { y: 58, e: 7, a: ["hipd"] }, fig4: { y: 112, e: 8, a: ["hipd"] }, sidebd: { y: 6, e: 6, a: ["hand_R"] }, chestst: { y: 66, e: 7, a: ["hand_L"] }, fold: { y: 126, e: 20, a: ["hand_L"] }, innst: { y: -20, e: 7, a: ["hipd"] }, breath: { y: 28, e: 5, a: ["hand"] }, run: { y: 58, e: 6, a: [] } };
  const STY = { bridge: 1.4, slbr: 1.1, toe: 1.1, superm: 1.2, birddog: 2.2, deadbug: 0.4, calf: 0.5, calfb: 0.5, sideleg: 0.6, kneeup: 0.6, hipopen: 0 };
  for (const k in STY) {
    const m = MOVES[k];
    if (!m || m._st) continue;
    m._st = 1;
    m.T[0] += STY[k];
    if (m.loop && m.T.length === 4) m.T[2] += STY[k];
  }
  const sty = (id, i) => {
    const k = id.replace(/_R$/, ""), m = MOVES[id];
    return m.loop ? i % 2 ? 0 : STY[k] || 0 : i ? 0 : STY[k] || 0;
  };
  const SUP = { legswing: "R", legsd: "R", quadst: "L", fig4: "L", sideleg: "R", hipopen: "R" }, sup = (id) => {
    const s = SUP[id.replace(/_R$/, "")];
    return s && /_R$/.test(id) ? s === "L" ? "R" : "L" : s;
  };
  function post(id) {
    const s = sup(id);
    if (!s) return null;
    const o = slv(id);
    if (o.post) return o.post;
    let x = 0, y = 0;
    const N = o.m.K.length;
    for (let i = 0; i < N; i++) {
      const p = o.f(i).P["uarm_" + s];
      x += p[0] / N;
      y += p[1] / N;
    }
    const g = s === "L" ? 1 : -1;
    return o.post = [x + g * 0.17, y - 0.3, 0.955];
  }
  function reach(b, s, Q) {
    const J = B.J, g = s === "L" ? 1 : -1, u0 = sb(J["farm_" + s], J["uarm_" + s]), f0 = sb(J["hand_" + s], J["farm_" + s]), l1 = hypot(...u0), l2 = hypot(...f0), a = b.P["uarm_" + s], P_ = D.b === "m" ? [0.074, 0.042] : [0.052, 0.041], W = [Q[0], Q[1] + P_[0], Q[2] + P_[1]], d = sb(W, a), L = min(hypot(...d), (l1 + l2) * 0.992), u = un(d), pl = [g * 0.42, 0.8, -0.28], pp = un(ad(pl, u, -dt(pl, u))), c = cl((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), e = ad(ad(a, u, l1 * c), pp, l1 * sqrt(1 - c * c)), h = ad(a, u, L), R = b.R;
    const G = ra(un(mv(R["uarm_" + s], u0)), un(sb(e, a)));
    R["uarm_" + s] = mm(G, R["uarm_" + s]);
    const F = mm(G, R["farm_" + s]);
    R["farm_" + s] = mm(ra(un(mv(F, f0)), un(sb(h, e))), F);
    b.P["farm_" + s] = e;
    b.P["hand_" + s] = h;
    const f = un([-g * 0.1, -1, -0.16]), n = un(ad([0, 0, -1], f, f[2])), mz = f.map((x) => -x), mx_ = n.map((x) => x * (s === "L" ? -1 : 1)), my = cr(mz, mx_);
    R["hand_" + s] = [mx_[0], my[0], mz[0], mx_[1], my[1], mz[1], mx_[2], my[2], mz[2]];
    return b;
  }
  const vw = (id) => {
    const k = id.replace(/_R$/, ""), m = MOVES[id], v = VW[k] || {};
    return { y: v.y !== void 0 ? /_R$/.test(id) ? -v.y : v.y : m.yaw ?? 40, e: v.e ?? (lying(id) ? 17 : 7), a: /_R$/.test(id) ? (v.a || []).map((x) => x.replace(/_([LR])$/, (m2, q) => q === "L" ? "_R" : "_L")) : v.a || [], mat: v.mat ?? lying(id), s: v.s, lo: v.lo };
  };
  function ik(b, ch, Q, sf) {
    const J = B.J, [A, E, H] = ch, P = b.P, R = b.R, u0 = sb(J[E], J[A]), f0 = sb(J[H], J[E]), l1 = hypot(...u0), l2 = hypot(...f0), a = P[A], d = sb(Q, a), l = l1 + l2, L0 = hypot(...d), L = sf === 2 ? min(L0, max(l * 0.9985, hypot(...sb(P[H], a)))) : sf && L0 > l * 0.9945 ? l * (0.9985 - 4e-3 * exp(-(L0 / l - 0.9945) / 4e-3)) : min(L0, l * 0.9985), u = un(d);
    let pl = sb(P[E], ad(a, sb(P[H], a), 0.5));
    {
      const w = mv(R[A], [0, /thigh/.test(A) ? -1 : 1, 0]), c2 = dt(pl, w);
      pl = ad(pl, w, (sqrt(c2 * c2 + 9e-4) - c2) / 2);
    }
    const pp = un(ad(pl, u, -dt(pl, u))), c = cl((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), e = ad(ad(a, u, l1 * c), pp, l1 * sqrt(1 - c * c)), h = ad(a, u, L), G = ra(un(mv(R[A], u0)), un(sb(e, a)));
    R[A] = mm(G, R[A]);
    const F = mm(G, R[E]);
    R[E] = mm(ra(un(mv(F, f0)), un(sb(h, e))), F);
    const mvd = sb(h, P[H]);
    P[E] = e;
    P[H] = h;
    const t = H.replace("foot", "toe");
    if (t !== H && P[t]) P[t] = ad(P[t], mvd);
    return b;
  }
  const LEG = (s) => ["thigh_" + s, "shank_" + s, "foot_" + s], ARM = (s) => ["uarm_" + s, "farm_" + s, "hand_" + s], all = (b, d, sk2) => {
    for (const k in b.P) if (!sk2 || !sk2.test(k)) b.P[k] = ad(b.P[k], d);
  };
  const hold = (b, ch, H, w, l, up, u1 = 0.45) => {
    const E = ch[2], t = ad(H.p.map((x) => x * (1 - w)), b.P[E], w);
    t[2] += up * ss(0, u1, l) * (1 - ss(0.45, 1, l));
    const R0 = b.R[E], Rn = w <= 0 ? H.r : w >= 1 ? R0 : mx(H.r, R0, w);
    ik(b, ch, t);
    if (Rn !== R0) {
      const e2 = E.replace("foot", "toe");
      if (e2 !== E && b.P[e2]) {
        const d = mv(tr(R0), sb(b.P[e2], b.P[E]));
        b.P[e2] = ad(b.P[E], mv(Rn, d));
        b.R[e2] = mm(mm(Rn, tr(R0)), b.R[e2]);
      }
      b.R[E] = Rn;
    }
    return b;
  }, grab = (z, n) => ({ p: z.P[n], r: z.R[n] });
  const M9n = (v) => {
    const k = dom(v);
    return dm_.n[k];
  };
  const flat = (b, s, p) => {
    const R = b.R["hand_" + s], g = s === "L" ? 1 : -1;
    let f = un([-R[2], -R[5], 0]);
    const n = [0, 0, -1], mz = f.map((x) => -x), mx_ = n.map((x) => -x * g), my = cr(mz, mx_);
    const r = [mx_[0], my[0], mz[0], mx_[1], my[1], mz[1], mx_[2], my[2], mz[2]];
    return { p: [p[0], p[1], HZ()], r };
  };
  let hz_ = 0;
  const HZ = () => {
    if (hz_ && hz_.d === D) return hz_.z;
    geom();
    const pf = palm.d === D ? palm.f : 0;
    palm(1);
    const O = rig.O.hand_L, A = mm([0, 0, 0, 0, 0, 0, 0, 0, 0], O.A);
    let m = 0;
    const zs = [];
    const L = mm(tr([1, 0, 0, 0, 1, 0, 0, 0, 1]), O.A);
    for (let i = 0; i < D.n; i += 2) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (ALL[si[i * 4 + k]] === "hand_L") w += sw[i * 4 + k];
      if (w < 0.97) continue;
      const q = mv(L, sb([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], O.m));
      zs.push(-q[0]);
    }
    palm(pf);
    zs.sort((a, b) => b - a);
    m = zs[floor(zs.length * 0.02)];
    hz_ = { d: D, z: m, a: [0, 0.01, 0.03, 0.1, 0.3].map((k) => +zs[floor(zs.length * k)].toFixed(4)) };
    window.__hz = hz_.a;
    return hz_.z;
  };
  const toed = (f) => {
    const T0 = (b) => {
      for (const q of "LR") {
        const F = b.R["foot_" + q], h = un([F[0], F[3], 0]), c = [-h[1], h[0], 0];
        b.R["toe_" + q] = mm([h[0], c[0], 0, h[1], c[1], 0, 0, 0, 1], [1, 0, 0, 0, 0.992, -0.13, 0, 0.13, 0.992]);
        b.P["toe_" + q] = ad(b.P["foot_" + q], mv(F, sb(B.J["toe_" + q], B.J["foot_" + q])));
      }
      return b;
    }, low = (b) => {
      const M = mats(b), o = { L: 9, R: 9 };
      for (const v of LOW) {
        const q = M9n(v);
        if (q) o[q] = min(o[q], vz(M, v));
      }
      return o;
    }, dn = (b, g) => {
      for (const q of "LR") ik(b, LEG(q), ad(b.P["foot_" + q], [0, 0, -g[q]]));
      return b;
    }, tb = [];
    for (let i = 0; i <= 4; i++) {
      const g = { L: 0, R: 0 };
      for (let k = 0; k < 3; k++) {
        const l = low(dn(T0(f(i / 4)), g));
        g.L += l.L;
        g.R += l.R;
      }
      tb.push(g);
    }
    return (s) => {
      const x = cl(s) * 4, i = min(3, floor(x)), u = x - i, g = {};
      for (const q of "LR") g[q] = tb[i][q] + (tb[i + 1][q] - tb[i][q]) * u;
      return dn(T0(f(s)), g);
    };
  };
  const toeb = (f) => {
    const T0 = (b) => {
      for (const q of "LR") {
        const F = b.R["foot_" + q], h = un([F[0], F[3], 0]), c = [-h[1], h[0], 0];
        b.R["toe_" + q] = mm([h[0], c[0], 0, h[1], c[1], 0, 0, 0, 1], [1, 0, 0, 0, 0.982, 0.19, 0, -0.19, 0.982]);
        b.P["toe_" + q] = ad(b.P["foot_" + q], mv(F, sb(B.J["toe_" + q], B.J["foot_" + q])));
      }
      return b;
    }, tb = [];
    for (let i = 0; i <= 8; i++) {
      const M = mats(T0(f(i / 8)));
      let m = 9;
      for (const v of LOW) if (M9n(v)) m = min(m, vz(M, v));
      tb.push(-m);
    }
    return (s) => {
      const x = cl(s) * 8, i = min(7, floor(x)), b = T0(f(s));
      all(b, [0, 0, tb[i] + (tb[i + 1] - tb[i]) * (x - i)]);
      return b;
    };
  };
  let fv_ = {};
  const FV = () => {
    if (fv_.d === D) return fv_.v;
    const v = [];
    for (let i = 0; i < D.n; i++) if (M9n(i)) v.push(i);
    fv_ = { d: D, v };
    return v;
  };
  const lowOf = (b, re, V) => {
    const M = mats(b);
    let m = 9;
    const on = onb(re);
    for (const v of V || LOW) if (on[dom(v)]) m = min(m, vz(M, v));
    return m;
  };
  const relj = (b, c, p, k, kids) => {
    const R0 = b.R[k], P0 = b.P[k];
    b.R[k] = mm(b.R[p], mm(tr(c.R[p]), c.R[k]));
    const G = mm(b.R[k], tr(R0));
    for (const n of kids) {
      b.P[n] = ad(P0, mv(G, sb(b.P[n], P0)));
      b.R[n] = mm(G, b.R[n]);
    }
    return b;
  };
  const RX = (a) => {
    const c = cos(a), n = sin(a);
    return [1, 0, 0, 0, c, -n, 0, n, c];
  };
  const NOD = -1;
  const FX = { pushup: (f) => {
    const z = f(0), dn = [0, 0.16, 0], H = { L: flat(z, "L", ad(z.P.hand_L, dn)), R: flat(z, "R", ad(z.P.hand_R, dn)) };
    const ty = z.P.toe_L[1];
    return (s) => {
      const b = f(s);
      all(b, [0, ty - b.P.toe_L[1], 0]);
      for (const q of "LR") hold(b, ARM(q), H[q], 0, 0, 0);
      return b;
    };
  }, plank: (f) => {
    let ze = 0.05;
    const lay = (b) => {
      for (const q of "LR") {
        const A = "farm_" + q, Hn = "hand_" + q, E = b.P[A], d = sb(b.P[Hn], E), l = hypot(...d), h = un([d[0] * 0.6, d[1], 0]), u = (HZ() - ze) / l, c = sqrt(1 - u * u), n = [h[0] * c, h[1] * c, u], g = q === "L" ? 1 : -1, mz = h.map((x) => -x), mx_ = [0, 0, g], my = cr(mz, mx_);
        b.R[A] = mm(ra(un(d), n), b.R[A]);
        b.P[Hn] = ad(E, n, l);
        b.R[Hn] = [mx_[0], my[0], mz[0], mx_[1], my[1], mz[1], mx_[2], my[2], mz[2]];
      }
      return b;
    };
    for (let t = 0; t < 3; t++) {
      const b = lay(f(0)), M = mats(b);
      let m = 9;
      for (const v of LOW) {
        if (onb(/farm_L/)[dom(v)]) m = min(m, vz(M, v));
      }
      ze = b.P.farm_L[2] - m;
    }
    return (s) => lay(f(s));
  }, sideplank: (f, id) => {
    const q = /_R$/.test(id) ? "R" : "L", lp = (b, re) => {
      const M = mats(b);
      let m = null;
      for (const v of LOW) {
        if (!onb(re)[dom(v)]) continue;
        const p = vert(M, v);
        if (!m || p[2] < m[2]) m = p;
      }
      return m;
    }, A = new RegExp("farm_" + q), F = new RegExp("(foot|toe)_" + q), tilt = (b, G, o) => {
      for (const k in b.P) b.P[k] = ad(o, mv(G, sb(b.P[k], o)));
      for (const k in b.R) b.R[k] = mm(G, b.R[k]);
      return b;
    }, ry = (t2) => {
      const c = cos(t2), n = sin(t2);
      return [c, 0, n, 0, 1, 0, -n, 0, c];
    };
    let t = 0;
    for (let j = 0; j < 5; j++) {
      const b = tilt(f(1), ry(t), f(1).P.root), a = lp(b, A), c = lp(b, F), d = a[0] - c[0];
      if (abs(d) > 0.1) t += Math.atan((a[2] - c[2]) / d);
    }
    const e = tilt(f(1), ry(t), f(1).P.root), h = -lp(e, A)[2];
    all(e, [0, 0, h]);
    const Q = e.P["foot_" + q], E = e.P["farm_" + q], J = B.J, l = hypot(...sb(J["farm_" + q], J["uarm_" + q])), sg = Math.sign(Q[0] - E[0]) || 1;
    return (s) => {
      const b = f(s);
      tilt(b, ry(t), b.P.root);
      all(b, sb(Q, b.P["foot_" + q]));
      let lo = -0.5, hi = 0.5;
      const hz = (a) => {
        const p = ad(Q, mv(ry(a), sb(b.P["uarm_" + q], Q))), d = hypot(p[0] - E[0], p[1] - E[1]);
        return p[2] - E[2] - sqrt(max(0, l * l - d * d));
      };
      for (let k = 0; k < 22; k++) {
        const m = (lo + hi) / 2;
        if (hz(m) > 0 === sg > 0) hi = m;
        else lo = m;
      }
      tilt(b, ry((lo + hi) / 2), Q);
      const u = b.P["uarm_" + q], U = "uarm_" + q;
      b.R[U] = mm(ra(un(sb(b.P["farm_" + q], u)), un(sb(E, u))), b.R[U]);
      for (const k of ["farm_" + q, "hand_" + q]) {
        b.P[k] = e.P[k];
        b.R[k] = e.R[k];
      }
      return b;
    };
  }, bridge: (f, id, o) => {
    const z = f(0), T0 = z.P.spine2, H = {}, ft = {};
    for (const s of "LR") {
      H[s] = ad(z.P["hand_" + s], [0, 0.012, 0]);
      ft[s] = z.P["foot_" + s];
    }
    const tb = [];
    const hy = z.P.head[1];
    let nod = null;
    const raw = (s) => {
      const b = f(s);
      all(b, [0, (T0[1] - b.P.spine2[1] + (hy - b.P.head[1])) / 2, 0], /foot|toe/);
      if (D.b === "m") {
        const G = RX(0.105 * (1 - cl(s))), o2 = b.P.spine2;
        for (const k of ["root", "spine1", "thigh_L", "thigh_R", "shank_L", "shank_R", "foot_L", "foot_R", "toe_L", "toe_R"]) {
          b.R[k] = mm(G, b.R[k]);
          b.P[k] = ad(o2, mv(G, sb(b.P[k], o2)));
        }
        for (const q of "LR") {
          for (const k of ["foot_", "toe_"]) if (!/^slbr/.test(id)) {
            b.R[k + q] = mm(tr(G), b.R[k + q]);
          }
        }
      }
      if (nod) b.R.head = mm(RX(nod[0] + (nod[1] - nod[0]) * cl(s)), b.R.head);
      return b;
    };
    {
      const n_ = [];
      for (let i = 0; i < 2; i++) {
        const b = raw(i), a = lowOf(b, /head/), lo = lowOf(b, /spine|root|thigh|head/);
        n_.push(cl((a - lo) / 0.2, 0, 0.24) * NOD);
      }
      nod = n_;
      if (D.b === "m") {
        const b = raw(0), r = lowOf(b, /head/) - lowOf(b, /spine|root|thigh|head/);
        nod = [nod[0] + cl(r / 0.16, 0, 0.16) * NOD, nod[1]];
      }
    }
    for (let i = 0; i <= 12; i++) {
      const M = mats(raw(i / 12));
      let m = 9;
      for (const v of LOW) {
        const w = wsum(/shank|foot|toe|hand|farm|uarm/, v);
        if (w < 0.15) m = min(m, vz(M, v));
      }
      tb.push(-m);
    }
    let hz = 0, fz = { L: 0, R: 0 };
    const hq = H.L[2] + tb[0], run = (s) => {
      const b = raw(s), x = cl(s) * 12, i = min(11, floor(x)), dz = tb[i] + (tb[i + 1] - tb[i]) * (x - i);
      all(b, [0, 0, dz], /foot|toe/);
      for (const q of "LR") {
        const fr = /^slbr/.test(id) && q === (/_R$/.test(id) ? "L" : "R");
        if (fr) {
          const d = ad(sb(b.P["shank_" + q], [0, 0, 0]), [0, 0, 0]);
          const g = f(s), dd = sb(b.P["thigh_" + q], g.P["thigh_" + q]);
          for (const k of ["foot_", "toe_"]) b.P[k + q] = ad(g.P[k + q], dd);
        } else {
          if (/^slbr/.test(id)) {
            const F = b.R["foot_" + q], h = un([F[0], F[3], 0]), R = [h[0], -h[1], 0, h[1], h[0], 0, 0, 0, 1];
            b.R["foot_" + q] = R;
            b.R["toe_" + q] = R;
            b.P["toe_" + q] = ad(b.P["foot_" + q], mv(R, sb(B.J["toe_" + q], B.J["foot_" + q])));
          }
          ik(b, LEG(q), ad(ft[q], [0, 0, fz[q]]));
        }
      }
      for (const q of "LR") {
        const Q = [H[q][0], H[q][1], hq + hz], a = b.P["uarm_" + q];
        b.P["farm_" + q] = ad(ad(a, sb(Q, a), 0.53), [q === "L" ? 0.06 : -0.06, 0, 0.02]);
        b.R["uarm_" + q] = z.R["uarm_" + q];
        ik(b, ARM(q), Q);
      }
      return b;
    };
    {
      const M = mats(run(0));
      let m = 9;
      for (const v of LOW) {
        const w = wsum(/hand/, v);
        if (w > 0.4) m = min(m, vz(M, v));
      }
      hz = -m;
      for (const q of "LR") {
        m = 9;
        for (const v of LOW) if (M9n(v) === q) {
          m = min(m, vz(M, v));
        }
        fz[q] = m < 0.05 ? -m : 0;
      }
    }
    return run;
  }, crunch: (f) => {
    const z = f(0), Y0 = z.P.root[1], ft = { L: z.P.foot_L, R: z.P.foot_R }, low = (b) => {
      const M = mats(b);
      let m = 9;
      for (const v of LOW) {
        const w = wsum(/shank|foot|toe|hand|farm|uarm|head/, v);
        if (w < 0.15) m = min(m, vz(M, v));
      }
      return m;
    }, tb = [];
    for (let i = 0; i <= 8; i++) tb.push(-low(f(i / 8)));
    return (s) => {
      const b = f(s), x = cl(s) * 8, i = min(7, floor(x));
      all(b, [0, Y0 - b.P.root[1], tb[i] + (tb[i + 1] - tb[i]) * (x - i)], /foot|toe/);
      for (const q of "LR") {
        ik(b, LEG(q), ft[q]);
        const g = q === "L" ? 1 : -1;
        {
          const Hd = b.R.head, f2 = un(mv(Hd, [-g * 0.62, 0.38, 0.68])), n0 = mv(Hd, [-g * 0.55, -0.83, 0]), n = un(sb(n0, f2.map((x2) => x2 * dt(n0, f2)))), mz = f2.map((x2) => -x2), mx_ = n.map((x2) => -x2 * g), my = cr(mz, mx_);
          b.R["hand_" + q] = [mx_[0], my[0], mz[0], mx_[1], my[1], mz[1], mx_[2], my[2], mz[2]];
          ik(b, ARM(q), ad(b.P.head, mv(Hd, [g * 0.104, 0.052, -0.012])));
        }
      }
      return b;
    };
  }, birddog: (f) => {
    const z = f(0), H = { L: flat(z, "L", z.P.hand_L), R: flat(z, "R", z.P.hand_R) };
    return (s) => {
      const b = f(s), q = (s % 4 + 4) % 4, up = { L: q < 2 ? 1 - abs(q - 1) : 0, R: q >= 2 ? 1 - abs(q - 3) : 0 };
      {
        const o = q < 2 ? 0 : 2, u = q - o < 1 ? q - o : 2 - (q - o), v = u * u * (1.6 - 0.6 * u), c = f(o + v), k = q < 2 ? "R" : "L", e = k === "R" ? "L" : "R";
        b.R.root = z.R.root;
        relj(b, z, "root", "thigh_" + e, ["shank_" + e, "foot_" + e, "toe_" + e]);
        relj(b, z, "thigh_" + e, "shank_" + e, ["foot_" + e, "toe_" + e]);
        relj(b, c, "thigh_" + k, "shank_" + k, ["foot_" + k, "toe_" + k]);
      }
      all(b, sb(z.P.root, b.P.root));
      {
        const k = q < 2 ? "R" : "L", u = q < 2 ? 1 - abs(q - 1) : 1 - abs(q - 3), h = (D.b === "m" ? 0.023 : 0.029) * ss(0, 0.16, u), re = new RegExp("_" + k + "$"), up_ = b.P["thigh_" + k], o = b.P["thigh_" + (k === "R" ? "L" : "R")], a = h / (up_[0] - o[0]), c = cos(a), n = sin(a), G = [c, 0, -n, 0, 1, 0, n, 0, c];
        b.R.root = mm(G, b.R.root);
        for (const j in b.P) {
          if (/^(thigh|shank|foot|toe)/.test(j)) {
            if (re.test(j)) b.P[j] = ad(b.P[j], [0, 0, h]);
          } else b.P[j] = ad(b.P[j], [0, 0, h / 2]);
        }
      }
      for (const k of "LR") {
        hold(b, ARM(k), H[k], ss(0.05, 0.8, up[k]), up[k], 0.07);
      }
      return b;
    };
  }, toe: (f) => {
    const h = (b) => ad(b.P.foot_L, mv(b.R.foot_L, [0, 0.055, -0.07])), z = h(f(0)), g = (s) => {
      const b = f(s), d = sb(z, h(b));
      all(b, [0, d[1], d[2]]);
      return b;
    }, t = [];
    for (let i = 0; i <= 8; i++) t.push(-lowOf(g(i / 8), /foot|toe/, FV()));
    return (s) => {
      const b = g(s), x = cl(s) * 8, i = min(7, floor(x));
      all(b, [0, 0, t[i] + (t[i + 1] - t[i]) * (x - i)]);
      return b;
    };
  }, march: (f) => {
    const H = { R: grab(f(0), "foot_R"), L: grab(f(1), "foot_L") }, Z = f(0).P.root[2];
    return (s) => {
      const b = f(s);
      all(b, [-0.05 * cos(PI * s), 0, Z - b.P.root[2] - 6e-3 * (1 - cos(2 * PI * s))], /foot|toe/);
      for (const q of "LR") {
        const l = max(0, ((q === "R" ? -1 : 1) * cos(PI * s) + 0.03) / 1.03);
        hold(b, LEG(q), H[q], ss(0.1, 1, l), l, 0.05, 0.5);
      }
      return b;
    };
  }, walk: (f) => {
    const z = f(0), J = B.J, g0 = {}, SO = 2.55, z0 = B.solver({ K: [{ hip: [2, 2, 3], knee: 4 }], T: [1] })(0), FL = {};
    for (const q of "LR") {
      const F = z0.R["foot_" + q], h = un([F[0], F[3], 0]);
      FL[q] = [h[0], -h[1], 0, h[1], h[0], 0, 0, 0, 1];
    }
    const set2 = (b, q, A, th, tt) => {
      ik(b, LEG(q), A);
      const G = mm(FL[q], RX(th)), t = sb(J["toe_" + q], J["foot_" + q]);
      b.R["foot_" + q] = G;
      b.P["toe_" + q] = ad(A, mv(G, t));
      b.R["toe_" + q] = mm(FL[q], RX(tt));
      return b;
    };
    const ho = [0, 0.055, -0.07], bo = sb(J.toe_L, J.foot_L);
    let ah = 0.08;
    {
      const b = f(1);
      set2(b, "L", b.P.foot_L, 0, 0);
      ah = b.P.foot_L[2] - lowOf(b, /(foot|toe)_L/);
    }
    bo[2] = -ah + 4e-3;
    ho[2] = -ah;
    bo[0] = 0;
    const yF = -0.27, yB = 0.31, V = (yB - yF) / 2, X = { L: z.P.foot_L[0], R: z.P.foot_R[0] }, r_ = rad;
    const hr = (u) => r_(16) * ss(1.1, 2, u) + r_(62 - 16) * ss(1.7, SO + 0.45, u);
    const ft = (u) => {
      u = (u % 4 + 4) % 4;
      let y, th, tt, lf = 0;
      if (u < SO) {
        y = yF + V * u;
        th = u < 0.55 ? -r_(14) * (1 - ss(0, 0.55, u)) : hr(u);
        tt = th < 0 ? th : 0;
      } else {
        const w = (u - SO) / (4 - SO), a = yF + V * SO, d = V * (4 - SO), h = w * w * (3 - 2 * w);
        y = a + (yF - a) * h + d * (w * (1 - w) * (1 - w) - w * w * (1 - w));
        const t0 = hr(SO);
        th = w < 0.2 ? hr(u) * (1 - ss(0, 0.75, w)) - 0 : t0 + 0;
        th = hr(u) * (1 - ss(0.1, 0.72, w)) - r_(14) * ss(0.35, 0.95, w);
        tt = th * ss(0, 0.3, w);
        lf = 0.05 * sin(PI * w) ** 1.15;
      }
      const G = RX(th), H = mv(G, ho), P = mv(G, bo), pv = th < 0 ? ho : bo, py = th < 0 ? H : P;
      return { y: y + pv[1] - py[1], z: -min(H[2], P[2], u < SO ? 9 : P[2] - 0.075 * max(0, sin(tt))) + lf, th, tt };
    };
    const CR = { L: [], R: [] };
    for (const q of "LR") for (let i = 0; i <= 11; i++) {
      const th = r_(-14 + i * 6.5), k = mv(RX(th), th < 0 ? ho : bo), b = f(1);
      set2(b, q, [X[q], b.P.root[1], -k[2]], th, th < 0 ? th : 0);
      CR[q].push(-lowOf(b, new RegExp("(foot|toe)_" + q), FV()));
    }
    const cr_ = (q, th) => {
      const x = cl((th / rad(1) + 14) / 6.5, 0, 10.999), i = floor(x);
      return CR[q][i] + (CR[q][i + 1] - CR[q][i]) * (x - i);
    };
    const lg = hypot(...sb(J.shank_L, J.thigh_L)) + hypot(...sb(J.foot_L, J.shank_L)), M_ = 64, ht = [];
    const hx = D.hx || 0;
    for (let i = 0; i < M_; i++) {
      const s = i * 4 / M_, b = f(s);
      let m = 9;
      for (const q of "LR") {
        const k = ft(q === "L" ? s : s + 2), h = sb(b.P["thigh_" + q], b.P.root), dy = b.P.root[1] + h[1] - (b.P.root[1] + k.y), u = ((q === "L" ? s : s + 2) % 4 + 4) % 4, l = lg * (u < SO ? 0.9985 : 0.9999);
        m = min(m, k.z + cr_(q, k.th) + sqrt(max(0.01, l * l - dy * dy)) - h[2]);
      }
      ht.push(m);
    }
    const lo = min(...ht), hh = ht.map((_, i) => {
      let x = lo + 0.045;
      for (let j = -3; j <= 3; j++) x = min(x, ht[(i + j + M_) % M_]);
      return x;
    }), sm = hh.map((_, i) => {
      let a = 0, c = 0;
      for (let j = -12; j <= 12; j++) {
        const k = exp(-j * j / 24);
        a += k * hh[(i + j + M_ * 2) % M_];
        c += k;
      }
      return a / c + 1e-3;
    }), HT2 = (s) => {
      const x = (s / 4 * M_ % M_ + M_) % M_, i = floor(x), t = x - i;
      return sm[i] + (sm[(i + 1) % M_] - sm[i]) * t;
    };
    return (s) => {
      const b = f(s);
      all(b, [0, 0, HT2(s) - b.P.root[2]]);
      for (const q of "LR") {
        const k = ft(q === "L" ? s : s + 2);
        set2(b, q, [X[q], b.P.root[1] + k.y, k.z + cr_(q, k.th)], k.th, k.tt);
      }
      return b;
    };
  }, legsd: (f, id) => {
    const q = /_R$/.test(id) ? "R" : "L", o = q === "L" ? "R" : "L";
    return (s) => {
      const b = f(s), F = b.P["foot_" + q], k = 1 - ss(0.02, 0.42, (F[0] - b.P["foot_" + o][0]) * (q === "L" ? 1 : -1));
      return ik(b, LEG(q), [F[0], F[1], max(F[2], b.P["foot_" + o][2] + 5e-3) + 0.024 * k]);
    };
  }, hamsw: (f, id) => {
    const q = /_R$/.test(id) ? "R" : "L", z = f(0), F = z.R["foot_" + q], E = z.R["toe_" + q], t = sb(z.P["toe_" + q], z.P["foot_" + q]), Q = [z.P["foot_" + q][0], -0.085, z.P["foot_" + q][2]], put_ = (s) => {
      const b = f(s);
      ik(b, LEG(q), Q);
      b.R["foot_" + q] = F;
      b.R["toe_" + q] = E;
      b.P["toe_" + q] = ad(b.P["foot_" + q], t);
      return b;
    };
    for (let i = 0; i < 2; i++) Q[2] -= lowOf(put_(0), new RegExp("(foot|toe)_" + q), FV());
    return put_;
  }, deadbug: (f) => D.b === "m" ? f : (s) => {
    const b = f(s), x = (s % 2 + 2) % 2, G = RX(-0.021 * (x < 1 ? x : 2 - x)), o = b.P.head, mvd = {};
    for (const q of "LR") mvd[q] = sb(ad(o, mv(G, sb(b.P["uarm_" + q], o))), b.P["uarm_" + q]);
    for (const k in b.P) {
      if (/arm_|hand_/.test(k)) {
        b.P[k] = ad(b.P[k], mvd[k.slice(-1)]);
        continue;
      }
      b.R[k] = mm(G, b.R[k]);
      b.P[k] = ad(o, mv(G, sb(b.P[k], o)));
    }
    return b;
  }, hipopen: (f, id) => {
    const q = /_R$/.test(id) ? "R" : "L", H = grab(f(0), "foot_" + q);
    return (s) => {
      const b = f(s), l = s < 1 ? s : s < 2 ? 1 : 3 - s, w = ss(0.04, 0.85, l);
      return hold(b, LEG(q), H, w, l, 0.1);
    };
  }, legswing: (f, id) => {
    const q = /_R$/.test(id) ? "R" : "L", o = q === "L" ? "R" : "L";
    return (s) => {
      const b = f(s), F = b.P["foot_" + q], k = 1 - ss(0.04, 0.34, abs(F[1] - b.P["foot_" + o][1]));
      return ik(b, LEG(q), [F[0], F[1], max(F[2], b.P["foot_" + o][2] + 5e-3) + 0.05 * k]);
    };
  }, sldl: (f, id) => {
    const q = /_R$/.test(id) ? "L" : "R", o = q === "L" ? "R" : "L";
    return (s) => {
      const b = f(s), F = b.P["foot_" + q], g = b.P["foot_" + o][2] + 0.085;
      return F[2] < g ? ik(b, LEG(q), [F[0], F[1], g]) : b;
    };
  }, bandw: (f) => {
    const g = f(0.5), ht = [g.P.foot_L, g.P.foot_R], z0 = ht[0][2], y0 = ht[0][1], e = (a, b, u) => a + (b - a) * ej(cl(u));
    return (s) => {
      const b = f(0.5), u = (s % 2 + 2) % 2 * 2, i = floor(u), x = u - i, st = (a, b_) => e(a, b_, x / 0.8), pv = (a, b_) => e(a, b_, (x - 0.15) / 0.85), up = 0.06 * sin(PI * cl(x / 0.8));
      const L = [[st(0.12, 0.5), 1], [0.5, 0], [0.5, 0], [st(0.5, 0.12), 1]][i], R = [[-0.12, 0], [st(-0.12, 0.26), 1], [st(0.26, -0.12), 1], [-0.12, 0]][i], c = [pv(-0.02, 0.21), pv(0.21, 0.4), pv(0.4, 0.17), pv(0.17, -0.02)][i] - 0.19, wd = (L[0] - R[0] - 0.24) / 0.38;
      all(b, [c - b.P.root[0], 0, -0.015 * wd]);
      ik(b, LEG("L"), [L[0] - 0.19, y0, z0 + L[1] * up]);
      ik(b, LEG("R"), [R[0] - 0.19, y0, z0 + R[1] * up]);
      return b;
    };
  } };
  FX.slbr = FX.bridge;
  for (const [k, up, a] of [["buttk", 0.03, 1], ["highk", 0.035, 0]]) FX[k] = (f) => {
    const H = { R: grab(f(a), "foot_R"), L: grab(f(1 - a), "foot_L") }, Z = f(0).P.root[2];
    return (s) => {
      const b = f(s);
      all(b, [0, 0, Z - b.P.root[2]]);
      for (const q of "LR") {
        const l = max(0, ((q === "R" === !a ? -1 : 1) * cos(PI * s) + 0.36) / 1.36);
        hold(b, LEG(q), H[q], ss(0.2, 1, l), l, up, 0.45);
      }
      return b;
    };
  };
  for (const k of ["pushup", "plank"]) {
    const g = FX[k];
    FX[k] = (f, id, o) => toed(g(f, id, o));
  }
  for (const k of ["calf", "calfb"]) {
    const g = FX[k] || ((f) => f);
    FX[k] = (f, id, o) => toeb(g(f, id, o));
  }
  const SV = {};
  const lying = (id) => {
    const m = MOVES[id];
    return m.K.some((k) => k.root && abs([].concat(k.root)[0]) >= 60) && !/sldl|goodm|fold|hamst|hamsw/.test(id);
  };
  const slv = (id) => {
    if (!SV[id]) for (const _ of slvG(id)) ;
    return SV[id];
  };
  function* slvG(id) {
    if (SV[id]) return;
    const m = MOVES[id], f0 = B.solver(m), fx = FX[id.replace(/_R$/, "")], n = m.loop ? m.K.length : m.K.length - 1;
    let f = f0;
    if (fx) {
      geom();
      let g = f0;
      if (/^(pushup|birddog)/.test(id)) {
        const NA = LOW.filter((v) => {
          const w = wsum(/hand|farm|uarm/, v);
          return w < 0.05;
        }), N = n * 12, dz = [];
        for (let i = 0; i <= N; i++) {
          const M = mats(f0(i / 12));
          let z = 9;
          for (const v of NA) z = min(z, vz(M, v));
          dz.push(-z);
          yield;
        }
        g = (s) => {
          const b = f0(s), x = cl((m.loop ? (s % n + n) % n : s) / n, 0, 1) * N, i = min(N - 1, floor(x)), d = dz[i] + (dz[i + 1] - dz[i]) * (x - i);
          for (const k in b.P) b.P[k] = ad(b.P[k], [0, 0, d]);
          return b;
        };
      }
      f = fx(g, id);
      yield;
    }
    const o = { f, n, m, dz: null };
    if (lying(id) && !/bridge|slbr|crunch|pushup|birddog/.test(id)) {
      const N = n * (id === "superm" ? 48 : 12);
      o.dz = [];
      for (let i = 0; i <= N; i++) {
        const M = mats(f(i / 12));
        let z = 9;
        for (const v of LOW) z = min(z, vz(M, v));
        o.dz.push(-z);
        if (i % 3 === 2) yield;
      }
      if (id === "superm") {
        const Z = o.dz.map((d, i) => f(i / N * n).P.root[2]), H = Z.map((z, i) => z + o.dz[i]), a = H[0], e = H[N], c = (i, p2) => e + (a - e) * (1 - i / N) ** p2;
        let p = 1;
        for (let q = 1; q <= 6; q += 0.1) if (H.every((h, i) => h - c(i, q) <= 7e-3)) p = q;
        o.dz = Z.map((z, i) => c(i, p) - z);
      }
    }
    SV[id] = o;
  }
  const late = (b, c) => {
    for (const [ch, p] of [[["head"], "spine2"], [["uarm_L", "farm_L", "hand_L"], "spine2"], [["uarm_R", "farm_R", "hand_R"], "spine2"]]) {
      const G = mm(b.R[p], tr(c.R[p])), o = c.P[p];
      for (const n of ch) {
        b.R[n] = mm(G, c.R[n]);
        b.P[n] = ad(b.P[p], mv(G, sb(c.P[n], o)));
      }
    }
    return b;
  };
  // 동작이 처음 나올 때 드는 큰 셈. 한꺼번에 하면 화면이 멈추므로 잘게 나누어, 장과 장 사이에 조금씩 한다
  const RD = {}, JB = {};
  function* prep(id) {
    yield* slvG(id);
    const o_ = slv(id), f_ = o_.f, mo = {};
    o_.f = (s3) => {
      const k = s3.toFixed(6), b2 = mo[k] || (mo[k] = f_(s3));
      return { ...b2, R: { ...b2.R }, P: { ...b2.P } };
    };
    yield;
    if (/^(stand|crunch)/.test(id)) LK[id] = 1;
    else {
      yield* lockG(id);
      BK[id] = yield* bake(id);
    }
    o_.f = f_;
    RD[id] = 1;
  }
  // 한 조각. 다 했으면 1
  const bit = (id) => {
    if (RD[id]) return 1;
    geom();
    const g = JB[id] || (JB[id] = prep(id)), f = palm.d === D ? palm.f : 0;
    palm(pmo(id));
    try {
      if (!g.next().done) return 0;
      delete JB[id];
      return 1;
    } catch (e) {
      delete JB[id];
      throw e;
    } finally {
      palm(f);
    }
  };
  const SPH = {}, FRH = { openarm: "LR", breath: "LR", armsw: "LR", hipopen: "L", sidebd: "R" };
  function pose(id, s, s2) {
    if (!RD[id] && !lkb) while (!bit(id)) ;
    const o = slv(id), m = o.m;
    if (!m.loop) s = cl(s, 0, o.n);
    const K_ = !lkb && BK[id];
    let b = K_ ? bk(K_, s) : o.f(s);
    if (s2 !== void 0 && abs(s2 - s) > 1e-4 && !(m.plant || []).some((x) => /^hand/.test(x)) && !m.hips && !m.chest && !m.grab && !m.four && !o.dz && !/^(bridge|slbr|crunch|pushup|birddog|hamsw)/.test(id)) b = late(b, K_ ? bk(K_, s2) : o.f(s2));
    if (o.dz && !K_) {
      const x = cl(s / o.n, 0, 1) * (o.dz.length - 1), i = min(o.dz.length - 2, floor(x)), d = o.dz[i] + (o.dz[i + 1] - o.dz[i]) * (x - i);
      for (const k in b.P) b.P[k] = ad(b.P[k], [0, 0, d]);
    }
    if (!lkb && !K_) b = lock(id, s, b);
    const ps = post(id);
    if (ps) reach(b, sup(id), ps);
    if (!lkb && /^sideplank/.test(id)) {
      const q = /_R$/.test(id) ? "R" : "L", k = id + D.b, h = SPH[k] || (SPH[k] = ad(b.P["hand_" + q], [0, 0, D.b === "m" ? -0.042 : 0]));
      if (D.b === "m") for (const n of ARM(q)) b.P[n] = ad(b.P[n], [0, 0, 7e-3]);
      ik(b, ARM(q), h);
    }
    const LF = !lkb && (D.b === "m" ? { bridge: 45e-4, slbr: 5e-3, deadbug: 5e-4, superm: 2e-3 } : { bridge: 3e-3, slbr: 3e-3, superm: 25e-4 })[id.replace(/_R$/, "")];
    if (LF) for (const k in b.P) b.P[k] = ad(b.P[k], [0, 0, LF]);
    b.fr = FRH[id.replace(/_R$/, "")] || "";
    if (b.fr === "L" && /_R$/.test(id)) b.fr = "R";
    if (/^sidebd/.test(id)) {
      const L_ = /_R$/.test(id), h = L_ ? "hand_L" : "hand_R", u = rad(L_ ? -14 : 14), cu = cos(u), su = sin(u);
      b.fr = L_ ? "L" : "R";
      b.R[h] = mm([cu, 0, su, 0, 1, 0, -su, 0, cu], mm(b.R[h], L_ ? [0, 1, 0, -1, 0, 0, 0, 0, 1] : [0, -1, 0, 1, 0, 0, 0, 0, 1]));
    }
    if (!lkb && (m.hips || m.chest || m.grab)) {
      const hp = m.hips || "";
      for (const q of "LR") {
        const g = q === "L" ? 1 : -1, T2 = b.R.root, on = hp.includes(q) && !(ps && sup(id) === q);
        if (q === "R" && (on || m.chest && !(ps && sup(id) === q))) b.R.hand_R = mm(b.R.hand_R, [-1, 0, 0, 0, -1, 0, 0, 0, 1]);
        if (on) {
          const H_ = D.b === "m" ? [-40, -9, 0.06, 0.03, -0.12] : [-30, -16, 0.048, 0.012, -0.143];
          if (/^sidebd/.test(id)) {
            const t = g * rad(H_[0]), u = cos(t), v = sin(t);
            b.R["hand_" + q] = mm(mm(mm(T2, [u, 0, v, 0, 1, 0, -v, 0, u]), tr(T2)), b.R["hand_" + q]);
          }
          const a = -g * rad(/^sidebd/.test(id) ? H_[1] : -13), c = cos(a), n = sin(a);
          b.R["hand_" + q] = mm(mm(mm(T2, [c, -n, 0, n, c, 0, 0, 0, 1]), tr(T2)), b.R["hand_" + q]);
          ik(b, ARM(q), ad(b.P["hand_" + q], mv(T2, /^sidebd/.test(id) ? [g * H_[2], H_[3], H_[4]] : [g * (D.b === "m" ? 0.036 : 0.017), 0.012, 0])));
        }
        if (m.chest && D.b === "f" && !(ps && sup(id) === q)) ik(b, ARM(q), ad(b.P["hand_" + q], mv(b.R.spine2, [-g * 0.012, -0.075, 0.045])));
        if (m.chest && m.four === q) {
          const K_2 = [0.85, D.b === "m" ? 0.137 : 0.113, 0.08], A = b.P["thigh_" + q], nz = (v) => {
            const l = hypot(...v) || 1;
            return v.map((x) => x / l);
          }, dt2 = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], ax = sb(b.P["shank_" + q], A), e = nz(ax), u = nz([-e[0] * e[2], -e[1] * e[2], 1 - e[2] * e[2]]), c = ad(ad(A, ax.map((x) => x * K_2[0])), u.map((x) => x * K_2[1])), d = sb(c, b.P["uarm_" + q]), k = dt2(d, u), F = nz(d.map((x, i) => x - u[i] * k)), X = u.map((x) => x * g), Z = F.map((x) => -x), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
          b.R["hand_" + q] = [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]];
          ik(b, ARM(q), sb(c, F.map((x) => x * K_2[2])));
        }
        if (m.grab === q) {
          const F = b.R["foot_" + q], G_ = D.b === "m" ? [0.037, -0.882, 0.254, -1, -0.086, -0.143, 0.081, -5e-3, 0.042] : [0.042, -0.949, 0.346, -1, -0.116, -0.125, 0.072, -2e-3, 0.03], f = un(mv(F, [g * G_[0], G_[1], G_[2]])), n0 = mv(F, [g * G_[3], G_[4], G_[5]]), n = un(sb(n0, f.map((x2) => x2 * dt(n0, f)))), z = f.map((x2) => -x2), x = n.map((v) => -v * g), y = cr(z, x);
          b.R["hand_" + q] = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
          ik(b, ARM(q), ad(b.P["foot_" + q], mv(F, [g * G_[6], G_[7], G_[8]])));
        }
      }
    }
    return b;
  }
  const LK = {};
  let lkb = 0, lkg = null;
  const lkG = () => {
    if (lkg && lkg.d === D) return lkg.g;
    const g = LOW.map((v) => {
      let k = 0;
      for (let i = 1; i < 4; i++) if (sw[v * 4 + i] > sw[v * 4 + k]) k = i;
      const n = ALL[si[v * 4 + k]];
      return /foot|toe/.test(n) ? "f" + n.slice(-1) : /hand/.test(n) ? "h" + n.slice(-1) : /farm/.test(n) ? "a" + n.slice(-1) : "b";
    });
    lkg = { d: D, g };
    return g;
  };
  const GK = ["fL", "fR", "hL", "hR", "b", "aL", "aR"];
  const DIR = (() => {
    const a = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) a.push([x, y, z]);
    return a;
  })();
  const rgP = (b, M, k, g) => {
    const q = [];
    LOW.forEach((v, j) => {
      if (g[j] !== k) return;
      let h = 0;
      for (let i = 1; i < 4; i++) if (sw[v * 4 + i] > sw[v * 4 + h]) h = i;
      const n = ALL[si[v * 4 + h]].replace(/^h_/, "");
      if (b.P[n]) q.push([n, mv(tr(b.R[n]), sb(vert(M, v), b.P[n]))]);
    });
    const S2 = /* @__PURE__ */ new Set();
    for (const n of new Set(q.map((a) => a[0]))) for (const d of DIR) {
      let w = -9, c = null;
      for (const a of q) if (a[0] === n) {
        const t = dt(a[1], d);
        if (t > w) {
          w = t;
          c = a;
        }
      }
      if (c) S2.add(c);
    }
    return [...S2];
  };
  const rgZ = (b, R) => {
    let z = 9;
    for (const [n, o] of R) {
      const r = b.R[n], h = b.P[n][2] + r[6] * o[0] + r[7] * o[1] + r[8] * o[2];
      if (h < z) z = h;
    }
    return z;
  };
  const spl = (t, x, L) => {
    const N = L.N, i = min(N - 1, floor(x)), f = x - i;
    if (!L.sm) return t[i] + (t[i + 1] - t[i]) * f;
    const at2 = (j) => L.lp ? t[(j % N + N) % N] : t[cl(j, 0, N)], g = 1 - f;
    return (g * g * g * at2(i - 1) + (3 * f * f * f - 6 * f * f + 4) * at2(i) + (3 * g * g * g - 6 * g * g + 4) * at2(i + 1) + f * f * f * at2(i + 2)) / 6;
  };
  const lkA = (b, L, x, cm, rec) => {
    const F = L.F, ip = (t) => spl(t, x, L), pl = (k) => F[k] && F[k].on, sk2 = (k) => /^(foot|toe)_/.test(k) && pl("f" + k.slice(-1)), G = ip(L.G);
    all(b, [0, 0, G]);
    if (L.bx) all(b, [ip(L.bx), ip(L.by), 0]);
    if (cm && L.ex) {
      const e = [ip(L.ex), ip(L.ey), 0];
      for (const k in b.P) if (!sk2(k)) b.P[k] = ad(b.P[k], e);
    }
    const T2 = {};
    for (const k in F) {
      const o = F[k], n = (k[0] === "f" ? "foot_" : "hand_") + k[1], q = b.P[n];
      if (o.on) T2[k] = ad(q, [ip(o.x), ip(o.y), ip(o.z)]);
      else if (L.sm) {
        if (o.d) T2[k] = ad(q, [0, 0, ip(o.d)]);
      } else {
        const z = rgZ(b, o.rg) + ip(o.lo), t = b.P[k[0] === "f" ? "toe_" + k[1] : n], c = k[0] !== "f" && !L.bd || L.dy || L.ly && !L.bd ? 0 : o.sw ? 0.03 : (L.bd ? 0.02 : 0.03) * cl(hypot(t[0] - o.r[0], t[1] - o.r[1]) / 6e-3), d = c - z;
        if (rec) rec[k] = max(0, d);
        if (d > 5e-4) T2[k] = ad(q, [0, 0, d]);
      }
    }
    let dn = 0;
    if (L.sm) dn = L.dn ? ip(L.dn) : 0;
    else for (const k in T2) if (k[0] === "f" && F[k].on) {
      const J = B.J, q = k[1], l = hypot(...sb(J["shank_" + q], J["thigh_" + q])) + hypot(...sb(J["foot_" + q], J["shank_" + q])), w = (q === "L" ? -1 : 1) * (D.hx || 0), h = ad(b.P["thigh_" + q], [b.R.root[0] * w, b.R.root[3] * w, b.R.root[6] * w]), r = hypot(h[0] - T2[k][0], h[1] - T2[k][1]);
      dn = max(dn, h[2] - T2[k][2] - sqrt(max(0.01, (l * 0.996) ** 2 - r * r)));
    }
    if (rec) rec.dn = dn;
    if (dn > 0 && !L.ly) {
      for (const k in b.P) if (!sk2(k)) b.P[k] = ad(b.P[k], [0, 0, -dn]);
    }
    for (const k in T2) {
      ik(b, k[0] === "f" ? LEG(k[1]) : ARM(k[1]), T2[k], !F[k].on);
      if (k[0] === "h" && F[k].on && L.hr) b.R["hand_" + k[1]] = L.hr["hand_" + k[1]];
    }
    return b;
  };
  const lockT = (id) => {
    if (!LK[id]) for (const _ of lockG(id)) ;
    return LK[id];
  };
  function* lockG(id) {
    if (LK[id]) return;
    const o = slv(id), n = o.n, N = n > 4 ? n * 6 : id === "walk" ? n * 8 : n > 2 ? n * 16 : n * 24, g = lkG(), m = o.m, dy = /^(run|walk|march|highk|buttk|bandw)/.test(id), ly = lying(id) || /sideplank/.test(id), arm = /plank/.test(id), raw = [], NX = /* @__PURE__ */ new Set(), gi = Uint8Array.from(g, (k) => GK.indexOf(k)), H_ = new Float64Array(LOW.length);
    let US = null;
    for (let i = 0; i <= N; i++) {
      lkb = 1;
      try {
        raw.push(pose(id, n * i / N));
      } finally {
        lkb = 0;
      }
      yield;
    }
    const cp = (b) => ({ R: { ...b.R }, P: { ...b.P } }), lows = (b) => {
      const M = mats(b), q = new Float64Array(7).fill(9), LN = LOW.length;
      if (US) for (const j of US) {
        const h = vz(M, LOW[j]), k = gi[j];
        if (h < q[k]) q[k] = h;
      }
      else {
        for (let j = 0; j < LN; j++) {
          const h = H_[j] = vz(M, LOW[j]), k = gi[j];
          if (h < q[k]) q[k] = h;
        }
        for (let j = 0; j < LN; j++) if (H_[j] < q[gi[j]] + 0.012 && H_[j] < 0.12) NX.add(j);
      }
      const z = { fL: q[0], fR: q[1], hL: q[2], hR: q[3], b: q[4], aL: q[5], aR: q[6] };
      if (arm) z.b = min(z.b, z.aL, z.aR);
      return z;
    }, hR = raw[0].R;
    const Z0 = [], M0 = mats(raw[0]);
    for (const b of raw) {
      Z0.push(lows(b));
      yield;
    }
    US = [...NX];
    const L = { N, n, dy, ly, bd: /^birddog/.test(id), hr: ly ? hR : null, G: raw.map(() => 0), F: {} };
    L.G = Z0.map((q) => L.bd ? -q.b : ly ? -min(q.b, q.fL, q.fR, q.hL, q.hR, q.aL, q.aR) : /^walk/.test(id) ? 0 : max(0, -q.b));
    for (const k of ["fL", "fR", "hL", "hR"]) {
      const f = k[0] === "f", nm = (f ? "toe_" : "hand_") + k[1], Z = Z0.map((q, i) => q[k] + L.G[i]), P = raw.map((b) => b.P[nm]), mv2 = max(...P.map((p) => hypot(p[0] - P[0][0], p[1] - P[0][1]))), lo = min(...Z), on = !dy && !(/^sidepl/.test(id) && k !== (/_R$/.test(id) ? "fR" : "fL")) && max(...Z) < (ly ? 0.06 : 0.045) && mv2 < 0.12;
      if (lo > 0.05) continue;
      const rg = rgP(raw[0], M0, k, g);
      yield;
      L.F[k] = { on, rg, lo: Z0.map((q, i) => q[k] - rgZ(raw[i], rg)), z: raw.map(() => 0), x: P.map((p) => P[0][0] - p[0]), y: P.map((p) => P[0][1] - p[1]), r: P[Z.indexOf(lo)], sw: f && /^(legswing|legsd)/.test(id) };
    }
    {
      let A = L.F.fL, C = L.F.fR;
      if (ly && A && !(C && C.on)) C = A;
      else if (ly && C && !(A && A.on)) A = C;
      if (ly && A && C && A.on && C.on) {
        L.bx = A.x.map((v, i) => (v + C.x[i]) / 2);
        L.by = A.y.map((v, i) => (v + C.y[i]) / 2);
        for (const k in L.F) {
          const q = L.F[k];
          q.x = q.x.map((v, i) => v - L.bx[i]);
          q.y = q.y.map((v, i) => v - L.by[i]);
        }
      }
    }
    for (let t = 0; t < 3; t++) for (let i = 0; i <= N; i++) {
      yield;
      const z = lows(lkA(cp(raw[i]), L, i));
      for (const k in L.F) {
        const q = L.F[k];
        if (q.on) q.z[i] -= z[k];
        else if (z[k] < -5e-4) q.lo[i] += z[k];
      }
      const lw = L.bd ? z.b : ly ? min(z.b, z.fL, z.fR, z.hL, z.hR, z.aL, z.aR) : min(0, z.b);
      if (id === "walk") continue;
      if (z.b < 0) L.G[i] -= z.b;
      else if (lw > 0) L.G[i] -= lw;
    }
    if (!dy && !ly && !sup(id)) {
      const X = [], Y = [];
      for (let i = 0; i <= N; i++) {
        yield;
        const b = lkA(cp(raw[i]), L, i), M = mats(b), c = B.com(b), q = [];
        LOW.forEach((v, j) => {
          if (g[j][0] !== "f" || !L.F[g[j]] || !L.F[g[j]].on) return;
          const p = vert(M, v);
          if (p[2] < 0.03) q.push(p);
        });
        let x = 0, y = 0;
        if (q.length > 2) {
          const a = q.map((p) => p[0]), d = q.map((p) => p[1]), e = 6e-3, u = min(...a) + e, U = max(...a) - e, w = min(...d) + e, W = max(...d) - e;
          x = u > U ? 0 : c[0] < u ? u - c[0] : c[0] > U ? U - c[0] : 0;
          y = w > W ? 0 : c[1] < w ? w - c[1] : c[1] > W ? W - c[1] : 0;
        }
        X.push(x * 1.04);
        Y.push(y * 1.04);
      }
      const sm = (A) => A.map((_, i) => {
        const at2 = (j) => m.loop ? A[(j % N + N) % N] : A[cl(j, 0, N)];
        return (at2(i - 1) + 2 * at2(i) + at2(i + 1)) / 4;
      });
      if (max(...X.map(abs), ...Y.map(abs)) > 1e-3) {
        L.ex = sm(X);
        L.ey = sm(Y);
        for (let t = 0; t < 2; t++) for (let i = 0; i <= N; i++) {
          yield;
          const z = lows(lkA(cp(raw[i]), L, i, 1));
          for (const k in L.F) if (L.F[k].on) L.F[k].z[i] -= z[k];
        }
      }
    }
    {
      const lp = L.lp = !!m.loop, at2 = (A, j) => lp ? A[(j % N + N) % N] : A[cl(j, 0, N)], gs = (A, w2) => A.map((_, i) => {
        let a = 0, b = 0;
        for (let j = -Math.ceil(3 * w2); j <= 3 * w2; j++) {
          const k = exp(-j * j / (2 * w2 * w2));
          a += k * at2(A, i + j);
          b += k;
        }
        return a / b;
      }), dl = (A, w2) => A.map((_, i) => {
        let v = 0;
        for (let j = -w2; j <= w2; j++) v = max(v, at2(A, i + j));
        return v;
      }), w = max(1, Math.round(N / n / (n > 4 ? 6 : 10))), rec = raw.map(() => ({}));
      for (let i = 0; i <= N; i++) {
        lkA(cp(raw[i]), L, i, 1, rec[i]);
        if (i % 4 === 3) yield;
      }
      const up = (A) => max(...A) > 5e-4 ? dy ? gs(A, 1.5) : gs(dl(A, Math.round(w / 3)), w * 0.7) : null;
      {
        const d = rec.map((r) => r.dn || 0), z = /^lunge/.test(id);
        L.dn = z && max(...d) > 5e-4 ? gs(dl(d, w * 4), w * 1.6) : up(d);
      }
      for (const k in L.F) {
        const q = L.F[k];
        if (!q.on) q.d = up(rec.map((r) => r[k] || 0));
        else for (const c of "xyz") q[c] = gs(q[c], 1);
      }
      L.G = gs(L.G, w);
      for (const k of ["bx", "by", "ex", "ey"]) if (L[k]) L[k] = gs(L[k], w);
      L.sm = 1;
      for (let t = 0; t < 2; t++) {
        const e = {};
        for (let i = 0; i <= N; i++) {
          yield;
          const z = lows(lkA(cp(raw[i]), L, i, 1));
          for (const k in L.F) (e[k] = e[k] || []).push(z[k]);
        }
        for (const k in L.F) {
          const q = L.F[k];
          if (q.on) {
            const u = gs(e[k], 1);
            q.z = q.z.map((v, i) => v - u[i]);
          } else if ((!ly || L.bd) && min(...e[k]) < -1e-3) {
            const u = gs(dl(e[k].map((v) => max(0, -v)), w), w);
            q.d = (q.d || e[k].map(() => 0)).map((v, i) => v + u[i]);
          }
        }
      }
    }
    LK[id] = L;
  }
  function lock(id, s, b) {
    if (/^(stand|crunch)/.test(id)) return b;
    const L = lockT(id), x = (L.n ? slv(id).m.loop ? (s % L.n + L.n) % L.n : cl(s, 0, L.n) : 0) / L.n * L.N;
    return lkA(b, L, min(x, L.N - 1e-6), 1);
  }
  const BK = {}, CH = [["root"], ["spine1", "root"], ["spine2", "spine1"], ["head", "spine2"], ...["L", "R"].flatMap((q) => [["uarm_" + q, "spine2"], ["farm_" + q, "uarm_" + q], ["hand_" + q, "farm_" + q], ["thigh_" + q, "root"], ["shank_" + q, "thigh_" + q], ["foot_" + q, "shank_" + q], ["toe_" + q, "foot_" + q]])];
  function* bake(id) {
    const o = slv(id), m = o.m, n = o.n, lp = !!m.loop, N = n > 4 ? n * 8 : n * (id === "hipcir" ? 64 : n > 2 ? 32 : 24), w = id === "hipcir" ? 26 : max(1, 0.026 / min(...m.T) * N / n), raw = [], W = Math.ceil(w * 3), G = [];
    let g0 = 0;
    for (let j = -W; j <= W; j++) {
      const k = exp(-j * j / (2 * w * w));
      G.push(k);
      g0 += k;
    }
    for (let i = 0; i <= N; i++) {
      const s = n * i / N;
      let b = o.f(s);
      if (o.dz) {
        const x = cl(s / n, 0, 1) * (o.dz.length - 1), k = min(o.dz.length - 2, floor(x)), d = o.dz[k] + (o.dz[k + 1] - o.dz[k]) * (x - k);
        for (const q in b.P) b.P[q] = ad(b.P[q], [0, 0, d]);
      }
      raw.push(lock(id, lp ? s % n : s, b));
      yield;
    }
    if (/^lunge/.test(id)) {
      const h = lp ? N / 4 : N, A = raw[0].P.root, C = raw[h].P.root;
      for (let i = 0; i <= N; i++) {
        const u = !lp ? i / N : i < h ? i / h : i > N - h ? (N - i) / h : 1, b = raw[i], d = sb(ad(A, sb(C, A), u), b.P.root), t = { L: b.P.foot_L, R: b.P.foot_R };
        all(b, d, /foot|toe/);
        for (const q of "LR") ik(b, LEG(q), t[q]);
      }
    }
    const at2 = (j) => lp ? (j % N + N) % N : cl(j, 0, N), sm = (A) => A.map((_, i) => {
      const r = A[0].map(() => 0);
      for (let j = -W; j <= W; j++) {
        const a = A[at2(i + j)], k = G[j + W] / g0;
        for (let c = 0; c < r.length; c++) r[c] += a[c] * k;
      }
      return r;
    }), T2 = {};
    for (const [k, p] of CH) {
      if (!raw[0].R[k]) continue;
      yield;
      const Q = raw.map((b) => q4(p ? mm(tr(b.R[p]), b.R[k]) : b.R[k]));
      for (let i = 1; i <= N; i++) {
        let d2 = 0;
        for (let c = 0; c < 4; c++) d2 += Q[i][c] * Q[i - 1][c];
        if (d2 < 0) Q[i] = Q[i].map((x) => -x);
      }
      let d = 0;
      for (let c = 0; c < 4; c++) d += Q[0][c] * Q[N][c];
      const fl = lp && d < 0, S2 = fl ? Q.map((_, i) => {
        const r = [0, 0, 0, 0];
        for (let j = -W; j <= W; j++) {
          const z = i + j, a = Q[(z % N + N) % N], k2 = G[j + W] / g0 * (floor(z / N) & 1 ? -1 : 1);
          for (let c = 0; c < 4; c++) r[c] += a[c] * k2;
        }
        return r;
      }) : sm(Q);
      T2[k] = { p, q: S2, fl, o: sm(raw.map((b) => p ? mv(tr(b.R[p]), sb(b.P[k], b.P[p])) : b.P[k])), e: /^(foot|hand|toe)_/.test(k) ? sm(raw.map((b) => b.P[k])) : null };
    }
    const O_ = { T: T2, N, n, lp };
    if (id === "hipcir") {
      const J = B.J, l = hypot(...sb(J.shank_L, J.thigh_L)) + hypot(...sb(J.foot_L, J.shank_L)), o2 = T2.root.o, ph = (i) => 2 * PI * i / N, yc = o2.reduce((a, p) => a + p[1], 0) / o2.length + 4e-3;
      o2.forEach((p, i) => {
        p[0] = -0.07 * sin(ph(i));
        p[1] = yc - 0.055 * cos(ph(i));
      });
      let zz = 9;
      for (let i = 0; i <= N; i++) {
        const R0 = m9(T2.root.q[i]);
        for (const q of "LR") {
          const h = mv(R0, T2["thigh_" + q].o[i]), f = T2["foot_" + q].e[i], r = hypot(o2[i][0] + h[0] - f[0], o2[i][1] + h[1] - f[1]);
          zz = min(zz, f[2] + sqrt((l * 0.99) ** 2 - r * r) - h[2]);
        }
      }
      o2.forEach((p) => {
        p[2] = zz;
      });
      for (const q of "LR") {
        const H = "hand_" + q, A = sm(raw.map((b) => mv(tr(b.R.root), sb(b.P[H], b.P.root))));
        T2[H].e = A.map((v, i) => ad(o2[i], mv(m9(T2.root.q[i]), v)));
      }
    }
    const hop = { march: 0, walk: 0, buttk: 0.01, highk: 0.01 }[id];
    if (hop !== void 0) {
      const V = [], mt = (i) => mats(bk(O_, n * i / N)), st = N / 32 | 0 || 1;
      {
        const S2 = /* @__PURE__ */ new Set();
        for (let i = 0; i < N; i += st * 2) {
          yield;
          const M = mt(i), LW = FV(), h = LW.map((v) => vz(M, v));
          for (const q of "LR") {
            let z = 9;
            LW.forEach((v, j) => {
              if (M9n(v) === q) z = min(z, h[j]);
            });
            LW.forEach((v, j) => {
              if (M9n(v) === q && h[j] < z + 0.012) S2.add(v);
            });
          }
        }
        V.push(...S2);
      }
      for (let t = 0; t < (id === "walk" ? 2 : 3); t++) {
        const e = [];
        for (let i = 0; i <= N; i += st) {
          yield;
          const M = mt(i);
          let z = 9;
          for (const v of V) z = min(z, vz(M, v));
          e.push([-z]);
        }
        if (id !== "walk") {
          const c = (e[0][0] + e[(e.length - 1) / 2 | 0][0]) / 2;
          e.forEach((q, j) => {
            q[0] = c + (t ? 0 : hop * (1 - cos(2 * PI * n * j * st / N)) / 2);
          });
        }
        const ne = e.length - 1, f = raw.map((_, i) => {
          const x = i / st, k = min(ne - 1, floor(x));
          return [e[k][0] + (e[k + 1][0] - e[k][0]) * (x - k)];
        }), u = sm(sm(f));
        for (const k in T2) {
          const A = k === "root" ? T2[k].o : T2[k].e;
          if (A) A.forEach((a, i) => {
            a[2] += u[i][0];
          });
        }
      }
    }
    return O_;
  }
  function bk(B_, s) {
    const { T: T2, N, n, lp } = B_;
    s = lp ? (s % n + n) % n : cl(s, 0, n);
    const x = min(s / n * N, N - 1e-6), i = floor(x), f = x - i, g = 1 - f, W = [g * g * g / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, f * f * f / 6], ev = (A, fl) => {
      const r = A[0].map(() => 0);
      for (let j = 0; j < 4; j++) {
        const z = i + j - 1, a = A[lp ? (z % N + N) % N : cl(z, 0, N)], k = W[j] * (fl && floor(z / N) & 1 ? -1 : 1);
        for (let c = 0; c < r.length; c++) r[c] += a[c] * k;
      }
      return r;
    }, b = { R: {}, P: {} };
    for (const k in T2) {
      const t = T2[k], q = m9(ev(t.q, t.fl)), o = ev(t.o);
      if (t.p) {
        b.R[k] = mm(b.R[t.p], q);
        b.P[k] = ad(b.P[t.p], mv(b.R[t.p], o));
      } else {
        b.R[k] = q;
        b.P[k] = o;
      }
    }
    for (const q of "LR") {
      for (const [k, C] of [["foot_" + q, LEG(q)], ["hand_" + q, ARM(q)]]) if (T2[k]) ik(b, C, ev(T2[k].e), 2);
    }
    return b;
  }
  const FAST = /^(run|walk|march|highk|buttk|legswing|hipcir|armdrv|bandw|legsd|ankle)/;
  const HOLD = 4;
  function when(id, t, dur) {
    const m = MOVES[id], n = m.K.length;
    let P = m.T.reduce((a, b) => a + b, 0);
    if (m.hold && !m.loop) {
      const a = m.T[0], b = m.T[1], h = dur ? max(0.1, dur - a - b) : HOLD;
      P = a + h + b;
      t = dur ? cl(t, 0, P) : (t % P + P) % P;
      if (t < a) {
        const u3 = ej(t / a);
        return { s: u3, i: 0, x: u3, e: u3, p: t / P };
      }
      if (t < a + h) return { s: 1, i: 0, x: 1, e: 1, p: t / P, h: 1 };
      const u2 = ej((t - a - h) / b);
      return { s: 1 - u2, i: 1, x: u2, e: 1 - u2, p: t / P };
    }
    if (/^hipcir/.test(id)) {
      const H = dur ? dur / 2 : P * 2, u2 = Math.acos(0.996 * cos(PI * t / H)), u0 = Math.acos(0.996), q = (u2 - u0) / (PI - 2 * u0) * H / P * n, s = (q % n + n) % n;
      return { s, i: floor(s), x: q / n % 1, e: 0.75, p: t / P % 1, rv: floor(t / H) % 2 };
    }
    t = (t % P + P) % P;
    let i = 0, x = t;
    while (i < m.T.length - 1 && x >= m.T[i]) {
      x -= m.T[i];
      i++;
    }
    {
      const h = sty(id, i);
      x = h ? min(1, x / (m.T[i] - h)) : x / m.T[i];
    }
    if (m.loop && FAST.test(id)) return { s: i + x, i, x, e: 0.75, p: t / P };
    if (m.loop) {
      const u2 = ej(x / 0.86), e = /^(lungetw|hipopen)/.test(id) ? i === 0 ? u2 : i === n - 1 ? 1 - u2 : 1 : i % 2 ? 1 - u2 : u2;
      return { s: i + u2, i, x: u2, e, p: t / P };
    }
    if (FAST.test(id)) {
      const u2 = (1 - cos(PI * x)) / 2;
      return { s: i ? 1 - u2 : u2, i, x: u2, e: i ? 1 - u2 : u2, p: t / P };
    }
    const u = i ? ej(x / 0.8) : ej(Math.pow(cl(x / 0.88), 0.94));
    return { s: i ? 1 - u : u, i, x: u, e: i ? cl((1 - u) * 1.05 + 0.28 * sin(PI * u)) : u, p: t / P };
  }
  const libs = () => {
    if (!window.THREE && !init.t) {
      init.t = 1;
      for (const src2 of ["m9/three.min.js", "m9/bodylow.js"]) document.head.append(Object.assign(document.createElement("script"), { src: src2, onload: () => pump() }));
    }
    return window.THREE && window.BODYLOW && window.M9BODY && window.M9BODY.img && B;
  };
  function init() {
    if (ready) return ready > 0;
    if (!libs()) return 0;
    for (const _ of init.g || (init.g = initG())) ;
    return ready > 0;
  }
  function* initG() {
    D = window.M9BODY;
    T = THREE;
    if (!BN) rig();
    if (!B.pos) B.build();
    yield;
    if (!pos) pts();
    yield;
    geom();
    yield;
    try {
      rn = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) {
      ready = -1;
      return;
    }
    yield;
    rn.outputEncoding = T.sRGBEncoding;
    rn.toneMapping = T.ACESFilmicToneMapping;
    rn.toneMappingExposure = 0.95;
    rn.shadowMap.enabled = true;
    rn.shadowMap.type = T.PCFShadowMap;
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(20, 1, 0.1, 40);
    const es = new T.Scene();
    es.background = new T.Color("#1b1e2a");
    const box = (c2, i, x, y, z, w, h, d) => {
      const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c2).multiplyScalar(i) }));
      o.position.set(x, y, z);
      es.add(o);
    };
    box("#ffffff", 2.5, -3.4, 3.6, 2.6, 2.2, 0.1, 2.6);
    box("#cfdcff", 0.55, 4, 1.6, 2, 0.1, 2.6, 2.6);
    box("#c9d6ff", 3.4, 1.8, 2.4, -4.5, 4, 2.4, 0.1);
    box("#aebdf0", 1.6, -4.2, 1.4, -2.6, 0.1, 3, 2.2);
    box("#c3cae6", 0.62, 0, -2.4, 0, 9, 0.1, 9);
    const pm = new T.PMREMGenerator(rn);
    yield;
    scene.environment = pm.fromScene(es, 0.038).texture;
    yield;
    const key = new T.DirectionalLight("#fffaf4", 1.26);
    key.position.set(-3.7, 4, 1.9);
    key.castShadow = true;
    // 휴대폰은 그림이 작아 그늘도 반 크기면 같은 곱기다
    SHR = min(innerWidth, innerHeight) < 600 ? 1024 : 2048;
    key.shadow.mapSize.set(SHR, SHR);
    const c = key.shadow.camera;
    c.left = c.bottom = -1.35;
    c.right = c.top = 1.35;
    c.near = 1;
    c.far = 9;
    key.shadow.bias = -3e-4;
    key.shadow.normalBias = 4e-3;
    key.shadow.radius = 3 * SHR / 2048;
    scene.add(key, key.target);
    draw.key = key;
    key.target.position.set(0, 0.7, 0);
    const rim = new T.DirectionalLight("#c4d2ff", 1.5);
    rim.position.set(2.8, 2.2, -3);
    scene.add(rim);
    const rim2 = new T.DirectionalLight("#dfe7ff", 0.7);
    rim2.position.set(-3, 1.2, -2.6);
    scene.add(rim2);
    const fil = new T.DirectionalLight("#dbe4ff", 0.36);
    fil.position.set(2.4, 0.8, 3.4);
    scene.add(fil);
    const low = new T.DirectionalLight("#e6ecff", 0.24);
    low.position.set(1.2, -1.6, 2.6);
    scene.add(low);
    yield* fillGeo();
    uni = { uT: { value: null }, uC: { value: 1 }, uE: { value: 1 }, uL: { value: new T.Vector2(1, 1) }, uH: { value: HT }, uS: { value: 0 }, uF: { value: new T.Vector3(1, 1, 0) } };
    const mat = new T.MeshStandardMaterial({ color: "#f3f4f7", roughness: 0.46, metalness: 0, envMapIntensity: 0.4, skinning: true, normalMap: nT, normalScale: new T.Vector2(1.95, 1.95) });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = "attribute float aO,aT,aK;varying float vO,vK;varying vec3 vR;uniform float uE,uS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=aO;vK=aK;vR=position;transformed+=objectNormal*aT*uE*.0088;if(uS>.5&&abs(position.x)<.34&&position.z>.80&&position.z<1.092)transformed+=objectNormal*.004;");
      s.fragmentShader = "varying float vO,vK;varying vec3 vR;uniform float uC,uE,uS;uniform vec2 uL;uniform sampler2D uH,uT;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
vec4 hh=texture2D(uH,vUv);float bl=hh.b,sq=hh.a,sk=clamp((sq-.3)/.7,0.,1.),kf=smoothstep(.46,.54,hh.g),cv=clamp((hh.g-.549*kf)/.447,0.,1.),ed=smoothstep(.0,.46,bl),lv=texture2D(uT,vUv).r,ac=lv*uE*mix(1.,vR.x>0.?uL.x:uL.y,smoothstep(.42,.50,vR.z)*(1.-smoothstep(1.03,1.09,vR.z))*(1.-smoothstep(.15,.5,vK))*step(abs(vR.x),.26));
float co=smoothstep(.10,.78,bl)*(.70+.60*sk);float hi=clamp(co*ac*1.12,0.,1.15);
vec3 cW=vec3(.84,.135,.115),cR=vec3(.87,.100,.075),cD=vec3(.42,.004,.014),cG=vec3(.40,.020,.028);
vec3 mc=mix(cW,cR,smoothstep(.04,.50,hi));mc=mix(mc,cD,smoothstep(.56,1.16,hi)*.95);
mc*=(.70+.52*sk)*mix(1.,.70,smoothstep(.70,.96,ac));float gg=1.-smoothstep(.03,.29,sq);mc=mix(mc,cG,gg);float al=ed*clamp(pow(max(ac,0.),.62)*(.84+.50*co),0.,1.);al=max(al,gg*ed*smoothstep(.15,.7,ac)*.94);
float ln=0.*ed*kf*(.25+.75*uE)*(smoothstep(.55,.80,sk)*.42+(1.-smoothstep(.10,.30,bl))*.34);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.56,.53),ln);diffuseColor.rgb=mix(diffuseColor.rgb,mc,al);
if(uS>.5){float sh=smoothstep(.800,.802,vR.z)*(1.-smoothstep(1.090,1.092,vR.z))*step(abs(vR.x),.34),bd=smoothstep(1.066,1.068,vR.z)+1.-smoothstep(.808,.810,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.036,.055),vec3(.075,.09,.13),clamp(bd,0.,1.)),sh);}
diffuseColor.rgb*=1.-cv*uC*mix(vec3(.300,.285,.240),vec3(0.),clamp(al*1.4,0.,1.));float ap=smoothstep(.08,.13,abs(vR.x))*smoothstep(1.08,1.18,vR.z)*(1.-smoothstep(1.44,1.50,vR.z)),ao=mix(1.,smoothstep(.10,.92,vO),.55-.38*ap);diffuseColor.rgb*=ao;`).replace("#include <lights_fragment_begin>", T.ShaderChunk.lights_fragment_begin.replace(/receiveShadow/g, "(receiveShadow&&vR.z<1.53)").replace(/\? (getShadow\( directionalShadowMap[^;]*?\)) : 1\.0/g, "? mix(1.,$1,.38*(1.-smoothstep(1.46,1.53,vR.z))) : 1.0")).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mc*al*.13;").replace("#include <tonemapping_fragment>", "{float lm=dot(gl_FragColor.rgb,vec3(.3,.59,.11)),fl=.50*(1.-clamp(al*1.6,0.,1.))*(1.-.35*cv*uC);if(uS<.5&&lm<fl)gl_FragColor.rgb+=(fl-lm)*.80*vec3(.97,.98,1.04);float fm=smoothstep(-.35,.80,dot(normal,normalize(vec3(-.42,.62,.66)))),wk=1.-.72*clamp(al*1.6,0.,1.);gl_FragColor.rgb*=mix(vec3(1.),mix(mix(vec3(.50,.545,.66),vec3(.86,.88,.94),ap*(1.-smoothstep(.17,.21,abs(vR.x)))),vec3(1.03),fm),wk);}\n#include <tonemapping_fragment>").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.88,clamp(al*1.3,0.,1.));");
    };
    bb = ALL.map(() => {
      const b = new T.Bone();
      b.matrixAutoUpdate = false;
      return b;
    });
    sk = new T.Skeleton(bb, bb.map(() => new T.Matrix4()));
    mesh = new T.SkinnedMesh(geo, mat);
    mesh.bindMode = "detached";
    mesh.bind(sk, new T.Matrix4());
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    grp = new T.Group();
    const g2 = new T.Group();
    g2.rotation.x = -PI / 2;
    g2.add(mesh);
    grp.add(g2);
    scene.add(grp);
    grp.g2 = g2;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    {
      const g = cv.getContext("2d"), r = g.createRadialGradient(128, 128, 10, 128, 128, 127);
      r.addColorStop(0, "rgba(58,73,118,.62)");
      r.addColorStop(0.55, "rgba(38,49,86,.36)");
      r.addColorStop(1, "rgba(20,27,50,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    }
    floor_ = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }));
    floor_.rotation.x = -PI / 2;
    floor_.position.y = -4e-3;
    scene.add(floor_);
    // 바탕이 비치는 그림판에서는 그림자가 좌우와 아래 끝에서 잘려 보이지 않게, 끝으로 갈수록 옅게
    const shm = new T.ShadowMaterial({ opacity: 0.34 });
    shm.onBeforeCompile = (s) => {
      s.uniforms.uF = uni.uF;
      s.fragmentShader = "uniform vec3 uF;\n" + s.fragmentShader.replace(/\}\s*$/, "vec2 ef=gl_FragCoord.xy/uF.xy;gl_FragColor.a*=mix(1.,smoothstep(0.,.2,min(ef.x,1.-ef.x))*smoothstep(0.,.05,ef.y),uF.z);}");
    };
    const sh = new T.Mesh(new T.PlaneGeometry(8, 8), shm);
    sh.rotation.x = -PI / 2;
    sh.receiveShadow = true;
    scene.add(sh);
    {
      const w = 0.36, l = 0.98, r = 0.05, s = new T.Shape();
      s.moveTo(-w + r, -l);
      s.lineTo(w - r, -l);
      s.quadraticCurveTo(w, -l, w, -l + r);
      s.lineTo(w, l - r);
      s.quadraticCurveTo(w, l, w - r, l);
      s.lineTo(-w + r, l);
      s.quadraticCurveTo(-w, l, -w, l - r);
      s.lineTo(-w, -l + r);
      s.quadraticCurveTo(-w, -l, -w + r, -l);
      const g = new T.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 4e-3, bevelThickness: 3e-3, bevelSegments: 2, curveSegments: 8 });
      mat_ = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#0d1222", roughness: 1, envMapIntensity: 0.16 }));
      mat_.rotation.x = -PI / 2;
      mat_.position.y = -0.021;
      mat_.receiveShadow = true;
      grp.add(mat_);
    }
    {
      const pm_ = new T.MeshStandardMaterial({ color: "#5b6791", roughness: 0.55, envMapIntensity: 0.5 }), L = [[0, 0.13], [0.012, 0.13], [0.02, 0.118], [0.026, 0.024], [0.04, 0.0165], [0.93, 0.0165], [0.936, 0.034], [0.95, 0.04], [0.955, 0.034], [0.957, 0]].map(([y, r]) => new T.Vector2(r, y));
      post_ = new T.Mesh(new T.LatheGeometry(L, 28), pm_);
      post_.castShadow = post_.receiveShadow = true;
      post_.visible = false;
      grp.add(post_);
    }
    for (let k = 0; k < 4; k++) {
      const N = 40, g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array((N * 2 + 3) * 3), 3));
      g.setAttribute("aA", new T.BufferAttribute(new Float32Array(N * 2 + 3), 1));
      const ix = [];
      for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      ix.push(N * 2, N * 2 + 1, N * 2 + 2);
      g.setIndex(ix);
      const a = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { uA: { value: 1 } }, vertexShader: "attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float vA;uniform float uA;void main(){gl_FragColor=vec4(1.,.40,.31,vA*uA);}" }));
      a.frustumCulled = false;
      a.renderOrder = 5;
      a.N = N;
      scene.add(a);
      arw.push(a);
    }
    yield* shd();
    ready = 1;
  }
  // 셰이더를 먼저 맡겨 두고 다 될 때까지 기다린다. 그동안 화면은 멈추지 않는다
  function* shd() {
    const gl = rn.getContext(), K = gl.getExtension("KHR_parallel_shader_compile"), L = [];
    if (!K || init.now) return;
    rn.debug.checkShaderErrors = false;
    uni.uT.value = HT;
    scene.traverse((o) => o.material && L.push(o));
    const gp = gl.getProgramParameter, at3 = Date.now();
    for (const o of L) {
      const own = Object.prototype.hasOwnProperty.call(scene, "traverse");
      if (own) break;
      scene.traverse = (f) => f(o);
      // 맡기기만 하고, 다 됐는지 묻는 데서 멈추지 않게 그 물음에서 빠져나온다
      gl.getProgramParameter = () => {
        throw shd;
      };
      try {
        rn.compile(scene, cam);
      } catch (e) {
        if (e !== shd) throw e;
      } finally {
        delete scene.traverse;
        delete gl.getProgramParameter;
      }
      yield;
    }
    while (Date.now() - at3 < 3e3 && !rn.info.programs.every((q) => gp.call(gl, q.program, K.COMPLETION_STATUS_KHR))) yield 1;
  }
  function* fillGeo() {
    geom();
    const n = D.n, q = new Int16Array(dec("nor"));
    mid = new Uint8Array(dec("mi"));
    mbl = new Uint8Array(dec("mb"));
    geo = new T.BufferGeometry();
    palm(palm.d === D ? palm.f : 0);
    geo.setAttribute("position", new T.BufferAttribute(PV[0].slice(), 3));
    hand.f = 0;
    hand.g = geo;
    geo.setAttribute("normal", new T.BufferAttribute(q, 3, true));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(Uint16Array.from(si), 4));
    geo.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
    {
      const u = new Uint16Array(dec("uv"));
      geo.setAttribute("uv", new T.BufferAttribute(u, 2, true));
    }
    geo.setAttribute("aO", new T.BufferAttribute(new Uint8Array(dec("ao")), 1, true));
    geo.setAttribute("aT", new T.BufferAttribute(new Float32Array(n), 1));
    geo.setAttribute("aK", new T.BufferAttribute(Float32Array.from(mid, (b) => +((D.mus[(b & 63) - 1] || 0)[1] === "core")), 1));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(dec("idx")), 1));
    yield;
    yield* fillTex();
  }
  function* fillTex() {
    const I = D.img, c = document.createElement("canvas"), S2 = c.width = c.height = I.mus.naturalWidth, g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(I.mus, 0, 0);
    yield;
    const q = g.getImageData(0, 0, S2, S2).data;
    yield;
    HB = new Uint8Array(S2 * S2);
    CV = new Uint8Array(S2 * S2);
    const a = HT && HT.image.width === S2 ? HT.image.data : new Uint8Array(S2 * S2 * 4);
    for (let y = 0; y < S2; y++) {
      for (let x = 0; x < S2; x++) {
        const i = (y * S2 + x) * 4, j = (S2 - 1 - y) * S2 + x;
        HB[j] = q[i];
        a[j * 4] = 0;
        a[j * 4 + 2] = q[i + 1] - q[i + 1] % 6;
        CV[j] = q[i + 1] % 6 * 38;
        a[j * 4 + 3] = q[i + 2];
      }
      if (y % 128 === 127) yield;
    }
    for (let r = 0; r < 2; r++) {
      const c0 = CV.slice();
      for (let y = 1; y < S2 - 1; y++) {
        for (let j = y * S2 + 1, e = j + S2 - 2; j < e; j++) {
          const v = c0[j - S2 - 1] + c0[j - S2 + 1] + c0[j + S2 - 1] + c0[j + S2 + 1] + 2 * (c0[j - 1] + c0[j + 1] + c0[j - S2] + c0[j + S2]) + 4 * c0[j];
          CV[j] = v >> 4;
        }
        if (y % 128 === 127) yield;
      }
    }
    for (let j = 0, k = 1; j < CV.length; j++, k += 4) a[k] = CV[j];
    CV = null;
    if (!HT || HT.image.width !== S2) {
      HT = new T.DataTexture(a, S2, S2, T.RGBAFormat);
      HT.magFilter = T.LinearFilter;
      HT.minFilter = T.LinearMipmapLinearFilter;
      HT.generateMipmaps = true;
      HT.anisotropy = 4;
    }
    HT.needsUpdate = true;
    for (const t of TX.values()) t.t.dispose();
    TX.clear();
    yield;
    if (nT) nT.dispose();
    nT = new T.Texture(D.nb || I.nor);
    nT.flipY = !D.nb;
    nT.anisotropy = 4;
    nT.needsUpdate = true;
    if (mesh) mesh.material.normalMap = nT;
    if (rn) {
      rn.initTexture(HT);
      yield;
      rn.initTexture(nT);
      if (D.nb) {
        // 넘긴 뒤에는 원래 그림으로 바꿔 두고 푼 것은 비운다
        nT.image = I.nor;
        nT.flipY = true;
        D.nb.close();
        D.nb = null;
      }
      yield;
    }
  }
  function swapBody() {
    if (ready <= 0) return;
    D = window.M9BODY;
    pos = null;
    LOW = null;
    for (const k in SV) delete SV[k];
    for (const k in LK) delete LK[k];
    for (const o of [BK, RD, JB]) for (const k in o) delete o[k];
    lkg = null;
    for (const k in PC) delete PC[k];
    for (const k in FC) delete FC[k];
    for (const q of WQ) q.g = null;
    cur = "";
    BN = null;
    geom();
    rig();
    const o = mesh.geometry;
    for (const _ of fillGeo()) ;
    mesh.geometry = geo;
    o.dispose();
  }
  const BG = ["#26315a", "#151d38"];
  function bg(w, h) {
    const k = bg.k || (bg.k = (() => {
      const c = document.createElement("canvas");
      c.width = 16;
      c.height = 256;
      const g = c.getContext("2d"), r = g.createLinearGradient(0, 0, 0, 256);
      r.addColorStop(0, BG[1]);
      r.addColorStop(0.62, BG[0]);
      r.addColorStop(1, "#1a2341");
      g.fillStyle = r;
      g.fillRect(0, 0, 16, 256);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return t;
    })());
    return k;
  }
  const at_ = (n, o) => (b) => ad(b.P[n], mv(b.R[n], o)), PT = { hip: at_("root", [0, 0.02, -0.03]), hipd: at_("root", [0, 0.02, -0.03]), hipf: at_("root", [0, 0, 0]), hipo: (b) => ad(b.P.root, mv(b.R.root, [0, -0.17, 0])), belly: at_("root", [0, -0.02, 0.02]), chestb: at_("spine2", [0, 0.16, 0.1]), head: at_("head", [0, 0, 0.2]) };
  for (const s of "LR") {
    const g = s === "L" ? 1 : -1;
    PT["foot_" + s] = at_("foot_" + s, [0, -0.06, -0.06]);
    PT["heel_" + s] = at_("foot_" + s, [0, 0.07, -0.02]);
    PT["toe_" + s] = at_("foot_" + s, [0, -0.19, -0.05]);
    PT["hand_" + s] = at_("hand_" + s, [0, 0, -0.16]);
    PT["knee_" + s] = at_("shank_" + s, [0, -0.05, 0]);
    PT["elb_" + s] = at_("farm_" + s, [g * 0.02, 0.05, 0]);
    PT["side_" + s] = at_("root", [g * 0.12, 0, 0.03]);
  }
  // 핵심 포인트가 붙는 자리(PC 헬스). 방금 그린 모습에서 화면의 어디인지(0~1)와 앞뒤 거리
  Object.assign(PT, { back: at_("spine1", [0, 0.1, 0.02]), eye: at_("head", [0, -0.1, 0.09]), gaze: at_("head", [0, -0.42, 0.09]), gazef: (b) => {
    const d = mv(b.R.head, [0, -1, 0]), l = hypot(d[0], d[1]) || 1;
    return ad(PT.eye(b), [d[0] / l * 0.32, d[1] / l * 0.32, 0]);
  }, gazeu: (b) => ad(PT.gazef(b), [0, 0, 0.06]), neck: at_("head", [0, 0.02, -0.01]), chest: at_("spine2", [0, -0.12, 0.1]) });
  PT.floor = (b) => [b.P.root[0], b.P.root[1], -0.05];
  for (const s of "LR") PT["sh_" + s] = at_("uarm_" + s, [0, 0, 0]);
  const seen = (n) => {
    const f = PT[n];
    if (!f || !draw.b) return null;
    const v = V3(f(draw.b), draw.yaw).project(cam);
    return [(v.x + 1) / 2, (1 - v.y) / 2, v.z];
  };
  const PC = {};
  function paths(id) {
    if (PC[id]) return PC[id];
    const o = slv(id), m = o.m, v = vw(id), hc = /^hipcir/.test(id), segs = hc ? 1 : m.loop ? m.K.length : 1, R = [], hd = m.hold && !m.loop;
    for (let i = 0; i < segs; i++) {
      const S2 = [], nn = hc ? 48 : 24;
      for (let j = 0; j <= nn; j++) S2.push(pose(id, hc ? j / nn * o.n : i + j / nn));
      const L = [];
      for (const a of v.a) for (const k of PT[a] ? [a] : [a + "_L", a + "_R"]) {
        let q = S2.map(PT[k]), l = 0;
        for (let j = 1; j < q.length; j++) l += hypot(...sb(q[j], q[j - 1]));
        const lim = hd || /toe|heel|side|belly|hipf/.test(k) ? 0.012 : 0.13;
        if (l < lim) continue;
        if (m.loop && /^(march|highk|buttk)/.test(id) && q[nn][2] <= q[0][2] + 0.05) continue;
        if (/^sidelg/.test(id) && (q[nn][0] - q[0][0]) * (k === "side_L" ? 1 : -1) <= 0) continue;
        const mn = hd ? 0.17 : /^bandw/.test(id) ? 0.26 : 0.15;
        if (l < mn) {
          const d = un(sb(q[nn], q[0])), c = q[nn >> 1];
          q = q.map((_, j) => ad(c, d, (j / nn - 0.5) * mn));
        }
        const off = (p, j) => {
          const b = S2[j], rt = b.R.root;
          let d;
          if (/^(hip|hipd)$/.test(k)) {
            d = mv(rt, [0, 1, 0]);
            return ad(p, un([d[0], d[1], d[2] * 0.35]), 0.19);
          }
          if (k === "hipo") {
            const u = j / nn * 2 * PI, r = S2[0].P.root, sg = q[nn >> 2][0] > q[0][0] ? 1 : -1;
            return [sg * 0.36 * sin(u), -0.36 * cos(u), 1.02];
          }
          if (k === "chestb") return p;
          if (k === "hipf") return [p[0], p[1] - 0.27, p[2] + 0.1];
          if (k === "belly") {
            d = mv(rt, [0, -1, 0]);
            return ad(p, un(d), 0.21);
          }
          if (/^side/.test(k)) {
            const g = k.slice(-1) === "L" ? 1 : -1;
            return ad(p, un(mv(rt, [g, 0, 0])), 0.1);
          }
          if (/^heel/.test(k)) return ad(p, [0, 1, 0], 0.09);
          if (/^toe/.test(k)) return ad(p, un(mv(b.R["shank_" + k.slice(-1)], [0, -1, 0])), 0.1);
          const piv = /foot/.test(k) ? b.P["thigh_" + k.slice(-1)] : /knee/.test(k) ? b.P["thigh_" + k.slice(-1)] : /hand|elb/.test(k) ? b.P["uarm_" + k.slice(-1)] : b.P.root;
          return ad(p, un(sb(p, piv)), /knee|elb/.test(k) ? 0.1 : 0.085);
        };
        q = q.map(off);
        L.push({ q, l, k });
      }
      L.sort((x, y) => y.l - x.l);
      R.push(L.slice(0, 2));
    }
    return PC[id] = R;
  }
  const V3 = (p, o) => {
    const v = new T.Vector3(p[0], p[2], -p[1]);
    return v.applyAxisAngle(V3.up || (V3.up = new T.Vector3(0, 1, 0)), o);
  };
  function arrow(a, q, rev, pr, al, yaw, rd) {
    if (!q || al <= 0.01 || pr !== null && pr < 0.16) {
      a.visible = false;
      return;
    }
    a.visible = true;
    const N = a.N, n = q.length - 1, cc = pr === null, at2 = (u) => {
      if (cc) {
        u = ((u + rd) % 1 + 1) % 1;
        u *= n;
      } else u = cl(rev ? 1 - u : u) * n;
      const i = min(n - 1, floor(u)), t = u - i;
      return V3(q[i].map((x, k) => x + (q[i + 1][k] - x) * t), yaw);
    }, P = a.geometry.attributes.position, A = a.geometry.attributes.aA, sz = a.sz || 1, W = 0.0135 * sz, HW = 0.036 * sz, HL = 0.066 * sz;
    let l = 0;
    const pp = [];
    for (let i = 0; i <= n; i++) pp.push(at2(i / n));
    for (let i = 1; i <= n; i++) l += pp[i].distanceTo(pp[i - 1]);
    if (cc) pr = 0.62;
    const e = pr, b = max(0, e - 0.86), h = max(b, e - HL * 0.8 / l);
    const side = (u, d) => {
      const t = at2(cc ? u + 0.02 : min(1, u + 0.02)).sub(at2(cc ? u - 0.02 : max(0, u - 0.02))).normalize(), c = cam.position.clone().sub(at2(u)).normalize();
      return t.cross(c).normalize().multiplyScalar(d);
    };
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1), u = b + (h - b) * f, p2 = at2(u), s2 = side(u, W * (0.45 + 0.55 * ss(0, 0.5, f)));
      P.setXYZ(i * 2, p2.x + s2.x, p2.y + s2.y, p2.z + s2.z);
      P.setXYZ(i * 2 + 1, p2.x - s2.x, p2.y - s2.y, p2.z - s2.z);
      A.array[i * 2] = A.array[i * 2 + 1] = ss(0, 0.45, f);
    }
    const p = at2(h), s = side(h, HW), dir = at2(min(1, h + 0.03)).sub(at2(max(0, h - 0.03))).normalize().multiplyScalar(HL);
    P.setXYZ(N * 2, p.x + s.x, p.y + s.y, p.z + s.z);
    P.setXYZ(N * 2 + 1, p.x - s.x, p.y - s.y, p.z - s.z);
    P.setXYZ(N * 2 + 2, p.x + dir.x, p.y + dir.y, p.z + dir.z);
    A.array.fill(1, N * 2);
    P.needsUpdate = A.needsUpdate = true;
    a.material.uniforms.uA.value = al;
  }
  function geom() {
    D = window.M9BODY;
    if (!BN) rig();
    if (!B.pos) B.build();
    if (!pos) pts();
    if (!LOW) lowP();
  }
  function pts() {
    const n = D.n, p = new Int16Array(dec("pos"));
    pos = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) pos[i] = p[i] / D.s;
    si = new Uint8Array(dec("si"));
    sw = new Float32Array(new Uint8Array(dec("sw")));
    for (let i = 0; i < n * 4; i += 4) {
      const s = sw[i] + sw[i + 1] + sw[i + 2] + sw[i + 3];
      for (let k = 0; k < 4; k++) sw[i + k] /= s;
    }
  }
  // 바닥과 카메라를 맞출 때 보는 점들
  function lowP() {
    const n = D.n, S_ = /* @__PURE__ */ new Set(), G = ALL.map(() => []);
    for (let i = 0; i < n; i += 9) S_.add(i);
    for (let i = 0; i < n; i++) G[dom(i)].push(i);
    G.forEach((v, k) => {
      if (!v.length) return;
      const ds = DIR.map((d) => d);
      if (/foot|toe/.test(ALL[k])) for (let a = 0; a < 12; a++) for (const e of [0.15, 0.35, 0.6]) ds.push([e * cos(a * PI / 6), e * sin(a * PI / 6), -1]);
      for (const [dx, dy, dz] of ds) {
        let w = -9, c = 0;
        for (const i of v) {
          const t = pos[i * 3] * dx + pos[i * 3 + 1] * dy + pos[i * 3 + 2] * dz;
          if (t > w) {
            w = t;
            c = i;
          }
        }
        S_.add(c);
      }
    });
    LOW = [...S_];
  }
  function sole() {
    const o = {};
    for (const s of "LR") for (const [k, L] of [["foot", ["foot_" + s, "toe_" + s]], ["hand", ["hand_" + s]]]) {
      const I = L.map((n) => rig.I[n]), c = [];
      for (let i = 0; i < D.n; i += 2) {
        let w = 0;
        for (let j = 0; j < 4; j++) if (I.includes(si[i * 4 + j])) w += sw[i * 4 + j];
        if (w > 0.9) c.push(i);
      }
      if (k === "foot") {
        const z = min(...c.map((i) => pos[i * 3 + 2]));
        o[k + "_" + s] = c.filter((i) => pos[i * 3 + 2] < z + 6e-3).filter((_, i) => i % 3 === 0);
      } else o[k + "_" + s] = c.filter((_, i) => i % 12 === 0);
    }
    return o;
  }
  const FC = {}, fk = (id, asp, one) => id + asp.toFixed(2) + (one ?? "");
  const fit = (id, asp, one) => {
    const k = fk(id, asp, one);
    if (!FC[k]) for (const _ of fitG(id, asp, one)) ;
    return FC[k];
  };
  function* fitG(id, asp, one) {
    const o = slv(id), v = vw(id), yaw = rad(v.y), cy = cos(yaw), sy = sin(yaw), ns = one === void 0 ? o.m.loop ? o.n * 3 : 5 : 0, el = rad(v.e), ce = cos(el), se = sin(el), X = [], Y = [], Z = [];
    // 점마다 화면 오른쪽, 위, 앞뒤로 펴 둔다
    const put = (p) => {
      const x = p[0] * cy - p[1] * sy, z = -p[1] * cy - p[0] * sy, y = p[2];
      X.push(x);
      Y.push(y * ce - z * se);
      Z.push(y * se + z * ce);
    };
    for (let i = 0; i <= ns; i++) {
      const M = mats(pose(id, one === void 0 ? i / max(1, ns) * o.n : one));
      for (let j = 0; j < LOW.length; j += 3) {
        const q = vert(M, LOW[j]);
        if (!v.lo || q[2] < v.lo) put(q);
      }
      yield;
    }
    if (one === void 0) for (const L of paths(id)) for (const a of L) for (const q of a.q) put(q);
    {
      const ps = post(id);
      if (ps) for (const z of [0, 0.95]) put([ps[0] + (ps[0] > 0 ? 0.1 : -0.1), ps[1], z]);
    }
    const d = new T.Vector3(0, se, ce), up = new T.Vector3(0, ce, -se), rt = new T.Vector3(1, 0, 0), tv = tan(rad(10)), th = tv * asp, n = X.length;
    let D_ = 6, cx = 0, cu = 0;
    for (let it = 0; it < 12; it++) {
      let a = 9, b = -9, e = 9, f = -9;
      for (let i = 0; i < n; i++) {
        const z = D_ - Z[i], x = (X[i] - cx) / z, y = (Y[i] - cu) / z;
        if (x < a) a = x;
        if (x > b) b = x;
        if (y < e) e = y;
        if (y > f) f = y;
      }
      cx += (a + b) / 2 * D_;
      cu += (e + f) / 2 * D_;
      D_ *= 1 + (max((b - a) / 2 / th, (f - e) / 2 / tv) / 0.88 - 1) * 0.8;
    }
    // 겉의 점과 매트의 네 귀만 골라 둔다. 돌려 볼 때 이것으로 다시 맞춘다
    const h = [], ma = [], S = /* @__PURE__ */ new Set();
    if (one === void 0) {
      yield;
      for (let a = 0; a < 12; a++) {
        const dx = cos(a * PI / 6), dz = sin(a * PI / 6);
        for (const e of [-3, 0, 3]) {
          const ey = e * ce - dz * se, ez = e * se + dz * ce;
          let m = -9, k = 0;
          for (let i = 0; i < n; i++) {
            const q = X[i] * dx + Y[i] * ey + Z[i] * ez;
            if (q > m) {
              m = q;
              k = i;
            }
          }
          S.add(k);
        }
        if (a % 3 === 2) yield;
      }
      for (const i of S) h.push(X[i], Y[i] * ce + Z[i] * se, Z[i] * ce - Y[i] * se);
      if (v.mat) {
        const sp = /^sideplank/.test(id), mx = sp ? midX(id) : 0, my = midY(id), a = sp ? 0.99 : 0.37, b = sp ? 0.37 : 0.99;
        for (const i of [-a, a]) for (const j of [-b, b]) {
          const x = mx + i, y = my + j;
          ma.push(x * cy - y * sy, -0.02, -y * cy - x * sy);
        }
      }
    }
    FC[fk(id, asp, one)] = { c: new T.Vector3().addScaledVector(rt, cx).addScaledVector(up, cu), d, D: D_, h, ma, th, tv, y: yaw };
  }
  // 돌려 볼 때의 카메라. 몸의 가운데를 보고, 몸이 그림판보다 넓어지면 물러난다(처음 방향보다 다가가지는 않는다).
  // 안 그러면 누운 동작은 앞과 뒤에서 반쯤 잘린다. 앞과 뒤에서는 매트까지 담아서 매트도 네모나게 잘리지 않는다
  const around = (F, a, L) => {
    const { th, tv } = F, c = cos(a), s = sin(a), se = F.d.y, ce = F.d.z;
    let D_ = F.D, cx = 0, cu = 0;
    for (let it = 0; it < 12; it++) {
      let l = 9, r = -9, e = 9, f = -9;
      for (const h of L) for (let i = 0; i < h.length; i += 3) {
        const w = h[i + 2] * c - h[i] * s, z = D_ - h[i + 1] * se - w * ce, x = (h[i] * c + h[i + 2] * s - cx) / z, y = (h[i + 1] * ce - w * se - cu) / z;
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < e) e = y;
        if (y > f) f = y;
      }
      cx += (l + r) / 2 * D_;
      cu += (e + f) / 2 * D_;
      D_ = max(F.D, D_ * (1 + (max((r - l) / 2 / th, (f - e) / 2 / tv) / 0.88 - 1) * 0.8));
    }
    return [cx, cu, D_];
  }, turned = (F, a) => {
    if (!a || !F.h.length) return F;
    if (F.ta === a) return F.t;
    const t = F.t || (F.t = { c: new T.Vector3(), d: F.d });
    let q = around(F, a, [F.h]);
    if (F.ma.length) {
      const k = ss(0, 0.8, abs(atan2(sin(a), cos(a)))) * ss(0.3, 0.95, abs(cos(F.y + a))), m = around(F, a, [F.h, F.ma]);
      q = q.map((x, i) => x + (m[i] - x) * k);
    }
    t.c.set(q[0], q[1] * F.d.z, -q[1] * F.d.y);
    t.D = q[2];
    F.ta = a;
    return t;
  };
  const tintOf = (id) => MOVES[id].tint || [], TS = { calfst: "R", soleus: "R", hamst: "L", quadst: "R", hipflx: "R", fig4: "R", sidebd: "R", innst: "R", ankle: "L", legswing: "L", legsd: "L", hamsw: "L", sldl: "L", slbr: "L", sideplank: "L", hipopen: "L", sideleg: { hipside: "L", glutes: "L" }, kneeup: { hipflex: "L", quads: "L", hipside: "R" } }, tsd = (id, t) => {
    const v = /^sidelg/.test(id) ? { quads: tsd.b, glutes: tsd.b, inner: tsd.b === "L" ? "R" : "L" } : TS[id.replace(/_R$/, "")], q = typeof v === "string" ? v : v && v[t];
    return q ? (/_R$/.test(id) ? -1 : 1) * (q === "L" ? 1 : -1) : 0;
  };
  let cur = "";
  const GR = { ankle: ["calves", "shin"], arms: ["arms", "tri", "farm"] }, ACT = { squat: { p: ["quads", "glutes"], s: ["hams", "inner"], k: ["core", "등세움"] }, pushup: { p: ["chest"], m: ["tri"], s: ["어깨앞"], k: ["core", "톱니2", "톱니3"] }, crunch: { p: ["배1", "배2"], m: ["배3", "아랫배"], s: ["옆배"], k: [] }, calf: { p: ["장딴지안", "장딴지밖"], s: ["가자미안", "가자미밖"], k: ["shin"] }, lunge: { p: ["quads", "glutes"], s: ["hams", "inner"], k: ["core"] }, sldl: { p: ["hams", "glutes"], s: ["hipside"], k: ["core", "등세움"] }, goodm: { p: ["hams", "등세움"], s: ["glutes"], k: ["core"] }, bridge: { p: ["glutes"], s: ["hams"], k: ["core"] }, slbr: { p: ["glutes"], s: ["hams", "hipside"], k: ["core"] }, deadbug: { p: ["core"], s: ["hipflex", "side"], k: [] }, plank: { p: ["core"], s: ["side", "shoulders"], k: ["quads", "glutes"] }, sideplank: { p: ["side"], s: ["hipside", "shoulders"], k: ["core"] }, birddog: { p: ["glutes", "등세움"], s: ["shoulders", "hams"], k: ["core"] }, superm: { p: ["등세움", "glutes"], s: ["hams", "등세모", "어깨뒤"], k: ["core"] }, sideleg: { p: ["hipside"], s: ["glutes"], k: ["core"] }, bandw: { p: ["hipside"], s: ["glutes", "quads"], k: ["core"] }, kneeup: { p: ["hipflex"], w: ["core", "quads", "hipside"], k: [] }, calfb: { p: ["가자미안", "가자미밖"], s: ["장딴지안", "장딴지밖"], k: ["shin"] }, armdrv: { p: ["shoulders"], s: ["arms", "back"], k: ["core"] }, breath: { p: ["톱니1", "톱니2", "톱니3", "톱니4"], s: ["옆배"], k: ["core"] }, hipcir: { p: ["옆배", "hipside"], s: ["core", "glutes"], k: [] }, sidelg: { p: ["quads", "glutes"], s: ["inner"], k: ["core"] }, legsd: { p: ["hipside", "inner"], s: [], k: ["core"] }, hipopen: { p: ["hipside"], m: ["inner"], s: ["glutes"], k: ["core"] }, armsw: { p: ["shoulders"], s: ["등세모", "톱니1", "톱니2", "톱니3", "톱니4"], k: ["core"] }, soleus: { p: ["가자미안", "가자미밖"], s: ["장딴지안", "장딴지밖"], k: [] }, calfst: { p: ["장딴지안", "장딴지밖"], s: ["가자미안", "가자미밖"], k: [] }, hipflx: { p: ["골반앞", "곧은허벅지"], s: ["옆배"], k: [] }, fold: { p: ["hams"], s: ["등세움"], k: [] }, walk: { p: [], s: ["calves", "glutes", "quads"], k: [] }, highk: { p: ["hipflex", "곧은허벅지"], w: ["calves", "바깥허벅지", "안쪽허벅지"], k: ["core"] }, march: { p: ["hipflex", "곧은허벅지"], w: ["core", "바깥허벅지", "안쪽허벅지"], k: [] }, buttk: { p: ["hams"], s: ["calves"], k: ["quads"] } };
  const acts = (id) => {
    const k = id.replace(/_R$/, ""), a = ACT[k], t = tintOf(id);
    return a || { p: t.slice(0, 1), s: t.slice(1), k: [] };
  };
  const TX = /* @__PURE__ */ new Map(), tk = (id, hot) => hot ? "#" + hot.join() : /^sidelg/.test(id) ? id + tsd.b : id;
  // 동작 하나의 빨간 근육. 여덟 장까지만 두고 오래된 것을 고쳐 쓴다
  function tex(id, hot) {
    const ky = tk(id, hot);
    let o = TX.get(ky);
    if (o) {
      TX.delete(ky);
      TX.set(ky, o);
      return o;
    }
    const W = D.mus, n = W.length, V = new Float32Array(n), K = new Float32Array(n), A = hot ? { p: hot, s: [], k: [] } : acts(id), put = (L2, v, o2) => L2.forEach((g) => {
      const G = GR[g] || [g];
      W.forEach(([nm, gr], i) => {
        if (G.includes(gr) || G.includes(nm) || nm === g) o2[i] = max(o2[i], v);
      });
    });
    put(A.k, 1, K);
    put(A.w || [], 0.52, V);
    put(A.s || [], 0.6, V);
    put(A.m || [], 0.82, V);
    put(A.p, 1, V);
    const ly = new Uint8Array(256), L = new Float32Array(256);
    for (let i = 0; i < n; i++) for (const q of [0, 1]) {
      const sd = hot ? 0 : tsd(id, W[i][1]) || tsd(id, W[i][1] === "tri" ? "arms" : W[i][1]), on = !sd || sd > 0 === (q === 0), c = i + 1 + 64 * q;
      L[c] = on ? V[i] : /^sideleg/.test(id) && W[i][1] === "hipside" && !hot ? 0.55 : 0;
      ly[c] = L[c] * 255;
    }
    if (TX.size > 7) for (const [k, q] of TX) if (k !== cur) {
      o = q;
      TX.delete(k);
      break;
    }
    const N = HB.length;
    if (!o) {
      const S2 = HT.image.width, t = new T.DataTexture(new Uint8Array(N), S2, S2, rn.capabilities.isWebGL2 ? T.RedFormat : T.LuminanceFormat);
      t.magFilter = T.LinearFilter;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      o = { t, a: new Float32Array(D.n) };
    }
    const a = o.t.image.data;
    for (let j = 0; j < N; j++) a[j] = ly[HB[j]];
    for (let v = 0; v < D.n; v++) o.a[v] = L[mid[v]] * mbl[v] / 255;
    o.t.needsUpdate = true;
    TX.set(ky, o);
    return o;
  }
  function tint(id, hot) {
    const ky = tk(id, hot);
    if (cur === ky) return;
    const o = tex(id, hot), t = geo.attributes.aT;
    cur = ky;
    uni.uT.value = o.t;
    t.array.set(o.a);
    t.needsUpdate = true;
    hand(hot ? 0 : pmo(id));
  }
  const pmo = (id) => /^(plank|pushup|birddog|bridge|slbr|deadbug)/.test(id) ? 1 : /^(crunch|squat)/.test(id) ? 0.9 : 0;
  // 손바닥 모양마다 점 자리를 따로 둔다. 셈할 때마다 고쳐 쓰고 그림 쪽에 다시 보내던 것을 없앤다
  let PV = {};
  function palm(f) {
    if (palm.f === f && palm.d === D) return;
    if (palm.d !== D) {
      PV = { 0: pos, I: new Uint16Array(dec("hi")), V: new Int16Array(dec("hd")) };
      palm.d = D;
    }
    palm.f = f;
    if (!PV[f]) {
      const p = PV[f] = PV[0].slice(), { I, V } = PV, k = f / D.s;
      for (let i = 0; i < I.length; i++) for (let j = 0; j < 3; j++) p[I[i] * 3 + j] += V[i * 3 + j] * k;
    }
    pos = PV[f];
  }
  // 그리는 몸의 손바닥
  function hand(f) {
    palm(f);
    if (!geo || hand.f === f && hand.g === geo) return;
    hand.f = f;
    hand.g = geo;
    const { I } = PV, P = geo.attributes.position, p = PV[f];
    for (let i = 0; i < I.length; i++) for (let j = I[i] * 3, e = j + 3; j < e; j++) P.array[j] = p[j];
    P.needsUpdate = true;
    if (D.hn) {
      const q = geo.attributes.normal, Z = PV[f ? "hn" : "nor"] || (PV[f ? "hn" : "nor"] = new Int16Array(dec(f ? "hn" : "nor")));
      for (let i = 0; i < I.length; i++) for (let j = 0; j < 3; j++) q.array[I[i] * 3 + j] = Z[(f ? i : I[i]) * 3 + j];
      q.needsUpdate = true;
    }
  }
  const MX = {};
  function midX(id) {
    const k = id + who();
    if (MX[k] !== void 0) return MX[k];
    const M = mats(pose(id, 0));
    let a = 9, b = -9;
    for (let j = 0; j < LOW.length; j += 5) {
      const x = vert(M, LOW[j])[0];
      a = min(a, x);
      b = max(b, x);
    }
    return MX[k] = (a + b) / 2;
  }
  const MY = {};
  function midY(id) {
    const k = id + who();
    if (MY[k] !== void 0) return MY[k];
    const M = mats(pose(id, 0));
    let a = 9, b = -9;
    for (let j = 0; j < LOW.length; j += 5) {
      const y = vert(M, LOW[j])[1];
      a = min(a, y);
      b = max(b, y);
    }
    return MY[k] = (a + b) / 2;
  }
  function draw(id, w, h, o = {}) {
    if (!init()) return 0;
    uni.uC.value = D.b === "f" ? 1.4 : 1;
    uni.uS.value = o.shorts ? 1 : 0;
    uni.uF.value.set(w, h, o.clear ? 1 : 0);
    if (draw.key) draw.key.castShadow = !o.nosh;
    if (draw.w !== w || draw.h !== h) {
      rn.setPixelRatio(1);
      rn.setSize(w, h, false);
      draw.w = w;
      draw.h = h;
    }
    const v = vw(id), fl = 0, tm = o.t ?? 0, K = o.s === void 0 ? when(id, tm, o.dur) : { s: o.s, i: o.i || 0, x: o.x ?? 1, e: o.e ?? 1, p: 0 }, yaw = rad(v.y) + (o.turn || 0), lag = o.s === void 0 ? when(id, MOVES[id].loop ? tm - 0.07 : max(0, tm - 0.07), o.dur).s : K.s;
    let lg = lag;
    if (o.mix) {
      // 시각이 건너뛰면(쉬기에서 시작으로) 몸이 튀지 않게 그 동작의 길을 따라 이어 준다
      const n = slv(id).n, m = MOVES[id].loop, d = o.mix.s - K.s, q = (m ? ((d + n / 2) % n + n) % n - n / 2 : d) * (1 - ej(o.mix.u));
      K.s += q;
      lg += q;
      K.e += (o.mix.e - K.e) * (1 - ej(o.mix.u));
    }
    const br = o.still ? 0 : sin(2 * PI * tm / (K.h || MOVES[id].hold ? 3.6 : max(2.2, MOVES[id].T.reduce((a, b2) => a + b2, 0)))), b = pose(id, K.s, lg), M = mats(b, br);
    for (let i = 0; i < ALL.length; i++) {
      const [L2, t] = M[ALL[i]];
      bb[i].matrixWorld.set(L2[0], L2[1], L2[2], t[0], L2[3], L2[4], L2[5], t[1], L2[6], L2[7], L2[8], t[2], 0, 0, 0, 1);
    }
    if (/^sidelg/.test(id)) tsd.b = (K.s % 4 + 4) % 4 < 2 ? "L" : "R";
    tint(id, o.hot);
    uni.uE.value = o.hot ? o.glow ?? 1 : K.e;
    {
      const u = /^(highk|march)/.test(id) && !o.hot ? cos(PI * K.s) * 0.5 + 0.5 : -1;
      uni.uL.value.set(u < 0 ? 1 : 0.38 + 0.62 * u, u < 0 ? 1 : 1 - 0.62 * u);
    }
    grp.rotation.y = yaw;
    mat_.visible = !!v.mat;
    if (v.mat) {
      const r = b.P.root;
      const sp = /^sideplank/.test(id);
      mat_.position.set(sp ? midX(id) : 0, -0.021, -midY(id));
      mat_.rotation.z = sp ? PI / 2 : 0;
    }
    const ps = post(id);
    post_.visible = !!ps && !o.nopost;
    if (ps) post_.position.set(ps[0], 0, -ps[1]);
    const F0 = fit(id, w / h, o.one), F = turned(F0, o.turn || 0);
    cam.aspect = w / h;
    cam.position.copy(F.c).addScaledVector(F.d, F.D * (o.zm || 1));
    floor_.position.x = F.c.x - F0.c.x;
    o.zm && o.zm < 1 ? cam.setViewOffset(w, h, 0, h * 0.012, w, h) : cam.clearViewOffset();
    cam.lookAt(F.c);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const Q = paths(id), lp = MOVES[id].loop, L = o.noarrow ? [] : Q[lp ? K.i % Q.length : 0] || [], hd = MOVES[id].hold && !lp, hc = /^hipcir/.test(id), pu = hd && K.h && !o.still ? tm % 1.8 / 1.8 : null, Kx = pu === null ? K.x : pu, al = o.still || hc ? 1 : ss(0, 0.12, Kx) * (1 - ss(0.86, 1, Kx) * (o.keep ? 0 : 1));
    arw.forEach((a, i) => {
      a.sz = F.D / 6.2 * (o.asz || 1);
      arrow(a, L[i] && L[i].q, hc ? K.rv : !lp && K.i === 1, hc ? null : cl(Kx * 1.02), L[i] ? al : 0, yaw, hc ? K.x : 0);
    });
    draw.b = b;
    draw.K = K;
    draw.yaw = yaw;
    scene.background = o.clear ? null : bg();
    floor_.visible = !o.clear;
    rn.setClearColor(0, 0);
    rn.render(scene, cam);
    return 1;
  }
  const who = () => window.M9F && (S.mw9 || S.who || "f") === "f" ? "f" : "m", src = (id, b) => {
    const u = `m9/${b || who()}/${id.replace(/_R$/, "")}.webp`;
    return window.PKU ? PKU(u) : `${u}?${M90V}`;
  }, M90V = 34, IM = {}, DPR = () => min(2, window.devicePixelRatio || 1);
  let ld = 0;
  const need = (f) => {
    if (window.M9BODY && window.M9BODY.img && window.M9BODY.b === who()) {
      f();
      return;
    }
    const b = who();
    need.q = need.q || [];
    if (!need.q.includes(f)) need.q.push(f);
    libs();
    if (ld === b) return;
    ld = b;
    // 살결 그림은 커서(2048) 풀고 넘기는 데 화면이 멈춘다. 옆에서 미리 풀어 둔다
    const nu = `m9/${b}_nor.webp?${M90V}`, nb = window.createImageBitmap ? fetch(nu).then((r) => r.ok ? r.blob() : Promise.reject()).then((q) => createImageBitmap(q, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" })).catch(() => 0) : Promise.resolve(0);
    const s = document.createElement("script");
    s.src = `m9/m9body_${b}.js?${M90V}`;
    s.onload = () => {
      s.remove();
      const Y = window.M9BODY, ok = () => {
        if (Y.img) return;
        Y.img = { nor: im[0], mus: im[1] };
        ld = 0;
        if (window.M9BODY.b !== who()) return need(() => 0);
        swapBody();
        const q = need.q;
        need.q = [];
        q.forEach((g) => g());
      }, im = ["nor.webp", "mus.png"].map((x) => {
        const i = new Image();
        i.src = `m9/${b}_${x}?${M90V}`;
        return i;
      });
      nb.then((q) => {
        Y.nb = q;
        return Promise.all((q ? im.slice(1) : im).map((i) => i.decode()));
      }).then(ok).catch(() => {
        ld = 0;
        need.q = [];
      });
    };
    s.onerror = () => {
      ld = 0;
      s.remove();
      need.q = [];
    };
    document.head.append(s);
  };
  const img = (k) => IM[k] || (IM[k] = (() => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => kick();
    i.src = k;
    return i;
  })());
  const room = (g, w, h, lie) => {
    const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, "#141c38");
    r.addColorStop(0.62, "#212c55");
    r.addColorStop(1, "#1a2344");
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    const y = h * (lie ? 0.74 : 0.86), q = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, w * 0.62);
    q.addColorStop(0, "rgba(96,114,170,.55)");
    q.addColorStop(1, "rgba(60,74,122,0)");
    g.save();
    g.translate(0, y);
    g.scale(1, 0.26);
    g.fillStyle = q;
    g.fillRect(0, -w * 0.62, w, w * 1.24);
    g.restore();
  };
  const LV = /* @__PURE__ */ new Set(), ST = /* @__PURE__ */ new Set();
  let act = null, raf = 0;
  // 장과 장 사이의 짬에 조금씩 하는 일. 3D 켜기가 먼저, 그다음 지금 동작, 다음에 나올 동작들
  const WQ = [], BT = [];
  let pr = 0, asp_ = 1, bsy = 0;
  const warm = (id, asp, lite) => RD[id] && PC[id] && FC[fk(id, asp)] && (lite || (/^sidelg/.test(id) ? TX.has(id + "L") && TX.has(id + "R") : TX.has(id)));
  function* wantG(id, asp, lite) {
    while (!bit(id)) yield;
    yield;
    paths(id);
    yield;
    yield* fitG(id, asp);
    if (lite) return;
    yield;
    const b0 = tsd.b;
    for (const q of /^sidelg/.test(id) ? ["L", "R"] : [b0]) {
      tsd.b = q;
      const k = TX.has(tk(id)), o = tex(id);
      tsd.b = b0;
      yield;
      if (!k) rn.initTexture(o.t);
      yield;
    }
  }
  const want = (id, first, lite) => {
    if (!MOVES[id] || ready > 0 && warm(id, asp_, lite)) return;
    const i = WQ.findIndex((q) => q.id === id && (!q.lite || lite));
    if (i >= 0) {
      if (first && i) WQ.unshift(WQ.splice(i, 1)[0]);
    } else WQ[first ? "unshift" : "push"]({ id, lite });
    pump();
  }, pre = (L) => {
    for (const id of L) want(id, 0, 1);
  };
  const boot = (f) => {
    if (f) BT.push(f);
    pump();
  };
  const pump = () => {
    if (!pr && !document.hidden) pr = requestAnimationFrame(work);
  };
  function work() {
    pr = 0;
    const end = performance.now() + (act && act._m.live ? 5 : 11);
    if (!ready) {
      if (!libs()) return;
      const g = init.g || (init.g = initG());
      while (performance.now() < end) {
        const q = g.next();
        if (q.done) break;
        // 셰이더를 기다리는 동안 첫 동작을 셈해 둔다
        if (q.value) {
          const z = WQ.find((o) => MOVES[o.id] && !RD[o.id]);
          if (!z) break;
          while (performance.now() < end && !bit(z.id)) ;
        }
      }
      if (!ready) return pump();
      kick();
    }
    if (ready < 0) return void (WQ.length = BT.length = 0);
    if (!window.M9BODY || M9BODY.b !== who()) return;
    while (BT.length) BT.shift()();
    while (WQ.length && performance.now() < end) {
      const q = WQ[0];
      try {
        if ((q.g || (q.g = wantG(q.id, asp_, q.lite))).next().done) WQ.splice(WQ.indexOf(q), 1);
      } catch (e) {
        WQ.splice(WQ.indexOf(q), 1);
        console.error(e);
      }
    }
    if (WQ.length) pump();
  }
  // 곧 나올 동작. 헬스 재생이면 차례표에서, 아니면 같은 화면에 보이는 작은 그림들에서
  const ahead = (c) => {
    const P = typeof PL !== "undefined" && c.id === "plc" && PL.st;
    if (P) {
      const L = [];
      for (let i = PL.i; i < P.length && L.length < 3; i++) if (!L.includes(P[i].k)) L.push(P[i].k);
      return L;
    }
    return c._m.ax || c._m.nx || [];
  };
  const big = (c) => min(c.clientWidth, c.clientHeight) >= 130;
  const clr = (c) => c._m.cr ?? (c._m.cr = c.isConnected ? !!c.closest(".mv5,.pl5,.t5p") : void 0);
  const fade = (g, c, W, H) => {
    if (!clr(c) || !/^(calf(?!st)|toe)/.test(c._m.mv) || min(c.clientWidth, c.clientHeight) < 100) return;
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0.02, "rgba(0,0,0,0)");
    q.addColorStop(0.26, "#000");
    g.save();
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.restore();
  };
  function paintStill(c) {
    const w = c.clientWidth, h = c.clientHeight, d = DPR(), W = Math.round(w * d), H = Math.round(h * d), m = c._m;
    if (!W || !H) return 0;
    const sm = min(w, h) < 100, i = img(src((sm ? "s_" : "") + m.mv));
    if (!i.complete) return 0;
    const cr2 = clr(c), k = m.mv + W + H + who() + cr2;
    if (m.done === k) return 1;
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    cr2 || room(g, W, H, lying(m.mv));
    if (i.naturalWidth) {
      const z = min(W / i.naturalWidth, H / i.naturalHeight) * (sm ? 1 : 0.95), a = i.naturalWidth * z, b = i.naturalHeight * z;
      g.save();
      if (/_R$/.test(m.mv)) {
        g.translate(W, 0);
        g.scale(-1, 1);
      }
      g.imageSmoothingQuality = "high";
      g.drawImage(i, (W - a) / 2, (H - b) / 2, a, b);
      g.restore();
      fade(g, c, W, H);
    }
    m.done = k;
    return 1;
  }
  const inView = (c) => {
    const r = c.getBoundingClientRect();
    return r.bottom > 8 && r.top < innerHeight - 8 && r.right > 8 && r.left < innerWidth - 8 ? r : null;
  };
  function pick() {
    let b = null, s = 0;
    for (const c of LV) {
      if (!c.isConnected) {
        LV.delete(c);
        continue;
      }
      if (!big(c) || c.offsetParent === null && getComputedStyle(c).position !== "fixed") continue;
      const r = inView(c);
      if (!r) continue;
      const v = (min(r.bottom, innerHeight) - max(r.top, 0)) * r.width * (c === pick.t ? 50 : 1) * (c.closest(".sh,dialog,.dlg") ? 8 : 1);
      if (v > s) {
        s = v;
        b = c;
      }
    }
    return b;
  }
  const clk = (c, t) => {
    const m = c._m;
    if (c._clock) return c._clock();
    if (m.off !== void 0 && m.stop) return m.off;
    m.off = (m.off || 0) + min(0.3, t - (m.lt || t)) * (m.slow ? 0.5 : 1);
    m.lt = t;
    return m.off;
  };
  // 그리는 화소. 기기가 못 따라올 때만 한 칸씩 낮추고, 낮춰도 안 나아지면 되돌린다. 오르내리며 깜박이지 않게 한 번 낮춘 칸은 지킨다
  const QL = [1, 0.85, 0.72, 0.6], pc = { q: 0, q0: 0, n: 0, s: 0, t: 0, hz: 16.7, l: 0, b: 0, stop: 0, half: 0, g: [] };
  const pace = (ts) => {
    const d = ts - pc.l;
    pc.l = ts;
    if (d <= 0 || d > 250) {
      pc.g.length = 0;
      return;
    }
    pc.g.push(d);
    pc.t = pc.g.length < 2 ? d : pc.t + d;
    if (pc.g.length < 50 && (pc.t < 1e3 || pc.g.length < 12)) return;
    const g = pc.g.sort((a, b) => a - b), n = Math.ceil(g.length * 0.92), v = g.slice(0, n).reduce((a, b) => a + b, 0) / n;
    pc.hz = g[g.length / 10 | 0];
    pc.g = [];
    if (bsy) {
      bsy = 0;
      return;
    }
    if (pc.b) {
      if (v > pc.b * 0.93) {
        pc.q = pc.q0;
        pc.stop = 1;
      }
      pc.b = 0;
      return;
    }
    if (v > 21 && !pc.stop && pc.q < 3) {
      pc.b = v;
      pc.q0 = pc.q;
      pc.q = min(3, pc.q + (v > 32 ? 2 : 1));
    } else if (v > 23 && !pc.half) pc.half = 1;
    else if (v < 18 && (pc.half || pc.q) && pc.n < 2) {
      if (++pc.s > 24) {
        pc.s = 0;
        pc.n++;
        if (pc.half) pc.half = 0;
        else pc.q--;
      }
      return;
    }
    pc.s = 0;
  };
  const dims = (c) => {
    const W = min(1100, Math.round(c.clientWidth * DPR() * QL[pc.q]));
    return [W, Math.round(W * c.clientHeight / c.clientWidth) || 0];
  };
  function frame(c, t) {
    const m = c._m, [W, H] = dims(c);
    if (!W || !H) return;
    const asp = asp_ = W / H, k = min(6, (t - (m.ft || t)) * 60) || 1;
    if (!m.hot && !warm(m.mv, asp)) {
      // 셈이 덜 됐으면 방금 모습을 잠깐 두고, 길어지면 사진으로
      bsy = 1;
      want(m.mv, 1);
      m.ws = m.ws || t;
      if (!m.live || t - m.ws > 0.25) paintStill(c);
      m.lt = 0;
      return;
    }
    m.ws = 0;
    m.live = 1;
    m.ft = t;
    m.vx = (m.vx || 0) * (m.drag ? 0 : 0.92 ** k);
    if (!m.drag) m.turn = (m.turn || 0) + m.vx * k;
    if (m.home) {
      m.turn *= 0.82 ** k;
      if (abs(m.turn) < 0.01) {
        m.turn = 0;
        m.home = 0;
      }
    }
    const e = clk(c, t), cr2 = clr(c), dur = c._dur ? c._dur() : 0;
    // 시각이 뒤로 가거나 껑충 뛰면 지금 몸에서 이어 간다
    if (m.pm === m.mv && m.pt !== void 0 && (e < m.pt - 0.02 || e - m.pt > (t - m.pr) * 1.3 + 0.15) && m.K) m.mx = { s: m.K.s, e: m.K.e, t };
    else if (m.pm !== m.mv) m.mx = null;
    const u = m.mx ? (t - m.mx.t) / 0.42 : 1, ky = [m.mv, W, H, e, m.turn || 0, dur, m.na, cr2, who(), m.hot].join("|");
    if (u >= 1) m.mx = null;
    m.pm = m.mv;
    m.pt = e;
    m.pr = t;
    // 멈춰 둔 동안은 같은 그림을 다시 그리지 않는다
    if (ky === m.ky && !m.mx && !m.hot && m.done === 0 && c.width === W && m.pts === m.pp) return;
    m.ky = ky;
    m.pp = m.pts;
    if (!draw(m.mv, W, H, { t: e, turn: m.turn || 0, hot: m.hot, glow: m.hot ? 0.62 + 0.38 * sin(t * 2.4) : 1, dur, noarrow: m.na, clear: cr2, zm: cr2 ? 0.97 : 1, mix: m.mx && { s: m.mx.s, e: m.mx.e, u } })) return;
    m.K = draw.K;
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const g2 = c.getContext("2d");
    if (cr2) g2.clearRect(0, 0, W, H);
    g2.drawImage(rn.domElement, 0, 0);
    fade(g2, c, W, H);
    if (m.pts) m.pts(seen, draw.K);
    m.done = 0;
  }
  let skp = 0;
  function tick(ts) {
    raf = 0;
    const t = ts / 1e3;
    for (const c of ST) {
      if (!c.isConnected) {
        ST.delete(c);
        continue;
      }
      // 움직이는 그림에는 사진을 다시 깔지 않는다(장마다 두 번 그리던 까닭)
      if (LV.has(c) && c._m.live || paintStill(c)) ST.delete(c);
    }
    if (document.hidden) return;
    if (t - (tick.p || 0) > 0.2 || !act || !act.isConnected) {
      tick.p = t;
      const n = pick();
      if (n !== act) {
        if (act && act._m) {
          act._m.lt = act._m.live = act._m.ft = 0;
          act._m.pm = act._m.ky = "";
        }
        act = n;
        pc.l = 0;
      }
      for (const c of LV) if (c !== act) paintStill(c);
      if (act && act._m && !act._m.hot) {
        const [w, h] = dims(act);
        if (h) asp_ = w / h;
        want(act._m.mv, 1);
        for (const k of ahead(act)) want(k, 0, act._m.ax || act.id === "plc" ? 0 : 1);
      }
    }
    if (act && act._m) {
      pace(ts);
      // 120Hz 화면은 두 장에 한 번(고르게 60), 아주 느린 기기도 두 장에 한 번
      skp = (pc.hz < 9.6 || pc.half) && !skp ? 1 : 0;
      if (ready > 0 && window.M9BODY && M9BODY.b === who()) {
        if (!skp) frame(act, t);
      } else {
        bsy = 1;
        if (!act._m.live) paintStill(act);
        need(boot);
      }
    }
    // 보이는 것이 없으면 쉬엄쉬엄 살핀다
    if (act || ST.size) kick();
    else if (LV.size && !tick.w) tick.w = setTimeout(() => {
      tick.w = 0;
      kick();
    }, 250);
  }
  const kick = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
    if (WQ.length || BT.length) pump();
  };
  function spin(c) {
    if (c._sp) return;
    c._sp = 1;
    c.style.touchAction = "pan-y";
    let x = 0, y = 0, mv2 = 0, on = 0, tp = 0;
    c.addEventListener("pointerdown", (e) => {
      pick.t = c;
      x = e.clientX;
      y = e.clientY;
      mv2 = 0;
      on = 1;
      const m = c._m;
      m.vx = 0;
      kick();
    });
    c.addEventListener("pointermove", (e) => {
      if (!on) return;
      const m = c._m, dx = e.clientX - x;
      if (!mv2 && abs(dx) < 7) return;
      if (!mv2) {
        mv2 = 1;
        m.drag = 1;
        m.home = 0;
        try {
          c.setPointerCapture(e.pointerId);
        } catch {
        }
      }
      m.turn = (m.turn || 0) + dx * 0.0105;
      m.vx = dx * 0.0105 * 0.6;
      x = e.clientX;
      kick();
    });
    const up = () => {
      on = 0;
      if (c._m) c._m.drag = 0;
      if (mv2) c._nc = performance.now();
    };
    c.addEventListener("pointerup", (e) => {
      const was = mv2;
      up();
      if (!was) {
        const t = performance.now();
        if (t - tp < 330) {
          c._m.home = 1;
          c._m.vx = 0;
          c._m.turn = atan2(sin(c._m.turn || 0), cos(c._m.turn || 0));
          kick();
        }
        tp = t;
      }
    });
    c.addEventListener("pointercancel", up);
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest && (e.target.closest("canvas") || e.target.querySelector && e.target.querySelector("canvas"));
    if (c && c._nc && performance.now() - c._nc < 350) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  function scan(r) {
    if (!r) return;
    r.querySelectorAll("canvas[data-mvp]").forEach((c) => {
      if (c._m) return;
      c._m = { mv: c.dataset.mv, k: "m9" };
      ST.add(c);
      if (c.dataset.live !== void 0) {
        LV.add(c);
        spin(c);
      }
    });
    // 같은 화면의 작은 그림들은 곧 눌러 볼 동작이라, 짬이 날 때 미리 셈해 둔다
    const L = [...document.querySelectorAll("canvas[data-mvp]:not([data-live])")].slice(0, 14).map((c) => c.dataset.mv);
    for (const c of LV) if (c._m) c._m.nx = L;
    kick();
  }
  function set(c, id) {
    Object.assign(c._m, { mv: id, off: 0, lt: 0, done: 0 });
    if (c.dataset) c.dataset.mv = id;
    ST.add(c);
    kick();
  }
  function mount(host, o = {}) {
    const c = document.createElement("canvas");
    c.dataset.mvp = "m9";
    c.dataset.mv = o.id || "squat";
    if (o.autoplay !== false) c.dataset.live = "";
    else c.dataset.live = "";
    c.className = "m9c";
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", (MOVES[c.dataset.mv] || {}).n + " 동작");
    host.replaceChildren(c);
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    c._m = { mv: c.dataset.mv, k: "m9", stop: o.autoplay === false };
    ST.add(c);
    LV.add(c);
    if (o.spin !== false) spin(c);
    const H = { el: c, set: (id) => {
      set(c, id);
      c.setAttribute("aria-label", MOVES[id].n + " 동작");
    }, play: () => {
      // 도는 중에 또 불러도 시각을 끊지 않는다(PC는 0.1초마다 부른다)
      if (c._m.stop) c._m.lt = 0;
      c._m.stop = 0;
      kick();
    }, pause: () => {
      c._m.off = c._m.off || 0;
      c._m.stop = 1;
    }, slow: (v) => {
      c._m.slow = !!v;
    }, home: () => {
      c._m.home = 1;
      kick();
    }, turn: (r) => {
      c._m.turn = (c._m.turn || 0) + r;
      kick();
    }, off: () => {
      LV.delete(c);
      ST.delete(c);
      c.remove();
    }, get paused() {
      return !!c._m.stop;
    } };
    if (o.ui) host.append(ctl(c));
    kick();
    return H;
  }
  const IC = { p: '<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>', g: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>' }, svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">${IC[k]}</svg>`;
  function ctl(c) {
    const d = document.createElement("div");
    d.className = "m9u";
    d.innerHTML = `<button type="button" class="m9h" aria-pressed="false">${N5.ph() ? "0.5배속" : "느리게"}</button><button type="button" class="m9p" aria-label="멈추기">${svg("p")}</button>`;
    const [h, p] = d.children;
    h.onclick = (e) => {
      e.stopPropagation();
      const m = c._m;
      m.slow = !m.slow;
      h.classList.toggle("on", m.slow);
      h.setAttribute("aria-pressed", m.slow);
    };
    p.onclick = (e) => {
      e.stopPropagation();
      const m = c._m;
      m.off = m.off || 0;
      m.stop = !m.stop;
      m.lt = 0;
      p.innerHTML = svg(m.stop ? "g" : "p");
      p.setAttribute("aria-label", m.stop ? "움직이기" : "멈추기");
      kick();
    };
    return d;
  }
  const part = (k) => `<img class="m9pt" alt="" src="${src("p_" + k)}">`;
  const still = (id, s) => `<canvas data-mvp="m9" data-mv="${id}" style="width:100%;height:100%;display:block" role="img" aria-label="${(MOVES[id] || {}).n || ""} 동작"></canvas>`;
  const muscles = [["glutes", "엉덩이", "앞으로 미는 힘"], ["hipside", "옆엉덩이", "골반 균형"], ["quads", "허벅지 앞", "착지 충격 흡수"], ["hams", "허벅지 뒤", "뒤로 차는 힘"], ["inner", "안쪽 허벅지", "무릎이 안으로 무너지지 않게"], ["calves", "종아리", "땅을 튕기는 힘"], ["hipflex", "골반 앞", "무릎을 들어 올리는 힘"], ["shin", "정강이", "발끝 걸림 막기"], ["core", "배", "허리 버티기"], ["side", "옆구리", "몸통 흔들림 막기"], ["back", "등", "곧은 자세"], ["chest", "가슴", "곧은 팔치기"], ["arms", "팔과 어깨", "팔치기 박자"]].map(([k, n, w]) => ({ k, n, w })), RAW = { arms: ["arms", "shoulders"], calves: ["calves", "ankle"] }, rawOf = (L) => L.flatMap((k) => k === "arms" ? RAW.arms : [k]);
  const GP = { tri: "arms", farm: "arms" };
  function at(w, h, x, y, turn) {
    const id = "stand", v = vw(id), M = mats(pose(id, 0)), yaw = rad(v.y) + turn, F = turned(fit(id, w / h), turn);
    cam.aspect = w / h;
    cam.position.copy(F.c).addScaledVector(F.d, F.D);
    cam.lookAt(F.c);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const L = [];
    for (let i = 0; i < D.n; i += 2) {
      const p = V3(vert(M, i), yaw), z = p.distanceTo(cam.position), q = p.project(cam), dx = (q.x + 1) / 2 * w - x, dy = (1 - q.y) / 2 * h - y, d = hypot(dx, dy);
      if (d < 26) L.push([d, z, i]);
    }
    if (!L.length) return null;
    const near = min(...L.map((q) => q[0])), C = L.filter((q) => q[0] < max(near + 3, 9)), z0 = min(...C.map((q) => q[1])), V = {};
    for (const [d, z, i] of L) {
      if (z > z0 + 0.07) continue;
      const g = exp(-d * d / 90);
      {
        const b2 = mid[i] & 63;
        if (b2) {
          const k = GP[D.mus[b2 - 1][1]] || D.mus[b2 - 1][1];
          V[k] = (V[k] || 0) + mbl[i] * g;
        }
      }
    }
    let b = null, s = 0;
    for (const k in V) if (V[k] > s) {
      s = V[k];
      b = k;
    }
    if (!b || s < 25) return null;
    for (const k in RAW) if (RAW[k].includes(b)) return [k, b];
    return [b, b];
  }
  function body(host, o = {}) {
    const two = o.two !== false, A = (two ? [["front", "앞모습", 0], ["back", "뒷모습", PI]] : [["front", "몸", 0]]).map(([k, n, t]) => {
      const c = document.createElement("canvas");
      c.className = "m9c m9b";
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", n);
      c._m = { mv: "stand", k: "m9", turn: t, hot: [], na: 1, side: k };
      return c;
    });
    host.classList.add("m9w");
    host.replaceChildren(...A);
    let on = [...o.on || []], hv = null, g = 1, t0 = 0;
    const dr = () => {
      if (!A[0].isConnected) return;
      const d = DPR();
      for (const c of A) {
        const w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
        if (!w || !h) continue;
        draw("stand", w, h, { s: 0, still: 1, turn: c._m.turn, hot: rawOf(hv && !on.includes(hv) ? [...on, hv] : on), glow: g, noarrow: 1, nosh: 1 });
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(rn.domElement, 0, 0);
      }
    }, ramp = () => {
      const t = cl((performance.now() - t0) / 260);
      g = 0.15 + 0.85 * ej(t);
      dr();
      if (t < 1) requestAnimationFrame(ramp);
    }, go = () => {
      if (two) {
        t0 = performance.now();
        ramp();
      } else {
        A[0]._m.hot = rawOf(on);
        kick();
      }
    };
    if (!two) {
      A[0].dataset.mvp = "m9";
      A[0].dataset.live = "";
      ST.add(A[0]);
      LV.add(A[0]);
      spin(A[0]);
    } else for (const c of A) {
      const q = img(`m9/${who()}/body_${c._m.side}.webp?${M90V}`), f = () => {
        if (c._ok || !q.naturalWidth) return;
        const d = DPR(), w = c.width = Math.round(c.clientWidth * d), h = c.height = Math.round(c.clientHeight * d);
        if (w && h) {
          const z = min(w / q.naturalWidth, h / q.naturalHeight), x = c.getContext("2d");
          room(x, w, h);
          x.drawImage(q, (w - q.naturalWidth * z) / 2, (h - q.naturalHeight * z) / 2, q.naturalWidth * z, q.naturalHeight * z);
        }
      };
      q.complete ? requestAnimationFrame(f) : q.addEventListener("load", f);
    }
    need(() => boot(() => {
      A.forEach((c) => c._ok = 1);
      requestAnimationFrame(go);
    }));
    for (const c of A) {
      const hit = (e) => {
        if (ready <= 0) return null;
        const r = c.getBoundingClientRect();
        return at(r.width, r.height, e.clientX - r.left, e.clientY - r.top, c._m.turn);
      };
      c.addEventListener("click", (e) => {
        if (c._nc && performance.now() - c._nc < 350) return;
        const k = hit(e);
        if (k && o.onPick) o.onPick(k[0], k[1]);
      });
      if (two) c.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const k = hit(e), n = k && k[0];
        c.style.cursor = n ? "pointer" : "";
        if (n !== hv) {
          hv = n;
          g = 1;
          dr();
        }
      });
      if (two) c.addEventListener("pointerleave", () => {
        if (hv) {
          hv = null;
          dr();
        }
      });
    }
    return { el: A, set: (L) => {
      on = [...L];
      go();
    }, get on() {
      return on;
    }, off: () => A.forEach((c) => {
      LV.delete(c);
      ST.delete(c);
      c.remove();
    }) };
  }
  addEventListener("resize", () => {
    LV.forEach((c) => ST.add(c));
    kick();
  });
  addEventListener("scroll", () => kick(), true);
  return { pre, pace: pc, bone: (v) => {
    let k = 0;
    for (let i = 1; i < 4; i++) if (sw[v * 4 + i] > sw[v * 4 + k]) k = i;
    return ALL[si[v * 4 + k]];
  }, who, body, muscles, bodies: [["f", "여자"], ["m", "남자"]], scan, kick, set, mount, ctl, still, part, need, room, src, get act() {
    return act;
  }, init, draw, when, post, pose, mats, slv, paths, fit, vw, VW, get cv() {
    return rn && rn.domElement;
  }, shot(id, w, h, o) {
    draw(id, w, h, o);
    return rn.domElement.toDataURL("image/png");
  }, vert, hand(id) {
    geom();
    palm(pmo(id));
  }, get low() {
    return LOW;
  }, dry: geom, get sole() {
    return sole();
  } };
})();
window.M90 = M90;
