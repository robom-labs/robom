(() => {
  const wd = () => !!document.querySelector("#app.wide"), $q = (s) => document.querySelector(s), li = (t, z) => `<li><button ${z}><span class="f1"><b>${t}</b></span></button></li>`;
  const last = (m) => !m ? "" : m[0] === "vote" ? "투표" : m[3] ? m[3].at ? "내 위치" : /^e8:/.test(m[3].im || "") ? "[이모티콘] " + E8.word(m[3].im.slice(3)) : m[3].st ? "이모티콘" : "사진" : m[1];
  const keep = (f, z) => {
    const y2 = $q("#ms"), t = z != null ? z : y2 ? y2.scrollTop : 0, s = () => {
      const e = $q("#ms");
      if (e) e.scrollTop = t;
    };
    f();
    re();
    s();
    requestAnimationFrame(s);
    return t;
  };
  const room = () => cur().n === "room" ? cur().p.id : null;
  window.TKM = (el) => {
    const b = el.closest("[data-mi]"), id = room();
    if (!b || id == null) return;
    const i = +b.dataset.mi, m = (MS[id] || [])[i];
    if (!m) return;
    window.MM7 = String(i);
    const v = m[0] === "vote", me = v ? !!(m[1] && m[1].me) : m[0] === "me", k = el.dataset.e8, tx = !v && !m[3];
    sheet(`<div class="p mo5s"><h2 class="h2">${v ? "투표" : k ? "이모티콘" : m[3] ? m[3].at ? "위치" : last(m) : "메시지"}</h2>${k ? `<div class="e8y">${b.querySelector(".e8m").innerHTML}</div>` : tx ? `<p class="mo9t">${esc(m[1])}</p>` : v ? `<p class="mo9t">${esc((m[1] || VT0).q)}</p>` : ""}<ul class="t5l">${tx ? li("답장", a("r7rp")) + li("복사", a("w1cp")) : ""}${k ? li(E8.P.f.includes(k) ? "즐겨찾기 해제" : "즐겨찾기에 추가", a("e8f", k)) : ""}${me ? li("삭제", a("w1dl")) : li("신고", a("mo9r")) + (v ? "" : li("차단", a("blk", m[0])))}</ul></div>`);
  };
  A.w1cp = () => {
    const m = (MS[room()] || [])[+window.MM7];
    closeSheet();
    if (!m) return;
    const no = () => toast("복사하지 못했어요");
    try {
      navigator.clipboard.writeText(m[1]).then(() => toast("복사했어요"), no);
    } catch (e) {
      no();
    }
  };
  A.w1dl = () => {
    const id = room(), L = MS[id], i = +window.MM7, m = L && L[i], r = TKR.find((x2) => x2.id === id);
    closeSheet();
    if (!m || !(m[0] === "me" || m[0] === "vote" && m[1] && m[1].me)) return;
    const l0 = r && [r.l, r.t], end = i === L.length - 1;
    const t0 = keep(() => {
      L.splice(i, 1);
      if (end && r) {
        const z = L[L.length - 1];
        r.l = last(z);
        if (z && z[2]) r.t = z[2];
      }
    });
    toast("삭제했어요", () => {
      const put = () => {
        L.splice(Math.min(i, L.length), 0, m);
        if (end && r) [r.l, r.t] = l0;
      };
      room() === id ? keep(put, t0) : (put(), re());
    });
  };
  const at = (e) => !wd() && e.target.closest && e.target.closest(".mo5o .mo5l,.mo5o .mo5q");
  let lp, x, y;
  const off = () => {
    clearTimeout(lp);
    lp = 0;
  };
  const eat = () => {
    const f = (e) => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener("click", f, { capture: true, once: true });
    const u = () => {
      setTimeout(() => document.removeEventListener("click", f, true), 60);
      removeEventListener("pointerup", u, true);
      removeEventListener("pointercancel", u, true);
    };
    addEventListener("pointerup", u, true);
    addEventListener("pointercancel", u, true);
  };
  document.addEventListener("pointerdown", (e) => {
    const p = at(e);
    if (!p || e.button) return;
    x = e.clientX;
    y = e.clientY;
    off();
    lp = setTimeout(() => {
      lp = 0;
      eat();
      TKM(p);
    }, 450);
  });
  document.addEventListener("pointermove", (e) => {
    if (lp && Math.hypot(e.clientX - x, e.clientY - y) > 8) off();
  });
  ["pointerup", "pointercancel", "scroll"].forEach((t) => document.addEventListener(t, off, true));
  document.addEventListener("contextmenu", (e) => {
    const p = at(e);
    if (p) {
      e.preventDefault();
      off();
      if (!$q("#layer").innerHTML) TKM(p);
    }
  });
})();
