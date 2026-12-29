window.RG7 = (() => {
  const wide = () => !!document.querySelector("#app.wide"), $q = (s) => document.querySelector(s);
  S.rg7 = S.rg7 || { fav: [], rec: [] };
  let K = "me", OP = "", DR = { course: "me", race: "me" };
  const GN = (k) => k.slice(k.indexOf(" ") + 1), nm = (k = K) => k === "me" ? FT.t === "race" && !wide() ? "전국" : "내 주변" : k === "all" ? "전국" : k.startsWith("sd:") ? k.slice(3) : GN(k.slice(2)), full = (k) => k.startsWith("g:") ? k.slice(2) : nm(k), fav = (k) => S.rg7.fav.includes(k);
  const org = () => {
    if (PLC.on) return HERE;
    const p = window.MX9 && M9.bs && MX9.me(), pk = [place(), S.sd, plg()].join("|");
    if (!p && S.o266 && S.o266[0] === pk) return S.o266[1];
    if (!p) {
      const n = place(), J = typeof JM !== "undefined" ? JM.filter((x) => x.ll) : [], a2 = J.filter((x) => (x.gu === n || plg() && (x.gu || "").replace(/ /g, "") === plg()) && (!S.sd || x.sd === S.sd)), b = a2.length ? a2 : J.filter((x) => x.sd === S.sd);
      return b.length ? [0, 1].map((i) => b.reduce((s, x) => s + x.ll[i], 0) / b.length) : HERE;
    }
    const u = M9.U, r = [Math.atan(Math.sinh(Math.PI * (1 - 2 * p.y / u))) * 180 / Math.PI, p.x / u * 360 - 180];
    if (!S.o266 || S.o266[0] !== pk || S.o266[1][0] !== r[0]) {
      S.o266 = [pk, r];
      save();
    }
    return r;
  }, dis = (p, q) => Math.hypot((p[0] - q[0]) * 111.2, (p[1] - q[1]) * 111.32 * Math.cos((p[0] + q[0]) * Math.PI / 360)), ft = (v) => v < 0.95 ? Math.max(1, Math.round(v * 10)) * 100 + "m" : v < 10 ? +v.toFixed(1) + "km" : Math.round(v) + "km", at = (x) => x.at || x.ll || (JP.find((z) => x.p.startsWith(z[0].split(" ")[0])) || [0, HERE[0], HERE[1]]).slice(1);
  const near = (L, km, n0 = 5) => {
    const Q = L.map((x) => [km(x), x]).sort((p, q) => p[0] - q[0]), N = Q.filter((q) => q[0] <= 100);
    return (N.length ? N : Q.slice(0, n0)).map((q) => q[1]);
  };
  const lab = () => {
    const X = window.MX9, c = cur();
    if (window.BP294 && BP294()) return "찍은 곳";
    if (!X || c.n !== "find" || c.p && c.p.at != null) return nm();
    const t = FT.t === "race" ? "race" : "course", s = X.Q[t];
    return !s.s && s.w === null && s.sel == null && !s.only && (t === "race" || window.MP10 && MP10.mv && MP10.mv()) ? "지금 화면" : nm();
  };
  const hit = (sd, gu, k = K) => k === "all" || k === "me" || (k.startsWith("sd:") ? sd === k.slice(3) : `${sd} ${gu}`.startsWith(k.slice(2)));
  const w = () => K;
  const use = (k) => {
    K = k;
    if (k !== "me" && k !== "all") {
      const R = S.rg7.rec.filter((x) => x !== k);
      R.unshift(k);
      S.rg7.rec = R.slice(0, 5);
    }
    save();
    if ($q(".sh")) closeSheet();
    const c = cur();
    if (c.n === "find") {
      app();
      document.querySelectorAll(".rg7p").forEach((e) => {
        const s = e.querySelector("span");
        if (s) s.textContent = nm();
        e.setAttribute("aria-label", `지역 ${nm()}, 변경`);
      });
    } else {
      if (c.n === "meet") {
        MT.n7 = 20;
        c.y5 = 0;
      }
      re();
    }
  };
  const app = () => {
    const X = window.MX9;
    if (!X || wide()) return;
    const t = FT.t === "race" ? "race" : "course", v = K === "me" ? t === "race" ? "all" : "r5" : K; // 대회는 지역을 고르기 전에 전국(386: 휴대폰과 PC의 수가 같게)
    DR[t] = K;
    const go1 = (n) => {
      if (!document.getElementById("mxv") || cur().n !== "find") return;
      if (!M9.bs || !X.M.w) {
        if (n) setTimeout(() => go1(n - 1), 150);
        return;
      }
      if (t === "course" && window.MP10 && MP10.on10()) A.mp10w(v);
      else A.set5c("w", v);
    };
    go1(60);
  };
  const away = (k) => {
    const X = window.MX9;
    if (!X || !M9.bs || !X.bb) return true;
    const b = X.bb(k), m = X.M;
    return !m.w || m.x < b[0] || m.x > b[2] || m.y < b[1] || m.y > b[3];
  };
  {
    const o = Mn.find;
    Mn.find = (...z) => {
      const r = o && o(...z), t = FT.t === "race" ? "race" : "course";
      if (!wide() && (DR[t] !== K || K !== "me" && K !== "all" && away(K)) && (!cur().p || cur().p.at == null)) setTimeout(app, 0);
      return r;
    };
  }
  const star = (k) => `<button class="ib rg7s ${fav(k) ? "on" : ""}" aria-label="${nm(k)} 즐겨찾기" aria-pressed="${fav(k)}" ${a("rg7f", k)}>${ic("star", 22, fav(k))}</button>`, li = (k, sub2 = "") => `<li class="${k === K ? "on" : ""}"><button ${a("rg7u", k)}><b>${nm(k)}</b>${sub2 ? `<small>${sub2}</small>` : ""}${k === K ? ic("check", 20) : ""}</button>${k === "me" || k === "all" ? "" : star(k)}</li>`, sub = (k) => k.startsWith("g:") ? k.slice(2).split(" ")[0] : "";
  const ALL = () => M9.bs ? Object.keys(M9.bs.j.x) : [];
  let Qv = "";
  const body = () => {
    const q = Qv.trim().replace(/\s+/g, "");
    if (q) {
      const L = [...SDN.filter((s) => s.includes(q)).map((s) => "sd:" + s), ...ALL().filter((x) => x.replace(/ /g, "").includes(q)).map((x) => "g:" + x)].slice(0, 30);
      return L.length ? `<ul class="rg7l">${L.map((k) => li(k, sub(k))).join("")}</ul>` : '<p class="rg7n">찾는 지역이 없어요</p>';
    }
    if (OP) {
      const L = ALL().filter((x) => x.startsWith(OP + " "));
      return `<ul class="rg7l">${li("sd:" + OP, "전체")}${L.map((x) => li("g:" + x)).join("")}</ul>`;
    }
    const F = S.rg7.fav, R = S.rg7.rec.filter((k) => !F.includes(k));
    return `<ul class="rg7l">${li("me", FT.t === "race" ? "" : place())}${F.map((k) => li(k, sub(k))).join("")}</ul>${R.length ? `<h3>최근</h3><ul class="rg7l">${R.map((k) => li(k, sub(k))).join("")}</ul>` : ""}<h3>전국</h3><div class="rg7g">${SDN.map((s) => `<button class="${K === "sd:" + s || K.startsWith("g:" + s + " ") ? "on" : ""}" ${a("rg7o", s)}>${s}</button>`).join("")}<button class="${K === "all" ? "on" : ""}" ${a("rg7u", "all")}>전체</button></div>`;
  };
  const paint1 = () => {
    const e = $q("#rg7b");
    if (e) e.innerHTML = body();
  };
  A.rg7 = () => {
    OP = "";
    Qv = "";
    sheet(`<div class="p rg7w"><h2 class="h2">지역</h2><label class="rg7q">${ic("search", 20)}<input id="rg7i" aria-label="지역 검색" placeholder="시, 군, 구 검색" maxlength="12"></label><div id="rg7b">${body()}</div></div>`);
    const i = $q("#rg7i");
    i.oninput = () => {
      Qv = i.value;
      if (OP) A.rg7o("");
      else paint1();
    };
    if (!M9.bs) M9.load().then(paint1);
  };
  A.rg7o = (s) => {
    OP = s;
    const h2 = $q(".rg7w>.h2");
    if (h2) h2.innerHTML = OP ? `<button class="ib" aria-label="지역 목록으로" ${a("rg7o", "")}>${ic("back", 22)}</button>${OP}` : "지역";
    paint1();
    const b = $q("#rg7b");
    b && (b.scrollTop = 0);
  };
  A.rg7u = (k) => use(k);
  {
    const g = window.g16up;
    window.g16up = (...z) => {
      if (OP && $q(".rg7w")) {
        A.rg7o("");
        return true;
      }
      return g ? g(...z) : 0;
    };
  }
  A.rg7f = (k) => {
    const F = S.rg7.fav, i = F.indexOf(k);
    i < 0 ? F.push(k) : F.splice(i, 1);
    save();
    const b = $q("#rg7b"), y = b ? b.scrollTop : 0;
    if (!OP && !Qv) document.querySelectorAll(".rg7s").forEach((e) => {
      if (e.dataset.a === "rg7f|" + k) {
        const o = fav(k);
        e.classList.toggle("on", o);
        e.setAttribute("aria-pressed", o);
        e.innerHTML = ic("star", 22, o);
      }
    });
    else paint1();
    if (b) b.scrollTop = y;
  };
  const btn = (c = "") => `<button class="rg7p ${c}" aria-label="지역 ${lab()}, 변경" ${a("rg7")}>${ic("pin", 17)}<span>${lab()}</span>${ic("down", 15)}</button>`;
  return { ft, at, w, use, near, lab, nm, full, fav, hit, org, dis, btn, app, sheet: () => A.rg7() };
})();
