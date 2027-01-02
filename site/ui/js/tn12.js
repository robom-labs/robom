window.TN12 = (() => {
  const wide = () => WB5(), G = PG5, K = WK7, $1 = (s) => document.querySelector(s), $a = (s) => [...document.querySelectorAll(s)], W7 = [6, 0, 1, 2, 3, 4, 5], WD = "월화수목금토일", on = () => T9.on9() || T9.st9().L.find((x) => x.df && x.st === "on");
  const DN = { 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }, GN = { e: "이지런", l: "롱런", t: "템포런", f: "인터벌", h: "힐 트레이닝", r: "레이스페이스" }, GS = { e: "편하게", l: "길게", t: "숨차게", f: "빠르게 반복", h: "오르막", r: "", x: "쉬는 날" }, hr = (g) => !!g && "tfhr".includes(g);
  const clk = (v) => G.clk(v), pc = (v) => N5.pf(v), km = (d) => P9.DM[d] / 1e3, md = (k) => `${+k.slice(5, 7)}월 ${+k.slice(8)}일`;
  let Q = 0;
  const quiet = (f) => {
    const s = T9.say9, L = $1("#layer"), h = L.innerHTML, c = L.className;
    T9.say9 = () => {
    };
    Q++;
    try {
      return f();
    } finally {
      T9.say9 = s;
      Q--;
      $1("#toast").className = "";
      if (L.innerHTML !== h) {
        L.className = c;
        L.innerHTML = h;
      }
    }
  };
  const save9 = (t, s) => T9.say9(t, T9.undo(s));
  const wn = (pr, i, ks) => {
    const c = T9.wkN(pr), d = i - c;
    if (!d) return "이번 주";
    if (d === 1) return "다음 주";
    if (d === -1) return "지난주";
    const [a1, b1] = [ks[0], ks[6]];
    return a1.slice(5, 7) === b1.slice(5, 7) ? `${+a1.slice(5, 7)}월 ${+a1.slice(8)}~${+b1.slice(8)}일` : `${+a1.slice(5, 7)}.${+a1.slice(8)}~${+b1.slice(5, 7)}.${+b1.slice(8)}`;
  };
  const chip = (pr) => {
    const p = pr.p, no = pr.nr && !p.nv;
    return `<button class="pc8 c12" aria-label="지금 수준 바꾸기" ${a("rc12")}>${p.nv ? '<b class="c7a">입문</b>' : no || p.fn ? '<b class="c7a">내 기록</b>' : `<b class="c7a"><small>${p.r ? "목표" : "기록"}</small>${DN[p.dist] || ""}</b><b class="c7b">${clk(p.goal)}</b>`}</button>`;
  };
  const kvr = (x) => x.k !== "run" ? 0 : x.jk && x.sw ? x.jk : G.r1(G.kv(x)), mnr = (x) => x.k === "run" ? x.done ? x.did || x.m : x.m : 0;
  const off = (pr, k) => !!(pr.off && k >= pr.off[0] && k < pr.off[1]);
  const day = (pr, k) => {
    const L = (Plan.d[k] || []).filter((x) => !x.sk), R2 = L.filter((x) => x.k === "run"), S1 = L.filter((x) => x.k !== "run"), rc = G.rcs().find((r) => r.d === k);
    R2.sort((p, q) => (p.ev ? 1 : 0) - (q.ev ? 1 : 0));
    return { L, R: R2, S: S1, rc };
  };
  // 보이는 하루: 계획에 그날 실제로 뛴 것을 더한다(564). 고치고 옮기는 일은 위의 day 로만 한다
  const dayv = (pr, k) => {
    const D = day(pr, k);
    if (!window.RX8 || k > TODAY) return D;
    const L = RX8(k, D.L), R2 = L.filter((x) => x.k === "run");
    R2.sort((p, q) => (p.ev ? 1 : 0) - (q.ev ? 1 : 0));
    return { ...D, L, R: R2 };
  }, kvd = (x) => x.rk ? +x.dk.toFixed(1) : kvr(x), one1 = (v) => +v.toFixed(1);
  // 한 줄에 적는 값: 거리를 못 잰 러닝은 분으로(571). 이름은 시작 창과 같게: 회복런, 파틀렉, 스트라이드
  const mk9 = (z, nv) => nv || z.nk ? [mnr(z), "분"] : [kvd(z), "km"], GX = (x, g) => !wide() && x && x.i && ["e0", "t7", "e2"].includes(x.i.v) ? T9.nm9(x) : GN[g];
  const fg7 = (x) => {
    const L = P9.LID || {};
    return x.g && GN[x.g] ? x.g : Object.keys(L).find((g) => GN[g] && L[g] === x.id) || "n";
  };
  // vd: 이 사람의 지금 수준이 아닌 다른 수준으로 셀 때(QR로 온 한 주를 담기 전, 571)
  const q5 = window.Q5 = (x, vd) => {
    try {
      if (document.querySelector("#app.wide") || !x || x.k !== "run" || !"tfr".includes(x.g || "-") || x.lg) return "";
      const s = vd && !(x.i && x.i.v) ? T9.sg9(x, vd) : R9.sg(x) || T9.sg9({ ...x, k: "run" });
      if (!s || !s.L) return "";
      if (s.rep) {
        const p = s.pair[0];
        return /^[\d.]+(km|m|분|초)/.test(p.t) ? `${p.t} ${s.rep}회` : "";
      }
      const z = s.L.filter((q) => q.n === "z" || q.n === x.g), m = Math.round(z.reduce((t, q) => t + q.m, 0));
      return m ? `${{ t: "템포", f: "빠르게", r: "레이스" }[x.g]} ${T9.hm9(m)}` : "";
    } catch {
      return "";
    }
  }, p5s = (x, d) => {
    const p = pbx(x, d).replace(/<[^>]+>/g, ""), q = p && !wide() ? q5(x) : "";
    return q ? `<i class="q5">${q}</i> ${p}` : p;
  };
  // 고른 훈련이 어떤 훈련인지 괄호로(437), 어떻게 뛰는지 한 줄로(438). 짜임과 페이스는 훈련 하나를 연 화면과 같은 셈
  const W35 = window.W35 = { e: "말할 수 있게 편하게", l: "천천히 길게", t: "조금 숨찬 속도로 쭉", f: "빠르게와 천천히 반복", h: "오르막을 빠르게 반복", r: "대회 페이스로" };
  const M35 = { t: "숨차게", f: "빠르게", h: "오르막", r: "대회처럼" }, u35 = (v) => String(v).trim().replace(/(\d)(시간|분|초|회|km|m)/g, "$1<small>$2</small>");
  const p35 = window.P35 = (x, d, two) => {
    if (wide() || !x || x.k !== "run" || !W35[x.lg ? "l" : x.g]) return "";
    let L = [], pc2 = "";
    const g = x.lg ? "l" : x.g, box = document.createElement("i");
    try {
      box.innerHTML = window.TR5 && TR5.cols(x) || "";
      L = [...box.querySelectorAll(".pk5c>span")].map((e) => [e.querySelector("b").textContent, e.classList.contains("h"), e.textContent.slice(e.querySelector("b").textContent.length)]);
      pc2 = pbx(x, d).replace(/<[^>]+>/g, "").replace(" ~ ", "~").trim();
    } catch {
      L = [];
    }
    if (!/\d/.test(pc2)) pc2 = "";
    const c = (t, v, h) => `<span class="${h ? "h" : ""}"><i>${t}</i><b>${u35(v)}</b></span>`, one = (t, v) => c(t, v, 1) + (pc2 && !two ? c("페이스", pc2, 1) : "");
    if (!L.some((q) => q[1])) L = "el".includes(g) && x.m ? [[T9.hm9(x.m), 2]] : [];
    if (!L.length) return "";
    return `<span class="p35 ${two ? "p35b" : ""}" data-n="${L.length}">${L.map(([v, h, t]) => !h ? c(t || "조깅", v) : h === 2 ? c("시간", v, 1) + (pc2 ? c("페이스", pc2, 1) : "") : two && pc2 ? `<span class="h"><i class="n">${pc2}</i><b>${u35(v.replace(/^오르막 /, ""))}</b></span>` : one(M35[g] || t, v.replace(/^오르막 /, ""))).join("")}</span>`;
  };
  const row = (pr, k) => {
    const D = dayv(pr, k), x = D.R.find((z) => !z.done) || D.R[0] || D.S[0], d7 = x && x.k === "run" && !x.done ? D.R.filter((z) => z.done) : [], nv = pr.p.nv, past = k < TODAY, td = k === TODAY, dn = x && D.L.every((z) => z.done), dw = T9.dw(k), run = D.R.length, R7 = d7.length ? D.R.filter((z) => !z.done) : D.R, tot = nv ? R7.reduce((t, z) => t + mnr(z), 0) : one1(R7.reduce((t, z) => t + kvd(z), 0)) + (D.rc && !D.R.some((z) => z.race) ? Math.round(G.rkm(k) || 0) : 0);
    const can = x && x.k === "run" && !past && !x.done && !x.race && x.jm == null && !D.rc, g = !x ? "" : x.k !== "run" ? "s" : x.rx ? "n" : x.lg ? "l" : x.src === "p9" && x.g ? x.g : nv ? x.g || "e" : fg7(x), own = x && x.k === "run" && x.src !== "p9" && x.done, jm = x && x.jm != null && JM[x.jm];
    const w1 = nv && x && x.k === "run" && x.g === "w" && x.jm == null, n = w1 ? K.stg(pr.p.run) : D.rc ? esc(D.rc.n) : !x ? off(pr, k) ? "쉬는 중" : past && pr.start && k < pr.start ? "" : "휴식" : x.k !== "run" ? T9.nm9(x) : jm ? "정모" : own ? T9.nm9(x) : nv || !GN[g] ? TERM9(x) : GX(x, g), sub = d7.length ? ic("check", 14) + d7.map((z) => `${esc(z.src === "p9" && GX(z, z.lg ? "l" : z.g) || T9.nm9(z))} ${mk9(z, nv).join("")}`).join(", ") : own && !x.rx && !"elt".includes(g) ? "" : D.rc ? "" : jm ? `${/* @__PURE__ */ ((z) => z)(jt12(jm.t))}, ${jm.p}` : w1 ? "" : x && x.k === "run" ? nv && x.g !== "w" ? x.done && x.pb8 || "" : x.done && x.pb8 != null ? x.pb8 : nv || x.g === "w" ? K.stg(pr.p.run) : p5s(x, pr.p.dist) : "", ex = (R7.length > 1 ? `<i>+${R7.length - 1}</i>` : "") + (run && D.S.length ? "<i>+헬스</i>" : "");
    const t35 = td && !nv && !past && x && x.k === "run" && !x.done && x.jm == null && !D.rc && !d7.length && !(run > 1) ? p35(x, pr.p.dist) : "";
    const gz = (z) => z.rx ? "n" : nv ? z.g || "e" : z.lg ? "l" : z.src === "p9" && z.g ? z.g : fg7(z), dd = !wide() && run > 1 && !D.rc ? `<span class="dd7">${D.R.slice(0, 2).map((z, j) => `<span class="dl7" data-g="${gz(z)}">${D.R.some((q) => q.done) ? "" : ""}<b class="nm nofit">${z.jm != null && JM[z.jm] ? "정모" : esc(nv || z.src !== "p9" && z.done ? T9.nm9(z) : GX(z, gz(z)) || T9.nm9(z))}</b>${z.done && !dn ? ic("check", 14) : ""}${!j && D.S.length ? "<u>+헬스</u>" : j && run > 2 ? `<u>+${run - 2}</u>` : ""}<em>${mk9(z, nv)[0]}<small>${mk9(z, nv)[1]}</small></em></span>`).join("")}</span>` : "";
    return `<li data-k="${k}" ${x ? `data-u="${x.u}"` : ""} ${can ? 'data-dg="1"' : ""} class="pk5i r12 ${td ? "td" : ""} ${past ? "ps" : ""} ${dn ? "dn" : ""} ${x || D.rc ? "" : "rs"} ${d7.length ? "b7r" : ""} ${t35 ? "t35" : ""}" data-g="${D.rc ? "c" : g}"><button class="pk5h" ${D.L.length === 1 && x.rx ? a("go", "recd", JSON.stringify({ i: RX8.i(x.rx) })) : a("d12", k)}><span class="pkd"><b>${td ? "오늘" : WD[dw]}</b><small>${+k.slice(8)}</small></span>${dd || `<span class="n12"><b class="nm nofit"><span>${n}</span>${ex}</b>${t35 ? `<small class="d35">(${W35[g]})</small>` : sub ? `<small>${sub}</small>` : ""}</span>`}${dd ? "" : tot ? `<span class="k12">${tot}<small>${nv ? "분" : "km"}</small></span>` : x && (x.k !== "run" || x.nk) ? `<span class="k12">${x.nk ? mnr(x) : x.m}<small>분</small></span>` : ""}<span class="e12">${dn && x ? ic("check", 20) : can ? '<i class="hdl" aria-hidden="true"></i>' : ""}</span>${t35}</button></li>`;
  };
  const jt12 = (t) => {
    const m = /(오전|오후|아침|저녁|밤|낮)\s*\d+시(?:\s*\d+분)?/.exec(t || "");
    return m ? m[0] : String(t || "").split(" ").slice(-2).join(" ");
  };
  const fill = (pr, i) => {
    const ks = T9.ks7(pr, i);
    if (ks[6] < TODAY || K.pl(pr, i) || pr.df) return;
    K.fl(pr, i);
  };
  const okw = (pr, i) => {
    const ks = T9.ks7(pr, i);
    return !G.rcw(pr, i) && !(pr.off && ks[6] >= pr.off[0] && ks[0] < pr.off[1]);
  };
  const rx12 = (pr, i, f) => {
    if (!K.pl(pr, i)) return;
    const o2 = (pr.wk || {})[i] || {}, rc = G.rcw(pr, i), T = G.bK(pr, i), sg = "r" + rc + "." + (o2.ks || T);
    if (!f && (rc === (o2.rc || 0) && (!rc || !o2.rs || o2.rs === sg))) return;
    if (!rc && !o2.ks && (o2.rs || o2.ih)) {
      delete pr.wk[i];
      if (pr.tg) delete pr.tg[i];
      G.blk(pr, i, i + 1);
      T9.fill9(pr);
      Plan.save();
      return;
    }
    if (o2.rs) pr.wk[i] = { ...o2.ks ? { ks: o2.ks } : {}, rc: -1 };
    const q = JSON.parse(JSON.stringify(G.pw(pr, i)));
    K.put(pr, i, q);
    if (rc) pr.wk[i].rs = sg;
    if (pr.tg) delete pr.tg[i];
    T9.fill9(pr);
    Plan.save();
  };
  let IN = 0, W7V = null;
  /** 이 주가 계획에서 물려받는 것: 요일과 종류와 한 주 거리 */
  const sg9 = (pr, i) => {
    const b = pr.p, s = {};
    ["days", "hard", "long", "rt", "lk", "ht", "hu", "al", "eq", "nl"].forEach((n) => {
      if (b[n] !== void 0) s[n] = b[n];
    });
    s.km = Math.max(5, Math.round(((pr.wk || {})[i] || {}).ks || G.bK(pr, i)));
    return JSON.stringify(s);
  };
  const inh = (pr) => {
    if (IN || !pr || !pr.lv || pr.p.nv || pr.df || pr.nr || !pr.W) return;
    const c = T9.wkN(pr);
    let f0 = -1;
    if (NM7.sweep()) Plan.save();
    for (let i = c; i < pr.W.length; i++) rx12(pr, i);
    for (let i = c; i < pr.W.length; i++) {
      if (!K.pl(pr, i) || NM7.on(T9.ks7(pr, i)[0])) continue; // 손으로 고친 주(374)는 그대로
      const w = (pr.wk || {})[i];
      if (i === c && !(w && w.ih === "")) continue;
      if (w && w.ih == null && !w.au || !okw(pr, i)) continue;
      const b = pr.p, lt = 0, sg = sg9(pr, i), km2 = JSON.parse(sg).km;
      if (w && w.ih === sg) continue;
      const q = K.get(pr, i);
      ["ht", "fz", "dk", "mm", "hm", "hi", "ev", "al", "nb", "n1", "nl", "eq", "kp"].forEach((n) => {
        delete q[n];
      });
      Object.assign(q, JSON.parse(sg));
      K.put(pr, i, q);
      if (pr.tg) delete pr.tg[i];
      G.blk(pr, i, i + 1);
      T9.fill9(pr);
      if (K.wt(pr, i) !== km2 && W7V) {
        const i0 = T9.W9.i;
        IN = 1;
        try {
          T9.W9.i = i;
          quiet(() => {
            W7V(km2);
            hold(i, km2);
          });
        } finally {
          IN = 0;
          T9.W9.i = i0;
        }
        pr = on();
      }
      if (b.eq) {
        const i0 = T9.W9.i;
        IN = 1;
        try {
          T9.W9.i = i;
          quiet(() => evn(i, km2));
        } finally {
          IN = 0;
          T9.W9.i = i0;
        }
        pr = on();
      }
      pr.wk = pr.wk || {};
      if (!pr.wk[i]) pr.wk[i] = {};
      pr.wk[i].ih = sg;
      if (lt) pr.wk[i].lt = 1;
      f0 = i;
    }
    if (f0 >= 0) Plan.save();
  };
  const PAGE = (pr) => {
    const Z = T9.W9;
    Z.id = pr.id;
    const c = T9.wkN(pr);
    if (pr.W.length < c + 6) {
      G.blk(pr, Math.max(c + 1, pr.W.length), c + 9);
      T9.fill9(pr);
    }
    if (Z.i == null || Z.i < 0) Z.i = c;
    if (Z.i >= pr.W.length - 1) {
      G.blk(pr, pr.W.length, Z.i + 6);
      T9.fill9(pr);
    }
    const i = Z.i, ks = T9.ks7(pr, i);
    fill(pr, i);
    inh(pr);
    const nv = pr.p.nv, past = ks[6] < TODAY, D = ks.map((k) => dayv(pr, k)), dn = one1(D.reduce((t2, d) => t2 + d.R.filter((x) => x.done).reduce((q, x) => q + (nv ? mnr(x) : x.rk ? x.dk : kvr(x)), 0), 0)), t = !nv && dn && !NM7.left(ks) ? dn : Math.max(dn, G.r1((nv ? ks.reduce((t2, k) => t2 + day(pr, k).R.reduce((q, x) => q + mnr(x), 0), 0) : K.wt(pr, i)) + NM7.more(ks))), /* 더 뛸 것이 없으면 뛴 거리 그대로(571) */ end7 = ks.every((k, j) => k < TODAY || k === TODAY && D[j].R.length && D[j].R.every((x) => x.done)), /* 이번 주에 더 뛸 날이 없으면 누를 것이 없다: 누르면 다음 주들이 대신 바뀌었다(564) */ n = wn(pr, i, ks);
    return `<section class="k5 st5 wk5 lv p12">${K.bk(1, pr.p)}<div class="k5t">${T9.tabs("prog").replace(/<button class="pc8"[\s\S]*?<\/button>/, chip(pr))}</div>
<div class="h12"><button class="t12" ${a("tt", "cal")}>월간</button><span class="w12"><button class="ib" aria-label="앞 주" ${i ? a("wi9", i - 1) : "disabled"}>${ic("back", 20)}</button><b>${n}</b><button class="ib nx" aria-label="뒤 주" ${a("wi9", i + 1)}>${ic("back", 20)}</button></span>${past ? '<span class="t12 no"></span>' : `<button class="t12" ${a("ed12")}>수정</button>`}</div>
<div class="b12 ${dn ? "dn7" : ""} ${pr.off && off(pr, TODAY) ? "of7" : ""}"><span class="v12">${dn && dn < t && ks.some((k) => day(pr, k).R.length) ? `<b class="d">${dn}</b><i>/</i>` : ""}<button ${past || nv || end7 ? "disabled" : a("w7j")} aria-label="주간 거리"><b>${t}</b><small>${nv ? "분" : "km"}</small></button></span>${nv ? `<small class="y12d">하루 ${pr.p.mn || 20}분</small>` : ""}${past ? "" : `<span class="w7pm"><button class="ib" aria-label="줄이기" ${end7 ? "disabled" : a("w7x", -1)}>${ic("minus", 24)}</button><button class="ib" aria-label="늘리기" ${end7 ? "disabled" : a("w7x", 1)}>${ic("plus", 24)}</button></span>`}</div>
<ul class="pk5l l12">${ks.map((k) => row(pr, k)).join("")}</ul></section>`;
  };
  const fq5 = () => {
    const u = $1(".l12");
    if (!u || wide()) return;
    u.classList.remove("nq");
    u.querySelectorAll(".q2").forEach((l) => l.classList.remove("q2"));
    const over = (i) => {
      const s = i.parentElement, l = i.closest("li"), k = l.querySelector(".k12"), e = l.querySelector(".e12");
      if (!s.offsetWidth) return 0;
      const d = k ? String(k.firstChild.nodeValue || "").length : 0, f = k ? parseFloat(getComputedStyle(k).fontSize) : 0, w = k ? Math.max(2, d) * f * 0.45 + (k.querySelector("small") || k).offsetWidth + 3 + (/(^|\D)\d분/.test(i.textContent) ? 7 : 0) : 0;
      const g = document.createRange();
      g.selectNodeContents(s);
      return g.getBoundingClientRect().right + 6 > e.getBoundingClientRect().left - 9 - w;
    };
    const L = $a(".l12 .q5").filter(over);
    L.forEach((i) => i.closest("li").classList.add("q2"));
    if (L.some(over)) u.classList.add("nq");
  };
  {
    const o2 = Mn.train;
    Mn.train = (...z) => {
      const r = o2 && o2(...z);
      try {
        fq5();
      } catch {
      }
      return r;
    };
  }
  const FIRST = (pr) => {
    if (!RC || !RC.f) RC = { f: 1, nv: 1, m: 0, run: 1.5, mn: 20, d: pr.p.dist || 10, t: pr.p.goal || 3e3, g: 0 };
    return `<section class="k5 st5 wk5 lv p12 f12">${K.bk(1, pr.p)}<div class="k5t">${T9.tabs("prog").replace(/<button class="pc8"[\s\S]*?<\/button>/, "")}</div><h1>지금 수준</h1><div id="rc12" class="rc12">${rb()}</div><button class="btn" ${a("rc12o")}>완료</button></section>`;
  };
  let FM7 = "";
  const fm7 = () => {
    const pr = on();
    if (wide() || !pr || !pr.lv || pr.df || pr.nr || pr.p.nv || !pr.W) return;
    const c = T9.wkN(pr), k0 = pr.id + "|" + TODAY.slice(0, 7) + "|" + c;
    if (FM7 === k0 && pr.fm7 === k0) return;
    let n = 0;
    for (let i = c + 1; i < Math.min(pr.W.length, c + 6); i++) {
      if (T9.ks7(pr, i)[0].slice(0, 7) !== TODAY.slice(0, 7)) break;
      fill(pr, i);
      n = 1;
    }
    if (n) inh(pr);
    FM7 = pr.fm7 = k0;
  };
  for (const n of ["mile", "set9", "me", "today"]) if (R[n]) {
    const o2 = R[n];
    R[n] = (...q) => {
      try {
        fm7();
      } catch {
      }
      return o2(...q);
    };
  }
  const o = R.train;
  R.train = (p, ...q) => {
    fm7();
    if (!wide() && TS.t === "cal") inh(on());
    let h = o(p, ...q);
    if (!wide() && on()) h = h.replace(/<button class="pc8"[\s\S]*?<\/button>/, chip(on()));
    if (wide() || TS.t !== "prog" || !/class="k5[^"]*wk5[^"]*(w7w|w7e)/.test(h)) return h;
    const pr = on();
    if (!pr || !pr.lv) return h;
    // 계획을 안 짰어도 이번 주부터 넣어 둔 훈련이 있으면 그것을 보여 준다(PC에서 짠 것, 「계획에 추가」로 넣은 것)
    const own = () => { const k0 = iso(dadd(pd(TODAY), -pd(TODAY).getDay())); return Object.keys(Plan.d).some((k) => k >= k0 && Plan.d[k].some((x) => (x.k === "run" || x.k === "str") && !x.off && (x.src === "own" || x.src === "p9" && x.kx || x.me))); };
    return (pr.df || pr.nr && !pr.p.nv) && !own() ? FIRST(pr) : PAGE(pr);
  };
  const hold = (i, w) => {
    for (let n = 0; n < 60; n++) {
      const p1 = on(), e = K.wt(p1, i) - w;
      if (!e) break;
      const C = ((L) => wide() ? L : fx4(p1, i, L))(T9.ks7(p1, i).filter((k2) => k2 >= TODAY && !day(p1, k2).rc).map((k2) => [k2, day(p1, k2).R.find((x2) => x2.src === "p9" && !x2.ev && !x2.done && x2.jm == null)]).filter((z) => z[1])).map(([k2, x2]) => [k2, x2, kvr(x2)]).filter((z) => e < 0 || z[2] > 1).sort((a2, b) => e > 0 ? b[2] - a2[2] || ((z) => z(a2) - z(b))((z) => z[1].lg ? 2 : hr(z[1].g) ? 1 : 0) : a2[2] - b[2]);
      {
        const E = C.filter((z) => !hr(z[1].g) || z[1].lg).filter((z) => e < 0 || z[2] > 2);
        if (E.length) C.splice(0, C.length, ...E);
      }
      if (!C.length) break;
      const [k, x, v] = C[0];
      one(k, x.lg ? "l" : x.g || "e", v + (e > 0 ? -1 : 1));
    }
  };
  const op = (i, f, keep) => {
    const pr = on(), s = T9.snap(), w = K.wt(pr, i), h = JSON.stringify(Plan.d);
    if (pr.tg) delete pr.tg[i];
    if (pr.cu7) delete pr.cu7[i];
    if (i === T9.wkN(pr)) K.frz(pr, i);
    const q = K.get(pr, i);
    f(q, pr);
    K.put(pr, i, q);
    T9.fill9(pr);
    if (keep && !pr.p.nv && Math.abs(K.wt(pr, i) - w) >= 1) quiet(() => {
      A.w7v(w);
      hold(i, w);
    });
    T9.redo();
    re();
    return s;
  };
  const cl = (q, d) => ["ht", "hm", "dk", "mm", "hi", "ev", "kp"].forEach((n) => {
    if (q[n]) delete q[n][d];
  }), loose = (q) => {
    ["fz", "mm", "ev"].forEach((n) => {
      delete q[n];
    });
    const pr = on(), ks = T9.ks7(pr, T9.W9.i);
    ks.forEach((k, j) => {
      if (k >= TODAY && !(Plan.d[k] || []).some((x) => x.done)) ["dk", "hm", "hi"].forEach((n) => {
        if (q[n]) delete q[n][W7[j]];
      });
    });
  };
  const lng = (q, no) => {
    const F = q.days.filter((d) => !q.hard.includes(d) && d !== no);
    if (F.length) {
      delete q.al;
      q.long = [F.includes(6) ? 6 : F.includes(5) ? 5 : F[F.length - 1]];
    } else {
      q.al = 1;
      q.long = [no != null && q.days.includes(no) ? no : q.days[q.days.length - 1]];
    }
  };
  const TY = ["t", "f", "h"];
  const setR = (q, d, v) => {
    loose(q);
    if (v) {
      if (!q.days.includes(d)) q.days = [...q.days, d].sort((x, y) => x - y);
    } else {
      q.days = q.days.filter((x) => x !== d);
      q.hard = (q.hard || []).filter((x) => x !== d);
      cl(q, d);
    }
    if (!q.long || !q.long.length || !q.days.includes(q.long[0])) lng(q);
    q.n = q.days.length;
    q.hu = 1;
  };
  const PK = /* @__PURE__ */ new Set();
  const setH = (q, d, v, g) => {
    loose(q);
    if (q.al && !v) q.long = [];
    q.hard = q.hard || [];
    q.ht = q.ht || {};
    if (v) {
      if (!q.days.includes(d)) q.days = [...q.days, d].sort((x, y) => x - y);
      if (!q.hard.includes(d)) q.hard = [...q.hard, d].sort((x, y) => x - y);
      if (q.al || q.long && q.long[0] === d) lng(q, d);
      if (q.hm) delete q.hm[d];
      q.ht[d] = g || TY[q.hard.filter((x) => x !== d && q.ht[x]).length % 3];
    } else {
      q.hard = q.hard.filter((x) => x !== d);
      cl(q, d);
      if (!q.long || !q.long.length) lng(q);
      const z = q.hard.filter((x) => !q.long.includes(x)), i = T9.W9.i;
      if (z.length === 1 && q.ht[z[0]] !== "t" && !PK.has(i + "." + z[0]) && !day(on(), T9.ks7(on(), i)[W7.indexOf(z[0])]).R.some((x) => x.done)) {
        q.ht[z[0]] = "t";
        if (q.hm) delete q.hm[z[0]];
      }
    }
    q.n = q.days.length;
    q.hu = 1;
    if (q.hard.length && !q.rt) q.rt = 0.1;
  };
  const seven = (pr, i, on1, f, cls) => {
    const ks = T9.ks7(pr, i);
    return `<div class="s12 ${cls}">${ks.map((k, j) => {
      const d = W7[j], v = on1(d, k), no = k < TODAY || off(pr, k) || (Plan.d[k] || []).some((x) => x.done) || G.rcs().some((r) => r.d === k);
      return `<button class="${v ? "on" : ""}" ${no ? "disabled" : ""} aria-pressed="${!!v}" aria-label="${WD[d]}요일" ${a(f, d)}><span>${WD[d]}</span>${cls ? "" : `<small>${kd12(pr, k) || ""}</small>`}</button>`;
    }).join("")}</div>`;
  };
  const kd12 = (pr, k) => {
    const D = day(pr, k);
    return pr.p.nv ? D.R.reduce((t, z) => t + mnr(z), 0) : G.r1(D.R.reduce((t, z) => t + kvr(z), 0));
  };
  let TW7 = 0, AN7 = null;
  const evn = (i, w) => {
    for (let n = 0; n < 3; n++) {
      ev1(i, w, n);
      if (Math.round(K.wt(on(), i)) === Math.round(w)) return;
    }
    if (K.wt(on(), i) < w) hold(i, Math.round(w));
  }, ev1 = (i, w, n7) => {
    let pr = on();
    const ks = T9.ks7(pr, i), q0 = K.get(pr, i), px = q0.px || {};
    let mv = ks.filter((k) => k >= TODAY && !day(pr, k).rc).map((k) => [k, day(pr, k).R.find((x) => x.src === "p9" && !x.ev && !x.done && x.jm == null)]).filter((z) => z[1]);
    {
      const f = mv.filter((z) => px[T9.dw(z[0])] == null);
      if (f.length > 1 || f.length === mv.length) mv = f;
      if (!wide()) mv = fx4(pr, i, mv);
    }
    if (!mv.length) return;
    const ms7 = new Set(mv.map((z) => z[1])), fx = Math.min(K.wt(pr, i) - mv.reduce((t, z) => t + kvr(z[1]), 0), Math.round(ks.flatMap((k) => day(pr, k).R.filter((x) => !x.ev || (q0.ev || {})[T9.dw(k)])).filter((x) => !ms7.has(x)).reduce((t, x) => t + (kvr(x) || 0), 0))), r = Math.max(mv.length, Math.round(w) - fx), H = mv.filter((z) => hr(z[1].g) && !z[1].lg).map((z) => [z[0], z[1].g]), nE = mv.length - H.length, b0 = Math.floor(r / mv.length), hv = !wide() && nE && H.length && b0 > 12 ? 12 : 0, r2 = r - hv * H.length, b = hv ? Math.floor(r2 / nE) : b0, e = r2 - b * (hv ? nE : mv.length);
    let j7 = 0;
    const V = mv.map(([k]) => hv && H.some((h) => h[0] === k) ? [k, hv] : [k, b + (j7++ < e ? 1 : 0)]);
    const dn7 = ks.map((k) => [T9.dw(k), day(pr, k).R.find((x) => x.src === "p9" && x.done && !x.ev)]).filter((z) => z[1]);
    op(i, (q) => {
      pin(q);
      dn7.forEach(([d, x]) => {
        if (q.days.includes(d) && !(q.hard || []).includes(d)) q.dk[d] = kvr(x);
      });
      q.eq = 1;
      q.nl = (q.long || []).slice();
      V.forEach(([k, v]) => {
        const d = T9.dw(k);
        if (!H.some((h) => h[0] === k)) q.dk[d] = v;
      });
      q.km = fx + r;
    });
    quiet(() => H.forEach(([k, g]) => {
      const v = V.find((z) => z[0] === k)[1], x = day(on(), k).R.find((z) => z.src === "p9" && !z.ev);
      if (x && kvr(x) !== v) {
        TW7 = fx + r;
        try {
          one(k, g, v, 1);
        } finally {
          TW7 = 0;
        }
      }
    }));
    if (n7 < 2) {
      const dl = Math.round(w) - Math.round(K.wt(on(), i)), z = V.filter((z2) => !H.some((h) => h[0] === z2[0])).sort((p, q) => q[1] - p[1])[0];
      if (dl && Math.abs(dl) <= 3 && z && z[1] + dl >= 1) op(i, (q) => {
        pin(q);
        q.eq = 1;
        q.dk[T9.dw(z[0])] = z[1] + dl;
        q.km = Math.round(w);
      });
    }
  };
  // 직접 넣은 이지런과 롱런도 한 주를 함께 나눠 가지게 계획으로 들인다
  const abs7 = (i) => {
    const w9 = T9.W9.i, L = [];
    T9.ks7(on(), i).forEach((k) => {
      if (k < TODAY || off(on(), k)) return;
      (Plan.d[k] || []).slice().forEach((x) => {
        if (x.k === "run" && x.src !== "p9" && !x.done && !x.sk && !x.race && !x.rc && x.jm == null && (x.g === "e" || x.g === "l" || x.lg)) L.push([k, x.u, x.g === "l" || x.lg ? "l" : "e", Math.max(1, kvr(x)), day(on(), k).R.some((z) => z.src === "p9" && !z.ev)]);
      });
    });
    T9.W9.i = i;
    L.forEach(([k, u, g, v, two]) => {
      Plan.d[k] = Plan.d[k].filter((x) => x.u !== u);
      if (two) Plan.save();
      else one(k, g, v);
    });
    T9.W9.i = w9;
  };
  let JG7 = 0, AF = 0;
  const fx4 = (pr, i, L) => {
    const px = K.get(pr, i).px || {}, hd = pr.hd4 || {}, g = L.filter((z) => !hd[z[0]] && px[T9.dw(z[0])] == null);
    return wide() ? g : L;
  };
  const hd4 = (k, on7) => {
    if (Q || IN) return;
    const pr = on(), i = Math.floor((Date.parse(k) - Date.parse(T9.w0(pr)) + 36e5) / 6048e5);
    (pr.hd4 = pr.hd4 || {})[k] = 1;
  };
  const spr = (i, w, fx) => {
    if (wide()) return spr0(i, w);
    const pr = on(), ks = T9.ks7(pr, i), q0 = K.get(pr, i), D = Math.round(w - K.wt(pr, i));
    if (!D && !fx) return 0;
    const A7 = ks.filter((k) => k >= TODAY && !day(pr, k).rc && !off(pr, k)).map((k) => [k, day(pr, k).R.find((x) => x.src === "p9" && !x.ev && !x.done && x.jm == null)]).filter((z) => z[1]), mv = fx4(pr, i, A7);
    if (!mv.length) return A7.length ? 1 : spr0(i, w);
    if (D < 0) {
      const lo = Math.round(K.wt(pr, i) - mv.reduce((t, [k, x]) => t + Math.max(0, kvr(x) - (hr(x.g) && !x.lg ? 4 : 2)) + day(pr, k).R.filter((y) => y.ev && y.src === "p9" && !y.done).reduce((a2, y) => a2 + kvr(y), 0), 0));
      if (lo >= K.wt(pr, i)) return 1;
      if (w < lo) return spr(i, lo);
    }
    const rc = Math.round(ks.reduce((t, k) => t + (day(pr, k).rc ? G.rkm(k) || 0 : 0), 0)), evs = (k) => day(pr, k).R.filter((x) => x.ev && x.src === "p9" && !x.done), T_ = D + mv.reduce((t, [k, x]) => t + kvr(x) + evs(k).reduce((a2, y) => a2 + kvr(y), 0), 0), hy = (x) => hr(x.g) && !x.lg, p = { ...q0, km: Math.max(5, Math.round(w) - rc), ht: { ...q0.ht || {} } };
    ["fz", "dk", "mm", "hm", "hi", "ev", "o4", "nl", "lc"].forEach((n) => {
      delete p[n];
    });
    mv.forEach(([k, x]) => {
      if (hy(x)) p.ht[T9.dw(k)] = x.g;
    });
    const R2 = G.gen(p, i, p.km).R, rk = (x) => G.rk(p, x), I = mv.map(([k, x]) => {
      const d = T9.dw(k), y = R2.find((z) => z.d === d && !z.ev), e = R2.find((z) => z.d === d && z.ev);
      return { d, k, h: hy(x), lg: !!x.lg, y, v: y ? Math.max(1, rk(y)) : kvr(x), e: e ? rk(e) : 0, x };
    }), H = I.filter((z) => z.h && z.y && z.y.g === z.x.g), E = I.filter((z) => !H.includes(z));
    if (!E.length) return spr0(i, w);
    {
      const L = E.find((z) => z.lg), o2 = E.filter((z) => z !== L).map((z) => z.v);
      if (L && o2.length) L.v = Math.max(L.v, Math.max(...o2) + 1, Math.min(42, Math.round(Math.max(...o2) * 1.25)));
    }
    let rem = T_ - H.reduce((t, z) => t + z.v, 0);
    if (rem < E.length * 2) return spr0(i, w);
    E.forEach((z) => {
      z.v0 = z.v;
    });
    const s2 = E.reduce((t, z) => t + z.v, 0);
    E.forEach((z) => {
      z.v = Math.max(2, Math.round(z.v * rem / s2));
    });
    let r = rem - E.reduce((t, z) => t + z.v, 0);
    const O = E.slice().sort((a2, b) => b.lg - a2.lg || b.v - a2.v);
    for (let n = 0; r && n < 400; n++) {
      const z = r > 0 ? O[n % O.length] : E.slice().sort((a2, b) => b.v - a2.v || a2.lg - b.lg)[0];
      if (r < 0 && z.v <= 2) break;
      z.v += Math.sign(r);
      r -= Math.sign(r);
    }
    op(i, (q) => {
      pin(q);
      q.ev = {};
      I.forEach((z) => {
        if (z.h && H.includes(z)) {
          q.hm[z.d] = z.y.m;
          q.ht[z.d] = z.y.g;
          q.hi = { ...q.hi || {}, [z.d]: { g: z.y.g, m: z.y.m, i: z.y.i } };
        } else q.dk[z.d] = z.v;
      });
      q.km = Math.max(1, Math.round(w) - rc);
    });
    if (Math.round(K.wt(on(), i)) !== Math.round(w)) hold(i, Math.round(w));
    return 1;
  };
  const spr0 = (i, w) => {
    const pr = on(), ks = T9.ks7(pr, i), px = K.get(pr, i).px || {}, w0 = K.wt(pr, i);
    let D = Math.round(w - w0);
    const mv = ks.filter((k) => k >= TODAY && !day(pr, k).rc).map((k) => [k, day(pr, k).R.find((x) => x.src === "p9" && !x.ev && !x.done && x.jm == null)]).filter((z) => z[1]);
    if (wide()) {
      const f = mv.filter((z) => px[T9.dw(z[0])] == null);
      if (f.length) mv.splice(0, mv.length, ...f);
    } else {
      const f = fx4(pr, i, mv);
      if (!f.length && mv.length) return 1;
      mv.splice(0, mv.length, ...f);
    }
    if (!D) return 0;
    if (!mv.length) return D > 0 && i === T9.wkN(pr) ? tdy(i, D) : 0;
    const E7 = mv.filter((z) => !hr(z[1].g) || z[1].lg), V0 = mv;
    const J0 = {};
    V0.forEach((z) => {
      if (hr(z[1].g) && !z[1].lg) J0[z[0]] = z[1].i;
    });
    const V = V0.map((z) => [z[0], kvr(z[1]), z[1]]), hd = (z) => hr(z[2].g) && !z[2].lg, s = Math.sign(D);
    let g = 0;
    if (s > 0) {
      const U = V.filter((z) => !E7.length || !hd(z));
      while (D && g++ < 900) for (const z of U) {
        if (!D) break;
        z[1]++;
        D--;
      }
    } else while (D && g++ < 900) {
      const F = V.filter((z) => !hd(z) && z[1] > 2), b = (F.length ? F : V.filter((z) => hd(z) && z[1] > 4)).reduce((p, q) => !p || q[1] > p[1] ? q : p, null);
      if (!b) break;
      b[1]--;
      D++;
    }
    const H = V.filter((z) => hr(z[2].g) && !z[2].lg);
    op(i, (q) => {
      pin(q);
      V.forEach(([k, v, x]) => {
        if (!H.some((h) => h[0] === k)) q.dk[T9.dw(k)] = Math.round(v);
      });
      q.km = Math.round(w) - D;
    });
    JG7 = J0;
    try {
      quiet(() => H.forEach(([k, v, x]) => {
        if (kvr(x) !== Math.round(v)) one(k, x.g, Math.round(v), 1);
      }));
    } finally {
      JG7 = 0;
    }
    return 1;
  };
  const tdy = (i, D) => {
    const pr = on(), k = TODAY;
    if (off(pr, k) || day(pr, k).rc) return 0;
    const L = Plan.d[k] = Plan.d[k] || [], y = L.find((x) => x.k === "run" && x.a7 && !x.done), v = D + (y ? kvr(y) : 0), m = Math.max(5, Math.round(v * G.mid(pr.p, "e") / 60));
    if (y) {
      y.m = m;
      y.dk = v;
    } else L.push({ ...Plan.mk("run", P9.LID.e, m, "own"), g: "e", n: P9.NM.e, dk: v, a7: 1 });
    Plan.save();
    return 1;
  }, min7 = (i) => {
    const pr = on(), a7 = AF, mv = ((L) => {
      AF = 1;
      try {
        return fx4(pr, i, L);
      } finally {
        AF = a7;
      }
    })(T9.ks7(pr, i).filter((k) => k >= TODAY && !day(pr, k).rc).map((k) => [k, day(pr, k).R.find((x) => x.src === "p9" && !x.ev && !x.done && x.jm == null)]).filter((z) => z[1])).map((z) => z[1]);
    return Math.max(5, Math.round(K.wt(pr, i) - mv.reduce((t, x) => t + Math.max(0, kvr(x) - (hr(x.g) && !x.lg ? 4 : 2)), 0)));
  };
  /** 이 주에 적을 수 있는 가장 작은 km. 뛴 것과 남은 날 수를 본다 */
  const lo7 = (i) => {
    const ks = T9.ks7(on(), i);
    return NM7.on(ks[0]) ? Math.max(5, NM7.least(ks)) : Math.round(min7(i) + NM7.more(ks));
  };
  // 547: 일곱 날을 한 화면에 두고 줄마다 바로 고친다. 종류는 눌러서 고르고, 거리는 - 와 +. 지난 날에는 실제로 뛴 것
  let EK = null;
  const EB8 = () => {
    const pr = on(), i = T9.W9.i, nv = pr.p.nv, ks = T9.ks7(pr, i), c = T9.wkN(pr), of = pr.off && pr.off[1] > TODAY, eq2 = NM7.on(ks[0]) ? NM7.even(ks[0]) ? 1 : 0 : K.get(pr, i).eq ? 1 : 0, u = nv ? "분" : "km", sum = nv ? Math.round(ks.reduce((t, k) => t + (kd12(pr, k) || 0), 0) + NM7.more(ks)) : NM7.sum(ks), left = ks.filter((k) => k >= TODAY && !day(pr, k).rc && day(pr, k).R.some((z) => !z.done && z.jm == null)).length, KN = nv ? [["w", "러닝"], ["x", "휴식"]] : [..."eltfhr"].map((q) => [q, GN[q]]).concat([["x", "휴식"]]);
    const dt = `${+ks[0].slice(5, 7)}월 ${+ks[0].slice(8)}일~${+ks[6].slice(5, 7)}월 ${+ks[6].slice(8)}일`, n0 = wn(pr, i, ks), w9 = /주$/.test(n0);
    const row = (k, j) => {
      const D = day(pr, k), x = mn12(D), dn = D.R.length && D.R.every((z) => z.done), no = k < TODAY || off(pr, k) || D.rc || dn || nv && D.R.some((z) => z.done), v = kd12(pr, k), jm = x && x.jm != null && JM[x.jm], g = D.rc ? "r" : !x ? "x" : nv ? "w" : x.lg ? "l" : x.g || "e", n = D.rc ? "대회" : jm ? "정모" : !x ? "휴식" : nv ? "러닝" : GX(x, g) || T9.nm9(x), d = W7[j], ran = D.R.some((z) => z.done), rc = !ran && k <= TODAY ? RX8(k, []) : [], rkm = rc.reduce((t, z) => t + z.dk, 0), rt = rc.reduce((t, z) => t + z.did, 0), v9 = nv ? v : +NM7.sumDay(k).toFixed(1); // v9: 못 고치는 줄에 보이는 숫자. 합계와 같은 셈(566)
      const nk = !nv && ran && !v9 && G.seen(k).find((z) => z.nk);
      const dd = `<b class="${k === TODAY ? "td" : ""}">${WD[d]}<small>${+k.slice(8)}</small></b>`;
      if (no && rc.length && !D.rc) return `<li class="no" data-g="e">${dd}<span class="wkp">${ic("check", 18)}러닝</span><em>${nv ? `${rt}<small>분</small>` : `${+rkm.toFixed(1)}<small>km</small>`}</em></li>`;
      if (no || jm) return `<li class="no" data-g="${ran || D.rc || jm ? g : "x"}">${dd}<span class="wkp">${ran ? ic("check", 18) : ""}${ran ? T9.nm9(D.R.find((z) => z.done)) : D.rc || jm ? n : off(pr, k) && k >= TODAY ? "쉬는 중" : "지난 날"}</span><em>${v9 ? `${v9}<small>${u}</small>` : nk ? `${mnr(nk)}<small>분</small>` : ""}</em></li>`;
      const op8 = EK === k;
      return `<li class="${op8 ? "op" : ""} ${x ? "" : "wkr"}" data-g="${g}">${dd}<button class="wkk" aria-haspopup="true" aria-expanded="${op8}" aria-label="${WD[d]}요일 ${n}, 종류 바꾸기" ${a("ek8", k)}>${n}${ic("down", 16)}</button><span class="wkm"><button class="ib" aria-label="${WD[d]}요일 줄이기" ${x ? a("en8", k, -1) : "disabled"}>${ic("minus", 22)}</button><em>${x ? `${ran && !nv ? v9 : v}<small>${u}</small>` : rc.length ? nv ? `${rt}<small>분</small>` : `${+rkm.toFixed(1)}<small>km</small>` : "0"}</em><button class="ib" aria-label="${WD[d]}요일 늘리기" ${a("en8", k, 1)}>${ic("plus", 22)}</button></span>${op8 ? `<div class="wkq ${j > 3 ? "up" : ""} ${nv ? "n2" : ""}" role="menu">${KN.map(([q, t]) => `<button role="menuitemradio" aria-checked="${q === g}" class="${q === g ? "on" : ""}" data-g="${q}" ${a("eg8", k, q)}>${t}</button>`).join("")}</div>` : ""}</li>`;
    };
    return `<div class="h8"><button class="ib" aria-label="앞 주" ${i > c ? a("ew8", -1) : "disabled"}>${ic("back", 22)}</button><h2>${w9 ? n0 : dt}${w9 ? `<small>${dt}</small>` : ""}</h2><button class="ib" aria-label="다음 주" ${a("ew8", 1)}>${ic("right", 22)}</button><em><i>합계</i>${sum}<small>${u}</small></em></div>
${nv || !NM7.runs(ks[0]) ? "" : `<div class="dy7" role="group" aria-label="뛰는 날"><b>뛰는 날</b>${((z) => [2, 3, 4, 5, 6, 7].map((n) => `<button class="${n === z.on ? "on" : ""}" aria-pressed="${n === z.on}" aria-label="${n}일" ${n < z.min || n > z.max ? "disabled" : ""} ${a("dy7", n)}>${n}</button>`).join(""))(NM7.runs(ks[0]))}</div>`}${nv ? "" : `<div class="sg12 eq7"><button class="${eq2 ? "on" : ""}" aria-pressed="${!!eq2}" ${left ? a("eq7", 1) : "disabled"}>똑같이</button><button class="${eq2 ? "" : "on"}" aria-pressed="${!eq2}" ${left ? a("eq7", 0) : "disabled"}>롱런 길게</button></div>`}<ul class="ed8">${ks.map(row).join("")}</ul>${nv ? `<div class="g12h">달리기와 걷기</div><div class="st12"><button class="ib" aria-label="짧게" ${a("es12", -1)}>${ic("minus", 24)}</button><b>${K.stg(pr.p.run)}</b><button class="ib" aria-label="길게" ${a("es12", 1)}>${ic("plus", 24)}</button></div>` : ""}<div class="ef12"><button class="btn gh ${of ? "rs7" : ""}" ${of ? a("w7r") : a("k5rq")}>${of ? "훈련 재개" : "훈련 쉬기"}</button><button class="btn" ${a("close")}>완료</button></div>`;
  };
  const e8 = () => put1("#ed12", EB());
  A.ek8 = (k) => { EK = EK === k ? null : k; e8(); };
  A.eg8 = (k, g) => { EK = null; DK = k; if (g !== "x" || T9.ks7(on(), T9.W9.i).filter((z) => day(on(), z).R.length).length > 1 || !mn12(day(on(), k))) A.dk12(g); e8(); };
  A.en8 = (k, n) => { EK = null; DK = k; if (!mn12(day(on(), k))) { if (+n > 0) A.dk12(on().p.nv ? "w" : "e"); } else A.dn12(+n); e8(); };
  A.ew8 = (n) => { EK = null; A.wi9(Math.max(T9.wkN(on()), T9.W9.i + +n)); dy7o("w"); e8(); };
  document.addEventListener("click", (e) => { if (EK && !e.target.closest(".ed8 .wkq,.ed8 .wkk")) { EK = null; $1("#ed12") && setTimeout(() => EK || e8(), 0); } });
  const EB = () => {
    if (!wide()) return EB8();
    const pr = on(), i = T9.W9.i, nv = pr.p.nv, ks = T9.ks7(pr, i), of = pr.off && pr.off[1] > TODAY, eq2 = NM7.on(ks[0]) ? NM7.even(ks[0]) ? 1 : 0 : K.get(pr, i).eq ? 1 : 0;
    return `${nv || !NM7.runs(ks[0]) ? "" : `<div class="dy7" role="group" aria-label="뛰는 날"><b>뛰는 날</b>${((z) => [2, 3, 4, 5, 6, 7].map((n) => `<button class="${n === z.on ? "on" : ""}" aria-pressed="${n === z.on}" aria-label="${n}일" ${n < z.min || n > z.max ? "disabled" : ""} ${a("dy7", n)}>${n}</button>`).join(""))(NM7.runs(ks[0]))}</div>`}${nv ? "" : `<div class="sg12 eq7"><button class="${eq2 ? "on" : ""}" aria-pressed="${!!eq2}" ${a("eq7", 1)}>똑같이</button><button class="${eq2 ? "" : "on"}" aria-pressed="${!eq2}" ${a("eq7", 0)}>롱런 길게</button></div>`}<ul class="ed7">${ks.map((k, j) => {
      const d = W7[j], D = day(pr, k), x = mn12(D), g = D.rc ? "c" : !x ? "x" : hr(x.g) && !x.lg ? "h" : "e", no = k < TODAY || off(pr, k) || D.R.length && (nv ? D.R.some((z) => z.done) : D.R.every((z) => z.done)) || D.rc, v = kd12(pr, k);
      return `<li class="${no ? "no" : ""}" data-g="${g}"><b>${WD[d]}</b>${no ? `<span class="s7">${D.rc ? "대회" : D.R.some((z) => z.done) ? "완료" : off(pr, k) && k >= TODAY ? "쉬는 중" : "지난 날"}</span>` : `<span class="s7 ${nv ? "n2" : ""}">${[["x", "휴식"], ["e", nv ? "러닝" : "편하게"], ...nv ? [] : [["h", "빠르게"]]].map(([q, n]) => `<button class="${g === q ? "on" : ""}" data-g="${q}" aria-pressed="${g === q}" aria-label="${WD[d]}요일 ${n}" ${a("ed7", d, q)}>${n}</button>`).join("")}</span>`}<em>${v ? `${v}<small>${nv ? "분" : "km"}</small>` : ""}</em></li>`;
    }).join("")}</ul>${nv ? `<div class="g12h">달리기와 걷기</div><div class="st12"><button class="ib" aria-label="짧게" ${a("es12", -1)}>${ic("minus", 24)}</button><b>${K.stg(pr.p.run)}</b><button class="ib" aria-label="길게" ${a("es12", 1)}>${ic("plus", 24)}</button></div>` : ""}<div class="ef12"><button class="btn gh ${of ? "rs7" : ""}" ${of ? a("w7r") : a("k5rq")}>${of ? "훈련 재개" : "훈련 쉬기"}</button><button class="btn" ${a("close")}>닫기</button></div>`;
  };
  const put1 = (id, h) => {
    const e = $1(id);
    if (e) e.innerHTML = h;
  };
  T9.DK = () => DK;
  T9.r12 = () => {
    put1("#dy12", $1("#dy12") ? DB() : "");
    put1("#ed12", $1("#ed12") ? EB() : "");
  };
  A.ed12 = () => {
    dy7o("w");
    EK = null;
    sheet(`<div class="p s9 e12 ${wide() ? "" : "w8"}">${wide() ? `<h2 class="h2">${wn(on(), T9.W9.i, T9.ks7(on(), T9.W9.i))} 수정</h2>` : ""}<div id="ed12">${EB()}</div></div>`);
  };
  const wtk = () => K.wt(on(), T9.W9.i);
  A.eq7 = (v) => {
    const i = T9.W9.i, w = wtk();
    v = +v;
    if (v === (K.get(on(), i).eq ? 1 : 0)) return;
    if (v) evn(i, w);
    else {
      op(i, (q) => {
        q.eq = 0;
        q.px = {};
        delete q.nl;
        delete q.fz;
        delete q.dk;
        q.hm = {};
        if (!q.long || !q.long.length || q.al) lng(q);
        if (!wide() && q.kp && q.kp[q.long[0]] === "e") delete q.kp[q.long[0]];
      });
      quiet(() => {
        W7V(w);
        hold(i, w);
        if (!wide()) spr(i, w, 1);
      });
      re();
    }
    put1("#ed12", EB());
  };
  A.ed7 = (d, g) => {
    d = +d;
    const pr = on(), i = T9.W9.i, ks = T9.ks7(pr, i), k = ks[W7.indexOf(d)], D = day(pr, k), x = mn12(D), g0 = !x ? "x" : hr(x.g) && !x.lg ? "h" : "e";
    if (g === g0) return;
    if (pr.p.nv) return A.er12(d);
    if (g === "x" && ks.filter((z) => day(pr, z).R.length).length < 2) return;
    const wk7 = ks[0], w1 = wtk(), w = AN7 && AN7.k === wk7 && AN7.p === pr && Math.abs(AN7.v - w1) < 0.01 ? AN7.w : w1, q0 = K.get(pr, i), long = !q0.eq;
    op(i, (q) => {
      if (q.px) delete q.px[d];
      if (g === "x") setR(q, d, false);
      else if (g === "h") setH(q, d, true);
      else if (g0 === "h") setH(q, d, false);
      else setR(q, d, true);
      if (!long) q.nl = (q.long || []).slice();
    });
    if (long) quiet(() => {
      for (let n = 0; n < 3 && Math.round(wtk()) !== Math.round(w); n++) if (!spr(i, w)) break;
      if (Math.round(wtk()) !== Math.round(w)) hold(i, Math.round(w));
    });
    else evn(i, w);
    re();
    AN7 = { k: wk7, p: on(), w, v: wtk() };
    put1("#ed12", EB());
  };
  A.er12 = (d) => {
    d = +d;
    const pr = on(), i = T9.W9.i, ks = T9.ks7(pr, i), k = ks[W7.indexOf(d)], v = day(pr, k).R.length;
    if (pr.p.nv) opn(i, d, !v);
    else {
      if (v && ks.filter((z) => day(pr, z).R.length).length < 2) return;
      op(i, (q) => setR(q, d, !v), 1);
    }
    put1("#ed12", EB());
  };
  A.eh12 = (d) => {
    d = +d;
    const pr = on(), i = T9.W9.i, k = T9.ks7(pr, i)[W7.indexOf(d)], v = day(pr, k).R.some((x) => hr(x.g) && !x.lg);
    op(i, (q) => setH(q, d, !v), 1);
    put1("#ed12", EB());
  };
  /** 입문의 뛰는 날 하나를 넣거나 뺀다. 누른 날만 바뀌고 그 주의 다른 날과 다음 주들은 그대로(571). km 계획, PC와 같다 */
  const opn = (i, d, add) => {
    const pr = on(), ks = T9.ks7(pr, i), k0 = ks[W7.indexOf(d)], run = (k) => (Plan.d[k] || []).filter((x) => x.k === "run"), p9 = (k) => run(k).find((x) => x.src === "p9" && !x.done), F = ks.filter((k) => k >= TODAY && k !== k0 && !off(pr, k) && !NM7.race(k)), B = F.map(p9), x0 = p9(k0);
    const D0 = K.nvD(pr, i);
    add ? D0.add(d) : D0.delete(d);
    if (!D0.size) return;
    if (!add && x0) Plan.d[k0] = Plan.d[k0].filter((x) => x !== x0); // 분을 고친 날도 뺀다
    op(i, (q) => {
      q.days = [...D0].sort((x, y) => x - y);
      q.long = [q.days[q.days.length - 1]];
      q.n = q.days.length;
      q.km = (q.mn || 20) * q.days.length;
    });
    const p = on(), C = F.filter((k, j) => (p9(k) || {}).m !== (B[j] || {}).m);
    C.forEach((k) => {
      const x = p9(k), y = B[F.indexOf(k)];
      Plan.d[k] = [...y ? [y] : [], ...(Plan.d[k] || []).filter((z) => z !== x)];
      if (y) y.hd = 1;
    });
    if (p.wk0) p.wk0[i] = { ...JSON.parse(JSON.stringify(p.wk[i])), ...p.run0 ? { run: p.run0 } : {} }; // 쉬는 동안 고친 것은 재개해도 그대로
    if (C.length || p.wk0) {
      T9.redo();
      re();
    }
  };
  A.es12 = (n) => {
    const pr = on(), L = [1.5, 1, 2, 3, 5, 10, 15, 20, 30], j = L.indexOf(pr.p.run || 1.5), v = L[Math.max(0, Math.min(L.length - 1, j + +n))];
    if (v === (pr.p.run || 1.5)) return;
    const s = T9.snap();
    pr.p.run = v;
    if (v >= 30 && (pr.p.mn || 20) < 30) {
      pr.p.mn = 30;
      pr.p.km = 30 * pr.p.days.length;
    }
    for (const z in pr.wk || {}) if (+z >= T9.wkN(pr)) {
      pr.wk[z].run = v;
      if (pr.wk[z].mn != null) pr.wk[z].mn = pr.p.mn;
    }
    G.blk(pr, T9.wkN(pr));
    T9.fill9(pr);
    T9.redo();
    re();
    put1("#ed12", EB());
  };
  let DK = null;
  const mn12 = (D) => D.R.find((z) => z.src === "p9" && !z.ev) || D.R.find((z) => !z.ev) || D.R[0];
  const DB = () => {
    const pr = on(), k = DK, D = day(pr, k), nv = pr.p.nv, x = mn12(D), g = !x ? "x" : x.lg ? "l" : x.g, v = x ? nv ? x.m : kvr(x) : 0, ev = D.R.filter((z) => z !== x), x9 = x && x.done, of = !x && off(pr, k), /* 쉬는 중인 빈 날에는 훈련을 넣지 못한다(571) */ T = nv ? [["w", "달리기와 걷기", ""], ["x", "휴식", ""]] : [..."eltfhr"].map((q) => [q, GN[q], GS[q]]).concat([["x", "휴식", ""], ["c", "대회 추가", ""]]);
    return `${wide() ? "" : wd7(pr, k)}<div class="dv12 ${x ? "" : "no"}"><button class="ib" aria-label="줄이기" ${x ? a("dn12", -1) : "disabled"}>${ic("minus", 24)}</button><span><b>${x ? v : 0}</b><small>${nv ? "분" : "km"}</small></span><button class="ib" aria-label="늘리기" ${x ? a("dn12", 1) : "disabled"}>${ic("plus", 24)}</button></div>
<div class="dt12 ${nv ? "n2" : ""}">${T.map(([q, n, s]) => `<button class="${g === q ? "on" : ""}" data-g="${q}" aria-pressed="${g === q}" ${q === "c" ? a("dc12") : of && q !== "x" ? "disabled" : a("dk12", q)}><b>${n}</b>${s ? `<small>${s}</small>` : ""}</button>`).join("")}</div>${x && !x9 && !ev.length && !D.S.length ? p35(x, pr.p.dist, 1) : ""}
<ul class="dx12">${ev.map((z) => z.done ? `<li class="dn7l"><b>${ic("check", 18)}${T9.nm9(z)}</b><span>${nv ? mnr(z) + "분" : kvr(z) + "km"}</span></li>` : `<li><b>${T9.nm9(z)}</b>${z.ev ? `<button class="ib" aria-label="줄이기" ${a("de12", -1)}>${ic("minus", 20)}</button>` : `<button class="ib" aria-label="줄이기" ${a("do12", z.u, -1)}>${ic("minus", 20)}</button>`}<span>${nv ? z.m + "분" : kvr(z) + "km"}</span>${z.ev ? `<button class="ib" aria-label="늘리기" ${a("de12", 1)}>${ic("plus", 20)}</button><button class="ib" aria-label="러닝 빼기" ${a("de12", 0)}>${ic("x", 20)}</button>` : `<button class="ib" aria-label="늘리기" ${a("do12", z.u, 1)}>${ic("plus", 20)}</button><button class="ib" aria-label="${T9.nm9(z)} 빼기" ${a("dr12", z.u)}>${ic("x", 20)}</button>`}</li>`).join("")}${D.S.map((z) => z.done ? `<li class="dn7l"><b>${ic("check", 18)}${T9.nm9(z)}</b><span>${z.m}분</span></li>` : `<li><b><button ${a("dv12", z.u)}>${T9.nm9(z)}</button></b><button class="ib" aria-label="헬스 줄이기" ${a("dz12", z.u, -5)}>${ic("minus", 20)}</button><span>${z.m}분</span><button class="ib" aria-label="헬스 늘리기" ${a("dz12", z.u, 5)}>${ic("plus", 20)}</button><button class="ib" aria-label="${T9.nm9(z)} 빼기" ${a("dr12", z.u)}>${ic("x", 20)}</button></li>`).join("")}</ul>
<div class="ea12"><button ${x ? a("dv12", x.u) : "disabled"}>훈련 보기</button>${nv || !wide() ? "" : `<button ${x && !ev.length ? a("de12", 5) : "disabled"}>러닝 추가</button>`}<button ${D.S.length ? "disabled" : a("ds12")}>헬스 추가</button></div>${`<button class="btn" ${a("close")}>${wide() ? "닫기" : ok7(k)}</button>`}`;
  };
  // 그 날에 든 것. 창을 연 때와 견주어 무엇이 바뀌었는지 안다
  const sg7 = (k) => ((D) => JSON.stringify([D.R.map((x) => [x.lg ? "l" : x.g, x.m, kvr(x)]), D.S.map((x) => [x.id, x.m])]))(day(on(), k)), ok7 = (k) => {
    const b = DY && DY.w && DY.w[k], n = sg7(k);
    return b == null || b === n ? "완료" : JSON.parse(b).flat().length ? "이대로 변경" : "이대로 추가";
  };
  const wd7 = (pr, k) => `<div class="wd12" role="group" aria-label="요일">${T9.ks7(pr, T9.W9.i).map((q) => {
    const D = day(pr, q), v = D.R.reduce((s, x) => s + (pr.p.nv ? mnr(x) : kvr(x)), 0), no = q !== k && (q < TODAY || D.rc || D.L.length && D.L.every((x) => x.done) || off(pr, q) || D.L[0] && D.L[0].jm != null);
    return `<button class="${q === k ? "on" : ""}" aria-pressed="${q === k}" ${no ? "disabled" : a("wd12", q)}><small>${WD[T9.dw(q)]}</small><b>${+q.slice(8)}</b><span>${D.rc ? "대회" : v ? v + (pr.p.nv ? "분" : "km") : D.S.length ? "헬스" : q >= TODAY && off(pr, q) ? "쉬는 중" : "휴식"}</span></button>`;
  }).join("")}</div>`;
  A.wd12 = (k) => {
    if (k === DK) return;
    DK = k;
    if (DY) DY.k = k;
    const h = $1("#layer .sh .h2");
    if (h) h.textContent = `${+k.slice(8)}일 ${WD[T9.dw(k)]}요일`;
    put1("#dy12", DB());
  };
  A.de12 = (n) => {
    n = +n;
    const pr = on(), i = T9.W9.i, d = T9.dw(DK), e = day(pr, DK).R.find((z) => z.ev), v = e ? kvr(e) : 0, w = n === 0 ? 0 : n === 5 && !e ? 5 : Math.max(1, Math.min(40, v + n));
    op(i, (q) => {
      pin(q);
      q.ev = { ...q.ev || {} };
      if (w) q.ev[d] = w;
      else delete q.ev[d];
      q.km += w - v;
    });
    put1("#dy12", DB());
  };
  A.d12 = (k) => {
    const pr = on(), D = day(pr, k), x = D.R[0] || D.S[0];
    if (D.rc) return go("race", { i: D.rc.i });
    if (x && x.jm != null && !x.done) return go("jm", { i: x.jm });
    if (k < TODAY || x && D.L.every((z) => z.done)) return DAY6(k);
    DK = k;
    dy7o(k);
    sheet(`<div class="p s9 e12 y12"><h2 class="h2">${+k.slice(8)}일 ${WD[T9.dw(k)]}요일</h2><div id="dy12">${DB()}</div></div>`);
  };
  const pin = (q) => {
    const f = q.fz || { m: {}, h: {} };
    q.dk = { ...q.dk || {} };
    q.hm = { ...q.hm || {} };
    q.ht = { ...q.ht || {} };
    for (const d in f.m) if (q.days.includes(+d) && q.dk[d] == null) q.dk[d] = f.m[d];
    for (const d in f.h) if (q.days.includes(+d) && q.hm[d] == null) {
      q.hm[d] = f.h[d].m;
      q.ht[d] = f.h[d].g;
      if (f.h[d].i != null) q.hi = { ...q.hi || {}, [d]: f.h[d] };
    }
    delete q.fz;
  };
  const one = (k, g, v, ev7) => {
    if (!ev7 && !IN && !Q && !wide()) hd4(k);
    if (!ev7 && !IN) {
      const p = on(), q = K.get(p, T9.W9.i);
      if (q.eq && !Q) {
        q.px = { ...q.px || {} };
        if (g === "x") delete q.px[T9.dw(k)];
        else q.px[T9.dw(k)] = 1;
        K.put(p, T9.W9.i, q);
      }
    }
    const pr = on(), i = T9.W9.i, d = T9.dw(k), D = day(pr, k), x = D.R.find((z) => z.src === "p9" && !z.ev), v0 = x ? kvr(x) : 0, ev = { ...(WK7.get(pr, i) || {}).ev || {} };
    let t = K.wt(pr, i) - v0 + (g === "x" ? -D.R.filter((z) => z.ev).reduce((t2, z) => t2 + kvr(z), 0) : v);
    if (ev7 && TW7) t = TW7;
    const i7 = JG7 && JG7[k] != null ? JG7[k] : null, kj = i7 != null && x && x.g === g && v > v0;
    const go1 = (m) => op(i, (q) => {
      pin(q);
      q.ev = { ...ev };
      q.hard = q.hard || [];
      const L = q.long && q.long[0] === d && !q.al, k0 = (q.kp || {})[d], kq = k0 && x && (x.lg ? "l" : x.g) === g;
      if (g === "x") {
        q.days = q.days.filter((z) => z !== d);
        q.hard = q.hard.filter((z) => z !== d);
        cl(q, d);
        delete q.ev[d];
        if (L || q.al) lng(q);
      } else {
        if (!q.days.includes(d)) q.days = [...q.days, d].sort((a2, b) => a2 - b);
        cl(q, d);
        if (kq) q.kp[d] = k0;
        if (ev[d]) q.ev[d] = ev[d];
        if (hr(g)) {
          if (!q.hard.includes(d)) q.hard = [...q.hard, d].sort((a2, b) => a2 - b);
          q.ht[d] = g;
          q.hm[d] = m;
          if (kj) q.hi = { ...q.hi || {}, [d]: { g, m, i: i7 } };
          if (!q.rt) q.rt = 0.1;
          if (L || q.al) lng(q, d);
        } else {
          q.hard = q.hard.filter((z) => z !== d);
          q.dk[d] = v;
          if (g === "l") {
            if (!(kq && k0 === "l" && !L)) {
              q.long = [d];
              delete q.al;
            }
          } else if ((L || q.al) && !(kq && k0 === "e" && !q.days.some((z) => z !== d && !q.hard.includes(z)))) lng(q, q.days.length > 1 ? d : null);
          // 다른 날이 모두 빠른 날이면 이 날이 이지런으로 남는다
          if (!wide() && g === "e" && q.al) {
            delete q.al;
            q.long = [d];
            q.kp = { ...q.kp || {}, [d]: "e" };
          }
        }
      }
      q.n = q.days.length;
      q.hu = 1;
      q.km = Math.max(1, t);
    });
    if (hr(g)) {
      PK.add(i + "." + d);
      let m = x && hr(x.g) && !x.lg && v0 ? Math.max(5, Math.round(x.m * v / v0)) : Math.max(5, Math.round(v * G.mid(pr.p, "e") / 60 * 0.92));
      for (let n = 0; n < 5; n++) {
        go1(m);
        const w = kvr(day(on(), k).R.find((z2) => z2.src === "p9" && !z2.ev) || {});
        if (w === v || !w) break;
        const z = Math.max(5, Math.round(m * v / w));
        m = z === m ? m + (w < v ? 1 : -1) : z;
      }
    } else go1();
  };
  // 한 주 거리는 그대로 두고 요일에 다시 나눈다
  const bal = (i, w) => {
    quiet(() => K.get(on(), i).eq ? evn(i, w) : spr(i, w, 1));
    if (Math.round(K.wt(on(), i)) !== Math.round(w)) hold(i, Math.round(w));
  };
  A.bal12 = (w) => {
    bal(T9.W9.i, +w);
    T9.redo();
    re();
  };
  A.dk12 = (g) => {
    const pr = on(), i = T9.W9.i, d = T9.dw(DK), D = day(pr, DK), x = mn12(D);
    if (!x && g === "x" || x && (x.lg ? "l" : x.g) === g) return;
    if (x && x.src !== "p9" && !pr.p.nv) {
      const v = Math.max(1, kvr(x));
      if (g === "x") D.R.filter((z) => !z.ev && !z.done).forEach((z) => rm12(z.u));
      else {
        rm12(x.u);
        one(DK, g, v);
      }
      T9.redo();
      re();
      return put1("#dy12", DB());
    }
    if (g === "x") D.R.filter((z) => z.src !== "p9" && !z.done && z.jm == null).forEach((z) => rm12(z.u));
    if (pr.p.nv) opn(i, d, g !== "x");
    else {
      if (g === "x" && T9.ks7(pr, i).filter((z) => day(pr, z).R.length).length < 2) return;
      const v = x ? Math.max(1, kvr(x)) : 5, w = K.wt(pr, i);
      one(DK, g, v);
      // 길게 뛰던 날을 빠른 날로 바꾸면 빠른 날에 맞는 거리로 줄이고, 남는 거리는 다른 날이 나눈다
      if (!wide() && hr(g) && v > 12) bal(i, w);
    }
    put1("#dy12", DB());
  };
  A.dn12 = (n) => {
    const pr = on(), x = mn12(day(pr, DK));
    if (!x) return;
    if (x.src !== "p9" && !pr.p.nv) return A.do12(x.u, n);
    if (pr.p.nv) {
      x.m = Math.max(10, Math.min(120, x.m + 5 * n));
      x.hd = 1;
      Plan.save();
      T9.redo();
      re();
      return put1("#dy12", DB());
    }
    const v = kvr(x), w = Math.max(1, Math.min(wide() ? 70 : 300, v + +n));
    if (w !== v) one(DK, x.lg ? "l" : x.g || "e", w);
    put1("#dy12", DB());
  };
  const rm12 = (u) => {
    const L = Plan.d[DK] || [], j = L.findIndex((x) => x.u === u);
    if (j >= 0) {
      L.splice(j, 1);
      Plan.save();
    }
    return j >= 0;
  };
  A.do12 = (u, n) => {
    const g = () => (T9.F9(u) || [])[2];
    let x = g();
    if (!x) return;
    const v = kvr(x), w = Math.max(1, v + +n), p = x.m / Math.max(1, v);
    if (w === v) return;
    quiet(() => {
      for (let t = 0, m = Math.max(10, Math.round(p * w)); t < 6; t++) {
        A.min9(u, m);
        const y = g(), k = y ? kvr(y) : w;
        if (k === w) break;
        m += k < w ? 2 : -2;
      }
    });
    re();
    put1("#dy12", DB());
  };
  A.dz12 = (u, n) => {
    const x = (T9.F9(u) || [])[2];
    if (!x) return;
    const m = Math.max(10, Math.min(60, x.m + +n));
    if (m !== x.m) quiet(() => A.min9(u, m));
    re();
    put1("#dy12", DB());
  };
  A.dc12 = () => {
    const k = DK;
    closeSheet();
    dy7f();
    A.r7o(k);
  };
  A.dr12 = (u) => {
    if (!rm12(u)) return;
    T9.redo();
    re();
    put1("#dy12", DB());
  };
  A.dv12 = (u) => {
    const x = (T9.F9(u) || [])[2];
    if (wide() || !x || x.k !== "run" || !window.CO5) {
      closeSheet();
      return A.o9(u);
    }
    VB = 1;
    sheet(`<div class="p s9 e12 y12 vw7"><h2 class="h2">${esc(x.lg ? "롱런" : GX(x, x.g) || T9.nm9(x))} ${x.m}분</h2><div class="g7k ${/[elw]/.test(x.g) || x.lg ? "t" : ""}">${CO5(x)}</div></div>`);
  };
  let DY = null, VB = 0, RQ = 0;
  const j7 = () => JSON.stringify([Plan.d, S.p9], (k, v) => k === "g5" ? undefined : v), dy7o = (k) => {
    VB = 0;
    if (DY && DY.k === k && $1("#layer .sh")) return;
    DY = { k, i: T9.W9.i, s: T9.snap(), j: j7() };
    if (k !== "w" && !wide()) DY.w = Object.fromEntries(T9.ks7(on(), T9.W9.i).map((q) => [q, sg7(q)]));
  };
  const dy7f = () => {
    const d = DY;
    DY = null;
    if (!d || d.j === j7()) return;
    const k = d.k;
    if (k === "w") return save9(`${wn(on(), d.i, T9.ks7(on(), d.i))}${d.i === T9.wkN(on()) ? "를" : " 훈련을"} 변경했어요`, d.s);
    const C = d.w ? Object.keys(d.w).filter((q) => d.w[q] !== sg7(q)) : [];
    if (C.length > 1) return save9(`${C.length > 3 ? "한 주" : C.map((q) => +q.slice(8) + "일").join(", ")} 훈련을 변경했어요`, d.s);
    const q = C[0] || k, D = day(on(), q), b = C[0] ? JSON.parse(d.w[q]) : [[], []];
    if (C[0] && (D.R.length || D.S.length) && !b.flat().length) return save9(`${+q.slice(8)}일 훈련을 추가했어요`, d.s);
    save9(D.R.length || D.rc || D.S.length && !b[0].length ? `${+q.slice(8)}일 훈련을 변경했어요` : `${WD[T9.dw(q)]}요일을 휴식일로 바꿨어요`, d.s);
  };
  {
    const o2 = A.close;
    A.close = (...q) => {
      if (wide()) return o2(...q);
      if (VB && $1(".vw7") && DK) {
        VB = 0;
        return A.d12(DK);
      }
      if (RQ && $1(".sh .pk5s")) {
        RQ = 0;
        return A.ed12();
      }
      const m = $1("#dy12,#ed12"), r = o2(...q);
      RQ = 0;
      if (m) dy7f();
      else DY = null;
      return r;
    };
  }
  {
    const o2 = A.k5rq;
    A.k5rq = (...q) => {
      if (!wide() && $1("#ed12")) RQ = 1;
      return o2(...q);
    };
  }
  {
    const o2 = A.w7r;
    A.w7r = (...q) => {
      // 쉬는 동안 적은 한 주 거리는 재개한 뒤 그 숫자로 다시 적는다(571)
      const p = on(), K0 = p && p.wk0 && p.ks0 ? Object.keys(p.ks0).filter((i) => (p.wk[i] || {}).ks).map((i) => [+i, p.wk[i].ks]) : [], s = K0.length ? T9.snap() : 0;
      const r = NM7.resume(() => o2(...q));
      if (p) delete p.ks0;
      if (K0.length) {
        const i0 = T9.W9.i;
        K0.forEach(([i, v]) => {
          T9.W9.i = i;
          KM7(v);
        });
        T9.W9.i = i0;
        T9.redo();
        re();
        T9.say9("오늘부터 재개했어요", T9.undo(s));
      }
      if (!wide()) {
        DY = null;
        if ($1("#ed12")) {
          put1("#ed12", EB());
          dy7o("w");
        }
      }
      return r;
    };
  }
  A.ds12 = () => {
    const x = { ...Plan.mk("str", R9.sid(R9.ST.find((e) => e.id === "a1"), 20) || hrun(20).id, 20), src: "own", nn: "전신 기본", n: "전신 기본" };
    (Plan.d[DK] = Plan.d[DK] || []).push(x);
    Plan.save();
    T9.redo();
    re();
    put1("#dy12", DB());
  };
  const md12 = (k) => {
    const pr = on();
    if (wide() || !pr || !pr.lv || pr.df || pr.nr && !pr.p.nv || k < TODAY) return false;
    const i = Math.floor((Date.parse(k) - Date.parse(T9.w0(pr)) + 36e5) / 6048e5);
    if (i < 0) return false;
    if (i >= pr.W.length - 1) G.blk(pr, pr.W.length, i + 6);
    T9.W9.id = pr.id;
    T9.W9.i = i;
    if (!K.pl(pr, i) && pr.off && off(pr, k)) return false;
    fill(pr, i);
    inh(pr);
    T9.fill9(pr);
    re();
    A.d12(k);
    return true;
  };
  {
    const o2 = A.min9;
    A.min9 = (u, m) => {
      const f = T9.F9(u), x = f && f[2], pr = on();
      if (!wide() && x && x.src === "p9" && pr && pr.lv && !pr.p.nv) hd4(f[0]);
      if (wide() || !x || !x.ev || x.src !== "p9" || !pr || pr.p.nv) return o2(u, m);
      const k = f[0], i = Math.floor((Date.parse(k) - Date.parse(T9.w0(pr)) + 36e5) / 6048e5), d = T9.dw(k), v = kvr(x), n = (+m > x.m ? 1 : -1) * Math.max(1, Math.round(Math.abs(m - x.m) * v / x.m)), w = Math.max(1, Math.min(40, v + n)), i0 = T9.W9.i;
      T9.W9.i = i;
      op(i, (q) => {
        pin(q);
        q.ev = { ...q.ev || {}, [d]: w };
        q.km += w - v;
      });
      T9.W9.i = i0;
      const y = day(on(), k).R.find((z) => z.ev);
      if (y && $1("#hubx")) A.gsw9(y.u);
    };
  }
  let RC = null;
  let M13 = ["", 0], D13 = {};
  window.LM13 = (f, n, z) => {
    const e = (v, a2, b) => n < 0 ? v <= a2 : v >= b;
    if (f === "rmn9") return e(TS.m, 5, 360);
    if (f === "smn9") return e(Math.max(5, Math.min(60, P9.r5(XS.m || 20))), 5, 60);
    if (f === "rcs12") {
      if (!RC) return 0;
      const L = [1.5, 1, 2, 3, 5, 10, 15, 20, 30];
      return e(L.indexOf(RC.run || 1.5), 0, 8);
    }
    if (f === "rct12") {
      if (!RC) return 0;
      const L = G.RGL[RC.d];
      return RC.m ? n < 0 || !RC.g ? (RC.g || RC.t) <= L[0] : stp(RC.g, 1) >= RC.t : e(RC.t, L[0], L[1]);
    }
    if (f === "n6") {
      const q = document.getElementById(z);
      return q && e(+q.value || 0, +q.min || 5, +q.max || 900);
    }
    if (f === "njk") return e(NJ.G[z].km, 1, 50);
    if (f === "njc") return e(NJ.G[z].pc, 210, 720);
    if (f === "njp") return e(NJ.mx, 2, 100);
    if (f === "lvm" || f === "w7n") {
      const o2 = G.E5, p = o2 && o2.p;
      if (!p || p.nv) return 0;
      const i = Math.max(0, o2.i || 0), k0 = JSON.stringify(p), K0 = [f, n, o2.d, o2.i, TODAY, k0].join();
      if (D13[K0] != null) return D13[K0];
      const h0 = { ...o2 }, sg = () => JSON.stringify(G.gen(G.E5.p, i).R.map((z2) => [z2.d, z2.g, z2.m, z2.k])), a0 = sg(), en = G.en, tt = window.toast;
      if (Object.keys(D13).length > 40) D13 = {};
      let r = 0;
      G.en = () => {
      };
      window.toast = () => {
      };
      try {
        A[f](String(n));
        r = sg() === a0 ? 1 : 0;
      } catch {
      } finally {
        G.en = en;
        window.toast = tt;
        for (const k in p) delete p[k];
        Object.assign(p, JSON.parse(k0));
        for (const k in o2) if (!(k in h0)) delete o2[k];
        Object.assign(o2, h0);
      }
      return D13[K0] = r;
    }
    const pr = on();
    if (!pr) return 0;
    if (f === "dn12") {
      const x = DK && mn12(day(pr, DK));
      if (!x) return 0;
      return pr.p.nv ? e(x.m, 10, 120) : e(kvr(x), hr(x.g) && !x.lg && x.src === "p9" ? 4 : 2, x.src === "p9" ? wide() ? 70 : 300 : 1e9);
    }
    if (f === "w7x") {
      const i = T9.W9.i;
      if (pr.p.nv) return e((K.get(pr, i) || {}).mn || pr.p.mn || 20, 10, 120);
      const t = Math.round(K.wt(pr, i));
      if (NM7.on(T9.ks7(pr, i)[0])) return n < 0 && t + NM7.more(T9.ks7(pr, i)) <= lo7(i);
      if (n > 0) return t >= 400 || T9.ks7(pr, i).every((q) => q < TODAY || off(pr, q));
      const k = [pr.id, i, t, TODAY, JSON.stringify(T9.ks7(pr, i).map((q) => (Plan.d[q] || []).map((x) => [x.u, x.m, x.done ? 1 : 0, x.g])))].join();
      if (M13[0] !== k) M13 = [k, min7(i)];
      return t <= M13[1];
    }
    return 0;
  };
  const SP = { 5: 10, 10: 30, 21: 60, 42: 300 }, eq = (d, v, n) => {
    const t = P9.tm(P9.DM[n], P9.v0(P9.DM[d], v)), L = G.RGL[n], s = SP[n];
    return Math.max(L[0], Math.min(L[1], Math.round(t / s) * s));
  };
  const stp = (v, n) => ((s) => n > 0 ? Math.floor(v / s) * s + s : Math.ceil(v / s) * s - s)(SP[RC.d]);
  // 자주 쓰는 시간. 지금 기록은 다섯, 목표는 지금보다 빠른 것 가운데 가까운 넷과 「없음」
  const QN = { 5: [20, 25, 30, 35, 40], 10: [40, 50, 60, 70, 80], 21: [90, 105, 120, 135, 150], 42: [180, 210, 240, 270, 300] }, QG = { 5: [14, 15, 16, 17, 18, 19, 20, 22, 23, 25, 27, 28, 30, 33, 35, 40, 45], 10: [30, 33, 35, 37, 38, 40, 42, 45, 48, 50, 53, 55, 57, 60, 65, 70, 75, 80, 90], 21: [60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 130, 140, 150, 165, 180, 195], 42: [130, 140, 150, 160, 170, 180, 195, 210, 225, 240, 255, 270, 285, 300, 330, 360, 390] };
  const qk = () => {
    const nv = RC.nv, L = nv ? [1, 3, 5, 10, 30] : RC.m ? QG[RC.d].filter((m) => m * 60 < RC.t).slice(-4) : QN[RC.d], v = nv ? (RC.run || 1.5) === 1.5 ? 1 : RC.run : (RC.m ? RC.g : RC.t) / 60;
    const h = (m) => !nv && RC.d > 10 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : m + "분", l = (m) => nv ? `달리기 ${m}분` : m < 60 ? m + "분" : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
    return `<div class="qk12">${L.map((m) => `<button class="${v === m ? "on" : ""}" aria-pressed="${v === m}" aria-label="${l(m)}" ${a("rcq12", nv ? m : m * 60)}>${h(m)}</button>`).join("")}${RC.m && !nv ? `<button class="${RC.g ? "" : "on"}" aria-pressed="${!RC.g}" aria-label="목표 없음" ${a("rcg12")}>없음</button>` : ""}</div>`;
  };
  A.rcq12 = (v) => {
    v = +v;
    RC.bk = 0;
    if (RC.nv) RC.run = v;
    else if (RC.m) RC.g = v;
    else {
      RC.t = v;
      if (RC.g && RC.g >= RC.t) RC.g = 0;
    }
    rs();
  };
  const paces = () => {
    const nb = RC.nv && !wide(), v = nb ? P9.v0(P9.DM[10], 3600) : P9.v0(P9.DM[RC.d], RC.t), g = !nb && RC.g ? P9.v0(P9.DM[RC.d], RC.g) : v;
    return [["e", "이지런", v], ["l", "롱런", v], ["t", "템포런", g], ["f", "인터벌", g], ["r", "레이스페이스", g]].map(([k, n, z]) => {
      const b = P9.band(z, k, nb ? 10 : RC.d);
      return `<li data-g="${k}"><b>${n}</b><i>${pc(Math.min(...b))}~${pc(Math.max(...b))}</i></li>`;
    }).join("");
  };
  const rb = () => {
    const nv = RC.nv, m = RC.m && !nv, v = m ? RC.g || RC.t : RC.t;
    return `${RC.f ? "" : `<div class="sg12"><button class="${m ? "" : "on"}" aria-pressed="${!m}" ${a("rcm12", 0)}>지금</button><button class="${m ? "on" : ""}" aria-pressed="${m}" ${nv && wide() ? "disabled" : ""} ${a("rcm12", 1)}>목표</button></div>`}<div class="lv12"><button class="${nv ? "on" : ""}" aria-pressed="${!!nv}" ${m && wide() ? "disabled" : ""} ${a("rcd12", "nv")}>입문</button>${[5, 10, 21, 42].map((d) => `<button class="${!nv && RC.d === d ? "on" : ""}" aria-pressed="${!nv && RC.d === d}" ${a("rcd12", d)}>${DN[d]}</button>`).join("")}</div>
<div class="rv12"><button class="ib" aria-label="${nv ? "쉽게" : "빠르게"}" ${nv ? a("rcs12", -1) : a("rct12", -1)}>${ic("minus", 24)}</button><span>${nv ? `<em>입문</em>${((s) => s[0] === "쉬" ? `<b class="nv2 st">${s}</b>` : `<b class="nv2">${s.replace(", ", "").replace(/([가-힣]+) (\d+)분/g, "<i>$1</i>$2<i>분</i>")}</b>`)(K.stg(RC.run))}<small>하루 ${RC.mn || 20}분</small>` : `<em>${{ 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }[RC.d] || RC.d} ${m ? "목표" : "완주"} 기록</em><b>${m && !RC.g ? "없음" : clk(v)}</b><small>${m && !RC.g ? "&nbsp;" : pc(v / km(RC.d)) + "/km"}</small>`}</span><button class="ib" aria-label="${nv ? "어렵게" : "느리게"}" ${nv ? a("rcs12", 1) : a("rct12", 1)}>${ic("plus", 24)}</button></div>${wide() ? "" : qk()}
<ul class="pc8l rl12 ${nv ? "off" : ""}">${paces()}</ul>${RC.f || !wide() ? "" : `<button class="ng12" ${m && RC.g ? a("rcg12") : "disabled"}>목표 없음</button>`}`;
  };
  const rs = () => put1("#rc12", rb());
  A.rc12 = () => {
    const pr = on(), p = pr.p, b = pr.b12;
    RC = { nv: !!p.nv, m: 0, run: p.run || 1.5, mn: p.nv ? p.mn || 20 : 20, d: p.nv ? b ? b.p.dist : 10 : DN[p.dist] ? p.dist : 10, t: p.nv ? b ? b.p.r || b.p.goal : 3600 : p.r || p.goal, g: p.nv ? b && b.p.r ? b.p.goal : 0 : p.r ? p.goal : 0 };
    sheet(`<div class="p s9 e12 rs12"><h2 class="h2">기록</h2><div id="rc12" class="rc12">${rb()}</div><button class="btn" ${a("rc12o")}>완료</button></div>`);
  };
  A.pc8 = () => A.rc12();
  A.pc8g = () => {
    A.rc12();
    if (!RC.nv) {
      RC.m = 1;
      rs();
    }
  };
  {
    const o7 = A.g7e;
    A.g7e = (...q) => wide() ? o7(...q) : A.rc12();
  }
  // 입문에서 목표를 누르면 5K 목표로 바로. 목표를 안 고르고 돌아오면 입문 그대로
  const bk0 = () => {
    if (!RC.bk) return;
    [RC.d, RC.t] = RC.bk;
    RC.bk = 0;
    RC.nv = 1;
    RC.m = 0;
  };
  A.rcm12 = (v) => {
    if (+v && RC.nv) {
      RC.bk = [RC.d, RC.t];
      RC.nv = 0;
      if (!(on() || {}).b12) {
        RC.t = eq(RC.d, RC.t, 5);
        RC.d = 5;
      }
    } else if (!+v) bk0();
    RC.m = +v;
    rs();
  };
  A.rcg12 = () => {
    RC.bk = 0;
    RC.g = 0;
    rs();
  };
  A.rcd12 = (d) => {
    RC.bk = 0;
    if (d === "nv") {
      RC.nv = 1;
      RC.m = 0;
    } else {
      d = +d;
      if (RC.d !== d) {
        RC.t = eq(RC.d, RC.t, d);
        if (RC.g) RC.g = Math.min(RC.t - SP[d], eq(RC.d, RC.g, d));
        RC.d = d;
      }
      RC.nv = 0;
    }
    rs();
  };
  A.rcs12 = (n) => {
    const L = [1.5, 1, 2, 3, 5, 10, 15, 20, 30], j = L.indexOf(RC.run || 1.5);
    RC.run = L[Math.max(0, Math.min(8, j + +n))];
    rs();
  };
  A.rct12 = (n) => {
    const L = G.RGL[RC.d];
    if (RC.m) {
      // 목표는 지금 기록보다 빠른 데까지만. 닿으면 멈추고, 지우는 것은 「없음」만 한다
      const v = Math.max(L[0], RC.g ? stp(RC.g, +n) : stp(RC.t, -1));
      if (v >= RC.t) return;
      RC.bk = 0;
      RC.g = v;
    } else {
      RC.t = Math.max(L[0], Math.min(L[1], stp(RC.t, +n)));
      if (RC.g && RC.g >= RC.t) RC.g = 0;
    }
    rs();
  };
  const BKS = ["dist", "goal", "now", "r", "days", "long", "hard", "km", "rt", "lk", "hu", "n", "ht", "hm"];
  A.rc12s = (z) => {
    RC = z;
    A.rc12o();
  };
  A.rc12o = () => {
    if (!RC.g) bk0();
    const pr = on(), p = pr.p, s = T9.snap(), f = RC.f, c = T9.wkN(pr);
    if (!f) {
      for (const k in Plan.d) for (const x of Plan.d[k] || []) if (x.k === "run" && x.done && !x.sk && x.pb8 == null) {
        x.pb8 = x.g === "w" ? K.stg(p.run) : p.nv ? "" : p5s(x, p.dist);
        if (!p.nv && x.dk == null && !x.race) x.dk = G.kv(x);
      }
    }
    if (!f && !p.nv) {
      for (const k in Plan.d) for (const x of Plan.d[k] || []) if (x.k === "run" && x.done && !x.sk && !x.fd && x.pkm == null && (x.src === "p9" || x.pid)) x.pkm = G.kv({ ...x, did: void 0, dk: void 0, done: 0 });
    }
    if (f) {
      quiet(() => {
        A.w1r(RC.nv ? "nv" : RC.d + "." + RC.t);
        if (RC.nv) pr.p.run = RC.run || 1.5;
        T9.W9.i = c;
        const ks = T9.ks7(pr, c), d0 = pr.p.days.slice(), l0 = (pr.p.long || []).slice();
        K.WEEK(pr);
        A.w1go();
        // 토요일에 시작하면 이번 주에 남은 하루가 앞으로의 요일로 굳어 매주 하루만 잡혔다(571). 이번 주만 그대로 두고 다음 주부터는 원래 요일로
        if (RC.nv && pr.p.days.length < d0.length) {
          const q = JSON.parse(JSON.stringify(K.get(pr, c)));
          Object.assign(pr.p, { days: d0, long: l0, n: d0.length, km: (pr.p.mn || 20) * d0.length });
          K.put(pr, c, { ...q, n: q.days.length });
          T9.fill9(pr);
        }
      });
      RC = null;
      T9.redo();
      re();
      NTX.hold();
      return;
    }
    closeSheet();
    // 기록만 바꿀 때 보이는 km는 그대로(571). 시간만 새 페이스로 다시 잰다. PC와 같다(386)
    const KM = {};
    let H7 = null;
    if (!p.nv && !RC.nv && !pr.nr && pr.W) for (let i = c; i < pr.W.length; i++) {
      const ks = T9.ks7(pr, i);
      if (K.pl(pr, i) && !NM7.on(ks[0])) KM[i] = NM7.kms(ks);
    }
    if (RC.nv) {
      if (!p.nv) {
        const b = { wk: JSON.parse(JSON.stringify(pr.wk || {})), p: {} }, w1 = (K.get(pr, c) || p).days || [], F = (w1.length > 1 ? w1 : p.days || w1).slice(); // 이번 주에 하루만 남았으면 원래 요일로(571)
        BKS.forEach((k) => {
          if (p[k] !== void 0) b.p[k] = JSON.parse(JSON.stringify(p[k]));
        });
        b.p.t = RC.t;
        b.h7 = NM7.pack(); // 손으로 고친 주는 계획이 다시 짜지 않으니 싸 두고 비운다(571)
        pr.b12 = b;
        const D = F.length ? F : [0, 2, 4];
        BKS.forEach((k) => {
          delete p[k];
        });
        Object.assign(p, { dist: 5, goal: 1800, now: 1800, nv: 1, fn: 0, run: RC.run, mn: 20, days: D, long: [D[D.length - 1]], hard: [], km: 20 * D.length, n: D.length, hu: 0, rt: 0, lk: "e" });
        pr.wk = {};
      } else {
        p.run = RC.run;
        for (const z in pr.wk || {}) if (+z >= c) pr.wk[z].run = RC.run;
      }
      pr.tg = {};
      pr.mk7 = {};
    } else {
      if (p.nv) {
        const b = pr.b12;
        NM7.clear(); // 분으로 고친 주를 km 계획에 남기지 않는다
        if (b && b.h7) H7 = b.h7;
        delete p.nv;
        delete p.run;
        delete p.mn;
        if (b) {
          Object.assign(p, JSON.parse(JSON.stringify(b.p)));
          delete p.t;
          pr.wk = JSON.parse(JSON.stringify(b.wk));
          delete pr.b12;
        } else {
          Object.assign(p, { fn: 0, days: [1, 3, 5, 6], long: [6], hu: 0, rt: 0.2, dist: RC.d, goal: RC.t, now: RC.t });
          if (G.recK(p) < 20) p.days = [1, 3, 6];
          p.km = G.recK(p);
          p.hard = G.recH({ ...p, hard: [] });
          p.n = 4;
          pr.wk = {};
        }
        pr.tg = {};
        pr.mk7 = {};
      }
      Object.assign(p, { dist: RC.d, goal: RC.g || RC.t, now: RC.g || RC.t, r: RC.g ? RC.t : void 0, fn: 0 });
      delete pr.nr;
    }
    pr.name = K.gn(p);
    (pr.hs = pr.hs || []).push([TODAY, p.goal]);
    G.E5.pi = null;
    if (H7) NM7.unpack(H7);
    G.blk(pr, c);
    T9.fill9(pr);
    for (const i in KM) { // 이번 주와 손으로 고친 주는 굳히고, 다음 주들은 날마다의 km만 그대로 둔다
      const w = (pr.wk || {})[i];
      if (+i === c || w && w.ih == null) NM7.keep(KM[i]);
      else kp7(+i, KM[i]);
    }
    if (!p.nv) NM7.repace();
    T9.redo();
    re();
    save9(p.nv ? "입문으로 변경했어요" : `${RC.g ? "목표 " + clk(RC.g) : DN[RC.d] + " " + clk(RC.t)}으로 변경했어요`, s);
  };
  /** 기록만 바꾼 다음 주: 날마다의 km를 되돌리되 굳히지 않는다. 앞 주의 거리를 바꾸면 계속 따라온다 */
  const kp7 = (i, B) => {
    const i0 = T9.W9.i, df = () => Object.keys(B).filter((k) => NM7.main(k) && NM7.val(NM7.main(k), k) !== B[k]);
    if (!df().length) return;
    IN = 1;
    try {
      T9.W9.i = i;
      quiet(() => {
        for (let n = 0, L; n < 3 && (L = df()).length; n++) L.forEach((k) => one(k, NM7.kind(NM7.main(k)), B[k]));
      });
    } finally {
      IN = 0;
      T9.W9.i = i0;
    }
    if (df().length) NM7.keep(B);
    else on().wk[i].ih = sg9(on(), i);
  };
  const new12 = (pr, i) => {
    const w = (pr.wk || {})[i], K7 = T9.ks7(pr, i);
    return !pr.df && !!w && w.ih != null && okw(pr, i) && (i > T9.wkN(pr) || K7[0] >= TODAY && !K7.some((k) => (Plan.d[k] || []).some((x) => x.done)));
  };
  /** 다음 주들이 물려받을 숫자. 적으면 그 숫자, - 와 + 는 다음 주도 같은 만큼만(566) */
  const kn9 = (i, v) => {
    const p = on();
    p.kn9 = p.kn9 || {};
    if (v) p.kn9[i] = v;
    else delete p.kn9[i];
    if (p.wk0) (p.ks0 = p.ks0 || {})[i] = 1; // 쉬는 동안 거리를 고친 주
  };
  let TYP = 0, KM7 = () => {};
  const ks12 = (i, g) => {
    const p = on();
    if (!p || p.p.nv || wide()) return;
    p.wk = p.wk || {};
    (p.wk[i] = p.wk[i] || {}).ks = Math.round(g);
    if (p.wk[i].ih) delete p.wk[i].ih;
    inh(p);
  };
  let HS = null;
  {
    const o2 = A.w7v;
    W7V = o2;
    const ox = A.w7x, oj = A.w7jg, ok = A.w7jk, more9 = () => NM7.more(T9.ks7(on(), T9.W9.i)), vis = (g) => Math.round(g + more9()), goV = (v) => go1(NM7.on(T9.ks7(on(), T9.W9.i)[0]) ? v : Math.max(5, Math.round(v - more9()))), go1 = (v) => {
      const pr = on(), i = T9.W9.i;
      v = Math.round(+v);
      const kh = pr ? T9.ks7(pr, i) : [], hd = !Q && !!pr && !pr.p.nv && NM7.phone() && NM7.on(kh[0]), pl7 = () => Math.round(NM7.sum(kh) - NM7.more(kh));
      if (!Q && !hd && NM7.ph.week(v)) return; // PC에서 숫자를 적은 주(374)
      if (Q || wide() || !pr || pr.p.nv) return o2(v);
      const s = T9.snap(), w0 = hd ? pl7() : Math.round(K.wt(pr, i));
      if (!hd && v === w0) return;
      const st = j7, id = pr.id + "." + i;
      if (!HS || HS.id !== id || HS.j !== st()) HS = { id, L: [], w: w0, n: G.bK(pr, i + 1) };
      if (hd) { // 날마다 고친 주(571)도 다음 주들은 같은 만큼
        const h7 = HS;
        NM7.ph.week(v, () => {
          const g = pl7();
          kn9(i, TYP || Math.max(5, h7.n + Math.round(g) - h7.w));
          ks12(i, g);
        }, wn(pr, i, kh));
        h7.j = st();
        return;
      }
      const up = v > w0, b = HS.L.filter((z) => up ? z.v > w0 && z.v <= v : z.v < w0 && z.v >= v).sort((p, q) => up ? q.v - p.v : p.v - q.v)[0];
      HS.L.push({ v: w0, s });
      const rc = G.rcw(pr, i);
      if (rc) {
        pr.wk = pr.wk || {};
        if (((pr.wk[i] || {}).ks || G.bK(pr, i)) === v) return;
        kn9(i, TYP);
        pr.wk[i] = { ks: v, rc: -1 };
        rx12(pr, i, 1);
        inh(on());
        T9.redo();
        re();
        save9(`${wn(on(), i, T9.ks7(on(), i))} ${vis(v)}km로 변경했어요`, s);
        return;
      }
      if (new12(pr, i)) {
        kn9(i, TYP);
        pr.wk[i] = { ks: v, ih: "" };
        inh(on());
        T9.redo();
        re();
        save9(`${wn(on(), i, T9.ks7(on(), i))} ${vis(K.wt(on(), i))}km로 변경했어요`, s);
        return;
      }
      quiet(() => {
        if (b) {
          T9.undo(b.s)();
          if (b.v === v) return;
        }
        AF = 1;
        try {
          abs7(i);
          const eq2 = K.get(on(), i).eq;
          if (!eq2) {
            const r = spr(i, v);
            if (r || v < w0 || i === T9.wkN(on())) return;
          }
          o2(v);
          hold(i, v);
          if (eq2) evn(i, v);
        } finally {
          AF = 0;
        }
      });
      const h7 = HS;
      setTimeout(() => {
        h7.j = st();
      }, 0);
      const g = K.wt(on(), i);
      if (g === w0) return;
      kn9(i, TYP || Math.max(5, h7.n + Math.round(g) - h7.w));
      ks12(i, g);
      T9.redo();
      re();
      save9(`${wn(on(), i, T9.ks7(on(), i))} ${vis(g)}km로 변경했어요`, s);
    };
    A.w7v = (v) => go1(v);
    A.w7x = (d) => {
      if (wide() || on().p.nv) return ox(d);
      if (+d < 0 && LM13("w7x", -1)) return;
      const t = vis(K.wt(on(), T9.W9.i)), z = t >= 100 ? 10 : 5;
      goV(Math.max(NM7.on(T9.ks7(on(), T9.W9.i)[0]) ? lo7(T9.W9.i) : 5, Math.min(400, +d > 0 ? Math.floor(t / z) * z + z : Math.ceil(t / z) * z - z)));
    };
    {
      const o3 = A.w7j;
      A.w7j = (...q) => {
        const r = o3(...q), e = $1("#w7v");
        if (!wide() && e && !on().p.nv) e.min = lo7(T9.W9.i);
        return r;
      };
    }
    KM7 = (v) => {
      TYP = v;
      go1(v);
      TYP = 0;
    };
    A.w7jg = (v) => {
      if (wide()) return oj(v);
      closeSheet();
      TYP = +v;
      goV(+v);
      TYP = 0;
    };
    A.w7jk = () => {
      if (wide()) return ok();
      const v = +$1("#w7v").value, m = lo7(T9.W9.i);
      if (v < m && v > 0) {
        $1("#w7v").value = m;
        return toast(`이 주는 ${m}km부터예요`);
      }
      if (!(v >= m && v <= 400)) return toast(`${m}km에서 400km 사이로 입력해 주세요`);
      closeSheet();
      TYP = v;
      goV(v);
      TYP = 0;
    };
  }
  const msm = (m) => {
    const pr = on();
    return Object.keys(Plan.d).filter((k) => k.slice(0, 7) === m).reduce((t, k) => t + day(pr, k).R.reduce((q, z) => q + Math.round(kvr(z)), 0), 0) + G.rcs().filter((r) => r.d.slice(0, 7) === m && !(Plan.d[r.d] || []).some((z) => z.race)).reduce((t, r) => t + Math.round(G.rkm(r.d) || 0), 0);
  };
  const mgo7 = (m, v) => {
    if (NM7.ph.month(m, v, () => {
      const p = on(), c = T9.wkN(p);
      if (p.p.nv || !NM7.phone()) return;
      G.mweeks(p, m).forEach((i) => {
        if (i < c || G.rcw(p, i) || T9.ks7(p, i).every((k) => off(p, k))) return;
        p.wk = p.wk || {};
        const o2 = p.wk[i] = p.wk[i] || {};
        o2.ks = Math.round(K.wt(p, i));
        kn9(i, 0);
        delete o2.ih;
      });
      inh(p);
    })) return;
    const mo = NM7.more(NM7.days(m)); // 더 뛴 것은 계획이 아니다(564)
    v = Math.max(1, Math.round(v - mo));
    const s = T9.snap(), i0 = T9.W9.i, t0 = msm(m);
    quiet(() => {
      const p = on(), c = T9.wkN(p);
      if (p.mk7) delete p.mk7[m];
      const A0 = G.mweeks(p, m).filter((i) => i >= c && !T9.ks7(p, i).every((k) => off(p, k)));
      A0.forEach((i) => fill(on(), i));
      inh(on());
      if (!wide()) {
        const F = A0.filter((i) => T9.ks7(p, i)[3].slice(0, 7) === m), d = v - msm(m), W = F.map((i) => K.wt(on(), i)), f = F.map((i, j) => d > 0 ? G.rcf(p, i) * (((p.wk || {})[i] || {}).lt ? 0.8 : 1) * (i === c ? T9.ks7(p, i).filter((k) => k >= TODAY).length / 7 : 1) : W[j]), s2 = f.reduce((a2, b) => a2 + b, 0);
        if (s2 > 0 && Math.abs(d) > F.length) F.forEach((i, j) => {
          const w = Math.max(5, Math.round(W[j] + d * f[j] / s2));
          if (w === Math.round(W[j])) return;
          T9.W9.i = i;
          K.get(on(), i).eq ? evn(i, w) : spr(i, w);
        });
      }
      for (const F of [...wide() ? [] : [A0.filter((i) => T9.ks7(p, i)[3].slice(0, 7) === m && G.rcf(p, i) === 1)], A0.filter((i) => T9.ks7(p, i)[3].slice(0, 7) === m), A0]) for (let n = 0; n < 8 && F.length; n++) {
        const d = v - msm(m);
        if (!d) break;
        const q = Math.trunc(d / F.length), r = d - q * F.length, b4 = msm(m);
        F.forEach((i, j) => {
          const x = q + (j < Math.abs(r) ? Math.sign(r) : 0);
          if (!x) return;
          T9.W9.i = i;
          const w = Math.round(K.wt(on(), i));
          K.get(on(), i).eq ? evn(i, Math.max(5, w + x)) : spr(i, w + x);
        });
        if (msm(m) === b4) break;
      }
      if (msm(m) !== t0) {
        const p2 = on();
        A0.forEach((i) => {
          if (!G.rcw(p2, i)) {
            p2.wk = p2.wk || {};
            const o2 = p2.wk[i] = p2.wk[i] || {};
            o2.ks = Math.round(K.wt(p2, i));
            kn9(i, 0);
            delete o2.ih;
          }
        });
        inh(p2);
      }
    });
    T9.W9.i = i0;
    const g = msm(m);
    T9.redo();
    re();
    if (g !== t0) save9(`${+m.slice(5)}월 ${Math.round(g + mo)}km로 변경했어요`, s);
  };
  {
    const o2 = A.m7k, ox = A.m7x, oa = A.m7e, mm7 = () => (TS.cm || TS.cd).slice(0, 7), ok = () => {
      const p = on();
      return !wide() && p && p.lv && !p.df && !p.p.nv;
    };
    A.m7k = () => {
      if (!ok()) return o2();
      const v = Math.round(+$1("#m7v").value);
      if (!(v >= 10 && v <= 900)) return toast("10km에서 900km 사이로 입력해 주세요");
      closeSheet();
      mgo7(mm7(), v);
    };
    {
      const og = A.m7g;
      A.m7g = (v) => {
        if (!ok()) return og(v);
        closeSheet();
        mgo7(mm7(), +v);
      };
    }
    A.m7x = (d) => {
      if (!ok()) return ox(d);
      const t = Math.round(msm(mm7()) + NM7.more(NM7.days(mm7())));
      mgo7(mm7(), +d > 0 ? Math.floor(t / 10) * 10 + 10 : Math.max(10, Math.ceil(t / 10) * 10 - 10));
    };
  }
  const rp12 = (k) => {
    const pr = on();
    if (wide() || !pr || !pr.lv || pr.p.nv || k < TODAY) return;
    const i = Math.floor((Date.parse(k) - Date.parse(T9.w0(pr)) + 36e5) / 6048e5), x = day(pr, k).R.find((z) => z.src === "p9" && !z.done);
    if (!x || i < 0 || T9.ks7(pr, i).filter((z) => day(pr, z).R.length).length < 2) return;
    if (NM7.phone()) return NM7.away(k); // 다른 날은 그대로(571)
    const i0 = T9.W9.i;
    T9.W9.i = i;
    quiet(() => one(k, "x"));
    T9.W9.i = i0;
  };
  const ez = (k0, k1) => {
    const i0 = T9.W9.i;
    quiet(() => {
      for (let k = k0; k < k1; k = T9.kn(k, 1)) {
        const p = on(), i = Math.floor((Date.parse(k) - Date.parse(T9.w0(p)) + 36e5) / 6048e5), x = day(p, k).R.find((z) => z.src === "p9" && !z.done && !z.ev && z.jm == null);
        if (x && (x.lg || hr(x.g))) {
          T9.W9.i = i;
          if (NM7.on(k)) NM7.turn(k, "e");
          else one(k, "e", kvr(x));
        }
      }
    });
    T9.W9.i = i0;
  };
  // 휴대폰: −와 +를 꾹 누르면 이어서 움직인다. 손을 떼면 바로 멈추고, 떼면서 한 번 더 눌리지 않는다
  {
    let t = 0, n = 0, end = 0;
    const stop = () => {
      clearTimeout(t);
      t = 0;
      if (n) end = Date.now();
      n = 0;
    };
    document.addEventListener("pointerdown", (e) => {
      stop();
      const b = !wide() && e.isPrimary !== false && e.target.closest && e.target.closest(".rv12 .ib,#dy12 .dv12 .ib");
      if (!b || b.disabled || !b.dataset.a) return;
      const [f, v] = b.dataset.a.split("|"), go = () => {
        if (!$1(".rv12,#dy12") || LM13(f, +v)) return stop();
        for (let q = n > 18 && f === "rct12" ? 3 : 1; q--; ) A[f](+v);
        n++;
        t = setTimeout(go, Math.max(70, 170 - n * 12));
      };
      t = setTimeout(go, 430);
    });
    ["pointerup", "pointercancel"].forEach((k) => addEventListener(k, stop, true));
    addEventListener("blur", stop);
    document.addEventListener("click", (e) => {
      if (end && Date.now() - end < 350) {
        e.stopPropagation();
        e.preventDefault();
      }
      end = 0;
    }, true);
  }
  return { ez, PAGE, inh, rp: rp12, md: md12, day, op, one, setH, setR, get RC() {
    return RC;
  } };
})();
