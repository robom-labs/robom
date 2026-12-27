window.GX = (() => {
  const f1 = (v) => +v.toFixed(1), hm = (m) => {
    m = Math.round(m);
    return m < 60 ? m + "분" : `${Math.floor(m / 60)}시간${m % 60 ? " " + m % 60 + "분" : ""}`;
  }, hh = (s) => P9.hms(Math.round(s));
  function data(p, W, o = {}) {
    const n = W.length, time = p.aim !== "mine" && !!(p.now && p.goal && (p.aim === "time" || p.aim === "race" && p.rec)), L = [], bar2 = W.map((w) => w.R.reduce((s, r) => s + r.m, 0)), cnt = W.map((w) => w.R.length);
    let a, b, fmt, more = [];
    if (time) {
      const lo = (w) => P9.est(p, w).lo, e = lo(n);
      a = p.now;
      b = p.goal;
      fmt = hh;
      for (let w = 0; w <= n; w++) L.push(!w ? a : w >= n ? e : a - (a - e) * (n < 6 ? w / n : Math.pow(w / n, 0.84)));
      if (o.lv) L.splice(0, L.length, ...o.lv);
      const all = p.race ? [] : P9.wksOf(p), mx = Math.max(n, ...all);
      for (let w = n + 2; w <= mx; w += 2) more.push([w, Math.min(e, lo(w))]);
    } else {
      const go = p.aim === "go";
      let t = go ? p.can || 1 : Math.min(p.can || 30, o.start || p.max || 30);
      const s0 = t;
      L.push(t);
      W.forEach((w, i) => {
        const r = w.R.find((r2) => r2.lg) || w.R[w.R.length - 1];
        const v = go ? r.g === "w" ? r.run : r.m : w.lm || r.m;
        t = Math.max(t, v || 0);
        L.push(t);
      });
      a = s0;
      b = L[L.length - 1];
      o.end = b;
      o.s0 = s0;
      fmt = (v) => hm(v);
      if (b <= a || p.aim === "mine") {
        o.wk = 1;
        t = 0;
        L.length = 0;
        bar2.forEach((m) => {
          t = Math.max(t, m);
          L.push(t);
        });
        L.unshift(L[0] * 0.94);
        a = L[0];
        b = t;
      }
    }
    const tap = time || n > 8 ? Math.min(2, Math.max(1, p.dist === 42 ? 3 : p.dist === 21 ? 2 : 1)) : 1, nov = P9.novice(p), c1 = nov ? Math.max(1, W.findIndex((w) => w.R.every((r) => r.g !== "w"))) : Math.max(1, Math.ceil((n - tap) * 0.34));
    const ph = W.map((_, i) => i >= n - tap ? 2 : i < (c1 < 0 ? n : c1) ? 0 : 1), nm = nov ? p.aim === "go" ? ["달리기와 걷기", "이어 뛰기", "마무리"] : ["달리기와 걷기", "거리 늘리기", "마무리"] : time ? ["몸 만들기", "속도 올리기", "마무리"] : ["몸 만들기", "거리 늘리기", "마무리"];
    let pr = null;
    try {
      pr = T9.st9().L.find((x) => x.p === p && !x.mine) || null;
    } catch (e) {
    }
    const off2 = !!(pr && (pr.st === "wait" || pr.st === "on" && pr.start > TODAY)), nw = off2 ? null : o.now, nx = p.next || pr && pr.next;
    let st = p.aim === "mine" ? null : GR.stages(null, W, p);
    if (st && pr) st = GR.keep(pr, W, st, off2 ? null : nw ?? (pr.st === "done" ? n - 1 : null));
    return { W, st, wait: off2, pid: pr ? pr.id : null, next: time && nx < p.goal && nx > p.goal * 0.6 ? peaks(p, p.goal, nx) : null, fin: !!(pr && st && pr.sn >= st.length), nv: o.wk ? 1 : 0, end: (() => {
      const q = W[n - 1] && W[n - 1].R.find((r) => r.g === "y" || r.g === "z");
      return q && p.aim !== "go" ? q.m : o.end;
    })(), dk: !time && p.aim !== "go" ? P9.DK[p.dist] : "", s0: o.s0, unk: !time && p.est ? P9.DK[p.dist] : "", go: p.aim === "go", wk: o.wk ? 1 : 0, n, mw: Math.max(n, ...more.map((q) => q[0])), time, a, b, L, more, bar: bar2, cnt, ph, nm, fmt, ez: W.map((w) => !!w.ez), now: nw, did: o.did || null, real: o.real || null };
  }
  const VW = 350, STP = { 5: 10, 10: 15, 21: 30, 42: 60 };
  const peaks = (p, now, goal) => {
    const s = STP[p.dist] || 15;
    return P9.split({ ...p, now, goal }).map((v, i, L) => i === L.length - 1 ? goal : Math.ceil(v / s) * s);
  };
  function geo(D, H2, o = {}) {
    const T = o.t ?? 54, LB = o.lb ?? 118, B = H2 - 26, X0 = 16, X1 = VW - 16, x = (w) => X0 + (X1 - X0) * w / D.mw, best = D.time ? Math.min(D.b, ...D.L, ...D.more.map((q) => q[1])) : Math.max(D.b, ...D.L), sp = (D.time ? D.a - best : best - D.a) || 1, far = D.time && D.a - D.b > 1.9 * (D.a - Math.min(...D.L)), top = far ? D.a - 1.9 * (D.a - Math.min(...D.L)) : best, y = (v) => {
      const k = (D.time ? D.a - v : v - D.a) / ((D.time ? D.a - top : sp) || 1);
      return LB - Math.max(0, Math.min(1, k)) * (LB - T);
    };
    return { T, LB, B, X0, X1, x, y, far };
  }
  const curve = (Q) => {
    if (Q.length < 2) return "";
    const sl = Q.slice(1).map((q, i) => (q[1] - Q[i][1]) / (q[0] - Q[i][0] || 1)), tn = Q.map((_, i) => !i ? sl[0] : i === Q.length - 1 ? sl[i - 1] : sl[i - 1] * sl[i] <= 0 ? 0 : 2 * sl[i - 1] * sl[i] / (sl[i - 1] + sl[i]));
    return Q.map((q, i) => {
      if (!i) return `M${f1(q[0])} ${f1(q[1])}`;
      const p = Q[i - 1], h = (q[0] - p[0]) / 3;
      return `C${f1(p[0] + h)} ${f1(p[1] + h * tn[i - 1])} ${f1(q[0] - h)} ${f1(q[1] - h * tn[i])} ${f1(q[0])} ${f1(q[1])}`;
    }).join("");
  };
  let uid = 0;
  const H = 252, OP = { t: 78, lb: 206 }, BS = H - 28;
  const gl_ = (v) => {
    v = Math.round(v);
    const h = Math.floor(v / 3600), m = Math.floor(v % 3600 / 60), x = v % 60;
    return (h ? h + "시간 " : "") + (m ? m + "분" : "") + (x ? " " + x + "초" : "");
  }, tw = (t, z) => [...t].reduce((q, c) => q + (/[가-힣]/.test(c) ? z * 0.93 : c === " " ? z * 0.27 : z * 0.6), 0);
  const short = (D) => D.time && D.L[D.n] > D.b + 20;
  const say = (D, w) => w == null ? D.now != null ? [`${D.now + 1}주차`, D.fmt(D.real || D.L[D.now + 1])] : [`${D.n}주 뒤${D.wk ? " 한 주에" : D.time ? "" : D.go ? " 이어서" : " 한 번에"}`, D.fmt(D.L[D.n])] : [`${w}주차, ${D.cnt[w - 1]}번 ${hm(D.bar[w - 1])}`, D.fmt(D.L[w])];
  function call(D, w, x, y) {
    const [a, b] = say(D, w), W_ = Math.max(tw(a, 14), tw(b, 34)), c = Math.max(16 + W_ / 2, Math.min(VW - 16 - W_ / 2, x));
    return `<g class="gxk"><text x="${f1(c)}" y="${f1(y - 54)}" text-anchor="middle" class="gx1">${a}</text><text x="${f1(c)}" y="${f1(y - 19)}" text-anchor="middle" class="gx2">${b}</text></g>`;
  }
  function svg(D, k = 1, from = null, w = null, num = null) {
    const g = geo(D, H, OP), id = "gx" + ++uid, Q = D.L.map((v, i) => [g.x(i), g.y(v)]);
    if (from) Q.forEach((q, i) => {
      const s = from[Math.round(i / (Q.length - 1) * (from.length - 1))];
      q[1] = s + (q[1] - s) * k;
    });
    const E = Q[D.n], R = D.more.map((q) => [g.x(q[0]), g.y(q[1])]), no = short(D), gy = no ? Math.max(16, Math.min(g.far ? g.T - 8 : g.y(D.b), E[1] - 74)) : g.y(D.b), at = (v) => {
      const i = Math.floor(v), r = v - i;
      return i >= D.n ? E : [Q[i][0] + (Q[i + 1][0] - Q[i][0]) * r, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * r];
    }, now = D.now != null ? Math.min(D.n, D.now + 0.5) : null, P = w != null ? Q[w] : now != null ? at(now) : E, past = now == null ? null : [...Q.slice(0, Math.floor(now) + 1), at(now)], A = (L) => `${curve(L)}L${f1(L[L.length - 1][0])} ${BS}L${f1(L[0][0])} ${BS}Z`;
    const kx = P[0], ky = P[1], cl = call(D, w, kx, ky), gt = `목표 ${D.time ? gl_(D.b) : D.fmt(D.b)}`, gl = no || now != null, gr = gl && kx < VW * 0.5;
    const sta = `지금 ${D.time ? gl_(D.a) : D.fmt(D.a)}`;
    return `<svg class="gxs" viewBox="0 0 ${VW} ${H}" role="img" aria-label="${D.time ? `지금 ${D.fmt(D.a)}, ${D.n}주 뒤 ${D.fmt(D.L[D.n])}, 목표 ${D.fmt(D.b)}` : `${D.n}주 동안 ${D.fmt(D.a)}에서 ${D.fmt(D.b)}까지`}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--act)" stop-opacity=".34"/><stop offset="1" stop-color="var(--act)" stop-opacity="0"/></linearGradient></defs>
<path d="${A(past || Q)}" fill="url(#${id})"/>${gl ? `<path d="M${g.X0} ${f1(gy)}H${g.X1}" stroke="var(--ink)" stroke-opacity=".4" stroke-width="1.500" stroke-dasharray=".1 6" stroke-linecap="round"/>` : ""}
${R.length ? `<path d="${curve([E, ...R])}" fill="none" stroke="var(--act)" stroke-width="3.500" stroke-opacity=".4" stroke-linecap="round" stroke-dasharray=".1 8"/>` : ""}
<path d="${curve(Q)}" fill="none" stroke="var(--act)" stroke-width="7" stroke-opacity="${past ? 0.26 : 1}" stroke-linecap="round"/>${past ? `<path d="${curve(past)}" fill="none" stroke="var(--act)" stroke-width="7" stroke-linecap="round"/>` : ""}
<circle cx="${g.X0}" cy="${f1(Q[0][1])}" r="6.500" fill="var(--bg)" stroke="var(--act)" stroke-width="4"/>${past ? `<circle cx="${f1(E[0])}" cy="${f1(E[1])}" r="6.500" fill="var(--bg)" stroke="var(--act)" stroke-width="4"/>` : ""}${w != null ? `<path d="M${f1(kx)} ${f1(ky)}V${BS}" stroke="var(--act)" stroke-width="1.500" stroke-opacity=".6"/>` : ""}<circle cx="${f1(kx)}" cy="${f1(ky)}" r="10" fill="var(--act)" stroke="var(--bg)" stroke-width="4"/>
${gl ? `<text x="${gr ? g.X1 : g.X0}" y="${f1(gy - 9)}" text-anchor="${gr ? "end" : "start"}" class="gxg">${gt}</text>` : ""}${num != null ? cl.replace(/(class="gx2">)[^<]*/, "$1" + D.fmt(num)) : cl}
<text x="${g.X0 - 4}" y="${H - 7}">${D.wk ? "지금" : sta}</text></svg>`;
  }
  const store = {};
  let prev = null;
  const html = (D, k = "g") => {
    store[k] = D;
    if (D.st && D.st.length > 1) return `<div class="gx9r" data-gr="${k}">${GR.road(D, k)}</div>`;
    return `<div class="gx" data-gx="${k}" tabindex="0">${svg(D)}</div>`;
  };
  const ys = (D) => {
    const g = geo(D, H, OP);
    return D.L.map((v) => g.y(v));
  }, put = (e, D, ...q) => {
    e.innerHTML = svg(D, ...q);
  };
  function mount(root = document) {
    root.querySelectorAll(".gx").forEach((e) => {
      const D = store[e.dataset.gx];
      if (!D || e._m) return;
      e._m = 1;
      const key = JSON.stringify([D.L.map((v) => Math.round(v)), D.n, D.b]), p = prev;
      prev = { key, ys: ys(D), k: e.dataset.gx, v: D.L[D.n], t: D.time };
      if (!p || p.k !== e.dataset.gx || p.key === key || p.t !== D.time || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
      const t0 = performance.now(), v0 = p.v, v1 = D.L[D.n], step = (t) => {
        if (!e.isConnected || e._s) return;
        const q = Math.min(1, Math.max(0, (t - t0) / 400)), k = 1 - (1 - q) ** 3;
        q < 1 ? put(e, D, k, p.ys, null, D.now == null ? v0 + (v1 - v0) * k : null) : put(e, D);
        if (q < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  const set = (e, D, w) => {
    if (e._w === w) return;
    e._s = 1;
    e._w = w;
    put(e, D, 1, null, w);
  }, off = (e) => {
    const D = store[e.dataset.gx];
    if (!D || e._w == null) return;
    e._s = 0;
    e._w = null;
    put(e, D);
  };
  function scrub(e, cx) {
    const D = store[e.dataset.gx];
    if (!D) return;
    const r = e.getBoundingClientRect(), g = geo(D, H, OP);
    set(e, D, Math.max(1, Math.min(D.n, Math.round(((cx - r.left) / r.width * VW - g.X0) / (g.X1 - g.X0) * D.mw))));
  }
  let cur_ = null;
  document.addEventListener("pointerdown", (e) => {
    const g = e.target.closest && e.target.closest(".gx");
    if (!g) return;
    cur_ = g;
    scrub(g, e.clientX);
  });
  document.addEventListener("pointermove", (e) => {
    if (cur_) scrub(cur_, e.clientX);
  });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, () => {
    const g = cur_;
    cur_ = null;
    if (g) setTimeout(() => {
      if (cur_ !== g && g.isConnected) off(g);
    }, 1200);
  }));
  document.addEventListener("keydown", (e) => {
    const g = e.target.classList && e.target.classList.contains("gx") && e.target;
    if (!g || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const D = store[g.dataset.gx];
    set(g, D, Math.max(1, Math.min(D.n, (g._w || D.n) + (e.key === "ArrowLeft" ? -1 : 1))));
    e.preventDefault();
  });
  const segs = (D) => D.st && D.st.length > 1 ? D.st : D.W.map((_, i) => ({ a: i, b: i })), nowW = (D) => D.now == null ? -1 : Math.min(D.n - 1, Math.floor(D.now)), cur = (D, S) => S.findIndex((s) => nowW(D) >= s.a && nowW(D) <= s.b);
  const bar = (D, S) => {
    const w = nowW(D);
    return `<span class="sbr">${S.map((s) => {
      const k = w < s.a ? 0 : w > s.b ? 1 : (w - s.a + 0.6) / (s.b - s.a + 1);
      return `<i style="flex:${s.b - s.a + 1}">${k ? `<b style="width:${f1(k * 100)}%"></b>` : ""}</i>`;
    }).join("")}</span>`;
  };
  const tent = (n, on) => `<span class="tnt9 ${on ? "" : "off"}"><img src="img/mt_k${on ? 1 : 0}.webp" alt="">${GR.no(n)}</span>`;
  function mini(D) {
    const S = segs(D), c = cur(D, S);
    return D.st && D.st.length > 1 ? `<span class="mn9">${tent((c < 0 ? 0 : c) + 1, c >= 0)}<small>${S[c < 0 ? 0 : c].n}</small></span>` : `<span class="mn9 nb">${bar(D, S)}</span>`;
  }
  function strip(D) {
    const S = segs(D), c = Math.max(0, cur(D, S)), n = S[c + 1];
    return `<span class="srp9">${D.st && D.st.length > 1 ? `<span class="srp9r">${tent(c + 1, cur(D, S) >= 0)}<b>${S[c].n}</b><small>${n ? `다음 ${n.n}` : "마지막 단계"}</small></span>` : ""}${bar(D, S)}</span>`;
  }
  return { peaks, store, strip, data, html, mount, mini, svg, hm };
})();
