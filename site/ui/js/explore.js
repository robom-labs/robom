const FT = { t: "race", f: "all", op: 1, rg: 1, q: "", c: "r", r: 5, sel: null, reg: "내 주변", k: "all", L: 0, fs: [] };
const RGK = { 서울: "seoul", 경기: "gyeonggi", 인천: "incheon", 강원: "gangwon", 대전: "daejeon", 세종: "sejong", 충북: "chungbuk", 충남: "chungnam", 부산: "busan", 대구: "daegu", 울산: "ulsan", 경북: "gyeongbuk", 경남: "gyeongnam", 광주: "gwangju", 전북: "jeonbuk", 전남: "jeonnam", 제주: "jeju" }, RGN = { 서울: "서울 한강", 경기: "수원, 용인", 인천: "인천, 송도", 강원: "춘천", 대전: "갑천, 유성", 세종: "호수공원", 충북: "청주", 충남: "천안, 아산", 부산: "해운대, 수영", 대구: "수성못, 금호강", 울산: "태화강", 경북: "경주", 경남: "창원", 광주: "영산강", 전북: "전주", 전남: "여수", 제주: "제주시" };
const PJ = { 14: { x: [(1303.908 + 94.193) / 0.12, -94.193 - 126.85 * (1303.908 + 94.193) / 0.12], k: null }, 12: { x: [(645.636 - 296.11) / 0.12, 296.11 - 126.85 * (645.636 - 296.11) / 0.12] } };
const mer = (l) => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360));
{
  const A2 = mer(37.6), B = mer(37.5);
  for (const [z, y1, y2] of [[14, 61.947, 1531.488], [12, 488.29, 855.675]]) {
    const k = (y2 - y1) / (B - A2);
    PJ[z].y = [k, y1 - A2 * k];
  }
}
let pxy = (p, z) => p.map((q) => [+(q[1] * PJ[z].x[0] + PJ[z].x[1]).toFixed(1), +(mer(q[0]) * PJ[z].y[0] + PJ[z].y[1]).toFixed(1)]), HERE = [37.5663, 126.978];
const cadd = (L, r) => {
  for (const o of L) {
    let x = COURSES.find((c) => c.i === o.i);
    if (!x) {
      x = { ...o };
      if (o.im) x.ph = o.im;
      COURSES.push(x);
    }
    if (r) {
      (x.rs = x.rs || {})[r] = 1;
      if (x.d == null) x.far = 1;
    } else {
      x.d = o.d;
      x.far = 0;
    }
    Object.assign(x, { wc: o.wc, wt: o.wt, lt: o.lt, l: o.l });
  }
};
const CLD = {};
const cload = async (k) => {
  if (CLD[k]) return;
  const j = await fetch(`data/cx_${k}.json`).then((r) => r.json());
  if (k === "near") cadd(j);
  else {
    const [a2, g] = j.c;
    PJ[k] = { x: [j.kx, 500 - g * j.kx], y: [j.ky, 650 - mer(a2) * j.ky] };
    cadd(j.L, k);
  }
  CLD[k] = 1;
};
const CG = (k) => /강변|해변|호수|하천/.test(k) ? "w" : k === "공원" ? "p" : /운동장|실내/.test(k) ? "t" : "m";
const trn = (c) => {
  if (c.tn != null) return c.tn;
  const p = c.p;
  let n = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const f = (u, v) => Math.atan2((v[0] - u[0]) * 111.2, (v[1] - u[1]) * 88.3);
    let d = Math.abs(f(p[i - 1], p[i]) - f(p[i], p[i + 1])) * 57.3;
    if (d > 180) d = 360 - d;
    if (d > 48) n++;
  }
  return c.tn = n / Math.max(0.5, c.km);
};
const CP = { all: () => 1, e: (x) => /[wp]/.test(CG(x.k)) && x.km >= 1, l: (x) => CG(x.k) !== "t" && (x.km >= 5 || x.l && x.km >= 2.5), t: (x) => /[wp]/.test(CG(x.k)) && x.km >= 2 && trn(x) <= 5, f: (x) => CG(x.k) === "t" || CG(x.k) !== "m" && x.l && x.km <= 1.6 && trn(x) <= 7, h: (x) => CG(x.k) === "m" };
const CPN = [["all", "전체"], ["e", "편하게"], ["l", "오래"], ["t", "꾸준히 빠르게"], ["f", "짧고 빠르게"], ["h", "언덕"]];
const FS = { 길: { river: ["강, 하천", (x) => /강변|하천/.test(x.k)], lake: ["호수", (x) => x.k === "호수"], sea: ["바다", (x) => x.k === "해변"], park: ["공원", (x) => x.k === "공원"], wood: ["숲길, 둘레길", (x) => /숲길|둘레길/.test(x.k)], hill: ["언덕, 성곽길", (x) => /언덕|성곽길/.test(x.k)], track: ["트랙", (x) => CG(x.k) === "t"] }, 거리: { d1: ["2km 아래", (x) => x.km < 2], d2: ["2~4km", (x) => x.km >= 2 && x.km < 4], d3: ["4~7km", (x) => x.km >= 4 && x.km < 7], d4: ["7~10km", (x) => x.km >= 7 && x.km < 10], d5: ["10km 넘게", (x) => x.km >= 10] }, 조건: { o: ["한 바퀴", (x) => x.l], st: ["곧은 길", (x) => trn(x) <= 3], wc: ["화장실", (x) => x.wc], wt: ["물 마실 곳", (x) => x.wt], lt: ["밤에 불 켜짐", (x) => x.lt] } };
const cfs = (x) => (CP[FT.k] || CP.all)(x) && Object.entries(FS).every(([g, o]) => {
  const on = (FT.fs || []).filter((k) => o[k]);
  return !on.length || (g === "조건" ? on.every((k) => o[k][1](x)) : on.some((k) => o[k][1](x)));
});
let mimg = (z) => `img/${typeof z === "number" ? "map" + z : "r_" + z}.webp`, ckey = (c) => c.far ? Object.keys(c.rs)[0] : c.d <= 3.2 ? 14 : 12;
let cmap = (c, w, h, z = ckey(c), wd = 6) => {
  let P = pxy(c.p, z);
  const ou = P.some((q) => q[0] < 4 || q[0] > 996 || q[1] < 4 || q[1] > 1296);
  if (ou && z === 14) {
    z = 12;
    P = pxy(c.p, 12);
  }
  const X = P.map((q) => q[0]), Y = P.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.max(w / 1e3, Math.min(z === 14 ? 1.7 : 2.1, (w - 44) / (x1 - x0 + 1), (h - 44) / (y1 - y0 + 1))), cx = Math.min(1e3 - w / 2 / k, Math.max(w / 2 / k, (x0 + x1) / 2)), cy = Math.min(1300 - h / 2 / k, Math.max(h / 2 / k, (y0 + y1) / 2)), d = "M" + P.map((q) => q.join(" ")).join("L");
  return `<span style="position:absolute;left:50%;top:50%;width:0;height:0"><span style="position:absolute;display:block;width:1000px;height:1300px;transform-origin:0 0;transform:scale(${k.toFixed(3)}) translate(${-cx.toFixed(1)}px,${-cy.toFixed(1)}px)"><img src="${mimg(z)}" width="1000" height="1300" alt="" loading="lazy" style="max-width:none;display:block"><svg width="1000" height="1300" style="position:absolute;left:0;top:0"><path d="${d}" fill="none" stroke="#fff" stroke-width="${(wd * 1.8 / k).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff3d26" stroke-width="${(wd / k).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X[0]}" cy="${Y[0]}" r="${(wd * 1.1 / k).toFixed(1)}" fill="#fff" stroke="#ff3d26" stroke-width="${(wd * 0.7 / k).toFixed(1)}"/></svg></span></span>`;
};
R.find = (p) => {
  if (p.t) {
    FT.t = p.t;
    delete p.t;
  }
  return FT.t === "race" ? races() : course();
};
const fseg = () => `<div class="seg">${[["race", "대회"], ["course", "코스"], ["mine", "내 대회"]].map(([k, n]) => `<button class="${FT.t === k || k === "mine" && FT.m ? "on" : ""}" ${a("ft", k)}>${n}</button>`).join("")}</div>`;
A.ft = (k) => {
  FT.m = 0;
  if (k === "mine") return go("myrace");
  FT.t = k;
  FT.sel = null;
  cur().y = 0;
  paint("up");
};
let rst = (x) => {
  const e = x.e ? diff(x.e) : null, o = x.o ? diff(x.o) : null;
  return o != null && o > 0 ? ["soon", `${o}일 뒤 접수`] : e != null && e < 0 ? ["end", "접수 끝"] : e != null ? ["open", e === 0 ? "오늘 마감" : `마감 ${e}일 전`] : o != null ? ["open", "접수 중"] : ["tbd", "접수 전"];
};
let kch = (x) => x.k.length > 1 && x.k.every((k) => /^트레일 ?\d/.test(k)) ? ["트레일 " + x.k.map((k) => k.replace(/[^\d.]/g, "")).join(", ") + "km"] : x.k.map((k) => k.replace(/^10K$/i, "10km").replace(/^5K$/i, "5km").replace(/K$/, "km").replace(/^풀$/, "풀코스")).slice(0, 4);
COURSES.forEach((x) => {
  x.n = x.n.replace(/ ?\(.*\)/, "").replace(/·/g, ", ").replace(/ 구간$/, "").replace(/^한강 (강북|강남) /, "한강 ");
});
RACES.forEach((x) => {
  x.n = x.n.replace(/·/g, " ");
  x.v = (x.v || "").replace(/·/g, ", ");
});
let RL = () => RACES.filter((x) => x.d >= TODAY).sort((p, q) => p.d < q.d ? -1 : 1);
function rcard(x) {
  const i = RACES.indexOf(x), [k, s] = rst(x), d = pd(x.d), op = k === "open", my = S.races.includes(x.n), u = op && x.e && diff(x.e) <= 7;
  return `<div class="card" style="border-radius:var(--r);background:${op ? "var(--up)" : "var(--sf)"};${op ? `box-shadow:0 0 0 1.5px var(--line),0 8px 22px rgba(17,20,26,.07)` : ""};display:flex;overflow:hidden;position:relative"><button class="row f1" style="gap:14px;padding:14px 0 14px 14px;align-items:stretch" ${a("go", "race", JSON.stringify({ i }))}><span class="col" style="width:58px;align-items:center;justify-content:center;border-radius:min(16px,var(--r));flex:none;${op ? "background:var(--go);color:var(--ongo)" : "background:var(--bg)"}"><span class="n" style="font-size:34px">${d.getDate()}</span><b class="s13">${WD[d.getDay()]}</b></span><span class="f1"><b class="s13" style="color:${op ? u ? "var(--act)" : "var(--ok)" : "var(--mut)"}">${op && s !== "접수 중" ? "접수 중, " : ""}${s}</b><b style="display:block;margin:3px 0 4px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${x.n}</b><span class="s14 mut el" style="display:block">${x.s} ${x.c}${((q) => q < 60 ? `, 여기서 ${Math.max(1, Math.round(q))}km` : "")(rkm(x))}</span><span class="s14 b el" style="display:block;margin-top:4px">${kch(x).join(", ")}</span></span></button><button class="ib" style="margin:4px;${my ? "color:var(--act)" : "color:var(--mut)"}" aria-label="내 대회에 담기" aria-pressed="${my}" ${a("rfav", i)}>${ic("heart", 22, my)}</button></div>`;
}
const kk = (x) => x.k.filter((k) => !/트레일/.test(k)), RKF = { all: () => 1, "5": (x) => kk(x).some((k) => /^5(\.0)?K/i.test(k)), "10": (x) => kk(x).some((k) => /^10K/i.test(k)), half: (x) => kk(x).some((k) => /하프|half|^21/i.test(k)), long: (x) => kk(x).some((k) => /^(25|30|31|32|35)K/i.test(k)), full: (x) => kk(x).some((k) => /풀|full|^42/i.test(k)), trail: (x) => x.k.some((k) => /트레일/.test(k)) }, RKN = [["all", "모든 거리"], ["5", "5km"], ["10", "10km"], ["half", "하프"], ["long", "32km"], ["full", "풀코스"], ["trail", "트레일"]];
function races() {
  const all = RL(), q = FT.q.trim(), f = RKF[FT.f], L = all.filter(f).filter((x) => !FT.op || rst(x)[0] === "open").filter((x) => !q || (x.n + x.s + x.c).includes(q)), g = rgn(), on = FT.rg && !q, Q = on ? L.filter((x) => rsd(x) === g) : L, far = on ? L.filter((x) => rsd(x) !== g).map((x) => [rgd(x, g), x]).filter((z) => z[0] < 170).sort((p, r) => p[0] - r[0]).slice(0, 8).map((z) => z[1]).sort((p, r) => p.d < r.d ? -1 : 1) : [], no = all.filter(f).filter((x) => rst(x)[0] === "open" && (!on || rsd(x) === g)).length;
  let m = "", h = "";
  Q.forEach((x) => {
    const z = x.d.slice(0, 7);
    if (z !== m) {
      m = z;
      h += `<h2 class="d d24" style="margin:${h ? 26 : 6}px 0 12px">${+z.slice(5)}월</h2>`;
    }
    h += `<div style="margin-bottom:12px">${rcard(x)}</div>`;
  });
  if (on) {
    if (!Q.length) {
      const N = FT.op ? all.filter(f).filter((x) => rsd(x) === g) : [], n = N.length, al = (...z) => N.every((x) => z.includes(rst(x)[0]));
      h = `<p class="b" style="padding:14px 0 0;font-size:18px">${n ? `지금 ${g}에서 접수 중인 대회는 없어요` : `${g}에는 이 거리 대회가 아직 없어요`}</p>${n ? `<button class="btn gh" style="margin-top:12px" ${a("rt", "op")}>${al("soon", "tbd") ? "접수 전 대회" : al("end") ? "접수 끝난 대회" : "다른 대회"} ${n}개 보기</button>` : ""}`;
    }
    ;
    if (far.length) h += `<h2 class="d d24" style="margin:30px 0 12px">${g}에서 가까운 곳</h2>` + far.map((x, i) => `${i && far[i - 1].d.slice(0, 7) === x.d.slice(0, 7) ? "" : `<b style="display:block;margin:${i ? 20 : 0}px 0 10px">${+x.d.slice(5, 7)}월</b>`}<div style="margin-bottom:12px">${rcard(x)}</div>`).join("");
    h += `<button class="btn gh" style="margin-top:14px" ${a("rga")}>전국 대회 모두 보기</button>`;
  }
  return `<div class="hero"><div style="height:8px"></div>${fseg()}<div class="p row" style="margin-top:14px;gap:8px"><button class="ib" aria-label="내 주변 대회 지도" style="order:2;width:auto;padding:0 14px;height:48px;gap:6px;display:flex;align-items:center;border-radius:24px;background:var(--btn);color:var(--onbtn)" ${a("rmgo")}>${ic("map", 20)}<b class="s14 nw">내 주변</b></button><div class="row f1" style="min-width:0;background:${hro() ? "var(--up)" : "var(--sf)"};border-radius:min(24px,var(--r));height:48px;padding:0 14px;color:var(--ink)">${ic("search", 20)}<input id="rq" aria-label="대회 찾기" class="f1" style="height:48px" placeholder="대회 이름, 지역" value="${esc(FT.q)}"></div></div><div style="height:12px"></div><div class="p row" style="gap:8px;margin-bottom:8px"><div class="rgs"><button class="${FT.rg ? "on" : ""}" aria-pressed="${!!FT.rg}" ${a("rgm")}>${ic("pin", 18)}${rgn()}</button><button class="${FT.rg ? "on" : ""} rgd" aria-label="지역 바꾸기" ${a("rgo")}>${ic("down", 18)}</button><button class="${FT.rg ? "" : "on"}" aria-pressed="${!FT.rg}" ${a("rga")}>전국</button></div><button class="chip ${FT.op ? "on" : ""}" style="flex:1;justify-content:center;height:46px;padding:0 8px" aria-pressed="${!!FT.op}" ${a("rt", "op")}>${FT.op ? ic("check", 17) : ""}접수 중만 ${no}</button></div>${chips(RKN, FT.f, "rf")}</div><div class="p" id="rl">${h || '<p class="mut b" style="padding:40px 0;text-align:center">맞는 대회가 없어요</p>'}</div>`;
}
let rgn = () => S.rgn || "서울", rsd = (x) => x.s === "전남광주" ? /[시군]$/.test(x.c || "") && !/광주/.test(x.c) ? "전남" : "광주" : x.s;
const RCT = { 서울: [37.566, 126.978], 경기: [37.4, 127.1], 인천: [37.456, 126.705], 강원: [37.75, 128.3], 대전: [36.351, 127.385], 세종: [36.487, 127.282], 충북: [36.75, 127.7], 충남: [36.6, 126.9], 부산: [35.18, 129.075], 대구: [35.871, 128.601], 울산: [35.54, 129.3], 경북: [36.35, 128.8], 경남: [35.35, 128.35], 광주: [35.16, 126.852], 전북: [35.75, 127.12], 전남: [34.9, 126.99], 제주: [33.4, 126.55] };
const rgd = (x, g) => {
  const p = RCY[x.c] || RCT[rsd(x)], q = RCT[g];
  return p ? Math.hypot((p[0] - q[0]) * 111.2, (p[1] - q[1]) * 90) : 9999;
};
A.rgm = () => {
  if (FT.rg) return A.rgo();
  FT.rg = 1;
  cur().y = 0;
  re();
};
A.rga = () => {
  FT.rg = 0;
  cur().y = 0;
  re();
  view().scrollTop = 0;
};
A.rgo = () => {
  const f = RKF[FT.f], L = RL().filter(f).filter((x) => !FT.op || rst(x)[0] === "open"), n = (k) => L.filter((x) => rsd(x) === k).length;
  sheet(`<div class="p"><h2 class="h2">내 지역</h2><div class="rgg">${SDN.map((k) => `<button class="${k === rgn() ? "on" : ""}" aria-pressed="${k === rgn()}" ${a("rgs", k)}><b>${k}</b><small>${n(k) ? n(k) + "개" : "없음"}</small></button>`).join("")}</div></div>`);
};
A.rgs = (k) => {
  S.rgn = k;
  save();
  FT.rg = 1;
  closeSheet();
  cur().y = 0;
  re();
  view().scrollTop = 0;
};
A.rmgo = () => {
  Object.assign(RP, { q: "", sel: null, up: 0, op: FT.op, f: FT.f, x: null });
  go("rmap");
};
A.rt = (k) => {
  FT[k] = FT[k] ? 0 : 1;
  cur().y = 0;
  re();
};
A.rf = (k) => {
  FT.f = k;
  cur().y = 0;
  re();
};
A.rfav = (i, b) => {
  const n = RACES[i].n, j = S.races.indexOf(n);
  j < 0 ? S.races.push(n) : S.races.splice(j, 1);
  save();
  re();
  toast(j < 0 ? "내 대회에 담았어요" : "내 대회에서 뺐어요");
};
Mn.find = (v) => {
  const q = $("#rq");
  if (q) q.oninput = () => {
    FT.q = q.value;
    const h = document.createElement("div");
    h.innerHTML = races();
    $("#rl").innerHTML = $("#rl", h).innerHTML;
  };
  if (FT.t === "course") {
    mapOn();
    const c = $("#cq");
    let t;
    if (c) c.oninput = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        FT.cq = c.value;
        FT.sel = null;
        FT.up = !!c.value.trim();
        re();
        const e = $("#cq");
        e.focus();
        e.setSelectionRange(99, 99);
      }, 350);
    };
  }
};
R.race = ({ i }) => {
  const x = RACES[i], [k, s] = rst(x), d = pd(x.d), op = k === "open", D = diff(x.d), my = S.races.includes(x.n), f = x.f || {};
  return `${top_("", `<button class="ib" aria-label="내 대회에 담기" style="${my ? "color:var(--act)" : ""}" ${a("rfav", i)}>${ic("heart", 24, my)}</button>`)}<div class="p"><div class="n" style="font-size:96px;color:var(--act);margin-top:6px">D-${D}</div><h1 class="d d28" style="margin-top:8px">${x.n}</h1><div class="col" style="gap:14px;margin-top:22px"><div class="row"><span class="mut">${ic("cal")}</span><b>${md(d)} ${WD[d.getDay()]}요일${x.t ? " " + x.t : ""}</b></div><div class="row"><span class="mut">${ic("pin")}</span><b class="f1">${x.s} ${x.c}${x.v ? ", " + x.v : ""}</b></div><div class="row"><span class="mut">${ic("bell")}</span><b style="color:${op ? "var(--ok)" : "inherit"}">${op && s !== "접수 중" ? "접수 중, " : ""}${s}${x.e ? `<span class="mut" style="font-weight:500"> (${k === "soon" && x.o ? md(pd(x.o)) + "부터" : md(pd(x.e)) + "까지"})</span>` : ""}</b></div></div>${((p) => {
    if (!p) return "";
    const [X, Y] = pxy([p], 12)[0];
    return X > 20 && X < 980 && Y > 20 && Y < 1280 ? `<span style="display:block;position:relative;height:150px;border-radius:var(--r);overflow:hidden;margin-top:20px;background:var(--sf)">${jmap(p, 350, 150)}</span>` : "";
  })(RXY.some((r) => r[0].test((x.v || "") + x.n)) && rxy(x))}<div class="sec"><h2>거리</h2>${x.k.map((z) => `<div class="li" style="min-height:54px"><b class="f1">${z.replace(/K$/, "km").replace(/^풀$/, "풀코스")}</b><span class="n" style="font-size:22px">${f[z] ? f[z].toLocaleString() : ""}</span>${f[z] ? '<span class="s14 mut" style="margin-left:-8px">원</span>' : ""}</div>`).join("")}</div><button class="row" style="width:100%;margin-top:24px;background:var(--sf);border-radius:var(--r);padding:0 18px 0 6px;min-height:104px" ${a("rprog", i)}><span style="width:92px;height:100px;flex:none">${m3("run")}</span><span class="f1"><b class="s20 d">이 대회까지<br>프로그램 만들기</b></span>${ic("right")}</button></div><div style="height:90px"></div><div class="fix"><button class="btn ${op ? "go" : "gh"}" ${a("apply", op ? 1 : 0, i)}>${op ? "신청하러 가기" : (S.rn || []).includes(x.n) ? ic("check", 20) + (k === "end" ? "내년에 알려 드려요" : "접수 열리면 알려 드려요") : ic("bell", 20) + (k === "end" ? "내년에 알려 주기" : "접수 열리면 알려 주기")}</button></div>`;
};
A.apply = (o, i) => {
  if (+o) return toast("대회 신청 누리집이 열려요");
  const n = RACES[i].n, L = S.rn || (S.rn = []), j = L.indexOf(n);
  j < 0 ? L.push(n) : L.splice(j, 1);
  save();
  re();
  toast(j < 0 ? "알림을 켰어요" : "알림을 껐어요");
};
A.rprog = (i) => {
  const x = RACES[i], w = Math.max(4, Math.min(20, Math.round(diff(x.d) / 7))), k = x.k.join();
  PS.q = 0;
  PS.p = { ...PR, dist: /풀|42/.test(k) ? 42 : /하프|half/i.test(k) ? 21 : /10/.test(k) ? 10 : 5, weeks: w };
  A.pq("dist", PS.p.dist);
  PS.p.weeks = [4, 8, 12, 16, 20].reduce((a2, b) => Math.abs(b - w) < Math.abs(a2 - w) ? b : a2);
  PS.q = 0;
  go("newp", {}, { full: 1, up: 1 });
};
R.myrace = () => {
  const L = RL().filter((x) => S.races.includes(x.n));
  return `${top_("내 대회")}<div class="p">${L.length ? L.map((x, j) => `<button class="row" style="width:100%;align-items:flex-end;padding:18px 0;border-bottom:1px solid var(--line);gap:18px" ${a("go", "race", JSON.stringify({ i: RACES.indexOf(x) }))}><span class="n" style="font-size:${j ? 44 : 76}px;color:${j ? "inherit" : "var(--act)"};min-width:${j ? 84 : 140}px">D-${diff(x.d)}</span><span class="f1" style="padding-bottom:4px"><b>${x.n}</b><br><span class="s14 mut">${md(pd(x.d))}, ${x.s}</span></span></button>`).join("") : `<div style="text-align:center;padding-top:40px"><div style="height:130px">${m3("run", "", { live: 1 })}</div><h1 class="d d24">나갈 대회를 담아 보세요</h1><button class="btn" style="margin-top:20px" ${a("torace")}>대회 보기</button></div>`}</div>`;
};
const RXY = [], RCY = { 경주시: [35.856, 129.225], 금산군: [36.109, 127.488], 여수시: [34.76, 127.662], 서귀포시: [33.254, 126.56], 제주시: [33.5, 126.531], 고흥군: [34.605, 127.275], 청주시: [36.642, 127.489], 밀양시: [35.504, 128.746], 전주시: [35.824, 127.148], 금정구: [35.243, 129.092], 대덕구: [36.397, 127.435], 무주군: [36.007, 127.661], 창녕군: [35.545, 128.492], 해운대구: [35.169, 129.136], 사하구: [35.047, 128.966], 성주군: [35.919, 128.283], 포항시: [36.019, 129.344], 아산시: [36.79, 127.002], 영도구: [35.091, 129.068], 춘천시: [37.881, 127.73], 합천군: [35.567, 128.166], 영광군: [35.277, 126.512], 장수군: [35.647, 127.521], 군산시: [35.968, 126.737], 영주시: [36.806, 128.624], 김제시: [35.804, 126.881], 기장군: [35.191, 129.213], 음성군: [36.94, 127.69] }, RSD = { 세종: [36.487, 127.282], 대구: [35.871, 128.601], 제주: [33.4, 126.55], 울산: [35.54, 129.3], 전남광주: [35.146, 126.923], 서울: [37.566, 126.978] };
let rxy = (x) => {
  const q = RXY.find((r) => r[0].test((x.v || "") + x.n));
  return q ? [q[1], q[2]] : RCY[x.c] || RSD[x.s] || null;
}, rkm = (x) => {
  const p = rxy(x);
  return p ? Math.hypot((p[0] - HERE[0]) * 111.2, (p[1] - HERE[1]) * 88.3) : 9999;
};
const RP = { q: "", sel: null, up: 0, op: 0, f: "all" };
R.rmap = () => {
  const q = RP.q.trim(), all = RL().filter(RKF[RP.f] || RKF.all).filter((x) => (!RP.op || rst(x)[0] === "open") && (!q || (x.n + x.s + x.c + x.v).includes(q))).map((x) => [rkm(x), x]).sort((p, r) => p[0] - r[0]), V = {}, G = {};
  RP.fst = null;
  all.forEach(([k, x]) => {
    const p = rxy(x);
    if (!p) return;
    const [X, Y] = pxy([p], 12)[0];
    if (X < 14 || X > 986 || Y < 20 || Y > 1290) return;
    if (!RP.fst) RP.fst = [X, Y];
    const id = Math.round(X / 20) + "_" + Math.round(Y / 20);
    (V[id] = V[id] || { x: X, y: Y, L: [], m: 0 }).L.push(x);
  });
  Object.entries(V).sort((p, r) => r[1].L.length - p[1].L.length).forEach(([id, z]) => {
    const n = Object.values(G).find((g2) => Math.abs(g2.x - z.x) < 64 && Math.abs(g2.y - z.y) < 50);
    if (n) {
      n.L.push(...z.L);
      n.m = 1;
    } else G[id] = z;
  });
  const H = pxy([HERE], 12)[0], g = RP.sel && G[RP.sel], L = g ? g.L.map((x) => [rkm(x), x]).sort((p, r) => p[1].d < r[1].d ? -1 : 1) : all, upn = g || RP.up;
  return `<div style="position:absolute;inset:0;overflow:hidden;background:#e9efe6"><div id="mp" style="position:absolute;left:0;top:0;width:1000px;height:1300px;touch-action:none"><img src="${mimg(12)}" width="1000" height="1300" alt="네이버 지도" draggable="false" style="max-width:none;display:block;user-select:none"><i style="position:absolute;left:${H[0] - 9}px;top:${H[1] - 9}px;width:18px;height:18px;border-radius:9px;background:#2f5bea;border:3.500px solid #fff;box-shadow:0 0 0 8px rgba(47,91,234,.2)"></i>${Object.entries(G).map(([id, z]) => {
    const on = RP.sel === id, op = z.L.some((x) => rst(x)[0] === "open");
    return `<button style="position:absolute;left:${z.x}px;top:${z.y}px;transform:translate(-50%,-100%);padding:0 0 9px;z-index:${on ? 3 : 1}" aria-label="${z.L[0].v || z.L[0].c} 대회 ${z.L.length}개" ${a("rps", id)}><span class="row" style="gap:5px;height:40px;min-width:44px;justify-content:center;padding:0 12px;border-radius:20px;background:${on ? "#12151c" : op ? "#ff4a34" : "#5b6679"};color:#fff;box-shadow:0 4px 12px rgba(10,14,24,.35);border:2px solid #fff">${ic("flag", 16)}<span class="n" style="font-size:19px">${z.L.length}</span></span><i style="position:absolute;left:50%;bottom:3px;width:11px;height:11px;transform:translateX(-50%) rotate(45deg);background:${on ? "#12151c" : op ? "#ff4a34" : "#5b6679"};z-index:-1"></i></button>`;
  }).join("")}</div>
<div class="row" style="position:absolute;left:12px;right:12px;top:calc(var(--tp) + 6px);gap:8px"><button class="ib" aria-label="뒤로" style="width:48px;height:48px;background:var(--bg);color:var(--ink);box-shadow:var(--sh)" ${a("back")}>${ic("back", 24)}</button><div class="row f1" style="background:var(--bg);color:var(--ink);border-radius:24px;height:48px;padding:0 14px;gap:8px;box-shadow:var(--sh);min-width:0">${ic("search", 20)}<input id="rpq" class="f1" style="height:48px;min-width:0" aria-label="대회 찾기" placeholder="대회 이름, 지역" value="${esc(RP.q)}"></div></div>
<button class="ib" aria-label="내 위치로" style="position:absolute;right:16px;bottom:calc(${upn ? "52% + 14px" : "84px"} + env(safe-area-inset-bottom));width:48px;height:48px;background:var(--bg);color:var(--ink);box-shadow:var(--sh)" ${a("mhome2")}>${ic("locate")}</button>
<div style="position:absolute;left:0;right:0;bottom:0;background:var(--bg);color:var(--ink);border-radius:24px 24px 0 0;box-shadow:0 -6px 24px rgba(10,14,24,.14);padding-bottom:env(safe-area-inset-bottom);${upn ? "height:52%;display:flex;flex-direction:column" : ""}"><div class="row" style="padding:0 10px 0 20px;height:66px;gap:8px;flex:none"><button class="row f1" style="height:60px;gap:6px" aria-expanded="${!!(g || RP.up)}" ${a("rpu")}><b class="el" style="font-size:17px">${g ? g.m ? "이 근처 대회" : (g.L[0].v || g.L[0].c || "").replace(/ ?\(.*\)/, "") || "이곳" : q ? "찾은 대회" : "가까운 대회"} ${L.length}개</b><span style="display:grid;transform:rotate(${g || RP.up ? 0 : 180}deg)">${ic("down", 22)}</span></button><button class="chip ${RP.op ? "on" : ""}" style="height:44px" aria-pressed="${!!RP.op}" ${a("rpo")}>접수 중만</button></div>${upn && !g ? `<div style="flex:none;padding-bottom:6px">${chips(RKN, RP.f || "all", "rpf")}</div>` : ""}${upn ? `<div class="p" style="flex:1;overflow-y:auto;scrollbar-width:none">${L.map(([k, x]) => {
    const [t, s] = rst(x), d = pd(x.d);
    return `<button class="li" style="min-height:78px;gap:14px" ${a("go", "race", JSON.stringify({ i: RACES.indexOf(x) }))}><span style="width:52px;text-align:center"><span class="n" style="font-size:22px">${d.getMonth() + 1}.${d.getDate()}</span><b class="s13 mut" style="display:block">${WD[d.getDay()]}</b></span><span class="f1" style="min-width:0"><b class="l2">${x.n}</b><span class="s14 mut el" style="display:block;margin-top:2px">${kch(x).join(", ") || x.s}</span></span><span class="nw" style="text-align:right"><b class="s14" style="display:block;color:${t === "open" ? "var(--ok)" : "var(--mut)"}">${t === "open" ? "접수 중" : s}</b><span class="s14 mut b">${k > 9e3 ? x.s : "여기서 " + (k < 10 ? k.toFixed(1) : Math.round(k)) + "km"}</span></span></button>`;
  }).join("") || '<b class="mut" style="display:block;text-align:center;padding:30px 0">맞는 대회가 없어요</b>'}</div>` : ""}</div></div>`;
};
Mn.rmap = (v) => {
  const m = $("#mp"), w = v.clientWidth, h = v.clientHeight, H = pxy([HERE], 12)[0], set = (x, y, an) => {
    RP.x = Math.min(0, Math.max(w - 1e3, x));
    RP.y = Math.min(0, Math.max(h - 1300, y));
    m.style.transition = an ? "transform .35s" : "";
    m.style.transform = `translate(${RP.x}px,${RP.y}px)`;
  };
  RP.to = (x, y) => set(w / 2 - x, h * (RP.sel || RP.up ? 0.3 : 0.42) - y, 1);
  RP.home = () => RP.sel || RP.up ? set(w / 2 - H[0] - 70, h * 0.2 - H[1], 1) : set(w / 2 - H[0] - 70, h * 0.4 - H[1], 1);
  if (RP.x == null) RP.home();
  else set(RP.x, RP.y);
  let s = null, mv = 0;
  m.onpointerdown = (e) => {
    s = [e.clientX - RP.x, e.clientY - RP.y, e.clientX, e.clientY];
    mv = 0;
  };
  m.onpointermove = (e) => {
    if (!s) return;
    if (Math.hypot(e.clientX - s[2], e.clientY - s[3]) > 6) mv = 1;
    if (mv) set(e.clientX - s[0], e.clientY - s[1]);
  };
  m.onpointerup = m.onpointerleave = () => s = null;
  m.addEventListener("click", (e) => {
    if (mv) {
      e.stopPropagation();
      mv = 0;
    }
  }, true);
  const q = $("#rpq");
  let t;
  q.oninput = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      RP.q = q.value;
      RP.sel = null;
      RP.up = !!q.value.trim();
      re();
      RP.q.trim() && RP.fst ? RP.to(...RP.fst) : RP.home();
      const e = $("#rpq");
      e.focus();
      e.setSelectionRange(99, 99);
    }, 350);
  };
};
A.rps = (id) => {
  RP.sel = RP.sel === id ? null : id;
  re();
  if (RP.sel) {
    const b = $('#mp [data-a="rps|' + id + '"]');
    b && RP.to(parseFloat(b.style.left), parseFloat(b.style.top));
  }
};
A.rpf = (k) => {
  const x = $("#view .hs")?.scrollLeft || 0;
  RP.f = k;
  RP.sel = null;
  re();
  const h = $("#view .hs");
  if (h) h.scrollLeft = x;
};
A.rpu = () => {
  if (RP.sel) RP.sel = null, RP.up = 0;
  else RP.up = !RP.up;
  re();
  RP.home();
};
A.rpo = () => {
  RP.op = !RP.op;
  RP.sel = null;
  re();
};
A.mhome2 = () => RP.home();
let fcnt = () => (FT.fs || []).length + (FT.k !== "all" ? 1 : 0), near_ = () => FT.reg === "내 주변", cols = () => {
  const cq = (FT.cq || "").trim();
  const k = RGK[FT.reg], L = COURSES.filter((x) => near_() ? !x.far && x.d != null && (cq ? x.d <= 10 : x.d <= FT.r) : x.rs && x.rs[k]).filter(cfs).filter((x) => !cq || (x.n + x.c + x.k).includes(cq));
  return near_() ? L.sort((p, q) => p.d - q.d) : L;
}, mz = () => near_() ? FT.r === 10 ? 12 : 14 : RGK[FT.reg];
const rdp = (P, t) => {
  if (P.length < 3) return P;
  const [A2, B] = [P[0], P.at(-1)], dx = B[0] - A2[0], dy = B[1] - A2[1], l = Math.hypot(dx, dy);
  let m = 0, k = 0;
  for (let i = 1; i < P.length - 1; i++) {
    const q = P[i], d = l < 1 ? Math.hypot(q[0] - A2[0], q[1] - A2[1]) : Math.abs(dy * (q[0] - A2[0]) - dx * (q[1] - A2[1])) / l;
    if (d > m) m = d, k = i;
  }
  return m > t ? [...rdp(P.slice(0, k + 1), t).slice(0, -1), ...rdp(P.slice(k), t)] : [A2, B];
};
const soft = (P) => {
  const f = (v) => v.toFixed(1);
  if (P.length < 3) return "M" + P.map((q) => q.map(f).join(" ")).join("L");
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 1; i < P.length - 1; i++) {
    const q = P[i], n = P[i + 1], e = i === P.length - 2;
    d += `Q${f(q[0])} ${f(q[1])} ${f(e ? n[0] : (q[0] + n[0]) / 2)} ${f(e ? n[1] : (q[1] + n[1]) / 2)}`;
  }
  return d;
};
const cnear = (x, y) => {
  const z = mz();
  let b = null, bd = 24;
  for (const c of cols()) {
    const P = pxy(c.p, z);
    for (let i = 0; i < P.length; i++) {
      const A2 = P[i], B = P[i + 1] || A2, dx = B[0] - A2[0], dy = B[1] - A2[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - A2[0]) * dx + (y - A2[1]) * dy) / l)) : 0, d = Math.hypot(x - A2[0] - t * dx, y - A2[1] - t * dy);
      if (d < bd) bd = d, b = c;
    }
  }
  return b;
};
function course() {
  const z = mz(), L = cols(), s = FT.sel != null ? COURSES[FT.sel] : null, nr = near_(), H = nr ? pxy([HERE], z)[0] : [500, 650], ppk = Math.abs(pxy([[HERE[0] + 1 / 111.2, HERE[1]]], z)[0][1] - H[1]), line = (c) => {
    const d = "M" + pxy(c.p, z).map((q) => q.join(" ")).join("L");
    return `<path d="${d}" fill="none" stroke="#fff" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff3d26" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  }, far = z !== 14, LS = L.filter((c) => c !== s).map((c) => {
    const P = pxy(c.p, z), X = P.map((q) => q[0]), Y = P.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), i = COURSES.indexOf(c);
    return far && Math.max(x1 - x0, y1 - y0) < 26 ? { i, x: (x0 + x1) / 2, y: (y0 + y1) / 2 } : { i, d: soft(rdp(P, far ? 2 : 1.2)) };
  }), lw = far ? 3 : 4, allL = `<g opacity="${s ? 0.38 : far ? 0.78 : 0.8}"><g fill="none" stroke="#fff" stroke-width="${lw + 3}" stroke-linejoin="round" stroke-linecap="round">${LS.filter((q) => q.d).map((q) => `<path d="${q.d}"/>`).join("")}</g><g fill="none" stroke="#3f6fe6" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round">${LS.filter((q) => q.d).map((q) => `<path d="${q.d}" ${a("cs", q.i)}/>`).join("")}</g><g fill="#fff" stroke="#3f6fe6" stroke-width="3">${LS.filter((q) => !q.d).map((q) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4.500" ${a("cs", q.i)}/>`).join("")}</g></g>`;
  const sp = s ? pxy(s.p, z) : null;
  return `<div style="position:absolute;inset:0;overflow:hidden;background:#e9efe6"><div id="mp" style="position:absolute;left:0;top:0;width:1000px;height:1300px;touch-action:none;will-change:transform"><img src="${mimg(z)}" width="1000" height="1300" alt="네이버 지도" draggable="false" style="max-width:none;display:block;user-select:none"><svg width="1000" height="1300" style="position:absolute;inset:0">${nr ? `<circle cx="${H[0]}" cy="${H[1]}" r="${FT.r * ppk}" fill="#2f5bea" fill-opacity=".04" stroke="#2f5bea" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round"/>` : ""}${allL}${s ? line(s) + `<circle cx="${sp[0][0]}" cy="${sp[0][1]}" r="9" fill="#fff" stroke="#ff3d26" stroke-width="5"/>` : ""}${nr ? `<circle cx="${H[0]}" cy="${H[1]}" r="20" fill="#2f5bea" opacity=".2"/><circle cx="${H[0]}" cy="${H[1]}" r="9" fill="#2f5bea" stroke="#fff" stroke-width="3.500"/>` : ""}</svg></div>
<div class="hero" style="position:absolute;left:0;right:0;top:0;margin:0;padding-top:var(--tp);padding-bottom:10px;${hro() ? "" : "background:linear-gradient(var(--bg) 78%,transparent)"}">${fseg()}</div>
<div style="position:absolute;left:0;right:0;top:calc(var(--tp) + ${hro() ? 70 : 58}px)" class="ctl"><div class="row" style="padding:0 16px;gap:8px"><div class="row f1" style="background:var(--bg);color:var(--ink);border-radius:24px;height:48px;padding:0 14px;gap:8px;box-shadow:var(--sh);min-width:0">${ic("search", 20)}<input id="cq" class="f1" style="height:48px;min-width:0" aria-label="코스 찾기" placeholder="${nr ? "코스, 동네 이름" : FT.reg + " 코스 이름"}" value="${esc(FT.cq || "")}"></div><button class="ib" style="width:48px;height:48px;position:relative;box-shadow:var(--sh);background:var(--bg);color:var(--ink)" aria-label="코스 고르기" ${a("cfs")}>${ic("tune", 22)}${fcnt() ? `<span class="n" style="position:absolute;right:-2px;top:-4px;min-width:20px;height:20px;border-radius:10px;background:var(--act);color:#fff;display:grid;place-items:center;font-size:13px">${fcnt()}</span>` : ""}</button></div></div>
<button class="ib" aria-label="내 위치로" style="position:absolute;right:16px;bottom:calc(${s ? 186 : FT.up ? 356 : 142}px + env(safe-area-inset-bottom));width:48px;height:48px;background:var(--bg);color:var(--ink);box-shadow:var(--sh)" ${a("mhome")}>${ic("locate")}</button>
<div style="position:absolute;left:0;right:0;bottom:calc(70px + env(safe-area-inset-bottom))">${s ? `<div class="row" style="margin:0 12px 12px;background:var(--bg);color:var(--ink);border-radius:min(24px,var(--r));box-shadow:var(--sh);padding:10px 6px 10px 10px;gap:12px"><button class="row f1" style="gap:12px;min-width:0" ${a("go", "crs", JSON.stringify({ i: FT.sel }))}><span style="width:76px;height:76px;flex:none;border-radius:min(18px,var(--r));overflow:hidden;position:relative;background:var(--sf)">${s.ph ? `<img src="${s.ph}" alt="" style="width:100%;height:100%;object-fit:cover">` : cmap(s, 76, 76, void 0, 4)}</span><span class="f1" style="min-width:0"><b class="l2" style="font-size:17px">${s.n}</b><span class="mut b s14" style="display:block;margin-top:3px">${s.km}km, ${s.far ? s.c : s.d < 0.1 ? "바로 앞" : `여기서 ${s.d}km`}</span></span>${ic("right", 20)}</button><button class="ib" aria-label="닫기" ${a("cs", -1)}>${ic("x", 20)}</button></div>` : `<div style="background:var(--bg);color:var(--ink);border-radius:24px 24px 0 0;box-shadow:0 -6px 24px rgba(10,14,24,.12)"><button class="row" style="width:100%;height:60px;padding:0 20px;gap:10px" aria-expanded="${!!FT.up}" ${a("cup")}><span class="f1 el"><b style="font-size:17px">${nr ? `${FT.r}km 안 코스` : `${FT.reg} 코스`} ${L.length}곳</b>${fcnt() ? `<b class="s14" style="margin-left:8px;color:var(--act)">${[...FT.k !== "all" ? [CPN.find((q) => q[0] === FT.k)[1]] : [], ...(FT.fs || []).map((k) => Object.values(FS).find((o) => o[k])[k][0])].join(", ")}</b>` : ""}</span><span style="display:grid;transform:rotate(${FT.up ? 0 : 180}deg)">${ic("down", 22)}</span></button>${FT.up ? `<div class="hs" style="gap:10px;padding-bottom:12px;scroll-snap-type:x mandatory;scroll-padding-left:20px">${L.slice(0, 40).map((c) => `<button class="tile" style="width:150px;flex:none;scroll-snap-align:start;border-radius:min(20px,var(--r));overflow:hidden;position:relative;height:148px;background:#161b26;text-align:left" ${a("cs", COURSES.indexOf(c))}>${c.ph ? `<img src="${c.ph}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : cmap(c, 150, 148)}<span style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,0) 20%,rgba(8,12,20,.8) 62%,rgba(8,12,20,.92))"></span><span style="position:absolute;left:12px;right:10px;bottom:10px;color:#fff"><b class="l2">${c.n}</b><span class="s14 b">${c.km}km</span></span></button>`).join("") || '<b class="mut" style="padding:20px 0 30px">맞는 코스가 없어요</b>'}${L.length > 5 ? `<button class="col" style="width:120px;flex:none;height:148px;border-radius:min(20px,var(--r));background:var(--sf);align-items:center;justify-content:center;gap:6px" ${a("clist")}>${ic("list", 22)}<b class="s14">모두 보기</b></button>` : ""}</div>` : ""}</div>`}</div></div>`;
}
const MP = {};
[14, 12].forEach((z) => {
  const i = new Image();
  i.src = `img/map${z}.webp`;
  MP["i" + z] = i;
});
function mapOn() {
  const m = $("#mp"), v = view();
  const w = v.clientWidth, h = v.clientHeight, z = mz(), H = near_() ? pxy([HERE], z)[0] : [500, 650], set = (x, y, an) => {
    MP.x = Math.min(0, Math.max(w - 1e3, x));
    MP.y = Math.min(0, Math.max(h - 1300, y));
    m.style.transition = an ? "transform .35s cubic-bezier(.2,.8,.2,1)" : "";
    m.style.transform = `translate(${MP.x}px,${MP.y}px)`;
  };
  MP.home = () => set(w / 2 - H[0], h * 0.47 - H[1], 1);
  if (!near_()) MP.home = () => {
    const Q = cols().slice(0, 12).map((c) => pxy([[c.a, c.g]], z)[0]);
    const md2 = (k) => Q.map((q) => q[k]).sort((p, q) => p - q)[Q.length >> 1] || (k ? 650 : 500);
    set(w / 2 - md2(0), h * 0.47 - md2(1), 1);
  };
  if (FT.sel != null) {
    const P = pxy(COURSES[FT.sel].p, z), cx = (Math.min(...P.map((q) => q[0])) + Math.max(...P.map((q) => q[0]))) / 2, cy = (Math.min(...P.map((q) => q[1])) + Math.max(...P.map((q) => q[1]))) / 2;
    if (MP.x != null && MP.z === z) set(MP.x, MP.y);
    requestAnimationFrame(() => set(w / 2 - cx, h * 0.46 - cy, 1));
  } else if (MP.x == null || MP.z !== z) MP.home();
  else set(MP.x, MP.y);
  MP.z = z;
  let s = null, mv = 0;
  m.onpointerdown = (e) => {
    s = [e.clientX - MP.x, e.clientY - MP.y, e.clientX, e.clientY];
    mv = 0;
  };
  m.onpointermove = (e) => {
    if (!s) return;
    if (Math.hypot(e.clientX - s[2], e.clientY - s[3]) > 6) mv = 1;
    if (mv) set(e.clientX - s[0], e.clientY - s[1]);
  };
  m.onpointerup = m.onpointerleave = () => s = null;
  m.addEventListener("click", (e) => {
    if (mv) {
      e.stopPropagation();
      mv = 0;
      return;
    }
    if (!e.detail) return;
    e.stopPropagation();
    const b = m.getBoundingClientRect(), k = 1e3 / b.width, c = cnear((e.clientX - b.left) * k, (e.clientY - b.top) * k);
    if (c) {
      const i = COURSES.indexOf(c);
      if (i !== FT.sel) A.cs(i);
    } else if (FT.sel != null) A.cs(-1);
  }, true);
}
A.cs = (i) => {
  FT.sel = +i < 0 || FT.sel === +i ? null : +i;
  re();
};
A.cup = () => {
  FT.up = !FT.up;
  re();
};
A.rad = (r) => {
  FT.r = +r;
  FT.sel = null;
  re();
  if ($("#layer .cf2")) A.cfs();
};
A.mhome = () => {
  if (!near_()) {
    FT.reg = "내 주변";
    FT.sel = null;
    return re();
  }
  MP.home();
};
A.reg = () => sheet(`<div class="p"><h2 class="h2">어디 코스를 볼까요</h2><button class="chip ${near_() ? "on" : ""}" style="justify-content:center;height:54px;width:100%;margin-bottom:8px" ${a("regs", "내 주변")}>${ic("locate", 18)}내 주변</button><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${Object.keys(RGK).map((r) => `<button class="row tile" style="position:relative;overflow:hidden;height:64px;border-radius:min(18px,var(--r));background:var(--sf);${FT.reg === r ? "box-shadow:0 0 0 2.500px var(--ink)" : ""}" aria-pressed="${FT.reg === r}" ${a("regs", r)}><span style="position:absolute;inset:0;background:url(img/r_${RGK[r]}.webp) 50% 46%/520px;opacity:.95"></span><span style="position:absolute;inset:0;background:linear-gradient(90deg,var(--bg) 26%,transparent)"></span><span style="position:relative;padding-left:14px;text-align:left"><b style="display:block">${r}</b><span class="s13 b mut">${RGN[r]}</span></span></button>`).join("")}</div></div>`);
A.regs = async (r) => {
  closeSheet();
  FT.sel = null;
  if (r === "내 주변") {
    FT.reg = r;
    return re();
  }
  const lt = setTimeout(() => toast("코스를 불러와요"), 700);
  await cload(RGK[r]).catch(() => {
  });
  clearTimeout(lt);
  FT.reg = r;
  MP.x = null;
  re();
};
R.crs = ({ i }) => {
  const c = COURSES[i], ot = COURSES.filter((x) => x !== c && (c.far ? x.rs && x.rs[ckey(c)] : !x.far && x.d != null) && CG(x.k) === CG(c.k)).map((x) => [Math.hypot((x.a - c.a) * 111, (x.g - c.g) * 88), x]).sort((p, q) => p[0] - q[0]).slice(0, 6), pic = c.ph, fa = [c.wc && "화장실", c.wt && "물 마실 곳", c.lt && "밤에 불 켜짐"].filter(Boolean), tk = c.l ? c.km : +(c.km * 2).toFixed(1), t = Math.round(tk * pc("e")[0] / 60);
  return `${top_("")}<div style="position:relative;height:310px;overflow:hidden;margin-top:-6px;background:var(--sf)">${cmap(c, 390, 310, void 0, 7)}</div><div class="p"><h1 class="d d28" style="margin-top:20px">${c.n}</h1><p class="mut b" style="margin-top:4px">${c.k}, ${c.c}</p>${((q) => q.length ? `<div class="row" style="gap:4px 12px;margin-top:12px;flex-wrap:wrap"><span class="s14 mut b">잘 맞는 달리기</span>${q.map(([k, v]) => `<span class="row s14 b" style="gap:7px;height:30px"><i style="width:18px;height:8px;border-radius:4px;background:var(${TY[k][1]})"></i>${v}</span>`).join("")}</div>` : "")(CPN.slice(1).filter(([k]) => CP[k](c)))}<div class="row" style="margin-top:16px;align-items:flex-start">${(c.l ? [["한 바퀴", c.km + "km"], ["내 속도로", t + "분"]] : [["한쪽", c.km + "km"], ["갔다 오면", tk + "km"], ["내 속도로", t + "분"]]).map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><br><b class="s20">${v}</b></div>`).join("")}</div>${fa.length ? `<div class="row" style="gap:8px;margin-top:16px;flex-wrap:wrap">${fa.map((x) => `<span class="tag" style="height:34px;padding:0 12px;gap:6px;border-radius:17px">${ic("check", 16)}${x}</span>`).join("")}</div>` : ""}</div>${pic ? `<img src="${pic}" alt="${c.n}" style="width:100%;height:240px;object-fit:cover;display:block;margin-top:22px">` : ""}${ot.length ? `<div class="sec p"><h2>비슷한 코스</h2></div><div class="hs" style="gap:10px;margin-top:10px">${ot.map(([d, x]) => ccard(x, () => a("crs2", COURSES.indexOf(x)))).join("")}</div>` : ""}<div style="height:110px"></div><div class="fix"><button class="btn gh" style="flex:.9" ${a("cjm", i)}>${ic("ppl", 20)}정모 만들기</button><button class="btn go" style="flex:1.1" ${a("cbeg", i, Math.max(20, Math.min(240, Math.round(t / 5) * 5)))}>${ic("play", 20, 1)}여기서 달리기</button></div>`;
};
A.crs2 = (i) => go("crs", { i: +i });
A.torace = () => {
  FT.f = "all";
  tabgo("find", "find", { t: "race" });
};
A.cbeg = (i, m) => Run.begin({ n: "이지런", m: +m, crs: +i });
A.cjm = (i) => {
  tab = "meet";
  A.mkjm(COURSES[i].n);
};
const ccard = (c, at) => `<button class="tile" style="width:178px;flex:none;border-radius:min(22px,var(--r));overflow:hidden;position:relative;height:190px;background:#161b26;text-align:left" ${at()}>${c.ph ? `<img src="${c.ph}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : cmap(c, 178, 190)}<span style="position:absolute;left:0;right:0;bottom:0;padding:40px 14px 12px;background:linear-gradient(transparent,rgba(8,12,20,.86));color:#fff"><b style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3">${c.n}</b><span class="s14 b">${c.km}km</span></span></button>`;
A.ck = (k) => {
  const x = $(".cfl")?.scrollLeft || 0, ls = !!$("#layer .cl2"), lf = !!$("#layer .cf2");
  FT.k = k;
  FT.sel = null;
  re();
  if (lf) return A.cfs();
  const e = $(".cfl");
  if (e) e.scrollLeft = x;
  if (ls) A.clist();
};
A.cfs = () => {
  const y = $(".sh")?.scrollTop || 0, had = !!$("#layer .cf2"), on = FT.fs || [], n = cols().length, sv = FT.fs;
  FT.fs = [];
  const base = cols();
  FT.fs = sv;
  sheet(`<div class="p cf2"><h2 class="h2" style="margin:0 0 10px">어디</h2><div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:22px"><button class="chip on" ${a("reg")}>${ic("pin", 16)}${FT.reg}${ic("down", 16)}</button>${near_() ? [3, 5, 10].map((r) => `<button class="chip ${FT.r === r ? "on" : ""}" aria-pressed="${FT.r === r}" ${a("rad", r)}>${r}km</button>`).join("") : ""}</div><h2 class="h2" style="margin:0 0 10px">어떤 달리기</h2><div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:22px">${CPN.map(([k, v]) => `<button class="chip ${FT.k === k ? "on" : ""}" aria-pressed="${FT.k === k}" ${a("ck", k)}>${v}</button>`).join("")}</div>${Object.entries(FS).map(([g, o]) => `<h2 class="h2" style="margin:0 0 10px">${g}</h2><div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:22px">${Object.entries(o).filter(([k, v]) => on.includes(k) || base.some(v[1])).map(([k, v]) => `<button class="chip ${on.includes(k) ? "on" : ""}" aria-pressed="${on.includes(k)}" ${a("cft", k)}>${v[0]}</button>`).join("")}</div>`).join("")}<div class="row" style="gap:10px;position:sticky;bottom:-22px;background:var(--bg);margin:0 -20px;padding:12px 20px 14px"><button class="btn gh" style="flex:.7" ${a("cft", "")}>모두 지우기</button><button class="btn" style="flex:1.3" ${a("cfx")}>${n ? n + "곳 보기" : "맞는 곳이 없어요"}</button></div></div>`);
  if (had) $(".sh").scrollTop = y;
};
A.cft = (k) => {
  const f = FT.fs || [];
  FT.fs = k ? f.includes(k) ? f.filter((x) => x !== k) : [...f, k] : [];
  if (!k) FT.k = "all";
  FT.sel = null;
  re();
  A.cfs();
};
A.cfx = () => closeSheet();
A.clist = () => {
  const L = cols();
  sheet(`<div class="p cl2"><div class="row"><h2 class="h2 f1" style="margin:0">${near_() ? `${FT.r}km 안 코스` : `${FT.reg} 코스`}</h2><b class="mut">${L.length}곳</b></div></div><div class="hs" style="gap:8px;margin:12px 0 6px">${CPN.map(([k, v]) => `<button class="chip ${FT.k === k ? "on" : ""}" ${a("ck", k)}>${v}</button>`).join("")}</div><div class="p">${L.map((c) => `<button class="li" style="min-height:88px;gap:14px" ${a("cl1", COURSES.indexOf(c))}><span style="width:96px;height:72px;flex:none;border-radius:min(16px,var(--r));overflow:hidden;position:relative;background:var(--sf)">${cmap(c, 96, 72, void 0, 4)}</span><span class="f1" style="min-width:0"><b style="display:block;line-height:1.3">${c.n}</b><span class="s14 mut">${c.k}, ${c.far ? c.c : c.d < 0.1 ? "바로 앞" : c.d + "km 앞"}</span></span><span class="nw"><span class="n" style="font-size:24px">${c.km}</span><span class="s13 mut b">km</span></span></button>`).join("") || '<p class="mut b" style="padding:36px 0;text-align:center">맞는 코스가 없어요</p>'}</div>`);
};
A.cl1 = (i) => {
  closeSheet();
  go("crs", { i: +i });
};
