(() => {
  const app = $("#app"), lay = $("#layer"), nar = () => !app.classList.contains("wide");
  const rk = ([n, , z]) => /선글라스|덧입는|넥워머/.test(n) ? 5 : z === "up" ? 0 : z === "lg" ? 1 : /러닝화$/.test(n) ? 4 : z === "ft" || z === "hn" || z === "nk" ? 3 : 2;
  const SH7 = { "귀 덮는 헤드밴드": "헤드밴드", "방한 러닝 바지": "방한 바지" };
  for (const k in GEAR) {
    const o = GEAR[k];
    GEAR[k] = (g) => nar() ? o(g).map((q) => SH7[q[0]] ? [SH7[q[0]], ...q.slice(1)] : q).sort((p, q) => rk(p) - rk(q)) : o(g);
  }
  const TP = ["얇은 장갑", "물 500ml", "얇은 조끼", "얇은 바람막이", "바람막이", "마른 양말", "선크림", "허리 랜턴"], tr = (s) => {
    const i = TP.indexOf(s.replace(/<[^>]+>/g, ""));
    return i < 0 ? 9 : i;
  }, L0 = lookCard;
  lookCard = (x) => {
    let h = L0(x);
    if (!nar()) return h;
    h = h.replace(/(긴팔과 바람막이<\/b>)<small>[^<]*<\/small>/, "$1");
    const n = (h.match(/class="lki /g) || []).length, i = h.lastIndexOf("</button>") + 9;
    if (n) h = h.slice(0, i) + '<i class="lk0"></i>'.repeat(Math.max(0, 6 - n)) + h.slice(i);
    return h.replace(/(<div class="tp5"><b>[^<]*<\/b>)([\s\S]*?)(<\/div>)/, (m, p, q, r) => p + (q.match(/<span[\s\S]*?<\/span>/g) || []).sort((s, t) => tr(s) - tr(t)).join("") + r);
  };
  const H0 = A.hrs;
  A.hrs = (...q) => {
    H0(...q);
    if (!nar()) return;
    const s = lay.querySelector(".sh"), p = s && s.querySelector(".p");
    if (!p || !p.querySelector(".hrh")) return;
    const e = p.querySelector(".hrx"), b = document.createElement("div");
    b.className = "hx7" + (e ? " on" : "");
    if (e) {
      const n = e.closest(".ohw").querySelector(".hrr>b");
      b.innerHTML = `<b>${n ? n.textContent : ""}</b>`;
      b.append(e);
    }
    p.append(b);
  };
  const pth = (e, r) => {
    const o = [];
    for (let q = e; q && q !== r; q = q.parentElement) o.unshift([...q.parentElement.children].indexOf(q));
    return o.join(".");
  }, at = (r, p) => p === "" ? r : p.split(".").reduce((e, i) => e && e.children[i], r);
  const id = () => [lay.children.length ? (lay.querySelector("h1,h2") || {}).textContent || "창" : "", stack.length, (cur() || {}).n].join("|");
  const sel = ".on,.sl,[aria-pressed],[aria-selected],[aria-checked]", go_7 = /^(ly9|lys9|m7o|back|tab|go|n9mode)$/;
  let R7 = null;
  const grp = (b) => {
    const c = {};
    b.parentElement.querySelectorAll("button[data-a]").forEach((e) => {
      const s = getComputedStyle(e);
      c[e.dataset.a] = [s.backgroundColor, s.color, e.matches(".on,.sl,[aria-pressed=true],[aria-selected=true]")];
    });
    return c;
  };
  addEventListener("click", (e) => {
    R7 = null;
    if (!nar()) return;
    const b = e.target.closest && e.target.closest("#app button[data-a]");
    if (!b || b.closest("#bar")) return;
    const f = b.dataset.a.split("|")[0];
    if (go_7.test(f) || !(b.matches(sel) || b.parentElement.querySelector(":scope>:is(.on,[aria-pressed=true])"))) return;
    const S7 = [];
    [$("#view"), lay].forEach((r) => [r, ...r.querySelectorAll("*")].forEach((q) => {
      if (q.scrollWidth > q.clientWidth + 1 && q.clientWidth || q.scrollHeight > q.clientHeight + 1 && q.clientHeight) {
        const o = getComputedStyle(q);
        if (/auto|scroll/.test(o.overflowX + o.overflowY)) S7.push([r, pth(q, r), q.classList[0] || "", q.scrollLeft, q.scrollTop]);
      }
    }));
    R7 = { id: id(), S7, a: b.dataset.a, g: grp(b), t: /^(tt|mt|bt5|tab5c|v218|m218|e218|d218)$/.test(f) };
  }, true);
  const back7 = (r, top) => {
    if (!r || r.id !== id()) return;
    r.S7.forEach(([o, p, c, x, y]) => {
      const q = at(o, p);
      if (!q || (q.classList[0] || "") !== c || c === "e8b" || c === "k218" || c === "e8r" || c === "sc" || q.id === "ms" && q.closest(".e8on")) return;
      if (q.scrollLeft !== x || top && q.scrollTop !== y) {
        const b = q.style.scrollBehavior;
        q.style.scrollBehavior = "auto";
        if (q.scrollLeft !== x) q.scrollLeft = x;
        if (top && q.scrollTop !== y) q.scrollTop = y;
        q.style.scrollBehavior = b;
      }
    });
  };
  document.addEventListener("click", () => {
    const r = R7;
    R7 = null;
    if (!r) return;
    back7(r, !r.t);
    const b = [...app.querySelectorAll("button[data-a]")].find((e) => e.dataset.a === r.a && e.offsetWidth);
    if (b && r.id === id() && b.animate) b.parentElement.querySelectorAll("button[data-a]").forEach((e) => {
      const o = r.g[e.dataset.a];
      if (!o) return;
      const s = getComputedStyle(e);
      if (o[2] !== e.matches(".on,.sl,[aria-pressed=true],[aria-selected=true]") && (s.backgroundColor !== o[0] || s.color !== o[1])) ;
    });
    requestAnimationFrame(() => back7(r, !r.t));
  });
  const tb = $("#toast"), T1 = toast;
  toast = (...q) => {
    const v = $("#view"), on = tb.classList.contains("on"), b = getComputedStyle(v).bottom;
    T1(...q);
    if (nar() && !on) v.style.setProperty("bottom", b, "important");
  };
  const tbp = () => {
    if (!nar() || !tb.classList.contains("on")) return;
    const ap = $("#app"), R = ap.getBoundingClientRect(), k = R.height / ap.offsetHeight || 1, B = R.bottom, C = "button,a,input,textarea,[role=button]";
    if ($("#lv")) {
      tb.removeAttribute("data-b");
      return;
    }
    const see = (e, m = 240) => {
      const r = e.getBoundingClientRect();
      return r.width > 20 && r.height > 20 && r.top < B - 8 && r.bottom > B - m * k && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })) ? r : 0;
    }, sh = [...ap.querySelectorAll("#layer.on .sh")].pop(), scr = (e) => {
      for (let s = e.parentElement; s && s !== ap; s = s.parentElement) {
        const o = getComputedStyle(s).overflowY;
        if ((o === "auto" || o === "scroll") && s.scrollHeight > s.clientHeight + 2) return 1;
      }
      return 0;
    }, low = (root, m = 320, all = 0) => {
      const L = [...root.querySelectorAll(C)].filter((e) => all || !scr(e)).map((e) => see(e, m)).filter((r) => r && (!all || r.height < 160 * k)), h = tb.offsetHeight;
      let y2 = B;
      for (let i = 0; i < 5; i++) {
        const H = L.filter((r) => r.bottom > y2 - (10 + h) * k && r.top < y2 - 10 * k);
        if (!H.length) return y2;
        y2 = Math.min(...H.map((r) => r.top));
        if (B - y2 > 250 * k) break;
      }
      const q = sh ? sh.getBoundingClientRect().top : 0;
      return q - R.top > (h + 130) * k ? q : B;
    };
    let y = B;
    const hx = $("#hubx");
    if (sh) y = low(sh);
    else if (hx) y = low(hx, 150);
    else {
      [...ap.children].forEach((c) => {
        if (c === tb || c.id === "view" || c.id === "layer" || c.id === "lst") return;
        [.../^(bar|band|t20|aw9)$/.test(c.id) ? [c] : c.matches(C) ? [c] : c.querySelectorAll(C)].forEach((e) => {
          const r = see(e);
          if (r && r.bottom > B - 240 * k) y = Math.min(y, r.top);
        });
      });
      {
        const V = [...$("#view").querySelectorAll(C)].filter((e) => {
          for (let s = e; s && s.id !== "view"; s = s.parentElement) {
            const q = getComputedStyle(s).position;
            if (/sticky|fixed/.test(q) || q === "absolute" && s.offsetHeight < ap.offsetHeight * 0.5 && !scr(e)) return 1;
          }
          return 0;
        }).map((e) => see(e)).filter((r) => r && r.height < 160 * k), h = tb.offsetHeight, y0 = y;
        for (let i = 0; i < 4; i++) {
          const H = V.filter((r) => r.bottom > y - (10 + h) * k && r.top < y - 10 * k);
          if (!H.length) break;
          y = Math.min(...H.map((r) => r.top));
        }
        if (y0 - y > 170 * k) y = y0;
      }
      if (y === B) y = low($("#view"), 320, 1);
      if (y === B) y = low($("#view"));
    }
    let g8 = 0;
    if (!sh && !hx && y < B) for (const e of document.elementsFromPoint(R.left + R.width / 2, y - 4 * k)) {
      if (tb.contains(e)) continue;
      let s = e;
      while (s && s.id !== "view" && s !== ap && !s.matches(".mo5f") && !/sticky|fixed/.test(getComputedStyle(s).position)) s = s.parentElement;
      if (s && s.id !== "view" && s !== ap) {
        const t = s.getBoundingClientRect().top;
        if (t < y && y - t < 30 * k) g8 = Math.max(0, (y - t) / k - 2);
      }
      break;
    }
    ap.style.setProperty("--tb", Math.round((B - Math.max(y, R.top + 130 * k)) / k + g8) + 10 + "px");
    tb.dataset.b = 1;
  };
  new MutationObserver(() => {
    tbp();
    [60, 360].forEach((z) => setTimeout(tbp, z));
    if (!tb.classList.contains("on")) $("#view").style.removeProperty("bottom");
  }).observe(tb, { attributes: true, attributeFilter: ["class"] });
  let N7 = {}, n0 = "";
  const big7 = () => {
    if (!nar()) return;
    const c = (cur() || {}).n + tab;
    if (c !== n0) {
      n0 = c;
      N7 = {};
    }
    $$("#view .gh5m>.m7b>small>u").forEach((u, i) => {
      const b = u.parentElement.previousElementSibling, t = b ? b.textContent.trim() : "";
      if (!/^\d+$/.test(t)) return;
      const k = N7[i] = N7[i] || (+t >= 80 ? 3 : 2), v = (Math.max(0, k - t.length) * b.getBoundingClientRect().width / t.length).toFixed(1) + "px";
      if (u.style.getPropertyValue("--s7u") !== v) u.style.setProperty("--s7u", v);
    });
  };
  new MutationObserver(big7).observe($("#view"), { childList: true, subtree: true });
  big7();
  new MutationObserver(() => {
    const s = nar() && lay.querySelector(".s9 .sw9");
    if (!s || s.parentElement.querySelector(".sw9~p")) return;
    const p = document.createElement("p");
    p.className = "z7";
    s.after(p);
  }).observe(lay, { childList: true });
})();
