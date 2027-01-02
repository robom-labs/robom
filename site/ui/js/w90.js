(() => {
  const { X, WM, WN, app } = WIDE, { pr9, on9, st9, g9, nm9, cv, til, tl, dl, dfull, span, hm9, sqs, sqb, lines, key9, src9, row9, risk, runs, safe, snap, undo, redo, say9, opt, wkS, wkN, ks7, kn, kd, dw, mon, nxt9, wcnt, missed, me9, vd9, tsort, guard, fill9, W9, U, tpick, apick, dgrid, K7, mine, F9 } = T9;
  const Z = { u: null, op: 0, wd: 0, was: {}, mins: null, lib: { k: "run", g: "e", m: 45, hg: "rn", it: null }, sel: [], multi: 0, help: 0 }, on = () => WIDE.on, NW = () => innerWidth < 1360, TB = () => innerWidth < 1100;
  const QRT = 0;
  const wb = (c, f, i, t, x = "") => `<button class="wz-bt ${c}" data-w="${f}" ${x}>${i ? ic(i, 20) : ""}${t ? `<span>${t}</span>` : ""}</button>`;
  IC.keys = "M4 6h16v12H4zM7.500 10h.01M11 10h.01M14.500 10h.01M8 14h8";
  IC.undo = "M9 7L4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2";
  const quiet = (f) => {
    const P = paint, G = go, T = toast, s = snap(), K = stack.map((x) => ({ ...x })), b = tab, t = TS.t, m = JSON.stringify(S.me9 || null), W2 = { id: W9.id, i: W9.i, all: W9.all, ed: W9.ed && JSON.parse(JSON.stringify(W9.ed)) }, o = U.o, lt = S.lt9;
    let msg = "";
    paint = () => {
    };
    go = () => {
    };
    toast = (x) => {
      msg = x;
    };
    try {
      return f(() => msg);
    } finally {
      Plan.d = JSON.parse(s[0]);
      S.p9 = JSON.parse(s[1]) || S.p9;
      S.me9 = JSON.parse(m) || void 0;
      S.lt9 = lt;
      Object.assign(W9, W2);
      U.o = o;
      stack = K;
      tab = b;
      TS.t = t;
      Plan.save();
      save();
      paint = P;
      go = G;
      toast = T;
    }
  };
  const UN = [];
  {
    const t0 = toast;
    toast = (t, un, mo2) => {
      if (!un || !on()) return t0(t, un, mo2);
      const f = () => {
        const i = UN.indexOf(f);
        i >= 0 && UN.splice(i);
        un();
      };
      UN.push(f);
      if (UN.length > 40) UN.shift();
      t0(t, f, mo2);
      ubt();
    };
  }
  const ubt = () => {
    const e = $(".wz-un");
    if (e) e.disabled = !UN.length;
  };
  X.zun = () => {
    const f = UN.at(-1);
    if (f) {
      f();
      $("#toast").classList.remove("on");
    }
    ubt();
  };
  const wxd = (k) => {
    const n = diff(k);
    if (n < 0 || n >= D10.length) return null;
    let r;
    try {
      r = n < 2 ? [0, 0, ...d10(n)] : D10[n];
    } catch {
      return null;
    }
    const c = [r[2], r[3]].filter(Array.isArray), w = c.reduce((p, q) => "lrnx".includes(q[0]) && (!"lrnx".includes(p[0]) || q[1] > p[1]) ? q : p, c.at(-1) || ["s", 0]);
    return { k: w[0], p: w[1], lo: r[4], hi: r[5] };
  };
  const wxi = (k, s = 24) => {
    const x = wxd(k);
    return x ? `<span class="wz-wx" aria-label="${D1N[x.k]}, ${x.lo}도에서 ${x.hi}도">${`<svg width="${s}" height="${s}" viewBox="0 0 28 28" fill="none" aria-hidden="true">${d1i(x.k)}</svg>`}<i>${x.lo}° <b>${x.hi}°</b></i></span>` : '<span class="wz-wx"></span>';
  }, wxp = (k) => {
    const x = wxd(k);
    return x && x.p >= 60 ? `<em>${x.p}%</em>` : "";
  };
  const TBS = [["prog", "프로그램"], ["run", "러닝"], ["str", "헬스"], ["cal", "달력"]];
  const head = (r = "") => `<div class="wz-top"><div class="wz-tab" role="tablist">${TBS.map(([k, n]) => `<button role="tab" aria-selected="${TS.t === k}" class="${TS.t === k ? "on" : ""}" data-w="ztab|${k}">${n}</button>`).join("")}</div><span class="f1"></span>${r}<button class="wz-ib wz-un" aria-label="실행 취소" title="실행 취소" ${UN.length ? "" : "disabled"} data-w="zun">${ic("undo", 22)}</button><button class="wz-ib wz-kb" aria-label="자판" title="자판" data-w="zkey">${ic("keys", 22)}</button></div>`;
  X.ztab = (k) => {
    Z.op = 0;
    Z.sel = [];
    if (k !== "prog") W9.ed = null;
    stack = [{ n: "train", p: {} }];
    tab = "train";
    A.tt(k);
  };
  const KEYS = [["← →", "훈련 선택"], ["Enter", "자세히"], ["Shift ← →", "하루 앞뒤로 옮기기"], ["+ −", "5분 늘리고 줄이기"], ["Delete", "삭제"], ["[ ]", "앞 주, 다음 주"], [/Mac/.test(navigator.platform) ? "⌘ Z" : "Ctrl Z", "실행 취소"], ["Esc", "닫기"]];
  X.zkey = () => sheet(`<div class="p s9"><h2 class="h2">자판</h2><dl class="wz-keys">${KEYS.map(([k, t]) => `<dt>${k.split(" ").map((x) => `<kbd>${x}</kbd>`).join("")}</dt><dd>${t}</dd>`).join("")}</dl></div>`);
  const wkL = (pr, i) => {
    const L = pr.st === "on" ? ks7(pr, i).flatMap((k) => (Plan.d[k] || []).filter((x) => (x.src !== "p9" || T9.hit(pr, x)) && !x.sk).map((x) => ({ g: g9(x), m: x.done && x.did || x.m, lg: x.lg, d: x.done ? 1 : k < TODAY ? 2 : 0, u: x.u }))) : [];
    return L.length || pr.st === "on" ? L : [...pr.W[i].R, ...(pr.W[i].H || []).map((h) => ({ g: "s", m: h.m }))].map((r) => ({ g: r.g, m: r.m, lg: r.lg, d: pr.st === "done" || i < (pr.at || 0) ? 1 : 0 }));
  };
  const sm = (L) => L.reduce((s, x) => s + x.m, 0);
  function ladder(pr) {
    const c = wkN(pr), D = pr.W.map((_, i) => wkL(pr, i)), M = D.map(sm), off = pr.st !== "on";
    if (Z.mins && Z.mins.id === pr.id && Z.mins.M.length === M.length) {
      const o = Z.mins.M, ch = M.some((m, i) => m !== o[i]);
      if (ch) {
        if (M.every((m, i) => m === (Z.was[i] ?? o[i]))) Z.was = {};
        else {
          const w = {};
          M.forEach((m, i) => {
            if (m !== o[i]) w[i] = o[i];
          });
          Z.was = w;
        }
      }
    } else Z.was = {};
    Z.mins = { id: pr.id, M };
    const mx = Math.max(...M, ...Object.values(Z.was), 60);
    return `<div class="wz-wks" data-k="wks" role="listbox" aria-label="${pr.W.length}주">${pr.W.map((w, i) => {
      const L = [...D[i].filter((x) => !x.lg), ...D[i].filter((x) => x.lg)], s = wkS(pr, i), was = Z.was[i], e = i === pr.W.length - 1;
      return `<button role="option" aria-selected="${i === W9.i}" class="wz-wk ${i === W9.i ? "on" : ""} ${i === c && !off ? "nw" : ""} ${was != null ? "ch" : ""}" data-w="zwk|${i}" data-wk="${i}" aria-label="${i + 1}주차, ${span(s, kn(s, 6))}, ${hm9(M[i])}"><span class="wz-wn"><b>${i + 1}주차</b><small>${was != null && was !== M[i] ? `<s>${hm9(was)}</s>` : w.ez ? "쉬어 가기" : e && !pr.mine ? "마지막" : md(pd(s))}</small></span><span class="wz-bar">${L.map((x) => `<i class="${["", "f", "m"][x.d]}" ${x.u ? `data-su="${x.u}"` : ""} style="--p:${(x.m / mx * 100).toFixed(2)};--c:${cv(x.g)}"></i>`).join("")}${was > M[i] ? `<u style="--p:${((was - M[i]) / mx * 100).toFixed(2)}"></u>` : ""}</span><span class="wz-wm"><b>${M[i] ? hm9(M[i]) : "쉼"}</b></span></button>`;
    }).join("")}</div>`;
  }
  X.zwk = (i) => {
    Z.pick = 1;
    Z.wd = 0;
    if (W9.ed) W9.ed = null;
    W9.i = +i;
    U.o = null;
    Z.u = null;
    re();
  };
  const others = () => {
    const L = st9().L, sec = (t, s) => {
      const q = L.filter((x) => x.st === s);
      return q.length ? `<h3>${t}</h3>${q.map((pr) => `<div class="wz-ol ${W9.id === pr.id ? "on" : ""}"><button data-w="zpr|${pr.id}"><b>${pr.name}</b><small>${pr.st === "wait" ? `${md(pd(pr.start))} 시작, ${pr.W.length}주` : pr.st === "stop" ? `${pr.W.length}주 중 ${pr.at + 1}주차에 멈춤` : `${pr.W.length}주, ${pr.res || "끝냄"}`}</small></button><button class="wz-ib" aria-label="${pr.name} 더 보기" ${a("pm9", pr.id)}>${ic("more", 20)}</button></div>`).join("")}` : "";
    };
    return sec("시작 앞둔 것", "wait") + sec("멈춘 것", "stop") + sec("지난 것", "done");
  };
  X.zoth = () => sheet(`<div class="p s9 wz-ots"><h2 class="h2">다른 프로그램</h2>${others()}</div>`);
  X.zpr = (id) => {
    closeSheet();
    const pr = pr9(+id);
    W9.id = +id;
    W9.i = pr.st === "on" ? wkN(pr) : pr.at || 0;
    W9.ed = null;
    Z.u = null;
    Z.op = 0;
    re();
  };
  const BG = () => S.fz >= 2 || S.big || document.documentElement.classList.contains("big"), cw = () => {
    const w = Math.min(innerWidth, 1920);
    return (w - (w < 1100 ? 76 + 26 : w < 1360 ? 88 + 220 + 38 : w < 1680 ? 88 + 224 + 344 + 38 : 88 + 320 + 420 + 54)) / 7;
  }, LS = () => Z.ls != null ? Z.ls : cw() < (BG() ? 130 : 88);
  const cf = (x) => {
    const t = (key9(x) || "").split(",")[0].replace(/^(1km에|페이스) /, "").replace(/^[가-힣 ]+(?=\d)/, "");
    return t.length > 15 || !/\d/.test(t) ? "" : t;
  };
  const card = (x, k, { ro, pv } = {}) => {
    const past = k < TODAY, ms = past && !x.done, mv = !ro && !x.done && x.jm == null && (!past || missed(k, x));
    return `<div class="wz-cd ${x.done ? "dn" : ms ? "ms" : ""} ${Z.u === x.u && !ro ? "on" : ""} ${pv ? "pv" : ""} ${mv ? "mv" : ""}" data-u="${x.u || ""}" ${mv ? `data-drag="u|${x.u}"` : ""} style="--c:${cv(g9(x))};--m:${x.did || x.m}"><button class="wz-cb" ${ro ? 'tabindex="-1"' : `data-w="zsel|${x.u}"`} aria-label="${dfull(k)}, ${nm9(x)} ${x.did || x.m}분${x.done ? ", 했어요" : ms ? x.no ? ", 못 함" : ", 했나요" : T9.tv(x) ? ", " + T9.tv(x) : ""}"><span class="wz-ct">${til(g9(x), 30)}<b>${x.k === "str" ? "헬스" : nm9(x)}</b></span><span class="wz-cm"><b>${x.was && x.was !== x.m && !x.done ? `<s>${x.was}</s> ` : ""}${x.did || x.m}<small>분</small></b>${x.done ? `<em>${ic("check", 18)}</em>` : ""}</span><small class="wz-cs">${x.done ? "했어요" : ms ? x.no ? "못 함" : "했나요?" : T9.tv(x)}</small>${x.k === "run" && x.g ? `<small class="wz-ck">${key9(x)}</small><small class="wz-cf">${cf(x)}</small>` : x.k === "str" ? `<small class="wz-ck">${x.n}</small>` : ""}${x.src !== "p9" && !ro ? `<small class="wz-ck s">${src9(x)}</small>` : ""}${x.k === "run" ? sqs(x, 26) : ""}</button>${mv && !past && !"zy".includes(x.g || "-") ? `<span class="wz-rz" data-rz="${x.u}" aria-hidden="true"></span>` : ""}</div>`;
  };
  const dhead = (k, E, pr) => {
    const d = dw(k), o = E && E.days.includes(d);
    return E ? `<button class="wz-dh ed ${o ? "on" : ""} ${k === TODAY ? "td" : ""}" aria-pressed="${o}" ${k < TODAY ? "disabled" : ""} ${a("dd9", d)}><b>${K7[d]}</b><span>${pd(k).getDate()}</span><i>${o ? ic("check", 18) : ""}</i></button>` : `<div class="wz-dh ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""}"><span class="wz-dd"><b>${K7[d]}</b><span>${pd(k).getDate() === 1 ? md(pd(k)) : pd(k).getDate()}</span>${wxp(k)}</span>${wxi(k)}</div>`;
  };
  const dayL = (k) => (Plan.d[k] || []).filter((x) => !x.sk);
  const col = (k, L, o = {}) => `<div class="wz-dc ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""}" data-day="${k}">${L.map((x) => card(x, k, o)).join("")}${k >= TODAY && !o.ro ? `<button class="wz-ad ${L.length ? "" : "z"}" aria-label="${dfull(k)}에 추가" data-w="zadd|${k}">${ic("plus", 22)}</button>` : ""}</div>`;
  const mini = (x, k, p) => `<button class="wz-mi ${x.done ? "dn" : k < TODAY ? "ms" : ""} ${Z.u === x.u ? "on" : ""}" data-u="${x.u}" ${!x.done && k >= TODAY && x.jm == null ? `data-drag="u|${x.u}"` : ""} style="--c:${cv(g9(x))}" data-w="zsel|${x.u}" aria-label="${dfull(k)}, ${nm9(x)} ${x.did || x.m}분"><b>${x.k === "str" ? "헬스" : x.jm != null ? "정모" : nm9(x)}</b><i>${x.did || x.m}</i></button>`;
  function week(pr) {
    const i = W9.i, ks = ks7(pr, i), off = pr.st !== "on", E = !off && W9.ed, [d, t, m] = wcnt(pr, i), act = !off && ks[6] >= TODAY, n = pr.W.length;
    let L = ks.map(dayL), pv = null, fw = "";
    if (E) {
      const r = quiet((g) => {
        const e = JSON.parse(JSON.stringify(W9.ed));
        A.es9(1);
        const D = ks.map(dayL).map((q) => JSON.parse(JSON.stringify(q)));
        return D;
      });
      pv = r;
      fw = quiet((g) => {
        A.es9(2);
        return (g().match(/주 \d번이면[^.]*/) || [""])[0].replace(/(\d+):(\d\d)$/, "$1분 $2초");
      });
    }
    if (off) {
      const R2 = P9.place(pr.W[i].R.map((r, j) => ({ ...r, j })), pr.p.days, { long: pr.p.long, nov: P9.novice(pr.p), first: !i });
      L = ks.map((k, j) => R2.filter((r) => r.d === j).map((r) => ({ ...r, k: "run", n: P9.NM[r.g], id: P9.LID[r.g], t: pr.p.t[j] || pr.p.t.all || "19:00", u: "", p0: P9.novice(pr.p) ? 1 : 0, done: pr.st === "done" ? 1 : 0, src: "p9" }))).map((q, d2) => [...q, ...(pr.W[i].H || []).filter((h) => h.d === d2).map((h) => ({ k: "str", id: h.id, n: SET(h.id).n, m: h.m, u: "", done: pr.st === "done" ? 1 : 0, src: "p9" }))]);
    }
    const V = pv || L, T = pv ? V.flat().filter((x) => x.src !== "p9" || T9.hit(pr, x)) : null, HR = [...pr.W[i].R, ...pr.W[i].H || []], nm = E ? T.length : off ? HR.length : t, mm = E ? T.reduce((s, x) => s + (x.done && x.did || x.m), 0) : off ? HR.reduce((s, r) => s + r.m, 0) : m;
    return `${!off && !E && W90.askBar ? W90.askBar() : ""}<div class="wz-wh"><button class="wz-ib" aria-label="앞 주" ${i ? "" : "disabled"} data-w="zwk|${i - 1}">${ic("back", 22)}</button><button class="wz-ib" aria-label="다음 주" ${i < n - 1 ? "" : "disabled"} data-w="zwk|${i + 1}">${ic("right", 22)}</button><h1>${i + 1}주차${pr.W[i].ez ? "<i>쉬어 가기</i>" : ""}</h1><p><span>${span(ks[0], ks[6])}</span><b>${T9.tot9(nm, mm)}</b>${d && !E && !off ? `<span>${d}번 함</span>` : ""}</p><span class="f1"></span>${E ? "" : act ? `<button class="wz-bt" ${a("ed9")}>${ic("cal", 20)}<span>이 주 변경</span></button>` : pr.st === "stop" ? `<button class="wz-bt go" ${a("go9", pr.id)}>${ic("play", 18)}<span>이어 가기</span></button>` : ""}</div>

<div class="wz-bd ${E ? "ed" : ""}"><div class="wz-hs">${ks.map((k) => dhead(k, E, pr)).join("")}</div><div class="wz-ds" id="wzds">${ks.map((k, j) => col(k, V[j], { ro: E || off, pv: E })).join("")}</div></div>
${E ? `<div class="wz-nx"><h3>지금</h3><div class="wz-nr">${ks.map((k, j) => `<div>${L[j].map((x) => mini(x, k)).join("")}</div>`).join("")}</div></div><div class="wz-ef"><button class="wz-bt go" ${a("es9", 1)}><span>${i + 1}주차만</span></button><button class="wz-bt" ${a("es9", 2)}><span>앞으로 계속</span></button><button class="wz-bt nb" ${a("ed9")}><span>취소</span></button><p>${fw}</p></div>` : off ? "" : `<div class="wz-nx">${[i + 1, i + 2].filter((j) => j < n).map((j, q) => {
      const s = ks7(pr, j), z = wcnt(pr, j);
      return `<div class="q${q}"><h3><button data-w="zwk|${j}">${j + 1}주차<small>${span(s[0], s[6])}</small></button><small>${hm9(z[2])}</small></h3><div class="wz-nr">${s.map((k) => `<div data-day="${k}">${dayL(k).map((x) => mini(x, k)).join("")}<span>${pd(k).getDate()}</span></div>`).join("")}</div></div>`;
    }).join("")}</div>`}`;
  }
  function detail(emp = "") {
    const f = Z.u && F9(Z.u);
    if (!f) return `<aside class="wz-d"><div class="wz-dv">${emp}</div></aside>`;
    const [k, , x] = f, old = U.o, past = k < TODAY;
    U.o = x.u;
    let h;
    try {
      h = row9(x, k, { day: 0, own: 0 });
    } finally {
      U.o = old;
    }
    const ed = !x.done && !past && x.jm == null;
    return `<aside class="wz-d ${Z.op ? "op" : ""}" aria-label="훈련 자세히"><div class="wz-dv" data-k="dv" style="--c:${cv(g9(x))}"><div class="wz-dt">${til(g9(x), 52)}<span class="f1"><small>${k === TODAY ? "오늘, " : ""}${dfull(k)}</small><h2>${nm9(x)}</h2></span><button class="wz-ib wz-dx" aria-label="닫기" data-w="zop">${ic("x", 22)}</button></div><p class="wz-src">${x.jm != null ? x.n : src9(x)}${x.done || past || !T9.tv(x) ? "" : `, ${T9.tv(x)}`}</p>${h}${past && !x.done && x.jm == null && !x.no ? `<div class="wz-sec">${wb("", "no9|" + x.u, "x", "못 함")}</div>` : ""}${ed ? `${Z.wd ? `<div class="wz-sec"><h3>다른 날</h3>${dgrid(mon(TODAY), 5, (q) => `${q < TODAY || q === k ? "disabled" : ""} ${a("m9", x.u, q)}`, (q) => q === k)}</div>` : ""}<div class="wz-sec"><h3>알림</h3>${QRT ? apick(x) + `<p class="wz-nt">${k === TODAY ? "QR로 담으면 휴대폰에서 울림" : "그날 QR로 담으면 울림"}</p>` : `${tpick(x.tu ? x.t : "", "tset9", x.u)}${x.tu ? `${apick(x)}<button class="n8-b" ${a("tno9", x.u)}>시각 없애기</button>` : ""}<p class="wz-nt">휴대폰에서 울려요</p>`}</div>` : ""}${x.jm != null ? `<div class="wz-sec">${wb("", "jmo|" + x.jm, "ppl", "정모 보기")}</div>` : ""}</div></aside>`;
  }
  X.zsel = (u) => {
    Z.u = u;
    Z.wd = 0;
    Z.op = NW() ? 1 : 0;
    Z.it = null;
    re();
    const d = $(".wz-d .wz-dv");
    d && (d.scrollTop = 0);
  };
  X.zop = () => {
    Z.op = 0;
    re();
  };
  for (const [n, f] of [["t9", (u) => {
    closeSheet();
    if (Z.u !== u || NW() && !Z.op) {
      Z.u = u;
      Z.op = 1;
    }
    re();
    const v = $(".wz-d .wz-dv"), h = v && [...v.querySelectorAll("h2,h3,b")].find((e) => e.textContent.trim() === "알림");
    if (h) {
      v.scrollTop += h.getBoundingClientRect().top - v.getBoundingClientRect().top - 12;
      h.parentElement.animate && !matchMedia("(prefers-reduced-motion:reduce)").matches && h.animate([{ color: "var(--act)" }, {}], 900);
    }
  }], ["wd9", (u) => {
    closeSheet();
    Z.wd = Z.u === u ? !Z.wd : 1;
    Z.u = u;
    re();
    const e = $(".wz-sec");
    e && Z.wd && e.scrollIntoView({ block: "nearest" });
  }], ["o9", (u) => X.zsel(u)]]) {
    const o = A[n];
    A[n] = (u) => on() && (tab === "train" || tab === "play") ? f(u) : o(u);
  }
  {
    const o = A.wk9;
    A.wk9 = (id, i) => {
      if (!on()) return o(id, i);
      const pr = pr9(+id);
      W9.id = +id;
      W9.i = i != null ? +i : pr.st === "on" ? wkN(pr) : pr.at || 0;
      W9.ed = null;
      Z.u = null;
      Z.op = 0;
      TS.t = "prog";
      tab = "train";
      stack = [{ n: "train", p: {} }];
      paint("");
    };
  }
  {
    const o = A.ed9;
    A.ed9 = () => {
      Z.op = 0;
      o();
    };
  }
  function progW() {
    let pr = pr9(W9.id);
    if (!pr) {
      pr = on9() || st9().L.find((x) => x.st === "wait" || x.st === "stop");
      if (!pr) return null;
      W9.id = pr.id;
      W9.i = pr.st === "on" ? wkN(pr) : pr.at || 0;
      W9.ed = null;
    }
    W9.i = Math.min(W9.i, pr.W.length - 1);
    if (!Z.u || !F9(Z.u) || !Z.pick && 0) {
      const ks = ks7(pr, W9.i), L = ks.flatMap((k) => dayL(k).map((x) => [k, x])), q = L.find(([k, x]) => !x.done && k >= TODAY) || L.at(-1);
      Z.u = q ? q[1].u : null;
    }
    const c = wkN(pr), [d, t] = wcnt(pr, c), o = on9();
    return `<div class="wz pg ${W9.ed ? "edt" : ""}">${head(`${o && o.id !== pr.id ? wb("", "zpr|" + o.id, "repeat", o.name + "으로") : ""}${TB() ? `<button class="wz-bt" ${a("new9")}>${ic("flag", 20)}<span>새 프로그램</span></button><button class="wz-bt" ${a("my9")}>${ic("pen", 20)}<span>직접 짜기</span></button>${st9().L.length > 1 ? `<button class="wz-bt" data-w="zoth"><span>프로그램 목록 ${st9().L.length - 1}</span></button>` : ""}` : ""}`)}<div class="wz-b ${LS() ? "ls" : ""}"><aside class="wz-l"><div class="wz-lh"><h2>${pr.name}</h2><p>${pr.st === "on" ? `${pr.W.length}주 중 <b>${c + 1}주차</b>, ${t}번 중 ${d}번 함` : pr.st === "wait" ? `${md(pd(pr.start))} 시작` : pr.st === "stop" ? `${pr.at + 1}주차에 멈춤` : pr.res || "끝냄"}</p><button class="wz-ib" aria-label="멈추기, 끝내기" ${a("pm9", pr.id)}>${ic("more", 22)}</button></div>${ladder(pr)}<div class="wz-lf"><div class="wz-two"><button ${a("new9")}>${ic("flag", 22)}<b>새 프로그램</b></button><button ${a("my9")}>${ic("pen", 22)}<b>직접 짜기</b></button></div>${others()}</div></aside><section class="wz-c">${week(pr)}</section>${pr.st === "on" && !W9.ed ? `<div class="wz-dim ${Z.op ? "on" : ""}" data-w="zop"></div>${detail()}` : '<aside class="wz-d z"></aside>'}</div></div>`;
  }
  const RC0 = {};
  const rec = () => {
    for (const k in RC0) delete RC0[k];
    const w = $("#wm");
    if (!w) return;
    w.querySelectorAll(".wz-cd[data-u]").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (e.dataset.u) RC0[e.dataset.u] = [r.left, r.top, r.height];
    });
    if (LS() !== Z.lsw) {
      Z.lsw = LS();
    }
    Z.bars = [...w.querySelectorAll(".wz-wk")].map((e) => [...e.querySelectorAll(".wz-bar i")].map((i) => i.style.getPropertyValue("--p")));
  };
  const rm_ = matchMedia("(prefers-reduced-motion:reduce)");
  const fit = () => {
    const e = $("#wzds");
    if (!e) return;
    if (e.closest(".ls")) {
      const w = e.clientWidth - 160 - 60, m = Math.max(60, ...[...e.querySelectorAll(".wz-cd")].map((c) => +c.style.getPropertyValue("--m")));
      Z.pm = Math.max(0.6, (w - 250) / m);
      e.style.setProperty("--pm", Z.pm.toFixed(3) + "px");
      return;
    }
    const H = e.clientHeight - 10, cs = [...e.children];
    let mm = 60, base = 0;
    cs.forEach((c) => {
      const q = [...c.querySelectorAll(".wz-cd")];
      const s = q.reduce((v, z) => v + +z.style.getPropertyValue("--m"), 0);
      if (s > mm) mm = s;
      base = Math.max(base, q.length);
    });
    const b = innerWidth >= 1680 ? 118 : 104;
    e.style.setProperty("--b", b + "px");
    e.style.setProperty("--pm", Math.max(0.35, Math.min(2.6, (H - Math.max(1, base) * (b + 6) - 40) / mm)).toFixed(3) + "px");
    Z.pm = +e.style.getPropertyValue("--pm").replace("px", "");
  };
  const after = () => {
    fit();
    const w = $("#wm");
    if (rm_.matches || Z.nf) {
      Z.nf = 0;
      return;
    }
    w.querySelectorAll(".wz-cd[data-u]").forEach((e) => {
      const o = RC0[e.dataset.u];
      if (!o) return;
      const r = e.getBoundingClientRect(), dx = o[0] - r.left, dy = o[1] - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 3 && Math.abs(dy) < 900) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" });
      else if (Math.abs(o[2] - r.height) > 3) e.animate([{ height: o[2] + "px" }, { height: r.height + "px" }], { duration: 200, easing: "ease-out" });
    });
    const B = Z.bars;
    if (B && B.length) w.querySelectorAll(".wz-wk").forEach((e, i) => e.querySelectorAll(".wz-bar i").forEach((s, j) => {
      const o = B[i] && B[i][j], n = s.style.getPropertyValue("--p");
      if (o != null && o !== n) {
        s.style.setProperty("--p", o);
        s.offsetWidth;
        s.classList.add("an");
        s.style.setProperty("--p", n);
      }
    }));
  };
  const T0_ = WM.train, N0_ = WN.train;
  WM.train = (p) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (!TBS.some((x) => x[0] === TS.t)) TS.t = "prog";
    rec();
    if (TS.t === "prog") {
      const h = progW();
      if (h) return h;
      return W90.newW(1);
    }
    if (TS.t === "cal" && Z.cal) return Z.cal();
    if (TS.t === "run" && Z.run) return Z.run();
    if (TS.t === "str" && Z.str) return Z.str();
    return Z.cal ? Z.cal() : T0_(p);
  };
  WN.train = (w, p) => {
    after();
    const o = $(".wz-wk.on");
    if (o) {
      const b = o.parentElement;
      if (o.offsetTop < b.scrollTop || o.offsetTop + o.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTop = o.offsetTop - b.clientHeight / 2;
      if (TB() && b.scrollWidth > b.clientWidth + 4) b.scrollLeft = o.offsetLeft - b.clientWidth / 2 + 40;
    }
    (Z.aft || []).forEach((f) => f(w));
  };
  const dt = {};
  const tip = (t, v, c) => {
    let e = dt.tip;
    if (!e) {
      e = dt.tip = document.createElement("div");
      e.className = "wz-tip";
      app.append(e);
    }
    e.className = "wz-tip " + (c ? "t98" + c : "");
    e.textContent = t;
    e.style.display = t ? "block" : "none";
    if (v) {
      const r = app.getBoundingClientRect(), w = e.offsetWidth;
      e.style.transform = `translate(${Math.max(8, Math.min(v.clientX - r.left + 18, r.width - w - 12))}px,${Math.max(8, v.clientY - r.top - 46)}px)`;
    }
  };
  const LGW = (x, k) => x.lg && ks7({ start: k }, 0).some((q) => runs(q, x.u).some((y) => y.lg && !y.done));
  const judge = (x, k, from) => {
    if (k < TODAY) return ["no", ""];
    if (k === from) return ["me", ""];
    const r = x.k === "run" ? runs(k, x.u).filter((y) => !y.done) : [], s = risk(x, k);
    if (s) return ["rk", s];
    if (LGW(x, k) && !r.some((y) => y.lg)) return ["rk", "그 주에 오래 달리기가 있어요"];
    if (r.length) return ["sw", from && from >= TODAY && r[0].jm == null ? `${nm9(r[0])}${(nm9(r[0]).charCodeAt(nm9(r[0]).length - 1) - 44032) % 28 ? "과" : "와"} 바꾸기` : `${nm9(r[0])} 대신`];
    return ["ok", dl(k) + "로"];
  };
  const drop = (x, k, from) => {
    if (W90.drop8) return W90.drop8(x, k, from);
    Z.u = x.u;
    const r = x.k === "run" ? runs(k, x.u).filter((y) => !y.done && y.jm == null) : [];
    if (from >= TODAY && r.length === 1 && x.k === "run") return A.sw9(x.u, r[0].u);
    A.m9(x.u, k);
  };
  {
    const o = A.sw9;
    A.sw9 = (u, v, ok) => {
      const p = v != null && F9(u), q = p && F9(v);
      if (!q) return o(u, v, ok);
      closeSheet();
      const x = p[2], y = q[2], s = snap(), kx = p[0], ky = q[0], sw = (z, k) => {
        const pr = z.src === "p9" && pr9(z.pid);
        if (pr) z.wk = Math.max(0, Math.min(pr.W.length - 1, Math.floor((diff(k) - diff(mon(pr.start))) / 7)));
      };
      Plan.d[kx].splice(Plan.d[kx].indexOf(x), 1);
      Plan.d[ky].splice(Plan.d[ky].indexOf(y), 1);
      Plan.d[ky].push(x);
      Plan.d[kx].push(y);
      [x.t, y.t] = [y.t, x.t];
      sw(x, ky);
      sw(y, kx);
      x.hd = y.hd = 1;
      const r = risk(x, ky) || risk(y, kx);
      if (r && !ok) {
        undo(s)();
        const f = safe(F9(u)[2], kd(1));
        return sheet(`<div class="p s9"><h2 class="h2">${nm9(x)}, 어디로</h2><p>${r}</p>${f ? opt(dfull(f), "하루 떨어진 빈 날", a("mg9", u, f), 1) : ""}${opt("그래도 바꾸기", `${dl(kx)}, ${dl(ky)}`, a("sw9", u, v, 1))}</div>`);
      }
      guard();
      tsort();
      redo();
      say9(`${dl(ky)} ${nm9(x)}, ${dl(kx)} ${nm9(y)}`, undo(s));
    };
  }
  const paintT = (x) => {
    $("#wm").querySelectorAll("[data-day]").forEach((e) => {
      const j = judge(x, e.dataset.day, dt.from)[0];
      e.classList.add("j-" + j);
    });
  }, clrT = () => $("#wm").querySelectorAll("[data-day],[data-wk]").forEach((e) => e.classList.remove("j-ok", "j-sw", "j-rk", "j-no", "j-me", "ov"));
  function ghost(s, x) {
    const g = document.createElement("div");
    g.className = "wz-gh";
    g.style.setProperty("--c", cv(g9(x)));
    g.innerHTML = `${til(g9(x), 28)}<b>${nm9(x)}</b><i>${x.m}분</i>`;
    app.append(g);
    return g;
  }
  Z.libx = () => null;
  document.addEventListener("pointerdown", (e) => {
    if (!on() || e.button || !e.target.closest("#wm")) return;
    const rz = e.target.closest("[data-rz]");
    if (rz) return resize(e, rz);
    const s = e.target.closest("[data-drag]");
    if (!s || W9.ed) return Z.pdn && Z.pdn(e);
    const x0 = e.clientX, y0 = e.clientY, tc = e.pointerType !== "mouse", [ty, ...q] = s.dataset.drag.split("|");
    let g = null, hold = !tc, to = null, x = null, last = e;
    const ht = tc && setTimeout(() => {
      hold = true;
      navigator.vibrate && navigator.vibrate(12);
      begin(last);
    }, 250), tm = (v) => {
      if (hold && v.cancelable) v.preventDefault();
    };
    if (tc) addEventListener("touchmove", tm, { passive: false });
    const begin = (v) => {
      if (ty === "u") {
        const f = F9(q[0]);
        x = f[2];
        dt.from = f[0];
      } else if (ty === "lib") {
        x = Z.libx(q.join("|"));
        dt.from = null;
      } else if (ty === "wk") {
        x = { wk: q[0] };
      } else if (ty === "my" || ty === "myg") {
        x = Z.myx(ty, q[0]);
        dt.from = null;
      }
      if (!x) return;
      if (ty === "wk") {
        g = document.createElement("div");
        g.className = "wz-gh";
        g.innerHTML = `${ic("repeat", 20)}<b>${s.dataset.nm}</b>`;
        app.append(g);
      } else {
        g = ghost(s, x);
        ty[0] !== "m" && paintT(x);
      }
      W90.prx && W90.prx();
      s.classList.add("wz-hd");
      app.classList.add("wz-dg");
      mv(v);
    };
    const mv = (v) => {
      last = v;
      if (!g) {
        if (Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return;
        if (!hold) return end();
        begin(v);
        return;
      }
      v.preventDefault && v.preventDefault();
      const r = app.getBoundingClientRect();
      g.style.transform = `translate(${Math.min(v.clientX - r.left + 10, r.width - g.offsetWidth - 8)}px,${v.clientY - r.top + 8}px)`;
      const el = document.elementFromPoint(v.clientX, v.clientY), d = el && el.closest("[data-day]"), w = el && el.closest("[data-wk],[data-wd]"), wl = el && el.closest("[data-wl]");
      let k = null, t = null;
      if (ty[0] === "m") {
        const q2 = el && el.closest("[data-md]");
        if (q2) {
          t = q2;
          k = q2.dataset.md;
        }
      } else if (ty === "wk") {
        t = wl;
        k = wl && wl.dataset.wl;
      } else if (d) {
        t = d;
        k = d.dataset.day;
      } else if (ty === "lib" && el && el.closest('.wz-sh [data-a^="ds9|"]')) {
        t = el.closest("[data-a]");
        k = t.dataset.a.split("|")[1];
      } else if (w && ty === "u") {
        t = w;
        k = kn(w.dataset.wd, dw(dt.from));
      }
      if (t !== (to && to[0])) {
        to && to[0].classList.remove("ov");
        t && t.classList.add("ov");
      }
      to = t ? [t, k] : null;
      if (ty === "wk") return tip(k && k >= mon(TODAY) && k !== x.wk ? "이 주에도 똑같이" : "", v);
      if (!k) return tip("");
      if (ty[0] === "m") return tip(K7[k] + "요일", v);
      const j = judge(x, k, dt.from);
      if (ty === "u" && j[0] !== "no" && j[0] !== "me" && x.src === "p9" && x.k === "run" && mon(k) === mon(dt.from)) {
        const q2 = W90.pre8("d" + x.u + k, () => W90.drop8(x, k, dt.from));
        return tip(q2 || j[1], v, j[0] === "rk" ? "" : j[0]);
      }
      tip(w && j[0] !== "no" ? `${dl(k)} ${md(pd(k))}${j[0] === "ok" ? "" : ", " + j[1]}` : j[1], v, j[0]);
    };
    const end = () => {
      clearTimeout(ht);
      removeEventListener("touchmove", tm);
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", end);
      removeEventListener("keydown", esc_, true);
      s.classList.remove("wz-hd");
      if (g) {
        g.remove();
        app.classList.remove("wz-dg");
        clrT();
        tip("");
        dt.no = 1;
        setTimeout(() => dt.no = 0, 60);
      }
      g = null;
    };
    const esc_ = (v) => {
      if (v.key === "Escape") {
        v.preventDefault();
        v.stopPropagation();
        to = null;
        end();
      }
    };
    const up = () => {
      const t = to, h = g;
      end();
      if (!h || !t) return;
      const k = t[1];
      if (ty === "wk") {
        if (k !== x.wk && k >= mon(TODAY)) A.cg9(x.wk, k);
        return;
      }
      if (ty[0] === "m") return Z.mydrop(ty, q[0], k);
      if (k < TODAY || k === dt.from) return;
      if (ty === "lib") return Z.put && Z.put(x, [k], 1);
      drop(x, k, dt.from);
    };
    addEventListener("pointermove", mv, { passive: false });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", end);
    addEventListener("keydown", esc_, true);
  });
  document.addEventListener("click", (e) => {
    if (dt.no && on()) {
      e.stopPropagation();
      e.preventDefault();
      dt.no = 0;
    }
  }, true);
  function resize(e, h) {
    e.preventDefault();
    const u = h.dataset.rz, c = h.closest(".wz-cd"), my = Z.myrz && Z.myrz(u), f = my ? null : F9(u), m0 = my ? my.m : f[2].m, hz = !!h.closest(".ls"), y0 = hz ? e.clientX : e.clientY, pm = Z.pm8 || 1.6, H0 = c.getBoundingClientRect()[hz ? "width" : "height"], lb = c.querySelector(".wz-cm b"), bar = $(`[data-su="${u}"]`), mx = Z.mins ? Math.max(...Z.mins.M, 60) : 1;
    let m = m0, pt = null, ph_ = 0;
    W90.prx && W90.prx();
    c.classList.add("rs");
    app.classList.add("wz-rs");
    const tm = (v) => v.cancelable && v.preventDefault();
    addEventListener("touchmove", tm, { passive: false });
    const mv = (v) => {
      m = Math.max(10, Math.min(360, Math.round((m0 + ((hz ? v.clientX : v.clientY) - y0) / pm) / 5) * 5));
      c.style.setProperty("--m", m);
      c.style[hz ? "width" : "height"] = Math.max(hz ? 170 : 70, H0 + (m - m0) * pm) + "px";
      lb.innerHTML = `${m !== m0 ? `<s>${m0}</s> ` : ""}${m}<small>분</small>`;
      tip(m + "분" + (pt && pt[0] === m ? pt[1] : ""), v);
      if (!my && f[2].src === "p9" && W90.pre8) {
        clearTimeout(ph_);
        const m1 = m;
        ph_ = setTimeout(() => {
          const q = W90.pre8("r" + u + m1, () => A.min9(u, m1));
          pt = [m1, q ? ", " + q : ""];
          if (m === m1) tip(m + "분" + pt[1], v);
        }, 90);
      }
    }, end = (ok) => {
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cx);
      removeEventListener("touchmove", tm);
      removeEventListener("keydown", es, true);
      clearTimeout(ph_);
      app.classList.remove("wz-rs");
      tip("");
      dt.no = 1;
      setTimeout(() => dt.no = 0, 60);
      Z.nf = 1;
      if (ok && m !== m0) {
        if (my) my.set(m);
        else {
          Z.u = u;
          A.min9(u, m);
        }
      } else re();
    }, up = () => end(1), cx = () => end(0), es = (v) => {
      if (v.key === "Escape") {
        v.preventDefault();
        v.stopPropagation();
        end(0);
      }
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cx);
    addEventListener("keydown", es, true);
  }
  const seq = () => Object.keys(Plan.d).sort().flatMap((k) => dayL(k).map((x) => [k, x]));
  const showU = (u) => {
    const f = F9(u);
    if (!f) return;
    Z.u = u;
    Z.it = null;
    if (TS.t === "prog") {
      const pr = pr9(W9.id);
      if (pr) {
        const i = Math.floor((diff(f[0]) - diff(mon(pr.start))) / 7);
        if (i >= 0 && i < pr.W.length) W9.i = i;
      }
    } else if (TS.t === "cal") {
      TS.cd = f[0];
      TS.cm = null;
      Z.sel = [];
    }
    re();
  };
  window.addEventListener("keydown", (e) => {
    if (!on() || tab !== "train" && tab !== "play") return;
    const ae = document.activeElement, t = /INPUT|TEXTAREA|SELECT/.test(ae?.tagName || "") && ae.type !== "range";
    if (t) return;
    const ly = $("#layer").innerHTML, stop = () => {
      e.preventDefault();
      e.stopPropagation();
    }, md_ = e.metaKey || e.ctrlKey;
    if (md_ && e.key.toLowerCase() === "z" && !e.shiftKey) {
      stop();
      return X.zun();
    }
    if (ly) return;
    if (e.key === "?") {
      stop();
      return X.zkey();
    }
    if (e.key === "Escape") {
      if (Z.op || W9.ed || Z.sel.length || Z.dr) {
        stop();
        Z.op = 0;
        W9.ed = null;
        Z.sel = [];
        Z.dr = 0;
        re();
      }
      return;
    }
    if (ae?.type === "range" || W9.ed || stack.length > 1) return;
    const f = Z.u && F9(Z.u), ar = /Arrow(Left|Right)/.test(e.key), d = e.key === "ArrowRight" ? 1 : -1;
    if (ar && e.shiftKey && !md_ && !e.altKey) {
      stop();
      if (f && !f[2].done && f[2].jm == null) {
        const k = kn(f[0], d);
        if (k >= TODAY) drop(f[2], k, f[0]);
      }
      return;
    }
    if (md_ || e.altKey) return;
    if (ar) {
      stop();
      const L = seq(), i = L.findIndex((q) => q[1].u === Z.u), n = i < 0 ? L.findIndex((q) => q[0] >= (TS.t === "cal" ? TS.cd : TODAY)) : i + d;
      if (L[n]) showU(L[n][1].u);
      return;
    }
    if (TS.t === "prog" && (/^[\[\]]$/.test(e.key) || /Arrow(Up|Down)/.test(e.key))) {
      const pr = pr9(W9.id);
      if (!pr) return;
      stop();
      const i = W9.i + (e.key === "]" || e.key === "ArrowDown" ? 1 : -1);
      if (i >= 0 && i < pr.W.length) X.zwk(i);
      return;
    }
    if (TS.t === "cal" && /^[\[\]]$/.test(e.key)) {
      stop();
      return A.cmv(e.key === "]" ? 1 : -1);
    }
    if (e.key === "Enter" && f && !ae?.closest("button,a,[tabindex]")) {
      stop();
      Z.op = NW() ? 1 : 0;
      re();
      $(".wz-d button:not([disabled])")?.focus();
      return;
    }
    if (!f || f[2].done || f[2].jm != null || f[0] < TODAY) return;
    if ((e.key === "+" || e.key === "=" || e.key === "-" || e.key === "−") && !"zy".includes(f[2].g || "-")) {
      stop();
      A.min9(f[2].u, f[2].m + (e.key === "-" || e.key === "−" ? -5 : 5));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      stop();
      const L = seq(), i = L.findIndex((q) => q[1].u === Z.u), n = L[i + 1] || L[i - 1];
      A.x9(f[2].u);
      if (n) showU(n[1].u);
    }
  }, true);
  const NV = [["today", "오늘", "sun"], ["train", "훈련", "cal"], ["play", "시작", "play"], ["race", "대회", "flag"], ["course", "코스", "route"], ["meet", "모임", "ppl"]];
  const rail2 = () => {
    const e = $("#rail");
    if (!e || !on() || e.dataset.z === e.innerHTML.length + "") return;
    const me = stack.some((x) => x.n === "me"), n = me ? "" : tab === "find" ? FT.t === "course" ? "course" : "race" : tab, un = TKR.reduce((s, x) => s + x.u, 0), L = dayL(TODAY).filter((x) => !x.done).length;
    e.innerHTML = `<button class="rlg" aria-label="로봄 첫 화면" data-w="nav|today"><img src="img/runner.webp" alt="" onerror="this.outerHTML='<b>로봄</b>'"></button>${NV.map(([k, t, i]) => `<button class="rb ${k === "play" ? "wz-pl" : ""} ${n === k ? "on" : ""}" ${n === k ? 'aria-current="page"' : ""} data-w="nav|${k}" ${k === "play" && L ? `aria-label="시작, 오늘 할 것 ${L}개"` : ""}><i>${ic(i, k === "play" ? 26 : 24, k === "play")}${k === "meet" && un ? `<em class="n">${un}</em>` : ""}${k === "play" && L ? `<em class="n">${L}</em>` : ""}</i>${t}</button>`).join("")}`;
    e.dataset.z = e.innerHTML.length;
  };
  {
    const p0 = paint;
    paint = (an) => {
      p0(an);
      if (on()) {
        app.dataset.tab = tab;
        W90.rl8 ? W90.rl8() : rail2();
      }
    };
  }
  const mo = new MutationObserver(() => W90.rl8 ? W90.rl8() : rail2()), seeR = () => {
    const e = $("#rail");
    if (e && !e.dataset.mo) {
      e.dataset.mo = 1;
      mo.observe(e, { childList: true });
    }
  };
  {
    const s0 = WIDE.set;
    WIDE.set = (v) => {
      s0(v);
      seeR();
      v && (W90.rl8 ? W90.rl8() : rail2());
    };
  }
  {
    const n0 = X.nav;
    X.nav = (k) => {
      Z.op = 0;
      if (k === "train") {
        W9.id = null;
        W9.ed = null;
        Z.u = null;
      }
      if (k === "play") return tabgo("play", "play");
      n0(k);
    };
  }
  R.play = () => "";
  addEventListener("resize", () => on() && (clearTimeout(Z.rt), Z.rt = setTimeout(fit, 200)));
  window.W90 = { eat: () => {
    dt.no = 1;
    setTimeout(() => dt.no = 0, 60);
  }, LS, cw, QRT, showU, judge, others, dt, fit, Z, quiet, head, wb, card, mini, col, dayL, detail, wxd, wxi, week, ladder, rec, after, fit, UN, TB, NW, re2: () => re() };
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, quiet, head, wb, mini, dayL, detail, wxd, wxi, rec, after, TB, NW, QRT } = W90, { pr9, on9, st9, g9, nm9, cv, til, tl, dl, dfull, span, hm9, sqs, sqb, lines, key9, risk, runs, snap, undo, redo, say9, wkS, wkN, kn, kd, dw, mon, tsort, fill9, strip, K7, F9, add9, me9 } = T9, DK = P9.DK;
  const T = (h) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    return t.content;
  }, M = K9.M, gl = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60);
    return (h ? h + "시간 " : "") + (m ? m + "분" : "") + (x ? " " + x + "초" : "");
  };
  const real = (p) => K9.real ? K9.real(p) : !p.now && p.can < 30 ? { ...p, now: 0 } : !p.now && p.aim !== "go" ? { ...p, now: Math.round(P9.tm(P9.DM[p.dist], 30)), est: 1, max: Math.max(30, p.max) } : p.aim === "go" ? { ...p, now: 0 } : { ...p, can: Math.max(30, p.can) };
  const st0 = (p) => K9.st0 ? K9.st0(p) : p.race ? kn(mon(TODAY), 7) : p.st === 1 ? TODAY : p.st === 2 && on9() ? kn(wkS(on9(), on9().W.length - 1), 7) : kn(mon(TODAY), 7);
  const SHN = { w: "달리기와 걷기", e: "편하게", l: "오래", t: "꾸준히", f: "빠르게", h: "언덕", r: "대회", z: "기록", y: "완주" };
  const new0 = A.new9;
  let q98 = 0;
  {
    let v = window.PG5;
    Object.defineProperty(window, "PG5", { configurable: true, get() {
      if (q98) {
        q98 = 0;
        return null;
      }
      return v;
    }, set(x) {
      v = x;
    } });
  }
  function steps() {
    return steps9();
  }
  function steps9() {
    return quiet(() => {
      if (!M.p) new0();
      if (!M.p.aim && !Z.aim0) {
        Z.aim0 = 1;
        A.aim9((S.me9 || {}).now ? "time" : "go");
      }
      const H = [];
      for (let i = 0; i < 4; i++) {
        if (i) {
          M.q = i - 1;
          A.qn9();
        }
        M.q = i;
        q98 = 1;
        const t = T(R.new9());
        q98 = 0;
        const b = t.querySelector(".pg9");
        b.querySelectorAll(".nb9").forEach((e) => e.remove());
        H.push(b);
      }
      M.q = 0;
      return H;
    });
  }
  const ans = (p) => [p.aim === "time" ? `${DK[p.dist]} 기록 줄이기` : p.aim === "go" ? "달리기 시작" : p.race ? p.race.n : p.aim === "race" ? "대회" : `${DK[p.dist]} 완주`, `${p.now && p.kn && p.aim !== "go" ? `${DK[p.dist]} ${gl(p.now)}` : p.can === 1 ? "처음" : `안 쉬고 ${p.can}분`}, 주 ${p.n}번`, `${p.weeks}주${p.aim === "time" ? ", 목표 " + gl(p.goal) : ""}`, `${(p.days || []).map((d) => K7[d]).join(" ")}`];
  const NM4 = ["목표", "지금", "몇 주", "언제"];
  function cards(p, rp) {
    if (p.race) return "";
    const L = P9.wksOf(rp), time = p.aim === "time", D = L.map((w) => {
      const no = P9.okW(rp, w), W2 = no ? null : P9.weeks({ ...rp, weeks: w });
      return { w, no, W: W2 && !W2.no ? W2.W : null, e: time && !no ? P9.est(rp, w) : 0, ln: time && !no ? P9.lane({ ...rp, weeks: w }) : 0 };
    }), mx = Math.max(60, ...D.flatMap((d) => (d.W || []).map((w) => w.R.reduce((s, r) => s + r.m, 0)))), ml = Math.max(...L);
    return `<section class="wz-cp"><h3>몇 주</h3><div style="--n:${L.length}">${D.map((d) => {
      const S2 = (d.W || []).map((w) => w.R.reduce((s, r) => s + r.m, 0)), lg = Math.max(0, ...(d.W || []).flatMap((w) => w.R.filter((r) => r.lg).map((r) => r.m)));
      return `<button class="${p.weeks === d.w ? "on" : ""} ${d.no ? "no" : ""}" aria-pressed="${p.weeks === d.w}" ${a("w9", d.w)}><b>${d.w}주</b>${d.no ? `<small>${d.no}</small>` : `<strong>${time ? P9.hms(d.e.lo) : `${lg}분`}</strong><small>${time ? ["보통", "도전", "어려움"][d.ln] : "가장 긴 달리기"}</small><span class="wz-mb">${d.W.map((w, i) => `<i style="height:${(S2[i] / mx * 100).toFixed(1)}%"><u style="height:${((w.R.find((r) => r.lg) || { m: 0 }).m / S2[i] * 100).toFixed(0)}%"></u></i>`).join("")}</span><small>한 주 ${hm9(Math.max(...S2))}</small>`}</button>`;
    }).join("")}</div></section>`;
  }
  function sched(p, rp, W2) {
    const s = st0(p), nov = P9.novice(rp), mxl = p.long || [];
    return `<section class="wz-sc"><h3>전체 일정</h3><div class="wz-tb"><div class="wz-tr h"><span></span>${[...K7].map((x, d) => {
      const on = p.days.includes(d), lg = mxl.includes(d);
      return `<span class="${on ? "on" : ""}"><button class="wz-td1" aria-pressed="${on}" aria-label="${x}요일" ${a("kd9", d)}>${x}</button>${on ? `<button class="wz-lg1 ${lg ? "on" : ""}" aria-pressed="${lg}" aria-label="${x}요일에 오래" ${a("lg9", d)}>오래</button>` : ""}</span>`;
    }).join("")}<span></span></div>${W2.map((w, i) => {
      const R2 = P9.place(w.R.map((r, j) => ({ ...r, j })), p.days, { long: p.long, nov, first: !i }), k = kn(mon(s), 7 * i);
      return `<div class="wz-tr"><span class="wz-t0"><b>${i + 1}주차</b><small>${w.ez ? "쉬어 가기" : md(pd(k))}</small></span>${[0, 1, 2, 3, 4, 5, 6].map((d) => `<span>${R2.filter((r) => r.d === d).map((r) => `<button style="--c:${cv(r.g)}" data-w="zpk|${i}|${d}" data-pk="${i}.${d}"><b>${p.race && r.g === "y" ? "대회" : SHN[r.g]}</b><i>${r.m}</i></button>`).join("")}</span>`).join("")}<span class="wz-t9">${hm9(w.R.reduce((q, r) => q + r.m, 0))}</span></div>`;
    }).join("")}</div></section>`;
  }
  function newW(root) {
    const H = steps(), p = M.p, rp = real(p), z = P9.weeks(rp), W2 = z.W || [], s = st0(p), t = T("");
    const q2 = H[2], gr = q2.querySelector("#gr9"), grh = gr ? gr.outerHTML : "";
    q2.querySelectorAll(".aw9,.wc9,#gr9").forEach((e2) => {
      const h = e2.previousElementSibling;
      if (h && h.classList.contains("h9")) h.remove();
      e2.remove();
    });
    q2.querySelectorAll(".h9").forEach((e2) => /전체 일정|^몇 주/.test(e2.textContent) && e2.remove());
    const sm = H[3].querySelector(".sm99");
    sm && sm.remove();
    const e = p.aim === "time" ? P9.est(rp, p.weeks, p.days.length) : 0, ok = p.aim && (p.aim !== "race" || p.race) && !z.no && p.days.length, nar = innerWidth < 1200 || W90.LS(), A4 = ans(p);
    Z.nq = Z.nq ?? 0;
    Z.W = W2;
    Z.rp = rp;
    const end = p.race ? md(pd(p.race.d)) : md(pd(kn(mon(s), W2.length * 7 - 1)));
    return `<div class="wz nw ${nar ? "nar" : ""}">${head("")}<div class="wz-nb">${root ? "" : `<button class="wz-ib" aria-label="뒤로" ${a("back")}>${ic("back", 22)}</button>`}<h1>${p.aim === "time" ? `${DK[p.dist]} ${gl(p.goal)}` : A4[0]}</h1><p><b>${W2.length || p.weeks}주, 주 ${p.days.length}번</b>${e ? `<span>될 기록 <b>${P9.hms(e.lo)}</b></span>` : ""}<span>${md(pd(s))} 시작, ${end} ${p.race ? "대회" : "끝"}</span></p><span class="f1"></span><button class="wz-bt go" ${ok ? "" : "disabled"} ${a("mk99")}>${ic("play", 18)}<span>시작</span></button></div><div class="wz-n2" ${nar ? 'data-k="nall"' : ""}><div class="wz-nq" ${nar ? "" : 'data-k="nq"'}>${H.map((b, i) => {
      const op = !nar || Z.nq === i;
      return `<section class="wz-q ${op ? "op" : ""}">${nar ? `<button class="wz-qh" aria-expanded="${op}" data-w="znq|${i}"><i>${i + 1}</i><b>${NM4[i]}</b><span>${A4[i]}</span>${ic(op ? "up" : "down", 20)}</button>` : `<div class="wz-qh"><i>${i + 1}</i><b>${NM4[i]}</b></div>`}${op ? `<div class="pg9 nw9">${b.innerHTML}</div>${nar && i === 2 ? cards(p, rp) : ""}` : ""}</section>`;
    }).join("")}</div><div class="wz-np" ${nar ? "" : 'data-k="np"'}>${z.no ? `<p class="wa9">${ic("alert", 18)}<span>${z.no}</span></p>` : ""}${nar ? "" : cards(p, rp)}${grh ? `<section class="wz-gr"><h3>될 기록</h3>${grh}</section>` : ""}${W2.length ? sched(p, rp, W2) : ""}</div></div></div>`;
  }
  X.znq = (i) => {
    Z.nq = Z.nq === +i ? -1 : +i;
    re();
  };
  X.zpk = (i, d, btn) => {
    const b = $(`[data-pk="${i}.${d}"]`), o = $(".wz-pop");
    if (o) {
      const k = o.dataset.k0;
      o.remove();
      if (k === i + "." + d) return;
    }
    const p = M.p, r = P9.place(Z.W[i].R.map((r2, j) => ({ ...r2, j })), p.days, { long: p.long, nov: P9.novice(Z.rp), first: !+i }).find((r2) => r2.d === +d), x = { k: "run", g: r.g, m: r.m, i: r.i, run: r.run, p0: P9.novice(Z.rp) ? 1 : 0, n: P9.NM[r.g], id: P9.LID[r.g] }, e = document.createElement("div"), w = P9.WHY[r.g];
    e.className = "wz-pop";
    e.dataset.k0 = i + "." + d;
    e.style.setProperty("--c", cv(r.g));
    e.innerHTML = `<div class="wz-dt">${til(r.g, 44)}<span class="f1"><small>${+i + 1}주차 ${K7[d]}요일</small><h2>${P9.NM[r.g]} ${r.m}분</h2></span></div>${sqb(x)}${lines(x)}${w ? `<p class="w9">${w[0]}<br><b>${w[1]}</b></p>` : ""}`;
    app.append(e);
    const q = b.getBoundingClientRect(), R2 = app.getBoundingClientRect(), h = e.offsetHeight, W_ = e.offsetWidth;
    e.style.left = Math.max(12, Math.min(q.left - R2.left + q.width / 2 - W_ / 2, R2.width - W_ - 12)) + "px";
    e.style.top = (q.top - R2.top > h + 16 ? q.top - R2.top - h - 8 : Math.min(q.bottom - R2.top + 8, R2.height - h - 12)) + "px";
  };
  document.addEventListener("pointerdown", (e) => {
    const o = $(".wz-pop");
    if (o && !e.target.closest(".wz-pop,[data-pk]")) o.remove();
  });
  W90.newW = newW;
  WM.new9 = () => newW(0);
  WN.new9 = () => {
    $(".wz-pop")?.remove();
  };
  {
    const o = A.new9;
    A.new9 = () => {
      if (!WIDE.on) return o();
      Z.aim0 = 0;
      Z.nq = 0;
      tab = "train";
      TS.t = "prog";
      stack = [{ n: "train", p: {} }, { n: "new9", p: {} }];
      paint("");
    };
  }
  const Y = {}, NG = ["e", "l", "t", "f", "h", "w", "s"], yb = () => Object.assign(Y, { on: 1, w: 4, T: {}, X: {}, up: 0, g: "e", m: 30, t: S.lt9 || "19:00", nm: "", st: on9() ? 2 : 0, wk: 0, sel: null, n: 0 });
  const yT = (i = Y.wk) => i && Y.X[i] ? Y.X[i] : Y.T, all0 = () => Object.keys(Y.T).flatMap((d) => Y.T[d].map((z) => ({ ...z, d: +d })));
  const ywk = () => {
    const mx = Math.max(0, ...all0().filter((z) => z.g !== "s").map((z) => z.m));
    let k = 1;
    return Array.from({ length: Y.w }, (_, i) => {
      const ez = Y.up && i % 4 === 3;
      if (i && Y.up && !ez) k = Math.min(1.5, k * 1.05);
      const f = ez ? k * 0.85 : Y.up ? k : 1, own = i && Y.X[i];
      if (own) return { ez: 0, own: 1, L: Object.keys(own).flatMap((d) => own[d].map((z) => ({ ...z, d: +d }))) };
      return { ez: !!ez, L: all0().map((z) => ({ ...z, m: "el".includes(z.g) ? Math.max(10, P9.r5(z.m * f)) : z.m })) };
    });
  };
  const badD = (T_) => {
    const D = [0, 1, 2, 3, 4, 5, 6].map((d) => (T_[d] || []).some((z) => "lthf".includes(z.g)));
    return D.map((x, d) => x && D[(d + 1) % 7]);
  };
  const ycard = (z, d) => `<div class="wz-cd mv ${Y.sel === z.u ? "on" : ""}" data-u="${z.u}" data-drag="my|${z.u}" style="--c:${cv(z.g)};--m:${z.m}"><button class="wz-cb" data-w="ysel|${z.u}" aria-label="${K7[d]}요일 ${z.g === "s" ? "헬스" : P9.NM[z.g]} ${z.m}분"><span class="wz-ct">${til(z.g, 30)}<b>${z.g === "s" ? "헬스" : P9.NM[z.g]}</b></span><span class="wz-cm"><b>${z.m}<small>분</small></b></span></button><button class="wz-cx" aria-label="삭제" data-w="ydel|${z.u}">${ic("x", 18)}</button><span class="wz-rz" data-rz="${z.u}" aria-hidden="true"></span></div>`;
  const yedit = () => {
    if (Y.wk && !Y.X[Y.wk]) {
      const W2 = ywk()[Y.wk], O = {};
      W2.L.forEach((z) => (O[z.d] = O[z.d] || []).push({ g: z.g, m: z.m, i: z.i, u: "y" + ++Y.n }));
      const sel = Y.sel, all = all0(), ix = all.findIndex((z) => z.u === sel);
      Y.X[Y.wk] = O;
      if (ix >= 0) Y.sel = Object.values(O).flat()[ix]?.u;
    }
    return yT();
  };
  const yfind = (u) => {
    const T_ = yT();
    for (const d in T_) {
      const z = T_[d].find((z2) => z2.u === u);
      if (z) return [+d, z, T_];
    }
  };
  const yact = (u, f) => {
    const T0_ = yT(), L = Object.keys(T0_).flatMap((d) => T0_[d]), ix = L.findIndex((z) => z.u === u), T_ = yedit(), q = Object.values(T_).flat()[ix];
    const h = q && yfind(q.u);
    if (h) {
      f(h[1], h[0], T_);
      Y.sel = h[1].u;
    }
    re();
  };
  X.ysel = (u) => {
    Y.sel = Y.sel === u ? null : u;
    re();
  };
  X.ydel = (u) => {
    yact(u, (z, d, T_) => T_[d] = T_[d].filter((q) => q !== z));
    Y.sel = null;
    re();
  };
  X.yg = (g) => {
    Y.g = g;
    if ("fth".includes(g)) Y.m = Math.max(35, Y.m);
    if (g === "w") Y.m = 20;
    re();
  };
  X.ym = (n) => {
    Y.m = Math.max(10, Math.min(300, Y.m + +n));
    re();
  };
  X.yput = (d) => {
    const T_ = yedit(), z = { g: Y.g, m: Y.m, u: "y" + ++Y.n };
    (T_[d] = T_[d] || []).push(z);
    Y.sel = NW() ? null : z.u;
    re();
  };
  X.yw = (w) => {
    Y.w = +w;
    Y.wk = Math.min(Y.wk, Y.w - 1);
    for (const i in Y.X) if (+i >= Y.w) delete Y.X[i];
    re();
  };
  X.yu = (k) => {
    Y.up = +k;
    re();
  };
  X.yk = (i) => {
    Y.wk = +i;
    Y.sel = null;
    re();
  };
  X.ysame = () => {
    delete Y.X[Y.wk];
    Y.sel = null;
    re();
  };
  X.yt = (t) => {
    Y.t = t;
    re();
  };
  X.yez = (d) => {
    const T_ = yedit();
    (T_[d] || []).forEach((z) => {
      if ("lthf".includes(z.g)) {
        z.g = "e";
        delete z.i;
      }
    });
    re();
  };
  X.ymm = (u, n) => yact(u, (z) => z.m = Math.max(10, Math.min(300, z.m + +n)));
  X.yv = (u, v) => yact(u, (z) => {
    if (v) z.i = { v };
    else delete z.i;
  });
  const ystart = () => Y.st === 1 ? TODAY : Y.st === 2 && on9() ? kn(wkS(on9(), on9().W.length - 1), 7) : kn(mon(TODAY), 7);
  X.yst = (k) => {
    Y.st = +k;
    re();
  };
  const yname = () => Y.nm.trim() || `내 ${Y.w}주`;
  X.ysave = () => {
    const W2 = ywk(), s = snap(), z = st9(), o = on9(), W22 = W2.map((w) => {
      const R2 = w.L.filter((q) => q.g !== "s"), mx = Math.max(0, ...R2.map((r) => r.m));
      let j = 0, lg = 0;
      return { ez: w.ez, R: R2.map(({ u, ...q }) => ({ ...q, j: j++, ...!lg && q.m === mx && (lg = 1) ? { lg: 1 } : {}, ...q.g === "w" ? { run: 1 } : {} })) };
    }), dy = [...new Set(W22.flatMap((w) => w.R.map((r) => r.d)))].sort(), st = ystart(), wait = Y.st === 2 && !!o, t = Y.t, pr = { id: ++z.n, name: yname(), mine: 1, st: wait ? "wait" : "on", start: st, p: { aim: "mine", dist: 10, now: (S.me9 || {}).now || 0, can: 60, max: 60, wk: 0, n: dy.length, weeks: Y.w, days: dy, long: [dy.at(-1)], t: { all: t }, mx: null }, W: W22, ov: {} }, run = dy.length;
    if (run) {
      if (o && !wait) {
        o.at = wkN(o);
        o.st = "stop";
        strip(o);
      }
      z.L.unshift(pr);
      if (!wait) fill9(pr);
    }
    W2.forEach((w, i) => w.L.filter((q) => q.g === "s").forEach((q) => {
      const k = kn(mon(st), 7 * i + q.d);
      if (k < TODAY) return;
      (Plan.d[k] = Plan.d[k] || []).push({ ...Plan.mk("str", xmk(q.m, "p", "rn"), q.m, "own"), t });
    }));
    tsort();
    Y.on = 0;
    stack = [{ n: "train", p: {} }];
    redo();
    if (run && !wait) A.wk9(pr.id, 0);
    else if (run) {
      W90.Z.u = null;
      X.zpr(pr.id);
    } else {
      TS.t = "cal";
      TS.cd = st;
      re();
    }
    say9(`${md(pd(st))} 시작, ${Y.w}주`, undo(s));
  };
  {
    const o = A.my9;
    A.my9 = () => {
      if (!WIDE.on) return o();
      if (!Y.on) yb();
      tab = "train";
      stack = [{ n: "train", p: {} }, { n: "my9", p: {} }];
      paint("");
    };
  }
  function myW() {
    if (!Y.on) yb();
    const W2 = ywk(), T_ = yT(), i = Y.wk, cur_ = i && !Y.X[i] ? W2[i].L.reduce((o, z) => ((o[z.d] = o[z.d] || []).push(z), o), {}) : T_, bad = badD(cur_), Q = W2.map((w) => w.L.reduce((s, z) => s + z.m, 0)), mx = Math.max(60, ...Q), n = W2[0].L.length, f = Y.sel && (() => {
      for (const d in cur_) {
        const z = cur_[d].find((z2) => z2.u === Y.sel);
        if (z) return [+d, z];
      }
    })(), nar = TB();
    const ed = f ? (() => {
      const [d, z] = f, x = { k: "run", g: z.g, m: z.m, i: z.i, run: 1, n: P9.NM[z.g] }, V = z.g === "s" ? [] : R9.CAT.filter((c) => c.g === z.g && z.m >= c.a && z.m <= c.b && R9.build(c, z.m, (S.me9 || {}).now ? T9.vd9() : 0));
      return `<div class="wz-dt">${til(z.g, 48)}<span class="f1"><small>${K7[d]}요일</small><h2>${z.g === "s" ? "헬스" : P9.NM[z.g]}</h2></span><button class="wz-ib" aria-label="닫기" data-w="ysel|${z.u}">${ic("x", 22)}</button></div>${z.g === "s" ? "" : sqb(x) + lines(x)}<div class="n9"><button class="ib" aria-label="5분 줄이기" data-w="ymm|${z.u}|-5">${ic("minus", 22)}</button><b class="n9m">${z.m}<small>분</small></b><button class="ib" aria-label="5분 늘리기" data-w="ymm|${z.u}|5">${ic("plus", 22)}</button></div>${V.length > 1 ? `<div class="wz-sec"><h3>어떻게</h3><div class="wz-vs"><button class="${z.i ? "" : "on"}" data-w="yv|${z.u}|">${P9.NM[z.g]}</button>${V.map((c) => `<button class="${z.i && z.i.v === c.id ? "on" : ""}" data-w="yv|${z.u}|${c.id}">${R9.ttl({ ...x, i: { v: c.id } })}</button>`).join("")}</div></div>` : ""}`;
    })() : "";
    return `<div class="wz my ${f ? "sel" : ""}">${head("")}<div class="wz-nb"><button class="wz-ib" aria-label="뒤로" ${a("back")}>${ic("back", 22)}</button><input class="wz-nm" value="${esc(Y.nm)}" placeholder="내 ${Y.w}주" aria-label="이름" maxlength="20" oninput="W90.Y.nm=this.value"><p><b>한 주 ${n}번, ${hm9(Q[0]) || "0분"}</b></p><span class="f1"></span><button class="wz-bt go" ${n ? "" : "disabled"} data-w="ysave">${ic("check", 18)}<span>이 프로그램으로</span></button></div><div class="wz-m3"><aside class="wz-ml" data-k="ml"><h3>훈련</h3><div class="wz-gs">${NG.map((g) => `<button class="${Y.g === g ? "on" : ""}" style="--c:${cv(g)}" aria-pressed="${Y.g === g}" data-w="yg|${g}" data-drag="myg|${g}">${til(g, 40)}<b>${g === "s" ? "헬스" : P9.NM[g]}</b></button>`).join("")}</div><div class="n9"><button class="ib" aria-label="5분 줄이기" data-w="ym|-5">${ic("minus", 22)}</button><b class="n9m">${Y.m}<small>분</small></b><button class="ib" aria-label="5분 늘리기" data-w="ym|5">${ic("plus", 22)}</button></div><h3>시작하는 날</h3><div class="c9">${[[0, md(pd(kn(mon(TODAY), 7)))], [1, "오늘"], ...on9() ? [[2, "하던 것 끝나고"]] : []].map(([k, t]) => `<button class="chip ${Y.st === k ? "on" : ""}" data-w="yst|${k}">${t}</button>`).join("")}</div>${on9() && Y.st !== 2 ? `<p class="wz-nt">「${on9().name}」은 그날 멈춰요</p>` : ""}</aside><section class="wz-c"><div class="wz-wh"><h1>${i + 1}주차</h1><p>${i ? Y.X[i] ? "<span>이 주만 따로</span>" : "<span>1주차와 같음</span>" : ""}</p><span class="f1"></span>${Y.X[i] ? wb("", "ysame", "undo", "똑같이로") : ""}</div><div class="wz-bd"><div class="wz-hs">${[...K7].map((x, d) => `<div class="wz-dh"><span class="wz-dd"><b>${x}</b><span>${((q) => pd(q).getDate() === 1 ? md(pd(q)) : pd(q).getDate())(kn(mon(ystart()), 7 * i + d))}</span></span></div>`).join("")}</div><div class="wz-ds" id="wzds">${[0, 1, 2, 3, 4, 5, 6].map((d) => `<div class="wz-dc ${kn(mon(ystart()), 7 * i + d) < TODAY ? "pa" : ""}" data-md="${d}">${(cur_[d] || []).map((z) => ycard(z, d)).join("")}<button class="wz-ad z" aria-label="${K7[d]}요일에 ${Y.g === "s" ? "헬스" : P9.NM[Y.g]} ${Y.m}분 추가" data-w="yput|${d}">${ic("plus", 22)}</button></div>`).join("")}</div></div>${bad.map((b, d) => b ? `<p class="wz-wa">${ic("alert", 20)}<b>${K7[d]}, ${K7[(d + 1) % 7]} 힘든 날이 이틀 붙어요</b>${wb("", "yez|" + (d + 1) % 7, "", K7[(d + 1) % 7] + "요일을 편하게로")}</p>` : "").join("")}<div class="wz-mw"><div class="wz-mwh"><h3>몇 주</h3>${[1, 2, 3, 4, 6, 8, 10, 12].map((w) => `<button class="chip ${Y.w === w ? "on" : ""}" data-w="yw|${w}">${w}주</button>`).join("")}<span class="wz-sg">${[[0, "똑같이"], [1, "조금씩 늘리기"]].map(([k, t]) => `<button class="${Y.up === k ? "on" : ""}" data-w="yu|${k}">${t}</button>`).join("")}</span></div><div class="wz-mbs" style="--n:${Y.w}">${W2.map((w, j) => `<button class="${j === i ? "on" : ""}" data-w="yk|${j}" aria-label="${j + 1}주차 ${hm9(Q[j])}"><span>${w.L.map((z) => `<i style="height:${(z.m / mx * 100).toFixed(1)}%;--c:${cv(z.g)}"></i>`).join("")}</span><b>${j + 1}주차${w.own ? "<u></u>" : ""}</b><small>${hm9(Q[j]) || "쉼"}</small></button>`).join("")}</div></div></section><aside class="wz-me" data-k="me">${ed}</aside></div></div>`;
  }
  WM.my9 = myW;
  WN.my9 = () => W90.fit();
  W90.Y = Y;
  Z.myrz = (u) => {
    if (cur().n !== "my9") return null;
    const T_ = yT(), i = Y.wk, L = i && !Y.X[i] ? ywk()[i].L : Object.values(T_).flat(), z = L.find((z2) => z2.u === u);
    return z && { m: z.m, set: (m) => yact(u, (q) => q.m = m) };
  };
  Z.mydrop = (ty, v, d) => {
    if (ty === "myg") {
      Y.g = v;
      return X.yput(d);
    }
    yact(v, (z, d0, T_) => {
      if (d0 === +d) return;
      T_[d0] = T_[d0].filter((q) => q !== z);
      (T_[d] = T_[d] || []).push(z);
    });
  };
  Z.myx = (ty, v) => ty === "myg" ? { g: v, m: Y.m, n: v === "s" ? "헬스" : P9.NM[v] } : (() => {
    const z = Object.values(yT()).flat().concat(ywk().flatMap((w) => w.L)).find((z2) => z2.u === v);
    return z && { ...z, n: z.g === "s" ? "헬스" : P9.NM[z.g] };
  })();
  const L_ = Z.lib;
  L_.m = L_.m || 45;
  const GN = [["e", "편하게"], ["l", "오래"], ["w", "달리기와 걷기"], ["t", "꾸준히"], ["f", "빠르게"], ["h", "언덕"], ["r", "대회 페이스"]];
  const libs = () => {
    if (L_.k === "str") return HG.map(([h, n]) => {
      const id = xmk(Math.min(60, L_.m), "p", h), s = SET(id);
      return { key: "s|" + h, k: "str", id, m: Math.min(60, L_.m), g: "s", n, sub: `${s.mv.length}가지, ${s.rd}세트` };
    });
    const vd = (S.me9 || {}).now ? T9.vd9() : 0;
    return R9.CAT.filter((c) => c.g === L_.g && L_.m >= c.a && L_.m <= c.b && R9.build(c, L_.m, vd)).map((c) => {
      const x = { k: "run", g: c.g, m: L_.m, i: { v: c.id }, n: P9.NM[c.g] };
      return { key: "r|" + c.id, k: "run", id: P9.LID[c.g], m: L_.m, g: c.g, i: { v: c.id }, n: R9.ttl(x), sub: R9.key(x), sv: R9.small(x, 64, 32) };
    });
  };
  Z.libx = (v) => {
    const x = libs().find((q) => q.key === v);
    return x && { ...x, u: "lib" };
  };
  Z.put = (x, ds, quick) => {
    ds = ds.filter((k) => k >= TODAY).sort();
    if (!ds.length) return;
    S.ad9 = ds[0];
    add9(x.k, x.id, x.m, x.k === "run" ? { g: x.g, n: P9.NM[x.g], i: x.i } : void 0);
    S.ad9 = null;
    ds.slice(1).forEach((k) => A.ds9(k));
    const b = [...document.querySelectorAll('#layer [data-a^="dg9"]')];
    if (b.length === 1 && !$("#layer .wa9")) {
      Z.sel = [];
      A.dg9();
    }
  };
  X.lk = (k) => {
    L_.k = k;
    re();
  };
  X.lg = (g) => {
    L_.g = g;
    re();
  };
  X.lm = (m) => {
    L_.m = +m;
    re();
  };
  X.lput = (...v) => {
    const x = Z.libx(v.filter((q) => typeof q === "string").join("|"));
    if (x) Z.put(x, Z.sel.length ? Z.sel : [TS.cd < TODAY ? TODAY : TS.cd]);
  };
  X.dr = () => {
    Z.dr = !Z.dr;
    Z.op = 0;
    re();
  };
  X.mul = () => {
    Z.multi = !Z.multi;
    if (!Z.multi) Z.sel = [];
    re();
  };
  X.selx = () => {
    Z.sel = [];
    re();
  };
  const pick = (k, e) => {
    const s = Z.sel;
    if (e && e.shiftKey && (s.length || TS.cd)) {
      const a0 = s[0] || TS.cd, [p, q] = a0 < k ? [a0, k] : [k, a0], o = [];
      for (let d = p; d <= q; d = kn(d, 1)) o.push(d);
      Z.sel = o;
    } else if (e && (e.metaKey || e.ctrlKey) || Z.multi) {
      const b = s.length ? s : Z.multi ? [] : [TS.cd];
      Z.sel = b.includes(k) ? b.filter((x) => x !== k) : [...b, k].sort();
    } else {
      Z.sel = [];
      const x = dayL(k)[0];
      Z.u = x ? x.u : null;
    }
    Z.op = NW() && !Z.multi && TS.cd === k && !(e && (e.shiftKey || e.metaKey || e.ctrlKey)) ? 1 : 0;
    TS.cd = k;
    TS.cm = TS.cm || k.slice(0, 8) + "01";
    re();
  };
  function drawer() {
    const L = libs();
    return `<aside class="wz-lb ${Z.dr ? "op" : ""}"><div class="wz-sg">${[["run", "러닝"], ["str", "헬스"]].map(([k, n]) => `<button class="${L_.k === k ? "on" : ""}" data-w="lk|${k}">${n}</button>`).join("")}</div><div class="wz-ch">${[20, 30, 45, 60, 90].filter((m) => L_.k === "run" || m <= 60).map((m) => `<button class="chip ${L_.m === m ? "on" : ""}" data-w="lm|${m}">${m}분</button>`).join("")}</div>${L_.k === "run" ? `<div class="wz-ch g">${GN.map(([g, n]) => `<button class="chip ${L_.g === g ? "on" : ""}" style="--c:${cv(g)}" data-w="lg|${g}"><i></i>${n}</button>`).join("")}</div>` : ""}<div class="wz-ll" data-k="lb">${L.map((x) => `<button data-w="lput|${x.key}" data-drag="lib|${x.key}" style="--c:${cv(x.g)}">${x.sv || til("s", 36)}<span class="f1"><b>${x.n}</b><small>${x.sub}</small></span><em>${x.m}분</em></button>`).join("") || `<p class="em9">${L_.m}분에 맞는 훈련이 없어요</p>`}</div>${Z.sel.length ? `<div class="wz-sl"><b>${Z.sel.length}일 고름</b>${wb("nb", "selx", "x", "풀기")}</div>` : ""}</aside>`;
  }
  const chip = (x, k) => `<span class="wz-ci ${x.done ? "f" : k < TODAY ? "m" : ""} ${Z.u === x.u ? "on" : ""}" data-u="${x.u}" ${!x.done && k >= TODAY && x.jm == null ? `data-drag="u|${x.u}"` : ""} data-ci="${x.u}" style="--c:${cv(g9(x))}"><b>${x.jm != null ? "정모" : x.k === "str" ? "헬스" : nm9(x)}</b><i>${x.did || x.m}</i></span>`;
  function calW() {
    const f = pd(TS.cm || TS.cd.slice(0, 8) + "01"), y = f.getFullYear(), m = f.getMonth(), s = kn(iso(f), -dw(iso(f))), n = Math.ceil((dw(iso(f)) + new Date(y, m + 1, 0).getDate()) / 7), pr = on9(), h = (WIDE.iH() - 64 - 64 - 64 - 34 - 16) / n, cap = Math.max(1, Math.floor((h - 32) / 27));
    let sum = 0;
    const rows = Array.from({ length: n }, (_, w) => {
      const k0 = kn(s, 7 * w), i = pr ? Math.round((pd(k0) - pd(mon(pr.start))) / 864e5) / 7 : -1, own = [0, 1, 2, 3, 4, 5, 6].flatMap((d) => dayL(kn(k0, d))), t = own.reduce((q, x) => q + (x.did || x.m), 0), mv = own.some((x) => x.src !== "p9" && x.jm == null);
      return `<div class="wz-cr"><button class="wz-cw ${mon(TODAY) === k0 ? "cur" : ""}" data-wl="${k0}" ${mv ? `data-drag="wk|${k0}" data-nm="${md(pd(k0))} 주"` : ""} ${i >= 0 && pr && i < pr.W.length ? a("wk9", pr.id, i) : 'tabindex="-1"'}><b>${i >= 0 && pr && i < pr.W.length ? i + 1 + "주차" : ""}</b><small>${t ? hm9(t) : ""}</small></button>${[0, 1, 2, 3, 4, 5, 6].map((d) => {
        const k = kn(k0, d), L = dayL(k), o = pd(k).getMonth() !== m;
        if (!o) sum += L.reduce((q, x) => q + (x.did || x.m), 0);
        const more = L.length > cap ? L.length - Math.max(1, cap - 1) : 0, V = more ? L.slice(0, Math.max(1, cap - 1)) : L;
        return `<div class="wz-cc ${o ? "o" : ""} ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${Z.sel.includes(k) || !Z.sel.length && TS.cd === k ? "on" : ""}" data-day="${k}" role="button" tabindex="0" aria-pressed="${Z.sel.includes(k) || TS.cd === k}" aria-label="${dfull(k)}, ${L.map((x) => nm9(x) + " " + x.m + "분").join(", ") || "비어 있어요"}"><span class="wz-cn"><b>${pd(k).getDate() === 1 ? md(pd(k)) : pd(k).getDate()}</b>${wxd(k) ? wxi(k, 20) : ""}</span>${V.map((x) => chip(x, k)).join("")}${more ? `<small class="wz-mo">${more}개 더</small>` : ""}</div>`;
      }).join("")}</div>`;
    }).join("");
    return `<div class="wz ca">${head(`${TB() ? wb(Z.dr ? "go" : "", "dr", "plus", "추가") : ""}${wb(Z.multi ? "go" : "", "mul", "check", "여러 날")}`)}<div class="wz-b">${drawer()}<section class="wz-c"><div class="wz-wh"><button class="wz-ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 22)}</button><button class="wz-ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right", 22)}</button><h1>${y}년 ${m + 1}월</h1><p><b>${hm9(sum) || ""}</b></p><span class="f1"></span><button class="wz-bt" ${a("dayj", TODAY)}><span>오늘</span></button></div><div class="wz-cal"><div class="wz-cr h"><span></span>${[...K7].map((x) => `<span>${x}</span>`).join("")}</div>${rows}</div></section><div class="wz-dim ${Z.op || Z.dr && TB() ? "on" : ""}" data-w="zcl"></div>${dayD()}</div></div>`;
  }
  X.zcl = () => {
    Z.op = 0;
    Z.dr = 0;
    re();
  };
  const cpw = (k) => {
    const s = mon(k), own = Array.from({ length: 7 }, (_, i) => iso(dadd(/* @__PURE__ */ new Date(s + "T00:00"), i))).some((d) => (Plan.d[d] || []).some((x) => x.src !== "p9" && x.jm == null));
    return own ? `<div class="wz-cb3"><button class="wz-bt" ${a("cg9", s, iso(dadd(/* @__PURE__ */ new Date(s + "T00:00"), 7)))}>${ic("repeat", 20)}<span>${dfull(iso(dadd(/* @__PURE__ */ new Date(s + "T00:00"), 7))).replace(/ .요일$/, "")} 주에도 똑같이</span></button><button class="wz-bt" ${a("cp9")}>다른 주</button></div>` : "";
  };
  X.zadd = (k) => {
    TS.cd = k;
    sheet(`<div class="p s9"><h2 class="h2">${dfull(k)}에 추가</h2><div class="wz-two"><button data-w="zad2|run">${ic("shoe", 26)}<b>러닝</b></button><button data-w="zad2|str">${ic("gym", 26)}<b>헬스</b></button></div></div>`);
  };
  X.zad2 = (g) => {
    closeSheet();
    A.ad9(g);
  };
  X.mput = (k) => {
    L_.k = k;
    Z.dr = 1;
    Z.op = 0;
    re();
  };
  function dayD() {
    const k = TS.cd, L = dayL(k), f = Z.u && F9(Z.u), past = k < TODAY;
    if (Z.sel.length > 1) return `<aside class="wz-d ${Z.op ? "op" : ""}"><div class="wz-dv"><div class="wz-dt"><span class="f1"><h2>${Z.sel.length}일 고름</h2></span><button class="wz-ib" aria-label="풀기" data-w="selx">${ic("x", 22)}</button></div><div class="wz-two"><button data-w="mput|run">${ic("shoe", 26)}<b>러닝</b></button><button data-w="mput|str">${ic("gym", 26)}<b>헬스</b></button></div><div class="wz-sdl">${[...Z.sel].sort().map((q) => `<div><b>${+q.slice(8)}일 ${dl(q)}</b>${wxi(q, 24)}<span>${dayL(q).map((x) => `<em style="--c:${cv(g9(x))}">${til(g9(x), 28)}${nm9(x)} ${x.m}</em>`).join("") || "<small>비어 있음</small>"}</span></div>`).join("")}</div></div></aside>`;
    const top = `<div class="wz-dy"><div class="wz-dt"><span class="f1"><h2>${k === TODAY ? "오늘, " : ""}${dfull(k)}</h2></span>${wxi(k, 28)}<button class="wz-ib wz-dx" aria-label="닫기" data-w="zop">${ic("x", 22)}</button></div>${L.length > 1 || L.length && (!f || f[0] !== k) ? `<div class="wz-dl">${L.map((x) => `<button class="${Z.u === x.u ? "on" : ""}" style="--c:${cv(g9(x))}" data-w="zsel|${x.u}">${til(g9(x), 36)}<b class="f1">${nm9(x)} ${x.did || x.m}분</b><small>${x.done ? "했어요" : past ? x.no ? "못 함" : "했나요?" : T9.tv(x)}</small></button>`).join("")}</div>` : ""}${past ? L.length ? "" : '<p class="em9">쉰 날</p>' : `<div class="wz-two"><button ${a("ad9", "run")}>${ic("shoe", 26)}<b>러닝</b></button><button ${a("ad9", "str")}>${ic("gym", 26)}<b>헬스</b></button></div>`}</div>`;
    if (f && f[0] === k) return detail().replace('<div class="wz-dt">', top + '<div class="wz-dt in">').replace(/(<div class="wz-dt in">[\s\S]*?)<button class="wz-ib wz-dx"[\s\S]*?<\/button>/, "$1");
    return `<aside class="wz-d ${Z.op ? "op" : ""}"><div class="wz-dv" data-k="dv">${top}${past ? "" : cpw(k)}</div></aside>`;
  }
  Z.cal = calW;
  Object.assign(W90, { steps, ans, cards, libs, real9: real, st09: st0, new0, cpw });
  document.addEventListener("click", (e) => {
    if (!WIDE.on) return;
    const c = e.target.closest(".wz-cc");
    if (!c) return;
    const s = e.target.closest("[data-ci]");
    if (s && !e.shiftKey && !e.metaKey && !e.ctrlKey && !Z.multi) {
      TS.cd = c.dataset.day;
      Z.sel = [];
      return X.zsel(s.dataset.ci);
    }
    pick(c.dataset.day, e);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("wz-cc")) {
      e.preventDefault();
      pick(e.target.dataset.day, e);
    }
  });
  Z.pdn = (e) => {
    const c = e.target.closest(".wz-cc");
    if (!c || e.pointerType !== "mouse" || e.shiftKey || e.metaKey || e.ctrlKey) return;
    const k0 = c.dataset.day;
    let k1 = k0, go_ = 0;
    const cs = [...document.querySelectorAll(".wz-cc")], mv = (v) => {
      const t = document.elementFromPoint(v.clientX, v.clientY)?.closest(".wz-cc");
      if (!t || t.dataset.day === k1 && go_ || t.dataset.day === k0 && !go_) return;
      go_ = 1;
      k1 = t.dataset.day;
      const [p, q] = k0 < k1 ? [k0, k1] : [k1, k0];
      cs.forEach((x) => x.classList.toggle("on", x.dataset.day >= p && x.dataset.day <= q));
    }, up = () => {
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      if (!go_) return;
      const [p, q] = k0 < k1 ? [k0, k1] : [k1, k0];
      Z.sel = cs.map((x) => x.dataset.day).filter((k) => k >= p && k <= q && k >= TODAY);
      W90.eat();
      TS.cd = k1;
      re();
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
  };
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, head, wb, dayL, wxd, NW, TB, QRT, dt } = W90, { pr9, on9, st9, g9, nm9, cv, til, tl, dl, hm9, kn, kd, dw, mon, snap, undo, redo, say9, tsort, F9, K7, missed, vd9, wkN } = T9, on = () => WIDE.on;
  const T = (h) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    return t.content;
  }, H = (e) => e ? e.outerHTML : "", mt = (t) => t.split(":").reduce((h, m) => h * 60 + +m, 0), hh2 = (v) => {
    v = (Math.round(v) + 2880) % 1440;
    return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0");
  };
  const AD = { k: null, ds: [], w: 0, dirty: 0 }, isT = () => on() && tab === "train" && (TS.t === "run" || TS.t === "str");
  {
    const s0 = sheet;
    sheet = function(h, m) {
      if (AD.cap) {
        AD.cap = h;
        return;
      }
      if (isT() && !Z.force && /data-a="ds9\|/.test(h) && !$("#layer").innerHTML && $("#wm .wz-sh")) {
        putA(h);
        return;
      }
      return s0(h, m);
    };
  }
  const cap = (f) => {
    AD.cap = 1;
    try {
      f();
    } finally {
      const h = AD.cap;
      AD.cap = 0;
      return h === 1 ? "" : h;
    }
  }, rd = (t) => {
    AD.ds = [...t.querySelectorAll(".g9 .on")].map((b) => b.dataset.a.split("|")[1]);
    AD.w = t.querySelector('[data-a^="dw9"]')?.getAttribute("aria-checked") === "true" ? 1 : 0;
  };
  const inn = (h) => {
    const t = T(h);
    t.querySelector(".h2")?.remove();
    return t;
  };
  const putA = (h) => {
    const t = inn(h);
    rd(t);
    const e = $("#wm .wz-sh");
    e.innerHTML = "";
    e.append(t);
  };
  function addH(p) {
    const r = TS.t === "run", k = p.v || p.e || p.my, f = () => r ? A.vad9() : A.sad99(), keep = AD.k === k ? { ds: [...AD.ds], w: AD.w } : null;
    AD.k = k;
    let h = cap(f);
    if (!h) return "";
    rd(T(h));
    if (keep) {
      const now = [...AD.ds];
      now.filter((x) => !keep.ds.includes(x)).concat(keep.ds.filter((x) => !now.includes(x))).forEach((x) => {
        h = cap(() => A.ds9(x)) || h;
      });
      if (keep.w) h = cap(() => A.dw9()) || h;
      AD.ds = keep.ds;
      AD.w = keep.w;
    }
    AD.dirty = 0;
    const o = document.createElement("div");
    o.append(inn(h));
    return o.innerHTML;
  }
  document.addEventListener("pointerdown", (e) => {
    if (AD.dirty && isT() && e.target.closest(".wz-sh")) {
      AD.dirty = 0;
      addH(cur().p);
    }
  }, true);
  {
    const o = Z.put;
    Z.put = (...q) => {
      Z.force = 1;
      AD.dirty = 1;
      try {
        o(...q);
      } finally {
        Z.force = 0;
      }
    };
  }
  {
    const o = A.dg9;
    A.dg9 = (r) => {
      const w = isT() && !$("#layer").innerHTML;
      o(r);
      if (w) {
        AD.k = null;
        Z.op = 0;
        if (isT()) re();
      }
    };
  }
  for (const f of ["adx9", "tt"]) {
    const o = A[f];
    A[f] = (...q) => {
      if (on() && tab === "train" && stack.length > 1 && /^[rs]n9$/.test(cur().n)) stack = [{ n: "train", p: {} }];
      o(...q);
    };
  }
  {
    const o = A.back;
    A.back = (...q) => {
      if (isT() && /^[rs]n9$/.test(cur().n) && stack[0].n === "train") return X.ztab("prog");
      o(...q);
    };
  }
  for (const f of ["vo9", "so9"]) {
    const o = A[f];
    A[f] = (j) => {
      if (!isT()) return o(j);
      const p = JSON.parse(j);
      Z.mv = 0;
      p.ed = 1;
      stack = [{ n: "train", p: {} }, { n: f === "vo9" ? "rn9" : "sn9", p }];
      re();
      $(".wz-rb") && ($(".wz-rb").scrollTop = 0);
    };
  }
  const libO = Z.libx;
  Z.libx = (k) => {
    if (k[0] !== "@") return libO(k);
    const p = JSON.parse(k.slice(1));
    if (p.v || p.my && TS.t === "run") {
      const x = R9.px({ ...p });
      return { ...x, k: "run", id: P9.LID[x.g], u: "lib" };
    }
    const o = R9.spx({ ...p });
    return { k: "str", id: o.x.id, m: o.x.m, n: o.n, u: "lib" };
  };
  document.addEventListener("pointerdown", (e) => {
    const b = isT() && e.target.closest("#wm .v9o[data-a]");
    if (b && !NW() && /^[vs]o9\|/.test(b.dataset.a)) b.dataset.drag = "lib|@" + b.dataset.a.slice(4);
  }, true);
  const first = (h) => {
    const b = T(h).querySelector(".v9o[data-a]");
    return b ? { ...JSON.parse(b.dataset.a.slice(4)), ed: 1 } : null;
  };
  function runW(k, p) {
    const h = k === "run" ? R9.runT() : R9.strT(), n = k === "run" ? "rn9" : "sn9";
    if (!p) {
      p = first(h);
      if (p) stack = [{ n: "train", p: {} }, { n, p }];
    }
    const t = T(h), q = (s) => t.querySelector(s), rl = q(".v9h").nextElementSibling;
    const L = `<aside class="wz-l wz-rl">${H(q(".bn9"))}<div class="wz-rt">${H(q(".v9q"))}${H(q(".v9h"))}${H(rl)}${H(q(".v9k"))}</div><div class="wz-ro" data-k="ro">${H(q(k === "run" ? "#rl9" : "#sl9"))}</div></aside>`;
    let C = "", D = "";
    if (p) {
      if (p.ed == null) p.ed = 1;
      const d = T(R[n](p)), z = (s) => d.querySelector(s), zz = (s) => [...d.querySelectorAll(s)].map(H).join(""), c = z(".v9D").getAttribute("style") || "", cr = z(".v9I>.v9c");
      const ed = z(".v9E"), btn = `<div class="wz-rf">${NW() ? wb("go", "ropn", "cal", "추가") : ""}${k === "str" ? wb(NW() ? "" : "go", "rfol", "play", "보며 따라 하기") : ""}${wb("", k === "run" ? "rone" : "sone", "sun", "오늘만 하기")}</div>`;
      if (k === "run") C = `<div class="v9D wz-rh" style="${c}">${H(z(".v9N"))}${H(z(".v9M"))}${H(z(".v9T .v9s"))}</div><div class="wz-rb" data-k="rc">${H(z(".v9B"))}<div class="wz-r2"><div>${zz(".v9I>.l9,.v9I>.v9d,.v9I>.v9a,.v9I>.v9L")}</div><div>${ed ? `<h3>수정</h3>${H(ed)}` : ""}${zz(".v9I>.tx9")}</div></div>${cr ? `<h3 class="wz-h3">내 근처 코스</h3>${H(cr)}` : ""}</div>${btn}`;
      else {
        const o = R9.spx(p), i = Math.min(Z.mv || 0, o.x.q.length - 1), m = o.x.q[i];
        d.querySelectorAll(".v9O .v9q1").forEach((e, j) => {
          const b = e.querySelector(".v9o");
          b.removeAttribute("data-a");
          b.dataset.w = "zmv|" + j;
          j === i && e.classList.add("on");
        });
        const S2 = innerWidth >= 1680 ? 360 : innerWidth >= 1100 ? 290 : 190;
        C = `<div class="v9D wz-rh st" style="${c}">${H(z(".v9N"))}${H(z(".v9M"))}${H(z(".v9T .v9s"))}</div><div class="wz-rb" data-k="rc"><div class="wz-mv"><button class="wz-mvb" aria-label="${MOVES[m.k].n} 크게 보기" ${a("go", "mvv", JSON.stringify({ k: m.k, v: m.v, rd: o.x.rd }))}>${R9.man(m.k, S2)}</button><div class="wz-mvt"><h2>${MOVES[m.k].n}</h2>${zz(".v9I>.v9d,.v9I>.v9y2,.v9I>.v9a,.v9I>.v9L")}</div></div>${H(z(".v9O"))}${ed ? H(ed) : ""}${zz(".v9I>.tx9")}</div>${btn}`;
      }
      D = `<aside class="wz-d wz-rd ${Z.op ? "op" : ""}" aria-label="추가"><div class="wz-dv" data-k="rd"><div class="wz-dt"><span class="f1"><h2>날짜 선택</h2></span><button class="wz-ib wz-dx" aria-label="닫기" data-w="zop">${ic("x", 22)}</button></div><div class="sh wz-sh">${addH(p)}</div></div></aside>`;
    }
    return `<div class="wz rr ${k}">${head()}<div class="wz-b">${L}<section class="wz-c wz-rc">${C || ""}</section><div class="wz-dim ${Z.op ? "on" : ""}" data-w="zop"></div>${D}</div></div>`;
  }
  const mark = () => {
    const c = cur().p || {};
    document.querySelectorAll("#wm .wz-ro .v9r").forEach((r) => {
      const b = r.querySelector(".v9o");
      let q = {};
      try {
        q = JSON.parse(b.dataset.a.slice(4));
      } catch {
      }
      r.classList.toggle("on", c.my ? q.my === c.my : !!(q.v || q.e) && q.v === c.v && q.e === c.e);
    });
  };
  const wire = (w) => {
    const m = Mn.train;
    m && m(w);
    mark();
    const e = w.querySelector("#rl9,#sl9");
    e && new MutationObserver(mark).observe(e, { childList: true });
  };
  Z.run = () => runW("run", cur().n === "rn9" ? cur().p : null);
  Z.str = () => runW("str", cur().n === "sn9" ? cur().p : null);
  WM.rn9 = (p) => {
    TS.t = "run";
    return runW("run", p);
  };
  WM.sn9 = (p) => {
    TS.t = "str";
    return runW("str", p);
  };
  WN.rn9 = WN.sn9 = wire;
  (Z.aft = Z.aft || []).push((w) => w.querySelector(".rr") && wire(w));
  X.zmv = (i) => {
    Z.mv = +i;
    re();
  };
  X.ropn = () => {
    Z.op = 1;
    re();
  };
  X.rone = () => A.vgo9();
  X.sone = () => A.sgo9();
  X.rfol = () => {
    const { x } = R9.spx(cur().p);
    QU.fr = 1;
    sgo({ id: x.id, m: x.m });
  };
  addEventListener("keydown", (e) => {
    if (!isT() || !/^Arrow(Up|Down)$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || $("#layer").innerHTML) return;
    const ae = document.activeElement;
    if (ae && (ae.matches("input,textarea,[role=slider],[role=radio]") || ae.closest(".rul,.wz-sh"))) return;
    const L = [...document.querySelectorAll("#wm .wz-ro .v9r")], i = L.findIndex((x) => x.classList.contains("on")), n = L[i + (e.key === "ArrowDown" ? 1 : -1)];
    if (!n) return;
    e.preventDefault();
    n.querySelector(".v9o").click();
    document.querySelector("#wm .wz-ro .v9r.on")?.scrollIntoView({ block: "nearest" });
  });
  const lastD = () => {
    let l = "";
    for (const k in Plan.d) if (k <= TODAY && k > l && Plan.d[k].some((x) => x.k === "run" && x.done)) l = k;
    if (l) return l;
    const pr = on9();
    if (pr) return pr.start < TODAY ? pr.start : "";
    return Object.keys(Plan.d).filter((k) => k < TODAY && Plan.d[k].some((x) => x.k === "run" && !x.sk)).sort()[0] || "";
  };
  function askQ() {
    const l = lastD();
    if (!l) return null;
    const d = -diff(l);
    if (d < 7) return null;
    const L = [];
    for (let i = 0; i < d; i++) {
      const k = kn(l, i);
      for (const x of dayL(k)) if (x.k === "run" && !x.done && !x.no && x.jm == null) L.push([k, x]);
    }
    return L.length ? { d, L: L.slice(-7) } : null;
  }
  const askR = (q, n) => `${q.L.slice(-n).map(([k, x]) => `<div class="wz-ar"><span><b>${dl(k)}</b> ${nm9(x)} ${x.m}분</span>${wb("", "yes9|" + x.u, "check", "했어요")}${wb("", "no9|" + x.u, "x", "못 함")}</div>`).join("")}`;
  W90.askBar = () => {
    const q = askQ();
    if (q) return `<div class="wz-ask"><h3>휴대폰에서 달렸나요?</h3><div>${askR(q, 3)}</div></div>`;
    const r = T9.restC();
    return r ? `<div class="wz-ask rs">${r}</div>` : "";
  };
  X.yes9 = (u) => A.gdn9(u, F9(u)[2].m);
  X.no9 = (u) => {
    const x = F9(u)[2], k = F9(u)[0], s = snap();
    x.no = 1;
    redo();
    say9(`${dl(k)} ${nm9(x)}, 못 함`, undo(s));
  };
  function soft2() {
    let ch = 0;
    for (const x of Plan.d[TODAY] || []) if (x.pre && !x.done) {
      const p = x.pre;
      x.g = p.g;
      x.n = P9.NM[p.g];
      x.id = P9.LID[p.g];
      x.m = p.m;
      if (p.run) x.run = p.run;
      delete x.pre;
      delete x.me;
      ch = 1;
    }
    ch && Plan.save();
  }
  {
    const p = paint;
    paint = (an) => {
      if (on() && S.p9) soft2();
      return p(an);
    };
  }
  hub = /* @__PURE__ */ ((o) => function() {
    return on() ? tabgo("play", "play") : o();
  })(hub);
  A.hub = /* @__PURE__ */ ((o) => (...q) => on() ? X.nav("play") : o(...q))(A.hub);
  X.phone = () => X.nav("play");
  {
    const n0 = X.nav;
    X.nav = (k) => {
      if (k === "play") Object.assign(G9.H, { u: null, s: 0, op: 0, wu: 0, more: 0, ch: 0, ok: "", ot: "" });
      Z.op = 0;
      n0(k);
    };
  }
  const nowM = () => SK.n0 * 60, tOf = (x) => x.jm != null && JM[x.jm] ? JM[x.jm].t : x.t || "19:00";
  const say_ = (v) => v < nowM() + 15 ? "지금" : (v >= 1440 ? "내일 " : "") + tl(hh2(v));
  function strip() {
    const n = nowM(), Q = W.filter((w) => w.h * 60 >= n && w.h * 60 <= n + 1440), ts = Q.map((w) => w.t), lo = Math.min(...ts), hi = Math.max(...ts), X1 = (v) => (v - n) / 1440 * 100, Y = (t) => 62 - (t - lo) / Math.max(1, hi - lo) * 36, px = Q.map((w) => `${(X1(w.h * 60) * 10).toFixed(1)} ${Y(w.t).toFixed(1)}`), mxr = Math.max(3, ...Q.map((w) => w.mm || 0));
    const L = [];
    dayL(TODAY).filter((x) => !x.done).forEach((x) => L.push([Math.max(n, mt(tOf(x))), x, 1]));
    dayL(kd(1)).filter((x) => !x.done).forEach((x) => {
      const v = 1440 + mt(tOf(x));
      if (v < n + 1440) L.push([v, x, 0]);
    });
    L.sort((p, q) => p[0] - q[0]);
    let pv = -999, row = 0;
    const B = L.map(([v, x, t]) => {
      row = v - pv < 80 ? 1 - row : 0;
      pv = v;
      const mv = t && x.jm == null;
      return `<button class="wz-sb ${mv ? "mv" : ""} ${t ? "" : "tm"} r${row}" ${mv ? `data-st="${x.u}"` : `data-w="${t ? "pcard" : "pcal"}|${x.u}"`} data-v="${v}" style="--c:${cv(g9(x))};left:${X1(v).toFixed(2)}%;--w:${(x.m / 14.4).toFixed(2)}" aria-label="${nm9(x)} ${x.m}분, ${say_(v)}">${til(g9(x), 40)}<span><b>${nm9(x)}</b><small>${say_(v)}</small></span></button>`;
    }).join("");
    return `<section class="wz-sk"><h3>${T0.getMonth() + 1}월 ${T0.getDate()}일 지금부터 24시간</h3><div class="wz-st" id="wzst"><div class="wz-sbs ${B.includes(" r1") ? "two" : ""}">${B || ""}</div><svg viewBox="0 0 1000 76" preserveAspectRatio="none" aria-hidden="true"><path d="M${px.join("L")}V76H0Z" fill="var(--act)" opacity=".12"/><path d="M${px.join("L")}" fill="none" stroke="var(--act)" stroke-width="2.500" vector-effect="non-scaling-stroke"/></svg>${Q.map((w) => w.mm ? `<i class="wz-rn ${isn(w) ? "sn" : ""}" style="left:${X1(w.h * 60).toFixed(2)}%;height:${(5 + w.mm / mxr * 27).toFixed(0)}px"><b>${w.mm}</b></i>` : "").join("")}${Q.filter((w, i) => i % 3 === 0 && i < Q.length - 1).map((w) => `<span class="wz-tp" style="left:${X1(w.h * 60).toFixed(2)}%;--y:${((w.t - lo) / Math.max(1, hi - lo) * 36).toFixed(0)}px">${w.t}°</span>`).join("")}<em class="wz-md" style="left:${X1(1440).toFixed(2)}%">내일</em></div><div class="wz-hr">${Q.filter((w, i) => i % 3 === 0 && i < Q.length - 1).map((w, i) => `<span style="left:${X1(w.h * 60).toFixed(2)}%">${i ? `${w.h % 24 % 12 || 12}시` : "지금"}</span>`).join("")}</div></section>`;
  }
  const near = () => {
    const x = G9.now9().x, g = x.g && P9.NM[x.g] && !"zy".includes(x.g) ? x.g : "e", e = R9.CAT.find((q) => q.g === g);
    let c = null;
    try {
      c = T(R.rn9({ v: e.id, m: Math.max(e.a, Math.min(e.b, 30)) })).querySelector(".v9c");
    } catch {
    }
    return c ? `<h3 class="wz-h3">내 근처 코스</h3>${H(c)}` : "";
  };
  R.play = () => "";
  WM.play = () => {
    if (Z.pt) {
      const f = F9(Z.pt.u);
      if (f && f[0] !== TODAY) {
        f[2].t = Z.pt.t;
        tsort();
        Plan.save();
      }
      Z.pt = null;
    }
    const q = askQ();
    return `<div class="wz pl"><div class="wz-pb"><section class="wz-pc" data-k="pc">${q ? `<div class="wz-ask pg"><h2>휴대폰에서 달렸나요?</h2><div>${askR(q, 7)}</div></div>` : ""}<div class="wz-hub ${q ? "ask" : ""}"><section class="p9" id="hubx" aria-label="오늘 할 것"></section></div>${strip()}</section><aside class="wz-pr" data-k="pr"><div class="wz-qr"><img src="img/qr.png" alt="robom.kr QR" width="188" height="188"><b>로봄 열기</b><small>이 기기에 저장됨</small></div><div>${near()}</div></aside></div></div>`;
  };
  const fixH = () => {
    const e = $("#hubx");
    if (!e) return;
    e.querySelectorAll(".p9-rb").forEach((b) => {
      const m = /^gms9\|(.+)$/.exec(b.dataset.a || ""), x2 = m && (F9(m[1]) || [])[2], t = b.querySelector("b");
      if (x2 && !x2.no && t) t.textContent = t.textContent.replace(/ 못 함$/, ", 했나요?");
    });
    const o = e.querySelector(".p9-ot"), x = G9.now9().x;
    if (o && !o.dataset.z) {
      o.dataset.z = 1;
      o.innerHTML = `${ic("repeat", 20)}운동 변경`;
      if (x.k === "str") o.insertAdjacentHTML("beforebegin", `<button class="btn go wz-fo" data-w="pfol">${ic("play", 20, 1)}보며 따라 하기, ${x.m}분</button>`);
    }
  };
  let hmo;
  WN.play = (w) => {
    G9.draw();
    hmo && hmo.disconnect();
    fixH();
    hmo = new MutationObserver(() => {
      fixH();
      const s = $(".wz-sk"), q = $(".wz-pr>div+div");
      if (s && !Z.stg) {
        const t = document.createElement("div");
        t.innerHTML = strip();
        s.replaceWith(t.firstChild);
      }
    });
    hmo.observe($("#hubx"), { childList: true });
  };
  X.pfol = () => {
    G9.H.ch = 0;
    A.gs9("1");
  };
  X.pcard = (u) => {
    if (!$("#hubx")) X.nav("play");
    A.gsw9(u);
  };
  X.pcal = (u) => {
    const f = F9(u);
    TS.cd = f[0];
    TS.cm = null;
    Z.u = u;
    tabgo("train", "train", { t: "cal" });
  };
  const mvT = (u, v) => {
    const f = F9(u);
    if (!f) return;
    const x = f[2], t = hh2(v);
    if (v >= 1440) {
      Z.pt = { u, t };
      return A.m9(u, kd(1));
    }
    if (tl(t) === tl(x.t || "19:00")) return re();
    const s = snap();
    x.t = t;
    x.hd = 1;
    tsort();
    redo();
    say9(`${nm9(x)}, ${tl(t)}`, undo(s));
  };
  document.addEventListener("pointerdown", (e) => {
    const b = on() && !e.button && e.target.closest("[data-st]");
    if (!b) return;
    e.preventDefault();
    b.focus();
    const r = $("#wzst").getBoundingClientRect(), n = nowM(), v0 = +b.dataset.v, x0 = e.clientX;
    let v = v0, g = 0;
    Z.stg = 1;
    const mv = (q) => {
      if (!g && Math.abs(q.clientX - x0) < 5) return;
      g = 1;
      b.classList.add("dg");
      v = Math.max(n, Math.min(n + 1410, Math.round((v0 + (q.clientX - x0) / r.width * 1440) / 30) * 30));
      b.style.left = (v - n) / 14.4 + "%";
      const w = W.find((z) => z.h === Math.floor(v / 60));
      b.querySelector("small").textContent = say_(v) + (w && w.mm ? `, ${isn(w) ? "눈" : "비"} ${w.mm}mm` : "");
    }, end = (q) => {
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      Z.stg = 0;
      const u = b.dataset.st;
      if (q.type === "pointercancel") return re();
      if (!g) return A.gsw9(u);
      if (v !== v0) mvT(u, v);
      else re();
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  });
  addEventListener("keydown", (e) => {
    const b = on() && document.activeElement?.closest?.("[data-st]");
    if (!b || !/^(Arrow(Left|Right)|Enter| )$/.test(e.key) || e.shiftKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const u = b.dataset.st;
    if (!e.key.startsWith("Arrow")) return A.gsw9(u);
    const n = nowM(), v = Math.round((+b.dataset.v + (e.key === "ArrowRight" ? 30 : -30)) / 30) * 30;
    if (v < n || v > n + 1410) return;
    mvT(u, v);
    $(`[data-st="${u}"]`)?.focus();
  }, true);
})();
(() => {
  const { X, WM, WN, WS, wre, app } = WIDE, { Z, wb, dayL } = W90, { g9, nm9, cv, til, tl, dl, dfull, kd, vd9, F9 } = T9, on = () => WIDE.on;
  const T = (h) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    return t.content;
  }, H = (e) => e ? e.outerHTML : "";
  const lend = (f) => {
    const w = window.WIDE;
    window.WIDE = { on: false };
    try {
      return f();
    } finally {
      window.WIDE = w;
    }
  };
  {
    const o = toast;
    toast = (t, ...q) => o(typeof t === "string" ? t.replace(/분로(?= |$)/g, "분으로") : t, ...q);
  }
  const mm1 = (v) => +v.toFixed(1), minO = (t) => t.split(":").reduce((h, m) => h * 60 + +m, 0);
  {
    const o = WN.today;
    WN.today = (w, p) => {
      o(w, p);
      const s = w.querySelector("#wsky"), x = w.querySelector("#wsx"), hd = w.querySelector(".wsh"), n0 = SK.n0, L = W.filter((q) => q.h >= n0), W_ = s.clientWidth, XX = (h2) => 34 + (h2 - n0) * (W_ - 68) / (L.length - 1), dn = (k) => {
        const d = dadd(T0, k);
        return `${d.getMonth() + 1}월 ${d.getDate()}일`;
      };
      hd.insertAdjacentHTML("afterbegin", `<b class="wz-dn">오늘 ${dn(0)}</b>`);
      const N = L.filter((q) => q.h >= 24 && q.h < 48), R2 = N.filter((q) => q.mm), sn = R2.some(isn), sum = mm1(R2.reduce((v, q) => v + q.mm, 0)), ts = N.map((q) => q.t), x24 = XX(24);
      let pe = -99;
      w.querySelectorAll("#wsx .wax i,.wsky .wax i").forEach((e) => {
        const b = e.getBoundingClientRect(), d = pe + 4 - b.left;
        if (d > 0) {
          e.style.position = "relative";
          e.style.left = d + "px";
        }
        pe = b.right + Math.max(0, d);
      });
      if (N.length > 3) {
        const nar2 = x24 - 46 < hd.offsetWidth;
        if (nar2) hd.style.maxWidth = Math.max(170, x24 - 46) + "px";
        s.insertAdjacentHTML("beforeend", `<div class="wsh wz-tm" style="left:${Math.max(x24 + 16, nar2 ? 34 + Math.max(170, x24 - 46) + 14 : 0)}px"><b class="wz-dn">내일 ${dn(1)}</b><h1 class="d">${R2.length ? `${hh(R2[0].H)}부터 ${sn ? "눈" : "비"}` : `${Math.min(...ts)}° ~ ${Math.max(...ts)}°`}</h1><p>${R2.length ? `총 ${sum}${sn ? "cm" : "mm"}, ${Math.min(...ts)}° ~ ${Math.max(...ts)}°` : "비 없음"}</p></div>`);
      }
      const h = s.clientHeight, lo = Math.min(...L.map((q) => q.t)), r = Math.max(4, Math.max(...L.map((q) => q.t)) - lo), Y = (t) => h - 66 - 148 + (1 - (t - lo) / r) * 52;
      let pv = -99;
      for (const [k, d] of [[TODAY, 0], [kd(1), 24]]) dayL(k).filter((q) => !q.done && !q.no).sort((p2, q) => (p2.t || "19:00") < (q.t || "19:00") ? -1 : 1).forEach((q) => {
        const v = Math.max(n0, d + minO(q.jm != null && JM[q.jm] ? JM[q.jm].t : q.t || "19:00") / 60), i = L[Math.min(L.length - 1, Math.round(v - n0))], X_ = XX(v);
        if (v > L.at(-1).h) return;
        const up = X_ - pv < 110 ? 40 : 0;
        pv = X_;
        s.insertAdjacentHTML("beforeend", `<button class="wz-fg ${X_ > W_ - 130 ? "r" : ""}" style="--c:${cv(g9(q))};left:${X_.toFixed(0)}px;top:${(Y(i.t) - 74 - up).toFixed(0)}px;--l:${36 + up}px" data-w="${d ? "pcal" : "pcard"}|${q.u}" aria-label="${d ? "내일" : "오늘"} ${T9.tv(q)} ${nm9(q)} ${q.m}분">${til(g9(q), 26)}<b>${nm9(q)}</b></button>`);
      });
      looks(w);
    };
  }
  function looks(w) {
    const b = w.querySelector("#wearb"), sec = b.parentElement, C = wcel(), card = ([h, n, t], i) => {
      const q = W.find((z) => z.h === h) || W[0];
      return `<div class="wz-lc" role="button" tabindex="0" data-w="wh|${h}" data-h="${h}" aria-label="${n}"><span class="wz-lh3"><b>${n}</b><small>${t || "내일 " + hh(h)}</small></span><span inert aria-hidden="true">${lookw(q)}</span></div>`;
    };
    sec.classList.add("wz-l3");
    sec.innerHTML = `<h2 class="h2">옷차림</h2><div class="wz-lr"><div class="wz-lc a"><span class="wz-lh3"><b></b><small></small></span><div id="wearb"></div></div>${C.slice(1).map(card).join("")}</div>`;
    const e = sec.querySelector("#wearb");
    const fit = () => {
      mo.disconnect();
      const oth = C.slice(1).some((c) => c[0] === SK.h), h = oth ? SK.n0 : SK.h, q = W.find((z) => z.h === h) || W[0];
      e.innerHTML = lookw(q);
      const t = sec.querySelector(".a .wz-lh3");
      t.firstChild.textContent = h === SK.n0 ? "지금" : (h >= 24 ? "내일 " : "오늘 ") + hh(q.H);
      t.lastChild.textContent = h === SK.n0 ? "오늘 " + hh(q.H) : "고른 시각";
      sec.querySelectorAll(".wz-lc").forEach((c) => c.classList.toggle("on", oth ? +c.dataset.h === SK.h : c.classList.contains("a")));
      mo.observe(e, { childList: true });
    }, mo = new MutationObserver(fit);
    fit();
  }
  const fit2 = (n, t) => setTimeout(() => {
    const m = $("#cmx"), G = [...document.querySelectorAll(".wcs g.c2")];
    if (!n || !m || !G.length || Z.cp == null) return;
    const M = m.getBoundingClientRect(), l = $(".wcl:not(.f)"), L = l && getComputedStyle(l).visibility !== "hidden" ? l.getBoundingClientRect().right : M.left, vw = $("#view").getBoundingClientRect(), rt = app.classList.contains("pn") && vw.left > innerWidth / 2 ? vw.left : M.right, out = G.some((g) => {
      const r = g.getBoundingClientRect();
      return r.width && (r.left < L + 8 || r.right > rt - 8 || r.top < M.top + 8 || r.bottom > M.bottom - 8);
    });
    if (out) X.mz("cmx", 0.74);
    fit2(n - 1, out ? 420 : 300);
  }, t);
  const nar = () => innerWidth < 1360 && app.classList.contains("pn");
  const wide1 = (f) => {
    if (innerWidth >= 1100 || !app.classList.contains("pn")) return f();
    const d = Object.getOwnPropertyDescriptor(window, "innerWidth");
    Object.defineProperty(window, "innerWidth", { value: 1100, configurable: true });
    try {
      return f();
    } finally {
      Object.defineProperty(window, "innerWidth", d);
    }
  };
  {
    const o = WN.find;
    WN.find = (w, p) => {
      wide1(() => o(w, p));
      const n = w.querySelector(".wcl .wrn");
      if (n) {
        n.insertAdjacentHTML("beforeend", `<button class="wz-fd" aria-expanded="${!Z.cf}" data-w="cfold">${Z.cf ? "목록 펴기" : "접기"}${ic(Z.cf ? "down" : "up", 16)}</button>`);
        w.querySelector(".wcl").classList.toggle("f", !!Z.cf);
      }
      if (Z.cp != null && cur().n === "crs") w.querySelectorAll(`.wcs g[data-c="${Z.cp}"]`).forEach((g) => {
        g.classList.add("c2");
        g.parentNode.append(g);
      });
      if (Z.cp != null && cur().n === "crs" && Z.cp !== FT.sel && Z.cz !== Z.cp + "." + FT.sel) {
        Z.cz = Z.cp + "." + FT.sel;
        fit2(6, 450);
      }
    };
  }
  {
    const o = WN.meet;
    WN.meet = (w, p) => {
      wide1(() => o(w, p));
      w.querySelectorAll(".wfc article").forEach((e) => {
        const i = e.querySelector("[data-like]")?.dataset.like, x = i != null && FD[i];
        if (!x || x.w === "me" || !x.km || x.kd && x.kd !== "run") return;
        const [g, m] = mine(x.km);
        e.insertAdjacentHTML("beforeend", `<div class="wz-fa">${wb("", "fadd|" + i, "cal", `계획에 추가, ${P9.NM[g]} ${m}분`)}</div>`);
      });
      nopic(w);
    };
  }
  {
    const o = WN.room;
    WN.room = (w, p) => {
      o(w, p);
      nopic(w);
    };
  }
  const nopic = (w) => {
    const c = w.querySelector(".wpc");
    if (c) {
      c.previousElementSibling?.remove();
      c.remove();
    }
    const b = w.querySelector("#wrm1");
    if (b) b.ondrop = b.ondragover = null;
  };
  {
    const o = A.rplus;
    A.rplus = (...q) => {
      o(...q);
      if (on()) document.querySelectorAll('#layer [data-a^="rph"]').forEach((e) => e.remove());
    };
  }
  document.addEventListener("keydown", (e) => {
    const c = e.target.closest && e.target.closest(".wz-lc[data-w]");
    if (c && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      c.click();
    }
  });
  X.cfold = () => {
    Z.cf = !Z.cf;
    wre();
  };
  const ez = () => {
    const b = P9.band(vd9() || P9.v0(1e4, 3300), "e", 10);
    return (b[0] + b[1]) / 2;
  }, mine = (km) => {
    const m = Math.max(20, Math.min(150, Math.round(km * ez() / 300) * 5));
    return [km >= 12 || m >= 70 ? "l" : "e", m];
  };
  X.fadd = (i) => {
    const [g, m] = mine(FD[i].km), x = Z.libx("@" + JSON.stringify({ v: g === "l" ? R9.CAT.find((c) => c.g === "l").id : "e1", m }));
    Z.put(x, [TODAY]);
  };
  const fac = (c) => [c.l && "한 바퀴", (c.lt || c.t9 & 2) && "밤 불빛", (c.wc || c.t9 & 4) && "화장실", c.wt && "물"].filter(Boolean);
  {
    const o = R.crs;
    R.crs = (p) => {
      const c = COURSES[p.i];
      if (!on() || !c || tab === "train" && cur().n !== "crs") return o(p);
      const i = +p.i, f = T(o(p)), x = (Plan.d[TODAY] || []).find((q) => q.k === "run" && !q.done && !q.sk), one = c.l ? c.km : +(c.km * 2).toFixed(1);
      let h = "";
      const d = Z.cp != null && Z.cp !== i && COURSES[Z.cp];
      if (d) {
        const col = (q, k2) => `<div class="${k2}"><b>${q.n}</b><span class="n">${q.l ? q.km : +(q.km * 2).toFixed(1)}<small>km</small></span><small>${q.l ? "한 바퀴" : "왕복"}</small><small>편하게 ${Math.round((q.l ? q.km : q.km * 2) * ez() / 60)}분</small><small>${fac(q).filter((z) => z !== "한 바퀴").join(", ") || "시설 없음"}</small></div>`;
        const t = f.querySelector(".top"), e = document.createElement("div");
        e.className = "p";
        e.innerHTML = `<div class="wz-cc2">${col(d, "k2")}${col(c, "k1")}</div>`;
        t ? t.after(e) : f.prepend(e);
      }
      if (x) {
        const km = x.m * 60 / ez(), n = km / one;
        h += `<div class="wz-ft">${til(g9(x), 40)}<span><b>오늘 ${nm9(x)} ${x.m}분, ${km.toFixed(1)}km쯤</b><small>${n < 0.75 ? `이 길의 ${Math.max(1, Math.round(n * 10)) * 10}%` : n < 1.3 ? c.l ? "이 길 한 바퀴" : "이 길 갔다 오기" : c.l ? `이 길 ${Math.round(n)}바퀴` : `이 길 ${Math.round(n)}회 왕복`}</small></span></div>`;
      }
      h += `<div class="wz-cb3">${x ? `<button class="wz-bt ${x.crs === i ? "on" : ""}" aria-pressed="${x.crs === i}" ${a("mxat", i)}>${ic(x.crs === i ? "check" : "plus", 20)}${x.crs === i ? "붙임" : "오늘 훈련에 붙이기"}</button>` : ""}<button class="wz-bt" ${a("mxadd", i)}>${ic("cal", 20)}추가</button><button class="wz-bt ${Z.cp != null ? "on" : ""}" aria-pressed="${Z.cp != null}" data-w="ccmp|${i}">${Z.cp === i ? "다른 길을 눌러요" : Z.cp != null ? "견주기 그만" : "견주기"}</button></div>`;
      const s = [...f.querySelectorAll("h2")].find((e) => e.textContent.includes("비슷한")), b = document.createElement("div");
      b.className = "p wz-crx";
      b.innerHTML = h;
      const k = s ? s.closest("#view>*,.p.sec") || s.parentElement : null;
      if (k && k.parentNode) k.before(b);
      else (f.querySelector(".fix") || f.lastElementChild).before(b);
      const o_ = document.createElement("div");
      o_.append(f);
      return o_.innerHTML;
    };
  }
  X.ccmp = (i) => {
    Z.cp = Z.cp != null ? null : +i;
    paint("");
  };
  {
    const o = X.nav;
    X.nav = (k) => {
      Z.cp = null;
      o(k);
    };
  }
  {
    const o = R.race;
    R.race = (p) => {
      const h = o(p), x = RACES[p.i];
      if (!on() || !x || diff(x.d) < 28) return h;
      const f = T(h), b = f.querySelector(".fix") || f.lastElementChild, e = document.createElement("div");
      e.className = "p wz-crx";
      e.innerHTML = `<div class="wz-cb3">${wb("", "rprog|" + p.i, "flag", "이 대회로 프로그램 만들기")}</div>`;
      ([...f.querySelectorAll("h2")].find((z) => z.textContent.trim() === "거리") || b).before(e);
      const q = document.createElement("div");
      q.append(f);
      return q.innerHTML;
    };
  }
  X.rprog = (i) => {
    A.new9();
    A.aim9("race");
    A.race9(i);
  };
  {
    const o = paint;
    paint = (an) => {
      const pp = $(".wz-pop");
      if (pp && cur().n !== "new9" && !$(".wz-n2")) pp.remove();
      const r = o(an);
      if (pp && !$(".wz-n2")) pp.remove();
      if (on() && window.FS9 && (S.fs === "big" || app.dataset.fs)) lend(() => FS9());
      return r;
    };
  }
  {
    const o = R.jm;
    R.jm = (p) => {
      const h = o(p), x = JM[p.i];
      if (!on() || !x) return h;
      const k = iso(dadd(T0, x.d)), L = dayL(k).filter((q2) => q2.jm == null && !q2.done), f = T(h), t = f.querySelector(".p>.row"), e = document.createElement("div");
      e.className = "wz-jd";
      e.innerHTML = `<b>${dl(k)} 내 훈련</b>${L.map((q2) => `<span>${til(g9(q2), 32)}${T9.jn(`${nm9(q2)} ${q2.m}분`, T9.tv(q2))}</span>`).join("") || "<span>없음</span>"}`;
      t && t.after(e);
      const q = document.createElement("div");
      q.append(f);
      return q.innerHTML;
    };
  }
  const GR2 = [["내 정보", "pin"], ["코치", "voice"], ["달리는 화면", "time"], ["헬스", "body"], ["옷차림", "shirt"], ["알림", "bell"], ["화면", "theme"], ["앱 정보", "doc"]], PHN = [2, 5];
  let cp = 0, HD = {}, KP = null;
  for (const f of ["now9d", "now9s"]) {
    const o = A[f];
    A[f] = (...q) => {
      const e = on() && !$("#layer").innerHTML && $('#wm [data-hd="지금 기록"]');
      o(...q);
      if (e) {
        const n = $('#wm [data-hd="지금 기록"]');
        KP = { at: Date.now(), n, h: HD["지금 기록"] };
      }
    };
  }
  {
    const o = A.brs;
    A.brs = (k) => {
      if (!$(".sh") && inMe()) {
        S.br = k;
        save();
        re();
        return;
      }
      o(k);
    };
  }
  var tt = (h) => {
    const e = T(h).querySelector("h2");
    return e ? e.textContent.trim() : "";
  }, inMe = () => on() && stack.some((x) => x.n === "me"), bare = (h) => {
    const t = T(h);
    t.querySelector("h2")?.remove();
    const d = document.createElement("div");
    d.append(t);
    return d.innerHTML;
  };
  {
    const s0 = sheet;
    sheet = function(h, m) {
      if (cp) {
        cp = [h, m];
        return;
      }
      if (inMe() && !$("#layer").innerHTML) {
        const t = tt(h), e = t && $(`#wm [data-hd="${t}"]`);
        if (e) {
          HD[t] = [h, m];
          e.innerHTML = bare(h);
          m && m(e);
          return;
        }
      }
      return s0(h, m);
    };
  }
  const cap = (f) => {
    cp = 1;
    try {
      f();
    } catch (e) {
    }
    const r = cp;
    cp = 0;
    return Array.isArray(r) ? r : null;
  };
  const oldM = WM.me;
  WM.me = () => {
    const o = T(oldM()), S_ = T(lend(() => R.me({}))), g = Z.sg == null ? -1 : Z.sg, sub = cur().n, sec = [...S_.querySelectorAll(".sx9")], p = o.querySelector(".wmp"), b = (n, i, k, v, w) => `<button class="${k ? "on" : ""}" data-w="${w}">${ic2(i, 24)}<b class="f1">${n}</b>${v ? `<span class="el">${v}</span>` : ""}</button>`, r = RL().filter((x) => S.races.includes(x.n))[0];
    let c;
    if (g < 0) c = H(o.querySelector(".wmm_"));
    else {
      const e = (sec.find((z) => z.querySelector("h2").textContent === GR2[g][0]) || sec[g]).querySelector("div");
      let pv = "";
      HD = {};
      if (PHN.includes(g)) e.querySelectorAll(".sr9").forEach((q) => {
        const d = document.createElement("div");
        d.className = "sr9 off";
        d.innerHTML = H(q.querySelector("svg")) + H(q.querySelector("b")) + '<span class="v">휴대폰에서 선택</span>';
        q.replaceWith(d);
      });
      else e.querySelectorAll("button.sr9[data-a]").forEach((q) => {
        const [f, ...z] = q.dataset.a.split("|");
        if (!(f === "st9" || f === "now9" || f === "wk9s" || f === "st" && z[0] === "brd")) return;
        const kp = f === "now9" && KP && Date.now() - KP.at < 700 && KP, h = kp ? kp.h : cap(() => A[f](...z)), t = h && tt(h[0]);
        if (!h || !t) return;
        HD[t] = h;
        q.querySelector(":scope>svg:last-child")?.remove();
        const d = document.createElement("div");
        d.className = "sr9 hd";
        d.innerHTML = q.innerHTML;
        q.replaceWith(d);
        const n = document.createElement("div");
        n.className = "wz-hd9";
        n.dataset.hd = t;
        n.innerHTML = bare(h[0]);
        d.after(n);
      });
      if (g === 2) {
        const h = cap(() => A.n9pick());
        if (h) {
          const t = T(h[0]).querySelector(".zmo9");
          t.querySelectorAll("button").forEach((q) => {
            const s = document.createElement("span");
            s.innerHTML = q.innerHTML;
            q.replaceWith(s);
          });
          pv = `<h3>휴대폰에서 이렇게</h3>${H(t)}`;
        }
      }
      if (g === 3) {
        const q = JSON.parse(T(R9.strT()).querySelector(".v9o[data-a]").dataset.a.slice(4)), m = R9.spx(q).x.q[0];
        pv = `<div class="wz-pm">${R9.man(m.k, 300)}</div>`;
      }
      if (g === 4) pv = `<div class="wz-pl wlk">${lookw(W.find((q) => q.h === SK.n0) || W[0])}</div>`;
      if (g === 6) {
        e.querySelector('[data-a^="go|theme"]')?.remove();
        const t = T(lend(() => R.theme({})));
        pv = `<div class="wz-th">${H(t.querySelector(".sg9"))}${H(t.querySelector("#thp"))}</div>`;
      }
      c = `<section class="wmm_ wz-s9 zg-${g}" data-k="mm"><h1 class="d">${GR2[g][0]}</h1><div class="wz-s2 ${pv ? "" : "one"}"><div class="wz-sls">${e.innerHTML}${g === 7 ? H(S_.querySelector(".bye9")) : ""}</div>${pv ? `<div class="wz-sv2">${pv}</div>` : ""}</div></section>`;
    }
    {
      const m = S.me9, z = p && p.querySelector(".mut.b");
      if (m && m.now && z) z.textContent = `${DN[m.dist]} ${P9.hms(m.now)}`;
    }
    return `<div class="wmx wz-set"><aside class="wml" data-k="ml">${H(p)}<i class="wz-h0"></i>${b("내 기록", "medal", g < 0 && sub !== "myrace" && sub !== "conn", "", "sgp|-1")}${b("내 대회", "flag", sub === "myrace", r ? "D-" + diff(r.d) : "", "sub|myrace")}${b("시계", "watch", sub === "conn", "", "sub|conn")}<i class="wz-h9"></i>${GR2.map(([n, i], k) => b(n, i, g === k && sub !== "myrace" && sub !== "conn", "", "sgp|" + k)).join("")}</aside>${c}</div>`;
  };
  WN.me = (w) => {
    for (const t in HD) {
      const e = w.querySelector(`[data-hd="${t}"]`);
      if (e && t === "지금 기록" && KP && Date.now() - KP.at < 700 && KP.n !== e) {
        e.replaceWith(KP.n);
        continue;
      }
      HD[t][1] && e && HD[t][1](e);
    }
    const v = w.querySelector("#thp");
    if (v) {
      try {
        lend(() => Mn.theme(w, {}));
      } catch (e) {
        console.error(e);
      }
    }
  };
  {
    const o = go;
    go = function(n, ...q) {
      if (n === "coach" && on() && cur().n === "coach") {
        const c = $("#cv");
        if (c) {
          c.scrollIntoView({ block: "center" });
          c.animate && c.animate([{ opacity: 0.35 }, { opacity: 1 }], 500);
        }
        return;
      }
      return o(n, ...q);
    };
  }
  X.sgp = (k) => {
    Z.sg = +k;
    const i = stack.findIndex((x) => x.n === "me");
    stack.splice(i + 1);
    if (+k === 1 && innerWidth >= 1e3) go("coach");
    else paint("");
  };
})();
(() => {
  const { X, WM, WN, wre, app } = WIDE, { Z, wb, card, col, dayL, wxd, wxi } = W90, { pr9, on9, st9, g9, nm9, cv, til, tl, dl, dfull, span, hm9, sqb, lines, key9, risk, runs, snap, undo, redo, say9, ks7, kn, kd, dw, mon, wcnt, F9, K7, dgrid, tsort, vd9, past9, W9, U } = T9, on = () => WIDE.on;
  const N = W90.N = { m: "week", wk: mon(TODAY), hd: null, hw: 0, dw: 0, dp: 0, ad: null, ph: 0, pg: null, ls: null };
  const H8 = (h) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    return t.content;
  }, OH = (e) => e ? e.outerHTML : "", mt = (t) => t.split(":").reduce((h, m) => h * 60 + +m, 0), h5 = (v) => {
    v = (Math.round(v) + 2880) % 1440;
    return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0");
  };
  const lend = (f) => {
    const w = window.WIDE;
    window.WIDE = { on: false };
    try {
      return f();
    } finally {
      window.WIDE = w;
    }
  };
  Object.assign(IC, { home8: "M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5h4v5", bars8: "M5 20V11M10 20V5M15 20v-7M20 20V8", zoom8: "M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" });
  const LY = () => {
    const w = innerWidth, h = WIDE.iH();
    return w < 1e3 || h > w ? "p" : w >= 1480 ? "w" : "m";
  }, TC = () => N.tc ??= !!(matchMedia("(pointer:coarse)").matches || window.KIND === "tablet"), BIG = () => S.fs === "big";
  const NV = [["today", "홈", "home8"], ["train", "훈련", "cal"], ["gym", "헬스", "gym"], ["find", "대회와 코스", "flag"], ["meet", "모임", "ppl"], ["rec", "기록", "bars8"]];
  const bs = () => stack.map((x) => x.n);
  W90.rl8 = () => {
    const e = $("#rail");
    if (!e || !on() || e.dataset.z === e.innerHTML.length + "") return;
    const me = bs().includes("me"), un = TKR.reduce((s, x) => s + x.u, 0);
    e.innerHTML = `<button class="rlg" aria-label="로봄 첫 화면" data-w="nav|today"><img src="img/runner.webp" alt="" onerror="this.outerHTML='<b>로봄</b>'"></button><div class="n8-nv">${NV.map(([k, t, i], j) => `<button class="rb ${!me && tab === k ? "on" : ""}" ${!me && tab === k ? 'aria-current="page"' : ""} data-w="nav|${k}"><i>${ic(i, 24)}${k === "meet" && un ? `<em class="n">${un}</em>` : ""}</i><span>${t}</span></button>`).join("")}</div>`;
    e.dataset.z = e.innerHTML.length;
  };
  const ctl = {}, ttl = { new9: "내 기록", lve: "자세히 짜기", ho7: "하루 운동 시간", me: "내 프로필" };
  const dwb = (t) => LY() !== "w" && !TC() ? `<button class="n8-b" aria-expanded="${!!N.dw}" data-w="n8dw">${t}</button>` : "";
  const tb8 = () => {
    const e = $("#tb");
    if (!e || !on()) return;
    const q = bs(), s = ["me"].find((n) => q.includes(n)), w = innerWidth;
    e.innerHTML = `<button class="tbl" aria-label="동네 변경, 지금 ${place()}" ${a("tbp")}>${ic("pin", 20)}<b>${place()}</b></button>${s ? `<button class="n8-i" aria-label="뒤로" ${a("back")}>${ic("back", 22)}</button>` : ""}<h1>${s ? ttl[s] : (NV.find((x) => x[0] === tab) || NV[0])[1]}</h1><div class="n8-ct">${(!s && ctl[tab] || (() => ""))()}</div><span class="f1"></span><button class="n8-s ${w < 1200 ? "sm" : ""}" aria-label="검색" data-w="n8f">${ic("search", 20)}${w < 1200 ? "" : "<span>검색</span><kbd>/</kbd>"}</button><button class="n8-i wz-un" aria-label="실행 취소" title="실행 취소" ${W90.UN.length ? "" : "disabled"} data-w="zun">${ic("undo", 22)}</button>${window.ReactNativeWebView ? "" : `<button class="n8-p" data-w="n8ph">${ic("phone", 20)}<span>폰에서 열기</span></button>`}<button class="tbf" aria-label="내 프로필" ${a("tbm")}>${fav_("me", 40, ME.n)}</button>`;
  };
  const LUM = (v) => {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = "#888";
    c.fillStyle = v;
    const h = c.fillStyle, q = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((x) => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2];
  }, ink8 = () => {
    const k = S.th + (app.dataset.ik || "");
    if (N.ik === S.th) return;
    N.ik = S.th;
    const s = getComputedStyle(app);
    for (const n of ["e", "l", "t", "f", "rc", "s"]) {
      const v = s.getPropertyValue("--" + n).trim(), l = LUM(v);
      app.style.setProperty("--o" + n, 1.05 / (l + 0.05) >= 3.6 ? "#fff" : "#14102a");
    }
  };
  {
    const p0 = paint;
    paint = (an) => {
      if (on()) {
        const l = LY();
        for (const k of "wmp") app.classList.toggle("ly-" + k, k === l);
        app.classList.add("n98");
        app.classList.toggle("tc", TC());
        app.classList.toggle("bg8", BIG());
      } else app.classList.remove("n98");
      const r = p0(an);
      tb8();
      if (on()) ink8();
      return r;
    };
  }
  {
    const s0 = WIDE.set;
    WIDE.set = (v) => {
      if (!v && on() && ["gym", "rec"].includes(tab)) {
        tab = "today";
        stack = [{ n: "today", p: {} }];
      }
      s0(v);
    };
  }
  R.gym = R.gym || (() => R.train({ t: "str" }));
  R.rec = R.rec || (() => R.me({}));
  const hnd = (h) => h && TC() ? `<div class="n8-h"><button ${h[2]}>${h[1] ? ic(h[1], 22) : ""}<span>${h[0]}</span></button></div>` : "";
  const fr = (o) => {
    const d = o.d || "", h = hnd(o.h);
    return `<div class="n8 ${o.c || ""} ${h ? "hh" : ""} ${N.dp && d ? "dop" : ""} ${o.l ? "" : "nl"}">${o.top || ""}<div class="n8b">${o.l ? `<aside class="n8-l ${N.dw ? "op" : ""}" aria-label="${o.ln || "서랍"}"><div class="n8-ls" data-k="n8l">${o.l}</div></aside>` : ""}<section class="n8-c">${o.s}</section>${LY() !== "w" && N.dw && o.l ? '<div class="n8-sc" data-w="n8dw"></div>' : ""}<aside class="n8-d ${N.dp && d ? "op" : ""}" aria-label="자세히"><div class="n8-ds" data-k="n8d">${d}</div></aside></div>${h}</div>`;
  };
  const dhd = (t, s = "", x = 1) => `<div class="n8-dh"><span class="f1">${s ? `<small>${s}</small>` : ""}<h2>${t}</h2></span>${x ? `<button class="n8-i" aria-label="닫기" data-w="n8x">${ic("x", 22)}</button>` : ""}</div>`;
  X.n8x = () => {
    N.dp = 0;
    N.ph = 0;
    N.ad = null;
    N.pg = null;
    N.gd = null;
    Z.u = null;
    Z.op = 0;
    re();
  };
  X.n8dw = () => {
    N.dw = !N.dw;
    re();
  };
  X.zsel = (u) => {
    Z.u = u;
    Z.wd = 0;
    Z.op = 0;
    Z.it = null;
    N.dp = 1;
    N.ad = null;
    N.ph = 0;
    N.pg = null;
    const f = F9(u);
    if (f) {
      if (tab === "today") N.hd = f[0];
      if (tab === "train") {
        TS.cd = f[0];
        if (N.m !== "month") N.wk = mon(f[0]);
      }
    }
    re();
    const d = $(".n8-ds");
    d && (d.scrollTop = 0);
  };
  X.zop = X.n8x;
  X.nav = (k) => {
    Object.assign(N, { dw: 0, dp: 0, ad: null, ph: 0, pg: null, hd: null, hw: 0, sc: 0, gd: null, q8: null });
    Z.op = 0;
    Z.sel = [];
    Z.u = null;
    Z.cp = null;
    $("#toast")?.classList.remove("on");
    if (k === "play" || k === "phone") return X.n8ph();
    if (k === "train") {
      W9.ed = null;
      TS.t = "prog";
      N.wk = mon(TODAY);
      return tabgo("train", "train");
    }
    if (k === "race" || k === "course" || k === "find") {
      if (k !== "find") FT.t = k;
      N.sel = null;
      return tabgo("find", "find", { t: FT.t === "course" ? "course" : "race" });
    }
    tabgo(k, k);
  };
  hub = /* @__PURE__ */ ((o) => function() {
    return on() ? X.n8ph() : o();
  })(hub);
  A.hub = /* @__PURE__ */ ((o) => (...q) => on() ? X.n8ph() : o(...q))(A.hub);
  X.phone = () => X.n8ph();
  X.n8ph = () => {
    closeSheet();
    while (stack.length > 1 && !WM[cur().n]) stack.pop();
    if (tab === "play") {
      tab = "today";
      stack = [{ n: "today", p: {} }];
    }
    N.ph = N.ph ? 0 : 1;
    N.dw = 0;
    re();
    phS();
  };
  document.addEventListener("pointerdown", (e) => {
    if (N.ph && !e.target.closest('.ph98,.n8-p,[data-w="n8ph"],[data-w="phone"]')) {
      N.ph = 0;
      phS();
    }
  }, true);
  document.addEventListener("keydown", (e) => {
    if (N.ph && e.key === "Escape") {
      e.stopImmediatePropagation();
      N.ph = 0;
      phS();
    }
  }, true);
  const PHT = window.ReactNativeWebView ? "폰에서 시작" : "폰에서 열기"; // 앱에서는 달리기 단추(폰에서 시작)로만 뜬다
  X.phx = () => {
    N.ph = 0;
    phS();
  };
  const phS = () => {
    let e = document.getElementById("ph98");
    if (!N.ph || !on()) return e && e.remove();
    if (!e) {
      e = document.createElement("div");
      e.id = "ph98";
      e.className = "ph98";
      e.setAttribute("role", "dialog");
      e.setAttribute("aria-label", PHT);
      document.getElementById("app").append(e);
    }
    e.innerHTML = phP();
  };
  {
    const n = X.nav;
    X.nav = (...q) => {
      if (N.ph) {
        N.ph = 0;
        phS();
      }
      return n(...q);
    };
  }
  const phP = () => `${dhd(PHT).replace('data-w="n8x"', 'data-w="phx"')}<p class="n8-m">훈련은 이 기기에만 있어요</p><img class="n8-qr" src="img/qr.png" alt="로봄 열기"><p class="n8-qn">로봄 열기</p>`;
  const fnd = (q) => {
    q = q.trim();
    const o = [], hit = (t) => !q || t.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
    NV.forEach(([k, t, i]) => hit(t) && o.push([i, t, "화면", "nav|" + k]));
    if (!q) return o;
    RL().forEach((x) => hit(x.n) && o.push(["flag", x.n, md(pd(x.d)), "n8go|race|" + RACES.indexOf(x)]));
    COURSES.forEach((c, i) => !c.far && hit(c.n) && o.push(["route", c.n, c.km + "km", "n8go|course|" + i]));
    Object.keys(Plan.d).filter((k) => k >= TODAY).sort().forEach((k) => dayL(k).forEach((x) => hit(nm9(x)) && o.push(["cal", `${nm9(x)} ${x.m}분`, dl(k), "n8go|day|" + x.u])));
    SMV().forEach((k) => hit(MOVES[k].n) && o.push(["gym", MOVES[k].n, "동작", "n8go|mv|" + k]));
    JM.forEach((x, i) => !x.off && hit(x.n) && o.push(["ppl", x.n, "정모, " + dl(iso(dadd(T0, x.d))), "n8go|jm|" + i]));
    return o.slice(0, 14);
  };
  X.n8f = () => {
    const dr = () => {
      $("#n8r").innerHTML = fnd($("#n8q").value).map(([i, t, s, w], j) => `<button class="${j ? "" : "on"}" data-w="${w}">${ic(i, 20)}<b>${esc(t)}</b><small>${s}</small></button>`).join("") || '<p class="n8-m">없음</p>';
    };
    sheet(`<div class="n8-fd"><div class="n8-fi">${ic("search", 20)}<input id="n8q" type="search" placeholder="대회, 코스, 훈련, 동작, 정모" aria-label="검색" autocomplete="off"></div><div id="n8r"></div></div>`, () => {
      const i = $("#n8q");
      i.oninput = dr;
      i.onkeydown = (e) => {
        if (e.isComposing) return;
        const L = [...document.querySelectorAll("#n8r button")], c = L.findIndex((b) => b.classList.contains("on"));
        if (/Arrow(Up|Down)/.test(e.key) && L.length) {
          e.preventDefault();
          L[c]?.classList.remove("on");
          const n = L[(c + (e.key === "ArrowDown" ? 1 : -1) + L.length) % L.length];
          n.classList.add("on");
          n.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter") {
          e.preventDefault();
          L[c]?.click();
        }
      };
      dr();
      setTimeout(() => i.focus(), 30);
    });
  };
  X.n8go = (t, v) => {
    closeSheet();
    if (t === "race" || t === "course") {
      X.nav(t);
      N.sel = +v;
      N.dp = 1;
      re();
      setTimeout(() => A.mxo(+v), 420);
    } else if (t === "day") {
      X.nav("train");
      X.zsel(v);
    } else if (t === "mv") {
      X.nav("gym");
      N.mv = v;
      N.dp = 1;
      re();
    } else if (t === "jm") {
      X.nav("meet");
      go("jm", { i: +v });
    }
  };
  const SKC = { white: ["#0b1536", "#46508a", "#5fa5df", "#d7ebf7"], black: ["#05080f", "#222b3d", "#465a72", "#77899b"], poster: ["#0a1036", "#38408f", "#3a97ec", "#b5dcfd"], neon: ["#060920", "#2c1f72", "#3a49b8", "#8a6ae0"], track: ["#1d1230", "#6a4460", "#6f9fc9", "#f6d2a6"] };
  const mix = (p, q, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(p.substr(i, 2), 16) * (1 - t) + parseInt(q.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join(""), lgt = (h) => {
    const t = h < 4.5 || h >= 20.5 ? 0 : h < 8.5 ? (h - 4.5) / 4 : h < 15 ? 1 : (20.5 - h) / 5.5;
    return t * t * (3 - 2 * t);
  }, skc = (C, l) => l < 0.4 ? mix(C[0], C[1], l / 0.4) : mix(C[1], C[2], (l - 0.4) / 0.6);
  const hrs = (k) => {
    const d = diff(k) * 24;
    return W.filter((q) => q.h >= d && q.h <= d + 24 && q.h >= SK.n0);
  }, itm = (k) => (N.pvd ? (N.pvd[k] || []).filter((x) => !x.sk) : dayL(k)).slice().sort((p, q) => tOf(p) < tOf(q) ? -1 : 1), tOf = (x) => x.jm != null && JM[x.jm] ? JM[x.jm].t : x.t || "19:00", tv8 = (x) => T9.tv({ ...x, t: tOf(x) }), nm = (x) => x.k === "str" ? "헬스" : nm9(x);
  const nxr = (k0 = TODAY) => {
    for (let i = 0; i < 21; i++) {
      const k = kn(k0, i), x = itm(k).find((y) => !y.done && !y.no && y.jm == null && !(k === TODAY && 0));
      if (x) return [k, x];
    }
    return null;
  };
  const isN = () => !!N.pvd || !on9() && !st9().L.some((p) => p.st === "wait") && !Object.keys(Plan.d).some((k) => k >= kd(-28) && dayL(k).length);
  const hq = (h) => hh(h % 24), wet8 = (q) => q.mm || q.sn || 0;
  const wsay = (x, k) => {
    const h0 = diff(k) * 24 + mt(tOf(x)) / 60, L = W.filter((q2) => q2.h + 1 > h0 && q2.h < h0 + x.m / 60);
    if (!L.length || x.k === "str") return null;
    const B = [["lt", (q2) => q2.lt, "번개"], ["r", (q2) => q2.mm >= 15, "큰비"], ["s", (q2) => q2.sn >= 3, "큰눈"], ["h", (q2) => q2.t >= 33, "폭염"], ["c", (q2) => q2.t <= -12, "한파"], ["d", (q2) => q2.pm > 150 || q2.pf > 75, "미세먼지 매우 나쁨"]];
    for (const [, f2, t] of B) {
      const q2 = L.find(f2);
      if (q2) return { bad: 1, t: tv8(x) ? `${tv8(x)}에 ${t}` : t };
    }
    const q = L.reduce((p, c) => wet8(c) > wet8(p) ? c : p);
    if (!wet8(q)) return null;
    const n = W.filter((c) => c.h >= SK.n0), f = n.find((c) => wet8(c)), now = k === TODAY && f && (f.h - SK.n0) * 60 >= x.m;
    return { t: `${tv8(x) ? tv8(x) + "에 " : ""}${q.sn ? `눈 ${q.sn}cm` : `비 ${q.mm}mm`}${now ? `. ${hq(f.H)}까지 비 없음` : ""}`, now };
  };
  const stt = (u, t) => {
    const f = F9(u), x = f[2], o = x.t || "19:00", ov = tv8(x);
    if (past9(f[0], t)) return toast("이미 지난 시각이에요");
    if (o === t && ov) return re();
    const s = snap();
    x.t = t;
    x.hd = 1;
    if (!x.tu) {
      x.tu = 1;
      x.al = [30];
    }
    tsort();
    redo();
    say9(ov ? `${ov} → ${tl(t)}` : `${nm(x)}, ${tl(t)}`, undo(s));
  };
  X.n8now = (u) => {
    for (let m = SK.n0 * 60; m < 1440; m += 30) if (!past9(TODAY, h5(m))) return stt(u, h5(m));
  };
  X.n8hd = (k) => {
    if (N.nc) return;
    N.hd = k;
    const f = Z.u && F9(Z.u);
    if (f && f[0] !== k) {
      const x = itm(k).find((y) => y.u != null && !y.no && y.jm == null);
      Z.u = x ? x.u : null;
      N.dp = x ? 1 : 0;
    }
    re();
  };
  X.n8tm = (u) => A.m9(u, kn(F9(u)[0], 1));
  X.n8td = (u) => A.m9(u, TODAY);
  X.n8hw = (d) => {
    N.hw = Math.max(-1, Math.min(1, N.hw + +d));
    N.hd = null;
    re();
  };
  const big = () => {
    const L = itm(TODAY).filter((x2) => !x2.no), x = L.find((y) => !y.done && y.k === "run") || L.find((y) => !y.done), q = W90.askQ && W90.askQ();
    if (isN()) return W90.new8();
    let h = "";
    const as = q ? `<button class="n8-r" data-w="n8ask">${dl(q.L[0][0])} 훈련, 했나요?</button>` : "";
    if (x) {
      const w = wsay(x, TODAY), k = (key9(x) || "").split(",")[0];
      h = `<p>${["오늘", tv8(x)].filter(Boolean).join(" ")}</p><h1 class="h8b">${nm(x)} ${x.m}분</h1><p class="s ${w && w.bad ? "bad" : ""}">${w ? w.t : k}</p><div class="r">${w && w.bad ? `<button class="n8-r on" data-w="n8gx">헬스로</button>` : ""}${as}</div>`;
    } else if (L.some((y) => y.done)) {
      const m = L.filter((y) => y.done).reduce((s, y) => s + (y.did || y.m), 0), n = nxr(kd(1));
      h = `<p>오늘 끝</p><h1 class="h8b">${m}분</h1><p class="s">${n ? `다음은 ${dl(n[0])} ${nm(n[1])} ${n[1].m}분` : ""}</p><div class="r">${as}</div>`;
    } else {
      const n = nxr(kd(1));
      h = `<p>오늘</p><h1 class="h8b">휴식일</h1><p class="s">${n ? `다음은 ${dl(n[0])} ${nm(n[1])} ${n[1].m}분` : "추가한 훈련이 없어요"}</p><div class="r">${n ? "" : `<button class="n8-r on" data-w="nav|train">훈련 추가</button>`}${as}</div>`;
    }
    return h;
  };
  X.n8gx = () => X.nav("gym");
  X.n8ask = () => {
    N.ask = 1;
    N.dp = 1;
    Z.u = null;
    re();
  };
  const askP = () => `${dhd("했나요?")}${W90.askBar()}`;
  const wsum = (k) => Array.from({ length: 7 }, (_, i) => dayL(kn(k, i))).flat().filter((x) => x.k === "run" && x.jm == null), wmin = (k) => wsum(k).reduce((s, x) => s + (x.did || x.m), 0), prA = (k) => {
    const p = [...T9.onL(), ...T9.wtL()].find((p2) => T9.w0(p2) <= k && kn(T9.w0(p2), 7 * p2.W.length) > k);
    return p ? [p, Math.floor(Math.round((pd(k) - pd(T9.w0(p))) / 864e5) / 7)] : null;
  };
  const race8 = () => {
    const q = [...T9.onL(), ...T9.wtL()].map((p) => p.p && p.p.race).filter((r) => r && r.d >= TODAY).sort((a2, b) => a2.d < b.d ? -1 : 1)[0];
    return q && RACES.find((x) => x.d === q.d && x.n === q.n) || RL().filter((x) => S.races.includes(x.n))[0];
  };
  const hrt = () => {
    const r = race8(), kh = N.hd || kn(TODAY, 7 * (N.hw || 0)), p = prA(kh), k0 = mon(kh), c = p && p[0].st === "on" ? wcnt(p[0], p[1]) : null;
    return `${r ? `<button data-w="n8go|race|${RACES.indexOf(r)}"><p>${esc(r.n)}</p><h2>${diff(r.d) ? `${diff(r.d)}일 남음` : "오늘"}</h2></button>` : `<button class="n8-r" data-w="nav|race">대회 선택</button>`}<p class="s">${c ? `${p[1] + 1}주차, ${k0 > TODAY ? c[1] + "번" : `${c[1]}번 중 ${c[0]}번 함`}<br>총 ${hm9(c[2])}` : wsum(k0).length ? `${span(k0, kn(k0, 6))}<br>총 ${hm9(wmin(k0))}` : ""}</p>`;
  };
  const SN = () => {
    const o = {};
    for (const k in Plan.d) for (const x of dayL(k)) if (x.k === "run" && x.jm == null) {
      const m = mon(k);
      o[m] = (o[m] || 0) + (x.did || x.m);
    }
    return o;
  }, trk = () => {
    const n = SN(), j = JSON.stringify(n), id = st9().L.map((p) => p.id + p.st).join();
    if (N.lj && N.lj !== j) {
      if (N.lid !== id || j === N.wj || j === N.l0) N.ls = null, N.wj = null, N.l0 = null;
      else {
        if (!N.l0 || !N.ch) N.l0 = N.lj;
        N.ls = JSON.parse(N.l0);
        N.wj = N.lj;
      }
    }
    N.lj = j;
    N.lid = id;
    if (N.ls) {
      let b = null, d = 0;
      for (const k of /* @__PURE__ */ new Set([...Object.keys(n), ...Object.keys(N.ls)])) {
        const v = Math.abs((n[k] || 0) - (N.ls[k] || 0));
        if (v > d) d = v, b = k;
      }
      N.lwk = b;
    }
    return n;
  };
  const bar = (k, mx, h) => {
    const o = {};
    wsum(k).forEach((x) => {
      const g = g9(x), q = o[g] = o[g] || [0, 0];
      q[x.lg ? 1 : 0] += x.did || x.m;
    });
    const P = Object.entries(o).flatMap(([g, [p, l]]) => [[g, p, 0], [g, l, 1]]).filter((q) => q[1]).sort((p, q) => p[2] - q[2]), m = P.reduce((s, q) => s + q[1], 0), w = N.ls && N.ls[k] != null && N.ls[k] !== m ? N.ls[k] : null;
    return `<span class="b8" style="height:${h}px">${w != null ? `<u style="height:${(w / mx * h).toFixed(1)}px"></u>` : ""}${w != null && N.lwk === k ? `<em>${w} → ${m}분</em>` : ""}${P.reverse().map(([g, v]) => `<i style="height:${(v / mx * h).toFixed(1)}px;background:${cv(g)}"></i>`).join("")}</span>`;
  };
  const ez = () => {
    const b = P9.band(vd9() || P9.v0(1e4, 3300), "e", 10);
    return (b[0] + b[1]) / 2;
  };
  let ck8 = "", cr8 = null, cl8 = 0;
  const top8 = (x) => {
    const p = window.MX9 && MX9.me(), M = window.MK99;
    if (!p || !M || typeof M9 === "undefined") return null;
    if (!cl8) {
      cl8 = 1;
      M9.courses().then(() => {
        cl8 = 2;
        if ($(".c8.c")) re();
      }).catch(() => {
      });
    }
    const T = x.kf || x.km || Math.round((W90.km98 ? W90.km98(x) : x.m / 7) * 2) / 2, hl = x.g === "h" || /언덕|오르막|오르내리/.test((x.n || "") + (x.id || "")), key = [p.x, p.y, T, hl, cl8, COURSES.length].join();
    if (key === ck8) return cr8;
    let b = -9, g = null;
    const ds = (c) => {
      const u = c.u, m = u.length;
      let r = 1e18;
      for (let i = 0; i < m; i += 2) {
        const j = i + 2 < m ? i + 2 : c.l ? 0 : i, X2 = u[i], Y = u[i + 1], a2 = u[j] - X2, e = u[j + 1] - Y, l = a2 * a2 + e * e, t = l ? Math.max(0, Math.min(1, ((p.x - X2) * a2 + (p.y - Y) * e) / l)) : 0, d = (X2 + a2 * t - p.x) ** 2 + (Y + e * t - p.y) ** 2;
        if (d < r) {
          r = d;
          ds.x = X2 + a2 * t;
          ds.y = Y + e * t;
        }
      }
      return MX9.kmd(ds.x, ds.y, p);
    };
    COURSES.forEach((c, i) => {
      if (!c.p) return;
      M9.cu(c);
      if (MX9.kmd(c.cx, c.cy, p) > 5 + c.km) return;
      const d = ds(c);
      if (d > 5) return;
      const f = M.fit(c, T)[0], h = hl ? M.hill(c) * (M.kd(c) === "w" ? 0.4 : 1) : 0;
      if (hl ? h < 0.6 || f <= 0.15 : f <= 0.55) return;
      const v = (hl ? 0.25 * h + 0.2 * f + 0.7 / (1 + d) : 0.42 * f + 0.44 / (1 + d / 1.8)) - (c.km < 0.9 ? 0.12 : 0) - (c.l ? 0.1 * Math.max(0, Math.round(T / c.km) - 2) : 0) - (c.km * (c.l ? 1 : 2) > Math.max(24, T * 2.6) ? 0.6 : 0);
      if (v > b) {
        b = v;
        g = { i, c };
      }
    });
    if (g) {
      g.one = g.c.l ? g.c.km : g.c.km * 2;
      g.n = Math.max(1, Math.round(T / +g.one.toFixed(1)));
    }
    ck8 = key;
    return cr8 = g;
  };
  const crs8 = (x) => {
    const g = top8(x);
    if (g) return g;
    const km = x.m * 60 / ez();
    let b = null;
    COURSES.forEach((c, i) => {
      if (c.far || c.d == null && !c.l) return;
      const one = c.l ? c.km : c.km * 2, n = km / one, r = Math.max(1, Math.round(n)), e = Math.abs(n - r) / r + (r > 6 ? 1 : 0) + (c.d || 0) * 0.12;
      if (!b || e < b.e) b = { e, i, c, n: r, one };
    });
    return b;
  };
  const cN = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
  const cells = () => {
    const p = prA(TODAY) || (on9() ? [on9(), 0] : null), L = p ? p[0].W.map((_, i) => kn(T9.w0(p[0]), 7 * i)) : Array.from({ length: 8 }, (_, i) => kn(mon(TODAY), 7 * i)), mx = Math.max(60, ...L.map(wmin), ...N.ls ? L.map((k) => N.ls[k] || 0) : []), nx = nxr(), cn = nxr() && (() => {
      for (let i = 0; i < 21; i++) {
        const k = kn(TODAY, i), x = itm(k).find((y) => y.k === "run" && !y.done && !y.no && y.jm == null);
        if (x) return [k, x];
      }
    })();
    const c1 = `<button class="c8 a" data-w="nav|train"><h3>${p ? `${esc(p[0].name)} <small>${p[0].W.length}주 중 ${p[1] + 1}주차</small>` : "계획"}</h3>${isN() ? `<span class="nw98">${ic("flag", 20)}<b>새 프로그램</b></span>` : ""}<div class="bs8" ${isN() ? "hidden" : ""}>${L.map((k, i) => `<span class="${k === mon(TODAY) ? "on" : k < mon(TODAY) ? "pa" : ""}">${bar(k, mx, WIDE.iH() < 840 ? 96 : 112)}<small>${p ? i + 1 : pd(k).getDate()}</small></span>`).join("")}</div></button>`;
    const wh = N.wo || "n", th = cn ? diff(cn[0]) * 24 + Math.floor(mt(tOf(cn[1])) / 60) : SK.n0, qh = wh === "n" && W.some((q) => q.h === th) ? th : wh === "m" ? W.find((q) => q.h >= 24 && q.H === 7)?.h ?? SK.n0 : SK.n0, qw = W.find((q) => q.h === qh) || W[0], im = H8(lookw(qw)).querySelector("img"), al = (im?.alt || "").split(" ").slice(0), gs = (im?.alt || "").replace(/^\S+(\s\S+)??\s(?=[가-힣]+)/, "").split(", "), G = GEAR[wkey(qw)](who()).map((z) => z[0]).filter((z) => (im?.alt || "").includes(z)).slice(0, 4);
    const c2 = `<div class="c8 b"><h3>옷차림 <small>${wh === "n" && cn && qh === th ? `${cn[0] === TODAY ? "오늘" : dl(cn[0])}${tv8(cn[1]) ? " " + tv8(cn[1]) : ""}` : wh === "m" ? "내일 7시" : "지금"}, 체감 ${Math.round(chill(qw.t, qw.w))}°</small></h3><img src="${im?.getAttribute("src")}" alt=""><ul>${G.map((z) => `<li>${z}</li>`).join("")}</ul><div class="sg8">${[["n", "달릴 때"], ["0", "지금"], ["m", "내일 아침"]].filter((q) => cn || q[0] !== "n").map(([k, t]) => `<button class="${wh === k || !cn && wh === "n" && k === "0" ? "on" : ""}" data-w="n8wo|${k}">${t}</button>`).join("")}</div></div>`;
    const co = cn && crs8(cn[1]), c3 = co ? `<button class="c8 c" data-w="n8go|course|${co.i}"><h3>${cn[0] === TODAY ? "오늘의 코스" : dl(cn[0]) + " 코스"}</h3><span class="mp">${cmap(co.c, 260, 104, void 0, 5)}</span><b>${co.c.n}</b><small>${co.c.l ? co.c.km : +(co.c.km * 2).toFixed(1)}km, ${cn[1].m}분이면 ${co.c.l ? (cN[co.n] || co.n) + " 바퀴" : co.n > 1 ? co.n + "회 왕복" : co.c.km * 2 > W90.km98(cn[1]) * 1.15 ? (W90.km98(cn[1]) / 2).toFixed(1) + "km 가서 돌아오기" : "갔다 오기"}</small></button>` : "";
    const jn = JM.map((x, i) => ({ ...x, i })).filter((x) => !x.off).sort((p2, q) => p2.d - q.d || (p2.t < q.t ? -1 : 1))[0], c4 = `<div class="c8 d"><h3>모임</h3>${[...TKR].sort((p2, q) => (q.u > 0) - (p2.u > 0)).slice(0, 2).map((t) => `<button data-w="n8rm|${t.id}"><b>${esc(t.n)}</b><span>${esc(t.s9 ?? t.l)}</span>${t.u ? `<em class="n">${t.u}</em>` : ""}</button>`).join("")}${jn ? `<button data-w="n8go|jm|${jn.i}"><b>${esc(jn.n)}</b><span>정모, ${jn.d ? dl(iso(dadd(T0, jn.d))) : "오늘"} ${tl(jn.t)}</span></button>` : ""}</div>`;
    return c1 + c2 + c3 + c4;
  };
  X.n8wo = (k) => {
    N.wo = k;
    re();
  };
  X.n8rm = (id) => {
    X.nav("meet");
    X.rm(id);
  };
  ctl.today = () => `<button class="n8-i" aria-label="앞 주" ${N.hw > -1 ? "" : "disabled"} data-w="n8hw|-1">${ic("back", 20)}</button><b class="n8-w">${((k) => span(k, kn(k, 6)))(kn(mon(TODAY), 7 * N.hw)).replace(/^(\d+월) (\d+일) ~ \1 /, "$1 $2 ~ ")}</b><button class="n8-i" aria-label="다음 주" ${N.hw < 1 ? "" : "disabled"} data-w="n8hw|1">${ic("right", 20)}</button>`;
  {
    const o = A.t9;
    A.t9 = (...z) => {
      o(...z);
      if (on()) setTimeout(() => [...document.querySelectorAll(".n8-d h3")].find((e) => e.textContent.trim() === "알림")?.scrollIntoView({ block: "center" }), 40);
    };
  }
  {
    const o = T9.tv;
    T9.tv = (x) => x && x.jm != null && JM[x.jm] ? o({ ...x, t: JM[x.jm].t }) : o(x);
  }
  const bigD = () => {
    const K = Array.from({ length: 7 }, (_, i) => kn(kn(mon(TODAY), 7 * N.hw), i)), k = K.includes(N.hd) ? N.hd : N.hw ? K[0] : TODAY;
    if (k === TODAY || N.q8 && N.q8.s || isN()) return big();
    const L = itm(k), x = L.find((y) => !y.no) || L[0], w = x && k > TODAY ? wsay(x, k) : null;
    return `<p>${T9.jn(dfull(k), x ? tv8(x) : "")}</p><h1 class="h8b">${x ? `${nm(x)} ${x.did || x.m}분` : "휴식일"}</h1><p class="s ${w && w.bad ? "bad" : ""}">${x ? x.done ? "했어요" : w ? w.t : (key9(x) || "").split(",")[0] : ""}</p><div class="r"><button class="n8-r on" data-w="n8hd0">오늘 보기</button></div>`;
  };
  X.n8hd0 = () => {
    N.hw = 0;
    N.hd = TODAY;
    re();
  };
  WM.today = () => {
    trk();
    const u = Z.u && F9(Z.u), nw = isN(), x = itm(TODAY).find((y) => !y.done && !y.no && y.jm == null), n = nxr(kd(1)), dn = itm(TODAY).some((y) => y.done);
    if (!u && !N.ask) N.dp = N.ph ? 1 : 0;
    const h = u || N.ph || N.dp ? null : !nw && N.hd && N.hd !== TODAY ? ((y) => y && N.hd > TODAY ? ["하루 뒤로", "right", `data-w="n8tm|${y.u}"`] : ["오늘 보기", "back", 'data-w="n8hd0"'])(itm(N.hd).find((y) => !y.done && !y.no && y.jm == null)) : nw ? N.q8 && N.q8.s > 1 ? ["이대로 시작", "play", 'data-w="n8st"'] : null : x ? ["내일로", "right", `data-w="n8tm|${x.u}"`] : dn || !n ? null : ["오늘 하기", "back", `data-w="n8td|${n[1].u}"`];
    return fr({ c: "hm", s: `<div class="h8" id="h8s"><div class="h8k" aria-hidden="true"></div><div class="h8L">${bigD()}</div><div class="h8R">${hrt()}</div><div class="h8T"></div></div><div class="h8c">${cells()}</div>`, d: N.ask && !u ? askP() : u ? dtl() : "", h });
  };
  const dtl = () => {
    const h = H8(W90.detail());
    const v = h.querySelector(".wz-dv"), dx = v.querySelector(".wz-dx");
    if (dx) dx.dataset.w = "n8x";
    v.querySelectorAll(".btn").forEach((b) => /^\s*시작/.test(b.textContent) && b.remove());
    const f = F9(Z.u), x = f && f[2], st = x && x.k === "str" ? `<button class="n8-b wf" data-w="n8gu|${x.u}">${ic("gym", 18)}3D로 보기</button>` : "";
    return `<div class="wz-d z8"><div class="wz-dv" style="${v.getAttribute("style") || ""}">${v.innerHTML}${st}</div></div>`;
  };
  WN.today = (w) => {
    if (!Z.u) N.ask = N.dp && N.ask;
    const b = w.querySelector("#h8s");
    if (!b) return;
    const W_ = b.clientWidth, H = b.clientHeight, WR = H >= 600 ? 136 : 120, GR2 = 30 + WR, G = H - GR2, bd = H >= 600 ? 216 : 200, tH = Math.max(84, Math.min(170, G - bd - (G >= 430 ? 96 : 70))), top = Math.max(bd, G - tH - 150), mid = G - tH - top, K = Array.from({ length: 7 }, (_, i) => kn(kn(mon(TODAY), 7 * N.hw), i));
    if (!N.hd || !K.includes(N.hd)) N.hd = K.includes(SK.n0 >= 20 ? kd(1) : TODAY) ? SK.n0 >= 20 ? kd(1) : TODAY : K[0];
    const pi = K.indexOf(N.hd), un = W_ / 7, cx = K.map((_, i) => i * un).concat(W_);
    const d0 = diff(N.hd) * 24, x0 = 0, ww = W_, hr = hrs(N.hd), a0 = N.hd === TODAY ? SK.n0 : d0 + 4, hw = (ww - 20) / (d0 + 24 - a0), XH = (h) => x0 + 10 + (h - a0) * hw, C = SKC[S.th] || SKC.white, q0 = hr.filter((q) => q.h >= a0), hs = q0.length > 2;
    const sky = () => {
      const w2 = 176, h = 60, c = document.createElement("canvas");
      c.width = w2;
      c.height = h;
      const g2 = c.getContext("2d"), D = g2.createImageData(w2, h), rgb = (q) => [1, 3, 5].map((i) => parseInt(q.substr(i, 2), 16)), Q = C.map(rgb), sm = (t) => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)), mx3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), xe = x0 + ww, sg = rgb("#ff8a4a");
      for (let i = 0; i < w2; i++) {
        const X_ = (i + 0.5) / w2 * W_;
        let H2 = 12;
        if (X_ >= x0 && X_ < xe) H2 = (X_ - x0 - 10) / hw + a0 - d0;
        else if (X_ >= xe && pi < 6) H2 = 24 + (X_ - xe) / (un * 1.35) * 9;
        else if (X_ < x0) H2 = a0 === d0 + 4 ? 4 - (x0 - X_) / (un * 1.1) * 9 : Math.min(14, a0 - d0);
        if (!hs) H2 = 12;
        for (let j = 0; j < h; j++) {
          const y = j / h;
          let l2 = 1;
          if (H2 > 14) l2 = H2 < 24 ? 1 - sm((H2 - 15 - 2.4 * y) / 4.6) : sm((H2 - 25.5 + 1.5 * y) / 7.2);
          if (H2 < 10) l2 = sm((H2 - 4 + 3 * y) / 5);
          let q = l2 < 0.4 ? mx3(Q[0], Q[1], l2 / 0.4) : mx3(Q[1], Q[2], (l2 - 0.4) / 0.6);
          q = mx3(q, Q[3], sm((y - 0.3) / 0.75) * (0.12 + 0.8 * l2));
          const dz = (m, s) => Math.exp(-((H2 - m) * (H2 - m)) / (2 * s * s)) * sm((y - 0.35) / 0.7), gl = Math.min(0.85, dz(17.9, 1.5) * 0.95 + dz(H2 > 24 ? 30 : 7, 1.6) * 0.55);
          q = mx3(q, sg, gl);
          const o = (j * w2 + i) * 4;
          D.data[o] = q[0];
          D.data[o + 1] = q[1];
          D.data[o + 2] = q[2];
          D.data[o + 3] = 255;
        }
      }
      g2.putImageData(D, 0, 0);
      return c.toDataURL();
    };
    const wt = q0.filter((q) => wet8(q)), nt = q0.filter((q) => !lgt(q.H || 24)), cl = (x, y, s, c, o = 1) => `<path transform="translate(${x - 14 * s} ${y - 14 * s}) scale(${s})" d="M8 21a5 5 0 010-10 7 7 0 0113.200 1.500A4.300 4.300 0 0120.500 21z" fill="${c}" opacity="${o}"/>`, rd = (x, y, n, s, sn) => Array.from({ length: n }, (_, i) => {
      const p = x + (i * 37 % 100 / 100 - 0.5) * s, q = y + i * 53 % 34;
      return sn ? `<circle cx="${p}" cy="${q}" r="2.400" fill="#fff"/>` : `<path d="M${p} ${q}l-3 10" stroke="#cfe6ff" stroke-width="2" stroke-linecap="round"/>`;
    }).join("");
    let mn8 = "";
    let sv = `<defs><linearGradient id="h8t" x2="0" y2="1"><stop offset="0" stop-color="#061034" stop-opacity=".62"/><stop offset="${(top / G).toFixed(2)}" stop-color="#061034" stop-opacity=".3"/><stop offset="1" stop-color="#061034" stop-opacity=".04"/></linearGradient><filter id="h8f" x="-30%" width="160%" y="-20%" height="140%"><feGaussianBlur stdDeviation="22"/></filter></defs><image href="${sky()}" width="${W_}" height="${G}" preserveAspectRatio="none"/>`;
    if (hs) {
      if (wt.length) sv += `<rect x="${XH(wt[0].h) - hw * 0.5}" y="-20" width="${hw * (wt.length + 1)}" height="${G}" fill="#1f2f4c" opacity=".5" filter="url(#h8f)"/>`;
      const n0 = nt.filter((q) => !wet8(q) && q.H >= 17 || !wet8(q) && q.H === 0);
      if (n0.length > 1) {
        const p = XH(n0[0].h), r2 = XH(n0.at(-1).h);
        sv += `<g fill="#fff">${Array.from({ length: 46 }, (_, i) => `<circle cx="${(p + (r2 - p) * ((q) => q - Math.floor(q))(Math.sin(i * 12.9898 + 4.1) * 43758.545)).toFixed(0)}" cy="${(12 + ((q) => q - Math.floor(q))(Math.sin(i * 78.233 + 1.7) * 12543.123) * Math.max(60, top + mid * 0.4)).toFixed(0)}" r="${0.7 + i % 3 * 0.4}" opacity="${0.35 + i % 4 * 0.15}"/>`).join("")}</g>`;
        const m = W_ * 0.62;
        mn8 = `<path d="M${m - 4} ${top * 0.52 - 22}a22 22 0 1 0 25 29a18 18 0 1 1 -25 -29z" fill="#fff3cf"/>`;
      }
    }
    sv += `<rect width="${W_}" height="${G}" fill="url(#h8t)"/>`;
    if (!(isN() && LY() === "p")) sv += mn8;
    const P = [];
    [N.hd].forEach((k) => {
      if (hs) {
        q0.forEach((q) => P.push([XH(q.h), q.t, q]));
        return;
      }
      const w2 = wxd(k);
      if (!w2) return;
      P.push([ww * 0.3, w2.lo, 0], [ww * 0.7, w2.hi, 1]);
    });
    const ts = P.map((q) => q[1]), lo = Math.min(...ts), hi = Math.max(...ts), y1 = top + (LY() === "p" ? 66 : Math.min(52, mid * 0.55)), y2 = top + mid + 4, Y = (t) => y2 - (t - lo) / Math.max(1, hi - lo) * (y2 - y1 - (mid > 120 ? 26 : 6));
    if (P.length > 1) {
      let d = `M${P[0][0]} ${Y(P[0][1])}`;
      for (let i = 1; i < P.length; i++) {
        const m = (P[i - 1][0] + P[i][0]) / 2;
        d += `C${m} ${Y(P[i - 1][1])} ${m} ${Y(P[i][1])} ${P[i][0]} ${Y(P[i][1])}`;
      }
      sv += `<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".95"/>`;
    }
    const ev = hw > 40 ? 1 : hw > 18 ? 3 : 4;
    let tx = "";
    P.forEach(([x, t, q], i) => {
      const o = typeof q === "object";
      if (o && (q.h - a0) % ev) return;
      tx += `<text x="${x.toFixed(0)}" y="${(Y(t) - 11).toFixed(0)}" class="${o ? "" : q ? "hi" : "lo"}">${t}°</text>`;
    });
    [N.hd].forEach((k) => {
      if (hs) return;
      const w2 = wxd(k);
      if (!w2) return;
      const c = ww / 2, y = top + (mid > 120 ? 2 : -8), z = mid > 120 ? 1.9 : 1.5;
      if (w2.k === "s") sv += `<circle cx="${c}" cy="${y}" r="${13 * z}" fill="#ffd25e"/><circle cx="${c}" cy="${y}" r="${24 * z}" fill="#ffd25e" opacity=".22"/>`;
      else {
        const dk = "lrnx".includes(w2.k);
        sv += (dk ? "" : `<circle cx="${c + 12 * z}" cy="${y - 6 * z}" r="${9 * z}" fill="#ffd25e"/>`) + cl(c, y, z * 1.6, dk ? "#dfe6f2" : "#fff", 0.97) + (dk ? rd(c, y + 15 * z, 9, 30 * z, "nx".includes(w2.k)) : "");
      }
    });
    if (hs && wt.length) {
      const mx2 = Math.max(8, ...wt.map(wet8)), R2 = [];
      wt.forEach((q) => {
        const g2 = R2.at(-1);
        if (g2 && g2.at(-1).h === q.h - 1) g2.push(q);
        else R2.push([q]);
      });
      R2.forEach((g2) => {
        const p = g2.map((q) => [XH(q.h + 0.5), G - wet8(q) / mx2 * tH * 0.62]), l2 = XH(g2[0].h - 0.2), r2 = XH(g2.at(-1).h + 1.2), c0 = (l2 + r2) / 2;
        sv += [...Array(Math.max(1, Math.round((r2 - l2) / 84)))].map((_, i, A2) => cl(l2 + (r2 - l2) * (i + 0.5) / A2.length + [0, 14, -10, 8][i % 4], top - 4 + [4, -10, 8, -4][i % 4], [2.7, 3.5, 2.3, 3.1][i % 4], ["#b9c8e0", "#dbe5f3", "#c3d0e5"][i % 3], 0.95)).join("");
        sv += `<path d="M${l2} ${G}C${p[0][0] - hw * 0.3} ${G} ${p[0][0] - hw * 0.3} ${p[0][1]} ${p[0].join(" ")}${p.slice(1).map((q, i) => {
          const m = (p[i][0] + q[0]) / 2;
          return `C${m} ${p[i][1]} ${m} ${q[1]} ${q.join(" ")}`;
        }).join("")}C${p.at(-1)[0] + hw * 0.3} ${p.at(-1)[1]} ${p.at(-1)[0] + hw * 0.3} ${G} ${r2} ${G}Z" fill="#3f8cff" opacity=".86"/><g class="h8n">${Array.from({ length: g2.length * 6 }, (_, i) => {
          const x = l2 + (r2 - l2) * (i * 37 % 100) / 100, y = top + mid * 0.4 + i * 53 % Math.max(40, tH * 0.5);
          return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-4 14" stroke="#d6e7ff" stroke-width="1.600" opacity=".6"/>`;
        }).join("")}</g>`;
        const th = itm(N.hd).filter((x) => !x.no).map((x) => [mt(tOf(x)) / 60 + d0 - 0.8, mt(tOf(x)) / 60 + d0 + Math.max(x.m / 60, 0.7) + 150 / hw]), k = g2.reduce((p2, q) => wet8(q) > wet8(p2) ? q : p2), hd = th.find((t) => k.h + 0.5 > t[0] && k.h + 0.5 < t[1]);
        tx += `<text x="${hd ? XH(hd[0] + 0.8) - 46 : XH(k.h + 0.5)}" y="${G - wet8(k) / mx2 * tH * 0.62 - 10}" class="mm" ${LY() === "p" && hd ? 'display="none"' : ""}>${wet8(k)}${k.sn ? "cm" : "mm"}</text>`;
      });
    }
    if (hs) {
      const gd = [];
      q0.forEach((q) => {
        if (st2(q) !== "good") return;
        const z = gd.at(-1);
        if (z && z[1] === q.h) z[1] = q.h + 1;
        else gd.push([q.h, q.h + 1]);
      });
      sv += gd.filter((z) => z[1] - z[0] > 1).map(([p, q]) => `<rect x="${XH(p)}" y="${G - 6}" width="${Math.min(XH(q), W_) - XH(p)}" height="6" rx="3" fill="#6ff0b0"/>`).join("");
    }
    b.querySelector(".h8k").innerHTML = `<svg width="${W_}" height="${G}" viewBox="0 0 ${W_} ${G}">${sv}${tx}</svg>`;
    const ih = itm(N.hd), mx = Math.max(60, ...ih.map((x) => x.did || x.m)), pa0 = N.hd < TODAY;
    let T = `<div class="h8z pk" data-hd="${N.hd}" style="left:0;width:${W_}px;height:${G}px"></div>`;
    if (hs) {
      const sp = [1, 2, 3, 4, 6].find((n) => n * hw >= 100) || 6;
      for (let h = a0; h < d0 + 24; h += sp) T += `<span class="h8x ${h - a0 < 2 ? "f" : ""}" style="left:${XH(h)}px;top:${G + 5}px">${h === a0 && N.hd === TODAY ? "지금" : hh((h - d0) % 24)}</span>`;
    }
    {
      const sc = (tH - 40) / mx;
      let pr = -99;
      ih.slice(0, 4).forEach((x, j) => {
        const m = x.did || x.m, t = mt(tOf(x)) / 60, hot = x.done ? "dn" : pa0 ? "ms" : "", lk = x.jm != null || x.done || pa0;
        let hg = Math.max(58, m * sc), X_, wd, cls = "";
        if (hs) {
          X_ = Math.max(8, XH(d0 + t));
          wd = Math.max(14, m / 60 * hw);
        } else {
          X_ = ww * 0.3 + j * 190;
          wd = 176;
          cls = " in";
        }
        if (hs && X_ - pr < 150 && j) {
          hg *= 0.5;
          cls = "r2";
        }
        pr = X_;
        if (X_ > ww - 170) cls += " fl";
        T += `<button class="h8t ${hot} ${cls} ${Z.u === x.u ? "on" : ""}" ${lk ? "" : `data-hz="${x.u}"`} data-w="zsel|${x.u}" data-g="${g9(x)}" aria-label="${T9.jn(dfull(N.hd), tv8(x), `${nm(x)} ${m}분`)}" style="--c:${cv(g9(x))};left:${X_.toFixed(1)}px;top:${(G - hg).toFixed(1)}px;width:${wd.toFixed(1)}px;height:${hg.toFixed(1)}px"><i class="hd">${x.done ? ic("check", 22) : til(g9(x), 30)}</i><span class="lb"><b>${nm(x)}</b><em>${m}<small>분</small></em></span></button>`;
      });
    }
    K.forEach((k, i) => {
      const L = itm(k), p = i === pi, pa = k < TODAY, w2 = wxd(k), wi = w2 ? `<svg viewBox="0 0 28 28" width="36" height="36" fill="none" aria-hidden="true">${d1i(w2.k)}</svg><em><i>${w2.lo}°</i> ${w2.hi}°</em>` : "";
      T += `<div class="h8z w98 ${p ? "sel" : ""} ${pa ? "pa" : ""} ${k === TODAY ? "td" : ""}" data-hd="${k}" data-w="n8hd|${k}" style="left:${cx[i].toFixed(1)}px;width:${un.toFixed(1)}px;top:${G + 30}px;height:${WR}px"><button class="d98" data-w="n8hd|${k}" aria-label="${dfull(k)}" ${p ? 'aria-current="date"' : ""}><b>${K7[i]}</b><span>${pd(k).getDate() === 1 ? pd(k).getMonth() + 1 + "/1" : pd(k).getDate()}</span>${wi}</button><div class="t98 ${L.length > 1 ? "two" : ""}">${L.slice(0, 2).map((x) => {
        const lk = x.jm != null || x.done || pa, m = x.did || x.m;
        return `<button class="x98 ${x.done ? "dn" : pa ? "ms" : ""} ${Z.u === x.u ? "on" : ""}" ${lk ? "" : `data-hz="${x.u}"`} data-w="zsel|${x.u}" data-g="${g9(x)}" aria-label="${T9.jn(dfull(k), tv8(x), `${nm(x)} ${m}분`)}" style="--c:${cv(g9(x))}"><b>${nm(x)}</b><em>${x.done ? ic("check", 16) : ""}${m}분</em></button>`;
      }).join("") || "<small>휴식일</small>"}</div></div>`;
    });
    b.querySelector(".h8T").innerHTML = T;
    b.style.setProperty("--gy", G + "px");
    const l = b.querySelector(".h8L"), r = b.querySelector(".h8R"), g = l.querySelector(".h8b");
    if (g) for (const z of [72, 56, 40]) {
      g.style.fontSize = z + "px";
      if (g.getBoundingClientRect().right + 24 < r.getBoundingClientRect().left) break;
    }
  };
  document.addEventListener("pointerdown", (e) => {
    const s = on() && !e.button && e.target.closest?.("[data-hz]");
    if (!s) return;
    const f = F9(s.dataset.hz);
    if (!f) return;
    const x = f[2], b = $("#h8s"), R0 = b.getBoundingClientRect(), tc = e.pointerType !== "mouse", zs = [...b.querySelectorAll(".h8z")], pk = zs.find((z) => z.classList.contains("pk")), a0 = pk.dataset.hd === TODAY ? SK.n0 * 60 : 240, X0 = e.clientX, Y0 = e.clientY, sx = s.offsetLeft;
    let hold = !tc, go_ = 0, to = null, g = null;
    const ht = tc && setTimeout(() => {
      hold = true;
      navigator.vibrate?.(12);
      bg();
    }, 250), tm = (v) => hold && v.cancelable && v.preventDefault();
    if (tc) addEventListener("touchmove", tm, { passive: false });
    const bg = () => {
      go_ = 1;
      s.classList.add("dr");
      b.classList.add("dr");
      g = document.createElement("div");
      g.className = "h8q";
      b.append(g);
    }, mv = (v) => {
      if (!go_) {
        if (Math.hypot(v.clientX - X0, v.clientY - Y0) < 6) return;
        if (!hold) return end();
        bg();
      }
      v.preventDefault();
      s.style.transform = `translate(${v.clientX - X0}px,${v.clientY - Y0}px)`;
      const px = v.clientX - R0.left, py = v.clientY - R0.top, z = zs.find((q) => px >= q.offsetLeft && px < q.offsetLeft + q.offsetWidth && py >= q.offsetTop && py < q.offsetTop + q.offsetHeight);
      zs.forEach((q) => q.classList.toggle("ov", q === z && q !== pk));
      to = null;
      let t = "";
      if (z === pk && f[0] === pk.dataset.hd) {
        const n = Math.max(a0, Math.min(1410, Math.round((((s.classList.contains("x98") ? px : sx + v.clientX - X0) - pk.offsetLeft - 10) / (pk.offsetWidth - 20) * (1440 - a0) + a0) / 30) * 30)), q = W.find((q2) => q2.h === diff(f[0]) * 24 + Math.floor(n / 60));
        to = ["t", h5(n)];
        t = `${tl(h5(n))}${q ? wet8(q) ? `, ${q.sn ? "눈" : "비"} ${wet8(q)}${q.sn ? "cm" : "mm"}` : ", 비 없음" : ""}`;
      } else if (z) {
        const j = W90.judge(x, z.dataset.hd, f[0]);
        if (j[0] !== "no" && j[0] !== "me") to = ["d", z.dataset.hd];
        t = j[1];
        g.classList.toggle("rk", j[0] === "rk");
      }
      g.textContent = t;
      g.style.display = t ? "" : "none";
      g.style.left = Math.max(10, Math.min(px - g.offsetWidth / 2, R0.width - g.offsetWidth - 10)) + "px";
      g.style.top = Math.max(8, v.clientY - R0.top - 110) + "px";
    }, end = () => {
      clearTimeout(ht);
      removeEventListener("touchmove", tm);
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cx);
      removeEventListener("keydown", es, true);
      if (go_) W90.eat();
      g?.remove();
      b.classList.remove("dr");
      s.classList.remove("dr");
      s.style.transform = "";
      zs.forEach((q) => q.classList.remove("ov"));
    }, up = () => {
      const t = to, w = go_;
      end();
      if (!w || !t) return;
      if (t[0] === "t") stt(x.u, t[1]);
      else W90.drop8(x, t[1], f[0]);
    }, cx = () => end(), es = (v) => {
      if (v.key === "Escape") {
        v.preventDefault();
        v.stopPropagation();
        end();
      }
    };
    addEventListener("pointermove", mv, { passive: false });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cx);
    addEventListener("keydown", es, true);
  });
  document.addEventListener("keydown", (e) => {
    const s = e.target.closest?.("[data-hz]");
    if (!s || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const f = F9(s.dataset.hz), d = e.key === "ArrowRight" ? 1 : -1, u = s.dataset.hz;
    if (e.shiftKey) {
      const k = kn(f[0], d);
      if (k >= TODAY) W90.drop8(f[2], k, f[0]);
    } else stt(u, h5(Math.max(0, Math.min(1410, mt(tOf(f[2])) + 30 * d))));
    setTimeout(() => $(`[data-hz="${u}"]`)?.focus(), 30);
  });
  const ed8 = (k, fn, w = 1) => {
    const q = prA(k);
    if (!q || q[0].st !== "on") return 0;
    W9.id = q[0].id;
    W9.i = q[1];
    const p = paint;
    paint = () => {
    };
    let c = 0;
    try {
      W9.ed = null;
      A.ed9();
      try {
        lend(() => R.wk9({}));
      } catch (e) {
      }
      if (W9.ed) {
        fn(W9.ed);
        c = W9.ed && W9.ed.ch;
        A.es9(w);
      }
    } finally {
      W9.ed = null;
      paint = p;
    }
    re();
    return c;
  };
  W90.ed8 = ed8;
  W90.drop8 = (x, k, from) => {
    Z.u = x.u;
    const P = x.src === "p9" && from >= TODAY && mon(k) === mon(from), R_ = x.k === "run" ? runs(k, x.u).filter((y) => !y.done && y.jm == null) : [];
    if (P && x.k === "run" && (R_.length || risk(x, k)) && !R_.some((y) => y.src !== "p9")) {
      const o = JSON.stringify(Plan.d);
      ed8(k, (E) => {
        E.sel = dw(from);
        E.mv = 1;
        A.mv9(dw(k));
      });
      if (JSON.stringify(Plan.d) !== o) return;
    }
    if (from >= TODAY && R_.length === 1 && x.k === "run") return A.xch9(x.u, R_[0].u);
    A.m9(x.u, k);
  };
  Object.assign(W90, { fr, LY, TC, dhd, H8, OH, lend, mt, h5, bar, prA, wmin, wsum, ctl, dwb, dtl, ez, crs8, itm, nm, tOf, race8, trk, isN, big, cN, BIG, cells, askP, wsay });
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, N, fr, LY, TC, dhd, H8, lend, mt, h5, bar, prA, wmin, wsum, ctl, dwb, dtl, itm, nm, tOf, race8, trk, BIG, card, wxd, wxi, quiet, dayL, rec, after, ed8 } = W90, { pr9, on9, st9, g9, nm9, cv, til, tl, dl, dfull, span, hm9, sqb, sqs, lines, key9, risk, runs, snap, undo, redo, say9, ks7, wkS, wkN, kn, kd, dw, mon, wcnt, F9, K7, dgrid, its, vd9, W9, U } = T9, on = () => WIDE.on, M = K9.M, DK = P9.DK, OC = W90.OC = (g) => cv(g).replace("--", "--o");
  const W0 = (k) => mon(k), pw = (k) => prA(k), mv8 = (x, k) => !x.done && x.jm == null && k >= TODAY, mute = (f) => {
    const p = paint;
    paint = () => {
    };
    try {
      return f();
    } finally {
      paint = p;
    }
  };
  {
    const o = A.wk9;
    A.wk9 = (id, i) => {
      if (!on()) return o(id, i);
      const p = pr9(+id);
      if (!p) return;
      W9.id = +id;
      W9.i = i != null ? +i : p.st === "on" ? wkN(p) : p.at || 0;
      W9.ed = null;
      N.m = "week";
      N.wk = mon(p.st === "on" || p.st === "wait" ? wkS(p, W9.i) : TODAY);
      Z.u = null;
      TS.t = "p8";
      if (tab !== "train" || stack.length > 1) {
        tab = "train";
        stack = [{ n: "train", p: {} }];
      }
      paint("");
    };
  }
  {
    const o = A.min9;
    A.min9 = (u, m, ...r) => {
      const f = F9(u), x = f && f[2];
      if (on() && x && x.src === "p9" && x.k === "run" && f[0] >= TODAY && !x.race) {
        const p = prA(f[0]);
        if (p && p[0].st === "on" && !p[0].lv) {
          const k = f[0];
          kp(k, () => ed8(k, (E) => {
            E.sel = dw(k);
            A.tg9(dw(k), +m);
          }));
          return;
        }
      }
      o(u, m, ...r);
    };
  }
  const sl = () => {
    const p = prA(N.wk);
    return p && p[0].st === "on" ? p : null;
  };
  let CH0 = null;
  function kp(k, f) {
    const p = prA(k), b = p && wcnt(p[0], p[1]), s0 = p && !(N.ch && N.ch.id === p[0].id && N.ch.i === p[1]) ? snap() : null;
    f();
    if (s0) CH0 = s0;
    if (p) {
      const c = wcnt(p[0], p[1]);
      if (!N.ch || N.ch.id !== p[0].id || N.ch.i !== p[1]) N.ch = { id: p[0].id, i: p[1], b };
      N.ch.all = 0;
      if (c[1] === N.ch.b[1] && c[2] === N.ch.b[2] && !p[0].ov[p[1]]) N.ch = null;
    }
    if (Z.u && !F9(Z.u)) {
      const D7 = [k, ...Array.from({ length: 7 }, (_, i) => kn(mon(k), i)).filter((d) => d >= TODAY)], x = D7.flatMap((d) => dayL(d)).find((y) => y.k === "run") || dayL(k)[0];
      Z.u = x ? x.u : null;
    }
    re();
  }
  {
    const d0 = W90.drop8;
    W90.drop8 = (x, k, from) => {
      const g = () => d0(x, k, from);
      if (x.src === "p9" && mon(k) === mon(from || k)) return kp(k, g);
      if (from && x.k === "run" && dayL(k).some((y) => y.u !== x.u && !y.done && y.k === "run" && g9(y) === g9(x) && y.m === x.m)) return toast("그날에 같은 훈련이 있어요");
      const w = N.wk;
      g();
      if (from && N.m === "week") N.wk = w;
      re();
    };
  }
  X.n8rs = (k, ...z) => {
    kp(k, () => ed8(k, (E) => {
      const d = dw(k), o = E.days.includes(d);
      A.dd9(d);
      if (E.days.includes(d) !== o) {
        E.ch = 1;
        if (o) {
          delete E.pin[d];
          delete E.tg[d];
        }
      }
    }));
  };
  X.n8al = () => {
    const p = sl();
    if (!p) return;
    const k1 = [1, 2, 3, 4].map((i) => kn(N.wk, 7 * i)), v0 = k1.map(wmin);
    ed8(N.wk, (E) => {
      E.ch = 1;
    }, 2);
    const vi = k1.findIndex((k, i) => wmin(k) !== v0[i]), vt = vi < 0 ? "앞으로 계속 이렇게" : `앞으로 계속. ${prA(k1[vi])[1] + 1}주차 ${hm9(v0[vi])} → ${hm9(wmin(k1[vi]))}`;
    if (N.ch) N.ch.all = 1;
    re();
    const t = $("#toast");
    if (t) {
      const w = document.createTreeWalker(t, 4);
      let n;
      while (n = w.nextNode()) if (n.data.trim()) {
        n.data = vt;
        break;
      }
    }
  };
  X.n8bk = () => {
    const p = sl();
    if (!p) return;
    if (N.ch && N.ch.all && CH0) {
      const s = snap();
      undo(CH0)();
      N.ch = null;
      CH0 = null;
      if (!Z.u || !F9(Z.u)) {
        const x = Array.from({ length: 7 }, (_, i) => kn(N.wk, i)).filter((d) => d >= TODAY).flatMap((d) => dayL(d)).find((y) => y.k === "run");
        Z.u = x ? x.u : null;
      }
      re();
      return say9("처음 상태로 변경했어요", undo(s));
    }
    W9.id = p[0].id;
    W9.i = p[1];
    mute(() => A.rs90());
    N.ch = null;
    if (Z.u && !F9(Z.u)) Z.u = null;
    re();
  };
  X.n8m = (m) => {
    N.m = m;
    if (m === "month") {
      TS.cd = Z.u && F9(Z.u) ? F9(Z.u)[0] : N.wk <= TODAY && kn(N.wk, 6) >= TODAY ? TODAY : N.wk;
      TS.cm = TS.cd.slice(0, 8) + "01";
    }
    re();
  };
  X.n8wk = (k) => {
    N.wk = k;
    Z.u = null;
    N.lu = null;
    if (N.m === "month") {
      TS.cd = k;
      TS.cm = k.slice(0, 8) + "01";
    } else N.m = "week";
    re();
  };
  X.n8wm = (d) => X.n8wk(kn(N.wk, 7 * d));
  ctl.train = () => `${dwb(`${ic("plus", 18)}훈련 추가`)}<div class="n8-sg" role="tablist" aria-label="크기">${[["week", "한 주"], ["month", "한 달"], ["all", "프로그램"]].map(([k, t]) => `<button role="tab" aria-selected="${N.m === k}" class="${N.m === k ? "on" : ""}" data-w="n8m|${k}">${t}</button>`).join("")}</div>`;
  const rng = () => {
    const L = st9().L.filter((p) => p.st === "on" || p.st === "wait"), r = RL().filter((x) => S.races.includes(x.n)).map((x) => x.d), ds = Object.keys(Plan.d).filter((k) => dayL(k).length), s = mon([TODAY, ...L.map((p) => p.start), ...ds.filter((k) => k >= kd(-56))].sort()[0]), e = mon([kd(7 * 7), ...L.map((p) => kn(T9.w0(p), 7 * p.W.length - 1)), ...ds, ...r].sort().at(-1));
    return [s, Math.round((pd(e) - pd(s)) / 6048e5) + 1];
  };
  const lane = () => {
    const n = trk(), [s, c] = rng(), K = Array.from({ length: Math.max(c, Math.ceil(1700 / WW())) }, (_, i) => kn(s, 7 * i)), w = WW(), sh = N.m === "all", PL = st9().L.filter((p) => p.st === "on" || p.st === "wait" || p.st === "stop"), wt = (k) => {
      const p = prA(k);
      return p && p[0].st === "wait" ? p[0].W[p[1]].R.reduce((q, r) => q + r.m, 0) : 0;
    }, mx = Math.max(60, ...K.map((k) => Math.max(wmin(k), wt(k))), ...N.ls ? Object.values(N.ls) : []), R_ = RL().filter((x) => S.races.includes(x.n) && x.d >= s);
    const tags = PL.map((p) => {
      const i = Math.round((pd(T9.w0(p)) - pd(s)) / 6048e5), len = p.st === "stop" ? (p.at || 0) + 1 : p.W.length;
      return `<button class="pg8 ${p.st}" style="left:${i * w + 2}px;width:${len * w - 4}px" ${a("pm9", p.id)}><b>${esc(p.name)}</b></button>`;
    }).join("");
    if (sh) return `<div class="tl8 sh"><div class="nm8">${PL.map((p) => `<button class="n8-b sm" ${a("pm9", p.id)}>${esc(p.name)}<small>${p.st === "on" ? `${p.W.length}주 중 ${wkN(p) + 1}주차` : p.st === "wait" ? `${md(pd(p.start))} 시작` : "멈춤"}</small></button>`).join("")}${R_.map((r) => `<button class="n8-b sm" data-w="n8go|race|${RACES.indexOf(r)}">${ic("flag", 18)}${esc(r.n)}<small>${diff(r.d)}일 남음</small></button>`).join("")}</div></div>`;
    return `<div class="tl8" data-k="tl8" id="tl8"><div class="ti8" style="width:${K.length * w}px">${K.map((k, i) => {
      const p = prA(k), v = wt(k), ov = p && p[0].st === "on" && p[0].ov[p[1]] && Object.keys(p[0].ov[p[1]]).length, vis = N.m === "week" ? k === N.wk : TS.cm && (k.slice(0, 7) === TS.cm.slice(0, 7) || kn(k, 6).slice(0, 7) === TS.cm.slice(0, 7)), m0 = pd(k).getDate() <= 7;
      return `<button class="w8 ${vis ? "on" : ""} ${k === mon(TODAY) ? "nw" : ""} ${k < mon(TODAY) ? "pa" : ""}" data-wd="${k}" data-w="n8wk|${k}" style="left:${i * w}px;width:${w}px" aria-label="${p ? p[1] + 1 + "주차, " : ""}${span(k, kn(k, 6))}, ${hm9(v || wmin(k)) || "없음"}">${m0 ? `<s>${pd(k).getMonth() + 1}월</s>` : ""}${v ? `<span class="b8 wt" style="height:40px"><i style="height:${(v / mx * 40).toFixed(1)}px"></i></span>` : bar(k, mx, 40)}<small>${p ? p[1] + 1 : pd(k).getDate()}${ov ? "<q></q>" : ""}</small></button>`;
    }).join("")}${tags}${R_.map((r) => `<button class="rf8" data-w="n8go|race|${RACES.indexOf(r)}" style="left:${((pd(r.d) - pd(s)) / 6048e5 * w).toFixed(0)}px">${ic("flag", 16)}<b>${diff(r.d)}일 남음</b></button>`).join("")}</div></div>`;
  };
  const WW = () => TC() ? 48 : Math.max(32, Math.min(56, Math.floor((innerWidth - 84) / 40)));
  const cwd = () => {
    const l = LY(), w = innerWidth - (l === "p" ? 76 : TC() ? 88 : 84) - (l === "p" ? 0 : innerWidth >= 1680 ? 400 : 344) - (l === "w" ? innerWidth >= 1680 ? 320 : 280 : 0), o = TC() && innerWidth <= 1100 && l === "m" ? 24 : 48;
    return (w - o) / 7 - 4;
  };
  const LS8 = () => BIG() || cwd() < 76;
  const fit8 = (w) => {
    const e = w.querySelector("#wzds");
    if (!e) return;
    const C = [...e.querySelectorAll(".wz-dc")], sm = Math.max(60, ...C.map((c) => [...c.querySelectorAll(".wz-cd")].reduce((s, q) => s + +q.style.getPropertyValue("--m"), 0)));
    if (e.classList.contains("ls")) {
      const W_ = C[0].clientWidth - 64;
      Z.pm8 = Math.max(0.8, W_ * 0.86 / sm);
    } else Z.pm8 = Math.max(0.9, Math.min(5, (e.clientHeight - 10) * 0.84 / sm));
    e.style.setProperty("--pm", Z.pm8.toFixed(3) + "px");
    e.querySelectorAll(".wz-cd").forEach((c) => c.classList.toggle("sm8", !e.classList.contains("ls") && +c.style.getPropertyValue("--m") * Z.pm8 < 112));
  };
  const mini = (x, k) => `<button class="mi8 ${x.done ? "dn" : k < TODAY ? "ms" : ""} ${Z.u === x.u ? "on" : ""}" ${mv8(x, k) ? `data-drag="u|${x.u}"` : ""} style="--c:${cv(g9(x))};color:${OC(g9(x))}" data-w="zsel|${x.u}" aria-label="${dfull(k)}, ${nm(x)} ${x.did || x.m}분"><b>${x.jm != null ? "정모" : nm(x)}</b> <i>${x.did || x.m}</i></button>`;
  const wkh = () => {
    const k = N.wk, p = pw(k), own = wsum(k), c = p && p[0].st === "on" ? wcnt(p[0], p[1]) : [own.filter((x) => x.done).length, own.length, wmin(k)], ch = N.ch && p && N.ch.id === p[0].id && N.ch.i === p[1] ? N.ch : null, ov = p && p[0].st === "on" && p[0].ov[p[1]] && kn(k, 6) >= TODAY, q = W90.askQ && W90.askQ(), t = (n, m) => `${n}번 ${hm9(m) || "0분"}`;
    return `<div class="wh8"><button class="n8-i" aria-label="앞 주" data-w="n8wm|-1">${ic("back", 20)}</button><button class="n8-i" aria-label="다음 주" data-w="n8wm|1">${ic("right", 20)}</button><h2>${p ? p[1] + 1 + "주차" : span(k, kn(k, 6))}</h2><p>${ch ? `${t(ch.b[1], ch.b[2])} → <b>${ch.b[1] === c[1] ? hm9(c[2]) : t(c[1], c[2])}</b>` : `<b>${c[1] ? t(c[1], c[2]) : "비어 있음"}</b>${p ? `<span>${span(k, kn(k, 6))}</span>` : ""}`}</p><span class="f1"></span>${q && k === mon(TODAY) ? `<button class="n8-b" data-w="n8ask">${dl(q.L[0][0])} 훈련, 했나요?</button>` : ""}${p && p[0].st === "on" && kn(k, 6) >= TODAY ? `<div class="n8-sg ov8 ${ov ? "" : "no"}"><button class="${ov && !(ch && ch.all) ? "on" : ""}" ${ov ? "" : "disabled"} data-w="n8on">${p[1] + 1}주차만</button><button class="${ch && ch.all ? "on" : ""}" ${ov ? "" : "disabled"} data-w="n8al">앞으로 계속</button><button ${ov ? "" : "disabled"} data-w="n8bk">초기화</button></div>` : ""}</div>`;
  };
  X.n8on = () => toast("저장됨");
  const dh8 = (k) => {
    const p = sl(), d = dw(k), o = p && k >= TODAY && kn(k, 0) >= p[0].start, r = dayL(k).some((x) => x.src === "p9" && x.k === "run"), dn = dayL(k).some((x) => x.done);
    return `<div class="dh8 ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""}"><b>${K7[d]}</b><span>${pd(k).getDate() === 1 ? pd(k).getMonth() + 1 + "/1" : pd(k).getDate()}</span>${wxd(k) ? wxi(k, 24) : ""}${o && !dn ? `<button class="rs8 ${r ? "" : "on"}" aria-pressed="${!r}" aria-label="${dfull(k)} 쉬기" data-w="n8rs|${k}">휴식</button>` : ""}</div>`;
  };
  const col8 = (k) => `<div class="wz-dc ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${N.at === k ? "at" : ""}" data-day="${k}">${dayL(k).map((x) => card(x, k).replace('style="--c:', `style="color:${OC(g9(x))};--c:`)).join("")}${k >= TODAY ? `<button class="wz-ad ${dayL(k).length ? "" : "z"}" aria-label="${dfull(k)}에 추가" data-w="n8at|${k}">${ic("plus", 22)}</button>` : ""}</div>`;
  const week8 = () => {
    const ks = Array.from({ length: 7 }, (_, i) => kn(N.wk, i)), ls = LS8();
    return `${wkh()}<div class="bd8 ${W90.BIG() ? "bg98" : ""} ${ls ? "ls" : ""} ${ks.every((k) => k < TODAY) ? "pp" : ""}">${ls ? `<div class="wz-ds ls" id="wzds">${ks.map((k) => dh8(k) + col8(k)).join("")}</div>` : `<div class="hs8">${ks.map(dh8).join("")}</div><div class="wz-ds" id="wzds">${ks.map(col8).join("")}</div>`}</div><div class="nx8">${[1, 2].map((j) => {
      const k0 = kn(N.wk, 7 * j), p = pw(k0);
      return `<div class="nw8"><button data-w="n8wk|${k0}"><b>${p ? p[1] + 1 + "주차" : span(k0, kn(k0, 6))}</b><small>${p ? span(k0, kn(k0, 6)) + ", " : ""}${hm9(wmin(k0)) || "비어 있음"}</small></button><div>${Array.from({ length: 7 }, (_, i) => kn(k0, i)).map((k) => `<div data-day="${k}">${dayL(k).map((x) => mini(x, k)).join("") || `<span>${pd(k).getDate()}</span>`}</div>`).join("")}</div></div>`;
    }).join("")}</div>`;
  };
  const mon8 = () => {
    const f = pd(TS.cm || TS.cd.slice(0, 8) + "01"), y = f.getFullYear(), m = f.getMonth(), s = mon(iso(f)), n = Math.ceil((dw(iso(f)) + new Date(y, m + 1, 0).getDate()) / 7), h = (WIDE.iH() - 60 - 96 - 48 - 36 - 24 - (TC() && LY() === "p" ? 72 : 0)) / n, cap = Math.max(1, Math.floor((h - 30) / 27));
    let sum = 0;
    const rows = Array.from({ length: n }, (_, w) => {
      const k0 = kn(s, 7 * w), p = pw(k0), own = Array.from({ length: 7 }, (_2, d) => dayL(kn(k0, d))).flat(), t = own.reduce((q, x) => q + (x.did || x.m), 0), mv = own.some((x) => x.src !== "p9" && x.jm == null);
      return `<div class="wz-cr"><button class="wz-cw ${mon(TODAY) === k0 ? "cur" : ""}" data-wl="${k0}" ${mv ? `data-drag="wk|${k0}" data-nm="${md(pd(k0))} 주"` : ""} data-w="n8wk|${k0}"><b>${p ? p[1] + 1 + "주차" : ""}</b><small>${t ? hm9(t) : ""}</small></button>${Array.from({ length: 7 }, (_2, d) => {
        const k = kn(k0, d), L = dayL(k), o = pd(k).getMonth() !== m;
        if (!o) sum += L.reduce((q, x) => q + (x.did || x.m), 0);
        const mo = L.length > cap ? L.length - Math.max(1, cap - 1) : 0, V = mo ? L.slice(0, Math.max(1, cap - 1)) : L;
        return `<div class="wz-cc ${o ? "o" : ""} ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${Z.sel.includes(k) || !Z.sel.length && TS.cd === k ? "on" : ""}" data-day="${k}" role="button" tabindex="0" aria-pressed="${Z.sel.includes(k) || TS.cd === k}" aria-label="${dfull(k)}, ${L.map((x) => nm(x) + " " + x.m + "분").join(", ") || "비어 있어요"}"><span class="wz-cn"><b>${pd(k).getDate() === 1 ? innerWidth < 1300 ? pd(k).getMonth() + 1 + "/1" : md(pd(k)) : pd(k).getDate()}</b>${wxd(k) ? wxi(k, 20) : ""}</span>${V.map((x) => `<span class="ch8 ${x.done ? "dn" : k < TODAY ? "ms" : ""} ${Z.u === x.u ? "on" : ""}" ${mv8(x, k) ? `data-drag="u|${x.u}"` : ""} data-ci="${x.u}" style="--c:${cv(g9(x))};color:${OC(g9(x))}"><b>${x.jm != null ? "정모" : nm(x)}</b><i>${x.did || x.m}</i></span>`).join("")}${mo ? `<small class="wz-mo">${mo}개 더</small>` : ""}</div>`;
      }).join("")}</div>`;
    }).join("");
    return `<div class="wh8"><button class="n8-i" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 20)}</button><button class="n8-i" aria-label="다음 달" ${a("cmv", 1)}>${ic("right", 20)}</button><h2>${y}년 ${m + 1}월</h2><p><b>${hm9(sum) || ""}</b></p><span class="f1"></span><button class="n8-b ${Z.multi ? "on" : ""}" aria-pressed="${!!Z.multi}" data-w="mul">여러 날</button><button class="n8-b" data-w="n8td8">오늘</button></div><div class="mo8"><div class="wz-cr h"><span></span>${[...K7].map((x) => `<span>${x}</span>`).join("")}</div>${rows}</div>`;
  };
  X.n8td8 = () => {
    TS.cd = TODAY;
    TS.cm = TODAY.slice(0, 8) + "01";
    N.wk = mon(TODAY);
    Z.u = null;
    re();
  };
  const fb8 = W90.fb8 = (K, { pv, p, rp, days, hd, W: W2, pk, pr } = {}) => {
    const dl8 = (k) => pr ? dayL(k).filter((x) => x.k === "run" ? T9.hit(pr, x) : x.pid === pr.id) : dayL(k), wn8 = (k) => pr ? Array.from({ length: 7 }, (_, d) => dl8(kn(k, d))).flat().reduce((s, x) => s + (x.did || x.m), 0) : wmin(k), wi8 = (k) => Math.round((pd(k) - pd(T9.w0(pr))) / 6048e5);
    const w = (innerWidth - (LY() === "p" ? 76 : 84) - (LY() === "p" ? 0 : innerWidth >= 1680 ? 400 : 344) - (LY() === "w" || hd && innerWidth >= 1200 ? 300 : 0) - 48 - 78 - 84) / 7, nmx = w > 90, T = K.map((k) => pv ? pv.m[k] || 0 : wn8(k)), mx = Math.max(60, ...T), es = [];
    const P_ = pr || on9(), time = !pv && P_ && P_.p && P_.p.aim === "time" && P_.p.now;
    return `<div class="fb8 ${pv ? "pv" : ""}" data-k="fb8" id="fb8"><div class="fr8 h"><span></span>${[...K7].map((x, d) => hd ? hd(x, d) : `<span>${x}</span>`).join("")}<span></span></div>${K.map((k0, i) => {
      const q = pv ? null : pr ? [pr, wi8(k0)] : pw(k0), wi = pv ? Math.round((pd(k0) - pd(mon(pv.s))) / 6048e5) : q ? q[1] : -1, nwk = pv ? W2.length : q ? q[0].W.length : 0, lb = wi >= 0 && wi < nwk ? wi + 1 + "주차" : md(pd(k0));
      let e = "";
      if (time && q && q[0] === P_ && q[1] % 2 === 1) {
        try {
          const v = P9.est(P_.p, q[1] + 1);
          v && v.lo && (e = P9.hms(v.lo));
        } catch {
        }
      }
      return `<div class="fr8 ${k0 === mon(TODAY) ? "nw" : ""} ${pk === wi && pv ? "pk" : ""} ${wi >= 0 && wi < nwk ? "" : "ou"}" data-r="${k0}"><button class="fl8" ${pv ? wi >= 0 && wi < nwk ? `data-w="n8pw|${wi}"` : "disabled" : `data-w="n8wk|${k0}"`}><b>${lb}</b></button>${Array.from({ length: 7 }, (_, d) => {
        const k = kn(k0, d), L = pv ? pv.d[k] || [] : dl8(k), O = pv ? L.filter((x) => !x.nw) : [], bad = pv && L.some((x) => x.nw) && O.some((x) => x.k === "run"), m1 = !pv && L.length === 1 && mv8(L[0], k);
        return `<button class="fc8 ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${L.some((x) => x.u && x.u === Z.u) ? "on" : ""} ${bad ? "bad" : ""}" data-day="${k}" ${m1 ? `data-drag="u|${L[0].u}"` : ""} ${pv && wi < 0 ? "disabled" : ""} data-w="${pv ? `n8pw|${wi}` : `n8cl|${k}`}" aria-label="${dfull(k)}, ${L.map((x) => nm(x) + " " + (x.did || x.m) + "분").join(", ") || "비어 있음"}">${L.slice(0, 2).map((x) => `<span class="${pv && x.nw ? "nw" : ""} ${x.done ? "dn" : k < TODAY ? "ms" : ""}" style="--c:${cv(g9(x))};color:${OC(g9(x))}">${nmx && L.length < 2 ? `<b>${x.jm != null ? "정모" : nm(x)}</b>` : ""}<i>${x.did || x.m}</i></span>`).join("") || `<em>${pd(k).getDate() === 1 ? pd(k).getMonth() + 1 + "월" : pd(k).getDate()}</em>`}</button>`;
      }).join("")}<span class="ft8"><u style="width:${(T[i] / mx * 100).toFixed(0)}%"></u><b>${T[i] ? hm9(T[i]) : ""}</b>${e && e !== N.le && (N.le = e) ? `<small>${e}</small>` : ""}</span></div>`;
    }).join("")}</div>`;
  };
  const all8 = () => {
    N.le = "";
    const [s, n] = rng();
    return fb8(Array.from({ length: Math.max(n, 16) }, (_, i) => kn(s, 7 * i)));
  };
  X.n8cl = (k) => {
    TS.cd = k;
    N.wk = mon(k);
    const x = dayL(k)[0];
    N.dp = 1;
    if (x) return X.zsel(x.u);
    Z.u = null;
    re();
  };
  const L_ = Z.lib, GN = [["e", "편하게"], ["l", "오래"], ["w", "달리기와 걷기"], ["t", "꾸준히"], ["f", "빠르게"], ["h", "언덕"], ["r", "대회 페이스"]];
  const libs = () => W90.libs(), mine8 = () => {
    try {
      const t = H8(lend(() => R9.strT ? R9.strT() : ""));
    } catch {
    }
    return S.my9l || S.mine9 || S.m9l || [];
  };
  const lib8 = W90.lib8 = () => {
    const k = N.lk || "run", L = k === "my" ? my8() : (L_.k = k, libs());
    return `<div class="n8-sg w3">${[["run", "러닝"], ["str", "헬스"], ["my", "내 것"]].map(([q, t]) => `<button class="${k === q ? "on" : ""}" data-w="n8lk|${q}">${t}</button>`).join("")}</div>${N.at ? `<p class="at8">${dl(N.at)} ${md(pd(N.at))}에 추가<button class="n8-i" aria-label="날 풀기" data-w="n8at|">${ic("x", 18)}</button></p>` : Z.sel.length > 1 ? `<p class="at8">${Z.sel.length}일에 추가<button class="n8-i" aria-label="풀기" data-w="selx">${ic("x", 18)}</button></p>` : ""}${k !== "my" ? `<div class="ck8">${[20, 30, 45, 60, 90].filter((m) => k === "run" || m <= 60).map((m) => `<button class="${L_.m === m ? "on" : ""}" data-w="lm|${m}">${m}</button>`).join("")}<span>분</span></div>` : ""}${k === "run" ? `<div class="gk8">${GN.map(([g, n]) => `<button class="${L_.g === g ? "on" : ""}" style="--c:${cv(g)}" data-w="lg|${g}"><i></i>${n}</button>`).join("")}</div>` : ""}<div class="ll8">${L.map((x) => `<button class="${N.lb === x.key ? "on" : ""}" data-w="lput|${x.key}" data-drag="lib|${x.key}" style="--c:${cv(x.g)}">${x.k === "str" ? til("s", 36) : `<span class="sv8">${sqs({ ...x, p0: 0 }, 22) || til(x.g, 30)}</span>`}<span class="f1"><b>${x.n}</b><small>${x.m}분${x.k === "str" ? ", " + x.sub : ""}</small></span></button>`).join("") || `<p class="n8-m">${k === "my" ? "직접 짠 훈련이 여기에" : `${L_.m}분에 맞는 훈련이 없어요`}</p>`}</div>${W90.others ? `<div class="ot8">${W90.others()}</div>` : ""}<div class="nb8"><button class="n8-b on" ${a("new9")}>${ic("flag", 18)}새 프로그램</button><button class="n8-b" ${a("my9")}>${ic("pen", 18)}직접 짜기</button></div>`;
  };
  const my8 = () => (R9.mine9 ? R9.mine9() : S.my9 || []).filter((q) => q && q.k).map((q) => q.k === "str" ? { key: "m|" + q.id, k: "str", id: q.sid, m: SET(q.sid).m, g: "s", n: q.n, sub: `${SET(q.sid).mv.length}가지` } : { key: "m|" + q.id, k: "run", g: q.g || "e", m: q.m, i: { v: q.v }, id: P9.LID[q.g || "e"], n: q.n, sub: "" });
  {
    const o = Z.libx;
    Z.libx = (v) => {
      if (v[0] === "m") {
        const x = my8().find((q) => q.key === v);
        return x && { ...x, u: "lib" };
      }
      return o(v);
    };
  }
  X.n8lk = (k) => {
    N.lk = k;
    N.lb = null;
    if (k !== "my") {
      L_.k = k;
      if (k === "str") L_.m = Math.min(60, L_.m);
    }
    re();
  };
  X.n8at = (k) => {
    N.at = k || null;
    N.lb = null;
    if (k) {
      TS.cd = k;
      if (LY() !== "w") N.dw = 1;
    }
    re();
  };
  X.lput = (...v) => {
    const key = v.filter((q) => typeof q === "string").join("|"), x = Z.libx(key);
    if (!x) return;
    if (N.at) {
      const k = N.at;
      N.at = null;
      N.dw = 0;
      return Z.put(x, [k], 1);
    }
    if (Z.sel.length > 1) {
      const s = [...Z.sel];
      N.dw = 0;
      return Z.put(x, s, 1);
    }
    N.lb = key;
    Z.u = null;
    N.dp = 1;
    N.lt = N.lt || S.lt9 || "19:00";
    if (LY() !== "w") N.dw = 0;
    re();
  };
  X.n8pt = (k) => {
    const x = Z.libx(N.lb);
    if (!x) return;
    N.lb = null;
    N.dp = 0;
    Z.put(x, [k], 1);
  };
  const libD = () => {
    const x = Z.libx(N.lb);
    if (!x) return "";
    return `${dhd(x.n, `${x.m}분`)}${x.k === "run" ? `<div style="--c:${cv(x.g)}">${sqb(x)}${lines(x)}</div>` : `<div class="mv8l">${SET(x.id).mv.map((k) => `<span>${MOVES[k].n}</span>`).join("")}</div>`}<h3 class="n8-t">언제</h3>${dgrid(kn(TODAY, -pd(TODAY).getDay()), 5, (k) => `${k < TODAY ? "disabled" : ""} data-w="n8pt|${k}"`, (k) => k === TODAY)}`;
  };
  const tv8 = (x) => T9.tv({ ...x, t: tOf(x) });
  const dayP = () => {
    const u = Z.u && F9(Z.u), k = u ? u[0] : TS.cd || TODAY, L = dayL(k), ls = L.length > 1 || L.length && !u ? `<div class="dl8">${L.map((x) => `<button class="${Z.u === x.u ? "on" : ""}" style="--c:${cv(g9(x))}" data-w="zsel|${x.u}"><i></i><b>${x.jm != null ? "정모" : nm(x)} ${x.did || x.m}분</b><small>${x.done ? "했어요" : tv8(x)}</small></button>`).join("")}</div>` : "";
    if (u) return ls + dtl();
    if (Z.sel.length > 1) return `${dhd(`${Z.sel.length}일 고름`, "", 0)}<p class="n8-m">${Z.sel.map((q) => pd(q).getDate() + "일").join(", ")}</p><button class="n8-b on" data-w="n8dr">훈련 선택</button>`;
    return `${dhd(dfull(k), "", LY() === "p")}${ls || (L.length ? "" : `<p class="n8-m">${k < TODAY ? "쉰 날" : "비어 있음"}</p>`)}${k >= TODAY ? `<button class="n8-b on" data-w="n8at|${k}">${ic("plus", 18)}이날에 추가</button>` : ""}`;
  };
  X.n8dr = () => {
    if (LY() !== "w") N.dw = 1;
    N.dp = 0;
    re();
  };
  WM.train = (p) => {
    if (p && p.t) {
      const t = p.t;
      delete p.t;
      if (t === "str") {
        setTimeout(() => X.nav("gym"));
        return "";
      }
      if (t === "run") N.dw = 1;
      if (t === "cal") N.m = "month";
    }
    TS.t = "p8";
    rec();
    if (W90.isN() && !N.sk) return WM.new9({ root: 1 });
    if (!TS.cd) TS.cd = TODAY;
    if (Z.u !== N.lu) {
      const f = Z.u && F9(Z.u);
      if (f && N.m === "week") N.wk = mon(f[0]);
      N.lu = Z.u;
    }
    {
      const f = Z.u && F9(Z.u);
      if (f) N.kp = { k: f[0], p: f[2].pid, o: f[2].o, g: f[2].g, t: f[2].k, r: f[2].k === "str" ? f[2].id : 0, n: TODAY };
      else if (Z.u) {
        const q = N.kp, L = q ? dayL(q.k).filter((x2) => x2.k === q.t && x2.pid === q.p) : [], x = L.find((x2) => x2.o === q.o) || L.find((x2) => x2.g === q.g) || L[0];
        Z.u = x ? x.u : null;
        if (x) N.lu = x.u;
      }
    }
    if (!Z.u && !N.lb && !N.at && !N.ask && LY() !== "p" && N.m !== "month") {
      const L = [];
      for (let i = 0; i < 7; i++) {
        const k = kn(N.wk, i);
        dayL(k).forEach((x) => L.push([k, x]));
      }
      const q = L.find(([k, x]) => !x.done && k >= TODAY) || L.at(-1);
      if (q && N.m === "week") {
        Z.u = N.lu = q[1].u;
      }
    }
    return fr({ c: "pl m-" + N.m, ln: "더할 훈련", l: N.m === "all" && LY() === "w" && !N.dw ? "" : lib8(), top: N.m === "all" ? "" : lane(), s: N.m === "month" ? mon8() : N.m === "all" ? W90.prog98() : week8(), d: N.ask ? `${dhd("했나요?")}${W90.askBar ? W90.askBar() : ""}` : N.lb ? libD() : dayP(), h: LY() === "w" || N.dw ? null : ["훈련 추가", "plus", 'data-w="n8dw"'] });
  };
  WN.train = (w, p) => {
    if (!w.querySelector(".pl")) return WN.new9 && WN.new9(w, p);
    if (N.m === "week") {
      after();
      fit8(w);
    }
    const t = w.querySelector("#tl8"), c = t && t.querySelector(".w8.on");
    if (t) {
      const x0 = t.querySelector(".nw"), W_ = WW();
      if (!N.tls) {
        N.tls = 1;
        t.scrollLeft = x0 ? Math.max(0, x0.offsetLeft - 2 * W_) : 0;
      } else if (c && (c.offsetLeft < t.scrollLeft || c.offsetLeft + W_ > t.scrollLeft + t.clientWidth)) t.scrollLeft = c.offsetLeft - 2 * W_;
    }
    const f = w.querySelector("#fb8");
    if (f && !N.fbs) {
      N.fbs = 1;
      const x = f.querySelector(".nw");
      if (x) f.scrollTop = Math.max(0, x.offsetTop - 140);
    }
    if (!f) N.fbs = 0;
    (Z.aft || []).forEach((g) => {
      try {
        g(w);
      } catch (e) {
      }
    });
  };
  document.addEventListener("click", (e) => {
    if (on() && tab === "train" && e.target.closest(".wz-cc") && !Z.multi && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      N.lb = null;
      N.dp = 1;
    }
  }, true);
  {
    const z = X.zsel;
    X.zsel = (u) => {
      N.lb = null;
      N.at = null;
      N.ask = 0;
      z(u);
    };
  }
  {
    const z = X.n8x;
    X.n8x = () => {
      N.lb = null;
      N.ask = 0;
      z();
    };
  }
  const pre = {};
  W90.pre8 = (key, f) => {
    if (key in pre) return pre[key];
    let t = "";
    const c = N.ch ? { ...N.ch } : null, l = [N.ls, N.lj, N.lid, N.wj, N.lb, N.lwk];
    try {
      t = quiet((g) => {
        f();
        return g();
      }) || "";
    } catch (e) {
    }
    N.ch = c;
    [N.ls, N.lj, N.lid, N.wj, N.lb, N.lwk] = l;
    return pre[key] = String(t);
  };
  W90.prx = () => {
    for (const k in pre) delete pre[k];
  };
  const NQ = ["목표", "지금", "몇 주", "언제"], sgl = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.round(s % 60);
    return (h ? h + "시간 " : "") + (m ? m + "분" : "") + (x ? " " + x + "초" : "");
  };
  const pvw = () => {
    const p = M.p, rp = W90.real9(p), z = P9.weeks(rp), W2 = z.W || [], s = W90.st09(p), nov = P9.novice(rp), o = on9(), d = {}, m = {}, K0 = mon(TODAY) < mon(s) ? mon(TODAY) : mon(s), n = Math.round((pd(mon(s)) - pd(K0)) / 6048e5) + W2.length, cut = o && (p.st === 3 || p.st === 0 && 0);
    if (W2.length) Object.assign(d, T9.sim(() => {
      const z2 = st9(), pr = { id: (z2.n || 0) + 1, name: "", st: o && p.st === 2 ? "wait" : "on", start: s, p: { ...rp, n: p.days.length }, W: W2, ov: {}, next: p.next };
      z2.n = pr.id;
      if (p.st === 3) T9.onL().forEach((x) => {
        x.at = wkN(x);
        x.st = "stop";
        x.off = TODAY;
        T9.strip(x);
      });
      z2.L.unshift(pr);
      T9.fill9(pr);
      const q = {};
      for (let i = 0; i < n * 7; i++) {
        const k = kn(K0, i), L = dayL(k).map((x) => x.k === "run" && T9.hit(pr, x) ? { ...x, nw: 1 } : x);
        if (L.length) q[k] = L;
      }
      return q;
    }) || {});
    const K = Array.from({ length: n }, (_, i) => kn(K0, 7 * i));
    K.forEach((k) => m[k] = Array.from({ length: 7 }, (_, i) => d[kn(k, i)] || []).flat().filter((x) => x.k === "run").reduce((q, x) => q + (x.did || x.m), 0));
    return { p, rp, z, W: W2, s, d, m, K, cut: cut && o, bad: Object.keys(d).filter((k) => d[k].some((x) => x.nw) && d[k].some((x) => !x.nw && x.k === "run")) };
  };
  W90.pvw = pvw;
  const qp = (H, i, p) => {
    const b = H[i];
    b.querySelectorAll(".aw9,.wc9,#gr9,.sm99,.dw9").forEach((e) => {
      const h = e.previousElementSibling;
      if (h && (h.classList.contains("h9") || h.classList.contains("hq9") && i === 3)) h.remove();
      e.remove();
    });
    b.querySelectorAll('[data-a^="lg9|"]').forEach((e) => {
      const c = e.parentElement, h = c.previousElementSibling;
      if (h && h.classList.contains("h9")) h.remove();
      c.remove();
    });
    b.querySelectorAll(".h9").forEach((e) => /전체 일정|^몇 주|첫 주|^\s*1주차/.test(e.textContent) && e.remove());
    b.querySelectorAll(".r9").forEach((e) => e.remove());
    if (i === 3) {
      const e = b.querySelector(".h9");
      if (e && /^시작하는 날/.test(e.textContent.trim())) e.remove();
    }
    return b.innerHTML;
  };
  const cmp8 = (p, rp) => {
    if (p.race) return "";
    const L = P9.wksOf(rp), time = p.aim === "time";
    return `<div class="cp8" data-k="cp8">${L.map((w) => {
      const no = P9.okW(rp, w), W2 = no ? null : P9.weeks({ ...rp, weeks: w }), Q = W2 && !W2.no ? W2.W.map((q) => q.R.reduce((s, r) => s + r.m, 0)) : [], mx = Math.max(60, ...Q), e = time && !no ? P9.est(rp, w) : 0, ln = time && !no ? P9.lane({ ...rp, weeks: w }) : 0, lg = W2 && !W2.no ? Math.max(...W2.W.flatMap((q) => q.R.map((r) => r.m))) : 0;
      return `<button class="${p.weeks === w ? "on" : ""} ${no ? "no" : ""}" aria-pressed="${p.weeks === w}" ${a("w9", w)}><b>${w}주</b>${no ? `<small>${no}</small>` : `<strong>${e ? P9.hms(e.lo) : lg + "분"}</strong><small>${e ? ["보통", "도전", "어려움"][ln] : "가장 오래"}</small><span>${Q.map((v) => `<i style="height:${(v / mx * 100).toFixed(0)}%"></i>`).join("")}</span>`}</button>`;
    }).join("")}</div>`;
  };
  WM.new9 = (pp) => {
    if (M.p && M.p.race && M.p.st === 2 && on9()) M.p.st = 3;
    const H = W90.steps(), v = pvw(), { p, rp, z, W: W2, s } = v, nar = innerWidth < 1200 || LY() === "p", ok = p.aim && (p.aim !== "race" || p.race) && !z.no && p.days.length, A4 = W90.ans(p), e = p.aim === "time" && !z.no ? P9.est(rp, p.weeks, p.days.length) : 0, end = p.race ? p.race.d : kn(mon(s), W2.length * 7 - 1), gr = H[2].querySelector("#gr9"), grh = gr ? p.aim === "go" && W2.length && Math.max(...W2.flatMap((q) => q.R.map((r) => r.g === "w" ? r.run || 0 : r.m))) <= (p.can || 1) ? gr.outerHTML.replace("주 뒤 이어서", "주 뒤 한 주에") : gr.outerHTML : "", Q = H.map((_, i) => qp(H, i, p)), EM = Q.map((h) => !/<button|<input/.test(h)), nov = P9.novice(rp);
    N.pk = Math.min(N.pk || 0, Math.max(0, W2.length - 1));
    if (N.nq == null) N.nq = nar ? -1 : 0;
    const st = `<button class="n8-b on go8" ${ok ? "" : "disabled"} ${a("mk99")}>${ic("check", 18)}이 프로그램으로</button>`, sm = ["목표", "지금", "몇 주", "언제"], S1 = [p.aim === "time" ? `${DK[p.dist]} 기록` : A4[0], A4[1].replace(/, 주 /, ", "), `${p.weeks}주`, md(pd(s))];
    const hd = (x, d) => {
      const o = p.days.includes(d), li = (p.long || []).indexOf(d), l = li >= 0;
      return `<span class="hd8 ${o ? "on" : ""}"><button aria-pressed="${o}" aria-label="${x}요일" ${a("kd9", d)}>${x}</button>${nov ? "" : `<button class="lg ${li === 0 ? "on" : li === 1 ? "l2" : ""}" aria-pressed="${l}" aria-label="${x}요일에 ${li === 1 ? "예비" : "오래"}" ${a("lg9", d)}>${li === 1 ? "예비" : "오래"}</button>`}</span>`;
    };
    const w = W2[N.pk], RV_ = w ? Array.from({ length: 7 }, (_, i) => (v.d[kn(kn(mon(s), 7 * N.pk), i)] || []).filter((x) => x.nw && x.k === "run").map((x) => ({ ...x, d: i }))).flat() : [], R_ = RV_.length ? RV_ : w ? P9.place(w.R.map((r, j) => ({ ...r, j })), p.days, { long: p.long, nov, first: !N.pk }).sort((a2, b) => a2.d - b.d) : [];
    const res = `${LY() === "p" ? `<button class="n8-i xc98" aria-label="닫기" data-w="n8x">${ic("x", 22)}</button>` : ""}<div class="rs9w"><small>${p.aim === "time" ? `${DK[p.dist]} ${sgl(p.goal)}` : A4[0]}</small><h2>${e ? `될 기록 ${P9.hms(e.lo)}` : `${W2.length || p.weeks}주`}</h2><p>${md(pd(s))} ~ ${md(pd(end))}, 주 ${p.days.length}번</p></div>${TC() || LY() === "p" ? "" : st}${z.no ? `<p class="wa9">${ic("alert", 18)}<span>${z.no}</span></p>` : ""}${v.cut ? `<p class="nt8">「${esc(v.cut.name)}」은 오늘 멈춤</p>` : ""}${v.bad.length && !N.bok ? `<div class="bd9"><p>${dfull(v.bad[0])}이 ${dayL(v.bad[0]).some((x) => x.jm != null) ? "정모" : "추가한 훈련"}와 겹쳐요</p><button class="n8-b" data-w="n8bd">요일 변경</button><button class="n8-b" data-w="n8bk9">그대로</button></div>` : ""}${grh}${w ? `<h3 class="n8-t">${N.pk + 1}주차</h3><div class="wl8">${R_.map((r) => {
      const x = { ...r, k: "run", n: P9.NM[r.g], id: P9.LID[r.g], p0: nov ? 1 : 0 };
      return `<div>${til(r.g, 34)}<span class="f1"><b>${K7[r.d]} ${P9.NM[r.g]} ${r.m}분</b><small>${key9(x)}</small></span></div>`;
    }).join("")}</div>` : ""}`;
    return fr({ c: "nw n8n " + (nar ? "nar" : "fx"), l: nar ? "" : `<div class="nq8">${Q.map((h, i) => EM[i] ? "" : `<section><h3>${NQ[i]}</h3><div class="pg9 nw9">${h}</div></section>`).join("")}</div>`, ln: "네 물음", s: `${nar ? `<div class="q48">${S1.map((t, i) => EM[i] ? `<span class="em98"><small>${sm[i]}</small><b>${esc(t)}</b></span>` : `<button class="${N.nq === i && N.dp ? "on" : ""}" data-w="n8nq|${i}"><small>${sm[i]}</small><b>${esc(t).replace(/, \d+번$/, '<i class="q98">$&</i>').replace(/^(\d[\d.]*km )(?=\d+시간 \d)/, '<i class="q98">$1</i>')}</b></button>`).join("")}</div>` : ""}${cmp8(p, rp)}${W2.length ? fb8(v.K, { pv: v, p, rp, hd, W: W2, pk: N.pk }) : `<div class="em8">${z.no ? `<p class="wa9">${z.no}</p>` : "<p>목표를 골라요</p>"}</div>`}`, d: nar && N.nq >= 0 && N.dp ? `${dhd(NQ[N.nq])}<div class="nq8"><div class="pg9 nw9">${Q[N.nq]}</div></div>` : res, h: ok && (TC() || LY() === "p") ? ["이 프로그램으로", "check", a("mk99")] : null }).replace('n8-l "', 'n8-l op"');
  };
  X.n8nq = (i) => {
    if (N.nq === +i && N.dp) {
      N.dp = 0;
      N.nq = -1;
    } else {
      N.nq = +i;
      N.dp = 1;
    }
    re();
  };
  X.n8pw = (i) => {
    if (+i < 0) return;
    N.pk = +i;
    N.nq = -1;
    if (LY() === "p") N.dp = 1;
    re();
  };
  X.n8bd = () => {
    document.querySelectorAll(".hd8").forEach((e) => e.animate([{ background: "var(--act)" }, {}], 700));
  };
  X.n8bk9 = () => {
    N.bok = 1;
    re();
  };
  WN.new9 = (w) => {
    if (!N.nst) {
      N.nst = 1;
      const f = w.querySelector("#fb8"), r = f && f.querySelector(".fr8:not(.h):not(.ou)");
      if (r) f.scrollTop = Math.max(0, r.offsetTop - 150);
    }
    K9.wire && K9.wire();
  };
  {
    const o = A.new9;
    A.new9 = (...q) => {
      if (on()) {
        N.nst = 0;
        N.pk = 0;
        N.bok = 0;
        N.nq = null;
        N.dp = 0;
        N.dw = 0;
        N.ph = 0;
      }
      return o(...q);
    };
  }
  {
    const o = A.mk99;
    A.mk99 = (...q) => {
      if (on()) {
        N.ls = null;
        N.lj = null;
        N.wk = mon(W90.st09(M.p));
        N.m = "week";
        N.tls = 0;
        N.dp = 0;
        N.nq = null;
        N.pvd = null;
        N.q8 = null;
      }
      return o(...q);
    };
  }
  W90.new8 = () => {
    const q = N.q8 = N.q8 || { s: 0 }, C = [[1, "처음"], [10, "10분"], [20, "20분"], [30, "30분"], [60, "60분"]], bk = q.s ? `<span class="q8a">${q.s > 0 ? `<button class="n8-r sm" data-w="n8q|b|0">${C.find((c) => c[0] === q.can)[1]}</button>` : ""}${q.s > 1 ? `<button class="n8-r sm" data-w="n8q|b|1">한 주에 ${q.n}번</button>` : ""}</span>` : "";
    if (q.s === 0) return `<p>오늘</p><h1 class="h8b q">쉬지 않고 몇 분 뛰어요?</h1><div class="r">${C.map(([v, t]) => `<button class="n8-r" data-w="n8q|can|${v}">${t}</button>`).join("")}</div>`;
    if (q.s === 1) return `${bk}<h1 class="h8b q">한 주에 몇 번 뛰어요?</h1><div class="r">${[2, 3, 4].map((v) => `<button class="n8-r" data-w="n8q|n|${v}">${v}번</button>`).join("")}</div>`;
    const p = M.p, s = W90.st09(p);
    return `${bk}<h1 class="h8b q">${p.days.map((d) => K7[d]).join(", ")}</h1><p class="s">${md(pd(s))}부터 ${p.weeks}주</p><div class="r">${TC() ? "" : '<button class="n8-r on" data-w="n8st">시작</button>'}<button class="n8-r" ${a("new9")}>바꾸기</button></div>`;
  };
  X.n8q = (t, v) => {
    const q = N.q8;
    if (t === "b") {
      q.s = +v;
      N.pvd = null;
      N.hw = 0;
      N.hd = null;
      return re();
    }
    if (t === "can") {
      q.can = +v;
      q.s = q.n ? 2 : 1;
    } else {
      q.n = +v;
      q.s = 2;
    }
    if (q.s === 2) {
      mute(() => {
        W90.new0();
        const go_ = q.can < 30;
        A.aim9(go_ ? "go" : "fin");
        M.p.now = 0;
        M.p.kn = 0;
        if (!go_) A.dist9(10);
        A.can9(q.can);
        A.n9(q.n);
        W90.steps();
      });
      const v8 = pvw();
      N.pvd = v8.d;
      N.hw = Math.min(1, Math.round((pd(mon(v8.s)) - pd(mon(TODAY))) / 6048e5));
      N.hd = null;
    }
    re();
  };
  X.n8st = () => {
    A.mk99();
    X.nav("today");
    N.hw = 1;
    N.hd = null;
    re();
  };
  {
    const m0 = WM.my9;
    WM.my9 = (p) => {
      const t = H8(m0(p));
      t.querySelector(".wz-top")?.remove();
      const nb = t.querySelector(".wz-nb");
      nb?.querySelector('[aria-label="뒤로"]')?.remove();
      return `<div class="n8 my8">${[...t.children].map((e) => e.outerHTML).join("")}</div>`;
    };
  }
  window.addEventListener("keydown", (e) => {
    if (!on() || e.metaKey || e.ctrlKey || e.altKey) return;
    const ae = document.activeElement;
    if (/INPUT|TEXTAREA|SELECT/.test(ae?.tagName || "") && ae.type !== "range") return;
    if ($("#layer").innerHTML) {
      return;
    }
    const k = e.key, s = () => {
      e.preventDefault();
    };
    if (k === "/") {
      s();
      return X.n8f();
    }
    if (/^[1-6]$/.test(k)) {
      s();
      return X.nav(["today", "train", "gym", "find", "meet", "rec"][k - 1]);
    }
    if (k === "?" && tab !== "train") {
      s();
      return X.zkey();
    }
    if (k === "Escape" && N.ph) {
      s();
      return X.phx();
    }
    if (k === "Escape" && (N.dw || N.dp || N.ph || N.at || N.lb)) {
      s();
      N.dw = 0;
      return X.n8x();
    }
    if (tab === "train" && stack.length === 1) {
      const m = { w: "week", m: "month", s: "all", "ㅈ": "week", "ㅡ": "month", "ㄴ": "all" }[k.toLowerCase()];
      if (m) {
        s();
        return X.n8m(m);
      }
      if (k === "[" || k === "]") {
        s();
        return N.m === "month" ? A.cmv(k === "]" ? 1 : -1) : X.n8wm(k === "]" ? 1 : -1);
      }
    }
  }, true);
  Object.assign(W90, { kp, sl, mute, LS8, lane8: lane });
})();
(() => {
  const { X } = WIDE, { N } = W90;
  document.addEventListener("pointerup", () => {
    if (!N.dw || !document.querySelector(".wz-dg")) return;
    const n0 = JSON.stringify(Plan.d);
    setTimeout(() => {
      if (N.dw && JSON.stringify(Plan.d) !== n0) {
        N.dw = 0;
        WIDE.paint ? WIDE.paint() : paint();
      }
    }, 30);
  }, true);
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, N, fr, LY, TC, dhd, H8, lend, ctl, mute, OC, BIG } = W90, { on9, nm9, til, tl, dl, dfull, span, hm9, snap, undo, redo, say9, kn, kd, dw, mon, F9, K7, dgrid, tsort, W9, U } = T9, on = () => WIDE.on, dayL = W90.dayL, prA = W90.prA, PI = Math.PI;
  const MK = (t) => t === "shoulders" ? "arms" : t === "ankle" ? "calves" : t, mus = (k) => [...new Set(((MOVES[k] || {}).tint || []).map(MK))], MN = (k) => (M90.muscles.find((m) => m.k === k) || { n: "" }).n, vw = (z) => `${z.v}${MOVES[z.k].hold ? "초" : "회"}`, sd = (k) => MOVES[k].side ? "한쪽씩 " : "";
  const VT = { f: 0, s: PI / 2, b: PI }, LP = { f: [["arms", -0.122, 0.33], ["side", -0.057, 0.374], ["quads", -0.061, 0.579], ["shin", -0.081, 0.755], ["chest", 0.043, 0.259], ["core", 0.015, 0.389], ["hipside", 0.076, 0.457], ["inner", 9e-3, 0.521]], s: [["back", -0.108, 0.3], ["glutes", -0.098, 0.475], ["hams", -0.081, 0.586], ["calves", -0.073, 0.766], ["arms", -0.072, 0.305, 1], ["core", -7e-3, 0.372, 1], ["hipside", -0.043, 0.467, 1], ["quads", -0.028, 0.587, 1], ["shin", -0.049, 0.771, 1]], b: [["back", -0.044, 0.291], ["glutes", -0.035, 0.478], ["hams", -0.048, 0.583], ["arms", 0.123, 0.304], ["side", 0.067, 0.393], ["hipside", 0.071, 0.449], ["calves", 0.07, 0.76]] };
  N.ms = [];
  N.gv = "f";
  N.us = 1;
  const SH = {}, shot = (k, w = 184, h = 150) => {
    const i = k + w;
    if (SH[i]) return SH[i];
    try {
      const u = M90.shot(k, w, h, { still: 1, clear: 1, s: 0.72, noarrow: 1 });
      if (u.length > 400) return SH[i] = u;
    } catch (e) {
    }
    if (!N.shq && M90.need) {
      N.shq = 1;
      M90.need(() => setTimeout(() => {
        N.shq = 0;
        if (on() && tab === "gym" && !N.fo) re();
      }, 0));
    }
    return "";
  };
  const nov8 = () => !on9() && !Object.values(Plan.d).flat().some((x) => x.k === "str" && x.done);
  const cp = () => {
    const c = [...stack].reverse().find((x) => x.n === "sn9");
    return c && c.p;
  }, ens = () => {
    let p = cp();
    if (!p) {
      p = N.gp || (nov8() ? { e: "a2", m: 10 } : { e: "a1", m: 20 });
      N.gm = N.gm || p.m;
      stack = [{ n: "gym", p: {} }, { n: "sn9", p }];
    }
    N.gp = p;
    return p;
  }, cu = (p) => R9.spx(p), rs_ = (x) => Math.max(10, x.rs);
  const own = (p) => {
    const { x } = cu(p);
    return { z: xpar(p.id), q: x.q.map((y) => ({ ...y })), rd: x.rd, rs: rs_(x) };
  }, wr = (p, o, t) => {
    const id = p.id, cs = p.cs;
    p.id = SET(p.id).gs ? window.GS.moves(p.id, o.q.map((y) => y.k), Object.fromEntries(o.q.map((y) => [y.k, y.v]))) : xfix(p.id, o.q, o.rd, o.rs);
    p.cs = 1;
    re();
    if (t) say9(t, () => {
      p.id = id;
      p.cs = cs;
      re();
    });
  };
  const used = () => {
    const k0 = mon(TODAY), o = {};
    for (let i = 0; i < 7; i++) dayL(kn(k0, i)).filter((x) => x.k === "str").forEach((x) => {
      new Set((x.mv || SET(x.id).mv).flatMap((k) => mus(k).slice(0, 2))).forEach((m) => o[m] = (o[m] || 0) + 1);
    });
    return o;
  }, wkn = () => {
    return "이번 주에 쓴 근육";
  };
  const moves = (k) => {
    let L = [];
    try {
      L = rmv(k);
    } catch (e) {
    }
    const r = SMV().filter((m) => {
      const t = mus(m);
      return t.includes(k);
    }).sort((p, q) => mus(p).indexOf(k) - mus(q).indexOf(k));
    return [.../* @__PURE__ */ new Set([...r.filter((m) => L.includes(m)), ...r])];
  };
  const pre = () => {
    const key = [N.gc || "all", N.gm || 20, JSON.stringify(S.mine9 || "").length, sdo()].join();
    if (N.pr && N.pr.key === key) return N.pr.L;
    let L = [];
    try {
      mute(() => {
        A.sm98(N.gm || 20);
        A.sg9("#");
        A.sg9(N.gc || "all");
      });
      const t = H8(lend(() => R9.strT()));
      L = [...t.querySelectorAll('.v9o[data-a^="so9"]')].map((b) => {
        const j = JSON.parse(b.dataset.a.slice(4));
        return { j, n: b.querySelector("b").textContent, m: (b.querySelector("em") || { textContent: "" }).textContent, k: [...b.querySelectorAll("small")].map((s) => s.textContent) };
      });
    } catch (e) {
      console.warn(e);
    }
    const u = /* @__PURE__ */ new Set();
    L = L.filter((x) => {
      const i = JSON.stringify(x.j);
      return !u.has(i) && u.add(i);
    });
    N.pr = { key, L };
    return L;
  };
  const CT = [["all", "전신"], ["low", "하체"], ["glu", "엉덩이"], ["clf", "종아리"], ["cor", "코어"], ["saf", "부상 예방"], ["up", "상체"]], isP = (p, j) => p.e === j.e && !p.cs && (p.my || "") === (j.my || "");
  X.n8gp = (i) => {
    const x = pre()[+i];
    if (!x) return;
    stack = [{ n: "gym", p: {} }, { n: "sn9", p: { ...x.j } }];
    N.gp = null;
    N.gd = null;
    N.gi = 0;
    const c = cu(cp());
    N.mv = c.x.q[0].k;
    N.dw = 0;
    N.dp = LY() === "p" ? 0 : 1;
    re();
  };
  {
    // 서서만(말씀 526): 태블릿은 고른 헬스를 같은 종류로 다시 만든다. 그 종류가 바닥 동작뿐이면 맨 앞 것
    const o = A.sdo;
    A.sdo = (v) => {
      if (!document.querySelector("#app.wide") || tab !== "gym") return o(v);
      (S.st2 = S.st2 || {}).sd = +v;
      save();
      const e = cp().e;
      X.n8gp(Math.max(0, pre().findIndex((q) => q.j.e === e && !q.j.my)));
      N.mv = null;
      re();
    };
  }
  X.n8gc = (c) => {
    N.gc = c;
    re();
  };
  X.n8gm = (m) => {
    N.gm = +m;
    re();
  };
  const ful = (x) => {
    try {
      return R9.spx(x.j).x.n || x.n;
    } catch (e) {
      return x.n;
    }
  };
  const libG = () => {
    const L = pre(), p = cp();
    return `<div class="ck8">${[5, 10, 20, 30, 45].map((m) => `<button class="${(N.gm || 20) === m ? "on" : ""}" data-w="n8gm|${m}">${m}</button>`).join("")}<span>분</span></div><div class="gk98">${CT.map(([k, n]) => `<button class="${(N.gc || "all") === k ? "on" : ""}" data-w="n8gc|${k}">${n}</button>`).join("")}</div><div class="ll8 g">${L.map((x, i) => `<button class="${isP(p, x.j) ? "on" : ""}" data-w="n8gp|${i}"><span class="f1"><b>${esc((N.gc || "all") === "all" && L.filter((y) => y.n === x.n).length > 1 ? ful(x) : x.n)}</b><small>${x.m}${x.k[0] ? ", " + x.k[0] : ""}</small></span></button>`).join("") || '<p class="n8-m">이 시간에는 없음</p>'}</div>`;
  };
  const stage = () => {
    const u = used(), mv = N.mv, L = mv ? [] : LP[N.gv].filter((l) => moves(l[0]).length).map(([k, x, y, r]) => ({ k, x, y, r: r || x > 0 ? 1 : 0 }));
    return `<div class="g8s ${mv ? "mv" : ""}" id="g8s"><div class="g8b" id="g8b"></div>${mv ? `<button class="n8-r g8x" data-w="n8gb">${ic("back", 18)}몸으로</button>` : `<svg class="g8l" aria-hidden="true"></svg>${L.map((l) => `<button class="g8m ${l.r ? "r" : "l"} ${N.ms.includes(l.k) ? "on" : ""}" data-m="${l.k}" data-x="${l.x}" data-y="${l.y}" data-w="n8ms|${l.k}" aria-pressed="${N.ms.includes(l.k)}"><b>${MN(l.k)}</b>${N.us ? u[l.k] ? `<i>${u[l.k]}회</i>` : '<i class="o" aria-label="아직"></i>' : ""}</button>`).join("")}<button class="n8-r g8u ${N.us ? "on" : ""}" aria-pressed="${!!N.us}" data-w="n8us">${wkn()}</button>${sdb()}`}<div class="g8v">${[["f", "앞"], ["s", "옆"], ["b", "뒤"]].map(([k, t]) => `<button class="${N.gv === k && (!mv || N.gt0) ? "on" : ""}" data-w="n8gv|${k}">${t}</button>`).join("")}${mv ? `<button class="${N.sl ? "on" : ""}" aria-pressed="${!!N.sl}" data-w="n8sl">느리게 보기</button><button data-w="n8ps">${N.gs ? "재생" : "일시정지"}</button>` : ""}</div></div>`;
  };
  const strip = () => {
    const p = cp(), { x, n } = cu(p);
    return `<div class="g8q"><div class="q8" id="q8" data-k="q8">${x.q.map((z, i) => `<button class="q8i ${N.mv === z.k && N.gi === i ? "on" : ""}" data-q="${i}" data-w="n8gi|${i}" aria-label="${MOVES[z.k].n} ${vw(z)}"><span style="background-image:url(${shot(z.k)})"></span><b>${MOVES[z.k].n}</b><i>${vw(z)}</i></button>`).join("")}<button class="q8p" aria-label="동작 추가" data-w="n8gb">${ic("plus", 24)}</button></div><div class="q8r"><button class="t8" data-w="n8gt" aria-label="세트와 쉬는 시간"><b>${x.rd}세트, ${x.m}분</b><small>쉬기 ${Math.round(rs_(x) / 5) * 5}초</small></button><button data-w="n8gd">${p.u ? "계획에 저장" : "계획에 추가"}</button>${TC() ? "" : `<button class="go" data-w="n8fo">따라 하기</button>`}</div></div>`;
  };
  const chips = () => {
    const p = cp();
    return LY() === "w" ? "" : `<div class="g8c" data-k="g8c">${pre().map((x, i) => [x, i]).filter(([x], i, A2) => isP(p, x.j) || A2.findIndex((q) => q[0].n === x.n) === i).filter(([x], i, A2) => i < 8 && (i < 7 || A2.findIndex((q) => isP(p, q[0].j)) < 8) || i > 7 && isP(p, x.j)).map(([x, i]) => `<button class="${isP(p, x.j) ? "on" : ""}" data-w="n8gp|${i}"><b>${esc(x.n)}</b> ${x.m}</button>`).join("")}</div>`;
  };
  const mvr = (k, inn) => `<div class="mv8" data-mvk="${k}"><button data-w="n8gk|${k}"><span style="background-image:url(${shot(k)})"></span><span class="f1"><b>${MOVES[k].n}</b><small>${sd(k)}${sbase(k)}${MOVES[k].hold ? "초" : "회"}</small></span></button><button class="n8-b" aria-label="${MOVES[k].n} 추가" data-w="n8ga|${k}">${inn ? "또 추가" : "추가"}</button></div>`;
  const side = () => {
    const p = cp(), { x, n } = cu(p), has = new Set(x.q.map((z) => z.k));
    if (N.gd) return `${dhd("언제", `${n} ${x.m}분`)}${dgrid(kn(TODAY, -pd(TODAY).getDay()), 5, (k) => `${k < TODAY ? "disabled" : ""} data-w="n8gs|${k}"`, (k) => k === TODAY)}`;
    if (N.gt) return `${dhd("세트와 쉬는 시간")}<div class="st8"><b>세트</b><div class="n9"><button class="ib" aria-label="줄이기" data-w="n8rnd|-1">${ic("minus", 22)}</button><b class="n9m">${x.rd}</b><button class="ib" aria-label="늘리기" data-w="n8rnd|1">${ic("plus", 22)}</button></div></div><div class="st8"><b>쉬는 시간</b><div class="n9"><button class="ib" aria-label="줄이기" data-w="n8rt|-1">${ic("minus", 22)}</button><b class="n9m">${Math.round(rs_(x) / 5) * 5}<small>초</small></b><button class="ib" aria-label="늘리기" data-w="n8rt|1">${ic("plus", 22)}</button></div></div><button class="n8-b" data-w="n8sv">${ic("star", 18)}내 것으로 저장</button>`;
    if (N.mv) {
      const k = N.mv, i = N.gi, z = i != null && x.q[i] && x.q[i].k === k ? x.q[i] : null;
      return `${dhd(MOVES[k].n, mus(k).slice(0, 3).map(MN).join(", "))}${z ? `<div class="n9 big"><button class="ib" aria-label="줄이기" data-w="n8gn|-1">${ic("minus", 22)}</button><b class="n9m">${z.v}<small>${MOVES[k].hold ? "초" : "회"}</small></b><button class="ib" aria-label="늘리기" data-w="n8gn|1">${ic("plus", 22)}</button></div>${MOVES[k].side ? '<p class="n8-m">한쪽씩</p>' : ""}<div class="ac8"><button class="n8-b" ${i ? "" : "disabled"} data-w="n8go8|-1">${ic("back", 18)}앞으로</button><button class="n8-b" ${i < x.q.length - 1 ? "" : "disabled"} data-w="n8go8|1">뒤로${ic("right", 18)}</button><button class="n8-b" data-w="n8gr">${ic("x", 18)}삭제</button></div>` : `<button class="n8-b on wf" data-w="n8ga|${k}">${ic("plus", 18)}추가, ${sbase(k)}${MOVES[k].hold ? "초" : "회"}</button>`}<p class="cue8">${CUE[k] || ""}</p><h3 class="n8-t">비슷한 동작</h3>${moves(mus(k)[0]).filter((q) => q !== k).slice(0, 4).map((q) => mvr(q, has.has(q))).join("")}`;
    }
    if (N.ms.length) {
      const k = N.ms.at(-1), m = M90.muscles.find((q) => q.k === k);
      return `${N.ms.length > 1 ? `<div class="mt8">${N.ms.map((q) => `<button class="${q === k ? "on" : ""}" data-w="n8mt|${q}">${MN(q)}</button>`).join("")}</div>` : ""}${dhd(m.n, m.w)}${moves(k).slice(0, 9).map((q) => mvr(q, has.has(q))).join("")}`;
    }
    const u = used();
    return `${dhd("부위 선택", "", LY() === "p")}<div class="ml8">${M90.muscles.filter((m) => moves(m.k).length).map((m) => `<button data-w="n8ms|${m.k}|1"><b>${m.n}</b><small>${m.w}</small>${u[m.k] ? `<i>${u[m.k]}회</i>` : '<i class="o"></i>'}</button>`).join("")}</div>`;
  };
  ctl.gym = () => LY() === "w" ? "" : `<button class="n8-b" aria-expanded="${!!N.dw}" data-w="n8dw">다른 헬스</button>`;
  WM.gym = () => {
    ens();
    if (N.gi == null && N.mv) {
      const i = cu(cp()).x.q.findIndex((z) => z.k === N.mv);
      if (i >= 0) N.gi = i;
    }
    return fr({ c: "gm", ln: "짜여 있는 헬스", l: libG(), s: `${stage()}${chips()}${strip()}${LY() === "p" ? `<div class="gp8" data-k="gp8">${side()}</div>` : ""}`, d: LY() === "p" ? "" : side(), h: N.fo ? null : ["따라 하기", "play", 'data-w="n8fo"'] });
  };
  WM.sn9 = WM.gym;
  R.sn9 = R.sn9;
  const lay = (s) => {
    const H = s.querySelector(".g8b").clientHeight, T = s.querySelector(".g8b").offsetTop, W_ = s.clientWidth, cx = W_ / 2, mg = TC() ? 50 : 44, sv = s.querySelector(".g8l");
    if (!sv) return;
    let P = "";
    const off = Math.min(W_ * 0.5 - (W_ < 700 ? 112 : 150), H * 0.36);
    for (const r of [0, 1]) {
      const B2 = [...s.querySelectorAll(".g8m." + (r ? "r" : "l"))].sort((p, q) => p.dataset.y - q.dataset.y);
      let py = -99;
      const ys = B2.map((b) => {
        let y = T + b.dataset.y * H - b.offsetHeight / 2;
        y = Math.max(y, py + mg);
        py = y;
        return y;
      });
      const ov = Math.max(0, (ys.at(-1) || 0) + mg - (T + H));
      B2.forEach((b, i) => {
        const y = ys[i] - ov, x = cx + b.dataset.x * H, h = b.offsetHeight, bx = r ? cx + off : cx - off - b.offsetWidth;
        b.style.left = bx + "px";
        b.style.top = y + "px";
        const ex = r ? bx - 4 : bx + b.offsetWidth + 4, ey = y + h / 2, o = b.classList.contains("on");
        P += `<path d="M${ex} ${ey}L${x} ${T + b.dataset.y * H}" stroke="${o ? "#ffd166" : "#fff"}" stroke-width="${o ? 2 : 1.2}" opacity="${o ? 1 : 0.4}"/><circle cx="${x}" cy="${T + b.dataset.y * H}" r="${o ? 5 : 3.5}" fill="${o ? "#fff" : "#fff"}" stroke="${o ? "#ffd166" : "none"}" stroke-width="3"/>`;
      });
    }
    sv.setAttribute("viewBox", `0 0 ${W_} ${s.clientHeight}`);
    sv.innerHTML = P;
    s.classList.add("rdy");
  };
  let B = null, OV = null;
  const raw = (L) => L.flatMap((k) => k === "arms" ? ["arms", "shoulders"] : k === "calves" ? ["calves", "ankle"] : [k]);
  const ovd = () => {
    if (!OV || !B) return;
    const u = N.ms.length ? N.ms : N.us ? Object.keys(used()) : [];
    OV.style.opacity = !u.length ? 0 : N.ms.length ? 0.92 : 0.45;
    if (!u.length) return;
    const c = B.el[0], w = c.width, h = c.height;
    if (!w) return;
    M90.draw("stand", w, h, { s: 0, still: 1, turn: c._m.turn, hot: raw(u), glow: 1, noarrow: 1, clear: 1, zm: 0.97 });
    OV.width = w;
    OV.height = h;
    OV.getContext("2d").drawImage(M90.cv, 0, 0);
  };
  WN.gym = WN.sn9 = (w) => {
    const s = w.querySelector("#g8s"), h = w.querySelector("#g8b");
    if (!h) return;
    const run = () => {
      if (!h.isConnected) return;
      if (N.mv) {
        B = null;
        OV = null;
        const m = N.mt8 = M90.mount(h, { id: N.mv, autoplay: !N.gs, spin: true, ui: false });
        m.el._m.cr = true;
        if (N.sl) m.slow(1);
        if (N.gt0) try {
          m.turn(VT[N.gv] - M90.vw(N.mv).y * PI / 180);
        } catch (e) {
        }
        s.classList.add("rdy");
      } else {
        h.replaceChildren();
        B = M90.body(h, { two: false, on: [], onPick: (k) => X.n8ms(k) });
        const c = B.el[0];
        c._m.cr = true;
        c._m.turn = VT[N.gv];
        OV = document.createElement("canvas");
        OV.className = "g8o";
        h.append(OV);
        B.set([]);
        lay(s);
        requestAnimationFrame(() => {
          ovd();
        });
        let dn = 0;
        c.addEventListener("pointerdown", () => dn = 1);
        addEventListener("pointerup", () => dn = 0, { once: false });
        c.addEventListener("pointermove", () => {
          if (!dn) return;
          let t = (c._m.turn % (2 * PI) + 2 * PI) % (2 * PI), d = Math.min(Math.abs(t - VT[N.gv]), 2 * PI - Math.abs(t - VT[N.gv]));
          s.classList.toggle("sp", d > 0.22);
          cancelAnimationFrame(N.ovr);
          N.ovr = requestAnimationFrame(ovd);
        });
      }
    };
    try {
      M90.need ? M90.need(run) : run();
    } catch (e) {
      run();
    }
  };
  const spin8 = (v) => {
    N.gv = v;
    if (!B) return;
    const c = B.el[0], a0 = (c._m.turn % (2 * PI) + 2 * PI) % (2 * PI);
    let a1 = VT[v];
    if (a1 - a0 > PI) a1 -= 2 * PI;
    if (a0 - a1 > PI) a1 += 2 * PI;
    const t0 = performance.now(), st = (q) => {
      if (!B || !c.isConnected) return;
      const t = Math.min(1, (q - t0) / 320), e = 1 - (1 - t) ** 3;
      c._m.turn = a0 + (a1 - a0) * e;
      B.set([]);
      ovd();
      if (t < 1) requestAnimationFrame(st);
      else re();
    };
    matchMedia("(prefers-reduced-motion:reduce)").matches ? re() : requestAnimationFrame(st);
  };
  X.n8gv = (v) => {
    if (N.mv) {
      N.gv = v;
      N.gt0 = 1;
      re();
    } else {
      $("#g8s")?.classList.add("sp");
      spin8(v);
    }
  };
  X.n8us = () => {
    N.us = !N.us;
    re();
  };
  X.n8ms = (k, go_) => {
    N.mv = null;
    N.gd = null;
    N.gt = null;
    N.gi = null;
    const h = N.ms.includes(k);
    N.ms = h ? N.ms.filter((x) => x !== k) : [...N.ms, k];
    if (!h && !LP[N.gv].some((l) => l[0] === k)) {
      N.gv = ["f", "b", "s"].find((v) => LP[v].some((l) => l[0] === k)) || "f";
    }
    N.dp = LY() === "p" ? 0 : 1;
    re();
  };
  X.n8mt = (k) => {
    N.ms = [...N.ms.filter((x) => x !== k), k];
    re();
  };
  X.n8gb = () => {
    if (!N.mv && N.gi == null && !N.gd && !N.gt && !N.ms.length) {
      toast("부위를 선택해 주세요");
      document.querySelectorAll(".g8m").forEach((e, i) => e.animate([{ scale: 1 }, { scale: 1.14, background: "#ffffff33", color: "#fff" }, { scale: 1 }], { duration: 620, delay: i * 45, easing: "ease-in-out" }));
      return;
    }
    N.mv = null;
    N.gi = null;
    N.gd = null;
    N.gt = null;
    N.gv = "f";
    N.gt0 = 0;
    re();
  };
  X.n8gk = (k) => {
    const i = cu(cp()).x.q.findIndex((z) => z.k === k);
    N.mv = k;
    N.gi = i < 0 ? null : i;
    N.gd = null;
    N.gt = null;
    N.gt0 = 0;
    N.gv = "f";
    re();
  };
  X.n8gi = (i) => {
    const z = cu(cp()).x.q[+i];
    N.mv = z.k;
    N.gi = +i;
    N.gd = null;
    N.gt = null;
    N.gt0 = 0;
    N.gv = "f";
    N.dp = LY() === "p" ? 0 : 1;
    re();
  };
  X.n8sl = () => {
    N.sl = !N.sl;
    N.mt8 && N.mt8.slow(N.sl);
    re();
  };
  X.n8ps = () => {
    N.gs = !N.gs;
    re();
  };
  X.n8ga = (k, at) => {
    const p = cp(), o = own(p);
    if (o.q.length >= 14) return toast("동작은 최대 14개예요");
    const i = typeof at === "number" ? at : o.q.length;
    o.q.splice(i, 0, { k, v: sbase(k) });
    N.fl = 1;
    wr(p, o, `${MOVES[k].n} 추가했어요`);
    const q = $("#q8");
    if (q && i >= o.q.length - 1) q.scrollLeft = q.scrollWidth;
  };
  X.n8gr = () => {
    const p = cp(), o = own(p);
    if (o.q.length < 3) return toast("동작은 두 가지부터예요");
    const [z] = o.q.splice(N.gi, 1);
    N.gi = null;
    N.mv = null;
    wr(p, o, `${MOVES[z.k].n} 삭제했어요`);
  };
  X.n8go8 = (d) => {
    const p = cp(), o = own(p), i = N.gi, j = i + +d;
    if (j < 0 || j >= o.q.length) return;
    const [z] = o.q.splice(i, 1);
    o.q.splice(j, 0, z);
    N.gi = j;
    wr(p, o, "순서를 변경했어요");
  };
  X.n8gn = (d) => {
    const p = cp(), o = own(p), z = o.q[N.gi], h = MOVES[z.k].hold;
    z.v = Math.max(h ? 10 : 4, Math.min(h ? 120 : 40, z.v + +d * (h ? 5 : 1)));
    wr(p, o);
  };
  X.n8gt = () => {
    N.gt = N.gt ? null : 1;
    N.gd = null;
    N.dp = LY() === "p" ? 0 : 1;
    re();
  };
  X.n8rnd = (d) => {
    const p = cp(), o = own(p);
    o.rd = Math.max(1, Math.min(6, o.rd + +d));
    wr(p, o);
  };
  X.n8rt = (d) => A.srs9(0, +d);
  X.n8sv = () => A.ssv9();
  X.n8gd = () => {
    const p = cp();
    if (p.u) {
      const f = F9(p.u);
      if (f) {
        const s = snap(), { x, n } = cu(p);
        f[2].id = x.id;
        f[2].m = x.m;
        f[2].n = n;
        f[2].hd = 1;
        delete f[2].mv;
        redo();
        X.nav("train");
        X.zsel(p.u);
        return say9(`${n} ${x.m}분 저장`, undo(s));
      }
    }
    N.gd = N.gd ? null : 1;
    N.gt = null;
    N.dp = LY() === "p" ? 0 : 1;
    re();
  };
  X.n8gs = (k) => {
    const p = cp(), { x, n } = cu(p);
    N.gd = null;
    Z.put({ k: "str", id: x.id, m: x.m, g: "s", n }, [k], 1);
    if (!$("#layer").innerHTML) re();
  };
  X.n8gu = (u) => {
    const f = F9(u);
    if (!f) return;
    const x = f[2];
    X.nav("gym");
    stack = [{ n: "gym", p: {} }, { n: "sn9", p: { id: /^x\d/.test(x.id) ? x.id : xstr(x.m, "p", { "하체": "glute", "코어": "core", "상체": "up" }[SET(x.id).g] || "rn", SET(x.id).mv), m: x.m, nm: x.n || "헬스", u, cs: 1, e: x.i && x.i.e || "a1" } }];
    N.gi = 0;
    N.mv = cu(cp()).x.q[0].k;
    N.dp = 1;
    re();
  };
  {
    const n = X.nav;
    X.nav = (k) => {
      if (k === "gym") {
        N.mv = null;
        N.gi = null;
        N.ms = [];
        N.gv = "f";
        N.gt = null;
        N.gs = 0;
        N.sl = 0;
        N.gp = N.gp || null;
      }
      n(k);
      if (k === "gym" && LY() !== "p") {
        N.dp = 1;
      }
    };
  }
  {
    const x = X.n8x;
    X.n8x = () => {
      if (tab === "gym" && (N.gd || N.gt)) {
        N.gd = null;
        N.gt = null;
        return re();
      }
      if (tab === "gym") {
        N.mv = null;
        N.ms = [];
        N.gi = null;
      }
      x();
    };
  }
  document.addEventListener("pointerdown", (e) => {
    if (!on() || tab !== "gym" || e.button) return;
    const q = e.target.closest(".q8i"), m = !q && e.target.closest("[data-mvk]");
    if (!q && !m || e.target.closest(".mv8 .n8-b")) return;
    const tc = e.pointerType !== "mouse", x0 = e.clientX, y0 = e.clientY, k = m ? m.dataset.mvk : null, i0 = q ? +q.dataset.q : -1;
    let g = null, hold = !tc, to = -1;
    const ht = tc && setTimeout(() => {
      hold = true;
      navigator.vibrate?.(12);
      bg();
    }, 250), tm = (v) => hold && v.cancelable && v.preventDefault();
    if (tc) addEventListener("touchmove", tm, { passive: false });
    const row = () => $("#q8");
    let sc = 0, last = null;
    const bg = () => {
      g = document.createElement("div");
      g.className = "q8g";
      const kk = k || cu(cp()).x.q[i0].k;
      g.innerHTML = `<span style="background-image:url(${shot(kk)})"></span><b>${MOVES[kk].n}</b>`;
      app.append(g);
      q && q.classList.add("dr");
      ln = document.createElement("i");
      ln.className = "q8n";
      row().append(ln);
      sc = setInterval(() => {
        const r = row().getBoundingClientRect();
        if (last && last.y > r.top - 20 && last.x > r.right - 60) row().scrollLeft += 14;
        else if (last && last.y > r.top - 20 && last.x < r.left + 60) row().scrollLeft -= 14;
      }, 30);
    };
    let ln = null;
    const mv = (v) => {
      last = { x: v.clientX, y: v.clientY };
      if (!g) {
        if (Math.hypot(v.clientX - x0, v.clientY - y0) < 6) return;
        if (!hold) return end();
        bg();
      }
      v.preventDefault();
      const a2 = app.getBoundingClientRect();
      g.style.transform = `translate(${v.clientX - a2.left - 50}px,${v.clientY - a2.top - 60}px)`;
      const r = row().getBoundingClientRect(), I = [...row().querySelectorAll(".q8i")];
      if (v.clientY > r.top - 30 && v.clientY < r.bottom + 20) {
        to = I.findIndex((b2) => {
          const c = b2.getBoundingClientRect();
          return v.clientX < c.left + c.width / 2;
        });
        if (to < 0) to = I.length;
        const b = I[Math.min(to, I.length - 1)];
        ln.style.left = (to < I.length ? b.offsetLeft - 14 : b.offsetLeft + b.offsetWidth + 4) + "px";
        ln.style.display = "block";
        g.classList.remove("out");
      } else {
        to = -1;
        ln.style.display = "none";
        g.classList.toggle("out", i0 >= 0);
      }
    }, end = () => {
      clearTimeout(ht);
      clearInterval(sc);
      removeEventListener("touchmove", tm);
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cx);
      removeEventListener("keydown", es, true);
      if (g) W90.eat();
      g?.remove();
      ln?.remove();
      q && q.classList.remove("dr");
    }, up = () => {
      const w = g, t = to;
      end();
      if (!w) return;
      if (k) {
        if (t >= 0) X.n8ga(k, t);
        return;
      }
      const p = cp(), o = own(p);
      if (t < 0) {
        N.gi = i0;
        return X.n8gr();
      }
      const j = t > i0 ? t - 1 : t;
      if (j === i0) return;
      const [z] = o.q.splice(i0, 1);
      o.q.splice(j, 0, z);
      if (N.gi === i0) N.gi = j;
      wr(p, o, "순서를 변경했어요");
    }, cx = () => end(), es = (v) => {
      if (v.key === "Escape") {
        v.preventDefault();
        v.stopPropagation();
        end();
      }
    };
    addEventListener("pointermove", mv, { passive: false });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cx);
    addEventListener("keydown", es, true);
  });
  window.addEventListener("keydown", (e) => {
    if (!on() || tab !== "gym" || N.fo || $("#layer").innerHTML || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "") || e.metaKey || e.ctrlKey) return;
    const L = LP[N.gv].map((l) => l[0]);
    if (/Arrow(Up|Down)/.test(e.key) && !N.mv) {
      e.preventDefault();
      const i = L.indexOf(N.ms.at(-1)), n = L[(i + (e.key === "ArrowDown" ? 1 : -1) + L.length) % L.length];
      N.ms = [n];
      re();
    } else if (/Arrow(Left|Right)/.test(e.key)) {
      e.preventDefault();
      const q = cu(cp()).x.q, i = N.gi == null ? -1 : N.gi, n = Math.max(0, Math.min(q.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
      if (e.shiftKey && N.gi != null) return X.n8go8(e.key === "ArrowRight" ? 1 : -1);
      X.n8gi(n);
    } else if ((e.key === "Delete" || e.key === "Backspace") && N.gi != null) {
      e.preventDefault();
      X.n8gr();
    } else if ((e.key === "+" || e.key === "=" || e.key === "-") && N.gi != null) {
      e.preventDefault();
      X.n8gn(e.key === "-" ? -1 : 1);
    }
  });
  let F = null;
  /** 차례와 쉬는 시간은 운동 설정(gs519.js)의 셈 하나로. rs: 이 동작 앞의 쉬기, N: 이 동작의 세트 수, g: 아래 막대의 한 묶음 */
  const seq = (x) => {
    const c = window.GS.of(x.id), L = window.GS.steps(c), o = [];
    L.forEach((y, n) => {
      if (y.t !== "work") return;
      const k = y.k.replace(/_R$/, ""), R2 = k !== y.k, z = { k, v: y.v };
      o.push({ z, s: MOVES[k].side ? R2 ? "오른쪽" : "왼쪽" : "", r: y.r, N: y.N, i: c.L.findIndex((q) => q.k === k), rs: L[n - 1].s, lr: R2 ? 1 : 0, g: c.o === "s" ? k : y.r });
    });
    return o;
  };
  // 하던 헬스를 잠깐 적어 둔다(휴대폰과 같은 자리). 새로 고쳐도 하던 세트에서 멈춘 채로 이어진다
  const GK8 = "robom:ui:gym:v1", fkp = () => {
    if (!F || F.sec < 5) return;
    try {
      localStorage.setItem(GK8, JSON.stringify({ w8: 1, x: F.x, n: F.n, u: F.u, i: F.i, sec: F.sec, dm: [...F.dm], rn: [...F.rn], d: TODAY, at: Date.now() }));
    } catch {
    }
  };
  addEventListener("pagehide", fkp);
  X.n8fr = (w) => {
    if (F || !w.x || !seq(w.x)[w.i]) return localStorage.removeItem(GK8);
    X.nav("gym");
    X.n8fo(w);
  };
  X.n8fo = (w) => {
    const p = cp(), { x, n } = w && w.x ? w : cu(p);
    if (F) return;
    const L = seq(x), r0 = L[0].rs, B9 = w && w.x;
    F = { x, n, u: B9 ? w.u : p.u, L, i: 0, ph: "rdy", t: r0, ps: 0, ac: 0, sec: 0, dm: /* @__PURE__ */ new Set(), rn: /* @__PURE__ */ new Set(), at: performance.now(), gc: {}, tt: r0 };
    if (B9) Object.assign(F, { i: w.i, sec: w.sec, dm: new Set(w.dm), rn: new Set(w.rn || L.slice(0, w.i).map((z) => z.r)), ph: "go", ps: 1, pr: Math.max(1, Stage.rep(F.L[w.i].z.k) || 2.5) });
    GC.load();
    A.gywm && A.gywm();
    N.fo = 1;
    const e = F.e = document.createElement("div");
    e.id = "fo8";
    e.setAttribute("role", "dialog");
    e.setAttribute("aria-label", "따라 하기");
    e.innerHTML = `<div class="f8b"></div><div class="f8t"><p></p><h1></h1></div><div class="f8n" aria-live="off"></div><div class="f8x"></div><div class="f8g"></div><div class="f8r"><button class="f8v n8-r" data-w="n8fv" aria-label="구령" aria-pressed="${!S.snoff}">${ic("voice", 24)}</button><button class="f8q n8-r" data-w="n8fq">그만하기</button></div><div class="f8p"><b>멈춤</b><button class="n8-r on" data-w="n8fp">계속</button><button class="n8-r" data-w="n8fq">그만하기</button></div>`;
    app.append(e);
    navigator.wakeLock?.request("screen").then((w) => F && (F.w = w)).catch(() => {
    });
    e.addEventListener("click", (v) => {
      if (v.target.closest("button")) return;
      const r = e.getBoundingClientRect(), q = (v.clientX - r.left) / r.width;
      if (q < 0.14) fmv(-1);
      else if (q > 0.86) fmv(1);
      else X.n8fp();
    });
    fsh();
    F.tm = setInterval(ftk, 100);
    re();
  };
  const fsh = () => {
    const s = F.L[F.i], k = s.z.k, rest = F.ph === "rst" || F.ph === "rdy", e = F.e;
    if (F.k !== k) {
      F.k = k;
      const mo = () => {
        if (F) {
          F.m = M90.mount(e.querySelector(".f8b"), { id: k, spin: true, ui: false });
          try {
            F.m.el._m.cr = true;
            // 다음에 나올 동작을 쉬는 동안 미리 셈해 둔다
            F.m.el._m.ax = [...new Set(F.L.slice(F.i).map((q) => q.z.k))].slice(0, 3);
          } catch (z) {
          }
        }
      };
      M90.need ? M90.need(mo) : mo();
    }
    e.classList.toggle("rst", rest);
    e.classList.toggle("ps", !!F.ps);
    e.querySelector(".f8t p").textContent = `${s.r}세트 / ${s.N}`;
    e.querySelector(".f8t h1").textContent = (F.ph === "rst" ? "쉬기, 다음은 " : "") + MOVES[k].n + (s.s ? " " + s.s : "");
    // 긴 이름은 오른쪽 단추에 안 닿게 한 줄로 줄인다
    const h1 = e.querySelector(".f8t h1"), rm = e.querySelector(".f8r").offsetLeft - 20 - e.querySelector(".f8t").offsetLeft;
    h1.style.fontSize = "";
    if (h1.scrollWidth > rm) h1.style.fontSize = Math.floor(48 * rm / h1.scrollWidth) + "px";
    const nx = F.L[F.i + 1];
    e.querySelector(".f8x").innerHTML = nx && !rest ? `<small>다음</small><b>${MOVES[nx.z.k].n} ${nx.s}</b>` : "";
    e.querySelector(".f8g").innerHTML = F.L.map((q, i) => {
      if (q.g !== s.g) return "";
      const m = MOVES[q.z.k], h = m.hold;
      return `<i class="${i < F.i ? "d" : i === F.i ? "n" : ""}" style="flex-grow:${h ? q.z.v : q.z.v * 3}"><b>${m.n}</b><em>${q.s ? q.s + " " : ""}${q.z.v}${h ? "초" : "회"}</em></i>`;
    }).join("");
    // 막대 칸에 이름이 하나라도 안 들어가면 이름을, 숫자도 안 들어가면 숫자를 한꺼번에 숨긴다(지금 하는 것은 늘 다 보인다)
    const g8 = e.querySelector(".f8g"), no8 = (q) => {
      const L = [...g8.querySelectorAll(`i:not(.n) ${q}`)], x = L.some((y) => y.scrollWidth > y.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(y.parentElement).paddingLeft) + 1);
      L.forEach((y) => y.hidden = x);
    };
    g8.classList.remove("m0");
    no8("b");
    g8.classList.toggle("m0", g8.scrollWidth > g8.clientWidth);
    no8("em");
    fnm();
  }, fnm = () => {
    const s = F.L[F.i], h = MOVES[s.z.k].hold, rest = F.ph === "rst" || F.ph === "rdy", tot = F.tt, v = rest ? Math.ceil(F.t) : h ? Math.ceil(s.z.v - F.ac) : Math.min(s.z.v, Math.floor(F.ac / F.pr) + 1);
    F.e.querySelector(".f8n").innerHTML = `${rest ? `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="6"/><circle cx="60" cy="60" r="54" fill="none" stroke="#ff7a5c" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="${(F.t / tot * 100).toFixed(1)} 100" transform="rotate(-90 60 60)"/></svg>` : ""}<b>${v}</b><small>${rest ? "초" : h ? "초" : "/ " + s.z.v + "번"}</small>`;
    // 세는 소리: 방금 그린 숫자와 같은 숫자를
    if (!S.snoff) GC.tell(F.gc, { i: F.i * 2 + !rest, wk: !rest, hd: !!h, e: rest ? F.tt - F.t : F.ac, s: rest ? F.tt : h ? s.z.v : s.z.v * (F.pr || 2.5), v: s.z.v, x: 1, run: !F.ps, wt: 0, first: F.ph === "rdy", prep: false });
  };
  const fhf = () => {
    const s = F.L[F.i];
    if (F.ph === "go" && F.ac >= s.z.v * (MOVES[s.z.k].hold ? 1 : F.pr || 2.5) / 2) {
      F.dm.add(s.z.k);
      F.rn.add(s.r);
    }
  };
  const ftk = () => {
    if (!F) return;
    const now = performance.now(), dt = Math.min(1, (now - F.at) / 1e3);
    F.at = now;
    if (F.ps) return;
    F.sec += dt;
    if (F.sec - (F.sv || 0) > 2) {
      F.sv = F.sec;
      fkp();
    }
    const s = F.L[F.i], h = MOVES[s.z.k].hold;
    F.pr = h ? 1 : Math.max(1, Stage.rep(s.z.k) || 2.5);
    if (F.ph !== "go") {
      F.t -= dt;
      if (F.t <= 0) {
        F.ph = "go";
        F.ac = 0;
        return fsh();
      }
      return fnm();
    }
    F.ac += dt;
    if (F.ac >= (h ? s.z.v : s.z.v * F.pr)) {
      F.dm.add(s.z.k);
      F.rn.add(s.r);
      if (F.i >= F.L.length - 1) return fend(1);
      const nx = F.L[F.i + 1];
      F.i++;
      F.ph = "rst";
      F.t = F.tt = nx.rs;
      return fsh();
    }
    fnm();
  }, fmv = (d) => {
    if (!F) return;
    fhf();
    F.i = Math.max(0, Math.min(F.L.length - 1, F.i + d));
    F.ph = "go";
    F.ac = 0;
    F.gc = {};
    GC.stop();
    fsh();
  };
  X.n8fv = () => {
    S.snoff = S.snoff ? 0 : 1;
    save();
    GC.stop();
    F.e.querySelector(".f8v").setAttribute("aria-pressed", !S.snoff);
    toast(S.snoff ? "구령을 껐어요" : "구령을 켰어요");
  };
  X.n8fp = () => {
    if (!F) return;
    F.ps = !F.ps;
    F.ps && GC.stop();
    F.m && (F.ps ? F.m.pause() : F.m.play());
    fsh();
  };
  let lf = null;
  const fcl = () => {
    clearInterval(F.tm);
    GC.stop();
    F.w && F.w.release?.();
    F.e.remove();
    const f = F;
    F = null;
    N.fo = 0;
    return f;
  }, fend = (all) => {
    fhf();
    const f = lf = fcl(), m = Math.max(1, Math.round(f.sec / 60));
    localStorage.removeItem(GK8);
    re();
    if (f.sec < 60) return toast("1분 미만, 기록 안 됨");
    if (all) return X.n8fd(m);
    sheet(`<div class="p s9"><h2 class="h2">여기까지 할까요</h2><button class="btn" data-w="n8fd|${m}">${m}분 했어요</button><button class="btn gh" ${a("close")}>남기지 않기</button></div>`);
  };
  X.n8fq = () => F && fend(0);
  X.n8fd = (m) => {
    closeSheet();
    m = +m;
    if (!lf) return;
    const { x, n, u, sec, dm, rn } = lf, s = snap(), y = dayL(TODAY).find((q) => q.k === "str" && !q.done && (q.id === x.id || u && u === q.u)), z = y || { ...Plan.mk("str", x.id, x.m, "own"), n, t: W90.h5(SK.n0 * 60) };
    lf = null;
    z.done = 1;
    z.did = m;
    if (!y) (Plan.d[TODAY] = Plan.d[TODAY] || []).push(z);
    tsort();
    redo();
    A.gylg && A.gylg(z.u, sec, dm.size, window.GS.did(rn));
    const ud = undo(s);
    say9(`${n} ${m}분 했어요`, () => {
      ud();
      A.gylx && A.gylx(z.u);
    });
  };
  window.addEventListener("keydown", (e) => {
    if (!F) return;
    const k = e.key;
    if (k === " " || k === "Spacebar") {
      e.preventDefault();
      e.stopImmediatePropagation();
      X.n8fp();
    } else if (/Arrow(Left|Right)/.test(k)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      fmv(k === "ArrowRight" ? 1 : -1);
    } else if (k === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!F.ps) X.n8fp();
      else fend(0);
    } else if (k.length === 1) e.stopImmediatePropagation();
  }, true);
  W90.gym8 = { cp, cu, used };
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, N, fr, LY, TC, dhd, H8, lend, ctl, mute, ez, cN, itm, trk } = W90, { on9, nm9, cv, tl, dl, dfull, snap, undo, redo, say9, kn, F9, K7, tsort } = T9, mon = (k) => kn(k, -pd(k).getDay()), on = () => WIDE.on, dayL = W90.dayL, PI = Math.PI;
  N.ly = { r: 1, c: 1, j: 0 };
  N.fs = null;
  N.c3 = [];
  N.pk8 = null;
  N.fw = null;
  N.rf = "all";
  N.rn = 8;
  N.cn = 20;
  const $i = (i) => document.getElementById(i), MX = () => window.MX9, Mv = () => MX().M, wk0 = () => mon(iso(new Date(T0.getFullYear(), T0.getMonth(), 1))), KM = (n) => /풀|full/i.test(n) ? 42.2 : /하프|half/i.test(n) ? 21.1 : +(/([\d.]+)/.exec(n) || [0, 0])[1], kn_ = (n) => n.replace(/K$/i, "km").replace(/^풀$/, "풀코스"), dkm = (c) => c.l ? c.km : +(c.km * 2).toFixed(1);
  const RF = [["all", "모든 거리", () => true], ["10", "10km", (x) => x.k.some((k) => Math.abs(KM(k) - 10) < 0.6)], ["21", "하프", (x) => x.k.some((k) => Math.abs(KM(k) - 21.1) < 0.6)], ["42", "풀", (x) => x.k.some((k) => Math.abs(KM(k) - 42.2) < 0.6)]], RP = () => {
    RACES.forEach((x) => {
      if (!x.u9) {
        const p = rxy(x);
        x.u9 = p ? M9.pj(p[0], p[1]) : [0, 0];
      }
    });
    return RL().filter((x) => x.u9[0]);
  }, rok = (x) => {
    const f = RF.find((q) => q[0] === N.rf);
    if (!f[2](x)) return false;
    if (!N.fw) return true;
    return N.fw.length === 7 ? x.d.startsWith(N.fw) : mon(x.d) === N.fw;
  };
  const jxy8 = (x) => {
    if (x.at) return x.at;
    const c = COURSES.find((z) => z.n === x.p && !z.far) || COURSES.find((z) => !z.far && (z.n.startsWith(x.p) || x.p.startsWith(z.n)));
    return c ? [c.a, c.g] : null;
  }, jkey = (x) => iso(dadd(T0, x.d)), JL = () => JM.map((x, i) => ({ x, i })).filter((q) => !q.x.off);
  const inv = (x, y) => {
    const b = MX().ub();
    return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
  }, aW = () => {
    const b = document.querySelector('.mxb.on[data-a^="mxw|"]');
    return b ? b.dataset.a.slice(4) : aW.k || "";
  }, inA = (x) => {
    const w = aW.k = aW();
    if (!w || w === "all") return true;
    if (w === "gu") return !!x.c && (MX().me()?.g || "").replace(/\s/g, "").startsWith(`${x.s}${x.c}`.replace(/\s/g, ""));
    if (w === "gr") return /^(서울|경기|인천)/.test(x.s || "");
    if (w.startsWith("sd:")) return (x.s || "").startsWith(w.slice(3));
    const m = /^r(\d+)$/.exec(w), me = MX().me && MX().me();
    if (!m || !me) return true;
    if (!x.u9) RP();
    return x.u9 && x.u9[0] ? MX().kmd(x.u9[0], x.u9[1], me) <= Math.max(30, +m[1]) : false;
  }, bad8 = (t, b, k) => `<p class="n8-m">${t}</p><button class="n8-b" data-a="${k}">${b}</button>`, nA = () => window.RB && RB.raceState && RB.raceState() !== "ok" ? RB.raceState() === "err" ? N.ly.c && nc8() === 2 ? "" : bad8(NOI9(), "다시 시도", "ragain") : '<p class="n8-m">대회 불러오는 중</p>' : `<p class="n8-m">이 지역에는 없음</p><button class="n8-b" data-a="mxw|all">전국 보기</button>`, vr = () => N.ly.r ? RP().filter(rok) : [], vc = () => N.ly.c ? MX().VL().filter((c) => c.p) : [], vj = () => N.ly.j ? JL().filter((q) => {
    const p = jxy8(q.x);
    return p && inv(...M9.pj(p[0], p[1]));
  }) : [];
  const wkl = (x) => {
    const w = Math.floor(diff(x.d) / 7);
    return w < 1 ? `${diff(x.d)}일 뒤` : `${w}주 뒤`;
  }, st_ = (x) => {
    const [k, s] = rst(x), hot = k === "open" && x.e && diff(x.e) <= 3;
    return `<em class="st98 ${k}${hot ? " hot" : ""}">${s}</em>`;
  };
  const nxr = () => {
    for (let i = 0; i < 14; i++) {
      const k = kn(TODAY, i), x = dayL(k).find((q) => q.k === "run" && !q.done && !q.sk && q.jm == null);
      if (x) return { k, x };
    }
    return null;
  }, laps = (c, m, x) => {
    const km = x && (PG5.kv(x) || x.kf || x.km) || Math.round(m * 60 / pc("e")[0] * 2) / 2, n = Math.round(km / dkm(c));
    return n < 1 ? null : c.l ? `${m}분이면 ${n < 11 ? (cN[n] || n) + " 바퀴" : n + "바퀴"}` : n === 1 ? `${m}분이면 갔다 오기` : `${m}분이면 ${n}번 왕복`;
  };
  const rrow = (x) => {
    const i = RACES.indexOf(x), d = pd(x.d);
    return `<button class="dr98 ${N.pk8 && N.pk8.t === "r" && N.pk8.i === i ? "on" : ""}" data-hv="r${i}" data-w="n8pk|r|${i}"><span class="bb98"><b>${d.getMonth() + 1}/${d.getDate()}</b><i>${WD[d.getDay()]}</i></span><span class="f1"><b>${esc(x.n)}</b>${x.k.length ? `<small>${x.k.map(kn_).join(", ")}</small>` : ""}<small>${[x.s, x.c].filter(Boolean).join(" ")}, ${st_(x)}</small></span></button>`;
  }, crow = (c) => {
    const i = COURSES.indexOf(c), f = facs(c);
    return `<button class="dr98 ${N.pk8 && N.pk8.t === "c" && N.pk8.i === i ? "on" : ""}" data-hv="c${i}" data-w="n8pk|c|${i}"><span class="sh9 k${MK99.kd(c)}">${MK99.shp(c, 56, 48, 6)}</span><span class="f1"><b>${esc(c.n)}</b><small>${[c.k, ...f].slice(0, S.fs === "big" ? 3 : 4).join(", ")}</small></span><b class="km8">${dkm(c)}<small>km</small></b></button>`;
  }, facs = (c) => [c.l ? "한 바퀴" : "왕복", (c.lt || c.t9 & 2) && "밤 불빛", (c.wc || c.t9 & 4) && "화장실", c.wt && "물"].filter(Boolean), jrow = ({ x, i }) => `<button class="dr98" data-w="n8pk|j|${i}"><span class="bb98 j"><b>${x.t}</b><i>${WD[pd(jkey(x)).getDay()]}</i></span><span class="f1"><b>${esc(x.n)}</b><small>${esc(x.p)}, ${x.km}km</small></span><b class="km8">${x.w.length + (MT.joined[i] ? 1 : 0)}<small>명</small></b></button>`;
  const srt = (L) => {
    const p = MX().me(), t = nxr(), T = t ? t.x.m * 60 / ez() : 0;
    return [...L].sort((a2, b) => MX().kmd(a2.cx, a2.cy, p) - MX().kmd(b.cx, b.cy, p));
  };
  A.n8re = () => { // 대회와 코스를 둘 다 못 받았으면 단추 하나로 둘 다
    if (window.RB && RB.raceState && RB.raceState() === "err") A.ragain();
    A.re9();
  };
  const nc8 = () => window.CS8 && !CS8.J() ? CS8.bad() ? 2 : 1 : 0; // 코스 자료: 0 받음, 1 받는 중, 2 못 받음
  const clst = (C) => nc8() === 2 ? bad8(NOI9(), "다시 시도", "n8re") : nc8() ? '<p class="n8-m">코스 불러오는 중</p>' : `<div class="lh8"><h3>코스 ${C.length.toLocaleString()}</h3></div>${srt(C).slice(0, N.cn).map(crow).join("") || '<p class="n8-m">이 자리에는 없음</p>'}${C.length > N.cn ? `<button class="n8-b wf" data-w="n8mo|cn">코스 더 보기</button>` : ""}`;
  const lst = () => {
    const two = LY() === "w" && N.ly.c && (N.ly.r || N.ly.j);
    if (!MX() || !M9.bs) return window.CS8 && CS8.bad() ? bad8(NOI9(), "다시 시도", "n8re") : '<p class="n8-m">지도를 불러와요</p>';
    const R_ = vr().filter(inA), C = vc(), J = vj();
    const top = N.ly.c && !two && nc8() === 2 ? clst() : ""; // 지도도 코스를 받아야 그려져서 맨 위에
    return `${top}${N.ly.r && !(top && window.RB && RB.raceState && RB.raceState() === "err") ? `<div class="lh8"><h3>대회${window.RB && RB.raceState && RB.raceState() !== "ok" ? "" : " " + R_.length}</h3><div class="rf98">${RF.map((f) => `<button class="${N.rf === f[0] ? "on" : ""}" data-w="n8rf|${f[0]}">${f[1]}</button>`).join("")}</div></div>${R_.slice(0, N.rn).map(rrow).join("") || nA()}${R_.length > N.rn ? `<button class="n8-b wf" data-w="n8mo|rn">대회 더 보기</button>` : ""}` : ""}${N.ly.j ? `<div class="lh8"><h3>정모 ${J.length}</h3></div>${J.map(jrow).join("") || '<p class="n8-m">이 자리에는 없음</p>'}` : ""}${N.ly.c && !two && !top ? clst(C) : ""}`;
  };
  const nr8 = (d) => {
    const L = [];
    for (let i = -3; i <= 3; i++) {
      if (!i) continue;
      const k = kn(d, i);
      dayL(k).filter((x) => x.k === "run" && !x.done && x.jm == null && !(x.g === "e" && x.m <= 30)).forEach((x) => L.push({ k, x }));
    }
    return L;
  }, wk2 = (x) => {
    const w0 = pd(x.d).getDay(), k0 = kn(x.d, -w0 - (w0 ? 0 : 7)), A2 = [k0, kn(k0, 7)], ch = new Map(nr8(x.d).map((q) => [q.x.u, q]));
    if (diff(x.d) > 400) return "";
    return `<div class="r2w">${A2.map((w) => `<div>${[..."일월화수목금토"].map((n, i) => {
      const k = kn(w, i), d = pd(k), L = dayL(k).filter((q) => q.k === "run" && q.jm == null), me = k === x.d;
      return `<span class="${me ? "rc" : ""}"><i>${n} ${d.getDate()}</i>${me ? `<b class="fl98">${ic("flag", 18)}</b>` : L.map((q) => {
        const c = ch.has(q.u) && N.rz !== x.n;
        const g = c ? "e" : { e: "e", l: "l", t: "t", r: "t", f: "q", h: "q" }[q.g] || "e";
        return `<b data-g="${g}">${Math.round(PG5.kv(c ? { ...q, m: Math.min(30, q.m), km: void 0, ...Z.libx("@" + JSON.stringify({ v: "e1", m: Math.min(30, q.m) })) } : q)) || ""}</b>`;
      }).join("")}</span>`;
    }).join("")}</div>`).join("")}</div>${ch.size && N.rz !== x.n ? `<div class="ac8"><button class="n8-b on" data-w="n8rz|${RACES.indexOf(x)}">이지런으로 변경</button><button class="n8-b" data-w="n8rk|${RACES.indexOf(x)}">그대로</button></div>` : ""}`;
  };
  X.n8rk = (i) => {
    N.rz = RACES[+i].n;
    up8();
  };
  X.n8rz = (i) => {
    const x = RACES[+i], s = snap(), L = nr8(x.d);
    L.forEach(({ x: q }) => {
      const e = Z.libx("@" + JSON.stringify({ v: "e1", m: Math.min(30, q.m) }));
      const u = q.u, t = q.t;
      for (const k of ["i", "r", "kf", "km", "v", "p0"]) delete q[k];
      Object.assign(q, e, { u, t, hd: 1 });
    });
    N.rz = x.n;
    redo();
    up8();
    say9(`대회 앞뒤 ${L.length}번 이지런으로`, () => {
      undo(s)();
      N.rz = null;
      up8();
    });
  };
  const c3b = (t, i) => {
    const o = N.c3.some((q) => q.t === t && q.i === i);
    return `<button class="n8-b c38 ${o ? "on" : ""}" aria-pressed="${o}" data-w="n8c3|${t}|${i}">비교${o ? ` ${N.c3.findIndex((q) => q.t === t && q.i === i) + 1}` : ""}</button>`;
  }, ln = (n, v) => v ? `<div class="ln8"><span>${n}</span><b>${v}</b></div>` : "";
  const rdt = (i) => {
    const x = RACES[i], d = pd(x.d), my = S.races.includes(x.n), w = Math.floor(diff(x.d) / 7), f = x.f || {}, [k, s] = rst(x);
    return `${dhd(esc(x.n), `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일${x.t ? " " + x.t : ""}`)}<div class="big98"><b>${w < 1 ? diff(x.d) : w}</b><span>${w < 1 ? "일" : "주"} 뒤</span>${st_(x)}</div><div class="ac8"><button class="n8-b my8 ${my ? "on" : ""}" aria-pressed="${my}" data-w="n8my|${i}">${ic(my ? "check" : "flag", 18)}내 대회${my ? "" : "로"}</button>${c3b("r", i)}<button class="n8-b" ${my ? "" : 'style="visibility:hidden" tabindex="-1" aria-hidden="true"'} aria-label="달력에서 보기" data-w="rc7|${x.d}">${ic("cal", 18)}달력</button></div>${ln("장소", [[x.s, x.c].filter(Boolean).join(" "), x.v].filter(Boolean).join(", "))}${ln("접수", x.e ? `${k === "soon" && x.o ? dfull(x.o) + "부터" : dfull(x.e) + "까지"}` : "")}${x.k.map((z) => ln(kn_(z), f[z] ? f[z].toLocaleString() + "원" : " ")).join("")}${my || w < 9 ? `<h3 class="n8-t">대회 앞뒤</h3>${wk2(x)}` : ""}`;
  };
  const cdt = (i) => {
    const c = COURSES[i], t = nxr(), tx = t && laps(c, t.x.m, t.x), at = t && t.x.crs === i, h = MK99.rise()[c.i];
    return `${dhd(esc(c.n), [c.k, c.c].filter(Boolean).join(", "))}<div class="big98"><b>${dkm(c)}</b><span>km ${c.l ? "한 바퀴" : "왕복"}</span></div>${tx ? `<p class="cue8">${t.k === TODAY ? "오늘" : dl(t.k).split(" ").pop()} ${nm9(t.x)} ${tx}</p>` : ""}${t ? `<button class="n8-b wf ${at ? "" : "on"}" data-w="n8ct|${i}|${t.x.u}">${ic(at ? "check" : "link", 18)}${t.k === TODAY ? "오늘 훈련에" : dl(t.k).split(" ").pop() + " 훈련에"} ${at ? "붙어 있음" : "붙이기"}</button>` : ""}<div class="ac8"><button class="n8-b" data-w="n8ca|${i}">${ic("plus", 18)}계획에 추가</button><button class="n8-b" data-w="n8cj|${i}">정모 만들기</button>${c3b("c", i)}</div>${h && h.length > 4 ? elv(h) : ""}<div class="fa8">${facs(c).slice(1).map((q) => `<span>${ic("check", 16)}${q}</span>`).join("")}</div>${N.cday === i ? dys(i) : t ? `<button class="n8-b wf" data-w="n8cd|${i}">다른 날 훈련</button>` : ""}`;
  }, dys = (i) => `<h3 class="n8-t">어느 훈련에</h3>${Array.from({ length: 14 }, (_, j) => kn(TODAY, j)).flatMap((k) => dayL(k).filter((x) => x.k === "run" && !x.done && x.jm == null).map((x) => `<button class="ir8" data-w="n8ct|${i}|${x.u}">${T9.til(T9.g9(x), 36)}<b>${nm9(x)} ${x.m}분</b><small>${dl(k)}</small></button>`)).slice(0, 6).join("")}`, elv = (h) => {
    const v = h.slice(1), mn = Math.min(...v), mx = Math.max(...v), up = v.slice(1).reduce((s, q, j) => s + Math.max(0, q - v[j]), 0), W_ = 300, H = 64, P = v.map((q, j) => [(j / (v.length - 1) * W_).toFixed(1), (H - 6 - (q - mn) / Math.max(12, mx - mn) * (H - 14)).toFixed(1)]);
    return `<div class="el8"><span>오르막 <b>${Math.round(up)}m</b></span><svg viewBox="0 0 ${W_} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H}L${P.map((p) => p.join(" ")).join("L")}L${W_} ${H}Z" fill="var(--act)" opacity=".18"/><path d="M${P.map((p) => p.join(" ")).join("L")}" fill="none" stroke="var(--act)" stroke-width="2.500" vector-effect="non-scaling-stroke"/></svg></div>`;
  };
  const c3t = () => {
    const L = N.c3, t = L[0].t, W_ = L.map((q) => t === "r" ? RACES[q.i] : COURSES[q.i]), R_ = (n, f) => {
      const v = W_.map(f);
      return v.some(Boolean) ? `<tr><th>${n}</th>${v.map((x) => `<td>${x || ""}</td>`).join("")}</tr>` : "";
    };
    const T = nxr();
    return `${dhd(t === "r" ? "대회 견주기" : "코스 견주기")}<div class="t38"><table><tr><th></th>${W_.map((x, j) => `<td><i class="no8 c${j}">${j + 1}</i><b>${esc(x.n)}</b><button class="n8-i" aria-label="${esc(x.n)} 삭제" data-w="n8c3|${t}|${L[j].i}">${ic("x", 18)}</button></td>`).join("")}</tr>${t === "r" ? R_("날짜", (x) => dl(x.d)) + R_("남은 때", wkl) + R_("거리", (x) => x.k.map(kn_).join("<br>")) + R_("값", (x) => x.k.map((z) => x.f && x.f[z] ? (x.f[z] / 1e4).toFixed(1).replace(".0", "") + "만" : "").filter(Boolean).join("<br>")) + R_("접수", (x) => rst(x)[1]) + R_("곳", (x) => [x.s, x.c].filter(Boolean).join(" ")) : R_("길이", (c) => dkm(c) + "km") + R_("도는 법", (c) => c.l ? "한 바퀴" : "왕복") + (T ? R_(`${T.x.m}분`, (c) => (laps(c, T.x.m, T.x) || "").replace(/^.*이면 /, "")) : "") + R_("오르막", (c) => {
      const h = MK99.rise()[c.i];
      return h ? Math.round(h.slice(2).reduce((s, q, j) => s + Math.max(0, q - h[j + 1]), 0)) + "m" : "";
    }) + R_("밤 불빛", (c) => c.lt || c.t9 & 2 ? "있음" : "") + R_("화장실", (c) => c.wc || c.t9 & 4 ? "있음" : "") + R_(S.gps8 ? place() + "에서" : "여기서", (c) => MX().kmd(c.cx, c.cy, MX().me()).toFixed(1) + "km")}<tr><th></th>${L.map((q) => `<td><button class="n8-b" data-w="n8pk|${t}|${q.i}|1">보기</button></td>`).join("")}</tr></table></div>${L.length < 2 ? '<p class="n8-m">하나 더 선택</p>' : ""}`;
  };
  const det = () => {
    const p = N.pk8;
    if (N.c3.length > 1 && !p) return c3t();
    if (!p) return LY() === "w" ? N.ly.c && (N.ly.r || N.ly.j) ? MX() && M9.bs ? clst(vc()) : "" : `<div class="lh8"><h3>마감이 가까운 대회</h3></div>${RL().filter((x) => rst(x)[0] === "open" && x.e && x.e >= TODAY && inA(x)).sort((a2, b) => a2.e < b.e ? -1 : 1).slice(0, 9).map(rrow).join("") || nA()}` : lst();
    return p.t === "r" ? rdt(p.i) : p.t === "c" ? cdt(p.i) : W90.jmd8 ? W90.jmd8(p.i) : "";
  };
  const WKS = () => Array.from({ length: 27 }, (_, i) => kn(wk0(), i * 7)), strp8 = () => {
    if (!N.ly.r || window.RB && RB.raceState && RB.raceState() === "err") return "";
    const C = {};
    RL().filter((x) => RF.find((q) => q[0] === N.rf)[2](x)).forEach((x) => {
      const k = mon(x.d);
      C[k] = (C[k] || 0) + 1;
    });
    let pm = "";
    const M_ = S.races.map((n) => RACES.find((x) => x.n === n)).filter(Boolean).map((x) => mon(x.d));
    return `<div class="fs8r" data-k="fs8">${WKS().map((k) => {
      const d = pd(kn(k, 3)), m = iso(d).slice(0, 7), h = m !== pm;
      pm = m;
      return `<span class="${h ? "h" : ""}">${h ? `<button class="mo9 ${N.fw === m ? "on" : ""}" data-w="n8fw|${m}">${d.getMonth() + 1}월</button>` : ""}<button class="wk9 ${N.fw === k ? "on" : ""} ${k === mon(TODAY) ? "td" : ""}" ${C[k] ? "" : "disabled"} aria-label="${pd(k).getMonth() + 1}월 ${pd(k).getDate()}일 주, 대회 ${C[k] || 0}개" data-w="n8fw|${k}">${M_.includes(k) ? `<em>${ic("flag", 16)}</em>` : C[k] ? `<b style="--s:${Math.min(34, 20 + C[k] * 1.5)}px">${C[k]}</b>` : "<i></i>"}<small>${pd(k === mon(TODAY) ? TODAY : k).getDate()}</small></button></span>`;
    }).join("")}</div>${N.fw && N.fw.length > 7 ? fwt() : ""}`;
  }, fwt = () => {
    const w = Math.round((pd(N.fw) - pd(mon(TODAY))) / 6048e5);
    return w >= 1 ? `<p class="fw8">${w}주 뒤</p>` : "";
  };
  const lay8 = () => `<div class="ly8" role="group" aria-label="지도에 보일 것">${[["r", "대회", "flag"], ["c", "코스", "route"], ["j", "정모", "ppl"]].map(([k, n, i]) => `<button class="${N.ly[k] ? "on" : ""}" aria-pressed="${!!N.ly[k]}" data-w="n8ly|${k}">${ic(i, 18) || ""}${n}</button>`).join("")}${N.c3.length ? `<span class="c38">${N.c3.map((q, j) => `<button data-w="n8c3|${q.t}|${q.i}" aria-label="견줌에서 빼기"><i class="no8 c${j}">${j + 1}</i>${ic("x", 14)}</button>`).join("")}${N.pk8 && N.c3.length > 1 ? `<button class="on" data-w="n8c4">나란히 보기</button>` : ""}</span>` : ""}</div>`;
  const up8 = () => {
    if (!on() || tab !== "find" || !$i("fm8")) return;
    const d = document.querySelector(".n8-d .n8-ds"), l = document.querySelector(".n8-l .n8-ls"), p = $i("fp8"), s = $i("fs8");
    if (LY() === "p") {
      if (p) p.innerHTML = det();
    } else if (d && !N.ph) d.innerHTML = det();
    if (l && LY() === "w") l.innerHTML = lst();
    const y = s && s.querySelector(".fs8r")?.scrollLeft;
    if (s) {
      s.innerHTML = strp8();
      s.hidden = !N.ly.r;
      if (y != null) s.querySelector(".fs8r")?.scrollTo(y, 0);
    }
    const h = $i("mxhd");
    if (h) h.innerHTML = lay8();
    document.querySelector(".n8")?.classList.toggle("dop", !!(N.dp || N.ph));
    document.querySelector(".n8-d")?.classList.toggle("op", !!(N.dp || N.ph));
    ov8();
  };
  W90.upf = up8;
  const CLN = ["#e8301a", "#1f5fe0", "#7b2cb5"], DS = ["", "14 8", "3 8"];
  let G8 = [], ob = null, q8 = 0;
  const ov8 = () => {
    const l = $i("mxl"), M = MX() && Mv();
    if (!l || !M || !M9.bs || !M.w) return;
    let e = $i("mx8");
    if (!e) {
      e = document.createElement("div");
      e.id = "mx8";
      l.append(e);
    }
    const W_ = M.w + 260, H = M.h + 260, k = 2 ** (M.z - 15), PX = (x) => (x - M.x) * k + W_ / 2, PY = (y) => (y - M.y) * k + H / 2;
    let h = "";
    N.oz = M.z;
    if (N.ly.r) {
      const L = RP().filter(rok), b = M9.bs, sel = N.pk8 && N.pk8.t === "r" ? RACES[N.pk8.i] : null;
      try {
        const lo = M.z < 6.9, m = MK99.scene({ R: 1, L, G: lo ? void 0 : MK99.pack(L, k), x: M.x, y: M.y, z: M.z, W: W_, H, inner: [138, 130 + (N.ly.c ? $i("mxrs").offsetTop + $i("mxrs").offsetHeight + 6 : 70), W_ - (LY() === "p" ? 210 : 138), H - 140], sd: lo ? ((c) => c.s) : void 0, at: lo ? ((n) => {
          const t = b.j.t.find((t2) => t2[2] === n);
          return t && [b.ox + t[0] * b.k, b.oy + t[1] * b.k];
        }) : void 0, avoid: [], me: MX().me(), kmd: () => 3, T: 0, ring: 0, rk: 0, sel: null, names: [] });
        G8 = m.G || [];
        h += m.html.replace(/data-a="mxg\|/g, 'data-w="n8gg|').replace(/data-a="mxo\|/g, 'data-w="n8pk|r|');
        if (sel) h = '<div class="se98">' + h.replace(`data-w="n8pk|r|${N.pk8.i}"`, (m2) => m2 + ' data-on="1"') + "</div>";
        if (sel) {
          const x = PX(sel.u9[0]), y = PY(sel.u9[1]);
          h += `<i class="hl8" style="left:${x}px;top:${y}px"></i>`;
        }
      } catch (er) {
        console.warn("대회 층", er);
      }
    }
    if (N.ly.j) JL().forEach(({ x, i }) => {
      const p = jxy8(x);
      if (!p) return;
      const [u, v] = M9.pj(p[0], p[1]), X_ = PX(u), Y = PY(v);
      if (X_ < 0 || Y < 0 || X_ > W_ || Y > H) return;
      h += `<button class="jm8 ${N.pk8 && N.pk8.t === "j" && N.pk8.i === i ? "on" : ""}" style="left:${X_.toFixed(1)}px;top:${Y.toFixed(1)}px" data-w="n8pk|j|${i}"><b>${K7[(pd(jkey(x)).getDay() + 6) % 7]} ${x.t}</b><i>${x.w.length + (MT.joined[i] ? 1 : 0)}명</i></button>`;
    });
    const C = N.c3.filter((q) => q.t === "c");
    if (C.length) h += `<svg class="c3s" width="${W_}" height="${H}">${N.c3.map((q, j) => {
      if (q.t !== "c") return "";
      const c = M9.cu(COURSES[q.i]), P = [];
      for (let i = 0; i < c.u.length; i += 2) P.push(PX(c.u[i]).toFixed(1) + " " + PY(c.u[i + 1]).toFixed(1));
      const d = "M" + P.join("L") + (c.l ? "Z" : "");
      return `<path d="${d}" stroke="#fff" stroke-width="11"/><path d="${d}" stroke="${CLN[j]}" stroke-width="6" stroke-dasharray="${DS[j]}"/>`;
    }).join("")}</svg>${N.c3.map((q, j) => {
      if (q.t !== "c") return "";
      const c = COURSES[q.i];
      return `<i class="no8 c${j} m" style="left:${PX(c.u[0])}px;top:${PY(c.u[1])}px">${j + 1}</i>`;
    }).join("")}`;
    N.c3.forEach((q, j) => {
      if (q.t === "r") {
        const x = RACES[q.i].u9;
        h += `<i class="no8 c${j} m" style="left:${PX(x[0])}px;top:${PY(x[1])}px">${j + 1}</i>`;
      }
    });
    if (N.hv8) {
      const t = N.hv8[0], i = +N.hv8.slice(1), p = t === "r" ? RACES[i].u9 : [COURSES[i].cx, COURSES[i].cy];
      h += `<i class="hl8" style="left:${PX(p[0])}px;top:${PY(p[1])}px"></i>`;
    }
    e.innerHTML = h;
    const og = $i("mxo9"), vb = $i("mx");
    if (og && vb) {
      const V = vb.getBoundingClientRect(), g = og.getBoundingClientRect(), w = g.width, T = [...e.querySelectorAll(".k99b,.jm8"), ...document.querySelectorAll("#mxp button,#mxu button")].map((b) => b.getBoundingClientRect()).filter((q) => q.width && q.top < g.bottom + 3 && q.bottom > g.top - 3), xs = [12, (V.width - w) / 2, V.width - w - 74, V.width * 0.28, V.width * 0.6].map((x) => [x, T.reduce((s, q) => s + Math.max(0, Math.min(q.right, V.left + x + w) - Math.max(q.left, V.left + x)), 0)]);
      og.style.left = xs.reduce((p, q) => q[1] < p[1] - 1 ? q : p)[0].toFixed(0) + "px";
    }
    const mp = $i("mxp");
    mp.style.display = N.ly.c ? "" : "none";
    if (N.ly.c && N.ly.r) {
      const R_ = [...e.querySelectorAll(".k99b,.jm8")].map((b) => b.getBoundingClientRect());
      mp.querySelectorAll("button").forEach((b) => {
        const q = b.getBoundingClientRect();
        b.style.visibility = R_.some((z) => z.left < q.right - 2 && z.right > q.left + 2 && z.top < q.bottom - 2 && z.bottom > q.top + 2) ? "hidden" : "";
      });
    }
  };
  const FT8 = () => N.ly.c ? "course" : "race";
  let lq = 0;
  ctl.find = () => LY() !== "w" && !N.pk8 && N.c3.length ? `<button class="n8-b" data-w="n8ls">목록</button>` : "";
  WM.find = () => {
    if (!N.ly.r && !N.ly.c && !N.ly.j) N.ly.c = 1;
    FT.t = FT8();
    if (MX()) {
      MX().Q.course.s = 0;
      MX().Q.race.s = 0;
    }
    const nl = LY();
    if (nl !== "w" && nl !== "p" && N.dp == null) N.dp = 1;
    return fr({ c: "fd8", ln: "목록", l: nl === "w" ? MX() && M9.bs || window.CS8 && CS8.bad() ? lst() : "" : "", s: `<div id="fm8">${lend(() => R.find({ t: FT8() }))}</div><div id="fs8" ${N.ly.r ? "" : "hidden"}>${strp8()}</div>${nl === "p" ? `<div class="gp8" id="fp8" data-k="fp8">${det()}</div>` : ""}`, d: nl === "p" ? "" : det(), h: null });
  };
  WN.find = (w) => {
    const v = w.querySelector("#fm8");
    if (!v || !v.querySelector("#mx")) return;
    $i("mxhd").innerHTML = lay8();
    $i("mxrs").hidden = !N.ly.c;
    lend(() => Mn.find(v));
    if (ob) ob.disconnect();
    ob = new MutationObserver(() => {
      cancelAnimationFrame(q8);
      q8 = requestAnimationFrame(() => {
        ov8();
        clearTimeout(lq);
        lq = setTimeout(() => {
          if (!N.pk8 && !N.c3.length || LY() === "w") {
            const d = document.querySelector(LY() === "w" ? ".n8-l .n8-ls" : LY() === "p" ? "#fp8" : ".n8-d .n8-ds");
            if (d && !N.ph && (LY() === "w" || !N.pk8)) d.innerHTML = lst();
            if (LY() === "w" && !N.pk8 && N.c3.length < 2 && !N.ph) {
              const e = document.querySelector(".n8-d .n8-ds");
              if (e) {
                const y = e.scrollTop;
                e.innerHTML = det();
                e.scrollTop = y;
              }
            }
          }
        }, 160);
      });
    });
    ob.observe($i("mxp"), { childList: true });
    ob.observe($i("mxh"), { childList: true, subtree: true, characterData: true });
    const m = $i("mx");
    m.querySelector("#mxl").addEventListener("mouseover", (e) => {
      const b = e.target.closest('[data-w^="n8pk"],[data-a^="mxo"]');
      const id = b && (b.dataset.w ? b.dataset.w.split("|").slice(1).join("") : "c" + b.dataset.a.split("|")[1]);
      document.querySelectorAll(".dr98.hv").forEach((q) => q.classList.remove("hv"));
      id && document.querySelector(`[data-hv="${id}"]`)?.classList.add("hv");
    });
    const s = w.querySelector(".fs8r .wk9.on,.fs8r .wk9.td");
    s && s.closest(".fs8r").scrollTo(Math.max(0, s.offsetLeft - 60), 0);
  };
  document.addEventListener("mouseover", (e) => {
    if (!on() || tab !== "find") return;
    const b = e.target.closest?.("[data-hv]"), h = b ? b.dataset.hv : null;
    if (h !== N.hv8 && (b || N.hv8 && !e.target.closest?.("#mx"))) {
      N.hv8 = h;
      ov8();
    }
  });
  {
    const o = A.mxo;
    A.mxo = (i, ...z) => {
      if (!on()) return o(i, ...z);
      o(+i);
      if (+i >= 0) N.pk8 = { t: FT.t === "race" ? "r" : "c", i: +i };
      else N.pk8 = null;
      N.dp = 1;
      N.ph = 0;
      up8();
    };
  }
  {
    const o = A.mxg;
    A.mxg = (i, ...z) => {
      o(i, ...z);
      if (on()) setTimeout(up8, 500);
    };
  }
  const fit8 = (b, m) => MX().fly(MX().fitv(b, 46, m || 15));
  X.n8pk = (t, i, k) => {
    i = +i;
    N.hv8 = null;
    N.cday = null;
    N.dp = 1;
    N.ph = 0;
    N.pk8 = { t, i };
    if (t === "c") {
      if (!N.ly.c) {
        N.ly.c = 1;
        FT.t = "course";
        re();
      }
      N.pk8 = { t, i };
      FT.t = "course";
      A.mxo(i);
    } else {
      if (MX() && MX().Q.course.sel != null) A.mxo(-1);
      N.pk8 = { t, i };
      const p = t === "r" ? RACES[i].u9 : ((q) => q && M9.pj(q[0], q[1]))(jxy8(JM[i]));
      if (p && p[0]) MX().fly(MX().fitv([p[0] - 900, p[1] - 900, p[0] + 900, p[1] + 900], 30, Math.max(11.5, Math.min(Mv().z, 14))));
      up8();
    }
  };
  X.n8ls = () => {
    N.pk8 = null;
    N.c3 = [];
    if (MX().Q.course.sel != null) A.mxo(-1);
    N.pk8 = null;
    N.dp = 1;
    re();
  };
  X.n8c4 = () => {
    N.pk8 = null;
    if (MX().Q.course.sel != null) A.mxo(-1);
    N.pk8 = null;
    N.dp = 1;
    up8();
  };
  {
    const x = X.n8x;
    X.n8x = () => {
      if (tab === "find") {
        if (N.ph) {
          N.ph = 0;
          return re();
        }
        if (N.pk8) {
          N.pk8 = null;
          if (MX().Q.course.sel != null) A.mxo(-1);
          N.pk8 = null;
          return up8();
        }
        if (N.c3.length) {
          N.c3 = [];
          return up8();
        }
      }
      x();
    };
  }
  X.n8gg = (i) => {
    const g = G8[+i];
    if (!g) return;
    const b = g.L.reduce((b2, c) => [Math.min(b2[0], c.u9[0]), Math.min(b2[1], c.u9[1]), Math.max(b2[2], c.u9[0]), Math.max(b2[3], c.u9[1])], [1e12, 1e12, 0, 0]);
    if (b[2] - b[0] < 40 && b[3] - b[1] < 40) {
      N.pk8 = { t: "r", i: RACES.indexOf(g.L[0]) };
      return up8();
    }
    MX().fly(MX().fitv(b, 60, 14));
  };
  X.n8ly = (k) => {
    N.ly[k] = N.ly[k] ? 0 : 1;
    if (!N.ly.r && !N.ly.c && !N.ly.j) N.ly[k] = 1;
    if (k === "c") {
      N.pk8 = null;
      return re();
    }
    up8();
  };
  X.n8rf = (k) => {
    N.rf = k;
    up8();
  };
  X.n8mo = (k) => {
    N[k] += k === "rn" ? 10 : 30;
    up8();
  };
  X.n8zo = () => {
    MX().fly({ ...Mv(), z: Math.max(6, Mv().z - 2) });
  };
  X.n8fw = (k) => {
    N.fw = N.fw === k ? null : k;
    up8();
    if (N.fw) {
      const L = RP().filter(rok);
      if (L.length && !L.some((x) => inv(...x.u9))) {
        const b = L.reduce((b2, c) => [Math.min(b2[0], c.u9[0]), Math.min(b2[1], c.u9[1]), Math.max(b2[2], c.u9[0]), Math.max(b2[3], c.u9[1])], [1e12, 1e12, 0, 0]);
        MX().fly(MX().fitv(b, 60, 12));
      }
    }
  };
  X.n8c3 = (t, i) => {
    i = +i;
    const j = N.c3.findIndex((q) => q.t === t && q.i === i);
    if (j >= 0) N.c3.splice(j, 1);
    else {
      if (N.c3.length && N.c3[0].t !== t) N.c3 = [];
      if (N.c3.length > 2) return toast("최대 3개까지 할 수 있어요");
      N.c3.push({ t, i });
    }
    if (N.c3.length > 1 && j < 0) {
      N.pk8 = null;
      if (MX().Q.course.sel != null) {
        A.mxo(-1);
        N.pk8 = null;
      }
      if (t === "c") {
        const b = N.c3.map((q) => M9.cu(COURSES[q.i]).b).reduce((a2, c) => [Math.min(a2[0], c[0]), Math.min(a2[1], c[1]), Math.max(a2[2], c[2]), Math.max(a2[3], c[3])]);
        fit8(b);
      } else {
        const b = N.c3.map((q) => RACES[q.i].u9).reduce((a2, c) => [Math.min(a2[0], c[0]), Math.min(a2[1], c[1]), Math.max(a2[2], c[0]), Math.max(a2[3], c[1])], [1e12, 1e12, 0, 0]);
        MX().fly(MX().fitv(b, 70, 13));
      }
    }
    up8();
  };
  X.n8my = (i) => {
    const n = RACES[+i].n, s = [...S.races], j = s.indexOf(n);
    S.races = j < 0 ? [...s, n] : s.filter((x) => x !== n);
    save();
    up8();
    say9(j < 0 ? "내 대회에 추가했어요" : "내 대회에서 삭제했어요", () => {
      S.races = s;
      save();
      up8();
    });
  };
  X.n8ct = (i, u) => {
    const f = F9(u);
    if (!f) return;
    const x = f[2], o = x.crs, s = snap();
    if (o === +i) delete x.crs;
    else x.crs = +i;
    N.cday = null;
    redo();
    up8();
    say9(`${dl(f[0])} ${nm9(x)}에 ${o === +i ? "뗌" : "붙임"}`, () => {
      undo(s)();
      up8();
    });
  };
  X.n8cd = (i) => {
    N.cday = +i;
    up8();
  };
  X.n8ca = (i) => {
    const c = COURSES[+i], m = Math.max(20, Math.min(150, Math.round(dkm(c) * ez() / 300) * 5)), x = Z.libx("@" + JSON.stringify({ v: "e1", m }));
    N.dp = 1;
    N.ax8 = { ...x, crs: +i };
    const d = document.querySelector(LY() === "p" ? "#fp8" : ".n8-d .n8-ds");
    d.innerHTML = `${dhd("언제", `${esc(c.n)} ${m}분`)}${T9.dgrid(kn(TODAY, -pd(TODAY).getDay()), 5, (k) => `${k < TODAY ? "disabled" : ""} data-w="n8cs|${k}"`, (k) => k === TODAY)}`;
  };
  X.n8cs = (k) => {
    const x = N.ax8;
    N.ax8 = null;
    Z.put(x, [k], 1);
    up8();
  };
  X.n8cj = (i) => {
    const c = COURSES[+i];
    X.nav("meet");
    W90.mk8 ? W90.mk8(c) : A.mkjm && A.mkjm();
  };
  {
    const n = X.nav;
    X.nav = (k) => {
      const t = k;
      if (k === "race") {
        N.ly.r = 1;
        k = "find";
      } else if (k === "course") {
        N.ly.c = 1;
        k = "find";
      }
      if (k === "find") {
        N.pk8 = null;
        N.hv8 = null;
        N.fw = null;
        N.dp = null;
      }
      n(t);
      if (k === "find") N.dp = LY() === "p" ? 0 : 1;
    };
  }
  {
    const o = X.n8go;
    X.n8go = (t, v) => {
      if (t === "race" || t === "course") {
        closeSheet();
        N.ly[t === "race" ? "r" : "c"] = 1;
        X.nav("find");
        N.dp = 1;
        re();
        const go_ = (n) => {
          if (M9.bs && MX() && Mv().w && (t === "race" || M9.cl)) {
            RP();
            X.n8pk(t === "race" ? "r" : "c", +v);
          } else if (n) setTimeout(() => go_(n - 1), 150);
        };
        setTimeout(() => go_(40), 200);
      } else o(t, v);
    };
  }
  W90.f8 = { jkey, jxy8, rrow, crow, nxr };
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, N, fr, LY, TC, dhd, H8, lend, ctl, ez, isN } = W90, { on9, st9, nm9, cv, tl, dl, dfull, snap, undo, redo, say9, kn, mon, F9, K7 } = T9, on = () => WIDE.on, dayL = W90.dayL, prA = W90.prA;
  const jkey = (x) => iso(dadd(T0, x.d)), JL = () => JM.map((x, i) => ({ x, i })).filter((q) => !q.x.off).sort((a2, b) => a2.x.d - b.x.d || (a2.x.t < b.x.t ? -1 : 1)), myr = (k) => dayL(k).filter((x) => x.k === "run" && x.jm == null && !x.done && !x.sk), oRoom = WM.room, oRN = WN.room, ppn = (x, i) => x.w.length + (MT.joined[i] ? 1 : 0);
  const mbar = (k) => myr(k).map((x) => `<span class="mb8"><i style="background:${cv(x.g)}"></i>${nm9(x)} ${x.m}분</span>`).join("");
  const jbtn = (i) => {
    const j = !!MT.joined[i];
    return `<button class="n8-b ${j ? "on" : ""}" aria-pressed="${j}" data-w="n8jn|${i}">${j ? ic("check", 18) + "참가함" : "참가"}</button>`;
  };
  const jms = () => {
    let pd_ = "";
    return `<div class="hd98"><h3>정모</h3><button class="n8-b" data-w="n8jm8">${ic("plus", 18)}만들기</button></div><div class="sc9" data-k="jms">${JL().map(({ x, i }) => {
      const k = jkey(x), h = k !== pd_;
      pd_ = k;
      return `${h ? `<h4>${k === TODAY ? "오늘" : dl(k)}${mbar(k)}</h4>` : ""}<div class="jc9 ${N.jm === i ? "on" : ""}"><button class="jo9" data-w="n8jo|${i}"><b>${esc(x.n)}</b><small>${tl(x.t)}, ${x.km}km</small><small>${esc(x.p)}, ${ppn(x, i)}명</small></button>${jbtn(i)}</div>`;
    }).join("") || '<p class="n8-m">아직 없음</p>'}</div>`;
  };
  const jq8 = (i) => {
    const x = JM[i], L = myr(jkey(x));
    return N.jq === i && L.length ? `<div class="jq9"><b>${dl(jkey(x))}에 ${nm9(L[0])} ${L[0].m}분이 있음</b><div class="ac8"><button class="n8-b on" data-w="n8jy|${i}|sw">${nm9(L[0])} ${L[0].m}분 대신</button><button class="n8-b" data-w="n8jy|${i}|both">둘 다</button><button class="n8-b" data-w="n8jy|${i}">취소</button></div></div>` : "";
  };
  W90.jmd8 = (i) => {
    const x = JM[i];
    if (!x) return "";
    const k = jkey(x), r = TKR.find((q) => q.id === x.room) || TKR.find((q) => q.ph === x.p), wx = W.find((w) => w.day === x.d && w.H === +x.t.split(":")[0]);
    return `${dhd(esc(x.n), dfull(k))}${jq8(i)}<div class="big98"><b>${x.t}</b><span>${x.km}km</span></div>${N.jq === i ? "" : jbtn(i)}<div class="ln8"><span>장소</span><b>${esc(x.p)}</b></div><div class="ln8"><span>페이스</span><b>${x.pc}</b></div>${wx ? `<div class="ln8"><span>날씨</span><b>${Math.round(wx.t)}°${wx.mm ? `, 비 ${wx.mm}mm` : ""}</b></div>` : ""}<div class="ln8"><span>사람</span><b>${ppn(x, i)}명 / ${x.mx}명</b></div>${myr(k).length ? `<div class="ln8"><span>그날 내 훈련</span><b>${mbar(k)}</b></div>` : ""}<div class="ac8" style="margin-top:14px"><button class="n8-b" data-w="n8jz|${i}">지도에서 보기</button>${r ? `<button class="n8-b" data-w="rm|${r.id}">톡방</button>` : ""}</div>`;
  };
  X.n8jo = (i) => {
    N.jm = +i;
    N.jq = null;
    N.dp = 1;
    N.ph = 0;
    N.mw = null;
    re();
  };
  X.n8jn = (i) => {
    i = +i;
    const x = JM[i];
    if (!MT.joined[i] && myr(jkey(x)).length) {
      N.jm = i;
      N.jq = i;
      N.dp = 1;
      N.ph = 0;
      if (tab === "find") N.pk8 = { t: "j", i };
      return tab === "find" ? W90.upf() : re();
    }
    jgo(i, "");
  };
  X.n8jy = (i, sw) => {
    i = +i;
    N.jq = null;
    if (!/^(sw|both)$/.test(sw)) {
      return tab === "find" ? W90.upf() : re();
    }
    jgo(i, sw);
  };
  const jgo = (i, sw) => {
    const st = tab, s = snap(), j0 = !!MT.joined[i], T_ = toast;
    let ms = "";
    toast = (m) => {
      ms = m;
    };
    try {
      A.join(i, sw);
    } finally {
      toast = T_;
    }
    if ($(".sh")) closeSheet();
    if (st === "meet") stack = [{ n: "meet", p: {} }];
    tab = st;
    redo();
    if (st === "find") W90.upf();
    else re();
    say9(j0 ? "참가 취소" : "참가함", () => {
      MT.joined[i] = j0;
      undo(s)();
      if (st === "find") W90.upf();
    });
  };
  X.n8jz = (i) => {
    N.ly.j = 1;
    X.nav("find");
    N.ly.j = 1;
    setTimeout(() => X.n8pk("j", +i), 900);
  };
  X.n8jm8 = () => A.mkjm();
  W90.mk8 = (c) => A.mkjm(c.n);
  const talk = () => {
    if (!TKR.length) return `<div class="em9"><button class="n8-b on" ${a("newt")}>새 톡방</button></div>`;
    const id = TKR.find((z) => z.id === N.tr) ? N.tr : TKR[0].id;
    N.tr = id;
    const t = TKR.find((z) => z.id === id);
    t.u = 0;
    const j = JM.findIndex((z) => !z.off && (z.room === id || !z.room && z.p === t.ph)), q = JM[j], h = H8(oRoom({ id })), w = h.querySelector("#wrm1");
    w.querySelectorAll('[data-a="back"],.wri1').forEach((e) => e.remove());
    if (q) {
      const pr = [...w.querySelectorAll("button,div")].find((e) => /^go\|jm/.test(e.dataset.a || "") || /^jm\|/.test(e.dataset.w || ""));
      if (pr && !pr.closest("#ms")) pr.remove();
    }
    return `<div class="hd98"><div class="rt9" data-k="rt9">${TKR.map((z) => `<button class="${z.id === id ? "on" : ""}" data-w="rm|${z.id}">${esc(z.n)}${z.u ? `<em>${z.u}</em>` : ""}</button>`).join("")}<button aria-label="새 톡방" ${a("newt")}>${ic("plus", 18)}</button></div><button class="n8-b" aria-pressed="${N.mw === "t"}" data-w="n8mw|t">${N.mw === "t" ? "좁게" : "넓게"}</button></div>${q ? `<div class="tr98"><button class="tj9" data-w="n8jo|${j}"><b>${dl(jkey(q))} ${q.t}</b><span>${esc(q.p)}, ${q.km}km</span></button><span class="tj9b">${jbtn(j)}</span></div>` : ""}<section class="wrmx" id="wrm1">${w.innerHTML}</section>`;
  };
  const FDL = () => FD.map((x, i) => ({ x, i })).filter((q) => !(S.blk || []).includes(q.x.w)), mine8 = (km) => {
    const m = Math.max(20, Math.min(150, Math.round(km * ez() / 300) * 5));
    return [km >= 12 || m >= 70 ? "l" : "e", m];
  }, art = ({ x, i }) => `<div class="ar9">${fpost(x, i)}${x.w !== "me" && x.km && (!x.kd || x.kd === "run") ? `<button class="n8-b wf" data-w="n8fa|${i}">${ic("plus", 18)}계획에 추가, ${P9.NM[mine8(x.km)[0]]} ${mine8(x.km)[1]}분</button>` : ""}</div>`, feed = (wall) => `<div class="hd98"><h3>피드</h3><span class="f1"></span><button class="n8-b" ${a("post", "txt")}>${ic("plus", 18)}쓰기</button><button class="n8-b" aria-pressed="${N.mw === "f"}" data-w="n8mw|f">${N.mw === "f" ? "좁게" : "넓게"}</button></div><div class="sc9 ${wall ? "wl" : ""}" data-k="fd9">${FDL().map(art).join("")}</div>`;
  X.n8fa = (i) => {
    const [g, m] = mine8(FD[+i].km), x = Z.libx("@" + JSON.stringify({ v: g === "l" ? R9.CAT.find((c) => c.g === "l").id : "e1", m }));
    N.ax8 = x;
    N.fa = +i;
    N.dp = 1;
    re();
  };
  X.n8fk = (k) => {
    const x = N.ax8;
    N.ax8 = null;
    N.fa = null;
    Z.put(x, [k], 1);
    if (!$("#layer").innerHTML) re();
  };
  X.n8mw = (k) => {
    N.mw = N.mw === k ? null : k;
    N.jm = null;
    re();
  };
  X.rm = (id) => {
    N.tr = id;
    if (tab !== "meet") {
      X.nav("meet");
      N.tr = id;
    }
    stack = [{ n: "meet", p: {} }];
    N.mw = N.mw === "f" ? null : N.mw;
    re();
    if (matchMedia("(hover:hover)").matches) $("#mi")?.focus({ preventScroll: true });
  };
  const slim = (k, n, i, c) => `<button class="sl9" data-w="n8mw|${k}" aria-label="${n} 펴기">${ic(i, 24)}<b>${n}</b>${c ? `<em>${c}</em>` : ""}</button>`;
  const mdt = () => N.fa != null && N.ax8 ? `${dhd("언제", `${P9.NM[N.ax8.g] || "훈련"} ${N.ax8.m}분`)}${T9.dgrid(kn(TODAY, -pd(TODAY).getDay()), 5, (k) => `${k < TODAY ? "disabled" : ""} data-w="n8fk|${k}"`, (k) => k === TODAY)}` : N.jm != null ? W90.jmd8(N.jm) : "";
  WM.meet = () => {
    const p = LY() === "p", d = mdt(), un = TKR.reduce((s2, x) => s2 + (x.id === N.tr ? 0 : x.u), 0), w = N.mw;
    MT.t = "jm";
    const s = w === "f" ? `<div class="m9g wf9">${slim("f", "정모", "ppl")}${slim("f", "톡", "chat", un)}<section class="fd9">${feed(1)}</section></div>` : w === "t" ? `<div class="m9g wt9">${slim("t", "정모", "ppl")}<section class="tk9">${talk()}</section>${slim("t", "피드", "heart")}</div>` : `<div class="m9g"><section class="jm9">${jms()}</section><section class="tk9">${talk()}</section>${p ? `<section class="fd9">${feed()}</section>` : ""}</div>`;
    return fr({ c: "mt98 " + (w ? "mw9" : ""), s, d: p || w ? d : d || feed(), h: null });
  };
  WM.room = (p) => {
    if (p && p.id && p.id !== N.tr) N.tr = p.id;
    return WM.meet();
  };
  const nopic = (w) => {
    const c = w.querySelector(".wpc");
    if (c) {
      c.previousElementSibling?.remove();
      c.remove();
    }
    w.querySelectorAll('#wrm1 [aria-label="사진"]').forEach((e) => e.remove());
  };
  WN.meet = WN.room = (w) => {
    if ($("#ms") && N.tr) {
      try {
        oRN(w, { id: N.tr });
      } catch (e) {
        console.warn(e);
      }
      nopic(w);
      const i = $("#mi");
      if (i && LY() === "p") {
        i.addEventListener("focus", () => w.querySelector(".n8")?.classList.add("ty9"));
        i.addEventListener("blur", () => setTimeout(() => w.querySelector(".n8")?.classList.remove("ty9"), 200));
      }
    }
  };
  {
    const n = X.nav;
    X.nav = (k) => {
      if (k === "meet") {
        N.jm = null;
        N.jq = null;
        N.fa = null;
        N.mw = null;
      }
      if (k === "rec") {
        N.om = null;
        N.rd = null;
        N.pk = null;
      }
      n(k);
      if ((k === "rec" || k === "meet") && LY() !== "p") N.dp = 1;
    };
  }
  {
    const x = X.n8x;
    X.n8x = () => {
      if (tab === "meet" && !N.ph) {
        N.jm = null;
        N.jq = null;
        N.fa = null;
        N.ax8 = null;
        N.dp = 0;
        return re();
      }
      if (tab === "rec" && !N.ph) {
        if (N.pk) {
          N.pk = null;
        } else if (N.rd) N.rd = null;
        else if (N.om) N.om = null;
        N.dp = 0;
        return re();
      }
      x();
    };
  }
  N.yr = null;
  const DC = {}, ld = (y, m) => new Date(y, m, 0).getDate(), p2 = (n) => String(n).padStart(2, "0"), YT = {}, T0Y = T0.getFullYear(), T0M = T0.getMonth() + 1;
  const secs = (t) => t.split(":").reduce((s, v) => s * 60 + +v, 0), gk = (km, p) => km >= 10 ? "l" : p < 345 ? "f" : p < 362 ? "t" : "e", mon9 = (y, m) => {
    const k = y + p2(m);
    if (DC[k]) return DC[k];
    const o = {};
    if (N.pvd) return o;
    {
      RC.forEach((x) => {
        if (iso(recDay(x)).slice(0, 7) !== `${y}-${p2(m)}`) return;
        const s = secs(x[3]), d = iso(recDay(x));
        const pq = (Plan.d[d] || []).find((q) => q.k === "run" && q.done);
        o[d] = { g: pq ? T9.g9(pq) : gk(x[2], s / x[2]), km: x[2], m: Math.round(s / 60), p: s / x[2] };
      });
      return o;
    }
    const T = (YT[y]?.() || [])[m - 1] || 0;
    if (!T) return DC[k] = o;
    const L = [];
    for (let d = 1; d <= ld(y, m); d++) {
      const w = (new Date(y, m - 1, d).getDay() + 6) % 7, wk = Math.floor((d + w) / 7);
      if (w === 6) L.push([d, "l", 1.9]);
      else if (w === 2) L.push([d, wk % 2 ? "f" : "t", 1.05]);
      else if (w === 4) L.push([d, "e", 0.8]);
      else if (w === 1 && wk % 2 && T > 70) L.push([d, "e", 0.7]);
    }
    const RX = {}, B0 = y === T0Y ? BST() : [];
    B0.forEach((q, j) => {
      if (q[2] && q[2].slice(0, 7) === `${y}-${p2(m)}`) RX[+q[2].slice(8)] = [[5, 10, 21.1][j], secs(q[1]), ["f", "t", "l"][j]];
    });
    const F0 = L.filter((q) => RX[q[0]]).reduce((s, q) => s + RX[q[0]][0], 0);
    const W_ = L.reduce((s, q) => s + (RX[q[0]] ? 0 : q[2]), 0), base = 402 - (m + (y - 2025) * 12) * 1.4;
    let r = T - F0;
    L.forEach(([d, g, w], i) => {
      if (RX[d]) {
        const [k_, s_, g_] = RX[d];
        o[`${y}-${p2(m)}-${p2(d)}`] = { g: g_, km: k_, m: Math.round(s_ / 60), p: s_ / k_ };
        return;
      }
      const km = i === L.length - 1 ? +r.toFixed(1) : +((T - F0) * w / W_ * (1 + (d * 7 % 5 - 2) * 0.05)).toFixed(1);
      r -= km;
      const p = base + { l: 6, e: 16, t: -22, f: -38 }[g];
      o[`${y}-${p2(m)}-${p2(d)}`] = { g, km, m: Math.round(km * p / 60), p };
    });
    return DC[k] = o;
  }, day9 = (k) => mon9(+k.slice(0, 4), +k.slice(5, 7))[k], don9 = (k) => dayL(k).filter((x) => x.done && x.k === "run").map((x) => ({ g: x.g || "?", m: x.did || x.m }))[0], get9 = (k) => day9(k) || (k <= TODAY ? don9(k) : null);
  const agg = (s, e) => {
    const o = { n: 0, m: 0, km: 0, l: 0, g: {} };
    for (let k = s, i = 0; k <= e && i < 800; k = kn(k, 1), i++) {
      const x = get9(k);
      if (!x) continue;
      o.n++;
      o.m += x.m;
      o.km += x.km || 0;
      o.l = Math.max(o.l, x.km || 0);
      o.g[x.g] = (o.g[x.g] || 0) + x.m;
    }
    return o;
  }, mst = (y, m) => [`${y}-${p2(m)}-01`, `${y}-${p2(m)}-${p2(ld(y, m))}`], pr0 = () => {
    const pm = T0M === 1 ? [T0Y - 1, 12] : [T0Y, T0M - 1];
    return { a: mst(...pm), b: mst(T0Y, T0M) };
  }, plb = ([s, e]) => {
    const y = +s.slice(0, 4), m = +s.slice(5, 7), m2 = +e.slice(5, 7);
    if (s.endsWith("-01") && e === mst(+e.slice(0, 4), m2)[1]) return s.slice(0, 7) === e.slice(0, 7) ? `${y !== T0Y ? y + "년 " : ""}${m}월` : `${m}월 ~ ${m2}월`;
    return `${dfull(s).replace(/ .요일$/, "")} ~ ${dfull(e).replace(/ .요일$/, "")}`;
  };
  // 최고 기록: 진짜로 뛴 것 가운데 그 거리에서 가장 빠른 것(PC의 최고 기록과 같은 셈). 뛴 적 없는 거리는 「아직」
  const BST = () => {
    const L = N.pvd ? [] : RC.map((x) => ({ km: x[2], s: secs(x[3]), k: iso(recDay(x)) })).filter((x) => x.km && x.s);
    return L.length ? [["5km", 5], ["10km", 10], ["하프", 21.1], ["풀", 42.2]].map(([n, d]) => {
      const q = L.filter((x) => x.km >= d - 0.1 && x.km <= d * 1.05).sort((a, b) => a.s / a.km - b.s / b.km)[0];
      return q ? [n, q.s >= 3600 ? `${Math.floor(q.s / 3600)}:${p2(Math.floor(q.s % 3600 / 60))}:${p2(q.s % 60)}` : `${Math.floor(q.s / 60)}:${p2(q.s % 60)}`, q.k, ""] : [n, null];
    }) : [];
  }, gyb = () => !RGY.length ? "" : `<h3 class="n8-t">헬스</h3><div class="bs9 gy9">${RGY.slice(0, 4).map((x) => `<button class="${N.rd === x.d ? "on" : ""}" data-w="n8rd|${x.d}"><span>헬스</span><b>${Math.max(1, Math.round(x.s / 60))}<em>분</em></b><small>${dfull(x.d).replace(/ .요일$/, "")}</small><small>${x.n === "헬스" ? rgx(x) : esc(x.n)}</small></button>`).join("")}</div>`, bst = () => {
    const L = BST();
    return `<h3 class="n8-t">최고 기록</h3>${L.length ? `<div class="bs9">${L.map((q, i) => q[1] ? `<button class="${N.bd === q[2] ? "on" : ""}" data-w="n8bs|${q[2]}"><span>${q[0]}</span><b>${q[1]}</b><small>${dfull(q[2]).replace(/ .요일$/, "")}</small><small>${q[3]}</small></button>` : `<div><span>${q[0]}</span><b class="no">아직</b></div>`).join("")}</div>` : '<p class="n8-m">아직 없음</p>'}`;
  };
  const kc = (g) => `var(--k${{ e: "e", l: "l", t: "t", r: "t", f: "q", h: "q" }[g] || "e"})`;
  const board = () => {
    const y = N.yr || T0Y, fl = new Set(S.races), rd = new Set(RACES.filter((x) => fl.has(x.n)).map((x) => x.d)), T = Array.from({ length: 12 }, (_, i) => {
      const o = mon9(y, i + 1);
      return Object.values(o).reduce((s, x) => s + (x.km || 0), 0);
    }), mx = Math.max(1, ...T), P = N.per || (N.per = pr0());
    return `<div class="yb9" data-k="yb9">${T.map((t, i) => {
      const m = i + 1, fst = new Date(y, i, 1).getDay(), n = ld(y, m), [s, e] = mst(y, m), ia = !(e < P.a[0] || s > P.a[1]), ib = !(e < P.b[0] || s > P.b[1]);
      return `<button class="ym9 ${N.pk && (N.pk === "a" ? ia : ib) ? "pk " + N.pk : ""} ${y === T0Y && m === T0M ? "td" : ""}" data-w="n8om|${y}-${p2(m)}" aria-label="${m}월 ${PG5.r1(t)}km"><span class="mh9"><b>${m}월</b><i>${t ? PG5.r1(t) + "<small>km</small>" : ""}</i></span><span class="mb98"><i style="width:${t / mx * 100}%"></i></span><span class="mg9">${Array.from({ length: 42 }, (_, j) => {
        const d = j - fst + 1;
        if (d < 1 || d > n) return '<i class="x"></i>';
        const k = `${y}-${p2(m)}-${p2(d)}`, q = get9(k), f = !q && k >= TODAY ? dayL(k).find((x2) => x2.k === "run") : null, x = q || f, pg = prA(k);
        return `<i class="${x ? q ? "" : "fu" : ""} ${rd.has(k) ? "rc" : ""} ${k === TODAY ? "td" : ""} ${N.bd === k ? "bd" : ""}" ${x ? `data-g="${x.g}" style="--c:${kc(x.g)}"` : ""}></i>`;
      }).join("")}</span></button>`;
    }).join("")}</div>`;
  };
  const omb = () => {
    const [y, m] = N.om.split("-").map(Number), fst = new Date(y, m - 1, 1).getDay(), n = ld(y, m), o = mon9(y, m), R_ = Math.ceil((fst + n) / 7), A_ = agg(...mst(y, m));
    return `<div class="om9"><div class="oh9"><button class="n8-i" aria-label="열두 달로" data-w="n8om|">${ic("back", 22)}</button><h2>${m}월</h2><b>${A_.km ? PG5.r1(A_.km) + "km" : ""}</b><span>${A_.n ? `${A_.n}회, ${T9.hm9(A_.m)}` : ""}</span></div><div class="og9" style="--r:${R_}">${[..."일월화수목금토"].map((k) => `<small>${k}</small>`).join("")}${Array.from({ length: R_ * 7 }, (_, j) => {
      const d = j - fst + 1;
      if (d < 1 || d > n) return "<i></i>";
      const k = `${y}-${p2(m)}-${p2(d)}`, q = get9(k), f = !q && k >= TODAY ? dayL(k).find((x2) => x2.k === "run") : null, x = q || f;
      return `<button class="${q ? "" : f ? "fu" : "no"} ${N.rd === k ? "on" : ""} ${k === TODAY ? "td" : ""}" ${x ? `data-g="${x.g}" style="--c:${kc(x.g)}"` : ""} data-w="n8rd|${k}"><em>${d}</em>${q ? `<b>${q.km || q.m}</b><span>${P9.NM[q.g] || "러닝"}</span>` : f ? `<b>${Math.round(PG5.kv(f)) || f.m}</b><span>${nm9(f)}</span>` : ""}</button>`;
    }).join("")}</div></div>`;
  };
  const cmp = () => {
    const P = N.per || (N.per = pr0()), A_ = agg(...P.a), B_ = agg(...P.b), pc2 = (o) => o.km && o.m ? mmss(o.m * 60 / o.km) : "", row = (n, u, v, w, mx) => v || w ? `<div class="cr98"><span>${n}</span><b>${v || "0"}${v && u || ""}</b><b>${w || "0"}${w && u || ""}</b></div>` : "", gb = (o) => {
      const t = Object.values(o.g).reduce((s, v) => s + v, 0);
      return t ? `<span class="gb9">${["w", "e", "l", "t", "r", "z", "y", "f", "h", "?"].filter((g) => o.g[g]).map((g) => `<i style="width:${o.g[g] / t * 100}%;background:${g === "?" ? "var(--mut)" : kc(g)}"></i>`).join("")}</span>` : '<span class="gb9"></span>';
    }, r1 = (v) => v ? +v.toFixed(v < 20 ? 1 : 0) : 0;
    return `<div class="ph9">${[["a", "앞 기간"], ["b", "뒤 기간"]].map(([k, n]) => `<button class="${N.pk === k ? "on" : ""}" aria-pressed="${N.pk === k}" data-w="n8pk9|${k}"><small>${n}</small><b>${plb(P[k])}</b></button>`).join("")}</div>${N.pk ? `<div class="dt98"><label>시작 날<input type="date" value="${P[N.pk][0]}" max="${P[N.pk][1]}" data-pd="0"></label><label>끝 날<input type="date" value="${P[N.pk][1]}" min="${P[N.pk][0]}" data-pd="1"></label></div>` : ""}<div class="ct9">${row("달린 날", "회", A_.n, B_.n)}${row("시간", "", T9.hm9(A_.m), T9.hm9(B_.m))}${row("거리", "km", r1(A_.km), r1(B_.km))}${row("페이스", "", pc2(A_), pc2(B_))}${row("최장 거리", "km", r1(A_.l), r1(B_.l))}<div class="cr98 g"><span>훈련 비율</span>${gb(A_)}${gb(B_)}</div></div>`;
  };
  const ddt = (k) => {
    const x = get9(k), pl = dayL(k), f = pl.filter((q) => q.k === "run")[0];
    return `${dhd(x ? P9.NM[x.g] || "러닝" : f ? nm9(f) : RGY.some((g) => g.d === k) ? "헬스" : "휴식일", dfull(k))}${x ? `<div class="big98"><b>${x.km || x.m}</b><span>${x.km ? "km" : "분"}</span></div>${x.km ? `<div class="ln8"><span>시간</span><b>${T9.hm9(x.m)}</b></div>` : ""}${x.p ? `<div class="ln8"><span>페이스</span><b>${mmss(x.p)}</b></div>` : ""}${x.at ? `<div class="ln8"><span>장소</span><b>${esc(x.at)}</b></div>` : ""}${f ? `<div class="ln8"><span>계획</span><b>${nm9(f)} ${f.m}분</b></div>` : ""}<p class="n8-m">코스와 구간은 폰에서</p>` : f && k >= TODAY ? `<button class="n8-b wf on" data-w="n8rg9|${f.u}">계획에서 보기</button>` : ""}${RGY.filter((g) => g.d === k).map((g) => `<div class="ln8"><span>${esc(g.n)}</span><b>${Math.max(1, Math.round(g.s / 60))}분${g.rd ? `, ${g.rd}세트` : ""}</b></div>`).join("")}`;
  };
  const KDS = [["e", "이지런"], ["l", "롱런"], ["t", "템포런"], ["f", "인터벌"], ["h", innerWidth < 1200 ? "힐" : "힐 트레이닝"]];
  ctl.rec = () => `${isN() ? '<span class="tg9">이 기기 기록</span>' : '<span class="tg9">보기</span>'}`;
  WM.rec = () => {
    const y = N.yr || T0Y, p = LY() === "p", P = N.per || (N.per = pr0()), kd = `<div class="kb9"><button class="n8-i" aria-label="앞 해" data-w="n8yr|-1">${ic("back", 20)}</button><b>${y}</b><button class="n8-i" aria-label="다음 해" ${y >= T0Y ? "disabled" : ""} data-w="n8yr|1">${ic("right", 20)}</button>${N.pvd || !RC.length ? "" : `<b class="yt9">${PG5.r1(Array.from({ length: 12 }, (_, i) => Object.values(mon9(y, i + 1)).reduce((s, x) => s + (x.km || 0), 0)).reduce((s, v) => s + v, 0)).toLocaleString("ko-KR")}<small>km</small></b>`}<span class="f1"></span>${N.pk ? `<b class="pg9b">${N.pk === "a" ? "앞" : "뒤"} 기간 고르는 중</b><button class="n8-b on" data-w="n8pd9">다 골랐어요</button>` : KDS.map(([g, n]) => `<span class="kd9"><i data-g="${g}" style="--c:${kc(g)}"></i>${n}</span>`).join("")}</div>`, A_ = agg(...P.a), B_ = agg(...P.b), dt = N.rd ? ddt(N.rd) : `${p ? dhd("기간 비교") : '<h3 class="n8-t" style="margin-top:0">기간 비교</h3>'}${cmp()}${p ? "" : bst() + gyb()}`;
    return fr({ c: "rc98", ln: "", l: "", s: `${N.om ? omb() : kd + board()}${p ? `<button class="cl9" data-w="n8cl9"><span>${plb(P.a)} <b>${PG5.r1(A_.km)}km</b></span><span>${plb(P.b)} <b>${PG5.r1(B_.km)}km</b></span>${ic("up", 20)}</button><div class="pb9">${bst()}${gyb()}</div>` : ""}`, d: dt, h: null });
  };
  WN.rec = (w) => {
    w.querySelectorAll("[data-pd]").forEach((e) => e.onchange = () => {
      if (!e.value) return;
      const q = [...N.per[N.pk]];
      q[+e.dataset.pd] = e.value;
      if (q[0] <= q[1]) {
        N.per[N.pk] = q;
        re();
      }
    });
  };
  X.n8om = (k) => {
    if (N.pk && k) {
      const [s, e] = mst(...k.split("-").map(Number)), q = N.per[N.pk], nx = kn(q[1], 1) === s, pv = kn(e, 1) === q[0];
      N.per[N.pk] = N.ps9 && nx ? [q[0], e] : N.ps9 && pv ? [s, q[1]] : [s, e];
      N.ps9 = 1;
      return re();
    }
    N.om = k || null;
    N.rd = null;
    re();
  };
  X.n8rd = (k) => {
    N.rd = N.rd === k ? null : k;
    N.dp = 1;
    re();
  };
  X.n8yr = (d) => {
    N.yr = (N.yr || T0Y) + +d;
    N.om = null;
    re();
  };
  X.n8pk9 = (k) => {
    N.pk = N.pk === k ? null : k;
    N.ps9 = 0;
    N.om = null;
    N.rd = null;
    N.dp = 1;
    re();
  };
  X.n8pd9 = () => {
    N.pk = null;
    re();
  };
  X.n8cl9 = () => {
    N.rd = null;
    N.dp = 1;
    re();
  };
  X.n8bs = (k) => {
    N.bd = N.bd === k ? null : k;
    N.om = null;
    N.yr = +k.slice(0, 4);
    re();
  };
  X.n8rg9 = (u) => {
    X.nav("train");
    X.zsel(u);
  };
  X.n8lp = (i) => {
    const p = pl9()[+i], e = [kn(p.start, (p.W ? p.W.length : 4) * 7 - 1), TODAY].sort()[0];
    N.per = { a: [kn(p.start, -28), kn(p.start, -1)], b: [kn(e, -27) < p.start ? p.start : kn(e, -27), e] };
    N.dw = 0;
    N.rd = null;
    N.dp = 1;
    re();
  };
  window.addEventListener("keydown", (e) => {
    if (!on() || tab !== "rec" || e.key !== "Escape" || $("#layer").innerHTML) return;
    if (N.pk) {
      N.pk = null;
      re();
      e.stopPropagation();
    }
  });
  W90.agg = agg;
})();
(() => {
  const { N, Z, fr } = W90, WN = WIDE.WN, { onL, wtL, st9, pr9, no9, gd9, hit, wkN, wkS, kn, mon, nxt9, nm9, ks7, hm9, K7, dfull, dl } = T9, on = () => WIDE.on, X = WIDE.X;
  const left = (p) => {
    const n = diff(kn(wkS(p, p.W.length - 1), 6));
    return n > 0 ? `${n}일 남음` : "오늘 끝";
  };
  const pick = () => {
    const L = st9().L;
    return L.find((p) => p.id === N.pr) || onL()[0] || wtL()[0] || L.find((p) => p.st === "stop") || L[0];
  };
  const sub = (p) => p.st === "on" ? p.start > TODAY ? `${md(pd(p.start))} 시작, ${p.W.length}주` : `${p.W.length}주 중 ${wkN(p) + 1}주차` : p.st === "wait" ? `${md(pd(p.start))} 시작, ${p.W.length}주` : p.st === "stop" ? `${p.at + 1}주차에 멈춤` : p.res || "끝냄";
  const wk = (p) => `<span class="w98p">${ks7(p, wkN(p)).map((k, d) => {
    const Q = (Plan.d[k] || []).filter((x2) => hit(p, x2) && !x2.sk), x = (k < TODAY ? Q.find((x2) => x2.done) : Q.find((x2) => !x2.done)) || Q[0], t = x ? x.done ? "dn" : k < TODAY ? "ms" : "to" : "";
    return `<i class="${t} ${k === TODAY ? "td" : ""}">${t === "dn" ? ic("check", 14) : K7[d]}</i>`;
  }).join("")}</span>`;
  const row = (p, s) => {
    const o = p.st === "on", n = o && nxt9(p);
    return `<button class="zp98 ${p === s ? "on" : ""} s_${p.st}" aria-pressed="${p === s}" data-w="n8pr|${p.id}"><b>${no9(p)}${esc(p.name)}</b><small><span>${sub(p)}</span>${o && p.start <= TODAY ? `<span>${left(p)}</span>` : ""}</small>${o && p.start <= TODAY ? wk(p) : ""}${n ? `<em>${n.k === TODAY ? "오늘" : dl(n.k)}, ${nm9(n.x)} ${n.x.m}분</em>` : ""}</button>`;
  };
  const list = (s) => {
    const L = st9().L, g = (t, Q) => Q.length ? `<h3>${t}</h3>${Q.map((p) => row(p, s)).join("")}` : "";
    return `<nav class="zn98" data-k="zn98" aria-label="내 프로그램">${g(`진행 중 ${onL().length}`, onL())}${g("시작 앞둔 것", wtL())}${g("멈춘 것", L.filter((p) => p.st === "stop"))}${g("지난 것", L.filter((p) => p.st === "done"))}<div class="za98"><button class="n8-b on" ${a("new9")}>${ic("plus", 18)}새 프로그램</button><button class="n8-b" ${a("my9")}>${ic("pen", 18)}직접 짜기</button></div></nav>`;
  };
  W90.prog98 = () => {
    const p = pick();
    if (!p) return list(null);
    let D = null;
    try {
      D = gd9(p);
      if (D && p.start > TODAY) {
        D.now = null;
      }
    } catch (e) {
    }
    const g = D ? GX.html(D, "w98") : "";
    return `<div class="zo98">${list(p)}<div class="zm98" data-k="zm98"><div class="zh98"><h2>${no9(p)}${esc(p.name)}</h2><p>${sub(p)}${p.st === "on" && p.start <= TODAY ? `, ${left(p)}` : ""}</p>${p.st === "stop" ? `<button class="n8-b on" ${a("go9", p.id)}>이어 가기</button>` : ""}<button class="n8-i" aria-label="${esc(p.name)} 더 보기" ${a("pm9", p.id)}>${ic("more", 22)}</button></div>${g}${W90.fb8(Array.from({ length: p.W.length }, (_, i) => kn(mon(p.start), 7 * i)), { pr: p })}</div></div>`;
  };
  X.n8pr = (i) => {
    N.pr = +i;
    N.dp = 0;
    Z.u = null;
    delete GR.SEL.w98;
    re();
    const m = $(".zm98");
    if (m) m.scrollTop = 0;
  };
  const mark = (go2) => {
    const D = GX.store.w98, r = [...document.querySelectorAll(".zm98 .fr8[data-r]")];
    if (!D || !D.st || !r.length) return;
    const c = D.now == null ? 0 : Math.max(0, D.st.findIndex((s2) => D.now >= s2.a && D.now <= s2.b)), s = D.st[GR.SEL.w98 ?? c];
    r.forEach((e, i) => e.classList.toggle("sg98", D.st.length > 1 && !!s && i >= s.a && i <= s.b));
    if (go2 && s) {
      r[s.a].scrollIntoView({ block: "center", behavior: "smooth" });
      r.forEach((e, i) => {
        if (i >= s.a && i <= s.b) {
          e.classList.remove("fl98a");
          void e.offsetWidth;
          e.classList.add("fl98a");
        }
      });
    }
  };
  {
    const o = WN.train;
    WN.train = (...z) => {
      o(...z);
      mark();
    };
  }
  {
    const o = A.gmc9;
    A.gmc9 = (i, e) => {
      o(i, e);
      if (on() && $(".zm98")) mark();
    };
  }
  {
    const o = A.grw9;
    A.grw9 = (i, e) => on() && $(".zm98") && e && e.closest && e.closest(".zm98") ? (GR.SEL.w98 = +i, mark(1)) : o(i, e);
  }
  {
    const o = A.mk99;
    A.mk99 = () => {
      o();
      if (on()) {
        const L = st9().L;
        N.pr = L[0] && L[0].id;
        N.m = "all";
        delete GR.SEL.w98;
        re();
      }
    };
  }
})();
(() => {
  const { N, fr, lend } = W90, { X, WM, WN } = WIDE, on = () => WIDE.on, T = (h) => {
    const d = document.createElement("div");
    d.innerHTML = h;
    d.querySelectorAll(".top").forEach((e) => e.remove());
    return d;
  };
  const NM = { run: "러닝 화면", bell: "알림", view: "화면", wear: "옷차림과 모델", mine: "내 정보", app: "앱 정보" };
  WM.me = () => {
    const k = NM[N.sk9] ? N.sk9 : "mine", L = T(lend(() => R.me({}))), B = T(lend(() => R.set9({ k })));
    L.querySelectorAll('button[data-a^="go|set9|"]').forEach((b) => {
      let q = "";
      try {
        q = JSON.parse(b.dataset.a.slice(8)).k;
      } catch (e) {
      }
      b.dataset.w = "n8sk|" + q;
      b.removeAttribute("data-a");
      if (q === k) {
        b.classList.add("on");
        b.setAttribute("aria-current", "true");
      }
    });
    return fr({ c: "me98", s: `<div class="zv98"><nav class="zl98" data-k="zl98" aria-label="설정">${L.innerHTML}</nav><div class="zb98" data-k="zb98"><h2>${NM[k]}</h2>${B.innerHTML}</div></div>`, d: "", h: null });
  };
  WN.me = () => {
  };
  X.n8sk = (k) => {
    N.sk9 = k;
    re();
    const e = $(".zb98");
    if (e) e.scrollTop = 0;
  };
  {
    const o = A.go;
    A.go = (n, p, ...z) => {
      if (on() && n === "set9") {
        let k = "";
        try {
          k = (typeof p === "string" ? JSON.parse(p) : p).k;
        } catch (e) {
        }
        N.sk9 = k;
        if (cur().n === "me") return re();
        return o("me");
      }
      return o(n, p, ...z);
    };
  }
})();
(() => {
  const { F9, nm9 } = T9, on = () => WIDE.on, add = (t) => {
    const e = $("#toast");
    if (!e || !e.classList.contains("on")) return toast(t);
    if (e.textContent.includes(t)) return;
    const w = document.createTreeWalker(e, 4);
    let n;
    while (n = w.nextNode()) if (n.data.trim()) {
      n.data = n.data.replace(/[.\s]*$/, "") + ". " + t;
      return;
    }
  };
  const hard = (x) => x && x.k === "run" && !x.race && !x.mid && P9.hard(x.g), find = (u, k, g) => {
    const f = F9(u);
    return f || (() => {
      const x = (Plan.d[k] || []).find((x2) => x2.k === "run" && x2.g === g);
      return x ? [k, 0, x] : null;
    })();
  };
  {
    const o = A.min9;
    A.min9 = (u, m) => {
      const f = F9(u);
      o(u, m);
      if (!on() || !f) return;
      const q = find(u, f[0], f[2].g);
      if (q && +m > f[2].m && hard(q[2]) && q[2].m > 60) add(`${nm9(q[2])}은 60분까지가 좋아요`.replace("꾸준히은", "꾸준히는").replace("빠르게은", "빠르게는").replace("페이스은", "페이스는"));
    };
  }
  const storm = (u, k) => {
    const w = W90.wxd && W90.wxd(k), f = F9(u);
    if (on() && f && f[0] === k && f[2].k === "run" && w && w.k === "l") add("번개 예보가 있어요");
  };
  {
    const o = A.m9;
    A.m9 = (u, k, ...z) => {
      o(u, k, ...z);
      storm(u, k);
    };
  }
  {
    const o = W90.drop8;
    W90.drop8 = (x, k, f) => {
      o(x, k, f);
      storm(x.u, k);
    };
  }
})();
(() => {
  const X = WIDE.X;
  X.n8cs = () => closeSheet();
  const add = () => {
    if (!WIDE.on) return;
    const h = [...document.querySelectorAll("#layer .h2")].find((e) => /어디로$/.test(e.textContent)), p = h && document.querySelector("#layer");
    if (!p || p.querySelector("[data-w=n8cs]")) return;
    const b = [...p.querySelectorAll('button[data-a^="x9|"],button[data-a^="xch9|"],button[data-a^="sw9|"]')].pop();
    if (!b) return;
    const c = b.cloneNode(true);
    c.removeAttribute("data-a");
    c.dataset.w = "n8cs";
    c.className = c.className.replace(/\bon\b/, "");
    const w = document.createTreeWalker(c, 4), T = [];
    let n;
    while (n = w.nextNode()) if (n.data.trim()) T.push(n);
    T.forEach((t, i) => t.data = i ? "" : "그대로 두기");
    c.querySelectorAll("small,span,p").forEach((e) => {
      if (!e.textContent.trim() && !e.querySelector("svg")) e.remove();
    });
    b.after(c);
  };
  for (const k of ["m9", "xch9", "sw9"]) {
    const o = A[k];
    if (o) A[k] = (...q) => {
      const f = k !== "m9" && WIDE.on && T9.F9(q[0]), g = f && T9.F9(q[1]);
      o(...q);
      add();
      if (f && g && T9.dl(f[0]) === T9.dl(g[0])) {
        const e = $("#toast"), w = e && document.createTreeWalker(e, 4), P = W90.prA(g[0]);
        let n;
        while (w && (n = w.nextNode())) if (/^\S+요일 \S.*, \S+요일 /.test(n.data)) {
          n.data = n.data.replace(/^[^.]*/, `${P ? P[1] + 1 + "주차 " : ""}${T9.dl(g[0])}과 맞바꿨어요`);
          break;
        }
      }
    };
  }
})();
(() => {
  const { X, WM, WN, app } = WIDE, { Z, N, fr, LY, TC, dhd, H8, ctl, dayL, wxd, wxi, BIG, rec, isN, race8 } = W90, { pr9, onL, st9, nm9, dl, dfull, span, hm9, risk, runs, snap, undo, redo, say9, kn, kd, dw, F9, wcnt, wkN, W9 } = T9, on = () => WIDE.on, WK = "월화수목금토일";
  const T = (x) => x.jm != null ? "정모" : x.k === "str" ? nm9(x) : x.race || x.mid ? x.n : TERM9(x), SN = { h: "힐", r: "페이스", z: "트라이얼" }, TS_ = (x) => x.k === "run" && SN[x.g] && !x.race && !x.mid && x.jm == null ? SN[x.g] : T(x);
  const wk1 = (k) => WK[dw(k)], dn = (k) => pd(k).getDate() === 1 ? `${pd(k).getMonth() + 1}/1` : pd(k).getDate();
  const PR2 = () => {
    const L = onL();
    return L.find((p) => p.id === N.pid) || L.find((p) => p.lv) || L[0] || null;
  }, sun = W90.sun = (k) => kn(k, -((dw(k) + 1) % 7)), w0 = (pr) => sun(T9.w0(pr)), wix = W90.wix = (pr, k) => Math.floor(Math.round((pd(k) - pd(w0(pr))) / 864e5) / 7), wit = (pr, k) => Math.floor(Math.round((pd(k) - pd(T9.w0(pr))) / 864e5) / 7), ws = (pr, i) => pr ? kn(w0(pr), 7 * i) : kn(sun(TODAY), 7 * i), nW = (pr) => Math.max(pr.W.length, wix(pr, kn(T9.w0(pr), 7 * pr.W.length - 1)) + 1), cW = (pr) => pr ? Math.max(0, Math.min(nW(pr) - 1, wix(pr, TODAY))) : 0, mv = (x, k) => !x.done && !x.race && !x.mid && x.jm == null && k >= TODAY;
  const kr9 = (x) => {
    const v = km(x);
    return x.race || x.done || v < 1 ? Math.round(v * 10) / 10 : Math.round(v);
  };
  const km = W90.km98 = (x) => {
    if (x.k !== "run") return 0;
    if (x.dk) return x.dk;
    const pr = pr9(x.pid);
    if (x.race || x.mid || "zy".includes(x.g || "-")) {
      const d = +(x.dd || x.d || pr && pr.p && pr.p.dist);
      if (d) return d === 21 ? 21.1 : d === 42 ? 42.2 : d;
    }
    if (pr && pr.lv && x.g) return PG5.kmr(pr.p, x) * (x.did ? x.did / x.m : 1);
    const Q9 = !pr && !x.done && x.g && !"wzy".includes(x.g) && T9.on9();
    if (Q9 && Q9.lv && !Q9.p.nv) return PG5.kmr(Q9.p, x);
    const v = T9.me9(), vd = v && v.vd || T9.vd9() || 0, m = x.did || x.m || 0;
    try {
      if (vd && x.g) {
        const b = P9.band(vd, x.g === "w" ? "e" : x.g);
        return m * 60 / ((b[0] + b[1]) / 2);
      }
    } catch {
    }
    return m / 6.5;
  }, sum = (L) => PG5.r1(L.filter((x) => x.k === "run" && !x.sk).reduce((s, x) => s + km(x), 0));
  const c5 = (x) => x.race || x.mid || x.g === "y" ? "r" : x.k === "str" ? "s" : T9.hot(x) && x.g !== "l" ? "h" : x.g === "l" ? "l" : "e", its = (k) => (N.pvd ? W90.itm(k) : dayL(k)).filter((x) => !x.sk && !x.no), wL = (k0) => Array.from({ length: 7 }, (_, i) => kn(k0, i)), wS = (k0) => sum(wL(k0).flatMap((k) => its(k).filter((x) => k >= TODAY || x.done)));
  const wT = (k0) => {
    const L = wL(k0).flatMap((k) => its(k).filter((x) => !x.sk && (k >= TODAY || x.done))), v = L.filter(nvx), t = sum(L.filter((x) => !nvx(x))), g = L.filter((x) => x.k === "str").length;
    return t || !v.length && !g ? `${t}<small>km</small>` : v.length ? `${v.reduce((q, x) => q + (x.did || x.m), 0)}<small>분</small>` : `${g}<small>번</small>`;
  };
  const pace = (x, pr) => {
    if (x.k !== "run" || "zyh".includes(x.g || "-")) return x.g === "h" ? "오르막" : "";
    try {
      return T9.pb(x.g, pr && pr.p && pr.lv ? pr.p.dist : x.dd ? Math.floor(x.dd) : void 0) || "";
    } catch {
      return "";
    }
  };
  const PK = { 5: "pk5", 10: "pk10", 21: "pk21", 42: "mt_near" }, sc = (d) => `<div class="s98" aria-hidden="true"><i class="k5st"></i><i class="k5su"></i><img class="m${PK[d] ? d : 10}" src="img/${PK[d] || "pk10"}.webp" alt="" draggable="false"><i class="g98"></i></div>`, sk = W90.sk98 = (d, h, c = "") => `<div class="p98 ${c}">${sc(d)}${h}</div>`, dist = () => {
    const p = PR2();
    return p && p.p && p.p.dist || (S.me9 || {}).dist || 10;
  };
  const tq = (v) => v < 100 ? `<b>${v}</b><small>분</small>` : `<b>${Math.floor(v / 60)}</b><small>시간</small>${v % 60 ? `<b>${v % 60}</b><small>분</small>` : ""}`, rb = (l, i, f, off) => `<button class="q98r" aria-label="${l}" ${off ? "disabled" : ""} ${f}>${ic(i, 24)}</button>`, pl = (L, v, f, c = "") => `<div class="v98 ${c}">${L.map(([k, n, no]) => `<button class="${v === k ? "on" : ""}" aria-pressed="${v === k}" ${no ? "disabled" : ""} ${f(k)}>${n}</button>`).join("")}</div>`;
  ctl.train = () => `<div class="tb98" role="tablist">${[["week", "프로그램"], ["run", "러닝"], ["month", "달력"]].map(([k, t]) => `<button role="tab" aria-selected="${N.m === k || k === "week" && N.m === "all"}" class="${N.m === k || k === "week" && N.m === "all" ? "on" : ""}" data-w="n8m|${k}">${t}</button>`).join("")}</div>`;
  const pop = () => {
    while (stack.length > 1 && stack[stack.length - 1].n === "lve") stack.pop();
  };
  {
    const o = X.n8m;
    X.n8m = (m) => {
      pop();
      N.at = null;
      N.ed98 = 0;
      if (m === "month" || m === "all") return o(m);
      N.m = m;
      N.dp = 0;
      re();
    };
  }
  X.n8wk = (k) => {
    pop();
    const p = PR2();
    N.m = "week";
    N.wi = p ? wix(p, k) : Math.round((pd(sun(k)) - pd(sun(TODAY))) / 6048e5);
    Z.u = null;
    re();
  };
  const mv98 = W90.mv98 = (u, k) => {
    const f = F9(u);
    if (!f) return;
    const [k0, , x] = f, pr = pr9(x.pid);
    if (k === k0 || k < TODAY) return re();
    Z.u = N.lu = u;
    TS.cd = k;
    if (pr && wit(pr, k) === wit(pr, k0)) {
      W9.id = pr.id;
      W9.i = wit(pr, k0);
      return PG5.swp(u, k);
    }
    const s = snap(), B = k0 < TODAY ? [] : runs(k, u).filter((y) => !y.done && y.jm == null && !y.race && !y.mid);
    T9.put9(u, k);
    B.forEach((y) => T9.put9(y.u, k0));
    say9(B.length ? `${dl(k0)}, ${dl(k)} 맞바꿨어요` : risk(F9(u)[2], k) ? `${dl(k)}로 이동했어요. 빠른 날 연속` : `${dl(k)}로 이동했어요`, undo(s));
  };
  {
    const o = W90.drop8;
    W90.drop8 = (x, k, from) => from && x.k === "run" && x.jm == null && x.u !== "lib" ? mv98(x.u, k) : o(x, k, from);
  }
  X.n98m = (u, k) => mv98(+u || u, k);
  const cw = () => {
    const l = LY(), w = innerWidth - (l === "p" ? 76 : TC() ? 88 : 84) - (l === "p" ? 0 : innerWidth >= 1680 ? 400 : 344) - 48;
    return (w - 72) / 7;
  }, nmc = (x) => [...T(x)].length * (S.fs === "big" ? 15.6 : 14) < cw() - 3 ? T(x) : TS_(x), nvx = (x) => {
    if (x.k !== "run") return false;
    const p = pr9(x.pid);
    return x.g === "w" || !!(p && p.p && p.p.nv);
  }, o98 = (x, s = 26) => x.k === "str" ? ic("gym", s) : nvx(x) ? x.did || x.m : PG5.r1(km(x)), st = (x, k) => `c-${c5(x)} ${x.done ? "dn" : k < TODAY ? "ms" : ""} ${Z.u === x.u ? "on" : ""}`, lb = (x, k) => `${dfull(k)}, ${T(x)} ${x.k === "run" ? PG5.r1(km(x)) + "km, " : ""}${x.did || x.m}분`;
  const day = (k, pr) => {
    const L = its(k), w = cw();
    return `<div class="dy98 ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${N.at === k ? "at" : ""}" data-day="${k}"><span class="h98"><b>${wk1(k)}</b><i>${dn(k)}</i>${wxd(k) && w >= 84 ? wxi(k, 24) : ""}</span>${L.map((x) => `<button class="x98t ${st(x, k)}" ${mv(x, k) ? `data-drag="u|${x.u}"` : ""} data-w="zsel|${x.u}" aria-label="${lb(x, k)}" aria-pressed="${Z.u === x.u}"><span class="o98">${o98(x)}</span><strong>${nmc(x)}</strong><small>${x.done ? ic("check", 20) : x.k === "run" && w >= 108 && pr && pr.lv && pace(x, pr) || (x.did || x.m) + "분"}</small></button>`).join("") || (k < TODAY ? `<span class="x98t z"><strong>휴식</strong></span>` : `<button class="x98t z" data-w="n98at|${k}" aria-label="${dfull(k)}, 휴식. 훈련 추가"><span class="o98">${ic("plus", 22)}</span><strong>${wL(kn(k, -pd(k).getDay())).some((q) => its(q).length) ? "휴식" : "추가"}</strong></button>`)}</div>`;
  };
  const cell = (k, o, nm) => {
    const L = its(k), R2 = L.filter((x2) => x2.k === "run"), x = R2.find((y) => T9.hot(y)) || R2[0] || L[0], q = sum(R2), d = R2.find((y) => mv(y, k));
    return `<div class="c98 ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${o ? "ot" : ""} ${N.m === "month" && TS.cd === k ? "sel" : ""}" data-day="${k}"><button class="${x ? st(x, k) : "z"}" ${d ? `data-drag="u|${d.u}"` : ""} data-w="n98d|${k}" aria-label="${dfull(k)}, ${L.map((y) => T(y) + " " + (y.did || y.m) + "분").join(", ") || "휴식"}"><i>${dn(k)}</i>${x ? `<span class="o98">${x.k === "str" ? ic("gym", 18) : q}</span>` : '<span class="o98"></span>'}${nm && x ? `<strong>${nmc(x)}</strong>` : nm ? "<strong></strong>" : ""}${R2.length && L.some((y) => y.k === "str") ? "<u></u>" : ""}</button></div>`;
  };
  X.n98d = (k) => {
    TS.cd = k;
    N.at = null;
    N.dp = 1;
    const L = its(k), x = L.find((y) => !y.done) || L[0];
    if (x) return X.zsel(x.u);
    Z.u = null;
    if (N.m === "week" && k >= TODAY) N.at = k;
    re();
  };
  X.n98at = (k) => {
    N.at = N.at === k ? null : k;
    TS.cd = k;
    Z.u = null;
    N.dp = N.at ? 1 : 0;
    re();
  };
  const DN2 = { 5: "5K", 10: "10K", 21: "하프", 42: "풀코스" }, clk = (s) => P9.hms(s), STP = { 5: 30, 10: 60, 21: 120, 42: 300 };
  const pcs = (p) => ["e", "t", "f", "r"].map((g) => {
    const b = P9.band(P9.v0(P9.DM[p.dist], p.goal || p.now), g, p.dist);
    return `<li><span>${TERM9({ g })}</span><b>${P9.ms(b[0])} ~ ${P9.ms(b[1])}</b></li>`;
  }).join("");
  const top = (pr, i) => {
    const L = onL(), c = wkN(pr), s = STP[pr.p.dist] || 60, tb = L.length > 1 ? pl(L.map((p) => [p.id, esc(p.name)]), pr.id, (k) => `data-w="n98p|${k}"`, "l") : "";
    let tip = "";
    if (pr.lv) {
      try {
        W9.id = pr.id;
        W9.i = i;
        const t = H8(PG5.LV(pr)).querySelector(".lvtp");
        tip = t ? t.outerHTML : "";
      } catch (e) {
      }
    }
    return `<header class="tp98">${tb}<div class="g98t"><div>${pr.lv ? `<p>${DN2[pr.p.dist]} 목표</p><div class="b98"><h1>${clk(pr.p.goal)}</h1>${rb(clk(pr.p.goal + s) + "로 느리게", "minus", a("lvt", s))}${rb(clk(pr.p.goal - s) + "로 빠르게", "plus", a("lvt", -s))}</div>` : `<p>${pr.W.length}주 중 ${c + 1}주차</p><div class="b98"><h1 class="nm">${esc(pr.name)}</h1></div>`}</div>${pr.lv ? `<ul class="p98c">${pcs(pr.p)}</ul>` : `<div class="k98w" role="img" aria-label="${pr.W.length}주 가운데 ${c + 1}주">${pr.W.map((w, q) => `<i class="${q < c ? "p" : q === c ? "c" : ""} ${q === i ? "s" : ""}"></i>`).join("")}</div>`}</div>${tip}</header>`;
  };
  X.n98p = (id) => {
    N.pid = +id;
    N.wi = null;
    Z.u = null;
    re();
  };
  X.n98w = (d) => {
    N.wi = (N.wi ?? 0) + +d;
    Z.u = null;
    N.at = null;
    re();
  };
  X.n98e = () => {
    const pr = PR2();
    if (!pr) return;
    W9.id = pr.id;
    W9.i = N.wi;
    Z.u = null;
    N.at = null;
    N.dp = 0;
    if (pr.lv) return A.lvc();
    N.wk = T9.wkS(pr, Math.min(N.wi, pr.W.length - 1));
    N.ed98 = N.ed98 ? 0 : 1;
    re();
  };
  const wkt = (pr, i) => {
    const d = Math.round((pd(ws(pr, i)) - pd(sun(TODAY))) / 6048e5);
    return d === 0 ? "이번 주" : d === 1 ? "다음 주" : d === -1 ? "지난주" : "";
  };
  const bar = (pr, i, E) => {
    const k0 = ws(pr, i), c = cW(pr), t = wkt(pr, i), lo = pr ? 0 : -4, hi = pr ? nW(pr) - 1 : 8;
    return `<div class="wb98"><button class="n8-i" aria-label="지난주" ${i > lo && !E ? "" : "disabled"} data-w="n98w|-1">${ic("back", 22)}</button><h2>${t || span(k0, kn(k0, 6))}</h2><button class="n8-i" aria-label="다음 주" ${i < hi && !E ? "" : "disabled"} data-w="n98w|1">${ic("right", 22)}</button>${t && innerWidth >= 1180 ? `<p>${span(k0, kn(k0, 6))}</p>` : ""}<span class="f1"></span>${E ? E : `${k0 > TODAY && !wL(k0).some((q) => its(q).length) ? `<button class="l98" data-w="wk98|${k0}">${ic("plus", 20)}주간 훈련 추가</button>` : `<b class="s98k">${wT(k0)}</b>`}${pr && i >= c ? `<button class="l98" aria-pressed="${!!N.ed98}" data-w="n98e">${ic(pr.lv ? "sliders" : "cal", 20)}${pr.lv ? "이 주 변경" : "요일 변경"}</button>` : ""}`}</div>`;
  };
  const rows = () => {
    const h = WIDE.iH() - 60 - 12 - 52 - 60 - 222 - 8 - (innerWidth < 1280 ? 100 : 112) - (onL().length > 1 ? 58 : 0);
    return Math.max(1, Math.min(8, Math.floor(h / 76)));
  };
  const nxt = (pr, i, n) => Array.from({ length: n }, (_, j) => i + 1 + j).filter((j) => !pr || j < nW(pr)).map((j) => {
    const k0 = ws(pr, j), s = wS(k0);
    return `<div class="r98">${wL(k0).map((k) => cell(k)).join("")}<button class="e98" data-w="n8wk|${k0}" aria-label="${span(k0, kn(k0, 6))} 보기"><b>${s || ""}</b>${s ? "<small>km</small>" : ""}</button></div>`;
  }).join("");
  const edw = () => {
    const h = H8(R.lve()), q = (s) => h.querySelector(s), w = q(".k5w7"), B = [...h.querySelectorAll(".k52 button")];
    if (w) [...w.children].forEach((b) => {
      b.classList.add("x98t");
    });
    return { k: `<span class="km98">${q(".lvkm h1").innerHTML.replace("<small>", "<small>")}</span>${[...h.querySelectorAll(".lvkm .ib")].map((b) => {
      b.className = "q98r";
      return b.outerHTML;
    }).join("")}`, w: w ? w.outerHTML : "", p: `<div class="u98">${q(".k5pn").innerHTML}</div>${q(".k5rt").outerHTML}`, f: `<div class="f98"><button class="go98" ${a("lvo", 0)}>이 주만</button><button class="go98 gh" ${a("lvo", 1)}>앞으로 계속</button><button class="l98" ${a("back")}>그만두기</button></div>` };
  };
  const FN98 = { "템포": "템포런", "이지": "이지런", "힐": "힐 트레이닝", "페이스": "레이스페이스런" }, full98 = (h) => h.replace(/<small>(템포|이지|힐|페이스)<\/small>/g, (_, n) => `<small class="${n === "페이스" ? "l98n" : ""}">${FN98[n]}</small>`);
  const week = (E) => {
    const pr = PR2();
    let c = cW(pr);
    if (pr && pr.lv && pr.W.length < c + 7) try {
      W9.id = pr.id;
      W9.i = c;
      PG5.LV(pr);
    } catch (e) {
    }
    if (N.wi == null) N.wi = c;
    const i = N.wi = pr ? Math.max(0, Math.min(nW(pr) - 1, N.wi)) : N.wi, k0 = ws(pr, i), d = E && edw(), e2 = N.ed98 && pr && !pr.lv && kn(k0, 6) >= TODAY;
    N.wk = pr ? T9.wkS(pr, Math.min(i, pr.W.length - 1)) : k0;
    return `${pr ? top(pr, i) : `<header class="tp98"><div class="g98t"><div><p>프로그램 없이</p><div class="b98"><h1 class="nm">내 훈련</h1></div></div><button class="go98 s" ${a("new9")}>프로그램 고르기</button></div></header>`}<div class="k98" data-k="k98">${bar(pr, i, d && d.k)}${d ? `<div class="W98 ed">${full98(d.w)}</div>${d.p}${d.f}` : `<div class="W98">${wL(k0).map((k) => day(k, pr)).join("")}<span></span></div>${e2 ? `<div class="y98"><span>뛰는 날</span>${T9.ks7(pr, Math.min(i, pr.W.length - 1)).map((k) => {
      const r = its(k).some((x) => x.src === "p9" && x.k === "run"), dnn = its(k).some((x) => x.done);
      return `<button class="${r ? "on" : ""}" aria-pressed="${r}" ${k < TODAY || dnn ? "disabled" : ""} data-w="n8rs|${k}">${wk1(k)}</button>`;
    }).join("")}<button class="l98" data-w="n8al">앞으로 계속</button><button class="l98" data-w="n8bk">초기화</button></div>` : ""}${nxt(pr, i, rows() - (e2 ? 1 : 0))}`}</div>${d ? "" : `<footer class="m98">${pr ? `${pr.lv ? st9().L.length > 1 ? `<button class="l98" data-w="n8m|all">${ic("flag", 20)}내 프로그램</button>` : "" : `<button class="l98" data-w="n8m|all">${ic("flag", 20)}목표까지</button>`}<button class="l98" ${a("k5rq")}>${ic("moon", 20)}훈련 쉬기</button><button class="l98" ${a("pm9", pr.id)}>${ic("more", 20)}멈추기, 끝내기</button>` : ""}<button class="l98" ${a("new9")}>${ic("plus", 20)}새 프로그램</button></footer>`}`;
  };
  {
    const o = A.k5rs;
    A.k5rs = (...q) => {
      o(...q);
      if (on()) {
        Z.u = null;
        re();
      }
    };
  }
  const P0 = () => {
    const L = st9().L;
    return L.find((p) => p.id === N.pr) || PR2() || L[0] || null;
  }, say = (p) => p.st === "wait" || p.st === "on" && p.start > TODAY ? `${md(pd(p.start))} 시작` : p.st === "on" ? p.lv ? "하는 중" : `${p.W.length}주 중 ${wkN(p) + 1}주차` : p.st === "stop" ? "멈춤" : p.res || "끝냄";
  X.n98q = (id) => {
    N.pr = +id;
    N.dp = 0;
    Z.u = null;
    N.als = 0;
    re();
  };
  const all = () => {
    const p = P0();
    if (!p) return week();
    let D = null;
    try {
      D = T9.gd9(p);
    } catch (e) {
    }
    const c = p.st === "on" ? cW(p) : -1, S_ = D && !p.lv && D.st || [], tm = D && D.time && D.L, lm = (a2, b) => Math.max(...p.W.slice(a2, b + 1).flatMap((w) => w.R.map((x) => x.m)), 0), O = st9().L.filter((q) => q !== p), left = diff(kn(T9.wkS(p, p.W.length - 1), 6));
    return `<header class="tp98"><div class="g98t"><div><p>${say(p)}${p.st === "on" && !p.lv && left > 0 ? `, ${left}일 남음` : ""}</p><div class="b98"><h1 class="nm">${esc(p.name)}</h1></div></div>${tm ? `<div class="a98t"><p>이대로면</p><h1>${clk(Math.round(D.L.at(-1)))}</h1></div>` : ""}</div></header><div class="A98"><section data-k="A98a">${S_.length ? `<ul class="l98l">${S_.map((q, i) => `<li class="${D.now != null && D.now >= q.a && D.now <= q.b ? "on" : ""}"><button data-w="n98j|${q.a}"><span class="f1"><b>${q.n}</b><small>${q.a === q.b ? q.a + 1 : `${q.a + 1}~${q.b + 1}`}주</small></span><em>${tm ? clk(Math.round(D.L[Math.min(q.b + 1, D.L.length - 1)])) : `가장 길게 ${hm9(lm(q.a, q.b))}`}</em></button></li>`).join("")}</ul>` : ""}${p.st === "stop" ? `<button class="go98" ${a("go9", p.id)}>이어 가기</button>` : ""}${O.length ? `<h3>다른 프로그램</h3><ul class="l98l">${O.map((q) => `<li><button data-w="n98q|${q.id}"><span class="f1"><b>${esc(q.name)}</b><small>${say(q)}</small></span>${ic("right", 20)}</button></li>`).join("")}</ul>` : ""}<div class="e2 l"><button class="l98" ${a("pm9", p.id)}>${ic("more", 20)}${p.st === "on" ? "멈추기, 끝내기" : "더 보기"}</button><button class="l98" ${a("new9")}>${ic("plus", 20)}새 프로그램</button></div></section><section class="k98 a98w" data-k="A98b"><div class="C98"><div class="h">${[..."일월화수목금토"].map((d) => `<span>${d}</span>`).join("")}<span></span></div>${Array.from({ length: nW(p) }, (_, i) => {
      const k0 = ws(p, i), q = wS(k0);
      return `<div class="r98 ${i === c ? "nw" : ""}" data-i="${i}">${wL(k0).map((k) => cell(k)).join("")}<button class="e98" data-w="n8wk|${k0}" aria-label="${span(k0, kn(k0, 6))} 보기"><b>${q || ""}</b>${q ? "<small>km</small>" : ""}</button></div>`;
    }).join("")}</div></section></div>`;
  };
  X.n98j = (i) => {
    const e = document.querySelector(`.a98w [data-i="${i}"]`);
    if (e) e.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const day1 = (k) => k === TODAY ? "오늘" : k === kd(1) ? "내일" : dfull(k);
  const dt98 = W90.dt98 = () => {
    const f = F9(Z.u);
    if (!f) return "";
    const [k, , x] = f, pr = pr9(x.pid), L = its(k), past = k < TODAY, can = mv(x, k), run2 = x.k === "run", ms = ((b) => [...new Set((b % 10 ? [b - 10, b, b + 10, b + 20].map((v) => v) : [b - 20, b - 10, b, b + 10, b + 20]).concat(x.m))].filter((m) => m >= (run2 ? 20 : 5) && m <= 300).sort((p, q) => p - q))(x.m), ks = wL(sun(k)), cs = run2 && window.TR5 && x.g ? TR5.cols({ ...x, dd: x.dd }) : "", pc2 = run2 ? pace(x, pr) : "", cl = LY() === "p" || tab === "today" || tab !== "train" || N.m === "month" && LY() === "p";
    let mvs = [];
    if (!run2) try {
      mvs = (x.mv || SET(x.id).mv).slice(0, 6);
    } catch (e) {
    }
    return `<div class="z98"><div class="dh98"><p>${day1(k)}${pr ? `, ${esc(pr.lv ? DN2[pr.p.dist] + " " + clk(pr.p.goal) : pr.name)}` : ""}</p>${cl ? `<button class="n8-i" aria-label="닫기" data-w="n8x">${ic("x", 22)}</button>` : ""}</div>${L.length > 1 ? pl(L.map((y) => [y.u, TS_(y)]), x.u, (u) => `data-w="zsel|${u}"`, "l") : ""}<h1>${T(x)}</h1><div class="b98 m">${tq(x.did || x.m)}<span class="f1"></span>${can ? `${rb("5분 줄이기", "minus", a("min9", x.u, Math.max(run2 ? 20 : 5, x.m - 5)))}${rb("5분 늘리기", "plus", a("min9", x.u, x.m + 5))}` : ""}</div>${run2 ? `<p class="kp98"><b>${kr9(x)}km</b>${pc2 ? `<span>${pc2 === "오르막" ? pc2 : "페이스 " + pc2}</span>` : ""}</p>` : ""}${cs}${mvs.length ? `<div class="mv98">${mvs.map((m) => `<span><i>${R9.man(m, 96)}</i>${MOVES[m].n}</span>`).join("")}</div>` : ""}${x.jm != null ? `<button class="go98" data-w="n8go|jm|${x.jm}">정모 보기</button>` : x.done ? `<p class="ok98">${ic("check", 22)}했어요</p>${pr && pr.lv && "tfrh".includes(x.g) && !x.fe ? pl([[1, "쉬웠음"], [2, "딱 좋음"], [3, "힘들었음"]], 0, (v) => a("lvf", x.u, v)) : ""}` : past ? `<div class="f98"><button class="go98" ${a("dn9", x.u)}>했어요</button><button class="go98 gh" ${a("td9", x.u)}>오늘로</button></div><button class="l98" ${a("x9", x.u)}>삭제</button>` : `${k === TODAY ? `<button class="go98" data-w="${run2 ? "n8ph" : "n8gu|" + x.u}">${ic(run2 ? "phone" : "gym", 20)}${run2 ? "폰에서 시작" : "3D로 보며 하기"}</button>` : !run2 ? `<button class="go98" data-w="n8gu|${x.u}">${ic("gym", 20)}3D로 보기</button>` : ""}${can ? `<h3>시간</h3>${pl(ms.map((m) => [m, m + "분"]), x.m, (m) => a("min9", x.u, m))}<h3>요일</h3>${pl(ks.map((q) => [q, wk1(q), q < TODAY]), k, (q) => run2 ? `data-w="n98m|${x.u}|${q}"` : a("m9", x.u, q), "w")}<div class="e2">${run2 && x.src === "p9" ? `<button class="l98" ${a("k5no", x.u)}>${k === TODAY ? "오늘" : wk1(k) + "요일"} 쉬기</button>` : ""}<button class="l98" ${a("x9", x.u)}>삭제</button></div>` : ""}`}</div>`;
  };
  const CAT = R9.CAT, fit = R9.fit, ORD = () => T9.vd9() ? [..."eltfhrw"] : [...R9.GS], WY = { w: "달리기와 걷기를 반복해요", e: "대화할 수 있는 페이스", l: "편한 페이스로 오래", t: "숨차지만 유지할 수 있는 페이스로", f: "빠르게 달리고 쉬기를 반복", h: "오르막을 힘 있게, 내려오며 쉬기", r: "대회 페이스 그대로" }, vs = (g, m) => CAT.filter((e) => e.g === g && fit(e, m)), rg = (g) => {
    const M = [];
    for (let m = 5; m <= 360; m += 5) if (vs(g, m).length) M.push(m);
    return M;
  }, near = (M, m) => M.reduce((p, v) => Math.abs(v - m) < Math.abs(p - m) ? v : p, M[0]), qx = (v, m) => {
    const e = R9.cat(v), x = R9.px({ v, m });
    return x && { ...x, k: "run", g: e.g, m, id: P9.LID[e.g], n: TERM9(e), u: "lib", key: `q|${v}|${m}` };
  };
  {
    const o = Z.libx;
    Z.libx = (v) => {
      if (v[0] === "q" && v[1] === "|") {
        const [, i, m] = v.split("|");
        return qx(i, +m);
      }
      if (v[0] === "g" && v[1] === "|") {
        const [, i, m] = v.split("|"), q = R9.spx({ e: i, m: +m });
        return q && { k: "str", id: q.x.id, m: q.x.m, g: "s", n: q.n, u: "lib", key: v };
      }
      return o(v);
    };
  }
  const big = (m) => `<div class="b98 m">${tq(m)}<span class="f1"></span>${rb("5분 줄이기", "minus", 'data-w="n98t|-5"', m <= 5)}${rb("5분 늘리기", "plus", 'data-w="n98t|5"')}</div>${pl([20, 30, 45, 60, 90, 120].map((v) => [v, v < 120 ? v + "분" : "2시간"]), m, (v) => `data-w="n98t|${v}|1"`)}`;
  X.n98t = (d, s) => {
    let m = s ? +d : Math.max(5, Math.min(360, (TS.m || 30) + +d));
    const g = N.rg;
    if (g && document.querySelector("#wm .rn98") && !vs(g, m).length) {
      const M = rg(g);
      if (M.length) {
        const b = near(M, m);
        if (b < m) toast(`${TERM9({ g })} 최대 ${hm9(b)}`);
        else toast(`${TERM9({ g })} 최소 ${hm9(b)}`);
        m = b;
      }
    }
    TS.m = m;
    re();
  };
  X.n98g = (g) => {
    N.rg = g;
    N.rv = null;
    let m = TS.m || 30;
    if (!vs(g, m).length) TS.m = near(rg(g), m);
    re();
  };
  X.n98v = (v) => {
    N.rv = v;
    re();
  };
  const ad98 = (k) => {
    const m = TS.m = Math.max(5, TS.m || 30);
    return `<div class="z98"><div class="dh98"><p>${day1(k)}에 추가</p><button class="n8-i" aria-label="그만두기" data-w="n98at|${k}">${ic("x", 22)}</button></div>${big(m)}<ul class="l98l">${ORD().map((g) => {
      const V = vs(g, m), M = V.length ? [] : rg(g);
      return `<li class="${V.length ? "" : "no"}"><button ${V.length ? "" : "disabled"} data-w="n98pt|q|${V.length ? V[0].id : ""}|${m}|${k}"><span class="f1"><b>${TERM9({ g })}</b><small>${WY[g]}</small></span>${V.length ? ic("plus", 20) : `<em>${m < M[0] ? "최소 " + M[0] + "분" : "최대 " + hm9(M.at(-1))}</em>`}</button></li>`;
    }).join("")}<li><button data-w="n98gy|${k}"><span class="f1"><b>헬스</b><small>부위별로 선택</small></span>${ic("right", 20)}</button></li><li><button ${a("r7o", k)}><span class="f1"><b>대회</b><small>앞뒤 주가 가벼워져요</small></span>${ic("right", 20)}</button></li></ul></div>`;
  };
  X.n98pt = (t, v, m, k) => {
    const x = Z.libx([t, v, m].join("|"));
    if (!x) return;
    N.at = null;
    N.dp = 0;
    TS.cd = k;
    Z.put(x, [k], 1);
    const L = its(k), y = L.at(-1);
    if (y && !$("#layer").innerHTML) {
      Z.u = N.lu = y.u;
      N.dp = 1;
      re();
    }
  };
  X.n98gy = (k) => {
    N.at = null;
    X.nav("gym");
    N.gk = k;
    TS.cd = k;
    re();
  };
  const run = () => {
    const m = TS.m = Math.max(5, TS.m || 30), g = N.rg = N.rg && ORD().includes(N.rg) ? N.rg : ORD()[0], V = vs(g, m), v = N.rv && V.some((e2) => e2.id === N.rv) ? N.rv : (V[0] || {}).id, x = v && qx(v, m), e = v && R9.cat(v), my = (S.my9 || []).filter((q) => q.k === "run");
    return `<div class="R98"><section data-k="R98a">${big(m)}<ul class="l98l">${ORD().map((q) => {
      const o = vs(q, m), M = o.length ? [] : rg(q);
      return `<li class="${q === g ? "on" : ""} ${o.length ? "" : "no"}"><button aria-pressed="${q === g}" ${o.length ? `data-drag="lib|q|${o[0].id}|${m}"` : ""} data-w="n98g|${q}"><span class="f1"><b>${TERM9({ g: q })}</b><small>${WY[q]}</small></span>${o.length ? ic("right", 20) : `<em>${m < M[0] ? "최소 " + M[0] + "분" : "최대 " + hm9(M.at(-1))}</em>`}</button></li>`;
    }).join("")}</ul>${my.length ? `<h3>내 훈련</h3><ul class="l98l">${my.map((q) => `<li><button data-drag="lib|m|${q.id}" ${a("vo9", JSON.stringify({ my: q.id }))}><span class="f1"><b>${esc(q.n)}</b></span><em>${q.m}분</em></button></li>`).join("")}</ul>` : ""}</section><section class="x98x" data-k="R98b">${x ? `<h1>${TERM9({ g })}</h1><p class="kp98"><b>${kr9(x)}km</b>${pace(x) && g !== "h" ? `<span>페이스 ${pace(x)}</span>` : ""}</p>${TR5.cols(x) || `<div class="pk5c n1"><span class="h"><b>${m}분</b>${TERM9({ g })}</span></div>`}<ul class="l98l v">${V.map((q) => `<li class="${q.id === v ? "on" : ""}"><button aria-pressed="${q.id === v}" data-drag="lib|q|${q.id}|${m}" data-w="n98v|${q.id}"><span class="f1"><b>${q.n}</b><small>${q.h}</small></span></button></li>`).join("")}</ul>` : ""}</section></div>`;
  };
  const cal = (n, f) => {
    const s = sun(TODAY);
    return `<div class="C98 s"><div class="h">${[..."일월화수목금토"].map((d) => `<span>${d}</span>`).join("")}</div>${Array.from({ length: n }, (_, w) => `<div class="r98">${wL(kn(s, 7 * w)).map((k) => cell(k).replace(/data-w="[^"]*"/, k < TODAY ? "disabled" : f(k))).join("")}</div>`).join("")}</div>`;
  };
  const runD = () => {
    const g = N.rg, V = vs(g, TS.m), v = N.rv && V.some((e) => e.id === N.rv) ? N.rv : (V[0] || {}).id;
    return v ? `<div class="z98"><div class="dh98"><p>날짜 선택</p>${LY() === "p" ? `<button class="n8-i" aria-label="닫기" data-w="n8x">${ic("x", 22)}</button>` : ""}</div>${cal(5, (k) => `data-w="n98pr|${v}|${TS.m}|${k}"`)}${((k) => `<button class="go98 ad7" data-w="n98pr|${v}|${TS.m}|${k}">${day1(k)} 추가</button>`)([0, 1, 2, 3, 4, 5, 6].map((i) => kd(i)).find((k) => !its(k).some((x) => x.k === "run")) || TODAY)}</div>` : "";
  };
  X.n98pr = (v, m, k) => {
    const x = qx(v, +m);
    N.dp = LY() === "p" ? 0 : 1;
    Z.put(x, [k], 1);
    if (!$("#layer").innerHTML) re();
  };
  const mon = () => {
    const f = pd(TS.cm || (TS.cd || TODAY).slice(0, 8) + "01"), s = sun(iso(f)), n = Math.ceil((f.getDay() + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7), m = f.getMonth(), nm = innerWidth >= 1100 && WIDE.iH() >= 760;
    let t = 0;
    for (let d = new Date(f); d.getMonth() === m; d.setDate(d.getDate() + 1)) {
      const k = iso(d);
      t += its(k).filter((x) => x.k === "run" && (k >= TODAY || x.done)).reduce((q, x) => q + km(x), 0);
    }
    return `<div class="wb98 mo"><h1>${m + 1}월</h1><button class="n8-i" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 22)}</button><button class="l98" data-w="n8td8">오늘</button><button class="n8-i" aria-label="다음 달" ${a("cmv", 1)}>${ic("right", 22)}</button><span class="f1"></span><b class="s98k">${PG5.r1(t)}<small>km</small></b></div><div class="C98"><div class="h">${[..."일월화수목금토"].map((d) => `<span>${d}</span>`).join("")}<span></span></div>${Array.from({ length: n }, (_, w) => {
      const k0 = kn(s, 7 * w), q = wS(k0);
      return `<div class="r98 ${nm ? "nm" : ""}">${wL(k0).map((k) => cell(k, pd(k).getMonth() !== m, nm)).join("")}<button class="e98" data-w="n8wk|${k0}" aria-label="${span(k0, kn(k0, 6))} 보기"><b>${q || ""}</b>${q ? "<small>km</small>" : ""}</button></div>`;
    }).join("")}</div>`;
  };
  const dayD = () => {
    const k = TS.cd || TODAY, past = k < TODAY;
    return `<div class="z98"><div class="dh98"><p>${day1(k)}</p>${LY() === "p" ? `<button class="n8-i" aria-label="닫기" data-w="n8x">${ic("x", 22)}</button>` : ""}</div><h1>휴식</h1>${past ? `<button class="go98 gh" ${a("pd9", k)}>달린 것 적기</button>` : `<button class="go98" data-w="n98at|${k}">${ic("plus", 20)}훈련 추가</button>`}</div>`;
  };
  const oT = WM.train, oN = WM.new9;
  const trn = (E) => {
    const m = N.m, p = LY() === "p";
    if (m === "all") return sk(dist(), fr({ c: "pl al98", s: all(), d: Z.u ? dt98() : "", h: null }));
    if (m === "run") return sk(dist(), fr({ c: "pl rn98", s: run(), d: runD(), h: p ? ["날짜 선택", "cal", 'data-w="n98dp"'] : null }));
    if (!E && !p && !Z.u && !N.at && m === "week") {
      const L = wL(N.wi == null ? ws(PR2(), cW(PR2())) : ws(PR2(), N.wi)).flatMap((k) => its(k).map((x) => [k, x])), q = L.find(([k, x]) => !x.done && k >= TODAY) || L.at(-1);
      if (q) Z.u = N.lu = q[1].u;
    }
    if (m === "month" && !p && !N.at && !(Z.u && F9(Z.u))) {
      const x = its(TS.cd || TODAY).find((x2) => !x2.done) || its(TS.cd || TODAY)[0];
      if (x) Z.u = N.lu = x.u;
    }
    const d = E ? "" : N.at ? ad98(N.at) : Z.u ? dt98() : m === "month" ? dayD() : N.wi != null ? ad98(TS.cd >= TODAY ? TS.cd : TODAY) : "";
    return sk(dist(), fr({ c: "pl wk98 " + (E ? "ee98" : ""), s: m === "month" ? mon() : week(E), d }));
  };
  X.n98dp = () => {
    N.dp = 1;
    re();
  };
  WM.train = (p) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    if (TS.t !== "p8") {
      const t = TS.t;
      TS.t = "p8";
      if (t === "str") {
        setTimeout(() => X.nav("gym"));
        return "";
      }
      N.m = { run: "run", cal: "month", prog: "week" }[t] || N.m;
      if (t === "prog") N.wi = null;
    }
    if (!["week", "run", "month", "all"].includes(N.m)) N.m = "week";
    rec();
    if (isN() && !N.sk) return WM.new9({ root: 1 });
    if (!TS.cd) TS.cd = TODAY;
    {
      let f = Z.u && F9(Z.u);
      if (Z.u && !f && N.zk && N.zk[0] === Z.u) {
        const L = its(N.zk[1]);
        if (L.length === N.zk[3]) {
          Z.u = L[N.zk[2]].u;
          f = F9(Z.u);
        }
      }
      if (Z.u && !f) Z.u = null;
      if (f) {
        const L = its(f[0]);
        N.zk = [Z.u, f[0], Math.max(0, L.findIndex((y) => y.u === Z.u)), L.length];
      }
      if (f && Z.u !== N.lu) {
        N.lu = Z.u;
        TS.cd = f[0];
        const P = PR2();
        if (N.m === "week") N.wi = P ? wix(P, f[0]) : Math.round((pd(sun(f[0])) - pd(sun(TODAY))) / 6048e5);
      }
    }
    return trn();
  };
  const wk_ = (q) => q.lt ? "l" : q.sn ? "n" : q.mm ? "r" : q.pp >= 40 ? "c" : "s", hrs = () => {
    const n = innerWidth >= 1500 ? 12 : innerWidth >= 1100 ? 10 : 8;
    return `<ul class="wx98">${W.filter((q) => q.h >= SK.n0).slice(0, n).map((q, i) => `<li><i>${i ? hh(q.H) : "지금"}</i><svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-label="${D1N[wk_(q)]}">${d1i(wk_(q))}</svg><b>${q.t}°</b><small>${q.sn ? q.sn + "cm" : q.mm ? q.mm + "mm" : ""}</small></li>`).join("")}</ul>`;
  };
  ctl.today = () => "";
  X.n98h = (d) => {
    N.hw = Math.max(-4, Math.min(8, (N.hw || 0) + +d));
    re();
  };
  const hero = () => {
    const nw = isN(), q = W90.askQ && W90.askQ();
    if (nw) return `<p>오늘</p><h1 class="h9b">내 기록 선택</h1><div class="r"><button class="go98 gh" data-w="nw98|nv">입문</button><button class="go98 gh" data-w="nw98|10.3600">10K 60분</button><button class="go98 gh" data-w="nw98|x">직접 입력</button></div>`;
    const L = its(TODAY), x = L.find((y) => !y.done && y.k === "run" && y.jm == null) || L.find((y) => !y.done), as = q ? `<button class="go98 gh" data-w="n8ask">${dl(q.L[0][0])} 훈련, 했나요?</button>` : "";
    if (x) {
      const w = W90.wsay(x, TODAY), pr = pr9(x.pid), pc2 = pace(x, pr);
      return `<p>오늘</p><h1 class="h9b">${T(x)}</h1><p class="kp98"><b>${x.m}분</b>${x.k === "run" && !nvx(x) ? `<b>${kr9(x)}km</b>` : ""}${pc2 ? `<span>${pc2 === "오르막" ? pc2 : "페이스 " + pc2}</span>` : ""}${w ? `<span class="${w.bad ? "bad98" : ""}">${w.t}</span>` : ""}</p><div class="r"><button class="go98" data-w="${x.k === "run" ? "n8ph" : "n8gu|" + x.u}">${ic(x.k === "run" ? "phone" : "gym", 20)}${x.k === "run" ? "폰에서 시작" : "3D로 보며 하기"}</button><button class="go98 gh" data-w="zsel|${x.u}">자세히</button>${as}</div>`;
    }
    let n = null;
    for (let i = 1; i < 22 && !n; i++) n = its(kn(TODAY, i)).filter((y) => !y.done).map((y) => [kn(TODAY, i), y])[0];
    const dn2 = L.filter((y) => y.done);
    return `<p>${dn2.length ? "오늘 끝" : "오늘"}</p><h1 class="h9b">${dn2.length ? `${sum(dn2) || dn2.reduce((s, y) => s + (y.did || y.m), 0)}<small>${sum(dn2) ? "km" : "분"}</small>` : "휴식일"}</h1><p class="kp98">${n ? `<span>다음은 ${dl(n[0])} ${T(n[1])} ${n[1].m}분</span>` : ""}</p><div class="r">${n ? `<button class="go98 gh" data-w="zsel|${n[1].u}">자세히</button>` : `<button class="go98" data-w="nav|train">훈련 추가</button>`}${as}</div>`;
  };
  const oC = () => {
    const h = H8("<div>" + W90.cells() + "</div>");
    return [".c8.b", ".c8.c", ".c8.d"].map((q) => {
      const e = h.querySelector(q);
      return e ? e.outerHTML : "";
    }).join("");
  };
  WM.today = () => {
    W90.trk();
    Z.u = null;
    N.at = null;
    if (!N.ask && !N.ph) N.dp = 0;
    const pr = PR2(), r = race8(), k0 = kn(sun(TODAY), 7 * (N.hw || 0)), t = N.hw ? N.hw === 1 ? "다음 주" : N.hw === -1 ? "지난주" : span(k0, kn(k0, 6)) : "이번 주";
    return sk(dist(), fr({ c: "hm98", s: `<div class="H9"><header class="ho98"><div class="hl98">${hero()}</div>${r ? `<button class="hr98" data-w="n8go|race|${RACES.indexOf(r)}"><p>${esc(r.n)}</p><h2>${diff(r.d) ? md(pd(r.d)) : "오늘"}</h2></button>` : ""}</header>${hrs()}<div class="wb98"><button class="n8-i" aria-label="지난주" ${(N.hw || 0) > -4 ? "" : "disabled"} data-w="n98h|-1">${ic("back", 22)}</button><h2>${t}</h2><button class="n8-i" aria-label="다음 주" ${(N.hw || 0) < 8 ? "" : "disabled"} data-w="n98h|1">${ic("right", 22)}</button><span class="f1"></span>${k0 > TODAY && !wL(k0).some((q) => its(q).length) ? `<button class="l98" data-w="wk98|${k0}">${ic("plus", 20)}주간 훈련 추가</button>` : `<b class="s98k">${wT(k0)}</b>`}<button class="l98" data-w="nav|train">${pr && pr.lv ? WK7.gn(pr.p).replace(/(\d+):(\d\d):00$/, (q, h, m) => +h * 60 + +m + "분").replace(/(\d+):00$/, (q, m) => /K 1$/.test("K " + m) && pr.p.goal >= 3600 ? pr.p.goal / 60 + "분" : m + "분") : "내 계획"}${ic("right", 20)}</button></div><div class="W98">${wL(k0).map((k) => day(k, pr)).join("")}<span></span></div><div class="h8c">${oC()}</div></div>`, d: N.ask ? W90.askP() : "", h: null }), "H98 " + (N.ask ? "ak98" : ""));
  };
  WN.today = () => {
  };
  WM.lve = () => {
    if (!stack.some((x) => x.n === "lve")) return trn();
    N.m = "week";
    return trn(1);
  };
  const toP = () => {
    N.m = "week";
    N.dw = 0;
    N.ask = 0;
    N.ph = 0;
    X.nav("train");
  };
  {
    const o = X.zsel;
    X.zsel = (u) => {
      pop();
      N.at = null;
      if (on() && tab === "today") {
        const f = F9(u);
        if (!f) return;
        const P = f[2].pid && pr9(f[2].pid);
        if (P) N.pid = P.id;
        {
          const L = its(f[0]);
          N.zk = [u, f[0], Math.max(0, L.findIndex((y) => y.u === u)), L.length];
        }
        Z.u = u;
        N.lu = null;
        toP();
        Z.u = u;
        N.lu = null;
        N.dp = 1;
        return re();
      }
      o(u);
    };
  }
  {
    const o = X.n98at;
    X.n98at = (k) => {
      if (tab === "today") {
        const p = PR2();
        toP();
        N.wi = p ? wix(p, k) : Math.round((pd(sun(k)) - pd(sun(TODAY))) / 6048e5);
        N.at = null;
      }
      o(k);
    };
  }
  WN.train = WN.lve = (w) => {
    const f = w.querySelector(".a98w");
    if (!f) {
      N.als = 0;
      return;
    }
    if (!N.als) {
      N.als = 1;
      const x = f.querySelector(".nw");
      if (x) f.scrollTop = Math.max(0, x.offsetTop - f.offsetTop - 108);
    }
  };
  const PS = [[5, "pk5", 0.496, 0.393, 0.15, 0.8, 0.42], [10, "pk10", 0.499, 0.331, 0.4, 0.62, 0.5], [21, "pk21", 0.507, 0.283, 0.63, 0.4, 0.62], [42, "mt_near", 0.68, 0.22, 0.85, 0.13, 0.98]], AIM = { go: "입문", fin: "완주", time: "기록 단축", race: "대회" }, SAY = { go: "30분을 쉬지 않고", fin: "걷지 않고 끝까지", time: "지금보다 빠르게", race: "대회 날에 맞춰" }, isL = (p) => p && p.aim === "time" && !p.race;
  const goal = () => {
    const p = K9.M.p, L = p.dist === 5 ? ["go", "fin", "time", "race"] : ["fin", "time", "race"];
    if (!L.includes(p.aim)) A.aim9(L[0]);
    return `<div class="p98 G98"><div class="s98" aria-hidden="true"><i class="k5st"></i><i class="k5su"></i>${PS.map(([d, g, sx, sy, x, y, z]) => `<img class="k ${p.dist === d ? "on" : ""}" src="img/${g}.webp" alt="" draggable="false" style="--x:${x};--y:${y};--z:${z};--sx:${sx};--sy:${sy}">`).join("")}<i class="g98"></i></div>${PS.map(([d, , , , x, y]) => `<button class="pn98 ${p.dist === d ? "on" : ""}" style="--x:${x};--y:${y}" aria-label="${DN2[d]}" aria-pressed="${p.dist === d}" ${a("k5d", d)}><b>${DN2[d]}</b><i></i></button>`).join("")}<div class="gt98"><h1>${DN2[p.dist]}</h1><p>${SAY[p.aim]}</p></div><div class="gb98">${pl(L.map((k) => [k, AIM[k]]), p.aim, (k) => a("k5a", k))}<button class="go98" data-w="n98s">${p.aim === "race" ? "대회 선택" : "시작하기"}</button><button class="l98" ${a("my9")}>직접 짜기</button></div></div>`;
  };
  X.n98s = () => {
    N.nw = 1;
    N.nst = 0;
    N.nq = null;
    re();
  };
  const nor = () => {
    const p = K9.M.p;
    if (p && p.race) {
      p.race = null;
      p.aim = "race";
      p.weeks = 0;
    }
  };
  X.n98b = () => {
    nor();
    N.nw = 0;
    N.dp = 0;
    re();
  };
  const pick = (h, s) => {
    const e = h.querySelector(s);
    return e ? e.outerHTML : "";
  };
  const time = () => {
    const p = K9.M.p, h1 = H8(PG5.step(1, p)), h2 = H8(PG5.step(2, p)), h3 = H8(PG5.step(3, p));
    h2.querySelectorAll("#lvk").forEach((e) => e.id = "lvk2");
    h2.querySelectorAll("input").forEach((e) => e.dataset.o = "lvk2");
    [h1, h2, h3].forEach((h) => h.querySelectorAll(".lvkm .ib,.k5sl .ib").forEach((b) => b.className = "q98r"));
    return `<div class="p98 N98">${sc(p.dist)}<div class="n8"><div class="nh98"><button class="l98" data-w="n98b">${ic("back", 22)}${DN2[p.dist]} 기록 단축</button><span class="f1"></span></div><div class="n3" data-k="n3"><section data-q98="1">${pick(h1, ".k5h")}${pick(h1, ".k5q")}${pick(h1, ".k5pc")}</section><section data-q98="2">${pick(h2, ".k5h")}${pick(h2, ".k5q")}</section><section data-q98="3">${pick(h3, ".k5h")}${pick(h3, ".k5q")}${pick(h3, ".k5go").replace("k5go", "go98")}</section></div></div></div>`;
  };
  const W7D = [6, 0, 1, 2, 3, 4, 5], RGK = { 5: [960, 3e3, 10], 10: [1980, 5400, 15], 21: [4320, 11400, 30], 42: [9e3, 21600, 60] };
  X.n98n = (v) => {
    K9.now(+v);
    const e = document.querySelector("#n98v");
    if (e) e.textContent = clk(+v);
  };
  X.n98l = (d) => {
    const p = K9.M.p;
    p.long = [+d];
    p.lu = 1;
    K9.end();
  };
  X.n98r = () => {
    const p = K9.M.p;
    p.race = null;
    p.weeks = 0;
    K9.end();
  };
  const oth = () => {
    const M = K9.M, H = W90.steps(), v = W90.pvw(), { p, rp, z, W: W2, s } = v, nov = P9.novice(rp), go2 = p.aim === "go", rec2 = p.now && p.kn && !go2, rc = p.aim === "race", o = T9.on9();
    const A_ = rc ? (() => {
      const L = [...H[0].querySelectorAll(".rl9>button")].map((b) => `<li class="${b.classList.contains("on") ? "on" : ""}"><button ${b.dataset.a ? `data-a='${b.dataset.a.replace(/'/g, "&#39;")}'` : "disabled"} aria-pressed="${b.classList.contains("on")}"><span class="f1"><b>${b.querySelector("b").innerHTML}</b><small>${b.querySelector("small").textContent.replace(/\s+/g, " ").replace(/(, )[가-힣]{2} (?=[가-힣]+[구군시] )/, "$1")}</small></span></button></li>`).join(""), C = [...H[0].querySelectorAll(".c90")].map((c) => `<div class="v98">${[...c.children].map((b) => `<button class="${b.classList.contains("on") ? "on" : ""}" data-a='${b.dataset.a.replace("rgn90|rgs90|", "rgn90|").replace(/'/g, "&#39;")}'>${b.textContent.trim()}</button>`).join("")}</div>`).join("");
      return `<section data-k="O98a">${C}<ul class="l98l rl98">${L || "<li><p>이 지역에는 아직 없어요</p></li>"}</ul></section>`;
    })() : "";
    if (rc && !p.race) return `<div class="p98 N98 O98">${sc(p.dist)}<div class="n8"><div class="nh98"><button class="l98" data-w="n98b">${ic("back", 22)}대회 선택</button></div><div class="n3 r1" data-k="n3">${A_}</div></div></div>`;
    const [lo, hi, stp] = RGK[p.rd || p.dist], now = rec2 ? `<p>지금 기록</p><h1 id="n98v">${clk(p.rn)}</h1><div class="k5sl">${rb("빠르게", "minus", a("nws9", -stp))}<input type="range" min="${lo}" max="${hi}" step="${stp}" value="${p.rn}" aria-label="지금 기록" oninput="WIDE.X.n98n(this.value)" onchange="K9.end()">${rb("느리게", "plus", a("nws9", stp))}</div>${pl([5, 10, 21, 42].map((d) => [d, DN2[d]]), p.rd, (d) => a("rd9", d))}<button class="l98" ${a("unk9")}>기록 없어요</button>` : `<p>안 쉬고 뛰는 시간</p><h1>${p.can > 1 ? `${p.can}<small>분</small>` : "처음"}</h1>${pl([[1, "처음"], [10, "10분"], [20, "20분"], [30, "30분"], [60, "60분"]], p.can, (k) => a("can9", k))}${go2 ? "" : `<button class="l98" ${a("unk9")}>기록 있어요</button>`}`, wk = nov ? "" : `<h3>요즘 한 주 km</h3>${pl([[0, "안 뜀"], [10, "10"], [20, "20"], [30, "30"], [50, "50"], [70, "70+"]], p.wk, (k) => a("wk99", k))}`, when = `<h3 class="t">뛰는 날</h3><div class="q98d">${W7D.map((d) => {
      const t = p.days.includes(d);
      return `<button class="${t ? "on" : ""}" aria-pressed="${t}" ${a("kd9", d)}>${WK[d]}</button>`;
    }).join("")}</div>${nov ? "" : `<h3>롱런</h3><div class="v98 w">${W7D.map((d) => `<button class="${p.long[0] === d ? "on" : ""}" aria-pressed="${p.long[0] === d}" ${p.days.includes(d) ? "" : "disabled"} data-w="n98l|${d}">${WK[d]}</button>`).join("")}</div>`}${rc ? "" : `<h3>기간</h3>${pl(P9.wksOf(rp).map((w) => [w, w + "주"]), p.weeks, (w) => a("w9", w))}`}`, bo = o ? [...H8(K9.h.both(p, nov)).querySelectorAll(".bt9")].map((b) => `<li class="${b.classList.contains("on") ? "on" : ""}"><button aria-pressed="${b.classList.contains("on")}" data-a='${b.dataset.a}'><span class="f1"><b>${b.querySelector("b").textContent}</b>${[...b.querySelectorAll("small")].map((x) => `<small>${x.textContent}</small>`).join("")}</span>${b.classList.contains("on") ? ic("check", 22) : ""}</button></li>`).join("") : "", st3 = o ? `<h3>하던 프로그램</h3><ul class="l98l b">${bo}</ul>` : rc ? "" : `<h3>시작</h3>${pl([[0, "다음 주"], [1, "오늘"]], p.st, (k) => a("ks9", k))}`;
    const end = p.race ? p.race.d : kn(s, -dw(s) + W2.length * 7 - 1), n = W2.length ? Math.round((pd(sun(end)) - pd(sun(s))) / 6048e5) + 1 : 0, G = K9.isT(rp), ok = p.aim && !z.no && p.days.length > 1 && W2.length, gs = { 5: 10, 10: 15, 21: 30, 42: 60 }[p.dist], nx = (k) => (v.d[k] || []).filter((x) => x.nw && x.k === "run");
    const D = `<section data-k="O98d"><div class="o98h"><div><p>${md(pd(s))} ~ ${md(pd(end))}</p><h1>${W2.length || ""}<small>주</small></h1></div>${G ? `<div><p>목표 기록</p><div class="b98 g">${`<b>${clk(p.goal)}</b>`}${rb("느리게", "minus", a("gls9", gs))}${rb("빠르게", "plus", a("gls9", -gs))}</div></div>` : ""}</div>${z.no ? `<p class="no98">${z.no}</p>` : `<div class="C98 s wv98"><div class="h">${[..."일월화수목금토"].map((d) => `<span>${d}</span>`).join("")}<span></span></div>${Array.from({ length: n }, (_, i) => {
      const k0 = kn(sun(s), 7 * i), t = Math.round(wL(k0).flatMap(nx).reduce((q, x) => q + km(x), 0));
      return `<div class="r98">${wL(k0).map((k) => {
        const x = nx(k)[0];
        return `<span class="c98 ${k < s || k > end ? "ot" : ""}"><span class="${x ? "c-" + c5(x) : "z"}" ${x ? `aria-label="${lb(x, k)}"` : ""}><i>${dn(k)}</i><span class="o98">${x ? Math.round(km(x)) : ""}</span></span></span>`;
      }).join("")}<span class="e98"><b>${t || ""}</b>${t ? "<small>km</small>" : ""}</span></div>`;
    }).join("")}</div>`}</section>`;
    const di = rc && (p.race.L || []).length > 1 ? `<h3 class="t">거리</h3>${pl(p.race.L.map((d) => [d, DN2[d]]), p.dist, (d) => a("dist9", d))}` : "";
    return `<div class="p98 N98 O98">${sc(p.dist)}<div class="n8"><div class="nh98"><button class="l98" data-w="n98b">${ic("back", 22)}${rc ? esc(p.race.n) : go2 ? "입문" : DN2[p.dist] + " 완주"}</button><span class="f1"></span><button class="go98 nx" ${ok ? "" : "disabled"} ${a("mk99")}>시작하기</button></div><div class="n3 ${rc ? "r3" : ""}" data-k="n3">${rc ? `${A_}<section data-k="O98b">${di}${now}${wk}${when}${st3}</section>` : `<section data-k="O98b">${now}${wk}</section><section data-k="O98c">${when}${st3}</section>`}${D}</div></div></div>`;
  };
  WM.new9 = (pp) => {
    const M = K9.M;
    if (!M.p) K9.fresh();
    const p = M.p;
    if (!p.aim) {
      p.dist = 10;
      p.aim = p.now ? "time" : "fin";
    }
    if (p.race) N.nw = 1;
    if (!N.nw) return goal();
    if (isL(p)) return time();
    return oth();
  };
  WN.new9 = () => {
  };
  {
    const o = A.new9;
    A.new9 = (...q) => {
      if (on()) {
        nor();
        N.nw = 0;
      }
      return o(...q);
    };
  }
  {
    const o = A.lvs;
    A.lvs = (...q) => {
      if (on()) {
        tab = "train";
        stack = [{ n: "train", p: {} }];
        N.wi = null;
        Z.u = null;
        N.nw = 0;
        N.dp = 0;
        N.at = null;
      }
      o(...q);
      if (on()) {
        N.pid = (st9().L[0] || {}).id;
        re();
      }
    };
  }
  {
    const o = A.mk99;
    A.mk99 = (...q) => {
      if (on()) {
        N.wi = null;
        N.nw = 0;
        Z.u = null;
      }
      const r = o(...q);
      if (on()) {
        N.pid = (onL()[0] || {}).id;
        const n = st9().L[0];
        if (n && n.st === "on") N.pid = n.id;
        N.pr = null;
        N.m = "week";
        N.wi = null;
        re();
      }
      return r;
    };
  }
  {
    const o = WM.gym;
    WM.gym = WM.sn9 = (...q) => sk(dist(), o(...q), "Y98");
  }
  ["pointerdown", "pointerup", "click", "input", "change"].forEach((t) => document.addEventListener(t, (e) => {
    if (!on()) return;
    const q = e.target.closest && e.target.closest("[data-q98]");
    if (!q) return;
    K9.M.q = +q.dataset.q98;
    clearTimeout(N.q0);
    N.q0 = setTimeout(() => {
      K9.M.q = 0;
    }, 0);
    if (t === "input" && e.target.type === "range") requestAnimationFrame(() => {
      if (q.dataset.q98 === "2") {
        const v = q.querySelector("#lvk2");
        if (v) v.textContent = e.target.value;
        const o = document.querySelector('[data-q98="3"] #lvk');
        if (o) {
          const h = H8(PG5.step(3, K9.M.p)), s = document.querySelector('[data-q98="3"]');
          [".k5h", ".k5q"].forEach((c) => {
            const n = h.querySelector(c), m = s.querySelector(c);
            if (n && m) {
              n.querySelectorAll(".lvkm .ib").forEach((b) => b.className = "q98r");
              m.replaceWith(n);
            }
          });
        }
      }
    });
  }, true));
  window.W7ON = 1;
  let FD7 = null;
  const tp7 = (h) => {
    const t = document.createElement("template");
    t.innerHTML = h || "";
    return t.content;
  }, pg7 = (t) => {
    const o = TS.t;
    TS.t = t;
    try {
      return tp7(R.train());
    } finally {
      TS.t = o;
    }
  }, on7 = () => T9.on9() || T9.st9().L.find((x) => x.df && x.st === "on"), wi7 = (k) => {
    const p = on7();
    return p ? Math.round((pd(sun(k)) - pd(T9.w0(p))) / 6048e5) : -1;
  }, sun7 = (i) => kn(T9.w0(on7()), 7 * i), dg7 = (k) => {
    const x = its(k).find((y) => y.k === "run" && mv(y, k));
    return x ? `data-drag="u|${x.u}"` : "";
  };
  const cut7 = (f, s) => f.querySelectorAll(s).forEach((e) => e.remove()), out7 = (e) => e ? e.outerHTML : "";
  const dn7 = (e, K, past) => {
    const p = on7();
    if (!e || !p || p.p.nv || !WK7.dn1) return;
    const v = K.reduce((t, k) => t + Math.round(WK7.dn1(k)), 0), b = e.querySelector("b.d") || (past ? e.querySelector(".m7b b") : null);
    if (b && v) {
      b.textContent = v;
      e.classList.remove("l7");
    }
  };
  let ho7w = 0;
  {
    const o = A.ho8w;
    if (o) A.ho8w = (n) => {
      ho7w = Math.max(-8, Math.min(8, ho7w + +n));
      o(n);
    };
  }
  const mon7 = () => {
    const f = pg7("cal"), g = f.querySelector(".c5g");
    if (!g) return "";
    const pr = on7(), i = T9.W9.i ?? 0, s0 = pr ? sun7(i) : "", B = [...g.querySelectorAll("button[data-k]")], S7 = [...g.querySelectorAll("em,.m7w")].map((e) => e.closest(".m7w") || e.querySelector(".m7w") || e).filter((e, q, A2) => A2.indexOf(e) === q), m = (TS.cm || TS.cd || TODAY).slice(0, 7), now = TODAY.slice(0, 7), rows2 = [], hs = !pr && !!f.querySelector(".gh5m") && B.some((b) => its(b.dataset.k).some((x) => x.k === "str")), hk = kn(sun(TODAY), 7 * ho7w);
    for (let q = 0; q < B.length; q += 7) {
      const ks = B.slice(q, q + 7), k0 = ks[0].dataset.k, e = S7[q / 7], emp = pr && kn(k0, 6) >= TODAY && !WK7.pl(pr, wi7(k0)), ps = pr && kn(k0, 6) < T9.w0(pr);
      if (e) e.className = "s7" + (emp ? " em" : "");
      if (e && emp) {
        const rk = ks.reduce((q2, b) => q2 + (PG5.rkm ? Math.round(PG5.rkm(b.dataset.k)) : 0), 0);
        if (rk) (e.tagName === "BUTTON" ? e : e.querySelector("button") || e).innerHTML = rk;
      }
      if (e && !hs && /<u>\/\s*\d/.test(e.innerHTML)) {
        const v = ks.filter((b) => b.dataset.k.slice(0, 7) === m).reduce((q2, b) => q2 + (Plan.d[b.dataset.k] || []).filter((x2) => x2.k === "run" && !x2.sk && (x2.done || b.dataset.k >= TODAY)).reduce((y, x2) => y + PG5.r1(PG5.kv(x2)), 0) + (b.dataset.k >= TODAY && PG5.rkm ? Math.round(PG5.rkm(b.dataset.k)) : 0), 0), x = e.tagName === "BUTTON" ? e : e.querySelector("button") || e;
        x.innerHTML = x.innerHTML.replace(/^\s*[\d.]+/, PG5.r1(v));
      }
      const hn = hs ? ks.reduce((q2, b) => q2 + its(b.dataset.k).filter((x) => !x.sk).length, 0) : 0;
      rows2.push(`<div class="r7 ${k0 === s0 || hs && k0 === hk ? "sel" : ""} ${emp ? "emp" : ""}">${ks.map((b) => {
        const k = b.dataset.k, L = its(k), x = L.find((y) => y.k === "run" && T9.hot(y)) || L.find((y) => y.k === "run") || L[0], v = b.querySelector("b"), rc = b.dataset.rc;
        return `<div class="c7 ${k === TODAY ? "td" : ""} ${k < TODAY ? "pa" : ""} ${k.slice(0, 7) !== m ? "ot" : ""} ${TS.cd === k ? "cd" : ""}" data-day="${k}"><button class="${x ? st(x, k) : rc ? "rc" : "z"}" ${dg7(k)} data-w="d7|${k}" ${ps ? "disabled" : ""} aria-pressed="${TS.cd === k}" aria-label="${b.getAttribute("aria-label")}"><i>${dn(k)}</i><span class="o98">${v && v.innerHTML || (x && x.k === "str" ? ic("gym", 18) : "")}</span><strong>${rc ? "대회" : x ? nm7(x) : ""}</strong></button></div>`;
      }).join("")}${e ? e.tagName === "BUTTON" || e.querySelector("button") ? e.outerHTML : `<span class="s7">${hs ? hn || "" : e.innerHTML}</span>` : `<span class="s7">${hn || ""}</span>`}</div>`);
    }
    const t = f.querySelector(".gh5m");
    dn7(t, Object.keys(Plan.d).filter((k) => k.slice(0, 7) === m), m < now);
    const fl = f.querySelector('[data-a="m7e"]'), cd = TS.cd || TODAY;
    return `<section class="M7" data-k="M7"><div class="t7"><button class="n8-i" aria-label="지난달" ${a("cmv", -1)}>${ic("back", 22)}</button><h2>${+m.slice(5)}월</h2><button class="n8-i nx" aria-label="다음 달" ${a("cmv", 1)}>${ic("right", 22)}</button>${m !== now ? `<button class="l98" data-w="d7|${TODAY}">오늘</button>` : ""}</div>${out7(t)}${out7(f.querySelector(".lvtp"))}<div class="g7"><div class="r7 hd">${["일", "월", "화", "수", "목", "금", "토"].map((d) => `<span>${d}</span>`).join("")}<span></span></div>${rows2.join("")}</div><footer class="f7"><b>${dfull(cd)}</b><button class="l98" ${cd < TODAY ? 'style="visibility:hidden" tabindex="-1" aria-hidden="true"' : ""} data-w="n98at|${cd}">${ic("plus", 20)}추가</button><span class="f1"></span>${fl && !(pr && pr.df) ? `<button class="l98" ${a("m7e")}>빈 주 자동 채우기</button>` : ""}</footer></section>`;
  };
  const nm7 = (x) => {
    const w = cw7();
    return [...T(x)].length * (innerWidth >= 1680 && WIDE.iH() >= 950 ? S.fs === "big" ? 18 : 16 : S.fs === "big" ? 15.6 : 14) < w - 3 ? T(x) : TS_(x);
  }, cw7 = () => {
    const w = innerWidth - (LY() === "p" ? 76 : 88), r = LY() === "p" ? 0 : innerWidth >= 1680 ? 560 : innerWidth >= 1400 ? 460 : 400;
    return (w - r - (LY() === "p" ? 48 : 72) - 64) / 7;
  };
  const wk7 = (n) => {
    if (0) {
      const d = tp7(fr({ c: "x", s: "", d: "", h: null })).querySelector(".n8-ds");
      if (d) return `<section class="W7r ph7" data-k="W7r">${d.innerHTML}</section>`;
    }
    if (N.rc7 != null && RACES[N.rc7]) {
      const i = N.rc7, x = RACES[i], k = PG5.rkm ? Math.round(PG5.rkm(x.d)) : 0;
      return `<section class="W7r rc7" data-k="W7r"><div class="w7t"><button class="ib" aria-label="뒤로" data-w="rc70">${ic("back", 22)}</button><b>대회</b></div><h1>${esc(x.n)}</h1><p>${dfull(x.d)}${x.t ? " " + x.t : ""}</p><p>${esc([x.s, x.c, x.v].filter(Boolean).join(" "))}</p>${k ? `<div class="km7">${k}<small>km</small></div>` : ""}<div class="x7"><button class="go98 gh" data-w="n8go|race|${i}">대회 자세히</button>${S.races.includes(x.n) ? `<button class="l98" data-w="rc7x|${i}">계획에서 삭제</button>` : ""}</div></section>`;
    }
    if (N.at) return `<section class="W7r">${ad98(N.at)}</section>`;
    const f = n === "train" ? pg7("prog") : tp7(R[n]((cur() || {}).p || {})), s = f.querySelector("section");
    if (!s) return "";
    const pr = on7();
    cut7(s, ".k5s,.k5top,.k5m,.w7tg,.w7tg1,li.pk50");
    s.querySelectorAll(".k5t").forEach((e) => e.remove());
    s.querySelectorAll("[data-dg]").forEach((e) => e.removeAttribute("data-dg"));
    s.querySelectorAll("li[data-k]").forEach((e) => {
      const k = e.dataset.k;
      e.dataset.day = k;
      const h = e.querySelector(".pk5h");
      if (h && e.dataset.u && its(k).some((x) => String(x.u) === e.dataset.u && mv(x, k))) h.dataset.drag = "u|" + e.dataset.u;
    });
    if (n !== "train") {
      const T7 = { new9: "내 기록", lve: "요일별 훈련", ho7: "하루 운동 시간", wk9: "한 주" };
      let u = s.querySelector(".up");
      const t7 = n === "lve" && u ? u.textContent.replace(/^(이번 주|다음 주|지난주)\s.+$/, "$1") : T7[n] || "";
      if (u && n !== "wk9") u.remove();
      s.insertAdjacentHTML("afterbegin", `<div class="w7t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 22)}</button><b>${t7}</b></div>`);
      const P = [...s.querySelectorAll(".k5p")].reverse();
      if (P.length) {
        const d = document.createElement("div");
        d.className = "k5v dk7";
        P.forEach((b) => {
          b.removeAttribute("style");
          b.className = b.classList.contains("on") ? "on" : "";
          b.innerHTML = b.querySelector("b").textContent;
          d.append(b);
        });
        const H = s.querySelector(".k5h");
        H ? H.after(d) : s.append(d);
      }
    }
    if (n === "train" && pr && T9.W9.i >= 0) dn7(s.querySelector(".gh5m"), T9.ks7(pr, T9.W9.i));
    let o7 = "";
    if (n === "train") {
      const li = s.querySelector("li.op") || s.querySelector("li.ho:has(>.pk5b)"), p = li && li.querySelector(".pk5b");
      if (p) {
        const h = li.querySelector(".pkn b,.el"), k7 = li.dataset.k || ((li.querySelector(".k5v.w .on") || { dataset: {} }).dataset.a || "").split("|").pop() || TODAY;
        li.classList.add("op");
        {
          const z = [...p.querySelectorAll(":scope>.k5x")];
          if (z.length) {
            const w2 = document.createElement("div");
            w2.className = "x6";
            z[0].before(w2);
            w2.append(...z);
          }
        }
        const nm = h ? [...h.childNodes].filter((z) => z.nodeType === 3).map((z) => z.data).join("").trim() : "", d = li.querySelector(".pk5h") || li.querySelector("button");
        o7 = `<div class="o7" role="dialog" aria-label="${nm}"><div class="o7h"><b>${nm}</b><small>${T9.dfull(k7)}</small><span class="f1"></span><button class="ib" aria-label="닫기" ${d && d.dataset.a ? `data-a="${d.dataset.a}"` : ""}>${ic("x", 22)}</button></div>${p.innerHTML}</div>`;
        p.remove();
      }
      const w = s.querySelector(".w7d"), c = s.querySelector(".w1c");
      if (w && c) c.after(w);
      {
        const u7 = s.querySelector("ul.pk5l");
        if (u7 && pr && !ho7w && T9.W9.i === wi7(TODAY) && u7.querySelector("li.pk5i[data-k]") && !u7.querySelector(`li[data-k="${TODAY}"]`)) {
          const L = [...u7.querySelectorAll("li.pk5i[data-k]")].find((z) => z.dataset.k > TODAY), h = `<li class="pk5i pktd rs7" data-k="${TODAY}"><div class="pk5h"><span class="pkd"><b>${"일월화수목금토"[pd(TODAY).getDay()]}</b><small>${+TODAY.slice(8)}</small></span><span class="pkn"><b>휴식일</b></span></div></li>`;
          L ? L.insertAdjacentHTML("beforebegin", h) : u7.insertAdjacentHTML("beforeend", h);
        }
      }
      const B7 = s.querySelector(".w7b");
      if (c && B7 && s.classList.contains("w1p")) {
        c.before(B7);
        s.classList.add("fx7");
        if (c.querySelector("[data-a=rt6]")) FD7 = T9.W9.i;
        else if (w && FD7 === T9.W9.i && c.querySelector("[data-a=g7e]")) {
          const n7 = [...B7.querySelectorAll(".k5w7 button")].filter((z) => /템포|인터벌|힐|레이스/.test(z.textContent)).length;
          c.insertAdjacentHTML("beforeend", `<button aria-label="빠른 날 바꾸기" data-a="rt6"><small>빠른 날</small><b>${n7 ? n7 + "일" : "없음"}${ic("down", 16)}</b></button>`);
        }
      }
    }
    const hx = its(TODAY).find((x) => x.k === "str" && !x.done), td = its(TODAY).find((x) => x.k === "run" && !x.done), go2 = n === "train" && td && !s.classList.contains("w1p") && pr && wi7(TODAY) === T9.W9.i ? `<div class="b7"><button class="go98" data-w="n8ph">${ic("phone", 20)}폰에서 시작</button></div>` : n === "train" && !pr && s.classList.contains("w7w") && !ho7w && hx ? `<div class="b7"><button class="go98" data-w="n8gu|${hx.u}">${ic("gym", 20)}3D로 보며 하기</button></div>` : "";
    return `<section class="W7r ${s.className.replace(/\bk5\b/, "")} n-${n} ${o7 ? "ho7o" : ""}" data-k="W7r">${s.innerHTML}${o7 ? "" : go2}${o7}</section>`;
  };
  let L7 = null, W7p = null, in7 = 0, A7 = "";
  addEventListener("click", (e) => {
    in7 = e.target.closest && e.target.closest(".W7r,#layer") ? 1 : 0;
  }, true);
  const keep7 = (n) => {
    const o = document.querySelector(".P7"), w = o && o.querySelector(".W7r"), i = T9.W9.i ?? 0, v = n + (N.rc7 ?? "") + (N.at || ""), pr = on7();
    if (pr && (!L7 || L7.i !== i) && in7) {
      const k = sun7(i), m = (TS.cm || TS.cd || TODAY).slice(0, 7);
      if (k.slice(0, 7) !== m && kn(k, 6).slice(0, 7) !== m) TS.cm = k.slice(0, 8) + "01";
    }
    const P = L7 || {};
    L7 = { i, v, o: T9.U.o };
    const same = P.v === v && P.i === i, y = W7p ? W7p.y : o ? o.scrollTop : 0, wy = W7p ? W7p.wy : w ? w.scrollTop : 0, h0 = (o && o.querySelector("li.op .pk5b") || {}).offsetHeight || 0, nw = T9.U.o && P.o !== T9.U.o, mine = in7;
    W7p = { y, wy };
    const go2 = () => {
      W7p = null;
      const o2 = document.querySelector(".P7"), w2 = o2 && o2.querySelector(".W7r");
      if (!w2) return;
      const p = o2.classList.contains("p7p"), S2 = p ? o2 : w2;
      if (same && !nw && h0) {
        const b = o2.querySelector("li.op .pk5b");
        if (b && b.offsetHeight < h0) b.style.minHeight = h0 + "px";
      }
      if (p) o2.scrollTop = y;
      else w2.scrollTop = same ? wy : 0;
      if (!mine) return;
      const see = (e, b) => {
        if (!e) return;
        const a2 = S2.getBoundingClientRect(), r = e.getBoundingClientRect(), bt = a2.bottom - (w2.querySelector(".b7,.k5b") && !w2.matches(".n-new9") ? 104 : 16);
        if (r.bottom > bt) S2.scrollTop += Math.min(r.bottom - bt, r.top - a2.top - 8);
        if (b && r.top < a2.top) S2.scrollTop -= a2.top - r.top + 8;
      };
      if (p && !same && o2) see(w2.querySelector(".w7t"), 1), P.v !== v && (S2.scrollTop = w2.offsetTop - o2.offsetTop > S2.scrollTop ? Math.max(S2.scrollTop, Math.min(w2.offsetTop, S2.scrollTop + w2.getBoundingClientRect().top - S2.getBoundingClientRect().top)) : S2.scrollTop);
      if (nw) see(w2.querySelector("li.op"), 1);
      else if (PG5.E5.d != null && A7 !== PG5.E5.d + "") see(w2.querySelector(".w7m") || w2.querySelector(".w7k"), 1);
      A7 = PG5.E5.d == null ? "" : PG5.E5.d + "";
    };
    queueMicrotask(go2);
    requestAnimationFrame(go2);
  };
  const pg98 = (n) => () => {
    if (!TS.cd) TS.cd = TODAY;
    if (TS.t !== "p8") {
      const t = TS.t;
      TS.t = "p8";
      if (t === "str") {
        setTimeout(() => X.nav("gym"));
        return "";
      }
      N.m = t === "run" ? "run" : "week";
    }
    if (!["week", "run"].includes(N.m)) N.m = "week";
    rec();
    if (n === "train" && N.m === "run") return trn();
    keep7(n);
    const r = wk7(n), l = mon7();
    return sk(dist(), `<div class="P7 p7${LY()}">${l}${r}</div>`);
  };
  WM.train = (p) => {
    if (p && p.t) {
      TS.t = p.t;
      delete p.t;
    }
    return pg98("train")();
  };
  ["new9", "lve", "ho7", "wk9"].forEach((n) => {
    WM[n] = pg98(n);
    WN[n] = () => {
    };
  });
  ctl.train = () => `<div class="tb98" role="tablist">${[["week", "내 계획"], ["run", "러닝"], ["str", "헬스"]].map(([k, t]) => `<button role="tab" aria-selected="${N.m === k}" class="${N.m === k ? "on" : ""}" data-w="n8m|${k}">${t}</button>`).join("")}</div>`;
  X.n8m = (m) => {
    N.ph = 0;
    N.rc7 = null;
    while (stack.length > 1) stack.pop();
    N.at = null;
    N.dp = 0;
    if (m === "str") return X.nav("gym");
    N.m = m === "run" ? "run" : "week";
    re();
  };
  X.d7 = (k) => {
    N.ph = 0;
    N.rc7 = null;
    while (stack.length > 1) stack.pop();
    TS.cd = k;
    if (TS.cm && TS.cm.slice(0, 7) !== k.slice(0, 7)) TS.cm = k.slice(0, 8) + "01";
    N.at = null;
    const p = on7(), i = wi7(k);
    if (p && i >= 0) {
      A.wi9(i);
      const x = its(k).find((y) => y.k === "run") || its(k)[0];
      T9.U.o = x && WK7.pl(p, i) ? x.u : null;
    } else if (!p && A.ho8w && its(k).some((x) => x.k === "str")) {
      const d = Math.round((pd(sun(k)) - pd(sun(TODAY))) / 6048e5) - ho7w;
      if (d) return A.ho8w(d);
    }
    re();
  };
  {
    const o = X.n98at;
    X.n98at = (k) => {
      if (on() && tab === "train") {
        while (stack.length > 1) stack.pop();
        TS.cd = k;
        N.at = N.at === k ? null : k;
        N.m = "week";
        return re();
      }
      if (on() && tab === "today") {
        N.at = k;
        TS.cd = k;
        N.m = "week";
        A.wi9(Math.max(0, wi7(k)));
        X.nav("train");
        N.at = k;
        TS.cd = k;
        return re();
      }
      o(k);
    };
  }
  {
    const o = X.zsel;
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && on() && T9.U.o && document.querySelector(".W7r .o7") && !document.querySelector("#layer .sh")) {
        T9.U.o = null;
        re();
      }
    });
    X.zsel = (u) => {
      const f = F9(u);
      if (on() && tab === "train" && T9.U.o === u && document.querySelector(".W7r .o7")) {
        T9.U.o = null;
        return re();
      }
      if (on() && f && (tab === "today" || tab === "train" && N.m !== "run")) {
        const k = f[0], j = its(k).findIndex((y) => y.u === u);
        X.nav("train");
        N.m = "week";
        X.d7(k);
        const x = its(k)[j];
        if (x && T9.U.o !== x.u) {
          T9.U.o = x.u;
          re();
        }
        return;
      }
      o(u);
    };
  }
  W90.drop8 = (x, k, from) => {
    if (x.u == null || x.u === "lib") return re();
    if (k < TODAY || k === from) return re();
    TS.cd = k;
    T9.U.o = null;
    A.k5m(x.u, k);
  };
  W90.isN = () => false;
  {
    const o = X.n8x;
    X.n8x = () => {
      if (on() && tab === "train" && N.ph) {
        N.ph = 0;
        N.dp = 0;
        return re();
      }
      o();
    };
  }
  X.rc70 = () => {
    N.rc7 = null;
    re();
  };
  {
    const n = X.nav;
    X.nav = (k) => {
      N.rc7 = null;
      N.gk = null;
      n(k);
    };
  }
  {
    const g = X.n8gd;
    X.n8gd = (...q) => {
      const k = N.gk;
      if (!k || N.gd) return g(...q);
      N.gk = null;
      X.n8gs(k);
      X.nav("train");
      X.d7(k);
    };
  }
  {
    const g = A.go;
    A.go = (n, p, ...z) => {
      if (on() && n === "race") {
        let i = null;
        try {
          i = (typeof p === "string" ? JSON.parse(p) : p).i;
        } catch (e) {
        }
        if (i != null) {
          if (tab === "train" && N.m !== "run") {
            closeSheet();
            N.rc7 = +i;
            N.ph = 0;
            N.at = null;
            return re();
          }
          return X.n8go("race", i);
        }
      }
      return g(n, p, ...z);
    };
  }
  X.rc7x = (i) => {
    N.rc7 = null;
    A.rx6(i);
  };
  addEventListener("load", () => {
    const o = A.r7s;
    if (o) A.r7s = (...q) => {
      const b = S.races.length;
      o(...q);
      if (!on() || S.races.length <= b) return;
      const n = S.races.at(-1), x = RACES.find((z) => z.n === n), pr = on7();
      N.at = null;
      if (tab === "train") {
        PG5.E5.p = null;
        PG5.E5.d = null;
        if (pr && pr.lv) {
          PG5.blk(pr, T9.wkN(pr));
          T9.fill9(pr);
        }
        if (x) X.d7(x.d);
        else re();
      }
    };
  });
  X.rc7 = (d) => {
    X.nav("train");
    X.d7(d);
  };
  ["w7jg", "w7jk"].forEach((n) => {
    const o = A[n];
    if (o) A[n] = (...q) => {
      if (!on()) return o(...q);
      const v = n === "w7jg" ? +q[0] : +(document.querySelector("#w7v") || {}).value, s9 = T9.say9;
      T9.say9 = (t, ...z) => {
        const g = +(/(\d+)km/.exec(t) || [])[1];
        return s9(g && g < v - 1 ? `이 요일로는 최대 ${g}km예요` : t, ...z);
      };
      try {
        return o(...q);
      } finally {
        T9.say9 = s9;
      }
    };
  });
  {
    const o = A.w7k;
    A.w7k = (k, ...z) => {
      const d = PG5.E5.d, r = o(k, ...z);
      if (on() && k === "x" && d != null && PG5.E5.d == null && PG5.E5.p) {
        PG5.E5.d = d;
        re();
      }
      return r;
    };
  }
  {
    const o = A.m7e;
    if (o) A.m7e = (...q) => {
      if (!on()) return o(...q);
      const c = () => Object.values(Plan.d).reduce((n, L) => n + L.filter((x) => x.k === "run" && !x.sk && !x.done).length, 0), n0 = c(), s9 = T9.say9;
      T9.say9 = (t, u, z) => c() > n0 ? s9(t, u, z) : toast(/^0주/.test(t) ? "채울 주가 없어요" : "쉬는 기간에는 채우지 않아요");
      try {
        return o(...q);
      } finally {
        T9.say9 = s9;
      }
    };
  }
  X.wk98 = (k) => {
    X.nav("train");
    X.d7(k);
  };
  {
    const o = X.n8my;
    X.n8my = (i) => {
      const mm = tab === "find" && window.MX9 && { ...MX9.M }, bk = () => {
        if (mm && tab === "find" && window.MX9) {
          for (const k of ["z", "x", "y"]) MX9.M[k] = mm[k];
          MX9.keep && MX9.keep();
          MX9.ask && MX9.ask();
        }
      };
      setTimeout(bk, 0);
      setTimeout(bk, 120);
      const s = T9.snap(), b = S.races.slice(), pr = on7();
      o(i);
      if (pr && pr.lv) {
        PG5.blk(pr, T9.wkN(pr));
        T9.fill9(pr);
        T9.redo();
        re();
        say9(S.races.length > b.length ? "내 대회에 추가했어요" : "내 대회에서 삭제했어요", () => {
          S.races = b;
          T9.undo(s)();
        });
      }
    };
  }
  {
    const T2 = WK7.tips, L = { "레이스페이스런": "레이스페이스", "힐 트레이닝": "힐", "LSD 롱런": "LSD", "이지": "이지런", "템포": "템포런", "뛰기": "걷고 뛰기", "뛰기와 걷기": "걷고 뛰기", "달리기와 걷기": "걷고 뛰기", "달리기": "걷고 뛰기", "페이스런": "레이스페이스" }, sel = ".c7 button,.dy98 .x98t,.P7 .pk5h,.P7 .k5w7 button,.P7 .w7k button,.P7 .k5ln button,.P7 .k5ln>span,.l98l b,.tb98~* .rl98 b", hit7 = (e) => {
      const x = e.closest && e.closest(sel);
      if (!x) return;
      for (const q of [...x.querySelectorAll("strong,.pkn>b,small,b"), x]) {
        const t = [...q.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
        if (/^\d:\d$/.test(t) && T2["비율"]) return { k: "비율", q: x, x };
        const k = T2[t] ? t : T2[L[t]] ? L[t] : t === "달리기" || L[t] === "걷고 뛰기" ? "달리기와 걷기" : null;
        if (k && T2[k]) return { k: k === "페이스" && x.closest(".k5w7") ? "레이스페이스" : k, q: x, x };
      }
    };
    let no7 = null, t7 = 0, at7 = null, xy = null;
    const off = () => {
      clearTimeout(t7);
      t7 = 0;
      at7 = null;
      WK7.hide();
    };
    addEventListener("pointerover", (e) => {
      if (!on() || e.pointerType !== "mouse") return;
      const h = e.target.closest && e.target.closest(".W7r li.op") ? null : hit7(e.target);
      if (!h) {
        if (at7) off();
        return;
      }
      if (at7 === h.x || no7 === h.k) return;
      off();
      no7 = null;
      at7 = h.x;
      t7 = setTimeout(() => {
        if (at7 === h.x && h.x.isConnected && !document.body.classList.contains("dg5")) WK7.show(h.k, h.q);
      }, 700);
    });
    addEventListener("pointerdown", (e) => {
      if (!on()) return;
      const h = hit7(e.target);
      off();
      if (e.pointerType === "mouse") {
        at7 = h ? h.x : null;
        no7 = h ? h.k : null;
        return;
      }
      xy = [e.clientX, e.clientY];
      if (h) t7 = setTimeout(() => {
        if (h.x.isConnected) WK7.show(h.k, h.q);
      }, 420);
    }, true);
    addEventListener("pointermove", (e) => {
      if (on() && e.pointerType !== "mouse" && xy && Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 9) {
        xy = null;
        off();
      }
    }, true);
    addEventListener("pointerup", (e) => {
      if (on() && e.pointerType !== "mouse") {
        xy = null;
        clearTimeout(t7);
        t7 = setTimeout(off, 2600);
      }
    }, true);
  }
  X.nw98 = (v) => {
    X.nav("train");
    v === "x" ? A.g7e() : A.w1r(v);
  };
  {
    const M = [[/걷고 뛰기|뛰기와 걷기/g, "달리기와 걷기"], [/사이 쉼|사이 휴식/g, "휴식"], [/힘든 날이 (이틀 )?붙어요/g, "빠른 날 연속"], [/1km에 (?=\d)/g, "페이스 "], [/되돌리기/g, "실행 취소"], [/주 (\d)일은 (\d+)km예요/g, "주 $1일로는 최대 $2km예요"], [/얘기할 수 있(는|게)/g, "대화할 수 있$1"], [/조금 뛰고 조금 걷기를 되풀이/g, "달리기와 걷기를 반복"], [/뛰기 (?=\d+분)/g, "달리기 "], [/(\S+?)에 힘든 달리기가 둘이 돼요/g, "$1 빠른 훈련 2개"], [/힘든 달리기가 둘이 돼요/g, "빠른 훈련 2개"], [/(오늘|내일|\S+요일)에 빠른 날이 2일이 돼요/g, "$1 빠른 훈련 2개"], [/^이번 주 완료$/, "지난주 완료"], [/^번$/, "회"], [/(\d+)분 뛰고 (\d+)분 걷기/g, "달리기 $1분, 걷기 $2분"], [/몸통 흔들림/g, "코어 흔들림"], [/목표까지 (\d+\.\d)km/g, (q, d) => `목표까지 ${Math.round(+d)}km`], [/한 주 거리/g, "주간 거리"], [/^쉬기 (?=\d+초)/, "휴식 "], [/^3번$|^4번$|(\d)번$/g, (q, d) => d ? d + "회" : q.replace("번", "회")]], tx = (n) => {
      if (n.nodeType === 3) {
        let t = n.data;
        if (/얘기|조금 뛰|뛰기 \d|힘든 달|일은 \d|^이번 주 완료$|걷고|뛰기와|사이 |붙어요|1km에|분 뛰고|몸통 |한 주 거리|목표까지 \d|쉬기 \d|되돌|번$/.test(t)) {
          for (const [a2, b] of M) t = t.replace(a2, b);
          if (t !== n.data) n.data = t;
        }
        if (/쉬기/.test(t) && n.parentElement && n.parentElement.closest(".rn98")) {
          t = t.replace(/쉬기를/g, "휴식을").replace(/쉬기(?=$|,| )/g, "휴식");
          if (t !== n.data) n.data = t;
        }
      } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|SVG|CANVAS)$/i.test(n.tagName)) n.childNodes.forEach(tx);
    };
    new MutationObserver((L) => {
      if (!on()) return;
      for (const m of L) m.type === "characterData" ? tx(m.target) : m.addedNodes.forEach(tx);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  {
    const G = (t) => /인터벌|힐|질주|파틀렉|언덕/.test(t) ? "f" : /템포|빌드업|레이스|점점|대회 페이스|타임/.test(t) ? "t" : /롱런|LSD/.test(t) ? "l" : /이지|걷기|회복|조깅/.test(t) ? "e" : "", set = (e, t) => {
      const g = G(t);
      if ((e.dataset.g || "") !== g) g ? e.dataset.g = g : delete e.dataset.g;
    }, num = (b) => {
      const t = b.textContent.trim();
      if (!b.children.length && /^(\d[\d.:]*\s*(km|m|시간|분|초|회|명)\s*)+$/.test(t)) b.innerHTML = t.replace(/([\d.:]+)\s*(km|m|시간|분|초|회|명)/g, "$1<small>$2</small>");
    };
    const WM2 = {}, fit2 = (b, L) => {
      for (const z of L) {
        b.style.fontSize = z + "px";
        if (b.scrollWidth <= b.clientWidth + 1) return;
      }
    };
    const ty = () => {
      document.querySelectorAll("#wm .rc98 :is(.ct9 b,.cl9 b,.oh9 b)").forEach(num);
      const r = document.querySelector("#wm .p98");
      if (!r) return;
      r.querySelectorAll(".pk5i").forEach((li) => {
        const b = li.querySelector(".pkn>b");
        if (!b) return;
        let n = b.querySelector(".nm");
        if (!n) {
          const t = [...b.childNodes].find((q2) => q2.nodeType === 3 && q2.data.trim());
          if (!t) return;
          n = document.createElement("em");
          n.className = "nm";
          n.textContent = t.data.trim();
          t.replaceWith(n);
          const s = b.querySelector("small"), p = s && [...s.childNodes].find((q2) => q2.nodeType === 3 && /\d:\d\d/.test(q2.data));
          if (p) {
            const c = document.createElement("span");
            c.className = "pc";
            c.textContent = p.data.trim();
            p.replaceWith(c);
          }
        }
        set(li, n.textContent);
        if (li.matches(".pktd") && !n.style.fontSize) {
          const k = innerWidth >= 1680 && WIDE.iH() >= 950 ? 1.2 : 1;
          fit2(n, [40 * k, 32 * k, 24 * k]);
        }
      });
      r.querySelectorAll(".c7 button,.x98t,.k5w7 button,.c98 button").forEach((b) => {
        if (/\bc-/.test(b.className)) set(b, (b.getAttribute("aria-label") || "") + " " + b.textContent);
      });
      r.querySelectorAll(".h9b,.x98x>h1,.o7").forEach((b) => set(b, b.matches(".o7") ? b.getAttribute("aria-label") || "" : b.textContent));
      {
        const m = r.querySelector(".W7r .w1c [data-a=g7e] small");
        if (m && m.textContent !== "내 기록") m.textContent = "내 기록";
      }
      r.querySelectorAll(".k5w7 small").forEach((b) => {
        const t = b.textContent;
        if (t === "이지" || t === "템포") b.textContent = t + "런";
      });
      r.querySelectorAll('.rn98 .R98>section:first-child li,li:has(>button[data-w^="n98pt|"])').forEach((li) => {
        const b = li.querySelector("b");
        b && set(li, b.textContent);
      });
      r.querySelectorAll('button[data-w^="n8gp|"]').forEach((b) => {
        if (b.querySelector(".f1")) return;
        const w = b.offsetWidth, k = b.dataset.w + innerWidth;
        if (w > (WM2[k] || 0)) WM2[k] = w;
        if (b.style.minWidth !== WM2[k] + "px") b.style.minWidth = WM2[k] + "px";
      });
      {
        const x = r.querySelector(".rn98 .x98x"), h = x && x.querySelector("h1"), p = x && x.querySelector(".pk5c");
        if (h && p) set(p, h.textContent);
      }
      r.querySelectorAll(".w7k button").forEach((b) => {
        const n = [...b.childNodes].find((q2) => q2.nodeType === 3 && q2.data.trim());
        if (n) {
          if (n.data.trim() === "힐") n.data = "힐 트레이닝";
          else if (n.data.trim() === "레이스페이스") n.data = "레이스페이스런";
        }
      });
      r.querySelectorAll(".k5w7 button.pa.pn").forEach((b) => b.classList.add("dn7"));
      {
        const w = r.querySelector(".W7r.fx7"), R2 = w && r.querySelector(".M7 .r7.sel,.M7 .r7.on");
        const B = w ? [...w.querySelectorAll(".k5w7 button")] : [], C = R2 && R2.classList.contains("emp") ? [...R2.querySelectorAll(".c7 button")] : [];
        if (B.length === 7 && C.length === 7) B.forEach((b, i) => {
          const v = b.querySelector("b").textContent.trim(), c = C[i];
          if (!c.classList.contains("z")) return;
          const o = c.querySelector(".o98"), s = c.querySelector("strong"), n = /^\d+$/.test(v) ? v : "";
          if (o.textContent !== n) o.textContent = n;
          const m = n ? ((z) => z === "페이스" ? cw7() > 96 ? "레이스페이스런" : "레이스페이스" : z === "힐" ? "힐 트레이닝" : z)((b.querySelector("small") || {}).textContent || "") : "";
          if (s.textContent !== m) s.textContent = m;
          c.classList.toggle("gh7", !!n);
          if (n) set(c, m);
          else delete c.dataset.g;
        });
        if (B.length === 7 && C.length === 7) GH = { k: C[0].closest(".c7").dataset.day, L: C.map((c) => c.classList.contains("gh7") ? [c.querySelector(".o98").textContent, c.querySelector("strong").textContent] : 0), t: (w.querySelector("#lvk") || {}).textContent };
        else if (GH && r.querySelector(".W7r") && !r.querySelector(".W7r .k5w7")) {
          const c0 = r.querySelector(`.M7 .r7.emp .c7[data-day="${GH.k}"]`), R22 = c0 && c0.closest(".r7");
          if (R22 && !R22.querySelector(".gh7")) {
            [...R22.querySelectorAll(".c7 button")].forEach((c, i) => {
              const v = GH.L[i];
              if (!v) return;
              c.querySelector(".o98").textContent = v[0];
              c.querySelector("strong").textContent = v[1];
              c.classList.add("gh7");
              set(c, v[1]);
            });
            const e = R22.querySelector(".s7"), x = e && (e.tagName === "BUTTON" ? e : e.querySelector("button") || e);
            if (x && GH.t) {
              x.textContent = GH.t;
              e.classList.add("gh7");
            }
          }
        }
      }
      {
        const w = r.querySelector(".W7r:has(.k5w7)"), R2 = w && r.querySelector(".M7 .r7.sel"), B = w ? [...w.querySelectorAll(".k5w7 button")] : [], C = R2 ? [...R2.querySelectorAll(".c7 button")] : [];
        let rk = 0;
        if (B.length === 7 && C.length === 7) B.forEach((b, i) => {
          const c = C[i];
          if (!c.classList.contains("rc")) return;
          const v = (c.querySelector(".o98") || {}).textContent || "";
          rk += +v || 0;
          if (b.classList.contains("rcd")) return;
          b.classList.add("rcd");
          b.disabled = true;
          delete b.dataset.a;
          b.setAttribute("aria-label", (b.getAttribute("aria-label") || "").split(" ")[0] + " 대회 " + v + "km");
          b.querySelector("b").innerHTML = ic("flag", 19);
          b.querySelector("small").textContent = v ? v + "km" : "대회";
        });
        if (rk) {
          const m = w.querySelector(".gh5m small");
          if (m && !m.querySelector("u")) m.insertAdjacentHTML("beforeend", `<u>대회 ${rk}km 따로</u>`);
        }
        if (w && w.matches(".fx7") && R2 && R2.classList.contains("emp")) {
          const e = R2.querySelector(".s7"), k = +((w.querySelector("#lvk") || {}).textContent || 0);
          if (e && k && !on7().p.nv) {
            const x = e.tagName === "BUTTON" ? e : e.querySelector("button") || e, t = "" + (k + rk);
            if (x.textContent !== t) x.textContent = t;
            e.classList.add("gh7");
          }
        }
      }
      r.querySelectorAll('li>i+svg[aria-label="맑음"]').forEach((v) => {
        if (!/^(저녁|밤|새벽)/.test(v.previousElementSibling.textContent)) return;
        v.setAttribute("aria-label", "맑은 밤");
        v.innerHTML = '<path d="M18.6 17.6A8 8 0 0 1 11.2 6.4a8 8 0 1 0 7.4 11.2z" fill="#ffd98a"/>';
      });
      r.querySelectorAll(".pk5c b,.kp98 b,.W98 .x98t>small").forEach(num);
    };
    let GH = null, q = 0;
    new MutationObserver(() => {
      if (!q) {
        q = 1;
        requestAnimationFrame(() => {
          q = 0;
          ty();
        });
      }
    }).observe(document.querySelector("#wm") || document.body, { childList: true, subtree: true });
    ty();
  }
  {
    const o = Z.put;
    Z.put = (x, ks, ...z) => {
      const pr = on() && on7(), k = ks && ks.length === 1 && ks[0], i = k ? wi7(k) : -1, g = x && (x.g === "w" ? "e" : x.g);
      if (!pr || !pr.lv || pr.p.nv || !x || x.k !== "run" || !"eltfhr".includes(g || "-") || i <= T9.wkN(pr) || !pr.pl || pr.pl[i]) return o(x, ks, ...z);
      if (tab !== "train" || N.m === "run") X.nav("train");
      N.at = null;
      N.dp = 0;
      TS.cd = k;
      TS.cm = null;
      T9.W9.i = i;
      PG5.E5.p = null;
      PG5.E5.d = null;
      re();
      const q = () => [...document.querySelectorAll(".W7r .k5w7 button")][pd(k).getDay()], b = q();
      if (!b || !b.dataset.a) return o(x, ks, ...z);
      const d = +b.dataset.a.split("|")[1];
      if (b.dataset.a.startsWith("w7d")) A.w7d(d);
      if (PG5.E5.d !== d) A.lv7(d);
      A.w7k(g);
      const p = PG5.cp(), y = PG5.gen(p, Math.max(0, PG5.E5.i || 0)).R.find((r) => r.d === d);
      if (y && x.m) {
        const v = "tfhr".includes(g) ? Math.round((x.m - y.m) / 5) : Math.round(PG5.kmr(p, { g, m: x.m })) - PG5.rk(p, y);
        if (v) A.w7n(v);
      }
    };
  }
  {
    const T2 = document.querySelector("#toast"), f = () => {
      if (!T2 || !on()) return;
      const h = document.querySelector("#wm .M7 .gh5m"), b = h && h.querySelector(".w7s6,.ib"), n = h && (h.querySelector(".m7b") || h.querySelector("b")), ap = document.querySelector("#app");
      if (!n) {
        ap.classList.remove("t7m");
        return;
      }
      const x = n.getBoundingClientRect(), l = x.right + (n.matches("b") ? 34 : 14), r = b ? b.getBoundingClientRect().left - 14 : h.getBoundingClientRect().right, c = ap.getBoundingClientRect();
      if (r - l < 230) {
        ap.classList.remove("t7m");
        return;
      }
      ap.classList.add("t7m");
      ap.style.setProperty("--tx", (l + r) / 2 - c.left + "px");
      ap.style.setProperty("--ty", (x.top + x.bottom) / 2 - c.top + "px");
      ap.style.setProperty("--tw7", r - l + "px");
    };
    if (T2) new MutationObserver(f).observe(T2, { childList: true, attributes: true, attributeFilter: ["class"], subtree: true });
  }
  {
    const W7d = ["월", "화", "수", "목", "금", "토", "일"], nmg = (g) => TERM9({ k: "run", g }), ro = (w) => {
      const c = w.charCodeAt(w.length - 1) - 44032, f = c >= 0 && c < 11172 ? c % 28 : 0;
      return w + (f && f !== 8 ? "으로" : "로");
    }, wm = () => {
      const m = {};
      PG5.gen(PG5.cp(), Math.max(0, PG5.E5.i || 0)).R.forEach((x) => {
        m[x.d] = x.g;
      });
      return m;
    }, big2 = (g) => g && g !== "e", put = (b) => {
      const q = PG5.cp();
      Object.keys(q).forEach((z) => delete q[z]);
      Object.assign(q, JSON.parse(b));
      PG5.en();
    };
    let deep = 0;
    const wrap = (n) => {
      const o = A[n];
      A[n] = (...q) => {
        if (!WIDE.on || deep || !PG5.E5.p && !on7() || PG5.cp().nv) return o(...q);
        const b = JSON.stringify(PG5.cp()), d = n === "w7d" ? +q[0] : PG5.E5.d, m0 = wm();
        deep = 1;
        let r;
        try {
          r = o(...q);
        } finally {
          deep = 0;
        }
        const m1 = wm(), S2 = [], out = [], used = {};
        for (const k in m0) {
          const g = m0[k];
          if (!big2(g) || m1[k] === g || +k === d && g !== "l") continue;
          const t = Object.keys(m1).find((z) => m1[z] === g && m0[z] !== g && !used[z] && +z !== d || m1[z] === g && m0[z] !== g && !used[z] && n === "w7d");
          if (t != null) {
            used[t] = 1;
            S2.push(`${nmg(g)}은 ${W7d[t]}요일로`);
          } else if (+k !== d) out.push(`${W7d[k]}요일 ${nmg(g)} 빠짐`);
        }
        const fn = (m) => Object.values(m).filter((g) => big2(g) && g !== "l").length;
        if (fn(m1) < fn(m0)) S2.unshift(...out);
        if (S2.length) T9.say9(S2.slice(0, 2).join(", "), () => put(b));
        return r;
      };
    };
    wrap("w7d");
    wrap("w7k");
    {
      const o = A.w7n;
      A.w7n = (n) => {
        if (!WIDE.on) return o(n);
        const v = () => JSON.stringify([PG5.gen(PG5.cp(), Math.max(0, PG5.E5.i || 0)).km, (document.querySelector(".W7r .w7m em") || {}).textContent]), a2 = v();
        o(n);
        if (v() === a2) {
          const k = ((document.querySelector(".W7r .w7m em") || {}).textContent || "").replace(/\s+/g, "");
          if (k) toast(`${nmg(wm()[PG5.E5.d])} ${+n < 0 ? "최소" : "최대"} ${k}`);
        }
      };
    }
    {
      const o = A.lvo;
      A.lvo = (f) => {
        if (!WIDE.on || !on7()) return o(f);
        const i = PG5.E5.i, ks = () => {
          const m = {};
          for (let d = 0; d < 7; d++) {
            const k = kn(sun7(i), d), x = its(k).find((y) => y.k === "run" && !y.race);
            m[k] = x ? x.g : "";
          }
          return m;
        }, a2 = ks(), s9 = T9.say9;
        T9.say9 = (t, u, z) => {
          const c = ks(), D = Object.keys(a2).filter((k) => a2[k] !== c[k]);
          if (D.length === 1 && a2[D[0]] && c[D[0]]) t = `${"일월화수목금토"[pd(D[0]).getDay()]}요일 ${ro(nmg(c[D[0]]))} 변경했어요`;
          return s9(t, u, z);
        };
        try {
          return o(f);
        } finally {
          T9.say9 = s9;
        }
      };
    }
  }
  {
    const o = toast, f = (t, ...q) => {
      const m = WIDE.on && /^최대 (\d+)km예요$/.exec(t), e = m && document.querySelector(".W7r.n-lve .gh5m,.W7r.w1p .gh5m,.W7r.fx7 .gh5m"), n = e && parseInt(e.innerText);
      return o(m && n > +m[1] ? `최대 ${n}km예요` : t, ...q);
    };
    window.toast = f;
  }
  {
    const len = (s) => [...s].reduce((n, c) => n + (/[ -~]/.test(c) ? 0.55 : 1), 0), cut = (t) => {
      const P = [];
      for (let i = 2; i < t.length - 1; i++) {
        if (t[i] === " ") P.push([t.slice(0, i), t.slice(i + 1), 0]);
        else if (/^(알몸마라톤|하프마라톤|국제하프|국제마라톤|온천마라톤|마라톤|트레일런|&)/.test(t.slice(i)) && t[i - 1] !== " ") P.push([t.slice(0, i), t.slice(i), 1]);
      }
      if (!P.length) return null;
      return P.sort((a2, b) => Math.max(len(a2[0]), len(a2[1])) + a2[2] - Math.max(len(b[0]), len(b[1])) - b[2])[0];
    }, fitn = () => {
      if (!WIDE.on) return;
      document.querySelectorAll(".W7r .pk5l .w7r .el").forEach((e) => {
        const t = e.dataset.nm || e.textContent.trim(), k = t + innerWidth;
        if (e.dataset.ft === k) return;
        e.dataset.nm = t;
        e.dataset.ft = k;
        e.classList.remove("two");
        e.style.fontSize = "";
        e.textContent = t;
        const ov = () => e.scrollWidth > e.clientWidth + 1;
        if (!ov()) return;
        const c = cut(t);
        if (c) {
          e.innerHTML = "<span></span><span></span>";
          e.children[0].textContent = c[0];
          e.children[1].textContent = c[1];
          e.classList.add("two");
        }
        let s = parseFloat(getComputedStyle(e).fontSize);
        while (s > 16 && (ov() || [...e.children].some((x) => x.scrollWidth > e.clientWidth + 1))) {
          s -= 1;
          e.style.fontSize = s + "px";
        }
      });
    };
    new MutationObserver(() => requestAnimationFrame(fitn)).observe(document.getElementById("wm") || document.body, { childList: true, subtree: true });
  }
  {
    const o = A.g7s;
    A.g7s = (...q) => {
      const pr = on() && on7();
      if (!pr) return o(...q);
      const key = () => {
        const p = on7().p;
        return [p.dist, p.goal, p.r || "", p.nv || "", p.fn || ""].join();
      }, day2 = () => {
        const m = {}, s = sun7(Math.max(0, wi7(TODAY)));
        for (let d = 0; d < 7; d++) {
          const k = kn(s, d);
          if (k < TODAY) continue;
          const x = its(k).find((y) => y.k === "run" && !y.race && !y.done);
          if (x) m[k] = T(x);
        }
        return m;
      }, a0 = key(), d0 = day2(), s9 = T9.say9;
      T9.say9 = (t, u, z) => {
        if (key() === a0) return;
        const d1 = day2(), D = Object.keys(d1).filter((k) => d0[k] && d0[k] !== d1[k]).map((k) => `${"일월화수목금토"[pd(k).getDay()]}요일 ${d1[k]}`);
        return s9(D.length ? `${t.split(" → ").pop()}, ${D.slice(0, 2).join(", ")}` : t, u, z);
      };
      try {
        return o(...q);
      } finally {
        T9.say9 = s9;
      }
    };
  }
  {
    const f0 = Array.prototype.flatMap;
    for (const x of RACES) if (Array.isArray(x.k) && !rdi(x).length) {
      const n = (x.k.join(" ").match(/\d+(?=\s*k)/gi) || [10]).map(Number);
      Object.defineProperty(x.k, "flatMap", { configurable: true, value(...q) {
        const r = f0.apply(this, q);
        return r.length || !WIDE.on || !S.races.includes(x.n) ? r : n.slice();
      } });
    }
  }
  addEventListener("load", () => {
    const M = window.E8;
    if (!M) return;
    const W8 = { o: 0, t: "me", s: null, all: 0, ed: 0, j: "" }, ART = new Set(STK8A), q1 = (s, r = document) => r.querySelector(s), wr = () => q1(".wrmx"), ok = () => on() && W8.o && wr(), big2 = () => q1(".wrmx").clientWidth >= 444, cells = (L) => `<div class="e8g">${L.map((k) => `<button class="e8c ${W8.s === k ? "on" : ""}" aria-label="${M.word(k)}" ${a("e8", k)}>${M.im(k, 68)}</button>`).join("")}</div>`, hd = (t, r = "", l = "") => `<div class="e8n">${l}<b>${t}</b>${r}</div>`, body = () => {
      const v = M.E.v;
      if (W8.t !== "me") return cells(STK8[W8.t][1].map((_, j) => `${W8.t + 1}_${String(j + 1).padStart(2, "0")}`));
      if (W8.all) return hd("즐겨찾기", "", `<button class="ib" aria-label="뒤로" ${a("e8a", 0)}>${ic("back", 20)}</button>`) + cells(v.f);
      const n = 2 * (big2() ? 5 : 4);
      return (v.f.length ? hd("즐겨찾기", v.f.length > n ? `<button ${a("e8a", 1)}>모두 ${v.f.length}</button>` : "") + cells(v.f.slice(0, n)) : "") + (v.r.length ? hd("최근") + cells(v.r) : "") + (v.g.length ? hd("추천") + cells(v.g) : "");
    }, tabs = () => `<button class="e8p" aria-label="내 이모티콘" aria-pressed="${W8.t === "me"}" ${a("e8t", "me")}>${ic("star", 22, 1)}</button><div class="e8r">${M.P.o.filter((i) => !M.P.h.includes(i)).map((i) => `<button aria-pressed="${W8.t === i}" ${a("e8t", i)}>${STK8[i][0]}</button>`).join("")}</div><button class="e8p" aria-label="이모티콘 편집" ${a("e8e")}>${ic("tune", 22)}</button>`, pv = () => W8.s ? `<div class="e8v"><button class="ib e8s" aria-pressed="${M.P.f.includes(W8.s)}" aria-label="즐겨찾기" ${a("e8s")}>${ic("star", 26, M.P.f.includes(W8.s))}</button><button class="e8q" aria-label="${M.word(W8.s)} 보내기" ${a("e8", W8.s)}>${M.im(W8.s, 96)}</button><button class="ib" aria-label="미리보기 닫기" ${a("e8x")}>${ic("x", 24)}</button></div>` : "", main = () => `<div class="e8k">${tabs()}</div><div class="e8b">${body()}</div><div class="e9v">${pv()}</div>`, sel = () => {
      const w = q1(".e9");
      if (!w) return;
      q1(".e9v", w).innerHTML = pv();
      w.querySelectorAll(".e8c").forEach((x) => x.classList.toggle("on", x.dataset.a === "e8|" + W8.s));
    }, list = () => {
      const w = q1(".e9");
      if (!w || W8.ed) return;
      w.querySelectorAll('.e8k [data-a^="e8t|"]').forEach((x) => x.setAttribute("aria-pressed", x.dataset.a === "e8t|" + W8.t));
      const b = q1(".e8b", w);
      b.innerHTML = body();
      b.scrollTop = 0;
      sel();
      const p = q1(".e8r [aria-pressed=true]", w);
      p && p.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, btn = () => q1('.wrmx [data-a="emo"]')?.setAttribute("aria-expanded", !!W8.o), fold = () => {
      if (LY() === "p") q1("#wm .n8")?.classList.toggle("ty9", !!W8.o);
    }, mount = () => {
      const s = wr();
      if (!s || q1(".e9", s)) return;
      const d = document.createElement("div");
      d.className = "e9" + (big2() ? "" : " e94");
      d.setAttribute("role", "dialog");
      d.setAttribute("aria-label", "이모티콘");
      d.innerHTML = main();
      s.append(d);
      btn();
      fold();
    }, shut = () => {
      W8.o = 0;
      W8.s = null;
      W8.ed = 0;
      M.E.ed = null;
      q1(".e9")?.remove();
      btn();
      fold();
    }, open = () => {
      W8.o = 1;
      W8.t = "me";
      W8.s = null;
      W8.all = 0;
      W8.ed = 0;
      M.snap();
      mount();
      const m = q1("#ms");
      if (m) m.scrollTop = 1e6;
      q1(".e9 .e8c")?.focus({ preventScroll: true });
    }, back = () => {
      W8.ed = 0;
      M.E.ed = null;
      M.snap();
      if (M.P.h.includes(W8.t)) W8.t = "me";
      const w = q1(".e9");
      if (w) {
        w.classList.remove("ed");
        w.innerHTML = main();
      }
    }, star = (k) => {
      const P = M.P, i = P.f.indexOf(k);
      if (i >= 0) P.f.splice(i, 1);
      else if (P.f.length >= 40) return toast("즐겨찾기는 최대 40개예요");
      else P.f.unshift(k);
      M.sv();
    }, why = (k) => {
      const E = M.E, me = (MS[N.tr] || []).filter((m) => m[0] === "me").slice(-3), t = Date.now();
      if (me.length === 3 && me.every((m) => m[3] && String(m[3].im).startsWith("e8:"))) return "이모티콘은 연속 최대 3개예요. 메시지를 보내면 다시 보낼 수 있어요";
      if (t - (E.sent[k] || 0) < 3e5) return "같은 이모티콘은 5분에 한 번 보낼 수 있어요";
      E.tm = E.tm.filter((x) => t - x < 3e4);
      return E.tm.length >= 6 ? "잠시 후 다시 보내 주세요" : "";
    }, send = (k) => {
      const w = why(k);
      if (w) return toast(w);
      const r = TKR.find((x) => x.id === N.tr), P = M.P, v = q1("#mi")?.value || "", y = q1(".e9 .e8b")?.scrollTop || 0;
      MS[N.tr].push(["me", "", "방금", { im: "e8:" + k }]);
      M.E.sent[k] = Date.now();
      M.E.tm.push(Date.now());
      if (r) {
        r.l = "[이모티콘] " + M.word(k);
        r.t = "방금";
      }
      P.r = [k, ...P.r.filter((x) => x !== k)].slice(0, 60);
      M.sv();
      W8.s = null;
      re();
      const i = q1("#mi");
      if (i) i.value = v;
      mount();
      const b = q1(".e9 .e8b");
      if (b) b.scrollTop = y;
      const m = q1("#ms");
      if (m) m.scrollTop = 1e6;
    };
    const wp = (n, f) => {
      const o = A[n];
      A[n] = (...q) => ok() ? f(...q) : o && o(...q);
    };
    {
      const o = A.emo;
      A.emo = (...q) => on() && wr() ? W8.o ? shut() : open() : o(...q);
    }
    wp("e8", (k) => {
      if (W8.s !== k) {
        W8.s = k;
        sel();
      } else send(k);
    });
    wp("e8x", () => {
      W8.s = null;
      sel();
    });
    wp("e8s", () => {
      star(W8.s);
      sel();
    });
    wp("e8t", (t) => {
      W8.t = t === "me" ? "me" : +t;
      W8.all = 0;
      W8.s = null;
      list();
    });
    wp("e8a", (n) => {
      W8.all = +n;
      W8.s = null;
      list();
    });
    {
      const o = A.e8e;
      A.e8e = (...q) => {
        o(...q);
        if (!ok()) return;
        const e = q1("#layer .e8ed"), w = q1(".e9");
        if (!e || !w) return;
        W8.s = null;
        W8.ed = 1;
        q1(".h2", e)?.remove();
        w.classList.add("ed");
        w.innerHTML = `<div class="e8k"><button class="ib" aria-label="뒤로" data-w="e9b">${ic("back", 22)}</button><b>이모티콘 편집</b></div>`;
        w.append(e);
        closeSheet();
      };
    }
    X.e9b = back;
    {
      const o = A.e8n;
      A.e8n = (...q) => {
        if (!ok()) return o(...q);
        back();
        W8.t = M.P.o.find((i) => !M.P.h.includes(i));
        list();
      };
    }
    {
      const o = A.snd;
      A.snd = (...q) => {
        if (!ok() || !W8.s) return o(...q);
        const k = W8.s, i = q1("#mi");
        W8.s = null;
        if (i && i.value.trim()) o(...q);
        mount();
        send(k);
      };
    }
    addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !ok() || q1("#layer").innerHTML) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (W8.ed) return back();
      shut();
      q1('.wrmx [data-a="emo"]')?.focus({ preventScroll: true });
    }, true);
    document.addEventListener("focusin", (e) => {
      if (e.target.id === "mi" && ok() && !W8.ed && e.relatedTarget !== null) shut();
    });
    {
      const o = X.n8x;
      X.n8x = (...q) => {
        if (ok() && window.event && window.event.type === "keydown") return;
        o(...q);
      };
    }
    new MutationObserver(() => {
      if (!W8.o) return;
      if (!on() || !wr()) {
        W8.o = 0;
        W8.s = null;
        W8.ed = 0;
        M.E.ed = null;
        return;
      }
      if (!q1(".e9")) {
        W8.ed = 0;
        M.E.ed = null;
        mount();
      }
    }).observe(document.getElementById("app"), { childList: true, subtree: true });
  });
})();
