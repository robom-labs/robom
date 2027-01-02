(() => {
  const wd = () => !!document.querySelector("#app.wide"), app = document.querySelector("#app"), vw = document.querySelector("#view");
  const sky = () => {
    const k = vw.querySelector(":scope>.wk5");
    if (!k || wd()) return;
    const s = k.querySelector(":scope>.k5s");
    if (!s || getComputedStyle(k).overflowY !== "auto") return;
    if (k.scrollHeight <= k.clientHeight + 2) return;
    let c = k.querySelector(":scope>.sa9c");
    if (!c) {
      c = document.createElement("i");
      c.className = "sa9c";
      c.setAttribute("aria-hidden", "true");
      const u = document.createElement("u");
      u.append(s.cloneNode(true));
      c.append(u);
      s.after(c);
    }
    let b = 0;
    const H = [...k.children].filter((e) => e !== s && e !== c && !e.classList.contains("k5top") && getComputedStyle(e).position === "sticky" && getComputedStyle(e).bottom === "auto");
    for (const e of H) {
      e.style.setProperty("position", "static", "important");
      const t = e.offsetTop;
      e.style.removeProperty("position");
      e.style.setProperty("top", t + "px", "important");
      b = Math.max(b, t + e.offsetHeight);
    }
    c.style.setProperty("--h", b + 12 + "px");
    c.style.setProperty("--k", s.offsetHeight + "px");
  };
  let q = 0;
  const skq = () => {
    if (q) return;
    q = 1;
    requestAnimationFrame(() => {
      q = 0;
      sky();
    });
  };
  new MutationObserver(skq).observe(vw, { childList: true });
  addEventListener("resize", skq);
  skq();
  const D = () => {
    const z = S.mt5 || (S.mt5 = {});
    return z.dr || (z.dr = {});
  }, fk = (x) => [x.w, x.p, x.km || "", (x.x || "").slice(0, 24)].join("|"), qs = (s) => document.querySelector(s);
  let ts = 0;
  const keep = (k, v) => {
    const d = D();
    if (v && v.trim()) d[k] = v;
    else delete d[k];
    clearTimeout(ts);
    ts = setTimeout(save, 250);
  };
  let CM = null;
  document.addEventListener("input", (e) => {
    if (wd()) return;
    const i = e.target.id, v = e.target.value;
    if (i === "mi" && cur().n === "room") keep("mi:" + cur().p.id, v);
    else if (i === "ci" && CM) keep("ci:" + CM, v);
    else if (i === "pot" && PO.k && !/^(txt|ask)$/.test(PO.k)) keep("po:" + PO.k, v);
  });
  addEventListener("pagehide", () => {
    clearTimeout(ts);
    save();
  });
  {
    const o = Mn.room;
    Mn.room = (v, p2, ...q2) => {
      const r = o && o(v, p2, ...q2), i = qs("#mi"), d = !wd() && D()["mi:" + p2.id];
      if (i && d && !i.value) i.value = d;
      return r;
    };
    const s = A.snd;
    A.snd = (id, ...q2) => {
      const i = qs("#mi"), t = i && i.value.trim();
      if (t && !wd()) {
        delete D()["mi:" + id];
        save();
      }
      return s(id, ...q2);
    };
    const c = A.cm;
    A.cm = (i, ...q2) => {
      const r = c(i, ...q2), x = FD[+i], e = qs("#ci");
      if (!wd() && x) {
        CM = fk(x);
        const d = D()["ci:" + CM];
        if (e && d && !e.value) e.value = d;
      }
      return r;
    };
    const y = A.cs2;
    A.cs2 = (i, ...q2) => {
      const e = qs("#ci"), t = e && e.value.trim();
      if (t && !wd() && CM) {
        delete D()["ci:" + CM];
        save();
      }
      return y(i, ...q2);
    };
    const p = A.post;
    A.post = (k, ...q2) => {
      const r = p(k, ...q2);
      k = k || "run";
      const d = !wd() && D()["po:" + k];
      if (d && !PO.t && !/^(txt|ask)$/.test(k)) {
        PO.t = d;
        re();
      }
      return r;
    };
    const g = A.pogo;
    A.pogo = (...q2) => {
      const k = PO.k, n = FD.length, r = g(...q2);
      if (FD.length > n) {
        delete D()["po:" + k];
        save();
      }
      return r;
    };
  }
  const nl0 = () => {
    Run.nl = 0;
  }, RK = "robom:ui:run:v1";
  let on = 0;
  const put = () => {
    if (wd()) return;
    const live = cur().n === "live" || Run.away;
    if (live && Run.o && Run.e >= 5 && !Run.cd) {
      on = 1;
      const { o, sg, T, kz, e, km, li, said, act, ln, line, nl, _sp, k5 } = Run, { _r, ...q2 } = o;
      try {
        localStorage.setItem(RK, JSON.stringify({ o: q2, sg, T, kz, e, km, li, said, act, ln, line, nl, _sp, k5, kt: N90.ktl(), at: Date.now() }));
      } catch {
      }
    } else if (on && !live) {
      on = 0;
      localStorage.removeItem(RK);
    }
    if (!live && Run.nl && cur().n !== "player") nl0();
  };
  setInterval(put, 2e3);
  addEventListener("pagehide", put);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) put();
  });
  const back = () => {
    let w;
    try {
      w = JSON.parse(localStorage.getItem(RK));
    } catch {
    }
    if (!w || !w.o || !w.sg || Run.away || cur().n === "live") return;
    const { kt, at, ...r } = w;
    Object.assign(Run, r, { cd: 0, p: true, sp: 1, lt: 0, map: false, lock: false, _so: null });
    N90.kt(kt);
    Run.away = { nl: r.nl, o: Run.o, e: r.e, km: r.km, _sp: r._sp, _so: null, c: { n: "live", p: {}, full: 1, stay: () => {
      A.rpause();
      return true;
    } } };
    on = 1;
    paint();
  };
  {
    const f = () => {
      if (!wd()) back();
    };
    document.readyState === "complete" ? setTimeout(f, 60) : addEventListener("load", () => setTimeout(f, 60));
  }
  // 헬스도 달리기처럼: 하다가 화면이 새로 열려도 하던 세트에서 멈춘 채로 이어진다. 오늘 것, 세 시간 안의 것만
  {
    const GK = "robom:ui:gym:v1";
    let g1 = 0;
    const gput = () => {
      const c = cur();
      if (c.n === "player" && !PL.wc && PL.key === c && PL.st[PL.i] && (PL.i || PL.sec || PL.dm.size || PL.el() >= 5)) {
        g1 = 1;
        try {
          localStorage.setItem(GK, JSON.stringify({ p: c.p, i: PL.st[PL.i].o ?? PL.i, ez: PL.ez, b: PL.el(), sec: PL.sec, dm: [...PL.dm], rn: [...PL.rn], a0: PL.a0, d: TODAY, at: Date.now() }));
        } catch {
        }
      } else if (g1 && c.n !== "player") {
        g1 = 0;
        localStorage.removeItem(GK);
      }
    };
    setInterval(gput, 2e3);
    addEventListener("pagehide", gput);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) gput();
    });
    const gback = () => {
      let w;
      try {
        w = JSON.parse(localStorage.getItem(GK));
      } catch {
      }
      if (!w || g1) return;
      if (w.w8 && w.d === TODAY && Date.now() - w.at <= 108e5 && wd() && window.WIDE && WIDE.X.n8fr) return WIDE.X.n8fr(w);
      if (!w.p || w.d !== TODAY || Date.now() - w.at > 108e5 || Run.away || ["live", "player"].includes(cur().n) || document.body.classList.contains("pcx")) return localStorage.removeItem(GK);
      const { at, ...p } = w.p;
      go("player", p, { full: 1, up: 1 });
      if (!PL.st[w.i]) return;
      // 쉬운 동작으로 바꾼 것도 그대로(571)
      if (w.ez && Object.keys(w.ez).length) PL.st = GS.ease(PL.st, Math.max(0, w.i - (PL.st[w.i].t === "work" ? 1 : 0)), PL.ez = w.ez);
      Object.assign(PL, { i: w.i, sec: w.sec || 0, dm: new Set(w.dm), rn: new Set(w.rn || PL.st.slice(0, w.i).filter((z) => z.t === "work").map((z) => z.r)), a0: w.a0 || 0, run: false, b: w.b || 0, said: 99, dr: "" });
      g1 = 1;
      A.plq();
    };
    const f = () => setTimeout(gback, 60);
    document.readyState === "complete" ? f() : addEventListener("load", f);
  }
  let loc = 1;
  const fp = document.featurePolicy;
  if (loc && !navigator.webdriver && navigator.permissions && (!fp || fp.allowsFeature("geolocation"))) navigator.permissions.query({ name: "geolocation" }).then((s) => {
    const f = () => {
      loc = s.state === "denied" ? 0 : 1;
    };
    f();
    s.onchange = f;
  }).catch(() => {
  });
  {
    const d = Object.getOwnPropertyDescriptor(Run, "ind");
    if (d && d.get) Object.defineProperty(Run, "ind", { configurable: true, get: () => Run.nl ? 1 : d.get(), set: d.set });
  }
  let G0 = null, tk = 0, ps = 0;
  Run.lq = (go, kp) => {
    if (wd() || ps) return false;
    if (kp && tk) return false;
    tk = 0;
    if (Run.nl) nl0();
    if (window.NOTRK9 && !Run.ind) {
      tk = 1;
      return false;
    }
    if (loc || Run.ind) return false;
    G0 = go;
    sheet(`<div class="p sa9l"><h2 class="h2">위치가 꺼져 있어요</h2><button class="k5go" ${a("sa9on")}>위치 켜기</button><button class="k5go gh" ${a("sa9no")}>위치 없이 시간만</button></div>`);
    return true;
  };
  Run.lx = (x) => {
    if (wd() || x.nl9) return x;
    if (!tk) {
      if (Run.nl) nl0();
      return x;
    }
    const g = x.g;
    if (g && g[1] > 0) {
      const m = Math.max(5, Math.round(g[1] * pc("e")[0] / 300) * 5);
      x = { ...x, g: [hsh(m), 0, m] };
    }
    Run.nl = 1;
    S.tm9 = S.fp9 || "trk";
    return { ...x, nl9: 1 };
  };
  {
    const run = () => {
      const g = G0;
      G0 = null;
      closeSheet();
      ps = 1;
      try {
        g && g();
      } finally {
        ps = 0;
      }
    };
    const o = Run.begin;
    Run.begin = function(x) {
      if (Run.lq(() => o.call(this, x))) return;
      return o.call(this, x);
    };
    A.sa9on = () => {
      const go_ = () => {
        loc = 1;
        run();
      };
      if (!navigator.geolocation) return go_();
      navigator.geolocation.getCurrentPosition(go_, (e) => {
        if (e.code === 1) toast("휴대폰 설정에서 위치를 켜 주세요");
        else go_();
      }, { timeout: 4e3 });
    };
    A.sa9no = () => {
      tk = 1;
      run();
    };
  }
  {
    const mn = (t) => {
      const L = String(t).split(":").map(Number);
      return Math.max(1, Math.round(L.length > 2 ? L[0] * 60 + L[1] + L[2] / 60 : (L[0] || 0) + (L[1] || 0) / 60));
    }, kc = (h) => h.replace(/(예상 칼로리<\/span><div class="n"[^>]*>)0</, "$1-<");
    const no9 = (h) => h.replace(/<div class="f1"><span[^>]*>(?:평균 페이스|예상 칼로리)<\/span><div class="n"[^>]*>[^<]*<\/div><\/div>/g, "");
    const f = R.rec;
    if (f) R.rec = (...z) => {
      const h = f(...z);
      return wd() ? h : h.replace(/(\{&quot;i&quot;:(\d+)\}(?:(?!<\/button>)[\s\S])*?<span class="n"[^>]*>)0(<\/span><b class="s13"> ?)km/g, (m, a2, i, b) => RC[i] && !RC[i][2] ? a2 + mn(RC[i][3]) + b + "분" : m);
    };
    const g = R.recd;
    if (g) R.recd = (q2, ...z) => {
      const h = g(q2, ...z), x = RC[(q2 || {}).i];
      // 거리를 못 잰 기록: 비는 칸(페이스, 칼로리)은 뺀다
      return wd() || !x || x[2] ? h : no9(h.replace(/(<span class="n" style="font-size:92px[^>]*>)0(<\/span><b[^>]*>)km/, (m, a2, b) => a2 + mn(x[3]) + b + "분"));
    };
    const d = R.rdone;
    R.rdone = (...z) => {
      const h = d(...z);
      return wd() || !(Run.nl || Run.o && Run.o.nl9) || Run.km >= 0.05 ? h : kc(h.replace(/>0\.00(<\/span><b[^>]*> ?)km/, (m, b) => ">" + (Run.e < 60 ? Math.floor(Run.e) + b + "초" : Math.round(Run.e / 60) + b + "분")));
    };
  }
  let bad = 0;
  {
    const l = M9.load;
    M9.load = (...q2) => {
      const r = l(...q2);
      r.then(() => {
        if (bad) {
          bad = 0;
          net();
        }
      }, () => {
        bad = 1;
        net();
      });
      return r;
    };
  }
  const net = () => {
    const m = qs("#mx"), f = !wd() && m && cur().n === "find" && FT.t === "race" && !M9.bs && (bad || navigator.onLine === false);
    let e = qs(".sa9n");
    if (!f) {
      e && e.remove();
      return;
    }
    if (e && e.parentNode === m) return;
    e && e.remove();
    e = document.createElement("div");
    e.className = "sa9n";
    e.innerHTML = net0(a("sa9re"));
    m.append(e);
  };
  A.sa9re = () => {
    M9.load().then(() => {
      net();
      if (cur().n === "find") re();
    }).catch(() => {
      const e = qs(".sa9n button");
      if (e) {
        e.disabled = true;
        setTimeout(() => {
          e.disabled = false;
        }, 600);
      }
    });
  };
  new MutationObserver(() => requestAnimationFrame(net)).observe(vw, { childList: true, subtree: false });
  for (const t of ["online", "offline"]) addEventListener(t, () => {
    if (t === "online" && bad && qs(".sa9n")) A.sa9re();
    else net();
  });
  document.addEventListener("click", () => setTimeout(net, 60));
  addEventListener("unhandledrejection", (e) => {
    if (e.reason instanceof TypeError && /fetch|load failed/i.test(e.reason.message)) e.preventDefault();
  });
})();
