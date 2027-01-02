(() => {
  const wd = () => !!document.querySelector("#app.wide"), Z = () => S.mt5 || (S.mt5 = {}), fk = (x) => [x.w, x.p, x.km || "", (x.x || "").slice(0, 24)].join("|"), day = (d) => iso(dadd(T0, d));
  if (S.nm) ME.n = S.nm;
  {
    const nk = () => {
      const e = document.querySelector("#mn");
      if (!e) return;
      const b = [...document.querySelectorAll(".sh .btn")].find((q) => /^(psn9|psv)$/.test(q.dataset.a || ""));
      if (!b) return;
      const f = () => {
        b.disabled = !e.value.trim();
      };
      e.addEventListener("input", f);
      f();
    };
    for (const k of ["prof"]) if (A[k]) {
      const o = A[k];
      A[k] = (...z) => {
        const r = o(...z);
        if (!wd()) nk();
        return r;
      };
    }
    for (const k of ["psn9", "psv"]) if (A[k]) {
      const o = A[k];
      A[k] = (...z) => {
        const e = document.querySelector("#mn");
        if (!wd() && e && !e.value.trim()) return;
        const r = o(...z);
        S.nm = ME.n;
        save();
        if (!wd() && /^(me|set9)$/.test(cur().n)) re();
        return r;
      };
    }
  }
  let ok = 0, OR = /* @__PURE__ */ new Map(), n = 0;
  const put = () => {
    const z = Z();
    FD.forEach((x) => OR.set(fk(x), JSON.stringify([x.c, !!x.lkd])));
    (z.jm || []).forEach((x) => {
      const y = { ...x, d: Math.round((pd(x.dd) - T0) / 864e5) };
      delete y.dd;
      JM.push(y);
    });
    const H = new Set(z.hd || []);
    for (let i = FD.length; i--; ) if (H.has(fk(FD[i]))) FD.splice(i, 1);
    const C = z.cm || {};
    FD.forEach((x) => {
      const c = C[fk(x)];
      if (c && !x.my) {
        x.c = c[0];
        x.lkd = c[1];
      }
    });
    ok = 1;
    if (cur().n === "meet") re();
  };
  const wait = () => {
  };
  wait();
  let last = "";
  const snap = () => {
  };
  let t = 0;
  const soon = () => {
    clearTimeout(t);
    t = setTimeout(snap, 350);
  };
  addEventListener("click", soon);
  addEventListener("keyup", (e) => {
    if (e.key === "Enter") soon();
  });
  addEventListener("pagehide", snap);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) snap();
  });
  {
    const o = A.snd;
    A.snd = (...z) => {
      const r = o(...z);
      setTimeout(snap, 2200);
      return r;
    };
  }
  let RM = null;
  {
    const o = A.mo9r;
    if (o) A.mo9r = (...z) => {
      const m = window.MM7;
      RM = cur().n === "room" && m != null && m !== "" ? { id: cur().p.id, m: MS[cur().p.id][+m] } : null;
      return o(...z);
    };
    const r = A.rrep;
    A.rrep = (...z) => {
      const q = RM;
      RM = null;
      if (q && !wd()) {
        const L = MS[q.id], i = L.indexOf(q.m);
        if (i >= 0) {
          L.splice(i, 1);
          const y = document.querySelector("#ms"), t2 = y ? y.scrollTop : 0;
          r(...z);
          re();
          const e = document.querySelector("#ms");
          if (e) e.scrollTop = t2;
          return;
        }
      }
      return r(...z);
    };
    const c = A.close;
    A.close = (...z) => {
      RM = null;
      return c(...z);
    };
  }
  const D = () => Z().dr || (Z().dr = {});
  {
    const o = A.post;
    A.post = (k, ...z) => {
      const r = o(k, ...z), d = D()[k || "run"];
      if (!wd() && d && /^(txt|ask)$/.test(k) && !PO.t) {
        PO.t = d;
        re();
      }
      return r;
    };
    const g = A.pogo;
    A.pogo = (...z) => {
      const k = PO.k, L = FD.length, r = g(...z);
      if (FD.length > L) {
        delete D()[k];
        save();
      }
      return r;
    };
    document.addEventListener("input", (e) => {
      const i = e.target.id;
      if (wd()) return;
      if (i === "pot" && /^(txt|ask)$/.test(PO.k)) {
        D()[PO.k] = e.target.value;
        save();
      }
    });
    const m = A.mkjm;
    A.mkjm = (pl, ...z) => {
      const r = m(pl, ...z), d = D().jm;
      if (!wd() && d && !(typeof pl === "string" && pl) && NJ.ed == null && d.dd >= TODAY) {
        const { dd, ...y } = d;
        Object.assign(NJ, JSON.parse(JSON.stringify(y)), { d: Math.round((pd(dd) - T0) / 864e5), ed: null });
        re();
      }
      return r;
    };
    const b = () => {
      if (wd() || NJ.ed != null || !stack.some((c) => c.n === "mkjm")) return;
      const { p, at, sp, d, t: t2, G, mx, n: n2 } = NJ;
      D().jm = JSON.parse(JSON.stringify({ p, at, sp, t: t2, G, mx, n: n2, dd: day(d) }));
    };
    addEventListener("click", () => setTimeout(b, 60));
    document.addEventListener("input", (e) => {
      if (e.target.id === "njn") b();
    });
    const j = A.njgo;
    A.njgo = (...z) => {
      const L = JM.length, r = j(...z);
      if (JM.length > L) delete D().jm;
      soon();
      return r;
    };
  }
  {
    let wl = null, ing = 0;
    const lv = () => !wd() && SW.keep && !document.hidden && !!document.querySelector("#lv,#view .pl9"), ck = () => {
      const v = lv();
      if (v && !wl && !ing && navigator.wakeLock) {
        ing = 1;
        navigator.wakeLock.request("screen").then((w) => {
          ing = 0;
          wl = w;
          w.addEventListener("release", () => wl = null);
          if (!lv()) w.release();
        }).catch(() => {
          ing = 0;
        });
      } else if (!v && wl) wl.release();
      if (!v && PL.lk && PL.lk.release) PL.lk.release();
    };
    setInterval(ck, 2e3);
    document.addEventListener("visibilitychange", ck);
    addEventListener("click", () => setTimeout(ck, 120));
  }
  window.QN9 = (h = (/* @__PURE__ */ new Date()).getHours()) => !!SW.night && (h >= 22 || h < 7);
  {
    const o = A.mxgo;
    A.mxgo = (k, ...z) => {
      const c = /^i:/.test(k) && COURSES[+k.slice(2)];
      if (c && c.st && window.MP10 && !wd()) return MP10.get(c).then(() => {
        if (!c.st) o(k, ...z);
      });
      return o(k, ...z);
    };
  }
  {
    const H = {};
    for (const n2 of ["rfav", "fav8", "lk", "c7h"]) {
      const o = A[n2];
      if (o) A[n2] = (...z) => {
        const k = n2 + z.join(), t2 = performance.now();
        if (!wd() && t2 - (H[k] || -1e4) < 500) return;
        H[k] = t2;
        return o(...z);
      };
    }
  }
  window.PUB9 = { rec: () => SW.pub !== 0 && SW.pub !== false, find: () => SW.feed !== 0 && SW.feed !== false };
})();
