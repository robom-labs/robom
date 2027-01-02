Object.assign(CUE, { armsw: "두 팔을 귀 옆까지 크게", openarm: "두 팔을 옆으로 활짝, 다시 앞으로", twist: "골반은 앞을 보고 가슴만 돌려요", hipcir: "허리에 손을 얹고 골반으로 큰 원", ankle: "발끝을 멀리, 다시 몸쪽으로", buttk: "뒤꿈치가 엉덩이에 닿게 가볍게", highk: "무릎을 배꼽 높이까지", lungetw: "앉은 채로 앞다리 쪽으로 돌려요", sidelg: "엉덩이를 뒤로, 한쪽 다리는 쭉", legsd: "기둥을 짚고 좌우로 크게", hipopen: "무릎을 들어 바깥으로 활짝", hamsw: "발끝을 들고 상체를 숙였다 일어나요", walk: "숨이 가라앉을 때까지 천천히", calfst: "뒤꿈치를 바닥에 꾹", soleus: "뒷무릎을 굽히고 뒤꿈치는 바닥에", hamst: "등을 펴고 엉덩이를 뒤로", hipflx: "한 팔을 위로, 골반을 앞으로", fig4: "발목을 무릎에 얹고 앉듯이", sidebd: "손끝을 멀리, 옆으로 길게", chestst: "두 팔을 뒤로 뻗고 가슴을 앞으로", fold: "무릎을 살짝 굽히고 상체를 아래로", breath: "코로 들이쉬고 입으로 길게 내쉬어요" });
const CU = (k, w) => k === "walk" && w !== "c" ? "팔을 흔들며 가볍게" : CUE[k] || CUE[k.replace("_R", "")] || "";
const WC = S.wc || (S.wc = { w: 1, wm: 5, c: 1, cm: 5, ws: 0, cs: 0 });
const WK = { w: "준비운동", c: "마무리운동" };
const SG = { up: "몸 데우기", mob: "관절 풀기", act: "근육 깨우기", pot: "속도 올리기", low: "숨 가라앉히기", str: "근육 늘리기", br: "깊은 호흡" };
if (typeof MOVES !== "undefined" && MOVES.run) MOVES.run.n = "제자리 달리기";
Object.assign(CUE, { run: "제자리에서 발을 낮게, 가볍게", calf: CUE.calf || "뒤꿈치를 높이 들었다 천천히", armdrv: CUE.armdrv || "팔꿈치를 접고 뒤로 당겨요" });
const W7 = { w5: "mob ankle 15,hipcir 30,hipopen 15|up run 30,squat 40|act legswing 15,lungetw 15,calf 25|pot buttk 25,highk 30", w10: "mob ankle 20,hipcir 35,twist 35,armsw 40,hipopen 20|up run 40,squat 40,sidelg 30|act legswing 20,legsd 20,lungetw 20,calf 30,toe 20|pot run 40,buttk 30,highk 30,run 30", w15: "mob ankle 20,hipcir 35,twist 35,armsw 35,openarm 35,hipopen 20,hamsw 30|up run 60,squat 50,sidelg 50|act legswing 20,legsd 20,lungetw 25,sideleg 20,calf 40,toe 20,calfb 30|pot run 45,buttk 35,highk 35,armdrv 25,run 60", f5: "mob ankle 15,hipcir 30|up run 30,squat 40|act legswing 15,lungetw 15,calf 25|pot buttk 30,highk 30,run 25", f10: "mob ankle 20,hipcir 35,hipopen 20|up run 40,squat 40,sidelg 30|act legswing 20,legsd 20,lungetw 20,calf 30,toe 20|pot run 45,buttk 35,highk 35,armdrv 20,highk 30,run 40", f15: "mob ankle 20,hipcir 35,twist 35,armsw 35,hipopen 20,hamsw 30|up run 60,squat 50,sidelg 50|act legswing 20,legsd 20,lungetw 25,sideleg 20,calf 40,toe 20,calfb 30|pot run 45,buttk 35,highk 35,armdrv 25,buttk 15,highk 20,run 60", c5: "low calf 25,armsw 25|str calfst 28,quadst 28,hamst 28,hipflx 28|br breath 26", c10: "low calf 30,armsw 30,twist 20|str calfst 30,soleus 25,quadst 30,hamst 30,hipflx 30,fig4 30,innst 25,sidebd 20,chestst 30|br breath 50", c15: "low calf 40,armsw 30,twist 30|str calfst 30,soleus 25,quadst 30,hamst 30,hipflx 30,fig4 30,innst 25,sidebd 20,chestst 30,fold 30,calfst 30,hamst 30,hipflx 30,fig4 30|br breath 60" };
const endh = () => {
  const o = QU.log.at(-1), s = o && o.k === "run" && Run.sg && Run.sg.at(-1);
  return !!s && !/^[ewxl]$/.test(s.c) && !/^(편하게|조깅|천천히|걷기|휴식)/.test(s.n || "");
};
const E7 = { lungetw: ["squat", 2], sidelg: ["armdrv", 2], calfb: ["calf", 1] }, w7q = (k) => {
  const o = [], ez = k[0] !== "c" && typeof sdn === "function" && sdn() < 4;
  for (const g of (ez ? W7[k].replace(/(lungetw|sidelg|calfb) (\d+)/g, (_, x, s) => `${E7[x][0]} ${s * (MOVES[x].side ? 2 : 1)}`) : W7[k]).split("|")) {
    const i = g.indexOf(" "), n = g.slice(0, i);
    for (const e of g.slice(i + 1).split(",")) {
      const [id, s] = e.split(" ");
      if (!mvk(id)) return null;
      o.push({ k: id, s: +s, g: n });
      if (MOVES[id].side) o.push({ k: id + "_R", s: +s, g: n });
    }
  }
  return o;
};
const WP = { up: ["walk", "march", "armdrv"], mob: ["ankle", "hipcir", "legswing", "twist", "hipopen", "hamsw", "armsw", "openarm", "goodm", "toe"], act: ["squat", "lungetw", "calf", "sidelg", "sideleg", "lunge", "bandw", "calfb"], pot: ["buttk", "highk", "armdrv"], str: ["calfst", "quadst", "hamst", "hipflx", "fig4", "soleus", "sidebd", "chestst", "fold"], soft: ["goodm", "legswing", "calf", "twist"] };
const wpc = (k) => (mvk(k) || [""])[0];
function wseq(k, min, fast, seed = 0) {
  if (!document.querySelector("#app.wide")) {
    const z = W7[(k === "w" && fast ? "f" : k) + min], q = z && w7q((k === "w" && fast ? "f" : k) + min);
    if (q) {
      if (k === "c" && endh()) {
        const j = q.findIndex((x) => x.k === "armsw");
        if (j > 0) {
          const [z2] = q.splice(j, 1);
          q.unshift({ ...z2, k: "run", ez: 1 });
        }
      }
      return q;
    }
  }
  const tot = min * 60, o = [], put = (id, s, g) => {
    const M = MOVES[id], p = o.at(-1);
    if (p && wpc(p.k) === wpc(id)) {
      p.s += Math.round(s / (M.side ? 2 : 1));
      return;
    }
    if (M.side) o.push({ k: id, s: Math.round(s / 2), g }, { k: id + "_R", s: Math.round(s / 2), g });
    else o.push({ k: id, s: Math.round(s), g });
  };
  const own = (L) => L.filter((x, i) => mvk(x) && L.findIndex((y) => wpc(y) === wpc(x)) === i), turn = (L, keep = 0) => {
    const h = L.slice(0, keep), t = L.slice(keep);
    return h.concat(t.map((_, i) => t[(i + seed) % t.length]));
  };
  const fill = (L, b, per, g, keep = 0, most = 2) => {
    L = own(L);
    if (!L.length) return b;
    const q = turn(L, keep), n = Math.max(1, Math.min(L.length > 1 ? L.length * most : 1, Math.round(b / per))), c = n < L.length ? L.filter((x) => q.slice(0, n).includes(x)) : null;
    for (let i = 0; i < n; i++) put(c ? c[i] : L[i % L.length], b / n, g);
    return 0;
  };
  const calm = (b, g) => {
    const n = Math.max(1, Math.round(b / 100)), w = mvk("walk") ? "walk" : "march", m = own(["walk", "march", "breath"]).filter((x) => wpc(x) !== wpc(w) && (g === "low" || x !== "breath"))[0] || (g === "low" ? "" : "armdrv");
    if (n < 2 || !m) return put(w, b, g);
    const c = 30 * (n - 1);
    for (let i = 0; i < n; i++) {
      if (i) put(m, 30, g);
      put(w, (b - c) / n, g);
    }
  };
  if (k === "w") {
    const sh = fast ? [0.2, 0.36, 0.2, 0.24] : [0.26, 0.4, 0.2, 0.14];
    calm(tot * sh[0], "up");
    const L = WP.mob;
    fill(L, tot * sh[1], min > 5 ? 46 : 40, "mob", min > 5 ? 2 : 1);
    fill(WP.act, tot * sh[2], 36, "act", 1);
    fill(WP.pot, tot * sh[3], min > 5 ? 32 : 21, "pot", 9, 4);
  } else {
    if (k === "c") calm({ 5: 60, 10: 150, 15: 240 }[min] || tot * 0.22, "low");
    else {
      calm(Math.min(90, tot * 0.12), "up");
      fill(WP.mob, tot * 0.3, 42, "mob", 1);
    }
    const br = min > 5 ? 40 : 24;
    let left = tot - br - o.reduce((a2, x) => a2 + x.s, 0), L = own(WP.str);
    if (L.length < 4) L = own([...L, ...WP.soft]);
    const two = (x) => MOVES[x].side ? 56 : 30, q = turn(L, 3), n0 = left, c = [];
    let s = 0;
    while (c.length < 40 && s + two(q[c.length % q.length]) * 0.5 <= n0) {
      s += two(q[c.length % q.length]);
      c.push(q[c.length % q.length]);
    }
    const one = c.length <= q.length ? L.filter((x) => c.includes(x)) : c;
    for (const id of one) put(id, two(id) * left / s, "str");
    put("breath", br, "br");
  }
  return o;
}
const wuniq = (q) => {
  const z = /* @__PURE__ */ new Set();
  return q.filter((x) => !/_R$/.test(x.k) && !z.has(x.k) && z.add(x.k));
}, wrows = (q) => q.filter((x) => !/_R$/.test(x.k)), wfast = (n) => n && n !== "자유 러닝" ? ["f", "h", "t"].includes(lib(n).g) : false;
const wstrip = (q, h = 74) => `<div class="hs" style="gap:8px;margin:0 -20px;padding:0 20px">${wuniq(q).map((x) => `<span style="width:${h * 0.86}px;height:${h}px;flex:none;background:var(--sf);border-radius:min(16px,var(--r));overflow:hidden">${m3(x.k, "", { pad: 1.12 })}</span>`).join("")}</div>`;
function wrow(k, name) {
  return `<div style="padding:12px 0;border-top:1px solid var(--line)">${wmini(k)}</div>`;
}
const wsh = (m) => m != null && m <= 10, won = (k, m) => wsh(m) ? !!WC["h" + k] : !!WC[k], wadd = (m) => (won("w", m) ? WC.wm : 0) + (won("c", m) ? WC.cm : 0);
const wln = (sm = null) => [won("w", sm) && "준비 " + WC.wm + "분", won("c", sm) && "마무리 " + WC.cm + "분"].filter(Boolean).join(", "), wlp = (sm = null) => wln(sm) ? `<p class="zba">${wln(sm)}</p>` : "";
const wall = (m, sm = null) => {
  const z = wadd(sm);
  return m ? `<small>모두 ${hm(m + z)}</small>` : z ? `<small>앞뒤로 ${z}분</small>` : "";
};
const wmini = (k, sm = null) => `<div class="row wmi"><b>${WK[k]}</b><div class="sg3 f1">${[[0, "없음"], [5, "5분"], [10, "10분"], [15, "15분"]].map(([n, t]) => {
  const on = n ? won(k, sm) && WC[k + "m"] === n : !won(k, sm);
  return `<button class="${on ? "on" : ""}" aria-pressed="${!!on}" ${a("wmi", k, n, wsh(sm) ? 1 : 0)}>${t}</button>`;
}).join("")}</div></div>`;
A.wmi = (k, n, s) => {
  WC[(+s ? "h" : "") + k] = +n ? 1 : 0;
  if (+n) WC[k + "m"] = +n;
  wsv();
  if ($("#hubx")) hredo();
  else wkeep();
};
const W3 = [5, 10, 15], wpick = (v, act, ...x) => `<div class="row" style="gap:8px">${W3.map((n) => `<button class="chip ${v === n ? "on" : ""}" style="flex:1;height:52px;justify-content:center" aria-pressed="${v === n}" ${a(act, ...x, n)}><span class="n" style="font-size:24px">${n}</span><b class="s14" style="margin-left:2px">분</b></button>`).join("")}</div>`;
const wsv = () => {
  S.wc = WC;
  save();
};
const wkeep = () => {
  const xs = $$("#view .hs").map((e) => e.scrollLeft);
  re();
  $$("#view .hs").forEach((e, i) => e.scrollLeft = xs[i] || 0);
};
A.wcm = (k, n) => {
  WC[k + "m"] = +n;
  wsv();
  if (WS.on && $(".sh")) wsheet();
  else wkeep();
};
for (const k of ["wm", "cm"]) if (!W3.includes(WC[k])) WC[k] = 5;
const WS = { on: false };
A.wcs = (k, name) => {
  WS.k = k;
  WS.n = typeof name === "string" ? name : "";
  WS.on = true;
  wsheet();
};
function wsheet() {
  const k = WS.k, m = WC[k + "m"], had = !!$(".sh");
  sheet(`<div class="p"><h2 class="h2" style="margin:0 0 14px">${WK[k]}</h2>${wpick(m, "wcm", k)}<button class="btn go" style="width:100%;margin-top:16px" ${a("wgo", k)}>${ic("play", 20, 1)}따라 하기</button></div>`);
  if (had) $(".sh").style.animation = "none";
}
const wlist = (q) => wrows(q).map((x, i, L) => `${!i || L[i - 1].g !== x.g ? `<div class="row" style="margin:${i ? 22 : 18}px 0 2px"><b class="f1 s14" style="color:var(--act)">${SG[x.g]}</b><b class="s14 mut">${((v) => v % 2 ? `${(v - 1) / 2 ? (v - 1) / 2 + "분 " : ""}30초` : v / 2 + "분")(Math.max(1, Math.round(q.filter((z) => z.g === x.g).reduce((a2, z) => a2 + z.s, 0) / 30)))}</b></div>` : ""}<div class="li" style="min-height:76px;gap:14px"><span style="width:66px;height:66px;flex:none;background:var(--sf);border-radius:min(16px,var(--r));overflow:hidden">${m3(x.k, "", { pad: 1.12 })}</span><span class="f1"><b>${MOVES[x.k].n}</b><br><span class="s14 mut">${CU(x.k, x.g === "low" ? "c" : "w")}</span></span><span class="nw" style="text-align:right"><span class="n" style="font-size:22px">${x.s}</span><span class="s13 mut b">초${MOVES[x.k].side ? "씩" : ""}</span></span></div>`).join("");
A.wcx = (k) => {
  WC[k + "s"] = (WC[k + "s"] + 1) % 9;
  wsv();
  if ($(".sh")) wsheet();
  else re();
};
A.wgo = (k) => {
  const n = WS.n;
  WS.on = false;
  closeSheet();
  wplay(k, wseq(k, WC[k + "m"], wfast(n), WC[k + "s"]));
};
const wplay = (k, q, next) => {
  WS.next = next || null;
  go("player", { wc: k, q, t: WK[k] }, { full: 1, up: 1 });
};
const _cs = closeSheet;
const QU = { on: 0, log: [], c: 0, ask: null, fr: 0 };
const qrun = (u) => {
  const x = Plan.find(u)[2];
  x.k === "str" ? go("player", { id: x.id, m: x.m, mv: x.mv, rd: x.rd, u, cl: QU.c, ...(x.at && x.at.id === x.id ? { at: x.at.i, ez: x.at.ez } : {}) }, { full: 1, up: 1 }) : _bg({ n: x.id, m: x.m, u });
};
function qgo() {
  const x = lft()[0], sm = qsm();
  if (!x) return;
  if (x.k === "run" && Run.lq && Run.lq(qgo)) return;
  closeSheet();
  toff();
  WS.on = false;
  Object.assign(QU, { on: 1, log: [], c: won("c", sm) ? 1 : 0 });
  if (won("w", sm)) return wplay("w", wseq("w", WC.wm, x.k === "run" && wfast(x.id), WC.ws), { q: x.u });
  qrun(x.u);
}
A.goit = (u) => {
  const f = Plan.find(u);
  if (f[2].k !== "str" && Run.lq && Run.lq(() => A.goit(u))) return;
  if (f[2].jm != null) {
    closeSheet();
    toff();
    WS.on = false;
    Object.assign(QU, { on: 1, log: [], c: 0 });
    return qrun(u);
  }
  dcut(u);
  dput(TODAY, f[2], 1);
  Plan.save();
  qgo();
};
const _b0 = Run.begin.bind(Run), _bg = (o) => REAL.hand && REAL.hand(o) || _b0(Run.lx ? Run.lx(o) : o);
Run.begin = (o) => {
  closeSheet();
  toff();
  WS.on = false;
  QU.on = 0;
  if (WC.w && !o.wd) return wplay("w", wseq("w", WC.wm, wfast(o.n), WC.ws), o);
  _bg(o);
};
A.wskip = () => {
  Snd.stop();
  pltk();
  wend();
};
const qpush = (n, p) => {
  stack.push({ n, p, full: 1 });
  paint("up");
};
const qlft = () => lft().filter((x) => !QU.log.some((o) => o.pu === x.u));
const qstep = (o) => {
  QU.log.push(o);
  if (QU.on && qlft().length && !o.cut) {
    qpush("qnext", {});
    cur().stay = () => {
      A.qstop();
      return true;
    };
    return;
  }
  qcool();
};
const qcool = () => {
  const o = QU.log.at(-1);
  if (QU.c && (!o.cut || o.k === "str")) return wplay("c", wseq("c", QU.cm || WC.cm, 0, WC.cs), { end: 1 });
  qend();
};
// 앱이 달리기 하나를 맡은 줄: 끝 화면(거리, 느낌)은 앱이 이미 보여 줬다.
const qapp = () => {
  const L = QU.log.filter((o) => o.k === "run" || o.c);
  return L.length === 1 && !!L[0].app;
};
const qend = () => {
  const L0 = QU.log, L = L0.filter((o2) => o2.k === "run" || o2.c), o = L.at(-1) || L0.at(-1);
  QU.on = QU.cm = 0;
  wcback();
  if (!o) return;
  if (qapp()) return $(".pl9,.qn25") ? paint("up") : void 0;
  QU.fd = 0;
  L.length > 1 ? qpush("qdone", { L: L.slice() }) : o.k === "run" ? qpush("rdone", {}) : qpush("pdone", { s: o.s, m: o.m, n: o.c, id: o.id, add: o.all && o.all.s >= 60 });
};
A.pagn = () => {
  const r = QU.re;
  stack.pop();
  if (!r) return paint("up");
  if (r.on) {
    QU.on = 1;
    QU.log = QU.log.filter((o) => o.k === "run" || o.c);
  }
  WS.next = null;
  go("player", r.p, { full: 1, up: 1 });
};
A.qgo = () => {
  const z = Plan.find(qlft()[0].u);
  if (z && z[2].k !== "str" && Run.lq && Run.lq(A.qgo, 1)) return;
  stack.pop();
  qrun(qlft()[0].u);
};
A.qstop = () => {
  stack.pop();
  qcool();
};
const wadn = () => {
  const w = S.wu || (S.wu = {});
  w[TODAY] = Math.round((w[TODAY] || 0) + PL.sec);
  PL.sec = 0;
  save();
};
const wend = () => {
  const k = PL.wc, one = k === "c" && WS.next && qapp(), nx = one ? null : WS.next, e0 = PL.sec;
  wadn();
  PL.sec = e0;
  if (!nx) QU.re = { p: cur().p };
  PL.key = null;
  stack.pop();
  WS.next = null;
  if (k === "w" && nx) return nx.q ? qrun(nx.q) : nx.str ? go("player", nx.str, { full: 1, up: 1 }) : _bg(nx);
  if (k === "c" && nx) return qend();
  if (one) {
    QU.on = QU.cm = 0;
    wcback();
  }
  qpush("pdone", { s: Math.round(PL.sec), m: Math.round(PL.sec / 60), n: PL.dm.size });
};
A.rend = () => {
  const o = Run.o, e = Run.e, cut = e < 60, n = o.n === FREE_ ? FREE_ : o.n;
  if (cut && H222.sw && !document.querySelector("#app.wide")) bak9(H222.sw);
  H222.sw = null;
  if (!cut) {
    const n7 = document.querySelector("#app.wide") ? 0 : nm7(o), pl = o.u && Plan.find(o.u), z = dlog("run", n, Math.max(1, Math.round(e / 60)), o.u);
    if (n7 && (!z.src || z.src === "one")) {
      z.n = z.nn = n7.n;
      if (n === FREE_) z.fr = 1;
    }
    z.dk = +Run.km.toFixed(2);
    Plan.save();
    Run.lu = z.u;
    qas("run", Math.max(1, Math.round(e / 60)), z.src === "p" || o.u);
  }
  if (!QU.on) Object.assign(QU, { log: [], c: WC.c });
  Run.quiet();
  closeSheet();
  stack.pop();
  qstep({ k: "run", u: cut ? "" : Run.lu, id: n, n: document.querySelector("#app.wide") ? n === FREE_ && o.g ? o.g[0] + " 달리기" : n : nm7(o).n, m: Math.round(e / 60), km: Run.km, cut: cut || e <= 120 && !QU.on });
};
/** 헬스 하나를 적는다. at: 멈춘 자리(이어 할 차례), w: 지금 한 것 { st: 차례표, a0: 시작한 차례, dm: 동작들, rn: 세트 번호들, ez: 쉬운 동작으로 바꾼 것 }.
 *  나눠 해도 기록은 하나(571). sum: 오늘 이 운동에서 한 것 모두, was: 합칠 앞 기록의 번호. 휴대폰과 PC가 같이 쓴다 */
const slog = (id, m, u, e, at, w) => {
  const y = tfind("str", id);
  let f = u && Plan.find(u);
  if (!f || f[2].done) f = y && Plan.find(y.u);
  const p = f && !f[2].done && f[2], o = p && tdl().find((x) => x.pf === p.u && x.done), s = e + (o ? o.ss || 0 : 0), T = Math.max(1, Math.round(s / 60)), all = (k) => [...new Set([...(o && o[k] || []), ...w[k]])], dm = all("dm"), rn = all("rn"), sum = { s: Math.round(s), c: dm.length, rd: o ? Math.max(1, rn.length) : GS.did(rn, w.st.slice(0, w.a0)) }, put = (x) => {
    x.did = T;
    x.ss = s;
    if (s < 60) x.sc = Math.round(s);
    else delete x.sc;
  };
  if (p && (at || e < p.m * 30)) {
    const x = o || Plan.mk("str", id, p.m);
    x.done = 1;
    x.pf = p.u;
    if (p.nn) x.n = x.nn = p.nn;
    put(x);
    Object.assign(x, { dm, rn });
    if (!o) (Plan.d[TODAY] = tdl()).push(x);
    if (at) {
      p.m0 = p.at && p.at.id === p.id && p.m0 || p.m;
      p.at = { id: p.id, i: w.st[at].o ?? at, ...(w.ez && Object.keys(w.ez).length ? { ez: w.ez } : {}) };
      p.m = GS.left(w.st, at);
      if (p.src === "p9") p.hd = 1;
    }
    dsrt(TODAY);
    Plan.save();
    return { z: x, left: p.u, sum };
  }
  const z = dlog("str", id, m, u);
  if (o) Plan.d[TODAY] = Plan.d[TODAY].filter((x) => x !== o);
  if (z.at && z.at.id === z.id) z.m = z.m0 || z.m;
  delete z.at;
  delete z.m0;
  put(z);
  Plan.save();
  return { z, sum, was: o && o.u };
};
const pdone = (at) => {
  const e = PL.sec, c = PL.dm.size, cut = !c, m = Math.max(1, Math.round(e / 60)), id = cur().p.id;
  let lu = "", pu = "", all;
  if (PL.snd && c) Snd.play("g_done");
  QU.re = { p: cur().p, on: QU.on };
  if (id && !cut) {
    const { z, left, sum, was } = slog(id, m, PL.u, e, at, PL);
    all = { ...sum, was };
    lu = z.u;
    pu = left || "";
    qas("str", m, z.src === "p" || PL.u || left);
  }
  if (!QU.on) Object.assign(QU, { log: [], c: PL.cl });
  if (at && e < 120) QU.c = 0;
  PL.key = null;
  stack.pop();
  qstep({ k: "str", u: lu, pu, id, n: id ? SET(id).n : "", m, c, rd: GS.did(PL.rn, PL.st.slice(0, PL.a0)), s: Math.round(e), cut, all });
};
A.plst = () => {
  closeSheet();
  Snd.stop();
  if (!PL.wc && PL.st[PL.i]) {
    const at = GS.stop(PL.st, PL.i, PL.el());
    pltk();
    if (PL.dm.size) return pdone(at);
  }
  if (PL.wc) {
    pltk();
    wadn();
  }
  PL.key = null;
  stack.pop();
  if (QU.on && QU.log.length || PL.wc === "c" && WS.next && QU.log.length) {
    WS.next = null;
    return qend();
  }
  QU.on = 0;
  wcback();
  paint("up");
};
const qtx = (o) => o.k === "run" ? `${o.km.toFixed(2)}km, ${o.m}분` : `${o.s < 60 ? o.s + "초" : o.m + "분"}, 동작 ${o.c}개`;
R.qnext = () => {
  const o = QU.log.at(-1), L = qlft(), x = L[0];
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="p" style="padding-top:4px"><div class="qok"><span>${ic("check", 18)}</span><b class="el">${o.n}</b><small>${qtx(o)}</small></div></div><div class="qst">${m3(x.k === "str" ? hreel(x)[0] : "run", "", { live: 1 })}</div><div class="p" style="text-align:center"><b class="mut">다음은</b><h1 class="d d34" style="margin-top:2px">${x.n}</h1><p class="b mut" style="margin-top:6px">${hm(x.m)}, ${x.k === "str" ? hsub2(x) : phr(lib(x.id))}</p>${L[1] ? `<p class="s14 b mut" style="margin-top:10px">그다음 ${L[1].n} ${hm(L[1].m)}</p>` : ""}</div><div class="fix"><button class="btn gh" ${a("qstop")}>종료</button><button class="btn go" ${a("qgo")}>${ic("play", 22, 1)}계속</button></div>`;
};
R.qdone = ({ L }) => {
  const l = lft(), r = L.some((o) => o.k === "run");
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="qst qd9" style="height:28vh">${m3("stand", "", { live: 1 })}</div><div class="p"><h1 class="d d34" style="text-align:center">${l.length ? "여기까지 잘했어요" : "완료"}</h1><div style="margin-top:16px">${L.map((o) => `<div class="hln" style="margin-top:8px"><span class="hli">${dpic({ k: o.k, id: o.id, m: Math.max(o.k === "run" ? lib(o.id).a : 5, o.m) }, 52)}</span><span class="f1"><b class="el qdn7" data-g="${o.k !== "run" ? "s" : ((f) => f ? T9.g9(f[2]) : "")(o.u && Plan.find(o.u))}" style="display:block">${o.n}</b><span class="s14 mut">${qtx(o)}</span></span><span class="hok">${ic("check", 20)}</span></div>`).join("")}</div>${l.length ? `<p class="s14 b mut" style="margin-top:12px;text-align:center">${l[0].n}${l.length > 1 ? ` 말고도 ${l.length - 1}개` : ""}, 오늘 할 것에 남아 있어요</p>` : ""}${qask()}${L.at(-1).app && L.at(-1).fl != null ? "" : feels()}</div><div style="height:100px"></div><div class="fix">${r ? `<button class="btn gh" ${a("torec")}>피드에 게시</button>` : ""}<button class="btn" ${a("rsv")}>저장</button></div>`;
};
