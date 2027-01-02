const G9 = (() => {
  const { on9, pr9, st9, g9, nm9, cv, til, tl, dl, hm9, sqs, sqb, lines, key9, src9, sg9, snap, undo, say9, opt, wkS, wkN, kn, kd, dw, mon, missed, vd9, hot, tsort, wmn, wcnt, mine, guard, redo, fill9, K7 } = T9, f5 = P9.f5;
  const H = { u: null, s: 0, op: 0, wu: 0, more: 0, ch: 0, ok: "", ot: "", d: 5, t: 30, c: null }, wu = () => {
    wmn();
    return H.sk ? S.ws9 || (S.ws9 = { w: 0, c: 0 }) : S.wu9;
  };
  IC.cloud = "M7 18a4 4 0 0 1-.5-7.970A5.500 5.500 0 0 1 17 9.500a4.200 4.200 0 0 1 .5 8.500zM9 21l.5-1M13 21l.5-1";
  IC.heat = "M12 4v9M9.500 14.500V5.500a2.500 2.500 0 0 1 5 0v9a4 4 0 1 1-5 0z";
  IC.dust = "M4 8h10a2.500 2.500 0 1 0-2.500-2.500M4 12h14a2.500 2.500 0 1 1-2.500 2.500M4 16h7a2 2 0 1 1-2 2";
  IC.mill = "M4 18h16M6 18l2-3h10M18 15l-2-10h-3";
  const full = (s, m) => {
    const d = m - P9.flat(s).reduce((q, x) => q + x.m, 0), A2 = s.end && s.end.length ? s.end : s.L, B = s.L, z = A2.at(-1), w = B[0];
    if (d < 0.5 || !z || z.n !== "e" || !/^(천천히|조깅)/.test(z.t)) return s;
    const g = (x, p2) => ({ ...x, m: Math.round((x.m + p2) * 10) / 10, t: `${wide9() ? "천천히" : "조깅"} ${Math.round(x.m + p2)}분` }), p = w && w !== z && w.n === "e" ? Math.max(0, d - 5) : 0, L = [...B], end = s.end ? [...s.end] : s.end;
    if (p) L[0] = g(w, p);
    if (end && end.length) end[end.length - 1] = g(z, d - p);
    else L[L.length - 1] = g(z, d - p);
    return { ...s, L, end, tot: m };
  };
  {
    const o = P9.segs;
    P9.segs = (g, m, v, q) => {
      const s = o(g, m, v, q);
      if (s && !(q && q.i && q.i.v) && "fhtr".includes(g)) return full(s, m);
      if (q && q.i && q.i.v || g !== "w" || !s || !s.pair || !m || Math.abs(m - s.tot) < 0.5) return s;
      const p = s.pair[0].m + s.pair[1].m, b = s.tot - p * s.rep, rep = Math.max(1, Math.floor((m - b) / p + 1e-3)), z = Math.round((m - b - rep * p) * 10) / 10, end = [...s.end || []];
      if (z > 0) end.push({ ...s.pair[1], t: s.pair[1].t.replace(/[\d.]+분/, z + "분"), m: z });
      return { ...s, rep, end, tot: m };
    };
  }
  const now = () => SK.n0 * 60, mt = (t) => t.split(":").reduce((h, m) => h * 60 + +m, 0), hh = (v) => {
    v = (Math.round(v) + 1440) % 1440;
    return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0");
  };
  const tOf = (x) => x.jm != null && JM[x.jm] ? JM[x.jm].t : x.t || "19:00", jm = (x) => x.jm != null && JM[x.jm];
  const mine9 = (x) => x.src !== "p9" || x.pid == null || (T9.pr9(x.pid) || {}).st !== "wait";
  const todo = () => (Plan.d[TODAY] || []).filter((x) => !x.done && !x.sk && x.src !== "one" && mine9(x)).sort((p, q) => mt(tOf(p)) - mt(tOf(q)) || (p.k === "str") - (q.k === "str")), donel = () => {
    const L = (Plan.d[TODAY] || []).filter((x) => x.done);
    return window.RX8 ? RX8(TODAY, L).slice(0, L.length) : L;
  };
  const miss = () => !wide9() && on9() && window.WK7 && WK7.brk && WK7.brk(on9()) ? [] : [-1, -2].flatMap((n) => (Plan.d[kd(n)] || []).filter((x) => x.jm == null && missed(kd(n), x)).map((x) => ({ k: kd(n), x })));
  function first(L) {
    const n = now(), U = L.filter((x) => !T9.tv(x));
    L = L.filter((x) => T9.tv(x));
    const due = L.filter((x) => {
      const t = mt(tOf(x)), nx = L.map((y) => mt(tOf(y))).find((v) => v > t);
      return t <= n && n < Math.min(t + 180, nx ?? 9999);
    });
    return due[0] || U[0] || L.find((x) => mt(tOf(x)) > n) || L.at(-1);
  }
  const nov = () => {
    const pr = on9();
    if (pr) return P9.novice(pr.p);
    if (st9().L.some((z) => !P9.novice(z.p))) return false;
    return !Object.keys(Plan.d).some((k) => k <= TODAY && Plan.d[k].some((x) => x.k === "run" && x.done && x.g !== "w" && (x.did || x.m) >= 30));
  };
  const dn_ = (k) => k === kd(1) ? "내일" : diff(k) < 7 ? K7[dw(k)] + "요일" : md(pd(k));
  const nx9 = () => {
    for (const k of Object.keys(Plan.d).sort()) if (k > TODAY) {
      for (const x of Plan.d[k]) if (!x.done && !x.sk && mine9(x)) return { k, x };
    }
  };
  const kv5 = () => {
    const v = vd9();
    return !v || nov() && (wide9() || on9()) ? 0 : v;
  }, kmin = () => {
    const v = kv5() || (wide9() ? 0 : P9.v0(1e4, 3780));
    if (!v) return 8;
    const b = P9.band(v, "e");
    return (b[0] + b[1]) / 120;
  };
  const mk1 = (o) => ({ u: "one" + Date.now().toString(36) + (mk1.n = (mk1.n || 0) + 1), src: "one", k: "run", ...o }), walk20 = () => ({ id: P9.LID.w, n: P9.NM.w, g: "w", run: 1, m: 20, p0: 1 }), FR = { n: () => ({ id: FREE_, n: "자유 러닝", m: 0, fg: ["자유롭게"] }), w: () => ({ id: FREE_, n: "걷기", m: 0, fg: ["걷기"], wk0: 1 }), d: (d) => ({ id: FREE_, n: P9.DS[Math.floor(d)] && d % 1 ? P9.DS[Math.floor(d)] : d + "km", m: wide9() ? f5(d * kmin() + 4.9) : n5m(d * kmin()), ab: 1, fg: [d + "km", d] }), t: (m) => ({ id: FREE_, n: hm9(m) + " 달리기", m, ft: 1, fg: [hm9(m), 0, m] }) };
  const base = () => mk1({ ...nov() ? walk20() : FR.n(), u: "one0", ps: 1 }), one = () => S.one9 && S.one9.d === TODAY ? S.one9.x : null;
  function now9() {
    const L = todo(), o = one(), w_ = H.wku && Plan.find(H.wku), x = w_ ? w_[2] : H.u && (L.find((y) => y.u === H.u) || (o && H.u === o.u ? o : null)) || first(L) || base(), r = [...o && o !== x ? [o] : [], ...L.filter((y) => y !== x)], pair = x.jm == null && !x.ps ? r.find((y) => y.k !== x.k && y.jm == null) : null;
    return { x, r, pair, rs: rest9() };
  }
  function tidy() {
    for (const k in Plan.d) {
      const L = Plan.d[k].filter((x) => x.src === "one" && !x.done);
      if (L.length) {
        Plan.d[k] = Plan.d[k].filter((x) => !L.includes(x));
        if (k === TODAY && !L.at(-1).ps) S.one9 = { d: TODAY, x: L.at(-1) };
        Plan.save();
      }
    }
    if (S.one9 && S.one9.d !== TODAY) delete S.one9;
  }
  const rest9 = () => {
    const p_ = T9.on9();
    if (!wide9() && p_ && p_.lv) return null;
    const r = T9.rest9();
    return r && (r.pr || r.n >= 14) ? r : null;
  };
  const setg = (x, g, m) => {
    x.g = g;
    x.n = P9.NM[g];
    x.id = P9.LID[g];
    x.m = m;
    if (g !== "w") delete x.run;
  };
  function soft() {
    let c = 0;
    for (const x of Plan.d[TODAY] || []) if (x.pre && !x.done) {
      unpre(x);
      c = 1;
    }
    c && Plan.save();
  }
  const unpre = (x) => {
    if (x.pre) {
      const p = x.pre;
      setg(x, p.g, p.m);
      if (p.run) x.run = p.run;
      delete x.pre;
      delete x.me;
    }
  };
  {
    const o = A.rst9;
    A.rst9 = (k) => {
      for (const x of Plan.d[TODAY] || []) unpre(x);
      H.u = null;
      o(k);
    };
  }
  const BAD = [["bolt", (w) => w.lt, "번개"], ["cloud", (w) => w.mm >= 15, "큰비"], ["cloud", (w) => w.sn >= 3, "큰눈"], ["heat", (w) => w.t >= 33, "폭염"], ["heat", (w) => w.t <= -12, "한파"], ["dust", (w) => w.pm > 150 || w.pf > 75, "미세먼지 매우 나쁨"]];
  IC.bolt = IC.bolt || "M13 3L5 14h6l-1 7 8-11h-6z";
  function bad(x, T) {
    if (x.k === "str" || Run.ind) return null;
    const n = now(), t = mt(tOf(x)), a2 = H.s ? [[n + H.s, n + H.s + T]] : [[n, n + T], ...!x.ps && T9.tv(x) && t > n ? [[t, t + T]] : []], Q = W.filter((w) => a2.some(([p, q]) => w.h * 60 + 60 > p && w.h * 60 < q));
    for (const [i, f, l] of BAD) {
      const w = Q.find(f);
      if (w) return { i, t: `${w.h * 60 <= n ? "지금" : tl(hh(w.h * 60))} ${l}` };
    }
    return null;
  }
  const r9 = (x) => x.i && x.i.v && typeof R9 !== "undefined" ? R9 : null;
  const tot = (L) => L.some((x) => x.k === "run" && !x.m) ? 0 : L.reduce((s, x) => s + x.m, 0) + wu().w + wu().c;
  const chain = (q) => H.all ? todo() : H.ch && q.pair ? [q.x, q.pair] : [q.x];
  const xtra = (x) => {
    const pr = T9.pr9(x.pid), lv = pr && pr.lv, k5 = x.k === "run" && x.g ? x.g === "h" ? "" : vd9() || lv ? pbx(x, lv ? pr.p.dist : void 0) : "" : "";
    return (k5 ? `<p class="gh5k"><b>${k5}</b>${x.g === "h" ? "" : "페이스"}</p>` : "") + (0 ? `<p class="gh5k gl9">${GD7[x.g === "w" && x.run >= 30 ? "e" : x.g] || GL7(x)}</p>` : "") + (!wide9() && lv && x.g === "l" && typeof x.i === "number" && x.i > 15 ? `<p class="gh5k g2r">${(x.i & 15) === 2 ? "마지막에" : "레이스페이스"} <b>${T9.pb("r", pr.p.dist)}</b></p>` : "") + ((z2) => z2 ? `<p class="gh5k g2r">아침 <b>${z2[0]}</b>km, 저녁 <b>${z2[1]}</b>km</p>` : "")(!wide9() && lv && !x.ps && PG5.sp5(pr, x));
  };
  const kid = (x) => x.k === "str" ? `${x.at && x.at.id === x.id ? "이어서, " : ""}동작 ${(x.mv || SET(x.id).mv).length}개, ${x.rd ? x.rd + "세트" : GS.sets(GS.of(x.id))}` : jm(x) ? `${JM[x.jm].p}, ${JM[x.jm].km}km` : x.fg ? "" : x.p0 && x.g === "w" ? P9.how(sg9(x), "w") : (r9(x) ? r9(x).key(x) : key9(x)).replace(/^(?=\d+[:']\d\d"? ?~)/, "페이스 ");
  const crs9 = (x) => !!document.querySelector("#app.wide") && x.k === "run" && x.crs != null && !Run.ind && COURSES[x.crs] || null, crl = (x) => {
    const c = crs9(x);
    return c ? `<em class="cr9 p9-cr">${ic("pin", 14)}<span>${c.n}</span></em>` : "";
  };
  const nw = (s) => s.replace(/「[^」]*」/, (q) => `<span class="p9-nw">${q}</span>`);
  const sub = (x) => x.ps ? "" : x.src === "one" ? "오늘만" : T9.jn(T9.tv(x), x.src === "p9" ? src9(x).replace(/,? *\d+주차$/, "") : src9(x));
  const mins = (x) => x.m ? `${x.ab ? "약 " : ""}${hm9(x.m)}` : "";
  const tl_ = (i, c, w) => `<span class="ztl" style="--c:var(--${c});width:${w}px;height:${w}px">${ic(i, Math.round(w * 0.56))}</span>`, icn = (x, w) => x.wk0 ? til("w", w) : x.fg ? tl_(x.ft ? "timer" : x.ab ? "road" : "route", "e", w) : x.k === "run" && jm(x) ? tl_("ppl", "e", w) : til(g9(x), w);
  function fig(x) {
    if (x.k === "str") {
      const L = (x.mv || SET(x.id).mv).filter(mvk).slice(0, 6);
      return `<div class="p9-mv ${L.length > 4 ? "" : "m4"}">${L.map((k) => `<span>${m3(k)}</span>`).join("")}</div>`;
    }
    if (x.fg || jm(x)) return "";
    if (x.g) {
      const s = sg9(x);
      if (s && !s.rep && s.L.length === 1 && !(s.end || []).length) return '<div class="p9-1"></div>';
      return r9(x) ? `<div class="p9-rv">${r9(x).big(x)}</div>` : sqb(x);
    }
    return sqs(x, 84);
  }
  const det = (x) => {
    const w = x.g && P9.WHY[x.g];
    return `<div class="p9-dt">${x.g ? r9(x) ? r9(x).lines(x) : lines(x) : ""}${w ? `<p class="w9">${w[0]}<br><b>${w[1]}</b></p>` : ""}<div class="b9">${jm(x) ? `<button ${a("join", x.jm)}>${ic("x", 20)}참가 취소</button>` : x.src === "one" ? `<button ${a("gox9")}>${ic("x", 20)}삭제</button>` : `<button ${a("wd9", x.u)}>${ic("cal", 20)}다른 날</button><button ${a("x9", x.u)}>${ic("x", 20)}삭제</button>`}</div></div>`;
  };
  const wux = () => {
    const z = wu();
    return z.w || z.c ? `${z.w ? `<span>준비 ${z.w}분</span>` : "<span>준비 끔</span>"}${z.c ? `<span>마무리 ${z.c}분</span>` : "<span>마무리 끔</span>"}` : "<span>준비 끔</span><span>마무리 끔</span>";
  };
  function btns(x) {
    const fix = !x.m || jm(x) || x.ab || "zy".includes(x.g || "-"), st = (n) => `<button aria-label="5분 ${n < 0 ? "줄이기" : "늘리기"}" data-gh="${n}" ${a("gm9", n)}>${ic(n < 0 ? "minus" : "plus", 20)}</button>`;
    return `<div class="p9-bt">${fix ? "" : `<span class="p9-mn">${st(-5)}<b id="gmn9">${x.m}분</b>${st(5)}</span>`}${jm(x) ? `<button ${a("join", x.jm)}>참가 취소</button>` : x.ps ? "" : x.src === "one" ? `<button ${a("gox9")}>삭제</button>` : `<button ${a("nx9", x.u)}>내일로</button>`}<button class="p9-wu" aria-expanded="${!!H.wu}" aria-label="준비운동 ${wu().w || "끔"}, 마무리운동 ${wu().c || "끔"}" ${a("gwo9")}>${wux()}</button></div>${H.wu ? `<div class="p9-wp">${[["w", "준비"], ["c", "마무리"]].map(([k, n]) => `<div><b>${n}</b>${[0, 5, 10, 15].map((m) => `<button class="${wu()[k] === m ? "on" : ""}" aria-pressed="${wu()[k] === m}" ${a("gws9", k, m)}>${m ? m + "분" : "끔"}</button>`).join("")}</div>`).join("")}</div>` : ""}`;
  }
  const row = (i, b, s, act, r = "") => `<div class="p9-r"><button class="p9-rb" ${act}>${i}<span class="f1"><b class="el">${b}</b>${s ? `<small class="el">${s}</small>` : ""}</span>${r ? "" : ic("right", 18)}</button>${r}</div>`, pill = (t, on, ...f) => `<button class="p9-pl ${on ? "on" : ""}" ${on == null ? "" : `aria-pressed="${!!on}"`} ${a(...f)}>${on ? ic("check", 16) : ""}${t}</button>`;
  const NUM = ["", "하나", "둘", "셋", "넷", "다섯"];
  const ofb = () => {
    const pr = T9.on9(), o = pr && pr.off;
    return o && o[0] <= TODAY && o[1] > TODAY ? `<button class="lvtp of9" ${a("w7r")}><span>${md(pd(o[1]))}부터 재개</span><b>훈련 재개</b></button>` : "";
  };
  function rows(q) {
    const L = [], { x, r, pair } = q;
    if (q.rs && (!q.rs.pr || q.rs.pr.mine)) L.push(`<div class="p9-r p9-ln">${ic("repeat", 20)}<b>${q.rs.n}일 만이에요. 편하게 짧게부터</b></div>`);
    r.forEach((y) => L.push(row(icn(y, 38), `${nm9(y)} ${mins(y)}`, !wide9() && y.src === "p9" && y.k === "run" ? y.g === "w" ? "" : PG5.r1(PG5.kv(y)) + "km" : !wide9() && jm(y) ? `${jt(JM[y.jm].t)}, ${JM[y.jm].p}` : ((z) => wide9() ? z : z === "직접 추가" ? "" : z.replace(/[「」]/g, ""))(sub(y)), a("gsw9", y.u), y === pair && wide9() ? (H.ch || !wide9() ? "" : pill("이것만", null, "gsw9", y.u)) + pill(wide9() ? "이것도" : H.ch ? "추가됨" : ic("plus", 16) + "추가", H.ch, "gch9") : "")));
    if (!wide9()) return L.filter((z) => !z.includes("p9-ln")).slice(0, H.more ? 9 : 2).join("") + (r.length > 2 && !H.more ? `<button class="p9-mo" ${a("gmo9")}>${NUM[r.length - 2] || r.length - 2 + "개"} 더 ${ic("down", 16)}</button>` : "");
    miss().forEach(({ k, x: y }) => L.push(row(icn(y, 38), `${K7[dw(k)]}요일 미완료`, `${nm9(y)} ${mins(y)}`, a("gms9", y.u))));
    if (x.ps) {
      const n = nx9(), p = !on9() && st9().L.find((z) => z.st === "stop");
      donel().slice(-1).forEach((y) => L.unshift(`<div class="p9-r p9-ln p9-ok">${ic("check", 20)}<b>${nm9(y)} ${y.did || y.m}분 완료</b></div>`));
      if (n && n.x.jm == null) L.push(row(icn(n.x, 38), `${nm9(n.x)} ${mins(n.x)}`, T9.jn(dn_(n.k), T9.tv(n.x)), a("gcal9", n.k), pill("오늘 하기", null, "td9", n.x.u)));
      if (p) L.push(row(til("z", 38), p.name, `${p.at + 1}주차에 멈춤`, a("gwk9", p.id), pill("이어 가기", null, "go9", p.id)));
    }
    const m = L.length - 2;
    return m > 0 && !H.more ? L.slice(0, 2).join("") + `<button class="p9-mo" ${a("gmo9")}>${NUM[m] || m + "개"} 더 ${ic("down", 16)}</button>` : L.join("");
  }
  function top9() {
    const pr = on9();
    if (pr && pr.start <= TODAY) {
      const c = wkN(pr), [d, t] = wcnt(pr, c);
      return [pr.lv ? window.WK7 ? ((i) => {
        if (!WK7.pl(pr, i)) return "이번 주 짜기";
        const D = T9.ks7(pr, i).reduce((q, k) => q + WK7.dn1(k), 0);
        return `이번 주 ${WK7.f1(D)} / ${WK7.wt(pr, i)}${pr.p.nv ? "분" : "km"}`;
      })(c) : `이번 주 ${t}회 중 ${d}회` : `${pr.W.length}주 중 ${c + 1}주차, ${t}회 중 ${d}회 완료`, a("gwk9", pr.id)];
    }
    const n = nx9();
    return n ? [`다음: ${dn_(n.k)}, ${nm9(n.x)}`, a("gcal9", n.k)] : wide9() ? null : ["주간 계획", a("gpl9")];
  }
  A.gpl9 = () => {
    const w = wide9();
    if (!w) GO222.kp();
    A.gx9();
    tabgo("train", "train", { t: "prog" });
    if (!w) GO222.rt();
  };
  const cbk = (q) => T9.restC() + (q.x.ps ? "" : `<div class="p9-r p9-ln">${icn(q.x, 34)}<b>오늘은 ${nm9(q.x)} ${q.x.m}분</b></div>`);
  const G5v = (L, v, f, k) => `<div class="k5v">${L.map(([m, n]) => `<button class="${v === m ? "on" : ""}" aria-pressed="${v === m}" ${a(f, k, m)}>${n}</button>`).join("")}</div>`;
  const wide9 = () => !!document.querySelector("#app.wide");
  const alldone = (x) => !wide9() && !H.ad && x.ps && !!donel().length;
  A.gad9 = () => {
    H.ad = 1;
    draw();
  };
  {
    const h = A.hub;
    A.hub = (...q) => {
      H.ad = 0;
      h(...q);
    };
  }
  const doneV = () => {
    const n = nx9(), nvd = (x) => !wide9() && x.k === "run" && (nov() || x.g === "w" || x.nk) && !(x.dk >= 0.1), K = (x) => nvd(x) ? [x.did || x.m, "분"] : !wide9() && x.k === "run" && (nov() || x.g === "w") ? [x.dk < 10 ? x.dk.toFixed(1) : Math.round(x.dk), "km"] : x.k === "run" ? ((v) => v >= 0.1 ? [!wide9() && v >= 1 ? Math.round(v) : v < 10 && v % 1 ? v.toFixed(1) : Math.round(v), "km"] : [x.did || x.m, "분"])(WK7.kv ? WK7.kv(x) : PG5.kv(x)) : [x.did || x.m, "분"];
    return `<div class="gh5 dn8"><h1>오늘 <em>완료</em></h1><div class="dn8l">${donel().map((x) => {
      const [v, u] = K(x);
      return `<div><span><b${x.k === "run" ? ` data-g="${x.g}"` : ""}>${nm9(x)}</b>${x.k === "run" && !nvd(x) ? `<small>${x.did || x.m}분</small>` : ""}</span><em>${v}<i>${u}</i></em></div>`;
    }).join("")}</div>${n && n.x.jm == null ? `<p>다음 <b>${T9.jn(dn_(n.k), `${nm9(n.x)} ${mins(n.x)}`)}</b></p>` : ""}</div>`;
  };
  const off12 = (x) => !wide9() && !!x.ps, plan12 = () => {
    const p = on9();
    return !!(p && p.lv && !p.nr && !p.df);
  };
  const body12 = () => {
    if (donel().length) return doneV();
    const n = nx9();
    return `<div class="gh5 of12"><h1>${plan12() ? "오늘은 <em>휴식</em>" : "오늘 훈련 없음"}</h1>${ofb()}${n && n.x.jm == null ? `<p>다음 <b>${T9.jn(dn_(n.k), `${nm9(n.x)} ${mins(n.x)}`)}</b></p>` : ""}</div>`;
  };
  function body(q) {
    const x = q.x;
    if (off12(x)) return body12();
    if (alldone(x)) return doneV();
    if (q.rs && q.rs.pr && !q.rs.pr.mine) return cbk(q) + rows(q);
    H.sk = x.k === "str";
    const w5 = bad(x, Math.max(30, tot(chain(q)))), fix = !x.m || jm(x) || x.ab || "zy".includes(x.g || "-"), pr = T9.pr9(x.pid), lv = pr && pr.lv, c = x.k === "run" && x.g && window.PG5 && PG5.cmp(x), nm = x.k === "str" || !x.g ? nm9(x) : TERM9(x), z = wu(), k5 = x.k === "run" && x.g ? x.g === "h" ? "" : vd9() || lv ? pbx(x, lv ? pr.p.dist : void 0) : "" : "", s5 = jm(x) && !wide9() ? `${jt(JM[x.jm].t)}, ${JM[x.jm].p}` : x.ps || lv && !wide9() ? "" : x.src === "own" ? "" : ((z2) => !wide9() && z2 === "직접 추가" ? "" : z2)(sub(x)).replace(/[「」]/g, "");
    return `<div class="gh5">${s5 || Run.ind && x.k === "run" ? `<p class="gh5s">${[s5, Run.ind && x.k === "run" ? "러닝머신" : ""].filter(Boolean).join(", ")}</p>` : ""}<h1 class="${!wide9() && x.ps && (on9() || donel().length) ? "gh6" : ""}">${x.ps ? donel().length ? "오늘 완료" : on9() ? "휴식일" : nm : nm === FREE_ ? "자유 러닝" : nm}</h1>${x.ps && (on9() || donel().length) ? `<p class="gh5k ${wide9() ? "" : "gk6"}"><b>${nm === FREE_ ? "자유 러닝" : nm}</b></p>` : ""}${x.fg && !x.wk0 && !wide9() ? `<div class="k5v g9f">${[["30분", x.ft && x.m === 30, a("gt5", 30)], ["5km", x.ab && x.fg[1] === 5, a("gd5", 5)], ["10km", x.ab && x.fg[1] === 10, a("gd5", 10)], ["자유", !x.m, a("gof9", "n")]].map(([n, o, c2]) => `<button class="${o ? "on" : ""}" aria-pressed="${!!o}" ${c2}>${n}</button>`).join("")}</div>` : ""}${wide9() ? "" : ofb()}${x.m ? `<div class="gh5m">${x.ab ? "<em>약</em>" : ""}<b id="gmn9">${x.jk || (x.m < 100 || !fix ? x.m : hm9(x.m))}</b>${x.jk ? "<small>km</small>" : x.m < 100 || !fix ? "<small>분</small>" : ""}<span class="f1"></span>${fix ? "" : `<button class="ib" aria-label="5분 줄이기" data-gh="-5" ${a("gm9", -5)}>${ic("minus", 24)}</button><button class="ib" aria-label="5분 늘리기" data-gh="5" ${a("gm9", 5)}>${ic("plus", 24)}</button>`}</div>` : ""}
${x.k === "str" ? fig(x) : x.g ? (TR5.cols(x) || "") + (k5 ? `<p class="gh5k"><b>${k5}</b>${x.g === "h" ? "" : "페이스"}</p>` : "") + (0 ? `<p class="gh5k gl9">${GD7[x.g === "w" && x.run >= 30 ? "e" : x.g] || GL7(x)}</p>` : "") + (!wide9() && lv && x.g === "l" && typeof x.i === "number" && x.i > 15 ? `<p class="gh5k g2r">${(x.i & 15) === 2 ? "마지막에" : "레이스페이스"} <b>${T9.pb("r", pr.p.dist)}</b></p>` : "") + ((z2) => z2 ? `<p class="gh5k g2r">아침 <b>${z2[0]}</b>km, 저녁 <b>${z2[1]}</b>km</p>` : "")(!wide9() && lv && !x.ps && PG5.sp5(pr, x)) : ""}${crl(x)}${w5 ? `<div class="p9-wx">${ic(w5.i, 20)}<b class="f1">${w5.t}</b><button ${a("gst9")}>헬스로</button></div>` : ""}</div>${rows(q)}${H.wu ? `<div class="gh5w"><div class="k5ln"><span>${H.wu === "c" ? "마무리운동" : "준비운동"}</span>${G5v([[0, "끔"], [5, "5분"], [10, "10분"], [15, "15분"]], z[H.wu === "c" ? "c" : "w"] || 0, "gws9", H.wu === "c" ? "c" : "w")}</div>` : `<div class="gh5w2">${[["w", "준비운동"], ["c", "마무리운동"]].map(([k, n]) => `<button aria-expanded="false" ${a("gw5", k)}>${n} <b>${z[k] ? z[k] + "분" : "끔"}</b>${ic("down", 16)}</button>`).join("")}`}</div>`;
  }
  function body_(q) {
    const x = q.x;
    const w = bad(x, Math.max(30, tot(chain(q)))), k = kid(x), s = sub(x) + (Run.ind && x.k === "run" ? (sub(x) ? ", " : "") + "러닝머신" : ""), tap = !x.ps;
    return `<section class="p9-c ${H.op ? "op" : ""} ${x.fg ? "fr" : ""}" style="--c:${x.k === "str" ? "var(--s)" : cv(g9(x))}"><${tap ? "button" : "div"} class="p9-h" ${tap ? `aria-expanded="${!!H.op}" ${a("gop9")}` : ""}>${icn(x, 48)}<span class="f1"><b class="p9-n">${nm9(x)}</b>${s ? `<small>${nw(s)}</small>` : ""}${crl(x)}</span>${x.m ? `<b class="p9-m ${x.m < 100 ? "" : "hm"}">${x.ab ? "<small>약</small> " : ""}${x.m < 100 ? `${x.m}<small>분</small>` : hm9(x.m)}</b>` : ""}${tap ? `<i class="p9-dn">${ic(H.op ? "up" : "down", 18)}</i>` : ""}</${tap ? "button" : "div"}>${fig(x)}${k && !H.op ? `<p class="p9-k">${k}</p>` : ""}${w ? `<div class="p9-wx">${ic(w.i, 20)}<b class="f1">${w.t}</b><button ${a("gst9")}>헬스로</button></div>` : ""}${H.op ? det(x) : ""}</section>${btns(x)}${rows(q)}`;
  }
  const SP = () => G17.SP(), c3 = (c) => `rgb(${c.join()})`, T9t = () => tot(chain(now9())) || 40, mx = () => Math.floor((SP() - Math.min(120, Math.max(30, T9t()))) / 10) * 10, h12 = (v) => Math.floor(v / 60) % 12 || 12;
  function dock() {
    return "";
    const n = now(), sp = SP(), st = [], R2 = [];
    if (mx() < 30) return "";
    for (let i = 0; i <= 24; i++) st.push(c3(G17.sky(n + i * sp / 24, 1)[1]) + ` ${(i / 0.24).toFixed(1)}%`);
    W.forEach((x) => {
      const v = x.h * 60 - n;
      if (!wet(x) || v < 0 || v >= sp) return;
      const l = R2.at(-1);
      l && l[1] === v ? l[1] = v + 60 : R2.push([v, v + 60, isn(x) ? "눈" : "비"]);
    });
    const h = sp / 60, q = h <= 5 ? 1 : h <= 11 ? 2 : h <= 16 ? 3 : 4, T = [0];
    for (let i = q; i < h; i += q) if (h - i >= q * 0.8) T.push(i);
    T.push(h);
    return `<div class="yds" id="yds" role="slider" tabindex="0" aria-label="시작할 시각" aria-valuemin="0" aria-valuemax="${mx()}"><div class="ysk" style="background:linear-gradient(90deg,${st.join()})">${R2.map((r) => `<span class="yrn ${r[2] === "눈" ? "ysw" : ""}" style="left:${r[0] / sp * 100}%;width:${(r[1] - r[0]) / sp * 100}%"><b>${r[2]}</b></span>`).join("")}</div><span class="ywn"><i></i></span></div><div class="yhr">${T.map((i, k) => `<span style="left:${i / h * 100}%">${k ? h12(n + i * 60) + "시" : "지금"}</span>`).join("")}</div>`;
  }
  const big = () => {
    const q = now9();
    if (off12(q.x)) return `<div class="yb12"><button class="yb" ${a("gof9", "n0")}>${ic("play", 21, 1)}자유 러닝</button><button class="yb yb2" ${a("gpk9", "str")}>헬스</button></div>`;
    if (alldone(q.x)) return `<button class="yb" ${a("gad9")}>${ic("plus", 21)}운동 추가</button>`;
    const L = chain(q), t = tot(L);
    if (H.s) return `<button class="yb" ${a("gat9")}>${ic("clock", 21)}${tl(hh(now() + H.s))}에 하기</button>`;
    return `<button class="yb" ${a("gs9")}>${ic("play", 21, 1)}시작${t ? `, ${wu().w + wu().c ? "총 " : ""}${L.some((x) => x.ab) ? "약 " : ""}${hm9(t)}` : ""}</button>`;
  };
  function tick() {
    const e = $("#hubx");
    if (!e) return;
    const v = now() + H.s, c = G17.sky(v), w = W.find((x) => x.h === Math.floor(v / 60)) || W.at(-1), o = now9().x.k !== "str" && !Run.ind;
    e.classList.toggle("ydk", G17.dark(c));
    c.forEach((z, i) => e.style.setProperty("--y" + (i + 1), c3(z)));
    e.classList.toggle("yrain", o && !!w.mm);
    e.classList.toggle("ysnow", o && !!w.sn);
    const q = e.querySelector(".ywn"), sp = SP(), D = Math.min(sp - H.s, Math.max(sp * 0.075, T9t()));
    if (q) {
      q.style.left = H.s / sp * 100 + "%";
      q.style.width = D / sp * 100 + "%";
      const s = $("#yds");
      s.setAttribute("aria-valuenow", H.s);
      s.setAttribute("aria-valuetext", H.s ? tl(hh(v)) : "지금");
    }
    const b = e.querySelector(".ybs"), n = big();
    if (b._k !== n) {
      b._k = n;
      b.innerHTML = n;
    }
  }
  function draw() {
    const e = $("#hubx");
    if (!e) return;
    soft();
    if (!wide9() && window.GO222) return GO222.draw(e);
    H.s = Math.min(H.s, Math.max(0, mx()));
    const q = now9(), t = top9(), v = vo(), y = e.querySelector(".p9-b")?.scrollTop || 0;
    if (!q.pair) H.ch = 0;
    e.classList.add("st5", "k5");
    e.innerHTML = `${PG5.bk(1, (T9.pr9(q.x.pid) || on9() || { p: { dist: 10 } }).p)}<div class="p9-t"><button class="ib" aria-label="뒤로" ${a("gx9")}>${ic("back", 24)}</button>${!wide9() ? `<span class="h12t">${off12(q.x) || q.x.src === "one" ? "" : `<b>${jm(q.x) ? "오늘의 정모" : "오늘의 훈련"}</b>`}<small>${md(pd(TODAY))} ${K7[dw(TODAY)]}요일</small></span>` : t ? `<button class="p9-tl" ${t[1]}><b class="el">${t[0]}</b>${ic("right", 18)}</button>` : '<span class="f1"></span>'}<button class="yco" aria-label="코치 ${v.n}" ${a("gv9")}><span>${ic("voice", 20)}</span></button></div><div class="p9-b">${body(q)}</div><div class="ydk0">${dock()}<div class="ybs"></div>${off12(q.x) ? `<button class="p9-ot" ${plan12() ? 'disabled aria-hidden="true" style="visibility:hidden"' : a("gpl9")}>계획 짜기</button>` : `<button class="p9-ot" ${alldone(q.x) ? 'disabled aria-hidden="true" style="visibility:hidden"' : a("got9")}>${wide9() ? "운동 변경 " + ic("up", 18) : "다른 운동"}</button>`}</div>`;
    tick();
    Mv.scan(e);
    Stage.scan(e);
    e.querySelector(".p9-b").scrollTop = y;
    $("#app").style.setProperty("--dk", e.querySelector(".ydk0").offsetHeight + "px");
    drag();
    fit_(e);
    e.classList.remove("hs1", "hs2", "hs3");
    if (!wide9() && !H.wu) {
      const b = e.querySelector(".p9-b");
      for (const k of ["hs1", "hs2", "hs3"]) if (b.scrollHeight > b.clientHeight + 2) e.classList.add(k);
    }
    if (H.op || H.wu) {
      const b = e.querySelector(".p9-b"), z = e.querySelector(H.wu ? ".p9-wp" : ".p9-dt");
      if (z && H.jump) {
        const r = z.offsetTop + z.offsetHeight - b.scrollTop - b.clientHeight;
        if (r > 0) b.scrollTop += r + 8;
      }
      H.jump = 0;
    }
  }
  function fit_(e) {
    const b = e.querySelector(".p9-b"), c = b.querySelector(".p9-c");
    if (!c || H.op) return;
    const o = () => b.scrollHeight - b.clientHeight, low = (s, m) => {
      const v = c.querySelector(s), d = o();
      if (!v || d <= 0) return;
      const h = v.getBoundingClientRect().height, g = v.querySelector("svg") || v;
      g.setAttribute("preserveAspectRatio", "none");
      v.style.height = Math.max(m, h - d) + "px";
    };
    low(".wq9>svg", 52);
    low(".q9b", 72);
    if (o() > 0) c.classList.add("fd0");
    ["fd1", "fd2", "fd3"].forEach((k, i) => {
      if (o() > 0) {
        c.classList.add(k);
        if (i < 2) {
          const v = c.querySelector(".wq9>svg");
          if (v) {
            v.style.height = "";
            low(".wq9>svg", i ? 40 : 52);
          }
        }
      }
    });
    if (H.wu && o() > 0) c.classList.add("fd4");
  }
  function drag() {
    const d = $("#yds");
    if (!d) return;
    let g = null;
    const set = (x) => {
      const v = Math.max(0, Math.min(mx(), Math.round(x / 10) * 10)), z = v < 15 ? 0 : v;
      if (z === H.s) return;
      H.s = z;
      tick();
    }, at = (e) => {
      const r = d.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * SP();
    };
    d.onpointerdown = (e) => {
      d.setPointerCapture(e.pointerId);
      const x = at(e), D = Math.max(SP() * 0.075, T9t());
      g = x >= H.s - 15 && x <= H.s + D + 15 ? x - H.s : D / 2;
      d.classList.add("ygr");
      if (x < H.s - 15 || x > H.s + D + 15) set(x - g);
    };
    d.onpointermove = (e) => {
      if (g != null) set(at(e) - g);
    };
    d.onpointerup = d.onpointercancel = () => {
      if (g == null) return;
      g = null;
      d.classList.remove("ygr");
      draw();
    };
    d.onkeydown = (e) => {
      const k = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30 }[e.key];
      if (k) {
        e.preventDefault();
        set(H.s + k);
      }
    };
  }
  const host = () => {
    let e = $("#hub9");
    if (!e) {
      e = document.createElement("div");
      e.id = "hub9";
      $("#app").insertBefore(e, $("#tb") || $("#layer"));
    }
    return e;
  };
  function shut() {
    const e = $("#hub9");
    if (!e || !e.innerHTML) return false;
    e.innerHTML = "";
    if (H.c) {
      H.c.st0 ? H.c.stay = H.c.st0 : delete H.c.stay;
      delete H.c.st0;
      H.c = null;
    }
    return true;
  }
  hub = function() {
    HB.c = "day";
    if ($("#hubx")) return draw();
    tidy();
    soft();
    S.pk9 = "";
    Object.assign(H, { u: H.kp || null, s: 0, op: 0, wu: 0, more: 0, ch: 0, ok: "", ot: "", sg: null, all: 0, wku: null, ys: {}, kp: null });
    try {
      history.pushState(null, "");
    } catch {
    }
    const c = H.c = cur();
    c.st0 = c.stay;
    c.stay = () => {
      if (shut()) {
        re();
        return true;
      }
      return c.st0 ? c.st0() : false;
    };
    host().innerHTML = '<section class="ygo p9 yup" id="hubx" role="dialog" aria-label="시작"></section>';
    draw();
  };
  hdraw = draw;
  {
    const o = A.close;
    A.close = (...x) => {
      if ($("#layer").innerHTML || !$("#hubx")) return o(...x);
      shut();
      re();
    };
  }
  const RUN = ["live", "player", "qnext"];
  {
    const p = paint;
    paint = function(x) {
      if (x !== void 0) shut();
      if (cur() && !RUN.includes(cur().n)) {
        tidy();
        soft();
        if (S.pk9 && !(cur().n === "train" && ["run", "str"].includes(TS.t) || ["run", "set"].includes(cur().n))) S.pk9 = "";
      }
      QU.log.forEach((o) => {
        const f = o.u && Plan.find(o.u);
        if (f && (f[2].g || f[2].fg)) o.n = wide9() ? nm9(f[2]) : GO222.nm(f[2]);
      });
      const r = p(x);
      if (["rdone", "qdone"].includes(cur().n)) setTimeout(ask, 650);
      return r;
    };
  }
  A.gx9 = () => {
    if (H.op || H.wu || H.more) {
      H.op = H.wu = H.more = 0;
      return draw();
    }
    shut();
    re();
  };
  A.gwk9 = (id) => {
    shut();
    A.wk9(id);
  };
  A.gcal9 = (k) => {
    shut();
    TS.cd = k;
    TS.cm = null;
    tabgo("train", "train", { t: "cal" });
  };
  A.gnew9 = () => {
    shut();
    A.new9();
  };
  A.gop9 = () => {
    H.op = !H.op;
    H.wu = 0;
    H.jump = 1;
    draw();
  };
  A.gw5 = (k) => {
    H.wu = k;
    draw();
  };
  A.gwo9 = () => {
    H.wu = !H.wu;
    H.op = 0;
    H.jump = 1;
    draw();
  };
  A.gmo9 = () => {
    H.more = 1;
    draw();
  };
  A.gch9 = () => {
    H.ch = !H.ch;
    draw();
  };
  A.gsw9 = (u) => {
    H.u = u;
    H.op = H.wu = 0;
    draw();
    $("#hubx .p9-b").scrollTop = 0;
  };
  function setm9(x, m) {
    if (x.src !== "one") return A.min9(x.u, m);
    const o = S.one9 ? JSON.stringify(S.one9) : null;
    if (x.ps) {
      x = { ...x, u: mk1({}).u };
      delete x.ps;
    }
    m = Math.max(x.k === "str" || !wide9() ? 5 : 10, Math.min(x.k === "str" ? 60 : 360, m));
    if (x.k === "str") {
      if (!xmin(x, m)) return draw();
      m = x.m;
    } else if (x.ft) Object.assign(x, FR.t(m));
    else if (x.g) {
      const z = P9.trim({ g: x.wg && P9.segs(x.wg, m, vd9(), { i: x.i }) ? x.wg : x.g, m: x.m, i: x.i, vd: vd9() }, m);
      if (z.g !== x.g) {
        x.wg = x.wg || x.g;
        x.g = z.g;
        x.n = P9.NM[z.g];
        x.id = P9.LID[z.g];
      }
    } else if (!x.fg) {
      const l = lib(x.id);
      m = Math.max(l.a, Math.min(l.b, m));
    }
    x.m = m;
    S.one9 = { d: TODAY, x };
    H.u = x.u;
    save();
    draw();
  }
  A.gm9 = (n) => {
    const x = now9().x, m = Math.max(5, Math.min(360, x.m + +n));
    if (m !== x.m) setm9(x, m);
  };
  {
    let t, v, n;
    const stop = () => {
      clearTimeout(t);
      t = 0;
      if (v != null) {
        const x = now9().x, z = v;
        v = null;
        H.skip = 1;
        setTimeout(() => H.skip = 0, 60);
        if (z !== x.m) setm9(x, z);
      }
    };
    document.addEventListener("pointerdown", (e) => {
      const b = e.target.closest("#hubx [data-gh]");
      if (!b) return;
      n = +b.dataset.gh;
      v = null;
      clearTimeout(t);
      const go_ = () => {
        if (v == null) v = now9().x.m;
        v = Math.max(10, Math.min(360, v + n));
        const q = $("#gmn9");
        if (q) q.textContent = v + "분";
        t = setTimeout(go_, 110);
      };
      t = setTimeout(go_, 420);
    });
    ["pointerup", "pointercancel"].forEach((k) => document.addEventListener(k, stop));
    document.addEventListener("click", (e) => {
      if (H.skip && e.target.closest("#hubx [data-gh]")) {
        H.skip = 0;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  }
  A.gws9 = (k, v) => {
    const z = { ...wu(), [k]: +v }, pr = on9(), h = H.u && Plan.find(H.u);
    H.wu = 0;
    if (wu()[k] === +v) return draw();
    if (H.sk) {
      S.ws9 = z;
      save();
      return draw();
    }
    if (pr && pr.mine) {
      S.wu9 = z;
      redo();
    } else T9.wset(z.w, z.c);
    if (h && !Plan.find(H.u)) {
      const n = (Plan.d[h[0]] || []).find((x) => x.wk === h[2].wk && x.j === h[2].j);
      H.u = n ? n.u : null;
      draw();
    }
    if (!pr) return;
    const own = [];
    for (const d in Plan.d) if (d >= TODAY) for (const x of Plan.d[d]) {
      const cap = (pr.ov[x.wk] || {}).mx || (pr.p.mx || {})[dw(d)], l = cap && Math.max(10, cap - z.w - z.c);
      if (mine(pr, x) && !x.done && (pr.mine || x.hd) && l && x.m > l && !"zy".includes(x.g)) own.push([x.u, l]);
    }
    if (own.length) toast(`${own.length}번이 하루 최대를 넘어요`, null, ["줄이기", () => {
      const s = snap();
      own.forEach(([u, l]) => {
        const f = Plan.find(u);
        if (f) {
          const x = f[2], q = P9.trim({ g: x.g, m: x.m, i: x.i, vd: vd9() }, l);
          setg(x, q.g, q.m);
        }
      });
      redo();
      say9(`${own.length}번 줄임`, undo(s));
    }]);
  };
  A.gat9 = () => {
    const x = now9().x, t = hh(now() + H.s), s = snap(), o = S.one9;
    if (jm(x)) return toast("정모 시각은 정해져 있어요");
    H.s = 0;
    let y = x;
    if (x.src === "one") {
      y = { ...x, src: "own", u: Plan.mk("run", "이지런", 10).u };
      delete y.ps;
      delete S.one9;
      (Plan.d[TODAY] = Plan.d[TODAY] || []).push(y);
    }
    y.t = t;
    y.tu = 1;
    y.hd = 1;
    if (!(y.al || []).length) y.al = [0];
    H.u = y.u;
    tsort();
    redo();
    say9(`${nm9(y)}, ${tl(t)}에 알려 드려요`, () => {
      if (o) S.one9 = o;
      undo(s)();
    });
  };
  A.gms9 = (u, m) => {
    const f = Plan.find(u), x = f[2];
    m = +m > 0 ? Math.max(5, Math.min(600, +m)) : x.m;
    const had = !!$(".sh");
    sheet(`<div class="p s9"><h2 class="h2">${K7[dw(f[0])]}요일 ${nm9(x)} ${x.m}분</h2><button class="btn" ${a("gtd9", u)}>${ic("repeat", 20)}오늘로</button><div class="p9-dd"><span class="p9-mn"><button aria-label="5분 줄이기" ${a("gms9", u, m - 5)}>${ic("minus", 20)}</button><b>${m}분</b><button aria-label="5분 늘리기" ${a("gms9", u, m + 5)}>${ic("plus", 20)}</button></span><button class="btn gh" ${a("gdn9", u, m)}>${ic("check", 20)}했어요</button></div><button class="tx9" ${a("x9", u)}>삭제</button></div>`);
    if (had) $(".sh").style.animation = "none";
  };
  A.gtd9 = (u) => {
    H.u = u;
    A.td9(u);
  };
  A.gdn9 = (u, m) => {
    const f = Plan.find(u), x = f[2], s = snap();
    if (+m === x.m || "zy".includes(x.g || "-")) {
      A.dn9(u);
      const y = Plan.find(u);
      if (y) y[2].did = +m;
      return Plan.save();
    }
    closeSheet();
    x.done = 1;
    x.did = +m;
    delete x.sk;
    guard();
    redo();
    say9(`${K7[dw(f[0])]}요일 ${nm9(x)} ${m}분, 저장했어요`, undo(s));
  };
  const GD7 = { w: "달리기와 걷기 반복", e: "대화할 수 있는 페이스", l: "편하게, 오래", t: "숨차지만 유지할 수 있는 페이스", f: "빠르게, 휴식 반복", h: "오르막 반복", r: "대회 목표 페이스" };
  const DS = [3, 5, 10, 15, 21.1, 42.2], TS_ = [20, 30, 45, 60, 90, 120], dn = (d) => d === 21.1 ? "하프" : d === 42.2 ? "풀코스" : d + "km";
  function oth() {
    const t = H.ot, fv = [...S.favs.map((n) => ["run", n]), ...(S.hfav || []).map((k) => ["str", k])].slice(0, 6), had = !!$(".sh .p9-o"), C = (L, f) => `<div class="ot5c ${wide9() ? "" : "g6"}">${L.map(([v, n, g]) => `<button ${g ? a("gof9", g) : a(f, v)}>${n}</button>`).join("")}</div>`, st = (v, u, d, f) => `<div class="p9-dd"><span class="p9-mn"><button aria-label="줄이기" ${a(f, Math.max(d, (Math.ceil(v / d) - 1) * d))}>${ic("minus", 20)}</button><b>${v}${u}</b><button aria-label="늘리기" ${a(f, (Math.floor(v / d) + 1) * d)}>${ic("plus", 20)}</button></span><button class="btn" ${a("gok9")}>이걸로</button></div>`;
    if (!wide9()) {
      const R2 = (n, ...f) => `<button class="ot5b" ${a(...f)}>${n}${ic("right", 20)}</button>`;
      if (H.ot) {
        sheet(`<div class="p s9 p9-o ot5 ot6"><h2>자유 러닝</h2>${C([[5, "5km"], [10, "10km"], [21.1, "하프"], [42.2, "풀코스"], [0, "다른 거리", "d"]], "gd5")}${t === "d" ? st(H.d, "km", 1, "god9") : ""}<i class="gp6"></i>${C([[30, "30분"], [60, "1시간"], [90, "90분"], [120, "2시간"], [0, "다른 시간", "t"]], "gt5")}${t === "t" ? st(H.t, "분", 5, "gom9") : ""}<button class="btn gh" ${a("gof9", "n")}>제한 없이</button></div>`);
        const b = $(".sh .shb .ib");
        if (b) b.dataset.a = "got9";
      } else sheet(`<div class="p s9 p9-o ot5 ot6"><h2>다른 운동</h2>${R2("자유 러닝", "gof9", "f")}${R2("러닝 훈련", "gpk9", "run")}${R2("헬스", "gpk9", "str")}${R2("걷기", "gof9", "w")}${fv.length ? R2("즐겨찾기", "gof9", "v") : ""}<label class="sw9"><b>러닝머신</b><button role="switch" aria-checked="${!!Run.ind}" class="sw ${Run.ind ? "on" : ""}" ${a("gin9")}><i></i></button></label></div>`);
      if (H.ot === "v") {
        sheet(`<div class="p s9 p9-o ot5 ot6"><h2>즐겨찾기</h2>${fv.map(([k, n]) => R2(k === "str" ? SET(hfi(n, 20)).n : nm9({ k: "run", id: n, n }), "gfv9", k, n)).join("")}</div>`);
        const b = $(".sh .shb .ib");
        if (b) b.dataset.a = "got9";
      }
      if (had) $(".sh").style.animation = "none";
      return;
    }
    sheet(`<div class="p s9 p9-o ot5"><h2>운동 변경</h2><button class="ot5b" ${a("gof9", "n")}>자유 러닝${ic("right", 20)}</button>${C([[5, "5km"], [10, "10km"], [21.1, "하프"], [42.2, "풀코스"], [0, "다른 거리", "d"]], "gd5")}${t === "d" ? st(H.d, "km", 1, "god9") : ""}${C([[30, "30분"], [60, "1시간"], [90, "90분"], [120, "2시간"], [0, "다른 시간", "t"]], "gt5")}${t === "t" ? st(H.t, "분", 5, "gom9") : ""}<button class="ot5b" ${a("gpk9", "run")}>러닝 훈련${ic("right", 20)}</button><button class="ot5b" ${a("gpk9", "str")}>헬스${ic("right", 20)}</button><button class="ot5b" ${a("gof9", "w")}>걷기${ic("right", 20)}</button>${fv.length ? `<h2 class="fv">즐겨찾기</h2><div class="ot5c w">${fv.map(([k, n]) => `<button ${a("gfv9", k, n)}>${k === "str" ? SET(hfi(n, 20)).n : nm9({ k: "run", id: n, n })}</button>`).join("")}</div>` : ""}<label class="sw9"><b>러닝머신</b><button role="switch" aria-checked="${!!Run.ind}" class="sw ${Run.ind ? "on" : ""}" ${a("gin9")}><i></i></button></label></div>`);
    if (had) $(".sh").style.animation = "none";
  }
  A.gd5 = (d) => put1(mk1(FR.d(+d)));
  A.gt5 = (m) => put1(mk1(FR.t(+m)));
  A.got9 = () => {
    H.ot = "";
    oth();
  };
  A.god9 = (d) => {
    H.d = +d;
    oth();
  };
  A.gom9 = (m) => {
    H.t = +m;
    oth();
  };
  A.gin9 = () => {
    Run.ind = Run.ind ? 0 : 1;
    draw();
    oth();
  };
  const put1 = (x) => {
    S.one9 = { d: TODAY, x };
    save();
    Object.assign(H, { u: x.u, op: 0, wu: 0, ch: 0, s: 0, ok: "", sg: null, all: 0, wku: null, kp: $("#hubx") ? null : x.u });
    closeSheet();
    $("#hubx") ? draw() : hub();
  };
  A.gof9 = (k) => {
    if (k === "n0") return put1(mk1(FR.n()));
    if (!wide9() && "fvdt".includes(k)) {
      H.ot = H.ot === k && "dt".includes(k) ? "f" : k;
      return oth();
    }
    if (k === "d" || k === "t") {
      H.ot = H.ot === k ? "" : k;
      return oth();
    }
    put1(mk1(FR[k]()));
  };
  A.gok9 = () => put1(mk1(H.ot === "d" ? FR.d(H.d) : FR.t(H.t)));
  A.gfv9 = (k, n) => k === "str" ? A.once9("str", hfi(n, 20), 20) : A.once9("run", n, lib(n).m);
  A.gst9 = () => {
    const m = Math.min(30, Math.max(10, now9().x.m || 20));
    A.once9("str", hrun(m).id, m);
  };
  A.gox9 = () => {
    const o = S.one9;
    delete S.one9;
    save();
    H.u = null;
    H.op = 0;
    draw();
    say9(`${nm9(o.x)} 삭제했어요`, () => {
      S.one9 = o;
      H.u = o.x.u;
      save();
      draw();
    });
  };
  let WT = null;
  A.gez99 = () => {
    const z = T9.ez9();
    A.once9("run", z.id, z.m, z.g, "y");
  };
  A.gof99 = () => A.once9(...WT, "y");
  A.once9 = (k, id, m, g, ok) => {
    const e = typeof g === "string" && P9.NM[g] ? { g, n: P9.NM[g] } : g && typeof g === "object" && !g.nodeType ? g : {};
    S.pk9 = "";
    const x = mk1({ ...k === "str" ? { k, id, n: SET(id).n, m: +m || SET(id).m } : { id, n: id, m: +m || lib(id).m }, ...e, ...nov() && k !== "str" ? { p0: 1 } : {} });
    if (k !== "str" && !x.g && !x.fg && P9.NM[g9(x)]) {
      x.g = g9(x);
      x.n = P9.NM[x.g];
    }
    if (wide9() && k !== "str" && ok !== "y" && !x.fg && g9(x) !== "w" && T9.bg9() && (T9.hot(x) || x.m > T9.bgL())) {
      WT = [k, id, m, g];
      const z = T9.ez9();
      return sheet(`<div class="p s9"><h2 class="h2">${nm9(x)} ${x.m}분</h2><p class="wa9">${ic("alert", 18)}<span>아직은 달리기와 걷기가 좋아요</span></p><button class="btn mb9" ${a("gez99")}>${z.g.n} ${z.m}분으로</button><button class="btn gh" ${a("gof99")}>그래도 시작</button></div>`);
    }
    if ($("#hubx")) return put1(x);
    while (stack.length > 1) stack.pop();
    S.one9 = { d: TODAY, x };
    save();
    closeSheet();
    re();
    H.kp = x.u;
    hub();
    H.u = x.u;
    draw();
  };
  A.gpk9 = (k) => {
    closeSheet();
    shut();
    S.ad9 = null;
    TS.t = k;
    tabgo("train", "train", { t: k });
    S.pk9 = k;
    re();
  };
  for (const [f, g] of [["begin", (n, m) => ["run", n, m]], ["tadd", (k, id, m) => [k, id, m]], ["bgo", () => ["str", BD.id, SET(BD.id).m]]]) {
    const o = A[f];
    A[f] = (...x) => S.pk9 ? A.once9(...g(...x)) : o(...x);
  }
  A.gv9 = () => {
    const v = vo();
    sheet(`<div class="p s9"><h2 class="h2">코치</h2><div class="p9-co">${tl_("voice", "act", 56)}<span class="f1"><b>${C90.tnm()}</b><small>${S.ct === "rnd" ? "달릴 때마다 다르게" : C90.by(S.ct)[2]}</small></span></div><p class="p9-tp">${(C90.te().length ? C90.te() : [wide9() ? "주제 랜덤" : "주제 골고루"]).map((t) => `<i>${t}</i>`).join("")}<i>${wide9() ? (TK[S.talk] || TK[0])[0] : "말하기 " + C90.tkn(C90.tv() || 0)}</i></p><button class="btn" ${a("gvs9")}>변경</button></div>`);
  };
  A.gvs9 = () => {
    closeSheet();
    if (!wide9()) GO222.kp();
    shut();
    A.hout("coach");
  };
  const plong = () => {
    const pr = T9.on9();
    return wide9() || !pr || !pr.lv ? 0 : Math.max(0, ...Object.keys(Plan.d).filter((k) => k >= kd(-7) && k <= kd(7)).flatMap((k) => Plan.d[k].filter((y) => y.k === "run" && y.src === "p9" && !y.race).map((y) => y.was || y.m)));
  }, ran30 = () => Object.keys(Plan.d).some((k) => k >= kd(-30) && k < TODAY && Plan.d[k].some((y) => y.k === "run" && y.done && !y.race));
  const longest = () => Math.max(30, ran30() ? 0 : plong(), ((z) => z && z.lv && !z.p.nv && z.p.max || 0)(T9.on9()), +(S.me9 || {}).max || 0, ...Object.keys(Plan.d).filter((k) => k >= kd(-30) && k < TODAY).flatMap((k) => Plan.d[k].filter((y) => y.k === "run" && y.done && !y.race).map((y) => y.did || y.m)));
  A.gs9 = (ok) => {
    const q = now9(), L = chain(q), x = L.find((y) => y.k === "run"), l = longest(), lim = Math.max(l + 5, f5(l * 1.1)), D_ = wide9() ? 0 : (Plan.d[TODAY] || []).reduce((t, y) => t + (y.k === "run" && y.done ? y.did || y.m : 0), 0);
    if (wide9() && ok !== "1" && D_ && x && x.src === "one" && x.m + D_ > lim && !"zy".includes(x.g || "-") && !jm(x)) {
      const v = Math.floor((lim - D_) / 5) * 5;
      return sheet(`<div class="p s9"><h2 class="h2">오늘 벌써 ${hm9(D_)} 달렸어요</h2>${v >= 10 ? `<button class="btn" ${a("gcut9", v)}>${hm9(v)}으로 줄이기</button>` : `<button class="btn" ${a("gst9")}>헬스로 변경</button>`}<button class="btn gh" ${a("gs9", "1")}>${hm9(x.m)} 그대로 시작</button></div>`);
    }
    if (wide9() && ok !== "1" && x && (x.src === "one" || x.me && !x.pre && !x.rw) && x.m > lim && !"zy".includes(x.g || "-") && !jm(x)) return sheet(`<div class="p s9"><h2 class="h2">${wide9() ? T9.kl9() ? `최근 가장 긴 ${hm9(l)}보다 많이 길어요` : "처음에는 길어요" : "러닝이 갑자기 길어요"}</h2>${wide9() ? "" : `<p>${ran30() ? "지난 30일 최장" : "권장"} ${hm9(l)}</p>`}${x.wk0 || x.ab ? "" : `<button class="btn" ${a("gcut9", lim)}>${hm9(lim)}으로 줄이기</button>`}<button class="btn gh" ${a("gs9", "1")}>${hm9(x.m)} 그대로 시작</button></div>`);
    if (0) {
      const pr = T9.on9(), b = pr && pr.lv && WK7.brk(pr);
      const m_ = b && b.now && pr.gsk !== b.L && !pr.p.nv ? WK7.brm(pr) : 0;
      if (b && b.now && pr.gsk !== b.L && L[0].g === "e" && m_ === L[0].m) {
        WK7.back(1);
      } else if (b && b.now && pr.gsk !== b.L) return sheet(`<div class="p s9"><h2 class="h2">${b.n}일 만의 러닝</h2><button class="btn" ${a("gbk9", 1)}>${pr.p.nv ? "이전 단계로 시작" : `이지런 ${m_ ? m_ + "분" : ""}으로 시작`}</button><button class="btn gh" ${a("gbk9", 0)}>${pr.p.nv ? "그대로 시작" : `${nm9(L[0])} ${L[0].m}분 그대로`}</button></div>`);
    }
    if (q.rs && q.rs.pr && !q.rs.pr.mine && q.rs.t < 2 && L[0].src === "p9") return sheet(`<div class="p s9"><h2 class="h2">${q.rs.n}일 만의 러닝</h2><button class="btn" ${a("grs9", "ez")}>이지런으로 시작</button><button class="btn gh" ${a("grs9", "as")}>${nm9(L[0])} ${L[0].m}분 그대로</button></div>`);
    begin(L.map((y) => y.u));
  };
  A.gbk9 = (v) => {
    closeSheet();
    const c = H.ch, u = H.u;
    WK7.back(+v);
    H.ch = c;
    const x = (Plan.d[TODAY] || []).find((x2) => x2.src === "p9" && x2.k === "run" && !x2.done);
    H.u = x ? x.u : u;
    draw();
    A.gs9("1");
  };
  A.grs9 = (k) => {
    closeSheet();
    const c = H.ch;
    A.rst9(k);
    H.ch = c;
    const x = (Plan.d[TODAY] || []).find((x2) => x2.src === "p9" && x2.k === "run" && !x2.done);
    if (x) H.u = x.u;
    A.gs9("1");
  };
  A.gcut9 = (m) => {
    closeSheet();
    const x = now9().x;
    setm9(x, +m);
  };
  function begin(us) {
    if (us.some((u) => {
      const o = one(), x2 = now9().x.u === u ? now9().x : o && o.u === u ? o : (Plan.find(u) || [])[2];
      return x2 && x2.k === "run";
    }) && Run.lq && Run.lq(() => begin(us))) return;
    const q = now9(), z = wu(), B = [], Lx = us.map((u) => {
      const o = one();
      const x2 = q.x.u === u ? q.x : o && o.u === u ? o : Plan.find(u)[2];
      if (x2.src === "one") {
        Plan.d[TODAY] = (Plan.d[TODAY] || []).filter((y) => y.u !== x2.u);
        if (S.one9 && S.one9.x.u === x2.u) delete S.one9;
      }
      return x2;
    });
    const D = (Plan.d[TODAY] || []).filter((y) => !Lx.includes(y));
    Plan.d[TODAY] = [...D.filter((y) => y.done), ...Lx, ...D.filter((y) => !y.done)];
    Plan.save();
    WC.w = WC.hw = z.w ? 1 : 0;
    if (z.w) WC.wm = z.w;
    WC.c = WC.hc = z.c ? 1 : 0;
    if (z.c) WC.cm = z.c;
    wsv();
    closeSheet();
    toff();
    shut();
    WS.on = false;
    Object.assign(QU, { on: Lx.length > 1 ? 1 : 0, log: [], c: WC.c, ask: null, fr: 0 });
    const x = Lx[0], nx = x.k === "str" ? { q: x.u } : { n: x.id, m: x.m || 60, u: x.u, ...x.fg ? { g: x.fg } : {} };
    const fire = () => WC.w ? wplay("w", wseq("w", WC.wm, x.k === "run" && (P9.hard(x.g || "-") || !x.g && !x.fg && wfast(x.id)), WC.ws), nx) : x.k === "str" ? qrun(x.u) : _bg(nx);
    REAL.run9 ? REAL.run9(fire, Lx) : fire();
  }
  const CM = { e: "e", l: "l", t: "t", f: "f", h: "f", r: "t", z: "f", run: "e", rest: "x", walk: "x" };
  {
    const o = R.live;
    R.live = (p) => {
      const q = Run.o, f = q && !q.s9 && q.u && Plan.find(q.u), x = f && f[2];
      if (x) {
        q.s9 = 1;
        if (crs9(x)) q.crs = x.crs;
        if (x.fg) {
          q.g = x.fg;
          q.free = x.fg.length < 2;
          Run.sg = x.wk0 ? [{ c: "x", m: 60, n: "걷기" }] : q.free ? [{ c: "e", m: 60, n: "편하게" }] : [{ c: "e", m: x.m, n: x.fg[1] ? "남은 거리" : "남은 시간" }];
          Run.ln = x.n;
        } else if (x.g && sg9(x)) {
          Run.sg = P9.flat(sg9(x)).map((s) => ({ c: CM[s.n] || "e", m: s.m, n: s.t.replace(/ [\d.]+분( \d+초)?$/, "") || s.t, k9: s.n }));
          Run.ln = `${nm9(x)} ${!wide9() && !Run.ind && !window.NOTRK9 && NM7.far(x) ? NM7.far(x) + "km" : x.m + "분"}`;
        }
        if (x.lk && !x.g) Run.ln = nm9(x);
        if (x.fg || x.g) {
          Run.T = Run.sg.reduce((s, y) => s + y.m, 0) * 60;
          Run.kz = 1;
        }
      }
      return o(p);
    };
  }
  const sg25 = (x) => {
    if (x.k === "str") return `동작 ${(x.mv || SET(x.id).mv).length}개, ${x.rd ? x.rd + "세트" : GS.sets(GS.of(x.id))}`;
    let L;
    try {
      L = x.g ? P9.flat(T9.sg9(x)).map((z) => ({ c: z.n, m: z.m, n: z.t })) : segs(x.id, x.m);
    } catch {
      L = [];
    }
    const H2 = L.filter((z) => !/^(e|l|x|rest|walk)$/.test(z.c)), mt2 = (m) => m >= 1 ? `${Math.round(m)}분` : `${Math.round(m * 60)}초`;
    if (!H2.length) return "";
    const i = L.indexOf(H2[0]), j = L.indexOf(H2.at(-1)), A_ = L.slice(0, i).reduce((s, z) => s + z.m, 0), B_ = L.slice(j + 1).reduce((s, z) => s + z.m, 0), nm = H2[0].n.replace(/ (빠르게|힘껏|숨차게)$/, "");
    return [A_ > 0.5 ? "조깅 " + mt2(A_) : "", H2.length > 1 ? `${/\d/.test(nm) ? nm : mt2(H2[0].m)} ${H2.length}회` : `${GO222.nm(x)} ${mt2(H2[0].m)}`, B_ > 0.5 ? "조깅 " + mt2(B_) : ""].filter(Boolean).join(", ");
  };
  A.qmore = () => {
    QU.on = 0;
    stack.splice(1);
    paint("");
    A.hub();
    A.s2g("o");
  };
  R.qnext = () => {
    const o = QU.log.at(-1), x = lft().find((y) => !QU.log.some((z) => z.pu === y.u));
    if (!x) return "";
    if (!wide9()) {
      const s = sg25(x), run = x.k !== "str";
      return `<div class="rd7t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b>이어서 하기</b></div><div class="p qn25"><div class="p9-r p9-ln p9-ok">${ic("check", 20)}<b><i class="g7n" data-g="${o.k === "run" ? ((f) => f ? g9(f[2]) : "")(o.u && Plan.find(o.u)) : "s"}">${o.n}</i> ${T9.hm9(o.m)}</b></div><section data-g="${run ? g9(x) : "s"}"><h1>${GO222.nm(x)}</h1><p class="qnm"><b>${x.m}</b><small>분</small></p><p class="qns">${s}</p>${run && x.g ? `<p class="qnp">${((p) => p ? "페이스 " + p : "")(pbx(x, x.dd || T9.me9().dist))}</p>` : ""}</section></div><div class="fix qnf"><button class="s2go" ${a("qgo")}><span>${ic("play", 22, 1)}<i><b>${GO222.nm(x)} 시작</b></i></span></button><div><button class="btn gh" ${a("qstop")}>오늘은 여기까지</button><button class="btn gh" ${a("qmore")}>다른 운동 추가</button></div></div>`;
    }
    return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="p p9-q"><div class="p9-r p9-ln p9-ok">${ic("check", 20)}<b>${o.n} ${o.m}분</b></div><h1>다음</h1><section class="p9-c" style="--c:${x.k === "str" ? "var(--s)" : cv(g9(x))}"><div class="p9-h">${icn(x, 48)}<span class="f1"><b class="p9-n">${nm9(x)}</b><small>${src9(x)}</small>${crl(x)}</span><b class="p9-m">${x.m}<small>분</small></b></div>${fig(x)}${kid(x) ? `<p class="p9-k">${kid(x)}</p>` : ""}</section></div><div class="fix"><button class="btn gh" ${a("qstop")}>종료</button><button class="btn go" ${a("qgo")}>${ic("play", 22, 1)}계속</button></div>`;
  };
  function ask() {
    if ($("#layer").innerHTML || !["rdone", "qdone"].includes(cur().n)) return;
    const l = QU.log.filter((o) => o.k === "run" && !o.cut && o.u).at(-1), f = l && Plan.find(l.u), x = f && f[2];
    if (!x || x.askd || x.src === "p9" || x.two) return;
    const P = (y2) => y2.k === "run" && y2.src === "p9" && !y2.done && !y2.two, t = todo().find(P), z = t ? { k: TODAY, x: t } : miss().find((q) => P(q.x));
    if (!z) return;
    x.askd = 1;
    if (x.did == null) x.did = x.m;
    Plan.save();
    const y = z.x, like = x.did >= y.m * 0.7 && x.did <= y.m * 1.5 || x.g && P9.hard(x.g) === P9.hard(y.g) && x.did >= y.m * 0.5, b = (on, t_, ...f_) => `<button class="btn ${on ? "" : "gh"}" ${a(...f_)}>${t_}</button>`, yes = b(like, "예", "gy9", x.u, y.u), no = b(!like, "아니요", ...t ? ["gn9", y.u] : ["close"]);
    if (!wide9()) {
      const q = x.dk ? +(+x.dk).toFixed(2) + "km" : x.did + "분";
      return sheet(`<div class="p s9 as25"><h2 class="h2">${GO222.nm(x)} ${q}${x.dk ? "를" : "을"}<br>${t ? "오늘" : K7[dw(z.k)] + "요일"} ${GO222.nm(y)} 기록으로 할까요?</h2><div class="as2">${no}${yes}</div></div>`);
    }
    sheet(`<div class="p s9 p9-as"><h2 class="h2">${t ? "오늘 할" : K7[dw(z.k)] + "요일에 못 한"} ${nm9(y)} ${y.m}분을 이걸로 할까요</h2><div class="p9-vs"><span>${icn(x, 40)}<b>${nm9(x)}</b><small>${x.did}분</small></span>${ic("right", 22)}<span>${icn(y, 40)}<b>${nm9(y)}</b><small>${y.m}분</small></span></div>${like ? yes + no : no + yes}</div>`);
  }
  A.gy9 = (u, t) => {
    const s = snap(), x = Plan.find(u)[2], f = Plan.find(t), y = f[2], lg = QU.log.find((o) => o.u === u);
    Plan.d[f[0]] = Plan.d[f[0]].filter((z) => z !== y);
    Plan.d[TODAY] = (Plan.d[TODAY] || []).filter((z) => z !== x);
    Object.assign(y, { done: 1, did: x.did, ...x.dk ? { dk: x.dk } : {}, ...x.fl != null ? { fl: x.fl } : {} });
    delete y.sk;
    Plan.d[TODAY].push(y);
    if (lg) lg.u = t;
    Run.lu = t;
    tsort();
    const r7 = !wide9() && RC[0] && RC[0][5] && RC[0][5].t7 && (x.dk == null || Math.abs(RC[0][2] - x.dk) < 0.06) ? RC[0] : null, t7 = r7 && r7[5].t7, n7 = (q) => {
      if (!r7) return;
      r7[5].t7 = q;
      FD.forEach((z) => {
        if (z.my && z.o7 && z.pk === [r7[0], r7[2], r7[3]].join("_")) z.o7.tr = { n: q.n, g: q.g };
      });
      save();
    };
    n7({ ...t7, n: TERM9(y), g: y.g });
    Plan.save();
    closeSheet();
    re();
    const pr = pr9(y.pid), [d, n] = pr ? wcnt(pr, wkN(pr)) : [0, 0];
    say9(`${nm9(y)} 채움${pr ? `. ${n}번 중 ${d}번 함` : ""}`, () => {
      if (lg) lg.u = u;
      Run.lu = u;
      n7(t7);
      undo(s)();
    });
  };
  A.gn9 = (t) => {
    if (!wide9()) return closeSheet();
    const y = Plan.find(t)[2];
    sheet(`<div class="p s9"><h2 class="h2">남은 ${nm9(y)} ${y.m}분은</h2>${opt("오늘 그대로", "", a("close"), 1)}</div>`);
  };
  function show(k) {
  }
  tidy();
  delete S.one9;
  return { mk1, FR, put1, todo, donel, chain, tot, wu, ofb, crs9, jm, kmin, xtra, mine9, show, now9, rest9, soft, bad, shut, draw, H, nov, ask, tidy, longest };
})();
