window.CT10 = (() => {
  const wide = () => WB5(), on = () => T9.on9() || T9.st9().L.find((x) => x.df && x.st === "on"), NM = { 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }, G = PG5, clk = (v) => G.clk(v), pk = (v) => N5.pf(v), km = (d) => P9.DM[d] / 1e3;
  const btn = () => {
    const pr = on();
    if (!pr) return "";
    const p = pr.p, no = p.nv || pr.nr || p.fn, v = !no && p.goal;
    return `<button class="pc8" aria-label="페이스 변경" ${a("pc8")}>${no && p.nv && pr.rc8 ? `<b>${NM[pr.rc8[0]]} <i>${clk(pr.rc8[1])}</i></b><small>${pk(pr.rc8[1] / km(pr.rc8[0]))}/km</small>` : no ? "<b>내 기록</b>" : `<b>${p.r ? "목표" : NM[p.dist]} <i>${clk(v)}</i></b><small>${pk(v / km(p.dist))}/km</small>`}</button>`;
  };
  const pm = () => `<span class="w7pm"><button class="ib" aria-label="주간 거리 줄이기" ${a("w7x", -1)}>${ic("minus", 24)}</button><button class="ib" aria-label="주간 거리 늘리기" ${a("w7x", 1)}>${ic("plus", 24)}</button></span>`;
  const cmp = (pr, i, t) => {
    if (i < 1) return "";
    const w = WK7.wt(pr, i - 1), d = t - w;
    return !w || !d ? "" : d > 0 ? `지난주보다 +${d}km` : `지난주보다 ${-d}km 적음`;
  };
  let P = null;
  const RG = G.RGL, SP = { 5: 10, 10: 30, 21: 60, 42: 60 }, eq = (d, v, n) => {
    const t = P9.tm(P9.DM[n], P9.v0(P9.DM[d], v)), R = RG[n], s = SP[n];
    return Math.max(R[0], Math.min(R[1], Math.round(t / s) * s));
  };
  const rows = () => {
    const v = P9.v0(P9.DM[P.d], P.t), g = P.g ? P9.v0(P9.DM[P.g[0]], P.g[1]) : v, D = P.g ? P.g[0] : P.d;
    return [["e", "이지런", v], ["l", "롱런", v], ["t", "템포런", g], ["f", "인터벌", g], ["r", "레이스페이스", g]].map(([k, n, z]) => {
      const b = P9.band(z, k, D);
      return `<li data-g="${k}"><b>${n}</b><i>${pk(Math.min(...b))}~${pk(Math.max(...b))}</i></li>`;
    }).join("");
  };
  const body = () => `<div class="pc8t" role="tablist">${[5, 10, 21, 42].map((d) => `<button role="tab" aria-selected="${P.d === d}" class="${P.d === d ? "on" : ""}" ${a("pc8d", d)}>${NM[d]}</button>`).join("")}</div><div class="pc8v"><button class="ib" aria-label="기록 줄이기" ${a("pc8m", -1)}>${ic("minus", 24)}</button><span><b id="pc8b" class="${P.e ? "e" : ""}">${P.e ? "기록 없음" : clk(P.t)}</b><small id="pc8k">${P.e ? "" : pk(P.t / km(P.d)) + "/km"}</small></span><button class="ib" aria-label="기록 늘리기" ${a("pc8m", 1)}>${ic("plus", 24)}</button></div><ul class="pc8l${P.e ? " e" : ""}" id="pc8l">${rows()}</ul>`;
  A.pc8 = () => {
    const pr = on(), p = pr.p, no = p.nv || pr.nr || p.fn, m = S.me9 || {}, d = no && pr.rc8 ? pr.rc8[0] : NM[p.dist] ? p.dist : 10;
    P = { d, no, nv: !!p.nv, e: no && !pr.rc8, t: no ? pr.rc8 && NM[pr.rc8[0]] ? pr.rc8[1] : eq(10, 3600, d) : p.r || p.goal, g: !no && p.r ? [p.dist, p.goal] : null };
    sheet(`<div class="p s9 pc8s"><h2 class="h2">내 기록</h2><div id="pc8x">${body()}</div><div class="pc8f">${P.nv ? "" : `<button class="btn gh" ${a("pc8g")}>목표 기록${P.g ? ` ${clk(P.g[1])}` : ""}</button>`}<button class="btn" ${P.e ? "disabled" : ""} ${a("pc8o")}>확인</button></div></div>`);
  };
  A.pc8d = (d) => {
    d = +d;
    P.t = eq(P.d, P.t, d);
    P.d = d;
    document.querySelector("#pc8x").innerHTML = body();
  };
  const pstep = (s, n = 1) => {
    const R = RG[P.d], z = SP[P.d] * n;
    if (P.e) {
      P.e = 0;
      document.querySelector("#pc8x").innerHTML = body();
      const k = document.querySelector('.pc8f [data-a^="pc8o"]');
      k && k.removeAttribute("disabled");
      return;
    }
    P.t = Math.max(R[0], Math.min(R[1], s > 0 ? Math.floor(P.t / z) * z + z : Math.ceil(P.t / z) * z - z));
    document.querySelector("#pc8b").textContent = clk(P.t);
    document.querySelector("#pc8k").textContent = pk(P.t / km(P.d)) + "/km";
    document.querySelector("#pc8l").innerHTML = rows();
  };
  A.pc8m = (s) => pstep(+s);
  A.pc8g = () => {
    closeSheet();
    A.g7e();
    if (document.querySelector('[data-a^="g8t|"]')) A.g8t(1);
  };
  A.pc8o = () => {
    if (P.e) return;
    closeSheet();
    const pr = on(), q = pr.p;
    if (q.nv) {
      const s = T9.snap();
      pr.rc8 = [P.d, P.t];
      Plan.save && Plan.save();
      T9.redo();
      re();
      return T9.say9(`${NM[P.d]} ${clk(P.t)}으로 저장했어요`, T9.undo(s));
    }
    K9.fresh();
    const M = K9.M.p;
    M.aim = "time";
    A.dist9(P.d);
    M.dist = P.d;
    const n = G.PL();
    K9.M.gt = 0;
    const keep = P.g && P.g[0] === P.d && P.g[1] < P.t;
    Object.assign(n, { goal: keep ? P.g[1] : P.t, now: keep ? P.g[1] : P.t, r: keep ? P.t : void 0, fn: void 0, nv: void 0, run: q.run, mn: q.mn, ld: P.d, days: q.days, long: q.long, hard: q.hard, km: q.km, ku: 1, hu: q.hu, lt: 1 });
    const t = TS.t;
    A.g7s();
    if (t !== "prog") {
      TS.t = t;
      re();
    }
  };
  let H = null;
  const stop = (ok) => {
    if (!H) return;
    const h = H;
    H = null;
    clearTimeout(h.t);
    if (h.on) {
      SK = Date.now();
      if (ok && h.k === "w") A.w7v(h.v);
      if (ok && h.k === "n") A.w1v(h.v);
    }
  };
  let SK = 0;
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest('.w7pm .ib,.pc8v .ib,[data-a^="w1m|"]');
    if (!b || wide() || e.button > 0) return;
    const up = /늘리기/.test(b.getAttribute("aria-label")), n1 = /^w1m/.test(b.dataset.a || ""), w = n1 || !!b.closest(".w7pm");
    if (n1 && !document.querySelector("#lvk")) return;
    const mx1 = n1 ? A.w1mx() : 0;
    if (w && (on() || { p: {} }).p.nv) return;
    const h = H = n1 ? { k: "n", on: 0, n: 0, v: +document.querySelector("#lvk").textContent, lo: mx1[0], hi: mx1[1] } : { k: w ? "w" : "p", on: 0, n: 0, v: w ? WK7.wt(on(), T9.W9.i) : 0, lo: w ? Math.max(5, Math.round(T9.ks7(on(), T9.W9.i).reduce((t, k) => t + WK7.dn1(k), 0))) : 5 };
    const f = () => {
      if (H !== h) return;
      h.on = 1;
      h.n++;
      if (w) {
        const k = up ? h.v : h.v - 1, z = k < 30 ? 2 : k < 100 ? 5 : 10;
        h.v = Math.max(h.lo, Math.min(h.hi || 400, up ? Math.floor(h.v / z) * z + z : Math.ceil(h.v / z) * z - z));
        const n = document.querySelector(n1 ? "#lvk" : ".w7n .m7b b");
        if (n) n.textContent = h.v;
        const e2 = !n1 && document.querySelector(".w7d8");
        if (e2) e2.textContent = cmp(on(), T9.W9.i, h.v);
      } else pstep(up ? 1 : -1, h.n > 14 ? 2 : 1);
      h.t = setTimeout(f, h.n > 12 ? 60 : 110);
    };
    h.t = setTimeout(f, 420);
  });
  ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => stop(1), true));
  addEventListener("blur", () => stop(0));
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest && e.target.closest('.w7pm,.pc8v,[data-a^="w1m|"]')) e.preventDefault();
  });
  document.addEventListener("click", (e) => {
    if (Date.now() - SK < 350 && e.target.closest && e.target.closest('.w7pm,.pc8v,[data-a^="w1m|"]')) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);
  document.addEventListener("scroll", (e) => {
    const s = e.target;
    if (!s.classList || !s.classList.contains("wk5") && s.id !== "view") return;
    const w = s.classList.contains("wk5") ? s : s.querySelector(".wk5:not(.thm *)");
    if (w) w.classList.toggle("st10", s.scrollTop > 3);
  }, true);
  return { btn, pm, cmp };
})();
