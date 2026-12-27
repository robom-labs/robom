window.E119 = (() => {
  const { kn, mon, wkS, snap, undo, redo, say9, fill9, its, hit, onL, st9, pr9, gd9 } = T9, cp = (o) => JSON.parse(JSON.stringify(o));
  const nm = (s) => s.n, rw = (pr) => Math.floor(Math.round((pd(TODAY) - pd(mon(pr.start))) / 864e5) / 7), gl = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60);
    return [h && h + "시간", m && m + "분", x && x + "초"].filter(Boolean).join(" ");
  };
  const items = (pr, a2, b) => {
    const L = [];
    for (let w = a2; w <= b; w++) its(pr, w).forEach((z) => {
      if (z.x.k === "run" && hit(pr, z.x) && !z.x.sk) L.push({ ...z, w });
    });
    return L.sort((p, q) => p.k < q.k ? -1 : p.k > q.k ? 1 : !!p.x.done - !!q.x.done);
  };
  const over = (pr, s) => {
    if (rw(pr) > s.b) return true;
    const z = items(pr, s.a, s.b).pop();
    return !!(z && z.w === s.b && z.x.done);
  };
  const read = (pr) => {
    if (pr.mine || pr.start > TODAY) return null;
    const D = gd9(pr), S2 = D.st;
    if (!S2 || S2.length < 2) return null;
    let n = 0;
    while (n < S2.length && over(pr, S2[n])) n++;
    if (pr.sn == null) pr.sn = n;
    return { D, S: S2, n };
  };
  const rec = (pr) => {
    const m = S.me9, p = pr.p;
    if (!m || !m.now) return 0;
    const d = Math.floor(m.dist);
    if (p.now && !p.est && (p.rd && p.rn ? d === p.rd && m.now === p.rn : d === p.dist && m.now === p.now)) return 0;
    return d === p.dist ? m.now : Math.round(P9.tm(P9.DM[p.dist], P9.v0(P9.DM[d], m.now)));
  };
  const fixed = (pr) => !!(pr.p.race || pr.p.mid && pr.p.mid.d >= TODAY), next = (pr) => {
    const n = gd9(pr).next, g = n && n[n.length - 1], r = rec(pr);
    return g && !(r && r <= g) ? GX.peaks(pr.p, r || pr.p.goal, g) : 0;
  };
  let stash = null, tm_ = 0;
  const quietT = () => {
    const t = $("#toast");
    if (t && t.classList.contains("on") && t.querySelector("[data-un]")) {
      stash = [...t.childNodes];
      t.className = "";
    }
  }, backT = () => {
    const L = stash, t = $("#toast");
    stash = null;
    if (!L || !t) return;
    t.replaceChildren(...L);
    clearTimeout(tt);
    t.className = "on t9t";
    tt = setTimeout(() => t.className = "", 7e3);
  };
  function show(pr, i, D) {
    const S_ = D.st, s = S_[i], nx = S_[i + 1], all = nx ? items(pr, s.a, s.b) : items(pr, 0, S_[i].b), b = all.length, a_ = all.filter((z) => z.x.done).length, half = nx && b && a_ / b < 0.5, ext = half && rw(pr) <= s.b + 1 && (!fixed(pr) || nx.k !== "end" && nx.b - nx.a > 1 && !pr.W[nx.a].R.some((r) => r.mid || r.race)), h = D.fmt;
    let o = "";
    if (b) o += `<b class="e119-c">${b}번 중 ${a_}번 했어요</b>`;
    if (nx) {
      const x = h(D.L[nx.a]), y = h(D.L[nx.b + 1]);
      o += `<div class="e119-n"><span>다음은 ${nx.n}</span>${D.nv || x === y ? "" : `<b>${x}${ic("right", 20)}${y}</b>`}</div>`;
    } else {
      const r = rec(pr), p = pr.p, z = all[all.length - 1], q = next(pr);
      if (r) o += `<div class="e119-n"><span>새 기록</span><b>${p.now && !p.est && r < p.now ? `<s>${P9.hms(p.now)}</s>${ic("right", 20)}` : ""}${P9.hms(r)}</b></div>`;
      else if (D.go && z && z.x.done) o += `<div class="e119-n"><b>${h(D.L[D.n])} 완주</b></div>`;
      if (q) o += `<div class="e119-n e119-q"><span>다음 산</span><b>${P9.hms(q[0])}</b>${q.length > 1 ? `<span>그다음</span><b>${P9.hms(q[1])}</b>` : ""}</div>`;
    }
    GR.SEL.e119 = nx ? i + 1 : i;
    quietT();
    sheet(`<div class="p s9 e119"><h2 class="h2">${nx ? s.n : esc(pr.name)} 끝</h2><div class="e119-z ${nx ? "" : "top"}">${GR.scene({ ...D, now: s.b }, "e119")}</div><div class="e119-t">${o}</div>${ext ? `<button class="btn" ${a("sgx9", pr.id, i)}>한 주 더 하기</button><button class="btn gh" ${a("close")}>그대로 가기</button>` : nx ? `<button class="btn" ${a("close")}>${half ? "그대로 가기" : "좋아요"}</button>` : `<button class="btn" ${a("sgn9", pr.id)}>다음 목표</button>`}</div>`, (e) => light(e, !nx));
  }
  function light(e, top) {
    const z = e.querySelector(".e119-z"), m = z && z.firstElementChild, v = m && m.querySelector("svg");
    if (!v) return;
    const NS = "http://www.w3.org/2000/svg", w = z.clientWidth || 350, h = z.clientHeight, W = 350, H = v.viewBox.baseVal.height, g = v.querySelector(".gst.on"), im = g.querySelector("image"), n = (k2) => parseFloat(im.getAttribute(k2)), cx = n("x") + n("width") / 2, cy = n("y") + n("height") / 2;
    let mx = cx, my;
    const pv = [...v.querySelectorAll(".gst")].map((q) => q.querySelector("image")).map((q) => [+q.getAttribute("x") + q.getAttribute("width") / 2, +q.getAttribute("y") + q.getAttribute("height") / 2]), i = [...v.querySelectorAll(".gst")].indexOf(g);
    v.querySelectorAll(".gst").forEach((q, j) => {
      if (top ? j < i : j > i) q.style.display = "none";
    });
    if (top) {
      const f = v.querySelector("image"), fx = +f.getAttribute("x") + 4, fy = +f.getAttribute("y") + 18, p = v.querySelector(".mrl");
      mx = (cx + fx) / 2;
      my = (cy + fy) / 2;
      if (p) {
        const q = p.cloneNode();
        q.setAttribute("class", "e119-p e119-r");
        q.setAttribute("pathLength", "1");
        v.insertBefore(q, v.querySelector(".gst"));
      }
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", fx);
      c.setAttribute("cy", fy);
      c.setAttribute("r", 24);
      c.setAttribute("class", "e119-g top");
      v.prepend(c);
    } else {
      const b = pv[i - 1] || [cx, cy];
      mx = (cx + b[0]) / 2;
      my = (cy + b[1]) / 2;
      v.querySelectorAll(".msl.dsh,.cel.rt").forEach((q, j, L) => {
        q.classList.add("e119-w");
        q.style.animationDelay = (0.35 + 0.6 * j / L.length).toFixed(2) + "s";
      });
      im.setAttribute("href", "img/mt_t0.webp");
      const l = im.cloneNode(), y = g.querySelector(".mgl").cloneNode();
      l.setAttribute("href", "img/mt_t1.webp");
      l.setAttribute("class", "e119-l");
      y.setAttribute("class", "e119-g");
      im.before(y);
      im.after(l);
    }
    const k = Math.max(w / W, h / H, Math.min(1.7, h * 0.52 / Math.max(20, Math.abs(my - cy) * 2))), lim = (t, s, q) => Math.min(0, Math.max(q - s * k, t));
    m.style.transform = `translate(${lim(w / 2 - mx * k, W, w).toFixed(1)}px,${lim(h * 0.5 - my * k, H, h).toFixed(1)}px) scale(${k.toFixed(3)})`;
  }
  const free = () => {
    const l = $("#layer"), q = $("#lst");
    return l && !l.innerHTML && !$("#hubx") && !(q && !q.hidden) && !T9.W9.ed && cur() && !cur().full && ["today", "train", "wk9"].includes(cur().n);
  };
  function chk() {
    tm_ = 0;
    if (!free()) return;
    for (const pr of onL()) {
      if (pr.lv) continue;
      const r = read(pr);
      if (!r || r.n <= pr.sn) continue;
      pr.sn = r.n;
      save();
      show(pr, r.n - 1, r.D);
      return;
    }
  }
  const later = () => {
    if (!tm_ && onL().length) tm_ = setTimeout(chk, 650);
  }, first = () => {
    try {
      onL().forEach((pr) => pr.sn == null && read(pr));
    } catch (e) {
      console.error(e);
    }
  };
  {
    const o = paint;
    paint = function(x) {
      const r = o(x);
      if (cur() && cur().n === "new9") reach(1);
      first();
      later();
      setTimeout(tell, 0);
      return r;
    };
  }
  ["dn9", "gdn9"].forEach((n) => {
    const o = A[n];
    if (o) A[n] = (...q) => {
      first();
      return o(...q);
    };
  });
  new MutationObserver(() => {
    if ($("#layer").innerHTML) return;
    backT();
    later();
  }).observe($("#layer"), { childList: true });
  function again(pr, s, i) {
    let b = s.b;
    while (b > s.a && (pr.W[b].ez || pr.W[b].t || pr.W[b].R.some((r) => r.mid || r.race))) b--;
    const w = { ...cp(pr.W[b]), ez: 0, xt: 1 }, R = w.R, m0 = kn(wkS(pr, s.b), 7), V = [1, 2, 3, 4].map((n) => {
      let v = 0;
      for (let d = 0; d < 7; d++) (Plan.d[kn(m0, -7 * n + d)] || []).forEach((x) => {
        if (x.k === "run" && x.done) v += T9.mn9(x);
      });
      return v;
    }), p = Math.max(...V), lim = p * (p >= 150 ? 1.1 : 1.15), sum = () => R.reduce((q, r) => q + r.m, 0);
    let g = 0;
    while (sum() > lim && g++ < 200) {
      const e = R.filter((r) => !P9.hard(r.g) && r.m > 20).sort((x, y) => y.m - x.m || !!x.lg - !!y.lg)[0], h = R.filter((r) => P9.hard(r.g) && r.m > 30).sort((x, y) => y.m - x.m)[0], z = R.filter((r) => P9.hard(r.g)).pop();
      if (e) e.m = Math.max(20, e.m - 5);
      else if (h) h.m = Math.max(30, h.m - 5);
      else if (z) {
        z.g = "e";
        delete z.i;
        delete z.rt;
      } else break;
    }
    R.forEach((r) => {
      if (r.fin && r.m < 45) delete r.fin;
    });
    return w;
  }
  function more(pr, s) {
    const b = s.b, nw = again(pr, s), n = pr.W.length, e0 = kn(wkS(pr, n - 1), 6), sh = (o) => {
      const m = /^(\d+)(\..*)$/.exec(String(o));
      return m && +m[1] > b ? +m[1] + 1 + m[2] : o;
    }, p = pr.p = { ...pr.p, weeks: n + 1 };
    if (p.miw > b) p.miw++;
    const ins = (W) => {
      const x = [...W.slice(0, b + 1), cp(nw), ...W.slice(b + 1)];
      return x.map((w, j) => j <= b ? w : { ...w, R: w.R.map((r) => P9.dvd(r.dd || 0) ? { ...r, dd: P9.enc(Math.floor(r.dd), P9.sk(p, j)) } : r) });
    }, O = {};
    pr.W = ins(pr.W);
    for (const i in pr.ov) {
      const v = pr.ov[i];
      if (v.kb > b) v.kb++;
      if (v.bk) {
        v.bk.W = ins(v.bk.W);
        if (v.bk.miw > b) v.bk.miw++;
      }
      O[+i > b ? +i + 1 : i] = v;
    }
    pr.ov = O;
    if (pr.cut) pr.cut = pr.cut.map(sh);
    if (pr.vr && pr.vr.w > b) pr.vr.w++;
    if (pr.sg) pr.sg = pr.sg.map(([k, x, y]) => [k, x > b ? x + 1 : x, y >= b ? y + 1 : y]);
    const mv = [];
    for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((x) => {
      (x.rep || []).forEach((w) => w[0] === pr.id && (w[1] = sh(w[1])));
      if (x.done || k < TODAY) return true;
      (x.w2 || []).forEach((w) => w[0] === pr.id && (w[1] = sh(w[1])));
      if (x.src !== "p9" || x.pid !== pr.id || !x.hd || !(parseInt(x.o) > b)) return true;
      x.o = sh(x.o);
      x.wk++;
      mv.push([kn(k, 7), x]);
      return false;
    });
    mv.forEach(([k, x]) => (Plan.d[k] = Plan.d[k] || []).push(x));
    st9().L.forEach((q) => {
      if (q.st === "wait" && q.start > e0 && !fixed(q)) q.start = kn(q.start, 7);
    });
    fill9();
    pr.sk = GR.sig(T9.wkR(pr));
  }
  function swap(pr, s) {
    const b = s.b, nw = again(pr, s), ow = (W) => W.map((w, j) => j !== b + 1 ? w : { ...cp(nw), R: cp(nw).R.map((r) => P9.dvd(r.dd || 0) ? { ...r, dd: P9.enc(Math.floor(r.dd), P9.sk(pr.p, j)) } : r) });
    pr.W = ow(pr.W);
    for (const i in pr.ov) if (pr.ov[i].bk) pr.ov[i].bk.W = ow(pr.ov[i].bk.W);
    delete pr.ov[b + 1];
    if (pr.cut) pr.cut = pr.cut.filter((c) => !String(c).startsWith(b + 1 + "."));
    if (pr.sg) pr.sg = pr.sg.map(([k, x, y]) => [k, x === b + 1 ? x + 1 : x, y === b ? y + 1 : y]);
    fill9();
    pr.sk = GR.sig(T9.wkR(pr));
  }
  const SG = {}, tell = () => onL().forEach((pr) => {
    if (pr.mine || pr.start > TODAY || !pr.sg) return;
    const c = rw(pr), k = pr.start + pr.W.length, o = SG[pr.id], N = pr.sg.filter((q) => q[1] > c);
    SG[pr.id] = { k, N };
    if (!o || o.k !== k || N + "" === o.N + "") return;
    const z = N.find((q) => q[0] !== "end" && !o.N.some((p) => p[0] === q[0] && p[1] === q[1])), t = $("#toast"), e = t && t.classList.contains("on") && t.querySelector("[data-un]") && t.firstElementChild;
    if (z && e && document.querySelector("#app.wide")) e.textContent += `. ${nm({ n: { hill: "힘 기르기", fast: "속도 올리기", race: "대회 페이스", far: "거리 늘리기", run: "이어 뛰기", easy: "편하게 쌓기", walk: "달리기와 걷기" }[z[0]] })}는 ${z[1] + 1}주차부터`;
  });
  A.sgx9 = (id, i) => {
    const pr = pr9(id), s = snap(), z = gd9(pr).st[+i], b = z.b;
    stash = null;
    closeSheet();
    (fixed(pr) ? swap : more)(pr, z);
    pr.sn = +i;
    if (T9.W9.id === pr.id && T9.W9.i > b) T9.W9.i = Math.min(pr.W.length - 1, rw(pr));
    redo();
    say9(fixed(pr) ? `한 주 더, 끝나는 날은 그대로` : `한 주 더, ${md(pd(kn(wkS(pr, pr.W.length - 1), 6)))}에 끝나요`, undo(s));
  };
  A.sgn9 = (id) => {
    const pr = pr9(id);
    if (!pr) return;
    const s = snap(), q = next(pr), r = rec(pr), p0 = pr.p;
    stash = null;
    pr.st = "done";
    if (r) pr.res = gl(r);
    T9.strip(pr);
    fill9();
    closeSheet();
    while (stack.length > 1) stack.pop();
    A.new9();
    if (q) {
      A.aim9("time");
      A.dist9(p0.dist);
      const p = K9.M.p;
      Object.assign(p, { n: p0.n, days: [...p0.days], long: [...p0.long], wk: p0.wk, t: { ...p0.t }, goal: q[0], next: q.length > 1 ? q[q.length - 1] : null });
      K9.M.q = 1;
      A.qn9();
    }
    save();
    say9(`${pr.name}, 지난 것으로`, () => {
      while (stack.length > 1) stack.pop();
      undo(s)();
    });
  };
  function demo(k = "끝", o = {}) {
  }
  const sec = (t) => /^\d+(:\d\d)+$/.test(t) ? t.split(":").reduce((q, v) => q * 60 + +v, 0) : 0, STQ = { 5: 10, 10: 15, 21: 30, 42: 60 };
  function reach(btn) {
    const v = $(".nw9 .wc9"), p = K9.M.p;
    if (!v || !p || !p.goal || K9.M.q !== 2) return;
    let ok = 0, best = null;
    v.querySelectorAll("button").forEach((e) => {
      const s = e.querySelector("small");
      if (!s) return;
      const t = s.dataset.v || (s.dataset.v = s.textContent), q = sec(t), y = q && q <= p.goal;
      e.classList.toggle("rc119", !!y);
      s.textContent = y ? e.classList.contains("on") ? "닿음" : P9.hms(p.goal) + " 닿음" : t;
      if (y) ok++;
      if (q && !e.classList.contains("no") && (!best || q < best[0])) best = [q, parseInt(e.textContent)];
    });
    const on = v.querySelector(".on");
    if (on && v.scrollWidth > v.clientWidth) v.scrollLeft = on.offsetLeft - v.offsetLeft - v.clientWidth / 2 + on.offsetWidth / 2;
    if (!btn) return;
    const st = STQ[p.dist] || 15, g = $("#gr9"), old = $('.nw9 .o9[data-a^="sp9"]');
    if (ok || !best || old || !g) return;
    const f = Math.ceil(best[0] / st) * st;
    if (f >= p.now || f <= p.goal) return;
    const L = [f, ...GX.peaks(p, f, p.goal)];
    g.insertAdjacentHTML("afterend", `<button class="o9 sp119" ${a("sp119", f, best[1], p.goal)}><span><b>나누기</b><small>${L.length > 3 ? `${L.length}번에 나눠, 먼저 ${P9.hms(f)}` : L.map(P9.hms).join(" → ")}</small></span>${ic("right", 20)}</button>`);
  }
  A.sp119 = (f, w, g) => {
    const p = K9.M.p;
    p.next = +g;
    p.goal = +f;
    p.weeks = +w;
    K9.end();
    toast(`이번 ${w}주는 ${gl(+f)}, 끝나면 이어서`);
  };
  {
    const o = K9.goal;
    K9.goal = (v) => {
      const r = o(v);
      reach(0);
      return r;
    };
  }
  return { demo, again, more, read, chk };
})();
