const VO = [{ k: "g", n: "건우", s: "담백하고 든든하게", f: "g_hi", c: "#2f63cf" }, { k: "m1", n: "태식", s: "육상부 코치처럼 툭툭", f: "v_m1", c: "#1f7a55" }, { k: "f2", n: "소희", s: "크루 언니처럼 신나게", f: "v_f2", c: "#c23a5e" }, { k: "m5", n: "강철", s: "조교처럼 짧고 세게", f: "v_m5", c: "#23262d" }, { k: "f3", n: "다온", s: "지칠 때 다독다독", f: "v_f3", c: "#7a52c7" }, { k: "m4", n: "준혁", s: "마라톤 중계하듯이", f: "v_m4", c: "#b3440f" }, { k: "f1", n: "은정", s: "몸을 잘 아는 치료사처럼", f: "v_f1", c: "#14707f" }, { k: "m6", n: "윤슬", s: "밤 라디오처럼 낮게", f: "v_m6", c: "#3a3f7d" }, { k: "f4", n: "세라", s: "시크하게 콕 집어서", f: "v_f4", c: "#8a2f6b" }];
const TK = [["기록만", "1km마다 거리와 페이스"], ["1분마다", "기록에 자세와 호흡 한마디"], ["쉬지 않고", "처음부터 끝까지 옆에서"]];
const ACT = [[0, 5, "아끼기", "천천히 나가게 붙잡아 줘요", "a1"], [5, 15, "자리 잡기", "허리, 시선, 팔을 하나씩 봐요", "a2"], [15, 21, "편하게", "숨을 맞추고 오늘 이야기를 시작해요", "a3"], [21, 25, "반을 넘기", "엉덩이로 미는 법을 꺼내요", "a4"], [25, 30, "고비 앞에서", "물과 힘 빼기를 챙겨요", "a5"], [30, 35, "가장 큰 고비", "가로등 하나씩 같이 세요", "a6"], [35, 40, "발 맞추기", "짧고 빠른 발, 하나 둘 구령", "a7"], [40, 42.2, "마지막", "남은 걸 다 쓰게 밀어 줘요", "a8"]];
const THD = [["호흡의 날", "a3", 2], ["팔치기와 시선", "a2", 1], ["가슴 펴고 잰걸음", "a7", 3], ["힘 빼는 날", "b4", 1], ["지루할 틈 없는 날", "b3", 0], ["엉덩이로 달리는 날", "a4", 3], ["몸에서 일어나는 일", "b2", 4], ["어제의 나를 넘는 날", "b1", 4], ["힘든 순간 넘기기", "a6", 4], ["처음 마음 떠올리기", "b5", 0]], THM = THD.map((q) => q[0]), AVI = [3, 1, 2, 0, 3, 4, 3, 0];
const LN = { a1: "지금은 빠르면 안 돼요. 오늘 이기는 사람은 뒤에서 웃는 사람이에요.", a2: "허리를 꼿꼿이 세우고, 시선은 20미터 앞. 팔꿈치는 뒤로 툭툭.", a3: "두 번 들이쉬고, 두 번 내쉬고. 말이 편하게 나오면 딱 맞아요.", a4: "벌써 반이에요. 다리가 아니라 엉덩이로 민다고 생각해 보세요.", a5: "목마르기 전에 물 두 모금. 손을 털고, 턱에 힘을 풀어요.", a6: "여기가 벽이에요. 다음 가로등까지만 같이 가요.", a7: "턱을 살짝 당기고 가슴을 펴요. 발은 짧게, 대신 빠르게.", a8: "여기까지 온 건 전부 본인 다리예요. 다 쓰고 가요.", b1: "어제의 나는 여기까지 못 왔어요. 이제 한 걸음 한 걸음이 새 기록이에요.", b2: "다리가 무거운 건 고장이 아니라 기름이 바뀌는 중이에요.", b3: "재미있는 얘기 하나. 사람은 긴 거리에서 말보다 잘 달려요.", b4: "어깨부터 볼까요. 귀에서 멀어지게 툭 내려놓아요.", b5: "왜 신청했는지 기억나요? 그날의 마음을 꺼낼 시간이에요.", hi: "오늘은 제가 끝까지 같이 뛸게요. 어깨 힘 빼고 출발해요." };
const LT = { hi: ["shoulders"], a1: [], a2: ["back", "core"], a3: ["chest"], a4: ["glutes", "hams"], a5: ["shoulders", "arms"], a6: ["quads"], a7: ["calves", "chest"], a8: ["quads", "glutes", "calves"], b1: ["core"], b2: ["quads"], b3: [], b4: ["shoulders", "arms"], b5: ["chest"] };
const VL = { "m1": ["자, 어깨 한번 툭 떨어뜨리고. 좋아요, 지금 그 리듬이에요. 시선은 이십 미터 앞, 거기만 봐요.", "허리 펴고, 턱 살짝 당기고. 좋아요, 그대로.", "숨은 두 번 들이쉬고, 두 번 뱉고. 하나 둘, 하나 둘.", "팔은 앞으로 말고 뒤로 치는 거예요. 툭, 툭.", "힘든 거 정상이에요. 지금부터 느는 거예요."], "f2": ["와, 벌써 삼 킬로미터예요! 저 앞에 가로등 보이죠? 거기까지만 살짝 올려 볼게요. 가요!", "우리 어깨 한번 돌리고 가요. 와, 훨씬 낫죠?", "입으로 후 하고 길게 뱉어 봐요. 오, 좋아요!", "지금 발소리 엄청 가벼워요. 이대로만 가요.", "여기서 멈추면 아깝잖아요. 저 나무까지만요!"], "m5": ["고개 들어. 허리 세워. 누가 벌써 걸으래. 백 미터만 더 가. 지금 가.", "허리 세워. 구부정하면 숨이 안 들어가.", "뱉어. 끝까지 뱉어. 그래야 들어온다.", "발 끌지 마. 땅을 짧게 치고 떼.", "힘들어? 다들 힘들어. 한 발 더."], "f3": ["많이 힘들죠. 알아요. 근데 여기까지 온 것도 당신이에요. 한 걸음만, 그다음에 또 한 걸음.", "고개만 살짝 들어 볼까요. 하늘이 조금 보이죠.", "숨이 가쁘면 잠깐 늦춰도 돼요. 괜찮아요.", "손에 힘이 들어갔네요. 달걀 쥐듯이 살살.", "오늘 여기 나온 것만으로 이미 잘한 거예요."], "m4": ["오 킬로미터를 지났습니다! 이십육 분 사십 초, 어제보다 빠릅니다. 자, 이제 다리를 건넙니다.", "자, 어깨가 내려갑니다. 자세가 살아납니다.", "호흡이 안정적입니다. 두 번 들이쉬고, 두 번 내쉽니다.", "보폭이 짧아졌습니다. 아주 영리한 선택입니다.", "마지막 고비입니다. 그런데 멈추지 않습니다!"], "f1": ["골반이 뒤로 빠졌어요. 배꼽을 살짝 앞으로 민다고 생각해 보세요. 네, 훨씬 가벼워졌죠.", "발이 몸보다 앞에 떨어지고 있어요. 조금만 더 아래로 내려 보세요.", "코로 들이쉬고 입으로 길게. 배가 먼저 움직이면 맞아요.", "무릎이 안쪽으로 모이지 않게, 두 번째 발가락 쪽으로요.", "종아리가 당기면 보폭을 줄여 보세요. 금방 풀려요."], "m6": ["천천히 가도 괜찮아요. 오늘은 기록 말고, 발소리만 한번 들어 볼까요. 툭, 툭, 툭.", "어깨에 얹어 둔 하루를, 여기 내려놓고 가요.", "숨소리가 고르네요. 밤공기가 도와주나 봐요.", "발끝 말고, 발 전체로 가만히 디뎌 봐요.", "생각이 많으면 그냥 두세요. 달리다 보면 흩어져요."], "f4": ["음, 어깨가 귀까지 올라갔네요. 내려요. 뛰는 건 다린데 왜 어깨가 고생해요.", "턱 들지 마요. 숨길 막혀요.", "후, 길게. 네, 그렇게요.", "쿵쿵 소리 나죠. 살살 내려놔요.", "포기는 나중에 해요. 지금은 뛰어요."] };
const VT = ["hi", "a2", "a3", "a5", "b2"], vsay = (L) => window.C90 && C90.say(L) || (S.coach === "g" ? ["g_" + L, LN[L], L] : ((i) => [i ? `v_${S.coach}_${i}` : `v_${S.coach}`, VL[S.coach][i], VT[i]])(Run.li < 2 ? 0 : (Run.li - 2) % 4 + 1));
const vo = () => VO.find((x) => x.k === S.coach) || VO[0];
const wlk = (s) => /걷기|걸어|쉬기/.test(s.n || ""), pcw = (s) => wlk(s) ? [690, 720] : pc(s.c);
const Run = { cho: null, pick(k) {
  const it = lft().find((x) => x.k === "run");
  if (k === "today" && it) return { n: it.id, m: it.m };
  return { n: "이지런", m: 40 };
}, quiet() {
  Snd.stop();
  clearInterval(this.iv);
  this.iv = 0;
}, begin(o) {
  closeSheet();
  this.o = { ...o, free: o.n === "자유 러닝" && !(o.g && o.g.length > 1) };
  const G = o.g && o.g.length > 1 && o.g;
  this.sg = G ? [{ c: "e", m: G[1] ? G[1] * pc("e")[0] / 60 : G[2], n: G[1] ? "남은 거리" : "남은 시간" }] : this.o.free ? [{ c: "e", m: 60, n: "편하게" }] : segs(o.n, o.m);
  this.T = this.sg.reduce((x, s) => x + s.m, 0) * 60;
  {
    const X = LIB.find((x) => x.n === o.n);
    this.kz = X && X.km ? this.sg.reduce((q, s) => q + s.m * 60 / pcw(s)[0], 0) / X.km : 1;
  }
  this.e = 0;
  this.km = 0;
  this.sp = 1;
  this.p = false;
  this.li = 0;
  this.lt = 0;
  this.said = [];
  this.act = -1;
  this.ln = o.n === "자유 러닝" ? G ? G[0] : "자유 러닝" : o.n;
  this.cd = 3;
  this.map = false;
  this.lock = false;
  if (!document.querySelector("#app.wide")) S.tm9 = S.fp9 || "trk";
  Snd.stop();
  stack.push({ n: "live", p: {}, full: 1, stay: () => {
    A.rpause();
    return true;
  } });
  paint("up");
} };
const HM = { left: () => lft(), done: () => dne(), time() {
  const s = qsm(), w = won("w", s) ? WC.wm : 0, c = won("c", s) ? WC.cm : 0, work = tdm(lft());
  return { all: work + w + c, work, w, c };
}, fits() {
  const L = lft();
  if (!L.length || L.some((x) => x.rc)) return null;
  const [t, O] = hopt();
  return t < 25 ? null : { full: t, now: HB.sn && HB.sn.sig === hsig() ? HB.sn.t : t, opts: [...O, t] };
}, fit(t) {
  let z = HB.sn;
  if (!z || z.sig !== hsig()) z = HB.sn = { d: JSON.stringify(Plan.d), dl: JSON.stringify(PR.dl || {}), wc: { ...WC }, tot: htot(), it: Object.fromEntries(lft().map((x) => [x.u, x.m])) };
  Plan.d = JSON.parse(z.d);
  PR.dl = JSON.parse(z.dl);
  Object.assign(WC, z.wc);
  S.wcb = z.wc;
  const less = t < z.tot, K0 = less ? lft().filter((x) => x.k === "run" && x.src === "p" && (x.must || isHd(x))).map((x) => ({ ...x })) : [];
  let say = less ? squeeze(t) : "";
  z.t = t;
  z.kp = z.or = null;
  const g = K0.find((k) => {
    const y = lft().find((x) => x.u === k.u);
    return y && y.id !== k.id;
  });
  if (g && ((q) => isHd(q) || /걷뛰기/.test(q.id) && /걷뛰기/.test(g.id))(lft().find((x) => x.u === g.u))) lft().find((x) => x.u === g.u).hd = 1;
  else if (g) {
    const y = lft().find((x) => x.u === g.u);
    delete y.must;
    delete y.lg;
    y.hd = 1;
    z.or = g;
    z.base = JSON.stringify([Plan.d, PR.dl || {}]);
    say = HM.keep("m") || say;
  }
  Plan.save();
  z.sig = hsig();
  return { all: htot(), less, say };
}, unfit() {
  const z = HB.sn;
  return z && z.sig === hsig() ? HM.fit(z.tot) : null;
}, keep(k) {
  const z = HB.sn;
  if (!z || !z.or) return "";
  const [d, l] = JSON.parse(z.base);
  Plan.d = d;
  PR.dl = l;
  const x = { ...z.or, u: z.or.u + "k" };
  delete x.lt;
  let say = "";
  if (k !== "x") Plan.d[TODAY].push(x);
  const to = k === "m" ? HM.safe(x) : null;
  if (k === "m" && !to) k = "l";
  if (k === "l") {
    x.lt = 1;
    x.hd = 1;
    say = `${x.n} 이따가`;
  } else if (k === "m") say = mvto(x.u, to).say;
  else {
    const f = lft().find((y) => y.u === z.or.u);
    hand({ ...z.or }, TODAY, null);
    say = `${x.n} 건너뜀`;
  }
  z.kp = k;
  z.to = to || z.to || null;
  Plan.save();
  z.sig = hsig();
  return say;
}, safe: () => null, was: (x) => hold_(x), move(u, i = 0) {
  const f = Plan.find(u);
  if (!f || f[0] !== TODAY) return;
  const D = dne(), L = lft().filter((x) => x.u !== u);
  L.splice(Math.max(0, Math.min(L.length, i)), 0, f[2]);
  Plan.d[TODAY] = [...D, ...L];
  Plan.save();
}, warm: (k) => HM.time()[k], setWarm(k, m) {
  const h = wsh(qsm()) ? "h" : "";
  WC[h + k] = +m ? 1 : 0;
  if (+m) WC[k + "m"] = +m;
  wsv();
}, setMin(u, m) {
  const f = Plan.find(u);
  if (!f) return 0;
  const x = f[2];
  m = Math.round(m / 5) * 5;
  if (x.k === "run") {
    const l = lib(x.id);
    x.m = Math.max(l.a, Math.min(l.b, m));
  } else if (/^x\d/.test(x.id) && !x.mv && !SET(x.id).c) {
    x.id = xre(x.id, Math.max(5, Math.min(60, m)));
    x.rd = SET(x.id).rd;
    x.m = SET(x.id).m;
  } else {
    const r = [1, 2, 3, 4].map((r2) => [Math.abs(setm(x.id, r2, x.mv) - m), r2]).sort((p, q) => p[0] - q[0])[0][1];
    x.rd = r;
    x.m = setm(x.id, r, x.mv);
  }
  if (x.src === "p") x.hd = 1;
  Plan.save();
  return x.m;
}, put(k, id, m) {
  const x = dput(TODAY, Plan.mk(k, id, m));
  Plan.save();
  return () => {
    dcut(x.u);
    Plan.save();
  };
}, cut(u) {
  const f = Plan.find(u);
  if (!f) return () => {
  };
  const [k, i, x] = f, sn = x.ev && JSON.stringify([Plan.d, PR.dl || {}]), ub = hand(x, k, null);
  Plan.d[k].splice(i, 1);
  if (x.ev && x.ev.k === k) {
    dlx(k, x.ev.y);
    dput(k, x.ev.y);
  }
  Plan.save();
  return () => {
    if (sn) {
      const [d, l] = JSON.parse(sn);
      Plan.d = d;
      PR.dl = l;
    } else {
      ub();
      Plan.d[k].splice(i, 0, x);
    }
    Plan.save();
  };
}, go() {
  lft().length && qgo();
}, free({ km, min } = {}) {
  closeSheet();
  toff();
  Run.begin({ n: FREE_, g: km ? [fdn(km), km] : min ? [hsh(min), 0, min] : ["자유롭게"] });
}, inside: (v) => v == null ? !!Run.ind : (Run.ind = v ? 1 : 0, !!v) };
const FDK = [5, 10, 15, 21.1, 30, 42.2], FMT = [30, 60, 90, 120, 180, 240], FRE = { m: "n", d: 10, get t() {
  return TS.m;
}, set t(v) {
  TS.m = Math.max(10, Math.min(360, +v || 10));
} }, HSX = { get m() {
  return XS.m;
}, set m(v) {
  v = Math.max(5, Math.min(60, +v || 10));
  if (XS.m === v) return;
  XS.m = v;
  clearTimeout(HSX_.t);
  HSX_.t = setTimeout(save, 200);
}, k: null }, HSX_ = {}, fdn = (d) => d === 21.1 ? "하프" : d === 42.2 ? "풀코스" : d + "km";
const HB = { c: null };
const hrl = (g) => g === "q" ? LIB.filter((z) => !z.km && z.r[0] <= 20).sort((p, q) => p.r[0] - q.r[0]) : LIB.filter((z) => !z.km && z.g === g);
const hsub2 = (x) => `동작 ${(x.mv || SET(x.id).mv).length}개, ${x.rd ? x.rd + "세트" : GS.sets(GS.of(x.id))}`;
const hsid = () => HSX.sw && HSX.sw.key === "str|" + (HSX.k || "") + "|" + HSX.m ? HSX.sw.id : HSX.k ? hfi(HSX.k, HSX.m) : hrun(HSX.m).id;
function hsel() {
  if (HB.c === "str") {
    const id = hsid(), s = SET(id);
    return { k: "str", id, m: HSX.m, n: s.n, rd: s.rd, sub: hsub2({ id }), fr: 1 };
  }
  if (HB.c === "free") {
    if (FRE.m === "f") {
      const l = lib(FRE.f);
      return { k: "run", id: l.n, n: l.n, m: FRE.fm, sub: phr(l), fr: 1 };
    }
    return { k: "free", n: FRE.m === "n" ? "자유 러닝" : FRE.m === "d" ? fdn(FRE.d) + " 달리기" : hsh(FRE.t) + " 달리기" };
  }
  const x = lft()[0];
  return x ? { ...x, sub: x.k === "str" ? hsub2(x) : phr(lib(x.id)) } : { k: dne().length ? "done" : "none" };
}
A.hub = () => {
  IT.h = 0;
  toff();
  HB.c = "day";
  FRE.m = "n";
  HSX.k = null;
  HSX.sw = null;
  hub();
};
const hback = () => hub();
const hstp = (big, u, o) => `<span class="hss"><button class="ib" aria-label="줄이기" ${a("hadj", -1)}>${ic("minus", 20)}</button><span class="nw">${o ? `<s>${o}</s>` : ""}<span class="n">${big}</span><b>${u}</b></span><button class="ib" aria-label="늘리기" ${a("hadj", 1)}>${ic("plus", 20)}</button></span>`;
const hmm2 = (v) => v < 100 ? [v, "분"] : v % 60 ? [`${Math.floor(v / 60)}<b class="hu">시간</b> ${v % 60}`, "분"] : [v / 60, "시간"], hold_ = (x) => {
  const z = HB.sn;
  return z && x.u && z.sig === hsig() && z.it[x.u] > x.m ? z.it[x.u] : 0;
};
const wkdone = () => {
  if (!PR.on || pover()) return "";
  const L = wmu(wkno()), d = L.filter((z) => z[1].done).length;
  const n = L.length - d;
  return L.length ? n ? `이번 주 중요 ${n}개` : "이번 주 중요 완료" : "";
}, NB2 = ["", "하나", "둘", "셋", "넷"];
function hstg(x) {
  if (x.k === "done") return `<span class="hsp">${m3("stand")}</span><span class="hsx"><b class="d hsn">오늘<br>완료</b><span class="s14">${wkdone() || `${dne().length}개, 총 ${hm(tdm(dne()))}`}</span></span>`;
  if (x.k === "none") return hrest();
  const f = x.k === "free", o = hold_(x), t = f ? FRE.m === "n" ? "" : FRE.m === "d" ? hstp(FRE.d, "km") : hstp(...hmm2(FRE.t)) : x.k === "run" && lib(x.id).km ? `<b class="hsk">${hm(x.m)}</b>` : hstp(...hmm2(x.m), o);
  const pc_ = m3(x.k === "str" ? hreel(x)[0] : "run", "", { live: 1 }), nm = `${x.k === "run" ? `<span class="hstk">${trk(76, segs(x.id, x.m))}</span>` : ""}<b class="d hsn${x.n.length > 8 ? " lng" : ""}">${x.must ? pill : ""}${x.n}</b>${x.sub ? `<span class="s14 hsb">${x.sub}</span>` : ""}`, cad = x.k === "str" ? "" : `data-cad="${f ? 1 : cadk(lib(x.id))}"`;
  return f || x.fr ? `<span class="hsp" ${cad}>${pc_}</span><span class="hsx">${nm}${t}</span>` : `<button class="hsp" ${cad} aria-label="${x.n} 바꾸기" ${a("item", x.u)}>${pc_}</button><span class="hsx"><button class="hsi" ${a("item", x.u)}>${nm}</button>${t}</span><button class="ib hsd" aria-label="${x.n} 빼기" ${a("del", x.u)}>${ic("x", 20)}</button>`;
}
const hmis = () => (Plan.d[iso(dadd(T0, -1))] || []).find((x) => !x.done && !x.sk), hnext = () => Object.keys(Plan.d).filter((k) => k > TODAY).sort().map((k) => [k, (Plan.d[k] || []).find((x) => !x.done)]).find((z) => z[1]);
function hrest() {
  const p = wkdone();
  return `<span class="hsp">${m3("stand")}</span><span class="hsx"><b class="d hsn">휴식</b>${p ? `<span class="s14">${p}</span>` : ""}</span>`;
}
const dnm3 = (k) => diff(k) < 7 ? k === iso(dadd(T0, 1)) ? "내일" : WD[pd(k).getDay()] + "요일에" : md(pd(k)) + "에";
const hreel = (x) => {
  const L = (x.mv || SET(x.id).mv).filter(mvk), W2 = (k) => {
    const q = MVS[mvk(k)[0]];
    return q[0] / q[1];
  }, T = L.filter((k) => W2(k) < 1.3);
  return T.length ? T : L.length ? L : SET(x.id).mv;
};
const cadk = (x) => +(1 + 0.08 * ((why(x)[3] || 3) - 3)).toFixed(2), cadon = (r) => r.querySelectorAll("[data-cad]").forEach((e) => {
  const c = e.querySelector("canvas"), k = +e.dataset.cad;
  if (c) c._clock = () => performance.now() / 1e3 * k;
});
const hadr = () => `<div class="had">${[["run", "러닝", "plus"], ["str", "헬스", "plus"], ["fav", "즐겨찾기", "star"]].map(([g, n, i]) => `<button ${a("hadd", g)}>${ic(i, 20, i === "star")}<b>${n}</b></button>`).join("")}</div>`;
const hrow2 = (q, r, at) => {
  const o = hold_(q);
  return `<div class="hln"><button class="row f1" style="gap:12px;min-width:0" ${at || a("item", q.u)}><span class="hli">${dpic(q, 52)}</span><span class="f1"><b class="el" style="display:block">${q.must ? pill : ""}${q.n}</b><span class="s14 mut">${o ? `<s>${hm(o)}</s> ` : ""}${hm(dmin(q))}</span></span></button>${r}</div>`;
};
const hmvr = (x) => {
  const L = (x.mv || SET(x.id).mv).filter(mvk);
  return `<${x.u ? `button ${a("item", x.u)}` : "div"} class="hmr" aria-label="동작 ${L.length}개">${L.slice(0, 4).map((k) => `<span>${m3(k)}</span>`).join("")}${L.length > 4 ? `<b class="n">+${L.length - 4}</b>` : ""}</${x.u ? "button" : "div"}>`;
};
function hwx() {
  const p = PAT.find((q) => q[0] === PR.at);
  if (!PR.on || !p || !lft().some((x) => x.k === "run") || Run.ind) return "";
  const w = W.find((x) => x.day === 0 && x.H === p[2]);
  if (!w) return "";
  const r = rlv(w);
  return `<div class="hwx">${ic(r[1] ? "umb" : p[0] === "pm" ? "moon" : "sun", 18)}<b>${hh(p[2])}, ${w.t}도${r[1] ? `, ${r[0]} ${amt(w)}` : dusty(w) ? ", " + dwn(w) : ", 비 없음"}</b></div>`;
}
IC.umb = "M3 12a9 9 0 0 1 18 0zM12 12v6.500a2 2 0 0 0 4 0M12 3v0";
function hmid(x) {
  if (HB.c === "str") return `<div class="p">${hmvr(x)}<div class="g4" style="margin-top:12px">${[10, 20, 30, 60].map((v) => `<button class="${HSX.m === v ? "on" : ""}" aria-pressed="${HSX.m === v}" ${a("hsm", v)}><b>${v}분</b></button>`).join("")}</div><button class="btn gh" style="margin-top:8px" ${a("hone")}>동작 하나</button>${S.hfav.length ? `<b class="hlb" style="margin:18px 0 8px">즐겨찾기</b><div class="hs" style="margin:0 -20px">${S.hfav.map((k) => `<button class="chip ${HSX.k === k ? "on" : ""}" aria-pressed="${HSX.k === k}" ${a("hsk", k)}>${ic("star", 16, 1)}${SET(hfi(k, HSX.m)).n}</button>`).join("")}</div>` : ""}</div>`;
  if (HB.c === "free") return `<div class="p">${seg3([["n", "그냥"], ["d", "거리"], ["t", "시간"]], FRE.m, "hfm")}${"dt".includes(FRE.m) ? `<div class="g3">${(FRE.m === "d" ? FDK : FMT).map((v) => `<button class="${FRE[FRE.m] === v ? "on" : ""}" aria-pressed="${FRE[FRE.m] === v}" ${a("hfr", v)}>${FRE.m === "d" ? fdn(v) : hsh(v)}</button>`).join("")}</div>` : ""}${S.favs.length ? `<b class="hlb" style="margin:18px 0 8px">즐겨찾기</b><div class="hs" style="margin:0 -20px">${S.favs.map((n) => `<button class="chip ${FRE.m === "f" && FRE.f === n ? "on" : ""}" aria-pressed="${FRE.m === "f" && FRE.f === n}" ${a("hff", n)}>${ic("star", 16, 1)}${n}</button>`).join("")}</div>` : ""}</div>`;
  const L = lft(), D = dne(), z = hnext(), m = hmis(), tk = iso(dadd(T0, 1)), tm = (Plan.d[tk] || []).find((q) => !q.done);
  let h = hwx();
  if (x.k === "str") h += hmvr(x);
  if (L.length > 1) h += `<b class="hlb">그다음</b>${L.slice(1).map((q) => hrow2(q, `<button class="chip" aria-label="${q.n} 먼저 하기" ${a("hfst", q.u)}>먼저</button><button class="ib" aria-label="${q.n} 빼기" ${a("del", q.u)}>${ic("x", 20)}</button>`)).join("")}`;
  if (!L.length && !D.length) {
    if (m) h += `<b class="hlb">어제 못 한 것</b>${hrow2(m, `<button class="chip on" ${a("mv", m.u, TODAY)}>오늘로</button>`)}`;
    if (z) h += `<b class="hlb">${z[0] === tk ? "내일" : diff(z[0]) < 7 ? WD[pd(z[0]).getDay()] + "요일" : md(pd(z[0]))}</b>${hrow2(z[1], `<button class="chip ${m ? "" : "on"}" ${a("mv", z[1].u, TODAY)}>오늘로</button>`)}`;
    h += `<b class="hlb">가볍게</b>${hrow2({ k: "str", id: hrun(10).id, m: 10, n: SET(hrun(10).id).n }, `<button class="chip" ${a("hlt")}>담기</button>`, a("hlt"))}`;
  }
  if (D.length && L.length) h += `<b class="hlb">한 것</b>`;
  h += D.map((q) => hrow2(q, `<span class="hok">${ic("check", 20)}</span>`)).join("");
  if (!L.length && D.length && tm) h += `<b class="hlb">내일</b>${hrow2(tm, "")}`;
  h += `<b class="hlb">더 담기</b>${hadr()}`;
  if (!tdl().length && !PR.on) h += `<button class="btn gh" ${a("newp")}>${ic("cal", 20)}프로그램 만들기</button>`;
  return `<div class="p col" style="gap:8px">${h}</div>`;
}
A.hlt = () => {
  const h = hrun(10), x = dput(TODAY, Plan.mk("str", h.id, 10));
  dref();
  toast("오늘에 담음", dun(() => dcut(x.u)));
};
const qsm = () => {
  const L = lft();
  return L.length && L.every((x) => x.k === "str") ? tdm(L) : null;
}, hsm = (x) => HB.c === "str" ? HSX.m : HB.c === "free" || HB.c === "both" ? null : qsm();
const htot = () => tdm(lft()) + wadd(qsm()), hsig = () => JSON.stringify([Plan.d, WC]), hopt = () => {
  const z = HB.sn, t = z && z.sig === hsig() ? z.tot : htot();
  return [t, [20, 30, 40, 60, 90, 120].filter((v) => v < t).slice(-3)];
};
function hallr() {
  const L = lft();
  if (HB.c !== "day" || !L.length || L.some((x) => x.rc)) return "";
  const [t, O] = hopt();
  if (t < 25) return "";
  const now = HB.sn && HB.sn.sig === hsig() ? HB.sn.t : t;
  return `<div class="row wmi"><b>전체</b><div class="sg3 f1">${[...O, t].map((v) => `<button class="${now === v ? "on" : ""}" aria-pressed="${now === v}" ${a("hall", v)}>${hm(v)}</button>`).join("")}</div></div>`;
}
A.hall = (t) => {
  const z = HM.fit(+t);
  dref();
  if (z.less) toast(z.say || `${hm(z.all)}으로 변경`, () => HM.unfit());
  else toff();
};
const wcback = () => {
  if (HB.sn) Object.assign(WC, HB.sn.wc);
  HB.sn = null;
  delete S.wcb;
  save();
};
function squeeze(t) {
  const ov = () => htot() - t, c5 = (v) => Math.ceil(v / 5) * 5, st = () => lft().filter((x) => x.k === "str").reverse(), rn = () => lft().filter((x) => x.k === "run").reverse(), h = (x) => {
    if (x.src === "p") x.hd = 1;
  };
  let say = "";
  if (WC.w && WC.wm > 5) WC.wm = 5;
  if (ov() > 0 && WC.c && WC.cm > 5) WC.cm = 5;
  if (t < 20 && ov() > 0) WC.c = WC.hc = 0;
  for (const x of st()) if (ov() > 0 && x.m > 10) {
    const m = Math.max(10, x.m - c5(ov()));
    if (/^x\d/.test(x.id) && !x.mv && xpar(x.id).by !== "c") x.id = xre(x.id, m);
    else {
      x.id = hmk(m, "rn");
      delete x.mv;
      delete x.rd;
    }
    x.m = SET(x.id).m;
    x.n = SET(x.id).n;
    h(x);
  }
  const away = (x) => {
    const i = PR.on ? wkno() : -1, ks = PR.on && !pover() ? wkd(PR, i).filter((k) => k > TODAY) : D7().slice(1).filter((k) => dm(pd(k).getDay()) > dm(T0.getDay())), g = ks.find((k) => !(Plan.d[k] || []).length && (!PR.on || wT(PR, i)[dm(pd(k).getDay())] >= 15)) || (x.k === "str" ? ks.find((k) => !(Plan.d[k] || []).some((y) => y.k === "str" || isHd(y) || y.lg) && (!PR.on || room(wT(PR, i)[dm(pd(k).getDay())]) - tdm(Plan.d[k] || []) >= x.m)) : 0);
    const nm = x.k === "str" ? "헬스" : x.n, jo = (nm.charCodeAt(nm.length - 1) - 44032) % 28 ? "은" : "는", u = hand(x, TODAY, g || null);
    dcut(x.u);
    if (g) {
      dput(g, x);
      say = `${nm}, ${dnm(g)}로 이동`;
    } else say = `${nm} 빼기`;
  };
  for (const x of st()) if (ov() > 0 && lft().length > 1) away(x);
  for (const x of rn()) if (ov() > 0) {
    const m = Math.max(lib(x.id).a, x.m - c5(ov()));
    if (m < x.m) {
      x.m = m;
      h(x);
    }
  }
  for (const x of rn()) if (ov() > 0) {
    const R2 = Math.max(10, x.m - c5(ov())), k = R2 >= 25 && !newb() && "tfh".includes(lib(x.id).g) && kpick(x.id, x.m, R2) || shr(x, R2);
    if (k.m < x.m) {
      Object.assign(x, k, { n: k.id });
      h(x);
    }
  }
  for (const x of lft().slice(1).reverse()) if (ov() > 0) away(x);
  if (ov() > 0) {
    WC.c = WC.hc = 0;
  }
  return say;
}
const hlow = () => $("#app").clientHeight < 740, hwm = (x) => `<div class="p hwm">${hallr()}${wmini("w", hsm(x))}${wmini("c", hsm(x))}</div>`;
function hft(x) {
  const v = vo(), L = lft(), day = HB.c === "day", no = x.k === "none" || x.k === "done", t = day && !no;
  return `${hlow() || no ? "" : hwm(x)}<div class="p row hgo"><button class="hco" aria-label="코치 ${v.n}" ${a("hout", "coach")}>${fav_(v.k, 40, v.n)}<b class="s13 el">${v.n}</b></button><button class="btn go" ${a("hgo")}>${ic("play", 22, 1)}<span class="hgn">${no ? "<b>자유 러닝</b>" : t ? `<b><i class="el">${x.n}</i><u>${L.length > 1 ? "부터 시작" : " 시작"}</u></b>` : "<b>시작</b>"}</span></button></div>`;
}
function hub() {
  const in_ = (k) => `<button aria-pressed="${!!Run.ind === !!k}" class="${!!Run.ind === !!k ? "on" : ""}" ${a("hin", k)}>${k ? "실내" : "야외"}</button>`;
  if (!HB.c) HB.c = "day";
  sheet(`<div class="hub" id="hubx"><div class="p row sb" style="height:48px"><h2 class="d d24">무엇을 할까요</h2><span class="sg3 hio" id="hio">${in_("")}${in_("1")}</span></div><div class="p"><div class="sg3 hct" id="hct"></div></div><div class="hst" id="hst"></div><div class="hmd" id="hmd"></div><div class="hbt" id="hbt"></div></div>`);
  hdraw();
}
const HB_t = {};
function hdraw() {
  if (!$("#hubx")) return;
  const x = hsel(), M = $("#hmd"), y = M.scrollTop, n = lft().length, st = $("#hst"), k = x.k + (x.u || "") + (x.k === "str" ? SET(x.id).mv[0] + (x.u ? x.id : "") : x.fr ? x.id : "") + S.th;
  $("#hct").innerHTML = [["day", `오늘 할 것${n ? `<i class="hcn n">${n}</i>` : ""}`], ["free", "달리기"], ["str", "헬스"]].map(([k2, n2]) => `<button class="${HB.c === k2 ? "on" : ""}" aria-pressed="${HB.c === k2}" ${a("hc", k2)}>${n2}</button>`).join("");
  $("#hio").style.visibility = HB.c === "str" || HB.c === "day" && n && lft().every((q) => q.k === "str") ? "hidden" : "";
  if (st._k !== k || x.k === "none" || x.k === "done") {
    st._k = k;
    st.innerHTML = hstg(x);
    Mv.scan(st);
    cadon(st);
    clearInterval(HB_t.i);
    const L = x.k === "str" ? hreel(x) : [], c = st.querySelector("canvas");
    if (L.length > 1 && c) {
      let i = 0;
      if (c._m) c._m.ax = [...new Set(L)].slice(0, 6);
      HB_t.i = setInterval(() => {
        if (!c.isConnected) return clearInterval(HB_t.i);
        Mv.swap(c, L[i = (i + 1) % L.length]);
      }, 2600);
    }
  } else {
    const e = document.createElement("div");
    e.innerHTML = hstg(x);
    st.querySelector(".hsx").replaceWith(e.querySelector(".hsx"));
  }
  const no = x.k === "none" || x.k === "done", xs = [...M.querySelectorAll(".hs")].map((e) => e.scrollLeft);
  M.innerHTML = hmid(x) + (hlow() && !no ? hwm(x) : "");
  [...M.querySelectorAll(".hs")].forEach((e, i) => e.scrollLeft = xs[i] || 0);
  Mv.scan(M);
  $("#hbt").innerHTML = hft(x);
  M.scrollTop = y;
}
const hredo = () => hdraw();
A.hc = (k) => {
  if (HB.c === k) return;
  HB.c = k;
  $("#hmd").scrollTop = 0;
  hdraw();
};
A.hfm = (k) => {
  FRE.m = k;
  hdraw();
};
A.hfr = (v) => {
  FRE[FRE.m] = +v;
  hdraw();
};
A.hff = (n) => {
  if (FRE.m === "f" && FRE.f === n) {
    FRE.m = "n";
    return hdraw();
  }
  FRE.m = "f";
  FRE.f = n;
  FRE.fm = lib(n).m;
  hdraw();
};
A.hsm = (v) => {
  HSX.m = +v;
  hdraw();
};
A.hsk = (k) => {
  HSX.k = HSX.k === k ? null : k;
  hdraw();
};
A.hone = () => {
  closeSheet();
  XS.v = "one";
  tabgo("train", "train", { t: "str" });
};
A.hin = (k) => {
  Run.ind = k ? 1 : 0;
  hdraw();
  $("#hio").querySelectorAll("button").forEach((b, i) => {
    b.classList.toggle("on", !!Run.ind === !!i);
    b.setAttribute("aria-pressed", !!Run.ind === !!i);
  });
};
A.hadj = (n) => {
  n = +n;
  if (HB.c === "day") return tadj(lft()[0].u, n);
  if (HB.c === "str") {
    const v = HSX.m + 5 * n;
    if (!dlim(v, 5, 60)) return;
    HSX.m = v;
  } else if (FRE.m === "f") {
    const l = lib(FRE.f), v = n > 0 ? Math.floor(FRE.fm / 5) * 5 + 5 : Math.ceil(FRE.fm / 5) * 5 - 5;
    if (!dlim(v, l.a, l.b)) return;
    FRE.fm = v;
  } else if (FRE.m === "d") {
    const d = FRE.d;
    FRE.d = Math.max(1, Math.min(100, n > 0 ? Math.floor(d) + 1 : Math.ceil(d) - 1));
  } else FRE.t += 5 * n;
  hdraw();
};
A.hout = (n) => {
  go(n);
  const c = cur();
  c.stay = () => {
    c.stay = null;
    setTimeout(hback, 30);
    return false;
  };
};
const fgo = () => FRE.m === "d" ? [fdn(FRE.d), FRE.d] : FRE.m === "t" ? [hsh(FRE.t), 0, FRE.t] : ["자유롭게"];
A.hgo = () => {
  const x = hsel();
  if (x.u) return qgo();
  if (x.fr) {
    QU.fr = 1;
    return x.k === "str" ? sgo({ id: x.id, m: HSX.m }) : Run.begin({ n: x.id, m: x.m });
  }
  if (x.k !== "free") FRE.m = "n";
  Run.begin({ n: FREE_, g: fgo() });
};
const qas = (k, m, u) => {
  QU.ask = null;
  if (u) return;
  const x = lft().find((z) => z.src === "p" && z.k === k);
  if (x && m >= x.m * 0.7) QU.ask = { u: x.u, m };
}, qask = () => {
  const q = QU.ask, f = q && Plan.find(q.u);
  if (!f || f[2].done) return "";
  const n = f[2].n, j = (n.charCodeAt(n.length - 1) - 44032) % 28;
  return `<div class="pbx" id="qas" style="margin-top:18px;text-align:left"><b style="font-size:17px">${n} 완료로 표시</b>${pbtn([["아니요", ["qan", 0]], ["네", ["qan", 1]]])}</div>`;
};
A.qan = (y) => {
  const q = QU.ask;
  QU.ask = null;
  if (+y && q) {
    const x = Plan.find(q.u)[2], L = tdl(), i = L.findLastIndex((z) => z.done && z.k === x.k && z.src !== "p" && z.m === q.m);
    if (i >= 0) L.splice(i, 1);
    x.done = 1;
    x.did = q.m;
    dsrt(TODAY);
    Plan.save();
  }
  $$("#qas").forEach((e) => e.outerHTML = +y ? `<div class="pln" style="margin-top:18px"><span style="color:var(--ok)">${ic("check", 20)}</span><b class="f1" style="text-align:left">오늘 계획에 했다고 남겼어요</b></div>` : "");
};
R.live = () => `<div id="lv" style="position:absolute;inset:0;display:flex;flex-direction:column;padding:var(--tp) 0 max(20px,env(safe-area-inset-bottom))"></div>`;
const LAL = ["a2", "a3", "b4", "a5", "b3", "a7", "b2", "b1", "b5"], lineAt = () => {
  if (Run.li === 0) return "hi";
  const p = Run.e / Run.T, i = Run.o.free ? -2 : Math.min(7, Math.floor(p * 8)), h = Run.said || (Run.said = []);
  let L;
  if (i >= 0 && i !== Run.act) {
    Run.act = i;
    L = "a" + (i + 1);
  } else L = LAL.slice().sort((x, y) => h.lastIndexOf(x) - h.lastIndexOf(y))[0];
  h.push(L);
  if (h.length > 60) h.splice(0, 30);
  return L;
};
function live() {
  const o = $("#lv");
  if (!o) return Run.quiet();
  if (Run.cd > 0) {
    o.innerHTML = `<button class="ib" aria-label="뒤로" style="position:absolute;left:6px;top:calc(var(--tp) - 4px);z-index:2" ${a("back")}>${ic("back", 24)}</button><div class="cd3" style="position:absolute;inset:0;display:grid;place-items:center;background:var(--hero)"><div style="text-align:center"><span class="n" style="font-size:240px;color:var(--act)">${Run.cd}</span><div class="b s20" style="margin-top:10px">${Run.ln}</div></div></div>`;
    return;
  }
  const e = Run.e, at = Math.min(0.9999, e / Run.T);
  let b = 0, i = 0;
  for (; i < Run.sg.length - 1; i++) {
    if (b + Run.sg[i].m * 60 > e) break;
    b += Run.sg[i].m * 60;
  }
  const s = Run.sg[i], nx = Run.sg[i + 1], lf = b + s.m * 60 - e, tg = pcw(s).map((v2) => v2 * Run.kz), pa = tg[0] + 6 * Math.sin(e / 17), L0 = Run.line || "hi", [, LT_, L] = vsay(L0), v = vo();
  o.innerHTML = `<div class="row p" style="height:44px;gap:8px;padding-left:6px"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="row s14 b f1" style="gap:6px;color:var(--ok)">${Run.ind ? `<span style="color:var(--mut)">실내</span>` : `<i style="width:9px;height:9px;border-radius:5px;background:currentColor"></i><span class="nw" style="color:var(--mut)">GPS${COURSES[Run.o.crs] ? " " + COURSES[Run.o.crs].n : ""}</span>`}</span>${Run.ind ? "" : `<button class="ib" aria-label="지도" style="${Run.map ? "background:var(--btn);color:var(--onbtn)" : ""}" ${a("rmap")}>${ic("map")}</button>`}</div>
<div style="display:grid;place-items:center;margin-top:12px">${trk(352, Run.sg, at, `<span class="n" style="font-size:${e >= 3600 ? 66 : 84}px">${mmss(e)}</span>`, { th: 22 })}</div>
<div class="p" style="text-align:center;margin-top:16px"><div class="d d28" style="color:${s.c === "f" || s.c === "t" ? "var(--act)" : "inherit"}">${s.n}${Run.o.free ? "" : ` <span class="n" style="font-size:34px">${Run.o.g && Run.o.g[1] ? Math.max(0, Run.o.g[1] - Run.km).toFixed(2) + "km" : mmss(lf)}</span>`}</div><p class="mut b" style="margin-top:2px;min-height:23px">${nx && !Run.o.free ? `다음은 ${nx.n}` : ""}</p></div>
${Run.map ? `<div style="flex:1;min-height:0;margin:12px 20px;border-radius:min(24px,var(--r));overflow:hidden;position:relative;background:var(--sf)">${liveMap(at)}</div><div class="row p" style="gap:20px"><b><span class="n" style="font-size:40px">${Run.km.toFixed(2)}</span> km</b><b><span class="n" style="font-size:40px">${mmss(pa)}</span> 1km</b></div>` : `<div class="p lvn"><div class="lvk"><span class="n">${Run.km.toFixed(2)}</span><b>km</b></div><div class="lv2"><div><span class="n">${mmss(pa)}</span><b>1km 페이스</b></div></div></div>`}
<button class="row p" style="gap:12px;min-height:76px;width:100%" ${a("rcoach")}>${fav_(v.k, 46, v.n)}<span class="f1" style="font-size:16px;font-weight:700;line-height:1.45">${LT_}</span><span class="wv ${Snd.cur && !Run.p ? "on" : ""}">${"<i></i>".repeat(4)}</span></button>
<div class="row p" style="gap:12px;margin-top:8px"><button class="ib" style="width:64px;height:64px;background:var(--sf)" aria-label="화면 잠금" ${a("rlock")}>${ic("lock", 24)}</button><button class="btn go" style="height:64px;border-radius:32px;font-size:20px" ${a("rpause")}>${ic("pause", 24)}멈춤</button></div>${Run.lock ? `<div id="lk" style="position:absolute;inset:0;background:color-mix(in srgb,var(--bg) 35%,transparent);display:flex;align-items:flex-end;justify-content:center;padding-bottom:34px;z-index:6;touch-action:none"><div id="lkb" style="width:220px;height:64px;border-radius:32px;background:var(--btn);color:var(--onbtn);display:grid;place-items:center;font-weight:800;position:relative;overflow:hidden"><i style="position:absolute;left:0;top:0;bottom:0;width:0;background:var(--ac);opacity:.7"></i><span style="position:relative">길게 눌러 풀기</span></div></div>` : ""}`;
  const hs = $("#lvs");
  if (hs && mvk("run")) {
    if (!Run.pv || Run.pv._m.k !== mvk("run")[0]) {
      Run.pv = document.createElement("canvas");
      Run.pv.style.cssText = "width:100%;height:100%";
      Run.pv.setAttribute("role", "img");
      Run.pv.setAttribute("aria-label", "달리는 자세");
      Run.pv._m = { k: mvk("run")[0], mv: "run", t0: performance.now() };
    }
    Run.pv._clock = Run.p ? () => 0.2 : null;
    hs.append(Run.pv);
    Mv.on.add(Run.pv);
    Mv.kick();
  } else if (hs) {
    if (!Run.cv) {
      Run.cv = document.createElement("canvas");
      Run.cv.style.cssText = "width:100%;height:100%";
      Run.cv.setAttribute("role", "img");
      Run.cv.setAttribute("aria-label", "달리는 자세");
      Run.cv._o = { move: "run", t0: performance.now(), pad: 1.04 };
    }
    Run.cv._o.tint = LT[L] || [];
    Run.cv._o.yaw = L === "a2" || L === "a7" ? 82 : 58;
    Run.cv._clock = Run.p ? () => 0.2 : null;
    hs.append(Run.cv);
    if (!Stage.mounts.has(Run.cv)) {
      Stage.mounts.add(Run.cv);
      Stage.kick();
    }
  }
  const k = $("#lkb");
  if (k) {
    let t;
    const f = k.firstChild;
    k.onpointerdown = () => {
      f.style.transition = "width .8s linear";
      f.style.width = "100%";
      Run.hold = true;
      t = setTimeout(() => {
        Run.lock = false;
        Run.hold = false;
        live();
      }, 800);
    };
    k.onpointerup = k.onpointerleave = () => {
      clearTimeout(t);
      Run.hold = false;
      f.style.transition = "";
      f.style.width = 0;
    };
  }
}
function liveMap(at) {
  const c = NOCRS(), P = pxy(c.p, 14), n = Math.max(2, Math.ceil(P.length * Math.min(1, 0.15 + at))), q = P.slice(0, n), z = q.at(-1);
  return `<div style="position:absolute;left:50%;top:50%;transform:translate(${-z[0]}px,${-z[1]}px);width:1000px;height:1300px"><img src="${mimg(14)}" width="1000" height="1300" alt="네이버 지도" style="max-width:none">${`<svg width="1000" height="1300" style="position:absolute;inset:0"><path d="M${q.map((p) => p.join(" ")).join("L")}" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><path d="M${q.map((p) => p.join(" ")).join("L")}" fill="none" stroke="#ff4a34" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${z[0]}" cy="${z[1]}" r="10" fill="#ff4a34" stroke="#fff" stroke-width="4"/></svg>`}</div>`;
}
Mn.live = () => {
  clearInterval(Run.iv);
  live();
  let last = performance.now();
  const speak = () => {
    Run.line = lineAt();
    Run.li++;
    Run.lt = 0;
    if (S.talk > 0 || Run.li === 1) {
      Snd.play(vsay(Run.line)[0], () => {
        live();
      });
    }
    live();
  };
  Run.speak = speak;
  let n = 0;
  Run.iv = setInterval(() => {
    if (!$("#lv")) {
      clearInterval(Run.iv);
      return;
    }
    const t = performance.now(), d = (t - last) / 1e3;
    last = t;
    n++;
    if (Run.cd > 0) {
      if (Run.p) return;
      if (n % 5 === 0) {
        Run.cd--;
        if (Run.cd === 0) speak();
        live();
      }
      return;
    }
    if (Run.p || Run.hold) return;
    Run.e += d * Run.sp;
    let b = 0, s = Run.sg[0];
    for (const x of Run.sg) {
      s = x;
      if (b + x.m * 60 > Run.e) break;
      b += x.m * 60;
    }
    Run.km += d * Run.sp / pcw(s)[0] / Run.kz;
    Run.lt += d;
    if (Run.e >= Run.T && !Run.o.free) return A.rend();
    if (!Snd.cur && Run.lt > (window.C90 ? C90.gap() : 24) && !PD) speak();
    else if (!PD) live();
  }, 200);
};
A.rmap = () => {
  Run.map = !Run.map;
  live();
};
A.rlock = () => {
  Run.lock = true;
  live();
};
A.rcoach = () => Run.speak();
A.rpause = () => {
  Run.p = true;
  Snd.stop();
  PD = 0;
  live();
  sheet(`<div class="p" style="text-align:center"><div class="n" style="font-size:76px">${mmss(Run.e)}</div><div class="b mut">${Run.km.toFixed(2)}km</div><button class="btn go" style="height:64px;border-radius:32px;font-size:20px;margin-top:20px" ${a("rres")}>${ic("play", 22, 1)}계속</button><div class="row" style="margin-top:10px"><button class="btn gh" ${a("rend")}>종료</button></div></div>`);
  $(".dim").dataset.a = "rres";
};
A.rres = () => {
  closeSheet();
  Run.p = false;
  live();
};
A.rstop = () => A.rend();
A.rsv = () => {
  const c9 = cur(), n9 = !document.querySelector("#app.wide") && (c9.n === "qdone" && c9.p && c9.p.L && !c9.p.L.some((o) => o.k !== "run" || o.u) || c9.n === "rdone" && Run.e < 60);
  stack.forEach((c) => delete c.stay);
  stack.splice(1);
  closeSheet();
  try {
    const p = T9.on9();
    if (p) T9.W9.i = T9.wkN(p);
  } catch (e) {
  }
  // 계획이 없는 사람은 「지금 수준」 대신 방금 남긴 기록이 든 달로 간다
  const no = !document.querySelector("#app.wide") && c9.n === "rdone" && !T9.on9() && A.ml5;
  if (no && n9) tabgo("today");
  else tabgo("train", "train", { t: "prog" });
  if (no && !n9) A.ml5();
  if (n9 && c9.n === "rdone") return;
  if (n9) toast("기록이 짧아 저장하지 않았어요");
  else if ($("#toast").className !== "on") toast("저장했어요");
};
const rdone = () => {
  Run.quiet();
  closeSheet();
  if (stack.length > 1) stack.pop();
  stack.push({ n: "rdone", p: {}, full: 1 });
  paint("up");
};
R.rdone = () => {
  const c = COURSES[Run.o && Run.o.crs] || NOCRS();
  return `<div style="position:relative;height:56%;margin-top:calc(-1*var(--tp));overflow:hidden;background:var(--sf)"><button aria-label="뒤로" class="ib rdb9" style="position:absolute;left:6px;top:calc(var(--tp) - 4px);z-index:3;color:${Run.ind ? "var(--ink)" : "#fff"}" ${a("back")}>${ic("back", 24)}</button>${Run.ind ? `<div style="position:absolute;inset:40px 0 90px">${m3("run", "", { live: 1 })}</div>` : `<img src="${c.ph}" alt="" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.05),rgba(8,12,20,.66))"></div><div class="rdl">${rline(c.p, "#fff")}</div>`}<div style="position:absolute;left:24px;bottom:20px;color:${Run.ind ? "var(--ink)" : "#fff"}"><span class="n" style="font-size:96px">${Run.km.toFixed(2)}</span><b class="s20"> km</b></div></div><div class="p"><div class="row rd3" style="margin-top:20px">${[["시간", mmss(Run.e)], ["페이스", Run.km > 0.02 ? N5.pf(Run.e / Run.km) : "-"], ["예상 칼로리", Math.round(Run.km * 62)]].map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><div class="n" style="font-size:34px">${v}</div></div>`).join("")}</div>${qask()}${feels()}</div><div class="fix fx12"><button class="btn gh" ${a("torec")}>피드에 게시</button><button class="btn" ${a("rsv")}>저장</button></div>`;
};
const feels = () => `<b style="display:block;margin:22px 0 10px;text-align:left">체감 강도</b><div class="row" style="gap:12px">${["쉬움", "보통", "힘듦"].map((x, i) => `<button class="chip" style="flex:1;height:52px;border-radius:26px;font-size:16px;justify-content:center" ${a("feel", i)}>${x}</button>`).join("")}</div>`;
A.feel = (i, b) => {
  $$("[data-a^=feel]").forEach((x) => x.classList.toggle("on", x === b));
  pfeel(+i);
};
A.torec = () => {
  tabgo("meet", "meet", { t: "feed" });
  A.post("run");
};
const rline = (p, c, w = 5) => {
  const X = p.map((q) => q[1] * 0.793), Y = p.map((q) => -q[0]), x0 = Math.min(...X), y0 = Math.min(...Y), s = Math.max(Math.max(...X) - x0, Math.max(...Y) - y0, 1e-6), W2 = (Math.max(...X) - x0) / s * 100, H = (Math.max(...Y) - y0) / s * 100;
  return `<svg viewBox="-4 -4 ${W2 + 8} ${H + 8}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="display:block"><path d="M${X.map((x, i) => `${((x - x0) / s * 100).toFixed(1)} ${((Y[i] - y0) / s * 100).toFixed(1)}`).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
};
const CS = { act: 0, day: 0 }, cln = (L, i) => S.coach === "g" ? ["g_" + L, LN[L]] : [i ? `v_${S.coach}_${i}` : `v_${S.coach}`, VL[S.coach][i]];
const vsx = () => VO.filter((x) => !CS.sx || CS.sx === "f" === (x.k[0] === "f"));
R.coach = () => {
  const v = vo(), L = vsx(), i = Math.max(0, L.findIndex((x) => x.k === (CS.v || S.coach))), X = (k) => (k - 0) / 42.2 * 100, ac = ACT[CS.act];
  return `${top_("코치")}
<div class="p"><div class="sg3 vsx">${[["", "전체"], ["m", "남자"], ["f", "여자"]].map(([k, n]) => `<button class="${(CS.sx || "") === k ? "on" : ""}" aria-pressed="${(CS.sx || "") === k}" ${a("vsx", k)}>${n}</button>`).join("")}</div></div>
<div id="cv" style="display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:6px 14%;gap:12px">${L.map((x) => `<div style="flex:none;width:100%;scroll-snap-align:center;border-radius:max(8px,var(--r));background:${x.c};color:#fff;padding:22px 22px 20px;position:relative;overflow:hidden;min-height:232px"><div class="d" style="font-size:52px;color:#fff">${x.n}</div><p class="b" style="margin-top:4px;color:#fff">${x.s}</p><button style="position:absolute;right:18px;bottom:18px;width:64px;height:64px;border-radius:32px;background:#fff;color:#11141a;display:grid;place-items:center" aria-label="${x.n} 들어 보기" ${a("vplay", x.k)}>${ic(CS.pl === x.k ? "pause" : "play", 28, CS.pl !== x.k)}</button><span class="wv big ${CS.pl === x.k ? "on" : ""}" style="position:absolute;left:22px;bottom:92px;color:#fff">${"<i></i>".repeat(9)}</span>${S.coach === x.k ? `<b class="vok">${ic("check", 20)}고름</b>` : `<button class="vok go" ${a("vpick", x.k)}>이 코치로</button>`}</div>`).join("")}</div>
<div class="row" style="justify-content:center;gap:6px;margin-top:12px">${L.map((x, j) => `<i style="width:${i === j ? 22 : 8}px;height:8px;border-radius:4px;background:${i === j ? "var(--ink)" : "var(--x)"}"></i>`).join("")}</div>
<div class="p sec"><h2>안내 간격</h2><div class="row" style="background:var(--sf);border-radius:min(18px,var(--r));padding:4px;gap:0">${TK.map(([n], j) => `<button class="f1 b" style="height:48px;text-align:center;border-radius:min(15px,var(--r));${S.talk === j ? "background:var(--btn);color:var(--onbtn)" : ""}" aria-pressed="${S.talk === j}" ${a("talk", j)}>${n}</button>`).join("")}</div><p class="b mut" style="margin-top:10px">${TK[S.talk][1]}</p></div>
<div class="p sec"><h2>주제</h2><div style="display:flex;flex-wrap:wrap;gap:8px">${["자세", "호흡", "마음", "페이스", "달리기 이야기", "농담"].map((t) => `<button class="chip ${S.topics.includes(t) ? "on" : ""}" aria-pressed="${S.topics.includes(t)}" ${a("topic", t)}>${t}</button>`).join("")}</div></div>
<div class="sec"><h2 class="p">풀코스 미리 듣기</h2><div class="p"><svg viewBox="0 0 350 92" width="100%" style="display:block;overflow:visible"><path d="M6 70C50 70 60 40 100 44S150 66 180 58 220 20 252 14 300 34 344 26" fill="none" stroke="var(--line)" stroke-width="12" stroke-linecap="round"/><path id="fp" d="M6 70C50 70 60 40 100 44S150 66 180 58 220 20 252 14 300 34 344 26" pathLength="100" fill="none" stroke="var(--ac)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.max(1, X(ac[1]))} 100"/>${ACT.map((q, j) => `<g ${a("act", j)} style="cursor:pointer"><circle class="fpt" data-x="${X((q[0] + q[1]) / 2)}" r="22" fill="transparent"/><circle class="fpt" data-x="${X((q[0] + q[1]) / 2)}" r="${CS.act === j ? 11 : 5}" fill="${CS.act === j ? "var(--ink)" : "var(--bg)"}" stroke="${CS.act === j ? "var(--bg)" : "none"}" stroke-width="3"/></g>`).join("")}</svg></div>
<div class="p" style="margin-top:10px"><div class="row"><div class="f1"><b class="s20">${ac[0]}에서 ${ac[1]}km, ${ac[2]}</b>${S.coach === "g" ? `<p class="mut b s14" style="margin-top:2px">${ac[3]}</p>` : ""}</div><button class="ib" style="width:56px;height:56px;background:var(--btn);color:var(--onbtn)" aria-label="듣기" ${a("aplay")}>${ic(CS.pl === "act" ? "pause" : "play", 24, CS.pl !== "act")}</button></div><p style="margin-top:12px;font-size:20px;font-weight:700;line-height:1.5;border-left:4px solid var(--ac);padding-left:14px">${cln(ac[4], AVI[CS.act])[1]}</p></div></div>
<div class="sec"><h2 class="p">달릴 때마다 다르게</h2><div class="hs">${THM.map((t, j) => `<button class="chip ${CS.day === j ? "on" : ""}" ${a("cday", j)}>${j + 1}번째</button>`).join("")}</div><button class="row p" style="margin-top:14px;width:100%;min-height:64px" ${a("dplay")}><span class="f1"><b class="s20">${THM[CS.day]}</b><br><span class="mut b">${cln(THD[CS.day][1], THD[CS.day][2])[1]}</span></span><span class="ib" style="background:var(--sf)">${ic(CS.pl === "day" ? "pause" : "play", 22, CS.pl !== "day")}</span></button></div>
<p class="p s13 mut" style="margin-top:28px">AI 합성 음성</p>`;
};
Mn.coach = () => {
  const Q = vsx(), c = $("#cv"), i = Math.max(0, Q.findIndex((x) => x.k === (CS.v || S.coach))), w = c.children[0].offsetWidth + 12;
  c.scrollLeft = i * w;
  let t;
  c.addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!c.isConnected) return;
      const j = Math.round(c.scrollLeft / w);
      if (Q[j] && Q[j].k !== (CS.v || S.coach)) {
        CS.v = Q[j].k;
        Snd.stop();
        CS.pl = null;
        re();
      }
    }, 140);
  }, { passive: true });
  const p = $("#fp");
  p.setAttribute("pathLength", "");
  p.removeAttribute("pathLength");
  const L = p.getTotalLength();
  p.setAttribute("pathLength", "100");
  $$(".fpt").forEach((q) => {
    const z = p.getPointAtLength(L * q.dataset.x / 100);
    q.setAttribute("cx", z.x);
    q.setAttribute("cy", z.y);
  });
};
const cplay = (tag, f) => {
  if (CS.pl === tag) {
    Snd.stop();
    CS.pl = null;
  } else {
    CS.pl = tag;
    Snd.play(f, () => {
      if (CS.pl === tag) {
        CS.pl = null;
        if (cur().n === "coach") re();
      }
    });
  }
  re();
};
A.vsx = (k) => {
  CS.sx = k;
  CS.v = "";
  Snd.stop();
  CS.pl = null;
  const L = vsx();
  if (!L.some((x) => x.k === S.coach)) CS.v = L[0].k;
  re();
};
A.vpick = (k) => {
  const o = S.coach, n = VO.find((x) => x.k === k).n;
  S.coach = k;
  CS.v = k;
  save();
  re();
  toast(n + " 코치로 변경했어요", () => {
    S.coach = o;
    save();
  });
};
A.vplay = (k) => {
  CS.v = k;
  cplay(k, VO.find((x) => x.k === k).f);
};
A.aplay = () => cplay("act", cln(ACT[CS.act][4], AVI[CS.act])[0]);
A.dplay = () => cplay("day", cln(THD[CS.day][1], THD[CS.day][2])[0]);
A.act = (j) => {
  CS.act = +j;
  CS.pl = null;
  Snd.stop();
  re();
  A.aplay();
};
A.cday = (j) => {
  const x = $$(".hs").at(-1).scrollLeft;
  CS.day = +j;
  CS.pl = null;
  Snd.stop();
  re();
  $$(".hs").at(-1).scrollLeft = x;
};
A.talk = (j) => {
  S.talk = +j;
  save();
  re();
};
A.topic = (t) => {
  const i = S.topics.indexOf(t);
  i < 0 ? S.topics.push(t) : S.topics.splice(i, 1);
  save();
  re();
};
