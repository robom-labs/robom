/* 운동 설정 화면(말씀 519, 520). 위에서 동작을 고르고 아래 네 칸에서 바꾼다. 처음에는 전체가 골라져 있다.
   연 쪽이 on(새 id)를 준다: 시작 화면, 근력 화면, 헬스 목록의 한 운동, 태블릿의 헬스. */
{
  const g = { c: null, sel: new Set(), pk: "", was: null };
  const L = () => g.sel.size ? pick() : g.c.L, pick = () => g.c.L.filter((_, i) => g.sel.has(i)), W = (f) => GS.who(g.c, pick(), f);
  const nm = (k) => MOVES[k].n, holds = () => L().every((z) => GS.hold(z.k));
  const lab = (f, n) => f === "v" && holds() ? "시간" : f === "s" && g.c.o === "c" && g.sel.size && g.c.L.length > 1 ? "전체 세트 사이" : n;
  const cnt = (z) => `<b>${z.v}</b>${GS.hold(z.k) ? "초" : "회"}<span>${z.n}세트</span>`;
  const clock = () => { const [m, s] = GS.ms(GS.sec(g.c)); return `<b>${m}</b><small>분</small>${s ? `<b class="gs_s">${s}</b><small>초</small>` : ""}`; };
  const rows = () => g.c.L.map((z, i) => `<button class="gs_r" aria-pressed="false" ${a("gs_p", i)}><span class="gs_i"><img alt="" src="${M90.src(z.k)}"><i>${ic("check", 16)}</i></span><span class="gs_n"><b>${nm(z.k)}</b><small></small></span><em></em></button>`).join("");
  const cell = ([f]) => `<div class="gs_c" role="group"><button class="gs_b" data-gs="${f}|-1">${ic("minus", 22)}</button><button class="gs_m" ${a("gs_k", f)}><small></small><span></span></button><button class="gs_b" data-gs="${f}|1">${ic("plus", 22)}</button></div>`;
  const scope = () => {
    if (g.pk) {
      const f = g.pk, now = GS.val(W(f), f), P = GS.PK[f === "v" && holds() ? "h" : f];
      return `<b class="gs_w">${lab(f, GS.F.find((x) => x[0] === f)[1])}</b><span class="gs_q">${P.map((v) => `<button aria-pressed="${now.length === 1 && now[0][0] === String(v)}" ${a("gs_v", v)}>${v}</button>`).join("")}</span>`;
    }
    const s = pick().map((z) => nm(z.k));
    return g.c.L.length < 2 ? `<b class="gs_w">${nm(g.c.L[0].k)}</b>` : `<button class="gs_a" aria-pressed="${!s.length}" ${a("gs_all")}>전체 ${g.c.L.length}개</button><b class="gs_w">${s.length ? s[0] + (s.length > 1 ? ` 외 ${s.length - 1}개` : "") : ""}</b>`;
  };
  const $g = (s) => document.querySelector("#gs9 " + s);
  const up = () => {
    if (!$g(".gs_t")) return;
    $g(".gs_t").innerHTML = clock();
    document.querySelectorAll("#gs9 .gs_r").forEach((e, i) => {
      const z = g.c.L[i];
      e.setAttribute("aria-pressed", g.sel.has(i));
      e.querySelector("small").textContent = GS.rest(g.c, z);
      e.querySelector("em").innerHTML = cnt(z);
    });
    $g(".gs_x").innerHTML = scope();
    GS.F.forEach(([f, n], i) => {
      const e = $g(".gs_g").children[i], t = lab(f, n), w = W(f), [d, m, p] = e.children;
      e.setAttribute("aria-label", t);
      for (const [b, x, q] of [[d, -1, "줄이기"], [p, 1, "늘리기"]]) b.setAttribute("aria-label", t + " " + q), b.setAttribute("aria-disabled", w.every((z) => GS.step(f, z, x) === z[f]));
      m.setAttribute("aria-expanded", g.pk === f);
      m.setAttribute("aria-disabled", !w.length);
      m.firstChild.textContent = t;
      m.lastChild.innerHTML = w.length ? GS.val(w, f).map(([x, q]) => `<b>${x}</b>${q}`).join(" ") : "없음";
    });
    document.querySelectorAll("#gs9 .gs_o button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.o === g.c.o));
    const z = $g(".gs_z");
    z.toggleAttribute("disabled", !g.was && GS.same(g.c));
    z.textContent = g.was ? "되돌리기" : "처음 값";
  };
  const put = (was = null) => { g.was = was; if (g.on) g.on(GS.id(g.c)); up(); };
  const bump = (f, d) => { W(f).forEach((z) => { z[f] = GS.step(f, z, d); }); put(); };
  /** 창 안의 것. bare: 창이 이름과 닫기를 따로 가진 PC */
  GS.html = (n, bare) => `<section id="gs9" ${bare ? "" : 'role="dialog" aria-modal="true" aria-label="운동 설정"'}><div class="gs_h"><div class="gs_u">${bare ? "" : `<button class="gs_bk" aria-label="뒤로" ${a("gs_shut")}>${ic("back", 24)}</button>`}<b>${n}</b><button class="gs_z" ${a("gs_zero")}>처음 값</button></div><div class="gs_d"><p class="gs_t" aria-live="polite"></p>${g.c.L.length > 1 ? `<div class="gs_o" role="group" aria-label="순서"><button data-o="c" ${a("gs_o", "c")}>돌아가며</button><button data-o="s" ${a("gs_o", "s")}>한 동작씩</button></div>` : ""}</div></div><div class="gs_l">${rows()}</div><div class="gs_f"><div class="gs_x"></div><div class="gs_g">${GS.F.map(cell).join("")}</div><button class="s2go gs_go" ${a("gs_go")}><span>${ic("play", 22, 1)}<i><b>${n} 시작</b></i></span></button></div></section>`;
  /** on(id): 바뀔 때마다 적는다. done(): 닫은 뒤 뒤 화면을 다시 그린다. go(): 시작 */
  GS.set = (id, o) => { Object.assign(g, { c: GS.of(id), pk: "", was: null, on: o.on, done: o.done, go: o.go }); g.sel.clear(); };
  GS.up = up;
  GS.g = g;
  GS.open = (id, o) => {
    GS.set(id, o);
    const l = document.getElementById("layer");
    l.className = "on";
    l.innerHTML = `<div id="gsw">${GS.html(o.n || SET(id).n)}</div>`;
    up();
    l.querySelector(".gs_bk").focus({ preventScroll: true });
  };
  const shut = () => { end(); if (document.getElementById("gsw")) closeSheet(); const f = g.done; g.done = null; if (f) f(); };
  {
    const o = A.close;
    A.close = (...q) => document.getElementById("gsw") ? shut() : o(...q);
  }
  A.gs_shut = shut;
  A.gs_p = (i) => { i = +i; g.pk = ""; g.sel.has(i) ? g.sel.delete(i) : g.sel.add(i); if (g.sel.size === g.c.L.length) g.sel.clear(); up(); };
  A.gs_all = () => { g.sel.clear(); up(); };
  A.gs_k = (f) => { if (!W(f).length) return; g.pk = g.pk === f ? "" : f; up(); };
  A.gs_v = (v) => {
    const f = g.pk, h = f === "v" && holds();
    W(f).forEach((z) => { if (f !== "v" || h || !GS.hold(z.k)) z[f] = +v; });
    g.pk = "";
    put();
  };
  A.gs_o = (o) => { g.c.o = o; g.pk = ""; put(); };
  A.gs_zero = () => { if (g.was) { g.c = g.was; return put(); } const w = GS.copy(g.c); g.c = { ...GS.base(GS.home(g.c.id)), id: g.c.id }; g.pk = ""; put(w); };
  A.gs_go = () => { const f = g.go; g.done = null; shut(); if (f) f(); };
  // 태블릿의 창은 PC 틀 안이라 단추를 여기서 받는다
  addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#pc #gs9 [data-a]");
    if (!b) return;
    e.stopPropagation();
    const [f, ...q] = b.dataset.a.split("|");
    if (A[f]) A[f](...q);
  }, true);
  // 누르고 있으면 이어서 바뀐다
  let T = 0;
  const end = () => { clearTimeout(T); T = 0; };
  addEventListener("pointerdown", (e) => {
    const b = e.target.closest && e.target.closest("[data-gs]");
    if (!b || e.button) return;
    const [f, d] = b.dataset.gs.split("|");
    let w = 420;
    const run = () => { bump(f, +d); T = setTimeout(run, w); w = w === 420 ? 170 : Math.max(70, w * 0.9); };
    end();
    run();
  }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, end, true);
  addEventListener("blur", (e) => { if (e.target === window) end(); });
  addEventListener("keydown", (e) => {
    if (!document.getElementById("gs9")) return;
    if (e.key === "Escape" && document.getElementById("gsw")) { e.stopPropagation(); e.preventDefault(); return void shut(); }
    const b = (e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-gs]");
    if (b) { e.preventDefault(); const [f, d] = b.dataset.gs.split("|"); bump(f, +d); }
  }, true);
  GS.btn = (id, act) => `<button class="gs_in" ${act}><b>횟수, 세트, 휴식</b><span>${GS.say(GS.of(id))}</span></button>`;
  /** 훈련에 담긴 운동이면 그 자리도 함께 */
  GS.plan = (u, id) => { const f = u && Plan.find(u); if (!f || f[2].k !== "str" || f[2].done) return; Object.assign(f[2], { id, m: SET(id).m }); delete f[2].rd; delete f[2].mv; Plan.save(); };
}
