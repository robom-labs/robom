(() => {
  const wide = () => !!document.querySelector("#app.wide"), X = () => window.MX9, E = (i) => document.getElementById(i), Q = () => X().Q[FT.t === "race" ? "race" : "course"];
  const lst = (k) => {
    const s = X() && X().Q[k];
    if (!s) return;
    s.sel = null;
    s.only = null;
    s.s = k === "race" && s.l218 === 3 ? 3 : 1;
    s.l218 = s.s;
  };
  const both = () => {
    const r = X() && X().Q.race;
    if (r) r.l218 = 1;
    lst("race");
    lst("course");
  };
  {
    const o = A.tab;
    A.tab = (t) => {
      if (!wide() && t === "find") {
        const q = X() && Q(), e = cur().n === "find" && q && q.s === 1 && E("r5p") && E("r5p").querySelector(".r5s");
        if (e) {
          mo = null;
          dy = null;
          jump = null;
          RC5.kick();
          const z = E("r5p").querySelector(".r5s");
          if (z) z.scrollTop = 0;
          return;
        }
        both();
      }
      return o(t);
    };
  }
  {
    const o = A.torace;
    if (o) A.torace = (...z) => {
      if (!wide()) both();
      return o(...z);
    };
  }
  {
    const o = A.r7t;
    if (o) A.r7t = (...z) => {
      if (!wide()) both();
      return o(...z);
    };
  }
  {
    const o = A.tab5c;
    A.tab5c = (k) => {
      if (wide() || k === "mine" || !X()) return o(k);
      const n = cur().n;
      if (n === "find" && k === FT.t) {
        const s = Q();
        if (s.s === 1 || s.s === 3) {
          const e = E("r5p") && E("r5p").querySelector(".r5s");
          if (e) e.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        s.sel = null;
        s.only = null;
        s.s = s.l218 || 1;
        s.l218 = s.s;
        X().cnt();
        X().ask();
        RC5.kick();
        return;
      }
      lst(k);
      return o(k);
    };
  }
  for (const k of ["mxsee", "r5see"]) {
    const o = A[k];
    if (o) A[k] = (...z) => {
      if (X() && !wide()) {
        X().Q.course.l218 = 0;
        X().Q.race.l218 = 0;
      }
      return o(...z);
    };
  }
  {
    const o = A.pan5c;
    A.pan5c = (k) => {
      if (!wide() && X() && +k === 1) Q().l218 = 1;
      return o(k);
    };
  }
  let mo = null, dy = null;
  const p2 = (v) => String(v).padStart(2, "0");
  const RL_ = () => {
    const s = { ...X().Q.race, mo: "all" };
    return X().vis(X().RI().filter((x) => X().okr(x, s) && x.u9[0])).filter((x) => x.d >= TODAY).sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
  }, n9 = () => n1();
  const SEG = [[1, "list10", "목록"], [3, "cal", "달력"], [0, "map", "지도"]];
  const seg = (v) => `<span class="s218" role="group" aria-label="보기">${SEG.map(([k, i, n]) => `<button class="${k === v ? "on" : ""}" aria-pressed="${k === v}" ${a("v218", k)}>${n}</button>`).join("")}</span>`;
  const head = (n, t, v) => `<div class="r5hd h218">${Q().only ? `<h1>${n.toLocaleString()}<small>개</small></h1><span class="f1">${t}</span>` : RC5.bar7()}${seg(v)}</div>`;
  const strip_ = (M0, n, on) => {
    const M = [];
    if (M0.length) {
      let [y, m] = M0[0].split("-").map(Number);
      const e = M0.at(-1);
      for (let i = 0; i < 24; i++) {
        const k = y + "-" + p2(m);
        M.push(k);
        if (k >= e) break;
        if (++m > 12) m = 1, y++;
      }
    }
    return `<div class="k218 hs" role="tablist">${M.map((k, i) => `<button class="${k === on ? "on" : ""}" data-m="${k}" aria-pressed="${k === on}" ${n[k] ? a("m218", k) : "disabled"}><span>${i && k.slice(0, 4) !== M[i - 1].slice(0, 4) || !i && k.slice(0, 4) !== String(T0.getFullYear()) ? `<u>${k.slice(0, 4)}</u>` : ""}<b>${+k.slice(5)}월</b></span><small>${n[k] || 0}<i>개</i></small></button>`).join("")}</div>`;
  };
  const HT = '<svg class="ht" viewBox="0 0 24 24" width="9" height="9" aria-hidden="true"><path fill="currentColor" d="M12 21S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6.400 4.700 4.700 0 0 1 21 8.500C21 14.500 12 21 12 21z"/></svg>';
  const n1 = () => {
    const p = X().me(), s = Q();
    if (!p) return null;
    return X().RI().filter((x) => x.u9[0] && x.d >= TODAY && X().okr(x, { ...s, mo: "all" })).map((x) => [X().kmd(...x.u9, p), x]).sort((q, r) => q[0] - r[0]).map((z) => z[1])[0];
  }, none = () => {
    const rs = window.RB && RB.raceState ? RB.raceState() : "ok";
    if (rs !== "ok" || !M9.bs && !wide()) {
      if (rs === "err" || typeof REAL !== "undefined" && !M9.bs && !wide() && REAL.slow("race", () => tab === "find" && !M9.bs && re())) return `<li>${net0(a("ragain"))}</li>`;
      return '<li class="n218"><b>대회 불러오는 중</b></li>';
    }
    const x = n1();
    return `<li class="n218"><b>조건에 맞는 대회가 없어요</b>${x && RG7.w() === "all" ? "" : `<button ${a("e218", "")}>전국 대회 보기</button>`}</li>${x ? `<li class="r7mh n1">가장 가까운 대회</li>${RC5.rrow(x)}` : ""}`;
  };
  A.e218 = () => {
    const q = Q();
    q.only = null;
    q.sel = null;
    q.mo = "all";
    q.f = "all";
    q.op = 0;
    RG7.use("all");
  };
  let rk7 = "";
  const rs7 = () => {
    const k = RG7.w() || "";
    if (rk7 && k !== rk7 && k !== "") mo = null, dy = null;
    if (k) rk7 = k;
  };
  const strip = (L, only) => {
    rs7();
    const n = {};
    L.forEach((x) => {
      const k = x.d.slice(0, 7);
      n[k] = (n[k] || 0) + 1;
    });
    const M = Object.keys(n);
    if (!M.length) return "";
    if (!n[mo]) mo = M[0];
    jump = mo;
    return strip_(M, n, mo);
  };
  let jump = null, lk = 0;
  A.v218 = (k) => {
    k = +k;
    const s = Q();
    s.sel = null;
    s.only = null;
    if (k) s.l218 = k;
    s.s = k;
    X().cnt();
    X().ask();
    RC5.kick();
    top3();
    // 목록에서 내려 둔 만큼 달력이 위로 밀려 안 보이던 것: 달력은 늘 맨 위부터(551)
    const e = k === 3 && E("r5p") && E("r5p").querySelector(".c218");
    if (e) e.scrollTop = 0;
  };
  const mark = () => {
    document.querySelectorAll(".k218 button").forEach((b) => {
      const o = b.dataset.m === mo;
      b.classList.toggle("on", o);
      b.setAttribute("aria-pressed", o);
    });
    mid();
  }, mid = () => {
    const r = document.querySelector(".k218"), o = r && r.querySelector(".on");
    if (!o) return;
    // 칸 단위로 멈춘다(564): 고른 달 앞에 두 칸
    const i = [...r.children].indexOf(o), n = r.children.length, g = n > 1 ? r.children[1].offsetLeft - r.children[0].offsetLeft : 0;
    r.scrollLeft = wide() ? o.offsetLeft - (r.clientWidth - o.offsetWidth) / 2 : Math.max(0, Math.min(i - 2, n - 6)) * g;
  };
  let ly = 0;
  const two = (l) => {
    if (!document.querySelector(".app[data-fs=big]")) return;
    for (const b of l.querySelectorAll(".rct>b")) {
      const r = document.createRange();
      r.selectNodeContents(b);
      const n = () => new Set([...r.getClientRects()].map((q) => Math.round(q.top / 6))).size;
      let f = parseFloat(getComputedStyle(b).fontSize);
      for (let i = 0; i < 5 && n() > 2; i++) {
        f -= 0.8;
        b.style.setProperty("font-size", "calc(" + f.toFixed(1) + "px)", "important");
      }
    }
  };
  const pad = (e) => {
    const u = e.firstElementChild, H = u ? u.querySelectorAll(".r7mh") : [], q = H[H.length - 1], b = u && u.lastElementChild;
    if (q && b && e.offsetHeight) u.style.setProperty("padding-bottom", Math.max(12, Math.ceil(e.clientHeight - (b.offsetTop + b.offsetHeight - q.offsetTop))) + "px", "important");
  };
  const pin = (e, h) => {
    let stop = 0;
    const off = () => {
      stop = 1;
    }, go_ = () => {
      if (stop || !e.isConnected || !e.offsetHeight) return;
      if (e._p != null && Math.abs(e.scrollTop - e._p) > 6) {
        stop = 1;
        return;
      }
      pad(e);
      lk = performance.now() + 200;
      e.scrollTop = h.offsetTop - e.firstElementChild.offsetTop;
      ly = e._p = e.scrollTop;
    };
    e.style.scrollBehavior = "auto";
    e._p = null;
    for (const t of ["pointerdown", "wheel", "touchstart"]) e.addEventListener(t, off, { once: true, passive: true });
    go_();
    requestAnimationFrame(go_);
    go_();
    for (const t of [60, 160, 320, 600]) setTimeout(go_, t);
    if (window.ResizeObserver) {
      const r = new ResizeObserver(go_);
      r.observe(e.firstElementChild);
      setTimeout(() => r.disconnect(), 2500);
    }
  };
  A.m218 = (m) => {
    mo = m;
    dy = null;
    if (Q().s === 1) {
      const e2 = document.querySelector(".l218"), h = e2 && e2.querySelector(`.r7mh[data-m="${m}"]`);
      mark();
      if (h) {
        jump = null;
        pin(e2, h);
      }
      return;
    }
    RC5.kick();
    const e = E("r5p") && E("r5p").querySelector(".r5s");
    if (e) e.scrollTop = 0;
  };
  A.d218 = (d) => {
    dy = d;
    RC5.kick();
  };
  const kv = (k) => /풀|full/i.test(k) ? 42.2 : /하프|half/i.test(k) ? 21.1 : parseFloat(k) || 0, big = (z) => {
    const f = Q().f;
    if (f !== "all") {
      const n = (RKN.find((q) => q[0] === f) || [])[1] || "";
      if (f === "long") {
        const v2 = z.flatMap((x) => x.k || []).filter((k) => !/트레일/.test(k)).map(kv).filter((v3) => v3 >= 25 && v3 < 42);
        if (v2.length) return Math.round(Math.max(...v2)) + "km";
      }
      return n.replace("풀코스", "풀").replace("하프코스", "하프");
    }
    const K = z.flatMap((x) => x.k || []), tr = K.filter((k) => /트레일/.test(k)), R = K.filter((k) => !/트레일/.test(k)).map(kv).filter((v2) => v2 > 0);
    if (!R.length) return K.length ? "트레일" : "";
    if (R.some((v2) => v2 >= 42 && v2 < 43)) return "풀";
    const v = Math.max(...R);
    if (tr.some((k) => (parseFloat(k.replace(/[^\d.]/g, "")) || 0) > v)) return "트레일";
    return v >= 42 && v < 43 ? "풀" : v >= 21 && v < 22 ? "하프" : Math.round(v) + "km";
  };
  const html = () => {
    rs7();
    const L = RL_(), M = [], ix = {};
    for (const x of L) {
      const m2 = x.d.slice(0, 7);
      if (!ix[m2]) {
        ix[m2] = [];
        M.push(m2);
      }
      ix[m2].push(x);
    }
    const h0 = head(L.length, RC5.wn(), 3);
    if (!M.length) return h0 + '<div class="r5s"><ul class="t5l">' + none() + "</ul></div>";
    if (!mo || !ix[mo]) mo = M[0];
    const by = {};
    for (const x of ix[mo]) if (!x.nd) (by[x.d] = by[x.d] || []).push(x);
    if (!dy || !by[dy]) dy = Object.keys(by).find((d) => by[d].some((x) => rst(x)[0] !== "end")) || Object.keys(by)[0];
    const [y, m] = mo.split("-").map(Number), f = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), C = [];
    const st = mo === TODAY.slice(0, 7) ? Math.max(1, +TODAY.slice(8) - (/* @__PURE__ */ new Date(TODAY + "T00:00")).getDay()) : 1;
    if (st === 1) for (let i = 0; i < f; i++) C.push("<i></i>");
    for (let i = st; i <= n; i++) {
      const d = `${mo}-${p2(i)}`, z = by[d], w = (f + i - 1) % 7, op = z && z.some((x) => rst(x)[0] !== "end"), mi = z && z.some(RC5.my);
      C.push(z ? `<button class="${d === dy ? "on " : ""}${op ? "" : "end "}${mi ? "my " : ""}${d === TODAY ? "td" : ""}" aria-pressed="${d === dy}" aria-label="${m}월 ${i}일, ${big(z)}, 대회 ${z.length}개${op ? "" : ", 접수 마감"}${mi ? ", 내 대회" : ""}" ${a("d218", d)}><b class="${d === TODAY ? "k" : ""}">${d === TODAY ? "오늘" : i}</b><em>${op ? z.length > 1 ? z.length + "개" : big(z) || "대회" : "마감"}</em>${mi ? HT : ""}</button>` : `<span class="${d < TODAY ? "pa" : ""} ${d === TODAY ? "td" : ""} w${w}">${d === TODAY ? `<b>${i}</b><em>오늘</em>` : i}</span>`);
    }
    const lv = (x) => Math.max(0, ...(x.k || []).map((k) => /트레일/.test(k) ? parseFloat(k.replace(/[^\d.]/g, "")) || 0 : kv(k))) + ((x.k || []).some((k) => !/트레일/.test(k) && kv(k) >= 42 && kv(k) < 43) ? 1e3 : 0), D = [...by[dy] || []].sort((p, q) => RC5.my(q) - RC5.my(p) || lv(q) - lv(p));
    return h0 + strip_(M, Object.fromEntries(M.map((k) => [k, ix[k].length])), mo) + `<div class="r5s c218"><div class="g218 hd">${["일", "월", "화", "수", "목", "금", "토"].map((t, i) => `<span class="w${i}">${t}</span>`).join("")}</div><div class="g218 ${C.length > 35 ? "six" : ""}">${C.join("")}</div><ul class="t5l" id="l218">${D.concat(ix[mo].filter((x) => x.nd === 1)).map((x) => RC5.rrow(x, "r5gc")).join("")}</ul></div>`;
  };
  window.C218 = { none, n1: n9, html, head, strip, key: () => [mo, dy].join(), seg };
  {
    const k = RC5.kick, aft = () => {
      const r = document.querySelector(".k218");
      if (!r) return;
      if (!r._m) {
        r._m = 1;
        mid();
      }
      const l = document.querySelector(".l218");
      if (l && !l._s) {
        l._s = 1;
        two(l);
        pad(l);
        if (l.scrollTop > 0 && ly > l.scrollTop + 3) l.scrollTop = ly;
        l.addEventListener("scroll", () => {
          if (l.isConnected && l.offsetHeight) ly = l.scrollTop;
        }, { passive: true });
        if (window.ResizeObserver) new ResizeObserver(() => pad(l)).observe(l.firstElementChild);
        const H = [...l.querySelectorAll(".r7mh")], top = () => l.firstElementChild.offsetTop;
        if (jump && !l.scrollTop && H[0] && jump !== H[0].dataset.m) {
          const h = H.find((x) => x.dataset.m === jump);
          if (h) pin(l, h);
        }
        jump = null;
        l.addEventListener("scroll", () => {
          if (performance.now() < lk && (l._p == null || Math.abs(l.scrollTop - l._p) < 7) || !l.isConnected || !l.offsetHeight) return;
          const y = l.scrollTop + top() + 60;
          let k2 = H[0];
          for (const h of H) if (h.offsetTop <= y) k2 = h;
          if (k2 && k2.dataset.m !== mo) {
            mo = k2.dataset.m;
            dy = null;
            mark();
          }
        }, { passive: true });
      }
      const g = document.querySelectorAll(".g218")[1];
      if (g && !g._s) {
        g._s = 1;
        let x0 = null, y0 = 0, done = 0;
        g.addEventListener("pointerdown", (e) => {
          x0 = e.clientX;
          y0 = e.clientY;
          done = 0;
        });
        g.addEventListener("pointermove", (e) => {
          if (x0 == null || done) return;
          const dx = e.clientX - x0;
          if (Math.abs(dx) > 46 && Math.abs(dx) > 1.6 * Math.abs(e.clientY - y0)) {
            done = 1;
            x0 = null;
            const B = [...document.querySelectorAll(".k218 button")], i = B.findIndex((b) => b.classList.contains("on")), q = B[i + (dx < 0 ? 1 : -1)];
            if (q) q.click();
          }
        });
        for (const t of ["pointerup", "pointercancel"]) g.addEventListener(t, () => {
          x0 = null;
        });
        g.addEventListener("click", (e) => {
          if (done) {
            e.stopPropagation();
            e.preventDefault();
            done = 0;
          }
        }, true);
      }
    };
    RC5.kick = () => {
      k();
      aft();
    };
    C218.aft = aft;
  }
  {
    const o = X() && X().cnt;
    if (o) X().cnt = (...z) => {
      const s = X().Q.race;
      if (!wide() && FT.t === "race" && (s.s === 1 || s.s === 3) && s.mo !== "all") {
        mo = s.mo;
        dy = null;
        s.mo = "all";
      }
      const r = o(...z);
      if (!wide()) setTimeout(C218.aft, 0);
      return r;
    };
  }
  const top3 = () => {
    const m = E("mx");
    if (!m || wide()) return;
    let e = m.querySelector(".m218");
    const on = FT.t === "race" && !Q().s && cur().n === "find" && !!E("r5p") && (!cur().p || cur().p.at == null) && !m.closest('[class*="rc8"]') && !!m.querySelector(".rg7m,.mpr7");
    if (!e) {
      e = document.createElement("div");
      e.className = "m218";
      m.append(e);
    }
    e.hidden = !on;
    e.innerHTML = on ? seg(0) : "";
    let c = m.querySelector(".f218");
    if (!c) {
      c = document.createElement("div");
      c.className = "f218";
      m.append(c);
    }
    const f = on && Q().f !== "all" ? (RKN.find((q) => q[0] === Q().f) || [])[1] : "";
    c.hidden = !f;
    c.innerHTML = f ? `<button aria-label="${f} 해제" ${a("u218")}>${f}${ic("x", 16)}</button>` : "";
  };
  A.u218 = () => {
    A.set5c("f", "all");
    top3();
  };
  {
    const o = Mn.find;
    Mn.find = (v, ...z) => {
      const r = o && o(v, ...z);
      if (!wide() && X()) {
        top3();
        setTimeout(() => {
          top3();
          C218.aft();
        }, 60);
      }
      return r;
    };
  }
  {
    const o = A.pan5c;
    let pv = 0;
    A.pan5c = (k) => {
      if (wide()) return o(k);
      const s = Q(), w = s.s, c = w === 2 && (+k === 0 || +k === 2);
      if (+k === 2 && w !== 2) pv = w;
      const r = o(k);
      if (c && pv) {
        s.s = s.l218 = pv;
        X().cnt();
        RC5.kick();
      }
      setTimeout(top3, 0);
      return r;
    };
  }
  {
    const o = A.mxo;
    A.mxo = (...z) => {
      const r = o(...z);
      if (!wide()) setTimeout(top3, 0);
      return r;
    };
  }
  let ov = {}, cx = null;
  const nt = (x) => dark(x.H), wx = (x) => x.sn ? "s" : x.mm ? "r" : "0";
  const mix = (x) => {
    const y = { ...x };
    if (ov.n) {
      y.H = ov.n === "n" ? 22 : 12;
    }
    if (ov.w) {
      y.mm = ov.w === "r" ? Math.max(3, x.sn ? 0 : x.mm || 0) : 0;
      y.sn = ov.w === "s" ? 2 : 0;
      y.pp = ov.w === "0" ? 0 : void 0;
      y.lt = 0;
      if (ov.w === "s" && y.t > 2) {
        y.t0 = y.t;
        y.t = -1;
      }
      if (ov.w === "r" && y.t < 0) {
        y.t0 = y.t;
        y.t = 3;
      }
    }
    if (ov.n || ov.w) y.h = null;
    return y;
  };
  const row = (H, w, f, g) => `<div class="o218" role="group" aria-label="날씨 고르기"><span class="g">${[["d", "sun", "낮"], ["n", "moon", "밤"]].map(([k, i, n]) => `<button class="${H === k ? "on" : ""}" aria-pressed="${H === k}" ${a(f, k)}>${I218[i]}<b>${n}</b></button>`).join("")}</span><span class="g">${[["0", "clr", "맑음"], ["r", "rain", "비"], ["s", "snow", "눈"]].map(([k, i, n]) => `<button class="${w === k ? "on" : ""}" aria-pressed="${w === k}" ${a(g, k)}><b>${n}</b></button>`).join("")}</span></div>`;
  const sv = (d) => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I218 = { sun: sv('<circle cx="12" cy="12" r="4.200"/><path d="M12 3v1.600M12 19.400V21M3 12h1.600M19.400 12H21M5.600 5.600l1.200 1.200M17.200 17.200l1.200 1.200M18.400 5.600l-1.200 1.200M6.800 17.200l-1.200 1.200"/>'), moon: sv('<path d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/>') };
  window.O218 = { re: () => {
    LZ = null;
    const b = E("wearb");
    if (b && !wide() && b.querySelector(".w4s")) return WSW.wx();
    if (b) b.innerHTML = WEAR2();
  }, mix, row: (x) => {
    const y = mix(x);
    // 「오늘」의 옷차림은 고른 때의 진짜 예보만. 안 오는 비와 눈, 낮밤을 바꿔 보는 단추는 없앰(말씀 556). 마음대로 바꿔 보는 곳은 「날씨별 옷차림」
    cx = y;
    return "";
  }, rst: () => {
    ov = {};
  }, on: () => !!(ov.n || ov.w), hd: (y) => `<span class="f1 thd"><b class="d">${ov.w ? `${ov.n ? nt(y) ? "밤에 " : "낮에 " : ""}${{ s: "눈이 오면", r: "비가 오면", "0": "맑으면" }[ov.w]}` : nt(y) ? "밤이면" : "낮이면"}</b></span><button class="b218r" ${a("or218")}>실제 날씨</button>`, fit: (x) => row(nt(x) ? "n" : "d", wx(x), "fn218", "fw218"), fit2: (x) => `<div class="o218" role="group" aria-label="계절과 바람, 먼지"><span class="g">${["봄", "여름", "가을", "겨울"].map((k) => `<button class="${x.se === k ? "on" : ""}" aria-pressed="${x.se === k}" ${a("fts", k)}><b>${k}</b></button>`).join("")}</span>${[["w", "강풍", x.w >= 8], ["d", "먼지", x.pm > 80]].map(([k, n, o]) => `<span class="g t"><button class="${o ? "on" : ""}" aria-pressed="${o}" ${a("fx218", k)}><b>${n}</b></button></span>`).join("")}</div>` };
  A.on218 = (k) => {
    ov.n = k;
    O218.re();
  };
  A.ow218 = (k) => {
    ov.w = k;
    O218.re();
  };
  A.go218 = () => {
    if (cx) {
      const t = Math.round(cx.t);
      b4 = cx.t0 != null ? { t: Math.round(cx.t0), se: window.WX5 ? WX5.sea(T0.getMonth() + 1, Math.round(cx.t0)) : WE.m.se, to: t } : null;
      Object.assign(WE.m, { t, w: cx.w || 2, mm: cx.mm || 0, sn: cx.sn || 0, H: cx.H, pm: cx.pm || 30, se: window.WX5 ? WX5.sea(T0.getMonth() + 1, t) : WE.m.se });
    } else b4 = null;
    go("fit");
  };
  A.or218 = () => {
    ov = {};
    O218.re();
  };
  A.fn218 = (k) => A.fth(k === "n" ? 22 : 12);
  let b4 = null;
  A.fw218 = (k) => {
    const x = WE.m;
    if (b4 && x.t === b4.to) {
      x.t = b4.t;
      x.se = b4.se;
    }
    b4 = null;
    const t = x.t, se = x.se;
    if (k === "s" && t > 2) b4 = { t, se, to: -1 };
    if (k === "r" && t < 0) b4 = { t, se, to: 3 };
    const v = x.w, d = x.pm;
    A.ftw(k);
    x.w = v;
    x.pm = k === "0" || N5.ph() ? d : 30;
    if (b4 && b4.to === x.t || v >= 8 || d > 80) re();
  };
  A.fx218 = (k) => {
    const x = WE.m;
    if (k === "w") x.w = x.w >= 8 ? 2 : 9;
    else {
      x.pm = x.pm > 80 ? 30 : 96;
      if (!N5.ph() && x.pm > 80 && (x.mm || x.sn)) {
        A.fw218("0");
        x.pm = 96;
      }
    }
    re();
  };
})();
