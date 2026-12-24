// 진짜 날짜 · 날씨 · 동네 · 대회 · 코스 · 지도. 화면 원본(ui/js) 뒤에 이어 붙어 그 안의 이름을 다시 정한다(scripts/build-ui.mjs).
// 원칙: 자료가 없으면 지어내지 않는다 — 그 칸을 빼거나 「다시」 단추를 둔다. 사이트 기능은 window.RB(ui-src/a.ts)로만 부른다.
/** 바깥 링크. 앱에서는 real-b.js 가 다시 정한다. */
let LINK = (url) => { window.open(url, "_blank", "noopener"); };

/** hooks = 화면이 처음 뜬 뒤 한 번, days = 한국 날짜가 바뀔 때마다. real-b.js 는 여기에 함수를 더한다. */
const REAL = { hooks: [], days: [], wides: [] };
/** 넓은 틀(ui/js/wide*.js, window.WIDE)을 고치는 일은 이 안에서. 휴대폰에서는 그 파일을 처음에 받지 않고, 받은 뒤에 차례로 돈다. */
REAL.wide = (f) => { window.WIDE ? f() : REAL.wides.push(f); };

// 아래는 이 파일만 쓰는 이름이라 한 칸 안에 둔다(화면 원본의 이름과 겹쳐도 되게).
{
const UID = window.__UI.data;

/** 틀은 너비로. 휴대폰은 눕혀도 휴대폰 틀, 접는 휴대폰을 펴면(짧은 변 600 이상) 넓은 틀. */
const wideOn = () => innerWidth >= 768 && !(window.KIND === "phone" && Math.min(screen.width, screen.height) < 600);
const wOn = () => !!window.WIDE?.on;

// ── 시작 · 주소(#today · train · race · course · meet · me) ──
Object.assign(REAL, {
  start() {
    Plan.init();
    clock(1);
    placed(1);
    REAL.open(location.hash.slice(1), 1);
    addEventListener("resize", () => { clearTimeout(REAL.rz); REAL.rz = setTimeout(REAL.fit, 120); });
    new MutationObserver(nmScan).observe($("#app"), { childList: true, subtree: true });
    nmScan();
    RB.place.watch(() => placed());
    rload();
    wload();
    setInterval(clock, 15e3);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { clock(); wload(); } });
    for (const f of REAL.hooks) f();
  },
  /** 넓은 틀과 휴대폰 틀. 창 크기가 바뀌면 다시 맞춘다. */
  fit() {
    const on = wideOn();
    if (on === wOn()) return;
    if (window.WIDE) { projs(); WIDE.set(on); return; }
    // 접는 휴대폰을 편 때: 넓은 틀을 그때 받는다. 못 받으면 하던 화면 그대로.
    if (REAL.wl) return;
    const e = document.createElement("script");
    const [js, css] = window.__UI.wide;
    e.src = js;
    document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${css}">`);
    e.onload = () => { REAL.wl = 0; for (const f of REAL.wides.splice(0)) f(); REAL.fit(); };
    e.onerror = () => { REAL.wl = 0; e.remove(); };
    REAL.wl = 1;
    document.head.append(e);
  },
  /** 기기 종류(phone · tablet · pc)를 앱이 알려 주면 바꾼다. 웹은 index.html 이 정한다. */
  kind(k) {
    if (!["phone", "tablet", "pc"].includes(k) || k === window.KIND) return;
    window.KIND = RB.kind = k;
    const on = wideOn();
    on !== wOn() ? REAL.fit() : wre_();
  },
  /** 주소 끝(#race 같은)으로 화면을 연다. 모르는 것은 오늘. */
  open(h, first) {
    const t = { train: "train", race: "find", course: "find", meet: "meet" }[h] || "today";
    if (t === "find") FT.t = h, FT.sel = null;
    if (!first) { tabgo(t); if (h === "me") go("me"); return; }
    tab = t;
    stack = [{ n: t, p: {} }];
    window.WIDE && wideOn() ? WIDE.set(true) : paint("");
    if (h === "me") go("me");
  },
  hash() {
    return stack.some((x) => x.n === "me") ? "me" : tab === "find" ? (FT.t === "course" ? "course" : "race") : tab;
  },
});
{
  // 우리가 넣은 기록에는 표시를 해 둔다: 표시가 없는 것은 사람이 주소를 바꾼 것(#race 링크)이라 그 화면을 연다.
  const push = history.pushState.bind(history), rep = history.replaceState.bind(history);
  history.pushState = (_, t, u) => push({ r: 1 }, t, u);
  const p0 = paint;
  paint = function(x) {
    p0(x);
    const h = "#" + REAL.hash();
    if (location.hash !== h || !history.state) try { rep({ r: 1 }, "", h); } catch { /* 주소만 그대로 */ }
  };
  addEventListener("popstate", (e) => {
    if (e.state) return back();
    // 이 자리에도 표시를 남긴다. 안 남기면 뒤로 올 때마다 같은 화면을 다시 열어 갇힌다.
    rep({ r: 1 }, "");
    REAL.open(location.hash.slice(1));
  });
}

// ── 날짜와 시각(한국) ──
function clock(first) {
  const d = kstDay(), h = kstHour(), nd = iso(d) !== TODAY, nh = h !== SK.n0;
  if (!nd && !nh && !first) return;
  if (nd) {
    const old = TODAY;
    T0 = d;
    TODAY = iso(d);
    CK.d = T0.getDay();
    if (TS.cd === old) TS.cd = TODAY;
    TS.ws = iso(dadd(T0, -((T0.getDay() + 6) % 7)));
  }
  const same = SK.h === SK.n0;
  SK.n0 = CK.h = h;
  if (same || SK.h < h || nd) SK.h = WE.h = h;
  wput();
  if (nd) for (const f of REAL.days) f();
  if (first) return;
  if (!$("#layer").innerHTML && ["today", "find", "train", "meet"].includes(cur().n) && !document.activeElement?.matches("input,textarea")) re();
}

// ── 날씨 ──
const WX = { s: "", d: null, k: "", n: 0 };
/** 기상청 하늘 글 → 그림. */
const midk = (s, pop) => !s ? "" : /비\/눈|눈\/비/.test(s) ? "x" : /눈/.test(s) ? "n" : /비|소나기/.test(s) ? "r" : /흐림|흐리/.test(s) ? "c" : /구름/.test(s) ? "p" : "s";
const hk = (x) => x.sn ? "n" : x.mm ? "r" : x.cl > 1 ? "c" : x.cl ? "p" : "s";
const WNM = { s: "맑음", p: "구름", c: "흐림", r: "비", n: "눈", x: "비나 눈" };
const wi = (k, s = 28, nt = 0) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28" fill="none" role="img" aria-label="${WNM[k]}">${k === "p" ? '<circle cx="18.5" cy="10" r="5.2" fill="#ffbe2e"/><path d="M8 22a4.6 4.6 0 010-9.200A6.600 6.600 0 0120.200 14 4 4 0 0120 22z" fill="#b7c4d6"/>' : k === "s" && nt ? '<path d="M21 17.500A9 9 0 1 1 11.500 5.500 7.500 7.500 0 0 0 21 17.500z" fill="#f0b83a"/>' : d1i(k)}</svg>`;

/** 한 칸의 먼지: 지금은 가까운 측정소가 잰 값(3시간까지), 뒤 시각과 못 잰 것은 그날의 권역 등급. 없는 것은 null. */
function airput(x) {
  const A0 = WX.air, d = A0?.days[iso(dadd(T0, x.day))], m = (k) => { const q = x.h === SK.n0 && A0?.[k]; return q && Date.now() - Date.parse(q.at + ":00+09:00") <= 108e5 ? q : null; };
  const p = m("pm10"), f = m("pm25"), g10 = p ? p.grade : d?.pm10 ?? null, g25 = f ? f.grade : d?.pm25 ?? null, bad = p?.grade > 1 ? 0 : f?.grade > 1 ? 1 : g10 > 1 ? 0 : 1;
  return Object.assign(x, { pm: p ? p.value : null, pf: f ? f.value : null, g10, g25, a10: p, a25: f, bn: bad ? "초미세먼지" : "미세먼지", fc: (p?.grade > 1 || f?.grade > 1) ? 0 : 1 });
}
/** 받아 둔 예보를 화면의 표(W: 오늘 0시부터 내일 23시까지 한 시간씩)로. 없는 값은 null. */
function wput() {
  W.length = 0;
  const D = WX.d;
  if (!D) return;
  const t1 = iso(dadd(T0, 1));
  for (const h of D.hours) {
    const day = h.date === TODAY ? 0 : h.date === t1 ? 1 : -1;
    if (day >= 0) W.push({ h: h.h + 24 * day, H: h.h, day, t: h.t, mm: h.mm, pp: h.pp, w: h.w, pm: null, pf: null, hu: h.hu, uv: null, vec: h.vec, sn: h.sn, cl: h.cloud });
  }
  // 막 나온 예보에 지금 시각이 아직 없으면 바로 다음 시각 값을 쓴다(두 시간까지만).
  if (W.length && !W.some((x) => x.h === SK.n0)) {
    const i = W.findIndex((x) => x.h > SK.n0);
    if (i >= 0 && W[i].h - SK.n0 <= 2) W.splice(i, 0, { ...W[i], h: SK.n0, H: SK.n0, day: 0 });
  }
  if (W.filter((x) => x.h >= SK.n0).length < 20 || !W.some((x) => x.h === SK.n0) || W.at(-1).h < 47) W.length = 0;
  W.forEach(airput);
}
async function wload(force) {
  const p = RB.place.now();
  if (!p) { WX.s = "no"; WX.d = WX.air = null; WX.k = ""; wput(); return; }
  if (WX.k === p.key && WX.d && !force && Date.now() - WX.at < 30 * 6e4) return;
  const n = ++WX.n, was = WX.k === p.key && WX.d;
  if (!was) { WX.d = WX.air = null; WX.s = "wait"; wput(); }
  WX.k = p.key;
  // 대기질은 따로 온다: 날씨보다 늦으면 온 뒤에 그 칸만 더하고, 못 받으면 칸이 없다.
  RB.air(p).then((v) => { if (n !== WX.n) return; WX.air = v; if (WX.d) { wput(); if (cur().n === "today" || $("#hubx")) wre_(); } });
  const r = await RB.weather(p);
  if (n !== WX.n) return;
  if (r.ok) { WX.d = r; WX.at = Date.now(); WX.s = "ok"; }
  else if (!was) WX.s = r.none ? "none" : "err";
  wput();
  if (r.ok && !W.length) WX.s = "err";
  if (cur().n === "today" || $("#hubx")) wre_();
}
const wre_ = () => { if (!$("#layer").innerHTML) re(); };
A.wagain = () => { WX.s = "wait"; re(); wload(1); };

const sunat = (d) => { const s = RB.sun(HERE, iso(dadd(T0, d))); return [s.rise, s.set]; };
const hm12 = (v) => { const m = Math.round(v * 60), h = Math.floor(m / 60); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`; };

const GDC = ["#1c8fe0", "#12935a", "#e07a00", "#d8361f"];
/** 자외선: 3시간마다 받은 값 가운데 가장 가까운 시각 것(그 시각을 함께 적는다). 해가 없으면 0. */
const uvat = (x, su) => {
  const U = WX.air?.uv;
  if (!U || !Object.keys(U).length) return null;
  if (x.H + 1 <= su[0] || x.H >= su[1]) return [0, "해 없음"];
  const h = Math.round(x.H / 3) * 3, v = U[iso(dadd(T0, x.day)) + "T" + String(h).padStart(2, "0")];
  return v == null ? null : [v, h === x.H ? v < 3 ? "낮음" : v < 6 ? "보통" : v < 8 ? "높음" : v < 11 ? "매우 높음" : "위험" : h + "시"];
};
/** 고른 시각의 날씨 칸. 먼지는 지금만 숫자와 잰 시각, 뒤는 그날 등급. 자료가 없는 칸은 빠지고, 둘 다 없으면 해 뜨고 지는 시각을 둔다. */
skv = function() {
  const x = W.find((q) => q.h === SK.h) || W[0], now = x.h === SK.n0, f = Math.round(chill(x.t, x.w)), st = st2(x), lv = rlv(x), rd = { rain: "젖음", wet: "젖음", ice: "살얼음", snow: "눈길" }[st] || "마름", su = sunat(x.day), uv = uvat(x, su);
  const ar = (n, g, v, m) => (g == null ? "" : c(n, RB.airGrades[g].replace(" ", ""), m ? `${v}, ${+m.at.slice(11, 13)}시` : "예보", `<i class="dt" style="background:${GDC[g]}"></i>`));
  const c = (n, v, s, i = "", k = "") => `<div class="skc ${k}"><span>${n}</span><b class="n">${i}${v}</b><em>${s}</em></div>`, un = (t) => `<small>${t}</small>`, dr = `<span class="dr4" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${lv[1] >= i ? "on" : ""}"></i>`).join("")}</span>`;
  return `<div class="row sb" style="height:34px"><b class="s18">${now ? "지금" : dayw(x.h) + hh(x.h)}</b><span class="skst ${st === "good" ? "ok" : "no"}">${st === "good" ? ic("check", 16) : ""}${st === "dust" ? dsy(x) : ST2[st]}</span></div>
<div class="skr2">${c("기온", x.t + "°", "체감 " + f + "°")}${c(x.sn ? "눈" : "비", `${x.pp}${un("%")}`, wet(x) ? `<b>${amt(x)}</b> ${lv[0]}${dr}` : x.pp >= 30 ? "올 수도 있어요" : WNM[hk(x)], "", "wide")}${c("바람", `${x.w}${un("m")}`, x.vec == null ? (x.w < 4 ? "약함" : x.w < 8 ? "조금" : "강풍") : WD8[Math.round(x.vec / 45) % 8] + "풍", x.vec == null ? "" : `<svg width="17" height="17" viewBox="0 0 20 20" style="transform:rotate(${x.vec + 180}deg);margin-right:3px"><path d="M10 2l5.5 15L10 13.6 4.5 17z" fill="currentColor"/></svg>`)}</div>
<div class="skr3">${ar("미세먼지", x.g10, x.pm, x.a10)}${ar("초미세", x.g25, x.pf, x.a25)}${c("습도", x.hu + "%", x.hu > 80 ? "눅눅" : x.hu < 35 ? "건조" : "알맞음")}${uv ? c("자외선", uv[0], uv[1]) : ""}${c("길바닥", rd, rd === "마름" ? "잘 붙어요" : "미끄러워요")}${x.g10 == null && x.g25 == null ? c("일출", hm12(su[0]).slice(3), "오전") + c("일몰", hm12(su[1]).slice(3), "오후") : ""}</div>`;
};

/** 맨 위 한마디: 지금 상태와 다음 비 · 눈. */
{
  const s0 = skt;
  skt = function() {
    const L = W.filter((x) => x.h >= SK.n0), n = L[0], i = L.findIndex(wet), st = st2(n), f = Math.round(chill(n.t, n.w));
    if ((i >= 0 && i <= 8) || st === "dust") return s0();
    const nx = i >= 0 ? `${dayw(L[i].h)}${hh(L[i].h)}부터 ${isn(L[i]) ? "눈" : "비"}` : "내일 밤까지 비 없어요";
    const t = st === "wet" ? "길이 젖어 있어요" : st === "ice" ? "길이 얼 수 있어요" : f <= -12 ? "많이 추워요" : f >= 31 ? "많이 더워요" : n.w >= 9 ? "바람이 세요" : night(n.h) ? (n.cl ? "비 없는 밤이에요" : "비 없는 맑은 밤이에요") : "지금 뛰기 좋아요";
    return [t, `${n.t}도, 바람 ${n.w}m<br>${nx}`];
  };
}

/** 오늘 · 내일 카드의 먼지: 그날 권역 예보 가운데 나쁜 쪽. 한쪽만 알고 그것이 좋으면 말하지 않는다. */
{
  const t0 = twoday;
  twoday = () => {
    let d = 0;
    return t0().replace(/<span class="row nw" style="gap:5px"><i class="dt"[^>]*><\/i>[^<]*먼지 [^<]*<\/span>/g, () => {
      const g = WX.air?.days[iso(dadd(T0, d++))], v = g ? Math.max(g.pm10 ?? -1, g.pm25 ?? -1) : -1;
      return v < 0 || (v < 2 && (g.pm10 == null || g.pm25 == null)) ? "" : `<span class="row" style="gap:5px"><i class="dt" style="background:${GDC[v]}"></i>먼지 ${RB.airGrades[v]}</span>`;
    });
  };
}

/** 앞으로 10일: 모레까지는 시간별 예보, 그 뒤는 중기예보(비 올 확률 · 하늘). 없는 기온은 비운다. */
ten = function() {
  const D = WX.d, day = (d) => D.hours.filter((x) => x.date === d).map((x) => ({ ...x, H: x.h, cl: x.cloud }));
  const half = (Z) => {
    if (!Z.length) return 0;
    const pk = Z.reduce((p, x) => (wet(x) > wet(p) ? x : p)), pp = Math.max(...Z.map((x) => x.pp)), m = Z.map((x) => x.cl).sort()[Z.length >> 1];
    return wet(pk) ? [hk(pk), pp, Math.round(Z.reduce((v, x) => v + wet(x), 0) * 10) / 10 + (pk.sn ? "cm" : "mm")] : [["s", "p", "c"][m], pp];
  };
  const rows = [];
  for (let i = 0; i < 11; i++) {
    const q = dadd(T0, i), k = iso(q), L = day(k).filter((x) => i || x.H >= SK.n0), m = D.mid.find((x) => x.date === k), T = L.map((x) => x.t);
    if (i < 2 || L.length > 20) rows.push([q, half(L.filter((x) => x.H < 12)), half(L.filter((x) => x.H >= 12)), Math.min(...T), Math.max(...T)]);
    else if (m) rows.push(m.am && m.pm ? [q, [midk(m.am.sky), m.am.pop], [midk(m.pm.sky), m.pm.pop]] : [q, [midk(m.sky), m.pop], 1]);
  }
  WX.n10 = rows.length;
  const cell = (c, cls = "") => `<span class="tc ${c[0]} ${cls}">${c[0] ? wi(c[0]) : '<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" role="img" aria-label="비 올 확률" style="opacity:.45"><path d="M10 2.500c3 4 5 6.200 5 9a5 5 0 0 1-10 0c0-2.800 2-5 5-9z"/></svg>'}<span>${c[1] >= 20 || !c[0] || "rnx".includes(c[0]) ? `<b class="n">${c[1]}%</b>` : `<b class="ds">${WNM[c[0]]}</b>`}${c[2] ? `<em>${c[2]}</em>` : ""}</span></span>`;
  return `<div class="ten"><div class="tr th"><span></span><span>오전</span><span>오후</span><span></span></div>${rows.map(([q, am, pm, lo, hi]) => `<div class="tr ${q.getDay() % 6 ? "" : "we"}"><span class="td"><b>${WD[q.getDay()]}</b><i>${q.getDate()}일</i></span>${pm === 1 ? cell(am, "all") : (am ? cell(am) : '<span class="tc past">지남</span>') + (pm ? cell(pm) : '<span class="tc past">지남</span>')}<span class="tt n">${lo == null ? "" : `<i>${lo}°</i><b>${hi}°</b>`}</span></div>`).join("")}</div>`;
};

/** 한 시간마다(먼지 칸 없이, 일출 · 일몰은 그 동네의 계산한 시각). */
A.hrs = (d) => {
  HR.d = +d || 0;
  const op = $(".sh .hrh"), su = sunat(HR.d), L = W.filter((x) => x.day === HR.d && x.h >= SK.n0), HG = "display:grid;grid-template-columns:64px 28px 42px minmax(0,1fr) 58px;align-items:center;column-gap:8px;", sun = (n, t) => `<div class="row" style="height:36px;gap:10px;color:var(--mut)"><i style="flex:1;height:1px;background:var(--line)"></i><b class="s13">${n} ${hm12(t)}</b><i style="flex:1;height:1px;background:var(--line)"></i></div>`;
  sheet(`<div class="p"><div class="hrh"><div class="row" style="gap:8px">${["오늘", "내일"].map((n, k) => `<button class="chip ${k === HR.d ? "on" : ""}" style="flex:1;justify-content:center;height:46px" aria-pressed="${k === HR.d}" ${a("hrs", k)}>${n}</button>`).join("")}</div><div class="s13 b mut nw" style="${HG}height:34px"><span></span><span></span><span>기온</span><span>비 올 확률</span><span style="text-align:right">바람</span></div></div>${L.map((x, i) => {
    const q0 = wet(L[i - 1] || {}), q1 = wet(L[i + 1] || {}), at = (v) => Math.ceil(v) === x.H && i;
    return (at(su[0]) ? sun("일출", su[0]) : at(su[1]) ? sun("일몰", su[1]) : "") + `<div style="${HG}min-height:48px;border-radius:${q0 ? 0 : 14}px ${q0 ? 0 : 14}px ${q1 ? 0 : 14}px ${q1 ? 0 : 14}px;${wet(x) ? "background:color-mix(in srgb,var(--rn) 12%,transparent);margin:0 -10px;padding:0 10px" : ""}"><b class="nw ${x.h === SK.n0 ? "" : "s14"}">${x.h === SK.n0 ? "지금" : hh(x.h)}</b><span>${wi(hk(x), 26, x.H < su[0] || x.H >= su[1])}</span><span class="n" style="font-size:21px">${x.t}°</span><b class="s14 nw" style="color:var(--rn)">${x.pp ? x.pp + "%" : ""}${wet(x) ? ` <span style="font-weight:600">${amt(x)}</span>` : ""}</b><span class="s14 mut nw" style="text-align:right">${x.vec == null ? "" : WD8[Math.round(x.vec / 45) % 8] + "풍 "}${x.w}m</span></div>`;
  }).join("")}</div>`);
  if (op) $(".sh").style.animation = "none";
};

/** 「지금 있는 곳」 단추 곁에는 늘 위치 약관이 있다(누르면 약관 기록이 남는 사이트 규칙 — lib/loc-terms). */
const LTERM = `<a class="s13 b mut" style="display:inline-block;padding:14px 0;text-decoration:underline" href="${RB.place.terms}">위치 약관</a>`;

/** 날씨가 없을 때: 동네를 안 골랐으면 고르기, 못 받았으면 다시. */
const wnone = () => {
  const s = RB.place.now() ? WX.s : "no", bt = (n, act, i, cl = "") => `<button class="btn ${cl}" style="flex:1" ${a(act)}>${ic(i, 20)}${n}</button>`;
  if (s === "wait" || !s) return '<div class="hero ra0" aria-busy="true"></div>';
  return `<div class="hero ra0"><div class="p"><h1 class="d d34">${s === "no" ? "어디에서 달려요?" : s === "none" ? "아직 예보가 없는 동네예요" : "날씨를 못 받았어요"}</h1><div class="row" style="gap:8px;margin-top:22px">${s === "no" ? (RB.place.canLocate() ? bt("지금 있는 곳", "here", "locate", "go") : "") + bt("동네 찾기", "place", "search", "gh") : s === "none" ? bt("다른 동네", "place", "pin", "gh") : bt("다시", "wagain", "repeat", "go")}</div>${s === "no" && RB.place.canLocate() ? LTERM : ""}</div></div>`;
};
const wday = (view, mount) => {
  const v = view.today, m = mount.today;
  // 받은 날수만큼만 적는다(중기예보는 나온 때에 따라 9~10일).
  view.today = (...q) => (W.length ? v(...q).replace("앞으로 10일", () => `앞으로 ${WX.n10}일`) : wnone());
  mount.today = (...q) => W.length && m(...q);
};
wday(R, Mn);
REAL.wide(() => wday(WIDE.WM, WIDE.WN));

// ── 동네 ──
/** 동네가 바뀌었을 때: 기준점 · 지도 · 가까운 코스를 다시 맞춘다. */
function placed(first) {
  const p = RB.place.now(), k = p ? [p.key, p.name, p.at].join() : "";
  if (!first && k === PLC.k) return;
  PLC.k = k;
  PLC.on = !!p;
  PLACE = p ? p.name : "";
  PLC.rg = p ? sdof(p.sido, p.city) : "";
  HERE = p ? p.at.slice() : RCT[rgn()].slice();
  if (p && NJ.at == null) NJ.at = HERE.slice();
  $("#app").toggleAttribute("data-noloc", !p);
  projs();
  RP.x = MP.x = null;
  CLD.near = 0;
  dists();
  if (first) { if (!p) FT.reg = rgn(); return; }
  if (p && FT.reg !== "내 주변" && !PLC.pick) FT.reg = "내 주변", FT.sel = null;
  wload();
  re();
}
const sdof = (s, c) => (s === "전남광주" ? (/^(동구|서구|남구|북구|광산구)$/.test(c) ? "광주" : "전남") : s);
rgn = () => S.rgn || PLC.rg || "서울";

const PQ = { L: [], n: 0 };
const pdraw = async (q) => {
  const n = ++PQ.n, L = q.trim().length > 1 ? await RB.place.find(q) : [];
  if (n !== PQ.n || !$("#pl")) return;
  PQ.L = L;
  $("#pl").innerHTML = L.map((x, i) => `<button class="li" style="min-height:56px" ${a("setp", i)}><span class="f1"><b>${esc(x.name)}</b> <span class="s14 mut">${esc(x.sub)}</span></span>${x.fill ? ic("right", 18) : ""}</button>`).join("") || (q.trim().length > 1 ? '<b class="mut" style="display:block;padding:22px 0">없는 이름이에요</b>' : `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:6px 0 10px">${[...new Set(SDN.map((k) => (/광주|전남/.test(k) ? "전남광주" : k)))].map((k) => `<button class="chip" style="justify-content:center;height:46px;padding:0" ${a("psd", k)}>${k}</button>`).join("")}</div>`);
};
A.place = () => {
  sheet(`<div class="p"><h2 class="h2">동네</h2><div class="row" style="background:var(--sf);border-radius:min(20px,var(--r));height:52px;padding:0 14px;gap:8px">${ic("search", 20)}<input id="pq" class="f1" style="height:52px;min-width:0" aria-label="동네 찾기" placeholder="동, 구, 시 이름" autocomplete="off"></div>${RB.place.canLocate() ? `<div class="row" style="gap:12px;margin:10px 0 6px"><button class="btn gh" style="flex:1" ${a("here")}>${ic("locate", 20)}지금 있는 곳</button>${LTERM}</div>` : '<div style="height:10px"></div>'}<div id="pl"></div></div>`, () => {
    const q = $("#pq");
    let t;
    q.oninput = () => { clearTimeout(t); t = setTimeout(() => pdraw(q.value), 90); };
    pdraw("");
    if (matchMedia("(pointer:fine)").matches) q.focus();
  });
};
A.psd = (k) => { const q = $("#pq"); q.value = k + " "; q.focus(); pdraw(q.value); };
A.setp = (i) => {
  const x = PQ.L[+i];
  if (!x) return;
  if (x.fill) { const q = $("#pq"); q.value = x.fill; q.focus(); return pdraw(x.fill); }
  closeSheet();
  PLC.pick = 0;
  RB.place.set(x.key, x.dong);
};
A.here = async () => {
  toast("위치를 찾고 있어요");
  const r = await RB.place.locate();
  if (r.ok) { closeSheet(); PLC.pick = 0; return toast(PLACE || "찾았어요"); }
  toast({ denied: "브라우저 설정에서 위치를 허용해 주세요", far: "국내에서만 찾을 수 있어요" }[r.reason] || "위치를 못 찾았어요", null, r.reason === "far" ? null : ["이름으로 찾기", () => ($("#pq") ? $("#pq").focus() : A.place())]);
};

// ── 지도 자리: 1000 x 1300 그림 위에 겹쳐 그린다. 배율은 네이버 지도와 같다 ──
const Z2 = (z) => 256 * 2 ** z, HMX = 1000, HMY = 1300;
/** 지도 하나의 자리: at 가운데, z 배율, w x h 크기. */
function pj(k, at, z, w = HMX, h = HMY) {
  const x = Z2(z) / 360, y = Z2(z) / (2 * Math.PI);
  return (PJ[k] = { x: [x, w / 2 - at[1] * x], y: [-y, h / 2 + mer(at[0]) * y], id: String(k), at, z, w, h });
}
/** 범위 [남, 서, 북, 동]이 w x h 안에 들어오는 가장 큰 배율. */
const zfit = (b, w, h, mx) => Math.max(5, Math.min(mx, Math.floor(Math.log2(Math.min(w / Math.max(1e-5, (b[3] - b[1]) / 360), h / Math.max(1e-5, (mer(b[2]) - mer(b[0])) / (2 * Math.PI))) / 256))));
const bmid = (b) => [(Math.atan(Math.exp((mer(b[0]) + mer(b[2])) / 2)) - Math.PI / 4) * 360 / Math.PI, (b[1] + b[3]) / 2];
const bbox = (P) => P.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [90, 180, -90, -180]);
function projs() {
  pj(14, HERE, 14);
  pj(12, HERE, 12);
  pj("rm", HERE, 10);
  pj("kr", [36.05, 127.85], 7);
  for (const [k, v] of Object.entries(UID.cx)) pj(k, bmid(v[2]), zfit(v[2], 960, 1240, 12));
  SEL.i = null;
}
const SEL = { i: null };
const inpj = (P, z) => pxy(P, z).every((q) => q[0] > 4 && q[0] < 996 && q[1] > 4 && q[1] < 1296);
/** 코스 지도의 자리: 고른 코스가 지금 지도에 다 안 들어오면(지역 지도에서는 늘) 그 코스에 맞춘다. */
{
  const z0 = mz;
  mz = () => {
    const z = z0(), c = FT.sel != null ? COURSES[FT.sel] : null;
    if (!c || (near_() && inpj(c.p, z))) return z;
    if (SEL.i !== FT.sel + "/" + z) {
      const b = bbox(c.p), w = wOn();
      SEL.i = FT.sel + "/" + z;
      pj("sel", bmid(b), Math.max(PJ[z].z, zfit(b, w ? 520 : 290, w ? 520 : 330, 16)));
    }
    return "sel";
  };
}
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==#";
mimg = (z) => BLANK + PJ[z].id;
ckey = (c) => (c.rs ? Object.keys(c.rs)[0] : 14);

/** 지도 한 칸(코스 자세히 · 기록 · 대회 자리): 길이나 핀에 맞춘 자리 하나를 따로 만든다. */
const mbox = (k, P, w, h, inner, z = 15) => {
  const W0 = Math.max(w, 560), b = bbox(P), p = pj(k, bmid(b), zfit(b, Math.min(w, 390) - 44, h - 44, z), W0, h);
  return `<span style="position:absolute;left:50%;top:50%;width:${W0}px;height:${h}px;transform:translate(-50%,-50%);display:block"><img src="${mimg(k)}" width="${W0}" height="${h}" alt="네이버 지도" style="max-width:none;display:block">${inner(pxy(P, k), p)}</span>`;
};
const mline = (Q, wd) => { const d = "M" + Q.map((q) => q.join(" ")).join("L"), s = (c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; return `${s("#fff", wd * 1.8)}${s("#ff3d26", wd)}<circle cx="${Q[0][0]}" cy="${Q[0][1]}" r="${wd * 1.1}" fill="#fff" stroke="#ff3d26" stroke-width="${wd * 0.7}"/>`; };
cmap = (c, w, h, z, wd = 6) => {
  if (w >= 300) return mbox("crs", c.p, w, h, (Q, p) => `<svg width="${p.w}" height="${p.h}" style="position:absolute;left:0;top:0">${mline(Q, wd)}</svg>`, 16);
  // 작은 칸: 지도 없이 길 모양만.
  const b = bbox(c.p), k = Math.min((w - 40) / Math.max(1e-6, (b[3] - b[1]) / 360), (h - 40) / Math.max(1e-6, (mer(b[2]) - mer(b[0])) / (2 * Math.PI))), Q = rdp(c.p.map((q) => [+(w / 2 + (q[1] - (b[1] + b[3]) / 2) / 360 * k).toFixed(1), +(h / 2 - (mer(q[0]) - (mer(b[0]) + mer(b[2])) / 2) / (2 * Math.PI) * k).toFixed(1)]), 0.8);
  return `<span class="ral"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${mline(Q, wd * 0.8)}</svg></span>`;
};
jz = (p) => { const f = (z) => PJ[z] && ((q) => q[0] > 60 && q[0] < 940 && q[1] > 60 && q[1] < 1240)(pxy([p], z)[0]); return f(14) ? 14 : f("pin") ? "pin" : (pj("pin", p, 14), "pin"); };
jmap = (p, w, h) => mbox("jm", [p], w, h, (Q) => `<span style="position:absolute;left:${Q[0][0] - 22}px;top:${Q[0][1] - 55 + h * 0.1}px">${pinS()}</span>`, 14);

// ── 네이버 지도 끼우기: "네이버 지도" 그림 자리를 찾아 같은 자리 · 같은 배율의 지도를 깐다(움직임은 화면이 한다) ──
const NMS = new Map(), NMX = { bad: 0 };
function nmap(maps, im, P) {
  const box = im.closest("[id]")?.id || "", key = `${box}/${P.w}`;
  let m = NMS.get(key);
  if (!m) {
    const el = document.createElement("div");
    el.className = "ranm";
    el.style.cssText = `width:${P.w}px;height:${P.h}px`;
    NMS.set(key, (m = { el, n: 0 }));
  }
  im.after(m.el);
  const at = P.at.join() + P.z;
  if (!m.map) m.map = new maps.Map(m.el, { center: new maps.LatLng(...P.at), zoom: P.z, draggable: false, pinchZoom: false, scrollWheel: false, keyboardShortcuts: false, disableDoubleClickZoom: true, disableDoubleTapZoom: true, disableTwoFingerTapZoom: true, disableKineticPan: true, tileTransition: false, scaleControl: false, zoomControl: false, mapDataControl: false, mapTypeControl: false });
  else if (m.at !== at) { m.map.setZoom(P.z + m.n, false); m.map.setCenter(new maps.LatLng(...P.at)); }
  m.at = at;
  m.P = P;
  const w = im.closest(".wmin");
  if (w && !w._ra) {
    // 큰 화면에서 크게 보면 한 단계 자세한 지도로(글자가 흐려지지 않게).
    w._ra = 1;
    let t;
    const f = () => {
      const k = 1 / (parseFloat(w.style.getPropertyValue("--k")) || 1), n = k > 1.45 ? 1 : 0;
      if (n === m.n || !m.el.isConnected || !maps.Size) return;
      m.n = n;
      m.el.style.width = m.P.w * 2 ** n + "px";
      m.el.style.height = m.P.h * 2 ** n + "px";
      m.el.style.transform = n ? "scale(.5)" : "";
      m.map.setSize(new maps.Size(m.P.w * 2 ** n, m.P.h * 2 ** n));
      m.map.setZoom(m.P.z + n, false);
      m.map.setCenter(new maps.LatLng(...m.P.at));
    };
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(f, 180); }).observe(w, { attributes: true, attributeFilter: ["style"] });
    f();
  }
}
/** 지도를 못 불렀을 때: 목록과 길은 그대로 쓰고, 지도 자리에 「다시」. */
function mfail(im) {
  NMX.bad = 1;
  const box = im.closest(".wrx,.wcx,[data-map]") || im.parentElement?.parentElement;
  if (!box || box.querySelector(".ramf")) return;
  const b = document.createElement("button");
  b.className = "ramf";
  b.innerHTML = `${ic("repeat", 18)}지도 다시`;
  b.dataset.a = "magain";
  box.append(b);
}
A.magain = () => { NMX.bad = 0; RB.naver.load(1).then(() => { projs(); re(); }, () => { NMX.bad = 1; toast("지도를 못 불러왔어요"); }); };
function nmScan() {
  for (const im of document.querySelectorAll('#app img[alt="네이버 지도"]:not([data-on])')) {
    const P = PJ[im.src.split("#")[1]];
    im.dataset.on = 1;
    if (!P) continue;
    const put = (maps) => im.isConnected && nmap(maps, im, { ...P });
    const no = () => im.isConnected && mfail(im);
    if (NMX.bad) no();
    else if (window.naver?.maps?.Map) put(window.naver.maps);
    else RB.naver.load().then(put, no);
  }
}
RB.naver.onRefused(() => { NMS.clear(); projs(); re(); });

// ── 대회 ──
const RCS = { s: "wait" };
async function rload() {
  RCS.s = "wait";
  try {
    const r = await fetch(UID.races);
    if (!r.ok) throw new Error(String(r.status));
    RACES.splice(0, 1e9, ...(await r.json()).map((x) => ({ id: x.i, n: x.n, s: x.s, c: x.c, v: x.v || "", k: x.k, d: x.d, t: x.t || "", o: x.o, e: x.e, f: x.f || {}, url: x.u, off: x.w, tt: x.tt, at: x.p, px: x.px })));
    RCS.s = "ok";
    const ids = RB.raceAlerts.read(), had = new Set([...S.races, ...(S.rn || [])]);
    S.races = S.races.filter((n) => RACES.some((x) => x.n === n));
    for (const x of RACES) if (ids.includes(x.id) && !had.has(x.n)) S.races.push(x.n);
    save();
  } catch { RCS.s = "err"; }
  if (["find", "race", "rmap", "myrace"].includes(cur().n) || tab === "find") wre_();
}
A.ragain = () => { RCS.s = "wait"; re(); rload(); };
/** 담은 대회와 알림은 사이트와 같은 자리(대회 id)에도 적는다. */
const rkeep = () => RB.raceAlerts.write(RACES.filter((x) => S.races.includes(x.n) || (S.rn || []).includes(x.n)).map((x) => x.id));
for (const k of ["rfav", "apply"]) { const f = A[k]; A[k] = (...q) => { f(...q); rkeep(); }; }

/** 접수 상태(사이트와 같은 규칙: 시작일만 알고 마감일을 모르면 단정하지 않는다). */
rst = (x) => {
  const e = x.e ? diff(x.e) : null, o = x.o ? diff(x.o) : null;
  if (x.d && diff(x.d) < 0) return ["end", "끝난 대회"];
  if (e != null && e < 0) return ["end", "접수 끝"];
  if (o != null && o > 0) return ["soon", `${o}일 뒤 접수`];
  if (e != null) return ["open", e === 0 ? "오늘 마감" : `마감 ${e}일 전`];
  return ["tbd", x.tt ? "날짜 예정" : "접수 확인"];
};
RL = () => RACES.filter((x) => x.d && x.d >= TODAY).sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : 0));
rsd = (x) => x.s;
rxy = (x) => x.at || null;
rkm = (x) => (PLC.on && x.at ? RB.distanceKm({ lat: x.at[0], lng: x.at[1] }, { lat: HERE[0], lng: HERE[1] }) : 9999);
rgd = (x, g) => { const p = x.at, q = RCT[g]; return p ? Math.hypot((p[0] - q[0]) * 111.2, (p[1] - q[1]) * 90) : 9999; };
{
  const r0 = R.race, a0 = A.apply;
  R.race = (p) => {
    const x = RACES[p.i];
    if (!x) return `${top_("")}<div class="p">${RCS.s === "err" ? `<button class="btn go" ${a("ragain")}>${ic("repeat", 20)}다시</button>` : ""}</div>`;
    const [k] = rst(x), i = p.i, on = (S.rn || []).includes(x.n), bell = `<button class="btn gh" ${a("apply", 0, i)}>${ic(on ? "check" : "bell", 20)}${on ? "알림 켜짐" : k === "end" ? "내년에 알려 주기" : "접수 알림"}</button>`;
    return r0(p)
      .replace(/D-0</, "오늘<").replace("요일" + (x.t ? " " + x.t : "") + "</b>", (s) => (x.tt ? s.replace("</b>", ' <span class="mut" style="font-weight:500">예정</span></b>') : s))
      .replace('<div class="sec"><h2>거리</h2>', (s) => (x.px ? `<span style="display:block;position:relative;height:150px;border-radius:var(--r);overflow:hidden;margin-top:20px;background:var(--sf)">${jmap(x.at, 350, 150)}</span>` : "") + (x.k.length ? s : '<div class="sec" hidden><h2></h2>'))
      .replace(/<div class="fix">[\s\S]*$/, `<div class="fix">${k === "open" ? `<button class="btn go" ${a("apply", 1, i)}>신청하러 가기</button>` : `${x.url ? `<button class="btn ${k === "tbd" ? "go" : "gh"}" ${a("rsite", i)}>공식 사이트</button>` : ""}${bell}`}</div>`);
  };
  A.apply = (o, i) => (+o ? RACES[i].url && LINK(RACES[i].url) : a0(o, i));
  A.rsite = (i) => LINK(RACES[i].off || RACES[i].url);
}
{
  // 내 주변 대회 지도: 대회는 드물어 넓게(배율 10) 본다.
  const w = (f) => (...q) => { const o = PJ[12]; PJ[12] = PJ.rm; try { return f(...q); } finally { PJ[12] = o; } };
  R.rmap = w(R.rmap);
  Mn.rmap = w(Mn.rmap);
}
/** 대회가 아직 없을 때 "없어요"라고 하지 않는다. */
const rwait = (h) => {
  if (RCS.s === "ok") return h;
  const e = RCS.s === "err" ? `<div class="col" style="align-items:center;gap:14px;padding:44px 0"><b class="mut">대회를 못 받았어요</b><button class="chip on" style="height:48px" ${a("ragain")}>${ic("repeat", 18)}다시</button></div>` : "";
  return h.replace(/(id="rl"[^>]*>)[\s\S]*?(?=<\/div><\/aside>|<\/div>$)/, (_, p) => p + e).replace(/<b>0개<\/b>/, "<b></b>").replace(/접수 중만 0/, "접수 중만");
};

/** 찾은 것이 없을 때: 「없음」과, 거른 것이 있으면 「거르기 지우기」. k: race(목록) · rmap(지도) · course. */
NONE = (k) => {
  const on = { race: () => FT.q.trim() || FT.op || FT.f !== "all" || FT.rg, rmap: () => RP.q.trim() || RP.op || RP.f !== "all", course: () => FT.cq || FT.k !== "all" || FT.fs?.length || (near_() && FT.r < 10) }[k]();
  return `<div class="ra1"><b class="mut">없음</b>${on ? `<button class="chip on" style="height:46px" ${a("fclr", k)}>거르기 지우기</button>` : ""}</div>`;
};
A.fclr = (k) => {
  if (k === "race") Object.assign(FT, { q: "", op: 0, f: "all", rg: 0 });
  else if (k === "rmap") Object.assign(RP, { q: "", op: 0, f: "all", sel: null });
  else Object.assign(FT, { cq: "", k: "all", fs: [], L: 0 }, near_() ? { r: 10 } : {});
  if ($("#layer").innerHTML) closeSheet();
  re();
};

// ── 코스 ──
const COL = { n: 0, err: 0 };
const dseg = (c) => {
  const kx = 111.32 * Math.cos(HERE[0] * Math.PI / 180), ky = 110.54, P = c.p;
  let m = 1e9;
  for (let i = 0; i < P.length; i++) {
    const A2 = [(P[i][1] - HERE[1]) * kx, (P[i][0] - HERE[0]) * ky], q = P[i + 1] || P[i], B = [(q[1] - HERE[1]) * kx, (q[0] - HERE[0]) * ky], dx = B[0] - A2[0], dy = B[1] - A2[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(A2[0] * dx + A2[1] * dy) / l)) : 0;
    m = Math.min(m, Math.hypot(A2[0] + t * dx, A2[1] + t * dy));
  }
  return m;
};
/** 내 동네에서 가까운 길까지(km). 동네를 안 골랐으면 아무 코스도 "가까운 코스"가 아니다. */
function dists() {
  for (const c of COURSES) {
    if (!c.rs) continue;
    const far = !PLC.on || Math.abs(c.a - HERE[0]) > 0.4 || Math.abs(c.g - HERE[1]) > 0.5, d = far ? 99 : dseg(c);
    c.d = d <= 10 ? +d.toFixed(1) : null;
    c.far = c.d == null ? 1 : 0;
  }
}
const cget = async (k) => {
  if (CLD[k]) return;
  const r = await fetch(UID.cx[k][0]);
  if (!r.ok) throw new Error(String(r.status));
  const L = await r.json();
  if (CLD[k]) return;
  cadd(L, k);
  CLD[k] = 1;
};
/** 코스 받기: 지역 하나, 또는 near(내 동네 10km 안에 걸치는 지역들). */
cload = async (k) => {
  if (CLD[k] || (k === "near" && !PLC.on)) return;
  const at = HERE.join(), y = 0.092, x = 0.115;
  COL.n++;
  try {
    if (k !== "near") await cget(k);
    else await Promise.all(Object.entries(UID.cx).filter(([, v]) => HERE[0] > v[2][0] - y && HERE[0] < v[2][2] + y && HERE[1] > v[2][1] - x && HERE[1] < v[2][3] + x).map(([q]) => cget(q)));
    dists();
    if (k === "near" && at === HERE.join()) CLD.near = 1;
    COL.err = 0;
  } finally { COL.n--; }
};
/** 코스가 필요한 화면을 열 때 받는다(처음에는 받지 않는다). */
const cneed = (k = near_() ? "near" : RGK[FT.reg]) => {
  if (CLD[k] || COL[k] || (k === "near" && !PLC.on)) return;
  COL[k] = 1;
  cload(k).then(() => { COL[k] = 0; if (tab === "find" || ["pinm", "mkjm", "lib1", "item"].includes(cur().n)) wre_(); }, () => {
    COL[k] = 0;
    COL.err = 1;
    toast("코스를 못 받았어요", null, ["다시", () => { cneed(k); }]);
  });
};
const cwait = (h) => (CLD[near_() ? "near" : RGK[FT.reg]] ? h : h.replace(/ 코스 0곳</, " 코스<").replace(/<b>0곳<\/b>/, "<b></b>").replace(/<div class="(ra1|wemp in)">[\s\S]*?<\/div>/, ""));
const wfind = (o) => {
  const f = o.find;
  o.find = (p = {}, ...q) => {
    if (p.t) FT.t = p.t;
    if (FT.t !== "course") return rwait(f(p, ...q));
    if (near_() && !PLC.on) FT.reg = rgn();
    cneed();
    return cwait(f(p, ...q));
  };
};
wfind(R);
REAL.wide(() => wfind(WIDE.WM));
for (const k of ["pinm", "mkjm"]) { const f = R[k]; R[k] = (...q) => { cneed("near"); return f(...q); }; }
{
  const r0 = A.regs, h0 = A.mhome, f0 = A.cfor, r1 = rcrs;
  A.regs = (r) => (r === "내 주변" && !PLC.on ? A.place() : (PLC.pick = r !== "내 주변", r0(r)));
  A.mhome = () => (PLC.on ? h0() : A.place());
  A.cfor = (g) => { f0(g); if (!PLC.on) A.place(); };
  rcrs = (x) => { cneed("near"); return r1(x); };
}
{
  // 코스 자세히: 길 자료와 사진의 출처는 단추 안에.
  const r0 = R.crs;
  R.crs = (p) => (COURSES[p.i] ? r0(p).replace(/<p class="mut b" style="margin-top:4px">[\s\S]*?<\/p>/, (s) => `<div class="row sb">${s}<button class="ib" aria-label="출처" style="color:var(--mut)" ${a("csrc", p.i)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.800v.01"/></svg></button></div>`) : top_(""));
  A.csrc = async (i) => {
    const c = COURSES[i], q = c.ph ? await fetch(UID.credits).then((r) => r.json()).then((j) => j[c.i], () => null) : null, li = (n, t, u) => `<a class="li" style="min-height:56px" href="${esc(u)}" target="_blank" rel="noopener"><b style="width:56px">${n}</b><span class="f1 s14 mut">${esc(t)}</span>${ic("right", 18)}</a>`;
    sheet(`<div class="p"><h2 class="h2">출처</h2>${c.r === "p" ? li("길", "공공데이터포털 개방 자료", "/licenses/") : li("길", "© OpenStreetMap contributors, ODbL", "https://www.openstreetmap.org/copyright")}${q ? li("사진", [q[0], q[1]].filter(Boolean).join(", "), q[2]) : ""}</div>`);
  };
}

// ── 약관 같은 사이트 쪽 ──
PAGE = (n) => { const u = { 이용약관: "/terms/", "개인정보 처리방침": "/privacy/", "위치기반서비스 약관": "/terms/location/", "오픈소스 라이선스": "/licenses/" }[n]; if (u) location.href = u; };

Object.assign(REAL, { races: rload, courses: cneed, weather: wload, place: () => PLC, map: mbox });
}
