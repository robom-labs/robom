const M9 = (() => {
  const HALL = { 서울: [37.5665, 126.978], 인천: [37.456, 126.705], 경기: [37.2894, 127.0535], 강원: [37.8854, 127.7298], 충북: [36.6359, 127.4914], 세종: [36.48, 127.289], 대전: [36.3504, 127.3845], 충남: [36.6588, 126.6728], 전북: [35.8203, 127.1088], 광주: [35.1595, 126.8526], 전남: [34.8161, 126.4629], 경북: [36.576, 128.5056], 대구: [35.8714, 128.6014], 울산: [35.5384, 129.3114], 부산: [35.1798, 129.075], 경남: [35.2377, 128.6922], 제주: [33.489, 126.4983] };
  const U = 2 ** 23, E = 8192, pj = (la, lo) => [(lo + 180) / 360 * U, (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * U];
  const DC = new Uint8Array(128);
  [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"].forEach((c, i) => DC[c.charCodeAt(0)] = i);
  const dec = (s, k = 1) => {
    const o = [];
    let x = 0, y = 0, v = 0, h = 0, t = 0;
    for (let i = 0; i < s.length; i++) {
      const q = DC[s.charCodeAt(i)];
      v |= (q & 31) << h;
      if (q & 32) {
        h += 5;
        continue;
      }
      const d = v & 1 ? -(v + 1) / 2 : v / 2;
      v = h = 0;
      if (t) {
        y += d;
        o.push(x * k, y * k);
      } else x += d;
      t ^= 1;
    }
    return o;
  };
  const grp = (str, k, cell, poly) => {
    const G = {};
    if (!str) return [];
    for (const f of str.split(" ")) {
      let g = null;
      f.split(".").forEach((r, ri) => {
        let p = dec(r, k);
        if (poly) {
          let A2 = 0;
          for (let i = 0, n = p.length; i < n; i += 2) {
            const j = (i + 2) % n;
            A2 += p[i] * p[j + 1] - p[j] * p[i + 1];
          }
          if (A2 > 0 === !!ri) {
            const q = [];
            for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]);
            p = q;
          }
        }
        if (!g) {
          const id = cell ? (p[0] / cell | 0) + "_" + (p[1] / cell | 0) : 0;
          g = G[id] = G[id] || { p: new Path2D(), b: [1e9, 1e9, -1e9, -1e9] };
        }
        const P = g.p, b = g.b;
        P.moveTo(p[0], p[1]);
        for (let i = 0; i < p.length; i += 2) {
          const x = p[i], y = p[i + 1];
          if (i) P.lineTo(x, y);
          if (x < b[0]) b[0] = x;
          if (x > b[2]) b[2] = x;
          if (y < b[1]) b[1] = y;
          if (y > b[3]) b[3] = y;
        }
        if (poly) P.closePath();
      });
    }
    return Object.values(G);
  };
  const LY = { g: [0, 1], f: [2048, 1], p: [2048, 1], w: [2048, 1], v: [4096, 0], u: [2048, 0], l: [4096, 0], r0: [4096, 0], r1: [4096, 0], r2: [4096, 0], r3: [2048, 0], r4: [2048, 0], r6: [1024, 0] };
  let BS = null, TL = {}, ON = /* @__PURE__ */ new Set(), cb = null;
  const load = async () => {
    if (BS) return BS;
    const j = await fetch("data/m90/base.json").then((r) => r.json()), k = j.k, b = { j, ox: j.o[0] * E, oy: j.o[1] * E, k, set: new Set(j.l) };
    for (const q of ["g", "n", "w"]) b[q] = grp(j[q], k, 0, 1);
    for (const q of ["s", "c", "v", "r0", "r1"]) b[q] = grp(j[q], k, 12e3, 0);
    return BS = b;
  };
  const tile = (id) => {
    if (TL[id]) {
      TL[id].at = performance.now();
      return TL[id].d;
    }
    if (ON.has(id) || !BS || !BS.set.has(id)) return null;
    ON.add(id);
    fetch("data/m90/" + id + ".json").then((r) => r.json()).then((j) => {
      const d = { t: j.t || [] };
      for (const k in LY) d[k] = grp(j[k], 1, ...LY[k]);
      TL[id] = { d, at: performance.now() };
      const K = Object.keys(TL);
      if (K.length > 30) K.sort((a2, b) => TL[a2].at - TL[b].at).slice(0, 8).forEach((k) => delete TL[k]);
      ON.delete(id);
      cb && cb();
    }).catch(() => ON.delete(id));
    return null;
  };
  const PAL = { white: { sea: "#b4d6f3", land: "#f5f5f1", nb: "#e9e9e5", f: "#e1ecd9", p: "#c9e6c0", w: "#a9d0f2", r: ["#ffcf87", "#ffe0ac", "#fff3cf", "#fff", "#fff"], c: ["#dd9e45", "#dfb673", "#d8c79a", "#d6d8dc", "#dee0e4"], l: "#b3b7c1", s: "#8c93a3", b: "#c3c7d0", t: "#2f3644", t2: "#646c7c", h: "#fff", rt: "#f04a2f" }, poster: { sea: "#a5cbfb", land: "#f6f3fc", nb: "#e8e3f3", f: "#dfeedd", p: "#c0e9c0", w: "#9ac5fb", r: ["#ffc46b", "#ffd993", "#fff0c4", "#fff", "#fff"], c: ["#de8f2b", "#dcaa57", "#d9c28b", "#d5cfe6", "#dfdaec"], l: "#b5aecb", s: "#8a7fb0", b: "#c8c0de", t: "#1c1046", t2: "#5b5378", h: "#fff", rt: "#ef4a2c" }, black: { sea: "#0b1a26", land: "#191b1f", nb: "#121316", f: "#1a211c", p: "#1f3325", w: "#1b4866", r: ["#5b5f69", "#4a4d56", "#41434a", "#393b41", "#303238"], c: ["#0d0e10", "#0d0e10", "#101114", "#101114", "#121316"], l: "#4b4d55", s: "#7d776a", b: "#3c3e45", t: "#f0e9db", t2: "#b0a999", h: "#0e0f11", rt: "#f0b45c" }, neon: { sea: "#050a26", land: "#121a44", nb: "#0b1130", f: "#13243f", p: "#124044", w: "#0d3b86", r: ["#4c5fae", "#42549e", "#384a8f", "#30407f", "#293671"], c: ["#0a0f2c", "#0a0f2c", "#0a0f2c", "#0c1233", "#0e143a"], l: "#4a5596", s: "#7f8bc9", b: "#3a4689", t: "#f3f6ff", t2: "#b3bde0", h: "#0a0f2c", rt: "#c6ff2b" }, track: { sea: "#a9cfe6", land: "#fcf6ea", nb: "#eee3cd", f: "#e6e9cd", p: "#cfe3b6", w: "#98c6e2", r: ["#f0a35f", "#f7c58d", "#fbe2b4", "#fffdf7", "#fffdf7"], c: ["#b8682a", "#c98f4d", "#d3b27a", "#dccbae", "#e5d8c0"], l: "#c1ad92", s: "#a18a72", b: "#d1bfa3", t: "#2b1710", t2: "#6b5243", h: "#fffaf0", rt: "#c83a1b" } };
  const wt9 = () => !!THT[S.th] && !document.querySelector("#app.wide"), BL = () => wt9() ? "#2f5bea" : S.th === "black" ? "#8db8ff" : "#2f5bea", pal2 = () => PAL[wt9() ? "poster" : S.th] || PAL.poster;
  function draw(cv, v, o = {}) {
    const P = typeof o.P === "object" && o.P || PAL[o.P] || pal2(), d = Math.min(2, window.devicePixelRatio || 1), W = v.w, H = v.h;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
    }
    const g = cv.getContext("2d"), k = 2 ** (v.z - 15), x0 = v.x - W / 2 / k, y0 = v.y - H / 2 / k, x1 = x0 + W / k, y1 = y0 + H / k, z = v.z, hz = !o.nv && z >= 10.2;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = P.sea;
    o.nv ? g.clearRect(0, 0, W, H) : g.fillRect(0, 0, W, H);
    if (!BS) return;
    g.lineJoin = "round";
    g.lineCap = "round";
    const at = (ox, oy) => g.setTransform(d * k, 0, 0, d * k, (ox - x0) * k * d, (oy - y0) * k * d), vis = (q, ox, oy) => !o.nv && q.b[2] + ox > x0 - 9 / k && q.b[0] + ox < x1 + 9 / k && q.b[3] + oy > y0 - 9 / k && q.b[1] + oy < y1 + 9 / k, fill = (G, ox, oy, c) => {
      g.fillStyle = c;
      for (const q of G) if (vis(q, ox, oy)) g.fill(q.p);
    }, line = (G, ox, oy, c, w) => {
      g.strokeStyle = c;
      g.lineWidth = w / k;
      for (const q of G) if (vis(q, ox, oy)) g.stroke(q.p);
    };
    at(BS.ox, BS.oy);
    fill(BS.n, BS.ox, BS.oy, P.nb);
    fill(BS.g, BS.ox, BS.oy, P.land);
    const T = [];
    if (hz) {
      const i0 = Math.floor(x0 / E), i1 = Math.floor(x1 / E), j0 = Math.floor(y0 / E), j1 = Math.floor(y1 / E);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const t = tile(i + "_" + j);
        if (t) T.push([t, i * E, j * E]);
      }
    }
    const miss = !hz || T.length < 9 && [...Array(1)].some(() => {
      const i0 = Math.floor(x0 / E), i1 = Math.floor(x1 / E), j0 = Math.floor(y0 / E), j1 = Math.floor(y1 / E);
      let n = 0;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (BS.set.has(i + "_" + j)) n++;
      return n > T.length;
    });
    if (miss) {
      fill(BS.w, BS.ox, BS.oy, P.w);
      line(BS.v, BS.ox, BS.oy, P.w, z < 8 ? 1.2 : 2);
      if (z > 6.8) {
        g.globalAlpha = 0.85;
        line(BS.r1, BS.ox, BS.oy, P.r[1], z < 8 ? 0.8 : 1.5);
        line(BS.r0, BS.ox, BS.oy, P.r[0], z < 8 ? 1.2 : 2.2);
        g.globalAlpha = 1;
      }
    }
    for (const [t, ox, oy] of T) {
      g.setTransform(d, 0, 0, d, 0, 0);
      const X2 = Math.round((ox - x0) * k * d) / d, Y2 = Math.round((oy - y0) * k * d) / d, X22 = Math.round((ox + E - x0) * k * d) / d, Y22 = Math.round((oy + E - y0) * k * d) / d;
      g.save();
      g.beginPath();
      g.rect(X2, Y2, X22 - X2, Y22 - Y2);
      g.clip();
      g.fillStyle = P.sea;
      g.fillRect(X2, Y2, X22 - X2, Y22 - Y2);
      at(ox, oy);
      fill(t.g, ox, oy, P.land);
      fill(t.f, ox, oy, P.f);
      fill(t.p, ox, oy, P.p);
      if (z > 11.5) line(t.u, ox, oy, P.w, z > 14 ? 2.4 : 1.2);
      line(t.v, ox, oy, P.w, z > 14 ? 4 : 2.2);
      fill(t.w, ox, oy, P.w);
      g.restore();
    }
    const e = Math.max(0, z - 10), RW = [[2.2 + e * 1.15, 0], [1.7 + e * 1.05, 0], [1.2 + e * 1, 10.8], [0.7 + e * 0.85, 11.7], [0.4 + e * 0.72, 12.6]];
    const RK = ["r0", "r1", "r2", "r3", "r4"];
    if (z > 14) for (const [t, ox, oy] of T) {
      at(ox, oy);
      line(t.r6, ox, oy, P.c[4], 3.8 + (z - 14) * 3);
    }
    if (z > 12) for (const [t, ox, oy] of T) {
      at(ox, oy);
      line(t.l, ox, oy, P.l, 1.6);
    }
    for (let i = 4; i >= 0; i--) if (z >= RW[i][1]) for (const [t, ox, oy] of T) {
      at(ox, oy);
      line(t[RK[i]], ox, oy, P.c[i], RW[i][0] + (z > 12 ? 2 : 1));
    }
    if (z > 14) for (const [t, ox, oy] of T) {
      at(ox, oy);
      line(t.r6, ox, oy, P.r[4], 2.2 + (z - 14) * 3);
    }
    for (let i = 4; i >= 0; i--) if (z >= RW[i][1] && RW[i][0] > 1.5) for (const [t, ox, oy] of T) {
      at(ox, oy);
      line(t[RK[i]], ox, oy, P.r[i], RW[i][0]);
    }
    at(BS.ox, BS.oy);
    if (z > 8.4 && z < 13.5) {
      g.setLineDash([5 / k, 4 / k]);
      line(BS.c, BS.ox, BS.oy, P.b, 1);
      g.setLineDash([]);
    }
    line(BS.s, BS.ox, BS.oy, P.s, z < 8 ? 1 : 1.6);
    g.setTransform(d, 0, 0, d, 0, 0);
    const X = (x) => (x - x0) * k, Y = (y) => (y - y0) * k;
    if (o.ring) {
      const [a2, b, r] = o.ring;
      g.beginPath();
      g.arc(X(a2), Y(b), r * k, 0, 7);
      g.fillStyle = "rgba(120,120,140,.06)";
      g.fill();
      const dk = /black|neon/.test(S.th) && !wt9();
      g.globalAlpha = dk ? 1 : 0.75;
      g.strokeStyle = P.land;
      g.lineWidth = 4.5;
      g.stroke();
      g.strokeStyle = dk ? "#c3c7d4" : P.t2;
      g.lineWidth = dk ? 1.7 : 1.4;
      g.stroke();
      g.globalAlpha = 1;
    }
    const way = (u, c, w) => {
      g.beginPath();
      for (let i = 0; i < u.length; i += 2) g[i ? "lineTo" : "moveTo"](X(u[i]), Y(u[i + 1]));
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    };
    if (o.mk) o.mk.paint(g, P);
    else if (o.L && z > 11.3) {
      g.globalAlpha = o.sel ? 0.4 : 0.9;
      for (const c of o.L) if (c !== o.sel) way(c.u, P.h, z > 13 ? 6 : 4.5);
      for (const c of o.L) if (c !== o.sel) way(c.u, P.rt, z > 13 ? 3.4 : 2.4);
      g.globalAlpha = 1;
    }
    const BX = (o.box || []).slice(), SPR = [22, 36, 52, 68, 84, 100].flatMap((r) => [-90, 90, 0, 180, -45, 45, -135, 135, -20, 20, 160, 200].map((a2) => [Math.cos(a2 * Math.PI / 180) * r * 1.3, Math.sin(a2 * Math.PI / 180) * r])), txt = (s, x, y, f, c, ic3, pri) => {
      if (x < -40 || x > W + 40 || y < -10 || y > H + 10) return;
      g.font = f;
      const w = g.measureText(s).width, at9 = (u, v2) => [u - w / 2 - 4, v2 - (ic3 ? 18 : 9), u + w / 2 + 4, v2 + 9], no = (b2) => BX.some((q) => q[0] < b2[2] && q[2] > b2[0] && q[1] < b2[3] && q[3] > b2[1]);
      let b = at9(x, y);
      if (no(b)) {
        const z2 = o.mk && !ic3 && (pri ? SPR.filter((d2) => pri === 3 ? Math.abs(d2[0]) < 30 && Math.abs(d2[1]) < 25 : Math.abs(d2[0]) < (pri === 2 ? 72 : 34) && Math.abs(d2[1]) < (pri === 2 ? 46 : 27) && x + d2[0] > PD + w / 2 && x + d2[0] < W - PD - w / 2) : [[0, -22], [0, 22], [w * 0.6, -14], [-w * 0.6, 14], [0, -40], [0, 40]]).find((d2) => !no(at9(x + d2[0], y + d2[1])));
        if (!z2) return;
        x += z2[0];
        y += z2[1];
        b = at9(x, y);
      }
      if (o.vx && (b[0] < o.vx[0] && b[2] > o.vx[0] || b[2] > o.vx[1] && b[0] < o.vx[1])) return;
      BX.push(b);
      if (ic3) {
        g.fillStyle = ic3;
        g.beginPath();
        g.arc(x, y - 13, 3, 0, 7);
        g.fill();
        g.strokeStyle = P.h;
        g.lineWidth = 1.5;
        g.stroke();
      }
      g.lineWidth = 3.6;
      g.strokeStyle = P.h;
      g.strokeText(s, x, y);
      g.fillStyle = c;
      g.fillText(s, x, y);
    };
    g.textAlign = "center";
    g.textBaseline = "middle";
    const FF = '"Noto Sans KR",sans-serif', BK = BS.k;
    if (!o.bare) {
      const nr = (t9) => {
        let h = null, bd = 1e9;
        if (o.me) {
          for (const q of BS.j.t) if ((q[3] || 0) === t9) {
            const d2 = Math.hypot(BS.ox + q[0] * BK - o.me[0], BS.oy + q[1] * BK - o.me[1]);
            if (d2 < bd) {
              bd = d2;
              h = q;
            }
          }
        }
        return h;
      }, n0 = nr(0), n1 = (() => {
        const g9 = o.me && o.me[2] && o.me[2].split(" ").slice(1);
        if (g9 && g9.length) {
          const L = BS.j.t.filter((q) => q[3] === 1 && g9.includes(q[2]));
          if (L.length) return L.reduce((a2, q) => Math.hypot(BS.ox + q[0] * BK - o.me[0], BS.oy + q[1] * BK - o.me[1]) < Math.hypot(BS.ox + a2[0] * BK - o.me[0], BS.oy + a2[1] * BK - o.me[1]) ? q : a2);
        }
        return nr(1);
      })(), S0 = () => BS.j.t.filter((q) => !q[3]).sort((p, q) => (q === n0) - (p === n0)).forEach((q) => {
        const H9 = !document.querySelector("#app.wide") && HALL[q[2]], h = H9 && pj(...H9);
        txt(q[2], X(h ? h[0] : BS.ox + q[0] * BK), Y(h ? h[1] : BS.oy + q[1] * BK), `800 ${z < 7.2 ? 14 : 17}px ${FF}`, P.t, 0, h ? 3 : q === n0);
      }), S1 = () => {
        if (z > (o.vx ? 9.5 : 8.3) && z < 14) BS.j.t.filter((q) => q[3] === 1 && (q === n1 && z > 10.8 || q[4] * BK * k > (z < 9.5 ? 46 : 34))).sort((p, q) => (q === n1) - (p === n1) || q[4] - p[4]).forEach((q) => txt(q[2], X(BS.ox + q[0] * BK), Y(BS.oy + q[1] * BK), `700 ${z > 11 ? 16 : 14}px ${FF}`, z > 11 ? P.t : P.t2, 0, q === n1 && z > 10.8 ? 2 : 0));
      };
      if (z < 9.5) S0();
      S1();
      if (z > 10.8) {
        const ls = [];
        for (const [t, ox, oy] of T) for (const q of t.t) {
          const x = X(ox + q[1]), y = Y(oy + q[2]);
          if (x > -30 && x < W + 30 && y > -10 && y < H + 10) ls.push([q[0], x, y, q[3], q[4]]);
        }
        if (z > 13.2) ls.filter((q) => q[0] === "s").forEach((q) => txt(q[3], q[1], q[2] + 11, `700 13px ${FF}`, P.t, BL()));
        if (z > (o.vx ? 13.6 : 12.2)) ls.filter((q) => q[0] === "d").forEach((q) => txt(q[3], q[1], q[2], `600 14px ${FF}`, P.t2));
        ls.filter((q) => q[0] === "k" && q[4] > (z > 13 ? 150 : z > 12 ? 400 : 700)).sort((p, q) => q[4] - p[4]).forEach((q) => txt("▲ " + q[3], q[1], q[2], `600 13px ${FF}`, P.t2));
      }
    }
    if (o.sel && !o.mk) {
      const u = o.sel.u;
      way(u, "#fff", 11);
      way(u, "#e8301a", 6.5);
      const dot = (i, c) => {
        g.beginPath();
        g.arc(X(u[i]), Y(u[i + 1]), 7.5, 0, 7);
        g.fillStyle = "#fff";
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = c;
        g.stroke();
      };
      dot(0, "#e8301a");
      if (!o.sel.l) dot(u.length - 2, "#1c1046");
    }
    if (o.me && !S.gps8 && !o.nodot) dot9(g, X(o.me[0]), Y(o.me[1]), k);
  }
  /** 내 자리의 파란 점. 기기가 알려 준 자리에만(모르면 안 그린다). 오차가 50m 를 넘으면 그만한 원을 같이 그린다. */
  const dot9 = (g, x, y, k) => {
    const ac = PLC.acc > 50 ? PLC.acc / 1e3 * kmu(HERE[0]) * k : 0;
    g.beginPath();
    g.arc(x, y, Math.max(19, ac), 0, 7);
    g.fillStyle = ac > 19 ? "rgba(47,91,234,.14)" : "rgba(47,91,234,.2)";
    g.fill();
    if (ac > 19) {
      // 어두운 지도에서도 보이게 흰 밑선을 먼저
      for (const [lw, c] of [[4.5, "rgba(255,255,255,.8)"], [2, "rgba(47,91,234,.9)"]]) {
        g.lineWidth = lw;
        g.strokeStyle = c;
        g.stroke();
      }
    }
    g.beginPath();
    g.arc(x, y, 9, 0, 7);
    g.fillStyle = "#2f5bea";
    g.fill();
    g.lineWidth = 3.5;
    g.strokeStyle = "#fff";
    g.stroke();
  };
  const need = (v) => {
    if (!BS || v.z < 10.2) return false;
    const k = 2 ** (v.z - 15);
    for (let i = Math.floor((v.x - v.w / 2 / k) / E); i <= Math.floor((v.x + v.w / 2 / k) / E); i++) for (let j = Math.floor((v.y - v.h / 2 / k) / E); j <= Math.floor((v.y + v.h / 2 / k) / E); j++) if (BS.set.has(i + "_" + j) && !TL[i + "_" + j]) return true;
    return false;
  };
  let CL = null, DD = null;
  const kmu = (la) => U / 40075.017 / Math.cos(la * Math.PI / 180);
  const cu = (c) => {
    if (c.u) return c;
    const u = c.u = new Float64Array(c.p.length * 2), b = [1e12, 1e12, 0, 0];
    c.p.forEach((q, i) => {
      const [x, y] = pj(q[0], q[1]);
      u[2 * i] = x;
      u[2 * i + 1] = y;
      b[0] = Math.min(b[0], x);
      b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x);
      b[3] = Math.max(b[3], y);
    });
    c.b = b;
    c.cx = (b[0] + b[2]) / 2;
    c.cy = (b[1] + b[3]) / 2;
    return c;
  };
  const strip = (c) => {
    if (!c.l || c.k === "운동장" || c.hs) return;
    const q = c.p, n = q.length, a2 = q.map((v) => [v[0] * 111.2, v[1] * 111.32 * Math.cos(q[0][0] * Math.PI / 180)]), S2 = [0];
    let A2 = 0;
    for (let i = 0; i < n; i++) {
      const u = a2[i], v = a2[(i + 1) % n];
      A2 += (u[0] - a2[0][0]) * (v[1] - a2[0][1]) - (v[0] - a2[0][0]) * (u[1] - a2[0][1]);
      S2.push(S2[i] + Math.hypot(u[0] - v[0], u[1] - v[1]));
    }
    const P = S2[n], w = Math.abs(A2) / P;
    if (P < 1 || w > 0.08 || P / 2 / w < 18) return;
    let bd = 0, z = null;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(a2[i][0] - a2[j][0], a2[i][1] - a2[j][1]), t = (S2[j] - S2[i]) / P;
      if (d > bd && t > 0.35 && t < 0.65) {
        bd = d;
        z = [i, j];
      }
    }
    if (!z) return;
    c.hs = [S2[z[0]] / P, S2[z[1]] / P];
    c.p = q.slice(z[0], z[1] + 1);
    Object.defineProperty(c, "l", { get: () => false, set() {
    }, enumerable: true, configurable: true });
    c.km = +(c.km / 2).toFixed(2);
    delete c.u;
  };
  const courses = async () => {
    if (CL) return CL;
    const [J, mv] = await Promise.all(["data/m90/c.json", window.__UI?.data.mv].map((u) => u ? fetch(u).then((r) => r.json()) : {})), by = new Map(COURSES.map((c) => [c.i, c]));
    CL = J.map(([i, n, k, s, ct, km, l, t, z, nw]) => {
      const m = mv[i]; // 자리가 틀려 옮긴 곳(571): 선, 길이는 지금 것으로, 옛 선에서 잰 화장실과 조명은 뺀다
      if (m) [, km, l] = m, t &= ~6, nw = 1;
      n = /^(이름 없는 트랙|육상 트랙)$/.test(n) ? (ct || s) + " 트랙" : n === "근린공원" ? (ct || s) + " " + n : n.replace(/^\[([^\]]+)\]\s*/, "$1 ");
      const f = m ? [] : dec(z), p = m ? m[3].slice() : [];
      for (let q = 0; q < f.length; q += 2) p.push([33 + f[q] / 2e4, 124 + f[q + 1] / 2e4]);
      let c = by.get(i);
      if (!c) {
        c = { i, n, k, nw, c: ct, km, l: !!l, p, far: 1, wc: t >> 2 & 1, lt: t >> 1 & 1, wt: 0 };
        COURSES.push(c);
      } else if (nw) {
        Object.assign(c, { nw, km, l: !!l, p, a: 0, g: 0 });
        delete c.u;
        delete c.b;
      }
      c.a = c.a || p.reduce((v, q) => v + q[0], 0) / p.length;
      c.g = c.g || p.reduce((v, q) => v + q[1], 0) / p.length;
      if (c.lt) t |= 2;
      if (c.wc) t |= 4;
      c.s9 = s;
      c.t9 = t;
      if (m) c.mv = m[0];
      if (c.n[0] === "[") c.n = n;
      strip(c);
      return cu(c);
    });
    return CL;
  };
  const dongs = async () => DD || (DD = await fetch("data/m90/d.json").then((r) => r.json()));
  return { U, pj, load, draw, dot: dot9, need, courses, dongs, cu, kmu, get bs() {
    return BS;
  }, get cl() {
    return CL;
  }, get dd() {
    return DD;
  }, on: (f) => cb = f };
})();
(() => {
  const R5 = () => window.RC5 && !document.querySelector("#app.wide") ? window.RC5 : null;
  Object.assign(IC, { d3lk: "M7 10V7a5 5 0 0 1 10 0v3M5 10h14v10H5z", gw: "M3 8c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0", gp: "M12 2.500l5 6.500h-3l4.500 6h-13L10 9H7zM12 15v6", gt: "M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6zM9 10h6a2 2 0 0 1 0 4H9a2 2 0 0 1 0-4z", gm: "M2 19L9 7l4 6 2-3 7 9z", gf: "M3 16h18M6 12h4M14 12h4", wc: "M7 4.500h.01M4.500 8.500h5L10 14H8.500v6h-3v-6H4zM17 4.500h.01M14.500 8.500h5v6h-1v5.500h-3v-5.500h-1z", rul: "M2.500 8h19v8h-19zM7 8v3.500M12 8v4.500M17 8v3.500", lamp: "M12 3v2M12 21V11M8 11h8l-1.500-5h-5zM8 21h8", link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1" });
  const ph = () => !(window.WIDE && WIDE.on), wv = (c) => c.t9 & 8, sea9 = (c) => c.k === "해변" || c.t9 & 8 && /해수욕|해변|해안|바다|포구|갯벌/.test(c.n), FX = [["w", "gw", "강변", (c) => c.t9 & 8 && !sea9(c) && c.k !== "운동장"], ["p", "gp", "공원", (c) => c.t9 & 16], ["t", "gt", "트랙", (c) => CG(c.k) === "t"], ["m", "gm", "트레일", (c) => CG(c.k) === "m"], ["b", "gw", "해안", sea9], ["f", "gf", "평지", (c) => c.t9 & 1], ["n", "lamp", "야간 조명", (c) => c.t9 & 2], ["wc", "wc", "화장실", (c) => c.t9 & 4]], FM = Object.fromEntries(FX.map((f) => [f[0], f])), LEN = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 99], kg = (c) => CG(c.k) === "w" ? "gw" : CG(c.k) === "p" ? "gp" : CG(c.k) === "t" ? "gt" : "gm", ln = (v) => v === 99 ? "20km 넘게" : v + "km";
  const M = { x: 0, y: 0, z: 0, w: 0, h: 0 }, Q = { course: { w: "r5", fx: [], lo: 0, hi: 11, s: 0, sel: null, only: null }, race: { w: innerWidth < 768 ? "all" : "gr", mo: "all", f: "all", op: 0, s: 0, sel: null, only: null } }, q = () => Q[FT.t === "race" ? "race" : "course"], isR = () => FT.t === "race";
  let sv = {};
  const NB = { 서울: ["경기", "인천"], 경기: ["서울", "인천", "강원", "충북", "충남"], 인천: ["서울", "경기"], 강원: ["경기", "충북", "경북"], 대전: ["세종", "충남", "충북"], 세종: ["대전", "충남", "충북"], 충북: ["경기", "강원", "충남", "대전", "세종", "경북"], 충남: ["대전", "세종", "경기", "충북", "전북"], 부산: ["경남", "울산"], 대구: ["경북", "경남"], 울산: ["부산", "경남", "경북"], 경북: ["대구", "울산", "경남", "강원", "충북"], 경남: ["부산", "울산", "대구", "경북", "전남"], 광주: ["전남", "전북"], 전북: ["전남", "광주", "충남"], 전남: ["광주", "전북", "경남"], 제주: [] }, GP = { 서울: ["서울", "경기"], 경기: ["서울", "경기"], 인천: ["인천", "경기"], 부산: ["부산", "경남"], 경남: ["부산", "경남"], 대구: ["대구", "경북"], 경북: ["대구", "경북"], 광주: ["광주", "전남"], 전남: ["광주", "전남"], 대전: ["대전", "충남"], 충남: ["대전", "충남"], 세종: ["세종", "대전"], 충북: ["충북", "대전"], 울산: ["울산", "부산"], 강원: ["강원", "경기"], 전북: ["전북", "전남"] };
  const wa = (n) => (n.charCodeAt(n.length - 1) - 44032) % 28 ? "과" : "와", sd0 = () => S.sd || "서울";
  const GU7 = { 검단구: ["서구", "당하동"], 서해구: ["서구", "연희동"], 영종구: ["중구", "운서동"], 제물포구: ["중구|동구", "송현동"] };
  const pos = (n, g = plg()) => {
    const D = M9.dd, b = M9.bs;
    if (!D || !b) return null;
    const X = Object.keys(b.j.x), nn = (x2) => x2.replace(/제?\d+([,.·]\d+)*(?=[동가])/, "").replace(/[,.·]/g, ""), sp = (t) => t.replace(/ /g, ""), R2 = (d2) => sp(X[d2[1]].slice(X[d2[1]].indexOf(" ") + 1)), inG = (d2, g2) => !g2 || (GU7[g2] ? GU7[g2][0].split("|") : [g2]).some((q3) => R2(d2) === q3 || /시$/.test(q3) && R2(d2).startsWith(q3)), sd = (d2) => X[d2[1]].startsWith(sd0() + " "), o = (d2) => d2 ? { x: b.ox + d2[2] * b.k, y: b.oy + d2[3] * b.k, g: X[d2[1]] } : null, F = (n2, ok) => D.find((d2) => d2[0] === n2 && ok(d2)) || D.find((d2) => nn(d2[0]) === nn(n2) && ok(d2));
    let d = F(n, (d2) => sd(d2) && inG(d2, g)) || g && F(n, (d2) => inG(d2, g));
    if (d) return o(d);
    const m = sp(n.replace(sd0() + " ", "")), q2 = GU7[g || m];
    if (q2) return o(F(q2[1], (d2) => sd(d2) && inG(d2, g || m)));
    const G = D.filter((d2) => sd(d2) && (g ? inG(d2, g) : inG(d2, m) || /구$/.test(m) && R2(d2).endsWith("시" + m)));
    if (!G.length) return null;
    const x = G.reduce((a2, d2) => a2 + d2[2], 0) / G.length, y = G.reduce((a2, d2) => a2 + d2[3], 0) / G.length;
    return o(G.reduce((a2, d2) => Math.hypot(d2[2] - x, d2[3] - y) < Math.hypot(a2[2] - x, a2[3] - y) ? d2 : a2));
  };
  let ME9 = null;
  const me = () => {
    const n = place();
    const gu = plg();
    const hk = PLC.on ? HERE.join() : "";
    if (ME9 && ME9.n === n && ME9.sd === sd0() && ME9.gu === gu && ME9.hk === hk) return ME9;
    if (PLC.on) {
      const [x, y] = M9.pj(...HERE);
      const X = M9.bs ? M9.bs.j.x : {}, k = `${sd0()} ${(PLC.gu || "").replace(/\s/g, "")}`;
      const m = { n, gu, hk, sd: sd0(), x, y, g: X[k] ? k : null };
      if (M9.bs) ME9 = m;
      return m;
    }
    const p = pos(n === "여의도동" ? "여의동" : n);
    if (p) return ME9 = { n, gu, hk, sd: sd0(), ...p };
    const b = M9.bs && M9.bs.j.y[sd0()], B = M9.bs;
    return b ? { n, sd: sd0(), x: B.ox + (b[0] + b[2]) / 2 * B.k, y: B.oy + (b[1] + b[3]) / 2 * B.k, g: null } : null;
  };
  const LAT = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / M9.U))) * 180 / Math.PI, kmd = (x, y, p) => Math.hypot(x - p.x, y - p.y) / M9.kmu(LAT(p.y)), kmn9 = (c, p) => {
    if (c.u9) return kmd(...c.u9, p);
    const h = c.n9;
    if (h && h[0] === p.x && h[1] === p.y) return h[2];
    const u = M9.cu(c).u, m = u.length;
    let b = 1e18;
    for (let i = 0; i < m; i += 2) {
      const j = i + 2 < m ? i + 2 : c.l ? 0 : i, x = u[i], y = u[i + 1], a2 = u[j] - x, e = u[j + 1] - y, l = a2 * a2 + e * e, t = l ? Math.max(0, Math.min(1, ((p.x - x) * a2 + (p.y - y) * e) / l)) : 0, d = (x + a2 * t - p.x) ** 2 + (y + e * t - p.y) ** 2;
      if (d < b) b = d;
    }
    c.n9 = [p.x, p.y, Math.sqrt(b) / M9.kmu(LAT(p.y))];
    return c.n9[2];
  };
  const WL = () => {
    const s = sd0(), p = me(), g = GP[s];
    return [["r5", (S.gps8 ? place() + "에서" : "여기서") + " 5km"], ["r10", (S.gps8 ? place() + "에서" : "여기서") + " 10km"], ...p && p.g && s !== "세종" ? [["gu", p.g.split(" ").slice(1).join(" ").replace(/시(?=.+구$)/, "시 ")]] : [], ["sd:" + s, s], ...g ? [["gr", g[0] + wa(g[0]) + " " + g[1]]] : [], ...NB[s].map((n) => ["sd:" + n, n]), ["all", "전국"]];
  };
  const bb = (w) => {
    const b = M9.bs, j = b.j, U = (L) => L.reduce((a2, c) => [Math.min(a2[0], c[0]), Math.min(a2[1], c[1]), Math.max(a2[2], c[2]), Math.max(a2[3], c[3])]), A2 = (c) => [b.ox + c[0] * b.k, b.oy + c[1] * b.k, b.ox + c[2] * b.k, b.oy + c[3] * b.k], p = me();
    if (w === "r5" || w === "r10") {
      const r = (w === "r5" ? !document.querySelector("#app.wide") && FT.t === "course" ? 7 : 5 : 10) * M9.kmu(LAT(p.y));
      return [p.x - r, p.y - r, p.x + r, p.y + r];
    }
    if (w === "gu") return A2(j.x[p.g]);
    if (w === "gr") {
      if (pn() && isR()) {
        const D = RL9().map((c) => kmd(...XY(c), p)).sort((a2, b2) => a2 - b2), r = Math.max(15, Math.min(100, D[7] || 100), D[0] || 0) * M9.kmu(LAT(p.y)) * 1.08;
        return [p.x - r, p.y - r, p.x + r, p.y + r];
      }
      return A2(U((GP[sd0()] || [sd0()]).map((k) => j.y[k])));
    }
    if (w === "all") return A2(U(Object.values(j.y)));
    if (w.startsWith("sd:")) {
      if (w.includes(",")) return A2(U(w.slice(3).split(",").map((k) => j.y[k])));
      const n = w.slice(3), K = /^(부산|대구|인천|광주|대전|울산)$/.test(n) && !document.querySelector("#app.wide") ? Object.keys(j.x).filter((k) => k.startsWith(n + " ") && k.endsWith("구")) : [];
      return A2(K.length ? U(K.map((k) => j.x[k])) : j.y[n]);
    }
    if (w.startsWith("g:")) return A2(j.x[w.slice(2)]);
  };
  const E = (i) => document.getElementById(i), SH = { lo: 76 }, top9 = () => {
    if (R5()) return R5().top();
    const e = E("mxrs");
    return e ? e.offsetTop + e.offsetHeight + 6 : 200;
  }, BB = () => {
    return BAR9.get();
  }, shh = () => R5() ? E("r5b") ? E("r5b").offsetHeight : 76 : q().sel != null && E("mxc") ? E("mxc").offsetHeight + 12 : q().s === 0 ? SH.lo : Math.round(M.h * 0.44), box = (lo) => {
    const t = top9(), b = M.h - BB() - (R5() ? shh() : lo ? SH.lo : q().s === 2 ? Math.round(M.h * 0.44) : shh()) - 6;
    return [8, t, M.w - 8, Math.max(t + 90, b)];
  };
  const kk = () => 2 ** (M.z - 15), ub = () => {
    const [a2, t, c, b] = box(), k = kk();
    return [M.x + (a2 - M.w / 2) / k, M.y + (t - M.h / 2) / k, M.x + (c - M.w / 2) / k, M.y + (b - M.h / 2) / k];
  };
  const clampv = () => {
    M.z = Math.max(5.6, Math.min(17, M.z));
    const b = M9.bs;
    if (!b) return;
    const B2 = bb("all"), c1 = M9.pj(33, 124.5), c2 = M9.pj(38.7, 131.95), p = 0.12 * (B2[2] - B2[0]);
    // 울릉도, 독도, 백령도까지: 코스가 없는 섬이어도 내 자리로 갈 수 있게
    const A2 = [Math.min(B2[0], c1[0]), Math.min(B2[1], c1[1], c2[1]), Math.max(B2[2], c2[0]), Math.max(B2[3], c1[1], c2[1])];
    M.x = Math.max(A2[0] - p, Math.min(A2[2] + p, M.x));
    M.y = Math.max(A2[1] - p, Math.min(A2[3] + p, M.y));
  };
  const fitv = (b, pad = 26, mx = 16, lo = 0, mn = 0) => {
    const [a2, t, c0, d] = box(lo), c = R5() ? c0 : c0 - 52, _ = d - t < 160 && (pad = Math.min(pad, 8)), z = Math.max(mn, Math.min(mx, 15 + Math.log2(Math.min((c - a2 - 2 * pad) / Math.max(1, b[2] - b[0]), (d - t - 2 * pad) / Math.max(1, b[3] - b[1]))))), k = 2 ** (z - 15);
    return { x: (b[0] + b[2]) / 2 + (M.w / 2 - (a2 + c) / 2) / k, y: (b[1] + b[3]) / 2 + (M.h / 2 - (t + d) / 2) / k, z };
  };
  const PD2 = 130;
  let Dn = { x: 0, y: 0, z: 0 }, rq = 0, idle = 0, last = 0, drag = 0;
  const place9 = () => {
    const l = E("mxl");
    if (!l) return;
    const s = 2 ** (M.z - Dn.z), k = kk();
    l.style.transform = `translate3d(${((Dn.x - M.x) * k).toFixed(2)}px,${((Dn.y - M.y) * k).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
    l.style.setProperty("--iv", (1 / s).toFixed(4));
  };
  const render = () => {
    rq = 0;
    const cv = E("mxv");
    if (!cv || !M.w) return;
    Dn = { x: M.x, y: M.y, z: M.z };
    const s = q(), p = me(), W = M.w + 2 * PD2, H = M.h + 2 * PD2, k = kk();
    const P = pins(W, H);
    M9.draw(cv, { x: M.x, y: M.y, z: M.z, w: W, h: H }, { sel: !isR() && s.sel != null ? COURSES[s.sel] : null, L: isR() ? null : M.z > 11.3 ? FL().filter((c) => c.b[2] > M.x - W / 2 / k && c.b[0] < M.x + W / 2 / k && c.b[3] > M.y - H / 2 / k && c.b[1] < M.y + H / 2 / k) : null, mk: P.mk, vx: R5() ? [PD2, W - PD2] : 0, P: R5() ? R5().pal() : P.mk && window.MK99 && MK99.st === "da" ? "black" : 0, me: p && !(R5() && (p.y - M.y) * k + M.h / 2 < top9() + 8) && [p.x, p.y, p.g], ring: !R5() && p && !isR() && (s.w === "r5" || s.w === "r10") ? [p.x, p.y, (s.w === "r5" ? 5 : 10) * M9.kmu(LAT(p.y))] : null, box: P });
    place9();
    last = performance.now();
    cnt();
  };
  const ask = () => {
    if (!rq) rq = requestAnimationFrame(render);
  }, mv = () => {
    place9();
    const k = kk(), dz = Math.abs(M.z - Dn.z), d = Math.max(Math.abs(M.x - Dn.x), Math.abs(M.y - Dn.y)) * k;
    if (d > PD2 * 0.7 || dz > 0.35 && performance.now() - last > 140) ask();
    clearTimeout(idle);
    idle = setTimeout(ask, 90);
  };
  let an = 0;
  const fly = (t, ms = 420) => {
    cancelAnimationFrame(an);
    if (ms > 300) window.FLZ = t.z;
    const o = { x: M.x, y: M.y, z: M.z };
    const T = { ...t };
    const k = 2 ** (Math.min(o.z, t.z) - 15), far = Math.hypot(t.x - o.x, t.y - o.y) * k > M.w * 2.5 || Math.abs(t.z - o.z) > 4;
    if (far || matchMedia("(prefers-reduced-motion:reduce)").matches || !M.w) {
      Object.assign(M, T);
      clampv();
      render();
      const l = E("mxl");
      l && l.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260 });
      return;
    }
    const t0 = performance.now(), st = (n) => {
      const f = Math.max(0, Math.min(1, (n - t0) / ms)), e = 1 - (1 - f) ** 3, z = o.z + (t.z - o.z) * e, a2 = 2 ** (o.z - z), A2 = 2 ** (o.z - t.z), r = Math.abs(1 - A2) < 1e-3 ? e : (1 - a2) / (1 - A2);
      M.z = z;
      M.x = o.x + (t.x - o.x) * r;
      M.y = o.y + (t.y - o.y) * r;
      if (f < 1) {
        place9();
        if (performance.now() - last > 200) ask();
        an = requestAnimationFrame(st);
      } else {
        Object.assign(M, T);
        clampv();
        render();
      }
    };
    an = requestAnimationFrame(st);
  };
  const rkm9 = (c) => c.l ? c.km : +(c.km * 2).toFixed(1);
  let fk = "", fl = [];
  const okc = (c, s, no) => s.fx.every((f) => f === no || FM[f][3](c)) && (no === "len" || rkm9(c) >= LEN[s.lo] - (s.lo ? 0 : 9) && (s.hi === 11 || rkm9(c) <= LEN[s.hi])), FL = () => {
    const s = Q.course, k = s.fx + "|" + s.lo + "|" + s.hi + "|" + (M9.cl ? 1 : 0);
    if (k !== fk) {
      fk = k;
      fl = (M9.cl || []).filter((c) => okc(c, s));
      ck = {};
    }
    return fl;
  };
  let rk = "", rn = -1, rl = [];
  const RI = () => {
    if (RACES[0] && !RACES[0].u9) RACES.forEach((x) => {
      const p = rxy(x);
      x.u9 = p ? M9.pj(p[0], p[1]) : [0, 0];
    });
    return RL();
  }, okr = (x, s, no) => !(x.nd > 1) && (no === "mo" || s.mo === "all" || x.d.slice(0, 7) === s.mo) && (no === "f" || RKF[s.f](x)) && (no === "op" || !s.op || rst(x)[0] === "open"), RL9 = () => {
    const s = Q.race, k = s.mo + s.f + s.op + RACES.length;
    if (k !== rk || rn !== RACES.length) {
      rk = k;
      rn = RACES.length;
      rl = RI().filter((x) => okr(x, s) && x.u9[0]);
      ck = {};
    }
    return rl;
  };
  const pn = () => !document.querySelector("#app.wide") && window.RG7;
  const its = () => isR() ? RL9() : FL(), XY = (c) => c.u9 || [c.cx, c.cy], vis = (L) => {
    if (!M9.bs) return [];
    const R2 = isR(), sd = (c) => R2 ? rsd(c) : c.s9, w = R2 && pn() && q().s ? RG7.w() === "me" ? "all" : RG7.w() : q().w;
    if (w && M9.bs) {
      const p = me();
      if (w === "all") return L;
      if (w === "r5" || w === "r10") return L.filter((c) => kmd(...XY(c), p) <= (w === "r5" ? 5 : 10));
      if (w === "gr") return pn() ? RG7.near(L, (c) => kmd(...XY(c), p)) : L.filter((c) => (GP[sd0()] || [sd0()]).includes(sd(c)));
      if (w.startsWith("sd:")) return ((K5) => L.filter((c) => K5.includes(sd(c))))(w.slice(3).split(","));
      const g = w === "gu" ? p.g : w.slice(2);
      return L.filter((c) => sd(c) + " " + c.c === g || g.startsWith(sd(c) + " " + c.c + (/시$/.test(c.c) ? "" : " ")));
    }
    const b = ub(), mx_ = (b[0] + b[2]) / 2, my_ = (b[1] + b[3]) / 2, far = 8 * M9.kmu(37), V = L.filter((c) => {
      const [x, y] = XY(c);
      if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return 1;
      if (R2 || !c.p || x < b[0] - far || x > b[2] + far || y < b[1] - far || y > b[3] + far) return 0;
      for (let q2 = 0; q2 < c.p.length; q2 += 2) {
        const v = M9.pj(c.p[q2][0], c.p[q2][1]);
        if (v[0] >= b[0] && v[0] <= b[2] && v[1] >= b[1] && v[1] <= b[3]) return 1;
      }
      return 0;
    });
    if (!V.length && !R2 && L.length) {
      const N = L.slice().sort((p, q2) => Math.hypot(p.cx - mx_, p.cy - my_) - Math.hypot(q2.cx - mx_, q2.cy - my_)).slice(0, 3);
      N.nr = 1;
      return N;
    }
    return V;
  };
  const SO = { 서울: [112, 40], 강원: [186, 48], 인천: [62, 76], 경기: [134, 78], 충남: [58, 114], 세종: [124, 116], 충북: [190, 114], 대전: [122, 152], 경북: [202, 150], 전북: [96, 188], 대구: [182, 186], 광주: [78, 224], 경남: [150, 224], 울산: [222, 222], 전남: [90, 260], 부산: [196, 260], 제주: [96, 312] };
  let ck = {};
  const clus = () => {
    if (!M9.bs) return [];
    its();
    const lw = M.z < 6.9, z = lw ? 6 : Math.floor(M.z * 2) / 2, id = (isR() ? "r" : "c") + (lw ? "s" : z);
    if (ck[id]) return ck[id];
    if (lw) {
      const b = M9.bs, O = {};
      for (const c of its()) {
        const n = isR() ? rsd(c) : c.s9;
        (O[n] = O[n] || []).push(c);
      }
      return ck[id] = Object.entries(O).filter(([n]) => SO[n]).map(([n, L], i) => {
        const t = b.j.t.find((t2) => t2[2] === n);
        return { n, i, L, x: b.ox + t[0] * b.k, y: b.oy + t[1] * b.k, dx: SO[n][0] - t[0] / 32, dy: SO[n][1] - t[1] / 32 };
      });
    }
    const k = 2 ** (z - 15), R2 = 72 / k, RY = 46 / k, G = /* @__PURE__ */ new Map(), o = [];
    for (const c of its()) {
      const [x, y] = XY(c), i = Math.floor(x / R2), j = Math.floor(y / RY), g = G.get(i * 1e6 + j);
      g ? (g.L.push(c), g.x += x, g.y += y) : G.set(i * 1e6 + j, { L: [c], x, y });
    }
    const A2 = [...G.values()].map((g) => ({ L: g.L, x: g.x / g.L.length, y: g.y / g.L.length })).sort((p, q2) => q2.L.length - p.L.length), H = /* @__PURE__ */ new Map();
    for (const g of A2) {
      const i = Math.floor(g.x / R2), j = Math.floor(g.y / RY);
      let t = null;
      for (let a2 = -1; a2 < 2 && !t; a2++) for (let b = -1; b < 2 && !t; b++) for (const h of H.get((i + a2) * 1e6 + j + b) || []) if (Math.abs(h.x - g.x) < (h.L.length > 1 && g.L.length > 1 ? 52 / k : R2 * 0.94) && Math.abs(h.y - g.y) < (h.L.length > 1 && g.L.length > 1 ? 50 / k : RY * 0.94)) {
        t = h;
        break;
      }
      if (t) {
        t.L.push(...g.L);
      } else {
        o.push(g);
        const n = i * 1e6 + j;
        (H.get(n) || H.set(n, []).get(n)).push(g);
      }
    }
    o.forEach((g, i) => g.i = i);
    return ck[id] = o;
  };
  const tkm9 = () => {
    const x = (Plan.d[TODAY] || []).find((x2) => x2.k === "run" && !x2.done && !x2.sk);
    return x ? x.kf || x.km || Math.round(x.m * 60 / pc("e")[0] * 2) / 2 : 0;
  };
  const hl9 = (x) => !!x && (x.g === "h" || /언덕|오르막|오르내리/.test((x.n || "") + (x.id || ""))), hlT = () => hl9((Plan.d[TODAY] || []).find((x) => x.k === "run" && !x.done && !x.sk));
  const avo9 = () => {
    const e = E("mxu");
    if (!e || e.classList.contains("hid") || !e.offsetHeight) return [];
    const b = PD2 + M.h - (parseFloat(e.style.bottom) || 0);
    return [[PD2 + e.offsetLeft - 11, b - e.offsetHeight - 9, PD2 + M.w, b + 7]];
  };
  const mks = (W, H) => {
    const k = kk(), s = q(), R2 = isR(), p = me(), [a_, t, c, b] = box(), b92 = M9.bs, far = M.z < 10.3, XY9 = R2 ? ((c2) => c2.u9) : ((c2) => [c2.cx, c2.cy]), id = "mk" + (R2 ? "r" : "c") + M.z.toFixed(1) + (s.w || "");
    if (!b92 || !R2 && !M9.cl) return null;
    const VS = s.w && s.w !== "all" ? new Set(vis(its())) : null, ok = VS ? (c2) => VS.has(c2) : null, rg = s.w === "r5" ? 5 : s.w === "r10" ? 10 : 0, L = R2 && ok ? its().filter(ok) : its(), G = R2 || far ? ck[id] || (ck[id] = R2 ? MK99.pack(L, k) : MK99.group(L, k, XY9, 108, 54)) : null;
    const nm = M.z > 8.3 && M.z < 14 ? b92.j.t.filter((q2) => q2[3] === 1 && q2[4] * b92.k * k > (M.z < 9.5 ? 46 : 34)).map((q2) => {
      const x = (b92.ox + q2[0] * b92.k - M.x) * k + W / 2, y = (b92.oy + q2[1] * b92.k - M.y) * k + H / 2, w = q2[2].length * 8 + 4;
      return [x - w, y - 9, x + w, y + 9, p && p.g && p.g.split(" ").slice(1).includes(q2[2]) ? 1 : 0];
    }) : [];
    if (M.z < 6.9 && !(s.w || "").startsWith("sd:")) return MK99.scene({ vx: [PD2, W - PD2], R: R2, L, x: M.x, y: M.y, z: M.z, W, H, inner: [a_ + PD2, t + PD2, c + PD2, b + PD2], me: p, sd: (c2) => R2 ? rsd(c2) : c2.s9, at: (n) => {
      const t2 = b92.j.t.find((t3) => t3[2] === n);
      return t2 && [b92.ox + t2[0] * b92.k, b92.oy + t2[1] * b92.k];
    }, avoid: avo9() });
    return MK99.scene({ vx: [PD2, W - PD2], R: R2, L, G, x: M.x, y: M.y, z: M.z, W, H, inner: [a_ + PD2, t + PD2, c + PD2, b + PD2], me: p, kmd: p ? (c2) => kmn9(c2, p) : () => 3, T: tkm9(), hl: hlT(), n0: (() => {
      if (!p) return null;
      let h = null, bd = 1e18;
      for (const t2 of b92.j.t) if (!t2[3]) {
        const x = b92.ox + t2[0] * b92.k, y = b92.oy + t2[1] * b92.k, d = Math.hypot(x - p.x, y - p.y);
        if (d < bd) {
          bd = d;
          h = [x, y];
        }
      }
      return h;
    })(), ok, ring: p && !R2 ? rg : 0, rk: p ? rg * M9.kmu(LAT(p.y)) : 0, sel: s.sel != null ? R2 ? RACES[s.sel] : M9.cu(COURSES[s.sel]) : null, names: nm, avoid: avo9() });
  };
  let PN = [];
  function pins(W, H) {
    const e = E("mxp");
    if (!e) return [];
    if (R5()) {
      const s2 = q(), m = R5().pins({ R: isR(), L: M9.bs && (isR() || M9.cl) ? s2.only || vis(its()) : [], key: (isR() ? rk : fk) + "|" + (s2.w || "") + "|" + (s2.only ? s2.only.length : ""), x: M.x, y: M.y, k: kk(), z: M.z, W, H, PD: PD2, top: PD2 + top9(), bot: H - PD2 - BB() - shh(), sel: s2.sel, me: me(), kmd: kmn9, XY, T: tkm9(), hl: hlT() });
      PN = m.G;
      e.innerHTML = m.html;
      m.B.mk = m;
      return m.B;
    }
    if (window.MK99) {
      const m = mks(W, H);
      if (!m) {
        e.innerHTML = "";
        return [];
      }
      PN = m.G;
      e.innerHTML = m.html;
      m.B.mk = m;
      return m.B;
    }
    const k = kk(), s = q(), B = [];
    PN = clus();
    let h = "";
    const R2 = isR();
    for (const g of PN) {
      const x = (g.x - M.x) * k + W / 2 + (g.dx || 0), y = (g.y - M.y) * k + H / 2 + (g.dy || 0);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const n = g.L.length;
      if (g.n) {
        h += `<button class="mxd9" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${a("mxw", "sd:" + g.n)} aria-label="${g.n} ${n}개"><span>${g.n}<b class="n">${n}</b></span></button>`;
        B.push([x - 34, y - 17, x + 34, y + 17]);
        continue;
      }
      if (!R2 && s.sel != null && n === 1 && COURSES[s.sel] === g.L[0]) continue;
      if (n > 1) {
        const r = n > 99 ? 25 : n > 9 ? 22 : 19;
        h += `<button class="mxn ${R2 ? "rc" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--r9:${r}px" ${a("mxg", g.i)} aria-label="${R2 ? "대회" : "코스"} ${n}개, 넓혀 보기"><b class="n">${n}</b></button>`;
        B.push([x - r, y - r, x + r, y + r]);
      } else {
        const c = g.L[0], l = R2 ? c.d.slice(5).replace(/^0/, "").replace("-0", "/").replace("-", "/") : rkm9(c) + "km";
        h += `<button class="mxk ${R2 ? "rc" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${a("mxo", R2 ? RACES.indexOf(c) : COURSES.indexOf(c))} aria-label="${esc(c.n)} ${l}"><span>${ic(R2 ? "flag" : kg(c), 17)}<b>${l}</b></span></button>`;
        B.push([x - 36, y - 40, x + 36, y]);
      }
    }
    e.innerHTML = h;
    return B;
  }
  let VL = [], shn = 40;
  const cnt = () => {
    if (R5()) {
      VL = q().only || vis(its());
      return R5().ui();
    }
    const t = E("mxh");
    if (!t) return;
    const s = q(), R2 = isR();
    VL = s.only || vis(its());
    const n = VL.length;
    t.innerHTML = !(R2 || M9.cl) ? "<b>코스를 불러와요</b>" : n ? `<b>${s.only ? "이 자리 " : ""}${R2 ? "대회" : "코스"} <span>${n.toLocaleString()}</span>개</b>` : zero();
    if (s.s) list();
    else E("mxi").innerHTML = "";
  };
  const zero = () => {
    const s = q(), R2 = isR(), b = R2 ? [["mo", "날짜", s.mo !== "all"], ["f", pn() ? "종목" : "거리", s.f !== "all"], ["op", "접수 중", s.op]] : [...s.fx.map((f) => [f, FM[f][2], 1]), ["len", "길이", s.lo > 0 || s.hi < 11]];
    let m = [0];
    const A2 = R2 ? RI().filter((x) => x.u9[0]) : M9.cl;
    b.filter((z) => z[2]).forEach(([f, n]) => {
      const c = vis(A2.filter((x) => R2 ? okr(x, s, f) : okc(x, s, f))).length;
      if (c > m[0]) m = [c, f, n];
    });
    return m[0] ? `<b>${R2 ? "대회" : "코스"} <span>0</span>개</b><button class="mxz" ${a("mxf", m[1], 1)}>${m[2]}${josa(m[2])} 빼면 ${m[0]}개</button>` : its().length ? `<b>${R2 ? "대회" : "코스"} <span>0</span>개</b><button class="mxz" ${a("mxw", "near")}>가장 가까운 곳으로</button>` : `<b>${R2 ? "대회" : "코스"} <span>0</span>개</b><button class="mxz" ${a("mxf", "", 1)}>초기화</button>`;
  }, josa = (n) => (n.charCodeAt(n.length - 1) - 44032) % 28 ? "을" : "를";
  const shp = (c, w = 76, h = 76, p = 12) => {
    cu9(c);
    const u = c.u, b = c.b, k = Math.min((w - 2 * p) / Math.max(30, b[2] - b[0]), (h - 2 * p) / Math.max(30, b[3] - b[1])), st = Math.max(1, Math.floor(u.length / 2 / 70)), o = [];
    for (let i = 0; i < u.length; i += 2 * st) o.push(((u[i] - c.cx) * k + w / 2).toFixed(1) + " " + ((u[i + 1] - c.cy) * k + h / 2).toFixed(1));
    o.push(((u.at(-2) - c.cx) * k + w / 2).toFixed(1) + " " + ((u.at(-1) - c.cy) * k + h / 2).toFixed(1));
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="mxs9 ${CG(c.k)}" aria-hidden="true"><path d="M${o.join("L")}${c.l ? "Z" : ""}"/>${CG(c.k) === "t" ? `<path class="i" d="M${o.join("L")}Z"/>` : ""}</svg>`;
  }, cu9 = (c) => M9.cu(c), cph = (c) => c.ph ? `<img src="${c.ph}" alt="" loading="lazy">` : "";
  const far9 = (c) => {
    const p = me();
    if (!p) return "";
    const d = kmn9(c, p);
    return d < 100 ? d < 0.1 ? "현재 위치" : d < 10 ? +d.toFixed(1) + "km" : Math.round(d) + "km" : "";
  }, fac = (c) => [c.t9 & 1 && "평지", c.t9 & 2 && "야간 조명", c.t9 & 4 && "화장실"].filter(Boolean), crow = (c) => `<button class="mxr" ${a("mxo", COURSES.indexOf(c))}><span class="mxm">${cph(c) || shp(c)}</span><span class="f1"><b class="mxl2">${c.n}</b><small>${[c.k, c.c, far9(c)].filter(Boolean).join(", ")}</small>${`<small class="fa">${[c.l ? "한 바퀴" : "왕복", ...fac(c)].join(", ")}</small>`}</span><span class="mxq9"><b class="n">${rkm9(c)}</b>km</span></button>`;
  const list = () => {
    const e = E("mxi");
    if (!e) return;
    const p = me(), b = ub(), in_ = p && p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3], o = p && (in_ || Math.hypot((b[0] + b[2]) / 2 - p.x, (b[1] + b[3]) / 2 - p.y) / M9.kmu(LAT(p.y)) < 40) ? p : { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
    let h = "";
    if (isR()) {
      let m = "";
      [...VL].sort((x, y) => x.d < y.d ? -1 : 1).slice(0, shn).forEach((x) => {
        const z = x.d.slice(0, 7);
        if (z !== m) {
          m = z;
          h += `<h2 class="d mxmo">${+z.slice(5)}월</h2>`;
        }
        h += `<div style="margin-bottom:10px">${rcard(x)}</div>`;
      });
    } else {
      const T92 = tkm9(), hl = hlT(), q9 = q(), mix9 = T92 && window.MK99 && !q9.fx.length && !q9.lo && q9.hi === 11, kd9 = (c) => {
        return kmn9(c, o);
      }, L = [...VL].map((c) => {
        const d = kd9(c);
        return [mix9 ? -(hl ? 0.2 * MK99.fit(c, T92)[0] + 0.4 * MK99.hill(c) * (CG(c.k) === "w" ? 0.4 : 1) + 0.3 / (1 + d / 1.8) : 0.42 * MK99.fit(c, T92)[0] + 0.44 / (1 + d / 1.8)) : d, c];
      }).sort((p2, q2) => p2[0] - q2[0]).slice(0, shn).map((z) => z[1]);
      h = L.map(crow).join("");
      const need = [...new Set(L.slice(0, 20).map((c) => RGK[c.s9]))].filter((k) => k && !CLD[k]).slice(0, 2);
      if (need.length) Promise.all(need.map((k) => cload(k).catch(() => {
        CLD[k] = 1;
      }))).then(() => {
        if (q().s && E("mxi") && !isR()) list();
      });
    }
    if (e._h === h) return;
    e._h = h;
    e.innerHTML = h + (VL.length > shn ? `<button class="btn gh" style="margin:12px 0" ${a("mxmr")}>더 보기</button>` : "");
  };
  const chip9 = (on, t, f, i = "") => `<button class="chip mxb ${on ? "on" : ""}" aria-pressed="${!!on}" ${f}>${i ? ic(i, 18) : ""}${t}</button>`;
  const rows = () => {
    const s = q(), L = WL(), oth = s.w && !L.some((z) => z[0] === s.w) ? s.w.replace(/^(sd|g):/, "") : "";
    const w = `<div class="hs mxrw" id="mxw">${oth ? chip9(1, oth, a("mxw", s.w), "pin") : ""}${L.map(([k, n]) => chip9(s.w === k, n, a("mxw", k), s.w === k ? "pin" : "")).join("")}${chip9(0, "다른 지역", a("mxd"))}</div>`;
    return w + (isR() ? `<div class="hs mxrw">${chip9(s.op, "접수 중", a("mxf", "op"), s.op ? "check" : "")}${chip9(s.mo !== "all", s.mo === "all" ? "언제" : +s.mo.slice(5) + "월", a("mxsel", "mo"), "cal")}${chip9(s.f !== "all", s.f === "all" ? pn() ? "종목" : "거리" : RKN.find((z) => z[0] === s.f)[1], a("mxsel", "f"), "rul")}</div>` : `<div class="hs mxrw" id="mxy">${chip9(s.lo || s.hi < 11, s.lo || s.hi < 11 ? s.lo ? s.hi === 11 ? LEN[s.lo] + "km 이상" : LEN[s.lo] + " ~ " + LEN[s.hi] + "km" : LEN[s.hi] + "km까지" : "거리", a("mxln"), "rul")}${FX.filter((f) => f[0] !== "b" || s.fx.includes("b") || s.w === "all" || /부산|인천|울산|강원|충남|전북|전남|경북|경남|제주/.test(sd0() + (s.w || ""))).map(([k, i, n]) => chip9(s.fx.includes(k), n, a("mxf", k), i)).join("")}</div>`);
  }, rowu = () => {
    const e = E("mxrs");
    if (!e) return;
    const L = [...e.children].map((c) => c.scrollLeft);
    e.innerHTML = rows();
    [...e.children].forEach((c, i) => c.scrollLeft = L[i] || 0);
  };
  const card = () => {
    if (R5()) return R5().ui();
    const s = q(), e = E("mxc");
    if (!e) return;
    const on = s.sel != null;
    e.hidden = !on;
    E("mxs").hidden = on;
    E("mxu").style.bottom = "";
    if (!on) {
      e.innerHTML = "";
      return ctl();
    }
    if (isR()) {
      const x = RACES[s.sel];
      e.innerHTML = `<div class="mxch"><b class="f1">${+x.d.slice(5, 7)}월 ${+x.d.slice(8)}일 ${WD[pd(x.d).getDay()]}요일</b><button class="ib" aria-label="닫기" ${a("mxo", -1)}>${ic("x", 22)}</button></div>${rcard(x)}`;
      return ctl();
    }
    const c = COURSES[s.sel], i = s.sel, T = (Plan.d[TODAY] || []).filter((x) => x.k === "run" && !x.done && !x.sk), y = T.find((x) => x.crs === i);
    e.innerHTML = `<div class="mxch"><button class="row f1" ${a("go", "crs", JSON.stringify({ i }))}><span class="mxm">${cph(c) || shp(c)}</span><span class="f1"><b class="mxl2">${c.n}</b><small>${[c.k, c.c, far9(c)].filter(Boolean).join(", ")}</small></span></button><button class="ib" aria-label="닫기" ${a("mxo", -1)}>${ic("x", 22)}</button></div><div class="mxfa on9"><b class="n">${rkm9(c)}<small>km</small></b><span class="wr">${[c.l ? "한 바퀴" : "왕복", ...fac(c)].filter(Boolean).map((t) => `<span>${ic("check", 16)}${t}</span>`).join("")}</span><button class="mxdt" ${a("go", "crs", JSON.stringify({ i }))}>자세히${ic("right", 18)}</button></div><div class="mxac"><button class="btn gh" ${a("mxadd", i)}>${ic("plus", 20)}추가</button>${T.length ? `<button class="btn gh" aria-pressed="${!!y}" ${a("mxat", i)}>${ic(y ? "check" : "link", 20)}${y ? "붙임" : "오늘 훈련에"}</button>` : ""}<button class="btn go" ${a("cbeg", i, min9(c))}>${ic("play", 18, 1)}지금 시작</button></div>`;
    if (!c.ph && RGK[c.s9] && !CLD[RGK[c.s9]]) cload(RGK[c.s9]).then(() => {
      if (c.ph && q().sel === i) {
        const m = e.querySelector(".mxm");
        if (m) m.innerHTML = cph(c);
      }
    }).catch(() => {
    });
    ctl();
  };
  const min9 = (c) => Math.max(20, Math.min(180, Math.round((c.l ? c.km : c.km * 2) * pc("e")[0] / 60 / 5) * 5));
  const ctl = () => {
    const u = E("mxu"), b = q().s === 2 ? 0 : BB() + shh() + 12;
    if (!u) return;
    u.style.bottom = b + "px";
    u.classList.toggle("hid", q().s === 2);
    u.classList.toggle("hz", q().s === 1 && q().sel == null || M.h - b - top9() < 166);
    E("mxo9").style.bottom = BB() + shh() + 4 + "px";
  };
  const sheet9 = (n, anim = 1) => {
    const s = q();
    s.s = n;
    if (R5()) return cnt();
    const e = E("mxs");
    if (!e) return;
    const H = [SH.lo, Math.round(M.h * 0.44), M.h - BB() - E("mxhd").offsetHeight - 4];
    e.style.transition = anim ? "height .28s cubic-bezier(.2,.85,.25,1)" : "none";
    e.style.height = H[n] + "px";
    E("mxhb").setAttribute("aria-expanded", n > 0);
    E("mxhb").querySelector("span.ar").style.transform = `rotate(${n ? 0 : 180}deg)`;
    ctl();
    if (anim && s.w && n < 2 && s.sel == null && M9.bs) go9(s.w);
    cnt();
  };
  const scr = () => R5() ? R5().scr() : `<div id="mx" class="mx"><div id="mxl"><canvas id="mxv"></canvas><div id="mxp"></div></div><div id="mxg" role="application" tabindex="0" aria-label="지도"></div>
<div class="hero" id="mxhd"><div class="row" style="gap:0;padding-right:12px"><div class="f1">${fseg()}</div><button class="ib" style="width:48px;height:48px" aria-label="찾기" ${a("mxs")}>${ic("search", 24)}</button></div></div><div id="mxrs">${rows()}</div>
<div id="mxu"><button aria-label="크게" ${a("mxz", 1)}>${ic("plus", 24)}</button><button aria-label="작게" ${a("mxz", -1)}>${ic("minus", 24)}</button><button class="lc" aria-label="내 자리로" ${a("mxme")}>${ic("locate", 24)}</button></div><span id="mxo9">© OpenStreetMap</span>
<div id="mxs"><div id="mxhb" role="button" tabindex="0" aria-expanded="false" aria-label="목록 펴기"><i></i><div class="row"><div id="mxh" class="f1"></div><span class="ar">${ic("down", 24)}</span></div></div><div id="mxi"></div></div><div id="mxc" hidden></div></div>`;
  const oF = R.find, oM = Mn.find;
  R.find = (p) => {
    if (p && p.t) {
      FT.t = p.t;
      delete p.t;
    }
    if (!ph()) return oF(p || {});
    if (!["race", "course"].includes(FT.t)) FT.t = "course";
    return scr();
  };
  Mn.find = (v, ...z) => {
    if (!ph()) return oM && oM(v, ...z);
    v.scrollTop = 0;
    const mx = E("mx"), at_ = M.w ? { x: M.x, y: M.y, z: M.z } : null;
    M.w = mx.clientWidth;
    M.h = mx.clientHeight;
    const cv = E("mxv"), l = E("mxl");
    l.style.cssText = `left:${-PD2}px;top:${-PD2}px;width:${M.w + 2 * PD2}px;height:${M.h + 2 * PD2}px`;
    cv.style.cssText = "width:100%;height:100%";
    const k = isR() ? "race" : "course";
    if (E("mxrs")) E("mxrs").style.top = E("mxhd").offsetHeight + "px";
    sheet9(q().s, 0);
    card();
    M9.on(() => {
      clearTimeout(idle);
      idle = setTimeout(ask, 30);
    });
    Promise.all([M9.load(), M9.dongs()]).then(() => {
      if (!E("mxv")) return;
      const nm = place() + sd0() + plg();
      if (!sv[k] || sv.nm !== nm) {
        if (sv.nm !== nm) {
          sv = { nm };
          if (q().w == null) q().w = isR() && pn() ? "all" : "r5";
          Q.course.sel = Q.race.sel = null;
          rowu();
          card();
        }
        const w = q().w || (isR() && pn() ? "all" : "r5");
        q().w = w;
        Object.assign(M, fitv(bb(w), w[0] === "r" ? 14 : 22, 16, 0, z12(w)));
        window.FLZ = M.z;
        rowu();
      } else Object.assign(M, sv[k]);
      if (PLC.stay > Date.now() && at_) Object.assign(M, at_); // 재는 동안 사람이 민 지도는 그대로(점만 새로)
      // 「내 위치」를 눌러 동네가 바뀌면 화면이 새로 그려진다. 그래도 내 자리를 가까이 보여 준다.
      if (PLC.go > Date.now() && !isR() && me()) Object.assign(M, { x: me().x, y: me().y, z: 16 });
      clampv();
      render();
      sv.nm = nm;
      sv[k] = { x: M.x, y: M.y, z: M.z };
    });
    M9.courses().then(() => {
      if (E("mxv")) {
        fk = "";
        ask();
      }
    });
    gest(E("mxg"), E("mxl"));
    if (!R5()) grab();
  };
  const z12 = (w) => !isR() && w === "r5" && !document.querySelector("#app.wide") ? 11.4 : 0;
  const keep = () => {
    sv[isR() ? "race" : "course"] = { x: M.x, y: M.y, z: M.z };
  }, off9 = () => {
    const s = q();
    s.only = null;
    if (s.w) {
      s.w = null;
      rowu();
    }
  };
  const rsz9 = () => {
    const m = E("mx");
    if (!m || !M.w || document.querySelector("#app.a94t")) return;
    const h = m.clientHeight, d = h - M.h;
    if (!d || !h) return;
    M.h = h;
    M.y += d / 2 / kk();
    E("mxl").style.height = h + 2 * PD2 + "px";
    if (M9.bs) {
      render();
      keep();
    }
  };
  function gest(el, pl) {
    const P = /* @__PURE__ */ new Map();
    let s = null, mvd = 0, V = [], tap = 0, dbl = null;
    const cen = () => {
      const L = [...P.values()];
      return L.length > 1 ? { x: (L[0].x + L[1].x) / 2, y: (L[0].y + L[1].y) / 2, d: Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) } : { x: L[0].x, y: L[0].y, d: 0 };
    }, sc = () => M.w / (E("mx").getBoundingClientRect().width || M.w), beg = () => {
      const c = cen();
      s = { ...c, mx: M.x, my: M.y, mz: M.z };
    };
    const dn = (e) => {
      cancelAnimationFrame(an);
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 1) {
        mvd = 0;
        V = [];
      }
      beg();
    }, mo = (e) => {
      if (!P.has(e.pointerId) || !s) return;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const c = cen(), f = sc();
      if (!mvd && Math.hypot(c.x - s.x, c.y - s.y) < 6 && P.size < 2) return;
      if (!mvd) {
        mvd = 1;
        el.setPointerCapture && P.forEach((_, i) => {
          try {
            el.setPointerCapture(i);
          } catch (e2) {
          }
        });
      }
      const r = E("mx").getBoundingClientRect(), z = P.size > 1 && s.d ? s.mz + Math.log2(c.d / s.d) : s.mz;
      const k0 = 2 ** (s.mz - 15), ax = s.mx + ((s.x - r.left) * f - M.w / 2) / k0, ay = s.my + ((s.y - r.top) * f - M.h / 2) / k0;
      M.z = z;
      clampv();
      const k = kk();
      M.x = ax - ((c.x - r.left) * f - M.w / 2) / k;
      M.y = ay - ((c.y - r.top) * f - M.h / 2) / k;
      clampv();
      V.push([performance.now(), M.x, M.y]);
      if (V.length > 6) V.shift();
      mv();
      cntq();
    }, up = (e) => {
      if (!P.has(e.pointerId)) return;
      P.delete(e.pointerId);
      if (P.size) return beg();
      s = null;
      if (mvd) {
        off9();
        window.MP10 && MP10.drag && MP10.drag();
        const n = V.at(-1), o = V[0];
        if (V.length > 2 && performance.now() - n[0] < 60) {
          let vx = (n[1] - o[1]) / Math.max(8, n[0] - o[0]), vy = (n[2] - o[2]) / Math.max(8, n[0] - o[0]), t = performance.now();
          if (Math.hypot(vx, vy) * kk() > 0.25) {
            const st = () => {
              const w = performance.now(), d = Math.min(40, w - t);
              t = w;
              M.x += vx * d;
              M.y += vy * d;
              const f = 0.994 ** d;
              vx *= f;
              vy *= f;
              clampv();
              mv();
              if (Math.hypot(vx, vy) * kk() > 0.03) an = requestAnimationFrame(st);
              else {
                ask();
                keep();
              }
            };
            an = requestAnimationFrame(st);
          }
        }
        ask();
        keep();
      }
    };
    let cq = 0;
    const cntq = () => {
      if (!cq) cq = setTimeout(() => {
        cq = 0;
        cnt();
      }, 160);
    };
    [el, pl].forEach((x) => {
      x.style.touchAction = "none";
      x.addEventListener("pointerdown", dn);
    });
    const mx = E("mx");
    mx.addEventListener("pointermove", mo);
    mx.addEventListener("pointerup", up);
    mx.addEventListener("pointercancel", up);
    if (window.ResizeObserver && !document.querySelector("#app.wide")) new ResizeObserver(() => rsz9()).observe(mx);
    mx.addEventListener("click", (e) => {
      if (mvd && (el.contains(e.target) || pl.contains(e.target))) {
        e.stopPropagation();
        e.preventDefault();
        mvd = 0;
        return;
      }
      if (e.target !== el && e.target !== E("mxv")) return;
      const r = mx.getBoundingClientRect(), f = sc(), px = (e.clientX - r.left) * f, py = (e.clientY - r.top) * f, t = performance.now();
      if (dbl && t - dbl[0] < 300 && Math.hypot(px - dbl[1], py - dbl[2]) < 30) {
        dbl = null;
        window.MP10 && MP10.un9 && MP10.un9();
        return zoomAt(px, py, 1);
      }
      dbl = [t, px, py];
      if (R5()) {
        const g = R5().hit(px, py);
        if (g) {
          if (g.L.length > 1) {
            PN = [g];
            return A.mxg(0);
          }
          return A.mxo((isR() ? RACES : COURSES).indexOf(g.L[0]));
        }
      }
      if (!isR() && M.z > 11.3) {
        const k = kk(), x = M.x + (px - M.w / 2) / k, y = M.y + (py - M.h / 2) / k, c = near9(x, y, 22 / k);
        if (c) return A.mxo(COURSES.indexOf(c));
      }
      if (q().sel != null) A.mxo(-1);
      else if (q().s === 2) sheet9(1);
    }, true);
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = mx.getBoundingClientRect(), f = sc();
      zoomAt((e.clientX - r.left) * f, (e.clientY - r.top) * f, -e.deltaY * (e.ctrlKey ? 0.012 : 32e-4), 1);
    }, { passive: false });
    pl.addEventListener("wheel", (e) => {
      e.preventDefault();
    }, { passive: false });
    el.onkeydown = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) {
        e.preventDefault();
        off9();
        fly({ x: M.x + d[0] * 90 / kk(), y: M.y + d[1] * 90 / kk(), z: M.z }, 200);
      } else if (e.key === "+" || e.key === "=") A.mxz(1);
      else if (e.key === "-") A.mxz(-1);
    };
  }
  const zoomAt = (px, py, d, now) => {
    const z = Math.max(5.6, Math.min(17, M.z + d)), k0 = kk(), k = 2 ** (z - 15), x = M.x + (px - M.w / 2) / k0 - (px - M.w / 2) / k, y = M.y + (py - M.h / 2) / k0 - (py - M.h / 2) / k;
    off9();
    if (now) {
      M.x = x;
      M.y = y;
      M.z = z;
      clampv();
      mv();
      keep();
    } else {
      fly({ x, y, z }, 260);
      sv[isR() ? "race" : "course"] = { x, y, z };
    }
  }, near9 = (x, y, r) => {
    let b = null, bd = r;
    for (const c of FL()) {
      if (x < c.b[0] - r || x > c.b[2] + r || y < c.b[1] - r || y > c.b[3] + r) continue;
      const u = c.u;
      for (let i = 0; i < u.length - 2; i += 2) {
        const dx = u[i + 2] - u[i], dy = u[i + 3] - u[i + 1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - u[i]) * dx + (y - u[i + 1]) * dy) / l)) : 0, d = Math.hypot(x - u[i] - t * dx, y - u[i + 1] - t * dy);
        if (d < bd) bd = d, b = c;
      }
    }
    return b;
  };
  function grab() {
    const h = E("mxhb"), e = E("mxs");
    let y0 = null, h0 = 0, m = 0;
    h.style.touchAction = "none";
    h.onpointerdown = (ev) => {
      y0 = ev.clientY;
      h0 = e.offsetHeight;
      m = 0;
      h.setPointerCapture(ev.pointerId);
    };
    h.onpointermove = (ev) => {
      if (y0 == null) return;
      const d = y0 - ev.clientY;
      if (Math.abs(d) > 5) m = 1;
      if (m) {
        e.style.transition = "none";
        e.style.height = Math.max(SH.lo, Math.min(M.h - BB() - 110, h0 + d)) + "px";
        if (!q().s && d > 20 && !E("mxi").innerHTML) {
          q().s = 1;
          cnt();
          q().s = 0;
        }
      }
    };
    h.onpointerup = (ev) => {
      if (y0 == null) return;
      const d = y0 - ev.clientY;
      y0 = null;
      if (!m) return;
      const n = q().s, c = e.offsetHeight, H = [SH.lo, M.h * 0.44, M.h - BB() - 110];
      let t = H.map((v, i) => [Math.abs(v - c), i]).sort((p, q2) => p[0] - q2[0])[0][1];
      if (t === n && Math.abs(d) > 36) t = Math.max(0, Math.min(2, n + (d > 0 ? 1 : -1)));
      sheet9(t);
    };
    h.onpointercancel = () => y0 = null;
    h.onclick = (ev) => {
      if (ev.target.closest(".mxz")) return;
      if (m) {
        m = 0;
        return;
      }
      sheet9(q().s ? 0 : 1);
    };
    h.onkeydown = (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        sheet9(q().s ? 0 : 1);
      }
    };
  }
  A.mxz = (d) => {
    const [a_, t, c, b] = box();
    zoomAt((a_ + c) / 2, (t + b) / 2, +d);
  };
  A.mxme = () => {
    const p = me(), s = q();
    if (isR() && pn() && p && M9.bs) {
      const D = RL9().map((c) => kmd(...XY(c), p)).sort((a2, b) => a2 - b), r = Math.max(5, (D[0] || 0) * 1.15) * M9.kmu(LAT(p.y));
      s.sel = null;
      s.only = null;
      s.w = null;
      card();
      rowu();
      fly(fitv([p.x - r, p.y - r, p.x + r, p.y + r], 24, 14));
      setTimeout(keep, 500);
      return;
    }
    s.sel = null;
    s.only = null;
    s.w = "r5";
    card();
    rowu();
    go9("r5");
  };
  const go9 = (w) => {
    if (!M9.bs) return void M9.load().then(() => {
      if (q().w === w && E("mxv")) go9(w);
    });
    {
      const c7 = R5() && !document.querySelector("#app.wide") && FT.t === "course" && w.startsWith("sd:"), f = fitv(bb(w), w[0] === "r" ? 14 : c7 ? 8 : 22, 16, w === "all", z12(w));
      if (c7 && f.z < 8.6) f.z += 0.4;
      fly(f);
    }
    setTimeout(keep, 500);
  };
  A.mxw = (w) => {
    const s = q();
    s.only = null;
    if (s.sel != null) {
      s.sel = null;
      card();
    }
    if (s.s === 2 && !R5()) sheet9(1);
    if (w === "near") {
      const L = its(), k = [...L].map((c) => {
        const [x, y] = XY(c);
        return [Math.hypot(x - M.x, y - M.y), x, y];
      }).sort((p, q2) => p[0] - q2[0]).slice(0, 5);
      const b = k.reduce((b2, z) => [Math.min(b2[0], z[1]), Math.min(b2[1], z[2]), Math.max(b2[2], z[1]), Math.max(b2[3], z[2])], [1e12, 1e12, 0, 0]);
      s.w = null;
      rowu();
      fly(fitv(b, 60, 14));
      setTimeout(keep, 500);
      return;
    }
    s.w = w;
    rowu();
    const e = E("mxw")?.querySelector(".on");
    if (e) {
      const p = E("mxw");
      p.scrollTo({ left: e.offsetLeft - (p.clientWidth - e.offsetWidth) / 2, behavior: "smooth" });
    }
    go9(w);
  };
  A.mxd = () => {
    const n = (k) => isR() ? RL9().filter((x) => rsd(x) === k).length : FL().filter((c) => c.s9 === k).length;
    sheet(`<div class="p"><h2 class="h2">다른 지역</h2><div class="mxdg">${SDN.map((k) => `<button class="${q().w === "sd:" + k ? "on" : ""}" ${a("mxd2", k)}><b>${k}</b><small>${n(k)}개</small></button>`).join("")}</div></div>`);
  };
  A.mxd2 = (k) => {
    closeSheet();
    A.mxw("sd:" + k);
    const e = E("mxw");
    e && (e.scrollLeft = 0);
  };
  A.mxf = (k, x) => {
    const s = q();
    s.only = null;
    if (isR()) {
      if (k === "op") s.op = s.op ? 0 : 1;
      else if (!k) Object.assign(s, { op: 0, mo: "all", f: "all" });
      else s[k] = "all";
    } else if (!k) Object.assign(s, { fx: [], lo: 0, hi: 11 });
    else if (k === "len") {
      s.lo = 0;
      s.hi = 11;
    } else s.fx = s.fx.includes(k) ? s.fx.filter((z) => z !== k) : [...s.fx, k];
    if (s.sel != null) {
      s.sel = null;
      card();
    }
    shn = 40;
    rowu();
    render();
  };
  A.mxsel = (k) => {
    const s = q(), L = k === "mo" ? [["all", "전체"], ...[...new Set(RI().filter((x) => okr(x, s, "mo")).map((x) => x.d.slice(0, 7)))].sort().map((m) => [m, (m.slice(0, 4) !== TODAY.slice(0, 4) && m.endsWith("-01") ? m.slice(0, 4) + "년 " : "") + +m.slice(5) + "월"])] : RKN, n = (v) => RI().filter((x) => okr(x, { ...s, [k]: v })).length;
    sheet(`<div class="p"><h2 class="h2">${k === "mo" ? "언제" : pn() ? "종목" : "거리"}</h2><div class="mxdg">${L.map(([v, t]) => `<button class="${s[k] === v ? "on" : ""}" ${a("mxse", k, v)}><b>${t}</b><small>${n(v)}개</small></button>`).join("")}</div></div>`);
  };
  A.mxse = (k, v) => {
    closeSheet();
    const s = q();
    s[k] = v;
    s.only = null;
    shn = 40;
    rowu();
    render();
  };
  A.mxln = () => {
    const s = q();
    sheet(`<div class="p mxlg"><h2 class="h2">거리</h2><b class="d" id="mxlt"></b><div class="mxsl" id="mxsl"><i class="tr"></i><i class="fi"></i><button role="slider" aria-label="최소" data-w="lo"></button><button role="slider" aria-label="최대" data-w="hi"></button></div><div class="mxsx">${[0.5, 2, 4, 6, 10, 20].map((v, i) => `<span>${i === 5 ? "20+" : v}</span>`).join("")}</div><button class="btn" ${a("close")}></button></div>`, (r) => {
      const e = r.querySelector("#mxsl"), up = () => {
        const p = (v) => v / 11 * 100;
        e.querySelector("[data-w=lo]").style.left = p(s.lo) + "%";
        e.querySelector("[data-w=hi]").style.left = p(s.hi) + "%";
        const f = e.querySelector(".fi");
        f.style.left = p(s.lo) + "%";
        f.style.right = 100 - p(s.hi) + "%";
        r.querySelector("#mxlt").textContent = !s.lo && s.hi === 11 ? "전체" : (s.lo ? ln(LEN[s.lo]).replace("km", "") + (s.hi === 11 ? "km 이상" : " ~ ") : "") + (s.hi === 11 ? "" : ln(LEN[s.hi]) + (s.lo ? "" : "까지"));
        fk = "";
        const n = vis(FL()).length;
        r.querySelector(".btn").textContent = `코스 ${n}개 보기`;
      };
      const set = (w2, v) => {
        v = Math.max(0, Math.min(11, v));
        if (w2 === "lo") s.lo = Math.min(v, s.hi - 1);
        else s.hi = Math.max(v, s.lo + 1);
        up();
      };
      let w = null;
      const at = (ev) => {
        const b = e.getBoundingClientRect();
        return Math.round((ev.clientX - b.left) / b.width * 11);
      };
      e.style.touchAction = "none";
      e.onpointerdown = (ev) => {
        const v = at(ev);
        w = Math.abs(v - s.lo) < Math.abs(v - s.hi) || v < s.lo ? "lo" : "hi";
        e.setPointerCapture(ev.pointerId);
        set(w, v);
      };
      e.onpointermove = (ev) => w && set(w, at(ev));
      e.onpointerup = e.onpointercancel = () => {
        w = null;
        rowu();
        render();
      };
      e.querySelectorAll("button").forEach((b) => b.onkeydown = (ev) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
        if (d) {
          set(b.dataset.w, s[b.dataset.w] + d);
          rowu();
          render();
        }
      });
      up();
    });
  };
  A.mxg = (i) => {
    const g = PN[+i];
    if (!g) return;
    const s = q(), b = g.L.reduce((b2, c) => {
      const [x, y] = XY(c);
      return [Math.min(b2[0], x), Math.min(b2[1], y), Math.max(b2[2], x), Math.max(b2[3], y)];
    }, [1e12, 1e12, 0, 0]);
    s.w = null;
    const f = fitv(b, 54, 15.5);
    if (Math.max(b[2] - b[0], b[3] - b[1]) * 2 ** (15.5 - 15) < 70) {
      s.only = g.L;
      rowu();
      fly({ ...f, z: Math.max(M.z, Math.min(15, f.z)) });
      sheet9(1);
      return;
    }
    s.only = null;
    f.z = Math.max(f.z, M.z + 0.8);
    rowu();
    fly(f);
    setTimeout(keep, 500);
  };
  A.mxo = (i) => {
    const s = q();
    i = +i;
    if (R5()) s.s = 0;
    if (i >= 0 && !(isR() ? RACES[i] : COURSES[i])) return;
    if (i < 0) {
      s.sel = null;
      card();
      sheet9(s.s, 0);
      render();
      return;
    }
    s.sel = i;
    if (s.s === 2) s.s = 0;
    card();
    s.w = null;
    rowu();
    const c = isR() ? RACES[i] : M9.cu(COURSES[i]);
    if (isR()) {
      const [x, y] = c.u9;
      fly(fitv([x - 900, y - 900, x + 900, y + 900], 30, Math.max(12.5, Math.min(M.z, 14))));
    } else fly(fitv(c.b, 62, 14.5));
    setTimeout(keep, 500);
  };
  A.mxmr = () => {
    shn += 40;
    list();
  };
  A.mxadd = (i) => {
    T9.add9("run", "이지런", min9(COURSES[+i]), { crs: +i });
  };
  A.mxat = (i, u) => {
    i = +i;
    if (typeof u !== "string") u = "";
    const T = (Plan.d[TODAY] || []).filter((x) => x.k === "run" && !x.done && !x.sk), y = T.find((x) => x.crs === i);
    if (!u && y) {
      delete y.crs;
    } else if (!u && T.length > 1) {
      return sheet(`<div class="p"><h2 class="h2">어느 훈련에</h2>${T.map((x) => `<button class="li" ${a("mxat", i, x.u)}><b class="f1">${x.n} ${hm(x.m)}</b>${ic("right", 20)}</button>`).join("")}</div>`);
    } else {
      const x = u ? T.find((z) => String(z.u) === String(u)) : T[0];
      x.crs = i;
      if ($(".sh")) closeSheet();
      const o = x;
      toast(hl9(x) && window.MK99 && MK99.flat(M9.cu(COURSES[i])) ? `붙였어요. 이 길은 오르막이 없어요` : `오늘 ${x.n} ${hm(x.m)}에 붙임`, () => {
        delete o.crs;
        Plan.save();
        E("mxc") ? card() : re();
      });
    }
    Plan.save();
    E("mxc") ? card() : re();
  };
  A.mxs = () => {
    M9.dongs();
    go("mxfind", {}, { full: 1, up: 1 });
  };
  R.mxfind = () => `<div class="mxf"><div class="row mxfh"><button class="ib" style="width:48px;height:48px" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><div class="row f1 mxfi">${ic("search", 20)}<input id="mxfq" class="f1" placeholder="${isR() ? "대회, 동네" : "코스, 동네"}" aria-label="찾기" autocomplete="off" enterkeyhint="search"></div></div><div class="p" id="mxfr"></div></div>`;
  Mn.mxfind = () => {
    const e = $("#mxfq"), r = $("#mxfr");
    Promise.all([M9.load(), M9.dongs(), M9.courses()]).then(() => dr());
    const X = () => Object.keys(M9.bs.j.x), row = (i, n, s, f) => `<button class="li" ${f}><span class="mut">${ic(i, 22)}</span><span class="f1"><b class="mxl2">${n}</b><small class="mut" style="font-size:14px">${s}</small></span></button>`, rq9 = (x) => row("flag", pn() && window.RC5 && RC5.nmr ? esc(RC5.nmr(x)) : x.n.replace(/\([^)]*[\u4e00-\u9fff][^)]*\)/g, ""), `${x.nd ? x.nd > 1 || x.pd ? "날짜 미정" : +x.d.slice(5, 7) + "월 날짜 미정" : md(pd(x.d))}, ${[rsd(x), x.c].filter((z, i, L) => z && L.indexOf(z) === i && !(i && z === L[0] + "시")).join(" ")}`, a("mxgo", "i:" + RACES.indexOf(x))), dr = () => {
      const v = e.value.trim();
      if (!M9.bs || !M9.dd || !M9.cl) return;
      if (!v) {
        const p = me(), D = (c) => Math.hypot(c.cx - p.x, c.cy - p.y);
        r.innerHTML = `<h2 class="d mxnh">${isR() ? "곧 열리는 대회" : "가까운 코스"}</h2>` + (isR() ? RL().filter((x) => !x.nd).sort((x, y) => x.d < y.d ? -1 : 1).slice(0, 8).map(rq9) : M9.cl.slice().sort((x, y) => D(x) - D(y)).slice(0, 8).map((c) => row(kg(c), c.n, `${c.s9} ${c.c}, ${rkm9(c)}km`, a("mxgo", "i:" + COURSES.indexOf(c))))).join("");
        return;
      }
      const o = [];
      SDN.filter((k) => k.startsWith(v)).forEach((k) => o.push(row("map", k, "시도", a("mxgo", "sd:" + k))));
      const K = X();
      K.filter((k) => k.split(" ").slice(1).some((p) => p.startsWith(v))).slice(0, 6).forEach((k) => o.push(row("map", k.split(" ").slice(1).join(" "), k.split(" ")[0], a("mxgo", "g:" + k))));
      M9.dd.filter((d) => d[0].startsWith(v)).slice(0, 8).forEach((d) => o.push(row("pin", d[0], K[d[1]], a("mxgd", d[2], d[3]))));
      if (isR()) RL().filter((x) => (x.n + x.c + (x.v || "")).replace(/\s/g, "").includes(v.replace(/\s/g, ""))).slice(0, 20).forEach((x) => o.push(rq9(x)));
      else M9.cl.filter((c) => c.n.replace(/\s/g, "").includes(v.replace(/\s/g, ""))).sort((p, q2) => p.n.length - q2.n.length).slice(0, 30).forEach((c) => o.push(row(kg(c), c.n, `${c.s9} ${c.c}, ${rkm9(c)}km`, a("mxgo", "i:" + COURSES.indexOf(c)))));
      const p0 = isR() && pn() && me(), nr = !o.length && p0 ? RI().filter((x) => x.u9 && x.u9[0]).map((x) => [Math.hypot(x.u9[0] - p0.x, x.u9[1] - p0.y), x]).sort((a2, b) => a2[0] - b[0])[0] : 0;
      r.innerHTML = o.join("") || (nr ? `<p class="mut b" style="padding:30px 0;text-align:center">찾는 대회가 없어요</p><h2 class="d mxnh">가장 가까운 대회</h2>${rq9(nr[1])}` : '<p class="mut b" style="padding:30px 0;text-align:center">찾은 곳이 없어요</p>');
    };
    e.oninput = dr;
    setTimeout(() => e.focus(), 50);
  };
  const b9 = (f) => {
    back();
    setTimeout(f, 60);
  };
  A.mxgo = (k) => b9(() => k.startsWith("i:") ? A.mxo(+k.slice(2)) : A.mxw(k));
  A.mxgd = (x, y) => b9(() => {
    const b = M9.bs, s = q();
    s.sel = null;
    s.w = null;
    s.only = null;
    card();
    rowu();
    const [p, t, c, d] = box(), z = 13.5, k = 2 ** (z - 15);
    fly({ x: b.ox + x * b.k, y: b.oy + y * b.k + (M.h / 2 - (t + d) / 2) / k, z });
    setTimeout(keep, 500);
  });
  const oc = R.crs;
  R.crs = (p) => {
    const c = COURSES[p.i];
    if (!ph() || !c) return oc(p);
    const tk = rkm9(c), t = min9(c), i = +p.i, T = (Plan.d[TODAY] || []).filter((x) => x.k === "run" && !x.done && !x.sk), y = T.find((x) => x.crs === i), cu_ = M9.cu(c), near = (M9.cl || []).filter((x) => x !== c && CG(x.k) === CG(c.k)).map((x) => [Math.hypot(x.cx - cu_.cx, x.cy - cu_.cy), x]).sort((a2, b) => a2[0] - b[0]).slice(0, 6).map((z) => z[1]), fa = [c.l && "한 바퀴", c.t9 & 1 && "평지", (c.t9 & 2 || c.lt) && "야간 조명", (c.t9 & 4 || c.wc) && "화장실", c.wt && "물 마실 곳"].filter(Boolean);
    return `${top_("")}<button class="mxcv" aria-label="지도에서 보기" ${a("mxsee", i)}><canvas id="mxcv"></canvas><span id="mxcp" style="position:absolute;inset:0;pointer-events:none"></span><span class="mxos">© OpenStreetMap</span></button><div class="p"><h1 class="d d28" style="margin-top:20px${c.n.length > 11 ? ";font-size:22px" : ""}">${c.n}</h1><p class="mut b" style="margin-top:4px">${[c.k, (c.s9 ? c.s9 + " " : "") + c.c].join(", ")}</p><div class="mxst"><div><b class="n">${tk}<small>km</small></b><span>${c.l ? "한 바퀴" : "왕복"}</span></div><div><b class="n">${t}<small>분</small></b><span>내 페이스로</span></div></div>${fa.length ? `<div class="mxfa" style="margin-top:14px">${fa.map((t2) => `<span>${ic("check", 16)}${t2}</span>`).join("")}</div>` : ""}</div><div id="mxph">${c.ph ? `<img class="mxpi" src="${c.ph}" alt="${c.n}">` : ""}</div>${near.length ? `<div class="p sec"><h2 class="h2">비슷한 코스</h2>${near.slice(0, 4).map((x) => crow(x).replace(/data-a="mxo\|/, 'data-a="crs2|')).join("")}</div>` : ""}<div class="p"><button class="btn gh" style="margin-top:16px" ${a("cjm", i)}>${ic("ppl", 20)}정모 만들기</button></div><div style="height:110px"></div><div class="fix mxac"><button class="btn gh" ${a("mxadd", i)}>${ic("plus", 20)}추가</button>${T.length ? `<button class="btn gh" aria-pressed="${!!y}" ${a("mxat", i)}>${ic(y ? "check" : "link", 20)}${y ? "붙임" : "오늘 훈련에"}</button>` : ""}<button class="btn go" ${a("cbeg", i, t)}>${ic("play", 18, 1)}지금 시작</button></div>`;
  };
  const omc = Mn.crs;
  Mn.crs = (v, p) => {
    if (!ph()) return omc && omc(v, p);
    const cv = $("#mxcv");
    if (!cv) return;
    const c = M9.cu(COURSES[p.i]), w = cv.clientWidth, h = cv.clientHeight, b = c.b, z = Math.min(15.8, 15 + Math.log2(Math.min((w - (S.fs === "big" ? 150 : 108)) / Math.max(20, b[2] - b[0]), (h - (S.fs === "big" ? 162 : 112)) / Math.max(20, b[3] - b[1])))), V = { x: c.cx, y: c.cy, z, w, h }, mk = () => {
      if (!window.MK99) return null;
      const p2 = MX9.me();
      return MK99.scene({ L: [], sel: c, x: V.x, y: V.y, z, W: w, H: h, inner: [8, 8, w - 8, h - 8], me: p2, kmd: p2 ? (c2) => MX9.kmd(c2.cx, c2.cy, p2) : () => 3 });
    }, f = () => {
      if (cv.isConnected) {
        const m = mk(), o = $("#mxcp");
        if (m && o && !o.innerHTML) o.innerHTML = m.html;
        M9.draw(cv, V, { sel: c, mk: m, box: m && m.B });
        if (M9.need(V)) setTimeout(f, 120);
      }
    };
    Promise.all([M9.load(), M9.dongs()]).then(f);
    M9.courses().then(() => {
      if (!v.querySelector(".mxr") && cv.isConnected && c.s9 && !Mn.crs.d) {
        Mn.crs.d = 1;
        const y = v.scrollTop;
        re();
        view().scrollTop = y;
        Mn.crs.d = 0;
      }
    });
    const k = RGK[c.s9 || ""];
    if (!c.ph && k && !CLD[k]) cload(k).then(() => {
      const e = $("#mxph");
      if (c.ph && e) e.innerHTML = `<img class="mxpi" src="${c.ph}" alt="${c.n}">`;
    }).catch(() => {
    });
  };
  A.mxsee = (i) => {
    FT.t = "course";
    const s = Q.course;
    s.sel = +i;
    s.s = 0;
    tabgo("find", "find", { t: "course" });
    setTimeout(() => A.mxo(+i), 350);
  };
  const oft = A.ft;
  A.ft = (k) => {
    if (!ph() || k === "mine") return oft(k);
    keep();
    FT.t = k;
    FT.sel = null;
    cur().y = 0;
    paint();
  };
  const orm = R.rmap, omr = Mn.rmap;
  R.rmap = (p) => {
    if (!ph()) return orm(p);
    FT.t = "race";
    return scr();
  };
  Mn.rmap = (v, p) => ph() ? Mn.find(v, p) : omr && omr(v, p);
  A.rmgo = () => {
    FT.t = "race";
    go("rmap");
  };
  const ocf = A.cfs, org_ = A.reg;
  A.cfs = () => ph() ? A.mxln() : ocf();
  A.reg = () => ph() ? A.mxd() : org_();
  window.MX9 = { q, WL, vis, its, okr, zero, shh, top9, keep, cnt, go9, RI, rkm9, tkm9, hlT, FX, FM, kmn9, far9, rowu, sheet9, ask, isR, me, kmd, M, Q, box, ub, fly, VL: () => VL, render, bb, fitv, LEN, rsz: () => rsz9() };
})();
(() => {
  const KM1V = 0;
  // 웹은 거리를 재지 않는 동안(lib/site.ts WEB_RUN_TRACK_ON) 자동 일시정지, 1km마다 진동, 200m 숨기기, 지도를 켜도 아무 일이 없어 줄을 숨긴다. 앱에서는 늘 보인다
  const nog = window.NOG9 = () => typeof RB !== "undefined" && RB.webRun === false && !window.ReactNativeWebView;
  const ph = () => !(window.WIDE && WIDE.on), N = () => typeof N90 !== "undefined" ? N90 : null, km1 = window.KM1 = () => KM1V, cut = (L, n) => L.length > n ? L.slice(0, n).join(", ") + " 외 " + (L.length - n) : L.join(", ");
  Object.assign(I2, { pin: ["M12 21c4-5 6.500-8 6.500-11.500a6.500 6.500 0 1 0-13 0C5.500 13 8 16 12 21z", "M12 21c4-5 6.500-8 6.500-11.500a6.500 6.500 0 1 0-13 0C5.500 13 8 16 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"], bars: ["M4 13h4v7H4zM10 9h4v11h-4zM16 5h4v15h-4z", "M4 13h4v7H4zM10 9h4v11h-4zM16 5h4v15h-4z"], topic: ["M4 5h16v11H11l-5 4v-4H4z", "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"], time: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2"], mix: ["M3 7h4l10 10h4", "M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3"], ear: ["M4 13a8 8 0 0 1 16 0v6h-4v-6h4", "M4 19v-6a8 8 0 0 1 16 0v6h-4v-6h4M4 13h4v6H4"], buz: ["M8 4h8v16H8z", "M8 4h8v16H8zM4.500 9v6M19.500 9v6M2 11v2M22 11v2"], stop: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 9v6M14 9v6"], step: ["M9 18V6l10-2v12", "M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z"], size: ["M3 18L8 6l5 12z", "M3 18L8 6l5 12M4.800 14h6.400M14.500 18l3-7 3 7M15.500 16h4"], ask: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.500v.01"], out: ["M4 4h9v16H4z", "M13 8V4H4v16h9v-4M9 12h12M18 9l3 3-3 3"], save: ["M4 15v5h16v-5z", "M12 3v11M8 10.500l4 4 4-4M4 15v5h16v-5"], on: ["M8 4h8v16H8z", "M7 3h10v18H7zM11 18h2"] });
  const row = (i, n, v, act) => `<button class="sr9" ${act}>${ic2(i, 26)}<b>${n}</b><span class="v">${v || ""}</span>${ic("right", 18)}</button>`, swr = (i, n, on, f, ...q) => `<div class="sr9">${ic2(i, 26)}<b>${n}</b><span class="v">${on ? "켬" : "끔"}</span><button role="switch" aria-checked="${!!on}" aria-label="${n}" class="sw ${on ? "on" : ""}" ${a(f, ...q)}></button></div>`, seg9 = (L, on, f) => `<div class="sg9">${L.map(([k, n, c]) => `<button class="${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a(f, k)}>${c || ""}${n}</button>`).join("")}</div>`, grp = (t, h) => `<section class="sx9"><h2 class="d">${t}</h2><div>${h}</div></section>`;
  const m9 = () => {
    const pr = lk9();
    return pr ? { ...S.me9 || {}, dist: pr.p.dist, now: pr.p.r || pr.p.goal } : S.me9 || { dist: PR.dist || 10, now: PR.now || 0 };
  }, hms = (s) => typeof P9 !== "undefined" ? P9.hms(s) : mmss(s), wkm = () => {
    const m = S.me9;
    return m && m.wk != null ? m.wk : null;
  };
  const lk9 = () => {
    const pr = !document.querySelector("#app.wide") && typeof T9 === "object" && T9.on9 && T9.on9();
    return pr && pr.lv && !pr.p.nv && !pr.p.fn && pr.p.goal && window.WK7 && WK7.wt ? pr : null;
  };
  let bk9 = 0;
  A.lk9 = (f) => {
    const T = T9.wkN(T9.on9()), c = cur(), y = view() ? view().scrollTop : 0, bk = { n: c.n, p: c.p, y, k: PLC9.get() };
    if (f === "w7j") {
      T9.W9.i = T;
      A[f]();
      return;
    }
    closeSheet();
    tabgo("train", "train", { t: "prog" });
    T9.W9.i = T;
    re();
    A[f]();
    bk9 = bk;
  };
  {
    const o = A.back, home = (b) => {
      bk9 = 0;
      if (b) {
        PLC9.set(b.k);
        const v = view();
        if (v) v.scrollTop = b.y;
      }
    };
    A.back = (...q) => {
      const b = bk9;
      o(...q);
      if (b && !document.querySelector("#layer .sh") && cur().n === "train") home(b);
    };
    window.BK9 = { get: () => bk9, home };
    const t = window.tabgo;
    window.tabgo = (...q) => {
      bk9 = 0;
      return t(...q);
    };
  }
  const oldMe = R.me;
  const S9 = () => {
    const L = RL().filter((x) => S.races.includes(x.n)), r = L.find((x) => !x.nd) || L[0], m = m9(), n = N(), md2 = n && n.modes.find((x) => x.id === S.tm9), al = (S.bld || [30]).slice().sort((p, q) => q - p).map(bago).join(", "), nt = [["rain", "비"], ["plan", "훈련"], ["race", "대회"], ["talk", "톡"], ["like", "응원"]].filter((z) => SW[z[0]]).map((z) => z[1]), w = S.who || "f", bz = n ? S.km9.v : SW.buz;
    const br = (BRD.find((b) => b[0] === sbr()) || BRD[0])[1], thn = (TH.find((x) => x[0] === S.th) || TH[2])[1], al9 = S.al9 || "m";
    return { hd: () => `<button class="row p mp9" ${a("prof")}>${fav_("me", 72, ME.n)}<span class="f1"><b class="d d28">${ME.n}</b><br><span class="b mut">${m.now ? `기록 ${DN[m.dist] || ""} ${hms(m.now)}` : `러닝 ${RC.length}회`}${ph() && !SW.pub ? `<i class="d3l" role="img" aria-label="비공개">${ic("d3lk", 15)}</i>` : ""}</span></span><b class="ed">수정</b></button>
<div class="p qk9"><button ${a("go", "rec")}><small>이번 달</small><span><b class="n">${RC.reduce((q, x) => q + x[2], 0).toFixed(0)}</b>km</span></button><button ${a("go", "myrace")}><small>내 대회</small><span>${r ? r.nd ? "<em>날짜 미정</em>" : `<b class="n">D-${diff(r.d)}</b>` : "<em>대회 추가</em>"}</span></button><button ${a("go", "conn")}><small>시계</small><span><em>${CN.garmin ? "가민" : CN.sh ? "삼성헬스" : CN.hc ? "헬스 커넥트" : "연결"}</em></span></button></div>`, t: [["voice", "코치", C90.tnm(), a("go", "coach")], ["time", "러닝 화면", md2 ? md2.n : "운동장", "run"], ["bell", "알림", al9 === "m" ? "아침 8시" : al9 === "e" ? "전날 저녁" : nt.length ? cut(nt, 1) : "꺼짐", "bell"], ["theme", "화면", thn, "view"], ["shirt", "옷차림과 모델", br, "wear"], ["pin", "내 정보", place(), "mine"]], run: () => (n ? row("time", "타이머와 지도", md2 ? md2.n : "운동장", a("n9pick")) : "") + (nog() ? "" : swr("buz", "1km마다 진동", bz, "swo9", "v")) + (n && KM1V ? swr("voice", "1km마다 음성 안내", S.km9.t, "swo9", "t") : "") + (nog() ? "" : swr("stop", "자동 일시정지", n ? S.as9 : SW.auto, "swo9", "as")) + swr("on", "화면 꺼짐 방지", SW.keep, "swo9", "keep") + (n && window.FN7 && !nog() ? swr("lock", "출발, 도착 200m 숨기기", S.fn7cut !== 0, "swo9", "c7t") : "") + (n ? row("step", "메트로놈", S.cd9.on ? `${S.cd9.v}, ${(n.cad.sounds.find((z) => z[0] === S.cd9.s) || ["", ""])[1]}` : "끔", a("n9cad")) : ""), mine: () => row("pin", "내 동네", place(), a("place")) + ((pr) => pr ? row("flag", "내 기록", `${DN[pr.p.dist] || ""} ${hms(pr.p.r || pr.p.goal)}`.trim(), a("lk9", "g7e")) + row("bars", "주간 거리", WK7.wt(pr, T9.wkN(pr)) + "km", a("lk9", "w7j")) : row("flag", "내 기록", m.now ? `${DN[m.dist]} ${hms(m.now)}` : "없음", a("now9")) + row("bars", "주간 거리", wkm() == null ? "설정" : wkm() ? wkm() + "km" : "없음", a("wk9s")))(lk9()) + (document.querySelector("#app.wide") ? swr("pin", "정모 위치 공유", SW.here, "swo9", "here") : window.BLK9?.() ? row("lock", "차단한 사람", "", a("bks")) : "") + row("save", "기록 다운로드", "", a("pv", "기록 다운로드")), wear: () => `<div class="sr9 ns">${ic2("run", 26)}<b>사진</b>${seg9([["f", "여자"], ["m", "남자"]], w, "who9")}</div>` + row("shirt", "브랜드", BRD.find((b) => b[0] === sbr())[1], a("st", "brd")), gym: () => window.M90 && !window.M9F ? "" : `<div class="sr9 ns">${ic2("body", 26)}<b>마네킹</b>${seg9([["f", "여자"], ["m", "남자"]], window.M90 && M90.who ? M90.who() : w, "mw9")}</div>${window.M90 && M90.cols ? `<div class="sr9 ns">${ic2("theme", 26)}<b>색</b>${seg9(M90.cols, S.mc9 || M90.cols[0][0], "mc9")}</div>` : ""}`, bell: () => `<div class="sr9 ns cl9">${ic2("time", 26)}<b>훈련 알림</b>${seg9([["m", "아침 8시"], ["e", "전날 저녁"], ["x", "끔"]], al9, "al9s")}</div>` + row("bell", "시작 전 알림", al, a("sto9", "bld")) + row("topic", "알림 종류", nt.length === 5 ? "전체" : nt.length ? cut(nt, ph() ? 3 : S.fs ? 1 : 3) : "꺼짐", a("st", "noti")) + swr("time", "야간 방해 금지" + (document.querySelector("#app.wide") ? "" : '<small class="d3q">22시~7시</small>'), SW.night, "swo9", "night").replace(/(aria-label="[^"<]*)<small[^>]*>([^<]*)<\/small>/, "$1, $2"), view: () => `<div class="th5">${TH.map(([k, n2]) => `<button class="${S.th === k ? "on" : ""}" aria-pressed="${S.th === k}" ${a("th5", k)}><span class="app thm" data-th="${k}" data-tab="train"><i></i><i></i></span><b>${n2}</b></button>`).join("")}</div>` + (document.querySelector("#app.wide") ? "" : row("theme", "미리 보기", "", a("go", "theme"))) + `<div class="sr9 ns">${ic2("size", 26)}<b>글자 크기</b>${seg9([["", "보통"], ["big", "크게"]], S.fs || "", "fso9")}</div>`, app: () => row("ear", "AI 음성 안내", "AI 합성", a("go", "voc9")) + row("doc", "오픈소스", "", a("go", "oss9")) + row("doc", "약관", "", a("sto9", "law")) };
  };
  R.me = (p) => {
    if (!ph()) return oldMe(p);
    const z = S9();
    return `${top_("내 프로필")}${z.hd()}<h2 class="h2 st451">설정</h2><div class="p s6">${z.t.map(([i, n, v, k]) => `<button ${/^data/.test(k) ? k : a("go", "set9", JSON.stringify({ k }))}>${ic2(i, 30)}<b>${n}</b><small>${v}</small></button>`).join("")}</div><div class="p s6f"><button ${a("go", "set9", JSON.stringify({ k: "app" }))}>앱 정보</button><button ${a("st", "ask")}>문의하기</button><button ${a("pv", "로그아웃")}>로그아웃</button></div>`;
  };
  const N9 = { run: "러닝 화면", bell: "알림", view: "화면", wear: "옷차림과 모델", mine: "내 정보", app: "앱 정보" };
  const PV9 = { run: () => {
    const n = N(), tr = !n || S.tm9 == null || S.tm9 === "track" || !n.modes || n.modes[0].id === S.tm9, on = [n ? S.km9.v : SW.buz, n && S.km9.t, n ? S.as9 : SW.auto, n && S.cd9.on];
    if (n && N90.pv7 && !document.querySelector("#app.wide")) return `<div class="pv9 dk q76v">${N90.pv7("0:00", "0.00km", `<p>${["buz", "voice", "stop", "step"].map((k, i) => k === "voice" && !KM1V || nog() && k !== "step" ? "" : `<i class="${on[i] ? "on" : ""}">${ic2(k, 20)}</i>`).join("")}</p>`)}</div>`;
    return `<div class="pv9 dk"><svg viewBox="0 0 310 150" aria-hidden="true">${tr ? '<rect x="14" y="14" width="282" height="122" rx="61" class="t1"/><path d="M75 14h160a61 61 0 0 1 58 80" class="t2"/><circle cx="293" cy="94" r="9" class="t3"/>' : '<path d="M8 118C60 60 88 132 138 88S226 20 302 44" class="t1"/><path d="M8 118C60 60 88 132 138 88" class="t2"/><circle cx="138" cy="88" r="9" class="t3"/>'}</svg><div class="${tr ? "" : "lo"}"><b>0:00</b><span>0.00km</span></div><p>${["buz", "voice", "stop", "step"].map((k, i) => k === "voice" && !KM1V || nog() && k !== "step" ? "" : `<i class="${on[i] ? "on" : ""}">${ic2(k, 20)}</i>`).join("")}</p></div>`;
  }, bell: () => {
    const m = S.al9 || "m", x = al_x(m);
    return `<div class="pv9 nt"><small>${m === "x" ? "훈련 알림 끔" : x[3]}</small>${m === "x" ? "" : `<div>${runner ? '<span class="lg"></span>' : ""}<span><b>${x[0]} ${x[1]}</b><em>로봄</em></span></div>`}</div>`;
  }, view: () => {
    const x = al_x("m");
    return `<div class="pv9 vw"><b>${x[0]} ${x[1]}</b>${x[2] ? `<span>${x[2]}</span>` : ""}<i></i></div>`;
  }, wear: (g) => {
    const k = typeof brpic === "function" && brpic(sbr());
    if (!document.querySelector("#app.wide")) return g === 1 ? window.M90 && M90.src ? `<div class="pv9 wr g94"><img src="${M90.src("squat")}" alt=""></div>` : "" : k ? `<div class="pv9 wr w94"><img src="look/${k}.webp" alt=""></div>` : "";
    return `<div class="pv9 wr">${k ? `<img src="look/${k}.webp" alt="">` : ""}${window.M90 && M90.src ? `<img src="${M90.src("squat")}" alt="">` : ""}</div>`;
  } }, runner = 1;
  function al_x(m) {
    let k = TODAY, x = null;
    for (let i = 0; i < 14 && !x; i++) {
      k = iso(dadd(T0, i));
      x = (Plan.d[k] || []).find((y) => y.k === "run" && !y.done);
    }
    if (!x) return ["오늘", "편하게 30분", "", N5.ct("수요일 아침 8:00")];
    const d = pd(k), W = "일월화수목금토", q = W[(d.getDay() + (m === "e" ? 6 : 0)) % 7];
    return [m === "e" ? "내일" : "오늘", T9.nm9(x) + " " + x.m + "분", T9.key9 ? T9.key9(x) || "" : "", N5.ct(`${q}요일 ${m === "e" ? "저녁" : "아침"} 8:00`)];
  }
  R.set9 = (p) => {
    const z = S9(), k = p.k || "run";
    return `${top_(N9[k])}<div class="p">${PV9[k] ? PV9[k]() : ""}${k === "wear" ? `${grp("옷차림", z.wear())}${z.gym() ? grp("마네킹", z.gym()).replace(/(<\/h2>|<\/h3>)/, document.querySelector("#app.wide") ? "$1" : "$1" + PV9.wear(1).replace(/\$/g, "$$$$")) : ""}` : `<section class="sx9 one"><div>${z[k]()}</div></section>`}${k === "mine" ? `<button class="bye9" ${a("pv", "회원 탈퇴")}>회원 탈퇴</button>` : ""}</div>`;
  };
  A.th5 = (k) => {
    if (S.th === k) return;
    undo9((TH.find((t) => t[0] === k) || ["", ""])[1] + " 테마로 변경했어요", () => {
      S.th = k;
      save();
      at();
    }, at);
  };
  A.al9s = (k) => {
    if (k !== "x") S.al9p = k;
    S.al9 = k;
    SW.plan = k === "x" ? 0 : 1;
    save();
    at();
  };
  const at = () => {
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  };
  A.swo9 = (k) => {
    if (k === "c7t") S.fn7cut = S.fn7cut === 0 ? 1 : 0;
    else if (k === "v") {
      if (N()) {
        S.km9.v = S.km9.v ? 0 : 1;
        SW.buz = S.km9.v;
      } else SW.buz = SW.buz ? 0 : 1;
    } else if (k === "t") S.km9.t = S.km9.t ? 0 : 1;
    else if (k === "as") {
      if (N()) {
        S.as9 = S.as9 ? 0 : 1;
        SW.auto = S.as9;
      } else SW.auto = SW.auto ? 0 : 1;
    } else SW[k] = SW[k] ? 0 : 1;
    save();
    at();
  };
  A.who9 = (k) => {
    S.who = k;
    save();
    at();
  };
  A.mw9 = (k) => {
    if (window.M90 && M90.who) S.mw9 = k;
    else S.who = k;
    save();
    at();
  };
  A.mc9 = (k) => {
    S.mc9 = k;
    save();
    at();
  };
  A.fso9 = (k) => {
    S.fs = k || "";
    save();
    fsa();
    at();
  };
  A.cgo = (t) => {
    go("coach");
    requestAnimationFrame(() => {
      const h = [...view().querySelectorAll("h2")].find((e) => e.textContent.includes(t === "풀코스" ? "미리 듣기" : "다르게"));
      if (h) view().scrollTop += h.getBoundingClientRect().top - view().getBoundingClientRect().top - 120;
    });
  };
  for (const k of ["n9p", "n9k", "n9c"]) if (A[k]) {
    const f = A[k];
    A[k] = (...q) => {
      const r = f(...q);
      if (/^(me|set9)$/.test(cur().n)) at();
      return r;
    };
  }
  const W9_ = { topic: () => [wd5() ? "주제" : "이야기 주제", C90.tops("c9s")], talk: () => [wd5() ? "안내 빈도" : "말하는 간격", TK.map((q, j) => [wd5() ? q[0] : C90.tkn(j)]).map(([n], j) => `<button class="op9 ${S.talk === j ? "on" : ""}" aria-pressed="${S.talk === j}" ${a("ss9", "talk", j)}><b>${n}</b>${S.talk === j ? ic("check", 22) : ""}</button>`).join("")], bld: () => ["시작 전 알림", `<div class="cw">${[0, 10, 20, 30, 60].map((v) => `<button class="chip ${(S.bld || [30]).includes(v) ? "on" : ""}" aria-pressed="${(S.bld || [30]).includes(v)}" ${a("ss9", "bld", v)}>${bago(v)}</button>`).join("")}</div>`], law: () => ["약관", ["이용약관", "개인정보 처리방침", "위치기반서비스 약관"].map((n) => `<button class="li" ${a("pv", n)}><b class="f1">${n}</b>${ic("right", 18)}</button>`).join("")] };
  A.sto9 = (k) => {
    const [t, h] = W9_[k](), o = $(".sh .ss9");
    sheet(`<div class="p ss9"><h2 class="h2">${t}</h2>${h}</div>`);
    if (o) $(".sh").style.animation = "none";
  };
  A.ss9 = (k, v) => {
    if (k === "topic") {
      const i = S.topics.indexOf(v);
      i < 0 ? S.topics.push(v) : S.topics.splice(i, 1);
    } else if (k === "talk") S.talk = +v;
    else {
      v = +v;
      const L = S.bld || [30];
      S.bld = L.includes(v) ? L.filter((z) => z !== v) : [...L, v];
      if (!S.bld.length) S.bld = [30];
    }
    save();
    if (/^(me|set9)$/.test(cur().n)) at();
    A.sto9(k);
  };
  const RG = { 5: [960, 3e3, 10], 10: [1980, 5400, 15], 21: [4320, 11400, 30], 42: [9e3, 21600, 60] };
  let NW = null;
  const nowh = () => `<div class="p ss9"><h2 class="h2">내 기록</h2><div class="sg9 w">${[5, 10, 21, 42].map((d) => `<button class="${NW.d === d ? "on" : ""}" aria-pressed="${NW.d === d}" ${a("now9d", d)}>${DN[d]}</button>`).join("")}</div><b class="big9 n" id="nw9t">${hms(NW.t)}</b><input type="range" class="rg9" min="${RG[NW.d][0]}" max="${RG[NW.d][1]}" step="${RG[NW.d][2]}" value="${NW.t}" aria-label="기록" id="nw9r"><div class="row sb"><button class="ib gb" aria-label="빠르게" ${a("now9s", -1)}>${ic("minus", 22)}</button><button class="ib gb" aria-label="느리게" ${a("now9s", 1)}>${ic("plus", 22)}</button></div><button class="btn" style="margin-top:14px" ${a("now9o")}>저장</button></div>`, shn = () => {
    const o = $(".sh .ss9");
    sheet(nowh(), (r) => {
      const e = (r || document).querySelector("#nw9r");
      e.oninput = () => {
        NW.t = +e.value;
        $("#nw9t").textContent = hms(NW.t);
      };
    });
    if (o) $(".sh").style.animation = "none";
  };
  A.now9 = () => {
    const m = m9();
    NW = { d: RG[m.dist] ? m.dist : 10, t: m.now || 3600 };
    shn();
  };
  A.now9d = (d) => {
    d = +d;
    NW.t = typeof P9 !== "undefined" ? P9.tm(P9.DM[d], P9.v0(P9.DM[NW.d], NW.t)) : NW.t;
    NW.d = d;
    const [a_, b, s] = RG[d];
    NW.t = Math.max(a_, Math.min(b, Math.round(NW.t / s) * s));
    shn();
  };
  A.now9s = (q) => {
    const [a_, b, s] = RG[NW.d];
    NW.t = Math.max(a_, Math.min(b, NW.t + q * s));
    $("#nw9t").textContent = hms(NW.t);
    $("#nw9r").value = NW.t;
  };
  A.now9o = () => {
    const o = S.me9 ? { ...S.me9 } : null, p = [PR.dist, PR.now, PR.goal];
    if (PR.dist !== NW.d) PR.goal = 0;
    S.me9 = { ...S.me9 || {}, dist: NW.d, now: NW.t };
    PR.dist = NW.d;
    PR.now = NW.t;
    save();
    closeSheet();
    at();
    toast("내 기록을 변경했어요", () => {
      if (o) S.me9 = o;
      else delete S.me9;
      [PR.dist, PR.now, PR.goal] = p;
      save();
      at();
    });
  };
  A.wk9s = () => {
    const w = wkm();
    sheet(`<div class="p ss9"><h2 class="h2">주간 거리</h2><div class="mxdg">${[[0, "없음"], [10, "10km"], [20, "20km"], [30, "30km"], [50, "50km"], [70, "70km+"]].map(([v, n]) => `<button class="${w === v ? "on" : ""}" ${a("wk9o", v)}><b>${n}</b></button>`).join("")}</div></div>`);
  };
  A.wk9o = (v) => {
    S.me9 = { ...m9(), wk: +v };
    save();
    closeSheet();
    at();
  };
  {
    const f = A.prof, g = A.psv;
    A.prof = () => {
      const lp = lk9();
      if (lp) return sheet(`<div class="p"><h2 class="h2">프로필 수정</h2><div style="display:grid;place-items:center">${fav_("me", 80, ME.n)}</div><label class="row" style="margin-top:14px;background:var(--sf);border-radius:16px;padding:0 16px"><span class="mut b" style="width:52px">이름</span><input id="mn" class="f1" value="${esc(ME.n)}" maxlength="10" style="height:52px;font-weight:700"></label><div style="margin-top:8px">${row("flag", "내 기록", `${DN[lp.p.dist] || ""} ${hms(lp.p.r || lp.p.goal)}`.trim(), a("lk9", "g7e"))}${swl(ph() ? [["pub", "기록 공개"], ["feed", "검색 허용"]] : [["pub", "내 기록 보여 주기"], ["feed", "피드에서 나를 찾을 수 있게"]])}</div><button class="btn" style="margin-top:12px" ${a("psn9")}>저장</button></div>`);
      if (S.me9 && RNG[S.me9.dist]) {
        PR.dist = S.me9.dist;
        PR.now = S.me9.now;
      }
      return f();
    };
    A.psv = () => {
      g();
      if (S.me9 && PR.now) {
        S.me9 = { ...S.me9, dist: PR.dist, now: PR.now };
        save();
        if (/^(me|set9)$/.test(cur().n)) re();
      }
    };
  }
  A.psn9 = () => {
    ME.n = $("#mn").value.trim() || ME.n;
    save();
    closeSheet();
    re();
    toast("저장했어요");
  };
  R.voc9 = () => `${top_("AI 음성 안내")}<div class="p ab9"><p>코치 목소리는 모두 AI가 만든 합성 음성이에요.</p><p>진짜 사람의 목소리가 아니에요.</p></div>`;
  R.oss9 = () => `${top_("오픈소스")}<div class="p ab9">${[["지도와 코스 길", "© OpenStreetMap 기여자", "ODbL 1.0"], ["시도와 동네 경계", "통계청 SGIS 행정동 경계, vuski/admdongkor가 가공", "공공누리 제1유형, CC BY 4.0"], ["이웃 나라 모양", "Natural Earth", "공개 자료(Public Domain)"], ["높낮이", "Terrain Tiles(Mapzen), SRTM(NASA, USGS)", "공개 자료(Public Domain)"], ["글꼴", "Noto Sans KR, Noto Serif KR, Black Han Sans, Barlow Condensed", "SIL OFL 1.1"], ["움직이는 몸 그림", "three.js", "MIT"]].map(([t, n, l]) => `<div class="os9"><b>${t}</b><span>${n}</span><small>${l}</small></div>`).join("")}</div>`;
  {
    const f = R.coach;
    R.coach = (...x) => f(...x).replace(/<p class="p s13 mut"[^>]*>AI 합성 음성<\/p>/, "");
  }
  const PV = [["today", "오늘"], ["train", "훈련"], ["find", "코스"], ["meet", "모임"]];
  const oT = R.theme, oMT = Mn.theme;
  R.theme = (p) => {
    if (!ph()) return oT(p);
    const v = ST.pv || "train";
    return `${top_("테마")}<div class="p" style="margin-top:4px">${seg9(PV, v, "thv")}</div><div id="thp" class="thp">${TH.map(([k, n]) => `<button aria-label="${n} 테마" aria-pressed="${S.th === k}" ${a("thp", k)}><span class="thf ${S.th === k ? "on" : ""}"><span class="app thm" data-th="${k}" data-tab="${v}" inert aria-hidden="true"></span></span><b class="tn9">${ic("check", 22)}${n}</b></button>`).join("")}</div>`;
  };
  const setth = (k) => {
    if (S.th === k) return;
    S.th = k;
    save();
    const ap = $("#app");
    ap.dataset.th = k;
    typeof pal === "function" && pal();
    [...$("#thp").children].forEach((b, i) => {
      const o = TH[i][0] === k;
      b.setAttribute("aria-pressed", o);
      b.querySelector(".thf").classList.toggle("on", o);
    });
  };
  Mn.theme = (v, p) => {
    if (!ph()) return oMT(v, p);
    const h = S.th, q = ST.pv || "train", ft = FT.t, tt = TS.t, mt = MT.t, go_ = { today: () => R.today({}), train: () => R.train({ t: "cal" }), find: () => R.find({ t: "course" }), meet: () => R.meet({ t: "jm" }) }[q];
    const box = $("#thp");
    $$(".thm").forEach((e) => {
      S.th = e.dataset.th;
      let H = "";
      try {
        H = go_();
      } catch (x) {
      }
      e.innerHTML = `<span style="display:block;padding-top:14px">${H}</span><span class="tbar">${[["today", "오늘", "sun"], ["train", "훈련", "cal"], 0, ["find", "대회 코스", "flag"], ["meet", "모임", "ppl"]].map((x) => x ? `<span ${x[0] === q ? 'class="on"' : ""}>${ic(x[2], 24)}${x[1]}</span>` : `<i>${ic("play", 26, 1)}</i>`).join("")}</span>`;
      $$(".fix", e).forEach((x) => x.remove());
      $$("[data-a]", e).forEach((x) => x.removeAttribute("data-a"));
      if (q === "today") {
        const c = e.querySelector(".sky2>canvas"), s = e.querySelector(".sks");
        if (c && s) {
          const L = SKL(), y0 = s.offsetTop;
          try {
            const z = Scene(c, L.map((x) => ({ ...x, x: SKX(x.h) })), { base: y0 + SKB, top: y0 - 4, mx: 78, snow: L.some((x) => x.sn), shade: y0 + 40, sx: 46, sy: y0 + 22, still: 1 });
            e.querySelectorAll(".skm").forEach((m) => m.style.top = Math.max(96, z.wy(SKX(+m.dataset.m + 0.5)) - y0 - 23) + "px");
          } catch (x) {
          }
        }
        ddraw(e, 1);
      }
      if (q === "find") M9.load().then(() => {
        const c = e.querySelector("#mxv"), l = e.querySelector("#mxl");
        if (!c) return;
        const th = e.dataset.th, V = { w: 390, h: 800, z: 12.3, x: 0, y: 0 };
        [V.x, V.y] = M9.pj(37.548, 126.905);
        l.style.cssText = "left:0;top:0;width:390px;height:800px";
        c.style.cssText = "width:100%;height:100%";
        {
          const z = e.querySelector("#mxrs");
          if (z) z.style.top = "100px";
        }
        const f = (n) => {
          const k = S.th;
          S.th = th;
          M9.draw(c, V, { me: M9.pj(...HERE), ...window.RC5 ? { P: RC5.pal() } : {} });
          S.th = k;
          if (n && M9.need(V) && c.isConnected) setTimeout(() => f(n - 1), 160);
        };
        f(20);
      });
      if (q !== "find") $$("[id]", e).forEach((x) => x.removeAttribute("id"));
    });
    S.th = h;
    FT.t = ft;
    TS.t = tt;
    MT.t = mt;
    const i = TH.findIndex((x) => x[0] === S.th), W = () => box.children[1].offsetLeft - box.children[0].offsetLeft;
    box.scrollLeft = i * W();
    ST.tgo = 0;
    ["pointerdown", "wheel"].forEach((z) => box.addEventListener(z, () => ST.tgo = 0, { passive: true }));
    let on = 0, t;
    setTimeout(() => on = 1, 80);
    box.addEventListener("scroll", () => {
      if (!on) return;
      cancelAnimationFrame(t);
      t = requestAnimationFrame(() => {
        if (!box.isConnected || !(W() > 0) || ST.tgo) return;
        const j = Math.max(0, Math.min(TH.length - 1, Math.round(box.scrollLeft / W())));
        setth(TH[j][0]);
      });
    }, { passive: true });
  };
  {
    const o = A.thp;
    A.thp = (k) => {
      if (!ph()) return o(k);
      const b = $("#thp"), i = TH.findIndex((x) => x[0] === k);
      ST.tgo = 1;
      setth(k);
      clearTimeout(ST.tgt);
      ST.tgt = setTimeout(() => {
        const c = $("#thp");
        if (c && ST.tgo && c.children[1]) c.scrollLeft = TH.findIndex((x) => x[0] === S.th) * (c.children[1].offsetLeft - c.children[0].offsetLeft);
      }, 900);
      b.scrollTo({ left: i * (b.children[1].offsetLeft - b.children[0].offsetLeft), behavior: "smooth" });
    };
    const v = A.thv;
    A.thv = (k) => {
      if (!ph()) return v(k);
      ST.pv = k;
      re();
    };
  }
  const big = (v) => v <= 13 ? 16 : v < 14 ? 16.5 : v <= 14 ? 17 : v <= 15 ? 18 : v < 16 ? 19 : v <= 17 ? 20 : v <= 18 ? 21 : v <= 19 ? 22 : v <= 20 ? 23 : v <= 22 ? 25 : v <= 24 ? 27 : v, NOB = /#lbar|\.side|\.lth|\.lg\b|\.thm|\.tbar|zi9/;
  let made = 0;
  const mkfs = () => {
    const n = document.styleSheets.length;
    if (made === n && $("#fs9")) return;
    made = n;
    $("#fs9")?.remove();
    const o = [], P = ".app[data-fs=big] ", sel = (s) => s.split(",").map((z) => z.trim()).filter((z) => z && !NOB.test(z) && !/^(html|body|\*)/.test(z)).map((z) => /^#app/.test(z) ? z.replace("#app", "#app[data-fs=big]") : /^\.app\b/.test(z) ? z.replace(".app", ".app[data-fs=big]") : P + z).join(","), walk = (R_, m) => {
      for (const r of R_) {
        if (r.cssRules && r.conditionText) {
          walk(r.cssRules, r.conditionText);
          continue;
        }
        if (!r.style || !r.selectorText) continue;
        const f = r.style.fontSize, v = /^[\d.]+px$/.test(f) ? parseFloat(f) : 0;
        if (!v) continue;
        const b = big(v);
        if (b === v) continue;
        const s = sel(r.selectorText);
        if (!s) continue;
        const l = `${s}{font-size:${b}px${r.style.getPropertyPriority("font-size") ? "!important" : ""}}`;
        o.push(m ? `@media ${m}{${l}}` : l);
      }
    };
    for (const s of document.styleSheets) {
      try {
        walk(s.cssRules);
      } catch (e2) {
      }
    }
    for (const v of [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 18, 19, 20, 22, 24]) o.push(`${P}[style*="font-size:${v}px"]{font-size:${big(v)}px!important}`);
    const e = document.createElement("style");
    e.id = "fs9";
    e.textContent = `.app[data-fs=big]{font-size:20px}.app[data-fs=big] .thm{font-size:16px}` + o.join("");
    document.head.append(e);
    made = document.styleSheets.length;
  };
  const fsa = () => {
    const p = $("#app");
    if (!p) return;
    if (S.fs === "big" && ph()) {
      mkfs();
      p.dataset.fs = "big";
    } else delete p.dataset.fs;
  };
  if (S.fs === void 0 && parseFloat(getComputedStyle(document.documentElement).fontSize) >= 19) S.fs = "big";
  {
    const f = paint;
    paint = function(x) {
      fsa();
      return f(x);
    };
  }
  addEventListener("load", () => {
    made = 0;
    fsa();
  });
  fsa();
  window.FS9 = fsa;
})();
{
  let q = 0;
  const L = /* @__PURE__ */ new Map();
  window.M9map = (c, w, h, wd = 6) => {
    const id = "m9_" + ++q;
    L.set(id, [c, w, h, wd]);
    requestAnimationFrame(() => {
      for (const [k, [c2, w2, h2, wd2]] of L) {
        L.delete(k);
        const e = document.getElementById(k);
        if (!e) continue;
        M9.load().then(() => {
          const P = c2.p.map((v) => M9.pj(v[0], v[1])), X = P.map((v) => v[0]), Y = P.map((v) => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.min((w2 - 56) / Math.max(1, x1 - x0), (h2 - 56) / Math.max(1, y1 - y0)), V = { w: w2, h: h2, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(9, Math.min(16, 15 + Math.log2(s))) }, f = (n) => {
            if (!e.isConnected) return;
            M9.draw(e, V, { bare: 1, after: top });
            top();
            if (n && M9.need(V)) setTimeout(() => f(n - 1), 150);
          }, top = () => {
            const g = e.getContext("2d"), k2 = 2 ** (V.z - 15);
            g.save();
            g.setTransform(e.width / w2, 0, 0, e.height / h2, 0, 0);
            g.lineJoin = g.lineCap = "round";
            if (window.MK99) {
              const p = [];
              P.forEach((v) => p.push(w2 / 2 + (v[0] - V.x) * k2, h2 / 2 + (v[1] - V.y) * k2));
              if (c2.l) p.push(p[0], p[1]);
              MK99.mini(g, p, CG(c2.k), wd2, !c2.l);
            } else for (const [a_, b] of [["#fff", wd2 * 1.8], ["#ff3d26", wd2]]) {
              g.beginPath();
              P.forEach((v, i) => g[i ? "lineTo" : "moveTo"](w2 / 2 + (v[0] - V.x) * k2, h2 / 2 + (v[1] - V.y) * k2));
              g.strokeStyle = a_;
              g.lineWidth = b;
              g.stroke();
            }
            g.restore();
          };
          f(20);
        });
      }
    });
    return `<canvas id="${id}" style="position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px"></canvas>`;
  };
}
