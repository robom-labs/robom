(() => {
  const G = (t) => {
    t = (t || "").trim();
    return /^(달리기와 걷기|걷기)/.test(t) ? "w" : /^(힐|언덕|오르막)/.test(t) ? "h" : /^(이지|조깅|회복|리커버리|LSD|존 2)/.test(t) ? "e" : /^(롱런|장거리)/.test(t) ? "l" : /^(페이스|레이스페이스|대회 페이스)/.test(t) ? "r" : /^(템포|역치|빌드업|지속|크루즈)/.test(t) ? "t" : /^(인터벌|파틀렉|스피드|반복|야소|질주|변속)/.test(t) ? "f" : "";
  };
  const nn = (e) => {
    if (e.classList.contains("ns") || e.children.length) return;
    e.classList.add("ns");
    e.innerHTML = e.textContent.replace(/[\d][\d.,:]*/g, (m) => '<span class="nn">' + m + "</span>");
  };
  const FZ = ".r5hh>h2,.mo5h>h1.nm,.m5z>h1,.mo5p3>h1,.pl5h>h1,.p9-q .p9-n,.gh5>h1:not(.gh6),.ly9 .lyt b";
  const fz = (e) => {
    const t = e.textContent;
    if (e.dataset.fz === t || !e.offsetParent) return;
    e.dataset.fz = t;
    e.style.whiteSpace = "nowrap";
    e.style.letterSpacing = "";
    for (const s of [40, 32, 24]) {
      e.style.setProperty("font-size", s + "px", "important");
      if (e.scrollWidth <= e.clientWidth + 1) return;
    }
    e.style.whiteSpace = "normal";
  };
  const own = (b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("");
  const tag = () => {
    const a = document.querySelector("#app");
    if (!a || a.classList.contains("wide")) return;
    a.querySelectorAll(".pk5i:not(.ty)").forEach((li) => {
      const b = li.querySelector(".pkn>b");
      if (!b) return;
      const g = G(own(b));
      li.classList.add("ty");
      if (g) li.dataset.g = g;
      const t = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      if (t) {
        const s = document.createElement("em");
        s.className = "nm" + (t.textContent.trim().length > 5 ? " lg7" : "");
        s.textContent = t.textContent;
        t.replaceWith(s);
      }
      const sm = b.querySelector("small"), p = sm && [...sm.childNodes].find((n) => n.nodeType === 3 && /\d[:']\d\d/.test(n.textContent));
      if (p) {
        const s = document.createElement("span");
        s.className = "pc";
        s.textContent = p.textContent.trim().replace(/\s*~\s*/, "~");
        p.replaceWith(s);
      }
    });
    a.querySelectorAll(".t5l li:not(.ty)").forEach((li) => {
      li.classList.add("ty");
      const b = li.querySelector(".f1>b");
      const g = b && /t5r/.test(li.firstElementChild.dataset.a || "") ? G(b.textContent) : "";
      if (g) li.dataset.g = g;
    });
    a.querySelectorAll(".pk5c b:not(.tu)").forEach((b) => {
      b.classList.add("tu");
      if (!b.children.length) b.innerHTML = b.textContent.trim().replace(/([가-힣a-zA-Z]+)/g, "<small>$1</small>").replace(/(\d) <small>/g, "$1<small>").replace(/^(\d{1,2})<small>(분|회)<\/small>$/, '<i class="d2">$1</i><small>$2</small>');
    });
    a.querySelectorAll(".rc5 .t5l li:not(.rk)").forEach((li) => {
      li.classList.add("rk");
      const q2 = li.querySelector(".f1>small"), m = q2 && !q2.children.length && q2.textContent.match(/^(.*?), (.*)$/);
      if (m && /km|하프|풀/.test(m[2])) {
        q2.innerHTML = "<span></span><u></u>";
        q2.firstChild.textContent = m[1];
        q2.lastChild.innerHTML = m[2].split(/([가-힣]+)/).map((t) => /[가-힣]/.test(t) ? '<i class="ko">' + t + "</i>" : t).join("");
      }
    });
    a.querySelectorAll(".c5g button:not(.ty),.k5w7 button:not(.ty)").forEach((b) => {
      b.classList.add("ty");
      const l = b.getAttribute("aria-label") || "", g = /힐|언덕|오르막/.test(l) ? "h" : /인터벌|질주|반복/.test(l) ? "f" : /레이스/.test(l) ? "r" : /템포|빌드업|점점/.test(l) ? "t" : /롱런|LSD/.test(l) ? "l" : /걷기/.test(l) ? "w" : /이지|회복/.test(l) ? "e" : "";
      if (g && /\bc-/.test(b.className)) b.dataset.g = g;
    });
    a.querySelectorAll(".mo5:not(.mk) .t5l em:not(.nk)").forEach((e) => {
      e.classList.add("nk");
      const m = !e.children.length && e.textContent.trim().match(/^([\d.:]+)\s*(km|명|분|개)?$/);
      if (m) {
        e.classList.add("nu");
        e.innerHTML = m[1] + (m[2] ? "<small>" + m[2] + "</small>" : "");
      }
    });
    a.querySelectorAll(".dcd .dcg i,.m5y>p>span,.mo5q em").forEach(nn);
    a.querySelectorAll(".pk5i .gl7,.pk5i .pkn small").forEach((e) => /^아침/.test(e.textContent) && nn(e));
    a.querySelectorAll(".hln .s14").forEach((e) => {
      const p = e.closest(".p"), h = p && p.querySelector("h1.d34");
      if (h) {
        p.classList.add("p9-fin");
        nn(e);
      }
    });
    a.querySelectorAll(".rc5r .t5l .f1>b:not(.tp)").forEach((e) => {
      e.classList.add("tp");
      const t = e.textContent;
      if (/월 \d+일/.test(t)) {
        e.classList.add("t7d");
        nn(e);
      } else if (/\d원$|^무료/.test(t)) {
        e.classList.add("t7f");
        nn(e);
      } else e.classList.add("t7p");
    });
    a.querySelectorAll(".t5l small>i:not(.tc):not(.ko)").forEach((e) => {
      const m = /^오늘 (.+)/.exec(e.textContent), g = m && G(m[1]);
      if (m) {
        e.classList.add("tc");
        if (g) e.dataset.g = g;
      }
    });
    a.querySelectorAll(FZ).forEach(fz);
    a.querySelectorAll(".gh5:not(.ty)").forEach((d) => {
      d.classList.add("ty");
      const h = d.querySelector("h1"), g = h && G(h.textContent);
      if (g) d.dataset.g = g;
      d.querySelectorAll(".gh5k b").forEach((b) => b.textContent = b.textContent.replace(/\s*~\s*/, "~"));
    });
  };
  window.TYX = () => tag();
  window.TY7 = tag;
  let q = 0;
  new MutationObserver(() => {
    if (!q) {
      q = 1;
      requestAnimationFrame(() => {
        q = 0;
        tag();
      });
    }
  }).observe(document.querySelector("#app"), { childList: true, subtree: true });
})();
