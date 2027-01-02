// 기록과 보상(547): 일간, 주간, 월간, 분기, 연간. 다섯 쪽이 같은 틀이다
// 위: 지금 그 기간의 거리와 다음에 받을 메달. 아래: 받은 메달들(누르면 그 기록). 모자란 칸은 다음에 받을 것으로 채운다
(() => {
  const M = window.ML5, $q = (s, r = document) => r.querySelector(s), WDE = "일월화수목금토";
  const ST = { t: "d", y: TODAY.slice(0, 4), top: {} }, TB = [["d", "일간"], ["v", "주간"], ["m", "월간"], ["q", "분기"], ["y", "연간"]];
  const Y0 = TODAY.slice(0, 4), p2 = (n) => String(n).padStart(2, "0"), md = (k) => `${+k.slice(5, 7)}월 ${+k.slice(8)}일`, sd = (k) => `${+k.slice(5, 7)}.${+k.slice(8)}`;
  const wk0 = () => M.sun(TODAY), ORD = "fgpbtyzqjknwomcrhev";
  // 거리를 못 잰 달리기만 있으면 시간으로
  const n2 = (n) => n >= 100 ? M.k1(n) : String(+(+n).toFixed(2)), am2 = (o) => o.km >= 0.05 ? [n2(o.km), "km"] : amt(o);
  const amt = (o) => o.km >= 0.05 || !(o.s > 0) ? [M.k1(o.km || 0), "km"] : [Math.max(1, Math.round(o.s / 60)), "분"];
  const more = (x) => (x.aw || []).filter((id) => id[0] !== "d").sort((a, b) => ORD.indexOf(a[0]) - ORD.indexOf(b[0])).filter((id, i, L) => L.findIndex((z) => z[0] === id[0]) === i);
  const two = (L) => L.length ? `<span class="rwx">${L.slice(0, 2).map((id) => M.pic(id)).join("")}</span>` : "";
  const cell = ({ id, t, s, ac, ex = [], no = 0, lo = 0, la = "" }) => `<button class="${no || lo ? "no" : ""} ${lo ? "lo" : ""}" aria-label="${la || `${t} ${s}`}" ${ac}><span class="rwm">${M.pic(id)}${two(ex)}</span><b class="${/[가-힣]/.test(t) ? "k" : ""}">${t}</b><small>${s}</small>${no ? LK : ""}</button>`;
  const LK = '<svg class="d3k" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
  const go1 = (id) => a("go", "bdg1", JSON.stringify({ id }));
  const lock = (id, Z) => cell({ id, t: M.BX[id][3], s: M.left(id, Z)[1], ac: go1(id), no: 1, la: `${M.nm(id)}, 아직` });
  const fill = (L, N, want, Z) => [...L, ...N.slice(0, Math.max(0, want - L.length)).map((id) => lock(id, Z))];
  const days = (Z) => Z.L.filter((x) => !x.h).slice().reverse();
  const open = (x) => x.i != null ? a("go", "recd", JSON.stringify({ i: x.i })) : "disabled";
  const V = {
    d(Z) {
      const L = days(Z), x = L[0], mx = Math.max(0, ...L.map((z) => z.km || 0)), N = M.DAY.filter((z) => mx < z[0] - 1e-6).map((z) => "d" + Math.floor(z[0]));
      const v = x ? am2(x) : ["0", "km"];
      return { n: v, g: x ? `<b>${x.k === TODAY ? "오늘" : md(x.k) + " " + WDE[pd(x.k).getDay()]}</b><span>${((m) => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}` : `${m}분`)(Math.max(1, Math.round(x.s / 60)))}</span>` : "<b>첫 러닝</b>", md: x && x.d5 ? [x.d5, 1] : [N[0] || "d1", x ? (x.km || 0) / M.BX[N[0] || "d1"][2] : 0],
        L: fill(L.map((z) => cell({ id: z.d5 || "d1", lo: !z.d5, t: am2(z).join(""), s: `${md(z.k)} ${WDE[pd(z.k).getDay()]}`, ac: open(z), ex: more(z), la: `${md(z.k)} ${amt(z).join("")}${z.d5 ? ", " + M.nm(z.d5) + " 메달" : ""}` })), N, 9, Z) };
    },
    v(Z) {
      const w0 = wk0(), o = M.wk(Z), nx = M.WKM.find((z) => o.km < z - 1e-6), K = Object.keys(Z.WV).sort().reverse(), bst = Math.max(0, ...K.map((k) => Z.WV[k].b)), N = M.WKM.filter((z) => z > bst).map((z) => "v" + z), v = amt(o);
      const nm = (k) => k === w0 ? "이번 주" : k === iso(dadd(pd(w0), -7)) ? "지난주" : `${sd(k)}~${sd(iso(dadd(pd(k), 6)))}`;
      return { n: v, g: nx ? `<b>${nx}km까지</b><span>${M.k1(nx - o.km)}km</span>` : `<b>이번 주</b><span>${o.n}회</span>`, md: nx ? ["v" + nx, o.km / nx] : ["v" + M.WKM.at(-1), 1],
        L: fill(K.map((k) => { const q = Z.WV[k]; return cell({ id: q.b ? "v" + q.b : "v10", lo: !q.b, t: amt(q).join(""), s: nm(k), ac: a("rwk", k), la: `${nm(k)} ${amt(q).join("")}, ${q.n}회` }); }), N, 9, Z) };
    },
    m(Z) {
      const o = M.mo5(Z), id = M.near(Z), y = ST.y, v = M.uv5(o);
      return { n: v, g: `<b>${M.sy(id, Z)}까지</b><span>${M.lft(id, Z)}</span>`, md: [id, M.left(id, Z)[0]], k: "c4",
        L: Array.from({ length: 12 }, (_, i) => {
          const k = `${y}-${p2(i + 1)}`, q = Z.M[k], c = q && q.b.some((z) => z[0] === "c" + (i + 1)), t = q && q.b.filter((z) => z[0][0] === "m").map((z) => M.BX[z[0]][2]).sort((a2, b) => b - a2)[0], c9 = "c" + (i + 1), fut = k > TODAY.slice(0, 7);
          if (!q || fut) return y === Y0 ? cell({ id: c9, t: i + 1 + "월", s: "0km", ac: go1(c9), no: 1 }) : cell({ id: "m10", lo: 1, t: i + 1 + "월", s: "0km", ac: "disabled" });
          const own = c ? c9 : t ? "m" + t : 0, cu = k === TODAY.slice(0, 7);
          return cell({ id: own || (cu ? c9 : "m10"), lo: !own && !cu, t: i + 1 + "월", s: M.uv5(q).join(""), ac: a("rwm", k), ex: c && t ? ["m" + t] : [], no: own || !cu ? 0 : 1, la: `${i + 1}월 ${M.uv5(q).join("")}` });
        }) };
    },
    q(Z) {
      const q0 = Math.ceil(+TODAY.slice(5, 7) / 3), S = (q) => [0, 1, 2].reduce((s, i) => { const o = Z.M[`${Y0}-${p2(q * 3 - 2 + i)}`]; return o ? { km: s.km + o.km, s: s.s + o.s, n: s.n + o.n } : s; }, { km: 0, s: 0, n: 0 }), v = amt(S(q0)), c9 = "c" + +TODAY.slice(5, 7), got = (Z.G["q" + q0] || []).length, on = Z.G[c9];
      return { n: v, g: on ? `<b>${q0}분기 월 메달</b><span>${got}/3</span>` : `<b>${+TODAY.slice(5, 7)}월 메달까지</b><span class="k">러닝 ${M.rem(c9, Z)}일</span>`, md: ["q" + q0, got >= 1 ? 1 : (10 - M.rem(c9, Z)) / 30], k: "c2",
        L: [1, 2, 3, 4].map((q) => {
          const o = S(q), g = (Z.G["q" + q] || []).length;
          return `<button class="${g ? "" : "no"}" aria-label="${q}분기, 월 메달 ${g}개, ${amt(o).join("")}" ${go1("q" + q)}><span class="rwm">${M.pic("q" + q)}</span><b class="k">${q}분기</b><small>${amt(o).join("")}</small><span class="rw3">${[0, 1, 2].map((i) => { const m = q * 3 - 2 + i; return `<i class="${Z.G["c" + m] ? "on" : ""}">${M.pic("c" + m)}</i>`; }).join("")}</span>${g ? "" : LK}</button>`;
        }) };
    },
    y(Z) {
      const S = {}; for (const k in Z.M) { const y = k.slice(0, 4), o = S[y] = S[y] || { km: 0, s: 0, n: 0 }; o.km += Z.M[k].km; o.s += Z.M[k].s; o.n += Z.M[k].n; }
      const o = S[Y0] || { km: 0, s: 0, n: 0 }, c = Z.CT.c || 0, nx = [4, 8, 12].find((n) => c < n), ids = ["z1", ...M.YR.map((n) => "y" + n), "yd100"];
      const top = (y) => M.YR.filter((n) => S[y].km >= n - 1e-6).at(-1);
      return { n: amt(o), g: nx ? `<b>월 메달</b><span>${c}/${nx}</span>` : `<b>월 메달</b><span>12/12</span>`, md: ["z1", c >= 4 ? 1 : c / 4],
        L: [...ids.map((id) => Z.G[id] ? cell({ id, t: M.BX[id][3], s: id === "z1" ? `월 메달 ${c}개` : M.dk5(Z.G[id].at(-1)), ac: go1(id) }) : lock(id, Z)), ...Object.keys(S).filter((y) => y !== Y0).sort().reverse().map((y) => cell({ id: top(y) ? "y" + top(y) : "y500", lo: !top(y), t: y + "년", s: amt(S[y]).join(""), ac: a("rwy", y) }))] };
    }
  };
  // 태블릿 앱의 넓은 틀은 지금 것을 그대로 쓴다
  const WD = () => document.querySelector("#app.wide"), rec0 = R.rec, mile0 = R.mile, ml0 = A.ml5;
  R.mile = (...z) => {
    if (WD()) return mile0(...z);
    const Z = M.calc(), o = V[ST.t](Z);
    return `<section class="ml5 bdgs rw5 ${o.k || "c3"}" data-sw="rws" data-rw="${ST.t}">${M.sky("lo")}${M.top5(`<button class="m5l" ${a("go", "bdgs")}>배지 ${M.cntg()}</button>`, '<b class="m5tn">기록</b>')}
<h1 class="m5tt"><b>${o.n[0]}</b><em>${o.n[1]}</em></h1><p class="m5gn">${o.g}</p><button class="rwh" aria-label="${M.nm(o.md[0])}" ${go1(o.md[0])}>${M.medal(o.md[0], o.md[1])}</button>
<div class="m5v" data-rest="button">${o.L.join("")}</div>
<div class="m5a rwt" role="tablist">${TB.map(([k, n]) => `<button role="tab" class="${k === ST.t ? "on" : ""}" aria-selected="${k === ST.t}" ${a("rwt", k)}>${n}</button>`).join("")}</div></section>`;
  };
  R.rec = (...z) => WD() ? rec0(...z) : R.mile(...z);
  Mn.mile = (v) => { const g = $q(".rw5 .m5v", v); if (g) { g.scrollTop = ST.top[ST.t] || 0; g.addEventListener("scroll", () => ST.top[ST.t] = g.scrollTop, { passive: true }); } };
  const turn = (f, d) => { f(); re(); const e = $q("#view .rw5"); e && e.classList.add(d > 0 ? "fr" : "fl"); };
  A.rwt = (t) => { if (t === ST.t) return; const i = TB.findIndex((x) => x[0] === ST.t), j = TB.findIndex((x) => x[0] === t); turn(() => { ST.t = t; ST.y = Y0; }, j - i); };
  A.rws = (n) => { const g = TB[TB.findIndex((x) => x[0] === ST.t) + +n]; g && A.rwt(g[0]); };
  A.rwy = (y) => turn(() => { ST.t = "m"; ST.y = y; }, -1);
  // 주와 달을 누르면: 거리, 횟수, 시간, 평균 페이스와 그동안의 달리기
  const sum4 = (L) => { const km = L.reduce((t, x) => t + (x.km || 0), 0), s = L.reduce((t, x) => t + (x.s || 0), 0), q = L.filter((x) => x.km >= 0.05), pa = q.length ? q.reduce((t, x) => t + x.s, 0) / q.reduce((t, x) => t + x.km, 0) : 0, h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return [[M.k1(km) + "<small>km</small>", "거리"], [L.length + "<small>회</small>", "횟수"], [h ? `${h}<small>시간</small>${m ? `${m}<small>분</small>` : ""}` : `${m}<small>분</small>`, "시간"], ...pa ? [[`${Math.floor(Math.round(pa) / 60)}'${String(Math.round(pa) % 60).padStart(2, "0")}"`, "평균 페이스"]] : []]; };
  const list = (t, L) => sheet(`<div class="p"><h2 class="h2">${t}</h2><dl class="rwn">${sum4(L).map(([v, n]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join("")}</dl><div class="m5rl rwl" data-rest="button">${L.slice().reverse().map((x) => `<button class="m5rr" ${open(x)}><span>${+x.k.slice(8)}일 ${WDE[pd(x.k).getDay()]}</span><i class="rwi">${x.d5 ? M.pic(x.d5) : ""}</i><b class="f1 el">${x.p || ""}</b><em>${am2(x)[0]}<small>${am2(x)[1]}</small></em></button>`).join("")}</div></div>`);
  A.rwk = (k) => { const q = M.calc().WV[k]; q && list(`${md(k)}~${md(iso(dadd(pd(k), 6)))}`, q.L); };
  A.rwm = (k) => { const q = M.calc().M[k]; q && (q.L.length ? list(`${+k.slice(5)}월`, q.L) : 0); };
  A.ml5 = (...z) => { if (WD() && ml0) return ml0(...z); ST.t = "d"; ST.y = Y0; ST.top = {}; go("mile"); };
  M.rw = (t) => { ST.t = t; };
})();
