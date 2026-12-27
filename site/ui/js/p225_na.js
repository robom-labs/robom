(() => {
  const ph = () => N5.ph();
  let P = null;
  const us = () => new Set(Object.values(Plan.d).flat().map((x) => x.u));
  {
    const o = A.dg9;
    A.dg9 = (...z) => {
      const q = P;
      if (!ph() || !q) return o(...z);
      P = null;
      const b = us(), t = TS.t, r = o(...z);
      Object.values(Plan.d).flat().forEach((x) => {
        if (!b.has(x.u) && x.k === "run") x.t = q.t;
      });
      if (cur().n === "today") TS.t = t;
      Plan.save();
      const e = $("#skhr"), y = view().scrollTop;
      if (e && cur().n === "today") {
        re();
        view().scrollTop = y;
      }
      return r;
    };
  }
  {
    const o = A.dg9;
    A.dg9 = (...z) => {
      if (!ph() || !z[0] || typeof z[0] === "object") return o(...z);
      const t0 = window.toast;
      window.toast = (t, ...q) => t0(String(t).replace("추가했어요", "변경했어요"), ...q);
      try {
        return o(...z);
      } finally {
        window.toast = t0;
      }
    };
  }
  if (T9.w0) {
    const o = T9.w0;
    T9.w0 = (p, ...q) => p ? o(p, ...q) : "";
  }
  {
    const o = A.tadd;
    A.tadd = (...z) => {
      P = null;
      return o(...z);
    };
  }
  {
    const o = A.radd;
    A.radd = (h) => {
      if (!ph()) return o(h);
      h = +h;
      const e = T9.ez9();
      closeSheet();
      P = { t: String(h % 24).padStart(2, "0") + ":00" };
      const p = P;
      S.ad9 = iso(dadd(T0, Math.floor(h / 24)));
      const f = A.tadd;
      D9add(e);
      S.ad9 = null;
      const t = document.querySelector("#layer .s9 .h2");
      if (P === p && t) t.textContent = `${h % 24}시 ${t.textContent}`;
    };
  }
  {
    const o = A.lz;
    A.lz = (...z) => {
      const r = o(...z);
      if (ph() && LZ !== null) cur().stay = () => {
        delete cur().stay;
        if (LZ === null || !document.querySelector(".lkw .ph.z")) return false;
        o(LZ);
        return true;
      };
      return r;
    };
  }
  A.gps7 = () => {
    S.gps8 = 0;
    save();
    closeSheet();
    toast("현재 위치를 켰어요");
  };
  const D9add = (e) => add9("run", e.id, e.m, e.g && e.g.g ? e.g : void 0);
  try {
    xclr();
  } catch (e) {
  }
})();
