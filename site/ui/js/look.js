const BRD = [["hoka", "호카", "HOKA"], ["asics", "아식스", "ASICS"], ["nike", "나이키", "Nike"], ["on", "온", "On"], ["nb", "뉴발란스", "New Balance"], ["adidas", "아디다스", "adidas"], ["saucony", "써코니", "Saucony"], ["brooks", "브룩스", "Brooks"], ["puma", "푸마", "PUMA"], ["mizuno", "미즈노", "Mizuno"]];
const who = () => S.who || "f";
const wkey = (x) => {
  const f = Math.round(chill(x.t, x.w)), dk = dark(x.H);
  if (x.mm && !x.sn && f > -10) return f >= (N5.ph() ? 20 : 14) ? "mild" : "rain";
  if (!x.mm && !x.sn && (x.pm > 80 || x.pf > 35) && !document.querySelector("#app.wide")) return f <= -10 ? "frzd" : f >= 20 ? "hotd" : f >= 11 ? "mildd" : f > -4 ? "dust" : "coldd";
  if (x.sn) return f <= -7 ? "frz" : "cold";
  if (f <= -10) return "frz";
  if (dusty(x)) return "dust";
  if (dk && f < 14 && f > -4) return "night";
  if (f >= 20) return dk ? "mild" : "hot";
  if (f >= 11) return "mild";
  if (f > -4) return "cool";
  return "cold";
};
const Z = { hd: [50, 8, 2.7], nk: [50, 15, 2.5], up: [51.5, 31, 1.6], hn: [33, 56, 2.6], lg: [50, 70, 1.5], ft: [51.5, 94, 1.85] }, zt = ([x, y, s]) => {
  const c = (v) => Math.max(100 - 100 * s, Math.min(0, v)).toFixed(1);
  return `transform-origin:0 0;transform:translate(${c(50 - s * x)}%,${c(48 - s * y)}%) scale(${s})`;
};
const GEAR = { hot: (g) => [["민소매", 1, "up"], ["짧은 반바지", 1, "lg"], ["러닝 캡", 0, "hd"], ["선글라스", 0, "hd"], ["발목 양말", 1, "ft"], ["가벼운 러닝화", 0, "ft"]], mild: (g) => [["반팔", 1, "up"], ["반바지", 1, "lg"], ["러닝 캡", 0, "hd"], ["쿠션 양말", 2, "ft"], ["쿠션 러닝화", 0, "ft"]], cool: (g) => [["바람막이", 1, "up"], ["긴 타이츠", 1, "lg"], ...g === "m" ? [["덧입는 반바지", 1, "lg"]] : [], ["러닝 캡", 0, "hd"], ["쿠션 양말", 2, "ft"], ["쿠션 러닝화", 0, "ft"]], cold: (g) => [["경량 패딩", 2, "up"], ["기모 타이츠", 3, "lg"], [g === "f" ? "귀 덮는 헤드밴드" : "비니", 2, "hd"], ["터치 장갑", 2, "hn"], ["쿠션 러닝화", 0, "ft"]], frz: (g) => [["두꺼운 패딩", 3, "up"], ["방한 러닝 바지", 3, "lg"], ["비니", 3, "hd"], ["넥워머", 2, "nk"], ["겨울 장갑", 3, "hn"], ["접지 러닝화", 0, "ft"]], rain: (g) => [["방수 재킷", 2, "up"], ["긴 타이츠", 2, "lg"], ["챙 있는 캡", 0, "hd"], ["방수 러닝화", 0, "ft"]], night: (g) => [["반사 긴팔", 2, "up"], ["긴 타이츠", 2, "lg"], ["허리 랜턴", 0, "up"], ["반사 러닝화", 0, "ft"]], dust: (g) => [["KF 마스크", 0, "nk"], ["바람막이", 1, "up"], ["긴 타이츠", 2, "lg"], ["러닝 캡", 0, "hd"], ["쿠션 러닝화", 0, "ft"]] };
for (const k of ["hot", "mild", "cold", "frz"]) GEAR[k + "d"] = (g) => [["KF 마스크", 0, "nk"], ...GEAR[k](g).filter((q) => q[0] !== "발목 양말" && q[0] !== "넥워머")];
const TH4 = ["", "얇게", "보통 두께", "두껍게"], brs = (w) => BRD.filter((b) => LOOKS[`${who()}_${b[0]}_${w}`]);
const brok = (k) => ["hot", "mild", "cool", "cold", "frz", "night", "rain", "dust", "hotd", "mildd", "coldd", "frzd"].every((w) => LOOKS[`${who()}_${k}_${w}`]), sbr = () => S.br && brok(S.br) ? S.br : "nike";
const brnow = (w) => {
  const L = brs(w);
  return L.find((b) => b[0] === sbr()) || L[0] || BRD[0];
};
let LZ = null;
const TW4 = ["", "얇게", "보통", "두껍게"], TW7 = ["", "얇은 두께", "보통 두께", "두꺼운 두께"], thk = (t) => !document.querySelector("#app.wide") ? `<span class="th10 t218" data-t="${t}">${[0, 1, 2].map((i) => `<i class="${i < t ? "on" : ""}" style="--i:${i}"></i>`).join("")}<small>${TW7[t]}</small></span>` : `<span class="th10" data-t="${t}"><svg viewBox="0 0 30 18" width="30" height="18" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">${[14.5, 9, 3.5].map((y, i) => `<path d="M2 ${y}c4.300-3 8.700-3 13 0s8.700 3 13 0" stroke-width="${i < t ? 3 : 1.4}" opacity="${i < t ? 1 : 0.34}"/>`).join("")}</svg><small>${TW4[t]}</small></span>`;
const UPS = { f: { cool: 1.55, rain: 1.5, cold: 1.47, frz: 1.31 }, m: { cool: 1.38, rain: 1.32, cold: 1.29, frz: 1.21 } };
function lookCard(x) {
  const w = wkey(x), b = brnow(w), dk = dark(x.H), k = `${who()}_${b[0]}_${w}${who() === "f" && w === "mild" && (dk || x.mm) && /^(nike|adidas)$/.test(b[0]) ? "n" : ""}`, G0 = GEAR[w](who()).filter((q) => q[0] !== "선글라스" || !(dk || x.mm)).map((q) => q[0] === "방수 재킷" && Math.round(chill(x.t, x.w)) >= 10 ? [q[0], 1, q[2]] : q[0] === "긴 타이츠" ? [q[0], Math.round(chill(x.t, x.w)) < 2 ? 2 : 1, q[2]] : /^(cool|dust)$/.test(w) && q[0] === "바람막이" && Math.round(chill(x.t, x.w)) < 8 ? ["긴팔과 바람막이", 1, "up"] : q), [c1, c2] = scn(x), f = Math.round(chill(x.t, x.w)), ice5 = !!x.sn || !x.mm && (typeof stof === "function" && x.h != null && (stof(x) === "ice" || x.t <= 1 && W.some((q) => q.sn && q.h < x.h && x.h - q.h < 14))), lay5 = f < 6 && /cool|night|rain|dust/.test(w), tip = [w === "mild" && x.mm > 0 && f < 20 ? "방수 재킷" : w === "mild" && x.w >= 8 && (f < 20 || N5.ph() && x.mm) && "얇은 바람막이", N5.ph() && (x.mm || x.sn) && (x.pm > 80 || x.pf > 35) && "KF 마스크", w === "night" && (f < 8 || x.w >= 8) && "바람막이", lay5 && typeof newb === "function" && newb() && "얇은 조끼", f <= -4 && w === "cold" && "넥워머", f < 4 && /cool|night|rain|dust/.test(w) && "헤드밴드", lay5 && "얇은 장갑", x.mm && "마른 양말", x.t >= 22 && "물 500ml", x.t >= 22 && !dk && !x.mm && "선크림", dk && w !== "night" && "허리 랜턴", dk && w !== "night" && "반사 밴드"].filter(Boolean).join(", "), G = ice5 ? G0.map((q) => /러닝화$/.test(q[0]) ? ["접지 러닝화", q[1], q[2]] : q) : G0, z = ((q) => q && G[LZ][2] === "up" ? [q[0], q[1], Math.min(q[2], UPS[who()][w.replace(/d$/, "")] || UPS[who()].cool)] : q)(LZ !== null && G[LZ] ? Z[G[LZ][2]] : null), z0 = z ? zt(z) : "transform-origin:0 0";
  return `<div class="lk" style="background:linear-gradient(${c2},${c1})"><i class="gl" style="opacity:${dark(x.H) ? 0.35 : 0.7}"></i><wx-5 data-x="${esc(JSON.stringify({ img: k, t: x.t, mm: x.mm || 0, sn: x.sn || 0, w: x.w, vec: x.vec, pm: x.pm, pp: x.pp, uv: x.uv, lt: x.lt, H: dark(x.H) ? x.H >= 7 && x.H < 18 ? x.H > 12 ? 19 : 6 : x.H : x.H >= 18 ? 17 : x.H < 7 ? 7 : x.H, se: x.se, mo: x.se && window.WX5 && x.se !== WX5.sea(T0.getMonth() + 1, x.t) ? 0 : T0.getMonth() + 1, z: z ? 1 : 0 }))}"></wx-5><button class="ph ${z ? "z" : ""} ${z && G[LZ][2] === "up" ? "up" : ""}" ${a("lz", z ? LZ : G.findIndex((q) => q[2] === "up"))} aria-label="${z ? "전신 보기" : "옷 크게 보기"}"><img src="look/${k}.webp" alt="${b[1]} ${G.map((q) => q[0]).join(", ")}" style="${z0}"></button>
<div class="tx"><div class="row" style="gap:8px;height:58px"><span class="n" style="font-size:48px">${x.t}°</span><b class="s14" style="line-height:1.3">체감 ${f}°<br>${N5.ph() && (x.sn || x.mm) && (x.w >= 8 || x.pm > 80) && x.pp == null ? (x.sn ? "눈" : "비") + (x.w >= 8 ? ", 강풍" : ", 먼지") : x.sn ? x.t > 1.5 ? "진눈깨비" : "눈" : x.mm ? x.pp ? "비 " + x.pp + "%" : x.mm < 1 ? "이슬비" : x.mm >= 15 ? "장대비" : "비" : dusty(x) ? x.fc ? "먼지 예보" : "먼지" : x.w >= 8 ? "강풍" : dark(x.H) ? "어두움" : x.cl > 1 ? "흐림" : x.cl ? "구름" : "맑음"}</b></div>${document.querySelector("#app.wide") ? `<b class="lkb">${b[2]}</b>` : ""}${G.map(([n, t], i) => `<button class="lki ${LZ === i ? "on" : ""}" aria-pressed="${LZ === i}" ${a("lz", i)}><b>${n}</b>${t ? document.querySelector("#app.wide") ? `<small>${TH4[t]}</small>` : thk(t) : ""}</button>`).join("")}${tip ? `<div class="tp5"><b>준비물</b>${String(tip).split(/,\s*/).map((v) => `<span class="nofit">${v}</span>`).join("")}</div>` : ""}</div></div>`;
}
const relook = () => {
  const e = $(".w4c.on .lkw") || $(".lkw");
  if (!e) return re();
  e.innerHTML = lookCard(LX);
};
let LX = null;
const lookw = (x) => {
  LX = x;
  if (LZ !== null && LZC !== cur()) LZ = null;
  return `<div class="lkw">${lookCard(x)}</div>`;
};
let LZC = null;
A.lz = (i) => {
  i = i === "" ? null : +i;
  LZ = LZ === i ? null : i;
  LZC = cur();
  relook();
};
window.LKOFF = () => {
  if (LZ !== null && !document.querySelector(".lkw .ph.z")) LZ = null;
};
const ARM = { f: { hot: [288, 739], mild: [288, 739], cool: [286, 747], night: [291, 736], rain: [277, 754], cold: [270, 755], frz: [240, 782] }, m: { hot: [270, 767], mild: [262, 767], cool: [251, 773], night: [265, 773], rain: [243, 779], cold: [232, 780], frz: [224, 808] } };
window.LKFIT = (ph, im) => {
  if (!ph.classList.contains("up")) return;
  const k = (im.dataset.k5 || "").split("_"), w = k[2] === "dust" ? "cool" : (k[2] || "").replace(/(hot|mild|cold|frz)[dn]$/, "$1"), q = (ARM[k[0]] || {})[w], W2 = im.offsetWidth, s0 = im._s0 || (im._s0 = +(/scale\(([\d.]+)\)/.exec(im.style.transform) || [])[1]);
  if (!q || !W2 || !s0) return;
  const s = Math.min(s0, ph.clientWidth * 0.93 / (W2 * (q[1] - q[0]) / 1e3));
  im.style.transition = "none";
  im.style.transform = zt([(q[0] + q[1]) / 20, Z.up[1], Math.max(1, s)]).split("transform:")[1];
};
A.who = (g) => {
  S.who = g;
  Stage.me = g;
  save();
  LZ = null;
  re();
};
