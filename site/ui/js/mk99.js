window.MK99 = (() => {
  const LT = { w: "#08698f", p: "#2b7a34", t: "#7b2cb5", m: "#6e3406", ld: "#1b0f45", cs: "#fff", veil: 0.44 }, DK = { glow: 1, w: "#5fd3f3", p: "#8adf7f", t: "#dca6ff", m: "#f2ba74", ld: "#f1f2f8", cs: "#0c0e14", veil: 0.42 }, C = (th) => THT[th || S.th] && !document.querySelector("#app.wide") ? LT : { white: LT, poster: LT, track: { ...LT, cs: "#fffdf7" }, black: DK, neon: { ...DK, cs: "#080d26" } }[th || S.th] || LT, kd = (c) => {
    let k = CG(c.k);
    if (k === "t" && c.km > 0.65) k = c.t9 & 8 ? "w" : "p";
    else if (k === "p" && /한강/.test(c.n)) k = "w";
    return k;
  }, GL = { w: "gw", p: "gp", t: "gt", m: "gm" }, KN = { w: "물가", p: "공원", t: "트랙", m: "산길" };
  let H9 = null;
  const rise = () => {
    if (H9 === null) {
      H9 = 0;
      fetch("data/m90/h.json").then((r) => r.json()).then((j) => {
        H9 = j;
        if (window.MX9 && document.getElementById("mxv")) MX9.render();
      }).catch(() => {
      });
    }
    return H9 || {};
  };
  const FF = () => S.fs === "big" && document.querySelector(".app[data-fs=big]") ? 1.16 : 1, hyp = Math.hypot, kf = (v) => (v >= 10 && v % 1 < 0.05 ? Math.round(v) : +v.toFixed(1)) + "km";
  const rs = (p, s) => {
    const o = [];
    let r = 0, x = p[0], y = p[1];
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - x, dy = p[i + 1] - y, l = hyp(dx, dy);
      if (l < 0.01) continue;
      while (r <= l) {
        o.push([x + dx * r / l, y + dy * r / l]);
        r += s;
      }
      r -= l;
      x = p[i];
      y = p[i + 1];
    }
    if (o.length < 2) o.push([x + 0.1, y]);
    const n = o.length;
    for (let i = 0; i < n; i++) {
      const a2 = o[Math.max(0, i - 2)], b = o[Math.min(n - 1, i + 2)], l = hyp(b[0] - a2[0], b[1] - a2[1]) || 1;
      o[i][2] = -(b[1] - a2[1]) / l;
      o[i][3] = (b[0] - a2[0]) / l;
    }
    return o;
  };
  const flat = (q) => {
    const o = [];
    for (const v of q) o.push(v[0], v[1]);
    return o;
  }, pth = (g, p) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g[i ? "lineTo" : "moveTo"](p[i], p[i + 1]);
  };
  const fit = (c, T) => {
    if (!T) return [0, kf(c.km), 0];
    let b = [0, kf(c.km), 0];
    const t = (v, s, w) => {
      const f = (1 - Math.min(1, Math.abs(v - T) / T * 2.5)) * w;
      if (f > b[0]) b = [f, s, v];
    };
    t(c.km, (c.l ? "한 바퀴 " : "한쪽 ") + kf(c.km), c.l ? 1 : 0.6);
    if (!c.l) t(c.km * 2, "왕복 " + kf(c.km * 2), 1);
    else for (let n = 2; n <= (kd(c) === "t" ? 30 : 4); n++) t(c.km * n, n + "바퀴 " + kf(c.km * n), kd(c) === "t" ? 0.7 : 0.95 - 0.05 * n);
    return b;
  };
  const deco = (g, q, k, w, col) => {
    if (w < 5.5 && k !== "p") return;
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = Math.max(1.3, w * 0.17);
    const n = q.length;
    if (k === "t") {
      pth(g, flat(q));
      g.stroke();
    } else if (k === "p") {
      g.beginPath();
      const r = w < 5.5 ? w * 0.26 : w * 0.18, s = w < 5.5 ? 4 : 6;
      for (let i = 3; i < n; i += s) {
        g.moveTo(q[i][0] + r, q[i][1]);
        g.arc(q[i][0], q[i][1], r, 0, 7);
      }
      g.fill();
    } else if (k === "m") {
      const A = w * 0.56;
      g.lineCap = "butt";
      g.lineWidth = Math.max(2, w * 0.3);
      g.beginPath();
      for (let i = 5; i < n - 3; i += 7) {
        const [x, y, a2, b] = q[i];
        g.moveTo(x + a2 * A, y + b * A);
        g.lineTo(x - a2 * A, y - b * A);
      }
      g.stroke();
      g.lineCap = "round";
    } else {
      const A = w * 0.2, L = 7;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a2 = Math.sin(i / L * Math.PI * 2) * A;
        g[i ? "lineTo" : "moveTo"](q[i][0] + q[i][2] * a2, q[i][1] + q[i][3] * a2);
      }
      g.stroke();
    }
  };
  const ribbon = (g, q, k, w, P, o = {}) => {
    const p = flat(q);
    g.save();
    g.lineJoin = g.lineCap = "round";
    g.globalAlpha = 1;
    pth(g, p);
    if (!o.flat && P.glow) {
      g.save();
      g.globalAlpha = 0.3;
      g.shadowColor = P[k];
      g.shadowBlur = 16;
      g.strokeStyle = P[k];
      g.lineWidth = w + 7;
      g.stroke();
      g.restore();
    }
    if (!o.flat) {
      g.shadowColor = "rgba(10,14,30,.28)";
      g.shadowBlur = 5;
      g.shadowOffsetY = 1.5;
    }
    g.strokeStyle = P.cs;
    g.lineWidth = w + Math.max(3, w * 0.5) + (o.gap || 0);
    g.stroke();
    g.shadowColor = "transparent";
    g.strokeStyle = P[k];
    g.lineWidth = w;
    g.stroke();
    deco(g, q, k, w, P.cs);
    g.restore();
  };
  const mini = (g, p, k, w, ends) => {
    const P = C(), q = rs(p, 2);
    ribbon(g, q, k, w < 5 ? w : Math.max(6, w), P);
    if (ends) {
      for (const [v, f, s] of [[q.at(-1), P[k], P.cs], [q[0], P.cs, P[k]]]) {
        g.beginPath();
        g.arc(v[0], v[1], Math.max(4, w * 0.75), 0, 7);
        g.fillStyle = f;
        g.fill();
        g.strokeStyle = s;
        g.lineWidth = Math.max(2, w * 0.4);
        g.stroke();
      }
    }
  };
  const tag = (c) => `<em class="k99t k${kd(c)}">${ic(GL[kd(c)], 16)}<span>${esc(c.n)}</span><b>${kf(c.km)}</b></em>`;
  const arrow = (g, q, S9, w, col) => {
    g.save();
    g.strokeStyle = col;
    g.lineWidth = Math.max(2.8, w * 0.3);
    g.lineCap = g.lineJoin = "round";
    const s = w * 0.46, D9 = [];
    for (let j = 1; j < S9.length; j++) {
      const a2 = S9[j - 1], b = S9[j], m = Math.max(1, Math.round((b - a2) * 2 / 58));
      for (let i = 0; i < m; i++) {
        const v0 = Math.round(a2 + (b - a2) * (i + 0.5) / m), v = (() => {
          let z = null, zb = 0.72;
          for (let t = Math.max(a2 + 9, v0 - 22); t <= Math.min(b - 9, v0 + 22); t++) {
            const p = q[t - 6], n = q[t + 6], h = q[t];
            if (!h || !p || !n) continue;
            const e = p[2] * n[2] + p[3] * n[3] - Math.abs(t - v0) * 4e-3;
            if (e > zb) {
              zb = e;
              const l = hyp(n[0] - p[0], n[1] - p[1]) || 1;
              z = [h[0], h[1], -(n[1] - p[1]) / l, (n[0] - p[0]) / l];
            }
          }
          return z;
        })();
        if (!v || (b - a2) * 2 / m < 22 || D9.some((t) => hyp(t[0] - v[0], t[1] - v[1]) < w * 3.2)) continue;
        D9.push(v);
        const [x, y, nx, ny] = v, tx = ny, ty = -nx;
        g.beginPath();
        g.moveTo(x - tx * s * 0.7 + nx * s, y - ty * s * 0.7 + ny * s);
        g.lineTo(x + tx * s * 0.8, y + ty * s * 0.8);
        g.lineTo(x - tx * s * 0.7 - nx * s, y - ty * s * 0.7 - ny * s);
        g.stroke();
      }
    }
    g.restore();
  }, chev = (g, q, w, col, gap, no = []) => {
    g.save();
    g.strokeStyle = col;
    g.lineWidth = Math.max(2.2, w * 0.24);
    g.lineCap = g.lineJoin = "round";
    const s = w * 0.34, n = Math.max(4, Math.round(gap / 2));
    for (let i = n >> 1; i < q.length - 3; i += n) {
      const [x, y, nx, ny] = q[i], tx = ny, ty = -nx;
      if (no.some((v) => hyp(v[0] - x, v[1] - y) < 16)) continue;
      g.beginPath();
      g.moveTo(x - tx * s + nx * s, y - ty * s + ny * s);
      g.lineTo(x + tx * s * 0.8, y + ty * s * 0.8);
      g.lineTo(x - tx * s - nx * s, y - ty * s - ny * s);
      g.stroke();
    }
    g.restore();
  };
  const PI = {}, disc = (g, x, y, r, k, P) => {
    g.beginPath();
    k === "m" ? g.roundRect(x - r * 0.94, y - r * 0.94, r * 1.88, r * 1.88, r * 0.42) : g.arc(x, y, r, 0, 7);
    g.fillStyle = P[k];
    g.fill();
    g.lineWidth = 1.8;
    g.strokeStyle = P.cs;
    g.stroke();
    const z = r * 1.36 / 24;
    g.save();
    g.translate(x - 12 * z, y - 12 * z);
    g.scale(z, z);
    g.lineWidth = Math.min(3.2, 1.7 / z);
    g.lineCap = g.lineJoin = "round";
    g.stroke(PI[k] = PI[k] || new Path2D(IC[GL[k]]));
    g.restore();
  };
  const shp = (c, w, h, p) => {
    const u = M9.cu(c).u, b = c.b, s = Math.min((w - 2 * p) / Math.max(20, b[2] - b[0]), (h - 2 * p) / Math.max(20, b[3] - b[1])), q = [];
    let lx = -9, ly = -9;
    for (let i = 0; i < u.length; i += 2) {
      const x = (u[i] - c.cx) * s + w / 2, y = (u[i + 1] - c.cy) * s + h / 2;
      if (hyp(x - lx, y - ly) < 1.2 && i < u.length - 2) continue;
      q.push(x.toFixed(1) + " " + y.toFixed(1));
      lx = x;
      ly = y;
    }
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path class="o" d="M${q.join("L")}${c.l ? "Z" : ""}"/>${kd(c) === "t" ? `<path class="i" d="M${q.join("L")}Z"/>` : ""}</svg>`;
  };
  const lanes = (R, w) => {
    const cs = 7, G = /* @__PURE__ */ new Map(), key = (x, y) => Math.round(x / cs) * 1e5 + Math.round(y / cs), near = (x, y, d) => {
      const i = Math.round(x / cs), j = Math.round(y / cs);
      for (let a2 = -2; a2 < 3; a2++) for (let b = -2; b < 3; b++) {
        const L = G.get((i + a2) * 1e5 + j + b);
        if (L) {
          for (const p of L) if (hyp(p[0] - x, p[1] - y) < d) return 1;
        }
      }
      return 0;
    }, s = w + Math.max(3, w * 0.5) - 1;
    for (const r of R) {
      const q = r.q, n = q.length, m = q.map((v) => near(v[0], v[1], s * 0.9)), cn = m.reduce((a2, b) => a2 + b, 0);
      let use = q;
      if (cn > 5 && !(r.c && r.c.l)) {
        const W = 9, sm = new Float32Array(n);
        let a2 = 0;
        for (let i = -W; i < n; i++) {
          if (i + W < n && i + W >= 0) a2 += m[i + W];
          if (i - W - 1 >= 0) a2 -= m[i - W - 1];
          if (i >= 0) sm[i] = Math.min(1, a2 / (W + 1));
        }
        let bs = 1e9;
        for (const d of [s, -s, 2 * s, -2 * s, 0]) {
          const t = q.map((v, i) => [v[0] + v[2] * d * sm[i], v[1] + v[3] * d * sm[i], v[2], v[3]]), f = t.reduce((z, v) => z + near(v[0], v[1], s * 0.75), 0) + Math.abs(d) / s * n * 0.02;
          if (f < bs) {
            bs = f;
            use = t;
          }
        }
      }
      r.q = use;
      for (const v of use) {
        const t = key(v[0], v[1]);
        (G.get(t) || G.set(t, []).get(t)).push(v);
      }
    }
  };
  const group = (L, k, XY, RX, RY) => {
    const G = [], g = /* @__PURE__ */ new Map();
    for (const c of L) {
      const [x, y] = XY(c), i = Math.floor(x * k / RX), j = Math.floor(y * k / RY);
      let t = null;
      for (let a2 = -1; a2 < 2 && !t; a2++) for (let b = -1; b < 2 && !t; b++) for (const h of g.get((i + a2) * 1e6 + j + b) || []) if (Math.abs(h.x - x) * k < RX && Math.abs(h.y - y) * k < RY) {
        t = h;
        break;
      }
      if (t) t.L.push(c);
      else {
        t = { L: [c], x, y };
        G.push(t);
        const n = i * 1e6 + j;
        (g.get(n) || g.set(n, []).get(n)).push(t);
      }
    }
    for (const t of G) {
      let x = 0, y = 0;
      for (const c of t.L) {
        const p = XY(c);
        x += p[0];
        y += p[1];
      }
      t.x = x / t.L.length;
      t.y = y / t.L.length;
    }
    return G;
  };
  const GN = /^(중앙|호수|근린|체육|생활|시민|종합|어린이|수변|문화|역사|생태|레포츠|가족|송림|충혼탑|현충|시립|도립|군립|국민|행복|희망|미래|평화|새마을|강변|하천|둘레길|산책로|숲길|무궁화|명품)(체육|생활|공원|숲|길)*$|(시|군|구|동|읍|면|리|트랙|근린공원|체육공원|운동장)$/;
  const base = (c) => {
    let n = c.n.replace(/\(.*?\)|\[.*?\]/g, "").trim();
    if (/^이름 ?없/.test(n)) return "";
    if (/한강/.test(n) && kd(c) === "w") return "한강";
    const m = /^(서울둘레길|북한산둘레길|해파랑길|남파랑길|서해랑길|제주올레|올레길|지리산둘레길|갈맷길|평화누리길|경기둘레길|무등산|대구올레|[가-힣]{1,3}천)(?=[ \d]|$)/.exec(n);
    if (m) return m[1];
    const m9 = /^[가-힣]{2,4} (?!생태공원|환경공원|근린공원|시민공원|체육공원)([가-힣]{2,6}(?:공원|파크))(?= |$)/.exec(n);
    if (m9) return m9[1];
    const t = n.split(" ")[0];
    return t.length < 2 || t.length > 7 || /^\d/.test(t) || GN.test(t) ? "" : t;
  };
  const known = (L) => {
    const N = {};
    for (const c of L) {
      const b = base(c);
      if (!b) continue;
      const k = kd(c), o = N[b + c.s9] = N[b + c.s9] || { n: b, v: 0, L: [], k: {} };
      o.L.push(c);
      o.v += (k === "t" ? 0.1 : k === "p" ? 0.55 : 1) * Math.sqrt(Math.min(c.km, 12)) + (k === "w" ? 0.7 : 0);
      o.k[k] = (o.k[k] || 0) + 1;
    }
    return Object.values(N).filter((o) => /[가-힣]/.test(o.n)).map((o) => {
      o.v *= 1 + 0.25 * Math.min(6, o.L.length - 1);
      const x = o.L.reduce((a2, c) => a2 + c.cx, 0) / o.L.length, y = o.L.reduce((a2, c) => a2 + c.cy, 0) / o.L.length;
      const m = o.L.reduce((a2, c) => hyp(c.cx - x, c.cy - y) < hyp(a2.cx - x, a2.cy - y) ? c : a2);
      o.x = m.cx;
      o.y = m.cy;
      o.kk = Object.entries(o.k).sort((a2, b) => b[1] - a2[1])[0][0];
      return o;
    }).sort((a2, b) => b.L.length + b.v * 0.12 - a2.L.length - a2.v * 0.12);
  };
  const sn = (c) => {
    const n = c.n.replace(/\(.*?\)/g, "").replace(/근린공원$/, "공원").trim();
    if (/한강/.test(n) && kd(c) === "w" && !/한강공원/.test(n)) return "한강";
    const t = n.split(" ")[0];
    return /(시|군|구)$/.test(t) && t.length < 5 ? "" : t.length > 8 ? "" : t;
  };
  const hit = (a2, b, m = 0) => a2[0] < b[2] + m && a2[2] > b[0] - m && a2[1] < b[3] + m && a2[3] > b[1] - m;
  let LS = /* @__PURE__ */ new Map(), last = /* @__PURE__ */ new Set(), lm = "", mc = null, ly9 = null;
  const tw = (t, f) => {
    mc = mc || document.createElement("canvas").getContext("2d");
    mc.font = f + ' "Noto Sans KR",sans-serif';
    return mc.measureText(t).width;
  };
  const kml = (c) => c.l ? "한 바퀴 " + kf(c.km) : "왕복 " + kf(c.km * 2), nm9 = (c) => {
    const n = (sn(c) || "").replace(/[\[\]()]/g, "").trim();
    return !n || /^이름/.test(n) ? kd(c) === "t" ? "트랙" : c.c || KN[kd(c)] : n;
  };
  const seat = (A, w, h, o) => {
    let bb = null;
    const hw = w / 2, hh = h / 2, D = [[0, -hh - 15, 0], [0, hh + 15, 1], [hw * 0.62, -hh - 13, 0.6], [-hw * 0.62, -hh - 13, 0.6], [hw * 0.62, hh + 13, 1.4], [-hw * 0.62, hh + 13, 1.4], [hw + 15, 0, 1.4], [-hw - 15, 0, 1.4], [hw + 13, -hh - 9, 1.8], [-hw - 13, -hh - 9, 1.8], [hw + 13, hh + 9, 2], [-hw - 13, hh + 9, 2], [0, -hh - 36, 2.4], [0, hh + 36, 2.6], [0, -hh - 62, 3.4], [0, hh + 62, 3.6], [hw + 34, 0, 2.6], [-hw - 34, 0, 2.6], [hw * 0.7, -hh - 36, 2.8], [-hw * 0.7, -hh - 36, 2.8], [hw * 0.7, hh + 36, 3], [-hw * 0.7, hh + 36, 3]];
    A.forEach((v, i) => {
      if (o.B.some((q) => v[0] > q[0] - 7 && v[0] < q[2] + 7 && v[1] > q[1] - 7 && v[1] < q[3] + 7)) return;
      for (const [dx, dy, c0] of D) {
        const x0 = v[0] + dx, x = Math.abs(dx) < hw ? Math.max(o.I[0] + hw + 1, Math.min(o.I[2] - hw - 1, x0)) : x0, y = v[1] + dy, b = [x - hw, y - hh, x + hw, y + hh];
        if (Math.abs(x - v[0]) > hw - 14 && x !== x0 || b[0] < o.I[0] || b[2] > o.I[2] || b[1] < o.I[1] || b[3] > o.I[3]) continue;
        const t = [b[0], y - 25, b[2], y + 25];
        if (o.B.some((q) => hit(q, t, 5)) || o.AV.some((q) => hit(q, b, 2))) continue;
        if ((Math.abs(dx) > hw + 20 || Math.abs(dy) > hh + 20) && o.B.some((q) => [0.3, 0.55].some((t2) => {
          const X = v[0] + dx * t2, Y = v[1] + dy * t2;
          return X > q[0] && X < q[2] && Y > q[1] && Y < q[3];
        }))) continue;
        if (Math.abs(dy) > hh && o.AV.some((q) => [0.25, 0.5, 0.75].some((t2) => {
          const X = v[0], Y = v[1] + dy * t2;
          return X > q[0] - 6 && X < q[2] + 6 && Y > q[1] - 6 && Y < q[3] + 6;
        }))) continue;
        let e = c0 + (v[4] || 0) + o.cost(b);
        if (bb && e >= bb.e) continue;
        if (o.sd) {
          const l = hyp(x - v[0], y - v[1]) || 1;
          e += (1 - ((x - v[0]) * o.sd[0] + (y - v[1]) * o.sd[1]) / l) * 1.3;
        }
        if (o.lc) e += o.lc(v, Math.max(b[0] + 14, Math.min(b[2] - 14, v[0])), Math.max(b[1], Math.min(b[3], v[1])));
        if (!bb || e < bb.e) bb = { x, y, e, b: t, v };
      }
    });
    return bb;
  };
  const thin = (r, w) => {
    if (!r.c.l) return w;
    const q = r.q;
    let A = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < q.length; i++) {
      const a2 = q[i], b = q[(i + 1) % q.length];
      A += a2[0] * b[1] - b[0] * a2[1];
    }
    const t = Math.abs(A) / Math.max(1, q.length * 2);
    return t < w * 2.3 ? Math.max(3.4, Math.min(w, w * 0.55)) : w;
  };
  const tail = (g, r, P, col, sm) => {
    const x = Math.max(r.x - r.w / 2 + 14, Math.min(r.x + r.w / 2 - 14, r.v[0])), y = r.y;
    for (const [c, w] of [[P.cs, 4.6], [P.ld, 1.7]]) {
      g.beginPath();
      g.moveTo(r.v[0], r.v[1]);
      g.lineTo(x, y);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    if (sm === 2) {
      if (!r.sm) {
        g.beginPath();
        g.arc(r.v[0], r.v[1], 3, 0, 7);
        g.fillStyle = P.ld;
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = P.cs;
        g.stroke();
      }
      return;
    }
    g.beginPath();
    g.arc(r.v[0], r.v[1], sm ? 4 : 4.6, 0, 7);
    g.fillStyle = sm ? col : P.cs;
    g.fill();
    g.lineWidth = sm ? 1.8 : 2.6;
    g.strokeStyle = sm ? P.cs : col;
    g.stroke();
  };
  const onw = (q, w) => {
    const o = [], m = Math.max(4, Math.round(w / 2));
    for (let i = 0; i < q.length; i += m) o.push([q[i][0] - w / 2 - 1, q[i][1] - w / 2 - 1, q[i][0] + w / 2 + 1, q[i][1] + w / 2 + 1]);
    return o;
  }, rim = (o) => [[-99, -99, o.W + 99, o.inner[1] - 2], [-99, o.inner[3] + 2, o.W + 99, o.H + 99], ...o.vx ? o.vx.map((x) => [x - 1, -99, x + 1, o.H + 99]) : [], ...o.avoid || []], crd = (I) => [I[0] - 8, I[3] - 26 * FF(), I[0] + (FF() > 1 ? 148 : 124), I[3] + 8];
  const nk = (n, k) => /(천|강|호수|호|해변|해안)$|해변|호수/.test(n) ? "w" : /(산|봉|재|둘레길|누리길|숲길|트레일)$/.test(n) ? "m" : /공원$/.test(n) ? "p" : k;
  function scene(o) {
    const P = C(), k = 2 ** (o.z - 15), z = o.z, X = (x) => (x - o.x) * k + o.W / 2, Y = (y) => (y - o.y) * k + o.H / 2, I = o.inner, B = [], html = [], G = [], seen = /* @__PURE__ */ new Set(), NM = o.names || [], F = FF(), AV = (o.avoid || []).concat([crd(o.inner)]).concat(o.me ? [[X(o.me.x) - 14, Y(o.me.y) - 14, X(o.me.x) + 14, Y(o.me.y) + 14]] : []);
    const pos = (x, y) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, ap = (id) => {
      seen.add(id);
      return last.has(id) ? "" : " k9in";
    }, OK = o.ok || (() => 1), nms = (b) => NM.reduce((n, q) => n + (hit(q, b) ? q[4] ? 9 : 1 : 0), 0);
    const V = o.L.filter((c) => c !== o.sel && X(c.b[2]) > -20 && X(c.b[0]) < o.W + 20 && Y(c.b[3]) > -20 && Y(c.b[1]) < o.H + 20);
    if (o.sel) return one(o, P, k, X, Y);
    if (z < (o.ring === 5 ? 9.6 : 10.3)) {
      const RV = o.n0 && [X(o.n0[0]) - 20, Y(o.n0[1]) + 11, X(o.n0[0]) + 20, Y(o.n0[1]) + 35];
      if (RV) B.push(RV);
      const one9 = new Set(V.filter(OK).map((c) => c.s9)).size === 1, D9 = [];
      let D = [];
      for (const c of V) {
        if (!OK(c)) continue;
        const x = X(c.cx), y = Y(c.cy);
        if (x < I[0] || y < I[1] || x > I[2] || y > I[3]) continue;
        let h = null, bd = 34 * F;
        for (const t of D) {
          const d = hyp(t.x - x, t.y - y);
          if (d < bd) {
            bd = d;
            h = t;
          }
        }
        if (!h) D.push(h = { x, y, sx: 0, sy: 0, n: 0, t: {}, L: [] });
        h.n++;
        h.L.push(c);
        h.sx += x;
        h.sy += y;
        const q = kd(c);
        h.t[q] = (h.t[q] || 0) + 1;
      }
      for (const h of D) {
        h.x = h.sx / h.n;
        h.y = h.sy / h.n;
      }
      const bx = (h) => {
        const e = Object.entries(h.t).sort((a2, b) => b[1] - a2[1]), m = {};
        h.k = e[0][0];
        h.k2 = e[1] && e[1][1] > h.n * 0.08 ? e[1][0] : "";
        for (const c of h.L) {
          const q = one9 || /^(경기|강원|충|전|경|제주)/.test(c.s9 || "") ? (c.c || "").split(" ")[0].replace(/(.{2,})(시|군)$/, "$1") : c.s9;
          if (q) m[q] = (m[q] || 0) + 1;
        }
        h.m9 = Object.entries(m).sort((a2, b) => b[1] - a2[1]);
        h.nm = h.fn || (h.m9[0] || [""])[0];
        if (h.nm && !h.f9) h.nm += " 쪽";
        h.w = Math.max(tw(h.nm, "800 15px") + 24, tw(h.n.toLocaleString() + "개", h.n > 149 ? "800 18px" : "700 14px") + (h.k2 ? 66 : 48)) * F;
        return [h.x - h.w / 2 - 2, h.y - 25 * F, h.x + h.w / 2 + 2, h.y + 25 * F];
      };
      for (let g9 = 0; g9 < 90; g9++) {
        let z2 = null;
        for (let i = 0; i < D.length && !z2; i++) for (let j = i + 1; j < D.length; j++) if (hit(bx(D[i]), bx(D[j]), 3)) {
          z2 = [i, j];
          break;
        }
        if (!z2) break;
        const [a2, b] = [D[z2[0]], D[z2[1]]], m = a2.n + b.n;
        a2.x = (a2.x * a2.n + b.x * b.n) / m;
        a2.y = (a2.y * a2.n + b.y * b.n) / m;
        a2.n = m;
        a2.L.push(...b.L);
        for (const q in b.t) a2.t[q] = (a2.t[q] || 0) + b.t[q];
        D.splice(z2[1], 1);
      }
      D.sort((a2, b) => b.n - a2.n);
      {
        const U = /* @__PURE__ */ new Set();
        for (const h of D) {
          bx(h);
          const e = h.m9, s9 = h.L[0].c ? h.L[0].s9 : "";
          if (one9 && s9 && !U.has(s9) && e.length > 3 && e[0][1] < h.n * 0.34) {
            h.fn = s9;
            h.f9 = 1;
          } else h.fn = (e.find((v) => !U.has(v[0])) || e[0] || [""])[0];
          U.add(h.fn);
        }
      }
      const put9 = (h) => {
        h.k = Object.entries(h.t).sort((a2, b) => b[1] - a2[1])[0][0];
        const x = h.x, y = h.y;
        for (const [dx, dy] of [[0, 0], [0, -20], [0, 20], [20, 0], [-30, 0], [24, -22], [-34, -22], [24, 22], [-34, 22], [0, -34], [0, 34], [-52, 0], [44, 0], [0, -50], [0, 50], [60, -14], [-66, -14], [60, 16], [-66, 16], [36, -44], [-44, -44], [36, 44], [-44, 44]]) {
          h.x = x + dx;
          h.y = y + dy;
          const b = bx(h);
          if (b[0] < I[0] || b[2] > I[2] || b[1] < I[1] || b[3] > I[3] || AV.some((z2) => hit(z2, b, 2)) || B.some((z2) => hit(z2, b, 2))) continue;
          B.push(b);
          D9.push(h);
          h.ok = 1;
          break;
        }
      };
      if (D[0] && D[0].n > 9) put9(D[0]);
      const R2 = [];
      for (const t of known(V.filter(OK))) {
        if (G.length > 2) break;
        if (t.L.length < (G.length ? 5 : 2)) continue;
        const kk = nk(t.n, t.kk), n = t.L.length, s = (() => {
          const v = t.L.map((c) => c.km), a2 = Math.max(1, Math.round(Math.min(...v))), b = Math.round(Math.max(...v));
          return a2 < b ? "구간 " + a2 + "~" + b + "km" : b + "km";
        })(), w2 = tw(t.n, "800 16px") + (s ? tw(s, "700 14px") + 5 : 0) + 42, r = seat([[X(t.x), Y(t.y)]], w2 * F, 34 * F, { I, B, AV, cost: (b) => nms(b) * 14 });
        if (!r) continue;
        r.w = w2 * F;
        r.k = kk;
        r.ta = [r.v[0] - 14, r.v[1] - 14, r.v[0] + 14, r.v[1] + 14];
        B.push(r.b, r.ta);
        R2.push(r);
        html.push(`<button class="k99p k9a k${kk}${ap("a" + t.n)}" style="${pos(r.x, r.y)}" ${a("mxg", G.length)} aria-label="${t.n} 코스 ${n}개"><span>${ic(GL[kk], 18)}<b>${t.n}</b>${s ? `<small>${s}</small>` : ""}</span></button>`);
        G.push(t);
      }
      for (const h of D) if (!h.ok) put9(h);
      {
        for (const h of D) {
          if (h.ok) continue;
          const x = h.sx / h.n, y = h.sy / h.n;
          {
            let z2 = null, bd = 1e9;
            for (const t of D9) {
              const d = hyp(t.x - x, t.y - y);
              if (d < bd) {
                bd = d;
                z2 = t;
              }
            }
            if (z2) {
              z2.n += h.n;
              z2.L.push(...h.L);
              for (const q in h.t) z2.t[q] = (z2.t[q] || 0) + h.t[q];
            }
          }
        }
        for (let g9 = 0; g9 < 20; g9++) {
          let z2 = null;
          for (let i = 0; i < D9.length && !z2; i++) for (let j = i + 1; j < D9.length; j++) {
            const a3 = bx(D9[i]), b2 = bx(D9[j]);
            if (hit(a3, b2, 3)) {
              z2 = [i, j];
              break;
            }
          }
          if (!z2) break;
          const [a2, b] = D9[z2[0]].n >= D9[z2[1]].n ? [D9[z2[0]], D9[z2[1]]] : [D9[z2[1]], D9[z2[0]]];
          a2.n += b.n;
          a2.L.push(...b.L);
          for (const q in b.t) a2.t[q] = (a2.t[q] || 0) + b.t[q];
          D9.splice(D9.indexOf(b), 1);
        }
        for (const h of D9) {
          {
            bx(h);
            h.x = Math.max(I[0] + h.w / 2 + 3, Math.min(I[2] - h.w / 2 - 3, h.x));
            html.push(`<button class="k99c${h.n > 149 ? " k9L" : ""}${ap("d" + Math.round(h.x / 9) + h.n)}" style="${pos(h.x, h.y)}" ${a("mxg", G.length)} aria-label="${h.nm} ${KN[h.k]}${h.k2 ? ", " + KN[h.k2] : ""} 코스 ${h.n}개"><b>${h.nm}</b><small><i class="k${h.k}">${ic(GL[h.k], 15)}</i>${h.k2 ? `<i class="k${h.k2}">${ic(GL[h.k2], 15)}</i>` : ""}<u>${h.n.toLocaleString()}개</u></small></button>`);
          }
          G.push({ n: "", L: h.L, x: h.L.reduce((v, c) => v + c.cx, 0) / h.n, y: h.L.reduce((v, c) => v + c.cy, 0) / h.n });
        }
      }
      if (RV) B.splice(B.indexOf(RV), 1);
      B.push(crd(I), ...rim(o));
      if (o.me) {
        const x = X(o.me.x), y = Y(o.me.y);
        B.push([x - 13, y - 13, x + 13, y + 13]);
      }
      last = seen;
      return { html: html.join(""), B, G, paint(g) {
        g.globalAlpha = 1;
        for (const q of R2) tail(g, q, P, P[q.k]);
      } };
    }
    const A = V.filter(OK).map((c) => {
      const f = fit(c, o.T), d = o.kmd(c), x = X(c.cx), y = Y(c.cy);
      const h9 = o.hl ? hill(c) * (kd(c) === "w" ? 0.4 : 1) : 0;
      let v = (o.hl ? 0.2 * f[0] + 0.4 * h9 + 0.3 / (1 + d / 1.8) : 0.42 * f[0] + 0.44 / (1 + d / 1.8)) + 0.04 * ((c.t9 & 1) + (c.t9 >> 1 & 1) + (c.t9 >> 2 & 1)) + (last.has("c" + c.i) ? 0.3 : 0) - (c.km < 0.9 ? 0.12 : 0) - (c.km * (c.l ? 1 : 2) > Math.max(24, (o.T || 8) * 2.6) ? 0.6 : 0) - (o.ring && d > o.ring ? 0.7 : 0) - (x < I[0] || x > I[2] || y < I[1] || y > I[3] ? 0.35 : 0);
      return { c, k: kd(c), f, v, h9, d };
    }).map((r, i, L) => {
      if (o.me && r.c.km >= 0.9 && r.d < 4 && !L.some((q) => q.c.km >= 0.9 && q.d < r.d)) r.v += 0.35;
      return r;
    }).sort((p, q) => q.v - p.v), pk = [], MX = z < 12.9 ? 4 : 5, Wt = /* @__PURE__ */ new Map(), KC = {}, OC = /* @__PURE__ */ new Map(), LP = new Set(V.filter((c) => c.l).map((c) => c.i)), ock = (x, y) => Math.round(x / 8) * 1e5 + Math.round(y / 8), w = z < 12 ? 6 : z < 13 ? 6 + (z - 12) * 2 : z < 15 ? 8 + (z - 13) * 2 : 12;
    const ah = (c) => o.kmd(c) < 0.1 ? "바로 앞" : kf(o.kmd(c)) + " 앞", ta9 = (v, m) => {
      const e = m ? 12 : 7;
      return [v[0] - e, v[1] - e, v[0] + e, v[1] + e];
    }, cross = (b, me) => {
      let n = 0;
      for (let x = b[0]; x < b[2]; x += 8) for (let y = b[1]; y < b[3]; y += 8) {
        const s = OC.get(ock(x, y));
        if (s) for (const i of s) n += (i === me ? LP.has(i) ? 4 : pk[0] && pk[0].top && pk[0].c.i === i || best && best.c.i === i ? 4 : 0.6 : 1) * (Wt.get(i) || 1);
      }
      return n;
    }, slf = (c, A2, b) => c.l ? A2.reduce((n, v) => n + (v[0] > b[0] - 3 && v[0] < b[2] + 3 && v[1] > b[1] - 3 && v[1] < b[3] + 3 ? 1 : 0), 0) * 7 : [A2[0], A2.at(-1)].reduce((n, v) => n + (v && v[0] > b[0] - 6 && v[0] < b[2] + 6 && v[1] > b[1] - 6 && v[1] < b[3] + 6 ? z > 12.6 ? 8 : 0 : 0), 0), lcx = (me) => (v, x, y) => {
      const l = hyp(x - v[0], y - v[1]), m = Math.ceil(l / 6);
      let n = 0;
      for (let i = 1; i <= m; i++) {
        const X9 = v[0] + (x - v[0]) * i / m, Y9 = v[1] + (y - v[1]) * i / m;
        if (NM.some((q) => X9 > q[0] - 2 && X9 < q[2] + 2 && Y9 > q[1] && Y9 < q[3])) n += 0.7;
        const S9 = OC.get(ock(X9, Y9));
        if (S9) {
          for (const j of S9) if (j !== me) {
            n++;
            break;
          }
        }
      }
      return n * 4;
    }, best = (() => {
      const g = top9(o);
      return g ? A.find((r) => r.c === g) : o.me ? null : A.find((r) => o.hl ? r.h9 >= 0.6 && r.f[0] > 0.15 : r.f[0] > 0.55);
    })();
    for (let gd = 0; A.length && pk.length < MX && gd < 160; gd++) {
      let bi = 0, bv = -9;
      for (let i = 0; i < Math.min(A.length, 60); i++) {
        const v = A[i].v - 0.09 * (KC[A[i].k] || 0);
        if (v > bv) {
          bv = v;
          bi = i;
        }
      }
      const r = !pk.length && best && A.includes(best) ? A.splice(A.indexOf(best), 1)[0] : A.splice(bi, 1)[0], c = r.c;
      if (o.ring && (o.kmd(c) > o.ring || c.km * (c.l ? 1 : 2) > Math.max(24, (o.T || 8) * 2.6))) continue;
      r.top = r === best;
      r.v9 = r.v;
      r.nm = nm9(c);
      r.lb = r.top ? r.f[1] : kml(c);
      if (pk.some((p2) => p2.nm === r.nm)) continue;
      const p = [];
      for (let i = 0; i < c.u.length; i += 2) p.push(X(c.u[i]), Y(c.u[i + 1]));
      if (c.l) p.push(p[0], p[1]);
      r.q = rs(p, 2);
      const n = r.q.length, own = /* @__PURE__ */ new Map();
      for (const v of r.q) {
        const t = ock(v[0], v[1]);
        if (!OC.has(t)) OC.set(t, /* @__PURE__ */ new Set());
        if (!OC.get(t).has(c.i)) {
          OC.get(t).add(c.i);
          own.set(t, 1);
        }
      }
      Wt.set(c.i, Math.max(1, Math.min(5, 46 / own.size)));
      let ov = 0;
      r.wi = 0;
      for (const t of own.keys()) {
        const cx = Math.round(t / 1e5), cy = t - cx * 1e5;
        let y = 0;
        for (let a2 = -1; a2 < 2 && !y; a2++) for (let b = -1; b < 2 && !y; b++) {
          const S9 = OC.get((cx + a2) * 1e5 + cy + b);
          if (S9) {
            for (const p2 of pk) if (p2.k === r.k && S9.has(p2.c.i)) {
              y = 1;
              break;
            }
          }
        }
        ov += y;
      }
      if (ov > own.size * 0.22 && !r.top) {
        for (const t of own.keys()) OC.get(t).delete(c.i);
        continue;
      }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const v of r.q) {
        x0 = Math.min(x0, v[0]);
        x1 = Math.max(x1, v[0]);
        y0 = Math.min(y0, v[1]);
        y1 = Math.max(y1, v[1]);
      }
      r.sm = Math.max(x1 - x0, y1 - y0) < 30;
      const st = Math.max(1, Math.round(n / 26)), AN = [];
      if (r.sm) {
        const v = [(x0 + x1) / 2, (y0 + y1) / 2, 0, 1, 0];
        if (v[0] > I[0] && v[0] < I[2] && v[1] > I[1] && v[1] < I[3] && !(r.top ? o.avoid || [] : AV).some((z2) => hit(z2, [v[0] - 11, v[1] - 11, v[0] + 11, v[1] + 11]))) AN.push(v);
      } else for (let i = 0; i < n; i += st) {
        const v = r.q[i];
        if (v[0] > I[0] && v[0] < I[2] && v[1] > I[1] && v[1] < I[3] && !(o.avoid || []).some((z2) => hit(z2, [v[0] - 6, v[1] - 6, v[0] + 6, v[1] + 6]))) AN.push([v[0], v[1], v[2], v[3], Math.abs(i / n - 0.5) * (c.l ? 3 : 14)]);
      }
      const fs = r.top ? 17 : 15;
      r.w = (tw(r.nm, "700 " + fs + "px") + tw(r.lb, "800 " + fs + "px") + (r.top ? 48 : 42)) * F;
      if (r.top) r.w = Math.max(r.w, (tw((o.hl ? "오늘 언덕" : "오늘 훈련") + (!o.hl && Math.abs((r.f[2] || o.T) - o.T) > 0.3 ? "과 비슷" : "") + ", " + kf(o.kmd(c)) + " 앞", "800 " + (innerWidth > 999 ? 14 : 13) + "px") + 44) * F);
      const s = AN.length ? seat(AN, r.w, (r.top ? 58 : 32) * F, { I, B, AV, sd: LS.get(c.i), lc: lcx(c.i), cost: (b) => nms(b) * 12 + cross(b, c.i) + slf(c, AN, b) }) : null;
      if (!s || s.e > 16 && !r.top) {
        for (const t of own.keys()) OC.get(t).delete(c.i);
        continue;
      }
      r.AN = AN;
      Object.assign(r, { x: s.x, y: s.y, v: s.v, bb: s.b, ta: ta9(s.v, r.sm) });
      B.push(r.bb, r.ta);
      pk.push(r);
      KC[r.k] = (KC[r.k] || 0) + 1;
    }
    if (!pk.some((r) => r.k === "m") && !o.only) {
      const M9L = V.filter((c) => OK(c) && kd(c) === "m" && !pk.some((p) => p.c === c || p.nm === nm9(c))).map((c) => [c, o.kmd(c)]).filter((t) => (!o.ring || t[1] <= o.ring * 1.25) && t[0].km * (t[0].l ? 1 : 2) <= Math.max(15, (o.T || 8) * 1.7)).sort((a2, b) => a2[1] - b[1]).slice(0, 8);
      let bq = null;
      for (const [c] of M9L) {
        const p = [];
        for (let i = 0; i < c.u.length; i += 2) p.push(X(c.u[i]), Y(c.u[i + 1]));
        if (c.l) p.push(p[0], p[1]);
        const r = { c, k: "m", f: fit(c, o.T), v: 0, nm: nm9(c), lb: kml(c), q: rs(p, 2) }, n = r.q.length, own = /* @__PURE__ */ new Set();
        if (n < 9) continue;
        for (const v of r.q) {
          const t = ock(v[0], v[1]);
          own.add(t);
          if (!OC.has(t)) OC.set(t, /* @__PURE__ */ new Set());
          OC.get(t).add(c.i);
        }
        let ov = 0;
        for (const t of own) if (OC.get(t).size > 1) ov++;
        Wt.set(c.i, Math.max(1, Math.min(5, 46 / own.size)));
        const AN = [], st = Math.max(1, Math.round(n / 26));
        for (let i = 0; i < n; i += st) {
          const v = r.q[i];
          if (v[0] > I[0] && v[0] < I[2] && v[1] > I[1] && v[1] < I[3] && !AV.some((z2) => hit(z2, [v[0] - 6, v[1] - 6, v[0] + 6, v[1] + 6]))) AN.push([v[0], v[1], v[2], v[3], Math.abs(i / n - 0.5) * (c.l ? 3 : 14)]);
        }
        r.w = (tw(r.nm, "700 15px") + tw(r.lb, "800 15px") + 42) * F;
        const s = AN.length && ov < own.size * 0.3 ? seat(AN, r.w, 32 * F, { I, B, AV, sd: LS.get(c.i), lc: lcx(c.i), cost: (b) => nms(b) * 12 + cross(b, c.i) + slf(c, AN, b) }) : null;
        if (s && s.e < 16 && (!bq || s.e < bq.s.e)) bq = { r, s, AN, own };
        for (const t of own) OC.get(t).delete(c.i);
      }
      if (bq) {
        const { r, s, AN, own } = bq;
        for (const t of own) OC.get(t).add(r.c.i);
        r.AN = AN;
        Object.assign(r, { x: s.x, y: s.y, v: s.v, bb: s.b, ta: ta9(s.v, 0) });
        B.push(r.bb, r.ta);
        pk.push(r);
      }
    }
    {
      const t9 = pk.find((r) => r.top), n9 = o.me && pk.slice().sort((a2, b) => o.kmd(a2.c) - o.kmd(b.c))[0];
      if (n9 && n9 !== t9 && (!t9 || o.kmd(n9.c) < o.kmd(t9.c) - 0.15)) {
        n9.nr = 1;
        n9.A0 = n9.AN;
        {
          const x = X(o.me.x), y = Y(o.me.y), m = Math.min(...n9.AN.map((v) => hyp(v[0] - x, v[1] - y)));
          n9.AN = n9.AN.map((v) => [v[0], v[1], v[2], v[3], Math.min(60, Math.max(0, hyp(v[0] - x, v[1] - y) - m - 14) * 0.9)]);
        }
        n9.nt = o.kmd(n9.c) <= Math.min(...V.filter(OK).map((c) => o.kmd(c))) + 0.05 ? "가장 가까움, " : "";
        n9.w0 = n9.w;
        n9.w = Math.max(n9.w, (tw(n9.nt + ah(n9.c), "800 " + (innerWidth > 999 ? 14 : 13) + "px") + 24) * F);
      }
      for (const t of pk) if (t.sm && t.AN[0]) {
        for (const r of pk) if (r !== t) {
          const [a2, b] = t.AN[0], f = (L) => L && L.map((v) => Math.abs(v[0] - a2) < 16 && Math.abs(v[1] - b) < 80 ? [v[0], v[1], v[2], v[3], (v[4] || 0) + 12] : v);
          r.U9 = r.U9 || r.AN;
          r.AN = f(r.AN);
          if (r.A0) r.A0 = f(r.A0);
        }
      }
      for (const r of pk) {
        B.splice(B.indexOf(r.bb), 1);
        B.splice(B.indexOf(r.ta), 1);
        r.cm = /* @__PURE__ */ new Map();
      }
      let N = pk.length;
      const go = (od) => {
        const Z = B.slice(), o9 = [];
        let e = 0;
        for (const i of od) {
          const r = pk[i], n = seat(r.AN, r.w, (r.top ? 58 : r.nr ? 54 : 32) * F, { I, B: Z, AV, sd: LS.get(r.c.i), lc: lcx(r.c.i), cost: (b) => {
            const t = Math.round(b[0]) * 4096 + Math.round(b[1]);
            let v = r.cm.get(t);
            if (v === void 0) r.cm.set(t, v = nms(b) * 12 + cross(b, r.c.i) * 4.5 + slf(r.c, r.AN, b));
            return v;
          } });
          if (!n) return null;
          const ta = ta9(n.v, r.sm);
          Z.push(n.b, ta);
          o9[i] = [n, ta];
          e += n.e;
        }
        return { e, o9 };
      };
      let bt = null;
      const run = () => {
        bt = null;
        for (let q = 0; q < N; q++) for (const d of [1, -1]) {
          const t = go(pk.map((_, i) => ((q + d * i) % N + N) % N));
          if (t && (!bt || t.e < bt.e)) bt = t;
        }
      }, w0 = n9 && n9.w0;
      run();
      const bad9 = () => {
        const j = pk.indexOf(n9), b = bt && bt.o9[j][0].b;
        return !b || pk.some((p) => p !== n9 && p.q.filter((v) => v[0] > b[0] - 5 && v[0] < b[2] + 5 && v[1] > b[1] - 7 && v[1] < b[3] + 5).length > 1);
      };
      if (n9 && n9.nr && bad9()) {
        const A9 = n9.AN, go9 = () => {
          for (const r of pk) r.cm.clear();
          run();
          return !bad9();
        }, K9 = pk.map((r) => r.AN);
        let ok = 0;
        for (const r of pk) if (r !== n9 && r.U9) r.AN = r.U9;
        ok = go9();
        for (const e9 of [0.5, 0.3, 0.15]) {
          if (ok) break;
          n9.AN = A9.map((v) => [v[0], v[1], v[2], v[3], v[4] * e9]);
          ok = go9();
        }
        if (!ok) pk.forEach((r, i) => r.AN = K9[i]);
      }
      if (n9 && n9.nr && bad9()) {
        n9.AN = n9.A0;
        for (const r of pk) r.cm.clear();
        run();
        for (let x9 = 0; x9 < 2 && bad9() && pk.length > 3; x9++) {
          const r = pk.filter((r2) => r2 !== n9 && !r2.top).sort((a2, b) => a2.v9 - b.v9)[0];
          if (!r) break;
          pk.splice(pk.indexOf(r), 1);
          N--;
          for (const r2 of pk) r2.cm.clear();
          run();
        }
        if (bad9()) {
          n9.nr = 0;
          n9.w = w0;
          for (const r of pk) r.cm.clear();
          run();
        }
      }
      pk.forEach((r, i) => {
        if (bt) {
          const [n, ta] = bt.o9[i];
          Object.assign(r, { x: n.x, y: n.y, v: n.v, bb: n.b, ta });
        }
        B.push(r.bb, r.ta);
      });
    }
    for (const r of pk.slice()) {
      if (r.top) continue;
      let a2 = 0, b = 0;
      for (const v of r.q) {
        if (v[0] < I[0] || v[0] > I[2] || v[1] < I[1] || v[1] > I[3]) continue;
        a2++;
        if (pk.some((p) => v[0] > p.bb[0] && v[0] < p.bb[2] && v[1] > p.bb[1] + 4 && v[1] < p.bb[3] - 4)) b++;
      }
      const t8 = pk.find((p) => p.top), c8 = t8 ? t8.q.filter((v) => v[0] > r.bb[0] && v[0] < r.bb[2] && v[1] > r.bb[1] && v[1] < r.bb[3]).length / t8.q.length : 0;
      if (b > a2 * 0.42 || c8 > 0.1 && !r.nr) {
        pk.splice(pk.indexOf(r), 1);
        B.splice(B.indexOf(r.bb), 1);
        B.splice(B.indexOf(r.ta), 1);
      }
    }
    {
      const t = pk.find((r) => r.top);
      if (t && o.me) pk.near = o.kmd(t.c) <= Math.min(...V.filter((c) => OK(c) && fit(c, o.T)[0] > 0.55).map((c) => o.kmd(c)), 99) + 0.02;
    }
    const wee = (c) => z < 12.9 && kd(c) === "p" && Math.max(c.b[2] - c.b[0], c.b[3] - c.b[1]) * k < 20, ps = new Set(pk.map((r) => r.c)), kk9 = new Map(pk.map((r) => [r.c.i, r.k])), R = V.filter((c) => {
      if (ps.has(c) || wee(c)) return 0;
      const u = c.u, m = u.length, q = kd(c), st = Math.max(2, 2 * Math.floor(m / 80));
      let a2 = 0, b = 0;
      for (let i = 0; i < m; i += st) {
        const x = X(u[i]), y = Y(u[i + 1]);
        if (x < -20 || x > o.W + 20 || y < -20 || y > o.H + 20) continue;
        a2++;
        let h = 0;
        const cx = Math.round(x / 8), cy = Math.round(y / 8);
        for (let e = -2; e < 3 && !h; e++) for (let f = -2; f < 3 && !h; f++) {
          const S2 = OC.get((cx + e) * 1e5 + cy + f);
          if (S2) {
            for (const i2 of S2) if (kk9.get(i2) === q) h = 1;
          }
        }
        b += h;
      }
      return b < a2 * 0.4 || !a2;
    }).sort((a2, b) => b.b[2] - b.b[0] + b.b[3] - b.b[1] - (a2.b[2] - a2.b[0] + a2.b[3] - a2.b[1])).filter(/* @__PURE__ */ (() => {
      const T = /* @__PURE__ */ new Map();
      let id = 0;
      return (c) => {
        const u = c.u, m = u.length, own = [], me = ++id;
        let a2 = 0, b = 0, lx = 1e9, ly = 1e9;
        for (let i = 0; i < m; i += 2) {
          const x = X(u[i]), y = Y(u[i + 1]);
          if (hyp(x - lx, y - ly) < 6) continue;
          const n = lx > 1e8 ? 1 : Math.min(60, Math.ceil(hyp(x - lx, y - ly) / 7));
          for (let t = 1; t <= n; t++) {
            const X9 = n > 1 ? lx + (x - lx) * t / n : x, Y9 = n > 1 ? ly + (y - ly) * t / n : y;
            if (X9 < -20 || X9 > o.W + 20 || Y9 < -20 || Y9 > o.H + 20) continue;
            a2++;
            const cx = Math.round(X9 / 7), cy = Math.round(Y9 / 7);
            let h = 0;
            for (let e = -1; e < 2 && !h; e++) for (let f = -1; f < 2 && !h; f++) h = T.has((cx + e) * 1e5 + cy + f) ? 1 : 0;
            b += h;
            own.push(cx * 1e5 + cy);
          }
          lx = x;
          ly = y;
        }
        if (a2 > 3 && b > a2 * 0.35 || z < 12.9 && a2 < (z < 11.6 ? 1.5 : 4)) return 0;
        for (const t of own) T.set(t, me);
        return 1;
      };
    })());
    LS = new Map(pk.map((r) => {
      const l = hyp(r.x - r.v[0], r.y - r.v[1]) || 1;
      return [r.c.i, [(r.x - r.v[0]) / l, (r.y - r.v[1]) / l]];
    }));
    for (const r of pk) r.q0 = r.q;
    lanes(pk, w);
    pk.forEach((r, i9) => {
      if (!i9 || r.c.l || r.sm) return;
      const D9 = w + (pk[0].top ? 3 : 0) + 4, P9 = pk.slice(0, i9).filter((p) => !p.sm && p.k === r.k).map((p) => p.q), on = (v) => P9.some((q) => q.some((t) => hyp(t[0] - v[0], t[1] - v[1]) < D9)), n = r.q.length, m = Math.floor(n * 0.25);
      let a2 = 0, b = n;
      while (a2 < m && on(r.q[a2])) a2++;
      while (n - b < m && on(r.q[b - 1])) b--;
      if (a2 < m && n - b < m) r.q = r.q.slice(a2, b);
    });
    for (const r of pk) {
      let b = null;
      if (!r.sm) for (const v of r.q) {
        const d = hyp(v[0] - r.v[0], v[1] - r.v[1]);
        if (!b || d < b[0]) b = [d, v];
      }
      if (b) r.v = b[1];
      html.push(`<button class="k99p k${r.k}${r.top ? " k9td" : r.nr ? " k9nr" : ""}${ap("p" + r.c.i)}" style="${pos(r.x, r.y)}" ${a("mxo", COURSES.indexOf(r.c))} aria-label="${esc(r.c.n)} ${KN[r.k]} ${r.lb}${r.top ? " 오늘 훈련에 맞는 길" : ""}">${r.top ? "<i>" + ic("rn99", 15) + (o.T ? (o.hl ? "오늘 언덕" : "오늘 훈련") + (!o.hl && Math.abs((r.f[2] || o.T) - o.T) > 0.3 ? "과 비슷, " : ", ") : "") + ah(r.c) + "</i>" : r.nr ? "<i>" + r.nt + ah(r.c) + "</i>" : ""}<span>${ic(GL[r.k], r.top ? 18 : 16)}<em>${r.nm}</em><b>${r.lb}</b></span></button>`);
      seen.add("c" + r.c.i);
    }
    const SD = [];
    if (z > 11.3) for (const [q9, mx] of [...z > 12.6 ? [["t", 3], ["m", 2]] : [["m", 2], ["t", 3]], ["w", 3], ["p", z > 12.9 ? 1 : 0]]) {
      let n = 0;
      for (const c of q9 === "p" ? R.slice().sort((a2, b) => o.kmd(a2) - o.kmd(b)) : R) {
        if (n >= mx) break;
        if (kd(c) !== q9) continue;
        const u = c.u;
        let a2 = [];
        for (let i = 0; i < u.length; i += 2) {
          const x = X(u[i]), y = Y(u[i + 1]);
          if (x > I[0] + 12 && x < I[2] - 12 && y > I[1] + 12 && y < I[3] - 30) a2.push([x, y]);
        }
        if (!a2.length || q9 !== "t" && a2.length < 4) continue;
        const t = [0.5, 0.35, 0.65, 0.2, 0.8].map((t2) => a2[Math.floor(t2 * (a2.length - 1))]).find((v) => {
          const b = [v[0] - 11, v[1] - 11, v[0] + 11, v[1] + 11];
          return !B.concat(AV).some((q) => hit(q, b, 3)) && cross(b, -1) < (q9 === "t" ? 9 : 0.5) && !SD.some((d) => hyp(d[0] - v[0], d[1] - v[1]) < (q9 === "t" ? 34 : q9 === "w" ? 52 : 70));
        });
        if (!t) continue;
        const n8 = base(c), tr8 = /둘레길|누리길|올레|갈맷길|랑길/.test(n8);
        let t8 = tr8 ? n8 + " 구간 " + kf(c.km) : kf(c.l ? c.km : c.km * 2), w8 = tw(t8, "800 13px") * F + 5;
        const b8 = (m, e) => {
          const b = m === 1 ? [t[0] - 11, t[1] - 10, t[0] + 13 + w8, t[1] + 10] : m === -1 ? [t[0] - 13 - w8, t[1] - 10, t[0] + 11, t[1] + 10] : m === 2 ? [t[0] - Math.max(11, w8 / 2), t[1] - 11, t[0] + Math.max(11, w8 / 2), t[1] + 29] : [t[0] - Math.max(11, w8 / 2), t[1] - 29, t[0] + Math.max(11, w8 / 2), t[1] + 11];
          return b[0] > I[0] && b[2] < I[2] && b[1] > I[1] && b[3] < I[3] && !B.concat(AV, NM).some((q) => hit(q, b, 2)) && cross(b, -1) < (q9 === "t" ? e + 9 : e) ? b : null;
        }, SP8 = [[1, 0.5], [-1, 0.5], [2, 0.5], [-2, 0.5], [1, 1.6], [-1, 1.6], [2, 1.6], [-2, 1.6], [1, 3], [-1, 3]];
        let s8 = SP8.find((v) => b8(...v));
        if (!s8 && tr8) {
          t8 = n8;
          w8 = tw(t8, "800 13px") * F + 5;
          s8 = SP8.find((v) => b8(...v));
        }
        if (!s8) continue;
        SD.push([t[0], t[1], q9, s8[0] ? t8 : "", s8[0]]);
        B.push(b8(...s8) && s8[0] ? b8(...s8) : [t[0] - 11, t[1] - 11, t[0] + 11, t[1] + 11]);
        n++;
      }
    }
    if (o.ring && o.me) {
      const R0 = o.rk * k, mx = X(o.me.x), my = Y(o.me.y), t = (S.gps8 ? place() + "에서 " : "여기서 ") + o.ring + "km", hw = tw(t, "800 14px") / 2 * F + 5;
      for (const [an, e9] of [0.5, 2, 4].flatMap((e) => [-90, -80, -100, -70, -110, 90, 80, 100, 70, 110, -60, -120, 60, 120, -50, -130, 50, 130, -40, -140, 40, 140, -30, -150, 30, 150, -15, -165, 15, 165, 0, 180].map((a2) => [a2, e]))) {
        const x = mx + R0 * Math.cos(an * Math.PI / 180), y = my + R0 * Math.sin(an * Math.PI / 180), b = [x - hw, y - 11, x + hw, y + 11];
        if (b[0] < I[0] || b[2] > I[2] || b[1] < I[1] || b[3] > I[3] || cross(b, -1) > e9 || B.concat(AV, NM).some((q) => hit(q, b, 3))) continue;
        html.push(`<span class="k99o" style="${pos(x, y)}">${t}</span>`);
        B.push(b);
        break;
      }
    }
    last = seen;
    return { html: html.join(""), B: B.concat(o.me ? [[X(o.me.x) - 12, Y(o.me.y) - 10, X(o.me.x) + 12, Y(o.me.y) + 10]] : []).map((b) => [b[0] - 4, b[1] - 6, b[2] + 4, b[3] + 6]).concat([crd(I)], rim(o), ...pk.map((r) => onw(r.q, w)), ...pk.map((r) => {
      const x = Math.max(r.x - r.w / 2 + 14, Math.min(r.x + r.w / 2 - 14, r.v[0]));
      return [0.15, 0.35, 0.55, 0.75].map((t) => [r.v[0] + (x - r.v[0]) * t - 4, r.v[1] + (r.y - r.v[1]) * t - 4, r.v[0] + (x - r.v[0]) * t + 4, r.v[1] + (r.y - r.v[1]) * t + 4]);
    })), G, pk, paint(g, L) {
      g.save();
      g.globalAlpha = P.glow ? 0.42 : 0.16;
      g.fillStyle = L.land;
      g.fillRect(0, 0, o.W, o.H);
      g.globalAlpha = 1;
      g.lineJoin = g.lineCap = "round";
      const add = (c) => {
        const u = c.u, m = u.length - 2;
        let lx = 1e9, ly = 1e9;
        for (let i = 0; i <= m; i += 2) {
          const x = X(u[i]), y = Y(u[i + 1]);
          if (i && i < m && Math.abs(x - lx) + Math.abs(y - ly) < 2.5) continue;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
          lx = x;
          ly = y;
        }
        if (c.l) g.closePath();
      }, fw = z < 12 ? 1.8 : z < 14 ? 2.4 : 3.4, al = (z < 11.3 ? 0.5 : 0.64) + (P.glow ? 0.2 : 0);
      for (const f of o.ring ? [1, 0] : [0]) {
        const Q = o.ring ? R.filter((c) => o.kmd(c) > o.ring == !!f) : R;
        if (!Q.length) continue;
        g.beginPath();
        for (const c of Q) add(c);
        g.globalAlpha = f ? 0.35 : 0.7;
        g.strokeStyle = P.cs;
        g.lineWidth = fw + 3.4;
        g.stroke();
        for (const q of ["p", "m", "t", "w"]) {
          const S2 = Q.filter((c) => kd(c) === q);
          if (!S2.length) continue;
          g.beginPath();
          S2.forEach(add);
          g.globalAlpha = f ? al * 0.45 : al;
          g.strokeStyle = P[q];
          g.lineWidth = q === "p" ? fw + 1.6 : q === "m" ? fw + 0.6 : fw + 0.5;
          g.setLineDash(q === "p" ? [0.1, fw * 3.4] : q === "m" ? [fw * 3.6, fw * 2.3] : []);
          g.stroke();
          if (q === "w" && !f && z > 11.3) {
            const dk = P.glow ? P.w : "#00506b";
            g.globalAlpha = 1;
            g.setLineDash([]);
            g.strokeStyle = P.cs;
            g.lineWidth = fw + 4.6;
            g.stroke();
            g.strokeStyle = dk;
            g.lineWidth = fw + 0.9;
            g.stroke();
          }
        }
        g.setLineDash([]);
      }
      g.globalAlpha = 1;
      {
        const cv = z > 12.7 && (ly9 = ly9 || document.createElement("canvas")), t = g.getTransform(), G2 = cv ? cv.getContext("2d") : g;
        if (cv) {
          cv.width = g.canvas.width;
          cv.height = g.canvas.height;
          G2.setTransform(t);
        }
        for (const r of pk.slice().reverse()) if (!r.sm) ribbon(G2, r.q, r.k, thin(r, r.top ? w + 3 : Math.max(w, 5.6)), P, { gap: r.top ? 3 : 0 });
        if (cv) {
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalAlpha = 0.88;
          g.drawImage(cv, 0, 0);
          g.restore();
        }
      }
      for (const [x, y, q, t8, s8] of SD) {
        disc(g, x, y, 9 * F, q, P);
        if (t8) {
          g.save();
          g.font = `800 ${13 * F}px "Noto Sans KR",sans-serif`;
          const c8 = Math.abs(s8) === 2, X8 = c8 ? x : x + s8 * (9 * F + 4), Y8 = c8 ? y + Math.sign(s8) * 19 * F : y + 0.5;
          g.textAlign = c8 ? "center" : s8 > 0 ? "left" : "right";
          g.textBaseline = "middle";
          g.lineWidth = 4;
          g.strokeStyle = P.cs;
          g.strokeText(t8, X8, Y8);
          g.fillStyle = P[q];
          g.fillText(t8, X8, Y8);
          g.restore();
        }
      }
      for (const r of pk) {
        if (r.sm) {
          g.beginPath();
          g.arc(r.v[0], r.v[1], 17 * F, 0, 7);
          g.globalAlpha = 0.85;
          g.fillStyle = P.cs;
          g.fill();
          g.globalAlpha = 1;
        }
        tail(g, r, P, P[r.k], 2);
        if (r.sm) disc(g, r.v[0], r.v[1], 10 * F, r.k, P);
      }
      g.restore();
    } };
  }
  const orient = (c, me) => {
    const u = c.u, n = u.length / 2;
    let P = [];
    for (let i = 0; i < n; i++) P.push([u[2 * i], u[2 * i + 1]]);
    const f = me ? ((p) => hyp(p[0] - me.x, p[1] - me.y)) : (() => 0);
    let rev = 0;
    if (c.l) {
      let A = 0;
      for (let i = 0; i < n; i++) {
        const p = P[i], q = P[(i + 1) % n];
        A += p[0] * q[1] - q[0] * p[1];
      }
      if (A > 0) {
        P.reverse();
        rev = 1;
      }
      const s = me ? P.reduce((b, p, i) => f(p) < f(P[b]) ? i : b, 0) : 0;
      P = [...P.slice(s), ...P.slice(0, s + 1)];
      return { P, rev, off: s / n };
    }
    if (me && f(P[n - 1]) < f(P[0])) {
      P.reverse();
      rev = 1;
    }
    return { P, rev, off: 0 };
  };
  const cut9 = (c, z) => c.hs ? z.slice(Math.round(c.hs[0] * (z.length - 1)), Math.round(c.hs[1] * (z.length - 1)) + 1) : z, hill = (c) => {
    const h = rise()[c.i];
    if (h) {
      let z = [h[1]];
      for (let i = 2; i < h.length; i++) z.push(z.at(-1) + h[i]);
      z = cut9(c, z);
      const n = cl(z, h[0]).reduce((a2, u) => a2 + u[2], 0) + (c.l ? 0 : cl(z.slice().reverse(), h[0]).reduce((a2, u) => a2 + u[2], 0));
      return n < 20 ? 0 : n / Math.max(1, c.l ? c.km : c.km * 2) >= 12 ? 1 : 0.6;
    }
    return /언덕|성곽길/.test(c.k) ? 0.8 : /숲길|둘레길/.test(c.k) && !(c.t9 & 1) ? 0.5 : 0;
  }, flat9 = (c) => !hill(c) && !!(rise()[c.i] || c.t9 & 1);
  let tk9 = "", tc9 = null;
  const top9 = (o) => {
    if (!o.me || !o.T) return null;
    const key = [o.me.x, o.me.y, o.T, o.hl, !!H9, o.L.length].join();
    if (key === tk9) return tc9;
    let b = -9, g = null;
    for (const c of o.L) {
      const d = o.kmd(c);
      if (d > 5) continue;
      const f = fit(c, o.T)[0], h = o.hl ? hill(c) * (kd(c) === "w" ? 0.4 : 1) : 0;
      if (o.hl ? h < 0.6 || f <= 0.15 : f <= 0.55) continue;
      const v = (o.hl ? 0.25 * h + 0.2 * f + 0.7 / (1 + d) : 0.42 * f + 0.44 / (1 + d / 1.8)) - (c.km < 0.9 ? 0.12 : 0) - (c.l ? 0.1 * Math.max(0, Math.round(o.T / c.km) - 2) : 0) - (c.km * (c.l ? 1 : 2) > Math.max(24, o.T * 2.6) ? 0.6 : 0);
      if (v > b) {
        b = v;
        g = c;
      }
    }
    tk9 = key;
    return tc9 = g;
  };
  const climbs = (c, O) => {
    const h = rise()[c.i];
    if (!h || c.l && O.off) return h && c.l ? ring(h, O) : [];
    let z = [h[1]];
    for (let i = 2; i < h.length; i++) z.push(z.at(-1) + h[i]);
    z = cut9(c, z);
    if (O.rev) z.reverse();
    return cl(z, h[0]);
  }, ring = (h, O) => {
    let z = [h[1]];
    for (let i = 2; i < h.length; i++) z.push(z.at(-1) + h[i]);
    if (O.rev) z.reverse();
    const s = Math.round(O.off * (z.length - 1));
    z = [...z.slice(s), ...z.slice(1, s + 1)];
    return cl(z, h[0]);
  }, cl = (z, d) => {
    const o = [];
    let i = 0;
    while (i < z.length - 1) {
      if ((z[i + 1] - z[i]) / d > 0.035) {
        let j = i + 1;
        while (j < z.length - 1 && (z[j + 1] - z[j]) / d > 0.015) j++;
        if (z[j] - z[i] >= 12) o.push([i / (z.length - 1), j / (z.length - 1), z[j] - z[i]]);
        i = j;
      } else i++;
    }
    return o;
  };
  function one(o, P, k, X, Y) {
    let bad9 = 0;
    const F = FF(), c = o.sel, O = orient(c, o.me && o.kmd(c) < 30 ? o.me : null), p = [];
    for (const v of O.P) p.push(X(v[0]), Y(v[1]));
    const q = rs(p, 2), n = q.length, n9 = n, kc = kd(c), B = [], html = [], pos = (x, y) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, w = Math.max(8, Math.min(13, 9 + (o.z - 13) * 1.5)), up = climbs(c, O), at = (t) => q[Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))))], add = (x, y, w2, h) => B.push([x - w2, y - h, x + w2, y + h]);
    const s = at(0), e = at(1), I = o.inner, AV = (o.avoid || []).concat([crd(I)]), me = o.me ? [X(o.me.x) - 14, Y(o.me.y) - 14, X(o.me.x) + 14, Y(o.me.y) + 14] : null, cov = (b) => {
      let n2 = 0;
      for (let i = 0; i < q.length; i += 3) {
        const v = q[i];
        if (v[0] > b[0] - w * 0.6 && v[0] < b[2] + w * 0.6 && v[1] > b[1] - w * 0.6 && v[1] < b[3] + w * 0.6) n2++;
      }
      return n2;
    }, LN = [], lab = (v, t, cl2, t2) => {
      const hw = (tw(t, "800 15px") / 2 + 22) * F, hh = 15 * F;
      let g = null;
      for (const [dx, dy, c0] of [[0, -19 - hh, 0], [0, 19 + hh, 0], [-hw - 19, 0, 0.5], [hw + 19, 0, 0.5], [hw * 0.7, -19 - hh, 1], [-hw * 0.7, -19 - hh, 1], [hw * 0.7, 19 + hh, 1], [-hw * 0.7, 19 + hh, 1], [0, -34 - hh, 1.6], [0, 34 + hh, 1.6], [-hw - 34, -hh - 8, 2], [hw + 34, -hh - 8, 2], [-hw - 34, hh + 8, 2], [hw + 34, hh + 8, 2], [0, -hh - 60, 2.6], [hw * 0.5, -hh - 60, 2.6], [-hw * 0.5, -hh - 60, 2.6], [0, hh + 60, 2.6], [hw * 0.5, hh + 60, 2.6], [-hw * 0.5, hh + 60, 2.6], [hw + 15, -hh - 6, 0.8], [hw + 15, hh + 6, 0.8], [-hw - 15, -hh - 6, 0.8], [-hw - 15, hh + 6, 0.8], [-hw * 0.7, 15 + hh, 1.2], [hw * 0.7, 15 + hh, 1.2], [0, -hh - 86, 3.4], [-hw * 0.6, -hh - 86, 3.4], [-hw - 52, 0, 3], [-hw - 52, -hh - 20, 3]]) {
        const x = Math.max(I[0] + hw + 2, Math.min(I[2] - hw - 2, v[0] + dx)), y = v[1] + dy, b = [x - hw - 2, y - hh - 2, x + hw + 2, y + hh + 2], bad = (b[1] < I[1] || b[3] > I[3] ? 50 : 0) + (B.some((z) => hit(z, b)) ? 30 : 0) + (AV.some((z) => hit(z, b, 4)) ? 40 : 0) + (me && hit(me, b) ? 12 : 0), k2 = c0 + bad + Math.min(34, cov(b) * 11);
        if (!g || k2 < g.k) g = { x, y, b, k: k2 };
      }
      if (t2 && g.k >= 12) {
        const n2 = t2.split("|");
        return lab(v, n2[0], cl2, n2[1]);
      }
      if (cl2 && g.k >= 28) {
        bad9 = 1;
        return;
      }
      {
        const ex = Math.max(g.b[0] + 14, Math.min(g.b[2] - 14, v[0])), ey = Math.max(g.b[1] + 8, Math.min(g.b[3] - 8, v[1]));
        if (hyp(ex - v[0], ey - v[1]) > 19) {
          LN.push([v[0], v[1], ex, ey, cl2 ? 9 : 14]);
          for (const t3 of [0.35, 0.5, 0.65, 0.8]) add(v[0] + (ex - v[0]) * t3, v[1] + (ey - v[1]) * t3, 4, 4);
        }
      }
      html.push(`<span class="k99g ${cl2} k${kc}" style="${pos(g.x, g.y)}">${ic(cl2 ? "ut99" : GL[kc], 16)}${t}</span>`);
      B.push(g.b);
    };
    add(s[0], s[1], 15, 15);
    if (!c.l) add(e[0], e[1], 11, 11);
    const l9 = !o.tight && c.l && o.T && o.kmd && top9(o) === c ? fit(c, o.T)[1] : "", m9 = /바퀴/.test(l9) && !/^한/.test(l9);
    lab(s, o.tight ? "출발" : m9 ? "출발, " + l9 : c.l ? "출발, 한 바퀴 " + kf(c.km) : "출발, 왕복 " + kf(c.km * 2), "", (m9 ? l9 + "|" : "") + "출발, " + kf(c.l ? c.km : c.km * 2) + "|출발");
    const px1 = n * 2 / Math.max(0.1, c.km), sp = [1, 2, 5, 10, 20].find((v) => v * px1 > 42) || 50, MK = [];
    for (let d = sp; d < c.km - 0.25 * sp; d += sp) {
      const v = at(d / c.km), hw = (d > 9 ? 26 : 21) * F;
      let g0 = null;
      const iv = q.indexOf(v), e9 = w / 2 + 7;
      for (const [ux, uy] of [[v[2], v[3]], [-v[2], -v[3]], [1, 0], [-1, 0], [0, -1], [0, 1], [0.75, -0.75], [-0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]]) for (const ex of [0, 16, 30]) {
        const L9 = Math.min(Math.abs(ux) > 0.01 ? (hw + e9) / Math.abs(ux) : 1e9, Math.abs(uy) > 0.01 ? (11 * F + e9) / Math.abs(uy) : 1e9) + ex, x = v[0] + ux * L9, y = v[1] + uy * L9, b = [x - hw, y - 12 * F, x + hw, y + 12 * F];
        if (B.some((z) => hit(z, b, 1)) || AV.some((z) => hit(z, b)) || LN.some((l) => {
          const c2 = (a2, b2, c3) => (b2[0] - a2[0]) * (c3[1] - a2[1]) - (b2[1] - a2[1]) * (c3[0] - a2[0]), p2 = [v[0], v[1]], e3 = [x, y], s2 = [l[0], l[1]], t = [l[2], l[3]];
          return c2(p2, e3, s2) * c2(p2, e3, t) < 0 && c2(s2, t, p2) * c2(s2, t, e3) < 0;
        }) || b[0] < I[0] || b[2] > I[2] || b[1] < I[1] || b[3] > I[3]) continue;
        let n2 = 0, nd = 1e9;
        for (let i = 0; i < n9; i += 3) {
          const t = q[i];
          if (t[0] > b[0] - 6 && t[0] < b[2] + 6 && t[1] > b[1] - 6 && t[1] < b[3] + 6) n2++;
          if (Math.abs(i - iv) > 14) nd = Math.min(nd, hyp(t[0] - x, t[1] - y));
        }
        const o9 = [d - sp, d + sp].some((t) => {
          if (t < 0 || t > c.km) return 0;
          const q9 = at(t / c.km);
          return hyp(q9[0] - x, q9[1] - y) < hyp(v[0] - x, v[1] - y) * 1.5;
        });
        const e2 = n2 * 3 + ex * 0.12 + (o9 ? 1.3 : 0) + Math.abs(ux) * 0.3 + (nd < hyp(v[0] - x, v[1] - y) ? 1.5 : 0);
        if (!g0 || e2 < g0[3]) g0 = [x, y, hw, e2, b, ex];
      }
      if (g0 && g0[3] > 9) g0 = null;
      if (g0) {
        B.push(g0[4]);
        if (g0[5]) LN.push([v[0], v[1], g0[0], g0[1], w * 0.42 + 1]);
      }
      if (!g0 && B.some((z) => hit(z, [v[0] - 12, v[1] - 12, v[0] + 12, v[1] + 12]))) continue;
      MK.push([v, d, g0]);
    }
    if (!c.l) lab(e, "반환점 " + kf(c.km), "k9e", "반환 " + kf(c.km) + "|반환점");
    if (bad9 && !o.tight) return one({ ...o, tight: 1 }, P, k, X, Y);
    up.sort((a2, b) => b[2] - a2[2]).forEach((u, i9) => {
      if (i9 > 1) {
        u.no = 1;
        return;
      }
      const t9 = u[2] + "m 오르막", hw = (tw(t9, "800 14px") / 2 + 12) * F, hh = 14 * F;
      let g0 = null;
      for (const t of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const m of [1, -1]) for (const d of [20, 30, 44, 60]) {
        const v = at(u[0] + (u[1] - u[0]) * t), x = v[0] + v[2] * m * (hw + d), y = v[1] + v[3] * m * (hh + d), b = [x - hw, y - hh, x + hw, y + hh];
        if (B.some((z) => hit(z, b, 2)) || AV.some((z) => hit(z, b)) || b[0] < I[0] || b[2] > I[2] || b[1] < I[1] || b[3] > I[3]) continue;
        const n2 = cov(b) * 3 + Math.abs(t - 0.5) + d * 0.02 + ([0.3, 0.45, 0.6, 0.75].some((e2) => {
          const X9 = v[0] + (x - v[0]) * e2, Y9 = v[1] + (y - v[1]) * e2;
          return B.some((z) => X9 > z[0] - 2 && X9 < z[2] + 2 && Y9 > z[1] - 2 && Y9 < z[3] + 2);
        }) ? 3 : 0);
        if (!g0 || n2 < g0.n) g0 = { x, y, b, n: n2, v };
      }
      if (!g0 || g0.n > 6) {
        u.no = 1;
        return;
      }
      B.push(g0.b);
      LN.push([g0.v[0], g0.v[1], g0.x, g0.y, w * 0.5 + 2]);
      html.push(`<span class="k99u" style="${pos(g0.x, g0.y)}">${t9}</span>`);
    });
    const rm = matchMedia("(prefers-reduced-motion:reduce)").matches, id = "c" + c.i + o.z.toFixed(1);
    if (!rm && lm !== id && api.run) {
      lm = id;
      const d = "M" + q.filter((_, i) => i % 3 === 0).map((v) => v[0].toFixed(1) + " " + v[1].toFixed(1)).join("L");
      html.push(`<svg class="k99r" width="${o.W}" height="${o.H}" aria-hidden="true"><circle r="${(w * 0.5).toFixed(1)}" fill="${P.cs}" stroke="${P[kc]}" stroke-width="2" style="filter:drop-shadow(0 0 5px ${P.cs})"><animateMotion dur="2.6s" repeatCount="1" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .3 1" path="${d}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.08;.9;1" dur="2.6s" fill="freeze"/></circle></svg>`);
    }
    if (me) B.push(me);
    last = /* @__PURE__ */ new Set();
    return { html: html.join(""), B: B.concat([crd(I)], rim(o), onw(q, w)), G: [], paint(g, L) {
      const ink = getComputedStyle(document.querySelector(".app")).getPropertyValue("--ink").trim() || "#1b0f45";
      g.save();
      g.globalAlpha = P.veil;
      g.fillStyle = L.land;
      g.fillRect(0, 0, o.W, o.H);
      g.globalAlpha = 1;
      g.lineJoin = g.lineCap = "round";
      {
        const f = flat(q);
        pth(g, f);
        g.shadowColor = "rgba(10,14,30,.3)";
        g.shadowBlur = 7;
        g.shadowOffsetY = 2;
        g.strokeStyle = P.cs;
        g.lineWidth = w + 7;
        g.stroke();
        g.shadowColor = "transparent";
        for (const u of up) {
          if (u.no) continue;
          pth(g, flat(q.slice(Math.round(u[0] * (n - 1)), Math.round(u[1] * (n - 1)) + 1)));
          g.lineCap = "round";
          g.strokeStyle = ink;
          g.lineWidth = w + 9;
          g.stroke();
          g.strokeStyle = P.cs;
          g.lineWidth = w + 4;
          g.stroke();
        }
        g.lineCap = "round";
        pth(g, f);
        g.strokeStyle = P[kc];
        g.lineWidth = w;
        g.stroke();
        g.lineCap = "round";
        arrow(g, q, [0, ...MK.map((m) => Math.round(m[1] / c.km * (n - 1))), n - 1], w, P.cs);
      }
      const dot = (v, r, f, s2, lw) => {
        g.beginPath();
        g.arc(v[0], v[1], r, 0, 7);
        g.fillStyle = f;
        g.fill();
        if (s2) {
          g.lineWidth = lw;
          g.strokeStyle = s2;
          g.stroke();
        }
      };
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const [x, y, u, v, r9] of LN) {
        const d = hyp(u - x, v - y) || 1, X9 = x + (u - x) * r9 / d, Y9 = y + (v - y) * r9 / d;
        if (d > r9) for (const [lw, cl2] of [[4.6, P.cs], [1.7, P.ld]]) {
          g.beginPath();
          g.moveTo(X9, Y9);
          g.lineTo(u, v);
          g.lineWidth = lw;
          g.strokeStyle = cl2;
          g.stroke();
        }
      }
      if (px1 > 13 && sp > 1) {
        for (let d = 1; d < c.km - 0.2; d++) if (d % sp) dot(at(d / c.km), w * 0.24, P.cs);
      }
      for (const [v, d, m] of MK) {
        dot(v, w * 0.42 + 1.2, P.cs, P[kc], 2.4);
        if (!m) continue;
        const t = d + "km";
        g.font = "800 " + 15 * F + 'px "Noto Sans KR",sans-serif';
        {
          const h = tw(t, "800 15px") * F / 2 + 6 * F;
          g.beginPath();
          g.roundRect(m[0] - h, m[1] - 11 * F, h * 2, 22 * F, 11 * F);
          g.fillStyle = P.cs;
          g.fill();
        }
        g.fillStyle = P[kc];
        g.fillText(t, m[0], m[1] + 0.8);
      }
      if (!c.l) {
        dot(e, 8, P[kc], P.cs, 3);
      }
      dot(s, 14, P.cs);
      dot(s, 9.5, P.cs, P[kc], 6);
      g.restore();
    } };
  }
  const kmn = (k) => {
    const t = /트레일/.test(k) ? "산길 " : "";
    if (/풀|full/i.test(k)) return [42.2, t + "풀"];
    if (/하프|half/i.test(k)) return [21.1, t + "하프"];
    const m = /([\d.]+)\s*K/i.exec(k);
    return m ? [+m[1], t + +m[1] + "km"] : [0, ""];
  }, long = (x) => x.k.map(kmn).sort((a2, b) => b[0] - a2[0])[0] || [0, ""], dt = (x) => +x.d.slice(5, 7) + "/" + +x.d.slice(8), rs9 = (x) => {
    const s = rst(x)[0], e = x.e ? diff(x.e) : 99;
    return s === "open" ? e <= 3 ? ["hot", e === 0 ? "오늘까지" : e + "일 남음"] : ["open", ""] : [s === "end" ? "end" : "soon", ""];
  };
  const dl9 = (e) => !e ? "오늘 마감" : document.querySelector("#app.wide") ? "마감 " + e + "일 전" : e === 1 ? "내일 마감" : e + "일 뒤 마감";
  const pack = (L, k0) => {
    const k = k0 / FF(), G = group(L, k, (c) => c.u9, 72 * FF() ** 2, 68 * FF() ** 2).sort((a2, b) => b.L.length - a2.L.length);
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) if (Math.abs(G[i].x - G[j].x) * k < 86 * FF() ** 2 && Math.abs(G[i].y - G[j].y) * k < 78 * FF() ** 2) {
      G[i].L.push(...G[j].L);
      G.splice(j, 1);
      j = i;
    }
    for (const t of G.slice()) {
      if (t.L.length < 5) continue;
      const m = (v) => {
        t.x = v.reduce((a2, c) => a2 + c.u9[0], 0) / v.length;
        t.y = v.reduce((a2, c) => a2 + c.u9[1], 0) / v.length;
      };
      m(t.L);
      const far = t.L.filter((c) => hyp(c.u9[0] - t.x, c.u9[1] - t.y) * k > 56 * FF());
      if (!far.length || far.length > t.L.length / 2) continue;
      t.L = t.L.filter((c) => !far.includes(c));
      m(t.L);
      G.push(...group(far, k, (c) => c.u9, 72 * FF(), 68 * FF()));
    }
    return G.sort((a2, b) => b.L.length - a2.L.length);
  };
  const wd9 = (x) => "일월화수목금토"[new Date(+x.d.slice(0, 4), +x.d.slice(5, 7) - 1, +x.d.slice(8)).getDay()], tr9 = (x) => /트레일/.test(x.k.join());
  function bibs(o) {
    const F = FF(), k = 2 ** (o.z - 15), X = (x) => (x - o.x) * k + o.W / 2, Y = (y) => (y - o.y) * k + o.H / 2, G = pack(o.L.filter((c) => {
      const x = X(c.u9[0]), y = Y(c.u9[1]), I = o.inner;
      return x >= I[0] && x <= I[2] && y >= I[1] && y <= I[3];
    }), k).slice(), B = [], TL = [], TB = [], h = [], seen = /* @__PURE__ */ new Set(), inI = (t) => {
      const x = X(t.x), y = Y(t.y), I = o.inner;
      return x >= I[0] - 6 && x <= I[2] + 6 && y >= I[1] - 2 && y <= I[3] + 4;
    }, me = o.me ? [X(o.me.x) - 23, Y(o.me.y) - 23, X(o.me.x) + 23, Y(o.me.y) + 23] : null;
    for (let t9 = 0; t9 < 12; t9++) {
      let bad = -1;
      const V9 = G.filter(inI).length;
      B.length = TL.length = TB.length = h.length = 0;
      seen.clear();
      G.forEach((t2, i) => {
        const x = X(t2.x), y = Y(t2.y);
        const I = o.inner;
        if (x < I[0] - 6 || x > I[2] + 6 || y < I[1] - 2 || y > I[3] + 4) return;
        const L = t2.L, n2 = L.length, ord = { hot: 0, open: 1, soon: 2, end: 3 }, r = L.map((x2) => [rs9(x2), x2]).sort((p, q2) => ord[p[0][0]] - ord[q2[0][0]] || (p[1].d < q2[1].d ? -1 : 1)), r0 = o.sel && r.find((z) => z[1] === o.sel) || r[0], [s, u] = r0[0], R = r0[1], lg = long(R)[1].replace("산길 ", ""), on = o.sel === R, id = "b" + RACES.indexOf(R) + n2, no = L.filter((x2) => ["open", "hot"].includes(rs9(x2)[0])).length, hot = s === "hot" ? ic("clock", 14) + dl9(parseInt(u) || 0) : "", tp = n2 > 1 ? hot : hot || (s === "open" ? "접수 중" : s === "soon" ? "접수 전" : "마감"), ct = n2 < 2 ? "" : hot || !no ? n2 + "개" : no === n2 ? n2 + "개 접수 중" : n2 + "개, 접수 중 " + no;
        const kB9 = [R], tr0 = kB9.every(tr9), V9k = kB9.flatMap((x2) => x2.k).map(kmn).map((v) => v[0]).filter((v) => v > 0), nk9 = [...new Set(V9k.filter((v) => v < 20 || v > 21.5 && v < 42 || v > 43))].sort((a2, b) => a2 - b), k3 = nk9.map(kf).concat(V9k.some((v) => v >= 20 && v <= 21.5) ? "하프" : [], V9k.some((v) => v >= 42 && v <= 43) ? "풀" : []), kB = L.filter((x2) => !no || ["open", "hot"].includes(rs9(x2)[0])), kc9 = (a2, b) => kB.filter((x2) => x2.k.some((q2) => {
          const v = kmn(q2)[0];
          return v >= a2 && v <= b;
        })).length, kR = kB.filter((x2) => !x2.k.some((q2) => {
          const v = kmn(q2)[0];
          return v >= 4.5 && v <= 5.5 || v >= 9.5 && v <= 10.5 || v >= 20 && v <= 21.5 || v >= 42 && v <= 43;
        })), kO = [kR.length === 1 && long(kR[0])[0] ? kf(long(kR[0])[0]) : "그 밖", kR.length], kN = 1 ? "" : [["5km", kc9(4.5, 5.5)], ["10km", kc9(9.5, 10.5)], ["하프", kc9(20, 21.5)], ["풀", kc9(42, 43)]].concat([kO]).filter((v) => v[1]), k4 = 0 ? [[4.5, 5.5, "5km"], [9.5, 10.5, "10km"], [20, 21.5, "하프"], [42, 43, "풀"]].filter((q2) => V9k.some((v) => v >= q2[0] && v <= q2[1])).map((q2) => q2[2]) : [], kt = k4.length > 1 ? k4.join(", ") : k3.length > 4 ? k3.slice(0, 2).concat(k3.slice(-2)).join(", ") : k3.join(", "), fw9 = innerWidth > 999 ? 14 : 13, cw = Math.max(78, kN ? kN.reduce((v, q2) => v + Math.max(tw(q2[0], "700 13px"), tw(q2[1] + "개", "800 14px")) + 13, 11) : tw(kt, "800 14px") + (tr0 ? 68 : 24), n2 > 1 ? tw(dt(R), "700 23px") * 0.8 + tw((s === "open" || s === "hot" ? "접수 중" : "가장 먼저") + " (토)", "700 " + fw9 + "px") + 27 : 0);
        seen.add(id);
        const stm = (u2, yb, z) => {
          for (let q9 = 0.12; q9 < 1; q9 += 0.11) {
            const X9 = x + (u2 - x) * q9, Y9 = y + (yb - y) * q9;
            if (X9 > z[0] - 3 && X9 < z[2] + 3 && Y9 > z[1] && Y9 < z[3]) return 1;
          }
          return 0;
        }, cvr = (b) => {
          let e = 0;
          for (const t3 of TL) for (let q9 = 0; q9 < 1; q9 += 0.12) {
            const X9 = t3[0] + (t3[2] - t3[0]) * q9, Y9 = t3[1] + (t3[3] - t3[1]) * q9;
            if (X9 > b[0] - 5 && X9 < b[2] + 5 && Y9 > b[1] - 5 && Y9 < b[3] + 5) {
              e += 11;
              break;
            }
          }
          for (const t3 of G) {
            if (t3 === G[i] || !inI(t3)) continue;
            const X9 = X(t3.x), Y9 = Y(t3.y);
            if (X9 > b[0] - 9 && X9 < b[2] + 9 && Y9 > b[1] - 9 && Y9 < b[3] + 9) e += 9;
          }
          return Math.min(22, e);
        }, hd = 1, hw = Math.max(cw / 2 + 4, ((tp ? tw(tp.replace(/<svg.*<\/svg>/, ""), "800 " + (innerWidth > 999 ? 14 : 13) + "px") + (hot ? 36 : 18) : 0) + (ct ? tw(ct, "800 " + (innerWidth > 999 ? 14 : 13) + "px") + 18 : 0) + (tp && ct ? 5 : 0)) / 2) * F * (on ? 1.16 : 1), ht = (kN ? 106 : 90) * F * (on ? 1.2 : 1), AV = o.avoid || [];
        if (bad >= 0) return;
        const un = AV.some((z) => x > z[0] - 4 && y > z[1] - 4 && y < z[3] + 4);
        if (un && V9 > 1 && t9 < 11) {
          bad = i;
          return;
        }
        let g0 = null;
        for (const f2 of [0, 1]) for (const lf of f2 ? [0] : [0, 24, 46]) for (const dx of [0, 24, -24, 48, -48, hw, -hw, hw + 16, -hw - 16, hw + 46, -hw - 46, hw + 76, -hw - 76, hw + 120, -hw - 120, I[0] + hw - x, I[2] - hw - x]) {
          const u2 = x + dx, b = f2 ? [u2 - hw, y + 12, u2 + hw, y + 14 + ht] : [u2 - hw, y - ht - 13 - lf, u2 + hw, y + 4 - lf], q2 = lf * 0.03 + Math.abs(dx) * 0.02 + f2 * 1.8 + (b[1] < I[1] - 4 || b[3] > I[3] + 6 || b[0] < I[0] - 6 || b[2] > I[2] + 6 ? 60 : 0) + (AV.some((z) => hit(z, b)) || hit([I[0] - 8, I[3] - 15 * F, I[0] + 122 * F, I[3] + 8], b) ? 40 : 0) + (B.some((z) => hit(z, b, 3)) ? 25 : 0) + (Math.abs(dx) > Math.max(104 * F, hw + 50) ? 30 : 0), sf = (me && hit(me, b) ? 16 : 0) + cvr(b) + (B.some((z) => stm(u2, f2 ? y + 20 : y - 20 - lf, z)) ? 11 : 0) + (o.names || []).filter((z) => stm(u2, f2 ? y + 20 : y - 20 - lf, z)).length * 2.5 + (o.names || []).filter((z) => hit(z, b)).length * 0.8;
          if (!g0 || q2 + sf < g0.q + g0.sf - 1e-6) g0 = { q: q2, sf, u: u2, f: f2, b, lf };
        }
        if ((g0.q >= 25 || B.some((z) => x > z[0] - 3 && x < z[2] + 3 && y > z[1] - 3 && y < z[3] + 3) || Math.abs(g0.u - x) > Math.max(104 * F, hw + 50)) && V9 > 1 && t9 < 11) {
          bad = i;
          return;
        }
        if (g0.q >= 100) return;
        const f = g0.f, px = g0.u, b9 = g0.b, sh = 1;
        if (sh) {
          TL.push([x, y, px, f ? y + 20 : y - 20 - g0.lf, s]);
          TB.push([x - 8, y - 8, x + 8, y + 8]);
        }
        B.push(b9);
        h.push(`<button class="k99b k9${s}${n2 > 1 ? " k9mn" : ""}${sh ? " k9sh" : ""}${f ? " k9fl" : ""}${on ? " k9on" : o.sel ? " k9dm" : ""}${last.has(id) ? "" : " k9in"}" style="left:${px.toFixed(1)}px;top:${(f ? y + 14 : y - 13 - g0.lf).toFixed(1)}px" ${n2 > 1 ? a("mxg", i) : a("mxo", RACES.indexOf(R))} aria-label="${n2 > 1 ? `대회 ${n2}개, ${s === "open" || s === "hot" ? "접수 중" : "가장 먼저"} ` : ""}${esc(R.n)} ${dt(R)} ${wd9(R)}요일 ${long(R)[1]} ${s === "hot" ? u === "오늘까지" ? "접수 오늘까지" : "접수 " + u : tp.replace(/<.*>/, "")}"><s>${tp ? `<i>${tp}</i>` : ""}${ct ? `<em>${ct}</em>` : ""}</s><span style="width:${cw.toFixed(0)}px">${(() => {
          const b92 = `<b>${n2 > 1 ? `<u>${s === "open" || s === "hot" ? "접수 중" : "가장 먼저"}</u>` : ""}${dt(R)}<u>(${wd9(R)})</u></b>`, k9 = `<small>${(tr0 ? ic("gm", 14) + "산길 " : "") + (kt || "달리기")}</small>`;
          return b92 + k9;
        })()}</span></button>`);
      });
      if (bad < 0) break;
      const t = G[bad];
      let m = -1, bd = 1e18;
      G.forEach((q2, i) => {
        if (i === bad || !inI(q2)) return;
        const d = hyp(q2.x - t.x, q2.y - t.y);
        if (d < bd) {
          bd = d;
          m = i;
        }
      });
      if (m < 0) break;
      const q = G[m], n = t.L.length + q.L.length;
      G[m] = { ...q, L: q.L.concat(t.L), x: (q.x * q.L.length + t.x * t.L.length) / n, y: (q.y * q.L.length + t.y * t.L.length) / n };
      G.splice(bad, 1);
      G.sort((a2, b) => b.L.length - a2.L.length);
    }
    last = seen;
    B.push(crd(o.inner), ...rim(o), ...TB);
    if (me) B.push(me);
    return { html: h.join(""), B, G, paint(g, L) {
      const P = C(), st = getComputedStyle(document.querySelector(".app"));
      g.save();
      if (P.glow && L && S.th === "neon") {
        g.globalAlpha = 0.5;
        g.fillStyle = L.land;
        g.fillRect(0, 0, o.W, o.H);
        g.globalAlpha = 1;
      }
      for (const [x, y, u, v, s] of TL) {
        const c = st.getPropertyValue(s === "end" ? "--mut" : s === "soon" ? "--ink" : "--btn").trim() || "#1b0f45";
        tail(g, { x: u, y: v, w: 72, v: [x, y] }, P, c);
      }
      g.restore();
    } };
  }
  const RG = [["수도권", ["서울", "경기", "인천"]], ["강원", ["강원"]], ["충청", ["충남", "충북", "대전", "세종"]], ["전북", ["전북"]], ["전남 광주", ["전남", "광주"]], ["경북 대구", ["경북", "대구"]], ["경남 부산", ["경남", "부산", "울산"]], ["제주", ["제주"]]];
  function regs(o) {
    const k = 2 ** (o.z - 15), X = (x) => (x - o.x) * k + o.W / 2, Y = (y) => (y - o.y) * k + o.H / 2, A = [], B = [], h = [], G = [], I = o.inner, F = FF(), AV = (o.avoid || []).concat([crd(I)], o.me ? [[X(o.me.x) - (F > 1 || I[3] - I[1] < 330 ? 12 : 23), Y(o.me.y) - (F > 1 || I[3] - I[1] < 330 ? 12 : 23), X(o.me.x) + (F > 1 || I[3] - I[1] < 330 ? 12 : 23), Y(o.me.y) + (F > 1 || I[3] - I[1] < 330 ? 12 : 23)]] : []), lo = I[3] - I[1] < 330;
    for (const [n, S2] of RG) {
      const L = o.L.filter((c) => S2.includes(o.sd(c)));
      if (!L.length) continue;
      const P = S2.map(o.at).filter(Boolean), x = P.reduce((v, p) => v + p[0], 0) / P.length, y = P.reduce((v, p) => v + p[1], 0) / P.length;
      A.push({ n, L, x, y, ax: X(x), ay: Y(y), px: X(x), py: Y(y), hot: o.R ? L.filter((x2) => rs9(x2)[0] === "hot").map((x2) => diff(x2.e)).sort((a2, b) => a2 - b) : [] });
      const t = A.at(-1), cn = L.length.toLocaleString();
      t.tx = t.ax;
      t.ty = t.ay;
      {
        const O = o.R && !lo && F === 1 ? L.filter((x2) => ["open", "hot"].includes(rs9(x2)[0])).sort((a2, b) => a2.d < b.d ? -1 : 1) : [];
        t.no9 = O.length;
        t.d9 = O[0] ? dt(O[0]) : "";
      }
      if (n === "제주" && !lo) {
        t.ay -= 46 * F;
        t.py = t.ay;
      }
      if (!o.R && !lo && F === 1) {
        const m = {};
        for (const c of L) {
          const q = kd(c);
          m[q] = (m[q] || 0) + 1;
        }
        t.kk = Object.entries(m).sort((a2, b) => b[1] - a2[1]).slice(0, 2).map((v) => v[0]);
      }
      t.w = (lo ? tw(n, "800 15px") + tw(cn, "700 14px") + 28 + (t.hot.length ? 92 : 0) : Math.max(tw(n, "800 15px") + 26, t.kk ? tw(cn + "개", "700 14px") + 62 : 0, t.no9 ? Math.max(tw(n + " " + cn + "개", "800 15px") + 26, tw("접수 중 " + t.no9 + t.d9, "700 13px") + 48) : 0, t.hot.length ? 126 : 0)) * F;
      t.h = (lo ? 34 : 48) * F;
      t.up = !lo && t.hot.length ? 22 * F : 0;
    }
    if (lo) {
      A.sort((a2, b) => b.hot.length - a2.hot.length || b.L.length - a2.L.length);
      for (const t of A) {
        let g0 = null;
        for (let dx = -204; dx <= 168; dx += 6) for (let dy = -240; dy <= 126; dy += 3) {
          const u = t.ax + dx, v = t.ay + dy, b = [u - t.w / 2, v - t.h / 2, u + t.w / 2, v + t.h / 2], d = Math.abs(dx) * 0.8 + Math.abs(dy);
          if (!t.hot.length && d > 104 || g0 && d >= g0.d || b[0] < I[0] + 2 || b[2] > I[2] - 2 || b[1] < I[1] - 3 || b[3] > I[3] - 3 || AV.some((z) => hit(z, b, 1)) || B.some((z) => hit(z, b, 5))) continue;
          g0 = { d, u, v, b };
        }
        t.no = !g0;
        if (g0) {
          t.px = g0.u;
          t.py = g0.v;
          B.push(g0.b);
        }
      }
    } else for (let t = 0; t < 700; t++) {
      let m = 0;
      const pl = t < 300 ? 0.04 : 0;
      for (let i = 0; i < A.length; i++) {
        const p = A[i];
        p.px += (p.ax - p.px) * pl;
        p.py += (p.ay - p.py) * pl;
        for (let j = i + 1; j < A.length; j++) {
          const q = A[j], dx = p.px - q.px, dy = p.py - q.py, ox = (p.w + q.w) / 2 + 8 - Math.abs(dx), oy = (p.h + q.h) / 2 + 11 + (dy > 0 ? p.up : q.up) - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          m = 1;
          if (ox < oy * 1.3) {
            const d = (dx < 0 ? -1 : 1) * ox / 2;
            p.px += d;
            q.px -= d;
          } else {
            const d = (dy < 0 ? -1 : 1) * oy / 2;
            p.py += d;
            q.py -= d;
          }
        }
        p.px = Math.max(I[0] + p.w / 2 + 4, Math.min(I[2] - p.w / 2 - 6, p.px));
        p.py = Math.max(I[1] + p.h / 2 + p.up + 2, Math.min(I[3] - p.h / 2 - 2, p.py));
        for (const z of AV) {
          const b = [p.px - p.w / 2 - 5, p.py - p.h / 2 - p.up - 3, p.px + p.w / 2 + 5, p.py + p.h / 2 + 3];
          if (!hit(z, b)) continue;
          m = 1;
          const dl = b[2] - z[0], dr = z[2] - b[0], du = b[3] - z[1];
          if (z[0] < I[0] + 20 && dr < du) p.px += dr;
          else if (z[0] > I[0] + 20 && dl < du) p.px -= dl;
          else p.py -= du;
        }
      }
      if (!m && t > 40) break;
    }
    for (const t of A) {
      if (t.no) continue;
      h.push(`<button class="k99n${lo ? " k9lo" : ""}" style="left:${t.px.toFixed(1)}px;top:${t.py.toFixed(1)}px" ${a("mxg", G.length)} aria-label="${t.n} ${o.R ? "대회" : "코스"} ${t.L.length}개${t.hot.length ? ", 접수 곧 마감 " + t.hot.length + "개" : ""}"><span><b>${t.n}${t.no9 ? " " + t.L.length + "개" : ""}</b><small>${(t.kk || []).map((q) => `<i9 class="k${q}">${ic(GL[q], 15)}</i9>`).join("")}${t.no9 ? `<u9>접수 중 ${t.no9}</u9><u9 class="k9d">${ic("cal", 14)}${t.d9}</u9>` : t.L.length.toLocaleString() + (lo ? "" : "개")}</small>${lo && t.hot.length ? `<i>${ic("clock", 13)}${dl9(t.hot[0])}</i>` : ""}</span>${!lo && t.hot.length ? `<i>${ic("clock", 13)}${dl9(t.hot[0])} ${t.hot.length}개</i>` : ""}</button>`);
      G.push(t);
    }
    return { html: h.join(""), B: [[0, 0, o.W, o.H]], G, paint(g, L) {
      const ink = getComputedStyle(document.querySelector(".app")).getPropertyValue("--ink").trim() || "#1b0f45";
      g.save();
      if (lo) for (const t of A) {
        if (!t.no && hyp(t.ax - t.px, t.ay - t.py) < 26 || t.ay > I[3] - 8 || AV.some((z) => hit(z, [t.ax - 6, t.ay - 6, t.ax + 6, t.ay + 6]))) continue;
        g.beginPath();
        if (!t.no) {
          g.moveTo(t.ax, t.ay);
          g.lineTo(t.px, t.py);
          g.lineWidth = 2;
          g.strokeStyle = ink;
          g.stroke();
          g.beginPath();
        }
        g.arc(t.ax, t.ay, 4.5, 0, 7);
        g.fillStyle = C().cs;
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = ink;
        g.stroke();
      }
      else for (const t of A) {
        const x = t.tx, y = t.ty, b = [t.px - t.w / 2, t.py - t.h / 2 - t.up, t.px + t.w / 2, t.py + t.h / 2];
        if (x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 4 && y < b[3] + 4) continue;
        if (A.some((q) => q !== t && x > q.px - q.w / 2 - 6 && x < q.px + q.w / 2 + 6 && y > q.py - q.h / 2 - q.up - 6 && y < q.py + q.h / 2 + 6)) continue;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(Math.max(b[0] + 14, Math.min(b[2] - 14, x)), t.py);
        g.lineWidth = 2;
        g.strokeStyle = ink;
        g.stroke();
        if (o.me && hyp(X(o.me.x) - x, Y(o.me.y) - y) < 20) continue;
        g.beginPath();
        g.arc(x, y, 4.5, 0, 7);
        g.fillStyle = C().cs;
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = ink;
        g.stroke();
      }
      g.restore();
    } };
  }
  Object.assign(IC, { rn99: "M15.500 5.500a1.700 1.700 0 100-3.400 1.700 1.700 0 000 3.400zM13 8.500l-2.500 5 4 2.500-1 5.500M10.500 13.500L9 17.500l-4.500.5M13 8.500l3.500 3 3-1.500M13 8.500L9 9l-2 3.500", rt99: "M6 21a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM18 8a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8.500 18.500H15a3.500 3.500 0 000-7H9a3.500 3.500 0 010-7h6.500", ut99: "M9 14L4 9l5-5M4 9h10a5.500 5.500 0 010 11h-4", up99: "M4 17l8-9 8 9M12 8v0" });
  const api = { run: 1, C, kd, KN, GL, nm: nm9, kml, scene: (o) => o.sd ? regs(o) : o.R ? bibs(o) : scene(o), shp, ribbon, mini, tag, rs, fit, group, pack, known, orient, climbs, long, rs9, rise, hill, flat: flat9 };
  rise();
  return api;
})();
