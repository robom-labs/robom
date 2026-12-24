const BRD = [["hoka", "호카", "HOKA"], ["asics", "아식스", "ASICS"], ["nike", "나이키", "Nike"], ["on", "온", "On"], ["nb", "뉴발란스", "New Balance"], ["adidas", "아디다스", "adidas"], ["saucony", "써코니", "Saucony"], ["brooks", "브룩스", "Brooks"], ["puma", "푸마", "PUMA"], ["mizuno", "미즈노", "Mizuno"]];
const who = () => S.who || "f";
const wkey = (x) => {
  const f = chill(x.t, x.w), dk = dark(x.H);
  if (x.sn || f <= -5) return "frz";
  if (x.mm) return f >= 20 ? "hot" : "rain";
  if (dusty(x)) return "dust";
  if (dk && f < 14) return "night";
  if (f >= 20) return "hot";
  if (f >= 11) return "mild";
  if (f >= 3) return "cool";
  return "cold";
};
const Z = { hd: [50, 8, 2.7], nk: [50, 15, 2.5], up: [50, 31, 1.6], hn: [33, 56, 2.6], lg: [50, 70, 1.5], ft: [51.5, 94, 1.85] }, zt = ([x, y, s]) => {
  const c = (v) => Math.max(100 - 100 * s, Math.min(0, v)).toFixed(1);
  return `transform-origin:0 0;transform:translate(${c(50 - s * x)}%,${c(48 - s * y)}%) scale(${s})`;
};
const GEAR = { hot: (g) => [["민소매", 1, "up"], ["짧은 반바지", 1, "lg"], ["러닝 캡", 0, "hd"], ["선글라스", 0, "hd"], ["발목 양말", 1, "ft"], ["가벼운 러닝화", 0, "ft"]], mild: (g) => [["반팔", 1, "up"], ["반바지", 1, "lg"], ["러닝 캡", 0, "hd"], ["쿠션 양말", 2, "ft"], ["쿠션 러닝화", 0, "ft"]], cool: (g) => [["바람막이", 1, "up"], ["긴 타이츠", 1, "lg"], ...g === "m" ? [["덧입는 반바지", 1, "lg"]] : [], ["러닝 캡", 0, "hd"], ["쿠션 양말", 2, "ft"], ["쿠션 러닝화", 0, "ft"]], cold: (g) => [["경량 패딩", 2, "up"], ["기모 타이츠", 3, "lg"], [g === "f" ? "귀 덮는 헤드밴드" : "비니", 2, "hd"], ["터치 장갑", 2, "hn"], ["쿠션 러닝화", 0, "ft"]], frz: (g) => [["두꺼운 패딩", 3, "up"], ["방한 러닝 바지", 3, "lg"], ["비니", 3, "hd"], ["넥워머", 2, "nk"], ["겨울 장갑", 3, "hn"], ["접지 러닝화", 0, "ft"]], rain: (g) => [["방수 재킷", 2, "up"], ["긴 타이츠", 2, "lg"], ["챙 있는 캡", 0, "hd"], ["방수 러닝화", 0, "ft"]], night: (g) => [["반사 긴팔", 2, "up"], ["긴 타이츠", 2, "lg"], ["헤드랜턴", 0, "hd"], ["반사 러닝화", 0, "ft"]], dust: (g) => [["KF 마스크", 0, "nk"], ["바람막이", 1, "up"], ["긴 타이츠", 2, "lg"], ["러닝 캡", 0, "hd"], ["쿠션 러닝화", 0, "ft"]] };
const TH4 = ["", "얇게", "보통 두께", "두껍게"], brs = (w) => BRD.filter((b) => LOOKS[`${who()}_${b[0]}_${w}`]);
const brnow = (w) => {
  const L = brs(w);
  return L.find((b) => b[0] === (S.br || "nike")) || L[0] || BRD[0];
};
let LZ = null;
function lookCard(x) {
  const w = wkey(x), b = brnow(w), k = `${who()}_${b[0]}_${w}`, dk = dark(x.H), G = GEAR[w](who()).filter((q) => q[0] !== "선글라스" || !(dk || x.mm)).map((q) => q[0] === "긴 타이츠" ? [q[0], chill(x.t, x.w) < 2 ? 2 : 1, q[2]] : q), [c1, c2] = scn(x), f = Math.round(chill(x.t, x.w)), tip = [x.mm && "갈아 신을 양말", x.t >= 22 && "물 500ml", x.t >= 22 && !dk && !x.mm && "선크림", dk && w !== "night" && "헤드랜턴"].filter(Boolean).join(", "), z = LZ !== null && G[LZ] ? Z[G[LZ][2]] : null, z0 = z ? zt(z) : "transform-origin:0 0";
  return `<div class="lk" style="background:linear-gradient(${c2},${c1})"><i class="gl" style="opacity:${dark(x.H) ? 0.35 : 0.7}"></i><button class="ph ${z ? "z" : ""}" ${a("lz", z ? LZ : G.findIndex((q) => q[2] === "up"))} aria-label="${z ? "전신 보기" : "옷 크게 보기"}"><img src="look/${k}.webp" alt="${b[1]} ${G.map((q) => q[0]).join(", ")}" style="${z0}"></button>${x.mm ? '<div class="rainy" style="inset:0;opacity:.4;pointer-events:none"><i></i></div>' : x.sn ? '<div class="snowy"><i></i><i></i><i></i></div>' : ""}
<div class="tx"><div class="row" style="gap:8px;height:58px"><span class="n" style="font-size:48px">${x.t}°</span><b class="s14" style="line-height:1.3">체감 ${f}°<br>${x.sn ? "눈" : x.mm ? x.pp ? "비 " + x.pp + "%" : "비" : dusty(x) ? x.fc ? "먼지 예보" : "먼지" : x.w >= 8 ? "강풍" : dark(x.H) ? "어두움" : x.cl > 1 ? "흐림" : x.cl ? "구름" : "맑음"}</b></div><b class="lkb">${b[2]}</b>${G.map(([n, t], i) => `<button class="lki ${LZ === i ? "on" : ""}" aria-pressed="${LZ === i}" ${a("lz", i)}><b>${n}</b>${t ? `<small>${TH4[t]}</small>` : ""}</button>`).join("")}${tip ? `<b class="s13" style="margin-top:8px">챙길 것<br>${tip}</b>` : ""}</div></div>`;
}
const relook = () => {
  const e = $(".lkw");
  if (!e) return re();
  e.innerHTML = lookCard(LX);
};
let LX = null;
const lookw = (x) => {
  LX = x;
  return `<div class="lkw">${lookCard(x)}</div>`;
};
A.lz = (i) => {
  i = i === "" ? null : +i;
  LZ = LZ === i ? null : i;
  relook();
};
A.who = (g) => {
  S.who = g;
  Stage.me = g;
  save();
  LZ = null;
  re();
};
