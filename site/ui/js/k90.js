(() => {
  const { til, cv, hm9, span, kn, kd, dw, mon, dfull, tl, allw, opt, snap, undo, fill9, redo, say9, tpick, K7, on9, st9, wkN, strip, tsort, wkS } = T9, DK = P9.DK, DS = P9.DS;
  const M = { q: 0, p: null }, AIM = [["go", "walk", "달리기 시작", "30분 연속 달리기"], ["fin", "cup", "완주", "거리 끝까지"], ["time", "timer", "기록 줄이기", "더 빠르게"], ["race", "flag", "대회", "날짜에 맞춰"]];
  const RG = { 5: [960, 3e3, 10], 10: [1980, 5400, 15], 21: [4320, 11400, 30], 42: [9e3, 21600, 60] }, NOW = { 5: 1620, 10: 3300, 21: 7500, 42: 16200 };
  const stp = ["목표", "지금", "몇 주", "언제"];
  const def = () => {
    const m = S.me9 || {};
    return { aim: "", dist: 10, now: m.now ? Math.round(P9.tm(P9.DM[10], P9.v0(P9.DM[m.dist], m.now)) / 15) * 15 : 0, kn: m.now ? 1 : 0, can: m.now ? 60 : 1, max: m.now ? 60 : 30, wk: m.now ? 20 : 0, n: 3, weeks: 0, goal: 0, days: null, long: null, t: { all: S.lt9 || "19:00" }, mx: null, race: null, st: on9() && !T9.wt9() ? 2 : 0, rd: 0, rn: 0 };
  };
  const cvN = (d, b, t) => d === t ? b : Math.round(P9.tm(P9.DM[t], P9.v0(P9.DM[d], b)) / RG[t][2]) * RG[t][2], setN = (p) => {
    const m = S.me9 || {};
    if (!p.rd) {
      p.rd = m.now ? m.dist : p.dist;
      p.rn = m.now || NOW[p.rd];
    }
    p.now = cvN(p.rd, p.rn, p.dist);
    p.goal = 0;
    p.weeks = 0;
  };
  A.rd9 = (d) => {
    const p = M.p;
    d = +d;
    p.rn = Math.max(RG[d][0], Math.min(RG[d][1], cvN(p.rd, p.rn, d)));
    p.rd = d;
    setN(p);
    re();
  };
  const isT = (p) => p.aim === "time" || p.aim === "race" && !!p.rec && !P9.novice(p);
  const far9 = (p) => {
    const R2 = [];
    for (const k2 in Plan.d) if (k2 <= TODAY && k2 >= kn(TODAY, -30)) Plan.d[k2].forEach((x) => x.k === "run" && x.done && R2.push(x.did || x.m));
    if (R2.length) return Math.max(20, Math.min(180, Math.max(...R2)));
    const v = p.now ? P9.v0(P9.DM[p.dist], p.now) : 0, b = v ? P9.band(v, "e") : null, k = b ? (b[0] + b[1]) / 120 : 7.5;
    if (p.far) return p.far;
    const w = (p.wk || 0) * k;
    return Math.max(20, Math.min(90, P9.f5(w * 0.4), P9.f5(w / 3 * 1.1), !p.now && p.can ? P9.f5(p.can * 1.1) : 90));
  };
  const fx = (p) => {
    const nov = P9.novice(p);
    if (!nov) p.max = far9(p);
    if (nov) p.n = Math.min(4, p.n);
    if (p.race) p.weeks = Math.max(1, Math.round((pd(mon(p.race.d)) - pd(kn(mon(TODAY), 7))) / 6048e5) + 1);
    else {
      const L = P9.wksOf(p);
      if (!L.includes(p.weeks) || P9.okW(p, p.weeks)) p.weeks = P9.recW(p) || L[L.length - 1];
    }
    if (isT(p) && (!p.goal || !p.gt)) {
      p.goal = Math.ceil(P9.est(p).lo / RG[p.dist][2] - 0.01) * RG[p.dist][2];
      p.gt = 0;
    }
    if (!p.days || p.days.length !== p.n) p.days = (nov ? P9.DEFN : P9.DEF)[p.n].slice();
    if (!p.long || !p.long.some((d) => p.days.includes(d))) p.long = [p.days[p.days.length - 1]];
    return p;
  };
  const nam = (p) => p.aim === "go" ? "달리기 시작" : p.aim === "time" ? `${DK[p.dist]} ${gl(p.goal)}` : p.race ? p.race.n : `${DK[p.dist]} 완주`, gl = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60);
    return [h ? h + "시간" : "", m ? m + "분" : "", x ? x + "초" : ""].filter(Boolean).join(" ");
  }, gb = (s) => s >= 3600 ? P9.hms(s) : gl(s), rcn = (p) => P9.recN(real(p));
  A.new9 = () => {
    M.q = 0;
    M.p = def();
    go("new9");
  };
  R.new9 = () => {
    const p = M.p;
    if (!p) return "";
    cur().stay = () => {
      if (M.q > 0) {
        M.q--;
        re();
        return true;
      }
      if (M.rl) {
        M.rl = 0;
        re();
        return true;
      }
    };
    if (window.PG5 && !(M.q === 0 && M.rl)) {
      if (M.q === 0) return PG5.goal(false);
      return PG5.step(M.q, p);
    }
    return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><div class="sp9" role="tablist">${stp.map((s, i) => `<button ${i < M.q ? a("q9", i) : "disabled"} class="${i === M.q ? "on" : i < M.q ? "ok" : ""}"><i></i><b>${s}</b></button>`).join("")}</div></div><div class="pg9 nw9">${[q0, q1, q2, q3][M.q](p)}</div>`;
  };
  A.q9 = (i) => {
    M.q = +i;
    re();
    view().scrollTop = 0;
  };
  A.qn9 = () => {
    if (!M.p) return;
    fx(M.p);
    M.q++;
    re();
    view().scrollTop = 0;
  };
  const nx = (ok, t = "다음", w = "") => `<div class="nb9">${w}<button class="btn" ${ok ? "" : "disabled"} ${a("qn9")}>${t}</button></div>`;
  const dists = (p, f, L) => `<div class="ds9">${[5, 10, 21, 42].map((d) => `<button ${L && L.length && !L.includes(d) ? "disabled" : ""} class="${p.dist === d ? "on" : ""}" aria-pressed="${p.dist === d}" ${a(f, d)}><b>${DK[d].replace("km", "")}<small>km</small></b><span>${DS[d] || ""}</span></button>`).join("")}</div>`;
  const q0 = (p) => `<h1 class="hq9">무엇을 이룰까요</h1><div class="am9">${AIM.map(([k, i, n, s]) => `<button class="${p.aim === k ? "on" : ""}" aria-pressed="${p.aim === k}" ${a("aim9", k)}>${ic(i, 30)}<b>${n}</b><small>${s}</small></button>`).join("")}</div>${p.aim && p.aim !== "go" && p.aim !== "race" ? `<h2 class="h9">거리</h2>${dists(p, "dist9")}` : ""}${p.aim === "race" ? `<h2 class="h9">대회</h2>${rlist(p)}` : ""}${nx(p.aim && (p.aim !== "race" || p.race))}`;
  const RK = () => RACES.map((r, i) => ({ r, i })).filter(({ r }) => !r.nd && diff(r.d) >= 28 && diff(r.d) <= 170 && rd(r).length);
  const rd = (r) => {
    const L = (r.k || []).filter((x) => !/트레일|릴레이|걷기/.test(x));
    return [5, 10, 21, 42].filter((d) => L.some((x) => ({ 42: /풀|42|FULL/i, 21: /하프|21|HALF/i, 10: /(^|[^0-9.])10 ?K/i, 5: /(^|[^0-9.])5 ?K/i })[d].test(x)));
  };
  const SN = { 42: "풀", 21: "하프", 10: "10km", 5: "5km" }, NB = { 서울: ["경기", "인천"], 경기: ["서울", "인천"], 인천: ["서울", "경기"], 부산: ["경남", "울산"], 울산: ["부산", "경남"], 경남: ["부산", "울산"], 대구: ["경북"], 경북: ["대구"], 대전: ["세종", "충남", "충북"], 세종: ["대전", "충남", "충북"], 충남: ["대전", "세종"], 충북: ["대전", "세종"], 광주: ["전남", "전북"], 전남: ["광주"], 전북: ["광주", "전남"], 강원: ["경기"], 제주: [] };
  const myR = () => S.sd || "서울";
  const rlist = (p) => {
    const all = RK(), mr = myR(), g = p.rg || "my", in_ = (r) => g === "all" || (g === "my" ? r.s === mr : g === "nb" ? r.s === mr || (NB[mr] || []).includes(r.s) : r.s === g), L = all.filter(({ r }) => in_(r) && (!p.rk || rd(r).includes(p.rk))), R2 = [...new Set(all.map(({ r }) => r.s))].filter((x) => x !== mr), hr = p.race && L.slice(0, 60).some(({ i }) => i === p.race.i);
    return `<div class="c9 c90">${[["my", mr], ...(NB[mr] || []).length ? [["nb", `${mr} 가까이`]] : [], ["all", "전국"], ...R2.includes(g) ? [[g, g]] : []].map(([k, n]) => `<button class="chip ${g === k ? "on" : ""}" ${a("rgn90", "rgs90", k)}>${n}</button>`).join("")}<button class="chip" ${a("rgs90")}>다른 지역${ic("down", 18)}</button></div><div class="c9 c90 rk90">${[[0, "모든 거리"], [42, "풀"], [21, "하프"], [10, "10km"], [5, "5km"]].map(([k, n]) => `<button class="chip ${(p.rk || 0) === k ? "on" : ""}" aria-pressed="${(p.rk || 0) === k}" ${a("rk90", k)}>${n}</button>`).join("")}</div><div class="rl9">${p.race && !hr ? rb(p.race, 1, p) : ""}${L.slice(0, p.race && !hr ? 3 : 60).map(({ r, i }) => hr && p.race.i === i ? rb({ ...r, i }, 1, p) + `<div class="rk91">${dists(p, "dist9", p.race.L)}</div>` : rb({ ...r, i }, 0, p)).join("") || (p.race ? "" : '<p class="em9">이 지역에는 아직 없어요</p>')}</div><label class="o9 dt9"><span><b>${p.race && p.race.i == null ? md(pd(p.race.d)) : "날짜로 정하기"}</b></span>${ic("cal", 20)}<input type="date" aria-label="대회 날짜" min="${kd(28)}" max="${kd(200)}" onchange="K9.day(this.value)"></label>${p.race && !hr ? `<h2 class="h9">거리</h2>${dists(p, "dist9", p.race.L)}` : ""}`;
  };
  const rb = (r, on) => `<button class="${on ? "on" : ""}" aria-pressed="${!!on}" ${r.i == null ? "" : a("race9", r.i)}><b>${r.n}</b><small>${md(pd(r.d))}, ${Math.floor(diff(r.d) / 7)}주 뒤${r.s ? ", " + (r.s + " " + (r.c || "")).trim() : ""}${(r.L || rd(r)).length ? ` <span style="display:inline-block">${(r.L || rd(r)).map((d) => SN[d]).join(" ")}</span>` : ""}</small></button>`;
  A.rk90 = (k) => {
    M.p.rk = +k;
    K9.end();
  };
  A.rgn90 = (g) => {
    closeSheet();
    M.p.rg = g;
    K9.end();
  };
  A.rgs90 = () => {
    const R2 = [...new Set(RK().map(({ r }) => r.s))].filter(Boolean);
    sheet(`<div class="p s9"><h2 class="h2">지역</h2><div class="cw9">${R2.map((r) => `<button class="chip ${M.p.rg === r ? "on" : ""}" ${a("rgn90", r === myR() ? "my" : r)}>${r}</button>`).join("")}</div></div>`);
  };
  A.aim9 = (k) => {
    const p = M.p;
    p.aim = k;
    p.race = null;
    p.weeks = 0;
    p.goal = 0;
    if (k === "go") {
      p.dist = 5;
      p.now = 0;
      p.can = (S.me9 || {}).now ? 30 : p.can >= 30 ? 1 : p.can;
    } else {
      if (k === "time" && !p.now) {
        p.kn = 1;
        p.can = 60;
        p.max = Math.max(30, p.max);
      }
      if (!p.now && p.kn) setN(p);
    }
    re();
    if (k === "race") {
      const e = document.querySelector("#view .c90");
      e && (view().scrollTop = e.offsetTop - 120);
    }
  };
  A.dist9 = (d) => {
    const p = M.p;
    p.dist = +d;
    if (p.kn && p.aim !== "go") setN(p);
    K9.end();
  };
  A.race9 = (i, d0) => {
    const r = RACES[+i], p = M.p;
    const L = rd(r);
    p.race = { i: +i, n: r.n, d: r.d, t: r.t, s: r.s, c: r.c, L };
    if (d0) p.dist = +d0;
    else if (p.rk && L.includes(p.rk)) p.dist = p.rk;
    else if (L.length && !L.includes(p.dist)) p.dist = L[L.length - 1];
    if (p.kn && !d0) setN(p);
    p.weeks = 0;
    if (M.q) fx(p);
    K9.end();
    const e = $(".rk91"), b = $(".nb9");
    if (e && b) {
      const d = e.getBoundingClientRect().bottom - b.getBoundingClientRect().top;
      if (d > 0) view().scrollBy({ top: d, behavior: "smooth" });
    }
  };
  const rg = (id, min, max, st, v, f) => `<input type="range" class="rg9" id="${id}" min="${min}" max="${max}" step="${st}" value="${v}" aria-label="${f}" oninput="K9.${f}(+this.value)" onchange="K9.end()">`, wt9 = () => T9.wt9();
  const chp = (L, v, f) => `<div class="cw9">${L.map(([k, n, s]) => `<button class="chip ${v === k ? "on" : ""}" aria-pressed="${v === k}" ${a(f, k)}>${n}${s ? " 추천" : ""}</button>`).join("")}</div>`;
  const q1 = (p) => {
    const go_ = p.aim === "go", rec = p.now && p.kn && !go_;
    if (rec && !p.rd) setN(p);
    const [lo, hi, st] = RG[p.rd || p.dist], nov = P9.novice(p);
    const kn_ = go_ ? "" : `<div class="sg3 mb9">${[[1, "기록이 있어요"], [0, "없어요"]].map(([v, n]) => `<button class="${!!rec === !!v ? "on" : ""}" aria-pressed="${!!rec === !!v}" ${!!rec === !!v ? "" : a("unk9")}>${n}</button>`).join("")}</div>`;
    return `${kn_}${rec ? `<h1 class="hq9">지금 기록</h1><div class="sg3 mb9">${[5, 10, 21, 42].map((d) => `<button class="${p.rd === d ? "on" : ""}" aria-pressed="${p.rd === d}" ${a("rd9", d)}>${DS[d] || DK[d]}</button>`).join("")}</div><b class="bg9" id="nw9v">${gb(p.rn)}</b>${rg("nw9", lo, hi, st, p.rn, "now")}<div class="row sb rl0"><button class="ib" aria-label="빠르게" ${a("nws9", -st)}>${ic("minus", 22)}</button><span class="f1"></span><button class="ib" aria-label="느리게" ${a("nws9", st)}>${ic("plus", 22)}</button></div>${p.rd !== p.dist ? `<p class="b" id="nw9q">${DS[p.dist] || DK[p.dist]}면 약 ${gl(p.now)}</p>` : ""}` : `<h1 class="hq9">안 쉬고 몇 분 뛰어요</h1>${chp([[1, "처음"], [10, "10분"], [20, "20분"], [30, "30분"], [60, "60분"]], p.can, "can9")}`}
${nov ? "" : `<h2 class="h9">요즘 한 주에</h2>${chp([[0, "안 뜀"], [10, "10km"], [20, "20km"], [30, "30km"], [50, "50km"], [70, "70km+"]], p.wk, "wk99")}`}<h2 class="h9">한 주에 몇 번</h2>${chp((nov ? [2, 3, 4] : [2, 3, 4, 5, 6]).map((n) => [n, n + "번", n === rcn(p)]), Math.min(nov ? 4 : 6, p.n), "n9")}${nx(1)}`;
  };
  A.unk9 = () => {
    const p = M.p;
    if (p.kn && p.now) {
      p.kn = 0;
      p.now = 0;
      p.rd = 0;
      p.can = Math.min(p.can, 30);
    } else {
      p.kn = 1;
      p.can = 60;
      setN(p);
    }
    p.weeks = 0;
    p.goal = 0;
    re();
  };
  A.can9 = (v) => {
    const p = M.p;
    p.can = +v;
    p.weeks = 0;
    if (+v >= 30 && p.aim !== "go") {
      p.max = Math.max(30, +v);
    }
    re();
  };
  A.max9 = (v) => {
    M.p.max = +v;
    M.p.weeks = 0;
    re();
  };
  A.wk99 = (v) => {
    if (!+v !== !M.p.wk) M.p.goal = 0;
    M.p.wk = +v;
    M.p.weeks = 0;
    if (!M.p.nu) {
      M.p.n = rcn(M.p);
      M.p.days = null;
    }
    re();
  };
  A.n9 = (v) => {
    M.p.n = +v;
    M.p.nu = 1;
    M.p.weeks = 0;
    M.p.days = null;
    re();
  };
  A.nws9 = (d) => {
    const p = M.p, [lo, hi] = RG[p.rd];
    p.rn = Math.max(lo, Math.min(hi, p.rn + +d));
    setN(p);
    re();
  };
  A.gls9 = (d) => {
    const p = M.p, q = real(p), st = RG[p.dist][2], lo = Math.max(RG[p.dist][0], Math.round(q.now * 0.7 / st) * st);
    p.goal = Math.max(lo, Math.min(q.now - st, p.goal + +d));
    p.gt = 1;
    K9.end();
  };
  const real = (p) => !p.now && p.can < 30 ? { ...p, now: 0 } : !p.now && p.aim !== "go" ? { ...p, now: Math.round(P9.tm(P9.DM[p.dist], 30)), est: 1, max: Math.max(30, p.max) } : p.aim === "go" ? { ...p, now: 0 } : { ...p, can: Math.max(30, p.can) };
  const LN = ["보통", "도전", "이번에는 어려움"];
  function graph(p) {
    const { W, no } = P9.weeks(p);
    return !no && W && W.length ? GX.html(GX.data(p, W, { start: p.max }), "new") : "";
  }
  const q2 = (p0) => {
    const p = real(p0), W = P9.weeks(p), d0 = W.no ? alt0(p) : 0, L = P9.wksOf(p), time = isT(p), ln = time ? P9.lane(p) : 0, [lo, hi, st] = RG[p.dist], e6 = time && P9.est(p, Math.max(...L)), gmin = Math.max(lo, Math.round(p.now * 0.7 / st) * st);
    return `${p.race && !P9.novice(p) ? `<div class="sg3 mb9">${[[0, "완주"], [1, "기록"]].map(([k, n]) => `<button class="${+!!p0.rec === k ? "on" : ""}" ${a("rec9", k)}>${n}</button>`).join("")}</div>` : ""}${time ? `<div class="row sb"><h1 class="hq9">목표</h1><span class="ln9b l${ln}" id="ln9v">${LN[ln]}</span></div><div class="gl99"><button class="ib tb9" aria-label="목표 느리게" ${a("gls9", st)}>느리게</button><b class="bg9" id="gl9v">${gb(p.goal)}</b><button class="ib tb9" aria-label="목표 빠르게" ${a("gls9", -st)}>빠르게</button></div>${rg("gl9", gmin, p.now - st, st, p.goal, "goal").replace('class="rg9"', `class="rg9 rev" style="direction:rtl;${lane(p, gmin)}"`)}` : `<h1 class="hq9">${p.race ? "완주" : p.aim === "go" ? "30분 연속 달리기" : DK[p.dist] + " 완주"}</h1>`}
${p.race ? `<p class="rw9"><b>${p.race.n}</b><br>${md(pd(p.race.d))}까지 ${p.weeks}주</p>` : `<h2 class="h9 wkh9">몇 주${time ? "<small>될 기록</small>" : ""}</h2><div class="wc9">${L.map((w) => {
      const no = P9.okW(p, w);
      return `<button class="${p.weeks === w ? "on" : ""} ${no ? "no" : ""}" aria-pressed="${p.weeks === w}" ${a("w9", w)}><b>${w}주</b>${time ? `<small>${no ? "-" : P9.hms(P9.est(p, w).lo)}</small>` : ""}</button>`;
    }).join("")}</div>`}
<div id="gr9">${graph(p)}</div>${time && ln === 2 ? `<button class="o9" ${a("sp9")}><span><b>${sp1(p) ? sp1(p) + "주로 늘리기" : "나누기"}</b><small>${sp1(p) ? "도전 안에 들어요" : ((L2) => L2.length > 3 ? `${L2.length}번에 나눠, 먼저 ${P9.hms(L2[0])}` : L2.map(P9.hms).join(" → "))(P9.split(p).map((v, i, L2) => i === L2.length - 1 ? v : Math.ceil(v / st) * st))}</small></span>${ic("right", 20)}</button>` : ""}${W.no ? `${/(10km|하프) 먼저/.test(W.no) && !d0 ? `<button class="btn gh" ${a("fd90", /하프/.test(W.no) ? 21 : 10)}>${/하프/.test(W.no) ? "하프" : "10km"}로 바꾸기</button>` : p.race ? alt9(p) : ""}` : ""}${!W.no && W.W && W.W.length ? `<h2 class="h9">전체 일정</h2>${allw(simW(), { start: st0(p), W: W.W, p })}` : ""}${d0 ? `<div class="nb9">${wa0(W.no, d0)}<button class="btn" ${d0 > 0 ? a("fd90", d0) : a("go99")}>${d0 > 0 ? `${DS[d0] || DK[d0]} 먼저` : "달리기 시작부터"}</button></div>` : nx(!W.no, "다음", wa0(W.no, 0))}`;
  };
  const wa0 = (no, d) => no ? `<p class="wa9">${ic("alert", 18)}<span>${/ 먼저/.test(no) && d > 0 ? `${DS[d] || DK[d]} 먼저 해요` : no}</span></p>` : "";
  const alt0 = (p) => {
    if (p.race || p.aim === "go" || !P9.wksOf(p).every((w) => P9.okW(p, w))) return 0;
    const no = P9.weeks(p).no || "", t = /하프 먼저/.test(no) ? 21 : /10km 먼저/.test(no) ? 10 : 0;
    return [t, 21, 10, 5].find((d) => d && d < p.dist && ((q) => P9.wksOf(q).some((w) => !P9.okW(q, w)))({ ...p, dist: d, goal: 0, now: p.now ? P9.tm(P9.DM[d], P9.v0(P9.DM[p.dist], p.now)) : 0 })) || (P9.novice(p) ? -1 : 0);
  };
  A.go99 = () => {
    const c = M.p.can;
    A.aim9("go");
    if (c < 30) M.p.can = c;
    fx(M.p);
    re();
    view().scrollTop = 0;
  };
  const lane = (p, gmin) => {
    const e = P9.est(p), r = p.now - gmin, A1 = Math.min(100, (p.now - e.lo) / r * 100), B = Math.min(100, (p.now - e.hi) / r * 100);
    return `--a:${A1.toFixed(1)}%;--b:${B.toFixed(1)}%`;
  };
  A.fd90 = (d) => {
    const p = M.p;
    p.dist = +d;
    p.weeks = 0;
    p.goal = 0;
    if (p.kn) setN(p);
    fx(p);
    K9.end();
  };
  A.w9 = (w) => {
    const p = M.p, no = P9.okW(real(p), +w);
    if (no && /오래 달리기를/.test(no) && !p.far && !P9.novice(p)) return sheet(`<div class="p s9"><h2 class="h2">최장 러닝 시간</h2><div class="cw9">${[60, 90, 120].map((m) => `<button class="chip" ${a("far9", m, w)}>${m}분${m > 90 ? "+" : ""}</button>`).join("")}</div></div>`);
    if (no) return toast(no);
    p.weeks = +w;
    fx(p);
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  };
  A.far9 = (m, w) => {
    const p = M.p;
    p.far = +m;
    p.max = +m;
    closeSheet();
    const no = P9.okW(real(p), +w);
    if (!no) {
      p.weeks = +w;
      fx(p);
    } else {
      p.weeks = 0;
      fx(p);
      toast(no);
    }
    K9.end();
  };
  const sp1 = (p) => p.race || P9.split(p).length > 1 && P9.wksOf(p).every((w) => P9.okW(p, w) || P9.lane({ ...p, weeks: w }) === 2) ? 0 : P9.wksOf(p).find((w) => !P9.okW(p, w) && P9.lane({ ...p, weeks: w }) < 2) || 0;
  A.rec9 = (k) => {
    M.p.rec = +k;
    M.p.goal = 0;
    fx(M.p);
    K9.end();
  };
  A.sp9 = () => {
    const q02 = sp1(real(M.p));
    if (q02) {
      M.p.weeks = q02;
      return K9.end();
    }
    const p = M.p, L = P9.split(real(p)), st = RG[p.dist][2];
    p.next = p.goal;
    p.goal = Math.ceil(L[0] / st) * st;
    p.gt = 1;
    if (!p.race) p.weeks = Math.max(12, p.weeks);
    re();
    toast(`이번 ${p.weeks}주는 ${gl(p.goal)}, 끝나면 이어서`);
  };
  window.K9 = { fresh() {
    M.q = 0;
    M.p = def();
  }, nm(v) {
    Y.nm = v.replace(/[<>"&]/g, "");
  }, day(d) {
    if (!d) return;
    M.p.race = { n: "내 대회", d, L: [] };
    M.p.weeks = 0;
    K9.end();
  }, now(v) {
    const p = M.p;
    p.rn = v;
    setN(p);
    if ($("#nw9v")) $("#nw9v").textContent = gb(v);
    const q = $("#nw9q");
    if (q) q.textContent = `${DS[p.dist] || DK[p.dist]}면 약 ${gl(p.now)}`;
  }, goal(v) {
    const p = M.p;
    p.goal = v;
    p.gt = 1;
    const q = real(p), l = P9.lane(q);
    if (!$("#gl9v")) return;
    $("#gl9v").textContent = gb(v);
    const e = $("#ln9v");
    e.textContent = LN[l];
    e.className = "ln9b l" + l;
    if ($("#gr9")) $("#gr9").innerHTML = graph(q);
    GX.mount($("#gr9"));
  }, end() {
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  }, M };
  const alt9 = (p) => {
    const L = (p.race.L || []).filter((d) => d < p.dist).reverse().filter((d) => {
      const m = S.me9 || {}, q = { ...p, dist: d, now: p.now ? P9.tm(P9.DM[d], P9.v0(P9.DM[p.dist], p.now)) : 0 };
      return !P9.weeks(q).no;
    }), nx2 = RK().filter(({ r }) => r.d > p.race.d && rd(r).includes(p.dist)).find(({ r }) => !P9.weeks({ ...p, weeks: Math.round((pd(mon(r.d)) - pd(kn(mon(TODAY), 7))) / 6048e5) + 1 }).no);
    return (L.length ? `<button class="o9" ${a("fd90", L[0])}><span><b>${SN[L[0]]}로 바꾸기</b><small>${p.race.n}</small></span>${ic("right", 20)}</button>` : "") + (nx2 ? `<button class="o9" ${a("race9", nx2.i, p.dist)}><span><b>${nx2.r.n}</b><small>${md(pd(nx2.r.d))}, ${SN[p.dist]}</small></span>${ic("right", 20)}</button>` : "");
  };
  const lgo = (L, p) => {
    const [x, y] = [...L].sort((a2, b) => a2 - b);
    if (y == null) {
      if (!p.days.includes(x)) {
        p.days = [...p.days, x].sort();
        p.n = p.days.length;
      }
      return [x];
    }
    const m = y - x <= 3 ? x : y, o = m === x ? y : x;
    if (!p.days.includes(m)) {
      p.days = (p.days.includes(o) ? p.days.map((d) => d === o ? m : d) : [...p.days, m]).sort();
      p.n = p.days.length;
    }
    return [m, o];
  };
  Mn.new9 = (v) => {
    GX.mount(v);
    const c = v.querySelector(".wc9 .on");
    c && c.parentNode.scrollWidth > c.parentNode.clientWidth && (c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.clientWidth / 2 + c.offsetWidth / 2);
  };
  const aft9 = () => {
    const L = [...T9.onL(), ...T9.wtL()];
    return L.length ? L.map((o) => kn(wkS(o, o.W.length - 1), 7)).sort().pop() : kn(mon(TODAY), 7);
  };
  const nst9 = (p) => {
    if (p.race && p.st === 2) p.st = 3;
    else if (!p.race && p.st === 3) p.st = 2;
    return p;
  };
  const st0 = (p) => p.race ? kn(mon(TODAY), 7) : p.st === 1 ? TODAY : p.st === 2 ? aft9() : kn(mon(TODAY), 7);
  const try9 = (st) => {
    const p = M.p, v = p.st;
    p.st = st;
    try {
      return T9.sim(() => {
        const pr = make9();
        if (!pr) return null;
        const L = T9.onL(), k = kn(wkS(pr, 1), 0), n = new Set([0, 1, 2, 3, 4, 5, 6].map((i) => kn(k, i)).filter((q) => (Plan.d[q] || []).some((x) => x.k === "run" && !x.sk))).size;
        return { n, start: pr.start, mg: pr.mg == null ? 1 : pr.mg, mq: pr.mq == null ? 1 : pr.mq, est: isT(pr.p) ? T9.est9(pr) : 0, old: L.filter((x) => x.id !== pr.id).map((x) => ({ name: x.name, mg: x.mg == null ? 1 : x.mg, mq: x.mq == null ? 1 : x.mq, time: isT(x.p), a: P9.est(x.p).lo, b: x.mine ? 0 : T9.est9(x) })) };
      });
    } finally {
      p.st = v;
    }
  };
  const both = (p0, nov) => {
    nst9(p0);
    const full = T9.onL().length >= 3, A_ = nov || full ? null : try9(0), B_ = p0.race ? null : { start: aft9() }, cut = A_ && (A_.mq < 2 / 3 || A_.old.some((x) => x.mq < 0.9) || A_.est > p0.goal && Math.round(P9.est(real(p0)).lo) <= p0.goal);
    if (!p0.sq) {
      p0.sq = 1;
      p0.st = nov || full || cut && !p0.race ? 2 : 0;
      if (p0.race && (nov || full)) p0.st = 3;
    }
    if (!A_ && !p0.st) p0.st = p0.race ? 3 : 2;
    const low = A_ && A_.old.filter((x) => (x.time ? x.mq : x.mg) < 0.95), t1 = A_ ? `${md(pd(A_.start))} 시작, 합쳐서 주 ${A_.n}번` : "", t2 = low && low.length ? low.map((x) => x.time ? `${x.name.replace(/ \\d+분.*/, "")} 될 기록 ${P9.hms(x.a)} → ${P9.hms(x.b)}` : `${x.name} 달리기 ${Math.round((1 - x.mg) * 100)}% 줄어요`).join(", ") : A_ && A_.mg < 0.95 ? `새 프로그램 달리기 ${Math.round((1 - A_.mg) * 100)}% 줄어요` : "";
    const c = (k, n, a1, b1) => `<button class="o9 bt9 ${p0.st === k ? "on" : ""}" aria-pressed="${p0.st === k}" ${a("ks9", k)}><span><b>${n}</b><small>${a1}</small>${b1 ? `<small class="w">${b1}</small>` : ""}</span>${p0.st === k ? ic("check", 22) : ""}</button>`;
    return (A_ ? c(0, "같이 하기", t1, t2) : "") + (p0.race ? c(3, "하던 것 멈추고", `${dfull(st0({ ...p0, st: 0 }))} 시작`) : c(2, "끝나고 하기", `${dfull(B_.start)} 시작`));
  };
  const q3 = (p0) => {
    const p = real(p0), o = on9();
    if (p0.st == null) p0.st = o ? 2 : 0;
    const nov = P9.novice(p), BT = o ? both(p0, nov) : "", W = P9.weeks({ ...p, n: p.days.length }), s = st0(p0), SW = !W.W || !p.days.length ? [] : simW(), SP = SW.map((w) => ({ ...w, R: w.R.filter((x) => x.src === "p9" && x.k !== "str") })), e = isT(p) ? T9.sim(() => {
      const pr = make9();
      return pr ? T9.est9(pr) : 0;
    }) || estM(p, W.W || [], SP) : 0, hp = (W.W || []).slice(0, -1).reduce((s2, w) => s2 + w.R.filter((x) => P9.hard(x.g)).length, 0), ha = SP.slice(0, -1).reduce((s2, w) => s2 + w.R.filter((x) => P9.hard(x.g)).length, 0);
    return `<div class="sm99"><b>${p.weeks}주, 주 ${p.days.length}번</b>${e ? `<span>목표 ${gl(p.goal)}, 될 기록 ${P9.hms(e)}</span>` : ""}</div><h1 class="hq9">언제 달려요</h1><div class="d79 dw9">${[...K7].map((x, d) => `<button class="${p.days.includes(d) ? "on" : ""} ${o && p0.st === 0 && T9.onL().some((z) => z.p.days.includes(d)) ? "us9" : ""}" aria-pressed="${p.days.includes(d)}" ${a("kd9", d)}><b>${x}</b></button>`).join("")}</div>${nov ? "" : `<h2 class="h9">그중 오래 달릴 날</h2><div class="lg99">${[...K7].map((x, d) => `<button class="${p.long[0] === d ? "on" : p.long[1] === d ? "sp" : ""}" aria-pressed="${p.long.includes(d)}" ${a("lg9", d)}>${x}</button>`).join("")}</div>${p.long[1] != null ? `<p class="b lgt9">${K7[p.long[0]]}요일, 못 하면 ${K7[p.long[1]]}요일</p>` : ""}`}<h2 class="h9">시작하는 날</h2>${o ? BT : p.race ? `<p class="b">${dfull(s)}</p>` : chp([[0, md(pd(kn(mon(TODAY), 7))) + " 월요일"], [1, "오늘"]], p0.st, "ks9")}${p.dist > 10 && p.aim !== "race" && midL(p).length ? `<h2 class="h9">중간 대회</h2><div class="rl9">${midL(p).slice(0, 3).map(({ r, i }) => `<button class="${p.mid && p.mid.i === i ? "on" : ""}" ${a("mid9", p.mid && p.mid.i === i ? "-" : i)}><b>${r.n}</b><small>${md(pd(r.d))}</small></button>`).join("")}</div>` : ""}${isT(p) && (e > p.goal * 1.03 + 10 || P9.lane({ ...p, n: p.days.length }) === 2) ? `<button class="o9" ${a("q9", 2)}><span><b>목표 바꾸기</b><small>이대로면 약 ${P9.hms(e)}</small></span>${ic("right", 20)}</button>` : ""}<h2 class="h9">1주차</h2>${ha < hp * 0.75 && !W.no ? `<p class="wa9 wn90">${ic("alert", 18)}이 요일이면 센 훈련이 ${hp - ha}번 줄어요</p>` : ""}${pv1(p, SW)}<div class="nb9"><button class="btn" ${p.days.length > 1 && !W.no ? "" : "disabled"} ${a("mk99")}>${ic("check", 18)}이 프로그램으로</button></div>`;
  };
  const stp1 = (t) => `<div class="row st9"><button class="ib" aria-label="30분 앞으로" ${a("kt9", "all", T9.tadd9(t, -30))}>${ic("minus", 22)}</button><b>${tl(t)}</b><button class="ib" aria-label="30분 뒤로" ${a("kt9", "all", T9.tadd9(t, 30))}>${ic("plus", 22)}</button></div>`;
  const midL = (p) => {
    const s = st0(M.p), e = kn(s, 7 * (p.weeks - 2));
    try {
      return RACES.map((r, i) => ({ r, i })).filter(({ r }) => !r.nd && r.d > kn(s, 14) && r.d < e && dw(r.d) > 4 && rd(r).some((d) => d === 10 || d === 21 && p.dist === 42)).slice(0, 6);
    } catch {
      return [];
    }
  };
  A.mid9 = (i) => {
    const p = M.p;
    if (i === "-") p.mid = null;
    else {
      const r = RACES[+i];
      p.mid = { i: +i, n: r.n, d: r.d, k: rd(r).filter((d) => d < p.dist)[0] };
    }
    K9.end();
  };
  const sw2 = (p) => `<div class="sg3 mb9">${[[0, "모두 같게"], [1, "날마다"]].map(([k, n]) => `<button class="${(p.each || 0) === k ? "on" : ""}" ${a("ke9", k)}>${n}</button>`).join("")}</div>`, tp1 = (t, f, k) => `<div class="c9 c90">${["06:00", "08:00", "12:00", "19:00", "21:00"].map((v) => `<button class="chip ${v === t ? "on" : ""}" ${a(f, k, v)}>${tl(v)}</button>`).join("")}</div>`;
  const wm9 = () => T9.wmn(), tm9 = (p) => p.mx ? Object.fromEntries(p.days.map((d) => [d, (p.mx[d] || 999) - wm9()])) : {}, estM = (p, W, SW) => {
    const e = P9.est(p, p.weeks, p.days.length).lo;
    if (!p.mx) return e;
    const T = (L) => L.reduce((s, w) => s + w.R.reduce((q, r) => q + r.m, 0), 0), x = T(W) || 1, y = T(SW);
    return Math.round((p.now - (p.now - e) * Math.max(0.25, Math.min(1, y / x))) / 5) * 5;
  };
  const pv1 = (p, SW) => (SW[0] ? SW[0].R : []).map((r) => `<div class="r9" style="--c:${cv(T9.g9(r))}"><div class="r9h"><span class="r9d"><b>${K7[dw(r.day)]}</b><small>${pd(r.day).getDate()}</small></span><span class="f1"><span class="r9n"><b>${T9.nm9(r)}</b><b class="r9m">${r.m}분</b></span><small>${T9.jn(T9.tv(r), r.src !== "p9" && r.jm == null ? "담은 것" : "", r.k === "str" ? "" : T9.key9(r))}</small>${r.k === "str" ? "" : T9.sqs(r, 22)}</span></div></div>`).join("");
  A.kd9 = (d) => {
    const p = M.p;
    d = +d;
    if (!p.days.includes(d) && P9.novice(real(p)) && p.days.length >= 4) return toast("처음에는 한 주에 네 번까지예요");
    if (!p.days.includes(d) && p.days.length >= 6) return toast("하루는 쉬어요");
    p.days = p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d].sort();
    p.n = Math.max(2, p.days.length);
    if (p.days.length) {
      p.long = p.days.includes(p.long[0]) ? p.long : p.days.includes(p.long[1]) ? [p.long[1]] : [p.days[p.days.length - 1]];
      if (!p.lu && p.long.length === 1 && p.long[0] < 5 && d > 4 && p.days.includes(d)) p.long = [d];
    }
    K9.end();
  };
  A.lg9 = (d) => {
    const p = M.p;
    d = +d;
    const L = p.long.includes(d) ? p.long.filter((x) => x !== d) : !p.lu && p.long.length === 1 && p.long[0] < 5 && d > 4 ? [d] : [...p.long, d].slice(-2);
    p.lu = 1;
    if (!L.length) return toast("1일 이상 선택해 주세요");
    if (!L.some((x) => p.days.includes(x)) && p.days.length >= 6) return toast("하루는 쉬어요");
    if (L.length === 1 && !p.days.includes(L[0]) && p.long.includes(d) && p.days.includes(d)) {
      p.days = p.days.map((x) => x === d ? L[0] : x).sort();
    }
    p.long = lgo(L, p);
    K9.end();
  };
  A.kt9 = (k, v) => {
    M.p.t[k] = v;
    K9.end();
  };
  A.ke9 = (v) => {
    M.p.each = +v;
    if (!+v) M.p.t = { all: M.p.t.all };
    K9.end();
  };
  A.km9 = (k, v) => {
    const p = M.p;
    p.mq = [...p.mq || [0, 0]];
    p.mq[+k] = +v;
    const [x, y] = p.mq;
    p.mx = x || y ? Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, (d > 4 ? y : x) || 999])) : null;
    K9.end();
  };
  A.ks9 = (v) => {
    M.p.st = +v;
    K9.end();
  };
  A.kd99 = (d, m) => {
    const p = M.p;
    p.mx = { ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((q) => [q, 999])), ...p.mx || {}, [d]: +m || 999 };
    if (Object.values(p.mx).every((v) => v >= 900)) p.mx = null;
    p.mq = null;
    K9.end();
  };
  const make9 = () => {
    nst9(M.p);
    const p = real(M.p), W = P9.weeks(p), o = on9(), z = st9(), start = st0(M.p), st = M.p.st;
    if (!W.W) return null;
    const mx = P9.novice(p) ? Math.max(20, p.can || 0) : Math.max(20, p.max || 0);
    S.me9 = p.now && !p.est ? p.rd && p.rn ? { dist: p.rd, now: p.rn, max: mx } : { dist: p.dist, now: p.now, max: mx } : { ...S.me9 || { dist: 10, now: 0 }, max: mx };
    if (st === 3) T9.onL().forEach((x) => {
      x.at = wkN(x);
      x.st = "stop";
      x.off = TODAY;
      strip(x);
    });
    const pr = { id: ++z.n, name: nam(p), st: o && st === 2 ? "wait" : "on", start, p: { ...p, n: p.days.length }, W: W.W, ov: {}, next: M.p.next };
    z.L.unshift(pr);
    fill9(pr);
    return pr;
  };
  const simW = () => T9.sim(() => {
    const pr = make9();
    return pr ? pr.W.map((w, i) => ({ ...w, R: T9.its(pr, i).filter((z) => !z.x.sk).sort((a2, b) => a2.k < b.k ? -1 : 1).map((z) => ({ ...z.x, day: z.k })) })) : [];
  });
  A.mk99 = () => {
    const s = snap(), p = M.p, pr = make9();
    S.lt9 = p.t.all || S.lt9;
    M.p = null;
    stack.length = 1;
    TS.t = "prog";
    re();
    A.wk9(pr.id, 0);
    say9(`${md(pd(pr.start))} 시작, ${p.race ? md(pd(p.race.d)) + " 대회" : dfull(kn(wkS(pr, pr.W.length - 1), 6)) + "에 끝나요"}`, () => {
      while (stack.length > 1) stack.pop();
      undo(s)();
    });
  };
  K9.h = { RG, real, gb, gl, rcn, isT, graph, lane, LN, sp1, alt0, alt9, wa0, simW, both, st0, estM, midL, make9, nst9, setN };
  const Y = {};
  const cut9 = (o, k) => {
    for (const q in Plan.d) if (q >= k) Plan.d[q] = Plan.d[q].filter((x) => !(x.pid === o.id && x.src === "p9" && !x.done));
    o.till = k;
  };
  const yn = () => Object.assign(Y, { st: null, nm: "", w: 4, T: {}, up: 0, d: 0, g: "e", m: 30, sk: "rn", t: S.lt9 || "19:00", e: null, er: "", ea: 0, tt: {}, my: 0 });
  A.my9 = () => {
    if (!Y.T) yn();
    if (Y.st == null || Y.st === 2 && !on9()) Y.st = on9() ? 2 : 0;
    Y.e = null;
    go("my9");
  };
  K9.yn = yn;
  const yx_ = (z) => z.g === "s" ? null : { ...z, p0: !T9.vd9(), ...z.g === "w" ? { run: z.run || 1 } : {} }, yL = () => S.my9 ? S.my9.filter((q) => q.k === "run") : [], ylo = () => {
    if (!document.querySelector("#app.wide")) return "";
    const l = T9.lng9(), L = Object.keys(Y.T).flatMap((d) => Y.T[d].filter((z) => z.g !== "s").map((z) => z.m)), m = Math.max(0, ...L), c = yc0();
    return c && m > c ? T9.kl9() ? `${m}분은 최근 가장 긴 ${l}분보다 많이 길어요` : `${m}분은 지금 기록에 견줘 길어요` : "";
  }, yc0 = () => {
    const e = S.me9 || {};
    return T9.kl9() ? T9.lim9() : e.now ? P9.f5(Math.max(45, e.now / 60) * 1.25) : 0;
  };
  const YS = ["rn", "all", "core", "up", "glute", "thigh", "calf"], ysi = (z) => xmk(z.m, "p", z.s || "rn");
  A.ysk9 = (k) => {
    Y.sk = k;
    K9.end();
  };
  const yw = () => Object.keys(Y.T).reduce((s, d) => s + Y.T[d].length, 0);
  R.my9 = () => {
    const L = Y.T[Y.d] || [];
    return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1">직접 짜기</b></div><div class="pg9 nw9"><h1 class="hq9">한 주</h1><div class="my9">${[...K7].map((x, d) => `<button class="${Y.d === d ? "on" : ""}" aria-pressed="${Y.d === d}" ${a("yd9", d)}><b>${x}</b>${(Y.T[d] || []).map((z) => `<i style="--c:${cv(z.g)}">${z.m}</i>`).join("")}</button>`).join("")}</div>
<h2 class="h9">${K7[Y.d]}요일</h2>${L.map((z, i) => `<div class="r9 ${Y.e === i ? "op" : ""}" style="--c:${cv(z.g)}"><div class="r9h" role="button" tabindex="0" ${a("ye90", i)}>${til(z.g, 44)}<span class="f1"><span class="r9n"><b>${z.g === "s" ? SET(ysi(z)).n : P9.NM[z.g]}</b><b class="r9m">${z.m}분</b></span>${z.g === "s" ? "" : `<small>${T9.key9(yx_(z))}</small>${T9.sqs(yx_(z), 20)}`}</span><button class="ib" aria-label="빼기" ${a("yx9", i)}>${ic("x", 20)}</button></div></div>`).join("")}<div class="ya9">${["e", "l", "t", "f", "h", "r", "w", "s"].map((g) => `<button class="${Y.g === g ? "on" : ""}" style="--c:${cv(g)}" aria-pressed="${Y.g === g}" ${a("yg9", g)}>${til(g, 40)}<b>${g === "s" ? "헬스" : P9.NM[g]}</b></button>`).join("")}</div>${Y.g === "s" ? `<div class="c9 c90 ysk9">${YS.map((k) => `<button class="chip ${Y.sk === k ? "on" : ""}" aria-pressed="${Y.sk === k}" ${a("ysk9", k)}>${GP[k][0]}</button>`).join("")}</div>` : ""}<div class="n9 ny9"><button class="ib" aria-label="5분 줄이기" ${a("ym9", -5)}>${ic("minus", 22)}</button><b class="n9m">${Y.m}<small>분</small></b><button class="ib" aria-label="5분 늘리기" ${a("ym9", 5)}>${ic("plus", 22)}</button><button class="btn sm9" ${a("ya9")}>${Y.e != null ? "바꾸기" : ic("plus", 18) + "추가"}</button></div>${yL().length ? `<h2 class="h9">내 훈련</h2><div class="c9 c90">${yL().map((q, i) => `<button class="chip" ${a("ymy9", i)}>${esc(q.n || "내 훈련")} ${q.m}분</button>`).join("")}</div>` : ""}
<h2 class="h9">몇 주</h2>${chp([1, 2, 3, 4, 6, 8, 10, 12].map((w) => [w, w + "주"]), Y.w, "yw9")}<h2 class="h9">다음 주부터</h2><div class="sg3">${[[0, "똑같이"], [1, "조금씩 늘리기"]].map(([k, n]) => `<button class="${Y.up === k ? "on" : ""}" ${a("yu9", k)}>${n}</button>`).join("")}</div>${Y.up && yw() ? `<div class="aw9 mgt9">${wks().map((w, j) => `<button><b>${j + 1}주차</b><span class="f1"><b>${T9.tot9(w.R.length + (w.H || []).length, [...w.R, ...w.H || []].reduce((s, r) => s + r.m, 0))}</b></span></button>`).join("")}</div>` : ""}<h2 class="h9">시작하는 날</h2>${chp([[0, md(pd(kn(mon(TODAY), 7))) + " 월요일"], [1, "오늘"], ...on9() ? [[2, "하던 것 끝나고"]] : []], Y.st, "ys90")}${on9() && Y.st !== 2 ? `<p class="wa9">${ic("alert", 18)}<span>「${on9().name}」, ${ys0() > TODAY ? md(pd(kn(ys0(), -1))) + "까지만 해요" : "오늘 멈춰요"}</span></p>` : ""}<h2 class="h9">이름</h2><input class="in9" aria-label="이름" maxlength="14" value="${Y.nm}" placeholder="내 ${Y.w}주" oninput="K9.nm(this.value)"><div class="nb9">${Y.er ? `<div class="row sb yw90"><p class="wa9">${ic("alert", 18)}<span>${Y.er}</span></p><button class="btn gh sm9" ${a("ye9")}>${K7[yez()[0]]}요일을 편하게로</button></div>` : ""}${ylo() ? `<div class="row sb yw90"><p class="wa9">${ic("alert", 18)}<span>${ylo()}</span></p><button class="btn gh sm9" ${a("ycl9")}>${yc0()}분으로</button></div>` : ""}<button class="btn" ${yw() ? "" : "disabled"} ${a("ys9")}>${ic("check", 18)}이 프로그램으로</button></div></div>`;
  };
  const yez = () => {
    const H = (d) => (Y.T[d] || []).find((z) => "thf".includes(z.g)), A_ = (d) => (Y.T[d] || []).find((z) => "lthf".includes(z.g));
    for (let d = 0; d < 7; d++) {
      const e = (d + 1) % 7;
      if (!A_(d) || !A_(e)) continue;
      const L = Y.d === e ? [e, d] : [d, e], p = L.find(H);
      return p != null ? [p, H(p)] : [L[0], A_(L[0])];
    }
    return [0, {}];
  };
  const yk = () => {
    const D = Array.from({ length: 7 }, (_, d) => (Y.T[d] || []).some((z) => "lthf".includes(z.g)));
    Y.er = "";
    D.forEach((x, d) => {
      if (x && D[(d + 1) % 7]) Y.er = `${K7[d]}, ${K7[(d + 1) % 7]} 힘든 날이 붙어요`;
    });
  };
  A.yd9 = (d) => {
    Y.d = +d;
    Y.e = null;
    K9.end();
  };
  A.yg9 = (g) => {
    Y.g = g;
    if (g === "f" || g === "t" || g === "h") Y.m = Math.max(35, Y.m);
    if (g === "w") Y.m = 20;
    if (g === "s") Y.m = Math.min(60, Y.m);
    K9.end();
  };
  A.ym9 = (n) => {
    Y.m = Math.max(Y.g === "s" ? 5 : 10, Math.min(Y.g === "s" ? 60 : 300, Y.m + +n));
    K9.end();
  };
  A.ye90 = (i) => {
    i = +i;
    if (Y.e === i) Y.e = null;
    else {
      Y.e = i;
      const z = Y.T[Y.d][i];
      Y.g = z.g;
      Y.m = z.m;
      if (z.s) Y.sk = z.s;
    }
    K9.end();
  };
  A.ya9 = () => {
    const L = Y.T[Y.d] = Y.T[Y.d] || [];
    const z = { g: Y.g, m: Y.m, ...Y.g === "s" ? { s: Y.sk } : {} };
    if (Y.e != null) {
      L[Y.e] = z;
      Y.e = null;
    } else L.push(z);
    yk();
    K9.end();
  };
  A.yx9 = (i) => {
    Y.e = null;
    Y.T[Y.d].splice(+i, 1);
    yk();
    K9.end();
  };
  A.yw9 = (w) => {
    Y.w = +w;
    K9.end();
  };
  A.yu9 = (k) => {
    Y.up = +k;
    K9.end();
  };
  const ys0 = () => Y.st === 2 && on9() ? aft9() : Y.st === 1 ? TODAY : kn(mon(TODAY), 7);
  A.ye9 = () => {
    const [d, q] = yez(), o = { ...q };
    q.g = "e";
    delete q.i;
    yk();
    K9.end();
    toast(`${K7[d]}요일은 편하게 ${q.m}분으로`, () => {
      for (const k in q) delete q[k];
      Object.assign(q, o);
      yk();
      K9.end();
    });
  };
  A.yt9 = (k, t) => {
    Y.t = t;
    K9.end();
  };
  A.yea9 = (k) => {
    Y.ea = +k;
    K9.end();
  };
  A.ytd9 = (d, t) => {
    Y.tt[d] = t;
    K9.end();
  };
  A.ycl9 = () => {
    const c = yc0();
    for (const d in Y.T) Y.T[d].forEach((z) => {
      if (z.g !== "s" && z.m > c) z.m = c;
    });
    K9.end();
  };
  A.ymy9 = (i) => {
    const q = yL()[+i], x = R9.myx ? R9.myx(q) : null, g = x && x.g || "e";
    (Y.T[Y.d] = Y.T[Y.d] || []).push({ g, m: q.m, ...x && x.i != null ? { i: x.i } : {}, n: q.n });
    yk();
    K9.end();
  };
  A.ys90 = (k) => {
    Y.st = +k;
    K9.end();
  };
  const wks = () => {
    let hn = 0;
    const H = Object.keys(Y.T).flatMap((d) => Y.T[d].filter((z) => z.g === "s").map((z) => ({ d: +d, m: z.m, id: ysi(z), j: "h" + hn++ })));
    const B = Object.keys(Y.T).flatMap((d) => Y.T[d].filter((z) => z.g !== "s").map((z) => ({ ...z, d: +d }))), mx = Math.max(...B.map((z) => z.m), 0);
    let k = 1;
    return Array.from({ length: Y.w }, (_, i) => {
      const ez = Y.up && i % 4 === 3;
      if (i && Y.up && !ez) k = Math.min(1.5, k * 1.05);
      const f = ez ? k * 0.85 : Y.up ? k : 1;
      let j = 0, lg = 0;
      return { ez: !!ez, ...H.length ? { H } : {}, R: B.map((z) => {
        const l = !lg && z.m === mx && (lg = 1);
        return { ...z, j: j++, m: "el".includes(z.g) ? Math.max(10, P9.r5(z.m * f)) : z.m, ...l ? { lg: 1 } : {}, ...z.g === "w" ? { run: 1 } : {} };
      }) };
    });
  };
  A.ys9 = () => {
    const s = snap(), z = st9(), o = on9(), W = wks(), dy = [...new Set(W[0].R.map((r) => r.d))].sort(), pr = { id: ++z.n, name: Y.nm || `내 ${Y.w}주`, mine: 1, st: o && ys0() > TODAY ? "wait" : "on", start: ys0(), p: { aim: "mine", dist: 10, now: (S.me9 || {}).now || 0, can: 60, max: 60, wk: 0, n: dy.length, weeks: Y.w, days: dy, long: dy.length ? [dy[dy.length - 1]] : [], t: { all: Y.t, ...Y.ea ? Y.tt : {} }, mx: null }, W, ov: {} };
    if (o && ys0() <= TODAY) {
      o.at = wkN(o);
      o.st = "stop";
      o.off = TODAY;
      strip(o);
    } else if (o) cut9(o, ys0());
    z.L = z.L.filter((x) => {
      if (x.st !== "wait") return true;
      strip(x);
      return false;
    });
    z.L.unshift(pr);
    const w0 = Y.w, y0 = JSON.parse(JSON.stringify(Y));
    yn();
    fill9(pr);
    stack.length = 1;
    redo();
    A.wk9(pr.id, 0);
    say9(`${md(pd(pr.start))} 시작, ${w0}주`, () => {
      while (stack.length > 1) stack.pop();
      Object.assign(Y, y0);
      undo(s)();
    });
  };
  ["new9", "q9", "qn9", "aim9", "dist9", "race9", "rgn90", "unk9", "can9", "max9", "wk99", "n9", "nws9", "w9", "sp9", "fd90", "kd9", "lg9", "kt9", "ke9", "km9", "ks9", "mid9", "mk99", "my9", "yd9", "yg9", "ym9", "ya9", "yx9", "yw9", "yu9", "ys9", "ye9", "yt9", "ys90", "ye90", "rec9", "rd9", "gls9", "kd99", "yea9", "ytd9", "ycl9", "ymy9", "ysk9", "rk90", "go99"].forEach(T9.strp);
  A.newp = () => A.new9();
  A.st90 = (u) => {
    T9.U.o = null;
    hub();
    G9.H.u = u;
    G9.draw();
  };
  T9.strp("st90");
  Object.assign(K9, { real, st0, fx, isT, tm9, estM });
})();
S.p9 || (S.p9 = { L: [], n: 1 });
T9.rcy();
