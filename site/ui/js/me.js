I2.shirt = ["M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 2-7 2-8 0z", "M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 2-7 2-8 0z"];
const CN = S.cn || (S.cn = { garmin: 0, sh: 0, strava: 0, coros: 0, apple: 0 });
const li2 = (i, n, v, act) => `<button class="li" style="min-height:54px;padding:4px 0;gap:14px" ${act}>${ic2(i)}<b class="f1">${n}</b>${v ? `<span class="mut b s14 nw el" style="max-width:150px">${v}</span>` : ""}<span class="mut">${ic("right", 18)}</span></button>`;
R.me = () => {
  const L = RL().filter((x) => S.races.includes(x.n)), r = L[0];
  const g = (...L2) => `<div class="sgp">${L2.join("")}</div>`;
  return `${top_("나")}<button class="row p" style="width:100%;gap:16px;margin-top:4px" ${a("prof")}>${fav_("me", 76, ME.n)}<span class="f1"><b class="d d28">${ME.n}</b><br><span class="b mut">${DN[PR.dist]} ${PR.now ? mmss(PR.now) : "도전 중"}</span></span><b class="s14" style="color:var(--act)">수정</b></button>
<button class="row sb" style="margin:18px 20px 0;width:calc(100% - 40px);background:var(--go);color:var(--ongo);border-radius:var(--r);padding:13px 20px" ${a("go", "rec")}><span><b class="s14">이번 달</b><br><span class="n" style="font-size:54px">${RC.reduce((q, x) => q + x[2], 0).toFixed(0)}</span><b> km</b></span><span class="row b" style="gap:4px">내 기록${ic("right", 18)}</span></button>
<div class="p">${g(li2("flag", "내 대회", r ? `D-${diff(r.d)}` : "", a("go", "myrace")), li2("watch", "기기 연결", CN.garmin ? "가민" : CN.sh ? "삼성헬스" : CN.hc ? "헬스 커넥트" : "", a("go", "conn")))}${g(li2("voice", "코치 목소리", vo().n, a("go", "coach")), li2("run", "달릴 때", "", a("st", "rset")), li2("bell", "알림", ["rain", "plan", "race", "talk", "like"].some((k) => SW[k]) ? "" : "꺼짐", a("st", "noti")))}${g(li2("theme", "화면 테마", TH.find((x) => x[0] === S.th)[1], a("go", "theme")), li2("body", "사진 모델", S.who === "m" ? "남자" : "여자", a("st", "who")), li2("shirt", "옷 브랜드", BRD.find((b) => b[0] === sbr())[1], a("st", "brd")))}${g(li2("doc", "도움말과 약관", "", a("st", "priv")))}</div>`;
};
const PVW = [["today", "오늘", () => {
  const k = TD.k, h = TD.at;
  TD.k = "mm";
  TD.at = null;
  const s = R.today({});
  TD.k = k;
  TD.at = h;
  return s;
}], ["train", "훈련", () => {
  const k = TS.t, s = R.train({ t: "cal" });
  TS.t = k;
  return s;
}], ["find", "대회", () => {
  const k = FT.t, s = R.find({ t: "race" });
  FT.t = k;
  return s;
}], ["meet", "모임", () => {
  const k = MT.t, s = R.meet({ t: "jm" });
  MT.t = k;
  return s;
}]];
R.theme = () => {
  const p = ST.pv || "today";
  return `${top_("화면 테마")}<div class="row p" style="gap:6px;margin-top:4px">${PVW.map(([k, n]) => `<button class="chip f1 ${p === k ? "on" : ""}" style="padding:0" aria-pressed="${p === k}" ${a("thv", k)}>${n}</button>`).join("")}</div><div id="thp" class="thp">${TH.map(([k, n]) => `<button aria-label="${n} 테마" aria-pressed="${S.th === k}" ${a("thp", k)}><span class="thf ${S.th === k ? "on" : ""}"><span class="app thm" data-th="${k}" data-tab="${p}" inert aria-hidden="true"></span></span><b class="row s20" style="justify-content:center;margin-top:12px;gap:6px">${S.th === k ? ic("check", 20) : ""}${n}</b></button>`).join("")}</div>`;
};
Mn.theme = () => {
  const h = S.th, p = ST.pv || "today", f = PVW.find((x) => x[0] === p)[2];
  $$(".thm").forEach((e) => {
    S.th = e.dataset.th;
    e.innerHTML = `<span style="display:block;padding-top:14px">${f()}</span><span class="tbar">${[["today", "오늘", "sun"], ["train", "훈련", "cal"], 0, ["find", "대회 코스", "flag"], ["meet", "모임", "ppl"]].map((x) => x ? `<span ${x[0] === p ? 'class="on"' : ""}>${ic(x[2], 24)}${x[1]}</span>` : `<i>${ic("play", 26, 1)}</i>`).join("")}</span>`;
    $$(".fix", e).forEach((x) => x.remove());
    $$("[id]", e).forEach((x) => x.removeAttribute("id"));
    $$("[data-a]", e).forEach((x) => x.removeAttribute("data-a"));
  });
  S.th = h;
  const q = $("#thp"), i = TH.findIndex((x) => x[0] === S.th), b = q.children[i];
  q.scrollLeft = ST.tx ?? b.offsetLeft - (q.clientWidth - b.offsetWidth) / 2;
  ST.tx = null;
};
A.thv = (k) => {
  ST.tx = $("#thp").scrollLeft;
  ST.pv = k;
  re();
};
A.thp = (k) => {
  ST.tx = $("#thp").scrollLeft;
  S.th = k;
  save();
  re();
  toast(TH.find((x) => x[0] === k)[1] + " 테마로 변경했어요");
};
const PF = {};
A.prof = () => {
  const g = RNG[PR.dist];
  PF.now = PR.now || 0;
  PF.goal = PR.goal || g[2];
  const rr = (id, n, v) => `<div class="row sb" style="margin-top:16px;align-items:flex-end"><b>${n}</b><span class="n" id="${id}v" style="font-size:36px">${v ? mmss(v) : '<span class="mut" style="font-family:inherit;font-size:15px;font-style:normal">밀어서 정하기</span>'}</span></div><div style="margin:2px -20px 0">${ruler(id, g[0], g[1], g[3], g[4], tl)}</div>`;
  sheet(`<div class="p"><h2 class="h2">프로필 수정</h2><div style="display:grid;place-items:center">${fav_("me", 80, ME.n)}</div><label class="row" style="margin-top:14px;background:var(--sf);border-radius:16px;padding:0 16px"><span class="mut b" style="width:52px">이름</span><input id="mn" class="f1" value="${esc(ME.n)}" maxlength="10" style="height:52px;font-weight:700"></label>${rr("pfn", `지금 ${DN[PR.dist]} 기록`, PF.now)}${rr("pfg", `목표 ${DN[PR.dist]} 기록`, PF.now ? PF.goal : 0)}<div style="margin-top:8px">${swl(wd5() ? [["pub", "내 기록 보여 주기"], ["feed", "피드에서 나를 찾을 수 있게"]] : [["pub", "기록 공개"], ["feed", "검색 허용"]])}</div><button class="btn" style="margin-top:12px" ${a("psv")}>저장</button></div>`, () => {
    mruler("pfn", g[0], g[1], g[3], Math.round((PF.now || g[2]) / g[3]) * g[3], (v) => {
      PF.now = v;
      $("#pfnv").textContent = mmss(v);
    });
    mruler("pfg", g[0], g[1], g[3], Math.round(PF.goal / g[3]) * g[3], (v) => {
      PF.goal = v;
      PF.gs = 1;
      $("#pfgv").textContent = mmss(v);
    });
  });
};
A.psv = () => {
  ME.n = $("#mn").value.trim() || ME.n;
  const st = RNG[PR.dist][3];
  if (PF.now) {
    PR.now = PF.now;
    PR.goal = Math.max(RNG[PR.dist][0], Math.min(PF.goal, PF.now - st));
  }
  save();
  closeSheet();
  re();
  toast("저장했어요");
};
const RC = [];
/** 끝낸 헬스: {d 날, n 이름, s 초, mv 동작 수, rd 세트, id}. 새것부터. 러닝의 합과 배지에는 안 섞는다. */
const RGY = [], rgm = (L) => L.reduce((t, x) => t + Math.max(1, Math.round(x.s / 60)), 0), rgt = (m) => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`, rgx = (x) => [x.mv ? `동작 ${x.mv}개` : "", x.rd ? `${x.rd}세트` : ""].filter(Boolean).join(", ");
/** 달이 바뀌는 곳마다 몇 월인지. 올해가 아니면 몇 년인지도(목록에는 날짜만 있어서 여러 달이면 알 수 없었다). */
const rcm = (d, was) => was && was.getMonth() === d.getMonth() && was.getFullYear() === d.getFullYear() ? "" : `<h3 class="rcm">${d.getFullYear() === +TODAY.slice(0, 4) ? "" : `${d.getFullYear()}년 `}${d.getMonth() + 1}월</h3>`;
/** 휴대폰 기록의 헬스 묶음. 러닝이 없으면 맨 위 큰 숫자도 헬스로. */
const rgs = () => !RGY.length ? "" : `${RC.length ? `<div class="p row rgh" style="align-items:baseline;justify-content:space-between;margin-top:30px"><h2 class="h2" style="margin:0">헬스</h2><b class="mut">${RGY.length}회, ${rgt(rgm(RGY))}</b></div>` : `<div class="p"><div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:104px">${rgm(RGY)}</span><b class="s20" style="padding-bottom:12px">분</b></div><p class="b mut">헬스 ${RGY.length}회</p></div>`}<div class="rcg">${RGY.map((x, i) => `${rcm(pd(x.d), i && pd(RGY[i - 1].d))}<button ${a("gr9", x.id)} aria-label="${+x.d.slice(8)}일 ${x.n}"><b class="s13 mut">${+x.d.slice(8)}일 ${WD[pd(x.d).getDay()]}</b><span class="rl"><span style="display:grid;place-items:center;height:100%;color:var(--ac)">${ic("gym", 46)}</span></span><span class="nw"><span class="n" style="font-size:26px">${Math.max(1, Math.round(x.s / 60))}</span><b class="s13"> 분</b></span><b class="s13 el mut" style="display:block">${x.n}</b></button>`).join("")}</div>`;
/** 헬스 기록 하나. */
A.gr9 = (id) => {
  const x = RGY.find((q) => q.id === id);
  x && sheet(`<div class="p"><h2 class="h2">${x.n}</h2><p class="b mut">${T9.dfull(x.d)}</p><div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:72px">${Math.max(1, Math.round(x.s / 60))}</span><b class="s20" style="padding-bottom:10px">분</b></div>${rgx(x) ? `<p class="b">${rgx(x)}</p>` : ""}${A.grx ? `<button class="btn gh" style="margin-top:20px" ${a("grx", x.id)}>지우기</button>` : ""}</div>`);
};
RC.unshift(...(S.rcx || []).filter((x) => x[5]));
const rpn = (n) => n;
const rcf = (x) => {
  const m = x[5];
  if (!m || !m.ci) return null;
  let c = COURSES.find((z) => z.i === m.ci);
  if (!c && m.c) {
    c = m.c;
    COURSES.push(c);
  }
  return c;
};
const rcc = (x) => x[5] && x[5].ind ? null : rcf(x) || COURSES.find((z) => z.n.startsWith(x[1]) && z.ph) || null, rcd = (x) => iso(recDay(x)) === TODAY ? "오늘" : md(recDay(x));
const rpth = (c, km) => {
  const P = c.p, o = [P[0]];
  let left = Math.max(0.02, km);
  for (let i = 1; i < P.length; i++) {
    const [a2, b] = [P[i - 1], P[i]], d = Math.hypot((b[0] - a2[0]) * 111.2, (b[1] - a2[1]) * 88.2);
    if (d >= left) {
      const k = left / d;
      o.push([a2[0] + (b[0] - a2[0]) * k, a2[1] + (b[1] - a2[1]) * k]);
      return o;
    }
    left -= d;
    o.push(b);
  }
  return o;
}, rcp = (x) => {
  const c = rcc(x);
  return c ? x[5] ? window.RT8 ? RT8.to(c, x[5].rt && x[5].rt.i === c.i ? x[5].rt : RT8.of(c, x[2]), x[2]) : rpth(c, x[2]) : out8(c, x[2]) : null;
};
const rw8 = () => {
  const o = Run.o || {}, c = wd5() && COURSES[o.crs] || NOCRS();
  if (!o.rt || o.rt.i !== c.i) {
    const x = o.u && (Plan.find(o.u) || [])[2], g = x && x.fg || o.g;
    o.rt = RT8.of(c, o.kv || (g ? g[1] || (g[2] ? RT8.e20(g[2]) : 999) : x ? RT8.tk(x) : o.free ? 999 : RT8.e20(o.m || 30)));
  }
  return [c, o.rt];
}, rq8 = (km) => {
  const [c, r] = rw8();
  return RT8.to(c, r, km);
};
const dk8 = (a2, b) => Math.hypot((b[0] - a2[0]) * 111.2, (b[1] - a2[1]) * 88.2), ln8 = (P) => P.reduce((t, v, i) => i ? t + dk8(P[i - 1], v) : 0, 0), ch8 = /* @__PURE__ */ new Map(), way9 = (c) => {
  if (ch8.has(c)) return ch8.get(c);
  const pool = COURSES.filter((z) => !z.l && !z.rv && z.ph && z !== c && /강|천/.test(z.n) && !/^(d2|j\d|rv)/.test(z.i)), st = c.n.slice(0, 3), grow = (P) => {
    const U = /* @__PURE__ */ new Set();
    let q = P.slice();
    while (ln8(q) < 6.6) {
      const e = q.at(-1), L = pool.filter((z) => !U.has(z)).map((z) => {
        const a2 = dk8(e, z.p[0]), b = dk8(e, z.p.at(-1));
        return [Math.min(a2, b) - (z.n.startsWith(st) ? 0.3 : 0), z, b < a2, Math.min(a2, b)];
      }).filter((z) => z[3] < 0.7).map((z) => [...z, z[2] ? z[1].p.slice().reverse() : z[1].p]).filter((z) => {
        const m = z[4][Math.floor(z[4].length / 2)];
        return Math.min(...q.map((v) => dk8(v, m))) > 0.35;
      }).sort((a2, b) => a2[0] - b[0])[0];
      if (!L) break;
      U.add(L[1]);
      q = q.concat(L[4]);
    }
    return q;
  };
  const A_ = grow(c.p), B_ = grow(c.p.slice().reverse()).reverse(), r = ln8(A_) >= 6.2 || ln8(A_) >= ln8(B_) ? A_ : B_;
  ch8.set(c, r);
  return r;
}, out8 = (c, km) => c.l ? km < c.km ? rpth(c, km) : c.p : rpth({ p: way9(c) }, km / 2);
const han5 = (km) => {
  const g = (i, r) => {
    const c = COURSES.find((z) => z.i === "hangang-" + i), p = c ? c.p : [];
    return r ? [...p].reverse() : p;
  }, A2 = [...g("north-mapodaegyo-seongsandaegyo", 1), ...g("north-dongjakdaegyo-mapodaegyo", 1)], S_ = [...g("south-dongjakdaegyo-mapodaegyo"), ...g("south-mapodaegyo-seongsandaegyo")];
  return km < 21.5 ? [...A2, ...S_] : [...A2, ...g("south-donghodaegyo-dongjakdaegyo", 1), ...g("south-donghodaegyo-dongjakdaegyo"), ...S_, ...g("south-gayangdaegyo-banghwadaegyo"), ...g("south-gayangdaegyo-banghwadaegyo", 1), ...g("north-seongsandaegyo-gayangdaegyo", 1)];
};
const KT = { go() {
  if (KT.o !== Run.o || Run.e < KT.L.at(-1)[0] - 0.01) {
    KT.o = Run.o;
    KT.L = [[0, 0]];
  }
  const z = KT.L.at(-1);
  if (Run.e - z[0] > 90 && KT.md && (Run.sg || []).length > 1) {
    let b = 0, o = [], w = 0;
    for (const s of Run.sg) {
      const a2 = Math.max(z[0], b), q = Math.min(Run.e, b + s.m * 60);
      b += s.m * 60;
      if (q > a2) {
        w += (q - a2) / KT.md(s);
        o.push([q, w]);
      }
    }
    if (w) o.forEach(([e, k]) => KT.L.push([e, z[1] + (Run.km - z[1]) * k / w]));
    return;
  }
  if (Run.e - z[0] >= 2 || Run.km - z[1] >= 0.02) KT.L.push([Run.e, Run.km]);
}, L: [[0, 0]], at(v, i, j) {
  const L = KT.L, n = [Run.e, Run.km], Q = L.at(-1)[0] < n[0] ? [...L, n] : L;
  let a2 = 0, b = Q.length - 1;
  if (v >= Q[b][i]) return Q[b][j];
  while (b - a2 > 1) {
    const m = a2 + b >> 1;
    Q[m][i] <= v ? a2 = m : b = m;
  }
  const p = Q[a2], q = Q[b], w = q[i] - p[i];
  return w > 0 ? p[j] + (q[j] - p[j]) * (v - p[i]) / w : q[j];
}, e: (km) => KT.at(km, 1, 0), k: (e) => KT.at(e, 0, 1), sp() {
  const o = [];
  let a2 = 0;
  for (let k = 1; k <= Math.floor(Run.km + 1e-6); k++) {
    const b = Math.round(KT.e(k));
    o.push(b - a2);
    a2 = b;
  }
  return o;
}, seg() {
  if (/대회처럼/.test((Run.o || {}).n)) return [];
  let b = 0;
  const o = [];
  for (const s of Run.sg || []) {
    const z = Math.min(Run.e, b + s.m * 60);
    if (z - b < 1) break;
    const k0 = KT.k(b);
    o.push({ n: s.n, m: s.m9 || s.m, s: Math.round(z - b), k0: +k0.toFixed(3), km: +(KT.k(z) - k0).toFixed(3), d: s.km || 0, h: /^[ftr]$/.test(s.c) || /^[ftrh]$/.test(s.k9 || "") ? 1 : 0, r: s.c === "x" ? 1 : 0 });
    b = z;
    if (z >= Run.e) break;
  }
  return o;
} };
const nm7 = (o) => {
  const x = o.x9 || S.one9 && S.one9.x.u === o.u && S.one9.x || ((f) => f && f[2])(o.u && Plan.find(o.u));
  return x ? { n: GO222.nm(x), g: x.g || (x.fg ? "" : (LIB.find((z) => z.n === x.id) || {}).g || ""), u: x.u } : { n: o.n === FREE_ ? "자유 러닝" : GO222.row(o.n) || o.n, g: (LIB.find((z) => z.n === o.n) || {}).g || "" };
};
function rlog() {
  const o = Run.o || (Run.o = { n: "이지런" }), k = Run.e + " " + Run.km;
  if (Run.e < 60 || o._r === k) return;
  o._r = k;
  const c = COURSES[o.crs], ind = Run.ind ? 1 : 0, x = [T0.getDate(), Run.nl ? "러닝" : ind ? "실내 러닝" : c ? c.n : "달리기", +Run.km.toFixed(2), mmss(Run.e), 1, { ind, dt: TODAY, ci: c ? c.i : null, c: c && c.far ? c : null, ...ind || Run.nl ? {} : { rt: rw8()[1] }, sp: ind ? [] : KT.sp(), t7: { ...nm7(o), hn: (Run.sg || []).filter((s) => /^[ftr]$/.test(s.c) || /^[ftrh]$/.test(s.k9 || "")).length }, sg: KT.seg() }];
  RC.unshift(x);
  S.rcx = [x, ...S.rcx || []].slice(0, 30);
  save();
}
{
  const f = live;
  live = function() {
    KT.go();
    if (Run._so !== Run.o) {
      Run._so = Run.o;
      Run._sp = [];
    }
    const q = Run._sp;
    if (Run.km > 0 && Math.floor(Run.km) > q.length) {
      const d = (Run.e - q.reduce((a2, b) => a2 + b, 0)) / (Math.floor(Run.km) - q.length);
      while (Math.floor(Run.km) > q.length) q.push(d);
    }
    return f();
  };
}
{
  const f = A.rend;
  A.rend = (...x) => {
    rlog();
    return f(...x);
  };
}
{
  const f = A.rstop;
  A.rstop = () => {
    f();
    if (Run.e < 60) {
      const p = $("#layer .mut");
      if (p) p.textContent = `${mmss(Math.floor(Run.e))} 달렸어요. 1분이 안 돼서 기록에는 안 남아요`;
    }
  };
}
{
  const f = R.rdone;
  R.rdone = (x) => {
    let h = f(x);
    const c = COURSES[Run.o && Run.o.crs] || NOCRS();
    h = h.replace(rline(c.p, "#fff"), Run.km < 0.3 ? "" : rline(rq8(Run.km), "#fff"));
    if (Run.e < 60) h = h.replace(mmss(Run.e), mmss(Math.floor(Run.e))).replace(feels(), "").replace(/<div class="fix[^"]*">[\s\S]*$/, `<div class="fix"><button class="btn" ${a("rsv")}>닫기</button></div>`);
    return h;
  };
}
{
  const f = R.qdone;
  R.qdone = (p) => f({ ...p, L: p.L.filter((o) => o.k !== "run" || o.u) });
}
{
  const f = liveMap;
  liveMap = function(at) {
    const c = COURSES[Run.o && Run.o.crs] || NOCRS(), q = rq8(Run.km), P = pxy(q, 14), z = P.at(-1);
    if (window.MP10 && MP10.on() || c.far || P.some((v) => v[0] < 4 || v[0] > 996 || v[1] < 4 || v[1] > 1296)) return cmap({ ...c, p: q }, 390, 300, void 0, 7);
    const d = "M" + P.map((v) => v.join(" ")).join("L");
    return `<div style="position:absolute;left:50%;top:50%;transform:translate(${-z[0]}px,${-z[1]}px);width:1000px;height:1300px"><img src="${mimg(14)}" width="1000" height="1300" alt="네이버 지도" style="max-width:none"><svg width="1000" height="1300" style="position:absolute;inset:0"><path d="${d}" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff4a34" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${z[0]}" cy="${z[1]}" r="10" fill="#ff4a34" stroke="#fff" stroke-width="4"/></svg></div>`;
  };
}
const fsv = () => {
  S.fdx = FD.filter((z) => z.my).slice(0, 30);
  save();
};
addEventListener("pagehide", fsv);
FD.unshift(...S.fdx || []);
for (const k of ["pogo", "fm2", "cs2", "lk"]) {
  const f = A[k];
  if (f) A[k] = (...x) => {
    const n = FD.length, v = f(...x);
    if (k === "pogo" && FD.length > n) FD[0].my = 1;
    fsv();
    return v;
  };
}
A.torec = () => {
  const c = cur(), i = c.n === "recd" ? c.p.i : (rlog(), 0);
  tabgo("meet", "meet", { t: "feed" });
  A.post("run");
  PO.r = i;
  re();
};
R.rec = () => {
  const tot = RC.reduce((s, x) => s + x[2], 0);
  return `${top_("기록")}<div class="p"><div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:104px">${tot.toFixed(0)}</span><b class="s20" style="padding-bottom:12px">km</b></div><p class="b mut">${RC.length}회, ${((m) => `${Math.floor(m / 60)}시간 ${m % 60}분`)(Math.round(RC.reduce((s, x) => s + x[3].split(":").reduce((q, z) => q * 60 + +z, 0), 0) / 60))}</p></div><div class="rcg">${RC.map((x, i) => {
    const c = rcc(x);
    return `${rcm(recDay(x), i && recDay(RC[i - 1]))}<button ${a("go", "recd", JSON.stringify({ i: RC.indexOf(x) }))} aria-label="${x[0]}일 ${rpn(x[1])}"><b class="s13 mut">${x[0]}일 ${WD[recDay(x).getDay()]}</b><span class="rl">${c ? rline(rcp(x), "var(--ac)", 4) : `<span style="display:grid;place-items:center;height:100%;color:var(--ac)">${ic2("shoe", 46)}</span>`}</span><span class="nw"><span class="n${String(x[2]).length > 4 ? ` rk${Math.min(6, String(x[2]).length)}` : ""}" style="font-size:26px">${x[2]}</span><b class="s13"> km</b></span><b class="s13 el mut" style="display:block">${rpn(x[1])}</b></button>`;
  }).join("")}</div>`;
};
const rh9 = () => {
  const v = document.querySelector("#view");
  return document.querySelector("#app.wide") || !v || v.clientHeight >= 720 ? 270 : 184;
};
R.recd = ({ i }) => {
  const x = RC[i], c = rcc(x), T = x[3].split(":").reduce((q, z) => q * 60 + +z, 0), p = x[2] ? T / x[2] : 0, K = x[5] ? x[5].sp : [], mn = Math.min(...K), up = x[5]?.r?.up;
  return `${top_(rcd(x))}<div style="position:relative;height:${rh9()}px;overflow:hidden;background:var(--sf)"${c ? "" : ' class="nomap"'}>${c ? cmap({ ...c, p: rcp(x) }, 390, rh9(), void 0, 7) : `<div style="position:absolute;inset:16px 0">${m3("run", "", { live: 1 })}</div>`}</div><div class="p"><h1 class="d d24" style="margin-top:18px">${rpn(x[1])}</h1><div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:92px">${x[2]}</span><b class="s20" style="padding-bottom:10px">km</b></div><div class="row ${wd5() ? "" : "d3c"}" style="margin-top:12px${up >= 0 ? ";flex-wrap:wrap" : ""}">${[["시간", x[3]], ["평균 페이스", N5.pf(p)], ["예상 칼로리", Math.round(x[2] * 62)], ...up >= 0 ? [["오르막", up + "m"]] : []].map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><div class="n" style="font-size:32px">${v}</div></div>`).join("")}</div>${K.length ? `<div class="sec"><h2>구간 페이스</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px">${K.map((v, j) => `<div style="border-radius:min(16px,var(--r));padding:10px 8px 10px 10px;background:${v === mn && wd5() ? "var(--go)" : "var(--sf)"};${v === mn && wd5() ? "color:var(--ongo)" : ""}"><span class="s13 b ${wd5() ? "" : "d3b"}">${j + 1}km${j === K.indexOf(mn) ? wd5() ? " 최고" : "<i>최고</i>" : ""}</span><div class="n" style="font-size:24px">${N5.pf(v)}</div></div>`).join("")}</div></div>` : ""}</div><div style="height:100px"></div><div class="fix">${c && wd5() ? `<button class="btn gh" ${a("go", "crs", JSON.stringify({ i: COURSES.indexOf(c) }))}>코스 보기</button>` : ""}<button class="btn" ${a("torec")}>피드에 게시</button></div>`;
};
const CL = [["garmin", "가민", "포러너, 피닉스, 베뉴", "#1372c4"], ["sh", "삼성헬스", "갤럭시 워치", "#1d8f6b"], ["hc", "다른 기기", "헬스 커넥트 연동", "#2b2f38"]];
R.conn = () => `${top_("기기 연결")}<div class="p" style="margin-top:6px">${CL.map(([k, n, s, c]) => `<div class="li" style="min-height:78px"><span style="width:48px;height:48px;border-radius:16px;background:${c};color:#fff;display:grid;place-items:center;flex:none">${ic(k === "strava" ? "flag" : k === "apple" || k === "sh" ? "heart" : "watch", 26)}</span><span class="f1"><b>${n}</b><br><span class="s14 mut">${CN[k] ? "연결됨, 방금 동기화" : wd5() ? s : k === "garmin" ? "가민 커넥트" : k === "hc" ? "헬스 커넥트" : s}</span></span>${CN[k] ? `<button class="btn sm gh" ${a("cno", k)}>연결 해제</button>` : `<button class="btn sm" ${a("cng", k)}>연결</button>`}</div>`).join("")}</div>`;
A.cng = (k) => {
  const n = CL.find((x) => x[0] === k)[1];
  sheet(`<div class="p" style="text-align:center"><b class="d d24">${n}에서 가져올게요</b><div class="row" style="justify-content:center;gap:26px;margin:24px 0">${[["거리", "flag"], ["심박", "heart"], ["페이스", "watch"]].map(([t, i]) => `<div>${ic(i, 34)}<b class="s14" style="display:block;margin-top:6px">${t}</b></div>`).join("")}</div>${k === "garmin" && wd5() ? `<p class="mut b" style="margin-bottom:18px">가민 커넥트 앱에서 한 번만 허락하면<br>달릴 때마다 저절로 들어와요</p>` : ""}<button class="btn" ${a("cnd", k)}>${k === "garmin" ? "가민 커넥트 열기" : n + " 열기"}</button></div>`);
};
A.cnd = (k) => {
  CN[k] = 1;
  S.cn = CN;
  save();
  closeSheet();
  re();
  toast(CL.find((x) => x[0] === k)[1] + " 연결했어요");
};
A.cno = (k) => {
  CN[k] = 0;
  save();
  re();
  toast("연결을 해제했어요", () => {
    CN[k] = 1;
    save();
  });
};
const SW = S.sw || (S.sw = { rain: 1, plan: 1, race: 1, talk: 1, like: 0, night: 1, pub: 1, feed: 1, here: 0 });
const swl = (L) => L.map(([k, n, s]) => `<div class="li" style="min-height:64px"><span class="f1"><b>${n}</b>${s ? `<br><span class="s14 mut">${s}</span>` : ""}</span>${sw(SW[k], "swt", k)}</div>`).join("");
SW.auto ??= 1;
SW.keep ??= 1;
SW.buz ??= 1;
const ST = { rset: () => ["달릴 때", swl([["auto", "자동 일시정지", "신호등에서도 편하게"], ["keep", "화면 꺼짐 방지"], ["buz", "1km마다 진동"], ["here", "정모 위치 공유 보이기", "달리는 동안만"]].filter((r) => r[0] !== "auto" && r[0] !== "buz" || !window.NOG9 || !NOG9()))], noti: () => ["알림 종류", swl([wd5() ? ["rain", "비 오기 전에", "한 시간 전에 알려요"] : ["rain", "비 예보", "1시간 전"], ["plan", "오늘 훈련"], ["race", "대회 접수"], ["talk", "새 톡"], ["like", "응원과 댓글"]])], who: () => ["사진 모델", `<div class="row" style="gap:12px">${[["f", "여자"], ["m", "남자"]].map(([k, n]) => `<button class="f1" style="text-align:center" aria-pressed="${(S.who || "f") === k}" ${a("whs", k)}><span style="display:block;height:230px;border-radius:min(22px,var(--r));background:var(--sf);overflow:hidden;box-shadow:0 0 0 ${(S.who || "f") === k ? "3px var(--act)" : "0 transparent"}"><img src="look/me_${k}.webp" alt="" style="height:100%;width:100%;object-fit:contain"></span><b style="display:block;margin-top:10px">${n}</b></button>`).join("")}</div>`], brd: () => ["옷 브랜드", `<div class="bdg">${BRD.filter((b) => brok(b[0])).map(([k, n, e]) => {
  const o = sbr() === k, f = brpic(k);
  return `<button class="${o ? "on" : ""}" aria-pressed="${o}" ${a("brs", k)}><span class="bdp"><img src="look/${f}.webp" alt=""></span><b class="row bdn">${o ? ic("check", 18) : ""}${n}</b></button>`;
}).join("")}</div>`], priv: () => ["도움말과 약관", [["문의하기", "기록 다운로드"], ["이용약관", "개인정보 처리방침", "위치기반서비스 약관", "오픈소스 라이선스"], ["로그아웃", "회원 탈퇴"]].map((L) => `<div class="sgp">${L.map((n) => `<button class="li" style="min-height:50px;padding:4px 0" ${n === "문의하기" ? a("st", "ask") : a("pv", n)}><b class="f1" ${n === "회원 탈퇴" ? 'style="color:var(--mut)"' : ""}>${n}</b>${/아웃|탈퇴/.test(n) ? "" : `<span class="mut">${ic("right", 18)}</span>`}</button>`).join("")}</div>`).join("")], ask: () => ["문의하기", `<textarea aria-label="문의 내용" rows="5" placeholder="불편한 점이나 바라는 점" style="width:100%;background:var(--sf);border-radius:18px;padding:16px 18px;resize:none;display:block"></textarea><button class="btn" style="margin-top:12px" ${a("asks")}>보내기</button>`] };
A.st = (k) => {
  const [t, h] = ST[k]();
  ST.k = k;
  sheet(`<div class="p"><h2 class="h2">${t}</h2>${h}</div>`);
};
const brpic = (k) => ["cool", "cold", "mild", "hot", "night", "rain", "frz", "dust"].map((w) => `${who()}_${k}_${w}`).find((x) => LOOKS[x]);
A.brs = (k) => {
  S.br = k;
  save();
  re();
  const y = $(".sh").scrollTop;
  A.st("brd");
  $(".sh").style.animation = "none";
  $(".sh").scrollTop = y;
  if (!brpic(k)) toast(`사진이 다 되기 전에는 ${brnow("cool")[1]} 옷으로 보여요`);
};
A.whs = (k) => {
  S.who = k;
  save();
  closeSheet();
  re();
};
A.swt = (k, b) => {
  SW[k] = SW[k] ? 0 : 1;
  if (k === "plan" && !document.querySelector("#app.wide")) S.al9 = SW.plan ? S.al9p || "m" : (S.al9 && S.al9 !== "x" ? S.al9p = S.al9 : 0, "x");
  save();
  if (!document.querySelector("#app.wide") && cur().n === "set9") {
    const y = view().scrollTop;
    re();
    view().scrollTop = y;
  }
  if ($("#mn")) {
    b.classList.toggle("on", !!SW[k]);
    b.setAttribute("aria-checked", !!SW[k]);
    return;
  }
  A.st(ST.k);
  $(".sh").style.animation = "none";
};
A.pv = (n) => {
  if (n === "회원 탈퇴" || n === "로그아웃") return dlg(`<b class="s20">${n === "로그아웃" ? "로그아웃할까요?" : "정말 탈퇴할까요?"}</b>${n === "회원 탈퇴" ? '<p class="mut" style="margin-top:6px">모든 기록이 삭제돼요</p>' : ""}<div class="row" style="margin-top:20px"><button class="btn gh" ${a("close")}>취소</button><button class="btn" ${a("pv2", n)}>${n === "로그아웃" ? "로그아웃" : "탈퇴"}</button></div>`);
  PAGE(n);
};
A.pv2 = () => {
  closeSheet();
  ;
};
A.asks = () => {
  const t = $(".sh textarea");
  if (!t.value.trim()) {
    t.focus();
    return toast("문의 내용을 입력해 주세요");
  }
  closeSheet();
  toast("문의를 보냈어요. 답변은 알림으로 알려 드려요");
};
