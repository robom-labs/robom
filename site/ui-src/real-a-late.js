// 대회 · 코스 · 지도(진짜 자료). 나중 묶음에서 화면 원본(train · explore · meet …) 뒤에 이어 붙어 그 안의 이름을 다시 정한다(scripts/build-ui.mjs).
{
const UID = window.__UI.data, wOn = () => !!window.WIDE?.on, wre_ = REAL.repaint;
rgn = REAL.rgn;
/** 날짜나 시각이 바뀔 때(old = 바뀌기 전 날짜). */
REAL.tick = (h, old) => {
  CK.h = h;
  if (!old) return;
  CK.d = T0.getDay();
  if (TS.cd === old) TS.cd = TODAY;
  TS.ws = iso(dadd(T0, -((T0.getDay() + 6) % 7)));
};
/** 동네에 맞춰 지도와 가까운 코스를 다시 잡는다. */
REAL.placed = (first) => {
  const p = PLC.on;
  if (p && NJ.at == null) NJ.at = PLC.mid.slice(); // 정모 자리는 모두에게 보이니 내 위치가 아니라 동네 가운데에서
  projs();
  RP.x = MP.x = null;
  CLD.near = 0;
  dists();
  if (first) { if (!p) FT.reg = rgn(); return; }
  if (p && FT.reg !== "내 주변" && !PLC.pick) FT.reg = "내 주변", FT.sel = null;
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
  // 지도마다 제 이름: 한 화면에 여럿이면 뒤에 그린 것의 자리로 앞 지도가 깔렸다(새 정모 지도에 다른 정모의 동네가 나옴)
  PJ[(p.id = [k, ...p.at, p.z, W0, h].join("_"))] = p;
  return `<span style="position:absolute;left:50%;top:50%;width:${W0}px;height:${h}px;transform:translate(-50%,-50%);display:block"><img src="${mimg(k)}" width="${W0}" height="${h}" alt="네이버 지도" style="max-width:none;display:block">${inner(pxy(P, k), p)}</span>`;
};
const mline = (Q, wd) => { const d = "M" + Q.map((q) => q.join(" ")).join("L"), s = (c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; return `${s("#fff", wd * 1.8)}${s("#ff3d26", wd)}<circle cx="${Q[0][0]}" cy="${Q[0][1]}" r="${wd * 1.1}" fill="#fff" stroke="#ff3d26" stroke-width="${wd * 0.7}"/>`; };
/** 휴대폰: 우리 캔버스 지도(그 밑에 네이버). 넓은 틀은 아래 그대로. */
const mp8 = () => window.MP8 && MP8.on();
cmap = (c, w, h, z, wd = 6) => {
  if (mp8()) return MP8.c(c, w, h, wd);
  if (w >= 300) return mbox("crs", c.p, w, h, (Q, p) => `<svg width="${p.w}" height="${p.h}" style="position:absolute;left:0;top:0">${mline(Q, wd)}</svg>`, 16);
  // 작은 칸: 지도 없이 길 모양만.
  const b = bbox(c.p), k = Math.min((w - 40) / Math.max(1e-6, (b[3] - b[1]) / 360), (h - 40) / Math.max(1e-6, (mer(b[2]) - mer(b[0])) / (2 * Math.PI))), Q = rdp(c.p.map((q) => [+(w / 2 + (q[1] - (b[1] + b[3]) / 2) / 360 * k).toFixed(1), +(h / 2 - (mer(q[0]) - (mer(b[0]) + mer(b[2])) / 2) / (2 * Math.PI) * k).toFixed(1)]), 0.8);
  return `<span class="ral"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${mline(Q, wd * 0.8)}</svg></span>`;
};
jz = (p) => { const f = (z) => PJ[z] && ((q) => q[0] > 60 && q[0] < 940 && q[1] > 60 && q[1] < 1240)(pxy([p], z)[0]); return f(14) ? 14 : f("pin") ? "pin" : (pj("pin", p, 14), "pin"); };
jmap = (p, w, h, z) => mp8() ? MP8.j(p, w, h, z) : mbox("jm", [p], w, h, (Q) => `<span style="position:absolute;left:${Q[0][0] - 22}px;top:${Q[0][1] - 55 + h * 0.1}px">${pinS()}</span>`, 14);

// ── 네이버 지도 끼우기: "네이버 지도" 그림 자리를 찾아 같은 자리 · 같은 배율의 지도를 깐다(움직임은 화면이 한다) ──
const NMS = new Map(), NMX = { bad: 0 };
function nmap(maps, im, P) {
  const box = im.closest("[id]")?.id || "", keys = (n) => `${box}/${P.w}x${P.h}/${n}`;
  // 다른 그림이 쓰고 있는 지도는 빼앗지 않는다
  let n_ = 0;
  while ((({ im: o } = {}) => o && o !== im && o.isConnected)(NMS.get(keys(n_)))) n_++;
  const key = keys(n_);
  let m = NMS.get(key);
  if (!m) {
    const el = document.createElement("div");
    el.className = "ranm";
    el.style.cssText = `width:${P.w}px;height:${P.h}px`;
    NMS.set(key, (m = { el, n: 0 }));
  }
  m.im = im;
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
/**
 * 내 대회(담은 것 · 알림 켠 것 · 직접 적은 것)는 날짜와 거리까지 저장한다(S.rcs, 저장할 때마다 지금 것으로).
 * 대회 목록은 화면이 뜬 뒤에 온다. 그 사이나 끝내 못 받은 때에도 훈련이 대회 주를 보통 주로 다시 나누지 않게, 이것으로 먼저 채운다.
 */
const RCF = ["id", "n", "s", "c", "v", "k", "d", "t", "o", "e", "oh", "eh", "f", "url", "off", "tt", "at", "px", "own"];
const rmine = (x) => S.races.includes(x.n) || (S.rn || []).includes(x.n);
RACES.splice(0, 1e9, ...(Array.isArray(S.rcs) ? S.rcs : []).filter((x) => x && typeof x.n === "string" && /^\d{4}-\d\d-\d\d$/.test(x.d) && Array.isArray(x.k) && rmine(x)).map((x) => ({ ...x, s: x.s || "", c: x.c || "", v: x.v || "", t: x.t || "", f: x.f || {} })));
/** 사이트의 대회 id 가운데 이미 읽은 것. 여기 없는 것만 「옛 화면에서 새로 담은 것」으로 더한다(뺀 대회가 다시 살아나지 않게). */
let RSN = Array.isArray(S.rsn) ? S.rsn : [];
for (const [k, get] of [["rcs", () => RACES.filter(rmine).map((x) => Object.fromEntries(RCF.filter((f) => x[f] != null).map((f) => [f, x[f]])))], ["rsn", () => RSN.slice()]]) Object.defineProperty(S, k, { enumerable: true, configurable: true, get, set() { /* 늘 위에서 셈한다 */ } });
/** 이름만 있고 날짜를 모르는 내 대회가 있나(날짜를 함께 적기 전의 저장). */
const rlost = () => RCS.s !== "ok" && S.races.some((n) => !RACES.some((x) => x.n === n));
let RLP = null;
/** 답이 없으면 8초 뒤에 못 받은 것으로 보이고(「다시」), 늦게라도 오면 그 목록이 열린다. */
function rload() {
  RCS.s = "wait";
  const t = setTimeout(() => { if (RCS.s === "wait") { RCS.s = "err"; rshow(); } }, 8000);
  return (RLP ??= rget().finally(() => { RLP = null; })).finally(() => clearTimeout(t));
}
const rshow = (all) => {
  if (all || ["find", "race", "rmap", "myrace", "train"].includes(cur().n) || tab === "find") wre_();
  RB.racesIn?.();
};
async function rget() {
  const was = JSON.stringify(S.rcs), lost = rlost();
  try {
    const r = await fetch(UID.races);
    if (!r.ok) throw new Error(String(r.status));
    const L = (await r.json()).map((x) => ({ id: x.i, n: REAL.qt(x.n), s: x.s, c: x.c, v: x.v || "", k: x.k, d: x.d, t: x.t || "", o: x.o, e: x.e, oh: x.oh, eh: x.eh, f: x.f || {}, url: x.u, u: x.u, off: x.w, tt: x.tt, at: x.p, px: x.px, h: x.h, m: x.m, ...(x.nd ? { nd: x.nd, pd: x.pd } : {}) }));
    if (!L.length) throw new Error("empty");
    // 이미 있던 것(내 대회)은 제자리에서 새것으로: 열어 둔 대회 화면은 번호로 찾는다. 직접 적은 것은 목록에 없으니 그대로.
    let moved = 0;
    const sg = S.races.join("|"), head = RACES.map((x) => {
      const y = x.own ? null : L.find((z) => z.id === x.id) || L.find((z) => z.n === x.n);
      if (y && y.n !== x.n) { // 대회 이름이 바뀜: 담은 것과 고른 거리가 따라간다
        for (const q of [S.races, S.rn || []]) if (q.includes(x.n)) q.splice(q.indexOf(x.n), 1, y.n);
        if (S.rk8?.[x.n]) { S.rk8[y.n] = S.rk8[x.n]; delete S.rk8[x.n]; }
      }
      if (y && S.races.includes(y.n) && (y.d !== x.d || y.k.join() !== x.k.join())) moved = 1;
      return x.own ? x : y;
    }).filter(Boolean);
    RACES.splice(0, 1e9, ...new Set([...head, ...L]));
    RCS.s = "ok";
    if (sg !== S.races.join("|")) for (const p of S.p9?.L || []) if (p.rsg === sg) p.rsg = S.races.join("|");
    const ids = RB.raceAlerts.read(), had = new Set([...S.races, ...(S.rn || [])]);
    S.races = S.races.filter((n) => RACES.some((x) => x.n === n));
    for (const x of RACES) if (x.id && ids.includes(x.id) && !RSN.includes(x.id) && !had.has(x.n)) S.races.push(x.n);
    RSN = ids;
    // 대회 날이나 종목이 바뀌었으면 새 날짜로 다시 나눈다.
    const pr = moved && T9.on9();
    if (pr && pr.lv && !pr.df) { PG5.blk(pr, T9.wkN(pr)); T9.fill9(pr); }
    save();
  } catch { RCS.s = "err"; }
  if (["find", "race", "rmap", "myrace"].includes(cur().n) || tab === "find" || lost || was !== JSON.stringify(S.rcs)) rshow(1);
  else RB.racesIn?.();
}
RB.raceState = () => RCS.s;
{
  // 날짜를 모르는 내 대회가 있으면 목록이 올 때까지 훈련을 열지 않는다: 열면 대회 주가 보통 주로 다시 나뉜다. 한 번 받으면 날짜가 저장되어 다시는 안 온다.
  const f = R.train, g = window.T9_wk;
  R.train = (...q) => (rlost() ? `<div class="ra1 ra2">${RCS.s === "err" ? net0(a("ragain")) : '<b class="mut" role="status">불러오는 중</b>'}</div>` : f(...q));
  if (g) window.T9_wk = (...q) => (rlost() ? undefined : g(...q));
}
A.ragain = () => {
  REAL.slow0("race");
  REAL.kick();
  if (!M9.bs) M9.load().then(() => { if (tab === "find") re(); }, () => {}); // 폰의 목록은 바탕 지도가 있어야 거리를 셈한다
  if (RCS.s !== "ok") rload();
  re();
};
/** 담은 대회와 알림은 사이트와 같은 자리(대회 id)에도 적는다. 목록이 아직이면 모르는 id 는 그대로 둔다. */
const rkeep = () => {
  const L = RACES.filter((x) => x.id && rmine(x)).map((x) => x.id);
  if (RCS.s !== "ok") L.unshift(...RB.raceAlerts.read().filter((i) => !RACES.some((x) => x.id === i)));
  RB.raceAlerts.write(L);
  RSN = [...new Set([...RSN, ...L])];
  save();
};
for (const k of ["rfav", "apply"]) { const f = A[k]; A[k] = (...q) => { f(...q); rkeep(); }; }
{
  // 직접 적는 대회: 이름은 다시 열어도 남으므로 태그가 될 글자를 빼고, 목록이 아직 비었으면 본뜰 줄을 잠깐 둔다.
  const f = A.r7s;
  A.r7s = (...q) => {
    const e = $("#r7n"), t = RACES.length ? null : { id: "", n: "", s: "", c: "", v: "", k: [], d: "", t: "", o: null, e: null, f: {}, url: "", off: "", at: null };
    if (e) e.value = REAL.safe(e.value);
    if (t) RACES.push(t);
    try { return f(...q); } finally { if (t) RACES.splice(RACES.indexOf(t), 1); save(); }
  };
}

/** 접수 상태(사이트와 같은 규칙: 시작일만 알고 마감일을 모르면 단정하지 않는다). */
rst = (x) => {
  const e = x.e ? diff(x.e) : null, o = x.o ? diff(x.o) : null;
  if (x.d && diff(x.d) < 0) return ["end", "끝난 대회"];
  // 그날 안에서도 본다: 16시에 끝난 접수가 밤까지 「오늘 마감」으로 남지 않게.
  const n = new Date(), hm = `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
  if (e != null && (e < 0 || (e === 0 && x.eh && hm > x.eh))) return ["end", "접수 끝"];
  if (o === 0 && x.oh && hm < x.oh) return ["soon", `오늘 ${x.oh} 접수`];
  if (o != null && o > 0) return ["soon", `${o}일 뒤 접수`];
  if (e != null) return ["open", e === 0 ? "오늘 마감" : document.querySelector("#app.wide") ? `마감 ${e}일 전` : e === 1 ? "내일 마감" : `${e}일 뒤 마감`];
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
  const e = RCS.s === "err" ? net0(a("ragain")) : "";
  return h.replace(/(id="rl"[^>]*>)[\s\S]*?(?=<\/div><\/aside>|<\/div>$)/, (_, p) => p + e).replace(/<b>\d+개<\/b>/, "<b></b>").replace(/접수 중만 \d+/, "접수 중만");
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

// 「대회 코스」를 누르면 늘 목록부터다(r218.js both). 나중 묶음이 오기 전에 눌렀거나 주소로 곧바로 연 때(#race, #course)는 그 단추의 새 동작이 안 돌아 지도로 열린다: 처음 값을 목록으로 둔다.
if (window.MX9 && !$("#app.wide")) for (const k of ["race", "course"]) Object.assign(MX9.Q[k], { s: 1, l218: 1 });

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
/** 대회를 보는 동안 코스를 조용히 먼저 받아 둔다(565): 코스를 누르면 자료가 온 뒤 화면을 한 번 더 그리느라 끊겼다. */
let cpt = 0;
const cpre = () => {
  clearTimeout(cpt);
  cpt = setTimeout(() => {
    const k = near_() ? "near" : RGK[FT.reg], on = () => (tab === "find" && FT.t === "course") || ["pinm", "mkjm", "lib1", "item"].includes(cur().n);
    if (tab !== "find" || !k || CLD[k] || COL[k] || (k === "near" && !PLC.on) || (navigator.connection && navigator.connection.saveData)) return;
    COL[k] = 1;
    cload(k).then(() => { COL[k] = 0; if (on()) wre_(); }, () => { COL[k] = 0; if (on()) cneed(k); });
  }, 700);
};
const cwait = (h) => (CLD[near_() ? "near" : RGK[FT.reg]] ? h : h.replace(/ 코스 0곳</, " 코스<").replace(/<b>0곳<\/b>/, "<b></b>").replace(/<div class="(ra1|wemp in)">[\s\S]*?<\/div>/, ""));
const wfind = (o) => {
  const f = o.find;
  o.find = (p = {}, ...q) => {
    if (p.t) FT.t = p.t;
    if (FT.t !== "course") { cpre(); return rwait(f(p, ...q)); }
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
  A.mhome = () => REAL.findFor(h0);
  A.mhome2 = ((f) => () => REAL.findFor(f))(A.mhome2);
  // 대회장에서 보는 중이어도 내 자리로(위치 단추는 모두 같은 일)
  A.mxme = ((f) => (...z) => REAL.findFor(() => {
    PLC.go = Date.now() + 1500;
    if (cur().p?.at == null) f(...z);
    // 내가 선 건물이 보일 만큼 가까이. 대회 지도는 가까운 대회가 보이는 원래 배율 그대로
    const X = window.MX9, p = !X?.isR() && X?.me();
    if (p) X.fly({ x: p.x, y: p.y, z: Math.max(X.M.z, 16) });
  }))(A.mxme);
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

/** 주소 #gym: 훈련 안의 헬스 탭. only = 지금 헬스 탭인지 묻기만. */
REAL.str = (only) => { if (!only && REAL.gym) { REAL.gym = 0; if (tab === "train") TS.t = "str"; } return TS.t === "str"; };
/** 지도 그림이 생길 때마다 진짜 지도를 깐다. */
REAL.scan = () => { new MutationObserver(nmScan).observe($("#app"), { childList: true, subtree: true }); nmScan(); };
Object.assign(REAL, { races: rload, courses: cneed, projs, map: mbox });
}
