Object.assign(CUE, { armsw: "팔을 귀 옆까지 시원하게", openarm: "가슴을 활짝, 다시 앞으로 모으고", twist: "골반은 앞을 보고 가슴만 돌려요", hipcir: "허리에 손, 엉덩이로 큰 원", ankle: "발끝을 멀리, 다시 몸쪽으로", buttk: "뒤꿈치가 엉덩이에 닿게 가볍게", highk: "무릎을 배꼽 높이까지", lungetw: "앉은 채로 앞다리 쪽으로 돌려요", sidelg: "엉덩이를 뒤로, 한쪽 다리는 쭉", legsd: "벽을 짚고 좌우로 툭툭", hipopen: "무릎을 들어 바깥으로 활짝", hamsw: "발끝을 들고 두 손으로 쓸어 올려요", walk: "숨이 가라앉을 때까지 천천히", calfst: "뒤꿈치를 바닥에 꾹", soleus: "뒷무릎을 굽혀 발목 위까지", hamst: "등을 펴고 엉덩이를 뒤로", hipflx: "엉덩이에 힘, 골반을 앞으로", fig4: "발목을 무릎에 얹고 앉듯이", sidebd: "손끝을 멀리, 옆으로 길게", chestst: "뒤에서 깍지 끼고 가슴을 앞으로", fold: "무릎은 살짝 굽히고 툭 떨어뜨려요", breath: "코로 크게, 입으로 길게" });
const CU = (k, w) => k === "walk" && w !== "c" ? "팔을 흔들며 가볍게" : CUE[k] || CUE[k.replace("_R", "")] || "";
const WC = S.wc || (S.wc = { w: 1, wm: 5, c: 1, cm: 5, ws: 0, cs: 0 });
const WK = { w: "준비운동", c: "마무리운동" };
const SG = { up: "몸 데우기", mob: "관절 풀기", act: "근육 깨우기", pot: "속도 올리기", low: "숨 가라앉히기", str: "근육 늘리기", br: "깊은 호흡" };
const WP = { up: ["walk", "march", "armdrv"], mob: ["ankle", "hipcir", "legswing", "twist", "hipopen", "hamsw", "armsw", "openarm", "goodm", "toe"], act: ["squat", "lungetw", "calf", "sidelg", "sideleg", "lunge", "bandw", "calfb"], pot: ["buttk", "highk", "armdrv"], str: ["calfst", "quadst", "hamst", "hipflx", "fig4", "soleus", "sidebd", "chestst", "fold"], soft: ["goodm", "legswing", "calf", "twist"] };
const wpc = (k) => (mvk(k) || [""])[0];
function wseq(k, min, fast, seed = 0) {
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
}, wrows = (q) => q.filter((x) => !/_R$/.test(x.k)), wfast = (n) => n && n !== "자유 달리기" ? ["f", "h", "t"].includes(lib(n).g) : false;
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
  x.k === "str" ? go("player", { id: x.id, m: x.m, mv: x.mv, rd: x.rd, u }, { full: 1, up: 1 }) : _bg({ n: x.id, m: x.m, u });
};
function qgo() {
  const x = lft()[0], sm = qsm();
  if (!x) return;
  closeSheet();
  toff();
  WS.on = false;
  Object.assign(QU, { on: 1, log: [], c: won("c", sm) ? 1 : 0 });
  if (won("w", sm)) return wplay("w", wseq("w", WC.wm, x.k === "run" && wfast(x.id), WC.ws), { q: x.u });
  qrun(x.u);
}
A.goit = (u) => {
  const f = Plan.find(u);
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
const _bg = Run.begin.bind(Run);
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
  if (QU.c && (!o.cut || o.k === "str")) return wplay("c", wseq("c", WC.cm, 0, WC.cs), { end: 1 });
  qend();
};
const qend = () => {
  const L0 = QU.log, L = L0.filter((o2) => o2.k === "run" || o2.c), o = L.at(-1) || L0.at(-1);
  QU.on = 0;
  wcback();
  if (!o) return;
  QU.fd = 0;
  L.length > 1 ? qpush("qdone", { L: L.slice() }) : o.k === "run" ? qpush("rdone", {}) : qpush("pdone", { s: o.s, m: o.m, n: o.c, id: o.id });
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
  const k = PL.wc, nx = WS.next, e0 = PL.sec;
  wadn();
  PL.sec = e0;
  if (!nx) QU.re = { p: cur().p };
  PL.key = null;
  stack.pop();
  WS.next = null;
  if (k === "w" && nx) return nx.q ? qrun(nx.q) : nx.str ? go("player", nx.str, { full: 1, up: 1 }) : _bg(nx);
  if (k === "c" && nx) return qend();
  qpush("pdone", { s: Math.round(PL.sec), m: Math.round(PL.sec / 60), n: PL.dm.size });
};
A.rend = () => {
  const o = Run.o, e = Run.e, cut = e < 60, n = o.n === FREE_ ? FREE_ : o.n;
  if (!cut) {
    const z = dlog("run", n, Math.max(1, Math.round(e / 60)), o.u);
    z.dk = +Run.km.toFixed(2);
    Plan.save();
    Run.lu = z.u;
    qas("run", Math.max(1, Math.round(e / 60)), z.src === "p" || o.u);
  }
  if (!QU.on) Object.assign(QU, { log: [], c: WC.c });
  Run.quiet();
  closeSheet();
  stack.pop();
  qstep({ k: "run", u: cut ? "" : Run.lu, id: n, n: n === FREE_ && o.g ? o.g[0] + " 달리기" : n, m: Math.round(e / 60), km: Run.km, cut: cut || e <= 120 && !QU.on });
};
const slog = (id, m, u, e) => {
  const y = tfind("str", id);
  let f = u && Plan.find(u);
  if (!f || f[2].done) f = y && Plan.find(y.u);
  if (f && !f[2].done && e < f[2].m * 30) {
    const x = Plan.mk("str", id, f[2].m);
    x.done = 1;
    x.did = m;
    (Plan.d[TODAY] = tdl()).push(x);
    dsrt(TODAY);
    if (e < 60) x.sc = Math.round(e);
    Plan.save();
    return { z: x, left: f[2].u };
  }
  const z = dlog("str", id, m, u);
  if (e < 60) z.sc = Math.round(e);
  else delete z.sc;
  Plan.save();
  return { z };
};
const pdone = () => {
  const e = PL.sec, c = PL.dm.size, cut = !c, m = Math.max(1, Math.round(e / 60)), id = cur().p.id;
  let lu = "", pu = "";
  if (PL.snd && c) Snd.play("g_done");
  QU.re = { p: cur().p, on: QU.on };
  if (id && !cut) {
    const { z, left } = slog(id, m, PL.u, e);
    lu = z.u;
    pu = left || "";
    qas("str", m, z.src === "p" || PL.u || left);
  }
  if (!QU.on) Object.assign(QU, { log: [], c: PL.cl });
  PL.key = null;
  stack.pop();
  qstep({ k: "str", u: lu, pu, id, n: id ? SET(id).n : "", m, c, s: Math.round(e), cut });
};
A.plst = () => {
  closeSheet();
  Snd.stop();
  if (!PL.wc && PL.st[PL.i]) {
    pltk();
    if (PL.dm.size) return pdone();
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
const qtx = (o) => o.k === "run" ? `${o.km.toFixed(2)}km, ${o.m}분` : `${o.s < 60 ? o.s + "초" : o.m + "분"}, ${o.c}가지`;
R.qnext = () => {
  const o = QU.log.at(-1), L = qlft(), x = L[0];
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="p" style="padding-top:4px"><div class="qok"><span>${ic("check", 18)}</span><b class="el">${o.n}</b><small>${qtx(o)}</small></div></div><div class="qst">${m3(x.k === "str" ? hreel(x)[0] : "run", "", { live: 1 })}</div><div class="p" style="text-align:center"><b class="mut">다음은</b><h1 class="d d34" style="margin-top:2px">${x.n}</h1><p class="b mut" style="margin-top:6px">${hm(x.m)}, ${x.k === "str" ? hsub2(x) : phr(lib(x.id))}</p>${L[1] ? `<p class="s14 b mut" style="margin-top:10px">그다음 ${L[1].n} ${hm(L[1].m)}</p>` : ""}</div><div class="fix"><button class="btn gh" ${a("qstop")}>끝내기</button><button class="btn go" ${a("qgo")}>${ic("play", 22, 1)}계속</button></div>`;
};
R.qdone = ({ L }) => {
  const l = lft(), r = L.some((o) => o.k === "run");
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button></div><div class="qst" style="height:28vh">${m3("stand", "", { live: 1 })}</div><div class="p"><h1 class="d d34" style="text-align:center">${l.length ? "여기까지 잘했어요" : "완료"}</h1><div style="margin-top:16px">${L.map((o) => `<div class="hln" style="margin-top:8px"><span class="hli">${dpic({ k: o.k, id: o.id, m: Math.max(o.k === "run" ? lib(o.id).a : 5, o.m) }, 52)}</span><span class="f1"><b class="el" style="display:block">${o.n}</b><span class="s14 mut">${qtx(o)}</span></span><span class="hok">${ic("check", 20)}</span></div>`).join("")}</div>${l.length ? `<p class="s14 b mut" style="margin-top:12px;text-align:center">${l[0].n}${l.length > 1 ? ` 말고도 ${l.length - 1}개` : ""}, 오늘 할 것에 남아 있어요</p>` : ""}${qask()}${feels()}</div><div style="height:100px"></div><div class="fix">${r ? `<button class="btn gh" ${a("torec")}>피드에 올리기</button>` : ""}<button class="btn" ${a("rsv")}>저장</button></div>`;
};
