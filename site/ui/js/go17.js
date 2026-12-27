(() => {
  IC.swh = "M5 8h13l-3-3M19 16H6l3 3";
  const SV = { run: '<path d="M3 15.500c0-3 .6-6 1-7.500 1.200 1.300 3 1.300 4.200.2L10 6.800l5 5.200c1 .9 2.300 1.200 3.700 1.500 1.600.4 2.600 1.400 2.600 3v1.200H4.400c-.9 0-1.400-.6-1.400-1.400zM11 10l1.600-1.200M13 12l1.600-1.200"/>', gym: '<path d="M3 12h2M19 12h2M8 12h8M5 8.500v7M8 6.500v11M16 6.500v11M19 8.500v7"/>', up: '<path d="M6 12l6-6 6 6M6 18l6-6 6 6"/>', dn: '<path d="M6 6l6 6 6-6M6 12l6 6 6-6"/>' };
  const sv = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SV[n]}</svg>`;
  const BT = { m: 60, o: "r" }, G = { s: 0, o: null, ad: 0, row: "", kp: "l" }, N0 = () => {
    const d = kstNow();
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  }, SP = () => Math.max(60, 1440 - N0()), p2 = (v) => String(v).padStart(2, "0");
  const h12 = (v) => {
    const h = Math.floor(v / 60) % 24;
    return h % 12 || 12;
  };
  const per = (v) => {
    const h = Math.floor(v / 60) % 24;
    return h < 1 ? "밤" : h < 5 ? "새벽" : h < 12 ? "아침" : h < 18 ? "오후" : h < 21 ? "저녁" : "밤";
  };
  const clk = (v) => N5.ph() ? N5.ck(Math.floor(v / 60), Math.round(v) % 60) : `${h12(v)}:${p2(Math.round(v) % 60)}`, say = (v, q = 1) => {
    v = Math.round(v);
    if (N5.ph()) return N5.ck(Math.floor(v / 60), v % 60);
    return `${q ? per(v) + " " : ""}${h12(v)}시${v % 60 ? " " + v % 60 + "분" : ""}`;
  };
  const KY = [[0, "0a1030", "141d4a", "39417e"], [5, "141b46", "2b3270", "4b4a86"], [6.7, "2f3a78", "4e4a86", "6e4f80"], [6.71, "b9c3ea", "f0cfc4", "fff1e6"], [7.8, "9db8e6", "f5cdb4", "fff4ea"], [9, "8fc0ec", "cbe3f7", "ffffff"], [15.6, "8fc0ec", "cbe3f7", "ffffff"], [16.9, "a9bbe2", "f7cfae", "fff4ea"], [16.91, "3d4088", "6f4f8e", "96507a"], [18.4, "131a4a", "222b63", "3f4384"], [21, "0a1030", "141d4a", "39417e"], [24, "0a1030", "141d4a", "39417e"]];
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a2, b, t) => a2.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c.join()})`, lu = (c) => c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0), ct = (a2, b) => {
    const [x, y] = [lu(a2), lu(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const wat = (v) => {
    const h = Math.floor(v / 60);
    return W.find((x) => x.h === h) || W.at(-1) || NOWX;
  };
  const TN = { black: [["0b0c0e", 0.8], ["0b0c0e", 0.6]], poster: [["8fc6ff", 0.55, 1], ["1c1046", 0.6]] };
  function sky(v, raw) {
    const h = v / 60 % 24;
    let i = KY.findIndex((k) => k[0] > h) - 1;
    if (i < 0) i = KY.length - 2;
    const A2 = KY[i], B = KY[i + 1], t = (h - A2[0]) / (B[0] - A2[0]);
    let C = [1, 2, 3].map((j) => mix(rgb(A2[j]), rgb(B[j]), t));
    const dk = lu(C[0]) < 0.2;
    if (!raw && wet(wat(v)) && !inn()) C = C.map((c, j) => mix(c, dk ? [44, 54, 78] : [166, 178, 194], dk ? 0.35 : 0.55 - j * 0.12));
    const T = !raw && (TN[S.th] || THT[S.th] && THT[S.th].k);
    if (T) {
      const [z, q, w] = T[dk ? 1 : 0];
      C = C.map((c, j) => mix(c, w && j === 2 ? [255, 255, 255] : rgb(z), q));
    }
    return C;
  }
  const dark = (C) => Math.min(...C.map((c) => ct(c, [255, 255, 255]))) > Math.min(...C.map((c) => ct(c, [20, 22, 28])));
  const kind = (x) => x.k === "str" ? "gym" : "run", cc = (x) => `var(--${x.k === "str" ? "s" : x.k === "run" && x.id !== FREE_ ? { e: "e", l: "l", t: "t", f: "f", h: "f" }[lib(x.id).g] || "e" : "e"})`;
  const NW = () => nbr(), nb1 = () => newb() && !S.favs.includes(NW()), fnew = () => {
    if (HB.c !== "free" || HB.fn === TODAY || !newb()) return;
    HB.fn = TODAY;
    FRE.m = "f";
    FRE.f = NW();
    FRE.fm = 20;
    FRE.d = 3;
  };
  const kw = (x) => x.k === "str" ? "헬스" : x.id === FREE_ ? "자유" : { e: "편하게", l: "오래", t: "꾸준히", f: "빠르게", h: "언덕" }[lib(x.id).g] || "편하게";
  const reps = (x) => {
    if (x.k !== "run" || x.id === FREE_) return 0;
    const n = segs(x.id, x.m).filter((q) => "fth".includes(q.c)).length;
    return n > 1 && n < 9 ? n : 0;
  };
  const dsc = (x) => x.k === "str" ? hsub2(x) : x.k === "run" && x.id !== FREE_ ? window.EZ ? EZ.plain(lib(x.id), x.m) : phr(lib(x.id)) : "";
  const bwc = () => (WC.w ? WC.wm : 0) + (WC.c ? WC.cm : 0), bpl = () => {
    const L = lft();
    if (L.some((x) => x.rc)) return {};
    return { r: L.find((x) => x.k === "run" && x.id !== FREE_), s: L.find((x) => x.k === "str") };
  }, blo = () => Math.max(30, bwc() + 20), bhi = () => {
    const r = bpl().r;
    return r && isHd(r) ? Math.min(180, Math.max(blo(), bwc() + r.m + 60)) : 180;
  };
  const bdf = () => {
    const p = bpl();
    return p.r ? bwc() + p.r.m + (p.s ? p.s.m : 15) : PR.on ? 60 : 40;
  };
  const both = () => {
    const m = Math.min(bhi(), Math.max(blo(), BT.m)), W0 = m - bwc(), p = bpl(), R2 = p.r;
    let s = p.s ? Math.min(p.s.m, W0 - 10) : m < 45 ? 10 : m < 75 ? 15 : m < 120 ? 20 : 30, r = Math.max(10, W0 - s), x;
    s = W0 - r;
    if (R2 && isHd(R2)) {
      if (W0 - 10 >= R2.m) {
        r = R2.m;
        s = W0 - r;
        x = { ...R2, one: 1, pu: R2.u };
      }
    } else if (R2) {
      const z = newb() || /걷뛰기/.test(R2.id) ? shr(R2, r) : { id: R2.id, m: r };
      r = z.m;
      s = W0 - r;
      x = { ...R2, ...z, n: z.id, one: 1, pu: R2.u };
    }
    if (!x) {
      const z = newb() ? wrn(r, ctg()) : 0;
      if (z) {
        r = z.m;
        s = W0 - r;
      }
      const id = z ? z.id : r < 20 ? "짧은 이지런" : r <= 90 ? "이지런" : "롱런";
      x = { k: "run", id, n: id, m: r, one: 1 };
    }
    const ky = "both|" + s, h = p.s && p.s.m === s ? p.s : HSX.sw && HSX.sw.key === ky ? HSX.sw : hrun(s), y = { k: "str", key: ky, id: h.id, ...h.mv ? { mv: h.mv } : {}, n: SET(h.id).n, m: s, sub: hsub2({ id: h.id }), rd: SET(h.id).rd, one: 1, ...p.s ? { pu: p.s.u } : {} };
    return BT.o === "r" ? [x, y] : [y, x];
  };
  const lnow = () => {
    const L = lft(), N = L.filter((x) => !x.lt);
    return N.length ? N : L;
  }, items = () => HB.c === "day" ? lnow() : HB.c === "both" ? both() : HB.c === "str" ? [{ ...hsel(), one: 1, key: "str|" + (HSX.k || "") + "|" + HSX.m }] : [{ k: "free", n: FRE.m === "f" ? FRE.f : FRE.m === "d" ? `${fdn(FRE.d)} 달리기` : FRE.m === "n" ? "자유 러닝" : "달리기", m: FRE.m === "t" ? FRE.t : FRE.m === "f" ? FRE.fm : FRE.m === "d" ? Math.round(FRE.d * (pc("e")[0] + pc("e")[1]) / 120) : 0, about: FRE.m === "d", one: 1, ...FRE.m === "f" ? { k: "run", id: FRE.f } : {} }];
  const wc = (k) => {
    const sm = hsm(hsel());
    return won(k, sm) ? WC[k + "m"] : 0;
  };
  const total = () => items().reduce((s, x) => s + x.m, 0) + wc("w") + wc("c");
  const tm = (x) => /트레드밀|러닝머신/.test(x.id || ""), inx = (x) => x.k === "str" || !!Run.ind || tm(x), inD = () => lft().length > 0 && lft().every(inx);
  const inn = () => HB.c === "str" || (HB.c === "free" ? !!Run.ind || FRE.m === "f" && tm({ id: FRE.f }) : inD());
  const ga = () => S.goat == null ? null : S.gow && S.gow.c !== "day" || lft().length ? S.goat : null, gn = () => S.gow && S.gow.c !== "day" ? S.gow.n : "";
  const outs = () => {
    const L = items(), A2 = L.map((x) => !inx(x)), f = A2.indexOf(true), l = A2.lastIndexOf(true);
    if (f < 0) return [0, total(), 0];
    const at = (n) => wc("w") + L.slice(0, n).reduce((s, x) => s + x.m, 0), z = l < L.length - 1;
    return [f ? at(f) : 0, z ? at(l + 1) : total(), z && (L.slice(l + 1).some((x) => x.k !== "str") ? 2 : 1)];
  };
  const open_ = () => HB.c === "free" && FRE.m === "n";
  const empty = () => HB.c === "day" && !lft().length;
  function wsay(a2, b, op, part) {
    const L = W.map((x2) => ({ v: x2.h * 60, x: x2 })).filter((z) => z.v + 60 > N0()), wt = L.filter((z) => wet(z.x)), x = wat(a2), o = x.t == null ? [] : [`${x.t}도`], bad = dusty(x), kd = (z) => isn(z.x) ? "눈" : "비";
    const now = wt.find((z) => z.v <= a2 && z.v + 60 > a2), stop = (z) => wt.reduce((q, w) => w.v === q ? w.v + 60 : q, z.v + 60), nx = wt.find((z) => z.v >= (op ? a2 + 1 : b)), mid = op ? 0 : wt.find((z) => z.v > a2 && z.v < b), pv = wt.filter((z) => z.v + 60 <= a2).at(-1), st = wt.find((z) => z.v < (op ? a2 + 60 : b) && z.v + 60 > a2 && rlv(z.x)[1] > 2);
    if (bad) o.push(dwn(x));
    if (now) {
      const e = stop(now);
      o.push(`${kd(now)} ${e >= 1440 && e >= W.at(-1).h * 60 ? "밤새" : say(e, 0) + "까지"}`);
    } else if (mid) o.push(`${kd(mid)} ${say(mid.v, 0)}부터`);
    else if (nx && nx.v - a2 < 720) o.push(`${kd(nx)} ${say(nx.v, 0)}부터`);
    else if (pv && a2 - pv.v - 60 <= 300) o.push(isn(pv.x) ? "눈길" : x.t <= 0 ? "빙판 주의" : "젖은 길");
    if (o.length < 3 && x.w >= 4) o.push(x.w < 8 ? "바람 조금" : "강풍");
    if (st || bad) o.push("실내 추천");
    return [o.join(", "), !!(now || mid), !!st];
  }
  const head = () => {
    const a2 = N0() + G.s, T = total(), b = a2 + T;
    if (empty()) return !PR.on && !dne().length && !jml().length ? ["오늘<br><b>운동</b>", "", 0] : dne().length ? ["오늘<br><b>완료</b>", "", 0] : jml().length ? [`오늘<br><b>${jnm(jml()[0])}</b>`, "", 0] : ["오늘<br><b>휴식</b>", "", 0];
    const I = inn(), w = I ? [HB.c === "free" || HB.c === "day" && lft().some((x) => x.k !== "str") ? "실내" : "실내, 맨몸", 0] : (([p, q, z]) => wsay(a2 + p, open_() ? a2 + 60 : a2 + q, open_(), z))(outs());
    return [`${G.s ? per(a2) : "지금"} ${clk(a2)}${open_() ? "부터" : ` ~ ${clk(b)}`}<br><b>${open_() ? "자유 러닝" : (items().some((x) => x.about) ? "약 " : "") + hm(T)}</b>`, ...w];
  };
  const step = (f, n) => `<span class="ystp"><button aria-label="${n} 줄이기" ${a(...f, -1)}>${ic("minus", 20)}</button><button aria-label="${n} 늘리기" ${a(...f, 1)}>${ic("plus", 20)}</button></span>`;
  function wrow(k) {
    const v = wc(k), n = k === "w" ? "준비운동" : "마무리운동", on = G.row === k;
    return `<div class="yr ysm ${on ? "yon" : ""}" data-m="${v}"><span class="ytm"></span><button class="ycp ${v ? "yw" : "yno"}" aria-hidden="true" tabindex="-1" ${a("g17w", k)}>${sv(k === "w" ? "up" : "dn")}</button><div class="ynm"><button class="ybt" aria-expanded="${on}" ${a("g17w", k)}><b>${n}</b><span class="ymn">${v ? v + "분" : "없음"}</span></button>${on ? `<div class="ych">${[0, 5, 10, 15].map((m) => `<button class="${v === m ? "on" : ""}" aria-pressed="${v === m}" ${a("g17s", k, m)}>${m ? m + "분" : "없음"}</button>`).join("")}</div>` : ""}</div></div>`;
  }
  const hqs = (x) => {
    const S_ = SET(x.id), L = x.mv || S_.mv;
    return L.map((k) => ({ k, v: (S_.q || []).find((z) => z.k === k)?.v || sbase(k) }));
  };
  const hmvl = (x) => {
    if (x.k !== "str") return "";
    const q = hqs(x), sw = /^x\d/.test(x.id) || x.u;
    return `<div class="yml">${q.map((z, i) => {
      const o = G.sw === i;
      return `<div class="ymk"><span class="ymp">${m3(z.k)}</span><b>${MOVES[z.k].n}</b><span class="ymx">${z.v}${MOVES[z.k].hold ? "초" : "회"}${MOVES[z.k].side ? "씩" : ""}</span>${sw ? `<button class="${o ? "on" : ""}" aria-label="${MOVES[z.k].n} 바꾸기" aria-expanded="${o}" ${a("g17sw", i)}>바꾸기</button>` : ""}</div>${o ? `<div class="ywx3">${xlk(z.k, q.map((y) => y.k)).slice(0, 3).map((k) => `<button ${a("g17sp", i, k, x.u || "")}><span class="ymp">${m3(k)}</span><b>${MOVES[k].n}</b></button>`).join("")}</div>` : ""}`;
    }).join("")}</div>`;
  };
  A.g17hx = () => {
    G.hx = !G.hx;
    G.sw = null;
    G.row = "";
    hdraw();
  };
  A.g17sw = (i) => {
    G.sw = G.sw === +i ? null : +i;
    hdraw();
  };
  A.g17sp = (i, k, u) => {
    i = +i;
    G.sw = null;
    const x = items().find((z) => z.k === "str" && (z.u || "") === (u || ""));
    if (!x) return;
    const f = (x.u || x.pu) && Plan.find(x.u || x.pu);
    if (f && f[2].m === x.m) {
      const y = f[2], o2 = { ...y }, mv2 = (y.mv || SET(y.id).mv).slice();
      mv2[i] = k;
      if (/^x\d/.test(y.id) && !y.mv) {
        const p3 = xpar(y.id), vs2 = { ...p3.vs };
        delete vs2[p3.mv[i]];
        y.id = xstr(p3.m, p3.by, p3.g, mv2, vs2);
      } else y.mv = mv2;
      if (y.src === "p") y.hd = 1;
      dref();
      return toast("동작을 변경했어요", dun(() => {
        for (const q in y) delete y[q];
        Object.assign(y, o2);
      }));
    }
    const o = HSX.sw, p = xpar(x.id), mv = p.mv.slice(), vs = { ...p.vs };
    delete vs[mv[i]];
    mv[i] = k;
    HSX.sw = { key: x.key, id: xstr(p.m, p.by, p.g, mv, vs) };
    hdraw();
    toast("동작을 변경했어요", () => {
      HSX.sw = o;
    });
  };
  function irow(x, i, n) {
    const hx = x.k === "str" && x.one && G.hx, ex = x.k === "str" && x.one, on = G.o === x.u && !x.one, r = reps(x), o = x.u && hold_(x), km = x.k === "run" && x.id !== FREE_ && lib(x.id).km, d = "";
    return `<div class="yr yit ${on || hx ? "yon" : ""}" data-m="${x.m}" data-u="${x.u || ""}"><span class="ytm"></span><button class="ycp" style="--c:${cc(x)}" aria-hidden="true" tabindex="-1" ${ex ? a("g17hx") : x.one ? "" : a("g17o", x.u)}><em>${sv(kind(x), 21)}</em>${r ? `<u class="yrp">${"<i></i>".repeat(r)}</u>` : ""}</button><div class="ynm"><${x.one && !ex ? "div" : "button"} class="ybt" ${ex ? `aria-expanded="${!!hx}" ${a("g17hx")}` : x.one ? "" : `aria-expanded="${on}" ${a("g17o", x.u)}`}><b>${x.n}${x.src === "p" || x.must ? `<i class="ykk">${rday(x) ? "대회 " + x.rl : "프로그램"}</i>` : ""}${d ? `<small>${d}</small>` : ""}</b><span class="ymn">${o ? `<s>${o}</s> ` : ""}${x.m ? (x.about ? "약 " : "") + hm(x.m) : ""}</span>${x.k === "str" || !x.one ? `<i class="ymc">${ic("down", 17)}</i>` : ""}</${x.one && !ex ? "div" : "button"}>${on ? `<div class="ych">${km || rday(x) ? "" : step(["g17m", x.u], x.n)}${i ? `<button ${a("hfst", x.u)}>먼저</button>` : ""}<button ${a("item", x.u)}>${rday(x) ? "대회" : "자세히"}</button>${rday(x) ? "" : `<button ${a("g17d", x.u)}>빼기</button>`}${x.rc ? "" : ((d2) => d2 ? `<button ${a("g17to", x.u, d2)}>${dnm(d2)}로</button>` : "")(saf(x))}${x.src === "p" && !x.rc ? `<button ${a("g17sk", x.u)}>건너뛰기</button>` : ""}</div>` : ""}${on || hx ? hmvl(x) : ""}</div></div>`;
  }
  const drow = (x) => `<div class="yr ysm ydn"><span class="ytm"></span><span class="ycp yck">${ic("check", 19)}</span><div class="ynm"><button class="ybt" ${a("item", x.u)}><b>${x.n}<small>${xtx(x)}${x.dk ? `, ${x.dk}km` : ""}</small></b><span class="ymn">완료</span></button></div></div>`;
  const lng = () => {
    const a2 = iso(dadd(T0, -30));
    return Math.max(0, ...Object.keys(Plan.d).filter((k) => k >= a2 && k < TODAY).flatMap((k) => Plan.d[k].filter((x) => x.done && x.k === "run").map(dmin))) || 30;
  }, rtd = () => tdl().filter((x) => x.k === "run").reduce((s, x) => s + dmin(x), 0), rrm = () => Math.floor(lng() * 1.1 / 5) * 5 - rtd(), srm = () => 60 - tdl().filter((x) => x.k === "str").reduce((s, x) => s + dmin(x), 0);
  A.g24r = (v) => {
    v = +v;
    const e0 = exs(), sn = JSON.stringify(Plan.d), y = lft().filter((x) => x.k === "run").at(-1);
    if (y && y.id !== FREE_ && lib(y.id).g === "e" && !lib(y.id).km && y.m + v <= lib(y.id).b && (/걷뛰기/.test(y.id) || y.m + v <= ctg())) {
      y.m += v;
      if (y.src === "p") y.hd = 1;
    } else {
      const x = dput(TODAY, dnew("run", newb() ? v >= 20 ? NW() : "짧은 걷뛰기" : v >= 20 ? "이지런" : "짧은 이지런", v)), D = Plan.d[TODAY];
      D.splice(D.indexOf(x), 1);
      const i = D.findLastIndex((z) => z.k === "run" || z.done);
      D.splice(i + 1, 0, x);
    }
    g24z(`러닝 +${v}분`, sn, v, e0);
  };
  A.g24s = (v) => {
    v = +v;
    const e0 = exs(), sn = JSON.stringify(Plan.d), y = lft().find((x) => x.k === "str" && /^x\d/.test(x.id) && !x.mv && !SET(x.id).c && x.m + v <= 60);
    if (y) {
      y.id = xre(y.id, y.m + v);
      y.m += v;
      y.n = SET(y.id).n;
      y.rd = SET(y.id).rd;
      if (y.src === "p") y.hd = 1;
    } else dput(TODAY, dnew("str", hrun(v).id, v));
    g24z(`헬스 +${v}분`, sn, v, e0);
  };
  const exs = () => S.exs && S.exs.d === TODAY && S.exs.sig === JSON.stringify(tdl()) ? S.exs : null, g24z = (t, sn, v, e0) => {
    G.ad = 0;
    S.exs = { d: TODAY, sn: e0 ? e0.sn : JSON.stringify(JSON.parse(sn)[TODAY] || []), m: (e0 ? e0.m : 0) + v, sig: JSON.stringify(tdl()) };
    Plan.save();
    dref();
    hdraw();
    toast(t, () => {
      Plan.d = JSON.parse(sn);
      if (e0) S.exs = e0;
      else delete S.exs;
      Plan.save();
      dref();
      hdraw();
    });
  };
  const mrow = () => {
    const r = rrm(), q = srm(), ln = (c, k, n, L, f, no) => `<div class="ymr"><i style="--c:var(--${c})">${sv(k, 20)}</i><b>${n}</b>${L.length ? L.map((v) => `<button aria-label="${n} ${v}분 더하기" ${a(f, v)}>+${v}분</button>`).join("") : `<span>${no}</span>`}</div>`;
    return `<div class="yr ysm yad yon ymo" data-m="0"><span class="ytm"></span><div class="ynm">${ln("e", "run", "러닝", [10, 20, 30].filter((v) => v <= r), "g24r", "여기까지")}${ln("s", "gym", "헬스", [10, 20].filter((v) => v <= q), "g24s", "여기까지")}<div class="ych"><button ${a("g17a", "run")}>훈련 목록</button></div></div></div>`;
  };
  const saf = (x, at = TODAY) => {
    const i = PR.on && !pover() ? wkof(at) : -1, ks = (i >= 0 ? wkd(PR, i).filter((k) => k > TODAY) : D7().slice(1)).filter((k) => k !== at).sort((p, q) => (p < at) - (q < at) || (p < q ? -1 : 1)), H = (k) => k !== at && (Plan.d[k] || []).some((y) => isHd(y) || y.lg), own = HB.c === "free" && FRE.m === "f" && isHd({ k: "run", id: FRE.f, m: FRE.fm });
    const own_ = own, ok = (k, sw) => {
      const T = i >= 0 ? room(wT(PR, i)[dm(pd(k).getDay())]) : 999, L = Plan.d[k] || [];
      if (T < x.m || PR.on && offd(PR, k) || L.some((y) => y.done || y.must || isHd(y) || y.k === x.k && y.id === x.id && y.m >= x.m)) return 0;
      if (x.k === "str") return !L.some((y) => y.k === "str") && tdm(L) + x.m <= T;
      if (!sw && L.some((y) => y.k === "run")) return 0;
      if (isHd(x)) {
        if (own_ || rgap(k)) return 0;
        const p = iso(dadd(pd(k), -1));
        if (H(p) || H(iso(dadd(pd(k), 1)))) return 0;
      }
      return 1;
    };
    return ks.find((k) => ok(k, 0)) || ks.find((k) => ok(k, 1));
  };
  const kls = () => {
    const L = lft();
    if (HB.c === "day" || L.some((x) => x.rc)) return [];
    if (HB.c === "both") {
      const U = both().map((b) => b.pu);
      return L.filter((x) => x.k === "run" && !U.includes(x.u));
    }
    const R2 = L.filter((x) => x.k === "run");
    if (HB.c === "free" && FRE.m === "f" && R2.some((x) => tkey("run", x.id) === tkey("run", FRE.f))) return [];
    return R2.length || HB.c === "free" ? R2 : L;
  };
  const kmv = () => {
    const R2 = kls();
    return R2.length === 1 ? saf(R2[0]) || null : null;
  };
  const kwd = (x, to) => {
    const y = to && ezof(x, to);
    return y ? [mvsay(x, y, to)] : [];
  };
  let KD = null;
  const ksg = () => JSON.stringify([Object.entries(Plan.d).filter((z) => z[1].length).sort((p, q) => p[0] < q[0] ? -1 : 1), PR.dl || {}]), kdn = () => KD && KD.d === TODAY && KD.sig === ksg() ? KD : null, kbk = (o) => {
    const [d, l] = JSON.parse(o);
    Plan.d = d;
    PR.dl = l;
    KD = null;
    Plan.save();
  };
  A.g24k = (k) => {
    const z = kdn();
    if ((z ? z.kp : "l") === k) return;
    toff();
    if (z) kbk(z.o);
    const L = kls(), to = k === "m" ? kmv() : null;
    if (k === "l" || !L.length || k === "m" && !to) return dref();
    const o = JSON.stringify([Plan.d, PR.dl || {}]), c = HB.c, x = L[0], r = krw(L);
    let T = [], s = `${r.t} 건너뜀`;
    if (to) {
      T = kwd(x, to);
      s = mvto(x.u, to).say;
    } else for (const y of L) mvout(y.u);
    HB.c = c;
    Plan.save();
    dref();
    KD = { d: TODAY, kp: k, o, r, T, sig: ksg() };
    hdraw();
    toast(s, () => {
      kbk(o);
      dref();
    });
  };
  const krw = (L) => {
    const to = kmv(), n = L[0].n;
    return { t: L.length > 1 || n.length > 7 ? "오늘 계획" : n, V: [["l", "이따가"], ...to ? [["m", dnm(to)]] : [], ["x", "건너뛰기"]] };
  };
  const krow = () => {
    const z = kdn(), L = kls();
    if (!z && !L.length) return "";
    const r = z ? z.r : krw(L), on = z ? z.kp : "l";
    return `<div class="yft ykp" role="group" aria-label="오늘 계획은"><b class="el">${r.t}</b>${r.V.map(([k, t]) => `<button class="${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a("g24k", k)}>${t}</button>`).join("")}</div>${z && z.T.length ? `<p class="ykq">${z.T.map((t) => `<span>${t}</span>`).join("")}</p>` : ""}`;
  };
  A.g24o = (o) => {
    BT.o = o;
    hdraw();
  };
  const arow = () => G.ad ? mrow() : `<div class="yr ysm yad" data-m="0"><span class="ytm"></span><button class="ycp yno" aria-hidden="true" tabindex="-1" ${a("g17p")}>${ic("plus", 19)}</button><div class="ynm"><button class="ybt" ${a("g17p")}><b>더 하기</b></button></div></div>`;
  function sug() {
    const m = hmis(), z = hnext(), h = hrun(10), K = [];
    if (m) K.push(["어제", m, ["mv", m.u, TODAY]]);
    if (!PR.on && !dne().length) {
      const [n, v] = newb() ? [NW(), 20] : ["이지런", 30];
      K.push(["편하게", { k: "run", id: n, n, m: v }, ["tget", "run", n, v]]);
    }
    ;
    const N = [];
    if (z) (PR.on ? K : N).push([z[0] === iso(dadd(T0, 1)) ? "내일" : diff(z[0]) > 6 ? md(pd(z[0])).replace("월 ", "/").replace("일", "") : WD[pd(z[0]).getDay()] + "요일", z[1], rday(z[1]) ? ["item", z[1].u] : ["mv", z[1].u, TODAY]]);
    if (!dne().length && ![m, z && z[1]].some((x) => x && x.k === "str" && SET(x.id).n === SET(h.id).n)) K.push(["가볍게", { k: "str", id: h.id, n: SET(h.id).n, m: 10 }, ["hlt"]]);
    const V = PR.on || dne().length ? [...N, ...K] : N;
    const w3 = (c, g, b, t, f) => `<div class="yr yit" data-m="0"><span class="ytm yst"></span><span class="ycp" style="--c:var(--${c})"><em>${ic(g, 21)}</em></span><div class="ynm"><button class="ybt" ${f}><b>${b}</b><span class="ypl">${ic("right", 20)}</span></button></div></div>`;
    return w3("e", "shoe", "러닝", "", a("hc", "free")) + w3("s", "gym", "헬스", "", a("hc", "str")) + (PR.on ? "" : w3("f", "flag", PS.dr ? "목표 이어서" : "목표", "", a("g17np"))) + (!V.length ? "" : `<p class="yhd">${PR.on ? "미리 하기" : N.length ? "다음" : "추천"}</p>` + V.map(([t, x, at]) => `<div class="yr yit" data-m="${x.m}"><span class="ytm yst">${t}</span><span class="ycp" style="--c:${cc(x)}"><em>${sv(kind(x), 21)}</em></span><div class="ynm"><button class="ybt" ${a(...at)} aria-label="${t} ${x.n} 오늘에 담기"><b>${x.n}<small>${hm(x.m)}</small></b><span class="ypl">${ic("plus", 20)}</span></button></div></div>`).join(""));
  }
  const ioc = () => empty() || HB.c === "str" || !items().some((x) => x.k !== "str" && !tm(x)) ? "" : `<button class="ygh yio" aria-label="${Run.ind ? "야외로" : "실내로"} 바꾸기" ${a("hin", Run.ind ? "" : "1")}>${Run.ind ? "야외로" : "실내로"}</button>`;
  const rpm = (h) => `<div class="yrw"><button class="ypm" aria-label="줄이기" ${a("g17z", -1)}>${ic("minus", 20)}</button><div>${h}</div><button class="ypm" aria-label="늘리기" ${a("g17z", 1)}>${ic("plus", 20)}</button></div>`;
  A.g17z = (n) => {
    n = +n;
    if (HB.c === "both") {
      BT.m = Math.max(blo(), Math.min(bhi(), Math.max(blo(), BT.m) + 5 * n));
      return hdraw();
    }
    A.hadj(n);
  };
  const HPT = [["", "추천"], ["p.all", "전신"], ["p.glute", "엉덩이"], ["p.thigh", "허벅지"], ["p.calf", "종아리"], ["p.core", "몸통"], ["p.up", "상체"]];
  A.g17h = (k) => {
    HSX.k = k || null;
    hdraw();
  };
  A.g17hf = () => {
    G.hf = !G.hf;
    hdraw();
  };
  function ctl() {
    if (HB.c === "free") {
      const m = FRE.m;
      return `<div class="yct"><div class="ysg" role="group">${[["n", "자유"], ["d", "거리"], ["t", "시간"]].map(([k, n]) => `<button class="${m === k ? "on" : ""}" aria-pressed="${m === k}" ${a("hfm", k)}>${n}</button>`).join("")}</div>${m === "d" ? rpm(ruler("g17r", 1, 50, 1, 5)) : m === "t" ? rpm(ruler("g17r", 10, 360, 5, 30)) : ""}<div class="ygs">${m === "d" ? (newb() ? [3, 5, 10, 21.1, 42.2] : [5, 10, 21.1, 30, 42.2]).map((d) => `<button class="ygh ${FRE.d === d ? "on" : ""}" aria-pressed="${FRE.d === d}" ${a("g17k", d)}>${fdn(d)}</button>`).join("") : m === "t" ? [20, 30, 60, 90, 120].map((d) => `<button class="ygh ${FRE.t === d ? "on" : ""}" aria-pressed="${FRE.t === d}" ${a("g17e", d)}>${hsh(d)}</button>`).join("") : (nb1() ? `<button class="ygh ${m === "f" && FRE.f === NW() ? "on" : ""}" aria-pressed="${m === "f" && FRE.f === NW()}" ${a("hff", NW())}>${ic("shoe", 17)}걷뛰기</button>` : "") + `<button class="ygh" ${a("g17tr")}>${ic("list", 17)}훈련</button>` + S.favs.map((n) => `<button class="ygh ${m === "f" && FRE.f === n ? "on" : ""}" aria-pressed="${m === "f" && FRE.f === n}" ${a("hff", n)}>${ic("star", 15, 1)}${n}</button>`).join("")}</div></div>`;
    }
    if (HB.c === "both") return `<div class="yct">${rpm(ruler("g17r", blo(), bhi(), 5, 30))}<div class="ygs">${[["r", "러닝 먼저"], ["s", "헬스 먼저"]].map(([k, n]) => `<button class="ygh ${BT.o === k ? "on" : ""}" aria-pressed="${BT.o === k}" ${a("g24o", k)}>${n}</button>`).join("")}</div></div>`;
    if (HB.c === "str") {
      if (!S.hfav.length) G.hf = 0;
      const on = (k) => (HSX.k || "") === k;
      return `<div class="yct">${rpm(ruler("g17r", 5, 60, 5, 15))}<div class="ygg">${G.hf ? S.hfav.map((k) => `<button class="ygh w2 ${on(k) ? "on" : ""}" aria-pressed="${on(k)}" ${a("g17h", k)}>${SET(hfi(k, HSX.m)).n}</button>`).join("") : HPT.map(([k, n]) => `<button class="ygh ${on(k) ? "on" : ""}" aria-pressed="${on(k)}" ${a("g17h", k)}>${n}</button>`).join("")}${S.hfav.length ? `<button class="ygh" aria-pressed="${!!G.hf}" aria-label="${G.hf ? "부위 고르기" : "즐겨찾기"}" ${a("g17hf")}>${G.hf ? "부위" : ic("star", 19, 1)}</button>` : ""}</div></div>`;
    }
    return "";
  }
  HM.safe = (x, at = TODAY) => {
    const s = Plan.d[at] || [];
    Plan.d[at] = s.filter((y) => y.u !== x.u);
    const r = saf(x, at);
    Plan.d[at] = s;
    return r || null;
  };
  const krd = () => {
    const z = HB.sn;
    if (!z || !z.or || !z.kp || z.sig !== hsig()) return "";
    const V = [["l", "이따가"], ...z.to ? [["m", dnm(z.to)]] : [], ["x", "건너뛰기"]];
    return `<div class="yft ykp" role="group" aria-label="원래 훈련은"><b class="el">${z.or.n.length > 7 ? "원래 훈련" : z.or.n}</b>${V.map(([k, t]) => `<button class="${z.kp === k ? "on" : ""}" aria-pressed="${z.kp === k}" ${a("g35k", k)}>${t}</button>`).join("")}</div>`;
  };
  A.g35k = (k) => {
    if (HB.sn && HB.sn.kp === k) return;
    const s = HM.keep(k);
    dref();
    hdraw();
    toast(s, () => HM.unfit());
  };
  function fitr() {
    return fitr_() + (HB.c === "day" ? krd() : "");
  }
  function fitr_() {
    if (HB.c !== "day") return krow();
    if (!lft().length || lft().some((q) => q.rc)) return "";
    let [t0, O] = hopt();
    const mb = `<button class="yft9 ${G.ad || exs() ? "on" : ""}" aria-expanded="${!!G.ad}" ${a("g17p")}>${ic("plus", 16)}${exs() && !G.ad ? exs().m + "분" : "더 하기"}</button>`;
    if (!O.length || t0 < 25) return `<div class="yft">${exs() ? `<button ${a("g17t", t0)}>계획대로</button>` : ""}${mb}</div>`;
    if (O.length > 2) O = [O[0], O.at(-1)];
    const now = HB.sn && HB.sn.sig === hsig() ? HB.sn.t : t0;
    return `<div class="yft" role="group" aria-label="오늘 쓸 시간">${[...O, t0].map((v) => `<button class="${now === v && !(G.ad || exs()) ? "on" : ""}" aria-pressed="${now === v}" aria-label="${v === t0 ? "계획대로 " + hm(v) : hm(v) + "에 맞추기"}" ${a("g17t", v)}>${v === t0 ? "계획대로" : hm(v)}</button>`).join("")}${mb}</div>`;
  }
  const jrow = (x) => {
    const [h, m] = JM[x.jm].t.split(":");
    return `<div class="yr ysm yjr" data-t="${h * 60 + +m}"><span class="ytm yst">${clk(h * 60 + +m)}</span><span class="ycp" style="--c:var(--e)"><em>${ic("ppl", 19)}</em></span><div class="ynm"><button class="ybt" ${a("item", x.u)}><b>${jnm(x)}<small>${x.n}</small></b><span class="ypl">${ic("right", 20)}</span></button></div></div>`;
  }, jrs = () => HB.c === "day" ? jml().map(jrow).join("") : "";
  const body = () => empty() ? dne().map(drow).join("") + jrs() + sug() + (PR.on || dne().length ? arow() : "") : (HB.c === "day" ? dne().map(drow).join("") : "") + wrow("w") + items().map(irow).join("") + wrow("c") + (HB.c === "day" && G.ad ? arow() : "") + jrs();
  const mx = () => Math.floor((SP() - Math.min(120, Math.max(30, total()))) / 10) * 10;
  function dock() {
    const n = N0(), sp = SP(), st = [];
    if (mx() < 30) return "";
    for (let i = 0; i <= 24; i++) st.push(css(sky(n + i * sp / 24, 1)[1]) + ` ${(i / 0.24).toFixed(1)}%`);
    const wnm = [];
    if (!inn()) W.forEach((x) => {
      const v = x.h * 60 - n;
      if (!wet(x) || v < 0 || v >= sp) return;
      const l = wnm.at(-1);
      l && l[1] === v ? l[1] = v + 60 : wnm.push([v, v + 60, isn(x) ? "눈" : "비"]);
    });
    const h = sp / 60, q = h <= 5 ? 1 : h <= 11 ? 2 : h <= 16 ? 3 : 4, T = [0];
    for (let i = q; i < h; i += q) if (h - i >= q * 0.8) T.push(i);
    T.push(h);
    return `<div class="yds" id="yds" role="slider" tabindex="0" aria-label="나갈 시각" aria-valuemin="0" aria-valuemax="${mx()}"><div class="ysk" style="background:linear-gradient(90deg,${st.join()})">${wnm.map((r) => `<span class="yrn ${r[2] === "눈" ? "ysw" : ""}" style="left:${r[0] / sp * 100}%;width:${(r[1] - r[0]) / sp * 100}%"><b>${r[2]}</b></span>`).join("")}</div><span class="ywn"><i></i></span></div><div class="yhr">${T.map((i, k) => `<span style="left:${(k ? i - (n + i * 60) % 60 / 60 : 0) / h * 100}%">${k ? h12(n + i * 60) + "시" : "지금"}</span>`).join("")}</div>`;
  }
  const btn = () => {
    const al = ga() != null && S.goat === G.s && G.s && (!S.gow || S.gow.c === HB.c);
    return empty() ? "" : al ? `<button class="yb yb2" ${a("hgo")}>지금 시작</button><button class="yb" aria-label="${say(N0() + G.s)} 알림 끄기" ${a("g17n")}>${ic("check", 20)}${say(N0() + G.s)} 알림 켜짐</button>` : G.s ? `<button class="yb" ${a("g17al")}>${ic("bell", 20)}${say(N0() + G.s)} 알림</button>` : `<button class="yb" ${a("hgo")}>${ic("play", 21, 1)}시작</button>`;
  };
  function tick() {
    const e = $("#hubx");
    if (!e) return;
    if (empty()) G.s = 0;
    const c = sky(N0() + G.s), d = dark(c), X = wat(N0() + G.s), [h, s, w, sv_] = head();
    e.classList.toggle("ybad", !!sv_);
    e.classList.toggle("ydk", d);
    e.style.setProperty("--y1", css(c[0]));
    e.style.setProperty("--y2", css(c[1]));
    e.style.setProperty("--y3", css(c[2]));
    const wo = !empty() && !inn();
    e.classList.toggle("yrain", wo && !!X.mm);
    e.classList.toggle("ysnow", wo && !!X.sn);
    e.querySelector(".yh1").innerHTML = h;
    const q = e.querySelector(".ysb");
    q.innerHTML = s;
    q.classList.toggle("ywet", !!w);
    let t = N0() + G.s;
    e.querySelectorAll(".yr[data-m]").forEach((r) => {
      const m = r.querySelector(".ytm");
      if (!m.classList.contains("yst")) m.textContent = empty() ? "" : open_() && r !== e.querySelector(".yr[data-m]") && !r.classList.contains("yit") ? "" : clk(t);
      t += +r.dataset.m;
    });
    {
      const y = e.querySelector(".ytl"), J = empty() ? [] : [...e.querySelectorAll(".yjr")];
      J.filter((r) => +r.dataset.t <= N0() + G.s).reverse().forEach((r) => y.prepend(r));
      J.filter((r) => +r.dataset.t > N0() + G.s).forEach((r) => y.append(r));
    }
    const wn = e.querySelector(".ywn"), sp = SP(), D = Math.min(sp - G.s, Math.max(sp * 0.075, total() || 36));
    if (wn) {
      wn.style.left = G.s / sp * 100 + "%";
      wn.style.width = D / sp * 100 + "%";
    }
    const sl = $("#yds");
    if (sl) {
      sl.setAttribute("aria-valuenow", G.s);
      sl.setAttribute("aria-valuetext", G.s ? say(N0() + G.s) : "지금");
    }
    const b = e.querySelector(".ybs"), nb = btn();
    if (b && b.dataset.k !== nb) {
      b.dataset.k = nb;
      b.innerHTML = nb;
    }
  }
  function fit() {
    const e = $("#hubx .ytl");
    if (!e) return;
    const I = [...e.querySelectorAll(".yit")];
    if (!I.length) return;
    I.forEach((r) => r.style.minHeight = "");
    const oth = [...e.children].filter((r) => !r.classList.contains("yit")).reduce((s, r) => s + r.offsetHeight + 6, 0), H = e.clientHeight - 24 - oth - I.length * 6, M = I.reduce((s, r) => s + Math.min(120, +r.dataset.m), 0) || 1, k = Math.max(1.1, Math.min(2.4, (H - I.length * 40) / M));
    const one = I.length === 1 && HB.c !== "day";
    I.forEach((r) => {
      const h = one ? Math.max(56, Math.min(190, 40 + Math.min(120, +r.dataset.m) * 2.4, H)) : Math.min(190, 40 + Math.min(120, +r.dataset.m) * k);
      r.style.minHeight = Math.max(r.offsetHeight, h) + "px";
      r.classList.toggle("yre", h > 100);
    });
    $("#app").style.setProperty("--dk", $("#hubx .ydk0").offsetHeight + ($("#hubx .yct")?.offsetHeight || 0) + "px");
  }
  hub = function() {
    if (!HB.c) HB.c = "day";
    const l = $("#layer");
    if (!l.innerHTML) try {
      history.pushState(null, "");
    } catch {
    }
    l.className = "on";
    const up2 = !$("#hubx");
    l.innerHTML = `<section class="ygo${up2 ? " yup" : ""}" id="hubx" role="dialog" aria-label="시작"></section>`;
    G.s = 0;
    if (ga() != null) {
      const w = S.gow;
      if (!w || w.c === HB.c || G.auto) {
        if (w && w.c !== HB.c) {
          HB.c = w.c;
          Object.assign(FRE, w.f);
          Object.assign(HSX, w.h);
          w.b && Object.assign(BT, w.b);
          Run.ind = w.i;
        }
        G.s = Math.min(S.goat, mx());
      }
    }
    G.auto = 0;
    G.o = null;
    G.hx = 0;
    G.sw = null;
    G.ad = 0;
    G.row = "";
    hdraw();
  };
  {
    const h0 = A.hub;
    A.hub = (d) => {
      G.auto = d === 1 ? 0 : 1;
      h0();
      G.auto = 0;
    };
  }
  let TM = "";
  const tms = () => [TS.m, XS.m] + "";
  {
    const h1 = A.hub, c1 = A.close;
    A.hub = (d) => {
      TM = tms();
      h1(d);
    };
    A.close = (...x) => {
      const h = !!$("#hubx");
      c1(...x);
      if (h && !$("#hubx") && TM !== tms() && cur().n === "train") {
        TM = tms();
        re();
      }
    };
  }
  hdraw = function() {
    const e = $("#hubx");
    if (!e) return;
    const v = vo(), q = e.querySelector(".ytl"), sy = q ? q.scrollTop : 0, gx = [...e.querySelectorAll(".ygs")].map((z) => z.scrollLeft);
    e.innerHTML = `<div class="yra" aria-hidden="true"></div><div class="ysf" aria-hidden="true"></div><div class="yhx"><button class="ib" aria-label="뒤로" ${a("g17b")}>${ic("back", 24)}</button><div class="seg" role="tablist">${[["day", "오늘"], ["free", "러닝"], ["str", "헬스"], ["both", "둘 다"]].map(([k, t2]) => `<button role="tab" aria-selected="${HB.c === k}" class="${HB.c === k ? "on" : ""}" ${a("hc", k)}>${t2}</button>`).join("")}</div><button class="yco" aria-label="코치 ${v.n}, 바꾸기" ${a("hout", "coach")}><span>${ic("voice", 20)}</span></button></div><div class="yhh"><h1 class="yh1"></h1><div class="ysr"><p class="ysb" role="status"></p>${ioc()}</div>${fitr()}</div><div class="ytl">${body()}</div>${ctl()}<div class="ydk0">${empty() ? "" : dock()}<div class="ybs"></div></div>`;
    tick();
    fit();
    Mv.scan(e);
    const t = e.querySelector(".ytl");
    t.scrollTop = sy;
    const on = t.querySelector(".yon");
    if (on) {
      const o = on.querySelector(".ywx3") || on, top_ = o.offsetTop - (o === on ? 0 : 60), r = o.offsetTop + o.offsetHeight - t.scrollTop - t.clientHeight;
      if (r > 0) t.scrollTop += Math.min(r + 8, top_ - t.scrollTop - 4);
    }
    e.querySelectorAll(".ygs").forEach((z, i) => z.scrollLeft = gx[i] || 0);
    drag();
    const rd = () => {
      const b = e.querySelector(".ytl");
      b.innerHTML = body();
      fit();
      tick();
      Mv.scan(b);
    };
    if (HB.c === "free" && FRE.m === "d") mruler("g17r", 1, 50, 1, Math.max(1, Math.min(50, Math.round(FRE.d))), (z) => {
      if (z === Math.round(FRE.d)) return;
      FRE.d = z;
      e.querySelectorAll('.yct .ygh[data-a^="g17k"]').forEach((q2) => q2.classList.toggle("on", +q2.dataset.a.split("|")[1] === z));
      rd();
    });
    if (HB.c === "free" && FRE.m === "t") mruler("g17r", 10, 360, 5, Math.min(360, FRE.t), (z) => {
      if (z === FRE.t) return;
      FRE.t = z;
      e.querySelectorAll('.yct .ygh[data-a^="g17e"]').forEach((q2) => q2.classList.toggle("on", +q2.dataset.a.split("|")[1] === z));
      rd();
    });
    if (HB.c === "both") mruler("g17r", blo(), bhi(), 5, Math.min(bhi(), Math.max(blo(), BT.m)), (z) => {
      if (z === BT.m) return;
      BT.m = z;
      rd();
    });
    if (HB.c === "str") mruler("g17r", 5, 60, 5, HSX.m, (z) => {
      if (z === HSX.m) return;
      HSX.m = z;
      rd();
    });
  };
  function drag() {
    const d = $("#yds");
    if (!d) return;
    let g = null;
    const set = (x) => {
      const v = Math.max(0, Math.min(mx(), Math.round(x / 10) * 10)), z = v < 15 ? 0 : v;
      if (z === G.s) return;
      G.s = z;
      navigator.vibrate && z % 60 === 0 && navigator.vibrate(4);
      tick();
    }, at = (ev) => {
      const r = d.getBoundingClientRect();
      return (ev.clientX - r.left) / r.width * SP();
    };
    d.onpointerdown = (ev) => {
      d.setPointerCapture(ev.pointerId);
      const x = at(ev), D = Math.max(SP() * 0.075, total() || 36);
      g = x >= G.s - 15 && x <= G.s + D + 15 ? x - G.s : D / 2;
      d.classList.add("ygr");
      if (x < G.s - 15 || x > G.s + D + 15) set(x - g);
    };
    d.onpointermove = (ev) => {
      if (g != null) set(at(ev) - g);
    };
    d.onpointerup = d.onpointercancel = () => {
      g = null;
      d.classList.remove("ygr");
    };
    d.onkeydown = (ev) => {
      const k = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30 }[ev.key];
      if (k) {
        ev.preventDefault();
        set(G.s + k);
      }
    };
  }
  A.g17k = (d) => {
    FRE.d = +d;
    hdraw();
  };
  A.g17e = (d) => {
    FRE.t = +d;
    hdraw();
  };
  A.g17np = () => {
    A.close();
    setTimeout(() => A.newp(), 40);
  };
  A.hc = (k) => {
    if (HB.c === k) return;
    HB.c = k;
    fnew();
    G.hf = 0;
    G.hx = 0;
    G.sw = null;
    if (k === "both") BT.m = bdf();
    G.o = null;
    G.ad = 0;
    G.row = "";
    hdraw();
  };
  A.hin = (k) => {
    Run.ind = k ? 1 : 0;
    hdraw();
  };
  A.g17o = (u) => {
    G.sw = null;
    G.o = G.o === u ? null : u;
    G.row = "";
    G.ad = 0;
    hdraw();
  };
  A.g17m = (u, n) => {
    const f = Plan.find(u)[2], m0 = f.m;
    tadj(u, n);
    if (+n > 0 && f.k === "run" && f.m > m0 && rrm() < 0) toast("최근 한 달 최장");
  };
  A.g17d = (u) => {
    G.o = null;
    A.del(u);
  };
  A.g17to = (u, k) => {
    G.o = null;
    A.mv(u, k);
  };
  A.g17sk = (u) => {
    G.o = null;
    const r = mvout(u);
    if (!r) return;
    dref();
    toast(`${r.x.n} 건너뜀`, dun(r.undo));
  };
  A.g17p = () => {
    G.ad = G.ad ? 0 : 1;
    G.row = "";
    G.o = null;
    hdraw();
  };
  A.g17tr = () => {
    A.close();
    setTimeout(() => {
      while (stack.length > 1) back();
      TS.t = "run";
      tabgo("train", "train", { t: "run" });
    }, 60);
  };
  A.g17a = (g) => {
    G.ad = 0;
    A.hadd(g);
  };
  A.g17v = () => {
    const id = hsel().id;
    go("set", { id });
    const c = cur();
    c.stay = () => {
      c.stay = null;
      setTimeout(() => {
        HB.c = "str";
        hub();
      }, 30);
      return false;
    };
  };
  A.g17w = (k) => {
    G.row = G.row === k ? "" : k;
    G.o = null;
    G.ad = 0;
    hdraw();
  };
  A.g17t = (v) => {
    G.row = "";
    G.ad = 0;
    const e = exs();
    if (e) $("#toast").className = "";
    if (e && +v === HM.time().all) {
      Plan.d[TODAY] = JSON.parse(e.sn);
      delete S.exs;
      Plan.save();
      dref();
      return hdraw();
    }
    A.hall(v);
    hdraw();
  };
  A.g17s = (k, v) => {
    G.row = "";
    A.wmi(k, v, wsh(hsm(hsel())) ? 1 : 0);
    hdraw();
  };
  A.g17al = () => {
    const o = [S.goat, S.gow];
    S.goat = G.s;
    S.gow = { c: HB.c, f: { ...FRE }, h: { ...HSX }, b: { ...BT }, i: Run.ind, n: HB.c === "day" ? "" : HB.c === "both" ? "러닝과 헬스" : items()[0].n };
    save();
    A.close();
    setTimeout(() => {
      re();
      toast(`${say(N0() + S.goat)} 알림`, () => {
        if (o[0] == null) {
          delete S.goat;
          delete S.gow;
        } else [S.goat, S.gow] = o;
        save();
        re();
      });
    }, 60);
  };
  A.g17n = () => {
    delete S.goat;
    delete S.gow;
    save();
    tick();
    toast("알림 꺼짐");
  };
  const up = () => {
    if (!$("#hubx") || !(G.row || G.ad || G.o || G.hx)) return 0;
    G.row = "";
    G.ad = 0;
    G.o = null;
    G.hx = 0;
    G.sw = null;
    hdraw();
    return 1;
  };
  A.g17b = () => {
    up() || A.close();
  };
  window.g16up = up;
  {
    const b = A.hgo;
    A.hgo = (...x) => {
      if (S.goat != null) {
        delete S.goat;
        delete S.gow;
        save();
      }
      const bo = HB.c === "both" && both();
      if (bo) {
        const U = bo.map((x2) => {
          const f = x2.pu && Plan.find(x2.pu);
          if (!f) return dput(TODAY, dnew(x2.k, x2.id, x2.m, x2.rd), 1).u;
          if (f[2].m !== x2.m) {
            HM.setMin(x2.pu, x2.m);
            if (x2.k === "str" && f[2].id !== x2.id) Object.assign(f[2], { id: x2.id, n: x2.n, m: x2.m, rd: x2.rd });
          }
          return x2.pu;
        });
        [...U].reverse().forEach((u) => HM.move(u));
        Plan.save();
        HB.c = "day";
      }
      return b(...x);
    };
  }
  document.addEventListener("pointerdown", (e) => {
    if ($("#hubx") && $("#toast.on") && !e.target.closest("#toast,.seg [role=tab]")) toff();
  }, true);
  {
    let v = S.hid === TODAY ? 1 : 0;
    Object.defineProperty(Run, "ind", { configurable: true, get: () => {
      const o = ["live", "rdone"].includes(cur().n) && Run.o;
      return o && COURSES[o.crs] ? 0 : o && tm({ id: o.n }) ? 1 : v;
    }, set: (x) => {
      v = x ? 1 : 0;
      v ? S.hid = TODAY : delete S.hid;
      save();
    } });
  }
  {
    const q = R.rdone;
    R.rdone = (x) => {
      let h = q(x);
      const e = /<img src="(undefined|null)?"[^>]*>/;
      if (e.test(h)) h = h.replace(e, "").replace("overflow:hidden;background:var(--sf)", "overflow:hidden;background:#161b26");
      return h.replace("마지막 1km가 가장 빨랐어요.", Run.km >= 1 ? `${(Math.floor(Run.km * 10) / 10).toFixed(1)}km를 달렸어요.` : "나온 것만으로 잘했어요.");
    };
  }
  A.g17x = () => {
    A.hub();
    G.ad = 1;
    hdraw();
  };
  window.G17 = { bdf, kls, kwd, BT, both, rrm, lng, kmv, saf, G, inD, ga, gn, kw, sky, dark, ct, wsay, inn, SP, mx, sv, kind, cc, reps, dsc, say, clk, N0, total, end: () => N0() + (gn() ? 0 : ga() || 0) + tdm(lft()) + wadd(qsm()) };
})();
