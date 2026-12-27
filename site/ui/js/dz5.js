(() => {
  const f = (e) => {
    const v = e.target;
    if (!v || !v.querySelector) return;
    const w = v.id === "view" ? v.querySelector(".wk5:not(.thm *)") : v.classList && v.classList.contains("wk5") ? v : null;
    if (w) document.querySelector("#app").classList.toggle("scd", v.scrollTop > 6 || document.querySelector("#app").classList.contains("now"));
  };
  document.addEventListener("scroll", f, true);
  new MutationObserver(() => {
    const v = document.querySelector("#view"), k = v && v.querySelector(".wk5:not(.thm *)");
    if (k) document.querySelector("#app").classList.toggle("scd", v.scrollTop > 6 || k.scrollTop > 6 || document.querySelector("#app").classList.contains("now"));
  }).observe(document.querySelector("#view") || document.body, { childList: true });
})();
(() => {
  const o = A.o9;
  if (!o) return;
  A.o9 = (...q) => {
    o(...q);
    if (document.querySelector("#app.wide")) return;
    requestAnimationFrame(() => {
      const l = document.querySelector(".wk5 .pk5i.op");
      if (!l) return;
      let v = l.parentElement;
      while (v && !(v.scrollHeight > v.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(v).overflowY))) v = v.parentElement;
      if (!v) return;
      const d = l.getBoundingClientRect(), b = v.getBoundingClientRect(), n = (document.querySelector("#nav,.nav,nav") || { getBoundingClientRect: () => ({ top: innerHeight }) }).getBoundingClientRect().top;
      if (d.bottom > n - 8) {
        const p = document.querySelector("#app");
        p.classList.add("scd", "now");
        v.scrollBy({ top: Math.min(d.top - b.top - 118, S.fs === "big" ? 113 : 999, d.bottom - n + 16), behavior: "smooth" });
        setTimeout(() => p.classList.remove("now"), 400);
      }
    });
  };
})();
