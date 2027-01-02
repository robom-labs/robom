(() => {
  const PK = [[42, "mt_near", 0.68, 0.22, 640, 0.83, 0.02], [21, "pk21", 0.507, 0.283, 430, 0.63, 0.44], [10, "pk10", 0.499, 0.331, 360, 0.4, 0.7], [5, "pk5", 0.496, 0.393, 330, 0.15, 0.88]];
  const NM = { 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }, KM = { 5: "5km", 10: "10km", 21: "21.0975km", 42: "42.195km" };
  const AIM = { go: "입문", fin: "완주", time: "기록 단축", race: "대회" }, SAY = { go: "30분을 쉬지 않고", fin: "걷지 않고 끝까지", time: "지금보다 빠르게", race: "대회 날에 맞춰" };
  const P = () => K9.M.p, cx = "106px", at = (y) => `calc(118px + ${y} * (100% - var(--dn) - 150px))`;
  const scene = (p) => `<div class="k5s" aria-hidden="true"><i class="k5st"></i><i class="k5su"></i>${PK.map(([d, g, sx, sy, w, x, y]) => `<img class="k5m ${p.dist === d ? "on" : ""}" data-d="${d}" src="img/${g}.webp" alt="" draggable="false" style="width:${w}px;left:calc(${x * 100}% - ${sx * w}px);top:calc(118px + ${y} * (100% - var(--dn) - 150px) - ${sy * w}px)">`).join("")}<i class="k5c a"></i><i class="k5c b"></i><i class="k5g"></i></div>`;
  const pins = (p) => PK.map(([d, , , , , x, y]) => `<button class="k5p ${p.dist === d ? "on" : ""}" aria-label="${NM[d]}" aria-pressed="${p.dist === d}" ${a("k5d", d)} style="left:${x * 100}%;top:${at(y)}"><b>${NM[d]}</b><i></i></button>`).join("");
  const fix = (p) => {
    const L = p.dist === 5 ? ["go", "fin", "time", "race"] : ["fin", "time", "race"];
    if (!L.includes(p.aim)) A.aim9(L[0]);
    return L;
  };
  A.k5d = (d) => {
    const p = P(), aim = p.aim;
    d = +d;
    if (aim === "go" && d !== 5) p.aim = "fin";
    p.race = null;
    A.dist9(d);
    if (d === 5 && !(S.me9 || {}).now && aim !== "time" && aim !== "race") A.aim9("go");
    re();
  };
  A.k5a = (k) => {
    const p = P(), d = p.dist;
    A.aim9(k);
    if (k !== "go") {
      p.dist = d;
      if (p.kn) A.dist9(d);
    }
    re();
  };
  A.k5n = () => {
    const p = P();
    if (p.aim === "race") {
      K9.M.q = 0;
      K9.M.rl = 1;
      if (cur().n !== "new9") go("new9");
      else re();
      return;
    }
    const v = document.querySelector(".k5");
    v && v.classList.add("go");
    const f = () => {
      K9.M.q = 0;
      if (cur().n !== "new9") go("new9");
      A.qn9();
    };
    matchMedia("(prefers-reduced-motion:reduce)").matches ? f() : setTimeout(f, 420);
  };
  const goal = (home) => {
    const p = P(), L = fix(p);
    return `<section class="k5 ${home ? "hm" : ""}">${scene(p)}${home ? T9.tabs("prog") : `<div class="k5t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div>`}${pins(p)}<div class="k5h"><h1>${NM[p.dist]}</h1><p>${SAY[p.aim]}</p></div><div class="k5b"><div class="k5a" role="tablist">${L.map((k) => `<button role="tab" aria-selected="${p.aim === k}" class="${p.aim === k ? "on" : ""}" ${a("k5a", k)}>${AIM[k]}</button>`).join("")}</div><button class="k5go" ${a("k5n")}>${p.aim === "race" ? "대회 선택" : "시작하기"}</button>${home ? `<button class="k5l" ${a("my9")}>직접 짜기</button>` : ""}</div></section>`;
  };
  /** 달린 거리: 1km 아래는 소수 한 자리(0.4), 그 위는 반올림. */
  const r1 = (v) => v > 0 && v < 0.95 ? Math.round(v * 10) / 10 : Math.round(v);
  window.PG5 = { r1, goal, home: () => {
    if (!K9.M.p || K9.M.q) K9.fresh();
    if (!K9.M.p.aim) {
      K9.M.p.dist = 10;
      A_aim("time");
    }
    return goal(true);
  } };
  const A_aim = (k) => {
    const p = P();
    p.aim = k;
    if (!p.now) {
      p.aim = "fin";
    }
  };
  const h = () => K9.h, DS = () => P9.DS, WD = "월화수목금토일";
  let op = "rec";
  const bk = (q, p) => `<div class="k5s bl" aria-hidden="true" style="--vh:${(document.querySelector("#view") || {}).clientHeight || 640}px"><i class="k5st"></i><i class="k5su"></i>${!document.querySelector("#app.wide") ? '<img class="k5m on mt1" src="img/mt_near.webp" alt="">' : ((m) => `<img class="k5m on" src="img/${m[1]}.webp" alt="" style="width:${m[4] * 1.35}px;left:calc(66% - ${m[2] * m[4] * 1.35}px);top:calc(150px - ${m[3] * m[4] * 1.35}px)">`)(PK.find((x) => x[0] === p.dist) || PK[1])}<i class="k5g"></i></div><i class="k5top" aria-hidden="true"></i>`;
  const top5 = (q) => `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="k5pr" aria-label="${q}단계, 전체 3단계">${[1, 2, 3].map((i) => `<i class="${i <= q ? "on" : ""}"></i>`).join("")}</span></div>`;
  const row = (k, n, v, body) => `<div class="k5r ${op === k ? "op" : ""}"><button class="k5rh" aria-expanded="${op === k}" ${a("k5o", k)}><span>${n}</span><b ${k === "rec" ? 'id="nw9v"' : ""}>${v}</b></button>${op === k ? `<div class="k5rb">${body}</div>` : ""}</div>`;
  const tb5 = (L, v, f) => `<div class="k5v">${L.map(([k, n]) => `<button class="${v === k ? "on" : ""}" aria-pressed="${v === k}" ${a(f, k)}>${n}</button>`).join("")}</div>`;
  A.k5o = (k) => {
    op = k;
    re();
  };
  const clk = (s) => P9.hms(s);
  const wkG = (p) => {
    let m = 0;
    for (const k in Plan.d) if (k <= TODAY && k >= T9.kn(TODAY, -28)) Plan.d[k].forEach((x) => {
      if (x.k === "run" && x.done) m += x.did || x.m;
    });
    const v = p.now ? P9.v0(P9.DM[p.dist], p.now) : 0;
    if (!v) return 0;
    const km = m ? m / 4 / 6.2 : 0, q = km || (v >= 50 ? 50 : v >= 44 ? 40 : v >= 39 ? 30 : 20);
    return [10, 20, 30, 50, 70].reduce((a2, x) => x <= q + 2 ? x : a2, 10);
  };
  const auto = (p) => {
    if (p.nu) return;
    p.wk = wkG(p);
    p.n = K9.h.rcn(p);
    p.days = null;
    p.weeks = p.weeks || 0;
  };
  A.k5n1 = () => {
    const p = P();
    auto(p);
    A.qn9();
  };
  const S1 = (p) => {
    const H = h(), go_ = p.aim === "go", rec = p.now && p.kn && !go_;
    if (rec && !p.rd) H.setN(p);
    const R2 = H.RG[p.rd || p.dist];
    return `<div class="k5h"><h1 class="tn" id="nw9v">${rec ? clk(p.rn) : p.can <= 1 ? "처음" : p.can + "분"}</h1><p>${rec ? "지금 " + NM[p.rd] + " 기록" : "지금 쉬지 않고 뛰는 시간"}</p></div><div class="k5q lo">${rec ? `<div class="k5sl"><button class="ib" aria-label="빠르게" ${a("nws9", -R2[2])}>${ic("minus", 22)}</button><input type="range" min="${R2[0]}" max="${R2[1]}" step="${R2[2]}" value="${p.rn}" aria-label="지금 기록" oninput="PG5.now(+this.value)" onchange="K9.end()"><button class="ib" aria-label="느리게" ${a("nws9", R2[2])}>${ic("plus", 22)}</button></div>${tb5([5, 10, 21, 42].map((d) => [d, NM[d]]), p.rd, "rd9")}<button class="k5x" ${a("unk9")}>기록이 없어요</button>` : `${tb5([[1, "처음"], [10, "10분"], [20, "20분"], [30, "30분"], [60, "60분"]], p.can, "can9")}${go_ ? "" : `<button class="k5x" ${a("unk9")}>기록이 있어요</button>`}`}</div><div class="k5b"><button class="k5go" ${a("k5n1")}>다음</button></div>`;
  };
  const mx = (p, ln) => {
    const e = P9.est(p), L = P9.split(p);
    return ln === 2 ? `${p.weeks}주에는 <b>${clk(e.hi)}</b>까지예요` : `${p.weeks}주 최대 <b>${clk(e.hi)}</b>`;
  };
  const S2 = (p0) => {
    const H = h(), p = H.real(p0), W = P9.weeks(p), d0 = W.no ? H.alt0(p) : 0, L = P9.wksOf(p), time = H.isT(p), ln = time ? P9.lane(p) : 0, [lo, hi, st] = H.RG[p.dist], gmin = Math.max(lo, Math.round(p.now * 0.7 / st) * st);
    if (W.no && d0) return `${bk(2, p)}<div class="k5h"><h1>${d0 > 0 ? NM[d0] : "입문"}부터</h1><p>${NM[p.dist]} 전에 먼저 넘을 산</p></div><div class="k5b"><button class="k5go" ${d0 > 0 ? a("fd90", d0) : a("go99")}>${d0 > 0 ? NM[d0] : "입문"} 시작</button></div>`;
    return `<i class="k5st k5ab"></i><div class="k5w"><div id="gr9">${H.graph(p)}</div></div><i class="k5g k5ab"></i><div class="k5q lo">${time ? `<div class="k5gl"><span>목표</span><b id="gl9v">${clk(p.goal)}</b><em id="ln9v" class="l${ln}">${["무난", "도전", "무리"][ln]}</em></div><div class="k5sl gl"><button class="ib" aria-label="느리게" ${a("gls9", st)}>${ic("minus", 22)}</button><input type="range" style="direction:rtl;${H.lane(p, gmin)}" min="${gmin}" max="${p.now - st}" step="${st}" value="${p.goal}" aria-label="목표 기록" oninput="PG5.goalv(+this.value)" onchange="K9.end()"><button class="ib" aria-label="빠르게" ${a("gls9", -st)}>${ic("plus", 22)}</button></div>` : ""}${p.race ? `<p class="k5rc"><b>${p.race.n}</b>${p.weeks}주</p>` : `<div class="k5v wks">${L.map((w) => `<button class="${p.weeks === w ? "on" : ""} ${P9.okW(p, w) ? "no" : ""}" aria-pressed="${p.weeks === w}" ${a("w9", w)}>${w}주</button>`).join("")}</div>`}${time && !W.no ? `<p class="k5mx" id="k5mx">${mx(p, ln)}</p>` : ""}${W.no ? `<p class="k5no">${ic("alert", 18)}${W.no}</p>` : ""}</div><div class="k5b">${d0 ? `<button class="k5go" ${d0 > 0 ? a("fd90", d0) : a("go99")}>${d0 > 0 ? NM[d0] + " 먼저" : "입문부터"}</button>` : time && ln === 2 && !W.no ? `<button class="k5go" ${a("sp9")}>${H.sp1(p) ? H.sp1(p) + "주로 늘리기" : "나눠서 가기"}</button>` : `<button class="k5go" ${W.no ? "disabled" : ""} ${a("qn9")}>다음</button>`}</div>`;
  };
  window.PG5.now = (v) => {
    K9.now(v);
    const e = document.querySelector("#nw9v");
    e && (e.textContent = clk(v));
  };
  window.PG5.goalv = (v) => {
    K9.goal(v);
    const e = document.querySelector("#gl9v"), q = document.querySelector("#ln9v");
    e && (e.textContent = clk(v));
    if (q) {
      const l = P9.lane(h().real(P()));
      q.className = "l" + l;
      q.textContent = ["무난", "도전", "무리"][l];
      const x = document.querySelector("#k5mx");
      if (x) x.innerHTML = mx(h().real(P()), l);
    }
  };
  const S3 = (p0) => {
    const H = h(), p = H.real(p0), o = T9.on9();
    if (p0.st == null) p0.st = o ? 2 : 0;
    const nov = P9.novice(p), BT = o ? H.both(p0, nov) : "", W = P9.weeks({ ...p, n: p.days.length }), SW = !W.W || !p.days.length ? [] : H.simW(), s = H.st0(p0), R2 = SW[0] ? SW[0].R : [];
    return `<div class="k5h k5h3"><h1>주 ${p.days.length}회</h1><p>${p.weeks}주, ${NM[p.dist]} ${p.aim === "go" ? "입문" : H.isT(p) ? clk(p.goal) : "완주"}</p></div><div class="k5q lo d3"><div class="k5d7">${[...WD].map((x, d) => `<button class="${p.days.includes(d) ? "on" : ""} ${p.long[0] === d && !nov ? "k5lg" : ""}" aria-pressed="${p.days.includes(d)}" ${a("kd9", d)}><b>${x}</b></button>`).join("")}</div>${nov ? "" : `<div class="k5ln"><span>롱런</span>${tb5(p.days.map((d) => [d, WD[d]]), p.long[0], "k5g")}</div>`}${o ? `<div class="k5bt">${BT}</div>` : p.race ? "" : `<div class="k5ln"><span>시작</span>${tb5([[0, "월요일부터"], [1, "오늘부터"]], p0.st, "ks9")}</div>`}<ul class="k5wk">${R2.slice(0, 4).map((x) => `<li><b>${WD[T9.dw(x.day)]}</b><span>${x.k === "str" ? T9.nm9(x) : TERM(x)}</span><em>${x.m}분</em></li>`).join("")}</ul></div><div class="k5b"><button class="k5go" ${p.days.length > 1 && !W.no ? "" : "disabled"} ${a("mk99")}>${T9.dfull(s)} 시작</button></div>`;
  };
  A.k5g = (d) => {
    const p = P();
    p.lu = 1;
    p.long = [+d];
    K9.end();
  };
  const GL7 = window.GL7 = (x) => x.lg && x.i && { 1: "끝만 대회 페이스", 2: "점점 빠르게", 3: "대회 페이스 3회" }[x.i & 15] || (x.g === "w" && x.run >= 30 ? "편하게" : "") || (x.g === "w" && !document.querySelector("#app.wide") && window.WK7 && T9.on9() && T9.on9().p.nv ? WK7.stg(x.run || T9.on9().p.run) : "") || { w: "번갈아 반복", e: "편하게", l: "길게", t: "숨차게", f: "빠르게 반복", h: "오르막 반복", r: "대회 페이스", z: "기록 측정" }[x.g] || "";
  const TERM = window.TERM9 = (x) => x.i && x.i.v && !WB5() && { e0: "회복런", t7: "파틀렉", e2: "스트라이드" }[x.i.v] ? { e0: "회복런", t7: "파틀렉", e2: "스트라이드" }[x.i.v] : x.g === "w" && x.run >= 30 ? "이지런" : { w: "달리기와 걷기", e: "이지런", l: "롱런", t: "템포런", f: "인터벌", h: "힐", r: "레이스페이스", z: "타임 트라이얼", y: "완주" }[x.g] || T9.nm9(x);
  window.PG5.step = (q, p) => isL(p) ? [0, L2, LK2, L3][q](p) : `<section class="k5 st5 q${q}">${q === 2 ? "" : bk(q, p)}${top5(q)}${[0, S1, S2, S3][q](p)}</section>`;
  const KQ = (x) => KEY(x) && !x.done ? `<i class="pkk ${x.lg ? "lg" : ""}" role="img" aria-label="이번 주 핵심"></i>` : "";
  const oldwk = R.wk9, wd1 = (k) => WD[T9.dw(k)], KEY = (x) => x.k === "run" && T9.hot(x) && x.g !== "y";
  const cmp5 = (x) => {
    const s = T9.sg9(x);
    if (!WB5() && x.lg && x.i && s && s.L && (s.rep || s.L.length >= 2)) {
      const z2 = s.end && s.end[s.end.length - 1];
      return s.rep ? [Math.round(s.L[0].m), `${Math.round(s.pair[0].m)}분 ${s.rep}회`, z2 ? Math.round(z2.m) : "", "대회 페이스"] : [Math.round(s.L[0].m), Math.round(s.L.slice(1).reduce((t, q2) => t + q2.m, 0)) + "분", "", (x.i & 15) === 2 ? T9.me9().dist < 21 ? "템포런 페이스" : "빠르게" : "대회 페이스"];
    }
    if (s && s.L && !s.rep && s.L.length === 3 && "tr".includes(x.g)) return [Math.round(s.L[0].m), Math.round(s.L[1].m) + "분", Math.round(s.L[2].m)];
    if (!s || !s.L || s.L.length < 2 || !s.rep) return null;
    const L = s.L, a2 = L[0], z = L[L.length - 1], ez = (q2) => q2 && (q2.n === "e" || q2.n === "walk" || q2.h === 1 || q2.h === 0);
    let q = x.g === "w" && s.pair ? `${Math.round(s.pair[0].m * 10) / 10}분 ${s.rep}회` : T9.key9(x).split(",")[0];
    return [Math.round(a2.m), q, Math.round(z.m)];
  };
  const sp5 = (pr, x) => {
    if (!pr || !pr.lv || pr.p.nv || x.done || x.g !== "e" || x.lg || x.h2 || x.ev || x.src !== "p9") return null;
    const K = Math.round(kmr(pr.p, x)), f_ = !WB5() && K >= 20 ? T9.F9(x.u) : null, l_ = f_ ? T9.ks7(pr, Math.floor((pd(f_[0]) - pd(T9.w0(pr)) + 36e5) / 6048e5)).flatMap((k) => Plan.d[k] || []).find((y) => y.k === "run" && y.lg && !y.sk) : null, ov = !!l_ && K > Math.round(kmr(pr.p, l_));
    if (!WB5()) {
      if (K <= 25) return null;
      return [Math.ceil(K * 0.6), K - Math.ceil(K * 0.6)];
    }
    if (!ov && !(x.m > (pr.p.km >= 120 ? 100 : 150))) return null;
    if (ov) return [Math.ceil(K * 0.6), K - Math.ceil(K * 0.6)];
    const z = Math.min(K - 2, Math.max(Math.ceil(K * 0.5), Math.min(K, Math.floor((pr.p.km >= 120 ? 95 : 150) / x.m * K) - (K > 24 ? 2 : 0))));
    return K - z < 5 ? [Math.max(Math.ceil(K / 2), K - 5), Math.min(Math.floor(K / 2), 5)] : [z, K - z];
  };
  const row5 = (pr, z) => {
    const { k, x } = z, U = T9.U, o = U.o === x.u, past = k < TODAY, pk = x.done || x.sk, can = !past && !pk && !x.race && !x.mid && x.jm == null, ks = T9.ks7(pr, T9.W9.i), c = o && cmp5(x), b = x.was || x.m, ms = pr.lv && x.g !== "w" ? ((L) => {
      const i = L.indexOf(x.m);
      return L.length <= 7 ? L : [...L.slice(0, 3), ...L.slice(Math.max(3, Math.min(L.length - 4, i - 1))).slice(0, 4)];
    })([...new Set((b > 75 ? [45, 60, 75, 90, b, x.m, b + 10, b + 20] : [30, 40, 50, 60, b, x.m, b + 10, b + 20]).concat(b > 80 ? [Math.round((b - 20) / 10) * 10] : []))].filter((m) => m >= 20 && m <= 230).sort((p, q) => p - q)) : ((q) => [...new Set((b % 10 ? [q - 10, q, q + 10, q + 20] : [q - 20, q - 10, q, q + 10, q + 20]).concat(b, x.m))])(Math.floor(b / 10) * 10).filter((m) => m >= 20 && m <= 300).sort((p, q) => p - q);
    return `<li data-k="${k}" data-u="${x.u}" ${can ? 'data-dg="1"' : ""} class="pk5i ${past && !pk ? "ps" : ""} ${o ? "op" : ""} ${x.done ? "dn" : past ? "ms" : ""} ${k === TODAY ? "pktd" : ""} ${x.ev ? "ev8" : ""}"><button class="pk5h" aria-expanded="${o}" ${x.jm != null && !x.done && !WB5() ? a("go", "jm", JSON.stringify({ i: x.jm })) : a("o9", x.u)}><span class="pkd"><b>${wd1(k)}</b><small>${+k.slice(8)}</small></span><span class="pkn"><b>${x.k === "str" ? T9.nm9(x) : TERM(x)}${WB5() ? "" : KQ(x)}${x.jm != null && JM[x.jm] && !WB5() ? `<small>${jt(JM[x.jm].t)}, ${JM[x.jm].p}</small>` : pr.lv && x.g ? `<small>${x.g === "h" ? "오르막" : sp5(pr, x) ? ((z2) => `아침 ${z2[0]}, 저녁 ${z2[1]}km`)(sp5(pr, x)) : (WB5() ? "" : `<i class="gl7">${GL7(x)}</i>`) + pbx(x, pr.p.dist)}</small>` : ""}</b>${WB5() ? KQ(x) : ""}${0 ? `<span class="cx7">${ic("pin", 14)}<span>${COURSES[x.crs].n}</span></span>` : ""}</span>${x.done ? `<span class="pkm dn5">${x.k === "run" ? `${pr.p.nv ? x.did || x.m : ((z2) => z2 > 0 && z2 < 1 ? z2.toFixed(1) : Math.round(z2) || x.did || x.m)(x.dk && (x.did || x.m) >= x.m * 0.9 ? x.dk : pr.lv ? WB5() ? kmr(pr.p, x) * ((x.did || x.m) / x.m) : kv(x) : x.dk || 0)}<small>${!pr.p.nv && (pr.lv || x.dk) ? "km" : "분"}</small>` : ""}</span><span class="pkc">${ic("check", 22)}</span>` : `<span class="pkm">${x.jk || pr.lv && !pr.p.nv && x.k === "run" ? `${x.jk || Math.round(kmr(pr.p, x))}<small>km</small>` : `${x.m}<small>분</small>`}</span>${can ? '<i class="hdl" aria-hidden="true" title="끌어서 옮기기"></i>' : ""}`}</button>${WB5() && x.done && pr.lv && "tfrh".includes(x.g) && k >= T9.kn(TODAY, -7) && !x.fe ? `<div class="k5v w lvfe">${[[1, "쉬움"], [2, "보통"], [3, "힘듦"]].map(([v, n]) => `<button ${a("lvf", x.u, v)}>${n}</button>`).join("")}</div>` : ""}${o ? `<div class="pk5b">${window.WK7 && WK7.tp1 && x.g && !WB5() ? WK7.tp1(x) : ""}${c ? `<div class="pk5c"><span><b>${c[0]}분</b>조깅</span><span class="h"><b>${c[1]}</b>${c[3] || TERM(x)}</span>${c[2] === "" ? "" : `<span><b>${c[2]}분</b>조깅</span>`}</div>${c[3] === "대회 페이스" ? `<p class="k5w1">대회 페이스 ${T9.pb("r", pr.p.dist)}</p>` : ""}` : x.k === "run" && (WB5() || !x.done) ? WB5() || !/^페이스/.test(T9.key9(x)) ? `<p class="k5w1">${T9.key9(x)}</p>` : "" : ""}${can ? `${WB5() ? `<div class="k5v t" aria-label="시간">${(WB5() ? ms : [x.m, ...ms.filter((m) => m % 5 === 0), ...ms].reduce((R2, m) => R2.some((q) => Math.abs(q - m) < 4) ? R2 : [...R2, m], []).sort((a2, b2) => a2 - b2)).map((m) => `<button class="${m === x.m ? "on" : ""}" aria-pressed="${m === x.m}" ${a("min9", x.u, m)}>${m}분</button>`).join("")}</div>` : ((L) => {
      const i = L.indexOf(x.m), b2 = (q, n, c2) => `<button class="ib" aria-label="${n}" ${q == null ? "disabled" : a("min9", x.u, q)}>${ic(c2, 22)}</button>`;
      return `<div class="st6"><span>시간</span>${b2(L[i - 1], "줄이기", "minus")}<b>${x.m}분</b>${b2(L[i + 1], "늘리기", "plus")}</div>`;
    })(((lo) => {
      const R2 = [x.m];
      for (let m = Math.ceil(lo / 5) * 5; m <= Math.max(...ms); m += 5) if (m !== x.m) R2.push(m);
      return R2.sort((a2, b2) => a2 - b2);
    })(Math.min(20, ...ms)))}<div class="k5v w" aria-label="요일">${ks.map((q) => `<button class="${q === k ? "on" : ""}" ${q < TODAY ? "disabled" : ""} aria-pressed="${q === k}" ${a("k5m", x.u, q)}>${wd1(q)}</button>`).join("")}</div>${WB5() ? "" : `<div class="x6">${pr.lv && !pr.p.nv ? `<button class="k5x" ${a("k6c", x.u)}>${x.k === "str" ? "헬스" : "훈련"} 변경</button>` : ""}`}<button class="k5x" ${a("k5no", x.u)}>${k === TODAY ? "오늘" : wd1(k) + "요일"} 쉬기</button>${pr.lv && !WB5() && WK7.pl(pr, x.wk + 1) ? `<button class="k5x" ${a("w7o", x.u)}>다음 주로 이동</button>` : ""}${WB5() ? "" : "</div>"}` : past && !pk ? `<div class="k5v w"><button ${a("td9", x.u)}>오늘로</button><button ${a("dn9", x.u)}>했어요</button><button ${a("x9", x.u)}>삭제</button></div>` : ""}</div>` : ""}</li>`;
  };
  R.wk9 = () => {
    const W9 = T9.W9, pr = T9.pr9(W9.id);
    if (pr && pr.lv && pr.st === "on" && !W9.g) return LV(pr);
    if (!pr || W9.ed || W9.g || pr.st === "stop" || pr.st === "done") return oldwk();
    const i = W9.i, N = pr.W.length, ks = T9.ks7(pr, i), L = T9.its(pr, i).filter((z) => !z.x.sk).sort((p, q) => p.k < q.k ? -1 : 1), c = T9.wkN(pr), [d, t, m] = T9.wcnt(pr, i), st = pr.W[i].st || pr.W[i].n || "";
    return `<section class="k5 st5 wk5">${bk(1, pr.p || { dist: 10 })}<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="pk5n">${pr.name}</b><button class="ib" aria-label="멈추기, 끝내기, 지우기" ${a("pm9", pr.id)}>${ic("more", 22)}</button></div>
<div class="pk5t"><button class="ib" aria-label="지난주" ${i ? a("wi9", i - 1) : "disabled"}>${ic("back", 26)}</button><h1>${i + 1}주차<small>${T9.span(ks[0], ks[6])}</small></h1><button class="ib nx" aria-label="다음 주" ${i < N - 1 ? a("wi9", i + 1) : "disabled"}>${ic("back", 26)}</button></div>
<div class="pk5p" role="img" aria-label="${N}주 가운데 ${i + 1}주">${pr.W.map((w, q) => `<i class="${q < c ? "p" : q === c ? "c" : ""} ${q === i ? "s" : ""}"></i>`).join("")}</div>
<ul class="pk5l">${L.map((z) => row5(pr, z)).join("") || '<li class="pk5e">쉬는 주</li>'}</ul>
<div class="pk5f"><button ${a("trk9", 1)}>${ic("flag", 20)}목표까지</button><button ${a("ed9")}>${ic("cal", 20)}요일 바꾸기</button>${i >= c ? `<button ${a("k5rq")}>${ic("moon", 20)}훈련 쉬기</button>` : ""}</div>${((q) => q ? `<div class="k5b pk5b2"><button class="k5go" ${a("hub")}>오늘 ${q.k === "str" ? T9.nm9(q) : TERM(q)} ${q.m}분</button></div>` : "")(i === c ? (L.find((z) => z.k === TODAY && !z.x.done) || {}).x : null)}</section>`;
  };
  A.k5m = (u, k) => {
    const f = T9.F9(u), k0 = f[0], x = f[2], s = T9.snap();
    if (k0 === k) return;
    A.m9(u, k);
    const f2 = T9.F9(u);
    if (!f2 || f2[0] !== k) return;
    const pr = T9.pr9(x.pid);
    if (!pr || x.k !== "run") return;
    const o = T9.dw(k0), n = T9.dw(k);
    T9.say9(`${wd1(k)}요일로 이동했어요`, T9.undo(s), ["앞으로 계속", () => {
      if (pr.lv) {
        const mp = (L) => [...new Set((L || []).map((q2) => q2 === o ? n : q2))].sort((a2, b) => a2 - b), q = pr.p;
        q.days = mp(q.days);
        q.hard = mp(q.hard);
        q.long = mp(q.long);
        q.n = q.days.length;
        blk(pr, x.wk + 1);
        T9.fill9(pr);
        T9.redo();
        return T9.say9(`앞으로 ${wd1(k)}요일`, T9.undo(s));
      }
      Object.keys(Plan.d).filter((q) => q > k && q > k0 && T9.dw(q) === o).sort().forEach((q) => {
        const y = Plan.d[q].find((y2) => T9.mine(pr, y2) && y2.k === "run" && !y2.done && !y2.race && !y2.mid), t = T9.kn(q, n - o);
        if (!y || t < TODAY || !y || T9.runs(t, y.u).length || T9.risk(y, t)) return;
        Plan.d[q].splice(Plan.d[q].indexOf(y), 1);
        (Plan.d[t] = Plan.d[t] || []).push(y);
      });
      const p = pr.p;
      if (p && p.days && !p.days.includes(n)) p.days = [...p.days.filter((q) => q !== o), n].sort((a2, b) => a2 - b);
      T9.tsort();
      T9.guard();
      T9.redo();
      T9.say9(`앞으로 ${wd1(k)}요일`, T9.undo(s));
    }]);
  };
  A.k5no = (u) => {
    const f = T9.F9(u), k0 = f[0], x = f[2], s = T9.snap(), end = ((q) => q && q.lv ? T9.ks7(q, x.wk)[6] : T9.kn(T9.mon(k0), 6))(T9.pr9(x.pid)), fr = T9.kn(k0 < TODAY ? TODAY : k0, 1);
    let k = null;
    for (let q = fr; q <= end; q = T9.kn(q, 1)) if (!T9.runs(q, u).length && !T9.risk(x, q)) {
      k = q;
      break;
    }
    if (k) {
      T9.put9(u, k);
      return T9.say9(`${wd1(k)}요일로 이동했어요. 이번 주 횟수 그대로`, T9.undo(s));
    }
    if (T9.hot(x)) for (let q = fr; q <= end; q = T9.kn(q, 1)) {
      const e = T9.runs(q, u).find((y) => y.g === "e" && !y.done);
      if (e && !T9.risk(x, q, [])) {
        T9.put9(u, q, e.u);
        return T9.say9(`${wd1(q)}요일 이지런 대신 해요`, T9.undo(s));
      }
    }
    A.x9(u);
    T9.say9("이번 주는 빼고 가요", T9.undo(s));
  };
  let rq = { n: 3 };
  A.k5rq = () => {
    const b = T9.kn(TODAY, rq.n);
    sheet(`<div class="p s9 pk5s"><h2 class="h2">휴식 기간</h2><div class="k5v w">${[2, 3, 5, 7, 14].map((n) => `<button class="${rq.n === n ? "on" : ""}" ${a("k5rn", n)}>${n}일</button>`).join("")}</div><p>${T9.dfull(b)}부터 다시${rq.n >= 14 ? ", 첫 주는 절반만" : rq.n >= 7 ? ", 첫 주는 3분의 2만" : ""}</p><button class="btn" ${a("k5rs")}>쉬기</button></div>`);
  };
  A.k5rn = (n) => {
    rq.n = +n;
    A.k5rq();
  };
  A.k5rs = () => {
    const s = T9.snap(), e = T9.kn(TODAY, rq.n);
    closeSheet();
    for (const k in Plan.d) if (k >= TODAY && k < e) Plan.d[k] = Plan.d[k].filter((x) => !(x.k === "run" && x.src === "p9" && !x.done && !x.race && (T9.cutj(x), 1)));
    if (rq.n >= 7) {
      const f = rq.n >= 14 ? 0.5 : 0.67, f2 = rq.n >= 14 ? 0.75 : 1;
      for (const k in Plan.d) if (k >= e && k < T9.kn(e, 14)) Plan.d[k].forEach((x) => {
        if (x.k === "run" && x.src === "p9" && !x.done && !x.race) {
          const q = k < T9.kn(e, 7) ? f : f2;
          if (q < 1) T9.setm(x, Math.max(20, Math.round(x.m * q / 5) * 5));
        }
      });
    }
    T9.guard();
    T9.redo();
    T9.say9(`${T9.dfull(e)}부터 훈련을 재개해요`, T9.undo(s));
  };
  IC.sliders = IC.sliders || "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4";
  const PL = () => {
    const p = P();
    if (!p.L || p.L.dist !== p.dist) p.L = { dist: p.dist, aim: "time", L1: 1, rt: p.L && p.L.rt, lk: "e" };
    return p.L;
  };
  const isL = (p) => p && p.aim === "time" && !p.race, ST = { 5: 30, 10: 60, 21: 120, 42: 300 }, vdL = (p) => P9.v0(P9.DM[p.dist], p.goal || p.now), bv = (p) => !WB5() && p.r && !p.nv ? P9.v0(P9.DM[p.dist], p.r) : vdL(p), mid = (p, g) => {
    const b = P9.band("el".includes(g) ? bv(p) : vdL(p), g, p.dist);
    return (b[0] + b[1]) / 2;
  }, rd5 = (x) => Math.max(20, Math.round(x / 5) * 5);
  const LC = { 5: 120, 10: 150, 21: 180, 42: 200 }, LQ = { 5: [8, 9], 10: [12, 15], 21: [25, 24] }, SH = { 1: 1, 2: 0.55, 3: 0.42, 4: 0.34, 5: 0.3, 6: 0.27, 7: 0.25 }, RT = { 5: ["ft", "ht", "fr", "tf"], 10: ["tf", "ht", "rf", "tf"], 21: ["tr", "ft", "tr", "hf"], 42: ["rt", "fr", "tr", "rf"] };
  const RC5 = { 5: [0.06, 5], 10: [0.08, 10], 21: [0.13, 16], 42: [0.16, 26] };
  const RTO = [[0.1, "9:1"], [0.2, "8:2"], [0.3, "7:3"], [0.4, "6:4"], [0.5, "5:5"]], LK = [["e", "LSD"], ["b", "점점 빠르게"], ["r", "끝만 대회 페이스"], ["s", "대회 페이스 3회"]], rto = (p) => p.rt == null ? 0.2 : +p.rt, sc5 = (p) => !WB5() ? 1 : Math.max(0.6, Math.min(2.2, rto(p) / 0.2));
  const hdS = (p, g, K, B) => {
    const km = (f) => Math.min(f * K * sc5(p), B), pc = (x) => mid(p, x) / 60, wu = K >= 80 ? 25 : K < 18 ? 10 : 15;
    if (g === "t") {
      const k = Math.min(km(0.1), 16), q2 = Math.max(10, Math.round(k * pc("t"))), two = q2 > 20;
      return { g, m: K < 18 ? rd5(wu + q2 + (two ? 3 : 0)) : P9.fitm("t", q2, vdL(p), p.dist) + (K >= 80 ? 10 : 0), i: q2 << 4 | (two ? 2 : 0) };
    }
    if (g === "f") {
      const n = Math.max(K < 18 ? 2 : 3, Math.min(10, Math.round(km(0.08))));
      let m = K < 18 ? 20 : 30, s;
      for (; m < 150; m += 5) {
        s = P9.segs("f", m, vdL(p), { i: n << 4, d: p.dist });
        if (s && s.rep >= n) break;
      }
      return { g, m: m + (K >= 80 ? 10 : 0), i: n << 4 };
    }
    if (g === "h") {
      const n = Math.max(6, Math.min(12, Math.round(K / 8)));
      return { g, m: rd5(wu + n * 3), i: n << 4 };
    }
    const [c, mx2] = RC5[p.dist], q = Math.max(10, Math.round(Math.min(km(c), mx2) * pc("r")));
    return { g: "r", m: K < 18 ? rd5(wu + q) : P9.fitm("r", q, vdL(p), p.dist) + (K >= 80 ? 10 : 0), i: q << 4 };
  };
  const hdM = (p, g, m) => {
    if (g === "t" && m < 20 && !WB5()) return { g, m, i: void 0 };
    const w = m >= 60 ? 20 : m <= 25 && !WB5() ? 10 : 15, q = m - w, i = g === "t" ? Math.min(q - (q > 20 ? 3 : 0), 50) << 4 | (q > 20 ? 2 : 0) : g === "f" ? 10 << 4 : g === "h" ? 16 << 4 : Math.min(q, Math.round(RC5[p.dist][1] * mid(p, "r") / 60)) << 4;
    return { g, m, i };
  };
  window.HDM5 = hdM;
  const fzk = (q, i, z0) => {
    const g = gen(q, Math.max(0, i || 0), z0 || q.fz && q.fz.K === q.km ? q.km : lim(q, q.km)), m = {}, h2 = {}, L = g.R.find((x) => x.d === lgD(q));
    g.R.forEach((x) => {
      if ("tfhr".includes(x.g)) h2[x.d] = { g: x.g, m: x.m, i: x.i };
      else m[x.d] = rk(q, x);
    });
    if (q.dk) {
      q.dk = { ...q.dk };
      for (const d in q.dk) if (m[d] != null) q.dk[d] = m[d];
    }
    if (L && q.mm && q.mm[L.d]) {
      q.mm = { ...q.mm };
      delete q.mm[L.d];
    }
    q.km = g.km;
    q.fz = { K: g.km, m, h: h2, z: 1 };
    return g;
  };
  const segk = (p, s, only) => {
    let e = 0;
    const add = (q, n) => {
      const f = "tfr".includes(q.n), h2 = q.n === "h";
      if (only && !f && !h2) return;
      e += q.n === "rest" ? q.m * n * 60 / 1.6 / mid(p, "e") : q.m * n * 60 / mid(p, f ? q.n : h2 ? "t" : "e");
    };
    s.L.forEach((q) => add(q, 1));
    (s.pair || []).forEach((q, i) => add(q, (s.rep || 1) - (i && s.last ? 1 : 0)));
    (s.end || []).forEach((q) => add(q, 1));
    return e;
  }, kmc = {}, kmr = (p, x, o) => {
    const k = [p.dist, p.goal, p.r || 0, x.g, x.m, x.i && typeof x.i === "object" ? JSON.stringify(x.i) : x.i || 0, !!o].join();
    if (kmc[k] != null) return kmc[k];
    const s = P9.segs(x.g, x.m, vdL(p), { i: x.i, d: p.dist }), r = x.i && x.i.v === "e0" && b5v("회복주", "e", 0, "", vdL(p)); // 회복런은 적힌 페이스(회복런)로 센다(571)
    return kmc[k] = r ? o ? 0 : x.m * 120 / (r[0] + r[1]) : s ? segk(p, s, o) : x.m * 60 / mid(p, "e");
  }, fast = (p, x) => kmr(p, x, 1);
  const lgD = (p) => p.long[0], hdD = (p) => p.hard.filter((d) => p.days.includes(d) && d !== lgD(p)).slice(0, WB5() ? 3 : 7);
  const fdcap = (p) => WB5() ? 3 : Math.min(p.km < 20 ? 1 : p.km < 40 ? 2 : 3, p.days.length < 4 ? 1 : p.days.length < 6 ? 2 : 3);
  const recH = (p) => {
    const H = recH0(p);
    if (WB5() || H.length !== 2 || p.hn || rto(p) > 0.25 || !(p.km < 40) || !p.goal) return H;
    const q = { ...p };
    ["ht", "hm", "hi", "dk", "mm", "fz", "ev", "al", "nl", "wl", "lc"].forEach((k) => delete q[k]);
    const v = (h3) => [0, 1, 2, 3].map((i) => gen({ ...q, o4: 1, hard: h3 }, i)).reduce((a3, g) => [Math.min(a3[0], ...g.R.filter((x) => x.g === "e" && !x.lg && !x.ev).map((x) => x.m)), Math.max(a3[1], g.fast)], [999, 0]), a2 = v(H);
    if (a2[0] >= 25 && a2[1] <= 22) return H;
    const h2 = recH0({ ...p, hn: 1 }), b = v(h2);
    return b[0] > a2[0] || b[0] >= 25 ? h2 : H;
  }, recH0 = (p) => {
    if (rto(p) === 0) return [];
    const F = p.days.filter((d) => d !== lgD(p)), n = p.days.length, want = p.hn ? Math.min(F.length, p.hn, fdcap(p)) : Math.min(F.length, Math.max(1, (n >= 7 ? 3 : n >= 4 ? 2 : 1) + (rto(p) < 0.15 ? p.km < 130 ? -2 : -1 : rto(p) >= 0.4 ? 2 : rto(p) > 0.25 ? 1 : 0)), 3, fdcap(p)), gap = (x, y) => Math.min((x - y + 7) % 7, (y - x + 7) % 7), H = [];
    const L0 = lgD(p), pick = (n2) => {
      let B = null;
      const go2 = (s, S5) => {
        if (S5.length === n2) {
          const A2 = [...S5, L0], m = -A2.flatMap((x, a2) => A2.slice(a2 + 1).map((y) => gap(x, y) < 2 ? y !== L0 ? 2 : (x - L0 + 7) % 7 === 1 ? 1.5 : 1 : 0)).reduce((t2, z) => t2 + z, 0) + ((z) => z / 10)(Math.min(...A2.flatMap((x, a2) => A2.slice(a2 + 1).map((y) => gap(x, y))))), lg = Math.min(...S5.map((x) => gap(x, L0))), t = S5.reduce((q, x) => q + gap(x, L0), 0);
          if (!B || m > B[0] || m === B[0] && (lg > B[1] || lg === B[1] && t > B[2])) B = [m, lg, t, S5];
          return;
        }
        for (let a2 = s; a2 < F.length; a2++) go2(a2 + 1, [...S5, F[a2]]);
      };
      go2(0, []);
      return B;
    };
    for (let n2 = want; n2 > 0; n2--) {
      const B = pick(n2);
      if (B && (n2 === 1 || p.hn || B[0] > 0 || WB5() && n2 === 3 && p.km >= 100)) return [...B[3]].sort((x, y) => x - y);
    }
    return H.sort((x, y) => x - y);
  };
  const N4 = (p) => !WB5() && !p.o4, V4 = (pr, i) => {
    if (!pr.v264) {
      pr.v264 = 1;
      if (pr.W && pr.W.length) {
        pr.o264 = {};
        pr.W.forEach((_, n) => {
          if (!pr.pl || pr.pl[n]) pr.o264[n] = 1;
        });
      }
    }
    return !(pr.o264 && pr.o264[i]);
  };
  const oc4 = (p, g, i, n) => {
    const R2 = (p.dist === 10 ? ["tf", "ht", "rf", "ft"] : RT[p.dist]).map((x) => x.slice(0, Math.max(1, Math.min(2, n)))), c = R2.join("").split(g).length - 1;
    return c ? Math.floor(i / 4) % 3 * c + R2.slice(0, i % 4).join("").split(g).length - 1 : i % 12;
  };
  const sh4 = (p, x, K, i, n) => {
    const o = oc4(p, x.g, i, n), w = [0.85, 1, 0.92][o % 3], wu = K >= 80 ? 25 : K < 18 ? 10 : 15, Q = x.i >> 4;
    if (x.g === "h") {
      const z = Math.max(5, Math.min(12, Math.round(Q * [1, 1.2, 0.85][o % 3])));
      return { ...x, m: rd5(wu + z * 3), i: z << 4 };
    }
    if (x.g === "f") {
      const pc = mid(p, "f") / 60, sl = ((b) => (b[0] + b[1]) / 120)(P9.band(vdL(p), "f")) > 6, v = o % (sl ? 3 : 4), a2 = sl ? [4, 3, 2][v] : [pc, 0.8 * pc, 3, 0.4 * pc][v], km = Math.min(K * 0.08, 10), z = Math.max(sl ? 2 : v === 3 ? 3 : K < 18 ? 2 : 3, Math.min(sl ? 8 : [10, 12, 10, 16][v], Math.round(km * pc / a2)));
      let m = K < 18 ? 20 : 30, s;
      for (; m < 150; m += 5) {
        s = P9.segs("f", m, vdL(p), { i: z << 4 | v, d: p.dist });
        if (s && s.rep >= z) break;
      }
      return { ...x, m: m + (K >= 80 ? 10 : 0), i: z << 4 | v };
    }
    const q = Math.max(10, Math.round(Q * w));
    if (q === Q) return x;
    return x.g === "t" ? { ...x, m: K < 18 ? rd5(wu + q + (q > 20 ? 3 : 0)) : P9.fitm("t", q, vdL(p), p.dist) + (K >= 80 ? 10 : 0), i: q << 4 | (q > 20 ? 2 : 0) } : { ...x, m: K < 18 ? rd5(wu + q) : P9.fitm("r", q, vdL(p), p.dist) + (K >= 80 ? 10 : 0), i: q << 4 };
  };
  const S4 = (k, b) => k === 1 ? { g: "h", m: b ? 25 : 20, i: (b ? 5 : 4) << 4 } : k === 2 ? { g: "f", m: b ? 25 : 20, i: (b ? 8 : 6) << 4 | 14 } : { g: "f", m: b ? 25 : 20, i: (b ? 5 : 4) << 4 | 15 }, k4 = (x) => x.g === "h" ? 1 : (x.i & 15) === 14 ? 2 : 0;
  const sm4 = (p, x, i, T) => S4(T === "h" ? 1 : T === "f" ? i % 2 * 2 : i % 3, (i >> 2) % 2);
  const fin4 = (p, R2, K, L, dk) => {
    if (p.ev && !p.ev.z || p.fz) return;
    const ep = mid(p, "e") / 60, HM = p.hm || {}, pn = (x) => x.fx || dk[x.d] != null, Lf = L && !pn(L) && !p.fn && !p.lc, E = () => R2.filter((x) => x.g === "e" && !x.lg && !x.ev && !pn(x)).sort((x, y) => rk(p, y) - rk(p, x)), H = () => R2.filter((x) => "tfhr".includes(x.g) && !x.lg && !HM[x.d]), mv = (x, n) => fitm(p, x, rk(p, x) + n), LX = L ? Math.floor((p.dist === 42 ? 200 : 180) / ep) : 0;
    if (!L) return;
    if (K < 25 && (Lf || p.fn && !pn(L))) {
      const o = () => R2.reduce((t, x) => t + rk(p, x), 0) - K;
      if (K < 15) {
        for (const x of H()) if (o() > 0 && x.m > 20) Object.assign(x, S4(k4(x), 0));
      }
      for (let n = 0; n < 20 && o() > 0; n++) {
        const e = E()[0];
        if (e && rk(p, e) > 2 && rk(p, e) >= rk(p, L)) mv(e, -1);
        else if (rk(p, L) > 2) mv(L, -1);
        else if (e && rk(p, e) > 1) mv(e, -1);
        else break;
      }
    }
    for (const x of H().filter((x2) => !"tr".includes((p.ht || {})[x2.d] || "-") && !(p.kp || {})[x2.d])) for (let n = 0; n < 40 && x.m > L.m && x.g !== "e"; n++) {
      const e = E()[0];
      if (Lf && e && rk(p, e) > 2 && rk(p, L) < K * 0.42) {
        mv(e, -1);
        mv(L, 1);
        continue;
      }
      const k = rk(p, x);
      if (x.m > 25 && K >= 20) Object.assign(x, hdM(p, x.g, x.m - 5));
      else if (x.m > 20) Object.assign(x, S4(k4(x), x.m > 25));
      else {
        delete x.i;
        x.g = "e";
        fitm(p, x, Math.max(1, Math.min(k, rk(p, L))));
        if (x.m > L.m) x.m = L.m;
      }
      const d = k - rk(p, x), o = Lf ? L : E()[0] || x;
      if (d) mv(o, d);
      if (o === x) break;
    }
    const cp2 = () => Math.max(Math.ceil(20 / ep), Math.floor(rk(p, L) * 0.7)), top = K >= 90 && bv(p) >= 50 ? 120 : 150, ov = () => E().find((x) => rk(p, x) > cp2());
    if (K >= 15) {
      const x0 = {};
      for (let n = 0; n < 60 && ov(); n++) {
        const h2 = H().filter((x) => (x0[x.d] = x0[x.d] || x.m, x.m + 5 <= x0[x.d] + (K < 30 ? 10 : 30) && x.m + 5 <= L.m * 0.9 && ((z) => !z || x.m + 5 + z.m <= L.m * 1.1)(R2.find((z) => z.ev && z.d === x.d)))).sort((x, y) => rk(p, x) - rk(p, y))[0];
        if (!h2) break;
        const k = rk(p, h2);
        h2.m += 5;
        for (let d = rk(p, h2) - k; d > 0; d--) mv(E()[0], -1);
      }
    }
    E().forEach((x) => {
      const t = rk(p, x), c = Math.min(cp2(), Math.floor(top / ep));
      if (t <= c || t < 10 || K < 60 && x.m <= top || R2.some((z) => z.ev && z.d === x.d)) return;
      const v = Math.max(5, t - c, Math.round(t * 0.35));
      fitm(p, x, t - v);
      R2.push(fitm(p, { g: "e", m: Math.round(v * ep), d: x.d, ev: 1, j: 20 + x.d }, v));
    });
    if (Lf || p.fn && !pn(L)) for (let n = 0; n < 30; n++) {
      const m = E()[0], a2 = rk(p, L);
      if (!m || (Lf ? a2 < 4 : rk(p, m) <= a2) || a2 >= LX || rk(p, m) <= 2 || !(rk(p, m) >= a2 || rk(p, m) > cp2() && a2 + 1 <= K * 0.42)) break;
      mv(m, -1);
      mv(L, 1);
    }
  };
  function gen1(p, i, K = p.km) {
    const D = p.days, hd = p.fn && i < 2 ? [] : hdD(p), e = D.filter((d) => d !== lgD(p) && !hd.includes(d)), ep = 60 / mid(p, "e"), ty = [...N4(p) && p.dist === 10 && i % 4 === 3 ? "ft" : RT[p.dist][i % 4], "t"];
    if (hd.length === 3) ty[2] = ["h", "f", "t"].find((x) => !ty.slice(0, 2).includes(x));
    if (!WB5() && hd.length > 1) {
      const z = hd.findIndex((d) => (d + 1) % 7 === lgD(p)), w = "trhf", b = hd.map((_, q) => q).sort((x, y) => w.indexOf(ty[x]) - w.indexOf(ty[y]))[0];
      if (z >= 0 && w.indexOf(ty[b]) < w.indexOf(ty[z])) [ty[z], ty[b]] = [ty[b], ty[z]];
    }
    let B = K * rto(p);
    const F0 = B, lq = (p.lk || "e") === "e" ? 0 : B * 0.45, LX = Math.min(LC[p.dist], Math.floor((!WB5() && K >= 130 ? { 5: 26, 10: 32, 21: 35, 42: 38 } : { 5: 20, 10: 26, 21: 30, 42: 36 })[p.dist] / ep / 5) * 5);
    B -= lq;
    const HT = p.ht || {}, HMn = p.hm || {}, H = hd.map((d, q) => {
      const hi_ = (p.hi || {})[d], x = HMn[d] ? { ...hdM(p, HT[d] || ty[q], HMn[d]), ...hi_ && hi_.m === HMn[d] && hi_.g === (HT[d] || ty[q]) && hi_.i != null ? { i: hi_.i } : {} } : ((z) => !N4(p) ? z : K < 15 && !"tr".includes(HT[d] || (p.kp || {})[d] || "-") ? sm4(p, z, i, HT[d] || (p.kp || {})[d]) : z)(hdS(p, HT[d] || ty[q], K, Math.max(K * 0.04, q === hd.length - 1 ? B : B * 0.62)));
      B -= fast(p, x);
      return { ...x, d };
    }), hk = H.reduce((x, q) => x + kmr(p, q), 0), rest = Math.max(0, K - hk);
    let lo = Math.min(LX, Math.max(30, rd5((e.length ? Math.max(K * SH[D.length], rest / (e.length + 1) * 1.15) : rest) / ep))), em = e.length ? Math.max(20, Math.min(150, rd5((rest - lo * ep) / e.length / ep))) : 0;
    const E = e.map((d) => ({ g: "e", m: em, d })), L = { g: "l", m: lo, lg: 1, d: lgD(p) }, lk = () => {
      const k = p.lk || "e";
      if (k === "e") {
        delete L.i;
        return;
      }
      const q = k === "b" ? Math.round(L.m * 0.4) : Math.round(Math.min(L.m * (p.dist >= 21 ? 0.45 : 0.3), RC5[p.dist][1] * mid(p, "r") / 60, Math.max(lq, 2) * mid(p, "r") / 60, !WB5() && LQ[p.dist] ? LQ[p.dist][k === "s" ? 1 : 0] : 999));
      L.i = q < (!WB5() && p.dist === 5 ? 8 : 9) ? void 0 : q << 4 | { r: 1, b: 2, s: 3 }[k];
      if (L.i == null) delete L.i;
    }, all = () => [...H, ...E, L], sum = () => (lk(), all()).reduce((x, q) => x + kmr(p, q), 0);
    for (let n = 0; n < 60; n++) {
      const z = K - sum(), s = 5 * ep;
      if (Math.abs(z) <= s / 2 + 0.01) break;
      const q = E.filter((x) => z > 0 ? x.m < 150 : x.m > 20).sort((x, y) => z > 0 ? x.m - y.m : y.m - x.m)[0] || (z > 0 ? lo < LX && L : L.m > 30 && L);
      if (!q) break;
      q.m += z > 0 ? 5 : -5;
      lo = L.m;
    }
    if (!WB5() && K < 40) for (let n = 0; n < 12; n++) {
      const x = H.filter((q) => !HMn[q.d]).sort((a2, b) => kmr(p, b) - kmr(p, a2))[0];
      if (!x || Math.round(kmr(p, x)) < Math.round(kmr(p, L)) || x.m <= 25) break;
      const k0 = kmr(p, x);
      Object.assign(x, hdM(p, x.g, x.m - 5));
      L.m = Math.min(LX, L.m + Math.round((k0 - kmr(p, x)) / ep));
      lk();
    }
    const R2 = all().sort((x, y) => x.d - y.d).map((x, q) => ({ ...x, j: q })), km = sum(), f = R2.reduce((x, q) => x + (q.g === "e" || q.g === "l" && !q.i ? 0 : fast(p, q)), 0);
    return { R: R2, lm: L.m, km, ez: false, fast: Math.round(f / km * 100) };
  }
  const FK = { 5: 5, 10: 10, 21: 18, 42: 30 }, rk = (p, x) => p.nv ? x.m : Math.round(kmr(p, x)), fitm = (p, x, k) => {
    if (x.fx) return x;
    const e = mid(p, x.g === "l" ? "l" : "e") / 60 || 6;
    x.m = Math.max(10, Math.round(k * e));
    if (x.i) x.i = x.i >> 4 > x.m * 0.7 ? Math.round(x.m * 0.6) << 4 | x.i & 15 : x.i;
    for (let n = 0; n < 8; n++) {
      const z = k - kmr(p, x);
      if (Math.abs(z) < 0.12) break;
      x.m = Math.max(10, x.m + (Math.round(z * e) || Math.sign(z)));
    }
    return x;
  };
  const GC = {};
  const LCP = (p, K, l0) => Math.max(l0, Math.min(K >= 130 ? { 5: 32, 10: 36, 21: 38, 42: 40 }[p.dist] : K >= 90 ? { 5: 26, 10: 30, 21: 34, 42: 38 }[p.dist] : 99, Math.floor(LC[p.dist] * 60 / mid(p, "e"))));
  const even = (n, base) => {
    const v = base.map(() => 0);
    for (let q = Math.round(n), c = 0; q > 0 && c < 2e3; q--, c++) {
      let j = 0;
      for (let k = 1; k < v.length; k++) if (base[k] + v[k] < base[j] + v[j]) j = k;
      v[j]++;
    }
    return v;
  };
  const over = (p, R2, K, L) => {
    const ep = mid(p, "e") / 60, ds = p.dk || {}, pin = (x) => ds[x.d] != null || x.fx, H = R2.filter((x) => "tfhr".includes(x.g) && !x.lg), E = R2.filter((x) => x !== L && !H.includes(x) && !pin(x)), Lf = L && !pin(L) ? L : null, n = E.length, h2 = H.map((x) => rk(p, x)), fix2 = R2.filter((x) => x !== Lf && !E.includes(x) && !H.includes(x)).reduce((t, x) => t + rk(p, x), 0), need = K - fix2 - h2.reduce((a2, b2) => a2 + b2, 0);
    let l = Lf ? rk(p, Lf) : 0;
    if (need <= 0 || !n && !Lf && !H.length) return [];
    if (Lf) l = Math.min(LCP(p, K, l), Math.max(l, Math.ceil(need / (n + 1) * (n ? 1.12 : 1))));
    let e = n ? (need - l) / n : 1e9;
    if (Lf && n && e > l) {
      l = LCP(p, K, l);
      e = (need - l) / n;
    }
    let X = need - l > 0 && !n && !Lf ? H.slice() : [], v, b;
    for (let c = 0; c < 9; c++) {
      b = [...E.map(() => 0), ...X.map((x) => x === Lf ? l : rk(p, x))];
      if (!b.length) break;
      v = even(need - l, b);
      if (Lf && !X.includes(Lf) && c < 2 && Math.max(...v.map((z, k) => b[k] + z)) > l + 4) {
        X = [...X, Lf];
        continue;
      }
      const lo = X.findIndex((x, k) => v[n + k] < 5);
      if (lo < 0 || n + X.length < 2) break;
      X.splice(lo, 1);
    }
    if (Lf) fitm(p, Lf, !n && !X.length ? need : l);
    if (!v) return [];
    E.forEach((x, k) => fitm(p, x, Math.max(2, v[k])));
    return X.map((x, k) => fitm(p, { g: "e", m: Math.max(5, Math.round(v[n + k] * ep)), d: x.d, ev: 1, j: 20 + x.d }, v[n + k]));
  };
  // 하루에 러닝은 하나: 더 뛸 거리는 그날 이지런이나 롱런에 바로 더하고, 빠른 날 것은 이지런과 롱런 날이 나눠 가진다
  const one7 = (p, R2, L, dk) => {
    const V = R2.filter((x) => x.ev);
    if (!V.length) return;
    for (let n = R2.length - 1; n >= 0; n--) if (R2[n].ev) R2.splice(n, 1);
    const E = R2.filter((x) => x.lg || !"tfhr".includes(x.g)), km = new Map(E.map((x) => [x, rk(p, x)]));
    let pool = 0;
    V.forEach((e) => {
      const m = E.find((x) => x.d === e.d && !x.fx), k = rk(p, e);
      m ? km.set(m, km.get(m) + k) : pool += k;
    });
    if (!E.length) {
      const h = R2.slice().sort((x, y) => rk(p, x) - rk(p, y));
      for (let n = 0; n < h.length; n++) fitm(p, h[n], rk(p, h[n]) + Math.floor(pool / h.length) + (n < pool % h.length ? 1 : 0));
      return;
    }
    const F = E.filter((x) => dk[x.d] == null && !x.fx), C = F.length ? F : E;
    for (; pool > 0; pool--) {
      const x = C.reduce((a2, b) => km.get(b) < km.get(a2) ? b : a2);
      km.set(x, km.get(x) + 1);
    }
    if (L && dk[L.d] == null && !L.fx) {
      const m = F.reduce((a2, b) => km.get(b) > km.get(a2) ? b : a2, L), v = km.get(L);
      if (m !== L) {
        km.set(L, km.get(m));
        km.set(m, v);
      }
    }
    E.forEach((x) => {
      if (km.get(x) === rk(p, x)) return;
      delete x.fx;
      fitm(p, x, km.get(x));
    });
  };
  const ty7 = (p, i, hd) => {
    const ty = [...N4(p) && p.dist === 10 && i % 4 === 3 ? "ft" : RT[p.dist][i % 4], "t"];
    if (hd.length === 3) ty[2] = ["h", "f", "t"].find((x) => !ty.slice(0, 2).includes(x));
    if (!WB5() && hd.length > 1) {
      const z = hd.findIndex((d) => (d + 1) % 7 === lgD(p)), w = "trhf", b = hd.map((_, q) => q).sort((x, y) => w.indexOf(ty[x]) - w.indexOf(ty[y]))[0];
      if (z >= 0 && w.indexOf(ty[b]) < w.indexOf(ty[z])) [ty[z], ty[b]] = [ty[b], ty[z]];
    }
    return ty;
  }, turn7 = (p, R2, K) => {
    const hd = hdD(p), wn = p.wn;
    if (wn == null || !hd.length) return;
    const HT = p.ht || {}, KP = p.kp || {}, F = p.fz && p.fz.K === K && p.fz.h || {}, X = (d) => R2.find((z) => z.d === d && !z.ev && !z.lg), t = ty7(p, wn, hd);
    if (hd.length > 2) {
      const h2 = t.indexOf("h"), V = hd.map((d) => {
        const x = X(d);
        return x ? rk(p, x) : 99;
      }).slice(0, t.length), m = V.indexOf(Math.min(...V));
      if (h2 >= 0 && m !== h2) [t[h2], t[m]] = [t[m], t[h2]];
    }
    hd.forEach((d, q) => {
      const x = X(d);
      if (!x || !"tfhr".includes(x.g) || (p.hm || {})[d] || KP[d]) return;
      const z = F[d], set = (y) => {
        delete x.i;
        x.g = y.g;
        x.m = y.m;
        if (y.i != null) x.i = y.i;
      };
      if (z) {
        if (!HT[d] || HT[d] === z.g) set(z);
        return;
      }
      const g = HT[d] || t[q] || x.g, v = rk(p, x), m0 = x.m, reps = (y) => {
        const s = P9.segs(y.g, y.m, vdL(p), { i: y.i, d: p.dist });
        return s ? s.rep || 1 : 0;
      }, fit = (y) => {
        const n = reps({ ...y, m: 220 });
        let b2 = null;
        for (let m = 15; m <= 220; m++) {
          const z2 = { ...y, m };
          if (rk(p, z2) === v && (y.i == null || reps(z2) >= Math.min(n, y.i >> 4 || 1)) && (!b2 || Math.abs(m - m0) < Math.abs(b2.m - m0))) b2 = z2;
        }
        return b2;
      }, hm = () => {
        let b2 = null;
        for (let m = 15; m <= 220; m++) {
          const y = hdM(p, g, m);
          if (rk(p, y) === v && (!b2 || Math.abs(m - m0) < Math.abs(b2.m - m0))) b2 = y;
        }
        return b2;
      };
      let b = null;
      if (N4(p)) {
        const T = HT[d];
        if (K < 15 && !"tr".includes(T || "-")) b = fit(sm4(p, x, wn, T));
        else if (g !== "t" && g !== "r" || 1) b = fit(sh4(p, { ...hdS(p, g, K, Math.max(K * 0.04, K * rto(p) * (q === hd.length - 1 ? 1 : 0.62))) }, K, wn, hd.length));
      }
      if (!b && g !== x.g) b = hm();
      if (b) set(b);
    });
  };
  function gen(p, i, K = p.km) {
    i = p.fn ? 3 : 0;
    if (!p.nv && !(p.days || []).length) return { R: [], lm: 0, km: 0, ez: false, fast: 0 };
    if (p.nv) {
      const R3 = p.days.map((d, q) => ({ g: "w", run: p.run || 1, m: (p.mm || {})[d] || p.mn || 20, d, j: q }));
      return { R: R3, lm: p.mn || 20, km: R3.reduce((x, q) => x + q.m, 0), ez: false, fast: 0 };
    }
    if (p.eq && p.long && p.long.length) p = { ...p, nl: [...p.nl || [], ...p.long] };
    const key = [p.dist, p.goal, p.r || 0, p.days, p.hard, p.long, p.rt, p.lk, JSON.stringify([p.ht, p.hm, p.hi, p.dk, p.mm, p.fz, p.fn ? i : 0, p.lc, p.wl, p.nl, p.ev, p.al, p.kp, p.o4 ? 1 : 0, p.fn ? 1 : 0]), i % 12, p.wn == null ? "" : p.wn, K].join("|");
    if (GC[key]) return JSON.parse(GC[key]);
    const o = gen1(p, i, K), ld = lgD(p), dk = {};
    for (const d in p.dk || {}) if (p.days.includes(+d)) dk[d] = p.dk[d];
    const mm = p.mm || {};
    o.R.forEach((x) => {
      if (mm[x.d] && "el".includes(x.g) && p.days.includes(x.d)) {
        x.m = mm[x.d];
        x.fx = 1;
        if (x.i && x.i >> 4 > x.m * 0.7) x.i = Math.round(x.m * 0.6) << 4 | x.i & 15;
        dk[x.d] = rk(p, x);
      }
    });
    if (p.fz && p.fz.K === K) o.R.forEach((x) => {
      const h2 = p.fz.h && p.fz.h[x.d];
      if (h2 && h2.g === x.g && !(p.hm || {})[x.d]) {
        x.m = h2.m;
        if (h2.i != null) x.i = h2.i;
        else delete x.i;
      }
      if (dk[x.d] == null && "el".includes(x.g) && p.fz.m[x.d] != null) dk[x.d] = p.fz.m[x.d];
    });
    {
      const z2 = p.al && !WB5() && o.R.find((x) => x.lg);
      if (z2) {
        z2.lg = 0;
        z2.g = (p.ht || {})[ld] || "t";
        z2.m = (p.hm || {})[ld] || 30;
        delete z2.i;
      }
    }
    const L_ = o.R.find((x) => x.lg), KL = (p.kp || {})[ld], NL = L_ && !WB5() && KL !== "l" && (KL === "e" || p.nl && p.nl.includes(ld) || KL !== "L" && K < 8 && !p.fn && o.R.length > 1 && !o.R.some((x) => "tfhr".includes(x.g)));
    if (NL) {
      L_.g = "e";
      L_.lg = 0;
      delete L_.i;
    }
    const L = NL ? void 0 : L_, E = o.R.filter((x) => x.g === "e" && !x.lg), H = o.R.filter((x) => x !== L && !E.includes(x)), ep = mid(p, "e") / 60, hk = H.reduce((x, q) => x + rk(p, q), 0), F = E.filter((x) => dk[x.d] == null), cap0 = Math.floor((K >= 75 && p.days.length > 4 && bv(p) >= 50 ? 230 : bv(p) < 34 && !WB5() ? 117 : 150) / ep), LX = Math.max(5, Math.min(K >= 130 ? { 5: 32, 10: 36, 21: 38, 42: 40 }[p.dist] : K >= 90 ? { 5: 26, 10: 30, 21: 34, 42: 38 }[p.dist] : 99, Math.floor(LC[p.dist] * (bv(p) < 34 && p.dist < 42 ? 0.78 : 1) / ep)));
    let lk = L ? dk[ld] != null ? dk[ld] : p.fn ? Math.max(2, Math.min(FK[p.dist], Math.round(Math.min(K * (p.days.length > 3 && p.dist !== 42 ? 0.4 : 0.5), Math.max(K * 0.3, FK[p.dist] * 0.5) + i)))) : Math.min(LX, ((k) => p.dist >= 21 && p.days.length >= 3 ? Math.round(Math.max(k, K * (p.dist === 42 ? 0.38 : 0.33) * (p.days.length >= 6 ? 0.85 : 1)) * [0.9, 1, 1.08, 0.82][i % 4]) : N4(p) && p.days.length >= 3 ? ((z2) => z2 > k && (z2 > Math.max(k, K * 0.42) || F.length && (K - hk - z2) / F.length * ep < 20) ? k : z2)(Math.round(k * [0.95, 1.03, 1.1, 0.95][i % 4])) : k)(rk(p, L))) : 0;
    const cap = p.lc ? Math.max(3, Math.min(cap0, lk)) : cap0;
    const pin = E.reduce((x, q) => x + (dk[q.d] != null ? dk[q.d] : 0), 0);
    let rest = K - hk - lk - pin;
    const mnF = !WB5() && K < 40 ? 2 : 3;
    if (mnF === 2 && L && dk[ld] == null && H.length) {
      const z2 = Math.min(Math.max(...H.map((x) => rk(p, x))) - lk, rest - F.length * 2);
      if (z2 > 0) {
        lk += z2;
        rest -= z2;
      }
    }
    if (L && dk[ld] == null) {
      if (!F.length) {
        lk = Math.max(2, Math.min(LX, lk + rest));
        rest = 0;
      } else if (rest < F.length * mnF) {
        const z2 = Math.min(lk - 3, F.length * mnF - rest);
        if (z2 > 0) {
          lk -= z2;
          rest += z2;
        }
      } else if (rest > F.length * Math.min(cap, lk) && lk < LX && !p.fn) {
        const v = Math.min(LX, Math.max(lk, Math.ceil((rest + lk) / (F.length + 1)))), z2 = Math.max(v - lk, rest - F.length * cap > v - lk ? Math.min(LX - lk, rest - F.length * cap) : 0);
        if (z2 > 0) {
          lk += z2;
          rest -= z2;
        }
      } else if (rest > F.length * cap) {
        const z2 = Math.min(LX - lk, rest - F.length * cap);
        if (z2 > 0) {
          lk += z2;
          rest -= z2;
        }
      }
    }
    if (L) fitm(p, L, lk);
    E.filter((x) => dk[x.d] != null).forEach((x) => fitm(p, x, dk[x.d]));
    if (F.length) {
      const b = Math.max(2, Math.min(cap, Math.floor(rest / F.length)));
      let q = Math.max(0, rest - b * F.length);
      const S5 = F.slice().sort((x, y) => [...H, L].filter(Boolean).some((z2) => (z2.d + 1) % 7 === x.d) - [...H, L].filter(Boolean).some((z2) => (z2.d + 1) % 7 === y.d));
      S5.forEach((x) => {
        const u = q > 0 && b < cap ? 1 : 0;
        q -= u;
        fitm(p, x, b + u);
      });
    }
    if (L && F.length && !WB5() && (dk[ld] == null || p.wl) && !(p.mm || {})[ld]) for (let n = 0; n < 8 && lk < LX; n++) {
      const m = F.slice().sort((x, y) => rk(p, y) - rk(p, x))[0], v = rk(p, m);
      if (v < lk || v < 4) break;
      fitm(p, m, v - 1);
      lk++;
      fitm(p, L, lk);
    }
    const R2 = o.R;
    if (!WB5()) {
      if (p.ev && !p.ev.z) {
        const ep_ = mid(p, "e") / 60;
        for (const d in p.ev) if (p.ev[d] > 0 && p.days.includes(+d)) R2.push(fitm(p, { g: "e", m: Math.round(p.ev[d] * ep_), d: +d, ev: 1, j: 20 + +d }, p.ev[d]));
      } else {
        const s_ = R2.reduce((x, q) => x + rk(p, q), 0), lk_ = L ? rk(p, L) : 1e9;
        if (K - s_ >= 1 || K >= 60 && R2.some((x) => x.g === "e" && !x.lg && !x.fx && dk[x.d] == null && rk(p, x) > Math.max(lk_, 26))) over({ ...p, dk }, R2, K, L).forEach((x) => R2.push(x));
        if (N4(p)) fin4(p, R2, K, L, dk);
      }
      one7(p, R2, L, dk);
    }
    if (p.kp && !WB5()) R2.forEach((x) => {
      if (!x.ev && !x.lg && x.g === "e" && p.kp[x.d] === "l") {
        const k = rk(p, x);
        x.g = "l";
        delete x.fx;
        fitm(p, x, k);
      }
    });
    const km = R2.reduce((x, q) => x + rk(p, q), 0);
    if (L && p.nl && p.nl.includes(ld) && KL !== "l") {
      L.g = "e";
      L.lg = 0;
      delete L.i;
    }
    turn7(p, R2, K);
    const f = R2.reduce((x, q) => x + (q.g === "e" || q.g === "l" && !q.i ? 0 : fast(p, q)), 0), z = { R: R2, lm: L ? L.m : 0, km, ez: false, fast: Math.round(f / km * 100) };
    GC[key] = JSON.stringify(z);
    return z;
  }
  const kC = {}, ends = (p) => {
    if (p.nl) p = { ...p, nl: void 0 };
    const k = [p.dist, p.goal, p.days, p.hard, p.long, p.rt, p.lk, JSON.stringify([p.ht, p.hm, p.hi, p.dk, p.mm, p.fn, p.nv, p.lc, p.wl])].join("|");
    if (kC[k]) return kC[k];
    if (p.nv) return kC[k] = [5, 300];
    const ok = (K) => [0, 1, 2, 3].every((i) => ((g) => Math.abs(g.km - K) <= 1 && (K < (bv(p) >= 50 ? 90 : 40) || Object.keys(p.dk || {}).length || ((l) => !l || g.R.every((x) => x.g !== "e" || rk(p, x) <= rk(p, l) * (WB5() && bv(p) >= 50 ? 1.15 : 1) + (WB5() || K < 90 ? 1 : 0)))(g.R.find((x) => x.lg))))(gen(p, i, K)));
    let lo = 5, hi = WB5() ? 260 : 400;
    while (WB5() && hi > 10 && !ok(hi)) hi -= 5;
    while (lo < hi && !ok(lo)) lo += 5;
    if (!WB5()) for (let n = 0; n < 4 && lo > 4 && ok(lo - 1); n++) lo--;
    return kC[k] = [lo, Math.max(lo, hi)];
  }, maxK = (p) => ends(p)[1], minK = (p) => ends(p)[0], recK = (p) => {
    const v = bv(p), k = (v < 34 ? 20 : v < 39 ? 28 : v < 43 ? 35 : v < 47 ? 42 : v < 52 ? 50 : v < 58 ? 65 : v < 65 ? 90 : 120) * (p.dist === 42 ? 1.25 : p.dist === 21 ? 1.1 : p.dist === 5 ? 0.85 : 1), n = p.days.length;
    return Math.max(15, Math.round(k * (n <= 2 ? 0.55 : n === 3 ? 0.8 : n === 4 ? 1 : n === 5 ? 1.15 : 1.3) / 5) * 5);
  };
  const RGL = { 5: [780, 3e3, 10], 10: [1620, 6e3, 30], 21: [3480, 12600, 60], 42: [7200, 25200, 60] }, EX = { 5: [1080, 1200, 1500, 1800, 2100], 10: [2100, 2400, 2700, 3e3, 3600], 21: [5400, 6300, 7200, 8100, 9e3], 42: [10800, 12600, 14400, 16200, 18e3] }, xn = (d, v) => d < 21 ? v / 60 + "분" : d === 42 && v === 10800 ? "서브3" : clk(v).replace(/:00$/, "");
  const nmL = (p) => p.nv ? "5K 처음" : p.fn ? NM[p.dist] + " 완주" : `${NM[p.dist]} ${clk(p.goal)}`, defD = { 2: [2, 6], 3: [1, 3, 6], 4: [1, 3, 5, 6], 5: [1, 2, 3, 5, 6], 6: [0, 1, 2, 3, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] }, W7 = [6, 0, 1, 2, 3, 4, 5];
  const fixL = (p) => {
    const R2 = RGL[p.dist];
    if (p.ld !== p.dist || !p.goal || p.goal < R2[0] || p.goal > R2[1]) {
      p.ld = p.dist;
      p.ku = 0;
      const m = S.me9 || {};
      p.goal = m.now ? Math.max(R2[0], Math.min(R2[1], Math.floor(P9.tm(P9.DM[p.dist], P9.v0(P9.DM[m.dist], m.now)) / ST[p.dist]) * ST[p.dist])) : { 5: 1500, 10: 3e3, 21: 7200, 42: 14400 }[p.dist];
    }
    if (!p.days || p.days.length < 2 || !p.lt) {
      p.lt = 1;
      p.days = defD[4];
      if (!WB5() && recK(p) < 20) p.days = defD[3];
    }
    if (!p.long || !p.days.includes(p.long[0])) p.long = [p.days[p.days.length - 1]];
    if (!p.ku || !p.km) p.km = recK(p);
    if (!p.hu || !p.hard) p.hard = recH({ ...p, hard: [] });
    p.hard = p.hard.filter((d) => p.days.includes(d) && d !== p.long[0]);
    p.km = Math.max(10, Math.min(p.km, mxn(p, 7)));
    fitN(p);
    p.now = p.goal;
    p.kn = 1;
    return p;
  };
  const pcs = (p) => ["e", "t", "f", "r"].map((g) => {
    const b = P9.band(vdL(p), g, p.dist);
    return `<li><b>${TERM({ g })}</b><span>${P9.ms(b[0])}<i>~</i>${P9.ms(b[1])}</span></li>`;
  }).join("");
  const L2 = () => {
    const p = fixL(PL()), [lo, hi, q] = RGL[p.dist], st = ST[p.dist];
    return `<section class="k5 st5 q1 lv">${bk(1, p)}${topL(1)}<div class="k5h"><p class="up">${NM[p.dist]} 목표 기록</p><h1 class="tn" id="lvg">${clk(p.goal)}</h1></div><ul class="k5pc" id="lvp">${pcs(p)}</ul><div class="k5q lo"><div class="k5sl"><button class="ib" aria-label="느리게" ${a("lv1", st)}>${ic("minus", 22)}</button><input type="range" style="direction:rtl" min="${lo}" max="${hi}" step="${q}" value="${p.goal}" aria-label="맞출 기록" oninput="PG5.lvg(+this.value)" onchange="PG5.lvke()"><button class="ib" aria-label="빠르게" ${a("lv1", -st)}>${ic("plus", 22)}</button></div><div class="k5v ex">${EX[p.dist].map((v) => `<button class="${p.goal === v ? "on" : ""}" aria-pressed="${p.goal === v}" ${a("lv0", v)}>${xn(p.dist, v)}</button>`).join("")}<button ${a("lvn")}>아직</button></div></div><div class="k5b"><button class="k5go" ${a("qn9")}>다음</button></div></section>`;
  };
  A.lv0 = (v) => {
    const p = PL();
    p.goal = p.now = +v;
    p.ku = 0;
    p.hu = 0;
    re();
  };
  A.lvn = () => {
    const p = P();
    A.k5a(p.dist === 5 ? "go" : "fin");
    const q = P();
    q.kn = 0;
    q.now = 0;
    re();
  };
  const topL = top5;
  window.PG5.lvg = (v) => {
    const p = PL();
    p.goal = v;
    p.now = v;
    p.ku = 0;
    p.hu = 0;
    document.querySelector("#lvg").textContent = clk(v);
    document.querySelector("#lvp").innerHTML = pcs(p);
  };
  A.lv1 = (d) => {
    const p = PL(), R2 = RGL[p.dist];
    p.ku = 0;
    p.hu = 0;
    p.goal = Math.max(R2[0], Math.min(R2[1], p.goal + +d));
    p.now = p.goal;
    re();
  };
  const exK = (p) => {
    const k = recK(p), m = maxK({ ...p, days: defD[7], hu: 0, hard: [1, 3] });
    return [...new Set([0.6, 0.8, 1, 1.25, 1.6].map((f) => Math.max(10, Math.min(m, Math.round(k * f / 5) * 5))))];
  }, endN = (p, n) => {
    const q = { ...p, days: defD[n], long: [6], ht: {}, hm: {} };
    q.hard = recH(q);
    return ends(q);
  }, mxn = (p, n) => endN(p, n)[1], dayT = (p) => [3, 4, 5, 6, 7].map((n) => {
    const [e0, e1] = endN(p, n), no = e1 < p.km || e0 > p.km;
    return `<button class="${p.days.length === n ? "on" : ""}" ${no ? "disabled" : ""} aria-pressed="${p.days.length === n}" ${a("lvn7", n)}><b>${n}일</b><small>${no ? "" : Math.round(p.km / n) + "km"}</small></button>`;
  }).join("");
  const LK2 = () => {
    const p = fixL(PL()), mx2 = mxn(p, 7), k = recK({ ...p, days: defD[5] });
    return `<section class="k5 st5 q3 lv">${bk(3, p)}${topL(2)}<div class="k5h"><p class="up">한 주에</p><h1 class="tn"><span id="lvk">${p.km}</span><small>km</small></h1><p class="rc">${NM[p.dist]} ${clk(p.goal)} 추천 ${Math.round(k * 0.8 / 5) * 5}~${Math.round(k * 1.25 / 5) * 5}km</p></div><div class="k5q lo"><div class="k5sl"><button class="ib" aria-label="5km 줄이기" ${a("lvm", -5)}>${ic("minus", 22)}</button><input type="range" min="10" max="${mx2}" step="5" value="${p.km}" aria-label="주간 거리" oninput="PG5.lvkm(+this.value)" onchange="PG5.lvke()"><button class="ib" aria-label="5km 늘리기" ${a("lvm", 5)}>${ic("plus", 22)}</button></div><div class="k5v ex">${exK(p).map((v) => `<button class="${p.km === v ? "on" : ""}" aria-pressed="${p.km === v}" ${a("lvm", v, 1)}>${v}</button>`).join("")}</div><p class="k5lb">주 며칠</p><div class="k5dn" id="lvn">${dayT(p)}</div></div><div class="k5b"><button class="k5go" ${a("qn9")}>다음</button></div></section>`;
  };
  const setN = (p, n) => {
    p.days = defD[n];
    if (!p.days.includes(p.long[0])) p.long = [6];
    p.hu = 0;
    p.hard = recH(p);
  };
  A.lvn7 = (n) => {
    const p = PL();
    setN(p, +n);
    p.nu = 1;
    re();
  };
  const fitN = (p) => {
    if (p.nu && !WB5()) {
      const a2 = minK(p), b = maxK(p);
      if (p.km > b || p.km < a2) {
        const h2 = p.km > b;
        p.km = h2 ? b : a2;
        toast(`주 ${p.days.length}일은 ${h2 ? "최대" : "최소"} ${p.km}km예요`);
      }
      return;
    }
    const inn = (n) => {
      const e = endN(p, n);
      return e[0] <= p.km && p.km <= e[1];
    };
    if (maxK(p) < p.km || minK(p) > p.km) {
      const c = [3, 4, 5, 6, 7].filter(inn).sort((x, y) => Math.abs(x - p.days.length) - Math.abs(y - p.days.length))[0];
      if (c) setN(p, c);
      else if (p.km > mxn(p, 7)) p.km = mxn(p, 7), setN(p, 7);
      else p.km = Math.max(p.km, endN(p, 3)[0]), setN(p, 3);
    }
  };
  const w0L = (p) => {
    const t = T9.dw(TODAY);
    if (t === 6) return null;
    const av = [0, 1, 2, 3, 4, 5].filter((d) => d >= t), pk = !WB5() || p.nu ? p.days.filter((d) => d !== 6 && d >= t) : null;
    if (pk && !pk.length) return null;
    const n = pk ? pk.length : Math.max(1, Math.min(av.length, Math.ceil(p.days.length * av.length / 7)));
    let D = p.days.filter((d) => d !== 6 && d >= t);
    while (D.length > n) D.pop();
    while (D.length < n) {
      const c = av.filter((d) => !D.includes(d)).map((d) => [D.length ? Math.min(...D.map((x) => Math.abs(x - d))) : d === t ? 9 : 1, d]).sort((x, y) => y[0] - x[0] || x[1] - y[1])[0];
      D.push(c[1]);
    }
    D.sort((x, y) => x - y);
    const q = { ...p, days: D, long: [D[D.length - 1]], hard: [], hu: 1, ht: {}, hm: {} };
    delete q.w0;
    const h2 = D.filter((d) => q.long[0] - d >= 2);
    q.hard = n > 1 && h2.length ? [h2[0]] : [];
    q.km = Math.max(5, Math.round(p.km * (pk ? pk.length / p.days.length : av.length / 7) / 5) * 5);
    q.km = Math.max(minK(q), Math.min(q.km, maxK(q)));
    if (p.long[0] === 6 && q.long[0] >= 4 && n > 1) {
      const g = gen(q, 0), l = g.R.find((x) => x.lg), k = rk(q, l), c = Math.max(3, Math.min(k, Math.ceil(q.km / n) + 1));
      if (c < k) {
        q.dk = { [q.long[0]]: c };
        q.km = Math.max(minK(q), Math.min(q.km, maxK(q)));
      }
    }
    return q;
  };
  const w0k = (p) => [p.km, p.days, p.hard, p.long, p.rt, p.lk, p.goal, JSON.stringify([p.ht, p.hm])].join("|"), setW0 = (p) => {
    const k = w0k(p);
    if (p.wk0 !== k) {
      p.wk0 = k;
      p.w0 = w0L(p);
    }
  };
  const SN = { e: "이지", l: "롱런", t: "템포", f: "인터벌", h: "힐", r: "페이스" }, E5 = { d: null, i: null, p: null, w: 0 }, cp = () => E5.p || (E5.w === 0 && !PL().no0 ? PL().w0 : PL()), en = () => {
    if (!E5.p && K9.M.q === 3 && E5.w === 0 && PL().w0) {
      const p = PL();
      p.wk0 = w0k(p);
    }
    re();
  };
  const adj = (p) => [lgD(p), ...p.hard].some((d, q, A5) => A5.some((y) => y !== d && Math.min((d - y + 7) % 7, (y - d + 7) % 7) === 1 && !(p.hard.length > 2 && p.days.length > 5 && (lgD(p) === d && (d - y + 7) % 7 === 1 || lgD(p) === y && (y - d + 7) % 7 === 1))));
  const wkV = (p, i) => {
    const g = gen(p, i), d = E5.d, ty = (x) => x === lgD(p) ? "l" : p.hard.includes(x) ? "h" : p.days.includes(x) ? "e" : "x";
    const lo_ = E5.p ? T9.ks7(LP(), i) : null, t7 = T9.dw(TODAY), old = (q) => E5.p ? lo_[W7.indexOf(q)] < TODAY : E5.w === 0 && t7 !== 6 && (q === 6 || q < t7);
    return `<div class="k5w7">${W7.map((q) => {
      const n = WD[q], x = g.R.find((z) => z.d === q), t = ty(q);
      return `<button class="c-${t} ${d === q ? "sel" : ""} ${old(q) ? "pa" : ""}" ${old(q) ? "disabled" : ""} aria-pressed="${d === q}" aria-label="${n}요일 ${x ? TERM(x) + " " + Math.round(kmr(p, x)) + "km" : "휴식일"}" ${a("lv7", q)}><span>${n}</span><b>${x ? Math.round(kmr(p, x)) : ""}</b><small>${x ? SN[x.g] : "휴식"}</small></button>`;
    }).join("")}</div><div class="k5pn">${d == null ? `<div class="k5ln"><span>비율</span>${((R2) => {
      let mx2 = -9;
      return `<div class="k5v">${RTO.map(([v, n]) => {
        const f = R2(v), no = f < mx2 + 3 && rto(p) !== v;
        mx2 = Math.max(mx2, f);
        return `<button class="${rto(p) === v ? "on" : ""} ${no ? "no" : ""}" aria-pressed="${rto(p) === v}" ${no ? a("lvrn") : a("lvr", v)}>${n}</button>`;
      }).join("")}</div>`;
    })((v) => {
      const q = { ...p, rt: v };
      if (!p.hu) q.hard = recH(q);
      return gen(q, i).fast;
    })}</div><div class="k5ln"><span>롱런</span>${tb5(LK, p.lk || "e", "lvlk")}</div>` : `<div class="k5v ty">${[["x", "쉬기"], ["e", "이지런"], ["h", "빠르게"], ["l", "롱런"]].map(([k, n]) => `<button class="${ty(d) === k ? "on" : ""}" aria-pressed="${ty(d) === k}" ${a("lvy", k)}>${n}</button>`).join("")}</div>${ty(d) === "h" ? ((x) => `<div class="k5ln">${tb5([["t", "템포런"], ["f", "인터벌"], ["h", "힐"], ["r", "레이스페이스"]], x.g, "lvht")}</div><div class="k5ln">${tb5([[0, "자동"], [40, "40분"], [50, "50분"], [60, "60분"], [75, "75분"], [90, "90분"]], (p.hm || {})[d] || 0, "lvhm")}</div>`)(g.R.find((z) => z.d === d) || {}) : ty(d) === "l" ? `<div class="k5ln">${tb5(LK, p.lk || "e", "lvlk")}</div>` : ""}`}</div><p class="k5rt">편하게 <b>${100 - g.fast}%</b>빠르게 <b>${g.fast}%</b>${adj(p) ? "<em>힘든 날 연달아</em>" : rto(p) >= 0.4 && p.km > 40 ? "<em>많이 힘든 비율</em>" : ""}</p>`;
  };
  A.lv7 = (q) => {
    E5.d = E5.d === +q ? null : +q;
    re();
  };
  A.lvy = (k) => {
    const p = cp(), d = E5.d, D = p.days, H = p.hard, L = p.long[0];
    p.kp && delete p.kp[d];
    {
      const T = { ...p.ht || {} };
      gen(p, Math.max(0, E5.i || 0)).R.forEach((x) => {
        if (H.includes(x.d)) T[x.d] = T[x.d] || x.g;
      });
      p.ht = T;
    }
    if (k === "x") {
      if (D.length <= 1) return toast("1일 이상 선택해 주세요");
      p.days = D.filter((x) => x !== d);
      p.hard = H.filter((x) => x !== d);
      if (L === d) {
        p.long = [p.days.filter((x) => !p.hard.includes(x)).pop() ?? p.days[p.days.length - 1]];
        p.hard = p.hard.filter((x) => x !== p.long[0]);
      }
    } else {
      if (!D.includes(d)) p.days = [...D, d].sort((x, y) => x - y);
      if (k === "h") {
        if (d === L) {
          const e = p.days.filter((x) => x !== d && !H.includes(x)).pop();
          if (e == null) return toast("롱런 할 날이 있어야 해요");
          p.long = [e];
        }
        if (!H.includes(d)) {
          if (H.length >= 3) return toast("빠른 날은 최대 3일이에요");
          if (H.length && p.days.filter((x) => x !== d && x !== p.long[0] && !H.includes(x)).length < 1) return toast("이지런 할 날이 하루는 있어야 해요");
          p.hard = [...H, d].sort((x, y) => x - y);
        }
      } else if (k === "l") {
        if (p.nb || p.n1) {
          delete p.nb;
          delete p.n1;
          delete p.nl;
        }
        p.long = [d];
        p.hard = H.filter((x) => x !== d);
      } else {
        if (d === L) {
          const e = p.days.filter((x) => x !== d && !H.includes(x)).pop();
          if (e == null) return toast("롱런 할 날이 있어야 해요");
          p.long = [e];
        }
        p.hard = H.filter((x) => x !== d);
      }
    }
    p.hu = 1;
    const m = maxK(p), m0 = minK(p);
    if (p.km > m) {
      p.km = m;
      toast(`주 ${p.days.length}일은 최대 ${m}km예요`);
    } else if (p.km < m0) {
      p.km = m0;
      toast(`주 ${p.days.length}일은 ${m0}km부터`);
    }
    en();
  };
  const L3b = (p, i, t, cta) => {
    const E = E5.p, L0 = !E && PL();
    return `<section class="k5 st5 q3 lv ${E ? "ed" : ""}">${bk(3, p)}${t}<div class="k5h">${E ? `<p class="up">${i === T9.wkN(LP()) ? "이번 주" : ((k) => T9.span(k[0], k[6]))(T9.ks7(LP(), i))}</p>` : L0.w0 ? `<div class="k5v wsel">${[[0, "이번 주"], [1, "다음 주부터"]].map(([k, n]) => `<button class="${E5.w === k ? "on" : ""}" aria-pressed="${E5.w === k}" ${a("lvw", k)}>${n}</button>`).join("")}</div>` : '<p class="up">한 주</p>'}<div class="lvkm"><h1 class="tn"><span id="lvk">${((k) => Math.abs(k - p.km) < 1.5 ? p.km : Math.round(k))(gen(p, Math.max(0, i)).km)}</span><small>km</small></h1><button class="ib" aria-label="5km 줄이기" ${a("lvm", -5)}>${ic("minus", 24)}</button><button class="ib" aria-label="5km 늘리기" ${a("lvm", 5)}>${ic("plus", 24)}</button></div></div><div class="k5q lo d3"><div id="lvl">${wkV(p, Math.max(0, i))}</div></div><div class="k5b">${cta}</div></section>`;
  };
  A.lvht = (k) => {
    const p = cp();
    p.ht = { ...p.ht || {}, [E5.d]: k };
    p.hu = 1;
    en();
  };
  A.lvhm = (m) => {
    const p = cp();
    p.hm = { ...p.hm || {}, [E5.d]: +m };
    p.hu = 1;
    p.km = Math.max(minK(p), Math.min(p.km, maxK(p)));
    en();
  };
  A.lvrn = () => toast("더 늘릴 수 없어요");
  A.lvw = (k) => {
    E5.w = +k;
    E5.d = null;
    re();
  };
  A.lvr = (v) => {
    const p = cp();
    p.rt = +v;
    if (!E5.p) {
      PL().rt = +v;
    }
    if (!p.hu) p.hard = recH(p);
    p.km = Math.max(minK(p), Math.min(p.km, maxK(p)));
    en();
  };
  A.lvlk = (k) => {
    const q = cp(), fz = !WB5() && E5.p && !q.nv;
    if (fz) fzk(q, E5.i);
    q.lk = k;
    if (!E5.p) PL().lk = k;
    if (!WB5() && k !== "e" && !(rto(q) > 0) && !q.nv) {
      q.rt = 0.1;
      if (!fz) q.km = lim(q, q.km);
      toast("롱런 뒤쪽만 빠르게");
    }
    en();
  };
  const L3 = () => {
    if (E5.p) {
      E5.p = null;
      E5.d = null;
    }
    const p = fixL(PL());
    setW0(p);
    if (!p.w0) E5.w = 1;
    else if (E5.w == null) E5.w = 0;
    return L3b(cp(), -1, topL(3), `<button class="k5go" ${a("lvs")}>${((q) => {
      const t = T9.dw(TODAY), now = E5.w === 0 || !PL().w0, D = q.days.map((d) => [(d - t + 7) % 7, d]).sort((x, y) => x[0] - y[0])[0];
      return !now ? "다음 주부터" : D[0] === 0 ? "오늘부터" : D[0] === 1 ? "내일부터" : WD[D[1]] + "요일부터";
    })(cp())} 시작</button>`);
  };
  window.PG5.lvkm = (v) => {
    const q3 = E5.p || K9.M.q === 3, p = q3 ? cp() : PL();
    p.km = v;
    p.ku = 1;
    if (!q3) fitN(p);
    if (!p.hu) p.hard = recH(p);
    const q = (s) => document.querySelector(s);
    q("#lvk").textContent = p.km;
    q("#lvl") && (q("#lvl").innerHTML = wkV(p, Math.max(0, E5.i || 0)));
    q("#lvn") && (q("#lvn").innerHTML = dayT(p));
  };
  window.PG5.lvke = () => en();
  A.lvm = (d, s) => {
    const q3 = E5.p || K9.M.q === 3, p = q3 ? cp() : PL(), n = s === 1 || s === "1" ? +d : p.km + +d, m = q3 ? maxK(p) : mxn(p, 7);
    if (n > m) return toast(`최대 ${m}km예요`);
    if (q3 && n < minK(p)) return toast(`주 ${p.days.length}일은 ${minK(p)}km부터`);
    p.km = Math.max(q3 ? 5 : 10, n);
    p.ku = 1;
    if (!q3) fitN(p);
    if (!p.hu) p.hard = recH(p);
    en();
  };
  R.lve = () => L3b(E5.p, E5.i, `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div>`, `<div class="k52"><button class="k5go" ${a("lvo", 0)}>이 주만</button><button class="k5go gh" ${a("lvo", 1)}>앞으로 계속</button></div>`);
  A.lvc = () => {
    const pr = LP(), i = T9.W9.i;
    E5.i = i;
    E5.d = null;
    E5.p = JSON.parse(JSON.stringify(pw(pr, i)));
    document.querySelector("#toast").className = "";
    document.querySelector("#app").style.removeProperty("--toh");
    go("lve");
  };
  A.lvo = (f) => {
    const pr = LP(), s = T9.snap(), i = E5.i, { km, days, hard, long, rt, lk, ht, hm, hi, dk, run, mn, mm, fz } = E5.p, o = { km, days, hard, long, rt, lk, ht, hm, hi, dk, run, mn, mm, fz };
    pr.wk = pr.wk || {};
    if (+f) {
      Object.assign(pr.p, o, { n: days.length });
      for (const q in pr.wk) if (+q >= i && (+q === i || !pr.wk[q].fx)) delete pr.wk[q];
    } else pr.wk[i] = { ...o, fx: 1, ...rfs(pr, i) };
    E5.p = null;
    E5.d = null;
    blk(pr, +f ? i : i, +f ? 0 : i + 1);
    T9.fill9(pr);
    A.back();
    T9.say9(`주간 ${pr.p.nv ? gen({ ...pr.p, ...o }, i).km + "분" : (!WB5() && window.WK7 ? WK7.wt(LP(), i) : km) + "km"}`, T9.undo(s));
  };
  const offd = (pr, k) => !!(pr.off && k >= pr.off[0] && k < pr.off[1]);
  const bK = (pr, i) => {
    for (let j = i - 1; j >= 0; j--) {
      const o = (pr.wk || {})[j];
      if (o && o.ks) return (pr.kn9 || {})[j] || o.ks; // kn9: 사람이 정한 숫자. ks 는 이미 더 뛴 만큼 뺀 것이라 다음 주들이 물려받으면 안 된다(566)
    }
    return pr.p.km;
  }, rcw = (pr, i) => pr.p.nv ? 0 : ((ks) => rcs().filter((r) => ks.includes(r.d)).reduce((t, r) => t + Math.round(r.k.includes(pr.p.dist) ? pr.p.dist : Math.max(...r.k)) || 0, 0))(T9.ks7(pr, i)), rx7 = (pr, i, o, rc) => {
    const ks = T9.ks7(pr, i), was = o.rc || 0, T = o.ks || (o.km == null || o.ih || o.au ? bK(pr, i) : o.km + was), q = { ...pr.p, ...was ? {} : o.days ? { days: o.days, long: o.long, hard: o.hard, rt: o.rt } : {} };
    q.km = T;
    ["dk", "mm", "hm", "fz", "ev", "kp", "nl", "jg", "eq"].forEach((n2) => {
      delete q[n2];
    });
    if (!rc) return q;
    const rd = rcs().filter((r) => ks.includes(r.d)).map((r) => r.d), dn = (k) => (Plan.d[k] || []).filter((x) => x.k === "run" && x.done && !x.race), kd = (d) => ks[W7.indexOf(d)], sm = ks.filter((k) => !rd.includes(k)).reduce((t, k) => t + dn(k).reduce((a2, x) => a2 + Math.round(kv(x)), 0), 0), far = (d) => Math.min(...rd.map((k) => Math.abs(pd(k) - pd(kd(d)))));
    const rest = Math.max(0, Math.round(T) - rc - sm), D = (q.days || []).filter((d) => !rd.includes(kd(d)) && kd(d) >= TODAY && !dn(kd(d)).length).sort((a2, b) => far(b) - far(a2) || a2 - b), n = Math.min(D.length, Math.floor(rest / 3)), V = D.slice(0, n).sort((a2, b) => a2 - b);
    q.days = V;
    q.n = n;
    q.hard = [];
    q.hu = 1;
    q.long = n ? [V[n - 1]] : [];
    q.kp = n ? { [V[n - 1]]: "e" } : {};
    q.dk = {};
    V.forEach((d, j) => q.dk[d] = Math.floor(rest / n) + (j < rest % n ? 1 : 0));
    q.km = n ? rest : 0;
    q.rx = 1;
    return q;
  };
  const pw = (pr, i) => {
    {
      const o2 = (pr.wk || {})[i] || {}, rc = rcw(pr, i);
      if (!pr.p.nv && (rc !== (o2.rc || 0) || rc && o2.km == null)) return rx7(pr, i, o2, rc);
    }
    const o = (pr.wk || {})[i] || {}, q = { ...pr.p, ...o, wn: Math.floor(pd(T9.ks7(pr, i)[0]) / 6048e5 + 0.5) % 12 }, R2 = [], ks = T9.ks7(pr, i);
    if (!V4(pr, i)) q.o4 = 1;
    if (o.km == null) {
      if (!q.nv) q.km = o.ks || bK(pr, i);
      const f = Math.min(rcf(pr, i), off5(pr, ks));
      if (f < 1) q.km = Math.max(5, Math.round(q.km * f));
    } else {
      const f = Math.min(1, off5(pr, ks) / (o.of || 1), rcf(pr, i) / (o.rf || 1));
      if (f < 1) {
        q.km = Math.max(5, Math.round(q.km * f));
        ["dk", "mm", "hm", "fz"].forEach((n) => {
          delete q[n];
        });
      }
    }
    if (!q.nv && R2.length && !WB5()) {
      const nl = W7.filter((d) => R2.some((x) => {
        const n = Math.round((pd(ks[W7.indexOf(d)]) - pd(x.d)) / 864e5);
        return n > 0 && n <= 7;
      }));
      if (nl.length) q.nl = nl;
    }
    if (!q.nv && !WB5()) {
      const of = pr.off, n = of ? Math.round((pd(of[1]) - pd(of[2] || of[0])) / 864e5) : 0, e = n >= 5 ? T9.kn(ofr(pr), n >= 28 ? 14 : n >= 7 ? 7 : 2) : "", z = W7.filter((d) => (q.nb || []).includes(d) || (q.n1 || []).includes(d) || e && ks[W7.indexOf(d)] >= of[1] && ks[W7.indexOf(d)] < e);
      if (z.length) q.nl = [.../* @__PURE__ */ new Set([...q.nl || [], ...z])];
    }
    if (!q.nv && R2.length) {
      const gap = (k) => R2.map((x) => {
        const n = Math.round((pd(x.d) - pd(k)) / 864e5), m = Math.max(...x.k);
        return n < 0 && m >= 21 && !WB5() ? n * 7 / (m >= 42 ? 14 : 10) : n;
      }), kd = (d) => ks[W7.indexOf(d)], rd = q.days.filter((d) => gap(kd(d)).includes(0));
      if (rd.length && q.days.length > rd.length) {
        q.days = q.days.filter((d) => !rd.includes(d));
        q.n = q.days.length;
        q.hard = (q.hard || []).filter((d) => !rd.includes(d));
        ["ht", "hm", "dk", "mm"].forEach((n) => {
          if (q[n]) {
            q[n] = { ...q[n] };
            rd.forEach((d) => delete q[n][d]);
          }
        });
        if (rd.includes((q.long || [])[0])) {
          const E = q.days.filter((d) => !q.hard.includes(d) && !gap(kd(d)).some((n) => n >= 0 && n <= 2 || n < 0 && n >= -3));
          q.long = [(E.length ? E : q.days)[(E.length ? E : q.days).length - 1]];
        }
      }
      if ((!o.fx || !WB5() && rcf(pr, i) < (o.rf || 1) - 0.01) && (q.hard || []).some((d) => gap(kd(d)).some((n) => n <= 2 && n >= -7))) {
        q.hard = q.hard.filter((d) => !WB5() && "tfhr".includes((q.kp || {})[d] || "-") || !gap(kd(d)).some((n) => n <= 2 && n >= -7));
        q.hu = 1;
      }
    }
    if (0) {
      const L = q.long[0], bf = [1, 2, 3].map((n) => {
        const w = pr.W[i - n], r = w && w.R.find((x) => x.lg);
        return r ? rk(pr.p, r) : 0;
      }), mx5 = Math.max(...bf);
      if (mx5 && (q.dk || {})[L] == null) {
        const x = gen(q, i, Math.max(minK(q), Math.min(q.km, maxK(q)))).R.find((r) => r.lg);
        if (x && rk(q, x) > mx5 + 3) q.dk = { ...q.dk || {}, [L]: mx5 + 3 }, q.lc = 1;
      }
    }
    if (q.nv && pr.run0 && pr.off && ks[6] < pr.off[1]) q.run = pr.run0;
    return q;
  };
  const wid = (pr, k) => Math.floor((pd(k) - pd(T9.w0(pr)) + 36e5) / 6048e5), rdy = (pr, k) => (((pr.wk || {})[wid(pr, k)] || {}).days || pr.p.days || []).includes(T9.dw(k)), ofr = (pr) => {
    const o = pr.off;
    if (!o) return "";
    if (WB5()) return o[1];
    for (let z = 0; z < 14; z++) {
      const k = T9.kn(o[1], z);
      if (rdy(pr, k)) return k;
    }
    return o[1];
  }, one5 = (pr, k) => {
    let n = 0;
    for (let z = k; wid(pr, z) === wid(pr, k); z = T9.kn(z, 1)) if (rdy(pr, z)) n++;
    return WB5() ? n <= 1 : T9.dw(k) !== 6;
  };
  const off5 = (pr, ks) => {
    return 1;
    const o = pr.off;
    if (!o) return 1;
    if (!WB5()) {
      const n2 = Math.round((pd(o[1]) - pd(o[2] || o[0])) / 864e5);
      if (n2 < 7) return 1;
      const r = ofr(pr), i = wid(pr, ks[3]), c = wid(pr, r), F = n2 >= 28 ? [0.5, 0.5, 0.75] : n2 >= 14 ? [0.5, 0.75] : [0.67];
      return i < c ? 1 : i === c ? F[0] : F[i - c - (one5(pr, r) ? 1 : 0)] || 1;
    }
    const n = Math.round((pd(o[1]) - pd(o[2] || o[0])) / 864e5);
    if (n < 7) return 1;
    const g = Math.round((pd(ks[6]) - pd(o[1])) / 864e5);
    return g >= 0 && g < 7 ? n >= 14 ? 0.5 : 0.67 : g >= 7 && g < 14 && n >= 14 ? 0.75 : 1;
  };
  const rcs = () => {
    try {
      return RL().filter((x) => !x.nd && S.races.includes(x.n)).map((x) => ({ d: x.d, n: x.n, i: RACES.indexOf(x), k: typeof rdi === "function" ? rdi(x) : [10] }));
    } catch {
      return [];
    }
  }, rcf = (pr, i) => {
    return 1;
    const R2 = rcs();
    if (!R2.length) return 1;
    const ks = T9.ks7(pr, i);
    return ks.reduce((t, k) => t + Math.min(1, ...R2.map((x) => {
      const n = Math.round((pd(x.d) - pd(k)) / 864e5), big = Math.max(...x.k) >= 21;
      return n === 0 ? 0 : n > 0 && n <= 7 ? 0.5 : n > 7 && n <= 14 && big ? 0.7 : n > 14 && n <= 21 && !WB5() && Math.max(...x.k) >= 42 && V4(pr, i) ? 0.8 : n < 0 && n >= -(WB5() || !big ? 7 : Math.max(...x.k) >= 42 ? 14 : 10) ? 0.5 : 1;
    })), 0) / 7;
  };
  window.PG5.place = (pr, i) => {
    const ks = T9.ks7(pr, i), lo = pr.start > TODAY ? pr.start : TODAY, O = /* @__PURE__ */ new Set(), C = pr.cut || [];
    for (const k in Plan.d) Plan.d[k].forEach((x) => {
      if (T9.mine(pr, x) && (x.done || x.hd || k < TODAY)) O.add(x.o);
    });
    return pr.W[i].R.filter((r) => ks[W7.indexOf(r.d)] >= lo && !offd(pr, ks[W7.indexOf(r.d)]) && !(Plan.d[ks[W7.indexOf(r.d)]] || []).some((x) => x.sw && x.jm != null) && !T9.runs(ks[W7.indexOf(r.d)]).some((x) => T9.mine(pr, x) && (x.done || x.hd))).map((r) => ({ k: ks[W7.indexOf(r.d)], r }));
  };
  const blk = (pr, i0, i1) => {
    const N = i1 || Math.max(pr.W.length, i0 + 8);
    for (let i = i0; i < N; i++) {
      const q = pw(pr, i), g = gen(q, i, !(q.days || []).length || q.kp && q.dk && (((pr.wk || {})[i] || {}).rc || q.rx) ? q.km : !WB5() && q.fz && q.fz.K === q.km ? q.km : Math.max(minK(q), Math.min(q.km, maxK(q))));
      const K7 = T9.ks7(pr, i);
      {
        const o = pr.off, n = o ? Math.round((pd(o[1]) - pd(o[2] || o[0])) / 864e5) : 0, e2 = n >= (WB5() ? 4 : 5) ? T9.kn(ofr(pr), !WB5() && n >= 28 ? 14 : n >= 7 ? 7 : 2) : "", RC = [];
        if (!q.nv) g.R = g.R.map((r) => {
          const k = K7[W7.indexOf(r.d)];
          if (!"tfhr".includes(r.g) || !WB5() && q.kp && q.kp[r.d] === r.g) return r;
          const so = e2 && k >= o[1] && k < e2 || RC.some((x) => {
            const z = Math.round((pd(x.d) - pd(k)) / 864e5);
            return z === 1 || z === 2 || !WB5() && z < 0 && -z <= ((m) => m >= 42 ? 14 : m >= 21 ? 10 : 7)(Math.max(...x.k));
          });
          if (!so) return r;
          const y = { ...r, g: "e" };
          delete y.i;
          return fitm(q, y, rk(q, r));
        });
      }
      g.R = g.R.map((r) => r.lg && (WB5() || (q.kp || {})[r.d] !== "l") && [].some((x) => {
        const n = Math.round((pd(K7[W7.indexOf(r.d)]) - pd(x.d)) / 864e5);
        return n > 0 && n <= 7;
      }) ? { ...r, lg: 0, g: "e" } : r);
      pr.W[i] = { R: g.R, ez: false, lm: g.lm, H: (pr.W[i] || {}).H };
    }
    pr.p.max = Math.max(...pr.W.map((w) => w.lm || 0));
    pr.cut = (pr.cut || []).filter((c) => +String(c).split(".")[0] < i0);
  };
  A.lvs = () => {
    const s = T9.snap(), nm = T9.st9().L.some((x) => x.lv && !x.df && x.st === "on") && NM7.clear(), // 있던 계획을 새로 짤 때만
      p = fixL(PL()), z = T9.st9(), pr = { id: ++z.n, lv: 1, name: nmL(p), st: "on", start: E5.w === 1 && p.w0 ? T9.kn(TODAY, 6 - T9.dw(TODAY)) : TODAY, p: { ...P(), ...p.nv || p.fn ? {} : { can: 60 }, ...p, w0: void 0, L: void 0, kn: 1, now: p.goal, n: p.days.length }, W: [], ov: {}, wk: p.w0 && E5.w !== 1 ? { 0: (({ km, days, hard, long, rt, lk, ht, hm, dk }) => ({ km, days, hard, long, rt, lk, ht, hm, dk, fx: 1 }))(p.w0) } : {}, hs: [[TODAY, p.goal]] };
    z.L.filter((x) => x.lv && x.st === "on").forEach((x) => {
      x.st = "done";
      x.res = nmL(x.p);
    });
    z.L.unshift(pr);
    blk(pr, 0);
    K9.M.p = null;
    T9.fill9(pr);
    stack.length = 1;
    TS.t = "prog";
    re();
    T9.say9(`${nmL(p)} 훈련 시작`, () => {
      while (stack.length > 1) stack.pop();
      T9.undo(s)();
    });
  };
  const LP = () => T9.pr9(T9.W9.id);
  A.lvt = (d) => {
    const pr = LP(), s = T9.snap(), R2 = RGL[pr.p.dist], g = Math.max(R2[0], Math.min(R2[1], pr.p.goal + +d));
    if (g === pr.p.goal) return;
    pr.p.goal = pr.p.now = g;
    pr.name = nmL(pr.p);
    const L = pr.hs = pr.hs || [];
    L.length && L[L.length - 1][0] === TODAY ? L[L.length - 1][1] = g : L.push([TODAY, g]);
    blk(pr, T9.wkN(pr));
    T9.fill9(pr);
    T9.redo();
    const b = P9.band(vdL(pr.p), "e", pr.p.dist);
    T9.say9(`${clk(g)} 페이스로 변경했어요. 이지런 ${P9.ms(b[0])}`, T9.undo(s));
  };
  const wkm = (pr, L) => Math.round(L.reduce((x, z) => x + (z.x.k !== "run" ? 0 : kv(z.x)), 0));
  const kv = (x) => {
    if (x.k !== "run" || x.race) return 0;
    const pr = T9.on9(), nv = pr && pr.p.nv;
    if (nv) return x.done ? x.did || x.m : x.m;
    if (x.nk) return 0; // 위치 없이 시간만 잰 러닝(571): 보이는 날(RX8)에만 붙는 표시다. 계획의 셈은 그대로
    if (x.done && x.dk) return x.dk;
    if (x.kx && x.kq === x.m && !(x.done && x.did && x.did !== x.m)) return x.kx; // 손으로 적은 거리는 그대로(374)
    if (x.jk) return x.jk;
    const o = T9.pr9(x.pid) || (!WB5() && pr && pr.lv && !x.done ? pr : null);
    return o && o.lv && (x.g || !WB5() && !x.done) && x.g !== "w" ? x.done && x.did ? ((v) => v >= 1 ? Math.round(v) : v)(kmr(o.p, { ...x, m: x.did })) : rk(o.p, x) : x.done ? kmx(x) : Math.round(kmx(x));
  };
  A.lvf = (u, v) => {
    T9.F9(u)[2].fe = +v;
    T9.redo();
  };
  const tip = (pr) => {
    const H = [];
    for (const k of Object.keys(Plan.d).sort()) if (k <= TODAY) Plan.d[k].forEach((x) => {
      if (T9.mine(pr, x) && x.done && "tfrh".includes(x.g)) H.push(x);
    });
    const l = H.slice(-2), t = (pr.hs || []).slice(-1)[0], w = t ? Math.floor((pd(TODAY) - pd(t[0])) / 6048e5) : 0, s = ST[pr.p.dist];
    if (l.length === 2 && l.every((x) => x.fe === 3 && !x.fu)) return [s, `페이스 낮추기 추천`, gto(pr, s)];
    if (w >= 4 && !l.some((x) => x.fe === 3)) return [-s, `페이스 올리기 추천`, gto(pr, -s)];
    return null;
  };
  const gto = (pr, s) => {
    const g = (s < 0 && !WB5() && pr.p.r || pr.p.goal) + s;
    if (WB5()) return clk(g) + "로";
    const h2 = Math.floor(g / 3600), m = Math.floor(g % 3600 / 60), z = Math.round(g % 60);
    return `${NM[pr.p.dist]} ${[h2 ? h2 + "시간" : "", m ? m + "분" : "", z ? z + "초" : ""].filter(Boolean).join(" ")}${z ? "로" : "으로"}`;
  };
  const stp = (d, g) => d === 42 ? g < 14400 ? 60 : 120 : [5, 10, 15, 30, 60, 120, 180, 300].reduce((p, v) => Math.abs(v - g * 0.02) < Math.abs(p - g * 0.02) ? v : p);
  const LV = (pr, hm) => {
    const W9 = T9.W9;
    W9.id = pr.id;
    const c = T9.wkN(pr);
    if (pr.W.length < c + 6) {
      blk(pr, Math.max(c + 1, pr.W.length));
      T9.fill9(pr);
    }
    if (W9.i == null || W9.i >= pr.W.length) W9.i = c;
    const i = W9.i, ks = T9.ks7(pr, i), L = T9.its(pr, i).filter((z) => !z.x.sk).sort((p, q) => p.k < q.k ? -1 : 1), st = stp(pr.p.dist, pr.p.goal), t = i === c ? tip(pr) : null;
    return `<section class="k5 st5 wk5 lv ${hm ? "hm5" : ""}">${bk(1, pr.p)}${hm ? `<div class="k5t">${T9.tabs("prog")}</div>` : `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="pk5n"></b><button class="ib" aria-label="멈추기, 끝내기, 지우기" ${a("pm9", pr.id)}>${ic("more", 22)}</button></div>`}
<div class="lvh2"><p>${NM[pr.p.dist]} 목표</p><div class="gh5m"><b class="${clk(pr.p.goal).length > 5 ? "l7" : ""}">${clk(pr.p.goal)}</b><span class="f1"></span><button class="ib" aria-label="${clk(pr.p.goal + st)}로 느리게" ${a("lvt", st)}>${ic("minus", 24)}</button><button class="ib" aria-label="${clk(pr.p.goal - st)}로 빠르게" ${a("lvt", -st)}>${ic("plus", 24)}</button></div></div>
${t ? `<button class="lvtp" ${a("lvt", t[0])}><span>${t[1]}</span><b>${t[2]}</b></button>` : ""}
<div class="lvw"><button class="ib" aria-label="지난주" ${i ? a("wi9", i - 1) : "disabled"}>${ic("back", 20)}</button><b>${i === c ? "이번 주" : i === c + 1 ? "다음 주" : T9.span(ks[0], ks[6])}</b><button class="ib nx" aria-label="다음 주" ${i < c + 5 ? a("wi9", i + 1) : "disabled"}>${ic("back", 20)}</button><span></span>${i >= c ? `<button class="km" aria-label="이 주 거리와 요일 바꾸기" ${a("lvc")}>${((d) => d ? `<u>${d}</u><i>/</i>` : "")(Math.round(L.filter((z) => z.x.done && z.x.k === "run").reduce((t2, z) => t2 + (z.x.dk || kmr(pr.p, z.x) * ((z.x.did || z.x.m) / z.x.m)), 0)))}${wkm(pr, L)}<small>km</small>${ic("sliders", 20)}</button>` : `<em>${wkm(pr, L)}<small>km</small></em>`}</div>
<ul class="pk5l d7">${ks.map((k) => {
      const Q = L.filter((z) => z.k === k);
      return Q.length ? Q.map((z) => row5(pr, z)).join("") : k < TODAY ? "" : `<li class="pk50 ${k < TODAY ? "ps" : k === TODAY ? "pktd" : ""}" data-k="${k}"><span class="pkd"><b>${wd1(k)}</b><small>${+k.slice(8)}</small></span><span>${WB5() ? "휴식" : "휴식일"}</span></li>`;
    }).join("")}</ul>
<div class="pk5f"><button ${a("lvc")}>${ic("cal", 20)}이 주 바꾸기</button><button ${a("k5rq")}>${ic("moon", 20)}훈련 쉬기</button>${hm ? `<button ${a("pm9", pr.id)}>${ic("more", 20)}더 보기</button>` : ""}</div></section>`;
  };
  const swp = (u, k) => {
    const f = T9.F9(u), k0 = f[0], s = T9.snap(), v = (T9.pr9(f[2].pid) ? T9.its(T9.pr9(f[2].pid), T9.W9.i) : []).find((z) => z.k === k && z.x.u !== u && z.x.k === "run" && !z.x.done && !z.x.sk);
    T9.put9(u, k);
    if (v) T9.put9(v.x.u, k0);
    const hot = T9.risk(T9.F9(u)[2], k) || v && T9.risk(T9.F9(v.x.u)[2], k0);
    T9.say9(v ? `${wd1(k0)}요일과 ${wd1(k)}요일을 맞바꿨어요` : hot && WB5() ? `${wd1(k)}요일로 이동했어요. 빠른 날 연속` : `${wd1(k)}요일로 이동했어요`, T9.undo(s), v ? void 0 : ["앞으로 계속", () => {
      const pr = T9.pr9(f[2].pid), o = T9.dw(k0), n = T9.dw(k);
      if (!pr || !pr.lv) return;
      const mp = (L) => [...new Set((L || []).map((q2) => q2 === o ? n : q2))].sort((a2, b) => a2 - b), q = pr.p;
      q.days = mp(q.days);
      q.hard = mp(q.hard);
      q.long = mp(q.long);
      q.n = q.days.length;
      blk(pr, T9.W9.i + 1);
      T9.fill9(pr);
      T9.redo();
      T9.say9(`앞으로 ${wd1(k)}요일`, T9.undo(s));
    }]);
  };
  let G = null;
  const stopG = () => {
    if (!G) return;
    clearTimeout(G.t);
    clearInterval(G.sc);
    if (G.d0 != null) {
      const l = G.el.querySelector(".pkd");
      l && (l.innerHTML = G.d0);
    }
    G.el && G.el.classList.remove("drg");
    G.el && (G.el.style.transform = "");
    document.querySelectorAll(".pk5l .ov,.k5w7 .ov").forEach((e) => e.classList.remove("ov"));
    document.body.classList.remove("dg5");
    G = null;
  };
  document.addEventListener("pointerdown", (e) => {
    const l = e.target.closest && (e.target.closest(".pk5l [data-dg]") || e.target.closest(".k5w7 button:not(.c-x):not(:disabled)"));
    if (!l || e.target.closest(".pk5b")) return;
    const hd = !!e.target.closest(".hdl");
    if (!document.querySelector("#app.wide") && !l.closest(".k5w7") && l.querySelector(".hdl") && !hd) return;
    const g = G = { el: l, x: e.clientX, y: e.clientY, on: 0, id: e.pointerId, h: l.closest(".k5w7") ? 1 : 0 };
    if (!g.h) g.t = setTimeout(() => {
      if (G === g) {
        g.on = 1;
        l.classList.add("drg");
        {
          const y0 = l.getBoundingClientRect().top;
          document.body.classList.add("dg5");
          g.y += l.getBoundingClientRect().top - y0;
        }
        navigator.vibrate && navigator.vibrate(12);
      }
    }, hd ? 0 : 260);
  });
  document.addEventListener("pointermove", (e) => {
    if (!G || e.pointerId !== G.id) return;
    G.lx = e.clientX;
    G.ly = e.clientY;
    const dx = e.clientX - G.x, dy = e.clientY - G.y;
    if (!G.on) {
      if (G.h && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        G.on = 1;
        G.el.classList.add("drg");
        document.body.classList.add("dg5");
      } else if (!G.h && Math.hypot(dx, dy) > 10) return stopG();
      else return;
    }
    if (!G.h && !G.sc && !document.querySelector("#app.wide")) G.sc = setInterval(edg, 16);
    aimG();
  });
  const nvt = () => {
    const n = document.querySelector("#bar"), t = n && n.getBoundingClientRect().top;
    return (t > 200 ? t : innerHeight) - (window.AW294 ? AW294.h() : 0);
  }, edg = () => {
    if (!G || !G.on) return;
    const v = document.querySelector("#view"), q = [v, ...v.querySelectorAll("*")].find((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.contains(G.el)), b = nvt(), d = G.ly > b - 64 ? Math.min(9, (G.ly - b + 64) / 7 + 2) : G.ly < 150 ? -6 : 0;
    if (!q || !d) return;
    const s = q.scrollTop;
    q.scrollTop = s + d;
    const m = q.scrollTop - s;
    if (m) {
      G.y -= m;
      aimG();
    }
  };
  const aimG = () => {
    const dx = G.lx - G.x, dy = G.ly - G.y;
    G.el.style.transform = G.h ? `translateX(${dx}px)` : `translateY(${dy}px)`;
    if (!G.h && !document.querySelector("#app.wide")) {
      const r = G.el.getBoundingClientRect(), c = r.bottom - nvt() + 8;
      if (c > 0) G.el.style.transform = `translateY(${dy - c}px)`;
    }
    G.el.style.pointerEvents = "none";
    const t = document.elementFromPoint(G.lx, G.h ? G.el.parentNode.getBoundingClientRect().top + 40 : document.querySelector("#app.wide") ? G.ly : Math.min(G.ly, nvt() - 6)), o = G.h || document.querySelector("#app.wide") ? t && t.closest(G.h ? ".k5w7 button:not(:disabled)" : ".pk5l li") : [...G.el.parentNode.children].filter((e) => e !== G.el && e.dataset.k && e.getClientRects().length && e.dataset.k >= TODAY && (!e.dataset.u || e.dataset.dg)).map((e) => {
      const r = e.getBoundingClientRect();
      return [Math.abs((r.top + r.bottom) / 2 - Math.min(G.ly, nvt() - 6)), r.height, e];
    }).filter((z) => z[0] < z[1] * 0.5 + 34).sort((x, y) => x[0] - y[0]).map((z) => z[2])[0];
    G.el.style.pointerEvents = "";
    document.querySelectorAll(".ov").forEach((q) => q.classList.remove("ov"));
    G.to = null;
    if (o && o !== G.el && (G.h || o.dataset.k >= TODAY && (!o.dataset.u || o.dataset.dg))) {
      o.classList.add("ov");
      G.to = o;
    }
    if (!G.h && !document.querySelector("#app.wide")) {
      const l = G.el.querySelector(".pkd");
      if (l) {
        if (G.d0 == null) G.d0 = l.innerHTML;
        const k = G.to && G.to.dataset.k;
        l.innerHTML = k ? `<b>${wd1(k)}</b><small>${+k.slice(8)}</small>` : G.d0;
      }
    }
  };
  document.addEventListener("touchmove", (e) => {
    if (G && G.on) e.preventDefault();
  }, { passive: false });
  document.addEventListener("pointerup", () => {
    if (!G) return;
    const g = G, on = g.on, to = g.to, el = g.el;
    stopG();
    if (!on) return;
    const eat = (e) => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => document.removeEventListener("click", eat, true), 60);
    if (!to) return;
    if (g.h) {
      const B = [...el.parentNode.children], x = W7[B.indexOf(el)], y = W7[B.indexOf(to)], p = cp(), sw = (q) => q === x ? y : q === y ? x : q, mv = (L) => (L || []).map(sw).sort((a2, b) => a2 - b), mo = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [sw(+k), v]));
      p.days = mv(p.days);
      p.hard = mv(p.hard);
      p.long = mv(p.long);
      p.ht = mo(p.ht);
      p.hm = mo(p.hm);
      p.hu = 1;
      E5.d = null;
      en();
    } else window.PG5.swp(+el.dataset.u || el.dataset.u, to.dataset.k);
  });
  document.addEventListener("pointercancel", stopG);
  const nvp = () => {
    const p = T9.on9();
    return !!(p && p.p.nv);
  }, kmx = (x) => {
    if (x.k !== "run") return 0;
    if (nvp()) return x.did || x.m;
    if (x.dk) return x.dk;
    if (x.jk) return x.jk;
    const pr = T9.pr9(x.pid);
    if (pr && pr.lv && x.g) return kmr(pr.p, x) * (x.did ? x.did / x.m : 1);
    const v = T9.me9 && T9.me9(), vd = v && v.vd || 0;
    const m = x.did || x.m || 0;
    try {
      if (vd && x.g) {
        const b = P9.band(vd, x.g === "w" ? "e" : x.g);
        return m * 60 / ((b[0] + b[1]) / 2);
      }
    } catch {
    }
    return m / 6.5;
  }, c5 = (x) => x.race || x.mid || x.g === "y" ? "r" : x.k === "str" ? "s" : T9.hot(x) && x.g !== "l" ? "h" : x.g === "l" ? "l" : "e";
  // 그날 실제로 뛴 것까지(564). rkd: 기록이 있으면 그 거리, 없으면 계획의 거리
  const seen = (q) => { const Q = (Plan.d[q] || []).filter((x) => !x.sk); return window.RX8 && q <= TODAY ? RX8(q, Q) : Q; }, rkd = (x) => x.rk && !nvp() ? x.dk : r1(kv(x));
  window.PG5.seen = seen;
  window.PG5.cal = () => {
    const TS_ = TS, f = TS_.cm ? pd(TS_.cm) : pd(TS_.cd.slice(0, 8) + "01"), s = iso(dadd(f, -f.getDay())), n = Math.ceil((f.getDay() + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7), k = TS_.cd, L = seen(k), past = k < TODAY, pr = T9.on9(), ad = S.ad9, RCd = rcs().map((r) => r.d), fm = iso(f).slice(0, 7);
    const cell = (q, o) => {
      const Q = seen(q), R2 = Q.filter((x2) => x2.k === "run"), x = R2.find((x2) => T9.hot(x2)) || R2[0] || Q[0], rc = RCd.includes(q) && q >= TODAY ? PG5.rkm(q) : 0, km = r1(R2.reduce((t, x2) => t + rkd(x2), 0) + rc), mv = q >= TODAY && R2.some((x2) => !x2.done && !x2.race && !x2.mid && x2.jm == null), dn = Q.length && Q.every((x2) => x2.done);
      return `<button data-k="${q}" ${mv ? 'data-mv="1"' : ""} class="${q === k ? "on" : ""} ${q === TODAY ? "td" : ""} ${o ? "ot" : ""} ${q < TODAY ? "ps" : ""} ${rc ? "c-r" : x ? "c-" + c5(x) : ""} ${dn ? "dn" : ""}" aria-pressed="${q === k}" aria-label="${T9.dfull(q)}, ${Q.map((x2) => (x2.g ? TERM(x2) : T9.nm9(x2)) + " " + (x2.did || x2.m) + "분").join(", ") || "비어 있어요"}" ${a("dayj", q)}><small>${+q.slice(8)}</small><b class="${!km && !x && ((z) => z && q >= TODAY && q >= z[0] && q < z[1])(pr && pr.off || !pr && S.ho7 && S.ho7o && [S.ho7o.a, S.ho7o.b]) ? "of7" : ""}">${km || (R2.length ? R2.every((x2) => x2.nk) && !nvp() ? ic("check", 18) : ((z) => z > 0 ? z.toFixed(1) : "0")(R2.reduce((t, x2) => t + kv(x2), 0)) : x ? ic("gym", 16) : ((z) => z && q >= TODAY && q >= z[0] && q < z[1])(pr && pr.off || !pr && S.ho7 && S.ho7o && [S.ho7o.a, S.ho7o.b]) ? "휴식" : "")}</b>${km && Q.some((x2) => x2.k === "str") ? "<i></i>" : ""}</button>`;
    };
    return `<section class="k5 st5 wk5 cal5">${bk(1, pr ? pr.p : { dist: 10 })}<div class="k5t">${T9.tabs("cal")}</div><div class="c5h"><h1>${f.getMonth() + 1}월</h1><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 22)}</button><button class="c5t" ${a("dayj", TODAY)}>오늘</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right", 22)}</button></div>
<div class="c5g"><span>일</span>${[..."월화수목금토"].map((x) => `<span>${x}</span>`).join("")}<span></span>${Array.from({ length: n }, (_, w) => {
      const D = [0, 1, 2, 3, 4, 5, 6].map((d) => T9.kn(s, w * 7 + d)), sm = (Q) => r1(Q.reduce((z, q) => z + seen(q).filter((x) => x.k === "run" && (q >= TODAY || x.done)).reduce((y, x) => y + rkd(x), 0) + Math.round(q >= TODAY && RCd.includes(q) ? PG5.rkm(q) : 0), 0)), t = sm(D), Dm = D.filter((q) => q.slice(0, 7) === fm);
      return D.map((q) => cell(q, pd(q).getMonth() !== f.getMonth())).join("") + `<em>${t ? ((q) => (q ? sm(Dm) : t) + (q ? `<u>/ ${t}</u>` : nvp() ? "<u>분</u>" : "<u>km</u>"))(Dm.length < 7 && !WB5()) : ""}</em>`;
    }).join("")}</div>
<div class="c5d"><h2>${k === TODAY ? "오늘" : T9.dfull(k)}</h2>${rcs().filter((r) => r.d === k).map((r) => `<div class="c5r"><button class="c5q" ${a("go", "race", JSON.stringify({ i: r.i }))}>${ic("flag", 20)}<b>${r.n}</b></button></div>`).join("")}${L.map((x) => `<div class="c5r"><span><b${x.g && !WB5() ? ` class="kc5" data-g="${x.lg ? "l" : x.g}"` : ""}>${x.g ? TERM(x) : T9.nm9(x)}</b><small>${[x.k === "run" && x.m && !nvp() && !x.nk ? (x.rk ? +x.dk.toFixed(1) : Math.round(WB5() ? kmx(x) : kv(x))) + "km" : "", x.did || x.m ? (x.did || x.m) + "분" : ""].filter(Boolean).join(", ")}</small></span>${x.done ? `<i>${ic("check", 22)}</i>` : k === TODAY ? `<button class="c5s" ${a("hub")}>시작</button>` : past ? `<button ${a("dn9", x.u)}>했어요</button>` : ""}${x.done || x.race || x.mid || x.jm != null ? "" : `<button class="ib" aria-label="삭제" ${a("x9", x.u)}>${ic("x", 20)}</button>`}</div>`).join("") || (rcs().some((r) => r.d === k) ? "" : `<p>${WB5() ? "휴식" : "휴식일"}</p>`)}${past ? L.length ? "" : `<div class="c5b"><button ${a("pd9", k)}>러닝 기록 추가</button></div>` : `<div class="c5b"><button ${a("ad9", "run")}>${ic("plus", 18)}러닝</button><button ${a("ad9", "str")}>${ic("plus", 18)}헬스</button>${WB5() || rcs().some((r) => r.d === k) ? "" : `<button ${a("r7o", k)}>${ic("plus", 18)}대회</button>`}${pr ? pr.lv && !WB5() ? `<button ${a("m7o", T9.kn(k, -((T9.dw(k) + 1) % 7)))}>주간 계획</button>` : "" : S.ho7 ? "" : `<button ${a("cp9")}>이 주 되풀이</button>`}</div>`}</div></section>`;
  };
  {
    let C = null;
    const end = () => {
      if (!C) return;
      clearTimeout(C.t);
      C.el.classList.remove("drg");
      C.el.style.transform = "";
      document.querySelectorAll(".c5g .ov").forEach((e) => e.classList.remove("ov"));
      C = null;
    }, rn = (k) => (Plan.d[k] || []).filter((x) => x.k === "run" && !x.done && !x.sk && !x.race && !x.mid && x.jm == null);
    document.addEventListener("pointerdown", (e) => {
      const l = e.target.closest && e.target.closest(".c5g [data-mv]");
      if (!l) return;
      const c = C = { el: l, x: e.clientX, y: e.clientY, on: 0 };
      c.t = setTimeout(() => {
        if (C === c) {
          c.on = 1;
          l.classList.add("drg");
          navigator.vibrate && navigator.vibrate(12);
        }
      }, 240);
    });
    document.addEventListener("pointermove", (e) => {
      if (!C) return;
      const dx = e.clientX - C.x, dy = e.clientY - C.y;
      if (!C.on) {
        if (Math.hypot(dx, dy) > 10) end();
        return;
      }
      C.el.style.transform = `translate(${dx}px,${dy}px)`;
      C.el.style.pointerEvents = "none";
      const t = document.elementFromPoint(e.clientX, e.clientY), o = t && t.closest(".c5g button");
      C.el.style.pointerEvents = "";
      document.querySelectorAll(".c5g .ov").forEach((q) => q.classList.remove("ov"));
      C.to = null;
      if (o && o !== C.el && o.dataset.k >= TODAY) {
        o.classList.add("ov");
        C.to = o.dataset.k;
      }
    });
    document.addEventListener("touchmove", (e) => {
      if (C && C.on) e.preventDefault();
    }, { passive: false });
    document.addEventListener("pointerup", () => {
      if (!C) return;
      const on = C.on, to = C.to, k0 = C.el.dataset.k;
      end();
      if (!on) return;
      const eat = (e) => {
        e.stopPropagation();
        e.preventDefault();
      };
      document.addEventListener("click", eat, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", eat, true), 60);
      if (!to) return;
      if (window.WK7 && WK7.mv && T9.on9() && T9.on9().lv && WK7.drag(k0, to)) return;
      const s = T9.snap(), A1 = rn(k0), B1 = rn(to);
      A1.forEach((x) => T9.put9(x.u, to));
      B1.forEach((x) => T9.put9(x.u, k0));
      TS.cd = to;
      T9.redo();
      T9.say9(B1.length ? "두 요일을 맞바꿨어요" : `${T9.dfull(to)}로 이동했어요`, T9.undo(s));
    });
    document.addEventListener("pointercancel", end);
  }
  const ym = (k) => k.slice(0, 7), rkm = (k) => rcs().filter((r) => r.d === k && !seen(k).some((x) => x.k === "run" && x.done)).reduce((t, r) => {
    const p = T9.on9(), d = p && r.k.includes(p.p.dist) ? p.p.dist : Math.max(...r.k);
    return t + (p && p.p.nv ? 0 : d || 0);
  }, 0), dsum = (k) => (Plan.d[k] || []).filter((x) => !x.sk && (k >= TODAY || x.done)).reduce((t, x) => t + r1(kv(x)), 0) + Math.round(k >= TODAY && S.races.length ? rkm(k) : 0), msum = (m) => r1(Object.keys(Plan.d).filter((k) => ym(k) === m).reduce((t, k) => t + dsum(k), 0));
  const ext = (pr, m) => {
    const e = m + "-31", n = Math.ceil((pd(e.slice(0, 8) + "28") - pd(T9.w0(pr))) / 6048e5) + 2;
    if (pr.W.length < n) {
      blk(pr, pr.W.length, n);
      T9.fill9(pr);
      return 1;
    }
  };
  const busy = (k) => (Plan.d[k] || []).some((x) => x.k === "run" && (x.src === "p9" && (x.done || x.hd) || x.sw && x.jm != null));
  const left = (pr, i, q, m) => {
    const ks = T9.ks7(pr, i);
    return gen(q, i, q.km).R.reduce((t, r) => {
      const k = ks[W7.indexOf(r.d)];
      return k >= TODAY && (!m || ym(k) === m) && !busy(k) ? t + rk(q, r) : t;
    }, 0);
  };
  const lim = (q, k) => Math.max(minK(q), Math.min(maxK(q), Math.round(k)));
  const mweeks = (pr, m) => {
    const L = [];
    for (let i = T9.wkN(pr); i < pr.W.length; i++) if (T9.ks7(pr, i).some((k) => k >= TODAY && ym(k) === m)) L.push(i);
    return L;
  };
  const mset = (pr, m, want, all) => {
    ext(pr, m);
    const A0 = mweeks(pr, m).filter((i) => (!pr.pl || WB5() || pr.pl[i]) && !(window.PG5.mx || []).includes(i)), W = ((ph) => {
      const N1 = ph ? A0.filter((i) => i !== T9.wkN(pr)) : [], N2 = N1.filter((i) => rcf(pr, i) === 1), N = N2.length ? N2 : N1;
      return N.length ? N : A0.filter((i) => all || ph || !((pr.wk || {})[i] || {}).fx);
    })(!WB5());
    if (!A0.length) return { no: "지난 달이에요" };
    if (!W.length) return { ask: 1 };
    const now = msum(m), cur2 = W.reduce((t, i) => t + left(pr, i, pw(pr, i), m), 0), aim = Math.max(0, want - (now - cur2)), cf = W.map((i) => {
      const o = { ...(pr.wk || {})[i] || {} };
      if (all) {
        delete o.dk;
      }
      const q = { ...pr.p, ...o };
      return { i, o, q, f: rcf(pr, i) * (o.lt ? 0.8 : 1) };
    }), val = (B) => cf.reduce((t, c) => {
      const q = { ...c.q, km: lim(c.q, B * c.f) };
      c.km = q.km;
      return t + left(pr, c.i, q, m);
    }, 0);
    let lo = 1, hi = 300;
    for (let n = 0; n < 11; n++) {
      const b = (lo + hi) / 2;
      val(b) < aim ? lo = b : hi = b;
    }
    let got = val(hi);
    const G2 = () => cf.reduce((t, c) => t + left(pr, c.i, { ...c.q, km: c.km }, m), 0);
    for (let n = 0; n < 24 && got !== aim; n++) {
      const s = Math.sign(aim - got);
      let ok = 0;
      for (const c of cf) {
        const k = c.km, k2 = lim(c.q, k + s);
        if (k2 === k) continue;
        c.km = k2;
        const g = G2();
        if (Math.abs(aim - g) < Math.abs(aim - got)) {
          got = g;
          ok = 1;
          break;
        }
        c.km = k;
      }
      if (!ok) break;
    }
    pr.wk = pr.wk || {};
    cf.forEach((c) => {
      pr.wk[c.i] = { ...c.o, km: c.km, au: 1, ...!WB5() && c.km / c.q.days.length < 3 ? { hard: [] } : {}, ...rfs(pr, c.i) };
      delete pr.wk[c.i].fx;
    });
    blk(pr, W[0], W[W.length - 1] + 1);
    T9.fill9(pr);
    (pr.mk7 = pr.mk7 || {})[m] = want;
    return { got: msum(m), wk: Math.round(cf.reduce((t, c) => t + c.km, 0) / cf.length) };
  };
  const wsum = (pr, i) => T9.ks7(pr, i).reduce((t, k) => t + dsum(k), 0);
  const rfs = (pr, i) => ({ rf: 1, of: 1, rc: rcw(pr, i) });
  window.PG5.bK = bK;
  window.PG5.rcw = rcw;
  window.PG5.goal7 = (pr, i) => {
    const o = (pr.wk || {})[i] || {}, nv = !!pr.p.nv, b = o.ks || bK(pr, i);
    let c = 0;
    for (let j = i - 1; j >= 0 && !c; j--) if (((pr.wk || {})[j] || {}).ks) c = 1;
    return { v: Math.round(window.WK7 ? WK7.wt(pr, i) : 0), u: nv ? "분" : "km", k: nv ? "추천" : o.ks ? "정함" : c ? "이음" : "추천", race: !nv && rcw(pr, i) > 0, big: !nv && rcw(pr, i) > b };
  };
  window.PG5.rfs = rfs;
  const wput = (pr, i, want, fx = 1) => {
    const q = pw(pr, i), base = wsum(pr, i) - left(pr, i, q), aim = want - base;
    let B = null;
    for (let K = minK(q); K <= maxK(q); K++) {
      const d = Math.abs(left(pr, i, { ...q, km: K }) - aim);
      if (!B || d < B[0] || d === B[0] && Math.abs(K - q.km) < Math.abs(B[1] - q.km)) B = [d, K];
    }
    if (!B) return null;
    pr.wk = pr.wk || {};
    pr.wk[i] = { ...pr.wk[i] || {}, km: B[1], fx, ...rfs(pr, i) };
    delete pr.wk[i].au;
    blk(pr, i, i + 1);
    T9.fill9(pr);
    return wsum(pr, i);
  };
  Object.assign(window.PG5, { fzk, sp5, w0L: (p) => w0L(p), defD, exK, mxn, rkm, msum, mset, wput, wsum, dsum, left, pw, blk, ext, mweeks, rcs, rcf, rk, kv, clk, RGL, EX, xn, fixL, recH, PL, E5, NM, vdL, pcs, lgD, hdD, ST, mid, W7, WD, SN, maxK, setN: (p, n) => setN(p, n), busy, ym });
  Object.assign(window.PG5, { scene, pins, row5, tip: (pr) => tip(pr), wkV: (p, i) => wkV(p, i), cp: () => cp(), en: () => en(), adj: (p) => adj(p), LK, RTO, rto, recH, minK, tb5, LP: () => LP(), stp, topL, wd1, lim });
  window.PG5.swp = swp;
  window.PG5.cmp = cmp5;
  window.PG5.bk = bk;
  window.PG5.fdcap = fdcap;
  window.PG5.bv = bv;
  window.PG5.ofr = ofr;
  window.PG5.one5 = one5;
  window.PG5.minK = minK;
  window.PG5.over = over;
  window.PG5.even = even;
  window.PG5.fitm = fitm;
  window.PG5.busy = busy;
  window.PG5.lv = () => T9.onL().find((x) => x.lv);
  window.PG5.LV = LV;
  window.PG5.gen = gen;
  window.PG5.maxK = maxK;
  window.PG5.recK = recK;
  window.PG5.kmr = kmr;
  window.PG5.wkm = wkm;
})();
