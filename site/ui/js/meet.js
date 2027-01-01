const PP = [], pv = (i, s) => fav_("p" + i % 7, s, PP[i % 7][0]).replace("background:var(--sf)", `background:color-mix(in srgb,${PP[i % 7][1]} var(--pm,19%),var(--bg))`);
const cph_ = 0;
const STK = [["run", "러너", ["출발", "숨차요", "완주!", "물 좀", "오늘 쉬어요", "같이 뛰어요", "비 와요", "최고!"]], ["off", "회사원", ["퇴근!", "야근이에요", "회의 중", "월급날", "네 알겠습니다", "커피 수혈", "월요일", "연차 냈어요"]], ["home", "백수", ["방금 일어났어요", "시간 많아요", "산책 갈까요", "라면 먹는 중", "할 일 없어요", "면접 봤어요", "이불 속이에요", "내일부터 할게요"]], ["old", "어르신", ["좋은 아침이에요", "건강이 최고", "수고했어요", "무릎 조심해요", "밥은 먹었어요?", "천천히 가요", "고마워요", "허허허"]], ["mz", "요즘 사람", ["오운완", "인정", "대박", "가보자고", "현타 왔어요", "셀카 각", "텐션 업", "칼답"]], ["nerd", "러닝 덕후", ["신발 또 샀어요", "기록 봤어요?", "풀코스 접수!", "카본화 못 참지", "메달 모아요", "새벽 4시", "심박 180", "발톱 빠졌어요"]]];
const cph = (n) => (COURSES.find((c) => c.n.startsWith(n) && c.ph) || {}).ph || "img/runner.webp";
const JM = [];
const TKR = [];
const MS = {};
const FD = [];
const jmof = (x) => {
  const o = JM.findIndex((z) => !z.off && z.room === x.id);
  return o >= 0 || /^[jnr]\d/.test(x.id) ? o : JM.findIndex((z) => !z.off && !z.room && x.ph && z.p === x.ph);
};
const bl = (i) => (S.blk || []).includes(+i) && i !== "me", mem = (x) => {
  const q = JM[jmof(x)], n = Math.max(1, x.c);
  if (x.w) return [-1, ...x.w];
  const o = [-1];
  if (q && /^[jnr]\d/.test(x.id)) return [-1, ...q.w];
  for (const m of [...(MS[x.id] || []).map((z) => z[0]), ...q ? q.w : [], 0, 1, 2, 3, 4, 5, 6]) if (typeof m === "number" && !o.includes(m) && o.length < Math.min(n, 8)) o.push(m);
  return o;
};
const jroom = (i) => {
  const x = JM[i];
  let q = TKR.find((z) => z.id === x.room) || TKR.find((z) => !/^[jnr]\d/.test(z.id) && z.ph === x.p), nw = 0;
  if (!q) {
    q = { id: "j" + i, n: x.n, ph: x.p, l: "", t: "방금", u: 0, c: x.w.length + 1 };
    TKR.unshift(q);
    MS[q.id] = [];
    nw = 1;
  }
  x.room = q.id;
  return nw;
};
const MT = { t: "jm", d: -1, liked: {}, joined: {}, vote: null };
R.meet = (p) => {
  if (p.t) {
    MT.t = p.t;
    delete p.t;
  }
  const un = TKR.reduce((s, x) => s + x.u, 0);
  return `<div class="hero" style="padding-bottom:${MT.t === "jm" ? 18 : 12}px"><div class="row" style="padding-right:12px;height:58px"><div class="seg f1">${[["jm", "정모"], ["talk", "톡"], ["feed", "피드"]].map(([k, n]) => `<button class="${MT.t === k ? "on" : ""}" ${a("mt", k)}>${n}${k === "talk" && un ? `<span class="n" style="font-size:13px;background:#ff6a52;color:#1a0906;border-radius:9px;padding:2px 6px;margin-left:3px;vertical-align:8px">${un}</span>` : ""}</button>`).join("")}</div><button class="ib" aria-label="${{ jm: "정모 만들기", talk: "새 톡방", feed: "게시" }[MT.t]}" style="background:var(--btn);color:var(--onbtn)" ${a({ jm: "mkjm", talk: "newt", feed: "postk" }[MT.t])}>${ic("plus", 24)}</button></div>${MT.t === "jm" ? jmHead() : ""}</div>${{ jm: jmB, talk: tkB, feed: fdB }[MT.t]()}`;
};
A.mt = (k) => {
  MT.t = k;
  cur().y = 0;
  paint("up");
};
function jmHead() {
  return `<div class="hs" style="gap:6px;margin-top:8px"><button class="chip ${MT.d < 0 ? "on" : ""}" style="height:58px;border-radius:min(18px,var(--r))" ${a("jd", -1)}>전체</button>${Array.from({ length: 10 }, (_, i) => {
    const d = dadd(T0, i), n = JM.filter((x) => x.d === i && !x.off).length, on = MT.d === i;
    return `<button class="col" style="width:46px;height:58px;flex:none;align-items:center;justify-content:center;border-radius:min(18px,var(--r));${on ? "background:var(--btn);color:var(--onbtn)" : ""}" ${a("jd", i)} aria-label="${md(d)} 정모 ${n}개"><span class="s13 b" style="opacity:.8">${i ? WD[d.getDay()] : "오늘"}</span><span class="n" style="font-size:22px">${d.getDate()}</span><i style="width:5px;height:5px;border-radius:3px;margin-top:3px;background:${n ? "var(--ac)" : "transparent"}"></i></button>`;
  }).join("")}</div>`;
}
A.jd = (i) => {
  MT.d = +i;
  const x = $(".hero .hs").scrollLeft;
  re();
  $(".hero .hs").scrollLeft = x;
};
const jt = (t) => {
  const [h, m] = t.split(":");
  return hh(+h) + (+m ? ` ${+m}분` : "");
};
const jnt = (t) => {
  if (!N5.ph()) return 0;
  const [h, m] = t.split(":"), s = SUNT[T0.getMonth()], v = +h + (+m || 0) / 60;
  return v < s[0] || v >= s[1];
};
const jwc = (d, t) => {
  if (REAL.jwc) return REAL.jwc();
  const H = +t.split(":")[0], w = W.find((q) => q.day === d && q.H === H);
  if (w) {
    const r2 = w.sn || w.mm;
    return `<span class="jwc ${r2 ? "on" : ""}">${r2 ? gi("drop", 17) : ic(jnt(t) ? "moon" : "sun", 17)}${w.t}°${r2 ? ` ${w.sn ? "눈" : "비"}` : ""}</span>`;
  }
  const z = D10[d];
  if (!z || d < 2) return "";
  const c = z[H < 12 ? 2 : 3], r = "rnx".includes(c[0]);
  return `<span class="jwc ${r ? "on" : ""}">${r ? gi("drop", 17) : ic(jnt(t) ? "moon" : "sun", 17)}${H < 12 ? z[4] : z[5]}°${r ? ` ${c[0] === "n" ? "눈" : "비"}` : ""}</span>`;
};
function jmB() {
  const L = JM.map((x, i) => ({ ...x, i })).filter((x) => !x.off && (MT.d < 0 || x.d === MT.d)).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1));
  let last = -1;
  return `<div class="p" style="padding-top:4px">${L.map((x) => {
    const d = dadd(T0, x.d), me = MT.joined[x.i], k = x.w.length + (me ? 1 : 0), h = x.d !== last ? `<h2 class="d d20" style="margin:${last < 0 ? 2 : 22}px 0 10px">${x.d === 0 ? "오늘" : x.d === 1 ? "내일" : md(d) + " " + WD[d.getDay()] + "요일"}</h2>` : "";
    last = x.d;
    return `${h}<div class="card" style="border-radius:var(--r);overflow:hidden;background:var(--sf);margin-bottom:14px;position:relative"><button style="display:block;width:100%" ${a("go", "jm", JSON.stringify({ i: x.i }))}><span style="display:block;height:150px;position:relative"><img src="${cph(x.p)}" alt="${x.p}" style="width:100%;height:100%;object-fit:cover;display:block"><span style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.0) 30%,rgba(8,12,20,.7))"></span><span style="position:absolute;left:16px;bottom:10px;right:16px;color:#fff;display:flex;align-items:flex-end;gap:10px"><b class="s20 el f1" style="display:block">${jt(x.t)}, ${x.p}</b>${jwc(x.d, x.t)}</span></span><span class="row" style="padding:14px 16px 0"><span class="f1"><b class="el" style="display:block;font-size:17px">${x.n}</b><span class="s14 mut el" style="display:block;margin-top:2px">${x.G && x.G.length > 1 ? `${x.G.length}개 조로 나눠 뛰어요` : `1km에 ${x.pc}`}</span></span><span class="nw b"><span class="n" style="font-size:28px">${x.km}</span>km</span></span></button><div class="row" style="padding:10px 12px 12px 16px"><span class="row f1" style="gap:0">${x.w.slice(0, me ? 2 : 4).map((w, j) => `<span style="margin-left:${j ? -10 : 0}px;border-radius:50%;border:2px solid var(--sf)">${pv(w, 34)}</span>`).join("")}<span class="s14 mut b" style="margin-left:8px;white-space:nowrap">${k}명 가요</span></span>${me ? `<span class="row b s14" style="gap:4px;color:var(--ok)">${ic("check", 18)}${x.mine ? "내 정모" : "참가 중"}</span>${x.mine ? "" : `<button class="btn sm" style="background:var(--bg);color:var(--ink)" ${a("join", x.i)}>취소</button>`}` : `<button class="btn sm" ${a("join", x.i)}>참가</button>`}</div></div>`;
  }).join("") || `<div style="text-align:center;padding:50px 0"><b class="s20">이날은 아직 없어요</b><button class="btn" style="margin-top:18px" ${a("mkjm")}>정모 만들기</button></div>`}</div>`;
}
const jcal = (i, on) => {
  const u = "j" + i, y0 = Object.values(Plan.d).flat().find((y) => y.u === u);
  if (y0 && y0.done && !document.querySelector("#app.wide")) return;
  const sw0 = Object.values(Plan.d).some((L) => L.some((y) => y.u === u && y.sw)), mv0 = (Object.values(Plan.d).flat().find((y) => y.u === u) || {}).mv;
  for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((y) => y.u !== u);
  const x = JM[i];
  if (on && x && !x.off && document.querySelector("#app.wide")) {
    const g = (x.G || [x])[0], m = Math.max(10, Math.round((g.km || x.km) * (typeof g.pc === "number" ? g.pc : 360) / 300) * 5), k = iso(dadd(T0, x.d)), y = Plan.mk("run", FREE_, m, "j");
    Object.assign(y, { u, n: x.n, jm: +i, jk: g.km || x.km });
    if (sw0) y.sw = 1;
    if (mv0) y.mv = mv0;
    if (y0 && y0.jb) y.jb = y0.jb;
    (Plan.d[k] = Plan.d[k] || []).push(y);
  }
  Plan.save();
};
const jrn = (i) => {
  if (!document.querySelector("#app.wide")) return [];
  const k = iso(dadd(T0, JM[i].d));
  return (Plan.d[k] || []).filter((x) => x.k === "run" && !x.done && !x.lost && !x.sk && x.jm == null && !rday(x));
};
const jsp9 = (n) => /인터벌|템포|언덕|\d+ ?k?m \d+개|트랙 훈련|페이스 맞/.test(n), jhd9 = (i) => {
  const x = JM[i], g = (x.G || [x])[0];
  return (g.km || x.km) * (typeof g.pc === "number" ? g.pc : 360) / 60 >= 75 || /롱런|하프/.test(x.n) || jsp9(x.n);
}, jto9 = (x, k, jh) => {
  const p = T9.pr9(x.pid);
  if (!p) return null;
  const e = p.lv ? T9.ks7(p, x.wk)[6] : T9.kn(T9.mon(k), 6), L = [], hot = (q) => q === k ? jh : T9.runs(q, x.u).some(T9.hot);
  for (let q = T9.kn(k, 1); q <= e; q = T9.kn(q, 1)) if (q > TODAY && !T9.runs(q, x.u).length && !(jh && q === T9.kn(k, 1)) && !(p.off && q >= p.off[0] && q < p.off[1]) && !RACES.some((r) => !r.nd && r.d === q && S.races.includes(r.n))) L.push(q);
  return L.find((q) => !hot(T9.kn(q, -1)) && !hot(T9.kn(q, 1))) || L[0] || null;
};
const jmvk = (i) => {
  const k = iso(dadd(T0, JM[i].d)), x = jrn(i).find((x2) => x2.src === "p" && (x2.must || isHd(x2)) || x2.src === "p9" && !x2.race && !x2.mid && T9.hot(x2));
  if (!x || isHd(x) && /인터벌|템포|언덕/.test(JM[i].n)) return null;
  if (x.src === "p9" && (x.lg ? jhd9(i) : jsp9(JM[i].n))) return null;
  const to = x.src === "p9" ? jto9(x, k, jhd9(i)) : HM.safe(x, k);
  return to ? [x, to] : null;
}, josa = (n) => {
  const c = (n.charCodeAt(n.length - 1) - 44032) % 28;
  return c > 0 ? "은" : "는";
};
A.join = (i, sw) => {
  sw = typeof sw === "string" ? sw : "";
  const o = !MT.joined[i], go_in = () => {
    MT.joined[i] = true;
    jcal(i, 1);
    return jroom(i);
  };
  if (o) {
    const L = jrn(i), k2 = iso(dadd(T0, JM[i].d));
    if (L.length && !sw) return sheet(`<div class="p"><h2 class="d d24">${dnm(k2)} 러닝</h2><div class="col" style="gap:10px;margin:16px 0">${L.map((x) => `<div class="row" style="gap:12px">${EZ.til(EZ.kx(x), 46)}<b class="f1">${x.n}</b><b>${hm(x.m)}</b></div>`).join("")}<div class="row" style="gap:12px">${EZ.til("j", 46)}<span class="f1"><b style="display:block">${jt(JM[i].t)} 정모</b><span class="s14 mut">${JM[i].n}</span></span><b>${JM[i].km === "자유" ? "" : JM[i].km + "km"}</b></div></div><div class="col" style="gap:10px">${((z) => z ? `<button class="btn go" ${a("join", i, "mv")}>${z[0].n}${josa(z[0].n)} ${dnm(z[1])}로</button><button class="btn gh"` : '<button class="btn go"')(jmvk(i))} ${a("join", i, "sw")}>정모로 바꾸기</button><button class="btn gh" ${a("join", i, "both")}>둘 다</button></div></div>`);
    const sn = JSON.stringify([Plan.d, PR.dl || {}]), T = TKR.length;
    if ($(".sh")) closeSheet();
    const mz = sw === "mv" && jmvk(i);
    let ms = "", mv9 = null;
    if (mz) {
      const y = mz[0];
      if (y.src === "p9") {
        mv9 = [y.u, JSON.stringify(y), k2];
        T9.put9(y.u, mz[1]);
        ms = `참가했어요. ${y.n}${josa(y.n)} ${dnm(mz[1])}로`;
      } else ms = mvto(y.u, mz[1]).say;
      L.filter((x) => x !== mz[0]).forEach((x) => mvout(x.u));
    }
    window.ML5 && ML5.kp && ML5.kp();
    if (sw === "sw") L.forEach((x) => mvout(x.u));
    const nw = go_in();
    const w0_ = (() => {
      const p = T9.on9();
      if (!p || sw || L.length) return 0;
      return !T9.ks7(p, Math.max(0, p.W.findIndex((_, q2) => T9.ks7(p, q2).includes(k2)))).some((d) => (Plan.d[d] || []).some((x) => x.src === "p9"));
    })();
    if (sw === "sw" || w0_ || mv9) {
      const q2 = (Plan.d[k2] || []).find((y) => y.u === "j" + i);
      if (q2) {
        q2.sw = 1;
        if (mv9) q2.mv = mv9;
        Plan.save();
      }
    }
    dref();
    re();
    return toast(mz ? ms : (document.querySelector("#app.wide") ? hwarn : (q2) => q2)(sw === "sw" ? `${L[0].n} 대신 정모` : nw ? "참가했어요. 톡방이 열렸어요" : "참가했어요", k2), () => {
      MT.joined[i] = false;
      const [d, l] = JSON.parse(sn);
      Plan.d = d;
      PR.dl = l;
      Plan.save();
      if (TKR.length > T) {
        const z = TKR.findIndex((z2) => z2.id === "j" + i);
        if (z >= 0) TKR.splice(z, 1);
      }
      re();
    });
  }
  MT.joined[i] = false;
  const s0 = JSON.stringify(Plan.d), m0 = (Object.values(Plan.d).flat().find((y) => y.u === "j" + i) || {}).mv, sw1 = Object.values(Plan.d).some((L) => L.some((y) => y.u === "j" + i && y.sw));
  jcal(i, 0);
  if (m0 && m0[2] >= TODAY) {
    const f = Plan.find(m0[0]);
    if (f && !f[2].done) {
      Plan.d[f[0]] = Plan.d[f[0]].filter((y) => y !== f[2]);
      (Plan.d[m0[2]] = Plan.d[m0[2]] || []).push(JSON.parse(m0[1]));
      Plan.save();
    }
  }
  if (sw1 && T9.on9()) T9.fill9(T9.on9());
  const k = TKR.findIndex((z) => z.id === "j" + i), q = k >= 0 ? TKR.splice(k, 1)[0] : null;
  re();
  toast("참가를 취소했어요", () => {
    if (q) TKR.unshift(q);
    MT.joined[i] = true;
    jroom(i);
    Plan.d = JSON.parse(s0);
    Plan.save();
    re();
  });
};
A.jdel = (i) => {
  const x = JM[i], k = TKR.findIndex((z) => z.id === x.room), q = k >= 0 ? TKR.splice(k, 1)[0] : null;
  x.off = 1;
  jcal(i, 0);
  stack = [{ n: "meet", p: {} }];
  paint("");
  toast("정모를 삭제했어요", () => {
    x.off = 0;
    jcal(i, 1);
    if (q) TKR.unshift(q);
  });
};
R.jm = ({ i }) => {
  const x = JM[i], d = dadd(T0, x.d), me = MT.joined[i], c = COURSES.find((z) => z.n.startsWith(x.p) && z.ph);
  return `<div style="position:relative;height:320px;margin-top:-14px"><img src="${cph(x.p)}" alt="${x.p}" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.35),transparent 30%,rgba(8,12,20,.72))"></div><button class="ib" aria-label="뒤로" style="position:absolute;left:12px;top:16px;background:var(--bg)" ${a("back")}>${ic("back", 24)}</button><div style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff"><b>${md(d)} ${WD[d.getDay()]}요일 ${jt(x.t)}</b><h1 class="d d34" style="color:#fff;margin-top:4px">${x.n}</h1></div></div><div class="p"><div class="row" style="margin-top:20px">${[["거리", x.km + "km"], x.G && x.G.length > 1 ? ["나눠 달리기", x.G.length + "개 조"] : ["1km에", x.pc], ["가는 사람", `${x.w.length + (me ? 1 : 0)} / ${x.mx}명`]].map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><br><b class="s20">${v}</b></div>`).join("")}</div>${x.G && x.G.length > 1 ? `<div style="margin-top:20px">${x.G.map((g, q) => `<div class="li" style="min-height:54px"><b style="width:44px;color:var(--act)">${q + 1}조</b><span class="f1"><span class="n" style="font-size:26px">${g.km}</span><b> km</b></span><b>1km에 ${pcs(g.pc)}</b></div>`).join("")}</div>` : ""}<div style="margin-top:22px;position:relative;height:180px;border-radius:var(--r);overflow:hidden;background:var(--sf)">${jmap(x.at || (JP.find((z) => x.p.startsWith(z[0].split(" ")[0])) || [0, c ? c.a : HERE[0], c ? c.g : HERE[1]]).slice(1), 350, 180)}<b style="position:absolute;left:10px;bottom:10px;background:var(--bg);color:var(--ink);border-radius:14px;padding:9px 14px;box-shadow:var(--sh)">${x.p}${x.sp ? ", " + esc(x.sp) : ""}</b></div>${c ? `<button class="row" style="width:100%;margin-top:12px;background:var(--sf);border-radius:var(--r);padding:10px 16px 10px 10px" ${a("go", "crs", JSON.stringify({ i: COURSES.indexOf(c) }))}><span style="width:84px;height:76px;padding:10px;flex:none">${rline(c.p, "var(--ac)", 5)}</span><span class="f1"><b>${x.p}</b><br><span class="s14 mut">코스 보기</span></span>${ic("right")}</button>` : ""}<div class="sec"><h2>참가자</h2><div class="hs" style="margin:0 -20px;gap:16px">${(me ? [-1, ...x.w] : x.w).map((w) => `<div style="text-align:center;flex:none">${w < 0 ? fav_("me", 58, ME.n) : pv(w, 58)}<b class="s14" style="display:block;margin-top:6px">${w < 0 ? ME.n : PP[w % 7][0]}</b>${(x.mine ? w < 0 : w === x.w[0]) ? '<span class="s13 mut b">방장</span>' : ""}</div>`).join("")}</div></div></div><div style="height:100px"></div><div class="fix">${me ? `<button class="btn gh" ${a(x.mine ? "jdel" : "join", i)}>${x.mine ? "삭제" : "참가 취소"}</button>${x.mine ? `<button class="btn gh" ${a("jed", i)}>수정</button>` : ""}<button class="btn" ${a("go", "room", JSON.stringify({ id: x.room || "mw" }), "full")}>${ic("chat", 20)}톡방</button>` : `<button class="btn go" ${a("join", i)}>참가</button>`}</div>`;
};
const NJ = {};
const JP = [];
A.jed = (i) => {
  const x = JM[i];
  Object.assign(NJ, { p: x.p, at: (x.at || [HERE[0], HERE[1]]).slice(), sp: x.sp || "", d: x.d, t: x.t, G: (x.G || [{ km: x.km, pc: 390 }]).map((g) => ({ ...g })), mx: x.mx, n: x.an ? "" : x.n, ed: +i });
  go("mkjm", {}, { full: 1, up: 1 });
};
A.mkjm = (pl) => {
  const q = typeof pl === "string" ? pl : "", c = COURSES.find((x) => x.n === q), j = q && JP.find((x) => q.startsWith(x[0]));
  Object.assign(NJ, { p: q || "", at: c ? c.p[0].slice() : j ? j.slice(1) : HERE.slice(), sp: "", d: 1, t: "20:00", G: [{ km: 5, pc: 390 }], mx: 10, n: "", ed: null });
  go("mkjm", {}, { full: 1, up: 1 });
};
const pcs = (v) => `${Math.floor(v / 60)}분${v % 60 ? ` ${v % 60}초` : ""}`;
const jwx = (d, t) => {
  const h = +t.split(":")[0], w = W.find((q) => q.day === d && q.H === h);
  if (!w) return "";
  return `<div class="row b" style="gap:8px;margin:10px 4px 0;color:${w.mm ? "var(--act)" : "var(--mut)"}">${w.mm ? gi("drop", 18) : ic(jnt(t) ? "moon" : "sun", 18)}<span>${w.t}°</span><span>${w.mm ? `비 ${w.mm}mm` : `비 ${w.pp}%`}</span></div>`;
};
R.mkjm = () => {
  const d = dadd(T0, NJ.d), sm = (l, f, ...x) => `<button class="ib" style="width:44px;height:44px;touch-action:manipulation" data-hold aria-label="${l}" ${a(f, ...x)}>${ic(/줄/.test(l) ? "minus" : "plus", 18)}</button>`;
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1">${NJ.ed != null ? "정모 수정" : "새 정모"}</b></div>
<button class="p" style="display:block;width:100%;margin-top:4px" ${a("njm")}><span style="display:block;position:relative;height:190px;border-radius:var(--r);overflow:hidden;background:var(--sf)">${jmap(NJ.at, 350, 190)}<span class="row" style="position:absolute;left:10px;right:10px;bottom:10px;height:56px;border-radius:min(18px,var(--r));background:var(--bg);color:var(--ink);padding:0 14px;box-shadow:var(--sh)"><span class="f1" style="min-width:0"><b class="el" style="display:block">${NJ.p}</b>${NJ.sp ? `<span class="s14 mut el" style="display:block">${esc(NJ.sp)}</span>` : ""}</span><b class="s14" style="color:var(--act)">바꾸기</b></span></span></button>
<b class="p" style="display:block;margin:22px 0 8px">언제</b><div class="hs" style="gap:4px">${Array.from({ length: 14 }, (_, i) => dadd(T0, i)).map((q, i) => `<button class="col" style="width:50px;height:58px;flex:none;align-items:center;justify-content:center;border-radius:min(18px,var(--r));${NJ.d === i ? "background:var(--btn);color:var(--onbtn)" : "background:var(--sf)"}" ${a("nj", "d", i)}><span class="s13">${i ? WD[q.getDay()] : "오늘"}</span><span class="n" style="font-size:22px">${q.getDate()}</span></button>`).join("")}</div>
<div class="p"><button class="row" style="width:100%;margin-top:10px;background:var(--sf);border-radius:min(20px,var(--r));height:60px;padding:0 16px" ${a("njts")}><b class="f1 nw">${md(d)} (${WD[d.getDay()]})</b><b class="nw s20">${jt(NJ.t)}</b>${ic("down", 20)}</button>${jwx(NJ.d, NJ.t)}
<div class="row" style="margin:24px 0 8px"><b class="f1">거리와 페이스</b>${NJ.G.length < 4 ? `<button class="chip" style="height:44px" ${a("njg")}>${ic("plus", 16)}조 추가</button>` : ""}</div>
${NJ.G.map((g, i) => `<div style="background:var(--sf);border-radius:min(20px,var(--r));padding:6px 8px 6px 16px;margin-bottom:8px"><div class="row" style="gap:0"><b class="s14 f1" style="color:var(--act)">${NJ.G.length > 1 ? i + 1 + "조" : "다 같이"}</b>${NJ.G.length > 1 ? `<button class="s14 b mut" style="height:44px;padding:0 10px" ${a("njx", i)}>삭제</button>` : '<span style="height:34px"></span>'}</div><div class="row" style="gap:0"><span class="mut b s14 f1">거리</span>${sm("거리 줄이기", "njk", i, -1)}<span style="min-width:92px;text-align:center"><span class="n" id="gk${i}" style="font-size:28px">${g.km}</span><b> km</b></span>${sm("거리 늘리기", "njk", i, 1)}</div><div class="row" style="gap:0"><span class="mut b s14 f1">1km에</span>${sm("페이스 줄이기", "njc", i, -1)}<b id="gc${i}" style="min-width:92px;text-align:center">${pcs(g.pc)}</b>${sm("페이스 늘리기", "njc", i, 1)}</div></div>`).join("")}
<div class="row" style="margin-top:14px;background:var(--sf);border-radius:min(20px,var(--r));height:60px;padding:0 8px 0 16px"><b class="f1">정원</b>${sm("인원 줄이기", "njp", -1)}<b id="gmx" style="min-width:92px;text-align:center">${NJ.mx}명</b>${sm("인원 늘리기", "njp", 1)}</div>
<input id="njn" aria-label="정모 이름" placeholder="정모 이름 (선택)" maxlength="24" value="${esc(NJ.n)}" style="width:100%;height:56px;border-radius:min(20px,var(--r));background:var(--sf);padding:0 16px;margin-top:10px"></div><div style="height:110px"></div><div class="fix"><button class="btn go" ${a("njgo")}>${NJ.ed != null ? "저장" : "정모 만들기"}</button></div>`;
};
let jz = 0, pinS = (s = 44) => `<svg width="${s}" height="${s * 1.25}" viewBox="0 0 40 50" style="display:block;filter:drop-shadow(0 4px 5px rgba(10,14,24,.4))"><path d="M20 49C20 49 37 31 37 18.500A17 17 0 0 0 3 18.500C3 31 20 49 20 49Z" fill="#ff4a34" stroke="#fff" stroke-width="3"/>${N5.ph() ? '<path d="M14.500 28.500V9.500h12.500l-3 4.700 3 4.700H14.500" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M12.500 19l5 5 10-10.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'}</svg>`;
let jmap = 0;
Mn.mkjm = () => {
  $("#njn").oninput = (e) => NJ.n = e.target.value;
};
A.njm = () => {
  NJ.q = "";
  go("pinm", {}, { full: 1, up: 1 });
};
R.pinm = () => {
  const z = jz(NJ.at);
  return `<div style="position:absolute;inset:0;overflow:hidden;background:#e9efe6"><div id="pm" style="position:absolute;left:0;top:0;width:1000px;height:1300px;touch-action:none"><img src="${mimg(z)}" width="1000" height="1300" alt="네이버 지도" draggable="false" style="max-width:none;display:block;user-select:none">${medot(z)}</div><span id="pmp" style="position:absolute;left:50%;top:44%;transform:translate(-50%,-100%);pointer-events:none">${pinS(52)}</span>
<div style="position:absolute;left:12px;right:12px;top:calc(var(--tp) + 6px)"><div class="row" style="gap:8px"><button class="ib" aria-label="뒤로" style="width:48px;height:48px;background:var(--bg);color:var(--ink);box-shadow:var(--sh)" ${a("back")}>${ic("back", 24)}</button><div class="row f1" style="background:var(--bg);color:var(--ink);border-radius:24px;height:48px;padding:0 14px;gap:8px;box-shadow:var(--sh);min-width:0">${ic("search", 20)}<input id="pmq" class="f1" style="height:48px;min-width:0" aria-label="장소 찾기" placeholder="역, 공원, 코스 이름"></div></div><div id="pml" style="background:var(--bg);color:var(--ink);border-radius:20px;margin-top:8px;box-shadow:var(--sh);overflow:hidden"></div></div>
<div style="position:absolute;left:0;right:0;bottom:0;background:var(--bg);color:var(--ink);border-radius:24px 24px 0 0;box-shadow:0 -6px 24px rgba(10,14,24,.14);padding:18px 20px max(20px,env(safe-area-inset-bottom))"><button class="ib" aria-label="내 위치로" style="position:absolute;right:16px;top:-62px;width:48px;height:48px;background:var(--bg);box-shadow:var(--sh)" ${a("pmh")}>${ic("locate")}</button><b class="s20" id="pmn">${NJ.p}</b><input id="pms" aria-label="자세한 자리" placeholder="자세한 자리 (편의점 앞, 2번 출구)" maxlength="24" value="${esc(NJ.sp)}" style="width:100%;height:52px;border-radius:min(18px,var(--r));background:var(--sf);padding:0 16px;margin:12px 0"><button class="btn go" style="width:100%" ${a("pmok")}>이 장소로 설정</button></div></div>`;
};
Mn.pinm = (v) => {
  const m = $("#pm"), w = v.clientWidth, h = v.clientHeight, z = jz(NJ.at), J = PJ[z];
  let X, Y;
  const near = () => {
    const px = w / 2 - X, py = h * 0.44 - Y, la = (Math.atan(Math.exp((py - J.y[1]) / J.y[0])) - Math.PI / 4) * 360 / Math.PI, lo = (px - J.x[1]) / J.x[0];
    NJ.at = [la, lo];
    let b = null, bd = 3;
    for (const q2 of JP) {
      const d = Math.hypot((q2[1] - la) * 111.2, (q2[2] - lo) * 88.3);
      if (d < bd) bd = d, b = q2[0];
    }
    for (const c of COURSES) {
      if (c.far || c.a == null || /^이름 없/.test(c.n)) continue;
      const d = Math.hypot((c.a - la) * 111.2, (c.g - lo) * 88.3) + 0.05;
      if (d < bd) bd = d, b = c.n;
    }
    NJ.p = b ? bd < 0.12 ? b : b + " 근처" : "지도에서 고른 곳";
    $("#pmn").textContent = NJ.p;
  }, set = (x, y, an) => {
    X = Math.min(0, Math.max(w - 1e3, x));
    Y = Math.min(0, Math.max(h - 1300, y));
    m.style.transition = an ? "transform .3s" : "";
    m.style.transform = `translate(${X}px,${Y}px)`;
  }, to = (p, an) => {
    const [x, y] = pxy([p], z)[0];
    set(w / 2 - x, h * 0.44 - y, an);
  };
  to(NJ.at);
  // 「내 위치로」가 먼 곳이라 지도를 새로 그린 뒤: 이름도 그 자리의 것으로
  if (NJ.me1) {
    const at = NJ.at;
    NJ.me1 = 0;
    near();
    NJ.at = at;
  }
  let s = null;
  m.onpointerdown = (e) => {
    s = [e.clientX - X, e.clientY - Y];
    m.setPointerCapture(e.pointerId);
    $("#pmp").style.marginTop = "-8px";
  };
  m.onpointermove = (e) => {
    if (s) set(e.clientX - s[0], e.clientY - s[1]);
  };
  m.onpointerup = m.onpointercancel = () => {
    if (!s) return;
    s = null;
    $("#pmp").style.marginTop = "";
    near();
  };
  const q = $("#pmq"), L = $("#pml");
  q.oninput = () => {
    const t = q.value.trim(), R_ = t ? [...JP.map((x) => [x[0], [x[1], x[2]]]), ...COURSES.filter((c) => !c.far && c.a != null).map((c) => [c.n, [c.a, c.g]])].filter((x) => x[0].includes(t)).slice(0, 5) : [];
    L.innerHTML = R_.map((x) => `<button class="li" style="min-height:52px;padding:0 16px" ${a("pmg", x[0], x[1][0], x[1][1])}>${ic("pin", 18)}<b class="el">${x[0]}</b></button>`).join("");
  };
  A.pmg = (n, la, lo) => {
    NJ.p = n;
    NJ.at = [+la, +lo];
    L.innerHTML = "";
    q.value = "";
    if (jz(NJ.at) !== z) return re();
    to(NJ.at, 1);
    $("#pmn").textContent = n;
  };
  A.pmh = () => {
    NJ.at = HERE.slice();
    if (jz(HERE) !== z) {
      NJ.me1 = 1;
      return re();
    }
    to(HERE, 1);
    near();
    NJ.at = HERE.slice();
  };
  $("#pms").oninput = (e) => NJ.sp = e.target.value;
};
A.pmok = () => back();
A.nj = (k, v) => {
  NJ[k] = k === "d" ? +v : v;
  const x = $("#view .hs").scrollLeft, y = $("#view").scrollTop;
  re();
  $("#view .hs").scrollLeft = x;
  $("#view").scrollTop = y;
};
const njr = () => {
  const y = $("#view").scrollTop, x = $("#view .hs").scrollLeft;
  re();
  $("#view").scrollTop = y;
  $("#view .hs").scrollLeft = x;
};
A.njts = (q) => {
  const [h, m] = NJ.t.split(":").map(Number), b = (on, t, f, v) => `<button class="chip ${on ? "on" : ""}" style="padding:0;min-width:0;height:48px" aria-pressed="${on}" ${a(f, v)}>${t}</button>`, gr = (x) => `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:14px">${x}</div>`, lb = (t) => `<b class="s14 mut" style="display:block;margin-bottom:6px">${t}</b>`;
  sheet(`<div class="p"><h2 class="h2">시간 선택</h2>${[["아침", 5], ["낮", 11], ["저녁", 17]].map(([t, o]) => lb(t) + gr([0, 1, 2, 3, 4, 5].map((i) => b(h === o + i, (o + i + 11) % 12 + 1 + "시", "njth", o + i)).join(""))).join("")}${lb("분")}${gr([0, 10, 20, 30, 40, 50].map((v) => b(m === v, v + "분", "njtm", v)).join(""))}<button class="btn go" style="margin-top:4px" ${a("close")}>${jt(NJ.t)}</button></div>`);
  if (q === 1) $(".sh").style.animation = $(".dim").style.animation = "none";
};
const njt = (h, m) => {
  const [H, M] = NJ.t.split(":");
  NJ.t = String(h ?? H).padStart(2, "0") + ":" + String(m ?? M).padStart(2, "0");
  njr();
  A.njts(1);
};
A.njth = (h) => njt(h);
A.njtm = (m) => njt(null, m);
let HT = 0, HS = 0;
addEventListener("pointerdown", (e) => {
  const b = e.target.closest?.("[data-hold]");
  HS = 0;
  if (!b) return;
  const [f, ...x] = b.dataset.a.split("|");
  clearTimeout(HT);
  const step = () => {
    HS = 1;
    A[f](...x);
    HT = setTimeout(step, 90);
  };
  HT = setTimeout(step, 420);
});
["pointerup", "pointercancel", "blur", "scroll"].forEach((k) => addEventListener(k, () => clearTimeout(HT), true));
addEventListener("click", (e) => {
  if (HS && e.target.closest?.("[data-hold]")) {
    e.stopPropagation();
    HS = 0;
  }
}, true);
A.njk = (i, n) => {
  const g = NJ.G[i];
  g.km = Math.max(1, Math.min(50, g.km + +n));
  $("#gk" + i).textContent = g.km;
};
A.njc = (i, n) => {
  const g = NJ.G[i];
  g.pc = Math.max(210, Math.min(720, g.pc + n * 10));
  $("#gc" + i).textContent = N5.ph() ? N5.pf(g.pc) : pcs(g.pc);
};
A.njp = (n) => {
  NJ.mx = Math.max(2, Math.min(100, NJ.mx + +n));
  $("#gmx").textContent = NJ.mx + "명";
};
A.njg = () => {
  const g = NJ.G.at(-1);
  NJ.G.push({ km: $(".wide") ? g.km + 5 : g.km, pc: Math.max(210, g.pc - 30) });
  njr();
};
A.njx = (i) => {
  NJ.G.splice(i, 1);
  njr();
};
A.njgo = () => {
  if (NJ.ed != null) {
    const i = NJ.ed, x = JM[i], kj = () => JSON.stringify([x.d, x.t, x.p, x.at || 0, x.sp || "", String(x.km), (x.G || [{ km: +x.km, pc: NJ.G[0].pc }]).map((q) => [q.km, q.pc]), x.mx]), k0 = kj(), g2 = NJ.G[0], nn = NJ.n || (x.an || x.p !== NJ.p && x.n.startsWith(x.p.replace(/,[^,]*근처$| 근처$/, "")) ? `${NJ.p.replace(/,[^,]*근처$| 근처$/, "")} ${[...new Set(NJ.G.map((q) => q.km + "km"))].join(", ")}` : x.n);
    Object.assign(x, { d: NJ.d, t: NJ.t, p: NJ.p, at: NJ.at, sp: NJ.sp, n: nn, an: NJ.n ? 0 : x.an, km: [...new Set(NJ.G.map((q) => q.km))].join(", "), pc: NJ.G.length > 1 ? "페이스 " + NJ.G.length + "개" : pcs(g2.pc), G: NJ.G.slice(), mx: NJ.mx });
    jcal(i, 1);
    NJ.ed = null;
    const r = TKR.find((z) => z.id === x.room), k1 = kj();
    if (r) r.n = nn;
    if (r && k0 !== k1) {
      r.ph = NJ.p;
      MS[r.id].push(["me", `정모가 변경됐어요. ${x.d ? md(dadd(T0, x.d)) : "오늘"} ${jt(x.t)}, ${x.p}`, "방금"]);
      r.l = "정모가 변경됐어요";
      r.t = "방금";
    }
    stack = [{ n: "meet", p: {} }, { n: "jm", p: { i } }];
    paint("");
    return toast("저장했어요");
  }
  const id = "n" + Date.now(), g = NJ.G[0], nm = NJ.n || `${NJ.p.replace(/,[^,]*근처$| 근처$/, "")} ${[...new Set(NJ.G.map((x) => x.km + "km"))].join(", ")}`;
  JM.push({ d: NJ.d, t: NJ.t, p: NJ.p, at: NJ.at, sp: NJ.sp, n: nm, km: [...new Set(NJ.G.map((x) => x.km))].join(", "), pc: NJ.G.length > 1 ? "페이스 " + NJ.G.length + "개" : pcs(g.pc), G: NJ.G.slice(), w: [], mx: NJ.mx, room: id, mine: 1, an: NJ.n ? 0 : 1 });
  MT.joined[JM.length - 1] = true;
  jcal(JM.length - 1, 1);
  TKR.unshift({ id, n: nm, ph: NJ.p, l: "정모를 만들었어요", t: "방금", u: 0, c: 1 });
  MS[id] = [["me", "정모 만들었어요. 편하게 오세요!", "방금"]];
  tab = "meet";
  MT.t = "jm";
  MT.d = -1;
  stack = [{ n: "meet", p: {} }, { n: "jm", p: { i: JM.length - 1 } }];
  paint("up");
  toast("정모를 만들었어요");
};
function tkB() {
  return `<div class="p">${TKR.map((x) => `<button class="li" style="min-height:80px;border-top:0" ${a("go", "room", JSON.stringify({ id: x.id }), "full")}>${x.w ? pv(x.w[0], 54) : `<span style="width:54px;height:54px;border-radius:20px;background:url(${cph(x.ph)}) center/cover;flex:none"></span>`}<span class="f1"><span class="row" style="gap:6px"><b class="el">${esc(x.n)}</b><span class="s14 mut b">${x.c}</span>${x.mute ? `<b class="s13 mut nw">알림 꺼짐</b>` : ""}</span><span class="s14 mut el" style="display:block;margin-top:3px">${esc(x.s9 ?? x.l)}</span></span><span class="col" style="align-items:flex-end;gap:6px"><span class="s13 mut nw">${x.t}</span>${x.u ? `<span class="n" style="min-width:22px;height:22px;border-radius:11px;background:#ff6a52;color:#1a0906;display:grid;place-items:center;font-size:14px;padding:0 6px">${x.u}</span>` : '<span style="height:22px"></span>'}</span></button>`).join("")}</div>`;
}
R.room = ({ id }) => {
  const x = TKR.find((z) => z.id === id) || TKR[0];
  x.u = 0;
  const L = MS[x.id] || (MS[x.id] = []), j = jmof(x), q = JM[j];
  let pr = null;
  return `<div style="position:absolute;inset:0;display:flex;flex-direction:column;background:${S.th === "black" ? "#111316" : "color-mix(in srgb,var(--rn) 9%,var(--bg))"}"><div style="background:var(--bg);padding-top:var(--tp)">${top_(`${esc(x.n)} <span class="mut" style="font-weight:500">${x.c}</span>`, `<button class="ib" aria-label="더 보기" ${a("rmore")}>${ic("more", 24)}</button>`)}${q ? `<button class="row" style="width:100%;padding:8px 20px 12px" ${a("go", "jm", JSON.stringify({ i: j }))}><span style="width:44px;height:44px;border-radius:14px;background:url(${cph(q.p)}) center/cover;flex:none"></span><span class="f1"><b class="el" style="display:block">${q.d === 0 ? "오늘" : q.d === 1 ? "내일" : md(dadd(T0, q.d))} ${jt(q.t)}</b><span class="s14 mut el" style="display:block">${q.p}, ${q.km}km</span></span><span class="tag ok">${q.w.length + (MT.joined[j] ? 1 : 0)}명</span></button>` : ""}</div><div id="ms" style="flex:1;overflow-y:auto;padding:16px 14px;scrollbar-width:none">${L.map((m, mi) => {
    if (bl(m[0])) return "";
    if (m[0] === "vote") {
      pr = null;
      return vote(x.id, mi, m[1]);
    }
    const me = m[0] === "me", f = pr !== m[0];
    pr = m[0];
    const md_ = m[3] && (m[3].at ? `<span role="img" aria-label="내 위치" style="display:block;position:relative;width:210px;height:140px;border-radius:18px;overflow:hidden">${jmap(m[3].at, 210, 140)}</span>` : m[3].st ? stk(...m[3].st, 132) : `<img src="${m[3].im}" alt="사진" style="width:210px;height:210px;object-fit:cover;border-radius:18px;display:block">`);
    if (md_) return `<div class="row" style="justify-content:${me ? "flex-end" : "flex-start"};align-items:flex-end;gap:6px;margin-top:12px">${me ? `<span class="s13 mut nw">${m[2]}</span>` : pv(m[0], 38)}${md_}${me ? "" : `<span class="s13 mut nw">${m[2]}</span>`}</div>`;
    return me ? `<div class="row" style="justify-content:flex-end;align-items:flex-end;gap:6px;margin-top:${f ? 12 : 4}px"><span class="s13 mut nw">${m[2]}</span><span style="max-width:250px;background:#ffe14d;color:#1c1a10;border-radius:18px 4px 18px 18px;padding:10px 14px">${esc(m[1])}</span></div>` : `<div class="row" style="align-items:flex-start;gap:8px;margin-top:${f ? 12 : 4}px">${f ? pv(m[0], 38) : '<span style="width:38px"></span>'}<div>${f ? `<b class="s14" style="display:block;margin-bottom:4px">${PP[m[0]][0]}</b>` : ""}<div class="row" style="align-items:flex-end;gap:6px"><span style="max-width:230px;background:var(--up);border-radius:4px 18px 18px 18px;padding:10px 14px">${esc(m[1])}</span><span class="s13 mut nw">${m[2]}</span></div></div></div>`;
  }).join("")}</div><div class="row" style="background:var(--bg);padding:8px 10px max(12px,env(safe-area-inset-bottom));gap:6px"><button class="ib" aria-label="더하기" ${a("rplus")}>${ic("plus", 24)}</button><input id="mi" aria-label="메시지" placeholder="메시지" style="flex:1;min-width:0;height:44px;border-radius:22px;background:var(--sf);padding:0 16px"><button class="ib" aria-label="이모티콘" ${a("emo")}>${ic("smile", 24)}</button><button class="ib" aria-label="보내기" style="background:#ffe14d;color:#1c1a10" ${a("snd", x.id)}>${ic("send", 22)}</button></div></div>`;
};
const VT0 = { q: "", o: [] };
function vote(id, mi, v) {
  v = v || VT0;
  const n = Math.max(1, v.o.reduce((s, q) => s + q[1], 0) + (v.my != null ? 1 : 0));
  return `<div style="background:var(--up);border-radius:22px;padding:18px;margin:14px 0 4px ${v.me ? "auto" : "46px"};max-width:290px"><b class="s20">${esc(v.q)}</b>${v.o.map(([t, c], i) => {
    const on = v.my === i, k = c + (on ? 1 : 0);
    return `<button class="row" style="width:100%;height:48px;margin-top:8px;border-radius:14px;padding:0 14px;position:relative;overflow:hidden;background:var(--sf)" aria-pressed="${on}" ${a("vt", id, mi, i)}><i style="position:absolute;left:0;top:0;bottom:0;width:${k / n * 100}%;background:${on ? "#ffe14d" : "color-mix(in srgb,var(--rn) 18%,transparent)"}"></i><b class="f1 s14 el" style="position:relative;${on ? "color:#1c1a10" : ""}">${esc(t)}</b><span class="n" style="position:relative;font-size:20px;${on && k / n > 0.9 ? "color:#1c1a10" : ""}">${k}</span></button>`;
  }).join("")}</div>`;
}
A.vt = (id, mi, i) => {
  const m = MS[id][mi], v = m[1] || VT0;
  v.my = v.my === +i ? null : +i;
  const y = $("#ms").scrollTop;
  re();
  $("#ms").scrollTop = y;
};
A.newv = () => {
  const id = cur().p.id, f = (k, p) => `<input id="${k}" aria-label="${p}" placeholder="${p}" maxlength="20" style="width:100%;height:52px;border-radius:min(18px,var(--r));background:var(--sf);padding:0 16px;margin-bottom:8px">`;
  sheet(`<div class="p"><h2 class="h2">투표 만들기</h2>${f("vq", "투표 제목")}<div style="height:8px"></div>${f("v1", "항목 1")}${f("v2", "항목 2")}${f("v3", "항목 3 (선택)")}<button class="btn go" style="margin-top:8px" ${a("newv2", id)}>투표 게시</button></div>`);
  $("#vq").focus({ preventScroll: true });
};
A.newv2 = (id) => {
  const g = (k) => $("#" + k).value.trim();
  for (const k of ["vq", "v1", "v2"]) if (!g(k)) return $("#" + k).focus();
  MS[id].push(["vote", { q: g("vq"), o: ["v1", "v2", "v3"].map(g).filter(Boolean).map((t) => [t, 0]), me: 1 }]);
  const r = TKR.find((x) => x.id === id);
  r.l = "투표를 올렸어요";
  r.t = "방금";
  closeSheet();
  re();
};
const NT = { n: "", w: [] };
A.newt = () => {
  NT.n = "";
  NT.w = [];
  nts();
};
const nts = (q) => {
  const y = $(".sh")?.scrollTop || 0;
  sheet(`<div class="p"><h2 class="h2">대화 상대 선택</h2>${PP.map((x, i) => {
    const on = NT.w.includes(i);
    return `<button class="li" style="min-height:60px" aria-pressed="${on}" ${a("ntp", i)}>${pv(i, 42)}<b class="f1">${x[0]}</b><span style="width:28px;height:28px;border-radius:14px;display:grid;place-items:center;${on ? "background:var(--btn);color:var(--onbtn)" : "box-shadow:inset 0 0 0 2px var(--x)"}">${on ? ic("check", 17) : ""}</span></button>`;
  }).join("")}</div><div style="position:sticky;bottom:-22px;background:var(--bg);padding:10px 20px 14px">${NT.w.length > 1 ? `<input id="ntn" aria-label="톡방 이름" placeholder="톡방 이름 (선택)" maxlength="16" value="${esc(NT.n)}" style="width:100%;height:52px;border-radius:min(18px,var(--r));background:var(--sf);padding:0 16px;margin-bottom:10px">` : ""}<button class="btn go" ${NT.w.length ? "" : 'style="opacity:.45"'} ${a("ntgo")}>${NT.w.length ? `${NT.w.length}명과 톡 시작` : "상대를 선택해 주세요"}</button></div>`);
  const n = $("#ntn");
  if (n) n.oninput = () => NT.n = n.value;
  if (q) {
    $(".sh").style.animation = $(".dim").style.animation = "none";
    $(".sh").scrollTop = y;
  }
};
A.ntp = (i) => {
  i = +i;
  const k = NT.w.indexOf(i);
  k < 0 ? NT.w.push(i) : NT.w.splice(k, 1);
  nts(1);
};
A.ntgo = () => {
  if (!NT.w.length) return;
  closeSheet();
  const id = "r" + Date.now();
  TKR.unshift({ id, n: NT.n.trim() || NT.w.map((i) => PP[i][0]).join(", "), w: NT.w.slice(), l: "새 톡방이에요", t: "방금", u: 0, c: NT.w.length + 1 });
  MS[id] = [];
  go("room", { id }, { full: 1 });
};
Mn.room = (v, { id }) => {
  const m = $("#ms");
  m.scrollTop = 1e6;
  const i = $("#mi");
  i.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) A.snd(id);
  };
};
A.snd = (id) => {
  const i = $("#mi"), t = i.value.trim();
  if (!t) return i.focus();
  MS[id].push(["me", t, "방금"]);
  const r = TKR.find((x) => x.id === id);
  r.l = t;
  r.t = "방금";
  re();
  $("#mi").focus();
  if (!r.bot) {
    r.bot = 1;
    setTimeout(() => {
      MS[id]?.push([r.w ? r.w[0] : 0, "좋아요!", "방금"]);
      r.l = "좋아요!";
      if (cur().n === "room" && cur().p.id === id && !$("#layer").innerHTML) {
        const v = $("#mi").value, f = document.activeElement === $("#mi");
        re();
        $("#mi").value = v;
        f && $("#mi").focus();
      } else if (cur().n !== "room") {
        r.u++;
        if (cur().n === "meet" && MT.t === "talk") re();
      }
    }, 1600);
  }
};
const stk = (k, j, s = 96) => {
  const g = Math.max(0, STK.findIndex((x) => x[0] === k)), t = STK[g][2][j], w = t.split(" "), L = w.length > 1 && t.length > 4 ? [w.slice(0, Math.ceil(w.length / 2)).join(" "), w.slice(Math.ceil(w.length / 2)).join(" ")] : [t], m = Math.max(...L.map((x) => x.length));
  return `<span class="stx g${g}" role="img" aria-label="${t}" style="width:${s}px;height:${Math.round(s * 0.82)}px;font-size:${Math.min(s * 0.34, s * 0.92 / m / 0.92).toFixed(1)}px;--r9:${[-5, 4, -3, 5][j % 4]}deg">${L.map((x) => `<b>${x}</b>`).join("")}</span>`;
};
const EM = { k: "run" };
A.emo = () => {
  EM.id = cur().p.id;
  esh();
};
A.emk = (k) => {
  EM.k = k;
  esh(1);
};
const esh = (q) => {
  sheet(`<div class="hs" style="gap:8px;padding-bottom:12px">${STK.map(([k, n]) => `<button class="chip ${EM.k === k ? "on" : ""}" style="height:46px" aria-pressed="${EM.k === k}" ${a("emk", k)}>${n}</button>`).join("")}</div><div class="p" style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px 4px;justify-items:center;min-height:250px">${STK.find((x) => x[0] === EM.k)[2].map((_, j) => `<button ${a("ems", EM.k, j)}>${stk(EM.k, j, 80)}</button>`).join("")}</div>`);
  if (q) $(".sh").style.animation = "none";
};
A.ems = (k, j) => {
  MS[EM.id].push(["me", "", "방금", { st: [k, +j] }]);
  const r = TKR.find((x) => x.id === EM.id);
  r.l = "이모티콘";
  r.t = "방금";
  closeSheet();
  re();
};
A.rph = () => {
  const id = cur().p.id;
  EM.id = id;
  sheet(`<div class="p"><h2 class="h2">사진 선택</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${MYP().map((p) => `<button ${a("rps2", p)}><img src="${p}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block"></button>`).join("")}</div></div>`);
};
A.rps2 = (p) => {
  MS[EM.id].push(["me", "", "방금", { im: p }]);
  const r = TKR.find((x) => x.id === EM.id);
  r.l = "사진";
  r.t = "방금";
  closeSheet();
  re();
};
const MYP = () => [...new Set(COURSES.filter((c) => c.ph).map((c) => c.ph))].slice(0, 15);
A.rplus = () => sheet(`<div class="p" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding-top:8px;padding-bottom:10px">${[["photo", "사진"], ["check", "투표"], ["flag", "정모"], ["pin", "위치"]].map(([i, n]) => `<button class="col" style="align-items:center;gap:8px" ${n === "정모" ? a("mkjm") : n === "사진" ? a("rph") : a("rpk", n)}><span style="width:60px;height:60px;border-radius:24px;background:var(--sf);display:grid;place-items:center">${ic(i, 26)}</span><b class="s14">${n}</b></button>`).join("")}</div>`);
A.rpk = (n) => {
  const id = cur().p.id;
  if (n === "투표") return A.newv();
  closeSheet();
  MS[id].push(["me", "", "방금", { at: HERE.slice() }]);
  const r = TKR.find((x) => x.id === id);
  r.l = "내 위치";
  r.t = "방금";
  re();
};
A.rmore = () => sheet(`<div class="p">${[["bell", (TKR.find((x) => x.id === cur().p.id) || {}).mute ? "알림 켜기" : "알림 끄기"], ["ppl", "참가자 보기"], ["bell", "신고"], ["x", "톡방 나가기"]].map(([i, n]) => `<button class="li" ${a("rm2", n)}>${ic(i)}<b class="f1">${n}</b></button>`).join("")}</div>`);
A.pp = (i) => sheet(`<div class="p"><div class="row" style="gap:12px;margin-bottom:10px">${pv(+i, 52)}<b class="s20">${PP[i][0]}</b></div><button class="li" ${a("rm2", "신고")}>${ic("bell")}<b class="f1">신고</b></button>${bl(i) ? `<button class="li" ${a("ubl", i)}>${ic("check")}<b class="f1">차단 풀기</b></button>` : `<button class="li" ${a("blk", i)}>${ic("x")}<b class="f1">차단</b></button>`}</div>`);
A.blk = (i) => {
  closeSheet();
  const B = S.blk = S.blk || [], n = PP[i][0];
  if (!B.includes(+i)) B.push(+i);
  save();
  re();
  toast(n + " 차단", () => A.ubl(i));
};
A.ubl = (i) => {
  closeSheet();
  S.blk = (S.blk || []).filter((z) => z !== +i);
  save();
  re();
};
A.rrep = () => {
  closeSheet();
  toast("신고했어요");
};
A.rm2 = (n) => {
  if (n === "톡방 나가기") {
    const id = cur().p.id, i = TKR.findIndex((x2) => x2.id === id), x = TKR[i];
    TKR.splice(i, 1);
    closeSheet();
    stack.pop();
    paint("");
    toast("톡방에서 나갔어요", () => TKR.splice(i, 0, x));
  } else if (n === "신고") {
    sheet(`<div class="p"><h2 class="h2">신고 사유</h2>${["광고나 도배", "욕설, 혐오", "사기, 허위 정보", "그 밖"].map((t) => `<button class="li" ${a("rrep", t)}><b class="f1">${t}</b></button>`).join("")}</div>`);
  } else if (n === "참가자 보기") {
    const x = TKR.find((z) => z.id === cur().p.id), W2 = x.w || [0, 1, 2, 3, 4, 5, 6].slice(0, x.c - 1), m = x.c - 1 - W2.length;
    sheet(`<div class="p"><h2 class="h2">참가자 ${x.c}명</h2><div class="li" style="min-height:58px">${fav_("me", 40, ME.n)}<b>${ME.n}</b><span class="mut s14 b">나</span></div>${W2.map((i) => `<button class="li" style="min-height:58px;width:100%" ${a("pp", i)}>${pv(i, 40)}<b>${PP[i][0]}</b></button>`).join("")}${m > 0 ? `<b class="mut" style="display:block;padding:16px 0">그리고 ${m}명 더</b>` : ""}</div>`);
  } else {
    const x = TKR.find((z) => z.id === cur().p.id);
    x.mute = !x.mute;
    closeSheet();
    toast(x.mute ? "이 톡방 알림을 껐어요" : "이 톡방 알림을 켰어요");
  }
};
function fdB() {
  return `<div class="hs" style="gap:14px;padding-top:4px;padding-bottom:16px">${[[ME.n, ME.c], ...PP].map(([n, c], i) => `<button style="text-align:center;flex:none;width:66px" ${a(i ? "story" : "postk", i - 1)}><span style="display:grid;place-items:center;width:66px;height:66px;border-radius:50%;border:3px solid ${i && i < 5 ? "var(--ac)" : "var(--line)"};position:relative">${i ? pv(i - 1, 54) : fav_("me", 54, n)}${i ? "" : `<span style="position:absolute;right:-3px;bottom:-3px;width:24px;height:24px;border-radius:12px;background:var(--btn);color:var(--onbtn);display:grid;place-items:center;border:2px solid var(--bg)">${ic("plus", 14)}</span>`}</span><span class="s13 b el" style="display:block;margin-top:5px">${i ? n : "나"}</span></button>`).join("")}</div>${FD.map((x, i) => bl(x.w) ? "" : fpost(x, i)).join("")}`;
}
const fft = (x, i, lk) => `<div class="row" style="padding:4px 10px;gap:0"><button class="row" style="height:48px;padding:0 10px;gap:6px;${lk ? "color:var(--act)" : ""}" aria-label="응원" aria-pressed="${!!lk}" ${a("lk", i)}>${ic("heart", 26, lk)}<b>${x.lk + (lk ? 1 : 0)}</b></button><button class="row" style="height:48px;padding:0 10px;gap:6px" aria-label="댓글" ${a("cm", i)}>${ic("chat", 26)}<b>${ccs(x).length}</b></button></div>`;
let ccs = (x) => x.c.filter((q) => !bl(q[0])), fcm = (x, i) => ccs(x).length ? `<button class="p s14" style="display:block;width:100%;min-height:44px;padding-top:6px;padding-bottom:6px" aria-label="댓글 보기" ${a("cm", i)}>${ccs(x).slice(0, x.kd === "ask" ? 2 : 1).map(([w, t]) => `<span class="el mut" style="display:block;line-height:1.7"><b>${w === "me" ? ME.n : PP[w][0]}</b> ${esc(t)}</span>`).join("")}</button>` : "";
function fkd(x, i, n, me, lk) {
  const T = x.kd, big = T === "txt" || T === "ask", cr = x.ci != null ? COURSES[x.ci] : null, md2 = T === "pic" ? `<img src="${x.im}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">` : T === "fin" ? `<div style="position:relative;aspect-ratio:1;overflow:hidden">${pcv(x.im || "", `<div style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff"><b class="s20">${x.f[0]}</b><div class="row sb" style="align-items:flex-end"><span class="n" style="font-size:76px">${x.f[3]}</span><b class="s20" style="padding-bottom:8px">${x.f[2]} 완주</b></div></div>`)}</div>` : T === "crs" && cr ? `<button style="display:block;width:100%;position:relative;height:300px;overflow:hidden;background:var(--sf)" ${a("go", "crs", JSON.stringify({ i: x.ci }))}>${cmap(cr, 390, 300, void 0, 7)}<b class="s20" style="position:absolute;left:14px;bottom:14px;background:var(--bg);color:var(--ink);border-radius:16px;padding:10px 14px;box-shadow:var(--sh)">${cr.n} ${cr.km}km</b></button>` : "";
  return `<article style="margin-bottom:26px"><div class="row p" style="height:60px;gap:10px">${me ? fav_("me", 40, ME.n) : pv(x.w, 40)}<span class="f1"><b>${n}</b><br><span class="s13 mut">${[T === "ask" ? "질문" : x.p === "방금" ? "" : x.p, x.ag || "방금"].filter(Boolean).join(", ")}</span></span><button class="ib" style="margin-right:-10px" aria-label="더 보기" ${a("fmore", i)}>${ic("more", 24)}</button></div>${md2}${big ? `<div style="margin:0 20px;padding:22px 20px;border-radius:min(24px,var(--r));background:${T === "ask" ? "var(--rnb)" : "var(--sf)"}"><p style="font-size:21px;font-weight:700;line-height:1.5;white-space:pre-wrap">${esc(x.x)}</p></div>` : ""}${fft(x, i, lk)}${!big && x.x ? `<p class="p"><b>${n}</b> ${esc(x.x)}</p>` : ""}${fcm(x, i)}</article>`;
}
function fpost(x, i) {
  const lk = FD[i].lkd, me = x.w === "me", c = x.rc ? rcc(x.rc) : COURSES.find((z) => z.n.startsWith(x.p) && z.ph) || null, bg_ = x.img || c && c.ph, pt_ = x.rc ? rcp(x.rc) : c && c.p, rl_ = c && bg_ ? rline(pt_, "#fff", 4) : "", n = me ? ME.n : PP[x.w][0], lay = x.a % 4;
  if (x.kd && x.kd !== "run") return fkd(x, i, n, me, lk);
  return `<article style="margin-bottom:26px"><div class="row p" style="height:60px;gap:10px">${me ? fav_("me", 40, ME.n) : pv(x.w, 40)}<span class="f1"><b>${n}</b><br><span class="s13 mut">${x.p}, ${x.ag || "방금"}</span></span><button class="ib" style="margin-right:-10px" aria-label="더 보기" ${a("fmore", i)}>${ic("more", 24)}</button></div><div data-like="${i}" style="position:relative;aspect-ratio:${lay === 2 || !bg_ ? "1/1" : lay === 0 ? "4/5" : "5/6"};background:var(--sf);overflow:hidden;user-select:none">${bg_ ? `<img src="${bg_}" alt="${x.p}" draggable="false" style="width:100%;height:100%;object-fit:cover">` : nob(c, pt_)}<div style="position:absolute;inset:0;background:${lay === 3 ? "linear-gradient(rgba(8,12,20,.62),transparent 46%)" : lay === 2 ? "linear-gradient(90deg,rgba(8,12,20,.6),transparent 70%)" : "linear-gradient(transparent 46%,rgba(8,12,20,.72))"}"></div>${lay === 2 ? `<div style="position:absolute;left:20px;top:20px;bottom:20px;color:#fff;display:flex;flex-direction:column;justify-content:space-between"><div style="width:96px;height:96px">${rl_}</div><div><span class="n" style="font-size:88px">${x.km}</span><b> km</b><br><span class="n" style="font-size:28px">${x.t}</span></div></div>` : lay === 3 ? `<div style="position:absolute;left:20px;right:20px;top:18px;color:#fff" class="row sb"><span><span class="n" style="font-size:72px">${x.km}</span><b> km</b></span><span style="width:84px;height:84px">${rl_}</span></div>` : `<div style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff" class="row sb"><span><span class="n" style="font-size:${lay ? 76 : 100}px">${x.km}</span><b> km</b><br><span class="n" style="font-size:26px">${x.t}</span></span><span style="width:104px;height:104px">${rl_}</span></div>`}<span class="bh" style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;opacity:0;pointer-events:none">${ic("heart", 110, 1)}</span></div><div class="row" style="padding:4px 10px;gap:0"><button class="row" style="height:48px;padding:0 10px;gap:6px;${lk ? "color:var(--act)" : ""}" aria-label="응원" aria-pressed="${!!lk}" ${a("lk", i)}>${ic("heart", 26, lk)}<b>${x.lk + (lk ? 1 : 0)}</b></button><button class="row" style="height:48px;padding:0 10px;gap:6px" aria-label="댓글" ${a("cm", i)}>${ic("chat", 26)}<b>${ccs(x).length}</b></button><span class="f1"></span>${c ? `<button class="s14 b" style="height:48px;padding:0 10px" ${a("go", "crs", JSON.stringify({ i: COURSES.indexOf(c) }))}>코스 보기</button>` : ""}</div>${x.x ? `<p class="p"><b>${n}</b> ${esc(x.x)}</p>` : ""}${fcm(x, i)}</article>`;
}
A.lk = (i) => {
  FD[i].lkd = !FD[i].lkd;
  re();
};
Mn.meet = (v) => {
  $$("[data-like]", v).forEach((e) => {
    let t = 0;
    e.addEventListener("click", () => {
      const n = Date.now();
      if (n - t < 320) {
        const i = e.dataset.like, h = $(".bh", e);
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) h.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1.1)", offset: 0.3 }, { opacity: 1, transform: "scale(1)", offset: 0.6 }, { opacity: 0, transform: "scale(1)" }], { duration: 800 });
        if (!FD[i].lkd) {
          FD[i].lkd = true;
          setTimeout(re, 800);
        }
        t = 0;
      } else t = n;
    });
  });
};
A.cm = (i) => {
  const x = FD[i];
  sheet(`<div class="p" style="min-height:380px;padding-bottom:70px"><h2 class="h2">댓글</h2>${x.c.filter((q) => !bl(q[0])).map(([w, t]) => `<div class="row" style="padding:9px 0;align-items:flex-start;gap:10px">${w === "me" ? fav_("me", 36, ME.n) : pv(w, 36)}<span class="f1"><b class="s14">${w === "me" ? ME.n : PP[w][0]}</b><br>${esc(t)}</span></div>`).join("")}</div><div class="row" style="position:sticky;bottom:-22px;background:var(--bg);padding:10px 16px 14px;gap:8px"><input id="ci" aria-label="댓글 쓰기" placeholder="댓글" style="flex:1;min-width:0;height:48px;border-radius:24px;background:var(--sf);padding:0 18px"><button class="ib" style="background:var(--btn);color:var(--onbtn)" aria-label="보내기" ${a("cs2", i)}>${ic("send")}</button></div>`);
};
A.cs2 = (i) => {
  const t = $("#ci").value.trim();
  if (!t) return $("#ci").focus();
  FD[i].c.push(["me", t]);
  re();
  A.cm(i);
  $(".sh").style.animation = "none";
  $(".sh").scrollTop = 1e6;
};
A.fmore = (i) => {
  const me = FD[i].w === "me";
  sheet(`<div class="p">${(me ? [...window.FN7 && !FN7.wide() && FN7.of(FD[i]) ? [["photo", "사진 저장"]] : [], ["trash", "삭제"]] : [["x", "게시물 숨기기"], ["flag", "신고"]]).map(([k, n]) => `<button class="li" ${a("fm2", i, n)}>${ic(k)}<b>${n}</b></button>`).join("")}</div>`);
};
A.fm2 = (i, n) => {
  if (n === "사진 저장") return A.fd7s(i);
  closeSheet();
  if (n === "신고") return sheet(`<div class="p"><h2 class="h2">신고 사유</h2>${["광고", "불쾌한 내용", "사진 도용", "위험한 내용"].map((t) => `<button class="li" ${a("fm3", i)}><b>${t}</b></button>`).join("")}</div>`);
  const x = FD.splice(i, 1)[0];
  re();
  toast(n === "삭제" ? "삭제했어요" : "숨겼어요", () => FD.splice(i, 0, x));
};
A.fm3 = (i) => {
  closeSheet();
  FD.splice(i, 1);
  re();
  toast("신고했어요. 이 글은 이제 안 보여요");
};
A.story = (i) => {
  const x = FD.findIndex((f) => f.w === +i);
  if (x < 0) return toast(`${PP[i][0]}님은 오늘 휴식일이에요`);
  $$("article")[x].scrollIntoView({ behavior: "smooth" });
};
const PO = { k: "run", r: 0, im: null };
const myr = () => RC.map((x) => [rcd(x), x[1], x[2], x[3], x]), MYF = [];
const PK = [["txt", "글", "", "pen"], ["pic", "사진", "", "photo"], ["run", "러닝 기록", "지난 기록 포함", "shoe"], ["fin", "대회 완주", "기록과 메달 인증", "medal"], ["crs", "코스", "코스 추천", "map"], ["ask", "질문", "", "chat"]];
A.postk = () => sheet(`<div class="p"><h2 class="h2">새 게시물</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${PK.map(([k, n, t, i]) => `<button class="col" style="background:var(--sf);border-radius:min(22px,var(--r));padding:16px;min-height:128px;gap:10px;justify-content:space-between;align-items:flex-start" ${a("post", k)}>${ic2(i, 38)}<span><b style="display:block;font-size:17px">${n}</b><span class="s14 mut">${t}</span></span></button>`).join("")}</div></div>`);
A.post = (k) => {
  closeSheet();
  Object.assign(PO, { k: k || "run", r: 0, t: "", im: null, c: null });
  go("post", {}, { full: 1, up: 1 });
};
const nob = (c, p) => `<div style="position:absolute;inset:0;background:#161b26"><div style="position:absolute;inset:${c ? "13% 17% 36%" : "7% 0 34%"}">${c ? rline(p || c.p, "#fff", 3) : m3("run", "", { live: 1 })}</div></div>`;
const pcv = (im, h, c, p) => `${im ? `<img src="${im}" alt="" style="width:100%;height:100%;object-fit:cover">` : nob(c, p)}<div style="position:absolute;inset:0;background:linear-gradient(transparent 46%,rgba(8,12,20,.72))"></div>${h}`, crn = (n) => COURSES.find((z) => z.n.startsWith(n) && z.ph) || null;
R.post = () => {
  const k = PO.k, q = PK.find((x) => x[0] === k), MR = myr(), m = MR[PO.r] || MR[0], f = MYF[PO.r] || MYF[0], c = rcc(m[4]), CL_ = COURSES.filter((x) => x.ph && !x.far).slice(0, 12), cc = PO.c != null ? COURSES[PO.c] : CL_[0];
  const phb = `<button class="chip" style="position:absolute;right:12px;top:12px;z-index:2;background:var(--bg);color:var(--ink)" ${a("pop")}>${ic("photo", 18)}사진 변경</button>`, pick = (L, fn) => `<div class="hs" style="margin-top:14px">${L.map((x, i) => `<button class="chip ${PO.r === i ? "on" : ""}" style="height:46px" aria-pressed="${PO.r === i}" ${a("por", i)}>${fn(x)}</button>`).join("")}</div>`, box = (h) => `<div style="position:relative;aspect-ratio:1/1;overflow:hidden;background:var(--sf)">${h}</div>`, body = { txt: () => "", ask: () => "", pic: () => PO.im ? box(`<img src="${PO.im}" alt="" style="width:100%;height:100%;object-fit:cover"><button class="chip" style="position:absolute;right:12px;bottom:12px;background:var(--bg);color:var(--ink);height:44px" ${a("poi", "")}>다른 사진</button>`) : `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${MYP().slice(0, 9).map((p) => `<button ${a("poi", p)} aria-label="사진"><img src="${p}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;display:block"></button>`).join("")}</div>`, run: () => box(phb + pcv(PO.im || c && c.ph || "", `<div class="row sb" style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff"><span><span class="n" style="font-size:84px">${m[2]}</span><b> km</b><br><span class="n" style="font-size:26px">${m[3]}</span></span>${c && (PO.im || c.ph) ? `<span style="width:100px;height:100px">${rline(rcp(m[4]), "#fff", 4)}</span>` : c ? "" : `<b>실내</b>`}</div>`, c, rcp(m[4]))) + pick(MR, (x) => `${x[0]} ${x[2]}km`), fin: () => box(phb + pcv(PO.im || cph("여의도공원"), `<div style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff"><b class="s20">${f[0]}</b><div class="row sb" style="align-items:flex-end"><span class="n" style="font-size:76px">${f[3]}</span><b class="s20" style="padding-bottom:8px">${f[2]} 완주</b></div></div>`)) + pick(MYF, (x) => `${x[1]} ${x[2]}`), crs: () => box(`${cmap(cc, 390, 390, void 0, 7)}<b class="s20" style="position:absolute;left:14px;bottom:14px;background:var(--bg);color:var(--ink);border-radius:16px;padding:10px 14px;box-shadow:var(--sh)">${cc.n} ${cc.km}km</b>`) + `<div class="hs" style="margin-top:14px">${CL_.map((x) => `<button class="chip ${cc === x ? "on" : ""}" style="height:46px" ${a("poc", COURSES.indexOf(x))}>${x.n}</button>`).join("")}</div>` }[k]();
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1">${q[1]}</b><button class="btn sm go" style="margin-right:8px" ${a("pogo")}>게시</button></div>${body}<div class="p" style="margin-top:14px"><textarea id="pot" aria-label="쓸 말" placeholder="${{ txt: "무슨 생각을 하고 있어요?", ask: "무엇이 궁금해요?", crs: "어떤 점이 좋았어요?" }[k] || "한마디"}" rows="${k === "txt" || k === "ask" ? 9 : 3}" style="width:100%;border-radius:min(20px,var(--r));background:var(--sf);padding:16px 18px;resize:none;display:block;${k === "txt" || k === "ask" ? "font-size:20px;line-height:1.55" : ""}">${esc(PO.t || "")}</textarea></div>`;
};
Mn.post = () => {
  const e = $("#pot");
  if (!e) return;
  e.oninput = () => PO.t = e.value;
  if (PO.k === "txt" || PO.k === "ask") setTimeout(() => e.isConnected && e.focus({ preventScroll: true }), 350);
};
const por_ = (f) => {
  const x = $("#view .hs")?.scrollLeft || 0;
  f();
  re();
  const h = $("#view .hs");
  if (h) h.scrollLeft = x;
  hsee(view());
};
A.por = (i) => por_(() => PO.r = +i);
A.poc = (i) => por_(() => PO.c = +i);
A.poi = (p) => {
  PO.im = p || null;
  re();
};
A.pop = () => sheet(`<div class="p"><h2 class="h2">사진 선택</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${MYP().map((p) => `<button aria-label="사진" ${a("pop2", p)}><img src="${p}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;display:block"></button>`).join("")}</div></div>`);
A.pop2 = (p) => {
  closeSheet();
  por_(() => PO.im = p);
};
A.pogo = () => {
  const k = PO.k, MR = myr(), m = MR[PO.r] || MR[0] || [], f = MYF[PO.r] || MYF[0], t = (PO.t || "").trim();
  if ((k === "txt" || k === "ask") && !t) {
    toast("내용을 입력해 주세요");
    return $("#pot").focus();
  }
  if (k === "pic" && !PO.im) return toast("사진을 선택해 주세요");
  const C = COURSES.filter((x) => x.ph && !x.far), c = PO.c != null ? COURSES[PO.c] : C[0];
  FD.unshift({ w: "me", kd: k, rc: k === "run" ? m[4] : null, p: k === "run" ? m[1] : k === "crs" ? c.n : k === "fin" ? f[0] : "방금", km: m[2], t: m[3], f, im: PO.im, img: k === "run" ? PO.im : null, ci: k === "crs" ? COURSES.indexOf(c) : null, x: t, lk: 0, c: [], a: 1 });
  tab = "meet";
  MT.t = "feed";
  stack = [{ n: "meet", p: {} }];
  paint("up");
  toast("피드에 게시했어요");
};
