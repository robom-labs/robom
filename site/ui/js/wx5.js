window.WX5 = (() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)"), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => {
    v = cl((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  };
  let sd = 7;
  const seed = (s) => {
    sd = s >>> 0 || 7;
  }, rn = () => {
    sd ^= sd << 13;
    sd >>>= 0;
    sd ^= sd >>> 17;
    sd ^= sd << 5;
    sd >>>= 0;
    return sd / 4294967296;
  }, rr = (a, b) => a + (b - a) * rn();
  const CV = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }, G2 = (c) => c.getContext("2d");
  const mc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], rgb = (c, o = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${o})`, mul = (a, b) => [a[0] * b[0] / 255, a[1] * b[1] / 255, a[2] * b[2] / 255];
  const NT = (() => {
    seed(91);
    const t = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) t[i] = rn();
    return t;
  })();
  const n1 = (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return mix(NT[i & 1023], NT[i + 1 & 1023], u);
  }, n2 = (x, y) => {
    const j = Math.floor(y), f = y - j, u = f * f * (3 - 2 * f);
    return mix(n1(x + j * 57.3), n1(x + (j + 1) * 57.3), u);
  };
  const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.1 + 9, y * 2.1 + 3) * 0.3 + n2(x * 4.3 + 5, y * 4.3 + 7) * 0.15;
  function blur(c, k) {
    if (k <= 1) return c;
    let a = c, w = c.width, h = c.height;
    const S = [];
    while (k > 1.05) {
      const f = Math.min(2, k);
      w /= f;
      h /= f;
      const b = CV(w, h), g = G2(b);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(a, 0, 0, b.width, b.height);
      S.push(b);
      a = b;
      k /= f;
    }
    for (let i = S.length - 2; i >= -1; i--) {
      const t = i < 0 ? c : S[i], b = CV(t.width, t.height), g = G2(b);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(a, 0, 0, b.width, b.height);
      a = b;
    }
    return a;
  }
  function lens(c, R) {
    const W = c.width, H = c.height, g = G2(c), I = g.getImageData(0, 0, W, H), d = I.data, V = W + 1, T = [0, 1, 2, 3].map(() => new Float64Array(V * H)), U = new Float32Array(256), r = Math.ceil(R), hw = [];
    for (let i = 0; i < 256; i++) U[i] = Math.pow(i / 255, 2.6);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, o2 = y * V + x, a = d[i + 3] / 255;
      T[0][o2 + 1] = T[0][o2] + U[d[i]] * a;
      T[1][o2 + 1] = T[1][o2] + U[d[i + 1]] * a;
      T[2][o2 + 1] = T[2][o2] + U[d[i + 2]] * a;
      T[3][o2 + 1] = T[3][o2] + a;
    }
    let n = 0;
    for (let y = -r; y <= r; y++) {
      const w = R * R - y * y;
      hw.push(w < 0 ? -1 : Math.floor(Math.sqrt(w)));
      if (w >= 0) n += hw[hw.length - 1] * 2 + 1;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let a = 0, b = 0, e = 0, s = 0;
      for (let j = -r; j <= r; j++) {
        const w = hw[j + r];
        if (w < 0) continue;
        const o2 = Math.max(0, Math.min(H - 1, y + j)) * V, p = o2 + Math.min(W, x + w + 1), q = o2 + Math.max(0, x - w);
        a += T[0][p] - T[0][q];
        b += T[1][p] - T[1][q];
        e += T[2][p] - T[2][q];
        s += T[3][p] - T[3][q];
      }
      const i = (y * W + x) * 4;
      if (s < 2e-3) {
        d[i + 3] = 0;
        continue;
      }
      d[i] = 255 * Math.pow(a / s, 0.3846);
      d[i + 1] = 255 * Math.pow(b / s, 0.3846);
      d[i + 2] = 255 * Math.pow(e / s, 0.3846);
      d[i + 3] = 255 * Math.min(1, s / n);
    }
    const o = CV(W, H);
    G2(o).putImageData(I, 0, 0);
    return o;
  }
  const SP = {};
  const rad = (r, st) => {
    const c = CV(r * 2, r * 2), g = G2(c), q = g.createRadialGradient(r, r, 0, r, r, r);
    st.forEach(([p, k]) => q.addColorStop(p, k));
    g.fillStyle = q;
    g.fillRect(0, 0, r * 2, r * 2);
    return c;
  };
  function sprites() {
    if (SP.f0) return;
    seed(33);
    SP.f0 = rad(16, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.9)"], [1, "rgba(255,255,255,0)"]]);
    SP.f1 = [0, 1, 2, 3].map(() => {
      const c = CV(48, 48), g = G2(c);
      for (let i = 0; i < 15; i++) {
        const a = rr(0, 6.28), d = rr(0, 8) * Math.sqrt(rn()), r = rr(9, 14), x = 24 + Math.cos(a) * d, y = 24 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, "rgba(255,255,255,.27)");
        q.addColorStop(0.5, "rgba(255,255,255,.13)");
        q.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = q;
        g.fillRect(0, 0, 48, 48);
      }
      return c;
    });
    SP.f2 = rad(40, [[0, "rgba(255,255,255,.5)"], [0.4, "rgba(255,255,255,.38)"], [0.75, "rgba(255,255,255,.12)"], [1, "rgba(255,255,255,0)"]]);
    SP.dr = (() => {
      const c = CV(12, 40), g = G2(c), q = g.createLinearGradient(0, 0, 0, 40);
      q.addColorStop(0, "rgba(235,244,255,0)");
      q.addColorStop(0.7, "rgba(235,244,255,.34)");
      q.addColorStop(1, "rgba(240,247,255,.6)");
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(6, 0);
      g.quadraticCurveTo(7, 22, 10, 33);
      g.arc(6, 34, 4.2, 0, 3.15);
      g.quadraticCurveTo(5, 22, 6, 0);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.95)";
      g.beginPath();
      g.ellipse(4.6, 33, 1.1, 2, 0, 0, 7);
      g.fill();
      return c;
    })();
    SP.gl = rad(64, [[0, "rgba(255,255,255,1)"], [0.12, "rgba(255,255,255,.55)"], [0.4, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]]);
    SP.pf = [0, 1, 2].map(() => {
      const c = CV(96, 96), g = G2(c);
      for (let i = 0; i < 22; i++) {
        const a = rr(0, 6.28), d = rr(0, 24), r = rr(12, 24), x = 48 + Math.cos(a) * d, y = 48 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, "rgba(255,255,255,.13)");
        q.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = q;
        g.fillRect(0, 0, 96, 96);
      }
      return c;
    });
    SP.st = (() => {
      const c = CV(12, 128), g = G2(c);
      for (let x = 0; x < 12; x++) {
        const e = 1 - Math.abs(x - 5.5) / 6, q = g.createLinearGradient(0, 0, 0, 128);
        q.addColorStop(0, "rgba(255,255,255,0)");
        q.addColorStop(0.55, `rgba(255,255,255,${0.5 * e * e})`);
        q.addColorStop(0.8, `rgba(255,255,255,${0.72 * e * e})`);
        q.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = q;
        g.fillRect(x, 0, 1, 128);
      }
      return c;
    })();
    SP.ray = (() => {
      const c = CV(64, 256), g = G2(c), I = g.createImageData(64, 256);
      for (let y = 0; y < 256; y++) {
        const t = y / 255, w = 1.5 + t * 24;
        for (let x = 0; x < 64; x++) {
          const u = (x - 31.5) / w, o = (y * 64 + x) * 4;
          I.data[o] = I.data[o + 1] = I.data[o + 2] = 255;
          I.data[o + 3] = 255 * Math.exp(-u * u * 2) * Math.pow(1 - t, 1.25) * Math.min(1, t * 14);
        }
      }
      g.putImageData(I, 0, 0);
      return c;
    })();
    SP.sh = [0, 1].map((k) => {
      const c = CV(256, 256), g = G2(c);
      g.lineCap = "round";
      for (let i = 0; i < (k ? 120 : 70); i++) {
        const x = rr(0, 256), y = rr(0, 256), l = rr(14, 34) * (k ? 0.7 : 1), o = rr(0.12, 0.42);
        for (const dy of [0, -256]) {
          g.strokeStyle = `rgba(255,255,255,${o})`;
          g.lineWidth = k ? 0.7 : 1;
          g.beginPath();
          g.moveTo(x, y + dy);
          g.lineTo(x, y + dy + l);
          g.stroke();
        }
      }
      return c;
    });
    const leaf = (w, f) => {
      const c = CV(w, w), g = G2(c);
      g.translate(w / 2, w / 2);
      g.scale(w / 64, w / 64);
      f(g);
      return c;
    }, vein = (g, L, k) => {
      g.strokeStyle = k;
      g.lineWidth = 0.9;
      L.forEach((p) => {
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
        g.stroke();
      });
    };
    const gin = (a, b) => leaf(64, (g) => {
      const q = g.createLinearGradient(0, -24, 0, 20);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, 16);
      g.bezierCurveTo(-10, 8, -27, 2, -28, -8);
      g.bezierCurveTo(-24, -20, -12, -23, -2, -20);
      g.lineTo(0, -10);
      g.lineTo(3, -20);
      g.bezierCurveTo(13, -23, 25, -19, 28, -7);
      g.bezierCurveTo(26, 2, 10, 8, 0, 16);
      g.fill();
      vein(g, [-24, -15, -7, 8, 16, 24].map((x) => [0, 15, x * 0.4, 0, x, -12 + Math.abs(x) * 0.25]), "rgba(120,80,0,.28)");
      g.strokeStyle = b;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 15);
      g.quadraticCurveTo(1, 22, 5, 29);
      g.stroke();
    });
    const map = (a, b) => leaf(64, (g) => {
      const q = g.createRadialGradient(0, 6, 2, 0, 0, 30);
      q.addColorStop(0, b);
      q.addColorStop(1, a);
      g.fillStyle = q;
      g.beginPath();
      const P = [[-90, 30], [-68, 13], [-40, 28], [-22, 12], [2, 25], [30, 10], [62, 11], [90, 9], [118, 11], [150, 10], [178, 25], [202, 12], [220, 28], [248, 13]];
      P.forEach(([d, r], i) => {
        const t = d * Math.PI / 180, x = Math.cos(t) * r, y = Math.sin(t) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.closePath();
      g.fill();
      g.lineJoin = "round";
      g.strokeStyle = a;
      g.lineWidth = 2;
      g.stroke();
      vein(g, [-90, -40, 2, 178, 220].map((d) => {
        const t = d * Math.PI / 180;
        return [0, 6, Math.cos(t) * 10, Math.sin(t) * 10, Math.cos(t) * 23, Math.sin(t) * 23];
      }), "rgba(70,10,0,.3)");
      g.strokeStyle = b;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 7);
      g.lineTo(2, 28);
      g.stroke();
    });
    const pet = (a, b) => leaf(48, (g) => {
      g.rotate(0.4);
      const q = g.createLinearGradient(0, -22, 0, 20);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, 22);
      g.bezierCurveTo(-19, 8, -17, -18, -5, -23);
      g.lineTo(0, -17);
      g.lineTo(5, -23);
      g.bezierCurveTo(17, -18, 19, 8, 0, 22);
      g.fill();
    });
    SP.lf = { 가을: [gin("#f9cf45", "#e29a1c"), gin("#f3bd34", "#c97f16"), map("#cf3f22", "#8f1f16"), map("#e2762a", "#a8431a")], 봄: [pet("#fff4f7", "#f6bccd"), pet("#ffeaf0", "#eea3ba"), pet("#ffffff", "#fbd5e0")], 여름: [], 겨울: [] };
    SP.bd = [0, 1].map((k) => {
      const c = CV(24, 24), g = G2(c);
      let q = g.createRadialGradient(12, 12.5, 2, 12, 12, 10.5);
      q.addColorStop(0, k ? "rgba(60,72,92,.10)" : "rgba(255,255,255,.05)");
      q.addColorStop(0.72, k ? "rgba(60,72,92,.16)" : "rgba(255,255,255,.09)");
      q.addColorStop(0.9, k ? "rgba(40,50,72,.2)" : "rgba(225,238,252,.09)");
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, 24, 24);
      q = g.createLinearGradient(0, 2, 0, 14);
      q.addColorStop(0, "rgba(0,0,0,.36)");
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = q;
      g.fillRect(0, 0, 24, 24);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "rgba(255,255,255,.98)";
      g.beginPath();
      g.ellipse(8.5, 8, 2.6, 1.9, -0.6, 0, 7);
      g.fill();
      g.fillStyle = k ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.42)";
      g.beginPath();
      g.ellipse(14, 17.5, 4.2, 1.5, -0.25, 0, 7);
      g.fill();
      return c;
    });
  }
  const AW = 250, AH = 450, PC = {};
  function prof(im, key) {
    if (PC[key]) return PC[key];
    const c = CV(AW, AH), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(im, 0, 0, AW, AH);
    let D;
    try {
      D = g.getImageData(0, 0, AW, AH).data;
    } catch {
      return null;
    }
    const A = new Uint8Array(AW * AH);
    for (let i = 0; i < A.length; i++) A[i] = D[i * 4 + 3] > 110 ? 1 : 0;
    const P = { A, D, runs: [], top: new Float32Array(AW).fill(-1), tu: new Float32Array(AW) };
    const skin = (i) => {
      const r = D[i * 4], G = D[i * 4 + 1], b = D[i * 4 + 2];
      return A[i] && r > 140 && r > G + 14 && G > b + 4 && r - b > 34 && r - b < 130;
    }, lum = (i) => D[i * 4] * 0.3 + D[i * 4 + 1] * 0.59 + D[i * 4 + 2] * 0.11;
    P.skin = skin;
    P.lum = lum;
    let sx = 0, sn = 0, y0 = AH, y1 = 0, xa = AW, xb = 0;
    const Yh = AH * 0.21 | 0;
    for (let y = AH * 0.05 | 0; y < Yh; y++) {
      let k = 0;
      for (let x = 0; x < AW; x++) if (skin(y * AW + x)) k++;
      if (k > 12) {
        for (let x = 0; x < AW; x++) if (skin(y * AW + x)) {
          sx += x;
          sn++;
          y0 = Math.min(y0, y);
          if (y < AH * 0.17) {
            y1 = Math.max(y1, y);
            xa = Math.min(xa, x);
            xb = Math.max(xb, x);
          }
        }
      }
    }
    const fx = sn ? sx / sn : AW / 2, fw = Math.max(18, Math.min(44, xb - xa));
    P.face = [fx, y0, fw];
    let mw = 0, mx = 0, my = 0;
    for (let y = y0 + fw * 0.62 | 0; y < y0 + fw * 1.15; y++) for (let x = fx - fw * 0.3 | 0; x < fx + fw * 0.3; x++) {
      const i = (y * AW + x) * 4, q = Math.max(0, D[i] - D[i + 1] - 52);
      mw += q;
      mx += q * x;
      my += q * y;
    }
    P.mouth = mw > 60 ? [mx / mw, my / mw] : [fx, y0 + fw * 0.9];
    let lw = 0, lx = 0, ly = 0;
    for (let y = 4; y < AH * 0.1; y++) for (let x = fx - fw * 0.45 | 0; x < fx + fw * 0.45; x++) {
      const i = y * AW + x;
      if (A[i] && lum(i) > 236) {
        lw++;
        lx += x;
        ly += y;
      }
    }
    P.lamp = lw > 8 && lw < 260 ? [lx / lw, ly / lw] : null;
    {
      let a = AW, b = 0, c0 = AH, d0 = 0, k = 0;
      for (let y = AH * 0.03 | 0; y < AH * 0.1; y++) for (let x = fx - fw * 0.7 | 0; x < fx + fw * 0.7; x++) {
        const i = y * AW + x;
        if (!A[i] || lum(i) > 70) continue;
        let u = 0, v = 0;
        for (let j = 1; j < 13; j++) {
          if (lum(i + j * AW) > 190) u = 1;
          if (y - j > 0 && A[i - j * AW] && lum(i - j * AW) > 150) v = 1;
        }
        if (u && v) {
          k++;
          a = Math.min(a, x);
          b = Math.max(b, x);
          c0 = Math.min(c0, y);
          d0 = Math.max(d0, y);
        }
      }
      P.glass = k > 40 && b - a > 14 ? [a, c0, b, d0] : null;
    }
    const T = [];
    for (let x = 0; x < AW; x++) {
      const L = [];
      for (let y = 1; y < AH - 6; y++) if (A[y * AW + x] && !A[(y - 1) * AW + x]) {
        let ok = 1;
        for (let j = 1; j < 6; j++) if (!A[(y + j) * AW + x]) ok = 0;
        for (let j = 2; j < 4; j++) if (y - j >= 0 && A[(y - j) * AW + x]) ok = 0;
        if (ok) L.push(y);
      }
      L.forEach((y, j) => {
        let q = null, bd = 7;
        for (const t of T) {
          if (t.x1 !== x - 1) continue;
          const dd = Math.abs(t.y[t.y.length - 1] - y);
          if (dd < bd) {
            bd = dd;
            q = t;
          }
        }
        const sh = j > 0 ? y > AH * 0.86 ? 0.85 : 0.1 : 1;
        if (q) {
          q.x1 = x;
          q.y.push(y);
          q.sh.push(sh);
        } else T.push({ x0: x, x1: x, y: [y], sh: [sh] });
      });
    }
    for (const t of T) {
      const n = t.y.length;
      if (n < 7) continue;
      const y = new Float32Array(n), u = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0, k = 0;
        for (let j = -3; j <= 3; j++) if (i + j >= 0 && i + j < n) {
          const w = 4 - Math.abs(j);
          s += t.y[i + j] * w;
          k += w;
        }
        y[i] = s / k;
      }
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3), s = (y[b] - y[a]) / (b - a || 1);
        u[i] = cl((1 / Math.sqrt(1 + s * s) - 0.4) / 0.36) * t.sh[i];
      }
      let mu = 0;
      u.forEach((v) => mu = Math.max(mu, v));
      if (mu < 0.3) continue;
      const tp = new Float32Array(n);
      let d = 0;
      for (let i = 0; i < n; i++) {
        d = u[i] > 0.06 ? d + 1 : 0;
        tp[i] = d;
      }
      d = 0;
      for (let i = n - 1; i >= 0; i--) {
        d = u[i] > 0.06 ? d + 1 : 0;
        tp[i] = Math.min(tp[i], d);
      }
      for (let i = 0; i < n; i++) tp[i] = Math.sqrt(cl(tp[i] / 11));
      const ym = Math.min(...y), mid = (t.x0 + t.x1) / 2, ty = ym < y0 + 2 && Math.abs(mid - fx) < fw * 1.1 ? "hat" : ym > AH * 0.86 ? "ft" : ym < AH * 0.42 ? "sh" : "ot";
      if (ty === "ot" && mu < 0.6) continue;
      P.runs.push({ x0: t.x0, n, y, u, tp, ty, ym, h: new Float32Array(n), sd: rr(0, 900) });
    }
    for (const r of P.runs) for (let i = 0; i < r.n; i++) {
      const x = r.x0 + i;
      if (P.top[x] < 0 || r.y[i] < P.top[x]) {
        P.top[x] = r.y[i];
        P.tu[x] = r.u[i];
      }
    }
    P.drip = [];
    for (let x = 4; x < AW - 4; x++) {
      let b = -1;
      for (let y = AH * 0.3 | 0; y < AH * 0.72; y++) if (A[y * AW + x] && !A[(y + 1) * AW + x] && !A[(y + 4) * AW + x]) b = y;
      if (b > 0) P.drip.push([x, b]);
    }
    P.drip = P.drip.filter(([x, y], i, L) => L.every(([a, b]) => Math.abs(a - x) > 7 || b <= y)).slice(0, 9);
    if (y0 < AH * 0.2) {
      const by = y0 - 1;
      for (const s of [-1, 1]) P.drip.push([fx + s * fw * 0.5, by + 1]);
    }
    P.shoe = [];
    {
      let a = -1;
      const on = (x) => {
        for (let y = AH * 0.935 | 0; y < AH; y++) if (A[y * AW + x]) return 1;
        return 0;
      };
      for (let x = 0; x <= AW; x++) {
        const o = x < AW && on(x);
        if (o && a < 0) a = x;
        if (!o && a >= 0) {
          if (x - a > 8) {
            let b = 0;
            for (let y = AH - 1; y > 0 && !b; y--) for (let j = a; j < x; j++) if (A[y * AW + j]) {
              b = y;
              break;
            }
            P.shoe.push([a, x, b]);
          }
          a = -1;
        }
      }
    }
    P.gy = Math.max(AH * 0.96, ...P.shoe.map((s) => s[2]));
    P.cl = [];
    seed(5);
    for (let k = 0; k < 2600 && P.cl.length < 900; k++) {
      const x = rr(0, AW) | 0, y = rr(0.03, 0.93) * AH | 0, i = y * AW + x;
      if (!A[i] || !A[i - 2] || !A[i + 2] || skin(i)) continue;
      if (y > y0 - 2 && y < y0 + fw * 1.35 && Math.abs(x - fx) < fw * 0.62) continue;
      P.cl.push([x, y, lum(i) > 150 ? 1 : 0]);
    }
    P.sk = [];
    for (let k = 0; k < 5e3 && P.sk.length < 260; k++) {
      const x = rr(4, AW - 4) | 0, y = rr(0.24, 0.9) * AH | 0, i = y * AW + x;
      if (skin(i) && skin(i - 3) && skin(i + 3) && y > y0 + fw * 1.7) P.sk.push([x, y, 1]);
    }
    P.ld = [];
    for (let k = 0; k < 9e3 && P.ld.length < 420; k++) {
      const x = rr(4, AW - 4) | 0, y = rr(0.17, 0.62) * AH | 0, i = y * AW + x;
      if (!A[i] || !A[i - 3] || !A[i + 3] || skin(i) || y < y0 + fw * 1.35 && Math.abs(x - fx) < fw * 0.62) continue;
      if (lum(i + 2 * AW) - lum(i - 2 * AW) > 9) P.ld.push([x, y]);
    }
    P.trim = null;
    return PC[key] = P;
  }
  const MK = {};
  function edge5(cv, key) {
    if (MK[key]) return MK[key];
    const W = cv.width, H = cv.height, I = G2(cv).getImageData(0, 0, W, H), d = I.data, N = W * H, a = new Float32Array(N), b = new Float32Array(N), R = 6;
    for (let i = 0; i < N; i++) a[i] = d[i * 4 + 3] / 255;
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -R; y < H; y++) {
        if (y + R < H) s += a[(y + R) * W + x];
        if (y - R - 1 >= 0) s -= a[(y - R - 1) * W + x];
        if (y >= 0) b[y * W + x] = s / (2 * R + 1);
      }
    }
    for (let y = 0; y < H; y++) {
      const v = y / H, ok = sst(0.2, 0.24, v) * (1 - sst(0.9, 0.93, v));
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let m = 1;
        if (ok && a[i] > 0 && b[i] < 0.999) {
          const x0 = Math.max(0, x - 3), x1 = Math.min(W - 1, x + 3), yu = Math.max(0, y - 8) * W, yd = Math.min(H - 1, y + 8) * W, gx = Math.abs(b[y * W + x1] - b[y * W + x0]), gy = Math.abs(b[yd + x] - b[yu + x]);
          m = mix(1, sst(0.3, 0.56, b[i]), ok * sst(0.12, 0.4, gx - gy * 0.8));
        }
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0;
        d[i * 4 + 3] = m * 255;
      }
    }
    const c = CV(W, H);
    G2(c).putImageData(I, 0, 0);
    return MK[key] = { c, u: null, w: null };
  }
  function gap5(cv) {
    const W = cv.width, H = cv.height, g = G2(cv), I = g.getImageData(0, 0, W, H), d = I.data, N = W * H, m = new Uint8Array(N), y0 = H * 0.2 | 0, y1 = H * 0.9 | 0;
    for (let i = y0 * W; i < y1 * W; i++) {
      const a = d[i * 4 + 3], r = d[i * 4], G = d[i * 4 + 1], b = d[i * 4 + 2], lo = Math.min(r, G, b);
      if (a > 24 && lo > 138 && Math.max(r, G, b) - lo < 30) m[i] = 1;
    }
    const st = [], L = [];
    for (let s = y0 * W; s < y1 * W; s++) {
      if (m[s] !== 1) continue;
      st.length = L.length = 0;
      st.push(s);
      m[s] = 2;
      let t = 0;
      while (st.length) {
        const i = st.pop();
        L.push(i);
        for (const j of [i - 1, i + 1, i - W, i + W]) {
          if (j < 0 || j >= N) continue;
          if (m[j] === 1) {
            m[j] = 2;
            st.push(j);
          } else if (!m[j] && d[j * 4 + 3] < 60) t++;
        }
      }
      if (t < 3 || L.length > 900 || t < L.length * 0.12) continue;
      for (const i of L) {
        const lo = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
        d[i * 4 + 3] *= 1 - sst(138, 196, lo);
      }
    }
    g.putImageData(I, 0, 0);
  }
  const cut5 = (im, o, cv) => {
    const f = () => {
      if (im.isConnected && im.src !== o.u) im.src = o.u;
    };
    if (o.u) return f();
    if (o.w) return o.w.push(f);
    o.w = [f];
    cv.toBlob((B) => {
      if (!B) return;
      const u = URL.createObjectURL(B), n = new Image();
      n.src = u;
      n.decode().then(() => {
        o.k = n;
        o.u = u;
        o.w.forEach((f2) => f2());
        o.w = [];
      }).catch(() => {
      });
    });
  };
  function trim(P, im) {
    if (P.trim) return P.trim;
    const c = CV(AW * 2, AH * 2), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(im, 0, 0, AW * 2, AH * 2);
    const I = g.getImageData(0, 0, AW * 2, AH * 2), d = I.data, W = AW * 2, H = AH * 2, m = new Uint8Array(W * H);
    for (let i = 0; i < m.length; i++) {
      const r = d[i * 4], G = d[i * 4 + 1], b = d[i * 4 + 2], a = Math.max(r, G, b), z = Math.min(r, G, b), y = i / W | 0;
      m[i] = d[i * 4 + 3] > 150 && y > H * 0.17 && y < H * 0.845 && (a > 140 && a - z > 92) && !(r > G && G > b && r - b < 135 && r - G < 78) ? 1 : 0;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let o = 0;
      if (m[i]) {
        let l = 0, r = 0;
        for (let j = 1; j < 13; j++) {
          if (x - j < 0 || !m[i - j]) {
            l = 1;
            break;
          }
        }
        for (let j = 1; j < 13; j++) if (!m[i + j]) {
          r = 1;
          break;
        }
        o = l && r ? 1 : 0;
      }
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
      d[i * 4 + 3] = o * 235;
    }
    g.putImageData(I, 0, 0);
    P.trim = [blur(c, 1.7), blur(c, 7)];
    return P.trim;
  }
  function sun(mo, H, dk) {
    const dec = -23.44 * Math.cos((mo - 1 + 0.7 + 0.33) / 12 * 2 * Math.PI) * Math.PI / 180, la = 37.55 * Math.PI / 180, ha = (H - 12.5) * 15 * Math.PI / 180, s = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha);
    let al = Math.asin(s);
    let az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(ha));
    al *= 180 / Math.PI;
    if (dk) al = Math.min(al, H >= 20 || H < 5 ? -14 : -3);
    else al = Math.max(al, 2.5);
    return { al, az: -Math.abs(az) - 0.01 };
  }
  const MON = { 봄: 4, 여름: 7, 가을: 10.6, 겨울: 1 };
  function env(p) {
    const dk = p.H >= 18 || p.H < 7, su = sun(p.mo, p.H, dk), ov = Math.max(p.mm > 0 ? sst(0, 3, p.mm) * 0.5 + 0.5 : 0, p.sn > 0 ? 0.8 : 0, p.pp > 60 ? 0.45 : 0), d = cl((p.pm - 20) / 85), tb = su.al > 9 ? "day" : su.al > 0 ? "gold" : su.al > -8 ? "dusk" : "night";
    const Q = { day: { z: [56, 128, 206], h: [190, 221, 244], g: [255, 250, 240], hz: [200, 220, 238], li: [255, 248, 232] }, gold: { z: [92, 112, 170], h: [255, 196, 140], g: [255, 214, 172], hz: [246, 200, 160], li: [255, 206, 150] }, dusk: { z: [34, 44, 92], h: [150, 112, 140], g: [112, 112, 166], hz: [92, 88, 132], li: [190, 180, 220] }, night: { z: [9, 16, 40], h: [34, 48, 92], g: [72, 84, 132], hz: [34, 46, 88], li: [176, 196, 240] }, mgold: { z: [98, 134, 200], h: [255, 216, 206], g: [232, 220, 236], hz: [226, 206, 220], li: [255, 226, 212] }, mdusk: { z: [24, 38, 92], h: [238, 164, 134], g: [128, 120, 162], hz: [178, 132, 146], li: [216, 206, 236] } }[p.H < 12 && (tb === "gold" || tb === "dusk") ? "m" + tb : tb];
    const OV = { day: { z: [122, 138, 158], h: [196, 206, 216], g: [206, 214, 224], hz: [182, 194, 206] }, gold: { z: [112, 116, 140], h: [190, 176, 176], g: [196, 184, 186], hz: [172, 166, 176] }, dusk: { z: [42, 50, 78], h: [88, 92, 120], g: [100, 106, 146], hz: [74, 80, 112] }, night: { z: [16, 23, 44], h: [42, 54, 88], g: [68, 80, 126], hz: [38, 48, 82] } }[tb];
    const e = { tb, su, ov, d, dk, z: mc(Q.z, OV.z, ov), h: mc(Q.h, OV.h, ov), g: mc(Q.g, OV.g, ov), hz: mc(Q.hz, OV.hz, ov), li: mc(Q.li, [225, 232, 240], ov), lamp: tb === "night" || tb === "dusk", sun: p.mm <= 0 && p.sn <= 0 && (tb === "day" || tb === "gold") ? cl(1 - ov * 1.25) * (1 - d * 0.55) : 0 };
    if (p.sn > 0) {
      e.h = mc(e.h, e.dk ? [70, 84, 124] : [186, 199, 217], 0.7);
      e.z = mc(e.z, e.dk ? [24, 32, 62] : [120, 136, 162], 0.6);
      e.hz = mc(e.hz, e.dk ? [62, 76, 108] : [180, 194, 214], 0.75);
      if (e.dk) e.g = mc(e.g, [116, 128, 156], 0.6);
    }
    if (p.mm > 6) {
      const q = cl((p.mm - 6) / 12);
      e.z = mc(e.z, e.dk ? [16, 22, 38] : [98, 110, 126], q * 0.8);
      e.h = mc(e.h, e.dk ? [36, 44, 66] : [150, 162, 176], q * 0.8);
      e.g = mc(e.g, e.dk ? [62, 72, 104] : [142, 158, 176], q * 0.75);
      e.hz = mc(e.hz, e.dk ? [40, 50, 76] : [156, 169, 184], q * 0.85);
    }
    const du = e.dk ? [70, 64, 58] : [214, 190, 142];
    e.h = mc(e.h, du, d * 0.8);
    e.z = mc(e.z, e.dk ? [40, 38, 42] : [176, 164, 136], d * 0.75);
    e.hz = mc(e.hz, du, d * 0.85);
    return e;
  }
  const TR = { 봄: [[255, 240, 245], [250, 213, 225], [240, 184, 203], [190, 140, 164]], 여름: [[176, 212, 92], [116, 172, 66], [66, 126, 52], [34, 78, 42]], 가을: [[250, 206, 76], [236, 170, 44], [204, 124, 34], [128, 74, 28]], 단풍: [[238, 132, 62], [212, 82, 44], [168, 48, 36], [98, 30, 28]], 겨울: [[132, 120, 114], [108, 97, 92], [86, 76, 74], [58, 52, 54]] };
  function scene(o) {
    sprites();
    const { w, h, hy, gy, S, vx, p, e } = o, q = 0.5, M = 36, OW = w + M * 2, W = OW * q, H = h * q, se = p.se, snw = p.sn > 0 && p.t <= 1.5, wet = p.mm > 0 || p.sn > 0 && !snw;
    seed(1204 + se.charCodeAt(0));
    const hc = (gy - hy) / S, PX = (X, z) => (M + vx + X * S / z) * q, PY = (Y, z) => (hy + (hc - Y) * S / z) * q, HY = hy * q;
    const kz = 0.01 + e.d * 0.34 + (wet ? 0.012 + Math.min(20, p.mm) * 52e-4 : 0) + (p.sn > 0 ? 0.016 + p.sn * 0.011 : 0), fog = (z) => 1 - Math.exp(-Math.max(0, z - 2) * kz), tone = (c, z, l = 1) => mc(mul([c[0] * l, c[1] * l, c[2] * l].map((v) => Math.min(255, v)), e.g), e.hz, fog(z));
    const s = CV(W, H), g = G2(s);
    let G = g.createLinearGradient(0, 0, 0, HY * 1.05);
    G.addColorStop(0, rgb(e.z));
    G.addColorStop(0.55, rgb(mc(e.z, e.h, e.tb === "dusk" && p.H < 12 ? 0.26 : 0.55)));
    G.addColorStop(1, rgb(e.h));
    g.fillStyle = G;
    g.fillRect(0, 0, W, H);
    if (e.sun > 0) {
      const L = e.su.az > 0 ? 1 : -1, X = W * (L > 0 ? 0.98 : 0.02), Y = HY * (e.tb === "gold" ? 0.62 : 0.1), R = W * (e.tb === "gold" ? 1 : 0.85);
      G = g.createRadialGradient(X, Y, 0, X, Y, R);
      G.addColorStop(0, rgb(e.li, 0.95 * e.sun));
      G.addColorStop(0.18, rgb(e.li, 0.5 * e.sun));
      G.addColorStop(1, rgb(e.li, 0));
      g.fillStyle = G;
      g.fillRect(0, 0, W, H);
    }
    if (e.lamp && e.ov < 0.4 && e.d < 0.6) {
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(255,255,255,${rr(0.2, 0.9) * (1 - e.d)})`;
        const r = rr(0.35, 0.95);
        g.fillRect(rr(0, W), rr(0, HY * 0.75), r, r);
      }
      const X = W * 0.62, Y = H * 0.085;
      g.globalAlpha = 0.55;
      g.drawImage(SP.gl, X - 34, Y - 34, 68, 68);
      g.globalAlpha = 1;
      g.fillStyle = "#fdf6e2";
      g.beginPath();
      g.arc(X, Y, 6.2, 0, 7);
      g.fill();
      g.globalAlpha = 0.12;
      g.fillStyle = "#8a8470";
      for (const [a2, b, r] of [[-2, -1, 1.8], [1.5, 1.5, 1.5], [1, -2.5, 1]]) {
        g.beginPath();
        g.arc(X + a2, Y + b, r, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    {
      const n = e.ov > 0.4 ? 46 : e.lamp ? 8 : 13, cd = e.ov > 0.4 ? mc(e.z, [0, 0, 0], 0.16) : mc(e.h, [255, 255, 255], e.lamp ? 0.05 : 0.75);
      for (let i = 0; i < n; i++) {
        const x = rr(-20, W), y = rr(-10, HY * (e.ov > 0.4 ? 0.95 : 0.62)), r = rr(26, 70), c = CV(1, 1);
        g.globalAlpha = (e.ov > 0.4 ? rr(0.15, 0.42) : rr(0.18, 0.5)) * (1 - e.d * 0.6);
        const k = i % 3, t2 = SP.pf[k];
        if (e.ov > 0.4 && i % 2) {
          g.globalCompositeOperation = "multiply";
          const z = mc(e.z, e.h, 0.3);
          g.drawImage(tintC(t2, z), x - r * 1.5, y - r * 0.5, r * 3, r);
          g.globalCompositeOperation = "source-over";
        } else g.drawImage(tintC(t2, e.ov > 0.4 ? mc(e.h, [255, 255, 255], e.dk ? 0 : 0.35) : cd), x - r * 1.5, y - r * 0.42, r * 3, r * 0.84);
      }
      g.globalAlpha = 1;
    }
    let S1 = blur(s, 2.2);
    const a = G2(S1);
    const veil = 0.2 + 0.79 * Math.max(e.d, snw ? cl(0.45 + p.sn * 0.18) : 0, wet ? cl(0.25 + p.mm * 0.045) : 0), far = CV(W, H), f = G2(far), rid = (y0, am, fr, c, v) => {
      f.fillStyle = rgb(mc(mul(c, e.g), e.hz, v));
      f.beginPath();
      f.moveTo(0, H);
      for (let x = 0; x <= W; x += 2) f.lineTo(x, HY - y0 - am * (fb(x * fr + y0, y0 * 0.3) - 0.35));
      f.lineTo(W, H);
      f.fill();
    };
    rid(34, 82, 0.012, [104, 126, 158], cl(veil + 0.34));
    if (snw || se === "겨울") 0;
    rid(20, 58, 0.02, [84, 108, 128], cl(veil + 0.18));
    const bld = (n, z, hh, v) => {
      for (let i = 0; i < n; i++) {
        const bw = rr(9, 17), bh = rr(0.45, 1) * hh, x = rr(-8, W), y = HY - bh, c = mc(mul(mc([196, 200, 208], [150, 160, 176], rn()), e.g), e.hz, v);
        f.fillStyle = rgb(c);
        f.fillRect(x, y, bw, bh + 6);
        f.fillStyle = rgb(mc(c, [0, 0, 0], 0.12));
        f.fillRect(x + bw * 0.68, y, bw * 0.32, bh + 6);
        if (e.lamp) {
          for (let a2 = y + 2; a2 < HY - 2; a2 += 2.6) for (let b = x + 1.2; b < x + bw - 1; b += 2.3) if (rn() < 0.42) {
            f.fillStyle = `rgba(255,${200 + rn() * 40 | 0},${130 + rn() * 80 | 0},${(1 - v) * 0.95})`;
            f.fillRect(b, a2, 1.2, 1.2);
          }
        }
      }
    };
    bld(26, 60, 40, cl(veil + (e.lamp ? 0.1 : 0.42)));
    bld(13, 30, 58, cl(veil + (e.lamp ? -0.06 : 0.36)));
    if (se === "여름") {
      f.strokeStyle = rgb(mc(mul([170, 178, 188], e.g), e.hz, cl(veil * 0.8)));
      f.lineWidth = 2.4;
      f.beginPath();
      f.moveTo(0, HY - 9);
      f.lineTo(W, HY - 13);
      f.stroke();
      f.lineWidth = 1.1;
      for (let x = 6; x < W; x += 26) {
        f.beginPath();
        f.moveTo(x, HY - 10);
        f.quadraticCurveTo(x + 13, HY - 22, x + 26, HY - 11);
        f.stroke();
        f.beginPath();
        f.moveTo(x, HY - 10);
        f.lineTo(x, HY + 1);
        f.stroke();
      }
    }
    a.drawImage(blur(far, 1.7 + e.d * 0.8), 0, 0);
    if (e.lamp) {
      a.save();
      a.globalCompositeOperation = "lighter";
      const bk = [[255, 196, 120], [255, 226, 176], [255, 236, 210], [190, 210, 255], [255, 120, 90]].map((c) => tintC(SP.f2, c));
      for (let i = 0; i < 46; i++) {
        const r = rr(1.6, 6.4), v = 1 - veil * 0.75;
        a.globalAlpha = rr(0.18, 0.75) * v;
        a.drawImage(bk[Math.min(4, rn() * 5.2 | 0)], rr(0, W) - r, HY - rr(1, 38) - r, r * 2, r * 2);
      }
      a.restore();
    }
    const m = CV(W, H), t = G2(m), D = [];
    for (let z = 26; z > 3.05; z *= 0.845) {
      D.push([z, -1]);
      D.push([z * 0.96, 1]);
    }
    const stamp = (cx, cy, r, c) => {
      const k = SP.pf[rn() * 3 | 0];
      t.drawImage(tintD(k, c), cx - r, cy - r, r * 2, r * 2);
    };
    const bare = (x, y, l, an, wd, z, dp) => {
      const x2 = x + Math.cos(an) * l, y2 = y + Math.sin(an) * l;
      t.strokeStyle = rgb(tone(TR.겨울[dp > 3 ? 3 : 2], z));
      t.lineWidth = Math.max(0.35, wd);
      t.beginPath();
      t.moveTo(x, y);
      t.lineTo(x2, y2);
      t.stroke();
      if (snw && Math.abs(Math.cos(an)) > 0.3) {
        t.strokeStyle = rgb(tone([246, 249, 253], z, 1), 0.95);
        t.lineWidth = Math.max(0.4, wd * 0.7);
        t.beginPath();
        t.moveTo(x, y - wd * 0.5);
        t.lineTo(x2, y2 - wd * 0.5);
        t.stroke();
      }
      if (dp <= 0) return;
      const n = dp > 3 ? 3 : 2 + (rn() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) bare(x2, y2, l * rr(0.62, 0.84), an + rr(-0.62, 0.62), wd * 0.62, z, dp - 1);
    };
    const GC = { 봄: [[140, 176, 92], [110, 150, 76]], 여름: [[112, 168, 68], [74, 128, 54]], 가을: [[176, 146, 74], [138, 108, 58]], 겨울: snw ? [[236, 241, 247], [206, 216, 230]] : [[164, 150, 122], [134, 120, 98]] }[se];
    let gz = 26;
    const grass = (z) => {
      for (const sd_ of [-1, 1]) {
        if (se === "여름" && sd_ > 0 && z > 4) continue;
        for (let i = 0; i < 9; i++) {
          const X = sd_ * rr(1.9, 3.6), u = S * q / z;
          stamp(PX(X, z), PY(rr(0, 0.28), z), rr(0.2, 0.42) * u, tone(GC[i % 2], z));
        }
      }
    };
    for (const [z, sd_] of D) {
      while (gz > z) {
        grass(gz);
        gz *= 0.9;
      }
      if (z > 8 && sd_ < 0) continue;
      const X = sd_ * (sd_ < 0 ? 2.35 : 2.5) + rr(-0.15, 0.15), wat = se === "여름" && sd_ > 0;
      if (wat && rn() < 0.55) continue;
      const bx = PX(X, z), by = PY(0, z), u = S * q / z, C = se === "가을" && (z > 9 && rn() < 0.35 || sd_ > 0 && rn() < 0.25) ? TR.단풍 : TR[se];
      if (se === "겨울") {
        t.lineCap = "round";
        bare(bx, by, 1.7 * u, -Math.PI / 2 + rr(-0.05, 0.05), 0.21 * u, z, z > 12 ? 4 : 5);
        continue;
      }
      t.strokeStyle = rgb(tone(se === "봄" ? [86, 66, 66] : [84, 68, 56], z));
      t.lineCap = "round";
      if (z > 7 && rn() < 0.4) t.globalAlpha = 0;
      t.lineWidth = 0.2 * u;
      t.beginPath();
      t.moveTo(bx, by);
      t.quadraticCurveTo(bx + sd_ * 0.1 * u, by - 1.4 * u, bx - sd_ * 0.15 * u, by - 2.6 * u);
      t.stroke();
      t.lineWidth = 0.12 * u;
      if (z > 4.6) for (const k of [-1, 1]) {
        t.beginPath();
        t.moveTo(bx, by - 2 * u);
        t.quadraticCurveTo(bx + k * 0.4 * u, by - 2.7 * u, bx + k * 1.1 * u, by - 3.4 * u);
        t.stroke();
      }
      t.globalAlpha = 1;
      const N = z > 12 ? 26 : z > 6 ? 54 : 84, cy = se === "봄" ? 3.7 : 4.1, rx = se === "봄" ? 2.5 : 2.1, ry = se === "봄" ? 1.5 : 1.9, L = e.su.az > 0 ? 1 : -1;
      for (let i = 0; i < N; i++) {
        const an = rr(0, 6.28), r = Math.sqrt(rn()), ax = Math.cos(an) * r, ay = Math.sin(an) * r, lt = cl(0.5 - ay * 0.42 + ax * L * 0.22 * e.sun + rr(-0.22, 0.22)), c = lt > 0.74 ? C[0] : lt > 0.5 ? C[1] : lt > 0.26 ? C[2] : mc(C[3], C[2], wet ? 0.6 : 0.3);
        stamp(bx + (ax * rx - sd_ * 0.55) * u, by - (cy - ay * ry) * u, rr(0.34, 0.72) * u, tone(c, z, lt > 0.8 ? 1.04 : 1));
      }
      {
        const n5 = z > 12 ? 50 : z > 6 ? 170 : 420, H5 = rgb(e.lamp ? mc(e.h, e.z, 0.3) : mc(mc(e.h, e.li, 0.5), [255, 255, 255], e.sun > 0.2 ? 0.45 : 0.1)), K5 = [C[0].map((v) => v * 1.12), C[0], C[1], C[1], C[2], C[2], C[3]].map((c, i) => rgb(tone(c, z, i ? 1 : 1.12)));
        for (let i = 0; i < n5; i++) {
          const an = rr(0, 6.28), r = Math.pow(rn(), 0.42) * 1.08, ax = Math.cos(an) * r, ay = Math.sin(an) * r, lt = cl(0.5 - ay * 0.45 + ax * L * 0.25 * e.sun + rr(-0.34, 0.34)), X2 = bx + (ax * rx - sd_ * 0.55) * u, Y = by - (cy - ay * ry) * u, q5 = rr(0.045, 0.1) * u;
          if (i % 6 === 5 && r > 0.4) {
            t.fillStyle = H5;
            t.globalAlpha = 0.8;
          } else t.fillStyle = K5[Math.min(6, (1 - lt) * 7 | 0)];
          t.beginPath();
          t.ellipse(X2, Y, q5 * 1.5, q5 * 0.8, rr(0, 3), 0, 7);
          t.fill();
          t.globalAlpha = 1;
        }
      }
      if (snw) {
        for (let i = 0; i < N * 0.5; i++) {
          const an = rr(3.3, 6.1);
          stamp(bx + (Math.cos(an) * rx * 0.9 - sd_ * 0.55) * u, by - (cy - Math.sin(an) * ry * 0.9) * u, rr(0.3, 0.6) * u, tone([248, 250, 254], z));
        }
      }
    }
    {
      const C = { 봄: [[140, 176, 92], [110, 150, 76]], 여름: [[104, 158, 66], [70, 122, 52]], 가을: [[176, 146, 74], [138, 108, 58]], 겨울: snw ? [[236, 241, 247], [206, 216, 230]] : [[164, 150, 122], [134, 120, 98]] }[se];
      for (let z = 26; z > 2.6; z *= 0.9) for (const sd_ of [-1, 1]) {
        if (se === "여름" && sd_ > 0 && z > 4) continue;
        for (let i = 0; i < 9; i++) {
          const X = sd_ * rr(1.9, 3.6), u = S * q / z;
          stamp(PX(X, z), PY(rr(0, 0.28), z), rr(0.2, 0.42) * u, tone(C[i % 2], z));
        }
      }
    }
    while (gz > 2.6) {
      grass(gz);
      gz *= 0.9;
    }
    let M1 = lens(m, se === "겨울" ? 2.3 : 3.3);
    if (se !== "겨울" && e.sun > 0.2) {
      const k = G2(M1);
      k.globalCompositeOperation = "source-atop";
      for (let i = 0; i < 64; i++) {
        const r = rr(2, 7.5);
        k.globalAlpha = rr(0.05, 0.24) * e.sun;
        {
          k.fillStyle = rgb(mc(e.li, [255, 255, 220], 0.5));
          k.beginPath();
          k.arc(rr(0, W), rr(0, HY * 0.9), r * 0.9, 0, 7);
          k.fill();
        }
      }
      k.globalAlpha = 1;
    }
    if (e.sun > 0.15) {
      const k = G2(M1);
      k.globalCompositeOperation = "source-atop";
      const L = e.su.az > 0 ? 1 : -1, X = W * (L > 0 ? 1 : 0);
      G = k.createRadialGradient(X, HY * 0.35, 0, X, HY * 0.35, W * 0.95);
      G.addColorStop(0, rgb(e.li, 0.5 * e.sun));
      G.addColorStop(1, rgb(e.li, 0));
      k.fillStyle = G;
      k.fillRect(0, 0, W, H);
    }
    if (e.d > 0.4) {
      const k = G2(M1);
      k.globalCompositeOperation = "source-atop";
      G = k.createLinearGradient(0, 0, 0, HY * 1.1);
      G.addColorStop(0, rgb(e.hz, (e.d - 0.3) * 0.5));
      G.addColorStop(1, rgb(e.hz, (e.d - 0.3) * 1.3));
      k.fillStyle = G;
      k.fillRect(0, 0, W, H);
    }
    const ground = (sw) => {
      const c = CV(W, H), k = G2(c), RD = { 봄: [178, 164, 156], 여름: [176, 170, 160], 가을: [164, 146, 128], 겨울: [156, 155, 158] }[se], VG = { 봄: [128, 164, 88], 여름: [96, 148, 64], 가을: [178, 142, 70], 겨울: [160, 148, 124] }[se];
      k.beginPath();
      k.rect(0, HY, W, H - HY);
      k.clip();
      const bands = (C, X0, X1) => {
        for (let y = HY; y < H; y += 1) {
          const z = (gy - hy) * q / Math.max(0.6, y - HY);
          k.fillStyle = rgb(tone(C, z, wet && !sw ? 0.62 : 1));
          if (X0 == null) k.fillRect(0, y, W, 1.5);
          else {
            const xa = PX(X0, z), xb = PX(X1, z);
            k.fillRect(xa, y, xb - xa, 1.5);
          }
        }
      };
      bands(sw ? [240, 244, 250] : VG);
      if (se === "여름" && !sw) for (let y = HY; y < H; y += 1) {
        const z = (gy - hy) * q / Math.max(0.6, y - HY), xa = PX(2.35, z), r = cl((y - HY) / (H - HY));
        k.fillStyle = rgb(mc(mc(e.h, e.z, 0.25 + r * 0.6), [20, 40, 60], 0.12));
        k.fillRect(xa, y, W - xa + 2, 1.5);
      }
      if (se === "여름" && !sw && !e.lamp) for (let i = 0; i < 150; i++) {
        const z = rr(2, 30), X = rr(2.5, 2.5 + z * 0.8);
        k.fillStyle = `rgba(255,255,255,${rr(0.15, 0.7) * (0.35 + e.sun)})`;
        k.fillRect(PX(X, z), PY(0, z), rr(4, 16) / Math.sqrt(z), 0.8);
      }
      bands(sw ? [228, 234, 243] : RD.map((v) => Math.min(246, v * (1 + 0.24 * e.sun))), -1.72, 1.62);
      if (!sw && e.sun > 0.25 && se !== "겨울") for (let i = 0; i < 64; i++) {
        const z0 = 0.82 / Math.max(0.055, rn()), X0 = (rn() < 0.5 ? -1 : 1) * Math.pow(rn(), 0.55) * 2.3, rs = rr(0.22, 0.6);
        if (z0 > 15) continue;
        k.fillStyle = `rgba(22,32,60,${0.05 * e.sun})`;
        k.beginPath();
        k.ellipse(PX(X0, z0), PY(0, z0), rs * 1.25 * S / z0 * q, rs * 0.3 * S / z0 * q, 0, 0, 7);
        k.fill();
        for (let j = 0; j < 46; j++) {
          const a2 = rr(0, 6.28), d = Math.sqrt(rn()) * rs, X = X0 + Math.cos(a2) * d * 1.3, z = z0 * (1 + Math.sin(a2) * d * 0.42), r = rr(0.016, 0.062) * S / z * q;
          k.fillStyle = j % 5 === 4 ? `rgba(255,247,218,${rr(0.12, 0.3) * e.sun})` : `rgba(20,30,58,${rr(0.05, 0.15) * e.sun})`;
          k.beginPath();
          k.ellipse(PX(X, z), PY(0, z), r * 1.3, r * 0.42, rr(-0.5, 0.5), 0, 7);
          k.fill();
        }
      }
      if (!sw) {
        for (const X of [-1.42, 1.34]) {
          k.fillStyle = rgb(tone([246, 246, 246], 3), wet ? 0.5 : 0.72);
          k.beginPath();
          const zf = 22, zn = 0.72;
          k.moveTo(PX(X, zf), PY(0, zf));
          k.lineTo(PX(X + 0.06, zf), PY(0, zf));
          k.lineTo(PX(X + 0.06, zn), PY(0, zn));
          k.lineTo(PX(X, zn), PY(0, zn));
          k.fill();
        }
        for (let i = 0; i < 900; i++) {
          const z = 0.8 / Math.max(0.03, rn()), X = rr(-1.7, 1.6);
          if (z > 14) continue;
          k.fillStyle = rn() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.08)";
          k.fillRect(PX(X, z), PY(0, z), rr(6, 22) / z * q * 2, Math.max(0.5, 1.6 / z));
        }
        const L = { 봄: [[255, 236, 242], [248, 206, 220]], 가을: [[246, 196, 66], [222, 146, 38], [198, 82, 40]] }[se];
        if (L) for (let i = 0; i < 1500; i++) {
          const z = 0.76 / Math.max(0.028, rn()), ed = Math.pow(rn(), 0.55), X = (rn() < 0.5 ? -1 : 1) * mix(0.05, 2.6, ed);
          if (z > 16 || z < 2.1) continue;
          const r = (se === "봄" ? 0.018 : 0.04) * S / z * q * rr(0.7, 1.3);
          k.fillStyle = rgb(tone(L[rn() * L.length | 0], z, rr(0.8, 1.05)), wet ? 0.8 : 0.95);
          k.beginPath();
          k.ellipse(PX(X, z), PY(0, z), r, Math.max(0.4, r * 0.34), rr(-0.4, 0.4), 0, 7);
          k.fill();
        }
      } else {
        for (let i = 0; i < 420; i++) {
          const z = 0.8 / Math.max(0.03, rn()), X = rr(-4, 4);
          if (z > 18) continue;
          const r = rr(0.1, 0.42) * S / z * q;
          k.fillStyle = rgb(tone(rn() < 0.5 ? [255, 255, 255] : [186, 200, 224], z), 0.22);
          k.beginPath();
          k.ellipse(PX(X, z), PY(0, z), r, r * 0.16, 0, 0, 7);
          k.fill();
        }
      }
      if (p.sn > 0 && !snw && !sw) for (let i = 0; i < 260; i++) {
        const z = 0.8 / Math.max(0.05, rn()), X = (rn() < 0.5 ? -1 : 1) * (0.35 + Math.pow(rn(), 0.7) * 2.4), r = rr(0.05, 0.24) * S / z * q;
        if (z > 15) continue;
        k.fillStyle = rgb(tone(rn() < 0.6 ? [236, 241, 248] : [186, 198, 216], z), rr(0.3, 0.75));
        k.beginPath();
        k.ellipse(PX(X, z), PY(0, z), r, r * 0.26, rr(-0.2, 0.2), 0, 7);
        k.fill();
      }
      k.globalAlpha = 1;
      let B = blur(c, 1.5);
      if (wet && !sw) {
        const u = CV(W, H), b = G2(u);
        b.drawImage(S1, 0, 0);
        b.drawImage(M1, 0, 0);
        const fl = CV(W, H), d = G2(fl);
        d.translate(0, HY * 2);
        d.scale(1, -1);
        d.drawImage(u, 0, 0);
        const sm = CV(W, H / 9);
        G2(sm).drawImage(fl, 0, 0, W, H / 9);
        const K2 = G2(B);
        K2.save();
        K2.beginPath();
        K2.rect(0, HY, W, H);
        K2.clip();
        K2.globalAlpha = 0.44;
        K2.drawImage(sm, 0, 0, W, H);
        const pd = CV(W / 2, H / 2), pg = G2(pd), I = pg.createImageData(pd.width, pd.height);
        for (let y = HY / 2 | 0; y < pd.height; y++) {
          const z = (gy - hy) * q / 2 / Math.max(0.5, y - HY / 2);
          for (let x = 0; x < pd.width; x++) {
            const X = (x * 2 / q - M - vx) * z / S, v = fb(X * 1.5 + 3, z * 1.35 + 8), o_ = sst(0.5, 0.58, v);
            const i = (y * pd.width + x) * 4;
            I.data[i] = I.data[i + 1] = I.data[i + 2] = 255;
            I.data[i + 3] = o_ * (p.mm < 1 ? 120 : 235);
          }
        }
        pg.putImageData(I, 0, 0);
        pg.globalCompositeOperation = "source-in";
        pg.drawImage(fl, 0, 0, pd.width, pd.height);
        K2.globalAlpha = 0.6;
        K2.drawImage(pd, 0, 0, W, H);
        K2.restore();
        o.pud = 1;
      }
      const K = G2(B);
      G = K.createLinearGradient(0, HY, 0, HY + 34);
      G.addColorStop(0, rgb(e.hz, cl(0.2 + veil * 0.6)));
      G.addColorStop(1, rgb(e.hz, 0));
      K.fillStyle = G;
      K.fillRect(0, HY, W, 40);
      G = K.createLinearGradient(0, H * 0.8, 0, H);
      G.addColorStop(0, "rgba(8,12,26,0)");
      G.addColorStop(1, `rgba(8,12,26,${sw ? 0.1 : 0.24})`);
      K.fillStyle = G;
      K.fillRect(0, H * 0.8, W, H);
      return B;
    };
    const Gd = ground(0), Gs = snw ? ground(1) : null;
    let fp5 = null;
    const det = (() => {
      const Z = 1.5, c = CV(OW * Z, h * Z), k = G2(c), px = (X, z) => (M + vx + X * S / z) * Z, py = (z) => (hy + hc * S / z) * Z, L = SP.lf[se] || [];
      for (let i = 0; i < (snw ? 1500 : 3600); i++) {
        const z = 0.76 / Math.max(0.2, rn()), X = snw ? rr(-2.6, 2.6) : rr(-1.7, 1.6), a2 = cl(1.75 / z - 0.42), r = rr(0.7, 1.9) * Z / z;
        if (a2 <= 0) continue;
        k.globalAlpha = a2 * (snw ? 0.5 : wet ? 0.16 : 0.24);
        k.fillStyle = snw ? rn() < 0.45 ? "#fff" : rgb(tone([178, 194, 222], z)) : rn() < 0.5 ? "#fff" : "#141820";
        k.beginPath();
        k.ellipse(px(X, z), py(z), r * 0.9, Math.max(0.45, r * 0.36), 0, 0, 7);
        k.fill();
      }
      if (snw) {
        const k0 = k, cf = CV(c.width, c.height);
        {
          const k2 = G2(cf);
          for (let i = 0; i < 17; i++) {
            const z = 1.27 + i * 0.19 + i * i * 0.02, sd_ = i % 2 ? 1 : -1, X0 = sd_ * 0.085 + (o.pc - vx) / S + 0.4 + 0.02 * i, le = 0.25, wd = 0.043, fo = (t2) => {
              const y = t2;
              return wd * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y * 2 - 1), 2.6))) * (1.04 - 0.36 * sst(0.2, 0.62, y) + 0.1 * sst(0.7, 0.95, y));
            }, pa = (dx, dz, s2) => {
              k2.beginPath();
              for (let j = 0; j <= 26; j++) {
                const t2 = j / 26;
                const x = px(X0 + dx - fo(t2) * s2, z + dz + t2 * le), y = py(z + dz + t2 * le);
                j ? k2.lineTo(x, y) : k2.moveTo(x, y);
              }
              for (let j = 26; j >= 0; j--) {
                const t2 = j / 26;
                k2.lineTo(px(X0 + dx + fo(t2) * s2, z + dz + t2 * le), py(z + dz + t2 * le));
              }
              k2.closePath();
              k2.fill();
            };
            k2.globalAlpha = cl(1.35 - z * 0.1, 0.3, 1);
            k2.fillStyle = rgb(tone([255, 255, 255], z), 0.28);
            pa(8e-3, -0.012, 1.2);
            k2.fillStyle = rgb(tone([126, 148, 192], z), 0.8);
            pa(0, 0, 1);
            k2.fillStyle = rgb(tone([190, 203, 226], z), 0.6);
            pa(7e-3, -0.018, 0.8);
            if (0) {
              k2.strokeStyle = rgb(tone([162, 180, 212], z), 0.5);
              k2.lineWidth = 1.5 * Z / z;
              for (let j = 1; j < 9; j++) {
                const t2 = j / 9.2, f2 = fo(t2) * 0.66;
                k2.beginPath();
                k2.moveTo(px(X0 - f2, z + t2 * le), py(z + t2 * le));
                k2.lineTo(px(X0 + f2, z + (t2 + 0.03) * le), py(z + (t2 + 0.03) * le));
                k2.stroke();
              }
            }
          }
          k2.globalCompositeOperation = "destination-out";
          for (let i = 0; i < 900; i++) {
            k2.globalAlpha = rr(0.1, 0.35);
            const z = 0.8 / Math.max(0.2, rn()), r = rr(0.6, 1.7) * Z / z * 1.4;
            k2.beginPath();
            k2.ellipse(px((o.pc - vx) / S + rr(0, 1), z), py(z), r * 1.4, r * 0.6, 0, 0, 7);
            k2.fill();
          }
        }
        k0.globalAlpha = 1;
        fp5 = blur(cf, 2.6);
      }
      if (!snw && L.length) for (let i = 0; i < (se === "봄" ? 420 : 190); i++) {
        const z = 0.77 / Math.max(0.24, rn()), X = (rn() < 0.5 ? -1 : 1) * mix(0.04, 1.9, Math.pow(rn(), 0.7)), s2 = L[rn() * L.length | 0], r = (se === "봄" ? 0.021 : 0.05) * S / z * Z * rr(0.7, 1.25), an = rr(0, 6.28), C = Math.cos(an) * r / s2.width * 2, D2 = Math.sin(an) * r / s2.width * 2, sq = 0.42, x = px(X, z), y = py(z), dr = (im, dx, dy) => {
          k.setTransform(C, D2 * sq, -D2, C * sq, x + dx, y + dy);
          k.drawImage(im, -s2.width / 2, -s2.width / 2);
        };
        const a2 = cl((3.1 - z) * 1.1);
        if (!a2) continue;
        k.globalAlpha = a2 * 0.3;
        dr(tk(s2), 1.6 * Z / z, 1.3 * Z / z);
        k.globalAlpha = a2 * (wet ? 0.86 : 0.97);
        dr(s2, 0, 0);
      }
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalAlpha = 1;
      k.globalCompositeOperation = "source-atop";
      const lu = (e.g[0] + e.g[1] + e.g[2]) / 765;
      if (!snw) {
        k.fillStyle = rgb([12, 16, 38], cl(1 - lu + (wet ? 0.14 : 0), 0, 0.8));
        k.fillRect(0, 0, c.width, c.height);
      }
      if (e.d > 0.3) {
        k.fillStyle = rgb(e.hz, (e.d - 0.3) * 0.55);
        k.fillRect(0, 0, c.width, c.height);
      }
      return c;
    })();
    const lm = [];
    if (e.lamp) {
      for (const [z, x, s2] of [[9.5, vx + 5e-3 * w, 1], [5.6, vx + 0.06 * w, 1], [3.7, Math.max(20, Math.min(o.pc - 0.27 * w, 0.09 * w)), 1]]) {
        const y = hy + (hc - 3.05) * S / z;
        lm.push({ x, y, z, s: s2, b: hy + hc * S / z, r: S / z });
      }
      const k = G2(M1);
      for (const l of lm) {
        const u = l.r * q;
        k.strokeStyle = rgb(mc(mul([92, 98, 112], e.g), e.hz, fog(l.z)));
        k.lineWidth = 0.07 * u;
        k.beginPath();
        const px = (M + l.x) * q + l.s * 0.55 * u;
        k.moveTo(px, l.b * q);
        k.lineTo(px, l.y * q + 0.1 * u);
        k.quadraticCurveTo(px, l.y * q - 0.12 * u, (M + l.x) * q + l.s * 0.1 * u, l.y * q - 0.04 * u);
        k.stroke();
        k.save();
        k.translate((M + l.x) * q, l.y * q);
        k.scale(1, 0.5);
        const g7 = k.createRadialGradient(0, 0, 0, 0, 0, 0.27 * u);
        g7.addColorStop(0, "rgba(255,246,222,1)");
        g7.addColorStop(0.42, "rgba(255,240,205,.96)");
        g7.addColorStop(0.7, "rgba(255,226,170,.42)");
        g7.addColorStop(1, "rgba(255,214,150,0)");
        k.fillStyle = g7;
        k.fillRect(-0.27 * u, -0.27 * u, 0.54 * u, 0.54 * u);
        k.restore();
      }
      k.globalCompositeOperation = "source-atop";
      for (const l of lm) {
        const x = (M + l.x) * q, y = l.y * q, r = l.r * q * 2.1, G3 = k.createRadialGradient(x, y, 0, x, y, r);
        G3.addColorStop(0, "rgba(255,206,130,.5)");
        G3.addColorStop(1, "rgba(255,190,110,0)");
        k.fillStyle = G3;
        k.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (const c of [Gd, Gs]) if (c) {
        const k2 = G2(c);
        k2.globalCompositeOperation = "lighter";
        for (const l of lm) {
          const x = (M + l.x) * q, y = l.b * q, r = 1.7 * l.r * q;
          k2.save();
          k2.translate(x, y);
          k2.scale(1, 0.24);
          const G3 = k2.createRadialGradient(0, 0, 0, 0, 0, r);
          G3.addColorStop(0, `rgba(255,214,150,${c === Gs ? 0.5 : 0.42})`);
          G3.addColorStop(1, "rgba(255,190,110,0)");
          k2.fillStyle = G3;
          k2.fillRect(-r, -r, r * 2, r * 2);
          k2.restore();
          if (wet) {
            const u = l.r * q, g5 = tintC(SP.gl, [255, 206, 138]);
            k2.globalAlpha = 0.85;
            k2.drawImage(g5, x - 0.5 * u, y - 0.35 * u, u, 2.5 * u);
            for (let i = 0; i < 12; i++) {
              const a2 = rr(0.25, 0.8) * u, b = rr(1.6, 4);
              k2.globalAlpha = rr(0.3, 0.8);
              k2.drawImage(g5, x - a2 + rr(-0.16, 0.16) * u, y + rr(0, 1.7) * u - b, a2 * 2, b * 2);
            }
            k2.globalAlpha = 1;
          }
        }
      }
    }
    {
      const k = G2(M1);
      k.globalCompositeOperation = "source-over";
      k.setTransform(q, 0, 0, q, M * q, 0);
      if (e.lamp) {
        const dw = e.tb === "dusk" && p.H < 12, fg = cl(0.3 + p.mm * 0.05 + p.sn * 0.12 + e.d * 0.4, 0.3, 0.85) * (dw ? 0.5 : 1);
        if (dw && e.ov < 0.6) for (const [k2, ty] of [[G2(M1), 0]]) {
          const R = w * 1.25;
          k2.save();
          k2.setTransform(q, 0, 0, q, M * q, 0);
          k2.globalCompositeOperation = ty ? "lighter" : "screen";
          k2.translate(vx, hy);
          k2.scale(1, 0.42);
          G = k2.createRadialGradient(0, 0, 0, 0, 0, R);
          G.addColorStop(0, `rgba(255,190,130,.7)`);
          G.addColorStop(0.35, `rgba(255,160,124,.4)`);
          G.addColorStop(1, "rgba(226,140,150,0)");
          k2.fillStyle = G;
          k2.fillRect(-R, -R, R * 2, R * 2);
          k2.restore();
        }
        k.globalCompositeOperation = "lighter";
        for (const l of lm) {
          const r = l.r, L = l.b - l.y, R = r * (0.62 + fg * 0.5);
          beam(k, l.x, l.y, 0, 1, L * 1.08, 4.4 * r, [255, 206, 140], 0.62 * fg);
          beam(k, l.x, l.y, 0, 1, L * 0.9, 2.3 * r, [255, 224, 170], 0.5 * fg);
          k.globalAlpha = 0.9;
          k.drawImage(tw(), l.x - R, l.y - R, R * 2, R * 2);
          k.globalAlpha = 1;
        }
      }
      if (e.d > 0.5 && !e.lamp) {
        const x = w * 0.12, y = hy * 0.17;
        k.globalCompositeOperation = "screen";
        k.globalAlpha = 0.75;
        k.drawImage(tw(), x - 120, y - 120, 240, 240);
        k.globalAlpha = 0.8;
        k.fillStyle = "#fff1cf";
        k.beginPath();
        k.arc(x, y, 15, 0, 7);
        k.fill();
        k.globalAlpha = 1;
        k.globalCompositeOperation = "source-over";
      }
      if (!e.lamp && e.sun > 0.25) {
        const L = e.su.az > 0 ? 1 : -1, ho = e.tb === "day" ? cl((p.t - 20) / 12) : 0, R = Math.min(360, w * (0.62 + ho * 0.3)) * 1.2, x = L > 0 ? w - 10 : 10, y = e.tb === "gold" ? hy * 0.55 : 14;
        k.globalAlpha = (0.6 + 0.4 * ho) * e.sun;
        k.drawImage(tw(), x - R, y - R, R * 2, R * 2);
        if (e.tb === "gold") {
          k.globalCompositeOperation = "lighter";
          k.globalAlpha = 0.9 * e.sun;
          const X = 30, Y = hy * 0.8;
          k.globalAlpha = 0.5 * e.sun;
          k.drawImage(tw(), X - 90, Y - 90, 180, 180);
          const z5 = G2(S1);
          z5.globalCompositeOperation = "lighter";
          z5.globalAlpha = e.sun;
          z5.drawImage(tw(), (M + X - 80) * q, (Y - 80) * q, 160 * q, 160 * q);
          z5.drawImage(tintC(SP.f0, [255, 244, 214]), (M + X - 24) * q, (Y - 24) * q, 48 * q, 48 * q);
          k.globalCompositeOperation = "source-over";
        }
        k.globalAlpha = 1;
      }
      if (p.mm > 4) {
        const a2 = cl((p.mm - 4) / 20) * 0.62;
        G = k.createLinearGradient(0, hy - 30, 0, h);
        G.addColorStop(0, "rgba(225,234,244,0)");
        G.addColorStop(0.45, `rgba(225,234,244,${a2 * (e.dk ? 0.35 : 1)})`);
        G.addColorStop(1, `rgba(225,234,244,${a2 * 0.35})`);
        k.fillStyle = G;
        k.fillRect(-M, hy - 30, OW, h);
      }
    }
    const top_ = (() => {
      const c = CV(det.width, det.height), k = G2(c);
      k.imageSmoothingQuality = "high";
      k.drawImage(Gs || Gd, 0, 0, c.width, c.height);
      k.drawImage(det, 0, 0);
      return c;
    })();
    return { s: S1, m: M1, g: Gd, gs: Gs, top: top_, fp: fp5, lm, q, M, veil };
  }
  const TC = /* @__PURE__ */ new WeakMap();
  function tintC(c, k) {
    const n = CV(c.width, c.height), g = G2(n);
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = rgb(k);
    g.fillRect(0, 0, n.width, n.height);
    return n;
  }
  const TD_ = /* @__PURE__ */ new Map();
  function tintD(c, k) {
    const i = SP.pf.indexOf(c), y = i + "." + (k[0] >> 3) + "." + (k[1] >> 3) + "." + (k[2] >> 3);
    let n = TD_.get(y);
    if (n) return n;
    if (TD_.size > 420) TD_.clear();
    n = CV(48, 48);
    const g = G2(n);
    for (let j = 0; j < 4; j++) g.drawImage(c, 0, 0, 48, 48);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = rgb(k);
    g.fillRect(0, 0, 48, 48);
    TD_.set(y, n);
    return n;
  }
  const lru = (n) => {
    const M = /* @__PURE__ */ new Map();
    return { get: (k) => M.get(k), set(k, v) {
      M.set(k, v);
      if (M.size > n) {
        const L = [...M].slice(-n);
        M.clear();
        L.forEach((q) => M.set(q[0], q[1]));
      }
      return v;
    } };
  }, SC5 = lru(9), CU5 = lru(8), LI5 = lru(10);
  const sc5 = (k, o) => {
    const s = SC5.get(k) || SC5.set(k, scene(o)), r = { ...s };
    for (const q of ["s", "m", "g", "top", "fp"]) if (r[q] && r[q].parentNode) {
      const c = CV(r[q].width, r[q].height);
      G2(c).drawImage(r[q], 0, 0);
      r[q] = c;
    }
    return r;
  };
  let hold = 0;
  const LV = /* @__PURE__ */ new Set();
  let raf = 0, last = 0, man = 0, QL = 0, cost = 0, slow = 0, ck = 0;
  class Eng {
    constructor() {
      sprites();
      const el = (t, c) => {
        const e = document.createElement(t);
        if (c) e.className = c;
        return e;
      };
      this.bx = el("div", "w5b");
      this.r = el("canvas", "r5");
      this.f = el("canvas", "f5");
      this.st = el("canvas", "f5");
      this.gt = G2(this.st);
      this.gr = G2(this.r);
      this.gf = G2(this.f);
      // 비, 눈, 번개를 그리는 그림판은 그릴 것이 있을 때만 화면에 얹는다(565). 맑은 날에도 빈 판 셋이 겹쳐 있었다
      this.pf = [[this.r, this.gr], [this.f, this.gf], [this.st, this.gt]].map(([e, g]) => {
        const q = { e, n: 0, on: 0, hit: 0 };
        e.style.display = "none";
        for (const m of ["fill", "stroke", "fillRect", "drawImage", "putImageData"]) { const f = g[m]; if (f) g[m] = (...z) => { q.hit = 1; if (!q.on) { q.on = 1; q.n = 0; e.style.display = ""; } return f.apply(g, z); }; }
        return q;
      });
      this.c = { mm: 0, sn: 0, w: 2, pm: 30, t: 10, ac: 0, wt: 0, cam: 0, cx: 0 };
      this.tm = 0;
      this.age = 0;
      this.R = [];
      this.F = [];
      this.D = [];
      this.K = [];
      this.B = [];
      this.L = [];
      this.Q = [];
      this.C = [];
      this.ro = [];
      this.gst = 0;
      this.fl = 0;
      this.sw = 9;
      this.vis = 1;
      this.S0 = null;
      this.bd = CV(AW * 2, AH * 2);
      this.gb = G2(this.bd);
      this.nb = 0;
      this.ns = 0;
      this.cap = /* @__PURE__ */ new Map();
    }
    mount(card, host, p) {
      this.card = card;
      this.host = host;
      host.append(this.bx, this.r);
      const ph = card.querySelector(".ph");
      ph.after(this.st, this.f);
      const im = ph.querySelector("img"), old = this.im, o0 = this.p;
      this.im = im;
      im.dataset.k5 = p.img;
      this.p = p;
      this.e = env(p);
      this.lk = null;
      if (p.z && window.LKFIT) LKFIT(ph, im);
      card.classList.add("w5");
      card.dataset.w5 = this.e.dk || this.e.ov > 0.55 && p.sn <= 0 ? "d" : p.sn > 0 ? "s" : "l";
      let og = null;
      if (old && o0 && o0.img !== p.img && !o0.z === !p.z) {
        const g = og = old;
        g.removeAttribute("alt");
        g.setAttribute("aria-hidden", "true");
        g.className = "o5";
        ph.append(g);
      }
      this.snap = !o0 || o0.H !== p.H || o0.mo !== p.mo || Math.abs(o0.t - p.t) >= 14;
      if (this.snap) {
        const s = 0.72;
        this.jump = p.sn > 0 && p.t < 1.5 ? 1 : 0;
        for (const q of ["R", "F", "D", "K", "B", "L", "C", "ro"]) this[q] = [];
        this.rg = [];
        this.gb.clearRect(0, 0, AW * 2, AH * 2);
        this.nb = this.ns = 0;
        this.fl = 0;
        if (this.P) for (const r of this.P.runs) {
          r.h.fill(0);
          r.cv = null;
          r.dt = 1;
        }
        Object.assign(this.c, { mm: p.mm, sn: p.sn, w: p.w, pm: p.pm, t: p.t, ac: p.sn > 0 && p.t < 1.5 ? s : 0, wt: p.mm > 0 ? 0.7 : 0 });
      }
      if (!card.t5) {
        card.t5 = 1;
        card.addEventListener("click", (ev) => {
          const E = card.e5;
          if (E && E.tap(ev)) {
            ev.stopPropagation();
            ev.preventDefault();
          }
        }, true);
        card.addEventListener("pointermove", (ev) => {
          const E = card.e5;
          if (!E) return;
          if (ev.pointerType === "mouse" || ev.buttons) {
            const b = card.getBoundingClientRect();
            E.c.cx = ((ev.clientX - b.left) / b.width - 0.5) * -56;
            E.hot = 2;
          }
        }, { passive: true });
        card.addEventListener("pointerleave", () => {
          card.e5 && (card.e5.c.cx = 0);
        }, { passive: true });
      }
      card.e5 = this;
      const go = () => {
        if (og) {
          const g = og;
          og = null;
          requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add("go")));
          setTimeout(() => g.remove(), 460);
        }
        if (this.im !== im) return;
        const ht = CU5.get(p.img), cv = this.cv = ht || CV(500, 900), nw = im.naturalWidth, nh = im.naturalHeight, s_ = Math.min(500 / nw, 900 / nh);
        if (ht) {
          if (nw === 500 && nh === 900 && MK[p.img]) cut5(im, MK[p.img], cv);
        } else G2(cv).drawImage(im, (500 - nw * s_) / 2, 900 - nh * s_, nw * s_, nh * s_);
        if (!ht && nw < 900) try {
          gap5(cv);
          const o = edge5(cv, p.img), g = G2(cv);
          g.globalCompositeOperation = "destination-in";
          g.drawImage(o.c, 0, 0);
          g.globalCompositeOperation = "source-over";
          if (nw === 500 && nh === 900) cut5(im, o, cv);
        } catch {
        }
        if (!ht) CU5.set(p.img, cv);
        this.lk = null;
        this.shw = null;
        if (!this.P || this.Pk !== p.img) {
          const B = prof(cv, p.img), o = this.P;
          this.Pk = p.img;
          if (p.mm <= 0 && this.gb) {
            this.gb.clearRect(0, 0, 9999, 9999);
            this.nb = 0;
            if (this.ro) this.ro.length = 0;
          }
          this.P = B ? { ...B, runs: B.runs.map((r) => {
            const n = { ...r, h: new Float32Array(r.n), cv: null, g: null, I: null, on: 1, dt: 1 };
            if (o && !this.snap) {
              for (const q of o.runs) if (q.ty === r.ty) for (let i = 0; i < r.n; i++) {
                const j = r.x0 + i - q.x0;
                if (j >= 0 && j < q.n) n.h[i] = Math.max(n.h[i], q.h[j] * Math.min(1, 0.15 + r.tp[i] * 1.05));
              }
            }
            return n;
          }) } : null;
        }
        if (old && o0 && o0.img !== p.img) {
          this.gb.clearRect(0, 0, AW * 2, AH * 2);
          this.nb = this.ns = 0;
        }
        this.lay();
        this.fresh = 1;
        if (RM.matches) {
          this.settle();
          this.draw();
        }
      };
      if (im.complete && im.naturalWidth) go();
      else im.addEventListener("load", go, { once: true });
      if (!this.io) {
        this.io = new IntersectionObserver((L) => {
          this.vis = L[L.length - 1].isIntersecting;
          kick();
        }, { rootMargin: "40px" });
        this.zo = new ResizeObserver(() => this.P && this.lay());
      }
      this.io.disconnect();
      this.io.observe(card);
      this.zo.disconnect();
      this.zo.observe(card);
      LV.add(this);
      kick();
    }
    lay() {
      const c = this.card, im = this.im, ph = im.parentNode, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      if (this.p.z && window.LKFIT) LKFIT(ph, im);
      const z = this.p.z ? new DOMMatrix(getComputedStyle(im).transform) : { a: 1, e: 0, f: 0 }, ih = im.offsetHeight, iw = ih * 5 / 9, ix = ph.offsetLeft + im.offsetLeft + (im.offsetWidth - iw) / 2, iy = ph.offsetTop + im.offsetTop;
      this.w = w;
      this.h = h;
      this.z = z.a;
      this.ix = ix + z.e;
      this.iy = iy + z.f;
      this.k = ih / AH * z.a;
      this.zc = this.p.z ? ph.offsetLeft + ph.offsetWidth : 0;
      const P = this.P, gy0 = iy + (P ? P.gy : AH * 0.97) / AH * ih;
      this.gy = gy0;
      this.hy = gy0 - ih * 0.455;
      this.S = ih * 0.955 / 1.7;
      this.pc = ix + iw / 2;
      this.vx = Math.min(w * 0.62, this.pc + w * 0.14);
      this.ih = ih;
      const dp = Math.min(devicePixelRatio || 1, [2, 1.5, 1.15, 0.9][QL]);
      this.dp = dp;
      this.sk = 0;
      for (const e of [this.r, this.f, this.st]) if (e.width !== Math.round(w * dp) || e.height !== Math.round(h * dp)) {
        e.width = Math.round(w * dp);
        e.height = Math.round(h * dp);
      }
      this.back();
      this.fill();
    }
    back() {
      const p = this.p, e = this.e, ky = [this.w, this.h, this.gy | 0, p.se, e.tb, Math.round(e.ov * 4), Math.round(e.d * 6), p.mm > 0 ? 1 + Math.min(3, p.mm / 6 | 0) : 0, p.sn > 0 ? p.t > 1.5 ? 2 : 1 : 0].join();
      if (ky === this.ky) return;
      this.ky = ky;
      const o = { w: this.w, h: this.h, hy: this.hy, gy: this.gy, S: this.S, vx: this.vx, pc: this.pc, p, e }, s = sc5(ky, o), d = document.createElement("div");
      d.className = "l5";
      this.sc = s;
      const put = (c, k) => {
        c.className = k;
        c.style.width = this.w + s.M * 2 + "px";
        c.style.height = this.h + "px";
        c.style.left = -s.M + "px";
        d.append(c);
      };
      put(s.s, "s5");
      if (s.gs) put(s.g, "g5");
      put(s.top, s.gs ? "g5 n" : "g5");
      if (s.fp) put(s.fp, "g5 p");
      put(s.m, "m5");
      const O = [...this.bx.children];
      this.bx.append(d);
      if (O.length && !RM.matches) {
        d.style.opacity = 0;
        d.offsetWidth;
        d.style.opacity = "";
        const cl5 = () => O.forEach((x) => x.remove());
        setTimeout(cl5, 900);
      } else O.forEach((x) => x.remove());
      this.shw = null;
      this.gc = null;
      try {
        const q = s.q, gg = s.gs || s.g, D = gg.getContext("2d").getImageData(Math.max(0, (s.M + this.pc - 60) * q) | 0, Math.min(gg.height - 3, (this.gy + 3) * q) | 0, Math.round(120 * q), 2).data;
        let a = [0, 0, 0], n = D.length / 4;
        for (let i = 0; i < D.length; i += 4) for (let z = 0; z < 3; z++) a[z] += D[i + z] / n;
        this.gc = a;
      } catch {
      }
      this.par();
    }
    par() {
      const x = this.c.cam, s = this.sc;
      if (!s) return;
      const y0 = this.gy, d = this.gy - this.hy, L = this.bx.lastChild;
      if (!L) return;
      const z = this.z > 1 ? 1 + (this.z - 1) * 0.16 : 1, o = `${s.M + this.pc}px ${this.h * 0.4}px`;
      for (const c of L.children) {
        if (c.className === "s5") c.style.transform = `translate3d(${(x * 0.97).toFixed(2)}px,0,0) scale(${z})`;
        else if (c.className === "m5") {
          const q = z > 1 ? 0 : cl(this.sway || 0, -0.085, 0.085) * (this.e.lamp ? 0.35 : 1);
          c.style.transform = q ? `matrix(1,0,${(-q).toFixed(5)},1,${(x * 0.84 + q * this.hy).toFixed(2)},0)` : `translate3d(${(x * 0.84).toFixed(2)}px,0,0) scale(${z})`;
        } else c.style.transform = z > 1 ? `scale(${z})` : `matrix(1,0,${(-x / d).toFixed(5)},1,${(x * y0 / d).toFixed(2)},0)`;
        c.style.transformOrigin = z > 1 ? o : "0 0";
        if (c.className === "g5 n") c.style.opacity = cl(0.25 + this.c.ac * 1.1).toFixed(2);
        else if (c.className === "g5 p") c.style.opacity = sst(0.5, 0.85, this.c.ac).toFixed(2);
      }
    }
    fill() {
      const q = [1, 0.65, 0.42, 0.28][QL], a = Math.sqrt(this.w * this.h / 24e4), mm = this.c.mm, sn = this.c.sn;
      this.nR = mm > 0.02 ? Math.round((70 * cl(mm / 0.4) + 135 * Math.sqrt(mm)) * q * a) : 0;
      this.nF = sn > 0.02 ? Math.round((130 * cl(sn / 0.5) + 150 * Math.sqrt(sn)) * q * a) : 0;
      const p = this.p, ws = sst(2, 9, p.w), L = SP.lf[p.se];
      this.nL = L && L.length && p.mm <= 0 && p.sn <= 0 ? Math.round(((p.se === "봄" ? 14 : 8) + ws * 84) * q) : 0;
      this.nD = p.pm > 70 && p.mm <= 0 ? Math.round(90 * q) : p.w >= 8 && p.mm <= 0 && p.sn <= 0 && !this.nL ? Math.round(36 * q) : this.e.tb === "gold" && this.e.sun > 0.2 ? Math.round(34 * q) : 0;
      while (this.R.length < Math.min(720, this.nR)) this.R.push(this.nr({}, 1));
      this.R.length = Math.min(this.R.length, this.nR);
      while (this.F.length < Math.min(560, this.nF)) this.F.push(this.nf({}, 1));
      this.F.length = Math.min(this.F.length, this.nF);
      while (this.L.length < this.nL) this.L.push(this.nl({}, 1));
      this.L.length = Math.min(this.L.length, this.nL);
      while (this.Q.length < this.nD) this.Q.push({ x: Math.random() * this.w, y: Math.random() * this.h, s: 0.5 + Math.random() * 1.6, a: Math.random() * 6 });
      this.Q.length = Math.min(this.Q.length, this.nD);
    }
    nr(d, a) {
      const u = Math.random();
      d.s = u < 0.42 ? 0.24 + Math.random() * 0.34 : u < 0.72 ? 0.58 + Math.random() * 0.34 : u < 0.93 ? 0.92 + Math.random() * 0.24 : 1.3 + Math.random() * 1.3;
      d.x = Math.random() * (this.w + 260) - 130;
      d.y = a ? Math.random() * this.h : -30 - Math.random() * 160;
      d.v = 0.86 + Math.random() * 0.28;
      return d;
    }
    nf(d, a) {
      const u = Math.random();
      d.s = u < 0.36 ? 0.22 + Math.random() * 0.36 : u < 0.68 ? 0.58 + Math.random() * 0.3 : u < 0.88 ? 0.9 + Math.random() * 0.4 : 1.6 + Math.random() * 2;
      d.x = Math.random() * (this.w + 160) - 80;
      d.y = a ? Math.random() * this.h : -20 - Math.random() * 90;
      d.v = 0.75 + Math.random() * 0.5;
      d.a = Math.random() * 6.28;
      d.k = Math.random() * 4 | 0;
      d.r = 0.8 + Math.random() * 0.75;
      return d;
    }
    nl(d, a) {
      d.s = 0.4 + Math.pow(Math.random(), 1.6) * 1.5;
      const di = this.dir();
      d.x = a ? Math.random() * this.w : di > 0 ? -40 - Math.random() * 200 : this.w + 40 + Math.random() * 200;
      d.y = a ? Math.random() * this.h : Math.random() * this.h * 0.75 - 80;
      d.a = Math.random() * 6.28;
      d.b = Math.random() * 6.28;
      d.va = (Math.random() - 0.5) * 3;
      d.vb = 2 + Math.random() * 4;
      d.k = Math.random() * 9 | 0;
      d.g = 0;
      d.gr = this.p.w >= 6 && Math.random() < 0.5;
      if (d.gr) d.s = 0.55 + Math.random() * 0.7;
      return d;
    }
    dir() {
      const v = this.p.vec;
      return v == null ? 1 : Math.sin(v * Math.PI / 180) <= 0 ? 1 : -1;
    }
    X(u) {
      return this.ix + u * this.k;
    }
    Y(v) {
      return this.iy + v * this.k;
    }
    tap(ev) {
      const P = this.P;
      if (!P || RM.matches) return 0;
      const b = this.card.getBoundingClientRect(), gx = ev.clientX - b.left, gy = ev.clientY - b.top;
      if (this.z === 1 && gy > this.gy - 26 && !ev.target.closest(".tx")) {
        this.hot = 2;
        const dp_ = cl((gy - this.hy) / (this.gy - this.hy), 0.5, 1.4);
        if (this.c.mm > 0.1) {
          this.rg = this.rg || [];
          for (let i = 0; i < 4; i++) this.rg.push({ x: gx, y: gy, s: dp_ * (2.1 + i * 0.85), t: -i * 0.14, l: 1.15 });
          for (let i = 0; i < 34; i++) this.D.push({ x: gx + rr2(-9, 9), y: gy, vx: rr2(-150, 150), vy: -rr2(90, 290), l: rr2(0.35, 0.75), r: rr2(0.8, 2.3), w: 0 });
          return 1;
        }
        if (this.c.ac > 0.12) {
          for (let i = 0; i < 54; i++) this.D.push({ x: gx + rr2(-12, 12), y: gy, vx: rr2(-130, 130), vy: -rr2(50, 210), l: rr2(0.5, 1.2), r: rr2(0.8, 2.3), w: 1 });
          for (let i = 0; i < 9; i++) this.B.push({ x: gx + rr2(-14, 14), y: gy, vx: rr2(-46, 46), vy: -rr2(8, 34), r: 10, g: 42, l: 0, L: 0.9, o: 0.5, k: i % 3 });
          return 1;
        }
        if (this.L.length) {
          for (let i = 0; i < 14; i++) {
            const d = i < this.L.length ? this.L[i] : this.nl({});
            if (i >= this.L.length) this.L.push(d);
            Object.assign(d, { x: gx + rr2(-46, 46), y: gy - rr2(0, 8), s: rr2(0.7, 1.15), up: rr2(120, 270), ux: rr2(-70, 70), va: rr2(-5, 5), vb: rr2(4, 9) });
          }
          return 1;
        }
        return 0;
      }
      if (this.c.ac < 0.12) return 0;
      const x = (ev.clientX - b.left - this.ix) / this.k, y = (ev.clientY - b.top - this.iy) / this.k, r = P.runs.find((r2) => r2.ty === "hat" && x > r2.x0 - 8 && x < r2.x0 + r2.n + 8 && y > r2.ym - 34 && y < P.face[1] + 4);
      if (!r) return 0;
      let m = 0;
      r.h.forEach((v) => m = Math.max(m, v));
      if (m < 2) return 0;
      this.drop(r, 0, r.n, 1);
      return 1;
    }
    drop(r, a, b, all) {
      const n = all ? 7 : 3 + (Math.random() * 2 | 0);
      let hm = 0;
      for (let i = a; i < b; i++) hm = Math.max(hm, r.h[i]);
      for (let i = 0; i < n; i++) {
        const j = a + Math.random() * (b - a) | 0, x = this.X(r.x0 + j), y = this.Y(r.y[j] - r.h[j] * 0.6), sd_ = (j / r.n - 0.5) * 2;
        this.C.push({ x, y, vx: (sd_ + (sd_ < 0 ? -0.45 : 0.45) * (all ? 1 : 0)) * rr2(45, 110) * (all ? 1.2 : 0.6), vy: all ? -rr2(20, 120) : -rr2(0, 20), r: (0.22 + Math.pow(Math.random(), 1.7) * 0.62) * Math.min(8, hm) * this.k * (all ? 0.7 : 0.62), a: Math.random() * 6, va: rr2(-3, 3), k: Math.random() * 3 | 0, h: 0 });
      }
      for (let i = 0; i < (all ? 90 : 20); i++) {
        const j = a + Math.random() * (b - a) | 0;
        this.D.push({ x: this.X(r.x0 + j), y: this.Y(r.y[j] - r.h[j] * 0.5), vx: rr2(-70, 70), vy: -rr2(10, 110), l: rr2(0.5, 1.1), r: rr2(0.6, 1.6), w: 1 });
      }
      for (let i = 0; i < (all ? 13 : 4); i++) {
        const j = a + Math.random() * (b - a) | 0;
        this.B.push({ x: this.X(r.x0 + j), y: this.Y(r.y[j] - 3), vx: rr2(-26, 26), vy: rr2(-14, 18), r: rr2(8, 16), g: rr2(16, 30), l: 0, L: rr2(0.6, 1), o: 0.42, k: i % 3 });
      }
      for (let i = a; i < b; i++) {
        const e = all ? 1 : sst(0, 5, Math.min(i - a, b - 1 - i));
        r.h[i] *= 1 - e * (all ? 0.93 : 0.72);
      }
      r.dt = 1;
    }
    grow(dt) {
      const P = this.P, c = this.c;
      if (!P) return;
      const cold = sst(1.6, -0.4, c.t), on = this.p.sn > 0 ? cold : 0, mx = on ? MX(this.p.sn) : 0, rate = on ? 0.045 + 0.05 * Math.sqrt(this.p.sn) : 0;
      c.ac = on ? c.ac + (cl(0.35 + 0.65 * on) - c.ac) * Math.min(1, rate * dt * 1.6) : Math.max(0, c.ac - dt * (this.p.t > 1 ? 0.42 : 0.09));
      for (const r of P.runs) {
        const wt2 = { hat: 1.12, sh: 0.62, ft: 1.1, ot: 0.7 }[r.ty];
        if (!r.on) {
          r.on = 1;
          for (let i = 0; i < r.n; i++) r.h[i] = 0;
        }
        let ch = 0;
        if (!r.tt) {
          r.tt = new Float32Array(r.n);
          for (let i = 0; i < r.n; i++) r.tt[i] = wt2 * Math.pow(r.u[i], r.ty === "hat" ? 0.6 : 0.85) * r.tp[i] * (0.72 + 0.5 * n1((r.x0 + i) * 0.075 + r.sd) + 0.12 * n1((r.x0 + i) * 0.24 + r.sd * 2));
          const ys = r.y.slice();
          for (let z = 0; z < (r.ty === "hat" ? 190 : 60); z++) {
            let a = ys[0];
            for (let i = 0; i < r.n; i++) {
              const b = ys[i];
              ys[i] = (a + b * 2 + (i < r.n - 1 ? ys[i + 1] : b)) / 4;
              a = b;
            }
          }
          r.fz = ys;
          for (let z = 0; z < 9; z++) {
            let a = 0;
            for (let i = 0; i < r.n; i++) {
              const b = r.tt[i], c_ = i < r.n - 1 ? r.tt[i + 1] : 0;
              r.tt[i] = (a + b * 2 + c_) / 4;
              a = b;
            }
          }
        }
        for (let i = 0; i < r.n; i++) {
          const T0 = mx * r.tt[i], T = T0 > 0 ? Math.max(T0 * 0.6, T0 + cl(r.y[i] - r.fz[i], -T0 * 0.4, mx * 0.75) * cl(r.tp[i] * 1.3) * Math.min(1, T0 / 3)) : 0, h = r.h[i];
          let v = on ? h + (T - h) * (T > h ? rate * dt * 2.1 : 0.35 * dt) : h - dt * (this.p.t > 1 ? (r.ty === "hat" ? 3.2 : 1.3) * (1.7 - 1.05 * r.tp[i]) * (0.75 + 0.5 * n1((r.x0 + i) * 0.07 + r.sd * 3)) : 1.2);
          if (v < 0) v = 0;
          if (this.jump) v = T * c.ac;
          if (Math.abs(v - h) > 1e-3) ch = 1;
          r.h[i] = v;
        }
        if (ch && !on && this.p.t > 1 && r.ty !== "ft" && Math.random() < 0.75) {
          const i = Math.random() * r.n | 0;
          if (r.h[i] > 0.5) this.K.push({ x: this.X(r.x0 + i), y: this.Y(r.y[i] + 3), v: 8, s: 1, r: rr2(0.9, 1.5) });
        }
        if (ch) {
          for (let i = 1; i < r.n - 1; i++) r.h[i] += (r.h[i - 1] + r.h[i + 1] - 2 * r.h[i]) * Math.min(0.24, dt * (!on && this.p.t > 1 ? 2.4 : 1.2));
          r.dt = 1;
        }
      }
      this.jump = 0;
      if (on && this.z === 1 && this.age > (this.bs || 6)) {
        this.bs = this.age + rr2(7, 13);
        const x = Math.random() < 0.5 ? rr2(6, this.w * 0.12) : rr2(this.w * 0.5, this.w * 0.92), y = rr2(20, 90);
        for (let i = 0; i < 9; i++) this.B.push({ x: x + rr2(-9, 9), y: y + i * 7, vx: rr2(-7, 7), vy: rr2(90, 190), r: 7, g: rr2(16, 30), l: -0, L: rr2(1, 1.7), o: 0.5, k: i % 3 });
        for (let i = 0; i < 34; i++) this.D.push({ x: x + rr2(-14, 14), y: y + rr2(-10, 50), vx: rr2(-14, 14), vy: rr2(20, 120), l: rr2(0.8, 1.7), r: rr2(0.7, 1.9), w: 1 });
      }
      if (on && this.age > this.nx) {
        this.nx = this.age + rr2(5, 10) / (0.6 + 0.4 * Math.sqrt(this.p.sn));
        const L = P.runs.filter((r2) => r2.ty === "sh" || r2.ty === "hat"), r = L[Math.random() * L.length | 0];
        if (r) {
          const l = Math.min(r.n, rr2(14, 24) | 0), a = Math.random() < 0.5 ? 0 : r.n - l;
          let m = 0;
          for (let i = a; i < a + l; i++) m = Math.max(m, r.h[i]);
          if (m > mx * 0.4) this.drop(r, a, a + l, 0);
        }
      }
    }
    caps() {
      const P = this.P, e = this.e;
      if (!P) return;
      const li = e.dk ? [226, 233, 248] : e.tb === "gold" ? [255, 246, 234] : [255, 255, 255], da = e.dk ? [96, 112, 158] : e.tb === "gold" ? [178, 166, 186] : [164, 182, 212], wa = e.lamp ? [255, 222, 170] : null, Lx = e.lamp ? 1 : e.su.az > 0 ? 1 : -1;
      const Q = this.z > 1.2 ? 4 : 2, sm = (v, n, i, R) => {
        let s = 0, k = 0;
        for (let j = -R; j <= R; j++) {
          const w = R + 1 - Math.abs(j);
          s += v[Math.max(0, Math.min(n - 1, i + j))] * w;
          k += w;
        }
        return s / k;
      };
      for (const r of P.runs) {
        if (!r.dt && r.q === Q) continue;
        r.dt = 0;
        r.q = Q;
        const hs = new Float32Array(r.n), ys = new Float32Array(r.n), ts = new Float32Array(r.n);
        for (let i = 0; i < r.n; i++) {
          hs[i] = sm(r.h, r.n, i, 4);
          ts[i] = sm(r.tp, r.n, i, r.ty === "hat" ? 5 : 2);
          ys[i] = r.ty === "hat" ? sm(r.y, r.n, i, 3) : r.y[i];
        }
        let hm = 0;
        for (let i = 0; i < r.n; i++) hm = Math.max(hm, r.h[i]);
        if (hm < 0.35) {
          r.cv = null;
          continue;
        }
        const hat = r.ty === "hat", dr = hat ? 7.5 : r.ty === "ft" ? 5 : 24, full = MX(Math.max(0.4, this.p.sn)), fr = cl(hm / full), y0 = Math.floor(r.ym - hm - 4);
        let yb = 0;
        for (let i = 0; i < r.n; i++) yb = Math.max(yb, r.y[i]);
        const X0 = r.x0 - 2, W = (r.n + 4) * Q, H = Math.min(130 * Q, Math.ceil((yb - y0 + dr + 8) * Q));
        if (!r.cv || r.cv.width !== W || r.cv.height !== H) {
          r.cv = CV(W, H);
          r.g = G2(r.cv);
          r.I = r.g.createImageData(W, H);
        }
        const d = r.I.data;
        d.fill(0);
        r.px = X0;
        r.py = y0;
        for (let x = 0; x < W; x++) {
          const f = x / Q - 2, i = cl(Math.floor(f), 0, r.n - 1), j = Math.min(r.n - 1, i + 1), t = cl(f - i);
          let hh = mix(hs[i], hs[j], t);
          const tp_ = mix(ts[i], ts[j], t);
          if (f < 0 || f > r.n - 1) hh *= 0.4;
          if (hh < 0.25) continue;
          const ey = mix(ys[i], ys[j], t), w0 = X0 + x / Q, ln = n1(w0 * 0.12 + r.sd), fz = (n1(w0 * 0.4 + r.sd) - 0.5) * 0.8, tp = ey - hh - fz * Math.min(0.5, hh * 0.1), lp = Math.min(1, hh / (full * 0.75)), bt = ey + dr * fr * lp * (0.35 + 0.95 * ln) * (0.45 + 0.55 * tp_) + Math.min(1.2, hh * 0.4) + fz * 0.8, sl0 = (r.y[Math.min(r.n - 1, i + 2)] - r.h[Math.min(r.n - 1, i + 2)] - r.y[Math.max(0, i - 2)] + r.h[Math.max(0, i - 2)]) / 4, af = 1 / Math.sqrt(1 + sl0 * sl0), ed = hat ? sst(0.5, 2.2, hh) * sst(0.06, 0.4, tp_) * sst(0, 9, Math.min(f, r.n - 1 - f)) : cl((hh - 0.3) / 1.5) * cl(tp_ * 1.7), bh = hat ? Math.max(bt - dr * fr * lp * 0.55, r.ym + fr * (9.5 + 4 * n1(w0 * 0.13 + r.sd + 5) + 0.5 * n1(w0 * 0.3 + r.sd)) + Math.pow((f - r.n / 2) / (r.n / 2), 2) * 4 * fr) * Math.min(1, 0.12 + tp_ * tp_ * 1.1) + ey * (1 - Math.min(1, 0.12 + tp_ * tp_ * 1.1)) : bt, a = (tp - y0) * Q, b = (Math.max(hat ? ey + (bh - ey) * sst(0.02, 0.62, hh / full) : bh, ey + 0.6) - y0) * Q, sl = (r.y[Math.min(r.n - 1, i + 3)] - r.h[Math.min(r.n - 1, i + 3)] - r.y[Math.max(0, i - 3)] + r.h[Math.max(0, i - 3)]) / 6, sx = cl(0.5 + sl * Lx * 0.42);
          for (let y = Math.max(0, Math.floor(a - 1 - Math.abs(sl0))); y < Math.min(H, b + 4.5 * Q); y++) {
            const v = (y - a) / (b - a), o = (y * W + x) * 4;
            if (v > 1) {
              const k = (y - b) / (4.5 * Q);
              d[o] = 20;
              d[o + 1] = 30;
              d[o + 2] = 60;
              d[o + 3] = (1 - k) * (1 - k) * 70 * lp * ed;
              if (y - b < 1) {
                const q = cl(1 - (y - b));
                for (let z = 0; z < 3; z++) d[o + z] = mix(d[o + z], da[z], q);
              }
              continue;
            }
            const al = sst(-0.7, 1.1, (y - a) * af * 2 / Q) * ed, bu = n2(w0 * 0.42 + r.sd, y * 0.4 / Q) - 0.5, gr = NT[x * 31 + y * 57 & 1023] - 0.5, nv = 1 - Math.pow(cl(v), 1.7);
            let L = (r.ty === "ft" ? 0.06 : 0.24) + 0.62 * nv + (sx - 0.5) * 0.42 + bu * 0.3 + gr * 0.09;
            if (v > 0.8) L -= (v - 0.8) * 0.9;
            L = cl(L);
            for (let z = 0; z < 3; z++) {
              let q = mix(da[z], li[z], L);
              if (wa) q = mix(q, wa[z], cl((sx - 0.45) * 1.1) * 0.5 * L);
              d[o + z] = q;
            }
            if (gr > 0.485 && L > 0.6) d[o] = d[o + 1] = d[o + 2] = 255;
            d[o + 3] = al * 255 * (hat ? sst(0, 0.26, 1.05 - v + (n2(w0 * 0.2 + r.sd, y * 0.24 / Q) - 0.5) * 0.2) : sst(0, 0.42, 1.04 - v + (n2(w0 * 0.24 + r.sd, y * 0.28 / Q) - 0.5) * 0.5));
          }
        }
        r.g.putImageData(r.I, 0, 0);
      }
    }
    cling(dt) {
      const P = this.P, g = this.gb, c = this.c;
      if (!P || !P.cl.length) return;
      const mm = this.p.mm, sn = this.p.sn;
      if (mm > 0) {
        const want = Math.min(430, (20 + 190 * Math.pow(mm, 0.62)) * (mm < 1 ? 0.32 : 1));
        this.nbq = (this.nbq || 0) + dt * (this.nb < want ? want * 0.5 : 14);
        while (this.nbq > 1) {
          this.nbq--;
          const q = mm > 2 && P.sk.length > 30 && Math.random() < 0.3 ? P.sk[Math.random() * P.sk.length | 0] : P.cl[Math.random() * P.cl.length | 0];
          if (q[1] > AH * 0.6 && Math.random() < 0.6) continue;
          const r = 0.55 + Math.pow(Math.random(), 5) * 2.5;
          this.bead(q[0] * 2, q[1] * 2, r * (mm < 1 ? 0.8 : 1.25), q[2]);
          this.nb++;
        }
        this.rq = (this.rq || 0) + dt * (0.35 + Math.sqrt(mm) * 0.75);
        while (this.rq > 1) {
          this.rq--;
          const q = P.cl[Math.random() * P.cl.length | 0];
          if (q[1] < AH * 0.8 && this.ro.length < 15) this.ro.push({ x: q[0] * 2, y: q[1] * 2, r: rr2(1.9, 3.1), v: rr2(14, 50), t: 0, k: q[2] });
        }
      }
      if (0) {
        const cold = sst(1.6, -0.4, c.t);
        this.sq = (this.sq || 0) + dt * (6 + sn * 9);
        while (this.sq > 1) {
          this.sq--;
          const le = P.ld.length > 40 && Math.random() < 0.9, q = le ? this.seam(P) : P.cl[Math.random() * P.cl.length | 0];
          if (q[1] > AH * 0.5 && Math.random() < 0.7) continue;
          if (this.ns < (cold > 0.5 ? 230 : 34)) {
            const n = le ? 2 + (Math.random() * 3 | 0) : 1, R0 = le ? 1.7 + Math.pow(Math.random(), 1.6) * 2.2 : 0.6 + Math.random() * 0.6;
            for (let j = 0; j < n; j++) {
              const r = R0 * (j ? rr2(0.4, 0.8) : 1), x = q[0] * 2 + (j ? rr2(-2.2, 2.2) * R0 : 0), y = q[1] * 2 + rr2(-2.2, 1.2) + (j ? rr2(-0.7, 0.5) * R0 : 0);
              if (!P.A[(y / 2 | 0) * AW + (x / 2 | 0)]) continue;
              if (le) {
                g.globalAlpha = rr2(0.16, 0.34);
                g.drawImage(SP.f0, x - r * 2.3, y - r * 1.15, r * 4.6, r * 2.3);
              } else {
                g.globalAlpha = rr2(0.3, 0.6);
                g.drawImage(SP.f0, x - r, y - r, r * 2, r * 2);
              }
            }
            g.globalAlpha = 1;
            this.ns++;
          }
        }
      }
      const fade = mm > 0 && this.ns > 0 || sn > 0 && (this.nb > 0 || c.t > 1) || !mm && !sn && (this.nb || this.ns);
      if (fade) {
        this.fq = (this.fq || 0) + dt;
        if (this.fq > 0.12) {
          this.fq = 0;
          g.globalCompositeOperation = "destination-out";
          g.fillStyle = "rgba(0,0,0,.07)";
          g.fillRect(0, 0, AW * 2, AH * 2);
          g.globalCompositeOperation = "source-over";
          this.fk = (this.fk || 0) + 1;
          if (this.fk > 42) {
            this.fk = 0;
            if (!mm) this.nb = 0;
            if (!sn) this.ns = 0;
            else this.ns = 0;
          }
        }
      }
      for (let i = this.ro.length - 1; i >= 0; i--) {
        const d = this.ro[i];
        d.t -= dt;
        if (d.t < 0) {
          d.t = rr2(0.12, 0.6);
          d.v = Math.random() < 0.28 ? 3 : rr2(18, 95);
        }
        const s = d.v * dt * 2;
        d.y += s;
        d.x += Math.sin(d.y * 0.09 + d.r * 9) * 0.6 * s * 0.3;
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.arc(d.x, d.y, d.r * 1.25, 0, 7);
        g.fill();
        g.globalCompositeOperation = "source-over";
        if (d.v > 40) {
          g.fillStyle = d.k ? "rgba(60,72,92,.03)" : "rgba(228,240,255,.035)";
          g.fillRect(d.x - 0.7, d.y - s, 1.4, s);
        }
        if (Math.random() < s * 0.018) this.bead(d.x + rr2(-0.6, 0.6), d.y - d.r * 2, rr2(0.6, 1.1), d.k);
        const a = (d.y / 2 | 0) * AW + (d.x / 2 | 0);
        if (d.y > AH * 1.9 || !P.A[a] || P.skin(a) || d.y > AH * 1.82) {
          this.ro.splice(i, 1);
          if (d.y < AH * 1.9 && !P.A[a + AW * 2]) this.K.push({ x: this.X(d.x / 2), y: this.Y(d.y / 2), v: 20, s: 1 });
        }
      }
    }
    seam(P) {
      if (!P.an) {
        P.an = [];
        for (let k = 0; k < 400 && P.an.length < 17; k++) {
          const a2 = P.ld[Math.random() * P.ld.length | 0];
          if (P.an.some((b) => Math.abs(b[0] - a2[0]) < 13 && Math.abs(b[1] - a2[1]) < 13)) continue;
          const G = P.ld.filter((b) => Math.abs(b[0] - a2[0]) < 9 && Math.abs(b[1] - a2[1]) < 4);
          if (G.length > 1) P.an.push(Object.assign(a2, { G }));
        }
      }
      const a = P.an.length && P.an[Math.random() * P.an.length | 0];
      return a ? a.G[Math.random() * a.G.length | 0] : P.ld[Math.random() * P.ld.length | 0];
    }
    bead(x, y, r, k) {
      if (r < 1.15) {
        const g2 = this.gb;
        g2.globalAlpha = k ? 0.35 : 0.62;
        g2.drawImage(SP.f0, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
        g2.globalAlpha = 1;
        return;
      }
      const g = this.gb, a = r * rr2(0.85, 1.3), b = r * rr2(1, 1.5);
      g.drawImage(SP.bd[k ? 1 : 0], x - a, y - b, a * 2, b * 2);
    }
    hit() {
      const P = this.P, L = P.runs;
      if (!L.length) return;
      let r;
      for (let i = 0; i < 5; i++) {
        r = L[Math.random() * L.length | 0];
        if (r.ty === "hat" || r.ty === "sh" || Math.random() < 0.25) break;
      }
      const j = Math.random() * r.n | 0;
      if (Math.random() > r.u[j]) return;
      const x = this.X(r.x0 + j), y = this.Y(r.y[j]), m = Math.min(1, 0.4 + this.p.mm / 9), n = 2 + (Math.random() * (2 + m * 3) | 0), sl = j > 0 && j < r.n - 1 ? (r.y[j + 1] - r.y[j - 1]) / 2 : 0;
      for (let i = 0; i < n; i++) this.D.push({ x, y, vx: rr2(-46, 46) * m + sl * 30, vy: -rr2(22, 84) * (0.5 + m * 0.5), l: rr2(0.12, 0.27), r: rr2(0.45, 1.15) * Math.max(1, this.z * 0.6), w: 0 });
      if (Math.random() < 0.35) this.B.push({ x, y: y - 1, vx: rr2(-7, 7), vy: -rr2(3, 10), r: 2, g: rr2(16, 30), l: 0, L: rr2(0.2, 0.36), o: 0.32 * m, k: Math.random() * 3 | 0 });
    }
    step(dt) {
      const c = this.c, p = this.p, w = this.w, h = this.h;
      if (!w || !this.P) return;
      this.age += dt;
      const T = this.tm += dt, ez = 1 - Math.exp(-dt * 2.2);
      c.t += (p.t - c.t) * ez;
      c.w += (p.w - c.w) * ez;
      c.mm += (p.mm - c.mm) * Math.min(1, ez * (p.mm < c.mm * 0.4 ? 2.8 : 0.8));
      c.sn += (p.sn - c.sn) * Math.min(1, ez * (p.sn < c.sn * 0.4 ? 2.8 : 0.8));
      c.cam += ((c.cx || Math.sin(T * 0.32) * 5) - c.cam) * Math.min(1, dt * 3.2);
      this.gst = 0.75 + 0.5 * n1(T * 0.45) + 0.35 * Math.max(0, n1(T * 1.3 + 40) - 0.6) + (c.w > 7 ? 1.5 * Math.pow(Math.max(0, Math.sin(T * 1.7)), 5) : 0);
      this.fq2 = (this.fq2 || 0) + dt;
      if (this.fq2 > 0.3) {
        this.fq2 = 0;
        this.fill();
      }
      const di = this.dir(), W_ = c.w * di * this.gst, mm = c.mm;
      this.sway = c.w < 4 ? 0 : di * (c.w - 3) * 95e-4 * (this.gst + 0.45 * Math.sin(T * 2.1) + 0.2 * Math.sin(T * 5.3));
      if (this.R.length) {
        const vt = mm < 1 ? 1150 : 1500 + Math.min(12, mm) * 70, sl = cl(W_ * 0.036, -0.62, 0.62);
        this.sl = sl;
        this.len = vt * (mm < 1 ? 0.013 : 0.0175);
        for (const d of this.R) {
          const v = vt * d.v * d.s * dt;
          d.y += v;
          d.x += v * sl;
          if (d.s < 1.18) {
            const G = this.hy + (this.gy - this.hy) * d.s;
            if (d.y > G) {
              if (this.z === 1 && Math.random() < (d.s < 0.4 ? 0.35 : 0.8)) this.ring(d.x, G, d.s);
              if (mm > 9 && d.s > 0.5 && this.D.length < 340) for (let j = 0; j < 5; j++) this.D.push({ x: d.x, y: G, vx: rr2(-34, 34) * d.s, vy: -rr2(60, 190) * d.s, l: rr2(0.14, 0.3), r: rr2(0.5, 1.1) * d.s, w: 0 });
              this.nr(d);
            }
          } else if (d.y > h + 40) this.nr(d);
          if (d.x > w + 140) d.x -= w + 270;
          else if (d.x < -140) d.x += w + 270;
        }
        let n = (3 + Math.sqrt(mm) * 17) * dt;
        while (n > Math.random()) {
          this.hit();
          n--;
        }
        if (this.P.drip.length && Math.random() < dt * (1.2 + Math.sqrt(mm) * 1.8)) {
          const q = this.P.drip[Math.random() * this.P.drip.length | 0];
          this.K.push({ x: this.X(q[0]), y: this.Y(q[1]), v: 4, s: 1, r: rr2(0.8, 1.5) });
        }
      }
      if (this.F.length) {
        for (const d of this.F) {
          const v = (128 + 34 * Math.sqrt(c.sn)) * d.v * d.s;
          d.a += dt * (0.8 + d.v);
          const y0 = d.y;
          d.y += v * dt;
          d.x += (W_ * (15 + 16 * sst(6, 11, c.w)) * d.s + Math.sin(d.a + T * 0.4) * 16 * d.s) * dt;
          if (d.s > 0.88 && d.s < 1.2 && this.z === 1) {
            const u = (d.x - this.ix) / this.k | 0;
            if (u >= 0 && u < AW && this.P.top[u] > 0 && this.P.tu[u] > 0.15) {
              const ty = this.Y(this.P.top[u]);
              if (y0 < ty && d.y >= ty - 2) {
                this.nf(d);
                continue;
              }
            }
          }
          const G = d.s < 1.18 ? this.hy + (this.gy - this.hy) * d.s : h + 30;
          if (d.y > G) this.nf(d);
          if (d.x > w + 90) d.x -= w + 170;
          else if (d.x < -90) d.x += w + 170;
        }
      }
      this.gq = (this.gq || 0) + dt;
      if (this.gq > 0.1) {
        this.grow(this.gq);
        this.gq = 0;
        this.caps();
      }
      this.cling(dt);
      for (let i = this.D.length - 1; i >= 0; i--) {
        const d = this.D[i];
        d.l -= dt;
        d.vy += (d.w ? 210 : 560) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.l < 0) this.D.splice(i, 1);
      }
      for (let i = this.K.length - 1; i >= 0; i--) {
        const d = this.K[i];
        d.v += 1500 * dt;
        d.y += d.v * dt;
        if (d.y > this.gy - 2) {
          if (this.z === 1 && d.y < h + 30) this.ring(d.x, this.gy + rr2(-6, 14), 1.1);
          this.K.splice(i, 1);
        }
      }
      for (let i = this.C.length - 1; i >= 0; i--) {
        const d = this.C[i];
        if (p.t > 1.5) {
          d.r -= dt * 9 * this.k;
          if (d.r < 1) {
            this.K.push({ x: d.x, y: d.y, v: 60, s: 1, r: 1.1 });
            this.C.splice(i, 1);
            continue;
          }
        }
        d.vy += 620 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.a += d.va * dt;
        const u = (d.x - this.ix) / this.k | 0, ty = u >= 0 && u < AW && this.P.top[u] > 0 ? this.Y(this.P.top[u]) : 1e4;
        let br = 0;
        if (!d.h && d.vy > 0 && d.y > ty + 8 && d.y < ty + 60 && ty > this.Y(this.P.face[1]) + 20) {
          d.h = 1;
          d.r *= 0.72;
          d.vy *= -0.12;
          d.vx += (d.x < this.pc ? -1 : 1) * rr2(20, 60);
          br = 1;
        }
        if (d.y > this.gy + 4) br = 2;
        if (br) {
          for (let j = 0; j < 8; j++) this.D.push({ x: d.x, y: d.y, vx: rr2(-60, 60), vy: -rr2(10, 70), l: rr2(0.3, 0.7), r: rr2(0.5, 1.4), w: 1 });
          this.B.push({ x: d.x, y: d.y, vx: 0, vy: -4, r: 6, g: 28, l: 0, L: 0.7, o: 0.7, k: 0 });
          if (br > 1) this.C.splice(i, 1);
        }
      }
      if (this.rg) for (let i = this.rg.length - 1; i >= 0; i--) {
        const d = this.rg[i];
        d.t += dt;
        if (d.t > d.l) this.rg.splice(i, 1);
      }
      if (p.t < 6 && !p.z || p.t < 6 && this.z > 1) {
        const cy = T % 3.7;
        if (cy < 1.35) {
          this.bq = (this.bq || 0) + dt * 17;
          while (this.bq > 1) {
            this.bq--;
            const m = this.P.mouth, k = cl((7 - p.t) / 11, 0.12, 1);
            this.B.push({ x: this.X(m[0]) + rr2(-1, 1), y: this.Y(m[1]) + 1, vx: rr2(30, 52) * di + W_ * 0.4, vy: rr2(1, 11), r: 1.8 * this.z, g: rr2(15, 28) * Math.sqrt(this.z), l: 0, L: rr2(1.2, 2), o: 0.5 * k * (p.t < -8 ? 1.35 : 1), k: Math.random() * 3 | 0, b: 1 });
          }
        }
      }
      for (let i = this.B.length - 1; i >= 0; i--) {
        const d = this.B[i];
        d.l += dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.b) {
          d.vy -= 9 * dt;
          d.vx *= 1 - 0.7 * dt;
          d.vx += W_ * 2.4 * dt;
        }
        if (d.l > d.L) this.B.splice(i, 1);
      }
      for (const d of this.L) {
        if (d.up > 0) {
          d.y -= d.up * dt;
          d.x += d.ux * dt;
          d.up -= 190 * dt;
        }
        d.a += d.va * dt;
        d.b += d.vb * dt;
        const ws = W_ * 26 + di * 10;
        if (d.gr && !(d.up > 0)) {
          d.x += ws * 1.05 * d.s * (0.7 + 0.5 * Math.sin(d.b * 0.4)) * dt;
          d.y = this.hy + (this.gy + 10 - this.hy) * d.s - Math.abs(Math.sin(d.b * 0.8)) * 9 * d.s;
          if (di > 0 && d.x > w + 60 || di < 0 && d.x < -60) this.nl(d);
          continue;
        }
        d.x += (ws * (0.75 + 0.4 * Math.sin(d.b * 0.5)) + Math.cos(d.a) * 14) * d.s * dt;
        d.y += (34 + 18 * Math.sin(d.b)) * d.s * dt;
        const G = d.s < 1.2 ? this.hy + (this.gy - this.hy) * d.s : h + 40;
        if (d.y > G || di > 0 && d.x > w + 60 || di < 0 && d.x < -60) this.nl(d);
      }
      for (const d of this.Q) {
        d.x += (this.e.d <= 0.4 && this.e.tb === "gold" ? di * 7 : W_ * 24 + di * 12) * d.s * dt;
        d.y += Math.sin(T + d.a) * 5 * dt;
        if (d.x > w + 20) d.x = -20;
        if (d.x < -20) d.x = w + 20;
      }
      if (p.lt) {
        this.ln = (this.ln || 4) - dt;
        if (this.ln < 0) {
          this.ln = rr2(7, 12);
          this.fl = 1;
        }
      }
      this.fl = Math.max(0, this.fl - dt * 1.9);
      this.sw -= dt;
      if (this.sw < -2.6) this.sw = rr2(5, 8);
    }
    ring(x, y, s) {
      (this.rg || (this.rg = [])).length < 64 && this.rg.push({ x, y, s, t: 0, l: rr2(0.45, 0.85) });
    }
    settle() {
      this.jump = 1;
      const c = this.c, p = this.p;
      Object.assign(c, { mm: p.mm, sn: p.sn, w: p.w, t: p.t, ac: p.sn > 0 && p.t < 1.5 ? 1 : 0, cx: 0, cam: 0 });
      this.nx = 1e9;
      this.fill();
      for (let i = 0; i < 90; i++) this.step(1 / 30);
      c.cam = 0;
      this.par();
    }
    draw() {
      if (!this.cv) return;
      const P = this.P, w = this.w, h = this.h, e = this.e, p = this.p, c = this.c;
      if (!P || !w || !this.sc) return;
      const g = this.gr, f = this.gf, D = this.dp;
      g.setTransform(D, 0, 0, D, 0, 0);
      f.setTransform(D, 0, 0, D, 0, 0);
      g.clearRect(0, 0, w, h);
      f.clearRect(0, 0, w, h);
      this.par();
      const cam = c.cam, px = (s) => cam * (1 - 1 / Math.max(0.2, s)) * -1 * 0 + cam * (1 - s), T = this.tm, zm = this.z > 1, k = this.k, IW = AW * k, IH = AH * k, wet = Math.max(cl(c.mm / 1.2), p.sn > 0 && p.t > 1.5 ? 0.5 : 0), dk = e.dk;
      if (zm) for (const s of P.shoe) {
        const x = this.X((s[0] + s[1]) / 2), y = this.Y(s[2]) - 3, r = (s[1] - s[0]) * k * 0.74;
        g.save();
        g.translate(x, y);
        g.scale(1, 0.17);
        const G = g.createRadialGradient(0, 0, 0, 0, 0, r), q = this.sc.gs ? "40,58,108" : "6,10,24";
        G.addColorStop(0, `rgba(${q},.6)`);
        G.addColorStop(0.6, `rgba(${q},.36)`);
        G.addColorStop(1, `rgba(${q},0)`);
        g.fillStyle = G;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.restore();
      }
      if (!zm) {
        if (P.lamp && e.lamp && /night/.test(p.img)) {
          const x = this.X(P.lamp[0]), y = this.Y(P.lamp[1]), fg = cl(0.62 + c.mm * 0.04 + c.sn * 0.08, 0, 0.9);
          const lk = [x | 0, y | 0, w, h, fg.toFixed(1)].join();
          if (this.lpk !== lk) {
            this.lpk = lk;
            const c0 = this.lpc = CV(w / 2, h / 2), g2 = G2(c0);
            g2.scale(0.5, 0.5);
            g2.globalCompositeOperation = "lighter";
            beam(g2, x, y, 0, 1, (this.gy - y) * 1.14, w * 0.86, [206, 222, 255], Math.min(1, fg * 1.5));
            g2.translate(this.pc, this.gy + 12);
            g2.scale(1, 0.26);
            const R = w * 0.44, G = g2.createRadialGradient(0, 0, 0, 0, 0, R);
            G.addColorStop(0, "rgba(222,233,255,.5)");
            G.addColorStop(0.45, "rgba(206,222,255,.24)");
            G.addColorStop(1, "rgba(200,218,255,0)");
            g2.fillStyle = G;
            g2.fillRect(-R, -R, R * 2, R * 2);
          }
          g.save();
          g.globalCompositeOperation = "lighter";
          g.drawImage(this.lpc, 0, 0, w, h);
          g.restore();
        }
        if (e.sun > 0.12) this.shadow(g);
        const mr = wet * 0.62;
        if (mr > 0.03) {
          const y0 = this.gy - 5, hh = Math.min(h - y0, 120) | 0, W2 = Math.ceil(IW) + 12, q = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
          let rc = this.rf;
          if (!rc || rc.width !== Math.round(W2 * q) || rc.height !== Math.round(hh * q)) {
            rc = this.rf = CV(W2 * q, hh * q);
          }
          const G = G2(rc);
          G.setTransform(1, 0, 0, 1, 0, 0);
          G.globalCompositeOperation = "source-over";
          G.clearRect(0, 0, rc.width, rc.height);
          G.setTransform(q, 0, 0, q, 0, 0);
          G.save();
          G.scale(1, -1);
          for (let v = 0; v < hh; v += 1) {
            const sy = (P.gy + 3 - (v + 1) / k * 1.7) * 2, wo = 1 + Math.min(1.4, c.mm * 0.12), dx = Math.sin(v * 0.15 + T * 4.2) * (0.7 + v * 0.045) * wo + Math.sin(v * 0.07 - T * 2.6) * 1.1 * wo;
            G.drawImage(this.cv, 0, Math.max(0, sy), 500, 3.4 / k + 1, 6 + dx, -v - 1.3, IW, 1.6);
          }
          G.restore();
          G.globalCompositeOperation = "destination-in";
          const L = G.createLinearGradient(0, 0, 0, hh);
          L.addColorStop(0, `rgba(0,0,0,${mr})`);
          L.addColorStop(0.5, `rgba(0,0,0,${mr * 0.72})`);
          L.addColorStop(1, "rgba(0,0,0,0)");
          G.fillStyle = L;
          G.fillRect(0, 0, W2, hh);
          g.drawImage(rc, this.ix - 6, y0, W2, hh);
        }
        for (const s of P.shoe) {
          const x = this.X((s[0] + s[1]) / 2), y = this.Y(s[2]) - 1.5, r = (s[1] - s[0]) * k * 0.62;
          g.save();
          g.translate(x, y);
          g.scale(1, 0.2);
          const G = g.createRadialGradient(0, 0, 0, 0, 0, r);
          const ka = 1 - 0.7 * c.ac;
          G.addColorStop(0, `rgba(6,10,24,${0.62 * ka})`);
          G.addColorStop(0.6, `rgba(6,10,24,${0.34 * ka})`);
          G.addColorStop(1, "rgba(6,10,24,0)");
          g.fillStyle = G;
          g.fillRect(-r, -r, r * 2, r * 2);
          g.restore();
          if (c.ac > 0.06 && this.sc.gs) {
            g.save();
            g.globalAlpha = cl(c.ac * 1.3);
            g.translate(x + r * 0.18, y + 1);
            g.scale(1, 0.19);
            const q = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.75);
            q.addColorStop(0, dk ? "rgba(12,20,56,.55)" : "rgba(58,80,136,.5)");
            q.addColorStop(0.32, dk ? "rgba(12,20,56,.34)" : "rgba(64,86,142,.3)");
            q.addColorStop(1, "rgba(74,96,150,0)");
            g.fillStyle = q;
            g.fillRect(-r * 3, -r * 3, r * 6, r * 6);
            g.restore();
          }
        }
        if (this.rg && this.rg.length) {
          for (const d of this.rg) {
            if (d.t < 0) continue;
            const q = d.t / d.l, r = (1.5 + q * 17) * d.s, x = d.x + cam * (1 - d.s), y = d.y;
            g.lineWidth = Math.max(0.5, 1.1 * d.s * (1 - q * 0.5));
            const cc = dk ? "190,206,236" : "246,250,255", fa = (1 - q) * (0.25 + 0.75 * cl(d.s));
            for (const [a, b, o, m] of [[0.15, 2.99, 0.5, 1], [3.5, 5.9, 0.13, 1], [0.3, 2.84, 0.24, 0.56]]) {
              if (r * m < 0.5) continue;
              g.strokeStyle = `rgba(${cc},${fa * o})`;
              g.beginPath();
              g.ellipse(x, y, r * m, r * m * 0.27, 0, a, b);
              g.stroke();
            }
            if (d.s > 0.5) {
              g.strokeStyle = `rgba(14,22,42,${(1 - q) * 0.42})`;
              g.beginPath();
              g.ellipse(x, y + 0.9 * d.s, r * 0.94, r * 0.25, 0, 0.2, 2.94);
              g.stroke();
              if (q < 0.42 && d.l > 0.68) {
                const u = q / 0.42;
                g.globalAlpha = (1 - u) * 0.6;
                for (let j = -1; j < 2; j++) {
                  const R = (j ? 0.8 : 1.1) * d.s, X = x + j * (2 + u * 5) * d.s, Y = y - (j ? 6 : 9) * d.s * Math.sin(u * 2.9);
                  g.drawImage(SP.f0, X - R, Y - R, R * 2, R * 2);
                }
                g.globalAlpha = 1;
              }
            }
          }
        }
        if (e.d > 0.35 && c.mm < 0.1) for (let i = 0; i < 8; i++) {
          const r = 70 + i % 3 * 46, x = ((i * 137 + T * (9 + i % 4 * 5) * this.dir()) % (w + r * 2) + (w + r * 2)) % (w + r * 2) - r, y = this.hy - 60 + i * 53 % 130;
          g.globalAlpha = (e.d - 0.2) * 1.15;
          g.drawImage(this.du || (this.du = tintC(SP.pf[1], dk ? [96, 86, 74] : [222, 198, 148])), x - r * 1.6, y - r * 0.5, r * 3.2, r);
        }
        g.globalAlpha = 1;
        const fo5 = p.H < 8 && p.H >= 5 && c.mm < 0.1 && c.sn < 0.1;
        if (c.mm > 4.5 || c.w > 7 && c.sn > 0.3 || fo5) {
          const a = fo5 ? 0.42 : c.mm > 4.5 ? cl((c.mm - 4) / 12) * 0.62 : 0.6, v = fo5 ? 5 : c.mm > 4.5 ? 24 : c.w * 17;
          for (let i = 0; i < 11; i++) {
            const s = 0.35 + i % 4 * 0.24, r = (30 + i % 3 * 16) * (0.5 + s), W2 = w + r * 4, x = ((i * 97 + T * v * s * this.dir()) % W2 + W2) % W2 - r * 2, y = this.hy + (this.gy - this.hy) * s + (c.mm > 4.5 ? 0 : 6);
            g.globalAlpha = a * (dk ? 0.5 : 1);
            const wt2 = c.mm > 4.5;
            g.drawImage(SP.pf[i % 3], x - r * (wt2 ? 3 : 2), y - r * (wt2 ? 1.2 : 0.5), r * (wt2 ? 6 : 4), r * (wt2 ? 1.9 : 0.72));
          }
          g.globalAlpha = 1;
        }
        if (e.tb === "day" && p.t >= 27 && e.sun > 0.4) this.heat(g);
      }
      if (this.R.length) {
        const lit = dk ? 0.62 : 1;
        for (let i = 0; i < (QL > 1 ? 1 : 2); i++) {
          const a = cl(0.1 + Math.sqrt(c.mm) * (i ? 0.13 : 0.1), 0, 0.62) * lit * (i ? 0.75 : 1), v = (i ? 620 : 980) * (c.mm < 1 ? 0.7 : 1), o = T * v % 256, q = i ? 0.62 : 1;
          g.save();
          g.globalAlpha = a;
          g.transform(1, 0, this.sl || 0, 1, cam * (i ? 0.7 : 0.4), 0);
          for (let x = -256; x < w + 320; x += 256 * q) for (let y = -256 * q + o * q - 256 * q; y < h; y += 256 * q) g.drawImage(SP.sh[i], x, y, 256 * q, 256 * q);
          g.restore();
        }
        this.rain(g, 0, 0.55, 0.8, dk ? 0.2 : 0.34);
        this.rain(g, 0.55, 0.92, 1.05, dk ? 0.28 : 0.44);
      }
      if (this.F.length) this.snow(g, 0, 0.9);
      if (this.L.length) this.leaves(g, 0, 0.95);
      if (!this.lk || !this.sk) this.still();
      f.save();
      if (c.mm > 0.8) {
        for (const r of P.runs) {
          if (r.ty === "ot" || r.ty === "ft") continue;
          f.globalAlpha = cl(0.04 + c.mm * 0.012, 0, 0.17) * (dk ? 0.6 : 1);
          for (let i = 4; i < r.n; i += 7) {
            if (r.u[i] < 0.2) continue;
            const x = this.X(r.x0 + i), y = this.Y(r.y[i]), q = (5 + n1(T * 7 + i + r.sd) * 5 + Math.min(8, c.mm * 0.4)) * Math.max(1, this.z * 0.7);
            f.drawImage(SP.pf[i % 3], x - q * 1.3, y - q * 1.05, q * 2.6, q * 1.5);
          }
        }
        f.globalAlpha = 1;
      }
      if (this.nb || this.ns || this.ro.length) {
        f.globalAlpha = dk ? 0.86 : 1;
        f.drawImage(this.bd, this.ix, this.iy, IW, IH);
        f.globalAlpha = 1;
        for (const d of this.ro) {
          const r = d.r * k * 0.5 * 1.2, x = this.X(d.x / 2), y = this.Y(d.y / 2);
          f.drawImage(SP.bd[d.k ? 1 : 0], x - r, y - r * 1.3, r * 2, r * 2.8);
        }
      }
      if (p.sn > 0 || c.ac > 0.02) {
        for (const r of P.runs) if (r.cv) f.drawImage(r.cv, this.X(r.px), this.Y(r.py), r.cv.width / r.q * k, r.cv.height / r.q * k);
      }
      if (P.lamp && e.lamp && /night/.test(p.img)) this.torch(f);
      if (P.glass && e.sun > 0.3 && (p.uv == null || p.uv >= 5 || p.t >= 26)) this.glint(f);
      if (e.lamp) this.flash(f);
      this.msk(f);
      f.restore();
      if (this.D.length) {
        f.beginPath();
        for (const d of this.D) if (!d.w) {
          f.moveTo(d.x, d.y);
          f.lineTo(d.x - d.vx * 0.014, d.y - d.vy * 0.014);
        }
        f.lineWidth = 0.7;
        f.lineCap = "round";
        f.strokeStyle = dk ? "rgba(214,226,248,.34)" : "rgba(250,253,255,.42)";
        f.stroke();
        for (const d of this.D) {
          const r = d.w ? d.r * 1.15 : d.r * 0.95;
          f.globalAlpha = d.w ? cl(d.l * 2.4) * (dk ? 0.8 : 1) : cl(d.l * 6) * (dk ? 0.6 : 0.72);
          f.drawImage(SP.f0, d.x - r, d.y - r, r * 2, r * 2);
        }
        f.globalAlpha = 1;
      }
      if (this.K.length) {
        f.globalAlpha = dk ? 0.62 : 0.8;
        for (const d of this.K) {
          const l = cl(d.v * 0.02, 3.2, 15), q = 1.5 * (d.r || 1);
          f.drawImage(SP.dr, d.x - q, d.y - l, q * 2, l + q);
        }
        f.globalAlpha = 1;
      }
      for (const d of this.C) {
        if (!d.sp) d.sp = clump(d.k, e.dk);
        g.save();
        g.globalAlpha = 0.94;
        g.translate(d.x, d.y);
        g.rotate(d.a);
        g.drawImage(d.sp, -d.r * 1.5, -d.r * 1.5, d.r * 3, d.r * 3);
        g.restore();
      }
      if (c.mm > 5 && !zm) {
        const a5 = cl((c.mm - 5) / 10);
        for (let i = 0; i < 9; i++) {
          const r = 26 + i % 3 * 12, x = ((i * 71 + T * (16 + i % 4 * 7) * this.dir()) % (w + r * 4) + (w + r * 4)) % (w + r * 4) - r * 2, y = this.gy + 4 - i % 3 * 7;
          f.globalAlpha = (0.34 + 0.14 * Math.sin(T * 1.7 + i * 2)) * a5 * (dk ? 0.45 : 1);
          f.drawImage(SP.pf[i % 3], x - r * 2, y - r * 0.62, r * 4, r * 1.24);
        }
        f.globalAlpha = 1;
      }
      if (this.R.length) {
        this.near(f);
      }
      if (this.F.length) this.snow(g, 0.9, 9);
      if (p.sn > 0 || p.t < 6) {
        for (const d of this.B) {
          const q = d.l / d.L, r = d.r + d.g * Math.sqrt(q);
          g.globalAlpha = d.o * (1 - q) * Math.min(1, q * 7) * (d.b ? 0.85 : 1);
          g.drawImage(SP.pf[d.k], d.x - r, d.y - r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
      } else for (const d of this.B) {
        const q = d.l / d.L, r = d.r + d.g * Math.sqrt(q);
        f.globalAlpha = d.o * (1 - q) * Math.min(1, q * 7) * (d.b ? 0.85 : 1);
        f.drawImage(SP.pf[d.k], d.x - r, d.y - r, r * 2, r * 2);
      }
      f.globalAlpha = 1;
      if (this.L.length) this.leaves(g, 0.95, 9);
      if (this.Q.length) this.dust(g);
      if (e.sun > 0.25) this.rays(f);
      if (this.fl > 0) {
        const a = Math.pow(this.fl, 3) * 0.42;
        g.fillStyle = `rgba(226,234,255,${a})`;
        g.fillRect(0, 0, w, this.hy);
      }
    }
    msk(f) {
      if (!this.zc) return;
      f.globalCompositeOperation = "destination-out";
      const a = this.zc * 0.94, G = f.createLinearGradient(a, 0, this.zc, 0);
      G.addColorStop(0, "rgba(0,0,0,0)");
      G.addColorStop(1, "rgba(0,0,0,1)");
      f.fillStyle = G;
      f.fillRect(a, 0, this.zc - a, this.h);
      f.fillStyle = "#000";
      f.fillRect(this.zc - 0.5, 0, this.w, this.h);
    }
    still() {
      const f = this.gt, D = this.dp, w = this.w, h = this.h, d = this.e.d;
      f.setTransform(D, 0, 0, D, 0, 0);
      f.clearRect(0, 0, w, h);
      f.save();
      this.light(f);
      this.msk(f);
      f.restore();
      if (d > 0.4 && this.p.mm <= 0) {
        const G = f.createLinearGradient(0, 0, 0, h);
        G.addColorStop(0, `rgba(214,186,130,${(d - 0.4) * 0.16})`);
        G.addColorStop(1, `rgba(214,186,130,${(d - 0.4) * 0.2})`);
        f.fillStyle = G;
        f.fillRect(0, 0, w, h);
      }
      if (this.p.t <= -5) this.frost(f);
      this.sk = 1;
    }
    light(f) {
      const e = this.e, p = this.p, lq = [this.Pk || p.img, e.lamp ? 1 : 0, e.tb, (e.sun || 0).toFixed(2), (e.d || 0).toFixed(1), p.mm > 0 ? 1 : 0, p.sn > 0 ? 1 : 0, p.se, p.H < 12 ? 1 : 0, e.su && e.su.az > 0 ? 1 : 0].join();
      if (!this.lk) this.lk = LI5.get(lq) || null;
      if (!this.lk) {
        const W = AW * 2, H = AH * 2, c = CV(W, H), g = G2(c), s = e.lamp ? -1 : e.su.az > 0 ? 1 : -1, rc = e.lamp ? [255, 212, 150] : e.tb === "gold" ? [255, 196, 128] : [255, 250, 236], ra = e.lamp ? 0.3 : e.tb === "gold" ? 0.78 * e.sun : 0.44 * e.sun, tn = e.lamp ? [[14, 22, 58], e.tb === "dusk" && p.H < 12 ? 0.12 : 0.27] : e.d > 0.4 ? [[206, 170, 104], 0.1 * e.d] : e.tb === "gold" ? [[255, 150, 76], 0.13 * e.sun] : p.mm > 0 ? [[58, 72, 98], 0.1] : p.sn > 0 ? [[120, 146, 190], 0.07] : e.sun > 0.2 ? [[34, 48, 92], 0.15 * e.sun] : null;
        if (tn) {
          const t = CV(W, H), k = G2(t);
          k.drawImage(this.cv, 0, 0);
          k.globalCompositeOperation = "source-in";
          const G = k.createLinearGradient(s < 0 ? 0 : W, 0, s < 0 ? W : 0, 0);
          G.addColorStop(0.2, rgb(tn[0], tn[1] * 0.55));
          G.addColorStop(0.75, rgb(tn[0], tn[1] * 1.25));
          k.fillStyle = G;
          k.fillRect(0, 0, W, H);
          g.drawImage(t, 0, 0);
        }
        if (e.sun > 0.4 && e.tb === "day" && p.se !== "겨울" && this.P && document.querySelector("#app.wide")) {
          const t = CV(W, H), k = G2(t), fy = (this.P.face[1] + this.P.face[2] * 1.5) * 2;
          seed(52);
          k.fillStyle = "rgba(18,28,58,.5)";
          for (let i = 0; i < 150; i++) {
            const x = rr(0, W), y = rr(fy, H * 0.93), v = fb(x * 0.013 + 4, y * 0.011);
            if (v < 0.5) continue;
            const r = rr(5, 15);
            k.beginPath();
            k.ellipse(x, y, r * 1.2, r * 0.7, rr(0, 3), 0, 7);
            k.fill();
          }
          k.globalCompositeOperation = "destination-out";
          k.fillStyle = "#000";
          for (let y = 0; y < AH; y += 2) for (let x = 0; x < AW; x += 2) if (this.P.skin(y * AW + x)) k.fillRect(x * 2 - 5, y * 2 - 5, 14, 14);
          const b = blur(t, 3.4), q = G2(b);
          q.globalCompositeOperation = "destination-in";
          q.drawImage(this.cv, 0, 0);
          g.globalAlpha = 0.36 * e.sun;
          g.drawImage(b, 0, 0);
          g.globalAlpha = 1;
        }
        if (ra > 0.05) {
          const t = CV(W, H), k = G2(t);
          k.drawImage(this.cv, 0, 0);
          k.globalCompositeOperation = "destination-out";
          k.drawImage(this.cv, -s * (e.lamp ? 3.5 : 4.5), e.lamp ? 2 : 4);
          k.globalCompositeOperation = "source-in";
          k.fillStyle = rgb(rc);
          k.fillRect(0, 0, W, H);
          const b = CV(W, H), q = G2(b);
          q.globalAlpha = 0.8;
          q.drawImage(blur(t, e.lamp ? 2 : 4), 0, 0);
          q.globalAlpha = e.lamp ? 0.35 : 0.6;
          q.drawImage(blur(t, e.lamp ? 7 : 12), 0, 0);
          q.globalAlpha = 1;
          if (e.lamp) {
            const fx = (P) => P.face[0] * 2, X = this.P ? fx(this.P) : W / 2, G = q.createLinearGradient(X - s * -1 * W * 0.3, 0, X + s * -1 * W * 0.06, 0);
            q.globalCompositeOperation = "destination-in";
            G.addColorStop(0, "rgba(0,0,0,1)");
            G.addColorStop(1, "rgba(0,0,0,0)");
            q.fillStyle = G;
            q.fillRect(0, 0, W, H);
          }
          q.globalCompositeOperation = "destination-in";
          q.drawImage(this.cv, 0, 0);
          g.globalAlpha = ra;
          g.drawImage(b, 0, 0);
          g.globalAlpha = 1;
        }
        this.lk = LI5.set(lq, c);
      }
      f.drawImage(this.lk, this.ix, this.iy, AW * this.k, AH * this.k);
    }
    sd(x) {
      const a = this.w * 0.56, b = this.w * 0.66;
      return this.card.clientWidth < 520 && this.im.parentNode.offsetWidth < this.w * 0.9 ? x < a ? 1 : x > b ? 0.42 : 1 - (x - a) / (b - a) * 0.58 : 1;
    }
    rain(g, a, b, lw, al) {
      const l = this.len || 30, sl = this.sl || 0, c = this.c.cam, m = cl(this.c.mm / 1.2, 0.55, 1);
      g.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        g.beginPath();
        for (const d of this.R) {
          if (d.s < a || d.s >= b) continue;
          const x = d.x + c * (1 - d.s);
          if (a > 0.9 && this.fc(x, d.y)) continue;
          const t = this.lit(x, d.y) ? 1 : 0;
          if ((this.e.dk ? t : x > this.w * 0.6 ? 0 : 1) !== k) continue;
          const L = l * d.s;
          g.moveTo(x, d.y);
          g.lineTo(x - L * sl, d.y - L);
        }
        g.lineWidth = lw * (a + b > 2 ? 1 : 0.55 + (a + b) / 3) * m;
        g.strokeStyle = k && this.e.dk ? `rgba(255,232,196,${Math.min(0.9, al * 2.5)})` : `rgba(${this.e.dk ? "176,194,228" : "244,249,255"},${k || !this.e.dk ? al * (k ? 1 : 0.62) : al * 0.8})`;
        g.stroke();
      }
    }
    fc(x, y) {
      const F = this.P.face, X = this.X(F[0]), w = F[2] * this.k * 0.62, a = this.Y(F[1]) - 2, b = this.Y(F[1] + F[2] * 1.3);
      return Math.abs(x - X) < w && y > a && y - (this.len || 30) * 1.6 < b;
    }
    near(g) {
      const l = this.len || 30, sl = this.sl || 0, an = Math.atan(sl), c = this.c.cam, dk = this.e.dk, m = cl(this.c.mm / 2.5, 0.25, 1);
      for (const d of this.R) {
        if (d.s < 0.92) continue;
        const x = d.x + c * (1 - d.s), big = d.s > 1.95, u = (d.v - 0.86) / 0.28, L = l * d.s * (big ? 1.5 : 0.75 + u * 0.75), W = big ? d.s * (3.7 + 2.2 * cl((this.c.mm - 6) / 12)) : (1.1 + u * u * 2) * Math.min(1.5, d.s);
        if (this.fc(x, d.y)) continue;
        g.globalAlpha = (big ? (dk ? 0.16 : 0.29) * (1 + 0.7 * cl((this.c.mm - 6) / 12)) : d.s < 1.3 ? (dk ? 0.42 : 0.8) * (1 - u * 0.45) : dk ? 0.2 : 0.36) * m * this.sd(x);
        if (!big && dk && this.lit(x, d.y)) g.globalAlpha = Math.min(1, g.globalAlpha * 1.9);
        g.setTransform(this.dp, 0, 0, this.dp, 0, 0);
        g.translate(x, d.y);
        g.rotate(an * -1);
        g.drawImage(SP.st, -W / 2, -L, W, L);
      }
      g.globalAlpha = 1;
      g.setTransform(this.dp, 0, 0, this.dp, 0, 0);
    }
    snow(g, a, b) {
      const c = this.c.cam, dk = this.e.dk, ws = sst(6, 11, this.c.w), D = this.dp, an = ws > 0.05 ? Math.atan2(128 + 34 * Math.sqrt(this.c.sn), this.c.w * this.dir() * this.gst * (15 + 16 * ws)) : 0;
      for (const d of this.F) {
        if (d.s < a || d.s >= b) continue;
        const x = d.x + c * (1 - d.s), L = (dk ? this.lit(x, d.y) ? 1 : 0.5 : 1) * (this.p.sn > 0 ? 1 : cl(this.c.sn / 1.6));
        let r, s;
        if (d.s > 1.5 && !document.querySelector("#app.wide")) {
          s = SP.f1[d.k];
          r = 5.4 * d.r;
          g.globalAlpha = 0.9 * L * this.sd(x);
        } else if (d.s > 1.5) {
          s = SP.f2;
          r = d.s * 4.6 * d.r;
          g.globalAlpha = 0.46 * L * this.sd(x);
        } else if (d.s > 0.58) {
          s = SP.f1[d.k];
          r = d.s * (3.7 + d.s * 1.1) * d.r;
          g.globalAlpha = 0.95 * L * (a > 0.5 ? this.sd(x) : 1);
        } else {
          s = SP.f0;
          r = d.s * 2.7 * d.r;
          g.globalAlpha = (0.35 + d.s) * L;
        }
        if (a > 0.5 && this.P.face && this.fc(x, d.y)) g.globalAlpha *= 0.28;
        if (ws > 0.05 && d.s > 0.4) {
          const C = Math.cos(an), Q = Math.sin(an), e = 1 + ws * (0.9 + d.s * 0.7);
          g.setTransform(D * C * e, D * Q * e, -D * Q * 0.8, D * C * 0.8, D * x, D * d.y);
          g.drawImage(s, -r, -r, r * 2, r * 2);
          g.setTransform(D, 0, 0, D, 0, 0);
        } else {
          const q = 0.82 + (d.v - 0.75) * 0.5;
          g.drawImage(s, x - r * q, d.y - r / q, r * 2 * q, r * 2 / q);
        }
      }
      g.globalAlpha = 1;
    }
    leaves(g, a, b) {
      const L = SP.lf[this.p.se], c = this.c.cam, D = this.dp, e = this.e;
      for (const d of this.L) {
        if (d.s < a || d.s >= b) continue;
        const s = e.dk ? nk5(L[d.k % L.length]) : L[d.k % L.length], x = d.x + c * (1 - d.s), r = (this.p.se === "봄" ? 5.2 : 9.5) * d.s, ca = Math.cos(d.a), sa = Math.sin(d.a), fy = Math.cos(d.b);
        g.globalAlpha = (d.s > 1.5 ? 0.72 : 0.96) * this.sd(x) * (a > 0.5 && this.fc(x, d.y) ? 0.12 : 1) * (e.dk && this.sc.lm.some((l) => Math.abs(l.x - x) < 34 && Math.abs(l.y - d.y) < 30) ? 0.15 : 1);
        if (this.p.w >= 7 && d.s > 0.55 && !d.gr) {
          const A5 = g.globalAlpha, d5 = this.dir();
          g.globalAlpha = A5 * 0.42;
          g.setTransform(D * 2.1, D * 0.28 * d5, 0, D * 0.62, D * (x - d5 * r * 0.75), D * (d.y - r * 0.14));
          g.drawImage(sm5(s), -r, -r, r * 2, r * 2);
          g.globalAlpha = A5;
        }
        g.setTransform(D * ca, D * sa, -D * sa * fy, D * ca * fy, D * x, D * d.y);
        g.drawImage(s, -r, -r, r * 2, r * 2);
        if (fy < 0) {
          g.globalAlpha *= 0.22;
          g.drawImage(tk(s), -r, -r, r * 2, r * 2);
        }
      }
      g.globalAlpha = 1;
      g.setTransform(D, 0, 0, D, 0, 0);
    }
    dust(g) {
      const d = this.e.d, w = this.w, h = this.h;
      for (const q of this.Q) {
        g.globalAlpha = (q.s > 1.4 ? 0.2 : 0.42) * this.sd(q.x);
        const go = d <= 0.4 && this.e.tb === "gold";
        if (go) g.globalAlpha *= 0.6 + 0.6 * Math.sin(this.tm * 1.3 + q.a * 3);
        g.fillStyle = d > 0.4 ? "#ecd8a8" : go ? "#ffdf9e" : "#eef3f8";
        const r = q.s * (q.s > 1.4 ? 2.6 : 1.3), c5 = d > 0.4 ? this.q51 || (this.q51 = tintC(SP.f0, [236, 216, 168])) : go ? this.q52 || (this.q52 = tintC(SP.f0, [255, 223, 158])) : SP.f0;
        g.drawImage(c5, q.x - r, q.y - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
    }
    lit(x, y) {
      if (!this.e.dk || !this.sc) return 0;
      for (const l of this.sc.lm) {
        if (l.z > 7) continue;
        const v = (y - l.y) / (l.b - l.y);
        if (v > 0 && v < 1.05 && Math.abs(x - this.c.cam * 0.8 - l.x) < (0.1 + v * 1.05) * l.r) return 1;
      }
      return 0;
    }
    shadow(g) {
      const w = this.w, h = this.h;
      if (!this.shw) {
        const e = this.e, P = this.P, go = e.tb === "gold", k = this.k, ax = go ? 1.02 : 0.5, ay = go ? 0.5 : 0.46, t = CV(AW, AH), q = G2(t);
        q.drawImage(this.cv, 0, 0, AW, AH);
        q.globalCompositeOperation = "source-in";
        q.fillStyle = go ? "#2c1f38" : "#101a30";
        q.fillRect(0, 0, AW, AH);
        const mid = P.shoe.length > 1 ? (P.shoe[0][1] + P.shoe[1][0]) / 2 : AW / 2, c = CV(w, h), K = G2(c);
        for (const s of [0, 1]) {
          const a = s ? mid : 0, b = s ? AW : mid, sh = P.shoe[Math.min(s, P.shoe.length - 1)], b0 = sh ? sh[2] : P.gy, at = (r, u) => {
            const H = Math.max(0, b0 - r) * k, m = 1 + H * 12e-4, o2 = (b0 - P.gy) * k * (1 - sst(20, 110, H));
            return [this.pc + (u - AW / 2) * k * m + H * ax, this.gy + o2 - 1.5 + H * ay];
          };
          for (let r = b0; r > 2; r -= 2) {
            const p0 = at(r, a), p1 = at(r, b), n0 = at(r - 2, a);
            if (p0[1] > h + 20) break;
            K.setTransform((p1[0] - p0[0]) / (b - a), 0, (p0[0] - n0[0]) / 2, (p0[1] - n0[1]) / 2, n0[0], n0[1]);
            K.drawImage(t, a, r - 2, b - a, 2, 0, 0, b - a, 2.6);
          }
        }
        K.setTransform(1, 0, 0, 1, 0, 0);
        const o = CV(w, h), O = G2(o), y0 = this.gy, far = go ? 150 : 120;
        for (const [B, A, Z] of [[blur(c, 1.4), [1, 0.75, 0], [0, 0.35, 1]], [blur(c, 4.5), [0, 0.5, 0.6], [0, 0.35, 1]]]) {
          const n = CV(w, h), N = G2(n);
          N.drawImage(B, 0, 0);
          N.globalCompositeOperation = "destination-in";
          const G = N.createLinearGradient(0, y0 - 6, 0, y0 + far * 0.62);
          A.forEach((v, i) => G.addColorStop(Z[i], `rgba(0,0,0,${v})`));
          N.fillStyle = G;
          N.fillRect(0, 0, w, h);
          O.drawImage(n, 0, 0);
        }
        this.shw = o;
      }
      g.globalAlpha = 0.6 * this.e.sun;
      g.drawImage(this.shw, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    heat(G_) {
      const s = this.sc, y0 = Math.round(this.hy - 12), y1 = y0 + 118, hw = this.w, hq = this.dp > 1.4 ? 1.5 : 1;
      let hc = this.hc5;
      if (!hc || hc.width !== Math.round(hw * hq)) {
        hc = this.hc5 = CV(hw * hq, 118 * hq);
      }
      const g = G2(hc);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, hc.width, hc.height);
      g.setTransform(hq, 0, 0, hq, 0, -y0 * hq);
      const T = this.tm, a = cl((this.p.t - 26) / 6), q = s.q, M = s.M, cam = this.c.cam;
      for (let y = y0; y < y1; y += 2) {
        const v = (y - y0) / (y1 - y0), am = Math.sin(v * Math.PI) * 5.6 * a, dx = (Math.sin(y * 0.15 - T * 4.4) + Math.sin(y * 0.07 - T * 2.6 + 1) * 0.7) * am, dy = Math.sin(y * 0.12 - T * 3.8) * am * 1.1;
        g.globalAlpha = 1;
        const sh = y > this.hy ? cam * (1 - (y - this.hy) / (this.gy - this.hy)) : cam * 0.9;
        for (const c of [s.s, s.g, s.m]) if (c !== s.g || y >= this.hy) g.drawImage(c, 0, (y + dy) * q, c.width, 2 * q, -M + dx + sh, y, this.w + M * 2, 2.3);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-in";
      const F_ = g.createLinearGradient(0, y0, 0, y1);
      F_.addColorStop(0, "rgba(0,0,0,0)");
      F_.addColorStop(0.3, "rgba(0,0,0,1)");
      F_.addColorStop(0.6, "rgba(0,0,0,.9)");
      F_.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = F_;
      g.fillRect(0, y0, this.w, 118);
      G_.globalAlpha = 1;
      G_.drawImage(hc, 0, y0, this.w, 118);
      return this.mir(G_, T, a, cam);
    }
    mir(g, T, a, cam) {
      g.save();
      g.globalCompositeOperation = "lighter";
      const x = this.vx + cam, R = this.w * 0.46;
      g.globalAlpha = 0.85 * a;
      g.drawImage(SP.gl, x - R, this.hy + 10 - (15 + Math.sin(T * 2) * 1.5), R * 2, 30 + Math.sin(T * 2) * 3);
      g.restore();
    }
    rays(F) {
      const W3 = Math.ceil(this.w / 3), H3 = Math.ceil(this.h / 3);
      let c = this.ryc;
      if (!c || c.width !== W3 || c.height !== H3) {
        c = this.ryc = CV(W3, H3);
        this.ryt = -9;
      }
      if (Math.abs(this.tm - this.ryt) > 0.11 || this.ryk !== this.lk) {
        this.ryt = this.tm;
        this.ryk = this.lk;
        const f = G2(c);
        f.setTransform(1, 0, 0, 1, 0, 0);
        f.clearRect(0, 0, W3, H3);
        f.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);
        this.ray2(f);
      }
      F.drawImage(c, 0, 0, W3 * 3, H3 * 3);
    }
    ray2(f) {
      const e = this.e, L = e.su.az > 0 ? 1 : -1, x = L > 0 ? this.w + 14 : -14, a = e.sun * (e.tb === "gold" ? 0.13 : 0.13), T = this.tm;
      f.save();
      for (let i = 0; i < 5; i++) {
        const an = (e.tb === "gold" ? 0.32 : 0.72) + i * 0.15 + Math.sin(T * 0.13 + i) * 0.02, l = this.h * 1.15, wd = 0.05 + 0.03 * (i % 3), o = a * 1.5 * (0.6 + 0.4 * Math.sin(T * 0.5 + i * 1.9));
        beam(f, x, -14, -L * Math.cos(an), Math.sin(an), l, l * wd * 7, e.li, o);
      }
      const ho = e.tb === "day" ? cl((this.p.t - 20) / 12) : 0, R = Math.min(360, this.w * (0.62 + ho * 0.3)), sx = L > 0 ? this.w - 10 : 10, sy = e.tb === "gold" ? this.hy * 0.55 : 14;
      f.globalAlpha = (0.08 + 0.16 * ho) * e.sun;
      f.drawImage(tw(), sx - R, sy - R, R * 2, R * 2);
      if (ho > 0.2) {
        f.globalAlpha = 0.9 * ho * e.sun;
        const r = 40 + ho * 26;
        f.drawImage(SP.gl, sx - r, sy - r, r * 2, r * 2);
        star(f, sx, sy, (80 + Math.sin(T * 1.7) * 6) * ho, 0.8 * e.sun);
        [[0.34, 9, 0.16], [0.52, 20, 0.1], [0.63, 6, 0.2], [0.95, 34, 0.07]].forEach(([v, s, o]) => {
          f.globalAlpha = o * ho * e.sun;
          f.drawImage(SP.f2, mix(sx, this.w * 0.5, v * 1.6) - s, mix(sy, this.h * 0.42, v * 1.6) - s, s * 2, s * 2);
        });
      }
      f.restore();
      f.globalAlpha = 1;
    }
    glint(f) {
      const [a, b, c, d] = this.P.glass, k = this.k, T = this.tm % 4.2, w = c - a, q = T / 1.1, pt = [[a + w * 0.24, b + (d - b) * 0.4], [a + w * 0.74, b + (d - b) * 0.4]];
      f.save();
      f.globalCompositeOperation = "lighter";
      if (0) {
        const x = this.X(a - w * 0.2 + w * 1.4 * q / 1.2);
        f.save();
        f.beginPath();
        for (const p of pt) f.ellipse(this.X(p[0]), this.Y(p[1] + 1), w * 0.18 * k, (d - b) * 0.27 * k, 0, 0, 7);
        f.clip();
        const G = f.createLinearGradient(x - 7 * k, 0, x + 7 * k, 0);
        G.addColorStop(0, "rgba(255,255,255,0)");
        G.addColorStop(0.5, "rgba(255,255,255,.75)");
        G.addColorStop(1, "rgba(255,255,255,0)");
        f.fillStyle = G;
        f.fillRect(x - 7 * k, this.Y(b) - 4, 14 * k, (d - b) * k + 8);
        f.restore();
      }
      pt.forEach((p, i) => {
        const t = T - 0.35 - i * 0.3, s = t > 0 && t < 0.8 ? Math.sin(t / 0.8 * Math.PI) : 0.12;
        star(f, this.X(p[0] - w * 0.06), this.Y(p[1] - 1), s * 5.5 * k, s);
      });
      f.restore();
    }
    torch(f) {
      if (this.Pk !== this.p.img) return;
      const [a, b] = this.P.lamp, x = this.X(a), y = this.Y(b), k = this.k, di = -1, fg = cl(0.42 + this.c.mm * 0.05 + this.c.sn * 0.1, 0, 0.95);
      f.save();
      f.globalCompositeOperation = "lighter";
      const s = 0.92 + 0.08 * Math.sin(this.tm * 3);
      beam(f, x, y + 2 * k, di * 0.1, 1, (this.gy - y) * 1.06, this.w * 0.66, [214, 228, 255], 0.2 + fg * 0.16);
      f.globalAlpha = 0.8;
      f.drawImage(SP.gl, x - 17 * k * s, y - 17 * k * s, 34 * k * s, 34 * k * s);
      f.globalAlpha = 0.95;
      f.drawImage(SP.f0, x - 3.4 * k, y - 3.4 * k, 6.8 * k, 6.8 * k);
      f.restore();
    }
    flash(f) {
      const t = this.sw;
      if (t > 0 || t < -2.6 || !/night/.test(this.p.img)) return;
      const T = trim(this.P, this.cv), q = -t / 2.6, k = this.k, x = this.ix + (q * 1.5 - 0.25) * AW * k, a = Math.sin(q * Math.PI);
      if (!T) return;
      f.save();
      f.globalCompositeOperation = "lighter";
      if (!this.tc) this.tc = CV(AW * 2, AH * 2);
      for (const [c, o] of [[T[1], 0.95], [T[0], 1]]) {
        const g = G2(this.tc);
        g.globalCompositeOperation = "copy";
        g.drawImage(c, 0, 0);
        g.globalCompositeOperation = "destination-in";
        const X = (q * 1.5 - 0.25) * AW * 2, G3 = g.createLinearGradient(X - 190, 0, X + 190, 0);
        G3.addColorStop(0, "rgba(0,0,0,0)");
        G3.addColorStop(0.5, "rgba(0,0,0,1)");
        G3.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = G3;
        g.fillRect(0, 0, AW * 2, AH * 2);
        f.globalAlpha = o * a;
        f.drawImage(this.tc, this.ix, this.iy, AW * k, AH * k);
      }
      f.globalAlpha = a * 0.16;
      const G = f.createRadialGradient(x, this.h * 0.7, 0, x, this.h * 0.7, 170);
      G.addColorStop(0, "rgba(255,248,230,1)");
      G.addColorStop(1, "rgba(255,240,210,0)");
      f.fillStyle = G;
      f.fillRect(0, 0, this.w, this.h);
      f.restore();
    }
    sink(f) {
      const c = this.c, s = this.sc, P = this.P, k = this.k, up = 5.4 * cl(c.ac * 1.15) * k, q = 2, dk = this.e.dk;
      for (const o of P.shoe) {
        const x0 = this.X(o[0]) - 5 * k, W = (o[1] - o[0] + 10) * k, yb = this.Y(o[2]) + 2.5, H = up + 7, y0 = yb - H, W2 = Math.ceil(W * q), H2 = Math.ceil(H * q);
        let t = this.sk5 || (this.sk5 = CV(8, 8));
        if (t.width !== W2 || t.height !== H2) {
          t.width = W2;
          t.height = H2;
        }
        const g = G2(t);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = "copy";
        g.globalAlpha = 1;
        const tp = s.top, z = tp.height / this.h;
        g.drawImage(tp, (x0 + s.M) * z, y0 * z, W * z, H * z, 0, 0, W2, H2);
        g.globalCompositeOperation = "source-over";
        const D = this.dp;
        g.drawImage(this.gr.canvas, x0 * D, y0 * D, W * D, H * D, 0, 0, W2, H2);
        g.globalCompositeOperation = "destination-in";
        g.setTransform(q, 0, 0, q, 0, 0);
        g.filter = "none";
        g.beginPath();
        g.moveTo(0, H + 2);
        const top = (x) => {
          const u = x / W * 2 - 1;
          return H - 3 - up * (0.72 + 0.5 * n1(x / k * 0.16 + o[0])) * (1 - Math.pow(Math.abs(u), 5));
        };
        for (let x = 0; x <= W; x += 1) g.lineTo(x, top(x));
        g.lineTo(W, H + 2);
        g.closePath();
        g.fillStyle = "#000";
        g.shadowColor = "#000";
        g.shadowBlur = 3;
        g.fill();
        g.shadowBlur = 0;
        f.drawImage(t, x0, y0, W2 / q, H2 / q);
      }
    }
    frost(f) {
      const a = cl((-4 - this.p.t) / 8);
      if (!this.fz || this.fz.width !== Math.round(this.w) || this.fz.height !== Math.round(this.h)) {
        seed(77);
        const c = this.fz = CV(this.w, this.h), g = G2(c), w = this.w, h = this.h, br = (x, y, an, l, d) => {
          if (d < 0 || l < 2) return;
          const x2 = x + Math.cos(an) * l, y2 = y + Math.sin(an) * l;
          g.strokeStyle = `rgba(255,255,255,${0.12 + d * 0.08})`;
          g.lineWidth = 0.4 + d * 0.2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x2, y2);
          g.stroke();
          for (let i = 1; i < 6; i++) {
            const t = i / 6;
            for (const s of [-1, 1]) br(mix(x, x2, t), mix(y, y2, t), an + s * 1.05, l * 0.34 * (1.15 - t), d - 1);
          }
          br(x2, y2, an + rr(-0.25, 0.25), l * 0.62, d - 1);
        };
        for (let i = 0; i < 92; i++) {
          const t = rn() * rn();
          const [x, y, an] = i % 4 === 0 ? [t * w * 0.8, -2, rr(0.5, 2.6)] : i % 4 === 1 ? [-2, t * h * 0.6, rr(-1, 1)] : i % 4 === 2 ? [t * w * 0.9, h + 2, rr(-2.6, -0.5)] : [-2, h - t * h * 0.5, rr(-1, 1)];
          br(x, y, an, rr(7, 24) * (1.15 - t * 0.7), 3);
        }
        for (const [x, y, r] of [[0, 0, 150], [0, h, 170], [w, h, 90]]) {
          const G = g.createRadialGradient(x, y, 0, x, y, r);
          G.addColorStop(0, "rgba(255,255,255,.42)");
          G.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = G;
          g.fillRect(0, 0, w, h);
        }
      }
      f.globalAlpha = a;
      f.drawImage(this.fz, 0, 0, this.w, this.h);
      f.globalAlpha = 1;
    }
  }
  const rr2 = (a, b) => a + (b - a) * Math.random(), MX = (s) => 2.8 + 3.3 * Math.sqrt(s);
  let TK = /* @__PURE__ */ new Map();
  const tk = (s) => {
    let c = TK.get(s);
    if (!c) {
      c = tintC(s, [60, 30, 10]);
      TK.set(s, c);
    }
    return c;
  };
  const S5 = /* @__PURE__ */ new Map(), sm5 = (s) => {
    let c = S5.get(s);
    if (!c) {
      c = blur(s, 7);
      S5.set(s, c);
    }
    return c;
  }, N5 = /* @__PURE__ */ new Map(), nk5 = (s) => {
    let c = N5.get(s);
    if (!c) {
      c = CV(s.width, s.height);
      const g = G2(c);
      g.drawImage(s, 0, 0);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(14,18,44,.46)";
      g.fillRect(0, 0, s.width, s.height);
      N5.set(s, c);
    }
    return c;
  };
  let TW = null;
  const tw = () => TW || (TW = tintC(SP.gl, [255, 222, 168]));
  const CK = {};
  function clump(k, dk) {
    const y = k + (dk ? "d" : "");
    if (CK[y]) return CK[y];
    seed(40 + k * 7);
    const N = 56, c = CV(N, N), g = G2(c), I = g.createImageData(N, N), L = dk ? [214, 224, 246] : [255, 255, 255], D = dk ? [128, 142, 184] : [206, 217, 235];
    for (let y2 = 0; y2 < N; y2++) for (let x = 0; x < N; x++) {
      const X = (x - N / 2) / N * 2, Y = (y2 - N / 2) / N * 2, an = Math.atan2(Y, X), r = Math.hypot(X, Y), R = 0.6 + 0.24 * (n1(an * 1.3 + k * 9 + 20) - 0.5) * 2, o = (y2 * N + x) * 4;
      if (r > R + 0.05) continue;
      const q = r / R, l = cl(0.55 - Y / R * 0.42 - X / R * 0.12 + (n2(x * 0.3 + k * 8, y2 * 0.3) - 0.5) * 0.5 - (q > 0.8 ? (q - 0.8) * 0.8 : 0));
      for (let z = 0; z < 3; z++) I.data[o + z] = mix(D[z], L[z], l);
      I.data[o + 3] = 255 * cl((R + 0.05 - r) * 14);
    }
    g.putImageData(I, 0, 0);
    return CK[y] = c;
  }
  const RY = /* @__PURE__ */ new Map();
  function beam(g, x, y, dx, dy, l, w, c, o) {
    const k = c.map((v) => v | 0).join();
    let s = RY.get(k);
    if (!s) {
      if (RY.size > 12) RY.clear();
      s = tintC(SP.ray, c);
      RY.set(k, s);
    }
    g.save();
    g.globalAlpha = Math.min(1, o);
    g.translate(x, y);
    g.rotate(Math.atan2(-dx, dy));
    g.drawImage(s, -w / 2, 0, w, l);
    g.restore();
  }
  function star(g, x, y, r, o) {
    if (r < 0.6) return;
    g.save();
    g.translate(x, y);
    g.globalAlpha = Math.min(1, o);
    for (const [a, l] of [[0, 1], [Math.PI / 2, 1], [Math.PI / 4, 0.42], [-Math.PI / 4, 0.42]]) {
      g.save();
      g.rotate(a);
      g.scale(1, 0.055);
      g.drawImage(SP.gl, -r * l * 1.6, -r * l * 1.6, r * l * 3.2, r * l * 3.2);
      g.restore();
    }
    g.drawImage(SP.gl, -r * 0.5, -r * 0.5, r, r);
    g.restore();
  }
  function tick5(t) {
    raf = 0;
    if (hold) return;
    let on = 0, wait = 0;
    const dt = Math.max(1e-3, Math.min(0.05, (t - last) / 1e3 || 0.016)), half = QL > 0 || [...LV].every((e) => e.age > 14 && !(e.hot > 0));
    if (half && t - last < 27) {
      raf = requestAnimationFrame(tick5);
      return;
    }
    const gap = t - last;
    last = t;
    const a = performance.now();
    for (const E of LV) {
      if (!E.card.isConnected || !E.vis || document.hidden || !E.P) continue;
      if (!(t - E.ct < 450)) {
        E.ct = t;
        E.cov = cover(E.card);
      }
      if (E.cov) {
        wait = 1;
        continue;
      }
      on = 1;
      if (E.hot > 0) E.hot -= dt;
      E.step(dt);
      for (const q of E.pf) { if (q.hit) q.hit = q.n = 0; else if (q.on && ++q.n > 30) { q.on = 0; q.e.style.display = "none"; } }
      E.draw();
    }
    if (on) {
      cost = cost * 0.94 + (performance.now() - a) * 0.06;
      if (!WX5.lock && gap < 200) {
        slow = slow * 0.95 + (gap > (half ? 44 : 27) || cost > 11 ? 1 : 0) * 0.05;
        if (++ck > 28 && slow > 0.45 && QL < 3) {
          QL++;
          ck = 0;
          slow = 0;
          for (const E of LV) E.lay();
        }
      }
      raf = requestAnimationFrame(tick5);
    } else if (wait && !wt) {
      wt = setTimeout(() => {
        wt = 0;
        for (const E of LV) E.ct = -1e9;
        kick();
      }, 450);
    }
  }
  let wt = 0;
  function cover(c) {
    const b = c.getBoundingClientRect(), l = Math.max(0, b.left), r = Math.min(innerWidth, b.right), a = Math.max(0, b.top), z = Math.min(innerHeight, b.bottom);
    if (r - l < 4 || z - a < 4) return true;
    return [0.2, 0.5, 0.8].every((q) => {
      const e = document.elementFromPoint((l + r) / 2, a + (z - a) * q);
      return e && !c.contains(e) && !e.contains(c);
    });
  }
  function kick() {
    if (raf || hold || man || RM.matches) return;
    last = performance.now();
    raf = requestAnimationFrame(tick5);
  }
  document.addEventListener("visibilitychange", () => document.hidden || kick());
  addEventListener("pageshow", kick);
  const LO = [];
  function mount(card, v, host) {
    if (!host) {
      host = card.querySelector("wx-5");
      if (!host) {
        host = document.createElement("wx-5");
        host.x5 = v;
        card.prepend(host);
        return host.e5;
      }
    }
    const p = { mm: 0, sn: 0, w: 2, pm: 30, H: 12, t: 10, ...v };
    if (v.wind != null) p.w = v.wind;
    if (v.h != null) p.H = v.h;
    if (v.season) p.se = v.season;
    if (p.sn > 0 && p.t > 1.5) p.mm = Math.max(p.mm, 1.2 + p.sn * 0.6);
    p.mo = p.mo || MON[p.se] || 1;
    p.se = p.se || sea(p.mo, p.t);
    const now = performance.now();
    for (let i = LO.length - 1; i >= 0; i--) if (now - LO[i].t > 1500) LO.splice(i, 1);
    const cw = card.clientWidth, no = [...document.querySelectorAll("wx-5")].indexOf(host), O = [...LV].filter((e) => !e.card.isConnected).concat(LO.map((l) => l.e).reverse()).filter((e) => e.w === cw);
    let E = O.find((e) => e.no === no && e.p.img === p.img) || O.find((e) => e.no === no) || (cw > 260 ? O[0] : 0);
    if (E) {
      const i = LO.findIndex((l) => l.e === E);
      i >= 0 && LO.splice(i, 1);
    } else E = new Eng();
    E.no = no;
    host.e5 = E;
    E.mount(card, host, p);
    return E;
  }
  function sea(mo, t) {
    const s = mo >= 3 && mo < 6 ? "봄" : mo >= 6 && mo < 9 ? "여름" : mo >= 9 && mo < 12 ? "가을" : "겨울";
    if (t >= 22) return "여름";
    if (s === "겨울" && t >= 13) return mo === 12 ? "가을" : "봄";
    return s;
  }
  class W5 extends HTMLElement {
    connectedCallback() {
      const c = this.closest(".lk");
      if (this.closest("[data-cold]") || !c || !c.querySelector(".ph img")) return;
      let v = this.x5;
      if (!v) try {
        v = JSON.parse(this.dataset.x);
      } catch {
        return;
      }
      mount(c, v, this);
    }
    disconnectedCallback() {
      const E = this.e5;
      if (!E || E.host !== this) return;
      LV.delete(E);
      LO.push({ e: E, t: performance.now(), w: E.w });
      if (LO.length > 6) LO.shift();
      window.LKOFF && setTimeout(LKOFF);
    }
  }
  customElements.get("wx-5") || setTimeout(() => customElements.define("wx-5", W5));
  return { mount, sea, LV, hold(v) {
    hold = v ? 1 : 0;
    if (!v) kick();
  }, heat(w) {
    const h = w.querySelector("wx-5");
    if (h && !h.e5 && h.isConnected && h.connectedCallback) {
      h.connectedCallback();
      const E = h.e5;
      if (E && E.P && E.cv && !RM.matches) try {
        E.still();
      } catch {
      }
    }
  }, get q() {
    return QL;
  }, set q(v) {
    QL = v;
    for (const E of LV) E.lay();
  }, get cost() {
    return cost;
  }, lock: 0, hand(on) {
    man = on;
    if (on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!on) kick();
  }, go(s, fps = 30) {
    for (let i = 0; i < Math.round(s * fps); i++) for (const E of LV) if (E.P) E.step(1 / fps);
    for (const E of LV) E.draw();
  } };
})();
