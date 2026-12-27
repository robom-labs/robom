(() => {
  const wide = () => !!document.querySelector("#app.wide");
  {
    let T0 = 0, P0 = 0, K = "";
    const t = () => $("#toast"), key = () => {
      const c = cur(), l = $("#layer");
      return [tab, c && c.n, c && JSON.stringify(c.p || {}), stack.length, l && l.innerHTML ? 1 : 0].join("|");
    }, off = () => {
      const e = t();
      clearTimeout(tt);
      e.className = "";
      e.style.removeProperty("top");
    }, chk = () => {
      const k = key(), k0 = K;
      K = k;
      if (k !== k0 && !wide() && P0 > T0 && t().classList.contains("on")) off();
    };
    new MutationObserver((L) => {
      if (t().classList.contains("on") && L.some((m) => m.type === "childList")) T0 = performance.now();
    }).observe(t(), { childList: true, subtree: true });
    const tap = (e) => {
      if (!t().contains(e.target)) P0 = performance.now();
    };
    addEventListener("pointerdown", tap, true);
    addEventListener("popstate", () => {
      P0 = performance.now();
      setTimeout(chk, 0);
    });
    addEventListener("keydown", tap, true);
    {
      const o = paint;
      paint = function(...q) {
        const r = o.apply(this, q);
        chk();
        return r;
      };
    }
    {
      const o = sheet;
      sheet = function(...q) {
        const r = o.apply(this, q);
        chk();
        return r;
      };
    }
    addEventListener("click", () => setTimeout(chk, 0));
  }
  {
    const o = A.w7x;
    A.w7x = (...q) => {
      const r = o(...q), e = $("#toast");
      if (!wide() && e.classList.contains("on") && e.querySelector("[data-un]")) {
        clearTimeout(tt);
        e.className = "";
      }
      return r;
    };
  }
  {
    const go = () => {
      for (const w of [0, 320]) setTimeout(() => {
        if (!wide() && document.getElementById("mxv") && window.MX9) MX9.ask();
      }, w);
    }, o = A.pan5c, m = Mn.find;
    if (o) A.pan5c = (...q) => {
      const r = o(...q);
      go();
      return r;
    };
    if (m) Mn.find = (...q) => {
      const r = m(...q);
      go();
      return r;
    };
  }
})();
