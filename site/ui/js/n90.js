S.tm9 = S.tm9 || "trk";
S.tc9 = S.tc9 || "";
S.hr9 = S.hr9 || "left";
S.cd9 = { on: 0, v: 180, w: 120, s: "wood", ...S.cd9 };
S.km9 = S.km9 || { v: 1, t: 1 };
if (S.as9 === void 0) S.as9 = 1;
S.hi9 = S.hi9 || 0;
Object.assign(IC, { w5sh: "M4 4.500h6.500v6.500H4zM13.500 4.500H20v6.500h-6.500zM4 13.500h6.500V20H4zM16.800 13.200a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z", n9re: "M4 12a8 8 0 1 0 2.600-5.900M4 4.500V9h4.500", n9sp: "M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11", n9mu: "M4 9.500h3.500L12 5.500v13l-4.500-4H4zM16 9.500l5 5M21 9.500l-5 5", n9no: "M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z", n9tm: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.500 2M9.500 2.500h5", n9st: "M7 7h10v10H7z", n9sk: "M6 6v12l8.500-6zM18 6v12", up3: "M12 19V5M6 11l6-6 6 6", w3trk: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4.500M9.500 2h5M12 2v3", w3lap: "M4 6h3M11 6h9M4 12h3M11 12h9M4 18h3M11 18h6", w3map: "M9 4L3.500 6.500v13L9 17l6 3 5.500-2.500v-13L15 7zM9 4v13M15 7v13", w3say: "M5 4.500h14a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500h-7.500L7 20.500v-4H5A1.500 1.500 0 0 1 3.500 15V6A1.500 1.500 0 0 1 5 4.500zM8 9h8M8 12.500h5", n9me: "M12 3v3M12 18v3M3 12h3M18 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" });
const N90 = (() => {
  const M = [["trk", "타이머"], ["map", "지도"], ["col", "페이스"], ["ring", "구간"], ["four", "요약"], ["lap", "1km마다"], ["num", "큰 숫자"], ["say", "코치"]], PG = () => nw7() ? pg3() : M.filter(([k]) => k !== "say").filter(([k]) => k === "trk" || k === "num" ? k === (S.fp9 || "trk") : Run.ind ? k === "ring" && Run.sg.length > 1 : k !== "ring" || Run.sg && Run.sg.length > 1).sort((x, y) => nw7() ? (y[0] === "num") - (x[0] === "num") : 0), C = [["robom", "로봄"], ["midnight", "미드나잇"], ["neon", "네온"], ["peach", "피치"], ["dawn", "새벽"]], TT = { white: "robom", black: "midnight", poster: "dawn", ...Object.fromEntries(Object.keys(THT).map((k) => [k, THT[k].r])) };
  const C5 = [["robom", "로봄"], ["midnight", "미드나잇"], ["neon", "네온"], ["pc5", "피치"], ["dawn", "새벽"]], F5 = [["trk", "운동장"], ["ring", "고리"], ["col", "색"], ["num", "숫자"], ["four", "네 칸"]], lk5 = () => F5.some((x) => x[0] === S.tf5) ? S.tf5 : "trk";
  const col = () => nw7() ? C5.some((x) => x[0] === S.tc5) ? S.tc5 : S.th === "band" ? "robom" : TT[S.th] || "robom" : S.tc9 || TT[S.th] || "robom", lv = () => $("#lv"), el = (k) => lv() && lv().querySelector(`[data-k="${k}"]`);
  const ps = (s) => s > 900 ? "-" : N5.pf(s), zk = (s) => /걷기|걸어/.test(s.n || "") ? "w" : !document.querySelector("#app.wide") && (nm3(s) === "조깅" ? "eg" : { r: "rp", h: "hl", rest: "rs" }[s.k9] || (s.c === "x" ? "rs" : "")) || ({ e: document.querySelector("#app.wide") ? "g" : "eg", l: "b", t: "o", f: "r", x: "b", s: "p" }[s.c] || "g");
  const X = { draws: 0, mv: 0, re: 0, bm: null };
  const CK = { e: "e", l: "l", t: "t", f: "f", x: "rest", s: "r" }, vd = () => T9.vd9() || 0, kd9 = (s) => wlk(s) ? "walk" : s.k9 || CK[s.c] || "e", rst = (n) => n === "rest" || n === "walk", avg2 = (b) => (b[0] + b[1]) / 2;
  function px9() {
    const o = Run.o;
    if (X.px && X.px.o === o) return X.px.x;
    const f = o.u && Plan.find(o.u), x = o.x && o.x.g ? o.x : f && f[2] && f[2].g ? f[2] : null;
    X.px = { o, x };
    return x;
  }
  function bnd9(s) {
    const o = Run.o, x = px9(), n = kd9(s);
    if ((o.free || o.g) && o.tg7 && nw7()) return o.tg7;
    if (s.b !== void 0 && nw7()) return rst(n) ? null : s.b;
    if (o.free || o.g || rst(n) || n === "run" || n === "h") return null;
    const mi = s.m9 || s.m;
    if (x && x.i && x.i.v) return R9.bnd(x, n, mi);
    if (x && x.g === "w" || !vd()) return null;
    return P9.band(vd(), n, x && x.dd || T9.me9().dist, mi);
  }
  const nw7 = () => !document.querySelector("#app.wide"), r5 = (v) => Math.round(v / 5) * 5, dt7 = (d) => d < 60 ? d + "초" : d % 60 ? Math.floor(d / 60) + "분 " + d % 60 + "초" : d / 60 + "분", ez7 = (s) => /^[elz]$|^조깅|^run$/.test(kd9(s));
  function sim7(s, i, se, e, b9) {
    if (!b9 || !nw7() || rst(kd9(s)) || s.m < 2) return 0;
    const q = X.sm = X.sm && X.sm.o === Run.o ? X.sm : { o: Run.o, d: {} }, f = ez7(s) ? -1 : 1;
    if (q.a) {
      const n = X.n7 && X.n7.o === Run.o && X.n7.A.now();
      if (n && n.n > 1 && !q.a.u) q.a.u = e;
      if (q.a.i !== i || e > q.a.t + 90 || q.a.u && e > q.a.u + 7) {
        q.a = null;
        return 0;
      }
      return q.a.v;
    }
    if (q.d[f] || e < (q.now ? 0 : 64) || se < (q.now ? 0 : 18)) return 0;
    q.d[f] = 1;
    q.now = 0;
    q.a = { i, t: e, v: f > 0 ? r5(b9[1] + 50) : r5(b9[0] - 55) };
    return q.a.v;
  }
  const pull9 = window.pull9 = (u, bl) => {
    const c = new AbortController();
    let t;
    const k = () => {
      clearTimeout(t);
      t = setTimeout(() => c.abort(), 12e3);
    };
    k();
    return fetch(u, { signal: c.signal }).then(async (r) => {
      if (!r.ok) throw 0;
      const B = [], R2 = r.body.getReader();
      for (; ; ) {
        const x = await R2.read();
        if (x.done) break;
        k();
        B.push(x.value);
      }
      const b = new Blob(B, { type: r.headers.get("content-type") || "" });
      return bl ? b : JSON.parse(await b.text());
    }).finally(() => clearTimeout(t));
  }, RQ9 = {}, get9 = window.get9 = (u, ok, no) => {
    const q = RQ9[u] || (RQ9[u] = { n: 0, t: 0 });
    if (ok) q.ok = ok;
    if (no) q.no = no;
    if (q.d || q.b || q.n && Date.now() - q.t < Math.min(q.g, 1e4)) return;
    q.b = 1;
    clearTimeout(q.w);
    pull9(u).then((j) => {
      q.b = 0;
      q.d = 1;
      q.ok(j);
    }).catch(() => {
      if (q.d) return;
      q.b = 0;
      q.t = Date.now();
      q.g = Math.min(6e4, 2500 * 2 ** q.n++);
      q.w = setTimeout(() => {
        q.t = 0;
        get9(u);
      }, q.g);
      q.no && q.no();
    });
  };
  addEventListener("online", () => {
    for (const u in RQ9) if (!RQ9[u].d) {
      RQ9[u].t = 0;
      get9(u);
    }
  });
  const P7 = {}, pn9 = () => get9("snd90/pn.json", (j) => Object.assign(P7, j));
  window.C7P = P7;
  pn9();
  const C7U = window.C7U = {};
  const pk7 = () => {
    const k = (window.C90 ? C90.key() : "dj") + "_" + (S.cg || "m");
    pn9();
    if (!P7["pn_" + k + "_ok"]) return;
    get9(`snd90/pnk_${k}.json`, (j) => {
      for (const n in j) C7U[n] = URL.createObjectURL(new Blob([Uint8Array.from(atob(j[n]), (c) => c.charCodeAt(0))], { type: "audio/mpeg" }));
    });
  };
  function voc7(st, pa, d, one) {
    pk7();
    const c = window.C90 ? C90.key() : "dj", g = S.cg || "m", k = `pn_${c}_${g}_`, has = (x) => P7[k + x], out = [];
    if (c === "kb" && !has("ok")) return out;
    if (st === "ok") has("ok") ? out.push(k + "ok") : out.push(`pa_${c}_ok`);
    else if ((!one || has("p" + pa)) && has((st === "sl" ? "s" : "f") + d)) {
      if (one) out.push(k + "p" + pa);
      out.push(k + (st === "sl" ? "s" : "f") + d);
    } else if (one && st === "sl" && pa === 350 && d === 30 || st === "fa" && pa === 290 && d === 15) out.push(`pa_${c}_${st === "sl" ? "slow" : "fast"}`);
    return out;
  }
  const g10 = (g) => g > 60 ? Math.floor(g / 10) * 10 : g, cl7 = (s) => {
    const m = Math.floor(s / 60), c = Math.round(s % 60);
    return m + "분" + (c ? " " + c + "초" : "");
  }, tn7 = (k) => {
    const L = k > 0 ? [520, 880] : [990, 560];
    beep(L[0], 0.16);
    setTimeout(() => beep(L[1], 0.2), 190);
  }, shw7 = (d) => {
    const n = X.n7;
    if (!n || n.o !== Run.o || Run.sp > 1 || d.rest) return d.pa;
    if (X.a7 && n.sh) return n.sh;
    const v = n.A.av(15, n.A.Q);
    return v || d.pa;
  }, last7 = (d) => {
    const q = X.l7;
    return q && q.o === Run.o && q.i === d.i && d.e - q.e < 25 && S.pa7 !== 2 ? `방금 ${ps(q.pa)}` : "";
  }, lb7 = (d) => {
    const n = X.n7;
    if (!n || n.o !== Run.o || S.pa7 === 2 || Run.sp > 1) return "";
    const t = n.A.now();
    if (!t) return "";
    if (!X.a7 && n.z && n.z.b) {
      const v = n.A.av(15, n.A.Q), q = n.z.b, o = n.hi === t ? 5 : 0;
      if (v && Math.round(v) >= q[0] - o && Math.round(v) <= q[1] + o) {
        n.hi = t;
        return "";
      }
      n.hi = 0;
    }
    const g = X.a7 || d.e - t.t < 6 ? t.g : (n.A.cur(n.z) || t).g;
    return g >= 5 ? `${dt7(g10(g))} ${t.s > 0 ? "느림" : "빠름"}` : "";
  };
  function al7(r) {
    const st = r.w === "ok" ? "ok" : r.s > 0 ? "sl" : "fa", one = /1$/.test(r.w), w = X.lk && Snd.cur ? X.lk : null, n = X.n7;
    n.t7 = Run.e;
    n.sh = r.pa;
    X.kq = null;
    buzz(st === "sl" ? [600, 200, 600] : st === "fa" ? [150, 120, 150, 120, 150] : [150]);
    if (S.pa7 === 1 || CO.off) return;
    if (one) tn7(r.s);
    if (X.pace && X.pace({ pa: st === "ok" ? "돌아옴" : r.w === "in" ? "잡힘" : st === "sl" ? "느림" : "빠름", no: +r.w.slice(2) || 1, big: r.ly === "x", V: { p: cl7(r.pa), g: dt7(g10(r.g)) } })) return;
    Snd.stop();
    clearTimeout(X.sk);
    PD = 0;
    Run.lt = 0;
    const tk = X.k7 = (X.k7 || 0) + 1, L = voc7(st, r.pa, g10(r.g), one), back = () => {
      if (tk !== X.k7) return;
      X.a7 = 0;
      Run.lt = 0;
      if (w && Run.o === n.o && phase() === "rn" && !CO.off) {
        line(w[1]);
        Snd.play(w[0], () => {
          Run.lt = 0;
          X.lk = null;
          tick();
        });
      }
      tick();
    };
    X.a7 = performance.now();
    line(st === "ok" ? "이 페이스 그대로" : `${one ? `지금 ${cl7(r.pa)}, ` : ""}${dt7(g10(r.g))} ${st === "sl" ? "빠르게" : "천천히"}`);
    if (!L.length) {
      if (!one) beep(st === "ok" ? 880 : st === "sl" ? 520 : 990, 0.2);
      setTimeout(back, 2200);
      tick();
      return;
    }
    const nx = () => {
      if (tk !== X.k7) return;
      const f = L.shift();
      if (!f) return back();
      Snd.play("n7|" + f, nx);
    };
    one ? setTimeout(nx, 420) : nx();
    tick();
  }
  function go7(d) {
    const q = X.p7;
    if (!q) return;
    if (X.a7) return;
    const c = Snd.cur;
    if (c && q.r.ly !== "x" && S.pa7 !== 1 && !CO.off) {
      const l = c.duration > 0 ? c.duration - c.currentTime : 3;
      if (d.e - q.t < 8 && l <= 8.5 - (d.e - q.t)) return;
    }
    X.p7 = null;
    const A2 = X.n7.A, r = q.r;
    if (d.e - q.t >= 1 && r.w !== "ok") {
      const t = A2.now(), v = A2.cur(X.n7.z);
      if (!t || !v) return;
      if (v.g < 5) return A2.drop();
      t.g = r.g = v.g;
      t.pa = r.pa = v.pa;
    } else if (r.w === "ok" && A2.now()) return;
    al7(r);
  }
  function set7(to, b0, i) {
    const ch = (z) => {
      const o = bnd9(z);
      if (!o || Math.abs(o[0] - b0) >= 3 || rst(kd9(z))) return z;
      const k = to / ((o[0] + o[1]) / 2);
      return { ...z, b: [to - 10, to + 10], ...z.p ? { p: to } : {}, ...z.km || dst(z) ? { m: z.m * k } : {} };
    }, PL = P3().map((z, j) => j > i ? ch(z) : z), q = now().i;
    Run.sg = Run.sg.map((z, j) => j > q ? ch(z) : z);
    Run.T = Run.sg.reduce((x, z) => x + z.m, 0) * 60;
    X.p3 = { o: Run.o, L: PL, s: Run.sg };
    X.j3 = [];
    X.nf = 1;
    X.lc7 = null;
    live();
  }
  function chk7(d, p) {
    if (!nw7()) return;
    if (S.pa7 !== 2) pk7();
    let n = X.n7;
    const t = Math.floor(d.e);
    if (!n || n.o !== Run.o || t < n.s) {
      n = X.n7 = { o: Run.o, s: t - 1, A: PA271.make() };
      X.p7 = null;
      X.l7 = null;
      X.a7 = 0;
    }
    if (X.a7 && performance.now() - X.a7 > 14e3) X.a7 = 0;
    if (p === "sl" || p === "ps") {
      if (n.pz !== t && n.z) {
        n.pz = t;
        n.A.step({ ...n.z, e: d.e, st: 1, v: 0 });
        X.p7 = null;
        if (X.pace) X.pace(null);
        if (X.a7) {
          X.a7 = 0;
          X.k7++;
        }
      }
      return;
    }
    if (p !== "rn") return;
    if (Run.sp > 1) {
      n.s = t;
      return;
    }
    if (t <= n.s) return go7(d);
    const c = X.lc7 && X.lc7.L === d.PL && X.lc7.g === Run.o.tg7 ? X.lc7 : X.lc7 = { L: d.PL, g: Run.o.tg7, q: d.PL.map((z) => ({ k: kd9(z), b: bnd9(z) })) }, q = c.q, o = Run.o, rc = !!(o.race || (o.free || o.g) && o.tg7 || /대회처럼|기록 ?재기|기록 ?측정/.test((o.n || "") + (Run.ln || ""))), b = Run.ind || Run.nl ? null : bnd9(d.s), k = PA271.line(q, d.qi, rc), pv = q[d.qi - 1], nxt = q.slice(d.qi + 1).some((z, j) => z.b && pv && pv.b && Math.abs(z.b[0] - pv.b[0]) < 3 && PA271.line(q, d.qi + 1 + j, rc) === "F");
    n.A.o.lv = PW7N[S.pf7 ?? 1];
    n.A.o.hot = typeof W !== "undefined" && W[0] && W[0].t > 26;
    for (let u = Math.max(n.s + 1, t - 4); u <= t; u++) {
      n.s = u;
      const z = n.z = { e: u, d: d.km * 1e3, v: 1e3 / Math.max(120, d.pa), i: d.i, se: d.se - (d.e - u), lf: d.free ? 1e9 : Math.max(0, d.left !== null && d.PL.length < 2 ? d.left * d.pa : d.lf), b, k, sg: d.free ? 1e9 : (d.s.m9 || d.s.m) * 60, ac: Run.gl ? 99 : X.ac || 0, up: X.up ?? null, more: nxt, off: !!d.rest }, O = n.A.step(z);
      if (S.pa7 === 2) continue;
      for (const r of O) {
        if (r.k === "vib") buzz(r.s > 0 ? [600, 200, 600] : [150, 120, 150, 120, 150]);
        else if (r.w === "last") X.l7 = { o: Run.o, i: d.i, e: d.e, pa: r.pa };
        else if (r.k === "ask") {
          if (Run.lock || !lv()) continue;
          const B = pv.b[0], Q = d.qi;
          toast(`다음은 ${cl7(r.to)}로 갈까요?`, 0, ["변경", () => set7(r.to, B, Q)]);
          clearTimeout(tt);
          {
            const t2 = $("#toast"), n2 = $('[data-a^="n9nx|"]');
            if (n2) t2.style.setProperty("top", Math.round(n2.getBoundingClientRect().bottom - t2.offsetParent.getBoundingClientRect().top + 4) + "px", "important");
          }
          tt = setTimeout(() => {
            const t2 = $("#toast");
            t2.className = "";
            setTimeout(() => t2.style.removeProperty("top"), 300);
          }, Math.min(15, Math.max(6, d.lf - 3)) * 1e3);
        } else X.p7 = { r, t: d.e };
      }
    }
    go7(d);
  }
  const PW7N = ["조금만", "보통", "꼼꼼히"];
  const fel9 = (s, b) => {
    const x = px9(), n = kd9(s), no = !vd() || x && x.g === "w";
    if (b || !x && !no) return "";
    if (rst(n)) return no ? "걷기" : "";
    return P9.FEEL[n === "run" ? "w" : n] || P9.FEEL.e;
  };
  const mid9 = (s) => {
    const n = kd9(s), k = tkm();
    if (s.km && nw7()) return s.m * 60 / s.km;
    const b = bnd9(s);
    if (k) return Run.T / k;
    if (s.p && nw7()) return s.p;
    if (b) return avg2(b);
    if (rst(n)) return nw7() && /조깅|천천히/.test(s.n || "") ? vd() ? P9.pc(vd(), 0.55) : 560 : 700;
    if (!vd() && nw7()) return p5("", n === "run" || n === "w" ? "e" : n === "h" ? "e" : n, s.m);
    const e = vd() ? avg2(P9.band(vd(), "e")) : 480;
    return n === "h" ? e * 0.97 : n === "f" ? e * 0.85 : n === "t" ? e * 0.92 : e;
  };
  const AD = { f: "빠르게", t: "템포런", r: "레이스페이스", h: "오르막" }, nam = (s) => /^천천히( |$)/.test(s.n || "") && !document.querySelector("#app.wide") ? s.n.replace("천천히", s.k9 === "l" ? "롱런" : "조깅") : /^[\d.]+(km|m|분|초)( \d+초)?$/.test(s.n) && AD[s.k9] ? s.n + " " + AD[s.k9] : s.n;
  const CM9 = { e: "e", l: "l", t: "t", f: "f", h: "f", r: "t", z: "f", run: "e", rest: "x", walk: "x" };
  function same9() {
    const o = Run.o;
    if (o.s9 || o.free || o.g || o.u && Plan.find(o.u)) return;
    const g = o.x ? o.x.g : Object.keys(P9.LID).find((k) => P9.LID[k] === o.n), x = o.x || (g ? { g, m: o.m || 30, n: P9.NM[g] } : null), q = x && x.g && T9.sg9(x);
    if (!q) return;
    o.s9 = 1;
    o.x = x;
    X.px = null;
    Run.sg = P9.flat(q).map((s) => ({ c: CM9[s.n] || "e", m: s.m, n: ((t) => t === "천천히" && !document.querySelector("#app.wide") ? s.n === "l" ? "롱런" : "조깅" : t)(s.t.replace(/ [\d.]+분( \d+초)?$/, "") || s.t), k9: s.n }));
    Run.T = Run.sg.reduce((a2, s) => a2 + s.m, 0) * 60;
    Run.kz = 1;
  }
  const P3 = () => {
    const p = X.p3;
    if (p && p.o === Run.o && p.s === Run.sg) return p.L;
    X.p3 = { o: Run.o, L: Run.sg, s: Run.sg };
    X.j3 = [];
    return Run.sg;
  }, at3 = (L, q, f) => {
    let b = 0, T = 0;
    L.forEach((z, j) => {
      if (j < q) b += z.m;
      T += z.m;
    });
    return Math.min(0.9999, (b + Math.min(1, f) * L[q].m) / T);
  };
  function now() {
    const e = Run.e, o = Run.o, G = o.g && o.g.length > 1 ? o.g : null, L = Run.sg;
    let b = 0, i = 0;
    for (; i < L.length - 1; i++) {
      if (b + L[i].m * 60 > e) break;
      b += L[i].m * 60;
    }
    const s = L[i], nx = L[i + 1], PL = P3(), qi = s.q3 === void 0 ? i : s.q3, s0 = PL[qi] || s, lf = Math.max(0, b + s.m * 60 - e), rest = wlk(s) || s.c === "x", b9 = bnd9(s), pe = Math.floor(e / 3) * 3, pa = REAL.pn && REAL.pn() || 999, s1 = nw7() && rest ? PL.slice(0, qi).reverse().find((z) => !wlk(z) && z.c !== "x") || s0 : s0, same = PL.filter((z) => z.n === s1.n && z.c === s1.c), k = same.length > 1 && !(same.length === 2 && same[0] === PL[0] && same[1] === PL.at(-1)) ? nw7() ? rest && s1 === s0 ? "" : N5.nth(same.indexOf(s1) + 1, same.length) + (rest ? " 끝" : "") : `${same.indexOf(s0) + 1}/${same.length}` : "";
    const free = !!o.free, km = Run.km, tk = tkm(), gk = !free && !tk && i && i === L.length - 1 ? gkm() : 0, sd = free || tk || gk || !gp9() ? 0 : dst(s), left = tk ? Math.max(0, tk - km) : gk ? Math.max(0, gk - km) : sd ? Math.max(0, sd - (km - KT.k(b))) : null, l1 = (tk > 1 || sd > 3) && left <= 1, end = !free && (left === null ? lf <= 10 : left <= 0.1);
    return { PL, qi, se: e - b, tg: b9 ? N5.pr(b9[0], b9[1]) : "", fe: fel9(s, b9), e, i, s, nx, lf, rest, pa, st: !b9 || pa > 900 ? "" : Math.round(pa) < Math.round(b9[0]) ? "fa" : Math.round(pa) > Math.round(b9[1]) ? "sl" : "ok", k, free, G, km, l1, end, n: free ? "한 바퀴 1km" : l1 ? "마지막 1km" : G ? G[0] + (/달리기|롭게/.test(G[0]) ? "" : " 달리기") : nam(s), at: free ? km % 1 : tk ? Math.min(0.9999, km / tk) : at3(PL, qi, s.m ? (e - b) / (s.m * 60) : 0), sat: free ? km % 1 : tk ? Math.min(1, km / tk) : s.m ? 1 - lf / (s.m * 60) : 0, left, z: zk(s), avg: km > 0.05 ? e / km : 0, hr: "-" };
  }
  const one1 = () => Run.sg.length === 1, tkm = () => {
    if (Run.nl || Run.ind) return 0;
    const g = Run.o.g;
    return one1() ? g && g.length > 1 ? g[1] || 0 : X.tk || 0 : 0;
  }, gp9 = () => !Run.nl && !Run.ind && (Run.km > 0 || Run.e < 60), cl9 = () => {
    // 마무리 조깅에 들어섰고 아직 온 거리를 못 채웠나. 앞 구간에서는 온 거리를 넘어도 끝나지 않고, 이미 넘었으면 마무리 조깅은 적힌 시간만큼만
    const b = (Run.sg.reduce((a, s) => a + s.m, 0) - Run.sg.at(-1).m) * 60;
    return Run.e >= b && KT.k(b) < X.tk;
  }, gkm = () => tkm() || (!X.tk || !gp9() || one1() || Run.sg.some((s) => s.c === "w" || s.c === "c") || NM7.cool(Run.sg) && !cl9() ? 0 : X.tk), seg9 = () => {
    // 「1km 레이스페이스」처럼 거리로 적힌 구간은 잰 거리가 그만큼 될 때 끝난다(앱의 advanceCursor와 같은 셈). 위치를 못 재면 적힌 시간에
    if (!gp9() || Run.o.free || one1()) return;
    let b = 0;
    for (let j = 0; j < Run.sg.length && Run.e >= b; j++) {
      const s = Run.sg[j], v = s.dn ? 0 : dst(s), t = Run.e - b;
      if (v) {
        const k = KT.k(b), g = Run.km - k, dn = g >= v, m = (dn ? Math.max(0.5, KT.e(k + v) - b) : Math.max(t + 1, g > 0.03 && t > 10 ? t * v / g : (s.m9 || s.m) * 60)) / 60;
        if (dn || Math.abs(m - s.m) > 1e-4) {
          P3();
          Run.sg = X.p3.s = Run.sg.map((z, i) => i === j ? { ...z, m9: z.m9 || z.m, m, ...dn ? { dn: 1 } : {} } : z);
          Run.T = Run.sg.reduce((a, z) => a + z.m, 0) * 60;
        }
      }
      b += Run.sg[j].m * 60;
    }
  }, fit9 = (K) => {
    // 구간이 여럿인 「10km 대회처럼」도 그 거리에서 끝난다(PC의 fit 과 같은 셈). 마지막 구간이 남은 거리만큼 이어진다
    const z = Run.sg.at(-1), b = (Run.sg.reduce((a, s) => a + s.m, 0) - z.m) * 60;
    if (Run.e < b || !(Run.km > 0.1)) return;
    Run.T = Math.max(Run.e + 1, Run.e * K / Run.km);
    z.m9 = z.m9 || z.m;
    z.m = (Run.T - b) / 60;
  }, dst = (s) => s.d > 0 ? s.d : NM7.named(X.jf && s.c === "x" && /^(천천히|조깅)$/.test(s.n || "") ? X.jf + " 조깅" : s.n, (s.m9 || s.m) * 60), dfm = (v) => v < 0.995 ? ["남은 거리", String(Math.ceil(v * 100 - 1e-3) * 10), "m"] : ["남은 거리", v.toFixed(2), "km"];
  // 기록 화면의 네 칸. 위치 없이 달리면 거리와 페이스가 없어 시간 둘만
  const rk5 = () => Run.ind ? ["el", "al"] : ["km", "el", "avg", "now"], rec5 = (d) => rk5().forEach((k, i) => {
    const I = k === "now" ? itv7(d) : null, c = I && (I.on || (I.mid ? I.last : null)), q = k === "now" && !c ? lap7(d) : null, [l, v, u] = c ? [c.n + " 페이스", c.p ? ps(c.p) : I.on ? ps(d.pa) : "-"] : q ? ["현재 1km", q.p ? ps(q.p) : "-"] : hv(k, d);
    put(`g${i}l`, l);
    put(`g${i}v`, v);
    put(`g${i}u`, u || (v.includes("'") ? "/km" : ""));
    att(`g${i}v`, "data-l", v.length);
  });
  const lap7 = (d) => {
    let q = X.L7;
    if (!q || q.o !== Run.o || q.a.length > Math.floor(d.km) || q.s > d.e) q = X.L7 = { o: Run.o, a: [], s: 0 };
    const n = Math.floor(d.km + 1e-6);
    while (q.a.length < n) {
      const r = n - q.a.length, left = (d.e - q.s) / (d.km - q.a.length), v = r > 1 ? Math.round(left * (1 + [0.02, -0.012, 8e-3, -0.018, 6e-3, -4e-3][q.a.length % 6])) : Math.round(Math.min(d.e - q.s, left));
      q.a.push(v);
      q.s += v;
    }
    const w = d.km - n, t = d.e - q.s;
    return { a: q.a, w, t, p: w > 0.04 ? t / w : 0 };
  };
  const hv = (k, d) => k === "pace" ? ["현재 페이스", ps(d.pa)] : k === "avg" ? ["평균 페이스", d.avg ? ps(d.avg) : "-"] : k === "hr" ? ["심박", String(d.hr)] : k === "sp" ? [nw7() ? "러닝머신" : "목표 속도", ((t) => t.length > 1 ? (7200 / t.reduce((s, q) => s + q, 0)).toFixed(1) : "-")(N5.ps(d.tg)), "km/h"] : k === "al" ? ["전체 남은 시간", mmss(Math.max(0, Math.ceil(Run.T - d.e)))] : k === "lp" ? ["현재 1km", ((p) => p ? ps(p) : "-")(lap7(d).p)] : k === "up" ? [nw7() ? "누적 상승" : "고도", "-", "m"] : k === "km" ? ["거리", d.km.toFixed(2), "km"] : k === "el" || d.free ? ["달린 시간", mmss(Math.floor(d.e))] : d.left !== null ? dfm(d.left) : ["남은 시간", mmss(Math.ceil(d.lf - 1e-3))];
  const TW = 330, TH = 191, RX = 66, CX0 = 101, CX1 = 229, CY = 95.5, SL = CX1 - CX0, PER = 2 * SL + 2 * Math.PI * RX;
  function pt(f, r) {
    let d = (f % 1 + 1) % 1 * PER;
    const ar = Math.PI * RX;
    if (d < SL / 2) return [TW / 2 + d, CY + r];
    d -= SL / 2;
    if (d < ar) {
      const t = Math.PI / 2 - d / RX;
      return [CX1 + r * Math.cos(t), CY + r * Math.sin(t)];
    }
    d -= ar;
    if (d < SL) return [CX1 - d, CY - r];
    d -= SL;
    if (d < ar) {
      const t = -Math.PI / 2 - d / RX;
      return [CX0 + r * Math.cos(t), CY + r * Math.sin(t)];
    }
    return [CX0 + (d - ar), CY + r];
  }
  const pth = (a2, b, r) => {
    const n = Math.max(2, Math.ceil((b - a2) * 110)), q = [];
    for (let j = 0; j <= n; j++) q.push(pt(Math.min(b, 0.99999) * j / n + a2 * (1 - j / n), r).map((v) => v.toFixed(1)).join(" "));
    return "M" + q.join("L");
  }, ov = (r) => pth(0, 0.99999, r) + "z";
  const lane = (c) => nw7() ? [30, 61] : c === "f" ? [34, 67] : c === "t" ? [27, 63.5] : [10, 55];
  const olp = (a2, b, r, w) => {
    const P = (q) => {
      const n = Math.max(2, Math.ceil((b - a2) * 110)), o = [];
      for (let j = 0; j <= n; j++) o.push(pt(Math.min(b, 0.99999) * j / n + a2 * (1 - j / n), q).map((v) => v.toFixed(1)).join(" "));
      return o;
    };
    return "M" + P(r + w / 2).join("L") + "L" + P(r - w / 2).reverse().join("L") + "z";
  };
  const ln5 = (d, s) => d.free || d.PL.length < 2 ? [24, 61] : { r: [36, 67], hl: [36, 67], rp: [36, 67], o: [29, 64] }[zk(s)] || [13, 56];
  function trk5(d, cls) {
    const L = d.free ? [{ c: "e", m: 1 }] : d.PL, T = L.reduce((x, s) => x + s.m, 0), one = L.length === 1;
    let b = 0, h = `<path d="${ov(71)}" fill="none" stroke="var(--ntk)" stroke-width="42"/>` + [61, 71, 81].map((q) => `<path d="${ov(q)}" fill="none" stroke="var(--ni)" stroke-width="1" opacity=".12"/>`).join(""), t = "";
    L.forEach((s, j) => {
      const a2 = b / T, z = (b += s.m) / T, g = one ? 0 : Math.min(4e-3, (z - a2) * 0.2), [w, q] = ln5(d, s), c = `var(--z${d.free ? d.z : zk(s)})`, P = pth(a2 + g, one ? 0.99999 : z - g, q), on = one || j === d.qi;
      h += `<path d="${P}" fill="none" stroke="${c}" stroke-width="${w}"${j < d.qi && !one ? "" : ' opacity=".36"'}/>`;
      if (on) t = `<path class="gw5" data-k="fil2" d="" fill="none" stroke="${c}" stroke-width="${w + 12}" opacity=".3"/><path data-k="fill" data-a0="${a2 + g}" data-r="${q}" d="" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    });
    h += t + `<path d="M165 143v47" stroke="var(--ni)" stroke-width="4" stroke-linecap="round"/><path d="M171 160l10.500 6-10.500 6z" fill="var(--ni)"/><g data-k="dot"><circle r="23" fill="var(--ni)" opacity=".22"/><circle r="12.500" fill="var(--nb0)" stroke="var(--nac)" stroke-width="6"/><circle r="6.500" fill="var(--ni)"/></g>`;
    return `<div class="zt9 ${cls}"><svg viewBox="0 0 ${TW} ${TH}" aria-hidden="true">${h}</svg></div>`;
  }
  const br5 = (d) => `<div class="br5">${(d.free || d.PL.length < 2 ? [{ c: d.free ? "e" : d.PL[0].c, k9: d.PL[0].k9, n: d.PL[0].n, m: 1 }] : d.PL).map((x, j) => `<i style="flex:${x.m} 1 0;--c:var(--z${d.free ? d.z : zk(x)})" class="${j < d.qi ? "dn" : ""}">${j === (d.free || d.PL.length < 2 ? 0 : d.qi) ? '<u data-k="bf"></u>' : ""}</i>`).join("")}</div>`;
  function trk7(d, cls) {
    const L = d.free ? [{ c: "e", m: 1 }] : d.PL, T = L.reduce((x, s) => x + s.m, 0), one = L.length === 1, [w, r] = lane();
    let b = 0, h = `<path d="${ov(61)}" fill="none" stroke="var(--ntk)" stroke-width="58"/>`;
    L.forEach((s, j) => {
      const a2 = b / T, z = (b += s.m) / T, g = one ? 0 : Math.min(4e-3, (z - a2) * 0.22), c = `var(--z${d.free ? "g" : zk(s)})`;
      if (j < d.qi && !one) h += `<path d="${pth(a2 + g, z - g, r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
      else h += (one ? [r + w / 2 - 1.5, r - w / 2 + 1.5].map((q) => `<path d="${ov(q)}" fill="none" stroke="${c}" stroke-width="3"/>`).join("") : `<path d="${olp(a2 + g, z - g, r, w - 3)}" fill="none" stroke="${c}" stroke-width="${z - a2 < 0.02 ? 1.5 : 3}" stroke-linejoin="round"/>`) + (j === d.qi || one ? `<path data-k="fill" data-a0="${a2 + g}" d="" fill="none" stroke="${c}" stroke-width="${w}"/>` : "");
    });
    h += `<path d="M165 138v37" stroke="var(--ni)" stroke-width="4" stroke-linecap="round"/><g data-k="dot"><circle r="17" fill="#160b30" opacity=".55"/><circle r="12" fill="#fff" stroke="#160b30" stroke-width="3"/></g>`;
    return `<div class="zt9 ${cls}"><svg viewBox="0 0 ${TW} ${TH}" aria-hidden="true">${h}</svg></div>`;
  }
  function trk9(d, cls = "") {
    if (nw7()) return trk7(d, cls);
    const L = d.free ? [{ c: "e", m: 1 }] : Run.sg, T = L.reduce((x, s) => x + s.m, 0), one = L.length === 1;
    let b = 0, h = `<path d="${ov(71)}" fill="none" stroke="var(--ntk)" stroke-width="42"/>` + [61, 71, 81].map((r) => `<path d="${ov(r)}" fill="none" stroke="var(--ni)" stroke-width="1" opacity=".07"/>`).join("");
    L.forEach((s, j) => {
      const a2 = b / T, z = (b += s.m) / T, g = one ? 0 : 35e-4, [w, r] = one ? [22, 61] : lane(s.c), c = `var(--z${d.free ? "g" : zk(s)})`, p = pth(a2 + g, Math.max(a2 + g + 2e-3, z - g), r), on = j === d.i;
      if (on && !one) h += `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w + 12}" opacity=".26"/>`;
      h += `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" ${j > d.i || one ? 'opacity=".34"' : ""}/>`;
      if (one) h += `<path data-k="fill" d="" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    });
    h += `<path d="M165 143v47" stroke="var(--ni)" stroke-width="4" stroke-linecap="round"/><path d="M171 160l10.500 6-10.500 6z" fill="var(--ni)"/><g data-k="dot"><circle r="23" fill="var(--ni)" opacity=".2"/><circle r="12" fill="var(--nb0)" stroke="var(--nac)" stroke-width="6"/><circle r="6.500" fill="var(--ni)"/></g>`;
    return `<div class="zt9 ${cls}"><svg viewBox="0 0 ${TW} ${TH}" aria-hidden="true">${h}</svg><div class="zt9c"><span class="zpl9"><i></i>${pl9(d)}</span>${nxb(d)}</div></div>`;
  }
  const pn = (d) => esc(d.n), nl = (x) => {
    const v = dst(x);
    return v && !wlk(x) && x.c !== "x" || /\d(분|초)/.test(x.n) ? "" : mmss(x.m * 60);
  }, nxb = (d) => d.PL.length > 1 && !d.free && !d.G ? `<span class="zw27">${[-1, 1].map((n) => {
    const x = d.PL[d.qi + n], w = n < 0 ? "이전" : "다음";
    return `<button class="znb9 ${n < 0 ? "pv" : "nx"} ${x ? "" : "no"}" aria-label="${w} 단계" ${x ? a("n9st", n) : 'aria-disabled="true"'}>${n < 0 ? ic("n9sk", 18, 1) : ""}<b>${w}</b>${n < 0 ? "" : ic("n9sk", 18, 1)}</button>`;
  }).join("")}</span>` : `<span class="znb9 no">${d.free ? '<b class="n" data-k="nx"></b><small>남음</small>' : ""}</span>`;
  const pl9 = (d) => nw7() ? `<span class="nt7"><b style="font-size:${d.n.length > 13 ? 14 : d.n.length > 10 ? 16 : 18}px">${pn(d)}</b>${d.k ? `<small>${d.k}</small>` : ""}</span>` : `<b class="${d.n.length > 9 ? "lg" : ""}">${pn(d)}</b>${d.k ? `<b class="n">${d.k}</b>` : ""}`;
  const bar9 = (d) => `<div class="zbr9">${(d.free ? [{ c: "e", m: 1 }] : d.PL).map((s, j) => `<i style="flex:${s.m};background:var(--z${zk(s)})" class="${j < d.qi ? "dn" : j === d.qi ? "on" : ""}">${j === d.qi ? '<u data-k="bf"></u>' : ""}</i>`).join("")}</div>`;
  const sm = (k, id) => `<div class="zs9"><small data-k="${id}l"></small><b class="n" data-k="${id}v"></b>${nw7() ? `<em data-k="${id}g"></em>` : ""}</div>`;
  const ST = { trk: (d) => `${trk9(d)}<small class="zlb9" data-k="hl"></small><button class="zh9" data-h="hero" aria-label="큰 숫자 바꾸기, 꾹 누르기"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></button><div class="zr9">${sm(0, "a")}${sm(0, "b")}</div>`, num: (d) => `<span class="zpl9 zbg"><i></i>${pl9(d)}</span><button class="zh9" data-h="hero" aria-label="큰 숫자 바꾸기, 꾹 누르기"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></button><small class="zlb9" data-k="hl"></small>${bar9(d)}`, col: (d) => `${trk9(d, "zsm")}<small class="zlb9" data-k="hl"></small><div class="zh9"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></div><span class="zok9" data-k="ok"></span><div class="zr9">${sm(0, "a")}${sm(0, "b")}</div>`, ring: (d) => `${nw7() ? `<span class="zpl9"><i></i>${pl9(d)}</span>` : ""}<div class="zrg9"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="91" fill="none" stroke="var(--ni)" stroke-width="13" opacity=".16"/><circle data-k="ring" cx="100" cy="100" r="91" fill="none" stroke="var(--z)" stroke-width="13" stroke-linecap="round" stroke-dasharray="571.8" transform="rotate(-90 100 100)"/></svg><div class="zrc9">${nw7() ? "" : `<span class="zpl9"><i></i>${pl9(d)}</span>`}<span class="zhw"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></span><small class="zlb9" data-k="hl"></small></div></div>${nxb(d)}<div class="zr9">${sm(0, "a")}${sm(0, "b")}</div>`, four: (d) => nw7() ? `<small class="zlb9" data-k="hl"></small><div class="zh9"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></div><div class="zr9 z37">${sm(0, "a")}${sm(0, "b")}${sm(0, "c")}</div>` : `<div class="zf9t"><span class="zpl9"><i></i>${pl9(d)}</span><span class="zf9r"><small data-k="hl"></small><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></span></div>${bar9(d)}${nxb(d)}<div class="zf9" data-k="f4">${["a", "b", "c", "d"].map((k) => sm(0, k)).join("")}</div>`, lap: (d) => `<div class="zlp7 r502"><div class="g5 ${Run.ind ? "two" : ""}">${rk5(d).map((k, i) => `<div><small data-k="g${i}l"></small><span><b class="n" data-k="g${i}v"></b><i data-k="g${i}u"></i></span></div>`).join("")}</div><div class="t"><small data-k="lps">현재 1km</small><b class="n" data-k="lpv"></b><span><i data-k="lpb"></i></span><em class="n" data-k="lpd"></em></div><ol data-k="lpl"></ol></div>`, map: (d) => `<div class="zmp9" data-k="map"></div><div class="zmc9"><span><button aria-label="지도 확대" ${a("n9z", 1)}>${ic("plus", 26)}</button><button aria-label="지도 축소" ${a("n9z", -1)}>${ic("minus", 26)}</button></span><button data-k="me" aria-label="내 위치 따라가기" ${a("n9me")}>${ic("locate", 26)}</button></div><button class="zmw9" data-k="all" aria-label="달린 길 전체 보기" aria-pressed="false" ${a("n9all")}>${nw7() ? "전체" : '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M9 14.500c-1-2 .5-3 2-3s2.500-.2 2.500-1.500-1-1.500-1.800-1.500"/></svg>'}</button><div class="zr9 zm3"><div class="zs9"><small class="zzl" data-k="hl"></small><span class="zhw"><b class="n" data-k="h"></b><i class="n zu9" data-k="u"></i></span>${nw7() ? '<em data-k="hg"></em>' : ""}</div>${sm(0, "a")}${sm(0, "b")}</div>` };
  const night = () => X.nt ?? ((h) => h >= 18 || h < 7)(window.NOWH ?? 14), keyf = () => [S.tm9, phase(), Run.lock, col(), CO.off, Run.sp, S.cd9.on, cn(), Run.o.n, Run.cd, Run.gl, night(), now().l1, X.un ? 1 : 0, Run.ea ? 1 : 0, lk5()].join(), phase = () => Run.cd > 0 ? "cd" : Run.p ? "ps" : Run.st ? "sl" : "rn";
  // 종료는 두 번(말씀 553): 한 번 누르면 4초 동안 「한 번 더 눌러 종료」
  const ebt = () => `<div class="zhb9 s en ${Run.ea ? "ask" : ""}"><button aria-label="${Run.ea ? "한 번 더 눌러 종료" : "종료"}" ${a("rend2")}>${ic("n9st", 22, 1)}</button><small>${Run.ea ? "한 번 더 눌러 종료" : "종료"}</small></div>`;
  A.rend2 = () => {
    clearTimeout(Run.et);
    if (Run.ea) {
      Run.ea = 0;
      return A.rend();
    }
    buzz([15]);
    Run.ea = 1;
    Run.et = setTimeout(() => {
      Run.ea = 0;
      if (Run.p) live();
    }, 4000);
    live();
    if (![...document.querySelectorAll(".zhb9.en small")].some((e) => e.offsetWidth)) name("한 번 더 눌러 종료", 3800);
  };
  const hld = (k, cls, inner, lb, al) => `<div class="zhb9 ${cls}"><button data-h="${k}" aria-label="${al || lb}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="100"/></svg>${inner}</button><small>${lb}</small></div>`;
  function ctl(p) {
    if (Run.lock) return `<div class="zct9 lk"><button class="zul9" data-h="unlock" aria-label="길게 눌러 잠금 해제"><i></i><span>${ic("lock", 22)}길게 눌러 해제</span></button></div>`;
    if (p === "ps") return `<div class="zct9">${ebt()}<div class="zhb9 m"><button class="go" aria-label="러닝 재개" ${a("rres")}>${ic("play", 38, 1)}</button><small>러닝 재개</small></div>${cbt()}</div>`;
    return `<div class="zct9">${hld("lock", "s", ic("lock", 24), "길게 눌러 잠금", "화면 잠금, 길게 누르기")}${hld("pause", "m", ic("pause", 36), "일시정지")}${cbt()}</div>`;
  }
  const cbt = () => `<div class="zhb9 s ${S.cd9.on ? "on" : ""}"><button aria-label="${nw7() ? "메트로놈" : "케이던스"} ${S.cd9.on ? cn() : "꺼짐"}" ${a("n9cad")}>${S.cd9.on ? `<b class="n">${cn()}</b>` : ic("n9no", 24)}</button><small>${nw7() ? "메트로놈" : S.cd9.on ? "케이던스" : "케이던스 꺼짐"}</small></div>`;
  const nom9 = () => !!window.NOG9 && NOG9(), N3 = { trk: "타이머", map: "지도", lap: "기록", say: "코치" }, sc3 = () => {
    let L = Array.isArray(S.sc3) ? S.sc3.filter((x) => N3[x[0]]) : [];
    // 순서를 직접 바꾼 적이 없으면 새 순서로(타이머, 지도, 기록, 코치)
    if (!S.sc3m && L.map((x) => x[0]).join() === "trk,lap,map,say") L = [L[0], L[2], L[1], L[3]];
    Object.keys(N3).forEach((k) => L.some((x) => x[0] === k) || L.push([k, 1]));
    if (!L.some((x) => x[1] && x[0] !== "map")) L.find((x) => x[0] === "trk")[1] = 1;
    return S.sc3 = L;
  }, pg3 = () => sc3().filter((x) => x[1] && !(x[0] === "map" && Run.ind) && !(x[0] === "lap" && Run.ind && (Run.sg || []).length < 2)).map((x) => [x[0], N3[x[0]]]);
  const w3 = (t) => [...String(t)].reduce((x, c) => x + (/[가-힣]/.test(c) ? 0.92 : /[A-Z]/.test(c) ? 0.68 : / /.test(c) ? 0.25 : /[.,:'"]/.test(c) ? 0.3 : /m/.test(c) ? 0.9 : 0.6), 0).toFixed(2);
  const NM3 = { "자세 지키며 끝까지": "롱런 후반", "편하게 길게": "롱런", "아주 느리게 길게": "느린 롱런", "가로등 하나 빠르게": "빠르게", "하나 편하게": "조깅", "1시간 버틸 속도로": "역치런", "고르게 조금 빠르게": "스테디런", "걸으며 먹고 마시기": "걷고 보급", "마시고 먹기": "보급", "같은 시간 천천히": "조깅", "갈 수 있는 만큼": "전력", "조금 더 빠르게": "더 빠르게", "조금 덜 빠르게": "덜 빠르게", "오르막 힘 있게": "오르막", "고르게 내려오기": "내리막", "가볍게 내려가기": "내리막", "내려오기": "내리막", "고르게 오르기": "오르막", "오르기": "오르막", "힘껏 오르기": "오르막 질주", "걸어 오르기": "오르막 걷기", "걸어 내려오기": "내리막 걷기", "걸어 돌아오기": "걷기", "가볍게 걷기": "걷기", "경사 올리기": "경사 높게", "경사 내리기": "경사 낮게", "가볍고 빠르게": "질주", "마음껏 빠르게": "빠르게", "대회 페이스로": "레이스페이스", "풀코스 속도로": "풀코스 페이스", "하프 속도로": "하프 페이스", "길에서 숨차게": "템포런", "숨차게": "템포런", "차분하게 시작": "레이스 초반", "끝까지 힘내기": "막판 스퍼트", "편하게 달리기": "달리기", "편하게 뛰기": "달리기", "자세에 집중": "자세 달리기", "직선 빠르게": "직선 질주", "곡선 천천히": "곡선 조깅", "평지 빠르게": "평지 질주", "편하게": "이지런", "쉬기": "휴식", "힘껏": "전력", "오래": "롱런", "대회 페이스": "레이스페이스", "잦은 걸음": "잔걸음", "꾸준히": "스테디런", "편하게 1km": "1km 이지런", "1km 편하게": "1km 이지런", "4km 편하게": "4km 이지런" }, AD3 = { f: "빠르게", t: "템포런", r: "레이스", h: "오르막" };
  function nm3(s) {
    let t = String(s.n || "");
    if (NM3[t]) return t === "편하게" && s.k9 === "l" ? "롱런" : NM3[t];
    if (/^(천천히|조깅)( |$)/.test(t)) return s.k9 === "l" ? "롱런" : "조깅";
    if (/^[\d.]+(km|m|분|초)( \d+초)?$/.test(t) && AD3[s.k9]) return t + " " + AD3[s.k9];
    return t.replace(/^([\d.]+(?:km|m|분|초)) 숨차게$/, "$1 템포런").replace(/ 조금 느리게$/, " 천천히").replace(/ 풀코스 속도$/, " 풀코스").replace(/ 속도로$/, " 페이스").replace(/ 힘껏$/, " 전력");
  }
  const ez3 = (s) => /^(e|l|walk)$/.test(kd9(s)) && /^(조깅|걷기|이지런)$/.test(nm3(s));
  const itv7 = (d) => {
    if (!nw7() || d.free || d.PL.length < 3) return null;
    const P = d.PL, H = (z) => /^[fhtrz]$/.test(kd9(z)) && !wlk(z) && z.c !== "x" && !ez3(z), L = [];
    P.forEach((z, j) => {
      if (H(z)) L.push(j);
    });
    if (L.length < 2 || !P.slice(L[0], L.at(-1)).some((z) => !H(z))) return null;
    const o1 = new Set(L.map((j) => nm3(P[j]))).size === 1, R2 = L.map((j, i) => {
      const z = P[j], D = Run.sg.slice(0, d.i).filter((q, x) => (q.q3 === void 0 ? x : q.q3) === j), t = D.reduce((s, q) => s + q.m * 60, 0), km = dst(z), b = bnd9(z);
      return { j, n: o1 ? i + 1 + "회" : nm3(z), t, dn: t > 0 && j < d.qi, p: kp5(j), km };
    }), on = R2.find((r) => r.j === d.qi), dn = R2.filter((r) => r.dn);
    return { R: R2, on, dn, last: dn.at(-1), mid: !on && dn.length && d.qi < L.at(-1) };
  };
  const row5 = (e, L, last) => {
    e.className = "q5";
    e.innerHTML = L.length ? `<li class="h"><i></i><b>${Run.ind ? "" : "페이스"}</b><u>${last}</u></li>` + L.map((r, i) => `<li class="${r.f ? "f" : ""} ${L.length > 2 && !i ? "z5" : ""}"><i>${esc(r.n)}</i><b class="${r.w ? "w" : "n"}">${r.w || r.p}</b><u class="n">${r.t || ""}</u></li>`).join("") : "";
  };
  // 회마다 정말 간 거리(km)와 시간(초). 훈련 표의 페이스는 계획이라, 뛴 기록에는 이것만 써요
  const k5 = (d) => {
    const L = Run.k5 && !(d.e < 3 && Run.k5.e > d.e) ? Run.k5 : Run.k5 = { q: d.qi, e: d.e, km: d.km, r: {} }, de = d.e - L.e, dk = d.km - L.km;
    if (de > 0 && dk >= 0 && !Run.ind) {
      if (L.q === d.qi || de < 4) {
        const z = L.r[d.qi] || (L.r[d.qi] = [0, 0]);
        z[0] += dk;
        z[1] += de;
      } else L.r[L.q] = L.r[d.qi] = [0, 0, 1];
    }
    L.q = d.qi;
    L.e = d.e;
    L.km = d.km;
  }, kp5 = (j) => {
    const z = Run.k5 && Run.k5.r[j];
    return z && !z[2] && z[0] > 0.05 ? z[1] / z[0] : 0;
  };
  const P5 = (d, j) => (d.PL[j].m || 0) * 60;
  const lpi7 = (d, T7) => {
    const q = lap7(d), n = q.a.length, I = T7, c = I.on || (I.mid ? I.last : null), e = el("lpl");
    if (c) {
      put("lps", c.n + " 페이스");
      put("lpv", ps(c.p || d.pa));
      att("lpb", "style", `width:${(Math.min(1, d.sat) * 100).toFixed(1)}%`);
      put("lpd", (I.on && c.km ? ((v) => v < 1 ? Math.ceil(v * 100 - 1e-3) * 10 + "m" : v.toFixed(2) + "km")(c.km * d.lf / (d.s.m * 60)) : mmss(Math.ceil(d.lf))));
      att("lpd", "data-t", "남음");
    } else {
      put("lps", "현재 1km");
      put("lpv", q.p ? ps(q.p) : "-");
      att("lpb", "style", `width:${(q.w * 100).toFixed(1)}%`);
      put("lpd", nw7() ? q.w.toFixed(2) + " / 1km" : q.w.toFixed(2) + "km");
      if (nw7()) att("lpd", "data-t", "");
    }
    const g = I.dn.length, ky = "i" + g + "." + n + "." + d.qi + "." + I.dn.map((r) => Math.round(r.t)).join();
    if (e && V.lpn !== ky) {
      V.lpn = ky;
      const at = I.on ? I.R.indexOf(I.on) : I.R.findIndex((r) => !r.dn && r.j > d.qi), s0 = Math.max(0, Math.min((at < 0 ? I.R.length : at) - 1, I.R.length - 3));
      row5(e, I.R.slice(s0, s0 + 3).map((r, i) => r.dn ? { n: r.n, ...r.p ? { p: ps(r.p) } : { w: "끝" }, t: mmss(Math.round(r.t)) } : { n: r.n, w: r === I.on ? "지금" : s0 + i === (I.on ? at + 1 : at) ? "다음" : "예정", t: mmss(Math.round(P5(d, r.j))) }), "시간");
    }
  };
  function txt3(d) {
    if (d.PL.length > 1) {
      const n = d.PL.length, q = d.qi, s = d.PL[q], w6 = nw7() && (!q || q === n - 1) && ez3(s);
      if (w6 && nm3(s) !== "이지런") return [(q ? "마무리 " : "준비 ") + nm3(s), ""];
      return [nm3(s), w6 ? N5.nth(q + 1, n, "단계") : d.k || (ez3(s) && !q ? "준비운동" : ez3(s) && q === n - 1 ? "마무리운동" : d.rest ? "" : N5.nth(q + 1, n, "단계"))];
    }
    const T = tkm(), al = T ? `목표 ${+T.toFixed(2)}km` : d.free ? "" : `목표 ${Math.round(Run.T / 60)}분`;
    if (Run.nl || Run.ind) return [al, ""];
    if (S.tm9 === "lap") return ["", ""]; // 「기록」에는 같은 1km가 위에 있다
    const Q2 = lap7(d), A2 = Q2.a, now = d.km - A2.length > 0.04 && Q2.p ? "  " + ps(Q2.p) : "";
    return [(d.l1 ? "마지막 1km" : "현재 1km") + now, A2.length ? `지난 1km ${ps(A2.at(-1))}` : al];
  }
  function step3(d) {
    const b = (x, n) => {
      const w = n < 0 ? "이전" : "다음", i = `<span class="i">${ic("n9sk", 24, 1)}</span>`, t2 = x && nm3(x);
      return d.PL.length < 2 ? "<span></span>" : `<button class="zsp3 ${n < 0 ? "pv" : "nx"} ${x ? "" : "no"}" ${x ? `aria-label="${w} 단계" ${a("n9st", n)}` : `aria-disabled="true" aria-label="${w} 단계"`}>${i}<b style="--w:1.84">${w}</b></button>`;
    }, t = txt3(d);
    return `<div class="zst3 ${d.PL.length < 2 ? "one" : ""}">${b(d.PL[d.qi - 1], -1)}<div class="znw3"><b data-k="s3a" style="--w:${w3(t[0])}">${esc(t[0])}</b><small data-k="s3b" style="--w:${w3(t[1])}">${esc(t[1])}</small></div>${b(d.PL[d.qi + 1], 1)}</div>`;
  }
  const c3 = (...L) => `<div class="nr3 n${L.length}">${L.map((i) => `<div><span><b class="n" data-k="${i}v"></b><i data-k="${i}u"></i></span><small data-k="${i}l"></small></div>`).join("")}</div>`, hr5 = `<button class="hr3" data-h="hero" aria-label="큰 숫자 바꾸기, 꾹 누르기"><b class="n" data-k="h"></b><i class="n" data-k="u"></i></button>`, V5 = {
    trk: (d) => `<div class="tb3">${trk5(d, "")}<small data-k="hl"></small></div><div class="nb3">${hr5}${c3("a", "b")}</div>`,
    ring: (d) => `<div class="rg5"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="91" fill="none" stroke="var(--ni)" stroke-width="13" opacity=".15"/><circle data-k="ring" cx="100" cy="100" r="91" fill="none" stroke="var(--z)" stroke-width="13" stroke-linecap="round" stroke-dasharray="571.8" transform="rotate(-90 100 100)"/></svg><div><small data-k="hl"></small>${hr5}</div></div>${c3("a", "b")}`,
    col: (d) => `<div class="tb3">${trk5(d, "")}<small data-k="hl"></small></div><div class="nb3">${hr5}${c3("a", "b")}</div>`,
    num: (d) => `<div class="nb3"><small class="lb5" data-k="hl"></small>${hr5}</div>${br5(d)}`,
    four: (d) => `${br5(d)}<div class="fr5" data-k="f5" data-n="${Run.ind || Run.nl ? d.free || d.PL.length < 2 ? 2 : 4 : 4}">${["a", "b", "c", "d"].slice(0, (Run.ind || Run.nl) && (d.free || d.PL.length < 2) ? 2 : 4).map((i) => `<div><small data-k="${i}l"></small><b class="n" data-k="${i}v"></b></div>`).join("")}</div>`
  }, S3 = { trk: (d) => `${V5[lk5()](d)}<button class="pk5" aria-label="타이머 모양 바꾸기" ${a("n9v5")}>${ic("w5sh", 24)}</button>`, lap: (d) => ST.lap(d), map: (d) => ST.map(d).replace(/<div class="zr9 zm3">[\s\S]*$/, `<div class="mc3">${c3("a", "b", "c")}</div>`), say: (d) => `<div class="ly3" aria-live="off"><p data-k="y0"></p><p class="on" data-k="y1"></p><p data-k="y2"></p><p data-k="y3"></p></div>${c3("a", "b")}` };
  function head3() {
    const w = Run.nl ? "위치 꺼짐" : Run.ind ? "실내" : Run.gl ? "GPS 찾는 중" : "";
    return `<div class="ztp9 hd3"><button class="zib9" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="znm9"><b class="${w3(Run.ln) > 5.4 ? "tw" : ""}">${esc(Run.ln)}</b>${w || Run.sp > 1 ? `<small>${w}${Run.sp > 1 ? " 20배" : ""}</small>` : '<i role="img" aria-label="GPS 잡힘"></i>'}</span><div class="dt3"><em data-k="nm" role="status"></em>${pg3().map((m) => `<button class="${m[0] === S.tm9 ? "on" : ""}" aria-label="${m[1]}" aria-pressed="${m[0] === S.tm9}" ${a("n9nx", m[0])}>${ic("w3" + m[0], 22)}</button>`).join("")}</div></div>`;
  }
  function ctl3(p) {
    if (Run.lock) return ctl(p);
    const sd = `<div class="zhb9 s"><button aria-label="소리, ${CO.off ? "꺼짐" : "켜짐"}" ${a("n9snd")}>${ic(CO.off ? "n9mu" : "n9sp", 24)}</button><small>${CO.off ? "소리 꺼짐" : "소리"}</small></div>`;
    return `<div class="zct9">${p === "ps" ? `${ebt()}<div class="zhb9 m"><button class="go" aria-label="러닝 재개" ${a("rres")}>${ic("play", 38, 1)}</button><small>러닝 재개</small></div>` : `${hld("lock", "s", ic("lock", 24), "길게 눌러 잠금", "화면 잠금, 길게 누르기")}${hld("pause", "m", ic("pause", 36), "일시정지")}`}${sd}</div>`;
  }
  const nx5 = (d) => {
    const x = d.PL[d.qi + 1], k = x && dst(x);
    return x ? ["다음 " + nm3(x), k ? k < 1 ? String(Math.round(k * 1e3)) : String(+k.toFixed(2)) : mmss(x.m * 60), k ? k < 1 ? "m" : "km" : ""] : ["다음", "끝"];
  };
  function tk3(d, m, p, A7) {
    const nk = Run.ind, H = m === "trk" && !nk ? S.hr9 : "left", z = d.end && H === "left", sec2 = z && d.left === null ? String(Math.max(1, Math.ceil(d.lf - 1e-3))) : "";
    if (m === "trk") {
      const [l, h, u] = hv(H, d), t = sec2 || h;
      put("h", t);
      put("u", sec2 ? "초" : u || "");
      att("h", "style", `--w:${((x) => lk5() === "ring" && x > 2.4 ? +(x * 1.13).toFixed(2) : x)(Math.max(2.3, +w3n(t + (u && !sec2 ? "mm" : ""))))}`);
      {
        const q2 = H === "pace" && p === "rn" && (A7 || last7(d));
        put("hl", p === "ps" ? "일시정지" : p === "sl" ? "서 있어요" : q2 || l);
        att("hl", "data-al", H === "pace" && A7 && p === "rn" ? "1" : "0");
      }
      const f = el("fill"), rr = f ? +f.dataset.r : 61, mn = nk && d.free, sa = mn ? d.e % 60 / 60 : d.sat;
      if (mn) d.at = sa;
      if (f) {
        const q = pt(d.at, rr), a0 = +f.dataset.a0, P = d.at - a0 > 15e-4 ? pth(a0, d.at, rr) : "";
        att("dot", "transform", `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`);
        att("fill", "d", P);
        att("fil2", "d", P);
      }
      if (lk5() === "ring") att("ring", "stroke-dashoffset", (571.8 * (d.free ? 1 - Math.max(0.004, sa) : Math.min(0.999, sa))).toFixed(1));
      att("bf", "style", `width:${(sa * 100).toFixed(1)}%`);
    }
    const o = lv();
    if (V.e10 !== z) {
      V.e10 = z;
      o.classList.toggle("zl10", z);
    }
    const L = m === "trk" && lk5() === "num" ? [] : m === "trk" && lk5() === "four" ? nk || Run.nl ? d.free ? ["el", "ck"] : d.PL.length < 2 ? ["left", "el"] : ["left", "el", "al", "nx"] : [d.free ? "el" : "left", "km", "pace", "avg"] : nk ? m === "trk" ? d.free || d.PL.length < 2 && Run.nl ? ["", ""] : d.tg && !Run.nl ? ["sp", "al"] : ["el", "al"] : [d.free ? "el" : "left", "el"] : m === "map" ? ["left", "km", "pace"] : m === "say" ? ["left", "pace"] : H === "left" ? ["pace", "km"] : H === "pace" ? ["left", "km"] : ["left", "pace"];
    let w4 = 1.95;
    L.forEach((k, j) => {
      const i = "abcd"[j];
      if (!k) {
        put(i + "v", "");
        put(i + "u", "");
        return put(i + "l", "");
      }
      let [l, v, u] = k === "nx" ? nx5(d) : k === "ck" ? ["지금 시각", new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", hour12: false })] : hv(k, d);
      const P = k === "pace";
      if (k === "left" && sec2 && lk5() === "four") [v, u] = [sec2, "초"];
      if (m === "trk" && lk5() === "four") {
        const u2 = P || k === "avg" ? "/km" : u;
        w4 = Math.max(w4, +w3n(v));
        put(i + "v", v);
        put(i + "l", P && (A7 || last7(d)) || (P && d.tg && !d.rest ? "목표 " + d.tg : l + (u2 ? " " + u2 : "")));
        att(i + "l", "data-al", P && A7 ? "1" : "0");
        return;
      }
      put(i + "v", v);
      put(i + "u", P && /\d/.test(v) ? "/km" : u || "");
      put(i + "l", P ? A7 || last7(d) || (d.tg && !d.rest ? "목표 " + d.tg : "현재 페이스") : l);
      att(i + "l", "data-al", P && A7 ? "1" : "0");
      att(i + "l", "style", `--w:${w3((el(i + "l") || { textContent: "" }).textContent)}`);
      att(i + "v", "data-pc", P ? "1" : "0");
      att(i + "v", "data-w", String(v).length > 6 ? "1" : "0");
    });
    if (m === "trk" && lk5() === "four") att("f5", "style", `--w:${w4}`);
    if (d.PL.length < 2) {
      const t = txt3(d);
      put("s3a", t[0]);
      put("s3b", t[1]);
    }
    if (m === "map") {
      map(d);
      if (V.mf !== (X.fol || 0)) {
        V.mf = X.fol || 0;
        mfol();
      }
    }
    say();
  }
  const w3n = (t) => [...String(t)].reduce((x, c) => x + (/[:.'"]/.test(c) ? 0.24 : c === "m" ? 0.36 : 0.48), 0).toFixed(2);
  A.n9nx = (k) => {
    const L = pg3(), i = L.findIndex((m) => m[0] === S.tm9), n = L.findIndex((m) => m[0] === k);
    if (Run.lock || n < 0 || n === i) return;
    mode(k, n > i ? 1 : -1);
  };
  A.n9snd = () => sheet9("snd");
  A.n9s3 = (k) => {
    if (k === "m") A.n9mute();
    if (k === "t") A.n9ten();
    if (k === "r") {
      closeSheet();
      return A.n9re();
    }
    sheet9("snd");
  };
  A.n9o3 = (k, i) => {
    const L = sc3();
    i = +i;
    if (k === "s") {
      if (L[i][1] && !L.some((x, j) => j !== i && x[1] && x[0] !== "map")) return toast("화면 하나는 켜 두어야 해요");
      L[i][1] = L[i][1] ? 0 : 1;
    } else {
      const j = i - 1 - (L[i - 1] && L[i - 1][0] === "map" && nom9() ? 1 : 0); // 숨긴 지도 줄은 건너뛴다
      if (j < 0) return;
      L.splice(j, 0, ...L.splice(i, 1));
      S.sc3m = 1;
    }
    S.sc3 = L;
    S.tm9 = S.fp9 = (pg3()[0] || ["trk"])[0];
    save();
    sheet9("mode");
  };
  function coach(p) {
    if (p === "ps") return `<div class="zco9 ps"><button class="zcb9" ${a("n9out")}>${ic("back", 20)}${nw7() ? "오늘 화면" : "앱으로 이동"}</button></div>`;
    if (X.un && X.un.o === Run.o) return `<div class="zco9 un"><span class="ztx9 on">구간 넘김</span><button class="zcb9" ${a("n9undo")}>${ic("n9re", 20)}실행 취소</button></div>`;
    if (CO.off && nw7()) return `<div class="zco9"><button class="zib9 ${CO.off > 1 ? "on" : ""}" aria-pressed="${CO.off > 1}" aria-label="10분 뒤 켜기" ${a("n9ten")}>${ic("n9tm", 22)}<small>10분만</small></button><span class="ztx9" data-k="tx" aria-live="off"></span><button class="zib9" aria-label="소리 켜기" ${a("n9mute")}>${ic("n9sp", 22)}<small>소리 켜기</small></button></div>`;
    if (CO.off) return `<div class="zco9 of"><span class="ztx9">${CO.off > 1 ? "10분 뒤 켜져요" : "코치 꺼짐"}</span>${CO.off > 1 ? "" : `<button class="zcb9" ${a("n9ten")}>10분 뒤 켜기</button>`}<button class="zib9" aria-label="코치 켜기" ${a("n9mute")}>${ic("n9mu", 24)}</button></div>`;
    return `<div class="zco9"><button class="zib9" aria-label="다시 듣기" ${a("n9re")}>${nw7() ? ic("n9sp", 22) + "<small>다시 듣기</small>" : ic("n9re", 22)}</button><span class="ztx9" data-k="tx" aria-live="off"></span><button class="zib9" aria-label="코치 끄기" ${a("n9mute")}>${nw7() ? ic("n9mu", 22) + "<small>소리 끄기</small>" : ic("n9sp", 24)}</button></div>`;
  }
  const dots = () => `<button class="zdt9" ${a("n9pick")} aria-label="화면 고르기, 지금 ${M.find((m) => m[0] === S.tm9)[1]}"><span>${PG().map((m) => `<i class="${m[0] === S.tm9 ? "on" : ""}"></i>`).join("")}</span></button>`;
  function build(dir) {
    const o = lv();
    if (!o) return Run.quiet();
    X.re++;
    V = {};
    const p = phase(), d = now(), m = S.tm9;
    o.className = `zn9 c9-${m === "num" && p !== "ps" && p !== "cd" ? col() + " zdk9" : col()} m-${m}${nw7() ? m === "trk" ? ` v5 v5-${lk5()}${d.free || d.rest ? " es5" : ""}` : " v5p" : ""} p-${p} z-${d.z}${Run.lock ? " zlkd" : ""}${night() ? " znt9" : ""}`;
    if (p === "cd") {
      o.innerHTML = `<div class="ztp9"><button class="zib9" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="znm9"><b>${esc(Run.ln)}</b></span></div><div class="zcd9 k${Run.cd}"><div class="zcr9"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94"/></svg><b class="n" data-k="cd">${Run.cd}</b></div></div><button class="zsk9" ${a("n9go")}>바로 시작</button>`;
      return;
    }
    if (nw7()) {
      o.innerHTML = head3() + `<div class="zsg9 ${dir > 0 ? "in" : dir < 0 ? "il" : ""}">${S3[m](d)}</div>` + step3(d) + ctl3(p);
      MP = null;
      return tick();
    }
    const c = COURSES[Run.o.crs];
    o.innerHTML = `<div class="ztp9"><button class="zib9" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="znm9"><b${nw7() && Run.ln.length > 7 ? ` style="font-size:${Run.ln.length > 9 ? 13 : 15}px"` : ""}>${esc(Run.ln)}</b><small>${Run.nl ? '<i class="lo"></i>위치 꺼짐' : Run.ind ? "실내" : Run.gl ? '<i class="lo"></i>GPS 찾는 중' : `<i></i>GPS${c ? " " + esc((c.n.split("~")[0].trim().replace(/^한강 [남북]쪽 /, "") || c.n).slice(0, 8)) : ""}`}${Run.sp > 1 ? " 20배" : ""}</small></span>${Run.ind ? "" : `<span class="ztg9"><button class="${m !== "map" ? "on" : ""}" aria-pressed="${m !== "map"}" aria-label="타이머" ${a("n9mode", "tm")}>${nw7() ? "타이머" : ic("n9tm", 22)}</button><button class="${m === "map" ? "on" : ""}" aria-pressed="${m === "map"}" aria-label="지도" ${a("n9mode", "map")}>${nw7() ? "지도" : ic("map", 22)}</button></span>`}</div><div class="zsg9 ${dir > 0 ? "in" : dir < 0 ? "il" : ""}">${ST[m](d)}</div>${dots()}${coach(p)}${ctl(p)}`;
    MP = null;
    tick();
  }
  let V = {}, MP = null, CO = { off: 0, t: 0, ch: [""] };
  const put = (k, v) => {
    if (V[k] === v) return;
    const x = el(k);
    if (!x) return;
    V[k] = v;
    x.textContent = v;
    X.draws++;
  }, att = (k, n, v) => {
    const q = k + n;
    if (V[q] === v) return;
    const x = el(k);
    if (!x) return;
    V[q] = v;
    x.setAttribute(n, v);
    X.draws++;
  };
  const big = (v, u = "") => {
    put("h", v);
    if (u === "w") {
      put("u", "");
      return att("h", "data-n", "w");
    }
    put("u", u);
    att("h", "data-n", String(v).replace(/['".:]/g, "").length + (u ? u : v.includes("'") ? "p" : v.length > 6 ? "h" : ""));
  };
  function tick() {
    const o = lv();
    if (!o || Run.cd > 0) return;
    const d = now(), m = S.tm9, p = phase();
    if (nw7()) k5(d);
    if (X.i !== d.i || X.o !== Run.o) {
      const ch = X.o === Run.o && X.i !== void 0;
      X.i = d.i;
      X.o = Run.o;
      if (ch) {
        X.ct = performance.now();
        build();
        if (X.nf) X.nf = 0;
        else flash();
        buzz([180]);
        beep(880, 0.16);
        X.a7 = 0;
        X.p7 = null;
        if (X.pace) X.pace(null);
        X.k7 = (X.k7 || 0) + 1;
        if (Run.sp === 1 && p === "rn" && !CO.off) {
          Snd.stop();
          PD = 0;
          Run.lt = 0;
          clearTimeout(X.sk);
          X.sk = setTimeout(() => {
            if (lv() && phase() === "rn" && !Snd.cur) speak();
          }, 1200);
        } else if (p === "rn" && CO.off && nw7() && (window.C90 ? C90.tv() : S.talk) > 1 && Run.lt > 5 && window.C90 && !C90.more()) Run.lt = C90.gap() - 1;
      }
      cad.sync();
    }
    {
      const q = X.pc = X.pc || {};
      if (q.i !== d.i || q.o !== Run.o || d.e < q.t || !d.st) X.pc = { i: d.i, o: Run.o, st: d.st, w: d.st, t: d.e };
      else {
        if (d.st !== q.w) {
          q.w = d.st;
          q.t = d.e;
        }
        if (q.w !== q.st) {
          if (d.e - q.t >= (q.w === "ok" ? 3 : 6)) q.st = q.w;
          else d.st = "p";
        }
      }
    }
    chk7(d, p);
    const A7 = nw7() && p === "rn" ? lb7(d) : "";
    if (nw7() && p === "rn") d.pa = shw7(d);
    if (nw7() && m !== "lap") return tk3(d, m, p, A7);
    if (nw7() && m !== "col") d.st = A7 ? "al" : "p";
    const g7 = A7 || (d.fe ? nw7() && !d.rest ? d.fe : "" : d.tg && !d.rest ? "목표 " + d.tg : (d.free || Run.o.g) && !Run.ind ? "페이스 설정" : ""), pl = (w) => nw7() ? w === 2 && g7 && (d.tg || d.fe) ? "현재 페이스, " + g7 : "현재 페이스" : A7 ? A7 : nw7() && !d.tg && (d.free || Run.o.g) && !Run.ind ? "페이스 설정" : d.fe ? "페이스 " + ps(d.pa) : !d.tg ? "페이스" : d.st === "fa" ? "빠름" + (w ? " " + d.tg : "") : d.st === "sl" ? "느림" + (w ? " " + d.tg : "") : w ? (w > 1 ? "페이스, " : "") + "목표 " + d.tg : d.tg;
    if (m === "lap") {
      if (nw7()) rec5(d);
      if (nw7() && d.PL.length < 2) {
        const t = txt3(d);
        put("s3a", t[0]);
        put("s3b", t[1]);
      }
      const I7 = itv7(d);
      if (I7) {
        lpi7(d, I7);
        const q2 = p === "rn" && (A7 || last7(d));
        if (q2) put("lps", q2);
        att("lps", "data-al", A7 && p === "rn" ? "1" : "0");
        return say();
      }
      const q = lap7(d), n = q.a.length;
      put("lpv", q.p ? ps(q.p) : "-");
      if (nw7()) {
        put("lps", p === "rn" && (A7 || last7(d)) || "현재 1km");
        att("lps", "data-al", A7 && p === "rn" ? "1" : "0");
      }
      att("lpb", "style", `width:${(q.w * 100).toFixed(1)}%`);
      put("lpd", nw7() ? q.w.toFixed(2) + " / 1km" : q.w.toFixed(2) + "km");
      if (nw7()) att("lpd", "data-t", "");
      const e = el("lpl");
      if (e && V.lpn !== n) {
        V.lpn = n;
        let s = 0;
        const T = q.a.map((v) => s += v), bs = Math.min(...q.a);
        if (nw7()) row5(e, q.a.map((v, j) => ({ n: j + 1 + "km", p: ps(v), t: mmss(T[j]), f: n > 1 && v === bs })).concat(n < 3 ? [{ n: n + 1 + "km", w: "지금" }] : []).slice(-3), "달린 시간");
        else e.innerHTML = [0, 1, 2, 3].map((i) => {
          const j = Math.max(0, n - 4) + i, v = q.a[j];
          return v ? `<li class="${n > 1 && v === bs ? "f" : ""}"><i>${j + 1}km</i><b class="n">${ps(v)}</b><u class="n">${mmss(T[j])}</u></li>` : `<li class="o"><i>${j + 1}km</i><b class="n">-</b><u></u></li>`;
        }).join("");
        e.dataset.n = n;
      }
      return say();
    }
    const in7 = nw7() && Run.ind, f7 = nw7() && m === "four", H = in7 ? "left" : f7 ? "km" : m === "col" ? d.rest ? "left" : "pace" : m === "trk" || m === "num" ? S.hr9 : "left", [hl, h, hu] = hv(H, d), zl10 = d.end && H === "left";
    big(zl10 && d.left === null ? String(Math.max(1, Math.ceil(d.lf - 1e-3))) : !nw7() && H === "pace" && d.fe || h, !nw7() && H === "pace" && d.fe ? "w" : hu);
    if (V.e10 !== zl10) {
      V.e10 = zl10;
      o.classList.toggle("zl10", zl10);
    }
    put("hl", m !== "col" && p === "ps" ? "일시정지" : m !== "col" && p === "sl" ? "서 있어요" : m === "map" && !d.free && !one1() ? d.n + (d.k && !nw7() ? " " + d.k : "") : m === "four" && !f7 ? hl.replace(/^남은 .*/, "남음") : H === "pace" ? m === "col" && d.tg && !nw7() ? A7 || "페이스, 목표 " + d.tg : m === "col" && nw7() ? "현재 페이스" : pl(2) : hl);
    att("h", "data-al", H === "pace" && A7 ? "1" : "0");
    const o2 = in7 ? d.free || Run.nl && !d.tg ? ["el", "el"] : Run.nl ? ["el", "al"] : d.free ? ["el", "el"] : d.tg ? ["sp", "al"] : ["el", "al"] : m === "four" ? nw7() ? ["el", "avg", S.cn && S.cn.garmin ? "hr" : "up"] : ["km", "el", "pace", S.cn && S.cn.garmin ? "hr" : "avg"] : m === "col" ? d.rest ? ["pace", "km"] : nw7() ? ["lp", "avg"] : ["left", "km"] : m === "map" ? ["km", "pace"] : H === "left" ? ["pace", "km"] : H === "pace" ? ["left", "km"] : ["left", "pace"];
    o2.forEach((k, j) => {
      const id = "abcd"[j], [l0, v, u] = hv(k, d), nw9 = !document.querySelector("#app.wide"), l = u && !nw9 ? l0 + " " + u : l0;
      if (nw9) {
        att(id + "v", "data-u", u || "");
        att(id + "v", "data-l", v.length);
      }
      const w = !nw7() && k === "pace" && d.fe;
      put(id + "l", k === "pace" ? pl(m === "map" ? 0 : 1) : l);
      put(id + "v", w || v);
      if (w || m !== "four" || f7) att(id + "v", "data-n", w ? "w" : v.length > 5 ? "l" : "s");
      if (m === "four" && !f7 && !w) att(id + "v", "data-n", v.length > 6 ? "7" : v.replace(/\D/g, "").length > 3 ? v.includes("'") ? "6" : "5" : "4");
      if (nw7()) {
        att(id + "v", "data-al", k === "pace" && A7 ? "1" : "0");
        att(id + "v", "data-pc", k === "pace" ? "1" : "0");
      }
      if (k === "pace") att(id + "v", "data-s", d.st);
      if (nw7()) put(id + "g", k === "pace" ? g7 : "");
    });
    if (nw7() && m === "map") put("hg", d.k);
    if (m === "col") {
      put("ok", p === "ps" ? "일시정지" : p === "sl" ? "서 있어요" : d.rest ? wlk(d.s) ? "걷기" : "쉬기" : { ok: nw7() && g7 ? g7 : "딱 좋아요", fa: A7 || "빠름", sl: A7 || "느림", p: nw7() ? g7 : d.tg }[d.st] || (nw7() && g7 ? g7 : d.fe ? "" : "내 속도"));
      att("ok", "data-s", d.st);
      if (o.dataset.s !== d.st) o.dataset.s = d.st;
    }
    if (d.free) put("nx", (Math.ceil((1 - d.km % 1) * 100) / 100).toFixed(2) + "km");
    if (nw7()) {
      const z = !!(Run.ind && (d.free || Run.nl && one1() && !d.tg));
      if (V.zid !== z) {
        V.zid = z;
        o.classList.toggle("zid7", z);
      }
    }
    if (m === "trk" || m === "col") {
      const q = pt(nw7() && Run.ind && d.free ? d.at = d.e % 60 / 60 : d.at, one1() ? 61 : lane(d.s.c)[1]);
      att("dot", "transform", `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`);
      if (nw7()) {
        const f = el("fill");
        if (f) {
          const a0 = +f.dataset.a0;
          att("fill", "d", d.at - a0 > 15e-4 ? pth(a0, d.at, 61) : "");
        }
      } else if (one1()) att("fill", "d", pth(0, Math.max(2e-3, d.at), 61));
    }
    if (m === "ring") att("ring", "stroke-dashoffset", (571.8 * Math.min(0.999, d.sat)).toFixed(1));
    if (m === "num" || m === "four") att("bf", "style", `width:${(d.sat * 100).toFixed(1)}%`);
    if (m === "map") {
      map(d);
      if (nw7() && V.mf !== (X.fol || 0)) {
        V.mf = X.fol || 0;
        mfol();
      }
    }
    say();
  }
  const PL7 = (c) => c._kl || (c._kl = c.p.reduce((s, q, i) => i ? s + Math.hypot((q[0] - c.p[i - 1][0]) * 111.2, (q[1] - c.p[i - 1][1]) * 88.2) : 0, 0) || 1), wp7 = (c, t) => {
    const L = PL7(c);
    let r = t % L;
    if (!c.l && Math.floor(t / L) % 2) r = L - r;
    return rpth(c, r).at(-1);
  }, rt7 = () => nw7() && window.RT8 ? rw8() : null;
  function map(d) {
    const e = el("map");
    if (!e || MP && (MP.drag || MP.t === Math.floor(d.e / 2))) return;
    const R8 = rt7(), c = R8 && R8[0] || COURSES[Run.o.crs] || (X.dc = X.dc || COURSES.find((z2) => !z2.far && z2.p && pxy(z2.p, 14).every((v) => v[0] > 190 && v[0] < 810 && v[1] > 280 && v[1] < 1e3))) || NOCRS(), kl = PL7(c), P = pxy(R8 ? rq8(Run.km) : rpth(c, Run.km), 14), W2 = e.clientWidth, H = e.clientHeight, vec = nw7() && window.MP10 && MP10.on();
    if (!vec && (c.far || P.some((v) => v[0] < 4 || v[0] > 996 || v[1] < 4 || v[1] > 1296))) {
      const t = Math.floor(d.e / 10);
      if (MP && MP.f === t) return;
      MP = { f: t, t: -1 };
      e.innerHTML = cmap({ ...c, p: R8 ? rq8(Run.km) : rpth(c, Run.km) }, W2, H, void 0, 7);
      X.draws++;
      return;
    }
    if (!MP || !MP.g) {
      const all = Run.o.crs !== void 0 ? pxy(R8 ? RT8.to(c, R8[1], 999) : c.p, 14).map((v) => v.join(" ")).join("L") : "";
      e.innerHTML = `<div class="zmg9">${window.MP10 && MP10.on() ? '<canvas class="mpv" aria-hidden="true"></canvas>' : '<img src="img/map14.webp" width="1000" height="1300" alt="" draggable="false">'}<svg width="1000" height="1300" aria-hidden="true">${all ? `<path d="M${all}" fill="none" stroke="#1c4fd0" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round" opacity=".75"/>` : ""}<path class="w" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path class="r" fill="none" stroke="#ff4a34" stroke-width="6.500" stroke-linejoin="round" stroke-linecap="round"/><g class="d"><circle r="19" fill="#ff4a34" opacity=".22"/><circle r="10" fill="#ff4a34" stroke="#fff" stroke-width="4"/></g></svg></div><em class="znv9">NAVER</em>`;
      MP = { g: e.firstChild, x: 0, y: 0, k: 1.35 };
      if (window.ResizeObserver) {
        X.ro && X.ro.disconnect();
        let h0 = H;
        X.ro = new ResizeObserver(() => {
          if (!e.isConnected) return X.ro.disconnect();
          if (e.clientHeight === h0) return;
          h0 = e.clientHeight;
          if (MP && MP.g && !MP.free) {
            MP.t = -1;
            tick();
          }
        });
        X.ro.observe(e);
      }
    }
    MP.t = Math.floor(d.e / 2);
    const z = R8 ? pxy([RT8.at(c, R8[1], Run.km)], 14)[0] : P.at(-1), D = "M" + P.map((v) => v[0].toFixed(1) + " " + v[1].toFixed(1)).join("L");
    MP.g.querySelector(".w").setAttribute("d", D);
    MP.g.querySelector(".r").setAttribute("d", D);
    MP.g.querySelector(".d").setAttribute("transform", `translate(${z[0].toFixed(1)} ${z[1].toFixed(1)})`);
    MP.z = z;
    if (!MP.free && nw7() && !X.fol) {
      X.draws += 3;
      fitm([...P, z]);
      mk7(c, z, d.km);
      return;
    }
    if (!MP.free) MP.k = Math.max(kmn(), X.zk || Math.min(2.2, Math.max(1.35, 125 / Math.max(1, z[1]))));
    X.draws += 3;
    mk7(c, z, d.km);
    if (!MP.free) mpos(W2 / 2 - z[0] * MP.k, H * 0.49 - z[1] * MP.k);
  }
  const mk7 = (c, z, km) => {
    if (!nw7()) return;
    let g = MP.g.querySelector(".k7");
    if (!g) {
      MP.g.querySelector("svg").insertBefore(g = document.createElementNS("http://www.w3.org/2000/svg", "g"), MP.g.querySelector(".d"));
      g.setAttribute("class", "k7");
    }
    const st = km > 24 ? 10 : km > 12 ? 5 : km > 7 ? 2 : 1, n = Math.floor(km / st), f = 1.35 / MP.k, id = n + "|" + st + "|" + f.toFixed(2);
    if (g._i === id) return;
    g._i = id;
    const R8 = rw8()[1], L = RT8.len(R8), P = pxy([RT8.at(c, R8, 0)], 14), D = [];
    let h = `<circle cx="${P[0][0]}" cy="${P[0][1]}" r="${6 * f}" fill="#17a34a" stroke="#fff" stroke-width="${2.6 * f}"/>`;
    for (let m = n * st; m >= st; m -= st) {
      if (m >= km - 0.12) continue;
      if (km - m > L) break;
      const [x, y] = pxy([RT8.at(c, R8, m)], 14)[0];
      if ([P[0], z, ...D].some((q) => Math.hypot(q[0] - x, q[1] - y) < 17 * f)) continue;
      D.push([x, y]);
      h += `<circle cx="${x}" cy="${y}" r="${8 * f}" fill="#fff" stroke="#d6175c" stroke-width="${2.2 * f}"/><text x="${x}" y="${y + 3.8 * f}" text-anchor="middle" font-size="${11 * f}" font-weight="800" fill="#1b1230">${m}</text>`;
    }
    g.innerHTML = h;
  };
  const vec7 = () => nw7() && window.MP10 && MP10.on(), kmn = () => {
    const e = el("map");
    return vec7() ? 0.05 : e ? Math.max(e.clientWidth / 1e3, e.clientHeight / 1300, 0.5) : 0.5;
  }, mfol = () => {
    const f = MP && !MP.free, b = el("me"), w = el("all"), p7 = nw7(), wa = p7 ? f && !X.fol : !!(MP && MP.all);
    if (b) b.classList.toggle("on", !!(p7 ? f && X.fol : f));
    if (w) {
      w.classList.toggle("on", !!wa);
      w.setAttribute("aria-pressed", !!wa);
    }
  }, glide = () => {
    MP.g.style.transition = "transform .28s";
    clearTimeout(X.gl);
    X.gl = setTimeout(() => MP && MP.g && (MP.g.style.transition = ""), 300);
  };
  function mzoom(k, cx, cy) {
    const e = el("map");
    k = Math.min(3.2, Math.max(kmn(), k));
    const x = (cx - MP.x) / MP.k, y = (cy - MP.y) / MP.k;
    MP.k = X.zk = k;
    mpos(cx - x * k, cy - y * k);
  }
  A.n9z = (d) => {
    if (!MP || !MP.g) return;
    const e = el("map"), k = MP.k * (+d > 0 ? 1.4 : 1 / 1.4);
    clearTimeout(X.mt);
    MP.all = 0;
    glide();
    if (nw7() && !MP.free && !X.fol) {
      mzoom(k, e.clientWidth / 2, e.clientHeight * 0.45);
      MP.free = 1;
      X.mt = setTimeout(mret, 12e3);
    } else if (MP.free) {
      mzoom(k, e.clientWidth / 2, e.clientHeight * 0.49);
      X.mt = setTimeout(nw7() ? mret : mhome, 12e3);
    } else {
      X.zk = Math.min(3.2, Math.max(kmn(), k));
      MP.t = -1;
      tick();
    }
    mfol();
  };
  const fitm = (P) => {
    const e = el("map"), xs = P.map((v) => v[0]), ys = P.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W2 = e.clientWidth, t = 92, b = e.clientHeight - 104;
    MP.k = Math.min(2.6, Math.max(kmn(), Math.min((W2 - 154) / Math.max(8, x1 - x0), (b - t) / Math.max(8, y1 - y0))));
    mpos(W2 / 2 - 18 - (x0 + x1) / 2 * MP.k, (t + b) / 2 - (y0 + y1) / 2 * MP.k);
  };
  A.n9all = () => {
    if (!MP || !MP.g) return;
    if (nw7()) {
      X.fol = 0;
      X.zk = 0;
      clearTimeout(X.mt);
      return mret();
    }
    if (MP.all) return mhome();
    const e = el("map"), c = Run.o.crs !== void 0 && COURSES[Run.o.crs] || X.dc, V2 = [...pxy(rpth(c, Run.km), 14), ...Run.o.crs !== void 0 ? pxy(c.p, 14) : []], xs = V2.map((v) => v[0]), ys = V2.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W2 = e.clientWidth, t = 84, b = e.clientHeight - 110;
    clearTimeout(X.mt);
    MP.free = 1;
    MP.all = 1;
    glide();
    MP.k = Math.min(2.2, Math.max(kmn(), Math.min((W2 - 150) / Math.max(8, x1 - x0), (b - t) / Math.max(8, y1 - y0))));
    mpos(W2 / 2 - (x0 + x1) / 2 * MP.k, (t + b) / 2 - (y0 + y1) / 2 * MP.k);
    mfol();
  };
  function mpos(x, y) {
    const e = el("map");
    if (vec7()) {
      MP.x = x;
      MP.y = y;
    } else {
      MP.x = Math.min(0, Math.max(e.clientWidth - 1e3 * MP.k, x));
      MP.y = Math.min(0, Math.max(e.clientHeight - 1300 * MP.k, y));
    }
    MP.g.style.transform = `translate(${MP.x.toFixed(1)}px,${MP.y.toFixed(1)}px) scale(${MP.k})`;
    MP.g.style.setProperty("--mk", MP.k.toFixed(3));
    window.MP10 && MP10.on() && MP10.live(e, MP);
    if (MP.sk !== MP.k) {
      MP.sk = MP.k;
      const f = 1.35 / MP.k, q = (c) => MP.g.querySelector(c);
      q(".w").setAttribute("stroke-width", (11 * f).toFixed(2));
      q(".r").setAttribute("stroke-width", (6.5 * f).toFixed(2));
      q(".d").querySelectorAll("circle").forEach((c, i) => {
        c.setAttribute("r", ((i ? 10 : 19) * f).toFixed(2));
        if (i) c.setAttribute("stroke-width", (4 * f).toFixed(2));
      });
    }
  }
  const mret = () => {
    if (!MP || !MP.g) return;
    MP.free = 0;
    MP.t = -1;
    glide();
    mfol();
    tick();
  }, mhome = () => {
    if (!MP || !MP.g) return;
    clearTimeout(X.mt);
    X.fol = 1;
    MP.free = 0;
    MP.all = 0;
    MP.t = -1;
    MP.g.style.transition = "transform .3s";
    setTimeout(() => MP && MP.g && (MP.g.style.transition = ""), 320);
    mfol();
    tick();
  };
  const CM = {}, LMX = 13, cut = (t) => {
    t = String(t);
    if (CM[t]) return CM[t];
    const o = [];
    for (const s of t.split(/(?<=[.!?])\s+/)) {
      const w = s.split(" ").filter(Boolean), n = w.length;
      if (!n) continue;
      const B = [0], P = [0];
      for (let i = 1; i <= n; i++) {
        B[i] = 1e9;
        for (let k = i - 1; k >= 0; k--) {
          const x = w.slice(k, i).join(" "), L = x.length;
          if (L > LMX && k < i - 1) break;
          const e = w[i - 1], nx = i < n && /^(않|못|있|없|말아|말고|거[^기]|거$|것|수|때|줄|날|데|씨|번|분|개|쪽|뿐|채|만큼|동안|뒤|앞|위|안에|전|\d+초)/.test(w[i]) ? 14 : 0, c = nx + 20 + (L < 4 && n > 1 ? 14 : 0) + Math.max(0, L - LMX) * 20 + (12 - Math.min(12, L)) * 0.8 + (i === n ? 0 : /[,]$/.test(e) ? -9 : /(고|면|서|며|지만|는데|니까|도록|려고|때|요)$/.test(e) ? -6 : /(은|는|이|가|을|를|에|로|까지|부터|만큼|게)$/.test(e) ? -2 : /^(한|두|세|네|더|안|못|꼭|잘|이|그|저|좀)$/.test(e) ? 26 : 3);
          if (B[k] + c < B[i]) {
            B[i] = B[k] + c;
            P[i] = k;
          }
        }
      }
      const r = [];
      for (let i = n; i > 0; i = P[i]) r.unshift(w.slice(P[i], i).join(" "));
      o.push(...r);
    }
    return CM[t] = o;
  };
  window.cut9 = cut;
  const brk = (t) => t;
  const jn3 = (L) => L.reduce((o, x) => {
    const p = o.at(-1);
    if (p !== void 0 && (p.length < 7 || x.length < 7) && p.length + x.length < 13) o[o.length - 1] = p + " " + x;
    else o.push(x);
    return o;
  }, []);
  function line(t) {
    CO.raw = t;
    CO.j3 = void 0;
    CO.ch = nw7() ? jn3(cut(t)) : cut(t);
    CO.w = CO.ch.map((x) => nw7() ? Math.max(8, x.length) : x.length);
    CO.sum = CO.w.reduce((x, y) => x + y, 0);
    CO.t0 = performance.now();
    CO.i = 0;
  }
  function say() {
    if (X.ht > performance.now()) return;
    if (CO.off > 1 && Date.now() > CO.off) {
      CO.off = 0;
      return build();
    }
    if (!CO.raw && Run.line) line(vsay(Run.line)[1]);
    if (!CO.raw) return;
    const A0 = Snd.cur, f = A0 && A0.duration > 0 ? A0.currentTime / A0.duration : Math.min(1, (performance.now() - CO.t0) / (CO.sum * 150));
    let x = 0, j = 0;
    for (; j < CO.ch.length - 1; j++) {
      x += CO.w[j] / CO.sum;
      if (f < x) break;
    }
    if (!A0 && f >= 1) j = CO.ch.length - 1;
    if (nw7()) {
      const n = performance.now();
      if (CO.j3 === void 0 || CO.j3 > j || n - CO.js > 2500) {
        CO.j3 = j;
        CO.jt = n;
      } else if (j > CO.j3 && n - CO.jt >= Math.max(1200, CO.ch[CO.j3].length * 100)) {
        CO.j3++;
        CO.jt = n;
      }
      CO.js = n;
      j = CO.j3;
    }
    put("tx", brk(CO.ch[j]));
    if (el("y1")) [-1, 0, 1, 2].forEach((k, i) => put("y" + i, CO.ch[j + k] || ""));
    const t = el("tx"), on = !!A0;
    if (V.on !== on) {
      V.on = on;
      t && t.classList.toggle("on", on);
      cad.vol();
    }
  }
  const lnn = () => {
    const L = lineAt(), o = Run.o || {}, T = Run.T || 0, hd = (o.g || []).some && (o.g || []).some((s) => "fhtp".includes(s.g || s.n || "_")), M2 = { a4: "a5", a5: "a4" };
    let l = M2[L] && Run.e < T * 0.62 ? Run.e < T * 0.49 ? "a5" : "a4" : L;
    if (l === "a6" && T < 9e3) l = "a7";
    if (l === "a3" && hd) l = "a2";
    if ((l === "b5" || l === "b1") && !o.race) l = l === "b5" ? "b4" : "b3";
    return l;
  };
  const out3 = (r) => {
    Run.lt = 0;
    Run.line = "";
    line(r[0]);
    X.lr = r;
    if (r[1] && !CO.off) {
      X.lk = [r[1], r[0]];
      Snd.play(r[1], () => {
        X.lk = null;
        Run.lt = C90.more() ? C90.gap() - 1.2 : 0;
        tick();
      });
    } else Run.lt = C90.more() ? C90.gap() - CO.sum * 0.15 - 0.8 : -CO.sum * 0.15;
    tick();
  }, see3 = () => S.tm9 === "say" && !!lv(), ksay = (n, s) => {
    if (!CO.off || see3()) out3(C90.km(n, s, C90.tv() < 1, see3()));
  };
  function speak() {
    if (nw7() && window.C90 && C90.nx) {
      const q = X.kq;
      X.kq = null;
      if (q && q[3] === Run.o && performance.now() - q[2] < 25e3) return ksay(q[0], q[1]);
      if (C90.tv() < 1 && (CO.off || Run.li > 0)) {
        Run.lt = 0;
        return;
      }
      if ((CO.off || !C90.has()) && !see3()) return;
      const r = C90.nx(!CO.off, see3());
      if (r === "w") {
        Run.lt = Math.min(C90.gap(), 1e4) - 2;
        return;
      }
      Run.lt = 0;
      if (r) {
        Run.li++;
        out3(r);
      }
      return;
    }
    if (CO.off) {
      if (nw7() && window.C90 && CO.off && C90.tv() > 0) {
        const t2 = C90.txt();
        Run.lt = 0;
        if (t2) {
          line(t2);
          Run.lt = C90.more() ? C90.gap() - CO.sum * 0.15 - 0.8 : -CO.sum * 0.15;
        }
        tick();
      }
      return;
    }
    if (nw7() && window.C90 && Run.li > 0 && C90.out()) {
      Run.lt = 0;
      return;
    }
    Run.line = lnn();
    Run.li++;
    Run.lt = 0;
    const [k, t] = vsay(Run.line);
    line(t);
    if (nw7() && window.C90) C90.mark(t);
    if ((nw7() && window.C90 ? C90.tv() : S.talk) > 0 || Run.li === 1) {
      X.lk = [k, t];
      Snd.play(k, () => {
        X.lk = null;
        Run.lt = 0;
        tick();
      });
    }
    tick();
  }
  const sayx = (t, k) => {
    if (CO.off) return;
    Run.lt = 0;
    line(t);
    if (k) Snd.play(k, () => tick());
    tick();
  };
  let AC = null;
  const ac = () => {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume().catch(() => {
      });
      return AC;
    } catch {
      return null;
    }
  }, buzz = (p) => {
    try {
      navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(p);
    } catch {
    }
  };
  function beep(f, l = 0.09) {
    const c = ac();
    if (!c || c.state !== "running") return;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.22, c.currentTime);
    g.gain.exponentialRampToValueAtTime(1e-3, c.currentTime + l);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + l);
  }
  const allw = () => Run.sg && Run.sg.length && Run.sg.every((s) => zk(s) === "w");
  const cv = () => (lv() ? allw() : X.cw) ? "w" : "v", cn = () => S.cd9[cv()] || (cv() === "w" ? 120 : 180);
  const cad = { get v() {
    return cn();
  }, vals: [160, 165, 170, 175, 180, 185, 190, 195], walk: [100, 105, 110, 115, 120, 125, 130, 135], min: 100, max: 200, sounds: [["wood", "나무"], ["foot", "발"], ["drum", "북"], ["tick", "딱"]], src: null, g: null, buf(v, s) {
    const c = ac(), r = c.sampleRate, n = Math.round(r * 60 / v), b = c.createBuffer(1, n * 2, r), x = b.getChannelData(0);
    for (let k = 0; k < 2; k++) for (let i = 0; i < Math.min(n, r * 0.14); i++) {
      const t = i / r;
      x[k * n + i] = s === "wood" ? (Math.sin(6.283 * (k ? 980 : 1180) * t) + 0.5 * Math.sin(6.283 * (k ? 1870 : 2240) * t)) * Math.exp(-t * 62) * 0.6 : s === "drum" ? Math.sin(6.283 * (150 - 420 * t) * t) * Math.exp(-t * 26) * 0.95 : s === "tick" ? (Math.random() * 2 - 1) * Math.exp(-t * 420) * 0.8 : Math.sin(6.283 * (k ? 92 : 104) * t) * Math.exp(-t * 34) * 0.75 + (Math.random() * 2 - 1) * Math.exp(-t * 85) * 0.22;
    }
    return b;
  }, start(v, s) {
    this.stop();
    const c = ac();
    if (!c) return;
    this.g = c.createGain();
    this.vol();
    this.src = c.createBufferSource();
    this.src.buffer = this.buf(v, s);
    this.src.loop = true;
    this.src.connect(this.g).connect(c.destination);
    this.src.start();
    this.k = v + s;
  }, stop() {
    clearTimeout(this.pt);
    if (this.src) {
      try {
        this.src.stop();
      } catch {
      }
      this.src = null;
    }
    this.k = "";
  }, vol() {
    if (this.g) this.g.gain.value = Snd.cur ? 0.28 : 0.8;
  }, sync() {
    if (this.pv) return;
    const on = lv() && S.cd9.on && phase() === "rn" && (!now().rest || allw());
    if (!on) return this.stop();
    if (this.src && this.k === cn() + S.cd9.s) return;
    this.start(cn(), S.cd9.s);
  }, play(v = cn(), s = S.cd9.s) {
    this.pv = 1;
    this.start(v, s);
    this.pt = setTimeout(() => {
      this.pv = 0;
      this.stop();
      this.sync();
    }, 3e3);
  } };
  const over = (c, h, t) => {
    const o = lv();
    if (!o) return;
    o.querySelectorAll(".zov9").forEach((x) => x.remove());
    const e = document.createElement("div");
    e.className = "zov9 " + c;
    e.innerHTML = h;
    o.append(e);
    setTimeout(() => e.remove(), t);
  }, flash = () => over("zfl9", "", 450);
  function km1(n, s) {
    over("zkm9", `<i></i><i></i><div><b class="n">${n}<small>km</small></b><span class="n">${ps(s)}</span></div>`, 1700);
    if (S.km9.v) buzz([220, 90, 220]);
    if (nw7() && (X.a7 || X.p7 || X.n7 && X.n7.o === Run.o && Run.e - (X.n7.t7 || -99) < 8)) return;
    if (S.km9.t) {
      if (!CO.off) beep(1320, 0.2);
      if (nw7() && window.C90) {
        if (Snd.cur || X.a7) X.kq = [n, s, performance.now(), Run.o];
        else ksay(n, s);
      } else if (!CO.off && !Snd.cur) sayx(`${n}킬로미터, ${Math.floor(Math.round(s) / 60)}분 ${Math.round(s) % 60}초.`);
    }
  }
  live = function() {
    KT.go();
    if (Run._so !== Run.o) {
      Run._so = Run.o;
      Run._sp = [];
      X.fresh = 1;
      X.pk = null;
    }
    const q = Run._sp, k = Math.floor(Run.km);
    if (k > q.length) {
      const one = k - q.length === 1 && !X.fresh;
      let u;
      while (k > q.length) q.push(u = KT.e(q.length + 1) - KT.e(q.length));
      if (one) X.pk = [k, u];
    }
    X.fresh = 0;
    if (X.pk && !now().end && performance.now() - (X.ct || 0) > 2e3) {
      const z = X.pk;
      X.pk = null;
      km1(...z);
    }
    const o = lv();
    if (!o) {
      if (nw7() && Run.away && Run.away.o === Run.o && !Run.cd) chk7(now(), phase());
      return;
    }
    const y = keyf();
    if (o.dataset.key !== y) {
      build();
      o.dataset.key = keyf();
      cad.sync();
    } else tick();
  };
  KT.md = (s) => nw7() ? mid9(s) : 1;
  let last = 0, cnt9 = 0, sec = "", b3 = "";
  function loop() {
    const w = Run.away;
    if (!lv() && !w) {
      clearInterval(Run.iv);
      cad.stop();
      return;
    }
    const t = Date.now(), d = Math.max(0, (t - last) / 1e3);
    last = t;
    cnt9++;
    if (Run.cd > 0) {
      if (Run.p) return;
      if (cnt9 % 5 === 0) {
        Run.cd--;
        if (Run.cd === 0) {
          beep(1320, 0.4);
          speak();
          live();
          over("zgo9", '<b class="d">출발</b>', 650);
        } else {
          beep(880);
          live();
        }
      }
      return;
    }
    if (Run.p || Run.st) return;
    Run.e += d * Run.sp;
    if (REAL.km) REAL.km();
    KT.go();
    seg9();
    let b = 0, s = Run.sg[0];
    for (const x of Run.sg) {
      s = x;
      if (b + x.m * 60 > Run.e) break;
      b += x.m * 60;
    }
    Run.lt += d;
    const K = gkm();
    if (K && !tkm()) fit9(K);
    if (!Run.o.free && (K ? Run.km >= K : Run.e >= Run.T)) {
      if (nw7()) {
        if (K) {
          Run.e = KT.e(K);
          Run.km = K;
        } else {
          Run.km = KT.k(Run.T);
          Run.e = Run.T;
        }
        KT.L = KT.L.filter((z) => z[0] < Run.e);
      }
      if (w) {
        stack.push(w.c);
        Run.away = null;
      }
      return A.rend();
    }
    const l = Math.ceil(b + s.m * 60 - Run.e);
    if (l > 9) b3 = "";
    if (Run.sp === 1 && !Run.o.free && l <= 3 && l > 0 && !(b3 && l >= b3)) {
      b3 = l;
      beep(660);
    }
    if (!Snd.cur && !X.a7 && !X.p7 && Run.lt > (window.C90 ? C90.gap() : 24) && !PD) speak();
    const k = Math.floor(Run.e) + "";
    if (k !== sec) {
      sec = k;
      live();
      if (w) {
        Object.assign(w, { e: Run.e, km: Run.km, _sp: Run._sp, _so: Run._so });
        pill();
      }
    } else if ((Snd.cur || nw7() && CO.raw && S.tm9 === "say") && lv()) say();
  }
  Mn.live = () => {
    clearInterval(Run.iv);
    const w = Run.away;
    if (w) {
      if (w.o !== Run.o) keep(w);
      Run.away = null;
    }
    if (Run._so !== Run.o) {
      CO = { off: 0, ch: [""] };
      Run.st = 0;
      Run.gl = 0;
      X.i = void 0;
      X.tk = 0;
      X.px = null;
      if (nw7()) S.tm9 = S.fp9 = PG()[0][0];
      same9();
      const x = LIB.find((z) => z.n === Run.o.n);
      if (!Run.o.g) X.tk = NM7.far(Run.o.x || Run.o.u && (Plan.find(Run.o.u) || [])[2], Run.o.m) || x && x.km || 0;
      X.jf = REAL.jog ? REAL.jog(Run.o.n) : "";
      // 온 거리가 있는데 거리를 모르는 구간이 하나면 남은 거리가 그 구간의 것(「10km 후반 빠르게」의 앞 7km)
      const L = X.tk && !window.NOTRK9 && !Run.ind && Run.sg.length > 1 && !NM7.cool(Run.sg) ? Run.sg : [], q = L.filter((z) => !dst(z)), v = X.tk - L.reduce((a2, z) => a2 + dst(z), 0);
      if (q.length === 1 && v > 0.05) Run.sg = L.map((z) => z === q[0] ? { ...z, d: v } : z);
    }
    cur().stay = () => {
      bk();
      return true;
    };
    Run.speak = speak;
    if (nw7() && window.C90 && C90.pre) C90.pre();
    touch(lv());
    if (Run.line && !Run.cd && !CO.raw) line(vsay(Run.line)[1]);
    live();
    cad.sync();
    quietly();
    last = Date.now();
    cnt9 = 0;
    Run.iv = setInterval(loop, 200);
  };
  {
    const f = Run.quiet;
    Run.quiet = function() {
      if (Run.away) return;
      cad.pv = 0;
      cad.stop();
      return f.call(this);
    };
  }
  function quietly() {
    clearTimeout(X.qt);
    const o = lv();
    if (!o) return;
    o.classList.remove("zhid");
    if (S.tm9 === "num") X.qt = setTimeout(() => {
      const z = lv();
      if (z && S.tm9 === "num" && phase() === "rn" && !$("#layer").innerHTML) z.classList.add("zhid");
    }, 1e4);
  }
  function name(t, ms) {
    if (!el("nm")) {
      const e2 = el("tx");
      if (!e2 || /화면이 바뀌어요/.test(t)) return;
      X.ht = performance.now() + ms;
      put("tx", t);
      e2.classList.add("on");
      clearTimeout(X.hto);
      X.hto = setTimeout(() => {
        X.ht = 0;
        V.on = null;
        if (lv()) say();
      }, ms);
      return;
    }
    put("nm", t);
    const e = $(".zdt9,.dt3", lv());
    if (!e) return;
    e.classList.add("sn");
    clearTimeout(X.nmt);
    X.nmt = setTimeout(() => {
      const z = lv() && $(".zdt9,.dt3", lv());
      z && z.classList.remove("sn");
    }, ms);
  }
  function mode(id, dir) {
    if (!M.some((m) => m[0] === id) || id === "map" && Run.ind) return;
    if (nw7()) {
      if (!PG().some((m) => m[0] === id)) id = PG()[0][0];
    } else if (id === "say") return;
    if (id !== "map") S.tl9 = id;
    if (!nw7() && (id === "trk" || id === "num")) S.fp9 = id;
    const j = (k) => M.findIndex((m) => m[0] === k);
    dir = dir || Math.sign(j(id) - j(S.tm9));
    S.tm9 = id;
    save();
    const o = lv();
    if (o && !Run.cd) {
      build(dir);
      o.dataset.key = keyf();
      quietly();
    }
  }
  const step = (n) => {
    const L = PG(), i = L.findIndex((m) => m[0] === S.tm9) + n;
    if (L[i]) {
      mode(L[i][0], n);
      if (!nw7()) name(L[i][1], 1100);
      return true;
    }
  };
  function touch(o) {
    if (o._t9) return;
    o._t9 = 1;
    let g = null, h = null;
    const HH = { hero: "길게 눌러 변경", skip: "길게 눌러 넘기기" }, hend = (ok) => {
      if (!h) return;
      clearTimeout(h.t);
      h.b.classList.remove("hd");
      const z = h;
      h = null;
      if (ok) return;
      const k = z.b.dataset.h;
      if (HH[k]) return name(HH[k], 3e3);
      const s = z.b.parentElement.querySelector("small") || z.b.querySelector("span");
      if (s && nw7() && !s.offsetWidth) {
        const w = s.textContent;
        return name(/길게/.test(w) ? w : "길게 눌러 " + w, 1600);
      }
      if (s && !s._o) {
        s._o = s.innerHTML;
        s.innerHTML = "길게 누르기";
        s.classList.add("hi");
        setTimeout(() => {
          if (s.isConnected) s.innerHTML = s._o;
          s.classList.remove("hi");
          s._o = "";
        }, 1100);
      }
    }, HT = { pause: 0, lock: 400, unlock: 800, hero: 400, skip: 800 }, HA = { pause: () => A.rpause(), lock: () => A.rlock(), unlock: () => {
      Run.lock = false;
      live();
    }, hero: () => A.n9hero(), skip: () => A.n9skip() }, done = (k) => {
      buzz([30]);
      HA[k]();
    };
    o.addEventListener("pointerdown", (e) => {
      const was = o.classList.contains("zhid");
      quietly();
      if (e.button) return;
      if (g && g.mp && e.pointerId !== g.id && e.target.closest(".zmp9") && !g.p2) {
        const R1 = el("map").getBoundingClientRect();
        g.p2 = { id: e.pointerId, x: e.clientX, y: e.clientY };
        g.p1 = { x: g.lx || g.x, y: g.ly || g.y };
        g.pk = MP.k;
        g.R = R1;
        g.pn = 1;
        MP.free = 1;
        MP.drag = 1;
        MP.all = 0;
        g.d0 = Math.hypot(g.p2.x - g.p1.x, g.p2.y - g.p1.y) || 1;
        return;
      }
      if (was && !e.target.closest(".zmc9,.zmw9")) {
        X.sw = performance.now() + 400;
        return;
      }
      const b = e.target.closest("[data-h]"), k = b && b.dataset.h, st = k === "hero" || k === "skip";
      if (b && !(st && Run.lock)) {
        if (k === "pause") {
          // 손이 닿는 순간 멈춘다. 그 손을 떼거나 곧바로 또 누른 것은 재개로 세지 않는다
          const no = (z) => {
            z.stopPropagation();
            z.preventDefault();
          }, off = () => {
            removeEventListener("pointerup", off, true);
            removeEventListener("pointercancel", off, true);
            setTimeout(() => removeEventListener("click", no, true), 500);
          };
          addEventListener("click", no, true);
          addEventListener("pointerup", off, true);
          addEventListener("pointercancel", off, true);
          Run.ea = 0;
          return done(k);
        }
        h = { b, x: e.clientX, y: e.clientY, st };
        b.style.setProperty("--hd", HT[k] + "ms");
        void b.offsetWidth;
        b.classList.add("hd");
        h.t = setTimeout(() => {
          hend(1);
          g = null;
          if (!document.querySelector("#app.wide")) {
            const no = (z) => {
              z.stopPropagation();
              z.preventDefault();
            }, off = () => {
              removeEventListener("pointerup", off, true);
              removeEventListener("pointercancel", off, true);
              setTimeout(() => removeEventListener("click", no, true), 120);
            };
            addEventListener("click", no, true);
            addEventListener("pointerup", off, true);
            addEventListener("pointercancel", off, true);
          }
          done(k);
        }, HT[k]);
        if (!st && !nw7()) return;
      }
      if (Run.lock || Run.cd > 0 || e.target.closest(nw7() ? ".zmc9,.zmw9" : ".ztp9,.zco9,.zct9,.zmc9,.zmw9")) return;
      const R0 = o.getBoundingClientRect(), eg = nw7() && S.tm9 === "map" && (e.clientX - R0.left < 32 || R0.right - e.clientX < 32), mp = !eg && e.target.closest(".zmp9");
      if (!mp && !eg && (e.clientX - R0.left < 24 || R0.right - e.clientX < 24)) return;
      g = { x: e.clientX, y: e.clientY, mp: mp && MP && MP.g ? [MP.x, MP.y] : null, t: performance.now(), on: 0, id: e.pointerId };
    });
    o.addEventListener("pointermove", (e) => {
      if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > (h.st ? 12 : 26)) hend(h.st || nw7() ? 1 : 0);
      if (g && g.p2) {
        const w = e.pointerId === g.p2.id ? g.p2 : e.pointerId === g.id ? g.p1 : null;
        if (!w) return;
        w.x = e.clientX;
        w.y = e.clientY;
        mzoom(g.pk * Math.hypot(g.p2.x - g.p1.x, g.p2.y - g.p1.y) / g.d0, (g.p1.x + g.p2.x) / 2 - g.R.left, (g.p1.y + g.p2.y) / 2 - g.R.top);
        return;
      }
      if (!g || g.id !== e.pointerId) return;
      g.lx = e.clientX;
      g.ly = e.clientY;
      const z = o.getBoundingClientRect().width / o.offsetWidth || 1, x = (e.clientX - g.x) / z, y = (e.clientY - g.y) / z;
      if (g.mp) {
        if (!g.on && Math.hypot(x, y) < 8) return;
        g.on = 1;
        MP.drag = 1;
        MP.free = 1;
        MP.all = 0;
        mpos(g.mp[0] + x, g.mp[1] + y);
        return;
      }
      if (!g.on) {
        if (Math.abs(x) < 12 || Math.abs(x) < Math.abs(y) * 1.2) return;
        g.on = 1;
        try {
          o.setPointerCapture(e.pointerId);
        } catch {
        }
      }
      g.dx = x;
      const s = $(".zsg9", o);
      if (s && S.tm9 !== "map") {
        s.style.transform = `translateX(${x * 0.7}px)`;
        s.style.opacity = Math.max(0.3, 1 - Math.abs(x) / 420);
      }
    });
    const up = (e) => {
      hend(0);
      if (!g) return;
      const q = g;
      g = null;
      if (q.mp) {
        if (MP) {
          MP.drag = 0;
          if (q.on || q.pn) {
            mfol();
            clearTimeout(X.mt);
            X.mt = setTimeout(nw7() ? mret : mhome, 12e3);
          }
        }
        return;
      }
      if (!q.on) return;
      X.sw = performance.now();
      const s = $(".zsg9", o), x = q.dx || 0;
      if (e.type === "pointerup" && Math.abs(x) > 60 && step(x < 0 ? 1 : -1)) return;
      if (s) {
        s.style.transition = "transform .18s,opacity .18s";
        s.style.transform = "";
        s.style.opacity = "";
        setTimeout(() => s.style.transition = "", 200);
      }
    };
    o.addEventListener("pointerup", up);
    o.addEventListener("pointercancel", up);
    o.addEventListener("contextmenu", (e) => e.preventDefault());
    o.addEventListener("click", (e) => {
      if (X.sw && performance.now() - X.sw < 350 || Run.lock) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
    o.addEventListener("keydown", (e) => {
      const b = e.target.closest("[data-h]");
      if (b && (e.key === "Enter" || e.key === " ") && !e.repeat) {
        e.preventDefault();
        done(b.dataset.h);
      } else if (!Run.lock && !Run.cd && (e.key === "ArrowRight" || e.key === "ArrowLeft")) step(e.key === "ArrowRight" ? 1 : -1);
    });
  }
  A.rpause = () => {
    if (Run.lock) return;
    if (Run.p && !Run.cd) return;
    Run.p = true;
    Run.st = 0;
    Snd.stop();
    PD = 0;
    cad.stop();
    live();
  };
  const bk = () => {
    if (Run.lock) return name("잠금", 900);
    if (Run.cd > 0) {
      Run.quiet();
      QU.on = 0;
      delete cur().stay;
      stack.pop();
      paint("");
      return;
    }
    leave();
  };
  A.rres = () => {
    closeSheet();
    Run.p = false;
    live();
    cad.sync();
  };
  A.rlock = () => {
    Run.lock = true;
    closeSheet();
    live();
  };
  A.rmap = () => mode(S.tm9 === "map" ? S.tl9 || "trk" : "map");
  A.rcoach = () => A.n9re();
  A.rfast = () => {
    Run.sp = Run.sp > 1 ? 1 : 20;
    live();
  };
  A.n9st = (n) => {
    n = +n;
    if (Run.lock || Run.cd > 0) return;
    const d = now(), L = d.PL, q = d.qi + n, J = X.j3 = X.j3 || [], t = J.at(-1);
    if (t && t.n === -n && t.q === d.qi && d.e - t.e < 10) {
      J.pop();
      Run.sg = t.sg;
      Run.T = t.T;
    } else {
      if (!L[q]) return;
      J.push({ n, q, e: d.e, sg: Run.sg, T: Run.T });
      if (J.length > 20) J.shift();
      const D = Run.sg.slice(0, d.i).map((z, j) => z.q3 === void 0 ? { ...z, q3: j } : z), w = (d.se - 1e-4) / 60;
      if (d.se >= 1) D.push({ ...d.s, q3: d.qi, m9: d.s.m9 || d.s.m, m: w, dn: 1, ...d.s.km ? { km: d.s.km * w / d.s.m } : {} });
      else if (D.length && w > 0) D.push({ ...D.pop() }), D.at(-1).m += w;
      Run.sg = [...D, ...L.slice(q).map(({ m9, dn, ...z }, j) => ({ ...z, m: m9 || z.m, q3: q + j }))];
      Run.T = Run.sg.reduce((x, z) => x + z.m, 0) * 60;
    }
    X.p3.s = Run.sg;
    X.i = -1;
    X.nf = 1;
    live();
  };
  A.n9skip = () => {
    const d = now();
    if (!d.nx || Run.lock) return;
    const u = X.un = { o: Run.o, sg: Run.sg, T: Run.T };
    clearTimeout(X.ut);
    X.ut = setTimeout(() => {
      if (X.un === u) {
        X.un = null;
        live();
      }
    }, 5e3);
    Run.sg = Run.sg.map((z, j) => j === d.i ? { ...z, m9: z.m9 || z.m, m: Math.max(0.02, z.m - d.lf / 60), dn: 1 } : z);
    Run.T = Run.sg.reduce((x, z) => x + z.m, 0) * 60;
    live();
  };
  A.n9undo = () => {
    const u = X.un;
    clearTimeout(X.ut);
    X.un = null;
    if (u && u.o === Run.o) {
      Run.sg = u.sg;
      Run.T = u.T;
      X.i = void 0;
    }
    build();
    live();
  };
  A.n9hero = () => {
    if (Run.ind && nw7()) return;
    const L = ["left", "pace", "km"];
    S.hr9 = L[(L.indexOf(S.hr9) + 1) % 3];
    save();
    tick();
  };
  A.n9mode = (k) => mode(k === "map" ? "map" : nw7() ? "trk" : S.tm9 === "map" ? S.tl9 || "trk" : S.tm9);
  A.n9me = mhome;
  A.n9go = () => {
    Run.cd = 0;
    speak();
    live();
  };
  A.n9re = () => {
    if (!CO.raw) return speak();
    if (nw7() && X.lr && X.lr[0] === CO.raw) {
      line(CO.raw);
      if (X.lr[1] && !CO.off) Snd.play(X.lr[1], () => {
        Run.lt = 0;
        tick();
      });
      return tick();
    }
    const k = Run.line && vsay(Run.line);
    line(k && k[1] === CO.raw ? k[1] : CO.raw);
    if (k && k[1] === CO.raw) Snd.play(k[0], () => {
      Run.lt = 0;
      tick();
    });
    tick();
  };
  A.n9mute = () => {
    if (CO.off) CO.off = 0;
    else {
      CO.off = 1;
      Snd.stop();
    }
    cad.vol();
    live();
  };
  A.n9ten = () => {
    CO.off = Date.now() + 6e5;
    live();
  };
  const leave = () => {
    Run.away = { nl: Run.nl, o: Run.o, e: Run.e, km: Run.km, _sp: Run._sp, _so: Run._so, c: cur() };
    if (N5.ph()) {
      NAV.L = [];
      tab = "today";
      stack = [{ n: "today", p: {} }];
    } else stack.pop();
    paint("");
  };
  A.n9out = () => leave();
  A.n9pz = () => {
    const w = Run.away;
    if (!w) return;
    if (!Run.p) return A.n9back();
    closeSheet();
    stack.push(w.c);
    paint("up");
  };
  A.n9back = () => {
    const w = Run.away;
    if (!w) return;
    closeSheet();
    Run.p = false;
    stack.push(w.c);
    paint("up");
  };
  function keep(w) {
    if (w.e < 60) return;
    const z = { nl: Run.nl, o: Run.o, e: Run.e, km: Run.km, _sp: Run._sp, _so: Run._so };
    Object.assign(Run, { nl: 0 }, w);
    const y = dlog("run", w.o.n, Math.max(1, Math.round(w.e / 60)), w.o.u);
    y.dk = +w.km.toFixed(2);
    Plan.save();
    rlog();
    Object.assign(Run, z);
    setTimeout(() => toast(`앞 달리기 ${w.km < 0.05 ? Math.round(w.e / 60) + "분" : w.km.toFixed(2) + "km"} 저장`), 60);
  }
  {
    const f = paint;
    paint = function(...x) {
      window.AW294 && AW294.pre();
      f(...x);
      if (Run.away && cur().n === "player" && !Run.p) {
        Run.p = true;
        Snd.stop();
        cad.stop();
      }
      pill();
    };
  }
  function pill() {
    if (window.AW294 && AW294.nar()) return AW294.draw();
    let e = $("#aw9");
    const w = Run.away;
    if (!w || cur().full) {
      e && e.remove();
      $("#app").classList.remove("awy9");
      return;
    }
    if (!e) {
      e = document.createElement("button");
      e.id = "aw9";
      e.dataset.a = "n9back";
      e.innerHTML = `<span data-a="n9pz"><small></small><b class="n"></b><b class="n"></b></span><b></b>`;
      $("#app").append(e);
      $("#app").classList.add("awy9");
    }
    const c = $("#bar").className === "off" ? $("#app>.fix") ? "fx" : "lo" : "", T = [Run.p ? "일시정지" : "달리는 중", mmss(Math.floor(w.e)), Run.nl ? "" : w.km.toFixed(2) + "km"];
    if (e.className !== c) e.className = c;
    [...e.firstChild.children].forEach((x, i) => {
      if (x.textContent !== T[i]) x.textContent = T[i];
    });
    const h = Run.p ? ic("play", 18, 1) + "러닝 재개" : "돌아가기";
    if (e._h !== h) {
      e._h = h;
      e.lastChild.innerHTML = h;
    }
  }
  function still(v) {
    if (!Run.sg || Run.cd > 0 || Run.p || !!Run.st === !!v || v && (!S.as9 || Run.ind || now().rest)) return;
    Run.st = v ? 1 : 0;
    if (v) Snd.stop();
    live();
    cad.sync();
  }
  const th9 = (id, c = col()) => id === "say" ? `<svg class="zi9 c9-${c}" viewBox="0 0 72 104" aria-hidden="true"><rect width="72" height="104" rx="11" fill="var(--nb1)"/><path d="M14 34h30" stroke="var(--nis)" opacity=".5" stroke-width="5" stroke-linecap="round"/><path d="M14 50h44" stroke="var(--ni)" stroke-width="8" stroke-linecap="round"/><path d="M14 66h36M14 80h26" stroke="var(--nis)" opacity=".5" stroke-width="5" stroke-linecap="round"/></svg>` : `<svg class="zi9 c9-${c}" viewBox="0 0 72 104" aria-hidden="true"><defs><linearGradient id="zg9${id}${c}" x2="0" y2="1"><stop stop-color="var(--nb0)"/><stop offset="1" stop-color="var(--nb1)"/></linearGradient></defs><rect width="72" height="104" rx="11" fill="${id === "num" ? "#000" : id === "col" ? "var(--zr)" : `url(#zg9${id}${c})`}"/>${{ trk: `<rect x="11" y="13" width="50" height="29" rx="14.500" fill="none" stroke="var(--zg)" stroke-width="6"/><path d="M30 13h16.500a14.500 14.500 0 0 1 12 6.500" fill="none" stroke="var(--zr)" stroke-width="9"/><text x="36" y="73" font-size="30">4:36</text><path d="M14 83h16M42 83h16" stroke="var(--nis)" stroke-width="4" stroke-linecap="round"/>`, num: `<text x="36" y="63" font-size="35" class="${c === "peach" ? "w" : ""}">4:36</text>`, col: `<rect width="72" height="104" rx="11" fill="var(--nb0)" opacity=".45"/><rect x="2.500" y="2.500" width="67" height="99" rx="9" fill="none" stroke="var(--zg)" stroke-width="4"/><text x="36" y="58" font-size="29">5'32"</text><rect x="21" y="68" width="30" height="10" rx="5" fill="var(--zg)"/>`, ring: `<circle cx="36" cy="43" r="25" fill="none" stroke="var(--ni)" stroke-width="6" opacity=".2"/><path d="M36 18a25 25 0 1 1-25 25" fill="none" stroke="var(--zr)" stroke-width="6" stroke-linecap="round"/><text x="35" y="52" font-size="25">46</text><rect x="11" y="78" width="50" height="13" rx="6" fill="var(--zb)"/>`, four: `<text x="36" y="50" font-size="31">3.40</text>${[18, 36, 54].map((x) => `<path d="M${x - 5} 68h10" stroke="var(--nis)" stroke-width="3" stroke-linecap="round"/><path d="M${x - 6} 79h12" stroke="var(--ni)" stroke-width="5" stroke-linecap="round"/>`).join("")}`, lap: `<text x="36" y="40" font-size="27">5:46</text>${[54, 68, 82].map((y, i) => `<path d="M12 ${y}h${[14, 14, 14][i]}" stroke="var(--nis)" stroke-width="4" stroke-linecap="round"/><path d="M38 ${y}h22" stroke="var(--ni)" stroke-width="5" stroke-linecap="round"/>`).join("")}`, map: `<clipPath id="k9${c}"><rect width="72" height="104" rx="11"/></clipPath><g clip-path="url(#k9${c})">${window.MP10 && MP10.on() ? MP10.th : '<image href="img/map14.webp" x="-128" y="-172" width="260" height="338"/>'}<path d="M8 34c14 6 20 20 40 28" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M8 34c14 6 20 20 40 28" fill="none" stroke="#ff4a34" stroke-width="3.500" stroke-linecap="round"/><circle cx="48" cy="62" r="4.500" fill="#ff4a34" stroke="#fff" stroke-width="2"/><rect y="78" width="72" height="26" fill="var(--nb1)"/><text x="36" y="97" font-size="17">3.40</text></g>` }[id]}</svg>`;
  const modes = M.map(([id, n]) => ({ id, get n() {
    return nw7() && N3[id] || n;
  }, get svg() {
    return th9(id);
  } })), colors = C.map(([id, n]) => ({ id, n, get svg() {
    return th9("trk", id);
  } }));
  function sheet9(k) {
    if (k === "snd") {
      const on = !CO.off;
      return sheet(`<div class="p zq9 sn3"><button class="row cdr" role="switch" aria-checked="${on}" ${a("n9s3", "m")}><h2 class="f1">코치 소리</h2><span class="sw ${on ? "on" : ""}" aria-hidden="true"></span></button><div class="b3"><button ${a("n9s3", "r")}>${ic("n9re", 22)}다시 듣기</button><button class="${CO.off > 1 ? "on" : ""}" aria-pressed="${CO.off > 1}" ${a("n9s3", "t")}>${ic("n9tm", 22)}10분만 끄기</button></div><button class="row mt3" ${a("n9cad")}><b class="f1">메트로놈</b><span>${S.cd9.on ? cn() : "끔"}</span>${ic("right", 20)}</button></div>`);
    }
    const pk5 = () => {
      const c0 = col() === "peach" ? "pc5" : col();
      return `<div class="vf500">${F5.map(([id, n]) => `<button class="${id === lk5() ? "on" : ""}" aria-pressed="${id === lk5()}" ${a("n9f5", id)}>${th5(id, c0)}<b>${n}</b></button>`).join("")}</div><div class="vc500">${C5.map(([id, n]) => `<button class="${id === c0 ? "on" : ""}" aria-pressed="${id === c0}" ${a("n9c5", id)}><i class="c9-${id}"><u></u></i><b>${n}</b></button>`).join("")}</div>`;
    };
    if (k === "v5") return sheet(`<div class="p zq9 v5s"><h2>타이머 모양</h2>${pk5()}</div>`);
    if (k === "mode" && nw7()) return sheet(`<div class="p zq9 od3 v5s"><h2>타이머 모양</h2>${pk5()}<h2>러닝 화면</h2>${sc3().map((x, i) => [...x, i]).filter((x) => x[0] !== "map" || !nom9()).map(([id, on, i], n) => `<div class="row"><button class="f1" role="switch" aria-checked="${!!on}" ${a("n9o3", "s", i)}>${th9(id)}<b>${N3[id]}</b><span class="sw ${on ? "on" : ""}" aria-hidden="true"></span></button><button class="up" ${n ? "" : 'aria-disabled="true"'} aria-label="${N3[id]} 위로" ${a("n9o3", "u", i)}>${ic("up3", 22)}</button></div>`).join("")}</div>`);
    if (k === "cad") {
      const c = S.cd9;
      sheet(`<div class="p zq9">${nw7() ? `<button class="row cdr" role="switch" aria-checked="${!!c.on}" ${a("n9c", "on")}><h2 class="f1">메트로놈</h2><span class="sw ${c.on ? "on" : ""}" aria-hidden="true"></span></button>` : `<div class="row"><h2 class="f1">케이던스</h2>${sw(c.on, "n9c", "on")}</div>`}${lv() ? "" : `<div class="zg9 zg2">${[[0, "달리기"], [1, "걷기"]].map(([k2, n]) => `<button class="${!!X.cw === !!k2 ? "on" : ""}" ${a("n9c", "w", k2)}>${n}</button>`).join("")}</div>`}<div class="zcv9"><button class="ib" aria-label="느리게" ${a("n9c", "v", -1)}>${ic("minus", 26)}</button><b class="n">${cn()}</b><button class="ib" aria-label="빠르게" ${a("n9c", "v", 1)}>${ic("plus", 26)}</button></div><div class="zg9 g4">${(cv() === "w" ? cad.walk : cad.vals).map((v) => `<button class="${v === cn() ? "on" : ""}" ${a("n9c", "V", v)}><b class="n">${v}</b></button>`).join("")}</div><div class="zg9 g4">${cad.sounds.map(([s, n]) => `<button class="${s === c.s ? "on" : ""}" ${a("n9c", "s", s)}>${n}</button>`).join("")}</div></div>`);
    } else sheet(`<div class="p zq9"><h2>화면</h2><div class="zmo9">${modes.filter((m) => m.id === "trk" || m.id === "num" || (nw7() ? PG().some((p) => p[0] === m.id) : m.id !== "say" && (m.id !== "map" || !Run.ind))).map((m) => `<button class="${m.id === S.tm9 ? "on" : ""}" aria-pressed="${m.id === S.tm9}" ${a("n9p", m.id)}>${m.svg}<b>${m.n}</b></button>`).join("")}</div><h2>색</h2><div class="zco5">${[{ id: "", n: "앱과 같이", svg: th9("trk", TT[S.th]) }, ...colors].map((m) => `<button class="${m.id === S.tc9 ? "on" : ""}" aria-pressed="${m.id === S.tc9}" ${a("n9k", m.id)}>${m.svg}<b>${m.n}</b></button>`).join("")}</div></div>`);
  }
  const save9 = () => {
    save();
    if (lv()) {
      live();
      cad.sync();
    }
  };
  const th5 = (id, c) => `<svg class="zi9 c9-${c}" viewBox="0 0 60 88" aria-hidden="true"><rect width="60" height="88" rx="10" fill="${id === "num" ? "#000" : id === "col" ? "#8f2a1c" : "var(--nb0)"}"/>${{
    trk: '<rect x="9" y="13" width="42" height="24" rx="12" fill="none" stroke="var(--zg)" stroke-width="5"/><path d="M25 13h14a12 12 0 0 1 10 6" fill="none" stroke="var(--zr)" stroke-width="8"/><text x="29" y="66" font-size="27">4:36</text>',
    ring: '<circle cx="30" cy="40" r="22" fill="none" stroke="var(--ni)" stroke-width="5" opacity=".2"/><path d="M30 18a22 22 0 1 1-22 22" fill="none" stroke="var(--zb)" stroke-width="5" stroke-linecap="round"/><text x="29" y="47" font-size="20">4:36</text>',
    col: '<rect x="13" y="14" width="34" height="18" rx="9" fill="none" stroke="#fff" stroke-width="4" opacity=".55"/><text x="29" y="64" font-size="30" style="fill:#fff">4:36</text>',
    num: '<text x="29" y="52" font-size="32" style="fill:#fff">4:36</text><path d="M9 68h16" stroke="var(--zg)" stroke-width="4"/><path d="M28 68h10" stroke="var(--zr)" stroke-width="4"/><path d="M41 68h10" stroke="var(--zb)" stroke-width="4"/>',
    four: '<path d="M30 16v58M8 45h44" stroke="var(--ni)" stroke-width="1.500" opacity=".35"/><text x="17" y="36" font-size="14">4:36</text><text x="43" y="36" font-size="14">2.8</text><text x="17" y="66" font-size="14">5:32</text><text x="43" y="66" font-size="14">6:01</text>'
  }[id]}</svg>`;
  A.n9v5 = () => sheet9("v5");
  const set5 = (k, v) => {
    const y = document.querySelector(".od3") ? "mode" : "v5";
    S[k] = v;
    save9();
    if (lv() && !(Run.cd > 0)) {
      build();
      lv().dataset.key = keyf();
    }
    sheet9(y);
  };
  A.n9f5 = (v) => set5("tf5", v);
  A.n9c5 = (v) => set5("tc5", v);
  A.n9pick = () => sheet9("mode");
  A.n9cad = () => sheet9("cad");
  A.n9p = (id) => {
    closeSheet();
    mode(id);
  };
  A.n9k = (id) => {
    S.tc9 = id || "";
    save9();
    const y = $(".zco5")?.scrollLeft || 0;
    sheet9("mode");
    if ($(".zco5")) $(".zco5").scrollLeft = y;
  };
  A.n9c = (k, v) => {
    const c = S.cd9;
    if (k === "w") {
      X.cw = +v;
      cad.pv = 0;
      cad.stop();
      return sheet9("cad");
    }
    if (k === "on") c.on = c.on ? 0 : 1;
    else {
      if (k === "v") c[cv()] = Math.max(cad.min, Math.min(cad.max, cn() + +v));
      if (k === "V") c[cv()] = +v;
      if (k === "s") c.s = v;
      c.on = 1;
    }
    save9();
    if (c.on) {
      if (!lv() || phase() !== "rn" || now().rest && !allw()) cad.play();
    } else {
      cad.pv = 0;
      cad.stop();
    }
    sheet9("cad");
  };
  A.n9l = (k) => {
    closeSheet();
    Run.p = false;
    if (k === "f") {
      Run.sp = Run.sp > 1 ? 1 : 20;
      live();
    } else if (k === "n") {
      X.nt = !night();
      live();
    } else if (k === "g") {
      gps(false);
      setTimeout(() => gps(true), 5e3);
    } else {
      live();
      still(true);
      setTimeout(() => still(false), 5e3);
    }
  };
  function gps(v) {
    Run.gl = v ? 0 : 1;
    live();
  }
  A.pt7 = (v) => {
    v = +v;
    if (v) Run.o.tg7 = [v - 10, v + 10];
    else delete Run.o.tg7;
    X.sm = null;
    X.n7 = null;
    X.p7 = null;
    X.l7 = null;
    V = {};
    if ($(".sh")) closeSheet();
    build();
  };
  addEventListener("click", (e) => {
    const o = lv();
    if (!o || !nw7() || !Run.o || !(Run.o.free || Run.o.g) || Run.lock || Run.ind || !e.target.closest) return;
    const c = e.target.closest(".zr9>*,.zfc9>*,.zmp9>*,.nr3>*"), b = c && c.querySelector('[data-pc="1"]');
    if (!b) return;
    const t = Run.o.tg7 ? avg2(Run.o.tg7) : 0;
    sheet(`<div class="p pt7"><h2 class="h2">페이스 목표</h2><div class="rg7g">${Array.from({ length: 19 }, (_, i) => 210 + i * 15).map((v) => `<button class="${t === v ? "on" : ""}" ${a("pt7", v)}>${ps(v)}</button>`).join("")}<button class="${t ? "" : "on"}" ${a("pt7", 0)}>없음</button></div></div>`);
  });
  const pv7 = (v, s, i) => {
    const h = trk7({ PL: [{ n: "이지런", k9: "e", c: "e", m: 45 }], qi: 0 }, "").replace(/<path data-k="fill"[^>]*d=""/, `<path d="${pth(0, 0.57, 61)}"`).replace('<g data-k="dot">', `<g transform="translate(${pt(0.57, 61).map((z) => z.toFixed(1)).join(" ")})">`);
    const M2 = S.tm9, g = M2 === "map" ? '<svg viewBox="0 0 310 110" aria-hidden="true"><path d="M20 84C70 40 96 98 144 62S226 12 290 30" stroke="var(--ntk)"/><path d="M20 84C70 40 96 98 144 62" stroke="var(--zg)"/><circle cx="144" cy="62" r="9" fill="#fff" stroke="#0008" stroke-width="2"/></svg>' : M2 === "lap" ? `<table>${[["2km", 368], ["3km", 371], ["4km", 374]].map(([k, x]) => `<tr><td>${k}</td><td>${ps(x)}</td></tr>`).join("")}</table>` : M2 === "say" ? "<strong>어깨에 힘 빼고</strong>" : "";
    return `<div class="zn9 c9-${col()} m-trk p-rn z-eg">${g ? `<div class="q76g">${g}</div>` : h + "<small>달린 시간</small>"}<b>${v}</b><span>${s}</span>${i}</div>`;
  };
  return { pv7, nm47: () => PG()[0]?.[1] || "타이머", kt: (L) => {
    KT.o = Run.o;
    KT.L = L && L.length ? L : [[0, 0]];
  }, ktl: () => KT.L.slice(-400), modes, colors, al: () => X.n7, pin: () => X.n7 && X.n7.o === Run.o ? X.n7.A.pct() : null, sim: () => {
    X.sm = { o: Run.o, d: {}, now: 1 };
  }, cad, save: save9, sheet: sheet9, mode, say: sayx, still, gps, X, now, palette: col };
})();
{
  const s0 = sheet, jo = (n) => n + ((n.charCodeAt(n.length - 1) - 44032) % 28 > 0 ? "을" : "를");
  sheet = function(h, m) {
    if (typeof h === "string" && h.includes("p9-as")) h = h.replace(/>([^<>]*?) (\d+분)을 이걸로 할까요<\/h2>/, (_, n, d) => {
      const w = /^(오늘 할|.요일에 못 한) /.exec(n), p = w ? w[1] + " " : "", k = w ? n.slice(p.length) : n;
      return `>${p}${/(게|히|래)$/.test(k) ? k + " " + d + "을" : jo(k)} 완료로 저장할까요</h2>`;
    });
    return s0(h, m);
  };
}
{
  const f = R.rdone;
  R.rdone = (x) => {
    const h = f(x);
    return Run.e < 60 || Run.km < 0.1 ? h.replace(/(<span class="s14 mut b">1km<\/span><div class="n"[^>]*>)[^<]*/, "$1-") : h;
  };
}
