window.WK9P = (() => {
  const f1 = (v) => +v.toFixed(1), soft = (n) => n === "rest" || n === "walk", mn = (m) => {
    m = Math.round(m * 60) / 60;
    const a = Math.floor(m + 1e-6), s = Math.round((m - a) * 60);
    return s ? a ? `${a}분 ${s}초` : `${s}초` : `${a}분`;
  };
  const NN = { e: "천천히", l: "오래", t: "꾸준히", f: "빠르게", h: "오르막", r: "대회 페이스", z: "힘껏", y: "끝까지", run: "뛰기", w: "뛰기" }, RK = { rest: -2, walk: -2, e: 0, l: 0, run: 1, w: 1, t: 2, r: 3, h: 4, f: 4, z: 5, y: 5 };
  const sg = (x) => x.i && x.i.v && typeof R9 !== "undefined" ? R9.sg(x) : T9.sg9(x), sum = (L) => L.reduce((p, q) => p + q.m, 0);
  function cut(s) {
    const L = s.L.filter((q) => q.m > 0), E = (s.end || []).filter((q) => q.m > 0);
    if (s.rep) {
      const P = s.pair.filter((q) => q.m > 0), mid = [];
      for (let i2 = 0; i2 < s.rep; i2++) P.forEach((q, j2) => {
        if (!(s.last && i2 === s.rep - 1 && j2 === P.length - 1 && P.length > 1)) mid.push({ ...q, r: i2 });
      });
      if (P[0].n === "run" || P.some((q) => q.n === "walk")) return { a: [], m: [...L, ...mid, ...E.map((q) => ({ ...q, r: s.rep }))], z: [], w: 1 };
      const hd = L.length && (RK[L[0].n] || 0) <= 0 ? 1 : 0;
      return { a: L.slice(0, hd), m: [...L.slice(hd), ...mid], z: E };
    }
    if (L.length + E.length === 1) return { a: [], m: [...L, ...E], z: [] };
    const A = [...L, ...E];
    let i = 0, j = A.length;
    const lo = (q) => (RK[q.n] || 0) <= 0;
    if (A.every(lo)) return { a: [], m: A, z: [] };
    while (lo(A[i])) i++;
    while (lo(A[j - 1])) j--;
    return { a: A.slice(0, i), m: A.slice(i, j), z: A.slice(j) };
  }
  const top = (M) => M.reduce((p, q) => (RK[q.n] || 0) > (RK[p.n] || 0) ? q : p, M[0]), nm = (q) => /k?m$/.test(q.t) ? q.t.replace(/^.*?([\d.]+k?m)$/, "$1") : mn(q.m);
  const nr = (q) => !soft(q.n), kp = (s) => s.pair.filter((q) => q.m > 0 && nr(q)).reduce((p, q) => (RK[q.n] || 0) > (RK[p.n] || 0) || (RK[q.n] || 0) === (RK[p.n] || 0) && (q.h || 0) > (p.h || 0) ? q : p), alt = (x, s) => s.rep > 1 && !"el".includes(x.g || "-") && s.pair.filter((q) => q.m > 0).length > 1 && s.pair.every(nr);
  const eg = (x) => x.i && x.i.v && typeof R9 !== "undefined" && R9.cat(x.i.v) || null, sh = (v) => v === 5 || v === 10 ? v + "km" : v === 21 ? "하프" : "풀코스", nn = (x, q) => {
    const e = eg(x);
    return q.n === "r" && e && e.d ? sh(e.d) + " 페이스" : (/^(잔걸음|편하게|빠르게|평지)/.exec(q.t || "") || [])[0] || NN[q.n] || "천천히";
  };
  const jn = (H) => {
    const L = H.map(nm);
    return L.every((t) => /^[\d.]+분$/.test(t)) ? L.map((t, i) => i < L.length - 1 ? t.replace("분", "") : t).join(", ") : L.join(", ");
  };
  function big(x, s, c) {
    const h = c.m.filter(nr), t = top(h);
    if (x.race || "zy".includes(x.g || "-")) return [P9.DK[Math.floor(x.d || x.dd || 0)] || nm(t), 0];
    if (s.rep > 1) {
      const k = kp(s);
      if (alt(x, s)) {
        const P = s.pair.filter((q) => q.m > 0), a = nm(P[0]);
        return [P.every((q) => nm(q) === a) ? a : P.map(nm).join(", "), s.rep];
      }
      if (x.g === "e" && RK[k.n] > 0) return ["끝에 " + nm(k), s.rep];
      if (x.g === "l" && RK[k.n] > 0) return ["사이에 " + nm(k), s.rep];
      return [nm(k), s.rep];
    }
    if (h.length > 1 && h.every((q) => q.n === t.n) && !h.every((q) => Math.abs(q.m - h[0].m) < 0.02)) {
      const u = h.length / 2;
      if (u % 1 === 0 && u > 1 && h.every((q, i) => Math.abs(q.m - h[i % u].m) < 0.02)) return [jn(h.slice(0, u)), 2];
      if (h.length < 8) return [jn(h), 0];
    }
    if (h.length > 1 && h.every((q) => q.n === t.n)) return [nm(t), h.length];
    return [(c.a.length && !c.z.length && t.n !== "z" ? "끝 " : "") + nm(t), 0];
  }
  const em = (t) => [...t].reduce((w, c) => w + (/[가-힣]/.test(c) ? 0.9 : /[\d×~]/.test(c) ? 0.56 : 0.26), 0), fw = (B) => f1(1.05 * em(B[0].replace(/<[^>]+>/g, " ")) + (B[1] > 1 ? em(String(B[1])) + 0.75 : 0) + 0.2);
  function lay(c, W) {
    const A = sum(c.a), M = sum(c.m), Z = sum(c.z), T = A + M + Z || 1, o = Math.min(1 / 3, (A + Z) / T), k = A + Z ? o / (A + Z) : 0, B = (L, w) => {
      const t = sum(L) || 1;
      let v = L.map((q) => q.m / t * w);
      const mi = Math.min(8, w / L.length * 0.6);
      for (let i = 0; i < 4; i++) {
        const lack = v.reduce((p, q) => p + Math.max(0, mi - q), 0), r = v.reduce((p, q) => p + Math.max(0, q - mi), 0);
        if (lack < 0.1 || !r) break;
        v = v.map((q) => q < mi ? mi : q - (q - mi) * lack / r);
      }
      return v;
    }, Q = [];
    let x = 0;
    [["a", A * k * W], ["m", (1 - o) * W], ["z", Z * k * W]].forEach(([p, w]) => {
      const L = c[p];
      if (!L.length) return;
      B(L, w).forEach((v, i) => {
        Q.push({ ...L[i], p, x, w: v });
        x += v;
      });
    });
    return Q;
  }
  const LV = { rest: 0.16, walk: 0.2, e: 0.3, l: 0.42, run: 0.62, w: 0.62, t: 0.7, r: 0.8, h: 1, f: 0.94, z: 0.96, y: 0.96 };
  function art(x, c, W, H, sm) {
    const Q = lay(c, W), B = H, up = (v) => B - v * (H - (sm ? 1 : 6)), one = Q.length === 1;
    let o = "";
    const G = (p, d, k) => `<path d="${d}" class="${k}" data-p="${p}"/>`;
    if (one) {
      const q = Q[0], l = x.g === "l", a = l ? [0.5, 0.86, 0.6, 0.96, 0.66] : [0.36, 0.6, 0.4, 0.62, 0.42], pts = a.map((v, i) => [W * i / 4, up(v)]), cv_ = (P) => {
        let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
        for (let i = 1; i < P.length; i++) {
          const m = (P[i - 1][0] + P[i][0]) / 2;
          d += `C${f1(m)} ${f1(P[i - 1][1])} ${f1(m)} ${f1(P[i][1])} ${f1(P[i][0])} ${f1(P[i][1])}`;
        }
        return d + `V${B}H0Z`;
      };
      if (!sm) o += G("m", cv_(pts.map(([a2, b], i) => [a2, up([0.7, 0.5, 0.9, 0.62, 0.94][i] * (l ? 1 : 0.72))])), "wq1");
      o += G("m", cv_(pts), sm ? "wq3" : "wq2");
      if (!sm) o += G("m", cv_(pts.map(([a2], i) => [a2, up([0.16, 0.3, 0.2, 0.34, 0.24][i] * (l ? 1.25 : 1))])), "wq3");
      return o;
    }
    Q.forEach((q, i) => {
      const v = LV[q.n] == null ? 0.3 : LV[q.n], h = up(v), g = sm ? 0.75 : q.w > 16 ? 1.5 : 1, x0 = q.x + (i ? g : 0), x1 = q.x + q.w - (i < Q.length - 1 ? g : 0), w = x1 - x0, k = soft(q.n) || "el".includes(q.n) && q.p !== "m" ? "wq2" : "el".includes(q.n) && c.m.some((z) => (RK[z.n] || 0) > 0) ? "wq2" : "wq3";
      if (q.n === "h") {
        const n = Q[i + 1], r2 = n && n.n === "rest" ? n.w : q.w * 0.9, X0 = q.x - (i && Q[i - 1].n === "rest" ? q.w * 0.18 : 0), X1 = Math.min(q.x + q.w + r2 + (n && Q[i + 2] ? q.w * 0.18 : 0), n && n.n === "rest" ? 1e4 : q.x + q.w + (i && Q[i - 1].n === "rest" ? Q[i - 1].w : 0)), W_ = X1 - X0, px = X0 + W_ * 0.5, hh = h + (i % 4 === 3 ? (B - h) * 0.1 : i % 4 === 1 ? 0 : (B - h) * 0.05), t_ = Math.min(W_ * 0.07, 5);
        o += G(q.p, `M${f1(px)} ${f1(hh + 1)}Q${f1(px + t_)} ${f1(hh)} ${f1(px + t_ * 1.6)} ${f1(hh + t_ * 1.6)}L${f1(X1)} ${B}H${f1(px - W_ * 0.06)}L${f1(px + W_ * 0.05)} ${f1(hh + (B - hh) * 0.45)}Z`, sm ? "wq2" : "wq2");
        o += G(q.p, `M${f1(X0)} ${B}L${f1(px - t_)} ${f1(hh + t_ * 1.3)}Q${f1(px)} ${f1(hh - 1)} ${f1(px + t_ * 0.6)} ${f1(hh + t_ * 0.6)}L${f1(px + W_ * 0.05)} ${f1(hh + (B - hh) * 0.45)}L${f1(px - W_ * 0.06)} ${B}Z`, "wq3");
        return;
      }
      if (q.n === "rest" && Q[i - 1] && Q[i - 1].n === "h") return;
      const r = Math.min(w / 2, sm ? 2 : soft(q.n) ? 4 : "fz".includes(q.n) ? w / 2 > 12 ? 12 : w / 2 : 12, (B - h) / 2);
      if (q.n === "t" || q.n === "r") {
        const s = Math.min(w * 0.16, sm ? 3 : 14);
        o += G(q.p, `M${f1(x0)} ${B}C${f1(x0 + s * 0.6)} ${B} ${f1(x0 + s * 0.5)} ${f1(h)} ${f1(x0 + s * 1.3)} ${f1(h)}H${f1(x1 - s * 1.3)}C${f1(x1 - s * 0.5)} ${f1(h)} ${f1(x1 - s * 0.6)} ${B} ${f1(x1)} ${B}Z`, "wq3");
        if (q.n === "r" && !sm && i === Q.findLastIndex((z) => z.n === "r")) o += `<path d="M${f1(x1 - s * 2)} ${f1(h)}V${f1(h - 24)}l17 6-17 6" class="wqf" data-p="m"/>`;
        return;
      }
      if (q.p !== "m" && !sm) {
        o += G(q.p, q.p === "a" ? `M${f1(x0)} ${B}V${f1(up(v * 0.55))}C${f1(x0 + w * 0.4)} ${f1(up(v * 0.5))} ${f1(x0 + w * 0.6)} ${f1(h)} ${f1(x1)} ${f1(h)}V${B}Z` : `M${f1(x0)} ${B}V${f1(h)}C${f1(x0 + w * 0.4)} ${f1(h)} ${f1(x0 + w * 0.6)} ${f1(up(v * 0.5))} ${f1(x1)} ${f1(up(v * 0.55))}V${B}Z`, k);
        return;
      }
      o += G(q.p, `M${f1(x0)} ${B}V${f1(h + r)}Q${f1(x0)} ${f1(h)} ${f1(x0 + r)} ${f1(h)}H${f1(x1 - r)}Q${f1(x1)} ${f1(h)} ${f1(x1)} ${f1(h + r)}V${B}Z`, k);
    });
    return o;
  }
  const pc = (x, q) => {
    const b = !P9.novice(S.me9 || {}) && q.n !== "h" && !soft(q.n) && q.n !== "run" ? T9.pb(q.n, x.dd || x.d || (S.me9 || {}).dist || 10, q.m) : "";
    return x.rt && "zy".includes(q.n) ? P9.ms(x.rt / P9.DM[Math.floor(x.dd || x.d || 10)] * 1e3) : x.i && x.i.v && R9.pt ? R9.pt(x, q.n, q.m) : b;
  }, fl = (q) => P9.FEEL[q.n === "run" ? "w" : q.n] || P9.FEEL.e;
  function cells(x, s, c, B) {
    if (c.w || !c.a.length && !c.z.length && c.m.length < 2) return [];
    const h = c.m.filter(nr), A = alt(x, s), t = s.rep > 1 ? kp(s) : top(h), r = c.m.find((q) => soft(q.n)), ot = s.rep > 1 && s.pair.find((q) => nr(q) && q !== kp(s)), o = [], rm = (v) => hm9_(Math.round(v)), za = Math.round(sum(c.a)), zz = Math.round(sum(c.z)), tt = Math.round(sum(c.a) + sum(c.m) + sum(c.z));
    if (c.a.length) o.push(["a", nn(x, c.a[0]), rm(sum(c.a)), "", c.a[0]]);
    const mm = rm(tt - za - zz), lm = x.g === "l" && s.rep > 1 && t.n !== "l", d = A || lm ? "" : t.n === "h" && r ? `${nm(t)} 오르고 ${ot ? mn(ot.m) + " 달리고 " : ""}${mn(r.m)} ${ot ? "쉬기" : "걷기"}` : r ? `${x.g === "e" ? "걷기" : "휴식"} ${mn(r.m)}` : ot ? `사이에 ${mn(ot.m)} ${nn(x, ot)}` : "";
    o.push(["m", A ? "번갈아" : lm ? "오래" : x.g === "e" && RK[t.n] > 0 ? "짧게 빠르게" : nn(x, t), mm === B[0].replace("끝 ", "") && !(B[1] > 1) ? "" : mm, d, lm ? s.pair.find((q) => q.n === "l") || t : t, A]);
    if (c.z.length) o.push(["z", NN[c.z[0].n] || "천천히", rm(sum(c.z)), "", c.z[0]]);
    return o.length > 1 ? o : [];
  }
  const hm9_ = (m) => m < 60 ? m + "분" : `${Math.floor(m / 60)}시간${m % 60 ? " " + m % 60 + "분" : ""}`, on = (x) => T9.cv(x.g);
  let K = 0;
  const L300 = () => S.fs === "big", pl = (x, t) => {
    const p = t && pc(x, t);
    return p ? `<em>1km에 ${p}</em>` : "";
  };
  function panel(x) {
    const s = sg(x);
    if (!s) return "";
    const c = cut(s), B = big(x, s, c), h = c.m.filter(nr), t = s.rep > 1 ? kp(s) : top(h), A = alt(x, s), C = cells(x, s, c, B), p = pc(x, t), wk = c.w && s.pair.find((q) => q.n === "walk"), so = !C.length && c.m.length === 1 && p && p.includes("~"), mix = "el".includes(x.g || "-") && s.rep > 1 && !wk && RK[t.n] > 0;
    if (so) B[0] = p.replace(" ~ ", "<i>~</i>");
    const pr = x.g === "z" && x.pid != null && T9.pr9 ? T9.pr9(x.pid) : null, tn = pr && pr.p && x.dd && Math.floor(x.dd) < pr.p.dist ? Math.floor(x.dd) : 0, by = s.rep > 1 && x.g === "e" && !mix && !wk ? nn(x, t) + ", " : "";
    const sub = A || mix && x.g === "l" ? s.pair.filter((q) => q.m > 0).map((q) => `<span>${nn(x, q)} ${nm(q)}${pl(x, q)}</span>`).join("") : mix ? `${fl({ n: x.g })}${pl(x, { n: x.g, m: 45 })}` : wk ? `사이에 ${mn(wk.m)} 걷기` : tn ? `<span>${tn === 10 && pr.p.dist === 42 ? "풀코스는 몸에 부담이 커서" : "지금 뛰는 양에 맞춰"} ${P9.DK[tn]}로 재요</span>${pl(x, t)}` : `${so ? "<em>1km에</em>" : ""}${by}${fl(t)}${so ? "" : pl(x, t)}`;
    const col = C.length && (L300() || C.some((q) => /시간/.test(q[2])));
    return `<div class="wq9" style="--wc:${on(x)}" data-wp="${++K}"><div class="wq9h"><b style="--fw:${fw(B)}">${B[0]}${B[1] > 1 ? `<i>×</i>${B[1]}` : ""}</b><span>${sub}</span></div><svg viewBox="0 0 350 104" aria-hidden="true">${art(x, c, 350, 104)}</svg>${C.length ? `<div class="wq9c n${C.length}${col ? " col" : ""}">${C.map(([k, n, m, d, q, al]) => `<button class="c${k}" data-k="${k}" aria-pressed="false" data-n="${n}" data-f="${esc(al ? s.pair.filter((z) => z.m > 0).map((z) => nn(x, z) + " " + nm(z)).join(", ") : fl(q))}" data-q="${al ? "" : esc(pc(x, q))}"><small>${n}</small>${m ? `<b>${m}</b>` : ""}${d ? `<em>${d}</em>` : ""}</button>`).join("")}</div>` : ""}</div>`;
  }
  const small = (x, h = 24) => {
    const s = x.g ? sg(x) : null;
    if (!s) return "";
    const W = 236;
    return `<svg class="wq9s" style="--wc:${on(x)};height:${h}px" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true">${art(x, cut(s.rep > 16 ? { ...s, rep: 16 } : s), W, h, 1)}</svg>`;
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".wq9c button");
    if (!b) return;
    const w = b.closest(".wq9"), k = b.dataset.k, o = w.dataset.on === k, h = w.querySelector(".wq9h");
    w._h = w._h || h.innerHTML;
    w.querySelectorAll(".wq9c button").forEach((q) => q.setAttribute("aria-pressed", !o && q === b));
    if (o) {
      delete w.dataset.on;
      h.innerHTML = w._h;
    } else {
      w.dataset.on = k;
      h.innerHTML = `<b style="--fw:${b.dataset.q ? 6 : fw([b.dataset.n, 0])}">${b.dataset.q ? b.dataset.q.split(/ ?~ ?/)[0] + (b.dataset.q.includes("~") ? `<i>~</i>${b.dataset.q.split(/ ?~ ?/)[1]}` : "") : b.dataset.n}</b><span>${b.dataset.f}${b.dataset.q ? "<em>1km에</em>" : ""}</span>`;
    }
  });
  return { panel, small, cut, sg, sum };
})();
