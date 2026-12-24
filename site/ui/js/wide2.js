(() => {
  const { X, WM, WN, WS, wre, btn, app } = WIDE, cl = (v, p, q) => Math.max(p, Math.min(q, v));
  const VW = {};
  function mapbox(id, z, inner, cls = "") {
    return `<div class="wmap ${cls}" id="${id}" data-z="${z}"><div class="wmin"><img src="${mimg(z)}" width="1000" height="1300" alt="네이버 지도" draggable="false">${inner}</div><div class="wmz"><button aria-label="크게" data-w="mz|${id}|1.35">${ic("plus", 20)}</button><button aria-label="작게" data-w="mz|${id}|.74">${ic("minus", 20)}</button><button aria-label="내 위치로" data-w="mh|${id}">${ic("locate", 20)}</button></div></div>`;
  }
  function decl(b) {
    if (!b.isConnected) return;
    const L = [...b.querySelectorAll(".wmk")], B0 = b.getBoundingClientRect(), V = $("#view").getBoundingClientRect(), z = B0.width / b.clientWidth || 1, mk = new DOMMatrix(getComputedStyle(b.firstElementChild).transform).a || 1, B = { left: B0.left, top: B0.top, bottom: B0.bottom, right: app.classList.contains("pn") && V.width && V.left > B0.left + 40 ? Math.min(B0.right, V.left) : B0.right }, cl_ = b.parentElement.querySelector(".wcl");
    if (cl_) B.left = cl_.getBoundingClientRect().right;
    const P = [...b.querySelectorAll(".wmz button")].map((e) => e.getBoundingClientRect());
    L.forEach((e) => {
      e.classList.remove("wlbs", "wlbd", "wlbe");
      e.style.translate = "";
      e.style.visibility = "";
    });
    L.sort((p, q) => q.classList.contains("on") - p.classList.contains("on") || parseFloat(p.style.top) - parseFloat(q.style.top));
    const M = b.firstElementChild.getBoundingClientRect();
    for (const e of L) {
      const ax = M.left + parseFloat(e.style.left) * mk * z, ay = M.top + parseFloat(e.style.top) * mk * z;
      if (ax < B.left + 4 || ax > B.right - 4 || ay < B.top + 4 || ay > B.bottom - 2) {
        e.style.visibility = "hidden";
        continue;
      }
      const fit = () => {
        e.style.translate = "";
        const r = e.getBoundingClientRect(), d = r.right > B.right - 6 ? B.right - 6 - r.right : r.left < B.left + 6 ? B.left + 6 - r.left : 0;
        if (d) e.style.translate = `${d / z / mk}px 0`;
        e.classList.toggle("wlbe", Math.abs(d) > 12);
      }, hit = () => {
        fit();
        const r = e.getBoundingClientRect();
        return r.top < B.top + 2 || r.right > B.right - 2 || r.left < B.left + 2 || P.some((p) => r.left < p.right + 3 && r.right > p.left - 3 && r.top < p.bottom + 1 && r.bottom > p.top - 1);
      };
      for (const c of [[], ["wlbd"], ["wlbs"], ["wlbs", "wlbd"]]) {
        e.classList.remove("wlbs", "wlbd");
        e.classList.add(...c);
        if (!hit()) break;
      }
      P.push(e.getBoundingClientRect());
    }
  }
  function mapup(id, foc, o = {}) {
    const b = $("#" + id);
    if (!b) return;
    const m = b.firstElementChild, w = b.clientWidth, h = b.clientHeight, L = o.l || 0, Rr = innerWidth < 1100 && app.classList.contains("pn") && cur().n !== "mkjm" ? 404 : 0, mn = Math.max(w / 1e3, h / 1300), key = id + b.dataset.z, v = VW[key] || (VW[key] = {});
    const set = (x, y, k, an) => {
      k = cl(k, mn, 3);
      v.k = k;
      v.x = cl(x, w - Rr - 1e3 * k, L * 0.9);
      v.y = cl(y, h - 1300 * k, 0);
      m.style.transition = an ? "transform .32s cubic-bezier(.2,.8,.2,1)" : "";
      m.style.transform = `translate(${v.x}px,${v.y}px) scale(${k})`;
      m.style.setProperty("--k", 1 / k);
      clearTimeout(v.dt);
      v.dt = setTimeout(() => {
        decl(b);
        clearTimeout(v.d2);
        v.d2 = setTimeout(() => decl(b), 380);
      }, an ? 360 : 60);
    };
    const cen = (x, y, k = v.k, an = 1) => set((w + L - (w - Rr > 120 ? Rr : 0)) / 2 - x * k, h / 2 - y * k, k, an);
    v.cen = cen;
    v.zoom = (f) => {
      const cx = (w + L) / 2, cy = h / 2, k = cl(v.k * f, mn, 3);
      set(cx - (cx - v.x) / v.k * k, cy - (cy - v.y) / v.k * k, k, 1);
    };
    v.home = () => cen(...o.home || [500, 650], Math.max(mn, o.k || 1.15));
    if (v.k == null) cen(...foc || o.home || [500, 650], Math.max(mn, o.k || 1.15), 0);
    else set(v.x, v.y, v.k);
    if (foc && o.fk !== v.fk) {
      v.fk = o.fk;
      requestAnimationFrame(() => cen(...foc, o.fz ? cl(o.fz, mn, 2.4) : v.k));
    }
    if (!foc) v.fk = null;
    let s = null, mv = 0;
    b.onpointerdown = (e) => {
      if (e.target.closest(".wmz") || e.button) return;
      s = [e.clientX, e.clientY, v.x, v.y];
      mv = 0;
    };
    b.onpointermove = (e) => {
      if (!s || !e.buttons) return;
      const dx = e.clientX - s[0], dy = e.clientY - s[1];
      if (!mv && Math.hypot(dx, dy) < 5) return;
      mv = 1;
      set(s[2] + dx, s[3] + dy, v.k);
    };
    b.onpointerup = () => {
      s = null;
    };
    b.addEventListener("click", (e) => {
      if (mv) {
        e.stopPropagation();
        e.preventDefault();
        mv = 0;
        return;
      }
      if (o.click && !e.target.closest("button")) {
        const r = b.getBoundingClientRect(), q = r.width / b.offsetWidth;
        o.click(((e.clientX - r.left) / q - v.x) / v.k, ((e.clientY - r.top) / q - v.y) / v.k);
      }
    }, true);
    b.onwheel = (e) => {
      e.preventDefault();
      const r = b.getBoundingClientRect(), q = r.width / b.offsetWidth, cx = (e.clientX - r.left) / q, cy = (e.clientY - r.top) / q, k = cl(v.k * Math.exp(-e.deltaY * 16e-4), mn, 3);
      set(cx - (cx - v.x) / v.k * k, cy - (cy - v.y) / v.k * k, k);
    };
  }
  X.mz = (id, f) => VW[id + $("#" + id).dataset.z].zoom(+f);
  X.mh = (id) => VW[id + $("#" + id).dataset.z].home();
  const nof = (f) => `<div class="wemp in"><b class="mut">없음</b>${btn("", "x", "거르기 지우기", `data-w="${f}|"`)}</div>`;
  X.cclr = () => {
    WS.cl = "";
    WS.ct = [];
    FT.cq = "";
    FT.k = "all";
    FT.fs = [];
    FT.r = 10;
    FT.sel = null;
    wre();
  };
  X.rclr = () => {
    FT.q = "";
    FT.f = "all";
    FT.op = 0;
    FT.sel = null;
    wre();
  };
  const ae = (x) => x > 860 ? "ar" : x < 140 ? "al" : "";
  const unp = (x, y, z) => {
    const J = PJ[z];
    return [(Math.atan(Math.exp((y - J.y[1]) / J.y[0])) - Math.PI / 4) * 360 / Math.PI, (x - J.x[1]) / J.x[0]];
  };
  const rq = () => FT.q.trim(), rf = () => {
    const q = rq(), f = RKF[FT.f];
    return RL().filter(f).filter((x) => !FT.op || rst(x)[0] === "open").filter((x) => !q || (x.n + x.s + x.c).includes(q)).filter((x) => q || !FT.rg || rsd(x) === rgn());
  };
  const rdt = (x) => {
    const [k, s] = rst(x);
    return `<span class="wst ${k}">${s}</span>`;
  }, ron = (x) => stack.at(-1).n === "race" && stack.at(-1).p.i === RACES.indexOf(x);
  const wpl = (x) => [x.s, x.c].filter((k) => k && k !== "null").join(" ");
  const rrw = (x) => {
    const i = RACES.indexOf(x), d = pd(x.d), my = S.races.includes(x.n);
    return `<div class="wrc ${ron(x) ? "on" : ""}" data-r="${i}"><button class="wrb" ${a("go", "race", JSON.stringify({ i }))}><span class="wrd"><b class="n">${d.getDate()}</b><small>${WD[d.getDay()]}</small></span><span class="f1"><b class="el">${x.n}</b><small class="el">${wpl(x)}</small><span class="wrk">${rdt(x)}${kch(x).slice(0, 4).map((k) => `<i>${k}</i>`).join("")}</span></span></button><button class="ib" aria-label="내 대회에 담기" aria-pressed="${my}" style="${my ? "color:var(--act)" : "color:var(--mut)"}" ${a("rfav", i)}>${ic("heart", 22, my)}</button></div>`;
  };
  const rlst = (L) => {
    let m = "";
    return L.map((x) => {
      const q = x.d.slice(0, 7), h = q !== m ? `<h3>${+q.slice(0, 4) !== T0.getFullYear() ? q.slice(0, 4) + "년 " : ""}${+q.slice(5)}월</h3>` : "";
      m = q;
      return h + rrw(x);
    }).join("") || nof("rclr");
  };
  function rmapz() {
    return FT.rg && !rq() ? RGK[rgn()] : "kr";
  }
  function rmk(L, z) {
    const G = [];
    L.forEach((x) => {
      const p = rxy(x);
      if (!p || !PJ[z]) return;
      const [X_, Y] = pxy([p], z)[0];
      if (X_ < 10 || X_ > 990 || Y < 14 || Y > 1290) return;
      const g = G.find((g2) => Math.abs(g2.x - X_) < 44 && Math.abs(g2.y - Y) < 34);
      g ? g.L.push(x) : G.push({ x: X_, y: Y, L: [x] });
    });
    return G;
  }
  const rsn = (n) => {
    const q = n.match(/"([^"]+)"/);
    return q ? q[1] : n.replace(/^\d{4}\s*/, "").replace(/^제\d+회\s*/, "").replace(/^(서울|경기|인천|부산|대구|대전|광주|울산)\s+/, "").replace(/\s?(국제)?(마라톤|트레일런|레이스|대회).*$/, "") || n;
  };
  function rcalx(L) {
    const sel = stack.at(-1).n === "race" && RACES[stack.at(-1).p.i];
    if (sel && WS.cs !== sel.d) {
      WS.cs = sel.d;
      WS.cm = sel.d.slice(0, 8) + "01";
    }
    const f = WS.cm ? pd(WS.cm) : pd((L[0]?.d || TODAY).slice(0, 8) + "01"), s = dadd(f, -dm(f.getDay())), mo = f.getMonth(), n = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), mo + 1, 0).getDate()) / 7);
    return `<div class="wrcal"><div class="wch"><h2 class="ypt">${f.getFullYear()}년 ${mo + 1}월</h2><button class="ib" aria-label="지난달" data-w="rcm|-1">${ic("back")}</button><button class="ib" aria-label="다음 달" data-w="rcm|1">${ic("right")}</button></div><div class="wgrd"><div class="wgh7 s">${[..."월화수목금토일"].map((d) => `<b>${d}</b>`).join("")}</div>${Array.from({ length: n }, (_, w) => `<div class="wgw s">${Array.from({ length: 7 }, (_2, j) => {
      const k = iso(dadd(s, w * 7 + j)), Q = L.filter((x) => x.d === k), d = pd(k);
      return `<div class="wdy ${k === TODAY ? "tdy" : ""} ${d.getMonth() !== mo ? "ot" : ""}"><span class="wdn"><b class="n">${d.getDate()}</b></span>${Q.slice(0, 4).map((x) => `<button class="wci r ${rst(x)[0]} ${ron(x) || x.d === WS.cs ? "sel" : ""}" aria-label="${esc(x.n)}" ${a("go", "race", JSON.stringify({ i: RACES.indexOf(x) }))}><b class="el ln">${x.n}</b><b class="el sn">${rsn(x.n)}</b></button>`).join("")}${Q.length > 4 ? `<button class="wmr" data-w="rday|${k}">+${Q.length - 4}</button>` : ""}</div>`;
    }).join("")}</div>`).join("")}</div></div>`;
  }
  X.rcm = (n) => {
    const L = rf(), f = WS.cm ? pd(WS.cm) : pd((L[0]?.d || TODAY).slice(0, 8) + "01");
    WS.cm = iso(new Date(f.getFullYear(), f.getMonth() + +n, 1));
    wre();
  };
  X.rday = (k) => sheet(`<div class="p"><h2 class="h2">${md(pd(k))} ${WD[pd(k).getDay()]}요일</h2>${rf().filter((x) => x.d === k).map(rrw).join("")}</div>`);
  X.rv = (k) => {
    WS.rv = k;
    const c = stack.at(-1);
    if (k === "cal" && c.n === "race" && RACES[c.p.i]) {
      WS.cs = RACES[c.p.i].d;
      WS.cm = WS.cs.slice(0, 8) + "01";
    }
    if (stack.length > 1) {
      stack.splice(1);
      paint("");
    } else wre();
  };
  X.rfl = (k) => {
    FT.f = k;
    wre();
  };
  X.rop = () => {
    FT.op = FT.op ? 0 : 1;
    wre();
  };
  X.rrg = async (k) => {
    WS.cm = null;
    if (!k) {
      FT.rg = 0;
      WS.rv = "cal";
    } else {
      S.rgn = k;
      save();
      FT.rg = 1;
      WS.rv = "map";
      if (!["서울", "경기", "인천"].includes(k)) await cload(RGK[k]).catch(() => {
      });
    }
    closeSheet();
    wre();
  };
  X.rpk = () => {
    const n = (k) => RL().filter(RKF[FT.f]).filter((x) => !FT.op || rst(x)[0] === "open").filter((x) => rsd(x) === k).length;
    sheet(`<div class="p"><h2 class="h2">지역</h2><button class="wb ${FT.rg ? "" : "go"}" style="width:100%;justify-content:center;margin-bottom:10px" data-w="rrg|"><span>전국</span></button><div class="rgg">${SDN.map((k) => `<button class="${FT.rg && k === rgn() ? "on" : ""}" data-w="rrg|${k}"><b>${k}</b><small>${n(k) ? n(k) + "개" : "없음"}</small></button>`).join("")}</div></div>`);
  };
  function wrace() {
    const L = rf(), z = rmapz(), cal = WS.rv === "cal" || !FT.rg && !rq(), mk = cal ? [] : rmk(L, z), H = pxy([HERE], 12)[0];
    return `<div class="wrx"><aside class="wrl"><label class="wq">${ic("search", 18)}<input id="rq" placeholder="대회, 동네 이름" aria-label="대회 찾기" value="${esc(FT.q)}"></label><div class="wkd"><button class="${FT.rg ? "on" : ""}" data-w="rpk">${ic("pin", 16)}${FT.rg ? rgn() : "전국"}${ic("down", 14)}</button><button class="${FT.op ? "on" : ""}" aria-pressed="${!!FT.op}" data-w="rop">접수 중</button>${RKN.map(([k, n]) => `<button class="${FT.f === k ? "on" : ""}" aria-pressed="${FT.f === k}" data-w="rfl|${k}">${n}</button>`).join("")}</div><div class="wrn"><b>${L.length}개</b>${!FT.rg && !rq() ? "" : `<div class="wsg wrvw"><button class="${cal ? "" : "on"}" data-w="rv|map" ${!FT.rg && !rq() ? "hidden" : ""}>지도</button><button class="${cal ? "on" : ""}" data-w="rv|cal">달력</button></div>`}</div><div class="wll" id="rl" data-k="rl">${rlst(L)}</div></aside>
<section class="wrm">${cal ? rcalx(L) : mapbox("rmx", z, `${z === 12 ? `<i class="wme" style="left:${H[0]}px;top:${H[1]}px"></i>` : ""}${mk.map((g) => {
      const x = g.L[0], on = g.L.some(ron);
      return `<button class="wmk ${ae(g.x)} ${g.L.some((q) => rst(q)[0] === "open") ? "op" : ""} ${on ? "on" : ""}" style="left:${g.x}px;top:${g.y}px" data-rs="${g.L.map((q) => RACES.indexOf(q)).join(",")}" ${g.L.length > 1 ? `data-w="rgp|${g.L.map((q) => RACES.indexOf(q)).join(",")}"` : a("go", "race", JSON.stringify({ i: RACES.indexOf(x) }))}><b class="n">${g.L.length > 1 ? g.L.length : "D-" + diff(x.d)}</b>${g.L.length > 1 ? "" : `<span class="el">${x.n}</span>`}</button>`;
    }).join("")}`)}</section></div>`;
  }
  X.rgp = (s) => sheet(`<div class="p">${s.split(",").map((i) => rrw(RACES[+i])).join("")}</div>`);
  const cln = (c, z, w, cl_, o = "") => {
    const d = soft(rdp(pxy(c.p, z), 1.2));
    return `<g data-c="${COURSES.indexOf(c)}" class="${cl_}"><path d="${d}" stroke="#fff" stroke-width="${w + 5}"/><path d="${d}" class="ln" stroke-width="${w}" ${o}/><path d="${d}" stroke="transparent" stroke-width="26" pointer-events="stroke"/></g>`;
  };
  const CLN = [["", "모든 길이"], ["d3k", "3km 아래"], ["d5k", "5km쯤"], ["d10k", "10km쯤"], ["d15k", "15km 위"]], CLF = { d3k: (c) => c.km < 3, d5k: (c) => c.km >= 3.5 && c.km <= 6.5, d10k: (c) => c.km >= 8 && c.km <= 12.5, d15k: (c) => c.km >= 15 };
  const CTG = [["lt", "밤 불빛"], ["wc", "화장실"], ["wt", "물"], ["l", "한 바퀴"]];
  const cwl = () => {
    const L = cols().filter((c) => (WS.ct || []).every((k) => c[k]) && (!WS.cl || CLF[WS.cl](c))), t = { d5k: 5, d10k: 10 }[WS.cl];
    return t ? L.slice().sort((p, q) => Math.abs(p.km - t) - Math.abs(q.km - t)) : L;
  };
  const crw = (c) => {
    const i = COURSES.indexOf(c);
    return `<button class="wcr ${FT.sel === i ? "on" : ""}" data-c="${i}" data-w="cs|${i}"><span class="wcp">${c.ph ? `<img src="${c.ph}" alt="" loading="lazy">` : rline(c.p, "var(--act)", 6)}</span><span class="f1"><b class="el">${c.n}</b><small class="el">${[c.k, COURSES.some((z) => z !== c && z.n === c.n) && c.c, c.l && "한 바퀴", c.lt && "밤 불빛"].filter(Boolean).join(", ")}</small></span><span class="wlm"><b class="n">${c.km}<small>km</small></b><small>${near_() && c.d != null ? `${c.d}km 앞` : ""}</small></span></button>`;
  };
  function wcourse() {
    const L = cwl(), z = mz(), s = FT.sel != null ? COURSES[FT.sel] : null, H = near_() ? pxy([HERE], z)[0] : null;
    return `<div class="wcx">${mapbox("cmx", z, `<svg width="1000" height="1300" class="wcs">${L.filter((c) => c !== s).slice(0, 60).map((c) => cln(c, z, 4, "")).join("")}${s ? cln(s, z, 7, "on") : ""}</svg>${H ? `<i class="wme" style="left:${H[0]}px;top:${H[1]}px"></i>` : ""}${s ? ((p) => `<span class="wck" style="left:${p[0]}px;top:${p[1]}px"><b>출발</b></span>`)(pxy([s.p[0]], z)[0]) : ""}`)}
<aside class="wcl"><label class="wq">${ic("search", 18)}<input id="cq" placeholder="코스, 동네 이름" aria-label="코스 찾기" value="${esc(FT.cq || "")}"></label><div class="wkd"><button class="on" ${a("reg")}>${ic("pin", 16)}${FT.reg}${ic("down", 14)}</button>${near_() ? [3, 5, 10].map((r) => `<button class="${FT.r === r ? "on" : ""}" ${a("rad", r)}>${r}km 안</button>`).join("") : ""}</div><div class="wkd">${CLN.map(([k, n]) => `<button class="${(WS.cl || "") === k ? "on" : ""}" aria-pressed="${(WS.cl || "") === k}" data-w="cln|${k}">${n}</button>`).join("")}</div><div class="wkd">${CPN.map(([k, n]) => `<button class="${FT.k === k ? "on" : ""}" data-w="ck|${k}">${n}</button>`).join("")}</div><div class="wkd">${CTG.map(([k, n]) => `<button class="${(WS.ct || []).includes(k) ? "on" : ""}" aria-pressed="${(WS.ct || []).includes(k)}" data-w="ctg|${k}">${n}</button>`).join("")}</div><div class="wrn"><b>${L.length}곳</b></div><div class="wll" data-k="cl">${L.map(crw).join("") || nof("cclr")}</div></aside></div>`;
  }
  X.ck = (k) => {
    FT.k = k;
    FT.sel = null;
    wre();
  };
  X.cln = (k) => {
    WS.cl = k;
    FT.sel = null;
    wre();
  };
  X.ctg = (k) => {
    const L = WS.ct || (WS.ct = []), i = L.indexOf(k);
    i < 0 ? L.push(k) : L.splice(i, 1);
    wre();
  };
  X.cs = (i) => {
    i = +i;
    const on = FT.sel === i && cur().n === "crs";
    while (stack.length > 1) stack.pop();
    FT.sel = on ? null : i;
    on ? paint("") : go("crs", { i });
  };
  WM.find = () => FT.t === "course" ? wcourse() : wrace();
  WN.find = (w) => {
    if (FT.t === "course") {
      const s = FT.sel != null ? COURSES[FT.sel] : null, z = mz(), P = s && pxy(s.p, z), f = P && [(Math.min(...P.map((q) => q[0])) + Math.max(...P.map((q) => q[0]))) / 2, (Math.min(...P.map((q) => q[1])) + Math.max(...P.map((q) => q[1]))) / 2], sp = P && Math.max(Math.max(...P.map((q) => q[0])) - Math.min(...P.map((q) => q[0])), (Math.max(...P.map((q) => q[1])) - Math.min(...P.map((q) => q[1]))) * 1.2, 60), bw = $("#cmx").clientWidth - 392;
      mapup("cmx", f, { l: 392, home: near_() ? pxy([HERE], z)[0] : ((L) => {
        const m = (k) => L.map((q) => q[k]).sort((p, q) => p - q)[L.length >> 1];
        return L.length ? [m(0), m(1)] : [500, 650];
      })(cols().slice(0, 14).map((c2) => pxy([[c2.a, c2.g]], z)[0])), k: 1.35, fk: FT.sel, fz: sp ? bw * 0.62 / sp : 0 });
      const hl = (i) => {
        w.querySelectorAll(".wcs g").forEach((g) => {
          const o = g.dataset.c === i;
          g.classList.toggle("hv", o);
          if (o && !g.classList.contains("on") && g.nextSibling) g.parentNode.append(g);
        });
        w.querySelectorAll(".wcr").forEach((r) => r.classList.toggle("hv", r.dataset.c === i));
      };
      w.querySelectorAll(".wcr").forEach((r) => {
        r.onmouseenter = () => hl(r.dataset.c);
        r.onmouseleave = () => hl("");
      });
      w.querySelectorAll(".wcs g").forEach((g) => {
        g.addEventListener("mouseenter", () => {
          hl(g.dataset.c);
          const r = w.querySelector(`.wcr[data-c="${g.dataset.c}"]`);
          r && r.scrollIntoView({ block: "nearest" });
        });
        g.addEventListener("click", () => X.cs(g.dataset.c));
      });
      const c = $("#cq");
      let t;
      c.oninput = () => {
        clearTimeout(t);
        t = setTimeout(() => {
          FT.cq = c.value;
          FT.sel = null;
          wre();
          const e = $("#cq");
          e.focus();
          e.setSelectionRange(99, 99);
        }, 260);
      };
    } else {
      const r = cur().n === "race" && RACES[cur().p.i], z = $("#rmx")?.dataset.z, p = r && rxy(r), zz = z && (isNaN(z) ? z : +z);
      if (z) {
        const f = p && PJ[zz] ? pxy([p], zz)[0] : null;
        mapup("rmx", f && f[0] > 0 && f[0] < 1e3 && f[1] > 0 && f[1] < 1300 ? f : null, { ...(() => {
          const Q = [...w.querySelectorAll(".wmk")].map((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
          if (!Q.length) return { home: [500, 650], k: 1 };
          const x = Q.map((q2) => q2[0]), y = Q.map((q2) => q2[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), bw = $("#rmx").clientWidth - 270, bh = $("#rmx").clientHeight - 150;
          return { home: [(x0 + x1) / 2, (y0 + y1) / 2 - 14], k: cl(Math.min(bw / Math.max(60, x1 - x0), bh / Math.max(60, y1 - y0)), 0.4, 1.7) };
        })(), fk: r ? r.n : null });
      }
      const q = $("#rq");
      q.oninput = () => {
        FT.q = q.value;
        clearTimeout(WS.rt);
        WS.rt = setTimeout(() => {
          wre();
          const e = $("#rq");
          e.focus();
          e.setSelectionRange(99, 99);
        }, 200);
      };
      w.querySelectorAll(".wrc").forEach((e) => {
        const m = () => [...w.querySelectorAll(".wmk")].find((k) => k.dataset.rs.split(",").includes(e.dataset.r));
        e.onmouseenter = () => m()?.classList.add("hv");
        e.onmouseleave = () => m()?.classList.remove("hv");
      });
    }
  };
  const mseg = () => {
    const un = TKR.reduce((s, x) => s + x.u, 0);
    return `<div class="wsg s3">${[["jm", "정모"], ["talk", "톡"], ["feed", "피드"]].map(([k, n]) => `<button class="${MT.t === k ? "on" : ""}" data-w="mt|${k}">${n}${k === "talk" && un ? `<em class="n">${un}</em>` : ""}</button>`).join("")}</div>`;
  };
  X.mt = (k) => {
    MT.t = k;
    if (stack.length > 1 || cur().n !== "meet") stack = [{ n: "meet", p: {} }];
    if (k === "talk") {
      WS.ri = 0;
      if (innerWidth < 900) {
        WS.tl = 1;
        stack = [{ n: "meet", p: {} }];
        return paint("");
      }
      return X.rm(WS.room && TKR.some((x) => x.id === WS.room) ? WS.room : TKR[0]?.id);
    }
    paint("up");
  };
  const jxy = (x) => {
    if (x.at) return x.at;
    const c = COURSES.find((z) => z.n === x.p && !z.far) || COURSES.find((z) => !z.far && (z.n.startsWith(x.p) || x.p.startsWith(z.n)));
    const j = JP.find((z) => z[0] === x.p) || JP.find((z) => x.p.startsWith(z[0]) || z[0].startsWith(x.p));
    return j ? j.slice(1) : c ? [c.a, c.g] : JP.find((z) => x.p.startsWith(z[0].split(" ")[0]))?.slice(1) || [HERE[0], HERE[1]];
  }, jdy = (x) => x.d === 0 ? "오늘" : x.d === 1 ? "내일" : `${md(dadd(T0, x.d))} ${WD[dadd(T0, x.d).getDay()]}`;
  const jon = (i) => cur().n === "jm" && cur().p.i === i;
  function wjm() {
    const mk = cur().n === "mkjm" || cur().n === "pinm", L = JM.map((x, i) => ({ ...x, i })).filter((x) => !x.off && (MT.d < 0 || x.d === MT.d)).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1));
    let l = -1;
    return `<div class="wrx"><aside class="wrl">${mseg()}<div class="wdr hs" data-k="dr"><button class="${MT.d < 0 ? "on" : ""}" data-w="jd|-1">전체</button>${Array.from({ length: 14 }, (_, i) => {
      const d = dadd(T0, i), n = JM.filter((x) => x.d === i && !x.off).length;
      return `<button class="${MT.d === i ? "on" : ""} ${n ? "" : "z"}" data-w="jd|${i}"><small>${i ? WD[d.getDay()] : "오늘"}</small><b class="n">${d.getDate()}</b></button>`;
    }).join("")}</div><div class="wll" data-k="jl">${L.map((x) => {
      const me = MT.joined[x.i], h = x.d !== l ? `<h3>${jdy(x)}${x.d > 1 ? "요일" : ""}</h3>` : "";
      l = x.d;
      return `${h}<button class="wjr ${jon(x.i) ? "on" : ""}" data-j="${x.i}" data-w="jm|${x.i}"><span class="wjp" style="background-image:url(${cph(x.p)})"></span><span class="f1"><b class="el">${x.n}</b><small class="el">${((wh) => wh && wh.mm ? `<span class="wrn_">${gi("drop", 14)}</span>` : "")(W.find((q) => q.day === x.d && q.H === +x.t.split(":")[0]))}${jt(x.t)}, ${x.p}</small><span class="wjf">${x.w.slice(0, 4).map((w) => pv(w, 24)).join("")}<i>${x.w.length + (me ? 1 : 0)} / ${x.mx}</i></span></span><span class="wlm"><b class="n">${x.km}</b><small>km</small>${me ? `<em>${ic("check", 14)}참가 중</em>` : ""}</span></button>`;
    }).join("") || '<b class="mut wno">없음</b>'}</div><div class="wfb">${btn("go", "plus", "정모 만들기", a("mkjm"))}</div></aside>
<section class="wrm">${mapbox("jmx", 14, `${(() => {
      const G = [];
      L.forEach((x) => {
        const [X_, Y] = pxy([jxy(x)], 14)[0];
        if (X_ < 0 || X_ > 1e3 || Y < 0 || Y > 1300) return;
        const g = G.find((g2) => Math.abs(g2.x - X_) < 60 && Math.abs(g2.y - Y) < 28);
        g ? g.L.push(x) : G.push({ x: X_, y: Y, L: [x] });
      });
      return G.map((g) => {
        const x = g.L.find((q) => jon(q.i)) || g.L[0], on = g.L.some((q) => jon(q.i));
        return `<button class="wmk j ${ae(g.x)} ${on ? "on" : ""} ${g.L.some((q) => MT.joined[q.i]) ? "op" : ""}" style="left:${g.x}px;top:${g.y}px" data-j="${g.L.map((q) => q.i).join(",")}" ${g.L.length > 1 && !on ? `data-w="jgp|${g.L.map((q) => q.i).join(",")}"` : `data-w="jm|${x.i}"`}><b class="n">${g.L.length > 1 && !on ? g.L.length + "개" : (x.d === 0 ? "오늘" : x.d === 1 ? "내일" : WD[dadd(T0, x.d).getDay()]) + " " + x.t}</b><span class="el">${g.L.length > 1 && !on ? x.p : x.n}</span></button>`;
      }).join("");
    })()}<i class="wme" style="left:${pxy([HERE], 14)[0][0]}px;top:${pxy([HERE], 14)[0][1]}px"></i>${mk ? ((p) => `<span class="wpn" style="left:${p[0]}px;top:${p[1]}px">${pinS(46)}</span>`)(pxy([NJ.at], 14)[0]) : ""}`)}${mk ? `<b class="wmh">${ic("pin", 18)}지도를 눌러 모일 곳</b>` : ""}</section></div>`;
  }
  X.jmo = (i) => {
    MT.t = "jm";
    MT.d = -1;
    stack = [{ n: "meet", p: {} }];
    go("jm", { i: +i });
  };
  X.jgp = (s) => sheet(`<div class="p">${s.split(",").map((i) => {
    const x = JM[+i];
    return `<button class="wjr" style="width:100%;margin:0 0 8px" data-w="jgo|${i}"><span class="wjp" style="background-image:url(${cph(x.p)})"></span><span class="f1"><b class="el">${x.n}</b><small class="el">${jdy(x)} ${jt(x.t)}</small></span><span class="wlm"><b class="n">${x.km}</b><small>km</small></span></button>`;
  }).join("")}</div>`);
  X.jgo = (i) => {
    closeSheet();
    X.jm(i);
  };
  X.jd = (i) => {
    MT.d = +i;
    wre();
  };
  X.jm = (i) => {
    i = +i;
    const on = jon(i);
    while (stack.length > 1) stack.pop();
    on ? paint("") : go("jm", { i });
  };
  X.tls = () => {
    WS.tl = 1;
    wre();
  };
  X.ri = () => {
    WS.ri = WS.ri ? 0 : 1;
    wre();
  };
  X.rm = (id) => {
    WS.tl = 0;
    if (WS.room !== id) WS.ri = 0;
    WS.fq = "";
    WS.room = id;
    MT.t = "talk";
    stack = [{ n: "meet", p: {} }, { n: "room", p: { id } }];
    paint("");
    if (matchMedia("(hover:hover)").matches) $("#mi")?.focus({ preventScroll: true });
  };
  const rjm = (x) => jmof(x);
  function wtalk() {
    const id = WS.room || (TKR[0] || {}).id, x = TKR.find((z) => z.id === id) || TKR[0];
    if (!x) return `<div class="wrx"><aside class="wrl">${mseg()}</aside><div class="wemp">${btn("go", "plus", "새 톡방", a("newt"))}${btn("", "flag", "정모 보기", 'data-w="mt|jm"')}</div></div>`;
    const u0 = x.u;
    if (!WS.tl) {
      x.u = 0;
      const y = WS.r2 && TKR.find((z) => z.id === WS.r2);
      if (y) y.u = 0;
    }
    const j = rjm(x), q = JM[j], me = q && MT.joined[j], r2 = WS.r2 && TKR.find((z) => z.id === WS.r2 && z !== x), im = (MS[x.id] || []).filter((m) => m[3] && m[3].im).map((m) => m[3].im), wh = q && W.find((w) => w.day === q.d && w.H === +q.t.split(":")[0]);
    return `<div class="wtk ${r2 ? "two" : ""} ${WS.tl ? "tl" : ""} ${WS.ri ? "ri" : ""}"><aside class="wrl">${mseg()}<div class="wll" data-k="tl">${TKR.map((t) => `<div class="wtr1 ${t === x || t === r2 ? "on" : ""}"><button data-w="rm|${t.id}">${t.w ? pv(t.w[0], 46) : `<span class="wjp s" style="background-image:url(${cph(t.ph)})"></span>`}<span class="f1"><b class="el">${esc(t.n)}</b><span class="wt2"><small class="el f1">${esc(t.l)}</small><small>${t.t.replace(/^오[전후] /, "")}</small></span></span>${t.u ? `<em class="wun n">${t.u}</em>` : ""}</button>${t !== x && t !== r2 ? `<button class="ib" aria-label="나란히 열기" title="나란히 열기" data-w="r2|${t.id}">${ic("split", 19)}</button>` : ""}</div>`).join("")}</div><div class="wfb">${btn("go", "plus", "새 톡방", a("newt"))}</div></aside>
<section class="wrmx" id="wrm1">${rm1(x, u0)}</section>${r2 ? `<section class="wrmx r2" id="wrm2">${room2(r2)}</section>` : `<aside class="wri" data-k="ri"><button class="ib wrix" aria-label="닫기" data-w="ri|">${ic("x", 22)}</button>${q ? `<h3>정모</h3><div class="wrj"><span class="wrjm">${jmap(jxy(q), 320, 150)}</span><b class="s18 d">${q.n}</b><p>${jdy(q)}${q.d > 1 ? "요일" : ""} ${jt(q.t)}, ${q.p}</p>${wh ? `<p class="wwx">${wh.mm ? gi("drop", 17) : ic("sun", 17)}${wh.t}°${wh.mm ? `, 비 ${wh.mm}mm` : `, 비 ${wh.pp}%`}</p>` : ""}<div class="wrg">${(q.G || [{ km: q.km, pc: q.pc }]).map((g, i) => `<span><b class="n">${g.km}</b>km<small>${typeof g.pc === "number" ? pcs(g.pc) : g.pc}</small></span>`).join("")}</div><div class="wjf">${(me ? [-1, ...q.w] : q.w).slice(0, 6).map((w) => w < 0 ? fav_("me", 34, ME.n) : pv(w, 34)).join("")}<i>${q.w.length + (me ? 1 : 0)} / ${q.mx}</i></div><div class="row" style="gap:8px">${btn(me ? "" : "go", me ? "check" : "", me ? "참가 중" : "참가", `data-w="jn|${j}"`)}${btn("", "", "자세히", a("go", "jm", JSON.stringify({ i: j })))}</div></div>` : `<div class="wrj z">${btn("", "plus", "정모 만들기", a("mkjm"))}</div>`}<h3>사람 <span class="mut">${x.c}</span></h3><div class="wpp">${mem(x).slice(0, 8).map((i) => i < 0 ? `<span class="me">${fav_("me", 44, ME.n)}<small>나</small></span>` : `<button class="${bl(i) ? "bl" : ""}" ${a("pp", i)}>${pv(i, 44)}<small>${bl(i) ? "차단" : PP[i][0]}</small></button>`).join("")}${x.c > mem(x).slice(0, 8).length ? `<span class="me mo"><b class="n">+${x.c - mem(x).slice(0, 8).length}</b></span>` : ""}</div><h3>사진</h3><div class="wpc">${(im.length ? im : MYP().slice(x.id.length, x.id.length + 6)).slice(0, 9).map((p) => `<button data-w="pic|${p}" aria-label="사진 크게"><img src="${p}" alt="" loading="lazy"></button>`).join("")}</div></aside>`}</div>`;
  }
  const tar = (h) => h.replace(/<input id="(mi2?)"([^>]*)>/, '<textarea id="$1" rows="1" class="wta"$2></textarea>');
  const rm1 = (x, u) => {
    const h = tar(R.room({ id: x.id })).replace(/(<button class="ib" aria-label="더 보기")/, `<button class="ib wfi" aria-label="글 찾기" data-w="fnd|">${ic("search", 22)}</button><button class="ib wri1" aria-label="정모와 사람" data-w="ri|">${ic("ppl", 22)}</button>$1`);
    if (WS.tl) x.u = u;
    return h;
  };
  X.fnd = () => {
    const e = $("#wrm1");
    if ($("#wfq")) {
      $("#wfq").parentElement.remove();
      fq("");
      return;
    }
    const d = document.createElement("div");
    d.className = "wfqb";
    d.innerHTML = `<input id="wfq" type="search" placeholder="글 찾기" aria-label="글 찾기"><button class="ib" aria-label="닫기" data-w="fnd|">${ic("x", 20)}</button>`;
    e.append(d);
    const i = $("#wfq");
    i.oninput = () => fq(i.value.trim());
    i.onkeydown = (k) => {
      if (k.key === "Escape") {
        k.stopPropagation();
        X.fnd();
      }
    };
    i.focus();
  };
  const fq = (q) => {
    const L = [...$("#ms").children];
    let n = 0;
    L.forEach((e) => {
      const h = !q || e.textContent.includes(q);
      e.style.display = h ? "" : "none";
      n += h && q ? 1 : 0;
    });
    let z = $("#wfn");
    if (q && !n) {
      if (!z) {
        z = document.createElement("b");
        z.id = "wfn";
        z.className = "mut wno";
        z.textContent = "없음";
        $("#ms").append(z);
      }
    } else z?.remove();
  };
  const room2 = (x) => {
    x.u = 0;
    return tar(R.room({ id: x.id })).replace('id="ms"', 'id="ms2"').replace('id="mi"', 'id="mi2"').replace(/data-a="snd\|[^"]*"/, `data-w="snd2|${x.id}"`).replace(/<button class="ib" aria-label="뒤로"[^>]*>/, '<button class="ib" aria-label="닫기" data-w="r2|">').replace(/data-a="(rmore|rplus|emo)"/g, `data-w="rx|${x.id}|$1"`);
  };
  X.r2 = (id) => {
    WS.r2 = id || null;
    wre();
    if (id && matchMedia("(hover:hover)").matches) $("#mi2")?.focus({ preventScroll: true });
  };
  X.rx = (id, f) => {
    const o = WS.room;
    WS.r2 = o;
    X.rm(id);
    A[f]();
  };
  X.snd2 = (id) => {
    const i = $("#mi2"), t = i.value.trim();
    if (!t) return i.focus();
    MS[id].push(["me", t, "방금"]);
    const r = TKR.find((x) => x.id === id);
    r.l = t;
    r.t = "방금";
    wre();
    $("#mi2").focus();
  };
  X.jn = (i) => {
    A.join(+i);
    if (cur().n === "meet") X.rm(WS.room);
  };
  X.pic = (p) => sheet(`<img src="${p}" alt="" style="width:100%;display:block">`);
  X.cmt = (i) => {
    WS.fc = WS.fc === +i ? null : +i;
    wre();
    $("#wci")?.focus();
  };
  function wfeed() {
    const nc = innerWidth >= 1680 ? 3 : 2, C = Array.from({ length: nc }, () => []), hh_ = Array(nc).fill(0);
    FD.forEach((x2, i2) => {
      if (bl(x2.w)) return;
      const h = x2.kd && x2.kd !== "run" ? x2.kd === "txt" || x2.kd === "ask" ? 0.6 : 1.3 : 1.55, k = hh_.indexOf(Math.min(...hh_));
      hh_[k] += h;
      C[k].push(fpost(x2, i2).replace(/data-a="cm\|(\d+)"/g, 'data-w="cmt|$1"'));
    });
    const i = WS.fc != null && FD[WS.fc] ? WS.fc : null, x = i != null && FD[i];
    return `<div class="wfd"><div class="wfs" data-k="fd"><div class="wft">${mseg()}<div class="wfp"><button class="row f1" ${a("post", "txt")}>${fav_("me", 44, ME.n)}<span class="mut">무슨 이야기를 올릴까요</span></button>${PK.filter((p) => p[0] !== "txt").map(([k, n, , ic_]) => `<button ${a("post", k)}>${ic2(ic_, 24)}${n}</button>`).join("")}</div></div>${FD.length ? `<div class="wfc c${nc}">${C.map((c) => `<div>${c.join("")}</div>`).join("")}</div>` : `<div class="wemp">${btn("go", "plus", "첫 글 쓰기", a("post", "txt"))}</div>`}</div>
<aside class="wfr">${x ? `<div class="row" style="height:48px"><h3 class="f1" style="margin:0">댓글 ${ccs(x).length}</h3><button class="ib" aria-label="닫기" data-w="cmt|${i}">${ic("x", 22)}</button></div><div class="wll" data-k="cm">${x.x ? `<p class="wfx"><b>${x.w === "me" ? ME.n : PP[x.w][0]}</b> ${esc(x.x)}</p>` : ""}${x.c.filter((q) => !bl(q[0])).map(([w, t]) => `<div class="wcm">${w === "me" ? fav_("me", 36, ME.n) : pv(w, 36)}<span><b>${w === "me" ? ME.n : PP[w][0]}</b><br>${esc(t)}</span></div>`).join("") || '<b class="mut wno">첫 댓글</b>'}</div><div class="wci1"><input id="wci" placeholder="댓글" aria-label="댓글"><button class="ib" aria-label="보내기" data-w="cs|${i}">${ic("send", 20)}</button></div>` : `<h3>다가오는 정모</h3>${JM.map((x2, i2) => ({ ...x2, i: i2 })).filter((x2) => !x2.off).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1)).slice(0, 5).map((x2) => `<button class="wjr" style="width:100%;margin:0 0 8px" data-w="jmo|${x2.i}"><span class="wjp" style="background-image:url(${cph(x2.p)})"></span><span class="f1"><b class="el">${x2.n}</b><small class="el">${jdy(x2)} ${jt(x2.t)}</small><small class="el">${x2.p}</small></span><span class="wlm"><b class="n">${x2.km}</b><small>km</small></span></button>`).join("")}`}</aside></div>`;
  }
  {
    const o = X.cs;
    X.cs = (i, ...q) => {
      if (tab !== "meet") return o(i, ...q);
      const e = $("#wci"), t = e.value.trim();
      if (!t) return e.focus();
      FD[+i].c.push(["me", t]);
      wre();
      $("#wci").focus();
    };
  }
  WM.meet = () => MT.t === "talk" ? wtalk() : MT.t === "feed" ? wfeed() : wjm();
  WM.room = (p) => {
    WS.room = p.id;
    return wtalk();
  };
  WN.meet = (w) => {
    if (MT.t === "jm") {
      const c = cur(), mk = c.n === "mkjm" || c.n === "pinm", j = c.n === "jm" && JM[c.p.i], p = mk ? NJ.at : j && jxy(j);
      mapup("jmx", p ? pxy([p], 14)[0] : null, { home: pxy([HERE], 14)[0], k: 1.05, fk: mk ? "mk" : j ? c.p.i : null, click: mk && ((x, y) => {
        NJ.at = unp(x, y, 14);
        let b = null, bd = 3;
        for (const q of JP) {
          const d = Math.hypot((q[1] - NJ.at[0]) * 111.2, (q[2] - NJ.at[1]) * 88.3);
          if (d < bd) bd = d, b = q[0];
        }
        for (const q of COURSES) {
          if (q.far || q.a == null) continue;
          const d = Math.hypot((q.a - NJ.at[0]) * 111.2, (q.g - NJ.at[1]) * 88.3);
          if (d < bd) bd = d, b = q.n;
        }
        NJ.p = b ? bd < 0.12 ? b : b + " 근처" : "고른 곳";
        re();
      }) });
      w.querySelectorAll(".wjr").forEach((e) => {
        const m = [...w.querySelectorAll(".wmk")].find((k) => k.dataset.j.split(",").includes(e.dataset.j));
        e.onmouseenter = () => m?.classList.add("hv");
        e.onmouseleave = () => m?.classList.remove("hv");
      });
    }
    if (MT.t === "talk") WN.room(w, { id: WS.room });
    if (MT.t === "feed") {
      Mn.meet(w);
      const e = $("#wci");
      if (e) e.onkeydown = (v) => {
        if (v.key === "Enter" && !v.isComposing) X.cs(WS.fc);
      };
    }
  };
  const btl = (m, id) => {
    (MS[id] || []).forEach((q, i) => {
      const e = m.children[i];
      if (!e || q[0] === "vote" || q[3]) return;
      e.classList.add("wmsg");
      const d = document.createElement("span");
      d.className = "wbt";
      d.innerHTML = `<button data-w="cpy|${id}|${i}">복사</button>${q[0] === "me" ? "" : `<button data-a="rm2|신고">신고</button>`}`;
      q[0] === "me" ? e.prepend(d) : e.append(d);
    });
  };
  X.cpy = (id, i) => {
    const t = MS[id][+i][1];
    (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => toast("복사함")).catch(() => toast("복사 못 함"));
  };
  const DR = {};
  const drf = (e, id) => {
    if (!e) return;
    const d = DR[id];
    if (d && d.n === (MS[id] || []).length) e.value = d.t;
    else delete DR[id];
    e.addEventListener("input", () => {
      DR[id] = { t: e.value, n: (MS[id] || []).length };
    });
  };
  WN.room = (w, p) => {
    const m = $("#ms");
    if (!m) return;
    drf($("#mi"), p.id || WS.room);
    drf($("#mi2"), WS.r2);
    m.scrollTop = 1e6;
    const i = $("#mi");
    const ent = (i2, f) => {
      const g = () => {
        i2.style.height = "44px";
        i2.style.height = Math.min(132, i2.scrollHeight) + "px";
      };
      i2.addEventListener("input", g);
      g();
      i2.onkeydown = (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          f();
        }
      };
    };
    ent(i, () => A.snd(p.id || WS.room));
    btl(m, p.id || WS.room);
    const b = $("#wrm1");
    b.ondragover = (e) => {
      e.preventDefault();
      b.classList.add("drp");
    };
    b.ondragleave = () => b.classList.remove("drp");
    b.ondrop = (e) => {
      e.preventDefault();
      b.classList.remove("drp");
      const f = [...e.dataTransfer.files].find((f2) => /^image\//.test(f2.type));
      if (!f) return;
      const u = URL.createObjectURL(f);
      MS[p.id || WS.room].push(["me", "", "방금", { im: u }]);
      wre();
    };
    {
      const bk = $('#wrm1 [aria-label="뒤로"]');
      if (bk) {
        bk.removeAttribute("data-a");
        bk.dataset.w = "tls";
      }
    }
    const m2 = $("#ms2");
    if (m2) {
      const bk = $('#wrm2 [aria-label="뒤로"]');
      if (bk) {
        bk.removeAttribute("data-a");
        bk.dataset.w = "r2|";
        bk.setAttribute("aria-label", "닫기");
        bk.innerHTML = ic("x", 22);
      }
      m2.scrollTop = 1e6;
      ent($("#mi2"), () => X.snd2(WS.r2));
      btl(m2, WS.r2);
    }
  };
  {
    const o = Mn.room;
    Mn.room = (...q) => WIDE.on ? 0 : o(...q);
  }
  const YR = () => Array.from({ length: 12 }, (_, m) => Math.round(RC.reduce((q, x) => {
    const d = recDay(x);
    return d.getMonth() === m && d.getFullYear() === T0.getFullYear() ? q + x[2] : q;
  }, 0)));
  WM.me = () => {
    const L = RL().filter((x) => S.races.includes(x.n)), Y = YR(), mx = Math.max(1, ...Y), M0 = T0.getMonth(), sub = cur().n, mi = (i, n, v, k, f) => `<button class="${sub === k ? "on" : ""}" ${f}>${ic2(i, 24)}<b class="f1">${n}</b>${v ? `<span class="el">${v}</span>` : ""}</button>`, go_ = (n) => `data-w="sub|${n}"`;
    return `<div class="wmx"><aside class="wml" data-k="ml"><div class="wmp">${fav_("me", 84, ME.n)}<b class="d d24">${ME.n}</b><span class="mut b">${DN[PR.dist || 10]} ${PR.now ? mmss(PR.now) : "도전 중"}</span>${btn("", "", "고치기", a("prof"))}</div>${mi("medal", "기록", "", "rec", go_("rec"))}${mi("flag", "내 대회", L[0] ? "D-" + diff(L[0].d) : "", "myrace", go_("myrace"))}${mi("watch", "시계와 앱 연결", "", "conn", go_("conn"))}${mi("voice", "코치 목소리", vo().n, "coach", go_("coach"))}${mi("theme", "화면 테마", TH.find((x) => x[0] === S.th)[1], "theme", go_("theme"))}${mi("bell", "알림", "", "", a("st", "noti"))}${mi("body", "사진 모델", S.who === "m" ? "남자" : "여자", "", a("st", "who"))}${mi("shirt", "옷 브랜드", (BRD.find((b) => b[0] === (S.br || "nike")) || [])[1], "", a("st", "brd"))}${mi("doc", "도움말과 약관", "", "", a("st", "priv"))}</aside>
<section class="wmm_" data-k="mm"><div class="wm1"><div class="wmk1"><b>${M0 + 1}월</b><span class="n">${Y[M0]}</span><b>km</b></div><div class="wmy" role="img" aria-label="달마다 달린 거리">${Y.map((v, i) => `<span class="${i === M0 ? "on" : ""}"><b class="n">${v}</b><i style="height:${(v / mx * 100).toFixed(0)}%"></i><small>${i + 1}월</small></span>`).join("")}</div></div>
${((B) => B.length ? `<h2 class="h2">최고 기록</h2><div class="wmb">${B.map(([n, v]) => `<div><b>${n}</b><span class="n">${v}</span></div>`).join("")}</div>` : "")(bestRec())}
<h2 class="h2">달린 길</h2><div class="wmr_">${RC.map((x, i) => {
      const c = rcc(x);
      return `<button class="${sub === "recd" && cur().p.i === i ? "on" : ""}" data-w="recd|${i}"><span>${c ? rline(rcp(x), "var(--act)", 5) : ic("run", 40)}</span><b class="n">${x[2]}</b><small>${rcd(x)}, ${x[3]}</small></button>`;
    }).join("")}</div></section></div>`;
  };
  X.sub = (n) => {
    stack.splice(stack.findIndex((x) => x.n === "me") + 1);
    cur().n === n ? paint("") : go(n);
  };
  X.recd = (i) => {
    stack.splice(stack.findIndex((x) => x.n === "me") + 1);
    go("recd", { i: +i });
  };
  X.full = () => {
    stack.splice(stack.findIndex((x) => x.n === "me") + 1);
    R.me2 = R.me2 || ((p) => R.me(p));
    Mn.me2 = Mn.me;
    go("me2");
  };
  A.go = /* @__PURE__ */ ((o) => (...q) => {
    if (WIDE.on && q[0] === "room") {
      const p = JSON.parse(q[1]);
      return X.rm(p.id);
    }
    return o(...q);
  })(A.go);
  const g0 = go;
  go = (n, p, o) => {
    if (WIDE.on) {
      const c = cur();
      if (c && c.n === n && ["race", "crs", "jm", "run", "set", "recd", "mvv"].includes(n) && !(n === "crs" && tab !== "find")) stack.pop();
      if (n === "room") return X.rm(p.id);
      if (n === "crs" && tab === "find" && FT.t === "course") FT.sel = p.i;
    }
    return g0(n, p, o);
  };
  {
    const b = WIDE.set;
    WIDE.set = (v) => {
      b(v);
    };
  }
})();
