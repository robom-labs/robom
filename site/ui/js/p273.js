(() => {
  const wd = () => !!document.querySelector("#app.wide"), yof = (i) => Object.values(Plan.d).flat().find((y) => y.u === "j" + i), Z = () => S.mt5 || (S.mt5 = {}), idk = (x) => [x.n, x.p, x.t, iso(dadd(T0, x.d))].join("|");
  const gone = (x) => {
    const n = /* @__PURE__ */ new Date(), [h, m] = x.t.split(":").map(Number);
    return x.d < 0 || x.d === 0 && TODAY === iso(n) && h * 60 + m <= n.getHours() * 60 + n.getMinutes();
  };
  const sig = () => {
    const t = JSON.stringify([S.me9 || null, T9.onL().map((p) => [p.id, p.start, p.p, p.lv || 0, p.ov || 0, p.off || 0])]);
    let h = 7;
    for (let i = 0; i < t.length; i++) h = h * 31 + t.charCodeAt(i) | 0;
    return h;
  };
  const kx = (x) => JSON.stringify([x.m, x.g || "", x.n, x.id, x.i ?? null, x.done ? 1 : 0]), all = () => {
    const o = {};
    for (const k in Plan.d) Plan.d[k].forEach((x, j) => o[x.u] = [k, x, JSON.stringify(x), j]);
    return o;
  };
  const cut = (x) => {
    for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((y) => y !== x);
  }, add = (k, x, j) => {
    const L = Plan.d[k] = Plan.d[k] || [];
    L.splice(Math.min(j ?? L.length, L.length), 0, x);
  };
  const dup = (x) => Object.values(Plan.d).some((L) => L.some((y) => y.u === x.u || x.o != null && y.src === "p9" && y.pid === x.pid && y.o === x.o));
  const join2 = (a, b) => {
    const d = a.d.map((r) => ({ ...r }));
    b.d.forEach((r) => {
      const q = d.find((z) => z.u === r.u);
      if (q) {
        q.K = r.K;
        q.z = r.z;
      } else d.push(r);
    });
    return { k: a.k, t: a.t, g: a.g === b.g ? a.g : 0, f: a.f || b.f ? 1 : 0, d };
  };
  const back = (i) => {
    const y = yof(i);
    if (!y || y.done) return;
    const k1 = Object.keys(Plan.d).find((k) => Plan.d[k].includes(y));
    cut(y);
    const p9 = () => T9.on9() && T9.fill9(T9.on9());
    let b = y.jb;
    if (!b) {
      const m = y.mv, f = m && Plan.find(m[0]);
      if (f && !f[2].done && m[2] >= TODAY) {
        cut(f[2]);
        add(m[2], JSON.parse(m[1]));
      }
      if (y.sw) p9();
      return Plan.save();
    }
    const o = (Plan.d[b.k] || []).find((z) => z.k === "run" && z.jm != null);
    if (o) {
      if (!o.done) {
        const c = o.jb || { k: b.k, t: 1e15, g: b.g, f: 0, d: [] };
        o.jb = b.t <= c.t ? join2(b, c) : join2(c, b);
      }
      return Plan.save();
    }
    const ch = b.g !== sig();
    let nd = b.f;
    [...b.d].sort((p, q) => p.j - q.j).forEach((r) => {
      const x = JSON.parse(r.s), mine = x.src === "p9";
      if (r.K == null) {
        if (mine && (ch || dup(x))) nd = 1;
        else if (!dup(x)) add(r.k, x, r.j);
        return;
      }
      const f = Plan.find(r.u);
      if (!f || f[0] !== r.K || kx(f[2]) !== r.z) {
        if (mine && ch) nd = 1;
        return;
      }
      if (mine && ch) {
        if (r.K !== r.k) cut(f[2]);
        nd = 1;
        return;
      }
      cut(f[2]);
      add(r.k, x, r.j);
    });
    if (nd) p9();
    Plan.save();
  };
  const J0 = A.join, D0 = A.jdel;
  const leave = (i) => {
    const y = yof(i);
    if (y && y.done) return;
    const s = T9.snap(), n = TKR.findIndex((z) => z.id === "j" + i), q = n >= 0 ? TKR.splice(n, 1)[0] : null;
    MT.joined[i] = false;
    back(i);
    re();
    toast("참가를 취소했어요", () => {
      if (q) TKR.splice(n, 0, q);
      MT.joined[i] = true;
      T9.undo(s)();
    });
  };
  A.join = (i, sw) => {
    if (wd()) return J0(i, sw);
    i = +i;
    if (MT.joined[i]) return leave(i);
    if (!(typeof sw === "string" && sw) && jrn(i).length) return J0(i, sw);
    const a = all(), r = J0(i, sw), y = yof(i);
    if (!y) return r;
    const b = all(), d = [], k = iso(dadd(T0, JM[i].d));
    for (const u in a) {
      const p = a[u], q = b[u];
      if (!q) d.push({ u, k: p[0], j: p[3], s: p[2] });
      else if (q[0] !== p[0] || q[2] !== p[2]) d.push({ u, k: p[0], j: p[3], s: p[2], K: q[0], z: kx(q[1]) });
    }
    if (d.length || y.sw) {
      y.jb = { k, t: Date.now(), g: sig(), f: d.length ? 0 : 1, d };
      Plan.save();
    }
    return r;
  };
  const roomOf = (x, i) => TKR.find((z) => z.id === x.room) || TKR.find((z) => z.id === "j" + i) || (MT.joined[i] ? TKR.find((z) => !/^[jnr]\d/.test(z.id) && z.ph === x.p) : null);
  const cancel = (i, me) => {
    const x = JM[i], y = yof(i), live = !(y && y.done) && !gone(x), s = T9.snap(), jo = MT.joined[i], q = live ? roomOf(x, i) : null, q0 = q && { ...q }, had = q && MS[q.id], ln = ["me", `정모 취소, ${md(dadd(T0, x.d))} ${jt(x.t)}`, "방금", 0, 0, "x"];
    if (q) {
      if (!q.w) q.w = mem(q).slice(1);
      const M = MS[q.id] || (MS[q.id] = [[q.id === "hn" ? 3 : 1, q.l, q.t]]);
      M.push(ln);
      q.l = ln[1];
      q.t = "방금";
      if (!me) q.u = (q.u || 0) + 1;
    }
    x.off = 1;
    if (!x.mine) Z().of = [.../* @__PURE__ */ new Set([...Z().of || [], idk(x)])];
    if (live) {
      MT.joined[i] = false;
      back(i);
    }
    return () => {
      x.off = 0;
      if (!x.mine) Z().of = Z().of.filter((k) => k !== idk(x));
      MT.joined[i] = jo;
      if (q) {
        const M = MS[q.id], n = M.indexOf(ln);
        if (n >= 0) M.splice(n, 1);
        if (!had && M.length < 2) delete MS[q.id];
        for (const k in q) if (!(k in q0)) delete q[k];
        Object.assign(q, q0);
      }
      T9.undo(s)();
    };
  };
  A.jdel = (i) => {
    if (wd()) return D0(i);
    const u = cancel(+i, 1);
    stack = [{ n: "meet", p: {} }];
    paint("");
    toast("정모를 삭제했어요", u);
  };
  window.JCN = (i) => {
    const u = cancel(+i, 0);
    if (!$("#lv")) re();
    return u;
  };
  {
    let n = 0;
    const w = () => {
      const F = new Set(Z().of || []);
      if (!F.size) return;
      if (!JM.some((x) => x.ll) && ++n < 120) return setTimeout(w, 80);
      JM.forEach((x) => {
        if (!x.mine && F.has(idk(x))) x.off = 1;
      });
    };
    w();
  }
  window.JRAN = (i) => {
    const y = yof(i);
    return !!(y && y.done);
  };
  let U = null;
  const g = null;
  if (g) {
    const at = g[1].findIndex((x) => x[0] === "jm1");
    g[1].splice(at + 1, 0, ["jcan", "정모 취소 받음", () => {
      if (U) {
        const f = U;
        U = null;
        f();
      }
      closeSheet();
      tabgo("meet", "meet", { t: "talk" });
      WK7.demo();
      T9.redo();
      const i = JM.findIndex((x, q) => q < 7 && !x.mine && !x.off && x.d > 0 && !MT.joined[q] && jrn(q).length), j = i < 0 ? 0 : i;
      A.join(j, "sw");
      U = JCN(j);
      const t = $("#toast");
      if (t) t.className = "";
    }]);
  }
})();
