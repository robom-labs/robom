(() => {
  const wd = () => !!document.querySelector("#app.wide"), $q = (s) => document.querySelector(s), kn = (k, n) => T9.kn(k, n), dw = (k) => T9.dw(k), WN = "월화수목금토일";
  const KD = ["e", "l", "t", "f", "h", "r", "w"], LN = { l: 8, e: 9, w: 10 }, LB = ["이지런", "회복주", "롱런", "느린 롱런", "걷뛰기", "쉐이크아웃 런", "트레드밀 이지", "VO2max 인터벌", "1km 반복", "800m 반복", "400m 반복", "야소 800", "200m 반복", "1600m 반복", "피라미드 인터벌", "사다리 인터벌", "30-30 인터벌", "타바타 런", "스트라이드", "기록 측정", "파틀렉", "모나 파틀렉", "가로등 런", "템포런", "크루즈 인터벌", "역치런", "빌드업", "프로그레션런", "네거티브 스플릿 런", "레이스 페이스런", "마라톤 페이스런", "패스트 피니시 롱런", "스테디 스테이트 런", "노르웨이식 역치", "오버언더 인터벌", "언덕 스프린트", "언덕 반복", "언덕 롱런", "계단 오르기", "트레일 런", "울트라 걷고 달리기", "짧은 걷뛰기", "짧은 이지런", "짧게 힘껏 두 번", "10-20-30", "짧은 템포", "짧은 빌드업", "언덕 8초 질주", "짧은 계단", "짧은 파틀렉", "자세 달리기", "처음 걷뛰기", "2분씩 걷뛰기", "5분씩 걷뛰기", "10분씩 걷뛰기", "15분씩 걷뛰기", "존 2 런", "느낌대로 런", "출퇴근런", "호흡 연습런", "발걸음 연습런", "잔디런", "9분 뛰고 1분 걷기", "이지런 끝에 질주", "긴 템포", "3km 템포", "5km 템포", "10분 템포 반복", "15분 템포 반복", "6분 템포 반복", "2km 숨차게 반복", "3km 숨차게 반복", "번갈아 달리기", "풀코스 번갈아", "하프 속도런", "10km 속도런", "계단식 템포", "템포 사이 질주", "점점 빠른 5km", "100m 질주", "300m 반복", "500m 반복", "600m 반복", "1200m 반복", "2km 반복", "1분 반복", "2분 반복", "4분 반복", "5분 반복", "45-15 인터벌", "15-15 인터벌", "5-4-3-2-1", "내림 인터벌", "200과 400 섞기", "400과 800 섞기", "직선 빠르게 곡선 천천히", "트랙과 길 섞기", "빠른 400 이어 달리기", "1km 기록 재기", "3km 기록 재기", "달리기 체력 시험", "30초 언덕", "3분 언덕", "언덕 파틀렉", "이어 오르내리기", "내리막 연습", "언덕 뒤 평지 질주", "러닝머신 언덕", "산길 달리기와 걷기", "롱런 파틀렉", "롱런 끝에 질주", "이틀째 롱런", "새벽 롱런", "물과 젤 연습 롱런", "5km 편하게", "5km 걷고 달리기", "5km 대회처럼", "10km 편하게", "10km 후반 빠르게", "10km 걷고 달리기", "10km 대회처럼", "15km 롱런", "15km 후반 빠르게", "15km 대회 페이스", "15km 5km마다 빠르게", "하프 롱런", "하프 후반 빠르게", "하프 대회 페이스", "하프 걷고 달리기", "하프 5km마다 빠르게", "하프 대회처럼", "25km 롱런", "25km 후반 빠르게", "25km 대회 페이스", "25km 5km마다 빠르게", "30km 롱런", "30km 후반 빠르게", "30km 대회 페이스", "30km 5km마다 빠르게", "32km 롱런", "32km 후반 빠르게", "32km 대회 페이스", "32km 걷고 달리기", "35km 롱런", "풀코스 완주런", "풀코스 걷고 달리기", "풀코스 대회처럼"], GY = [["p", "rn"], ["p", "glute+thigh"], ["p", "glute"], ["p", "calf"], ["p", "core"], ["p", "up"], ["u", "safe"], ["p", "up+core"]], GC = 909, MV = ["squat", "lunge", "sldl", "calf", "bridge", "deadbug", "plank", "sideplank", "birddog", "pushup", "sideleg", "toe", "calfb", "slbr", "kneeup", "armdrv", "goodm", "superm", "bandw", "crunch"], FR0 = 1200, FRD = 1201, FRT = 1202, FRW = 1203, RACE = 1290;
  const n36 = (s) => /^[0-9a-z]+$/.test(s) ? parseInt(s, 36) : -1, c36 = (n, w) => n.toString(36).padStart(w, "0"), il = (v) => v ? v >> 2 << 4 | v & 3 : 0;
  const mt = (s) => {
    if (s === "--") return "";
    const n = n36(s);
    if (n < 0 || n > 287) return null;
    return String(Math.floor(n / 12)).padStart(2, "0") + ":" + String(n % 12 * 5).padStart(2, "0");
  };
  const chk = (s) => {
    let a2 = 7, b = 11;
    for (const c of s) {
      a2 = (a2 * 31 + c.charCodeAt(0)) % 1291;
      b = (b + a2) % 1291;
    }
    return c36((a2 * 5 + b) % 1296, 2);
  }, h4 = (s) => {
    let h = 2166136261;
    for (const c of s) {
      h ^= c.codePointAt(0);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return c36(h % 1679616, 4);
  };
  const cd = (s) => {
    const n = String(n36(s)).padStart(6, "0");
    const k = `20${n.slice(0, 2)}-${n.slice(2, 4)}-${n.slice(4)}`, d = /* @__PURE__ */ new Date(k + "T12:00:00");
    return n.length === 6 && !isNaN(d) && d.getDate() === +n.slice(4) ? k : null;
  };
  const nmL = (id) => {
    for (const g of GO222.LS) for (const x of g[2]) if (x[0] === id) return x[1];
    return id;
  };
  const dec = (s) => {
    if (s.length < 8) return null;
    const no = n36(s.slice(0, 2)), m = n36(s.slice(2, 4)), v = n36(s.slice(4, 6)), t = mt(s.slice(6, 8));
    if (no < 0 || m < 0 || v < 0 || t === null) return null;
    const x = { m, t };
    if (no === RACE) return /^[0-9a-z]{4}$/.test(s.slice(8, 12)) ? [{ ...x, k: "race", km: v / 10, key: s.slice(8, 12) }, 12] : null;
    if (m > 360 || m < 5 && ![FR0, FRD, FRW].includes(no) && !(m && no >= 900 && (no < 900 + GY.length || no === GC))) return null;
    if (no >= 910 && no < 917) { // 부위마다 「기본」(헬스 목록과 같은 운동)
      if (m > 60 || v) return null;
      const id2 = R9.bs(["all", "low", "glu", "clf", "cor", "up", "saf"][no - 910], m, 1);
      return [{ ...x, k: "str", id: id2, n: SET(id2).n }, 8];
    }
    if (no >= 920 && no < 927) { // 부위마다 「기본」의 서서만(말씀 526)
      if (m > 60 || v) return null;
      const id2 = R9.bs(["all", "low", "glu", "clf", "cor", "up", "saf"][no - 920], m, 2);
      return [{ ...x, k: "str", id: id2, n: SET(id2).n }, 8];
    }
    if (no >= 900 && no < 900 + GY.length || no === GC) {
      const g = GY[no - 900] || ["c", "all"], c = v % 10, cn = v % 20 > 9, cg = v > 39, cr = v % 40 > 19;
      if (c > 8 || v > 78 || m > 60 && !cg || (no === GC || v) && !c) return null;
      const L = [], vs = {};
      let p = 8;
      for (let i = 0; i < c; i++) {
        const k = MV[n36(s.slice(p, p + 2)) - 1];
        if (!k || L.includes(k)) return null;
        L.push(k);
        p += 2;
        if (cn) {
          const r = n36(s.slice(p, p + 2));
          if (r < 0 || r > 100 || s.length < p + 2) return null;
          if (r) vs[k] = r;
          p += 2;
        }
      }
      if (cr) {
        const r = n36(s.slice(p, p + 2));
        if (r < 1 || r > 12 || s.length < p + 2) return null;
        vs.rd = r;
        p += 2;
      }
      if (cg) { // 직접 정한 세트와 휴식(말씀 519). 쓰는 쪽은 pc241_send.js 의 gsE
        const z = s.slice(p, p + 4 + 7 * c);
        if (z.length < 4 + 7 * c || !/^[01][0-9a-z]+$/.test(z)) return null;
        vs.gs = [z[0] === "1" ? "s" : "c", n36(z.slice(1, 3)), n36(z[3]), ...L.map((k, i) => { const t2 = z.slice(4 + 7 * i, 11 + 7 * i); return [k, n36(t2[0]), n36(t2.slice(1, 3)), n36(t2.slice(3, 5)), n36(t2.slice(5, 7))].join("-"); })].join("_");
        p += 4 + 7 * c;
      }
      const id2 = L.length ? xstr(m, g[0], g[1], L, vs) : xmk(m, g[0], g[1]);
      return [{ ...x, k: "str", id: id2, n: L.length && no === GC ? "내가 고른 헬스" : SET(id2).n }, p];
    }
    if (no >= FR0 && no <= FRW) {
      const F = G9.FR, f = no === FRD ? F.d(v / 10) : no === FRT ? F.t(m) : no === FRW ? F.w() : F.n();
      return [{ ...x, k: "run", ...f, m: no === FRD ? m || f.m : m }, 8];
    }
    const lg = Object.keys(LN).find((g) => LN[g] === no);
    if (lg || no >= 1 && no <= KD.length) {
      const g = lg || KD[no - 1], i = g === "l" ? il(v) : v;
      return [{ ...x, k: "run", g, ...lg ? { lg: 1 } : {}, id: P9.LID[g], n: P9.NM[g], ...i ? { i } : {} }, 8];
    }
    const id = LB[no - 11];
    return no > 10 && id && LIB.some((x2) => x2.n === id) ? [{ ...x, k: "run", id, n: nmL(id), lb: 1, ...((g) => P9.NM[g] ? { g } : {})(T9.g9({ k: "run", id, m })) }, 8] : null;
  };
  const read = (s) => {
    if (!/^w1\.[0-9a-z_.-]+$/.test(s) || s.length > 400 || chk(s.slice(0, -2)) !== s.slice(-2)) return null;
    const q = s.slice(0, -2).split(".");
    if (q.length !== 5) return null;
    const d0 = cd(q[1]);
    if (!d0 || dw(d0) !== 6 || d0 > kn(TODAY, 180) || !/^[0-2][0-4][0-9a-z]{5}$/.test(q[2])) return null;
    const D = q[3].split("_");
    if (D.length !== 7) return null;
    const days = [];
    let n = 0;
    for (let i = 0; i < 7; i++) {
      let r = D[i];
      const L2 = [];
      while (r) {
        const z = dec(r);
        if (!z) return null;
        L2.push(z[0]);
        r = r.slice(z[1]);
      }
      if (L2.length > 3) return null;
      n += L2.length;
      days.push({ k: kn(d0, i), L: L2 });
    }
    if (n > 12) return null;
    const a2 = q[4][0], f = n36(q[4][1] || "-");
    if (f < 0 || f > 15) return null;
    let pick = null;
    if (a2 === "z") {
      const z = dec(q[4].slice(2));
      if (!z || z[1] !== q[4].length - 2 || z[0].k === "race") return null;
      pick = { x: z[0] };
    } else if (q[4].length !== 2) return null;
    else if (a2 !== "y") {
      const d = days[+a2];
      if (!d || f % 4 < 3 && !d.L[f % 4]) return null;
      pick = f % 4 === 3 ? { k: d.k, all: 1 } : { k: d.k, x: d.L[f % 4] };
    }
    const L = q[2], nv = L[0] === "0", dist = [0, 5, 10, 21, 42][+L[1]], sec = n36(L.slice(2, 5));
    let lv = nv ? { nv: 1, run: sec / 10 } : { aim: L[0] === "2", d: dist, sec };
    if (!nv && !dist) { // PC에 수준이 없는 사람(헬스만 담은 사람 등): 이 휴대폰의 수준을 그대로 쓴다
      const pr = plan(), p = pr && pr.p, m = T9.me9();
      lv = { ...p && !p.nv ? { aim: !!p.r, d: p.dist, sec: p.goal } : !p && m.now ? { aim: false, d: m.dist, sec: m.now } : { nv: 1, run: p && p.run || 1.5 }, no: 1 };
    } else if (!nv) {
      const R2 = dist && PG5.RGL[dist];
      if (!R2 || sec < R2[0] || sec > R2[1]) return null;
    } else if (lv.run > 30) return null;
    return { d0, past: kn(d0, 6) < TODAY, days, lv, pick, wu: { w: +!!(f & 4), c: +!!(f & 8) } };
  };
  const plan = () => T9.on9() || T9.st9().L.find((x) => x.lv && x.df) || null, first = (p) => !p || !p.lv || !!p.df || !!(p.nr && !p.p.nv), cur9 = (k) => (Plan.d[k] || []).filter((x) => (x.k === "run" || x.k === "str") && !x.sk && x.jm == null), rcF = (d) => {
    const z = d.L.find((x) => x.k === "race");
    if (!z) return null;
    const r = RACES.find((r2) => r2.d === d.k && h4(r2.n) === z.key);
    return r ? { r, km: z.km } : { r: null, km: z.km };
  }, shut = (k) => k < TODAY || cur9(k).some((x) => x.done || x.race), sg = (x) => [x.k, x.id, x.fg ? String(x.fg[0]) : x.g || "", x.lg ? 1 : 0, x.m, x.tu || !("u" in x) ? x.t || "" : "", x.g && x.g !== "w" && !x.lb ? x.i || 0 : 0].join("|"), lvD = (z) => {
    if (z.lv.no) return 0;
    const pr = plan();
    if (first(pr)) return 1;
    const p = pr.p, l = z.lv;
    return l.nv ? !p.nv || !!l.run && l.run !== (p.run || 1.5) : !!p.nv || p.dist !== l.d || p.goal !== l.sec || !!p.r !== l.aim;
  };
  const look = (z) => z.days.map((d) => {
    const c = rcF(d), lk = shut(d.k) || !!c && (!c.r || S.races.includes(c.r.n)), now = cur9(d.k), L = lk ? now : d.L.filter((x) => x.k !== "race"), df = !lk && (!!c || now.map(sg).sort().join() !== L.map(sg).sort().join());
    return { k: d.k, lk, c, now, L, df, on: now.length > 0 };
  });
  const np = (z) => {
    const p = (plan() || { p: {} }).p, l = z.lv;
    return l.nv ? { ...p, nv: 1, run: l.run || p.run || 1.5 } : { ...p, nv: void 0, dist: l.d, goal: l.sec, now: l.sec };
  }, kmo = (z, x) => x.k !== "run" ? 0 : x.done || x.race ? PG5.kv(x) : x.fg ? Math.round(+x.fg[1] || 0) : x.g && !x.lb && x.g !== "w" ? PG5.rk(np(z), x) : z.lv.nv ? 0 : Math.round(PG5.kv({ ...x, src: "own" })) || 0;
  const mk = (x) => {
    const y = { ...Plan.mk(x.k, x.id, x.m, "own"), n: x.n, m: x.m };
    for (const k of ["g", "i", "fg", "lg", "wk0", "ab", "ft"]) if (x[k] != null) y[k] = x[k];
    if (x.t) {
      y.t = x.t;
      y.tu = 1;
      y.al = [30];
    }
    y.hd = 1;
    return y;
  };
  const lvSet = (z) => {
    if (!plan()) R.train({ t: "prog" }); // 계획을 한 번도 안 연 휴대폰: 훈련 화면이 처음에 만드는 빈 계획부터(PC의 rcOpen과 같은 길)
    const pr = plan(), l = z.lv, f = first(pr), p = pr ? pr.p : {};
    let t = l.sec, g = 0;
    if (l.aim) {
      g = l.sec;
      const o = p.r || p.goal;
      t = !p.nv && p.dist === l.d && o > g ? o : Math.min(PG5.RGL[l.d][1], Math.ceil(g * 1.08 / 60) * 60);
    }
    A.rc12s({ f: f ? 1 : 0, nv: l.nv ? 1 : 0, m: 0, run: l.run || p.run || 1.5, mn: 20, d: l.nv ? p.dist || 10 : l.d, t: l.nv ? p.goal || 3e3 : f ? l.sec : t, g: l.nv || f ? 0 : g });
    if (f && l.aim) {
      const q = plan();
      if (q && !first(q) && q.p.goal === l.sec) A.rc12s({ f: 0, nv: 0, m: 0, run: 1.5, mn: 20, d: l.d, t, g });
    }
  };
  const hush = (f) => {
    const s = T9.say9, b = window.toast;
    T9.say9 = () => {
    };
    window.toast = () => {
    };
    try {
      return f();
    } finally {
      T9.say9 = s;
      window.toast = b;
      $q("#toast").className = "";
    }
  };
  const wkI = (pr, d0) => {
    const c = T9.wkN(pr);
    for (let i = c - 1; i < c + 30; i++) if (i >= 0 && T9.ks7(pr, i)[0] === d0) return i;
    return -1;
  };
  const put = (z, only) => {
    const s = T9.snap(), b = { r: (S.races || []).slice(), k: S.rk8 && { ...S.rk8 }, o: S.one9, w: { ...WC }, h: S.wc }, V = look(z).filter((v) => !v.lk && (!only || v.k === TODAY));
    let I = -1;
    hush(() => {
      if (!only && lvD(z)) lvSet(z);
      V.forEach((v) => {
        if (!v.c) return;
        const r = v.c.r;
        S.races = [...S.races, r.n];
        S.rk8 = { ...S.rk8 || {}, [r.n]: r.k.slice().sort((x, y) => Math.abs(RN8(x) - v.c.km) - Math.abs(RN8(y) - v.c.km))[0] };
      });
      const pr = plan(), ok = !first(pr), i = ok ? wkI(pr, z.d0) : -1;
      I = i;
      for (const v of V) Plan.d[v.k] = (Plan.d[v.k] || []).filter((x) => x.done || x.race || x.jm != null || x.k !== "run" && x.k !== "str");
      const R2 = [], X = [];
      for (const v of V) {
        let a2 = 0;
        for (const x of v.L) {
          if (!a2 && i >= 0 && x.k === "run" && x.g && !x.lb && !v.c && x.g === "w" === !!pr.p.nv) {
            a2 = 1;
            R2.push([v.k, x]);
          } else X.push([v.k, x]);
        }
      }
      if (i >= 0) {
        if (!pr.W[i]) PG5.blk(pr, T9.wkN(pr));
        if (i >= pr.W.length) PG5.blk(pr, pr.W.length, i + 1);
        const q = WK7.get(pr, i), F = new Set(V.map((v) => dw(v.k))), has = !R2.some((r) => r[1].lg) && q.long && !F.has(q.long[0]) && q.days.includes(q.long[0]);
        const old = {};
        PG5.gen(q, i).R.forEach((x) => {
          if (!F.has(x.d)) old[x.d] = PG5.rk(q, x);
        });
        q.days = q.days.filter((d) => !F.has(d));
        q.hard = (q.hard || []).filter((d) => !F.has(d));
        ["n1", "nb"].forEach((k) => q[k] && (q[k] = q[k].filter((d) => !F.has(d))));
        ["ht", "hm", "hi", "dk", "mm", "ev", "kp"].forEach((k) => {
          if (q[k]) {
            q[k] = { ...q[k] };
            F.forEach((d) => delete q[k][d]);
          }
        });
        ["px", "eq"].forEach((k) => delete q[k]);
        let L = has ? q.long[0] : null, km = 0;
        q.fz = { m: { ...q.fz.m }, h: { ...q.fz.h } };
        F.forEach((d) => {
          delete q.fz.m[d];
          delete q.fz.h[d];
        });
        for (const d in old) km += old[d];
        for (const [k, x] of R2) {
          const d = dw(k), v = PG5.rk(pr.p.nv ? q : pr.p, x);
          q.days.push(d);
          km += v;
          if (x.lg && L == null) L = d;
          if ("tfhr".includes(x.g)) {
            q.hard.push(d);
            q.ht = { ...q.ht, [d]: x.g };
            q.hm = { ...q.hm, [d]: x.m };
            q.fz.h[d] = { g: x.g, m: x.m, i: x.i };
            if (x.i != null) q.hi = { ...q.hi, [d]: { m: x.m, g: x.g, i: x.i } };
          } else {
            q.mm = { ...q.mm, [d]: x.m };
            if (x.g !== "w") q.fz.m[d] = v;
          }
          if (!pr.p.nv && (x.g === "l" && !x.lg || x.g === "e" && x.lg)) q.kp = { ...q.kp, [d]: x.g };
        }
        q.days.sort((x, y) => x - y);
        q.hard.sort((x, y) => x - y);
        delete q.al;
        if (q.days.length) {
          if (L == null) {
            const E = q.days.filter((d) => !q.hard.includes(d)).sort((x, y) => ((q.mm || {})[y] || 0) - ((q.mm || {})[x] || 0));
            if (E.length) {
              L = E[0];
              q.n1 = [.../* @__PURE__ */ new Set([...q.n1 || [], L])];
            } else {
              L = q.days.at(-1);
              q.al = 1;
            }
          }
          q.long = [L];
        }
        if (pr.p.nv) {
          const m = R2.map((r) => r[1].m).sort((x, y) => x - y);
          if (m.length) q.mn = m[m.length >> 1];
        }
        q.km = km;
        q.fz.K = km;
        pr.ov = pr.ov || {};
        const o = pr.ov[i] = pr.ov[i] || {};
        o.td = { ...o.td || {} };
        F.forEach((d) => delete o.td[d]);
        R2.forEach(([k, x]) => {
          if (x.t) o.td[dw(k)] = x.t;
        });
        pr.tg && delete pr.tg[i];
        pr.cut = (pr.cut || []).filter((c) => !String(c).startsWith(i + "."));
        pr.pl = pr.pl || {};
        if (q.days.length) {
          pr.pl[i] = 1;
          WK7.put(pr, i, q);
        } else {
          pr.pl[i] = 1;
          if (pr.wk) delete pr.wk[i];
          PG5.blk(pr, i, i + 1);
          pr.W[i].R = [];
          delete pr.pl[i];
        }
        T9.fill9(pr);
        let j = 40;
        for (const v of V) {
          const k = v.k, r = R2.find((r2) => r2[0] === k), A_ = (Plan.d[k] || []).filter((x) => x.src === "p9" && x.pid === pr.id && x.k === "run" && !x.done && !x.race), a2 = A_[0];
          if (r && A_.length === 1 && sg(a2) === sg(r[1])) continue;
          if (!r && !A_.length) continue;
          Plan.d[k] = (Plan.d[k] || []).filter((x) => !A_.includes(x));
          if (r) {
            const y = mk(r[1]);
            if (y.g === "w" && pr.p.nv) y.run = pr.p.run || 1.5;
            Plan.d[k].unshift({ ...y, src: "p9", pid: pr.id, wk: i, j: ++j, o: a2 ? a2.o : i + "." + j });
          }
        }
      }
      for (const [k, x] of X) (Plan.d[k] = Plan.d[k] || []).push(mk(x));
      if (z.wu.w !== +!!WC.w || z.wu.c !== +!!WC.c) {
        WC.w = z.wu.w;
        WC.c = z.wu.c;
        S.wc = WC;
      }
      T9.tsort();
      Plan.save();
      save();
    });
    const f = () => {
      S.races = b.r;
      if (b.k) S.rk8 = b.k;
      else delete S.rk8;
      if (b.o) S.one9 = b.o;
      else delete S.one9;
      Object.assign(WC, b.w);
      if (b.h) S.wc = b.h;
      else delete S.wc;
      T9.undo(s)();
    };
    return { f, I };
  };
  const open = (z, I) => {
    const L = cur9(TODAY).filter((x) => !x.done && !x.race), p = z.pick, eq = (x) => L.find((y) => sg(y) === sg(x));
    if (p && p.x && !p.k) {
      tabgo("today");
      const x = p.x;
      return A.once9(x.k, x.id, x.m, x.fg || x.g ? { ...x } : "", "y");
    }
    if (L.length && kn(z.d0, 6) >= TODAY && z.d0 <= TODAY) {
      tabgo("today");
      A.hub();
      if (p && p.k === TODAY) {
        if (p.all && L.length > 1) return A.s2a();
        const y = p.x && eq(p.x);
        if (y) return A.s2t(y.u);
      }
      return A.s2t(L[0].u);
    }
    tabgo("train", "train", { t: "prog" });
    if (I >= 0) {
      T9.W9.i = I;
      re();
    }
  };
  let Z = null, BAD = 0;
  const NAME = (z) => z.d0 <= TODAY ? "이번 주" : z.d0 <= kn(TODAY, 7) ? "다음 주" : `${+z.d0.slice(5, 7)}월 ${+z.d0.slice(8)}일 주`;
  const fnm = (x) => x.fg ? x.wk0 ? "걷기" : "자유 러닝" : x.n || T9.nm9(x), clk = (s) => PG5.clk(s), lvT = (z, o) => {
    const p = (plan() || { p: {} }).p, l = z.lv;
    if (o) return p.nv ? l.nv ? WK7.stg(p.run || 1.5) : "입문" : PG5.NM[p.dist] + " " + clk(p.goal);
    return l.nv ? p.nv ? WK7.stg(l.run || p.run || 1.5) : "입문" : PG5.NM[l.d] + " " + clk(l.sec);
  }, row = (z, v) => {
    const x = v.L.find((x2) => x2.k === "run"), rc = v.c ? { n: v.c.r ? v.c.r.n : "대회", km: v.c.km } : null, xr = x && x.race, O = v.L.filter((y) => y !== x), fk = x && x.fg && +x.fg[1] || 0, nv = z.lv.nv, km = rc ? Math.round(rc.km) : fk || (x && !nv ? PG5.r1(kmo(z, x)) : 0), min = x ? x.done ? x.did || x.m : x.m : 0, t = v.k === TODAY, h = v.L.length ? v.L.some((y) => y.done) : 0;
    let q = "";
    try {
      const vd = nv ? 0 : P9.v0(P9.DM[z.lv.d], z.lv.sec); // 횟수도 거리와 페이스처럼 QR의 수준으로(571)
      if (x && !xr && !x.fg) q = Q5(nv || x.dd || x.lb ? x : { ...x, dd: z.lv.d }, vd) || ""; // 종목 거리도 QR의 것(571)
      if (x && !xr && !x.fg && !x.lb && !nv && x.g !== "w") {
        const b = P9.band(vd, x.g, z.lv.d);
        q = [q && `<i class="q5">${q}</i>`, x.done || x.t && (x.tu || !("u" in x)) ? "" : `${N5.pf(Math.min(...b))}~${N5.pf(Math.max(...b))}`].filter(Boolean).join(" ");
      }
    } catch (e) {
    }
    const g = rc || xr ? "c" : x ? x.fg ? x.wk0 ? "w" : "e" : x.g === "w" ? "w" : x.lg ? "l" : x.g || T9.g9(x) : O.length ? "s" : "", nm = rc ? rc.n : x ? fnm(x) : O.length ? O[0].n : "휴식", X = rc || x ? O : O.slice(1), big = km ? `${km}<small>km</small>` : min ? `${min}<small>분</small>` : !x && O.length ? `${O[0].m}<small>분</small>` : "", tm = x && x.tu !== 0 && x.t && (x.tu || !("u" in x)) ? T9.tl(x.t) : "";
    return `<li class="pk5i r12 ${t ? "td" : ""} ${v.k < TODAY ? "ps" : ""} ${h ? "dn" : ""} ${nm === "휴식" ? "rs" : ""} ${v.df && wrd(z, v, v.now) !== wrd(z, v, v.L) ? "w1d" : ""}" data-g="${g}"><div class="pk5h"><span class="pkd"><b>${t ? "오늘" : WN[dw(v.k)]}</b><small>${+v.k.slice(8)}</small></span><span class="n12"><b class="nm"><span>${esc(nm)}</span></b>${q || tm ? `<small>${[tm, q].filter(Boolean).join(" ")}</small>` : ""}${X.map((y) => `<em data-g="${y.k === "str" ? "s" : y.g === "w" ? "w" : y.lg ? "l" : y.g || (y.fg ? "e" : T9.g9(y)) || "e"}"><b>${esc(fnm(y))}</b>${y.fg && +y.fg[1] ? ` ${y.fg[1]}km` : y.m ? ` ${y.m}분` : ""}</em>`).join("")}</span><span class="k12">${big}</span><span class="e12">${h ? ic("check", 20) : ""}</span></div></li>`;
  };
  R.w1 = () => {
    const z = Z, top = (t) => `<div class="w1h"><button class="ib" aria-label="닫기" ${a("w1x")}>${ic("x", 24)}</button><h1>${t}</h1></div>`, bk = PG5.bk(1, (plan() || { p: { dist: 10 } }).p);
    if (!z || z.past) return `<section class="k5 st5 wk5 lv w1">${bk}${top("")}<div class="w1n"><b>${z ? "지난주 훈련이에요" : "읽을 수 없는 QR이에요"}</b></div><div class="w1b"><button class="btn" ${a("w1x")}>닫기</button></div></section>`;
    const V = look(z), D = V.filter((v) => v.df), l = lvD(z), nv = z.lv.nv, T = V.reduce((t, v) => t + (v.c && !v.lk ? Math.round(v.c.km) : 0) + v.L.reduce((t2, x) => t2 + (nv ? x.k === "run" && !x.race ? x.done ? x.did || x.m : x.m : 0 : kmo(z, x)), 0), 0), G = T ? 0 : V.reduce((t, v) => t + v.L.reduce((t2, x) => t2 + (x.k === "str" ? x.done && x.did || x.m || 0 : 0), 0), 0), td = V.find((v) => v.k === TODAY), same = !D.length && !l, over = D.some((v) => v.on), one = td && td.df && (D.length > 1 || l);
    return `<section class="k5 st5 wk5 lv w1">${bk}${top(NAME(z))}<div class="b12"><span class="v12"><b>${Math.round(T || G)}</b><small>${nv || !T && G ? "분" : "km"}</small></span>${l ? `<span class="w1r"><small>기록</small><b>${lvT(z)}</b></span>` : ""}</div>
<ul class="pk5l l12">${V.map((v) => row(z, v)).join("")}</ul><div class="w1b ${one ? "two" : ""}">${one ? `<button class="btn gh" ${a("w1o", 1)}>오늘만</button>` : ""}<button class="btn" ${same ? a("w1s") + ">" + (td && td.L.some((x) => !x.done) ? "시작" : "훈련 보기") : a("w1p") + ">" + NAME(z) + (over || l && !first(plan()) ? " 바꾸기" : "에 담기")}</button></div></section>`;
  };
  const wrd = (z, v, L) => {
    if (L === v.L && v.c) return v.c.r.n;
    if (!L.length) return "휴식";
    return L.map((x) => {
      const k = x.fg ? +x.fg[1] || 0 : x.k === "run" && !(L === v.now ? (plan() || { p: {} }).p.nv : z.lv.nv) ? L === v.now ? PG5.r1(PG5.kv(x)) : kmo(z, x) : 0;
      return `${fnm(x)} ${k ? k + "km" : x.m ? x.m + "분" : ""}`.trim();
    }).join(", ");
  };
  const ask = (only) => {
    const z = Z, V = look(z).filter((v) => v.df && v.on && (!only || v.k === TODAY) && wrd(z, v, v.now) !== wrd(z, v, v.L));
    if (!V.length && (only || !lvD(z) || first(plan()))) return go1(only);
    const l = !only && !first(plan()) && lvD(z);
    sheet(`<div class="p mo5s w1a"><h2 class="h2">${only ? "오늘" : NAME(z)} 훈련을 바꿀까요?</h2><ul>${l ? `<li><span class="d">기록</span><s>${lvT(z, 1)}</s><b>${lvT(z)}</b></li>` : ""}${V.map((v) => `<li><span class="d">${v.k === TODAY ? "오늘" : WN[dw(v.k)] + "요일"}</span><s>${esc(wrd(z, v, v.now))}</s><b>${esc(wrd(z, v, v.L))}</b></li>`).join("")}</ul><div class="w1b two"><button class="btn gh" ${a("close")}>취소</button><button class="btn" ${a("w1y", only ? 1 : "")}>바꾸기</button></div></div>`);
  };
  const go1 = (only) => {
    const z = Z;
    closeSheet();
    const r = put(z, only);
    open(only ? { ...z, pick: z.pick && z.pick.k === TODAY ? z.pick : null } : z, r.I);
    T9.say9(only ? "오늘 훈련을 담았어요" : NAME(z) + "에 담았어요", () => {
      r.f();
      if ($q("#hubx")) {
        const L = cur9(TODAY).filter((x) => !x.done && !x.race);
        L[0] ? A.s2t(L[0].u) : tabgo("train", "train", { t: "prog" });
      }
    });
  };
  A.w1p = () => ask(0);
  A.w1o = () => ask(1);
  A.w1y = (o) => go1(+o || 0);
  A.w1s = () => open(Z, plan() ? wkI(plan(), Z.d0) : -1);
  A.w1x = () => {
    Z = null;
    back();
  };
  const run = (s) => {
    window.W1R = null;
    if (wd()) return;
    Z = read(s);
    const l = document.getElementById("lst");
    if (l) l.hidden = true;
    if (Z && !Z.past && Z.pick && Z.pick.x && !Z.pick.k && Z.days.every((d) => !d.L.length)) { // 훈련 하나만 보낸 것: 빈 주를 보여 주지 않고 바로 시작 화면
      const z = Z;
      Z = null;
      return open(z);
    }
    if (cur() && cur().n === "w1") return re();
    go("w1", {}, { full: 1 });
  };
  window.W1 = { sg, read, look, put, open, run };
  addEventListener("hashchange", () => {
    if (/^#w1\./.test(location.hash)) {
      const s = location.hash.slice(1, 601);
      history.replaceState(history.state, "", location.pathname + location.search);
      run(s);
    }
  });
  if (window.W1R) {
    const s = window.W1R;
    setTimeout(() => run(s), 0);
  }
})();
