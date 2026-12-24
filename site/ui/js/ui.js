const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const R = {}, Mn = {}, A = {};
let stack = [], tab = "today";
const store = (() => {
  try {
    return JSON.parse(localStorage.getItem("robom:ui:v1") || "{}");
  } catch {
    return {};
  }
})();
const S = Object.assign({ th: "poster", favs: ["템포런", "롱런"], coach: "g", talk: 2, topics: ["자세", "호흡", "마음", "페이스"], races: [], going: [], garmin: false }, store);
if (S.v2 !== 1) {
  S.th = "poster";
  S.v2 = 1;
}
const save = () => {
  try {
    localStorage.setItem("robom:ui:v1", JSON.stringify(S));
  } catch {
  }
};
let T0 = kstDay(), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, dadd = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}, WD = "일월화수목금토", pd = (s) => new Date(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10)), diff = (s) => Math.round((pd(s) - T0) / 864e5), md = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`, TODAY = iso(T0);
const mmss = (s) => {
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
const IC = { smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.500 14c1.800 2.400 5.200 2.400 7 0M9 9.500h.01M15 9.500h.01", map: "M4 7l5-2 6 2 5-2v12l-5 2-6-2-5 2zM9 5v12M15 7v12", tune: "M4 7h9M17 7h3M15 4.500v5M4 16.500h3M11 16.500h9M9 14v5", back: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", down: "M6 9l6 6 6-6", plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "M6 6l12 12M18 6L6 18", pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4", star: "M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z", play: "M8 5.500v13l11-6.500z", pause: "M8 5v14M16 5v14", check: "M5 12.500l4.500 4.500L19 7.500", sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400", cal: "M5 6h14v14H5zM5 10h14M9 3.500V7M15 3.500V7", flag: "M6 21V4h11l-2 4 2 4H6", ppl: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c1.900.9 3 2.900 3 5.500", heart: "M12 20s-7.500-4.700-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.300-7.500 10-7.500 10z", chat: "M4 5h16v11H10l-4.500 4V16H4z", cam: "M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z", gear: "M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800", voice: "M4 10v4h3.500L12 18V6L7.500 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3", send: "M4 12l16-7-6 15-3-6z", swap: "M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3", repeat: "M5 10V8h12l-3-3M19 14v2H7l3 3", map: "M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14", watch: "M8 7h8v10H8zM9.500 7L10 3h4l.5 4M9.500 17l.5 4h4l.5-4", bell: "M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4", trash: "M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13", skip: "M6 6v12l9-6zM18 6v12", locate: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 3v4M12 17v4M3 12h4M17 12h4", moon: "M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z", more: "M6 12h.01M12 12h.01M18 12h.01", list: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01", photo: "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17" };
const ic = (n, s = 22, f = 0) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${n === "more" ? 3 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="${IC[n]}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const a = (f, ...x) => `data-a="${esc([f, ...x].join("|"))}"`;
const top_ = (t, r = "") => `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1 el" style="font-size:16px">${t}</b>${r}</div>`;
const sw = (on, f, ...x) => `<button class="sw ${on ? "on" : ""}" role="switch" aria-checked="${!!on}" ${a(f, ...x)}></button>`;
const chips = (L, on, f, cls = "") => `<div class="hs ${cls}">${L.map(([k, n]) => `<button class="chip ${k === on ? "on" : ""}" ${a(f, k)}>${n}</button>`).join("")}</div>`;
const cur = () => stack.at(-1), view = () => $("#view");
function paint(anim) {
  const c = cur(), v = view();
  $("#app").dataset.th = S.th;
  $("#app").dataset.tab = tab;
  v.className = (c.full ? "full " : "") + (anim || "");
  v.innerHTML = R[c.n](c.p || {}, c);
  v.scrollTop = anim ? 0 : c.y || 0;
  if (anim) {
    void v.offsetWidth;
  }
  bar();
  $("#app>.fix")?.remove();
  Mn[c.n] && Mn[c.n](v, c.p || {}, c);
  {
    const f = v.querySelector(".fix");
    if (f) $("#app").append(f);
  }
  NAV.root(v);
  pal();
  Stage.scan(v);
  Mv.scan(v);
  hsee(v);
  side();
}
function hsee(r) {
  r.querySelectorAll(".hs").forEach((h) => {
    const b = h.querySelector("[aria-pressed=true],[aria-selected=true],.on");
    if (!b) return;
    const x = b.getBoundingClientRect(), y = h.getBoundingClientRect();
    if (x.left < y.left + 16 || x.right > y.right - 16) h.scrollLeft += x.left - y.left - (y.width - x.width) / 2;
  });
}
const re = () => {
  cur().y = view().scrollTop;
  paint();
};
let go = (n, p = {}, o = {}) => {
  closeSheet();
  if (cur()) cur().y = view().scrollTop;
  stack.push({ n, p, full: o.full });
  try {
    history.pushState(null, "");
  } catch {
  }
  paint(o.up ? "up" : "in");
};
const NAV = { L: [], now: () => ({ tab, stack: stack.map((x) => ({ ...x })), y: view().scrollTop, s: [typeof TS !== "undefined" && TS.t, typeof FT !== "undefined" && FT.t, typeof MT !== "undefined" && MT.t] }), put() {
  if (!cur()) return;
  const n = NAV.now(), l = NAV.L.at(-1);
  cur() && (n.stack.at(-1).y = n.y);
  if (l && l.tab === n.tab && l.stack.length === n.stack.length && l.stack.at(-1).n === n.stack.at(-1).n && l.s + "" === n.s + "") NAV.L.pop();
  NAV.L.push(n);
  if (NAV.L.length > 30) NAV.L.shift();
  try {
    history.pushState(null, "");
  } catch {
  }
}, pop() {
  const n = NAV.L.pop();
  if (!n) return tab !== "today" && (tab = "today", stack = [{ n: "today", p: {} }], paint(""), true);
  tab = n.tab;
  stack = n.stack;
  if (n.s[0]) TS.t = n.s[0];
  if (n.s[1]) FT.t = n.s[1];
  if (n.s[2]) MT.t = n.s[2];
  paint("");
  return true;
}, root(v) {
  if (tab === "today" || stack.length > 1 || cur().full) return;
  const g = v.querySelector(".seg");
  if (g && !g.querySelector(".tb")) g.insertAdjacentHTML("afterbegin", `<button class="tb" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button>`);
} };
const tabgo = (t, n, p) => {
  if (cur() && (t !== tab || stack.length > 1)) NAV.put();
  closeSheet();
  Run.quiet && Run.quiet();
  tab = t;
  stack = [{ n: n || { today: "today", train: "train", find: "find", meet: "meet" }[t], p: p || {} }];
  paint("up");
};
const back = () => {
  if ($("#layer").innerHTML) {
    if (window.g16up && g16up()) return;
    return A.close();
  }
  const c = cur();
  if (c.stay && c.stay()) return;
  if (stack.length > 1) {
    stack.pop();
    paint("");
    return;
  }
  Run.quiet && Run.quiet();
  NAV.pop();
};
A.back = () => back();
A.tab = (t) => tabgo(t);
A.go = (...q) => {
  q = q.filter((x) => typeof x === "string");
  return go_(...q);
};
const go_ = (n, p, o) => go(n, p ? JSON.parse(p) : {}, o ? { full: o === "full", up: 1 } : {});
function bar() {
  const b = $("#bar");
  b.className = cur().full || stack.length > 1 ? "off" : "";
  const i = (t, n, k) => `<button class="${tab === t ? "on" : ""}" ${a("tab", t)} ${tab === t ? 'aria-current="page"' : ""}>${ic(k, 24)}${n}</button>`;
  b.innerHTML = i("today", "오늘", "sun") + i("train", "훈련", "cal") + `<button class="st" aria-label="시작${typeof bdg === "function" && lft().length ? `, 오늘 할 것 ${lft().length}개` : ""}" ${a("hub")}>${ic("play", 26, 1)}${typeof bdg === "function" ? bdg() : ""}</button>` + i("find", "대회 코스", "flag") + i("meet", "모임", "ppl");
  typeof band === "function" && band();
}
function sheet(h, m) {
  const l = $("#layer");
  if (!l.innerHTML) try {
    history.pushState(null, "");
  } catch {
  }
  l.className = "on";
  l.innerHTML = `<div class="dim" ${a("close")}></div><div class="sh" role="dialog">${h}</div>`;
  shb($(".sh", l));
  m && m($(".sh", l));
  Stage.scan(l);
  Mv.scan(l);
  hsee(l);
}
function shb(s) {
  if (/aria-label="뒤로"/.test(s.innerHTML)) return;
  const f = s.firstElementChild, h = f && f.firstElementChild, q = h && (h.matches("h2") ? h : h.matches(".row") && h.firstElementChild && h.firstElementChild.matches("h2") ? h : null), b = document.createElement("div");
  b.className = "shb";
  b.innerHTML = `<button class="ib" aria-label="뒤로" ${a("close")}>${ic("back", 24)}</button>`;
  if (q) {
    q.style.marginTop = q.style.marginBottom = "0";
    q.style.flex = "1";
    b.append(q);
  }
  s.prepend(b);
}
const closeSheet = () => {
  const l = $("#layer");
  l.className = "";
  l.innerHTML = "";
};
A.close = closeSheet;
function dlg(h) {
  const l = $("#layer");
  l.className = "on";
  l.innerHTML = `<div class="dim"></div><div class="dlg" role="dialog">${h}</div>`;
}
let tt;
function toast(t, un, mo) {
  const e = $("#toast");
  e.innerHTML = `<span>${t}</span>${mo ? `<button data-mo>${mo[0]}</button>` : ""}${un ? "<button data-un>되돌리기</button>" : ""}`;
  e.className = "on";
  clearTimeout(tt);
  tt = setTimeout(() => e.className = "", mo ? 5e3 : un ? 3600 : 2600);
  const u = $("[data-un]", e), m = $("[data-mo]", e);
  if (u) u.onclick = () => {
    un();
    e.className = "";
    re();
    if ($("#hubx")) hdraw();
  };
  if (m) m.onclick = () => {
    e.className = "";
    mo[1]();
  };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || b._drag) return;
  const [f, ...x] = b.dataset.a.split("|");
  if (b.closest("#app,#side,#lbar")) {
    e.preventDefault();
    A[f] ? A[f](...x, b, e) : console.error("없는 동작", f);
  }
});
const TH = [["white", "화이트"], ["black", "블랙"], ["poster", "포스터"], ["neon", "네온"], ["track", "트랙"]], hro = () => ["poster", "neon", "track"].includes(S.th);
A.th = (t) => {
  S.th = t;
  save();
  re();
};
function pal() {
  Stage.palette = { white: { body: "#d3d6db", short: "#4b5464", shoe: "#1c2027", sole: "#ff5a45", tint: "#ff5a45", shadow: 0.18 }, black: { body: "#8f8a80", short: "#2b2925", shoe: "#0f0f10", sole: "#dcb878", tint: "#f0b450", shadow: 0.55, top: "#dcb878" }, poster: { body: "#e4defa", short: "#1c1046", shoe: "#1c1046", sole: "#ffc93c", tint: "#ff5638", shadow: 0.22 }, neon: { body: "#c9d2ff", short: "#1a2149", shoe: "#c6ff2b", sole: "#54dcff", tint: "#c6ff2b", shadow: 0.5 }, track: { body: "#ead9bf", short: "#2b1710", shoe: "#b2371c", sole: "#fff3df", tint: "#d24a2b", shadow: 0.22 } }[S.th];
  const K = Stage.SHOE && { white: ["#f4f6fa", "#ff5a45", "#11141a", "#ffffff", "#ffb8ac", "#11141a"], black: ["#2b2925", "#dcb878", "#f5f0e6", "#ece4d3", "#dcb878", "#dcb878"], neon: ["#1a2149", "#c6ff2b", "#f3f6ff", "#ffffff", "#54dcff", "#c6ff2b"], track: ["#fff3df", "#b2371c", "#2b1710", "#ffffff", "#e2a01f", "#b2371c"], poster: ["#fff3ea", "#ff6a4d", "#1c1046", "#ffffff", "#ffc93c", "#1c1046"] }[S.th];
  if (K) Stage.palette.w = Stage.SHOE(...K);
}
const TC = { e: "var(--e)", l: "var(--l)", t: "var(--t)", f: "var(--f)", x: "var(--x)", s: "var(--s)" };
function trk(w, segs, at = null, center = "", o = {}) {
  const h = Math.round(w / 1.73), th = o.th || Math.max(5, w * 0.075), q = th / 2 + (at === null ? 1 : th * 0.3 + 2), rx = (h - 2 * q) / 2, xl = q + rx, xr = w - q - rx, yt = q, yb = h - q, lp = `M${w / 2} ${yb}H${xr}A${rx} ${rx} 0 0 0 ${xr} ${yt}H${xl}A${rx} ${rx} 0 0 0 ${xl} ${yb}H${w / 2}`, tot = segs.reduce((x, s2) => x + s2.m, 0);
  let ac = 0, s = `<path d="${lp}" fill="none" stroke="var(--line)" stroke-width="${th}"/>`;
  for (const g of segs) {
    const L = g.m / tot * 100, on = Math.max(0.4, L - (segs.length > 1 ? w > 200 ? 0.7 : 1.6 : 0)), dn = at !== null && (ac + L) / 100 <= at;
    s += `<path d="${lp}" fill="none" stroke="${TC[g.c]}" stroke-width="${th}" pathLength="100" stroke-dasharray="${on} ${100 - on}" stroke-dashoffset="${-ac}" ${at === null || dn ? "" : 'opacity=".32"'}/>`;
    ac += L;
  }
  if (at !== null) {
    let b = 0, i = 0;
    for (; i < segs.length - 1; i++) {
      const L2 = segs[i].m / tot;
      if (b + L2 > at) break;
      b += L2;
    }
    const L = Math.max(0.01, (at - b) * 100);
    s += `<path d="${lp}" fill="none" stroke="${TC[segs[i].c]}" stroke-width="${th}" pathLength="100" stroke-dasharray="${L} ${100 - L}" stroke-dashoffset="${-b * 100}"/>`;
  }
  if (w > 70) s += `<path d="M${w / 2} ${yb - th / 2 - 3}v${th + 6}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>`;
  if (at !== null) {
    const sl = xr - xl, ar = Math.PI * rx, P = 2 * sl + 2 * ar;
    let d = at % 1 * P, x, y;
    const cy = h / 2;
    if (d < sl / 2) {
      x = w / 2 + d;
      y = yb;
    } else if ((d -= sl / 2) < ar) {
      const t = Math.PI / 2 - d / rx;
      x = xr + rx * Math.cos(t);
      y = cy + rx * Math.sin(t);
    } else if ((d -= ar) < sl) {
      x = xr - d;
      y = yt;
    } else if ((d -= sl) < ar) {
      const t = -Math.PI / 2 - d / rx;
      x = xl + rx * Math.cos(t);
      y = cy + rx * Math.sin(t);
    } else {
      x = xl + d - ar;
      y = yb;
    }
    s += `<circle cx="${x}" cy="${y}" r="${th * 0.78}" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${th * 0.26}" fill="var(--ink)"/>`;
  }
  return `<div style="position:relative;width:${w}px;height:${h}px;flex:none"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible" aria-hidden="true">${s}</svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">${center}</div></div>`;
}
const m3 = (mv, st = "", o = {}) => {
  if (!o.fit && (mv === "run" || mv === "stand")) return `<span class="nop" style="${st}" aria-hidden="true"><i>${ic(mv === "run" ? "shoe" : "check", 40)}</i></span>`;
  const q = !o.fit && !o.tint && o.item === void 0 && window.MVS_ON !== 0 && mvk(mv);
  if (q) return `<canvas data-mvp="${q[0]}" data-mv="${mv}" ${q[1] ? "data-fl" : ""} ${o.live ? "data-live" : ""} style="width:100%;height:100%;${st}" role="img" aria-label="${MOVES[mv].n} 동작"></canvas>`;
  return m3d(mv, st, o);
};
const m3d = (mv, st = "", o = {}) => o.fit ? `<canvas data-move="${mv}" data-live data-fit="${o.fit}" style="width:100%;height:100%;${st}"></canvas>` : `<span class="pwait" style="${st}" role="img" aria-label="${MOVES[mv].n} 사진 준비 중">${ic("cam")}<b>사진 준비 중</b></span>`;
const ruler = (id, min, max, st, big, f = (v) => v, g) => {
  let h = "";
  for (let v = min; v <= max; v += st) h += `<i class="${v % big === 0 ? "m" : ""}${g && v >= g[0] && v <= g[1] ? " g" : ""}" data-v="${f(v)}"></i>`;
  return `<div class="rul" id="${id}"><div class="sc" tabindex="0" aria-label="눈금">${h}</div></div>`;
};
const mruler = (id, min, max, st, val, cb) => {
  const s = $("#" + id + " .sc");
  if (!s) return;
  const i = (val - min) / st;
  s.style.paddingLeft = s.style.paddingRight = `${s.clientWidth / 2 - 8}px`;
  s.scrollLeft = i * 16;
  let last = val;
  s.addEventListener("scroll", () => {
    if (!s.isConnected || !s.clientWidth || s.scrollWidth <= s.clientWidth) return;
    const v = Math.max(min, Math.min(max, min + Math.round(s.scrollLeft / 16) * st));
    if (v !== last) {
      last = v;
      cb(v);
    }
  }, { passive: true });
  let g = null;
  const z = () => s.getBoundingClientRect().width / s.offsetWidth || 1;
  s.style.cursor = "grab";
  s.style.userSelect = "none";
  s.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    e.preventDefault();
    e.stopPropagation();
    g = [e.clientX, s.scrollLeft, 0];
    try {
      s.setPointerCapture(e.pointerId);
    } catch {
    }
  });
  s.addEventListener("pointermove", (e) => {
    if (!g) return;
    const d = (e.clientX - g[0]) / z();
    if (Math.abs(d) > 3) g[2] = 1;
    if (g[2]) s.scrollLeft = g[1] - d;
  });
  const up = (e) => {
    if (!g) return;
    const q = g;
    g = null;
    if (!q[2]) {
      const r = s.getBoundingClientRect();
      s.scrollLeft = q[1] + Math.round(((e.clientX - r.left) / z() - s.clientWidth / 2) / 16) * 16;
    }
  };
  s.addEventListener("pointerup", up);
  s.addEventListener("pointercancel", () => {
    g = null;
  });
  s.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    s.scrollLeft += Math.sign(e.deltaY) * 16;
  }, { passive: false });
};
let PD = 0;
addEventListener("pointerdown", () => {
  PD = 1;
}, true);
["pointerup", "pointercancel"].forEach((e) => addEventListener(e, () => setTimeout(() => {
  PD = 0;
}, 80), true));
const Snd = { cur: null, play(k, cb) {
  this.stop();
  const x = new Audio(window.SNDS ? "data:audio/mpeg;base64," + SNDS[k] : "snd/" + k + ".mp3");
  this.cur = x;
  x.onended = () => {
    if (this.cur === x) this.cur = null;
    cb && cb();
  };
  x.onerror = () => {
    if (this.cur === x) this.cur = null;
  };
  x.play().catch(() => {
    if (this.cur === x) this.cur = null;
    cb && cb();
  });
  return x;
}, stop() {
  if (this.cur) {
    this.cur.pause();
    this.cur = null;
  }
} };
const ME = { n: "나", c: "#c4412b" }, av = (n, c, s = 40) => `<span class="av" style="background:${c};width:${s}px;height:${s}px;font-size:${s > 50 ? 24 : s > 34 ? 15 : 13}px">${n[0]}</span>`;
const fav_ = (k, s = 40, n = "") => `<span class="av" style="width:${s}px;height:${s}px;background:var(--sf);overflow:hidden;padding:0;flex:none"><img src="face/${k === "me" ? "me_" + (S.who || "f") : k}.webp" data-n="${n[0] || ""}" onerror="this.outerHTML='<b style=&quot;color:var(--mut);width:100%;text-align:center;font-size:${Math.round(s * 0.4)}px&quot;>'+this.dataset.n+'</b>'" alt="${n}" width="${s}" height="${s}" style="width:100%;height:100%;object-fit:cover;display:block"></span>`;
const I2 = { pen: ["M5 19l1-4L16 5l3 3L9 18z", "M5 19l1-4L16 5l3 3L9 18zM13.500 7.500l3 3M12 20h8"], photo: ["M4 6h16v13H4z", "M4 6h16v13H4zM4 16l5-5 4 4 2-2 5 4M15.500 10.500h.01"], shoe: ["M3 16V8l4 2 4-3 3 5 6 2v3H3z", "M3 16V8c1.500 1.500 3.500 1.500 5-1l2-1 4 6 5 1.500c1.300.4 2 1.300 2 2.500v1H3zM3 20h18M11 9l-2 1M13 11.500l-2 1"], medal: ["M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z", "M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.500 10L5 3h5l2 4 2-4h5l-3.500 7M12 12.500l.9 1.700 1.900.3-1.400 1.300.3 1.900-1.700-.9-1.700.9.3-1.900-1.400-1.300 1.900-.3z"], map: ["M9 5l6 2v12l-6-2z", "M4 7l5-2 6 2 5-2v12l-5 2-6-2-5 2zM9 5v12M15 7v12"], chat: ["M4 5h16v11H11l-5 4v-4H4z", "M4 5h16v11H11l-5 4v-4H4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01"], watch: ["M7 8h10v8H7z", "M7 8h10v8H7zM9 8l.6-5h4.800L15 8M9 16l.6 5h4.800l.6-5M12 10.500V12l1.200.8"], voice: ["M5 10h3l4-4v12l-4-4H5z", "M5 10h3l4-4v12l-4-4H5zM15.500 9.500c1.300 1.500 1.300 3.500 0 5M18 7c2.700 3 2.700 7 0 10"], flag: ["M6 4h11l-2 4 2 4H6z", "M6 21V4h11l-2 4 2 4H6"], bell: ["M6 16V11a6 6 0 0 1 12 0v5z", "M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"], theme: ["M12 3a9 9 0 0 0 0 18z", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18"], body: ["M8 10h8v5H8z", "M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 15v-3c0-2 1.500-3 4-3s4 1 4 3v3M10 21v-6h4v6"], lock: ["M6 11h12v9H6z", "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2"], run: ["M4 12a8 5 0 1 0 16 0 8 5 0 0 0-16 0z", "M4 12a8 5 0 1 0 16 0 8 5 0 0 0-16 0zM8 12a4 2 0 1 0 8 0 4 2 0 0 0-8 0z"], doc: ["M7 3h7l4 4v14H7z", "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"] };
const ic2 = (n, s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="${I2[n][0]}" fill="var(--ac)" opacity=".28"/><path d="${I2[n][1]}" stroke="currentColor" stroke-width="1.700"/></svg>`;
const SIDE = [];
function side() {
}
const start = () => {
};
