(() => {
  const wide = () => !!document.querySelector("#app.wide"), W = window.WK7, G = window.PG5;
  const NX = (L, v, d) => d > 0 ? L.find((x) => x > v) : [...L].reverse().find((x) => x < v);
  {
    const o = A.rmn9;
    A.rmn9 = (d) => {
      if (wide()) return o(d);
      const v = NX([5, 10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360], TS.m, +d);
      if (v) {
        TS.m = v;
        re();
      }
    };
  }
  {
    const o = A.smn9;
    A.smn9 = (d) => {
      if (wide() || !A.sm98) return o(d);
      const v = NX([5, 10, 15, 20, 30, 40, 50, 60], Math.max(5, Math.min(60, P9.r5(XS.m || 20))), +d);
      if (v) A.sm98(v);
    };
  }
  A.n6 = (d, id) => {
    const e = document.querySelector("#" + id), v = +e.value || 0, up = +d > 0, q = up ? v : v - 1, z = id === "m7v" ? 10 : q < 30 ? 2 : q < 100 ? 5 : 10;
    e.value = Math.min(+e.max || 900, Math.max(+e.min || 5, up ? Math.floor(v / z) * z + z : Math.ceil(v / z) * z - z));
  };
  const li = (n, v, f) => `<li><button ${a("sh6", f)}><b>${n}</b><span class="f1"></span>${v ? `<em>${v}</em>` : ""}${ic("right", 20)}</button></li>`, box = (L) => sheet(`<div class="p s9 sh6"><h2 class="h2">${N5.ph() ? "수정" : "조정"}</h2><ul>${L.filter(Boolean).join("")}</ul></div>`);
  let S6 = null, J6 = 0;
  {
    const o = A.back;
    A.back = (...q) => {
      const j = J6;
      o(...q);
      if (!j || wide()) return;
      if (!document.querySelector("#layer .sh") && document.querySelector("#view .w7w") && !document.querySelector("#view .w7e")) {
        J6 = 0;
        setTimeout(() => document.querySelector("#view .w7w") && !document.querySelector("#view .w7e") && !document.querySelector("#layer .sh") && A.w7s(), 30);
      }
    };
    for (const n of ["lvo", "lvok", "g7s", "g7o"]) if (A[n]) {
      const f = A[n];
      A[n] = (...q) => {
        J6 = 0;
        return f(...q);
      };
    }
    const t = window.tabgo;
    if (t) window.tabgo = (...q) => {
      J6 = 0;
      return t(...q);
    };
  }
  const b6 = () => {
    if (!S6 || wide()) return;
    const b = document.querySelector("#layer .shb .ib");
    if (b && b.dataset.a === "close") b.dataset.a = "w7s";
  };
  A.sh6 = (f) => {
    closeSheet();
    S6 = f;
    J6 = /^(lvc|g7e)$/.test(f);
    A[f]();
    b6();
  };
  document.addEventListener("click", (e) => {
    const l = document.querySelector("#layer");
    if (l && !l.contains(e.target)) S6 = null;
  }, true);
  setTimeout(() => ["w7j", "k5rq", "m7q"].forEach((n) => {
    const o = A[n];
    if (o) A[n] = (...q) => {
      const v = o(...q);
      if (S6 === n) b6();
      return v;
    };
  }));
  A.w7s = () => {
    const pr = T9.on9(), i = T9.W9.i, ks = T9.ks7(pr, i), of = pr.off && pr.off[1] > TODAY && pr.off[1] > ks[0] && pr.off[0] <= ks[6];
    box([li("요일별 훈련", "", "lvc"), li(pr.p.nv ? "내 기록" : "목표 기록", pr.p.r ? W.gs(pr.p) : "", pr.p.nv ? "g7e" : "pc8g"), !of && li("훈련 쉬기", "", "k5rq"), ks[0] > TODAY && pr.pl && li("이 주 비우기", "", "w7e0")]);
  };
  {
    const o = A.w7r;
    A.w7r = (...q) => {
      const h = !!document.querySelector("#hubx"), v = o(...q);
      if (!wide() && S.one9) {
        S.one9 = null;
        save();
      }
      if (h && !wide()) A.hub();
      return v;
    };
  }
  A.ho6 = () => box([li("시간과 요일", "", "ho7"), !(S.ho7o && S.ho7o.b > TODAY) && li("훈련 쉬기", "", "hr7"), li("러닝 추가", "", "w7z")]);
  const raw = G.cal;
  A.cmt6 = () => {
    TS.cd = TODAY;
    TS.cm = null;
    re();
  };
  const cut = (h) => [h.indexOf('<div class="c5d'), h.lastIndexOf("</section>")];
  const day6 = () => {
    const pr = T9.on9(), wk = pr && pr.lv ? Math.floor((Date.parse(TS.cd) - Date.parse(T9.w0(pr))) / 6048e5) : -1, h = wk >= 0 && W.pl(pr, wk) ? raw().replace(">주간 계획<", ">주간 계획<") : raw(), [i, j] = cut(h);
    if (i >= 0) sheet(`<div class="p s9 c6sh"><h2 class="h2">${T9.dfull(TS.cd)}</h2>${h.slice(i, j).replace(/<b class="dl">[^<]*<\/b>/, "").replace(/<h2>[^<]*<\/h2>/, "")}${G.rcs().filter((r) => r.d === TS.cd && r.d >= TODAY).map((r) => `<button class="k5x rx6" ${a("rx6", r.i)}>${r.n} 삭제</button>`).join("")}${ran6(TS.cd)}</div>`);
  };
  /** 끝난 날의 창(566): 기록이 있는 러닝은 그 기록으로, 손으로 넣은 러닝(기록이 없음)은 지울 수 있게 */
  const ran6 = (k) => k > TODAY || !window.RX8 ? "" : ((L) => L.map((x) => {
    const n = L.length > 1 ? x.nk ? ` ${x.did || x.m}분` : ` ${+PG5.kv(x).toFixed(1)}km` : "";
    return x.ri != null && RX8.i(x.ri) >= 0 ? `<button class="k5x rx6" ${a("go", "recd", JSON.stringify({ i: RX8.i(x.ri) }))}>기록 보기${n}</button>` : x.src === "own" && !x.rk ? `<button class="k5x rx6" ${a("ow6", x.u)}>러닝 삭제${n}</button>` : "";
  }).join(""))(RX8(k, (Plan.d[k] || []).filter((x) => !x.sk)).filter((x) => x.k === "run" && x.done));
  A.ow6 = (u) => {
    const f = Plan.find(u), s = T9.snap();
    if (!f) return;
    closeSheet();
    for (const k in Plan.d) if (Plan.d[k].some((x) => x.u === u)) Plan.d[k] = Plan.d[k].filter((x) => x.u !== u);
    T9.redo();
    re();
    T9.say9("러닝을 삭제했어요", T9.undo(s));
  };
  A.rx6 = (i) => {
    const n = RACES[+i].n, b = S.races.slice(), s = T9.snap(), pr = T9.on9();
    closeSheet();
    S.races = b.filter((x) => x !== n);
    if (pr && pr.lv) {
      G.blk(pr, T9.wkN(pr));
      T9.fill9(pr);
      window.TN12 && TN12.inh(pr);
    }
    T9.redo();
    re();
    T9.say9("대회를 삭제했어요", () => {
      S.races = b;
      T9.undo(s)();
    });
  };
  G.cal = (...q) => {
    const h = raw(...q);
    if (wide()) return h;
    const [i, j] = cut(h);
    return i < 0 ? h : h.slice(0, i) + h.slice(j);
  };
  window.DAY6 = (k) => {
    TS.cd = k;
    TS.cm = null;
    day6();
  };
  {
    const o = A.dayj;
    A.dayj = (k) => {
      o(k);
      if (!wide() && TS.t === "cal" && !S.ad9 && !(window.TN12 && TN12.md(k))) day6();
    };
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".c6sh [data-a],.rt6 .k5v button,.c7n button");
    if (!b || b.disabled) return;
    e.stopPropagation();
    e.preventDefault();
    const [k, ...q] = b.dataset.a.split("|");
    closeSheet();
    if (k !== "close" && A[k]) A[k](...q);
  }, true);
  {
    const o = A.w7j;
    A.w7j = () => {
      const c = document.querySelector(".w7w .w7c");
      o();
      const q = document.querySelector("#layer .m7s");
      if (!wide() && c && q) {
        const n = c.cloneNode(true);
        n.classList.add("c7n");
        q.append(n);
      }
    };
  }
  const dy = () => {
    if (wide()) return;
    const w = document.querySelector("#view .w7d"), L = document.querySelector("#layer .dy6"), d = G.E5.d;
    if (!w || d == null) {
      L && closeSheet();
      return;
    }
    const m = w.querySelector(".w7m b"), h = `<h2 class="h2">${[..."월화수목금토일"][d]}요일</h2>${w.outerHTML}<button class="btn" ${a("close")}>확인</button>`;
    if (L) {
      const b = L.closest(".sh").querySelector(".shb");
      L.innerHTML = b ? h.replace(/<h2.*?<\/h2>/, "") : h;
    } else sheet(`<div class="p s9 dy6">${h}</div>`);
  };
  ["w7d", "lv7", "w7k", "w7n", "w7a", "w7on"].forEach((k) => {
    const o = A[k];
    if (o) A[k] = (...q) => {
      const r = o(...q);
      dy();
      return r;
    };
  });
  {
    const o = A.close;
    A.close = (...q) => {
      const L = document.querySelector("#layer .dy6");
      o(...q);
      if (L) {
        G.E5.d = null;
        re();
      }
    };
  }
  A.k6c = (u) => {
    const f = T9.F9(u);
    if (!f) return;
    if (f[2].k === "str" && !wide()) return A.st6c(u);
    A.lvc();
    A.lv7(T9.dw(f[0]));
  };
  {
    const o = A.ad9;
    A.ad9 = (g, ...q) => {
      if (!wide() && g === "str" && S.ho7 && S.ho7.m) XS.m = S.ho7.m;
      return o(g, ...q);
    };
  }
  {
    const o = A.m7q;
    A.m7q = (...x) => {
      o(...x);
      const q = document.querySelector("#layer .m7s");
      if (!wide() && q && document.querySelector("#view .m6f")) q.insertAdjacentHTML("beforeend", `<button class="btn gh" ${a("m7ef")}>빈 주 자동 채우기</button>`);
      const v = q && q.querySelector("#m7v");
      if (v) v.dataset.v0 = v.value;
    };
    A.m7ef = () => {
      const v = document.querySelector("#m7v");
      if (v && v.value !== v.dataset.v0) return A.m7k();
      closeSheet();
      A.m7e();
    };
  }
  document.addEventListener("scroll", (e) => {
    const v = e.target;
    if (v && v.classList && v.classList.contains("mo5v")) document.querySelector("#app").classList.toggle("scf", v.scrollTop > 6);
  }, true);
  {
    const o = A.tt;
    A.tt = (...q) => {
      o(...q);
      if (!wide()) {
        const v = document.querySelector("#view");
        v.classList.remove("up", "in");
      }
    };
  }
  const top6 = () => {
    const v = document.querySelector("#view"), k = v && v.querySelector(".wk5:not(.thm *)"), p = document.querySelector("#app");
    if (k && p && !p.classList.contains("now")) p.classList.toggle("scd", v.scrollTop > 6 || k.scrollTop > 6);
  };
  new MutationObserver(() => top6()).observe(document.querySelector("#app"), { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => {
    setTimeout(top6, 60);
    setTimeout(top6, 400);
  }).observe(document.querySelector("#view"), { childList: true });
  if (A.g7s) {
    const s = A.g7s;
    A.g7s = (...q) => {
      const b = window.BK9 && BK9.get(), r = s(...q);
      if (b && !wide() && !document.querySelector("#layer .sh") && cur().n === "train") BK9.home(b);
      return r;
    };
  }
  window.SP6 = { day6, dy };
})();
