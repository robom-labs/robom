if (!MOVES.sideplank.side) {
  const m = MOVES.sideplank;
  m.side = 1;
  MOVES.sideplank_R = { ...m, K: m.K.map((o) => RBody.mirror(o)), yaw: -m.yaw, of: "sideplank" };
  MOVES.squat.T = [2, 1.3];
  MOVES.squat._st = 1;
}
const SETS = [["w1", "전신 근력", "전신", 6, "squat sldl plank pushup calf sideleg bridge bandw"], ["w2a", "하체 근력", "하체", 6, "squat sldl lunge calf toe bridge bandw"], ["w2b", "코어 근력", "코어", 6, "bandw kneeup superm plank sideplank pushup birddog goodm"], ["w3a", "하체 근력", "하체", 5, "squat lunge sldl calfb toe calf"], ["w3b", "코어 근력", "코어", 5, "bandw deadbug sideplank slbr birddog plank"], ["w3c", "상체 근력", "상체", 5, "armdrv pushup goodm superm plank birddog sideplank"], ["leg", "하체 근력", "하체", 4, "squat lunge sldl calf"], ["core", "코어 근력", "코어", 4, "plank sideplank deadbug birddog bridge"], ["hip", "엉덩이 근력", "엉덩이", 4, "sideleg sldl bridge squat bandw"], ["knee", "무릎 보호", "하체", 4, "sideleg squat bridge calf bandw"], ["calfs", "종아리 근력", "종아리", 3, "calf sldl lunge toe"], ["up", "팔치기 근력", "상체", 3, "armdrv pushup plank birddog"]].map(([id, n, g, c, l]) => ({ id, n, g, L: l.split(" "), get mv() {
  const o = this.L.filter(mvk);
  return (o.length < 2 ? this.L : o).slice(0, c);
} }));
const SET = (id) => /^x\d/.test(id) ? xset(id) : SETS.find((x) => x.id === id) || SETS[0];
const SRD = (id) => /^x\d/.test(id) ? SET(id).rd : /^w\d/.test(id) ? 3 : 2, mvs_ = (k) => {
  const M = MOVES[k];
  return M.hold || M.reps * Stage.rep(k);
}, setm = (id, rd, mv) => /^x\d/.test(id) ? Math.max(1, Math.round(xsec((mv || SET(id).mv).map((k) => SET(id).q.find((z) => z.k === k) || { k, v: sbase(k) }), rd || SET(id).rd, SET(id).rs) / 60)) : Math.max(1, Math.round((rd || SRD(id)) * (mv || SET(id).mv).reduce((s, k) => s + (MOVES[k].side ? mvs_(k) * 2 + 24 : mvs_(k) + 18), 0) / 60));
SETS.forEach((x) => x.m = setm(x.id));
const CUE = { crunch: "어깨뼈까지만 들고, 턱과 가슴 사이는 주먹 하나", innst: "한쪽 무릎을 굽혀 앉고 반대쪽은 길게", toe: "뒤꿈치로 서서 발끝을 당겨 올려요", calfb: "무릎을 살짝 굽힌 채로 뒤꿈치를 들어요", slbr: "골반이 기울지 않게 똑바로 올려요", kneeup: "선 다리로 땅을 밀며 무릎을 올려요", armdrv: "팔꿈치를 뒤로, 어깨는 내리고", goodm: "등을 편 채 엉덩이를 뒤로 밀어요", superm: "멀리 뻗으며 낮게 들어 올려요", bandw: "낮은 자세 그대로 옆으로 한 걸음씩", squat: "엉덩이를 뒤로, 무릎은 발끝과 나란히", lunge: "몸통은 곧게, 앞무릎은 발목 위로", sldl: "등은 평평하게, 뒤로 길게", calf: "끝까지 올리고 천천히 내려요", bridge: "엉덩이를 꽉 조이고 잠깐 멈춰요", deadbug: "허리가 바닥에서 뜨지 않게", plank: "머리부터 발끝까지 한 줄로", sideplank: "골반이 처지지 않게", birddog: "손끝과 발끝을 멀리 밀어요", pushup: "가슴부터 바닥으로", sideleg: "몸은 가만히, 다리만 옆으로", march: "무릎을 허리 높이까지", legswing: "힘을 빼고 크게 흔들어요", quadst: "무릎끼리 붙이고 골반은 앞으로" };
const RG12 = [["glutes", "엉덩이", 205, "앞으로 미는 힘"], ["hipside", "옆엉덩이", 250, "골반 균형"], ["quads", "허벅지 앞", 24, "착지 충격 흡수"], ["hams", "허벅지 뒤", 205, "뒤로 차는 힘, 속도"], ["inner", "안쪽 허벅지", 18, "무릎 안쪽 무너짐 방지"], ["calves", "종아리", 196, "땅을 튕기는 힘"], ["shin", "정강이", 30, "발끝 걸림 방지"], ["core", "배", 18, "허리 버티기"], ["side", "옆구리", 60, "몸통 비틀림 방지"], ["back", "등", 190, "편한 호흡"], ["chest", "가슴", 20, "곧은 팔치기"], ["arms", "팔과 어깨", 40, "팔치기 박자"]];
const SMV = () => Object.keys(MOVES).filter((k) => CUE[k] && !/_R$/.test(k) && !["준비", "마무리"].includes(MOVES[k].g) && !["march", "legswing", "quadst", "run", "stand"].includes(k) && mvk(k));
const rmv = (g) => {
  const q = g === "arms" ? ["arms", "shoulders"] : [g];
  return SMV().filter((k) => MOVES[k].tint.some((t) => q.includes(t))).sort((x, y) => Math.min(...q.map((t) => (MOVES[x].tint.indexOf(t) + 9) % 9)) - Math.min(...q.map((t) => (MOVES[y].tint.indexOf(t) + 9) % 9)));
};
const RN = (t) => ({ shoulders: "어깨", ankle: "발목", hipflex: "골반 앞" })[t] || (RG12.find((x) => x[0] === t) || [0, t])[1], cov = (ids) => [...new Set(ids.flatMap((id) => SET(id).mv.flatMap((k) => MOVES[k].tint)))];
const GP = { all: ["전신", [], "골고루", ["squat", "sldl", "plank", "calf", "pushup", "bridge", "lunge", "birddog", "bandw", "sideplank", "toe", "superm"], []], up: ["상체", ["chest", "shoulders", "arms"], "팔치기 박자", ["pushup", "superm", "plank", "armdrv", "birddog"], ["goodm", "sideplank"]], core: ["코어", ["core", "side", "back"], "허리 버티기", ["plank", "birddog", "sideplank", "superm", "deadbug", "kneeup"], ["bridge", "crunch", "pushup", "goodm"]], glute: ["엉덩이", ["glutes", "hipside"], "앞으로 미는 힘", ["bridge", "sldl", "bandw", "slbr", "squat", "sideleg", "lunge"], ["birddog", "sideplank", "goodm"]], thigh: ["허벅지", ["quads", "hams", "inner"], "착지 충격 흡수", ["squat", "lunge", "goodm", "sldl", "bridge"], ["slbr", "bandw", "calf"]], calf: ["종아리와 발목", ["calves", "shin", "ankle"], "땅을 튕기는 힘", ["calf", "toe", "calfb"], ["sldl", "lunge", "bandw", "squat"]] };
GP.rn = ["기본", ["glutes", "hipside", "calves", "core"], "한 발 균형", ["squat", "sldl", "calf", "plank", "bridge", "lunge", "bandw", "sideplank", "calfb", "birddog", "slbr", "toe"], ["goodm", "kneeup", "superm", "pushup", "deadbug", "sideleg"]];
const GU = { first: ["처음", ["quads", "glutes", "core", "calves"], "쉬운 동작", ["squat", "bridge", "calf", "birddog", "plank", "toe", "bandw", "goodm"], "입문 근력", 0.85, 1.5], safe: ["부상 예방", ["hipside", "shin", "ankle", "calves", "side"], "골반과 발목 균형", ["bandw", "sldl", "calfb", "toe", "sideplank", "slbr", "birddog", "lunge", "sideleg"], "부상 예방", 1, 1], hill: ["언덕", ["glutes", "quads", "calves"], "밀어 올리는 힘", ["lunge", "calf", "slbr", "squat", "plank", "sldl", "calfb", "bridge"], "오르막 근력", 1, 1.15], fast: ["더 빠르게", ["glutes", "hams", "calves"], "땅을 미는 힘", ["sldl", "calf", "lunge", "slbr", "goodm", "squat", "plank", "kneeup"], "스피드 근력", 0.9, 1.45], long: ["오래 버티게", ["core", "side", "back", "calves"], "자세 버티기", ["plank", "squat", "birddog", "calf", "sideplank", "bridge", "superm", "calfb"], "지구력 강화", 1.12, 0.75], tall: ["곧은 자세", ["back", "core", "shoulders"], "편한 호흡", ["superm", "plank", "goodm", "pushup", "birddog", "sideplank", "bridge"], "곧은 자세", 1, 1] };
const VR = { even: ["기본", 1, 1], calm: ["저강도", 0.85, 1.5], puff: ["서킷", 1.12, 0.75], pow: ["고강도", 0.9, 1.45] };
const BS = { g: "all" };
const GOF = (r) => Object.keys(GP).find((k) => GP[k][1].includes(r)) || "all", STAND = "squat lunge sldl calf calfb toe bandw goodm kneeup armdrv sideleg".split(" "), EVEN = "birddog bandw armdrv deadbug".split(" ");
const XS = S.xs || (S.xs = {});
if (!XS.m) XS.m = 10;
if (!XS.f) XS.f = "all";
const srs = (m) => m <= 12 ? 15 : m <= 17 ? 20 : m <= 24 ? 30 : 40, wsec = (k, v) => MOVES[k].hold ? v : v * Stage.rep(k), sbase = (k) => {
  const n = done9(), v = MOVES[k].hold || MOVES[k].reps;
  return n < 4 && NB9[k.replace("_R", "")] || (n < 12 ? v : MOVES[k].hold ? Math.round(v * 0.25) * 5 : Math.round(v * 1.25));
};
var NB9 = { squat: 8, lunge: 8, sldl: 6, calf: 10, calfb: 10, toe: 10, bridge: 8, slbr: 6, deadbug: 8, birddog: 5, plank: 15, sideplank: 10, pushup: 6, sideleg: 8, kneeup: 8, armdrv: 20, goodm: 8, superm: 8, bandw: 8, crunch: 8 };
function done9() {
  let n = 0;
  for (const k in Plan.d) for (const x of Plan.d[k]) if (x.k === "str" && x.done) n++;
  return n;
}
function sfit(m, mv, us = 1, ur = 1, r5 = m >= 55) {
  const T = m * 60 - 4, sd = mv.filter((k) => MOVES[k].side).length, w = mv.reduce((s, k) => s + wsec(k, sbase(k)) * (MOVES[k].side ? 2 : 1), 0), R0 = srs(m) * ur;
  let B = null;
  for (let rd = 1; rd <= (r5 && !B ? 5 : 4); rd++) {
    const N = rd * mv.length, g = N - 1;
    let R2 = R0, s = (T - g * R2 - rd * 6 * sd) / (rd * w);
    if (s < 0.75 || s > 1.3) {
      const c2 = s < 0.75 ? 0.75 : 1.3;
      R2 = (T - rd * 6 * sd - c2 * rd * w) / Math.max(1, g);
      if (R2 < Math.max(15, R0 * 0.6) || R2 > R0 * 1.6) continue;
      s = c2;
    }
    const c = 2.2 * Math.abs(s - us) + Math.abs(R2 - R0) / 40 + 0.22 * Math.abs(rd - (m > 17 ? 3 : 2));
    if (!B || c < B.c) B = { c, rd, s, N, g };
  }
  if (!B) return null;
  const q = mv.map((k) => {
    const v = sbase(k) * B.s;
    return { k, v: MOVES[k].hold ? Math.max(15, Math.min(60, Math.round(v / 5) * 5)) : EVEN.includes(k) ? Math.max(6, Math.round(v / 2) * 2) : Math.max(5, Math.round(v)) };
  }), W = B.rd * q.reduce((s, z) => s + wsec(z.k, z.v) * (MOVES[z.k].side ? 2 : 1), 0);
  return { c: B.c, rd: B.rd, q, rs: Math.max(15, Math.min(75, Math.round((T - W - B.rd * 6 * sd) / Math.max(1, B.g)))) };
}
const sord = (L) => [L.filter((k) => STAND.includes(k)), L.filter((k) => !STAND.includes(k))].reduce((o, A2) => {
  A2 = A2.slice();
  while (A2.length) {
    const t = o.length ? MOVES[o.at(-1)].tint[0] : "";
    let i = A2.findIndex((k) => MOVES[k].tint[0] !== t);
    o.push(A2.splice(Math.max(0, i), 1)[0]);
  }
  return o;
}, []);
const xpar = (id) => {
  const [h, l] = id.split("~"), [m, by, g] = h.slice(1).split("."), vs = {}, mv = (l || "").split(".").map((t) => {
    const [k, v] = t.split(":");
    if (v) vs[k] = k === "gs" ? v : +v;
    return k;
  }).filter((k) => MOVES[k]);
  return { m: +m, by, g, mv, vs };
}, xstr = (m, by, g, mv, vs = {}) => `x${m}.${by}.${g}~${mv.map((k) => vs[k] ? k + ":" + vs[k] : k).join(".")}${vs.rd ? ".rd:" + vs.rd : ""}${vs.rs ? ".rs:" + vs.rs : ""}${vs.gs ? ".gs:" + vs.gs : ""}`, xmul = (by, g) => by === "u" ? GU[g].slice(5) : by === "v" ? VR[g.split("-")[1]].slice(1) : [1, 1], gname = (G) => {
  const lg = G.includes("glute") && G.includes("thigh"), t = [...lg ? ["하체"] : [], ...G.filter((x) => !lg || x !== "glute" && x !== "thigh").map((x) => GP[x][0].replace("종아리와 발목", "종아리"))];
  return t.length > 2 ? `부위 ${t.length}곳` : t.join(", ");
};
const xnm = (by, g) => by === "s" ? SET(g).n : by === "c" ? "내가 고른 헬스" : by === "u" ? GU[g][4] : by === "v" ? `${gname(g.split("-")[0].split("+"))} ${VR[g.split("-")[1]][0]}` : document.querySelector("#app.wide") ? gname(g.split("+")) + " 근력" : (g === "rn" ? "전신" : gname(g.split("+"))) + " 기본";
const XMK = {}, xclr = () => {
  for (const o of [XMK, XC, SX]) for (const k in o) delete o[k];
};
const xnew = (T) => {
  const has = new Set([...Object.values(GP), ...Object.values(GU)].flatMap((v) => [...v[3], ...Array.isArray(v[4]) ? v[4] : []]));
  return SMV().filter((k) => mvk(k) && !has.has(k) && (!T.length || T.includes(MOVES[k].tint[0])));
};
const LOWT = ["quads", "glutes", "hams", "calves", "hipside", "shin"], lowm = () => Object.keys(MOVES).filter((k) => MOVES[k].tint && LOWT.includes(MOVES[k].tint[0]));
// 말씀 526: 눕거나 엎드리는 동작. 「서서만」이면 새로 만드는 헬스에 넣지 않는다(이미 담은 것은 그대로)
const FLR = "bridge deadbug plank sideplank birddog pushup slbr superm crunch".split(" "), flr = (k) => FLR.includes(k.replace(/_R$/, "")), sdo = () => !!(S.st2 && S.st2.sd), fln = (x) => x.q.filter((z) => flr(z.k)).length;
const SDL = { rn: "squat calf goodm bandw lunge kneeup toe sldl armdrv calfb", low: "squat lunge goodm calf sldl bandw toe", glute: "bandw sldl lunge squat goodm kneeup", calf: "calf toe calfb sldl", core: "kneeup goodm sldl armdrv bandw squat", up: "armdrv goodm kneeup squat bandw", safe: "bandw toe sldl kneeup calfb calf lunge" };
for (const k in SDL) SDL[k] = SDL[k].split(" ");
const sdl = (g) => SDL[g] || SDL[/thigh/.test(g) ? "low" : "rn"];
A.sdo = (v) => { (S.st2 = S.st2 || {}).sd = +v; save(); window.GO222 && $("#hubx .s2b") ? GO222.sd() : re(); };
const sdb = () => `<div class="sdo" role="group" aria-label="자세">${[[0, "눕는 동작 포함"], [1, "서서 하는 동작만"]].map(([v, n]) => `<button class="${+sdo() === v ? "on" : ""}" aria-pressed="${+sdo() === v}" ${a("sdo", v)}>${n}</button>`).join("")}</div>`;
function xmk(m, by, g, { no = [], late = [], rot = 0, sd = 0 } = {}) {
  const K = [m, by, g, S.who, no, late, rot, sd ? 1 : 0].join("|");
  if (XMK[K]) return XMK[K];
  let P, C = [];
  if (by === "u") P = GU[g][3];
  else {
    const G = g.split("-")[0].split("+"), mix = (j) => {
      const o = [], L = G.map((q) => GP[q][j]);
      for (let i = 0; i < 20; i++) L.forEach((l) => l[i] && o.push(l[i]));
      return [...new Set(o)];
    };
    P = mix(3);
    P = P.concat(G.includes("all") ? xnew([]) : G.includes("rn") ? [] : xnew(G.flatMap((q) => GP[q][1])));
    C = mix(4).filter((k) => !P.includes(k));
  }
  if (sd) P = [...new Set([...sdl(by === "u" ? g === "safe" ? g : "rn" : g.split("-")[0]), ...P])], C = [...new Set([...C, ...SDL.rn])].filter((k) => !P.includes(k));
  const ok = (k) => !no.includes(k) && !(sd && flr(k)), ph = (L) => {
    const o = L.filter(mvk);
    return o.length > 2 ? o : o.concat(L.filter((k) => !mvk(k)));
  };
  P = ph(P).filter(ok);
  C = C.filter((k) => mvk(k) && ok(k));
  if (m > 30 || P.length + C.length < 5) C = C.concat([...GP.rn[3], ...GP.all[3], ...GP.core[3], ...GP.up[3]].filter((k, i, L) => mvk(k) && ok(k) && !P.includes(k) && !C.includes(k) && L.indexOf(k) === i));
  if (rot) {
    const q = P.concat(C), r = rot * 4 % q.length;
    if (m > 30 || P.length < 7) {
      P = [...q.slice(r), ...q.slice(0, r)];
      C = [];
    } else {
      const z = rot * 3 % P.length;
      P = [...P.slice(z), ...P.slice(0, z)];
    }
  }
  if (late.length) {
    const f = (L) => [...L.filter((k) => !late.includes(k)), ...L.filter((k) => late.includes(k))];
    if (P.filter((k) => !late.includes(k)).length > 3) P = f(P);
    C = f(C);
  }
  const u = xmul(by, g), ni = 2 + m / 5, mx = m > 30 ? 12 : 9;
  let B = null, r5 = false;
  const t = (L, x) => {
    for (let n = 2; n <= Math.min(mx, L.length); n++) {
      const mv = sord(L.slice(0, n)), f = sfit(m, mv, ...u, r5);
      if (!f) continue;
      const c = f.c + 0.14 * Math.abs(n - Math.min(mx, ni)) + x;
      if (!B || c < B.c) B = { c, mv };
    }
  };
  const go2 = () => {
    t(P, 0);
    if (!B || B.c > 0.95 || m > 30) for (let i = 1; i <= C.length; i++) t(P.concat(C.slice(0, i)), m > 30 ? 0 : 0.25);
  };
  go2();
  if (!B && m >= 55) {
    r5 = true;
    go2();
  }
  return XMK[K] = B ? xstr(m, by, g, B.mv) : no.length || rot || late.length ? "" : xstr(m, by, g, sord(P.concat(C).slice(0, 8)));
}
const hmk = (m, g, { no = [], late = [], rot = 0, z = 0 } = {}) => {
  m = Math.max(5, Math.min(60, f5(m)));
  if (z) g = ["", "glute+thigh", "up+core"][z] || g;
  if (g === "up+core") no = [...no, ...lowm()];
  for (let v = m; v >= 5; v -= 5) {
    const id = xmk(v, "p", g, { no, late, rot, sd: sdo() });
    if (id) return id;
  }
  return xmk(5, "p", "core", { sd: sdo() });
};
const STP = [[0, 2, 0.85, 6, "자세 익히기"], [0, 2, 1, 6, "횟수 늘리기"], [0, 3, 1, 6, "세트 늘리기"], [0, 3, 1, 8, "동작 늘리기"], [1, 3, 0.85, 8, "힘 키우기"], [2, 3, 1, 8, "힘 키우기"], [3, 3, 1.1, 8, "힘 키우기"], [3, 3, 1.2, 8, "횟수 늘리기"], [3, 4, 1.1, 8, "세트 늘리기"], [3, 4, 1.2, 8, "횟수 늘리기"], [4, 4, 1.2, 10, "동작 늘리기"], [4, 4, 1.3, 10, "횟수 늘리기"]], HWV = [["lunge", "sldl"], ["calfb", "slbr"], ["sideplank", "pushup"], ["deadbug", "superm"]], STM = { A: ["squat calf toe bridge birddog plank bandw goodm", "lunge calfb sldl slbr pushup sideplank superm bandw"], B: ["squat bandw goodm bridge plank birddog calf toe", "squat sldl lunge slbr deadbug superm calf sideplank"], L: ["squat calf bandw bridge plank toe goodm sideplank", "lunge calfb sldl slbr sideplank bandw squat plank"], U: ["armdrv superm birddog pushup", "pushup superm armdrv birddog deadbug"] };
const stx = (k, s, lt, M, no = []) => {
  const [h, r0, f0, n0] = STP[s], ez = STM[k][0].split(" "), hd = STM[k][1].split(" "), ok = (q) => q && mvk(q) && !no.includes(q) && (ez.includes(q) || !HWV.slice(h).some((L) => L.includes(q))), rd = r0, f = f0;
  if (!s && !lt && k === "A" && !no.length && M >= 10) return xmk(10, "u", "first");
  if (lt) {
    const z = xpar(stx(k, s, 0, M, no)), q0 = SET(xstr(z.m, z.by, z.g, z.mv, z.vs)), R2 = Math.max(1, q0.rd - 1), q = q0.q.map(({ k: k2, v }) => ({ k: k2, v: MOVES[k2].hold ? Math.max(15, f5(v * 0.85)) : EVEN.includes(k2) ? Math.max(6, Math.floor(v * 0.42) * 2) : Math.max(5, Math.floor(v * 0.85)) })), w = xsec(q, R2, 0), g = R2 * q.length - 1;
    for (let m = Math.max(5, f5(z.m * 0.8)); m <= M; m += 5) {
      const rs = (m * 60 - w) / g;
      if (rs >= 12) return xstr(m, z.by, z.g, z.mv, { ...Object.fromEntries(q.map((y) => [y.k, y.v])), rd: R2 });
    }
  }
  let P = (h ? hd : ez).map((q, i) => ok(q) ? q : ok(ez[i]) ? ez[i] : 0).filter(Boolean);
  P = [.../* @__PURE__ */ new Set([...P, ...ez, ...h ? hd : []])].filter(ok);
  if (P.length < 3) P = [.../* @__PURE__ */ new Set([...P, ...GP.up[3], ...GP.core[3]])].filter(ok);
  const vl = (q, f2) => {
    const v = sbase(q) * f2;
    return MOVES[q].hold ? Math.max(15, Math.min(60, Math.round(v / 5) * 5)) : EVEN.includes(q) ? Math.max(6, Math.round(v / 2) * 2) : Math.max(5, Math.round(v));
  };
  for (let R2 = rd; R2; R2--) for (let n = Math.min(n0, k === "U" ? h ? 5 : 4 : 10, P.length); n >= Math.min(3, P.length); n--) for (let e = f; e >= Math.min(f, 0.8); e -= 0.08) {
    const mv = sord(P.slice(0, n)), q = mv.map((z) => ({ k: z, v: vl(z, e) })), w = xsec(q, R2, 0), g = R2 * n - 1;
    for (let m = 5; m <= M; m += 5) {
      const rs = (m * 60 - w) / g;
      if (rs >= (m + 5 > M ? 12 : s > 2 ? M > 39 ? 40 : 26 : 18) && rs <= 60) return xstr(m, ...h || s ? ["p", { A: "all", B: "all", L: "glute+thigh+core", U: "up" }[k]] : k === "L" || k === "U" ? ["p", k === "L" ? "glute+thigh+core" : "up"] : ["u", "first"], mv, { ...Object.fromEntries(q.map((z) => [z.k, z.v])), rd: R2 });
    }
  }
  return hmk(M, k === "U" ? "up" : "all", { no });
};
const xez = (m, no, nm, rot = 0) => {
  const id = xmk(m, "u", "first", { no, rot, sd: sdo() });
  if (!id || !nm) return id;
  const z = SET(id);
  return xstr(z.m, "p", "rn", z.mv, { ...Object.fromEntries(z.q.map((q) => [q.k, q.v])), rd: z.rd });
};
const stw = (id) => {
  const z = SET(id);
  return z.rd * z.q.reduce((s, q) => s + q.v / sbase(q.k), 0);
}, stm = (s, M, no) => {
  let o = 0, b = 0;
  for (let i = 0; i <= s; i++) {
    const w = stw(stx("A", i, 0, M, no));
    if (w > b || !i || i === 2 && w > b - 0.01 || i === 4 && s > 3) {
      o = i;
      b = w;
    }
  }
  return o;
};
const XC = {}, hd_ = (k) => MOVES[k].hold;
function xset(id) {
  if (XC[id]) return XC[id];
  const { m, by, g, mv, vs } = xpar(id), gs = vs.gs && GS.read(id, { mv, vs });
  // 횟수, 세트, 휴식을 직접 정한 것(말씀 519): 적힌 그대로
  if (gs) return XC[id] = { id, n: by === "c" && mv.length === 1 ? MOVES[mv[0]].n : xnm(by, g), g: "맞춤", m: GS.min(gs), mv, rd: Math.max(...gs.L.map((z) => z.n)), rs: gs.L[0].m, q: gs.L.map((z) => ({ k: z.k, v: z.v })), x: by === "c" ? 0 : 1, c: by === "c" ? 1 : 0, gs };
  if (by === "c") {
    const q2 = mv.map((k) => ({ k, v: vs[k] || sbase(k) })), rs2 = 20;
    return XC[id] = { id, n: mv.length === 1 ? MOVES[mv[0]].n : xnm(by, g), g: "맞춤", m: Math.max(1, Math.round(xsec(q2, +g, rs2) / 60)), mv, rd: +g, rs: rs2, q: q2, x: 0, c: 1 };
  }
  const f0 = sfit(m, mv, ...xmul(by, g)), f = f0 || { rd: 2, rs: srs(m), q: mv.map((k) => ({ k, v: sbase(k) })) }, ed = Object.keys(vs).length, rd = vs.rd || f.rd;
  let q = f.q, rs = f.rs, M = m;
  // 동작이나 횟수를 고친 것(xfix): 세트와 쉬는 시간은 적힌 그대로, 분만 다시 센다
  if (vs.rs) {
    q = q.map((z) => ({ k: z.k, v: vs[z.k] || z.v }));
    rs = vs.rs;
    M = Math.max(1, Math.round(xsec(q, rd, rs) / 60));
  } else if (ed || S.hl) {
    const g0 = rd * mv.length - 1, ws = (q2) => xsec(q2, rd, 0) - 4;
    q = q.map((z) => ({ k: z.k, v: vs[z.k] && !(vs.rd && S.hl) ? vs[z.k] : (z.v = vs[z.k] || z.v, S.hl ? Math.max(hd_(z.k) ? 15 : 4, Math.min(hd_(z.k) ? 60 : 30, z.v + S.hl * (hd_(z.k) ? 5 : 2))) : z.v) }));
    rs = Math.max(15, Math.min(75, Math.round((m * 60 - 4 - ws(q)) / Math.max(1, g0))));
    const e = xsec(q, rd, rs) / 60;
    if (Math.abs(e - m) > 0.6) {
      if (!ed) {
        q = f.q;
        rs = f.rs;
      } else M = Math.max(1, Math.round(e));
    }
  }
  if (!f0 && !vs.rs) M = Math.max(1, Math.round(xsec(q, rd, rs) / 60));
  return XC[id] = { id, n: xnm(by, g), g: "맞춤", m: M, mv, rd, rs, q, x: 1 };
}
const xsec = (q, rd, rs) => 4 + rd * q.reduce((s, z) => s + wsec(z.k, z.v) * (MOVES[z.k].side ? 2 : 1) + rs + (MOVES[z.k].side ? 6 : 0), 0) - rs;
/** 동작이나 횟수를 고친 새 id(571). 손대지 않은 횟수, 세트, 쉬는 시간은 그대로이고 분만 다시 센다. 휴대폰, 태블릿, PC가 모두 이것을 쓴다.
    쉬는 시간(.rs)이 적혀 있으면 고친 것이다. 시간만 바꾼 것에는 새로 붙이지도, 떼지도 않는다 */
const xfix = (id, q, rd, rest) => {
  const rs = Math.round(rest), p = xpar(id), ed = q.map((z) => z.k + z.v).join() !== SET(id).q.map((z) => z.k + z.v).join(), vs = { ...Object.fromEntries(q.map((z) => [z.k, z.v])), rd }, mk = (v) => xstr(Math.max(1, Math.round(xsec(q, rd, rs) / 60)), p.by, p.g, q.map((z) => z.k), v), s = mk(vs), x = SET(s);
  return ed === !!p.vs.rs && x.rs === rs && x.rd === rd && x.m === xpar(s).m && x.q.every((z, i) => z.v === q[i].v) ? s : mk({ ...vs, rs });
};
/** 동작과 횟수는 그대로 두고 m분에 맞는 세트와 쉬는 시간(571). 적히는 분이 꼭 m인 것 가운데 쉬는 시간이 지금과 가장 가까운 것, 맞출 수 없으면 null */
const xtm = (q, rs, m, lo = 8) => {
  let B = null;
  for (let rd = 1; rd <= 6; rd++) {
    const r = Math.round((m * 60 - xsec(q, rd, 0)) / Math.max(1, rd * q.length - 1)), e = xsec(q, rd, r) / 60, c = Math.abs(r - rs) + (Math.round(e) === m && Math.round(e + 0.1) === m ? 0 : 99);
    if (r >= lo && r <= 75 && (!B || c < B.c)) B = { c, rd, rs: r };
  }
  return B;
};
/** 헬스를 m분으로 바꾼 새 id(571). 시간을 바꾸는 곳은 휴대폰, 태블릿, PC 모두 이것 하나를 쓴다.
    로봄이 정한 것은 그 시간의 것(to)으로. 고친 동작과 횟수, 「한 동작씩」은 그대로 두고 세트와 쉬는 시간만 맞춘다.
    own: 1 고친 것으로 본다, 2 로봄 목록의 훈련. 맞출 수 없으면 "" */
const xto = (id, m, own, to = R9.to) => {
  const c = GS.of(id), h = GS.home(id), b = GS.of(h), ed = own === 1 || /\.rs:/.test(h), x = SET(id), Q = (o) => o.L.map(({ k, v }) => ({ k, v })), put = (i, L, B) => GS.id({ id: i, o: c.o, L: L.map((z) => ({ ...z, n: B.rd, s: B.rs, m: B.rs })) });
  const fit = (q, lo) => {
    const B = xtm(q, x.rs, m, lo);
    return B ? /^x\d+\.[puv]\./.test(h) ? xfix(h, q, B.rd, B.rs) : GS.id({ id: h, o: "c", L: q.map((z) => ({ ...z, n: B.rd, s: B.rs, m: B.rs })) }) : "";
  };
  // 설정에서 횟수를 바꾼 것: 「처음 값」은 같은 동작의 처음 횟수로 m분
  if (c.L.some((z, i) => !b.L[i] || z.v !== b.L[i].v)) {
    const B = xtm(Q(c), x.rs, m);
    return B ? put(fit(Q(b), 8) || h, Q(c), B) : "";
  }
  let r = ed ? "" : to(h, m);
  if (!r || SET(r).m !== m) r = fit(Q(b), ed ? 8 : 15) || r || (own || ed ? "" : R9.bs9(h, m));
  return r && c.o === "s" ? GS.id({ ...GS.of(r), o: "s" }) : r;
};
/** 계획이나 시작 창에 있는 헬스 하나를 m분으로(571). 적는 분은 진짜 걸리는 분. 맞출 수 없으면 그대로 두고 까닭을 알린다 */
const xmin = (x, m) => {
  const w = x.rd || x.mv ? GS.id(GS.of(x.id, x)) : x.id;
  m = Math.max(5, Math.min(60, Math.round(m)));
  if (m === x.m && m === SET(w).m) return 1;
  const id = xto(w, m, x.mv && x.mv.join() !== SET(x.id).mv.join() ? 1 : x.nn ? R9.nb9(x.nn) : 0);
  if (!id) return toast(m > x.m ? "동작을 더하면 더 길게 할 수 있어요" : "동작을 빼면 더 짧게 할 수 있어요"), 0;
  Object.assign(x, { id, m: SET(id).m });
  for (const k of ["rd", "mv", "at", "m0"]) delete x[k];
  if (!x.nn) x.n = SET(id).n;
  return 1;
};
const hfk = (id) => {
  if (!/^x\d/.test(id)) return id;
  const z = xpar(id);
  return z.by + "." + z.g + (z.by !== "c" && [xmk(z.m, z.by, z.g), xpl(z.m, z.by, z.g)].includes(id) ? "" : "~" + id.split("~")[1]);
}, hfi = (k, m) => {
  if (!/^[puvcs]\./.test(k)) return k;
  if (/\.gs:/.test(k)) return "x" + m + "." + k;
  const z = xpar("x" + m + "." + k);
  if (z.by === "c") {
    const id = "x" + m + "." + k;
    return "x" + SET(id).m + "." + k;
  }
  return z.mv.length && sfit(m, z.mv, ...xmul(z.by, z.g)) ? "x" + m + "." + k : xpl(m, z.by, z.g);
}, xre = (id, m) => xto(id, m) || hfi(hfk(/\.rd:/.test(id) ? GS.home(id).replace(/\.r[ds]:\d+|:\d+/g, "") : id), m);
if (!S.hfav) S.hfav = [];
const hstar = (id, s = 22) => {
  const on = S.hfav.includes(hfk(id));
  return `<button class="ib" aria-label="즐겨찾기" aria-pressed="${on}" style="color:${on ? "var(--t)" : "var(--mut)"}" ${a("hfav", id)}>${ic("star", s, on)}</button>`;
};
A.hfav = (id) => {
  const k = hfk(id), i = S.hfav.indexOf(k);
  i < 0 ? S.hfav.push(k) : S.hfav.splice(i, 1);
  save();
  re();
  toast(i < 0 ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 해제했어요");
};
if (!XS.v) XS.v = "mk";
if (!XS.g) XS.g = "rn";
if (XS.m % 5) XS.m = f5(XS.m) || 10;
if (!XS.p) XS.p = [];
if (!XS.rd) XS.rd = 2;
if (!XS.r) XS.r = "all";
const HG = [["rn", "러너에게 좋은 것"], ["all", "전신"], ["glute", "엉덩이"], ["thigh", "허벅지"], ["calf", "종아리"], ["core", "몸통"], ["up", "상체"]], BD = { s: -1, rot: 0, id: "", mx: 60, k: "" };
const tmrw = () => (Plan.d[iso(dadd(T0, 1))] || []).find((x) => x.k === "run" && (isHd(x) || x.lg)), yst = () => (Plan.d[iso(dadd(T0, -1))] || []).filter((x) => x.k === "str" && x.done).flatMap((x) => x.mv || SET(x.id).mv), bno = () => PR.on ? hno(PR) : [], sdn = () => Object.values(Plan.d).reduce((n, L) => n + L.filter((x) => x.k === "str" && x.done).length, 0), hez = () => sdn() < 4 ? ["lunge", "sldl", "slbr", "calfb", "pushup", "sideplank"] : [], xpl = (m, by, g, o = {}) => {
  const z = hez(), n = o.no || [];
  return z.length && (xmk(m, by, g, { ...o, no: [...n, ...z] }) || xmk(m, by, g, { ...o, no: [...n, "lunge", "sldl"] })) || xmk(m, by, g, o);
};
const hrun = (m, g = "rn", rot = 0, nm = 0) => {
  const ev = g === "rn" && tmrw(), id = g === "rn" && (newb() || !sdn()) && xez(f5(m), bno(), sdn() || nm, rot) || hmk(m, ev ? "up+core" : g, { no: [...bno(), ...hez()], late: g === "rn" ? yst() : [], rot });
  return { id, n: SET(id).n };
};
const bwhy = () => {
  const x = tmrw();
  if (!x || XS.g !== "rn" && !XS.g.split("+").some((g) => ["all", "glute", "thigh", "calf"].includes(g))) return "";
  const w = x.lg || lib(x.id).g === "l" ? "긴 달리기" : "빠른 달리기";
  return XS.g === "rn" ? `내일 ${w}라 다리는 쉬어요` : `내일 ${w}가 있어요`;
};
const bkey = () => [S.who, XS.m, XS.g, BD.rot, TODAY, !!tmrw(), bno(), S.hl].join("|"), bmk = () => {
  const k = bkey();
  if (BD.k !== k || !BD.id) {
    BD.k = k;
    BD.mx = SET(hrun(60, XS.g).id).m < 58 ? 50 : 60;
    BD.id = hrun(Math.min(XS.m, BD.mx), XS.g, BD.rot).id;
    BD.s = -1;
  }
  return BD.id;
};
const btile = (z, i) => {
  const M = MOVES[z.k], on = i === BD.s;
  return `<button class="btl ${on ? "on" : ""}" aria-expanded="${on}" ${a("bs", i)}><span class="bti">${m3(z.k, "", { live: 1 })}</span><b>${M.n}</b><span class="nw">${xval(z)}</span></button>`;
}, bedit = (z, i) => {
  const M = MOVES[z.k];
  return `<div class="bte"><b class="s20" style="display:block">${M.n}</b><div class="row srx brx" style="margin-top:6px"><button class="ib" aria-label="줄이기" ${a("bx", i, -1)}>${ic("minus", 20)}</button><span class="nw" style="min-width:58px;text-align:center"><span class="n" style="font-size:30px">${z.v}</span><b class="s14">${M.hold ? "초" : "회"}${M.side ? "씩" : ""}</b></span><button class="ib" aria-label="늘리기" ${a("bx", i, 1)}>${ic("plus", 20)}</button><button class="chip" style="margin-left:auto" ${a("bsw", i)}>다른 동작</button><button class="chip" ${a("brm", i)}>삭제</button></div></div>`;
}, bgrid = (q) => {
  const t = q.map(btile);
  if (BD.s >= 0 && q[BD.s]) t.splice(Math.min(t.length, (BD.s / 3 | 0) * 3 + 3), 0, bedit(q[BD.s], BD.s));
  t.push(`<button class="btl bta" ${a("badd")}><span class="bti">${ic("plus", 28)}</span><b>추가</b></button>`);
  return `<div class="btg">${t.join("")}</div>`;
};
let bbox = () => {
  const id = bmk(), x = SET(id), w = bwhy(), y = tfind("str", id);
  return `${w ? `<p class="b" style="margin:2px 0 10px">${w}</p>` : ""}<div class="row sb" style="min-height:44px"><b class="s20">동작 ${x.q.length}개, ${x.rd}세트</b><span class="row" style="gap:0"><button class="chip" ${a("brot")}>${ic("repeat", 18)}다시 짜기</button>${hstar(id, 24)}</span></div>${bgrid(x.q)}<div class="bgo"><button class="btn gh" ${a("bput")}>${y && y.id === id ? "오늘에서 삭제" : "오늘에 추가"}</button><button class="btn go" ${a("bgo")}>${ic("play", 20, 1)}바로 시작</button></div>`;
};
const bdraw = () => {
  const e = $("#bld");
  if (!e) return;
  e.innerHTML = bbox();
  Mv.scan(e);
};
const bset2 = (mv, vs) => {
  const p = xpar(BD.id);
  let q = xstr(p.m, p.by, p.g, mv, vs);
  if (!Object.keys(vs).length && !sfit(p.m, mv)) {
    const d = mv.length < p.mv.length ? -5 : 5;
    for (let m = p.m; m >= 5 && m <= 60; m += d) if (sfit(m, mv)) {
      q = xstr(m, p.by, p.g, mv, vs);
      break;
    }
  }
  BD.id = q;
  bdraw();
};
A.xsv = (k) => {
  XS.v = k;
  save();
  cur().y = 0;
  paint("");
};
A.bs = (i) => {
  BD.s = BD.s === +i ? -1 : +i;
  bdraw();
};
A.bx = (i, n) => {
  const p = xpar(BD.id), z = SET(BD.id).q[i], h = hd_(z.k), v = Math.max(h ? 10 : 4, Math.min(h ? 120 : 40, z.v + n * (h ? 5 : EVEN.includes(z.k) ? 2 : 1)));
  bset2(p.mv, { ...p.vs, [z.k]: v });
};
A.brm = (i) => {
  const p = xpar(BD.id);
  if (p.mv.length < 3) return toast("동작은 최소 2개예요");
  const o = BD.id, mv = p.mv.slice(), vs = { ...p.vs };
  delete vs[mv[i]];
  mv.splice(+i, 1);
  BD.s = -1;
  bset2(mv, vs);
  toast("삭제했어요", () => {
    BD.id = o;
  });
};
const bin = () => {
  const p = xpar(BD.id), G = p.g.split("-")[0].split("+");
  if (p.by !== "p" || G.some((g) => g === "rn" || g === "all" || !GP[g])) return null;
  const T = G.flatMap((g) => GP[g][1]), no = bno(), ok = (k) => mvk(k) && !no.includes(k), P0 = G.flatMap((g) => GP[g][3]), C0 = G.flatMap((g) => GP[g][4]), hit = (k) => MOVES[k].tint.some((t) => T.includes(t)), P = [.../* @__PURE__ */ new Set([...P0, ...C0.filter(hit), ...SMV().filter((k) => T.includes(MOVES[k].tint[0]))])].filter(ok), C = [...new Set(C0)].filter((k) => ok(k) && !P.includes(k));
  return { p, P, C };
};
function bpick() {
  const z = bin();
  if (!z) return 0;
  const { p, P, C } = z, sg = (L) => L.slice().sort() + "", me = sg(p.mv), ni = Math.min(p.m > 30 ? 12 : 9, 2 + p.m / 5);
  BD.seen = BD.seen || [];
  if (!BD.seen.includes(me)) BD.seen.push(me);
  for (const seen of [BD.seen, [me]]) for (const L of C.length ? [P, P.concat(C)] : [P]) {
    let B = null;
    for (let n = 2; n <= Math.min(12, L.length); n++) for (let i = 0; i < L.length; i++) {
      const mv = sord(Array.from({ length: n }, (_, j) => L[(i + j) % L.length]));
      if (seen.includes(sg(mv))) continue;
      const f = sfit(p.m, mv);
      if (!f) continue;
      const c = f.c + 0.14 * Math.abs(n - ni) + 0.5 * mv.filter((k) => p.mv.includes(k)).length / n;
      if (!B || c < B.c) B = { c, mv };
    }
    if (B) {
      if (seen !== BD.seen) BD.seen = [me];
      BD.seen.push(sg(B.mv));
      BD.id = xstr(p.m, p.by, p.g, B.mv);
      BD.s = -1;
      return 1;
    }
  }
  return -1;
}
A.brot = () => {
  const b = { id: BD.id, rot: BD.rot, k: BD.k }, q = bpick();
  if (q < 0) return toast("바꿀 동작 없음");
  if (!q) {
    const o = xpar(BD.id).mv.slice().sort() + "";
    for (let i = 0; i < 6; i++) {
      BD.rot++;
      BD.k = "";
      bmk();
      if (xpar(BD.id).mv.slice().sort() + "" !== o) break;
    }
  }
  bdraw();
  toast("동작을 변경했어요", () => {
    Object.assign(BD, b);
    BD.s = -1;
  });
};
const xgrd = (L, f, ...x) => `<div class="xsg">${L.map((q) => `<button ${a(f, ...x, q)}><span class="xsi">${m3(q)}</span><b class="s14">${MOVES[q].n}</b></button>`).join("")}</div>`;
const XKIN = { quads: ["quads", "glutes", "hams", "hipside"], glutes: ["glutes", "hams", "quads", "hipside"], hams: ["hams", "glutes", "quads"], hipside: ["hipside", "glutes", "side"], calves: ["calves", "shin"], shin: ["shin", "calves"], core: ["core", "side", "back"], side: ["side", "core", "hipside"], back: ["back", "core", "hams"], chest: ["chest", "shoulders", "arms"], shoulders: ["shoulders", "chest", "arms"], arms: ["arms", "shoulders", "chest"] }, xlk = (k, no) => {
  const t = MOVES[k].tint, K = XKIN[t[0]] || [t[0]], st = STAND.includes(k), L = SMV().filter((q) => q !== k && !no.includes(q)).map((q, j) => {
    const T = MOVES[q].tint, i = K.indexOf(T[0]), n = T.filter((y) => t.includes(y)).length;
    return [(i < 0 ? 0 : 60 - i * 12) + n * 20 + (STAND.includes(q) === st ? 9 : 0) - (i < 0 && n ? 25 : 0) - j * 0.1, q, i >= 0 || n, i >= 0];
  }).sort((p, q) => q[0] - p[0]), A2 = L.filter((y) => y[3]), B = A2.length > 1 ? A2 : L.filter((y) => y[2]);
  return (B.length ? B : L).slice(0, 6).map((y) => y[1]);
};
A.bsw = (i) => {
  const p = xpar(BD.id);
  sheet(`<div class="p"><h2 class="h2">${MOVES[p.mv[i]].n} 대신</h2>${xgrd(xlk(p.mv[i], p.mv), "bswp", i)}</div>`);
};
A.bswp = (i, k) => {
  const o = BD.id, p = xpar(o), mv = p.mv.slice(), vs = { ...p.vs };
  delete vs[mv[i]];
  mv[i] = k;
  closeSheet();
  bset2(mv, vs);
  toast("동작을 변경했어요", () => {
    BD.id = o;
  });
};
A.badd = () => {
  const p = xpar(BD.id);
  if (p.mv.length > 11) return toast("동작은 최대 12개예요");
  sheet(`<div class="p"><h2 class="h2">동작 추가</h2>${xgrd(SMV().filter((k) => !p.mv.includes(k)).sort((x, y) => !!mvk(y) - !!mvk(x)), "baddp")}</div>`);
};
A.baddp = (k) => {
  const p = xpar(BD.id);
  closeSheet();
  BD.s = -1;
  bset2([...p.mv, k], p.vs);
};
A.bput = () => {
  const id = BD.id, y = tfind("str", id);
  if (y && y.id === id) return A.del(y.u);
  const x = dput(TODAY, Plan.mk("str", id, SET(id).m));
  dref();
  bdraw();
  toast("오늘에 담음", dun(() => dcut(x.u)), ["다른 날로", () => A.mvd(x.u)]);
};
A.bgo = () => {
  QU.fr = 1;
  sgo({ id: BD.id, m: SET(BD.id).m });
};
A.bm = (v) => {
  XS.m = +v;
  save();
  re();
};
A.bg = (g) => {
  XS.g = g;
  BD.rot = 0;
  save();
  re();
};
const hsecs = () => [...S.hfav.length ? [["즐겨찾기", S.hfav.map((k) => hfi(k, XS.m))]] : [], ["목적", Object.keys(GU).filter((u) => !S.hfav.includes("u." + u)).map((u) => xmk(XS.m, "u", u))]];
const leads = (L) => {
  const u = /* @__PURE__ */ new Set();
  return L.map((id) => {
    const mv = SET(id).mv.filter(mvk), k = mv.find((x) => !u.has(x)) || mv[0] || SET(id).mv[0];
    u.add(k);
    return k;
  });
};
const hsub = (id) => {
  const x = SET(id);
  return `동작 ${x.mv.length}개, ${x.rd || SRD(id)}세트`;
};
function hlist(row) {
  const T = hsecs(), K = leads(T.flatMap((t) => t[1]));
  let i = 0;
  return T.map(([n, L]) => `<h2 class="d s20 pht">${n}</h2>${L.map((id) => row(id, K[i++])).join("")}`).join("");
}
let hrow = (id, k) => `<div class="row hrw"><button class="row f1" ${a("go", "set", JSON.stringify({ id }))}><span class="xth">${m3(k)}</span><span class="f1"><b class="dnl"><span class="el">${SET(id).n}</span>${dtg("str", id)}</b><span class="s14 mut">${hsub(id)}</span></span></button>${adb("str", id, SET(id).m)}</div>`;
const hv2 = () => `<div class="p" style="margin-top:12px">${seg3([["mk", "자동 구성"], ["one", "직접 선택"]], XS.v, "xsv")}</div>`, ggr = (L, on, f) => `<div class="hs">${L.map(([k, n]) => `<button class="chip ${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a(f, k)}>${n}</button>`).join("")}</div>`;
function strHead() {
  if (XS.v === "one") return hv2() + `<div style="height:12px"></div>` + ggr(HG.slice(1), XS.r, "xr");
  bmk();
  const m = Math.min(XS.m, BD.mx), mix = !HG.some((g) => g[0] === XS.g);
  return `${hv2()}<div class="p" style="text-align:center;margin-top:8px"><span id="srv" style="display:inline-block;height:86px">${bigt(m)}</span></div>${ruler("sr", 5, BD.mx, 5, 10)}<div class="p"><div class="sg3" id="srq" style="margin:4px 0 12px">${srq(m)}</div></div><div class="hs"><button class="chip ${mix ? "on" : ""}" aria-pressed="${mix}" ${a("hbody")}>${mix ? gname(XS.g.split("+")) : "부위 선택"}</button>${HG.map(([k, n]) => `<button class="chip ${XS.g === k ? "on" : ""}" aria-pressed="${XS.g === k}" ${a("bg", k)}>${n}</button>`).join("")}</div>`;
}
const srq = (m) => [10, 20, 30, BD.mx].map((v) => `<button class="${m === v ? "on" : ""}" aria-pressed="${m === v}" ${a("bm", v)}>${v}분</button>`).join("");
const xmvs = (r) => r === "all" ? SMV().sort((x, y) => !!mvk(y) - !!mvk(x)) : [...new Set(GP[r][1].flatMap((t) => SMV().filter((k) => MOVES[k].tint.includes(t)).sort((x, y) => MOVES[x].tint.indexOf(t) - MOVES[y].tint.indexOf(t))))].sort((x, y) => !!mvk(y) - !!mvk(x) || GP[r][1].includes(MOVES[y].tint[0]) - GP[r][1].includes(MOVES[x].tint[0]));
const ocard = (k) => {
  const on = XS.p.find((z) => z.k === k);
  return `<div class="ocd ${on ? "on" : ""}"><button class="ocp" aria-label="${MOVES[k].n}" ${a("go", "mvv", JSON.stringify({ k, v: on && on.v, rd: XS.rd, pk: 1 }))}>${mvk(k) ? m3(k, "", { live: 1 }) : m3(k)}</button><div class="row"><b class="f1">${MOVES[k].n}</b><button class="adb ${on ? "on" : ""}" aria-label="${MOVES[k].n} ${on ? "삭제" : "추가"}" aria-pressed="${!!on}" ${a("xp", k)}>${ic(on ? "check" : "plus", 20)}</button></div></div>`;
};
function strBody() {
  return XS.v === "one" ? `<div class="p ocg" id="ocg">${xmvs(XS.r).map(ocard).join("")}</div>` : `<div class="p" id="bld" style="padding-top:12px">${bbox()}</div><div class="p" id="hlist">${hlist(hrow)}</div>`;
}
A.xr = (k) => {
  XS.r = k;
  save();
  re();
};
const pid = () => {
  const d = xstr(0, "c", XS.rd, XS.p.map((z) => z.k), Object.fromEntries(XS.p.map((z) => [z.k, z.v])));
  return d.replace(/^x0/, "x" + SET(d).m);
}, pon = () => stack.length === 1 && cur().n === "train" && TS.t === "str" && XS.v === "one" && XS.p.length > 0;
A.xp = (k, b) => {
  const i = XS.p.findIndex((z) => z.k === k);
  if (i < 0) {
    if (XS.p.length > 11) return toast("동작은 최대 12개예요");
    XS.p.push({ k, v: sbase(k) });
    fly(b);
  } else XS.p.splice(i, 1);
  save();
  const c = b && b.closest && b.closest(".ocd");
  if (c) {
    c.outerHTML = ocard(k);
    Mv.scan($("#ocg"));
  }
  band();
  if ($("#pks")) XS.p.length ? A.pks() : closeSheet();
};
const pband = (e) => {
  e.innerHTML = `<button class="row f1" style="gap:12px;min-width:0" aria-label="고른 동작 보기" ${a("pks")}><span class="bnp">${XS.p.slice(-2).map((z) => `<span>${m3(z.k)}</span>`).join("")}</span><b class="el">동작 ${XS.p.length}개, ${SET(pid()).m}분</b></button><button class="pbg" ${a("pkt")}>오늘에 추가</button>`;
  Mv.scan(e);
};
A.pkt = () => {
  const o = XS.p.map((z) => ({ ...z })), id = pid(), x = dput(TODAY, Plan.mk("str", id, SET(id).m));
  XS.p = [];
  closeSheet();
  dref();
  re();
  toast("오늘에 담음", () => {
    dcut(x.u);
    XS.p = o;
    Plan.save();
  }, ["다른 날로", () => A.mvd(x.u)]);
};
A.pks = () => {
  const had = !!$("#pks");
  sheet(`<div class="p" id="pks"><div class="row sb"><h2 class="d d24">내가 고른 헬스</h2><span class="nw"><span class="n" style="font-size:40px">${SET(pid()).m}</span><b> 분</b></span></div><div class="row sb" style="margin:10px 0 6px"><b>동작 ${XS.p.length}개</b>${pstp(XS.rd, "세트", "xrd")}</div>${XS.p.map((z) => `<div class="srw"><div class="row" style="gap:12px"><span class="xth">${m3(z.k)}</span><b class="f1">${MOVES[z.k].n}</b><span class="nw">${xval(z)}</span><button class="ib" aria-label="${MOVES[z.k].n} 빼기" ${a("xp", z.k)}>${ic("x", 20)}</button></div></div>`).join("")}<div class="row" style="gap:8px;margin-top:14px"><button class="btn gh" ${a("pkt")}>오늘에 추가</button><button class="btn go" ${a("pkgo")}>${ic("play", 20, 1)}바로 시작</button></div></div>`);
  if (had) $(".sh").style.animation = "none";
};
const pstp = (v, u, f, ...x) => `<span class="row" style="gap:6px"><button class="ib" style="background:var(--sf)" aria-label="${u} 줄이기" ${a(f, ...x, -1)}>${ic("minus", 20)}</button><span class="nw" style="min-width:76px;text-align:center"><span class="n" style="font-size:32px">${v}</span><b class="s14"> ${u}</b></span><button class="ib" style="background:var(--sf)" aria-label="${u} 늘리기" ${a(f, ...x, 1)}>${ic("plus", 20)}</button></span>`;
A.xrd = (n) => {
  XS.rd = Math.max(1, Math.min(4, XS.rd + +n));
  save();
  A.pks();
  band();
};
A.pkgo = () => {
  QU.fr = 1;
  const id = pid();
  sgo({ id, m: SET(id).m });
};
const strMount = () => {
  if (XS.v === "mk") mruler("sr", 5, BD.mx, 5, Math.min(XS.m, BD.mx), (v) => {
    if (v === XS.m) return;
    XS.m = v;
    $("#srv").innerHTML = bigt(v);
    $("#srq").innerHTML = srq(v);
    clearTimeout(XS_.t);
    XS_.t = setTimeout(() => {
      save();
      bdraw();
      const e = $("#hlist");
      if (e) {
        e.innerHTML = hlist(hrow);
        Mv.scan(e);
      }
    }, 90);
  });
}, XS_ = {};
const HB_ = { g: [], l: null };
A.hbody = () => {
  HB_.g = ["rn", "all"].includes(XS.g) ? [] : XS.g.split("+");
  HB_.l = null;
  hbody();
};
const hbk = () => HG.slice(2).map((g) => g[0]), hbglow = () => HB_.g.flatMap((g) => GP[g][1]), hbch = () => hbk().map((k) => {
  const on = HB_.g.includes(k);
  return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" ${a("hbg", k)}>${gname([k])}</button>`;
}).join(""), hbok = () => `<p class="b" style="min-height:24px;margin-bottom:10px">${HB_.l ? GP[HB_.l][2] : ""}</p><button class="btn ${HB_.g.length ? "go" : "gh"}" ${a("hbo")}>${HB_.g.length ? gname(HB_.g) + " 선택" : "부위 선택"}</button>`;
function hbody() {
  sheet(`<div class="p"><h2 class="d d24" style="margin-bottom:6px">부위</h2><div class="hbf hb9" id="hb9"></div><div class="hbc" id="hbc">${hbch()}</div><div id="hbo" style="margin-top:14px">${hbok()}</div></div>`);
  HB_.b = M90.body($("#hb9"), { on: M90.muscles.map((m) => m.k).filter((k) => hbglow().includes(k)), onPick: (k) => {
    const g = GOF(k);
    if (g) A.hbg(g);
  } });
}
A.hbg = (k) => {
  if (k === "all") return;
  const i = HB_.g.indexOf(k);
  i < 0 ? HB_.g.push(k) : HB_.g.splice(i, 1);
  HB_.l = i < 0 ? k : HB_.g.at(-1) || null;
  if (HB_.b) HB_.b.set(M90.muscles.map((m) => m.k).filter((k2) => hbglow().includes(k2)));
  $("#hbc").innerHTML = hbch();
  $("#hbo").innerHTML = hbok();
};
A.hbo = () => {
  const g = HB_.g;
  if (!g.length) return toast("몸을 한 군데 눌러 주세요");
  XS.g = g.length === hbk().length ? "all" : hbk().filter((k) => g.includes(k)).join("+");
  BD.rot = 0;
  save();
  closeSheet();
  re();
};
const M9K = { shoulders: "arms", ankle: "calves" }, mrow = (k) => {
  const L = [...new Set(MOVES[k].tint.map((t) => M9K[t] || t))].map((t) => M90.muscles.find((m) => m.k === t)).filter(Boolean).slice(0, 3);
  return L.length ? `<div class="mr9">${L.map((m, i) => `<p class="${i ? "s" : ""}"><i></i><b>${m.n}</b><span>${m.w}</span></p>`).join("")}</div>` : "";
};
const nw5 = () => window.PG5 && !document.querySelector("#app.wide"), ln5 = (t, v, u, f, x) => `<div class="mv5r"><span>${t}</span><b>${v}<small>${u}</small></b><button class="ib" aria-label="${t} 줄이기" ${a(f, x, -1)}>${ic("minus", 24)}</button><button class="ib" aria-label="${t} 늘리기" ${a(f, x, 1)}>${ic("plus", 24)}</button></div>`, mu5 = (k) => [...new Set(MOVES[k].tint.map((t) => M9K[t] || t))].map((t) => M90.muscles.find((m) => m.k === t)).filter(Boolean).slice(0, 2);
R.mvv = (p) => {
  const { k, rd } = p, v = p.v || sbase(k), m = MOVES[k], r = rd || 2, on = p.pk && XS.p.find((y) => y.k === k);
  if (nw5()) return `<section class="k5 st5 wk5 t5 mv5">${PG5.bk(1, { dist: 10 })}<div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="t5n"><h1>${m.n}</h1>${CUE[k] ? `<p>${CUE[k]}</p>` : ""}</div><div class="mv9" id="mv9">${m3(k, "", { live: 1, turn: 1 })}</div><div class="mv5b">${mu5(k).map((q) => `<p class="mv5m"><b>${q.n}</b><span>${q.w}</span></p>`).join("")}${ln5(m.hold ? "버티기" : "횟수", v, m.hold ? "초" : m.side ? "회씩" : "회", "mvx", "v")}${ln5("세트", r, "", "mvx", "r")}</div><div class="mv5f">${p.pk ? `<button class="k5go gh" ${a("mvp1")}>${on && on.v === v && XS.rd === r ? "삭제" : on ? "변경" : "추가"}</button>` : ""}<button class="k5go" ${a("plone", k, v, r)}>${ic("play", 20, 1)}시작</button></div></section>`;
  return `${top_("")}<div class="mv9" id="mv9">${m3(k, "", { live: 1, turn: 1 })}</div><div class="p"><h1 class="d d34" style="margin-top:14px">${m.n}</h1><p class="b" style="margin-top:6px;font-size:18px">${CUE[k] || ""}</p>${mrow(k)}<div class="row sb" style="margin-top:16px"><b>${m.hold ? "버티기" : "횟수"}</b>${pstp(v, m.hold ? "초" : m.side ? "회씩" : "회", "mvx", "v")}</div><div class="row sb" style="margin-top:12px"><b>세트</b>${pstp(r, "세트", "mvx", "r")}</div></div><div style="height:90px"></div><div class="fix">${p.pk ? `<button class="btn gh" ${a("mvp1")}>${on && on.v === v && XS.rd === r ? "삭제" : on ? "변경" : "추가"}</button>` : ""}<button class="btn go" ${a("plone", k, v, r)}>${ic("play", 20, 1)}시작</button></div>`;
};
Mn.mvv = () => {
  const h = $("#mv9"), c = h && h.querySelector("canvas");
  const t = h && h.closest(".mv5") ? h.parentNode.querySelector(".k5t") : h;
  if (c && !t.querySelector(".m9u")) t.append(M90.ctl(c));
};
A.mvx = (f, n) => {
  const p = cur().p, h = hd_(p.k);
  if (f === "r") p.rd = Math.max(1, Math.min(5, (p.rd || 2) + +n));
  else p.v = Math.max(h ? 10 : 4, Math.min(h ? 120 : 40, (p.v || sbase(p.k)) + n * (h ? 5 : EVEN.includes(p.k) ? 2 : 1)));
  re();
};
A.mvp1 = () => {
  const p = cur().p, v = p.v || sbase(p.k), r = Math.min(4, p.rd || 2), i = XS.p.findIndex((z) => z.k === p.k);
  if (i >= 0 && XS.p[i].v === v && XS.rd === r) XS.p.splice(i, 1);
  else {
    if (i >= 0) XS.p[i].v = v;
    else {
      if (XS.p.length > 11) return toast("동작은 최대 12개예요");
      XS.p.push({ k: p.k, v });
    }
    XS.rd = r;
  }
  save();
  back();
};
A.plone = (k, v, rd) => {
  QU.fr = 1;
  const d = xstr(0, "c", +rd || 2, [k], { [k]: +v || sbase(k) });
  go("player", { id: d.replace(/^x0/, "x" + SET(d).m), mv: [k], vs: [+v || 0], rd: +rd || 2, t: MOVES[k].n, t1: 1 }, { full: 1, up: 1 });
};
const SX = {};
const sst = (p) => {
  const x = SET(p.id), key = x.id + (p.mv ? "~" + p.mv : "");
  const q = SX[key] || (SX[key] = x.q && !p.mv ? x.q.map((z) => ({ ...z })) : (p.mv || x.mv).map((k) => ({ k, v: sbase(k) })));
  if (!q.rd) q.rd = p.rd || x.rd || SRD(x.id);
  const mm = x.gs ? x.m : x.rs ? Math.max(1, Math.round(xsec(q, q.rd, x.rs) / 60)) : setq(q, q.rd);
  return { x, q, mm, s: Math.min(p.s || 0, q.length - 1) };
};
const setq = (q, rd) => Math.max(1, Math.round(rd * q.reduce((s, z) => {
  const t = MOVES[z.k].hold ? z.v : z.v * Stage.rep(z.k);
  return s + (MOVES[z.k].side ? t * 2 + 24 : t + 18);
}, 0) / 60));
const sbod = (k) => MOVES[k].tint.slice(0, 2).map((r, i) => `<b class="s14 sbn"><i class="${i ? "" : "on"}"></i>${RN(r)}</b>`).join("");
const sttl = ({ x, q, mm }) => `<span class="f1"><h1 class="d d28">${x.n}</h1><b class="mut" style="display:block;margin-top:4px">동작 ${q.length}개</b>${wlp(mm)}</span><span class="gs_mn">${x.x && /^x/.test(GS.home(x.id)) ? `<button class="gs_pm" aria-label="시간 줄이기" ${mm <= 5 ? "disabled" : ""} ${a("smm", -1)}>${ic("minus", 22)}</button>` : ""}<span class="nw"><span class="n" style="font-size:56px">${mm}</span><b> 분</b></span>${x.x && /^x/.test(GS.home(x.id)) ? `<button class="gs_pm" aria-label="시간 늘리기" ${mm >= 60 ? "disabled" : ""} ${a("smm", 1)}>${ic("plus", 22)}</button>` : ""}</span>`;
const srows = ({ x, q, s }) => q.map((z, i) => {
  const M = MOVES[z.k], on = i === s;
  return `<div class="srw ${on ? "on" : ""}"><div class="row" style="gap:12px"><button class="row f1" style="gap:14px" aria-pressed="${on}" ${a("sts", i)}><span class="xth">${m3(z.k)}</span><span class="f1"><b>${M.n}</b>${on ? `<span class="s14 mut" style="display:block;margin-top:2px">${CUE[z.k] || ""}</span>` : ""}</span></button>${on ? "" : `<span class="nw" style="text-align:right">${xval(z)}</span>`}</div>${on ? `<div class="row srx"><button class="ib" aria-label="줄이기" ${a("sx", i, -1)}>${ic("minus", 20)}</button><span class="nw" style="min-width:62px;text-align:center"><span class="n" style="font-size:30px">${z.v}</span><b class="s14">${M.hold ? "초" : "회"}${M.side ? "씩" : ""}</b></span><button class="ib" aria-label="늘리기" ${a("sx", i, 1)}>${ic("plus", 20)}</button>${x.x ? `<button class="chip" style="margin-left:auto" ${a("swm", i)}>${ic("repeat", 18)}다른 동작</button>` : ""}</div>` : ""}</div>`;
}).join("");
const xval = (z) => `<span class="n" style="font-size:26px">${z.v}</span><b class="s14">${MOVES[z.k].hold ? "초" : "회"}${MOVES[z.k].side ? "씩" : ""}</b>`;
R.set = (p) => {
  // 계획에 따로 적힌 세트와 동작도 한 가지 설정으로
  if (p.rd || p.mv) p.id = GS.id(GS.of(p.id, p)), delete p.rd, delete p.mv;
  const o = sst(p), k = o.q[o.s].k;
  return `${top_("", hstar(o.x.id, 24))}<div class="stg gs_st"><button class="stp" id="stp" aria-label="동작 크게 보기" ${a("smv")}>${m3(k, "", { live: 1 })}</button><span class="stb" id="stb">${sbod(k)}</span></div><div class="p row" id="sttl" style="margin-top:14px;align-items:flex-end">${sttl(o)}</div><div class="p gs_at" id="sgs">${sgs(o)}</div><div class="p" id="srows" style="margin-top:12px">${srows(o)}</div><div class="p" style="margin-top:18px"><div id="swm">${wmini("w", o.mm)}${wmini("c", o.mm)}</div></div><div style="height:90px"></div><div class="fix">${sfix(p)}</div>`;
};
const sgs = (o) => GS.btn(o.x.id, a("sgs"));
A.sgs = () => {
  const p = cur().p;
  GS.open(p.id, { on: (id) => { p.id = id; GS.plan(p.u, id); }, done: () => sup(0), go: () => A.sbeg() });
};
/** 시간을 5분씩. 로봄이 정한 구성으로 다시 짠다 */
A.smm = (d) => {
  const p = cur().p, k = sst(p).q[sst(p).s].k, m = SET(p.id).m, v = Math.max(5, Math.min(60, +d > 0 ? Math.floor(m / 5) * 5 + 5 : Math.ceil(m / 5) * 5 - 5));
  p.id = xre(p.id, v);
  GS.plan(p.u, p.id);
  p.s = Math.max(0, SET(p.id).mv.indexOf(k));
  sup(SET(p.id).mv[p.s] !== k);
};
const sfix = (p) => {
  const o = sst(p);
  return FX2("str", o.x.id, o.mm, o.q.rd, a("sbeg"));
};
const sup = (sw = 1) => {
  const p = cur().p, o = sst(p), k = o.q[o.s].k, c = $("#stp canvas");
  $("#sttl").innerHTML = sttl(o);
  $("#sgs").innerHTML = sgs(o);
  $("#swm").innerHTML = wmini("w", o.mm) + wmini("c", o.mm);
  $("#app>.fix").innerHTML = sfix(p);
  const e = $("#srows");
  e.innerHTML = srows(o);
  Mv.scan(e);
  if (sw && !(c && c._m && mvk(k) && Mv.swap(c, k))) {
    $("#stp").innerHTML = m3(k, "", { live: 1 });
    Mv.scan($("#stp"));
  }
  if (sw) $("#stb").innerHTML = sbod(k);
};
A.sts = (i) => {
  const p = cur().p;
  if ((p.s || 0) === +i) return A.smv();
  p.s = +i;
  sup();
};
A.smv = () => {
  const o = sst(cur().p), z = o.q[o.s];
  go("mvv", { k: z.k, v: z.v, rd: o.q.rd });
};
A.sx = (i, n) => {
  const p = cur().p, c = GS.of(p.id);
  c.L[i].v = GS.step("v", c.L[i], +n);
  p.id = GS.id(c);
  GS.plan(p.u, p.id);
  sup(0);
};
A.scal = () => {
  const o = sst(cur().p);
  A.stc(o.x.id, o.mm, o.q.rd);
};
A.stc = (id, m, rd) => A.tocal(id, m, "str", rd);
A.sbeg = () => {
  QU.fr = 1;
  const p = cur().p, o = sst(p);
  sgo({ id: o.x.id, m: o.mm, mv: o.q.map((z) => z.k), vs: o.q.map((z) => z.v), rd: o.q.rd, u: p.u });
};
const sgo = (p) => {
  closeSheet();
  toff();
  QU.on = 0;
  const m = p.m || SET(p.id).m || setm(p.id, p.rd, p.mv);
  p.cl = won("c", m) ? 1 : 0;
  if (won("w", m)) return wplay("w", wseq("w", WC.wm, 0, WC.ws), { str: p });
  go("player", p, { full: 1, up: 1 });
};
A.swm = (i) => {
  const x = SET(cur().p.id), k = x.mv[i], z = xpar(x.id), L = xlk(k, x.mv);
  sheet(`<div class="p"><h2 class="h2">${MOVES[k].n} 대신</h2><div class="xsg">${L.map((q) => `<button ${a("swp", i, q)}><span class="xsi">${m3(q)}</span><b class="s14">${MOVES[q].n}</b><span class="s13 mut b" style="display:block">${RN(MOVES[q].tint[0])}</span></button>`).join("")}</div></div>`);
};
A.swp = (i, k) => {
  const p = cur().p, b = p.id, s = p.s, z = xpar(p.id), mv = z.mv.slice();
  if (z.vs.rd) delete z.vs[mv[i]];
  mv[i] = k;
  p.id = xstr(z.m, z.by, z.g, mv, z.vs.rd ? z.vs : {});
  p.s = +i;
  closeSheet();
  sup();
  toast("동작을 변경했어요", () => {
    p.id = b;
    p.s = s;
  });
};
const PL = {};
R.player = (p) => {
  const q = p.wc ? [] : p.mv ? p.mv.map((k, i) => ({ k, v: p.vs && p.vs[i] || (p.id && SET(p.id).q || []).find((z) => z.k === k)?.v || sbase(k) })) : SX[p.id] || SET(p.id).q || SET(p.id).mv.map((k) => ({ k, v: sbase(k) })), st = [];
  if (p.wc) p.q.forEach((z, i) => {
    st.push({ t: "rest", k: z.k, s: i ? 4 : 3, v: z.s });
    st.push({ t: "work", k: z.k, v: z.s, s: Math.max(10, z.s - (i ? 4 : 3)), hd: 1 });
  });
  else {
    // 차례와 쉬는 시간은 운동 설정(gs519.js)의 셈 하나로. 화면에 보인 시간과 실제 진행이 늘 같다
    const c = p.id && SET(p.id).gs, L = c && c.L.map((z) => z.k).join() === q.map((z) => z.k).join() ? c : { o: "c", L: q.map((z) => { const rs = q.length < 2 ? 60 : p.id && SET(p.id).rs || 18; return { k: z.k, v: z.v, n: p.rd || q.rd || SRD(p.id), s: rs, m: rs }; }) };
    st.push(...GS.steps(L));
  }
  if (PL.key !== cur()) {
    const at = p.at && st[p.at] ? p.at : 0, ez = at && p.ez;
    Object.assign(PL, { key: cur(), st: ez ? GS.ease(st, at, ez) : st, ez: { ...ez }, i: at, b: 0, run: true, t0: performance.now(), snd: !S.snoff, said: -1, wt: 0, sec: 0, dm: /* @__PURE__ */ new Set(), rn: /* @__PURE__ */ new Set(), a0: at, wc: p.wc, u: p.u, cl: p.cl });
  }
  if (nw5()) return `<div class="pl9 pl5 k5 st5 wk5 q61pl">${PG5.bk(1, { dist: 10 })}<div class="pl9t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><div id="plr"></div><span class="f1"></span>${p.wc ? "" : `<button class="pl9s ${PL.sl ? "on" : ""}" id="plw" aria-pressed="${!!PL.sl}" ${a("plsl")}>0.5배속</button>`}<button class="ib" id="pls" aria-label="구령" ${a("plsn")} style="opacity:${PL.snd ? 1 : 0.35}">${ic("voice", 24)}</button>${p.wc ? `<button class="pl9s" ${a("wskip")}>건너뛰기</button>` : ""}</div><div class="pl5h"><h1 id="pln"></h1><p id="plq2"></p></div><div id="plb">${plcv((PL.st[PL.i] || st[0]).k)}</div><div class="pl9b"><div class="zst3 q61st"><button class="zsp3 pv" ${a("plm", -1)}></button><div id="plk"></div><button class="zsp3 nx" ${a("plm", 1)}></button></div><div class="q61bt"><div id="plx"></div><button class="k5go" id="plp" ${a("plp")}></button></div></div></div>`;
  return `<div class="pl9"><div class="pl9t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><div id="plr"></div><span class="f1"></span>${p.wc ? `<button class="pl9s" ${a("wskip")}>건너뛰기</button>` : ""}<button class="pl9s ${PL.sl ? "on" : ""}" id="plw" aria-pressed="${!!PL.sl}" ${a("plsl")}>느리게</button><button class="ib" id="pls" aria-label="구령" ${a("plsn")} style="opacity:${PL.snd ? 1 : 0.35}">${ic("voice", 24)}</button></div><div id="plb">${plcv((PL.st[PL.i] || st[0]).k)}</div><div class="pl9b"><h1 id="pln" class="d"></h1><p id="plq2"></p><div id="plk"></div><div id="plx"></div><div class="pl9c"><button class="ib" aria-label="앞 동작" ${a("plm", -1)}><span style="transform:scaleX(-1);display:grid">${ic("skip", 22, 1)}</span></button><button class="btn go" id="plp" ${a("plp")}></button><button class="ib" aria-label="다음 동작" ${a("plm", 1)}>${ic("skip", 22, 1)}</button></div></div></div>`;
};
const plcv = (k) => {
  const q = mvk(k);
  return q ? `<canvas id="plc" data-live data-mvp="${q[0]}" data-mv="${k}" ${q[1] ? "data-fl" : ""} style="width:100%;height:100%"></canvas>` : `<div id="plc" data-wait="${k}" style="width:100%;height:100%">${m3d(k)}</div>`;
};
PL.v = () => {
  const s = PL.st[PL.i] || {};
  return PL.sl && s.t === "work" && !s.hd && !MOVES[s.k].hold ? 0.5 : 1;
};
PL.el = () => PL.run ? (performance.now() - PL.t0) / 1e3 * PL.v() : PL.b;
PL.at = (e) => {
  PL.b = e;
  PL.t0 = performance.now() - e * 1e3 / PL.v();
};
A.plsl = () => {
  const e = PL.el();
  PL.sl = !PL.sl;
  PL.at(e);
  const w = $("#plw");
  w.classList.toggle("on", PL.sl);
  w.setAttribute("aria-pressed", PL.sl);
};
A.pl10 = () => {
  const s = PL.st[PL.i];
  if (s && s.t === "rest") {
    s.s += 10;
    PL.dr = "";
  }
};
A.plgo = () => {
  const s = PL.st[PL.i];
  if (!s || s.t !== "rest") return;
  pltk();
  PL.i++;
  PL.at(0);
  PL.said = -1;
  PL.dr = "";
  if (!PL.run) A.plp();
};
const plnx = () => PL.st.slice(PL.i + 1).find((z) => z.t === "work");
Mn.player = () => {
  plwk();
  cur().stay = () => {
    A.plq();
    return true;
  };
  const c = $("#plc");
  PL.cm = PL.st[PL.i]?.k;
  c._clock = () => {
    const s = PL.st[PL.i];
    return s && s.t === "work" ? PL.el() : s ? PL.el() * 0.8 : 0;
  };
  const tick = () => {
    if (!c.isConnected) return;
    const s = PL.st[PL.i];
    if (!s) return;
    if (PL.wt && performance.now() >= PL.wt) {
      PL.wt = 0;
      PL.at(PL.b);
      PL.run = true;
      PL.dr = "";
    }
    const wt = PL.wt ? Math.ceil((PL.wt - performance.now()) / 1e3) : 0;
    let e = PL.el();
    if (e >= s.s) {
      pltk();
      PL.i++;
      PL.t0 = performance.now();
      PL.b = 0;
      PL.said = -1;
      if (PL.i >= PL.st.length) {
        c._clock = null;
        return plend();
      }
      return tick();
    }
    const M = MOVES[s.k], wk = s.t === "work", rp = Stage.rep(s.k), hd = M.hold || s.hd, cnt = hd ? Math.ceil(s.s - e) : Math.floor(e / rp);
    if (PL.cm !== s.k) {
      PL.cm = s.k;
      if (!(c._m && Mv.swap(c, s.k))) {
        {
          const n = document.createElement("div");
          n.innerHTML = plcv(s.k);
          const q = n.firstChild, ck = c._clock;
          c.replaceWith(q);
          q._clock = ck;
          Mv.scan(q.parentNode);
          Stage.scan(q.parentNode);
          return Mn.player();
        }
      }
    }
    const dk = PL.i + "|" + cnt + PL.run + wt + (wk ? "" : Math.ceil(s.s - e));
    if (PL.dr !== dk) {
      PL.dr = dk;
      const W = PL.st.filter((z) => z.t === "work"), nx = wk ? plnx() : null, al = W.reduce((x, z) => x + z.s, 0), dn = PL.st.slice(0, PL.i).filter((z) => z.t === "work").reduce((x, z) => x + z.s, 0) + (wk ? e : 0), side = /_R$/.test(s.k), fs = !PL.i, box = $(".pl9");
      if (!box) return;
      box.classList.toggle("pl9r", !wk);
      if (nw5()) stp6(box, s, wk);
      $("#pln").textContent = M.n;
      $("#plq2").textContent = wk ? (side ? "반대쪽. " : "") + CU(s.k, PL.wc) : (fs ? "준비" : side ? "이제 반대쪽" : "다음") + (nw5() ? `, ${s.v}${M.hold || PL.wc ? "초" : "회"}` : "");
      $("#plp").innerHTML = PL.run || wt ? ic("pause", 22) + "일시정지" : ic("play", 22, 1) + "계속";
      $("#plr").innerHTML = nw5() ? `<b>${s.N ? N5.nth(s.r, s.N, "세트") : N5.nth(W.indexOf(wk ? s : plnx()) + 1, W.length, "개")}</b>${s.N ? `<i class="st25">${Array.from({ length: s.N }, (_, i) => `<u class="${i < s.r ? "on" : ""}"></u>`).join("")}</i>` : `<i><u style="width:${(dn / al * 100).toFixed(1)}%"></u></i>`}` : `<b>${s.N ? `${s.r} / ${s.N} 세트` : `${W.indexOf(wk ? s : plnx()) + 1} / ${W.length}`}</b><i><u style="width:${(dn / al * 100).toFixed(1)}%"></u></i>`;
      const num = wt || (wk ? hd ? cnt : Math.min(s.v, cnt + 1) : Math.ceil(s.s - e)), pop = PL.nn !== num;
      PL.nn = num;
      $("#plk").innerHTML = `<span class="n ${pop && (PL.run || wt) ? "pop" : ""}">${num}</span><b class="${wk && !wt && !hd ? "gl" : ""}">${wt ? "초 뒤 계속" : wk ? hd ? "초" : "/ " + s.v + "회" : nw5() ? "초 뒤" : "초 뒤 시작"}</b>`;
      const ez = wk && !PL.run && !wt && !PL.wc && PEZ[s.k.replace("_R", "")], X = nw5() && !PL.run && !wt && !PL.wc ? ((q) => ez ? `<div class="q76s">${q("")}<button class="k5go gh q61ez" aria-label="쉬운 동작으로, ${MOVES[ez].n}" ${a("plez")}><small>쉬운 동작</small><b>${MOVES[ez].n}</b></button></div>` : q("종료"))((t) => `<button class="k5go gh q76x" aria-label="종료" ${a("plst")}>${ic("n9st", 22, 1)}${t}</button>`) : nw5() ? ez ? `<button class="k5go gh q61ez" aria-label="쉬운 동작으로, ${MOVES[ez].n}" ${a("plez")}><small>쉬운 동작</small><b>${MOVES[ez].n}</b></button>` : wk ? "" : `<button class="k5go gh" ${a("pl10")}>10초 추가</button>` : ez ? `<div class="pl9g"><button ${a("plez")}>쉬운 동작으로, ${MOVES[ez].n}</button></div>` : wk ? nx ? `<div class="pl9n"><span class="pl9i">${m3(nx.k, "", { wc: PL.wc ? 1 : 0 })}</span><small>다음</small><b>${/_R$/.test(nx.k) && nx.k.replace("_R", "") === s.k ? "반대쪽" : MOVES[nx.k].n}</b><em>${nx.v}${MOVES[nx.k].hold || nx.hd ? "초" : "회"}</em></div>` : '<div class="pl9n"><b>마지막 동작</b></div>' : `<div class="pl9g"><button ${a("pl10")}>10초 추가</button><button ${a("plgo")}>바로 시작</button></div>`;
      if (PL.xx !== X || X && !$("#plx").firstChild) {
        PL.xx = X;
        $("#plx").innerHTML = X;
        Mv.scan($("#plx"));
      }
    }
    // 세는 소리는 화면을 그리는 것과 따로, 늘 본다
    if (PL.said < 0) PL.said = 0, PL.gc = {};
    if (PL.snd) GC.tell(PL.gc || (PL.gc = {}), { i: PL.i, wk, hd: !!hd, e, s: s.s, v: s.v, x: PL.v(), run: PL.run, wt, first: !PL.i, prep: !!PL.wc });
    setTimeout(tick, 60);
  };
  tick();
};
A.plp = () => {
  const s = PL.st[PL.i];
  if (PL.run) {
    PL.b = PL.el();
    PL.run = false;
    Snd.stop();
  } else if (PL.wt) PL.wt = 0;
  else if (s && s.t === "work") PL.wt = performance.now() + 3e3;
  else {
    PL.at(PL.b);
    PL.run = true;
  }
  PL.dr = "";
};
const plon = () => {
  const c = $("#plc");
  return !!(c && c.isConnected && PL.st && PL.st[PL.i]);
}, plhd = () => {
  if (!plon()) return;
  PL.wt = 0;
  if (PL.run) A.plp();
  PL.dr = "";
}, plwk = () => {
  if (PL.lk || !SW.keep || document.hidden || !navigator.wakeLock) return;
  PL.lk = 1;
  navigator.wakeLock.request("screen").then((w) => {
    PL.lk = w;
    w.addEventListener("release", () => {
      PL.lk = 0;
    });
    if (!plon()) w.release();
  }).catch(() => {
    PL.lk = 0;
  });
};
document.addEventListener("visibilitychange", () => document.hidden ? plhd() : plon() && plwk());
addEventListener("pagehide", plhd);
const PEZ = { lunge: "squat", calfb: "calf", slbr: "bridge", sldl: "goodm", sideplank: "plank", pushup: "plank", superm: "birddog", deadbug: "crunch" };
A.plez = () => {
  const s = PL.st[PL.i], o = s && s.k.replace("_R", ""), k = PEZ[o];
  if (!k || PL.wc) return;
  PL.st = GS.ease(PL.st, PL.i - (s.t === "work" ? 1 : 0), { [o]: k });
  PL.ez[o] = k;
  PL.b = 0;
  PL.said = -1;
  PL.wt = performance.now() + 3e3;
  PL.dr = "";
};
const pltk = () => {
  const s = PL.st[PL.i];
  if (!s) return;
  const e = Math.min(s.s, Math.max(0, PL.el()));
  PL.sec += e / PL.v();
  if (s.t === "work" && e >= s.s / 2) {
    PL.dm.add(s.k.replace("_R", ""));
    PL.rn.add(s.r);
  }
}, plend = () => PL.wc ? wend() : pdone();
const stp6 = (box, s, wk) => {
  const b0 = (k) => k.replace("_R", ""), nm = (z) => z.k !== s.k && b0(z.k) === b0(s.k) ? "반대쪽" : MOVES[z.k].n, p = PL.st.slice(0, PL.i).filter((z) => z.t === "work").at(-1), x = wk ? plnx() : 0, L = [["이전", "n9sk", "이전 동작"], ["다음", "n9sk", "다음 동작"]];
  box.querySelectorAll(".q61st .zsp3").forEach((b, j) => {
    const [t, i, l] = L[j], no = j ? wk && !x : !p, k = t + i + no;
    if (b._k === k) return;
    b._k = k;
    b.innerHTML = `<span class="i">${ic(i, 22, i === "check" ? 0 : 1)}</span><b>${t}</b>`;
    b.setAttribute("aria-label", l);
    b.classList.toggle("no", no);
    b.setAttribute("aria-disabled", no);
  });
};
const pls3 = (n) => n < 0 ? PL.st.slice(0, PL.i).some((z) => z.t === "work") : PL.i + (PL.st[PL.i].t === "work" ? 2 : 1) < PL.st.length;
A.plm = (n) => {
  let i;
  const w = PL.st[PL.i].t === "work";
  if (nw5()) {
    const J = PL.j3, e = PL.el();
    if (J && J.k === PL.key && J.n === -n && J.to === PL.i && performance.now() - J.t < 1e4) {
      pltk();
      PL.sec -= J.s;
      PL.i = J.i;
      PL.at(J.e);
      PL.said = -1;
      PL.dr = "";
      PL.j3 = null;
      return;
    }
    if (!pls3(+n)) return;
    PL.j3 = { k: PL.key, n: +n, i: PL.i, e, s: Math.min(PL.st[PL.i].s, Math.max(0, e)) / PL.v(), t: performance.now() };
    setTimeout(() => PL.j3 && (PL.j3.to = PL.i));
  }
  pltk();
  if (+n > 0 && PL.i + (w ? 2 : 1) >= PL.st.length) {
    PL.i = PL.st.length;
    return plend();
  }
  i = +n > 0 ? w ? PL.i + 2 : PL.i + 1 : w ? PL.i - 2 : PL.i - 1;
  i = Math.max(0, Math.min(PL.st.length - 1, i));
  if (PL.st[i].t === "rest") i++;
  PL.i = i;
  PL.t0 = performance.now();
  PL.b = 0;
  PL.said = -1;
  PL.dr = "";
};
A.plsn = () => {
  PL.snd = !PL.snd;
  S.snoff = PL.snd ? 0 : 1;
  save();
  Snd.stop();
  $("#pls").style.opacity = PL.snd ? 1 : 0.35;
  toast(PL.snd ? "구령을 켰어요" : "구령을 껐어요");
};
A.plq = () => {
  if (PL.run) A.plp();
  dlg(`<b class="s20">멈췄어요</b><div class="row" style="margin-top:20px"><button class="btn gh" ${a("plst")}>종료</button><button class="btn go" ${a("plct")}>계속</button></div>`);
};
A.plct = () => {
  closeSheet();
  if (!PL.run) A.plp();
};
R.pdone = (p) => !p.n ? `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div style="height:230px;margin-bottom:22px">${m3(QU.re && QU.re.p.wc ? QU.re.p.q[0].k : p.id ? SET(p.id).mv[0] : "breath", "", { live: 1 })}</div><div class="p" style="text-align:center"><h1 class="d d34">${p.id ? SET(p.id).n : QU.re && QU.re.p.t || ""}</h1></div><div class="fix"><button class="btn gh" ${a("back")}>끝</button>${QU.re ? `<button class="btn go" ${a("pagn")}>${ic("play", 20, 1)}이어 하기</button>` : ""}</div>` : `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="pd9" id="pd9"></div><div class="p" style="text-align:center;margin-top:16px"><h1 class="d d34">잘했어요</h1><p class="b mut" style="margin-top:8px">${p.s != null && p.s < 60 ? p.s + "초" : p.m + "분"}, 동작 ${p.n}개</p>${p.id ? qask() + feels() : ""}</div><div class="fix"><button class="btn" ${a("back")}>끝</button></div>`;
Mn.pdone = () => {
  const h = $("#pd9");
  if (!h || h.firstChild) return;
  const id = cur().p.id, L = PL.dm && PL.dm.size ? [...PL.dm] : id ? SET(id).mv : [], on = new Set(L.flatMap((k) => (MOVES[k] && MOVES[k].tint || []).slice(0, 2)).map((t) => M9K[t] || t));
  M90.body(h, { on: M90.muscles.map((m) => m.k).filter((k) => on.has(k)) });
};
