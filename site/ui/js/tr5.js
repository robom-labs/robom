(() => {
  const { CAT, cat, GS, SC, ST, sid, snm, man, fit, px, spx, sg, mn } = R9, wide = () => !!document.querySelector("#app.wide"), TM = (g) => TERM9({ g }), BK = () => PG5.bk(1, (T9.on9() || { p: { dist: 10 } }).p), tq = (v) => v < 100 ? `<b>${v}</b><small>분</small>` : `<b>${Math.floor(v / 60)}</b><small>시간</small>${v % 60 ? `<b>${v % 60}</b><small>분</small>` : ""}`, adb = () => S.ad9 ? `<p class="t5ad">${T9.dfull(S.ad9)}에 추가<button class="ib" aria-label="취소" ${a("adx9")}>${ic("x", 18)}</button></p>` : "", big = (v, f) => `<div class="gh5m t5m">${tq(v)}<span class="f1"></span><button class="ib" aria-label="5분 줄이기" ${a(f, -5)}>${ic("minus", 24)}</button><button class="ib" aria-label="5분 늘리기" ${a(f, 5)}>${ic("plus", 24)}</button></div>`, qk = (L, v, f) => `<div class="k5v t5q">${L.map((m) => `<button class="${v === m ? "on" : ""}" aria-pressed="${v === m}" ${a(f, m)}>${m < 120 ? m + "분" : m / 60 + "시간"}</button>`).join("")}</div>`;
  const cols = (x) => {
    let s;
    try {
      s = (!wide() && x.i && x.i.v ? R9.sg : T9.sg9)(x);
    } catch {
    }
    if (!s || !s.L) return !wide() && x.m && "tfhr".includes(x.g || "-") ? `<div class="pk5c n1" data-g="${x.g}"><span class="h"><b>${mn(x.m)}</b>${TM(x.g)}</span></div>` : "";
    if (!wide() && x.g === "w") {
      const p = s.pair, n = s.rep || 1, z = (s.end || []).find((q) => q.n === "run");
      return p && p.length > 1 ? `<div class="pk5c n1 wr" data-g="w"><span class="h"><b>${n}회</b>달리기 ${mn(p[0].m)}, 걷기 ${mn(p[1].m)}${z && n === 1 ? `, 달리기 ${mn(z.m)}` : ""}</span></div>` : "";
    }
    const c = (b, t, h) => `<span class="${h ? "h" : ""}"><b>${b}</b>${h && !wide() && t === TM(x.g) ? `<i class="g7n" data-g="${x.g}">${t}</i>` : t}</span>`, E = (s.end || []).filter((q) => q.m), K = (q) => "tfhrz".includes(q.n) && q.n.length === 1, nm = (q) => /^\d/.test(q.t) || q.t === "" ? TM(x.g) : q.t.replace(/ ?\d+(\.\d+)?(분|초|km|m)$/, "") || q.t;
    let O = [];
    if (s.rep) {
      const p = s.pair, r = p[p.length - 1];
      O = [...s.L.filter((q) => q.m).map((q) => c(mn(q.m), q.n === "walk" ? "걷기" : "조깅")), c(`${p[0].t} ${s.rep}회`, p.length > 1 ? `${S.fs === "big" ? "" : x.g === "w" && !s.last ? "" : ""}${r.n === "rest" ? "휴식" : r.t.replace(/ ?[\d.]+(분|초|km|m)$/, "")} ${mn(r.m)}` : TM(x.g), 1), ...E.map((q) => c(mn(q.m), q.n === "run" ? "달리기" : "조깅"))];
    } else if (s.L.length + E.length < 2) {
      if (wide() || !"tfhr".includes(x.g) || !s.L.length) return "";
      O = [c(mn(s.L[0].m), TM(x.g), 1)];
    } else if (s.L.length + E.length <= 4) O = [...s.L, ...E].map((q) => c(mn(q.m), K(q) ? TM(q.n) : q.n === "l" ? "길게" : q.t === "조금 빠르게" ? q.t : "조깅", K(q)));
    else {
      const F = s.L.filter((q) => K(q)), r = s.L.find((q) => q.n === "rest"), a0 = s.L[0];
      O = [...K(a0) ? [] : [c(mn(a0.m), "조깅")], c(F.map((q) => Math.round(q.m * 10) / 10).join(" ") + "분", r ? "휴식 " + mn(r.m) : TM(x.g), 1), ...E.map((q) => c(mn(q.m), q.n === "run" ? "달리기" : "조깅"))];
    }
    return `<div class="pk5c n${O.length}"${wide() ? "" : ` data-g="${x.g}"`}>${O.join("")}</div>`;
  };
  const pc = (x) => {
    if (!T9.vd9() || "hzy".includes(x.g)) return "";
    let p = "";
    try {
      p = x.i && x.i.v === "e0" ? R9.pt(x, "e").replace(/ ~ /, "~") : x.i && x.i.pc ? pbx(x) : T9.pb(x.g, x.dd ? Math.floor(x.dd) : void 0);
    } catch {
    }
    if (!wide()) p = p.replace(" ~ ", "~");
    return p ? `<p class="gh5k"><b>${p}</b>페이스</p>` : "";
  };
  const WY = { w: "달리기와 걷기 반복", e: "대화할 수 있는 페이스", l: "편하게, 오래", t: "숨차지만 유지할 수 있는 페이스", f: "빠르게, 휴식 반복", h: "오르막 반복", r: "대회 목표 페이스" };
  const rg = (g) => {
    const M = [];
    for (let m = 5; m <= 360; m += 5) if (CAT.some((e) => e.g === g && fit(e, m))) M.push(m);
    return M;
  }, near = (M, m) => M.reduce((p, v) => Math.abs(v - m) < Math.abs(p - m) ? v : p, M[0]), ord = () => T9.vd9() ? [..."eltfhrw"] : [...GS], vs = (g, m) => CAT.filter((e) => e.g === g && fit(e, m)), row = (n, t, act, r = "", pic = "") => `<li><button ${act}>${pic}<span class="f1"><b>${n}</b><small>${t}</small></span>${r ? `<em>${r}</em>` : wide() ? ic("right", 20) : ""}</button></li>`;
  const my = (k) => (S.my9 || []).filter((q) => q.k === k), mine = (k) => {
    const L = my(k), F = (S.fv9 || []).filter((q) => q.startsWith(k === "run" ? "r." : "s.")).map((q) => q.slice(2));
    return L.length || F.length ? `<h2>내 훈련</h2><ul class="t5l">${L.map((q) => row(esc(q.n), `${q.m || SET(q.sid).m}분`, k === "run" ? a("vo9", JSON.stringify({ my: q.id })) : a("so9", JSON.stringify({ my: q.id })))).join("")}${F.map((i) => {
      if (k === "run") {
        const e2 = cat(i);
        if (!e2) return "";
        const M = [];
        for (let m2 = 5; m2 <= 360; m2 += 5) fit(e2, m2) && M.push(m2);
        const m = near(M, TS.m);
        return row(TM(e2.g), e2.n, a("vo9", JSON.stringify({ v: i, m })));
      }
      const e = ST.find((q) => q.id === i);
      return e ? row(snm(e), e.h, a("so9", JSON.stringify({ e: i, m: smn() }))) : "";
    }).join("")}</ul>` : "";
  };
  const smn = () => Math.max(5, Math.min(60, P9.r5(XS.m || 20)));
  const pc1 = (g) => {
    if (document.querySelector("#app.wide") || S.fs === "big" || !T9.vd9() || "hwzy".includes(g)) return "";
    try {
      return `<u>${T9.pb(g).replace(/ /g, "")}</u>`;
    } catch {
      return "";
    }
  };
  const NX = { e0: "회복런", t7: "파틀렉", e2: "스트라이드" }, L12 = [["편하게", [["e", "이지런", "대화하며 편하게"], ["l", "롱런", "편하게 오래"], ["e0", "회복런", "아주 천천히"], ["w", "달리기와 걷기", "번갈아 반복"]]], ["빠르게", [["t", "템포런", "숨차게 유지"], ["f", "인터벌", "빠르게 반복"], ["h", "힐 트레이닝", "오르막 반복"], ["r", "레이스페이스", "대회 페이스"], ["t7", "파틀렉", "속도 바꾸며"], ["e2", "스트라이드", "끝에 20초씩 빠르게"]]]];
  const ms12 = (k) => {
    if (k.length === 1) return rg(k);
    const e = cat(k), M = [];
    for (let m = 5; m <= 360; m += 5) if (fit(e, m)) M.push(m);
    return M;
  }, g12 = (k) => k.length === 1 ? k : cat(k).g, p12 = (k) => {
    if (!T9.vd9() || "hw".includes(k) || k === "t7") return "";
    try {
      return (k === "e0" ? R9.pt(R9.px({ v: "e0", m: 45 }), "e") : T9.pb(g12(k))).replace(/ /g, "");
    } catch {
      return "";
    }
  };
  let Y12 = 0;
  const run12 = (m) => `<ul class="rn12" onscroll="TR5.y(this.scrollTop)">${L12.map(([h, L]) => `<li class="h">${h}</li>${L.map(([k, n, t]) => {
    const M = ms12(k), ok = M.includes(m);
    return `<li data-g="${g12(k)}" class="${ok ? "" : "no"}"><button ${a("t5r", k)}><span class="f1"><b>${n}</b><small>${t}</small></span><em>${ok ? p12(k) : m < M[0] ? M[0] + "분부터" : T9.hm9(M[M.length - 1]) + "까지"}</em></button></li>`;
  }).join("")}`).join("")}${mine("run") ? `<li class="my">${mine("run")}</li>` : ""}</ul>`;
  const run5 = () => {
    if (!TS.mu) {
      const p = nv5();
      if (p) {
        TS.m = p.mn || 20;
        TS.mn_ = 1;
      } else if (TS.mn_) {
        TS.m = 45;
        TS.mn_ = 0;
      }
    }
    if (TS.m < 5) TS.m = 30;
    const m = TS.m;
    if (!wide()) return `<section class="k5 st5 wk5 t5 t12p">${BK()}<div class="k5t">${T9.tabs("run")}</div>${adb()}<div class="t5h">${big(m, "rmn9")}</div>${run12(m)}</section>`;
    return `<section class="k5 st5 wk5 t5">${BK()}<div class="k5t">${T9.tabs("run")}</div>${adb()}<div class="t5h">${big(m, "rmn9")}${document.querySelector("#app.wide") ? qk([10, 20, 30, 45, 60, 90, 120], m, "rm99") : ""}</div><ul class="t5l">${ord().map((g) => {
      const ok = vs(g, m).length, M = ok ? [] : rg(g);
      return row(TM(g), WY[g], a("t5r", g), ok ? pc1(g) : m < M[0] ? M[0] + "분 이상" : "최대 " + T9.hm9(M[M.length - 1]));
    }).join("")}</ul>${mine("run")}</section>`;
  };
  const nv5 = () => {
    const p = T9.on9();
    return !wide() && p && p.p && p.p.nv ? p.p : null;
  };
  A.t5r = (g) => {
    let m = TS.m;
    if (g.length > 1) {
      const M = ms12(g);
      return go("rn9", { v: g, m: near(M, m) });
    }
    if (!vs(g, m).length) m = near(rg(g), m);
    const L = vs(g, m).filter((e2) => wide() || !NX[e2.id]), m7 = !wide() && !nv5() && (M7[g] || []).map((v) => L.find((e2) => e2.id === v)).find(Boolean), p = nv5(), r = p && g === "w" && P9.WR[p.run || 1.5], e = r && L.find((e2) => {
      try {
        const x = R9.px({ v: e2.id, m }), q = T9.sg9({ ...x, k: "run", g: "w", m }).pair;
        return q && q[0].m === r[0] && q[1].m === r[1];
      } catch {
        return 0;
      }
    });
    go("rn9", { v: (e || m7 || L[0]).id, m });
  };
  A.t5v = (v) => {
    const p = cur().p, e = cat(v);
    let m = p.m;
    if (!fit(e, m)) {
      const M = [];
      for (let i = 5; i <= 360; i += 5) fit(e, i) && M.push(i);
      m = near(M, m);
    }
    cur().p = { v, m };
    if (stack.length) stack[stack.length - 1].p = cur().p;
    re();
    view().scrollTop = 0;
  };
  const str5 = () => {
    const m = smn();
    return `<section class="k5 st5 wk5 t5 s">${BK()}<div class="k5t">${T9.tabs("str")}</div>${adb()}<div class="t5h">${wide() ? "" : '<p class="t5a">전체 시간</p>'}${big(m, "smn9")}${document.querySelector("#app.wide") ? qk([10, 15, 20, 30, 40, 60], m, "sm98") : ""}</div>${sdb()}<ul class="t5l">${SC.map((q) => row(q[1], q[2], a("t5s", q[0]), ((n) => n ? `눕는 동작 ${n}개` : "서서 하는 동작")(fln(SET(R9.bs(q[0], m)))), `<i class="t5p">${window.M90 && M90.part ? M90.part(q[0]) : man(q[4], 60)}</i>`)).join("")}${window.M90 ? row("부위 선택", "원하는 근육만", a("bd9"), "", `<i class="t5p t5i">${ic("tune", 26)}</i>`) : ""}</ul>${mine("str")}</section>`;
  };
  const sfit = (c, m) => ST.filter((e) => e.c === c && sid(e, m));
  A.t5s = (c) => {
    let m = smn(), L = sfit(c, m);
    for (let d = 5; !L.length && d < 60; d += 5) {
      for (const v of [m - d, m + d]) if (v >= 5 && v <= 60 && !L.length) {
        L = sfit(c, v);
        if (L.length) m = v;
      }
    }
    L.length && go("sn9", { e: L[0].id, m });
  };
  A.t5e = (e) => {
    const p = cur().p, q = ST.find((z) => z.id === e);
    let m = spx(p).x.m;
    if (!sid(q, m)) for (let d = 5; d < 60; d += 5) {
      const v = [m - d, m + d].find((v2) => v2 >= 5 && v2 <= 60 && sid(q, v2));
      if (v) {
        m = v;
        break;
      }
    }
    stack[stack.length - 1].p = { e, m };
    re();
    view().scrollTop = 0;
  };
  const head = (k, on, nm, sub, g) => `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"></span>${k ? `<button class="ib v9s ${on ? "on" : ""}" aria-label="내 훈련에 모으기" aria-pressed="${on}" ${a("fvr9", k)}>${ic("star", 24, on)}</button>` : ""}</div>${adb()}<div class="t5n"${g ? ` data-g="${g}"` : ""}><h1>${nm}</h1>${sub ? `<p>${sub}</p>` : ""}</div>`, foot = (add, st) => `<div class="t5f">${S.ad9 ? `<button class="k5go" ${a(add)}>${T9.dfull(S.ad9)}에 추가</button>` : `<button class="k5go gh" ${a(add)}>계획에 추가</button><button class="k5go go18" ${a(st)}>${ic("play", 20, 1)}지금 시작</button>`}</div>`, warn = (t) => t ? `<p class="t5w">${ic("alert", 18)}${t}</p>` : "";
  const vn12 = (q, m) => {
    try {
      if (!fit(q, m)) {
        const M = ms12(q.id);
        m = near(M, m);
      }
      const y = px({ v: q.id, m }), s = R9.sg(y) || T9.sg9({ ...y, k: "run" });
      if (s.rep) return `${s.pair[0].t} ${s.rep}회`;
      const z = (s.L || []).filter((t) => t.n !== "rest"), h = z.filter((t) => "tfhrz".includes(t.n));
      return h.length > 1 ? h.map((t) => Math.round(t.m)).join(", ") + "분" : h.length ? `${T9.hm9(Math.round(h[0].m))}` : T9.hm9(m);
    } catch {
      return T9.hm9(m);
    }
  };
  const M7 = { t: ["t1", "t6", "t4", "t5"], f: ["f5", "f1", "f3", "f7"], h: ["h1", "h2", "h3", "h4"], l: ["l1", "l2", "l3", "l4"], r: ["r1", "r3", "r4", "r2"], e: ["e1", "e2", "e3", "e4"], w: ["w12", "w11", "w21", "w51"] }, N7 = { t1: "쭉", l1: "고르게", e1: "고르게", e4: "흙길, 잔디", l2: "끝을 대회 페이스", l5: "오르내리는 길", l6: "트레일", t5: "갈수록 빠르게", l3: "갈수록 빠르게", t6: "마지막을 빠르게", h7: "언덕길", r7: "5km 기록", f9: "점점 길게, 다시 짧게", f10: "점점 짧게", l4: "사이마다 빠르게", e2: "끝에 빠르게", e3: "잔걸음", r1: "10K", r3: "하프", r4: "풀코스", r2: "5K", r5: "끝을 10K 페이스", r6: "1km씩 번갈아" };
  const rp7 = (y) => {
    let q = "";
    try {
      q = R9.pt(y, "r") || "";
    } catch {
    }
    const v = N5.ps(q);
    if (!v.length) return "";
    const m = Math.round(v.reduce((a2, b) => a2 + b, 0) / v.length);
    const m5 = Math.round(m / 5) * 5;
    return N5.pf(m5);
  };
  const c7 = (q, m) => {
    const M = ms12(q.id), no = !fit(q, m);
    if (no && !(M[0] > m || M.at(-1) < m)) m = near(M, m);
    const m1 = no ? near(M, m) : m, y = px({ v: q.id, m: m1 }), t = N7[q.id] || String(q.n).replace(/^달리기 (\d+분), 걷기.*/, "$1 달리기").replace(/^(1km)씩 짧게 쉬며$/, "$1 반복");
    if (no && (M[0] > m || M.at(-1) < m)) return { b: { l2: "끝 대회 페이스", l3: "3단계", t5: "3단계", l4: "1분 빠르게", f9: "길게, 짧게" }[q.id] || t, s: ((/걷기 \d+분/.exec(q.n) || [""])[0] + (q.g === "w" ? ", " : "")).replace(/^, /, "") + (M[0] > m ? `${M[0]}분부터` : `${T9.hm9(M.at(-1))}까지`), no: 1 };
    let s = null;
    try {
      s = R9.sg(y) || T9.sg9({ ...y, k: "run" });
    } catch {
    }
    if (!s) return { b: T9.hm9(m1), s: t };
    const du = (k) => String(k.t).match(/[\d.]+(km|m|분|초)(?: \d+초)?$/)?.[0] || mn(k.m);
    if (q.g === "w" && s.rep) return { b: `${mn(s.pair[0].m)} 달리기`, s: `걷기 ${mn(s.pair[1].m)}, ${s.rep}회` };
    if (q.g === "r" && !s.rep) {
      const v = rp7(y);
      return v ? { b: v, s: t } : { b: t, s: T9.hm9(m1) };
    }
    if (s.rep) {
      const r = s.pair[s.pair.length - 1], rs = r.n === "rest" || r.n === "walk";
      return { b: `${du(s.pair[0])} ${s.rep}회`, s: q.g === "r" ? `${t} 페이스` : rs ? `${/내려/.test(r.t) ? "내려오며" : "휴식"} ${mn(r.m)}` : t };
    }
    const z = (s.L || []).filter((k) => k.n !== "rest"), h = z.filter((k) => "tfhrz".includes(k.n));
    if (q.id === "t5" || q.id === "l3") return { b: "3단계", s: t };
    if (h.length > 1 && q.id === "t2") {
      const g = (s.L || []).find((k) => k.n === "rest");
      return { b: `${mn(h[0].m)} ${h.length}회`, s: g ? `휴식 ${mn(g.m)}` : t };
    }
    if (q.id === "l2" && h.length) return { b: `끝 ${mn(h.at(-1).m)}`, s: "대회 페이스" };
    return { b: h.length ? mn(h[0].m) : T9.hm9(m1), s: t };
  };
  const mx7 = (p, e, x, h) => {
    if (p.my || p.cs || p.lt) return h;
    let M = 60;
    try {
      M = spx({ e: e.id, m: 60 }).x.m;
    } catch {
    }
    return x.m >= M ? h.replace(/(<button class="ib" aria-label="5분 늘리기")/, "$1 disabled") : h;
  };
  window.C77 = c7;
  window.CO5 = (x) => cols(x) + pc(x);
  const dup7 = (q, m) => {
    if (q.id !== "t2") return 1;
    try {
      return !R9.sg(px({ v: "t1", m })).rep;
    } catch {
      return 1;
    }
  }, cd7 = (q, m, on) => {
    const o = c7(q, m);
    return `<button class="${on ? "on" : ""} ${o.no ? "no" : ""}" aria-pressed="${on}" ${a("t5v", q.id)}><b>${o.b}</b><small>${o.s}</small></button>`;
  };
  const g7 = (e, m) => {
    const L = (M7[e.g] || []).map(cat).filter(Boolean), A2 = CAT.filter((q) => q.g === e.g && !NX[q.id] || L.includes(q));
    if (NX[e.id] && !L.includes(e) || A2.length < 2) return "";
    if (!L.includes(e)) L[3] = e;
    return { c: `<div class="g7c">${L.map((q) => cd7(q, m, q.id === e.id)).join("")}</div>`, n: A2.length };
  };
  A.g7a = () => {
    const p = cur().p, e = cat(p.v), x = px(p), L = CAT.filter((q) => q.g === e.g && (!NX[q.id] || (M7[e.g] || []).includes(q.id)) && (q === e || dup7(q, x.m)));
    sheet(`<div class="p"><h2 class="h2">${TM(e.g)}</h2><div class="g7c all">${L.map((q) => cd7(q, x.m, q.id === e.id).replace('data-a="t5v|', 'data-a="g7v|')).join("")}</div></div>`);
  };
  A.g7v = (v) => {
    closeSheet();
    A.t5v(v);
  };
  const orn = R.rn9, osn = R.sn9, own = document.createElement("div");
  R.rn9 = (p) => {
    if (wide()) return orn(p);
    const x = px(p);
    if (!x) return orn(p);
    own.innerHTML = orn(p);
    const e = cat(p.v), ed = own.querySelector(".v9E"), V = p.my || NX[e.id] ? [] : CAT.filter((q) => q.g === e.g && q.id !== e.id && !NX[q.id]), rk = T9.risk({ ...x, u: "?" }, S.ad9 || TODAY), k = "r." + e.id, solo = e.n === "고르게" || e.n === "한 번에 쭉", G7 = p.my ? "" : g7(e, x.m), E7 = !!own.querySelector('[data-a="ved9"]');
    return `<section class="k5 st5 wk5 t5 one">${BK()}${head(p.my ? "" : k, (S.fv9 || []).includes(k), p.nm ? esc(p.nm) : NX[e.id] || TM(e.g), p.nm ? TM(e.g) : NX[e.id] || G7 ? "" : solo || !wide() && e.g === "w" ? "" : /^[\d.]+(km|m|분|초)씩$/.test(e.n) && R9.sg(x).rep ? (/[\d.]+(km|m|분|초)$/.exec(R9.sg(x).pair[0].t) || [e.n.slice(0, -1)])[0] + "씩" : e.n, e.g).replace("</h1></div>", !wide() && !p.nm && window.W35 && W35[e.g] ? `</h1><p class="d35">(${W35[e.g]})</p></div>` : "</h1></div>")}<div class="t5h">${big(x.m, "vm9")}</div>${G7 ? `<div class="g7k ${/[elz]/.test(e.g) ? "t" : ""}">${cols(x)}${pc(x)}</div>` : cols(x) + pc(x)}${G7 ? `<div class="g7h">${G7.n > 4 ? `<button ${a("g7a")}>전체 보기</button>` : "<span></span>"}${E7 ? `<button aria-expanded="${!!p.ed}" ${a("ved9")}>직접 수정${ic(p.ed ? "up" : "down", 16)}</button>` : ""}</div>${p.ed && ed ? `<div class="t5E">${ed.innerHTML}</div>` : G7.c}` : `<div class="t5w2 o"><p>${R9.how9(x) || e.h}</p></div>`}${foot("vad9", "vgo9")}${E7 && !G7 ? `<button class="t5e" aria-expanded="${!!p.ed}" ${a("ved9")}>직접 수정${ic(p.ed ? "up" : "down", 18)}</button>` : ""}${p.ed && ed && !G7 ? `<div class="t5E">${ed.innerHTML}</div>` : ""}${V.length && !G7 ? `<h2>다른 ${TM(e.g)}</h2><ul class="t5l v">${V.map((q) => row(q.n, vn12(q, x.m), a("t5v", q.id))).join("")}</ul>` : ""}${p.my ? `<button class="t5e" ${a("vrm9", p.my)}>삭제</button>` : ""}</section>`;
  };
  R.sn9 = (p) => {
    if (wide()) return osn(p);
    const o = spx(p);
    if (!o) return osn(p);
    const { e, x, n } = o, c = SC.find((q) => q[0] === e.c), k = "s." + e.id, V = p.my ? [] : ST.filter((q) => q.c === e.c && q.id !== e.id && q.n !== e.n), rk = T9.risk({ k: "str", id: x.id, m: x.m, u: "?" }, S.ad9 || TODAY), vw = (z) => `${MOVES[z.k].side ? "한쪽 " : ""}${z.v}${MOVES[z.k].hold ? "초" : "회"}`;
    own.innerHTML = osn(p);
    const ed = own.querySelector(".v9E"), q1 = [...own.querySelectorAll(".v9qe")];
    // 세트와 휴식은 운동 설정(말씀 519)으로. 여기서는 동작을 바꾸고 더하고 뺀다
    if (ed) ed.querySelectorAll('[data-a^="srd9"],[data-a^="srs9"]').forEach((b) => { const f = b.closest(".v9f"); if (f) f.remove(); });
    return `<section class="k5 st5 wk5 t5 one s">${BK()}${head(p.my ? "" : k, (S.fv9 || []).includes(k), esc(p.nm || n), `동작 ${x.q.length}개`)}<div class="t5h">${mx7(p, e, x, big(x.m, "sm99"))}</div><div class="t5w2"><p>${e.id === "s1" ? e.h : e.w}</p></div>${warn(rk)}${rk && !p.lt ? `<button class="t5e" ${a("lt9")}>하체 가볍게</button>` : ""}${foot("sad99", "sgo9")}<div class="gs_at">${window.GS.btn(x.id, a("sgs9"))}</div><ul class="t5l mv">${x.q.map((z, i) => row(MOVES[z.k].n, vw(z), a("go", "mvv", JSON.stringify({ k: z.k, v: z.v, rd: x.rd })), "", `<i class="t5p">${man(z.k, 60)}</i>`) + (p.ed && q1[i] ? `<li class="t5E">${q1[i].outerHTML}</li>` : "")).join("")}</ul><button class="t5e" aria-expanded="${!!p.ed}" ${a("ved9")}>직접 수정${ic(p.ed ? "up" : "down", 18)}</button>${p.ed && ed ? `<div class="t5E">${ed.innerHTML}</div>` : ""}${V.length ? `<h2>다른 ${c[1]}</h2><ul class="t5l v">${V.map((q) => row(q.n, q.h, a("t5e", q.id))).join("")}</ul>` : ""}${p.my ? `<button class="t5e" ${a("vrm9", p.my)}>삭제</button>` : ""}</section>`;
  };
  const ot = R.train, om = Mn.train;
  R.train = (p, ...q) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (!wide() && TS.t === "run") return run5();
    if (!wide() && TS.t === "str") return str5();
    return ot(p, ...q);
  };
  Mn.train = (v, ...q) => {
    if (!wide() && (TS.t === "run" || TS.t === "str")) {
      const u = document.querySelector(".rn12");
      if (u && Y12) u.scrollTop = Y12;
      return;
    }
    Y12 = 0;
    return om && om(v, ...q);
  };
  window.TR5 = { y: (v) => {
    Y12 = v;
  }, cols, pc, run5, str5 };
})();
