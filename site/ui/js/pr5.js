(() => {
  const wide = () => !!document.querySelector("#app.wide"), BG = (p) => PG5.bk(1, p || { dist: 10 }), is5 = (h) => /^\s*<section class="k5/.test(h);
  const pick = (h, ...q) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    return q.map((s) => [...t.content.querySelectorAll(s)].map((e) => e.outerHTML).join(""));
  };
  const hd = (s, b) => `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${b || a("back")}>${ic("back", 24)}</button>${s || ""}</div>`;
  const row = (b, s, at) => `<button class="p5r" ${at}><span><b>${b}</b>${s ? `<small>${s}</small>` : ""}</span>${ic("right", 20)}</button>`;
  const more = () => {
    const L = T9.st9().L.filter((x) => x.st !== "on"), nm = { wait: "시작 앞둔 것", stop: "멈춘 것", done: "지난 것" };
    return `<div class="p5m">${row("새 프로그램", "", a("new9"))}${row("직접 짜기", "", a("my9"))}${L.map((x) => row(x.name, nm[x.st] + (x.res ? ", " + x.res : ""), a("wk9", x.id))).join("")}</div>`;
  };
  const edit = (pr, h) => {
    const [e, f, w] = pick(h, ".ed9", ".ef9.fx9", ".wa9"), k = T9.ks7(pr, T9.W9.i);
    return `<section class="k5 st5 wk5 o5 e5">${BG(pr.p)}${hd("", a("ed9"))}<div class="lvh2"><p>${T9.W9.i + 1}주차, ${T9.span(k[0], k[6])}</p><h1>이 주 바꾸기</h1></div>${e}${e.includes("wa9") ? "" : w}${f}</section>`;
  };
  const skin = (h, c, p) => `<section class="k5 st5 wk5 o5 ${c || ""}">${BG(p)}${h}</section>`;
  const ow = R.wk9;
  R.wk9 = (...q) => {
    const h = ow(...q);
    if (wide() || is5(h)) return h;
    const pr = T9.pr9(T9.W9.id);
    if (pr && T9.W9.ed) return edit(pr, h);
    return skin(h, "g5", pr && pr.p);
  };
  const home1 = (pr) => {
    const Z = T9.W9;
    if (Z.id !== pr.id || Z.hm !== 1) {
      Z.id = pr.id;
      Z.i = Math.max(0, T9.wkN(pr));
      Z.hm = 1;
    }
    let h = R.wk9();
    if (Z.ed || Z.g) return h;
    const i = h.indexOf('<div class="k5t k5tt">'), j = h.indexOf("</div>", i) + 6, s = h.lastIndexOf("</section>");
    return h.slice(0, i) + `<div class="k5t">${T9.tabs("prog")}</div>${T9.restC()}<p class="p5n">${pr.name}<button class="ib" aria-label="멈추기, 끝내기, 지우기" ${a("pm9", pr.id)}>${ic("more", 22)}</button></p>` + h.slice(j, s) + more() + h.slice(s);
  };
  const homeN = (O) => `<section class="k5 st5 wk5 p5h">${BG(O[0].p)}<div class="k5t">${T9.tabs("prog")}</div>${T9.restC()}<div class="lvh2"><h1>진행 중 ${O.length}</h1></div><ul class="p5l">${O.map((pr) => {
    const i = Math.max(0, T9.wkN(pr)), n = T9.nxt9(pr), ks = T9.ks7(pr, i), L = T9.its(pr, i).filter((z) => !z.x.sk);
    return `<li><button ${a("wk9", pr.id)}><span class="p5a"><b>${pr.name}</b><small>${pr.start > TODAY ? T9.dfull(pr.start) + " 시작" : pr.lv ? "목표 맞춤" : `${pr.W.length}주 중 ${i + 1}주차`}</small></span>${ic("right", 20)}<span class="p5w">${ks.map((k) => {
      const x = (L.find((z) => z.k === k) || {}).x;
      return `<i class="${x ? x.done ? "dn" : T9.hot(x) ? "h" : "e" : ""} ${k === TODAY ? "td" : ""}">${x && x.done ? ic("check", 14) : T9.K7[T9.dw(k)]}</i>`;
    }).join("")}</span>${n ? `<span class="p5x">${T9.dl(n.k)} ${T9.nm9(n.x)}</span>` : ""}</button></li>`;
  }).join("")}</ul>${more()}</section>`;
  const ot = R.train;
  R.train = (p, ...q) => {
    const h = ot(p, ...q);
    if (wide() || TS.t !== "prog" || is5(h) && !T9.W9.ed) return h;
    const O = T9.onL();
    if (!O.length) return skin(`<div class="k5t">${T9.tabs("prog")}</div><div class="lvh2"><h1>목표를 정해요</h1></div>${more()}`, "p5h");
    if (T9.W9.ed && O.length === 1) {
      T9.W9.id = O[0].id;
      return R.wk9();
    }
    return O.length === 1 && !O[0].lv ? home1(O[0]) : homeN(O);
  };
  const tt = A.tt;
  A.tt = (k, ...q) => {
    T9.W9.hm = 0;
    if (k === "prog") T9.W9.ed = null;
    return tt(k, ...q);
  };
  const om = R.my9;
  R.my9 = (...q) => {
    const h = om(...q);
    if (wide() || is5(h)) return h;
    const b = pick(h, ".pg9")[0];
    return skin(hd() + b, "m5y");
  };
  window.PR5 = { skin, more, homeN };
})();
