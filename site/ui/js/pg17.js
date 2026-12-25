(() => {
  const { sv, cc, kind, dsc, say, N0, kw, ga, gn } = G17, V = { w: null, k: TODAY, u: null };
  const wk = () => Math.max(0, Math.min(wkgo(PR) - 1, V.w ?? wkno())), day = (k) => (Plan.d[k] || []).filter((x) => !x.lost);
  const segT = () => `<div class="seg" role="tablist">${TT.map(([k, n]) => `<button role="tab" aria-selected="${TS.t === k}" class="${TS.t === k ? "on" : ""}" ${a("tt", k)}>${n}</button>`).join("")}</div>`;
  const goal = (p) => {
    if (p.kind === "str") return "헬스로 <b>힘 키우기</b>";
    if (p.aim === "start") return "<b>30분</b> 쉬지 않고";
    const d = p.dist === 21 ? "하프를" : p.dist === 42 ? "풀코스를" : p.dist + "km를", z = p.now && !p.fin;
    return z ? `${d} <b>${mst_(p.goal).replace(/(\d+)분$/, "$1분")}에</b>` : `${d} <b>완주하기</b>`;
  };
  const HT = { f: 1, h: 0.96, t: 0.74, l: 0.44, e: 0.36, w: 0.2, c: 0.2, x: 0.2 };
  function wave(x) {
    const c = cc(x), S = segs(x.id, x.m), T = S.reduce((s, q) => s + q.m, 0) || 1, H = (v) => 54 - 44 * v;
    let d = "", p = 0, y = 56;
    S.forEach((q, i) => {
      const w = q.m / T * 340, h = H(HT[q.c] ?? 0.3), r = Math.min(7, w * 0.32);
      d += i ? `C${(p + r * 0.5).toFixed(1)} ${y} ${(p + r * 0.5).toFixed(1)} ${h} ${(p + r).toFixed(1)} ${h}` : `M0 58C7 58 7 ${h} 15 ${h}`;
      const e = i === S.length - 1;
      d += `L${(p + w - (e ? 15 : 0)).toFixed(1)} ${h}`;
      p += w;
      y = h;
    });
    d += `C333 ${y} 333 58 340 58`;
    const id = "pw" + (wave.n = (wave.n || 0) + 1);
    return `<svg class="ywv" viewBox="0 0 340 62" preserveAspectRatio="none" aria-hidden="true" style="color:${c}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".36"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d}V62H0Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  const mvs = (x) => {
    const L = (x.mv || SET(x.id).mv).filter(mvk);
    return `<span class="ymv">${L.slice(0, 5).map((m) => `<i>${m3(m)}</i>`).join("")}</span>`;
  };
  const cap = (x, k) => {
    const dn = x.done, h = Math.min(142, 36 + dmin(x) * 1.02);
    return `<button class="yk ${dn ? "ydd" : k < TODAY ? "yms" : ""} ${V.u === x.u ? "yse" : ""}" data-u="${x.u}" style="--c:${cc(x)};height:${h.toFixed(0)}px" aria-label="${wdn(k)} ${x.n} ${hm(dmin(x))}${x.must ? ", 중요한 훈련" : ""}${dn ? ", 했어요" : k < TODAY ? ", 못 했어요" : ""}" ${a("pg17u", x.u)}><b>${kw(x)}</b>${dn ? ic("check", 17) : `<span>${dmin(x)}</span>`}${x.must ? "<em>중요</em>" : ""}</button>`;
  };
  function cols(i) {
    return `<div class="yw7" id="yw7">${wkd(PR, i).map((k) => {
      const d = pd(k), L = day(k);
      return `<div class="ywc ${k === V.k ? "on" : ""}" data-d="${k}"><button class="ywd ${k === TODAY ? "ytd" : ""}" aria-pressed="${k === V.k}" aria-label="${md(d)} ${WD[d.getDay()]}요일${L.length ? "" : ", 휴식"}" ${a("pg17d", k)}><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b></button><div class="ywk" ${a("pg17d", k)}>${L.map((x) => cap(x, k)).join("")}${k === V.k && k >= TODAY ? `<button class="yk yka" aria-label="${wdn(k)} 하나 더 담기" ${a("add", k)}>${ic("plus", 18)}</button>` : ""}</div></div>`;
    }).join("")}</div>`;
  }
  function line(at) {
    const n = wkgo(PR), no = wkno(), w = Math.min(8, n), z0 = Math.max(0, Math.min(n - w, at - 4));
    return `<div class="ywl" role="group" aria-label="${n}주 가운데 ${at + 1}주차">${Array.from({ length: w }, (_, j) => {
      const i = z0 + j, M = wmu(i), D = M.filter((z) => z[1].done).length, f = i < no ? D >= M.length ? 100 : D ? 50 : 12 : i === no ? Math.max(6, Math.round(wits(i).filter((z) => z[1].done).length / Math.max(1, wits(i).length) * 100)) : 0;
      return `<button class="${i === no ? "yno1" : ""} ${i === at ? "on" : ""}" aria-label="${i + 1}주차 보기" aria-pressed="${i === at}" ${a("pg17w", i)}><i><u style="width:${f}%"></u></i></button>`;
    }).join("")}</div>`;
  }
  const pick = () => {
    const L = day(V.k);
    let x = L.find((z) => z.u === V.u);
    if (!x) {
      x = L.find((z) => !z.done) || L[0];
      V.u = x ? x.u : null;
    }
    return x;
  };
  function card() {
    const k = V.k, x = pick(), d = pd(k), dn = k === TODAY ? "오늘" : k === iso(dadd(T0, 1)) ? "내일" : diff(k) > 6 || diff(k) < -6 ? md(d) : WD[d.getDay()] + "요일";
    if (!x) return `<div class="ycd yemp"><div class="ych0"><div><small>${dn}</small><h2>${k < TODAY ? "쉰 날" : "쉬는 날"}</h2></div>${k < TODAY ? "" : `<button class="ychip" ${a("add", k)}>${ic("plus", 18)}담기</button>`}</div></div>`;
    const td = k === TODAY && !x.done, late = k < TODAY && !x.done, L = day(k), can = leftd().length && (k >= TODAY || wkd(PR, wkno()).includes(k));
    let f = "";
    if (td) {
      const al = ga();
      f = `<button class="ygo1" ${a("hub")}><span>${al ? `<b>${say(N0() + al)}</b>에 ${gn() || "알려 드려요"}` : `지금 ${G17.inD() ? "시작하면" : "나가면"} <b>${say(G17.end(), 0)}</b>에 끝나요`}</span>${ic(al ? "bell" : "right", 18)}</button>`;
    }
    return `<div class="ycd" style="--c:${cc(x)}"><div class="ych0"><div><small>${dn}${x.must ? "<i>중요</i>" : ""}${x.done ? '<i class="yok">완료</i>' : late ? '<i class="ylt">놓침</i>' : ""}</small><h2>${x.n} <span>${xtx(x)}</span></h2></div>${td ? `<button class="ypy" aria-label="${x.n} 시작 화면으로" ${a("pg17go", x.u)}>${ic("play", 22, 1)}</button>` : ""}</div>
<button class="yvw" aria-label="${x.n} 자세히" ${a("item", x.u)}>${x.k === "str" ? mvs(x) : wave(x)}<span>${dsc(x)}</span></button>
${x.done ? "" : `<div class="yac">${can ? `<button ${a("pday", x.u)}>${ic("cal", 17)}날 옮기기</button>` : ""}${k > TODAY || late ? `<button ${a("mv", x.u, TODAY)}>오늘 하기</button>` : ""}<button ${a("del", x.u)}>빼기</button></div>`}${f}</div>`;
  }
  const tot = (i) => {
    const L = wkd(PR, i).flatMap(day).filter((x) => x.jm == null || x.done), n = L.reduce((s, x) => s + dmin(x), 0), h = Math.floor(n / 60), m = n % 60;
    return `${h ? h + "시간 " : ""}${m ? m + "분" : h ? "" : "0분"}`.trim();
  };
  const foot = () => `<div class="yft4">${[["prall", "list", "모든 주"], ["newp", "flag", "목표"], ["wtu0", "cal", "되는 시간"], ["prest", "moon", "쉬어 가기"], ["poff", "x", "끝내기"]].map(([f, c, n]) => `<button ${f === "prall" ? a("go", "prog") : a(f)}>${ic(c, 21)}<b>${n}</b></button>`).join("")}</div>`;
  const none = () => `<h1 class="ypt">목표만 알려 주면<br><b>한 주씩 짜 드려요</b></h1><!--b--><div class="ypn"><div class="yw7 yghst" aria-hidden="true">${[["e", 54], 0, ["f", 74], ["s", 50], 0, ["e", 52], ["l", 120]].map((q, i) => `<div class="ywc"><span class="ywd"><small>${"월화수목금토일"[i]}</small></span><div class="ywk">${q ? `<span class="yk" style="--c:var(--${q[0]});height:${q[1]}px"><b>${{ e: "편하게", f: "빠르게", s: "헬스", l: "오래" }[q[0]]}</b></span>` : ""}</div></div>`).join("")}</div><button class="btn go" ${a("newp")}>${PS.dr ? "만들던 프로그램 이어서" : "프로그램 만들기"}</button><p class="yhd2">바로 고르기</p><div class="yq3">${[[5, "처음 5km", "e"], [10, "10km 완주", "t"], [21, "하프 완주", "l"]].map(([d, t, c]) => `<button style="--c:var(--${c})" ${a("pquick", d)}><i></i><b>${t}</b></button>`).join("")}</div></div>`;
  const over = () => {
    const nx = { 5: 10, 10: 21, 21: 42 }[PR.dist], q = nx && PR.aim !== "str", N = wkgo(PR), A2 = Array.from({ length: N }, (_, i) => wkd(PR, i).flatMap(day).filter((x) => x.done)).flat();
    return `<h1 class="ypt">${ptt(PR)},<br><b>${N}주 완료</b></h1><!--b--><div class="ypn"><div class="yall">${Array.from({ length: N }, (_, i) => mini(i)).join("")}</div><p class="yov"><b>${A2.length}번, ${hm(A2.reduce((s, x) => s + dmin(x), 0))}</b></p>${q ? `<button class="btn go" ${a("pquick", nx)}>다음은 ${nx === 42 ? "풀코스" : DN[nx]}</button>` : ""}<button class="btn ${q ? "gh" : "go"}" ${a("newp")}>다른 목표 정하기</button></div>`;
  };
  const mini = (i) => `<span class="ymw">${wkd(PR, i).map((k) => `<span>${day(k).map((x) => `<i class="${x.done ? "ydd" : ""}" style="--c:${cc(x)};height:${Math.max(7, dmin(x) * 0.34).toFixed(0)}px"></i>`).join("")}</span>`).join("")}</span>`;
  function pg() {
    if (!PR.on) return none();
    if (pover()) return over();
    const i = wk(), no = wkno(), w = big(PR)[i], n = wkgo(PR), r = PR.race;
    if (!wkd(PR, i).includes(V.k)) {
      V.k = i === no ? TODAY : wkd(PR, i).find((k) => day(k).some((x) => x.must)) || wkd(PR, i)[0];
      V.u = null;
    }
    const dd = r && r.d >= TODAY ? `, 대회까지 ${diff(r.d)}일` : "";
    return `<h1 class="ypt">${goal(PR)}</h1><p class="yps">${w.rec ? w.name : `${n}주 가운데 ${i + 1}주차, ${w.name}`}${i === no ? dd : ""}</p>${line(i)}<!--b-->${i === no ? misd() + pcard() : ""}${cols(i)}${card()}<div class="ywt"><span>${i === no ? "이번 주" : i === no + 1 ? "다음 주" : `${i + 1}주차`} <b>${tot(i)}</b></span>${i < no ? `<button ${a("pg17w", no)}>이번 주로</button>` : `<span>${i === no ? "" : `<button ${a("pg17w", no)}>이번 주로</button>`}<button ${a("wts", i)}>시간 바꾸기</button></span>`}</div>${i === no ? smiss() : ""}${foot()}`;
  }
  A.pg17d = (k) => {
    if (drag.on) return;
    V.k = k;
    V.u = null;
    re();
  };
  A.pg17u = (u) => {
    if (drag.on) return;
    const f = Plan.find(u);
    if (!f) return;
    V.k = f[0];
    V.u = u;
    re();
  };
  A.pg17w = (i) => {
    V.w = +i;
    V.k = "";
    V.u = null;
    const c = cur();
    if (c.n === "prog") {
      NAV.put();
      stack.pop();
      if (!stack.length) stack.push({ n: "train", p: {} });
      tab = "train";
      TS.t = "prog";
      paint("up");
    } else re();
  };
  A.pg17go = (u) => {
    if (lft()[0] && lft()[0].u !== u) HM.move(u);
    Plan.save();
    HB.c = "day";
    A.hgo();
  };
  {
    const m0 = A.mv;
    A.mv = (u, k) => {
      V.k = k;
      V.u = u;
      V.w = null;
      const i = PR.on ? Array.from({ length: wkgo(PR) }, (_, i2) => i2).find((i2) => wkd(PR, i2).includes(k)) : null;
      if (i != null && i !== wkno()) V.w = i;
      m0(u, k);
    };
  }
  ;
  function drag(v) {
    const box = v.querySelector("#yw7");
    if (!box) return;
    const C = [...box.querySelectorAll(".ywc")];
    box.querySelectorAll(".yk[data-u]").forEach((b) => {
      if (b.classList.contains("ydd")) return;
      let g = null, sx, sy, t, to = null, r0;
      const lift = (e) => {
        drag.on = 1;
        r0 = b.getBoundingClientRect();
        const q = $("#app").getBoundingClientRect();
        g = b.cloneNode(true);
        g.removeAttribute("data-a");
        g.classList.add("ylf");
        g.style.left = r0.left - q.left + "px";
        g.style.top = r0.top - q.top + "px";
        g.style.width = r0.width + "px";
        $("#app").append(g);
        b.classList.add("ygst");
        box.classList.add("ymv1");
        C.forEach((c) => c.classList.toggle("ycan", c.dataset.d >= TODAY));
        try {
          b.setPointerCapture(e.pointerId);
        } catch {
        }
        navigator.vibrate && navigator.vibrate(10);
      };
      b.onpointerdown = (e) => {
        sx = e.clientX;
        sy = e.clientY;
        t = setTimeout(() => !g && lift(e), 240);
      };
      b.onpointermove = (e) => {
        const x = e.clientX - sx, y = e.clientY - sy;
        if (!g) {
          if (Math.abs(x) > 9 && Math.abs(x) > Math.abs(y) && e.buttons) lift(e);
          else {
            if (Math.hypot(x, y) > 9) clearTimeout(t);
            return;
          }
        }
        clearTimeout(t);
        g.style.transform = `translate(${x}px,${y}px) scale(1.06)`;
        const c = C.find((q) => {
          const r = q.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX < r.right;
        });
        to = c && c.dataset.d >= TODAY ? c : null;
        C.forEach((q) => q.classList.toggle("yto", q === to));
      };
      const end = (ok) => {
        clearTimeout(t);
        if (!g) return;
        const u = b.dataset.u, k = to && to.dataset.d, from = Plan.find(u)[0];
        g.remove();
        g = null;
        b.classList.remove("ygst");
        box.classList.remove("ymv1");
        C.forEach((q) => q.classList.remove("yto", "ycan"));
        setTimeout(() => drag.on = 0, 60);
        if (ok && k && k !== from) {
          V.k = k;
          V.u = u;
          A.mv(u, k);
        }
        to = null;
      };
      b.addEventListener("touchmove", (e) => {
        if (g) e.preventDefault();
      }, { passive: false });
      b.onpointerup = () => end(1);
      b.onpointercancel = () => end(0);
      b.oncontextmenu = (e) => e.preventDefault();
    });
  }
  {
    const o = R.train, m = Mn.train;
    R.train = (p) => {
      const h = o(p);
      if (TS.t !== "prog") return h;
      const z = pg(), i = z.indexOf("<!--b-->");
      return `<div class="hero"><div style="height:8px"></div>${segT()}<div class="yhr0">${z.slice(0, i)}</div></div><div class="ypg">${z.slice(i + 8)}</div>`;
    };
    Mn.train = (v, ...x) => {
      m && m(v, ...x);
      if (TS.t === "prog") drag(v);
    };
    const b0 = band;
    band = function() {
      if (cur().n === "train" && TS.t === "prog" && !(typeof pon === "function" && pon())) {
        $("#band")?.remove();
        return;
      }
      b0();
    };
    const tt = A.tt;
    A.tt = (k) => {
      V.w = null;
      V.k = TODAY;
      V.u = null;
      tt(k);
    };
    const tr = R.prog;
    R.prog = (p) => {
      if (!PR.on || pover()) return top_("프로그램") + `<div class="ypg">${pg()}</div>`;
      const n = wkgo(PR), no = wkno();
      return `${top_("모든 주")}<div class="ypg"><h1 class="ypt">${goal(PR)}</h1><div class="yws">${Array.from({ length: n }, (_, i) => {
        const w = big(PR)[i], L = wkd(PR, i);
        return `<button class="${i === no ? "on" : ""}" ${a("pg17w", i)}><span><b>${i + 1}주차</b><small>${i === no ? "이번 주" : md(pd(L[0]))}</small></span>${mini(i)}<span><b>${tot(i)}</b><small>${w.name}</small></span></button>`;
      }).join("")}</div></div>`;
    };
  }
  for (const f of ["tab", "lgo"]) {
    const o = A[f];
    A[f] = (...x) => {
      if (f === "lgo" || x[0] === "train") {
        V.w = null;
        V.k = TODAY;
        V.u = null;
      }
      return o(...x);
    };
  }
  window.PG17 = { V, wave, mini, goal, wk, day, tot };
})();
