(() => {
  const wd = () => !!document.querySelector("#app.wide"), $q = (s) => document.querySelector(s), { pg, hd, row, pill, av, nm, dn, tabs, big } = MO5;
  const GU = {};
  const h7 = (a2, b) => {
    let h = 2166136261;
    for (const c of a2 + "|" + b) {
      h ^= c.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  MT.n7 = 20;
  MT.dt7 = "";
  MT.cf = { k: "", p: "", o: "" };
  MT.tk7 = "my";
  MT.g7 = "";
  MT.s7 = "";
  MT.f7 = S.f7 || "rg";
  MT.mo7 = {};
  MT.nw = 0;
  S.fr7 = S.fr7 || [1, 4];
  const llc = (p) => {
    const c = COURSES.find((z) => !z.far && z.n.startsWith(p) && z.p);
    return c ? c.p[0] : null;
  };
  const f7 = (x, o) => ({ ...x, kd: "f7", o7: o });
  let er7 = 0, tm7 = 0;
  const nt7 = (n) => window.MT7D || wd() ? "" : er7 ? `<div class="c8e m7w"><b>${navigator.onLine === false ? "인터넷 연결 안 됨" : n + " 불러올 수 없어요"}</b><button class="k5go" ${a("mt7r")}>다시 시도</button></div>` : `<div class="c8e m7w"><b>${n.slice(0, -1)} 불러오는 중</b></div>`, rp7 = () => {
    if (cur().n === "meet" && !wd()) re();
  }, bad7 = () => {
    if (window.MT7D || er7) return;
    er7 = 1;
    rp7();
  };
  const ld7 = () => {
  };
  ld7();
  A.mt7r = () => {
    if (window.MT7D) return;
    ld7();
    rp7();
  };
  addEventListener("online", () => {
    if (er7) A.mt7r();
  });
  {
    const o = A.njgo;
    A.njgo = (...z) => {
      if (window.MT7D || wd() || NJ.ed != null) return o(...z);
      if (er7) A.mt7r();
      toast("정모를 불러오는 중이에요. 조금 뒤에 다시 눌러 주세요");
    };
  }
  const near = (L, ll) => {
    const o = RG7.org();
    return RG7.near(L, (x) => x.k7 = ll(x) ? RG7.dis(o, ll(x)) : 999);
  };
  let GC7 = {};
  const gds = () => {
    const o = RG7.org(), k = o.join();
    if (GC7.k !== k) GC7 = { k };
    return (x) => x.ll ? RG7.dis(o, x.ll) : GC7[x.sd + x.gu] ?? (GC7[x.sd + x.gu] = RG7.dis(o, ctr(`g:${x.sd} ${x.gu}`)));
  }, mygu = () => {
    const m = window.MX9 && M9.bs && MX9.me();
    return m && m.g || "";
  };
  const ctr = (k) => {
    const P = JM.filter((x) => x.ll && RG7.hit(x.sd, x.gu, k)), Q = P.length ? P : JM.filter((x) => x.ll && k.startsWith("g:") && x.sd === k.slice(2).split(" ")[0]);
    return Q.length ? [Q.reduce((s, x) => s + x.ll[0], 0) / Q.length, Q.reduce((s, x) => s + x.ll[1], 0) / Q.length] : RG7.org();
  };
  const kn = (n) => n >= 1e4 ? (n / 1e4).toFixed(1).replace(/\.0$/, "") + "만" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "천" : n;
  const bar = (b) => `<div class="f7b">${b}</div>`, fb = (on, t, act, l) => `<button class="f7p ${on ? "on" : ""}" ${l ? `aria-label="${l}"` : ""} ${act}><span>${t}</span>${ic("down", 15)}</button>`;
  const more = (n) => n > 0 ? `<div class="m7e" data-more></div>` : "";
  const mn = (p) => {
    const m = String(p).match(/(\d+)분/);
    return m ? +m[1] : 0;
  }, kmx = (k) => Math.max(...String(k).split(", ").map(Number));
  const DT = { "": "날짜", "0": "오늘", "1": "내일", w: "주말" }, wknd = (d) => {
    const g = dadd(T0, d).getDay();
    return (g === 0 || g === 6) && d <= 7 - T0.getDay();
  };
  const dok = (x) => {
    const v = MT.dt7;
    return v === "" || (v === "w" ? wknd(x.d) : x.d === +v);
  }, cok = (x) => {
    const { k, p } = MT.cf, m = kmx(x.km), v = mn(x.pc);
    return (!k || (k === "s" ? m <= 5 : k === "m" ? m > 5 && m <= 10 : m >= 10)) && (!p || v && (p === "5" ? v <= 5 : p === "6" ? v === 6 : v >= 7));
  };
  const pc7 = (p) => {
    const m = String(p).match(/(\d+)분(?:\s*(\d+)초)?/);
    return m ? `${N5.pf(m[1] * 60 + +(m[2] || 0))} 페이스` : esc(String(p));
  };
  const tm = (t) => {
    const [h, m] = t.split(":");
    if (N5.ph()) return ["", N5.ck(h, m)];
    return [+h < 12 ? "오전" : "오후", `${(+h + 11) % 12 + 1}:${m}`];
  };
  const full = (x) => MO5.ppl(x) >= x.mx, un7 = (t) => t.replace(/(km|페이스)$/, "<small>$1</small>"), card = (x, o = {}) => {
    const [a1, b1] = tm(x.t), me = MT.joined[x.i], f = full(x) && !me;
    return `<button class="j7c ${o.day ? "dy" : ""} ${x.d === 0 ? "d0" : x.d === 1 ? "d1" : ""} ${!me && !f && x.mx - MO5.ppl(x) < 3 ? "lo" : ""} ${o.my ? "my" : ""} ${f ? "fl" : ""}" ${a("go", "jm", JSON.stringify({ i: x.i }))}><span class="t"><small>${o.day ? `${x.d === 0 ? '<span class="nd7">오늘</span>' : x.d === 1 ? "내일" : !N5.ph() && dadd(T0, x.d).getMonth() === T0.getMonth() ? dadd(T0, x.d).getDate() + "일" : md(dadd(T0, x.d))}${a1 ? " " + a1 : ""}` : a1}</small><b>${b1.replace(/(시|분)/g, '<span class="un">$1</span>').replace("</span> ", '</span><span class="mi"></span>')}</b></span><span class="m"><b><span>${MO5.kd7(x.n)}</span></b><small>${esc(x.p)}<span class="fr">${o.gu ? `, ${o.gu === 2 ? x.sd + " " : ""}${x.gu}` : o.k && x.k7 != null && x.k7 < 900 ? `, 여기서 ${wd() ? x.k7 < 1 ? "1km 안" : Math.round(x.k7) + "km" : RG7.ft(x.k7)}` : ""}</span></small><i><em>${x.G && x.G.length > 1 ? "그룹 " + x.G.length + "개" : un7(kmx(x.km) + "km")}</em>${x.G && x.G.length > 1 ? "" : `<em>${un7(pc7(x.pc))}</em>`}<em class="s ${me ? "d3j" : ""}">${me ? ic("check", 15) + "참가" : f ? wd() ? "정원 마감" : "마감" : !wd() && x.mx - MO5.ppl(x) < 3 ? ic("ppl", 14) + (x.mx - MO5.ppl(x)) + "자리 남음" : `${ic("ppl", 14)}${MO5.ppl(x)}/${x.mx}${wd() ? "" : "명"}`}</em></i></span></button>`;
  };
  const own7 = () => window.MT7D && JM.forEach((x) => {
    if (!x.mine || x.ll && x.ll === x.at) return;
    x.ll = x.at || HERE;
    const n = JM.filter((z) => z.ll && z.sd && !z.mine).map((z) => [RG7.dis(x.ll, z.ll), z]).sort((p, q) => p[0] - q[0])[0];
    {
      const g = window.MP10 && M9.bs && M9.dd ? MP10.dg(...M9.pj(...x.ll)) : null;
      if (g) {
        x.sd = g.s9;
        x.gu = g.c || g.s9;
      } else if (n) {
        x.sd = n[1].sd;
        x.gu = n[1].gu;
      }
    }
  });
  // 날짜마다 정모 몇 개(고른 지역과 조건 그대로)
  const cnt7 = (A0, k) => {
    const F = A0.filter(cok), C = {};
    (!window.MT7D && !wd() ? [] : k === "me" ? near(F, (x) => x.ll, A0) : F.filter((x) => RG7.hit(x.sd, x.gu))).forEach((x) => C[x.d] = (C[x.d] || 0) + 1);
    return C;
  };
  const MA7 = 14, cal7 = () => {
    const c = new Date(T0.getFullYear(), T0.getMonth() + MT.m7, 1), o = Math.round((c - T0) / 864e5), n = new Date(c.getFullYear(), c.getMonth() + 1, 0).getDate(), l = dadd(T0, MA7), more7 = l.getFullYear() * 12 + l.getMonth() > c.getFullYear() * 12 + c.getMonth();
    return `<div class="j7h"><button class="ib" aria-label="이전 달" ${MT.m7 ? a("j7m", -1) : "disabled"}>${ic("back", 22)}</button><b>${c.getFullYear()}년 ${c.getMonth() + 1}월</b><button class="ib" aria-label="다음 달" ${more7 ? a("j7m", 1) : "disabled"}>${ic("right", 22)}</button></div><div class="j7g">${[..."일월화수목금토"].map((t) => `<i>${t}</i>`).join("")}${Array.from({ length: 42 }, (_, i) => i - c.getDay()).map((i) => {
      const d = o + i, q = i >= 0 && i < n && MT.c7[d];
      return i < 0 || i >= n ? "<span></span>" : `<button class="${MT.dt7 === String(d) ? "on" : ""}" aria-pressed="${MT.dt7 === String(d)}" aria-label="${dn(d)}${q ? `, 정모 ${q}개` : ""}" ${d < 0 || d > MA7 ? "disabled" : a("j7e", d)}>${i + 1}${q ? `<small>${q}개</small>` : ""}</button>`;
    }).join("")}</div>`;
  };
  A.j7m = (n) => {
    MT.m7 = Math.max(0, MT.m7 + +n);
    $q("#j7k").innerHTML = cal7();
  };
  const jm7 = () => {
    own7();
    const A0 = JM.map((x, i) => {
      x.i = i;
      return x;
    }).filter((x) => !x.off && x.d >= 0 && (MT.joined[x.i] || !bl(x.w[0] ?? -1))), my = A0.filter((x) => MT.joined[x.i]).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1)), k = RG7.w(), c = MT.cf, nc = (c.k ? 1 : 0) + (c.p ? 1 : 0), ds = (c.o || (k === "me" ? "d" : "t")) === "d";
    let F = A0.filter((x) => dok(x) && cok(x)), L = !window.MT7D && !wd() ? [] : k === "me" ? near(F, (x) => x.ll, A0) : F.filter((x) => RG7.hit(x.sd, x.gu));
    const o = k === "me" ? RG7.org() : ctr(k);
    if (ds) L.forEach((x) => x.k7 = RG7.dis(o, x.ll));
    const so = (p, q) => ds ? full(p) - full(q) || p.k7 - q.k7 : p.d - q.d || full(p) - full(q) || (p.t < q.t ? -1 : p.t > q.t ? 1 : 0);
    L = L.sort(so);
    if (N5.ph()) L = L.filter((x) => !my.includes(x));
    const all = L.length, S1 = L.slice(0, MT.n7);
    let l = -1;
    const li = S1.map((x) => {
      const h = !ds && x.d !== l ? `<h2>${dn(x.d)}</h2>` : "";
      l = x.d;
      return h + card(x, { day: ds, k: k === "me" || ds, gu: k !== "me" && !ds ? k === "all" ? 2 : k.startsWith("sd:") ? 1 : 0 : 0 });
    }).join("");
    let nr = "";
    if ((window.MT7D || wd()) && all <= MT.n7 && all < 6) {
      const s = new Set(L), N = F.filter((x) => !s.has(x)).map((x) => (x.k7 = RG7.dis(o, x.ll), x)).filter((x) => k !== "me" && x.k7 <= 90).sort((p, q) => p.k7 - q.k7).slice(0, 10);
      if (N.length) nr = `<h2>가까운 지역</h2>${N.map((x) => card(x, { day: 1, gu: 2 })).join("")}`;
    }
    const dt = MT.dt7, dl = dt === "" ? "날짜" : DT[dt] || N5.ph() ? md(dadd(T0, +dt)) : `${dadd(T0, +dt).getDate()}일 ${WD[dadd(T0, +dt).getDay()]}`, cl2 = nc ? `조건 ${nc}` : c.o ? ds ? "거리순" : "시간순" : "조건";
    return `${my.length ? `<h2 class="m7h">내 정모</h2><div class="j7m">${my.map((x) => card(x, { my: 1, day: 1 })).join("")}</div>` : ""}${bar(RG7.btn("f7p on") + fb(dt !== "", dl, a("j7d"), "날짜") + fb(nc || !!c.o, cl2, a("j7f"), "조건") + `<button class="ib j7q" aria-label="정모 검색" ${a("j7q")}>${ic("search", 22)}</button>`)}${ds && li ? '<h2 class="j7n">' + (wd() ? "가까운 순" : "거리순") + "</h2>" : ""}<div class="j7l">${li || nt7("정모를") || (dt !== "" || nc ? '<p class="m7n">조건에 맞는 정모가 없어요</p>' : my.length ? "" : e0("첫 정모", "정모 만들기", a("mkjm")))}${more(all - MT.n7)}${nr}</div>`;
  };
  A.j7d = () => {
    const B = (v, t) => pill(MT.dt7 === v, t, a("j7e", v)), s = /^\d+$/.test(MT.dt7) ? dadd(T0, +MT.dt7) : T0;
    MT.m7 = (s.getFullYear() - T0.getFullYear()) * 12 + s.getMonth() - T0.getMonth();
    MT.c7 = cnt7(JM.map((x, i) => (x.i = i, x)).filter((x) => !x.off && x.d >= 0 && (MT.joined[x.i] || !bl(x.w[0] ?? -1))), RG7.w());
    sheet(`<div class="p mo5s"><h2 class="h2">날짜</h2><div class="k5v g4">${B("", "전체")}${B("0", "오늘")}${B("1", "내일")}${B("w", "주말")}</div><div id="j7k">${cal7()}</div></div>`);
  };
  A.j7e = (v) => {
    MT.dt7 = String(v);
    MT.n7 = 20;
    cur().y5 = 0;
    closeSheet();
    re();
  };
  const cf = () => {
    const c = MT.cf, g = (t, k, L) => `<h3>${t}</h3><div class="k5v g3">${L.map(([v, n]) => pill(c[k] === v, n, a("j7s", k, v))).join("")}</div>`;
    return g("거리", "k", [["s", "5km 이하"], ["m", "5~10km"], ["l", "10km 이상"]]) + g("페이스", "p", [["5", "5분대 이하"], ["6", "6분대"], ["7", "7분대 이상"]]) + `<h3>정렬</h3><div class="k5v g2">${[["t", "시간순"], ["d", "거리순"]].map(([v, n]) => pill((c.o || (RG7.w() === "me" ? "d" : "t")) === v, n, a("j7s", "o", v))).join("")}</div>`;
  };
  A.j7f = () => sheet(`<div class="p mo5s"><h2 class="h2">조건</h2><div id="j7c">${cf()}</div><div class="m7r"><button class="k5go gh" ${a("j7x")}>초기화</button><button class="k5go" ${a("close")}>완료</button></div></div>`);
  A.j7s = (k, v) => {
    MT.cf[k] = MT.cf[k] === v && k !== "o" ? "" : v;
    MT.n7 = 20;
    cur().y5 = 0;
    $q("#j7c").innerHTML = cf();
    re();
  };
  A.j7x = () => {
    MT.cf = { k: "", p: "", o: "" };
    $q("#j7c").innerHTML = cf();
    re();
  };
  A.j7q = () => {
    sheet(`<div class="p mo5s"><h2 class="h2">정모 검색</h2><label class="t7q" style="margin:0 0 10px">${ic("search", 20)}<input id="j7i" aria-label="정모 검색" placeholder="정모 이름, 장소" maxlength="20"></label><div id="j7r" class="j7l"></div></div>`);
    const i = $q("#j7i"), o = $q("#j7r");
    i.oninput = () => {
      const q = i.value.replace(/\s/g, "");
      o.innerHTML = !q ? "" : JM.map((x, k) => (x.i = k, x)).filter((x) => !x.off && x.d >= 0 && !bl(x.w[0] ?? -1) && (x.n + x.p).replace(/\s/g, "").includes(q)).sort((p, r) => p.d - r.d || (p.t < r.t ? -1 : 1)).slice(0, 30).map((x) => card(x, { day: 1, gu: 2 })).join("") || '<p class="m7n">찾는 정모가 없어요</p>' + ((x) => x ? `<h2>가장 가까운 정모</h2>${card(x, { day: 1, gu: 2 })}` : "")(near(JM.filter((x) => !x.off && x.d >= 0 && !full(x) && !bl(x.w[0] ?? -1)), (x) => x.ll || x.at)[0]);
    };
    i.focus({ preventScroll: true });
  };
  const KD = ["동네", "대회", "크루"], KN = { "동네": "지역" }, ago = (m) => m > 1e8 ? "" : m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : m < 10080 ? Math.floor(m / 1440) + "일 전" : m < 43200 ? Math.floor(m / 10080) + "주 전" : "한 달 전";
  const T7 = () => ((window.MT7D || {}).tk || []).map((r, i) => ({ id: r[7] || "t7" + i, n: r[0], kd: r[1], sd: r[2], gu: r[3], c: r[4], m: r[5] ?? 1e9, l: r[6], gs: r.gs, ll: r.ll, sub: r.sub })), hit7 = (x) => RG7.hit(x.sd, x.gu) || !!x.gs?.some((g) => RG7.hit(x.sd, g));
  const rr7 = (x) => `<button class="t7r ${x.u ? "un" : ""}" data-lp="${x.id}" ${a("go", "room", JSON.stringify({ id: x.id }), "full")}><span class="m"><b>${esc(x.n)}<small>${x.c}</small>${x.pn ? '<svg class="pn7" viewBox="0 0 24 24" aria-label="고정"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6"/></svg>' : ""}${x.mute ? `<i class="mt" aria-label="알림 꺼짐">${ic("bell", 15)}</i>` : ""}</b><small>${esc(x.l)}</small></span><span class="r"><small>${N5.ct(x.t)}</small>${x.u ? `<em>${x.u > 99 ? "99+" : x.u}</em>` : ""}</span></button>`;
  const my7 = () => {
    TKR.forEach((x) => {
      const n = (MS[x.id] || []).length;
      if (x.n9 != null && x.n9 !== n || x.n9 == null && x.t === "방금" && !x.at9) x.at9 = Date.now();
      x.n9 = n;
    });
    const L = TKR.map((x, i) => [x, i]).sort(([p, i], [q, j]) => !!q.pn - !!p.pn || (q.at9 || 0) - (p.at9 || 0) || i - j).map((x) => x[0]);
    return L.length ? `<div class="t7l">${L.map(rr7).join("")}</div>` : '<p class="m7n">참가한 톡방이 없어요</p>';
  };
  const fd7r = (x) => {
    const inn = TKR.some((t) => t.id === x.id), fl = 0;
    return `<button class="t7r" ${inn ? a("go", "room", JSON.stringify({ id: x.id }), "full") : a("t7o", x.id)}><span class="m"><b>${esc(x.n)}</b><small>${x.sub ?? [`${x.sd} ${x.gu}`.trim(), KN[x.kd] || x.kd].filter(Boolean).join(", ")}</small></span><span class="r"><b class="${fl ? "fl" : ""}">${inn ? "참가 중" : fl ? "정원 마감" : `${x.c}<i>명</i>`}</b><small>${ago(x.m)}</small></span></button>`;
  };
  const fnd = () => {
    const k = RG7.w(), q = MT.s7.replace(/\s/g, ""), me = typeof place === "function" ? place() : "", mg = "마포구", ms = S.sd || "서울";
    let L = T7();
    if (q) L = L.filter((x) => x.n.replace(/\s/g, "").includes(q) || (x.gs || [x.gu || ""]).some((g) => `${x.sd}${g}`.includes(q)));
    else L = L.filter((x) => k === "me" || hit7(x));
    if (MT.g7) L = L.filter((x) => x.kd === MT.g7);
    const qt = (x) => x.m > 20160 ? 1 : 0;
    if (!q && k === "me") {
      const D9 = gds(), g = mygu(), w = (x) => (x.gs || [x.gu]).some((n) => `${x.sd} ${n}` === g) ? -1e4 : 0;
      L = L.sort((p, r) => w(p) - w(r) || D9(p) - D9(r) || p.m - r.m);
    } else L.sort((p, r) => p.m - r.m || (r.c - p.c));
    const n = L.length;
    let nr = "";
    if (!q && n < 4 && k !== "all" && k !== "me") {
      const s = new Set(L.map((x) => x.id)), sd = k.startsWith("sd:") ? k.slice(3) : k.startsWith("g:") ? k.slice(2).split(" ")[0] : ms, o = ctr(k), D = {}, ds = (x) => D[x.sd + x.gu] ?? (D[x.sd + x.gu] = RG7.dis(o, ctr(`g:${x.sd} ${x.gu}`)));
      const N = T7().filter((x) => !s.has(x.id) && (!MT.g7 || x.kd === MT.g7)).sort((p, r) => (r.sd === sd) - (p.sd === sd) || ds(p) - ds(r)).slice(0, 10);
      if (N.length) nr = `<h2 class="t7n">가까운 지역</h2>${N.map(fd7r).join("")}`;
    }
    if (q && !n) {
      const D9 = gds(), x = RG7.near(T7(), D9)[0];
      if (x) nr = `<h2 class="t7n">가장 가까운 톡방</h2>${fd7r(x)}`;
    }
    return (L.slice(0, MT.n7).map(fd7r).join("") || (nr && !q ? "" : q ? '<p class="m7n">찾는 톡방이 없어요</p>' : e0("첫 톡방", "톡방 만들기", a("newt")))) + more(n - MT.n7) + nr;
  };
  const tk7 = () => {
    const m = MT.tk7 === "my" && TKR.length ? "my" : "fd";
    return `<div class="t7s">${pill(m === "my", "내 톡방", a("t7m", "my"))}${pill(m === "fd", "찾기", a("t7m", "fd"))}</div>${m === "my" ? my7() : `<label class="t7q">${ic("search", 20)}<input id="t7i" aria-label="지역, 톡방 이름 검색" placeholder="지역, 톡방 이름" maxlength="16" value="${esc(MT.s7)}"></label>${bar(RG7.btn("f7p on") + `<div class="t7g">${KD.map((k) => pill(MT.g7 === k, KN[k] || k, a("t7k", k))).join("")}</div>`)}<div class="t7l" id="t7f">${nt7("톡방을") || fnd()}</div>`}`;
  };
  A.t7m = (k) => {
    MT.tk7 = k;
    MT.n7 = 20;
    cur().y5 = 0;
    re();
  };
  A.t7k = (k) => {
    MT.g7 = MT.g7 === k ? "" : k;
    MT.n7 = 20;
    const g = $q(".t7g"), x = g ? g.scrollLeft : 0;
    re();
    const h = $q(".t7g");
    if (h) h.scrollLeft = x;
  };
  A.t7o = (id) => {
    const x = T7().find((z) => z.id === id), fl = 0, w = (S.t7w || []).includes(id);
    sheet(`<div class="p mo5s"><h2 class="h2">${esc(x.n)}</h2><p class="t7p">${[`${x.sd} ${x.gu}`.trim(), KN[x.kd] || x.kd, x.c + "명"].filter(Boolean).join(", ")}</p>${x.l ? `<div class="t7v"><small>${ago(x.m)}</small><p>${esc(x.l)}</p></div>` : ""}${fl ? `<button class="k5go ${w ? "gh" : ""}" ${a("t7w", id)}>${w ? "자리 알림 취소" : "자리 알림"}</button>` : `<button class="k5go" ${a("t7j", id)}>참가</button>`}</div>`);
  };
  A.t7w = (id) => {
    const L = S.t7w = S.t7w || [], i = L.indexOf(id);
    i < 0 ? L.push(id) : L.splice(i, 1);
    save();
    closeSheet();
    toast(i < 0 ? "자리가 나면 알려 드려요" : "자리 알림을 취소했어요");
  };
  A.t7j = (id) => {
    const x = T7().find((z) => z.id === id);
    TKR.unshift({ id, n: x.n, l: x.l, t: ago(x.m), u: 0, c: x.c + 1, sd: x.sd, gu: x.gu, w: [] });
    MS[id] = [];
    closeSheet();
    MT.tk7 = "my";
    go("room", { id }, "full");
  };
  const lp = (id) => {
    const x = TKR.find((z) => z.id === id);
    if (!x) return;
    sheet(`<div class="p mo5s"><h2 class="h2">${esc(x.n)}</h2><ul class="t5l">${row(x.pn ? "고정 해제" : "고정", 0, a("t7a", id, "pn"), 0)}${row(x.mute ? "알림 켜기" : "알림 끄기", 0, a("t7a", id, "mute"), 0)}${row("나가기", 0, a("t7a", id, "x"), 0)}</ul></div>`);
  };
  A.t7a = (id, k) => {
    const i = TKR.findIndex((z) => z.id === id), x = TKR[i];
    closeSheet();
    if (k === "x") {
      TKR.splice(i, 1);
      toast("톡방에서 나갔어요", () => {
        TKR.splice(i, 0, x);
        re();
      });
    } else x[k] = !x[k];
    re();
  };
  {
    let t = 0, s = null, hit = 0;
    const end = () => {
      clearTimeout(t);
      s = null;
    };
    addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest("[data-lp],[data-lc]");
      hit = 0;
      if (!b || wd()) return;
      s = [e.clientX, e.clientY];
      t = setTimeout(() => {
        hit = 1;
        navigator.vibrate && navigator.vibrate(12);
        b.dataset.lp ? lp(b.dataset.lp) : lc(b.dataset.lc);
      }, 480);
    }, true);
    addEventListener("pointermove", (e) => {
      if (s && Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 9) end();
    }, true);
    addEventListener("pointerup", end, true);
    addEventListener("pointercancel", end, true);
    addEventListener("click", (e) => {
      if (hit) {
        hit = 0;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
    addEventListener("contextmenu", (e) => {
      const b = e.target.closest && e.target.closest("[data-lp],[data-lc]");
      if (b && !wd()) e.preventDefault();
    }, true);
  }
  const cn = (x) => ccs(x).reduce((s, c) => s + 1 + (c[2] || []).filter((r) => !bl(r[0])).length, 0), FT7 = [["fr", "친구"], ["all", "전국"], ["my", "내 글"]];
  const fkm = (x) => x.ll ? RG7.dis(RG7.org(), x.ll) : x.gu ? gds()(x) : x.sd === (S.sd || "서울") ? 50 : 999, inR = (x) => RG7.hit(x.sd, x.gu || ""), day7 = (x) => /일 전|어제/.test(x.ag) ? parseInt(x.ag) || 1 : 0;
  const bdg = (w) => w === "me" || typeof w === "number" && w < 100 && w % 3 === 1 ? "" : "";
  const dk = (p, q) => RG7.dis(p, q), mp1 = (o) => {
    const q = o.q || [];
    if (o.nc || S.fn7cut === 0) return q.length > 1;
    if (q.length < 6) return q.length > 2;
    const r = q.filter((p) => dk(p, q[0]) > 0.2 && dk(p, q.at(-1)) > 0.2);
    let a2 = 0, b = 0;
    for (let i = 1; i < q.length; i++) a2 += dk(q[i], q[i - 1]);
    for (let i = 1; i < r.length; i++) b += dk(r[i], r[i - 1]);
    return r.length > 5 && b >= a2 * 0.5;
  }, fx7 = (o) => {
    if (!o || (o.sh || "") !== "rd" || o.ok7 || mp1(o)) {
      if (o) o.ok7 = 1;
      return o;
    }
    const q = o.q || [];
    if (q.length > 5 && dk(q[0], q.at(-1)) < 0.15 && !o.my7) o.nc = 1;
    else o.sh = o.ph ? "ph" : "tb";
    o.ok7 = 1;
    return o;
  };
  const post7 = (x, i) => {
    if (x.kd !== "f7") return MO5.post5(x, i);
    if (x.w === "me") x.o7.my7 = 1;
    fx7(x.o7);
    const lk = x.lkd, c = ccs(x), f = c[0];
    return `<article class="p7"><div class="mo5k p7k"><button class="p7u" aria-label="${nm(x.w)} 보기" ${a("u7", x.w)}>${av(x.w, 40)}<span><b>${nm(x.w)}</b><small>${x.w !== "me" && x.gu ? (RG7.w() === "all" || MT.f7 !== "rg" ? x.sd + " " : "") + x.gu + '<span class="fr">, </span>' : ""}<span class="fr">${x.ag}</span></small></span></button><button class="ib" aria-label="더 보기" ${a("fmore", i)}>${ic("more", 24)}</button></div>${x.x ? `<p class="tx">${esc(x.x)}</p>` : ""}<div class="p7c" data-like="${i}">${FN7.card(x.o7)}<div class="bh">${ic("heart", 90, 1)}</div></div><div class="mo5j"><button aria-label="응원" aria-pressed="${!!lk}" class="${lk ? "on" : ""}" ${a("lk", i)}>${ic("heart", 24, lk)}${kn(x.lk + (lk ? 1 : 0))}</button><button aria-label="댓글" ${a("cm", i)}>${ic("chat", 24)}${cn(x)}</button></div>${f ? `<button class="mo5z" aria-label="댓글 보기" ${a("cm", i)}><span><b>${nm(f[0])}</b> ${esc(f[1])}</span></button>` : ""}</article>`;
  };
  const fd7 = () => {
    const t = MT.f7, L0 = FD.map((x, i) => [x, i]).filter(([x]) => !(t !== "my" && !window.MT7D && !wd()) && !bl(x.w) && (t === "my" ? x.w === "me" : t === "fr" ? S.fr7.includes(x.w) : t === "all" || x.w === "me" || RG7.w() === "me" || inR(x))), nw = t === "rg" || t === "all" ? MT.nw : 0;
    if (t === "rg" && RG7.w() === "me") {
      const D9 = new Map(L0.map((z) => [z, z[0].w === "me" ? -1 : fkm(z[0])])), N = new Set(RG7.near(L0.filter((z) => z[0].w !== "me"), (z) => D9.get(z)));
      for (let i = L0.length; i--; ) if (L0[i][0].w !== "me" && !N.has(L0[i])) L0.splice(i, 1);
      L0.sort((p, q) => day7(p[0]) - day7(q[0]) || D9.get(p) - D9.get(q));
    }
    const C = {}, L = [];
    L0.forEach(([x, i]) => {
      const k = x.w + "|" + (/전$|방금/.test(x.ag) && !/일/.test(x.ag) ? "오늘" : x.ag);
      C[k] = (C[k] || 0) + 1;
      if (C[k] <= 3 || MT.mo7[k]) L.push([x, i, k]);
      else {
        const z = L.findLast((q) => q[2] === k);
        z[3] = (z[3] || 0) + 1;
      }
    });
    let nf = t !== "my" && nt7("피드를") || "";
    if (!nf && t === "rg" && L.length < 4 && !/^(all|me)$/.test(RG7.w())) {
      const s = new Set(L.map((q) => q[1])), o = RG7.w() === "me" ? RG7.org() : ctr(RG7.w()), N = FD.map((x, i) => [x, i]).filter(([x, i]) => !s.has(i) && !bl(x.w) && x.ll).map((z) => (z[2] = RG7.dis(o, z[0].ll), z)).sort((p, r) => p[2] - r[2]).slice(0, 8);
      if (N.length) nf = `<h2 class="t7n">가까운 지역</h2>${N.map(([x, i]) => post7(x, i)).join("")}`;
    }
    const rb = `<button class="f7p rg7p ${t === "rg" ? "on" : ""}" aria-pressed="${t === "rg"}" aria-label="지역 ${RG7.nm()}" ${t === "rg" ? a("rg7") : a("f7t", "rg")}>${ic("pin", 17)}<span>${RG7.nm()}</span>${ic("down", 15)}</button>`;
    return `<div class="f7b fd">${rb}${FT7.map(([k, n]) => pill(t === k, n, a("f7t", k))).join("")}</div>${L.slice(0, Math.max(10, MT.n7 / 2)).map(([x, i, k, m]) => post7(x, i) + (m ? `<button class="p7m" ${a("f7m", k)}>${m}개 더</button>` : "")).join("") || nf || (t === "fr" ? '<p class="m7n">친구가 올린 글이 없어요</p>' : e0("첫 글", "게시", a("postk")))}${L.length ? nf : ""}${more(L.length - MT.n7 / 2)}`;
  };
  A.f7t = (k) => {
    MT.f7 = k;
    S.f7 = k;
    save();
    MT.n7 = 20;
    cur().y5 = 0;
    re();
  };
  A.f7m = (k) => {
    MT.mo7[k] = 1;
    re();
  };
  A.f7n = () => {
    const N = MT.hold || [];
    MT.hold = null;
    MT.nw = 0;
    N.forEach((x) => {
      x.ag = "방금";
      FD.unshift(x);
    });
    cur().y5 = 0;
    re();
  };
  A.u7 = (w) => {
    if (w === "me" || +w === -1) return go("me");
    w = +w;
    const P = FD.filter((x) => x.w === w), g = P.find((x) => x.gu), f = S.fr7.includes(w);
    sheet(`<div class="p mo5s u7"><div class="u7h">${av(w, 64)}<span><h2 class="h2">${nm(w)}</h2><small>${g ? g.sd + " " + g.gu : ""}</small></span><span class="f1"></span><button class="ib" aria-label="신고, 차단" ${a("u7m", w)}>${ic("more", 24)}</button></div>${P.length ? `<div class="u7g">${P.filter((x) => x.o7).slice(0, 2).map((x) => FN7.card({ ...fx7(x.o7), dt: "", on: { nm: 1 } })).join("")}</div>` : ""}<button class="k5go ${f ? "gh" : ""}" ${a("u7f", w)}>${f ? "친구 삭제" : "친구 추가"}</button></div>`);
  };
  A.u7m = (w) => {
    w = +w;
    sheet(`<div class="p mo5s"><h2 class="h2">${nm(w)}</h2><ul class="t5l">${row("신고", 0, a("rm2", "신고"), 0)}${bl(w) ? row("차단 풀기", 0, a("ubl", w), 0) : row("차단", 0, a("blk", w), 0)}</ul></div>`);
  };
  {
    const o = A.blk, u = A.ubl;
    A.blk = (i) => {
      if (wd()) return o(i);
      closeSheet();
      const B = S.blk = S.blk || [];
      if (!B.includes(+i)) B.push(+i);
      save();
      re();
      toast(`${nm(+i)} 차단`, () => A.ubl(i));
    };
  }
  A.u7f = (w) => {
    w = +w;
    const i = S.fr7.indexOf(w);
    i < 0 ? S.fr7.push(w) : S.fr7.splice(i, 1);
    save();
    closeSheet();
    toast(i < 0 ? `${nm(w)}님을 친구로 추가했어요` : "친구에서 삭제했어요");
    re();
  };
  let RP = null, OPN = {};
  const c1 = (i, c, j, r) => {
    const w = c[0], n = (r == null ? c[3] : c[2]) || 0, on = r == null ? c[4] : c[3];
    return `<div class="c7 ${r == null ? "" : "rp"}" data-lc="${i}|${j}|${r == null ? "" : r}">${av(w, r == null ? 36 : 28)}<div><b>${nm(w)}</b><p>${esc(c[1])}</p>${r == null ? `<button class="c7r" ${a("c7r", i, j)}>답글</button>` : ""}</div><button class="c7h ${on ? "on" : ""}" aria-label="댓글 좋아요" aria-pressed="${!!on}" ${a("c7h", i, j, r == null ? "" : r)}>${ic("heart", 18, on)}<i>${n + (on ? 1 : 0) || ""}</i></button></div>`;
  };
  const cl = (i) => {
    const x = FD[i];
    return x.c.map((c, j) => {
      if (bl(c[0])) return "";
      const R2 = (c[2] || []).map((r, k) => [r, k]).filter(([r]) => !bl(r[0])), o = OPN[i + "|" + j] || R2.length <= 3;
      return c1(i, c, j) + (o ? R2 : R2.slice(0, 1)).map(([r, k]) => c1(i, r, j, k)).join("") + (o ? "" : `<button class="c7m" ${a("c7o", i, j)}>답글 ${R2.length}개</button>`);
    }).join("") || '<p class="m7n">첫 댓글을 남겨 주세요</p>';
  };
  const cs = () => {
    const e = $q("#c7l");
    if (!e) return;
    e.innerHTML = cl(+e.dataset.i);
    const h = (e.closest(".sh") || document).querySelector(".h2 small");
    if (h) h.textContent = cn(FD[+e.dataset.i]);
  };
  {
    const o = A.cm;
    A.cm = (i) => {
      if (wd()) return o(i);
      RP = null;
      i = +i;
      sheet(`<div class="p mo5s cm7"><h2 class="h2">댓글 <small>${cn(FD[i])}</small></h2><div id="c7l" data-i="${i}">${cl(i)}</div></div><div class="mo5y c7y"><button class="c7t" hidden ${a("c7z")}></button><input id="ci" aria-label="댓글 쓰기" placeholder="댓글" maxlength="200"><button class="ib sd" aria-label="보내기" ${a("cs2", i)}>${ic("send", 22)}</button></div>`);
    };
  }
  {
    const o = A.cs2;
    A.cs2 = (i) => {
      if (wd()) return o(i);
      i = +i;
      const e = $q("#ci"), t = e.value.trim();
      if (!t) return e.focus();
      if (RP) {
        const c = FD[i].c[RP.j];
        (c[2] = c[2] || []).push(["me", t]);
        OPN[i + "|" + RP.j] = 1;
      } else FD[i].c.push(["me", t]);
      const r = RP;
      A.c7z();
      e.value = "";
      try {
        fsv();
      } catch {
      }
      const y = $q(".sh").scrollTop;
      re();
      cs();
      const h = $q(".sh .h2 small");
      if (h) h.textContent = cn(FD[i]);
      $q(".sh").scrollTop = r ? y : 1e6;
    };
  }
  A.c7r = (i, j) => {
    RP = { i: +i, j: +j };
    const b = $q(".c7t"), e = $q("#ci");
    b.hidden = false;
    b.innerHTML = `${nm(FD[i].c[j][0])}님에게${ic("x", 15)}`;
    e.placeholder = "답글";
    e.focus({ preventScroll: true });
  };
  A.c7z = () => {
    RP = null;
    const b = $q(".c7t");
    if (b) {
      b.hidden = true;
      $q("#ci").placeholder = "댓글";
    }
  };
  A.c7o = (i, j) => {
    OPN[i + "|" + j] = 1;
    cs();
  };
  A.c7h = (i, j, r) => {
    const c = FD[i].c[j], z = r === "" ? c : c[2][+r], k = r === "" ? 4 : 3;
    if (r === "" && !c[2]) c[2] = [];
    z[k] = z[k] ? 0 : 1;
    cs();
  };
  const lc = (s) => {
    const [i, j, r] = s.split("|"), c = FD[i].c[j], w = r === "" ? c[0] : c[2][+r][0];
    const bk = a("cm", i);
    sheet(`<div class="p mo5s"><h2 class="h2">${nm(w)}님의 댓글</h2><ul class="t5l">${w === "me" || FD[i].w === "me" ? row("삭제", 0, a("c7d", i, j, r), 0) : ""}${w === "me" ? "" : row("신고", 0, a("c7n", i, j, r), 0)}${row("닫기", 0, bk, 0)}</ul></div>`);
  };
  A.c7d = (i, j, r) => {
    const L = FD[i].c;
    r === "" ? L.splice(+j, 1) : L[j][2].splice(+r, 1);
    re();
    A.cm(i);
  };
  A.c7n = (i, j, r) => {
    const L = FD[i].c;
    r === "" || r == null ? L.splice(+j, 1) : L[j][2].splice(+r, 1);
    re();
    A.cm(i);
    toast("신고했어요");
  };
  {
    const o = R.meet;
    R.meet = (p, ...q) => {
      if (wd()) return o(p, ...q);
      if (p && p.t) {
        MT.t = p.t;
        delete p.t;
      }
      return pg("rt m7 " + MT.t, tabs(), { jm: jm7, talk: tk7, feed: fd7 }[MT.t]()) + (MT.t === "feed" ? `<button class="f7n" id="f7n" ${a("f7n")} hidden>새 글 ${MT.nw}</button>` : "");
    };
  }
  {
    const o = A.mt;
    A.mt = (...z) => {
      MT.n7 = 20;
      return o(...z);
    };
  }
  {
    const o = Mn.meet;
    let nt = 0;
    Mn.meet = (v, ...q) => {
      const r = o && o(v, ...q);
      if (wd()) return r;
      const e = v.querySelector(".mo5v");
      if (e) {
        const m = () => {
          const s = e.querySelector("[data-more]");
          if (s && s.getBoundingClientRect().top < e.getBoundingClientRect().bottom + 500) {
            MT.n7 += 20;
            cur().y5 = e.scrollTop;
            const i2 = $q("#t7f");
            if (i2 && document.activeElement === $q("#t7i")) {
              i2.innerHTML = fnd();
            } else re();
          }
        };
        e.addEventListener("scroll", m, { passive: true });
      }
      const i = v.querySelector("#t7i");
      if (i) i.oninput = () => {
        MT.s7 = i.value;
        MT.n7 = 20;
        $q("#t7f").innerHTML = nt7("톡방을") || fnd();
      };
      if (MT.t === "feed" && !MT.nw && !MT.nd && window.MT7D) {
        clearTimeout(nt);
        nt = setTimeout(() => {
          if (cur().n !== "meet" || MT.t !== "feed" || MT.nd) return;
          MT.nd = 1;
          const P = FD.filter((x) => x.kd === "f7" && x.sd === (S.sd || "서울") && /일 전|어제/.test(x.ag) && !x.my).slice(-3);
          if (P.length < 3) return;
          P.forEach((x) => FD.splice(FD.indexOf(x), 1));
          MT.hold = P;
          MT.nw = 3;
          const b = $q("#f7n");
          if (b) b.textContent = "새 글 3";
        }, 5e3);
      }
      if (e && MT.t === "feed") {
        let y = e.scrollTop;
        e.addEventListener("scroll", () => {
          const b = $q("#f7n"), n = e.scrollTop, d = n - y;
          if (!b || Math.abs(d) < 6) return;
          y = n;
          b.hidden = !(MT.nw && d < 0);
        }, { passive: true });
      }
      return r;
    };
  }
  {
    const o = A.mt;
    A.mt = (k, ...z) => {
      if (!wd() && k === "feed" && MT.t === "feed" && MT.nw) return A.f7n();
      return o(k, ...z);
    };
  }
  let RQ = null;
  const unr = {};
  const men = (t) => esc(t).replace(/@([가-힣A-Za-z0-9]{2,10})/g, '<b class="r7at">@$1</b>');
  {
    const o = A.go;
    A.go = (...z) => {
      if (z[0] === "room") {
        try {
          const p = typeof z[1] === "string" ? JSON.parse(z[1]) : z[1], x = TKR.find((t) => t.id === p.id);
          if (x && x.u && (MS[x.id] || []).length > x.u) unr[x.id] = x.u;
        } catch {
        }
      }
      return o(...z);
    };
  }
  {
    const o = R.room;
    R.room = (p, c) => {
      let h = o(p, c);
      if (wd()) return h;
      const x = TKR.find((z) => z.id === p.id) || TKR[0], L = MS[x.id] || [], no = x.no === void 0 ? x.no = "" : x.no;
      h = h.replace(/<p data-mm="(\d+)">([\s\S]*?)<\/p>/g, (m, i, t) => {
        const r = L[i] && L[i][4], at = men(L[i][1]);
        return `${r ? `<span class="r7q"><b>${nm(r[0])}</b> ${esc(r[1]).slice(0, 40)}</span>` : ""}<p data-mm="${i}">${at}</p>`;
      });
      if (no) h = h.replace('<div id="ms">', `<button class="r7no" ${a("r7no")}><b>공지</b><span>${esc(no)}</span></button><div id="ms">`);
      h = h.replace('<div class="mo5y">', `<button class="r7nw" id="r7nw" hidden ${a("r7nw")}></button><div class="mo5y ${RQ && RQ.id === x.id ? "rq" : ""}">${RQ && RQ.id === x.id ? `<span class="r7rq"><span><b>${nm(RQ.w)}</b> ${esc(RQ.t)}</span><button class="ib" aria-label="답장 취소" ${a("r7rx")}>${ic("x", 18)}</button></span>` : ""}`);
      return h;
    };
  }
  {
    const o = Mn.room;
    Mn.room = (v, p, ...q) => {
      o && o(v, p, ...q);
      if (wd()) return;
      const id = p.id, n = unr[id], m = $q("#ms"), b = $q("#r7nw");
      if (!m || !b) return;
      const go2 = () => {
        const E = m.querySelectorAll(".mo5e,.mo5q"), t = E[E.length - (unr[id] || 0)];
        b.hidden = true;
        return t;
      };
      if (n && m.scrollHeight > m.clientHeight + 60) {
        const E = m.querySelectorAll(".mo5e,.mo5q"), t = E[Math.max(0, E.length - n)];
        if (t) {
          m.scrollTop = Math.max(0, t.offsetTop - m.offsetTop - 90);
          b.innerHTML = `새 메시지 ${n}${ic("down", 15)}`;
          b.hidden = m.scrollTop + m.clientHeight > m.scrollHeight - 40;
          if (!b.hidden) m.dataset.nw = 1;
        }
      }
      delete unr[id];
      m.addEventListener("scroll", () => {
        if (m.scrollTop + m.clientHeight > m.scrollHeight - 40) b.hidden = true;
      }, { passive: true });
    };
  }
  A.r7nw = () => {
    const m = $q("#ms");
    m.scrollTo({ top: 1e6, behavior: "smooth" });
    $q("#r7nw").hidden = true;
  };
  A.r7no = () => {
    const x = TKR.find((z) => z.id === cur().p.id);
    sheet(`<div class="p mo5s"><h2 class="h2">공지</h2><p class="t7p">${esc(x.no)}</p><button class="k5go gh" ${a("close")}>닫기</button></div>`);
  };
  A.r7rp = () => {
    const id = cur().p.id, m = (MS[id] || [])[+window.MM7];
    closeSheet();
    if (!m) return;
    RQ = { id, w: m[0], t: m[1] };
    re();
    $q("#mi").focus();
  };
  A.r7rx = () => {
    const v = $q("#mi").value;
    RQ = null;
    re();
    $q("#mi").value = v;
  };
  {
    const o = A.snd;
    A.snd = (id, ...z) => {
      const n = (MS[id] || []).length, q = RQ && RQ.id === id ? RQ : null;
      if (q && $q("#mi").value.trim()) RQ = null;
      const r = o(id, ...z);
      const m = (MS[id] || [])[n];
      if (q && m && m[0] === "me") {
        m[4] = [q.w, q.t];
        re();
        const i = $q("#mi");
        i && i.focus();
      }
      return r;
    };
  }
  const nx7 = () => {
    const nx = cur().p && cur().p.wc === "w" && WS.next;
    if (!nx || nx.str) return rw8();
    const u = nx.q ?? nx.u, x = u != null ? (Plan.find(u) || [])[2] : null, t = { ...nx, n: nx.n || x && x.id, m: nx.m || x && x.m, rt: null }, o = Run.o;
    if (x) {
      t.u = u;
      if (!t.g && x.fg) t.g = x.fg;
    }
    Run.o = t;
    try {
      return rw8();
    } finally {
      Run.o = o;
    }
  };
  A.wm7 = () => {
    if (!wd() && window.RT8 && window.MP10) {
      const [c2, r2] = nx7(), p = RT8.at(c2, r2, 0), e2 = document.createElement("div");
      e2.className = "wm7";
      e2.innerHTML = `<div class="wm7m"><canvas class="wm7v"></canvas></div><span class="ztg9 wm7t"><button data-x>운동</button><button class="on">지도</button></span><i class="wm7d" aria-label="내 위치"></i><span class="wm7n"></span>`;
      e2.querySelector("[data-x]").onclick = () => e2.remove();
      ($q("#view .pl9") || $q("#app")).append(e2);
      const v = e2.querySelector("canvas"), W = e2.clientWidth, H = e2.clientHeight;
      v.style.cssText = `display:block;width:${W}px;height:${H}px`;
      const [x, y] = M9.pj(p[0], p[1]), V = { x, y, z: 15.2, w: W, h: H }, n = e2.querySelector(".wm7n"), f = (k) => {
        if (!e2.isConnected) return;
        M9.draw(v, V, { P: RC5.pal(), box: [[W / 2 - 20, H / 2 - 20, W / 2 + 20, H / 2 + 20], [0, 0, W, 70]] });
        if (k && M9.need(V)) setTimeout(() => f(k - 1), 150);
      };
      n.textContent = "내 위치";
      Promise.all([M9.load(), M9.dongs()]).then(() => f(24));
      M9.courses().then(() => f(4));
      return;
    }
    const N = window.RT8 && !wd(), R9 = N ? nx7() : null, c = N ? R9[0] : COURSES.find((z) => z.i === (Run.o && COURSES[Run.o.crs] || {}).i) || NOCRS(), e = document.createElement("div");
    e.className = "wm7";
    e.innerHTML = `<div class="wm7m">${cmap(N ? { ...c, p: RT8.to(c, R9[1], 999) } : c, innerWidth, innerHeight, void 0, 7)}</div><span class="ztg9 wm7t"><button data-x>운동</button><button class="on">지도</button></span><i class="wm7d" aria-label="내 위치"></i><span class="wm7n">${esc(c.n)}</span>`;
    e.querySelector("[data-x]").onclick = () => e.remove();
    ($q("#view .pl9") || $q("#app")).append(e);
    const g = [...e.querySelectorAll(".wm7m circle")].at(-1), d = e.querySelector(".wm7d"), r = g && g.getBoundingClientRect(), q = e.getBoundingClientRect();
    if (r && r.width) {
      d.style.left = r.left + r.width / 2 - q.left + "px";
      d.style.top = r.top + r.height / 2 - q.top + "px";
    }
  };
  {
    const o = R.player;
    R.player = (p, ...q) => {
      const h = o(p, ...q);
      return wd() || !p.wc ? h : h.replace('<span class="f1"></span>', `<span class="f1"></span><button class="ib q61mp" aria-label="지도" ${a("wm7")}>${ic("w3map", 24)}</button>`);
    };
  }
  window.MT7 = { jm7, tk7, fd7, near, card, post7, cn };
})();
