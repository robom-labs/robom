const P9 = (() => {
  const enc = (d, v) => v ? Math.floor(d) + Math.round(v * 100) / 1e5 : d, dvd = (d) => {
    const f = d % 1;
    return f > 0.01 && f < 0.0999 ? Math.round(f * 1e5) / 100 : 0;
  }, KY = (o) => new Proxy(o, { get: (t, k) => k in t || typeof k !== "string" || !dvd(+k) ? t[k] : t[Math.floor(+k)] });
  const DM = KY({ 5: 5e3, 10: 1e4, 21: 21097.5, 42: 42195 }), DK = KY({ 5: "5km", 10: "10km", 21: "21.1km", 42: "42.2km" }), DS = KY({ 21: "하프", 42: "풀코스" });
  const NM = { w: "달리기와 걷기", e: "이지런", l: "롱런", t: "템포런", f: "인터벌", h: "힐", r: "레이스페이스", z: "타임 트라이얼", y: "완주" };
  const LID = { w: "걷뛰기", e: "이지런", l: "롱런", t: "템포런", f: "1km 반복", h: "언덕 반복", r: "레이스페이스", z: "기록 측정", y: "레이스페이스" };
  const hard = (g) => "tfhr".includes(g);
  const v0 = (m, s) => {
    const t = s / 60, v = m / t;
    return (-4.6 + 0.182258 * v + 104e-6 * v * v) / (0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t));
  };
  const tm = (m, vd) => {
    let a = m / 12, b = m / 0.9;
    for (let i = 0; i < 60; i++) {
      const c = (a + b) / 2;
      v0(m, c) > vd ? a = c : b = c;
    }
    return a;
  };
  const pc = (vd, p) => {
    const o = vd * p;
    return 6e4 / ((-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 104e-6 * (o + 4.6))) / (2 * 104e-6));
  };
  const f5 = (x) => Math.floor(x / 5 + 1e-6) * 5, r5 = (x) => Math.round(x / 5) * 5;
  const ms = (s) => {
    s = Math.round(s);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  const hms = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600);
    return h ? h + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0") : ms(s);
  };
  const PZ = { e: [0.74, 0.59], l: [0.74, 0.59], t: [0.88, 0.83], f: [1, 0.955] };
  const w20 = (b) => {
    if (!b || b[1] - b[0] >= 20) return b;
    const c = (b[0] + b[1]) / 2;
    return [c - 10, c + 10];
  }, band = (vd, g, d, mi) => w20(ban0(vd, g, d, mi)), ban0 = (vd, g, d, mi) => {
    if (!vd) return null;
    vd = dvd(d) || vd;
    if (g === "f" && mi && mi < 3 && mi * 60 / pc(vd, 0.98) < 0.9) return mi < 2.3 && mi * 60 / pc(vd, 0.98) < 0.7 ? [pc(vd, 1.07), pc(vd, 1.02)] : [pc(vd, 1.03), pc(vd, 0.985)];
    if (g === "r" || g === "z" || g === "y") {
      if (typeof rp5 !== "undefined" && !document.querySelector("#app.wide")) {
        const p2 = rp5(d, vd);
        return [p2 - 5, p2 + 5];
      }
      const p = tm(DM[d], vd) / DM[d] * 1e3;
      return [p - 4, p + 6];
    }
    const z = PZ[g];
    return z ? [pc(vd, z[0]), pc(vd, z[1])] : null;
  };
  const FEEL = { w: "얘기하면서 달릴 만큼", e: "얘기하면서 달릴 만큼", l: "얘기하면서 달릴 만큼", t: "짧게 대답할 만큼", f: "한두 마디만 할 만큼", h: "힘 있게, 숨차게", r: "대회 날 그대로", z: "힘껏, 고르게", y: "끝까지 고르게" };
  const GA = [[6, 3, 4.5, 2, 3], [8, 4, 6, 2.5, 4], [10, 5, 7.5, 3, 5], [12, 6, 9, 3.5, 6], [14, 7, 10, 4, 6.5], [16, 7.6, 10.8, 4.4, 7], [18, 8.1, 11.4, 4.7, 7.4], [20, 8.5, 11.9, 4.9, 7.7]];
  const gain = (wk, e102, n) => {
    const r = GA.filter((x) => x[0] <= wk).pop() || GA[0], k = Math.max(0, Math.min(1, (e102 / 60 - 40) / 10)), c = n <= 2 ? 2 / 3 : 1;
    return [(r[3] + (r[1] - r[3]) * k) * c / 100, (r[4] + (r[2] - r[4]) * k) * c / 100];
  };
  const e10 = (p) => tm(1e4, v0(DM[p.dist], p.now));
  const zero = (p) => !(p.wk > 0) && p.aim !== "mine";
  const oft = (p, n) => p.dist >= 21 && (p.wk || 0) >= 30 ? { 4: 1.04, 5: 1.08, 6: 1.1 }[n] || 1 : 1;
  const est = (p, wk = p.weeks, n = p.n) => {
    const z = (zero(p) ? 2 / 3 : 1) * oft(p, n), [a, b] = gain(wk, e10(p), n).map((x) => x * z);
    return { lo: p.now * (1 - a), hi: p.now * (1 - b) };
  };
  const lane = (p, wk = p.weeks, n = p.n, goal = p.goal) => {
    const e = est(p, wk, n);
    return goal >= e.lo - 10 ? 0 : goal >= e.hi - 10 ? 1 : 2;
  };
  const tapN = (p) => p.dist === 42 ? 3 : p.dist < 21 && (p.aim === "fin" || p.aim === "race" && !p.rec) ? 1 : 2, ramp = (p) => !!(p.now && !p.est && !novice(p) && (p.aim === "time" || p.aim === "race" && p.rec)), vd0 = (p) => {
    const v = p.now ? v0(DM[p.dist], p.now) : 0, r = p.rd && p.rn ? v0(DM[p.rd], p.rn) : 0;
    return r && Math.abs(r - v) < 0.6 ? r : v;
  };
  const goalT = (p) => {
    const e = est(p).lo;
    return p.goal > e * 1.005 ? p.goal : e;
  }, stp = (p) => {
    const n = p.weeks, t0 = n - tapN(p), L = [];
    for (let i = 4; i < t0; i += 4) L.push([i, i]);
    if (t0 > 0) L.push([t0, t0]);
    if (n - 1 > t0) L.push([n - 1, n]);
    else if (L.length) L[L.length - 1] = [n - 1, n];
    if (zero(p)) return L.filter(([w]) => w >= 8 || w === n - 1).map(([w, q]) => w === n - 1 ? [w, n] : [w, (q - 4) / (n - 4) * n]);
    return L;
  }, sk = (p, i, ok) => {
    const a = vd0(p);
    if (!ramp(p) || i <= 0) return a;
    const n = p.weeks;
    let s = 0, pv = 0;
    for (const [w, q] of stp(p)) {
      if (w > i) break;
      if (!ok || ok(w)) s += q - pv;
      pv = q;
    }
    const e = Math.min(goalT(p), p.now), k = s >= n ? 1 : n < 6 ? s / n : (s / n) ** 0.84;
    return a + (v0(DM[p.dist], e) - a) * k;
  };
  const SST = { 5: 10, 10: 15, 21: 30, 42: 60 };
  const split = (p) => {
    const L = [];
    let now = p.now, i = 0;
    while (i++ < 40) {
      const q = { ...p, now };
      const st = SST[p.dist] || 15, e = Math.ceil(est(q, Math.max(12, p.weeks)).lo / st - 1e-6) * st;
      if (p.goal >= e - 10) {
        const v = L[L.length - 1];
        if (v - p.goal < v * 0.01) L.pop();
        L.push(p.goal);
        break;
      }
      if (e >= now) break;
      L.push(e);
      now = e;
    }
    if (L[L.length - 1] !== p.goal) L.push(p.goal);
    return L;
  };
  const WR = { 1.5: [1, 2, 7], 1: [1, 1, 10], 2: [2, 1, 7], 3: [3, 1, 5], 5: [5, 1, 4], 10: [10, 2, 1, 10], 15: [15, 2, 1, 8], 20: [20, 2, 1, 6], 25: [25, 5, 1], 30: [30, 5, 1] }, wmin = (r) => {
    const [a, b, k, l] = WR[r];
    return k * (a + b) + (l || 0);
  };
  const kmMid = (vd, g) => {
    const b = band(vd, g);
    return (b[0] + b[1]) / 2 / 60;
  };
  const fV = (vd) => {
    const k = kmMid(vd, "f"), sh = (x) => {
      const b = band(vd, "f", 0, k * x);
      return (b[0] + b[1]) / 120 * x;
    };
    return k > 6 ? [[4, 2.5, "4분"], [3, 2, "3분"], [2, 2, "2분"]] : [[k, 2.5, "1km"], [sh(0.8), 2, "800m"], [3, 2, "3분"], [sh(0.4), 1.5, "400m"]];
  };
  function segs(g, m, vd, o = {}) {
    vd = vd && dvd(o.d) || vd;
    const s = seg0(g, m, vd, o);
    if (!s || !m || !"tfhr".includes(g)) return s;
    const d = m - s.tot;
    if (d < 0.25) return s;
    const A = s.end && s.end.length ? s.end : s.L, z = A[A.length - 1], w = s.L[0], p = d > 5 ? Math.floor(d / 2) : 0, G = (x, q) => {
      x.m = Math.round((x.m + q) * 100) / 100;
      x.t = "천천히 " + Math.round(x.m) + "분";
    };
    if (p) G(w, p);
    G(z, d - p);
    s.tot = m;
    return s;
  }
  const half = (n, a, mx) => {
    const w = n * a, f = (k) => {
      const t2 = Math.round(w * k) / k;
      return t2 > mx + 1e-6 ? Math.floor(mx * k + 1e-6) / k : t2;
    }, t = f(2);
    return (Math.abs(t / w - 1) > 0.03 ? f(4) : t) / n;
  };
  function cut(g, q, vd, d, Q) {
    const slow = !vd || vd < 33, L = [], T = (one, cap, R) => {
      const x = Math.floor(Math.min(q, Q || cap, one));
      L.push([1, x, 0, x + "분"]);
      R.forEach(([n, x2]) => {
        if (n * x2 <= Math.min(cap, Q || cap)) L.push([n, x2, x2 > 12 ? 3 : 2, x2 + "분"]);
      });
    };
    if (g === "t") {
      if (d < 21) T(slow ? 15 : 20, (d === 5 ? 30 : 40) - (slow ? 10 : 0), [...slow ? [[2, 8], [2, 10]] : [], [2, 12], [3, 10], [4, 10]]);
      else T(slow ? 15 : 25, slow ? 30 : 40, [...slow ? [[2, 8], [2, 10], [2, 12]] : [], [2, 15], [2, 18], [2, 20]]);
    } else if (d === 42) T(60, 60, []);
    else if (d === 21) T(slow ? 20 : 25, slow ? 30 : 45, [...slow ? [[2, 12]] : [], [2, 15], [2, 20], [3, 15]]);
    else {
      const b = band(vd || 30, "r", d), p = (b[0] + b[1]) / 120, cap = Math.min(d === 5 ? 30 : slow ? 36 : 40, Q ? Q + 2 : 99), ks = d === 5 ? [1, 0.8, 0.4].filter((k) => k * p <= 6 || k === 0.4) : [2, 1].filter((k) => k * p <= 12.5 || k === 1);
      ks.forEach((k) => {
        const a = k * p, rs = d === 5 ? 2 : k > 1 && (vd || 0) < 50 ? 3 : 2;
        for (let n = 2; n <= (k < 0.5 ? 8 : 5); n++) if (n * a <= cap + 0.5) L.push([n, a, rs, k < 1 ? k * 1e3 + "m" : k + "km"]);
      });
    }
    let B = null;
    L.forEach((z) => {
      if (z[0] * z[1] + (z[0] - 1) * z[2] > q + 0.25) return;
      if (!B || z[0] * z[1] > B[0] * B[1] + 0.5) B = z;
    });
    if (!B) {
      const x = Math.floor(Math.min(q, 15, Math.max(Q, 10)));
      return [1, x, 0, x + "분"];
    }
    return /m$/.test(B[3]) ? [B[0], half(B[0], B[1], q - (B[0] - 1) * B[2]), B[2], B[3]] : B;
  }
  const fitm = (g, Q, vd, d) => {
    const h = (m2) => {
      const s = segs(g, m2, vd, { i: Q << 4, d });
      return s ? flat(s).reduce((a, x) => a + (x.n === g ? x.m : 0), 0) : 0;
    }, H = h(180);
    let m = 20;
    while (m < 180 && h(m) < H - 0.6) m += 5;
    return m;
  };
  function seg0(g, m, vd, o = {}) {
    const S = (t, x, h, n2) => ({ t, m: Math.round(x * 100) / 100, h, n: n2 }), i = typeof o.i === "number" && o.i || 0;
    let Q = i >> 4;
    if (g === "w" && o.run >= 30 && m) return { L: [S("달리기 " + m + "분", m, 2, "run")], end: [], tot: m };
    if (g === "w") {
      let rr = o.run || 1;
      while (rr > 1 && m && m < WR[rr][0] + WR[rr][1]) rr = [25, 20, 15, 10, 5, 3, 2, 1].find((x) => x < rr) || 1;
      let [run, wk, k, la] = WR[rr] || WR[1], lw = 0;
      if (m && m !== wmin(rr)) {
        k = Math.max(1, Math.floor(m / (run + wk)));
        const lf = m - k * (run + wk);
        la = Math.min(lf, run);
        lw = lf - la;
      }
      if (la === run) return { rep: k + 1, last: true, pair: [S("달리기 " + run + "분", run, 2, "run"), S("걷기 " + wk + "분", wk, 0, "walk")], L: lw ? [S("걷기 " + lw + "분", lw, 0, "walk")] : [], end: [], tot: k * (run + wk) + run + lw };
      const end = la ? [S("달리기 " + la + "분", la, 2, "run")] : [];
      return { rep: k, pair: [S("달리기 " + run + "분", run, 2, "run"), S("걷기 " + wk + "분", wk, 0, "walk")], L: lw ? [S("걷기 " + lw + "분", lw, 0, "walk")] : [], end, tot: k * (run + wk) + (la || 0) + lw };
    }
    if ((g === "e" || g === "l") && o.rw && m >= 40) {
      const n2 = Math.floor(m / 30), q2 = m - n2 * 30;
      return { L: [], rep: n2, pair: [S("달리기 25분", 25, 1, g), S("걷기 5분", 5, 0, "walk")], end: q2 >= 5 ? [S("달리기 " + q2 + "분", q2, 1, g)] : q2 ? [S("걷기 " + q2 + "분", q2, 0, "walk")] : [], tot: m };
    }
    if (g === "l" && Q && vd && m >= 40) {
      const v = i & 15, b = v === 2 ? Math.min(Q, Math.round(m * 0.25), o.d < 21 ? 20 : o.d < 42 ? 30 : 40) : Math.min(Q, Math.floor(m * 0.6));
      if (v === 1) return { L: [S("천천히 " + (m - b) + "분", m - b, 1, "l"), S(b + "분", b, 3, "r")], tot: m };
      if (v === 2 && o.d < 21) return { L: [S("천천히 " + (m - b) + "분", m - b, 1, "l"), S(b + "분", b, 3, "t")], tot: m };
      if (v === 2) {
        const t = Math.round(b / 3), q2 = b - t;
        return { L: [S("천천히 " + (m - b) + "분", m - b, 1, "l"), S(q2 + "분", q2, 3, "r"), S(t + "분", t, 3, "t")], tot: m };
      }
      if (v === 3) {
        const x = Math.floor(b / 3), w2 = m - x * 3 - 10, h = Math.ceil(w2 * 0.7);
        return { L: [S("천천히 " + h + "분", h, 1, "l")], rep: 3, pair: [S(x + "분", x, 3, "r"), S("천천히 5분", 5, 1, "l")], last: 1, end: [S("천천히 " + (w2 - h) + "분", w2 - h, 1, "l")], tot: m };
      }
    }
    if (g === "e" || g === "l") {
      if (o.fin && vd) {
        const b = Math.min(o.fin, m * 0.35);
        return { L: [S("편하게", m - b, 1, g), S("대회 페이스", b, 3, "r")], tot: m };
      }
      return { L: [S(g === "l" ? "오래" : "편하게", m, 1, g)], tot: m };
    }
    const w = m < 30 ? 5 : 10, c = 5, q = m - w - c;
    if (g === "t" || g === "r") {
      if (q < (g === "t" ? 8 : 10)) return null;
      const [n2, x, rs, lb2] = cut(g, q, vd, Math.floor(o.d || 10), Q), A2 = S(lb2, x, 3, g);
      A2.m = x;
      return n2 > 1 ? { L: [S("천천히 " + w + "분", w, 1, "e")], rep: n2, pair: [A2, S("휴식 " + rs + "분", rs, 0, "rest")], last: 1, end: [S("천천히 " + c + "분", c, 1, "e")], tot: w + c + n2 * x + (n2 - 1) * rs } : { L: [S("천천히 " + w + "분", w, 1, "e"), A2, S("천천히 " + c + "분", c, 1, "e")], tot: w + c + x };
    }
    if (g === "z" || g === "y") {
      const b = g === "z" ? 10 : 0, x = m ? m - b : tm(DM[o.d], vd) / 60;
      return { L: [...b ? [S("천천히 10분", 10, 1, "e")] : [], S(DK[o.d], x, 4, "z")], tot: x + b };
    }
    let a, rest, lb;
    const fit = () => Math.floor((q + rest) / (a + rest) + 1e-6);
    if (g === "h") {
      a = 1;
      rest = 2;
      lb = "오르막 1분";
    } else if (!vd) {
      a = 2;
      rest = 2;
      lb = "2분";
    } else if (Q && (i & 15) >= 14) {
      [a, rest, lb] = (i & 15) > 14 ? [1, 2, "1분"] : [0.5, 1, "30초"];
    } else {
      const V = fV(vd), k = (Q ? i & 15 : i) % V.length;
      [a, rest, lb] = V[k];
      if (fit() < 2) {
        const a0 = a, v = [...V].sort((x, y) => y[0] - x[0]).find((v2) => v2[0] < a0 && Math.floor((q + v2[1]) / (v2[0] + v2[1]) + 1e-6) >= 2);
        if (v) {
          [a, rest, lb] = v;
          if (Q) Q = Math.max(2, Math.round(Q * a0 / a));
        }
      }
    }
    let n = fit();
    n = Q ? Math.min(n, Q) : Math.min(n, Math.floor((g === "h" ? o.i == null ? 12 : [6, 8, 10, 12][Math.min(3, o.i >> 1)] : 22) / a));
    if (n < 2) return null;
    const A = S(lb, a, 4, g);
    A.m = half(n, a, q - (n - 1) * rest);
    return { L: [S("천천히 " + w + "분", w, 1, "e")], rep: n, pair: [A, S("휴식", rest, 0, "rest")], last: 1, end: [S("천천히 " + c + "분", c, 1, "e")], tot: w + c + n * A.m + (n - 1) * rest };
  }
  const flat = (s) => {
    if (!s) return [];
    const o = [...s.L];
    for (let i = 0; i < (s.rep || 0); i++) {
      o.push(s.pair[0]);
      if (!(s.last && i === s.rep - 1)) o.push(s.pair[1]);
    }
    return [...o, ...s.end || []];
  };
  const how = (s, g, m) => {
    if (!s) return "";
    if (g === "w" && !s.pair) return "쉬지 않고 달리기";
    if (g === "w") return s.rep > 1 ? `달리기 ${s.pair[0].m}분 ${s.rep}회, 사이 걷기 ${s.pair[1].m}분` : s.end && s.end.length ? `달리기 ${s.pair[0].m}분, 걷기 ${s.pair[1].m}분, 달리기 ${s.end[0].m}분` : `달리기 ${s.pair[0].m}분, 걷기 ${s.pair[1].m}분`;
    if (s.rep) return `${s.pair[0].t} 빠르게, ${ds(s.pair[1].m)} 조깅, ${s.rep}회`.replace("오르막 1분 빠르게", "오르막 1분");
    if (g === "t" || g === "r") return `가운데 ${s.L[1].t}을 ${NM[g]}`;
    if (s.L[1] && g === "l") return `끝 ${Math.round(s.L[1].m)}분은 대회 페이스`;
    return "";
  };
  const ds = (m) => m % 1 ? `${Math.floor(m)}분 ${Math.round(m % 1 * 60)}초` : m + "분";
  const WHY = { w: ["걷기를 섞어 숨이 차기 전에 쉬어요", "쉬지 않고 30분을 달리는 몸을 만들어요"], e: ["대화할 수 있는 페이스로 쭉 달려요", "지치지 않는 바탕 체력이 늘어요"], l: ["편한 페이스로 오래 달려요", "먼 거리를 버티는 다리와 심장을 키워요"], t: ["숨차지만 유지할 수 있는 페이스로 이어 달려요", "빠른 페이스를 더 오래 버티게 돼요"], f: ["짧게 빠르게, 쉬고 다시 빠르게", "심장이 세져서 기록이 빨라져요"], h: ["오르막을 힘 있게, 내려오며 쉬어요", "다리 힘과 자세가 좋아져요"], r: ["대회 날 달릴 페이스를 미리 익혀요", "초반에 너무 빨리 나가지 않게 돼요"], z: ["몸을 데우고 힘껏 달려 재요", "새 기록으로 다음 훈련을 맞춰요"], y: ["그동안 쌓은 힘으로 끝까지 달려요", "목표 거리를 해내는 날이에요"] };
  const ALSO = { e: "이지런", l: "롱런, LSD", t: "템포런", f: "인터벌", h: "힐 트레이닝", r: "레이스페이스", w: "런 워크" };
  const LAD = [1, 2, 5, 10, 15, 20, 25, 30], SHR = { 2: 0.6, 3: 0.5, 4: 0.35, 5: 0.35, 6: 0.32 }, LMX = { 5: 60, 10: 100, 21: 130, 42: 165 };
  const novice = (p) => !p.now || p.can != null && p.can < 30;
  const WKS = { go: [8, 10, 12], 5: [6, 8, 10, 12], 10: [6, 8, 10, 12, 14, 16, 18], 21: [8, 10, 12, 14, 16], 42: [12, 14, 16, 18, 20] };
  const kmin = (p) => {
    const vd = p.now ? v0(DM[p.dist], p.now) : 0;
    return vd ? (band(vd, "e")[0] + band(vd, "e")[1]) / 2 / 60 : 8;
  };
  const far0 = (p) => {
    const w = (p.wk || 0) * kmin(p);
    return p.far || Math.max(20, Math.min(90, f5(w * 0.4), f5(w / 3 * 1.1), p.est && p.can ? f5(p.can * 1.1) : 90));
  };
  function weeks(p, n = p.n) {
    const r = wk0(p, n);
    if (!r.no || novice(p) || n < 3 || !/^오래/.test(r.no)) return r;
    const q = weeks(p, n - 1);
    if (q.no) return r;
    for (const x of [0.38, 0.4, 0.42, 0.44, 0.47, 0.5, 0.53, 0.56]) if (x > SHR[n]) {
      const z = wk0(p, n, x);
      if (!z.no) return z;
    }
    const T = (R) => R.reduce((a, x) => a + x.m, 0);
    let pv = 0, mx = 0;
    const W = q.W.map((w, i, Q) => {
      const R = w.R.map((x) => ({ ...x })), z = "zy".includes(R[0].g), E = () => R.filter((x) => !x.lg && !hard(x.g)).sort((a, b) => b.m - a.m), e = E()[0], t0 = T(R), lo = R[0].g === "z" ? 15 : 20, h = e ? Math.max(lo, r5(e.m / 2)) : 20;
      R.push({ g: "e", m: e ? Math.max(lo, e.m - h) : 20, dd: R[0].dd });
      if (e) e.m = h;
      const lim = pv && (w.ez || w.t) && R[0].g !== "y" ? Math.min(pv - (w.ez ? 5 : 0), Math.max(t0 + (w.ez ? 10 : 0), 20 * n, i === Q.length - 2 && Q[i + 1].R[0].g === "z" ? Math.ceil(Q[i + 1].R[0].m / 5) * 5 + 15 * (n - 1) : 0)) : w.t ? t0 : mx ? Math.min(t0 + 20, Math.max(20 * n, mx * (mx > 150 ? 1.1 : 1.15) + 0.5)) : t0 + 20;
      for (let k = 0; T(R) > lim && k < 30; k++) {
        const x = E()[0];
        if (!x || x.m - 5 < lo) {
          const h2 = R.find((x2) => hard(x2.g) && x2.m > 30) || (w.ez || w.t) && !z && R[0].m > 25 && R[0];
          const c = !h2 && !w.ez && !w.t && !ramp(p) && R.find((x2) => hard(x2.g));
          if (c) {
            c.g = "e";
            c.m = 20;
            delete c.i;
            continue;
          }
          if (!h2) break;
          h2.m -= 5;
        } else x.m -= 5;
      }
      pv = T(R);
      if (!w.t && !w.ez) mx = Math.max(mx, pv);
      return { ...w, R };
    });
    return { W };
  }
  function wk0(p, n = p.n, sx = 0) {
    const W = p.weeks, out = [], nov = novice(p), vd = p.now && !nov ? vd0(p) : 0, fin = p.aim === "fin" || p.aim === "race" && !p.rec, rc = p.aim === "race", dd = p.dist;
    if (nov) {
      let k = LAD.findIndex((x) => x >= (p.can || 1));
      if (k < 0) k = 7;
      const go = p.aim === "go", low = (p.can || 0) < 10;
      if (!go && low && (dd === 5 && W < 12 || dd === 10 && W < 18)) return { no: `처음이면 ${DK[dd]}는 ${dd === 5 ? 12 : 18}주부터` };
      if (!go && (dd === 42 || dd === 21 && low)) return { no: dd === 42 ? "하프 먼저 해요" : "10km 먼저 해요" };
      const k0 = k, gm = Math.max(2, W - 1 - Math.floor((W - 1) / 4)), gk = (i) => Math.min(6, k0 + Math.round((i - Math.floor((i + 1) / 4)) * (6 - k0) / Math.max(1, gm - 2)));
      const need = { 5: 40, 10: 80, 21: 169 }[dd] || 30, peak = go ? 30 : f5(Math.max(35, need * 0.7) + 4.9);
      let lg = 30, top = 0, full2 = 0;
      for (let i = 0; i < W; i++) {
        const last2 = i === W - 1, ez = i % 4 === 3 && !last2;
        if (i && !ez && !last2) k < 7 && !(k === 7) ? k++ : 0;
        const q = go && k0 < 7 ? gk(i) : k, kk = ez && q < (go ? 6 : 7) ? Math.max(0, q - 1) : q, run = LAD[kk], F = kk >= 7 || go && k0 < 7 && kk >= 6;
        if (F && !ez && !last2 && full2++ && !go) lg = Math.min(peak, Math.max(lg + 5, f5(lg * 1.1)));
        top = Math.max(top, F && !last2 ? lg : 0);
        const R = [];
        for (let j = 0; j < n; j++) {
          const isL = j === n - 1;
          if (last2 && isL) R.push(go ? { g: "e", m: 30, goal: 1, lg: 1 } : { g: "y", m: need, lg: 1, d: dd });
          else if (F || last2 && k >= 7) {
            const g25 = go && k0 < 7;
            R.push(isL ? { g: lg > 30 ? "l" : "e", m: g25 ? ez ? 20 : 25 : ez ? Math.max(20, f5(lg * 0.8)) : lg, lg: 1 } : { g: "e", m: last2 || ez ? 20 : g25 ? 25 : 30 });
          } else R.push({ g: "w", m: wmin(run), run, ...isL ? { lg: 1 } : {} });
        }
        out.push({ ez, R });
      }
      if (k < 7) return { no: "30분을 쉬지 않고 뛰기까지 더 걸려요", W: out };
      if (!go && top < Math.min(peak, need * 0.7)) return { no: `${DK[dd]}까지 천천히 늘리려면 더 길어야 해요`, W: out };
      return { W: out };
    }
    const km = kmin(p);
    let base = Math.round((p.wk || 0) * km);
    const z0 = zero(p), idle = base < 60;
    base = z0 ? 20 * n : Math.max(base, 20 * n + (!fin && n > 2 ? 20 : 0));
    const tap = tapN(p), sh_ = Math.max(sx, (fin || dd === 42 && n === 4) && (n === 4 || n === 5) ? base < 120 ? 0.47 : 0.4 : SHR[n]), EM = dd === 42 ? 90 : 75, cap = Math.max(base, 150) * (dd >= 21 ? 2 : 1.5), nb = Math.max(1, W - tap), up = Math.max(1, nb - Math.floor(nb / 4) - 1), ft = tm(DM[dd], vd) / 60;
    let mx = base, pk = 0, mA = 0, ml = z0 ? 20 : Math.max(20, Math.min(p.far || Math.max(p.max || 30, far0(p)), LMX[dd], f5(base * sh_)));
    const zm = (v) => Math.round(tm(5e3, v) / 60) + 10 + 15 * (n - 1);
    const want = Math.min(cap, Math.max(fin || rc ? 0 : zm(vd) + 5, base * (base > 240 ? 1.25 : 1.35), dd === 42 ? Math.max(420, 140 / sh_ + 10) : dd === 21 ? 270 : 0)), gr = Math.min(base > 150 ? 1.1 : 1.15, Math.max(1.03, (want / base) ** (1 / up)));
    const PQ = {}, cnt = { f: 0, h: 0 }, QF = { t: 10, r: 10, h: 4 }, kmv = (g, mi, v) => {
      const b = band(v, g, dd, mi);
      return b ? (b[0] + b[1]) / 2 / 60 : km;
    };
    for (let i = 0; i < W; i++) {
      const left = W - 1 - i, t = left < tap, ez = !t && i % 4 === 3, pR = i ? out[i - 1].R : [], pv = pR.reduce((a2, x) => a2 + x.m, 0), vi = sk(p, i), dq = enc(dd, vi);
      let v, lg;
      const ml0 = ml;
      if (!i) v = base;
      else if (ez) v = mA * 0.85;
      else if (t) v = Math.min(Math.max(mA * (!left ? 0.42 : dd === 42 ? [0, 0.6, 0.78][left] : dd === 21 ? 0.8 : 0.85), fin || rc ? 0 : zm(vi)), pv);
      else v = Math.min(cap, mx * gr);
      if (!i) lg = ml;
      else if (ez) lg = f5(ml * 0.8);
      else if (t) lg = Math.min((pR.find((x) => x.lg) || { m: 999 }).m, f5(ml * (dd === 42 ? [0, 0.55, 0.78][left] : dd === 21 ? 0.72 : 0.85)));
      else lg = Math.min(Math.max(ml + 5, f5(ml * 1.1)), LMX[dd], Math.max(ml, f5(v * sh_ + (v < 240 ? 4 : 0))));
      lg = Math.max(20, lg);
      if (!t && !ez) {
        mx = Math.max(mx, v);
        ml = Math.max(ml, lg);
      }
      const ph = z0 ? Math.max(0, i - 4) / Math.max(1, nb - 4) : i / nb, hn = !left || fin && i < W / 2 || idle && i < 2 || z0 && i < 4 ? 0 : z0 && i < 8 ? 1 : n >= 5 ? 2 : n === 4 && W >= 8 && dd < 42 && (p.wk || 0) >= 40 ? 2 : 1, R = [], back = nb - 1 - i, rw = ph >= 0.66 && (t || dd < 21 || back % 2 === 0);
      let hs = ez || t ? Math.min(1, hn) : hn;
      const q2 = (p.wk || 0) >= 40 && W >= 8 && dd < 42 ? 80 : 100, fl = (h) => 20 * (n - 1 - h) + 30 * h;
      if (hs === 2 && v - lg < (n < 5 ? 80 : q2)) hs = 1;
      if (hs && n < 3 && Math.max(20, v - lg) < 30) hs = 0;
      if (t && hs && v - lg < fl(1)) hs = 0;
      const T1 = ph < 0.34 && !((p.wk || 0) >= 50 && i >= Math.max(2, Math.round(W / 6))) ? ["h", "t"] : ph < 0.66 ? ["f", "t"] : hs > 1 && !rw ? ["t", "f"] : ["r", "f"], a = T1[hs > 1 || ph >= 0.66 ? 0 : i % 2], b = T1[1], a1 = hs < 2 && ph >= 0.66 && !rw ? "f" : a;
      if (!left) {
        R.push(last(vi, pv));
        const [A, B] = { 2: [[40], []], 3: [[45], [30]], 4: [[45], [30, 20]], 5: [[50, 40], [30, 20]], 6: [[50, 40], [30, 30, 20]] }[n], S_ = (L) => L.reduce((q, x) => q + x, 0), f = Math.max(0.45, Math.min(n < 4 ? 1.4 : 1.2, (mA * 0.42 - S_(B)) / S_(A)));
        [...A.map((m) => m * f), ...B.map((m) => Math.min(m, Math.max(20, A[0] * f)))].forEach((m, j, L) => R.push({ g: "e", m: Math.max(20, r5(m)), dd: dq, ...j === Math.min(1, L.length - 1) ? { i: { v: "e2", u: { k: 4 } } } : {} }));
        if (R[0].g === "z") for (const mn of [20, 15]) for (; ; ) {
          if (R.reduce((a2, x2) => a2 + x2.m, 0) <= pv) break;
          const x = R.slice(1).filter((x2) => x2.m > mn).sort((a2, b2) => b2.m - a2.m || (a2.i ? 1 : -1))[0];
          if (!x) break;
          x.m -= 5;
        }
        out.push({ ez, t, R });
        continue;
      }
      if (ez && hs && v - lg < fl(1)) lg = Math.max(20, Math.min(lg, r5(v - fl(1))));
      R.push({ g: "l", m: lg, lg: 1, dd: dq });
      let rest = Math.max(20 * (n - 1), hs && n > 2 ? fl(hs) : 0, v - lg);
      const fn = dd >= 21 && vd && ph >= (dd === 42 ? 0.45 : 0.6) && !ez && !t && !(hs > 1 ? a === "r" : a1 === "r"), G = !hs ? [] : fn && hs > 1 ? ["t"] : [a1, b].slice(0, hs), ce = n - 1 - G.length, WK = Math.min(v, lg + G.length * 50 + ce * Math.min(EM, Math.max(35, f5(lg * 0.9)))) / km, rp = (0.75 + 0.25 * Math.min(1, i / Math.max(1, nb - 1))) * (t ? 0.7 : ez ? 0.8 : 1);
      if (fn) {
        const x = f5(Math.min(40, lg * 0.3, (dd === 42 ? 0.2 : 0.15) * WK * rp * kmv("r", 0, vi), PQ.r ? Math.max(PQ.r * 1.15, PQ.r + 5) : 99));
        if (x >= 10) {
          R[0].fin = x;
          PQ.r = Math.max(PQ.r || 0, x);
        }
      }
      const mm = hs ? Math.max(30, Math.min(60, i ? f5(lg) : 60, f5((rest - 20 * (n - 1 - G.length)) / G.length))) : 0;
      G.forEach((g) => {
        let c2 = 0, x = 0, need = 0, k = "";
        const st = (q, s, lo) => {
          const o = PQ[k];
          q = Math.max(lo, o ? Math.min(q, Math.max(o * 1.15, o + s)) : q);
          return q;
        };
        if (g === "t") {
          k = "t";
          x = Math.floor(st(Math.min(40, 0.1 * WK * rp * kmv("t", 0, vi)), 1, QF.t));
          x = Math.min(x, Math.max(8, mm - 15));
          c2 = x > 20 && mm >= x + 18 ? 2 : 1;
          if (c2 === 2) x -= x % 2;
          else x = Math.min(x, 30);
          need = 15 + x + (c2 === 2 ? 3 : 0);
        } else if (g === "r") {
          k = "r";
          const P = { 5: 0.08, 10: 0.09, 21: 0.15, 42: 0.2 }[dd];
          x = st(Math.min({ 5: 12, 10: 25, 21: 40, 42: 60 }[dd], P * WK * rp * kmv("r", 0, vi)), dd === 42 ? 10 : 5, QF.r);
          x = dd === 5 ? Math.floor(x) : f5(x);
          x = Math.min(x, Math.max(10, f5(mm - 15)));
          need = 15 + x;
        } else if (g === "h") {
          k = "h";
          x = Math.floor(st(Math.min([6, 8, 10, 12][Math.min(3, cnt.h)], 0.05 * WK * km) * (ez ? 0.8 : 1), 2, QF.h));
          cnt.h++;
          while (x > 2 && 15 + x * 3 - 2 > mm) x--;
          need = 15 + x * 3 - 2;
        } else {
          const V = p.est ? [[2, 2, "2분"]] : fV(vi);
          c2 = cnt.f++ % V.length;
          const [a2, rs] = V[c2], one = a2 / kmv("f", a2, vi), sh = one < 0.5;
          k = sh ? "q" : "f";
          x = Math.floor(st(Math.min(22 / a2 * one, (sh ? 0.05 : 0.08) * WK * rp), one, (sh ? 5 : 3) * one) / one + 1e-6);
          while (x > 2 && 15 + x * a2 + (x - 1) * rs > mm) x--;
          need = 15 + x * a2 + (x - 1) * rs;
          PQ[k] = Math.max(PQ[k] || 0, x * one);
        }
        if (g !== "f") PQ[k] = Math.max(PQ[k] || 0, x);
        const m = Math.min(mm, Math.max(35, Math.ceil(need / 5 - 0.02) * 5, Math.min(n < 3 ? 60 : f5(need + 15), r5(rest / (n - 1)))));
        R.push({ g, m, i: x * 16 + c2, dd: dq });
        rest -= m;
      });
      const c = n - R.length;
      for (let j = 0; j < c; j++) R.push({ g: "e", m: Math.max(20, Math.min(EM, Math.max(35, f5(lg * 0.9)), r5(rest / c))), dd: dq });
      {
        const sm = () => R.reduce((a2, x) => a2 + x.m, 0);
        if (!t && !ez && n > 3) while (R[0].m / sm() > sh_ && R[0].m - 5 >= Math.max(20, i ? ml0 : 0)) R[0].m -= 5;
        if (!i) ml = R[0].m;
      }
      if (i) {
        const sum = () => R.reduce((a2, x) => a2 + x.m, 0), lim = t ? Math.min(v + 4, pv) : mA * (mA > 150 ? 1.1 : 1.15) + 0.5;
        let q = 0;
        while (sum() > lim && q++ < 40) {
          const x = R.filter((x2) => !x2.lg && !hard(x2.g) && x2.m > 20).sort((a2, b2) => b2.m - a2.m)[0] || R.filter((x2) => !x2.lg && x2.m > (hard(x2.g) && n > 2 ? 30 : 35))[0] || (!t && R[0].m - 5 >= ml0 ? R[0] : 0) || (t ? R[0].m > 20 ? R[0] : R.find((x2) => !x2.lg && hard(x2.g)) : R.filter((x2) => !x2.lg && hard(x2.g))[n > 2 ? 1 : 0]);
          if (!x) break;
          if (hard(x.g) && x.m <= (n > 2 ? 30 : 35)) {
            x.g = "e";
            delete x.i;
          }
          x.m -= 5;
        }
        if (!ez && !t) {
          if (n > 3) while (R[0].m / sum() > sh_ && R[0].m - 5 >= ml0) R[0].m -= 5;
          ml = Math.max(ml0, R[0].m);
        }
      }
      if ((t || ez && i === nb - 1) && !fin && !rc) {
        const Y = Math.min(zm(vi), pv);
        for (let q = 0; q < 9; q++) {
          if (R.reduce((a2, x2) => a2 + x2.m, 0) >= Y) break;
          const x = R.filter((x2) => !x2.lg && !hard(x2.g)).sort((a2, b2) => a2.m - b2.m)[0] || R[0];
          x.m += Math.min(5, pv - R.reduce((a2, x2) => a2 + x2.m, 0));
          if (x.m % 5) break;
        }
      }
      if (!t && !ez) {
        mA = Math.max(mA, R.reduce((a2, x) => a2 + x.m, 0));
        pk = Math.max(pk, R[0].m);
      }
      out.push({ ez, t, R });
    }
    function last(vi, pv) {
      const go = fin || rc, ok = (d) => tm(DM[d], vi) / 60 + 10 + 20 * (n - 1) <= pv, q = go ? dd : [21, 10].filter((d) => dd === 42 ? d === 10 : d <= dd).find(ok) || 5, x = { g: go ? "y" : "z", m: 0, lg: 1, d: q, dd: enc(q, vi) };
      if (!fin && !p.est && vd) {
        x.rt = Math.round(q === dd ? Math.min(p.now, goalT(p)) : tm(DM[q], vi));
        x.m = Math.round(x.rt / 60) + (go ? 0 : 10);
      } else x.m = Math.round(tm(DM[q], vi) / 60) + (go ? 0 : 10);
      return x;
    }
    const nd = dd === 42 ? 140 : Math.min(LMX[dd], ft * 0.7);
    if (fin && dd < 42 && pk < f5(nd) || dd === 42 && pk < nd) return { no: "오래 달리기를 늘릴 시간이 모자라요", W: out };
    if (!fin && W < 6) return { no: "6주부터 할 수 있어요", W: out };
    if (!fin && !rc && W > 1 && out[W - 1].R.reduce((a, x) => a + x.m, 0) > out[W - 2].R.reduce((a, x) => a + x.m, 0)) return { no: "기록을 재려면 조금 더 길어야 해요", W: out };
    return { W: out };
  }
  const wksOf = (p) => p.aim === "go" ? WKS.go.filter((w) => w > 8 || (p.can || 0) >= 10) : WKS[p.dist].filter((w) => w < 18 || p.dist !== 10 || novice(p));
  const RCN = {}, recN = (p) => {
    const nov = novice(p), b = nov ? 3 : p.wk >= 50 ? 5 : p.wk >= 30 ? 4 : 3, k = [p.aim, p.rec, p.dist, p.now, p.can, p.wk, p.max, p.far, p.est, p.race ? p.weeks : 0].join();
    if (RCN[k]) return RCN[k];
    const W = p.race ? [p.weeks] : wksOf(p), L = nov ? [3, 4, 2] : [b, ...[4, 5, 6].filter((n) => n > b), ...[5, 4, 3, 2].filter((n) => n < b)];
    return RCN[k] = L.find((n) => W.some((w) => !weeks({ ...p, n, weeks: w }).no)) || b;
  };
  const okW = (p, w) => {
    const r = weeks({ ...p, weeks: w });
    return r.no || "";
  };
  const recW = (p) => {
    const L = wksOf(p).filter((w) => !okW(p, w));
    if (!L.length) return 0;
    if (p.aim === "time") {
      const g = L.find((w) => lane(p, w) <= 1);
      if (g) return Math.max(g, Math.min(10, L[L.length - 1]));
    }
    return L.includes(10) && p.dist < 21 ? 10 : L[Math.min(L.length - 1, Math.floor(L.length / 2))];
  };
  function place(R, days, o = {}) {
    days = [...days].sort((a, b) => a - b);
    const free = days.filter((d) => !(o.lock && o.lock[d] != null));
    let L = R.slice();
    const nov = o.nov;
    if (L.length > free.length) {
      const ord = [...L.filter((x) => x.lg), ...L.filter((x) => !x.lg && hard(x.g)).slice(0, free.length >= 5 ? 2 : free.length >= 2 ? 1 : 0), ...L.filter((x) => !x.lg && !hard(x.g))];
      const cut2 = ord.slice(free.length);
      L = ord.slice(0, free.length);
      if (!L.length) return [];
    } else if (L.length < free.length) {
      const e = L.filter((x) => !x.lg && !hard(x.g)), add = free.length - L.length;
      const tot = e.reduce((s, x) => s + x.m, 0), k = e.length + add;
      const g = nov ? "w" : "e";
      const each = Math.max(20, k ? r5((tot || 20 * add) / k) : 20);
      const o1 = e.map((x) => nov ? x : { ...x, m: each }), o2 = Array.from({ length: add }, () => nov ? e[0] || L[0] ? { ...e[0] || L[0], lg: 0 } : { g: "w", run: 1, m: 20 } : { g, m: each });
      L = [...L.filter((x) => x.lg || hard(x.g)), ...o1, ...o2];
    }
    const lgs = (o.long || [6]).filter((d) => free.includes(d));
    let ld = lgs.length ? lgs[0] : [...free].sort((a, b) => ((o.tm || {})[b] || 0) - ((o.tm || {})[a] || 0) || b - a)[0];
    const out = [], lg = L.find((x) => x.lg);
    if (lg) out.push({ ...lg, d: ld });
    const rest = free.filter((d) => !(lg && d === ld));
    let H = L.filter((x) => x !== lg && hard(x.g));
    const E = L.filter((x) => x !== lg && !hard(x.g)), zd = lg && "zy".includes(lg.g) ? ld : 99, nr = (x) => {
      const q = zd - x.d;
      return q === 1 && x.m > 20 ? { ...x, m: 20 } : q > 0 && q < 4 && x.m > 30 ? { ...x, m: 30 } : x;
    };
    const hot = [...lg && !nov ? [ld] : [], ...Object.entries(o.lock || {}).filter(([, g]) => hard(g) || g === "l" || g === "z" || g === "y").map(([d]) => +d)];
    H.forEach((x) => {
      const ok = rest.filter((d) => !out.some((y) => y.d === d) && hot.every((h) => Math.abs(h - d) > 1) && !(d === 0 && hot.includes(6) && !o.first));
      if (ok.length) {
        const d = ok.sort((a, b) => {
          const q = (z) => Math.min(...hot.map((h) => Math.abs(h - z)), 9);
          return Math.min(3, q(b)) - Math.min(3, q(a)) || a - b;
        })[0];
        out.push({ ...x, d });
        hot.push(d);
      } else E.push({ ...x.j != null ? { j: x.j } : {}, g: "e", m: Math.min(45, x.m) });
    });
    E.sort((a, b) => b.m - a.m);
    rest.filter((d) => !out.some((y) => y.d === d)).forEach((d, i) => {
      if (E[i]) out.push({ ...E[i], d });
    });
    return out.map(nr).map((x) => {
      const c = (o.tm || {})[x.d];
      return c && x.m > c && !"zy".includes(x.g) ? trim(x, c) : x;
    }).sort((a, b) => a.d - b.d);
  }
  const full = (W, p, d0 = 0) => W.reduce((t, w, i) => {
    const L = w.R.map((r, j) => ({ ...r, j })), D = (p.days || []).filter((d) => i || d >= d0);
    if (!D.length) return t;
    return t + place(L, D, { long: p.long, nov: novice(p), first: !i }).reduce((a, x) => {
      const o = L.find((r) => r.j === x.j);
      return a + (o ? x.m * (hard(o.g) && !hard(x.g) ? 0.5 : 1) : 0);
    }, 0);
  }, 0);
  function trim(x, m) {
    m = Math.max(10, m);
    if (hard(x.g) && !segs(x.g, m, x.vd || 0, { i: x.i, d: x.dd })) return { ...x, g: "e", m, was: x.was || x.m, wg: x.g };
    return { ...x, m, was: x.was || x.m };
  }
  const DEF = { 2: [2, 6], 3: [1, 3, 6], 4: [1, 3, 5, 6], 5: [0, 1, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6] }, DEFN = { 2: [2, 6], 3: [1, 3, 6], 4: [0, 2, 4, 6] };
  return { fitm, WR, wmin, DM, DK, DS, NM, LID, hard, v0, tm, pc, ms: (s) => N5.pf(s), hms, band, w20, FEEL, gain, e10, est, lane, split, segs, flat, how, ds, WHY, ALSO, LAD, novice, WKS, weeks, wksOf, okW, recW, recN, place, full, far0, trim, DEF, DEFN, f5, r5, enc, dvd, sk, vd0, ramp, goalT, tapN, stp, zero };
})();
if (typeof module !== "undefined") module.exports = P9;
