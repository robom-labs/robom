window.TL259 = /* @__PURE__ */ (() => {
  const c5 = (v) => Math.ceil(v / 5 - 0.05) * 5, r5 = (v) => Math.round(v / 5) * 5, cl = (v, a, b) => Math.max(a, Math.min(b, v)), row = (id) => GO222.LS.find((c) => c[2].some((r) => r[0] === id));
  let C = { k: "" };
  const me = () => {
    const pr = T9.on9(), lv = pr && pr.lv ? pr : null, m = T9.me9(), nv = lv ? !!lv.p.nv : !T9.vd9();
    let i = 0, p;
    if (lv) {
      i = T9.wkN(lv);
      p = PG5.pw(lv, i);
      if (!p.nv && PG5.rcw(lv, i)) p = { ...lv.p, km: PG5.bK(lv, i) };
    } else if (nv) p = { nv: 1, run: 1, mn: 20, days: [1, 3, 6], km: 60 };
    else {
      p = { aim: "time", dist: m.dist, goal: m.now, now: m.now, days: [1, 2, 4, 6], long: [6], rt: 0.2, lk: "e", L1: 1, kn: 1 };
      const h = () => p.hard = PG5.recH({ ...p, hard: [] });
      p.km = m.wk || PG5.recK(p);
      h();
      p.km = cl(p.km, PG5.minK(p), PG5.maxK(p));
      h();
    }
    const W = lv ? T9.its(lv, i).filter((z) => z.x.k === "run" && z.x.src === "p9" && !z.x.sk && !z.x.ev && !z.x.race) : [], w = nv ? p.days.length * (p.mn || 20) : p.km, k = [nv, p.dist, p.goal, p.r || 0, w, p.days, p.hard, p.long, p.rt, p.lk, p.run, i, TODAY, W.map((z) => [z.k, z.x.g, z.x.m, z.x.i, z.x.done])].join("|");
    if (C.k === k) return C;
    C = { k, p, pr: lv, i, nv, W, K: w, u: [nv ? 1 : 0, p.dist, p.goal || 0].join("|"), M: {} };
    C.E = star("e").m;
    C.L = nv ? C.E + 5 : star("l").m;
    return C;
  }, star = (g) => {
    const { p, W, i, nv } = C;
    if (nv) return g === "e" || g === "w" ? { m: ((z2) => z2 ? z2.x.m : p.mn || 20)(W.find((z2) => z2.k === TODAY) || W.find((z2) => !z2.x.done)), run: p.run || 1 } : { m: { l: (C.E || 20) + 5 }[g] || 20 };
    if (g === "w") return { m: Math.min(60, r5(C.E)), run: ((z2) => z2 < 360 ? 5 : z2 < 420 ? 3 : 2)(rp5(10, vk5())) };
    const L2 = W.filter((z2) => z2.x.g === g && (g !== "e" || !z2.x.lg)), z = L2.find((z2) => z2.k === TODAY && !z2.x.done) || L2.find((z2) => z2.k >= TODAY && !z2.x.done) || L2.filter((z2) => z2.x.done).pop();
    if (z) return { m: z.x.m, i: z.x.i };
    const q = { ...p, ev: void 0, al: void 0 };
    let d = null;
    ["fz", "hm", "hi", "mm", "fn"].forEach((n) => delete q[n]);
    if (g !== "e" && g !== "l") {
      if (!q.hard || !q.hard.length) q.hard = PG5.recH({ ...q, rt: 0.2, hn: 1, hard: [] });
      d = q.hard[0];
      q.ht = { ...q.ht || {}, [d]: g };
    }
    const R = PG5.gen(q, i, PG5.lim(q, q.km)).R.filter((x2) => !x2.ev), A = d != null ? R.filter((x2) => x2.d === d) : g === "l" ? R.filter((x2) => x2.lg) : R.filter((x2) => x2.g === "e" && !x2.lg).sort((a, b) => a.m - b.m), x = A[A.length >> 1];
    return x ? { m: x.m, i: x.i } : { m: g === "e" ? 30 : g === "l" ? 45 : 35 };
  }, cap = (t, n, c) => {
    const { K, nv, p } = C;
    if (nv) return { t: 10, f: 6, s: 4, m: 10, h: 10 }[t];
    const s = cl((p.rt == null ? 0.2 : p.rt) / 0.2, 0.6, 2.2), pm = p5(n, c) / 60, km = { t: Math.min(0.1 * K * s, 16), f: Math.min(0.08 * K * s, 10), s: Math.min(0.05 * K * s, 8), m: Math.min(0.16 * K * s, 26), h: Math.min(0.13 * K * s, 16) }[t], v = km * pm;
    return t === "t" ? cl(v, 10, 40) : t === "m" ? cl(v, 15, 110) : t === "h" ? cl(v, 12, 60) : Math.max(v, 6);
  }, hN = () => C.nv ? 4 : cl(Math.round(C.K / 8), 6, 12), sN = () => C.nv ? 4 : cl(Math.round(C.K / 10) + 2, 4, 8), SET = { "크루즈 인터벌": ["t", 2, 8], "노르웨이식 역치": ["t", 3, 12], "오버언더 인터벌": ["t", 3, 12], "6분 템포 반복": ["t", 2, 7], "10분 템포 반복": ["t", 2, 4], "15분 템포 반복": ["t", 2, 3], "2km 숨차게 반복": ["t", 2, 6], "3km 숨차게 반복": ["t", 2, 4], "번갈아 달리기": ["t", 2, 8], "풀코스 번갈아": ["m", 2, 12], "200m 반복": ["s", 4, 20], "300m 반복": ["s", 4, 20], "400m 반복": ["f", 4, 20], "500m 반복": ["f", 3, 16], "600m 반복": ["f", 3, 15], "800m 반복": ["f", 3, 12], "1200m 반복": ["f", 2, 8], "1600m 반복": ["f", 2, 6], "2km 반복": ["f", 2, 5], "야소 800": ["f", 3, 10], "VO2max 인터벌": ["f", 3, 8], "1분 반복": ["f", 4, 20], "2분 반복": ["f", 3, 12], "4분 반복": ["f", 2, 6], "5분 반복": ["f", 2, 6], "30-30 인터벌": ["f", 8, 30], "45-15 인터벌": ["f", 6, 30], "15-15 인터벌": ["f", 12, 40], "피라미드 인터벌": ["f", 1, 2], "사다리 인터벌": ["f", 1, 2], "5-4-3-2-1": ["f", 1, 1], "내림 인터벌": ["f", 1, 1], "200과 400 섞기": ["f", 2, 8], "400과 800 섞기": ["f", 2, 6], "파틀렉": ["f", 4, 14], "모나 파틀렉": ["f", 1, 1], "직선 빠르게 곡선 천천히": ["s", 6, 30], "트랙과 길 섞기": ["f", 1, 4], "빠른 400 이어 달리기": ["f", 3, 15], "타바타 런": ["s", 1, 2] }, CNT = { "스트라이드": () => sN(), "100m 질주": () => sN() + 2, "언덕 스프린트": () => sN(), "언덕 8초 질주": () => sN(), "30초 언덕": () => r1(hN() * 1.2), "3분 언덕": () => r1(hN() * 0.45), "언덕 파틀렉": () => r1(hN() * 0.7), "이어 오르내리기": () => r1(hN() * 0.7), "내리막 연습": () => hN(), "언덕 뒤 평지 질주": () => r1(hN() * 0.8), "러닝머신 언덕": () => r1(hN() * 0.5), "계단 오르기": () => hN() }, r1 = (v) => Math.max(1, Math.round(v)), ONE = { "역치런": "t", "스테디 스테이트 런": "h", "10km 속도런": "s1", "하프 속도런": "h", "마라톤 페이스런": "m" }, wu = () => C.nv || C.K < 18 ? 10 : C.K >= 80 ? 25 : 15;
  const Qt = () => cap("t", "템포런", "t"), E = () => C.E, L = () => C.L, lsd = () => Math.max(C.L, Math.min(C.L * 1.15, C.p.dist === 42 ? 180 : 150)), TOT = { "회복주": () => cl(E() * 0.5, 20, 45), "존 2 런": () => (E() + L()) / 2, "이지런 끝에 질주": () => E() + 5, "쉐이크아웃 런": () => cl(E() * 0.3, 10, 30), "발걸음 연습런": () => cl(E() * 0.6, 20, 60), "호흡 연습런": () => cl(E() * 0.6, 20, 60), "자세 달리기": () => cl(E() * 0.5, 20, 45), "출퇴근런": () => cl(E() * 0.6, 20, 60), "느린 롱런": lsd, "패스트 피니시 롱런": L, "롱런 파틀렉": L, "롱런 끝에 질주": () => L() + 5, "이틀째 롱런": () => L() * 0.75, "물과 젤 연습 롱런": lsd, "언덕 롱런": () => L() * 0.9, "트레일 런": L, "산길 달리기와 걷기": L, "울트라 걷고 달리기": () => L() * 1.5, "빌드업": () => cl(Qt() * 2.2, 20, E()), "프로그레션런": () => cl(Qt() * 4, 20, E()), "네거티브 스플릿 런": () => cl(Qt() * 3, 20, E()), "계단식 템포": () => 15 + Qt() * 1.5, "템포 사이 질주": () => 24 + Qt(), "10-20-30": () => [15, 20, 30, 35][C.nv ? 0 : C.K < 18 ? 1 : C.K < 30 ? 2 : 3] };
  const RW = /^(\*e|\*l|회복주|존 2 런|쉐이크아웃 런|호흡 연습런|출퇴근런|느린 롱런|이틀째 롱런|물과 젤 연습 롱런|패스트 피니시 롱런)$/, rw = (id) => {
    me();
    return C.nv && RW.test(id) ? C.p.run || 1 : 0;
  }, rwd = (id) => {
    const [u, w] = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 5: [5, 1], 10: [10, 2], 15: [15, 2], 20: [20, 2], 25: [25, 5] }[C.p.run] || (C.p.run === 1.5 ? [1, 2] : [C.p.run, 0]);
    return w ? `${u}분 달리기, ${w}분 걷기` : "";
  };
  const calc = (id) => {
    const Z = C.nv;
    if (id[0] === "*") return id === "*k" ? { m: 0 } : star(id[1]);
    const q = RX[id];
    if (!q || q.km) return null;
    n5 = id;
    if (TOT[id]) {
      let v = TOT[id]();
      if (Z && !/울트라/.test(id)) v = Math.min(v, C.L);
      return { m: Math.max(10, r5(v)) };
    }
    if (ONE[id]) {
      const t = ONE[id], M = Math.round(t === "s1" ? cl(cap("f", id, "t") * 1, 10, 40) : cap(t, id, "t"));
      return { m: c5(M + wu()), M };
    }
    if (q.set && (SET[id] || CNT[id])) {
      const U = q.set(), t = U.reduce((a, x) => a + x[1], 0), z = U.at(-1), rest = z[0] === "x" && !/걸어|내려/.test(z[2]) ? z[1] : 0;
      let R;
      if (CNT[id]) R = CNT[id]();
      else {
        const [y, a0, b] = SET[id], a = !Z && C.K < 18 ? Math.min(a0, 2) : a0, H = U.filter((x) => x[0] === "f" || x[0] === "t"), h = H.reduce((s, x) => s + x[1], 0), Q = cap(y, id, H[0][0]);
        R = Math.min(b, Math.round(Q / h));
        if (R < a) R = Math.max(1, R, Math.min(a, Math.floor(Q * (Z ? 1.6 : 1.65) / h + 0.05)));
      }
      let m = c5(R * t - rest + (R * t > 12 ? wu() : 10));
      while (m < R * t + (m < 45 ? 8 : 15)) m += 5;
      return { m, R };
    }
    if (q.one || id === "점점 빠른 5km") {
      const v = q.one ? ((o) => ((d) => d ? k5t(id, o[0], d) : o[1])(L5(o[2])))(q.one()) : (p5(id, "e") - 10) * 5 / 60;
      return { m: c5(v + wu()) };
    }
    return null;
  }, get = (id) => {
    me();
    if (!(id in C.M)) C.M[id] = calc(id);
    return C.M[id];
  }, own = (id) => {
    me();
    const o = (S.ml259 || {})[id];
    return o && o.k === C.u ? o.m : 0;
  }, keep = (id, m) => {
    me();
    const T = S.ml259 = S.ml259 || {};
    for (const k in T) if (T[k].k !== C.u) delete T[k];
    if (m === (get(id) || {}).m) delete T[id];
    else T[id] = { m, k: C.u };
  }, rep = (id, m, t, k) => {
    const g = get(id);
    return g && g.R ? Math.max(1, Math.min(Math.max(k, g.R), g.R + Math.max(0, Math.floor((m - g.m) / t + 1e-6)))) : k;
  }, mid = (id, m, k) => {
    const g = get(id);
    return g && g.M ? Math.min(Math.max(k, g.M), g.M + Math.max(0, m - g.m)) : k;
  }, star9 = (g, m) => {
    const s = get("*" + g), p = C.p;
    if (C.nv) return g === "w" || g === "e" || g === "l" ? { run: p.run || 1 } : {};
    if (g === "w") return { run: s.run };
    if (!"tfhr".includes(g)) return {};
    const o = { dd: p.dist };
    if (m === s.m) {
      if (s.i != null) o.i = s.i;
      return o;
    }
    const z = HDM5(p, g, m);
    if (z.i != null) o.i = z.i;
    return o;
  }, big = (id) => {
    const q = RX[id];
    if (!q) return 0;
    if (q.km) return q.km > 5 ? 1 : 0;
    if (q.one || q.mn) return 1;
    if (q.set && SET[id]) return q.set().some((x) => x[0] !== "x" && x[1] > 3) ? 1 : 0;
    return /^(패스트|롱런 |언덕 롱런|계단식|템포 사이|울트라|점점|프로|네거|빌드)/.test(id) ? 1 : 0;
  }, sort = (L2) => {
    me();
    if (!C.nv) return L2;
    const B = [], F = L2.filter((r) => r[0][0] === "*" || !big(r[0]) || !B.push(r));
    return [...F, ...B];
  };
  return { me, get, own, keep, rep, mid, star9, rw, rwd, sort, nv: () => me().nv, row };
})();
