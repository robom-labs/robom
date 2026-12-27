(() => {
  const SET = STK8, RDY = STK8R, ART = new Set(STK8A.filter((k) => RDY.includes(k[0] - 1))), REC = ((L) => L.every((k) => ART.has(k)) ? L : ["2_01", "2_13", "2_14", "2_12", "7_01", "7_05", "7_13", "2_11"])(["1_01", "1_02", "1_06", "1_10", "1_12", "2_01", "4_01", "6_15"]), KEY = "robom:ui:stk:v1", $1 = (q, r = document) => r.querySelector(q), wd = () => !!(window.WIDE && WIDE.on) || !!document.querySelector("#app.wide");
  let P = { f: [], r: [], o: [...RDY], h: [] };
  try {
    const q = JSON.parse(localStorage.getItem(KEY));
    if (q && Array.isArray(q.o)) {
      P = q;
      P.o = [...q.o.filter((i) => RDY.includes(i)), ...RDY.filter((i) => !q.o.includes(i))];
      P.h = (q.h || []).filter((i) => RDY.includes(i));
      if (P.h.length >= P.o.length) P.h = [];
    }
  } catch {
  }
  const sv = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(P));
    } catch {
    }
  }, word = (k) => SET[k[0] - 1][1][+k.slice(2) - 1], kid = (s, j) => `${s + 1}_${String(j + 1).padStart(2, "0")}`, im = (k, z) => {
    if (ART.has(k)) return `<img class="e8i" src="${window.PKU ? PKU(`img/stk/${k}.webp`) : `img/stk/${k}.webp`}" alt="" width="${z}" height="${z}" draggable="false">`;
    const w = word(k).split(" "), L = [];
    for (const x of w) {
      const l = L.length - 1;
      if (l >= 0 && (L[l] + " " + x).length <= 5) L[l] += " " + x;
      else L.push(x);
    }
    const m = Math.max(...L.map((x) => x.length));
    return `<span class="e8t" style="width:${z}px;height:${z}px;font-size:${Math.min(z * 0.36, z * 1.02 / m, z * 0.86 / L.length).toFixed(1)}px">${L.map((x) => `<b>${x}</b>`).join("")}</span>`;
  };
  const E = { tab: "me", all: 0, sel: null, v: null, ed: null, et: "f", sent: {}, tm: [] };
  const snap = () => {
    const f = P.f.slice(), r = P.r.filter((k) => !f.includes(k)).slice(0, 12);
    E.v = { f, r, g: f.length <= 3 ? REC.filter((k) => !f.includes(k) && !r.includes(k)) : [] };
  };
  const low = () => $1("#app").clientHeight < 700, z0 = () => $1("#app").clientWidth >= 390 && !wd() ? 76 : wd() ? 68 : 72, grid = (L) => `<div class="e8g">${L.map((k) => `<button class="e8c" aria-label="${word(k)}" ${a("e8", k)}>${im(k, z0())}</button>`).join("")}</div>`, hd = (t, r = "", l = "") => `<div class="e8n">${l}<b>${t}</b>${r}</div>`, body = () => {
    const v = E.v;
    if (E.tab !== "me") return grid(SET[E.tab][1].map((_, j) => kid(E.tab, j)).filter((k) => ART.has(k)));
    if (E.all) return hd("즐겨찾기", "", `<button class="ib" aria-label="뒤로" ${a("e8a", 0)}>${ic("back", 20)}</button>`) + grid(v.f);
    const n = (low() && !wd() ? 1 : 2) * (wd() ? col() : 4);
    return (v.f.length ? hd("즐겨찾기", v.f.length > n ? `<button ${a("e8a", 1)}>모두 ${v.f.length}</button>` : "") + grid(v.f.slice(0, n)) : "") + (v.r.length ? hd("최근") + grid(v.r) : "") + (v.g.length ? hd("추천") + grid(v.g) : "");
  }, col = () => $1(".e8w4") ? 4 : 5, tabs = () => `<button class="e8p" aria-label="내 이모티콘" aria-pressed="${E.tab === "me"}" ${a("e8t", "me")}>${document.querySelector("#app.wide") ? ic("star", 22, 1) : "즐겨찾기"}</button><div class="e8r">${P.o.filter((i) => !P.h.includes(i)).map((i) => `<button aria-pressed="${E.tab === i}" ${a("e8t", i)}>${SET[i][0]}</button>`).join("")}</div><button class="e8p" aria-label="이모티콘 편집" ${a("e8e")}>${ic("tune", 22)}</button>`, panel = () => `<div class="e8" role="group" aria-label="이모티콘" style="--e8h:${(low() ? 280 : 360) + ($1("#app").dataset.fs === "big" ? 12 : 0)}px"><div class="e8k">${tabs()}</div><div class="e8b">${body()}</div></div>`, pv = () => E.sel ? `<div class="e8v"><button class="ib e8s" aria-pressed="${P.f.includes(E.sel)}" aria-label="즐겨찾기" ${a("e8s")}>${ic("star", 26, P.f.includes(E.sel))}</button><button class="e8q" aria-label="${word(E.sel)} 보내기" ${a("e8", E.sel)}>${im(E.sel, 96)}</button><button class="ib" aria-label="미리보기 닫기" ${a("e8x")}>${ic("x", 24)}</button></div>` : "";
  const sec = () => $1("#view .mo5o"), on = () => cur().n === "room" && cur().e8;
  const dp = () => {
    const b = $1("#e8v");
    if (b) b.innerHTML = pv();
    document.querySelectorAll("#view .e8c").forEach((x) => x.classList.toggle("on", x.dataset.a === "e8|" + E.sel));
  }, db = () => {
    const b = $1("#view .e8b");
    if (b) {
      b.innerHTML = body();
      b.scrollTop = 0;
    }
    dp();
  }, dt = () => document.querySelectorAll('#view .e8k [data-a^="e8t|"]').forEach((x) => x.setAttribute("aria-pressed", x.dataset.a === "e8t|" + E.tab)), end = () => {
    const m = $1("#ms");
    if (m) m.scrollTop = 1e6;
  }, opn = () => {
    const c = cur(), s = sec();
    if (!s) return;
    c.e8 = 1;
    c.stay = () => c.e8 && !$1("#layer").innerHTML ? (cls(), 1) : 0;
    E.tab = "me";
    E.all = 0;
    E.sel = null;
    snap();
    document.activeElement && document.activeElement.blur();
    s.classList.add("e8on");
    s.insertAdjacentHTML("beforeend", panel());
    $1('#view [data-a="emo"]')?.setAttribute("aria-expanded", "true");
    dp();
    end();
  }, cls = () => {
    const c = cur(), s = sec();
    c.e8 = 0;
    c.stay = null;
    E.sel = null;
    dp();
    if (s) {
      s.classList.remove("e8on");
      $1(".e8", s)?.remove();
    }
    $1('#view [data-a="emo"]')?.setAttribute("aria-expanded", "false");
    end();
  };
  const rr = () => {
    const v = $1("#mi")?.value || "", y = $1("#view .e8b")?.scrollTop || 0, x = $1("#view .e8r")?.scrollLeft || 0;
    re();
    const i = $1("#mi");
    if (i) i.value = v;
    const b = $1("#view .e8b"), r = $1("#view .e8r");
    if (b) b.scrollTop = y;
    if (r) r.scrollLeft = x;
  };
  {
    const o = R.room;
    R.room = (p, c) => {
      let h = o(p, c);
      h = h.replace(/<img src="e8:([1-7]_\d\d)"[^>]*>/g, (_, k) => `<span class="e8m" role="img" tabindex="0" aria-label="이모티콘 ${word(k)}" data-e8="${k}">${im(k, 128)}</span>`);
      if (wd()) return h;
      h = h.replace('<div class="mo5y">', '<div class="mo5y"><div id="e8v">' + (c && c.e8 ? pv() : "") + "</div>").replace(`aria-label="이모티콘"`, `aria-label="이모티콘" aria-expanded="${!!(c && c.e8)}"`);
      if (c && c.e8) h = h.replace('mo5o"', 'mo5o e8on"').replace(/<\/section>\s*$/, panel() + "</section>");
      return h;
    };
  }
  {
    const o = Mn.room;
    Mn.room = (v, p, ...q) => {
      o && o(v, p, ...q);
      const i = $1("#mi");
      if (i && !wd()) i.addEventListener("focus", () => {
        if (on()) cls();
      });
    };
  }
  {
    const o = A.emo;
    A.emo = () => wd() ? o() : on() ? cls() : opn();
  }
  A.e8t = (t) => {
    E.tab = t === "me" ? "me" : +t;
    E.all = 0;
    E.sel = null;
    if (t === "me") snap();
    dt();
    db();
    const r = $1("#view .e8r"), b = r && $1("[aria-pressed=true]", r);
    if (b) {
      const l = b.getBoundingClientRect(), q = r.getBoundingClientRect();
      if (l.left < q.left + 2) r.scrollLeft -= q.left - l.left + 14;
      else if (l.right > q.right - 2) r.scrollLeft += l.right - q.right + 14;
    }
  };
  A.e8a = (n) => {
    E.all = +n;
    E.sel = null;
    db();
  };
  A.e8x = () => {
    E.sel = null;
    dp();
  };
  const star = (k) => {
    const i = P.f.indexOf(k);
    if (i >= 0) {
      P.f.splice(i, 1);
      sv();
      return 0;
    }
    if (P.f.length >= 40) {
      toast("즐겨찾기는 최대 40개예요");
      return -1;
    }
    P.f.unshift(k);
    sv();
    return 1;
  };
  A.e8s = () => {
    star(E.sel);
    dp();
  };
  const why = (k) => {
    const me = (MS[cur().p.id] || []).filter((m) => m[0] === "me").slice(-3), t = Date.now();
    if (me.length === 3 && me.every((m) => m[3] && String(m[3].im).startsWith("e8:"))) return "이모티콘은 연속 최대 3개예요. 메시지를 보내면 다시 보낼 수 있어요";
    if (t - (E.sent[k] || 0) < 3e5) return "같은 이모티콘은 5분에 한 번 보낼 수 있어요";
    E.tm = E.tm.filter((x) => t - x < 3e4);
    if (E.tm.length >= 6) return "잠시 후 다시 보내 주세요";
    return "";
  }, put = (k) => {
    const id = cur().p.id, r = TKR.find((x) => x.id === id), w = why(k);
    if (w) {
      toast(w);
      return 0;
    }
    MS[id].push(["me", "", "방금", { im: "e8:" + k }]);
    E.sent[k] = Date.now();
    E.tm.push(Date.now());
    if (r) {
      r.l = "[이모티콘] " + word(k);
      r.t = "방금";
    }
    P.r = [k, ...P.r.filter((x) => x !== k)].slice(0, 60);
    sv();
    E.sel = null;
    return 1;
  };
  A.e8 = (k) => {
    if (E.sel !== k) {
      E.sel = k;
      dp();
      return;
    }
    if (put(k)) {
      rr();
      end();
    }
  };
  {
    const o = A.snd;
    A.snd = (id) => {
      if (wd() || !on() || !E.sel) return o(id);
      const i = $1("#mi"), t = i.value.trim(), r = TKR.find((x) => x.id === id);
      if (t) {
        MS[id].push(["me", t, "방금"]);
        E.tm.push(Date.now());
        if (r) {
          r.l = t;
          r.t = "방금";
        }
        i.value = "";
      }
      put(E.sel);
      rr();
      dp();
      end();
    };
  }
  const menu = (el) => {
    if (window.TKM && !wd()) return TKM(el);
    const k = el.dataset.e8, me = !!el.closest(".mo5e.me"), f = P.f.includes(k);
    sheet(`<div class="p mo5s"><h2 class="h2">이모티콘</h2><div class="e8y">${im(k, 112)}</div><ul class="t5l"><li><button ${a("e8f", k)}><span class="f1"><b>${f ? "즐겨찾기 해제" : "즐겨찾기에 추가"}</b></span></button></li>${me ? "" : `<li><button ${a("rm2", "신고")}><span class="f1"><b>신고</b></span></button></li>`}</ul></div>`);
  };
  A.e8f = (k) => {
    const n = star(k);
    if (n < 0) return;
    closeSheet();
    toast(n ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 해제했어요");
  };
  let lp, px, py;
  const off = () => {
    clearTimeout(lp);
    lp = 0;
  };
  document.addEventListener("pointerdown", (e) => {
    const m = e.target.closest && e.target.closest(".e8m");
    if (!m || e.button) return;
    px = e.clientX;
    py = e.clientY;
    off();
    lp = setTimeout(() => {
      lp = 0;
      menu(m);
    }, 450);
  });
  document.addEventListener("pointermove", (e) => {
    if (lp && Math.hypot(e.clientX - px, e.clientY - py) > 8) off();
  });
  ["pointerup", "pointercancel", "scroll"].forEach((t) => document.addEventListener(t, off, true));
  document.addEventListener("contextmenu", (e) => {
    const m = e.target.closest && e.target.closest(".e8m");
    if (m) {
      e.preventDefault();
      off();
      if (!$1("#layer").innerHTML) menu(m);
    }
  });
  document.addEventListener("keydown", (e) => {
    const m = document.activeElement;
    if (m && m.classList.contains("e8m") && e.key === "Enter") return menu(m);
    if (m && m.classList.contains("e8c") && /^Arrow/.test(e.key)) {
      const L = [...m.closest(".e8b").querySelectorAll(".e8c")], q = m.getBoundingClientRect(), d = e.key.slice(5);
      let t;
      if (d === "Left") t = L[L.indexOf(m) - 1];
      else if (d === "Right") t = L[L.indexOf(m) + 1];
      else t = L.filter((x) => {
        const y = x.getBoundingClientRect();
        return Math.abs(y.left - q.left) < 4 && (d === "Down" ? y.top > q.top + 4 : y.top < q.top - 4);
      })[d === "Down" ? "shift" : "pop"]();
      if (t) {
        e.preventDefault();
        t.focus();
      }
    }
  });
  const sw = (o) => `<i class="e8w ${o ? "on" : ""}"></i>`, grip = `<span class="e8h" role="button" aria-label="끌어서 이동"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg></span>`, rows = () => E.et === "f" ? E.ed.f.length ? E.ed.f.map((k, i) => `<li data-i="${i}"><button class="ib e8s" aria-label="${word(k)} 즐겨찾기" aria-pressed="${P.f.includes(k)}" ${a("e8d", k)}>${ic("star", 24, P.f.includes(k))}</button>${im(k, 48)}<b class="f1">${word(k)}</b><button class="e8z" ${a("e8u", i)}>맨 위로</button>${grip}</li>`).join("") : `<li class="e8o">즐겨찾기한 이모티콘이 없어요</li>` : P.o.map((s, i) => `<li data-i="${i}"><b class="f1">${SET[s][0]}</b><button class="e8j" role="switch" aria-checked="${!P.h.includes(s)}" aria-label="${SET[s][0]} 보기" ${a("e8h", s)}>${sw(!P.h.includes(s))}</button><button class="e8z" ${a("e8u", i)}>맨 위로</button>${grip}</li>`).join(""), eh = () => `<div class="mo5s e8ed"><h2 class="h2">이모티콘 편집</h2><div class="e8r e8tb" role="tablist">${[["f", "즐겨찾기"], ["s", "세트"]].map(([k, n]) => `<button role="tab" aria-selected="${E.et === k}" ${a("e8g", k)}>${n}</button>`).join("")}</div><ul class="e8l">${rows()}</ul><button class="k5go gh" ${E.et === "f" ? a("e8n") : a("e8o")}>${E.et === "f" ? "추가" : "처음 순서로"}</button></div>`, ep = () => {
    const s = $1(".e8ed"), y = $1(".e8l", s)?.scrollTop || 0;
    if (!s) return;
    const t = document.createElement("div");
    t.innerHTML = eh();
    $1(".e8tb", s).innerHTML = $1(".e8tb", t).innerHTML;
    $1(".e8l", s).innerHTML = $1(".e8l", t).innerHTML;
    const g = $1(".k5go", s), n = $1(".k5go", t);
    g.textContent = n.textContent;
    g.dataset.a = n.dataset.a;
    $1(".e8l", s).scrollTop = y;
    ef();
  }, ef = () => document.querySelectorAll(".e8l li>b").forEach((b) => b.classList.toggle("hid", b.scrollWidth > b.clientWidth + 1)), keep = () => JSON.stringify([P.f, P.o, P.h, E.ed.f]), undo = (z) => () => {
    const [f, o, h, l] = JSON.parse(z);
    P.f = f;
    P.o = o;
    P.h = h;
    sv();
    if (E.ed) {
      E.ed.f = l;
      ep();
    } else if (on()) {
      snap();
      if (P.h.includes(E.tab)) E.tab = "me";
    }
  }, mv = (i, j) => {
    if (i === j) return;
    const z = keep(), L = E.et === "f" ? E.ed.f : P.o;
    L.splice(j, 0, L.splice(i, 1)[0]);
    if (E.et === "f") P.f = E.ed.f.filter((k) => P.f.includes(k));
    sv();
    ep();
    toast("순서를 변경했어요");
  };
  A.e8e = () => {
    E.sel = null;
    dp();
    E.ed = { f: P.f.slice() };
    E.et = "f";
    sheet(eh());
    ef();
  };
  A.e8g = (k) => {
    E.et = k;
    ep();
    $1(".e8l").scrollTop = 0;
  };
  A.e8u = (i) => mv(+i, 0);
  A.e8d = (k) => {
    const i = P.f.indexOf(k);
    if (i >= 0) P.f.splice(i, 1);
    else P.f = E.ed.f.filter((x) => x === k || P.f.includes(x));
    sv();
    ep();
  };
  A.e8h = (s) => {
    s = +s;
    const i = P.h.indexOf(s);
    if (i >= 0) P.h.splice(i, 1);
    else if (P.h.length >= P.o.length - 1) return toast("세트는 최소 1개예요");
    else P.h.push(s);
    sv();
    ep();
  };
  A.e8o = () => {
    const z = keep();
    P.o = [...RDY];
    P.h = [];
    sv();
    ep();
    toast("처음 순서로 변경했어요", undo(z));
  };
  A.e8n = () => {
    A.close();
    if (on()) A.e8t(P.o.find((i) => !P.h.includes(i)));
  };
  {
    const o = A.close;
    A.close = () => {
      const e = E.ed;
      o();
      if (e) {
        E.ed = null;
        if (on()) {
          snap();
          if (P.h.includes(E.tab)) E.tab = "me";
          const k = $1("#view .e8k");
          if (k) k.innerHTML = tabs();
          db();
        }
      }
    };
  }
  document.addEventListener("pointerdown", (e) => {
    const h = e.target.closest && e.target.closest(".e8h");
    if (!h || e.button) return;
    e.preventDefault();
    const li = h.closest("li"), ul = li.parentNode, L = [...ul.children], i = L.indexOf(li), H = li.offsetHeight, y0 = e.clientY, s0 = ul.scrollTop;
    let j = i;
    li.classList.add("dg");
    h.setPointerCapture(e.pointerId);
    const go = (x) => {
      const b = ul.getBoundingClientRect();
      if (x.clientY < b.top + 40) ul.scrollTop -= 8;
      else if (x.clientY > b.bottom - 40) ul.scrollTop += 8;
      const d = Math.max(-i * H, Math.min((L.length - 1 - i) * H, x.clientY - y0 + ul.scrollTop - s0));
      li.style.transform = `translateY(${d}px)`;
      j = i + Math.round(d / H);
      L.forEach((q, n) => {
        if (q !== li) q.style.transform = n > i && n <= j ? `translateY(${-H}px)` : n < i && n >= j ? `translateY(${H}px)` : "";
      });
    }, up = () => {
      h.removeEventListener("pointermove", go);
      h.removeEventListener("pointerup", up);
      h.removeEventListener("pointercancel", up);
      li.classList.remove("dg");
      L.forEach((q) => q.style.transform = "");
      mv(i, j);
    };
    h.addEventListener("pointermove", go);
    h.addEventListener("pointerup", up);
    h.addEventListener("pointercancel", up);
  });
  STK.splice(0, STK.length, ...RDY.map((i) => ["s" + i, ...SET[i]]));
  EM.k = "s" + RDY[0];
  window.E8 = { P, E, snap, opn, cls, im, word, sv, set: (q) => {
    Object.assign(P, q);
  } };
})();
