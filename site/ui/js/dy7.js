(() => {
  const app = $("#app"), lay = $("#layer"), nar = () => !app.classList.contains("wide"), WD_ = { 일: "일요일", 월: "월요일", 화: "화요일", 수: "수요일", 목: "목요일", 금: "금요일", 토: "토요일" };
  const mine = () => lay.querySelector(".ds7");
  let cur_ = null;
  const off = () => {
    const c = cur_;
    cur_ = null;
    if (!c) return;
    if (c.k === "o") {
      if (T9.U.o) T9.U.o = null;
    } else if (c.b && c.b.isConnected) A.ho8(c.u);
    document.querySelectorAll("#view li.op").forEach((e) => {
      e.classList.remove("op");
      const b = e.querySelector(".pk5h");
      b && b.setAttribute("aria-expanded", "false");
    });
  };
  const mm7 = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), z = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${z}` : `${m}:${z}`;
  };
  const done7 = (b, u) => {
    let f;
    try {
      f = u && T9.F9(u);
    } catch (e) {
    }
    const x = f && f[2];
    if (!x || x.k !== "run" || !x.done) return;
    b.querySelectorAll(".pk5c,.k5w1,.k5ds").forEach((e) => e.remove());
    const d = +f[0].slice(8), i = f[0].slice(0, 7) === TODAY.slice(0, 7) ? RC.findIndex((z2) => z2[0] === d && (x.dk == null || Math.abs(z2[2] - x.dk) < 0.15)) : -1, z = i >= 0 ? RC[i] : null, s = z ? z[3].split(":").reduce((q, v) => q * 60 + +v, 0) : (x.did || x.m) * 60, km = z ? z[2] : x.dk, C = [[mm7(s), "시간"], km >= 0.1 ? [N5.pf(s / km), "페이스"] : 0, [1, 2, 3].includes(x.fe) ? [["쉬움", "보통", "힘듦"][x.fe - 1], "체감 강도"] : 0].filter(Boolean);
    b.insertAdjacentHTML("afterbegin", `<div class="dn7r">${C.map(([v, n]) => `<span><b class="${/\d/.test(v) ? "" : "t"}">${v}</b>${n}</span>`).join("")}</div>${i >= 0 ? `<button class="btn gh" ${a("dn7", i)}>기록 보기</button>` : ""}`);
  };
  A.dn7 = (i) => {
    T9.U.o = null;
    closeSheet();
    re();
    go("recd", { i: +i });
  };
  const put = () => {
    if (!nar()) return;
    const b = document.querySelector("#view :is(.pk5i,.w7s) .pk5b");
    if (!b) {
      if (mine() && !(cur_ && cur_.k === "h" ? document.querySelector("#view .w7s>button[aria-expanded=true]") : document.querySelector("#view .pk5i.op"))) {
        cur_ = null;
        closeSheet();
      }
      return;
    }
    if (lay.children.length && !mine()) {
      b.remove();
      return;
    }
    const li = b.closest("li"), h = li.querySelector(".pk5h,button"), g = li.dataset.g || ((t) => /힐|언덕|오르막/.test(t) ? "h" : /걷기/.test(t) ? "w" : /이지|LSD|회복/.test(t) && !/롱런/.test(t) ? "e" : /롱런/.test(t) ? "l" : /레이스/.test(t) ? "r" : /템포|빌드업/.test(t) ? "t" : /인터벌/.test(t) ? "f" : "")((li.querySelector(".pkn") || {}).textContent || ""), d = li.querySelector(".pkd"), nm = li.querySelector(".nm") || li.querySelector(".pkn>b") || li.querySelector("b.el"), km = li.querySelector(".pkm"), gl = li.querySelector(".gl7"), dd = d && d.querySelector("b"), nn = d && d.querySelector("small");
    b.remove();
    const u = (h.dataset.a || "").split("|")[1], o = (h.dataset.a || "").startsWith("o9");
    const head = `<div class="ds7h"><p>${dd ? `${WD_[dd.textContent.trim()] || ""} ${nn ? nn.textContent + "일" : ""}` : ""}</p><div><b class="nm">${nm ? [...nm.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim() || nm.textContent.trim() : ""}</b><span class="pkm">${km ? km.innerHTML : ""}</span></div>${gl ? `<small>${gl.textContent}</small>` : ""}</div>`;
    const w = document.createElement("div");
    w.className = "p s9 ds7";
    if (g) w.dataset.g = g;
    const hh = !o && N5.ph() ? `<h2 class="h2">${nn ? nn.textContent + "일 " : ""}${dd ? WD_[dd.textContent.trim()] || "" : ""}</h2>` : "";
    w.innerHTML = hh + (hh ? head.replace(/<p>.*?<\/p>/, "") : head);
    done7(b, o ? u : null);
    w.append(b);
    if (hh) {
      w.classList.add("h7");
      w.insertAdjacentHTML("beforeend", `<button class="btn" ${a("close")}>닫기</button>`);
    }
    if (mine()) {
      const y = lay.querySelector(".sh").scrollTop;
      const q = mine().querySelector("h2"), z = w.querySelector("h2");
      if (q && z) z.style.cssText = q.style.cssText;
      else if (z) z.remove();
      mine().replaceWith(w);
      lay.querySelector(".sh").scrollTop = y;
    } else if (hh) sheet(w.outerHTML);
    else {
      sheet('<div class="ds7"></div>');
      mine().replaceWith(w);
    }
    cur_ = { k: o ? "o" : "h", u, b: document.querySelector("#view") };
  };
  const o9 = A.o9;
  A.o9 = (u) => {
    if (!nar()) return o9(u);
    T9.U.o = T9.U.o === u ? null : u;
    re();
  };
  new MutationObserver(() => {
    if (cur_ && !mine()) off();
  }).observe(lay, { childList: true });
  new MutationObserver(put).observe($("#view"), { childList: true, subtree: true });
})();
