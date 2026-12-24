(() => {
  const { cc, kw, dsc, say, N0, ga, gn } = G17, { V, goal, wk, day, tot } = PG17;
  Object.assign(IC, { talk: "M4 5h16v11H11l-4.500 4v-4H4z", road: "M9 4L5 20M15 4l4 16M12 5v2.500M12 11v2.500M12 17v2.500", even: "M4 9h16M4 15h16M16 5l4 4-4 4", bolt: "M13 3L5 14h6l-1 7 8-11h-6z", hill: "M3 19L10 7l4 6 2-3 5 9z", gym: "M3 12h2M19 12h2M8 12h8M5 8.500v7M8 6.500v11M16 6.500v11M19 8.500v7", shoe: "M3 15.500c0-3 .6-6 1-7.500 1.200 1.300 3 1.300 4.200.2L10 6.800l5 5.200c1 .9 2.300 1.200 3.700 1.500 1.600.4 2.600 1.400 2.600 3v1.200H4.400c-.9 0-1.400-.6-1.400-1.400z", grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" });
  const KD = { e: ["talk", "편하게", "", "e"], l: ["road", "오래", "", "l"], t: ["even", "꾸준히", "", "t"], f: ["bolt", "빠르게", "", "f"], h: ["hill", "언덕", "", "h"], s: ["gym", "헬스", "", "s"], z: ["shoe", "자유", "", "n"], j: ["ppl", "정모", "", "n"], r: ["flag", "대회", "", "f"] };
  const jo = (x) => x.jm != null && !x.done && JM[x.jm], kx = (x) => jo(x) ? "j" : rday(x) ? "r" : x.k === "str" ? "s" : x.id === FREE_ || x.k === "free" ? "z" : lib(x.id).g, col = (g) => `var(--${{ h: "f", z: "e", j: "e", r: "f" }[g] || g})`;
  const lvn = (n) => n <= 4 ? 1 : n <= 7 ? 2 : 3, LV = ["", "쉬움", "보통", "힘듦"], elv = (x) => x.k === "str" ? hlv({ ...x, rd: x.rd || SRD(x.id) }) : x.id === FREE_ || x.k === "free" ? 1 : lvl(lib(x.id), x.m);
  const bars = (n) => `<i class="zbr" aria-hidden="true">${[1, 2, 3].map((i) => `<u class="${i <= n ? "on" : ""}"></u>`).join("")}</i>`, lvt = (n) => `<span class="zlv z${n}">${bars(n)}${LV[n]}</span>`;
  const til = (g, w = 46, on) => `<span class="ztl" style="--c:${col(g)};width:${w}px;height:${w}px">${on ? ic("check", Math.round(w * 0.52)) : ic(KD[g][0], Math.round(w * 0.54))}</span>`;
  const t0 = trk;
  trk = function(w, S_, at = null, center = "", o = {}) {
    if (at !== null || center || w > 104 || !S_ || !S_.length) return t0(w, S_, at, center, o);
    const b = S_.reduce((p, q) => "xeltf".indexOf(q.c) > "xeltf".indexOf(p.c) ? q : p, S_[0]);
    return til(b.c === "x" ? "e" : b.c, Math.min(w, o.big || 48));
  };
  const mt = (v) => {
    if (v >= 100) return hm(v);
    const q = v >= 10 ? Math.round(v) * 60 : v < 0.4 ? Math.round(v * 60) : Math.round(v * 12) * 5, z = Math.floor(q / 60);
    return [z && z + "분", q % 60 && q % 60 + "초"].filter(Boolean).join(" ");
  };
  const SAY = { w: "천천히", e: "대화 가능", l: "대화 가능", t: "짧은 대답", f: "대화 불가", h: "대화 불가", x: "숨 고르기", c: "천천히 걷기" }, HI = { f: 100, h: 100, t: 78, l: 56, e: 56, w: 36, c: 36, x: 32 };
  const strip = (sg, o = {}) => {
    const T = sg.reduce((q, x) => q + x.m, 0) || 1, H = sg.filter((x) => "fth".includes(x.c)), many = H.length > 1;
    let k = 0;
    return `<div class="zsr" style="height:${o.h || 54}px" aria-hidden="true">${sg.map((x, i) => {
      const hd = many && "fth".includes(x.c), w = x.m / T;
      if (hd) k++;
      return `<i data-i="${i}" style="--c:${"wcx".includes(x.c) ? `color-mix(in srgb,var(--mut) ${x.c === "x" ? 45 : 60}%,var(--bg))` : TC[x.c] || "var(--mut)"};flex:${x.m.toFixed(2)} 1 0;height:${HI[x.c] || 50}%">${hd ? w > 0.036 || o.big && w > 0.028 ? k : "" : w * 320 > (x.n + mt(x.m)).length * 12 + 16 ? `<b>${x.n}</b> ${mt(x.m)}` : w * 320 > x.n.length * 13 + 10 ? `<b>${x.n}</b>` : ""}</i>`;
    }).join("")}</div>`;
  };
  const WDD = (k) => WD[pd(k).getDay()], nice = (k) => k === TODAY ? "오늘" : k === iso(dadd(T0, 1)) ? "내일" : WDD(k) + "요일";
  const row = (x, k, g = 1) => {
    const dn = x.done, ms = !dn && k < TODAY;
    return `<div class="zi ${dn ? "zdn" : ms ? "zms" : ""}" data-u="${x.u}"><button class="zib" ${a("item", x.u)} aria-label="${wdn(k)} ${x.n} ${hm(dmin(x))}${x.must ? ", 중요한 훈련" : ""}${dn ? ", 했어요" : ms ? ", 못 했어요" : ""}">${til(kx(x), 42, dn)}<span class="f1"><b class="el">${jo(x) ? jnm(x) : x.n}</b>${jo(x) && !ms ? `<small class="el">${x.n}</small>` : rday(x) ? `<small class="el"><em>${x.rl}</em></small>` : dn || ms || x.must ? `<small class="el">${dn ? "완료" : ms ? "놓침" : "<em>중요</em>"}</small>` : ""}</span><b class="nw">${jo(x) ? "" : xtx(x)}</b></button>${g && !dn && !jo(x) && !rday(x) && (k >= TODAY || leftd().length) ? `<button class="zgr" aria-label="${x.n} 다른 날로 옮기기" data-g="${x.u}" ${a("pday", x.u)}>${ic("grip", 20)}</button>` : ""}</div>`;
  };
  const rest = (k) => k < TODAY ? '<span class="zrs">휴식</span>' : `<button class="zrs" aria-label="${wdn(k)} 하나 담기" ${a("add", k)}>휴식${ic("plus", 18)}</button>`;
  const grp = (sg) => {
    const o = [], sm = (p, q) => p && q && p.n === q.n && Math.abs(p.m - q.m) < 0.01;
    let i = 0;
    while (i < sg.length) {
      if (sg[i].r && sg[i].c !== "x" && sm(sg[i], sg[i + 2]) && sg[i].n !== sg[i + 1].n) {
        let k = 1;
        while (sm(sg[i], sg[i + k * 2])) k++;
        o.push({ rep: k, a: sg[i], b: sg[i + 1] });
        i += k * 2;
      } else o.push(sg[i++]);
    }
    return o;
  };
  const plain = (x, m) => {
    const sg = segs(x.n, m), G = grp(sg), g = G.filter((q2) => q2.rep && "fth".includes(q2.a.c)), q = g[0];
    if (g.length !== 1 || G.some((z) => !z.rep && "fth".includes(z.c)) || q.rep * (q.a.m + q.b.m) < 0.3 * m) return phr(x);
    return `${/\d/.test(q.a.n) ? q.a.n : mt(q.a.m) + " " + q.a.n}, ${q.b.c !== "x" ? mt(q.b.m) + " 천천히" : /내려|돌아/.test(q.b.n) ? q.b.n : mt(q.b.m) + " 쉬기"}를 ${q.rep}번`;
  }, lvl = (x, m) => Math.max(/대회처럼|완주런/.test(x.n) ? 3 : lvn(why(x)[3]), m >= 150 ? 3 : m >= 100 ? 2 : 1), ex = (x) => x.k === "run" && x.id !== FREE_ ? plain(lib(x.id), x.m) : dsc(x);
  const faces = (K) => `<div class="zfs">${K.slice(0, 5).map((k) => `<span>${m3(k)}</span>`).join("")}${K.length > 5 ? `<b>+${K.length - 5}</b>` : ""}</div>`, inside = (x) => x.k === "str" ? faces(x.mv || SET(x.id).mv) : x.id === FREE_ ? "" : strip(segs(x.id, x.m));
  const jrw = () => jml().map((x) => `<button class="zjm" ${a("item", x.u)}><span class="ztl" style="--c:var(--e);width:46px;height:46px">${ic("ppl", 24)}</span><span class="f1"><b>${jnm(x)}</b><small class="el">${x.n}</small></span>${ic("right", 20)}</button>`).join("");
  function today() {
    return today_() + jrw();
  }
  function today_() {
    const L = lft(), x = L[0], D = dne();
    if (!x) {
      if (!D.length && jml().length) return "";
      const nx = Object.keys(Plan.d).filter((k) => k > TODAY && k <= iso(dadd(T0, 7))).sort().map((k) => [k, day(k).find((z) => !z.done)]).find((z) => z[1]);
      return `<div class="zno"><span class="ztl zok">${ic(D.length ? "check" : "moon", 26)}</span><span class="f1"><b>${D.length ? "완료" : "휴식"}</b>${D.slice(-3).map((z) => `<small class="zdo">${z.n} ${xtx(z)}${z.dk ? `, ${z.dk}km` : ""}</small>`).join("")}${nx ? `<small>${nice(nx[0])} ${nx[1].n} ${hm(nx[1].m)}</small>` : ""}</span><button class="chip" ${a("add", TODAY)}>${ic("plus", 18)}추가</button></div>`;
    }
    const g = kx(x), al = ga();
    return `<div class="ztd"><button class="zto" aria-label="${x.n} 자세히" ${a("item", x.u)}><span class="ztg"><i>오늘</i>${rday(x) ? `<i class="k">대회 ${x.rl}</i>` : x.must ? '<i class="k">중요</i>' : ""}</span><b class="ztn">${x.n}</b></button>${inside(x)}<div class="ztb"><span><b class="n">${hmw(x.m)}</b>${x.m < 100 ? "분" : ""}</span>${lvt(elv(x))}<button class="zgo" ${a("pg17go", x.u)}>${ic("play", 20, 1)}시작</button></div></div>${L.length > 1 || al || HM.time().w || HM.time().c ? `<p class="zmo">${((z) => z.w || z.c ? `${[z.w && "준비", z.c && "마무리"].filter(Boolean).join(", ")} <b>${z.w + z.c}분</b>${L.length > 1 ? ", " : ""}` : "")(HM.time())}${L.length > 1 ? `이어서 ${L.slice(1).map((z) => `<b>${z.n} ${hm(z.m)}</b>`).join(", ")}` : ""}${al ? `${L.length > 1 ? "<br>" : ""}${ic("bell", 16)} ${say(N0() + al)}에 알림` : ""}</p>` : ""}`;
  }
  const wks = (at) => {
    const n = wkgo(PR), no = wkno(), w = n <= 10 ? n : 8, z0 = Math.max(0, Math.min(n - w, at - 4));
    return `<div class="zwk" role="group" aria-label="${n}주 가운데 ${at + 1}주차">${Array.from({ length: w }, (_, j) => {
      const i = z0 + j;
      return `<button class="${i < no ? "pa" : i === no ? "no" : ""} ${i === at ? "on" : ""}" aria-pressed="${i === at}" aria-label="${i + 1}주차 보기" ${a("pg17w", i)}><i>${i + 1}</i></button>`;
    }).join("")}${z0 + w < n ? `<button class="zlw" aria-label="마지막 ${n}주차 보기" ${a("pg17w", n - 1)}>끝 ${n}</button>` : ""}</div>`;
  };
  function prog() {
    const i = wk(), no = wkno(), n = wkgo(PR), D = wkd(PR, i), A_ = D.flatMap(day).filter((x) => !jo(x)), dn = A_.filter((x) => x.done).length, p = (k) => pd(k), r = PR.race;
    return { h: `<div class="row sb zgl"><h1 class="ypt">${goal(PR)}</h1><button class="chip" ${a("pgset")}>${ic("tune", 18)}바꾸기</button></div><p class="zhs"><b>${no + 1}주차</b> / ${n}주${r && r.d >= TODAY ? `, D-${diff(r.d)}` : ""}</p>${wks(i)}`, b: `${i === no ? `${misd() + pcard()}${today()}<!--more-->` : ""}<div class="zwh"><h2>${i === no ? "이번 주" : i === no + 1 ? "다음 주" : i === no - 1 ? "지난주" : `${i + 1}주차`}</h2><span>${A_.length ? dn ? `<b>${dn}</b> / ${A_.length}` : `${A_.length}개, ${tot(i)}` : ""}</span></div><div class="zwl" id="zwl">${D.map((k) => {
      const L = day(k), d = p(k);
      return `<div class="zd ${k === TODAY ? "td" : k < TODAY ? "pa" : ""}" data-d="${k}"><div class="zdl"><b>${WD[d.getDay()]}</b><small>${k === TODAY ? "오늘" : d.getDate() + "일"}</small></div><div class="zdi">${L.length ? L.map((x) => row(x, k)).join("") : rest(k)}</div></div>`;
    }).join("")}</div>${i === no ? smiss() : `<button class="btn gh" style="margin-top:12px" ${a("pg17w", no)}>이번 주</button>`}<button class="btn gh" style="margin-top:10px" ${a("go", "prog")}>전체 보기</button>` };
  }
  A.pgset = () => sheet(`<div class="p"><h2 class="h2">바꾸기</h2><div class="zst">${[["flag", "목표", "", a("newp")], ["cal", "요일과 시간", "", a("wtu0")], ["repeat", "이번 주만", "", a("wts", wk())], ["moon", "휴식", "", a("prest")], ["x", "끝내기", "", a("poff")]].map(([c, n, s, f]) => `<button ${f}><span class="zsi">${ic(c, 22)}</span><span class="f1"><b>${n}</b>${s ? `<small>${s}</small>` : ""}</span></button>`).join("")}</div></div>`);
  {
    const o = R.train, m = Mn.train;
    R.train = (p) => {
      const h = o(p);
      if (TS.t !== "prog" || !PR.on || pover()) return h;
      const z = prog(), i = h.indexOf('<div class="yhr0">');
      return `${h.slice(0, i)}<div class="yhr0">${z.h}</div></div><div class="ypg zpg">${z.b}</div>`;
    };
    Mn.train = (v, ...x) => {
      m && m(v, ...x);
      drag(v);
    };
  }
  function drag(v) {
    const box = v.querySelector("#zwl");
    if (!box) return;
    const C = [...box.querySelectorAll(".zd")];
    box.querySelectorAll(".zgr").forEach((b) => {
      let g = null, sy = 0, to = null;
      const it = b.closest(".zi");
      b.onpointerdown = (e) => {
        sy = e.clientY;
        try {
          b.setPointerCapture(e.pointerId);
        } catch {
        }
      };
      b.onpointermove = (e) => {
        if (!e.buttons && e.pointerType === "mouse") return;
        const y = e.clientY - sy;
        if (!g) {
          if (Math.abs(y) < 7) return;
          const r = it.getBoundingClientRect(), q = $("#app").getBoundingClientRect();
          g = it.cloneNode(true);
          g.className += " zlf";
          g.style.cssText = `left:${r.left - q.left}px;top:${r.top - q.top}px;width:${r.width}px`;
          $("#app").append(g);
          it.classList.add("zgs");
          box.classList.add("zmv");
        }
        g.style.transform = `translateY(${y}px) scale(1.02)`;
        to = C.find((c) => {
          const r = c.getBoundingClientRect();
          return e.clientY >= r.top && e.clientY < r.bottom && c.dataset.d >= TODAY;
        }) || null;
        C.forEach((c) => c.classList.toggle("zov", c === to));
        const vr = v.getBoundingClientRect();
        if (e.clientY > vr.bottom - 130) v.scrollTop += 7;
        else if (e.clientY < vr.top + 90) v.scrollTop -= 7;
      };
      const end = (ok) => {
        if (!g) return;
        g.remove();
        g = null;
        it.classList.remove("zgs");
        box.classList.remove("zmv");
        C.forEach((c) => c.classList.remove("zov"));
        b._d = 1;
        setTimeout(() => b._d = 0, 60);
        const u = b.dataset.g, k = to && to.dataset.d;
        to = null;
        if (ok && k && k !== Plan.find(u)[0]) A.mv(u, k);
      };
      b.onpointerup = () => end(1);
      b.onpointercancel = () => end(0);
      b.addEventListener("click", (e) => {
        if (b._d) {
          e.stopPropagation();
          e.preventDefault();
        }
      }, true);
    });
  }
  const cnt = (L) => {
    const M = L.map(dmin), a2 = Math.min(...M), b = Math.max(...M);
    return a2 === b ? `${hm(a2)} ${L.length}번` : `${L.length}번, ${b < 100 ? a2 : hm(a2)}~${hm(b)}`;
  };
  const rkln = (i) => {
    const S_ = (j, k) => j < 0 ? [] : wkd(PR, j).flatMap(day).filter((x) => x.k === k && x.jm == null), R2 = S_(i, "run"), H = S_(i, "str"), nm = (L) => [...new Set(L.map((x) => x.n))], P = nm(S_(i - 1, "run"));
    if (!R2.length) return H.length ? `헬스 ${cnt(H)}` : "";
    return `${H.length ? "러닝 " : ""}${cnt(R2)}${H.length ? `<br>헬스 ${cnt(H)}` : ""}<br>${nm(R2).map((n) => i && !P.includes(n) ? `<em>${n}</em>` : n).join(", ")}`;
  };
  const wkln = /* @__PURE__ */ (() => {
    const S_ = (i) => i < 0 ? [] : wkd(PR, i).flatMap(day).filter((x) => x.k === "str").map((x) => ({ x, z: SET(x.id) })), sg = (L) => {
      const q = L.flatMap((x) => x.z.q), f = q.find((y) => y.k === "squat") || q[0];
      return f ? { k: f.k, v: f.v, r: Math.max(...L.map((x) => x.z.rd)) } : null;
    };
    return (i) => {
      const L = S_(i);
      if (!L.length) return "";
      const b = (on, t) => on ? `<em>${t}</em>` : t, c = cnt(L.map((x) => x.x)), s = sg(L);
      let p = null;
      for (let j = i - 1; j >= 0 && !p; j--) p = sg(S_(j));
      const sn = /* @__PURE__ */ new Set();
      for (let j = 0; j < i; j++) S_(j).forEach((x) => x.z.mv.forEach((k) => sn.add(k)));
      const nw = i ? [...new Set(L.flatMap((x) => x.z.mv))].filter((k) => !sn.has(k)).sort((x, y) => (y === "lunge") - (x === "lunge")) : [];
      return `${c}<br>${MOVES[s.k].n} ${b(p && p.k === s.k && p.v !== s.v, s.v + (MOVES[s.k].hold ? "초" : "번"))} ${b(p && p.r !== s.r, s.r + "바퀴")}${nw.length ? `, <em>${nw.length > 2 ? `${MOVES[nw[0]].n} 외 ${nw.length - 1}가지` : nw.map((k) => MOVES[k].n).join(", ")} 시작</em>` : ""}`;
    };
  })();
  {
    const o = R.prog;
    R.prog = (p) => {
      if (!PR.on || pover()) return o(p);
      const n = wkgo(PR), no = wkno();
      return `${top_("")}<div class="ypg"><h1 class="ypt">${goal(PR)}</h1><div class="zaw">${Array.from({ length: n }, (_, i) => {
        const w = big(PR)[i], A_ = wkd(PR, i).flatMap(day), M = wmu(i).map((z) => z[1]), d = A_.filter((x) => x.done).length;
        return `<button class="${i === no ? "on" : i < no ? "pa" : ""}" ${a("pg17w", i)}><i>${i < no && A_.length && d === A_.length ? ic("check", 18) : i + 1}</i><span class="f1"><b>${w.name}</b><small>${PR.aim === "str" ? wkln(i) || "쉬는 주" : !w.lv && !w.rec && !(w.fin && PR.aim !== "start") && rkln(i) ? rkln(i) : M.length ? M.map((x) => `${x.n} ${hm(dmin(x))}`).join(", ") + (A_.length > M.length ? ` <span style="white-space:nowrap">외 ${A_.length - M.length}개</span>` : "") : A_.map((x) => x.n).slice(0, 2).join(", ") || "쉬는 주"}</small></span><span class="zar"><b>${tot(i)}</b><small>${i === no ? "이번 주" : md(pd(wkd(PR, i)[0])) + "부터"}</small></span></button>`;
      }).join("")}</div></div>`;
    };
  }
  const face = () => `<button class="zfc" aria-label="사진 모델 바꾸기, 지금 ${S.who === "m" ? "남자" : "여자"}" ${a("st", "who")}><img src="face/me_${S.who || "f"}.webp" alt=""></button>`;
  A.rmn = (d) => {
    TS.m = Math.max(10, Math.min(360, TS.m + +d));
    re();
  };
  const stp = (f, d, n) => `<button class="zsb" aria-label="${n}" ${a(f, d)}>${ic(d < 0 ? "minus" : "plus", 22)}</button>`;
  runHead = function() {
    const t = TS.by === "t", s = `<div class="row sb p zhq"><h1 class="ypt">얼마나 <b>달릴까요</b></h1><div class="zsw">${[["t", "시간"], ["k", "거리"]].map(([k, n]) => `<button class="${TS.by === k ? "on" : ""}" aria-pressed="${TS.by === k}" ${a("by", k)}>${n}</button>`).join("")}</div></div>`;
    return t ? `${s}<div class="ztm">${stp("rmn", -5, "5분 줄이기")}<span id="rmv">${bigt(TS.m)}</span>${stp("rmn", 5, "5분 늘리기")}</div>${ruler("rm", 10, 360, 5, 30, rlb)}` : `${s}<div class="p zkm">${DK.map((d) => `<button class="${TS.km === d ? "on" : ""}" aria-pressed="${TS.km === d}" ${a("kmd", d)}><b>${dkn(d)}</b><small>${hm(kmt(d))}</small></button>`).join("")}</div>`;
  };
  const kinds = () => `<div class="zkd">${"eltfh".split("").map((g) => `<button class="${TS.g === g ? "on" : ""}" style="--c:${col(g)}" aria-pressed="${TS.g === g}" ${a("zg", g)}>${ic(KD[g][0], 26)}<b>${KD[g][1]}</b></button>`).join("")}</div>`;
  A.zg = (g) => {
    TS.g = TS.g === g ? "all" : g;
    re();
  };
  function reco() {
    const L = lft().filter((x) => x.k === "run" && x.id !== FREE_), hd = (d) => (Plan.d[iso(dadd(T0, d))] || []).some((x) => isHd(x) && (d > 0 || x.done)), fit = (n) => {
      const x = lib(n);
      return [x, Math.max(x.a, Math.min(x.b, TS.m))];
    };
    if (L[0]) return { x: lib(L[0].id), m: L[0].m, w: "오늘 계획에 있어요", u: L[0].u };
    if (hd(-1)) return (([x, m]) => ({ x, m, w: "어제 힘들었으니 가볍게" }))(fit(TS.m <= 30 ? "회복주" : "이지런"));
    if (hd(1)) return (([x, m]) => ({ x, m, w: "내일 힘든 훈련이 있어서 가볍게" }))(fit("이지런"));
    return (([x, m]) => ({ x, m, w: "언제 달려도 좋아요" }))(fit("이지런"));
  }
  const list0 = rlist;
  rlist = function() {
    if (TS.by === "k") return list0();
    if (TS.g !== "all") return list0();
    const r = reco(), L = LIB.filter((x) => x.a <= TS.m && x.b >= TS.m), s = (p, q) => S.favs.includes(q.n) - S.favs.includes(p.n) || isr(q, TS.m) - isr(p, TS.m) || p.s - q.s;
    return `<div class="zrc"><button class="zto" ${a("go", "run", JSON.stringify({ n: r.x.n, m: r.m }))}><span class="ztg"><i>${r.w}</i></span><b class="ztn">${r.x.n}</b><span class="zts">${plain(r.x, r.m)}</span></button>${strip(segs(r.x.n, r.m))}<div class="ztb"><span><b class="n">${hmw(r.m)}</b>${r.m < 100 ? "분" : ""}</span>${lvt(lvl(r.x, r.m))}${r.u ? `<button class="zgo" ${a("pg17go", r.u)}>${ic("play", 20, 1)}시작</button>` : `<span class="ztt">${adb("run", r.x.n, r.m)}<button class="zgo" ${a("begin", r.x.n, r.m)}>${ic("play", 20, 1)}시작</button></span>`}</div></div>` + "eltfh".split("").map((g) => {
      const q = L.filter((x) => x.g === g && x !== r.x).sort(s).slice(0, 2);
      return q.length ? `<div class="zsc"><h2>${KD[g][1]} <span>${KD[g][2]}</span></h2><button ${a("zg", g)}>더 보기</button></div>${q.map((x) => rrow(x, TS.m)).join("")}` : "";
    }).join("");
  };
  runBody = function() {
    const n = KD[TS.g] || (TS.g === "q" ? [0, "20분 안에", "짧아도 충분해요"] : 0);
    return `${TS.by === "t" ? `<div class="p">${kinds()}</div>` : ""}<div class="p">${TS.by === "t" && TS.g !== "all" ? `<div class="zsc"><h2>${!n ? "즐겨찾기" : `${n[1]} <span>${n[2]}</span>`}</h2><button ${a("zg", TS.g)}>모두 보기</button></div>` : ""}<div id="rlist">${rlist()}</div>${TS.by === "t" && TS.g === "all" ? `<div class="row zh2b" style="margin-top:22px"><button class="btn gh" ${a("rg", "q")}>${ic("bolt", 20)}20분 안에</button><button class="btn gh" ${a("rg", "fav")}>${ic("star", 20)}즐겨찾기</button></div>` : ""}</div>`;
  };
  const HGN = { rn: "추천" }, MN = (k) => [...new Set((MOVES[k].tint || []).map((t) => (RG12.find((r) => r[0] === (t === "shoulders" ? "arms" : t)) || [])[1]).filter(Boolean))].slice(0, 2).join(", ");
  A.smn = (d) => {
    XS.m = Math.max(5, Math.min(BD.mx, Math.min(XS.m, BD.mx) + +d));
    save();
    re();
  };
  strHead = function() {
    const mk = XS.v === "mk", L = mk ? HG : HG.slice(1), on = mk ? XS.g : XS.r;
    if (mk) bmk();
    const m = Math.min(XS.m, BD.mx), mix = mk && !HG.some((g) => g[0] === XS.g);
    return `<div class="row sb p zhq">${mk ? "" : `<h1 class="ypt"><b>동작</b></h1><button class="chip" ${a("xsv", "mk")}>추천</button>`}</div>${mk ? `<div class="ztm">${stp("smn", -5, "5분 줄이기")}<span id="srv">${bigt(m)}</span>${stp("smn", 5, "5분 늘리기")}</div>${ruler("sr", 5, BD.mx, 5, 10)}<i id="srq" hidden></i>` : ""}${mk ? "<!--pt-->" : ""}<div class="p zpt">${L.map(([k, n]) => `<button class="${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a(mk ? "bg" : "xr", k)}>${HGN[k] || n}</button>`).join("")}${mk ? `<button class="${mix ? "on" : ""}" aria-pressed="${mix}" ${a("hbody")}>${mix ? gname(XS.g.split("+")) : "여러 곳"}</button>` : ""}</div>`;
  };
  {
    const o = A.bput;
    A.bput = () => {
      const id = BD.id, y = tfind("str", id);
      if (!y || y.id === id) return o();
      A.tset(y.u, id, SET(id).m);
      const e = $("#bld");
      if (e) {
        e.innerHTML = bbox();
        Mv.scan(e);
      }
    };
  }
  const hlv = (x) => x.rd >= 4 || x.m >= 45 ? 3 : x.m <= 12 || x.m <= 20 && /^x\d+\.u\.first/.test(x.id) ? 1 : 2;
  bbox = () => {
    const id = bmk(), x = SET(id), w = bwhy(), y = tfind("str", id), G = XS.g.split("+"), why_ = w || (/\.u\.first/.test(id) ? GU.first[2] : XS.g === "rn" ? GP.rn[2] : G.length > 1 ? gname(G) : GP[G[0]][2]);
    return `<div class="zrc zhc"><button class="zto" aria-label="${x.n} 자세히" ${a("go", "set", JSON.stringify({ id }))}><span class="ztg"><i>${y && y.id === id ? "오늘 계획" : "추천"}</i></span><b class="ztn">${x.n}</b></button>${faces(x.q.map((z) => z.k))}<div class="ztb"><span><b class="n">${x.m}</b>분</span>${lvt(hlv(x))}<span class="ztt"><button class="zlt ${y && y.id === id ? "on" : ""}" ${a("bput")}>${y ? y.id === id ? ic("check", 18) + "담음" : "바꾸기" : "나중에"}</button><button class="zgo" ${a("bgo")}>${ic("play", 20, 1)}시작</button></span></div>${wlp(x.m)}</div>
<div class="zwh"><h2>동작 <span class="zc5">${x.q.length}가지, ${x.rd}바퀴</span></h2><button class="zmd" aria-label="사진 모델 바꾸기, 지금 ${S.who === "m" ? "남자" : "여자"}" ${a("st", "who")}>${ic("swap", 16)}사진 ${S.who === "m" ? "남자" : "여자"}</button></div><div class="zxl">${x.q.map((z, i) => {
      const o = i === BD.s;
      return `<button class="zxr ${o ? "on" : ""}" aria-expanded="${o}" ${a("bs", i)}><span class="zxp">${m3(z.k, "", { live: 1 })}</span><span class="f1"><b class="el">${MOVES[z.k].n}</b><small class="el">${MN(z.k)}</small></span><span class="nw zxn">${xval(z)}</span>${ic("down", 18)}</button>${o ? bedit(z, i) : ""}`;
    }).join("")}</div><div class="row zh2b"><button class="btn gh" ${a("badd")}>${ic("plus", 20)}추가</button><button class="btn gh" ${a("brot")}>${ic("repeat", 20)}바꾸기</button></div>`;
  };
  hrow = (id, k) => {
    const x = SET(id), u = /^x\d+u/.test(id) ? Object.values(GU).find((g) => g[4] === x.n) : 0;
    return `<div class="zrr"><button class="zib" ${a("go", "set", JSON.stringify({ id }))}><span class="zxp">${m3(k)}</span><span class="f1"><b class="dnl"><span class="el">${x.n}</span>${dtg("str", id)}</b><small class="el">${u ? u[2] : hsub(id)}</small><span class="zrm">${lvt(hlv(x))}<span class="rcd">${x.m}분</span></span></span>${chv("str", id)}</button></div>`;
  };
  const demo = (sg, c) => `<div class="zdm" id="zdm" style="--c:${c}"><div class="zdt"><p class="zds" id="zds"></p><p class="zbt">${ic("chat", 20)}<span id="zbl"></span></p></div>${strip(sg, { h: sg.some((x) => "fth".includes(x.c)) ? 84 : 82, big: 1 })}</div>`;
  let LC = 0;
  const SPD = { f: 1.3, h: 1.05, t: 1.1, l: 0.86, e: 0.86, w: 0.72, c: 0.72, x: 0.66 };
  function play(v, sg) {
    const e = v.querySelector("#zdm");
    if (!e || !sg.length) return;
    const c = null, bl = e.querySelector("#zbl"), ds = e.querySelector("#zds"), I = [...e.querySelectorAll(".zsr i")], id = ++LC, hd = sg.filter((x) => "fth".includes(x.c)).length;
    let ph = 0, la = performance.now(), i = Math.max(0, sg.findIndex((x) => !"wc".includes(x.c))), at = la, sp = SPD[sg[0].c] || 0.9;
    if (c) c._clock = () => {
      const n = performance.now();
      ph += Math.min(0.1, (n - la) / 1e3) * sp;
      la = n;
      return ph;
    };
    {
      const h = sg.findIndex((x) => "fth".includes(x.c));
      if (h >= 0) i = h;
    }
    const show = () => {
      const x = sg[i], k = sg.slice(0, i + 1).filter((q) => "fth".includes(q.c)).length;
      sp = SPD[x.c] || 0.9;
      bl.textContent = /오르/.test(x.n) && "fth".includes(x.c) ? SAY.h : SAY[x.c] || SAY.e;
      bl.classList.remove("in");
      void bl.offsetWidth;
      bl.classList.add("in");
      ds.innerHTML = `<b>${x.n}</b> ${mt(x.m)}${hd > 1 && "fth".includes(x.c) ? `<span>${k} / ${hd}</span>` : ""}`;
      I.forEach((q, j) => {
        q.classList.toggle("on", j === i);
        q.classList.toggle("pa", j < i);
      });
    };
    show();
    I.forEach((q, j) => q.onclick = () => {
      i = j;
      at = performance.now() + 2500;
      show();
    });
    if (matchMedia("(prefers-reduced-motion:reduce)").matches || sg.length < 2) return;
    const go_ = () => {
      if (id !== LC || !e.isConnected) return;
      const n = performance.now(), big2 = sg[i].m >= 20 ? 6e3 : sg[i].m > 5 ? 3e3 : 2300;
      if (n - at > big2) {
        i = (i + 1) % sg.length;
        at = n;
        show();
      }
      setTimeout(go_, 160);
    };
    go_();
  }
  const wsg = (x, m) => [...WC.w ? [{ c: "w", m: WC.wm || 5, n: "준비운동" }] : [], ...segs(x.n, m), ...WC.c ? [{ c: "c", m: WC.cm || 5, n: "마무리운동" }] : []];
  R.run = (p) => {
    const x = lib(p.n), m = p.m || x.m, sg = segs(x.n, m), w = why(x), c = col(x.g), rows = grp(sg), kz = x.km ? sg.reduce((q, s) => q + s.m * 60 / pcw(s)[0], 0) / x.km : 1, pace = (s) => mmss(pc(s.c)[0] * kz), mn = sg.reduce((q, s) => "xeltf".indexOf(s.c) > "xeltf".indexOf(q.c) ? s : q, sg[0]), lv = lvl(x, m);
    const st = (s, k) => `<div class="zsp"><i style="--c:${TC[s.c]};height:${Math.max(34, Math.min(96, 26 + s.m * 1.3)).toFixed(0)}px"></i><span class="f1"><b>${s.n}</b>${wlk(s) ? "" : `<small>1km ${pace(s)}</small>`}</span><b class="nw">${mt(s.m)}</b></div>`;
    return `<div class="zhr" style="--c:${c}"><div class="zht"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"></span><button class="ib" aria-label="즐겨찾기" aria-pressed="${S.favs.includes(x.n)}" ${a("fav", x.n)}>${ic("star", 24, S.favs.includes(x.n))}</button></div><div class="zhn"><h1>${x.n}</h1></div>${demo(wsg(x, m), c)}</div>
<div class="p zfa"><div><small>${x.km ? "거리" : "시간"}</small><b>${x.km ? `<span class="n">${x.km}</span>km` : `<span class="n" id="rmv">${m < 100 ? m : hm(m)}</span><span id="rmu">${m < 100 ? "분" : ""}</span>`}</b></div><div><small>${rows.some((r) => r.rep) ? "빠른 페이스" : "페이스"}</small><b><span class="n">${pace(mn)}</span></b></div><div><small>강도</small><b class="z${lv}">${bars(lv)}${LV[lv]}</b></div></div>
<div class="p zpk"><div class="row sb"><b>${x.km ? `<span id="rmv">${hm(m)}</span>, 1km <span id="rpk">${mmss(m * 60 / x.km)}</span>` : "시간"}</b><span id="rcm" style="color:${isr(x, m) ? "var(--ok)" : "var(--mut)"}">${x.km ? "" : `${isr(x, m) ? ic("check", 16) : ""}<b>추천 ${rtx(x)}</b>`}</span></div>${wlp()}</div>${ruler("rd", x.a, x.b, 5, x.b - x.a > 150 ? 30 : 15, rlb, x.r)}
<div class="p"><h2 class="zh2">순서</h2><div class="zss">${wrow("w", x.n)}${rows.map((r) => r.rep ? `<div class="zrp" style="--c:${TC[r.a.c]}"><em>${r.rep}번</em>${st(r.a)}${st(r.b)}</div>` : st(r)).join("")}${wrow("c", x.n)}</div>
<div class="zwy"><div><small>효과</small><b>${w[0]}</b></div><div><small>방법</small><b>${w[1]}</b></div>${w[4] ? `<div><small>언제</small><b>${w[4]}</b></div>` : ""}</div></div>${rcrs(x)}<div style="height:96px"></div><div class="fix">${rfix(p)}</div>`;
  };
  {
    const o = Mn.run;
    Mn.run = (v, p) => {
      o(v, p);
      const x = lib(p.n);
      play(v, wsg(x, p.m || x.m));
    };
  }
  calHead = function() {
    const f = TS.cm ? pd(TS.cm) : pd(TS.cd.slice(0, 8) + "01"), s = dadd(f, -dm(f.getDay())), n = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7), ym = iso(f).slice(0, 7), dn = Object.keys(Plan.d).filter((k) => k.startsWith(ym)).flatMap((k) => Plan.d[k].filter((x) => x.done)).length;
    return `<div class="row sb p zcm"><h1 class="ypt"><b>${f.getMonth() + 1}월</b>${dn ? ` <small>${dn}번</small>` : ""}</h1><span class="row" style="gap:0"><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back")}</button><button class="s14 b" style="height:44px;padding:0 10px" ${a("dayj", TODAY)}>오늘</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right")}</button></span></div><div class="cgr ycg zcg">${[...MW].map((x) => `<span class="s13 mut b">${x}</span>`).join("")}${Array.from({ length: n * 7 }, (_, i) => dadd(s, i)).map((d) => {
      const k = iso(d), L = day(k), o = d.getMonth() !== f.getMonth();
      return `<button class="dayr cdy ${k === TS.cd ? "on" : ""} ${k === TODAY ? "td" : ""}" data-day="${k}" data-o="${o ? 1 : ""}" aria-pressed="${k === TS.cd}" ${a("dayj", k)} aria-label="${md(d)}, ${L.length ? L.map((x) => x.n + (x.done ? " 했어요" : "")).join(", ") : "비어 있어요"}"><span class="yn">${d.getDate()}</span>${L.slice(0, 2).map((x) => `<i class="${x.done ? "dn" : k < TODAY ? "ms" : ""}" style="--c:${col(kx(x))}">${KD[kx(x)][1]}</i>`).join("")}${L.length > 2 ? `<u>+${L.length - 2}</u>` : ""}</button>`;
    }).join("")}</div>`;
  };
  calBody = function() {
    const k = TS.cd, d = pd(k), L = day(k), past = k < TODAY;
    return `<div class="ypg zpg">${k === TODAY ? misd() : ""}<div id="week"><div data-day="${k}"><div class="zwh"><h2>${k === TODAY ? "오늘" : md(d) + " " + WD[d.getDay()] + "요일"}</h2>${((q) => q.length ? `${dwt(L, k) ? `<small class="zwm">${dwt(L, k)}</small>` : ""}${q.some((x) => x.jm == null || x.done) ? `<span>${dtx(q)}</span>` : ""}` : "")(past ? L.filter((x) => x.done) : L)}</div>${L.map((x) => row(x, k, 0)).join("")}<button class="zad" ${a("add", k)}>${ic("plus", 20)}${past && !L.length ? "기록 추가" : "추가"}</button></div></div>${!fillr().length ? "" : `<button class="btn gh" style="margin-top:14px" ${a("fillw")}>${ic("repeat", 20)}한 주 채우기</button>`}</div>`;
  };
  {
    const b0 = band;
    band = function() {
      if (typeof pon === "function" && pon()) return b0();
      $("#band")?.remove();
    };
  }
  const chv = (k, id) => `<span class="zcv">${tfind(k, id) ? "<b>오늘</b>" : ""}${ic("right", 20)}</span>`;
  window.EZ = { chv, strip, plain, lvl, lvt, til, KD, kx, today, KD, til, bars, LV, lvn, lvt, face, row, stp, reco, strip, plain, lvl, SAY, wsg };
})();
