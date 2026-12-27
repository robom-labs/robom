(() => {
  const wide = () => !!document.querySelector("#app.wide"), lb = (k) => kch({ k: [k] })[0], on = () => {
    const p = T9.on9();
    return p && p.lv && !p.df ? p : null;
  }, inn = (x) => S.races.includes(x.n);
  const def = (x) => {
    const c = (S.rk8 || {})[x.n], i = x.k.indexOf(c);
    if (i >= 0) return i;
    if (!inn(x)) return 0;
    const v = x.k.map((k) => RN8(k)), p = T9.on9(), j = p ? v.indexOf(p.p.dist) : -1;
    return j >= 0 ? j : Math.max(0, v.indexOf(Math.max(...v)));
  };
  const day = (x) => {
    const d = pd(x.d);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }, plan = () => {
    const p = T9.on9();
    if (p && p.lv) {
      PG5.blk(p, T9.wkN(p));
      T9.fill9(p);
      p.rsg = S.races.join("|");
    }
  };
  const put = (f, t) => {
    window.ML5 && ML5.kp && ML5.kp();
    const s = T9.snap(), b = S.races.slice(), k = { ...S.rk8 || {} };
    S.rk8 = { ...k };
    const n0 = S.races.length, z0 = WK7.rt0 ? WK7.rt0() : {};
    f();
    plan();
    if (WK7.rtp) WK7.rtp(z0);
    save();
    T9.redo();
    re();
    T9.say9(t, () => {
      S.races = b;
      S.rk8 = k;
      save();
      T9.undo(s)();
    });
  };
  A.pl8 = (i, j) => {
    if (RACES[+i].nd) return;
    const x = RACES[+i], k = x.k[+j || 0], was = inn(x);
    put(() => {
      if (!was) S.races.push(x.n);
      if (k) S.rk8[x.n] = k;
    }, `${day(x)} ${k ? lb(k) + (was ? "로 변경" : " 추가") : "대회 추가"}`);
    if (!on()) tabgo("train", "train", { t: "prog" });
  };
  A.pv8 = (i) => {
    const d = RACES[+i].d, go = on();
    T9.W9.i = null;
    tabgo("train", "train", { t: "prog" });
    if (go) A.m7o(T9.kn(d, -((T9.dw(d) + 1) % 7)));
  };
  {
    const o = A.rfav;
    A.rfav = (i, ...z) => {
      if (wide()) return o(i, ...z);
      const x = RACES[+i];
      if (x.nd && !inn(x)) return;
      if (inn(x) && cur().n === "race" && cur().p.k == null) cur().p.k = def(x);
      if (inn(x)) return put(() => {
        S.races = S.races.filter((n) => n !== x.n);
        delete S.rk8[x.n];
      }, "내 대회에서 삭제했어요");
      const p = cur().n === "race" ? cur().p.k : null, k = x.k[p ?? 0];
      put(() => {
        S.races.push(x.n);
        if (k) S.rk8[x.n] = k;
      }, `${day(x)} ${k ? lb(k) : "대회"} 추가`);
    };
  }
  for (const k of ["rprog", "pquick"]) {
    const o = A[k];
    A[k] = (...z) => wide() ? o(...z) : k === "rprog" ? A.pl8(z[0], 0) : A.new9();
  }
  {
    const o = R.newp, m = Mn.newp;
    R.newp = (p) => {
      if (wide()) return o(p);
      setTimeout(() => cur().n === "newp" && A.new9(), 0);
      return "";
    };
    Mn.newp = (...z) => wide() && m ? m(...z) : 0;
  }
  window.RC8 = { def, lb, inn, btn: (x, i, j) => {
    if (x.nd) return "";
    const w = inn(x) && (x.k.length < 2 || def(x) === j);
    return `<button data-one class="k5go gh" ${w ? a("pv8", i) : a("pl8", i, j)}>${w ? "계획 보기" : inn(x) ? "종목 변경" : !wide() && rst(x)[0] === "end" ? "대회 추가" : "계획에 추가"}</button>`;
  } };
})();
