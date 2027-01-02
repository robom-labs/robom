(() => {
  const K = 0.79, MIN = 13, seen = /* @__PURE__ */ new WeakSet(), app = document.querySelector("#app");
  if (!app) return;
  const SKIP = "script,style,svg,textarea,input,select,[contenteditable],[data-map],.leaflet-container,.nofit,.bub,.rbub,.zrun,.zco9";
  const inner = (e) => {
    const c = getComputedStyle(e);
    return e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
  };
  const lines = (n) => {
    const r = document.createRange();
    r.selectNodeContents(n);
    const T = [];
    let l = 1e9, q2 = -1e9;
    for (const b of r.getClientRects()) {
      if (b.width < 1) continue;
      if (!T.some((t2) => Math.abs(t2 - b.top) < b.height * 0.5)) T.push(b.top);
      l = Math.min(l, b.left);
      q2 = Math.max(q2, b.right);
    }
    return { n: T.length, w: q2 - l };
  };
  const fs0 = (c) => parseFloat(c.fontSize);
  const box = (e) => {
    for (let p = e; p && p !== app; p = p.parentElement) {
      const d = getComputedStyle(p).display;
      if (!/^inline$|contents/.test(d)) return p;
    }
    return null;
  };
  // 화면 밖이라 브라우저가 그리지 않고 둔 카드(content-visibility:auto)는 재지 않는다. 재면 한 장씩 억지로 그려져 긴 목록이 멈춘다. 화면에 들어올 때 맞춘다(551)
  const near = /* @__PURE__ */ new WeakSet();
  const far = (x) => x.nodeType === 3 ? 1 : x.nodeType === 1 && !near.has(x) && getComputedStyle(x).contentVisibility === "auto" ? 2 : 3;
  const work = (root) => {
    if (typeof cur === "function" && cur() && cur().n === "room" && !root.closest("#layer")) return;
    const w = document.createTreeWalker(root, 5, far), C = [];
    let n;
    while (n = w.nextNode()) {
      const s = n.nodeValue.trim();
      if (!s || s.length > 46) continue;
      const e = n.parentElement;
      if (!e || seen.has(e) || !e.offsetParent || e.closest(SKIP)) continue;
      seen.add(e);
      C.push([n, e, s]);
    }
    const J = [];
    for (const [n2, e, s] of C) {
      const L = lines(n2);
      if (!L.n) continue;
      const cs = getComputedStyle(e), b = e.closest("button,.chip");
      let av = 0, why = 0;
      if (L.n === 2 && !s.includes("\n")) {
        const x = box(e);
        if (x && x.textContent.trim() !== s && (x !== e || e.childElementCount)) continue;
        av = x === e ? inner(e) : x ? inner(x) : 0;
        why = 1;
      } else if (L.n === 1 && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow === "ellipsis") {
        if (e.childElementCount && e.textContent.trim() !== s) {
          if (fs0(cs) >= 14 && !e.closest(".li")) {
            e.style.whiteSpace = "normal";
            e.style.overflow = "visible";
          }
          continue;
        }
        av = inner(e);
        why = 2;
      } else if (L.n === 1 && b && b !== e && L.w > b.clientWidth - 8 && getComputedStyle(b).overflowX !== "auto") {
        av = b.clientWidth - 10;
        why = 3;
      }
      if (why && av > 30) J.push([n2, e, s, av, why, parseFloat(cs.fontSize)]);
    }
    for (const [n2, e, s, av, why, fs] of J) {
      const o = e.getAttribute("style") || "";
      e.style.whiteSpace = "nowrap";
      e.style.letterSpacing = "-.035em";
      let L = lines(n2);
      const r = Math.min(1, av / L.w);
      if (r >= K && fs * r >= MIN) {
        if (r < 1) e.style.fontSize = Math.floor(fs * r * 10) / 10 + "px";
        L = lines(n2);
        if (L.n === 1 && L.w <= av + 1) continue;
      }
      o ? e.setAttribute("style", o) : e.removeAttribute("style");
      if (why === 1) e.style.textWrapStyle = "balance";
      else if (why === 2 && fs >= 14 && s.length > 8) {
        e.style.whiteSpace = "normal";
        e.style.overflow = "visible";
        e.style.textWrapStyle = "balance";
        e.style.lineHeight = "1.3";
      }
    }
  };
  let q = /* @__PURE__ */ new Set(), t = 0;
  const run = () => {
    t = 0;
    const L = [...q];
    q = /* @__PURE__ */ new Set();
    for (const e of L) if (e.isConnected) work(e);
  };
  const push = (e) => {
    q.add(e);
    t = t || requestAnimationFrame(run);
  };
  new MutationObserver((M) => {
    for (const m of M) {
      if (!m.addedNodes.length) continue;
      const e = m.target;
      if (e.closest && e.closest(".zrun,[data-map]")) continue;
      for (const a of m.addedNodes) if (a.nodeType === 1) {
        push(e);
        break;
      }
    }
  }).observe(app, { childList: true, subtree: true });
  app.addEventListener("contentvisibilityautostatechange", (e) => {
    if (e.skipped || near.has(e.target)) return;
    near.add(e.target);
    push(e.target);
  }, true);
  window.FIT1 = { work: () => work(app), run };
  push(app);
})();
