(() => {
  const E = (i) => document.getElementById(i), X = () => window.MX9, wide = () => !!document.querySelector("#app.wide"), Q = () => X().q(), R_ = () => FT.t === "race", big = () => S.fs === "big";
  const SK = { white: ["#ffb27a", "#a8638c", "#1a2350", "#0b1230"], black: ["#5c74b8", "#26356a", "#070b1a", "#04060f"], poster: ["#ffab7e", "#d04a72", "#33125c", "#1a0838"], neon: ["#e86bff", "#5a2be0", "#0d0740", "#07032a"], track: ["#ffc488", "#cf5b30", "#4e170b", "#2a0b04"] };
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (p, q, t) => {
    const u = hx(p), v = hx(q);
    return "#" + u.map((x, i) => Math.round(x + (v[i] - x) * t).toString(16).padStart(2, "0")).join("");
  };
  const PC = {}, pal = (k0) => {
    let k = k0 || S.th;
    if (!k0 && THT[k] && !wide()) k = "poster";
    if (!SK[k]) k = "white";
    if (PC[k]) return PC[k];
    const [a1, a2, a3, a4] = SK[k], L = mix(a3, "#ffffff", k === "black" ? 0.13 : 0.12), w = mix(a4, a2, 0.16);
    return PC[k] = { sea: w, land: L, nb: mix(L, a4, 0.45), f: mix(L, "#5fa37a", 0.1), p: mix(L, "#5fa37a", 0.24), w, r: [mix(L, a1, 0.5), mix(L, a1, 0.36), mix(L, "#ffffff", 0.22), mix(L, "#ffffff", 0.16), mix(L, "#ffffff", 0.11)], c: Array(5).fill(mix(L, a4, 0.35)), l: mix(L, "#ffffff", 0.18), s: mix(L, "#ffffff", 0.42), b: mix(L, "#ffffff", 0.22), t: "#ffffff", t2: mix(L, "#ffffff", 0.76), h: mix(a4, a3, 0.3), rt: "#ffffff" };
  };
  const nmr = (x) => x.n.replace(/["“”]/g, "").replace(/^(20\d\d년?|제\s*\d+\s*회)\s*/g, "").replace(/^(20\d\d년?|제\s*\d+\s*회)\s*/g, "").replace(/제\s*\d+\s*회\s*/, "").replace(/ ?\((?!토|일)[^)]*\)/, "").replace(/&/g, ", ").trim();
  const nmc = (c) => c.n, dt = (x) => {
    if (x.nd) return x.nd > 1 || x.pd ? "날짜 미정" : +x.d.slice(5, 7) + "월 미정";
    const d = pd(x.d);
    return wide() ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }, wd = (x) => x.nd ? "" : WD[pd(x.d).getDay()], kc = (v) => v >= 10 ? String(Math.round(v)) : String(+v.toFixed(1)), plc = (x) => [x.s === "전남광주" ? rsd(x) : x.s, x.c].filter(Boolean).join(" ") || "곳 미정", my = (x) => S.races.includes(x.n);
  const td = () => (Plan.d[TODAY] || []).find((x) => x.k === "run" && !x.done && !x.sk);
  const lap0 = (c) => {
    if (!c.l) return 1;
    const T = X().tkm9();
    if (T) {
      const m = /^(\d+)바퀴/.exec(MK99.fit(c, T)[1]);
      return m ? +m[1] : 1;
    }
    return c.km < 1 ? Math.max(1, Math.round(5 / c.km)) : 1;
  };
  const min5 = (c, km) => Math.max(5, Math.round(km * pc("e")[0] * (CG(c.k) === "m" ? 1.4 : 1) / 300) * 5);
  const kind = (c) => CG(c.k) === "w" ? /해변/.test(c.k) ? "해안" : "강변" : CG(c.k) === "p" ? "공원" : CG(c.k) === "t" ? "트랙" : "트레일";
  let tk = "", tc = null;
  const best = (L) => {
    const T = X().tkm9(), p = X().me();
    if (!T || !p || !L.length) return null;
    const k = L.length + "|" + L[0].n + "|" + T + "|" + p.x;
    if (k === tk) return tc;
    tk = k;
    const hl = X().hlT();
    let b = null, bs = -1;
    for (const c of L) {
      const d = X().kmn9(c, p);
      if (d > 10) continue;
      const f = MK99.fit(c, T)[0], s = hl ? 0.2 * f + 0.4 * MK99.hill(c) * (CG(c.k) === "w" ? 0.4 : 1) + 0.3 / (1 + d / 1.8) : 0.42 * f + 0.44 / (1 + d / 1.8);
      if (s > bs) {
        bs = s;
        b = c;
      }
    }
    return tc = b;
  };
  let GC = {}, HT = [];
  const pt = (c) => {
    if (c.u9) return c.u9;
    if (c.m5) return c.m5;
    const u = M9.cu(c).u;
    let b = 0, bd = 1e18;
    for (let i = 0; i < u.length; i += 2) {
      const d = (u[i] - c.cx) ** 2 + (u[i + 1] - c.cy) ** 2;
      if (d < bd) bd = d, b = i;
    }
    return c.m5 = [u[b], u[b + 1]];
  };
  const pins = (o) => {
    const { R: R2, k, W, H, PD, me, sel } = o, zk = Math.round(o.z * 8), id = [R2, o.key, zk, me ? me.x | 0 : 0, S.races.length, big()].join(), tb = R2 ? null : best(o.L);
    let g = GC[id];
    if (!g) {
      const kz = 2 ** (zk / 8 - 15), L = o.L.map((c) => {
        const p = pt(c);
        return { c, x: p[0], y: p[1], s: R2 ? (my(c) ? -1e6 : 0) + (rst(c)[0] === "open" ? 0 : 4e3) + diff(c.d) : c === tb ? -1 : me ? o.kmd(c, me) : 0 };
      }).sort((p, q) => p.s - q.s), w6 = !!document.querySelector("#app.wide"), ax = (big() ? 58 : w6 || R2 ? 50 : 60) / kz, ay = (big() ? 52 : w6 || R2 ? 44 : 58) / kz, near = 14 / kz, B2 = /* @__PURE__ */ new Map(), A2 = [], D = [];
      for (const q of L) {
        const i = Math.floor(q.x / ax), j = Math.floor(q.y / ay);
        let hit2 = null, blk = 0;
        for (let a2 = -1; a2 < 2; a2++) for (let b = -1; b < 2; b++) for (const h2 of B2.get((i + a2) * 1e6 + j + b) || []) {
          const dx = Math.abs(h2.x - q.x), dy = Math.abs(h2.y - q.y);
          if (dx < near && dy < near) {
            hit2 = h2;
          } else if (dx < ax && dy < ay) blk = 1;
        }
        if (hit2) hit2.L.push(q.c);
        else if (blk) D.push(q);
        else {
          const h2 = { x: q.x, y: q.y, L: [q.c] };
          A2.push(h2);
          const n = i * 1e6 + j;
          (B2.get(n) || B2.set(n, []).get(n)).push(h2);
        }
      }
      if (Object.keys(GC).length > 40) GC = {};
      g = GC[id] = { A: A2, D };
    }
    const SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, on = sel != null ? (R2 ? RACES : COURSES)[sel] : null, B = [[0, 0, W, o.top], [0, o.bot, W, H], [PD, o.bot - 34, PD + 176, o.bot], [W - PD - 78, o.bot - 70, W - PD, o.bot]], G = [], n6 = !R2 && !document.querySelector("#app.wide");
    let h = "", c6 = 0;
    HT = [];
    for (const q of g.A) {
      let x = SX(q.x), y = SY(q.y);
      if (R2 && me && !document.querySelector("#app.wide")) {
        const mx = SX(me.x), my_ = SY(me.y), d = Math.hypot(x - mx, y - my_);
        if (d < 30) {
          const t = d < 4 ? Math.PI * 0.75 : Math.atan2(y - my_, x - mx);
          x = mx + Math.cos(t) * 30;
          y = my_ + Math.sin(t) * 30;
        }
      }
      if (x < PD - 40 || x > W - PD + 40 || y < 0 || y > H) continue;
      HT.push({ x: x - PD, y: y - PD, L: q.L });
      const c = q.L[0];
      if (on || x < PD + 16 || x > W - PD - 16 || y < o.top + (R2 ? 12 : 20) || y > o.bot - (R2 ? 34 : 22) || n6 && (c6 > 7 || me && c !== tb && Math.hypot(x - SX(me.x), y - SY(me.y)) < 46)) {
        q.sh = 0;
        continue;
      }
      q.sh = 1;
      c6++;
      const i = (R2 ? RACES : COURSES).indexOf(c), n = q.L.length;
      let act = a("mxo", i);
      if (n > 1) {
        act = a("mxg", G.length);
        G.push(q);
      }
      h += R2 ? `<button class="r5d ${q.L.some(my) ? "my" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${act} aria-label="${n > 1 ? `대회 ${n}개, 가장 빠른 날 ` : esc(nmr(c)) + " "}${dt(c)}"><i></i><b>${dt(c)}</b></button>` : `<button class="r5k ${c === tb ? "td" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${act} aria-label="${esc(nmc(c))} ${kc(X().rkm9(c) * (c === tb ? lap0(c) : 1))}km${n > 1 ? `, 길 ${n}개` : ""}"><b>${kc(X().rkm9(c) * (c === tb ? lap0(c) : 1))}</b></button>`;
      B.push(R2 ? [x - 20, y - 9, x + 20, y + 31] : [x - 19, y - 19, x + 19, y + 19]);
    }
    for (const q of g.D) {
      const x = SX(q.x), y = SY(q.y);
      if (x > PD - 20 && x < W - PD + 20 && y > 0 && y < H) HT.push({ x: x - PD, y: y - PD, L: [q.c], d: 1 });
    }
    if (on) {
      const p = pt(on), x = SX(p[0]), y = SY(p[1]);
      if (R2) {
        h += `<span class="r5o" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><i></i><b>${dt(on)}</b></span>`;
        B.push([x - 34, y - 14, x + 34, y + 42]);
      }
    }
    if (me) {
      const x = SX(me.x), y = SY(me.y);
      B.push([x - 13, y - 13, x + 13, y + 13]);
    }
    const nl = !R2 && o.z > 11.3 ? o.L : [], paint = (g_) => {
      const s4 = pal().h, ln = (c, col, w, al = 1) => {
        const u = M9.cu(c).u;
        g_.beginPath();
        for (let i = 0; i < u.length; i += 2) g_[i ? "lineTo" : "moveTo"](SX(u[i]), SY(u[i + 1]));
        if (c.l) g_.closePath();
        g_.globalAlpha = al;
        g_.strokeStyle = col;
        g_.lineWidth = w;
        g_.stroke();
        g_.globalAlpha = 1;
      };
      for (const c of nl) if (c !== on && c !== tb) ln(c, "#ffffff", o.z > 13 ? 2.6 : 2, on ? 0.22 : 0.5);
      if (!R2 && tb && tb !== on && o.z > 11.3) {
        ln(tb, s4, 7, 0.8);
        ln(tb, "#ffffff", 4.6, on ? 0.5 : 1);
      }
      for (const q of [...g.D, ...g.A.filter((q2) => !q2.sh)]) {
        const x = SX(q.x), y = SY(q.y);
        if (x < 0 || x > W || y < 0 || y > H || (q.c || q.L[0]) === on) continue;
        if (B.some((b, i) => i > 3 && x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 2 && y < b[3] + 2)) continue;
        g_.beginPath();
        g_.arc(x, y, 4, 0, 7);
        g_.fillStyle = s4;
        g_.fill();
        g_.lineWidth = 1.8;
        g_.strokeStyle = (q.c || q.L[0]) === tb || R2 && my(q.c || q.L[0]) ? "#ffffff" : "#ffffffd0";
        g_.stroke();
      }
      if (!R2 && on) one(g_, on, SX, SY, s4);
    };
    const DB = o.z > 7 ? HT.filter((q) => q.d).map((q) => [q.x + PD - 6, q.y + PD - 6, q.x + PD + 6, q.y + PD + 6]) : [];
    return { paint, B: [...B, ...DB], html: h, G };
  };
  const one = (g, c, SX, SY, s4) => {
    const u = M9.cu(c).u, w = (col, n) => {
      g.beginPath();
      for (let i = 0; i < u.length; i += 2) g[i ? "lineTo" : "moveTo"](SX(u[i]), SY(u[i + 1]));
      if (c.l) g.closePath();
      g.strokeStyle = col;
      g.lineWidth = n;
      g.stroke();
    };
    w(s4, 11);
    w("#ffffff", 5.5);
    const d = (i, f) => {
      g.beginPath();
      g.arc(SX(u[i]), SY(u[i + 1]), 7.5, 0, 7);
      g.fillStyle = f;
      g.fill();
      g.lineWidth = 3.5;
      g.strokeStyle = f === "#ffffff" ? s4 : "#ffffff";
      g.stroke();
    };
    if (!c.l) d(u.length - 2, s4);
    d(0, "#ffffff");
  };
  const hit = (x, y) => {
    let b = null, bd = 30;
    for (const q of HT) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < bd) bd = d, b = q;
    }
    if (!b) return null;
    return { L: [...new Set(HT.filter((q) => Math.hypot(q.x - b.x, q.y - b.y) < 9).flatMap((q) => q.L))] };
  };
  const tabs = (on, r = "") => `<div class="k5t r5t"><div style="height:8px"></div><div class="seg" role="tablist"><button class="tb" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button>${[["race", "대회"], ["course", "코스"], ["mine", "내 대회"]].map(([k, n]) => `<button role="tab" aria-selected="${on === k}" class="${on === k ? "on" : ""}" ${a("tab5c", k)}>${n}</button>`).join("")}</div><span class="r5r">${r}</span></div>`;
  A.tab5c = (k) => {
    const c = cur().n;
    if (k === "mine") {
      if (c === "myrace") return;
      if (wide()) return A.ft("mine");
      NAV.put();
      return tabgo("find", "myrace");
    }
    if (c === "myrace") {
      FT.m = 0;
      // 대회와 내 대회를 오간 만큼 뒤로 가기가 쌓이지 않게, 온 자리로 돌아갈 때는 그 자리를 뺀다.
      const l = NAV.L.at(-1);
      if (stack.length === 1 && l && l.tab === "find" && l.stack.length === 1 && l.stack[0].n === "find") NAV.L.pop();
      else NAV.put();
      return tabgo("find", "find", { t: k });
    }
    if (k === FT.t) {
      const s = Q();
      if (s.s || s.sel != null) {
        s.only = null;
        s.sel = null;
        s.s = 0;
        X().cnt();
        X().ask();
      }
      return;
    }
    A.ft(k);
  };
  const fon = () => {
    const s = Q();
    return R_() ? s.op || s.mo !== "all" || s.f !== "all" : s.fx.length || s.lo || s.hi < 11;
  }, wn = () => {
    const s = Q(), t = R_() ? "대회" : "코스";
    if (s.only) return "이 자리 " + t;
    const w = s.w, z = w && (X().WL().find((q) => q[0] === w) || [0, w.replace(/^(sd|g):/, "")])[1];
    return !wide() && w === "gr" ? "내 주변 " + t : w === "r5" ? "5km 이내 " + t : w === "r10" ? "10km 이내 " + t : z ? z + " " + t : "지금 화면 " + t;
  };
  const hbt = () => `<button class="ib" aria-label="검색" ${a("mxs")}>${ic("search", 24)}</button><button class="ib r5fb ${fon() ? "on" : ""}" aria-label="필터" aria-pressed="${!!fon()}" ${a("pan5c", 2)}>${ic("tune", 22)}</button>`;
  const scr = () => `<section class="k5 rc5"><div id="mx" class="mx r5mx"><div id="mxl"><canvas id="mxv"></canvas><div id="mxp"></div></div><div id="mxg" role="application" tabindex="0" aria-label="지도"></div><i class="r5g"></i>${tabs(FT.t, `<span id="r5h">${hbt()}</span>`)}<span class="r5os" id="mxo9">© OpenStreetMap</span><button class="r5lc" aria-label="현재 위치로" ${a("mxme")}>${ic("locate", 24)}</button><div id="r5b"></div>${FT.t === "race" && !wide() && window.RG7 ? `<span class="rg7m r7mm">${RG7.btn("mpr7")}</span>` : ""}<div id="r5p" hidden></div></div></section>`;
  const val = (v, u = "") => `<em class="r5v">${v}${u ? `<small>${u}</small>` : ""}</em>`;
  const rsm = (x) => {
    const u = x.e && rst(x)[0] === "open" && diff(x.e) <= 7;
    return `${u ? `<i>${rst(x)[1]}</i>, ` : ""}<span>${plc(x)}</span>${u ? "" : kn8(x)}`;
  }, kn8 = (x) => {
    const L = kch({ k: x.k.slice(0, 4) }), n = x.k.length > 1 && L.length === 1 ? 0 : x.k.length, m = big() ? 2 : 3, o = wide() ? m : 4, F = !wide() && Q() ? Q().f : "", ok = (t) => {
      const v = /풀/.test(t) ? 42.2 : /하프/.test(t) ? 21.1 : parseFloat(t.replace(/[^\d.]/g, "")) || 0;
      return /트레일/.test(t) ? F === "trail" : F === "full" ? v >= 42 && v < 43 : F === "half" ? v >= 21 && v < 22 : F === "long" ? v >= 25 && v < 42 : F === "10" ? v === 10 : F === "5" ? v === 5 : 0;
    };
    if (F && F !== "all" && L.some(ok)) return `<u class="r8k d3f">${L.slice(0, o).map((t) => `<span class="${ok(t) ? "y" : ""}">${t.split(/([가-힣]+)/).map((t2) => /[가-힣]/.test(t2) ? `<i class="ko">${t2}</i>` : t2).join("")}</span>`).join(" ")}</u>`;
    return L.length ? `<u class="r8k">${L.slice(0, o).join(" ").split(/([가-힣]+)/).map((t) => /[가-힣]/.test(t) ? `<i class="ko">${t}</i>` : t).join("")}${n > o ? ` <i class="r8n">+${n - o}</i>` : ""}</u>` : "";
  };
  const csm = (c, t) => t ? `<i>오늘 ${TERM9(td())}${lap0(c) > 1 ? `, ${lap0(c)}바퀴` : ""}</i>` : [kind(c), X().far9(c), c.l ? "한 바퀴" : ""].filter(Boolean).join(", ");
  const srt = (p, q) => {
    const a2 = p.d.slice(0, 7), b = q.d.slice(0, 7);
    return a2 < b ? -1 : a2 > b ? 1 : (p.nd || 0) - (q.nd || 0) || (rst(p)[0] === "end") - (rst(q)[0] === "end") || (p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
  };
  const nrx = (L) => [...L].filter((x) => diff(x.d) >= 0).sort((p, q) => p.d < q.d ? -1 : 1)[0];
  // 말씀 526: 왼쪽은 대회 날, 아래 줄은 접수. 접수는 날짜로 적고 남은 날은 따로 적는다(PC와 같은 말)
  const mdk = (k) => `${+k.slice(5, 7)}월 ${+k.slice(8, 10)}일`, rap5 = (x) => {
    const k = rst(x)[0], e = x.e ? diff(x.e) : null, o = x.o ? diff(x.o) : null;
    if (k === "end") return [x.d && diff(x.d) < 0 ? "끝난 대회" : "접수 마감", "", ""];
    if (k === "soon") return [o > 0 ? `접수 ${mdk(x.o)}부터` : `접수 오늘 ${x.oh}부터`, o > 0 ? `${o}일 뒤 시작` : "", ""];
    if (k === "open") return e == null ? ["접수 중", "", "op"] : e === 0 ? ["접수 오늘까지", "오늘 마감", "hot"] : [`접수 ${mdk(x.e)}까지`, `${e}일 남음`, e <= 7 ? "hot" : "op"];
    return [x.own ? "" : "접수일 미정", "", ""];
  }, ap5 = (x) => ((z) => z[0] ? `<span class="ap5"><span>${z[0]}</span>${z[1] ? `<i class="rcs ${z[2]}">${z[1]}</i>` : ""}</span>` : "")(rap5(x));
  window.RAP5 = rap5;
  const rrow = (x, f = "r5go", nr) => wide() ? rrow0(x, f, nr) : `<li class="rcd ${rst(x)[0] === "end" ? "dn" : ""}"><button ${a(f, RACES.indexOf(x))}><span class="rcb"><i class="rcd5">대회일</i>${x.nd > 1 ? "" : `<small>${x.pd ? x.pd.slice(2, 4) + "년 " : ""}${pd(x.d).getMonth() + 1}월</small>`}${x.nd ? '<b class="nd8">날짜<br>미정</b>' : `<b>${pd(x.d).getDate()}</b><small>${wd(x)}</small>`}</span><span class="rct"><b>${esc(nmr(x))}</b><small>${plc(x)}</small><span class="rcl">${f === "r5go" && nr === "mine" && (S.rk8 || {})[x.n] ? `<b class="r5mk">${kch({ k: [S.rk8[x.n]] })[0]}</b>${x.t ? `<span>${N5.ck(x.t)} 출발</span>` : ""}` : kn8(x)}</span>${ap5(x)}</span></button></li>`;
  const rrow0 = (x, f = "r5go", nr) => `<li class="${rst(x)[0] === "end" ? "dn" : ""}"><button ${a(f, RACES.indexOf(x))}><span class="f1"><b>${esc(nmr(x))}</b><small>${rsm(x)}</small></span>${nr ? `<span class="r5dn">${val(dt(x), wd(x))}<i>D-${diff(x.d) || "DAY"}</i></span>` : val(dt(x), wd(x))}</button></li>`;
  const crow = (c, t, f = "c5go") => `<li><button ${a(f, COURSES.indexOf(c))}><span class="f1"><b>${esc(nmc(c))}</b><small>${csm(c, t)}</small></span>${val(kc(X().rkm9(c) * (t ? lap0(c) : 1)), "km")}</button></li>`;
  A.r5go = (i) => go("race", { i: +i });
  A.c5go = (i) => {
    const c = COURSES[+i];
    go("crs", { i: +i, n: lap0(c) });
  };
  let pk = "";
  const ui = () => {
    const b = E("r5b");
    if (!b) return;
    const s = Q(), R2 = R_(), mx = E("mx"), L = X().VL();
    mx.classList.toggle("sel", s.sel != null);
    let h;
    if (s.sel != null) {
      const x = (R2 ? RACES : COURSES)[s.sel];
      h = `<ul class="t5l">${R2 ? rrow(x) : crow(x, x === tc && !!td())}</ul>`;
    } else if (!R2 && !M9.cl) h = '<div class="r5n"><span>코스를 불러와요</span></div>';
    else {
      const nx = R2 && nrx(L), z = L.length ? "" : X().zero().replace(/^<b>.*?<\/b>/, "");
      h = `<div class="r5n"><button id="mxhb" ${L.length ? a("pan5c", 1) : "disabled"} aria-label="${wn()} ${L.length}개, 목록 보기">${nx ? `<span class="r5nr"><b>${esc(nmr(nx))}</b><span>${wn()} ${L.length.toLocaleString()}개</span></span><em>${wide() ? dt(nx) : dt(nx).replace(/[월일]/g, "<small>$&</small>")}</em>` : `<b>${L.length.toLocaleString()}</b><span>${wn()}</span>`}${L.length ? ic("up", 20) : ""}</button>${z}</div>`;
    }
    if (b._h !== h) {
      b._h = h;
      b.innerHTML = h;
      // 이름이 두 줄이면 글을 한 단계 줄여 카드 안에(551)
      const n = b.querySelector(".r5nr>b");
      if (n && n.offsetHeight > 30) n.parentElement.classList.add("l2");
    }
    {
      const e = mx.querySelector(".r7mm .rg7p span");
      if (e && window.RG7) {
        const t = RG7.lab();
        if (e.textContent !== t) {
          e.textContent = t;
          e.parentNode.setAttribute("aria-label", `지역 ${t}, 변경`);
        }
      }
    }
    const n = s.s ? E("r5h") : null;
    const hb = E("r5h"), bh = hbt();
    if (hb && hb._h !== bh) {
      hb._h = bh;
      hb.innerHTML = bh;
    }
    const o = BAR9.get() + b.offsetHeight;
    mx.style.setProperty("--bh", o + "px");
    panel();
  };
  IC.up = IC.up || "M6 15l6-6 6 6";
  A.pan5c = (k) => {
    const s = Q();
    k = +k;
    if (s.sel != null) A.mxo(-1);
    s.s = s.s === k ? 0 : k;
    if (s.s !== 1) s.only = null;
    pk = "";
    n40 = 40;
    X().cnt();
  };
  let n40 = 40;
  const pv = (L, v, f, no) => `<div class="k5v hs r5q">${L.map(([k, n]) => {
    const o = Array.isArray(v) ? v.includes(k) : v === k;
    return `<button class="${o ? "on" : ""}" aria-pressed="${o}" ${no && no(k) && !o ? "disabled" : ""} ${a(...f, k)}>${n}</button>`;
  }).join("")}</div>`;
  const LN = [["0,11", "전체"], ["0,4", "3km 이하"], ["4,6", "3 ~ 5km"], ["6,9", "5 ~ 10km"], ["9,11", "10km 이상"]].map(([k, n]) => [k, n]);
  const LQ = { "0,11": [0, 11], "0,4": [0, 3], "4,6": [3, 5], "6,9": [5, 8], "9,11": [8, 11] };
  const flt = () => {
    const s = Q(), W = X().WL(), K = new Set(W.map((z) => z[0])), wl = [...W.filter((z) => z[0] !== "all").map(([k, n]) => [k, n.replace(/^.*에?서 (?=\d)/, "") + (k[0] === "r" ? " 이내" : "")]), ...SDN.filter((k) => !K.has("sd:" + k)).map((k) => ["sd:" + k, k]), ["all", "전국"]];
    if (!s.w) wl.unshift([null, "지금 화면"]);
    const g = (t, b) => `<div class="r5f"><small>${t}</small>${b}</div>`;
    if (R_() && !wide() && window.RG7) return g("접수", pv([[0, "전체"], [1, "접수 중"]], +s.op, ["set5c", "op"]));
    if (R_()) {
      const hv = new Set(X().RI().filter((x) => X().okr(x, s, "mo")).map((x) => x.d.slice(0, 7))), ms = [...new Set(X().RI().map((x) => x.d.slice(0, 7)))].sort();
      return g("지역", pv(wl, s.w, ["set5c", "w"])) + g("접수", pv([[0, "전체"], [1, "접수 중"]], +s.op, ["set5c", "op"])) + g("종목", pv(RKN.map(([k, n]) => [k, k === "all" ? "전체" : n]), s.f, ["set5c", "f"])) + g("시기", pv([["all", "전체"], ...ms.map((m) => [m, +m.slice(5) + "월"])], s.mo, ["set5c", "mo"], (k) => k !== "all" && !hv.has(k)));
    }
    const lk = Object.keys(LQ).find((k) => LQ[k][0] === s.lo && LQ[k][1] === s.hi);
    return g("지역", pv(wl, s.w, ["set5c", "w"])) + g("코스 종류", pv([["", "전체"], ...X().FX.slice(0, 5).map((f) => [f[0], f[2]])], s.fx.some((k) => "wptmb".includes(k)) ? s.fx : [""], ["set5c", "k"])) + g("거리", pv(LN, lk || "", ["set5c", "len"])) + g("조건", pv(X().FX.slice(5).map((f) => [f[0], f[2]]), s.fx, ["set5c", "x"]));
  };
  A.clr5 = () => {
    const s = Q();
    s.only = null;
    s.sel = null;
    if (R_()) Object.assign(s, { op: 0, mo: "all", f: "all" });
    else Object.assign(s, { fx: [], lo: 0, hi: 11 });
    pk = "";
    X().cnt();
    if (!X().VL().length) {
      const w = X().WL().find((z) => z[0] !== "all" && z[0] !== s.w);
      A.set5c("w", w ? w[0] : "all");
    } else X().ask();
  };
  A.set5c = (k, v) => {
    const s = Q();
    s.only = null;
    s.sel = null;
    if (k === "w") {
      if (v === "null" || !v) return;
      s.w = v;
      X().go9(v);
    } else if (k === "op") s.op = +v;
    else if (k === "len") {
      [s.lo, s.hi] = LQ[v];
    } else if (k === "k") s.fx = [...v ? [v] : [], ...s.fx.filter((z) => !"wptmb".includes(z))];
    else if (k === "x") s.fx = s.fx.includes(v) ? s.fx.filter((z) => z !== v) : [...s.fx, v];
    else s[k] = v;
    pk = "";
    n40 = 40;
    X().cnt();
    X().ask();
  };
  const bar7 = () => {
    const s = Q(), kn = (RKN.find((z) => z[0] === s.f) || [])[1];
    return `<div class="f7b r7b">${RG7.btn("f7p on")}<button class="f7p ${s.mo !== "all" ? "on" : ""}" ${a("r7m")}><span>${s.mo !== "all" ? +s.mo.slice(5) + "월" : "시기"}</span>${ic("down", 15)}</button><button class="f7p ${s.f !== "all" ? "on" : ""}" ${a("r7k")}><span>${s.f !== "all" ? kn : "종목"}</span>${ic("down", 15)}</button></div>`;
  };
  const sh7 = (t, k, L) => sheet(`<div class="p"><h2 class="h2">${t}</h2><div class="rg7g">${L.map(([v, n, no]) => `<button class="${Q()[k] === v ? "on" : ""}" ${no ? "disabled" : ""} ${a("r5fs", k, v)}>${n}</button>`).join("")}</div></div>`);
  A.r7m = () => {
    const s = Q(), hv = new Set(X().RI().filter((x) => X().okr(x, s, "mo")).map((x) => x.d.slice(0, 7))), ms = [...new Set(X().RI().map((x) => x.d.slice(0, 7)))].sort();
    sh7("시기", "mo", [["all", "전체"], ...ms.map((m) => [m, +m.slice(5) + "월", !hv.has(m)])]);
  };
  A.r7k = () => sh7("종목", "f", RKN.map(([k, n]) => [k, k === "all" ? "전체" : n]));
  A.r5fs = (k, v) => {
    closeSheet();
    A.set5c(k, v);
  };
  const panel = () => {
    panel_();
    if (!wide() && window.C218 && C218.aft) C218.aft();
  }, panel_ = () => {
    const e = E("r5p");
    if (!e) return;
    const s = Q(), R2 = R_(), L = X().VL();
    e.hidden = !s.s;
    E("mx").classList.toggle("pan", !!s.s);
    if (!s.s) {
      pk = "";
      e.innerHTML = "";
      return;
    }
    const key = [s.s, FT.t, s.w, s.s === 3 ? window.C218 && C218.key() : "", L.length, L[0] && L[0].n, n40, s.op, s.mo, s.f, s.fx, s.lo, s.hi].join();
    if (key === pk) return;
    const nw = pk === "";
    pk = key;
    const sx = [...e.querySelectorAll(".r5q")].map((q) => q.scrollLeft), st = e.querySelector(".r5s"), y = st ? st.scrollTop : 0, hd = (b, t, i, l, act) => `<div class="r5hd"><h1>${b}<small>개</small></h1><span class="f1">${t}</span><button class="ib r5c" aria-label="${l}" ${act}>${ic(i, 24)}</button></div>`, seg = R2 && !wide() && window.C218;
    if (s.s === 3 && seg) e.innerHTML = C218.html();
    else if (s.s === 2) e.innerHTML = hd(L.length.toLocaleString(), wn(), "x", "닫기", a("pan5c", 0)) + `<div class="r5s">${flt()}</div><div class="r5ft">${L.length ? `<button class="k5go" ${a("pan5c", 0)}>${wide() ? "지도 보기" : wn() + " " + L.length.toLocaleString() + "개 보기"}</button>` : `<button class="k5go" ${a("clr5")}>필터 초기화</button>`}</div>`;
    else {
      let M = [...L], t = null;
      if (R2) M.sort(wide() ? (p, q) => p.d < q.d ? -1 : 1 : srt);
      else {
        const p = X().me();
        t = best(M);
        const f = (c) => c === t ? -1 : p ? X().kmn9(c, p) : 0;
        M = M.map((c) => [f(c), c]).sort((p2, q) => p2[0] - q[0]).map((z) => z[1]);
      }
      if (seg) n40 = 999;
      const nr0 = R2 ? nrx(M) : null; // 한 번만 찾는다(줄마다 찾으면 290개 × 290번)
      e.innerHTML = (seg ? C218.head(L.length, wn(), 1) + C218.strip(M, s.only) : hd(L.length.toLocaleString(), wn(), "map", "지도 보기", a("pan5c", 0))) + (R2 && !wide() && window.RG7 && !seg ? bar7() : "") + `<div class="r5s ${seg ? "l218" : ""}"><ul class="t5l">${R2 && !wide() && !M.length ? C218.none() : ""}${M.slice(0, n40).map((c, i, z) => R2 ? (!wide() && (!i || z[i - 1].d.slice(0, 7) !== c.d.slice(0, 7)) ? `<li class="r7mh" data-m="${c.d.slice(0, 7)}">${c.d.slice(0, 4) !== String(T0.getFullYear()) ? c.d.slice(0, 4) + "년 " : ""}${+c.d.slice(5, 7)}월</li>` : "") + rrow(c, "r5go", c === nr0) : crow(c, c === t)).join("")}</ul>${M.length > n40 ? `<button class="t5e" ${a("mor5c")}>더 보기</button>` : ""}</div>`;
    }
    const qs = [...e.querySelectorAll(".r5q")];
    qs.forEach((q, i) => {
      if (nw) {
        const o = q.querySelector(".on");
        if (o) q.scrollLeft = o.offsetLeft - (q.clientWidth - o.offsetWidth) / 2;
      } else q.scrollLeft = sx[i] || 0;
    });
    const t2 = e.querySelector(".r5s"), vk = seg ? s.s === 3 ? "3" + C218.key().slice(0, 7) : [s.s, s.w, s.f, s.mo].join() : "";
    if (t2 && !nw && (!seg || vk === pvk8)) t2.scrollTop = y;
    pvk8 = vk;
  };
  let pvk8 = "";
  A.mor5c = () => {
    n40 += 40;
    panel();
  };
  let ls5 = null;
  {
    const o = A.r5go, c = A.c5go, keep = (f) => (...q) => {
      const e = E("r5p") && E("r5p").querySelector(".r5s"), s = Q();
      if (e && s.s === 1) ls5 = { t: FT.t, y: e.scrollTop, n: n40, st: { ...s }, M: { x: X().M.x, y: X().M.y, z: X().M.z } };
      return f(...q);
    };
    A.r5go = keep(o);
    A.c5go = keep(c);
    A.r5gc = (i) => {
      ls5 = { t: "race", y: (E("r5p") && E("r5p").querySelector(".r5s") || {}).scrollTop || 0, n: n40, st: { ...Q() }, M: { x: X().M.x, y: X().M.y, z: X().M.z } };
      go("race", { i: +i });
    };
    const b = A.back;
    A.back = (...q) => {
      const p = ls5, w = cur().n;
      const r = b(...q);
      if (p && /^(race|crs)$/.test(w) && cur().n === "find" && FT.t === p.t) {
        ls5 = null;
        let k = 0;
        const go_ = () => {
          const s = Q();
          if (!E("r5p") || !X()) {
            if (k++ < 40) setTimeout(go_, 60);
            return;
          }
          if (p.st) Object.assign(s, p.st);
          if (p.M) {
            const m = X().M;
            if (Math.abs(m.x - p.M.x) + Math.abs(m.y - p.M.y) > 1e-9 || m.z !== p.M.z) Object.assign(m, p.M), X().ask();
          }
          s.s = p.st && p.st.s === 3 ? 3 : 1;
          n40 = p.n;
          pk = "";
          X().cnt();
          panel();
          const e = E("r5p").querySelector(".r5s");
          if (e && e.scrollHeight > p.y) e.scrollTop = p.y;
          else if (k++ < 40) setTimeout(go_, 60);
        };
        go_();
      }
      return r;
    };
  }
  window.RC5 = { li47: (...q) => li47(...q), nmr: (x) => nmr(x), rkd: (k) => rkd(k), rrow, my, wn, bar7: () => bar7(), kick: () => {
    pk = "";
    panel();
  }, scr, top: () => {
      const e = E("mx") && E("mx").querySelector(".r5t");
      return (e ? TOP9.get(e) : 112) + 4;
    }, pins, hit, pal, ui };
  {
    const o = Mn.find;
    Mn.find = (v, ...z) => {
      if (!wide()) {
        cur().stay = () => {
          const s = X() && Q();
          if (cur().n === "find" && E("r5p") && s.sel != null) {
            A.mxo(-1);
            return true;
          }
          if (cur().n === "find" && FT.t === "course" && E("r5p")) {
            const q = E("q12f");
            if (q && !q.hidden || s.s === 1) {
              A.pan5c(0);
              return true;
            }
            return false;
          }
          if (cur().n === "find" && E("r5p") && (s.s === 2 || !s.s && s.l218)) {
            s.only = null;
            s.s = s.s === 2 && !s.l218 ? 0 : s.l218 || 1;
            pk = "";
            X().cnt();
            X().ask();
            return true;
          }
          return false;
        };
        tk = pk = "";
      }
      return o(v, ...z);
    };
  }
  let pre = {};
  {
    const o = A.mxo;
    A.mxo = (i, ...z) => {
      if (wide() || !E("r5b")) return o(i, ...z);
      const s = Q(), t = FT.t, M = X().M;
      if (+i >= 0) {
        if (s.sel == null) pre[t] = { w: s.w, x: M.x, y: M.y, z: M.z };
        return o(i, ...z);
      }
      o(i, ...z);
      const v = pre[t];
      if (v) {
        pre[t] = null;
        s.w = v.w;
        X().fly({ x: v.x, y: v.y, z: v.z });
        setTimeout(X().keep, 500);
      }
    };
  }
  const top = (r = "") => `<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"></span>${r}</div>`, row = (b, s, r, act = "") => `<li>${act ? `<button ${act}>` : '<div class="r5w">'}<span class="f1"><b>${b}</b>${s ? `<small>${s}</small>` : ""}</span>${r || ""}${act ? "</button>" : "</div>"}</li>`;
  const rkd = (k) => {
    if (/트레일/.test(k)) return 21;
    const v = /풀|full/i.test(k) ? 42 : /하프|half/i.test(k) ? 21 : parseFloat(k) || 10;
    return v < 7.5 ? 5 : v < 15.5 ? 10 : v < 31 ? 21 : 42;
  }, kl = (k) => kch({ k: [k] })[0], won = (v) => v.toLocaleString() + "원";
  // 올해 값이 비면 지난 대회 값에 해를 붙여 보인다. 제한 시간은 그 종목 것만.
  const oy = (y) => y ? y + "년 " : "지난 대회 ", olim = (x, K) => {
    const L = (x.m || []).slice(1), z = L.find((q) => q[0].replace(/^트레일/, "") === String(K).replace(/^트레일/, ""));
    return z ? `${x.m[0] ? x.m[0] + "년 " : ""}제한 시간 ${[z[1] >= 60 && Math.floor(z[1] / 60) + "시간", z[1] % 60 && z[1] % 60 + "분"].filter(Boolean).join(" ")}` : "";
  };
  const li47 = (t, v, act = "") => `<li>${act ? `<button ${act}>` : "<div>"}<b>${t}</b><span>${v}</span>${act ? "</button>" : "</div>"}</li>`;
  const oR = R.race;
  R.race = (p) => {
    const x = RACES[p.i];
    if (wide() || !x) return oR(p);
    const i = +p.i, [k, st] = rst(x), op = k === "open", d = pd(x.d), D = diff(x.d), f = x.f || {}, m = my(x), j = Math.max(0, Math.min(p.k ?? (wide() ? 0 : RC8.def(x)), x.k.length - 1)), K = x.k[j], nt = (S.rn || []).includes(x.n), nm = nmr(x), go = K && window.CS8 ? CS8.start(i, K) : null, to = go || x.px && x.at;
    // 말씀 476: 이름, 날짜, D-day가 위. 접수, 참가비, 종목은 한 줄. 대회장 줄에 길찾기.
    const lm = K ? olim(x, K) : "", ed = op && x.e ? `${+x.e.slice(5, 7)}월 ${+x.e.slice(8, 10)}일까지` : "", hk = !K && x.h && x.h.k, hl = hk ? hk.map((q) => [kl(q), olim(x, q).replace(/^.*제한 시간 /, "")]).filter((q) => q[1]).map((q) => q.join(" ")) : [];
    const F3 = [op ? ["접수" + (x.e ? diff(x.e) ? `, ${diff(x.e)}일 남음` : ", 오늘 마감" : ""), ed || "접수 중", x.e && diff(x.e) <= 7] : k === "soon" ? st.startsWith("오늘") ? ["접수 시작", st.replace(" 접수", ""), 1] : ["접수 시작", `${+x.o.slice(5, 7)}월 ${+x.o.slice(8, 10)}일`] : ["접수", k === "end" ? "마감" : st.replace(/^접수 /, "")], K && f[K] && ["참가비", won(f[K])], K && (x.k.length < 2 || !f[K]) && ["종목", kl(K)], lm && [lm.replace(/제한 시간 .*/, "제한 시간"), lm.replace(/^.*제한 시간 /, "")]].filter(Boolean);
    const dy = x.nd ? x.pd ? `지난 대회</b><b>${+x.pd.slice(0, 4)}년 ${+x.pd.slice(5, 7)}월 ${+x.pd.slice(8)}일` : x.nd > 1 ? "날짜 추후 공지" : d.getMonth() + 1 + "월 중" : `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`, tm = !x.nd && x.t ? N5.ck(x.t) : x.h && x.h.t && !x.t ? oy(x.h.y) + "출발 " + N5.ck(x.h.t) : "", vn = esc(x.v ? x.v.replace(/\s*\(.*\)/, "") : x.h && x.h.v ? oy(x.h.y) + x.h.v : "");
    return `<section class="k5 st5 wk5 t5 rc5r r47">${PG5.bk(1, { dist: K ? rkd(K) : 10 })}${top(x.nd && !m ? "" : `<button class="ib r5ht ${m ? "on" : ""}" aria-label="내 대회에 추가" aria-pressed="${m}" ${a("rfav", i)}>${ic("heart", 24, m)}</button>`)}<div class="r5hh"><h2 class="${nm.length > 12 ? "s" : ""}">${esc(nm)}</h2><div class="r47d"><p>${x.nd ? "" : "<small>대회일</small>"}<b>${dy}</b>${tm ? `<b>${tm}</b>` : ""}</p><h1 class="${x.nd || D < 0 ? "nd8" : ""}">${x.nd ? "날짜 미정" : D < 0 ? "끝난 대회" : D ? "D-" + D : "오늘"}</h1></div></div>${x.k.length > 1 ? `<div class="k5v hs r5q r5ks">${x.k.map((q, n) => `<button class="${n === j ? "on" : ""}" aria-pressed="${n === j}" ${a("kd5c", n)}>${kl(q)}</button>`).join("")}</div>` : ""}<div class="r47f">${F3.map(([q, v, h]) => `<p class="${h ? "h" : ""}"><small>${q}</small><b>${v}</b></p>`).join("")}</div><ul class="r47l"><li class="v"><button ${a("see5c", i)}><b>${vn || plc(x)}</b>${vn ? `<small>${plc(x)}</small>` : ""}</button>${to ? `<a class="r47g" href="${MP10.nvu(to[0], to[1], go ? nm + " " + go[2] : x.v || x.n, 9)}" target="_blank" rel="noopener" aria-label="${go ? esc(nm) + " " + go[2] : vn || plc(x)}, 네이버 지도 길찾기">${go ? "출발점 " : ""}길찾기</a>` : ""}</li>${hk ? li47(oy(x.h.y) + "종목", (hk.length < 5 ? kch({ k: hk.slice(0, 4) }) : hk.map(kl)).join(", ")) + (hl.length ? li47(oy(x.m && x.m[0] || x.h.y) + "제한 시간", hl.join(", ")) : "") : ""}</ul><div class="r5ft">${wide() ? rpok(x) ? `<button class="k5go gh" ${rmine(x) ? a("rgop") : a("rprog", i)}>${rmine(x) ? "내 훈련" : "훈련 짜기"}</button>` : "" : RC8.btn(x, i, j)}${!wide() && k === "tbd" && x.url && !x.own ? `<button data-one class="k5go nt" ${a("apply", 1, i)}>공식 사이트</button>` : ""}${x.own || !wide() && (k === "tbd" || op && !x.u) ? "" : `<button data-one class="k5go ${op ? "" : "nt"}" ${a("apply", op ? 1 : 0, i)}>${op ? "참가 신청" : nt ? "알림 켜짐" : k === "end" ? "내년에 알림" : "접수 알림"}</button>`}</div></section>`;
  };
  A.kd5c = (n) => {
    const p = cur().p;
    p.k = +n;
    const y = view().querySelector(".r5ks"), l = y ? y.scrollLeft : 0;
    re();
    const z = view().querySelector(".r5ks");
    if (z) z.scrollLeft = l;
  };
  let se5 = 0;
  {
    const b = A.back;
    A.back = (...q) => {
      if (se5 && cur().n === "find" && !wide()) {
        const i = se5.i;
        se5 = 0;
        const s = X() && Q();
        if (s) s.sel = null;
        tabgo("find", "find", { t: "race" });
        return go("race", { i });
      }
      return b(...q);
    };
    document.addEventListener("click", (e) => {
      if (se5 && !e.target.closest('[data-a="back"]')) se5 = 0;
    }, true);
  }
  A.see5c = (i) => {
    setTimeout(() => se5 = { i: +i }, 60);
    FT.t = "race";
    const s = X().Q.race;
    s.s = 0;
    s.sel = +i;
    s.only = null;
    tabgo("find", "find", { t: "race" });
    setTimeout(() => A.mxo(+i), 350);
  };
  const oC = R.crs, oCM = Mn.crs;
  R.crs = (p) => {
    const c = COURSES[p.i];
    if (wide() || !c) return oC(p);
    const i = +p.i;
    M9.cu(c);
    if (p.n == null) p.n = lap0(c);
    const n = c.l ? p.n : 1, km = +(X().rkm9(c) * n).toFixed(1), m = min5(c, km), T = td(), y = T && T.crs === i, fa = [c.l ? n > 1 ? n + "바퀴" : "한 바퀴" : "왕복", c.t9 & 1 && "평지", (c.t9 & 2 || c.lt) && "야간 조명", (c.t9 & 4 || c.wc) && "화장실"].filter(Boolean), nr = (M9.cl || []).filter((x) => x !== c && CG(x.k) === CG(c.k)).map((x) => [Math.hypot(x.cx - c.cx, x.cy - c.cy), x]).sort((p2, q) => p2[0] - q[0]).slice(0, 4).map((z) => z[1]);
    return `<section class="k5 st5 wk5 t5 rc5c"><button class="r5cv" aria-label="지도에서 보기" ${a("mxsee", i)}><canvas id="mxcv"></canvas><i class="r5g"></i></button>${top()}<span class="r5os">© OpenStreetMap</span><div class="r5hh"><p class="r5st">${[kind(c), [c.s9, c.c].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</p><h2 class="${c.n.length > 12 ? "s" : ""}">${esc(c.n)}</h2><div class="r5km"><h1>${kc(km)}<small>km</small></h1>${c.l ? `<span class="f1"></span><button class="ib r5c" aria-label="한 바퀴 줄이기" ${n < 2 ? "disabled" : ""} ${a("lap5c", -1)}>${ic("minus", 24)}</button><button class="ib r5c" aria-label="한 바퀴 늘리기" ${a("lap5c", 1)}>${ic("plus", 24)}</button>` : ""}</div><p class="r5fa">${fa.join(", ")}</p></div><div class="r5ft"><button class="k5go gh" ${a("add5c", i)}>코스 저장</button><button class="k5go" ${a("cbeg", i, m)}>${ic("play", 20, 1)}시작, ${m < 120 ? m + "분" : hm(m)}</button></div><ul class="t5l">${T ? row(y ? "오늘 훈련에 추가됨" : "오늘 훈련에 추가", `${TERM9(T)} ${hm(T.m)}`, ic(y ? "check" : "plus", 22), a("mxat", i)) : ""}${row("이 코스로 정모 만들기", "", ic("right", 20), a("cjm", i))}</ul><div id="mxph">${c.ph ? `<img class="r5ph" src="${c.ph}" alt="${esc(c.n)}">` : ""}</div>${nr.length ? `<h2>비슷한 코스</h2><ul class="t5l">${nr.map((x) => crow(x)).join("")}</ul>` : ""}</section>`;
  };
  A.lap5c = (d) => {
    const p = cur().p;
    p.n = Math.max(1, Math.min(99, (p.n || 1) + +d));
    const y = view().querySelector(".rc5c");
    const t = y ? y.scrollTop : 0;
    re();
    const z = view().querySelector(".rc5c");
    if (z) z.scrollTop = t;
  };
  A.add5c = (i) => {
    const c = COURSES[+i], n = cur().p.n || 1;
    T9.add9("run", "이지런", Math.max(10, Math.min(180, min5(c, X().rkm9(c) * (c.l ? n : 1)))), { crs: +i });
  };
  Mn.crs = (v, p) => {
    if (wide()) return oCM(v, p);
    const cv = E("mxcv"), c = COURSES[p.i];
    if (!cv || !c) return;
    M9.cu(c);
    const w = cv.clientWidth, h = cv.clientHeight, b = c.b, t = 112, bt = h - 70, z = Math.min(15.8, 15 + Math.log2(Math.min((w - 90) / Math.max(20, b[2] - b[0]), (bt - t - 36) / Math.max(20, b[3] - b[1])))), k = 2 ** (z - 15), V = { x: c.cx, y: c.cy + (h / 2 - (t + bt) / 2) / k, z, w, h }, f = () => {
      if (!cv.isConnected) return;
      M9.draw(cv, V, { P: pal(), vx: [0, w], me: ((q) => q && (q.y - V.y) * k + h / 2 > t && [q.x, q.y, q.g])(X().me()), mk: { paint: (g2) => one(g2, c, (x) => (x - V.x) * k + w / 2, (y) => (y - V.y) * k + h / 2, pal().h) }, box: [[0, 0, w, t], [0, bt + 10, w, h]] });
      if (M9.need(V)) setTimeout(f, 120);
    };
    Promise.all([M9.load(), M9.dongs()]).then(f);
    M9.courses().then(() => {
      if (cv.isConnected && c.s9 && !v.querySelector(".rc5c>h2") && !Mn.crs.d) {
        Mn.crs.d = 1;
        re();
        Mn.crs.d = 0;
      }
    });
    const g = RGK[c.s9 || ""];
    if (!c.ph && g && !CLD[g]) cload(g).then(() => {
      const e = E("mxph");
      if (c.ph && e) e.innerHTML = `<img class="r5ph" src="${c.ph}" alt="${esc(c.n)}">`;
    }).catch(() => {
    });
  };
  const oY = R.myrace;
  R.myrace = (p) => {
    if (wide()) return oY(p);
    const L = RL().filter(my), x = L.find((q) => !q.nd) || L[0], i = x && RACES.indexOf(x);
    if (!x) {
      const N = RL().filter((q) => rst(q)[0] === "open").map((q) => [rkm(q), q]).sort((p2, q) => p2[0] - q[0]).slice(0, innerHeight < 700 || big() ? 3 : 4).map((z) => z[1]).sort((p2, q) => p2.d < q.d ? -1 : 1);
      return `<section class="k5 st5 wk5 t5 rc5y">${PG5.bk(1, { dist: 42 })}${tabs("mine")}<div class="r5hh"><h2>첫 대회</h2><p class="r5fa">지금 접수 중</p></div><ul class="t5l">${N.map((q) => rrow(q)).join("")}</ul><div class="r5ft"><button class="k5go" ${a("torace")}>대회 찾기</button></div></section>`;
    }
    const K = x.k.find((k) => !/트레일/.test(k)) || x.k[0];
    return `<section class="k5 st5 wk5 t5 rc5y">${PG5.bk(1, { dist: K ? rkd(K) : 10 })}${tabs("mine")}<button class="r5hh" ${a("r5go", i)}><span class="r5st ${rst(x)[0] === "open" ? "op" : ""}">${[(dt(x) + " " + wd(x)).trim(), plc(x)].join(", ")}</span><h1${x.nd ? ' class="nd8"' : ""}>${x.nd ? "날짜 미정" : diff(x.d) ? "D-" + diff(x.d) : "오늘"}</h1><h2>${esc(nmr(x))}</h2>${wide() ? "" : `<span class="rcl r5hl">${(S.rk8 || {})[x.n] ? `<b class="r5mk">${kch({ k: [S.rk8[x.n]] })[0]}</b>` : kn8(x)}${x.t ? `<span>${N5.ck(x.t)} 출발</span>` : ""}</span>${ap5(x)}`}</button><ul class="t5l">${L.filter((q) => q !== x).map((q) => rrow(q, "r5go", "mine")).join("")}</ul><div class="r5ft"><button class="k5go gh" ${a("torace")}>더 찾기</button>${!wide() && x.nd ? "" : !wide() ? `<button class="k5go" ${a("pv8", i)}>계획 보기</button>` : rmine(x) ? `<button class="k5go" ${a("rgop")}>내 훈련 보기</button>` : rpok(x) ? `<button class="k5go" ${a("rprog", i)}>훈련 짜기</button>` : `<button class="k5go" ${a("r5go", i)}>대회 보기</button>`}</div></section>`;
  };
  for (const k of ["cfs", "reg", "mxd", "mxln"]) {
    const o = A[k];
    A[k] = (...z) => wide() || !E("r5p") ? o(...z) : Q().s === 2 ? 0 : A.pan5c(2);
  }
  const oF = R.mxfind;
  R.mxfind = (p) => wide() ? oF(p) : `<section class="k5 st5 wk5 t5 rc5f">${PG5.bk(1, { dist: 10 })}${oF(p)}</section>`;
})();
document.addEventListener("scroll", (e) => {
  const t = e.target;
  if (t && t.classList && t.classList.contains("r5s")) t.classList.toggle("sct", t.scrollTop > 2);
}, true);
