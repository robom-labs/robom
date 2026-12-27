(() => {
  let D = null;
  fetch("data/pc.json").then((r) => r.json()).then((j) => {
    D = j;
    document.querySelectorAll(".pc7[data-pc]").forEach((e) => {
      const h = at(e.dataset.pc, +e.dataset.w, +e.dataset.h);
      if (h && !e.querySelector(".pc7i")) e.insertAdjacentHTML("afterbegin", h);
    });
    const m = document.getElementById("mpc");
    if (m) document.querySelectorAll("#mpc .pc7").forEach((e) => {
      const c = e._c;
    });
  }).catch(() => {
  });
  const G = { "강변": '<path d="M3 9c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 15c3 0 3 2 6 2s3-2 6-2 3 2 6 2"/>', "공원": '<path d="M12 21v-6M12 15c-4 0-6-2.200-6-5 0-3.500 3-7 6-7s6 3.500 6 7c0 2.800-2 5-6 5z"/>', "트랙": '<rect x="2.500" y="6" width="19" height="12" rx="6"/><rect x="6.500" y="10" width="11" height="4" rx="2"/>', "산": '<path d="M2.500 19l6.500-11 4 6.500 2.500-3.500 6 8z"/>' }, g = (t) => /강변|호수|해안/.test(t) ? "강변" : /공원/.test(t) ? "공원" : /트랙/.test(t) ? "트랙" : "산", at = (id, W, H) => {
    const r = D && D.c[id];
    if (!r) return "";
    const [p, i, w, h] = r, n = D.n, k = Math.min(W / w, H / h), cw = 300 * k, ch = 200 * k, x = i % n * cw + (cw - w * k) / 2, y = Math.floor(i / n) * ch + (ch - h * k) / 2;
    return `<b class="pc7i" style="width:${(w * k).toFixed(1)}px;height:${(h * k).toFixed(1)}px;background-image:url(img/pc/_${p}.webp);background-size:${(cw * n).toFixed(1)}px auto;background-position:-${x.toFixed(1)}px -${y.toFixed(1)}px"></b>`;
  }, no = (t) => `<b class="pc7n"><svg viewBox="0 0 24 24">${G[g(t)]}</svg></b>`;
  window.PC7 = { ok: () => !!D, has: (c) => !!(D && D.c[c.i]), h: (c, W, H) => at(c.i, W, H) || (c.p && c.p.length > 1 && typeof cmap === "function" && !document.querySelector("#app.wide") ? `<b class="pc7m">${cmap(c, W, H, void 0, 4)}</b>` : no(c.ty || c.k || "")), cr: (c) => {
    const r = D && D.c[c.i];
    return r ? [r[4], r[5]] : null;
  }, big: (c) => {
    const r = D && D.c[c.i];
    return r && r[7] ? `img/pc/${r[7]}.webp` : "";
  }, g: (id) => D && D.c[id] };
})();
