(() => {
  const { KD, strip, plain, lvl, lvt } = EZ, G = "eltfh", gk = () => G.includes(TS.g) && TS.g.length === 1 ? TS.g : "e", TOP = { get e() {
    return newb() ? [nbr()] : ["이지런"];
  }, l: ["롱런"], t: ["템포런"], f: ["1km 반복"], h: ["언덕 반복"] };
  const top_1 = (p, q, g) => (TOP[g] || []).includes(q.n) - (TOP[g] || []).includes(p.n), of = (g, m) => LIB.filter((x) => x.g === g && !x.km && x.a <= m && x.b >= m).sort((p, q) => (g === "e" ? top_1(p, q, g) : 0) || isr(q, m) - isr(p, m) || top_1(p, q, g) || S.favs.includes(q.n) - S.favs.includes(p.n) || p.s - q.s);
  const mins = (m) => `<span><b class="n">${hmw(m)}</b>${m < 100 ? "분" : ""}</span>`;
  const card = (x, m, w) => {
    const y = tfind("run", x.n);
    return `<div class="zrc"><button class="zto" ${a("go", "run", JSON.stringify({ n: x.n, m }))}><span class="ztg"><i>${w}</i></span><b class="ztn">${x.n}</b></button>${strip(segs(x.n, m))}<div class="ztb">${mins(m)}${lvt(lvl(x, m))}<span class="ztt"><button class="zlt ${y ? "on" : ""}" ${a("tadd", "run", x.n, m)}>${y ? ic("check", 18) + "담음" : "나중에"}</button><button class="zgo" ${a("begin", x.n, m)}>${ic("play", 20, 1)}시작</button></span></div>${wlp()}</div>`;
  };
  const plan = (n) => {
    const x = lft().find((x2) => x2.k === "run" && x2.id !== n && x2.id !== FREE_);
    return x ? `<button class="zpl" ${a("pg17go", x.u)}><span>오늘 계획</span><b>${x.n} ${hm(x.m)}</b>${ic("right", 18)}</button>` : "";
  };
  const more = (L, m, t) => {
    if (!L.length) return "";
    const n = TS.more ? L.length : 3;
    return `<div class="zsc"><h2>${t}</h2></div>${L.slice(0, n).map((x) => rrow(x, x.km ? x.m : m)).join("")}${L.length > n ? `<button class="btn gh zmr" ${a("zmore")}>더 보기</button>` : ""}`;
  };
  A.zmore = () => {
    TS.more = 1;
    const e = $("#rlist");
    if (e) e.innerHTML = rlist();
  };
  A.zg = (g) => {
    TS.g = g;
    TS.more = 0;
    re();
  };
  {
    const o = A.tt;
    A.tt = (k) => {
      TS.more = 0;
      o(k);
    };
  }
  {
    const o = A.kmd;
    A.kmd = (...x) => {
      TS.more = 0;
      o(...x);
    };
  }
  A.zmin = (m) => {
    TS.m = +m;
    re();
  };
  const favs = (c) => {
    const L = S.favs.map(lib).filter((x) => x && x !== c);
    return L.length ? `<div class="zsc"><h2>${ic("star", 19, 1)}즐겨찾기</h2></div>${L.slice(0, 4).map((x) => rrow(x, x.km ? x.m : Math.max(x.a, Math.min(x.b, TS.m)))).join("")}` : "";
  };
  rlist = function() {
    if (TS.by === "k") {
      const d = TS.km, L2 = LIB.filter((x) => x.km === d), t = L2[0] ? L2[0].m : 0;
      if (!L2.length) return "";
      return card(L2[0], L2[0].m, "추천") + plan(L2[0].n) + more(L2.slice(1), t, "다른 훈련");
    }
    const g = gk(), m = TS.m, L = of(g, m);
    if (!L.length) {
      const q = LIB.filter((x) => x.g === g && !x.km).sort((p, q2) => Math.abs(fitm(p) - m) - Math.abs(fitm(q2) - m))[0], v = fitm(q);
      return `<div class="zrc znv"><b class="ztn">${KD[g][1]} ${v > m ? hm(v) + "부터" : hm(v) + "까지"}</b><button class="btn go" ${a("zmin", v)}>${hm(v)}으로</button></div>` + plan("");
    }
    return card(L[0], m, "추천") + plan(L[0].n) + more(L.slice(1), m, "다른 훈련") + favs(L[0]);
  };
  const tiles = () => {
    const g = gk();
    return `<div class="zkd">${[...G].map((k) => `<button class="${g === k ? "on" : ""}" style="--c:var(--${k === "h" ? "f" : k})" aria-pressed="${g === k}" ${a("zg", k)}>${ic(KD[k][0], 26)}<b>${KD[k][1]}</b></button>`).join("")}</div>`;
  };
  runBody = function() {
    return `<div class="p z23">${TS.by === "t" ? `${tiles()}` : ""}<div id="rlist">${rlist()}</div></div>`;
  };
  {
    const o = runHead;
    runHead = function() {
      return o().replace('<h1 class="ypt">얼마나 <b>달릴까요</b></h1>', "");
    };
  }
  {
    const h = strHead, b = strBody;
    let pt = "";
    strHead = function() {
      const s = h(), i = s.indexOf("<!--pt-->");
      if (i < 0) {
        pt = "";
        return s;
      }
      pt = s.slice(i + 9);
      return s.slice(0, i);
    };
    strBody = function() {
      if (XS.v === "one") return b();
      if (!pt) strHead();
      return `<div class="p z23">${pt.replace('class="p zpt"', 'class="zpt zpw"')}</div>${b()}<div class="p"><button class="btn gh zmr" ${a("xsv", "one")}>동작 고르기</button></div>`;
    };
  }
  const two = (k, id, m, rd, go) => {
    const y = tfind(k, id);
    return `<button class="btn gh zf1" ${y && y.m !== +m ? a("tset", y.u, id, m, rd || "") : a("tadd", k, id, m)}>${y ? y.m === +m ? ic("check", 20) + "담음" : hm(m) + "으로" : "나중에"}</button><button class="btn go" ${go}>${ic("play", 20, 1)}시작</button>`;
  };
  window.FX2 = two;
})();
