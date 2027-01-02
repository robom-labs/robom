(() => {
  const E = (i) => document.getElementById(i), ap = E("app"), on10 = () => !document.querySelector("#app.wide"), X = () => window.MX9, Q = () => X().Q.course, RQ = window.RC5, big = () => S.fs === "big";
  const INK = "#1b1230", PINK = "#d6175c", W10 = { sea: "#c3e2f8", w: "#c3e2f8", land: "#f8f8f7", nb: "#eeeff0", f: "#e6f2df", p: "#d5edcb", r: ["#ffe08a", "#fff0bd", "#ffffff", "#ffffff", "#ffffff"], c: ["#e2b848", "#e2cf98", "#d2d6dd", "#dcdfe5", "#e4e6eb"], l: "#c0c4cd", s: "#a9afbb", b: "#c6cad3", t: "#2c313b", t2: "#6b7280", h: "#ffffff", rt: PINK };
  {
    const h = S.th;
    S.th = "poster";
    const P = RQ.pal(), O = { ...P };
    S.th = h;
    let w = null;
    const f = () => {
      const n = !!document.querySelector("#app.wide");
      if (n !== w) {
        w = n;
        Object.assign(P, n ? O : W10);
      }
    };
    f();
    new MutationObserver(f).observe(ap, { attributes: true, attributeFilter: ["class"] });
  }
  const mode = () => {
    const c = cur();
    return c.n === "cmk" ? "mk" : c.n === "rcs" ? "rc" : c.n === "find" && FT.t === "course" ? "c" : "r";
  }, at = () => {
    const p = cur().p;
    return cur().n === "find" && p && p.at != null ? +p.at : null;
  };
  const kc = (v) => v >= 10 ? String(Math.round(v)) : String(+v.toFixed(1)), hyp = Math.hypot;
  const dt = (x) => {
    if (x.nd) return x.nd > 1 || x.pd ? "날짜 미정" : +x.d.slice(5, 7) + "<small>월</small> 미정";
    const d = pd(x.d);
    return `${d.getMonth() + 1}<small>월</small> ${d.getDate()}<small>일</small>`;
  }, nmr = (x) => x.n.replace(/["“”]/g, "").replace(/^(20\d\d년?|제\s*\d+\s*회)\s*/g, "").replace(/^(20\d\d년?|제\s*\d+\s*회)\s*/g, "").replace(/제\s*\d+\s*회\s*/, "").replace(/ ?\((?!토|일)[^)]*\)/, "").trim(), my = (x) => S.races.includes(x.n);
  /** 대회장 자리를 모르는 대회(시청이나 구청 자리에 꽂힌 핀)는 날짜 대신 시군구를 적는다. 대회장을 아는 핀과 같아 보이지 않게(571). */
  const gu = (x) => x.at && !x.px && !(CS8.race(x) || {}).v ? x.c || x.s : "";
  let RK = "", RG = [];
  const race = (o) => {
    const { k, W, H, PD, sel } = o, SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, B = [[0, 0, W, o.top], [0, o.bot, W, H]], G = [], on2 = sel != null ? RACES[sel] : null, zq = Math.round(o.z * 4) / 4, kq = 2 ** (zq - 15), id = [o.key, zq, sel, S.races.length, big()].join();
    if (id !== RK) {
      RK = id;
      RG = [];
      const f = big() ? 1.16 : 1;
      for (const c of o.L.filter((c2) => c2 !== on2 && c2.u9).sort((p, q) => my(q) - my(p) || (p.d < q.d ? -1 : 1))) {
        const g = RG.find((g2) => Math.abs(g2.x - c.u9[0]) * kq < 76 * f && Math.abs(g2.y - c.u9[1]) * kq < 42 * f);
        g ? g.L.push(c) : RG.push({ x: c.u9[0], y: c.u9[1], L: [c] });
      }
    }
    let h = "";
    if (o.me && !S.gps8) {
      const x = SX(o.me.x), y = SY(o.me.y);
      B.push([x - 18, y - 18, x + 18, y + 18]);
    }
    for (const g of [...RG].sort((p, q) => p.y - q.y)) {
      const x = SX(g.x), y = SY(g.y);
      if (x < -40 || x > W + 40 || y < -10 || y > H + 50) continue;
      const c = g.L[0], n = g.L.length;
      let act = a("mxo", RACES.indexOf(c));
      if (n > 1) {
        act = a("mxg", G.length);
        G.push(g);
      }
      h += `<button class="mpr" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${act} aria-label="${n > 1 ? `대회 ${n}개, 가장 빠른 날 ` : esc(nmr(c)) + " "}${dt(c).replace(/<[^>]+>/g, "")}${n < 2 && gu(c) ? ", " + gu(c) : ""}"><b>${g.L.some(my) ? ic("heart", 13, 1) : ""}<span>${n > 1 ? `${n}<small>개</small>` : gu(c) || dt(c)}</span></b></button>`;
      B.push([x - 34, y - 36, x + 34, y + 4]);
    }
    if (on2 && on2.u9) {
      const x = SX(on2.u9[0]), y = SY(on2.u9[1]);
      h += `<span class="mpr on" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><b><span>${gu(on2) || dt(on2)}</span><u class="nofit">${esc(nmr(on2))}</u></b></span>`;
      B.push([x - 104, y - 90, x + 104, y + 6]);
    }
    return { B, G, html: h, paint() {
    } };
  };
  const GP = [["강변", "c8w", ["강변", "호수", "해안"], "#0a62d0"], ["공원", "c8p", ["공원"], "#1a7f37"], ["트랙", "c8t", ["트랙"], "#cf4a00"], ["트레일", "c8m", ["트레일", "둘레길", "언덕"], "#7a4bb8"]], MYC = ["내 코스", "c8v", ["내 코스"], "#1b1230"], gg = (c) => GP.find((g) => g[2].includes(c.ty)) || MYC, gi = (c) => gg(c)[1], col = (c) => gg(c)[3];
  window.MPC = col;
  const DS = [[0, 99, "전체"], [0, 1, "1 이하"], [1, 3, "1~3"], [3, 5, "3~5"], [5, 99, "5 이상"]];
  S.f12 = S.f12 || { k: "", d: 0, w: 1, u: 1 };
  const F = () => S.f12;
  const vn = () => {
    const i = at(), j = CS8.J();
    if (i == null || !j) return null;
    const r = CS8.race(RACES[i]);
    if (!r || !r.v) return null;
    const [x, y] = M9.pj(r.v[0], r.v[1]);
    return { x, y };
  }, BPo = () => {
    if (BP && (BP.pl !== place() || BP.sd !== S.sd)) BP = null;
    const c = cur().n;
    return BP && on10() && at() == null && (c === "find" && FT.t === "course" || c === "crs" || c === "mxfind" && FT.t === "course") ? BP : null;
  }, org = () => at() != null ? vn() : BPo() || X().me();
  let BP = null, TP = null, U9 = null;
  window.BP294 = () => {
    const b = BPo();
    return b ? b.n : "";
  };
  const ft = (v) => v < 0.95 ? Math.max(1, Math.round(v * 10)) * 100 + "m" : v < 10 ? +v.toFixed(1) + "km" : Math.round(v) + "km";
  let RV = null, WC = [], A0 = null, A1 = null, mk0 = "";
  const seg = (u, x, y) => {
    let b = 1e18, X1 = 0, Y1 = 0;
    for (let i = 0; i < u.length - 2; i += 2) {
      const a2 = u[i], e = u[i + 1], dx = u[i + 2] - a2, dy = u[i + 3] - e, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a2) * dx + (y - e) * dy) / l)) : 0, d = (a2 + dx * t - x) ** 2 + (e + dy * t - y) ** 2;
      if (d < b) {
        b = d;
        X1 = a2 + dx * t;
        Y1 = e + dy * t;
      }
    }
    return [Math.sqrt(b), X1, Y1];
  };
  const bx = (u) => {
    const b = [1e12, 1e12, 0, 0];
    for (let i = 0; i < u.length; i += 2) {
      b[0] = Math.min(b[0], u[i]);
      b[1] = Math.min(b[1], u[i + 1]);
      b[2] = Math.max(b[2], u[i]);
      b[3] = Math.max(b[3], u[i + 1]);
    }
    return b;
  };
  const len12 = (p) => {
    let s = 0;
    for (let i = 1; i < p.length; i++) s += hyp((p[i][0] - p[i - 1][0]) * 111.2, (p[i][1] - p[i - 1][1]) * 111.32 * Math.cos(p[i][0] * Math.PI / 180));
    return s;
  };
  const neaq12 = (p) => {
    const rg = window.RG7 && RG7.w() !== "me", k = (p ? [p.x | 0, p.y | 0].join() : "") + rg;
    if (k === mk0 || !RV) return;
    mk0 = k;
    for (const c of RV) {
      let m = null;
      const b0 = c.B, fr = rg || p && hyp(Math.max(b0[0] - p.x, 0, p.x - b0[2]), Math.max(b0[1] - p.y, 0, p.y - b0[3])) > 8 * M9.kmu(37);
      c.ml.forEach((q2, i) => {
        const [d, x, y] = p ? seg(q2.u, p.x, p.y) : [0, q2.u[0], q2.u[1]], v = fr ? -q2.km : d + M9.kmu(37) * (q2.km < 1.5 ? 2 : Math.max(0, 6 - q2.km) * 0.35);
        if (!m || v < m.v) m = { v, i, x, y };
      });
      const q = c.ml[m.i];
      Object.assign(c, { p: q.p, u: q.u, b: q.b, km: +q.km.toFixed(1), cx: m.x, cy: m.y, m5: [m.x, m.y], PL: null, n9: null });
    }
  };
  const un = (a2) => {
    const o = [];
    let x = 0, y = 0;
    for (let i = 0; i < a2.length; i += 2) o.push([(x += a2[i]) / 1e5, (y += a2[i + 1]) / 1e5]);
    return o;
  }, pu = (p) => {
    const u = new Float64Array(p.length * 2);
    p.forEach((q, i) => {
      const [x, y] = M9.pj(q[0], q[1]);
      u[2 * i] = x;
      u[2 * i + 1] = y;
    });
    return u;
  }, kd9 = (n) => /해안길/.test(n) ? "해안" : /호$/.test(n) ? "호수" : "강변", ll9 = (x, y) => [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / M9.U))) * 180 / Math.PI, x / M9.U * 360 - 180];
  let RX = null, RA = [], WS9 = /* @__PURE__ */ new Set();
  const RL = {}, RD = /* @__PURE__ */ new Set();
  const cell9 = (la0, lo0, la1, lo1, o = /* @__PURE__ */ new Set()) => {
    for (let a2 = Math.floor(la0 * 10); a2 <= Math.floor(la1 * 10); a2++) for (let g = Math.floor(lo0 * 10); g <= Math.floor(lo1 * 10); g++) for (const s of RX.g[a2 + "_" + g] || []) o.add(s);
    return o;
  };
  const need9 = () => {
    const o = /* @__PURE__ */ new Set(), add = (n) => {
      const i = RX.s.indexOf(n);
      if (i >= 0) o.add(i);
    }, hm = (c) => c && c.rv && c.st && o.add(c.st - 1), w = window.RG7 ? RG7.w() : "", q = /^(?:sd:|g:)(\S+)/, m = X().me();
    if (!document.querySelector("#app.wide")) {
      if (m) {
        const [a2, g] = ll9(m.x, m.y);
        cell9(a2 - 0.14, g - 0.17, a2 + 0.14, g + 0.17, o);
      }
      add((q.exec(w) || [])[1]);
      add((q.exec(Q().w || "") || [])[1]);
      const v = at() != null && RACES[at()] && X().me && vn();
      if (v) {
        const [a2, g] = ll9(v.x, v.y);
        cell9(a2 - 0.1, g - 0.12, a2 + 0.1, g + 0.12, o);
      }
      (S.cfav || []).forEach((i) => {
        const k = /^(?:rv-|pl-)([^|@]+)/.exec(i);
        k && hm(RA.find((c) => c.i === "rv-" + k[1]));
      });
      for (const k in Plan.d) if (k >= TODAY) {
        for (const x of Plan.d[k]) if (x.crs != null) hm(COURSES[x.crs]);
      }
      const p = cur().p;
      if (cur().n === "crs" && p) hm(COURSES[p.i]);
    } else if (m) {
      const [a2, g] = ll9(m.x, m.y);
      cell9(a2 - 0.14, g - 0.17, a2 + 0.14, g + 0.17, o);
    }
    return [...o];
  };
  const rvIn = async (want) => {
    if (!RX) {
      const j = await fetch("data/rv/ix.json").then((r) => r.json());
      if (!RX) {
        RX = j;
        RA = j.r.map(([id, n, sd, h, sg, a2, g, km]) => {
          n = n || id;
          const k = kd9(n);
          return { i: "rv-" + id, n, rv: 1, st: (h >= 0 ? h : sd[0]) + 1, k, ty: k, c: sg || "", s9: h >= 0 ? j.s[h] : "", sds: new Set(sd.map((i) => j.s[i])), l: false, far: 1, wc: 1, lt: 0, wt: 0, t9: 5, T8: 1, L8: 0, W8: 0, fl: 1, sf: 1, sg: -1, tn: 0, r: null, a: a2, g, k9: km, km: +Math.min(km, 99).toFixed(1), p: [[a2, g], [a2 + 1e-4, g]] };
        });
        RA.forEach((c) => COURSES.push(c));
      }
    }
    const T = (want || need9()).filter((k) => !RD.has(k));
    if (!T.length && RV) return false;
    const G = await Promise.all(T.map((k) => RL[k] || (RL[k] = fetch("data/rv/" + k + ".json").then((r) => r.json()).catch((e) => {
      delete RL[k];
      return null;
    }))));
    let nw = 0;
    T.forEach((k, q) => {
      const j = G[q];
      if (!j || RD.has(k)) return;
      RD.add(k);
      nw = 1;
      (j.p || []).forEach(([i, L]) => {
        if (!RA[i].P0) RA[i].P0 = L;
      });
      (j.s || []).forEach(([i, L]) => {
        const c = RA[i];
        if (!c.sm) c.sm = L.map((a2) => pu(un(a2)));
      });
      un(j.w).forEach((p) => {
        const s = p.join();
        if (!WS9.has(s)) {
          WS9.add(s);
          WC.push(M9.pj(p[0], p[1]));
        }
      });
      for (const [i, L] of j.r) {
        const c = RA[i];
        if (!c.st) continue;
        delete c.st;
        c.ml = L.map((a2) => {
          const p = un(a2), u = pu(p);
          return { p, u, b: bx(u), km: len12(p) };
        });
        c.B = c.ml.reduce((b, q2) => [Math.min(b[0], q2.b[0]), Math.min(b[1], q2.b[1]), Math.max(b[2], q2.b[2]), Math.max(b[3], q2.b[3])], [1e12, 1e12, 0, 0]);
        const e0 = c.ml[0].p;
        c.l = c.ml.length === 1 && Math.hypot((e0[0][0] - e0.at(-1)[0]) * 111, (e0[0][1] - e0.at(-1)[1]) * 89) < 0.05;
        delete c.k9;
      }
    });
    if (G.some((j) => !j)) lat9();
    else lat9.n = 0;
    if (!nw && RV) return false;
    RV = RA.filter((c) => !c.st);
    RV.forEach((c) => c.w12 = null);
    mk0 = "";
    neaq12(X().me());
    const u5 = M9.kmu(37.5), cv = (c) => {
      if (!/강변|하천/.test(c.k) && c.ty !== "강변") return false;
      const u = c.u, n = u.length / 2, st = Math.max(1, Math.floor(n / 24));
      let a2 = 0, t = 0;
      for (let i = 0; i < n; i += st) {
        t++;
        const x = u[2 * i], y = u[2 * i + 1], r = 0.16 * u5;
        if (RV.some((q) => x > q.B[0] - r && x < q.B[2] + r && y > q.B[1] - r && y < q.B[3] + r && q.ml.some((m) => x > m.b[0] - r && x < m.b[2] + r && y > m.b[1] - r && y < m.b[3] + r && seg(m.u, x, y)[0] < r))) a2++;
      }
      return a2 / t >= 0.6 || RV.some((q) => c.n === q.n && c.cx > q.B[0] - 6 * 0.16 * u5 && c.cx < q.B[2] + 6 * 0.16 * u5 && c.cy > q.B[1] - 6 * 0.16 * u5 && c.cy < q.B[3] + 6 * 0.16 * u5) || RV.some((q) => a2 > 0 && c.n.replace(/^\S+ (?=\S+천)/, "").startsWith(q.n.slice(0, 3)));
    };
    (A0 || M9.cl).forEach((c) => {
      if (c.ty === "강변" && /공원$/.test(c.n) && !/강|천변|수변|하천/.test(c.n)) {
        c.ty = "공원";
        c.k = "공원";
      }
    });
    A0 = A0 || M9.cl.slice();
    const yet = RA.filter((q) => q.st), pc9 = (c) => (c.ty === "강변" || /강변|하천/.test(c.k)) && yet.some((q) => (q.sds.has(c.s9) || q.s9 === c.s9) && c.n.replace(/^\S+ (?=\S+천)/, "").startsWith(q.n.slice(0, 3)));
    {
      const N = {};
      RV.forEach((c) => (c.P0 || []).forEach((q) => {
        if (!q[0]) (N[q[1].replace(/\s/g, "")] = N[q[1].replace(/\s/g, "")] || []).push(q);
      }));
      const nr = (c, q) => Math.hypot(q[2] / 1e5 - c.a, q[3] / 1e5 - c.g) < 0.03, O2 = M9.O2 = M9.O2 || [], up2 = (c) => {
        const t = c.n.replace(/\s/g, "");
        return O2.some((o) => o[0] === t && o[1] !== c && Math.hypot(o[1].a - c.a, o[1].g - c.g) < 0.03);
      };
      for (const c of A0) {
        const t = c.n.replace(/\s/g, "");
        if (!N[t] || !c.l || !/^(공원|호수)$/.test(c.ty) || /한강(?!신도시|중앙)|강변|강공원|샛강|천공원|천변|하천|수변|습지|유원지/.test(t) || c.jn || cv(c) || pc9(c)) continue;
        const m = new Set(N[t].filter((q) => nr(c, q)));
        if (m.size) {
          O2.push([t, c]);
          N[t] = N[t].filter((q) => !m.has(q));
          for (const r of RV) if (r.P0 && r.P0.some((q) => m.has(q))) r.P0 = r.P0.filter((q) => !m.has(q));
        }
      }
      A1 = [...RV, ...A0.filter((c) => !up2(c) && !c.jn && !cv(c) && !pc9(c) && !(N[c.n.replace(/\s/g, "")] || []).some((q) => Math.hypot(q[2] / 1e5 - c.a, q[3] / 1e5 - c.g) < 0.03))];
    }
    sw();
    return true;
  }, lat9 = () => {
    clearTimeout(lat9.t);
    lat9.t = setTimeout(() => rvIn().then((y) => {
      if (y) aft9();
    }).catch(lat9), Math.min(3e4, 2500 * 2 ** (lat9.n = (lat9.n || 0) + 1)));
  }, sw = () => {
    if (!A0) return;
    const L = M9.cl, N = on10() ? A1 : A0;
    if (sw.n === N && L.length === N.length && L[0] === N[0]) return;
    sw.n = N;
    const my2 = L.filter((c) => c.my);
    L.length = 0;
    for (const c of N) L.push(c);
    D12 = "";
    C = null;
  };
  {
    const o = M9.courses;
    let w = Promise.resolve();
    M9.courses = () => o().then(async (L) => {
      if (L.length) {
        if (on10() && !RV && !A0) {
          A0 = L.slice();
          A1 = A0.filter((c) => c.ty !== "강변");
          sw();
          aft9();
        }
        w = w.then(() => rvIn()).then((y) => {
          if (y) aft9();
        }).catch((e) => {
          console.warn("강", e);
          RV = RV || [];
          lat9();
        });
        await w;
      }
      sw();
      return M9.cl || L;
    });
    new MutationObserver(sw).observe(ap, { attributes: true, attributeFilter: ["class", "data-th"] });
  }
  let ref = null, D12 = "", NL = [], MV = 0;
  const mv5 = () => !!(MV && !Q().w), drag = () => {
    if (!on10() || mode() !== "c" || at() != null || !C) return;
    clearTimeout(drag.t);
    drag.t = setTimeout(() => {
      if (!E("mxv") || mode() !== "c" || cur().n !== "find") return;
      const c0 = C.pk || C.i > 0 && C.L[C.i];
      MV = 1;
      Q().w = null;
      ref = ctr();
      D12 = "";
      C = { L: build(), i: 0, w: wk(), k: D12, lk: 0, v: null };
      C.k = D12;
      if (c0 && ins9(pt9(c0, org()))) {
        kp9(c0);
        C.pk = c0;
      }
      X().cnt();
    }, 420);
  };
  const mine12 = () => S.cmy.map((o) => COURSES.find((c) => c.i === o.id)).filter(Boolean), okd = (c) => {
    const d = DS[F().d];
    if (!F().d || F().k === "강변" || F().k === "트레일" || !/공원|트랙/.test(c.ty)) return true;
    const v = c.l ? c.km : c.km * 2;
    return v > d[0] - (d[0] ? 0 : 1) && v <= d[1];
  }, okk = (c) => !F().k || gg(c)[0] === F().k;
  const src = () => at() != null && Q().only && (document.querySelector("#app.wide") ? Q().only : Q().only = CS8.nearR(+at())) || [...M9.cl || [], ...mine12()];
  const pt9 = (c, p) => {
    if (c.u9) return c.u9;
    if (c.rv) {
      if (!p || !c.ml) return M9.pj(c.a, c.g);
      const s2 = nr9(c, p);
      return [s2[1], s2[2]];
    }
    const u = M9.cu(c).u, n = u.length;
    if (c.my || !p) return [u[0], u[1]];
    if (!c.l && /트레일|둘레길|언덕/.test(c.ty)) return hyp(u[0] - p.x, u[1] - p.y) <= hyp(u[n - 2] - p.x, u[n - 1] - p.y) ? [u[0], u[1]] : [u[n - 2], u[n - 1]];
    const s = seg(c.l ? [...u, u[0], u[1]] : u, p.x, p.y);
    return [s[1], s[2]];
  }, dkm = (c, p) => {
    const q = pt9(c, p);
    return window.RG7 ? RG7.dis(ll9(p.x, p.y), ll9(q[0], q[1])) : hyp(q[0] - p.x, q[1] - p.y) / uk(p.y);
  };
  const kp9 = (c0) => {
    if (!c0) return;
    let j = C.L.indexOf(c0);
    if (j < 0) {
      C.L = [c0, ...C.L];
      j = 0;
    }
    C.i = j;
    C.pk = c0;
  }, aft9 = () => {
    const c0 = C && (C.pk || C.i > 0 && C.L[C.i]);
    if (!E("mxv") || mode() !== "c") return;
    sw();
    D12 = "";
    C = { L: build(), i: 0, w: wk(), k: D12, lk: 0, v: null };
    C.k = D12;
    kp9(c0);
    X().cnt();
    X().ask();
  };
  const see9 = (x0, y0, x1, y1) => {
    if (!RX || see9.b || document.querySelector("#app.wide")) return;
    const [a1, g0] = ll9(x0, y0), [a0, g1] = ll9(x1, y1), T = [...cell9(a0, g0, a1, g1)].filter((k) => !RD.has(k));
    if (!T.length || see9.t && performance.now() - see9.t < 4e3) return;
    see9.b = 1;
    rvIn(T).then((y) => {
      see9.b = 0;
      see9.t = y ? 0 : performance.now();
      if (y) aft9();
    }).catch(() => {
      see9.b = 0;
      see9.t = performance.now();
    });
  };
  const rsd = (c) => {
    if (c.sds) return c.sds;
    const A2 = rsd.a || (rsd.a = (M9.cl || []).filter((q) => !q.rv && !q.my && q.s9 && q.cx).map((q) => [q.cx, q.cy, q.s9]));
    if (!A2.length) return new Set(c.s9 ? [c.s9] : []);
    const N = {}, st = 1.5 * M9.kmu(36.5);
    let all = 0;
    for (const q of c.ml) {
      const u = q.u;
      let lx = 1e18, ly = 0;
      for (let i = 0; i < u.length; i += 2) {
        if (lx < 1e17 && hyp(u[i] - lx, u[i + 1] - ly) < st) continue;
        lx = u[i];
        ly = u[i + 1];
        let b = 1e30, s = "";
        for (const a2 of A2) {
          const d = (a2[0] - lx) ** 2 + (a2[1] - ly) ** 2;
          if (d < b) b = d, s = a2[2];
        }
        N[s] = (N[s] || 0) + 1;
        all++;
      }
    }
    c.sds = new Set(Object.keys(N).filter((k) => N[k] >= 2 || N[k] > all / 3));
    if (c.s9) c.sds.add(c.s9);
    return c.sds;
  };
  const pre7 = () => {
    const L = RV || [];
    let i = 0;
    const f = () => {
      const t = performance.now();
      while (i < L.length && performance.now() - t < 6) rsd(L[i++]);
      if (i < L.length) setTimeout(f, 24);
    };
    if (L.length && (M9.cl || []).length > 500 && !pre7.d) {
      pre7.d = 1;
      setTimeout(f, 900);
    }
  };
  const PM = /* @__PURE__ */ new Map(), uk = (y) => M9.kmu(ll9(0, y)[0]), dg9 = (x, y) => {
    const b = M9.bs, D = M9.dd;
    if (!b || !D) return null;
    let m = 1e18, o = null;
    const X2 = (x - b.ox) / b.k, Y = (y - b.oy) / b.k;
    for (const d of D) {
      const e = (d[2] - X2) ** 2 + (d[3] - Y) ** 2;
      if (e < m) m = e, o = d;
    }
    const g = Object.keys(b.j.x)[o[1]] || "";
    return { n: o[0].split(",").pop(), g, s9: g.split(" ")[0], c: g.split(" ").slice(1).join(" "), km: Math.sqrt(m) * b.k / uk(y) };
  }, mkP = (c, k, n, la, lo, id, st) => {
    let q = PM.get(id);
    if (!q) {
      q = { i: id, R: c, far: 1, wc: 1, lt: 0, wt: 0, t9: 0, l: false, km: 0, r: null, sg: -1, sf: 0, tn: 0, T8: 0, L8: 0, W8: 0 };
      PM.set(id, q);
      COURSES.push(q);
    }
    const u9 = M9.pj(la, lo);
    return Object.assign(q, { pl: k + 1, k: c.k, ty: c.ty, n: k ? c.n : n, lb: k ? n + " 쪽" : "", a: la, g: lo, p: [[la, lo], [la + 1e-5, lo]], u: new Float64Array([...u9, u9[0], u9[1] - 1]), b: [u9[0] - 1, u9[1] - 1, u9[0] + 1, u9[1] + 1], cx: u9[0], cy: u9[1], u9, st9: st || null, w12: null, PL: null, n9: null, rg: null });
  }, pls = (c) => c.P || (c.P = (c.P0 || []).map(([k, n, a2, g, sa, sg]) => mkP(c, k, n, a2 / 1e5, g / 1e5, "pl-" + c.i.slice(3) + "|" + n, sa ? M9.pj(sa / 1e5, sg / 1e5) : null))), gu9 = (t) => (t || "").replace(/^(\S+시)(\S+구)$/, "$1 $2"), rg9 = (c) => {
    if (!c.pl) return [c.s9, gu9(c.c)];
    if (!c.rg) {
      const d = dg9(...c.u9);
      if (!d) return [c.R.s9, c.R.c];
      c.rg = [d.s9, gu9(d.c)];
    }
    return c.rg;
  }, nr9 = (c, p) => {
    let m = 1e18, x = 0, y = 0;
    for (const q of c.ml) {
      const b = q.b;
      if (hyp(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.y, 0, p.y - b[3])) >= m) continue;
      const s = seg(q.u, p.x, p.y);
      if (s[0] < m) [m, x, y] = s;
    }
    return [m, x, y];
  }, ent = (c, p) => {
    if (!p) return pls(c)[0] || c;
    const [m, x, y] = nr9(c, p), K = uk(p.y), L = pls(c);
    let b = null, bd = 1e18, z = null, zd = 1e18;
    for (const q2 of L) {
      const d = hyp(q2.u9[0] - p.x, q2.u9[1] - p.y);
      if (d < bd) bd = d, b = q2;
      if (q2.pl === 1 && d < zd) zd = d, z = q2;
    }
    if (z && zd < m + (p.t ? 0.35 : 1.5) * K) return z;
    if (b && bd < m + 0.25 * K) return b;
    let t = null, td = 0.5 * K;
    for (const q2 of L) {
      if (q2.pl !== 2 && q2.pl !== 4) continue;
      const o = q2.st9 || q2.u9, d = hyp(o[0] - x, o[1] - y);
      if (d < td) td = d, t = q2;
    }
    const g = t ? 0 : dg9(x, y), [la, lo] = ll9(x, y), q = mkP(c, t ? t.pl - 1 : 2, t ? t.lb.slice(0, -2) : g ? g.n : "", la, lo, "pl-" + c.i.slice(3) + (p.t ? "@t@" : "@"));
    if (!t && !g) q.lb = "";
    return q;
  }, fid = (c) => /@$/.test(c.i) ? `${c.i.replace("@t@", "@")}${c.a.toFixed(5)},${c.g.toFixed(5)},${c.pl - 1},${c.lb.replace(/ 쪽$/, "")}` : c.i, fv = (c) => S.cfav.includes(fid(c)), pg9 = (id) => {
    if (PM.has(id)) return PM.get(id);
    const m = /^pl-([^|@]+)([|@])(.*)$/.exec(id), c = m && RA.find((z) => z.i === "rv-" + m[1]);
    if (!c || c.st) return null;
    pls(c);
    if (PM.has(id)) return PM.get(id);
    if (m[2] !== "@" || !m[3]) return null;
    const [a2, g, k, ...n] = m[3].split(",");
    return mkP(c, +k, n.join(","), +a2, +g, id);
  }, pn9 = (n) => {
    const t = n.replace(/\s/g, "");
    for (const c of RV || []) for (const q of c.P0 || []) if (!q[0] && q[1].replace(/\s/g, "") === t) {
      pls(c);
      return c.P.find((z) => z.n === q[1]);
    }
    return null;
  }, ttl = (c) => nm(c), sb9 = (c) => {
    if (c.pl) return c.pl === 1 ? c.R.n : c.lb;
    const l = lap(c);
    return l ? `${l[0]} ${l[1]}km` : "";
  }, inf = (c) => {
    const s = sb9(c), w = whr(c);
    return [s, w].filter(Boolean);
  }, ih = (c) => {
    const s = sb9(c), w = whr(c);
    return `${s ? `<span>${esc(s)}${w ? "," : ""}</span>` : ""}${w ? `${s ? " " : ""}<b>${esc(w)}</b>` : ""}`;
  };
  const all9 = (c, p = org()) => {
    const L = pls(c).slice();
    if (!p) return L;
    const e = ent(c, p);
    if (!L.includes(e) && hyp(e.u9[0] - p.x, e.u9[1] - p.y) < 20 * uk(p.y)) {
      const j = L.findIndex((q) => q.lb === e.lb);
      if (j >= 0) L.splice(j, 1);
      L.push(e);
    }
    return L.map((q) => [hyp(q.u9[0] - p.x, q.u9[1] - p.y), q]).sort((a2, b) => a2[0] - b[0]).map((z) => z[1]);
  };
  // 구를 고르면 그 구만(496: PC와 같은 자). 자료에 「수원시」처럼 구가 없거나 새 이름인 곳, 내 코스는 지도 자리로 구를 찾는다
  const inGu = (c, sd, gu) => {
    const np = (t) => (t || "").replace(/\s/g, "");
    gu = np(gu);
    if (c.gk9 === void 0) {
      const X9 = inGu.k || (inGu.k = new Set(Object.keys(M9.bs.j.x).map(np)));
      if (!c.my && X9.has(np(c.s9 + c.c))) c.gk9 = np(c.c);
      else {
        const u = M9.cu(c).u, m = 2 * Math.floor(u.length / 4), d = dg9(u[m], u[m + 1]) || dg9(u[0], u[1]);
        c.gk9 = d && (c.my || d.s9 === c.s9) ? np(d.c) : "";
        if (c.my && d) c.gs9 = d.s9;
      }
    }
    return (c.my ? c.gs9 : c.s9) === sd && (c.gk9 ? c.gk9 === gu : !!c.c && gu.startsWith(np(c.c)));
  };
  const list = () => {
    const p = ref || org();
    pre7();
    neaq12(ref || BPo() || X().me());
    const k = [p ? [p.x | 0, p.y | 0] : "", F().k, F().d, at(), (M9.cl || []).length, S.cmy.length, Object.keys(S.cbad || {}), window.RG7 ? RG7.w() : ""].join();
    if (k === D12) return NL;
    D12 = k;
    const rw = at() == null && window.RG7 && !mv5() ? RG7.w() : "me", rs = rw.startsWith("sd:") ? rw.slice(3) : rw.startsWith("g:") ? rw.slice(2).split(" ")[0] : "", np = (t) => (t || "").replace(/\s/g, ""), rg = rw.startsWith("g:") ? np(rw.slice(2 + rs.length)) : "", inG = (c) => !rg || c.rv || inGu(c, rs, rg), L = src().filter((c) => okk(c) && okd(c) && (!rs || c.my || c.s9 === rs || c.rv && rsd(c).has(rs)) && inG(c));
    if (!p) return NL = L.map((c) => c.rv ? ent(c) : c);
    const u5 = M9.kmu(37.5), q = L.map((c) => {
      const b = c.B || M9.cu(c).b;
      return [hyp(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.y, 0, p.y - b[3])) / u5, c];
    });
    q.sort((x, y) => x[0] - y[0]);
    q.forEach((z, i) => {
      if (z[1].rv) {
        const e = ent(z[1], p);
        if (e.pl) z[1] = e;
      }
      if (i < 200) z[0] = dkm(z[1], p);
    });
    if (rg) for (let i = q.length; i--; ) if (q[i][1].rv || q[i][1].pl && np(rg9(q[i][1])[1]) !== rg) q.splice(i, 1);
    q.sort((x, y) => x[0] - y[0]);
    {
      const H = /* @__PURE__ */ new Map(), tk = (c) => (H.get(nm(c)) || []).some((o) => c.pl === 1 || o.pl === 1 || (o.lb || "") === (c.lb || ""));
      for (let i = 0; i < q.length && i < 200; i++) {
        const z = q[i];
        let c = z[1];
        if (c.pl && tk(c)) {
          const e = pls(c.R).filter((o) => !tk(o)).map((o) => [dkm(o, p), o]).sort((x, y) => x[0] - y[0])[0];
          if (!e || e[0] > z[0] + 15) {
            z[1] = null;
            continue;
          }
          z[0] = e[0];
          c = z[1] = e[1];
        }
        const n = nm(c);
        H.has(n) ? H.get(n).push(c) : H.set(n, [c]);
      }
      for (let i = q.length; i--; ) if (!q[i][1]) q.splice(i, 1);
    }
    q.sort((x, y) => x[0] - y[0]);
    if (rs) {
      q.forEach((z) => {
        if (z[1].pl) z[0] -= Math.min(K9(z[1].R), 20) * 0.7;
      });
      q.sort((x, y) => x[0] - y[0]);
    }
    q.forEach((z, i) => z[1].o12 = i);
    return NL = q.map((z) => z[1]);
  };
  let ls9 = ["", null];
  const lst = () => {
    if (!ref || at() != null || window.RG7 && RG7.w() !== "me") return list();
    const p = org();
    list();
    const k = [p ? [p.x | 0, p.y | 0] : "", D12].join();
    if (ls9[0] !== k) {
      const r = ref;
      ref = null;
      D12 = "";
      ls9 = [k, list().slice()];
      ref = r;
      D12 = "";
      list();
    }
    return ls9[1];
  };
  const far = (c) => {
    const p = org();
    return p ? dkm(c, p) : 0;
  }, whr = (c) => !M9.bs ? "" : BPo() ? `여기서 ${ft(far(c))}` : at() == null && (place() === "서울" || window.RG7 && RG7.w() !== "me") ? rg9(c).filter((v, i) => v && (i || v !== "서울")).join(" ") : at() == null && S.gps8 ? `${place()}에서 ${ft(far(c))}` : `${at() != null ? big() ? "대회장" : "대회장에서" : "여기서"} ${ft(far(c))}`;
  const NK = () => {
    const J = CS8.J();
    return J ? NK.s || (NK.s = new Set(J.nk || [])) : 0;
  }, lap = (c) => c.pl || c.rv || !c.km || !c.my && (!NK() || NK().has(c.i)) ? null : c.my ? [c.l ? "한 바퀴" : "전체", kc(c.km)] : /공원|호수|트랙/.test(c.ty) ? c.l ? ["한 바퀴", kc(c.km)] : c.nw ? ["전체", kc(c.km)] : null : /트레일|둘레길|언덕/.test(c.ty) ? [c.l ? "한 바퀴" : "전체", kc(c.km)] : null;
  let C = null, seed = null, tapT = 0, tapL = 0;
  const ctr = () => {
    const b = X().ub();
    return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
  };
  const wk = () => [at(), place(), S.sd, plg(), Q().w || "v"].join("|");
  const refW = () => {
    const w = Q().w, p = X().me();
    if (at() != null || !w || /^(r5|r10|gu|all)$/.test(w)) return null;
    const b = X().bb(w);
    return p && p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3] ? null : { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
  };
  const build = () => {
    let L = list().slice(0, 40);
    if (seed) {
      L = [seed, ...L.filter((c) => c !== seed)];
      seed = null;
    }
    return L;
  };
  const shp = (c, w = 76) => {
    const G = c.rv ? c.ml.map((q) => q.u) : [M9.cu(c).u], b = c.B || c.b, p = 13, k = (w - 2 * p) / Math.max(30, b[2] - b[0], b[3] - b[1]), d = G.map((u) => {
      const st = Math.max(1, Math.floor(u.length / 2 / 80)), o = [], P = (i) => ((u[i] - (b[0] + b[2]) / 2) * k + w / 2).toFixed(1) + " " + ((u[i + 1] - (b[1] + b[3]) / 2) * k + w / 2).toFixed(1);
      for (let i = 0; i < u.length; i += 2 * st) o.push(P(i));
      o.push(P(u.length - 2));
      return `M${o.join("L")}${c.l ? "Z" : ""}`;
    }).join("");
    return `<svg viewBox="0 0 ${w} ${w}" aria-hidden="true"><path d="${d}" stroke="#fff" stroke-width="${c.rv ? 5 : 8}"/><path d="${d}" stroke="${col(c)}" stroke-width="${c.rv ? 2.6 : 4}"/></svg>`;
  };
  // 글 너비: 같은 글은 한 번만 잰다(565). 글꼴이 늦게 오면 다시
  let cx = null, TW = new Map(), FM = {};
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => TW.clear());
  const tw = (t, z) => {
    const th = ap.dataset.th || "", k = th + z + t;
    if (TW.has(k)) return TW.get(k);
    cx = cx || document.createElement("canvas").getContext("2d");
    cx.font = `900 ${z}px ${FM[th] = FM[th] || getComputedStyle(ap).getPropertyValue("--disp") || '"Noto Sans KR"'},"Noto Sans KR"`;
    const w = cx.measureText(t).width;
    TW.set(k, w);
    return w;
  };
  // 줄마다 화면 너비를 다시 재지 않는다(565): 창 크기가 그대로면 같은 값
  let CW = 0, CK = "";
  const cw = () => { const k = innerWidth + "|" + innerHeight + ap.className; if (k !== CK || !(CW > 0)) { CK = k; CW = Math.min(372, ap.clientWidth - 38); } return CW; }, nm = (c) => c.n.replace(/ 구간$/, "").replace(/\s*~\s*/g, " ~ ");
  const NV7 = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M20.600 3.400a1 1 0 0 0-1.060-.230L3.660 9.200c-.900.340-.860 1.630.060 1.910l6.400 1.970 1.970 6.400c.280.920 1.570.960 1.910.060l6.830-15.080a1 1 0 0 0-.230-1.060z"/></svg>';
  const near7 = (c) => {
    const q = pt9(c, org());
    return ll9(q[0], q[1]);
  };
  const nvu = (la, lo, t, km) => `https://map.naver.com/p/directions/-/${lo.toFixed(6)},${la.toFixed(6)},${encodeURIComponent(t.replace(/\u00a0/g, " ").replace(/[,/]/g, " "))}/-/${km > 4 ? "transit" : "walk"}`, nav7 = (c) => {
    const [la, lo] = near7(c);
    return nvu(la, lo, nm(c) + (c.lb ? " " + c.lb : ""), far(c));
  };
  const nmAt = (la, lo, JP = []) => {
    if (!M9.bs) return null;
    const [x, y] = M9.pj(la, lo), K = uk(y), J = CS8.J(), hv = (a2, g) => Math.hypot((a2 - la) * 111.2, (g - lo) * 111.32 * Math.cos(la * 0.01745));
    let n = "", m = 0.06, s = "", sd = 1.2, c1 = "", cd = 0.7;
    for (const q of JP) {
      const d2 = hv(q[1], q[2]);
      if (d2 < m) m = d2, n = q[0];
    }
    for (const q of (J || {}).st || []) {
      const d2 = hv(q[1], q[2]);
      if (d2 < m) m = d2, n = q[0];
      if (d2 < sd) sd = d2, s = q[0];
    }
    for (const c of RA || []) for (const q of c.P0 || []) {
      if (q[0]) continue;
      const d2 = hv(q[2] / 1e5, q[3] / 1e5);
      if (d2 < m) m = d2, n = q[1];
      if (d2 < cd) cd = d2, c1 = q[1];
    }
    let ik = 99;
    const e = 0.7 * K;
    for (const c of M9.cl || []) {
      if (c.rv || c.my) continue;
      const b = c.b || M9.cu(c).b;
      if (x < b[0] - e || x > b[2] + e || y < b[1] - e || y > b[3] + e) continue;
      const u = c.u;
      let d2 = seg(c.l ? [...u, u[0], u[1]] : u, x, y)[0] / K;
      if (c.l && /공원|호수|트랙/.test(c.ty) && c.km < ik) {
        let q = 0;
        for (let i = 0, j = u.length - 2; i < u.length; j = i, i += 2) if (u[i + 1] > y !== u[j + 1] > y && x < (u[j] - u[i]) * (y - u[i + 1]) / (u[j + 1] - u[i + 1]) + u[i]) q = !q;
        if (q) {
          ik = c.km;
          if (m > 0 || c.km < ik) m = 0, n = nm(c).replace(/\u00a0/g, " ");
          continue;
        }
      }
      if (d2 < m) m = d2, n = c.n;
      if (d2 < cd) cd = d2, c1 = c.n;
    }
    if (n) return n;
    const d = dg9(x, y), t = s || c1;
    return d ? t ? `${d.n}, ${t} 근처` : d.km > 4 ? `${d.n} 근처` : d.n : t ? t + " 근처" : null;
  };
  const nvb = (c, k = "q12d") => `<a class="${k}" href="${nav7(c)}" target="_blank" rel="noopener" aria-label="${esc(nm(c))}, ${esc(whr(c))}, 네이버 지도 길찾기">${NV7}<span>길찾기</span></a>`, phi = (c) => {
    if (!c.pl) return c;
    if (c.f9 !== void 0) return c.f9;
    let o = null;
    if (window.PC7 && PC7.ok()) {
      if (PC7.has(c)) o = c;
      else if (c.pl === 1) {
        const t = c.n.replace(/\s/g, "");
        o = (A0 || []).concat(COURSES).find((z) => (!z.pl || z.pl === 1) && z.n.replace(/\s/g, "") === t && PC7.has(z));
      }
      if (!o && c.pl !== 1 && c.R && c.R.i !== "rv-한강" && PC7.has(c.R)) o = c.R;
      c.f9 = o;
    }
    return o;
  }, pho = (c, W, H) => {
    if (!window.PC7) return "";
    const o = phi(c);
    return o ? PC7.h(o, W, H) : `<b class="pc7m ac-m">${jmap([c.a, c.g], W, H)}</b>`;
  };
  const card = (c, i) => {
    const n = nm(c), w = cw() - (cw() < 330 || big() ? 122 : 134), z0 = big() ? 24 : 23, lo = 17;
    let z = z0;
    while (z > lo && tw(n, z) > w) z -= 0.5;
    const two = tw(n, z) > w, bd = S.cbad && S.cbad[c.i];
    return `<div class="mpk q12 ac-k ${cw() < 330 || big() ? "n2" : ""}" role="listitem" style="--c:${col(c)}"><button class="q12a" ${a("mp10o", i)} aria-label="${esc([n, ...inf(c)].join(", "))}"></button><i class="mpi pc7" data-k="${gi(c)}">${pho(c, cw() < 330 || big() ? 84 : 96, 84)}${fv(c) ? `<s>${ic("heart", 14, 1)}</s>` : ""}</i><span class="mpx"><b class="nofit ${two ? "two" : ""}" style="font-size:${z}px!important">${esc(n)}</b><span class="ac-s">${bd ? `<u>${bd.r}</u>` : ih(c)}</span>${nvb(c, "ac-n")}</span></div>`;
  };
  const note = (t, b, act) => `<div class="mpk mpe"><b>${t}</b>${b ? `<button ${act}>${b}</button>` : ""}</div>`;
  const fit = (c) => {
    const b = M9.cu(c).b, mx = c.km < 1 ? 16 : 15.4;
    if (c.rv || c.pl) {
      const r = 1.6 * M9.kmu(37.5);
      return X().fitv([c.cx - r, c.cy - r, c.cx + r, c.cy + r], 10);
    }
    return X().fitv(b, 48, mx);
  };
  const go10 = (c, ms = 460) => {
    X().fly(fit(c), ms);
    clearTimeout(go10.t);
    go10.t = setTimeout(() => {
      if (E("mxv") && mode() === "c") {
        Q().w = null;
        X().keep();
      }
    }, ms + 60);
  };
  const row = () => E("mpc"), step = () => cw() + 10, put = (i, sm) => {
    const r = row();
    if (!r) return;
    C.lk = performance.now() + (sm ? 520 : 150);
    r.scrollTo({ left: i * step(), behavior: sm ? "smooth" : "instant" });
  }, mark = () => {
    const r = row();
    r && [...r.children].forEach((e, j) => e.classList.toggle("on", j === C.i));
  };
  const pick = (i) => {
    if (!C || !C.L[i]) return;
    C.i = i;
    C.pk = null;
    mark();
    X().ask();
  }, slide = (j) => {
    put(j, Math.abs(j - C.i) < 3);
    pick(j);
  };
  const sig = () => [big(), ap.clientWidth, S.cfav.join(), S.gps8, place(), !!(window.PC7 && PC7.ok()), Object.keys(S.cbad || {})].join(), fill = () => {
    // 목록이 지도를 다 가린 동안에는 안 보이는 카드를 만들지 않는다(565). 지도를 열 때 만든다
    const pn = E("r5p");
    if (pn && !pn.hidden && !ap.classList.contains("wide")) {
      row().innerHTML = "";
      C.sg = "";
      return;
    }
    row().innerHTML = C.L.length ? C.L.map(card).join("") : note("조건에 맞는 코스가 없어요", "초기화", a("mp10r"));
    C.sg = sig();
    mark();
  };
  const mount = () => {
    const m = E("mx");
    if (E("mpc")) return;
    m.insertAdjacentHTML("beforeend", `${at() == null ? `<div class="mpf" role="group" aria-label="코스 종류">${[["", "전체", "#1b1230"], ...GP.map((g2) => [g2[0], g2[0], g2[3]])].map(([k, n, c]) => `<button data-k="${k}" style="--c:${c}" ${a("mp10k", k)}>${k ? "<i></i>" : ""}${n}</button>`).join("")}</div>` : ""}<button class="mpl" hidden ${a("pan5c", 1)}></button><span class="rg7m">${window.RG7 && at() == null ? RG7.btn("mpr7") : ""}</span><div id="mpc" role="list" aria-label="코스"></div><div id="q12f" hidden></div>`);
    const r = row();
    r.style.setProperty("--cw", cw() + "px");
    new ResizeObserver(() => {
      const h = r.offsetHeight - 24;
      h > 60 && m.style.setProperty("--kh", h + "px");
    }).observe(r);
    let g = null, mv = 0;
    r.addEventListener("scroll", () => {
      if (!C || !C.L.length || performance.now() < C.lk) return;
      const i = Math.max(0, Math.min(C.L.length - 1, Math.round(r.scrollLeft / step())));
      if (i !== C.i) {
        pick(i);
        rev9();
      }
    }, { passive: true });
    r.addEventListener("pointerdown", (e) => {
      mv = 0;
      if (e.pointerType !== "mouse" || e.button) return;
      g = { x: e.clientX, l: r.scrollLeft, i: C ? C.i : 0, f: r.getBoundingClientRect().width / r.offsetWidth || 1, d: 0 };
    });
    const pm = (e) => {
      if (!r.isConnected) return removeEventListener("pointermove", pm);
      if (!g) return;
      const d = (e.clientX - g.x) / g.f;
      if (!mv && Math.abs(d) < 6) return;
      mv = 1;
      r.style.scrollSnapType = "none";
      r.scrollLeft = g.l - d;
      g.d = d;
    }, pu2 = () => {
      if (!r.isConnected) return removeEventListener("pointerup", pu2);
      if (!g) return;
      const q = g;
      g = null;
      if (!mv) return;
      const i = Math.max(0, Math.min(r.children.length - 1, Math.abs(q.d) > step() * 0.6 ? Math.round(r.scrollLeft / step()) : q.i + (q.d < -30 ? 1 : q.d > 30 ? -1 : 0)));
      r.scrollTo({ left: i * step(), behavior: "smooth" });
      setTimeout(() => r.style.scrollSnapType = "", 420);
    };
    addEventListener("pointermove", pm);
    addEventListener("pointerup", pu2);
    r.addEventListener("click", (e) => {
      if (mv) {
        e.stopPropagation();
        e.preventDefault();
        mv = 0;
      }
    }, true);
  };
  IC.list10 = "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01";
  const fon = () => !!(!F().w || !F().u);
  F().d = 0;
  const ui10 = () => {
    const m = E("mx");
    if (!m) return;
    mount();
    const r = row(), er = E("r5b") && E("r5b").querySelector('[data-a^="re8"]'), l = m.querySelector(".mpl");
    m.querySelectorAll(".mpf button").forEach((b) => {
      const o = b.dataset.k === F().k;
      b.classList.toggle("on", o);
      b.setAttribute("aria-pressed", o);
    });
    const fb = m.querySelector(".r5fb");
    if (fb) {
      fb.classList.toggle("on", fon());
      fb.setAttribute("aria-pressed", fon());
    }
    if (!CS8.J() || !M9.cl || !RV) {
      const h = er ? note(NOI9(), "다시 시도", a("re8")) : note("코스 불러오는 중");
      if (r._h !== h) {
        r._h = h;
        r.innerHTML = h;
      }
      C = null;
      l.hidden = !(er && S.cmy.length);
      if (!l.hidden) l.innerHTML = ic("list10", 20) + "내 코스";
      return;
    }
    if (r._h) {
      r._h = 0;
      C = null;
    }
    if (!M9.bs || !X().M.w) return;
    const w = wk();
    if (!C || C.w !== w && (Q().w || at() != null)) {
      ref = refW();
      C = null;
    }
    if (C) list();
    if (!C || C.k !== D12) {
      const c0 = C && C.pk;
      C = { L: build(), i: 0, w, lk: 0, v: r };
      C.k = D12;
      kp9(c0);
      fill();
      put(C.i);
      X().ask();
    } else if (C.v !== r) {
      C.v = r;
      fill();
      put(C.i);
      X().ask();
    } else if (C.sg !== sig()) {
      r.style.setProperty("--cw", cw() + "px");
      fill();
      put(C.i);
    }
    l.hidden = false;
    if (!l.innerHTML) l.innerHTML = ic("list10", 20) + "목록";
    {
      const r7 = m.querySelector(".rg7m"), h = window.RG7 && at() == null ? RG7.btn("mpr7") : "";
      if (r7 && r7._h !== h) {
        r7._h = h;
        r7.innerHTML = h;
      }
    }
    flt();
  };
  const ins9 = (q) => {
    const b = X().ub(), k = 2 ** (X().M.z - 15);
    return q[0] > b[0] + 20 / k && q[0] < b[2] - 20 / k && q[1] > b[1] + 48 / k && q[1] < b[3] - 8 / k;
  }, rev9 = (two) => {
    const c = C && C.L[C.i];
    if (!c || !M9.bs || !E("mxv")) return;
    const q = pt9(c, org()), m = X().M;
    if (ins9(q) && m.z >= 9.2) return;
    const b = X().ub(), k = 2 ** (m.z - 15), W = b[2] - b[0], H = b[3] - b[1], dx = Math.max(0, q[0] - b[2] + 44 / k) - Math.max(0, b[0] + 44 / k - q[0]), dy = Math.max(0, q[1] - b[3] + 24 / k) - Math.max(0, b[1] + 66 / k - q[1]);
    let t;
    if (two && BPo() || m.z < 11.3 || Math.abs(dx) > W || Math.abs(dy) > H) {
      const o = two && BPo(), r = 0.8 * M9.kmu(37.5), x = [q[0], q[1], o ? o.x : q[0], o ? o.y : q[1]];
      t = X().fitv([Math.min(x[0], x[2]) - (o ? 0 : r), Math.min(x[1], x[3]) - (o ? 0 : r), Math.max(x[0], x[2]) + (o ? 0 : r), Math.max(x[1], x[3]) + (o ? 0 : r)], 50, Math.max(11.6, Math.min(m.z, 15)));
    } else t = { x: m.x + dx, y: m.y + dy, z: m.z };
    X().fly(t, 300);
    clearTimeout(go10.t);
    go10.t = setTimeout(() => {
      if (E("mxv") && mode() === "c") X().keep();
    }, 360);
  }, hd9 = () => {
    const e = document.querySelector("#tb .tbl"), n = BP294() || place();
    if (e) {
      e.querySelector("b").textContent = n;
      e.setAttribute("aria-label", "동네 바꾸기, 지금 " + n);
    }
  }, b9 = (x, y) => {
    if (!M9.bs || !C || at() != null) return;
    const d = dg9(x, y);
    if (!d || d.km > 8) return;
    const s = Q(), m = X().M;
    U9 = { BP, MV, ref, w: s.w, only: s.only, c: C.pk || C.i > 0 && C.L[C.i], t: performance.now(), v: { x: m.x, y: m.y, z: m.z } };
    BP = { x, y, n: d.n, pl: place(), sd: S.sd };
    MV = 1;
    s.w = null;
    s.only = null;
    s.sel = null;
    ref = null;
    nl9();
    hd9();
    rev9(1);
  }, nl9 = (c) => {
    D12 = "";
    C = { L: build(), i: 0, w: wk(), k: D12, lk: 0, v: row() };
    C.k = D12;
    if (c) kp9(c);
    fill();
    put(C.i);
    X().cnt();
    X().ask();
  }, un9 = () => {
    const u = U9;
    U9 = null;
    if (!u || performance.now() - u.t > 420) return;
    BP = u.BP;
    MV = u.MV;
    ref = u.ref;
    Q().w = u.w;
    Q().only = u.only;
    Object.assign(X().M, u.v);
    nl9(u.c);
    hd9();
  };
  A.mp10o = (i) => {
    X().keep();
    go("crs", { i: COURSES.indexOf(C.L[+i]) });
  };
  A.mp10f = (i) => {
    i = +i;
    if (i !== C.i) slide(i);
    go10(C.L[i]);
  };
  const KL = () => [["", "#1b1230"], ...GP.map((g) => [g[0], g[3], g[1]])];
  A.mp10kk = () => sheet(`<div class="p c8ks"><h2 class="h2">코스 종류</h2><ul class="rg7l">${KL().map(([k, c]) => `<li class="${(F().k || "") === k ? "on" : ""}"><button aria-pressed="${(F().k || "") === k}" style="--c:${c}" ${a("mp10k", k)}><i></i><b>${k || "전체"}</b>${(F().k || "") === k ? ic("check", 20) : ""}</button></li>`).join("")}</ul></div>`);
  A.mp10k = (k) => {
    k = k || "";
    if (document.querySelector(".sh .c8ks")) closeSheet();
    if (k === (F().k || "")) return;
    F().k = k;
    save();
    window.C8K && C8K();
    C = null;
    X().cnt();
    X().ask();
  };
  A.mp10r = () => {
    F().d = 0;
    F().k = "";
    save();
    C = null;
    X().cnt();
    X().ask();
  };
  {
    const o = A.mxo;
    A.mxo = (i, ...z) => {
      if (!on10() || mode() !== "c") return o(i, ...z);
      if (performance.now() - tapT < 12) return;
      const tap2 = performance.now() - tapL < 60, s = Q(), c = COURSES[+i];
      s.sel = null;
      if (+i < 0 || !c) return;
      s.s = 0;
      const me = cur(), f = () => {
        if (cur() !== me || !E("mx")) return;
        if (!CS8.J() || !RV || !C) return void setTimeout(f, 150);
        const c1 = c.rv ? ent(c, tap2 && TP || org()) : c;
        if (tap2 && c1.w12) c1.w12 = null;
        const j = C.L.indexOf(c1);
        if (j >= 0) slide(j);
        else {
          MV = 1;
          s.w = null;
          ref = { x: c1.cx, y: c1.cy };
          D12 = "";
          C = { L: build(), i: 0, w: wk(), k: D12, lk: 0, v: row() };
          C.k = D12;
          kp9(c1);
          fill();
          put(C.i);
        }
        C.pk = c1;
        if (!tap2) go10(c1);
        else {
          const e = row().children[C.i];
          if (c1.pl && e) e.outerHTML = card(c1, C.i);
          mark();
          rev9();
        }
        X().cnt();
        X().ask();
      };
      f();
    };
  }
  {
    const o = A.mxgd;
    A.mxgd = (...z) => {
      o(...z);
      if (on10() && FT.t === "course") setTimeout(() => {
        if (E("mx") && mode() === "c") {
          ref = ctr();
          C = { L: build(), i: 0, w: wk(), k: D12, lk: 0, v: null };
          X().cnt();
        }
      }, 560);
    };
  }
  {
    const o = A.mxme;
    A.mxme = (...z) => {
      if (on10() && BP) {
        BP = null;
        hd9();
      }
      if (!on10() || mode() !== "c" || S.gps8 || at() != null) return o(...z);
      const s = Q();
      s.only = null;
      s.w = "r5";
      MV = 0;
      ref = null;
      C = null;
      X().go9("r5");
      X().cnt();
    };
  }
  let fo = 0;
  const flt = () => {
    const e = E("q12f"), m = E("mx");
    if (!e) return;
    m.classList.toggle("flt", !!fo);
    e.hidden = !fo;
    if (!fo) {
      e._h = "";
      return;
    }
    const w = Q().w || "", sd = /^sd:/.test(w) ? w.slice(3) : "", ch = (on2, n, act, dis) => `<button class="${on2 ? "on" : ""}" aria-pressed="${!!on2}" ${dis ? "disabled" : ""} ${act}>${n}</button>`, off = F().k === "강변" || F().k === "트레일", gr = (t, h2) => `<div class="q12r"><h2>${t}</h2><div>${h2}</div></div>`;
    const h = gr("지도 표시", [["w", "화장실"], ["u", "오르막"]].map(([k, n]) => `<button class="q12s ${F()[k] ? "on" : ""}" role="switch" aria-checked="${!!F()[k]}" ${a("mp10m", k)}>${n}<i></i></button>`).join("")) + `<button class="q12g" ${a("pan5c", 0)}>완료</button>`;
    if (e._h !== h) {
      e._h = h;
      e.innerHTML = h;
    }
  };
  A.mp10w = (w) => {
    if (BP) {
      BP = null;
      hd9();
    }
    if (document.querySelector(".sh")) closeSheet();
    Q().only = null;
    Q().w = w;
    ref = refW();
    C = null;
    X().go9(w);
    X().cnt();
    if (RX) rvIn().then((y) => y && aft9()).catch(() => {
    });
  };
  A.mp10s = () => sheet(`<div class="p c8s"><h2 class="h2">지역</h2><div class="c8q">${SDN.map((k) => `<button class="${Q().w === "sd:" + k ? "on" : ""}" ${a("mp10w", "sd:" + k)}>${k}</button>`).join("")}</div></div>`);
  A.mp10d = (i) => {
    F().d = +i;
    save();
    C = null;
    X().cnt();
    X().ask();
  };
  A.mp10m = (k) => {
    F()[k] = F()[k] ? 0 : 1;
    save();
    X().cnt();
    X().ask();
  };
  {
    const o = A.pan5c;
    A.pan5c = (k) => {
      if (!on10() || mode() !== "c") return o(k);
      k = +k;
      if (k === 2) {
        Q().s = 0;
        fo = fo ? 0 : 1;
        return X().cnt();
      }
      if (fo) {
        fo = 0;
        if (!k) return X().cnt();
      }
      return o(k);
    };
    const g = go;
    go = (...z) => {
      fo = 0;
      return g(...z);
    };
  }
  const under = () => {
    const m = E("mx"), n = 130, O = [];
    if (!m) return O;
    for (const q of m.querySelectorAll(".mpf button,.mpl,.rg7m,.r5lc,.r5t")) {
      if (!q.offsetWidth) continue;
      let x = n, y = n;
      for (let e = q; e && e !== m; e = e.offsetParent) x += e.offsetLeft, y += e.offsetTop;
      O.push([x - 6, y - (q.className.includes("r5t") ? 200 : 6), x + q.offsetWidth + 6, y + q.offsetHeight + 6]);
    }
    const c = fo ? E("q12f") : E("mpc");
    if (c) O.push([-999, n + c.offsetTop + (fo ? 0 : 20), 9999, 9999]);
    return O;
  };
  const trace = (g, u, SX, SY, cl, x0, y0, x1, y1) => {
    let px = 1e9, py = 1e9, up = 1;
    const n = u.length;
    for (let i = 0; i < n; i += 2) {
      const x = SX(u[i]), y = SY(u[i + 1]);
      if (i && i < n - 2 && Math.abs(x - px) + Math.abs(y - py) < 1.8) continue;
      if (up) {
        g.moveTo(x, y);
        up = 0;
      } else g.lineTo(x, y);
      px = x;
      py = y;
    }
    if (cl) g.closePath();
  };
  let VS = [], LB = [];
  const wcOf = (c) => {
    if (c.w12) return c.w12;
    if (c.pl ? c.R.rv && !c.R.ml : c.rv && !c.ml) return []; // 강의 선을 아직 안 받음: PC 모일 곳 찾기에서 「경포호」를 적으면 멎었다(571)
    if (c.pl) {
      const k = 0.8 * M9.kmu(37.5);
      return c.w12 = wcOf(c.R).filter((q) => hyp(q[2] - c.u9[0], q[3] - c.u9[1]) < k);
    }
    const r = 0.09 * M9.kmu(37.5), G = c.rv ? c.ml : [M9.cu(c)], o = [];
    for (const q of G) {
      const b = q.b, U = c.l ? [...q.u, q.u[0], q.u[1]] : q.u;
      for (const w of WC) if (w[0] > b[0] - r && w[0] < b[2] + r && w[1] > b[1] - r && w[1] < b[3] + r && !o.some((z) => z[4] === w)) {
        const n = seg(U, w[0], w[1]);
        if (n[0] < r) o.push([w[0], w[1], n[1], n[2], w]);
      }
    }
    return c.w12 = o;
  }, upOf = (c) => {
    if (c.u12) return c.u12;
    const o = [];
    if (c.r && !c.my) {
      const L = [...c.r.cl, ...c.r.cr].filter((z) => z[3] >= 100 && z[2] >= 6);
      for (const z of L) {
        const p = CS8.atk(c, (z[0] + z[1]) / 2 * CS8.PL(c).T);
        if (!o.some((q) => hyp(q[0] - p[0], q[1] - p[1]) < M9.kmu(37.5) * 0.1)) o.push([p[0], p[1], z[2]]);
      }
    }
    return c.u12 = o;
  };
  const badge = (g, x, y, k) => {
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.roundRect(-11, -11, 22, 22, 6);
    g.fillStyle = k ? "#b02a12" : "#3b4a63";
    g.fill();
    g.lineWidth = 1.8;
    g.strokeStyle = "#fff";
    g.stroke();
    g.fillStyle = g.strokeStyle = "#fff";
    if (k) {
      g.beginPath();
      g.moveTo(-7, 6);
      g.lineTo(6.5, 6);
      g.lineTo(6.5, -5.5);
      g.closePath();
      g.fill();
    } else {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * 4.3, -5.8, 1.9, 0, 7);
        g.fill();
        g.beginPath();
        if (s < 0) g.roundRect(-6.7, -3.2, 4.8, 9.6, 1.5);
        else {
          g.moveTo(4.3, -3.6);
          g.lineTo(7.6, 3.6);
          g.lineTo(5.6, 3.6);
          g.lineTo(5.6, 6.6);
          g.lineTo(3, 6.6);
          g.lineTo(3, 3.6);
          g.lineTo(1, 3.6);
          g.closePath();
        }
        g.fill();
      }
    }
    g.restore();
  };
  const pin9 = (g, x, y, c, s = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-4, -9, -14, -14, -14, -26);
    g.arc(0, -26, 14, Math.PI, 0);
    g.bezierCurveTo(14, -14, 4, -9, 0, 0);
    g.closePath();
    g.fillStyle = c;
    g.strokeStyle = "#fff";
    g.lineWidth = 3 / s;
    g.lineJoin = "round";
    g.stroke();
    g.fill();
    g.beginPath();
    g.arc(0, -26, 5.2, 0, 7);
    g.fillStyle = "#fff";
    g.fill();
    g.restore();
  };
  const bp9 = (g, x, y) => {
    g.save();
    for (const [r, c] of [[14, "#fff"], [11.5, "#1b1230"], [7, "#fff"], [3.6, "#1b1230"]]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = c;
      g.fill();
    }
    g.restore();
  };
  const marks = (L, SX, SY, z, ok) => {
    const o = [], put2 = (x, y, k) => {
      if (!ok(x, y) || o.some((q) => hyp(q[0] - x, q[1] - y) < 26)) return;
      o.push([x, y, k]);
    };
    if (F().u && z > 12.9) for (const c of L) for (const p of upOf(c)) put2(SX(p[0]) + 17, SY(p[1]) - 17, 1);
    if (F().w && z > 13.3) for (const c of L) for (const p of wcOf(c)) {
      let x = SX(p[0]), y = SY(p[1]);
      const X0 = SX(p[2]), Y0 = SY(p[3]), d = hyp(x - X0, y - Y0), R = 24;
      if (d < R) {
        const t = d > 0.5 ? [(x - X0) / d, (y - Y0) / d] : [0.7, -0.7];
        x = X0 + t[0] * R;
        y = Y0 + t[1] * R;
      }
      put2(x, y, 0);
    }
    return o;
  };
  const K9 = (c) => c.k9 || (c.k9 = c.rv ? c.ml.reduce((s, q) => s + q.km, 0) : c.km), lod = (z, on2) => {
    const t = z + (F().k ? 0.7 : 0);
    return (c) => c === on2 ? z >= 9.2 : t >= 11.3 || (c.rv ? t >= 10.5 ? K9(c) >= 6 : t >= 9.7 && K9(c) >= 20 : F().k && t >= 10.9);
  }, fade = (z) => {
    const t = z + (F().k ? 0.7 : 0);
    return Math.max(0, Math.min(1, (t - 9.6) / 0.5));
  };
  const Rv = (c) => c && c.pl ? c.R : c;
  const crs = (o) => {
    const { k, W, H, PD, me } = o, SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, B = [[0, 0, W, o.top], [0, H - PD - 70 - 150, W, H]], sl = C && C.L[C.i], on2 = Rv(sl), v = vn();
    let h = "";
    VS = [];
    LB = [];
    if (!CS8.J() || !RV) return { B, G: [], html: "", paint() {
    } };
    list();
    const x0 = o.x - W / 2 / k, x1 = o.x + W / 2 / k, y0 = o.y - H / 2 / k, y1 = o.y + H / 2 / k;
    if (o.z >= 9.2) see9(x0, y0, x1, y1);
    const see = (b) => b[2] > x0 && b[0] < x1 && b[3] > y0 && b[1] < y1, NR = o.z >= (window.FLZ || 10) - 0.3 ? [.../* @__PURE__ */ new Set([...on2 ? [on2] : [], ...NL.slice(0, 3).map(Rv)])] : [], sh9 = /* @__PURE__ */ ((f) => (c) => NR.includes(c) || f(c))(lod(o.z, on2)), V = (o.z < 9 ? NR : [...new Set(NL.map(Rv))].filter(sh9)).filter((c) => see(c.B || M9.cu(c).b));
    if (on2 && sh9(on2) && !V.includes(on2) && see(on2.B || M9.cu(on2).b)) V.push(on2);
    VS = V;
    if (v) {
      const x = SX(v.x), y = SY(v.y);
      B.push([x - 34, y - 46, x + 34, y + 13]);
      h += `<span class="mpr vn" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><b><span>대회장</span></b></span>`;
    }
    const mx = me && !S.gps8 ? [SX(me.x), SY(me.y)] : null, UI = under(), bt = UI.at(-1)[1], hid = (x, y) => UI.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]), ov = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
    if (mx) B.push([mx[0] - 18, mx[1] - 18, mx[0] + 18, mx[1] + 18]);
    B.push(...UI);
    const sp = sl ? ((q) => [SX(q[0]), SY(q[1])])(pt9(sl, org())) : null, bp = BPo() ? [SX(BP.x), SY(BP.y)] : null;
    if (bp) B.push([bp[0] - 15, bp[1] - 15, bp[0] + 15, bp[1] + 15]);
    if (sp) B.push([sp[0] - 17, sp[1] - 44, sp[0] + 17, sp[1] + 4]);
    const okm = (x, y) => !(sp && x > sp[0] - 32 && x < sp[0] + 32 && y > sp[1] - 62 && y < sp[1] + 16) && !(bp && hyp(x - bp[0], y - bp[1]) < 28) && x > -12 && x < W + 12 && y > -12 && y < H + 12 && !UI.some((b) => x > b[0] - 9 && x < b[2] + 9 && y > b[1] - 9 && y < b[3] + 9), MK = marks(on2 && V.includes(on2) ? [on2, ...V.filter((c) => c !== on2)] : V, SX, SY, o.z, okm);
    for (const q of MK) B.push([q[0] - 12, q[1] - 12, q[0] + 12, q[1] + 12]);
    const fs = big() ? 17 : 14.5, Z = [], mb = MK.map((q) => [q[0] - 13, q[1] - 13, q[0] + 13, q[1] + 13]);
    if (mx) mb.push([mx[0] - 16, mx[1] - 16, mx[0] + 16, mx[1] + 16]);
    if (bp) mb.push([bp[0] - 15, bp[1] - 15, bp[0] + 15, bp[1] + 15]);
    if (sp) mb.push([sp[0] - 19, sp[1] - 46, sp[0] + 19, sp[1] + 4]);
    if (v && !document.querySelector("#app.wide")) mb.push([SX(v.x) - 32, SY(v.y) - 44, SX(v.x) + 32, SY(v.y) + 11]);
    cx = cx || document.createElement("canvas").getContext("2d");
    const L = [...on2 && V.includes(on2) ? [on2] : [], ...V.filter((c) => c !== on2)], lim = o.z < 9.9 ? NR.length : o.z < 10.6 ? 5 : (F().k ? 18 : 12) + (o.z < 11 ? -4 : 0);
    const smp = (c) => {
      if (c.s12 && c.s12.o === o) return c.s12.P;
      const P = [];
      for (const q of c.rv ? c.ml : [c]) {
        const u = q.u, n = u.length / 2, st = Math.max(1, Math.floor(n / 160));
        for (let i = 0; i < n; i += st) {
          const x = SX(u[2 * i]), y = SY(u[2 * i + 1]);
          if (x > PD && x < W - PD && y > PD && y < bt) P.push([x, y]);
        }
      }
      c.s12 = { o, P };
      return P;
    }, RP = V.filter((c) => c.rv);
    let try9 = 0;
    for (const c of L) {
      if (Z.length >= lim || ++try9 > lim * 4) break;
      const t = nm(c);
      cx.font = `${c === on2 ? 900 : 700} ${fs + (c === on2 ? 2.5 : 0)}px "Noto Sans KR"`;
      const w = cx.measureText(t).width / 2 + 5, hh = fs / 2 + 4, T = [];
      if (!c.rv && (c.l || Math.max(c.b[2] - c.b[0], c.b[3] - c.b[1]) * k < 120)) {
        const x = SX((c.b[0] + c.b[2]) / 2), a0 = SY(c.b[1]), a1 = SY(c.b[3]), q = Math.max(a1, (a0 + a1) / 2 + 6) + hh + 3;
        T.push([x, q], [x, Math.min(a0, (a0 + a1) / 2 - 6) - hh - 3], [x + (c.b[2] - c.b[0]) * k / 2 + w + 4, (a0 + a1) / 2], [x - (c.b[2] - c.b[0]) * k / 2 - w - 4, (a0 + a1) / 2]);
      } else {
        const A2 = smp(c), m = [W / 2, (PD + bt) / 2], st = Math.max(1, Math.floor(A2.length / 60)), P = A2.filter((_, i) => i % st === 0).map((p) => {
          let e = 0;
          if (c.rv) {
            for (const q of RP) if (q !== c) {
              for (const z of smp(q)) if (Math.abs(z[0] - p[0]) < 44 && Math.abs(z[1] - p[1]) < 44) {
                e = Math.max(e, 44 - hyp(z[0] - p[0], z[1] - p[1]));
              }
            }
          }
          return [p[0], p[1], hyp(p[0] - m[0], p[1] - m[1]) + e * 12];
        }).sort((p, q) => p[2] - q[2]);
        for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 14))) T.push([P[i][0], P[i][1] - hh - 5], [P[i][0], P[i][1] + hh + 6], [P[i][0] + w + 8, P[i][1]], [P[i][0] - w - 8, P[i][1]]);
      }
      for (const ps of c === on2 ? [0, 1] : [0]) {
        if (ps && Z.some((z) => z.c === on2)) break;
        if (ps && sp) T.unshift([sp[0], sp[1] + hh + 7]);
        if (ps && v && !document.querySelector("#app.wide")) T.push([SX(v.x), SY(v.y) + hh + 17], [SX(v.x) + w + 36, SY(v.y) - 12], [SX(v.x) - w - 36, SY(v.y) - 12]);
        for (const [x, y] of T) {
          const r = [x - w, y - hh, x + w, y + hh];
          if (r[0] < PD + 3 || r[2] > W - PD - 3 || r[1] < PD || r[3] > bt - 2 || UI.some((b) => ov(b, r)) || (ps ? mb.slice(MK.length) : mb).some((b) => ov(b, r)) || Z.some((z) => ov(z.r, [r[0] - 4, r[1] - 2, r[2] + 4, r[3] + 2]))) continue;
          if (ps) {
            for (let i = MK.length; i--; ) if (ov([MK[i][0] - 13, MK[i][1] - 13, MK[i][0] + 13, MK[i][1] + 13], r)) MK.splice(i, 1);
          }
          Z.push({ x, y, t, c, r });
          break;
        }
      }
    }
    LB = Z.map((z) => ({ c: z.c, r: [z.r[0] - PD, z.r[1] - PD - 8, z.r[2] - PD, z.r[3] - PD + 8] }));
    for (const z of Z) B.push(z.r);
    if (on2 && V.includes(on2) && !on2.rv) B.push(...[[SX(on2.b[0]) - 4, SY(on2.b[1]) - 4, SX(on2.b[2]) + 4, SY(on2.b[3]) + 4]].filter((b) => b[2] - b[0] < 90));
    return { B, G: [], html: h, paint: (g) => {
      if (!V.length && !MK.length && !v && !sp && !bp) return;
      g.lineCap = g.lineJoin = "round";
      const fa = fade(o.z);
      const ord = (c) => c === on2 ? 9 : c.rv ? 5 : /트레일|둘레길|언덕/.test(c.ty) ? 1 : 3, Y = V.slice().sort((p, q) => ord(p) - ord(q)), wd = o.z < 10.5 ? 2 : o.z < 12 ? 2.4 : 3;
      for (const c of Y) {
        const s = c === on2;
        g.globalAlpha = s || NR.includes(c) ? 1 : fa;
        const b = c.B || c.b, sz = Math.max(b[2] - b[0], b[3] - b[1]) * k, cl = col(c);
        g.setLineDash([]);
        if (!c.rv && c.l && sz < 24) {
          const x = SX((b[0] + b[2]) / 2), y = SY((b[1] + b[3]) / 2);
          g.beginPath();
          if (sz < 9) g.roundRect(x - (s ? 7 : 4), y - (s ? 7 : 4), s ? 14 : 8, s ? 14 : 8, s ? 5 : 3);
          else trace(g, c.u, SX, SY, 1);
          g.fillStyle = cl;
          g.strokeStyle = "#fff";
          g.lineWidth = s ? 6 : 3;
          g.stroke();
          if (s) {
            g.strokeStyle = cl;
            g.lineWidth = 3;
            g.stroke();
          }
          g.fill();
          continue;
        }
        if (c.rv && c.sm) {
          const n = (s ? 6.5 : wd) * (o.z < 10.6 ? 1 : 0.6);
          g.beginPath();
          for (const u of c.sm) trace(g, u, SX, SY);
          g.strokeStyle = "#fff";
          g.lineWidth = n + 2;
          g.stroke();
          g.strokeStyle = cl;
          g.lineWidth = n;
          g.stroke();
        }
        g.beginPath();
        if (c.rv) for (const q of c.ml) {
          if (see(q.b)) trace(g, q.u, SX, SY);
        }
        else trace(g, c.u, SX, SY, c.l);
        if (c.l) {
          g.fillStyle = cl + (s ? "3d" : "1f");
          g.fill();
        }
        g.strokeStyle = "#fff";
        g.lineWidth = (s ? 8.5 : wd) + (s ? 5 : 2);
        g.stroke();
        g.strokeStyle = cl;
        g.lineWidth = s ? 8.5 : wd;
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const q of MK) badge(g, q[0], q[1], q[2]);
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const z of Z) {
        g.font = `${z.c === on2 ? 900 : 700} ${fs + (z.c === on2 ? 2.5 : 0)}px "Noto Sans KR",sans-serif`;
        g.lineJoin = "round";
        for (const [w, s2] of S.th === "neon" ? [[6, "#fff"]] : [[11, "#ffffff8c"], [8, "#ffffffb0"], [4.5, "#fff"]]) { // 바탕 지명 위에서도 읽히게 둘레를 부드럽게 넓힌다(496)
          g.lineWidth = w;
          g.strokeStyle = s2;
          g.strokeText(z.t, z.x, z.y + 0.5);
        }
        g.fillStyle = col(z.c);
        g.fillText(z.t, z.x, z.y + 0.5);
      }
      if (sp) pin9(g, sp[0], sp[1], col(sl), 1.12);
      if (bp) bp9(g, bp[0], bp[1]);
      if (v) {
        g.beginPath();
        g.arc(SX(v.x), SY(v.y), 7.5, 0, 7);
        g.fillStyle = "#1b1230";
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = "#fff";
        g.stroke();
      }
    } };
  };
  const tap = (px, py) => {
    const n = LB.find((z) => px > z.r[0] && px < z.r[2] && py > z.r[1] && py < z.r[3]);
    if (n) return n.c;
    const M = X().M, k = 2 ** (M.z - 15), x = M.x + (px - M.w / 2) / k, y = M.y + (py - M.h / 2) / k, r = 22 / k;
    let b = null, m = r;
    for (const c of VS) {
      const B = c.B || c.b;
      if (x < B[0] - r || x > B[2] + r || y < B[1] - r || y > B[3] + r) continue;
      let d = 1e9;
      if (c.rv) for (const q of c.ml) {
        if (x > q.b[0] - r && x < q.b[2] + r && y > q.b[1] - r && y < q.b[3] + r) d = Math.min(d, seg(q.u, x, y)[0]);
      }
      else {
        d = seg(c.l ? [...c.u, c.u[0], c.u[1]] : c.u, x, y)[0];
        if (c.l && (B[2] - B[0]) * k < 24) d = Math.min(d, Math.max(0, hyp(x - (B[0] + B[2]) / 2, y - (B[1] + B[3]) / 2) - 6 / k));
      }
      if (d < m) {
        m = d;
        b = c;
      }
    }
    return b;
  };
  const p0 = RQ.pins, h0 = RQ.hit, u0 = RQ.ui, t0 = RQ.top;
  RQ.pins = (o) => {
    if (!on10()) return p0(o);
    const m = mode();
    return m === "c" ? crs(o) : m === "r" ? race(o) : p0(o);
  };
  RQ.hit = (x, y) => {
    if (!on10()) return h0(x, y);
    const m = mode();
    if (m === "c") {
      const c = tap(x, y);
      const M_ = X().M, k_ = 2 ** (M_.z - 15), x_ = M_.x + (x - M_.w / 2) / k_, y_ = M_.y + (y - M_.h / 2) / k_;
      if (!c) {
        tapT = performance.now();
        setTimeout(() => b9(x_, y_), 0);
        return null;
      }
      tapL = performance.now();
      U9 = null;
      TP = { x: x_, y: y_, t: 1 };
      return { L: [c] };
    }
    return m === "r" ? null : h0(x, y);
  };
  RQ.ui = () => {
    u0();
    if (on10() && mode() === "c") ui10();
  };
  RQ.top = () => t0() + (on10() && mode() === "c" && at() == null ? 44 : 0);
  const on = () => on10() && typeof M9 !== "undefined" && typeof PJ !== "undefined";
  let LQ = 0;
  const live = (e, MP) => {
    const cv = MP.g && MP.g.querySelector(".mpv");
    if (!cv) return;
    const J = PJ[14], W = e.clientWidth, H = e.clientHeight, k = MP.k, cx2 = (W / 2 - MP.x) / k, cy = (H / 2 - MP.y) / k, D = cv._d;
    if (D && D.k === k && D.W === W && D.H === H && Math.abs(D.x - cx2) * k < W * 0.2 && Math.abs(D.y - cy) * k < H * 0.2) return;
    const w = Math.round(W * 1.5), h = Math.round(H * 1.5), s = J.x[0] * 360 / M9.U, lo = (500 - J.x[1]) / J.x[0], la = (Math.atan(Math.exp((650 - J.y[1]) / J.y[0])) - Math.PI / 4) * 360 / Math.PI, [X0, Y0] = M9.pj(la, lo);
    cv._d = { k, W, H, x: cx2, y: cy };
    const id = ++LQ;
    const V = { w, h, x: X0 + (cx2 - 500) / s, y: Y0 + (cy - 650) / s, z: 15 + Math.log2(s * k) }, f = (n) => {
      if (!cv.isConnected || id !== LQ) return;
      if (cv.height !== Math.round(h * Math.min(2, devicePixelRatio || 1))) cv.width = 1;
      M9.draw(cv, V, { P: RQ.pal() });
      cv.style.cssText = `position:absolute;max-width:none;left:${(cx2 - w / 2 / k).toFixed(2)}px;top:${(cy - h / 2 / k).toFixed(2)}px;width:${(w / k).toFixed(2)}px;height:${(h / k).toFixed(2)}px`;
      if (n && M9.need(V)) setTimeout(() => f(n - 1), 140);
    };
    M9.bs ? f(24) : M9.load().then(() => f(24));
  };
  const th = '<rect width="72" height="104" fill="#f8f8f7"/><path d="M-4 66C20 58 40 84 80 70v40H-4z" fill="#c3e2f8"/><rect x="44" y="6" width="22" height="18" rx="4" fill="#d5edcb"/><g fill="none" stroke-linecap="round"><path d="M-4 22H80M22-4v66M56-4v80M-4 46h84" stroke="#d2d6dd" stroke-width="5"/><path d="M-4 22H80M22-4v66M56-4v80M-4 46h84" stroke="#fff" stroke-width="3.500"/><path d="M-4 8L80 52" stroke="#e2b848" stroke-width="6"/><path d="M-4 8L80 52" stroke="#ffe08a" stroke-width="4.500"/></g>';
  window.MP10 = { inGu, fk: () => F().k || "", kbtn: () => `<button class="c8kd ${F().k ? "on" : ""}" aria-label="코스 종류 ${F().k || "전체"}, 변경" style="--c:${KL().find((g) => g[0] === (F().k || ""))[1]}" ${a("mp10kk")}>${F().k ? "<i></i>" : ""}<span>${F().k || "종류"}</span>${ic("down", 15)}</button>`, un9, b9, lst, lb: () => LB, bp: () => BPo(), sel: () => C && C.L[C.i], on, wcOf, nvu, nmAt, way: (c) => ({ u: nav7(c), t: whr(c), ic: NV7 }), live, th, PINK, ent, pls, all9, inf, ih, nvb, fv, fid, pg: pg9, pn: pn9, dg: dg9, pin: pin9, pho, phi, pt: pt9, dk: dkm, org, ll: ll9, rg: rg9, nav: nav7, C: () => C, fit, list, lap, whr, col, gi, marks, badge, drag, mv: mv5, wc: (c) => c.pl || c.rv ? wcOf(c).length : (M9.cu(c), RV && (c.a > 37.3 && c.a < 37.8 && c.g > 126.52 && c.g < 127.33 || c.s9 === "부산" || c.s9 === "제주" || c.c === "강릉시") ? wcOf(c).length : !c.rv && !!c.T8), far, fon, RV: () => RV, on10, RA: () => RA, get: (c) => c && c.st ? rvIn([c.st - 1]) : Promise.resolve(false) };
})();
