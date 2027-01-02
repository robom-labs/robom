(() => {
  const G = PG5, { bk, row5, pw, wsum, msum, dsum, left, rk, kv, clk, NM, W7, WD } = G, wide = () => WB5(), on = () => T9.on9() || T9.st9().L.find((x) => x.df && x.st === "on"), pl = (pr, i) => !pr || !pr.pl || !!pr.pl[i], MM = (k) => +k.slice(5, 7), md_ = (k) => `${MM(k)}월 ${+k.slice(8)}일`, f1 = (v) => String(Math.round(v * 10) / 10), dn1 = (k) => (Plan.d[k] || []).filter((x) => x.done && !x.sk).reduce((t, x) => t + ((v) => !wide() && v >= 2 ? Math.round(v) : v)(kv(x)), 0), un = (pr) => pr && pr.p.nv ? "분" : "km";
  const TB = [["prog", "내 계획"], ["run", "러닝"], ["str", "헬스"]];
  T9.tabs = (o) => {
    const k0 = o === "cal" ? "prog" : o, pr = k0 === "prog" && !wide() && on();
    return `<div style="height:8px"></div><div class="seg" role="tablist">${TB.map(([k, n]) => `<button role="tab" aria-selected="${k0 === k}" class="${k0 === k ? "on" : ""}" ${a("tt", k)}>${n}</button>`).join("")}${!wide() && k0 !== "str" && (on() || {}).lv && window.CT10 ? CT10.btn() : ""}${wide() && pr && pr.lv && !G.pln ? `<span class="f1"></span><button class="w7g gl7" aria-label="목표 바꾸기, ${gn(pr.p)}" ${a("g7e")}>${gs(pr.p).length > 9 ? gs(pr.p).split(" ").pop() : gs(pr.p)}${ic("right", 16)}</button>` : ""}</div>`;
  };
  const TG = (o) => !wide() ? `<button class="w7tg1" ${a("tt", o === "prog" ? "cal" : "prog")}>${ic("cal", 18)}${o === "prog" ? "월간" : "주간"}</button>` : `<div class="w7tg" role="tablist" aria-label="내 계획">${[["prog", "주간"], ["cal", "월간"]].map(([k, n]) => `<button role="tab" aria-selected="${o === k}" class="${o === k ? "on" : ""}" ${a("tt", k)}>${n}</button>`).join("")}</div>`;
  const sp2 = (ks) => `${MM(ks[0])}.${+ks[0].slice(8)}~${MM(ks[0]) === MM(ks[6]) ? "" : MM(ks[6]) + "."}${+ks[6].slice(8)}`, gs = (p) => p.nv ? p.run >= 30 ? "쉬지 않고" : `달리기 ${SGN[p.run || 1.5][0]}분` : `${NM[p.dist]} ${p.dist < 21 && p.goal % 60 === 0 ? p.goal / 60 + "분" : clk(p.goal).replace(/(:\d\d):00$/, "$1")}`;
  const lab = (ks) => ks.includes(TODAY) ? "이번 주" : ks[0] === T9.kn(TODAY, 7 - (T9.dw(TODAY) + 1) % 7) ? "다음 주" : ks[6] < TODAY && ks[6] >= T9.kn(TODAY, -7) ? "지난주" : "", spn = (ks) => `${md_(ks[0])}~${MM(ks[0]) === MM(ks[6]) ? "" : MM(ks[6]) + "월 "}${+ks[6].slice(8)}일`;
  const gn = (p) => p.nv ? stg(p.run) : p.fn ? NM[p.dist] + " 완주" : NM[p.dist] + " " + clk(p.goal);
  let TL = null;
  const SG = [1.5, 1, 2, 3, 5, 10, 15, 20, 30], SGN = { 1.5: [1, 2], 1: [1, 1], 2: [2, 1], 3: [3, 1], 5: [5, 1], 10: [10, 2], 15: [15, 2], 20: [20, 2] }, stg = (r) => r >= 30 ? "쉬지 않고" : `달리기 ${SGN[r || 1.5][0]}분, 걷기 ${SGN[r || 1.5][1]}분`;
  const pk = (k, x) => x.k !== "run" || x.sk ? 0 : !wide() && ((T9.on9() || {}).p || {}).nv ? kv(x) : x.fd ? x.done ? kv(x) : 0 : x.done && !wide() && !((T9.on9() || {}).p || {}).nv ? kv(x) : x.done ? Math.max(0, x.pkm != null ? x.pkm : x.src === "p9" || x.pid ? kv({ ...x, did: void 0, dk: void 0, done: 0 }) : x.pl ? kv({ ...x, did: void 0, dk: void 0 }) : 0) : kv(x), ps = (ks) => G.r1(ks.reduce((t, k) => t + (Plan.d[k] || []).reduce((q, x) => q + G.r1(pk(k, x)), 0) + Math.round(S.races.length ? G.rkm(k) : 0), 0));
  const lost7 = (pr) => {
    const b = !wide() && pr && brk7(pr, !!pr.p.nv);
    if (!b) return [];
    const e = b.r, s = b.L || T9.kn(b.r, -b.n);
    return Object.keys(Plan.d).filter((k) => k < TODAY && k < e && k > s && runk(k) && !(Plan.d[k] || []).some((x) => x.k === "run" && x.done));
  };
  const wt = (pr, i) => {
    const t = (pr.tg || {})[i];
    const s = ps(T9.ks7(pr, i));
    if (window.NM7 && NM7.on(T9.ks7(pr, i)[0])) return s; // 손으로 적은 주는 보이는 날의 합(374)
    if (0) {
      const Z = lost7(pr), K = T9.ks7(pr, i).filter((k) => Z.includes(k));
      if (K.length) return s - ps(K);
    }
    if (pr.p.nv) return s;
    return t != null ? Math.max(t, s) : s;
  };
  const wsh = (pr, i) => pr.p.nv ? 0 : Math.max(0, wt(pr, i) - ps(T9.ks7(pr, i))), wsm = (pr, i, m) => {
    const g = wsh(pr, i);
    if (!g) return 0;
    const K = T9.ks7(pr, i), a2 = G.ym(K[0]), b = G.ym(K[6]);
    if (a2 === b) return a2 === m ? g : 0;
    const x = Math.round(g * K.filter((k) => G.ym(k) === a2).length / 7);
    return m === a2 ? x : m === b ? g - x : 0;
  }, mws = (pr, m, fx) => pr ? Object.keys(pr.tg || {}).reduce((t, i) => t + (fx && !((pr.wk || {})[i] || {}).fx ? 0 : wsm(pr, +i, m)), 0) : 0;
  const mt = (pr, m) => {
    const v = S.races.length && G.rcs().some((r) => [-14, 0, 7].some((z) => G.ym(T9.kn(r.d, z)) === m)) ? null : (pr && pr.mk7 || {})[m], s = ps([...new Set(Object.keys(Plan.d).concat(!wide() && S.races.length ? G.rcs().map((r) => r.d).filter((d) => d >= TODAY) : []))].filter((k) => G.ym(k) === m)) + mws(pr, m) - (wide() ? 0 : ps(lost7(pr).filter((k) => G.ym(k) === m)));
    return v != null ? Math.max(v, s) : s;
  };
  const lft = (pr, i) => T9.ks7(pr, i).filter((k) => k >= TODAY).reduce((t, k) => t + (Plan.d[k] || []).filter((x) => x.k === "run" && !x.done && !x.sk).reduce((q, x) => q + kv(x), 0), 0), cap7 = (pr, i) => {
    const f = (pr.fb || {})[i];
    return Math.max(0, Math.max(5, Math.ceil((f ? f[0] : lft(pr, i)) * 0.5)) - (f ? f[1] : 0));
  }, use7 = (pr, i, n, b) => {
    const F = pr.fb = pr.fb || {};
    F[i] = F[i] || [b, 0];
    F[i][1] += Math.max(0, Math.round(n));
  }, fillw = (pr, i, sh) => ((c) => sh - c <= 1 ? sh : c)(cap7(pr, i)), easy7 = (pr, i) => G.rcf(pr, i) < 1 || !wide() && ((b) => !!b && !pr.p.nv && (gpf(pr, i, b) < 1 || ((pr.wk || {})[i] || {}).nb != null))(brk7(pr)) || !!pr.off && ((ks) => pr.off[0] <= ks[6] && T9.kn(pr.off[1], 14) > ks[0])(T9.ks7(pr, i));
  const own = (pr, fn) => fn();
  {
    const o = T9.say9;
    T9.say9 = (t, u, b) => o(t, u, !wide() && b && b[0] === "앞으로 계속" ? void 0 : b);
  }
  const KEYS = ["days", "hard", "long", "rt", "lk", "ht", "hm", "hi", "dk", "mm", "run", "mn", "km", "fz", "nb", "n1", "ev", "jg", "al", "eq", "px", "kp"], get = (pr, i) => {
    const q = JSON.parse(JSON.stringify(pw(pr, i))), g = G.gen(q, i);
    q.ht = { ...q.ht || {} };
    const m = {}, h = {};
    g.R.forEach((x) => {
      if (x.ev) return;
      if ("tfhr".includes(x.g)) {
        q.ht[x.d] = x.g;
        h[x.d] = { g: x.g, m: x.m, i: x.i };
      } else if (x.g !== "w") m[x.d] = rk(q, x);
    });
    q.days = q.days.slice();
    q.hard = q.nv ? [] : q.al && !wide() ? [.../* @__PURE__ */ new Set([...G.hdD(q), ...q.long])].sort((x, y) => x - y) : G.hdD(q).slice();
    if (!wide() && q.dk && !q.nv) g.R.forEach((x) => {
      if (q.dk[x.d] != null && "el".includes(x.g)) q.dk[x.d] = rk(q, x);
    });
    q.fz = { K: q.km, m, h };
    if (!wide() && q.ev && !q.ev.z) q.ev = {}; // 나눠 둔 두 번째 러닝은 위에서 그날 거리로 합쳐졌다
    return q;
  }, put = (pr, i, q) => {
    q.n = q.days.length;
    const o = { fx: 1, ...G.rfs(pr, i) };
    {
      const k = ((pr.wk || {})[i] || {}).ks;
      if (k) o.ks = k;
    }
    KEYS.forEach((k) => {
      if (q[k] !== void 0) o[k] = q[k];
    });
    if (o.fz) o.fz = { K: q.km, m: o.fz.m, h: o.fz.h };
    pr.wk = pr.wk || {};
    pr.wk[i] = o;
    if (pr.nx) for (const k in pr.nx) if (wi(pr, k) === i) delete pr.nx[k];
    G.blk(pr, i, i + 1);
  }, wi = (pr, k) => Math.floor((pd(k) - pd(T9.w0(pr)) + 36e5) / 6048e5), tot = (q, i) => G.gen(q, i, q.km).km;
  const slot = (q, i, d) => {
    const x = G.gen(q, i).R.find((x2) => x2.d === d);
    return x && { g: x.lg ? "l" : x.g, m: x.m, k: rk(q, x), hm: (q.hm || {})[d] };
  };
  const drop = (q, i, d) => {
    const s = slot(q, i, d);
    if (!s) return;
    q.days = q.days.filter((x) => x !== d);
    q.hard = q.hard.filter((x) => x !== d);
    ["ht", "hm", "dk", "mm", "ev", "kp"].forEach((k) => q[k] && delete q[k][d]);
    if (q.long[0] === d) {
      const E = q.days.filter((x) => !q.hard.includes(x));
      if (!wide() && E.length) delete q.al;
      if (!wide() && !E.length && q.days.length && !q.nv) {
        q.al = 1;
        const z = q.days[q.days.length - 1], h = q.fz.h && q.fz.h[z];
        if (h) {
          q.ht = { ...q.ht, [z]: h.g };
          q.hm = { ...q.hm || {}, [z]: h.m };
        }
      }
      q.long = [E.length ? E.sort((a2, b) => (q.fz.m[b] || 0) - (q.fz.m[a2] || 0))[0] : q.days[q.days.length - 1]];
      if (!wide() && E.length && !(q.kp && q.kp[q.long[0]] === "l")) q.n1 = [.../* @__PURE__ */ new Set([...q.n1 || [], q.long[0]])];
    }
    q.km = Math.max(q.nv ? 0 : 2, q.km - s.k);
    if (q.nv) q.km = q.days.length * q.mn;
    return s;
  };
  const add = (q, i, d, s) => {
    q.days = [...q.days.filter((x) => x !== d), d].sort((a2, b) => a2 - b);
    if ("tfhr".includes(s.g)) {
      q.hard = [...q.hard.filter((x) => x !== d), d].sort((a2, b) => a2 - b);
      q.ht = { ...q.ht || {}, [d]: s.g };
      q.hm = { ...q.hm || {}, [d]: Math.max(30, s.m) };
    } else {
      q.mm = { ...q.mm || {}, [d]: s.m };
      if (s.g === "l" && !q.nv && !wide() && !G.gen(q, i).R.some((x) => x.lg)) {
        q.long = [d];
        delete q.al;
        q.n1 = (q.n1 || []).filter((x) => x !== d);
      }
    }
    q.km += s.k;
    if (q.nv) q.km = q.days.length * q.mn;
  };
  const mvd = (q, o, n) => {
    const has = q.days.includes(n), f = (x) => x === o ? n : x === n ? o : x;
    ["days", "hard", "long"].forEach((k) => q[k] = q[k].map(f).sort((a2, b) => a2 - b));
    ["n1", "nb"].forEach((k) => {
      if (q[k] && !wide()) q[k] = q[k].map(f);
    });
    ["ht", "hm", "dk", "mm", "ev", "kp"].forEach((k) => {
      if (q[k]) {
        const z = {};
        for (const d in q[k]) z[f(+d)] = q[k][d];
        q[k] = z;
      }
    });
    ["m", "h"].forEach((n2) => {
      const z = {};
      for (const d in q.fz[n2] || {}) z[f(+d)] = q.fz[n2][d];
      q.fz[n2] = z;
    });
    return has;
  };
  const runk = (k) => (Plan.d[k] || []).find((x) => x.k === "run" && !x.sk), mine7 = (x) => x && x.src === "p9" && !x.hd;
  const gN = (x) => x.lg ? "l" : x.g, kpL = (pr, i, q) => {
    const K = T9.ks7(pr, i);
    W7.forEach((d, j) => {
      const x = runk(K[j]);
      if (mine7(x) && gN(x) === "l" && !(q.kp || {})[d]) q.kp = { ...q.kp || {}, [d]: "L" };
    });
  }, kpD = (q, d, g) => {
    if (q.nv || wide() || g === "w") return;
    q.kp = { ...q.kp || {}, [d]: g };
    if (g === "e" && q.hard.includes(d)) {
      q.hard = q.hard.filter((x) => x !== d);
      ["ht", "hm"].forEach((k) => q[k] && delete q[k][d]);
    }
  };
  /** 입문: 그 주의 뛰는 날. 분을 고쳐 옮긴 날도 보이는 그대로(571). 쉬는 날과 대회 날은 계획대로 */
  const nvD = (pr, i) => {
    const D = new Set(get(pr, i).days);
    T9.ks7(pr, i).forEach((k) => {
      if (k < TODAY || NM7.resting(k) || NM7.race(k)) return;
      const R = (Plan.d[k] || []).filter((x) => x.k === "run");
      R.some((x) => x.src === "p9") ? D.add(T9.dw(k)) : R.length || D.delete(T9.dw(k));
    });
    return D;
  }, nvS = (...K) => { // 옮긴 뒤 계획의 요일도 맞춘다. 그대로 두면 다른 주를 고칠 때 옮기기 전 날이 되살아난다
    const pr = on();
    if (wide() || !pr || !pr.lv || !pr.p.nv) return;
    [...new Set(K.map((k) => wi(pr, k)))].forEach((i) => {
      if (i < 0 || i >= pr.W.length || NM7.on(T9.ks7(pr, i)[0])) return;
      const q = get(pr, i), D = [...nvD(pr, i)].sort((x, y) => x - y);
      if (D.join() === q.days.join()) return;
      q.days = D;
      q.long = D.slice(-1);
      q.km = (q.mn || 20) * D.length;
      put(pr, i, q);
    });
    T9.redo();
  };
  const mv = (k0, k1) => {
    if (!wide() && NM7.resting(k1)) { // 쉬는 날 밑에 숨은 훈련과 바뀌던 것(571)
      toast("쉬는 중이에요");
      return 1;
    }
    if (NM7.ph.move(k0, k1)) return 1;
    const pr = on(), a_ = runk(k0), b_ = runk(k1);
    if (!pr || !pr.lv || !mine7(a_) || a_.done || k1 < TODAY || b_ && (b_.done || !mine7(b_))) return 0;
    if (!wide() && G.rcs().some((r) => r.d === k1)) {
      toast("대회 날이에요");
      return 1;
    }
    const s = T9.snap(), i = wi(pr, k0), n = wi(pr, k1), o = T9.dw(k0), d = T9.dw(k1), KM = n < 0 || pr.p.nv ? null : NM7.kms([...new Set([...T9.ks7(pr, i), ...T9.ks7(pr, n)])]);
    if (n < 0) return 0;
    if (!pl(pr, n)) {
      toast("그 주 계획을 먼저 세워 주세요");
      return 1;
    }
    if (n >= pr.W.length) G.blk(pr, pr.W.length, n + 3);
    let sw = 0;
    own(pr, () => {
      const q = get(pr, i), ga = gN(a_), gb = b_ ? gN(b_) : "";
      if (!wide()) kpL(pr, i, q);
      if (i === n) {
        sw = mvd(q, o, d);
        kpD(q, d, ga);
        if (b_) kpD(q, o, gb);
        put(pr, i, q);
      } else {
        const p = get(pr, n), x = slot(q, i, o), y = slot(p, n, d);
        if (!wide()) {
          kpL(pr, n, p);
          if (x && ga !== "w") x.g = ga;
          if (y && gb !== "w") y.g = gb;
        }
        drop(q, i, o);
        if (y) {
          drop(p, n, d);
          add(q, i, o, y);
          sw = 1;
        }
        if (x.g === "l" && (wide() || p.nv)) x.g = p.nv ? "w" : "e";
        add(p, n, d, x);
        kpD(p, d, x.g);
        if (y) kpD(q, o, y.g);
        put(pr, i, q);
        put(pr, n, p);
        const T = pr.tg || {}, dk = x.k - (y ? y.k : 0);
        if (T[i] != null) T[i] = Math.max(0, T[i] - dk);
        if (T[n] != null) T[n] += dk;
        const m0 = G.ym(k0), m1 = G.ym(k1), Q = pr.mk7 || {};
        if (m0 !== m1) {
          if (Q[m0] != null) Q[m0] -= dk;
          if (Q[m1] != null) Q[m1] += dk;
        }
      }
      T9.fill9(pr);
    });
    if (KM && !wide()) { // 옮긴 훈련도 나머지 날도 km는 그대로(571)
      const v = KM[k0], y = KM[k1];
      delete KM[k0];
      if (y != null) KM[k0] = y;
      if (v != null) KM[k1] = v;
      NM7.keep(KM);
    }
    T9.redo();
    const hot = (wide() ? [k1] : [k1, k0]).some((k) => [-1, 1].some((z) => {
      const y = runk(T9.kn(k, z)), x = runk(k);
      return x && y && (T9.hot(x) || x.lg) && (T9.hot(y) || y.lg);
    }));
    const W1 = G.wd1;
    T9.say9(sw ? `${W1(k0)}요일과 ${W1(k1)}요일을 맞바꿨어요${hot && wide() ? ". 빠른 날 연속" : ""}` : `${i === n ? W1(k1) + "요일" : T9.dfull(k1)}로 이동했어요${hot && wide() ? ". 빠른 날 연속" : ""}`, T9.undo(s));
    re();
    return 1;
  };
  {
    const o1 = A.k5m, o2 = G.swp, o3 = A.min9, o4 = A.k5no, o5 = A.x9;
    A.k5m = (u, k) => {
      const f = T9.F9(u);
      if (!wide() && f && mv(f[0], k)) return;
      o1(u, k);
      f && nvS(f[0], k);
    };
    G.swp = (u, k) => {
      const f = T9.F9(u);
      if (!wide() && f && mv(f[0], k)) return;
      o2(u, k);
      f && nvS(f[0], k);
    };
    const nvL = window.nvL9 = (p, b) => Math.max((p.run || 1.5) >= 10 ? wide() ? 45 : 35 : 30, Math.round((b || 0) * 1.3 / 5) * 5);
    let NVK = 0;
    const scl7 = () => {
      const l = document.querySelector(".pk5l");
      return l && [...document.querySelectorAll("#view,#view *")].find((e) => e.contains(l) && e.scrollTop > 0);
    };
    A.nvok = (u, m, z) => {
      const q = scl7(), y = q ? q.scrollTop : 0;
      if (y && !wide()) {
        const f = () => {
          const l = document.querySelector(".pk5l"), e = l && [...document.querySelectorAll("#view,#view *")].find((e2) => e2.contains(l) && e2 !== l && e2.scrollHeight > e2.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e2).overflowY));
          if (e && Math.abs(e.scrollTop - y) > 2) e.scrollTop = y;
        };
        [0, 60, 260].forEach((t) => setTimeout(f, t));
      }
      closeSheet();
      NVK = 1;
      A.min9(u, +m);
      NVK = 0;
    };
    const bs7 = (pr, i, t) => {
      const b = (pr.b7 || {})[i];
      return b && b[1] === t ? b[0] : t;
    };
    A.min9 = (u, m) => {
      const f = T9.F9(u), pr = on();
      if (0) {
        const i2 = wi(pr, f[0]), x = f[2], k0 = G.kmr(pr.p, x), w0 = wt(pr, i2), kk = (v) => Math.round(k0 * v / x.m), lg = T9.ks7(pr, i2).map(runk).find((y2) => y2 && y2.lg && y2.u !== x.u), top = pr.okw === i2 ? 1e4 : Math.max(lim2(pr, i2), Math.round(bs7(pr, i2, w0) * 1.1) + 1), ok = (v) => w0 + kk(v) - Math.round(k0) <= top && (!(x.g === "e" && !x.lg && lg) || kk(v) <= Math.round(G.kmr(pr.p, lg)) || pr.okl === x.u);
        if (!ok(+m)) {
          const nk = w0 + kk(+m) - Math.round(k0), P_ = Math.round(pr.p.km), fr = fre7(pr, i2) || P_ >= nk, B_ = fr ? bs7(pr, i2, w0) : P_, big = nk > top || x.lg || (fr ? nk >= B_ * 1.2 : nk > B_ * 1.2 + 1);
          let L = 0;
          for (let v = +m - 5; v > x.m; v -= 5) if (ok(v)) {
            L = v;
            break;
          }
          return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><p>${big ? `주간 거리가 ${fr ? "" : "평소 "}${B_}km에서 ${nk}km로 늘어요` : "롱런과 같은 거리예요"}</p>${L ? `<button class="btn" ${a("nvok", u, L)}>${L}분으로</button>` : `<button class="btn" ${a("close")}>${x.m}분 그대로</button>`}<button class="btn gh" ${a("nvok", u, m, 1)}>${m}분으로 늘리기</button></div>`);
        }
      }
      if (0) {
        const L = nvL(pr.p, pr.p.mn);
        if (+m > L) return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2>${f[2].m < L ? `<button class="btn" ${a("nvok", u, L)}>${L}분으로</button>` : `<button class="btn" ${a("close")}>${f[2].m}분 그대로</button>`}<button class="btn gh" ${a("nvok", u, m)}>${m}분으로 늘리기</button></div>`);
      }
      if (wide() || !pr || !pr.lv || !f || !mine7(f[2]) || f[2].done || f[2].g === "w" && !pr.p.nv) return o3(u, m);
      if (pr.p.nv) {
        const s2 = T9.snap(), i2 = wi(pr, f[0]), d2 = T9.dw(f[0]), q = JSON.parse(JSON.stringify(pw(pr, i2)));
        q.mm = { ...q.mm || {}, [d2]: +m };
        q.km = G.gen(q, i2).km;
        put(pr, i2, q);
        T9.fill9(pr);
        T9.redo();
        const y2 = runk(f[0]);
        if (y2 && (wide() || T9.U.o === u)) T9.U.o = y2.u;
        re();
        return T9.say9(`${G.wd1(f[0])}요일 ${m}분`, T9.undo(s2));
      }
      const s = T9.snap(), i = wi(pr, f[0]), d = T9.dw(f[0]), b7 = bs7(pr, i, wt(pr, i));
      m = +m;
      own(pr, () => {
        const q = get(pr, i), b = G.gen(q, i), x = b.R.find((x2) => x2.d === d);
        if (!x) return;
        q.dk && delete q.dk[d];
        if ("tfhr".includes(x.g)) {
          if (!wide() && x.i != null && !(q.hi || {})[d]) q.hi = { ...q.hi || {}, [d]: { m: x.m, g: x.g, i: x.i } };
          q.hm = { ...q.hm || {}, [d]: m };
        } else q.mm = { ...q.mm || {}, [d]: m };
        delete q.fz.m[d];
        const t = b.km - rk(q, x);
        const y2 = { ...x, m };
        q.km = Math.max(2, t + rk(q, "tfhr".includes(x.g) ? G.gen({ ...q, fz: void 0 }, i).R.find((z) => z.d === d) || y2 : y2));
        put(pr, i, q);
        T9.fill9(pr);
        (pr.b7 = pr.b7 || {})[i] = [b7, wt(pr, i)];
      });
      T9.redo();
      const y = runk(f[0]);
      if (y && (wide() || T9.U.o === u)) T9.U.o = y.u;
      re();
      T9.say9(`${G.wd1(f[0])}요일 ${m}분`, T9.undo(s));
    };
    A.x9 = (u) => {
      const f = T9.F9(u), pr = on();
      if (wide() || !pr || !pr.lv || !f || !mine7(f[2]) || f[2].done) return o5(u);
      const s = T9.snap(), i = wi(pr, f[0]), t = wt(pr, i), q = get(pr, i), mk = () => {
        const p = on();
        if (p) {
          (p.rsd = p.rsd || {})[f[0]] = 1;
          save();
        }
      };
      if (q.days.length < 2) {
        o5(u);
        return mk();
      }
      (pr.rsd = pr.rsd || {})[f[0]] = 1;
      drop(q, i, T9.dw(f[0]));
      put(pr, i, q);
      pr.tg && delete pr.tg[i];
      T9.fill9(pr);
      T9.redo();
      re();
      {
        const p = on(), h = Math.round(wt(p, i) - wsum(p, i)), q2 = h >= 2 && !easy7(p, i) ? addl(p, i, h) : null;
        T9.say9(rs7(f[0]), T9.undo(s));
      }
    };
    A.k5no = (u) => {
      const f = T9.F9(u), pr = on();
      if (wide() || !pr || !pr.lv || !f || !mine7(f[2])) return o4(u);
      const k0 = f[0], x = f[2], hl = (y) => T9.hot(y) || y.g === "l" || y.lg, ks = T9.ks7(pr, wi(pr, k0)).filter((k) => k > k0), nr = (k) => [-1, 1].some((z) => {
        const kk = T9.kn(k, z), y = kk !== k0 && runk(kk);
        return y && hl(y);
      }), fr = ks.filter((k) => !runk(k) && !G.rcs().some((r) => r.d === k)), aj = (k) => [-1, 1].some((z) => {
        const q = T9.kn(k, z);
        return q !== k0 && runk(q);
      }), to = fr.find((k) => !aj(k) && (!T9.hot(x) || !nr(k))) || (x.g === "w" ? null : fr.find((k) => !T9.hot(x) || !nr(k)));
      T9.U.o = null;
      if (to) {
        const s = T9.snap();
        A.x9(u);
        return T9.say9(rs7(k0), T9.undo(s), [`${G.wd1(to)}요일로 이동`, () => {
          T9.undo(s)();
          mv(k0, to);
        }]);
      }
      A.x9(u);
    };
  }
  const drag = (k0, k1) => {
    const r = mv(k0, k1);
    if (r) TS.cd = k1, re();
    return r;
  };
  const md0 = (p) => p.nv ? "nv" : p.fn ? "fn" : "t", EF = { 5: 2400, 10: 4500, 21: 9900, 42: 19800 };
  const gt7 = () => !wide() && !!K9.M.gt, nowr = (p) => !wide() && p.r && p.ld === p.dist ? p.r : p.goal, setg = (p, v) => {
    if (gt7()) {
      if (!p.r) p.r = p.goal;
      p.goal = p.now = Math.min(v, p.r);
    } else if (!wide() && p.r && p.goal < p.r) {
      p.r = v;
      if (p.goal >= v) {
        p.goal = p.now = v;
        delete p.r;
      }
    } else {
      p.goal = p.now = v;
      delete p.r;
    }
    p.ku = 0;
    p.hu = 0;
  };
  A.g8t = (v) => {
    K9.M.gt = +v;
    const p = G.PL();
    if (+v && !p.r) p.r = p.goal;
    re();
  };
  const GOAL = (home) => {
    const P = K9.M.p, p = G.PL();
    const m = md0(p);
    if (m !== "nv") G.fixL(p);
    const st = G.stp(p.dist, p.goal), ed = !home && on() && K9.M.ed;
    return `<section class="k5 hm g7 ${home ? "" : "nh"}">${G.scene(P)}${home ? T9.tabs("prog") : `<div class="k5t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div>`}${G.pins(P)}<div class="k5h">${wide() || m !== "t" ? '<p class="up">내 기록</p>' : `<div class="g8s" role="tablist">${["지금 기록", "목표 기록"].map((n, i) => `<button role="tab" aria-selected="${gt7() == !!i}" class="${gt7() == !!i ? "on" : ""}" ${a("g8t", i)}>${n}</button>`).join("")}</div>`}<h1>${NM[p.dist]}</h1>${m === "t" ? `<b class="g7t">${clk(gt7() ? p.goal : nowr(p))}</b>${wide() ? "" : `<small class="g8n">${p.r && p.goal < p.r ? gt7() ? `지금 ${clk(p.r)}` : `목표 ${clk(p.goal)}` : ""}</small>`}` : `<b class="g7t s">${m === "fn" ? "완주" : "입문"}</b>`}</div><div class="k5b">${m === "t" ? `<div class="k5sl g7s"><button class="ib" ${a("g7m", st)}>느리게</button><input type="range" style="direction:rtl" min="${G.RGL[p.dist][0]}" max="${G.RGL[p.dist][1]}" step="${G.RGL[p.dist][2]}" value="${gt7() ? p.goal : nowr(p)}" aria-label="${gt7() ? "목표 기록" : "지금 기록"}" oninput="WK7.sl(+this.value)" onchange="WK7.se()"><button class="ib" ${a("g7m", -st)}>빠르게</button></div>` : `<p class="g7p">${m === "fn" ? "걷지 않고 끝까지" : "달리기 1분, 걷기 2분부터"}</p>`}<div class="k5v ex"><button class="${m === "nv" ? "on" : ""}" ${gt7() ? "disabled" : ""} ${a("g7k", "nv")}>입문</button>${G.EX[p.dist].map((v) => `<button class="${m === "t" && (gt7() ? p.goal : nowr(p)) === v ? "on" : ""}" ${gt7() && v > p.r ? "disabled" : ""} ${a("g7g", v)}>${G.xn(p.dist, v)}</button>`).join("")}</div><button class="k5go" ${ed ? a("g7s") : a("k5n")}>확인</button>${home ? `<button class="k5l" ${a("ho7")}>헬스만 하기</button>` : ""}</div></section>`;
  };
  A.k5d = (d) => {
    const P = K9.M.p, o = P.L || {};
    if (!wide() && P.dist !== +d) {
      K9.M.gt = 0;
      if (o.r) delete o.r;
    }
    P.aim = "time";
    P.race = null;
    A.dist9(+d);
    P.dist = +d;
    const p = G.PL();
    p.fn = o.fn;
    p.nv = +d === 5 ? o.nv : 0;
    if (p.fn) {
      p.goal = EF[+d];
      p.ld = +d;
    }
    re();
  };
  A.g7g = (v) => {
    const p = G.PL();
    p.fn = p.nv = 0;
    setg(p, +v);
    p.days = null;
    re();
  };
  const nd7 = (n) => {
    const t = T9.dw(TODAY);
    return (n === 2 ? [0, 3] : [0, 2, 4]).map((x) => (t + x) % 7).sort((x, y) => x - y);
  };
  A.g7k = (k) => {
    K9.M.gt = 0;
    if (!wide()) delete G.PL().r;
    if (k === "nv" && G.PL().dist !== 5) A.k5d(5);
    const p = G.PL();
    p.fn = k === "fn" ? 1 : 0;
    p.nv = k === "nv" ? 1 : 0;
    p.ku = 0;
    p.hu = 0;
    if (p.fn) {
      p.goal = p.now = EF[p.dist];
    }
    if (p.nv) {
      p.run = 1.5;
      p.mn = 20;
      p.days = nd7(3);
      p.long = [p.days[2]];
      p.hard = [];
      p.km = 60;
    } else {
      p.days = null;
      p.run = p.mn = void 0;
    }
    re();
  };
  A.g7m = (d) => {
    const p = G.PL(), R2 = G.RGL[p.dist];
    setg(p, Math.max(R2[0], Math.min(R2[1], (gt7() ? p.goal : nowr(p)) + +d)));
    re();
  };
  A.k5n = () => {
    const v = document.querySelector(".k5"), f = () => {
      const p = G.PL();
      K9.M.q = 1;
      p.L1 = 1;
      if (p.nv) p.lt = 1;
      if (cur().n !== "new9") go("new9");
      A.qn9();
    };
    v && v.classList.add("go");
    matchMedia("(prefers-reduced-motion:reduce)").matches ? f() : setTimeout(f, 420);
  };
  A.g7e = () => {
    const pr = on(), q = pr.p;
    K9.fresh();
    const P = K9.M.p;
    K9.M.ed = 1;
    P.aim = "time";
    A.dist9(q.dist);
    P.dist = q.dist;
    const p = G.PL();
    K9.M.gt = 0;
    Object.assign(p, { goal: q.goal, now: q.goal, r: q.r, fn: q.fn, nv: q.nv, run: q.run, mn: q.mn, ld: q.dist, days: q.days, long: q.long, hard: q.hard, km: q.km, ku: 1, hu: q.hu, lt: 1 });
    K9.M.q = 1;
    go("new9");
  };
  let gOK = 0;
  A.g7o = (v) => {
    closeSheet();
    const n = G.PL();
    if (+v) {
      const g = n.r && n.goal < n.r;
      n.goal = n.now = +v;
      if (!g) delete n.r;
    }
    gOK = 1;
    A.g7s();
  };
  const fast7 = () => {
    if (1) return 0;
    const n = G.PL(), q = on().p;
    if (n.nv || n.fn) return 0;
    let e = 0;
    if (n.r && n.goal < n.r) e = n.r;
    else if (!q.nv && !on().nr && !on().df) e = (q.r || q.goal) * Math.pow(n.dist / q.dist, 1.06);
    if (!e || !(n.goal < e * 0.94)) return 0;
    const st = G.RGL[n.dist][2], v = Math.ceil(e * 0.95 / st) * st, d = Math.round((e - n.goal) / 60);
    sheet(`<div class="p s9 m7s"><h2 class="h2">지금보다 ${d}분 빨라요</h2><button class="btn" ${a("g7o", v)}>${gs({ ...n, goal: v })}으로</button><button class="btn gh" ${a("g7o", 0)}>${gs(n)}으로 저장</button></div>`);
    return 1;
  };
  A.g7s = () => {
    if (!gOK && fast7()) return;
    gOK = 0;
    const pr = on(), s = T9.snap(), n = G.PL(), q = pr.p;
    const m0_ = q.nv && !n.nv ? [0, 1].map((z) => T9.wkN(pr) - z).filter((i2) => i2 >= 0).map((i2) => T9.ks7(pr, i2).reduce((t, k) => t + (Plan.d[k] || []).reduce((v, x) => v + (x.k === "run" && x.done ? x.did || x.m : 0), 0), 0)).reduce((a2, b) => Math.max(a2, b), 0) : 0, o = gn(q), i = T9.wkN(pr), kw0 = Math.round(wt(pr, i));
    const sw = !!n.nv !== !!q.nv, kp = !wide() && !sw && !q.nv && !pr.df, K0 = kp ? [.../* @__PURE__ */ new Set([i, ...Object.keys(pr.wk || {}).map(Number).filter((j) => j > i && pr.W[j])])].map((j) => [j, Math.round(wt(pr, j))]) : [], KD0 = {}, HT0 = {};
    K0.forEach(([j]) => {
      const q0 = get(pr, j);
      KD0[j] = {};
      HT0[j] = {};
      G.gen(q0, j).R.forEach((x) => {
        if (!x.ev) KD0[j][x.d] = rk(q0, x);
        if (!x.ev && !x.lg && "tfhr".includes(x.g)) HT0[j][x.d] = { g: x.g, m: x.m, i: x.i };
      });
    });
    for (const k in Plan.d) for (const x of Plan.d[k]) if (x.k === "run" && x.done && x.pkm == null) x.pkm = pk(k, x);
    Object.assign(q, { dist: n.dist, goal: n.goal, now: n.goal, r: !n.nv && n.r && n.goal < n.r ? n.r : void 0, fn: n.fn, nv: n.nv, run: n.run || q.run, mn: n.mn || q.mn });
    if (sw) {
      Object.assign(q, { days: n.days || [1, 3, 5, 6], long: [6], hu: 0 });
      q.km = q.nv ? 60 : Math.max(10, m0_ && !wide() ? Math.min(G.recK(q), Math.round(m0_ / (G.mid(q, "e") / 60) * 1.3)) : G.recK(q));
      pr.wk = {};
      pr.tg = {};
      pr.mk7 = {};
    }
    if (!q.nv && !q.hu && !kp) q.hard = G.recH({ ...q, hard: [] });
    if (!q.nv && !kp) {
      while (q.km < G.minK(q) && (q.hard || []).length) {
        q.hard = q.hard.slice(0, -1);
        q.hu = 1;
      }
      q.km = G.lim(q, q.km);
      for (const j in pr.wk || {}) {
        const o2 = pr.wk[j];
        if (+j < i || o2.km == null) continue;
        delete o2.fz;
        delete o2.hm;
        for (let n2 = 0; n2 < 3; n2++) {
          const z = pw(pr, +j);
          if (z.km >= G.minK(z) || !(z.hard || []).length) break;
          o2.hard = z.hard.slice(0, -1);
          o2.days = z.days;
          o2.long = z.long;
        }
      }
    }
    pr.name = gn(q);
    (pr.hs = pr.hs || []).push([TODAY, q.goal]);
    delete pr.nr;
    if (pr.df && !q.nv) {
      q.rt = slow(q) ? 0 : 0.2;
      q.hard = G.recH({ ...q, hard: [] });
    }
    if (pr.df) {
      q.km = q.nv ? 60 : G.recK(q);
    }
    G.E5.pi = null;
    G.blk(pr, i);
    T9.fill9(pr);
    K9.M.p = null;
    K9.M.ed = 0;
    while (stack.length > 1) stack.pop();
    TS.t = "prog";
    T9.redo();
    for (const [j, v] of K0) {
      const D0 = KD0[j] || {}, H0 = HT0[j] || {}, q2 = get(pr, j);
      let c = 0;
      G.gen(q2, j).R.forEach((x) => {
        const h = H0[x.d];
        if (h && !x.ev && !x.lg && x.g !== h.g && "tfhr".includes(x.g)) {
          q2.ht = { ...q2.ht || {}, [x.d]: h.g };
          if (q2.fz && q2.fz.h) q2.fz.h[x.d] = { ...h };
          c = 1;
        }
      });
      const R2 = G.gen(q2, j).R;
      for (const x of R2) {
        const w = D0[x.d];
        if (!w || x.ev || !"tfhr".includes(x.g) || x.lg) continue;
        const n2 = rk(q2, x);
        if (n2 && n2 !== w) {
          let m = Math.max(5, Math.round(x.m * w / n2));
          for (let t = 0; t < 14; t++) {
            const g = rk(q2, { ...x, m });
            if (g === w) break;
            m += g < w ? 1 : -1;
          }
          q2.hm = { ...q2.hm || {}, [x.d]: m };
          c = 1;
        }
      }
      if (c) {
        put(pr, j, q2);
        T9.fill9(pr);
      }
      if (Math.round(wsum(pr, j)) !== v) nset7(j, v);
    }
    if (K0.length) NS.t = 0;
    re();
    if (!pr.df) T9.say9(q.r && !wide() ? `목표 기록 ${gs(q)}` : !wide() && !q.nv && !sw && Math.round(wt(pr, i)) !== kw0 ? `${gn(q)}, 주간 ${Math.round(wt(pr, i))}km로 변경했어요` : wide() ? `${o} → ${gn(q)}` : `${gn(q)}${/완주$/.test(gn(q)) ? "로" : "으로"} 변경했어요`, T9.undo(s));
  };
  const DR = (p, f) => `<div class="w2d" role="group" aria-label="달릴 요일">${W7.map((d) => `<button class="${p.days.includes(d) ? "on" : ""}" aria-pressed="${p.days.includes(d)}" aria-label="${WD[d]}요일" ${a(f, d)}>${WD[d]}</button>`).join("")}</div>`;
  const K2 = () => {
    const p = G.fixL(G.PL()), mx = G.mxn(p, 7), k = G.recK({ ...p, days: [1, 2, 3, 5, 6] });
    return `<section class="k5 st5 q3 lv k2w">${bk(3, p)}${G.topL(2)}<div class="k5h"><p class="up">한 주에</p><h1 class="tn"><span id="lvk">${p.km}</span><small>km</small></h1><p class="rc">${gn(p)} 추천 ${Math.round(k * 0.8 / 5) * 5}~${Math.round(k * 1.25 / 5) * 5}km</p></div><div class="k5q lo"><div class="k5sl"><button class="ib" aria-label="5km 줄이기" ${a("lvm", -5)}>${ic("minus", 22)}</button><input type="range" min="10" max="${mx}" step="5" value="${p.km}" aria-label="주간 거리" oninput="PG5.lvkm(+this.value)" onchange="PG5.lvke()"><button class="ib" aria-label="5km 늘리기" ${a("lvm", 5)}>${ic("plus", 22)}</button></div><div class="k5v ex">${G.exK(p).map((v) => `<button class="${p.km === v ? "on" : ""}" aria-pressed="${p.km === v}" ${a("lvm", v, 1)}>${v}</button>`).join("")}</div><p class="k5lb w2l">달릴 요일<b>주 ${p.days.length}일, 하루 ${Math.round(p.km / p.days.length)}km쯤</b></p>${DR(p, "w2d")}</div><div class="k5b"><button class="k5go" ${a("qn9")}>다음</button></div></section>`;
  };
  A.w2d = (d) => {
    const p = G.PL();
    d = +d;
    let D = p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d].sort((x, y) => x - y);
    if (D.length < 2) return toast("2일 이상 선택해 주세요");
    p.days = D;
    p.n = D.length;
    p.nu = 1;
    p.long = [D.includes(6) ? 6 : D.includes(5) ? 5 : D[D.length - 1]];
    p.hu = 0;
    p.hard = G.recH({ ...p, hard: [] });
    const m = G.maxK(p), n = G.minK(p);
    if (p.km > m) {
      p.km = m;
      toast(`주 ${D.length}일은 최대 ${m}km예요`);
    } else if (p.km < n) p.km = n;
    p.w0 = null;
    re();
  };
  A.n2d = (d) => {
    const p = G.PL();
    d = +d;
    const D = p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d].sort((x, y) => x - y);
    if (!D.length) return toast("하루는 골라요");
    if (D.length > 3) {
      const n = D.filter((x) => x !== d).sort((a2, b) => Math.min((a2 - d + 7) % 7, (d - a2 + 7) % 7) - Math.min((b - d + 7) % 7, (d - b + 7) % 7))[0];
      D.splice(D.indexOf(n), 1);
    }
    p.days = D;
    p.long = [D[D.length - 1]];
    re();
  };
  const NV2 = () => {
    const p = G.PL();
    p.km = (p.mn || 20) * p.days.length;
    return `<section class="k5 st5 q2 lv nv7">${bk(2, p)}${G.topL(2)}<div class="k5h"><p class="up">하루</p><h1 class="tn">${p.mn}<small>분</small></h1></div><div class="k5q lo"><div class="k5v">${[20, 25, 30, 40].map((m) => `<button class="${p.mn === m ? "on" : ""}" ${a("n7m", m)}>${m}분</button>`).join("")}</div><p class="k5lb w2l">달릴 요일<b>주 ${p.days.length}일</b></p>${DR(p, "n2d")}</div><div class="k5b"><button class="k5go" ${a("qn9")}>다음</button></div></section>`;
  };
  A.n7m = (m) => {
    G.PL().mn = +m;
    re();
  };
  A.n7d = (n) => {
    const p = G.PL();
    p.days = nd7(+n);
    p.long = [p.days[p.days.length - 1]];
    re();
  };
  const KD = [["x", "휴식"], ["e", "이지런"], ["l", "롱런"], ["t", "템포런"], ["f", "인터벌"], ["h", "힐"], ["r", "레이스페이스"]];
  const fdN = (g) => g.R.filter((x) => "tfhr".includes(x.g)).length, fdL = (n) => n ? n + "일" : "없음", fdB = (p, i, E, g) => {
    const h = fdC(p, i, E, g);
    if (G.pln) return h;
    A.rt6.h = h;
    return `<div class="w1c w1e"><button aria-label="빠른 날 바꾸기" ${a("rt6")}><small>빠른 날</small><b>${fdL(fdN(g))}${ic("down", 16)}</b></button><button aria-label="롱런 종류 바꾸기" ${a("lk6")}><small>롱런</small><b>${(G.LK.find((x) => x[0] === (p.lk || "e")) || [])[1]}${ic("down", 16)}</b></button></div>`;
  }, fdC = (p, i, E, g) => {
    const n = fdN(g), L = p.long[0], lo = (p.hard || []).filter((d) => p.days.includes(d) && pas7(i, E, d)).length, mx = Math.min(3, lo + p.days.filter((d) => d !== L && !pas7(i, E, d)).length);
    return `<div class="k5ln fd7"><span>빠른 날</span><div class="k5v">${[0, 1, 2, 3].filter((k) => k <= Math.max(mx, n)).map((k) => `<button class="${n === k ? "on" : ""} ${k < lo ? "no" : ""}" aria-pressed="${n === k}" ${k < lo ? "disabled" : ""} ${a("fd7", k)}>${fdL(k)}</button>`).join("")}</div></div>`;
  };
  A.lk6 = () => {
    const v = G.cp().lk || "e";
    sheet(`<div class="p s9 rt6"><h2 class="h2">롱런</h2><div class="k5ln fd7 lk7"><div class="k5v">${G.LK.map(([k, n]) => `<button class="${v === k ? "on" : ""}" aria-pressed="${v === k}" ${a("lvlk", k)}>${n}<small>${{ e: "천천히 길게", b: "빌드업", r: "레이스페이스", s: "레이스페이스 3회" }[k]}</small></button>`).join("")}</div></div></div>`);
  };
  const hvr = (p, i) => {
    const g = G.gen(p, Math.max(0, i || 0)), l = g.R.find((x) => x.lg), h = g.R.filter((x) => hr(x.g) && !x.lg);
    return !!l && h.length > 0 && Math.max(...h.map((x) => rk(p, x))) >= rk(p, l) && p.km < 40;
  }, fdp = (p, n, i, E) => {
    const v = [0, 0.1, 0.2, 0.3][n], q = rat7({ ...p, hn: n, hu: 0 }, v, i, E), k = p.km;
    Object.assign(p, { rt: v, hard: n ? q.hard : (p.hard || []).filter((d) => pas7(i, E, d)), hm: q.hm, ht: q.ht || p.ht, hu: 1 });
    delete p.fz;
    p.km = Math.max(G.minK(p), Math.min(k, G.maxK(p)));
  }, fdn = (p, n, i, E) => {
    n = Math.min(n, G.fdcap(p));
    fdp(p, n, i, E);
    return n > 0 && !wide() && hvr(p, i) ? fdn(p, n - 1, i, E) : n;
  };
  A.fd7 = (n) => {
    n = +n;
    const p = G.cp(), E = !!G.E5.p, k = p.km, i7 = Math.max(0, G.E5.i || 0), g0 = Math.round(G.gen(p, i7).km), w7 = wide() ? 0 : p.f7 && p.f7[0] === g0 ? p.f7[1] : Math.round(p.km);
    if (w7 && w7 !== p.km) p.km = w7;
    const r = fdn(p, n, G.E5.i, E);
    if (!E) G.PL().rt = p.rt;
    G.en();
    if (!wide()) G.cp().f7 = [Math.round(G.gen(G.cp(), i7).km), w7];
    if (!wide() && r === n) {
      const g1 = Math.round(G.gen(G.cp(), i7).km);
      if (g1 !== g0) toast(`주간 ${g1}km로 조정했어요`);
    }
    if (r < n) toast(!r ? "하루 거리가 짧아 이지런만 넣어요" : p.days.length < 6 && G.fdcap({ ...p, km: 99 }) <= r ? `주 ${p.days.length}일에는 최대 ${r}일이에요` : `주간 ${k}km에는 최대 ${r}일이에요`);
  };
  const hov7 = (p, i) => {
    if (wide() || p.nv || p.fn || G.hdD(p).length < 2) return 0;
    if (G.hdD(p).length > G.fdcap(p)) return 1;
    if (!(p.km < 40)) return 0;
    const g = G.gen(p, Math.max(0, i || 0)), l = g.R.find((x) => x.lg), h = g.R.filter((x) => hr(x.g) && !x.lg);
    return l && h.length && Math.max(...h.map((x) => rk(p, x))) >= rk(p, l) ? 1 : 0;
  }, hfit7 = (q, i) => {
    if (!hov7(q, i)) return 0;
    const H = G.hdD(q), L = G.lgD(q), cp = (o) => JSON.parse(JSON.stringify(o)), c = cp(q);
    ["fz", "ht", "hm"].forEach((k) => {
      delete c[k];
    });
    const n = fdn(c, Math.max(1, Math.min(H.length - 1, G.fdcap(q))), i, true), gp = (x, y) => Math.min((x - y + 7) % 7, (y - x + 7) % 7), S2 = [];
    for (let b = 1; b < 1 << H.length; b++) {
      const s = H.filter((_, j) => b >> j & 1);
      if (s.length !== n || H.some((d) => pas7(i, true, d) && !s.includes(d))) continue;
      const g = [...s, L].flatMap((x, j, A_) => A_.slice(j + 1).map((y) => gp(x, y)));
      S2.push([g.filter((x) => x < 2).length, -Math.min(...g), s]);
    }
    S2.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    let r = null;
    for (const [, , s] of S2) {
      for (const K of [[], ["hm"], ["hm", "ht"]]) {
        const t = cp(q);
        t.hard = s.slice();
        t.rt = [0, 0.1, 0.2, 0.3][n];
        t.hu = 1;
        delete t.fz;
        ["ht", "hm"].forEach((k) => {
          if (K.includes(k)) delete t[k];
          else if (t[k]) {
            for (const d in t[k]) if (!s.includes(+d)) delete t[k][d];
          }
        });
        if (!hvr(t, i)) {
          r = t;
          break;
        }
      }
      if (r) break;
    }
    r = r || c;
    Object.assign(q, { hard: r.hard, rt: r.rt, ht: r.ht || {}, hm: r.hm || {}, hu: 1 });
    delete q.fz;
    return n;
  };
  {
    const fx = () => {
      const p = G.E5.p;
      if (p && hov7(p, G.E5.i)) A.fd7(G.hdD(p).length);
    };
    ["w1m", "w1jg"].forEach((k) => setTimeout(() => {
      const o = A[k];
      if (o) A[k] = (...x) => {
        o(...x);
        fx();
      };
    }, 0));
  }
  const KS = { e: "말하며 편하게", l: "가장 길게, 편하게", t: "조금 힘들게 쭉", f: "빠르게, 쉬고 또", h: "오르막을 힘차게", r: "대회 페이스로", w: "걷다 뛰다" };
  const ofk = (pr, k) => !!(pr && pr.off && k >= pr.off[0] && k < pr.off[1]);
  const DROW = (p, old) => `<div class="k5ln w7dl"><span>요일</span><div class="k5v">${W7.map((q) => `<button class="${p.days.includes(q) ? "on" : ""}" ${old(q) ? "disabled" : ""} aria-pressed="${p.days.includes(q)}" aria-label="${WD[q]}요일 달리기" ${a("w7d", q)}>${WD[q]}</button>`).join("")}</div></div>`;
  const jad = (p, i, g) => {
    const pr = G.LP();
    if (wide() || p.nv || !pr) return 0;
    return T9.ks7(pr, Math.max(0, i)).reduce((t, k, j) => {
      const x = k >= TODAY && !G.rcs().some((r) => r.d === k) && (Plan.d[k] || []).find((x2) => x2.jm != null && x2.sw && !x2.done);
      return x ? t + x.jk - g.R.filter((r) => r.d === W7[j]).reduce((s, r) => s + rk(p, r), 0) : t;
    }, 0);
  };
  const DAY = (p, i, E) => {
    const g = G.gen(p, i), d = G.E5.d, X = (x2) => g.R.find((z) => z.d === x2), ks = E ? T9.ks7(G.LP(), i) : null, t7 = T9.dw(TODAY), old = (q) => E ? ks[W7.indexOf(q)] < TODAY || ofk(G.LP(), ks[W7.indexOf(q)]) : G.E5.w === 0 && t7 !== 6 && (q === 6 || q < t7), x = X(d), k = !x ? "x" : x.lg ? "l" : x.g, cl2 = (x2) => !x2 ? "x" : x2.lg ? "l" : "tfhr".includes(x2.g) ? "h" : "e", nv = p.nv, ev7 = (q) => nv || wide() ? 0 : g.R.filter((x2) => x2.ev && x2.d === q).reduce((t, x2) => t + rk(p, x2), 0), rk7 = (z) => rk(p, z) + (z.ev ? 0 : ev7(z.d));
    return `<div class="k5w7">${W7.map((q) => {
      const z = !E && nv && old(q) ? null : X(q), pn = !G.pln && (p.dk || {})[q] != null, k7 = ks && !wide() ? ks[W7.indexOf(q)] : null, r7 = k7 && k7 >= TODAY ? G.rcs().find((r) => r.d === k7) : null;
      const j7 = k7 && k7 >= TODAY ? (Plan.d[k7] || []).find((x2) => x2.jm != null && x2.sw && !x2.done) : null;
      if (j7 && !r7) return `<button class="rc7 jm7" aria-label="${WD[q]}요일 정모 ${j7.jk}km" ${a("go", "jm", JSON.stringify({ i: j7.jm }))}><span>${WD[q]}</span><b>${j7.jk}</b><small>정모</small></button>`;
      if (r7) return `<button class="rc7" aria-label="${WD[q]}요일 대회 ${r7.n}" ${a("go", "race", JSON.stringify({ i: r7.i }))}><span>${WD[q]}</span><b>${G.rkm(k7) || ic("flag", 18)}</b><small>대회</small></button>`;
      return `<button class="c-${cl2(z)} ${d === q ? "sel" : ""} ${old(q) ? "pa" : ""} ${pn ? "pn" : ""}" ${old(q) ? "disabled" : ""} aria-pressed="${d === q}" aria-label="${WD[q]}요일 ${z ? TERM9(z) + " " + rk7(z) + (nv ? "분" : "km") : "휴식일"}" ${(G.pln || E && !wide()) && !z ? a("w7d", q) : a("lv7", q)}><span>${WD[q]}</span><b>${z ? rk7(z) : (G.pln || E && !wide()) && !old(q) ? '<i class="pl">+</i>' : ""}</b><small>${z ? nv ? "달리기" : G.SN[z.g] : "휴식"}</small></button>`;
    }).join("")}</div>
${d == null ? "" : `<div class="w7d"><div class="k5v w7k">${(nv ? [["x", "휴식"], ["w", "달리기와 걷기"]] : KD).map(([q, n]) => `<button class="${k === q ? "on" : ""}" aria-pressed="${k === q}" ${a("w7k", q)}>${n}${wide() || nv || q === "x" ? "" : `<small>${GL7({ g: q })}</small>`}</button>`).join("")}${KS[k] && !nv && wide() ? `<i>${KS[k]}</i>` : ""}</div>${x && !nv && ev7(d) ? `<p class="ev11">이지런 ${ev7(d)}km</p>` : ""}${x && !nv ? `<div class="w7m"><b>${WD[d]}요일</b>${!G.pln && ((p.dk || {})[d] != null || (p.mm || {})[d] || (p.hm || {})[d]) ? `<button class="w7a" ${a("w7a")}>자동으로</button>` : ""}<span class="f1"></span><button class="ib" aria-label="줄이기" ${a("w7n", -1)}>${ic("minus", 20)}</button><em>${rk(p, x)}<small>km</small></em><button class="ib" aria-label="늘리기" ${a("w7n", 1)}>${ic("plus", 20)}</button>${!wide() && hr(x.g) && !x.lg && G.hdD(p).some((q) => q !== d && !old(q)) ? `<button class="w7a o" ${a("w7on")}>나머지는 이지런</button>` : `<i>${x.m}분</i>`}</div>` : ""}</div>`}
${nv ? `<div class="w7m nv ${G.pln && !wide() && !(G.LP() && G.LP().nr) ? "no6" : ""}"><b>${stg(p.run)}</b><span class="f1"></span><button class="ib" aria-label="쉽게" ${a("w7g", -1)}>${ic("minus", 20)}</button><button class="ib" aria-label="어렵게" ${a("w7g", 1)}>${ic("plus", 20)}</button></div>${G.pln && p.days.some((d2) => p.days.includes((d2 + 1) % 7)) ? '<p class="k5rt"><em>하루씩 쉬면 덜 아파요</em></p>' : G.pln && G.LP() && G.LP().df && (p.run || 1.5) >= 5 ? '<p class="k5rt"><em>처음에는 짧게 뛰어야 덜 아파요</em></p>' : ""}${E && d == null && !G.pln && wide() ? DROW(p, old) : ""}${G.pln ? "" : `<div class="w7m nv"><b>하루 ${p.mn || 20}분</b><span class="f1"></span><button class="ib" aria-label="5분 줄이기" ${a("w7q", -5)}>${ic("minus", 20)}</button><button class="ib" aria-label="5분 늘리기" ${a("w7q", 5)}>${ic("plus", 20)}</button></div>`}` : `${E && d == null && !G.pln && wide() ? DROW(p, old) : ""}${G.pln && d != null ? "" : !wide() ? fdB(p, i, E, g) : `<div class="k5ln"><span class="${G.pln || !wide() ? "rt2" : ""}">비율${G.pln || !wide() ? `<small>${g.fast ? `빠른 날 ${g.R.filter((x2) => "tfhr".includes(x2.g)).length || 1}번` : G.rto(p) ? "이번엔 편하게" : "모두 편하게"}</small>` : ""}</span>${(() => {
      let mx = -9, nz = 0;
      const RO = RT5(p), GX = RO.map(([v]) => G.gen(rat7(p, v, i, E), i)), F = GX.map((x2) => x2.fast), SL = GX.map((x2) => {
        const l = x2.R.find((z) => z.lg);
        return !wide() && l && x2.R.some((z) => z !== l && rk(p, z) > rk(p, l));
      }), nr = G.rto(p);
      return `<div class="k5v">${RO.map(([v, n], q) => {
        const no = v > nr && (nz || SL[q] && v > 0.1 || F[q] < Math.max(mx, F[RO.findIndex((x2) => x2[0] === nr)]) + 3);
        if (no) nz = 1;
        mx = Math.max(mx, F[q]);
        return `<button class="${nr === v ? "on" : ""} ${no ? "no" : ""}" aria-pressed="${nr === v}" ${no ? a("lvrn") : a("lvr", v)}>${n}</button>`;
      }).join("")}</div>`;
    })()}</div>`}${!G.pln && (d == null || k === "l") ? !wide() ? "" : `<div class="k5ln"><span>롱런</span>${G.tb5(G.LK, p.lk || "e", "lvlk")}</div>` : ""}
<p class="k5rt" ${G.pln && (d != null || G.LP() && G.LP().nr || !G.adj(p) && (wide() ? p.km <= G.LP().p.km * 1.3 : !over7(p))) ? "hidden" : ""}>${G.pln || !wide() ? "" : g.fast ? `빠르게 달리는 거리 <b>${g.fast}%</b>` : "모두 편하게"}${G.adj(p) ? `<em>빠른 날 연속</em>` : (wide() ? E && !p.nv && p.km > G.LP().p.km * 1.3 : over7(p)) ? "<em>훈련량이 많아요</em>" : ""}</p>`}`;
  };
  const pas7 = (i, E, q) => {
    if (E && G.LP()) {
      const k = T9.ks7(G.LP(), Math.max(0, i))[W7.indexOf(q)];
      return k < TODAY || ofk(G.LP(), k);
    }
    const t = T9.dw(TODAY);
    return !E && G.E5.w === 0 && !!G.PL().w0 && t !== 6 && (q === 6 || q < t);
  };
  const rat7 = (p, v, i, E) => {
    const q = { ...p, rt: v }, L = q.long[0];
    if (!q.days.some((d) => pas7(i, E, d))) {
      if (!p.hu || E) q.hard = G.recH({ ...q, hard: [] });
    } else {
      const n = G.recH({ ...q, hard: [] }).length, H = (p.hard || []).filter((d) => pas7(i, E, d) && q.days.includes(d)), C = q.days.filter((d) => d !== L && !pas7(i, E, d)), gp = (a2, b) => Math.min((a2 - b + 7) % 7, (b - a2 + 7) % 7);
      while (H.length < n && C.length) {
        C.sort((a2, b) => Math.min(9, ...[...H, L].map((x) => gp(b, x))) - Math.min(9, ...[...H, L].map((x) => gp(a2, x))));
        H.push(C.shift());
      }
      q.hard = H.sort((a2, b) => a2 - b);
      const g = G.gen(p, Math.max(0, i));
      q.hm = { ...q.hm || {} };
      q.ht = { ...q.ht || {} };
      g.R.forEach((x) => {
        const h = "tfhr".includes(x.g);
        if (q.hard.includes(x.d)) {
          q.hm[x.d] = h ? x.m : Math.max(30, x.m);
          if (h) q.ht[x.d] = x.g;
        } else if (h) {
          delete q.hm[x.d];
          delete q.ht[x.d];
        }
      });
      delete q.fz;
      return q;
    }
    if (q.hm) {
      q.hm = { ...q.hm };
      q.hard.forEach((d) => {
        delete q.hm[d];
      });
    }
    delete q.fz;
    return q;
  };
  {
    const o = A.lvr;
    A.lvr = (v) => {
      if (wide() || G.PL && G.cp().nv) return o(v);
      const p = G.cp(), E = !!G.E5.p, q = rat7(p, +v, G.E5.i, E), k = p.km;
      Object.assign(p, { rt: +v, hard: q.hard, hm: q.hm, ht: q.ht || p.ht });
      delete p.fz;
      if (!E) G.PL().rt = +v;
      p.km = Math.max(G.minK(p), Math.min(k, G.maxK(p)));
      p.hu = 1;
      G.en();
    };
  }
  {
    const o = A.lvm;
    A.lvm = (...x) => {
      const p = G.cp();
      if (p) delete p.k0;
      if (!wide() && p && !p.nv && G.E5.p && x[1] !== 1) {
        if (G.E5.i === T9.wkN(on()) && T9.ks7(on(), G.E5.i).some((k) => dn1(k) > 0)) return lvw7(p, +x[0]);
        const n = Math.round(G.gen(p, Math.max(0, G.E5.i || 0)).km);
        p.hard = G.hdD(p).slice();
        p.hu = 1;
        ["fz", "dk", "mm", "hm"].forEach((z2) => {
          delete p[z2];
        });
        p.km = n;
        const d = +x[0], z = stp7(n, d);
        if (fre7(on(), G.E5.i)) p.wl = 1;
        const t = Math.max(G.minK(p), Math.min(G.maxK(p), d > 0 ? Math.floor(n / z) * z + z : Math.ceil(n / z) * z - z));
        if (d > 0 ? t <= n : t >= n) return toast(d > 0 ? `이 요일로는 최대 ${n}km예요` : `이 요일로는 최소 ${n}km예요`);
        p.km = t;
        cap7c(p);
        return G.en();
      }
      return o(...x);
    };
  }
  A.w7d = (d) => {
    d = +d;
    const p = G.cp(), i = G.E5.i, k = p.k0 = p.k0 || p.km, H0 = !wide() && !p.nv && !G.hdD(p).includes(d) ? G.hdD(p).slice() : null;
    if (pas7(i, true, d)) return toast(ofk(G.LP(), T9.ks7(G.LP(), i)[W7.indexOf(d)]) ? "휴식일이에요" : "지난 날짜예요");
    if (p.days.includes(d)) {
      if (p.days.length < 2) return toast("하루는 뛰어요");
      p.days = p.days.filter((x) => x !== d);
      p.hard = (p.hard || []).filter((x) => x !== d);
      ["ht", "hm", "dk", "mm", "kp"].forEach((n) => p[n] && delete p[n][d]);
      if (p.long[0] === d) {
        const E = p.days.filter((x) => !pas7(i, true, x)), C = E.length ? E : p.days;
        p.long = [C.includes(6) ? 6 : C.includes(5) ? 5 : C[C.length - 1]];
        p.hard = p.hard.filter((x) => x !== p.long[0]);
      }
    } else {
      if (p.nv && !wide() && p.days.length > 2) return toast("입문은 최대 주 3일이에요");
      if (p.nv && p.days.length > 2) p.days = p.days.filter((x) => x !== p.days.slice().sort((a2, b) => Math.min((a2 - d + 7) % 7, (d - a2 + 7) % 7) - Math.min((b - d + 7) % 7, (d - b + 7) % 7))[0]);
      p.days = [...p.days, d].sort((x, y) => x - y);
    }
    p.n = p.days.length;
    delete p.fz;
    if (p.wl && !p.nv) {
      const c = Math.max(3, Math.ceil(k / p.days.length) + 1);
      p.dk = p.days.length > 1 ? { [p.long[0]]: c } : {};
    }
    if (!p.nv) {
      const L = p.long[0], U = (p.hard || []).filter((x) => (p.ht || {})[x] && p.days.includes(x) && x !== L), z = rat7(p, G.rto(p), i, true).hard, gp = (x, y) => Math.min((x - y + 7) % 7, (y - x + 7) % 7);
      p.hard = U.length && U.length <= z.length ? [...U, ...z.filter((x) => !U.includes(x) && U.every((y) => gp(x, y) > 1))].slice(0, z.length).sort((x, y) => x - y) : z;
      if (H0 && H0.filter((x) => x !== L).length <= G.fdcap(p)) p.hard = H0.filter((x) => x !== L);
      p.hu = 1;
      const m = G.maxK(p), n = G.minK(p);
      p.km = Math.max(n, Math.min(k, m));
      if (p.km < k) toast(`주 ${p.days.length}일은 최대 ${p.km}km예요`);
    } else p.km = p.days.length * p.mn;
    G.E5.d = null;
    G.en();
  };
  const EDIT = (p, i, t, cta) => {
    const E = G.E5.p, L0 = !E && G.PL();
    const g = G.gen(p, Math.max(0, i));
    return `<section class="k5 st5 q3 lv w7e ${G.E5.d != null ? "dy" : ""}">${bk(3, p)}${wide() ? t : t.replace(/(aria-label="뒤로"[\s\S]*?<\/button>)/, '$1<b class="k5tn">요일별 훈련</b>')}<div class="w7h">${E ? `<p class="up">${lab(T9.ks7(G.LP(), i)) || ""} ${spn(T9.ks7(G.LP(), i))}</p>` : L0.w0 && !p.nv ? `<div class="k5v wsel">${[[0, "이번 주"], [1, "다음 주부터"]].map(([k, n]) => `<button class="${G.E5.w === k ? "on" : ""}" aria-pressed="${G.E5.w === k}" ${a("lvw", k)}>${n}</button>`).join("")}</div>` : `<p class="up">${p.nv ? "이번 주" : "한 주"}</p>`}<div class="gh5m"><b id="lvk">${p.nv && !E ? g.km - (p.mn || 20) * ((t2) => p.days.filter((d) => G.E5.w === 0 && t2 !== 6 && (d === 6 || d < t2)).length)(T9.dw(TODAY)) : g.km + (E ? jad(p, i, g) : 0)}</b><small>${p.nv ? "분" : "km"}</small><span class="f1"></span>${p.nv ? "" : `<button class="ib" aria-label="5km 줄이기" ${a("lvm", -5)}>${ic("minus", 24)}</button><button class="ib" aria-label="5km 늘리기" ${a("lvm", 5)}>${ic("plus", 24)}</button>`}</div></div><div class="w7b">${DAY(p, Math.max(0, i), E)}</div><div class="k5b">${cta}</div></section>`;
  };
  const hr = (g) => "tfhr".includes(g);
  const dn7 = (x) => !!G.E5.p && !!on() && (Plan.d[T9.ks7(on(), Math.max(0, G.E5.i || 0))[W7.indexOf(x)]] || []).some((y) => y.k === "run" && y.done);
  const rs7 = (k) => wide() ? `${G.wd1(k)}요일을 휴식일로 바꿨어요` : `${G.wd1(k)}요일을 휴식일로 바꿨어요`;
  const lvw7 = (p, d) => {
    const k0 = JSON.stringify([Plan.d, S.p9]);
    let pr = on(), q = null, g = 0, c = 0, ez = 0;
    const i = G.E5.i;
    try {
      put(pr, i, p);
      if (pr.tg) delete pr.tg[i];
      T9.fill9(pr);
      c = Math.round(wsum(pr, i));
      ez = eas8(pr, i);
      const t = d > 0 ? Math.min(c + cap7(pr, i), Math.floor(c / 5) * 5 + 5) : Math.ceil(c / 5) * 5 - 5;
      wput(pr, i, t);
      pr = on();
      g = Math.round(wsum(pr, i));
      q = get(pr, i);
    } finally {
      [Plan.d, S.p9] = JSON.parse(k0);
      Plan.save();
    }
    if (d > 0 ? g <= c : g >= c) return toast(!ez ? `요일을 눌러 ${d > 0 ? "추가해" : "줄여"} 주세요` : d > 0 ? `남은 날에는 최대 ${c}km예요` : `이 주는 최소 ${c}km예요`);
    G.E5.p = q;
    G.en();
  };
  const lto7 = (d) => `롱런은 ${d === T9.dw(TODAY) && Math.max(0, G.E5.i || 0) === (on() ? T9.wkN(on()) : 0) && (G.E5.p || G.E5.w === 0) ? "오늘로" : WD[d] + "요일로"}`;
  const only7 = (d) => {
    const q = G.cp(), k = q.km;
    q.hard = G.hdD(q).filter((x) => x === d || pas7(G.E5.i, !!G.E5.p, x));
    q.hu = 1;
    delete q.fz;
    q.km = G.lim(q, k);
    G.en();
  };
  A.w7on = () => only7(G.E5.d);
  A.w7k = (k) => {
    const p = G.cp(), d = G.E5.d;
    if (k === "x" && d != null && !wide()) {
      if (!p.days.includes(d)) return;
      if (p.days.length < 2) return toast("하루는 뛰어요");
      const b_ = JSON.stringify(p), l_ = G.lgD(p), n_ = G.hdD(p).length;
      G.E5.d = null;
      A.w7d(d);
      const p2 = G.cp(), l2 = G.lgD(p2), n2 = G.hdD(p2).length;
      if (!p2.nv && !p2.days.includes(d) && (l2 !== l_ || n2 < n_)) T9.say9([l2 !== l_ ? lto7(l2) : "", n2 < n_ ? `빠른 날 ${n2 ? n2 + "일" : "없음"}` : ""].filter(Boolean).join(", "), () => {
        const q = G.cp();
        Object.keys(q).forEach((z) => delete q[z]);
        Object.assign(q, JSON.parse(b_));
        G.en();
      });
      return;
    }
    if (!wide() && !p.nv && hr(k) && G.lgD(p) === d && !p.days.some((x) => x !== d && !pas7(G.E5.i, !!G.E5.p, x) && !dn7(x))) return toast("롱런을 옮길 날이 없어요");
    const f0 = !wide() && !p.nv && hr(k) && G.hdD(p).includes(d) ? ((q) => {
      const g = G.fzk(q, G.E5.i), x = g.R.find((x2) => x2.d === d);
      return x && hr(x.g) ? { q, k: rk(p, x) } : null;
    })(JSON.parse(JSON.stringify(p))) : null;
    delete p.fz;
    if (p.dk) delete p.dk[d];
    if (p.hm) delete p.hm[d];
    if (p.mm) delete p.mm[d];
    if (p.nv) {
      if (k === "x") {
        if (p.days.length < 2) return toast("하루는 뛰어요");
        p.days = p.days.filter((x) => x !== d);
      } else if (!p.days.includes(d)) {
        if (p.days.length >= 3) p.days = p.days.filter((x) => x !== p.days.slice().sort((a2, b2) => Math.min((a2 - d + 7) % 7, (d - a2 + 7) % 7) - Math.min((b2 - d + 7) % 7, (d - b2 + 7) % 7))[0]);
        p.days = [...p.days, d].sort((x, y) => x - y);
      }
      p.km = p.days.length * p.mn;
      return G.en();
    }
    const b = JSON.stringify(p), h0 = G.hdD(p).includes(d), l0 = G.lgD(p);
    kset(p, d, k);
    if (!wide() && !G.rto(p) && hr(k)) p.rt = 0.1;
    if (f0) same7(p, d, f0);
    G.en();
    if (!wide() && hr(k) && !h0) {
      const n = KD.find((x) => x[0] === k)[1], o = G.hdD(p).filter((x) => x !== d && !pas7(G.E5.i, !!G.E5.p, x));
      if (l0 === d && G.lgD(p) !== d) T9.say9(lto7(G.lgD(p)), () => {
        const q = G.cp();
        Object.keys(q).forEach((z) => delete q[z]);
        Object.assign(q, JSON.parse(b));
        G.en();
        if (!wide() && document.querySelector("#layer .sh,.sh")) A.lv7(d);
      });
      else if (o.length) T9.say9(S.fs === "big" ? n : `${WD[d]}요일 ${n}`, () => {
        const q = G.cp();
        Object.keys(q).forEach((z) => delete q[z]);
        Object.assign(q, JSON.parse(b));
        G.en();
        if (!wide() && document.querySelector("#layer .sh,.sh")) A.lv7(d);
      }, [wide() ? `${WD[d]}요일만 빠르게` : "나머지는 이지런", () => {
        const q = G.cp();
        q.hard = G.hdD(q).filter((x) => x === d || pas7(G.E5.i, !!G.E5.p, x));
        q.hu = 1;
        delete q.fz;
        q.km = G.lim(q, JSON.parse(b).km);
        G.en();
      }]);
    } else if (!wide() && l0 === d && G.lgD(p) !== d) T9.say9(lto7(G.lgD(p)), () => {
      const q = G.cp();
      Object.keys(q).forEach((z) => delete q[z]);
      Object.assign(q, JSON.parse(b));
      G.en();
      if (!wide() && document.querySelector("#layer .sh,.sh")) A.lv7(d);
    });
  };
  const same7 = (p, d, f) => {
    const x = G.gen(p, Math.max(0, G.E5.i || 0)).R.find((x2) => x2.d === d);
    if (!x || !hr(x.g)) return;
    let B = null;
    for (let m = 20; m <= 180; m++) {
      const y2 = { g: x.g, m, i: x.i }, s = Math.abs(rk(p, y2) - f.k) * 1e3 + (m % 5 ? 100 : 0) + Math.abs(m - x.m);
      if (!B || s < B[0]) B = [s, y2];
    }
    const z = f.q.fz, y = B[1], r = f.k - rk(p, y);
    z.h[d] = y;
    if (r) {
      const e = Object.keys(z.m).filter((q) => +q !== G.lgD(p) && !pas7(G.E5.i, !!G.E5.p, +q)).sort((a2, b) => z.m[b] - z.m[a2])[0];
      if (e != null) z.m[e] += r;
      else z.K -= r;
    }
    ["dk", "mm"].forEach((n) => {
      if (f.q[n]) p[n] = f.q[n];
    });
    if (p.dk) {
      for (const q in p.dk) if (z.m[q] != null) p.dk[q] = z.m[q];
    }
    p.km = z.K;
    p.fz = z;
  };
  const kset = (p, d, k) => {
    let D = p.days.slice(), H = G.hdD(p).slice(), L = G.lgD(p), gp = (x, y) => Math.min((x - y + 7) % 7, (y - x + 7) % 7);
    const T = { ...p.ht || {} }, K0 = {}, L0 = L;
    G.gen(p, Math.max(0, G.E5.i || 0)).R.forEach((x) => {
      K0[x.d] = rk(p, x);
      if (H.includes(x.d)) T[x.d] = T[x.d] || x.g;
    });
    const newL = () => {
      const hs = hr(k) ? [d] : [], P0 = D.filter((x) => x !== d), P1 = wide() ? P0 : P0.filter((x) => !pas7(G.E5.i, !!G.E5.p, x) && !dn7(x)), C = (P1.length ? P1 : P0).filter((x) => !wide() || !H.includes(x)), sc = (x) => {
        const m2 = Math.min(...H.filter((h) => h !== x && h !== d).concat(hs).map((h) => gp(x, h)), 9);
        return (m2 >= 2 ? 20 : 0) + m2 - (H.includes(x) ? 4 : 0);
      };
      return (C.length ? C : P0).slice().sort((x, y) => sc(y) - sc(x) || y - x)[0];
    };
    let cut = 0, fz = null;
    if (k === "x") {
      if (D.length <= 2) return toast("2일 이상 선택해 주세요");
      {
        const g = G.gen(p, Math.max(0, G.E5.i || 0)), x = g.R.find((x2) => x2.d === d);
        if (x) {
          cut = rk(p, x);
          const m2 = {}, h = {};
          g.R.forEach((z) => {
            if (z.d !== d) "el".includes(z.g) ? m2[z.d] = rk(p, z) : h[z.d] = { g: z.g, m: z.m, i: z.i };
          });
          p.km = g.km - cut;
          fz = { K: p.km, m: m2, h };
        }
      }
      if (d === L) L = newL();
      D = D.filter((x) => x !== d);
      H = H.filter((x) => x !== d && x !== L);
    } else {
      if (!D.includes(d)) D = [...D, d].sort((x, y) => x - y);
      if (k === "l") {
        L = d;
        H = H.filter((x) => x !== d);
      } else {
        if (d === L) {
          L = newL();
          H = H.filter((x) => x !== L);
        }
        if (k === "e") H = H.filter((x) => x !== d);
        else {
          T[d] = k;
          if (!H.includes(d)) {
            const mxf = wide() ? 3 : G.fdcap({ ...p, days: D });
            if (H.length >= mxf) {
              if (wide()) return toast("빠른 날은 최대 3일이에요");
              const o = H.filter((x) => !pas7(G.E5.i, !!G.E5.p, x)).sort((x, y) => gp(x, d) - gp(y, d))[0];
              if (o == null) return toast(`빠른 날은 최대 ${mxf}일이에요`);
              H = H.filter((x) => x !== o);
            }
            H = [...H, d];
          }
          if (H.length > 1 && D.filter((x) => x !== L && !H.includes(x)).length < 1) {
            const o = H.filter((x) => x !== d).sort((x, y) => gp(x, d) - gp(y, d))[0];
            H = H.filter((x) => x !== o);
            toast(WD[o] + "요일은 이지런으로");
          }
        }
      }
    }
    p.days = D;
    p.n = D.length;
    p.long = [L];
    p.hard = H.sort((x, y) => x - y);
    p.kp && delete p.kp[d];
    p.ht = T;
    p.hu = 1;
    let m = G.maxK(p);
    const n = G.minK(p);
    if (!wide() && p.km > m) {
      const k0 = p.km;
      for (let z = 0; z < 12; z++) {
        p.km = m;
        const v = Math.min(k0, G.maxK(p));
        if (v <= m) break;
        m = v;
      }
      if (hr(k) && D.length < 3 && m < k0 * 0.8 && p.dk && p.dk[L] && k0 - p.dk[L] >= 8) {
        p.hm = { ...p.hm || {}, [d]: 45 };
        m = Math.min(k0, Math.round(G.gen({ ...p, km: k0 }, Math.max(0, G.E5.i || 0)).km));
      }
      p.km = k0;
    }
    if (p.km > m) {
      p.km = m;
      const v = G.gen(p, Math.max(0, G.E5.i || 0)).km;
      toast(p.hm && p.hm[d] === 45 && D.length < 3 ? `주간 ${v}km로 조정했어요` : `이 요일로는 최대 ${v}km예요`);
    } else if (p.km < n) p.km = n;
    if (fz && p.km === fz.K) p.fz = fz;
  };
  A.w7n = (n) => {
    const p = G.cp(), i = Math.max(0, G.E5.i || 0), d = G.E5.d, g = G.gen(p, i), x = g.R.find((z) => z.d === d);
    if (!x) return;
    {
      const m = {};
      g.R.forEach((z) => {
        if ("el".includes(z.g) && z.d !== d) m[z.d] = rk(p, z);
      });
      const h = {};
      g.R.forEach((z) => {
        if ("tfhr".includes(z.g) && z.d !== d) h[z.d] = { g: z.g, m: z.m, i: z.i };
      });
      p.fz = { K: g.km + +n, m, h };
    }
    if (hr(x.g)) {
      const m = Math.max(30, Math.min(150, x.m + 5 * +n)), b = g.km;
      p.hm = { ...p.hm || {}, [d]: m };
      p.ht = { ...p.ht || {}, [d]: x.g };
      p.hu = 1;
      const z = G.gen(p, i).R.find((z2) => z2.d === d);
      p.km = b + rk(p, z) - rk(p, x);
      p.fz.K = p.km;
    } else {
      const k = rk(p, x) + +n;
      if (k < 2 || k * G.mid(p, "e") / 60 > 230) return toast(k < 2 ? "최소 2km예요" : "하루 최대 거리예요");
      p.mm && delete p.mm[d];
      p.dk = { ...p.dk || {}, [d]: k };
      p.km = g.km + +n;
      if (x.lg) G.E5.hl = 1;
    }
    p.ku = 1;
    G.en();
  };
  A.w7a = () => {
    const p = G.cp(), d = G.E5.d;
    p.dk && delete p.dk[d];
    p.mm && delete p.mm[d];
    p.hm && delete p.hm[d];
    delete p.fz;
    p.km = G.lim(p, p.km);
    G.en();
  };
  let sgA = 0;
  A.sg6 = (x) => {
    sgA = x === "all" ? 1 : 0;
    const r = G.cp().run || 1.5, c = Math.max(0, SG.indexOf(r)), L = sgA ? SG : SG.slice(Math.max(0, Math.min(SG.length - 4, c - 1))).slice(0, 4);
    sheet(`<div class="p s9 sg6"><h2 class="h2">달리기와 걷기</h2><div>${L.map((v) => `<button class="${v === r ? "on" : ""}" aria-pressed="${v === r}" ${a("sg7", v)}>${stg(v)}</button>`).join("")}</div>${sgA ? "" : `<button class="k5l" ${a("sg6", "all")}>전체 보기</button>`}<button class="k5l" ${a("sg8")}>내 기록 입력</button></div>`);
  };
  A.sg7 = (v) => {
    closeSheet();
    const p = G.cp();
    p.run = +v;
    nvm7(p);
    G.en();
  };
  A.sg8 = () => {
    closeSheet();
    A.g7e();
  };
  A.w7g = (n) => {
    const p = G.cp();
    p.run = SG[Math.max(0, Math.min(SG.length - 1, SG.indexOf(p.run || 1.5) + +n))];
    nvm7(p);
    G.en();
  };
  A.w7q = (n) => {
    const p = G.cp();
    delete p.mm;
    p.mn = wide() ? Math.max(20, Math.min(60, (p.mn || 20) + +n)) : Math.max(10, Math.min(120, (p.mn || 20) + +n));
    p.km = p.mn * p.days.length;
    G.en();
  };
  const o9 = R.new9;
  R.new9 = (...q) => {
    if (wide()) return o9(...q);
    const M = K9.M;
    if (!M.p) K9.fresh();
    const p = G.PL();
    if (M.q <= 1) return GOAL(false);
    if (p.nv) {
      p.w0 = null;
      p.no0 = 1;
    }
    if (M.q === 2) return p.nv ? NV2() : K2();
    if (M.q === 3 && p.nv) return EDIT(p, -1, G.topL(3), `<button class="k5go" ${a("lvs")}>오늘부터 시작</button>`);
    const h = o9(...q);
    if (M.q !== 3) return h;
    const c = p.nv ? p : G.cp(), b = h.match(/<button class="k5go"[\s\S]*?<\/button>/);
    return EDIT(c, -1, G.topL(3), b ? b[0] : "");
  };
  const oe = R.lve;
  R.lve = (...q) => wide() ? oe(...q) : (() => {
    if (!G.E5.p) {
      const pr = on();
      if (!pr) return "";
      G.E5.i = T9.W9.i == null ? T9.wkN(pr) : T9.W9.i;
      G.E5.p = JSON.parse(JSON.stringify(pw(pr, G.E5.i)));
    }
  })() || EDIT(G.E5.p, G.E5.i, `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div>`, `<button class="k5go" ${a("lvo", 0)}>저장</button>`);
  {
    const o = A.lvc;
    A.lvc = () => {
      G.E5.pi = null;
      G.E5.hl = 0;
      o();
      const pr = on();
      if (wide() || !pr || !pr.lv || pr.p.nv) return;
      const i = G.E5.i, p = G.E5.p, ks = T9.ks7(pr, i);
      let ch = 0;
      ks.forEach((k) => {
        const x = runk(k);
        if (x && x.done && x.src === "p9") {
          const d = T9.dw(k);
          if (p.days.includes(d) && !p.hard.includes(d)) {
            p.dk = { ...p.dk || {}, [d]: Math.max(2, Math.round(kv(x))) };
            ch = 1;
          }
        }
      });
      if (ch) {
        ks.forEach((k) => {
          const x = runk(k), d = T9.dw(k);
          if (x && !x.done && mine7(x) && k >= TODAY && "tfhr".includes(x.g) && p.hard.includes(d)) {
            p.hm = { ...p.hm || {}, [d]: x.m };
            p.ht = { ...p.ht || {}, [d]: x.g };
            p.hi = { ...p.hi || {}, [d]: { g: x.g, m: x.m, i: x.i } };
          }
        });
        delete p.fz;
        p.km = Math.max(G.minK(p), wt(pr, i));
        re();
      }
    };
  }
  {
    const o = A.lvo;
    A.lvok = (v) => {
      closeSheet();
      const E = G.E5, pr = on();
      if (+v > 0) {
        ["fz", "dk", "mm", "hm"].forEach((n) => {
          delete E.p[n];
        });
        E.p.km = G.lim(E.p, +v);
      }
      pr.okw = E.i;
      A.lvo(0);
    };
    A.lvo = (f) => {
      const pr = on(), i = G.E5.i;
      if (pr && G.E5.p && nvA(G.E5.p, i, pr.p.mn, () => A.lvo(f))) return;
      if (0) {
        const v = G.gen(G.E5.p, i).km, m = lim2(pr, i), t = wt(pr, i);
        if (v > m && v > t) {
          const n = Math.max(m, t);
          return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><button class="btn" ${a("lvok", n)}>${n}km로</button><button class="btn gh" ${a("lvok", 0)}>${v}km로 저장</button></div>`);
        }
      }
      const e_ = G.E5.p, b_ = !wide() && e_ && !e_.nv ? [lg7(pw(pr, i), i), lg7(e_, i), ((pr.wk || {})[i] || {}).lo, G.E5.hl] : 0;
      if (pr.tg) delete pr.tg[i];
      o(f);
      const p = on();
      if (b_ && p.wk && p.wk[i] && b_[1]) {
        if (b_[1] < b_[0] && b_[3]) p.wk[i].lo = b_[1];
        else if (b_[2]) p.wk[i].lo = Math.max(b_[2], b_[1]);
      }
      if (+f && p.tg) {
        for (const k in p.tg) if (+k >= i) delete p.tg[k];
      }
      if (p.p.nv) p.name = gn(p.p);
      re();
    };
  }
  const flag = (k) => G.rcs().filter((x) => x.d === k).map((x) => `<li class="w7r"><button ${a("go", "race", JSON.stringify({ i: x.i }))}><span class="pkd"><b>${WD[T9.dw(k)]}</b><small>${+k.slice(8)}</small></span><b class="el">${x.n}</b>${k >= TODAY && G.rkm(k) ? `<span class="pkm">${G.rkm(k)}<small>km</small></span>` : ""}${ic("flag", 20)}</button></li>`).join("");
  let U8 = null;
  const hpn = (x, k) => U8 !== x.u || x.done ? "" : `<div class="pk5b ho8"><div class="k5v t" aria-label="시간">${[10, 15, 20, 30, 40, 60].map((m) => `<button class="${x.m === m ? "on" : ""}" aria-pressed="${x.m === m}" ${a("ho8m", x.u, m)}>${m}분</button>`).join("")}</div><div class="k5v w" aria-label="요일">${((q0) => W7.map((d, i) => {
    const q = T9.kn(q0, i);
    return `<button class="${q === k ? "on" : ""}" ${q < TODAY ? "disabled" : ""} aria-pressed="${q === k}" ${a("ho8k", x.u, q)}>${WD[d]}</button>`;
  }).join(""))(T9.kn(k, -((T9.dw(k) + 1) % 7)))}</div>${k === TODAY ? `<button class="k5x" ${a("hub")}>지금 시작</button>` : ""}${wide() ? "" : `<button class="k5x" ${a("st6c", x.u)}>헬스 변경</button>`}<button class="k5x" ${a("ho8x", x.u)}>${k === TODAY ? "오늘" : WD[T9.dw(k)] + "요일"} 쉬기</button></div>`;
  A.ho8 = (u) => {
    U8 = U8 === u ? null : u;
    if (U8 && N5.ph()) NTX.hold();
    re();
  };
  A.ho8m = (u, m) => {
    const f = T9.F9(u), s = T9.snap(), x = f[2];
    if (!xmin(x, +m)) return;
    T9.redo();
    re();
    T9.say9(`${x.m}분`, T9.undo(s));
  };
  A.st6c = (u) => {
    const f = T9.F9(u), x = f && f[2];
    if (!x) return;
    let c = "";
    try {
      c = SET(x.id).c || "";
    } catch {
    }
    const n = T9.nm9(x), R2 = R9;
    const L = R2.SC.map((q) => [q, R2.ST.find((e) => e.c === q[0] && R2.sid(e, x.m))]).filter((z) => z[1]), cu = (L.find(([q]) => n.startsWith(q[1])) || [[]])[0][0];
    U8 = null;
    sheet(`<div class="p s9 m7s st6 dy6"><h2 class="h2">헬스 변경</h2><div class="k5v w7k">${L.map(([q, e]) => `<button class="${q[0] === cu ? "on" : ""}" aria-pressed="${q[0] === cu}" ${a("st6s", u, e.id)}>${q[1]}<small>${q[2].split(", ")[0]}</small></button>`).join("")}</div></div>`);
  };
  A.st6s = (u, id) => {
    const f = T9.F9(u), x = f && f[2], e = R9.ST.find((q) => q.id === id);
    closeSheet();
    if (!x || !e) return;
    const s = T9.snap();
    x.id = R9.sid(e, x.m);
    delete x.nn;
    delete x.my;
    try {
      const z = SET(x.id);
      x.n = z.n;
      if (z.mv) x.mv = z.mv;
    } catch {
    }
    T9.redo();
    re();
    T9.say9(`${T9.nm9(x)} ${x.m}분`, T9.undo(s));
  };
  A.ho8k = (u, k) => {
    const f = T9.F9(u);
    if (!f || f[0] === k) return;
    const s = T9.snap(), x = f[2];
    Plan.d[f[0]] = Plan.d[f[0]].filter((z) => z !== x);
    (Plan.d[k] = Plan.d[k] || []).push(x);
    T9.redo();
    re();
    T9.say9(`${WD[T9.dw(k)]}요일로 이동했어요`, T9.undo(s));
  };
  A.ho8x = (u) => {
    const f = T9.F9(u), s = T9.snap();
    Plan.d[f[0]] = Plan.d[f[0]].filter((z) => z !== f[2]);
    U8 = null;
    T9.redo();
    re();
    T9.say9(`${T9.nm9(f[2])} 삭제했어요`, T9.undo(s));
  };
  const strow = (z, k) => `<li class="w7s" data-k="${k}"><button aria-expanded="${U8 === z.x.u}" ${a("ho8", z.x.u)}><span class="pkd"></span><b class="el" data-g="s">${T9.nm9(z.x)}</b><span class="pkm">${z.x.done ? ic("check", 20) : z.x.m + "<small>분</small>"}</span></button>${hpn(z.x, k)}</li>`;
  const WEEK = (pr) => {
    const Z = T9.W9;
    Z.id = pr.id;
    const c = T9.wkN(pr);
    if (pr.W.length < c + 6) {
      G.blk(pr, Math.max(c + 1, pr.W.length), c + 9);
      T9.fill9(pr);
    }
    if (Z.i == null || Z.i >= pr.W.length || Z.i < 0) Z.i = c;
    const i = Z.i, ks = T9.ks7(pr, i), L = ks.flatMap((k) => (Plan.d[k] || []).filter((x) => !x.sk).map((x) => ({ k, x }))), nv = pr.p.nv, dn = ks.reduce((t2, k) => t2 + dn1(k), 0), s = wsum(pr, i), t = wt(pr, i), past = ks[6] < TODAY, fut = ks[0] > TODAY, sh = !past && !nv ? Math.round(t - s) : 0, o = (pr.wk || {})[i] || {}, q = pw(pr, i), tp = i === c && !fut ? tip2(pr) : null, rf = nv ? 1 : G.rcf(pr, i), rw = rf < 1 ? G.rcs().some((r) => r.d >= ks[0] && r.d <= ks[6]) ? "대회 주" : G.rcs().some((r) => r.d > ks[6] && Math.round((pd(r.d) - pd(ks[6])) / 864e5) <= 14) ? "대회 앞" : "대회 뒤" : "", of = pr.off && pr.off[1] > TODAY && pr.off[1] > ks[0] && pr.off[0] <= ks[6] ? pr.off : null, b0 = pr.p.km, ms = o.au && !o.lt ? (pr.sb = pr.sb || {}, pr.sb[i] = Math.min(q.km, G.gen(q, i).km)) : (pr.mk7 || {})[G.ym(ks[3])] != null ? (pr.sb || {})[i] || 0 : 0, big = String(f1(dn) + t).length >= 6;
    G.pln = 0;
    if (!past && !pl(pr, i) && !ks.every((k) => k < TODAY || ofk(pr, k))) return PLAN(pr, i, ks);
    return `<section class="k5 st5 wk5 lv w7w">${bk(1, pr.p)}<div class="k5t">${T9.tabs("prog")}</div>${wide() ? T9.restC() : ""}
<div class="w7t"><button class="ib" aria-label="지난주" ${i ? a("wi9", i - 1) : "disabled"}>${ic("back", 20)}</button><b${!wide() && !lab(ks) && spn(ks).length > 12 ? ' class="lg7"' : !wide() && !lab(ks) && spn(ks).length > 8 ? ' class="md7"' : ""}>${lab(ks) || spn(ks)}${wide() && lab(ks) ? `<small>${sp2(ks)}</small>` : ""}</b><button class="ib nx" aria-label="다음 주" ${a("wi9", i + 1)}>${ic("back", 20)}</button><span class="f1"></span>${TG("prog")}${!wide() && !past ? `<button class="ib w7a8" aria-label="훈련 조정" ${a("w7s")}>${ic("sliders", 22)}</button>` : ""}</div>
<div class="gh5m w7n ${big ? "l7" : ""}">${dn > 0 ? `<b class="d">${f1(dn)}</b><i>/</i>` : ""}<button class="m7b" ${past || nv ? "disabled" : a("w7j")}><b>${t}</b><small>${un(pr)}</small></button><span class="f1"></span>${past ? "" : !wide() ? CT10.pm() : `<button class="w7s6" ${a("w7s")}>${ic("sliders", 20)}조정</button>`}</div>${wide() ? "" : `<p class="w7d8">${past ? "" : nv ? `하루 ${(pw(pr, i) || {}).mn || 20}분` : CT10.cmp(pr, i, t)}</p>`}
${of ? `<button class="lvtp" ${a("w7r")}><span>${md_(of[1])}부터 재개</span><b>훈련 재개</b></button>` : rw && o.fx && !past && (wide() || (o.rf || 1) > rf + 0.01) && t > Math.round(b0 * rf) + ks.reduce((q2, k) => q2 + G.rkm(k), 0) + 2 ? `<button class="lvtp" ${a("w7u")}><span>${rw}${rw === "대회 주" ? "예요" : "이에요"}</span><b>${Math.round(b0 * rf) + Math.round(ks.reduce((q2, k) => q2 + G.rkm(k), 0))}km로</b></button>` : tp && /^(gp|S|P)/.test(tp[0]) ? `<button class="lvtp" ${a("w7t", tp[0])}><span>${tp[1]}</span><b>${tp[2]}</b></button>` : sh >= 2 && !easy7(pr, i) && ks[6] >= TODAY && (addl(pr, i, sh) || fillw(pr, i, sh) >= 2) ? `<button class="lvtp" ${a("w7l")}><span>${sh}km 부족</span><b>${flab(pr, i, sh)}</b></button>` : tp ? `<button class="lvtp" ${a("w7t", tp[0])}><span>${tp[1]}</span><b>${tp[2]}</b></button>` : 0 ? `<button class="lvtp" ${a("w1lx", Math.round(b0 * 0.8))}><span>회복 주 추천</span><b>${Math.round(b0 * 0.8)}km로</b></button>` : wide() && fut && !nv ? `<div class="k5v w7c">${((B) => rw ? [] : [[Math.round(B * 0.8), "회복"], [B, "유지"], ...((z) => z > B ? [[z, "늘리기"]] : [])(Math.min(Math.round(B * 1.1), wide() ? 999 : G.maxK(((q2) => {
      ["fz", "dk", "mm"].forEach((n) => {
        delete q2[n];
      });
      return q2;
    })(get(pr, i)))))])(((c2) => {
      const y = b0 + "." + ms;
      if (!c2[i] || ![0.8, 1, 1.1].some((f) => Math.abs(Math.round(c2[i][1] * f) - t) <= 1)) c2[i] = [y, t];
      return c2[i][1];
    })(pr.cb = pr.cb || {})).map(([v, n]) => `<button class="${Math.abs(t - v) < 1 ? "on" : ""}" ${a("w7v", v)}>${n}<small>${v}</small></button>`).join("")}</div>` : TL && TL.i === i && !wide() ? `<div class="lvtp tl11"><span>${TL.a}</span><b>${TL.b}${ic("check", 20)}</b></div>` : ""}
<ul class="pk5l d7">${ks.map((k) => {
      const Q = L.filter((z) => z.k === k), run = Q.filter((z) => z.x.k === "run"), str = Q.filter((z) => z.x.k !== "run");
      return flag(k) + (run.length ? run.map((z) => row5(pr, z)).join("") + str.map((z) => strow(z, k)).join("") : str.length ? str.map((z) => row5(pr, z)).join("") : past || k < TODAY || flag(k) ? "" : `<li class="pk50 ${k === TODAY ? "pktd" : "rs6"}" data-k="${k}"><span class="pkd"><b>${WD[T9.dw(k)]}</b><small>${+k.slice(8)}</small></span><span>${wide() ? "휴식" : "휴식일"}</span></li>`);
    }).join("") || '<li class="pk5e">달린 날이 없어요</li>'}</ul>
</section>`;
  };
  const cl = () => {
    if (wide()) return;
    [...T9.onL(), ...T9.st9().L.filter((x) => x.df)].forEach((pr) => {
      if (!pr.lv || !pr.pl) return;
      for (const k in Plan.d) if (k >= TODAY && Plan.d[k].some((x) => x.pid === pr.id && x.src === "p9" && !x.done && !x.hd) && !pr.pl[wi(pr, k)] && !NM7.on(k)) Plan.d[k] = Plan.d[k].filter((x) => !(x.pid === pr.id && x.src === "p9" && !x.done && !x.hd));
    });
  };
  const mkdf = () => {
    const z = T9.st9(), m = S.me9 || {}, d = [5, 10, 21, 42].includes(Math.floor(m.dist)) ? Math.floor(m.dist) : 10, p = { aim: "time", dist: d, goal: m.now || 3600, now: m.now || 3600, rt: 0.2, lk: "e", days: [1, 3, 5, 6], long: [6], L1: 1, kn: 1, lt: 1, can: 60, hu: 0, n: 4 };
    p.rt = G.bv(p) < 34 ? 0 : 0.2;
    p.km = G.recK(p);
    p.hard = G.recH({ ...p, hard: [] });
    const pr = { id: ++z.n, lv: 1, df: 1, name: gn(p), st: "on", start: TODAY, p, W: [], ov: {}, wk: {}, tg: {}, mk7: {}, pl: {}, nr: m.now ? 0 : 1, hs: [[TODAY, p.goal]] };
    z.L.push(pr);
    G.blk(pr, 0);
    G.E5.pi = null;
    T9.W9.i = 0;
    save();
    return pr;
  };
  const lr7 = (b, e) => {
    const run = (k) => (Plan.d[k] || []).some((x) => x.k === "run" && !x.sk && (x.done || k >= TODAY)), K = Object.keys(Plan.d);
    if (dd7(b, e) < 7 && !K.some((k) => k >= b && k < e && run(k))) return b;
    return K.filter((k) => k < b && run(k)).sort().pop() || b;
  };
  const nof7 = (pr, n) => {
    if (!pr.p.nv) return delete pr.run0;
    const b = pr.run0 || pr.p.run || 1.5, j = SG.indexOf(b);
    pr.run0 = b;
    pr.p.run = SG[Math.max(0, j - (n >= 14 ? 2 : n >= 7 ? 1 : 0))];
  };
  const nvm7 = (p) => {
    const m = wide() ? p.run >= 10 ? 30 : 20 : { 10: 25, 15: 30, 20: 35, 30: 30 }[p.run] || 20;
    if ((p.mn || 20) < m) {
      p.mn = m;
      p.km = m * p.days.length;
    }
  };
  const dd7 = (a2, b) => Math.round((pd(b) - pd(a2)) / 864e5), brk7 = (pr, nv) => {
    if (wide() || !pr || pr.off || !pr.p || !!pr.p.nv !== !!nv) return null;
    if (pr.hf && !nv && dd7(pr.hf, TODAY) < 28) return { n: 30, r: pr.hf, h: 1 };
    const D = Object.keys(Plan.d).filter((d) => d <= TODAY && Plan.d[d].some((x) => x.k === "run" && x.done)).sort(), miss = (a2, b, n2) => n2 >= 14 || Object.keys(Plan.d).some((d) => d > a2 && d < b && Plan.d[d].some((x) => x.k === "run" && !x.done && !x.sk)) || Object.keys(pr.rsd || {}).some((d) => d > a2 && d < b);
    if (!D.length) return null;
    const L = D[D.length - 1], n = dd7(L, TODAY);
    if (n >= 7 && miss(L, TODAY, n)) return { n, r: TODAY, now: 1, L };
    for (let j = D.length - 1; j > 0 && dd7(D[j], TODAY) <= 21; j--) {
      const g = dd7(D[j - 1], D[j]);
      if (g >= 7 && miss(D[j - 1], D[j], g)) return { n: g, r: D[j] };
    }
    return null;
  }, gap7 = (pr, nv) => {
    const b = brk7(pr, nv);
    return b && b.now ? b.n : 0;
  }, BK7 = { on: 0 }, gpf = (pr, i, b) => {
    return 1;
    const c = T9.wkN(pr);
    if (!b || i < c) return 1;
    let r = c;
    for (let z = 0; z < 4 && c - z >= 0; z++) if (T9.ks7(pr, c - z).includes(b.r)) {
      r = c - z;
      break;
    }
    if (b.now && !pl(pr, c) && i > c) r = c + 1;
    const F = b.n >= 28 ? [0.5, 0.5, 0.75] : b.n >= 14 ? [0.5, 0.75] : [0.67], b1 = T9.ks7(pr, r).includes(b.r) && G.one5(pr, b.r) ? 1 : 0;
    return i < r ? 1 : i === r ? F[0] : F[i - r - b1] || 1;
  };
  const back7 = (v) => {
    const pr = on(), nv = !!pr.p.nv, b = brk7(pr, nv);
    if (!b) return;
    if (!v) {
      pr.gsk = b.L;
      return save();
    }
    if (nv) {
      const j = SG.indexOf(pr.p.run || 1.5);
      if (j > 0) A.w7t("S" + SG[Math.max(0, j - (b.n >= 14 ? 2 : 1))]);
      pr.gsk = b.L;
      return save();
    }
    const c = T9.wkN(pr);
    pr.gsk = b.L;
    if (!wide() && window.TN12) {
      TN12.ez(b.r > TODAY ? b.r : TODAY, T9.kn(b.r, b.n >= 28 ? 14 : 7));
      T9.redo();
      return save();
    }
    G.E5.pi = null;
    [c, c + 1, c + 2, c + 3].filter((i) => i === c || pl(pr, i) && (gpf(pr, i, b) < 1 || T9.ks7(pr, i)[0] < T9.kn(b.r, b.n >= 28 ? 14 : 7))).forEach((i) => {
      pr.wk && delete pr.wk[i];
      pr.tg && delete pr.tg[i];
      G.blk(pr, i, i + 1);
      put(pr, i, ini(pr, i, T9.ks7(pr, i)));
    });
    T9.fill9(pr);
    T9.redo();
    save();
  };
  setTimeout(() => {
    if (window.WK7) {
      WK7.brk = (pr) => brk7(pr, !!pr.p.nv);
      WK7.brm = (pr) => {
        const c = T9.wkN(pr), z = JSON.parse(JSON.stringify(pr.wk || {})), t = T9.dw(TODAY);
        if (pr.wk) delete pr.wk[c];
        let m = 0;
        try {
          const x = G.gen(ini(pr, c, T9.ks7(pr, c)), c).R.find((x2) => x2.d === t);
          m = x ? x.m : 0;
        } finally {
          pr.wk = z;
        }
        return m;
      };
      WK7.back = back7;
    }
  }, 0);
  const lg7 = (p, i) => {
    const l = p.nv ? 0 : G.gen(p, i).R.find((x) => x.lg);
    return l ? rk(p, l) : 0;
  };
  const lb7 = (pr, i) => {
    let m = 0, any = 0;
    for (let j = Math.max(0, i - 4); j < i; j++) {
      const o = (pr.wk || {})[j];
      if (!o) continue;
      if (o.lo) {
        any = 1;
        m = Math.max(m, o.lo);
      } else m = Math.max(m, lg7(G.pw(pr, j), j));
    }
    return any ? m : 0;
  };
  const lo7 = (pr, i, p) => {
    return 0;
    const v = lb7(pr, i);
    if (wide() || p.nv || !v || !(p.long || []).length || G.rcf(pr, i) < 1) return 0;
    const z = Math.max(Math.round(v * 1.1), v + 1), L = p.long[0], l = G.gen(p, i).R.find((x) => x.lg);
    if (!l || rk(p, l) <= z) return 0;
    delete p.fz;
    p.mm && delete p.mm[L];
    p.dk = { ...p.dk || {}, [L]: z };
    for (let q = 0; q < 120 && p.km > G.minK(p); q++) {
      const g = G.gen(p, i);
      if (g.km <= G.maxK(p) + 1 && !g.R.some((x) => x.g === "e" && rk(p, x) > z)) break;
      const k = p.km;
      p.km = G.lim(p, k - 1);
      if (p.km >= k) break;
    }
    return z;
  };
  const ini = (pr, i, ks) => {
    const p = ini2(pr, i, ks);
    if (!wide() && !p.nv && !(pr.wk || {})[i]) {
      if (pr.off && !p.rs && p.km < pr.p.km && i >= T9.wkN(pr)) p.rs = 1;
      const z = lo7(pr, i, p);
      if (z) p.lo7 = z;
    }
    return p;
  };
  const ini2 = (pr, i, ks) => {
    const p = ini1(pr, i, ks), b = brk7(pr), f = gpf(pr, i, b);
    if (!b || p.nv || i < T9.wkN(pr) || !BK7.on) return p;
    {
      const e2 = T9.kn(b.r, b.n >= 28 ? 14 : 7), z = W7.filter((d) => ks[W7.indexOf(d)] >= b.r && ks[W7.indexOf(d)] < e2);
      if (z.length) {
        p.nb = z;
        p.nl = [.../* @__PURE__ */ new Set([...p.nl || [], ...z])];
      }
    }
    if (f < 0.7) {
      const k = p.km;
      ["fz", "dk", "mm", "hm", "ht", "kp"].forEach((q) => {
        delete p[q];
      });
      p.hard = [];
      p.hu = 1;
      p.rs = 1;
      p.lk = "e";
      p.gp = b.h ? 0 : b.n;
      p.km = Math.max(5, G.minK(p), Math.min(G.maxK(p), Math.round(k * f)));
      return p;
    }
    const e = T9.kn(b.r, b.n >= 28 ? 14 : 7), h = G.hdD(p), g = h.filter((d) => ks[W7.indexOf(d)] >= e);
    if (f < 1) {
      p.km = Math.max(G.minK(p), Math.round(p.km * f));
      delete p.fz;
      p.gp = b.h ? 0 : b.n;
      p.rs = 1;
    }
    if (g.length < h.length) {
      p.hard = g;
      p.hu = 1;
    }
    return p;
  };
  const ini1 = (pr, i, ks) => {
    const p = ini0(pr, i, ks);
    if (!wide() && !p.nv && (p.hard || []).length) {
      const o = pr.off, n = o ? Math.round((pd(o[1]) - pd(o[2] || o[0])) / 864e5) : 0, e = n >= (WB5() ? 4 : 5) ? T9.kn(G.ofr(pr), !wide() && n >= 28 ? 14 : n >= 7 ? 7 : 2) : "", RC = [], bad = G.hdD(p).filter((d) => {
        const k = ks[W7.indexOf(d)];
        return e && k >= o[1] && k < e || RC.some((x) => {
          const z = Math.round((pd(x.d) - pd(k)) / 864e5);
          return z === 1 || z === 2 || z < 0 && -z <= ((m) => m >= 42 ? 14 : m >= 21 ? 10 : 7)(Math.max(...x.k));
        });
      });
      if (bad.length) {
        const k0 = G.gen(p, i).km;
        p.hard = G.hdD(p).filter((d) => !bad.includes(d));
        p.hu = 1;
        delete p.fz;
        bad.forEach((d) => ["ht", "hm", "kp"].forEach((q) => p[q] && delete p[q][d]));
        p.km = G.lim(p, k0);
      }
    }
    if (!pr.off) return p;
    const X = W7.filter((d) => ofk(pr, ks[W7.indexOf(d)]));
    let D = p.days.filter((d) => !X.includes(d));
    if (D.length === p.days.length) return p;
    p.rs = 1;
    if (!D.length) D = [W7.slice().reverse().find((d) => !X.includes(d))].filter((d) => d != null);
    if (!D.length) return p;
    if (p.nv) {
      p.days = D;
      p.long = [D[D.length - 1]];
      p.km = p.mn * D.length;
      return p;
    }
    const f = D.length / p.days.length;
    p.days = D;
    p.n = D.length;
    if (!D.includes(p.long[0])) p.long = [D.includes(6) ? 6 : D[D.length - 1]];
    ["dk", "mm", "hm", "fz", "kp"].forEach((n) => {
      delete p[n];
    });
    p.hard = D.length < 3 ? [] : G.recH({ ...p, hard: [] });
    {
      const n = Math.round((pd(pr.off[1]) - pd(pr.off[0])) / 864e5), e = n >= 4 ? T9.kn(pr.off[1], n >= 7 ? 7 : 2) : "";
      if (e) p.hard = p.hard.filter((d) => ks[W7.indexOf(d)] >= e);
    }
    p.hu = 1;
    p.km = Math.max(G.minK(p), Math.min(G.maxK(p), Math.round(p.km * f)));
    return p;
  }, ini0 = (pr, i, ks) => {
    const c = T9.wkN(pr), t = T9.dw(TODAY), p = JSON.parse(JSON.stringify(pw(pr, i)));
    if (0) {
      const d = Math.round(T9.ks7(pr, i - 1).reduce((q2, k) => q2 + dn1(k), 0));
      if (wide()) {
        if (d > p.km * 1.05 && G.rcf(pr, i) === 1 && !pr.off) p.km = G.lim(p, d);
      } else if (G.rcf(pr, i) === 1 && !pr.off) {
        const u = uk7(pr, 1);
        p.km = G.lim(p, Math.max(d > p.km * 1.05 && d <= u * 1.3 ? d : 0, Math.min(p.km, Math.round(u * 1.3))));
      }
    }
    if (i !== c || t === 6) return p;
    const av = [0, 1, 2, 3, 4, 5].filter((d) => d >= t), al = [];
    if (pr.df || !pr.p.days.some((d) => av.includes(d))) for (let d = t; d <= 5; d += 2) al.push(d);
    const D = al.length ? al : pr.p.days.filter((d) => av.includes(d));
    if (p.nv) {
      p.days = D.slice(0, 3);
      p.long = [p.days[p.days.length - 1]];
      p.hard = [];
      p.km = p.mn * p.days.length;
      return p;
    }
    const n = Math.max(3, pr.p.days.length), q = D.length > 1 ? G.w0L({ ...p, days: [.../* @__PURE__ */ new Set([...D, ...pr.p.days.filter((d) => !av.includes(d))])].sort((a2, b) => a2 - b), nu: 1 }) : null;
    if (q) {
      delete q.w0;
      q.wl = 1;
      if (pr.df && q.days.length < 3) {
        q.hard = [];
        q.ht = {};
        if (G.bv(q) >= 50) q.km = Math.max(q.km, Math.round(G.recK({ ...q, days: [1, 2, 3, 5, 6] }) / 5 * q.days.length * 0.9));
        q.km = Math.max(G.minK(q), Math.min(q.km, G.maxK(q)));
        if (q.days.length > 1) q.dk = { [q.long[0]]: Math.ceil(q.km / 2) + 1 };
      }
      return q;
    }
    p.days = D;
    p.long = [D[0]];
    p.hard = [];
    p.hu = 1;
    p.km = Math.max(3, Math.round(pr.p.km / n));
    return p;
  };
  const slow = (p) => !p.nv && G.bv(p) < 34, RT5 = (p) => slow(p) || G.rto(p) === 0 ? [[0, "10:0"], ...G.RTO.slice(0, 4)] : G.RTO;
  const RQ = [["nv", "입문"], ["10.3600", "10K 60분"]];
  A.w1r = (k) => {
    const pr = on(), q = pr.p;
    delete pr.nr;
    if (k === "nv") Object.assign(q, { dist: 5, nv: 1, fn: 0, run: 1.5, mn: 20, days: [0, 2, 4], long: [4], hard: [], km: 60, hu: 0 });
    else {
      const [d, g] = String(k).split(".").map(Number);
      Object.assign(q, { dist: d, goal: g, now: g, r: void 0, nv: 0, fn: 0, days: [1, 3, 5, 6], long: [6], hu: 0 });
      if (G.recK(q) < 20) q.days = [1, 3, 6];
      q.rt = slow(q) ? 0 : 0.2;
      q.km = G.recK(q);
      q.hard = G.recH({ ...q, hard: [] });
    }
    q.n = q.days.length;
    pr.wk = {};
    pr.name = gn(q);
    pr.hs = [[TODAY, q.goal]];
    G.E5.pi = null;
    G.blk(pr, 0);
    save();
    re();
  };
  A.w1j = () => {
    const t = G.gen(G.E5.p, G.E5.i).km;
    sheet(`<div class="p s9 m7s"><h2 class="h2">주간 거리</h2><div class="k5v">${[10, 20, 30, 40, 50, 60, 80, 100, 150, 200].map((v) => `<button class="${t === v ? "on" : ""}" ${a("w1jg", v)}>${v}</button>`).join("")}</div><div class="m7i"><input class="in9" id="w1v" type="number" inputmode="numeric" min="5" max="${wide() ? 260 : 400}" value="${t}" aria-label="주간 거리 km"><button class="btn" ${a("w1jk")}>확인</button></div></div>`);
  };
  const free7 = (p) => {
    if (p.wl && p.fz && p.fz.z) delete p.fz;
    if (p.wl && !p.fz) delete p.dk;
  }, cap7c = (p) => {
    if (!p.wl || p.fz || p.days.length < 2 || !p.long.length) return 0;
    const L = p.long[0], g = G.gen(p, G.E5.i).R.find((x) => x.lg), c = Math.ceil(p.km / p.days.length) + 1;
    if (!g || rk(p, g) <= c) return 0;
    p.dk = { [L]: c };
    if (G.maxK(p) < p.km) delete p.dk;
    return 1;
  }, cap7l = (p) => {
    if (cap7c(p)) G.en();
  };
  A.w1v = (v) => {
    const p = G.E5.p;
    free7(p);
    A.lvm(Math.max(G.minK(p), Math.min(G.maxK(p), +v)), 1);
    cap7l(p);
  };
  A.w1mx = () => {
    const p = G.E5.p;
    free7(p);
    return [G.minK(p), G.maxK(p)];
  };
  A.w1jg = (v) => {
    const p = G.E5.p;
    free7(p);
    closeSheet();
    if (+v > G.maxK(p)) {
      toast(`이 요일로는 최대 ${G.maxK(p)}km예요`);
      v = G.maxK(p);
    } else if (+v < G.minK(p)) {
      toast(`이 요일로는 ${G.minK(p)}km부터`);
      v = G.minK(p);
    }
    A.lvm(+v, 1);
    cap7l(p);
  };
  A.w1jk = () => {
    const v = +document.querySelector("#w1v").value;
    if (!(v >= 5 && v <= (wide() ? 260 : 400))) return toast(`5km에서 ${wide() ? 260 : 400}km 사이로 입력해 주세요`);
    A.w1jg(Math.round(v));
  };
  const stp7 = (t, d) => {
    const k = +d < 0 ? t - 1 : t;
    return k < 30 ? 2 : k < 100 || !wide() ? 5 : 10;
  };
  A.w1m = (d) => {
    const p = G.E5.p, t = G.gen(p, G.E5.i).km, z = stp7(t, d);
    free7(p);
    A.lvm(+d > 0 ? Math.floor(t / z) * z + z : Math.ceil(t / z) * z - z, 1);
    cap7l(p);
    if (+d > 0 && G.gen(p, G.E5.i).km <= t) toast(`이 요일로는 최대 ${t}km예요`);
  };
  const l30 = (pr, i) => {
    const k0 = T9.kd(-30);
    let m = 0;
    for (const k in Plan.d) if (k >= k0 && k <= TODAY) Plan.d[k].forEach((x) => {
      if (x.k === "run" && x.done && !x.race) m = Math.max(m, kv(x));
    });
    if (!m) return 0;
    if (T9.wkN(pr) === 0 && pl(pr, 0)) T9.ks7(pr, 0).forEach((k) => {
      if (k >= TODAY) (Plan.d[k] || []).forEach((x) => {
        if (x.k === "run" && !x.sk && !x.race) m = Math.max(m, kv(x));
      });
    });
    for (let z = 1; z < 4; z++) if (i - z > T9.wkN(pr) - 1 && pl(pr, i - z)) T9.ks7(pr, i - z).forEach((k) => {
      if (k >= TODAY) (Plan.d[k] || []).forEach((x) => {
        if (x.k === "run" && !x.sk && !x.race) m = Math.max(m, kv(x));
      });
    });
    l30.m = Math.round(m);
    return Math.max(Math.ceil(m * 1.1 - 0.05), Math.round(m) + 1);
  };
  setTimeout(() => {
    window.WK7 && (WK7.l30 = l30);
  }, 0);
  A.w1hf = () => {
    const p = G.E5.p, b = JSON.stringify(p);
    ["fz", "dk", "mm", "hm", "ht", "kp"].forEach((q) => {
      delete p[q];
    });
    p.km = Math.max(5, G.minK(p), Math.round(p.km / 2));
    p.hard = [];
    p.hu = 1;
    p.lk = "e";
    p.half = 1;
    p.nb = p.days.slice();
    p.nl = p.days.slice();
    G.en();
    T9.say9(`주간 ${p.km}km, 이지런만`, () => {
      Object.keys(p).forEach((z) => delete p[z]);
      Object.assign(p, JSON.parse(b));
      G.en();
    });
  };
  const lcut7 = (p0, i, v, lo) => {
    const p = JSON.parse(JSON.stringify(p0)), L = p.long[0];
    p.dk = { ...p.dk || {}, [L]: +v };
    delete p.fz;
    p.mm && delete p.mm[L];
    const hi = Math.max(G.minK(p), Math.min(G.maxK(p), Math.max(G.maxK(unp(p0)), lo || 0))), bt = Math.max(G.minK(p), Math.min(hi, lo || 0));
    let k = hi;
    for (; k > bt; k--) {
      p.km = k;
      const g = G.gen(p, i), l = g.R.find((x) => x.lg);
      if (l && !g.R.some((x) => x.g === "e" && rk(p, x) > rk(p, l))) break;
    }
    p.km = Math.min(k, p0.km);
    p.km = Math.round(G.gen(p, i).km);
    return p;
  };
  A.w1ol = (v) => {
    closeSheet();
    if (+v && !wide()) {
      const E2 = G.E5;
      E2.lo = +v;
      E2.p = lcut7(E2.p, E2.i, +v, E2.k0);
      E2.okl = 1;
      return A.w1go();
    }
    const E = G.E5, p = E.p;
    if (+v) {
      const L = p.long[0], k = p.km;
      E.lo = +v;
      p.dk = { ...p.dk || {}, [L]: +v };
      delete p.fz;
      p.mm && delete p.mm[L];
      p.km = G.lim(p, Math.min(k, G.maxK(p)));
      if (!wide()) for (let z = 0; z < 30; z++) {
        const g = G.gen(p, E.i), l = g.R.find((x) => x.lg);
        if (!l || p.km <= G.minK(p) || !g.R.some((x) => x.g === "e" && rk(p, x) > rk(p, l) + 1)) break;
        p.km = G.lim(p, p.km - 5);
      }
    }
    E.okl = 1;
    A.w1go();
  };
  const rl7 = (pr, p, i, ks, g) => {
    return "";
    if (G.rcf(pr, i) < 1 || pr.off) return "";
    const x = G.rcs().filter((r) => r.d > ks[6] && Math.max(...r.k) >= 21).sort((a2, b) => a2.d < b.d ? -1 : 1)[0];
    if (!x) return "";
    const n = Math.ceil((pd(x.d) - pd(ks[6])) / 6048e5), big = Math.max(...x.k) >= 42, l = g.R.find((z) => z.lg), b4 = [1, 2, 3].map((z) => {
      const w = pr.W[i - z], q = w && pl(pr, i - z) && w.R.find((y) => y.lg);
      return q ? rk(pr.p, q) : 0;
    });
    if (n < 3 || n > 13 || !l || !Math.max(...b4)) return "";
    const v = Math.min(big ? 30 : 18, l30(pr, i) || Math.ceil(Math.max(...b4) * 1.1));
    return v >= rk(p, l) + 1 ? `<button class="lvtp" ${a("w1lg", v)}><span>${big ? "풀코스" : "하프"}까지 ${n}주</span><b>롱런 ${v}km로</b></button>` : "";
  };
  A.rt6 = () => sheet(`<div class="p s9 rt6"><h2 class="h2">빠른 날</h2><p>템포런, 인터벌 하는 날</p>${A.rt6.h || ""}</div>`);
  A.w1lg = (v) => {
    const p = G.cp(), L = p.long[0], g = G.gen(p, G.E5.i).R.find((x) => x.lg), d = +v - rk(p, g);
    p.dk = { ...p.dk || {}, [L]: +v };
    delete p.fz;
    p.km = G.lim(p, p.km + d);
    G.en();
  };
  const PLAN = (pr, i, ks) => {
    const E = G.E5, c = T9.wkN(pr), id = pr.id + "." + i;
    if (!E.p || E.pi !== id) {
      E.i = i;
      E.d = null;
      E.lt = 0;
      E.ok = 0;
      E.pi = id;
      E.p = ini(pr, i, ks);
      if (!wide() && !E.p.nv && !E.p.fz) {
        const k2 = G.lim(E.p, E.p.km);
        E.p.km = k2;
        const v = G.gen(E.p, i).km;
        if (v !== k2 && G.gen(E.p, i, v).km === v) E.p.km = v;
        const z = 0, L2 = E.p.long[0], l = G.gen(E.p, i).R.find((x) => x.lg);
        if (z && l && !(E.p.dk || {})[L2] && !E.p.fn && rk(E.p, l) > z && z > E.p.km / E.p.days.length) {
          E.p.dk = { ...E.p.dk || {}, [L2]: z };
          if (G.maxK(E.p) < E.p.km) delete E.p.dk[L2];
        }
      }
      if (0) {
        const v = Math.max(G.minK(E.p), Math.round(pr.p.km * 0.8));
        if (v < E.p.km) {
          ["fz", "dk", "mm"].forEach((n) => {
            delete E.p[n];
          });
          E.p.km = v;
          E.lt = 1;
        }
      }
      E.k0 = E.p.km;
      E.okl = 0;
      E.lo = 0;
      E.hl = 0;
      {
        const l = !E.p.nv && G.gen(E.p, i).R.find((x) => x.lg);
        E.l0 = l ? rk(E.p, l) : 0;
      }
    }
    const p = E.p, nv = p.nv;
    {
      const L2 = (p.long || [])[0], o = G.gen(p, i).R, l = o.find((x) => x.lg);
      if (!nv && !p.fz && !p.lo7 && l && (p.dk || {})[L2] != null && o.some((x) => x !== l && rk(p, x) > rk(p, l))) {
        delete p.dk[L2];
        if (!wide() && p.km === E.k0) {
          const z = G.gen(p, i).R.find((x) => x.lg);
          if (z) E.l0 = Math.max(E.l0 || 0, rk(p, z));
        }
      }
    }
    const g = G.gen(p, i), q0 = pr.p, k = G.recK({ ...q0, days: [1, 2, 3, 5, 6] }), cur2 = pr.nr ? "" : nv ? "nv" : q0.dist + "." + q0.goal, L = RQ.slice();
    if (cur2 && !L.some((x) => x[0] === cur2)) L.splice(1, 1, [cur2, gs(q0)]);
    G.pln = 1;
    let dy6 = DAY(p, i, true), rt6 = "";
    if (!wide()) {
      const t = document.createElement("template");
      t.innerHTML = dy6;
      const e = [...t.content.querySelectorAll(".k5ln")].find((x) => x.querySelector('[data-a^="lvr|"],[data-a^="fd7|"]'));
      if (e) {
        const o = e.querySelector(".k5v .on");
        rt6 = o ? o.textContent : "";
        A.rt6.h = e.outerHTML;
        e.remove();
        dy6 = t.innerHTML;
      }
    }
    const h = `<section class="k5 st5 q3 lv wk5 w7e w1p ${pr.nr ? "nr1" : ""} ${E.d != null ? "dy" : ""}">${bk(1, q0)}<div class="k5t">${T9.tabs("prog")}</div>${wide() ? T9.restC() : ""}
<div class="w7t"><button class="ib" aria-label="지난주" ${i ? a("wi9", i - 1) : "disabled"}>${ic("back", 20)}</button><b${!wide() && !lab(ks) && spn(ks).length > 12 ? ' class="lg7"' : !wide() && !lab(ks) && spn(ks).length > 8 ? ' class="md7"' : ""}>${lab(ks) || spn(ks)}${wide() && lab(ks) ? `<small>${sp2(ks)}</small>` : ""}</b><button class="ib nx" aria-label="다음 주" ${a("wi9", i + 1)}>${ic("back", 20)}</button><span class="f1"></span>${TG("prog")}</div>
<div class="gh5m w7n"><button class="m7b" aria-label="주간 거리 입력" ${nv ? "disabled" : a("w1j")}><b id="lvk">${g.km + jad(p, i, g)}</b><small>${nv ? `분<u>하루 ${p.mn || 20}분</u>` : "km" + ((r) => r && !wide() ? `<u>대회 ${r}km 따로</u>` : !wide() && E.d == null ? `<u>${E.lt ? "회복 주" : `${i === c && T9.dw(TODAY) !== 6 ? "남은 " : "주 "}${p.days.length}일`}</u>` : "")(Math.round(ks.reduce((q, k2) => q + G.rkm(k2), 0)))}</small></button><span class="f1"></span><button class="ib" aria-label="줄이기" ${nv ? a("w7q", -5) : a("w1m", -1)}>${ic("minus", 24)}</button><button class="ib" aria-label="늘리기" ${nv ? a("w7q", 5) : a("w1m", 1)}>${ic("plus", 24)}</button></div>
${!wide() && !pr.nr ? `<div class="w1c">${nv ? `<button aria-label="달리기 비율 선택" ${a("sg6")}><small>달리기와 걷기</small><b>${stg(p.run)}${ic("down", 16)}</b></button>` : ""}${rt6 ? `<button aria-label="빠른 날 바꾸기" ${a("rt6")}><small>빠른 날</small><b>${fdL(fdN(g))}${ic("down", 16)}</b></button>` : ""}</div>` : `<div class="w1r ${pr.nr ? "nr" : ""}">${pr.df ? `<span>내 기록</span><div class="k5v">${L.map(([v, n]) => `<button class="${v === cur2 ? "on" : ""}" aria-pressed="${v === cur2}" ${a("w1r", v)}>${n}</button>`).join("")}<button aria-label="기록 직접 입력" ${a("g7e")}>직접 입력</button></div>` : `<span>내 기록</span><button class="w1g" aria-label="내 기록 바꾸기" ${a("g7e")}>${gs(q0)}${ic("right", 16)}</button>`}</div>`}
${((x, y) => x && y ? `<div class="lv2">${x}${y}</div>` : x + y)(wide() && !pr.df && !nv && i > 2 && E.d == null && !E.lt && g.km > pr.p.km * 0.9 && [1, 2, 3].every((z) => pl(pr, i - z) && !((pr.wk || {})[i - z] || {}).lt && wt(pr, i - z) >= pr.p.km * 0.85) ? `<button class="lvtp" ${a("w1lt", Math.round(pr.p.km * 0.8))}><span>회복 주 추천</span><b>${Math.round(pr.p.km * 0.8)}km로</b></button>` : "", E.d == null && !nv && p.gp ? `${p.gp >= 28 ? `<button class="lvtp" ${a("g7e")}><span>${p.gp}일 만의 러닝</span><b>내 기록 다시 선택</b></button>` : `<div class="lvtp"><span>${p.gp}일 만의 러닝</span><b>이지런부터</b></div>`}` : E.d == null && !E.lt && !nv ? rl7(pr, p, i, ks, g) : "")}<div class="w7b">${dy6}</div><div class="k5b"><button class="k5go ${pr.nr ? "gh" : ""}" ${a("w1go")}>${pr.nr ? "내 기록 선택" : i === c ? "이번 주 시작" : `${lab(ks) || "이 주"} 저장`}</button>${pr.df && E.d == null ? !wide() && !nv && !pr.nr && !p.half && g.R.length > 1 ? `<button class="k5l" ${a("w1hf")}>한 달 넘게 쉬었다면 절반부터</button>` : `<button class="k5l" ${a("ho7")}>헬스만 하기</button>` : ""}</div></section>`;
    G.pln = 0;
    return h;
  };
  const ran7 = (pr, i) => i < 0 || !pr.W[i] ? 0 : T9.ks7(pr, i).reduce((t, k) => t + (Plan.d[k] || []).reduce((q, x) => q + (x.k === "run" && x.done ? kv(x) : 0), 0), 0), uk7 = (pr, q) => {
    const B = pr.p.km;
    if (wide() || pr.p.nv) return B;
    const c = T9.wkN(pr), A_ = [];
    for (let z = 1; z < 10 && A_.length < 3; z++) {
      const i = c - z, v = ran7(pr, i);
      if (i < 0) break;
      const o = (pr.wk || {})[i] || {};
      if (!v || o.lt || o.rs || G.rcf(pr, i) < 1 || i === 0 && v < B * 0.9) continue;
      A_.push(v);
    }
    const n = ran7(pr, c);
    if (!A_.length && n <= B) return q && pr.k1 ? Math.min(pr.k1, B) : B;
    const m = Math.max(n, ...A_);
    return Math.abs(m - B) <= B * 0.1 ? B : Math.round(m);
  }, nbase = (pr, k, B) => {
    if (wide()) return k > B * 1.3 ? Math.round(B * 1.25) : k;
    return Math.min(k, Math.round(uk7(pr, 1) * 1.3));
  };
  const keep7 = (pr, x) => {
    if (pr.df || pr.p.nv) return;
    const c = T9.wkN(pr);
    for (let j = c; j < pr.W.length; j++) {
      if (j === x || !pl(pr, j) || T9.ks7(pr, j)[6] < TODAY) continue;
      const o = (pr.wk || {})[j];
      if (o && o.days) continue;
      const q = get(pr, j);
      put(pr, j, q);
      if (o && o.au || j !== c && !(o && o.fx)) {
        pr.wk[j].au = 1;
        delete pr.wk[j].fx;
      }
      if (o && o.lt) pr.wk[j].lt = 1;
    }
  };
  const unp = (p) => {
    if (wide()) return p;
    const z = JSON.parse(JSON.stringify(p));
    ["fz", "dk", "mm", "hm", "k0"].forEach((n) => {
      delete z[n];
    });
    return z;
  };
  const lim1 = (pr, p, i) => !wide() && (pr.df || (pr.s7 || {})[i]) ? Math.max(G.minK(unp(p)), Math.round(base7(pr, i))) : Math.max(pr.df ? 0 : G.minK(unp(p)), Math.min(G.maxK(unp(p)), Math.round(pr.df ? base7(pr, i) : uk7(pr, 1) * 1.3)));
  const base7 = (pr, i) => {
    const s7 = (pr.s7 || {})[i], k = !wide() && s7 && pl(pr, i) ? s7 : ini(pr, i, T9.ks7(pr, i)).km;
    return Math.max(k * 1.3, k + 4);
  }, over7 = (p) => {
    const pr = on(), i = G.E5.i;
    return !wide() && !!pr && !p.nv && G.gen(p, i).km > (G.pln ? lim1(pr, p, i) : lim2(pr, i)) + 2;
  };
  const fit1 = (p0, v, i) => {
    const p = JSON.parse(JSON.stringify(p0));
    if (G.minK(p) > v) {
      ["fz", "dk", "mm", "hm"].forEach((n) => {
        delete p[n];
      });
      const H = (p.hard || []).slice();
      while (G.minK(p) > v && (p.hard || []).length) p.hard = p.hard.slice(0, -1);
      if (G.minK(p) > v) p.hard = H;
    }
    free7(p);
    delete p.k0;
    p.km = Math.max(5, G.minK(p), Math.min(v, G.maxK(p)));
    p.ku = 1;
    if (!p.hu) p.hard = G.recH(p);
    cap7c(p);
    if (hov7(p, i)) fdn(p, G.hdD(p).length, i, true);
    return p;
  };
  A.w1ok = (v) => {
    closeSheet();
    const E = G.E5;
    if (+v && !wide()) E.p = fit1(E.p, +v, E.i);
    else if (+v) {
      if (G.minK(E.p) > +v) {
        ["fz", "dk", "mm", "hm"].forEach((n) => {
          delete E.p[n];
        });
        const H = (E.p.hard || []).slice();
        while (G.minK(E.p) > +v && (E.p.hard || []).length) E.p.hard = E.p.hard.slice(0, -1);
        if (G.minK(E.p) > +v) E.p.hard = H;
      }
      A.w1jg(+v);
    }
    E.ok = 1;
    A.w1go();
  };
  A.w1lx = (v) => {
    const pr = on(), i = T9.W9.i;
    A.w7jg(+v);
    if (pr.wk && pr.wk[i]) {
      pr.wk[i].lt = 1;
      save();
      re();
    }
  };
  A.w1lt = (v) => {
    G.E5.lt = 1;
    A.w1jg(+v);
    G.E5.lt = 1;
    re();
  };
  A.nv1 = (v) => {
    closeSheet();
    const p = G.E5.p;
    if (+v) {
      delete p.mm;
      p.mn = +v;
      p.km = p.mn * p.days.length;
    }
    G.E5.nk = 1;
    (G.E5.nf || A.w1go)();
  };
  const nvA = (p, i, b, f) => {
    if (1) {
      G.E5.nk = 0;
      return 0;
    }
    const L = nvL9(p, b), x = Math.max(...G.gen(p, Math.max(0, i)).R.map((z) => z.m));
    if (x <= L) return 0;
    G.E5.nf = f;
    sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><button class="btn" ${a("nv1", L)}>하루 ${L}분으로</button><button class="btn gh" ${a("nv1", 0)}>하루 ${x}분으로 저장</button></div>`);
    return 1;
  };
  A.w1go = () => {
    if (on() && on().nr) {
      const r = document.querySelector(".w1r");
      if (r) {
        r.classList.remove("bl");
        void r.offsetWidth;
        r.classList.add("bl");
      }
      return;
    }
    const pr = on(), E = G.E5, i = E.i, p = E.p, s = T9.snap(), c = T9.wkN(pr), t = T9.dw(TODAY), df = pr.df;
    if (!p) return;
    if (nvA(p, i, i > 0 && pl(pr, i - 1) ? pw(pr, i - 1).mn : 0, () => A.w1go())) return;
    {
      const bb = !wide() && !p.nv && brk7(pr), own7 = !!bb && !!E.k0 && p.km <= E.k0 + 2 && T9.ks7(pr, i)[0] <= T9.kn(bb.r, 35);
      const m = lim1(pr, p, i);
      if (wide() && !p.nv && !own7 && Math.max(p.km, G.gen(p, i).km) > m && !E.ok) return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><button class="btn" ${a("w1ok", m)}>${wide() ? m : G.gen(fit1(p, m, i), i).km}km로</button><button class="btn gh" ${a("w1ok", 0)}>${G.gen(p, i).km}km로 저장</button></div>`);
    }
    if (0) {
      if (E.l0 && !lb7(pr, i)) {
        const q2 = unp(p);
        q2.km = Math.max(G.minK(q2), Math.min(G.maxK(q2), E.k0 || p.km));
        const l2 = G.gen(q2, i).R.find((x) => x.lg);
        if (l2) E.l0 = Math.max(E.l0, rk(q2, l2));
      }
      const z0 = l30(pr, i), z = z0 || (E.l0 ? Math.max(E.l0 + 1, Math.round(E.l0 * 1.3)) : 0), l = G.gen(p, i).R.find((x) => x.lg), k = l ? rk(p, l) : 0;
      if (z && k > z) return sheet(`<div class="p s9 m7s"><h2 class="h2">롱런이 갑자기 길어요</h2><p>${z0 ? `지난 30일 최장 ${l30.m}km` : `권장 롱런 ${E.l0}km`}</p><button class="btn" ${a("w1ol", z0 ? z : E.l0)}>롱런 ${z0 ? z : E.l0}km${wide() ? "" : `, 주간 ${lcut7(p, i, z0 ? z : E.l0, E.k0).km}km`}로</button><button class="btn gh" ${a("w1ol", 0)}>${wide() ? "" : "롱런 "}${k}km로 저장</button></div>`);
    }
    if (!wide() && E.lt && p.km > E.k0 + 2) E.lt = 0;
    E.okl = 0;
    E.ok = 0;
    const q = JSON.parse(JSON.stringify(p)), full = i > c || t === 6;
    if ((df || !pl(pr, i)) && !wide() && !p.nv) pr.s7 = { ...pr.s7 || {}, [i]: p.half ? p.km : Math.max(ini(pr, i, T9.ks7(pr, i)).km, df ? 0 : uk7(pr, 1)) };
    if (p.gp && !wide()) pr.gsk = (brk7(pr) || {}).L;
    if (p.half && !wide()) {
      pr.hf = T9.ks7(pr, i).find((k) => k >= TODAY && p.days.includes(T9.dw(k))) || TODAY;
    }
    delete pr.df;
    if (p.rs && !wide()) {
      keep7(pr, i);
    } else if (full) {
      keep7(pr, i);
      const B = pr.p.km, lt = E.lt;
      E.lt = 0;
      Object.assign(pr.p, { km: lt ? B : df ? pr.k1 = q.half ? q.km * 2 : q.km : G.lim(q, nbase(pr, q.km, B)), days: q.days.slice(), hard: q.half ? G.recH({ ...q, km: q.km * 2, nb: null, nl: null, hard: [], hu: 0 }) : (q.hard || []).slice(), long: q.long.slice(), rt: q.rt, lk: q.lk, hu: q.hu, run: q.run, mn: q.mn, n: q.days.length, ht: { ...q.ht || {} }, hm: { ...q.hm || {} } });
    } else {
      Object.assign(pr.p, { rt: q.rt, lk: q.lk, run: q.run, mn: q.mn });
      if (df) {
        const D = [.../* @__PURE__ */ new Set([...q.days, ...pr.p.days.filter((d) => d === 6 || d < t)])].sort((a2, b) => a2 - b);
        if (!q.nv) {
          pr.p.days = D.length > 1 ? D : G.defD[4];
          pr.p.long = [q.long[0] === 5 && D.includes(5) ? 5 : D.includes(6) ? 6 : D[D.length - 1]];
          pr.p.hard = G.recH({ ...pr.p, hard: [] });
          pr.p.n = pr.p.days.length;
        }
      }
      if (!q.nv && !q.half && E.k0 && Math.abs(p.km - E.k0) > 2) pr.p.km = G.lim(pr.p, Math.round(pr.p.km * Math.max(0.5, Math.min(1.25, p.km / E.k0)) / 5) * 5);
    }
    if (q.half && !q.nv) pr.p.km = G.lim(pr.p, pr.p.km);
    q.n = q.days.length;
    if (!wide() && !q.nv && !q.fz) {
      const z = JSON.parse(JSON.stringify(p));
      G.fzk(z, i, 1);
      if (q.dk) q.dk = z.dk;
      if (q.wl) {
        q.fz = z.fz;
        q.km = z.km;
      }
    }
    if (!wide() && !q.nv && !E.lo && E.l0 && E.hl) {
      const l = lg7(q, i);
      if (l && l < E.l0) E.lo = l;
    }
    put(pr, i, q);
    if (!wide() && (E.lo || q.lo7) && pr.wk && pr.wk[i]) {
      const l = G.gen(pw(pr, i), i).R.find((x) => x.lg);
      pr.wk[i].lo = E.lo || (l && rk(pr.p, l) <= q.lo7 + 1 ? q.lo7 : 0);
    }
    E.lo = 0;
    E.hl = 0;
    pr.name = gn(pr.p);
    pr.pl = pr.pl || {};
    pr.pl[i] = 1;
    pr.tg && delete pr.tg[i];
    E.p = null;
    E.pi = null;
    E.d = null;
    G.blk(pr, i + 1);
    T9.fill9(pr);
    T9.W9.i = i;
    view().scrollTop = 0;
    T9.redo();
    re();
    const sv = { p: JSON.parse(JSON.stringify(p)), pi: pr.id + "." + i, i, k0: E.k0, lt: 0, ok: 0, d: null };
    T9.say9(`${lab(T9.ks7(pr, i)) || "이 주"} ${wt(pr, i)}${q.nv ? "분" : "km"}${wide() ? "" : " 저장했어요"}`, () => {
      T9.undo(s)();
      if (!wide()) {
        Object.assign(G.E5, sv);
        T9.W9.i = i;
        re();
      }
    });
  };
  A.w7e0 = () => {
    const pr = on(), i = T9.W9.i, s = T9.snap(), n = lab(T9.ks7(pr, i)) || "이 주";
    delete pr.pl[i];
    pr.wk && delete pr.wk[i];
    pr.tg && delete pr.tg[i];
    G.E5.pi = null;
    G.blk(pr, i, i + 1);
    T9.fill9(pr);
    T9.redo();
    re();
    T9.say9(`${n} 비웠어요`, T9.undo(s));
  };
  const ST7 = { 5: 30, 10: 60, 21: 120, 42: 300 };
  const mis7 = (pr) => T9.ks7(pr, T9.wkN(pr)).filter((k) => k < TODAY).reduce((t, k) => t + (Plan.d[k] || []).filter((x) => x.k === "run" && mine7(x) && !x.done).length, 0), tip2 = (pr) => {
    if (!wide() && !pr.p.nv && !pr.p.fn && !pr.df) {
      const z0 = pr.p.r || pr.p.goal;
      for (const k of Object.keys(Plan.d)) if (k <= TODAY && dd7(k, TODAY) <= 14 && (!pr.rcu || k > pr.rcu)) {
        for (const x of Plan.d[k]) if (x.race && x.done && x.did && Math.floor((x.pkm || x.dk || kv(x)) + 0.05) === pr.p.dist && x.did * 60 < z0 - ST7[pr.p.dist] / 2) return ["P" + Math.round(x.did * 60), `${NM[pr.p.dist]} ${clk(Math.round(x.did * 60))}`, "내 기록 수정"];
      }
    }
    const gp = gap7(pr);
    if (gp && pr.gsk !== (brk7(pr) || {}).L && T9.ks7(pr, T9.wkN(pr)).some((k) => k >= TODAY && (Plan.d[k] || []).some((x) => x.k === "run" && !x.done && (T9.hot(x) || x.lg)))) return ["gp", `${gp}일 만의 러닝`, "이지런으로 변경"];
    if (wide() && !pr.p.nv && G.rto(pr.p) === 0 && T9.wkN(pr) > 1) return ["r1", "빠른 날 추천", "1일 추가"];
    if (pr.p.nv) {
      const b_ = brk7(pr, 1), j_ = SG.indexOf(pr.p.run || 1.5);
      if (b_ && b_.now && pr.gs !== b_.L && pr.gsk !== b_.L && j_ > 0) return ["S" + SG[Math.max(0, j_ - (b_.n >= 14 ? 2 : 1))], `${b_.n}일 만의 러닝`, "이전 단계로"];
      const c = T9.wkN(pr), k0 = T9.ks7(pr, Math.max(0, c - 1)), D = k0.some((k) => (pr.rsd || {})[k]) ? [] : k0.flatMap((k) => Plan.d[k] || []).filter((x) => x.g === "w");
      if (c > 0 && D.length && D.every((x) => x.done) && !wide() && (pr.p.run || 1.5) >= 30) return ["R", "연속 달리기 완료", "내 기록 선택"];
      if (c > 0 && D.length && D.every((x) => x.done) && (pr.p.run || 1.5) < 30 && (wide() || pr.sgw !== c && !b_)) {
        const n = SG[SG.indexOf(pr.p.run || 1.5) + 1];
        return wide() ? ["s" + n, "이번 주 완료", "다음 단계, " + stg(n).replace(",", "")] : ["s" + n, "지난주 완료", n === 1 ? "걷기 1분으로" : n >= 30 ? "쉬지 않고 달리기" : `달리기 ${n}분으로`];
      }
      return null;
    }
    if (pr.p.fn) {
      const c = T9.wkN(pr), F = { 5: 5, 10: 10, 21: 18, 42: 30 }[pr.p.dist], K = pr.p.km, cp = K * (pr.p.days.length > 3 && pr.p.dist !== 42 ? 0.4 : 0.5), n = Math.min(G.maxK(pr.p), Math.ceil(K * 1.1));
      return c >= 2 && cp < F - 0.5 && n > K && wt(pr, c) <= K + 1 ? ["k" + n, "롱런을 더 늘리려면", `주간 ${n}km로`] : null;
    }
    const t = G.tip(pr);
    return t ? [t[0], t[1], t[2]] : null;
  };
  A.w7t = (v) => {
    if (v === "gp" && !wide()) {
      const s = T9.snap(), n = (brk7(on()) || {}).n;
      T9.W9.i = T9.wkN(on());
      back7(1);
      re();
      return T9.say9(`이번 주 ${wt(on(), T9.wkN(on()))}km, 이지런만`, T9.undo(s));
    }
    if (v === "gp") {
      const c = T9.wkN(on());
      T9.W9.i = c;
      A.w7e0();
      return A.wi9(c);
    }
    if (v === "r1") {
      const pr = on(), s = T9.snap(), c = T9.wkN(pr);
      pr.p.rt = 0.1;
      pr.p.hard = G.recH({ ...pr.p, hard: [] });
      for (const i in pr.wk || {}) if (+i > c) {
        delete pr.wk[i].rt;
        delete pr.wk[i].hard;
      }
      G.blk(pr, c + 1);
      T9.fill9(pr);
      T9.redo();
      re();
      return T9.say9("다음 주부터 빠른 날 1일", T9.undo(s));
    }
    if (String(v)[0] === "k") {
      const pr = on(), s = T9.snap();
      pr.p.km = +String(v).slice(1);
      const c = T9.wkN(pr);
      G.blk(pr, c + 1);
      T9.fill9(pr);
      T9.redo();
      re();
      return T9.say9(`다음 주부터 주간 ${pr.p.km}km`, T9.undo(s));
    }
    if (v === "R") return A.g7e();
    if (String(v)[0] === "P") {
      const pr = on(), s = T9.snap(), q = pr.p, z = +String(v).slice(1);
      if (q.r) {
        q.r = z;
        if (q.goal >= z) {
          q.goal = q.now = z;
          delete q.r;
        }
      } else q.goal = q.now = z;
      pr.rcu = TODAY;
      pr.name = gn(q);
      G.E5.pi = null;
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
      T9.redo();
      re();
      return T9.say9(`내 기록 ${gs({ ...q, goal: z })}`, T9.undo(s));
    }
    if (/^[sS]/.test(String(v))) {
      const pr = on(), s = T9.snap();
      if (String(v)[0] === "S") pr.gs = (brk7(pr, 1) || {}).L;
      else pr.sgw = T9.wkN(pr);
      pr.p.run = +String(v).slice(1);
      nvm7(pr.p);
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
      pr.name = gn(pr.p);
      T9.redo();
      return T9.say9(stg(pr.p.run), T9.undo(s));
    }
    if (wide()) return A.lvt(v);
    {
      const pr = on(), s = T9.snap(), H = [];
      Object.keys(Plan.d).sort().forEach((k) => Plan.d[k].forEach((x) => {
        if (x.k === "run" && x.done) {
          if (x.pkm == null) x.pkm = pk(k, x);
          if (k <= TODAY && "tfrh".includes(x.g)) H.push(x);
        }
      }));
      if (+v > 0) H.slice(-2).forEach((x) => {
        x.fu = 1;
      });
      const up = +v < 0 && pr.p.r;
      if (up) {
        pr.p.r += +v;
        (pr.hs = pr.hs || []).push([TODAY, pr.p.goal]);
      } else A.lvt(v);
      const q = pr.p, ok_ = up && q.goal >= q.r;
      if (q.r && q.goal >= q.r) delete q.r;
      q.km = G.lim(q, q.km);
      G.E5.pi = null;
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
      T9.redo();
      re();
      T9.say9(ok_ ? `목표 기록 달성, ${gs(q)}` : up ? `지금 기록 ${gs({ ...q, goal: q.r })}` : `${gs(q)} 페이스로 변경했어요`, T9.undo(s));
    }
  };
  {
    const o = P9.band;
    P9.band = (vd, g, d, m) => {
      if (vd && (g === "e" || g === "l") && !wide()) {
        for (const p of [(on() || {}).p, G.E5 && G.E5.p, K9.M.p && K9.M.p.L]) if (p && p.r && !p.nv && p.goal && Math.abs(vd - G.vdL(p)) < 1e-6) {
          vd = G.bv(p);
          break;
        }
      }
      return o(vd, g, d, m);
    };
  }
  const frz7 = (pr, i) => {
    if (i === T9.wkN(pr) && !pr.p.nv && pr.W[i]) {
      const q = pw(pr, i), ks = T9.ks7(pr, i), hm = { ...q.hm || {} };
      G.gen(q, i).R.forEach((x) => {
        if ("tfhr".includes(x.g) && ks[W7.indexOf(x.d)] >= TODAY) hm[x.d] = x.m;
      });
      pr.wk = pr.wk || {};
      pr.wk[i] = { ...pr.wk[i] || {}, hm, ht: { ...q.ht || {}, ...Object.fromEntries(G.gen(q, i).R.filter((x) => "tfhr".includes(x.g)).map((x) => [x.d, x.g])) }, hard: G.hdD(q).slice() };
    }
  }, wput = (pr, i, want) => {
    frz7(pr, i);
    return G.wput(pr, i, want);
  };
  const more = (pr, i, n) => {
    n = ((c) => n - c <= 1 ? n : c)(cap7(pr, i));
    const ks = T9.ks7(pr, i).filter((k2) => k2 >= TODAY && !runk(k2) && !G.rcs().some((r) => r.d === k2) && !(pr.off && k2 < pr.off[1])), k = ks[ks.length - 1];
    if (!k || n < 3 || pr.p.nv) return;
    const e = G.mid(pr.p, "e") / 60, km = Math.min(n, Math.floor(120 / e));
    return [`${WD[T9.dw(k)]}요일에 이지런 ${km}km`, () => {
      const p = on(), z = T9.snap(), t = wt(p, i), q = get(p, i);
      use7(p, i, km, lft(p, i));
      add(q, i, T9.dw(k), { g: "e", m: Math.round(km * e), k: km });
      put(p, i, q);
      (p.tg = p.tg || {})[i] = Math.max(t, Math.round(wsum(p, i)));
      T9.fill9(p);
      T9.redo();
      re();
      T9.say9(`${WD[T9.dw(k)]}요일 이지런 ${km}km`, T9.undo(z));
    }];
  };
  const eas7 = (pr, i) => T9.ks7(pr, i).some((k) => k >= TODAY && (Plan.d[k] || []).some((x) => x.k === "run" && !x.done && !x.sk && (x.g === "e" || x.g === "l" || x.lg))), eas8 = (pr, i) => T9.ks7(pr, i).some((k) => k >= TODAY && (Plan.d[k] || []).some((x) => x.k === "run" && !x.done && !x.sk && x.g === "e" && !x.lg)), addl = (pr, i, sh) => (wide() ? eas7 : eas8)(pr, i) ? null : more(pr, i, sh);
  const day7 = (pr, i, want) => {
    const n0 = get(pr, i);
    if (n0.days.length > 6) return null;
    return [`주 ${n0.days.length + 1}일로`, () => {
      const p = on(), z = T9.snap(), q = get(p, i), gp = (a2, b) => Math.min((a2 - b + 7) % 7, (b - a2 + 7) % 7), d = [0, 1, 2, 3, 4, 5, 6].filter((x) => !q.days.includes(x)).sort((a2, b) => Math.min(...q.days.map((x) => gp(b, x))) - Math.min(...q.days.map((x) => gp(a2, x))))[0];
      q.days = [...q.days, d].sort((x, y) => x - y);
      q.n = q.days.length;
      delete q.fz;
      q.dk = {};
      q.hard = G.recH({ ...q, km: want, hard: [] });
      q.hu = 1;
      q.km = Math.max(G.minK(q), Math.min(want, G.maxK(q)));
      put(p, i, q);
      (p.tg = p.tg || {})[i] = q.km;
      T9.fill9(p);
      T9.redo();
      re();
      T9.say9(`주 ${q.days.length}일, ${q.km}km`, T9.undo(z), q.km < want - 1 && day7(p, i, want) || void 0);
    }];
  };
  const fre7 = (pr, i) => i === T9.wkN(pr) && !T9.ks7(pr, i).some((k) => dn1(k) > 0 || k < TODAY && runk(k)), lim2 = (pr, i) => {
    const q = unp(get(pr, i));
    if (!wide() && (pr.s7 || {})[i]) return Math.max(G.minK(q), Math.round(base7(pr, i)));
    return Math.max(G.minK(q), Math.min(G.maxK(q), Math.round(fre7(pr, i) ? base7(pr, i) : uk7(pr, 1) * 1.3)));
  };
  A.w7ok = (v) => {
    closeSheet();
    const pr = on(), i = T9.W9.i;
    if (+v < 0) {
      pr.okw = i;
      return wset7(i, -v);
    }
    wset7(i, +v);
  };
  let NS = {};
  const nset7 = (i, want) => {
    const pr = on(), s0 = T9.snap(), w1 = wt(pr, i);
    if (pr.p.nv) return;
    const s = NS.i === i && Date.now() - NS.t < 4e3 ? NS.s : s0;
    want = Math.max(5, Math.min(400, Math.round(want)));
    const ks = T9.ks7(pr, i), o = pr.off;
    if (o && o[1] > TODAY && want > w1 && ks.filter((k) => k >= TODAY).every((k) => k >= o[0] && k < o[1])) return T9.say9("쉬는 주에는 추가할 수 없어요", () => {
    }, ["훈련 재개", () => A.w7r()]);
    const c = i === T9.wkN(pr), dn = Math.round(ks.reduce((t, k) => t + dn1(k), 0));
    if (want < dn) want = dn;
    if (want === w1 && w1 >= 400) return T9.say9("최대 400km예요", NS.i === i && Date.now() - NS.t < 8e3 ? T9.undo(NS.s) : null);
    const cl_ = () => {
      const q = get(pr, i);
      ["fz", "dk", "mm", "ev"].forEach((n) => {
        delete q[n];
      });
      if (q.jg && q.hm) {
        for (const d in q.jg) if (q.hm[d]) q.hm[d] -= q.jg[d];
      }
      delete q.jg;
      q.hu = 1;
      return q;
    }, fit = () => {
      let B = null;
      const q = cl_(), t = (K) => {
        put(pr, i, { ...q, km: K });
        T9.fill9(pr);
        const g2 = Math.round(wsum(pr, i)), d = Math.abs(g2 - want);
        if (!B || d < B[0]) B = [d, K, g2];
        return g2;
      };
      if (c) frz7(pr, i);
      let a2 = 5, b = 1200;
      for (let n = 0; n < 14 && a2 <= b; n++) {
        const m = Math.floor((a2 + b) / 2), g2 = t(m);
        if (g2 === want) break;
        g2 < want ? a2 = m + 1 : b = m - 1;
      }
      if (B[0]) for (const z of [1, -1, 2, -2, 3, -3]) {
        t(Math.max(5, B[1] + z));
        if (!B[0]) break;
      }
      if (Math.round(wsum(pr, i)) !== B[2]) t(B[1]);
      return B[2];
    };
    if (pr.tg) delete pr.tg[i];
    const mid7 = () => {
      frz7(pr, i);
      const q = cl_();
      const cu = pr.cu7 && pr.cu7[i];
      if (cu) {
        if (cu.z === JSON.stringify(q.days)) {
          const { z, ...o2 } = cu;
          Object.assign(q, JSON.parse(JSON.stringify(o2)));
          q.n = q.days.length;
          put(pr, i, q);
          T9.fill9(pr);
        }
        delete pr.cu7[i];
      }
      const R2 = G.gen(q, i).R.filter((x) => !x.ev && ((k) => k >= TODAY && !G.busy(k) && !(o && k >= o[0] && k < o[1]))(ks[W7.indexOf(x.d)])), L = R2.find((x) => x.lg), H = R2.filter((x) => "tfhr".includes(x.g) && !x.lg), E = R2.filter((x) => x !== L && !H.includes(x)), hs = H.reduce((t, x) => t + rk(q, x), 0);
      put(pr, i, { ...q, ev: {} });
      T9.fill9(pr);
      const rest = Math.round(wsum(pr, i)) - R2.reduce((t, x) => t + rk(q, x), 0), need = want - rest - hs, nat = R2.reduce((t, x) => t + rk(q, x), 0) - hs;
      if (!R2.length) return Math.round(wsum(pr, i));
      if (need < 0) {
        if (want > w1 && want - rest > 0 && want - rest < 2) want = rest + 2;
        const room = Math.max(0, want - rest), Z = R2.slice(), cut = [], ord = [...E.slice().reverse(), ...H.slice().reverse(), ...L ? [L] : []];
        while (Z.length && room < Z.length * 2) {
          const x = ord.shift();
          Z.splice(Z.indexOf(x), 1);
          cut.push(x.d);
        }
        {
          const o2 = {};
          ["days", "hard", "long", "hm", "ht"].forEach((n) => {
            if (q[n]) o2[n] = JSON.parse(JSON.stringify(q[n]));
          });
          (pr.cu7 = pr.cu7 || {})[i] = o2;
        }
        if (cut.length) {
          ["days", "hard", "long"].forEach((n) => {
            q[n] = (q[n] || []).filter((d) => !cut.includes(d));
          });
          q.n = q.days.length;
          q.hu = 1;
        }
        pr.cu7[i].z = JSON.stringify(q.days);
        const al = Z.reduce((t, x) => t + rk(q, x), 0);
        let v = Z.map((x) => Math.max(2, Math.floor(room * rk(q, x) / al))), z = room - v.reduce((a2, b) => a2 + b, 0);
        for (let n = 0; z !== 0 && v.length && n < 99; n = (n + 1) % v.length) {
          if (z > 0) {
            v[n]++;
            z--;
          } else if (v[n] > 2) {
            v[n]--;
            z++;
          }
        }
        q.hm = { ...q.hm || {} };
        q.dk = {};
        q.ev = {};
        const hx = [];
        Z.forEach((x, n) => {
          if ("tfhr".includes(x.g) && !x.lg) {
            const c2 = rk(q, x);
            q.hm[x.d] = Math.max(5, Math.round(x.m * v[n] / c2));
            hx.push([x.d, v[n]]);
          } else q.dk[x.d] = v[n];
        });
        put(pr, i, q);
        T9.fill9(pr);
        for (let n = 0; n < 12; n++) {
          const g2 = Math.round(wsum(pr, i));
          if (g2 === want || !hx.length) break;
          const h = hx[n % hx.length];
          q.hm[h[0]] = Math.max(5, q.hm[h[0]] + (want > g2 ? 2 : -2));
          put(pr, i, q);
          T9.fill9(pr);
        }
        return Math.round(wsum(pr, i));
      }
      let X = [];
      if (!E.length && !L) {
        if (need < 5 && need > 0) {
          const h = H[H.length - 1], j = Math.round(need * G.mid(q, "e") / 60);
          h.m += j;
          q.jg = { [h.d]: j };
          q.hm = { ...q.hm || {}, [h.d]: h.m };
        } else if (need) X = G.over({ ...q, dk: {} }, R2, want - rest, null);
      } else if (need <= nat) {
        const A2 = [...E, ...L ? [L] : []].map((x) => [x, rk(q, x)]), v = A2.map((z) => Math.max(2, Math.floor(need * z[1] / nat)));
        let r = need - v.reduce((a2, b) => a2 + b, 0);
        for (let n = v.length - 1; r > 0; r--, n = n ? n - 1 : v.length - 1) v[n]++;
        A2.forEach((z, n) => G.fitm(q, z[0], v[n]));
      } else X = G.over({ ...q, dk: {} }, R2, want - rest, L || null);
      q.dk = {};
      [...E, ...L ? [L] : []].forEach((x) => {
        q.dk[x.d] = rk(q, x);
      });
      q.ev = {};
      X.forEach((x) => {
        q.ev[x.d] = rk(q, x);
      });
      put(pr, i, q);
      T9.fill9(pr);
      return Math.round(wsum(pr, i));
    };
    let g = c && !fre7(pr, i) ? mid7() : fit();
    if (g < want - 1) {
      const k = ks.filter((k2) => k2 >= TODAY && !G.rcs().some((r) => r.d === k2) && !(o && k2 >= o[0] && k2 < o[1])), f = k.filter((z) => !runk(z)).pop();
      if (f) {
        const q = cl_();
        add(q, i, T9.dw(f), { g: "e", m: 30, k: 5 });
        delete q.mm;
        put(pr, i, q);
        g = c ? mid7() : fit();
      } else if (k.length) {
        const z = k[k.length - 1], m = Math.round((want - g) * G.mid(pr.p, "e") / 60);
        (Plan.d[z] = Plan.d[z] || []).push({ ...Plan.mk("run", P9.LID.e, m, "own"), g: "e", n: P9.NM.e, dk: want - g });
        Plan.save();
        g = Math.round(wsum(pr, i));
      }
    }
    if (want > w1 && g <= w1 || want < w1 && g >= w1) {
      T9.undo(s0)();
      return want > w1 && o && o[1] > TODAY ? T9.say9("쉬는 주에는 추가할 수 없어요", () => {
      }, ["훈련 재개", () => A.w7r()]) : T9.say9(want < w1 ? `이 주는 최소 ${g}km예요` : "남은 날이 없어요", null);
    }
    NS = { i, s, t: Date.now() };
    T9.redo();
    re();
    return T9.say9(`${c ? "이번 주" : lab(ks) || "이 주"} ${g}km`, T9.undo(s));
  };
  const wset7 = (i, want, say) => {
    if (!wide()) return nset7(i, want);
    const pr = on(), s = T9.snap(), w1 = wt(pr, i);
    if (pr.p.nv) return;
    const fr = !wide() && fre7(pr, i);
    if (!wide() && (i > T9.wkN(pr) || fr) && pr.okw !== i && !T9.ks7(pr, i).some((k) => G.rkm(k))) {
      const q = get(pr, i);
      ["fz", "dk", "mm"].forEach((n) => {
        delete q[n];
      });
      const m2 = lim2(pr, i), v = Math.min(want, G.maxK(q));
      if (v > m2 && v > wt(pr, i)) return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><button class="btn" ${a("w7ok", Math.max(m2, wt(pr, i)))}>${Math.max(m2, wt(pr, i))}km로</button><button class="btn gh" ${a("w7ok", -v)}>${v}km로 늘리기</button></div>`);
    }
    if ((i > T9.wkN(pr) || fr) && !wide()) {
      const q = get(pr, i);
      delete q.fz;
      delete q.dk;
      delete q.mm;
      q.hu = 1;
      const rc = Math.round(T9.ks7(pr, i).reduce((t, k) => t + G.rkm(k), 0)), v = Math.max(rc ? Math.min(want, rc + 3) : 0, Math.min(G.maxK(q), G.lim(q, want - rc)) + rc);
      q.km = v - rc;
      const hn_ = hfit7(q, i);
      put(pr, i, q);
      if (pr.tg) delete pr.tg[i];
      T9.fill9(pr);
      let g2 = Math.round(wsum(pr, i));
      if (g2 !== v && Math.abs(g2 - v) <= 3) {
        for (const z of [v + v - g2, v + 1, v - 1, v + 2, v - 2]) {
          const w = { ...q, km: G.lim(q, z - rc) };
          put(pr, i, w);
          T9.fill9(pr);
          if (Math.round(wsum(pr, i)) === v) break;
        }
        g2 = Math.round(wsum(pr, i));
      }
      if (want > w1 && g2 <= w1) {
        T9.undo(s)();
        const o = on().off;
        return T9.say9(o && T9.ks7(on(), i).some((k) => k >= o[0] && k < o[1]) ? "쉬는 주에는 추가할 수 없어요" : `이 요일로는 최대 ${w1}km예요`, () => {
        }, o && o[1] > TODAY ? ["훈련 재개", () => A.w7r()] : void 0);
      }
      T9.redo();
      re();
      return T9.say9(want > g2 + 2 ? `이 요일로는 최대 ${g2}km예요` : want < g2 - 2 ? `이 주는 최소 ${g2}km예요` : `${lab(T9.ks7(pr, i)) || "이 주"} ${g2}km${hn_ ? `, 빠른 날 ${hn_}일` : ""}`, T9.undo(s));
    }
    const w0 = wt(pr, i), b = Math.round(wsum(pr, i));
    if (i === T9.wkN(pr) && want > w0) {
      const mx = b + cap7(pr, i), mf = want % 5 ? mx : Math.floor(mx / 5) * 5;
      if (want > mx) {
        const v = want, nx = [`다음 주에 ${v}km`, () => {
          const p = on(), z = T9.snap();
          if (!wide()) {
            T9.W9.i = i + 1;
            G.E5.pi = null;
            re();
            return pl(p, i + 1) ? wset7(i + 1, v) : A.w1jg(v);
          }
          p.p.km = G.lim(p.p, v);
          G.E5.pi = null;
          G.blk(p, i + 1);
          T9.fill9(p);
          T9.W9.i = i + 1;
          T9.redo();
          re();
          T9.say9(`다음 주 ${p.p.km}km`, T9.undo(z));
        }];
        if (mf <= w0) return T9.say9(`이번 주는 최대 ${Math.max(w0, mf)}km예요`, () => {
        }, v > pr.p.km * 1.1 ? nx : void 0);
        want = mf;
        say = `이번 주는 최대 ${mf}km예요`;
      }
    }
    const got = wput(pr, i, want);
    if (got == null) return;
    const g = Math.round(got);
    if (pr.tg) delete pr.tg[i];
    if (want < w0 && g >= w0) {
      T9.undo(s)();
      return toast(`이 주는 최소 ${g}km예요`);
    }
    const sh = want > g + 1, m = sh ? i > T9.wkN(pr) ? day7(pr, i, want) : more(pr, i, want - g) : null;
    if (want > w0 && g <= w0) {
      T9.undo(s)();
      const p = on();
      (p.tg = p.tg || {})[i] = m ? want : w0;
      if (m) {
        p.wk = p.wk || {};
        p.wk[i] = { ...p.wk[i] || {}, fx: 1 };
        delete p.wk[i].au;
      }
      save();
      re();
      if (!m && p.off && p.off[1] > TODAY && T9.ks7(p, i).some((k) => k >= p.off[0] && k < p.off[1])) return T9.say9("쉬는 주에는 추가할 수 없어요", () => {
      }, ["훈련 재개", () => A.w7r()]);
      return T9.say9(m ? `주간 ${want}km` : `남은 날에는 최대 ${Math.max(g, b)}km예요`, T9.undo(s));
    }
    (pr.tg = pr.tg || {})[i] = sh ? g : want;
    T9.redo();
    re();
    T9.say9(sh ? `${lab(T9.ks7(pr, i)) || "이 주"}는 최대 ${g}km예요` : say || `주간 ${g}km`, T9.undo(s), m || void 0);
  };
  const nvm = (d) => {
    const pr = on(), i = T9.W9.i, s = T9.snap(), q = pw(pr, i), m = wide() ? Math.max(15, Math.min(60, (q.mn || 20) + d)) : Math.max(10, Math.min(120, (q.mn || 20) + d));
    if (!wide() && m === q.mn) return;
    for (const k in pr.wk || {}) if (+k >= i) delete pr.wk[k].mm;
    if (m === q.mn) return toast(d > 0 ? "최대 60분이에요" : "최소 15분이에요");
    pr.p.mn = m;
    pr.p.km = m * pr.p.days.length;
    for (const k in pr.wk || {}) if (+k >= i && pr.wk[k].mn) pr.wk[k].mn = m, pr.wk[k].km = m * (pr.wk[k].days || pr.p.days).length;
    G.blk(pr, i);
    T9.fill9(pr);
    T9.redo();
    re();
    T9.say9(`하루 ${m}분`, T9.undo(s));
  };
  A.w7x = (d) => {
    const pr = on(), i = T9.W9.i, t = wt(pr, i);
    if (pr.p.nv) return nvm(+d > 0 ? 5 : -5);
    const z = stp7(t, d);
    wset7(i, +d > 0 ? Math.floor(t / z) * z + z : Math.ceil(t / z) * z - z);
  };
  A.w7up = (v) => {
    const pr = on(), s = T9.snap(), i = T9.W9.i;
    v = G.lim(pr.p, +v);
    if (v <= pr.p.km) return toast(`최대 ${pr.p.km}km예요`);
    pr.p.km = v;
    delete (pr.wk || {})[i];
    pr.tg && delete pr.tg[i];
    G.blk(pr, i);
    T9.fill9(pr);
    T9.redo();
    re();
    T9.say9(`주간 ${v}km로 변경했어요`, T9.undo(s));
  };
  A.w7v = (v) => {
    on().okw = T9.W9.i;
    wv7(v);
  };
  const wv7 = (v) => wset7(T9.W9.i, +v);
  const minw9 = (i, t) => {
    const k0 = JSON.stringify([Plan.d, S.p9]);
    let m = 5;
    try {
      const pr = on(), fr = fre7(pr, i);
      if (i === T9.wkN(pr) && !fr) {
        for (let v = Math.max(5, Math.round(t) - 40); v < t; v++) {
          [Plan.d, S.p9] = JSON.parse(k0);
          const p = on();
          wput(p, i, v);
          if (Math.round(wsum(on(), i)) <= v) {
            m = v;
            break;
          }
          m = v + 1;
        }
      }
    } catch (e) {
      m = 5;
    } finally {
      [Plan.d, S.p9] = JSON.parse(k0);
      Plan.save();
    }
    return m;
  };
  A.w7j = () => {
    const t = Math.round(wt(on(), T9.W9.i) + (wide() ? 0 : NM7.more(T9.ks7(on(), T9.W9.i))));
    sheet(`<div class="p s9 m7s"><h2 class="h2">주간 거리</h2><div class="k5v">${(wide() ? [10, 20, 30, 40, 50, 60, 80, 100, 150, 200] : [50, 80, 100, 150, 200]).map((v) => `<button class="${t === v ? "on" : ""}" ${a("w7jg", v)}>${v}</button>`).join("")}</div><div class="m7i ${wide() ? "" : "n6"}">${wide() ? "" : `<button class="ib" aria-label="줄이기" ${a("n6", -1, "w7v")}>${ic("minus", 24)}</button>`}<input class="in9" id="w7v" type="number" inputmode="numeric" min="5" max="${wide() ? 260 : 400}" value="${t}" aria-label="주간 거리 km">${wide() ? "" : `<button class="ib" aria-label="늘리기" ${a("n6", 1, "w7v")}>${ic("plus", 24)}</button>`}<button class="btn" ${a("w7jk")}>확인</button></div></div>`);
  };
  A.w7jg = (v) => {
    closeSheet();
    wset7(T9.W9.i, +v);
  };
  A.w7jk = () => {
    const v = +document.querySelector("#w7v").value;
    if (!(v >= 5 && v <= (wide() ? 260 : 400))) return toast(`5km에서 ${wide() ? 260 : 400}km 사이로 입력해 주세요`);
    closeSheet();
    if (!wide() && Math.round(v) === Math.round(wt(on(), T9.W9.i))) return;
    wset7(T9.W9.i, Math.round(v));
  };
  A.w7l = () => {
    {
      const p = on(), i2 = T9.W9.i, t2 = wt(p, i2), q = addl(p, i2, Math.round(t2 - wsum(p, i2)));
      if (q) {
        T9.ks7(p, i2).filter((k) => k <= TODAY).forEach((k) => (Plan.d[k] || []).forEach((x) => {
          if (x.k === "run" && (x.done || k < TODAY)) x.fd = 1;
        }));
        (p.tg = p.tg || {})[i2] = t2;
        return q[1]();
      }
    }
    const pr = on(), i = T9.W9.i, s = T9.snap(), t = wt(pr, i), l0 = lft(pr, i), b0 = Math.round(wsum(pr, i)), g = (T9.ks7(pr, i).filter((k) => k <= TODAY).forEach((k) => (Plan.d[k] || []).forEach((x) => {
      if (x.k === "run" && (x.done || k < TODAY)) x.fd = 1;
    })), 0) + Math.round(wput(pr, i, Math.round(wsum(pr, i)) + fillw(pr, i, Math.round(t - wsum(pr, i)))));
    use7(pr, i, g - b0, l0);
    (pr.tg = pr.tg || {})[i] = t;
    T9.redo();
    re();
    T9.say9(g >= t - 1 ? "남은 날에 나눠 추가했어요" : `최대 ${g}km예요`, T9.undo(s), g < t - 1 ? more(pr, i, t - g) : void 0);
  };
  {
    const o = A.w7l;
    A.w7l = () => {
      o();
      const pr = on(), i = T9.W9.i;
      if (wide() || !pr || pr.p.nv || !pl(pr, i)) return;
      const ks = T9.ks7(pr, i), q = get(pr, i), R2 = G.gen(q, i).R, fu = (x) => {
        const k = ks[W7.indexOf(x.d)], y = k >= TODAY && runk(k);
        return y && !y.done && !y.race;
      }, L = R2.find((x) => x.lg && fu(x));
      if (!L) return;
      const v = {};
      R2.forEach((x) => {
        if (x === L || x.g === "e" && !x.lg && fu(x)) v[x.d] = rk(q, x);
      });
      let ch = 0;
      for (let n = 0; n < 30; n++) {
        const m = Object.keys(v).filter((d) => +d !== L.d).sort((x, y) => v[y] - v[x])[0];
        if (m == null || v[m] < v[L.d] || v[m] < 4) break;
        v[m]--;
        v[L.d]++;
        ch = 1;
      }
      if (!ch) return;
      for (const d in v) {
        if ((q.dk || {})[d] != null) q.dk[d] = v[d];
        else q.fz.m[d] = v[d];
        if (q.mm) delete q.mm[d];
      }
      put(pr, i, q);
      T9.fill9(pr);
      T9.redo();
      re();
    };
  }
  A.w7u = () => {
    const pr = on(), i = T9.W9.i, s = T9.snap();
    delete pr.wk[i];
    pr.tg && delete pr.tg[i];
    G.blk(pr, i, i + 1);
    T9.fill9(pr);
    T9.redo();
    re();
    T9.say9("평소대로", T9.undo(s));
  };
  A.wi9 = (i) => {
    T9.W9.i = Math.max(0, +i);
    T9.U.o = null;
    const pr = on();
    if (pr && +i >= pr.W.length) {
      G.blk(pr, pr.W.length, +i + 4);
      T9.fill9(pr);
    }
    re();
  };
  A.w7o = (u) => {
    const f = T9.F9(u), pr = on();
    if (!f) return;
    T9.U.o = null;
    {
      let k2 = T9.kn(f[0], 7);
      if (runk(k2)) {
        const e = T9.ks7(pr, wi(pr, k2)).find((z) => !runk(z));
        if (e) k2 = e;
        else if (!pr.p.nv) {
          const s2 = T9.snap(), i = wi(pr, f[0]), n = i + 1, o = T9.dw(f[0]), q = get(pr, i), p = get(pr, n), x = slot(q, i, o), E = G.gen(p, n).R.filter((z) => z.g === "e" && !z.lg).sort((a2, b) => rk(p, a2) - rk(p, b))[0];
          if (x && E) {
            drop(q, i, o);
            p.mm && delete p.mm[E.d];
            p.dk = { ...p.dk || {}, [E.d]: rk(p, E) + x.k };
            p.km += x.k;
            put(pr, i, q);
            put(pr, n, p);
            const T = pr.tg || {};
            if (T[i] != null) T[i] = Math.max(0, T[i] - x.k);
            if (T[n] != null) T[n] += x.k;
            T9.fill9(pr);
            T9.redo();
            re();
            return T9.say9(`다음 주 ${WD[E.d]}요일에 ${x.k}km 추가했어요`, T9.undo(s2));
          }
        }
      }
      if (mv(f[0], k2)) return;
    }
    const s = T9.snap(), k = T9.kn(f[0], 7);
    own(pr, () => T9.put9(u, k));
    T9.redo();
    re();
    T9.say9("다음 주로 이동했어요", T9.undo(s));
  };
  const flab = (pr, i, sh) => ((q) => q ? ((t) => (+(t.match(/(\d+)km/) || [])[1] >= sh ? t.replace(/ \d+km/, "") : t) + " 추가")(q[0].replace("요일에 ", "요일 ")) : (fillw(pr, i, sh) < sh - 1 ? fillw(pr, i, sh) + "km " : "") + "추가")(addl(pr, i, sh)), wfil = (pr, m) => {
    if (!pr || wide() || pr.p.nv) return null;
    const i = T9.wkN(pr);
    if (i < 0 || !pl(pr, i) || !T9.ks7(pr, i).some((k) => k >= TODAY && G.ym(k) === m)) return null;
    const sh = Math.round(wt(pr, i) - wsum(pr, i));
    return sh >= 2 && !easy7(pr, i) && (addl(pr, i, sh) || fillw(pr, i, sh) >= 2) ? [sh, flab(pr, i, sh)] : null;
  };
  const lft7 = (m) => Object.keys(Plan.d).filter((k) => G.ym(k) === m && k >= TODAY).reduce((t, k) => t + (Plan.d[k] || []).filter((x) => x.k === "run" && !x.done && !x.sk).reduce((q, x) => q + kv(x), 0), 0);
  const MSTEP = (pr) => pr && pr.p.nv ? 30 : 10;
  const oc = G.cal;
  G.cal = () => {
    if (wide()) return oc();
    {
      const p = on(), m2 = (TS.cm || TS.cd).slice(0, 7);
      if (p && p.lv && m2 >= TODAY.slice(0, 7)) G.ext(p, m2);
    }
    let h = oc();
    h = h.replace(/<div class="c5d"><h2>([^<]*)<\/h2>([\s\S]*?)(<small>|<p>)/, (x, d, mid, t2) => /c5q|c5b/.test(mid) ? x : `<div class="c5d i">${mid}${t2}<b class="dl">${d}</b> `);
    const f = TS.cm ? pd(TS.cm) : pd(TS.cd.slice(0, 8) + "01"), m = iso(f).slice(0, 7), pr = on(), s = Math.round(msum(m)), t0_ = mt(pr, m), D = wide() ? Object.keys(Plan.d).filter((k) => G.ym(k) === m).reduce((x, k) => x + dn1(k), 0) : NM7.ran(NM7.days(m)), t = wide() ? t0_ : D && !NM7.left(NM7.days(m)) && !mws(pr, m) ? D : Math.max(D, Math.round(t0_ + NM7.more(NM7.days(m)))), /* 더 뛸 것이 없으면 뛴 거리 그대로, 한 주와 같게(571) */ now = TODAY.slice(0, 7), past = m < now, sh = pr && !past && !pr.p.nv && (wide() || (pr.mk7 || {})[m] != null && !G.rcs().some((r) => G.ym(r.d) === m)) && !easy7(pr, Math.max(T9.wkN(pr), 0)) ? t0_ - s - mws(pr, m) : 0, fm7 = Math.min(sh, Math.max(3, Math.ceil(lft7(m) * 0.25))), wf7 = sh >= 2 || 0 ? wfil(pr, m) : null;
    const i = h.indexOf('<div class="c5h">'), j = h.indexOf('<div class="c5g">');
    const ho7m = !pr && !D && S.ho7 ? Object.keys(Plan.d).filter((k) => G.ym(k) === m).reduce((x, k) => x + (Plan.d[k] || []).filter((z) => z.k === "str" && !z.sk).length, 0) : null;
    h = h.slice(0, i) + `<div class="w7t m7t"><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 20)}</button><b>${f.getMonth() + 1}월</b><button class="ib nx" aria-label="다음 달" ${a("cmv", 1)}>${ic("back", 20)}</button>${m !== now ? `<button class="w7g" ${a("cmt6")}>오늘</button>` : ""}<span class="f1"></span>${TG("cal")}</div><div class="gh5m w7n m7n ${String(f1(D) + t).length >= 6 ? "l7" : ""}">${D > 0 && !past && D < t ? `<b class="d">${f1(D)}</b><i>/</i>` : ""}<button class="m7b" ${pr && !past ? a("m7q") : "disabled"}><b>${ho7m != null ? ho7m : past || t === D ? f1(D) : t}</b><small>${ho7m != null ? "회" : un(pr)}</small></button><span class="f1"></span>${pr && !past && !pr.p.nv ? `<button class="w7s6" ${a("m7q")}>${wide() ? ic("sliders", 20) + "조정" : "수정"}</button>` : ""}</div>${wf7 ? `<button class="lvtp m7l" ${a("m7f")}><span>${!wide() && ($("#app").dataset.fs === "big" || wf7[1].length > 12) ? "" : "이번 주 "}${wf7[0]}km 부족</span><b>${wf7[1]}</b></button>` : sh >= 3 && G.mweeks(pr, m).some((i2) => i2 > T9.wkN(pr) && pl(pr, i2)) ? `<button class="lvtp m7l" ${a("m7f")}><span>${sh}km 부족</span><b>${fm7 < sh - 1 ? fm7 + "km " : ""}추가</b></button>` : ""}` + h.slice(j);
    const s0 = iso(dadd(f, -f.getDay()));
    let w = 0;
    h = h.replace("<span>토</span><span></span>", `<span>토</span><span class="kmh">${ho7m != null ? "" : un(pr)}</span>`);
    h = h.replace(/<em>([\s\S]*?)<\/em>/g, (x, q) => {
      q = q.replace(/<u>(km|분)<\/u>/, "").replace("<u>/ ", "<u>/");
      const k = T9.kn(s0, 7 * w++);
      // 휴대폰 월간의 한 주 합: 그 줄에 보이는 날을 모두 더한 값(말씀 491)
      if (!wide() && ho7m == null && !(pr && pr.p.nv)) { const t = NM7.sum(NM7.week(k)) || ""; return pr && T9.kn(k, 6) >= T9.w0(pr) ? `<button class="m7w" aria-label="${md_(k)} 주로 가기" ${a("m7o", k)}>${t || "0"}</button>` : `<em>${t}</em>`; }
      return pr && T9.kn(k, 6) >= T9.w0(pr) ? `<button class="m7w" aria-label="${md_(k)} 주로 가기" ${a("m7o", k)}>${((i2) => {
        if (!wide() && own7(pr, i2)) return String(NM7.sum(NM7.week(T9.ks7(pr, i2)[0])));
        if (T9.kn(k, 6) >= TODAY && !pl(pr, i2)) return '<b class="pl">+</b>';
        if (!wide() && pr.p.nv && i2 >= 0 && T9.kn(k, 6) >= TODAY) return String(NM7.sum(NM7.week(k)));
        if (!wide() && T9.kn(k, 6) < TODAY) return String(Math.round([0, 1, 2, 3, 4, 5, 6].reduce((t2, n2) => t2 + dn1(T9.kn(k, n2)), 0)));
        if (i2 < 0 || T9.kn(k, 6) < TODAY || pr.p.nv || !q) return q || "0";
        const g = wsm(pr, i2, m), al = wide() ? wt(pr, i2) : Math.max(wt(pr, i2), Math.round(wsum(pr, i2)));
        return /<u>\//.test(q) && !wide() ? String(al) : /<u>\//.test(q) ? q.replace(/^\d+/, (x2) => Math.min(al, +x2 + g)).replace(/<u>\/\d+/, "<u>/" + al) : q.replace(/^\d+/, al);
      })(Math.round((pd(k) - pd(T9.w0(pr))) / 6048e5))}</button>` : `<em>${q}</em>`;
    });
    if (pr && !past && emp(pr, m).length) h = h.replace('<div class="c5d', `<button class="m6f" ${a("m7e")}>빈 주 자동 채우기</button><div class="c5d`);
    const n = w;
    return h.replace('class="k5 st5 wk5 cal5', 'class="k5 st5 wk5 cal5 m7 ' + ([0, 1, 2, 3, 4, 5, 6].some((d) => (Plan.d[T9.kn(s0, 7 * (n - 1) + d)] || []).some((x) => !x.sk)) ? "lr " : "") + (n > 5 ? "r6" : "")).replace(/data-k="([\d-]+)"/g, (x, k) => G.rcs().some((r) => r.d === k) ? x + ' data-rc="1"' : x);
  };
  A.m7o = (k) => {
    const pr = on(), i = Math.round((pd(k) - pd(T9.w0(pr))) / 6048e5);
    if (i >= pr.W.length) {
      G.blk(pr, pr.W.length, i + 2);
      T9.fill9(pr);
    }
    T9.W9.i = Math.max(0, i);
    T9.W9.bk7 = 1;
    TS.t = "prog";
    re();
    view().scrollTop = 0;
  };
  const mm = () => (TS.cm || TS.cd).slice(0, 7);
  const trim7 = (pr, z) => {
    if (!z || z.no || z.ask) return z;
    const m = mm();
    let c = 0;
    for (const i in pr.wk || {}) {
      const w = pr.wk[i];
      if (!w.au || !pr.W[i]) continue;
      const g = G.gen(G.pw(pr, +i), +i).km;
      if (g < w.km - 1) {
        w.km = g;
        c = 1;
      }
    }
    if (c) {
      const L = Object.keys(pr.wk).filter((i) => pr.wk[i].au).map(Number);
      G.blk(pr, Math.min(...L), Math.max(...L) + 1);
      T9.fill9(pr);
      z.got = msum(m);
      z.wk = Math.round(L.reduce((t, i) => t + pr.wk[i].km, 0) / L.length);
    }
    return z;
  };
  /* 손으로(PC에서, 또는 날마다) 짠 주: 엔진의 표(pl)에는 없어도 빈 주가 아니다 */
  const own7 = (pr, i) => { try { const K = i >= 0 && window.NM7 && NM7.week(T9.ks7(pr, i)[0]); return !!K && NM7.on(K[0]) && NM7.sum(K) > 0; } catch { return false; } };
  const emp = (pr, m) => {
    if (!pr || !pr.pl) return [];
    return G.mweeks(pr, m).filter((i) => !pr.pl[i] && !own7(pr, i));
  }, fl7 = (pr, m, j) => {
    G.ext(pr, m);
    const L = emp(pr, m).filter((i) => j == null || i === j);
    L.forEach((i) => {
      pr.pl[i] = 1;
      return;
      {
        const b = !wide() && !pr.p.nv && brk7(pr);
        if (b && (gpf(pr, i, b) < 1 || T9.ks7(pr, i)[0] < T9.kn(b.r, b.n >= 28 ? 14 : 7))) put(pr, i, ini(pr, i, T9.ks7(pr, i)));
      }
      if (!wide() && !pr.p.nv && pr.off && !(pr.wk || {})[i] && G.pw(pr, i).km < pr.p.km && T9.ks7(pr, i)[6] >= pr.off[1]) put(pr, i, ini(pr, i, T9.ks7(pr, i)));
      if (!wide() && !pr.p.nv && !(pr.wk || {})[i] && lb7(pr, i)) {
        const q = ini(pr, i, T9.ks7(pr, i));
        if (q.lo7) {
          put(pr, i, q);
          pr.wk[i].lo = q.lo7;
        }
      }
      pr.pl[i] = 1;
      const w = (pr.wk || {})[i - 1];
      const W = pr.wk = pr.wk || {}, B = w && w.au && w.km > pr.p.km ? w.km : pr.p.km, kq = (j2) => wide() ? (W[j2] || {}).km || pr.p.km : Math.round(G.pw(pr, j2).km);
      if (!W[i] && !pr.p.nv && i > 2 && [1, 2, 3].every((z) => pl(pr, i - z) && !(W[i - z] || {}).lt && kq(i - z) >= pr.p.km * 0.85) && G.rcf(pr, i) === 1) W[i] = { km: Math.max(G.minK(pr.p), Math.round(B * 0.8)), au: 1, rf: 1, lt: 1 };
      else if (!W[i] && w && (w.au && w.km > pr.p.km || w.lt && (W[i - 2] || {}).au && W[i - 2].km > pr.p.km)) W[i] = { km: w.lt ? W[i - 2].km : w.km, au: 1, rf: 1 };
    });
    delete pr.df;
    G.E5.pi = null;
    if (L.length) {
      G.blk(pr, Math.min(...L));
      T9.fill9(pr);
    }
    return L.length;
  };
  A.m7e = () => {
    const pr = on(), s = T9.snap(), m = mm(), v = (pr.mk7 || {})[m], n = fl7(pr, m);
    if (v != null && v > Math.round(msum(m)) + 2) mgo(v);
    T9.redo();
    re();
    if (!n && !wide()) return toast("채울 주가 없어요");
    T9.say9(`${n}주 채웠어요`, T9.undo(s));
  };
  const oth7 = (pr, m) => G.mweeks(pr, m).filter((i) => i > T9.wkN(pr) && pl(pr, i) && G.ym(T9.ks7(pr, i)[3]) !== m);
  const mgo = (want, all, nf) => {
    const pr = on(), m = mm(), s = T9.snap();
    G.mx = wide() ? [] : oth7(pr, m);
    const _f = nf ? 0 : fl7(pr, m), t0 = mt(pr, m), kp = all ? 0 : mws(pr, m, 1), fr = frz7(pr, T9.wkN(pr)), z = trim7(pr, G.mset(pr, m, want - kp, all));
    closeSheet();
    if (!z.no && !z.ask && !pr.p.nv) {
      const w0 = want - kp;
      let d = w0 - Math.round(msum(m));
      if (d && Math.abs(d) <= 4) {
        for (const i of G.mweeks(pr, m).filter((i2) => ((pr.wk || {})[i2] || {}).au).reverse()) {
          if (!d) break;
          const k = pr.wk[i].km;
          for (const e of [d, Math.sign(d), d + Math.sign(d), 2 * Math.sign(d)]) {
            pr.wk[i].km = k + e;
            G.blk(pr, i, i + 1);
            T9.fill9(pr);
            const n = w0 - Math.round(msum(m));
            if (Math.abs(n) < Math.abs(d)) {
              d = n;
              break;
            }
            pr.wk[i].km = k;
            G.blk(pr, i, i + 1);
            T9.fill9(pr);
          }
        }
        z.got = msum(m);
      }
    }
    if (z.no) return toast(z.no);
    if (z.ask) {
      H7 = want;
      return sheet(`<div class="p s9"><h2 class="h2">이번 달 남은 주는 직접 설정했어요</h2><button class="btn" ${a("m7a")}>정한 주도 같이 바꾸기</button><button class="btn gh" ${a("close")}>유지</button></div>`);
    }
    const g = Math.round(z.got) + kp, p = on();
    for (const k in p.tg || {}) if (all || !((p.wk || {})[k] || {}).fx) delete p.tg[k];
    if (want > t0 && g <= t0 || want < t0 && g >= t0 && (g > want + 1 || !wide())) {
      T9.undo(s)();
      if (nf && want < t0 && !wide() && want > t0 - 22) return mgo(want - 5, all, nf);
      return toast(want > t0 ? `${+m.slice(5)}월은 최대 ${g}km예요` : `${+m.slice(5)}월은 최소 ${g}km예요`);
    }
    if (0) {
      const W_ = G.mweeks(p, m).filter((i) => i >= T9.wkN(p) && pl(p, i) && !T9.ks7(p, i).some((k) => G.rkm(k))), c_ = T9.wkN(p), b_ = Math.round(wide() ? Math.max(p.p.km, c_ >= 0 && pl(p, c_) ? wt(p, c_) : 0) : uk7(p, 1)), X_ = W_.filter((i) => i > c_ && wt(p, i) > Math.max(lim1(p, get(p, i), i), b_ * 1.3 + 1)), av = Math.max(0, ...X_.map((i) => wt(p, i))), up = X_.length > 0;
      if (up) {
        T9.undo(s)();
        return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><p>주간 거리가 평소 ${Math.round(b_)}km에서 ${Math.round(av)}km로 늘어요</p><button class="btn" ${a("m7q", "k")}>거리 변경</button><button class="btn gh" ${a("m7ok", want)}>${+m.slice(5)}월 ${g}km로 늘리기</button></div>`);
      }
    }
    p.mk7[m] = g;
    T9.redo();
    re();
    T9.say9(Math.abs(g - want) <= 2 ? !wide() ? `${+m.slice(5)}월 ${g}km` : `${+m.slice(5)}월 ${want}km, 주간 ${z.wk}km쯤${!p.p.nv && z.wk > p.p.km * 1.3 ? ". 평소보다 많아요" : ""}` : `${+m.slice(5)}월은 ${want < g ? "최소" : "최대"} ${g}km예요`, T9.undo(s));
  };
  let H7 = 0;
  A.m7ok = (v) => {
    closeSheet();
    on().okm = mm();
    +v === 1 ? m7s(1) : mgo(+v, 0, 1);
  };
  const m7s = (dir, w_) => {
    const pr = on(), m = mm(), c = T9.wkN(pr), s = T9.snap(), t0 = mt(pr, m), want = w_ || (dir > 0 ? Math.floor(t0 / 10) * 10 + 10 : Math.ceil(t0 / 10) * 10 - 10), rc = (i) => T9.ks7(pr, i).some((k) => G.rkm(k)), A0 = G.mweeks(pr, m).filter((i) => pl(pr, i) && (wide() || !oth7(pr, m).includes(i))), N = +m.slice(5), hole = emp(pr, m).length, full = () => hole ? T9.say9("이번 주는 가득 찼어요", null, ["빈 주 자동 채우기", () => A.m7e()]) : toast("채울 주가 없어요");
    const F_ = A0.filter((i) => i > c && !rc(i)), W = F_.filter((i) => G.rcf(pr, i) === 1).length ? F_.filter((i) => G.rcf(pr, i) === 1) : dir < 0 ? F_ : [];
    if (!W.length) {
      const R2 = A0.filter(rc);
      if (!R2.length) return mgo(want, 0, 1);
      if (dir > 0) return full();
      const i = R2[0], t = wt(pr, i);
      wset7(i, t - Math.min(5, Math.max(2, Math.round(t * 0.1))));
      return;
    }
    const sh = (i) => T9.ks7(pr, i).filter((k) => G.ym(k) === m && k >= TODAY).reduce((q, k) => q + (Plan.d[k] || []).filter((x) => x.k === "run" && !x.sk && !x.done).reduce((z, x) => z + kv(x), 0), 0), S_ = W.reduce((q, i) => q + sh(i), 0) || 1, f = dir > 0 ? 1 + (want - t0) / S_ : Math.max(w_ ? 0.5 : 0.8, 1 + (want - t0) / S_), L = 9999;
    if (w_ && t0 - want > S_ * 0.5) return mgo(want);
    let ch = 0;
    const T = W.map((i) => {
      const w = wt(pr, i), v = dir > 0 ? Math.min(Math.max(w, L), Math.max(w + 1, Math.round(w * f))) : Math.min(w - 1, Math.round(w * f));
      if (v !== w) ch = 1;
      return [i, v];
    });
    if (!ch) {
      if (hole) return full();
      return sheet(`<div class="p s9 m7s"><h2 class="h2">훈련량이 많아요</h2><button class="btn" ${a("close")}>${t0}km 유지</button><button class="btn gh" ${a("m7ok", 1)}>늘리기</button></div>`);
    }
    for (const [i, v] of T) {
      const q = get(pr, i);
      ["fz", "dk", "mm"].forEach((n) => {
        delete q[n];
      });
      q.hu = 1;
      q.km = G.lim(q, v);
      put(pr, i, q);
      if (pr.tg) delete pr.tg[i];
      const K = T9.ks7(pr, i);
      [G.ym(K[0]), G.ym(K[6])].forEach((z) => {
        if (pr.mk7) delete pr.mk7[z];
      });
    }
    if (pr.mk7) delete pr.mk7[m];
    T9.fill9(pr);
    const g = mt(pr, m);
    if (dir > 0 ? g <= t0 : g >= t0) {
      T9.undo(s)();
      return dir > 0 ? full() : toast(`${N}월은 최소 ${t0}km예요`);
    }
    T9.redo();
    re();
    T9.say9(`${N}월 ${g}km${wide() ? `, 주간 ${Math.round(T.reduce((q, [i]) => q + wt(pr, i), 0) / T.length)}km쯤` : ""}`, T9.undo(s));
  };
  A.m7x = (d) => {
    if (!on() || on().p.nv) return;
    if (on().df && !wide()) return A.tt("prog");
    {
      const pr = on(), e = emp(pr, mm());
      if (+d > 0 && e.length && e.length === G.mweeks(pr, mm()).length) return A.m7e();
    }
    const t = mt(on(), mm());
    if (+d > 0 && emp(on(), mm()).length && !T9.ks7(on(), T9.wkN(on())).some((k) => G.ym(k) === mm() && k >= TODAY && (Plan.d[k] || []).some((x) => x.g === "e" && !x.done)) && G.mweeks(on(), mm()).filter((i) => pl(on(), i)).every((i) => i === T9.wkN(on()))) return T9.say9("이번 주는 가득 찼어요", null, ["빈 주 자동 채우기", () => A.m7e()]);
    if (!wide()) return m7s(+d > 0 ? 1 : -1);
    mgo(+d > 0 ? Math.floor(t / 10) * 10 + 10 : Math.ceil(t / 10) * 10 - 10, 0, 1);
  };
  A.m7a = () => mgo(H7, 1);
  A.m7f = () => {
    if (!wide() && wfil(on(), mm())) {
      T9.W9.i = T9.wkN(on());
      return A.w7l();
    }
    const pr = on(), m = mm(), t = mt(pr, m), s = Math.round(msum(m)), w = mws(pr, m), f = Math.min(t - s - w, Math.max(3, Math.ceil(lft7(m) * 0.25)));
    mgo(s + w + f, 0, 1);
    const p = on();
    if (p && (p.mk7 || {})[m] != null) {
      p.mk7[m] = t;
      re();
    }
  };
  A.m7g = (v) => mgo(+v);
  let R7 = { d: 10 };
  const r7s = () => sheet(`<div class="p s9 m7s"><h2 class="h2">${T9.dfull(R7.k)} 대회</h2><div class="k5v">${[5, 10, 21, 42].map((d) => `<button class="${R7.d === d ? "on" : ""}" ${a("r7d", d)}>${NM[d]}</button>`).join("")}</div><div class="m7i"><input class="in9" id="r7n" maxlength="24" placeholder="대회 이름" value="${esc(R7.n || "")}" aria-label="대회 이름"><button class="btn" ${a("r7s")}>추가</button></div><button class="k5x r7f" ${a("r7t")}>대회 찾아보기</button></div>`);
  A.r7o = (k) => {
    R7 = { d: (on() || { p: {} }).p.dist || 10, k, n: "" };
    r7s();
  };
  A.r7d = (d) => {
    R7.n = document.querySelector("#r7n").value;
    R7.d = +d;
    r7s();
  };
  A.r7t = () => {
    closeSheet();
    tabgo("find");
  };
  A.r7s = () => {
    const n = document.querySelector("#r7n").value.trim() || `${NM[R7.d]} 대회`, s = T9.snap(), b = S.races.slice();
    const x = { ...Object.fromEntries(Object.keys(RACES[0]).map((k) => [k, typeof RACES[0][k] === "string" ? "" : RACES[0][k] && typeof RACES[0][k] === "object" ? Array.isArray(RACES[0][k]) ? [] : {} : null])), n, d: R7.k, k: [{ 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }[R7.d]], own: 1 };
    RACES.push(x);
    S.races.push(n);
    const pr = on();
    if (pr && pr.lv) {
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
    }
    closeSheet();
    T9.redo();
    re();
    const iR = pr && pr.lv ? wi(pr, R7.k) : -1, fR = 0;
    T9.say9(`${n} 추가했어요`, () => {
      RACES.splice(RACES.indexOf(x), 1);
      S.races = b;
      T9.undo(s)();
    }, fR ? ["그 주 줄이기", () => {
      T9.W9.i = iR;
      A.w7u();
    }] : void 0);
  };
  let LM7 = null;
  A.m7q = (k) => {
    const t = !wide() && k === "k" && LM7 || Math.round(mt(on(), mm()) + (wide() ? 0 : NM7.more(NM7.days(mm()))));
    sheet(`<div class="p s9 m7s"><h2 class="h2">${+mm().slice(5)}월 거리</h2>${wide() ? `<div class="k5v">${[50, 100, 150, 200, 250, 300, 400].map((v) => `<button class="${t === v ? "on" : ""}" ${a("m7g", v)}>${v}</button>`).join("")}</div>` : ""}<div class="m7i ${wide() ? "" : "n6"}">${wide() ? "" : `<button class="ib" aria-label="줄이기" ${a("n6", -1, "m7v")}>${ic("minus", 24)}</button>`}<input class="in9" id="m7v" type="number" inputmode="numeric" min="${Math.min(10, t)}" max="900" value="${t}" aria-label="한 달 km">${wide() ? "" : `<button class="ib" aria-label="늘리기" ${a("n6", 1, "m7v")}>${ic("plus", 24)}</button>`}<button class="btn" ${a("m7k")}>확인</button></div></div>`);
  };
  A.m7k = () => {
    const v = +document.querySelector("#m7v").value;
    LM7 = v;
    const pr = on(), t = pr ? mt(pr, mm()) : 0;
    if (!(v >= 10 && v <= 900) && v !== t) return toast("10km에서 900km 사이로 입력해 주세요");
    const q = v - t;
    if (!wide() && pr && !q) return closeSheet();
    if (!wide() && pr && !pr.df && q < -10 && !pr.p.nv) {
      closeSheet();
      return m7s(-1, Math.round(v));
    }
    if (!wide() && pr && !pr.df && q && (Math.abs(q) <= 10 || t > 0 && q > 0 && q < pr.p.km * 0.6 && emp(pr, mm()).length)) {
      closeSheet();
      return A.m7x(q > 0 ? 10 : -10);
    }
    mgo(Math.round(v));
  };
  {
    const o = A.k5rs;
    A.k5rs = () => {
      const pr = on();
      if (wide() || !pr || !pr.lv) return o();
      const n = RS.n, b = RS.b, s = T9.snap(), e = T9.kn(b, n);
      closeSheet();
      const s0_ = pr.off && TODAY <= pr.off[1], l0_ = s0_ && pr.off[2] || lr7(b, e);
      pr.mk0 = { ...pr.mk7 || {} };
      if (!pr.wk0) pr.wk0 = JSON.parse(JSON.stringify(pr.wk || {}));
      [G.ym(b), G.ym(T9.kn(b, 20))].forEach((m) => {
        pr.mk7 && delete pr.mk7[m];
      });
      const d = Plan.d[b] || [];
      pr.off = [b === TODAY && d.some((x) => x.k === "run" && x.done) ? T9.kn(b, 1) : b, e];
      pr.off[2] = l0_;
      if (pr.run0 && !s0_) delete pr.run0;
      nof7(pr, dd7(l0_, e));
      const i = wi(pr, b);
      pr.tg0 = { ...pr.tg || {} };
      [i, i + 1, i + 2].forEach((q) => {
        pr.tg && delete pr.tg[q];
      });
      G.blk(pr, i);
      T9.fill9(pr);
      T9.redo();
      re();
      T9.say9(wide() ? `${T9.dfull(e)}부터 훈련을 재개해요` : `${md(pd(e))}부터 재개`, T9.undo(s));
    };
    const RS = { n: 3, b: TODAY };
    {
      const o2 = A.k5rq;
      A.k5rq = () => {
        const pr = on();
        if (wide() || !pr || !pr.lv) return o2();
        const ks = T9.ks7(pr, Math.max(T9.W9.i || 0, T9.wkN(pr))).filter((k) => k >= TODAY);
        if (!ks.includes(RS.b)) RS.b = ks[0];
        const b = T9.kn(RS.b, RS.n);
        sheet(`<div class="p s9 pk5s m7s"><h2 class="h2">훈련 쉬기</h2><div class="k5v">${ks.map((k) => `<button class="${RS.b === k ? "on" : ""}" aria-pressed="${RS.b === k}" ${a("k5rb", k)}>${k === TODAY ? "오늘" : `${WD[T9.dw(k)]} ${+k.slice(8)}`}</button>`).join("")}</div><div class="k5v">${[2, 3, 5, 7, 14].map((n) => `<button class="${RS.n === n ? "on" : ""}" aria-pressed="${RS.n === n}" ${a("k5rn", n)}>${n}일</button>`).join("")}</div><p>${wide() ? `${T9.dfull(b)}부터 재개` : `<b class="rsd">${T9.dfull(b)}부터 재개</b>`}${!wide() ? "" : (!pr.p.nv && dd7(lr7(RS.b, b), b) >= 7 ? ", 첫 주는 이지런만" : "") + `<br>무릎이나 발목이 아프면 <span style="white-space:nowrap">나을 때까지 휴식</span><br>가슴 통증이나 어지러움은 바로 진료`}</p><button class="btn" ${a("k5rs")}>쉬기</button></div>`);
      };
      A.k5rn = /* @__PURE__ */ ((o22) => (n) => {
        if (wide()) return o22(n);
        RS.n = +n;
        A.k5rq();
      })(A.k5rn);
      A.k5rb = (k) => {
        RS.b = k;
        A.k5rq();
      };
    }
    A.w7r = () => {
      const pr = on(), s = T9.snap(), rn = pr.off && TODAY >= pr.off[0] ? dd7(pr.off[2] || pr.off[0], TODAY) : 0;
      if (rn >= 5 && !wide()) {
        pr.off[1] = TODAY;
        nof7(pr, rn);
        G.E5.pi = null;
        G.blk(pr, wi(pr, pr.off[0]));
        T9.fill9(pr);
        T9.redo();
        re();
        return T9.say9("오늘부터 재개했어요", T9.undo(s));
      }
      if (pr.run0) {
        pr.p.run = pr.run0;
        delete pr.run0;
      }
      if (pr.wk0 && pr.off) {
        const i = wi(pr, pr.off[0]);
        pr.wk = pr.wk || {};
        [i, i + 1, i + 2].forEach((q) => {
          if (pr.wk0[q]) pr.wk[q] = pr.wk0[q];
          else delete pr.wk[q];
        });
        delete pr.wk0;
      }
      delete pr.off;
      if (pr.tg0) {
        pr.tg = { ...pr.tg0, ...pr.tg || {} }; // 쉬는 동안 적은 한 주와 한 달 거리는 재개해도 그대로(571)
        delete pr.tg0;
      }
      if (pr.mk0) {
        pr.mk7 = { ...pr.mk0, ...pr.mk7 || {} };
        delete pr.mk0;
      }
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
      T9.redo();
      re();
      T9.say9("오늘부터 재개했어요", T9.undo(s));
    };
  }
  let O8 = 0;
  A.ho8w = (n) => {
    O8 = Math.max(-8, Math.min(8, O8 + +n));
    U8 = null;
    re();
  };
  const HO = () => {
    const ks = W7.map((_, i) => T9.kn(TODAY, 7 * O8 + i - (T9.dw(TODAY) + 1) % 7)), L = ks.flatMap((k) => (Plan.d[k] || []).filter((x) => !x.sk).map((x) => ({ k, x }))), d = L.filter((z) => z.x.done).length;
    return `<section class="k5 st5 wk5 lv w7w">${bk(1, { dist: 10 })}<div class="k5t">${T9.tabs("prog")}</div><div class="w7t"><button class="ib" aria-label="지난주" ${a("ho8w", -1)}>${ic("back", 20)}</button><b>${O8 === 0 ? "이번 주" : O8 === 1 ? "다음 주" : O8 === -1 ? "지난주" : ""}<small>${ks[0].slice(5).replace("-", ".").replace(/^0/, "")}~${(ks[6].slice(5, 7) === ks[0].slice(5, 7) ? ks[6].slice(8) : ks[6].slice(5).replace("-", ".")).replace(/^0/, "").replace(".0", ".")}</small></b><button class="ib nx" aria-label="다음 주" ${a("ho8w", 1)}>${ic("back", 20)}</button><span class="f1"></span>${TG("prog")}</div><div class="gh5m w7n">${d ? `<b class="d">${d}</b><i>/</i>` : ""}<b>${L.length}</b><small>회</small>${wide() ? "" : `<span class="f1"></span><button class="w7s6" ${a("ho6")}>수정</button>`}</div>${!wide() && S.ho7o && S.ho7o.b > TODAY ? `<button class="lvtp" ${a("hr7x")}><span>${md_(S.ho7o.b)}부터 재개</span><b>훈련 재개</b></button>` : ""}<ul class="pk5l d7">${ks.map((k) => (wide() ? "" : flag(k)) + (L.filter((z) => z.k === k).map((z) => `<li class="w7s ho ${k === TODAY ? "pktd" : ""}"><button aria-expanded="${U8 === z.x.u}" ${a("ho8", z.x.u)}><span class="pkd"><b>${WD[T9.dw(k)]}</b><small>${+k.slice(8)}</small></span><b class="el" data-g="s">${T9.nm9(z.x)}</b><span class="pkm">${z.x.done ? ic("check", 20) : z.x.m + "<small>분</small>"}</span></button>${hpn(z.x, k)}</li>`).join("") || (k < TODAY ? "" : `<li class="pk50 ${k === TODAY ? "pktd" : ""}"><span class="pkd"><b>${WD[T9.dw(k)]}</b><small>${+k.slice(8)}</small></span><span>${wide() ? "휴식" : "휴식일"}</span></li>`))).join("")}</ul><div class="pk5f ${wide() ? "" : "no6"}"><button ${a("ho7")}>${ic("sliders", 20)}시간, 요일</button>${wide() ? `<button ${a("tt", "str")}>${ic("plus", 20)}헬스</button>` : `<button ${a("hr7")}>${ic("moon", 20)}훈련 쉬기</button>`}<button ${a("w7z")}>${ic("plus", 20)}러닝 추가</button></div></section>`;
  };
  A.w7z = () => {
    S.gl7 = 1;
    re();
  };
  const HK = ["rn", "glute+thigh", "up+core", "rn", "core", "glute+thigh", "up"];
  let H8 = null;
  A.ho7 = () => {
    const o = S.ho7;
    H8 = { m: o ? o.m : 20, days: o ? o.days.slice() : [0, 2, 4], ed: !!o };
    S.gl7 = 0;
    go("ho7");
  };
  R.ho7 = () => {
    H8 = H8 || { m: 20, days: [0, 2, 4] };
    return `<section class="k5 st5 q2 lv nv7">${bk(2, { dist: 10 })}<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="k5h"><p class="up">하루 운동 시간</p><h1 class="tn">${H8.m}<small>분</small></h1></div><div class="k5q lo"><div class="k5v">${[10, 15, 20, 30, 40, 60].map((m) => `<button class="${H8.m === m ? "on" : ""}" aria-pressed="${H8.m === m}" ${a("ho7m", m)}>${m}분</button>`).join("")}</div><p class="k5lb w2l">운동 요일<b>주 ${H8.days.length}일</b></p>${DR(H8, "ho7d")}</div><div class="k5b"><button class="k5go" ${a("ho7g")}>${wide() ? H8.ed ? "저장" : "시작" : "계획 저장"}</button></div></section>`;
  };
  A.ho7m = (m) => {
    H8.m = +m;
    re();
  };
  A.hr7x = () => {
    const s = T9.snap(), o = S.ho7o;
    if (!o) return;
    o.it.forEach(([k, x]) => {
      if (k >= TODAY) (Plan.d[k] = Plan.d[k] || []).push(x);
    });
    delete S.ho7o;
    save();
    T9.redo();
    re();
    T9.say9("다시 해요", T9.undo(s));
  };
  let HR = { b: null, n: 3 };
  A.hr7 = () => {
    const ks = [0, 1, 2, 3].map((n) => T9.kn(TODAY, n));
    if (!ks.includes(HR.b)) HR.b = TODAY;
    sheet(`<div class="p s9 pk5s m7s"><h2 class="h2">훈련 쉬기</h2><div class="k5v">${ks.map((k) => `<button class="${HR.b === k ? "on" : ""}" aria-pressed="${HR.b === k}" ${a("hr7b", k)}>${k === TODAY ? "오늘" : `${WD[T9.dw(k)]} ${+k.slice(8)}`}</button>`).join("")}</div><div class="k5v">${[2, 3, 5, 7, 14].map((n) => `<button class="${HR.n === n ? "on" : ""}" aria-pressed="${HR.n === n}" ${a("hr7n", n)}>${n}일</button>`).join("")}</div><p>${T9.dfull(T9.kn(HR.b, HR.n))}부터 다시</p><button class="btn" ${a("hr7s")}>쉬기</button></div>`);
  };
  A.hr7b = (k) => {
    HR.b = k;
    A.hr7();
  };
  A.hr7n = (n) => {
    HR.n = +n;
    A.hr7();
  };
  A.hr7s = () => {
    const s = T9.snap(), b0 = HR.b || TODAY, e = T9.kn(b0, HR.n);
    closeSheet();
    {
      const it = [];
      for (const k in Plan.d) if (k >= b0 && k < e) Plan.d[k] = Plan.d[k].filter((x) => {
        const o = x.ho7 && !x.done;
        if (o) it.push([k, x]);
        return !o;
      });
      const q = S.ho7o && S.ho7o.b > TODAY ? S.ho7o.it : [];
      S.ho7o = { a: b0, b: e, it: [...q, ...it] };
    }
    save();
    while (stack.length > 1) stack.pop();
    TS.t = "prog";
    T9.redo();
    re();
    T9.say9(`${T9.dfull(e)}부터 다시`, T9.undo(s));
  };
  A.ho7d = (d) => {
    d = +d;
    const D = H8.days;
    H8.days = D.includes(d) ? D.filter((x) => x !== d) : [...D, d].sort((x, y) => x - y);
    if (!H8.days.length) {
      H8.days = D;
      return toast("하루는 골라요");
    }
    re();
  };
  // 그 시간에 맞는 동작이 모자라면 짧은 운동이 나온다(서서 하는 동작만의 상체, 코어). 그런 날은 시간이 맞는 부위의 「기본」으로(571).
  // 아픈 곳을 골라 뺀 동작이 있는 사람은 그대로 두고 진짜 분을 적는다
  const HP = { rn: "all", "glute+thigh": "low", "up+core": "up", core: "cor", up: "up" }, hmin = (id) => window.GS.min(window.GS.of(id)), hday = (n, m) => {
    const g = HK[n % HK.length], id = hrun(m, g, n % 3, n > 0).id;
    return hmin(id) === m || bno().length ? id : R9.bs(HP[g], m);
  };
  A.ho7g = () => {
    const s = T9.snap();
    for (const k in Plan.d) if (k >= TODAY) Plan.d[k] = Plan.d[k].filter((x) => !x.ho7 || x.done);
    let n = 0;
    delete S.ho7o;
    for (let i = 0; i < 182; i++) {
      const k = T9.kn(TODAY, i);
      if (!H8.days.includes(T9.dw(k))) continue;
      const id = hday(n, H8.m);
      (Plan.d[k] = Plan.d[k] || []).push({ ...Plan.mk("str", id, hmin(id), "own"), ho7: 1 });
      n++;
    }
    S.ho7 = { m: H8.m, days: H8.days.slice() };
    if (!wide() && S.p9 && S.p9.L) S.p9.L = S.p9.L.filter((x) => !x.df);
    save();
    while (stack.length > 1) stack.pop();
    TS.t = "prog";
    T9.redo();
    re();
    T9.say9(`주 ${H8.days.length}일, ${H8.m}분`, T9.undo(s));
  };
  const ot = R.train;
  R.train = (p, ...q) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (!wide() && !["prog", "cal", "run", "str"].includes(TS.t)) TS.t = "prog";
    if (wide() || !["prog", "cal"].includes(TS.t)) return ot(p, ...q);
    {
      const q2 = on(), sg = S.races.join("|");
      if (q2 && q2.lv && !q2.df) {
        if (q2.rsg != null && q2.rsg !== sg) {
          G.blk(q2, T9.wkN(q2));
          T9.fill9(q2);
        }
        q2.rsg = sg;
      }
    }
    const gy = !T9.on9() && !S.gl7 && S.ho7;
    if (!on() && !gy && !(!S.gl7 && Object.keys(Plan.d).some((k) => k >= T9.kn(TODAY, -6) && (Plan.d[k] || []).some((x) => x.k === "str" && !x.sk)))) mkdf();
    if (TS.t === "cal") return G.cal();
    const pr = on();
    if (pr && pr.lv && !(pr.df && gy)) return WEEK(pr);
    if (gy && !wide() || !S.gl7 && Object.keys(Plan.d).some((k) => k >= T9.kn(TODAY, -6) && (Plan.d[k] || []).some((x) => x.k === "str" && !x.sk))) return HO();
    if (!K9.M.p || K9.M.q || K9.M.ed) {
      K9.fresh();
      K9.M.ed = 0;
      K9.M.p.dist = 10;
      K9.M.p.aim = "time";
    }
    K9.M.p.aim = "time";
    return GOAL(true);
  };
  const ow = R.wk9;
  R.wk9 = (...q) => {
    const pr = on();
    if (wide() || !pr || !pr.lv) return ow(...q);
    return WEEK(pr);
  };
  const tt = A.tt;
  A.tt = (k, ...q) => {
    if (k === "prog") {
      T9.W9.i = null;
    }
    return tt(k, ...q);
  };
  const nw = A.new9;
  A.new9 = (...q) => {
    if (!wide()) {
      const pr = on();
      T9.W9.i = pr ? T9.wkN(pr) : 0;
      S.gl7 = 1;
      return tabgo("train", "train", { t: "prog" });
    }
    K9.M.ed = 0;
    const r = nw(...q);
    K9.M.q = 1;
    K9.M.p.aim = "time";
    re();
    return r;
  };
  const mkd = (k, g, m, km, pr, i, j) => ({ ...Plan.mk("run", P9.LID[g], m, "p9"), n: P9.NM[g], g, pid: pr.id, wk: i, j, o: i + "." + j, done: 1, did: m, smp: 1, dk: km });
  const RC0 = (S.races || []).slice();
  const demo = () => {
  };
  T9.demo0 = T9.demo;
  T9.demo = demo;
  {
    const o = A.w7t;
    A.w7t = (v) => {
      const b = document.querySelector(".lvtp:not(.tl11)");
      if (!wide() && b && String(v) !== "R") {
        const q = (x) => b.querySelector(x).textContent;
        TL = { i: T9.wkN(on()), a: String(v)[0] === "s" ? "이번 주" : q("span"), b: String(v)[0] === "s" ? stg(+String(v).slice(1)) : q("b") };
      }
      return o(v);
    };
    const w = A.wi9;
    A.wi9 = (...x) => {
      TL = null;
      return w(...x);
    };
    const t = A.tt;
    A.tt = (...x) => {
      TL = null;
      return t(...x);
    };
  }
  A.gwk9 = () => {
    TS.t = "prog";
    T9.W9.i = null;
    tabgo("train", "train", { t: "prog" });
  };
  const rt0 = () => {
    const p = on(), o = {};
    if (wide() || !p || !p.lv || p.p.nv) return o;
    const c = T9.wkN(p);
    for (let i = c; i <= c + 3; i++) {
      if (!p.W[i]) continue;
      const hm = {};
      T9.ks7(p, i).forEach((k) => (Plan.d[k] || []).forEach((x) => {
        if (k >= TODAY && !x.done && !x.lg && "tfhr".includes(x.g || "-")) hm[T9.dw(k)] = Math.min(x.m, Math.max(20, Math.round(x.m * 0.6 / 5) * 5));
      }));
      o[i] = { b: wt(p, i), hm };
    }
    return o;
  };
  const rtp = (B0) => {
    if (window.TN12 && on()) TN12.inh(on());
    const p = on();
    if (wide() || !p || !p.lv || p.p.nv) return;
    const c = T9.wkN(p);
    for (let i = c; i <= c + 3; i++) {
      const pr = on();
      if (!pr.W[i] || !pl(pr, i) || !((pr.wk || {})[i] || {}).fx) continue;
      const rf = G.rcf(pr, i);
      if (rf >= 1) continue;
      const ks = T9.ks7(pr, i), dn = ks.reduce((t, k) => t + dn1(k), 0), rc = Math.round(ks.reduce((t, k) => t + G.rkm(k), 0)), R2 = G.rcs(), L = ks.filter((k) => k >= TODAY && !R2.some((x) => x.d === k)), f = L.length ? L.reduce((t, k) => t + (R2.some((x) => {
        const n = Math.round((pd(x.d) - pd(k)) / 864e5);
        return n > 0 && n <= 7 || n < 0 && n >= -7;
      }) ? 0.5 : rf), 0) / L.length : rf, b = (B0[i] || {}).b || wt(pr, i), hm = (B0[i] || {}).hm || {}, v = Math.round(dn + rc + Math.max(0, b - dn - rc) * f);
      if (v < b - 1) {
        delete pr.wk[i];
        if (pr.tg) delete pr.tg[i];
        if (pr.cu7) delete pr.cu7[i];
        G.blk(pr, i, i + 1);
        T9.fill9(pr);
        G.wput(pr, i, Math.max(5, v));
        const q = get(pr, i);
        ["fz", "dk", "mm", "ev"].forEach((n) => {
          delete q[n];
        });
        q.hm = { ...q.hm || {}, ...hm };
        q.hu = 1;
        let bs = null;
        for (let K = Math.round(q.km * 0.4); K <= q.km * 1.3 + 20; K++) {
          put(pr, i, { ...q, km: K });
          T9.fill9(pr);
          const d = Math.abs(Math.round(wsum(pr, i)) - v);
          if (!bs || d < bs[0]) bs = [d, K];
          if (!d) break;
        }
        if (bs && bs[0]) {
          put(pr, i, { ...q, km: bs[1] });
          T9.fill9(pr);
        }
      }
    }
    NS.t = 0;
  };
  window.T9_wk = (same) => {
    const p = on();
    if (!p || wide() || T9.W9.i == null) return;
    const c = T9.wkN(p);
    if (same || Math.abs(T9.W9.i - c) > 1) {
      T9.W9.i = null;
      G.E5.pi = null;
      T9.U.o = null;
    }
  };
  window.WK7 = { bk, nvD, frz: frz7, fl: (pr, i) => fl7(pr, G.ym(T9.ks7(pr, i)[3]), i), rt0, rtp, pl, cl, plan: (i) => {
    const p = on();
    p.pl && (p.pl[i] = 1);
    T9.fill9(p);
    re();
  }, demo, kset, mv, drag, get, put, sl(v) {
    const p = G.PL();
    setg(p, v);
    document.querySelector(".g7t").textContent = clk(gt7() ? p.goal : nowr(p));
  }, se() {
    re();
  }, wt, mt, gn, gs, WEEK, stg, own, f1, dn1 };
})();
(() => {
  const T = { "달리기와 걷기": ["달리기와 걷기를 번갈아 반복", "숨이 덜 차서 처음에 좋아요"], "이지런": ["옆 사람과 대화할 수 있게 편하게", "오래 달리는 기본 체력이 생겨요"], "롱런": ["한 주에서 가장 길게, 편한 페이스로", "먼 거리를 버티는 힘이 생겨요"], "템포런": ["숨차지만 유지할 수 있는 페이스로", "빠른 페이스를 오래 유지해요"], "인터벌": ["빠르게 달리고 쉬기를 반복", "스피드와 심폐 지구력이 좋아져요"], "힐": ["오르막을 힘차게, 내려오며 쉬기", "다리 힘이 붙어요"], "레이스페이스": ["대회에서 달릴 페이스 그대로", "그 페이스가 몸에 익어요"], "LSD": ["롱런을 처음부터 끝까지 천천히", "가장 무난한 롱런이에요"], "빌드업": ["롱런을 갈수록 조금씩 빠르게", "뒤에서 힘쓰는 법을 익혀요"], "페이스 3회": ["롱런 사이에 대회 페이스를 3회", "힘든 만큼 실전에 가까워요"], "페이스": ["롱런 끝을 대회 페이스로", "지친 다리로 버티는 연습이에요"], "빠른 날": ["템포런, 인터벌 하는 날", "입문은 없음, 익숙해지면 1일이나 2일"], "자유 러닝": ["시간도 거리도 안 정하고", "그냥 달려요"] }, AL = { "레이스페이스런": "레이스페이스", "힐 트레이닝": "힐", "LSD 롱런": "LSD", "이지": "이지런", "템포": "템포런", "뛰기": "달리기와 걷기" }, G5 = { w: "달리기와 걷기", e: "이지런", l: "롱런", t: "템포런", f: "인터벌", h: "힐", r: "레이스페이스" };
  let K0 = null;
  const ks = () => K0 || (K0 = Object.keys(T).concat(Object.keys(AL)).sort((x, y) => y.length - x.length));
  const find = (e) => {
    const x = e.closest && e.closest("#view button,#view h1,#view h2,.k5ln>span,#hubx button,#hubx h1,#layer button,#layer h1,#layer h2,#view [data-tip],#layer [data-tip]"), K = ks();
    if (!x || x.closest(".k5b,.pk5f,.k5sl,[data-h],#bar")) return;
    const L = [...x.querySelectorAll(".pkn>b,.nm,small,b") || []].concat(x);
    for (const q of L) {
      const own = [...q.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
      if (!own) continue;
      const k = K.find((k2) => own === k2) || (q === x || q.matches(".pkn>b,b") ? K.find((k2) => own.startsWith(k2) && k2.length > 2) || K.find((k2) => own.endsWith(k2) && k2.length > 1 && /런$|인터벌|파틀렉|스트라이드|트레이닝/.test(k2)) : null);
      if (k) return { k: k === "페이스" && x.closest(".k5w7") ? "레이스페이스" : AL[k] || k, x, q };
    }
  };
  let H = null, eat = 0, el = null, kt = 0;
  const hide = () => {
    clearTimeout(kt);
    if (el) {
      el.remove();
      el = null;
    }
  };
  const at0 = () => {
    const c = cur();
    return c.n + JSON.stringify(c.p || {});
  };
  let w0 = "", wt0 = 0;
  {
    const f = paint;
    paint = function(...z) {
      const r = f(...z);
      if (el && (at0() !== w0 || Date.now() - wt0 > 400)) hide();
      return r;
    };
  }
  const show = (k, q, hint) => {
    hide();
    w0 = at0();
    wt0 = Date.now();
    const ap = document.querySelector("#app"), tn = [...q.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()), rg = tn && document.createRange(), r = (rg && (rg.selectNodeContents(tn), rg.getBoundingClientRect())) || q.getBoundingClientRect(), z = ap.getBoundingClientRect(), s = z.width / ap.offsetWidth || 1;
    el = document.createElement("div");
    el.className = "bub7";
    el.setAttribute("role", "status");
    el.innerHTML = `<b>${k}</b><span>${T[k][0]}</span><small>${T[k][1]}</small>${hint ? "<em>꾹 누르면 뜻이 나와요</em>" : ""}<i></i>`;
    el.classList.toggle("hn", hint === 1);
    ap.appendChild(el);
    if (hint === 1) {
      const c = document.querySelector(".k5b .k5go"), y = c ? (c.getBoundingClientRect().top - z.top) / s : ap.offsetHeight;
      el.style.left = "20px";
      el.style.right = "20px";
      el.style.top = y - el.offsetHeight - 10 + "px";
      return;
    }
    const w = el.offsetWidth, h = el.offsetHeight, cx = (r.left + r.width / 2 - z.left) / s, top = (r.top - z.top) / s, x = Math.max(12, Math.min(ap.offsetWidth - w - 12, cx - w / 2)), up2 = top - h - 14 > 60;
    el.style.left = x + "px";
    el.style.top = (up2 ? top - h - 12 : (r.bottom - z.top) / s + 12) + "px";
    el.classList.toggle("dn", !up2);
    el.querySelector("i").style.left = Math.max(18, Math.min(w - 18, cx - x)) + "px";
  };
  addEventListener("pointerdown", (e) => {
    hide();
    if (wideq()) return;
    const f = find(e.target);
    if (!f) return;
    const h = H = { x: e.clientX, y: e.clientY };
    h.t = setTimeout(() => {
      if (H !== h) return;
      eat = 1;
      show(f.k, f.q);
      navigator.vibrate && navigator.vibrate(8);
    }, 380);
  }, true);
  const wideq = () => !!document.querySelector("#app.wide");
  addEventListener("pointermove", (e) => {
    if (H && Math.hypot(e.clientX - H.x, e.clientY - H.y) > 9) {
      clearTimeout(H.t);
      H = null;
      if (eat) {
        hide();
        eat = 0;
      }
    }
  }, true);
  const up = () => {
    if (H) clearTimeout(H.t);
    H = null;
    if (el) {
      kt = setTimeout(hide, 3200);
      setTimeout(() => {
        eat = 0;
      }, 60);
    }
  };
  addEventListener("pointerup", up, true);
  addEventListener("pointercancel", up, true);
  addEventListener("click", (e) => {
    if (eat) {
      eat = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  addEventListener("contextmenu", (e) => {
    if (find(e.target)) e.preventDefault();
  }, true);
  document.addEventListener("scroll", hide, true);
  const q0 = A.qn9;
  A.qn9 = (...x) => {
    const r = q0(...x);
    if (!wideq() && !S.tp7 && K9.M.q === 3) setTimeout(() => {
      const b = document.querySelector(".w7e .k5w7 .c-h small") || document.querySelector(".w7e .k5w7 .c-e small"), k = b && (AL[b.textContent] || b.textContent);
      if (b && T[k]) {
        S.tp7 = 1;
        save();
        show(k, b.closest("button"), 1);
        kt = setTimeout(hide, 5200);
      }
    }, 500);
    return r;
  };
  Object.assign(WK7, { tips: T, show, hide, find, tmore: (t, al) => { Object.assign(T, t); for (const k in t) delete AL[k]; Object.assign(AL, al || {}); K0 = null; }, tal: AL, tkeep: (ms) => { clearTimeout(kt); kt = setTimeout(hide, ms); }, tp1: (x) => {
    const k = x.lg || x.g === "l" ? (() => {
      try {
        const p = T9.on9();
        return { b: "빌드업", r: "페이스", s: "페이스 3회" }[p && x.wk != null && PG5.pw(p, x.wk).lk] || "롱런";
      } catch {
        return "롱런";
      }
    })() : x.g === "w" && x.run >= 30 ? "이지런" : G5[x.g];
    return T[k] ? `<p class="k5ds">${T[k][0]}<small>${T[k][1]}</small></p>` : "";
  } });
})();
addEventListener("click", (e) => {
  const l = e.target.closest && e.target.closest(".pk5l button,.m7 .c5g button");
  if (!l) return;
  setTimeout(() => {
    const b = document.querySelector(".pk5l .pk5b"), v = view && view();
    if (!b || !v || document.querySelector("#app.wide")) return;
    const li = b.closest("li") || b, q = [v, ...v.querySelectorAll("*")].find((e2) => e2.contains(li) && e2 !== li && e2.scrollHeight > e2.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e2).overflowY)), n = document.querySelector("#bar"), t = n && n.getBoundingClientRect().top, lim = (t > 200 ? t : innerHeight) - 14 - (window.AW294 ? AW294.h() : 0);
    if (!q) return;
    const go2 = (s) => {
      const a2 = li.getBoundingClientRect(), h = document.querySelector(".k5t,.t5t"), top = Math.max(S.fs === "big" ? 128 : 118, h ? h.getBoundingClientRect().bottom + 12 : 0), d = a2.bottom - lim > 2 || q.scrollTop > 2 ? a2.top - top : 0;
      if (d > 2) q.scrollBy({ top: d, behavior: s });
    };
    go2("smooth");
    setTimeout(() => {
      if (document.contains(li)) go2("auto");
    }, 460);
  }, 60);
});
(() => {
  const o = A.gs9;
  A.gs9 = (ok) => {
    const pr = T9.on9(), x = (Plan.d[TODAY] || []).find((x2) => x2.k === "run" && !x2.done && !x2.sk && x2.src === "p9"), h = document.querySelector("#hubx h1"), z = !document.querySelector("#app.wide") && pr && x && PG5.sp5(pr, x);
    if (ok === "1" || !z || !h || G9.now9().x.src === "one" || !/이지런/.test(h.textContent)) return o(ok);
    sheet(`<div class="p s9 m7s"><h2 class="h2">오늘 러닝 2회</h2><button class="btn" ${a("gs2")}>아침 ${z[0]}km</button>${((v) => !v || z[0] + z[1] <= v)(WK7.l30 ? WK7.l30(pr, T9.wkN(pr)) : 0) ? `<button class="btn gh" ${a("gs1")}>한 번에 ${z[0] + z[1]}km</button>` : ""}</div>`);
  };
  A.gs1 = () => {
    closeSheet();
    o("1");
  };
  A.gs2 = () => {
    const pr = T9.on9(), x = (Plan.d[TODAY] || []).find((x2) => x2.k === "run" && !x2.done && !x2.sk && x2.src === "p9"), z = PG5.sp5(pr, x), m = x.m, f = z[0] / (z[0] + z[1]);
    closeSheet();
    x.m = Math.round(m * f);
    x.dk = z[0];
    x.hd = 1;
    x.h2 = 1;
    Plan.d[TODAY].push({ ...x, u: x.u + "b", o: void 0, m: m - x.m, dk: z[1], h2: 2, src: "own" });
    save();
    o("1");
  };
})();
