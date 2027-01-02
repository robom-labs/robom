// 줄 맞춤(548): 안에서 따로 내려가는 칸은 언제나 줄에 맞춰 멈춘다. 반만 보이는 줄은 없다
// 위: 줄의 첫머리에서 멈춘다(CSS scroll-snap). 아래: 칸에 다 안 들어오는 줄은 멈춘 동안 감춘다. 내리는 동안에는 다 보인다
(() => {
  const $a = (s, r = document) => [...r.querySelectorAll(s)], app = document.querySelector("#app");
  // [칸, 줄, 통째로 목록인가(1: 줄 첫머리에 딱 멈춤)]
  const CF = [[".m5v[data-rest]", "button", 2], ["ul.rn12", "li", 1], [".gy5l", ".gy5r,.gy5m", 1], [".r5s", "li,.t5e", 1], [".k5.st5", ".t5l>li,.t5w2,.r5hh,.st5>h2,.st5>.t5e,.st5>.gs_at", 0], [".mo5v", ".j7c,.t7r", 0], ["#layer .m5rl", ".m5rr", 1], ["#layer .m5g3", "button", 1], ["#gs9 .gs_l", ":scope>*", 0], ["#mxfr", "button.li", 0], ["#view", "#srows .srw,#swm>.wmi,.cdj9,.c9o,.mp9,.m5hm,.p.s6>button,.qk9>button,.sgp>button,.sgp .li,.s8g>button,[data-row]", 0]];
  const MH = { c2: 170, c4: 112 }, wide = () => app.classList.contains("wide");
  const shown = (e) => e && e.offsetHeight > 0 && getComputedStyle(e).visibility !== "hidden";
  // 눈에 보이는 창: 아래 메뉴와 붙어 있는 단추, 위에 붙은 머리를 뺀다
  const win = (s) => {
    const r = s.getBoundingClientRect(); let t = Math.max(0, r.top), b = Math.min(innerHeight, r.bottom);
    if (!s.closest("#layer")) for (const q of ["#bar", ".r5ft", ".st5>.ef12", "#view>.fix", "#app>.fix"]) for (const e of $a(q)) if (shown(e)) { const z = e.getBoundingClientRect(); if (z.top > r.top + 80 && z.top < b && z.bottom > b - 130) b = z.top; }
    for (const e of s.children) { const c = getComputedStyle(e); if (c.position === "sticky" && c.top !== "auto" && shown(e)) { const z = e.getBoundingClientRect(); if (z.top <= t + 2 && z.bottom < t + 260) t = Math.max(t, z.bottom); } }
    // 네온과 포스터, 트랙은 머리 아래로 그늘이 더 내려온다
    return [t + (s.id === "view" && app.dataset.th !== "band" ? 14 : 0), b];
  };
  const rows = (s, q) => { const L = $a(q, s).filter((e) => e.offsetHeight); return L; };
  // 줄이 많은 목록(대회 467개)은 보이는 자리 앞뒤만 본다
  const near = (L, y) => { let a = 0, b = L.length - 1; while (a < b) { const m = a + b >> 1; L[m].getBoundingClientRect().bottom > y ? b = m : a = m + 1; } return a; };
  const show = (s) => { for (const e of s._rs || []) e.classList.remove("rsh"); s._rs = []; };
  const hide = (s, q) => {
    show(s);
    const L = rows(s, q); if (L.length < 2) return more(s);
    const [t, b] = win(s), i = near(L, t);
    for (let j = i; j < Math.min(L.length, i + 60); j++) { const r = L[j].getBoundingClientRect(); if (r.top >= b - 1) { if (r.top > b + 200) break; if (b < Math.min(innerHeight, s.getBoundingClientRect().bottom) - 4 && r.top < innerHeight) { L[j].classList.add("rsh"); s._rs.push(L[j]); } continue; } if (r.bottom > b + 2 && (r.height < (b - t) * 0.8 || s.matches(MQ) && r.height <= b - t && L.slice(i, j).some(CARD))) { L[j].classList.add("rsh"); s._rs.push(L[j]); } }
    more(s, L, i, t, b);
  };
  // 아래에 더 있으면(564) 빈 자리에 「14개 더」. 누르면 한 화면 내려가고, 끝까지 내리면 없다. 대회, 코스, 기록, 배지, 톡방, 정모
  const MQ = ".r5s:not(.c218),.m5v[data-rest],.mo5v,.gy5l", ROOM = 40, CARD = (e) => !e.matches(".r7mh,.t5e,.gy5m");
  let B = null;
  const off = (s) => { if (B && (!s || B._s === s)) { B.hidden = true; B._s = B._e = null; } };
  const rest = (L, v) => {
    // 대회는 달마다 센다: 이 달에 남은 것, 이 달이 끝났으면 다음 달의 것
    let n = 0, j = v + 1, m = "";
    for (; j < L.length && !L[j].matches(".r7mh"); j++) if (CARD(L[j])) n++;
    if (!n && L[j]) { m = L[j].dataset.m ? +L[j].dataset.m.slice(5) + "월 " : ""; for (j++; j < L.length && !L[j].matches(".r7mh"); j++) if (CARD(L[j])) n++; }
    // 「더 보기」로 이어지는 목록은 몇 개인지 모른다
    return [...L[0].closest(MQ).querySelectorAll("button")].some((e) => e.textContent.trim() === "더 보기") ? "" : n ? `${m}${n}개 더` : "";
  };
  const more = (s, L, i, t, b) => {
    if (!L || wide() || !s.matches(MQ) || !L.some(CARD)) return off(s);
    const bt = (e) => e.getBoundingClientRect().bottom;
    let v = i; while (v < L.length && bt(L[v]) <= b + 2) v++;
    if (--v < i || v >= L.length - 1 || !L[v + 1].classList.contains("rsh") && L[v + 1].getBoundingClientRect().top < b - 1) return off(s);
    // 단추가 글을 가리지 않게: 빈 자리가 모자라면 마지막 줄 하나를 접는다. 카드 하나는 남긴다
    const top = L[v].getBoundingClientRect().top;
    if (b - bt(L[v]) < ROOM) { let k = v; while (k >= i && L[k].getBoundingClientRect().top > top - 2) k--; if (!L.slice(i, k + 1).some(CARD)) { if (b - bt(L[v]) < 32) return off(s); k = v; } for (let j = v; j > k; j--) { L[j].classList.add("rsh"); s._rs.push(L[j]); } v = k; }
    const gap = b - bt(L[v]), h = Math.min(40, gap - 10), n = rest(L, v);
    if (!B) {
      B = document.createElement("button"); B.type = "button"; B.className = "mo564";
      B.addEventListener("click", () => {
        const s = B._s, e = B._e; if (!s || !e) return;
        const [t] = win(s), g = s.matches(".r5s,.mo5v") ? 8 : 0;
        s.scrollBy({ top: e.getBoundingClientRect().top - (s.matches(".mo5v") ? t : s.getBoundingClientRect().top) - g, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    }
    if (B.parentNode !== app) app.append(B);
    const x = n + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
    if (B._x !== x) B.innerHTML = B._x = x;
    B.setAttribute("aria-label", n ? n + " 보기" : "아래로 더 보기");
    B.classList.toggle("ar", !n); B.classList.remove("go"); B.hidden = false; B._s = s;
    B._e = L[v + 1].matches(".r7mh") || !L[v].matches(".r7mh") ? L[v + 1] : L[v];
    B.style.height = h + "px"; B.style.top = b - Math.min(16, (gap - h) / 2) - h - app.getBoundingClientRect().top + "px";
  };
  const fit = (s, q, k) => {
    const L = rows(s, q), H = s.clientHeight; if (!L.length || !H) return;
    if (k === 2) {
      const c = Object.keys(MH).find((z) => s.parentElement.classList.contains(z)), w = getComputedStyle(s).gridTemplateColumns.split(" ").length, m = Math.ceil(L.length / w), hi = c ? MH[c] : 120; let n = Math.max(1, Math.min(Math.max(m, c ? 1 : 3), Math.floor(H / hi))), R = 0;
      if (m > n && !wide()) { R = 40; n = Math.max(1, Math.min(n, Math.floor((H - R) / (hi - 12)))); if (n >= m) n = m, R = 0; }
      const h = ((H - R) / n).toFixed(2) + "px"; if (s.style.getPropertyValue("--rh") !== h) s.style.setProperty("--rh", h);
    }
    if (k) {
      // 맨 끝까지 내려도 줄 첫머리에서 멈추게 아래를 채운다
      const z = L.at(-1).getBoundingClientRect().bottom; let j = L.length - 1; while (j > 0 && z - L[j - 1].getBoundingClientRect().top <= H + 1) j--;
      const p = Math.max(0, Math.round(H - (z - L[j].getBoundingClientRect().top))), v = s.scrollHeight - (parseFloat(getComputedStyle(s).paddingBottom) || 0) <= H + 1 ? "" : p + "px";
      if (s.style.paddingBottom !== v) s.style.paddingBottom = v;
    }
  };
  // 통째 목록이 아닌 쪽: 멈춘 뒤 위에 걸린 줄을 가까운 쪽으로 맞춘다
  const nudge = (s, q) => {
    const L = rows(s, q); if (!L.length || s.scrollTop < 4) return 0;
    const [t] = win(s), i = near(L, t + 2), e = L[i], gp = (a, b) => a && b ? Math.max(0, Math.min(8, b.getBoundingClientRect().top - a.getBoundingClientRect().bottom)) : 8, r = e.getBoundingClientRect(); if (!(r.top < t - 1 && r.bottom > t + 1) || r.height > 300) return 0;
    const up = r.top - t - gp(L[i - 1], e), dn = r.bottom - t + Math.min(gp(e, L[i + 1]), 8); let left = s.scrollHeight - s.clientHeight - s.scrollTop; if (left < dn && r.bottom - t <= r.height / 2 && dn - left < 90) { s.style.paddingBottom = (parseFloat(getComputedStyle(s).paddingBottom) || 0) + dn - left + "px"; left = dn; } const d = r.bottom - t > r.height / 2 || left < dn ? up : dn;
    s.scrollBy({ top: d, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return 1;
  };
  let hold = 0;
  addEventListener("pointerdown", () => hold = 1, { capture: true, passive: true });
  for (const n of ["pointerup", "pointercancel", "touchend"]) addEventListener(n, () => hold = 0, { capture: true, passive: true });
  const bind = (s, q, k) => {
    if (s._rb === q) return; s._rb = q; let T = 0;
    const end = () => { if (!s.isConnected) return; if (hold) { T = setTimeout(end, 120); return; } if (!k && nudge(s, q)) { T = setTimeout(() => hide(s, q), 420); return; } hide(s, q); };
    s.addEventListener("scroll", () => { clearTimeout(T); if (B && B._s === s) B.classList.add("go"); if (s._rs && s._rs.length) show(s); T = setTimeout(end, 130); }, { passive: true });
  };
  const all = () => {
    // PC와 태블릿: 칸 안의 목록은 멈춰 있을 때 맨 아래에 다 안 들어온 줄만 감춘다
    const pc = document.querySelector("#pc");
    if (pc && !pc._ro) { pc._ro = 1; new MutationObserver((m) => { if (m.some((x) => x.addedNodes.length)) run(); }).observe(pc, { childList: true, subtree: true }); }
    if (pc) for (const s of $a("[data-list]", pc)) { if (!/auto|scroll/.test(getComputedStyle(s).overflowY)) continue; if (s.scrollHeight <= s.clientHeight + 2) { show(s); continue; } bind(s, ":scope>*", 3); hide(s, ":scope>*"); }
    if (wide()) return off();
    if (B && B._s && !B._s.isConnected) off();
    for (const [c, q, k] of CF) for (const s of $a(c)) { if (s.closest(".thm,.thf") || !/auto|scroll/.test(getComputedStyle(s).overflowY)) continue; if (k === 1) s.classList.add("rsn"); if (!k) s.style.paddingBottom = ""; fit(s, q, k); if (s.scrollHeight <= s.clientHeight + 2) { show(s); off(s); if (k !== 2) s.classList.remove("rsn"); continue; } bind(s, q, k); hide(s, q); }
    // 테마 미리 보기: 전화기 그림이 통째로 들어오게
    const h = document.querySelector("#view .thp"); if (h) { h.style.setProperty("--th", Math.max(300, Math.min(544, innerHeight - h.getBoundingClientRect().top - 92)) + "px"); }
  };
  let R = 0; const run = () => { if (!R) R = requestAnimationFrame(() => { R = 0; all(); }); };
  // 화면이 들어오는 동안 잰 자리는 몇 px 어긋난다: 다 들어온 뒤 한 번 더(564)
  let Q = 0; const late = () => { clearTimeout(Q); Q = setTimeout(() => { if (document.querySelector(MQ)) run(); }, 450); };
  new MutationObserver((m) => { if (m.some((x) => x.addedNodes.length || x.removedNodes.length)) { run(); if (m.some((x) => x.target.id === "view")) late(); } }).observe(app, { childList: true, subtree: true });
  addEventListener("resize", run); document.fonts && document.fonts.ready.then(run);
  window.REST = { all: run, CF };
  run();
})();
