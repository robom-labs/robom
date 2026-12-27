(() => {
  const wd = () => !!$(".wide");
  A.rps9 = (p) => sheet(`<div class="p mo5s"><h2 class="h2">사진 보내기</h2><img src="${p}" alt="보낼 사진" class="mo9p"><div class="ef9"><button class="btn gh" ${a("rph")}>다른 사진</button><button class="btn" ${a("rps2", p)}>보내기</button></div></div>`);
  {
    const o = A.newv2;
    A.newv2 = (id) => {
      const g = (k2) => $("#" + k2).value.trim(), k = ["vq", "v1", "v2"].find((q) => !g(q));
      if (k) toast(k === "vq" ? "투표 제목을 입력해 주세요" : "항목을 2개 이상 입력해 주세요");
      return o(id);
    };
  }
  const copy = (t) => {
    const ok = () => toast("복사했어요"), no = () => toast("복사하지 못했어요");
    try {
      navigator.clipboard.writeText(t).then(ok, no);
    } catch (e) {
      no();
    }
  };
  let T = "", back = null;
  A.mo9c = () => {
    closeSheet();
    copy(T);
  };
  A.mo9r = () => {
    A.rm2("신고");
  };
  const menu = (p) => {
    if (window.TKM && !wd() && p.closest(".mo5o")) return TKM(p);
    window.MM7 = p.dataset.mm;
    const me = !!p.closest(".mo5e.me");
    T = p.textContent;
    sheet(`<div class="p mo5s"><h2 class="h2">${p.closest(".cm") ? "댓글" : "메시지"}</h2><p class="mo9t">${esc(T)}</p><ul class="t5l">${REAL.mm9 ? REAL.mm9(p) : p.dataset.mm != null && !wd() ? `<li><button ${a("r7rp")}><span class="f1"><b>답장</b></span></button></li>` : ""}<li><button ${a("mo9c")}><span class="f1"><b>복사</b></span></button></li>${me ? "" : `<li><button ${a("mo9r")}><span class="f1"><b>신고</b></span></button></li>`}</ul></div>`);
  };
  const at = (e) => !wd() && e.target.closest && e.target.closest(".mo5o .mo5e p[data-mm],.mo5s.cm .mo5e p");
  let lp, x, y;
  const off = () => {
    clearTimeout(lp);
    lp = 0;
  };
  document.addEventListener("pointerdown", (e) => {
    const p = at(e);
    if (!p || e.button) return;
    x = e.clientX;
    y = e.clientY;
    off();
    lp = setTimeout(() => {
      lp = 0;
      menu(p);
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
      if (lp) {
        off();
        menu(p);
      }
    }
  });
})();
