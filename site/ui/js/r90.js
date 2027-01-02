const R9 = (() => {
  const { cv, tl, dfull, hm9, say9, risk, kn, me9, F9, snap, undo, redo } = T9, GS = "weltfhr", ds = P9.ds;
  const rv = () => T9.vd9(), prA = () => T9.onL().find((p) => !p.mine && !p.p.est && !P9.novice(p.p) && p.start <= TODAY) || null, okw = (pr) => {
    const c = pr.start > TODAY ? -1 : T9.wkN(pr), M = {};
    return (w) => w > c || (M[w] ??= (() => {
      const [d, n] = T9.adh(pr, Math.max(0, w - 4), w);
      return !n || d >= n * 0.8;
    })());
  }, wv = (pr, i, ok = okw(pr)) => {
    const v = (j) => {
      const b = P9.dvd(((pr.W[j] || { R: [] }).R.find((r) => r.dd) || {}).dd || 0);
      return b && b - (P9.sk(pr.p, j) - P9.sk(pr.p, j, ok));
    }, z = pr.vr;
    return z && i >= z.w ? z.v + Math.max(0, v(i) - v(z.w)) : v(i);
  };
  const vd9 = () => {
    const v = rv();
    if (!v) return 0;
    const p = prA();
    return p && wv(p, T9.wkN(p)) || v;
  }, nv = (v) => v && Math.abs(v - rv()) < 1e-9 ? vd9() : v, hf = (pr) => {
    if (!rv() || pr.mine || pr.p.est || P9.novice(pr.p) || !P9.ramp(pr.p)) return 0;
    const n = pr.W.length - 1, w = wv(pr, n);
    return w && wv(pr, n, () => true) - w > 0.02 ? P9.tm(P9.DM[pr.p.dist], w) : 0;
  }, rd9 = () => {
    const p = prA() || T9.onL().find((p2) => !p2.mine && p2.p.aim !== "go");
    return p ? p.p.dist : me9().dist || 10;
  };
  const b0_ = P9.band;
  P9.band = (vd, g, d, mi) => vd && !P9.dvd(d || 0) ? b0_(nv(vd), g, g === "r" && (d == null || d === me9().dist) && Math.abs(vd - rv()) < 1e-9 ? rd9() : d, mi) : b0_(vd, g, d, mi);
  function stamp() {
    const m = S.me9;
    if (m && m.dist % 1) m.dist = Math.floor(m.dist);
    const v = rv();
    T9.st9().L.forEach((pr) => {
      if (!v || pr.mine || pr.p.est || !pr.W) return;
      if (pr.b9 && Math.abs(pr.b9 - v) > 0.01) {
        if (Math.abs(v - P9.vd0(pr.p)) < 0.01) delete pr.vr;
        else pr.vr = { v, w: pr.start <= TODAY ? T9.wkN(pr) : 0 };
      }
      pr.b9 = v;
    });
    for (const k in Plan.d) Plan.d[k].forEach((x) => {
      if (x.src !== "p9" || x.pid == null || !x.g || x.p0 || x.done && x.dd % 1) return;
      const pr = T9.pr9(x.pid);
      if (!pr || pr.mine || pr.p.est || P9.novice(pr.p)) return;
      const w = v && wv(pr, x.wk || 0), e = x.i && x.i.v && cat(x.i.v), d = "zy".includes(x.g) ? x.dd || pr.p.dist : e && e.d || pr.p.dist;
      x.dd = w ? P9.enc(d, w) : Math.floor(d);
      if ((x.rt || x.rt0) && !x.done) {
        x.rt = x.rt0 || x.rt;
        delete x.rt0;
        if (w && hf(pr)) {
          const t = Math.round(P9.tm(P9.DM[Math.floor(d)], w));
          if (t > x.rt) {
            x.rt0 = x.rt;
            x.rt = t;
          }
        }
      }
    });
  }
  const chk = () => {
    const v = rv();
    if (v && T9.st9().L.some((p) => p.b9 && !p.mine && !p.p.est && Math.abs(p.b9 - v) > 0.01)) stamp();
  };
  {
    const s = T9.sim;
    T9.sim = (f) => s(() => {
      Plan.save = stamp;
      return f();
    });
  }
  const BK = { w: 0, e: 1, l: 1, t: 3, f: 4, h: 4, r: 3, z: 4, rest: 0 };
  const CAT = [["w11", "w", "달리기 1분, 걷기 1분", { y: "w", r: 1, k: 1 }, "숨이 차기 전에 걸어요", "처음 달리는 몸을 다치지 않게 깨워요", { b: 40 }], ["w12", "w", "달리기 1분, 걷기 2분", { y: "w", r: 1, k: 2 }, "숨이 차기 전에 걸어요", "처음 달리는 첫 주에 좋아요", { b: 40 }], ["w05", "w", "달리기 30초, 걷기 1분", { y: "w", r: 0.5, k: 1 }, "짧게 달리고 길게 걸어요", "오래 쉬었거나 몸이 무거운 날에 좋아요", { b: 30 }], ["w21", "w", "달리기 2분, 걷기 1분", { y: "w", r: 2, k: 1 }, "대화할 수 있는 페이스로 달려요", "달리는 시간이 걷는 시간보다 길어져요", { a: 9, b: 60 }], ["w31", "w", "달리기 3분, 걷기 1분", { y: "w", r: 3, k: 1 }, "걷는 동안 숨을 고르고 다시 달려요", "쉬지 않고 10분을 달리는 힘이 생겨요", { a: 12, b: 75 }], ["w51", "w", "달리기 5분, 걷기 1분", { y: "w", r: 5, k: 1 }, "5분은 편하게 달리고 1분은 걸어요", "쉬지 않고 30분에 가까워져요", { a: 15, b: 120 }], ["w91", "w", "달리기 9분, 걷기 1분", { y: "w", r: 9, k: 1 }, "지치기 전에 1분만 걸어요", "먼 거리도 끝까지 가게 돼요", { a: 30, b: 240 }], ["w205", "w", "달리기 20분, 걷기 5분", { y: "w", r: 20, k: 5 }, "걸으면서 먹고 마셔요", "아주 긴 길을 버티는 연습이에요", { a: 75, b: 360 }], ["e1", "e", "고르게", { y: "o" }, "대화할 수 있는 페이스로 쭉 달려요", "지치지 않는 바탕 체력이 늘어요", { b: 120 }], ["e0", "e", "아주 천천히", { y: "o", sl: 1 }, "답답할 만큼 느리게 달려요", "힘들었던 다음 날 다리가 빨리 풀려요", { a: 10, b: 45 }], ["e2", "e", "끝에 짧게 빠르게", { y: "x", s: [["f", 3, 1 / 3, "m", "20초"], ["rest", 0, 1, "m", "걷기"]], k: [4, 6] }, "편하게 달리고 끝에 20초씩 가볍게 빨라져요", "몸은 안 지치고 발이 가벼워져요", { a: 20, b: 75 }], ["e3", "e", "잔걸음 연습", { y: "s", f: "e", s: [["e", 2, 1, "m", "잔걸음 1분"], ["e", 1, 2, "m", "편하게"]], k: [3, 10], to: 1 }, "1분은 걸음을 짧고 빠르게, 2분은 평소대로", "무릎에 오는 충격이 줄어요", { a: 15, b: 60 }], ["e4", "e", "흙길이나 잔디", { y: "o", gr: 1 }, "부드러운 길을 천천히 달려요", "다리가 덜 아프고 발목이 튼튼해져요", { a: 15, b: 90 }], ["l1", "l", "고르게", { y: "o" }, "편한 페이스로 오래 달려요", "먼 거리를 버티는 다리와 심장을 키워요", { a: 45, b: 360 }], ["l2", "l", "끝을 대회 페이스로", { y: "p", p: [[0.75, "l", 1, "오래"], [0.25, "r", 3, "대회 페이스"]], mx: 40 }, "편하게 가다가 마지막에 대회 페이스로 올려요", "지친 다리로도 페이스를 지키게 돼요", { a: 60, b: 180 }], ["l3", "l", "갈수록 조금 빠르게", { y: "p", p: [[0.5, "l", 1, "오래"], [0.3, "l", 2, "조금 빠르게"], [0.2, "t", 3, "꾸준히"]], mx: 20 }, "세 번에 나눠 조금씩 빨라져요", "뒤로 갈수록 힘을 쓰는 법을 익혀요", { a: 60, b: 150 }], ["l4", "l", "사이사이 1분 빠르게", { y: "s", f: "l", s: [["t", 3, 1, "m", "빠르게 1분"], ["l", 1, 9, "m", "오래"]], k: [4, 14], to: 1 }, "9분 편하게, 1분 빠르게를 이어 달려요", "길어도 지루하지 않고 다리가 안 굳어요", { a: 60, b: 150 }], ["l5", "l", "오르내리는 길", { y: "o", hl: 1 }, "오르막은 천천히, 내리막은 가볍게", "언덕 많은 대회에 강해져요", { a: 45, b: 240 }], ["l6", "l", "트레일", { y: "o", hl: 2 }, "페이스는 잊고 체감 강도만 지켜요", "발목과 균형이 좋아져요", { a: 60, b: 360 }], ["t1", "t", "한 번에 쭉", { y: "b", g: "t", mn: 8, mx: 30 }, "숨차지만 유지할 수 있는 페이스로 이어 달려요", "빠른 페이스를 더 오래 버티게 돼요", { a: 15 }], ["t2", "t", "둘로 나눠", { y: "v", g: "t", k: [2, 2], r: 3, mn: 8, mx: 20 }, "가운데서 3분 쉬고 한 번 더 달려요", "한 번에 하기 벅찬 양을 해내요", { a: 30 }], ["t3", "t", "10분씩", { y: "s", s: [["t", 3, 10, "m", "10분"], ["rest", 0, 2, "m", "휴식"]], k: [2, 4] }, "10분을 고르게, 2분 쉬고 또 10분", "10km와 하프 기록에 가장 잘 들어요", { a: 35 }], ["t4", "t", "1km씩 짧게 쉬며", { y: "s", s: [["t", 3, 1, "k", "1km"], ["rest", 0, 1, "m", "휴식"]], k: [3, 7] }, "1분만 쉬고 다시 달려요", "숨이 덜 차는데 빠른 거리는 더 길어져요", { a: 35 }], ["t5", "t", "갈수록 빠르게", { y: "p", p: [[0.4, "e", 1, "편하게"], [0.35, "e", 2, "조금 빠르게"], [0.25, "t", 3, "꾸준히"]], mx: 25 }, "세 계단으로 조금씩 빨라져요", "초반에 참고 끝에 힘을 쓰게 돼요", { a: 20, b: 90 }], ["t6", "t", "뒤를 더 빠르게", { y: "p", p: [[0.6, "e", 1, "편하게"], [0.4, "t", 3, "꾸준히"]], mx: 30 }, "앞은 편하게, 뒤는 꾸준히", "대회 후반에 안 무너져요", { a: 20, b: 80 }], ["t7", "t", "2분 꾸준히 1분 빠르게", { y: "s", s: [["t", 2, 2, "m", "꾸준히 2분"], ["f", 4, 1, "m", "빠르게 1분"]], k: [4, 10], to: 1 }, "쉬지 않고 페이스만 바꿔요", "빨라진 뒤에도 숨을 되찾게 돼요", { a: 30 }], ["f1", "f", "1km씩", { y: "s", s: [["f", 4, 1, "k", "1km"], ["rest", 0, 2.5, "m", "휴식"]], k: [2, 6] }, "1km를 고르게 빠르게, 쉬고 다시", "심장이 세져서 기록이 빨라져요", {}], ["f2", "f", "800m씩", { y: "s", s: [["f", 4, 0.8, "k", "800m"], ["rest", 0, 2, "m", "휴식"]], k: [2, 7] }, "트랙 두 바퀴를 같은 시간에 맞춰요", "페이스를 일정하게 지키는 힘이 늘어요", {}], ["f3", "f", "400m씩", { y: "s", s: [["f", 4, 0.4, "k", "400m"], ["rest", 0, 1.5, "m", "휴식"]], k: [4, 12] }, "트랙 한 바퀴 빠르게, 쉬고 다시", "다리가 빨리 도는 느낌을 익혀요", {}], ["f4", "f", "200m씩", { y: "s", s: [["f", 4, 0.2, "k", "200m"], ["rest", 0, 1.25, "m", "휴식"]], k: [5, 14] }, "짧게 힘 있게, 자세는 가볍게", "달리는 자세와 순발력이 좋아져요", {}], ["f5", "f", "3분씩", { y: "s", s: [["f", 4, 3, "m", "3분"], ["rest", 0, 2, "m", "휴식"]], k: [2, 7] }, "3분 빠르게, 2분 쉬기", "숨을 많이 쓰는 힘이 가장 빨리 늘어요", {}], ["f6", "f", "2분씩", { y: "s", s: [["f", 4, 2, "m", "2분"], ["rest", 0, 2, "m", "휴식"]], k: [2, 10] }, "2분 빠르게, 2분 휴식", "빠른 달리기를 처음 해 보기 좋아요", {}], ["f7", "f", "1분씩", { y: "s", s: [["f", 4, 1, "m", "1분"], ["rest", 0, 1, "m", "휴식"]], k: [3, 18] }, "1분 빠르게, 1분 휴식", "짧은 시간에 심장을 깨워요", {}], ["f8", "f", "30초씩", { y: "s", s: [["f", 4, 0.5, "m", "30초"], ["rest", 0, 0.5, "m", "휴식"]], k: [5, 24] }, "30초 빠르게, 30초 휴식", "숨이 덜 차는데 빠른 시간은 길어져요", { b: 45 }], ["f9", "f", "점점 길게, 다시 짧게", { y: "m", s: [1, 2, 3, 2, 1], r: 1.5, k: [1, 2] }, "1분, 2분, 3분, 2분, 1분", "지루하지 않게 여러 속도를 익혀요", { a: 22 }], ["f10", "f", "점점 짧게", { y: "m", s: [4, 3, 2, 1], r: 2, k: [1, 2] }, "4분, 3분, 2분, 1분으로 줄여요", "지친 뒤에도 더 빨라지는 힘이 생겨요", { a: 22 }], ["f11", "f", "1.6km씩", { y: "s", s: [["f", 4, 1.6, "k", "1.6km"], ["rest", 0, 3, "m", "휴식"]], k: [2, 4] }, "길게 빠르게, 넉넉히 쉬고 다시", "10km를 빠르게 버티는 힘이 늘어요", {}], ["h1", "h", "1분 언덕", { y: "s", s: [["h", 4, 1, "m", "오르막 1분"], ["rest", 0, 2, "m", "내려오기"]], k: [2, 12] }, "오르막을 힘 있게, 내려오며 쉬어요", "다리 힘과 자세가 좋아져요", {}], ["h2", "h", "30초 언덕", { y: "s", s: [["h", 4, 0.5, "m", "오르막 30초"], ["rest", 0, 1.5, "m", "내려오기"]], k: [3, 14] }, "짧은 오르막을 빠르게 올라가요", "땅을 세게 미는 힘이 생겨요", { b: 50 }], ["h3", "h", "10초 힘껏", { y: "s", s: [["h", 4, 1 / 6, "m", "오르막 10초"], ["rest", 0, 1.5, "m", "걸어 내려오기"]], k: [4, 10] }, "가파른 길을 힘껏, 다 쉬고 다시", "지치지 않고 스피드를 깨워요", { b: 40 }], ["h4", "h", "3분 언덕", { y: "s", s: [["h", 4, 3, "m", "오르막 3분"], ["rest", 0, 3, "m", "내려오기"]], k: [2, 5] }, "긴 오르막을 고른 힘으로 올라가요", "언덕에서 속도가 안 떨어져요", { a: 30 }], ["h5", "h", "계단 1분", { y: "s", s: [["h", 4, 1, "m", "계단 1분"], ["rest", 0, 1.5, "m", "걸어 내려오기"]], k: [2, 10] }, "한 칸씩 빠르게, 걸어서 내려와요", "언덕이 없어도 엉덩이 힘이 세져요", { b: 45 }], ["h6", "h", "오르고 바로 달리기", { y: "s", s: [["h", 4, 1, "m", "오르막 1분"], ["f", 3, 0.5, "m", "평지 30초"], ["rest", 0, 2.5, "m", "휴식"]], k: [2, 9] }, "다 올라가서 30초를 더 달려요", "언덕을 넘자마자 속도를 되찾아요", { a: 25 }], ["h7", "h", "오르내리며 쭉", { y: "o", hl: 2 }, "쉬지 않고 언덕길을 오르내려요", "오르막도 내리막도 편해져요", { a: 20, b: 120 }], ["r1", "r", "10km 페이스", { y: "b", g: "r", mn: 8, mx: 25 }, "10km 대회 페이스로 이어 달려요", "초반에 너무 빨리 나가지 않게 돼요", { a: 20, d: 10 }], ["r2", "r", "5km 페이스, 1km씩", { y: "s", s: [["r", 3, 1, "k", "1km"], ["rest", 0, 2, "m", "휴식"]], k: [2, 5] }, "5km 대회 페이스로 1km씩 달려요", "대회 날 속도를 다리가 기억해요", { a: 25, d: 5 }], ["r3", "r", "하프 페이스", { y: "b", g: "r", mn: 15, mx: 60 }, "21.1km 대회 페이스로 이어 달려요", "하프를 고르게 끝내는 연습이에요", { a: 30, d: 21 }], ["r4", "r", "풀코스 페이스", { y: "b", g: "r", mn: 25, mx: 90 }, "42.2km 대회 페이스로 길게 달려요", "먹고 마시며 달리는 연습도 돼요", { a: 45, d: 42 }], ["r5", "r", "끝을 10km 페이스로", { y: "p", p: [[0.6, "e", 1, "편하게"], [0.4, "r", 3, "10km 페이스"]], mx: 25 }, "편하게 달리다 끝을 대회처럼", "지쳤을 때 대회 페이스를 지키게 돼요", { a: 25, b: 75, d: 10 }], ["r6", "r", "1km씩 번갈아", { y: "s", s: [["r", 3, 1, "k", "1km"], ["e", 1, 1, "k", "편하게 1km"]], k: [2, 6], to: 1 }, "대회 페이스 1km, 편하게 1km", "속도를 바꿔도 흔들리지 않아요", { a: 35, d: 10 }], ["r7", "r", "5km 힘껏", { y: "z", d: 5 }, "몸을 데우고 5km를 힘껏 달려요", "지금 기록을 알고 페이스를 새로 맞춰요", { d: 5 }]].map(([id, g, n, sp, h, w, o]) => ({ id, g, n, sp, h, w, a: "tfhr".includes(g) ? 15 : 5, b: 120, ...o })), cat = (id) => CAT.find((x) => x.id === id);
  const SG = (n, h, m, t, o) => ({ n, h, m: Math.round(m * 1e3) / 1e3, t, ...o }), mn = (v) => v < 1 ? Math.round(v * 60) + "초" : ds(Math.round(v * 60) / 60);
  const base = (m) => m < 20 ? [5, 2] : m < 30 ? [7, 3] : m < 40 ? [8, 4] : [10, 5], bas9 = (m) => [m < 30 ? 5 : 10, 5], lm = (v) => v < 1 ? mn(v) : Math.round(v) + "분";
  const pace = (n, vd, d, pc) => {
    if (pc) return pc;
    const b = vd && b0_(vd, n === "rest" ? "e" : n, d);
    return b ? (b[0] + b[1]) / 2 : 0;
  };
  const KM = { 0.2: 1, 0.4: 2, 0.8: 3, 1: 4, 1.6: 6, 2: 8 }, amt = (st, vd, d, pc) => {
    const [n, , v, u, t] = st;
    if (u !== "k") return [v, t];
    const p = pace(n, vd, d, pc) || { f: 330, t: 375, r: 375 }[n] || 440;
    if (n === "f" && (vd ? p > 360 : !document.querySelector("#app.wide"))) {
      const q = KM[v] || Math.round(v * 4);
      return [q, (t.startsWith("편하게") ? "편하게 " : "") + q + "분"];
    }
    return [p * v / 60, t];
  };
  const slow = (e) => e.sp.s && Array.isArray(e.sp.s[0]) && e.sp.s.some((x) => x[3] === "k");
  const long12 = (e, m, vd, o) => {
    if (m <= 45 || o.u || e.b !== 120 || !"tfhr".includes(e.g) || document.querySelector("#app.wide")) return null;
    for (let k = m - 5; k >= Math.max(20, e.a); k -= 5) {
      const z = bld(e, k, vd, o, bas9(k)) || bld(e, k, vd, o, base(k));
      if (!z) continue;
      if (!z.L || !z.L[0] || z.L[0].n !== "e" || !z.end || !z.end[0]) return null;
      const r = JSON.parse(JSON.stringify(z)), x = m - k, h = Math.ceil(x / 2), g = (q, v) => {
        q.m = Math.round(q.m + v);
        q.t = q.t.replace(/[\d.]+분/, q.m + "분");
      };
      g(r.L[0], h);
      g(r.end[0], x - h);
      r.tot = z.tot + x;
      return r;
    }
    return null;
  };
  function build(e, m, vd, o = {}) {
    vd = nv(vd);
    return bld(e, m, vd, o, bas9(m)) || (o.u && o.u.w != null ? null : bld(e, m, vd, o, base(m))) || long12(e, m, vd, o);
  }
  function bld(e, m, vd, o, b0) {
    const sp = e.sp, u = o.u || {}, d = e.d || me9().dist || 10, pc = o.pc;
    let [w, c] = b0, ov = 0;
    const fx2 = u.w != null;
    if (fx2) w = u.w;
    if (u.c != null) c = u.c;
    const slowly = (v) => v > 0 ? [SG("e", 1, v, (document.querySelector("#app.wide") ? "천천히 " : "조깅 ") + lm(v))] : [], fill = (left2) => {
      ov = left2 >= 18 && !o.big;
      if (left2 < 0.25) return;
      const p = left2 > 5 ? Math.min(5, Math.floor(left2 / 2 + 1e-6)) : 0;
      w += p;
      c = Math.round((c + left2 - p) * 2) / 2;
    };
    if (sp.y === "o") {
      const n2 = e.g === "h" ? "h" : e.g, t = e.g === "h" ? "오르내리기" : P9.NM[e.g];
      return { L: [SG(n2, e.g === "h" ? 3 : 1, m, t, sp.hl ? { hl: sp.hl } : { sl: sp.sl, gr: sp.gr })], tot: m };
    }
    if (sp.y === "w") {
      const r = u.a || sp.r, k = u.r || sp.k;
      let n2 = Math.floor(m / (r + k) + 1e-6);
      if (u.k && m === u.m0) n2 = u.k;
      let left2 = m - n2 * (r + k);
      if (left2 % 1 && n2 > 1 && !u.k) {
        n2--;
        left2 = m - n2 * (r + k);
      }
      if (n2 < (u.k ? 1 : 2) && r < 20 || n2 < 1) return null;
      const f = left2 >= 5 && left2 >= r / 3 ? 0 : left2, x = left2 - f;
      return { L: f >= 1 ? [SG("walk", 0, f, "걷기 " + mn(f))] : [], rep: n2, pair: [SG("run", 1, r, "달리기 " + mn(r)), SG("walk", 0, k, "걷기 " + mn(k))], end: x ? [SG("run", 1, x, "달리기 " + mn(x))] : [], tot: m };
    }
    if (sp.y === "p") {
      const P = sp.p, V2 = P.map((x) => Math.round(m * x[0])), z = P.length - 1;
      V2[z] = Math.min(V2[z], sp.mx || 99);
      V2[0] = m - V2.slice(1).reduce((p, q) => p + q, 0);
      if (e.g === "l" && o.pc) 0;
      return { L: P.map((x, i) => SG(x[1], x[2], V2[i], x[3])), tot: m };
    }
    if (sp.y === "b" && u.k > 1) {
      const r = u.r || 0, n2 = u.k, q = m - w - c - r * (n2 - 1), x = Math.min(u.a || 99, Math.floor(q / n2 * 2) / 2);
      if (x < 1) return null;
      fill(q - x * n2);
      return { L: slowly(w), rep: n2, pair: [SG(sp.g, 3, x, mn(x)), SG("rest", 0, r, "휴식 " + mn(r))], last: 1, end: slowly(c), tot: m };
    }
    if (sp.y === "b") {
      const q = m - w - c, x = u.a ? Math.min(u.a, q) : Math.min(sp.mx, q);
      if (x < (u.a ? 1 : sp.mn)) return null;
      fill(m - w - c - x);
      if (!fx2 && ov) return null;
      return { L: [...slowly(w), SG(sp.g, 3, x, mn(x))], end: slowly(c), tot: m };
    }
    if (sp.y === "v") {
      const r = u.r != null ? u.r : sp.r, n2 = u.k || sp.k[0], q = m - w - c - r * (n2 - 1), x = u.a ? Math.min(u.a, Math.floor(q / n2)) : Math.min(sp.mx, Math.floor(q / n2));
      if (x < (u.a ? 1 : sp.mn)) return null;
      fill(q - x * n2);
      if (!fx2 && ov) return null;
      return { L: slowly(w), rep: n2, pair: [SG(sp.g, 3, x, mn(x)), SG("rest", 0, r, "휴식 " + mn(r))], last: 1, end: slowly(c), tot: m };
    }
    if (sp.y === "z") {
      const x = vd ? P9.tm(P9.DM[sp.d], vd) / 60 : 0;
      if (!x || m - x < 8 || m - x > 25 && !o.big) return null;
      const q = m - x;
      w = q < 12 ? Math.round(q * 2) / 2 : 10;
      c = q < 12 ? 0 : Math.round((q - w) * 2) / 2;
      return { L: [...slowly(w), SG("z", 4, x, P9.DK[sp.d])], end: slowly(c), tot: w + c + x };
    }
    if (sp.y === "x") {
      const st2 = sp.s, a2 = st2[0][2], r = u.r != null ? u.r : st2[1][2], n2 = u.k || (m < 30 ? 4 : 6), x = n2 * (a2 + r), w0 = m - x;
      if (w0 < 8) return null;
      return { L: [SG("e", 1, w0, "편하게")], rep: n2, pair: [SG("f", 4, a2, "20초"), SG("rest", 0, r, "걷기 " + mn(r))], end: [], tot: m };
    }
    if (sp.y === "m") {
      const r = u.r != null ? u.r : sp.r, S2 = sp.s, one = S2.reduce((p, q2) => p + q2, 0) + r * (S2.length - 1), q = m - w - c;
      let n2 = u.k || Math.min(sp.k[1], Math.floor((q + r) / (one + r) + 1e-6));
      if (n2 < 1) return null;
      const x = n2 * one + (n2 - 1) * r;
      if (q - x < -1e-6) return null;
      fill(q - x);
      if (!fx2 && ov) return null;
      const O = [];
      for (let i = 0; i < n2; i++) S2.forEach((v, j) => {
        O.push(SG("f", 4, v, v + "분"));
        if (i < n2 - 1 || j < S2.length - 1) O.push(SG("rest", 0, r, "휴식 " + mn(r), { q: 1 }));
      });
      return { L: [...slowly(w), ...O], end: slowly(c), tot: m, mm: 1 };
    }
    const st = sp.s.map((s, i) => {
      let q = s.slice();
      if (i === 0 && u.a) {
        q[2] = u.a;
        q[3] = u.un || "m";
        q[4] = q[3] === "k" ? km(u.a) : (/^(오르막|계단|잔걸음|빠르게|꾸준히)/.exec(s[4]) || [""])[0];
      } else if (i === sp.s.length - 1 && i && u.r != null && !sp.to) q[2] = u.r;
      return q;
    }), V = st.map((s) => amt(s, vd, d, s[0] === st[0][0] ? pc : 0)), set = V.reduce((p, q) => p + q[0], 0), lr = sp.to ? 0 : V[V.length - 1][0], big2 = sp.f ? 1 : 0;
    if (big2 && !fx2) {
      w = c = 0;
    }
    const hard = V[0][0], cap = { f: 22, t: 42, h: 16, r: 45, e: 99, l: 99 }[st[0][0]] || 30, k1 = u.a || u.k ? 60 : Math.max(sp.k[0], Math.min(sp.k[1], Math.floor(cap / hard + 1e-6)));
    let n = Math.max(0, Math.min(k1, Math.floor((m - w - c + lr) / set + 1e-6)));
    if (u.k && m === u.m0) n = u.k;
    if (n < (u.k ? 1 : sp.k[0])) return null;
    let left = m - w - c - (n * set - lr);
    if (left < -1) return null;
    if (big2 && !fx2) {
      w = Math.max(0, Math.floor(left + 1e-6));
    } else if (!(u.k && m === u.m0)) fill(left);
    if (!fx2 && !o.big && (sp.f ? w > 14 : ov)) return null;
    const nm = (s, v) => {
      const t = v[1];
      if (s[0] === "rest") return t + " " + mn(v[0]);
      if (/분$|초$|m$/.test(t)) return t;
      return (t ? t + " " : "") + mn(v[0]);
    };
    const fn = sp.f || "e";
    return { L: big2 ? w ? [SG(fn, 1, w, P9.NM[fn] + " " + mn(w))] : [] : slowly(w), rep: n, pair: st.map((s, i) => SG(s[0], s[1], V[i][0], nm(s, V[i]))), last: sp.to ? 0 : 1, end: slowly(c), tot: w + c + n * set - lr };
  }
  const km = (v) => v < 1 ? Math.round(v * 1e3) + "m" : v + "km";
  const s0 = P9.segs, t0 = P9.trim, h0 = P9.how;
  P9.segs = (g, m, vd, o = {}) => {
    chk();
    const e = o.i && o.i.v && cat(o.i.v);
    vd = vd && (P9.dvd(o.d || 0) || nv(vd));
    if (!e) return s0(g, m, vd, o);
    return build(e, m, vd, o.i) || near(e, m, vd, o.i);
  };
  const more = (e, m, vd, o) => build(e, m, vd, { ...o, big: 1 }), near = (e, m, vd, o) => more(e, m, vd, o) || s0("wl".includes(e.g) ? e.g : "e", m, vd);
  P9.trim = (x, m) => {
    const e = x.i && x.i.v && cat(x.i.v);
    if (!e) return t0(x, m);
    m = Math.max(5, m);
    const v = x.vd && (P9.dvd(x.dd || 0) || x.vd) || 0, s = build(e, m, v, x.i) || more(e, m, v, x.i);
    if (!s && P9.hard(x.g)) return { ...x, g: "e", i: void 0, m, was: x.was || x.m, wg: x.g };
    return { ...x, m, was: x.was || x.m };
  };
  P9.flat = (s) => {
    if (!s) return [];
    const o = [...s.L];
    for (let i = 0; i < (s.rep || 0); i++) s.pair.forEach((q, j) => {
      if (!(s.last && i === s.rep - 1 && j === s.pair.length - 1)) o.push(q);
    });
    return [...o, ...s.end || []];
  };
  P9.how = (s, g, m) => {
    if (!s || g !== "w" || !s.rep) return h0(s, g, m);
    const z = (s.end || []).find((q) => q.n === "run"), l = (s.L || [])[0], b = l ? `걷기 ${mn(l.m)} 먼저, ` : "", a2 = `${b}달리기 ${mn(s.pair[0].m)}, 걷기 ${mn(s.pair[1].m)}`;
    return z && s.rep === 1 ? `${a2}, 달리기 ${mn(z.m)}` : `${a2}, ${s.rep}회${z ? `, 끝에 달리기 ${mn(z.m)}` : ""}`;
  };
  const tq9 = (x) => {
    if (x.i.v !== "t1" || x.i.u || x.p0 || document.querySelector("#app.wide")) return null;
    const W0 = T9.w0 ? T9.w0(T9.on9()) : "", L = [];
    for (const k in Plan.d) if (k >= TODAY || k >= W0) Plan.d[k].forEach((y) => {
      if (y.k === "run" && y.g === "t" && typeof y.i === "number" && y.i >> 4) L.push([k, y]);
    });
    L.sort((a2, b) => a2[0] < b[0] ? -1 : 1);
    const z = L.find((q) => q[0] >= TODAY) || L[0];
    return z ? T9.sg9(z[1].m === x.m || !window.HDM5 ? { ...z[1], m: x.m } : { ...z[1], ...HDM5(z[1], "t", x.m) }) : null;
  }, sg = (x) => x.i && x.i.v ? tq9(x) || P9.segs(x.g, x.m, x.p0 ? 0 : vd9(), { i: x.i, d: x.dd }) : T9.sg9(x), ent = (x) => x.i && x.i.v ? cat(x.i.v) : null, dd = (x) => {
    const e = ent(x);
    return x.dd || e && e.d || (x.g === "r" ? rd9() : me9().dist) || 10;
  };
  const main = (s) => P9.flat(s).reduce((p, q) => q.n !== "rest" && q.n !== "walk" && (BK[q.n] || 0) > (BK[p.n] || 0) ? q : p, P9.flat(s)[0]);
  const bnd = (x, n, mi) => {
    const vd = x.p0 ? 0 : rv() && (P9.dvd(x.dd || 0) || vd9()), e = ent(x), s = main(sg(x));
    if (mi == null) mi = (P9.flat(sg(x)).find((q) => q.n === n) || {}).m;
    if (x.i && x.i.pc && n === s.n) return [x.i.pc - 10, x.i.pc + 10];
    if (!vd || n === "run" || n === "h" || x.g === "h" && n === "h") return null;
    const b = b0_(vd, n, dd(x), mi);
    if (!b) return null;
    if (e && e.sp.sl) return !wd5() && vk5() && b5("회복주", "e") || [b[1] - 5, b[1] + 45];
    return b;
  };
  const pt = (x, n, mi) => {
    const b = bnd(x, n, mi);
    return b ? N5.pr(b[0], b[1]) : "";
  }, feel = (n) => P9.FEEL[n === "run" ? "w" : n] || P9.FEEL.e;
  const ttl = (x) => {
    const e = ent(x), s = sg(x);
    if (!e) return s.rep > 1 ? `${s.pair[0].t} ${s.rep}회` : P9.NM[x.g];
    if (["s", "v"].includes(e.sp.y) && !e.sp.f && !e.sp.to && s.rep) return `${s.pair[0].t} ${s.rep}회`;
    if (e.sp.y === "w") return `${mn(s.pair[0].m)} 뛰고 ${mn(s.pair[1].m)} 걷기`;
    if (e.sp.to && s.rep) {
      const q = e.sp.s[0];
      return e.n.replace(q[3] === "k" ? km(q[2]) : mn(q[2]), (/[\d.]+k?m$/.exec(s.pair[0].t) || [mn(s.pair[0].m)])[0]);
    }
    return e.n;
  };
  const key = (x) => {
    const s = sg(x), e = ent(x), q = main(s), p = pt(x, q.n);
    if (x.g === "w") return `${s.rep}회, ${feel("w")}`;
    if (e && e.sp.y === "x") return [pt(x, "e") || feel("e"), `20초 ${s.rep}회`].join(", ");
    if (e && e.sp.f) return [pt(x, e.sp.f) || feel(e.sp.f), `1분 ${s.rep}회`].join(", ");
    if (e && e.sp.y === "p") return [`끝 ${mn(s.L[s.L.length - 1].m)}`, pt(x, s.L[s.L.length - 1].n) || feel(s.L[s.L.length - 1].n)].join(", ");
    const r = s.pair && s.pair[s.pair.length - 1];
    return [p || (x.g === "h" ? "숨차게" : feel(q.n)), r && r.n === "rest" && s.rep > 1 ? r.t : s.rep > 1 && e && e.sp.to ? s.rep + "회" : ""].filter(Boolean).join(", ");
  };
  const col = (n) => n === "rest" || n === "walk" ? "color-mix(in srgb,var(--mut) 40%,var(--bg))" : n === "run" ? "var(--e)" : n === "l" ? "var(--l)" : cv(n), HB = [0.24, 0.43, 0.6, 0.78, 1];
  const tx = (t, z = 14) => [...t].reduce((w, c) => w + (/[가-힣]/.test(c) ? z * 0.93 : c === " " ? z * 0.27 : z * 0.58), 0);
  const two = (s) => {
    if (/^(천천히|조깅)/.test(s.t)) return [s.t.slice(0, s.t.indexOf(" ")), lm(s.m)];
    const a2 = s.t.replace(/ ?[\d.]+(분|초)( \d+초)?$/, "").trim(), b = mn(s.m);
    return s.n === "z" || /m$/.test(s.t) ? [s.t, ""] : a2 && a2 !== s.t ? [a2, b] : /(분|초)$/.test(s.t) ? [s.t, ""] : [s.t, b];
  };
  const pth = (x, y, w, h, r, k) => {
    r = Math.min(r, w / 2, h);
    const b = Math.min(4, w / 2);
    return `M${x + b} ${y + h}Q${x} ${y + h} ${x} ${y + h - b}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - b}Q${x + w} ${y + h} ${x + w - b} ${y + h}Z`;
  };
  const wav = (x, w, y, h, n) => {
    let d = `M${x} ${y + h}V${y + h * 0.62}`;
    const k = w / n;
    for (let i = 0; i < n; i++) {
      const a2 = x + k * i;
      d += `C${a2 + k * 0.25} ${y + h * 0.62} ${a2 + k * 0.3} ${y} ${a2 + k * 0.5} ${y}S${a2 + k * 0.75} ${y + h * 0.62} ${a2 + k} ${y + h * 0.62}`;
    }
    return d + `V${y + h}Z`;
  };
  const fx = (v) => +v.toFixed(1);
  function shape(s, x, w, y0, H, prev, sm, hb) {
    const h = Math.max(sm ? 5 : 18, H * (hb || (s.sl ? 0.26 : HB[s.h]))), y = y0 + H - h, c = col(s.n), r = sm ? 3.5 : 10;
    x = fx(x);
    w = fx(w);
    if (s.hl === 2 && s.n === "l") {
      const b = y0 + H, q = [[0, 0.4], [0.16, 0.78], [0.27, 0.5], [0.45, 1], [0.58, 0.55], [0.72, 0.86], [0.86, 0.42], [1, 0.6]];
      return `<path d="M${x} ${b}${q.map((p) => `L${fx(x + w * p[0])} ${fx(b - H * 0.72 * p[1])}`).join("")}L${x + w} ${b}Z" fill="${c}" stroke="${c}" stroke-width="${sm ? 2 : 6}" stroke-linejoin="round"/>`;
    }
    if (s.hl) return `<path d="${wav(x, w, y0 + H - H * (s.hl === 2 ? 0.95 : 0.62), H * (s.hl === 2 ? 0.95 : 0.62), sm ? 3 : 4)}" fill="${c}"/>`;
    if (s.n === "h") {
      const f = sm ? 3 : 12;
      return `<path d="M${x} ${y0 + H}V${y0 + H - f}L${x + w} ${y0 + (sm ? 1 : 3)}V${y0 + H}Z" fill="${c}" stroke="${c}" stroke-width="${sm ? 1.5 : 5}" stroke-linejoin="round"/>`;
    }
    if (s.n === "rest" && prev === "h") {
      const f = sm ? 3 : 12;
      return `<path d="M${x} ${y0 + H}V${y0 + (sm ? 1 : 3)}L${x + w} ${y0 + H - f}V${y0 + H}Z" fill="${c}" stroke="${c}" stroke-width="${sm ? 1.5 : 5}" stroke-linejoin="round"/>`;
    }
    let o = `<path d="${pth(x, fx(y), w, fx(h), r)}" fill="${c}"/>`;
    if (s.gr) {
      let d = "", i = 0;
      for (let q = x + (sm ? 3 : 8); q < x + w - (sm ? 2 : 7); q += sm ? 4 : 8) {
        const z = [0.55, 1, 0.7, 0.45, 0.85, 0.6][i % 6] * (sm ? 6 : 13), n = [-1, 1, 2, -2, 1, -1][i++ % 6] * (sm ? 0.5 : 1.4);
        d += `M${fx(q)} ${fx(y + 2)}L${fx(q + n)} ${fx(y - z)}`;
      }
      o += `<path d="${d}" stroke="${c}" stroke-width="${sm ? 1.6 : 3.2}" fill="none" stroke-linecap="round"/>`;
    }
    if (s.n === "l" && w > (sm ? 14 : 60)) o += `<path d="M${x + (sm ? 5 : 14)} ${fx(y0 + H - (sm ? h / 2 : 9))}H${x + w - (sm ? 5 : 14)}" stroke="var(--bg)" stroke-width="${sm ? 1.6 : 3}" stroke-dasharray="${sm ? "5 4" : "14 10"}" opacity=".85"/>`;
    if (s.n === "r") {
      const f = sm ? 9 : 20, px = x + w - (sm ? 3 : 7);
      o += `<path d="M${px} ${y}v${-f}h${-(sm ? 6 : 15)}l${sm ? 2 : 4} ${f * 0.3}l${-(sm ? 2 : 4)} ${f * 0.3}h${sm ? 6 : 15}" fill="${c}" stroke="${c}" stroke-width="${sm ? 1 : 2}" stroke-linejoin="round"/>`;
    }
    return o;
  }
  function small(s, W = 76, H = 38) {
    const n = Math.min(s.rep || 0, s.pair && s.pair[0].n === "run" ? 3 : 4), F = P9.flat(s.rep ? { ...s, rep: n } : s).filter((q) => q.m > 0), G = 2, wr = F.some((q) => q.n === "run"), A2 = F.map((q) => wr ? Math.max(0.5, q.m ** 0.8) : Math.max(1, Math.sqrt(q.m))), T = A2.reduce((p, q) => p + q, 0), mnw = F.length > 8 ? 2.6 : 4;
    let w = A2.map((v) => v / T * (W - G * (F.length - 1)));
    const lack = w.reduce((p, v) => p + Math.max(0, mnw - v), 0), rich = w.reduce((p, v) => p + Math.max(0, v - mnw), 0);
    w = w.map((v) => v < mnw ? mnw : v - (v - mnw) * lack / rich);
    let x = 0, fl = F.some((q) => q.n === "r") ? 10 : 0;
    return `<svg class="q9v" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${F.map((q, i) => {
      const p = F[i - 1] && F[i - 1].n, hill = q.n === "h" || q.n === "rest" && p === "h", nx = F[i + 1], g = q.n === "h" && nx && nx.n === "rest" ? 0 : G, o = shape(q, x, w[i] + (q.n === "h" && g === 0 ? G : 0), fl, H - fl, p, 1);
      x += w[i] + G;
      return o;
    }).join("")}</svg>`;
  }
  function big(s, W, c) {
    const S1 = s.L.filter((q) => q.m > 0), S3 = (s.end || []).filter((q) => q.m > 0), rp = s.rep > 0, P = rp ? s.pair : [], G = 4, top = s.rep > 1 ? 34 : S1.concat(S3).some((q) => q.n === "r") ? 24 : 8, lo = [...S1, ...S3, ...P].every((q) => q.h <= 1 && !q.hl), A2 = lo ? 70 : s.rep || S1.length > 1 ? 108 : 84, hb = (q) => lo ? q.sl ? 0.4 : q.h ? 0.66 : 0.34 : 0, sing = [...S1, ...S3], ng = sing.reduce((p, q) => p + q.m, 0), gm = P.reduce((p, q) => p + q.m, 0), pad = s.rep > 1 ? 7 : 0;
    const nG = (S1.length ? 1 : 0) + (S3.length ? 1 : 0), gs = !rp ? 0 : !sing.length ? 1 : s.rep > 1 ? Math.max(P.length > 2 ? 0.58 : 0.44, Math.min(0.66, gm / (ng + gm))) : gm / (ng + gm);
    const wide = (L, W0, min) => {
      const T = L.reduce((p, q) => p + q.m, 0) || 1, w0 = W0 - G * (L.length - 1);
      let w = L.map((q) => q.m / T * w0);
      for (let k = 0; k < 4; k++) {
        const lack = w.reduce((p, v) => p + Math.max(0, min - v), 0), rich = w.reduce((p, v) => p + Math.max(0, v - min), 0);
        if (lack < 0.1 || !rich) break;
        w = w.map((v) => v < min ? min : v - (v - min) * Math.min(1, lack / rich));
      }
      return w;
    };
    const gw = rp ? (W - G * nG) * gs : 0, rw = W - gw - (rp ? G * nG : 0), many = sing.length > 5, sw = wide(sing, rw + (rp && S1.length && S3.length ? G : 0) - (rp && S1.length && S3.length ? G : 0), many ? 9 : Math.min(26, rw / sing.length - 4)), pw = wide(P, gw - pad * 2, 34);
    const I = [];
    let x = 0;
    S1.forEach((q, i) => {
      I.push({ q, x, w: sw[i], p: i && S1[i - 1].n });
      x += sw[i] + G;
    });
    let gx = x;
    if (rp) {
      x += pad;
      P.forEach((q, i) => {
        I.push({ q, x, w: pw[i], p: i && P[i - 1].n, g: 1 });
        x += pw[i] + G;
      });
      x += pad;
    }
    S3.forEach((q, i) => {
      I.push({ q, x, w: sw[S1.length + i] });
      x += sw[S1.length + i] + G;
    });
    let o = "";
    if (s.rep > 1) {
      o += `<rect x="${fx(gx)}" y="0" width="${fx(gw)}" height="${top + A2 + 3}" rx="14" fill="${c}" opacity=".13"/><g><rect x="${fx(gx + gw - pad - tx(s.rep + "회", 15) - 16)}" y="6" width="${fx(tx(s.rep + "회", 15) + 16)}" height="24" rx="12" fill="${c}"/><text x="${fx(gx + gw - pad - tx(s.rep + "회", 15) / 2 - 8)}" y="23.500" class="v9n">${s.rep}회</text></g>`;
    }
    const lab = [];
    I.forEach((t, i) => {
      const q = t.q, nx = I[i + 1], [a2, b] = two(q), h = A2 * (hb(q) || HB[q.h]), slope = q.n === "h" || q.n === "rest" && t.p === "h";
      o += shape(q, t.x, t.w + (q.n === "h" && nx && nx.g && nx.q.n === "rest" && !q.hl ? G - 1 : 0), top, A2, t.p, 0, hb(q));
      const wa = tx(a2), wb = tx(b, 13), soft = q.n === "rest" || q.n === "walk", cx = t.x + t.w / 2;
      if (!slope && t.w >= 44 && !q.hl) {
        if (h >= 40 && Math.max(wa, wb) <= t.w - 6) {
          const cy = top + A2 - h / 2 - (q.n === "l" ? 6 : 0);
          o += b ? `<text x="${fx(cx)}" y="${fx(cy - 1.5)}" class="v9X ${soft ? "s" : ""}">${a2}</text><text x="${fx(cx)}" y="${fx(cy + 14)}" class="v9Y ${soft ? "s" : ""}">${b}</text>` : `<text x="${fx(cx)}" y="${fx(cy + 5)}" class="v9X ${soft ? "s" : ""}">${a2}</text>`;
          return;
        }
        if (h >= 22 && wa + wb + 4 <= t.w - 8) {
          o += `<text x="${fx(cx)}" y="${fx(top + A2 - h / 2 + 5)}" class="v9X ${soft ? "s" : ""}">${a2}${b ? " " + b : ""}</text>`;
          return;
        }
      }
      if (q.q) return;
      lab.push({ cx, a: a2, b, w: Math.max(wa, wb) + 4, pr: soft ? 1 : 0 });
    });
    let K = lab.slice();
    const lay = () => {
      K.forEach((l) => l.x = Math.max(l.w / 2, Math.min(W - l.w / 2, l.cx)));
      for (let k = 0; k < 12; k++) for (let i = 1; i < K.length; i++) {
        const ov = K[i - 1].x + K[i - 1].w / 2 + 3 - (K[i].x - K[i].w / 2);
        if (ov > 0) {
          K[i - 1].x -= ov / 2;
          K[i].x += ov / 2;
        }
        K.forEach((l) => l.x = Math.max(l.w / 2, Math.min(W - l.w / 2, l.x)));
      }
      return K.some((l, i) => i && K[i - 1].x + K[i - 1].w / 2 > l.x - l.w / 2 + 1);
    };
    while (K.length && lay()) {
      const i = K.findIndex((l) => l.pr);
      K.splice(i < 0 ? K.length >> 1 : i, 1);
    }
    const by = top + A2;
    K.forEach((l) => {
      o += `<path d="M${fx(l.cx)} ${by + 5}V${by + 9}L${fx(l.x)} ${by + 13}V${by + 15}" class="v9l"/><text x="${fx(l.x)}" y="${by + 29}" class="v9b">${l.a}</text>${l.b ? `<text x="${fx(l.x)}" y="${by + 45}" class="v9c">${l.b}</text>` : ""}`;
    });
    const H = by + (K.length ? K.some((l) => l.b) ? 50 : 34 : 6);
    return `<svg class="q9v" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible" aria-hidden="true">${o}</svg>`;
  }
  class Q9 extends HTMLElement {
    connectedCallback() {
      this.dr();
      this.ro = new ResizeObserver(() => this.dr());
      this.ro.observe(this);
    }
    disconnectedCallback() {
      this.ro && this.ro.disconnect();
    }
    dr() {
      const w = Math.floor(this.clientWidth);
      if (!w || w === this.w0) return;
      this.w0 = w;
      this.style.minHeight = 0;
      this.innerHTML = big(JSON.parse(this.dataset.s), Math.min(w, 620), this.dataset.c);
    }
  }
  customElements.get("r9-sq") || customElements.define("r9-sq", Q9);
  const bigt9 = (x) => `<r9-sq data-c="${cv(x.g)}" data-s="${esc(JSON.stringify(sg(x)))}"></r9-sq>`, sml = (x, w, h) => `<span class="q9k" style="--c:${cv(x.g)}">${small(sg(x), w, h)}</span>`;
  function lines(x) {
    const s = sg(x), L = [], add = (z, n) => {
      const q = L.find((y) => y[0].t === z.t && y[0].n === z.n && s.mm);
      q ? q[1] += n : L.push([z, n]);
    };
    s.L.forEach((z) => add(z, 1));
    (s.pair || []).forEach((z, i) => z.m && add(z, s.last && i === s.pair.length - 1 ? s.rep - 1 : s.rep));
    (s.end || []).forEach((z) => L.push([z, 1]));
    return `<div class="l9 rl9l">${L.filter((q) => q[1] > 0 && q[0].m > 0).map(([z, n]) => {
      const [a2, b] = two(z), r = z.n === "rest" || z.n === "walk", k = /m$/.test(z.t) || z.n === "z", p = r ? "걷거나 아주 천천히" : pt(x, z.n, z.m) || feel(z.n);
      return `<div><i style="background:${col(z.n)}"></i><b>${a2}${k ? ` <small>약 ${mn(Math.round(z.m * 12) / 12)}</small>` : b ? " " + b : ""}${n > 1 ? ` <u>${n}번</u>` : ""}</b><span>${p}</span></div>`;
    }).join("")}</div>`;
  }
  const jo = (s, p, q) => s + (/(분|번)$/.test(s) ? p : q);
  function how9(x) {
    const e = ent(x);
    if (!e) return "";
    const s = sg(x), y = e.sp.y, g = e.g;
    if (!s.rep || !"wvs".includes(y)) return e.h;
    const P = s.pair, vl = (z) => (/[\d.]+k?m$/.exec(z.t) || [mn(z.m)])[0], A2 = vl(P[0]), B = vl(P[P.length - 1]), rs = P[P.length - 1].m > 0 ? `${B} 쉬고 다시` : "쉬지 않고 다시";
    if (y === "w") return A2 === mn(e.sp.r) && B === mn(e.sp.k) ? e.h : `${A2} 천천히 뛰고, ${B} 편하게 걸어요`;
    if (y === "v") return s.rep === 2 && B === mn(e.sp.r) ? e.h : `${A2}씩 ${s.rep}회, 사이에 ${B} 쉬어요`;
    const v0 = (q) => q[3] === "k" ? km(q[2]) : mn(q[2]), S0 = e.sp.s;
    if (A2 === v0(S0[0]) && B === v0(S0[S0.length - 1]) || e.id === "t7" || e.id === "h6") return e.h;
    if (e.id === "e3") return `${jo(A2, "은", "는")} 걸음을 짧고 빠르게, ${jo(B, "은", "는")} 평소대로`;
    if (e.id === "l4") return `${B} 편하게, ${A2} 빠르게를 이어 달려요`;
    if (e.id === "r6") return `대회 페이스 ${A2}, 편하게 ${B}`;
    if (g === "r") return `5km 대회 페이스로 ${A2}씩 달려요`;
    if (g === "h") return e.id === "h5" ? `계단 ${A2} 빠르게, ${B} 걸어서 내려와요` : `오르막 ${A2} 힘 있게, ${B} 내려오며 쉬어요`;
    return `${jo(A2, "을", "를")} 고르게${g === "f" ? " 빠르게" : ""}, ${rs}`;
  }
  return { stamp, hf, CAT, cat, GS, build, how9, lm, sg, ent, dd, ttl, key, big: (x) => window.WK9P && x.g ? WK9P.panel(x) : bigt9(x), small: (x, w, h) => window.WK9P && x.g ? `<span class="q9k" style="--c:${cv(x.g)};width:${w || 92}px">${WK9P.small(x, h || 38)}</span>` : sml(x, w, h), lines: (x) => window.WK9P && x.g ? "" : lines(x), mn, km, pt, main, bnd, slow, pace, near, feel, col, two };
})();
(() => {
  const { CAT, cat, GS, build, lm, ttl, key, big, small, lines, mn, km, main, bnd, slow, sg, pace } = R9, { cv, tabs, dfull, risk, vd9, me9, kn, kd, redo, say9, F9 } = T9;
  const mine9 = () => S.my9 || (S.my9 = []), fv = () => S.fv9 || (S.fv9 = []), Z = { r: "", s: "" };
  const ban = () => S.ad9 ? `<div class="bn9">${ic("cal", 20)}<b class="f1">${dfull(S.ad9)}에 추가</b><button class="ib" aria-label="그만두기" ${a("adx9")}>${ic("x", 20)}</button></div>` : "";
  const star = (k, s = 24, no) => {
    const on = !no && fv().includes(k);
    return `<button class="ib v9s ${on ? "on" : ""}" aria-label="별" aria-pressed="${on}" ${a("fvr9", k)}>${ic("star", s, on)}</button>`;
  };
  A.fvr9 = (k) => {
    // 동작, 횟수, 세트를 고친 헬스는 번호만 적으면 고치기 전 것이 남는다. 고친 그대로 「내 훈련」에(571)
    if (k.startsWith("s.") && cur().n === "sn9" && R9.own9(cur().p)) return A.ssv9();
    const L = fv(), i = L.indexOf(k);
    i < 0 ? L.push(k) : L.splice(i, 1);
    save();
    $$(`[data-a="fvr9|${k}"]`).forEach((e) => {
      const o = document.createElement("div");
      o.innerHTML = star(k);
      e.replaceWith(o.firstChild);
    });
    toast(i < 0 ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 해제했어요");
  };
  const bt = (v) => v < 60 ? `<b>${v}</b>분` : `<b>${Math.floor(v / 60)}</b>시간${v % 60 ? ` <b>${v % 60}</b>분` : ""}`, hm_ = T9.hm9;
  const time = (id, f, v, lo, hi, big_) => `<div class="v9h"><button class="v9p" aria-label="5분 줄이기" ${a(f, -5)}>${ic("minus", 24)}</button><span class="v9m" id="${id}v">${bt(v)}</span><button class="v9p" aria-label="5분 늘리기" ${a(f, 5)}>${ic("plus", 24)}</button></div>${ruler(id, lo, hi, 5, big_, rlb)}`;
  const xr = (e, m, o = {}) => ({ k: "run", g: e.g, m, i: { v: e.id, ...o }, n: P9.NM[e.g], ...e.d ? { dd: e.d } : {} });
  const eb = (e) => e.b === 120 && !document.querySelector("#app.wide") ? 360 : e.b, fit = (e, m) => m >= e.a && m <= eb(e) && build(e, m, vd9(), {});
  const row = (x, k, p, nm) => `<div class="v9r" style="--c:${cv(x.g)}"><button class="v9o" ${a("vo9", JSON.stringify(p))}>${small(x)}<span class="f1"><span class="v9w"><b>${nm || ttl(x)}</b><em>${hm_(x.m)}</em></span><small>${key(x)}</small></span></button>${/\.my\./.test(k) ? "" : star(k)}</div>`;
  const rng = (g) => {
    const M = [];
    for (let m = 5; m <= 360; m += 5) if (CAT.some((e) => e.g === g && fit(e, m))) M.push(m);
    return M;
  };
  const sec = (g, m) => {
    const sn = /* @__PURE__ */ new Set(), vd = vd9(), L = CAT.filter((e) => e.g === g && fit(e, m) && !(!vd && slow(e))).filter((e) => {
      const x = xr(e, m), t = ttl(x) + key(x);
      return sn.has(t) ? 0 : sn.add(t);
    });
    let b = L.map((e) => row(xr(e, m), "r." + e.id, { v: e.id, m })).join("");
    if (!b) {
      const M = rng(g), q = M.reduce((p, v) => Math.abs(v - m) < Math.abs(p - m) ? v : p, M[0]);
      b = `<button class="v9z" ${a("rm99", q)}>${m < M[0] ? `최소 ${hm_(M[0])}이에요` : `최대 ${hm_(M[M.length - 1])}이에요`}<b>${hm_(q)} 보기</b></button>`;
    }
    return `<section style="--c:${cv(g)}"><h2 class="v9g">${T9.til(g, 40)}<span><b>${P9.NM[g]}</b><small>${P9.WHY[g][1]}</small></span></h2>${b}</section>`;
  };
  const myx = (q) => xr(cat(q.v), q.m, { ...q.u ? { u: q.u } : {}, ...q.pc ? { pc: q.pc } : {} });
  const own = () => {
    const M = mine9().filter((q) => q.k === "run"), F = fv().filter((k) => k.startsWith("r.")).map((k) => cat(k.slice(2))).filter(Boolean);
    if (!M.length && !F.length) return "";
    const m = TS.m;
    return `<section><h2 class="v9g"><span class="ztl v9y">${ic("star", 22, 1)}</span><span><b>내 훈련</b></span></h2>${M.map((q) => row(myx(q), "r.my." + q.id, { my: q.id }, esc(q.n))).join("")}${F.map((e) => {
      let q = m;
      if (!fit(e, q)) {
        const L = [];
        for (let i = 5; i <= 360; i += 5) fit(e, i) && L.push(i);
        q = L.reduce((p, v) => Math.abs(v - m) < Math.abs(p - m) ? v : p, L[0] || 30);
      }
      return row(xr(e, q), "r." + e.id, { v: e.id, m: q }, `${P9.NM[e.g]}, ${ttl(xr(e, q))}`);
    }).join("")}</section>`;
  };
  const rlist9 = () => {
    const o = own(), g = Z.r, B = vd9() ? [..."eltfhrw"] : [...GS], G = g && g !== "*" ? [g, ...B.filter((q) => q !== g)] : B;
    return (g === "*" ? o || `<p class="v9e">${ic("star", 22)}별을 누르면 여기에 모여요</p>` : "") + (g && g !== "*" ? "" : g === "*" ? "" : o) + G.map((q) => sec(q, TS.m)).join("") + (g && g !== "*" ? o : "");
  };
  const tile = (k, on, f, pic, n, c) => `<button class="${on ? "on" : ""}" style="--c:${c}" aria-pressed="${on}" ${a(f, k)}>${pic}<b>${n}</b></button>`, ic9 = { w: "walk", e: "talk", l: "road", t: "even", f: "bolt", h: "hill", r: "flag" };
  function runT() {
    if (!Z.rn) {
      Z.rn = 1;
      if (!vd9()) Z.r = "w";
    }
    if (TS.m < 5) TS.m = 30;
    return `<div class="hero v9H">${tabs("run")}${ban()}<h1 class="v9q">낼 수 있는 시간</h1>${time("rm9", "rmn9", TS.m, 5, 360, 30)}</div><div class="pg9 v9P"><div class="v9k">${[...GS].map((g) => tile(g, Z.r === g, "rg9", ic(ic9[g], 26), { r: "레이스", h: "힐", z: "기록 측정" }[g] || P9.NM[g], cv(g))).join("")}${tile("*", Z.r === "*", "rg9", ic("star", 26), "내 훈련", "var(--ink)")}</div><div id="rl9">${rlist9()}</div></div>`;
  }
  A.rmn9 = (d) => {
    TS.mu = 1;
    TS.m = Math.max(5, Math.min(360, TS.m + +d));
    re();
  };
  A.rm99 = (m) => {
    TS.mu = 1;
    TS.m = +m;
    re();
  };
  const keep = (f, h) => {
    const V = view(), g = () => [V, ...V.querySelectorAll("section,div,ul")], S0 = g().map((e, i) => e.scrollTop > 0 ? [i ? e.className : "", e.scrollTop] : 0).filter(Boolean);
    f();
    re();
    S0.forEach(([c, y]) => {
      const e = c ? g().find((q2, i) => i && q2.className === c) : V;
      if (e) e.scrollTop = y;
    });
    if (!lk9 || performance.now() - lk9.t > 400) return;
    const b = [...view().querySelectorAll("button[data-a]")].find((q2) => q2.dataset.a === lk9.a);
    let q = b && b.parentElement;
    if (!b) return;
    const dy = b.getBoundingClientRect().top - lk9.y;
    for (; q && dy; q = q.parentElement) {
      if (q.scrollHeight > q.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(q).overflowY)) {
        q.scrollTop += dy;
        break;
      }
    }
  };
  let lk9 = null;
  addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("button[data-a]");
    lk9 = b ? { a: b.dataset.a, y: b.getBoundingClientRect().top, t: performance.now() } : null;
  }, true);
  A.rg9 = (g) => keep(() => Z.r = Z.r === g ? "" : g);
  A.vo9 = (j) => {
    const p = JSON.parse(j);
    go("rn9", p);
  };
  const px = (p) => {
    if (p.my && !p.v) {
      const q = mine9().find((z) => z.id === p.my);
      if (!q) return null;
      Object.assign(p, { v: q.v, u: q.u && { ...q.u }, pc: q.pc, m: q.m, nm: q.n });
    }
    const e = cat(p.v);
    return xr(e, p.m, { ...p.u ? { u: p.u } : {}, ...p.pc ? { pc: p.pc } : {} });
  };
  const step = (n, v, f, k, sub = "") => `<div class="v9f"><b>${n}</b>${sub}<span><button class="ib" aria-label="${n} 줄이기" ${a(f, k, -1)}>${ic("minus", 20)}</button><em>${v}</em><button class="ib" aria-label="${n} 늘리기" ${a(f, k, 1)}>${ic("plus", 20)}</button></span></div>`;
  const seg2 = (L, on, f) => `<span class="v9x">${L.map(([k, n]) => `<button class="${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a(f, k)}>${n}</button>`).join("")}</span>`;
  const canE = (e) => !("z" === e.sp.y || e.sp.f || e.g === "h" && e.sp.y === "o");
  function frz(p) {
    const e = cat(p.v), s = sg(px(p)), y = e.sp.y;
    if (p.u && p.u.k != null || p.u && "bv".includes(y)) return p.u;
    const u = { ...p.u || {} }, w = s.L[0] && s.L[0].n === "e" ? s.L[0].m : 0, c = s.end && s.end[0] && s.end[0].n === "e" ? s.end[0].m : 0;
    if (y === "w") Object.assign(u, { a: s.pair[0].m, r: s.pair[1].m, k: s.rep });
    else if (y === "b") {
      const F = P9.flat(s), T = F.filter((q) => q.n === e.g), R2 = F.filter((q) => q.n === "rest"), z = F[F.length - 1];
      Object.assign(u, { w, c: z.n === "e" && F.length > 1 ? z.m : 0, a: (T[0] || F[0]).m, ...T.length > 1 ? { k: T.length, r: R2[0] ? R2[0].m : 0 } : {} });
    } else if (y === "v") Object.assign(u, { w, c, a: s.pair[0].m, r: s.pair[1].m, k: s.rep });
    else if (y === "m") Object.assign(u, { w, c, r: e.sp.r, k: Math.round(s.L.filter((q) => q.n === "f").length / e.sp.s.length) });
    else if (y === "x") Object.assign(u, { r: 1, k: s.rep });
    else if (y === "s") {
      const q = e.sp.s[0], k = q[3] === "k" && /m$/.test(s.pair[0].t);
      Object.assign(u, { w, c, a: k ? q[2] : s.pair[0].m, un: k ? "k" : "m", k: s.rep, ...e.sp.to ? {} : { r: s.pair[s.pair.length - 1].m } });
    }
    return p.u = u;
  }
  const UK = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.6, 2, 3, 4, 5], UM = [1 / 6, 1 / 3, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30], nxt = (L, v, d) => {
    let i = L.findIndex((x) => x >= v - 1e-6);
    if (i < 0) i = L.length - 1;
    if (d < 0 && L[i] > v + 1e-6) return L[Math.max(0, i - 1)];
    return L[Math.max(0, Math.min(L.length - 1, i + (L[i] > v + 1e-6 && d > 0 ? 0 : d)))];
  };
  const sum = (p) => {
    const e = cat(p.v), u = p.u, y = e.sp.y;
    if (y === "x") return;
    if (!u) return;
    if (y === "w") p.m = Math.ceil(u.k * (u.a + u.r) - 1e-6);
    else if (y === "b") p.m = Math.ceil(u.w + u.c + (u.k > 1 ? u.k * u.a + (u.k - 1) * (u.r || 0) : u.a));
    else if (y === "v") p.m = Math.ceil(u.w + u.c + u.k * u.a + (u.k - 1) * u.r);
    else if (y === "m") p.m = Math.ceil(u.w + u.c + u.k * e.sp.s.reduce((q, v) => q + v, 0) + (u.k * e.sp.s.length - 1) * u.r);
    else {
      u.m0 = p.m = 999;
      p.m = u.m0 = Math.round(build(e, 999, vd9(), { u, pc: p.pc }).tot);
    }
    if (u.k != null) u.m0 = p.m;
    p.m = Math.max(1, p.m);
  };
  A.ve9 = (k, d) => {
    const p = cur().p, e = cat(p.v);
    d = +d;
    if (k === "km") {
      const c = mid(p), v = p.m * 60 / c, n = Math.max(1, Math.min(60, d > 0 ? Math.floor(v + 0.95) : Math.ceil(v - 0.95)));
      p.m = Math.max(5, Math.min(360, Math.round(n * c / 60)));
      p.kf = n;
      return keep(() => 0);
    }
    if (k === "pc") {
      p.pc = Math.max(150, Math.min(720, (p.pc || Math.round(mid(p) / 5) * 5) + 5 * d));
      if (e.sp.s) frz(p);
      sum(p);
      return keep(() => 0);
    }
    const u = frz(p);
    if (k === "w") u.w = Math.max(0, Math.min(40, d > 0 ? Math.floor(u.w) + 1 : Math.ceil(u.w) - 1));
    if (k === "c") u.c = Math.max(0, Math.min(30, d > 0 ? Math.floor(u.c) + 1 : Math.ceil(u.c) - 1));
    if (k === "k") u.k = Math.max(e.sp.y === "b" ? 2 : 1, Math.min(30, u.k + d));
    if (k === "r") u.r = Math.max(e.sp.y === "w" ? 0.5 : 0, Math.min(10, u.r + 0.5 * d));
    if (k === "a") u.a = e.sp.y === "b" ? Math.max(1, Math.min(120, u.a + (u.a < 10 && d < 0 || u.a < 10 ? 1 : 5) * d)) : nxt(u.un === "k" ? UK : UM, u.a, d);
    sum(p);
    keep(() => 0);
  };
  A.vu9 = (un) => {
    const p = cur().p, u = frz(p);
    if (u.un === un) return;
    const c = mid(p) || 300;
    u.a = un === "k" ? nxt(UK, u.a * 60 / c, 1) : nxt(UM, Math.round(u.a * c / 60 * 2) / 2, 1);
    u.un = un;
    sum(p);
    keep(() => 0);
  };
  A.vc9 = (k) => {
    const p = cur().p;
    p.pc = k === "me" ? Math.round(mid(p) / 5) * 5 : 0;
    if (cat(p.v).sp.s) frz(p);
    sum(p);
    keep(() => 0);
  };
  const mid = (p) => {
    const x = px(p), b = bnd({ ...x, i: { ...x.i, pc: p.pc } }, main(sg(x)).n);
    return b ? (b[0] + b[1]) / 2 : 0;
  };
  A.vm9 = (d) => {
    const p = cur().p, e = cat(p.v), b = e.a, m0 = p.m;
    delete p.kf;
    for (let m = p.m + +d; m >= 5 && m <= 360; m += +d) {
      const u = p.u && { ...p.u };
      if (u) {
        if (e.sp.y !== "b") delete u.k;
        if (!canE(e)) 0;
        if (build(e, m, vd9(), { u, pc: p.pc })) {
          p.u = e.sp.y === "s" || e.sp.y === "w" ? u : u;
          p.m = m;
          break;
        }
      } else if (m >= e.a && m <= eb(e) && build(e, m, vd9(), { pc: p.pc })) {
        p.m = m;
        break;
      }
    }
    if (p.m === m0) return toast(+d > 0 ? `최대 ${hm_(m0)}이에요` : `최소 ${hm_(m0)}이에요`);
    keep(() => 0);
  };
  const edp = (p, x) => {
    const e = cat(p.v), y = e.sp.y, s = sg(x), h = main(s), u = p.u || {}, f = (k, n, v, sb) => step(n, v, "ve9", k, sb), w = s.L[0] && s.L[0].n === "e" && !"op".includes(y) ? s.L[0].m : 0, z9 = P9.flat(s), c = s.end && s.end[0] && s.end[0].n === "e" ? s.end[0].m : y === "b" && z9.length > 2 && z9[z9.length - 1].n === "e" ? z9[z9.length - 1].m : 0, O = [], vd = vd9(), pp = bnd(x, h.n);
    if ("bvsm".includes(y)) O.push(f("w", "앞 조깅", mn(w)));
    if (y === "w") O.push(f("a", "달리기", mn(s.pair[0].m)), f("r", "걷기", mn(s.pair[1].m)), f("k", "횟수", s.rep + "회"));
    if (y === "b") {
      O.push(f("a", P9.NM[e.g], mn(h.m)));
      const T = z9.filter((q) => q.n === e.g), R2 = z9.find((q) => q.n === "rest");
      if (T.length > 1) O.push(f("k", "횟수", T.length + "회"), f("r", "휴식", mn(R2 ? R2.m : 0)));
    }
    if (y === "v") O.push(f("a", "꾸준히", mn(h.m)), f("k", "횟수", s.rep + "회"), f("r", "휴식", mn(s.pair[1].m)));
    if (y === "s") {
      const k = /m$/.test(s.pair[0].t);
      O.push(f("a", e.g === "h" ? "오르기" : P9.NM[e.g], k ? s.pair[0].t : mn(s.pair[0].m), vd && e.g !== "h" && e.sp.s.length < 3 ? seg2([["k", "거리"], ["m", "시간"]], k ? "k" : "m", "vu9") : ""), f("k", "횟수", s.rep + "회"));
      if (!e.sp.to) {
        const r = s.pair[s.pair.length - 1];
        O.push(f("r", e.g === "h" ? "내려오기" : "휴식", mn(r.m)));
      }
    }
    if (y === "m") O.push(f("k", "횟수", Math.round(s.L.filter((q) => q.n === "f").length / e.sp.s.length) + "회"), f("r", "휴식", mn(s.L.find((q) => q.n === "rest").m)));
    if (y === "x") O.push(f("k", "횟수", s.rep + "회"));
    if ("bvsm".includes(y)) O.push(f("c", "뒤 조깅", mn(c)));
    if (y === "o" && pp) O.push(f("km", "거리", ((v) => `${Number.isInteger(v) ? v : v.toFixed(1)}km`)(p.kf || Math.round(x.m * 600 / ((pp[0] + pp[1]) / 2)) / 10)));
    if (pp) O.push(`<div class="v9f"><b>페이스</b>${seg2([["rc", "내 기록으로"], ["me", "직접"]], p.pc ? "me" : "rc", "vc9")}</div>` + (p.pc ? f("pc", "1km에", P9.ms(p.pc)) : ""));
    return `<div class="v9E"><div class="v9S">${small(x, 112, 40)}<span><b>${bt(x.m)}</b><small>${ttl(x)}</small></span></div>${O.join("")}<button class="btn" ${a("vsv9")}>${p.my ? "고친 대로 저장" : "「내 훈련」으로 저장"}</button></div>`;
  };
  A.vsv9 = () => {
    const p = cur().p, x = px(p), q = p.my && mine9().find((z) => z.id === p.my);
    if (q) {
      Object.assign(q, { u: p.u, pc: p.pc, m: p.m });
      save();
      p.ed = 0;
      re();
      return toast("저장했어요");
    }
    const n = `${P9.NM[x.g]} ${ttl(x)}`.slice(0, 18);
    sheet(`<div class="p s9"><h2 class="h2">이름</h2><input class="v9i" id="v9i" maxlength="18" aria-label="훈련 이름" value="${esc(n)}"><button class="btn mt9" ${a("vsn9")}>저장</button></div>`);
  };
  A.vsn9 = () => {
    const p = cur().p, x = px(p), n = ($("#v9i").value || "").trim() || ttl(x), id = "m" + Date.now().toString(36);
    mine9().unshift({ id, k: "run", v: p.v, u: p.u, pc: p.pc, m: p.m, n });
    p.my = id;
    p.nm = n;
    p.ed = 0;
    closeSheet();
    save();
    re();
    toast("「내 훈련」에 저장했어요");
  };
  A.vrm9 = (id) => {
    const L = mine9(), i = L.findIndex((q2) => q2.id === id), q = L[i];
    L.splice(i, 1);
    save();
    stack.length > 1 && stack.pop();
    paint("");
    toast("삭제했어요", () => {
      mine9().splice(i, 0, q);
      save();
    });
  };
  A.ved9 = () => keep(() => cur().p.ed = !cur().p.ed);
  const longest = () => Math.max(30, +(S.me9 || {}).max || 0, ...Object.keys(Plan.d).filter((k) => k >= kd(-30) && k < TODAY).flatMap((k) => Plan.d[k].filter((y) => y.k === "run" && y.done).map((y) => y.did || y.m)));
  const warn = (t) => t ? `<p class="v9a">${ic("alert", 20)}<span>${t}</span></p>` : "";
  const NC = { k: "", L: [] }, nck = () => (S.sd || "서울") + plg() + "|" + (S.place || "");
  const ncl = async () => {
    await Promise.all([M9.load(), M9.dongs(), M9.courses()]);
    const k = nck();
    if (NC.k === k) return;
    const b = MX9.bb("r5"), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, u = (b[2] - b[0]) / 10;
    NC.L = M9.cl.map((c) => [Math.hypot(c.cx - x, c.cy - y) / u, c]).filter((q) => q[0] < 20).sort((p, q) => p[0] - q[0]).map((q) => q[1]);
    NC.k = k;
  };
  const crs = (g) => {
    if (!document.querySelector("#app.wide")) return "";
    if (NC.k === nck()) return crl(g);
    NC.p = NC.p || ncl().then(() => {
      const E = document.querySelectorAll(".nc9");
      E.forEach((e) => e.outerHTML = crl(e.dataset.g));
      if (!E.length && document.querySelector("#app.wide")) {
        re();
        document.querySelector("#hubx") && typeof G9 !== "undefined" && G9.draw();
      }
    }).catch((e) => console.warn("코스", e)).finally(() => NC.p = 0);
    return `<div class="nc9" data-g="${g}"></div>`;
  };
  const crl = (g) => {
    const f = CP[{ w: "e", r: "t" }[g] || g] || (() => 1), L = NC.L, M = [...L.filter(f), ...L].filter((c, i, Q) => Q.indexOf(c) === i).slice(0, 3);
    return M.length ? `<h2 class="v9t2">내 근처 코스</h2><div class="hs v9c">${M.map((c) => ccard(c, () => a("crs2", COURSES.indexOf(c)))).join("")}</div>` : "";
  };
  const foot = (f1, f2) => `<div class="fix v9F"><button class="btn gh" ${f1}>${ic("cal", 20)}추가</button><button class="btn go" ${f2}>${ic("play", 20, 1)}지금 시작</button></div>`;
  R.rn9 = (p) => {
    const x = px(p);
    if (!x) return top_("");
    const e = cat(p.v), mx = longest(), lim = Math.max(mx + 5, P9.f5(mx * 1.1)), rk = risk({ ...x, u: "?" }, S.ad9 || TODAY), nm = p.nm || "";
    return `<div class="v9D" style="--c:${cv(e.g)}"><div class="v9T"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"></span>${p.my ? "" : star("r." + e.id)}</div>${ban()}<div class="v9N">${T9.til(e.g, 54)}<div class="f1"><h1>${nm ? esc(nm) : P9.NM[e.g]}</h1><p>${nm ? P9.NM[e.g] + ", " : ""}${ttl(x)}</p></div></div><div class="v9M"><button class="v9p" aria-label="5분 줄이기" ${a("vm9", -5)}>${ic("minus", 22)}</button><span class="v9m">${bt(x.m)}</span><button class="v9p" aria-label="5분 늘리기" ${a("vm9", 5)}>${ic("plus", 22)}</button></div><div class="v9B">${big(x)}</div></div>
<div class="pg9 v9I" style="--c:${cv(e.g)}">${lines(x)}<div class="v9d"><p>${R9.how9(x)}</p><p>${e.w}</p>${P9.ALSO[e.g] ? `<small>${P9.ALSO[e.g]}${/[가-힣]$/.test(P9.ALSO[e.g]) && (P9.ALSO[e.g].charCodeAt(P9.ALSO[e.g].length - 1) - 44032) % 28 ? "이라고" : "라고"}도 해요</small>` : ""}</div>${warn(rk)}${warn(x.m > lim && document.querySelector("#app.wide") ? `최근 가장 긴 ${hm_(mx)}보다 많이 길어요` : "")}${canE(e) ? `<button class="v9u" aria-expanded="${!!p.ed}" ${a("ved9")}>${ic("tune", 20)}<b>수정</b>${ic(p.ed ? "up" : "down", 18)}</button>${p.ed ? edp(p, x) : ""}` : ""}${p.my ? `<button class="tx9 d0" ${a("vrm9", p.my)}>삭제</button>` : ""}${crs(e.g)}</div><div style="height:96px"></div>${foot(a("vad9"), a("vgo9"))}`;
  };
  const pay = (x) => ({ g: x.g, i: JSON.parse(JSON.stringify(x.i)), n: x.n, ...x.dd ? { dd: x.dd } : {} });
  A.vad9 = () => {
    const x = px(cur().p);
    LA.x = null;
    T9.add9("run", P9.LID[x.g], x.m, pay(x));
    fixW();
  };
  A.vgo9 = () => {
    const x = px(cur().p);
    A.once9 ? A.once9("run", P9.LID[x.g], x.m, pay(x)) : Run.begin({ n: P9.LID[x.g], m: x.m, x });
  };
  const SC = [["all", "전신", "기초 체력", "rn", "squat"], ["low", "하체", "다리 힘, 무릎 보호", "glute+thigh", "lunge"], ["glu", "엉덩이", "앞으로 미는 힘", "glute", "bridge"], ["clf", "종아리", "탄력, 발목 안정", "calf", "calf"], ["cor", "코어", "자세 유지, 허리 보호", "core", "plank"], ["up", "상체", "어깨와 팔, 바른 자세", "up", "pushup"], ["saf", "부상 예방", "무릎, 발목, 골반", "safe", "sldl"]], sc = (k) => SC.find((q) => q[0] === k);
  const ST = [["a1", "all", "기본", "", "squat sldl calf plank bridge lunge bandw sideplank calfb birddog slbr toe", "다리부터 배까지 차례로 해요", "달리기에 쓰는 힘을 고루 키워요"], ["a2", "all", "입문", "calm", "squat bridge calf birddog plank toe bandw goodm", "쉬운 동작만, 넉넉히 쉬면서", "자세를 익히고 다치지 않게 시작해요"], ["a3", "all", "서서", "", "squat calf goodm bandw lunge kneeup toe sldl armdrv calfb", "눕지 않아서 밖에서도 할 수 있어요", "한 발로 서는 균형이 좋아져요"], ["a4", "all", "서킷", "puff", "squat kneeup pushup plank calf bandw bridge lunge sideplank superm", "조금만 쉬고 바로 다음 동작", "힘과 숨을 한 번에 키워요"], ["a5", "all", "버티기", "", "plank squat sideplank birddog calf bridge superm bandw", "버티는 동작을 섞어 천천히", "긴 달리기 뒤쪽에 자세가 남아요"], ["l1", "low", "기본", "", "squat lunge goodm bridge bandw calf sldl", "앞쪽과 뒤쪽 허벅지를 번갈아 써요", "내리막과 착지에 강해져요"], ["l2", "low", "고강도", "pow", "squat lunge sldl slbr calf goodm bridge", "횟수는 적게, 한 번을 힘 있게", "땅을 세게 밀어 보폭이 살아나요"], ["l3", "low", "오르막 대비", "", "lunge calf squat slbr calfb bridge goodm", "밀어 올리는 동작만 모았어요", "오르막에서 다리가 덜 무거워요"], ["l4", "low", "서킷", "puff", "squat bandw goodm lunge bridge calf toe", "쉬는 시간을 줄여 이어서 해요", "지친 다리로도 버티게 돼요"], ["l5", "low", "저강도", "calm", "squat bridge calf bandw goodm toe", "쉬운 동작을 천천히", "힘든 달리기 앞날에도 부담이 적어요"], ["g1", "glu", "기본", "", "bridge bandw squat sldl sideleg slbr lunge", "엉덩이를 꽉 조이고 잠깐 멈춰요", "뒤로 차는 힘이 살아나요"], ["g2", "glu", "옆엉덩이", "", "sideleg bandw sideplank sldl slbr", "옆으로 여는 동작을 모았어요", "뛸 때 골반이 좌우로 안 흔들려요"], ["g3", "glu", "누워서", "", "bridge sideleg birddog superm slbr sideplank", "매트 하나로 끝까지 해요", "무릎에 무게가 안 실려 편해요"], ["g4", "glu", "고강도", "pow", "sldl slbr lunge bridge squat", "한 발씩 힘 있게", "빠르게 달릴 때 밀어 주는 힘이 커져요"], ["c1", "clf", "기본", "", "calf toe calfb sldl", "끝까지 올리고 천천히 내려요", "발목이 튼튼해지고 발이 가벼워져요"], ["c2", "clf", "발목 균형", "", "kneeup sldl calf toe bandw calfb", "한 발로 서는 동작부터 해요", "울퉁불퉁한 길에서 덜 삐어요"], ["c3", "clf", "저강도", "calm", "calf toe calfb", "짧게, 자주 하기 좋아요", "종아리가 뭉치지 않게 도와요"], ["o1", "cor", "기본", "", "plank birddog sideplank superm deadbug kneeup", "배, 옆구리, 등을 돌아가며 써요", "허리가 곧게 서고 숨이 편해져요"], ["o2", "cor", "버티기", "", "plank sideplank birddog superm", "움직이지 않고 자세를 지켜요", "오래 달려도 몸이 안 구부러져요"], ["o3", "cor", "허리 편하게", "calm", "birddog deadbug bridge sideplank plank", "허리에 무리가 적은 동작만", "오래 앉아 있던 날 좋아요"], ["o4", "cor", "서킷", "puff", "kneeup plank deadbug sideplank pushup birddog", "쉬는 시간을 줄여 이어서 해요", "빠르게 달릴 때 몸통이 버텨 줘요"], ["u1", "up", "어깨와 팔", "", "armdrv pushup superm plank birddog sideplank", "팔을 크게 젓고 어깨를 받쳐 줘요", "팔이 박자를 잡아 다리가 따라와요"], ["u2", "up", "곧은 자세", "", "superm goodm plank birddog armdrv", "가슴을 펴고 등을 세워요", "굽은 어깨가 펴져 숨이 깊어져요"], ["u3", "up", "밀기", "pow", "pushup plank superm armdrv birddog", "가슴부터 천천히 내려가요", "끝까지 팔이 안 처져요"], ["s1", "saf", "전체", "", "bandw sldl calfb toe sideplank slbr birddog lunge sideleg", "무릎, 발목, 골반을 한 번에", ""], ["s2", "saf", "무릎", "", "sideleg squat bridge bandw calf slbr", "무릎을 잡아 주는 엉덩이와 허벅지", "무릎이 안으로 안 무너져요"], ["s3", "saf", "발목", "", "toe calf bandw calfb sldl", "앞뒤와 옆을 모두 써요", "발목을 삐는 일이 줄어요"], ["s4", "saf", "정강이", "calm", "toe calf calfb squat goodm", "발끝을 천천히 들고 내려요", "처음 달릴 때 앞쪽이 덜 아파요"], ["s5", "saf", "골반", "", "sideleg sideplank bandw birddog slbr sldl", "옆으로 버티는 힘을 길러요", "허리와 무릎까지 함께 편해져요"]].map(([id, c, n, v, L, h, w]) => ({ id, c, n, v, L: L.split(" "), h, w })), se = (id) => ST.find((q) => q.id === id);
  const H4 = ["lunge", "sldl", "slbr", "calfb"], MK = {};
  const vl9 = (k, f) => {
    const v = sbase(k) * f;
    return MOVES[k].hold ? Math.max(15, Math.min(60, Math.round(v / 5) * 5)) : EVEN.includes(k) ? Math.max(6, Math.round(v / 2) * 2) : Math.max(5, Math.round(v));
  }, RS = { calm: [1.3, 0.85, 60], puff: [0.6, 1.1, 30], pow: [1.6, 0.75, 75] };
  const fit9 = (m, L, v, mx = 5) => {
    const [ur, us, top] = RS[v] || [1, 1, 60], r0 = Math.min(top, Math.max(15, srs(m) * ur)), ni = Math.min(L.length, 2 + m / 6);
    let B = null;
    for (let n = Math.min(3, L.length); n <= L.length; n++) {
      const mv = sord(L.slice(0, n));
      for (let rd = 1; rd <= mx; rd++) for (const f of [0.75, 0.85, 1, 1.15, 1.3]) {
        const q = mv.map((k) => ({ k, v: vl9(k, f) })), g = rd * n - 1, rs = Math.round((m * 60 - xsec(q, rd, 0)) / Math.max(1, g));
        if (rs < 15 || rs > top) continue;
        const c = 2 * Math.abs(f - us) + Math.abs(rs - r0) / 22 + 0.3 * Math.abs(rd - (m > 17 ? 3 : 2)) + 0.14 * Math.abs(n - ni);
        if (!B || c < B.c) B = { c, q, rd };
      }
    }
    return B;
  };
  const str9 = (m, by, g, B) => {
    const id = xstr(m, by, g, B.q.map((z) => z.k), { ...Object.fromEntries(B.q.map((z) => [z.k, z.v])), rd: B.rd }), x = SET(id);
    return x.m === m && Math.round(xsec(x.q, x.rd, x.rs) / 60) === m ? id : "";
  };
  const B5 = {};
  ST.forEach((e) => B5[e.c] = B5[e.c] || e.id);
  function sid(e, m, any) {
    const sd = any ? any === 2 : sdo(); // any 1 = 바닥 포함, 2 = 서서만(QR은 설정과 상관없이 보낸 그대로)
    const nw = hez().length && e.v !== "pow" && e.id !== "l3", K = [e.id, m, nw ? 1 : 0, S.who, S.hl || 0, sd ? 1 : 0].join();
    if (MK[K] != null) return MK[K];
    let L = (sd && B5[e.c] === e.id ? sdl(sc(e.c)[3]) : e.L).filter(mvk);
    if (sd) L = L.filter((k) => !flr(k));
    if (sd && (L.length < 3 || B5[e.c] !== e.id && L.length * 2 < e.L.length)) return MK[K] = ""; // 절반 넘게 빠지면(버티기, 누워서) 이름과 달라져 숨긴다
    if (nw) {
      const q = L.filter((k) => !H4.includes(k));
      if (q.length >= 3) L = q;
    }
    const G = sc(e.c)[3], [by, g] = e.id === "l5" ? ["u", "first"] : G === "safe" ? ["u", "safe"] : e.v ? ["v", (G === "rn" ? "all" : G) + "-" + e.v] : ["p", G], B = fit9(m, L, e.v);
    if (B && e.v === "calm") B.q.sort((p, q) => (q.k === "calf") - (p.k === "calf"));
    MK[K] = B ? str9(m, by, g, B) : "";
    if (MK[K]) SET(MK[K]).n = snm(e);
    return MK[K];
  }
  const srng = (e) => {
    const o = [];
    for (let m = 5; m <= 60; m += 5) if (sid(e, m)) o.push(m);
    return o;
  }, nr = (M, m) => M.reduce((p, v) => Math.abs(v - m) < Math.abs(p - m) ? v : p, M[0]);
  // 「기본」은 목록, 시작 화면, PC와 같은 것(R9.bs). 긴 시간도 동작을 더해 고른 시간대로 만든다(571: 60분을 골랐는데 30분이 열리던 것)
  const sidb = (e, m) => B5[e.c] === e.id ? bs(e.c, m) : sid(e, m), srgb = (e) => {
    const o = [];
    for (let m = 5; m <= 60; m += 5) {
      const i = sidb(e, m);
      if (i && SET(i).m === m) o.push(m);
    }
    return o;
  }, sidn = (e, m) => sidb(e, m) || (srng(e).length ? sid(e, nr(srng(e), m)) : sid(e, m, 1) || sid(e, 20, 1));
  const snm = (e) => `${sc(e.c)[1]} ${e.n}`, vw = (z) => `${MOVES[z.k].side ? "한쪽 " : ""}${z.v}${MOVES[z.k].hold ? "초" : "회"}${MOVES[z.k].side ? "씩" : ""}`, mus = (k) => [...new Set(MOVES[k].tint.map(RN))].slice(0, 2).join(", ");
  const man = (k, s) => {
    let h = "";
    try {
      h = window.M90 && M90.still ? M90.still(k, s) : "";
    } catch {
    }
    return `<span class="v9j" style="width:${s}px;height:${s}px">${h || m3(k)}</span>`;
  };
  const nms = (x) => {
    let s = "";
    for (const z of x.q) {
      const n = MOVES[z.k].n, q = s ? s + ", " + n : n;
      if (q.length > 15 && s) break;
      s = q;
    }
    return s;
  };
  const srow = (e, m) => {
    const id = sid(e, m);
    if (!id) return "";
    const x = SET(id);
    return srw(x, "s." + e.id, { e: e.id, m: x.m }, e.n, man(((k) => (srow.u.add(k), k))((x.q.find((z) => !srow.u.has(z.k)) || x.q[0]).k), 68), e.h);
  };
  const srw = (x, k, p, n, pic, h) => `<div class="v9r st"><button class="v9o" ${a("so9", JSON.stringify(p))}>${pic}<span class="f1"><span class="v9w"><b>${n}</b><em>${x.m}분</em></span><small>동작 ${x.q.length}개, ${x.rd}세트${fln(x) ? `, 눕는 동작 ${fln(x)}개` : ""}</small><small>${h || nms(x)}</small></span></button>${/\.my\./.test(k) ? "" : star(k)}</div>`;
  const ssec = (q, m) => {
    srow.u = /* @__PURE__ */ new Set();
    const sn = /* @__PURE__ */ new Set(), E = ST.filter((e) => e.c === q[0]);
    let b = E.filter((e) => {
      const i = sid(e, m), k = i && i.split("~")[1];
      return !i || sn.has(k) ? 0 : sn.add(k);
    }).map((e) => srow(e, m)).join("");
    if (!b) {
      const M = [...new Set(E.flatMap(srng))].sort((p, v2) => p - v2), v = nr(M, m);
      b = `<button class="v9z" ${a("sm98", v)}>${m < M[0] ? `${M[0]}분부터` : `${M[M.length - 1]}분이면 충분해요`}<b>${v}분 보기</b></button>`;
    }
    return `<section style="--c:var(--s)"><h2 class="v9g"><span class="v9jt">${man(q[4], 44)}</span><span><b>${q[1]}</b><small>${q[2]}</small></span></h2>${b}</section>`;
  };
  const sown = () => {
    const M = mine9().filter((q) => q.k === "str"), F = fv().filter((k) => k.startsWith("s.")).map((k) => se(k.slice(2))).filter(Boolean);
    return M.length || F.length ? `<section><h2 class="v9g"><span class="ztl v9y">${ic("star", 22, 1)}</span><span><b>내 훈련</b></span></h2>${M.map((q) => {
      const x = SET(q.sid);
      return srw(x, "s.my." + q.id, { my: q.id }, esc(q.n), man(x.q[0].k, 68));
    }).join("")}${F.map((e) => {
      const x = SET(sidn(e, smn()));
      return srw(x, "s." + e.id, { e: e.id, m: x.m }, snm(e), man(x.q[0].k, 68));
    }).join("")}</section>` : "";
  };
  const smn = () => Math.max(5, Math.min(60, P9.r5(XS.m || 20)));
  const slist9 = () => {
    const o = sown(), g = Z.s, m = smn(), G = g && g !== "*" ? [sc(g), ...SC.filter((q) => q[0] !== g)] : SC;
    return (g === "*" ? o || `<p class="v9e">${ic("star", 22)}별을 누르면 여기에 모여요</p>` : g ? "" : o) + G.map((q) => ssec(q, m)).join("") + (g && g !== "*" ? o : "");
  };
  function strT() {
    const m = smn();
    return `<div class="hero v9H">${tabs("str")}${ban()}<h1 class="v9q">낼 수 있는 시간</h1>${time("sm9", "smn9", m, 5, 60, 10)}</div><div class="pg9 v9P"><div class="v9k st">${SC.map((q) => tile(q[0], Z.s === q[0], "sg9", window.M90 && M90.part ? `<span class="v9j" style="width:46px;height:46px">${M90.part(q[0])}</span>` : man(q[4], 46), q[1], "var(--s)")).join("")}${tile("*", Z.s === "*", "sg9", `<span class="v9j v9jz">${ic("star", 26)}</span>`, "내 훈련", "var(--ink)")}</div><button class="btn gh bd9" ${a("bd9")}>${ic("tune", 22)}부위 선택</button>${sdb()}<div id="sl9">${slist9()}</div></div>`;
  }
  const CK = { all: "all", glute: "glu", thigh: "low", calf: "clf", core: "cor", up: "up" }, B9 = { k: "" }, bmv = (k, f = () => 1) => SMV().filter((m) => f(m) && (MOVES[m].tint.includes(k) || k === "arms" && MOVES[m].tint.includes("shoulders") || k === "inner" && (m === "squat" || m === "lunge"))).sort((x, y) => (MOVES[y].tint[0] === k) - (MOVES[x].tint[0] === k)).slice(0, 6), bdl = () => {
    const k = B9.k, q = k && M90.muscles.find((z) => z.k === k), L = k ? bmv(k) : [], w = k && bdm(k);
    return `<div class="bd9c">${M90.muscles.map((z) => `<button class="${z.k === k ? "on" : ""}" aria-pressed="${z.k === k}" ${a("bdk9", z.k)}>${z.n}</button>`).join("")}</div>${q ? `<h3 class="bd9h">${q.n}<small>${q.w}</small></h3><div class="v9G">${L.map((m) => `<button ${a("bdm9", m)}>${man(m, 84)}<b>${MOVES[m].n}</b></button>`).join("")}</div>${w ? `<button class="btn mt9" ${a("bdg9")}>${q.n} ${w.m}분 만들기</button>` : `<button class="btn mt9" disabled>눕는 동작만 있어요</button>`}` : ""}`;
  };
  if (!WP.str.includes("innst")) WP.str.push("innst");
  A.bd9 = () => {
    sheet(`<div class="p s9"><h2 class="h2">부위 선택</h2><div class="bd9b" id="bd9b"></div><div id="bd9l">${bdl()}</div></div>`);
    B9.b = M90.body($("#bd9b"), { on: B9.k ? [B9.k] : [], onPick: (k) => A.bdk9(k) });
  };
  A.bdk9 = (k) => {
    if (!M90.muscles.some((z) => z.k === k)) return;
    B9.k = B9.k === k ? "" : k;
    B9.b && B9.b.set(B9.k ? [B9.k] : []);
    const e = $("#bd9l");
    if (e) {
      e.innerHTML = bdl();
      Mv.scan(e);
    }
  };
  A.bdm9 = (k) => {
    closeSheet();
    go("mvv", { k, v: sbase(k), rd: 3 });
  };
  // 고른 부위의 동작을 앞에 두고, 시간이 남으면 그 부위의 「기본」과 전신의 동작을 이어 고른 시간대로 만든다(571).
  // 단추에 적는 분과 열리는 분이 여기 하나에서 나온다. 서서 하는 동작이 없는 부위는 null
  function bdm(k) {
    const ok = (q) => mvk(q) && !(sdo() && flr(q)), P = bmv(k, ok), g = GOF(k === "arms" ? "arms" : k), c = CK[g] || "all", e = ST.find((q) => q.c === c) || ST[0], m0 = smn();
    if (!P.length) return null;
    for (const m of Array.from({ length: 12 }, (_, i) => 5 + 5 * i).sort((p, q) => Math.abs(p - m0) - Math.abs(q - m0))) {
      const L = [.../* @__PURE__ */ new Set([...P, ...sdo() ? sdl(sc(e.c)[3]) : e.L, ...SET(bs(c, m)).mv, ...SET(bs("all", m)).mv])].filter(ok), z = L.filter((q) => !(hez().includes(q) && P.length > 3));
      for (const [T, n] of [[z, Math.max(3, P.length)], [z, 5], [z, 7], [z, 9], [z, 12], [L, 12]]) {
        const B = fit9(m, T.slice(0, n), ""), id = B && str9(m, "p", g, B);
        if (id) return { e: e.id, id, m };
      }
    }
    return null;
  }
  A.bdg9 = () => {
    const w = B9.k && bdm(B9.k);
    if (!w) return;
    closeSheet();
    go("sn9", { ...w, nm: M90.muscles.find((z) => z.k === B9.k).n, cs: 1 });
  };
  A.smn9 = (d) => {
    XS.m = Math.max(5, Math.min(60, smn() + +d));
    save();
    re();
  };
  A.sg9 = (g) => keep(() => Z.s = Z.s === g ? "" : g);
  A.so9 = (j) => go("sn9", JSON.parse(j));
  const spx = (p) => {
    if (p.my && !p.id) {
      const q = mine9().find((z) => z.id === p.my);
      if (!q) return null;
      p.id = q.sid;
      p.nm = q.n;
      p.e = q.e;
    }
    if (!p.id) p.id = sidn(se(p.e), p.m);
    const e = se(p.e), x = SET(p.id);
    return { e, x, n: p.nm || (p.lt ? "하체 가볍게" : snm(e)) };
  };
  const own2 = (p) => {
    const { x } = spx(p), z = xpar(p.id);
    return { z, q: x.q.map((y) => ({ ...y })), rd: x.rd, rs: x.rs };
  }, wr = (p, o) => {
    // 직접 정한 세트와 휴식이 있으면 동작만 바꾸고 나머지는 그대로
    if (SET(p.id).gs) {
      p.id = window.GS.moves(p.id, o.q.map((y) => y.k), Object.fromEntries(o.q.map((y) => [y.k, y.v])));
      p.cs = 1;
      return keep(() => 0);
    }
    p.id = xfix(p.id, o.q, o.rd, o.rs);
    p.cs = 1;
    keep(() => 0);
  };
  A.sgs9 = () => {
    const p = cur().p, { x, n } = spx(p);
    window.GS.open(x.id, { n, on: (id) => { p.id = id; }, done: () => keep(() => 0), go: () => A.sgo9() });
  };
  A.sm99 = (d) => {
    // 고치지 않은 것은 그 훈련에 있는 다음 시간으로. 고친 동작과 횟수는 그대로 두고 시간만(571)
    const p = cur().p, { e, x } = spx(p), up = +d > 0, own = +!!(p.cs || p.my || p.lt), c5 = (v2) => Math.max(5, Math.min(60, v2));
    if (p.lt && !x.gs) {
      p.id = lite(c5(P9.r5(x.m) + +d));
      return keep(() => 0);
    }
    const M = own ? [] : srgb(e), v = !M.length ? c5(!x.gs ? P9.r5(x.m) + +d : up ? Math.floor(x.m / 5) * 5 + 5 : Math.ceil(x.m / 5) * 5 - 5) : up ? M.find((q) => q > x.m) : M.slice().reverse().find((q) => q < x.m);
    if (!v) return toast(up ? `최대 ${M[M.length - 1]}분이에요` : `최소 ${M[0]}분이에요`);
    const id = xto(p.id, v, own, () => sidb(e, v));
    if (!id) return toast(up ? "동작을 더하면 더 길게 할 수 있어요" : "동작을 빼면 더 짧게 할 수 있어요");
    p.id = id;
    if (!own) p.m = v;
    keep(() => 0);
  };
  A.sm98 = (m) => {
    XS.m = +m;
    save();
    re();
  };
  A.sq9 = (i, d) => {
    const p = cur().p, o = own2(p), z = o.q[i], h = MOVES[z.k].hold;
    z.v = Math.max(h ? 10 : 4, Math.min(h ? 120 : 40, z.v + +d * (h ? 5 : EVEN.includes(z.k) ? 2 : 1)));
    wr(p, o);
  };
  A.srd9 = (k, d) => {
    const p = cur().p, o = own2(p);
    o.rd = Math.max(1, Math.min(6, o.rd + +d));
    wr(p, o);
  };
  A.srs9 = (k, d) => {
    const p = cur().p, o = own2(p);
    o.rs = Math.max(15, Math.min(75, Math.round(o.rs / 5) * 5 + 5 * d));
    wr(p, o);
  };
  A.sx9 = (i) => {
    const p = cur().p, o = own2(p);
    if (o.q.length < 3) return toast("동작은 2개 이상이어야 해요");
    o.q.splice(+i, 1);
    wr(p, o);
  };
  const pick = (t, L, f, ...x) => sheet(`<div class="p s9"><h2 class="h2">${t}</h2><div class="v9G">${L.map((k) => `<button ${a(f, ...x, k)}>${man(k, 84)}<b>${MOVES[k].n}</b><small>${mus(k)}</small></button>`).join("")}</div></div>`);
  A.mvr9 = (i) => {
    const o = own2(cur().p), M = o.q.map((z) => z.k);
    pick(`${MOVES[M[i]].n} 바꾸기`, xlk(M[i], M), "swp9", i);
  };
  A.swp9 = (i, k) => {
    closeSheet();
    const p = cur().p, o = own2(p);
    o.q[i] = { k, v: sbase(k) };
    wr(p, o);
  };
  A.sad9 = () => {
    const o = own2(cur().p), M = o.q.map((z) => z.k);
    if (M.length > 11) return toast("동작은 최대 12개예요");
    pick("동작 추가", SMV().filter((k) => !M.includes(k)), "sap9");
  };
  A.sap9 = (k) => {
    closeSheet();
    const p = cur().p, o = own2(p);
    o.q.push({ k, v: sbase(k) });
    wr(p, o);
  };
  A.ssv9 = () => {
    const p = cur().p, { n, e } = spx(p), q = p.my && mine9().find((z) => z.id === p.my);
    if (q) {
      q.sid = p.id;
      save();
      p.ed = 0;
      re();
      return toast("저장했어요");
    }
    sheet(`<div class="p s9"><h2 class="h2">이름</h2><input class="v9i" id="v9i" maxlength="18" aria-label="훈련 이름" value="${esc("내 " + n)}"><button class="btn mt9" ${a("ssn9")}>저장</button></div>`);
  };
  // 「내 훈련」에 아직 없는, 고친 헬스인가
  R9.own9 = (p) => !p.my && !!(p.cs || p.lt || p.id && SET(p.id).gs);
  A.ssn9 = () => {
    const p = cur().p, n = ($("#v9i").value || "").trim() || spx(p).n, id = "m" + Date.now().toString(36);
    mine9().unshift({ id, k: "str", sid: p.id, e: p.e, n });
    p.my = id;
    p.nm = n;
    p.ed = 0;
    closeSheet();
    save();
    re();
    toast("「내 훈련」에 저장했어요");
  };
  const lite = (m) => {
    const L = "squat bridge calf toe goodm birddog".split(" ");
    for (let v = Math.max(5, Math.min(30, m)); v >= 5; v -= 5) {
      const B = fit9(v, L, "calm", 3);
      if (B) B.q.sort((p, q) => (q.k === "calf") - (p.k === "calf"));
      const id = B && str9(v, "u", "first", B);
      if (id) return id;
    }
  };
  A.lt9 = () => {
    const p = cur().p;
    if (cur().n !== "sn9") return;
    p.bk = { id: p.id, nm: p.nm, cs: p.cs };
    p.id = lite(SET(p.id).m);
    p.lt = 1;
    delete p.nm;
    delete p.cs;
    keep(() => 0);
    toast("쉬운 동작으로 변경했어요", () => {
      Object.assign(p, p.bk);
      p.lt = 0;
    });
  };
  R.sn9 = (p) => {
    const o = spx(p);
    if (!o) return top_("");
    const { e, x, n } = o, k = S.ad9 || TODAY, rk = risk({ k: "str", id: x.id, m: x.m, u: "?" }, k), q = sc(e.c), tn = [...new Set(x.q.flatMap((z) => MOVES[z.k].tint.slice(0, 1)))].map((t) => RG12.find((r) => r[0] === (t === "shoulders" ? "arms" : t))).filter(Boolean).slice(0, 3), lt = p.lt;
    return `<div class="v9D st" style="--c:var(--s)"><div class="v9T"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"></span>${p.my ? "" : star("s." + e.id, 24, R9.own9(p))}</div>${ban()}<div class="v9N"><div class="f1"><h1>${esc(n)}</h1><p>동작 ${x.q.length}개, ${x.rd}세트</p></div></div><div class="v9M"><button class="v9p" aria-label="5분 줄이기" ${a("sm99", -5)}>${ic("minus", 22)}</button><span class="v9m">${bt(x.m)}</span><button class="v9p" aria-label="5분 늘리기" ${a("sm99", 5)}>${ic("plus", 22)}</button></div></div>
<div class="pg9 v9I" style="--c:var(--s)">${warn(rk)}${rk && !lt ? `<button class="btn gh v9L" ${a("lt9")}>하체 가볍게</button>` : ""}<div class="v9O"><div class="v9Oh"><b>순서</b><em>${x.rd}세트</em></div>${x.q.map((z, i) => `<div class="v9q1"><button class="v9o" aria-label="${MOVES[z.k].n} 크게 보기" ${a("go", "mvv", JSON.stringify({ k: z.k, v: z.v, rd: x.rd }))}>${man(z.k, 72)}<span class="f1"><b>${MOVES[z.k].n}</b><small>${mus(z.k)}</small></span><em>${vw(z)}</em></button>${p.ed ? `<div class="v9qe"><button class="ib" aria-label="줄이기" ${a("sq9", i, -1)}>${ic("minus", 20)}</button><em>${z.v}${MOVES[z.k].hold ? "초" : "회"}</em><button class="ib" aria-label="늘리기" ${a("sq9", i, 1)}>${ic("plus", 20)}</button><button class="chip" ${a("mvr9", i)}>바꾸기</button><button class="chip" ${a("sx9", i)}>삭제</button></div>` : ""}</div>`).join("")}<p class="v9rs">동작 휴식 ${x.rs}초</p></div>
<button class="v9u" aria-expanded="${!!p.ed}" ${a("ved9")}>${ic("tune", 20)}<b>수정</b>${ic(p.ed ? "up" : "down", 18)}</button>${p.ed ? `<div class="v9E"><button class="btn gh" ${a("sad9")}>${ic("plus", 20)}동작 추가</button>${step("세트", x.rd + "세트", "srd9", "x")}${step("휴식", x.rs + "초", "srs9", "x")}<button class="btn" ${a("ssv9")}>${p.my ? "고친 대로 저장" : "「내 훈련」으로 저장"}</button></div>` : ""}<div class="v9d"><p>${lt ? "쉬운 동작을 천천히" : e.h}</p><p>${lt ? "내일 달릴 다리를 남겨 둬요" : e.w}</p></div><div class="v9y2">${tn.map((r) => `<p><b>${r[1]}</b><span>${r[3]}</span></p>`).join("")}</div>${p.my ? `<button class="tx9 d0" ${a("vrm9", p.my)}>삭제</button>` : ""}</div><div style="height:96px"></div>${foot(a("sad99"), a("sgo9"))}`;
  };
  A.sad99 = () => {
    const p = cur().p, { x, n } = spx(p);
    LA.x = { id: x.id, m: x.m };
    T9.add9("str", x.id, x.m, { n, nn: n });
    fixW();
  };
  A.sgo9 = () => {
    const p = cur().p, { x, n } = spx(p);
    A.once9 ? A.once9("str", x.id, x.m, { n, nn: n }) : (QU.fr = 1, sgo({ id: x.id, m: x.m }));
  };
  GP.all[0] = "전신";
  for (const L of [HG, typeof HPT === "undefined" ? [] : HPT]) L.forEach((q) => {
    if (q[1] === "온몸") q[1] = "전신";
  });
  STP.forEach((q) => q[4] = q[4].replace("바퀴", "세트"));
  for (const k in XC) XC[k].n = XC[k].n.replace(/^전신/, "전신");
  {
    const o = R.player;
    R.player = (p) => {
      const f = !p.wc && p.u && Plan.find(p.u), n = f && f[2].nn;
      if (n && p.id) SET(p.id).n = n;
      return o(p);
    };
  }
  {
    const o = Mn.player;
    Mn.player = (...q) => {
      o(...q);
      const e = $("#plr");
      if (!e || e.s9) return;
      e.s9 = 1;
      const f = () => {
        const t = e.querySelector(".tag");
        if (t && /바퀴/.test(t.textContent)) t.textContent = t.textContent.replace("바퀴", "세트");
      };
      f();
      new MutationObserver(f).observe(e, { childList: true });
    };
  }
  {
    const o = R.pdone;
    R.pdone = (p) => {
      const h = o(p);
      return p.n && p.id ? h.replace("잘했어요</h1>", `잘했어요</h1><p class="b" style="margin-top:8px;font-size:18px">${esc(SET(p.id).n)}</p>`) : h;
    };
  }
  const nn = () => {
    for (const k in Plan.d) Plan.d[k].forEach((x) => {
      if (x.nn) x.n = x.nn;
    });
  }, sv = Plan.save;
  Plan.save = function() {
    nn();
    R9.stamp();
    return sv.apply(this, arguments);
  };
  nn();
  R9.stamp();
  const LA = { x: null }, lowq = (x) => x.k === "str" && /\.(glute|quad|ham|hip|leg|calf)/.test(x.id) && x.m >= 20;
  const days = () => $$(".sh .g9 .on").map((b) => b.dataset.a.split("|")[1]);
  const DN9 = ["", "", "이틀에", "세 날에", "네 날에", "다섯 날에", "여섯 날에", "일곱 날에", "여덟 날에", "아홉 날에", "열 날에"];
  function fixW() {
    const b = $('.sh [data-a^="dg9"]'), m = b && /^(\d+)일에 추가$/.exec(b.textContent);
    if (m) b.textContent = "선택한 날에 추가";
    const w = $(".sh .wa9");
    if (!w) return;
    const D = days(), pv = LA.x ? null : D.flatMap((k) => Plan.d[kn(k, -1)] || []).find(lowq);
    if (LA.x && !LA.lt || pv) {
      w.insertAdjacentHTML("afterend", `<button class="btn gh v9L" ${a("ltw9")}>하체 가볍게</button>`);
    }
  }
  A.ltw9 = () => {
    const D = days();
    if (LA.x) {
      const id = lite(LA.x.m), m = SET(id).m;
      LA.x = { id, m };
      LA.lt = 1;
      const s = S.ad9;
      T9.add9("str", id, m, { n: "하체 가볍게", nn: "하체 가볍게" });
      const now = days();
      now.filter((k) => !D.includes(k)).concat(D.filter((k) => !now.includes(k))).forEach((k) => o1.ds9(k));
      LA.lt = 0;
      return;
    }
    D.forEach((k) => (Plan.d[kn(k, -1)] || []).filter(lowq).forEach((x) => {
      x.id = lite(x.m);
      x.m = SET(x.id).m;
      x.nn = x.n = "하체 가볍게";
    }));
    Plan.save();
    const f = D[0];
    if (f) {
      o1.ds9(f);
      o1.ds9(f);
    }
    fixW();
    toast("전날 하체를 가볍게 변경했어요");
  };
  const o1 = {};
  ["ds9", "dt99", "dw9"].forEach((f) => {
    o1[f] = A[f];
    A[f] = (...q) => {
      o1[f](...q);
      fixW();
    };
  });
  {
    const o = A.dg9;
    A.dg9 = (r) => {
      const b = S.ad9, n = cur().n;
      o(r);
      if (b && (n === "rn9" || n === "sn9")) {
        if (stack[0].n !== "train") return tabgo("train", "train", { t: "cal" }), TS.cd = b, re();
        while (stack.length > 1) stack.pop();
        TS.t = "cal";
        TS.cd = b;
        paint("");
      }
    };
  }
  const old = R.train, oldM = Mn.train;
  R.train = (p, ...q) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (TS.t === "run") return runT();
    if (TS.t === "str") return strT();
    return old(p || {}, ...q);
  };
  let tm_;
  Mn.train = (v, ...q) => {
    if (TS.t === "run") return mruler("rm9", 5, 360, 5, TS.m, (n) => {
      TS.m = n;
      $("#rm9v").innerHTML = bt(n);
      clearTimeout(tm_);
      tm_ = setTimeout(() => {
        const e = $("#rl9");
        if (e) e.innerHTML = rlist9();
      }, 70);
    });
    if (TS.t === "str") return mruler("sm9", 5, 60, 5, smn(), (n) => {
      XS.m = n;
      $("#sm9v").innerHTML = bt(n);
      clearTimeout(tm_);
      tm_ = setTimeout(() => {
        save();
        const e = $("#sl9");
        if (e) {
          e.innerHTML = slist9();
          Mv.scan(e);
        }
      }, 90);
    });
    oldM && oldM(v, ...q);
  };
  // 부위마다 「기본」 하나. 헬스 목록, 시작 화면, PC가 모두 이것을 쓴다
  const bs = (c, m, any) => sid(ST.find((e) => e.c === c), m, any) || xmk(m, c === "saf" ? "u" : "p", sc(c)[3], { sd: any ? any === 2 : sdo() });
  // 로봄이 정한 헬스면 같은 것을 m분으로(571). 「서서 하는 동작만」은 만들어진 그대로 따른다. 고쳤거나 모르는 것은 ""
  const to = (id, m) => {
    const z = xpar(id), W = sdo() ? [2, 1] : [1, 2];
    if (!/^x\d/.test(id) || z.m % 5) return "";
    for (const [c, , , g] of SC) for (const w of W) if (bs(c, z.m, w) === id || g === z.g && xmk(z.m, z.by, z.g, { sd: w === 2 }) === id) return bs(c, m, w);
    for (const e of ST) for (const w of W) if (sid(e, z.m, w) === id) return sid(e, m, w);
    return "";
  };
  // bs9: 그 부위의 「기본」을 m분으로. 헬스 계획처럼 로봄이 섞어 만든 것을 그 동작만으로는 맞출 수 없을 때
  // nb9: 붙은 이름으로 본 것. 0 부위의 「기본」, 2 로봄 목록의 훈련, 1 내가 고치거나 이름을 지은 것
  const bs9 = (id, m) => {
    const { by, g } = xpar(id), L = g ? g.split("-")[0].split("+") : [], c = by === "u" ? g === "safe" ? "saf" : "all" : !/^[pv]$/.test(by) ? "" : L.includes("thigh") ? "low" : (SC.find((q) => q[3] === L[0]) || ["all"])[0];
    return /^x\d/.test(id) && c ? bs(c, m) : "";
  }, nb9 = (n) => SC.some((q) => [q[1], q[1] + " 기본", q[1] + " 근력"].includes(n)) || n === snm(se("u1")) || n === snm(se("s1")) ? 0 : ST.some((e) => snm(e) === n) ? 2 : 1;
  Object.assign(R9, { ST, SC, sid, sidb, bs, to, bs9, nb9, snm, man, runT, strT, lite, px, spx, fit, xr });
})();
