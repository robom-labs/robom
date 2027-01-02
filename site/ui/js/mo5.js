(() => {
  const wd = () => !!(window.WIDE && WIDE.on) || !!document.querySelector("#app.wide"), bk = () => `<div class="mo5bk">${PG5.bk(1, (T9.on9() || { p: { dist: 10 } }).p)}</div>`, pg = (c, h, b, f = "") => `<section class="k5 st5 wk5 mo5 ${c}">${bk()}${h}<div class="mo5v">${b}</div>${f ? `<div class="mo5f">${f}</div>` : ""}</section>`, hd = (t = "", r = "") => `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="mo5t">${t}</b>${r}</div>`, row = (n, t, act, r = "", c = "") => `<li class="${c}"><button ${act}><span class="f1"><b>${n}</b>${t ? `<small>${t}</small>` : ""}</span>${r === 0 ? "" : r ? `<em>${r}</em>` : ic("right", 20)}</button></li>`, pill = (on, t, act, l = "") => `<button class="${on ? "on" : ""}" aria-pressed="${!!on}" ${l ? `aria-label="${l}"` : ""} ${act}>${t}</button>`, pm = (l1, l2, f, ...x) => `<button class="ib" aria-label="${l1}" data-hold ${a(f, ...x, -1)}>${ic("minus", 24)}</button><button class="ib" aria-label="${l2}" data-hold ${a(f, ...x, 1)}>${ic("plus", 24)}</button>`, av = (i, s = 36) => i === "me" || i < 0 ? fav_("me", s, ME.n) : i >= 100 ? `<i class="mo5a" style="width:${s}px;height:${s}px">${nm(i)[0]}</i>` : `<i class="mo5a" style="width:${s}px;height:${s}px">${(PP[i % 7][0] || "러너")[0]}</i>`, nm = (i) => i === "me" || i < 0 ? ME.n : i >= 100 ? ((window.MT7D || {}).nk || ["러너"])[(i - 100) % (window.MT7D || { nk: [1] }).nk.length] : PP[i % 7][0], big = (v, u) => `<b>${v}</b><small>${u}</small>`, dn = (d) => d === 0 ? "오늘" : d === 1 ? "내일" : `${md(dadd(T0, d))} ${WD[dadd(T0, d).getDay()]}요일`, ls = (t, L) => sheet(`<div class="p mo5s"><h2 class="h2">${t}</h2><ul class="t5l">${L.map(([n, act, s, r]) => row(n, s || "", act, r)).join("")}</ul></div>`), inp = (id, l, p, v = "", m = 24) => `<input id="${id}" class="mo5i" aria-label="${l}" placeholder="${p}" maxlength="${m}" value="${esc(v)}">`, tabs = () => {
    const un = TKR.reduce((s, x) => s + x.u, 0);
    return `<div class="k5t mo5b"><div class="seg f1" role="tablist">${[["jm", "정모"], ["talk", "톡"], ["feed", "피드"]].map(([k, n]) => `<button role="tab" aria-selected="${MT.t === k}" class="${MT.t === k ? "on" : ""}" ${a("mt", k)}>${n}${k === "talk" && un ? `<i>${un}</i>` : ""}</button>`).join("")}</div><button class="ib mo5c" aria-label="${{ jm: "정모 만들기", talk: "새 톡방", feed: "게시" }[MT.t]}" ${a({ jm: "mkjm", talk: "newt", feed: "postk" }[MT.t])}>${ic("plus", 22)}</button></div>`;
  };
  const wkg = (sel, act, f, mx) => {
    const w0 = T0.getDay(), n = Math.floor((mx + w0) / 7), k = Math.min(n, Math.max(0, MT.wk5 == null ? Math.floor(((sel >= 0 ? sel : 0) + w0) / 7) : MT.wk5)), b = k * 7 - w0;
    return `<div class="c5g mo5wk" data-wk="${k}" data-wn="${n}"><span></span>${[..."일월화수목금토"].map((t) => `<span>${t}</span>`).join("")}<span></span>${n ? `<button class="mo5nx bk" aria-label="이전 주" ${k ? a("wk5", k - 1) : "disabled"}>${ic("back", 22)}</button>` : "<span></span>"}${Array.from({ length: 7 }, (_, i) => b + i).map((d) => {
      const q = dadd(T0, d), o = d < 0 || d > mx ? null : f(d) || {};
      return `<button class="${o ? "" : "ot"} ${d === 0 ? "td" : ""} ${sel >= 0 && sel === d ? "sl" : ""} ${o && o.c || ""}" ${o ? a(...act, sel === d && act[0] === "jd" ? -1 : d) : "disabled"} aria-pressed="${sel >= 0 && sel === d}" aria-label="${md(q)}${o && o.km ? ` ${o.km}km` : ""}"><small>${q.getDate()}</small><b>${o && o.km ? o.km + "K" : ""}</b></button>`;
    }).join("")}${n ? `<button class="mo5nx" aria-label="다음 주" ${k < n ? a("wk5", k + 1) : "disabled"}>${ic("right", 22)}</button>` : "<span></span>"}</div>`;
  };
  A.wk5 = (k) => {
    MT.wk5 = +k;
    re();
  };
  {
    let s = null, sw = 0;
    const at = (e) => e.target.closest && e.target.closest(".mo5wk");
    addEventListener("pointerdown", (e) => {
      const g = at(e);
      s = g ? [e.clientX, e.clientY, g] : null;
      sw = 0;
    }, true);
    addEventListener("pointerup", (e) => {
      if (!s) return;
      const x = e.clientX - s[0], y = e.clientY - s[1], g = s[2];
      s = null;
      if (Math.abs(x) < 40 || Math.abs(x) < Math.abs(y) * 1.5) return;
      sw = 1;
      setTimeout(() => sw = 0, 60);
      const k = +g.dataset.wk + (x < 0 ? 1 : -1);
      if (k >= 0 && k <= +g.dataset.wn) A.wk5(k);
    }, true);
    addEventListener("click", (e) => {
      if (sw) {
        sw = 0;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  }
  const pq = (p) => {
    if (!N5.ph()) return typeof p === "number" ? pcs(p) : p;
    const m = typeof p === "number" ? 0 : String(p).match(/(\d+)분(?:\s*(\d+)초)?/);
    return typeof p === "number" ? N5.pf(p) : m ? N5.pf(m[1] * 60 + +(m[2] || 0)) : p;
  };
  const ppl = (x) => x.w.length + (MT.joined[x.i] ? 1 : 0), kd7 = (n) => esc(n).replace(/(이지런|회복런|롱런|템포런|빌드업런|빌드업|역치런|인터벌|힐 트레이닝|힐(?!링)|레이스페이스)/g, (w) => `<span class="kd7${{ "레이스페이스": "r", "롱런": "l", "템포런": "t", "빌드업런": "t", "빌드업": "t", "역치런": "t", "인터벌": "f", "힐": "h", "힐 트레이닝": "h" }[w] || "e"}">${w}</span>`), nd7 = (t) => t.replace(/^오늘/, '<span class="nd7">오늘</span>'), lf7 = (x) => {
    const n = x.mx - ppl(x);
    return wd() || MT.joined[x.i] || n > 2 ? `정원 ${x.mx}명` : n < 1 ? "마감" : n + "자리 남음";
  }, three = (x) => {
    const g = x.G && x.G.length > 1;
    return `<div class="pk5c${!MT.joined[x.i] && x.mx - ppl(x) < 3 ? " lo" : ""}"><span class="h"><b>${x.km}km</b>${g ? "나눠 달리기" : "거리"}</span><span><b>${g ? "그룹 " + x.G.length + "개" : pq(x.pc)}</b>${g ? "페이스마다" : "페이스"}</span><span><b>${ppl(x)}명</b>${lf7(x)}</span></div>`;
  }, acts = (x) => {
    const i = x.i, me = MT.joined[i], rm = `<button class="k5go" ${a("go", "room", JSON.stringify({ id: x.room || "mw" }), "full")}>톡방</button>`;
    const no = '<i class="k5go gh" style="visibility:hidden"></i>';
    return me ? (x.mine ? x.off ? no + no : `<button class="k5go gh" ${a("jdel", i)}>삭제</button><button class="k5go gh" ${a("jed", i)}>수정</button>` : x.off || window.JRAN && JRAN(i) ? no : `<button class="k5go gh" ${a("join", i)}>참가 취소</button>`) + rm : x.w.length >= x.mx ? '<button class="k5go" disabled>정원 마감</button>' : `<button data-one class="k5go" ${a("join", i)}>참가</button>`;
  };
  const jmB5 = () => {
    const A0 = JM.map((x2, i) => ({ ...x2, i })).filter((x2) => !x2.off && x2.d >= 0).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1)), L = A0.filter((x2) => MT.d < 0 || x2.d === MT.d), x = L[0], pl = wkg(MT.d, ["jd"], (d) => {
      const y = A0.filter((z) => z.d === d);
      return y[0] && { km: Math.max(...String(y[0].km).split(", ").map(Number)), c: "has" + (y.some((z) => MT.joined[z.i]) ? " dn" : "") };
    }, 13);
    if (!x) return pl + `<div class="mo5h"><p>${MT.d < 0 ? "모임" : dn(MT.d)}</p><h1>아직 없어요</h1></div><div class="mo5g"><button class="k5go" ${a("mkjm")}>정모 만들기</button></div>`;
    let l = x.d;
    return pl + `<button class="mo5h" ${a("go", "jm", JSON.stringify({ i: x.i }))}><p><span>${dn(x.d)}, ${x.p}</span>${jwc(x.d, x.t)}</p><h1 class="${jt(x.t).length > 6 ? "lg" : ""}">${jt(x.t)}</h1><strong>${esc(x.n)}</strong></button>${three(x)}<div class="mo5g">${acts(x)}</div>${L.slice(1).map((x2, j) => {
      const h = x2.d !== l || !j ? `${j ? "</ul>" : ""}<h2>${dn(x2.d)}</h2><ul class="t5l">` : "";
      l = x2.d;
      return h + row(esc(x2.n), `${jt(x2.t)}, ${x2.p}`, a("go", "jm", JSON.stringify({ i: x2.i })), x2.km + "km", MT.joined[x2.i] ? "jo" : "");
    }).join("")}${L.length > 1 ? "</ul>" : ""}`;
  };
  const plc = (x, at) => {
    const k = S.gps8 ? null : RG7.dis(RG7.org(), at);
    return `<h2>장소</h2><div class="ac-pl"><span class="f1"><b>${esc(x.p)}</b>${x.sp ? `<small>${esc(x.sp)}</small>` : ""}${k != null ? `<small class="ac-s"><b>여기서 ${RG7.ft(k)}</b></small>` : ""}</span><a class="ac-n" href="${MP10.nvu(at[0], at[1], x.p.replace(/,/g, ""), k ?? 1)}" target="_blank" rel="noopener" aria-label="${esc(x.p)}, 네이버 지도 길찾기">${nvS}<span>길찾기</span></a></div><div class="mo5m">${window.RBZ ? RBZ(at, (z) => jmap(at, 360, 190, z)) : jmap(at, 360, 190, 15.8)}</div>`;
  }, nvS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M20.600 3.400a1 1 0 0 0-1.060-.230L3.660 9.200c-.900.340-.860 1.630.060 1.910l6.400 1.970 1.970 6.400c.280.920 1.570.960 1.910.060l6.830-15.080a1 1 0 0 0-.230-1.060z"/></svg>';
  const jm5 = ({ i }) => {
    const x = { ...JM[i], i: +i }, me = MT.joined[i], c = COURSES.find((z) => z.n.startsWith(x.p) && z.ph), at = RG7.at(x);
    return pg("one", hd(), `<div class="mo5h ${x.d === 0 ? "d0" : x.d === 1 ? "d1" : ""}"><p><span>${nd7(dn(x.d))} ${jt(x.t)}</span>${jwc(x.d, x.t)}</p><h1 class="nm">${kd7(x.n)}</h1></div>${three(x)}${x.G && x.G.length > 1 ? `<ul class="t5l">${x.G.map((g, q) => `<li class="mo5r"><b>${q + 1}조</b><span>페이스 ${pq(g.pc)}</span><em>${g.km}km</em></li>`).join("")}</ul>` : ""}${wd() ? `<h2>${x.p}</h2>${x.sp ? `<p class="mo5p1">${esc(x.sp)}</p>` : ""}<div class="mo5m">${jmap(at, 360, 190)}</div>` : plc(x, at)}<h2>참가자</h2><ul class="t5l pe">${(me ? [-1, ...x.w] : x.w).filter((w) => !bl(w)).map((w) => `<li class="mo5r"><b>${nm(w)}</b>${(x.mine ? w < 0 : w === x.w[0]) ? "<em>방장</em>" : ""}</li>`).join("")}</ul>`, acts(x));
  };
  const n5m = () => (typeof SK !== "undefined" ? SK.n0 : 14) * 60, npt = () => {
    if (NJ.d || NJ.ed != null && JM[NJ.ed].d === 0) return;
    const [h, m] = NJ.t.split(":").map(Number);
    if (h * 60 + m <= n5m()) {
      const v = Math.min(n5m() + 60, 22 * 60 + 50);
      NJ.t = `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
    }
  };
  const wx9 = (d, t) => {
    const H = +t.split(":")[0], w = W.find((z2) => z2.day === d && z2.H === H);
    if (w) return `${w.t}${N5.ph() ? "°" : "도"}, ${w.mm ? `비 ${w.mm}mm` : `비 올 확률 ${w.pp}%`}`;
    const z = D10[d];
    if (!z) return "";
    const c = Array.isArray(z[H < 12 ? 2 : 3]) ? z[H < 12 ? 2 : 3] : z[2] || ["s"];
    return `${H < 12 ? z[4] : z[5]}${N5.ph() ? "°" : "도"}, ${/[nx]/.test(c[0]) ? "눈" : c[0] === "r" ? "비" : /^[cg]/.test(c[0]) ? "흐림" : "맑음"}`;
  };
  const mk5 = () => {
    npt();
    const d = dadd(T0, NJ.d), G = NJ.G, q = NJ.gi = Math.min(NJ.gi || 0, G.length - 1), g = G[q], H = +NJ.t.split(":")[0], w = W.find((z) => z.day === NJ.d && z.H === H);
    return pg("one mk", hd(NJ.ed != null ? "정모 수정" : "새 정모"), `<i class="hs" hidden></i><div class="t5h"><div class="gh5m t5m"><b id="gk${q}">${g.km}</b><small>km</small><span class="f1"></span>${pm("거리 줄이기", "거리 늘리기", "njk", q)}</div></div>
<div class="k5v mo5w">${G.length > 1 ? G.map((_, i) => pill(i === q, i + 1 + "조", a("njG", i))).join("") : ""}${G.length < 4 ? `<button class="d3g" ${a("njg")}>${ic("plus", 15)}페이스 그룹</button>` : ""}${G.length > 1 ? `<button ${a("njx", q)}>${q + 1}조 삭제</button>` : ""}</div>
<ul class="t5l"><li class="mo5r"><b>페이스</b><em id="gc${q}">${pq(g.pc)}</em>${pm("페이스 줄이기", "페이스 늘리기", "njc", q)}</li></ul>
${wkg(NJ.d, ["nj", "d"], (d2) => d2 === NJ.d ? { km: g.km } : {}, 13)}
<ul class="t5l">${row("시간", wx9(NJ.d, NJ.t), a("njts"), jt(NJ.t) + ic("right", 20))}${row("장소", NJ.sp ? esc(NJ.sp) : "", a("njm"), esc(NJ.p) + ic("right", 20))}<li class="mo5r"><b>정원</b><em id="gmx">${NJ.mx}명</em>${pm("인원 줄이기", "인원 늘리기", "njp")}</li></ul><div class="p">${inp("njn", "정모 이름", "정모 이름 (선택)", NJ.n)}</div>`, `<button data-one class="k5go" ${a("njgo")}>${NJ.ed != null ? "저장" : "정모 만들기"}</button>`);
  };
  A.njG = (i) => {
    NJ.gi = +i;
    const y = cur().y5;
    re();
    cur().y5 = y;
  };
  {
    const o = A.njk;
    A.njk = (i, n) => {
      o(i, n);
      const b = $(".mk .mo5wk .sl b");
      if (b) b.innerHTML = NJ.G[i].km + "K";
    };
  }
  {
    const o = A.njg;
    A.njg = () => {
      NJ.gi = NJ.G.length;
      o();
    };
    const j = A.mkjm;
    A.mkjm = (...q) => {
      NJ.gi = 0;
      MT.wk5 = null;
      const r = j(...q);
      if (!wd() && tab === "meet" && MT.d > 0 && MT.d < 14) {
        NJ.d = MT.d;
        re();
      }
      return r;
    };
    const e = A.jed;
    A.jed = (i) => {
      NJ.gi = 0;
      MT.wk5 = null;
      return e(i);
    };
  }
  const pin5 = () => `<section class="k5 st5 mo5 mo5p ac-l"><div id="pm" role="application" tabindex="0" aria-label="지도"><canvas id="pmv"></canvas></div><span id="pmp">${pinS(52)}</span><div class="mo5p2"><div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><input id="pmq" class="mo5i" aria-label="장소 찾기" placeholder="역, 동네, 공원 이름" autocomplete="off"><span class="f1"></span><button class="ib fd" aria-label="장소 찾기" ${a("pmf")}>${ic("search", 24)}</button><button class="ib" aria-label="내 위치로" ${a("pmh")}>${ic("locate", 24)}</button></div><div id="pml"></div></div><div class="mo5p3"><label class="ac-nm"><input id="pmn" aria-label="장소 이름" maxlength="30" autocomplete="off" value="${esc(NJ.p)}">${ic("c8v", 20)}</label>${inp("pms", "자세한 자리", "자세한 자리 (2번 출구 앞)", NJ.sp)}<div class="mo5p4"><button class="k5go" ${a("pmok")}>이 장소로 설정</button></div></div></section>`;
  let PZ = 15.6;
  {
    const o = Mn.pinm;
    Mn.pinm = (v, ...q) => {
      if (wd()) return o && o(v, ...q);
      const m = $("#pm"), cv = $("#pmv"), nm_ = $("#pmn"), L = $("#pml"), qi = $("#pmq"), W2 = m.clientWidth, H = m.clientHeight, top = $(".mo5p2").offsetHeight, cy = Math.round((top + H) / 2) + 18, w = Math.round(W2 * 1.5), h = Math.round(H * 1.5), c0 = cur(), keep = { p: NJ.p, at: NJ.at.slice(), sp: NJ.sp };
      const wr = document.createElement("div"); // 바탕(네이버)과 그 위의 길을 한 덩어리로 민다. 따로 움직이면 지도가 끊겨 보인다(529)
      cv.before(wr);
      wr.append(cv);
      $("#pmp").style.top = cy + "px";
      let [x, y] = M9.pj(...NJ.at), z = PZ, D = null, rq = 0, an = 0, tz = 0, id = 0;
      const V = () => ({ w, h, x, y, z }), lla = () => {
        const U = M9.U;
        return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / U))) * 180 / Math.PI, x / U * 360 - 180];
      }, fz = () => {
        const b = nm_.clientWidth - 6;
        if (b < 0) return; // 첫 지도의 숨은 칸은 재지 않는다
        const c = fz.c = fz.c || document.createElement("canvas").getContext("2d");
        c.font = `900 26px ${getComputedStyle(nm_).fontFamily}`;
        const s = Math.max(14, Math.min(26, Math.floor(26 * b / (c.measureText(nm_.value).width || 1))));
        nm_.style.setProperty("font-size", s + "px", "important");
      }, name = () => {
        const n = (c0.nm9 || MP10.nmAt)(NJ.at[0], NJ.at[1], JP);
        if (n) NJ.p = n;
        else NJ.p = "고른 자리";
        nm_.value = NJ.p;
        fz();
      }, clp = () => {
        const [a0, b0] = M9.pj(38.75, 124.5), [a1, b1] = M9.pj(33, 131);
        x = Math.max(a0, Math.min(a1, x));
        y = Math.max(b0, Math.min(b1, y));
        z = Math.max(6.4, Math.min(19, z));
      }, draw = () => {
        const v2 = V(), n = ++id, f = (k) => {
          if (!cv.isConnected || n !== id) return;
          const me = MX9.me();
          D = v2;
          wr.style.cssText = `position:absolute;left:${(W2 - w) / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px`;
          cv.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;
          M9.draw(cv, v2, { P: RC5.pal(), me: me && !S.gps8 ? [me.x, me.y, me.g] : null, box: [[w / 2 - 26, h / 2 - 66, w / 2 + 26, h / 2 + 4]] });
          put();
          if (k && M9.need(v2)) setTimeout(() => f(k - 1), 150);
        };
        f(24);
      }, put = () => {
        if (!D) return;
        const k = 2 ** (z - 15), s = 2 ** (z - D.z);
        wr.style.transform = `translate(${((D.x - x) * k).toFixed(2)}px,${((D.y - y) * k).toFixed(2)}px) scale(${s.toFixed(4)})`;
        if (Math.abs(D.x - x) * k > W2 * 0.22 || Math.abs(D.y - y) * k > H * 0.2 || s > 1.7 || s < 0.75) {
          if (!rq) rq = requestAnimationFrame(() => {
            rq = 0;
            draw();
          });
        } else {
          clearTimeout(tz);
          tz = setTimeout(() => {
            if (cv.isConnected && D && (D.x !== x || D.y !== y || D.z !== z)) draw();
          }, 160);
        }
      }, set = (n = 1) => {
        NJ.at = lla();
        PZ = z;
        c0.mv = 1;
        if (n) name();
      }, to = (X, Y, Z, n = 1) => {
        cancelAnimationFrame(an);
        const x0 = x, y0 = y, z0 = z, t0 = performance.now(), T = matchMedia("(prefers-reduced-motion:reduce)").matches || Math.hypot(X - x, Y - y) * 2 ** (z - 15) > 3 * W2 ? 1 : 240, st = (t) => {
          const f = Math.min(1, (t - t0) / T), e = 1 - (1 - f) ** 3;
          x = x0 + (X - x0) * e;
          y = y0 + (Y - y0) * e;
          z = z0 + (Z - z0) * e;
          put();
          if (f < 1 && cv.isConnected) an = requestAnimationFrame(st);
        };
        {
          const [a_, b_, c_] = [x, y, z];
          x = X;
          y = Y;
          z = Z;
          clp();
          X = x;
          Y = y;
          Z = z;
          set(n);
          [x, y, z] = [a_, b_, c_];
        }
        an = requestAnimationFrame(st);
      }, about = (px, py, dz) => {
        const k0 = 2 ** (z - 15), wx = x + (px - W2 / 2) / k0, wy = y + (py - cy) / k0;
        z = Math.max(6.4, Math.min(19, z + dz));
        const k = 2 ** (z - 15);
        x = wx - (px - W2 / 2) / k;
        y = wy - (py - cy) / k;
        clp();
      };
      const P = /* @__PURE__ */ new Map();
      let mvd = 0, g0 = 0, lt = 0, t9 = 0;
      const live9 = () => { // 미는 동안에도 핀 아래 이름이 따라온다(529)
        const t = performance.now();
        if (t - t9 < 90) return;
        NJ.at = lla();
        name();
        t9 = performance.now();
      };
      const xy = (e) => {
        const r = m.getBoundingClientRect(), s = r.width / W2 || 1;
        return [(e.clientX - r.left) / s, (e.clientY - r.top) / s];
      };
      m.onpointerdown = (e) => {
        document.activeElement && document.activeElement.blur();
        cancelAnimationFrame(an);
        P.set(e.pointerId, xy(e));
        try {
          m.setPointerCapture(e.pointerId);
        } catch {
        }
        if (P.size === 1) mvd = 0;
        else mvd = 9;
        g0 = 0;
      };
      m.onpointermove = (e) => {
        const o2 = P.get(e.pointerId);
        if (!o2) return;
        const n = xy(e);
        if (P.size === 1) {
          mvd += Math.hypot(n[0] - o2[0], n[1] - o2[1]);
          if (mvd < 6) return void 0;
          const k = 2 ** (z - 15);
          x -= (n[0] - o2[0]) / k;
          y -= (n[1] - o2[1]) / k;
          clp();
          P.set(e.pointerId, n);
          $("#pmp").classList.add("up");
          put();
          live9();
          return;
        }
        P.set(e.pointerId, n);
        const [A2, B] = [...P.values()], d = Math.hypot(A2[0] - B[0], A2[1] - B[1]);
        if (g0) about((A2[0] + B[0]) / 2, (A2[1] + B[1]) / 2, Math.log2(d / g0));
        g0 = d;
        put();
        live9();
      };
      const up = (e) => {
        if (!P.has(e.pointerId)) return;
        const p = xy(e);
        P.delete(e.pointerId);
        g0 = 0;
        if (P.size) return;
        $("#pmp").classList.remove("up");
        L.innerHTML = "";
        if (mvd < 6 && e.type === "pointerup") {
          const k = 2 ** (z - 15);
          to(x + (p[0] - W2 / 2) / k, y + (p[1] - cy) / k, z);
        } else set();
      };
      m.onpointerup = up;
      m.onpointercancel = up;
      m.onwheel = (e) => {
        e.preventDefault();
        const p = xy(e);
        about(W2 / 2, cy, -e.deltaY * 4e-3);
        put();
        live9();
        clearTimeout(lt);
        lt = setTimeout(() => set(), 180);
      };
      m.onkeydown = (e) => {
        const s = 60 / 2 ** (z - 15), d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (d) {
          e.preventDefault();
          to(x + d[0], y + d[1], z);
        } else if (e.key === "+" || e.key === "=") to(x, y, z + 1);
        else if (e.key === "-") to(x, y, z - 1);
      };
      nm_.oninput = () => {
        NJ.p = nm_.value.trim() || (c0.nm9 || MP10.nmAt)(NJ.at[0], NJ.at[1], JP) || "고른 자리";
        c0.mv = 1;
        fz();
      };
      nm_.onblur = () => {
        nm_.value = NJ.p;
        fz();
      };
      nm_.onkeydown = (e) => {
        if (e.key === "Enter") nm_.blur();
      };
      $("#pms").oninput = (e) => {
        NJ.sp = e.target.value;
        c0.mv = 1;
      };
      qi.oninput = () => {
        const t = qi.value.replace(/\s/g, "");
        if (!t) {
          L.innerHTML = "";
          return;
        }
        const R2 = [], me = NJ.at, far = (a_, g) => Math.hypot((a_ - me[0]) * 111.2, (g - me[1]) * 88.3), J = CS8.J(), add = (n, s, a_, g, r) => {
          if (!R2.some((q2) => q2[0] === n && Math.hypot((q2[2] - a_) * 111.2, (q2[3] - g) * 88.3) < 0.6)) R2.push([n, s, a_, g, r + (n.replace(/\s/g, "").startsWith(t) ? 0 : 1e4) + far(a_, g)]);
        }, ok = (n) => n.replace(/\s/g, "").includes(t);
        for (const q2 of JP) if (ok(q2[0])) add(q2[0], "", q2[1], q2[2], 0);
        for (const q2 of (J || {}).st || []) if (ok(q2[0])) add(q2[0], "", q2[1], q2[2], 0);
        const X = Object.keys(((M9.bs || {}).j || {}).x || {});
        for (const d of M9.bs && M9.dd || []) if (ok(d[0])) {
          const b = M9.bs, [a_, g] = MP10.ll(b.ox + d[2] * b.k, b.oy + d[3] * b.k);
          add(d[0], X[d[1]], a_, g, 0);
        }
        for (const c of MP10.RA()) for (const q2 of c.P0 || []) if (!q2[0] && ok(q2[1])) add(q2[1], c.n, q2[2] / 1e5, q2[3] / 1e5, 0);
        for (const c of M9.cl || []) if (!c.rv && ok(c.n)) {
          const on = (o) => MP10.ll(...MP10.pt(c, o));
          if (R2.some((q2) => {
            if (q2[0] !== c.n) return false;
            const [x, y] = M9.pj(q2[2], q2[3]), z2 = on({ x, y });
            return Math.hypot((q2[2] - z2[0]) * 111.2, (q2[3] - z2[1]) * 88.3) < 0.6;
          })) continue;
          const [a_, g] = on(MP10.org());
          add(c.n, [c.s9, c.c].filter(Boolean).join(" "), a_, g, 0);
        }
        R2.sort((p, q2) => p[4] - q2[4]);
        L.innerHTML = R2.slice(0, 7).map((q2) => `<button ${a("pmg", q2[0], q2[2], q2[3])}>${ic("pin", 18)}<b>${esc(q2[0])}</b><small>${esc(q2[1] || "")}</small></button>`).join("") || "<p>찾는 곳이 없어요</p>";
      };
      A.pmg = (n, la, lo, kz) => {
        L.innerHTML = "";
        qi.value = "";
        qi.blur();
        $(".mo5p2").classList.remove("op");
        const [X, Y] = M9.pj(+la, +lo);
        to(X, Y, typeof kz === "function" ? kz(z) : Math.max(z, 15.6), 0);
        NJ.p = n;
        nm_.value = n;
        fz();
      };
      A.pmh = () => {
        const p = MX9.me();
        if (p && !S.gps8) to(p.x, p.y, Math.max(z, 15.6));
        else {
          const [X, Y] = M9.pj(...HERE);
          to(X, Y, Math.max(z, 15.6));
        }
      };
      c0.stay = () => {
        if (!c0.ok) Object.assign(NJ, keep);
        return false;
      };
      fz();
      Promise.all([M9.load(), M9.dongs(), document.fonts.ready]).then(() => {
        if (cv.isConnected) {
          fz();
          draw();
        }
      });
      M9.courses().then(() => {
        if (cv.isConnected) {
          if (c0.mv && /고른 자리/.test(NJ.p)) name();
          draw();
        }
      });
    };
  }
  A.pmf = () => {
    $(".mo5p2").classList.add("op");
    $("#pmq").focus({ preventScroll: true });
  };
  {
    const o = A.pmok;
    A.pmok = () => {
      if (!wd()) {
        const c = cur();
        c.ok = 1;
        c.stay = null;
        NJ.p = NJ.p.trim() || "고른 자리";
      }
      return o();
    };
  }
  const tk5 = () => {
    const un = TKR.reduce((s, x) => s + x.u, 0);
    return `<div class="mo5h"><p>${un ? "안 읽은 메시지" : "톡방 " + TKR.length + "개"}</p><h1>${un ? big(un, "개") : "다 읽었어요"}</h1></div><ul class="t5l tk">${TKR.map((x) => row(esc(x.n), (x.mute ? "알림 꺼짐, " : "") + esc(x.s9 ?? x.l), a("go", "room", JSON.stringify({ id: x.id }), "full"), x.u ? x.u : x.t, x.u ? "un" : "rd")).join("")}</ul>`;
  };
  const vt5 = (id, mi, v) => {
    v = v || VT0;
    const mx = Math.max(1, ...v.o.map((q, i) => q[1] + (v.my === i ? 1 : 0)));
    return `<div class="mo5q ${v.me ? "me" : ""}" data-mi="${mi}"><small class="d3v">투표</small><b>${esc(v.q)}</b>${v.o.map(([t, c], i) => {
      const on = v.my === i, k = c + (on ? 1 : 0);
      return `<button class="${on ? "on" : k === mx ? "mo5M" : ""}" aria-pressed="${on}" ${a("vt", id, mi, i)}><i class="d3o"></i><span class="f1">${esc(t)}</span><em>${ic("ppl", 15)}${k}</em></button>`;
    }).join("")}</div>`;
  };
  const room5 = ({ id }) => {
    const x = TKR.find((z) => z.id === id) || TKR[0];
    x.u = 0;
    const L = MS[x.id] || (MS[x.id] = []), j = jmof(x), q = JM[j];
    let pr = null;
    return `<section class="k5 st5 wk5 mo5 mo5o">${bk()}${hd(`${esc(x.n)} <span>${x.c}명</span>`, `<button class="ib" aria-label="더 보기" ${a("rmore")}>${ic("more", 24)}</button>`)}${q ? `<ul class="t5l jm ${q.d === 0 ? "d0" : q.d === 1 ? "d1" : ""}">${row(`${q.d < 2 || $(".wide") ? nd7(dn(q.d)) : q.d < 7 ? WD[dadd(T0, q.d).getDay()] + "요일" : md(dadd(T0, q.d))} ${jt(q.t)}`, `${q.p}, ${q.km}km`, a("go", "jm", JSON.stringify({ i: j })), q.w.length + (MT.joined[j] ? 1 : 0) + "명")}</ul>` : ""}<div id="ms">${L.map((m, mi) => {
      if (bl(m[0])) return "";
      if (m[0] === "vote") {
        pr = null;
        return vt5(x.id, mi, m[1]);
      }
      if (m[5] === "x") {
        pr = null;
        return `<div class="mo5e x273"><div><small>${esc(m[1])}</small></div></div>`;
      }
      const me = m[0] === "me", k = m[0] + m[2], f = pr !== k;
      pr = k;
      const b = m[3] ? m[3].at ? `<span role="img" aria-label="내 위치" class="mo5l">${jmap(m[3].at, 220, 140)}</span>` : m[3].st ? stk(...m[3].st, 132) : `<img src="${m[3].im}" alt="사진" class="mo5l im">` : `<p data-mm="${mi}">${esc(m[1])}</p>`;
      return `<div class="mo5e ${me ? "me" : ""} ${f ? "f" : ""}" data-mi="${mi}">${me ? "" : f ? av(m[0]) : '<i class="mo5a no"></i>'}<div>${f ? `<small>${me ? "" : `<b>${nm(m[0])}</b> `}${wd() ? m[2] : N5.ct(m[2])}</small>` : ""}${b}</div></div>`;
    }).join("")}</div><div class="mo5y"><button class="ib" aria-label="더하기" ${a("rplus")}>${ic("plus", 24)}</button><input id="mi" aria-label="메시지" placeholder="메시지"><button class="ib" aria-label="이모티콘" ${a("emo")}>${ic("smile", 24)}</button><button class="ib sd" aria-label="보내기" ${a("snd", x.id)}>${ic("send", 22)}</button></div></section>`;
  };
  const pht = (im, h, l = "", bg = "") => `<div class="mo5x" ${l}>${im ? `<img src="${im}" alt="" draggable="false">` : bg}<span class="sd"></span>${h}<span class="bh">${ic("heart", 110, 1)}</span></div>`, num = (n, u, t, r = "") => `<div class="mo5u"><div><h1>${big(n, u)}</h1>${t ? `<p${/[가-힣]/.test(t) ? ' class="ko"' : ""}>${t}</p>` : ""}</div>${r ? `<i>${r}</i>` : ""}</div>`, fin = (im, f) => pht(im || cph("여의도공원"), num(f[3], "", `${f[0]} ${f[2]} 완주`));
  const post5 = (x, i) => {
    const T = x.kd || "run", lk = x.lkd, me = x.w === "me", big_ = T === "txt" || T === "ask", cr = x.ci != null ? COURSES[x.ci] : null;
    let m = "", go_ = "";
    if (T === "run") {
      const c = x.rc ? rcc(x.rc) : COURSES.find((z) => z.n.startsWith(x.p) && z.ph) || null, im = x.img || c && c.ph, pt = x.rc ? rcp(x.rc) : c && c.p;
      m = pht(im, num(x.km, "km", x.t, c && im ? rline(pt, "#fff", 4) : ""), `data-like="${i}"`, im ? "" : nob(c, pt));
      if (c && wd()) go_ = a("go", "crs", JSON.stringify({ i: COURSES.indexOf(c) }));
    } else if (T === "pic") m = pht(x.im, "", `data-like="${i}"`);
    else if (T === "fin") m = fin(x.im, x.f);
    else if (T === "crs" && cr) {
      m = `<div class="mo5x mp">${cmap(cr, 390, 300, void 0, 7)}</div><div class="mo9u">${wd() ? num(cr.l ? cr.km : +(cr.km * 2).toFixed(1), "km", cr.n, cr.l ? "한 바퀴" : "왕복") : ((l) => `<div class="mo5u"><div><h1 class="ac-cn">${esc(cr.n)}</h1>${l ? `<p class="ko">${l[0]} ${l[1]}km</p>` : ""}</div></div>`)(MP10.lap(cr))}</div>`;
      go_ = a("go", "crs", JSON.stringify({ i: x.ci }));
    }
    return `<article><div class="mo5k"><span class="f1"><b>${nm(x.w)}</b><small>${[T === "ask" ? "질문" : x.p === "방금" ? "" : rpn(x.p), x.ag || "방금"].filter(Boolean).join(", ")}</small></span><button class="ib" aria-label="더 보기" ${a("fmore", i)}>${ic("more", 24)}</button></div>${m}${x.x ? `<p class="${big_ ? "bg" : "tx"}">${esc(x.x)}</p>` : ""}<div class="mo5j"><button aria-label="응원" aria-pressed="${!!lk}" class="${lk ? "on" : ""}" ${a("lk", i)}>${ic("heart", 24, lk)}${x.lk + (lk ? 1 : 0)}</button><button aria-label="댓글" ${a("cm", i)}>${ic("chat", 24)}${ccs(x).length}</button><span class="f1"></span>${go_ ? `<button ${go_}>코스 보기${ic("right", 18)}</button>` : ""}</div>${ccs(x).length ? `<button class="mo5z" aria-label="댓글 보기" ${a("cm", i)}>${ccs(x).slice(0, T === "ask" ? 2 : 1).map(([w, t]) => `<span><b>${nm(w)}</b> ${esc(t)}</span>`).join("")}</button>` : ""}</article>`;
  };
  const fd5 = () => {
    const Q = [...new Set(FD.filter((x) => !bl(x.w)).map((x) => x.w))];
    if (MT.fw != null && !Q.includes(MT.fw)) MT.fw = null;
    return `<div class="k5v hs">${pill(MT.fw == null, "전체", a("fw5", ""))}${Q.map((w) => pill(MT.fw === w, w === "me" ? "나" : nm(w), a("fw5", w))).join("")}</div>${FD.map((x, i) => bl(x.w) || MT.fw != null && x.w !== MT.fw ? "" : post5(x, i)).join("")}`;
  };
  A.fw5 = (w) => {
    MT.fw = w === "" ? null : w === "me" ? "me" : +w;
    cur().y5 = 0;
    re();
  };
  const po5 = () => {
    const k = PO.k, q = PK.find((x) => x[0] === k), MR = myr(), m = MR[PO.r] || MR[0], f = MYF[PO.r] || MYF[0], c = m ? rcc(m[4]) : null, CL = COURSES.filter((x) => x.ph && !x.far).slice(0, 12), cc = PO.c != null ? COURSES[PO.c] : CL[0], w = k === "txt" || k === "ask", no = !MR.length && (k === "run" || k === "fin"), ch = `<button class="mo5g1" ${a("pop")}>사진 변경</button>`, pk = (L, fn) => `<div class="k5v hs">${L.map((x, i) => pill(PO.r === i, fn(x), a("por", i))).join("")}</div>`;
    const b = { txt: () => "", ask: () => "", pic: () => PO.im ? pht(PO.im, `<button class="mo5g1" ${a("poi", "")}>다른 사진</button>`) : `<div class="mo5n">${MYP().slice(0, 9).map((p) => `<button ${a("poi", p)} aria-label="사진"><img src="${p}" alt=""></button>`).join("")}</div>`, run: () => {
      if (!m) return '<p class="no mo9n">아직 러닝 기록이 없어요</p>';
      const im = PO.im || c && c.ph || "";
      return pht(im, ch + num(m[2], "km", c ? m[3] : m[3] + ", 실내", c && im ? rline(rcp(m[4]), "#fff", 4) : ""), "", im ? "" : nob(c, rcp(m[4]))) + pk(MR, (x) => `${x[0]} ${x[2]}km`);
    }, fin: () => !MR.length ? '<p class="no mo9n">아직 완주 기록이 없어요</p>' : pht(PO.im || cph("여의도공원"), ch + num(f[3], "", `${f[0]} ${f[2]} 완주`)) + pk(MYF, (x) => `${x[1]} ${x[2]}`), crs: () => `<div class="mo5x mp">${cmap(cc, 390, 230, void 0, 7)}</div><div class="mo9u">${num(cc.l ? cc.km : +(cc.km * 2).toFixed(1), "km", cc.n)}</div><div class="k5v hs">${CL.map((x) => pill(cc === x, x.n, a("poc", COURSES.indexOf(x)))).join("")}</div>` }[k]();
    return pg("one po " + k, hd(k === "txt" ? "" : q[1]), b + (no ? "" : `<div class="p"><textarea id="pot" class="mo5i ${w ? "w" : ""}" aria-label="쓸 말" placeholder="글쓰기" rows="${w ? 6 : 2}">${esc(PO.t || "")}</textarea></div>`), no ? k === "run" ? `<button class="k5go" ${a("hub")}>러닝 시작</button>` : "" : `<button data-one class="k5go" id="pog" ${w && !(PO.t || "").trim() || k === "pic" && !PO.im ? "disabled" : ""} ${a("pogo")}>게시</button>`);
  };
  window.MO5 = { pg, hd, row, pill, av, nm, dn, ls, inp, tabs, ppl, big, num, wkg, post5, kd7 };
  const S5 = { meet: (p) => {
    if (p && p.t) {
      MT.t = p.t;
      delete p.t;
    }
    return pg("rt " + MT.t, tabs(), { jm: jmB5, talk: tk5, feed: fd5 }[MT.t]());
  }, jm: jm5, mkjm: mk5, pinm: pin5, room: room5, post: po5 };
  for (const k in S5) {
    const o = R[k];
    R[k] = (p, ...q) => wd() ? o(p, ...q) : S5[k](p || {}, ...q);
  }
  {
    const o = Mn.post;
    Mn.post = (v, ...q) => {
      const r = o && o(v, ...q), e = $("#pot"), b = $("#pog");
      if (!wd() && e && b && /^(txt|ask)$/.test(PO.k)) e.addEventListener("input", () => {
        b.disabled = !e.value.trim();
      });
      return r;
    };
  }
  for (const k of ["meet", "jm", "mkjm", "post"]) {
    const o = Mn[k];
    Mn[k] = (v, ...q) => {
      const r = o && o(v, ...q), e = v.querySelector(".mo5v"), c = cur();
      if (e && c) {
        if (c.t5 !== MT.t) {
          c.t5 = MT.t;
          if (k === "meet") c.y5 = 0;
        }
        e.scrollTop = c.y5 || 0;
        e.addEventListener("scroll", () => c.y5 = e.scrollTop, { passive: true });
      }
      return r;
    };
  }
  {
    const o = A.jd;
    A.jd = (i) => {
      if (wd()) return o(i);
      MT.d = +i;
      cur().y5 = 0;
      re();
    };
  }
  const S6 = { njts: (q) => {
    const [h, m] = NJ.t.split(":").map(Number), gr = (t, L) => `<h3>${t}</h3><div class="k5v">${L.join("")}</div>`;
    sheet(`<div class="p mo5s"><h2 class="h2 bg">${jt(NJ.t)}</h2>${[["아침", 5], ["낮", 11], ["저녁", 17]].map(([t, o]) => gr(t, [0, 1, 2, 3, 4, 5].map((i) => pill(h === o + i, o + i + "시", a("njth", o + i) + (!NJ.d && (o + i) * 60 + 50 <= n5m() ? " disabled" : ""))))).join("")}${gr("분", [0, 10, 20, 30, 40, 50].map((v) => pill(m === v, v + "분", a("njtm", v) + (!NJ.d && h * 60 + v <= n5m() ? " disabled" : ""))))}<button class="k5go" ${a("close")}>이 시간으로 설정</button></div>`);
    if (q === 1) $(".sh").style.animation = $(".dim").style.animation = "none";
  }, newv: () => {
    const id = cur().p.id;
    sheet(`<div class="p mo5s"><h2 class="h2">투표 만들기</h2>${inp("vq", "투표 제목", "투표 제목", "", 30)}${inp("v1", "항목 1", "항목 1", "", 20)}${inp("v2", "항목 2", "항목 2", "", 20)}${inp("v3", "항목 3", "항목 3 (선택)", "", 20)}<button data-one class="k5go" id="vgo" disabled ${a("newv2", id)}>투표 게시</button></div>`);
    const vk = () => {
      const g = (k) => $("#" + k).value.trim();
      $("#vgo").disabled = !g("vq") || new Set(["v1", "v2", "v3"].map(g).filter(Boolean)).size < 2;
    };
    for (const k of ["vq", "v1", "v2", "v3"]) $("#" + k).oninput = vk;
    $("#vq").focus({ preventScroll: true });
  }, emo: () => {
    EM.id = cur().p.id;
    es();
  }, emk: (k) => {
    EM.k = k;
    es(1);
  }, rplus: () => ls("보내기", [["사진", a("rph")], ["투표", a("rpk", "투표")], ["위치", a("rloc5"), "현재 위치"], ["정모", a("mkjm"), "새 정모 만들기"]]), rmore: () => {
    const x = TKR.find((z) => z.id === cur().p.id) || {};
    ls(esc(x.n || ""), [["참가자 보기", a("rm2", "참가자 보기"), "", x.c + "명"], [x.mute ? "알림 켜기" : "알림 끄기", a("rm2", "알림"), "", 0], ["신고", a("rm2", "신고")], ["톡방 나가기", a("rm2", "톡방 나가기"), "", 0]]);
  }, pp: (i) => A.u7(i), rph: () => {
    EM.id = cur().p.id;
    phs("rps9");
  }, pop: () => phs("pop2"), cm: (i) => sheet(`<div class="p mo5s cm"><h2 class="h2">댓글</h2>${ccs(FD[i]).map(([w, t]) => `<div class="mo5e f">${av(w)}<div><small><b>${nm(w)}</b></small><p>${esc(t)}</p></div></div>`).join("") || '<p class="no">첫 댓글을 남겨 주세요</p>'}</div><div class="mo5y"><input id="ci" aria-label="댓글 쓰기" placeholder="댓글"><button class="ib sd" aria-label="보내기" ${a("cs2", i)}>${ic("send", 22)}</button></div>`), fmore: (i) => ls(nm(FD[i].w) + "님의 글", FD[i].w === "me" ? [...window.FN7 && !FN7.wide() && !/^(txt|ask)$/.test(FD[i].kd) && FN7.of(FD[i]) ? [["사진 저장", a("fd7s", i), "", 0]] : [], ["삭제", a("fm2", i, "삭제"), "", 0]] : [["게시물 숨기기", a("fm2", i, "게시물 숨기기"), "", 0], ["신고", a("fm2", i, "신고")]]), postk: () => ls("새 게시물", PK.map(([k, n, t]) => [n, a("post", k), t])) };
  const phs = (f) => sheet(`<div class="p mo5s"><h2 class="h2">사진 선택</h2><div class="mo5n">${MYP().map((p) => `<button aria-label="사진" ${a(f, p)}><img src="${p}" alt=""></button>`).join("")}</div></div>`), es = (q) => {
    sheet(`<div class="mo5s"><h2 class="h2">이모티콘</h2><div class="k5v hs">${STK.map(([k, n]) => pill(EM.k === k, n, a("emk", k))).join("")}</div><div class="mo5st">${STK.find((x) => x[0] === EM.k)[2].map((_, j) => `<button ${a("ems", EM.k, j)}>${stk(EM.k, j, 76)}</button>`).join("")}</div></div>`);
    if (q) $(".sh").style.animation = "none";
  }, nt = (q) => {
    const y = $(".sh")?.scrollTop || 0;
    sheet(`<div class="p mo5s"><h2 class="h2">대화 상대 선택</h2><ul class="t5l">${PP.map((x, i) => {
      if (bl(i)) return "";
      const on = NT.w.includes(i);
      return `<li><button aria-pressed="${on}" ${a("ntp", i)}><b class="f1">${x[0]}</b><i class="mo5d ${on ? "on" : ""}">${on ? ic("check", 17) : ""}</i></button></li>`;
    }).join("")}</ul></div><div class="mo5w2">${NT.w.length > 1 ? inp("ntn", "톡방 이름", "톡방 이름 (선택)", NT.n, 16) : ""}<button class="k5go" ${NT.w.length ? "" : "disabled"} ${a("ntgo")}>톡 시작</button></div>`);
    const n = $("#ntn");
    if (n) n.oninput = () => NT.n = n.value;
    if (q) {
      $(".sh").style.animation = $(".dim").style.animation = "none";
      $(".sh").scrollTop = y;
    }
  };
  S6.newt = () => {
    NT.n = "";
    NT.w = [];
    nt();
  };
  S6.ntp = (i) => {
    i = +i;
    const k = NT.w.indexOf(i);
    k < 0 ? NT.w.push(i) : NT.w.splice(k, 1);
    nt(1);
  };
  for (const k in S6) {
    const o = A[k];
    A[k] = (...q) => wd() ? o(...q) : S6[k](...q);
  }
  A.rloc5 = () => sheet(`<div class="p mo5s"><h2 class="h2">위치 보내기</h2><div class="mo5m">${jmap(HERE.slice(), 360, 190)}</div><button class="k5go" ${a("rpk", "위치")}>보내기</button></div>`);
  {
    const o = A.rm2;
    A.rm2 = (n) => {
      if (wd()) return o(n);
      if (n === "신고") return ls("신고 사유", ["광고나 도배", "욕설, 혐오", "사기, 허위 정보", "그 밖"].map((t) => [t, a("rrep", t), "", 0]));
      if (n === "참가자 보기") {
        const x = TKR.find((z) => z.id === cur().p.id), w = x.w || [0, 1, 2, 3, 4, 5, 6].slice(0, x.c - 1), m = x.c - 1 - w.length;
        return sheet(`<div class="p mo5s"><h2 class="h2">참가자 ${x.c}명</h2><ul class="t5l"><li class="mo5r"><b>${ME.n}</b><em>나</em></li>${w.filter((i) => !bl(i)).map((i) => row(nm(i), "", a("pp", i))).join("")}${m > 0 ? `<li class="mo5r"><span>그리고 ${m}명 더</span></li>` : ""}</ul></div>`);
      }
      return o(n);
    };
    const f = A.fm2;
    A.fm2 = (i, n) => !wd() && n === "신고" ? ls("신고 사유", ["광고", "불쾌한 내용", "사진 도용", "위험한 내용"].map((t) => [t, a("fm3", i), "", 0])) : f(i, n);
    const j = A.join;
    A.join = (i, sw) => {
      if (wd() || MT.joined[i] || typeof sw === "string" && sw) return j(i, sw);
      const L = jrn(i);
      if (!L.length) return j(i, sw);
      const x = JM[i], k = iso(dadd(T0, x.d)), z = jmvk(i);
      sheet(`<div class="p mo5s"><h2 class="h2">${dnm(k)} 러닝이 있어요</h2><ul class="t5l">${L.map((y) => `<li class="mo5r"><b><i class="g7n" data-g="${y.k === "str" ? "s" : T9.g9(y)}">${y.n}</i></b><em>${hm(y.m)}</em></li>`).join("")}<li class="mo5r"><b>${jt(x.t)} 정모</b><em>${x.km}km</em></li></ul>${z ? `<button class="k5go" ${a("join", i, "mv")}>${z[0].n}${josa(z[0].n)} ${dnm(z[1])}로</button>` : ""}<div class="k52"><button class="k5go ${z ? "gh" : ""}" ${a("join", i, "sw")}>정모로 바꾸기</button><button class="k5go gh" ${a("join", i, "both")}>둘 다</button></div></div>`);
    };
  }
})();
