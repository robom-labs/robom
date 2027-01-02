window.C90 = (() => {
  const HID = ["kb"];
  const T = [["dj", "다정", "몸부터 챙겨요", "#2f63cf", { m: "g", f: "f3" }, { m: "건우", f: "다온" }, "지금 좀 빨라요. 옆 사람하고 얘기할 수 있을 만큼만 낮춰 볼게요."], ["kk", "꼼꼼", "숫자와 까닭", "#14707f", { m: "m6", f: "f1" }, { m: "윤슬", f: "은정" }, "계획보다 12초 빨라요. 다음 1km는 정한 숫자로 맞춰 볼게요."], ["uq", "유쾌", "엉뚱한 소리", "#c23a5e", { m: "m4", f: "f2" }, { m: "준혁", f: "소희" }, "버스 놓쳤어요? 아직 3km예요. 천천히 가요."], ["cg", "친구", "편한 반말", "#1f7a55", { m: "m1", f: "f4" }, { m: "태식", f: "세라" }, "야, 빠르다. 지금 줄여."], ["hr", "호랑이", "엄한 감독", "#b3440f", { m: "m5", f: "f4" }, { m: "강철", f: "서경" }, "계획보다 12초 빠르다. 다음 1km는 10초 늦춰."], ["gc", "거칠게", "짧고 무섭게", "#17191f", { m: "m5", f: "f4" }, { m: "무진", f: "도연" }, "빨라. 줄여. 아직 빨라. 더 줄여."], ["kb", "까불이", "까불다 까먹음", "#8427b0", { m: "kbm", f: "kbf" }, { m: "콩이", f: "팥이" }, "야 빨라. 12초만 늦춰. 나 아직 말하는 중이야."]].filter((t) => !HID.includes(t[0])), TP = ["자세", "숨", "페이스", "먹기", "마음", "사람과 책", "여성", "해외", "대회", "신발", "회복", "농담"], TL = TP.filter((t) => !/^(여성|해외)$/.test(t)), P = { rnd: "M3 7h3.500c4 0 5 10 9 10H21M18 14l3 3-3 3M3 17h3.500c1.500 0 2.500-1.300 3.400-3M12.600 9.500C13.400 8 14.200 7 15.500 7H21M18 4l3 3-3 3", dj: "M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.300 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z", kk: "M9 6h11M9 12h11M9 18h11M3.500 6l1.200 1.200L6.800 5M3.500 12l1.200 1.200 2.100-2.200M3.500 18l1.200 1.200 2.100-2.200", uq: "M9 18V6l10-2v11.500M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z", cg: "M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-4", hr: "M8.500 8.500H21V12h-7.700M13.300 12a5 5 0 1 1-4.800-3.500M8.500 13.500h.01M5 4.500L6.200 6", gc: "M4 10v4h3l7 4V6L7 10zM17.500 9.500a4 4 0 0 1 0 5M7 14l1.500 5", kb: "M10.500 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM21.500 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM10.500 8h3M12 17c-1.500-1.600-4.500-1.400-7.500 1.500 3 1.300 6 .9 7.500-.8 1.500 1.700 4.500 2.100 7.500.8-3-2.900-6-3.100-7.500-1.500z" }, sv = (k, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`, by = (k) => T.find((t) => t[0] === k) || T[0];
  const NK = { dj: { m: "살살뛰는건우", f: "살살뛰는다온" }, kk: { m: "초시계윤슬", f: "초시계은정" }, uq: { m: "딴소리준혁", f: "딴소리소희" }, cg: { m: "옆집러너태식", f: "옆집러너세라" }, hr: { m: "강철감독", f: "서경감독" }, gc: { m: "무진장뛰어", f: "독한도연" }, kb: { m: "오두방정콩이", f: "오두방정팥이" } };
  T.forEach((t) => Object.defineProperty(t, 1, { get: () => NK[t[0]][S.cg] || NK[t[0]].m, enumerable: true }));
  if (HID.includes(S.ct)) {
    S.ct = "dj";
    S.coach = T[0][4][S.cg] || "g";
    save();
  }
  if (!S.c90) {
    const o = S.coach || "g", t = T.find((t2) => t2[4].m === o || t2[4].f === o) || T[0];
    S.ct = t[0];
    S.cg = /^f/.test(o) ? "f" : "m";
    const mp = { 호흡: "숨", "달리기 이야기": "사람과 책" }, L = (S.topics || []).map((x) => mp[x] || x).filter((x) => TP.includes(x));
    S.topics = L.join() === "자세,숨,마음,페이스" ? [] : L;
    S.talk = [0, 2, 3][S.talk] ?? 2;
    S.c90 = 2;
    save();
  }
  if (S.c90 === 1) {
    if ((S.topics || []).join() === "자세,마음,페이스") S.topics = [];
    S.c90 = 2;
    save();
  }
  if (S.topics && S.topics.some((t) => !TL.includes(t))) {
    S.topics = S.topics.filter((t) => TL.includes(t));
  }
  TK.splice(0, TK.length, ["기록만", "1km마다 기록만"], ["5분마다", "5분에 한 번쯤"], ["1분마다", "1분에 한마디"], ["계속", "처음부터 끝까지"]);
  const rnd = () => S.ct === "rnd", pick = () => {
    if (!rnd()) return S.ct;
    const d = typeof Run !== "undefined" && Run.o && Run.o._ct || ((L) => L[((/* @__PURE__ */ new Date()).getDate() + (S.crn || 0)) % L.length])(T.filter((t) => t[0] !== "gc" && (t[0] !== "kb" || window.C90D && C90D.kb)))[0];
    return d;
  }, sync = () => {
    const t = by(pick());
    S.coach = t[4][S.cg] || t[4].m;
    save();
    if (S.ct === "kb") setTimeout(() => ctl("kb"));
  }, D1 = /* @__PURE__ */ new Map(), CUT = /아프|어지러|^아니면 올려|^힘든 거면|집에 국|데우기만|불은 씻고|냄비|빨래|^아, 양말은|냉장고|우유|^운동화 먼지|속 버리는/, D = (k, g) => {
    const d = window.C90D && C90D[k] && C90D[k][g || S.cg] || null;
    if (!d || !window.cut9) return d;
    if (!D1.has(d)) D1.set(d, { ...d, X: d.L.map((x, i) => x[4] || !CUT.test(x[3]) ? 0 : [x[1] - 0.05, (d.L[i + 1] || x)[4] ? x[2] : (d.L[i + 1] || [0, x[2]])[1] - 0.02]).filter(Boolean), L: (/신발 ?끈/.test(d.L[0][3]) ? d.L.slice(3) : d.L).filter((x) => x[4] || !CUT.test(x[3])).flatMap((x, o) => {
      if (x[4]) return [x];
      const c = cut9(x[3]), n = c.reduce((q, y) => q + y.length, 0);
      let t = x[1];
      return c.map((y) => {
        const z = x.slice();
        z[1] = t;
        t += (x[2] - x[1]) * y.length / n;
        z[2] = t;
        z[3] = y;
        z.o = o;
        return z;
      });
    }) });
    return D1.get(d);
  }, nm = (k, g) => NK[k][g || S.cg] || by(k)[1];
  sync();
  const U = {}, pa3 = (f) => f.startsWith("v/") ? "snd236/" + f.slice(2) + ".mp3" : "snd90/" + f + ".mp3", src = (f) => window.C7U && C7U[f] ? Promise.resolve(C7U[f]) : U[f] || (U[f] = pull9(pa3(f), 1).then((b) => URL.createObjectURL(b)).catch(() => {
    delete U[f];
    return pa3(f);
  }));
  function seg(f, s, e, cb, tk) {
    const w = { dead: 0, a: null, s, e, get duration() {
      return e - s;
    }, get currentTime() {
      return this.a ? Math.max(0, this.a.currentTime - s) : 0;
    }, pause() {
      this.dead = 1;
      clearInterval(this.iv);
      if (this.a) this.a.pause();
    } };
    const end = (x) => {
      if (w.dead) return;
      w.dead = 1;
      clearInterval(w.iv);
      if (w.a) w.a.pause();
      if (Snd.cur === w) Snd.cur = null;
      cb && cb(x);
    };
    const g = setTimeout(() => end(1), 15e3);
    src(f).then((u) => {
      if (w.dead) return;
      const A2 = w.a = new Audio(u);
      A2.preload = "auto";
      A2.onerror = () => end(1);
      A2.onended = () => end();
      const go = () => {
        if (w.dead) return;
        try {
          A2.currentTime = s;
        } catch {
        }
        A2.play().then(() => clearTimeout(g)).catch(() => end(1));
        w.iv = setInterval(() => {
          if (w.dead) return clearInterval(w.iv);
          if (A2.currentTime >= e) return end();
          tk && tk(A2.currentTime);
        }, 60);
      };
      A2.readyState > 0 ? go() : A2.addEventListener("loadedmetadata", go, { once: true });
    });
    return w;
  }
  const op = Snd.play;
  Snd.play = function(k, cb) {
    if (k === "kb0") {
      this.stop();
      return this.cur = null;
    }
    if (typeof k === "string" && k.startsWith("c90|")) {
      this.stop();
      const [, f, s, e] = k.split("|");
      return this.cur = seg(f, +s, +e, cb);
    }
    if (typeof k === "string" && k.startsWith("n7|")) {
      this.stop();
      return this.cur = seg(k.slice(3), 0, 1e9, cb);
    }
    return op.call(this, k, cb);
  };
  const no = /\d|빨라|빠르|느려|처졌|아까|모자라|됐|까먹|킬로|거의 다|끝났|신발 ?끈|아프|어지러|답답하면|빨래|우유|냉장고|간판|병원|일일구|물 한 잔|목마르|물부터|손목시계|저녁에 뭐|살펴보세요/;
  const zok = (z) => {
    const f = Run.o && !Run.o.free && Run.T ? Run.e / Run.T : 0.5;
    return z === 0 ? Run.e < 480 : z === 2 ? f > 0.7 : z === 3 ? f > 0.96 : true;
  };
  let UV = { s: /* @__PURE__ */ new Set() };
  const used = () => UV.o === Run.o && UV.k === pick() ? UV : UV = { o: Run.o, k: pick(), s: /* @__PURE__ */ new Set() }, mark = (t) => {
    used().s.add(t);
  }, vox = (k) => {
    const d = D(k);
    return d ? (d.R || d.L).filter((x) => !x[4] && !no.test(x[3])).map((x) => x[3]) : [];
  }, out = () => {
    if (document.querySelector("#app.wide")) return false;
    const d = D(pick()), L = d ? (d.R || d.L).filter((x) => !x[4] && !no.test(x[3])) : [], u = used();
    return L.length > 0 && L.every((x) => u.s.has(x[3]) || !zok(x[0]));
  };
  const CT = {}, ctl = (k) => {
    const L = CT[k] || (CT[k] = []);
    if (!L.length) get9("data/ct_" + k + ".json", (L2) => {
      CT[k] = L2;
    });
    return CT[k];
  };
  let UT = {};
  const T6 = (s) => {
    s = Math.round(s);
    const m = Math.floor(s / 60), q = s % 60;
    return m + "분" + (q ? " " + q + "초" : "");
  }, K6 = (v) => (v < 10 ? v.toFixed(1) : String(Math.round(v))).replace(/\.0$/, "") + "km", H6 = (s) => {
    const m = Math.floor(s / 60), h = Math.floor(m / 60);
    return h ? h + "시간" + (m % 60 ? " " + m % 60 + "분" : "") : m + "분";
  }, kd6 = () => {
    const n = (Run.o || {}).n || "";
    return [/레이스|타임 트라이얼/.test(n) || Run.o.race ? "대회" : "", /걷기|걷뛰/.test(n) ? "걷뛰" : "", /인터벌|파틀렉|400|800|1km/.test(n) ? "인터벌" : "", /템포|페이스런|크루즈/.test(n) ? "템포" : "", /힐|언덕/.test(n) ? "언덕" : "", /롱런|LSD|롱 런/.test(n) ? "롱런" : "", /회복/.test(n) ? "회복런" : "", /이지|조깅|자유|존 2/.test(n) ? "이지런" : ""].filter(Boolean);
  }, cx6 = () => {
    const d = typeof N90 !== "undefined" && Run.o ? N90.now() : null, w = typeof W !== "undefined" && W[0] || {}, h = w.H ?? (/* @__PURE__ */ new Date()).getHours(), n = d && d.s && d.s.n || "", L = kd6(), c = new Set(L), A2 = (k, v) => v && c.add(k), tk = X6(), kt = tk || (Run.e > 120 && Run.km > 0.2 && !Run.o.free ? Run.T * Run.km / Run.e : Run.T / (L.includes("걷뛰") ? 540 : 360));
    A2("걷기", /걷기|걸어/.test(n) || d && d.rest);
    A2("뛰는구간", L.includes("걷뛰") && !c.has("걷기"));
    A2("쉬는구간", L.includes("인터벌") && d && d.i > 0 && d.rest);
    A2("빠른구간", /빠르|템포|페이스/.test(n));
    A2("제속도", d && d.tg && d.st === "ok");
    A2("빠름", d && d.tg && d.st === "fa");
    A2("느림", d && d.tg && d.st === "sl");
    A2("자유", Run.o.free);
    const n3 = rp3(d), l3 = lp3(), o3 = df3();
    A2("첫반복", n3 && n3[0] === 1);
    A2("끝반복", n3 && n3[0] === n3[1]);
    A2("1km빨라짐", l3 !== null && l3 <= -3);
    A2("1km느려짐", l3 !== null && l3 >= 3);
    A2("지난번보다빠름", o3 !== null && o3 <= -3);
    A2("지난번보다느림", o3 !== null && o3 >= 3);
    A2("더위", w.t >= 26);
    A2("추위", w.t <= 6);
    A2("대회앞둠", (S.races || []).length > 0);
    A2("눈", w.sn);
    A2("비", w.mm > 0 && !w.sn);
    A2("바람", w.w >= 7);
    A2("먼지", w.pm > 80);
    A2("밤", h >= 20 || h < 4);
    A2("새벽", h >= 4 && h < 7);
    A2("저녁", h >= 17 && h < 20);
    A2("일월화수목금토"[(/* @__PURE__ */ new Date()).getDay()] + "요일", 1);
    return { c, L, d, sn: ["겨울", "봄", "여름", "가을"][Math.floor(((/* @__PURE__ */ new Date()).getMonth() + 1) % 12 / 3)], m: Run.e / 60, k: Run.km, g: Run.o.free ? Math.min(0.6, Run.e / 4500) : tk ? Run.km / tk : Run.e / Run.T, r: Run.o.free ? null : kt - Run.km, rk: tk ? tk - Run.km : null, q: Run.o.free ? null : (Run.T - Run.e) / 60, D: Run.o.free ? 0 : kt };
  }, X6 = () => {
    const g = Run.o && Run.o.g, x = Run.sg && Run.sg.length === 1 ? LIB.find((z) => z.n === Run.o.n) : null;
    return g && g.length > 1 && g[1] ? g[1] : x && x.km && !g ? x.km : 0;
  }, in6 = (v, R2) => v != null && v >= R2[0] && v <= R2[1], ok6 = (u, z) => {
    const f = u[2];
    if (!f) return 1;
    if (f.season && !f.season.includes(z.sn)) return 0;
    if (f.d && f.k && z.rk == null) return 0;
    if (f.a && !(UT.t && Run.e - UT.t[f.a] >= 240)) return 0;
    if (f.g && !in6(z.g, f.g) || f.m && !in6(z.m, f.m) || f.k && !in6(z.k, f.k) || f.r && !in6(z.rk, f.r) || f.q && !in6(z.q, f.q)) return 0;
    if (f.t && !f.t.some((t) => z.c.has(t))) return 0;
    if (f.d && !f.d.some((d) => Math.abs(z.D - d) <= d * 0.08)) return 0;
    return !f.c || f.c.every((c) => c[0] === "!" ? !z.c.has(c.slice(1)) : z.c.has(c));
  }, kt3 = (f) => f && f.k && f.k[1] - f.k[0] <= 0.151, tight = (f) => !f ? 0 : f.a || f.r || f.q || kt3(f) || f.m && f.m[1] - f.m[0] <= 0.7 ? 2 : f.m && f.m[1] - f.m[0] <= 6 || f.g && f.g[1] - f.g[0] <= 0.25 || f.c && f.c.some((c) => c === "쉬는구간" || c === "걷기") ? 1 : 0, rp3 = (d) => {
    const m = /(\d+)\D+(\d+)/.exec(d && d.k || "");
    return m ? [+m[2], +m[1]] : null;
  }, lp3 = () => {
    const q = Run._sp || [];
    return q.length > 1 && Run.km % 1 < 0.35 ? Math.round(q.at(-1)) - Math.round(q.at(-2)) : null;
  }, bf3 = () => {
    if (UT.bo === Run.o) return UT.bp;
    let r = 0;
    try {
      for (const k of Object.keys(Plan.d).sort().reverse()) {
        const x = k <= TODAY && Plan.d[k].find((x2) => x2.k === "run" && x2.done && x2.id === Run.o.n && x2.dk >= 1 && x2.did);
        if (x) {
          r = x.did * 60 / x.dk;
          break;
        }
      }
    } catch {
    }
    if (UT.o === Run.o) {
      UT.bo = Run.o;
      UT.bp = r;
    }
    return r;
  }, df3 = () => {
    const b = bf3();
    return b && Run.km > 1 ? Math.round(Run.e / Run.km - b) : null;
  }, dn3 = () => {
    const t = /* @__PURE__ */ new Date(TODAY + "T00:00"), m = TODAY.slice(0, 7);
    let u = 0, w = 0;
    t.setDate(t.getDate() - (t.getDay() + 6) % 7);
    for (const k in Plan.d) if (k <= TODAY) {
      for (const x of Plan.d[k]) if (x.k === "run" && x.done) {
        if (k.slice(0, 7) === m) u += x.dk || 0;
        if (/* @__PURE__ */ new Date(k + "T00:00") >= t) w++;
      }
    }
    return [u, w];
  }, fill = (t) => {
    if (!/\{/.test(t)) return t;
    const z = cx6(), n3 = rp3(z.d), tp = z.d && z.d.tg ? N5.ps(z.d.tg) : [], w3 = typeof W !== "undefined" && W[0] || {}, V = { i: () => n3 ? n3[0] + "번째" : 0, j: () => n3 ? n3[1] + "번" : 0, c: () => n3 && n3[1] > n3[0] ? n3[1] - n3[0] + "번" : 0, s: () => z.d && Run.sg.length > 1 && z.d.lf >= 8 ? z.d.lf < 60 ? Math.round(z.d.lf / 5) * 5 + "초" : T6(Math.round(z.d.lf / 10) * 10) : 0, m: () => z.d && Run.sg.length > 1 && !z.d.rest && z.d.left >= 0.05 ? z.d.left < 0.995 ? Math.round(z.d.left * 100) * 10 + "m" : K6(z.d.left) : 0, t: () => tp.length ? T6(Math.round(tp.reduce((q, x) => q + x, 0) / tp.length / 5) * 5) : 0, g: () => {
      const x = z.d && tp.length > 1 ? z.d.st === "fa" ? tp[0] - z.d.pa : z.d.st === "sl" ? z.d.pa - tp[1] : 0 : 0;
      return x >= 3 ? Math.round(x) + "초" : 0;
    }, b: () => {
      const x = lp3();
      return x !== null && Math.abs(x) >= 3 && Math.abs(x) < 60 ? Math.abs(x) + "초" : 0;
    }, o: () => {
      const x = df3();
      return x !== null && Math.abs(x) >= 3 && Math.abs(x) < 90 ? Math.abs(x) + "초" : 0;
    }, y: () => bf3() ? T6(bf3()) : 0, h: () => {
      const n = /* @__PURE__ */ new Date(), m = n.getMinutes();
      return (n.getHours() % 12 || 12) + "시" + (m ? " " + m + "분" : "");
    }, w: () => w3.t === void 0 ? 0 : w3.t < 0 ? "영하 " + -Math.round(w3.t) + "도" : Math.round(w3.t) + "도", x: () => w3.w >= 1 ? "초속 " + Math.round(w3.w) + "미터" : 0, u: () => {
      const u = dn3()[0] + Run.km;
      return u >= 5 ? Math.round(u) + "km" : 0;
    }, z: () => dn3()[1] + 1 + "번째", f: () => X6() ? K6(X6()) : 0, p: () => z.d && z.d.pa > 150 && z.d.pa < 900 && Run.km > 0.1 ? T6(z.d.pa) : 0, a: () => Run.km > 0.3 ? T6(Run.e / Run.km) : 0, e: () => Run.e >= 60 ? H6(Run.e) : 0, k: () => Run.km >= 0.5 ? K6(Run.km) : 0, r: () => z.rk > 0.2 ? K6(z.rk) : 0, l: () => z.q > 1 ? H6(z.q * 60) : 0, v: () => Run._sp && Run._sp.length && Run.km % 1 < 0.35 ? T6(Run._sp.at(-1)) : 0 };
    let bad = 0;
    const o = t.replace(/\{(\w)\}/g, (_, k) => {
      const v = V[k] && V[k]();
      if (!v) bad = 1;
      return v;
    });
    return bad ? "" : o;
  };
  const ct2 = (k) => {
    if (!/^(kk|cg)$/.test(k)) return;
    const q = CT[k + "2"];
    if (q !== 2) {
      if (!q) CT[k + "2"] = 1;
      get9("data/ct_" + k + "_2.json", (L) => {
        CT[k] = CT[k].concat(L);
        CT[k + "2"] = 2;
      }, () => {
        CT[k + "2"] = 3;
      });
    }
  };
  const tv = () => ph5() && S.talk === 0 && window.KM1 && !KM1() ? 3 : S.talk;
  let RC5 = [];
  const rc5 = () => {
    const k = pick(), L = ctl(k), V = cvl()[k + "_" + S.cg];
    if (L.length) ct2(k);
    if (!L.length || !V || /^(kk|cg)$/.test(k) && CT[k + "2"] === 1) return null;
    if (RC5[0] !== L || RC5[1] !== V) {
      const R2 = /* @__PURE__ */ new Set();
      ua(L).forEach((a2, i) => {
        if (a2.length && a2.every((x) => V[x.h])) R2.add(TP[L[i][0]]);
      });
      RC5 = [L, V, R2];
    }
    return RC5[2];
  }, tl5 = () => {
    const R2 = ph5() && rc5();
    return R2 ? TL.filter((t) => R2.has(t)) : TL;
  }, te = () => {
    if (!ph5()) return S.topics;
    const L = tl5();
    return S.topics.filter((t) => L.includes(t));
  };
  const h7 = (s) => {
    let a2 = 3735928559, b = 1103547991;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a2 = Math.imul(a2 ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a2 = Math.imul(a2 ^ a2 >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
    b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a2 ^ a2 >>> 13, 3266489909);
    return ((b >>> 0) % 1048576 * 4294967296 + (a2 >>> 0)).toString(36).padStart(11, "0").slice(-7);
  };
  let MM = {};
  const mem = (k) => {
    const c = S.ctm && S.ctm.v === 263 ? S.ctm : (delete S.ctu, S.ctm = { v: 263 });
    if (MM.k !== k || MM.c !== c) {
      const m = /* @__PURE__ */ new Map(), s = c[k] || "";
      let n = 0;
      for (let i = 0; i < s.length; i += 7) m.set(s.slice(i, i + 7), n++);
      MM = { k, c, m, n };
    }
    return MM;
  }, put3 = (M, h) => {
    M.m.delete(h);
    M.m.set(h, M.n++);
  }, sav = (M) => {
    M.c[M.k] = [...M.m.keys()].slice(-8e3).join("");
    save();
  };
  const hn = (t) => t.replace(/[^가-힣]/g, "").length, UA = /* @__PURE__ */ new WeakMap(), ua = (L) => {
    let a2 = UA.get(L);
    if (!a2) {
      a2 = L.map((u) => {
        const b = u[1].filter((x, j) => x[0] === "{" || u[1].indexOf(x) === j).map((t) => {
          const v = /\{/.test(t);
          return { t, h: h7(t), v, s: !v && hn(t) <= 12 };
        }), f = u[2] && u[2].pull;
        b.k = b.some((x) => x.v) ? 2 : f != null ? +!!f : b.reduce((q, x) => q + hn(x.t), 0) <= 14 ? 1 : 0;
        return b;
      });
      UA.set(L, a2);
    }
    return a2;
  };
  let CV = {}, SL = {};
  const NV = {};
  const cvl = () => {
    get9("data/cv_236.json", (j) => {
      CV = j;
      SL = {};
    });
    return CV;
  }, vk3 = (k, v) => v ? `c90|v/${k}_${S.cg}_${v[0]}|${v[1]}|${v[2]}` : "", lst = (k, snd) => {
    const L = ctl(k);
    if (!snd) return L;
    const V = cvl()[k + "_" + S.cg] || NV;
    if (SL.L === L && SL.V === V && SL.k === k && SL.g === S.cg) return SL.A;
    const A2 = L.slice(), au = /* @__PURE__ */ new Map();
    ua(L).forEach((a2, i) => {
      const v = a2.map((x) => vk3(k, V[x.h]));
      if (v.every(Boolean)) au.set(i, v);
    });
    const d = D(k);
    (d ? d.R || d.L : []).filter((x) => !x[4] && !no.test(x[3])).forEach((x) => {
      au.set(A2.length, [`c90|${k}_${S.cg}|${x[1]}|${x[2]}`]);
      A2.push([99, [x[3]], [{ m: [0, 6] }, null, { g: [0.7, 1] }, { g: [0.96, 1] }][x[0]]]);
    });
    SL = { L, V, k, g: S.cg, A: A2, au };
    return A2;
  };
  const ut3 = (k) => {
    if (UT.o !== Run.o || UT.k !== k) UT = { o: Run.o, k, y: /* @__PURE__ */ new Set(), at: {}, c: {}, n: 0, nf: 0, Q: [], w: 0, fr: [], n0: mem(k).n };
    return UT;
  }, src3 = (f) => {
    const b = f && (f.b || f.src);
    return b ? [].concat(b).filter((x) => !/^V-/.test(x)).map((x) => "#" + x) : [];
  }, one = (k, L, i, M) => {
    const u = L[i], a2 = ua(L)[i];
    src3(u[2]).forEach((x) => UT.y.add(x));
    if (u[2] && u[2].y) UT.y.add(u[2].y);
    if (u[2] && u[2].n) (UT.t = UT.t || {})[u[2].n] = Run.e;
    UT.lt = u[0];
    UT.c[u[0]] = (UT.c[u[0]] || 0) + 1;
    a2.forEach((x) => {
      put3(M, x.h);
      UT.at[x.h] = Run.e;
    });
    UT.nf = a2.k ? UT.nf + 1 : 0;
    sav(M);
  };
  const nx = (snd, see) => {
    const k = pick();
    if (!ctl(k).length) return ut3(k).w++ < 6 ? "w" : null;
    const L = lst(k, snd);
    ut3(k);
    while (UT.Q.length) {
      const q = UT.Q.shift(), t = fill(q[0]);
      if (t) {
        UT.on = q[1] ? 0 : 1;
        return [t, q[1]];
      }
      UT.Q = [];
    }
    if (snd) ct2(k);
    const M = mem(k), z = cx6(), a2 = ua(L), au = snd ? SL.au : null, w = te().map((t) => TP.indexOf(t)).filter((i2) => TL.includes(TP[i2])), since = (i2) => Math.min(...a2[i2].map((x) => UT.at[x.h] === void 0 ? 1e9 : Run.e - UT.at[x.h])), sm = (i2) => !a2[i2].k && src3(L[i2][2]).some((x) => UT.y.has(x)), ok = (i2) => ok6(L[i2], z) && !sm(i2) && !(UT.kn === Math.floor(z.k) && kt3(L[i2][2])) && (!a2[i2].k || since(i2) >= (a2[i2].k === 1 ? 660 : 900)) && a2[i2].every((x) => !x.v || fill(x.t)), long = (i2) => {
      const q = a2[i2].filter((x) => !x.s && !x.v);
      return q.length ? q : a2[i2];
    }, n1 = (i2) => !a2[i2].k && long(i2).every((x) => !M.m.has(x.h)), age = (i2) => Math.max(...long(i2).map((x) => M.m.get(x.h) ?? -1)), td = (i2) => a2[i2].k || age(i2) < UT.n0 || snd && since(i2) >= 5400;
    let C = [];
    L.forEach((u, i2) => {
      if (ok(i2) && td(i2)) C.push(i2);
    });
    const Y2 = C.filter((i2) => !(L[i2][2] && L[i2][2].y && UT.y.has(L[i2][2].y)));
    if (Y2.length) C = Y2;
    if (snd) {
      const V = C.filter((i2) => au.has(i2));
      C = !see ? V : V.some(n1) ? C.filter((i2) => au.has(i2) || a2[i2].k === 2) : C;
    }
    UT.sg = 0;
    if (!C.length) return null;
    let F = w.length ? C.filter((i2) => L[i2][0] === 99 || a2[i2].k || w.includes(L[i2][0])) : C;
    if (!F.length) F = C;
    const sg = z.d ? z.d.i + "|" + !!z.d.rest : "", ch = UT.n && sg !== UT.sq;
    UT.sq = sg;
    let hi = 0;
    if (!UT.n) {
      const H2 = F.filter((i2) => L[i2][2] && L[i2][2].y === "hi");
      if (H2.length) {
        F = H2;
        hi = 1;
      }
    } else if (ch) {
      const H2 = F.filter((i2) => (a2[i2].k || n1(i2)) && /빠른구간|쉬는구간|뛰는구간|걷기/.test((L[i2][2] && L[i2][2].c || []).filter((c) => c[0] !== "!").join()));
      if (H2.length) F = H2;
    }
    const old = (A2, q) => {
      const G = A2.map((i2) => [age(i2), i2]).sort((x, y) => x[0] - y[0]);
      return G.slice(0, Math.max(1, Math.ceil(G.length * q))).map((x) => x[1]);
    }, T2 = F.filter((i2) => !a2[i2].k), B = F.filter((i2) => a2[i2].k);
    let N = T2.filter(n1);
    const few = N.length < Math.max(T2.length * 0.35, w.length ? 45 : 0);
    if (few) ct2(k);
    if (!snd && !N.length && CT[k + "2"] === 1 && UT.w++ < 6) return "w";
    if (!N.length && w.length && UT.n && !ch) N = C.filter(n1);
    const sn = N.length;
    if (!N.length && T2.length) N = old(T2, 0.05);
    const R2 = Run.o.free || !Run.T ? Math.max(1800, 3600 - Run.e) : Math.max(60, Run.T - Run.e), sl = R2 / (([1e9, 300, 55, 9][tv()] || 55) + 6), st = sn || T2.length, by2 = (q) => (A2) => A2.filter((i2) => tight(L[i2][2]) === q);
    let P2 = [];
    if (!hi && B.length && N.length && !by2(2)(N).length && UT.nf < 4 && Math.random() > Math.min(sn ? 0.6 : 0.4, Math.max(0.12, st / sl)) || !N.length) {
      const G = [2, 1].map((q) => by2(q)(B)).find((q) => q.length && Math.random() < 0.7) || B, g = G.filter((i2) => a2[i2].k === 2), p = G.filter((i2) => a2[i2].k === 1);
      P2 = old(!p.length || g.length && Math.random() < 0.5 ? g : p, 0.35);
    }
    if (!B.length || snd && !see) {
      const c = st + B.length * R2 / 600, l = T2.filter((i2) => since(i2) === 1e9).length;
      UT.sg = Math.min(120, Math.ceil(R2 / Math.max(1, c)));
      // 이번 달리기에서 아직 안 한 말(l)이 처음의 열에 셋, 많아야 스무 개도 안 남으면 그때만 남은 시간에 나눠 쓴다
      UT.p0 = Math.max(UT.p0 || 0, l);
      UT.lw = l < Math.min(20, UT.p0 * 0.3) ? Math.min(300, Math.max(UT.sg, Math.ceil(R2 / (l + 1)))) : 0;
    }
    if (!P2.length) P2 = [2, 1].map((q) => by2(q)(N)).find((q) => q.length) || [];
    if (!P2.length && Run.e < 60 && !UT.n) P2 = N.filter((i2) => {
      const g = L[i2][2] && L[i2][2].g;
      return g && g[0] <= 0.05 && g[1] <= 0.5;
    });
    if (!P2.length) {
      const own = N.filter((i2) => !(L[i2][2] && L[i2][2].s)), B2 = own.length ? own : N, cnt = {};
      B2.forEach((i2) => cnt[L[i2][0]] = (cnt[L[i2][0]] || 0) + 1);
      const t = Object.keys(cnt).map(Number).filter((x, _, q) => q.length === 1 || x !== UT.lt).sort((a3, b) => (UT.c[a3] || 0) / Math.sqrt(cnt[a3]) - (UT.c[b] || 0) / Math.sqrt(cnt[b]))[0];
      P2 = B2.filter((i2) => L[i2][0] === t);
    }
    const i = P2[Math.floor(Math.random() * P2.length)], v = snd && au.get(i) || [], s = v[0] || "", l = a2[i].map((x, j) => [x.t, v[j] || ""]), f = fill(l.shift()[0]);
    if (!f) return null;
    one(k, L, i, M);
    UT.Q = l;
    UT.on = s ? 0 : 1;
    UT.g = (9 + Math.random() * 21) * (k === "gc" ? 1.6 : 1);
    const m = UT.n++ % 15 === 7 && !s && typeof ME !== "undefined" && ME.n && !/^\d|^「/.test(f) ? ME.n + (/^(dj|kk|uq)$/.test(k) ? "님, " : k === "kb" && /[가-힣]$/.test(ME.n) ? (ME.n.charCodeAt(ME.n.length - 1) - 44032) % 28 ? "아, " : "야, " : ", ") : "";
    return [m + f, s];
  }, txt = () => {
    const r = nx(0);
    return r && r !== "w" ? r[0] : null;
  }, has3 = () => {
    const k = pick();
    return ctl(k).length ? (lst(k, 1), SL.au.size > 0) : !!D(k);
  }, pre = () => {
    const k = pick();
    ctl(k);
    cvl();
    if (D(k)) src(k + "_" + S.cg);
  }, KF = { dj: [["{n}킬로 왔어요. 이번 1km는 {v} 걸렸어요.", "어, 벌써 {n}킬로예요. 방금 건 {v}.", "{n}킬로 지나요. {v}, 괜찮으세요?", "여기가 {n}킬로예요. {v} 만에 왔어요.", "{v} 걸렸어요. {n}킬로예요, 지금.", "{n}킬로요. 시계는 {v}래요. 숨은 어때요?", "하나 더 왔어요. {n}킬로, {v}.", "{n}킬로예요. {v}면 저는 좋은데, 어떠세요?", "지금 막 {n}킬로 넘었어요. {v} 걸렸고요.", "{n}킬로. {v}. 이대로 살살 가요."], ["{n}킬로예요. {v}. 앞 1km보다 {d}초 빨라졌는데, 안 급하세요?", "{n}킬로 왔어요. {v}, {d}초 빨라요. 숨 한번 볼까요.", "{v}, {n}킬로예요. 조금 빨라졌어요. {d}초요."], ["{n}킬로예요. {v}. 앞 1km보다 {d}초 천천히 왔어요. 그래도 돼요.", "{n}킬로 왔어요. {v}. {d}초 느긋해졌네요.", "{v} 걸렸어요. {n}킬로. {d}초쯤 쉬어 간 셈이에요."], ["이번 1km는 {v} 걸렸어요.", "방금 1km는 {v}.", "{v} 만에 왔어요.", "시계는 {v}래요.", "아, {v} 걸렸어요."]], kk: [["{n}킬로 통과. 이번 1km {v}입니다.", "{n}킬로. 구간 기록 {v}.", "{v}. {n}번째 1km예요.", "지금 {n}킬로, 방금 구간은 {v} 나왔어요.", "{n}킬로 기록 읽을게요. {v}.", "구간 {n}번, {v}. 적어 뒀어요.", "{n}킬로 지점이에요. 1km에 {v} 썼어요.", "{v}에 끊었어요. {n}킬로예요.", "{n}킬로. 시계로 {v}, 반올림한 값이에요.", "{n}킬로 표시 지났어요. 이번 칸은 {v}."], ["{n}킬로, {v}. 앞 구간보다 {d}초 빨라요.", "{v}. {n}킬로예요. {d}초 줄었어요.", "{n}킬로 {v}. 빼 보면 앞 구간보다 {d}초 덜 걸렸어요."], ["{n}킬로, {v}. 앞 구간보다 {d}초 늦어요.", "{v}. {n}킬로예요. {d}초 늘었어요.", "{n}킬로 {v}. 빼 보면 앞 구간보다 {d}초 더 걸렸어요."], ["이번 1km {v}.", "구간 기록은 {v}.", "이번 칸은 {v} 나왔어요.", "1km에 {v} 썼어요.", "{v}에 끊었어요."]], uq: [["{n}킬로! {v} 걸렸어요. 시계가 안 봐주네.", "띵동, {n}킬로 왔어요. 걸린 시간 {v}.", "{n}킬로래요. {v}. 누가 셌지. 저네.", "{v} 만에 {n}킬로. 도장 쾅.", "{n}킬로 지나갑니다. {v}. 손 흔들어 주세요.", "{n}킬로. {v}. 이거 자랑해도 되는 거죠?", "자, {n}킬로 됐고요. {v} 나왔고요. 저는 신났고요.", "어디 보자, {n}킬로에 {v}. 맞네, 맞아.", "{n}킬로 역이에요. 여기까지 {v}. 안 내리시죠?", "{v}! {n}킬로! 순서 바꿔 봤어요."], ["{n}킬로, {v}. 앞 1km보다 {d}초 빨라요. 뭐 쫓아와요?", "{v}. {n}킬로. {d}초를 어디서 주워 왔네.", "{n}킬로에 {v}. {d}초 빨라졌어요. 저 두고 가지 마요."], ["{n}킬로, {v}. {d}초 천천히 왔네. 구경했구나.", "{v}. {n}킬로예요. 앞 1km보다 {d}초 늦은 거, 저만 알게요.", "{n}킬로에 {v}. {d}초는 길에 두고 왔네요."], ["걸린 시간 {v}.", "{v} 나왔어요, 이번 1km.", "이번 거 {v}. 도장 쾅.", "시계가 {v} 하네.", "참, {v} 걸렸어요."]], cg: [["{n}킬로 됐다. 이번 거 {v}.", "야, {n}킬로. {v} 걸렸어.", "{n}킬로 왔네. {v}. 괜찮지?", "{v}. {n}킬로 찍었다.", "방금 {n}킬로 지났어. {v} 나왔더라.", "{n}킬로. 시계 보니까 {v}.", "{n}킬로야. {v}. 이 정도면 됐지 뭐.", "봐 봐, {n}킬로. {v}.", "{n}킬로 끝. 이번 1km {v}.", "{v} 걸려서 {n}킬로. 잘 가고 있네."], ["{n}킬로, {v}. 아까 1km보다 {d}초 빨라. 너 급해?", "{v}, {n}킬로. {d}초 당겼네.", "{n}킬로에 {v}. {d}초 빨라졌다. 숨은 괜찮고?"], ["{n}킬로, {v}. 아까 1km보다 {d}초 늦어. 뭐 어때.", "{v}, {n}킬로. {d}초 풀렸네. 놔둬.", "{n}킬로에 {v}. {d}초 더 걸렸어. 이대로 가자."], ["이번 거 {v}.", "{v} 걸렸어.", "시계 보니까 {v}.", "방금 1km {v} 나왔다.", "아 그리고 {v}."]], kb: [["{n}킬로다! {v}! 아 내가 다 숨차.", "잠깐만 잠깐만, {n}킬로 됐어. {v}.", "{n}킬로! {v}! 두 번 봤어, 맞아.", "야야 {n}킬로 지났어. {v} 걸렸고. 나 봤어, 방금.", "{v}! 뭐가 {v}냐면, {n}킬로 오는 데.", "{n}킬로. {v}. 이거 말하려고 아까부터 기다렸다.", "오 {n}킬로. 시계 어딨지. 아 여깄다. {v}.", "{n}킬로 왔다아. {v}.", "{n}킬로래. {v}래. 나는 듣고 말하는 거야.", "자 발표하겠습니다. {n}킬로, {v}. 이상."], ["{n}킬로 {v}! 앞 1km보다 {d}초 빨라. 야 같이 가.", "{v}! {n}킬로! {d}초 빨라졌어. 나 말 줄여야겠다.", "{n}킬로에 {v}. {d}초 빨라. 내 농담이 밀었나."], ["{n}킬로 {v}. {d}초 늦었어. 내가 말을 너무 시켰나 봐.", "{v}. {n}킬로. {d}초 천천히 왔네. 좋다, 나 할 말 많아.", "{n}킬로에 {v}. 앞 1km보다 {d}초 더 걸렸대. 비밀로 할게."], ["아 맞다, {v}.", "그리고 {v} 걸렸어.", "{v}! 봤지?", "이번 1km {v}래.", "시계는 {v}라는데."]], hr: [["{n}킬로. {v}다.", "{n}킬로 지났어. 이번 건 {v}.", "{v}. {n}킬로다. 숨부터 봐.", "{n}킬로 왔다. {v} 걸렸고. 그대로 가.", "여기가 {n}킬로야. {v}.", "{n}킬로다. 1km에 {v} 썼어.", "{v} 나왔다. {n}킬로야. 숫자는 듣고 잊어.", "{n}킬로. 방금 1km {v}. 어깨 한 번 내리고.", "{n}킬로 넘었다. {v}. 하던 대로.", "자, {n}킬로. {v}. 다음 거 하자."], ["{n}킬로. {v}다. 앞 1km보다 {d}초 빨라. 서두른 거면 늦춰.", "{v}. {n}킬로야. {d}초 당겼어. 숨이 편하면 놔두고.", "{n}킬로에 {v}. {d}초 빨라졌거든. 뒤를 생각해."], ["{n}킬로. {v}다. 앞 1km보다 {d}초 늦어. 모양만 지키면 돼.", "{v}. {n}킬로야. {d}초 늦었는데 괜찮아.", "{n}킬로에 {v}. {d}초 더 걸렸거든. 숨 고르고 가."], ["이번 건 {v}.", "{v} 걸렸어.", "1km에 {v}다.", "방금 1km {v}.", "기록은 {v}."]], gc: [["{n}킬로. {v}. 다음.", "{n}킬로. {v} 걸렸어. 더 가.", "{v}. {n}킬로. 봤지.", "{n}킬로 찍었다. {v}. 계속.", "{n}킬로. {v}. 좋아하기는 이르고.", "야, {n}킬로. {v}.", "{v}라고. {n}킬로야.", "{n}킬로. 이번 거 {v}. 고개 들어.", "{n}킬로 끝났어. {v}. 다음 거.", "{n}킬로. {v}. 말대꾸는 이따 해."], ["{n}킬로. {v}. {d}초 빨라. 까불지 마.", "{v}. {n}킬로. 앞에 거보다 {d}초 당겼어. 진정하라고.", "{n}킬로에 {v}. {d}초 빨라졌다니까. 줄여."], ["{n}킬로. {v}. {d}초 늦어. 딴생각했지.", "{v}. {n}킬로. 앞에 거보다 {d}초 늘어졌어. 팔 쳐.", "{n}킬로에 {v}. {d}초 늦었다니까. 됐어, 가."], ["{v}.", "이번 거 {v}.", "{v} 걸렸어.", "{v}. 봤지.", "{v}라고."]] }, km3 = (n, s, plain, see) => {
    const k = pick(), L = ctl(k), q = KF[k] || KF.dj, V = T6(s), b = (Run._sp || [])[n - 2], d = b ? Math.round(s) - Math.round(b) : 0, mx = kd6().some((x) => /인터벌|걷뛰|언덕|템포/.test(x)), fr = (A2, t) => {
      let B = A2.map((x, i) => t + i).filter((x) => !UT.fr.includes(x));
      if (!B.length) {
        UT.fr = UT.fr.filter((x) => x[0] !== t || UT.fr.lastIndexOf(x) > UT.fr.length - 3);
        B = A2.map((x, i) => t + i).filter((x) => !UT.fr.includes(x));
      }
      const c = B[Math.floor(Math.random() * B.length)];
      UT.fr.push(c);
      return A2[+c.slice(1)];
    }, pt = (t) => t.replace(/\{n\}/g, n).replace(/\{v\}/g, V).replace(/\{d\}/g, Math.abs(d));
    ut3(k);
    UT.kn = n;
    UT.Q = [];
    if (!plain && L.length) {
      const M = mem(k), z = { ...cx6(), k: n + 0.05 }, a2 = ua(L), B = L.map((u, i) => i).filter((i) => kt3(L[i][2]) && L[i][2].k[0] <= n + 0.05 && L[i][2].k[1] >= n && ok6(L[i], z) && (see || a2[i].every((x) => (cvl()[k + "_" + S.cg] || {})[x.h])) && !src3(L[i][2]).some((x) => UT.y.has(x)) && !a2[i].some((x) => !x.s && M.m.has(x.h)) && a2[i].every((x) => !/\{/.test(x.t) || fill(x.t)));
      if (B.length) {
        const i = B[Math.floor(Math.random() * B.length)], t = a2[i][0].t, v = a2[i].map((x) => vk3(k, (cvl()[k + "_" + S.cg] || {})[x.h])), e = a2[i].some((x) => /\{[vpa]\}/.test(x.t)) ? "" : pt(fr(q[3], "t"));
        one(k, L, i, M);
        if (a2[i].length > 1) {
          UT.Q = a2[i].slice(1).map((x, j) => [x.t, v[j + 1]]).concat(e ? [[e, ""]] : []);
          UT.on = v[0] ? 0 : 1;
          return [fill(t), v[0]];
        }
        return [fill(t) + (e && " " + e), v[0]];
      }
    }
    return [pt(!mx && d <= -3 && d > -60 ? fr(q[1], "f") : !mx && d >= 3 && d < 60 ? fr(q[2], "s") : fr(q[0], "p")), ""];
  }, more = () => UT.o === Run.o && UT.Q && UT.Q.length > 0;
  let KB = {};
  if (typeof VL !== "undefined") VL.kbm = VL.kbf = ["간다 간다 간다!", "어깨 내려. 언제 올라갔지.", "후우. 라면 식히듯이.", "발 짧게 많이. 다다다.", "떡볶이."];
  const say = (L) => {
    UT.on = 0;
    const k = pick(), d = D(k);
    if (!d) {
      if (k !== "kb") return null;
      const q = L + "|" + Run.li;
      if (KB.o === Run.o && KB.q === q) return KB.r;
      let t = txt() || "";
      while (more()) t += " " + (txt() || "");
      if (!t.trim()) t = Run.e < 90 ? "자 출발! 나 오늘 준비한 얘기가 서른 개야. 하나도 안 외웠어." : "어깨 툭. 나 방금 무슨 말 하려고 했지.";
      Run.lt = -t.length * 0.15;
      KB = { o: Run.o, q, r: ["kb0", t, L] };
      return KB.r;
    }
    const z = L === "hi" || L === "a1" ? 0 : L === "a6" || L === "a7" ? 2 : L === "a8" ? 3 : 1, Q = (d.R || d.L).filter((x2) => x2[0] === z && !x2[4] && !no.test(x2[3])), A2 = Q.length ? Q : (d.R || d.L).filter((x2) => !x2[4] && !no.test(x2[3]));
    if (!A2.length) return null;
    const w5 = !!document.querySelector("#app.wide"), B_ = w5 ? A2 : A2.concat((d.R || d.L).filter((x2) => !x2[4] && !no.test(x2[3]) && !A2.includes(x2) && zok(x2[0]))), u = used(), x = w5 ? A2[Math.max(0, Run.li) % A2.length] : B_.find((y) => !u.s.has(y[3])) || B_[0];
    return [`c90|${k}_${S.cg}|${x[1]}|${x[2]}`, x[3], L];
  }, gp3 = (v, s, w) => v === 3 ? w ? Math.min(240, Math.max(20, w * 0.7)) : s > 20 ? Math.max(20, Math.round(s / 3)) : Math.max(9, s) : v === 2 ? w ? Math.max(60, w) : Math.min(60, Math.max(55, s)) : Math.max(s, [1e9, 300][v] || 55), gap = () => UT.sg && UT.o === Run.o && !UT.Q.length ? gp3(tv(), UT.sg, UT.lw) : UT.on && tv() === 3 && UT.g ? UT.g : [1e9, 300, 55, 9][tv()] || 55;
  let H = { p: 0, x: "" };
  const stop = () => {
    H.p = 0;
    Snd.stop();
  };
  const ph5 = () => !document.querySelector("#app.wide"), fst = (k) => {
    const d = window.C90D && C90D[k] && C90D[k][S.cg], L = d && (d.R || d.L).filter((x) => !x[4] && !no.test(x[3]));
    return L && L.length ? L[0][3] : by(k)[6];
  }, tkn = (j) => ph5() && j === 3 ? "쉬지 않고" : TK[j][0];
  const hero = () => {
    const r = rnd(), t = by(pick()), d = D(t[0]), f = d ? ph5() ? fst(t[0]) : d.L.find((x) => !x[4])[3] : t[6];
    return `<div class="cdj9" style="--c:${r ? "linear-gradient(115deg,#2f63cf,#14707f 34%,#1f7a55 62%,#c23a5e)" : t[3]}"><div class="d cdn9">${r ? "랜덤" : nm(t[0])}</div><b>${r ? "뛸 때마다 다른 코치" : t[2]}</b>${ph5() ? `<p id="c9l" class="c9q">${ic("n9sp", 20)}<q>${H.p && H.x || f}</q></p>` : `<p id="c9l">${H.p && H.x || f}</p>`}${d || r ? `<button class="cdp9" ${a("go", "lyr", "{}", "full")}>${ic("play", 20, 1)}미리 듣기</button>` : ""}</div>`;
  };
  const tile = (k, n, on) => `<button class="${on ? "on" : ""}" aria-pressed="${on}" ${a("c9t", k)}>${sv(k)}<b>${n}</b>${by(k) ? `<small>${by(k)[2]}</small>` : ""}</button>`, rb = (f, k, on) => `<button class="c9r ${on ? "on" : ""}" aria-pressed="${on}" ${a(f, k)}>${sv("rnd", 18)}랜덤</button>`, tops = (f = "c9p") => `<div class="c9w">${f === "c9s" ? `<button class="chip ${te().length ? "" : "on"}" aria-pressed="${!te().length}" ${a(f, "")}>${sv("rnd", 18)}${ph5() ? "골고루" : "랜덤"}</button>` : ""}${(ph5() ? tl5() : TP).map((t) => `<button class="chip ${S.topics.includes(t) ? "on" : ""}" aria-pressed="${S.topics.includes(t)}" ${a(f, t)}>${t}</button>`).join("")}</div>`, tnm = () => rnd() ? "랜덤" : by(S.ct)[1], tpn = () => te().length ? te().slice(0, 2).join(", ") + (te().length > 2 ? ` 외 ${te().length - 2}` : "") : ph5() ? "골고루" : "랜덤";
  const row9 = (k, n, v) => `<button class="c9o" ${a("c9o", k)}><b>${n}</b><span>${v}</span>${ic("right", 20)}</button>`, SH = { t: () => ["코치", `<div class="c9t">${T.map((t) => tile(t[0], t[1], S.ct === t[0])).join("")}</div><div class="c9x">${rb("c9t", "rnd", rnd())}</div>`], g: () => ["목소리", [["f", "여자"], ["m", "남자"]].map(([k, n]) => `<button class="op9 ${S.cg === k ? "on" : ""}" aria-pressed="${S.cg === k}" ${a("c9g", k)}><b>${n}${rnd() ? "" : ` ${nm(S.ct, k)}`}</b>${S.cg === k ? ic("check", 22) : ""}</button>`).join("")], k: () => [ph5() ? "말하는 간격" : "안내 빈도", TK.map((q, j) => [tkn(j)]).map(([n], j) => !j && ph5() && window.KM1 && !KM1() ? "" : `<button class="op9 ${tv() === j ? "on" : ""}" aria-pressed="${tv() === j}" ${a("c9k", j)}><b>${n}</b>${tv() === j ? ic("check", 22) : ""}</button>`).join("")], p: () => [ph5() ? "이야기 주제" : "주제", `${tops()}<div class="c9x">${ph5() ? rb("c9p", "", !te().length).replace("랜덤", "골고루") : rb("c9p", "", !S.topics.length)}</div>`] };
  const PA7 = ["음성, 진동", "진동", "끔"], PW7 = ["조금만", "보통", "꼼꼼히"];
  SH.a = () => ["페이스 알림", PA7.map((n, j) => `<button class="op9 ${(S.pa7 || 0) === j ? "on" : ""}" aria-pressed="${(S.pa7 || 0) === j}" ${a("c9a", "pa7", j)}><b>${n}</b>${(S.pa7 || 0) === j ? ic("check", 22) : ""}</button>`).join("")];
  SH.w = () => ["페이스 알림 횟수", PW7.map((n, j) => `<button class="op9 ${(S.pf7 ?? 1) === j ? "on" : ""}" aria-pressed="${(S.pf7 ?? 1) === j}" ${a("c9a", "pf7", j)}><b>${n}</b>${(S.pf7 ?? 1) === j ? ic("check", 22) : ""}</button>`).join("")];
  A.c9a = (k, j) => {
    S[k] = +j;
    save();
    at();
  };
  let SK = "";
  const shw = (k) => {
    const o = $(".sh .ss9"), [t, h] = SH[SK = k]();
    sheet(`<div class="p ss9 c9s9"><h2 class="h2">${t}</h2>${h}</div>`);
    if (o) $(".sh").style.animation = "none";
  };
  A.c9o = (k) => {
    if (k !== "p" || !ph5() || rc5()) return shw(k);
    let n = 0;
    const go = () => {
      if (cur().n !== "coach") return;
      if (rc5() || ++n > 80) return shw(k);
      setTimeout(go, 50);
    };
    go();
  };
  R.coach = () => `${top_("코치")}<div class="p">${hero()}</div><div class="p c9l9">${row9("t", "코치", tnm())}${row9("g", "목소리", S.cg === "m" ? "남자" : "여자")}${row9("k", ph5() ? "말하는 간격" : "안내 빈도", tkn(tv()))}${row9("p", ph5() ? "이야기 주제" : "주제", tpn())}${document.querySelector("#app.wide") ? "" : row9("a", "페이스 알림", PA7[S.pa7 || 0]) + (S.pa7 === 2 ? "" : row9("w", "페이스 알림 횟수", PW7[S.pf7 ?? 1]))}</div>`;
  let W5 = 0;
  Mn.coach = () => {
    const k = pick();
    if (D(k)) src(k + "_" + S.cg);
    if (ph5() && !rc5() && !W5) {
      const n0 = tpn(), go = (n) => {
        W5 = 0;
        if (cur().n !== "coach" || n > 100) return;
        if (!rc5()) {
          W5 = setTimeout(() => go(n + 1), 100);
          return;
        }
        if (tpn() !== n0 || SK === "p" && $(".sh .c9s9")) at();
      };
      W5 = setTimeout(() => go(0), 60);
    }
  };
  const at = () => {
    const v = view(), y = v.scrollTop, o = $(".sh .c9s9");
    re();
    view().scrollTop = y;
    if (o && SK && cur().n === "coach") shw(SK);
  };
  const hey = () => {
    const k = pick(), d = D(k);
    if (!d) return;
    const Q0 = d.L.filter((x) => !x[4]), o2 = [...new Set(Q0.map((x) => x.o))].slice(0, 2), Q = Q0.filter((x) => o2.includes(x.o)), f = k + "_" + S.cg, tx = (x) => {
      H.x = x;
      const e = $("#c9l q") || $("#c9l");
      if (e) e.textContent = x;
    };
    Snd.stop();
    H.p = 1;
    tx(Q[0][3]);
    const w = seg(f, Q[0][1], Q.at(-1)[2], () => {
      H.p = 0;
      tx(ph5() ? fst(k) : Q[0][3]);
    }, (t) => {
      const c = (d.X || []).find((q) => t >= q[0] && t < q[1]);
      if (c && w.a) return void (w.a.currentTime = c[1]);
      const x = [...Q].reverse().find((q) => t >= q[1] - 0.05);
      if (x && x[3] !== H.x) tx(x[3]);
    });
    Snd.cur = w;
  };
  const setT = (k) => {
    S.ct = k;
    if (k === "rnd") S.crn = (S.crn || 0) + 1;
    sync();
    stop();
    if (cur().n === "coach") {
      at();
      hey();
    }
  };
  A.c9t = (k) => {
    if (k === "gc" && !S.gc1) return sheet(`<div class="p ss9"><h2 class="h2">센 말이 나와요</h2><button class="btn" ${a("c9ok")}>${by("gc")[1]} 선택</button><button class="btn gh" style="margin-top:8px" ${a("c9no")}>취소</button></div>`);
    setT(k);
  };
  A.c9ok = () => {
    S.gc1 = 1;
    SK = "t";
    setT("gc");
    if (cur().n === "coach") shw("t");
    else closeSheet();
  };
  A.c9no = () => closeSheet();
  A.c9g = (g) => {
    S.cg = g;
    sync();
    stop();
    at();
    hey();
  };
  A.c9k = (j) => {
    S.talk = +j;
    save();
    at();
  };
  const tog = (t) => {
    if (!t) {
      if (!ph5() || te().length) S.topics = [];
    } else {
      const i = S.topics.indexOf(t);
      i < 0 ? S.topics.push(t) : S.topics.splice(i, 1);
      if (ph5() ? te().length >= tl5().length : S.topics.length >= TP.length) S.topics = [];
    }
    save();
  };
  A.c9p = (t) => {
    tog(t);
    at();
  };
  A.c9s = (t) => {
    tog(t);
    if (cur().n === "me") at();
    A.sto9("topic");
  };
  A.vpick = (k) => {
    const t = T.find((t2) => t2[4].m === k || t2[4].f === k);
    if (t) {
      S.cg = t[4].f === k ? "f" : "m";
      setT(t[0]);
    }
  };
  const SC = ["처음", "가운데", "힘들 때", "끝"];
  let Y = null;
  R.lyr = () => {
    const k = Y && Y.k || pick(), t = by(k), d = D(k), L = d ? d.L : [[0, 0, 1, t[6]]];
    return `<div class="ly9" style="--c:${t[3]}"><div class="lyt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 26)}</button><span><b>${nm(k)}</b><small>${t[2]}</small></span></div>
<div class="lyb" id="lyb">${L.map((x, i) => x[4] ? `<i data-i="${i}">${x[3]} 뒤</i>` : `<button data-i="${i}" ${a("ly9", i)}>${x[3]}</button>`).join("")}</div>
<div class="lyf"><div class="lys">${SC.map((n, i) => `<button data-s="${i}" ${a("lys9", i)}><u><em></em></u>${n}</button>`).join("")}</div><button class="lyp" id="lyp" aria-label="일시정지" ${a("lyp9")}>${ic("pause", 30, 1)}</button></div></div>`;
  };
  const show = (t) => {
    const b = $("#lyb");
    if (!b || !Y) return;
    let c = 0;
    Y.L.forEach((x, i) => {
      if (t >= x[1] - 0.08) c = i;
    });
    if (c !== Y.c) {
      Y.c = c;
      for (const e2 of b.children) {
        const i = +e2.dataset.i;
        e2.className = i === c ? "on" : i < c ? "was" : "";
      }
      const e = b.children[c];
      b.scrollTo({ top: e.offsetTop - b.clientHeight * 0.36, behavior: Y.f ? "auto" : "smooth" });
      Y.f = 0;
    }
    for (const e of $$(".lys button")) {
      const s = +e.dataset.s, Q = Y.L.filter((x) => x[0] === s);
      if (!Q.length) continue;
      const p = Math.min(1, Math.max(0, (t - Q[0][1]) / Math.max(0.1, Q.at(-1)[2] - Q[0][1])));
      e.querySelector("em").style.width = p * 100 + "%";
      e.className = Y.L[c][0] === s ? "on" : "";
    }
  };
  const ico = () => {
    const e = $("#lyp");
    if (e) {
      e.innerHTML = ic(Y && Y.on ? "pause" : "play", 30, 1);
      e.setAttribute("aria-label", Y && Y.on ? "일시정지" : "듣기");
    }
  };
  const from = (t) => {
    if (!Y) return;
    Snd.stop();
    Y.on = 1;
    Y.t = t;
    show(t);
    ico();
    Snd.cur = seg(Y.file, t, Y.d, (bad) => {
      Y && (Y.on = 0, bad ? 0 : Y.t = 0);
      ico();
    }, (x) => {
      if (!Y) return;
      const c = (Y.X || []).find((q) => x >= q[0] && x < q[1]), A2 = Snd.cur && Snd.cur.a;
      if (c && A2) {
        A2.currentTime = c[1];
        x = c[1];
      }
      Y.t = x;
      show(x);
    });
  };
  Mn.lyr = () => {
    const k = pick(), d = D(k);
    if (!d) return;
    Y = { k, X: d.X, L: d.L, d: d.d, file: k + "_" + S.cg, t: 0, c: -1, on: 0, f: 1 };
    from(d.L[0][1] < 1 ? 0 : d.L[0][1] - 0.1);
  };
  A.ly9 = (i) => {
    const x = Y && Y.L[+i];
    if (x) from(x[1]);
  };
  A.lys9 = (s) => {
    const x = Y && Y.L.find((q) => q[0] === +s);
    if (x) from(x[1]);
  };
  A.lyp9 = () => {
    if (!Y) return;
    if (Y.on) {
      Y.on = 0;
      Snd.stop();
      ico();
    } else from(Y.t);
  };
  const bk = A.back;
  A.back = (...q) => {
    if (cur() && (cur().n === "lyr" || cur().n === "coach")) {
      Y = null;
      stop();
    }
    return bk(...q);
  };
  addEventListener("popstate", () => {
    if (Y && cur() && cur().n !== "lyr") {
      Y = null;
      Snd.stop();
    }
  });
  return { key: pick, say, mark, out, nx, km: km3, has: has3, pre, mem, KF, txt, more, fill, cx6, TL, ctl, vox, tkn, tv, te, tl5, gap, T, TP, sv, by, pick, nm, tnm, tpn, tops, D, sync, get y() {
    return Y;
  } };
})();
