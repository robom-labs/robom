(() => {
  const MON = [10, 30, 50, 100, 200, 300, 400], TOT = [100, 500, 1e3, 2e3, 5e3, 1e4], FST = [[5, "5K"], [10, "10K"], [21.0975, "하프"], [42.195, "풀코스"]], WKS = [1, 4, 12, 26, 52], GOL = [[5, "5K"], [10, "10K"], [21.0975, "하프"], [42.195, "풀코스"]], fk = (d) => Math.floor(d), c0 = (n) => n.toLocaleString("en-US"), k1 = (n) => n >= 100 ? c0(Math.round(n)) : String(+n.toFixed(1)), hm5 = (s) => {
    const m = Math.round(s / 60), h = m / 60 | 0;
    return h ? `${h}시간 ${m % 60}분` : `${m}분`;
  }, sec = (t) => t.split(":").reduce((q, z) => q * 60 + +z, 0), dk5 = (k) => `${+k.slice(5, 7)}월 ${+k.slice(8)}일`;
  const Y0 = TODAY.slice(0, 4), CNT = [12, 20], YR = [500, 1e3, 2e3, 3e3], TM = [60, 50, 45, 40], HT = [50, 100, 200], WE = [["nd", "새벽 러닝", "오전 4~6시 출발"], ["nn", "밤 러닝", "오후 9시 이후 출발"], ["nr", "우중런", "비 오는 날"], ["ns", "눈길 러닝", "눈 오는 날"], ["nc", "영하 러닝", "0도 아래"], ["nh", "한여름 러닝", "28도 이상"]], CS = [["kr", [5, 10], "강변", "강변 코스"], ["kp", [10], "공원", "공원 코스"], ["kc", [5, 10, 17], "시도", "전국 러닝"]], TG = [["jm", [1, 10, 50], "정모", "정모 참석"], ["jr", [1, 5, 10], "대회", "대회 완주"]];
  // 547: 달리기 하나마다 받는 일간(배번), 한 주의 거리 주간(트랙), 월 메달 셋을 모으는 분기(방패), 열둘을 모으는 연간(트로피)
  const DAY = [[1, "1km"], [3, "3km"], [5, "5km"], [7, "7km"], [10, "10km"], [15, "15km"], [21.0975, "하프"], [30, "30km"], [42.195, "풀코스"]], WKM = [10, 20, 30, 50, 70, 100];
  const B = [...DAY.map(([d, n]) => ["d" + fk(d), "d", d, n, "일간"]), ...WKM.map((n) => ["v" + n, "v", n, n + "km", "주간"]), ...[1, 2, 3, 4].map((n) => ["q" + n, "q", n, n + "분기", "월 메달 3개"]), ["z1", "z", 12, Y0 + "년", "월 메달 12개"], ...MON.map((n) => ["m" + n, "m", n, n + "km", "월간"]), ["h12", "h", 12, "헬스 12회", "월간"], ...CNT.map((n) => ["r" + n, "r", n, "러닝 " + n + "회", "월간"]), ...Array.from({ length: 12 }, (_, i) => ["c" + (i + 1), "c", i + 1, i + 1 + "월 메달", "러닝 10일"]), ...YR.map((n) => ["y" + n, "y", n, c0(n) + "km", "연간"]), ["yd100", "y", 100, "러닝 100일", "연간"], ...TOT.map((n) => ["t" + n, "t", n, c0(n) + "km", "누적"]), ["f0", "f", -1, "첫 러닝", "로봄과 처음"], ["f30", "f", 0, "30분", "연속 달리기"], ...FST.map(([d, n]) => ["f" + fk(d), "f", d, n, "첫 기록"]), ["o1", "o", 1, "월간 목표", "개인 목표"], ...WKS.map((n) => ["w" + n, "w", n, "주간 " + n + "회", "주간 목표 달성"]), ...GOL.map(([d, n]) => ["g" + fk(d), "g", d, n, "목표 기록 달성"]), ...GOL.map(([d, n]) => ["b" + fk(d), "b", d, n, "최고 기록 갱신"]), ...TM.map((n) => ["p" + n, "p", n, "10K " + n + "분", "기록"]), ...WE.map(([k, n, h]) => [k, "n", 1, n, h]), ...CS.flatMap(([k, L, n, h]) => L.map((q) => [k + q, "k", q, n + " " + q + "곳", h])), ...TG.flatMap(([k, L, n, h]) => L.map((q) => [k + q, "j", q, n + " " + q + "회", h])), ...HT.map((n) => ["e" + n, "e", n, "헬스 " + n + "회", "누적"])], BX = Object.fromEntries(B.map((x) => [x[0], x])), GP = [["d", "일간"], ["v", "주간"], ["m", "월간"], ["q", "분기"], ["y", "연간"], ["t", "누적"], ["f", "첫 기록"], ["w", "목표"], ["g", "기록"], ["n", "날씨와 시간"], ["k", "코스"], ["j", "함께"], ["e", "헬스"]], tb = (id) => ({ z: "y", o: "w", h: "m", r: "m", c: "m", b: "g", p: "g" })[BX[id][1]] || BX[id][1];
  const nmf = (id, b = 1) => {
    const [, g, , n, h] = BX[id], w = b ? `<b>${n}</b>` : n;
    return "cnkjpeqz".includes(g) || id === "f0" ? w : g === "b" || g === "g" ? `${w} ${h}` : `${h} ${w}`;
  };
  const grd = (id, Z = MEMO) => Math.max(1, Z && Z.G[id] ? Z.G[id].length : 1), fl5 = (id) => id[0] === "q" ? `${id}_${Math.min(3, grd(id))}` : id[0] === "z" ? `z_${Math.min(3, grd(id))}` : id;
  const img = (id, c = "") => `<img class="${c}" src="img/bd_${fl5(id)}.webp" alt="" draggable="false">`;
  const HM = [], PL5 = [];
  const HIS = [];
  {
    const T = [0, -3, 1, 8, 14, 20, 25, 29, 31, 24, 16, 8, 1], HR = [19, 20, 7, 19, 20, 18, 21, 5];
    HIS.forEach((x, i) => {
      const m = +x.k.slice(5, 7);
      x.hr = HR[i % 8];
      x.tp = T[m] + i % 3 - 1;
      x.wt = i % 37 === 30 ? "비" : "맑음";
    });
    const at = (k, o) => {
      const x = HIS.find((z) => z.k >= k);
      x && Object.assign(x, o);
    };
    at("2026-05-16", { p: "일산호수공원", sd: "경기" });
    at("2026-08-14", { p: "경포해변", sd: "강원" });
    at("2026-04-11", { jm: 1 });
    at("2026-06-13", { jm: 1 });
    at("2026-09-12", { jm: 1 });
    at("2026-10-17", { jm: 1 });
    const r = HIS.find((x) => x.k === "2026-11-08"), N = HIS.filter((x) => x.k.slice(0, 7) === "2026-11" && x !== r).sort((a2, b) => b.km - a2.km);
    if (r) {
      let d = +(10 - r.km).toFixed(1);
      for (const x of N) {
        const c = Math.round(d / N.length * 10) / 10;
        x.s = Math.round(x.s * (x.km - c) / x.km);
        x.km = +(x.km - c).toFixed(1);
      }
      const q = +(114 - 10 - N.reduce((a2, x) => a2 + x.km, 0)).toFixed(1);
      N[0].km = +(N[0].km + q).toFixed(1);
      Object.assign(r, { km: 10, s: 3e3, p: "여의도공원", rc: 1, hr: 9 });
    }
  }
  const DC = {}, RIV = /한강|천$|강변|강$/, PRK = /공원|숲/, PL6 = (x) => (x.p || "").replace(/ (한|두|세) 바퀴$/, "");
  const SG = [0, 30, 50, 70, 80, 100, 100, 60, 80, 100, 130, 110, 120];
  const HK5 = [6, 8, 9, 12, 8, 10, 13, 9, 12, 10, 11], HH = [];
  const GO0 = [];
  const YM = TODAY.slice(0, 7);
  const PR0 = () => typeof T9 === "object" && T9.on9 ? T9.on9() : null, HS5 = () => !PR0() && S.ho7 || null, U5 = () => {
    const p = PR0();
    return p ? p.p.nv ? "분" : "km" : HS5() ? "회" : "km";
  };
  const runs = () => {
    const u = U5(), p = PR0(), w = u === "분" && p.p.run < 30 ? p.p.run : 0, H = {}, own = u === "km";
    for (const k in Plan.d) if (k <= TODAY) {
      for (const x of Plan.d[k]) if (x.k === "str" && x.done && (x.did || x.m) >= 5) H[k] = { k, h: 1, p: x.n, m: (H[k] ? H[k].m : 0) + Math.round(x.did || x.m) };
    }
    return [...own ? HIS : [], ...own ? HH : [], ...RC.map((x, i) => ({ k: iso(recDay(x)), p: x[1], km: x[2], s: sec(x[3]), i, ...x[5] ? { hr: x[5].hr, wt: x[5].wt, tp: x[5].tp, sd: x[5].sd, jm: x[5].jm, rc: x[5].rc } : DC[x[0]], nw: x[5] && x[5].sp ? x[5].nw || 0 : w })).reverse().filter((x) => u !== "회" || RC[x.i][5]), ...Object.values(H)].filter((x) => x.h || (x.km > 0 ? x.s / x.km >= 150 : x.i != null && x.s >= 60)).sort((a2, b) => a2.k < b.k ? -1 : a2.k > b.k ? 1 : (a2.h || 0) - (b.h || 0));
  };
  const sun = (k) => iso(dadd(pd(k), -pd(k).getDay()));
  const PR5 = () => {
    const p = PR0();
    return p && p.lv && window.WK7 ? p : null;
  }, hc = (f) => Object.keys(Plan.d).filter((k) => f(k) && Plan.d[k].some((x) => x.k === "str" && !x.sk)).length, keep = (p, k, f) => {
    const G = p.g5 = p.g5 || {};
    return G[k] == null ? G[k] = Math.round(f()) : G[k];
  };
  const gm5 = (m) => {
    const p = PR5(), h = HS5(), u = U5();
    if (u === "회") return [keep(h, m, () => hc((k) => k.slice(0, 7) === m)), 1, u];
    if (p && (m === YM || u === "분")) return [keep(p, m, () => WK7.mt(p, m)), 1, u];
    return null;
  };
  const gw5 = (w) => {
    const p = PR5(), h = HS5(), u = U5();
    if (u === "회") {
      const e = iso(dadd(pd(w), 6));
      return [keep(h, "w" + w, () => hc((k) => k >= w && k <= e)), 1, u];
    }
    if (p) {
      const i = Math.round((pd(w) - pd(T9.w0(p))) / 6048e5);
      if (i >= 0 && i < p.W.length) return [keep(p, "w" + i, () => WK7.wt(p, i)), 1, u];
    }
    if (u === "분") return null;
    return null;
  };
  for (const n of ["m7x", "m7g", "m7k", "m7a", "m7f", "w7x", "w7v", "lvo"]) if (A[n]) {
    const f = A[n];
    A[n] = (...x) => {
      if (PR5()) {
        gm5(YM);
        gw5(sun(TODAY));
      }
      return f(...x);
    };
  }
  const KG = (id) => ({ p: "g", b: "g", c: "m", r: "m" })[id[0]] || id[0], ORD = "fgpbtyzqjknwomcrhevd", dim = (m) => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), amt = (x, u) => u === "회" ? x.h || 0 : x.h ? 0 : u === "분" ? x.s / 60 : x.km, MIN = { km: [10, 3], 분: [60, 20], 회: [4, 1] };
  const DONE = (x, o) => ({ nd: x.hr >= 4 && x.hr < 6, nn: x.hr >= 21, nr: x.wt === "비", ns: x.wt === "눈", nc: x.tp < 0, nh: x.tp >= 28 })[o] && x.km >= 1;
  const tally = (L, gm, gw, GL = []) => {
    const G = {}, E = {}, YE = {}, PB = {}, BK = [], SP = { kr: /* @__PURE__ */ new Set(), kp: /* @__PURE__ */ new Set(), kc: /* @__PURE__ */ new Set() }, CT = { jm: 0, jr: 0, e: 0 }, WV = {}, M = {}, SH = [], WN = {}, K0 = L.length ? L[0].k : "";
    let tot = 0, wn = 0, gi = 0, W = null;
    const back = (k, u) => {
      const f = iso(dadd(pd(k), -28));
      return L.reduce((a2, x) => a2 + (x.k >= f && x.k < k ? amt(x, u) : 0), 0);
    };
    for (const x of L) {
      const N = [], put = (id, k = x.k) => {
        (G[id] = G[id] || []).push(k);
        E[id] = x;
        N.push(id);
      }, m = x.k.slice(0, 7), w = sun(x.k);
      if (!M[m]) {
        const g = gm(m), u = g && g[2] || "km", b = back(m + "-01", u), t = K0.slice(0, 7) === m ? dim(m) - 13 : 7;
        M[m] = { ds: /* @__PURE__ */ new Set(), km: 0, n: 0, s: 0, h: 0, hm: 0, v: 0, u, L: [], H: [], b: [], base: g && u === "km" ? g[0] : back(m + "-01", "km"), g: g && g[0] >= MIN[u][0] && g[0] >= b / 2 && g[1] <= t ? g[0] : 0 };
      }
      if (!W || W.w !== w) {
        const g = gw(w), u = g && g[2] || "km";
        W = { w, v: 0, s: 0, u, g: g && g[0] >= MIN[u][1] && g[0] >= back(w, u) / 8 && g[1] <= 3 ? g[0] : 0 };
      }
      const o = M[m];
      o.v += amt(x, o.u);
      W.v += amt(x, W.u);
      x.aw = N; // 이 달리기가 받은 것
      if (!x.h) {
        W.s += x.s || 0;
        const q = WV[w] = WV[w] || { km: 0, s: 0, n: 0, L: [], b: 0 }, a3 = q.km;
        q.km += x.km;
        q.s += x.s;
        q.n++;
        q.L.push(x);
        WKM.forEach((z) => {
          if (a3 < z && q.km >= z - 1e-6) {
            put("v" + z);
            q.b = z;
          }
        });
        const d = DAY.filter((z) => x.km >= z[0] - 1e-6).at(-1);
        x.d5 = d ? "d" + fk(d[0]) : 0;
        if (d) put(x.d5);
      }
      const y = YE[x.k.slice(0, 4)] = YE[x.k.slice(0, 4)] || { km: 0, ds: /* @__PURE__ */ new Set() };
      if (x.h) {
        o.h++;
        o.hm += x.m || 0;
        o.H.push(x);
        if (o.h === 12) put("h12");
        CT.e++;
        HT.includes(CT.e) && put("e" + CT.e);
      } else {
        const a2 = o.km, t = tot;
        o.km += x.km;
        o.n++;
        o.s += x.s;
        o.L.push(x);
        tot += x.km;
        while (gi < GL.length && GL[gi].k <= x.k) put("g" + fk(GL[gi].d), GL[gi++].k);
        if (!x.nw && x.s >= 1800 && !G.f30) put("f30");
        FST.forEach(([d]) => {
          if (x.km >= d - 1e-6 && !G["f" + fk(d)]) put("f" + fk(d));
        });
        TOT.forEach((z) => {
          if (t < z && tot >= z - 1e-6) put("t" + z);
        });
        MON.forEach((z) => {
          if (a2 < z && o.km >= z - 1e-6) put("m" + z);
        });
        if (!G.f0) put("f0");
        CNT.includes(o.n) && put("r" + o.n);
        o.ds.add(x.k);
        if (o.ds.size === 10 && !o.c && m.slice(0, 4) === Y0) {
          o.c = 1;
          put("c" + +m.slice(5));
          put("q" + Math.ceil(+m.slice(5) / 3));
          if ([4, 8, 12].includes(CT.c = (CT.c || 0) + 1)) put("z1");
        }
        {
          const a3 = y.km;
          y.km += x.km;
          YR.forEach((z) => {
            if (a3 < z && y.km >= z - 1e-6) put("y" + z);
          });
          y.ds.add(x.k);
          if (y.ds.size === 100 && !y.c) {
            y.c = 1;
            put("yd100");
          }
        }
        for (const [d] of GOL) if (x.km >= d - 1e-6) {
          const k = fk(d), t2 = x.s * d / x.km;
          if (PB[k] && Math.round(t2) < Math.round(PB[k].t)) put("b" + k);
          if (!PB[k] || t2 < PB[k].t) PB[k] = { t: t2, k: x.k };
        }
        if (x.km >= 10 - 1e-6) TM.forEach((z) => {
          if (Math.round(x.s * 10 / x.km) <= z * 60 && !G["p" + z]) put("p" + z);
        });
        for (const [k] of WE) if (!G[k] && DONE(x, k)) put(k);
        {
          const p = PL6(x), r = RIV.test(p), q = [["kr", r && p], ["kp", !r && PRK.test(p) && p], ["kc", x.sd || "서울"]];
          for (const [k, v] of q) if (v && x.km >= 1 && !SP[k].has(v)) {
            SP[k].add(v);
            BX[k + SP[k].size] && put(k + SP[k].size);
          }
        }
        if (x.jm) {
          CT.jm++;
          BX["jm" + CT.jm] && put("jm" + CT.jm);
        }
        if (x.rc) {
          CT.jr++;
          BX["jr" + CT.jr] && put("jr" + CT.jr);
        }
      }
      if (o.g && !o.ok && Math.round(o.v) >= o.g) {
        o.ok = 1;
        put("o1");
      }
      if (W.g && !W.ok && Math.round(W.v) >= W.g) {
        W.ok = 1;
        wn++;
        WKS.includes(wn) && put("w" + wn);
      }
      const S1 = N.filter((id) => !(id[0] === "y" && N.includes("t" + id.slice(1))) && !(id[0] === "r" && G[id].length > 1)).filter((id) => id[0] === "m" ? BX[id][2] >= o.base / 3 : id !== "h12" || !(o.u === "회" && N.includes("o1"))).sort((p, q) => ORD.indexOf(p[0]) - ORD.indexOf(q[0]) || (p[0] === "p" ? BX[p][2] - BX[q][2] : BX[q][2] - BX[p][2])).filter((id, i, Q) => Q.findIndex((z) => KG(z) === KG(id)) === i).slice(0, 2);
      if (S1.length && (WN[w] || 0) < 2) {
        WN[w] = (WN[w] || 0) + 1;
        SH.push({ k: x.k, w, ids: S1 });
      }
    }
    for (; gi < GL.length; gi++) (G["g" + fk(GL[gi].d)] = G["g" + fk(GL[gi].d)] || []).push(GL[gi].k);
    for (const id in G) G[id].forEach((k) => M[k.slice(0, 7)] && M[k.slice(0, 7)].b.push([id, k]));
    return { G, E, M, SH, WV, tot, n: wn, W, L, PB, SP, CT, Y: YE[Y0] || { km: 0, ds: /* @__PURE__ */ new Set() } };
  };
  let KEY = "", MEMO;
  const GL5 = () => [...U5() === "km" ? GO0 : [], ...S.gb5 || []], calc = () => {
    const L = runs(), p = PR0(), e = L.at(-1) || {}, key = [U5(), L.length, e.k, L.reduce((a2, x) => a2 + (x.km || 0) * 7 + (x.m || 0), 0).toFixed(2), (S.gb5 || []).length, p ? p.start + p.p.dist + p.p.run : "", (gm5(YM) || [])[0], (gw5(sun(TODAY)) || [])[0]].join("|");
    if (key === KEY) return MEMO;
    KEY = key;
    return MEMO = now5(tally(L, gm5, gw5, GL5()), TODAY);
  };
  window.ML5km = (m) => {
    const o = calc().M[m];
    return o ? Math.round(o.km) : 0;
  };
  const live5 = (Z, t) => {
    const f = Z.L.length ? Z.L[0].k.slice(0, 7) : t.slice(0, 7), n = t.slice(0, 7);
    return B.filter((x) => {
      if (x[1] !== "c") return 1;
      const m = `${Y0}-${String(x[2]).padStart(2, "0")}`;
      return Z.G[x[0]] || m >= f && m >= n;
    });
  };
  const now5 = (Z, t) => {
    Z.LV = live5(Z, t);
    const w0 = sun(t), f = iso(dadd(pd(t), -28)), R2 = Z.L.filter((x) => x.k > f && x.k <= t), d = R2.length ? Math.max(7, Math.min(28, Math.round((pd(t) - pd(Z.L[0].k)) / 864e5) + 1)) : 28, W = Z.W && Z.W.w === w0 ? Z.W : null;
    Z.t = t;
    {
      const g = W ? null : gw5(w0), u = g ? g[2] : "km";
      Z.wu = W ? W.u : g ? u : mo5(Z).u;
      Z.wv = W ? W.v : 0;
      Z.ws = W ? W.s : 0;
      Z.wg = W ? W.g : g && g[0] >= MIN[u][1] ? g[0] : 0;
    }
    Z.wok = W && W.ok;
    Z.day = {};
    Z.far = {};
    for (const u of ["km", "분", "회"]) {
      Z.day[u] = R2.reduce((a2, x) => a2 + amt(x, u), 0) / d;
      Z.far[u] = Math.max(0, ...R2.map((x) => amt(x, u)));
    }
    Z.day.런 = R2.filter((x) => !x.h).length / d;
    Z.far.런 = 1;
    Z.non = Math.max(0, ...Z.L.map((x) => x.h ? 0 : x.nw || x.s / 60));
    return Z;
  };
  const mo5 = (Z) => {
    const m = Z.t.slice(0, 7), g = Z.M[m] ? 0 : gm5(m) || [0, 1, "km"];
    return Z.M[m] || { ds: /* @__PURE__ */ new Set(), km: 0, n: 0, s: 0, h: 0, hm: 0, v: 0, L: [], H: [], b: [], u: g[2] || "km", g: g[0], base: g[2] === "km" ? g[0] : 0 };
  };
  const wk5v = (Z) => Z.WV[sun(Z.t)] || { km: 0, s: 0, n: 0, L: [], b: 0 }, mx5 = (Z) => Math.max(0, ...Z.L.map((x) => x.km || 0));
  const u5 = (id, Z) => ({ q: "개", z: "개", o: mo5(Z).u, w: Z.wu, h: "회", r: "회", e: "회", c: "일", n: "회", j: "회", k: "곳", b: "분", p: "분", g: "분" })[BX[id][1]] || (id === "f30" ? "분" : id === "yd100" ? "일" : id === "f0" ? "회" : "km"), v5 = (n, u) => (u === "km" ? k1(n) : String(Math.ceil(n - 1e-6))) + u;
  const rem = (id, Z = calc()) => {
    const [, g, n] = BX[id], o = mo5(Z);
    return g === "d" ? n - mx5(Z) : g === "v" ? n - wk5v(Z).km : g === "q" ? 3 - (Z.G[id] || []).length : g === "z" ? 4 - (Z.CT.c || 0) : g === "m" ? n - o.km : g === "h" ? n - o.h : g === "o" ? o.u === "km" && o.v < o.g ? Math.max(1, Math.round(o.g) - Math.round(o.v)) : o.g - o.v : g === "w" ? Z.wg - Z.wv : g === "r" ? n - o.n : g === "c" ? n === +Z.t.slice(5, 7) ? 10 - o.ds.size : 0 : g === "e" ? n - Z.CT.e : id === "yd100" ? n - Z.Y.ds.size : g === "y" ? n - Z.Y.km : g === "k" ? n - Z.SP[id.slice(0, 2)].size : g === "j" ? n - Z.CT[id.slice(0, 2)] : g === "n" || id === "f0" ? Z.G[id] ? 0 : 1 : id === "f30" ? 30 - Z.non : n - Z.tot;
  };
  // 남은 거리는 올린다: 4.99km 를 뛴 사람에게 「0km 남음」이 나오던 것
  const up1 = (n) => Math.ceil(n * 10 - 1e-4) / 10, lk1 = (n) => k1(up1(n)) + "km 남음";
  const left = (id, Z = calc()) => {
    const [, g, n] = BX[id], o = mo5(Z);
    if (g === "m") return [o.km / n, lk1(n - o.km)];
    // 더 길게 뛰어서 큰 배지만 받은 사람: 작은 배지는 한 번에 그만큼 뛰면 받는다(-7.1km 남음이 나오던 것)
    if (g === "d") return mx5(Z) >= n ? [0, k1(n) + "km 남음"] : [mx5(Z) / n, lk1(n - mx5(Z))];
    if (g === "v") return [wk5v(Z).km / n, lk1(n - wk5v(Z).km)];
    if (g === "q") {
      const c = (Z.G[id] || []).length, q = Math.ceil(+Z.t.slice(5, 7) / 3);
      return [c / 3, n > q ? "월 메달 3개" : `월 메달 ${c}/3`];
    }
    if (g === "z") return ((c, n) => [c / n, `월 메달 ${c}/${n}`])(Z.CT.c || 0, [4, 8, 12].find((n) => (Z.CT.c || 0) < n) || 12);
    if (g === "h") return [o.h / n, o.h >= n ? "이번 달 채움" : n - o.h + "회 남음"];
    if (g === "o") return o.g ? [o.v / o.g, o.ok ? "이번 달 채움" : v5(Math.max(0.1, o.g - o.v), o.u) + " 남음"] : [0, "목표 없음"];
    if (g === "t") return [Z.tot / n, lk1(n - Z.tot)];
    if (g === "w") return [Z.n / n, n - Z.n + "회 남음"];
    if ("rekj".includes(g) || id === "yd100") {
      const v = n - rem(id, Z);
      return [v / n, n - v + u5(id, Z) + " 남음"];
    }
    if (g === "y") return [Z.Y.km / n, lk1(n - Z.Y.km)];
    if (g === "c") {
      const m = `${Y0}-${String(n).padStart(2, "0")}`, v = Z.M[m] ? Z.M[m].ds.size : 0;
      return [v / 10, m === Z.t.slice(0, 7) ? 10 - v + "일 남음" : m < Z.t.slice(0, 7) ? v + "일 달림" : "러닝 10일"];
    }
    if (g === "n" || id === "f0") return [0, "1회 남음"];
    if (g === "p") {
      const b = Z.PB[10];
      return b ? [n * 60 / b.t * 0.9, mmss(b.t - n * 60) + " 남음"] : [0, "10K 기록 없음"];
    }
    if (g === "b") {
      const b = Z.PB[fk(n)];
      return b ? [0.5, "최고 " + mmss(b.t)] : [0, "기록 없음"];
    }
    if (id === "f30") return [Z.non / 30, `최장 ${Math.floor(Z.non)}분`];
    if (g === "f") {
      const b = Math.max(0, ...Z.L.map((x) => x.km || 0));
      return [b / n, `최장 ${k1(b)}km`];
    }
    const p = goal();
    return [0, p && fk(p.d) === fk(n) ? `${gt(p.g)} 안에` : "목표 없음"];
  };
  const gt = (s) => s % 60 || s >= 3600 ? mmss(s) : s / 60 + "분", goal = () => {
    const L = (S.p9 && S.p9.L || []).filter((x2) => x2.st === "on" && x2.p && x2.p.goal), x = L[0];
    return x ? { d: (FST.find((z) => fk(z[0]) === fk(x.p.dist)) || [x.p.dist])[0], g: x.p.goal } : null;
  };
  const near = (Z = calc()) => {
    const o = mo5(Z), t = pd(Z.t), d = dim(Z.t.slice(0, 7)) - t.getDate() + 1, q = 7 - t.getDay(), cap = { km: 5, 분: 40, 회: 1, 런: 1 }, lo = { km: 3, 분: 20, 회: 1, 런: 1 }, can = (n, u) => Math.max(Math.min(cap[u], Z.far[u] || lo[u]), Z.day[u] * n * 1.2), C = [], add = (id, n) => {
      const u = "rc".includes(id[0]) || id === "yd100" ? "런" : u5(id, Z), v = rem(id, Z);
      v > 0 && v <= can(n, u) && C.push([id, v / (Z.day[u] || lo[u] / 3)]);
    }, run = o.u !== "회", m = run && MON.find((n) => n > o.km && n >= o.base / 3), T = TOT.find((n) => n > Z.tot), W = WKS.find((n) => n > Z.n);
    o.g && !o.ok && add("o1", d);
    m && add("m" + m, d);
    o.h < 12 && add("h12", d);
    W === Z.n + 1 && Z.wg && !Z.wok && add("w" + W, q);
    run && T && add("t" + T, d);
    if (run) {
      const r = CNT.find((n) => n > o.n), y = YR.find((n) => n > Z.Y.km);
      r && add("r" + r, d);
      o.ds.size < 10 && add("c" + +Z.t.slice(5, 7), d);
      y && add("y" + y, d);
      Z.Y.ds.size < 100 && add("yd100", d);
    }
    {
      const e = HT.find((n) => n > Z.CT.e);
      e && Z.CT.e && add("e" + e, d);
    }
    if (run && !(Z.tot > 0) && !Z.G.f0 && BX.f0) return "f0"; // 아직 한 번도 안 뛴 사람은 「첫 러닝」부터
    return C.length ? C.sort((a2, b) => a2[1] - b[1])[0][0] : !run ? W ? "w" + W : "h12" : o.u === "분" && !Z.G.f30 ? "f30" : T ? "t" + T : m ? "m" + m : "t10000";
  };
  const lft = (id, Z) => id[0] === "w" && (BX[id][2] - Z.n > 1 || Z.wok || !(rem(id, Z) > 0)) ? BX[id][2] - Z.n + "회" : (id[0] === "w" && Z.wu === "회" ? "헬스 " : "") + v5(u5(id, Z) === "km" ? up1(rem(id, Z)) : rem(id, Z), u5(id, Z));
  const say = (id, Z) => {
    const o = mo5(Z), p = PR5(), c = p && Math.round(WK7.mt(p, YM));
    return id[0] === "o" ? `${c && c !== o.g ? "처음 정한" : +YM.slice(5) + "월 목표"} <b>${o.g}${o.u}</b>` : id[0] === "w" ? `주간 목표 <b>${BX[id][2]}회</b>` : nmf(id);
  };
  // 거리를 못 잰 달리기만 있으면 km 대신 시간으로 보인다
  const tm5 = (o) => o.u === "km" && !(o.km >= 0.05) && o.s > 0, uv5 = (o) => tm5(o) ? [Math.max(1, Math.round(o.s / 60)), "분"] : [o.u === "km" ? k1(o.km) : Math.round(o.v), o.u];
  const got = (Z = calc()) => Z.LV.filter((x) => Z.G[x[0]]).length, all = (Z = calc()) => Z.LV.length;
  const sky = (c = "") => `<div class="m5s ${c}" aria-hidden="true"><i class="m5st"></i><i class="m5gl"></i><img class="m5r b" src="img/pk21.webp" alt=""><img class="m5r" src="img/pk10.webp" alt=""><i class="m5g"></i></div>`;
  const cntg = () => `<b>${got()}</b><i>/</i>${all()}`, medal = (id, p, c = "") => `<span class="m5d ${c} ${p >= 1 ? "ok" : ""}" style="--p:${Math.round((1 - Math.min(p >= 1 ? 1 : 0.93, Math.max(0, p))) * 88 + 6)}%">${p < 1 ? img(id, "dm") : ""}${img(id, "lt")}<i style="-webkit-mask-image:url(img/bd_${fl5(id)}.webp);mask-image:url(img/bd_${fl5(id)}.webp)"></i>${p >= 1 ? "" : lk5}</span>`;
  const top5 = (r = "", t = "") => `<div class="m5t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span>${t}</span>${r}</div>`;
  const ML = { m: YM }, yms = (y) => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, "0")}`), mv = (n) => {
    const Z = calc(), K = Object.keys(Z.M).concat(YM).sort(), d = new Date(+ML.m.slice(0, 4), +ML.m.slice(5) - 1 + n, 1), k = iso(d).slice(0, 7);
    return k >= K[0] && k <= YM ? k : null;
  };
  R.mile = () => {
    const Z = calc(), m = ML.m, o = Z.M[m] || { ...mo5(Z), km: 0, n: 0, s: 0, h: 0, hm: 0, v: 0, H: [], b: [] }, now = m === YM, uu = o.u, vv = (q) => q.u === "km" ? q.km : q.v, rk = ["f", "g", "p", "t", "y", "m", "o", "k", "j", "n", "b", "c", "r", "h", "e", "w"], bs = o.b.slice().sort((x, y) => BX[x[0]][1] === BX[y[0]][1] ? BX[y[0]][2] - BX[x[0]][2] : rk.indexOf(BX[x[0]][1]) - rk.indexOf(BX[y[0]][1])).filter((x, i, L2) => !L2.slice(0, i).some((y) => BX[y[0]][1] === BX[x[0]][1]));
    {
      const i = bs.findIndex((x) => x[0][0] === "c");
      i > 1 && bs.splice(1, 0, bs.splice(i, 1)[0]);
    }
    const nx = near(Z), h = now ? nx : bs[0] && bs[0][0], Y = m.slice(0, 4), yk = yms(Y).reduce((s, k) => s + (Z.M[k] ? vv(Z.M[k]) : 0), 0), ys5 = yms(Y).reduce((s, k) => s + (Z.M[k] ? Z.M[k].s : 0), 0), L = BX[h], sm = now ? "" : bs.slice(1, 3).map(([id], i) => `<button class="m5sm s${i}" aria-label="${nmf(id, 0)}" ${a("go", "bdg1", JSON.stringify({ id }))}>${medal(id, 1)}</button>`).join("");
    return `<section class="ml5 mile" data-sw="mv5">${sky()}${top5(`<button class="m5l" ${a("go", "bdgs")}>배지 ${cntg()}</button>`)}
<div class="m5h"><h2>${+m.slice(5)}월</h2><button class="ib" aria-label="지난달" ${mv(-1) ? a("mv5", -1) : "disabled"}>${ic("back", 22)}</button><button class="m5n" ${now ? "disabled" : a("mm5", YM)}>${now ? "이번 달" : `${+YM.slice(5)}월로`}</button><button class="ib" aria-label="다음 달" ${mv(1) ? a("mv5", 1) : "disabled"}>${ic("right", 22)}</button></div>
<h1 class="m5k">${tm5(o) ? uv5(o)[0] : k1(uu === "km" ? o.km : Math.round(o.v))}<small>${uv5(o)[1]}</small></h1>
<button class="m5i" aria-label="러닝 기록 보기" ${o.n || o.H.length ? a("rn5") : "disabled"}>${uu === "회" ? `<span>${hm5(o.hm * 60)}</span>` : `<span>${o.n}회</span>${tm5(o) ? "" : `<span>${uu === "분" ? k1(o.km) + "km" : hm5(o.s)}</span>`}`}${now ? `<span class="y">이번 주 ${uu === "km" && !(Z.wv >= 0.5) && Z.ws > 0 ? Math.round(Z.ws / 60) + "분" : Math.round(Z.wv) + uu}</span>` : ""}${ic("right", 16)}</button>
<div class="m5c">${h ? `<button class="m5b" aria-label="${nmf(h, 0)} 배지" ${a("go", "bdg1", JSON.stringify({ id: h }))}>${medal(h, now ? left(h, Z)[0] : 1)}</button>${sm}` : '<b class="m5q">가볍게 달린 달</b>'}</div>
<p class="m5w">${now ? `${say(h, Z)}까지 <b class="y">${lft(h, Z)}</b>` : h ? `<i>${ic("check", 18)}</i>${dk5(bs[0][1])}, ${L[1] === "o" ? `월간 목표 <b>${o.g}${uu}</b>` : nmf(h)}` : "&nbsp;"}</p>
<div class="m5y"><p><b>${Y}년</b><span>${uu === "분" ? hm5(yk * 60) : uu === "km" && !(yk >= 0.05) && ys5 > 0 ? hm5(ys5) : k1(yk) + uu}</span></p><div>${yms(Y).map((k) => {
      const q = Z.M[k], t = q && q.b.filter((x) => x[0][0] === "m").map((x) => BX[x[0]][2]).sort((x, y) => y - x)[0], h2 = q && q.u === "회" && q.b.some((x) => x[0] === "h12");
      return `<button class="${k === m ? "on" : ""} ${k === YM ? "td" : ""}" aria-pressed="${k === m}" aria-label="${+k.slice(5)}월 ${q ? (tm5(q) ? uv5(q).join("") : k1(Math.round(vv(q))) + q.u) + (q.ok ? ", 목표 채움" : "") : "기록 없음"}" ${q || k === YM ? a("mm5", k) : "disabled"}><small>${+k.slice(5)}월</small>${h2 ? img("h12") : t ? img("m" + t) : "<i></i>"}<b class="${q && q.ok ? "gk" : ""}">${q ? tm5(q) ? uv5(q).join("") : Math.round(vv(q)) : 0}${q && q.ok ? ic("check", 12) : ""}</b></button>`;
    }).join("")}</div></div></section>`;
  };
  const turn = (f, d) => {
    f();
    re();
    const e = $(".ml5");
    e && e.classList.add(d > 0 ? "fr" : "fl");
  };
  A.mv5 = (n) => {
    const k = mv(+n);
    k && turn(() => ML.m = k, +n);
  };
  A.mm5 = (k) => {
    const d = k > ML.m ? 1 : -1;
    k !== ML.m && turn(() => ML.m = k, d);
  };
  const old5 = (x) => !document.querySelector("#app.wide") && x.i == null && !x.h && x.km > 0 && x.s > 0;
  A.rh5 = (k, km) => {
    const x = calc().L.find((z) => z.k === k && !z.h && String(z.km) === String(km));
    if (!x) return;
    const p = x.s / x.km, r = [+k.slice(8), x.p, +k1(x.km), mmss(x.s), 1];
    r.k7 = k;
    r[5] = { sp: Array.from({ length: Math.floor(x.km) }, (_, j) => p * (1 + 0.03 * Math.sin(j * 1.7 + r[0]) + 0.015 * Math.cos(j * 2.9))) };
    RC["h" + k] = r;
    go("recd", { i: "h" + k });
  };
  A.rn5 = () => {
    const o = calc().M[ML.m], hh = o.u === "회";
    sheet(`<div class="p"><h2 class="h2">${+ML.m.slice(5)}월 ${uv5(o).join("")}</h2><div class="m5rl">${(hh ? o.H : o.L).slice().reverse().map((x) => `<${x.i != null ? `button ${a("go", "recd", JSON.stringify({ i: x.i }))}` : old5(x) ? `button ${a("rh5", x.k, x.km)}` : "div"} class="m5rr"><span>${+x.k.slice(8)}일 ${WD[pd(x.k).getDay()]}</span><b class="f1 el">${x.p}</b><em>${hh ? x.m : o.u === "분" || !(x.km > 0) ? Math.round(x.s / 60) : k1(x.km)}<small>${o.u === "km" && x.km > 0 ? "km" : "분"}</small></em>${x.i != null || old5(x) ? ic("right", 16) : ""}</${x.i != null || old5(x) ? "button" : "div"}>`).join("")}</div></div>`);
  };
  const BG = { t: "m", x: 0, y: {} }, LS5 = (t, Z = calc()) => {
    const L = Z.LV.filter((x) => tb(x[0]) === t).map((x) => x[0]);
    return [...L.filter((k) => Z.G[k]), ...L.filter((k) => !Z.G[k])];
  }, gn5 = (t, Z = calc()) => {
    const L = LS5(t, Z);
    return [L.filter((k) => Z.G[k]).length, L.length];
  };
  A.bt5 = (t) => {
    if (t === BG.t) return;
    const i = GP.findIndex((x) => x[0] === BG.t), j = GP.findIndex((x) => x[0] === t);
    BG.y[t] = 0;
    turn(() => BG.t = t, j - i);
  };
  A.bs5 = (n) => {
    const g = GP[GP.findIndex((x) => x[0] === BG.t) + +n];
    g && A.bt5(g[0]);
  };
  const lk5 = '<svg class="d3k" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
  R.bdgs = () => {
    const Z = calc(), L = LS5(BG.t, Z), [g, n] = gn5(BG.t, Z);
    return `<section class="ml5 bdgs n${n > 6 ? "x" : n}" data-sw="bs5">${sky("lo")}${top5("", '<b class="m5tn">배지</b>')}
<h1 class="m5tt" aria-label="배지 ${all()}개 중 ${got()}개">${cntg()}</h1>
<p class="m5gn"><b>${GP.find((x) => x[0] === BG.t)[1]}</b><span>${g} / ${n}</span></p>
<div class="m5v" ${n > 6 && !document.querySelector("#app.wide") ? 'data-rest="button"' : ""}>${L.map((id) => {
      const G = Z.G[id], nm = (BX[id][1] === "b" ? "최고 " : BX[id][1] === "g" ? "목표 " : "") + BX[id][3];
      return `<button class="${G ? "" : "no"}" aria-label="${nmf(id, 0)}, ${G ? "받음" : "아직"}" ${a("go", "bdg1", JSON.stringify({ id }))}>${img(id)}<b>${nm}</b><small>${G ? "dvmohrbg".includes(BX[id][1]) && G.length > 1 && (document.querySelector("#app.wide") || !/회$/.test(nm)) ? G.length + "회" : dk5(G.at(-1)) : left(id, Z)[1]}</small>${G ? "" : lk5}</button>`;
    }).join("")}</div>
<div class="m5tw"><div class="m5a" role="tablist">${GP.map(([k, n2]) => `<button role="tab" class="${k === BG.t ? "on" : ""}" aria-selected="${k === BG.t}" ${a("bt5", k)}>${n2}</button>`).join("")}</div>${[["이전", "M15 6l-6 6 6 6"], ["다음", "M9 6l6 6-6 6"]].map(([n2, d], i) => `<button class="m5tq q${i}" aria-label="${n2} 갈래" hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}</div></section>`;
  };
  // 갈래 줄(564): 한 쪽에 여섯 칸이 딱 들어가고, 더 있으면 화살표. 쪽 단위로 멈춰서 반쯤 잘린 글자가 없다
  const tabs5 = (h) => {
    const W = h.clientWidth, Q = [...h.parentElement.querySelectorAll(".m5tq")], B = [...h.children];
    if (document.querySelector("#app.wide")) {
      for (const b of B) b.removeAttribute("style"), b.classList.remove("p0");
      for (const q of Q) q.hidden = true;
      h.classList.remove("pg");
      return null;
    }
    if (!W) return null;
    const r = document.createRange(), tw = B.map((b) => (r.selectNodeContents(b), Math.ceil(r.getBoundingClientRect().width))), AR = 38, L0 = 8, P = [];
    for (let i = 0; i < B.length; ) {
      // 첫 쪽은 여섯 칸을 똑같이, 다음 쪽부터는 글 길이대로 들어가는 만큼
      const l = i ? AR : L0, fit = (n, v) => i ? tw.slice(i, i + n).reduce((s, x) => s + Math.max(46, x + 20), 0) <= v : Math.max(...tw.slice(0, n)) + 8 <= v / n;
      let n = B.length - i;
      if (i || n > 6) { if (!fit(n, W - l - L0)) for (n = Math.min(n, 6); n > 1 && !fit(n, W - l - AR); ) n--; }
      P.push([i, n, l, i + n < B.length ? W - l - AR : W - l - L0]);
      i += n;
    }
    P.forEach(([i, n, l, v], k) => {
      const nat = tw.slice(i, i + n).map((x) => Math.max(46, x + 20)), ex = Math.min(16, (v - nat.reduce((s, x) => s + x, 0)) / n), last = k === P.length - 1;
      let used = l;
      for (let j = 0; j < n; j++) {
        const b = B[i + j], w = k ? nat[j] + ex : v / n;
        b.classList.toggle("p0", !j);
        b.style.cssText = `flex:0 0 ${w.toFixed(2)}px;padding:0;margin-left:${j ? 0 : l}px;scroll-margin-left:${j ? 0 : l}px`;
        used += w;
        if (j === n - 1 && !last) b.style.marginRight = (W - used).toFixed(2) + "px";
      }
      if (last) h.style.setProperty("--tl", Math.max(0, W - used).toFixed(2) + "px");
    });
    h.classList.add("pg");
    const at = () => Math.max(0, Math.min(P.length - 1, Math.round(h.scrollLeft / W))), ar = () => { const k = at(); Q[0].hidden = !k; Q[1].hidden = k >= P.length - 1; };
    Q.forEach((q, i) => q.onclick = () => h.scrollTo({ left: (at() + (i ? 1 : -1)) * W, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
    return { ar, to: (b) => { h.scrollLeft = P.findIndex(([i, n]) => B.indexOf(b) < i + n) * W; ar(); } };
  };
  Mn.bdgs = (v) => {
    const h = $(".m5a", v), g = $(".m5v", v), o = h && $(".on", h);
    if (!h) return;
    g.scrollTop = BG.y[BG.t] || 0;
    const pg = tabs5(h);
    if (pg) {
      pg.to(o);
      h.onscroll = pg.ar;
      g.onscroll = () => BG.y[BG.t] = g.scrollTop;
      return;
    }
    h.scrollLeft = BG.x;
    const l = o.offsetLeft, r = l + o.offsetWidth, W = h.clientWidth;
    if (l < h.scrollLeft + 24) h.scrollLeft = l - 56;
    else if (r > h.scrollLeft + W - 24) h.scrollLeft = r - W + 56;
    BG.x = h.scrollLeft;
    h.onscroll = () => BG.x = h.scrollLeft;
    g.onscroll = () => BG.y[BG.t] = g.scrollTop;
  };
  {
    const fit = () => document.querySelector("#view .bdgs .m5tw") && Mn.bdgs(document.querySelector("#view"));
    addEventListener("resize", fit);
    document.fonts && document.fonts.ready.then(fit);
  }
  const RKV = ["t5000", "t2000", "g42", "f42", "y2000", "t1000", "p40", "p45", "g21", "f21", "p50", "jr1", "g10", "w26", "m200", "w12", "t500", "m100", "f10", "c12", "f5", "f0"], top3 = () => {
    const Z = calc(), L = (S.bt3 || []).filter((k) => BX[k] && Z.G[k]);
    if (S.bt3) return L.slice(0, 3);
    const K = Object.keys(Z.G);
    return [...RKV.filter((k) => Z.G[k]), ...K.filter((k) => !RKV.includes(k))].filter((k, i, Q) => Q.findIndex((z) => tb(z) === tb(k)) === i).slice(0, 3);
  };
  const R3 = { i: 0, y: 0 }, pk3 = () => {
    const Z = calc(), T = top3(), L = GP.flatMap(([t]) => LS5(t, Z)).filter((k) => Z.G[k]);
    return `<div class="p m5r3"><h2 class="h2">대표 배지</h2><div class="m5s3">${[0, 1, 2].map((i) => `<button class="${i === R3.i ? "on" : ""}" aria-pressed="${i === R3.i}" aria-label="${i + 1}번 자리${T[i] ? ", " + nmf(T[i], 0) : ""}" ${a("b3i", i)}>${T[i] ? img(T[i]) : "<i></i>"}</button>`).join("")}</div><div class="m5g3">${L.map((k) => `<button class="${T.includes(k) ? "on" : ""}" aria-pressed="${T.includes(k)}" aria-label="${nmf(k, 0)}" ${a("b3p", k)}>${img(k)}<em>${ic("check", 14)}</em></button>`).join("")}</div></div>`;
  }, rp3 = () => {
    const g = $("#layer .m5g3"), y = g ? g.scrollTop : 0;
    const p = $("#layer .m5r3");
    if (!p) return;
    const d = document.createElement("div");
    d.innerHTML = pk3();
    const q = d.firstElementChild;
    $(".m5s3", p).replaceWith($(".m5s3", q));
    $(".m5g3", p).replaceWith($(".m5g3", q));
    $(".m5g3", p).scrollTop = y;
    const c = cur();
    if (c && ["me", "bdg1"].includes(c.n)) re();
  };
  A.bt3 = () => {
    R3.i = Math.min(2, top3().length);
    R3.i = R3.i > 2 ? 0 : top3().length >= 3 ? 0 : R3.i;
    sheet(pk3());
  };
  A.b3i = (i) => {
    R3.i = +i;
    rp3();
  };
  A.b3p = (k) => {
    const T = top3(), j = T.indexOf(k);
    if (j >= 0) {
      R3.i = j;
    } else {
      const i = Math.min(R3.i, T.length);
      T[i] = k;
      S.bt3 = T;
      save();
      R3.i = (i + 1) % 3;
    }
    rp3();
  };
  A.b3t = (k) => {
    const T = top3(), j = T.indexOf(k);
    if (j >= 0) {
      T.splice(j, 1);
      S.bt3 = T;
      save();
      re();
    } else if (T.length < 3) {
      S.bt3 = [...T, k];
      save();
      re();
    } else A.bt3();
  };
  const sib = (id, n) => {
    const L = LS5(tb(id));
    const i = L.indexOf(id);
    return i < 0 ? void 0 : L[i + n];
  };
  const rec5 = (id, Z, G) => {
    const [, g, n] = BX[id], x = Z.E[id], m = G.at(-1).slice(0, 7), z = g === "g" && [...GO0, ...S.gb5 || []].filter((x2) => fk(x2.d) === fk(n)).at(-1);
    if (z) return `목표 ${gt(z.g)}, 기록 ${mmss(z.r)}`;
    if (g === "o") return `목표 ${Z.M[m].g}${Z.M[m].u}`;
    if (g === "q") return `월 메달 ${G.length}개`;
    if (g === "z") return `월 메달 ${Z.CT.c}개`;
    if (g === "c") return `러닝 ${Z.M[m].ds.size}일, ${k1(Z.M[m].km)}km`;
    if (g === "b") return `최고 ${mmss(Z.PB[fk(n)].t)}`;
    if (!x) return "&nbsp;";
    if (x.h) return `헬스 ${x.m}분`;
    const e = id[0] === "p" ? `${x.p} <b>${mmss(x.s * 10 / x.km)}</b>` : g === "n" && x.tp != null && "nc nh".includes(id) ? `${x.p} ${k1(x.km)}km, ${x.tp}도` : `${x.p} ${k1(x.km)}km, ${mmss(x.s)}`;
    return e;
  };
  A.bn5 = (n) => {
    const p = cur().p, k = sib(p.id, +n);
    if (k) turn(() => p.id = k, +n);
  };
  R.bdg1 = ({ id }) => {
    const Z = calc(), [, g, n, nm, how] = BX[id], G = Z.G[id], [q, t] = left(id, Z), on = top3().includes(id);
    BG.t = tb(id);
    return `<section class="ml5 bdg1" data-sw="bn5">${sky("lo")}${top5(G ? `<button class="m5l m5rt ${on ? "on" : ""}" aria-pressed="${on}" ${a("b3t", id)}>${ic(on ? "check" : "plus", 18)}${on || document.querySelector("#app.wide") ? "대표 배지" : "대표로 설정"}</button>` : "")}
<div class="m5x"><button class="ib" aria-label="앞 배지" ${sib(id, -1) ? a("bn5", -1) : "disabled"}>${ic("back", 22)}</button><span class="m5tl">${medal(id, G ? 1 : g === "f" && id !== "f30" ? 0 : q)}</span><button class="ib" aria-label="다음 배지" ${sib(id, 1) ? a("bn5", 1) : "disabled"}>${ic("right", 22)}</button></div>
<div class="m5z"><p>${how}</p><h1>${nm}</h1>${G ? `<p class="gt">${ic("check", 20)}${dk5(G.at(-1))}${G.length > 1 && !"qz".includes(g) ? `, 올해 ${G.length}회${document.querySelector("#app.wide") ? "" : " 받음"}` : ""}</p><p>${rec5(id, Z, G)}</p>` : `<p class="lf">${t}</p><p>&nbsp;</p>`}</div>
${G ? `<button class="k5go m5go" ${a("bp5", id)}>${A.rc207 ? "사진 만들기" : "피드에 게시"}</button>` : '<span class="k5go m5go m5no" aria-hidden="true"></span>'}</section>`;
  };
  A.fd5 = (id) => {
    A.post("pic");
    PO.im = `img/bd_${fl5(id)}.webp`;
    PO.t = nmf(id, 0);
    re();
  };
  A.bp5 = (id) => A.rc207 ? A.rc207({ bd: id }) : A.fd5(id);
  const Q5 = [];
  let EX5 = [];
  const pre5 = (k) => ({ d: "일간 ", v: "주간 ", m: "월간 ", t: "누적 ", b: "최고 ", g: "목표 " })[BX[k][1]] || "";
  R.bnew = () => {
    const id = Q5[0];
    if (!id) return "";
    const [, g, n, nm, how] = BX[id];
    return `<section class="ml5 bnew">${sky("lo")}<i class="m5ry"></i><div class="m5t"><button class="ib" aria-label="닫기" ${a("bk5")}>${ic("back", 24)}</button><span></span>${Q5.length > 1 ? `<b class="m5ct">${Q5.length}개</b>` : ""}</div>
<div class="m5x"><span class="m5tl in">${Array.from({ length: 7 }, (_, i) => `<img class="ed" src="img/bd_${fl5(id)}.webp" alt="" style="transform:translateZ(${-i * 2 - 1}px)">`).join("")}${medal(id, 1)}</span></div>
<div class="m5z"><p>${g === "o" ? `${+YM.slice(5)}월` : how}</p><h1>${nm}</h1></div>${EX5.length ? `<div class="m5ex">${EX5.map((k) => `<span>${img(k)}<small>${pre5(k)}${BX[k][3]}</small></span>`).join("")}</div>` : ""}<button class="k5go m5go" ${a("bk5")}>${EX5.length ? `배지 ${EX5.length + 1}개 받기` : "배지 받기"}</button></section>`;
  };
  A.bk5 = () => {
    Q5.shift();
    EX5 = [];
    if (Q5.length) return paint("");
    stack.pop();
    paint("");
  };
  Mn.bnew = () => {
    navigator.vibrate && navigator.vibrate([0, 300, 30]);
  };
  const cnt = () => calc().SH.flatMap((x) => x.ids).reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});
  {
    const f = A.rend;
    A.rend = (...x) => {
      const b = cnt(), r0 = RC[0], v = f(...x);
      if (RC[0] !== r0) won(b);
      return v;
    };
  }
  // 방금 끝난 달리기 하나가 기록에 들어온 뒤에 부른다(사이트의 타이머도 앱의 타이머도). b 는 들어오기 전의 배지 수
  const won = (b, app) => {
    const r = RC[0];
    if (!r) return;
    if (r[5]) {
      const g = goal(), t = sec(r[3]), q = Run.o && Run.o.u && Plan.find(Run.o.u), p = PR0();
      if (g && r[2] >= g.d && t / r[2] >= 150 && t * g.d / r[2] <= g.g) {
        (S.gb5 = S.gb5 || []).push({ d: g.d, g: g.g, r: Math.round(t * g.d / r[2]), k: TODAY });
        save();
      }
      if (!app && q && q[2].g === "w" && p && p.p.nv && (q[2].run || p.p.run) < 30) r[5].nw = q[2].run || p.p.run;
    }
    // 547: 달리기 하나에 받는 화면 하나. 그 달리기로 받은 것을 모두 보인다(갈래마다 가장 큰 것)
    const N = cnt(), x = calc().L.find((z) => z.i === 0), W2 = [.../* @__PURE__ */ new Set([...Object.keys(N).filter((k) => N[k] > (b[k] || 0)), ...x && x.aw || []])].sort((p, q) => ORD.indexOf(p[0]) - ORD.indexOf(q[0]) || BX[q][2] - BX[p][2]).filter((k, i, Q) => Q.findIndex((z) => z[0] === k[0]) === i);
    if (!W2.length) return;
    EX5 = W2.slice(1, 5);
    Q5.splice(0, Q5.length, W2[0]);
    app ? pop5() : show();
  };
  // 앱에서 달리고 돌아온 때: 다른 일을 하는 중이면 끝날 때까지 기다린다
  const pop5 = (n = 0) => {
    const c = cur();
    if (!Q5.length || c && c.n === "bnew") return;
    if (document.querySelector("#layer")?.innerHTML || document.querySelector("#hubx") || c && ["live", "player", "qnext"].includes(c.n)) return n < 60 && setTimeout(() => pop5(n + 1), 1e3);
    stack.push({ n: "bnew", p: {}, full: 1, stay: () => (A.bk5(), true) });
    paint("up");
  };
  const show = () => {
    const c = cur();
    if (Q5.length && c && ["rdone", "qdone", "pdone"].includes(c.n)) {
      stack.push({ n: "bnew", p: {}, full: 1, stay: () => (A.bk5(), true) });
      paint("up");
    }
  };
  let HD = "";
  const str5 = () => {
    const L = runs(), i = L.findLastIndex((x) => x.h && x.k === TODAY);
    if (i < 0 || HD === TODAY + L[i].m) return;
    HD = TODAY + L[i].m;
    const c = (Q) => tally(Q, gm5, gw5, GL5()).SH.flatMap((x) => x.ids.map((k) => k + x.k)), b = c(L.filter((x, j) => j !== i));
    Q5.push(...c(L).filter((k) => !b.includes(k)).map((k) => k.slice(0, -10)).filter((k) => !Q5.includes(k)));
  };
  for (const n of ["rdone", "qdone", "pdone"]) {
    const f = Mn[n];
    Mn[n] = (...x) => {
      f && f(...x);
      str5();
      Q5.length && queueMicrotask(show);
    };
  }
  window.ML5 = { won, snap: cnt, all, gn: gn5, top3, nm: (id) => nmf(id, 0), img: (id) => `img/bd_${fl5(id)}.webp`, GP, LS: LS5, kp: () => {
    if (PR5()) {
      gm5(YM);
      gw5(sun(TODAY));
    }
  }, B, tally, now5, rem, calc, near, left, got, Q: Q5, show: (L) => {
    Q5.splice(0, Q5.length, ...L);
    stack.push({ n: "bnew", p: {}, full: 1, stay: () => (A.bk5(), true) });
    paint("up");
  }, month: (k) => ML.m = k || YM, tab: (t) => {
    BG.t = t;
    BG.y[t] = 0;
  } };
  {
    let D = null;
    document.addEventListener("pointerdown", (e) => {
      const s = e.target.closest && e.target.closest(".ml5");
      if (!s || e.target.closest(".m5a,.m5tw")) return;
      const t = e.target.closest(".m5tl:not(.in)");
      D = { x: e.clientX, y: e.clientY, s, t };
    });
    document.addEventListener("pointermove", (e) => {
      if (!D || !D.t) return;
      const x = Math.max(-32, Math.min(32, (e.clientX - D.x) * 0.35)), y = Math.max(-22, Math.min(22, (e.clientY - D.y) * -0.25));
      D.t.style.setProperty("--ry", x + "deg");
      D.t.style.setProperty("--rx", y + "deg");
      D.t.classList.add("hd");
    });
    const up = (e) => {
      if (!D) return;
      const q = D, dx = e.clientX - q.x, dy = e.clientY - q.y;
      D = null;
      if (q.t) {
        q.t.classList.remove("hd");
        q.t.style.removeProperty("--rx");
        q.t.style.removeProperty("--ry");
      }
      if (e.type === "pointerup" && q.s.dataset.sw && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        const eat = (v) => {
          v.stopPropagation();
          v.preventDefault();
        };
        document.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => document.removeEventListener("click", eat, true), 60);
        A[q.s.dataset.sw](dx < 0 ? 1 : -1);
      }
    };
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  }
  {
    const f = R.me;
    R.me = (p) => {
      let h = f(p);
      if (!h.includes('data-a="go|rec"')) return h;
      const Z = calc(), n = near(Z), x = BX[n], o = mo5(Z), t = `<b class="n">${uv5(o)[0]}</b>${uv5(o)[1]}`;
      return h.replace(/<button data-a="go\|rec"><small>이번 달<\/small>[\s\S]*?<\/button>/, `<button class="m5e" ${a("ml5")}><small>${+YM.slice(5)}월</small><span>${t}</span><em>${x[1] === "o" ? ((c) => c && c !== o.g ? `처음 정한 ${o.g}${o.u}` : document.querySelector("#app.wide") ? "월간 목표" : `${+YM.slice(5)}월 목표 ${o.g}${o.u}`)(PR5() && Math.round(WK7.mt(PR5(), YM))) : x[1] === "w" ? x[2] > 1 ? `주간 목표 ${x[2]}회` : "주간 목표" : x[1] === "h" ? "헬스 12회" : n === "f30" ? "연속 30분 달리기" : nmf(n, 0) + " 배지"}까지 ${lft(n, Z)}</em>${medal(n, left(n, Z)[0])}</button>`).replace(/data-a="go\|rec"/g, a("ml5")).replace(/<div class="p qk9">/, `<div class="m5hm"><button class="m5r1" ${top3().length ? "" : `style="visibility:hidden"`} aria-label="대표 배지 고르기" ${a("bt3")}>${top3().map((k) => img(k)).join("") || ic("plus", 20)}</button><button class="m5r2" ${a("go", "bdgs")}>배지 ${cntg()}${ic("right", 16)}</button></div>$&`);
    };
  }
  A.ml5 = () => {
    ML.m = YM;
    go("mile");
  };
  Object.assign(ML5, { runs, sky, top5, medal, pic: img, cntg, mo5, wk: wk5v, k1, hm5, sun, dk5, DAY, WKM, MON, YR, BX, tb, sy: say, lft, old5, uv5, tm5, GW: B });
})();
