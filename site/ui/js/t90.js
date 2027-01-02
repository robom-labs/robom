window.WB5 = () => !!document.querySelector("#app.wide") && !window.W7ON;
const T9 = (() => {
  const K7 = "월화수목금토일", dw = (k) => dm(pd(k).getDay()), kd = (n) => iso(dadd(T0, n)), kn = (k, n) => iso(dadd(pd(k), n)), f5 = P9.f5;
  IC.walk = "M3 17h4V7h4v10h3v-5h3v5h4";
  IC.cup = "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.500 4.500M17 6h3c0 3-1.500 4.500-3.500 4.500M12 14v4M8.500 20h7";
  IC.grip = "M8 7h8M8 12h8M8 17h8";
  IC.moon2 = "M12 6v6l4 2";
  IC.timer = "M12 6a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM12 10v4M9.500 3h5M18.500 6.500l1-1";
  const st9 = () => S.p9 || (S.p9 = { L: [], n: 1 }), end9 = (x) => +pd(kn(mon(x.start), 7 * x.W.length)), onL = () => st9().L.filter((x) => x.st === "on" && !x.df).sort((a2, b) => end9(a2) - end9(b) || (a2.start < b.start ? -1 : a2.start > b.start ? 1 : a2.id - b.id)), on9 = () => onL()[0], df9 = () => st9().L.find((x) => x.df && x.st === "on"), pr9 = (id) => st9().L.find((x) => x.id === +id), wtL = () => st9().L.filter((x) => x.st === "wait").sort((a2, b) => a2.start < b.start ? -1 : 1), wt9 = () => wtL()[0], J9 = (w) => {
    const c = w.charCodeAt(w.length - 1);
    return c >= 44032 && (c - 44032) % 28 ? "이라고" : /[NLMR]$/.test(w) ? "이라고" : "라고";
  };
  const me9 = () => {
    const q = S.p9 && S.p9.L.find((x) => x.lv && x.st === "on");
    return q ? { ...S.me9 || {}, dist: q.p.dist, now: q.p.nv ? 0 : q.p.goal } : S.me9 || (S.me9 = { dist: 10, now: 0 });
  }, vd9 = () => {
    const m = me9();
    return m.now ? P9.v0(P9.DM[m.dist], m.now) : 0;
  };
  const g9 = (x) => x.k === "str" ? "s" : x.g || (x.id === FREE_ ? "x" : lib(x.id).g), NX12 = { e0: "회복런", t7: "파틀렉", e2: "스트라이드" }, nx12 = (x) => x && x.i && x.i.v && !document.querySelector("#app.wide") && NX12[x.i.v] || "", nm9 = (x) => nx12(x) ? nx12(x) : x.jm != null ? "정모" : x.race || x.mid ? x.n : x.k === "str" ? x.n : x.g ? P9.NM[x.g] : x.n;
  const C9 = { w: "--e", e: "--e", l: "--l", t: "--t", f: "--f", h: "--f", r: "--rc", z: "--rc", y: "--rc", s: "--s", x: "--x" }, ci9 = { w: "walk", e: "talk", l: "road", t: "swap", f: "bolt", h: "hill", r: "flag", z: "timer", y: "cup", s: "gym", x: "run" };
  const cv = (g) => `var(${C9[g] || "--e"})`;
  const til = (g, w = 44) => {
    const m = { r: "flag", z: "timer", y: "cup", w: "walk" };
    return m[g] ? `<span class="ztl" style="--c:${cv(g)};width:${w}px;height:${w}px">${ic(m[g], Math.round(w * 0.54))}</span>` : EZ.til(g === "x" ? "e" : g, w);
  };
  const sg9 = (x, vd = vd9()) => P9.segs(x.g, x.m, x.p0 ? 0 : vd, { i: x.i, d: x.dd || (pr9(x.pid) || { p: { dist: 10 } }).p.dist, run: x.run, fin: x.fin, rw: x.rw }) || (x.g === "t" && x.m > 14 && x.m < 20 && !document.querySelector("#app.wide") ? P9.segs("t", x.m, vd, { i: { v: "t1" }, d: x.dd || 10 }) : null);
  const tl = (t) => {
    if (N5.ph()) return N5.ck(t);
    const [h, m] = t.split(":").map(Number), w = h < 5 ? "밤" : h < 7 ? "새벽" : h < 11 ? "아침" : h < 14 ? "낮" : h < 18 ? "오후" : h < 21 ? "저녁" : "밤", q = h % 12 || 12;
    return `${w} ${q}시${m ? " " + m + "분" : ""}`;
  };
  const dl = (k) => {
    const n = diff(k);
    return n === 0 ? "오늘" : n === 1 ? "내일" : `${K7[dw(k)]}요일`;
  }, dle = (k) => diff(k) < 2 && diff(k) >= 0 ? dl(k) : dl(k) + "에", dfull = (k) => `${md(pd(k))} ${K7[dw(k)]}요일`, span = (a2, b) => `${md(pd(a2))} ~ ${md(pd(b))}`;
  const hm9 = (m) => {
    m = Math.round(m);
    return m < 60 ? m + "분" : `${Math.floor(m / 60)}시간${m % 60 ? " " + m % 60 + "분" : ""}`;
  };
  const HH = [30, 46, 62, 80, 100], bc = (n) => n === "rest" || n === "walk" ? "color-mix(in srgb,var(--mut) 42%,var(--bg))" : n === "run" ? "var(--e)" : cv(n);
  const oldS = (x) => segs(x.id, x.m).map((s) => ({ m: s.m, h: { e: 1, l: 1, t: 3, h: 4, f: 4, x: 0 }[s.c] ?? 1, n: s.c === "x" ? "rest" : s.c }));
  const sqs = (x, h = 30) => {
    if (window.WK9P && x.g) return WK9P.small(x, h);
    const F = x.g ? P9.flat(sg9(x)) : oldS(x);
    return `<span class="q9s" style="height:${h}px" aria-hidden="true">${F.map((s) => `<i style="flex:${Math.max(0.6, Math.sqrt(s.m))} 1 0;height:${HH[s.h]}%;background:${bc(s.n)}"></i>`).join("")}</span>`;
  };
  const tw = (s) => {
    const a2 = s.t.replace(/ [\d.]+분( \d+초)?$/, ""), b = s.m % 1 ? P9.ds(s.m) : P9.ds(s.m);
    return s.t.match(/^\d/) && !/분$/.test(s.t) ? [s.t, ""] : a2 === s.t && /^\d+분$/.test(s.t) ? [s.t, ""] : [a2, b];
  };
  const cell = (s) => {
    const [a2, b] = tw(s), k = Math.max(1, Math.sqrt(s.m));
    return `<span class="q9c" style="flex:${k} 1 0"><i style="height:${HH[s.h]}%;background:${bc(s.n)}"></i><b>${a2}</b>${b ? `<small>${b}</small>` : ""}</span>`;
  };
  const sqb = (x) => {
    if (window.WK9P && x.g) return WK9P.panel(x);
    const s = sg9(x);
    if (!s) return "";
    return `<div class="q9b">${s.L.map(cell).join("")}${s.rep > 1 ? `<span class="q9g" style="flex:${s.pair.reduce((q, z) => q + Math.max(1, Math.sqrt(z.m)), 0) + 0.6} 1 0"><em>${s.rep}회</em><span>${s.pair.map(cell).join("")}</span></span>` : s.rep ? s.pair.map(cell).join("") : ""}${(s.end || []).map(cell).join("")}</div>`;
  };
  const pb = (g, d, m) => {
    const b = P9.band(vd9(), g, d, m);
    return b ? N5.pr(b[0], b[1]) : "";
  };
  const lines = (x) => {
    if (window.WK9P && x.g) return "";
    if (x.i && x.i.v) return R9.lines(x);
    const s = sg9(x);
    if (!s) return "";
    const nov = x.g === "w" || !vd9(), d = x.dd || me9().dist, L = [...s.L.map((z) => [z, 1]), ...(s.pair || []).map((z, i) => [z, i && s.last ? s.rep - 1 : s.rep]), ...(s.end || []).map((z) => [z, 1])];
    return `<div class="l9">${L.map(([z, n]) => {
      const rest = z.n === "rest" || z.n === "walk", p = rest ? "걷기" : nov ? P9.FEEL[z.n === "run" ? "w" : z.n] : z.n === "h" ? P9.FEEL.h : "페이스 " + (x.rt && z.n === "z" ? P9.ms(x.rt / P9.DM[Math.floor(d)] * 1e3) : pb(z.n, d, z.m));
      const [a2, b] = tw(z);
      return `<div><i style="background:${bc(z.n)}"></i><b>${a2}${b ? " " + b : ""}${n > 1 ? ` <u>${n}번</u>` : ""}</b><span>${p}</span></div>`;
    }).join("")}</div>`;
  };
  const key9 = (x) => {
    if (!x.g) {
      const q = PH[x.n] || "";
      return q;
    }
    if (x.i && x.i.v) return R9.key(x);
    const s = sg9(x);
    if (!s) return "";
    if (x.g === "w") return P9.how(s, "w");
    if (x.rw && s.rep) return `달리기 25분, 걷기 5분, ${s.rep}회`;
    if (s.rep) {
      const b = x.g === "h" ? "" : pb(s.pair[0].n || x.g, x.dd || me9().dist, s.pair[0].m);
      return `${s.pair[0].t} ${s.rep}회${b && vd9() ? ", 페이스 " + b : ""}`;
    }
    if (x.rt) return `${(pr9(x.pid) || { p: {} }).p.dist > Math.floor(x.dd || 99) ? P9.DK[Math.floor(x.dd)] + " " : ""}목표 ${P9.hms(x.rt)}`;
    if (x.race) return "끝까지 달리는 날";
    if (x.fin && vd9() && s.L[1]) return `끝 ${Math.round(s.L[1].m)}분은 대회 페이스`;
    if ("zy".includes(x.g)) return x.g === "z" ? "힘껏 달려 새 기록 재기" : "끝까지 달리는 날";
    return vd9() ? "페이스 " + pb(x.g, x.dd || me9().dist) : P9.FEEL[x.g];
  };
  const src9 = (x) => x.src === "p9" && pr9(x.pid) ? `「${pr9(x.pid).name}」 ${x.wk + 1}주차` : x.jm != null ? "정모" : x.src === "one" ? "오늘만" : "직접 추가";
  const mon = (k) => kn(k, -dw(k)), w0 = (pr) => pr.lv ? kn(pr.start, -((dw(pr.start) + 1) % 7)) : mon(pr.start), wkS = (pr, i) => kn(w0(pr), 7 * i), wkN = (pr) => Math.max(0, Math.min(pr.W.length - 1, Math.floor(Math.round((pd(TODAY) - pd(w0(pr))) / 864e5) / 7))), ks7 = (pr, i) => Array.from({ length: 7 }, (_, d) => kn(wkS(pr, i), d));
  const tv = (x) => x.tu || x.race || x.mid || x.jm != null ? tl(x.t || "19:00") : "", tk9 = (x) => tv(x) ? x.t || "19:00" : x.k === "str" ? "19:01" : "19:00", jn = (...L) => L.filter(Boolean).join(", ");
  const its = (pr, i) => {
    const L = ks7(pr, i).flatMap((k) => (Plan.d[k] || []).filter((x) => x.src !== "p9" || hit(pr, x)).map((x) => ({ k, x }))), n = pr.W.length - 1;
    if (i === 0 || i === n) {
      const a2 = wkS(pr, 0), z = kn(wkS(pr, n), 6);
      for (const k of Object.keys(Plan.d).sort()) if (i === 0 && k < a2 || i === n && k > z) {
        for (const x of Plan.d[k]) if (mine(pr, x) && x.wk === i) L.push({ k, x });
      }
    }
    return L;
  }, mn9 = (x) => x.done && x.did || x.m;
  const mine = (pr, x) => x.src === "p9" && x.pid === pr.id, hit = (pr, x) => mine(pr, x) || !!(x.w2 && x.w2.some((w) => w[0] === pr.id));
  const org9 = (pr) => {
    const s = /* @__PURE__ */ new Set();
    for (const k in Plan.d) for (const x of Plan.d[k]) {
      if (mine(pr, x) && (x.done || x.hd || k < TODAY)) s.add(x.o);
      if (x.w2 && (x.done || x.hd || k < TODAY)) x.w2.forEach((w) => w[0] === pr.id && s.add(w[1]));
    }
    return s;
  }, wof = (pr, k) => Math.floor(Math.round((pd(k) - pd(w0(pr))) / 864e5) / 7), setw = (x, k) => {
    const pr = pr9(x.pid);
    if (pr && x.src === "p9") {
      const i = wof(pr, k);
      if (i >= 0 && i < pr.W.length) x.wk = i;
    }
  };
  function plan9(pr, i, ov) {
    if (pr.lv) return PG5.place(pr, i);
    const o = ov || pr.ov[i];
    if (!o || !o.tg || !Object.keys(o.tg).length || pr.mine) return plan9_(pr, i, ov);
    const B = {};
    plan9_(pr, i, {}).forEach((q) => B[q.k] = q.r.m);
    return plan9_(pr, i, ov).map((q) => {
      const b = B[q.k], n = { ...q.r };
      if (b && b !== n.m && (n.was || n.ex)) n.was = b;
      else delete n.was;
      return { ...q, r: n };
    });
  }
  function plan9_(pr, i, ov) {
    const p = pr.p, W = pr.W[i], o = ov || pr.ov[i] || {}, ks = ks7(pr, i), lock = {}, keep = [];
    ks.forEach((k, d) => (Plan.d[k] || []).forEach((x) => {
      if (x.k !== "run") return;
      if (x.src === "p9" && !(x.done || x.hd || k < TODAY)) return;
      keep.push(x);
      if (x.src === "p9" || !x.two) lock[d] = g9(x);
    }));
    let days = o.days || p.days;
    const base = W.R.length;
    if (o.days && !o.days.length) return [];
    pr.lost = 0;
    pr.lostn = [];
    const lo = pr.start > TODAY ? pr.start : TODAY, av = days.filter((d) => ks[d] >= lo && lock[d] == null);
    if (p.race && ks.includes(p.race.d)) days = days.filter((d) => ks[d] < p.race.d);
    let R2 = W.R.map((r, j) => ({ ...r, j })).filter((r) => !org9(pr).has(i + "." + r.j) && !(pr.cut || []).includes(i + "." + r.j));
    const fin9 = p.race && ks.includes(p.race.d) ? R2.find((r) => "zy".includes(r.g)) : null, mj = [];
    if (fin9) {
      R2 = R2.filter((r) => r !== fin9);
      const q = ks.indexOf(p.race.d);
      av.splice(0, av.length, ...av.filter((d) => d < q - 1));
      R2 = R2.slice(0, av.length).map((r) => q - Math.max(...av) <= 2 && P9.hard(r.g) ? { ...r, g: "e" } : r);
      if (p.race.d >= TODAY) mj.push({ k: p.race.d, r: { ...fin9, race: 1 } });
    }
    if (p.mid && ks.includes(p.mid.d)) {
      R2 = R2.filter((r) => !r.lg).map((r) => P9.hard(r.g) ? { ...r, g: "e", m: Math.min(r.m, 40) } : r);
      const md_ = ks.indexOf(p.mid.d);
      days = days.filter((d) => Math.abs(d - md_) > 0);
      av.splice(0, av.length, ...av.filter((d) => d !== md_));
    }
    const want = R2.length + Math.max(0, days.length - base), ld = o.ld || p.long;
    const pin = o.pin || {};
    let use = av;
    if (av.length > want) {
      const lgd = av.filter((d) => ld.includes(d)).pop(), pp = av.filter((d) => pin[d] != null);
      use = [.../* @__PURE__ */ new Set([...pp, ...lgd != null ? [lgd] : [], ...av])].slice(0, want);
    }
    if (!use.length || !R2.length && !pr.mine) return mj;
    const tmx = {};
    use.forEach((d) => {
      const m = o.mxd && o.mxd[d] || o.mx || p.mx && p.mx[d];
      if (m && m < 900) tmx[d] = m - wmn();
    });
    if (pr.mine) {
      if (o.ge) R2 = R2.map((r) => o.ge[r.j] ? { ...r, g: "e", i: null } : r);
      const tk = /* @__PURE__ */ new Set(), res = [], late = [];
      pr.lost = 0;
      pr.lostn = [];
      {
        const P = o.pin || {};
        for (const d in P) {
          const q = R2.find((z) => String(z.j) === String(P[d]));
          if (q && av.includes(+d) && !tk.has(+d)) {
            tk.add(+d);
            res.push([+d, q]);
            R2 = R2.filter((z) => z !== q);
          }
        }
      }
      R2.forEach((r) => {
        av.includes(r.d) && !tk.has(r.d) && (o.days || base === 7 || p.days).includes(r.d) ? (tk.add(r.d), res.push([r.d, r])) : late.push(r);
      });
      late.sort((x, y) => y.m - x.m).forEach((r) => {
        const f = av.filter((d) => !tk.has(d)), q = f.find((d) => !res.some(([e, z]) => Math.abs(e - d) < 2 && "lthf".includes(z.g) && "lthf".includes(r.g))) ?? f[0];
        if (q == null) {
          (pr.lostn = pr.lostn || []).push(P9.NM[r.g]);
          return pr.lost++;
        }
        tk.add(q);
        res.push([q, r]);
      });
      const G = o.tg || {}, O = org9(pr);
      for (const d in G) if (!tk.has(+d) && av.includes(+d)) {
        let n = 0;
        while (O.has(i + ".x" + n)) n++;
        O.add(i + ".x" + n);
        res.push([+d, { g: "e", m: +G[d], j: "x" + n }]);
      }
      return res.map(([d, r]) => {
        const t = +G[d];
        return { k: ks[d], r: t && t !== r.m ? t < r.m ? { ...P9.trim({ ...r, vd: vd9() }, t), ex: 1 } : { ...r, m: t, was: r.m, ex: 1 } : t ? { ...r, ex: 1 } : r };
      });
    }
    const PN = [];
    for (const d in pin) {
      const q = R2.find((z) => String(z.j) === String(pin[d]));
      if (q && use.includes(+d) && !PN.some((z) => z.j === q.j)) PN.push({ ...tmx[d] && !(o.tg && o.tg[d] != null) && q.m > tmx[d] && !"zy".includes(q.g) ? P9.trim(q, Math.max(q.g === "w" ? 20 : 15, tmx[d])) : q, d: +d });
    }
    const R22 = R2.filter((z) => !PN.some((q) => q.j === z.j)), u2 = use.filter((d) => !PN.some((q) => q.d === d)), lk = { ...lock };
    PN.forEach((q) => lk[q.d] = q.g);
    const O9 = org9(pr), out = aim(pr, o, [...PN, ...u2.length ? P9.place(R22, u2, { long: ld, lock: lk, nov: P9.novice(p), first: !i, tm: tmx }) : []].map((r) => {
      if (r.j == null) {
        let n = 0;
        while (O9.has(i + ".x" + n)) n++;
        O9.add(i + ".x" + n);
        r = { ...r, j: "x" + n };
      }
      return { k: ks[r.d], r: back9(pr, ks[r.d], r) };
    }));
    if (p.mid && ks.includes(p.mid.d) && p.mid.d >= TODAY && !keep.some((x) => x.mid)) out.push({ k: p.mid.d, r: { g: "y", m: f5(P9.tm(P9.DM[p.mid.k], P9.v0(P9.DM[p.dist], p.now)) / 60), j: 99, d: p.mid.k, mid: 1 } });
    const A9 = [...out, ...mj], hk = (k) => A9.some((q) => q.k === k && (P9.hard(q.r.g) || "lzy".includes(q.r.g))) || keep.some((x) => hot(x) && (Plan.d[k] || []).includes(x));
    mi9(pr, i, o, out);
    sw9_(o, out, mj, keep, ks);
    A9.splice(0, A9.length, ...out, ...mj);
    const nx_ = (q) => hk(kn(q.k, 1)) || hk(kn(q.k, -1)), DN = [];
    A9.forEach((q) => {
      if (P9.hard(q.r.g) && nx_(q)) {
        DN.push([q, q.r]);
        q.r = { ...q.r, g: "e" };
      }
    });
    DN.forEach(([q, r]) => {
      if (!nx_(q)) q.r = r;
      else (pr.nt = pr.nt || []).push(`${K7[dw(q.k)]} ${P9.NM[r.g]}, 힘든 날이 붙어 편하게로`);
    });
    return A9;
  }
  function sw9_(o, out, mj, keep, ks) {
    if (!o.pin || !Object.keys(o.pin).length) return;
    const fd = o.fd || {}, ht = (k, no) => [...out, ...mj].some((q) => q !== no && q.k === k && (P9.hard(q.r.g) || "lzy".includes(q.r.g))) || (Plan.d[k] || []).some((x) => hot(x) && !x.sk && (keep.includes(x) || !ks.includes(k))), cf = (k, no) => ht(kn(k, 1), no) || ht(kn(k, -1), no);
    out.forEach((q) => {
      if (!P9.hard(q.r.g) || fd[dw(q.k)] || !cf(q.k)) return;
      const z = out.find((z2) => z2.r.g === "e" && !z2.r.lg && !fd[dw(z2.k)] && !cf(z2.k, q));
      if (!z) return;
      const a2 = q.r, b = z.r, to = (x, y) => {
        const m = y.ex ? y.m : x.m, n = m < x.m ? P9.trim({ ...x, vd: vd9() }, m) : { ...x, m };
        delete n.ex;
        delete n.was;
        return y.ex ? { ...n, ex: 1 } : n;
      };
      q.r = to(b, a2);
      z.r = to(a2, b);
    });
  }
  function mi9(pr, i, o, out) {
    const M = pr.p.mi, W = pr.W[i];
    if (!M || i <= (pr.p.miw || 0) || W.ez || W.t || o.kf || o.tg && Object.keys(o.tg).length || out.some((q) => "zy".includes(q.r.g))) return;
    const s = wkS(pr, i), T = (w) => {
      let n = 0;
      for (let d = 0; d < 7; d++) for (const x of Plan.d[kn(w, d)] || []) if (x.k === "run" && !x.sk && (x.done || kn(w, d) >= TODAY)) n += mn9(x);
      return n;
    }, h0 = Math.max(150, pr.W[0].R.reduce((q, r) => q + r.m, 0));
    let p4 = 0;
    for (let n = 1; n <= 4; n++) p4 = Math.max(p4, T(kn(s, -7 * n)));
    const lim = Math.min(p4 * (p4 > 150 ? 1.1 : 1.15), h0 * (pr.p.dist >= 21 ? 2 : 1.5)), own = T(s);
    Object.keys(M).sort((a2, b) => M[b] - M[a2]).forEach((d) => {
      const q = out.find((z) => dw(z.k) === +d);
      if (!q || q.r.g === "w" || q.r.m >= M[d]) return;
      const L = out.filter((z) => z !== q && z.r.lg)[0], top = Math.min(M[d], P9.hard(q.r.g) ? 60 : L ? L.r.m : 999, q.r.m + lim - own - out.reduce((n, z) => n + z.r.m, 0)), m = Math.floor(top / 5) * 5;
      if (m > q.r.m) q.r = { ...q.r, m };
    });
  }
  function aim(pr, o, out) {
    const p = pr.p, nov = P9.novice(p), vd = vd9(), zy = (q) => "zy".includes(q.r.g), sum = () => out.reduce((s, q) => s + q.r.m, 0), tg = o.tg || {}, ex = Object.keys(tg).map(Number), s0 = sum();
    pr.nt = [];
    pr.up = 0;
    if (o.kf && !ex.length) out.forEach((q) => {
      if ("el".includes(q.r.g) && q.r.m > 25) {
        const m = Math.max(20, f5(q.r.m * o.kf));
        if (m < q.r.m) q.r = { ...q.r, m, was: q.r.m };
      }
    });
    if (!ex.length) return out;
    const lim = lim9(out.length ? mon(out[0].k) : 0);
    ex.forEach((d) => {
      const q = out.find((z) => dw(z.k) === d);
      if (!q || zy(q)) return;
      const m = +tg[d], x = q.r;
      if (m <= x.m) {
        q.r = m < x.m ? { ...P9.trim({ ...x, vd }, m), ex: 1 } : { ...x, ex: 1 };
        return;
      }
      const L = out.find((z) => z.r.lg && z !== q && !zy(z));
      if (!nov && L && !ex.includes(dw(L.k)) && m > L.r.m) {
        const b = L.r, h = P9.hard(x.g);
        q.r = { ...b, m, was: x.m, lg: 1, ex: 1, ...b.fin ? { fin: Math.min(40, f5(m * 0.2)) } : {} };
        const y = { ...x, was: b.m, m: h ? x.m : Math.min(45, b.m, Math.max(30, x.m)) };
        delete y.lg;
        L.r = y;
      } else q.r = { ...x, m, was: x.m, ex: 1 };
    });
    {
      const B = out.filter((q) => !zy(q)).sort((a2, b) => b.r.m - a2.r.m)[0], L = out.find((q) => q.r.lg && !zy(q));
      if (!nov && B && L && B !== L && B.r.m > L.r.m && B.r.g === "e" && L.r.g === "l") {
        const f = L.r.fin;
        B.r = { ...B.r, g: "l", lg: 1, ...f ? { fin: Math.min(40, f5(B.r.m * 0.2)) } : {} };
        L.r = { ...L.r, g: "e" };
        delete L.r.lg;
        delete L.r.fin;
      }
    }
    out.forEach((q) => {
      if (q.r.ex && !nov && "le".includes(q.r.g) && q.r.m > lim && q.r.m >= 60) {
        q.r = { ...q.r, rw: 1 };
        delete q.r.fin;
      }
    });
    let n = 0;
    while (sum() > s0 * 1.1 && sum() > s0 + 10 && n++ < 80) {
      const z = out.filter((q) => !q.r.ex && !q.r.lg && q.r.g === "e" && q.r.m > 20).sort((a2, b) => b.r.m - a2.r.m)[0];
      if (!z) break;
      z.r = { ...z.r, was: z.r.was || z.r.m, m: z.r.m - 5 };
    }
    pr.up = sum() > s0 * 1.25 && sum() > s0 + 25 ? 1 : 0;
    return out;
  }
  const back9 = (pr, k, r) => {
    const z = pr.rz;
    if (!z || "zy".includes(r.g)) return r;
    const n = Math.round((pd(k) - pd(z.at)) / 864e5), f = n < 0 ? 1 : n < 7 ? z.k[0] : n < 14 ? z.k[1] : 1;
    let q = r;
    if (z.st && q.i != null) q = { ...q, i: Math.max(0, q.i - z.st) };
    if (P9.hard(q.g) && n < z.hd) q = { ...q, g: "e" };
    return f < 1 ? P9.trim(q, Math.max(q.g === "w" ? 20 : 15, f5(q.m * f))) : q;
  };
  const last9 = () => Object.keys(Plan.d).filter((k) => k <= TODAY && Plan.d[k].some((x) => x.k === "run" && x.done)).sort().pop();
  const rest9 = () => {
    const pr = on9(), l = last9();
    if (!l) return null;
    const n = -diff(l);
    if (n < 7 || pr && pr.rz && diff(pr.rz.at) > -14 || S.rk9 === l) return null;
    if (n < 14) {
      const ms = Object.keys(Plan.d).filter((k) => k > l && k < TODAY).reduce((s, k) => s + Plan.d[k].filter((x) => x.k === "run" && !x.done).length, 0);
      if (ms < 2) return null;
    }
    return { n, l, pr, t: n < 14 ? 0 : n < 28 ? 1 : 2 };
  };
  const restC = () => {
    const r = rest9();
    if (!r || r.pr && r.pr.mine) return "";
    if (!r.pr) return r.n < 14 ? "" : `<div class="rs9"><b>${r.n}일 만이에요</b><p>편하게 짧게부터</p></div>`;
    const B = r.t === 0 ? [["ez", "가볍게 다시 시작"], ["keep", "그대로"]] : r.t === 1 ? [["ez", "가볍게 다시 시작"], r.pr.p.race ? ["goal", "목표 바꾸기"] : ["late", "끝나는 날 2주 뒤로"]] : [["new", "새로 짜기"]];
    return `<div class="rs9"><b>${r.n}일 만이에요</b><p>${r.t === 0 ? "첫 주는 3분의 2만" : r.t === 1 ? "첫 주는 절반, 다음 주는 4분의 3" : "지금 몸에 맞춰 다시"}</p><div class="ef9">${B.map(([k, n], i) => `<button class="btn ${i ? "gh" : ""}" ${a("rst9", k)}>${n}</button>`).join("")}</div></div>`;
  };
  A.rst9 = (k) => {
    const r = rest9();
    if (!r) return;
    const s = snap(), pr = r.pr;
    if (k === "new" || k === "goal") {
      A.new9();
      return;
    }
    S.rk9 = r.l;
    if (k === "as") {
      Plan.save();
      return;
    }
    if (k === "keep") pr.rz = { at: TODAY, k: [1, 1], hd: 5, st: 0 };
    else {
      pr.rz = { at: TODAY, k: r.t ? [0.5, 0.75] : [2 / 3, 1], hd: r.t ? 10 : 5, st: r.t ? 2 : 1 };
      if (k === "late") {
        pr.start = kn(pr.start, 14);
        if (pr.p.mid) 0;
      }
    }
    fill9(pr);
    redo();
    const n = nxt9(pr);
    say9((k === "keep" ? "그대로 가요. 빠른 훈련만 5일 뒤부터" : k === "late" ? `${dfull(kn(wkS(pr, pr.W.length - 1), 6))}에 끝나요` : "가볍게 시작해요") + (n ? `. 다음은 ${nm9(n.x)} ${n.x.m}분` : ""), undo(s));
  };
  const wset = (w, c) => {
    const s = snap(), o = { ...S.wu9 }, b = {}, pr = on9();
    for (const k in Plan.d) Plan.d[k].forEach((x) => b[x.wk + "." + x.j] = x.m);
    S.wu9 = { w, c };
    if (!pr || !pr.p.mx && !Object.values(pr.ov).some((v) => v.mx)) return redo();
    fill9(pr);
    let n = 0, m = 0;
    for (const k in Plan.d) if (k >= TODAY) Plan.d[k].forEach((x) => {
      if (mine(pr, x) && b[x.wk + "." + x.j] !== x.m) {
        n++;
        m = x.m;
      }
    });
    redo();
    if (n) say9(`준비 ${w}분, 마무리 ${c}분. 앞날 ${n}번도 ${m}분으로`, () => {
      S.wu9 = o;
      undo(s)();
    });
  };
  const wmn = () => (S.wu9 = S.wu9 || { w: 5, c: 5 }).w + S.wu9.c;
  const mk9 = (pr, i, k, r) => {
    const o = pr.ov[i] || {}, p = pr.p;
    return { ...Plan.mk("run", P9.LID[r.g], r.m, "p9"), n: P9.NM[r.g], g: r.g, pid: pr.id, wk: i, j: r.j, o: i + "." + r.j, ...r.race ? { t: p.race.t || "09:00" } : r.mid ? { t: "09:00" } : o.td && o.td[dw(k)] ? { t: o.td[dw(k)], tu: 1, al: [30] } : {}, ...r.i != null ? { i: r.i } : {}, ...r.run ? { run: r.run } : {}, ...r.fin ? { fin: r.fin } : {}, ...r.d != null && "zy".includes(r.g) ? { dd: pr.W[i].R.find((z) => z.j === r.j || z.lg)?.d || p.dist } : {}, ...r.lg ? { lg: 1 } : {}, ...r.race ? { race: 1, n: "대회 " + P9.DK[p.dist], dd: p.dist } : {}, ...r.mid ? { mid: 1, dd: r.d, n: "중간 대회" } : {}, ...r.was && (pr.ov[i] || pr.rz) ? { was: r.was } : {}, ...r.rt ? { rt: r.rt } : {}, ...r.rw ? { rw: 1 } : {}, ...r.ex ? { me: 1 } : {}, ...r.ev ? { ev: 1 } : {}, ...P9.novice(p) ? { p0: 1 } : {} };
  };
  const fz9 = (k) => !!window.NM7 && NM7.on(k); // 손으로 숫자를 적은 주는 다시 짜지 않는다(374)
  const fill9 = (pr) => {
    const L = [...onL(), ...wtL()];
    if (pr && !L.includes(pr)) L.push(pr);
    for (const k in Plan.d) if (k >= TODAY) if (!fz9(k)) Plan.d[k] = Plan.d[k].filter((x) => !(x.src === "p9" && !x.done && !x.hd && L.some((p) => p.id === x.pid)));
    L.forEach(fil1);
    if (window.WK7 && WK7.cl) WK7.cl();
    merge9();
    guard();
    tsort();
    Plan.save();
  };
  function fil1(pr) {
    for (const k in Plan.d) if (k >= TODAY && !fz9(k)) Plan.d[k] = Plan.d[k].filter((x) => !(mine(pr, x) && !x.done && !x.hd));
    pr.W.forEach((_, i) => {
      if (kn(wkS(pr, i), 6) < TODAY || fz9(wkS(pr, i))) return;
      plan9(pr, i).forEach(({ k, r }) => {
        if (pr.nx && pr.nx[k]) return; // 통째로 지운 주의 마지막 하루: 다시 채우지 않는다(373)
        (Plan.d[k] = Plan.d[k] || []).push(mk9(pr, i, k, r));
      });
      str9(pr, i);
    });
    for (const k of Object.keys(Plan.d).sort()) if (k >= TODAY) Plan.d[k].forEach((x) => {
      if (mine(pr, x) && !x.dx && !x.hd && !x.done && !pr.mine && !pr.lv && P9.hard(x.g) && [1, -1].some((n) => (Plan.d[kn(k, n)] || []).some((y) => y !== x && hot(y) && !y.sk && (y.pid === x.pid || y.src !== "p9" || y.done || y.hd)))) {
        x.g = "e";
        x.n = P9.NM.e;
        x.id = P9.LID.e;
        delete x.i;
      }
    });
  }
  function str9(pr, i) {
    const H = pr.W[i].H;
    if (!H || !H.length) return;
    const ks = ks7(pr, i), lo = pr.start > TODAY ? pr.start : TODAY, O = org9(pr), C = pr.cut || [];
    H.forEach((h) => {
      const o = i + "." + h.j;
      if (O.has(o) || C.includes(o)) return;
      const st = (k2) => (Plan.d[k2] || []).some((x) => x.k === "str" && mine(pr, x)), k = ks[h.d] >= lo ? ks[h.d] : ks.find((q, d) => d > h.d && q >= lo && !st(q) && !H.some((z) => z.d === d));
      if (k) (Plan.d[k] = Plan.d[k] || []).push({ ...Plan.mk("str", h.id, h.m, "p9"), pid: pr.id, wk: i, j: h.j, o });
    });
  }
  function merge9() {
    const P = [...onL(), ...wtL()];
    st9().L.forEach((p) => {
      delete p.mg;
      delete p.mq;
    });
    if (P.length < 2) return;
    const rk = (x) => P.findIndex((p) => p.id === x.pid), pf = (x) => x.src === "p9" && x.k === "run" && rk(x) >= 0, fx = (x) => x.done || x.hd || x.race || x.mid || "zy".includes(x.g || "-") || (pr9(x.pid) || {}).mine, day = (k) => (Plan.d[k] || []).filter((x) => x.k === "run" && !x.sk), L7 = (w) => Array.from({ length: 7 }, (_, i) => kn(w, i)), mn = (x) => x.done && x.did || x.m, fill = (to, x) => {
      to.w2 = [...to.w2 || [], [x.pid, x.o, x.m], ...x.w2 || []];
    }, drop = (k, x) => {
      Plan.d[k] = Plan.d[k].filter((y) => y !== x);
    }, ez = (x, m) => {
      if (!P9.hard(x.g) && !x.lg && x.m <= m) return;
      x.g = x.g === "w" ? "w" : "e";
      x.n = P9.NM[x.g];
      x.id = P9.LID[x.g];
      x.m = Math.min(x.m, m);
      delete x.i;
      delete x.lg;
      delete x.fin;
      delete x.rw;
      delete x.full;
      x.mx = 1;
    };
    const nbr = (k, x) => [1, -1].some((d) => {
      const q = kn(k, d);
      return day(q).some((y) => y !== x && hot(y) && (!P9.hard(y.g) || fx(y) || !pf(y) || rk(y) <= rk(x) || q < mon(k)));
    }), own = (x) => {
      const p = pr9(x.pid), o = p.ov[x.wk] || {};
      return x.me || p.p.mx || o.mx || o.mxd || o.pin || o.tg || o.fd;
    }, mov = (z, Z) => {
      if (own(z.x)) return false;
      const q = Z().filter((e) => e.x !== z.x && e.k !== z.k && !fx(e.x) && !e.x.lg && e.x.g === "e" && !own(e.x) && day(e.k).length === 1 && !nbr(e.k, z.x)).sort((a2, b) => (a2.x.pid !== z.x.pid) - (b.x.pid !== z.x.pid) || (a2.k < b.k ? -1 : 1))[0];
      if (!q) return false;
      drop(z.k, z.x);
      drop(q.k, q.x);
      (Plan.d[q.k] = Plan.d[q.k] || []).push(z.x);
      (Plan.d[z.k] = Plan.d[z.k] || []).push(q.x);
      return true;
    };
    const was = {};
    P.forEach((p) => was[p.id] = 0);
    for (const k in Plan.d) if (k >= TODAY) day(k).forEach((x) => {
      if (pf(x) && !x.done) was[x.pid] += x.m;
    });
    const e0 = P.map((p) => p.W.length ? kn(wkS(p, p.W.length - 1), 6) : TODAY).sort().pop(), tot = (w) => L7(w).reduce((s, k) => s + day(k).reduce((q, x) => q + (k < mon(TODAY) && !x.done ? 0 : mn(x)), 0), 0);
    let h0 = Math.max(150, ...P.map((p) => p.W[0] ? p.W[0].R.reduce((q, r) => q + r.m, 0) : 0));
    for (let i = 1; i <= 4; i++) h0 = Math.max(h0, tot(kn(mon(TODAY), -7 * i)));
    let pl = null;
    for (let i = -8; i < 0; i++) day(kn(mon(TODAY), i)).forEach((x) => x.lg && x.done && (pl = kn(mon(TODAY), i)));
    for (let w = mon(TODAY); w <= e0; w = kn(w, 7)) {
      const K = L7(w), Z = () => K.filter((k) => k >= TODAY).flatMap((k) => day(k).filter(pf).map((x) => ({ k, x }))), act = P.filter((p) => mon(p.start) <= w && kn(wkS(p, p.W.length - 1), 6) >= w);
      P.forEach((p) => {
        const R2 = kn(wkS(p, p.W.length - 1), 6);
        Z().forEach((z) => {
          const d = Math.round((pd(z.k) - pd(R2)) / 864e5);
          if (z.x.pid !== p.id && d > 0 && d <= 7 && !fx(z.x)) {
            ez(z.x, 30);
            if (pr9(z.x.pid).start > R2) z.x.rc = 1;
          }
        });
      });
      if (new Set(Z().map((z) => z.x.pid)).size < 2) continue;
      act.forEach((p) => {
        const i = Math.round((pd(w) - pd(mon(p.start))) / 6048e5), W = p.W[i], R2 = Z().find((z) => z.x.pid === p.id && (z.x.race || z.x.mid || "zy".includes(z.x.g || "-")));
        if (!(W && W.t || R2)) return;
        if (R2) for (let q = 1; q <= 3; q++) {
          const kk = kn(R2.k, -q);
          if (kk >= TODAY) day(kk).filter(pf).forEach((x) => {
            if (x.pid !== p.id && !fx(x)) ez(x, q === 1 ? 20 : 30);
          });
        }
        Z().forEach((z) => {
          if (z.x.pid === p.id || fx(z.x)) return;
          const d = R2 ? Math.round((pd(R2.k) - pd(z.k)) / 864e5) : 9;
          ez(z.x, d === 1 ? 20 : d === 2 || d === 3 ? 30 : 45);
        });
      });
      K.forEach((k) => {
        if (k < TODAY) return;
        let D2 = day(k).filter(pf);
        if (new Set(D2.map((x) => x.pid)).size > 1) {
          const H = D2.filter((x) => P9.hard(x.g) && !fx(x)).sort((a2, b) => rk(a2) - rk(b)), oth = D2.some((x) => !P9.hard(x.g) && (x.lg || fx(x)));
          (oth ? H : H.slice(1)).forEach((x) => mov({ k, x }, Z));
          D2 = day(k).filter(pf);
        }
        while (new Set(D2.map((x) => x.pid)).size > 1 && D2.length > 1) {
          const v = (x) => (fx(x) ? 8 : 0) + (x.lg ? 4 : P9.hard(x.g) ? 2 : 0);
          D2.sort((a3, b2) => v(b2) - v(a3) || (P9.hard(a3.g) && P9.hard(b2.g) ? rk(a3) - rk(b2) : 0) || b2.m - a3.m || rk(a3) - rk(b2));
          const a2 = D2[0], b = D2[D2.length - 1];
          if (b.done || b.hd || b.race || (pr9(b.pid) || {}).mine) break;
          fill(a2, b);
          drop(k, b);
          D2 = day(k).filter(pf);
        }
      });
      {
        const Y = Z().filter((z) => "zy".includes(z.x.g || "-") && !z.x.done);
        if (Y.length > 1) {
          Y.sort((a2, b) => !!b.x.race - !!a2.x.race || b.x.m - a2.x.m);
          Y.slice(1).forEach((z) => {
            if (!z.x.race && !z.x.hd && z.x.pid !== Y[0].x.pid) {
              fill(Y[0].x, z.x);
              drop(z.k, z.x);
            }
          });
        }
      }
      let G = Z().filter((z) => z.x.lg && "lew".includes(z.x.g) && !z.x.done);
      if (G.length > 1) {
        const top = [...G].sort((a2, b) => !!fx(b.x) - !!fx(a2.x) || b.x.m - a2.x.m || rk(a2.x) - rk(b.x))[0], ld = [...G].sort((a2, b) => rk(a2.x) - rk(b.x))[0];
        G.forEach((z) => {
          if (z !== top && !fx(z.x)) ez(z.x, 45);
        });
        if (ld !== top && !fx(ld.x) && !fx(top.x)) {
          drop(ld.k, ld.x);
          drop(top.k, top.x);
          Plan.d[ld.k].push(top.x);
          Plan.d[top.k].push(ld.x);
          [ld.k, top.k] = [top.k, ld.k];
        }
        G = [top];
      }
      if (G.length && pl && (pd(G[0].k) - pd(pl)) / 864e5 < 5 && !fx(G[0].x) && rk(G[0].x)) ez(G[0].x, 45);
      const g1 = Z().find((z) => z.x.lg);
      if (g1) pl = g1.k;
      const hardn = () => {
        const n = new Set(Z().map((z) => z.k)).size, H = Z().filter((z) => P9.hard(z.x.g)).sort((a2, b) => !!fx(b.x) - !!fx(a2.x) || rk(a2.x) - rk(b.x) || (a2.k < b.k ? -1 : 1));
        let hc = 0;
        const top = n >= 5 && !act.some((p) => P9.zero(p.p) && Math.round((pd(w) - pd(mon(p.start))) / 6048e5) < 8) ? 2 : 1;
        H.forEach((z) => {
          if (fx(z.x)) return hc++;
          if (hc >= top || nbr(z.k, z.x) && !mov(z, Z)) ez(z.x, 45);
          else hc++;
        });
      };
      hardn();
      while (new Set(K.filter((k) => day(k).length)).size > 6) {
        const q = Z().filter((z) => !fx(z.x) && !z.x.lg).sort((a2, b) => P9.hard(a2.x.g) - P9.hard(b.x.g) || rk(b.x) - rk(a2.x) || a2.x.m - b.x.m)[0];
        if (!q) break;
        drop(q.k, q.x);
        const t = Z().filter((z) => z.x.pid !== q.x.pid).sort((a2, b) => b.x.m - a2.x.m)[0];
        t && fill(t.x, q.x);
      }
      let p4 = 0;
      for (let i = 1; i <= 4; i++) p4 = Math.max(p4, tot(kn(w, -7 * i)));
      const zr = act.some((p) => P9.zero(p.p));
      p4 = zr ? p4 || tot(w) : Math.max(p4, h0);
      const tpr = act.map((p) => {
        const i = Math.round((pd(w) - pd(mon(p.start))) / 6048e5), W = p.W[i];
        return W && W.t ? [p, [0.55, 0.8, 0.9][Math.min(2, p.W.length - 1 - i)]] : 0;
      }).filter(Boolean).sort((a2, b) => a2[1] - b[1])[0], lead = tpr ? tpr[0] : act[0], li = lead ? Math.round((pd(w) - pd(mon(lead.start))) / 6048e5) : 0, le = lead && lead.W[li] && lead.W[li].ez, own2 = Z().filter((z) => lead && z.x.pid === lead.id).reduce((q, z) => q + z.x.m, 0), big = act.some((p) => p.p.dist >= 21 && p.p.aim !== "go");
      const cut_ = le || tpr, lim = Math.max(tpr || le ? own2 : Math.min(own2, Math.max(172, p4 * 1.13)), Math.min(zr && !tpr && !le ? Math.max(p4 * 1.15, p4 + 20) : p4 * (tpr ? tpr[1] : le ? 0.85 : p4 > 150 ? 1.1 : 1.15), h0 * (big ? 2 : 1.5)));
      let g = 0;
      const low2 = () => Z().filter((z) => !fx(z.x) && !z.x.lg && lead && z.x.pid !== lead.id);
      while (tot(w) > lim + 2 && g++ < 200) {
        const E = low2().filter((z) => !P9.hard(z.x.g) && z.x.m > 20).sort((a2, b) => b.x.m - a2.x.m)[0];
        if (E) {
          E.x.m = Math.max(20, E.x.m - 5);
          E.x.mx = 1;
          continue;
        }
        const D2 = low2().sort((a2, b) => P9.hard(a2.x.g) - P9.hard(b.x.g) || rk(b.x) - rk(a2.x))[0];
        if (D2) {
          if (P9.hard(D2.x.g)) {
            const m = D2.x.m;
            D2.x.lg = 0;
            ez(D2.x, m);
            continue;
          }
          drop(D2.k, D2.x);
          if (zr) {
            const t = Z().filter((z) => z.x.pid !== D2.x.pid).sort((a2, b) => b.x.m - a2.x.m)[0];
            t && fill(t.x, D2.x);
          }
          continue;
        }
        const B = Z().find((z) => !fx(z.x) && z.x.lg && lead && z.x.pid !== lead.id && (z.x.m > 45 || cut_));
        if (B) {
          if (B.x.m > (cut_ ? 20 : 45)) B.x.m -= 5;
          else drop(B.k, B.x);
          continue;
        }
        const Q = !tpr && tot(w) > Math.max(150, p4 * (p4 > 150 ? 1.1 : 1.15)) + 2 && Z().filter((z) => !fx(z.x) && !z.x.lg && !P9.hard(z.x.g) && z.x.m > 20).sort((a2, b) => b.x.m - a2.x.m)[0];
        if (!Q) break;
        Q.x.m = Math.max(20, Q.x.m - 5);
        Q.x.mx = 1;
      }
      hardn();
    }
    const now = {};
    P.forEach((p) => now[p.id] = 0);
    for (const k in Plan.d) if (k >= TODAY) day(k).forEach((x) => {
      if (pf(x) && !x.done) {
        now[x.pid] += x.m;
        (x.w2 || []).forEach((w) => {
          if (now[w[0]] != null) now[w[0]] += Math.min(x.m, w[2]);
        });
      }
    });
    P.forEach((p) => {
      p.mg = was[p.id] ? Math.min(1, now[p.id] / was[p.id]) : 1;
      p.mq = was[p.id] ? Math.min(1, lef9(p) / was[p.id]) : 1;
    });
  }
  const wgt = (pr, x) => {
    const g = (o) => {
      const [i, j] = String(o || "").split(".");
      return ((pr.W[i] || { R: [] }).R[j] || {}).g;
    }, f = (o) => P9.hard(g(o) || "e") && !P9.hard(x.g || "e") ? 0.5 : 1, m = mn9(x);
    let v = mine(pr, x) ? m * f(x.o) : 0;
    (x.w2 || []).forEach((w) => {
      if (w[0] === pr.id) v += Math.min(m, w[2]) * f(w[1]);
    });
    return v;
  }, lef9 = (pr) => {
    let v = 0;
    for (const k in Plan.d) if (k >= TODAY) Plan.d[k].forEach((x) => {
      if (x.k === "run" && !x.done && !x.sk && hit(pr, x)) v += wgt(pr, x);
    });
    return v;
  };
  const tsort = () => {
    for (const k in Plan.d) Plan.d[k].sort((a2, b) => !!b.done - !!a2.done || tk9(a2).localeCompare(tk9(b)) || (a2.k === "str") - (b.k === "str") || (a2.src !== "p9") - (b.src !== "p9"));
  };
  function guard() {
    const ds = Object.keys(Plan.d).sort(), H = [];
    const mx0 = Math.max(30, ...onL().map((z) => z.p.max || 0));
    st9().L.forEach((z) => {
      if ((z.st === "on" || z.st === "wait") && !z.mine && !z.rz && z.p.max) H.push([z.start, z.p.max]);
    });
    for (const k of ds) for (const x of Plan.d[k]) {
      if (x.k !== "run") continue;
      if (k < TODAY && !x.done) continue;
      if (k >= TODAY && x.src === "p9" && !x.done && !x.me && !x.dx && !(pr9(x.pid) || {}).mine && !(pr9(x.pid) || {}).lv && "le".includes(x.g) && !x.p0) {
        const w = x.full || x.m, b = Math.max(0, ...H.filter((h) => h[0] >= kn(k, -30) && h[0] <= k).map((h) => h[1])) || mx0, cap = Math.max(b + 5, f5(b * 1.1));
        if (w > cap) {
          x.full = w;
          x.m = cap;
        } else if (x.full) {
          x.m = x.full;
          delete x.full;
        }
      }
      H.push([k, x.done && x.did || x.m]);
    }
  }
  const hot = (x) => x.k === "run" && (P9.hard(g9(x)) || "lzy".includes(g9(x))), low = (x) => x.k === "str" && /\.(glute|quad|ham|hip|leg|calf)/.test(x.id) && x.m >= 20;
  const runs = (k, u) => (Plan.d[k] || []).filter((x) => x.k === "run" && x.u !== u && !x.sk);
  const dn9 = (k) => Math.abs(diff(k)) < 7 ? dl(k) : dfull(k);
  function risk(x, k, ds = []) {
    if (!$(".wide")) return "";
    const o = (n) => (Plan.d[kn(k, n)] || []).filter((y) => y.u !== x.u && !y.sk);
    if (hot(x)) {
      for (const n of [-1, 1]) if (o(n).some(hot) || ds.includes(kn(k, n))) return `${(n < 0 ? [kn(k, -1), k] : [k, kn(k, 1)]).map(dn9).join(", ")} 빠른 날 연속`;
      if (o(-1).some(low)) return `${e9(dn9(kn(k, -1)))} 하체 운동이 있어요`;
    }
    if (low(x) && o(1).some(hot)) return `${e9(dn9(kn(k, 1)))} 빠른 훈련이 있어요`;
    return "";
  }
  const bg9 = () => {
    const pr = on9(), v = !vd9() || pr && !pr.mine && P9.novice(pr.p);
    return !!v && !Object.keys(Plan.d).some((k) => k <= TODAY && k >= kd(-60) && Plan.d[k].some((x) => x.k === "run" && x.done && g9(x) !== "w" && (x.did || x.m) >= 30));
  };
  const lng9 = (to) => Math.max(bg9() ? 20 : 30, ((z) => z && z.lv && !z.p.nv && z.p.max || 0)(on9()), (S.me9 || {}).max || 0, ...Object.keys(Plan.d).filter((k) => k >= kd(-30) && k <= (to > TODAY ? to : TODAY)).flatMap((k) => Plan.d[k].filter((y) => y.k === "run" && (y.done || k > TODAY && k < to && y.src === "p9" && y.lg && !y.me)).map((y) => y.done && y.did || y.m))), lim9 = (to) => {
    const l = lng9(to);
    return Math.floor(Math.max(l + 5, f5(l * 1.1)) / 5) * 5;
  };
  const kl9 = () => !!((S.me9 || {}).max || (last9() || "") >= kd(-30)), lnw = () => kl9() ? `최근 가장 긴 ${hm9(lng9())}보다 많이 길어요` : vd9() ? "많이 길어요" : "처음에는 길어요";
  const bgL = () => {
    const p = on9();
    return !$(".wide") && p && p.lv && p.p.nv && (p.p.run || 1.5) < 30 ? p.p.run || 1.5 : lng9();
  };
  const ez9 = () => {
    if (!bg9()) return { id: "이지런", m: 30 };
    const pr = on9(), n = pr && nxt9(pr), q = n && n.x.g === "w" && n.x.run || 1;
    return { id: P9.LID.w, m: pr && pr.lv && pr.p.nv && pr.p.mn || P9.wmin(q), g: { g: "w", run: q, n: P9.NM.w, p0: 1 } };
  };
  const capd = (x, k) => {
    const pr = pr9(x.pid);
    if (!pr || x.src !== "p9" || x.k === "str" || x.race || x.mid || "zy".includes(x.g || "-")) return 0;
    const o = pr.ov[wof(pr, k)] || {}, d = dw(k), m = o.mxd && o.mxd[d] || o.mx || pr.p.mx && pr.p.mx[d];
    return m && m < 900 ? Math.max(10, m - wmn()) : 0;
  };
  const cut0 = (x, k) => {
    const c = capd(x, k);
    if (!c || x.m <= c) return null;
    const o = { m: x.m, g: x.g, n: x.n, id: x.id, i: x.i, was: x.was }, z = P9.trim({ g: x.g, m: x.m, i: x.i, vd: vd9(), dd: x.dd }, c);
    x.was = x.was || x.m;
    x.m = z.m;
    if (z.g !== x.g) {
      x.wg = x.g;
      x.g = z.g;
      x.n = P9.NM[z.g];
      x.id = P9.LID[z.g];
    }
    x.me = 1;
    return o;
  }, keep9 = (u, o, s) => [`${o.m}분 그대로`, () => {
    const x = F9(u)[2];
    Object.assign(x, o);
    if (o.was == null) delete x.was;
    delete x.wg;
    x.me = 1;
    redo();
    say9(`${o.m}분 그대로`, undo(s));
  }];
  const room = (x, k) => !runs(k, x.u).length && !risk(x, k) && !(x.lg && (() => {
    const m = mon(k);
    return Array.from({ length: 7 }, (_, i) => kn(m, i)).some((q) => runs(q, x.u).some((y) => y.lg));
  })());
  const safe = (x, from) => {
    for (let i = 0; i < 10; i++) {
      const k = kn(from, i);
      if (k > TODAY && room(x, k)) return k;
    }
    return null;
  };
  const snap = () => [JSON.stringify(Plan.d), JSON.stringify(S.p9), JSON.stringify([S.rk9 || null, S.me9 || null, S.wu9 || null, S.nm7 || null, S.dn7 || null])], undo = (s) => () => {
    Plan.d = JSON.parse(s[0]);
    S.p9 = JSON.parse(s[1]);
    if (s[2]) [S.rk9, S.me9, S.wu9, S.nm7, S.dn7] = JSON.parse(s[2]); // 굳힌 주 표시도 함께(571)
    S.me9 || delete S.me9;
    S.wu9 || delete S.wu9;
    S.nm7 || delete S.nm7;
    S.dn7 || delete S.dn7;
    Plan.save();
    redo();
    if (T9.r12) T9.r12();
  };
  const redo = () => {
    Plan.save();
    save();
    if ($("#hubx") && typeof hub === "function") hub();
    else {
      const y = view().scrollTop;
      re();
      view().scrollTop = y;
    }
    bar();
  };
  let hd9;
  const he9 = () => {
    clearTimeout(hd9);
    hd9 = 0;
  };
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest("[data-hold]");
    if (!b) return;
    const u = b.dataset.a.split("|")[1], d = +b.dataset.hold;
    let w = 420;
    const go2 = () => {
      const f = F9(u);
      if (!f) return;
      he9.on = 1;
      A.min9(u, Math.max(10, f[2].m + d));
      w = Math.max(90, w * 0.7);
      hd9 = setTimeout(go2, w);
    };
    hd9 = setTimeout(go2, 520);
  });
  ["pointerup", "pointercancel", "blur"].forEach((t) => addEventListener(t, () => {
    he9();
    if (he9.on) {
      he9.on = 0;
      gup.t = Date.now();
    }
  }));
  const nextL = (pr, k) => {
    for (const q of Object.keys(Plan.d).sort()) if (q > k) {
      for (const x of Plan.d[q]) if (mine(pr, x) && x.lg && !x.done && x.wk < pr.W.length) return x;
    }
  };
  function tell(head, pr, k, s) {
    const b = JSON.parse(s[0]), was = {};
    for (const q in b) b[q].forEach((x) => was[x.u] = x.m);
    let t = head;
    if (pr) {
      const n = nextL(pr, k);
      if (n && !"zy".includes(n.g) && !n.p0) t += was[n.u] != null && was[n.u] !== n.m ? `. 다음 롱런은 <b>${n.m}분으로</b>` : `. 뒤는 그대로, 다음 롱런 ${n.m}분`;
      else t += ". 뒤는 그대로";
    }
    say9s(t, s);
  }
  let CU = null;
  const say9s = (t, s, mo) => {
    const c = cur(), k = [tab, c.n, TS.t, W9.id, W9.i, !!$("#hubx")].join("|");
    if (!CU || CU.k !== k || CU.l !== s[0] || typeof WIDE !== "undefined" && WIDE.on) CU = { k, s, n: 0 };
    CU.n++;
    CU.l = JSON.stringify(Plan.d);
    const u = CU;
    say9(t, () => {
      CU = null;
      undo(u.s)();
    }, mo);
    if (u.n > 1) {
      const b = $("#toast [data-un]");
      if (b) b.textContent = "모두 실행 취소";
    }
  };
  const nz9 = (t, mo) => document.querySelector("#app.wide") || typeof t !== "string" || mo && S.fs === "big" ? t : /(\d분|\d주)$/.test(t) ? t + (/분$/.test(t) ? "으로" : "로") + " 변경했어요" : /\d(km|일)$/.test(t) ? t + "로 변경했어요" : /분으로$/.test(t) ? t + " 변경했어요" : / (추가|변경)$/.test(t) ? t + "했어요" : t;
  function say9(t, un, mo) {
    toast(nz9(t, mo), un, mo);
    hold9();
  }
  const hold9 = () => {
    hold9.t = Date.now();
    clearTimeout(tt);
    const e = $("#toast");
    e.className = "on t9t";
    $("#app").style.setProperty("--toh", e.offsetHeight + "px");
    tt = setTimeout(() => e.className = "", 6e3);
  };
  document.addEventListener("pointerdown", (e) => {
    const t = $("#toast");
    if (t && t.classList.contains("t9t") && !t.contains(e.target)) {
      clearTimeout(tt);
      tt = setTimeout(() => t.className = "", 700);
    }
  }, true);
  document.addEventListener("click", (e) => {
    const t = $("#toast");
    if (t && t.classList.contains("t9t") && t.classList.contains("on") && !t.contains(e.target) && Date.now() - (hold9.t || 0) > 250) {
      clearTimeout(tt);
      t.className = "";
    }
  }, true);
  const F9 = (u) => Plan.find(u);
  function put9(u, k, re0) {
    const f = F9(u), x = f[2], s = snap();
    if (re0) Plan.d[k] = (Plan.d[k] || []).filter((y) => !(y.k === "run" && y.u !== u && !y.done && (re0 === 1 || y.u === re0) && (y.src === "p9" && cutj(y), 1)));
    Plan.d[f[0]].splice(Plan.d[f[0]].indexOf(x), 1);
    x.hd = 1;
    delete x.sk;
    const pr = pr9(x.pid);
    setw(x, k);
    const q = cut0(x, k);
    (Plan.d[k] = Plan.d[k] || []).push(x);
    guard();
    tsort();
    redo();
    if (q) return say9(`${dl(k)}로 이동했어요. 하루 최대에 맞춰 ${x.m}분`, undo(s), keep9(u, q, s));
    tell(`${dl(k)}로 이동했어요`, x.k === "run" ? pr : null, k, s);
  }
  const cutj = (x) => {
    const p = pr9(x.pid);
    if (p) (p.cut = p.cut || []).push(x.o);
  };
  const opt = (n, sub, act, on) => `<button class="o9 ${on ? "on" : ""}" ${act}><span><b>${n}</b>${sub ? `<small>${sub}</small>` : ""}</span>${ic("right", 20)}</button>`;
  A.m9 = (u, k) => {
    const x = F9(u)[2];
    if (x.k === "run" && x.jm != null) return;
    const L = x.k === "run" ? runs(k, u).filter((y) => !y.done) : [], r = risk(x, k);
    if (F9(u)[0] === k) return closeSheet();
    if (!L.length && !r && (!x.lg || room(x, k))) return closeSheet(), put9(u, k);
    const D0 = L[0] || runs(k, u)[0], s = safe(x, k === TODAY ? kd(1) : k), e = L.find((y) => !hot(y)), j = x.lg ? L.concat(Array.from({ length: 7 }, (_, i) => kn(mon(k), i)).flatMap((q) => runs(q, u))).find((y) => y.lg) : null, why = r || (j ? `${nm9(j)}가 이미 있어요` : D0 ? `${e9(dl(k))} ${nm9(D0)} ${D0.did || D0.m}분${D0.done ? "을 했어요" : "이 있어요"}` : "자리가 없어요"), B = [];
    const fs = e && !r && !x.lg;
    if (s) B.push(opt(dfull(s), "하루 떨어진 빈 날", a("mg9", u, s), !fs));
    if (L.length) B[fs ? "unshift" : "push"](opt(`${nm9(e || L[0])} 대신`, dfull(k), a("mg9", u, k, (e || L[0]).u), fs));
    if ((r || !j) && !L.length) B.push(opt("그래도 옮기기", dfull(k), a("mg9", u, k)));
    B.push(opt("삭제", "다른 날에 메우지 않아요", a("x9", u)));
    sheet(`<div class="p s9"><h2 class="h2">${nm9(x)} ${x.m}분, 어디로</h2><p>${why}</p>${B.join("")}</div>`);
  };
  A.mg9 = (u, k, r) => {
    closeSheet();
    put9(u, k, r);
  };
  A.nx9 = (u) => A.m9(u, kd(F9(u)[0] > TODAY ? diff(F9(u)[0]) + 1 : 1));
  A.td9 = (u) => A.m9(u, TODAY);
  A.x9 = (u, all) => {
    closeSheet();
    const f = F9(u), x = f[2], s = snap(), pr = pr9(x.pid);
    if (x.src === "p9") cutj(x);
    Plan.d[f[0]] = Plan.d[f[0]].filter((y) => y !== x);
    guard();
    redo();
    if (x.rp) {
      return say9(`${nm9(x)} 이날만 삭제했어요`, undo(s), ["앞으로 계속", () => {
        for (const k in Plan.d) if (k > f[0]) Plan.d[k] = Plan.d[k].filter((y) => y.rp !== x.rp || y.done);
        redo();
        say9("앞으로도 삭제했어요", undo(s));
      }]);
    }
    tell(`${nm9(x)} 삭제했어요`, x.src === "p9" && x.k === "run" ? pr : null, f[0], s);
  };
  A.dn9 = (u) => {
    closeSheet();
    const x = F9(u)[2], s = snap();
    x.done = 1;
    x.did = x.m;
    delete x.sk;
    redo();
    if ("zy".includes(x.g || "-") && x.g) return A.nr9(u);
    say9(`${nm9(x)} ${x.m}분, 저장했어요`, undo(s));
  };
  A.nr9 = (u) => {
    const x = F9(u)[2], d = Math.floor(x.dd || me9().dist), t = Math.round(P9.tm(P9.DM[d], vd9()) / 5) * 5 || x.m * 60;
    NR = { d, t };
    sheet(`<div class="p s9"><h2 class="h2">${P9.DK[d]} 새 기록</h2><b class="bg9" id="nr9v">${P9.hms(t)}</b><input type="range" class="rg9" min="${Math.round(t * 0.8 / 5) * 5}" max="${Math.round(t * 1.15 / 5) * 5}" step="5" value="${t}" aria-label="새 기록" oninput="T9.nr(+this.value)"><button class="btn" ${a("nrs9")}>이 기록으로 맞추기</button><button class="btn gh" ${a("close")}>유지</button></div>`);
  };
  let NR;
  const nr = (v) => {
    NR.t = v;
    $("#nr9v").textContent = P9.hms(v);
  };
  A.nrs9 = () => {
    const s = snap(), o = { ...me9() };
    S.me9 = { dist: NR.d, now: NR.t };
    closeSheet();
    redo();
    say9(`페이스 편하게 ${pb("e")}, 빠르게 ${pb("f")}`, () => {
      S.me9 = o;
      undo(s)();
    });
  };
  const setm = (x, m) => {
    const o = x.m;
    if (m === o) return;
    if (x.k === "str") {
      if (!xmin(x, m)) return 0;
      m = x.m;
    } else if (x.g) {
      const z = P9.trim({ g: x.wg && P9.segs(x.wg, m, vd9(), { i: x.i }) ? x.wg : x.g, m: o, i: x.i, vd: vd9(), dd: x.dd }, m);
      if (z.g !== x.g) {
        if (!x.wg) x.wg = x.g;
        x.g = z.g;
        x.n = P9.NM[z.g];
        x.id = P9.LID[z.g];
        if (x.g === x.wg) delete x.wg;
      }
    }
    x.was = x.was || o;
    if (x.was === m) delete x.was;
    x.m = m;
    x.hd = 1;
    x.me = 1;
    delete x.full;
    return 1;
  };
  A.min9 = (u, m) => {
    const f = F9(u), x = f[2], s = snap(), o = x.m;
    m = x.k === "str" ? Math.max(5, Math.min(60, +m)) : Math.max(10, Math.min(360, +m));
    if (m === o) return;
    if (up9(x, f[0], m)) return;
    if (x.k === "str") {
      if (!setm(x, m)) return;
      redo();
      return say9s(`${o}분에서 ${x.m}분으로`, s);
    }
    setm(x, m);
    guard();
    redo();
    if (x.rp) {
      say9(`${o}분에서 ${m}분으로, 이날만`, undo(s), ["앞으로 계속", () => {
        for (const k in Plan.d) if (k > f[0]) Plan.d[k].forEach((y) => {
          if (y.rp === x.rp && !y.done) y.m = m;
        });
        redo();
        say9(`앞으로 계속 ${m}분`, undo(s));
      }]);
      return;
    }
    const over = m > lim9();
    if (over) return say9s(`${o}분에서 ${m}분으로. ${lnw()}`, s);
    tell(`${o}분에서 ${m}분으로`, x.src === "p9" ? pr9(x.pid) : null, f[0], s);
  };
  function up9(x, k, m) {
    const pr = pr9(x.pid);
    if (!pr || x.src !== "p9" || pr.mine || x.p0 || k < TODAY || !"eltfh".includes(x.g)) return 0;
    const i = wof(pr, k);
    if (fg9(x, i)) return 0;
    const o = pr.ov[i] || {}, d = dw(k), W = its(pr, i).filter((z) => z.x.k === "run" && mine(pr, z.x) && !z.x.done && !z.x.sk && !fg9(z.x, i) && z.k >= TODAY && wof(pr, z.k) === i), L = W.find((z) => z.x.lg && z.x !== x);
    if (i < 0 || i >= pr.W.length) return 0;
    const go2 = o.up && o.tg && o.tg[d] != null || m > x.m && (L && !x.lg && m > L.x.m || "el".includes(x.g) && m > lim9(mon(k)));
    if (!go2) return 0;
    const s = snap(), b = wmap(pr, i), v = o.up ? { ...o, tg: { ...o.tg, [d]: m } } : { ...o, up: 1, days: [.../* @__PURE__ */ new Set([...(o.days || pr.p.days).filter((q) => ks7(pr, i)[q] < TODAY), ...W.map((z) => dw(z.k))])].sort(), pin: Object.fromEntries(W.map((z) => [dw(z.k), z.x.j])), tg: { ...Object.fromEntries(W.filter((z) => z.x.me).map((z) => [dw(z.k), z.x.m])), [d]: m } };
    W.forEach((z) => z.x.hd = 0);
    pr.ov[i] = v;
    const u = x.u;
    fill9(pr);
    const y = (Plan.d[k] || []).find((z) => z.k === "run" && mine(pr, z) && !z.done);
    if (y) y.u = u;
    redo();
    const t = dif9(b, wmap(pr, i));
    say9s(t || `${m}분`, s, y && y.rw ? [`${lim9(mon(k))}분으로`, () => A.min9(u, lim9(mon(k)))] : null);
    return 1;
  }
  const wmap = (pr, i) => {
    const o = {};
    its(pr, i).filter((z) => !z.x.sk && !z.x.done && z.k >= TODAY).sort((a2, b) => (a2.x.k === "str") - (b.x.k === "str") || !!b.x.pid - !!a2.x.pid).forEach((z) => {
      let k = z.k + (z.x.k === "str" ? "s" : "");
      while (o[k]) k += "+";
      o[k] = [nm9(z.x), z.x.m];
    });
    return o;
  };
  const e9 = (t) => /^(오늘|내일|어제|모레)$/.test(t) ? t : t + "에";
  const dif9 = (a2, b) => {
    const L = [];
    for (const k of [.../* @__PURE__ */ new Set([...Object.keys(a2), ...Object.keys(b)])].sort()) {
      const p = a2[k], q = b[k];
      if (p && q && p[0] === q[0] && p[1] === q[1]) continue;
      const d = k.slice(0, 10), e = k.length > 10;
      L.push(q ? `${K7[dw(d)]} ${q[0]} ${q[1]}분` : e ? `${K7[dw(d)]} ${p[0]} 뺌` : `${K7[dw(d)]} 쉼`);
    }
    return L.length > 3 ? L.slice(0, 3).join(", ") + ` 외 ${L.length - 3}일` : L.join(", ");
  };
  A.t9 = (u) => {
    const x = F9(u)[2];
    sheet(`<div class="p s9"><h2 class="h2">시간 선택</h2>${tpick(x.tu ? x.t : "", "tset9", u)}${x.tu ? `<h2 class="h2 mt">알림</h2>${apick(x)}<button class="btn gh" ${a("tno9", u)}>시간 삭제</button>` : ""}</div>`);
  };
  const TP = ["06:00", "07:00", "12:00", "19:00", "20:00"], tpick = (t, f, ...q) => `<div class="c9">${TP.map((v) => `<button class="chip ${v === t ? "on" : ""}" ${a(f, ...q, v)}>${tl(v)}</button>`).join("")}</div><div class="row st9" ${t ? "" : "hidden"}><button class="ib" aria-label="30분 앞으로" ${a(f, ...q, tadd9(t, -30))}>${ic("minus", 22)}</button><b>${tl(t)}</b><button class="ib" aria-label="30분 뒤로" ${a(f, ...q, tadd9(t, 30))}>${ic("plus", 22)}</button></div>`, tadd9 = (t, n) => {
    let v = t.split(":").reduce((h, m) => h * 60 + +m, 0) * 1 + n;
    v = (v + 1440) % 1440;
    return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0");
  };
  const AL = [[0, "정각"], [10, "10분 전"], [20, "20분 전"], [30, "30분 전"], [60, "1시간 전"]], apick = (x) => `<div class="c9">${AL.map(([v, n]) => `<button class="chip ${(x.al || []).includes(v) ? "on" : ""}" aria-pressed="${(x.al || []).includes(v)}" ${a("al9", x.u, v)}>${n}</button>`).join("")}</div><p class="b">${(x.al || []).length ? ((L) => L.length ? L.map(tl).join(", ") + "에 알려 드려요" : "이미 지난 시간이에요")([...x.al].sort((p, q) => q - p).map((v) => tadd9(x.t || "19:00", -v)).filter((t) => !past9(F9(x.u)[0], t))) : "알림 끔"}</p>`;
  const past9 = (k, t) => k === TODAY && +t.replace(":", "") <= (CK.h || 14) * 100;
  A.tset9 = (u, t) => {
    const f = F9(u), x = f[2];
    if (past9(f[0], t)) return toast("이미 지난 시간이에요");
    x.t = t;
    if (!x.tu) {
      x.tu = 1;
      x.al = [30];
    }
    tsort();
    redo();
    A.t9(u);
  };
  A.tno9 = (u) => {
    const x = F9(u)[2];
    delete x.tu;
    delete x.t;
    x.al = [];
    tsort();
    redo();
    closeSheet();
  };
  A.al9 = (u, v) => {
    const x = F9(u)[2];
    v = +v;
    x.al = (x.al || []).includes(v) ? x.al.filter((z) => z !== v) : [...x.al || [], v];
    redo();
    A.t9(u);
  };
  A.wd9 = (u) => {
    const x = F9(u)[2], s0 = kn(mon(F9(u)[0]), -7), s = s0 > mon(TODAY) ? s0 : mon(TODAY);
    sheet(`<div class="p s9"><h2 class="h2">${nm9(x)} ${x.m}분, 언제</h2>${dgrid(s, 3, (k) => `${k < TODAY || k === F9(u)[0] ? "disabled" : ""} ${a("m9", u, k)}`, (k) => k === F9(u)[0])}</div>`);
  };
  const dgrid = (s, n, at, on) => `<div class="g9">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<span>${K7[dw(kn(s, i))]}</span>`).join("")}${Array.from({ length: n * 7 }, (_, i) => kn(s, i)).map((k) => {
    const L = (Plan.d[k] || []).filter((x) => !x.sk);
    return `<button class="${on(k) ? "on" : ""} ${k === TODAY ? "td" : ""}" aria-pressed="${!!on(k)}" aria-label="${dfull(k)}${L.length ? ", " + L.map(nm9).join(", ") : ""}" ${at(k)}><b${N5.ph() && pd(k).getDate() === 1 ? ' class="m1"' : ""}>${pd(k).getDate() === 1 ? N5.ph() ? pd(k).getMonth() + 1 + "월 1일" : pd(k).getMonth() + 1 + "/1" : pd(k).getDate()}</b><i>${L.slice(0, 3).map((x) => `<u style="background:${document.querySelector("#app.wide") ? hot(x) ? "#ffd166" : "currentColor" : on(k) ? "currentColor" : `var(--${{ e: "ke", l: "kl", t: "kt", f: "kf", h: "khil", w: "kwlk", r: "race", y: "race", s: "ks9", z: "kf" }[g9(x)] || "ke"})`}"></u>`).join("")}</i></button>`;
  }).join("")}</div>`;
  const U = { o: null };
  A.o9 = (u) => {
    U.o = U.o === u ? null : u;
    const y = view().scrollTop;
    re();
    requestAnimationFrame(() => {
      view().scrollTop = y;
      const e = $(`[data-u="${u}"]`);
      if (e && U.o === u) {
        const r = e.getBoundingClientRect(), v = view().getBoundingClientRect();
        if (r.bottom > v.bottom - 90) view().scrollBy({ top: Math.min(r.bottom - v.bottom + 100, r.top - v.top - 70), behavior: "smooth" });
      }
    });
  };
  A.xch9 = (u, v, ok) => {
    closeSheet();
    const p = F9(u), q = F9(v), x = p[2], y = q[2], s = snap(), kx = p[0], ky = q[0];
    const mv = () => {
      Plan.d[kx].splice(Plan.d[kx].indexOf(x), 1);
      Plan.d[ky].splice(Plan.d[ky].indexOf(y), 1);
      Plan.d[ky].push(x);
      Plan.d[kx].push(y);
      const t = x.t;
      x.t = y.t;
      y.t = t;
      setw(x, ky);
      setw(y, kx);
      x.hd = y.hd = 1;
    };
    mv();
    const r = risk(x, ky) || risk(y, kx);
    if (r && !ok) {
      undo(s)();
      const f = safe(F9(u)[2], kd(1));
      return sheet(`<div class="p s9"><h2 class="h2">${nm9(x)}, 어디로</h2><p>${r}</p>${f ? opt(dfull(f), "하루 떨어진 빈 날", a("mg9", u, f), 1) : ""}${opt("그래도 바꾸기", `${dl(kx)}, ${dl(ky)}`, a("xch9", u, v, 1))}</div>`);
    }
    const c1 = cut0(x, ky), c2 = cut0(y, kx);
    guard();
    tsort();
    redo();
    if (c1 || c2) return say9(`서로 바꿈. 하루 최대에 맞춰 ${nm9(c1 ? x : y)} ${(c1 ? x : y).m}분`, undo(s), keep9(c1 ? u : v, c1 || c2, s));
    tell(`${dl(ky)} ${nm9(x)}, ${dl(kx)} ${nm9(y)}`, pr9(x.pid), kx, s);
  };
  let G9 = null;
  const gst = (e) => {
    const h = e.target.closest && e.target.closest("[data-g9]");
    if (!h) return;
    G9 = { u: h.dataset.g9, x: e.clientX, y: e.clientY, on: 0, id: e.pointerId };
  };
  const gmv = (e) => {
    if (!G9) return;
    if (!G9.on) {
      if (Math.hypot(e.clientX - G9.x, e.clientY - G9.y) < 7) return;
      const f = F9(G9.u);
      if (!f) return G9 = null;
      G9.on = 1;
      const x = f[2], b = W9.id && cur().n === "wk9" ? ks7(pr9(W9.id), W9.i)[0] : mon(f[0]), d = document.createElement("div");
      d.id = "dg9";
      d.innerHTML = `<div class="dg9p">${dgrid(b, 2, (k) => `data-dk="${k}" ${k < TODAY ? "disabled" : ""}`, (k) => k === f[0])}</div><b class="dg9g" style="--c:${cv(g9(x))}">${nm9(x)} ${x.m}분</b>`;
      $("#app").appendChild(d);
      try {
        navigator.vibrate && navigator.vibrate(12);
      } catch {
      }
    }
    e.preventDefault();
    const g = $(".dg9g"), R2 = $("#app").getBoundingClientRect();
    g.style.transform = `translate(${Math.max(78, Math.min(R2.width - g.offsetWidth + 62, e.clientX - R2.left))}px,${Math.max(64, e.clientY - R2.top)}px)`;
    const t = ghit(e);
    document.querySelectorAll("#dg9 .hv,.r9.hv").forEach((z) => z !== t && z.classList.remove("hv"));
    t && t.classList.add("hv");
  };
  const ghit = (e) => {
    for (const n of document.elementsFromPoint(e.clientX, e.clientY)) {
      const t = n.closest("[data-dk]:not(:disabled)") || n.closest(".r9[data-u]");
      if (t && t.dataset.u !== G9.u) return t;
      if (n.closest("#dg9 .dg9p")) return null;
    }
    return null;
  };
  const gup = (e) => {
    const G = G9;
    G9 = null;
    if (!G || !G.on) return;
    G9 = G;
    const t = e.type === "pointerup" ? ghit(e) : null;
    G9 = null;
    const d = $("#dg9");
    d && d.remove();
    document.querySelectorAll(".r9.hv").forEach((z) => z.classList.remove("hv"));
    gup.t = Date.now();
    if (!t) return;
    const k = t.dataset.dk || (F9(t.dataset.u) || [])[0];
    if (!k || k < TODAY || k === F9(G.u)[0] && t.dataset.dk) return;
    const L = runs(k, G.u).filter((y) => !y.done && y.jm == null);
    F9(G.u)[2].k === "run" && L.length ? A.xch9(G.u, L[0].u) : A.m9(G.u, k);
  };
  document.addEventListener("pointerdown", gst);
  document.addEventListener("pointermove", gmv, { passive: false });
  document.addEventListener("pointerup", gup);
  document.addEventListener("pointercancel", gup);
  document.addEventListener("click", (e) => {
    if (gup.t && Date.now() - gup.t < 350) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  const missed = (k, x) => k < TODAY && !x.done && !x.sk && diff(k) >= -2;
  function row9(x, k, { day = 1, own = 1, cal } = {}) {
    const g = g9(x), past = k < TODAY, op = U.o === x.u, ow = !cal && x.src !== "p9" && x.jm == null && day ? "담은 것" : "", ch = !x.done && x.was && x.was !== x.m, dr = !past && !x.done && !x.race && !x.mid && x.jm == null && String(x.u)[0] !== "v";
    return `<div class="r9 ${x.done ? "dn" : past ? "ms" : ""} ${op ? "op" : ""}" data-u="${x.u}" style="--c:${cv(g)}"><button class="r9h" aria-expanded="${op}" ${a("o9", x.u)}>${day ? `<span class="r9d ${k === TODAY ? "td" : ""}"><b>${K7[dw(k)]}</b><small>${pd(k).getDate()}</small></span>` : til(g, 44)}<span class="f1"><span class="r9n"><b>${nm9(x)}</b>${op && x.g && !x.done && !past ? "" : `<b class="r9m">${ch ? `<s>${x.was}</s> ` : ""}${mn9(x)}분</b>`}</span><small>${x.done ? jn(ow, "했어요") : past ? jn(ow, "못 함") : jn(tv(x), own ? cal ? src9(x) : jn(ow, x.k === "str" || op ? "" : key9(x)) : "")}${document.querySelector("#app.wide") && x.crs != null && !x.done && typeof COURSES !== "undefined" && COURSES[x.crs] ? `<em class="cr9">${ic("pin", 14)}${COURSES[x.crs].n}</em>` : ""}</small>${x.k === "run" && !x.done && !op ? sqs(x, 22) : ""}</span>${day && !past ? nos9(x) : ""}${x.done ? `<span class="r9k">${ic("check", 20)}</span>` : ic(op ? "up" : "down", 18)}</button>${dr ? `<span class="r9g" data-g9="${x.u}" aria-hidden="true">${ic("grip", 20)}</span>` : ""}${op ? open9(x, k) : ""}</div>`;
  }
  IC.up = IC.up || "M6 15l6-6 6 6";
  IC.down = IC.down || "M6 9l6 6 6-6";
  const ctl = (x, k) => `<div class="n9"><button class="ib" aria-label="5분 줄이기" data-hold="-5" ${a("min9", x.u, x.m - 5)}>${ic("minus", 22)}</button><b class="n9m">${x.m}<small>분</small></b><button class="ib" aria-label="5분 늘리기" data-hold="5" ${a("min9", x.u, x.m + 5)}>${ic("plus", 22)}</button>${(x.p0 || x.g === "w" ? [20, 30] : x.m > 60 ? [60, 90] : [30, 45, 60]).filter((v) => v !== x.m).slice(0, 2).map((v) => `<button class="chip" ${a("min9", x.u, v)}>${v}분</button>`).join("")}</div>`;
  function open9(x, k) {
    const past = k < TODAY, str = x.k === "str";
    if (x.done) {
      const sc = (q2) => q2[3].split(":").reduce((n, z) => n * 60 + +z, 0), ri = x.k === "run" && typeof RC !== "undefined" && k.slice(0, 7) === TODAY.slice(0, 7) ? RC.findIndex((q2) => q2[0] === +k.slice(8) && (x.dk ? Math.abs(q2[2] - x.dk) < 0.05 : Math.abs(sc(q2) / 60 - mn9(x)) < 1)) : -1, q = RC[ri], km = q ? q[2] : x.dk;
      return `<div class="r9o">${x.g ? sqb(x) : ""}<p class="w9">${km ? jn(`${mn9(x)}분`, `${km}km`, `페이스 ${N5.pf((q ? sc(q) : mn9(x) * 60) / km)}`) : `${mn9(x)}분 완료`}</p>${ri >= 0 ? `<div class="b9"><button ${a("go", "recd", JSON.stringify({ i: ri }))}>${ic("route", 20)}기록 보기</button></div>` : ""}</div>`;
    }
    if (past) return `<div class="r9o"><div class="b9">${missed(k, x) ? `<button ${a("td9", x.u)}>${ic("repeat", 20)}오늘로</button>` : ""}<button ${a("dn9", x.u)}>${ic("check", 20)}했어요</button><button ${a("x9", x.u)}>${ic("x", 20)}삭제</button></div></div>`;
    const w = x.g && P9.WHY[x.g], al = x.tu && (x.al || []).length;
    return `<div class="r9o">${x.g ? sqb(x) : str ? "" : sqs(x, 40)}${w ? `<p class="w9">${w[0]}<br><b>${w[1]}</b></p>${P9.ALSO[x.g] ? `<p class="w9s">${P9.ALSO[x.g]}${J9(P9.ALSO[x.g])}도 해요</p>` : ""}` : ""}${"zy".includes(x.g || "-") ? "" : ctl(x, k)}${document.querySelector("#app.wide") && x.crs != null && typeof COURSES !== "undefined" && COURSES[x.crs] ? `<button class="o9 cr90" ${a("go", "course", JSON.stringify({ i: x.crs }))}>${ic("pin", 20)}<span><b>${COURSES[x.crs].n}</b></span>${ic("right", 18)}</button>` : ""}<div class="b9">${x.jm != null ? x.done && !document.querySelector("#app.wide") ? "" : `<button ${a("join", x.jm)}>${ic("x", 20)}참가 취소</button>` : `<button ${x.race || x.mid ? "hidden" : ""} ${a("nx9", x.u)}>${ic("right", 20)}${k === TODAY ? "내일로" : "하루 뒤로"}</button><button ${x.race || x.mid ? "hidden" : ""} ${a("wd9", x.u)}>${ic("cal", 20)}다른 날</button><button ${a("x9", x.u)}>${ic("x", 20)}삭제</button>`}</div>${k === TODAY && !$("#hubx") && !x.done ? `<button class="btn mgt9" ${a("st90", x.u)}>${ic("play", 18)}시작</button>` : ""}</div>`;
  }
  IC.clock = IC.clock || "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2";
  IC.minus = IC.minus || "M6 12h12";
  const tabs = (on) => `<div style="height:8px"></div><div class="seg" role="tablist">${[["prog", "프로그램"], ["run", "러닝"], ["str", "헬스"], ["cal", "달력"]].map(([k, n]) => `<button role="tab" aria-selected="${on === k}" class="${on === k ? "on" : ""}" ${a("tt", k)}>${n}</button>`).join("")}</div>`;
  const boxes = (pr) => {
    const c = wkN(pr);
    return `<span class="wb9" aria-hidden="true">${pr.W.map((_, i) => `<i class="${i < c ? "f" : i === c && pr.st === "on" ? "c" : ""}"></i>`).join("")}</span>`;
  };
  const nxt9 = (pr, all) => {
    for (const k of Object.keys(Plan.d).sort()) if (k >= TODAY) {
      for (const x of Plan.d[k]) if (!x.done && (all || hit(pr, x))) return { k, x };
    }
  };
  const wcnt = (pr, i) => {
    const L = its(pr, i).filter((z) => !z.x.sk), N = L.filter((z) => !(z.x.pf && F9(z.x.pf)));
    return [N.filter((z) => z.x.done).length, N.length, L.reduce((s, z) => s + mn9(z.x), 0)];
  };
  const no9 = (pr) => {
    const L = onL();
    if (L.length < 2) return "";
    L.forEach((p) => {
      if (!p.no) {
        let n = 1;
        while (L.some((q) => q.no === n)) n++;
        p.no = n;
      }
    });
    return pr && pr.no && L.includes(pr) ? `<i class="no9">${pr.no}</i>` : "";
  }, nos9 = (x) => x.src !== "p9" ? "" : no9(pr9(x.pid)) + (x.w2 || []).map((w) => no9(pr9(w[0]))).join("");
  const did9 = (pr) => pr.W.map((_, i) => {
    let m = 0;
    ks7(pr, i).forEach((k) => (Plan.d[k] || []).forEach((x) => {
      if (x.k === "run" && hit(pr, x) && x.done) m += x.did || x.m;
    }));
    return m;
  });
  const wkR = (pr) => {
    const L = [...onL(), ...wtL()];
    if (L.length < 2 || pr.mine || !L.includes(pr)) return pr.W;
    const t0 = mon(TODAY);
    return pr.W.map((w, i) => {
      if (wkS(pr, i) < t0 || !w.R.length) return w;
      const X = its(pr, i).filter((z) => z.x.k === "run" && !z.x.sk && hit(pr, z.x));
      if (!X.length) return w;
      const R2 = X.map(({ x }) => {
        const o = { g: x.g || g9(x), m: mn9(x) };
        ["i", "dd", "lg", "fin", "run", "rt", "rw", "race", "mid"].forEach((k) => {
          if (x[k] != null && x[k] !== 0) o[k] = x[k];
        });
        if ("zy".includes(o.g)) o.d = Math.floor(x.dd || pr.p.dist);
        if (!mine(pr, x)) o.wt = 1;
        return o;
      });
      if (!R2.some((r) => r.lg)) {
        const q = R2.filter((r) => !P9.hard(r.g)).sort((a2, b) => b.m - a2.m)[0] || R2[0];
        q.lg = 1;
      }
      return { ...w, R: R2, lm: Math.max(...ks7(pr, i).flatMap((k) => (Plan.d[k] || []).filter((x) => x.k === "run" && !x.sk).map(mn9))) };
    });
  };
  const adh = (pr, a2, b) => {
    let n = 0, d = 0;
    const t = (w, x) => {
      if (w >= a2 && w < b) {
        n++;
        if (x.done) d++;
      }
    };
    for (const k in Plan.d) for (const x of Plan.d[k]) if (x.k === "run") {
      if (mine(pr, x)) t(x.wk, x);
      (x.w2 || []).forEach((w) => w[0] === pr.id && t(parseInt(w[1]), x));
    }
    (pr.cut || []).forEach((o) => {
      const [i, j] = String(o).split(".");
      if (+i >= a2 && +i < b && (pr.W[i] || { R: [] }).R[j]) n++;
    });
    return [d, n];
  };
  const gd9 = (pr) => GX.data(pr.mine ? { ...pr.p, aim: "mine" } : pr.p, pr.W.some((w) => w.R.length) ? wkR(pr) : pr.W.map((w) => ({ ...w, R: (w.H || []).map((h) => ({ g: "s", m: h.m })) })), { now: pr.start > TODAY ? null : pr.st === "on" || pr.st === "stop" ? pr.st === "on" ? wkN(pr) : pr.at || 0 : null, did: did9(pr), start: pr.p.max, lv: lv9(pr) });
  const lv9 = (pr) => {
    const p = pr.p, n = pr.W.length;
    if (pr.mine || !P9.ramp(p) || !p.goal || pr.st !== "on" && pr.st !== "wait") return null;
    const a2 = p.now, e = est9(pr);
    return Array.from({ length: n + 1 }, (_, w) => w >= n ? e : a2 - (a2 - e) * (n < 6 ? w / n : (w / n) ** 0.84));
  };
  const lft9 = (pr) => {
    const n = diff(kn(wkS(pr, pr.W.length - 1), 6));
    return n > 13 ? `${n}일 남음` : n > 0 ? `${n}일 남음` : "오늘 끝";
  };
  const wk79 = (pr) => {
    const c = wkN(pr);
    return `<span class="w79">${ks7(pr, c).map((k, d) => {
      const Q = (Plan.d[k] || []).filter((x2) => hit(pr, x2) && !x2.sk), x = (k < TODAY ? Q.find((x2) => x2.done) : Q.find((x2) => !x2.done)) || Q[0], t = x ? x.done ? "dn" : k < TODAY ? "ms" : "to" : "";
      return `<i class="${t} ${k === TODAY ? "td" : ""}">${t === "dn" ? ic("check", 14) : K7[d]}</i>`;
    }).join("")}</span>`;
  };
  const pcard = (pr) => {
    const n = nxt9(pr), c = wkN(pr), z = pr.start > TODAY;
    return `<div class="pk9"><button class="pk9a" ${a("wk9", pr.id)}><span class="pk9h"><span class="f1"><b>${no9(pr)}${pr.name}</b><small>${z ? `${dfull(pr.start)} 시작, ${pr.W.length}주` : pr.lv ? "목표 맞춤" : `${pr.W.length}주 중 ${c + 1}주차, ${lft9(pr)}`}</small></span>${GX.mini(gd9(pr))}</span>${z ? "" : wk79(pr)}</button>${n ? `<button class="pk9n" ${a("pn9", n.x.u, n.k)}>${til(g9(n.x), 32)}<b class="el">${dl(n.k)}, ${nm9(n.x)} ${n.x.m}분</b>${ic("right", 18)}</button>` : ""}</div>`;
  };
  A.pn9 = (u, k) => {
    const x = F9(u);
    if (!x) return;
    const pr = pr9(x[2].pid);
    A.wk9(pr.id, Math.max(0, Math.min(pr.W.length - 1, wof(pr, k))));
    U.o = u;
    re();
  };
  function progT() {
    const O = onL(), L = st9().L;
    if (!L.length && window.PG5) return PG5.home();
    if (window.PG5 && PG5.LV && O.length === 1 && O[0].lv && !W9.g && !W9.ed) return PG5.LV(O[0], 1);
    const sec = (t, q) => q.length ? `<h2 class="h9">${t}</h2>${q.map(lp).join("")}` : "", M = O.length && !restC() ? ms9(kd(1)) : "";
    return `<div class="hero">${tabs("prog")}<div class="hd9 row sb"><h1>${O.length ? `진행 중${O.length > 1 ? ` ${O.length}` : ""}` : "목표를 정해요"}</h1>${O.length ? `<button class="ib add9" aria-label="새 프로그램" ${a("new9")}>${ic("plus", 24)}</button>` : ""}</div></div><div class="pg9">${restC()}${O.map(pcard).join("")}${M ? `<h2 class="h9">못 한 것</h2>${M}` : ""}<div class="two9 ${O.length ? "" : "big"}"><button ${a("new9")}>${ic("flag", 30)}<b>새 프로그램</b><small>목표 고르기</small></button><button ${a("my9")}>${ic("pen", 30)}<b>직접 짜기</b><small>한 주 짜기</small></button></div>${sec("시작 앞둔 것", wtL())}${sec("멈춘 것", L.filter((x) => x.st === "stop"))}${sec("지난 것", L.filter((x) => x.st === "done"))}</div>`;
  }
  const now_ = (pr) => {
    const p = pr.p;
    let b = p.now;
    const D2 = P9.DM[p.dist];
    for (const k in Plan.d) if (k >= pr.start && k <= TODAY) Plan.d[k].forEach((x) => {
      if (x.k === "run" && x.done && x.rec) {
        const v = P9.tm(D2, P9.v0(P9.DM[x.rec[0]], x.rec[1]));
        if (v < b) b = v;
      }
    });
    return b;
  };
  const tot9 = (n, m) => `${n}회, ${n > 1 && S.fs !== "big" ? "총 " : ""}${hm9(m)}`, trk = (pr) => {
    if (pr.st !== "on" && pr.st !== "wait") return "";
    const D2 = gd9(pr), c = wkN(pr), t = pr.p, time = D2.time;
    let a0 = 0, a1 = 0;
    for (const k in Plan.d) if (k >= pr.start) Plan.d[k].forEach((x) => {
      if (hit(pr, x) && !x.sk && k <= TODAY) {
        if (x.done) {
          a0++;
          a1++;
        } else if (k < TODAY) a1++;
      }
    });
    const cn = `${a1}번 중 ${a0}번`, S3 = pr.mine ? [["지금까지", cn], [`${c + 1}주차`, hm9(wcnt(pr, c)[2])], ["남은 주", `${pr.W.length - c}주`]] : time ? [["지금까지", cn], ["지금", P9.hms(now_(pr))], ["이대로면", P9.hms(est9(pr))]] : t.aim === "go" ? [["지금까지", cn], ["이어서", D2.fmt(D2.L[c + 1])], ["목표", "30분"]] : [["지금까지", cn], ["최장", D2.fmt(D2.nv ? D2.s0 : D2.L[c + 1])], D2.unk ? ["남은 주", `${pr.W.length - c}주`] : ["이대로면", D2.fmt(D2.end)]];
    if (!a1) S3.shift();
    if (time) D2.real = now_(pr);
    return `<div class="tkr9 ${W9.g ? "op" : ""}"><button class="tk9b" ${pr.mine ? "disabled" : `aria-expanded="${!!W9.g}" aria-label="목표 그래프 ${W9.g ? "접기" : "펼치기"}" ${a("trk9")}`}><span class="row sb"><b>${lft9(pr)}</b><span>${pr.mine ? "" : time ? `목표 ${gl9(t.goal)}` : t.aim === "go" ? "목표 이어서 30분" : `목표 ${P9.DK[t.dist]}`}${pr.mine ? "" : ic(W9.g ? "up" : "down", 18)}</span></span>${W9.g ? "" : GX.strip(D2)}</button>${W9.g && !pr.mine ? GX.html(D2, "trk") : ""}${((L) => L.length ? `<div class="tk93 ${L.length < 2 ? "one" : ""}">${L.map(([n, v]) => `<span><small>${n}</small><b>${v}</b></span>`).join("")}</div>` : "")(W9.g && !pr.mine ? S3.filter((q) => q[0] === "지금") : S3)}</div>`;
  }, gl9 = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60);
    return [h ? h + "시간" : "", m ? m + "분" : "", x ? x + "초" : ""].filter(Boolean).join(" ");
  };
  A.trk9 = (f) => {
    W9.g = f === 1 || !W9.g;
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  };
  IC.more = IC.more || "M12 6v.01M12 12v.01M12 18v.01";
  IC.pen = IC.pen || "M5 19l1-4L16 5l3 3L9 18zM14 7l3 3";
  const lp = (pr) => `<div class="lp9"><button class="f1" ${a("wk9", pr.id)}><b>${pr.name}</b><small>${pr.st === "wait" ? `${dfull(pr.start)} 시작, ${pr.W.length}주` : pr.st === "stop" ? pr.lv ? "멈춤" : `${pr.W.length}주 중 ${pr.at + 1}주차에 멈춤` : `${pr.lv ? "" : pr.W.length + "주, "}${pr.res || "끝냄"}`}</small></button>${pr.st === "stop" ? `<button class="btn sm9" ${a("go9", pr.id)}>이어 가기</button>` : `<button class="ib" aria-label="지우기" ${a("pm9", pr.id)}>${ic("more", 22)}</button>`}</div>`;
  A.pm9 = (id) => {
    const pr = pr9(id);
    sheet(`<div class="p s9"><h2 class="h2">${pr.name}</h2>${pr.st === "on" ? opt("멈추기", "한 것은 남고, 나중에 이어 가요", a("ps9", id)) + opt("끝내기", "지난 것으로 옮겨요", a("fin9", id)) : ""}${opt("삭제", "러닝 기록은 유지돼요", a("rmq9", id))}</div>`);
  };
  const strip = (pr) => {
    for (const k in Plan.d) if (k >= TODAY) Plan.d[k] = Plan.d[k].filter((x) => !(mine(pr, x) && !x.done));
  };
  A.ps9 = (id) => {
    const pr = pr9(id), s = snap();
    pr.at = wkN(pr);
    pr.st = "stop";
    pr.off = TODAY;
    strip(pr);
    fill9();
    closeSheet();
    while (stack.length > 1) stack.pop();
    redo();
    say9("멈췄어요. 언제든 이어 가요", undo(s));
  };
  A.fin9 = (id) => {
    const pr = pr9(id), s = snap();
    pr.st = "done";
    pr.res = `${wkN(pr) + 1}주차에 끝냄`;
    strip(pr);
    fill9();
    closeSheet();
    redo();
    say9("끝냈어요", undo(s));
  };
  A.rmq9 = (id) => sheet(`<div class="p s9"><h2 class="h2">${pr9(id).name}, 삭제할까요</h2><p>러닝 기록은 유지돼요</p><button class="btn" ${a("rm9", id)}>삭제</button><button class="btn gh" ${a("close")}>유지</button></div>`);
  A.rm9 = (id) => {
    const pr = pr9(id), s = snap();
    strip(pr);
    S.p9.L = S.p9.L.filter((x) => x !== pr);
    fill9();
    closeSheet();
    redo();
    say9("삭제했어요", undo(s));
  };
  A.go9 = (id) => {
    const pr = pr9(id), s = snap();
    if (onL().length >= 3) return toast("최대 3개까지 할 수 있어요");
    const nb = pr.off && pr.start > pr.off;
    pr.st = "on";
    if (pr.p.race) 0;
    else if (nb) {
      if (pr.start < TODAY) pr.start = kn(mon(TODAY), 7);
    } else pr.start = kn(mon(TODAY), -7 * pr.at);
    fill9(pr);
    redo();
    say9(`${nb && pr.start >= TODAY ? `${dfull(pr.start)} 시작` : `${pr.at + 1}주차부터 이어 가요`}. ${dfull(kn(wkS(pr, pr.W.length - 1), 6))}에 끝나요`, undo(s));
  };
  const W9 = { id: null, i: null, ed: null, all: 0 };
  A.wk9 = (id, i) => {
    W9.id = +id;
    const pr = pr9(+id);
    W9.i = i != null ? +i : pr.st === "on" ? wkN(pr) : pr.at || 0;
    W9.ed = null;
    W9.all = 0;
    U.o = null;
    if (cur().n !== "wk9" && tab !== "train") {
      tab = "train";
      TS.t = "prog";
      stack = [{ n: "train", p: {} }];
    }
    cur().n === "wk9" ? re() : go("wk9", { id: +id });
  };
  A.wke9 = (id) => {
    A.wk9(id);
    A.ed9();
  };
  A.wi9 = (i) => {
    W9.i = +i;
    W9.ed = null;
    U.o = null;
    W9.all = 0;
    re();
  };
  A.al9w = () => {
    W9.all = !W9.all;
    const y = view().scrollTop;
    re();
    const go2 = () => {
      view().scrollTop = y;
      const e = $('[data-a="al9w"]');
      if (W9.all && e) view().scrollTop += e.getBoundingClientRect().top - view().getBoundingClientRect().top - 8;
    };
    go2();
    requestAnimationFrame(go2);
  };
  R.wk9 = () => {
    const pr = pr9(W9.id);
    if (!pr) return "";
    cur().stay = () => {
      if (W9.ed) {
        W9.ed = null;
        re();
        return true;
      }
    };
    const i = W9.i, ks = ks7(pr, i), c = wkN(pr), E = W9.ed, [d, t, m] = wcnt(pr, i), L = E ? prev(pr, i).filter((z) => vis9(pr, z)) : its(pr, i).sort((p, q) => p.k < q.k ? -1 : 1), off = pr.st === "stop" || pr.st === "done", act = !off && ks[6] >= TODAY;
    const list = off ? plist(pr, i) : L.length ? L.map((z) => row9(z.x, z.k)).join("") : '<p class="em9">쉬는 주</p>';
    return `<div class="hero wh9"><div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1 el">${E ? `${i + 1}주차 바꾸기` : no9(pr) + pr.name}</b>${E ? `<span class="es90">${tot9(L.length, L.reduce((s, z) => s + mn9(z.x), 0))}</span>` : `<button class="ib" aria-label="멈추기, 끝내기, 지우기" ${a("pm9", pr.id)}>${ic("more", 22)}</button>`}</div>${E ? "" : trk(pr)}${E ? "" : `<div class="wn9" role="tablist" id="wn9">${pr.W.map((w, j) => `<button role="tab" aria-selected="${j === i}" class="${j === i ? "on" : ""} ${j < c && !off ? "ps" : ""} ${chg(pr, j) ? "cg" : ""}" aria-label="${j + 1}주차" ${a("wi9", j)}>${j + 1}</button>`).join("")}</div><div class="hd9"><h1>${i + 1}주차<small>${pr.W.length}주 중</small>${pr.W[i].ez ? "<i>쉬어 가기</i>" : ""}</h1><p>${span(ks[0], ks[6])}${!off && i === 0 && pr.start > TODAY ? `, ${diff(pr.start)}일 뒤 시작` : ""}</p><p><b>${tot9(t, m)}</b>${d ? `, ${d}번 함` : ""}</p></div>`}</div>
<div class="pg9">${E ? ed9(pr, i, E.L) : act ? `${i === c ? restC() : ""}<div class="we90"><button class="btn gh we9" ${a("ed9")}>${ic("cal", 20)}이 주 바꾸기</button>${chg(pr, i) ? `<button class="btn gh we9 we91" ${a("rs90")}>처음대로</button>` : ""}</div>${i === c ? ms9(ks[0]) : ""}` : ""}<div id="wl9" class="${E ? "pv" : ""}">${list}</div>${E && pr.mine && pr.lost ? `<p class="wa9">${ic("alert", 18)}<span>${(pr.lostn || []).join(", ") || pr.lost + "개"}, 자리가 없어 빠져요</span></p>` : ""}${E ? `<div class="ef9 fx9"><button class="btn" ${a("es9", 1)}>${i + 1}주차만</button><button class="btn gh" ${a("es9", 2)}>앞으로 계속</button><button class="ib" aria-label="취소" ${a("ed9")}>${ic("x", 22)}</button></div>` : `<button class="tx9" aria-expanded="${!!W9.all}" ${a("al9w")}>전체 보기 ${ic(W9.all ? "up" : "down", 18)}</button>${W9.all ? allw(pr.W, pr, 1) : ""}${off ? pr.st === "stop" ? `<button class="btn" ${a("go9", pr.id)}>이어 가기</button>` : "" : ""}`}</div>`;
  };
  Mn.wk9 = (v) => {
    GX.mount(v);
    const n = $("#wn9 .on");
    n && n.scrollIntoView({ inline: "center", block: "nearest" });
    drag9(v);
  };
  const ms9 = (k0) => [1, 2].map((n) => kd(-n)).filter((k) => k < k0).flatMap((k) => (Plan.d[k] || []).filter((x) => x.k === "run" && missed(k, x)).map((x) => row9(x, k))).join("");
  const plist = (pr, i) => pr.W[i].R.map((r) => `<div class="r9" style="--c:${cv(r.g)}"><div class="r9h">${til(r.g, 44)}<span class="f1"><span class="r9n"><b>${r.race || r.rt ? "대회" : P9.NM[r.g]}</b><b class="r9m">${r.m}분</b></span>${sqs({ ...r, p0: P9.novice(pr.p) }, 22)}</span></div></div>`).join("") + (pr.W[i].H || []).map((h) => `<div class="r9" style="--c:${cv("s")}"><div class="r9h">${til("s", 44)}<span class="f1"><span class="r9n"><b>${SET(h.id).n}</b><b class="r9m">${h.m}분</b></span></span></div></div>`).join("");
  const top9_ = (L) => [...L].sort((a2, b) => (a2.k === "str") - (b.k === "str") || "zy".includes(b.g || "-") - "zy".includes(a2.g || "-") || !!b.pid - !!a2.pid || b.m - a2.m)[0];
  const AW = { o: null }, allw = (W, pr, tap) => `<div class="aw9">${W.map((w, j) => {
    const s = pr ? wkS(pr, j) : null, q = pr && (pr.st === "on" || pr.st === "wait") ? wcnt(pr, j) : null, m = q && q[1] ? q[2] : [...w.R, ...w.H || []].reduce((x, r) => x + (r.done && r.did || r.m), 0), n = q && q[1] ? q[1] : w.R.length + (w.H || []).length, lg = (() => {
      const z = q && q[1] ? top9_(its(pr, j).filter((z2) => !z2.x.sk).map((z2) => z2.x)) : top9_([...w.R, ...(w.H || []).map((h) => ({ ...h, k: "str" }))]);
      return z || { g: "e", m: 0 };
    })();
    const op = !tap && AW.o === j;
    return `<button ${tap ? a("wi9", j) : a("aw9", j)} ${tap ? "" : `aria-expanded="${op}"`} class="${w.ez ? "ez" : ""}"><b>${j + 1}주차</b><span class="f1"><b>${tot9(n, m)}</b><small>${s ? span(s, kn(s, 6)) : ""}</small></span><em class="${"zy".includes(lg.g || "-") ? "z9e" : ""}" style="color:${cv(lg.k === "str" ? "s" : lg.g || g9(lg))}">${lg.k === "str" ? "헬스" : pr && pr.p && pr.p.race && lg.g === "y" ? "대회" : lg.g === "w" && lg.run ? `달리기 ${P9.WR[lg.run][0]}분, 걷기 ${P9.WR[lg.run][1]}분` : P9.NM[lg.g] || nm9(lg)}${lg.g === "w" && lg.run ? "" : `<i class="alm9"> ${lg.m}분</i>`}</em></button>${op ? `<div class="ax9">${plist({ W, p: pr && pr.p || {} }, j)}</div>` : ""}`;
  }).join("")}</div>`;
  A.aw9 = (j) => {
    AW.o = AW.o === +j ? null : +j;
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  };
  const fg9 = (x, i) => !!(x.hd && x.o && !String(x.o).startsWith(i + "."));
  const newE = (pr, i) => {
    const ks = ks7(pr, i), Z = its(pr, i).filter((z) => z.x.k === "run" && mine(pr, z.x) && !z.x.sk && !fg9(z.x, i) && ks.includes(z.k)), A_ = Z.filter((z) => !z.x.done && z.k >= TODAY), E = { days: [...new Set(Z.filter((z) => z.x.done || z.k >= TODAY).map((z) => dw(z.k)))].sort((a2, b) => a2 - b), pin: {}, tg: {}, td: {}, w: {}, fd: { ...(pr.ov[i] || {}).fd || {} }, ge: { ...(pr.ov[i] || {}).ge || {} }, mv: 0, ch: 0, sel: null };
    A_.forEach((z) => {
      const d = dw(z.k);
      E.pin[d] = z.x.j;
      if (z.x.me) E.tg[d] = z.x.m;
      if (z.x.tu) E.td[d] = z.x.t;
    });
    E.sel = A_.length ? dw(A_[0].k) : Math.max(0, ks.indexOf(TODAY));
    return E;
  };
  const rk9 = () => {
    const at = () => {
      const e = $(".ed9");
      return e ? e.getBoundingClientRect().top : null;
    }, y = view().scrollTop, t = at();
    re();
    const fix = () => {
      view().scrollTop = y;
      const u = at();
      if (t != null && u != null && Math.abs(u - t) > 0.4) {
        view().scrollTop += u - t;
        const g = t - at();
        if (Math.abs(g) > 0.4) {
          let e = $("#rk9s");
          if (!e) {
            e = document.createElement("div");
            e.id = "rk9s";
            view().append(e);
          }
          e.style.height = e.offsetHeight + Math.abs(g) + 4 + "px";
          view().scrollTop += at() - t;
        }
      }
    };
    fix();
    requestAnimationFrame(fix);
  };
  A.ed9 = () => {
    const pr = pr9(W9.id);
    W9.ed = W9.ed ? null : newE(pr, W9.i);
    U.o = null;
    re();
    view().scrollTop = 0;
  };
  const ovE = (E) => ({ ge: { ...E.ge }, fd: { ...E.fd }, days: E.days, pin: { ...E.pin }, tg: { ...E.tg }, td: { ...E.td } });
  const free9 = (pr, i) => {
    const L = [];
    ks7(pr, i).forEach((k) => (Plan.d[k] || []).forEach((x) => {
      if (x.k === "run" && mine(pr, x) && x.hd && !x.done && k >= TODAY && !fg9(x, i)) L.push(x);
    }));
    return L;
  };
  const putw = (pr, i, E) => {
    const ks = ks7(pr, i);
    for (const u in E.w) {
      const w = E.w[u], k = ks.find((q) => (Plan.d[q] || []).some((x2) => x2.u === u));
      if (!k) continue;
      const x = Plan.d[k].find((y) => y.u === u);
      if (w.m) setm(x, w.m);
      if (!w.x && (w.d == null || ks[w.d] === k)) continue;
      Plan.d[k] = Plan.d[k].filter((y) => y !== x);
      if (w.x) continue;
      const t = ks[w.d];
      x.hd = 1;
      setw(x, t);
      if (x.two && !runs(t).length) delete x.two;
      Plan.d[t] = [...Plan.d[t] || [], x];
    }
  };
  const hp9 = (pr, i, L) => {
    const ks = ks7(pr, i), R2 = [], at = (k) => ks.includes(k) ? L.filter((z) => z.k === k && !z.x.sk).map((z) => z.x) : runs(k);
    for (let n = -1; n < 7; n++) {
      const k = kn(ks[0], n), q = kn(k, 1), A_ = at(k).filter(hot), B = at(q).filter(hot);
      if (q < TODAY || !A_.length || !B.length || ![...A_, ...B].some((x) => P9.hard(g9(x)))) continue;
      const z = [...B.map((x) => [q, x]), ...A_.map((x) => [k, x])].find(([d, x]) => ks.includes(d) && d >= TODAY && !x.done && P9.hard(g9(x)) && mine(pr, x) && x.j != null);
      R2.push({ t: `${K7[dw(k)]}, ${K7[dw(q)]} 빠른 날 연속`, z });
    }
    return R2;
  };
  const prev = (pr, i) => {
    const E = W9.ed, ks = ks7(pr, i), K = [], H = free9(pr, i), d0 = Plan.d;
    H.forEach((x) => x.hd = 0);
    Plan.d = { ...d0 };
    ks.forEach((k) => {
      if (d0[k]) Plan.d[k] = d0[k].map((x) => E.w[x.u] ? { ...x } : x);
    });
    putw(pr, i, E);
    ks.forEach((k) => (Plan.d[k] || []).forEach((x) => {
      if (!x.sk && (x.k === "str" ? x.src !== "p9" || mine(pr, x) : !mine(pr, x) || x.done || k < TODAY || fg9(x, i))) K.push({ k, x });
    }));
    const o0 = pr.ov[i];
    pr.ov[i] = ovE(E);
    const N = plan9(pr, i, pr.ov[i]).map(({ k, r }) => ({ k, x: { ...mk9(pr, i, k, r), u: "v" + r.j + k } }));
    E.nt = E.ch ? [...pr.nt || []] : [];
    E.up = pr.up;
    const R2 = pr.W[i].R, got = /* @__PURE__ */ new Set([...N.map((z) => String(z.x.j)), ...K.filter((z) => mine(pr, z.x) && !fg9(z.x, i)).map((z) => String(z.x.j))]), O = org9(pr), J0 = new Set(ks.flatMap((k) => (d0[k] || []).filter((x) => mine(pr, x)).map((x) => String(x.j))));
    if (!pr.mine && E.ch) R2.forEach((r, j) => {
      if (J0.has(String(j)) && !got.has(String(j)) && !O.has(i + "." + j) && !(pr.cut || []).includes(i + "." + j)) E.nt.push(`${P9.NM[r.g]} ${r.m}분은 빠져요`);
    });
    o0 ? pr.ov[i] = o0 : delete pr.ov[i];
    H.forEach((x) => x.hd = 1);
    Plan.d = d0;
    if (E.up) E.up = lt9_(pr, i, E);
    E.L = [...K, ...N].sort((p, q) => p.k < q.k ? -1 : p.k > q.k ? 1 : (p.x.k === "str") - (q.x.k === "str") || !!q.x.pid - !!p.x.pid);
    if (pr.mine && E.ch) hp9(pr, i, E.L).forEach((z) => E.nt.push(z.t));
    return E.L;
  }, vis9 = (pr, z) => z.x.src !== "p9" || hit(pr, z.x);
  const nxm = (pr, i) => pr.W[i + 1] ? its(pr, i + 1).filter((z) => hit(pr, z.x) && z.x.k === "run" && !z.x.sk).reduce((s, z) => s + z.x.m, 0) : 0, kf9 = (pr, i) => {
    const w = pr.W[i + 1];
    if (!w || w.ez || w.t || w.R.some((r) => r.race)) return 0;
    const a2 = nxm(pr, i), o = pr.ov[i + 1];
    pr.ov[i + 1] = { ...o || {}, kf: 0.85, kb: i };
    fill9(pr);
    if (nxm(pr, i) < a2) return 1;
    o ? pr.ov[i + 1] = o : delete pr.ov[i + 1];
    fill9(pr);
    return 0;
  }, lt9_ = (pr, i, E) => sim(() => {
    const q = pr9(pr.id);
    free9(q, i).forEach((x) => x.hd = 0);
    putw(q, i, E);
    q.ov[i] = ovE(E);
    fill9(q);
    return kf9(q, i);
  });
  const ow90 = (pr, { x }) => {
    const o = x.src !== "p9" || x.pid === pr.id, f = !o || x.jm != null || x.race || x.mid, lo = x.k === "str" ? 5 : 10;
    return `<div class="ow90"><div class="row sb"><b class="dy91">${nm9(x)}</b>${f ? `<b>${x.m}분</b>` : `<div class="n9"><button class="ib" aria-label="${nm9(x)} 5분 줄이기" ${a("ow9", x.u, Math.max(lo, x.m - 5))}>${ic("minus", 22)}</button><b class="n9m">${x.m}<small>분</small></b><button class="ib" aria-label="${nm9(x)} 5분 늘리기" ${a("ow9", x.u, x.m + 5)}>${ic("plus", 22)}</button></div>`}</div>${f ? "" : `<div class="dr9"><button class="chip" ${a("ox9", x.u)}>휴식</button><button class="chip" ${a("oo9", x.u)}>${ic("swap", 18)}다른 요일로</button></div>`}</div>`;
  };
  A.ow9 = (u, m) => {
    const E = W9.ed;
    E.w[u] = { ...E.w[u], m: Math.min(300, +m) };
    E.ch = 1;
    rk9();
  };
  A.ox9 = (u) => {
    const E = W9.ed;
    E.w[u] = { ...E.w[u], x: 1 };
    E.ch = 1;
    rk9();
  };
  A.oo9 = (u) => {
    W9.ed.mv = String(u);
    rk9();
  };
  const BH = 128, ed9 = (pr, i, L) => {
    const E = W9.ed, ks = ks7(pr, i), mx = E.mx0 = Math.max(120, ...L.map((z2) => z2.x.m)), at = (d2) => L.filter((z2) => z2.k === ks[d2]), d = E.sel, S0 = at(d), ow = (q) => !q.x.done && (!mine(pr, q.x) || fg9(q.x, i) || q.x.k === "str"), lk = (q) => q.x.k === "run" && !q.x.two && (q.x.done || ow(q)), z = S0.find((q) => !q.x.done && !ow(q)), OW = S0.filter(ow), own = S0.some(lk), m = z ? z.x.m : 0, nov = P9.novice(pr.p), fix = z && (z.x.race || z.x.mid), mu = typeof E.mv === "string" ? L.find((q) => q.x.u === E.mv) : null;
    return `<div class="ed9"><div class="br9">${ks.map((k, q) => {
      const Q = at(q), y = Q[0], n = Q.reduce((s, z2) => s + mn9(z2.x), 0), dis = k < TODAY || Q.length > 0 && Q.every((z2) => z2.x.done) || !!E.mv && (mu ? mu.x.k === "run" && q !== d && Q.some((z2) => z2.x.k === "run") : Q.some(lk)), on = E.sel === q && !dis;
      return `<button class="${on ? "on" : ""} ${dis ? "ps" : ""} ${E.mv && !dis && !on ? "mv" : ""}" ${dis ? "disabled" : ""} style="--c:${y ? cv(g9(y.x)) : "var(--mut)"}" aria-pressed="${on}" aria-label="${K7[q]}요일 ${y ? nm9(y.x) + " " + n + "분" : "쉼"}" ${a(E.mv ? "mv9" : "sl9", q)}><span><em>${n || ""}</em><i style="height:${n ? Math.max(20, Math.round(n / mx * BH)) : 6}px">${on && !own && !fix && !OW.length ? `<u data-kn="${q}"></u>` : ""}</i></span><small>${y ? y.x.race || y.x.mid ? "대회" : SN[g9(y.x)] : "쉼"}</small><b>${K7[q]}<s>${pd(k).getDate()}</s></b></button>`;
    }).join("")}</div>${E.mv ? `<div class="row sb mv90"><b>${K7[d]}요일 ${mu ? nm9(mu.x) : "훈련"}, 어느 날로</b><button class="ib" aria-label="그만두기" ${a("mvx9")}>${ic("x", 22)}</button></div>` : ks[d] < TODAY ? "" : `<div class="dy90"><div class="row sb"><b class="dy91">${K7[d]}요일${OW.length ? " 달리기" : ""}</b>${own && !z || fix ? OW.length ? "" : "<span></span>" : `<div class="n9"><button class="ib" aria-label="5분 줄이기" ${m ? "" : "disabled"} ${a("tg9", d, m - 5)}>${ic("minus", 22)}</button><b class="n9m">${m ? m + "<small>분</small>" : "쉼"}</b><button class="ib" aria-label="5분 늘리기" ${a("tg9", d, m ? m + 5 : 20)}>${ic("plus", 22)}</button></div>`}</div>${own && !z || fix ? "" : `<div class="tc9">${[[0, "쉼"], [30, "30분"], [45, "45분"], [60, "60분"], [90, "90분"], [120, "120분"]].map(([v, t]) => `<button class="chip ${m === v ? "on" : ""}" aria-pressed="${m === v}" ${a("tg9", d, v)}>${t}</button>`).join("")}</div>${$(".wide") && z && (z.x.rw || z.x.g === "w" && z.x.m > lim9(ks[0])) ? `<div class="row sb wl90"><p class="wa9">${ic("alert", 18)}<span>최근보다 많이 길어요</span></p><button class="chip" ${a("tg9", d, lim9(ks[0]))}>${lim9(ks[0])}분으로</button></div>` : ""}${z ? `<div class="dr9"><button class="chip" ${a("mvo9")}>${ic("swap", 18)}다른 요일로</button></div>` : ""}`}${OW.map((q) => ow90(pr, q)).join("")}</div>`}${E.nt && E.nt.length ? `<div class="nt9">${[...new Set(E.nt)].slice(0, 3).map((t) => `<p>${t}</p>`).join("")}</div>` : ""}${E.up ? `<div class="nt9"><p>다음 주는 조금 가볍게</p></div>` : ""}</div>`;
  };
  const MXL = [0, 30, 45, 60, 90, 120], dayr = (d, t, m, ft, fm) => `<div class="dr9"><b>${K7[d]}</b><button class="ib" aria-label="${K7[d]}요일 30분 앞으로" ${a(ft, d, tadd9(t, -30))}>${ic("minus", 20)}</button><em>${tl(t)}</em><button class="ib" aria-label="${K7[d]}요일 30분 뒤로" ${a(ft, d, tadd9(t, 30))}>${ic("plus", 20)}</button>${fm ? `<button class="chip ${m && m < 900 ? "on" : ""}" aria-label="${K7[d]}요일 하루 최대" ${a(fm, d, MXL[(MXL.findIndex((v) => v === (m < 900 ? m : 0)) + 1) % MXL.length])}>${m && m < 900 ? m + "분까지" : "제한 없음"}</button>` : ""}</div>`;
  A.sl9 = (d) => {
    W9.ed.sel = +d;
    W9.ed.mv = 0;
    rk9();
  };
  A.mvo9 = () => {
    W9.ed.mv = 1;
    rk9();
  };
  A.mvx9 = () => {
    W9.ed.mv = 0;
    rk9();
  };
  A.et9 = (d, t) => {
    W9.ed.td[+d] = t;
    W9.ed.ch = 1;
    rk9();
  };
  A.tg9 = (d, m) => {
    const E = W9.ed, pr = pr9(W9.id);
    d = +d;
    m = Math.max(0, Math.min(300, +m));
    E.ch = 1;
    if (m < 10) {
      E.days = E.days.filter((x) => x !== d);
      delete E.tg[d];
      delete E.pin[d];
      return rk9();
    }
    if (!E.days.includes(d)) {
      if (E.days.length >= 6) return toast("휴식일은 1일 이상이에요");
      if (P9.novice(pr.p) && E.days.length >= 4) return toast("처음에는 한 주에 네 번까지예요");
      E.days = [...E.days, d].sort((a2, b) => a2 - b);
    }
    E.tg[d] = m;
    rk9();
  };
  A.mv9 = (q) => {
    const E = W9.ed, pr = pr9(W9.id), d = E.sel, ks = ks7(pr, W9.i);
    q = +q;
    if (typeof E.mv === "string") {
      const u = E.mv;
      E.mv = 0;
      if (q !== d) {
        E.w[u] = { ...E.w[u], d: q };
        E.ch = 1;
        E.sel = q;
      }
      return rk9();
    }
    const at = (n) => (E.L || []).find((z) => z.k === ks[n] && z.x.k === "run" && mine(pr, z.x) && !z.x.done && !fg9(z.x, W9.i)), x = at(d), y = at(q);
    E.mv = 0;
    if ((E.L || []).some((z) => z.k === ks[q] && z.x.k === "run" && !z.x.two && (!mine(pr, z.x) || z.x.done || fg9(z.x, W9.i)))) return rk9();
    E.ch = 1;
    if (!x || y && (y.x.race || y.x.mid)) return rk9();
    const J = E.pin[d] != null ? E.pin[d] : x.x.j, J2 = y ? E.pin[q] != null ? E.pin[q] : y.x.j : null, g1 = E.tg[d], g2 = E.tg[q];
    delete E.pin[d];
    delete E.pin[q];
    delete E.tg[d];
    delete E.tg[q];
    for (const n in E.pin) if ([J, J2].some((v) => v != null && String(v) === String(E.pin[n]))) delete E.pin[n];
    E.pin[q] = J;
    if (g1 != null) E.tg[q] = g1;
    if (y) {
      E.pin[d] = J2;
      if (g2 != null) E.tg[d] = g2;
    } else {
      E.days = [...E.days.filter((n) => n !== d), q].sort((a2, b) => a2 - b);
      if (E.td[d] && !E.td[q]) E.td[q] = E.td[d];
    }
    E.fd = { ...E.fd, [q]: 1 };
    if (y) E.fd[d] = 1;
    E.sel = q;
    rk9();
  };
  const rzw = (pr, i) => pr.rz && mon(pr.rz.at) === mon(wkS(pr, i)), chg = (pr, i) => {
    const o = pr.ov[i], q = i + ".";
    if (rzw(pr, i) || o && (o.tg || o.days) || (pr.cut || []).some((c) => c.startsWith(q))) return 1;
    for (const k in Plan.d) if (k >= TODAY) {
      for (const x of Plan.d[k]) if (!x.done && (mine(pr, x) && x.hd && String(x.o).startsWith(q) || rep9(pr, x, q))) return 1;
    }
    return 0;
  }, rep9 = (pr, x, q) => x.src !== "p9" && (x.rep || []).some((z) => z[0] === pr.id && z[1].startsWith(q));
  A.rs90 = () => {
    const pr = pr9(W9.id), i = W9.i, s = snap(), b = wmap(pr, i), q0 = i + ".";
    if (rzw(pr, i)) delete pr.rz;
    for (const k in Plan.d) if (k >= TODAY) {
      Plan.d[k] = Plan.d[k].filter((x) => x.done || !rep9(pr, x, q0));
      Plan.d[k].forEach((x) => {
        if (mine(pr, x) && !x.done && String(x.o).startsWith(q0)) x.hd = 0;
      });
    }
    pr.cut = (pr.cut || []).filter((c) => !c.startsWith(q0));
    const o = pr.ov[i] || {}, q = pr.ov[i + 1];
    if (o.bk) {
      const { W, ...z } = o.bk;
      pr.p = { ...pr.p, ...z };
      pr.W = W;
    }
    if (q && q.kb === i) {
      delete q.kf;
      delete q.kb;
      if (!Object.keys(q).length) delete pr.ov[i + 1];
    }
    delete pr.ov[i];
    W9.ed = null;
    fill9(pr);
    redo();
    say9((o.bk ? "앞으로도 처음대로. " : "") + (dif9(b, wmap(pr, i)) || "처음 그대로예요"), undo(s));
  };
  let KN = null;
  document.addEventListener("pointerdown", (e) => {
    const u = e.target.closest && e.target.closest("[data-kn]");
    if (!u || !W9.ed) return;
    e.preventDefault();
    const i = u.parentNode;
    KN = { d: +u.dataset.kn, y: e.clientY, h: i.offsetHeight, i, em: i.parentNode.querySelector("em"), mx: W9.ed.mx0, m: null };
  });
  document.addEventListener("pointermove", (e) => {
    if (!KN) return;
    e.preventDefault();
    const h = Math.max(4, Math.min(BH * 1.5, KN.h + KN.y - e.clientY));
    KN.m = Math.min(240, Math.round(h / BH * KN.mx / 5) * 5);
    if (KN.m < 10) KN.m = 0;
    KN.i.style.height = h + "px";
    KN.em.textContent = KN.m || "쉼";
  }, { passive: false });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, () => {
    const k = KN;
    KN = null;
    if (!k || k.m == null) return;
    gup.t = Date.now();
    A.tg9(k.d, k.m);
  }));
  const est9 = (pr) => {
    const e = P9.est(pr.p).lo, n0 = now_(pr);
    let a2 = 0, b = 0, p2 = [0, 0];
    a2 = pr.mine ? pr.W.reduce((s, w) => s + w.R.reduce((q2, r2) => q2 + r2.m, 0), 0) : P9.full(pr.W, pr.p, dw(pr.start));
    for (const k2 in Plan.d) Plan.d[k2].forEach((x) => {
      if (x.k !== "run" || !hit(pr, x) || x.sk) return;
      if (x.rc && mine(pr, x)) {
        const [i, j] = String(x.o).split("."), r2 = ((pr.W[i] || {}).R || [])[j];
        if (r2) a2 -= Math.max(0, r2.m - wgt(pr, x));
      }
      if (x.done) b += wgt(pr, x);
      if (k2 < TODAY && k2 >= kn(TODAY, -14)) {
        p2[1] += x.m;
        if (x.done) p2[0] += x.did || x.m;
      }
    });
    let f = lef9(pr);
    const q = p2[1] ? p2[0] / p2[1] : 1;
    if (q < 0.8) f *= q;
    const k = a2 ? Math.min(1, (b + f) / a2) : 1, v = pr.p.now - (pr.p.now - e) * k;
    const h = typeof R9 !== "undefined" && R9.hf ? R9.hf(pr) : 0, r = k >= 1 && n0 >= pr.p.now ? e : Math.min(v, n0 < pr.p.now ? n0 : v);
    return Math.round(h ? Math.min(Math.max(r, h), n0) : r);
  };
  A.dd9 = (d) => {
    const E = W9.ed;
    d = +d;
    const nov = P9.novice(pr9(W9.id).p);
    if (!E.days.includes(d) && nov && E.days.length >= 4) return toast("처음에는 한 주에 네 번까지예요");
    if (!E.days.includes(d) && E.days.length >= 6) return toast("휴식일은 1일 이상이에요");
    E.days = E.days.includes(d) ? E.days.filter((x) => x !== d) : [...E.days, d].sort();
    rk9();
  };
  A.hpk9 = (w, j) => {
    closeSheet();
    if (j === "-") W9.ed.ok = 1;
    else W9.ed.ge[j] = 1;
    A.es9(w);
  };
  A.es9 = (w) => {
    const pr = pr9(W9.id), E = W9.ed;
    if (pr.mine && E.ch && !E.ok) {
      const o = hp9(pr, W9.i, its(pr, W9.i)).map((z) => z.t), q = hp9(pr, W9.i, prev(pr, W9.i)).find((z) => !o.includes(z.t));
      if (q) return sheet(`<div class="p s9"><h2 class="h2">${q.t}</h2>${q.z ? `<button class="btn mb9" ${a("hpk9", w, q.z[1].j)}>${K7[dw(q.z[0])]}요일을 편하게로</button>` : ""}<button class="btn gh" ${a("hpk9", w, "-")}>그대로</button></div>`);
    }
    const s = snap(), i = W9.i, b = wmap(pr, i), lgd = () => {
      const z = its(pr, i).find((z2) => z2.x.lg && mine(pr, z2.x));
      return z && dw(z.k);
    };
    if (!E.ch) {
      W9.ed = null;
      return re();
    }
    const bk = (pr.ov[i] || {}).bk, OW = Object.keys(E.w).map((u) => {
      const y = F9(u);
      if (!y) return;
      if (E.w[u].x && y[2].src === "p9") cutj(y[2]);
      return { ...E.w[u], k: y[0], x0: { ...y[2] } };
    }).filter(Boolean);
    free9(pr, i).forEach((x) => x.hd = 0);
    putw(pr, i, E);
    pr.ov[i] = { ...ovE(E), ...bk ? { bk } : {} };
    W9.ed = null;
    fill9(pr);
    let lt = E.up ? kf9(pr, i) : 0, far = "";
    if (+w !== 1) {
      const p0 = pr.p, n0 = p0.days.length, W0 = pr.W;
      pr.ov[i].bk = bk || { days: [...p0.days], n: p0.n, long: [...p0.long], mx: p0.mx ? { ...p0.mx } : null, mi: p0.mi ? { ...p0.mi } : null, miw: p0.miw || 0, t: { ...p0.t }, W: pr.W };
      if (E.days.length) {
        pr.p.days = [...E.days];
        pr.p.n = E.days.length;
      }
      pr.p.t = { ...pr.p.t, ...E.td };
      const l = lgd();
      if (l != null) pr.p.long = [l];
      const Q = its(pr, i).filter((z) => z.x.k === "run" && mine(pr, z.x) && !fg9(z.x, i)), up = [];
      if (pr.mine) {
        const O = org9(pr), B = W0[i].R, C = {};
        Q.forEach((z) => {
          if (!z.x.done && z.k >= TODAY) C[z.x.j] = { d: dw(z.k), m: z.x.m, g: z.x.g };
        });
        const nw = Object.keys(C).filter((j) => !B[j]).map((j) => C[j]);
        pr.W = W0.map((q, n) => n <= i ? q : { ...q, R: [...q.R.flatMap((r, j) => {
          const z = C[j], b0 = B[j];
          return !b0 || O.has(i + "." + j) && !z ? [r] : z ? [{ ...r, ...E.ge[j] ? { g: "e", i: null } : {}, d: z.d, m: z.m === b0.m ? r.m : Math.max(10, P9.r5(z.m * r.m / b0.m)) }] : [];
        }), ...nw] });
      } else {
        const M = { ...pr.p.mx || {} }, I = { ...pr.p.mi || {} };
        let c = 0;
        Q.forEach((z) => {
          const d = dw(z.k), x = z.x;
          if (E.tg[d] == null) return;
          if (x.was && x.m < x.was) {
            M[d] = x.m + wmn();
            c = 1;
            delete I[d];
          } else {
            if (M[d] < x.m + wmn()) delete M[d];
            if (x.was && x.m > x.was && !"zy".includes(x.g)) {
              I[d] = x.m;
              up.push(d);
            }
          }
        });
        for (const d in I) if (!E.days.includes(+d)) delete I[d];
        if (c || pr.p.mx) pr.p.mx = Object.keys(M).length ? M : null;
        pr.p.mi = Object.keys(I).length ? I : null;
        pr.p.miw = i;
        if (n0 !== pr.p.n) {
          const N = P9.weeks({ ...pr.p, weeks: pr.p.weeks });
          if (!N.no) pr.W = pr.W.map((q, j) => j <= i ? q : { ...N.W[j] || q, ...q.H ? { H: q.H } : {} });
        }
      }
      OW.forEach((o) => {
        const x = o.x0;
        if (mine(pr, x) && x.k === "str") pr.W = pr.W.map((q, n) => n <= i || !q.H ? q : { ...q, H: q.H.flatMap((h) => {
          if (h.j !== x.j) return [h];
          const w = { k: "str", id: h.id, m: h.m };
          return o.x ? [] : [{ ...h, d: o.d ?? h.d, ...o.m && xmin(w, o.m) ? { m: w.m, id: w.id } : {} }];
        }) });
        else if (x.rp) {
          for (const k of Object.keys(Plan.d).sort()) if (k > kn(wkS(pr, i), 6)) {
            for (const y of [...Plan.d[k]]) if (y.rp === x.rp && !y.done && !y.mv9) {
              if (o.m) setm(y, o.m);
              if (o.x || o.d != null) {
                Plan.d[k] = Plan.d[k].filter((z) => z !== y);
                if (!o.x) {
                  const q = kn(mon(k), o.d);
                  y.mv9 = 1;
                  (Plan.d[q] = Plan.d[q] || []).push(y);
                }
              }
            }
          }
        }
      });
      for (const k in Plan.d) Plan.d[k].forEach((y) => delete y.mv9);
      fill9(pr);
      up.forEach((d) => {
        if (far) return;
        const L = [];
        for (let j = i + 1; j < pr.W.length; j++) {
          if (pr.W[j].ez || pr.W[j].t || (pr.ov[j] || {}).kf) continue;
          const z = its(pr, j).find((z2) => z2.x.k === "run" && mine(pr, z2.x) && dw(z2.k) === d);
          if (z && !"zy".includes(z.x.g)) L.push(z.x.m);
        }
        const m = pr.p.mi[d];
        if (L.length && Math.min(...L) < m) far = Math.max(...L) < m ? `. 뒤 주는 ${Math.max(...L)}분까지` : L[0] < m ? `. 다음 주는 ${L[0]}분부터` : "";
      });
    }
    if (+w === 1 && !lt && pr.ov[i] && !pr.ov[i].bk && !pr.ov[i].kf && !(pr.cut || []).some((c) => c.startsWith(i + "."))) {
      const o = pr.ov[i], P = JSON.stringify(Plan.d), sg = () => its(pr, i).map((z) => [z.k, z.x.k, z.x.src, z.x.id, z.x.j, z.x.g, z.x.m, z.x.t || ""].join()).sort().join("|"), v = sg();
      its(pr, i).forEach((z) => {
        if (mine(pr, z.x) && !z.x.done && z.k >= TODAY) z.x.hd = 0;
      });
      delete pr.ov[i];
      fill9(pr);
      if (sg() !== v) {
        Plan.d = JSON.parse(P);
        pr.ov[i] = o;
      }
    }
    redo();
    const t = dif9(b, wmap(pr, i)), e = +w !== 1 && pr.p.aim === "time" ? `. 마치면 약 ${P9.hms(est9(pr))}` : lt ? ". 다음 주는 조금 가볍게" : "";
    say9s((+w === 1 ? `${i + 1}주차만. ` : "앞으로 계속. ") + (t || "그대로예요") + far + e, s);
  };
  function drag9(v) {
  }
  const SN = { w: "달리기와 걷기", e: "이지런", l: "롱런", t: "템포런", __: "꾸준히", f: "빠르게", h: "언덕", r: "페이스", z: "기록", y: "완주", s: "헬스", x: "달리기" };
  function calT() {
    if (window.PG5 && PG5.cal) return PG5.cal();
    const f = TS.cm ? pd(TS.cm) : pd(TS.cd.slice(0, 8) + "01"), s = iso(dadd(f, -dm(f.getDay()))), n = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7), pr = on9(), wn = (k2) => {
      if (!pr) return "";
      const i = Math.round((pd(k2) - pd(w0(pr))) / 864e5) / 7;
      return i >= 0 && i < pr.W.length ? i + 1 + "주" : "";
    }, k = TS.cd, L = Plan.d[k] || [], past = k < TODAY;
    return `<div class="hero ch9">${tabs("cal")}<div class="row sb p"><h1 class="hm9">${f.getMonth() + 1}월</h1><span class="row" style="gap:0"><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back")}</button><button class="b" style="height:48px;padding:0 10px" ${a("dayj", TODAY)}>오늘</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right")}</button></span></div><div class="cg9 ${pr ? "" : "nw"}">${pr ? "<span></span>" : ""}${[...K7].map((x) => `<span>${x}</span>`).join("")}${Array.from({ length: n }, (_, w) => {
      const m = kn(s, w * 7);
      return (pr ? `<em class="${wn(m) && mon(TODAY) === m ? "c" : ""}">${wn(m)}</em>` : "") + Array.from({ length: 7 }, (_2, d) => {
        const q = kn(m, d), Q = (Plan.d[q] || []).filter((x) => !x.sk), o = pd(q).getMonth() !== f.getMonth();
        return `<button class="${q === k ? "on" : ""} ${q === TODAY ? "td" : ""}" style="${o ? "opacity:.45" : ""}" aria-pressed="${q === k}" aria-label="${dfull(q)}, ${Q.map((x) => nm9(x) + " " + mn9(x) + "분").join(", ") || "비어 있어요"}" ${a("dayj", q)}><b>${pd(q).getDate()}</b>${Q.slice(0, 2).map((x) => `<i class="${x.done ? "f" : q < TODAY ? "m" : ""}" style="--c:${cv(g9(x))}">${x.race || x.mid ? "대회" : SN[g9(x)]}</i>`).join("")}${Q.length > 2 ? `<small>+${Q.length - 2}</small>` : ""}</button>`;
      }).join("");
    }).join("")}</div></div>
<div class="pg9"><h2 class="h9 dy9">${k === TODAY ? "오늘, " : ""}${dfull(k)}</h2>${L.filter((x) => !x.sk).map((x) => row9(x, k, { day: 0, cal: 1 })).join("")}${past ? L.length ? "" : `<p class="em9">쉰 날</p><button class="btn gh" ${a("pd9", k)}>${ic("plus", 20)}러닝 기록 추가</button>` : `<div class="two9 ${L.length ? "" : "big"}"><button ${a("ad9", "run")}>${ic("shoe", 30)}<b>러닝</b></button><button ${a("ad9", "str")}>${ic("gym", 30)}<b>헬스</b></button></div>`}${past ? "" : `<button class="btn gh we9" ${a("cp9")}>${ic("repeat", 20)}이 주를 다른 주에도</button>`}</div>`;
  }
  const own9 = () => 0;
  A.pd9 = (k, m) => {
    m = +m || 30;
    sheet(`<div class="p s9"><h2 class="h2">${dfull(k)}</h2><div class="n9 ctr"><button class="ib" aria-label="5분 줄이기" ${a("pd9", k, Math.max(5, m - 5))}>${ic("minus", 22)}</button><b class="n9m">${m}<small>분</small></b><button class="ib" aria-label="5분 늘리기" ${a("pd9", k, m + 5)}>${ic("plus", 22)}</button></div>${own9(m) ? `<p class="ow9"><b>${own9(m)}</b>km</p>` : ""}<button class="btn mt" ${a("ps90", k, m)}>${$(".wide") ? "달렸어요" : "기록 추가"}</button></div>`);
  };
  A.ps90 = (k, m) => {
    const s = snap(), x = { ...Plan.mk("run", "이지런", +m, "own"), g: "e", n: P9.NM.e, done: 1, did: +m, hnd: 1, ...own9(m) ? { dk: own9(m), smp: 1 } : {} };
    (Plan.d[k] = Plan.d[k] || []).push(x);
    if (own9(m)) rcy();
    closeSheet();
    guard();
    redo();
    if (A.rnlg) A.rnlg(k, x); // 기록에도 같은 것을(571)
    say9($(".wide") ? `${dl(k)} ${m}분, 적었어요` : `${own9(m) ? own9(m) + "km" : m + "분"} 추가했어요`, () => {
      undo(s)();
      if (A.gylx) A.gylx(x.u);
      if (own9(m)) {
        rcy();
        re();
      }
    });
  };
  A.ad9 = (g) => {
    S.ad9 = TS.cd;
    A.tt(g);
  };
  A.adx9 = () => {
    S.ad9 = null;
    TS.t = "cal";
    re();
  };
  const banner = () => S.ad9 ? `<div class="bn9">${ic("cal", 20)}<b class="f1">${dfull(S.ad9)}에 추가</b><button class="ib" aria-label="그만두기" ${a("adx9")}>${ic("x", 20)}</button></div>` : "";
  const D = {};
  function add92(k, id, m, g) {
    Object.assign(D, { k, id, m: +m, g, ds: S.ad9 ? [S.ad9] : [], w: 0 });
    addS9();
    if (S.ad9 && !WB5()) {
      const b = document.querySelectorAll('#layer [data-a^="dg9"]');
      if (b.length === 1 && !document.querySelector("#layer .wa9")) A.dg9();
    }
  }
  const dummy = () => ({ ...D.k === "run" ? Plan.mk("run", D.id, D.m) : Plan.mk("str", D.id, D.m), ...D.g || {}, src: "own" });
  const nd9 = (n) => ["", "하루", "이틀", "세 날", "네 날", "다섯 날", "여섯 날", "이레"][n] || n + "개 날", wend = () => {
    const o = on9();
    return o ? kn(wkS(o, o.W.length - 1), 6) : kd(83);
  }, dsW = () => {
    if (!D.w) return D.ds;
    const e = wend();
    return [...new Set(D.ds.flatMap((k) => Array.from({ length: 52 }, (_, n) => kn(k, 7 * n)).filter((k2) => k2 <= e)))].sort();
  };
  function addS9() {
    const x = dummy(), ds = dsW(), bad = D.ds.map((k) => [k, runs(k).filter((y) => !y.done)]).filter(([, L]) => D.k === "run" && L.length), run = D.k === "run", easy = $(".wide") && run && bg9() && g9(x) !== "w" && (hot(x) || x.m > bgL()), two = $(".wide") && run && hot(x) && bad.find(([, L]) => L.some(hot)), r = easy ? "아직은 달리기와 걷기가 좋아요" : $(".wide") && run && x.m > lim9() && !"zy".includes(x.g || "-") ? lnw() : ds.map((k) => risk(x, k, ds)).find(Boolean) || (two ? `${e9(dn9(two[0]))} 빠른 훈련이 2개예요` : "");
    sheet(`<div class="p s9"><h2 class="h2"><i class="g7n" data-g="${g9(x)}">${nm9(x)}</i> ${x.m}분</h2>${dgrid(kn(TODAY, -((dw(TODAY) + 1) % 7)), !$(".wide") ? 2 : 5, (k) => `${k < TODAY ? "disabled" : ""} ${a("ds9", k)}`, (k) => D.ds.includes(k))}<button class="sw9" ${$(".wide") ? "" : "hidden"} role="switch" aria-checked="${!!D.w}" ${a("dw9")}><b>매주${D.w ? `<small>${md(pd(wend()))}까지</small>` : ""}</b><span class="sw ${D.w ? "on" : ""}"><i></i></span></button>${r ? `<p class="wa9">${ic("alert", 18)}<span>${r}</span></p>` : ""}${easy ? `<button class="btn mb9" ${a("dez9")}>${((e) => `${e.g.n} ${e.m}분으로`)(ez9())}</button>` : ""}${bad.length && ($(".wide") || D.ds.length === 1) ? `<p${bad.length > 1 ? ' class="mny"' : ""}>${!$(".wide") && bad.length > 2 ? `선택한 날 가운데 ${bad.length}일에 러닝이 있어요` : !$(".wide") && bad.length > 1 ? `${bad.map(([k]) => diff(k) < 2 ? dl(k) : md(pd(k))).join(", ")}에 러닝이 있어요` : $(".wide") ? `${dfull(bad[0][0])}에 ${nm9(bad[0][1][0])} ${bad[0][1][0].m}분이 있어요` : `${diff(bad[0][0]) < 2 ? dl(bad[0][0]) : md(pd(bad[0][0]))} <b>${nm9(bad[0][1][0])}</b>`}</p><div class="ef9"><button class="btn ${easy && !$(".wide") ? "gh" : ""}" ${a("dg9", "r")}>${$(".wide") ? "대신" : "변경"}</button>${!$(".wide") && D.ds.some((k) => runs(k).length > 1) ? "" : `<button class="btn gh" ${a("dg9")}>${$(".wide") ? "둘 다" : "추가"}</button>`}</div>` : `<button class="btn ${easy ? "gh" : ""}" ${D.ds.length ? "" : "disabled"} ${a("dg9")}>${D.w && D.ds.length ? `매주 ${[...new Set(D.ds.map((k) => K7[(dw(k) + 1) % 7 === 0 ? 6 : dw(k)]))].join(", ")}요일에 추가` : D.ds.length > 1 ? "선택한 날에 추가" : D.ds.length ? `${diff(D.ds[0]) < 2 ? dl(D.ds[0]) : md(pd(D.ds[0])) + "에"} 추가` : "날짜를 선택해 주세요"}</button>`}</div>`);
    const h = $(".sh");
    if (h && !$(".wide")) {
      const w = h.querySelector(".sw9"), m = document.createElement("div");
      m.className = "ms9";
      [...h.querySelectorAll(".s9>.wa9,.s9>p")].forEach((e) => m.append(e));
      w && w.after(m);
    }
    h && D.o && (h.style.animation = "none");
    D.o = 1;
  }
  IC.alert = IC.alert || "M12 4l9 16H3zM12 10v4M12 17v.01";
  A.ds9 = (k) => {
    D.ds = D.ds.includes(k) ? D.ds.filter((x) => x !== k) : [...D.ds, k].sort();
    addS9();
  };
  A.dt99 = (t) => {
    D.t = t;
    S.lt9 = t;
    addS9();
  };
  A.dw9 = () => {
    D.w = !D.w;
    addS9();
  };
  A.dez9 = () => {
    const e = ez9();
    if (!$(".wide") && !D.w && D.ds.length && D.ds.every((k) => runs(k).some((y) => !y.done && g9(y) === "w"))) {
      closeSheet();
      return toast("이미 계획에 있어요");
    }
    Object.assign(D, { id: e.id, m: e.m, g: e.g });
    addS9();
  };
  A.dg9 = (r) => {
    const s = snap();
    let ds = dsW();
    if (!ds.length) return;
    ds.forEach((k) => {
      const rp_ = [];
      if (r && window.TN12) TN12.rp(k);
      if (r) Plan.d[k] = (Plan.d[k] || []).filter((y) => !(y.k === "run" && !y.done && y.jm == null && (y.src === "p9" && (cutj(y), rp_.push([y.pid, y.o])), 1)));
      const x = dummy();
      if (rp_.length) x.rep = rp_;
      if (D.w) x.rp = "r" + s[0].length;
      if (!r && runs(k).length) x.two = 1;
      (Plan.d[k] = Plan.d[k] || []).push(x);
    });
    D.o = 0;
    closeSheet();
    const back = S.ad9;
    S.ad9 = null;
    tsort();
    guard();
    if (back) {
      TS.t = "cal";
      TS.cd = back;
    }
    redo();
    const run5 = (() => {
      if (D.k !== "run") return 0;
      let b = 0;
      for (const k0 of ds) {
        let n = 1;
        for (let i = 1; runs(kn(k0, -i)).length; i++) n++;
        for (let i = 1; runs(kn(k0, i)).length; i++) n++;
        b = Math.max(b, n);
      }
      return b;
    })();
    say9(run5 >= 5 && $(".wide") ? `${ds.length}일 추가, ${run5}일 연속 러닝` : D.w ? `매주 ${[...new Set(ds.map(dw))].sort().map((d) => K7[d]).join("")}, ${md(pd(wend()))}까지 추가했어요` : ds.length > 1 ? `${ds.length < 4 ? ds.map((k) => +k.slice(8) + "일").join(", ") : "날짜 " + ds.length + "개"} 추가` : `${dle(ds[0])} 추가`, undo(s));
  };
  A.tadd = (k, id, m, g) => {
    D.o = 0;
    add92(k, id, m, g && g.g ? g : void 0);
  };
  function sim(f) {
    const d = Plan.d, p = S.p9, v = Plan.save, m = S.me9 && { ...S.me9 };
    Plan.d = JSON.parse(JSON.stringify(d));
    S.p9 = JSON.parse(JSON.stringify(p));
    Plan.save = () => {
    };
    try {
      return f();
    } finally {
      Plan.d = d;
      S.p9 = p;
      Plan.save = v;
      m ? S.me9 = m : delete S.me9;
    }
  }
  A.cp9 = () => {
    const s = mon(TS.cd), L = Array.from({ length: 7 }, (_, i) => kn(s, i)).flatMap((k, d) => (Plan.d[k] || []).filter((x) => x.src !== "p9" && x.jm == null).map((x) => x)), W = Array.from({ length: 5 }, (_, i) => kn(mon(TODAY), 7 * i)).filter((k) => k !== s);
    sheet(`<div class="p s9"><h2 class="h2">어느 주에도 똑같이</h2><p>${L.length ? `내가 담은 ${L.length}개를 베껴요` : "추가한 훈련이 없어요"}</p>${L.length ? W.map((k) => opt(span(k, kn(k, 6)), "", a("cg9", s, k))).join("") : ""}</div>`);
  };
  A.cg9 = (s, t) => {
    const z = snap();
    let n = 0;
    for (let i = 0; i < 7; i++) (Plan.d[kn(s, i)] || []).filter((x) => x.src !== "p9" && x.jm == null).forEach((x) => {
      const k = kn(t, i);
      if (k < TODAY || (Plan.d[k] || []).some((y2) => y2.id === x.id && y2.m === x.m)) return;
      const y = { ...x, u: Plan.mk("run", "이지런", 10).u };
      delete y.done;
      delete y.did;
      (Plan.d[k] = Plan.d[k] || []).push(y);
      n++;
    });
    closeSheet();
    tsort();
    redo();
    say9(`${n}개 추가`, undo(z));
  };
  const strp = (n) => {
    const f = A[n];
    if (!f) return console.error("없음", n);
    A[n] = Object.assign((...q) => f(...q.filter((x) => !(x instanceof Element || x instanceof Event))), f);
  };
  let T9N;
  const old = R.train, oldM = Mn.train;
  R.train = (p) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (!["prog", "run", "str", "cal"].includes(TS.t)) TS.t = S.ttb || "prog";
    if (TS.t === "prog" || TS.t === "cal") S.ttb = TS.t;
    if (TS.t === "prog") return progT();
    if (TS.t === "cal") return calT();
    return banner() ? old(p).replace('<div class="hero">', `<div class="hero">${banner()}`) : old(p);
  };
  Mn.train = (v, ...x) => {
    if (TS.t === "prog" || TS.t === "cal") return;
    oldM && oldM(v, ...x);
  };
  const ott = A.tt;
  A.tt = (k) => {
    if (k === "cal" || k === "prog") S.ad9 = null;
    U.o = null;
    ott(k);
  };
  const RP = {}, DP = { e: 400, l: 395, h: 380, t: 365 }, rcy = () => {
    if (typeof RC === "undefined") return;
    if (!RP.n) {
      RP.n = 1;
      RC.forEach((x) => x[5] || (RP[x[0]] = x[1]));
    }
    const own = RC.filter((x) => x[5]), L = [];
    Object.keys(Plan.d).filter((k) => k.slice(0, 7) === TODAY.slice(0, 7) && k <= TODAY).sort().reverse().forEach((k) => Plan.d[k].forEach((x) => {
      const d = +k.slice(8);
      if (x.smp && x.done) L.push([d, x.hnd ? "직접 입력" : RP[d] || "", x.dk, mmss(mn9(x) * 60 + d * 7 % 29), 0.9]);
    }));
    RC.splice(0, RC.length, ...own, ...L);
  };
  function demo(o = {}) {
  }
  {
    const o = A.es9;
    A.es9 = (w) => {
      o(w);
      if (!W9.ed) view().scrollTop = 0;
    };
  }
  T9N = ["nx9", "td9", "x9", "dn9", "nr9", "nrs9", "min9", "t9", "tset9", "al9", "wd9", "o9", "m9", "mg9", "xch9", "pm9", "ps9", "fin9", "rmq9", "rm9", "go9", "wk9", "wi9", "al9w", "ed9", "dd9", "es9", "rst9", "ad9", "adx9", "ds9", "dt99", "dw9", "dg9", "cp9", "cg9", "aw9", "pd9", "ps90", "dez9", "et9", "sl9", "mvo9", "mvx9", "tg9", "mv9", "rs90", "wke9", "ow9", "ox9", "oo9", "hpk9"];
  T9N.forEach((n) => strp(n));
  return { wkR, adh, rcy, kl9, lnw, str9, pb, est9, no9, nos9, gd9, tv, jn, onL, wtL, end9, hit, its, sim, ez9, bg9, lng9, bgL, lim9, nd9, dayr, dn9, pb, strp, wt9, past9, rest9, restC, wset, nr, last9, st9, tot9, on9, pr9, g9, nm9, cv, til, tl, dl, dfull, span, hm9, sqs, sqb, lines, key9, src9, sg9, row9, fill9, guard, risk, safe, put9, snap, undo, redo, tell, say9, opt, tabs, allw, wkS, w0, wkN, ks7, kn, kd, dw, mon, demo, add9: add92, tpick, tadd9, runs, nxt9, wcnt, missed, me9, vd9, hot, tsort, mn9, chg, setm, W9, U, wmn, plan9, mk9, apick, dgrid, K7, strip, mine, cutj, F9 };
})();
const add9 = T9.add9;
