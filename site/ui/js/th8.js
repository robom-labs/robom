(() => {
  const F = /\/cs8\.css/, T = { fff: "--wi", "255, 255, 255": "--wi", "10131c": "--wo", "16, 19, 28": "--wo", ffd166: "--wy", "255, 209, 102": "--wy", "7fe0a0": "--wg", "127, 224, 160": "--wg" }, v = (k, al) => al >= 0.995 ? `var(${k})` : `color-mix(in srgb, var(${k}) ${+(al * 100).toFixed(1)}%, transparent)`, sw = (s) => s.replace(/url\("[^"]*"\)|#(?:fff(?:fff)?|10131c|ffd166|7fe0a0)([0-9a-f]{2})?(?![0-9a-z])|#fff([0-9a-f])(?![0-9a-z])|rgba?\((255, 255, 255|16, 19, 28|255, 209, 102|127, 224, 160)(?:, ([\d.]+))?\)/gi, (m, h2, h1, c, al) => {
    if (m[0] === "u") return m;
    if (c) return v(T[c], al == null ? 1 : +al);
    const h = m.slice(1, /^#(10131c|ffd166|7fe0a0)/i.test(m) ? 7 : 4).toLowerCase();
    return v(T[h], h1 ? parseInt(h1 + h1, 16) / 255 : h2 ? parseInt(h2, 16) / 255 : 1);
  }), go = (o) => {
    for (let i = 0; i < o.cssRules.length; i++) {
      const r = o.cssRules[i];
      if (r.selectorText === void 0 && r.cssRules && r.insertRule) {
        go(r);
        continue;
      }
      if (!r.style) continue;
      const t = r.cssText, n = sw(t);
      if (n !== t) {
        o.deleteRule(i);
        o.insertRule(n, i);
      }
    }
  };
  for (const s of document.styleSheets) if (F.test(s.href || "")) try {
    go(s);
  } catch (e) {
    console.warn("th8", s.href, e.message);
  }
  const M = { white: { sea: "#c5d9e8", w: "#c5d9e8", land: "#f4f3f0", nb: "#e9e7e2", f: "#e5eee2", p: "#dbeadb", r: ["#d3cdc2", "#dcd7cd", "#e6e2da", "#e9e6df", "#ece9e3"], c: Array(5).fill("#d8d3c9"), l: "#dcd8d0", s: "#a9a499", b: "#cdc8be", t: "#11141a", t2: "#4c5260", h: "#fefefe", rt: "#11141a" }, black: { sea: "#07080a", w: "#0b0d11", land: "#131417", nb: "#0e0f11", f: "#15181a", p: "#171d1a", r: ["#8d713f", "#5f4e30", "#3a3327", "#2c2923", "#25231f"], c: Array(5).fill("#0c0d0f"), l: "#26272b", s: "#5b5648", b: "#38352e", t: "#f5f0e6", t2: "#c6bda9", h: "#0b0c0e", rt: "#f5f0e6" }, neon: { sea: "#03060f", w: "#071a33", land: "#0a0e20", nb: "#070a18", f: "#0a1626", p: "#0b2230", r: ["#6a35ff", "#2f6fe0", "#26407f", "#1f2f61", "#19264f"], c: Array(5).fill("#070a18"), l: "#1c2750", s: "#4a5aa0", b: "#2b3a78", t: "#f3f6ff", t2: "#b7c3ec", h: "#070a18", rt: "#f3f6ff" }, track: { sea: "#c6d9dd", w: "#c6d9dd", land: "#fbf4e7", nb: "#f3e8d4", f: "#eaebd3", p: "#dce5c4", r: ["#d98a68", "#e6c3a4", "#ead0b6", "#eedcc6", "#f0e3d0"], c: Array(5).fill("#e0cdb0"), l: "#e3d3b9", s: "#b59a7c", b: "#d2bd9d", t: "#2b1710", t2: "#6b5243", h: "#fffaf0", rt: "#2b1710" } };
  const paint = () => {
    const Q2 = window.RC5 || window.R5C;
    if (!Q2 || !Q2.pal) return;
    const h = S.th;
    for (const k in M) Object.assign(Q2.pal(k), M[k]);
  };
  const Q = window.RC5;
  if (Q && Q.pins) {
    const o0 = Q.pins, set = (g, k, v2) => {
      g[k] = v2;
    }, wr = (g) => new Proxy(g, { get: (t, k) => typeof t[k] === "function" ? t[k].bind(t) : t[k], set: (t, k, v2) => {
      const m = typeof v2 === "string" && /^#fff(?:fff)?([0-9a-f]{2})?$/i.exec(v2);
      set(t, k, m ? Q.pal().rt + (m[1] || "") : v2);
      return true;
    } });
    Q.pins = (o) => {
      const r = o0(o), p = r.paint;
      r.paint = (g) => p(wr(g));
      return r;
    };
  }
  const ap = document.getElementById("app"), rm = () => {
    if (ap.classList.contains("wide")) return;
    for (const b of ap.querySelectorAll(".w7t>b")) {
      const t = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").trim();
      if (b.dataset.w8 !== t) {
        b.dataset.w8 = t;
        b.style.minWidth = t.length > 7 ? "146px" : "72px";
        b.style.textAlign = "center";
      }
    }
    for (const c of ap.querySelectorAll("canvas[data-mvp]:not(.rm8)")) if (c._m && !c.closest(".mv5,#plb,.t5p")) {
      c.classList.add("rm8");
      c._m.cr = true;
      c._m.done = 0;
    }
  };
  new MutationObserver(rm).observe(ap, { childList: true, subtree: true });
  rm();
  setTimeout(() => Object.keys(THT).filter((k) => THT[k].g).flatMap((k) => ["th_" + k, "st_" + k]).forEach((k) => {
    new Image().src = `img/${k}.webp`;
  }), 1500);
  const onT = () => document.getElementById("thp") || document.querySelector('#app [data-a^="th5|"]');
  let t0 = S.th, had = !!onT(), tm;
  const put = (k) => {
    S.th = k;
    save();
    ap.dataset.th = k;
    typeof pal === "function" && pal();
    if (!document.getElementById("thp")) re();
  };
  new MutationObserver(() => {
    const h = !!onT();
    if (h && !had) t0 = S.th;
    had = h;
  }).observe(ap, { childList: true, subtree: true });
  new MutationObserver(() => {
    clearTimeout(tm);
    if (ap.classList.contains("wide") || !onT()) return;
    tm = setTimeout(() => {
      if (!onT()) return;
      if (S.th === t0) {
        document.getElementById("toast").className = "";
        return;
      }
      toast(TH.find((x) => x[0] === S.th)[1] + " 테마로 변경했어요", () => put(t0));
      clearTimeout(tt);
      tt = setTimeout(() => document.getElementById("toast").className = "", 5e3);
    }, 420);
  }).observe(ap, { attributes: true, attributeFilter: ["data-th"] });
  const LV = /* @__PURE__ */ new Map();
  let nq = 0;
  const pl8 = () => window.RC5 ? RC5.pal() : 0, dr = (id, o) => {
    const e = document.getElementById(id);
    if (!e) {
      LV.delete(id);
      return;
    }
    M9.load().then(() => {
      const f = (n) => {
        if (!e.isConnected) return;
        const V = o.v(), P = pl8(), k = 2 ** (V.z - 15);
        M9.draw(e, V, { P, bare: o.bare, box: o.box, mk: { paint: (g) => {
          if (!o.c) return;
          let kc = P.rt;
          const p = o.c.p.map((q) => M9.pj(q[0], q[1])), X = (x) => V.w / 2 + (x - V.x) * k, Y = (y) => V.h / 2 + (y - V.y) * k;
          g.lineJoin = g.lineCap = "round";
          g.beginPath();
          p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(q[0]), Y(q[1])));
          if (o.c.l) g.closePath();
          for (const [c, w] of [[P.h, o.wd * 1.9], [kc = window.MPC && o.c.ty ? MPC(o.c) : P.rt, o.wd]]) {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.stroke();
          }
          g.beginPath();
          g.arc(X(p[0][0]), Y(p[0][1]), o.wd * 1.05, 0, 7);
          g.fillStyle = P.h;
          g.fill();
          g.lineWidth = o.wd * 0.6;
          g.strokeStyle = kc;
          g.stroke();
          const d7 = e.closest(".wm7") && e.closest(".wm7").querySelector(".wm7d");
          if (d7) {
            d7.style.left = X(p[0][0]) + "px";
            d7.style.top = Y(p[0][1]) + "px";
          }
        } } });
        if (n && M9.need(V)) setTimeout(() => f(n - 1), 150);
      };
      f(24);
    });
  }, cv8 = (o, st) => {
    const id = "mp8_" + ++nq;
    LV.set(id, o);
    requestAnimationFrame(() => dr(id, o));
    return `<canvas id="${id}" class="mp8" role="img" aria-label="지도" style="${st}"></canvas>`;
  }, wd8 = (w) => w >= 350 ? Math.max(w, ap.clientWidth || w) : w, os8 = '<span class="os8">© OpenStreetMap</span>', mid = (w, h) => `position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;max-width:none;margin:${-h / 2}px 0 0 ${-w / 2}px`;
  window.MP8 = { os: os8, on: () => !ap.classList.contains("wide") && typeof M9 !== "undefined" && !!window.RC5, c: (c, w0, h, wd) => {
    const w = wd8(w0), big = w0 >= 350;
    return cv8({ c, wd, bare: !big, v: () => {
      const P = c.p.map((q) => M9.pj(q[0], q[1])), X = P.map((q) => q[0]), Y = P.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), m = big ? 88 : Math.min(56, h * 0.36), s = Math.min((w - m) / Math.max(1, x1 - x0), (h - m) / Math.max(1, y1 - y0));
      return { w, h, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(9, Math.min(15.6, 15 + Math.log2(s))) };
    } }, mid(w, h)) + (big ? os8 : "");
  }, j: (p, w0, h, z = 14.1) => {
    const w = wd8(w0);
    return cv8({ box: [[w / 2 - 26, h * 0.42 - 58, w / 2 + 26, h * 0.42 + 4]], v: () => {
      const [x, y] = M9.pj(p[0], p[1]);
      return { w, h, x, y: y + h * 0.08 / 2 ** (z - 15), z };
    } }, mid(w, h)) + `<span style="position:absolute;left:50%;top:42%;transform:translate(-50%,-100%)">${pinS()}</span>` + (w0 >= 350 ? os8 : "");
  }, p: (z) => cv8({ v: () => {
    const J = PJ[z], lo = (500 - J.x[1]) / J.x[0], la = (Math.atan(Math.exp((650 - J.y[1]) / J.y[0])) - Math.PI / 4) * 360 / Math.PI, [x, y] = M9.pj(la, lo);
    return { w: 1e3, h: 1300, x, y, z: 15 + Math.log2(J.x[0] * 360 / M9.U) };
  } }, "display:block;width:1000px;height:1300px;max-width:none") };
  new MutationObserver(() => {
    for (const [id, o] of LV) dr(id, o);
  }).observe(ap, { attributes: true, attributeFilter: ["data-th"] });
  document.addEventListener("scroll", (e) => {
    const v2 = e.target;
    if (v2.classList && v2.classList.contains("mo5v")) v2.closest(".mo5:is(.rt,.one)")?.classList.toggle("sc8", v2.scrollTop > 6);
  }, true);
  window.TH8 = { M, sw, paint };
  paint();
})();
