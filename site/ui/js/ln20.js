(() => {
  const nm = (k, id) => k === "str" ? SET(id).n : id, sub = (k, id, m) => k === "str" ? `${SET(id).mv.length}가지 동작` : EZ.plain(lib(id), m), ty = (k, id) => k === "str" ? "s" : lib(id).g;
  let W = {};
  const wmo = (L) => L.map((d) => dm(pd(d).getDay())).sort((p, q) => p - q).map((i) => MW[i]).join(", ");
  const line = (ic_, b, s, f, c = "") => `<button class="wn ${c}" ${f}><span class="zsi">${ic(ic_, 22, ic_ === "play" ? 1 : 0)}</span><span class="f1"><b>${b}</b></span></button>`;
  function when(k, id, m, rd) {
    W = { k, id, m: +m, rd: rd ? +rd : void 0, ds: [], w: 0 };
    const y = tfind(k, id), n = lft().length;
    sheet(`<div class="p" id="wn"><div class="row" style="gap:12px;margin-bottom:8px">${EZ.til(ty(k, id), 48)}<span class="f1"><b class="s20" style="display:block">${nm(k, id)} ${hm(+m)}</b></span></div>
${y ? line("play", "시작", "", a("wn", "n"), "go") : ""}
${y ? line("x", "빼기", "", a("wn", "x")) : line("check", "오늘", "", a("wn", "t"))}
<p class="wnp">${ic("cal", 20)}<b>다른 날</b></p><div id="wnz"></div></div>`, wdr);
  }
  function wdr() {
    const e = $("#wnz");
    if (!e) return;
    const L = D7().slice(1), z = L.filter((d) => W.ds.includes(d)), t = wmo(z);
    e.innerHTML = `<div class="dy7">${L.map((d) => {
      const y = tfind(W.k, W.id, d);
      return dayc(d, !y && W.ds.includes(d), "wnd").replace("<button", y ? "<button disabled" : "<button");
    }).join("")}</div><button class="wrp ${W.w ? "on" : ""}" role="switch" aria-checked="${!!W.w}" ${a("wnw")}>${ic("repeat", 20)}<b class="f1">매주</b><i></i></button><button class="btn ${z.length ? "" : "gh"}" ${z.length ? "" : "disabled"} ${a("wnp")}>${z.length ? `${W.w ? "매주 " : ""}${t}요일에 담기`.replace(/, /g, ", ") : "요일 선택"}</button>`;
  }
  A.tadd = (k, id, m) => when(k, id, m);
  A.wnd = (d) => {
    const i = W.ds.indexOf(d);
    i < 0 ? W.ds.push(d) : W.ds.splice(i, 1);
    wdr();
  };
  A.wnw = () => {
    W.w = W.w ? 0 : 1;
    wdr();
  };
  A.wnp = () => {
    const L = W.ds.slice().sort(), U = [], d = L[0];
    if (!d) return;
    for (const q of L) for (let w = 0; w < (W.w ? 8 : 1); w++) {
      const k = iso(dadd(pd(q), 7 * w));
      if (!tfind(W.k, W.id, k)) U.push(dput(k, dnew(W.k, W.id, W.m, W.rd)).u);
    }
    closeSheet();
    dref();
    const KS = U.map((u) => Plan.find(u)[0]);
    toast(hwarn(W.w ? `매주 ${wmo(L)}, 8주` : L.length > 1 ? `${wmo(L)}에 담음` : `${dnm(d)}에 담음`, ...KS), dun(() => U.forEach((u) => dcut(u))), ["달력", () => {
      while (stack.length > 1) back();
      TS.cd = d;
      tabgo("train", "train", { t: "cal" });
    }]);
  };
  A.wn = (q) => {
    const { k, id, m, rd } = W;
    closeSheet();
    if (q === "n") {
      const y = tfind(k, id);
      if (y) return A.pg17go(y.u);
      return k === "str" ? (QU.fr = 1, sgo({ id, m, rd })) : A.begin(id, m);
    }
    if (q === "x") {
      const y = tfind(k, id);
      if (y) {
        A.del(y.u);
        if ($("#bld") || $("#rlist")) re();
      }
      return;
    }
    const x = dput(TODAY, dnew(k, id, m, rd)), D = Plan.d[TODAY];
    D.splice(D.indexOf(x), 1);
    D.push(x);
    Plan.save();
    dref();
    if ($("#bld") || $("#rlist")) re();
    dsay(x);
  };
  function tip() {
    if (S.tip20 || !$("#bar .st")) return;
    S.tip20 = 1;
    save();
    const e = document.createElement("div");
    e.id = "t20";
    e.innerHTML = "<b>담은 것은 여기서 시작해요</b>";
    $("#app").append(e);
    setTimeout(() => e.remove(), 5200);
  }
  A.bput = () => {
    const id = BD.id, y = tfind("str", id);
    if (y && y.id !== id) {
      A.tset(y.u, id, SET(id).m);
      re();
      return;
    }
    when("str", id, SET(id).m);
  };
  const wk = [["월", "편하게", "e"], ["수", "빠르게", "f"], ["금", "헬스", "s"], ["일", "오래", "l"]];
  const way = (c, i, b, s, f, x = "") => `<button class="wy" style="--c:var(--${c})" ${f}><span class="row" style="gap:13px">${`<span class="ztl" style="width:52px;height:52px">${ic(i, 28)}</span>`}<span class="f1"><b>${b}</b></span>${ic("right", 20)}</span></button>`;
  const pbt = () => {
    const x = lft()[0];
    return x && leftd().some((k) => k > TODAY) ? `<button class="chip" ${a("pday", x.u)}>${ic("cal", 18)}미루기</button>` : "";
  };
  const nxr = () => {
    if (lft().length) return "";
    const z = hnext();
    if (!z) return "";
    const [k, x] = z, d = k === iso(dadd(T0, 1)) ? "내일" : diff(k) < 7 ? WD[pd(k).getDay()] + "요일" : md(pd(k));
    return `<button class="zjm" ${a("item", x.u)} aria-label="다음 ${d} ${x.n} ${hm(x.m)}">${EZ.til(EZ.kx(x), 46)}<span class="f1"><b>${d}</b><small class="el">${x.jm != null ? `${jnm(x)}, ${x.n}` : `${x.n} ${hm(x.m)}`}</small></span>${ic("right", 20)}</button>`;
  };
  const o = R.train;
  R.train = (p) => {
    const h = o(p);
    if (TS.t !== "prog") return h;
    if (PR.on) {
      if (pover()) return h;
      return h.replace("<!--more-->", !lft().length ? "" : `<div class="wm"><button class="chip" ${a("g17x")}>${ic("plus", 18)}더 하기</button>${pbt()}</div>`);
    }
    const i = h.indexOf('<div class="yhr0">');
    if (i < 0) return h;
    return `${h.slice(0, i)}<div class="yhr0"><h1 class="ypt" style="margin-top:6px"><b>운동</b></h1></div></div><div class="ypg zpg">${lft().length || dne().length || jml().length ? EZ.today() + (lft().length ? `<div class="wm">${pbt()}</div>` : "") + '<div style="height:14px"></div>' : ((q) => q ? q + '<div style="height:14px"></div>' : "")(nxr())}${way("e", "shoe", "러닝", "", a("tt", "run"))}${way("s", "gym", "헬스", "", a("tt", "str"))}${way("f", "flag", PS.dr ? "목표 이어서" : "목표", "", a("newp"))}</div>`;
  };
  window.WAY = { when, way };
})();
