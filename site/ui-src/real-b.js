// 진짜 계획 · 기록 · 로그인 · 앱 다리. 화면 원본(ui/js)과 real-a-late.js 뒤에 이어 붙어 그 안의 이름을 다시 정한다.
// 원칙: 저장은 옛 화면이 쓰던 자리 그대로(ui-src/b.ts), 없는 값은 지어내지 않는다. 처음 받는 양을 아끼려고 달리기와 나(real-b-more.js), 모임(real-b-meet.js)은 쓸 때 받는다.
/** 세 파일이 나눠 쓰는 것. */
const BX = { who: { status: "" }, onWho: [], on: null };

if (window.RB && RB.b) {
const B = RB.b;
const safe = BX.safe = REAL.safe;
const items = () => Object.values(Plan.d).flat();

// 이 저장(robom:ui:v1)에는 화면 설정만. 계획과 기록은 제자리(블록 줄, 기록)에, 톡과 글은 서버에 있다. mt5 는 쓰던 글(dr)만.
Object.defineProperty(S, "toJSON", { value() { const o = { ...this }; for (const k of ["plan", "rcx", "fdx", "cn"]) delete o[k]; if (o.mt5) o.mt5 = o.mt5.dr ? { dr: o.mt5.dr } : undefined; return o; } });

// ── 계획 ──
/** 옛 화면에서 만든 훈련(우리 목록에 없는 이름). 목록에는 안 보이고 이름으로만 찾는다. */
const MINE = new Map();
const nat = (n) => Array.prototype.find.call(LIB, (x) => x.n === n);
Object.defineProperty(LIB, "find", { configurable: true, value(f, t) { return Array.prototype.find.call(this, f, t) || [...MINE.values()].find((x) => f.call(t, x)); } });
const ENV = {
  knownRun: (n) => { if (n === FREE_) return { a: 1, b: 9999 }; const x = nat(n); return x ? { a: x.a ?? 0, b: x.b ?? 9999 } : null; },
  customRun(title, min, L, g) {
    const n0 = safe(title).slice(0, 40) || "달리기", key = JSON.stringify([min, L]);
    let id = nat(n0) ? `${n0} ${min}분` : n0;
    for (let i = 2; nat(id) || (MINE.has(id) && MINE.get(id).key !== key); i++) id = `${n0} ${min}분${i > 2 ? ` ${i - 1}` : ""}`;
    if (!MINE.has(id)) {
      const r = { a: Math.min(10, min), b: Math.max(120, min), r: [min, min] };
      MINE.set(id, { n: id, g, p: g, s: 3, d: "내가 만든 훈련", m: min, ...r, key });
      RX[id] = { ...r, mk: () => L.map((x) => [x.c, x.m, x.n]) };
      PH[id] = "내가 만든 훈련";
    }
    return id;
  },
  segs: (id, m) => (id === FREE_ ? [{ c: "e", m, n: "편하게" }] : segs(id, m)),
  group: (id) => (id === FREE_ ? "e" : lib(id).g),
  moves(x) {
    const s = SET(x.id), q = s.q || [];
    return { rounds: x.rd || SRD(x.id), rest: s.rs || 20, list: (x.mv || s.mv).filter((k) => MOVES[k]).map((k) => ({ k, v: q.find((z) => z.k === k)?.v || sbase(k), hold: !!MOVES[k].hold })) };
  },
  strId(m, rd, L) { const K = L.filter((x) => MOVES[x.k]); return K.length ? xstr(m, "c", rd, K.map((x) => x.k), Object.fromEntries(K.filter((x) => x.v).map((x) => [x.k, Math.round(x.v)]))) : ""; },
  anyStr: (m) => hrun(Math.max(5, Math.min(60, m))).id,
};
/**
 * 오늘 이미 뛴 뒤에 계획을 짜면, 그 계획의 오늘 러닝은 뛴 것이다(564). 계획 하나에 한 번만 본다: 짠 뒤에 넣는 훈련은 더 뛸 것이다(566).
 * 앱이나 「자유 러닝」으로 뛴 것은 이미 끝낸 줄로 있다. 그 줄의 번호를 새 훈련에 옮기고 줄은 뺀다: 기록은 번호로 이어져 있어 그대로 따라온다.
 */
const met8 = () => {
  const p = T9.on9(), L = Plan.d[TODAY] || [];
  if (!p || p.mt8 || p.start !== TODAY || !Object.values(Plan.d).some((z) => z.some((q) => q.src === "p9" && q.pid === p.id))) return;
  p.mt8 = 1;
  const x = L.find((q) => q.k === "run" && !q.sk && !q.done && q.src === "p9" && !q.hd && !q.dx && !q.race);
  if (!x) return;
  const f = L.find((q) => q.k === "run" && q.done && q.id === FREE_ && q.n === "자유 러닝");
  if (f) {
    Object.assign(x, { u: f.u, done: 1, did: f.did, dk: f.dk });
    Plan.d[TODAY] = L.filter((q) => q !== f);
    return;
  }
  if (L.some((q) => q.k === "run" && q.done && !q.sk)) return;
  const r = B.log.read().find((q) => q.date === TODAY && !q.blockId && B.log.kind(q) === "run" && q.km >= 0.05);
  if (!r) return;
  x.done = 1;
  x.did ??= Math.max(1, Math.round(r.sec / 60));
  x.dk ??= +r.km.toFixed(2);
  x.rid = r.id; // 번호로 이어지지 않은 기록이라, 어느 기록인지 적어 둔다. 그 기록을 지우면 안 뛴 것으로 돌린다(571)
};
/** OLD: 옛 화면의 프로그램(지금 보여 주는 것). ENDED: 방금 끝낸 것(되돌리기). RDY: 다른 기기 것까지 받아서 주마다 고치기를 해도 되는 때. */
let OLD = "", ENDED = null, RDY = 0, DRY = 0, FROM = null; // FROM: 새 계획이 시작해서 옛 프로그램을 가린 날
const setPR = (v) => { for (const k in PR) delete PR[k]; Object.assign(PR, v); };
const pull = () => {
  const r = B.plan.load(ENV, TODAY, S.pgh || [], FROM = B.plan.from(S.p9)), fl = S.fls || {};
  Plan.d = r.d;
  for (const x of items()) {
    for (const y of x.ev?.y ? [x, x.ev.y] : [x]) if (/[<>&"'`|\\]/.test(y.n)) y.n = safe(y.n);
    if (fl[x.u] != null) x.fl = fl[x.u];
  }
  crsf();
  OLD = r.program ? r.program.old : "";
  if (r.program) {
    const { race, ...p } = r.program;
    setPR({ ...PRD, ...(PR.old === OLD ? PR : {}), ...p, on: true, race: race ? { n: "내 대회", d: race, own: 1 } : null });
  } else if (r.head && Number(r.head.ts) > (PR.ts || 0)) setPR({ ...PRD, ...["hurt", "ht", "now", "goal", "hk"].reduce((o, k) => (PR[k] === undefined ? o : { ...o, [k]: PR[k] }), {}), ...r.head });
  else if (PR.old || (PR.on && PR.ts && !items().some((x) => x.src === "p"))) { PR.on = false; delete PR.old; }
  tag();
  // 어느 계획 것인지 빠진 채 저장된 앞날의 훈련은 빼고, 계획이 다시 채우게 한다(두면 날마다 두 벌이 된다).
  const stray = (x, k) => k >= TODAY && x.src === "p9" && x.pid == null && !x.done && !x.dx && !NM7.on(k);
  if (typeof T9 === "object" && T9.on9() && Object.entries(Plan.d).some(([k, L]) => L.some((x) => stray(x, k)))) {
    for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((x) => !stray(x, k));
    T9.fill9(T9.on9());
  }
  tidy();
};
/**
 * 참가한 정모(j-)는 정모답게: 자기 시각에 따로 놓이고, 합계에서 빠지고, 날짜를 못 옮긴다.
 * 정모 목록에 있으면 그 번호, 아직 못 받았거나(인터넷 끊김) 취소됐으면 저장해 둔 시각으로 만든 자리(JM["j-…"], 번호가 아니라 목록에는 안 보인다).
 */
BX.mi = () => null;
/** 훈련 계획에는 정모를 두지 않는다(말씀 369). 뛰고 끝낸 것은 기록이라 남긴다. 비운 날은 계획이 다시 채운다. */
BX.noJ = () => {
  let ch = 0;
  for (const k in Plan.d) { const L = Plan.d[k].filter((x) => !/^j-/.test(x.u) || x.done); if (L.length !== Plan.d[k].length) { Plan.d[k] = L; ch = 1; } }
  return ch;
};
/**
 * 다른 기기에서 고친 훈련은 넘어오지만 그 훈련을 만든 계획은 안 넘어온다. 그때도 하루에 러닝은 하나로: 둘째 러닝은 뺀다.
 * 전에는 첫째에 더했는데, 둘로 나누는 옛 화면이 다른 기기에 켜져 있으면 오갈 때마다 불어나 하루가 1244km가 됐다(374).
 */
const lone = () => {
  const open = (x) => x.k === "run" && !x.done && !x.sk && !x.race && !x.rc;
  let ch = 0;
  for (const k in Plan.d) {
    if (k < TODAY) continue;
    const R = Plan.d[k].filter(open), main = R.find((x) => !x.ev) || R[0];
    if (R.some((x) => x.ev)) {
      ch = 1;
      delete main.ev;
      NM7.refit(main); // 적어 둔 km가 있으면 그대로
      Plan.d[k] = Plan.d[k].filter((x) => x === main || !R.includes(x) || !x.ev);
    }
    // 계획이 없으면 화면이 임자 없는 훈련으로 보고 지운다: 직접 고친 것으로 두어 남긴다
    for (const x of R) if (x.src === "p9") x.hd = 1;
  }
  return big() || ch;
};
/** 불어나서 하루 300km를 넘은 러닝은 20km로 되돌린다(374) */
const big = () => {
  let ch = 0;
  for (const k in Plan.d) if (k >= TODAY) for (const x of Plan.d[k]) if (x.k === "run" && !x.done && !x.race && (x.kx || PG5.kv(x)) > NM7.MAX) { x.kx = 20; x.kq = x.m = 150; x.dx = 1; delete x.i; ch = 1; }
  return ch;
};
/** 예전 판이 하루에 둘로 나눠 둔 러닝과 정모를 걷어 내고 계획으로 다시 채운다. 한 번이면 된다. */
const tidy = () => {
  let ch = BX.noJ();
  if (typeof T9 !== "object") return ch;
  if (!T9.on9()) return lone() || ch;
  if (big()) ch = 1;
  for (const k in Plan.d) if (k >= TODAY) { const L = Plan.d[k].filter((x) => !(x.src === "p9" && x.ev && !x.done)); if (L.length !== Plan.d[k].length) { Plan.d[k] = L; ch = 1; } }
  if (ch) T9.fill9(T9.on9());
  return ch;
};
const tag = BX.tag = () => {
  // 대회 날은 대회 이름과 거리로: 앞 판에서 저장한 것도, 저장하며 글자가 바뀐 것(& 따위)도(누르면 그 대회가 열리게).
  if (PR.on && PR.race) {
    const n = REAL.qt(PR.race.n).replace(/[<>`|\\]/g, "");
    if (PR.race.n !== n) PR.race.n = n;
    for (const x of Plan.d[PR.race.d] || []) if (x.rc && x.src === "p" && !x.done) { x.n = n; x.rl ||= rdl(PR.dist); }
  }
  // 이따가(lt)는 오늘 것에만.
  for (const k in Plan.d) if (k !== TODAY) for (const x of Plan.d[k]) delete x.lt;
  for (const x of items()) {
    if (!/^j-/.test(x.u)) continue;
    const i = BX.mi(x.u.slice(2)), cx = /^취소됨/.test(x.n);
    if (i != null && !cx) x.jm = i;
    else if (/^\d\d:\d\d$/.test(x.jt)) { JM[x.u] = { t: x.jt, n: x.n, cx, off: 1 }; x.jm = x.u; }
    else delete x.jm;
  }
};
const cut = (x) => x?.jm != null && !x.done && JM[x.jm]?.cx;
jnm = ((f) => (x) => (cut(x) ? "취소된 정모" : f(x)))(jnm);
/** 첫 추천(걷뛰기, 첫 헬스)은 달린 기록이 거의 없는 사람에게만. */
newb = ((f) => () => f() && ((PR.on && PR.aim === "start") || RC.filter((x) => x[2] >= 2).length < 3))(newb);
/** 고른 코스는 이름표(ci)로 저장한다. 코스 자료를 받은 뒤에 번호(crs)를 찾는다. */
const crsf = () => { for (const x of items()) if (x.ci && x.crs == null) { const i = COURSES.findIndex((c) => c.i === x.ci); if (i >= 0) x.crs = i; } };

Plan.mk = ((f) => function (...q) { const x = f.apply(this, q); x.u += Math.random().toString(36).slice(2, 6); return x; })(Plan.mk);
Plan.init = function () {
  if (!PR.start) setPR({ ...PRD });
  pull();
  B.plan.ready().then((more) => { if (more) { pull(); soon(); } });
};
Plan.save = function () {
  if (DRY) return;
  let back = 0;
  if (OLD && (!PR.on || PR.old !== OLD)) {
    ENDED = { id: OLD, v: B.plan.end() };
    OLD = "";
    delete PR.old;
    for (const x of items()) delete x.pg;
  } else if (!OLD && PR.old) {
    if (ENDED && ENDED.id === PR.old) { B.plan.bring(ENDED.v); OLD = PR.old; ENDED = null; back = 1; } else delete PR.old;
  }
  const fl = {};
  for (const x of items()) {
    if (x.crs != null && COURSES[x.crs]) x.ci = COURSES[x.crs].i;
    if (x.fl != null) fl[x.u] = x.fl;
  }
  S.fls = Object.fromEntries(Object.entries(fl).slice(-300));
  met8();
  const r = B.plan.save(Plan.d, ENV, TODAY, !OLD && (PR.on || PR.ts) ? PR : null, S.pgh || []);
  S.pgh = r.hidden.slice(-400);
  if (r.ts && !OLD) PR.ts = r.ts;
  S.prog = PR;
  save();
  if (back) pull();
  if (!r.ok) toast("저장하지 못했어요. 저장 공간을 봐 주세요");
  return r.ok;
};
Plan.fill = ((f) => function (p, ...q) {
  // 만들기 화면의 미리 보기(다른 프로그램 값)는 저장하지 않는다.
  if (p !== PR) { DRY++; try { return f.call(this, p, ...q); } finally { DRY--; } }
  delete PR.old;
  return f.call(this, p, ...q);
})(Plan.fill);
roll = ((f) => () => { if (RDY && !OLD) f(); })(roll);
// 새 계획을 만들거나 멈추거나 되돌리면 옛 프로그램의 앞날을 가리거나 다시 보인다. 새 계획은 옛 훈련이 없는 날들로 다시 놓는다.
Plan.save = ((f) => function () {
  const ok = f.call(this);
  if (DRY || !OLD || ok === false || B.plan.from(S.p9) === FROM) return ok;
  pull();
  if (typeof T9 === "object" && (T9.on9() || T9.wt9())) T9.fill9();
  return ok;
})(Plan.save);

/** 글을 쓰거나 창을 열거나 달리는 중에는 다시 그리기를 미룬다(자료는 바로 바뀌어 있다). */
let SO = 0;
const busy = () => $("#layer").innerHTML || document.activeElement?.matches("input,textarea") || ["live", "player", "qnext", "qdone", "rdone", "pdone", "newp", "mkjm", "mkq", "pinm", "post", "wts"].includes(cur()?.n);
const soon = BX.soon = () => {
  clearTimeout(SO);
  if (!cur()) return;
  if (busy()) SO = setTimeout(soon, 1200);
  else re();
};
const sig = () => JSON.stringify(Object.entries(Plan.d).filter(([k, L]) => k >= TODAY && L.length).map(([, L]) => L.map((x) => [x.u, x.n, x.m, !!x.done])));
B.plan.on(() => {
  const was = sig();
  pull();
  if (was !== sig() && RB.saveState !== "local" && B.plan.canUndoSync()) toast("다른 기기에서 바뀜", () => B.plan.undoSync());
  soon();
});

// ── 기록 ──
/** 달린 길 하나하나는 코스처럼 그리되 코스 목록에는 넣지 않는다. */
const LINES = new Map();
Object.defineProperty(COURSES, "find", { configurable: true, value(f, t) { return Array.prototype.find.call(this, f, t) || [...LINES.values()].find((x) => f.call(t, x)); } });
const recs = () => {
  const by = new Map(items().map((x) => [x.u, x.n]));
  LINES.clear();
  const L = B.log.read().filter((r) => B.log.kind(r) !== "strength").sort((p, q) => (p.date < q.date ? 1 : p.date > q.date ? -1 : (q.startAt || q.at) - (p.startAt || p.at)));
  RC.splice(0, RC.length, ...L.map((r) => {
    const i = r.line && r.line.length > 1 ? "r" + r.id : null, n = safe(by.get(r.blockId)) || (B.log.kind(r) === "walk" ? "걷기" : "러닝");
    if (i) LINES.set(i, { i, n, p: r.line, ph: "", k: "", far: 1 });
    return [+r.date.slice(8), n, +r.km.toFixed(2), mmss(r.sec), 1, { ind: i ? 0 : 1, dt: r.date, ci: i, sp: (r.splits || []).map((s) => s.sec), id: r.id, r }];
  }));
  const nn = new Map(items().map((x) => [x.u, x.nn || x.n]));
  RGY.splice(0, RGY.length, ...B.log.read().filter((r) => B.log.kind(r) === "strength").sort((p, q) => (p.date < q.date ? 1 : p.date > q.date ? -1 : q.at - p.at)).map((r) => ({ d: r.date, n: safe(nn.get(r.blockId)) || "헬스", s: r.sec, mv: r.strength?.moves || 0, rd: r.strength?.sets || 0, id: r.id })));
};
/**
 * 그날 실제로 뛴 것(564). 끝낸 훈련 하나에 기록 하나를 짝지어 그 기록의 거리와 페이스를 쓰고, 짝이 없는 러닝은 「러닝」으로 더한다.
 * 보이는 것만 바꾼다: 계획(Plan)도 기록도 안 고친다. 걷기는 안 넣는다.
 */
window.RX8 = (k, L) => {
  const left = RC.filter((q) => q[5].dt === k).map((q) => q[5].r), runs = L.filter((x) => x.k === "run" && x.done), got = new Map();
  const real = (r) => ({ ri: r.id, dk: +r.km.toFixed(2), did: Math.max(1, Math.round(r.sec / 60)), rk: 1, pb8: r.km > 0 && r.sec > 0 ? N5.pf(r.sec / r.km) : "" });
  const pair = (x, i, o) => { if (i < 0) return false; if (left[i].km >= 0.05) got.set(x, { ...x, ...real(left[i]) }); else if (o) got.set(x, { ...x, nk: 1 }); left.splice(i, 1); return true; };
  const rest = runs.filter((x) => !pair(x, left.findIndex((r) => r.blockId === x.u), 1));
  // 손으로 「완료」를 누른 날: 거리가 가장 가까운 기록이 그 훈련이다. 두 번 세지 않는다
  for (const x of rest) {
    const far = (r) => Math.abs(r.km - (x.dk ?? PG5.kv(x)));
    pair(x, left.reduce((b, r, i) => (B.log.kind(r) !== "run" && x.g !== "w" ? b : b < 0 || far(r) < far(left[b]) ? i : b), -1));
  }
  // nk: 위치 없이 시간만 잰 러닝. 뛴 거리를 지어내지 않는다(571)
  return L.map((x) => got.get(x) || (x.k === "run" && x.done && x.dk === 0 ? { ...x, nk: 1 } : x)).concat(left.filter((r) => B.log.kind(r) === "run" && r.km >= 0.05).map((r) => ({ u: "r:" + r.id, k: "run", id: FREE_, src: "own", n: "러닝", m: Math.max(1, Math.round(r.sec / 60)), done: 1, rx: r.id, ...real(r) })));
};
/** 그 기록이 기록 화면의 몇 번째인지 */
RX8.i = (id) => RC.findIndex((q) => q[5].id === id);
bestRec = () => [];
/** PC와 태블릿의 따라 하기도 휴대폰처럼 기록에. 적는 묶음은 시작할 때 미리 받아 둔다(닫는 순간에도 남게). 1분 미만은 안 적는다. */
let gym9 = null;
A.gywm = () => B.more().then((m) => (gym9 = m[1]));
/** 되돌리면 기록도 같이. */
/** 기록을 지운다. 그 기록이 끝낸 훈련도 안 뛴 것으로 돌린다(자유 러닝과 손으로 더한 줄은 뺀다). 계획부터 적고 기록을 지운다: 지우면 계획을 다시 읽는다(566). */
RB.undone = (id) => {
  const L = B.log.read(), r = L.find((q) => q.id === id), u = r && r.blockId, met = () => { for (const k in Plan.d) { const x = Plan.d[k].find((q) => q.rid === id); if (x) return [k, 0, x]; } };
  const f = (!u || !L.some((q) => q.id !== id && q.blockId === u)) && (u && Plan.find(u) || met());
  if (f) {
    const x = f[2], p = x.pf && Plan.find(x.pf);
    // 나눠 한 헬스의 앞부분이면 그 줄을 빼고 남은 것을 처음 분으로(571)
    if (x.pf) {
      Plan.d[f[0]] = Plan.d[f[0]].filter((y) => y !== x);
      if (p && !p[2].done && p[2].m0) { p[2].m = p[2].m0; delete p[2].m0; delete p[2].at; }
    } else if (x.id === FREE_ || x.hnd) Plan.d[f[0]] = Plan.d[f[0]].filter((y) => y !== x);
    else for (const k of ["done", "did", "dk", "fl", "rid"]) delete x[k];
    Plan.save();
  }
  B.log.remove(id);
};
A.gylx = (u) => B.log.read().filter((r) => r.blockId === u).forEach((r) => B.log.remove(r.id));
/** 나눠 한 헬스는 기록 하나로(571): 앞에 남긴 기록이 있으면 한 것 모두로 늘린다. was: 합칠 앞 기록의 번호 */
A.gyjn = (u, was, sec, moves, sets) => {
  const r = B.log.read().find((q) => q.blockId && (q.blockId === u || q.blockId === was)), g = r && r.strength || {};
  return !!r && !!B.log.patch(r.id, { blockId: u, sec: Math.max(r.sec, Math.round(sec)), strength: { moves: Math.max(g.moves || 0, moves), sets: Math.max(g.sets || 0, sets) } });
};
/** 지난 날에 「러닝 기록 추가」로 더한 줄을 기록에도 하나(571): 같은 날, 적은 시간, 훈련에 보이는 그 거리. 시간으로 짜는 입문은 거리를 안 적는다. 되돌리면 gylx 로 함께 빠진다. */
A.rnlg = (k, x) => {
  const km = T9.on9()?.p?.nv ? 0 : PG5.r1(PG5.kv(x));
  const put = () => Plan.find(x.u) && !B.log.read().some((r) => r.blockId === x.u) && gym9.addRun({ date: k, km, sec: x.did * 60, from: "quick", origin: "manual", kind: "run", blockId: x.u });
  return gym9 ? put() : A.gywm().then(put);
};
A.gylg = (u, sec, moves, sets, was) => {
  if (!(sec >= 60)) return;
  const put = (m) => A.gyjn(u, was, sec, moves, sets) || m.addRun({ date: TODAY, km: 0, sec: Math.round(sec), from: "timer", origin: "timer", kind: "strength", strength: { moves, sets }, blockId: u });
  return gym9 ? put(gym9) : A.gywm().then(() => put(gym9));
};
/** 547: 방금 끝난 달리기 하나가 새로 들어왔으면 받은 배지를 보인다. 손으로 적은 것, 오래된 것, 한꺼번에 들어온 것은 조용히 둔다. */
const fresh9 = (r) => { const end = (r.startAt ? r.startAt + r.sec * 1000 : +r.at || Date.parse(r.at)) || 0; return r.from !== "quick" && r.origin !== "manual" && B.log.kind(r) !== "strength" && Date.now() - end < 9e5; };
B.log.on(() => {
  const was = new Set(RC.map((x) => x[5]?.id)), M = window.ML5, b = M?.won && M.snap();
  pull(); recs();
  const n = RC.filter((x) => !was.has(x[5]?.id)), r = RC[0]?.[5]?.r;
  if (b && n.length === 1 && n[0] === RC[0] && r && fresh9(r)) M.won(b, !["live", "rdone", "player"].includes(cur()?.n));
  soon();
});

// ── 나 ──
// 원본에 빠진 그림(실내 달리기).
IC.run ??= I2.run[1];
const name = () => { ME.n = safe(BX.who.nickname || S.nm).slice(0, 16) || "나"; };
// 내 기록(거리와 시간)을 계정의 「지금 기록」과 잇는다: PC에서 바꾸면 휴대폰에도, 반대로도. 새로 보내는 길은 없고 이미 있는 맞추기(sync-run)를 탄다.
// 이 기기에서 바뀐 것은 보내고, 다른 기기에서 바뀐 것은 받는다. 훈련 계획이 도는 기기는 그 계획의 기록을 그대로 둔다(훈련이 저절로 바뀌지 않게).
const KM9 = { 5: 5, 10: 10, 21: 21.0975, 42: 42.195 };
const mine9 = () => {
  const pr = typeof T9 === "object" && T9.on9 && T9.on9(), p = pr && pr.lv ? pr.p : null, m = p ? (!p.nv && !p.fn && { dist: p.dist, now: p.r || p.goal }) : S.me9;
  return m && m.now && KM9[m.dist] ? { km: KM9[m.dist], sec: Math.round(m.now) } : null;
};
const sig9 = (r) => (r ? `${Math.round(r.km)}:${r.sec}` : "");
const link9 = BX.link9 = () => {
  if (BX.gone || !RDY || BX.who.status !== "member") return;
  const me = B.me.read(), far = me.race, here = mine9(), b = S.rc9 || {}, d = far && Math.round(far.km);
  if (here && sig9(here) !== b.l) {
    if (sig9(here) !== sig9(far) && !B.me.save({ ...me, race: here })) return;
    S.rc9 = { l: sig9(here), r: sig9(here) };
  } else if (far && sig9(far) !== b.r) {
    if (KM9[d]) {
      if (PR.dist !== d) PR.goal = 0;
      S.me9 = { ...S.me9, dist: d, now: far.sec };
      PR.dist = d;
      PR.now = far.sec;
    }
    S.rc9 = { l: sig9(mine9()), r: sig9(far) };
    soon();
  } else return;
  save();
};
B.me.on(() => link9());
setInterval(() => { if (document.visibilityState === "visible") link9(); }, 2000);
let LN = 0;
const login = BX.login = async () => {
  const n = ++LN, now = await B.auth.who();
  if (n !== LN) return; // 그사이 다시 확인했으면 그쪽이 맞다
  const w = BX.who = now;
  name();
  signGo();
  const got = async () => {
    if (w.id && (await B.auth.sync(w.id)) === "on") await B.auth.syncNow().catch(none);
    RDY = 1;
    link9();
    pull();
    recs();
    roll();
    soon();
  };
  // 서버가 말이 없어도 6초 뒤에는 나머지를 연다. 주마다 고치기(RDY)는 다른 기기 것을 받은 뒤에만.
  await Promise.race([got(), new Promise((r) => setTimeout(r, 6000))]);
  for (const f of BX.onWho) f();
};
/**
 * 로그인이 바뀌면 화면도 바로(543). 앱은 로그인한 뒤 열쇠를 넘기고 서버 확인까지 1초쯤 걸리는데, 전에는 그 앞에 한 번만 보고 손님으로 남았다.
 * 앱은 로그인돼 있는데 이 화면만 풀렸으면(열쇠는 한 시간짜리) 앱에 새 열쇠를 달라고 하고 4초를 기다린다. 손님 화면이 번쩍이지 않게.
 */
let LT = 0;
const askKey = () => BX.post({ t: "ready" });
B.auth.on((id) => {
  clearTimeout(LT);
  if ((BX.who.id || null) === id) return;
  const wait = !id && BX.app?.session;
  if (wait) askKey();
  LT = setTimeout(() => { if (!BX.gone) login().catch(none); }, wait ? 4000 : 30);
});
/** 나간 사람의 것이 되살아나지 않게(쪽이 닫힐 때의 저장, 뒤에서 도는 저장): 이 쪽은 닫힐 때까지 사람에 딸린 것을 더 안 쓴다. 되돌릴 수 없으니 나가기로 정한 뒤에만 부른다. */
BX.shut = () => {
  if (BX.gone) return;
  BX.gone = 1;
  const put = Storage.prototype.setItem;
  Storage.prototype.setItem = function(k, v) { if (!/^robom[:.]/.test(k) || k === "robom:theme:v1") put.call(this, k, v); };
};
/** 화면을 가리고 새로 연다(든 값은 쪽과 함께 사라진다. 먼저 비우면 뒤늦게 그리는 화면이 오류를 낸다). */
BX.fresh = () => {
  BX.shut();
  document.getElementById("app").style.visibility = "hidden";
  location.reload();
};
{
  const K = "robom:ui:v1", had = () => { try { return localStorage.getItem(K) !== null; } catch { return true; } };
  if (!had()) save(); // 다른 창에서 나간 것을 이 열쇠가 지워진 것으로 안다
  addEventListener("robom:forget", () => { if (!BX.gone) BX.fresh(); }); // 다른 계정으로 로그인됨
  addEventListener("storage", (e) => { if (!BX.gone && (e.key === K && e.newValue === null || e.key === null)) BX.fresh(); }); // 다른 창에서 나감
  addEventListener("pageshow", (e) => { if (e.persisted && !BX.gone && !had()) BX.fresh(); });
}
/** 가입이 덜 끝난 사람의 남은 쪽(약관, 나이 확인, 닉네임). 앱의 로그인은 사이트의 로그인 뒤 쪽을 안 거치므로 여기서 이어 준다. */
const signStep = () => (BX.who.status === "signup" && /^\/welcome\//.test(BX.who.next || "") ? BX.who.next : "");
/** 앱에서 처음 로그인하면 남은 쪽으로 한 번만 보낸다(뒤로 나온 사람을 다시 보내지 않게 그 사람 번호를 적어 둔다). 달리는 중에는 안 보낸다. */
const signGo = () => {
  const to = BX.app && signStep();
  if (!to || !BX.who.sure || S.sgn === BX.who.id || $("#lv")) return; // 서버가 말이 없어 덜 마친 것으로 보일 때는 안 보낸다
  S.sgn = BX.who.id;
  save();
  location.href = to;
};
/** 로그인하러 가기. 끝나면 보던 화면으로 돌아온다. */
BX.goLogin = () => {
  if (BX.app && !signStep()) {
    // 앱은 이미 로그인돼 있다: 로그인 창을 또 띄우지 않고 열쇠부터 다시 받는다. 그래도 손님이면 그때 창을 연다.
    if (!BX.app.session) return BX.post({ t: "login" });
    toast("로그인을 확인하고 있어요");
    askKey();
    return void setTimeout(() => login().catch(none).then(() => { if (BX.who.status === "guest") BX.post({ t: "login" }); }), 2500);
  }
  location.href = BX.who.next || `/login/?next=${encodeURIComponent("/m/" + location.hash)}`;
};

// ── 나중에 받는 조각 ──
BX.net = REAL.net;
/** 받는 중이면 「불러오는 중」, 못 받았거나(bad) 8초가 넘으면(REAL.slow 의 k) 「다시」. 누른 화면은 늘 바로 열린다. */
const fetchOnce = (k, get) => {
  let p = null, ok = null;
  const f = () => ok ? Promise.resolve(ok) : (p ??= get().then((m) => (f.bad = 0, ok = m), (e) => { p = null; f.bad = 1; toast(BX.net(e)); waitDraw(); throw e; }));
  f.k = k;
  WAITS.push(f);
  return f;
};
const WAITS = [];
const waitDraw = BX.waitDraw = () => { if (BX.pcTick) BX.pcTick(); else if ($("[data-wait]")) soon(); };
/** 다시: 늦는 것은 더 기다리고, 끊긴 것은 같은 쪽에서 다시 못 받으므로(브라우저가 못 받은 모듈을 기억함) 사이트가 닿으면 새로 연다. 보던 화면은 주소 끝에 남는다. */
A.bxre = async () => {
  if (!WAITS.some((f) => f.bad)) {
    for (const f of WAITS) REAL.slow0(f.k);
    waitDraw();
    return BX.anew('[data-wait="b"]');
  }
  if (!(await REAL.ping())) return toast("인터넷 연결을 봐 주세요");
  return reload_();
};
/** 답이 없는 채인 것: 사이트는 닿는데 6초를 더 줘도 그 자리가 그대로면 새로 연다. 그사이 훈련을 시작했거나 쓰는 중이면 두고. */
BX.anew = async (at) => { if (await REAL.ping() && (await new Promise((r) => setTimeout(r, 6000)), $(at)) && !busy()) await reload_(); };
const reload_ = async () => {
  await Promise.all([...new Set(performance.getEntriesByType("resource").map((x) => x.name).filter((u) => /\/m\/js\/c-/.test(u)))].map((u) => Promise.race([fetch(u, { cache: "reload" }).catch(() => 0), new Promise((r) => setTimeout(r, 6000))]))); // 사파리는 새로 연 뒤에도 기억한다
  location.reload();
};
const waitH = (get, slow = !get.bad && REAL.slow(get.k, waitDraw)) => (get.bad || slow ? `<div data-wait="b">${net0(a("bxre"))}</div>` : '<div data-wait="b" style="min-height:60vh;text-align:center;padding:64px 24px"><b class="mut" role="status">불러오는 중</b></div>');
BX.more = fetchOnce("more", () => B.more().then(([m, x]) => { BX.on = m; m.start(B, x); return m; }));
BX.meet = fetchOnce("meet", () => B.meet().then(async ([m, live]) => { await m.start(B, live); return m; }));
const none = (e) => { if (e instanceof Error) BX.net(e); };
/** 받기 전에는 빈 화면, 받으면 진짜로. 받는 조각이 이 이름들을 다시 정한다. */
const later = (o, names, get, h) => {
  for (const k of names) {
    // 화면(R)은 못 받은 채면 「다시」를 누를 때만 다시 받는다(그릴 때마다 받으러 가지 않게).
    const f = (...q) => { if (o === A || !get.bad) get().then(() => { if (o[k] !== f) (o === A ? o[k](...q) : re()); }).catch(none); return h ? h() : ""; };
    BX.raw[k + (o === R ? "" : "@")] = o[k];
    o[k] = f;
  }
};
BX.raw = {};
later(R, ["me", "rec", "recd", "conn"], BX.more, () => top_("나") + waitH(BX.more));
later(A, ["prof", "pv", "st"], BX.more);
later(R, ["meet", "jm", "room", "mkjm", "pinm", "post"], BX.meet, () => waitH(BX.meet));
later(A, ["mkjm", "newt", "postk", "post", "torec"], BX.meet);
for (const k of ["meet", "room", "mkjm", "pinm", "post", "live"]) { BX.raw["Mn." + k] = Mn[k]; }
for (const k of ["meet", "room", "mkjm", "pinm", "post"]) Mn[k] = none;
REAL.wide(() => {
  const { WM, WN } = WIDE;
  BX.wide = { me: WM.me, meet: WM.meet, room: WM.room, nmeet: WN.meet, nroom: WN.room };
  WM.me = () => { if (!BX.more.bad) BX.more().then(() => re()).catch(none); return waitH(BX.more); };
  WM.meet = WM.room = () => { if (!BX.meet.bad) BX.meet().then(() => re()).catch(none); return waitH(BX.meet); };
  WN.meet = WN.room = none;
});
// 피드가 닫혀 있으면 이어 하기가 끝난 화면에서도 올리기 단추를 뺀다.
R.qdone = ((f) => (p) => (BX.feedOk ? f(p) : f(p).replace(/<button class="btn gh" data-a="torec[^>]*>[^<]*<\/button>/, "")))(R.qdone);
// 달리기 시작은 진짜 재기가 준비된 뒤에만.
const ready = (f) => (...q) => (BX.on ? BX.on.go(() => f(...q), q[0]) : void BX.more().then((m) => m.go(() => f(...q), q[0])).catch(none));
Run.begin = ready(Run.begin);
REAL.run9 = (f, L) => (BX.on ? BX.on.go(f, 0, L) : void BX.more().then((m) => m.go(f, 0, L)).catch(none));
// 앱 안에서는 위치를 앱이 묻고 잰다(웹 화면의 위치 허락은 늘 꺼진 것으로 보여 「꺼져 있어요」가 잘못 뜬다).
if (Run.lq) Run.lq = ((f) => (...q) => !BX.app && f(...q))(Run.lq);
qgo = ready(qgo);

// ── 앱 다리 ──
BX.app = null;
/** 앱 117부터는 준비, 헬스, 마무리를 화면이 진행하고 앱은 달리기만 맡는다. */
BX.own = () => BX.app?.build >= 117;
BX.post = REAL.post;
/** 동작 화면이 떠 있는 동안 휴대폰이 꺼지지 않게 앱에 알린다. */
const lit = () => {
  const on = ["player", "live"].includes(cur()?.n); // 태블릿은 달리기도 화면이 진행한다
  if (!BX.own() || BX.lit === on) return;
  BX.lit = on;
  BX.post({ t: "awake", on });
};
/** 시작 화면(▶)이 떠 있는 동안 앱이 아래의 「이어 하기」 막대를 숨기게 알린다. */
const hubbed = () => {
  const on = !!$("#hubx");
  if (!BX.own() || BX.hub === on) return;
  BX.hub = on;
  BX.post({ t: "hub", on });
};
if (REAL.msgs) {
  B.inbox().catch(none);
  // 앱에서 뛴 기록은 앱이 끝난 화면을 그대로 갖고 있다(564): 그 기록을 누르면 앱의 화면을 연다. 모르는 기록과 옛 앱은 여기 화면 그대로
  go = ((f) => (n, p, ...z) => {
    const r = n === "recd" && p && RC[p.i]?.[5]?.r;
    return r && BX.kept?.has(r.id) ? BX.post({ t: "run-view", id: r.id }) : f(n, p, ...z);
  })(go);
  REAL.onmsg = (m) => {
    if (m.t === "init") {
      const first = !BX.app;
      BX.app = m;
      lit();
      hubbed();
      if (BX.askn) { BX.askn = 0; toast(m.perm?.notif ? "알림을 켰어요" : "휴대폰 설정에서 로봄 알림을 켜 주세요"); }
      if (["me", "set9"].includes(cur()?.n)) soon();
      if (first) signGo();
      else login().catch(none);
    } else if (m.t === "done") BX.more().then((x) => x.done(m)).catch(none);
    else if (m.t === "run") BX.busy = m.on === true || m.busy === true; // 앱이 달리는 중(1초마다, 끝나면 on: false)
    else if (m.t === "loc") BX.onLoc?.(m);
    else if (m.t === "kept") BX.kept = new Set(Array.isArray(m.ids) ? m.ids : []);
    else if (m.t === "run-gone") { RB.undone(m.id); re(); toast("지웠어요"); }
    else if (m.t === "run-plain") { const i = RC.findIndex((x) => x[5]?.r?.id === m.id); BX.kept?.delete(m.id); if (i >= 0) go("recd", { i }); }
  };
  for (const m of REAL.msgs.splice(0)) REAL.onmsg(m);
  // 시작 화면은 다시 그리기(paint)를 거치지 않고 열린다. 그 자리(#hub9, 창은 #layer)가 채워지고 비는 것을 본다.
  const see = new MutationObserver(() => { look(); hubbed(); }), look = () => { for (const q of ["#app", "#layer", "#hub9"]) if ($(q)) see.observe($(q), { childList: true }); };
  look();
}

// ── PC 의 QR 로 온 오늘 할 것 ──
const known = (x) => (x.k === "run" ? x.id === FREE_ || !!nat(x.id) : SETS.some((s) => s.id === x.id) || (/^x\d/.test(x.id) && xpar(x.id).mv.length > 0 && Object.hasOwn({ c: 1, p: 1, u: 1, v: 1, s: 1 }, xpar(x.id).by)));
const named = (x) => (x.k === "run" ? x.id : SET(x.id).n);
const take = (text) => {
  const all = B.qr.open(text).filter((x) => { try { return known(x) && !!named(x); } catch { return false; } }), L = all.filter((x) => !items().some((y) => B.qr.id(y.u) === x.u));
  if (!all.length) return toast("담을 것이 없어요");
  if (!L.length) return toast("이미 담겨 있어요");
  sheet(`<div class="p"><h2 class="h2">오늘에 담기</h2>${L.map((x) => `<div class="li" style="min-height:56px"><b class="f1 el">${esc(named(x))}</b><b class="nw mut">${hm(x.m)}</b></div>`).join("")}<button class="btn go" style="margin-top:14px" ${a("qrin")}>담기</button></div>`);
  A.qrin = () => {
    closeSheet();
    for (const x of L) {
      const y = dput(TODAY, dnew(x.k, x.id, x.m, x.rd));
      y.u = x.u;
      if (x.mv) y.mv = x.mv.filter((k) => MOVES[k]);
      if (x.ci) y.ci = x.ci;
    }
    crsf();
    dref();
    re();
    toast(`${L.length}개 담음`, () => { for (const x of L) dcut(x.u); Plan.save(); });
  };
};
REAL.open = ((f) => (h, first) => {
  const m = /^today~([\w-]+)$/.exec(h);
  f(m ? "today" : h, first);
  if (m) setTimeout(() => take(m[1]), 60);
})(REAL.open);
// 이 묶음보다 먼저 열린 주소(휴대폰)도 한 번 묻는다.
if (REAL.up && REAL.h0.startsWith("today~")) REAL.hooks.push(() => { const m = /^today~([\w-]+)$/.exec(REAL.h0); if (m) setTimeout(() => take(m[1]), 60); });
/** 휴대폰으로 넘기는 주소. 다른 기기로 이어지는 계정이면 오늘 화면 주소만. */
RB.qrToday = () => {
  const L = RB.saveState === "local" ? lft().filter((x) => x.m >= 5 && x.m <= 360) : [];
  return L.length ? `${B.qr.home}~${B.qr.pack(L.map((x) => ({ ...x, id: x.k === "run" && !nat(x.id) ? FREE_ : x.id, ci: x.crs != null ? COURSES[x.crs]?.i : x.ci })))}` : B.qr.home;
};

// ── 시작 ──
{
  const f = paint;
  paint = (x) => { crsf(); f(x); lit(); };
  REAL.wide(() => { paint = ((g) => (x) => { g(x); lit(); })(paint); });
}
A.hub = ((f) => (...q) => { if (RB.saveState !== "local") B.auth.syncNow().catch(none); return f(...q); })(A.hub);
B.auth.onSave(() => { const e = $(".wph1"); if (e && WIDE.X.phone) $("#layer").innerHTML && WIDE.X.phone(); });
/** 정모 목록을 받고 나서. 못 받으면 계획을 그대로 둔다(참가는 남았는데 계획에서만 빠지지 않게). */
const meetThen = (f) => {
  if (BX.who.status !== "member") return toast("로그인이 필요해요", null, ["로그인", BX.goLogin]);
  // 서버가 말이 없으면 8초만 기다린다. 늦게 온 답으로는 아무것도 하지 않는다.
  Promise.race([BX.meet().then((m) => m.look()), new Promise((r) => setTimeout(r, 8000))]).then((ok) => (ok ? f() : toast("인터넷 연결을 봐 주세요"))).catch(none);
};
/** 참가한 정모를 계획에서 빼면 참가도 취소. 취소된 정모는 계획에서만 뺀다. */
A.del = ((f) => (u, q) => {
  const r = /^j-/.test(u) && Plan.find(u), x = r && r[2];
  if (!x || x.done || q === 1) return f(u, q);
  if (cut(x)) { const un = HM.cut(u); dend(); dref(); return toast("뺐어요", dun(un)); }
  return typeof x.jm === "number" || r[0] < TODAY ? f(u, q) : meetThen(() => Plan.find(u) && f(u, q));
})(A.del);
A.jmgo = ((f) => (i) => {
  if (!/^j-/.test(i)) return f(i);
  meetThen(() => { const n = BX.mi(i.slice(2)); n == null ? toast("지난 정모예요") : f(n); });
})(A.jmgo);
A.item = ((f) => (u) => {
  const r = Plan.find(u), x = r && r[2];
  if (!cut(x)) return r && f(u);
  kp();
  toff();
  dsh(`<div class="p"><div class="row" style="gap:16px">${EZ.til("j", 52)}<span class="f1"><b class="s20 d" style="display:block">취소된 정모</b><span class="mut s14">${dnm(r[0])} ${jt(JM[x.jm].t)}, ${x.n.replace(/^취소됨 /, "")}</span></span></div><button class="btn go" style="margin-top:18px" ${a("del", u)}>${ic("trash", 20)}빼기</button></div>`);
})(A.item);
/** 프로그램 화면의 ▶: 정모는 그 정모로 시작한다. */
A.pg17go = ((f) => (u) => (Plan.find(u)?.[2].jm != null ? A.goit(u) : f(u)))(A.pg17go);
/** 정모 시작도 진짜 재기(위치 약관, 앱)를 거친다. */
A.goit = ((f) => (u) => {
  const x = Plan.find(u)?.[2];
  if (x?.jm == null) return x && f(u);
  if (!cut(x)) ready(() => f(u))({ n: x.id, m: x.m, u });
})(A.goit);
/** 한가할 때. 느린 폰은 날씨 그림이 화면마다 틈을 다 써서 한가한 때가 끝내 안 온다: 3초가 지나면 그냥 한다. */
const idle = (f, ms) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, ms));
// 회원이면 한가할 때 모임을 받아 둔다: 안 읽은 톡 수, 참가한 정모의 취소.
BX.onWho.push(() => { document.documentElement.toggleAttribute("data-in", BX.who.status === "member"); });
BX.onWho.push(() => { if (BX.who.status === "member") idle(() => BX.meet().catch(none), 1500); });
REAL.days.push(() => { pull(); recs(); roll(); });
name();
REAL.hooks.push(() => {
  recs();
  setTimeout(() => login().catch((e) => { none(e); RDY = 1; roll(); }), 0);
  idle(() => BX.more().catch(none), 800);
});
}

// ── 동작 그림 받기 ──
// 움직이는 한 벌은 그 동작이 화면 안에 있을 때만 받는다. 멈춘 그림과 받는 동안은 한 장면짜리(still/).
{
  const draw = Mv.draw, im = {};
  const one = (k) => (im[k] ??= (() => { const i = new Image(); i.decoding = "async"; i.onload = () => Mv.kick(); i.src = `still/${k}.webp`; return i; })());
  const has = (i) => i && i.complete && i.naturalWidth;
  const seen = (c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  /** 멈춘 한 장: 자리는 mvp.js 의 draw 와 같은 셈. */
  const put = (c) => {
    const o = c._m, i = one(o.k), d = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d);
    if (!W || !H) return 0;
    const w = i.naturalWidth, h = i.naturalHeight, id = has(i) ? `s${o.k}` : "";
    if (o.f === id && c.width === W && c.height === H) return !!id;
    o.f = id; c.width = W; c.height = H; // 크기를 넣으면 지워진다: 앞 동작의 그림이 새 이름 밑에 남지 않게
    if (!id) return 0;
    const g = c.getContext("2d"), z = Math.min(W / w, H / h) * 0.94, y = H - h * z;
    if (o.fl) { g.translate(W, 0); g.scale(-1, 1); }
    g.imageSmoothingQuality = "high";
    g.drawImage(i, (W - w * z) / 2, y - y * (o.mid || c.clientHeight < 130 ? 0.5 : 0.12), w * z, h * z);
    return 1;
  };
  Mv.draw = (c, t) => {
    const o = c._m;
    if (o.still) return put(c);
    if (!has(Mv.im[o.k])) { if (seen(c)) Mv.load(o.k); return put(c), 0; }
    // 따라 하기: 지금 것을 다 받은 뒤, 다음에 나올 다른 동작 하나만 미리.
    if (c.id === "plc" && PL.st) { const n = PL.st.slice(PL.i + 1).map((s) => mvk(s.k)?.[0]).find((k) => k && k !== o.k); if (n) Mv.load(n); }
    return draw(c, t);
  };
}

// ── 휴대폰: 우리 지도(M9) 밑에 네이버 지도 ── 못 불렀으면 인터넷이 다시 될 때 또 불러 본다.
if (typeof M9 !== "undefined") {
  const nv = RB.b.under(M9, RB.naver, () => (KIND === "phone" || window.__UI.pc) && navigator.onLine !== false);
  REAL.nv = nv;
  addEventListener("online", () => nv.retry());
}
