window.AW294 = (() => {
  const app = $("#app"), nar = () => !app.classList.contains("wide"), E = () => $("#aw9");
  let w0 = null, fold = 0, busy = 0, tm = "", lk = "", nofree = "";
  const bar = () => {
    const b = $("#bar");
    return b && !b.classList.contains("off");
  }, mm = (v) => mmss(Math.floor(v)), txt = () => Run.p ? "일시정지" : "달리는 중";
  const off = () => {
    const e = E();
    e && e.remove();
    app.classList.remove("a94", "a94f", "a94t", "a94n");
    tm = "";
  };
  const pre = () => {
    if (!nar()) return;
    const w = Run.away, c = cur();
    if (!w || c.full && c.n !== "room") return off();
    if (w !== w0) {
      w0 = w;
      fold = 0;
    }
    app.classList.toggle("a94n", stack.length > 1);
    app.classList.toggle("a94", !fold);
  };
  const chev = (u) => ic(u ? "up" : "down", 20);
  const st = (on) => {
    const b = $("#bar .st");
    if (!b) return;
    let t = b.querySelector(".a94c");
    if (!on) {
      if (t) {
        t.remove();
        b.setAttribute("aria-label", b._l || "");
      }
      return;
    }
    if (!t) {
      b._l = b.getAttribute("aria-label");
      t = document.createElement("em");
      t.className = "a94c n";
      b.append(t);
    }
    const v = Run.p ? "일시정지" : mm(Run.away.e), c = "a94c " + (Run.p ? "pz" : "n") + (Run.p ? "" : v.length > 5 ? " l2" : v.length > 4 ? " l" : "");
    if (t.className !== c) t.className = c;
    if (t.textContent !== v) {
      t.textContent = v;
      b.setAttribute("aria-label", `러닝으로 돌아가기, ${txt()} ${mm(Run.away.e)}`);
    }
  };
  const mk = (k) => {
    let e = E();
    if (e && e._k === k) return e;
    e && e.remove();
    e = document.createElement("div");
    e.id = "aw9";
    e._k = k;
    e.className = "a94" + k;
    e.innerHTML = k === "d" ? `<button class="a94b" ${a("n9pz")}><small></small><b class="n"></b><b class="n"></b></button><button class="a94g" ${a("n9back")}><b></b></button><button class="a94x" aria-label="접기" ${a("a94f")}>${chev(0)}</button>` : `<button class="a94b" ${a("n9pz")}><small></small><b class="n"></b></button><button class="a94x" aria-label="펴기" ${a("a94u")}>${chev(1)}</button>`;
    app.append(e);
    grab(e, k);
    return e;
  };
  const draw = () => {
    const w = Run.away;
    if (!w || cur().full && cur().n !== "room") return off();
    if (w !== w0) pre();
    const tb = bar();
    app.classList.toggle("a94n", !tb);
    if (busy) return tick(w);
    let k = "d";
    if (fold) {
      if (tb) k = "";
      else {
        const id = stack.length + "|" + cur().n + "|" + app.offsetHeight;
        k = nofree === id ? "d" : "p";
      }
    }
    app.classList.toggle("a94", k === "d");
    app.classList.toggle("a94f", k === "");
    if (k === "") {
      const e2 = E();
      e2 && e2.remove();
      st(1);
      return;
    }
    st(0);
    const nw = !E() || E()._k !== k, e = mk(k);
    e.classList.toggle("nf", !!fold && k === "d");
    tick(w);
    if (k === "p" && !e.classList.contains("dr") && (nw || lk !== cur() || hit(e))) {
      put(e);
      [250, 700].forEach((m) => setTimeout(() => {
        const e2 = E();
        if (e2 && e2._k === "p" && !e2.classList.contains("dr") && hit(e2)) put(e2);
      }, m));
    }
    lk = cur();
  };
  const tick = (w) => {
    if (fold && bar() && !busy) st(1);
    const e = E();
    if (!e) return;
    const T = [txt(), mm(w.e), Run.nl ? "" : w.km.toFixed(2) + "km"];
    e.classList.toggle("pz", !!Run.p);
    [...e.firstChild.children].forEach((x, i) => {
      if (x.textContent !== T[i]) x.textContent = T[i];
    });
    e.firstChild.setAttribute("aria-label", `러닝으로 돌아가기, ${T.join(" ")}`);
    const g = e.querySelector(".a94g b"), h = Run.p ? "러닝 재개" : "돌아가기";
    if (g && g.textContent !== h) g.textContent = h;
  };
  const slide = (to, cb) => {
    busy = 1;
    app.classList.add("a94t");
    requestAnimationFrame(() => {
      to();
      setTimeout(() => {
        busy = 0;
        app.classList.remove("a94t");
        cb && cb();
        draw();
        window.MX9 && MX9.rsz && MX9.rsz();
      }, 250);
    });
  };
  A.a94f = () => {
    if (busy || fold && E() && E()._k !== "d") return;
    const e = E();
    if (!e) return;
    fold = 1;
    nofree = "";
    slide(() => {
      e.style.transform = "";
      e.classList.add("dn");
      app.classList.remove("a94");
      if (bar()) {
        app.classList.add("a94f");
        st(1);
      }
    }, () => {
      e.remove();
    });
  };
  A.a94u = () => {
    if (busy) return;
    fold = 0;
    const o = E();
    o && o.remove();
    app.classList.remove("a94f");
    st(0);
    const e = mk("d");
    e.classList.add("dn");
    tick(Run.away);
    e.offsetHeight;
    slide(() => {
      e.classList.remove("dn");
      app.classList.add("a94");
    });
  };
  const sc = () => app.getBoundingClientRect().width / app.offsetWidth || 1;
  function grab(e, k) {
    let s = null, mv = 0;
    e.style.touchAction = "none";
    e.addEventListener("pointerdown", (v) => {
      if (v.button || busy) return;
      s = { x: v.clientX, y: v.clientY, l: e.offsetLeft, t: e.offsetTop, i: v.pointerId };
      mv = 0;
      document.addEventListener("pointermove", mo);
      document.addEventListener("pointerup", up);
      document.addEventListener("pointercancel", up);
    });
    const mo = (v) => {
      if (!s || v.pointerId !== s.i) return;
      const f = sc(), x = (v.clientX - s.x) / f, y = (v.clientY - s.y) / f;
      if (!mv) {
        if (Math.hypot(x, y) < 7) return;
        mv = 1;
        try {
          e.setPointerCapture(s.i);
        } catch (z) {
        }
        e.classList.add("dr");
      }
      s.dx = x;
      s.dy = y;
      if (k === "d") {
        const h = Math.abs(x) > Math.abs(y);
        e.style.transform = h ? `translateX(${x.toFixed(1)}px)` : `translateY(${Math.max(0, y).toFixed(1)}px)`;
      } else {
        const p = clamp(s.l + x, s.t + y, e);
        e.style.left = p[0] + "px";
        e.style.top = p[1] + "px";
      }
    };
    const up = (v) => {
      if (!s || v.pointerId !== s.i) return;
      const q = s;
      s = null;
      document.removeEventListener("pointermove", mo);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      e.classList.remove("dr");
      if (!mv) return;
      setTimeout(() => mv = 0, 60);
      if (k === "d") {
        if (v.type !== "pointercancel" && (q.dy > 16 && q.dy >= Math.abs(q.dx) || Math.abs(q.dx) > 56)) A.a94f();
        else e.style.transform = "";
      } else {
        S.aw94 = [e.offsetLeft / app.offsetWidth, e.offsetTop / app.offsetHeight];
        save();
        put(e);
      }
    };
    e.addEventListener("click", (v) => {
      if (mv) {
        v.stopPropagation();
        v.preventDefault();
        mv = 0;
      }
    }, true);
  }
  {
    let s = null, mv = 0;
    const b = $("#bar");
    b.addEventListener("pointerdown", (v) => {
      mv = 0;
      s = fold && Run.away && v.target.closest(".st") ? { y: v.clientY, x: v.clientX } : null;
      if (s) b.style.touchAction = "none";
    });
    b.addEventListener("touchmove", (v) => {
      if (s) v.preventDefault();
    }, { passive: false });
    b.addEventListener("pointermove", (v) => {
      if (!s) return;
      const d = (s.y - v.clientY) / sc();
      if (d > 14 && d > Math.abs(v.clientX - s.x) / sc()) {
        s = null;
        mv = 1;
        A.a94u();
      }
    });
    b.addEventListener("pointerup", () => s = null);
    b.addEventListener("click", (v) => {
      if (mv) {
        v.stopPropagation();
        v.preventDefault();
        mv = 0;
      }
    }, true);
  }
  const clamp = (x, y, e) => [Math.max(8, Math.min(app.offsetWidth - e.offsetWidth - 8, x)), Math.max(($("#tb") ? $("#tb").offsetHeight : 58) + 4, Math.min(app.offsetHeight - e.offsetHeight - 10, y))];
  const obs = () => {
    const R = app.getBoundingClientRect(), f = sc(), o = [], add = (r) => {
      if (r.width > 1 && r.height > 1 && r.bottom > R.top && r.top < R.bottom) o.push([(r.left - R.left) / f - 4, (r.top - R.top) / f - 3, (r.right - R.left) / f + 4, (r.bottom - R.top) / f + 3]);
    }, v = $("#view");
    v.querySelectorAll("button,a,input,textarea,select,[role=button],[role=switch],[data-a]").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.height < R.height * 0.7) add(r);
    });
    v.querySelectorAll("img,canvas,svg").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width * r.height < R.width * R.height * 0.55) add(r);
    });
    const q = $("#toast");
    q && q.textContent.trim() && add(q.getBoundingClientRect());
    const t = document.createTreeWalker(v, NodeFilter.SHOW_TEXT), g = document.createRange();
    for (let n; n = t.nextNode(); ) if (n.data.trim() && n.parentElement.offsetParent !== null) {
      g.selectNodeContents(n);
      [...g.getClientRects()].forEach(add);
    }
    return o;
  };
  const hit = (e) => {
    const x = e.offsetLeft, y = e.offsetTop, w = e.offsetWidth, h = e.offsetHeight;
    return obs().some((b) => x < b[2] - 3 && x + w > b[0] + 3 && y < b[3] - 2 && y + h > b[1] + 2);
  };
  const put = (e) => {
    const O = obs(), w = e.offsetWidth, h = e.offsetHeight, ok = (x, y, g = 0) => !O.some((b2) => x < b2[2] + g && x + w > b2[0] - g && y < b2[3] + g && y + h > b2[1] - g), W = app.offsetWidth, H = app.offsetHeight, p = S.aw94 ? clamp(S.aw94[0] * W, S.aw94[1] * H, e) : clamp(W, H, e);
    let b = null, m = 1e9;
    const XS = S.aw94 ? Array.from({ length: Math.floor((W - w - 16) / 8) + 1 }, (_, i) => 8 + 8 * i).concat(W - w - 10) : [W - w - 10, 10, (W - w) / 2];
    for (const g of [5, 0]) {
      if (b) break;
      if (ok(...p, g)) {
        b = p;
        break;
      }
      for (let y = H - h - 10, t = ($("#tb") ? $("#tb").offsetHeight : 58) + 4; y >= t; y -= 6) for (const x of XS) {
        const d = Math.hypot(x - p[0], y - p[1]);
        if (d < m && ok(x, y, g)) {
          m = d;
          b = [x, y];
        }
      }
    }
    if (!b) {
      nofree = stack.length + "|" + cur().n + "|" + H;
      e.remove();
      app.classList.add("a94");
      mk("d").classList.add("nf");
      tick(Run.away);
      return;
    }
    e.style.left = b[0] + "px";
    e.style.top = b[1] + "px";
  };
  let sq = 0;
  document.addEventListener("scroll", () => {
    if (!fold || !E() || E()._k !== "p") return;
    clearTimeout(sq);
    sq = setTimeout(() => {
      const e = E();
      e && e._k === "p" && !e.classList.contains("dr") && put(e);
    }, 180);
  }, { capture: true, passive: true });
  return { obs, pre, draw, h: () => app.classList.contains("a94") ? 48 : 0, get fold() {
    return fold;
  }, nar };
})();
