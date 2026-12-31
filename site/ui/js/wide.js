(() => {
  const app = $("#app"), WM = {}, WN = {}, WS = { lib: "run", lg: "all", lm: 0, lq: "", hg: "rn", hm: 20, rv: "map", q: "" };
  let ON = false, wm;
  const wk7 = "월화수목금토일", kc = (x) => {
    const k = EZ.kx(x);
    return `var(--${k === "h" ? "f" : k === "z" ? "e" : k})`;
  }, day = (k) => (Plan.d[k] || []).filter((x) => !x.lost);
  const btn = (c, i, t, f) => `<button class="wb ${c}" ${f}>${i ? ic(i, 19) : ""}<span>${t}</span></button>`;
  Object.assign(IC, { phone: "M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM11 18h2", route: "M6 19a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8.500 16.500H15a3 3 0 0 0 0-6H9.500a3 3 0 0 1 0-6h6", split: "M4 5h16v14H4zM12 5v14" });
  const NAVS = [["today", "오늘", "sun"], ["train", "훈련", "cal"], ["race", "대회", "flag"], ["course", "코스", "route"], ["meet", "모임", "ppl"]], nk = () => tab === "find" ? FT.t === "course" ? "course" : "race" : tab;
  function rail() {
    let e = $("#rail");
    if (!e) {
      e = document.createElement("nav");
      e.id = "rail";
      e.setAttribute("aria-label", "메뉴");
      app.append(e);
    }
    const n = stack.some((x) => x.n === "me") ? "" : nk(), un = TKR.reduce((s, x) => s + x.u, 0), L = lft().length;
    e.innerHTML = `<button class="rlg" aria-label="로봄 첫 화면" data-w="nav|today"><img src="img/runner.webp" alt="" onerror="this.outerHTML='<b>로봄</b>'"></button>${NAVS.map(([k, t, i]) => `<button class="rb ${n === k ? "on" : ""}" ${n === k ? 'aria-current="page"' : ""} data-w="nav|${k}"><i>${ic(i, 24)}${k === "meet" && un ? `<em class="n">${un}</em>` : ""}</i>${t}</button>`).join("")}<span class="f1"></span><button class="rb ph" data-w="phone" aria-label="휴대폰으로, 오늘 할 것 ${L}개"><i>${ic("phone", 24)}${L ? `<em class="n">${L}</em>` : ""}</i>휴대폰으로</button>`;
  }
  const X = {};
  X.nav = (k) => {
    WS.cm = null;
    $("#toast")?.classList.remove("on");
    if (k === "race" || k === "course") {
      FT.t = k;
      FT.sel = null;
      tabgo("find", "find", { t: k });
    } else tabgo(k);
  };
  X.pcrs = (i, m) => {
    const L = day(TODAY), o = L.find((x) => x.crs === +i && !x.done), z = L.find((x) => x.pcr && !x.done);
    if (!o) {
      const x = Plan.mk("run", "이지런", +m, "me");
      x.crs = +i;
      x.pcr = 1;
      if (z) Plan.d[TODAY] = L.filter((y) => y !== z);
      dput(TODAY, x);
      Plan.save();
      toast(`${COURSES[+i].n} 오늘에 담음`, () => {
        dcut(x.u);
        if (z) dput(TODAY, z);
        Plan.save();
        closeSheet();
        wre();
      });
    }
    closeSheet();
    wre();
    X.phone(+i);
  };
  X.phone = (ci) => {
    const L = lft(), cc = ci != null && COURSES[ci];
    if (cc) L.sort((p, q) => (q.crs === ci) - (p.crs === ci));
    const nx = [1, 2, 3, 4, 5, 6].map((i) => iso(dadd(T0, i))).flatMap((k) => day(k).filter((x) => !x.done).map((x) => [k, x])).slice(0, 3);
    sheet(`<div class="wph"><div class="wpf"><div class="app" data-th="${S.th}"><b class="ypt">오늘</b>${L.length ? L.map((x) => `<span class="wpr" style="--c:${kc(x)}">${EZ.til(EZ.kx(x), 38)}<b class="f1 el">${x.n}${x.crs != null && COURSES[x.crs] ? `<small class="el">${COURSES[x.crs].n}</small>` : ""}</b><em class="n">${x.m}</em></span>${x.crs != null && x.crs === ci ? `<span class="wpm">${cmap(COURSES[ci], 220, 96)}</span>` : ""}`).join("") : '<span class="wpr"><b>휴식</b></span>'}${nx.map(([k, x], i) => `${!i || nx[i - 1][0] !== k ? `<small class="wpd">${wdn(k)}</small>` : ""}<span class="wpr s" style="--c:${kc(x)}"><b class="f1 el">${x.n}</b><em class="n">${x.m}</em></span>`).join("")}</div></div><div class="wpq"><h2 class="d d24">휴대폰에서 시작</h2>${svst()}${window.RB && RB.qrSvg ? `<span class="wqr" role="img" aria-label="robom.kr QR 코드">${RB.qrSvg(RB.qrToday ? RB.qrToday() : "https://robom.kr/m/#today")}</span>` : `<img src="img/qr.png" alt="robom.kr QR 코드" width="188" height="188">`}<b>찍으면 오늘 화면</b></div></div>`);
  };
  const P0 = paint;
  const crsf = () => {
    const v = $("#view"), t = v.querySelector(".top"), m = t && t.nextElementSibling, im = v.querySelector(":scope>img");
    if (!m || !/310px/.test(m.getAttribute("style") || "")) return;
    if (innerWidth < 900) {
      m.style.height = "260px";
      return;
    }
    if (im) {
      im.style.margin = "0";
      im.style.height = "230px";
      m.replaceWith(im);
    } else m.remove();
  };
  paint = function(an) {
    if (!ON) {
      const r = P0(an);
      if (PCK()) fixb();
      return r;
    }
    const c = cur(), mi = stack.map((x) => !!WM[x.n]).lastIndexOf(true), m = stack[mi], pn = !WM[c.n];
    const big2 = ["player", "qdone", "setdone"].includes(c.n);
    app.classList.toggle("pn", pn && !big2);
    app.classList.toggle("pb", pn && big2);
    if (pn) P0(an);
    else {
      app.dataset.th = S.th;
      app.dataset.tab = tab;
      $("#app>.fix")?.remove();
      const v = $("#view");
      v.className = "";
      v.innerHTML = "";
      pal();
    }
    app.dataset.wn = m.n;
    app.toggleAttribute("data-nb", big2);
    tbw();
    if (c.n === "crs") crsf();
    draw(m, an);
    rail();
    fixb();
  };
  const tbw = () => {
    const e = $("#tb");
    if (e) e.innerHTML = `<button class="tbl" aria-label="동네 바꾸기, 지금 ${place()}" ${a("tbp")}>${ic("pin", 20)}<b>${place()}</b>${ic("down", 16)}</button><button class="tbf" aria-label="내 프로필" ${a("tbm")}>${fav_("me", 40, ME.n)}</button>`;
  };
  function draw(m, an) {
    const keep = {};
    wm.querySelectorAll("[data-k]").forEach((e) => keep[e.dataset.k] = [e.scrollTop, e.scrollLeft]);
    const same2 = wm.dataset.n === m.n + (m.n === "meet" ? MT.t : "") + (m.n === "find" ? FT.t : "");
    wm.dataset.n = m.n + (m.n === "meet" ? MT.t : "") + (m.n === "find" ? FT.t : "");
    wm.className = an && !same2 ? "in" : "";
    wm.innerHTML = WM[m.n](m.p || {}, m);
    if (same2) wm.querySelectorAll("[data-k]").forEach((e) => {
      const k = keep[e.dataset.k];
      if (k) {
        e.scrollTop = k[0];
        e.scrollLeft = k[1];
      }
    });
    WN[m.n] && WN[m.n](wm, m.p || {});
    Stage.scan(wm);
    Mv.scan(wm);
  }
  const wre = () => {
    const op = $(".wtr.op");
    const m = stack[stack.map((x) => !!WM[x.n]).lastIndexOf(true)];
    draw(m);
    rail();
    if (op) $(".wtr")?.classList.add("op");
  };
  const PCK = () => window.KIND === "pc" || ON && window.KIND !== "phone"; // 좁게 나눈 태블릿은 휴대폰 틀이라 휴대폰처럼 시작한다
  {
    const h = A.hub;
    A.hub = (...q) => PCK() ? X.phone() : h(...q);
  }
  function fixb() {
    const L = [...app.querySelectorAll('[data-a^="goit|"],[data-a^="begin|"],[data-a^="pg17go|"],[data-a^="wn|n"],[data-a^="cbeg|"]')];
    L.forEach((b) => {
      if (b.closest("#wm")) return;
      const u = b.dataset.a.split("|")[1], x = u && (Plan.find(u) || [])[2];
      if (b.dataset.a.startsWith("goit") && x && x.k === "str") {
        b.innerHTML = `${ic("play", 20, 1)}보며 따라 하기`;
        return;
      }
      if (b.dataset.a.startsWith("wn|n")) {
        if (b.closest("#wn")?.querySelector('.ztl [d^="M3 12h2"]')) return b.querySelector("b").textContent = "보며 따라 하기";
        b.remove();
        return;
      }
      const cb = b.dataset.a.split("|");
      b.removeAttribute("data-a");
      b.dataset.w = cb[0] === "cbeg" ? `pcrs|${cb[1]}|${cb[2]}` : "phone";
      b.innerHTML = `${ic("phone", 20)}휴대폰에서 시작`;
    });
  }
  const sh0 = sheet;
  sheet = function(...q) {
    sh0(...q);
    if (PCK()) fixb();
  };
  const F20 = window.FX2;
  window.FX2 = (k, id, m, rd, g) => {
    if (!PCK()) return F20(k, id, m, rd, g);
    const y = tfind(k, id), t = y && y.m === +m;
    return `<button class="btn gh zf1" ${a("tocal", id, m, k, rd || "")}>다른 날</button>${k === "str" ? `<button class="btn gh" ${g}>${ic("play", 18, 1)}따라 하기</button>` : ""}<button class="btn go" ${t ? a("del", y.u) : y ? a("tset", y.u, id, m, rd || "") : a("tget", k, id, m, rd || "")}>${t ? "오늘에서 빼기" : y ? hm(m) + "으로" : ic("plus", 20) + "오늘"}</button>`;
  };
  const wx = {};
  const wl = () => W.filter((x) => x.h >= SK.n0);
  WM.today = () => {
    const [t, s] = skt();
    return `<div class="wsc" data-k="t"><section class="wsky" id="wsky"><canvas id="wcv"></canvas><div class="wsh"><h1 class="d">${t}</h1><p>${s}</p></div><div class="wsx" id="wsx" role="slider" tabindex="0" aria-label="시각 고르기" aria-valuemin="${SK.n0}" aria-valuemax="${wl().at(-1).h}" aria-valuenow="${SK.h}"></div></section>
<div class="wtg"><section class="wcd" id="wsv">${sv()}</section><section class="wcd wlk"><div id="wearb">${lookw(W.find((q) => q.h === SK.h) || W[0])}</div></section><section class="wcd w10"><h2 class="h2">앞으로 10일</h2>${ten()}</section></div></div>`;
  };
  const dust = (L) => {
    const o = [];
    L.forEach((x) => {
      if (st2(x) !== "dust") return;
      const z = o.at(-1);
      if (z && z[1] === x.h) z[1] = x.h + 1;
      else o.push([x.h, x.h + 1]);
    });
    return o;
  };
  const runs = () => {
    const L = wl(), o = [];
    L.forEach((x) => {
      if (st2(x) !== "good") return;
      const z = o.at(-1);
      if (z && z[1] === x.h && x.H !== 0) z[1] = x.h + 1;
      else o.push([x.h, x.h + 1]);
    });
    return o.filter((z) => z[1] - z[0] > 1);
  };
  const sv = () => `${skv()}<h2 class="h2 wgh">추천 시간</h2><div class="wgr">${runs().slice(0, 4).map(([s, e]) => {
    const m = { t: Math.min(...W.filter((q) => q.h >= s && q.h < e).map((q) => q.t)) }, on = SK.h >= s && SK.h < e, R = W.filter((q) => q.h >= s && q.h < e).map((q) => q.t), l = Math.max(...R), lo = Math.min(...R);
    return `<button class="${on ? "on" : ""}" data-w="wh|${s}"><small>${s >= 24 ? "내일" : "오늘"}</small><b>${s === SK.n0 ? "지금" : hh(s)}부터 ${hh(e).replace(/^(새벽|아침|오후|저녁|밤|낮) /, (z) => hh(s).startsWith(z) ? "" : z)}</b><span class="n">${lo}°${l !== lo ? " ~ " + l + "°" : ""}</span></button>`;
  }).join("") || '<b class="mut">실내 추천</b>'}</div>`;
  WN.today = () => {
    const b = $("#wsky"), cv = $("#wcv"), x_ = $("#wsx"), w = b.clientWidth, h = b.clientHeight, L = wl(), n = L.length, pad = 34, XX = (q) => pad + (q - L[0].h) * (w - pad * 2) / (n - 1), base = h - 66, cw = (w - pad * 2) / (n - 1);
    wx.X = XX;
    const sc = Scene(cv, L.map((x) => ({ ...x, x: XX(x.h) })), { base, top: 96, mx: 92, snow: L.some((x) => x.sn), shade: 150, sx: XX(Math.min(L.at(-1).h - 1, 36)), sy: 70, sr: 20, nmax: 260 });
    const T = L.map((x) => x.t), lo = Math.min(...T), r = Math.max(4, Math.max(...T) - lo), Y = (t) => base - 148 + (1 - (t - lo) / r) * 52, P = L.map((x) => [XX(x.h), Y(x.t)]);
    let d = `M${P[0]}`;
    for (let i = 1; i < n; i++) {
      const [a_, b_] = [P[i - 1], P[i]], m = (a_[0] + b_[0]) / 2;
      d += `C${m} ${a_[1]} ${m} ${b_[1]} ${b_}`;
    }
    const st = Math.max(1, Math.ceil(56 / cw)), mk = {};
    L.forEach((x, i) => {
      if (i && wet(x) && !wet(L[i - 1])) mk[x.h] = [isn(x) ? "눈 시작" : "비 시작", 1];
      if (i && !wet(x) && wet(L[i - 1])) mk[x.h] = ["그침", 0];
    });
    const ax = L.map((x, i) => {
      const m = mk[x.h];
      if (!m && (i ? x.H % Math.max(st, 3) : 0) && !(x.H === 0)) return "";
      if (!m && L.some((q) => mk[q.h] && Math.abs(q.h - x.h) * cw < 66)) return "";
      return `<span class="wax ${m ? "m" + m[1] : ""}" style="left:${XX(x.h)}px"><b>${i ? hh(x.H, 1) : "지금"}</b>${m ? `<i>${m[0]}</i>` : ""}</span>`;
    }).join("");
    const pk = Math.max(...L.map(wet)), mm = L.filter((x, i) => wet(x) && (cw > 30 || wet(x) === pk || i % 2)).map((x) => `<span class="wmm n" style="left:${XX(x.h + 0.5)}px;top:${sc.wy(XX(x.h + 0.5)) - 26}px">${wet(x)}${wet(x) === pk ? `<small>${isn(x) ? "cm" : "mm"}</small>` : ""}</span>`).join("");
    const tp = L.map((x, i) => i % Math.max(2, st) ? "" : `<span class="wtp n" style="left:${XX(x.h)}px;top:${Y(x.t) - 30}px">${x.t}°</span>`).join("");
    const mid = L.find((x) => x.h === 24), band = runs().map(([s, e]) => `<span class="wgd" style="left:${XX(s)}px;width:${XX(Math.min(e, L.at(-1).h)) - XX(s)}px"></span>`).join("");
    x_.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".92"/></svg>${tp}${mm}${band}${ax}${mid ? `<span class="wmd" style="left:${XX(24)}px"><b>내일</b></span>` : ""}<span class="wln" id="wln"><i style="top:0"></i><em></em></span>`;
    wx.Y = (h_) => {
      const x = W.find((q) => q.h === h_);
      return Y(x.t);
    };
    wset(SK.h, 1);
    const pick = (e) => {
      const q = x_.getBoundingClientRect(), k = q.width / x_.offsetWidth;
      wset(L[0].h + Math.round(((e.clientX - q.left) / k - pad) / cw));
    };
    x_.onpointermove = (e) => {
      if (e.pointerType === "mouse" || e.buttons) pick(e);
    };
    x_.onpointerdown = pick;
    x_.onkeydown = (e) => {
      const g = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (g) {
        e.preventDefault();
        wset(SK.h + g);
      }
    };
  };
  function wset(h, q) {
    const L = wl();
    h = Math.max(L[0].h, Math.min(L.at(-1).h, h));
    if (h === SK.h && !q) return;
    SK.h = WE.h = h;
    const e = $("#wln");
    if (!e) return;
    const x = W.find((z) => z.h === h);
    e.style.transform = `translateX(${wx.X(h)}px)`;
    e.style.top = wx.Y(h) + "px";
    e.firstChild.style.top = "0";
    e.lastChild.textContent = h === SK.n0 ? "지금" : dayw(h) + hh(h);
    e.classList.toggle("z", h === SK.n0);
    e.classList.toggle("r", wx.X(h) > $("#wsx").clientWidth - 90);
    $("#wsx").setAttribute("aria-valuenow", h);
    if (q) return;
    $("#wsv").innerHTML = sv();
    clearTimeout(wx.t);
    wx.t = setTimeout(() => {
      const b = $("#wearb");
      if (b) b.innerHTML = lookw(x);
    }, 140);
  }
  X.wh = (h) => wset(+h);
  {
    const k0 = skset;
    skset = function(...q) {
      if (!ON) k0(...q);
    };
  }
  const TMS = [[0, "전체"], ...[20, 30, 45, 60, 90, 120].map((m) => [m, m])];
  function libr() {
    const q = WS.lq.trim(), t = WS.lm;
    let L = LIB.filter((x) => !q || x.n.includes(q) || x.p.includes(q) || (PH[x.n] || "").includes(q));
    if (!q) {
      if (WS.lg === "fav") L = L.filter((x) => S.favs.includes(x.n));
      else if (WS.lg !== "all") L = L.filter((x) => x.g === WS.lg);
    }
    if (t) L = L.filter((x) => x.a <= t && x.b >= t);
    const s = (x, y) => (t ? isr(y, t) - isr(x, t) : 0) || S.favs.includes(y.n) - S.favs.includes(x.n) || "eltfh".indexOf(x.g) - "eltfh".indexOf(y.g) || x.s - y.s;
    return L.sort(s);
  }
  const lrow = (x) => {
    const m = x.km ? x.m : WS.lm ? Math.max(x.a, Math.min(x.b, WS.lm)) : x.m;
    return `<div class="wli" data-dg="run|${esc(x.n)}|${m}" style="--c:var(--${x.g === "h" ? "f" : x.g})"><button class="wlb" ${a("go", "run", JSON.stringify({ n: x.n, m }))}>${EZ.til(x.g, 40)}<span class="f1"><b class="el">${x.n}</b><small class="el">${EZ.plain(x, m)}</small></span><span class="wlm"><b class="n">${m}<small>분</small></b>${EZ.lvt(EZ.lvl(x, m))}</span></button></div>`;
  };
  const hrow_ = (id, k) => {
    const x = SET(id);
    return `<div class="wli" data-dg="str|${id}|${x.m}" style="--c:var(--s)"><button class="wlb" ${a("go", "set", JSON.stringify({ id }))}><span class="wlp">${m3(k)}</span><span class="f1"><b class="el">${x.n}</b><small class="el">${x.mv.length}가지 동작</small></span><span class="wlm"><b class="n">${x.m}<small>분</small></b></span></button></div>`;
  };
  function drawer() {
    const r = WS.lib === "run";
    return `<aside class="wlibr"><div class="wsg"><button class="${r ? "on" : ""}" data-w="lib|run">러닝</button><button class="${r ? "" : "on"}" data-w="lib|str">헬스</button></div>
${r ? `<label class="wq">${ic("search", 18)}<input id="wq" placeholder="훈련 찾기" aria-label="훈련 찾기" value="${esc(WS.lq)}"></label><div class="wkd">${[["all", "전체", "shoe"], ..."eltfh".split("").map((g) => [g, EZ.KD[g][1], EZ.KD[g][0]]), ...S.favs.length || WS.lg === "fav" ? [["fav", "즐겨찾기", "star"]] : []].map(([g, n, i]) => `<button class="${WS.lg === g ? "on" : ""}" style="--c:var(--${g === "h" ? "f" : "eltf".includes(g) ? g : "ink"})" aria-pressed="${WS.lg === g}" data-w="lg|${g}">${ic(i, 18)}${n}</button>`).join("")}</div><div class="wtm" role="group" aria-label="시간">${TMS.map(([m, n]) => `<button class="${WS.lm === m ? "on" : ""}" aria-pressed="${WS.lm === m}" data-w="lm|${m}">${n}</button>`).join("")}<i>분</i></div>` : `<div class="wkd">${HG.map(([g, n]) => `<button class="${WS.hg === g ? "on" : ""}" style="--c:var(--s)" aria-pressed="${WS.hg === g}" data-w="hg|${g}">${g === "rn" ? "추천" : n}</button>`).join("")}</div><div class="wtm" role="group" aria-label="시간">${[10, 15, 20, 30, 40, 60].map((m) => `<button class="${WS.hm === m ? "on" : ""}" aria-pressed="${WS.hm === m}" data-w="hm|${m}">${m}</button>`).join("")}<i>분</i></div>`}
<div class="wll" id="wll" data-k="lib">${llist()}</div></aside>`;
  }
  const llist = () => {
    if (WS.lib === "run") {
      const L = libr();
      return L.map(lrow).join("") || '<b class="mut wno">없음</b>';
    }
    const g = WS.hg, I = g === "rn" ? [hrun(WS.hm).id, ...Object.keys(GU).map((u) => xmk(WS.hm, "u", u))] : [xmk(WS.hm, "p", g), xmk(WS.hm, "p", g, { rot: 1 }), ...Object.keys(GU).filter((u) => GU[u][1].some((t) => (GP[g] || [0, []])[1].includes(t))).map((u) => xmk(WS.hm, "u", u))], U = [...new Set(I.filter(Boolean))], K = leads(U), ms = SMV().filter((k) => g === "rn" || g === "all" || (GP[g][3] || []).includes(k) || (GP[g][4] || []).includes(k));
    return U.map((id, i) => hrow_(id, K[i])).join("") + `<h3 class="wlh">동작 하나씩</h3><div class="wmv">${ms.map((k) => `<button data-w="mv1|${k}" data-dg="str|${one1(k)}|${SET(one1(k)).m}"><span>${m3(k)}</span><b class="el">${MOVES[k].n}</b></button>`).join("")}</div>`;
  };
  const one1 = (k) => {
    const d = xstr(0, "c", 2, [k]);
    return d.replace(/^x0/, "x" + SET(d).m);
  };
  X.lib = (k) => {
    WS.lib = k;
    lre();
  };
  X.lg = (g) => {
    WS.lg = g;
    lre();
  };
  X.lm = (m) => {
    WS.lm = +m;
    lre();
  };
  X.hg = (g) => {
    WS.hg = g;
    lre();
  };
  X.hm = (m) => {
    WS.hm = +m;
    lre();
  };
  const lre = () => {
    const e = $(".wlibr");
    if (!e) return;
    const h = document.createElement("div");
    h.innerHTML = drawer();
    e.replaceWith(h.firstElementChild);
    $("#wll").scrollTop = 0;
    libon();
    Stage.scan(wm);
    Mv.scan(wm);
  };
  X.open = () => $(".wtr").classList.toggle("op");
  X.mv1 = (k) => go("mvv", { k });
  const sum = (L0) => {
    const L = L0.filter((x) => x.jm == null || x.done);
    const R = L.filter((x) => x.k === "run"), r = R.reduce((s, x) => s + dmin(x), 0), h = L.filter((x) => x.k === "str").length;
    return { r, h, dr: R.filter((x) => x.done).reduce((s, x) => s + dmin(x), 0), dn: L.filter((x) => x.done).length, n: L.length };
  };
  const chip = (x, k) => {
    const ms = !x.done && k < TODAY;
    return `<button class="wci ${x.done ? "dn" : ms ? "ms" : ""} ${x.must ? "mu" : ""}" data-u="${x.u}" style="--c:${kc(x)}" ${a("item", x.u)} aria-label="${wdn(k)} ${x.n} ${hm(dmin(x))}${x.done ? ", 했어요" : ms ? ", 못 했어요" : ""}">${x.done ? ic("check", 14) : ic(EZ.KD[EZ.kx(x)][0], 14)}<b class="el">${x.jm != null && !x.done ? jnm(x) : x.n}</b>${x.jm != null && !x.done ? "" : `<i class="n">${dmin(x) < 100 ? dmin(x) : hmm(dmin(x))}</i>`}</button>`;
  };
  function pstrip() {
    if (!PR.on || pover()) return `<div class="wps0"><b class="ypt">목표</b>${[["5", "5km 완주"], ["10", "10km 완주"], ["21", "하프 완주"], ["42", "풀코스 완주"]].map(([d, t]) => `<button data-w="quick|${d}">${t}</button>`).join("")}<span class="f1"></span>${btn("go", "flag", PS.dr ? "이어서 만들기" : "프로그램 만들기", 'data-w="newp"')}</div>`;
    const n = wkgo(PR), no = wkno(), r = PR.race, cw = wkof(TS.cd);
    return `<div class="wpg"><div class="wpt"><h1 class="ypt">${PG17.goal(PR)}</h1><span><b>${no + 1}주차</b> / ${n}주${r && r.d >= TODAY ? `, D-${diff(r.d)}` : ""}</span></div><div class="wpw" role="group" aria-label="${n}주" data-k="pw">${Array.from({ length: n }, (_, i) => {
      const f = i < no ? wfoot(i) : 0;
      return `<button class="${i === no ? "no" : ""} ${i === cw ? "on" : ""} ${f === 2 ? "ok" : f === 1 ? "hf" : ""}" aria-label="${i + 1}주차" data-w="week|${i}">${f === 2 ? ic("check", 16) : i === n - 1 ? ic("flag", 16) : i + 1}</button>`;
    }).join("")}</div>${btn("", "tune", "목표 바꾸기", a("newp")) + `<button class="ib" aria-label="더 보기" title="더 보기" ${a("pgset")}>${ic("more", 22)}</button>`}</div>`;
  }
  WM.train = () => {
    const f = TS.cm ? pd(TS.cm) : pd(TS.cd.slice(0, 8) + "01"), s = dadd(f, -dm(f.getDay())), mo = f.getMonth(), rows = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), mo + 1, 0).getDate()) / 7);
    return `<div class="wtr">${drawer()}<section class="wca">${pstrip()}<div class="wch">${btn("wlo", "plus", "훈련", 'data-w="open"')}<h2 class="ypt">${f.getFullYear() !== T0.getFullYear() ? f.getFullYear() + "년 " : ""}${mo + 1}월</h2><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back")}</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right")}</button><button class="wb" ${a("dayj", TODAY)}><span>오늘</span></button><span class="f1"></span>${PR.on && !pover() ? btn("", "cal", "이번 주 시간", a("wts", wkno())) : ""}</div>
<div class="wgrd" style="--r:${rows}"><div class="wgh7">${[...wk7].map((d) => `<b>${d}</b>`).join("")}<b class="wsm">한 주</b></div>${Array.from({ length: rows }, (_, w) => {
      const D = Array.from({ length: 7 }, (_2, j) => iso(dadd(s, w * 7 + j))), z = sum(D.flatMap(day)), cr = D.includes(TODAY);
      return `<div class="wgw ${cr ? "cr" : ""}">${D.map((k) => {
        const L = day(k), d = pd(k), hot = k >= TODAY && nb(k);
        return `<div class="wdy ${k === TODAY ? "tdy" : ""} ${d.getMonth() !== mo ? "ot" : ""} ${k < TODAY ? "pa" : ""}" data-day="${k}"><span class="wdn"><b class="n">${d.getDate()}</b>${k === TODAY ? "<em>오늘</em>" : ""}${hot ? '<i class="wht" title="힘든 날 연속">연속</i>' : ""}<button class="${!L.length && !Object.values(Plan.d).some((q) => q.length) && (k === TODAY || k === iso(dadd(T0, 1))) ? "big" : ""}" aria-label="${wdn(k)} 담기" ${a("add", k)}>${ic("plus", 16)}<b>훈련</b></button></span>${L.slice(0, 4).map((x) => chip(x, k)).join("")}${L.length > 4 ? `<small>+${L.length - 4}</small>` : ""}</div>`;
      }).join("")}<div class="wsm">${z.n ? `${z.r >= 60 ? `<b class="n">${Math.floor(z.r / 60)}<small>시간</small></b>` : ""}${z.r < 60 || z.r % 60 ? `<b class="n">${z.r % 60}<small>분</small></b>` : ""}${z.h ? `<span>${ic("gym", 15)}${z.h}</span>` : ""}${z.dn ? `<span class="ok" title="한 것 / 계획">${ic("check", 15)}${z.dn}/${z.n}</span>` : ""}` : ""}</div></div>`;
    }).join("")}</div></section></div>`;
  };
  X.week = (i) => {
    A.dayj(iso(wkmon(PR, +i)));
  };
  X.quick = (d) => A.pquick(+d);
  X.newp = () => A.newp();
  WN.train = () => {
    libon();
    calon();
    const c = $(".wpw .on");
    if (c) {
      const p = c.parentElement;
      const k = [...p.children], w = k.length > 1 ? k[1].offsetLeft - k[0].offsetLeft : 1;
      p.scrollLeft = Math.ceil(Math.max(0, c.offsetLeft - k[0].offsetLeft - p.clientWidth / 2 + 20) / w) * w;
    }
    const g = $(".wgrd"), t = $(`[data-day="${TODAY}"]`);
    if (g && t && g.dataset.sc !== "1" && g.scrollHeight > g.clientHeight + 20 && !g.scrollTop) {
      g.dataset.sc = "1";
      g.scrollTop = Math.max(0, t.getBoundingClientRect().top - g.getBoundingClientRect().top - g.clientHeight * 0.38);
    }
  };
  const libon = () => {
    const q = $("#wq");
    if (q) q.oninput = () => {
      WS.lq = q.value;
      $("#wll").innerHTML = llist();
      $("#wll").scrollTop = 0;
    };
  };
  function calon() {
    wm.onpointerdown = (e) => {
      const li = e.target.closest("[data-dg]"), ci = e.target.closest(".wci");
      const s = ci || li;
      if (!s || e.button) return;
      const x0 = e.clientX, y0 = e.clientY, tc = e.pointerType !== "mouse";
      let g = null, to = null, hold = !tc, ht = tc && setTimeout(() => {
        hold = true;
        navigator.vibrate && navigator.vibrate(12);
        s.classList.add("hld");
      }, 300);
      const tm = (v) => {
        if (hold && v.cancelable) v.preventDefault();
      };
      if (tc) addEventListener("touchmove", tm, { passive: false });
      const z = () => app.getBoundingClientRect().width / app.offsetWidth;
      const mv = (v) => {
        const dx = v.clientX - x0, dy = v.clientY - y0;
        if (!g) {
          if (Math.hypot(dx, dy) < 6) return;
          if (!hold) {
            end();
            return;
          }
          const n = document.createElement("div");
          n.className = "wgo";
          if (ci) n.innerHTML = ci.innerHTML;
          else {
            const [k2, i, m] = li.dataset.dg.split("|");
            n.innerHTML = `${ic(k2 === "str" ? "gym" : EZ.KD[lib(i).g][0], 16)}<b>${k2 === "str" ? SET(i).n : i}</b><i class="n">${m}</i>`;
          }
          n.style.setProperty("--c", getComputedStyle(s).getPropertyValue("--c") || "var(--s)");
          app.append(n);
          g = n;
          wm.classList.add("dgg");
          $(".wtr")?.classList.remove("op");
        }
        const r = app.getBoundingClientRect(), k = z();
        g.style.transform = `translate(${(v.clientX - r.left) / k + 12}px,${(v.clientY - r.top) / k + 10}px)`;
        const c = document.elementFromPoint(v.clientX, v.clientY)?.closest(".wdy"), ok = c && c.dataset.day >= TODAY ? c : null;
        if (ok !== to) {
          to && to.classList.remove("ov");
          ok && ok.classList.add("ov");
          to = ok;
        }
        v.preventDefault();
      };
      const end = (v) => {
        clearTimeout(ht);
        s.classList.remove("hld");
        removeEventListener("touchmove", tm);
        removeEventListener("pointermove", mv);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", end);
        if (g) {
          g.remove();
          wm.classList.remove("dgg");
          to && to.classList.remove("ov");
          s._drag = 1;
          const b = s.querySelector("[data-a]") || s;
          b._drag = 1;
          setTimeout(() => {
            s._drag = b._drag = 0;
          }, 80);
        }
      };
      const up = (v) => {
        const t = to, h = g;
        end();
        if (!h || !t) return;
        const k = t.dataset.day;
        if (ci) {
          const u = ci.dataset.u;
          if (Plan.find(u)[0] !== k) A.mv(u, k);
          return;
        }
        const [kd, i, m] = li.dataset.dg.split("|"), x = dput(k, dnew(kd, i, m));
        dref();
        re();
        toast(hwarn(dnm(k) + "에 담음", k), dun(() => dcut(x.u)));
      };
      addEventListener("pointermove", mv, { passive: false });
      addEventListener("pointerup", up);
      addEventListener("pointercancel", end);
    };
  }
  WM.newp = () => {
    const p = PS.p, Lq = PSQ(p);
    if (PS.ts == null || !p.tm[PS.ts]) PS.ts = p.aim === "str" ? D0.find((d) => p.tm[d]) : dm(p.long);
    return `<div class="wnew"><section class="wna" data-k="na"><div class="wnt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><h1 class="ypt">프로그램 만들기</h1></div>${Lq.map((q) => `<div class="wnq" data-q="${q}"><h2>${Q[q][0]}</h2>${q === "dist" ? `<div class="wd4">${[5, 10, 21, 42].map((d) => `<button class="${p.dist === d ? "on" : ""}" aria-pressed="${p.dist === d}" ${a("pq", "dist", d)}>${d === 42 ? "풀코스" : DN[d]}</button>`).join("")}</div>` : q === "when" ? `${pwk5(p)}<div id="pwc">${pwcell(p)}</div><div id="wtr">${ruler("wt", 15, 180, 5, 30, rlb)}</div><div id="pwv" hidden></div><div id="pwo">${pwopt(p)}</div>` : Q[q][1](p)}</div>`).join("")}</section>
<section class="wnw" id="wnw" data-k="nw">${wprev()}</section></div>`;
  };
  const dry = (p0) => {
    const o = Plan.d, sv2 = [S.plan, S.prog], cn = !!psm(p0), p = JSON.parse(JSON.stringify(p0));
    try {
      Plan.d = JSON.parse(JSON.stringify(o));
      if (!cn) for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((x) => x.src !== "p" || x.done || k < TODAY).map((x) => x.src === "p" ? { ...x, src: "o" } : x);
      for (const k of ["wt", "ad", "dl", "rep", "off", "ht", "ask", "ms", "wa", "hk", "sk3", "vd0", "tt"]) delete p[k];
      p.start = cn ? PR.start : TODAY;
      p.on = true;
      p.rw = 0;
      Plan.fill(p);
      return big(p).map((_, i) => ({ S: wkd(p, i).flatMap((k, d) => (Plan.d[k] || []).filter((x) => !x.lost && (cn || x.src === "p")).map((x) => ({ d, k: x.k, id: x.id, n: x.n, m: dmin(x) }))), gone: !cn && i === 0 ? dm(T0.getDay()) : 0 }));
    } finally {
      Plan.d = o;
      [S.plan, S.prog] = sv2;
      save();
    }
  };
  const PK5 = (p) => JSON.stringify([p.aim, p.dist, p.goal, p.tm, p.long, p.weeks, p.str, p.sm, p.lv, p.now, p.race && p.race.d]);
  const same = (p) => PR.on && psm(p) && PK5(p) === PK5(PR), real = (i) => ({ S: wkd(PR, i).flatMap((k, d) => day(k).filter((x) => !x.lost).map((x) => ({ d, k: x.k, id: x.id, n: x.n, m: dmin(x) }))) });
  {
    const f = A.pgo;
    A.pgo = (q) => {
      if (ON && q === "1" && same(PS.p)) {
        PS.p = null;
        PS.dr = 0;
        stack = [{ n: "train", p: {} }];
        paint("");
        return toast("그대로");
      }
      return f(q);
    };
  }
  function wprev() {
    const p = PS.p, DY = same(p) ? Array.from({ length: wkgo(p) }, (_, i) => real(i)) : dry(p), no = !p.race && p.aim === "race", n = wkgo(p), G = big(p), cn = PR.on && psm(p);
    if (no) return '<b class="mut wno">대회 선택</b>';
    const h = hon(p);
    return `<div class="wnh"><div><h2 class="ypt"><b>${p.weeks}주</b> ${ptt(p)}</h2>${p.race ? `<p class="b">${esc(p.race.n)}, ${md(pd(p.race.d))}</p>` : ""}${h ? `<p class="b">${h.t}</p>` : ""}</div><span class="f1"></span>${cn ? `<button class="wb" ${a("pgsv", "")}><span>1주부터 새로</span></button>` : ""}<button class="wb go" ${a("pgsv", cn ? "1" : "")}><span>${cn ? "이어서 저장" : "계획 저장"}</span></button></div>
<div class="wnl"><div class="wnr hd"><b></b>${[...wk7].map((d) => `<b>${d}</b>`).join("")}<b></b></div>${Array.from({ length: n }, (_, i) => {
      const w = DY[i] || { S: [] }, g = w.gone || 0, t = w.S.filter((x) => x.k === "run").reduce((s, x) => s + x.m, 0), ph = i === 0 || G[i].name !== G[i - 1].name;
      return `${ph ? `<h3>${G[i].name}</h3>` : ""}<div class="wnr"><b class="n">${i + 1}</b>${D0.map((d) => {
        const L = w.S.filter((x) => x.d === d);
        return `<span class="${L.length ? "" : "z"}">${L.map((x) => {
          const y = { k: x.k, id: x.id };
          return `<i style="--c:${kc(y)}"><b class="el">${x.k === "str" ? "헬스" : x.n || x.id}</b><em class="n">${x.m}</em></i>`;
        }).join("")}${i === 0 && d < g ? "<small>지남</small>" : ""}</span>`;
      }).join("")}<b class="n t">${t ? hmm(t) : ""}</b></div>`;
    }).join("")}</div>`;
  }
  WN.newp = () => {
    const p = PS.p, g = RNG[p.dist], up = () => {
      clearTimeout(PS.wx);
      PS.wx = setTimeout(() => {
        const e2 = $("#wnw");
        if (e2) {
          const y = e2.scrollTop;
          e2.innerHTML = wprev();
          e2.scrollTop = y;
        }
      }, 120);
    };
    PS.up = up;
    if (p.now && $("#pr")) mruler("pr", g[0], g[1], g[3], p.now, (x) => {
      p.now = x;
      p.vd0 = VD.v(DM[p.dist], x);
      p.nd = p.dist;
      const q = $("[data-q=lvl]");
      $("#pn", q).textContent = mmss(x);
      pgoal(p, "now");
      up();
    });
    if ($("#pg")) {
      const q = $("[data-q=goal]"), f = () => {
        $("#pnp", q).textContent = p.goal >= p.now ? "지금보다 빠르게" : `${mmss(p.now - p.goal)} 줄이기, 1km ${mmss(p.goal / DM[p.dist] * 1e3)}`;
      };
      f();
      $("#gp", q)?.remove();
      mruler("pg", g[0], g[1], g[3], Math.round(p.goal / g[3]) * g[3], (x) => {
        p.fin = 0;
        p.goal = x;
        $("#pn", q).textContent = mmss(x);
        f();
        up();
      });
    }
    pwm();
    const o = $("#pwo");
    if (o) {
      new MutationObserver(up).observe(o, { childList: true });
      new MutationObserver(up).observe($("#pwc"), { childList: true });
    }
    const e = $("#prdate");
    if (e) e.onchange = () => {
      if (!e.value || e.value < e.min || e.value > e.max) return toast("열흘 뒤부터 26주 안에서 골라요");
      p.race = { n: "내 대회", d: e.value, own: 1 };
      pfix(p, "race");
      re();
    };
  };
  {
    const o = A.pwe;
    A.pwe = (n) => {
      o(n);
      if (ON && $(".wnew")) re();
    };
  }
  {
    const o = A.pgo;
    A.pgo = (...q) => {
      if (!ON) return o(...q);
      o(...q);
      closeSheet();
      Run.quiet && Run.quiet();
      stack = [{ n: "train", p: {} }];
      tab = "train";
      TS.cm = null;
      TS.cd = TODAY;
      paint("up");
      toast("저장 완료");
    };
  }
  let sg = "";
  const sig = () => JSON.stringify(Plan.d).length + JSON.stringify(Object.keys(Plan.d).map((k) => Plan.d[k].map((x) => x.u + x.m + (x.done ? 1 : 0) + x.id))) + PR.on + PR.weeks;
  const syn = () => {
    if (!ON) return;
    const s = sig();
    if (s !== sg) {
      sg = s;
      if (WM[(stack.at(-1) || {}).n] || tab === "train") wre();
      else rail();
    }
  };
  for (const k of ["mv", "del", "itm", "rep", "tget", "tset", "tadd", "put", "skip"]) if (A[k]) {
    const o = A[k];
    A[k] = (...q) => {
      const r = o(...q);
      syn();
      return r;
    };
  }
  document.addEventListener("click", () => ON && setTimeout(syn, 30));
  const svst = () => {
    const v = window.RB && RB.saveState, k = window.RB ? (typeof v === "function" ? v() : v) || "local" : "synced";
    return `<span class="wph1 ${k}">${k === "synced" ? ic("check", 16) + "내 휴대폰에도 있음" : k === "sending" ? "보내는 중" : k === "offline" ? "이어지면 보냄" : "이 기기에 저장됨"}</span>`;
  };
  {
    const f = A.item;
    A.item = (u) => {
      f(u);
      if (!ON) return;
      const q = Plan.find(u), x = q && q[2];
      if (!x || !x.done) return;
      const e = $("#layer .p");
      if (!e) return;
      const p = x.pm || lib && x.m, n = dmin(x), d = document.createElement("div");
      d.className = "wcmp";
      d.innerHTML = `<span><small>계획</small><b class="n">${p}<small>분</small></b></span><span><small>한 것</small><b class="n">${n}<small>분</small></b></span>`;
      const r = e.querySelector(".row.sb");
      r ? r.replaceWith(d) : e.append(d);
    };
  }
  window.WIDE = { X, WM, WN, WS, wre, draw, rail, btn, day, app, kc,
    /** 쓸 수 있는 높이: 앱에서는 시계 자리만큼 틀이 내려와 있다(ui-src/real.css). */
    iH: () => innerHeight - (parseFloat(getComputedStyle(app).top) || 0), get on() {
    return ON;
  }, set(v) {
    ON = v;
    document.body.classList.toggle("wide", v);
    app.classList.toggle("wide", v);
    if (v && !wm) {
      wm = document.createElement("section");
      wm.id = "wm";
      app.insertBefore(wm, $("#layer"));
    }
    WIDE.wm = wm;
    if (v) {
      fitz();
      const c = stack[0];
      stack = [c || { n: "today", p: {} }];
      closeSheet();
      const l = $("#lst");
      if (l) l.hidden = true;
      document.body.classList.remove("lon");
    } else {
      app.classList.remove("pn", "pb");
      $("#app").style.width = "";
      $(".phone").style.zoom = "";
    }
    paint("");
  } };
  const fitz = () => {
    const w = innerWidth, p = $(".phone");
    p.style.zoom = w < 760 ? w / 1180 : "";
    p.style.height = w < 760 ? innerHeight / (w / 1180) + "px" : "";
  };
  addEventListener("resize", () => {
    if (!ON) return;
    fitz();
    clearTimeout(WS.rz);
    WS.rz = setTimeout(() => paint(""), 160);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-w]");
    if (!b || b._drag || !ON) return;
    e.preventDefault();
    const [f, ...q] = b.dataset.w.split("|");
    X[f] ? X[f](...q, b, e) : console.error("없는 동작", f);
  });
  addEventListener("keydown", (e) => {
    if (!ON) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "z" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) {
      const b = [...document.querySelectorAll("#toast.on button")].find((b2) => /실행 취소/.test(b2.textContent));
      if (b) {
        e.preventDefault();
        b.click();
      }
      return;
    }
    const t = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "");
    if (e.key === "Escape" && WS.fc != null && tab === "meet" && MT.t === "feed" && !$("#layer").innerHTML && stack.length === 1) {
      X.cmt(WS.fc);
    } else if (e.key === "Escape") {
      if ($("#layer").innerHTML || stack.length > 1) back();
    } else if (!t && e.key === "/") {
      const q = $("#wq,#rq,#cq");
      if (q) {
        e.preventDefault();
        q.focus();
      }
    } else if (!t && tab === "today" && stack.length === 1 && /Arrow(Left|Right)/.test(e.key) && document.activeElement?.id !== "wsx") {
      wset(SK.h + (e.key === "ArrowRight" ? 1 : -1));
    } else if (!t && tab === "train" && stack.length === 1 && !$("#layer").innerHTML && /Arrow(Left|Right)/.test(e.key)) A.cmv(e.key === "ArrowRight" ? 1 : -1);
  });
})();
