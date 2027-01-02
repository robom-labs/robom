// 달리기(진짜 시계와 GPS) · 끝난 달리기 저장 · 내 기록 · 나 · 설정. 첫 화면 뒤에 받는다.
// 화면 원본(ui/js)의 이름은 모든 파일이 나눠 쓰는 자리라 여기서도 그대로 부르고 다시 정한다.
/** 말하는 간격. 녹음이 없는 휴대폰에 「기록만」이 저장돼 있으면 화면(c90.js)과 같이 「쉬지 않고」로 본다. */
const tv = () => (typeof C90 === "object" && C90.tv ? C90.tv() : S.talk);
let B, X;
const T = { trk: null, wake: null, last: 0, sec: -1, said: 0, still: 0, off: 0 };
const hh = (sec) => `${Math.floor(sec / 3600) ? `${Math.floor(sec / 3600)}시간 ` : ""}${Math.floor((sec % 3600) / 60)}분`;
const sum = (L, f) => L.reduce((s, x) => s + f(x), 0);
const secOf = (x) => x[5].r.sec;

// ── 시작하기 앞에 ──
/** 위치 약관 동의(이 기기에 한 번)를 받고 시작한다. 앱 안이면 앱의 달리기로 넘긴다(117부터는 달리기 차례만: hand). */
export function go(f, o, Q) {
  const run = o ? 1 : (Q || lft()).some((x) => x.k === "run");
  if (run && inRun()) return;
  if (BX.app && !BX.app.tablet) return BX.own() ? f() : native(o, Q); // 태블릿 앱은 달리기 화면이 없다: 브라우저와 같은 길
  if (!run || Run.ind || !X.gpsOn || X.terms.has()) return f(); // 거리를 안 재는 동안에는 위치를 묻지 않는다
  sheet(`<div class="p"><h2 class="h2">달린 거리를 재려면 위치가 필요해요</h2><p class="mut b">위치는 이 기기에서만 써요</p><p class="s14" style="margin-top:10px"><a href="/terms/location/" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">위치기반서비스 이용약관</a></p><button class="btn go" style="margin-top:16px" ${a("bterm", 1)}>내 위치 쓰기</button><button class="btn gh" style="margin-top:10px" ${a("bterm", 0)}>실내로 달리기</button></div>`);
  A.bterm = (y) => {
    if (+y) X.terms.accept();
    else Run.ind = 1;
    closeSheet();
    f();
  };
}

// ── 앱의 달리기 ──
let SENT = [];
const MV = (k) => ({ n: MOVES[k]?.n, side: MOVES[k]?.side ? 1 : 0 }); // 동작 이름과 좌우는 화면에 보이던 그대로
/** 「3km 구간」은 셋째 1km다. 앱 117까지는 「3km째」로 받아야 1km로 재고, 아니면 3km로 잰다. */
const far9 = (n) => (BX.app?.build >= 118 ? n : String(n || "").replace(/^(\d+km) 구간$/, "$1째"));
/** 앱이 받는 구간 수를 넘으면 시작이 안 된다. 앞은 그대로 두고 남은 시간은 마지막 한 구간으로 묶는다. */
const fitSegs = (L) => {
  const lim = BX.app?.segs || 60;
  if (L.length <= lim) return L;
  const rest = L.slice(lim - 1), sec = sum(rest, (s) => s.sec);
  return [...L.slice(0, lim - 1), { c: "e", sec, m: sec / 60, label: "편하게" }];
};
/** 고른 코치를 앱의 말로. 말하는 간격은 화면이 넷(기록만, 5분, 1분, 계속), 앱이 셋(기록만, 1분, 쉬지 않고). */
const TONE = { dj: "다정", kk: "전문", uq: "유쾌", cg: "친구", hr: "호랑이", gc: "호랑이", rnd: "번갈아" }, TOPIC = { 숨: "호흡", 신발: "상식", 회복: "상식", "사람과 책": "이야기" };
const voice = () => ({ k: S.coach, talk: BX.own() ? tv() : [0, 1, 1, 2][tv()] ?? 1, c9: coach9(), ...(TONE[S.ct] ? { tone: TONE[S.ct] } : {}), topics: [...new Set(((typeof C90 === "object" && C90.te?.()) || []).map((t) => TOPIC[t] || t))] });
/** 고른 코치를 화면의 말 그대로(앱 117부터 같은 대본과 목소리를 쓴다). 옛 앱은 모르는 값이라 버린다. */
const coach9 = () => {
  const w = (typeof W === "object" && W?.[0]) || {};
  return { coach: S.ct === "kb" ? "dj" : S.ct, sex: S.cg === "f" ? "f" : "m", topics: (typeof C90 === "object" && C90.te?.()) || [], races: (S.races || []).length, w: Object.fromEntries(["t", "w", "mm", "sn", "pm"].filter((k) => Number.isFinite(w[k])).map((k) => [k, w[k]])) };
};
const wcq = (k, fast) => ({ u: "", k: k === "w" ? "warm" : "cool", n: WK[k], m: WC[k + "m"], km: 0, segs: [], mv: wseq(k, WC[k + "m"], fast, WC[k + "s"]).map((x) => ({ k: x.k, ...MV(x.k), reps: 0, sec: x.s })), rd: 1 });
/** 앱의 달리는 화면에 뜨는 이름 = 시작 화면에 보이던 이름. 갈래의 대표 훈련은 속이름(「1km 반복」)이 아니라 갈래 이름(「인터벌」)이다. */
const named = (o, x) => (x && !x.fg && !x.pre && window.GO222 && GO222.nm({ ...x, k: "run" })) || (x?.n && x.n !== x.id && x.n !== o.n ? x.n : window.GO222?.row(o.n)) || o.n;
/** 쉬는 조깅을 거리로 적은 훈련(「200m 빠르게, 200m 조깅」)의 그 거리. 앱은 구간 이름 앞의 거리를 읽어 그만큼 달리면 넘어간다. */
const jogFar = (id) => {
  const r = window.GO222?.LS.flatMap((c) => c[2]).find((q) => q[0] === id);
  return (/(?:^|, )(\d+(?:\.\d+)?k?m) 조깅$/.exec(r?.[2] || "") || [])[1] || "";
};
/** 계획의 구간 이름은 「1km」, 「편하게 1km」라서 앱이 거리로 못 읽는다. 앱이 읽는 모양(「1km 빠르게」)으로 바꿔 보낸다(571). 쉬는 구간은 그대로 */
const FAST = { f: "빠르게", h: "빠르게", t: "숨차게", r: "레이스", z: "힘껏" };
const farn = (n, k) => (/^\d+(\.\d+)?k?m$/.test(n) && FAST[k] ? `${n} ${FAST[k]}` : String(n || "").replace(/^편하게 (\d+(?:\.\d+)?k?m)$/, "$1 편하게"));
/** 빠른 구간의 목표 페이스(1km 초). 화면에 보이던 그 띠를 앱의 달리는 화면에도 보낸다. 언덕과 자유 러닝은 없다. 132판까지는 「페이스 알림」을 모르니 끄거나 진동만 고른 사람에게는 안 보낸다 */
const aimq = (x, k, m, lib) => {
  if (!/^[ftrz]$/.test(k) || (!x?.g && (!lib || lib.g === "h")) || (S.pa7 && !(BX.app?.build > 132))) return 0;
  const b = x?.g ? R9.bnd(x, k, m) : T9.vd9() ? P9.band(T9.vd9(), k, T9.me9().dist, m) : null, [lo, hi] = (b || []).map(Math.round);
  return lo >= 120 && hi >= lo && hi <= 1200 ? { lo, hi } : 0;
};
const runq = (o) => {
  const G = o.g && o.g.length > 1 ? o.g : null, L = LIB.find((x) => x.n === o.n), m = G ? G[2] || o.m || Math.round((G[1] * pc("e")[0]) / 60) : o.n === FREE_ && o.g ? 0 : o.m || (o.n === FREE_ ? 0 : L?.m || 40); // 제한 없음은 끝나는 때가 없다
  // 새 계획의 훈련(g 가 있음)은 계획이 짠 구간 그대로, 나머지는 훈련 목록의 구간.
  const x9 = o.x || (o.u && Plan.find(o.u)?.[2]), q9 = !G && x9?.g && T9.sg9(x9);
  const S0 = q9 ? P9.flat(q9).map((s) => ({ c: { h: "f", r: "t", z: "f", run: "e", rest: "x", walk: "k" }[s.n] || s.n, k: s.n, m: s.m, n: farn(s.t, s.n) })) : o.n === FREE_ ? (m ? [{ c: "e", m, n: "편하게" }] : []) : segs(o.n, m);
  const far = jogFar(o.n);
  return { u: o.u || "", k: "run", id: o.n, n: named(o, x9), m, km: (G && G[1]) || (!G && NM7.far(x9, m)) || L?.km || 0, segs: fitSegs(S0.map((s) => ({ c: s.c, sec: Math.round(s.m * 60), m: s.m, label: far && s.c === "x" && /^(천천히|조깅)$/.test(s.n) ? `${far} 조깅` : far9(s.n), ...((p) => (p ? { pace: p } : {}))(G ? 0 : aimq(x9, s.k || s.c, s.m, L)) }))), mv: [], rd: 1 };
};
const strq = (x) => {
  const s = SET(x.id), q = s.q || [];
  return { u: x.u, k: "str", n: x.n, id: x.id, m: x.m, km: 0, segs: [], mv: (x.mv || s.mv).filter((k) => MOVES[k]).map((k) => { const v = q.find((z) => z.k === k)?.v || sbase(k), h = MOVES[k].hold; return { k, ...MV(k), reps: h ? 0 : v, sec: h ? v : 0 }; }), rd: x.rd || SRD(x.id) };
};
function native(o, Q) {
  const L = o ? [runq(o)] : Q ? Q.map((x) => (x.k === "run" ? runq({ n: x.id, m: x.m || 60, u: x.u, x, ...(x.fg ? { g: x.fg } : {}) }) : strq(x))) : lft().map((x) => (x.k === "run" ? runq({ n: x.id, m: x.m, u: x.u }) : strq(x))), sm = o || Q ? null : qsm();
  if (!L.length) return;
  closeSheet();
  if (won("w", sm)) L.unshift(wcq("w", L[0].k === "run" && L[0].n !== FREE_ && wfast(L[0].n)));
  if (won("c", sm)) L.push(wcq("c", 0));
  SENT = L;
  S.apq = L.filter((x) => x.k === "run" || x.k === "str").map(({ k, u, id, n }) => ({ k, u, id, n })); // 달리는 동안 화면이 새로 열려도 이름을 잃지 않게
  save();
  BX.post({ t: "start", items: L, ind: !!Run.ind, crs: (o && COURSES[o.crs]?.i) || null, voice: voice() });
}
/** 앱 117부터: 줄은 화면이 이끌고 달리기 차례에만 앱을 부른다. 저장하지 않고 나오면 앱이 아무 말도 안 하므로, 넘길 때 줄을 비우고 다음 차례는 S.apn 에 적어 둔다(달리는 동안 화면이 새로 열려도 잇는다). */
function hand(o) {
  if (!BX.own() || BX.app.tablet) return false;
  if (inRun()) return true;
  const x = o.u && Plan.find(o.u)?.[2], it = runq({ ...o, ...(x?.fg && !o.g ? { g: x.fg } : {}) }), on = QU.on ? 1 : 0;
  keep();
  S.apn = { u: it.u, on, c: (on ? QU.c : WC.c) ? 1 : 0, cm: WC.cm, log: on ? QU.log : [], t: Date.now() };
  Object.assign(QU, { on: 0, log: [], ask: null });
  Snd.stop();
  PL.run = false;
  wcback();
  SENT = [it];
  S.apq = [{ k: "run", u: it.u, id: it.id, n: it.n }];
  save();
  BX.post({ t: "start", items: SENT, ind: !!Run.ind, crs: COURSES[o.crs ?? x?.crs]?.i || null, voice: voice() });
  if ($(".pl9,.qn25")) paint("");
  return true;
}
/** 앱이 이미 달리는 중이면 새로 시작하지 않고 그 화면을 연다. 달리던 것의 이름표(SENT, S.apq, S.apn)는 그대로 둔다(571: 인터벌이 「자유 러닝」으로 적히던 것). */
const inRun = () => {
  if (!BX.app || BX.app.tablet || !BX.busy) return false;
  closeSheet();
  BX.post({ t: "run-open", go: false });
  return true;
};
/** 앱의 달리기가 끝났다: 적어 둔 다음 차례(다음 훈련, 마무리운동)를 잇는다. 오래된 것이거나 다른 동작을 하는 중이면 적기만 한다. */
const onward = (m0, i, z, day, kept) => {
  const p = S.apn, x = m0.items[i];
  if (!p || p.u !== (x.u || "")) return;
  delete S.apn;
  save();
  if (day !== TODAY || Date.now() - (m0.startAt || p.t) - x.sec * 1000 > 36e5 || ["player", "qnext", "live"].includes(cur().n)) return;
  const s = (S.apq || []).find((q) => q.k === "run" && q.u === p.u);
  closeSheet();
  Object.assign(QU, { on: p.on, log: p.log, c: p.c, cm: p.cm, ask: null, fr: 0 });
  Run.lu = z.u;
  qstep({ k: "run", u: z.u, id: z.id, n: s?.n || z.n, m: z.did, km: Math.max(0, Number(x.km) || 0), fl: z.fl, app: 1, cut: x.sec <= 120 && !p.on });
  if (kept && ["player", "qnext", "qdone"].includes(cur().n)) toff(); // 저장은 앱의 끝 화면이 이미 알렸다. 동작 그림을 가리지 않게
};
const FULL = "저장하지 못했어요. 저장 공간을 봐 주세요";
/** 앱이 준 것 가운데 저장 자리가 꽉 차서 못 적은 기록. [다시 저장]이나 다음 저장 때 다시 적는다(이 화면을 닫으면 없어진다). */
let LEFT = [];
const wrote = () => {
  LEFT = LEFT.filter((f) => !f());
  const ok = Plan.save() !== false;
  re();
  if (ok && !LEFT.length) toast("저장했어요");
  else toast(FULL, null, ["다시 저장", wrote]);
  return ok && !LEFT.length;
};
/** 달린 날의 계획에 완료로. 오늘이면 화면과 같은 길(dlog). */
const dlogAt = (day, k, id, m, u) => {
  if (day === TODAY) return dlog(k, id, m, u);
  const f = u && Plan.find(u), mine = f && !f[2].done ? f : null, x = mine ? mine[2] : tfind(k, id, day) || Plan.mk(k, id, m), D = Plan.d;
  if (mine && mine[0] !== day) D[mine[0]] = D[mine[0]].filter((y) => y !== x);
  if (!(D[day] = D[day] || []).includes(x)) D[day].push(x);
  x.done = 1;
  x.did = m;
  dsrt(day);
  Plan.save();
  return x;
};
/** 앱에서 끝낸 것: 달린 날의 계획에 완료로, 기록에 저장. 같은 달리기가 앱 기록함으로 먼저 왔으면 두 번 적지 않는다.
 *  같은 id 가 다시 오면(느낌을 나중에 고른 때) 새로 적지 않고 느낌만 고친다. */
export function done(m0) {
  const L = Array.isArray(m0) ? m0 : Array.isArray(m0?.items) ? m0.items : [], key = Array.isArray(m0) || !m0?.id ? "" : String(m0.id), D = Array.isArray(m0) ? "" : m0?.date;
  const day = /^\d{4}-\d\d-\d\d$/.test(D || "") && D < TODAY && D >= iso(dadd(T0, -60)) ? D : TODAY, was = key && (S.apd || []).find((q) => q[0] === key), us = [];
  // 앱 기록함의 같은 달리기는 번호가 이것이다. 번호로 먼저 찾고, 시간과 거리로 찾을 때는 번호가 다른 앱 달리기를 집지 않는다(571: 같은 날 거의 같은 달리기 둘)
  const mine = key && L.filter((q) => q?.k === "run").length === 1 ? `app:t-${key}` : "", mate = (all, x, km, ok = () => true) => (mine && all.find((r) => r.id === mine && ok(r))) || all.find((r) => !(mine && /^app:t-/.test(r.id)) && r.date === day && Math.abs(r.sec - x.sec) < 5 && Math.abs(r.km - km) < 0.05 && ok(r));
  let n = 0, ran = null;
  L.slice(0, 20).forEach((x, i) => {
    // 1분이 안 되는 러닝: 앱이 물어서 「저장」을 누른 것만 온다. 기록에만 남기고 계획의 훈련은 그대로 둔다(568: 저장을 눌러도 안 남던 것)
    if (key && x && x.k === "run" && x.sec >= 5 && x.sec < 60) {
      if (was) return;
      us.push([i, "", x.k]);
      n++;
      LEFT.push(() => X.saveRun({ date: day, km: Math.max(0, Number(x.km) || 0), sec: x.sec, path: [], splits: [] }, `app:t-${key}`, 5));
      return;
    }
    if (!x || (x.k !== "run" && x.k !== "str") || !(x.sec >= 60 && x.sec <= 86400)) return;
    const fl = typeof x.feel === "number" ? x.feel : { easy: 0, right: 1, hard: 2 }[x.feel], ok = fl >= 0 && fl <= 2, w = was && (was[1].find((q) => q[0] === i && q[2] === x.k) || was[1].find((q) => q[2] === x.k));
    if (was) {
      const z = w && Plan.find(w[1]), r = w && B.log.read().find((q) => q.blockId === w[1]);
      if (ok && z && z[2].fl !== fl) { z[2].fl = fl; Plan.save(); }
      if (ok && r) X.feel(r.id, fl);
      return;
    }
    const s = [...SENT, ...(S.apq || [])].find((q) => q.k === x.k && q.u === (x.u || "")), f = x.u && Plan.find(x.u), id = f ? f[2].id : s ? s.id || s.n : x.k === "run" ? FREE_ : "";
    if (!id) return;
    const m = Math.max(1, Math.round(x.sec / 60)), km = Math.min(300, Math.max(0, Number(x.km) || 0)), dk = x.k === "run" && km >= 0.01;
    // 같은 달리기가 기록함으로 먼저 왔으면 훈련 번호부터 잇는다. 안 이으면 그 기록이 계획의 다른 훈련을 끝낸 것으로 바꿔 두 번 들어간다(566)
    const all = B.log.read(), came = x.k === "run" && mate(all, x, km, (r) => !r.blockId), own = came && x.u && !all.some((r) => r.blockId === x.u);
    if (came) B.log.patch(came.id, { blockId: own ? x.u : `run-${key || came.id}` });
    const tied = own && Plan.find(x.u), kin = f || tfind(x.k, id, day), z = tied && tied[2].done && tied[0] === day ? tied[2] : dlogAt(day, x.k, id, m, x.u);
    if (!kin && !tied && x.k === "run" && s?.n) z.n = s.n; // 계획에 없던 것(오늘만)은 화면이 새로 열리면 지워진다. 시작할 때의 이름 그대로 적는다(571: 자정을 넘긴 「30분 달리기」가 「자유 러닝」으로)
    z.did = m;
    if (dk) z.dk = +km.toFixed(2); // 잰 거리. 없으면 화면이 분으로 어림한다(웹의 달리기와 같게)
    if (ok) z.fl = fl;
    if (ok || dk) Plan.save(); // 기록을 적으면 계획을 다시 읽는다. 먼저 적어 둔다
    us.push([i, z.u, x.k]);
    n++;
    if (x.k === "str") { const mv = SET(id).mv.length, rd = z.rd || SRD(id); LEFT.push(() => strec(z.u, x.sec, mv, rd, day)); return; }
    ran = [i, z.u];
    const path = Array.isArray(x.path) ? x.path.filter((p) => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite)).map((p) => [p[0], p[1]]) : [], sp = Array.isArray(x.splits) ? x.splits.map((v) => (typeof v === "number" ? v : v?.sec)).filter(Number.isFinite) : [];
    LEFT.push(() => {
      const all = B.log.read(), old = (came && all.find((r) => r.id === came.id)) || mate(all, x, km);
      const ran1 = { date: day, km, sec: x.sec, path, splits: sp, blockId: z.u, feel: fl, up: x.up };
      return old ? B.log.patch(old.id, { blockId: z.u, ...X.lacks(old, ran1) }) : X.saveRun(ran1, mine);
    });
  });
  if (!n) { if (was) re(); return; }
  if (key) { S.apd = [...(S.apd || []), [key, us]].slice(-40); save(); }
  const kept = wrote(), f = ran && !Array.isArray(m0) && Plan.find(ran[1]);
  if (f) onward(m0, ran[0], f[2], day, kept);
}
/** 근력을 기록에. 적었거나 적을 것이 없으면 참, 못 적었으면 거짓. */
const strec = (u, sec, moves, sets, day = TODAY, was = "") => {
  return !(sec >= 60) || A.gyjn(u, was, sec, moves, sets) || !!X.addRun({ date: day, km: 0, sec: Math.round(sec), from: "timer", origin: "timer", kind: "strength", strength: { moves, sets }, ...(u ? { blockId: u } : {}) });
};
/** 휴대폰 화면에서 끝낸 근력도 기록에. */
const keep = () => {
  for (const o of QU.log) if (o.k === "str" && !o._b) {
    o._b = 1;
    const f = o.u && Plan.find(o.u), q = { s: o.s, c: o.c, rd: o.rd || (f && f[2].rd) || SRD(o.id), ...o.all };
    if (o.c && !strec(o.u, q.s, q.c, q.rd, TODAY, q.was)) toast(FULL);
  }
};

// ── 달리는 중 ──
const awake = async (on) => {
  try {
    if (on && SW.keep && !T.wake && document.visibilityState === "visible") {
      T.wake = await navigator.wakeLock?.request("screen");
      T.wake?.addEventListener("release", () => { T.wake = null; });
    } else if (!on) { await T.wake?.release(); T.wake = null; }
  } catch { /* 이 브라우저는 못 켜 둠 */ }
};
const talk = (t) => {
  try {
    if (Snd.cur || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "ko-KR";
    speechSynthesis.speak(u);
  } catch { /* 소리 없음 */ }
};
const GPS = { ok: "", wait: "GPS 찾는 중", weak: "GPS 약함", denied: "위치 꺼짐", none: "GPS 없음" };
const blind = () => Run.ind || !T.trk || T.trk.state === "denied" || T.trk.state === "none";
const goal = () => (!blind() && ((Run.o.g && Run.o.g[1]) || NM7.far(Run.o.x || (Run.o.u && Plan.find(Run.o.u)?.[2]), Run.o.m) || LIB.find((x) => x.n === Run.o.n)?.km)) || 0; // 거리를 못 재면 시간으로 끝난다
/** 마무리 조깅이 있는 훈련은 마무리 조깅에 들어선 뒤에만 온 거리로 끝난다. 그때 이미 넘었으면 적힌 시간만큼만(휴대폰 n90.js의 gkm과 같은 셈) */
const ends = () => {
  const g = goal(), z = Run.sg.at(-1);
  if (!g || !NM7.cool(Run.sg)) return g;
  if (Run.e < (sum(Run.sg, (s) => s.m) - z.m) * 60) return 0;
  if (T.c0?.o !== Run.o) T.c0 = { o: Run.o, km: Run.km };
  return T.c0.km < g ? g : 0;
};
/** 거리로 끝나는 달리기: 남은 거리에 맞춰 길이를 다시 잡는다. */
const fit = (G) => {
  if (!G || Run.km < 0.1) return;
  const last = Run.sg.at(-1), before = (sum(Run.sg, (s) => s.m) - last.m) * 60;
  Run.T = Math.max(Run.e + 1, (Run.e * G) / Run.km, before + 6);
  last.m = (Run.T - before) / 60;
};
const draft = (o) => { if (o) S.rdr = o; else delete S.rdr; save(); };

function tick() {
  if (!$("#lv")) { clearInterval(Run.iv); return; }
  const t = Date.now(), d = Math.max(0, (t - T.last) / 1000), k = T.trk;
  T.last = t;
  if (Run.cd > 0) {
    if (Run.p) return;
    T.cd += d;
    if (T.cd >= 1) { T.cd = 0; Run.cd--; if (!Run.cd) Run.speak(); live(); }
    return;
  }
  if (Run.p) return;
  if (T.still) {
    if (!k.moving) return;
    T.still = 0;
    k.resume();
    live();
  }
  Run.e += d;
  Run.lt += d;
  if (k && !Run.ind) {
    Run.km = T.km0 + k.km;
    if (SW.auto && Run.e > 20 && k.still() >= 12) {
      T.still = 1;
      Run.e = Math.max(1, Run.e - 10);
      k.pause();
      return live();
    }
    const n = Math.floor(Run.km);
    if (n > T.said) {
      T.said = n;
      if (SW.buz) navigator.vibrate?.(300);
      const p = Math.round(Run.e / Run.km);
      talk(`${n}킬로미터. 1킬로미터에 ${Math.floor(p / 60)}분 ${p % 60}초`);
    }
  }
  const G = ends();
  if (G) fit(G);
  if (G ? Run.km >= G : Run.e >= Run.T && !Run.o.free) return A.rend();
  const s = Math.floor(Run.e);
  if (s === T.sec) return;
  T.sec = s;
  if (s >= T.dr) { T.dr = s + 10; draft({ d: TODAY, o: { n: Run.o.n, m: Run.o.m, u: Run.o.u, g: Run.o.g }, e: Math.round(Run.e), km: Run.km, sp: Run._sp || [], ind: Run.ind ? 1 : 0, at: T.t0 }); }
  if (Run.hold || PD) return;
  if (!Snd.cur && Run.lt > (tv() === 2 ? 9 : 60)) Run.speak();
  else live();
}
function startLive() {
  clearInterval(Run.iv);
  if (T.o !== Run.o) {
    T.o = Run.o;
    T.trk?.stop();
    T.trk = null;
    Object.assign(T, { t0: Date.now(), cd: 0, still: 0, said: 0, km0: 0, sec: -1, off: 0, dr: 60 });
    if (BX.back) {
      Object.assign(Run, { e: BX.back.e, km: BX.back.km, _so: Run.o, _sp: BX.back.sp || [] });
      Object.assign(T, { km0: BX.back.km, said: Math.floor(BX.back.km), t0: BX.back.at });
      BX.back = null;
    }
    if (!Run.ind && X.gpsOn) {
      T.trk = X.gps(() => {
        if (T.trk?.state === "denied" && !T.off) { T.off = 1; toast("위치가 꺼져 있어서 시간만 재요"); }
      });
      T.trk.start();
    }
  }
  T.last = Date.now();
  Run.speak = () => {
    Run.line = lineAt();
    Run.li++;
    Run.lt = 0;
    if (tv() > 0 || Run.li === 1) Snd.play(vsay(Run.line)[0], () => live());
    live();
  };
  awake(1);
  live();
  Run.iv = setInterval(tick, 250);
}
// 휴대폰은 새 달리는 화면(ui/js/n90.js)이 시간, 구간, 목소리를 맡는다. 여기서는 재는 것만 잇는다.
/** 새 달리는 화면을 열 때: 그 달리기의 위치 재기를 켠다(이어 하기면 달린 거리부터). */
const track = (f) => (...q) => {
  f(...q);
  awake(1);
  if (T.o === Run.o) return;
  T.o = Run.o;
  T.trk?.stop();
  T.trk = null;
  Object.assign(T, { t0: Date.now() - (Run.e || 0) * 1000, km0: Run.km || 0, still: 0 });
  if (Run.ind) return;
  if (!X.gpsOn) { Run.nl = 1; return; }
  T.trk = X.gps(() => {});
  T.trk.start();
};
/** 한 번 셀 때마다: 잰 거리와, 위치가 없음(nl) · 신호 끊김(gl)을 화면에 알린다. */
const KM = () => {
  const k = T.trk;
  if (Run.ind || !k || T.o !== Run.o) return;
  const off = k.state === "denied" || k.state === "none";
  Run.nl = off ? 1 : 0;
  Run.gl = !off && k.state !== "ok" && k.state !== "weak" ? 1 : 0;
  Run.km = Math.max(Run.km, T.km0 + k.km);
};
const liveView = (f) => () => {
  f();
  const two = $("#lv .lv2");
  if (two && two.children.length < 2) two.style.gridTemplateColumns = "1fr";
  const e = $("#lv .lv2 .n") || $$("#lv .row.p b .n")[1], p = T.trk && !T.still ? T.trk.pace() : 0;
  if (e) e.textContent = p ? mmss(Math.min(5999, p)) : "-";
  const g = $("#lv .row .nw");
  if (!Run.cd && g && T.trk) {
    const t = T.still ? "멈춰 있어요" : GPS[T.trk.state];
    if (t) { g.textContent = t; g.parentElement.style.color = "var(--act)"; }
  }
  if (blind() && !Run.cd) { const v = $("#lv .lvn"); if (v) v.innerHTML = ""; }
};
const pathMap = () => {
  const P = T.trk?.path || [];
  return P.length > 1 ? `<div style="position:absolute;inset:14px">${rline(P, "var(--act)", 6)}</div>` : `<div style="position:absolute;inset:0;display:grid;place-items:center"><b class="mut">길이 여기에 그려져요</b></div>`;
};

// ── 끝 ──
const ended = (f) => () => {
  T.trk?.stop();
  awake(0);
  const o = { n: Run.o?.n, m: Run.o?.m, u: Run.o?.u, g: Run.o?.g }, run = { date: TODAY, km: Run.km, sec: Run.e, path: T.km0 ? [] : [...(T.trk?.path || [])], splits: (Run._sp || []).slice(), startAt: T.t0, elapsedSec: (Date.now() - T.t0) / 1000, indoor: !!Run.ind };
  Run.path = run.path;
  Run.rid = null;
  const u0 = Run.lu;
  Run.lu = null;
  f();
  if (run.sec >= 60) {
    const r = X.saveRun({ ...run, blockId: Run.lu || undefined });
    Run.rid = r?.id || null;
    // 못 적었으면 끝내지 못한 달리기로 남긴다. 다음에 열 때 「여기까지 저장」을 다시 고를 수 있다.
    draft(r ? null : { d: run.date, o: { ...o, u: Run.lu || o.u }, e: Math.round(run.sec), km: run.km, sp: run.splits, ind: run.indoor ? 1 : 0, at: run.startAt });
    if (!r) toast(FULL);
    else if (cur().n === "rdone") re();
  } else { draft(null); Run.lu = u0; }
};
const stat = (L) => `<div class="row" style="margin-top:20px">${L.map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><div class="n" style="font-size:34px">${v}</div></div>`).join("")}</div>`;
const rdoneView = () => {
  const P = Run.path || [], c = COURSES[Run.o && Run.o.crs], ph = c && c.ph, short = Run.e < 60, no = Run.km < 0.02, dark = P.length > 1 || ph;
  return `<div style="position:relative;height:${no ? "40%" : "52%"};margin-top:calc(-1*var(--tp));overflow:hidden;background:${dark ? "#141c2b" : "var(--sf)"}"><button class="ib" aria-label="뒤로" style="position:absolute;left:6px;top:calc(var(--tp) - 4px);z-index:3;color:${dark ? "#fff" : "var(--ink)"}" ${a("back")}>${ic("back", 24)}</button>${dark ? `${ph ? `<img src="${ph}" alt="" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.05),rgba(8,12,20,.66))"></div>` : ""}${P.length > 1 ? `<div class="rdl">${rline(P, "#fff")}</div>` : ""}` : `<div style="position:absolute;inset:40px 0 ${no ? 10 : 90}px">${m3("run", "", { live: 1 })}</div>`}${no ? "" : `<div style="position:absolute;left:24px;bottom:20px;color:${dark ? "#fff" : "var(--ink)"}"><span class="n" style="font-size:96px">${Run.km.toFixed(2)}</span><b class="s20"> km</b></div>`}</div><div class="p">${stat([["시간", mmss(Math.floor(Run.e))], ...(no ? [] : [["1km", mmss(Run.e / Run.km)]])])}${short ? '<p class="b mut" style="margin-top:14px">1분이 안 돼서 기록에는 안 남아요</p>' : `${no && Run.rid ? `<label class="row" style="margin-top:18px;background:var(--sf);border-radius:16px;padding:0 16px"><b class="f1">달린 거리</b><input id="rkm" inputmode="decimal" maxlength="5" placeholder="0.0" aria-label="달린 거리 km" style="height:56px;width:90px;text-align:right;font-weight:800;font-size:22px"><b>km</b></label>` : ""}${qask()}${feels()}`}</div><div class="fix">${short ? `<button class="btn" ${a("back")}>닫기</button>` : `${!no && BX.feedOk ? `<button class="btn gh" ${a("torec")}>피드에 올리기</button>` : ""}<button class="btn" ${a("rsv")}>저장</button>`}</div>`;
};
/** 러닝머신에 나온 거리 적기. */
const treadmill = () => {
  const e = $("#rkm"), v = e && parseFloat(e.value.replace(",", "."));
  if (!e || !Run.rid) return;
  if (v > 0 && v <= 100) B.log.patch(Run.rid, { km: Math.round(v * 100) / 100 });
};
/** 끊긴 달리기(창이 닫힘). */
const unfinished = () => {
  const r = S.rdr;
  if (!r || !r.o || !(r.e >= 60)) return r && draft(null);
  if (KIND !== "phone") return;
  // 새 화면이 스스로 적어 둔 것(robom:ui:run:v1)이 있으면 그쪽이 묻는다.
  sheet(`<div class="p" style="text-align:center"><h2 class="h2">끝내지 못한 달리기</h2><div class="n" style="font-size:64px">${mmss(r.e)}</div>${r.km > 0.02 ? `<div class="b mut">${(+r.km).toFixed(2)}km</div>` : ""}<button class="btn go" style="margin-top:18px" ${a("bres", 1)}>이어서</button><button class="btn gh" style="margin-top:10px" ${a("bres", 0)}>여기까지 저장</button></div>`);
  A.bres = (y) => {
    closeSheet();
    if (+y && r.d === TODAY) {
      draft(null);
      Run.ind = r.ind;
      BX.back = r;
      return go(() => _bg(r.o), r.o);
    }
    const m = Math.max(1, Math.round(r.e / 60)), f = r.o.u && Plan.find(r.o.u);
    // 계획의 그 자리에: 아직 안 했거나, 했는데 기록만 못 남긴 것.
    const mine = f && f[0] === r.d && (!f[2].done || !B.log.read().some((q) => q.blockId === f[2].u));
    const z = mine ? f[2] : Plan.mk("run", r.o.n, m);
    // 기록부터 적고, 적힌 뒤에만 남겨 둔 것을 지운다. 못 적었으면 그대로 두어 다시 저장할 수 있게 한다.
    if (!X.saveRun({ date: r.d, km: Math.min(300, r.km || 0), sec: Math.min(86400, r.e), splits: r.sp, startAt: r.at, blockId: z.u, indoor: true })) return toast(FULL, null, ["다시 저장", () => A.bres(0)]);
    draft(null);
    // 기록을 적으면 계획을 다시 읽으므로 새로 찾는다.
    const q = mine && Plan.find(z.u), did = q ? q[2] : z;
    did.done = 1;
    if (mine) did.did = m;
    if (!q) (Plan.d[r.d] = Plan.d[r.d] || []).push(did);
    const ok = Plan.save() !== false;
    re();
    if (ok) toast("저장했어요");
  };
};

// ── 기록 ──
const ymd = (x) => x[5].dt, ym = (k) => k.slice(0, 7);
const months = (n) => { const o = []; for (let i = n - 1; i >= 0; i--) o.push(iso(new Date(T0.getFullYear(), T0.getMonth() - i, 1)).slice(0, 7)); return o; };
const kmIn = (m) => sum(RC, (x) => (ym(ymd(x)) === m ? x[2] : 0));
const none = (t, b = "") => `<div style="text-align:center;padding:44px 0"><p class="b mut">${t}</p>${b}</div>`;
const recView = () => {
  const M = months(6), V = M.map(kmIn), mx = Math.max(1, ...V), now = RC.filter((x) => ym(ymd(x)) === M[5]), BR = bestRec();
  const tile = (x) => {
    const c = rcc(x);
    return `<button ${a("go", "recd", JSON.stringify({ i: RC.indexOf(x) }))} aria-label="${rcd(x)} ${x[1]}"><b class="s13 mut">${rcd(x)} ${WD[recDay(x).getDay()]}</b><span class="rl">${c ? rline(rcp(x), "var(--ac)", 4) : `<span style="display:grid;place-items:center;height:100%;color:var(--ac)">${ic2("shoe", 46)}</span>`}</span>${x[2] ? `<span class="nw"><span class="n" style="font-size:26px">${x[2]}</span><b class="s13"> km</b></span>` : `<span class="nw"><span class="n" style="font-size:26px">${x[3]}</span></span>`}<b class="s13 el mut" style="display:block">${x[1]}</b></button>`;
  };
  if (!RC.length) return `${top_("기록")}${none("아직 달린 기록이 없어요")}`;
  return `${top_("기록")}<div class="p"><b class="mut">이번 달</b><div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:104px">${V[5].toFixed(V[5] && V[5] < 10 ? 1 : 0)}</span><b class="s20" style="padding-bottom:12px">km</b></div><p class="b mut">${now.length}번, ${hh(sum(now, secOf))}</p>
<div class="row" style="align-items:flex-end;gap:8px;height:120px;margin-top:22px" role="img" aria-label="달마다 달린 거리">${V.map((v, i) => `<span class="f1" style="display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center"><b class="n" style="font-size:18px">${v.toFixed(0)}</b><i style="display:block;border-radius:6px;height:${Math.max(2, (v / mx) * 74).toFixed(0)}px;background:${i === 5 ? "var(--act)" : "var(--x)"}"></i><small class="b mut">${+M[i].slice(5)}월</small></span>`).join("")}</div>
${BR.length ? `<div class="sec"><h2>최고 기록</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px">${BR.map(([n, v]) => `<div style="background:var(--sf);border-radius:min(16px,var(--r));padding:12px"><b class="s14 mut">${n}</b><div class="n" style="font-size:26px">${v}</div></div>`).join("")}</div></div>` : ""}<div class="sec"><h2>달린 길</h2></div></div><div class="rcg">${RC.slice(0, BX.rmax || 60).map(tile).join("")}</div>${RC.length > (BX.rmax || 60) ? `<div class="p" style="margin-top:14px"><button class="btn gh" ${a("bmr")}>더 보기</button></div>` : ""}<div style="height:30px"></div>`;
};
const recdView = (f) => ({ i }) => {
  const x = RC[i];
  if (!x) return `${top_("기록")}${none("없는 기록이에요")}`;
  const r = x[5].r, it = r.blockId && Plan.find(r.blockId), far = !r.line && !r.splits?.length && r.from === "timer" && RB.saveState !== "local";
  let h = f({ i }).replace(/<div class="f1"><span class="s14 mut b">칼로리<\/span>[\s\S]*?<\/div><\/div>/, it && it[2].m ? `<div class="f1"><span class="s14 mut b">계획</span><div class="n" style="font-size:32px">${mmss(it[2].m * 60)}</div></div>` : "");
  h = h.replace(/<div class="fix">[\s\S]*$/, `<div class="fix"><button class="btn gh" ${a("brm", r.id)}>지우기</button>${BX.feedOk && x[2] ? `<button class="btn" ${a("torec")}>피드에 올리기</button>` : ""}</div>`);
  // 달린 길은 모양만 그린다. 바깥 지도에 내 길의 자리를 보내지 않는다.
  if (r.line?.length > 1) h = h.replace(/(<div style="position:relative;height:270px[^>]*>)[\s\S]*?(<\/div>)?<div class="p"><h1/, `$1<div style="position:absolute;inset:26px 0">${rline(r.line, "var(--act)", 6)}</div></div><div class="p"><h1`);
  if (!x[2]) h = h.replace(/<div class="row" style="align-items:flex-end;gap:8px"><span class="n" style="font-size:92px">0<\/span><b[^>]*>km<\/b><\/div>/, "").replace(/<div class="f1"><span class="s14 mut b">1km 평균<\/span>[\s\S]*?<\/div><\/div>/, "");
  return far ? h.replace('<div style="height:100px">', '<p class="p b mut" style="margin-top:18px">길과 구간 페이스는 휴대폰에서 보기</p><div style="height:100px">') : h;
};
const csv = () => {
  const q = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v), L = [["날짜", "이름", "거리(km)", "시간(초)"], ...RC.map((x) => [ymd(x), x[1], x[2], secOf(x)])];
  if (!RC.length) return toast("아직 기록이 없어요");
  const file = new Blob(["\ufeff" + L.map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  if (REAL.save) return void REAL.save(file, "robom-record.csv").then(() => toast("저장했어요"), (e) => toast(e?.message === "no-save" ? "앱에서는 아직 저장할 수 없어요" : "저장하지 못했어요"));
  const u = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: u, download: "robom-record.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
};

// ── 나 ──
const member = () => BX.who.status === "member";
/** 새 「나」 화면에 로그인 줄을 앞에 두고, 앱이 아니면 못 하는 것(시계)과 로그인 전의 로그아웃을 뺀다. */
const meNew = (f) => (...q) => {
  let h = f(...q);
  if (logRow()) h = h.replace(/<div class="p s6">/, (s) => `<div class="p sgp">${logRow()}</div>${s}`);
  if (!BX.app) h = h.replace(/<button data-a="go\|conn">[\s\S]*?<\/button>/, "");
  h = h.replace(/<button (data-a=(?:"go\|set9\|[^"]*bell[^"]*"|'go\|set9\|[^']*bell[^']*'))>[\s\S]*?<\/button>/, (t) => (BX.app ? t.replace(/data-a=("[^"]*"|'[^']*')/, 'data-a="bnoti"').replace(/<small>[^<]*<\/small>/, `<small>${bell()}</small>`) : ""));
  if (!BX.who.id) h = h.replace(/<button data-a="pv\|로그아웃">[\s\S]*?<\/button>/, "");
  return h.replace(/data-a="st\|ask"/, 'data-a="pv|물어보기"');
};
/** 알림이 켜져 있는지는 앱이 알려 준다. 옛 앱은 안 알려 주므로 비워 둔다. */
const bell = () => (BX.app?.perm ? (BX.app.perm.notif ? "켬" : "꺼짐") : "");
/** 새 기록 화면 그대로: 피드가 닫혀 있으면 [피드에 게시]를 빼고, 기록 하나에는 [지우기]를 둔다. */
const noFeed = (f) => (...q) => { const h = f(...q); return BX.feedOk ? h : h.replace(/<button(?=[^>]*data-a="torec)[^>]*>[\s\S]*?<\/button>/g, ""); };
const recdNew = (f) => (p) => { const x = RC[p.i], h = f(p); return x?.[5]?.r ? h.replace(/(<div class="fix[^"]*">)/, (m) => `${m}<button class="btn gh" ${a("brm", x[5].r.id)}>지우기</button>`) : h; };
const logRow = () => (BX.who.status === "guest" ? li2("lock", "로그인", "", a("blog")) : BX.who.status === "signup" ? li2("lock", "가입 이어 하기", "", a("blog")) : B.auth.needsLogin() ? li2("lock", "다시 로그인", "", a("blog")) : "");
const row = (n, act) => `<button class="li" style="min-height:50px;padding:4px 0" ${act}><b class="f1">${n}</b><span class="mut">${ic("right", 18)}</span></button>`;
const privView = () => ["도움말과 약관", [["도움말", "물어보기", "내 기록 내려받기"], ["이용약관", "개인정보 처리방침", "위치기반서비스 약관", "오픈소스 라이선스"], BX.who.id ? ["로그아웃", "탈퇴하기"] : []].filter((L) => L.length).map((L) => `<div class="sgp">${L.map((n) => row(n, a("pv", n))).join("")}</div>`).join("")];
const ask = (t, p, L) => dlg(`<b class="s20">${t}</b>${p ? `<p class="mut" style="margin-top:6px">${p}</p>` : ""}<div class="row" style="margin-top:20px">${L.map(([n, act], i) => `<button class="btn ${i ? "" : "gh"}" ${act}>${n}</button>`).join("")}</div>`);
const logout = async (force) => {
  closeSheet();
  if (!force) {
    const n = await B.auth.flush().catch(() => 1);
    if (n > 0) return ask(`보내지 못한 것 ${n}개`, "지금 로그아웃하면 이 기기에서 지워져요", [["그대로 있기", a("close")], ["로그아웃", a("pv2", "로그아웃", 1)]]);
  }
  BX.shut();
  if (BX.app) BX.post({ t: "logout" });
  await B.auth.out();
  history.replaceState(null, "", "/m/");
  BX.fresh();
};
const pic = () => {
  const i = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
  i.onchange = async () => {
    const u = i.files[0] && (await X.pickPhoto(i.files[0]));
    if (!u) return i.files[0] && toast("이 사진은 못 써요. 다른 사진을 골라 주세요");
    REAL.pic = u;
    const n = $("#mn")?.value;
    re();
    A.prof();
    if (n != null && $("#mn")) $("#mn").value = n;
  };
  i.click();
};
const rename = async (n) => {
  if (n === ME.n || !n) return true;
  if (!member()) {
    S.nm = BX.safe(n).slice(0, 10);
    ME.n = S.nm || "나";
    save();
    return true;
  }
  const live = await (await B.live()).openLive({ id: BX.who.id, nickname: BX.who.nickname, region: BX.who.region });
  if (!live) { toast("지금은 바꿀 수 없어요"); return false; }
  const c = await live.nickname.check(n);
  if (!c.ok) { toast(BX.safe(c.text)); return false; }
  const r = await live.nickname.change(n);
  if (!r.ok) { toast(BX.safe(r.text)); return false; }
  BX.who.nickname = r.data;
  ME.n = BX.safe(r.data);
  return true;
};

export function start(b, x) {
  B = b;
  X = x;
  if (!X.gpsOn) window.NOTRK9 = 1;
  bestRec = () => X.bests().map((r) => [{ "1K": "1km", "5K": "5km", "10K": "10km", 풀: "풀코스" }[r.label] || r.label, mmss(r.sec)]);
  rlog = () => {};
  // 달리기
  const phone = KIND === "phone";
  if (phone) {
    REAL.km = KM;
    REAL.jog = jogFar;
    REAL.pn = () => (T.trk && T.o === Run.o ? T.trk.pace() : 0);
    Mn.live = track(Mn.live);
  } else {
    Mn.live = startLive;
    live = liveView(live);
    liveMap = pathMap;
  }
  A.rend = ended(A.rend);
  A.rpause = ((f) => () => { T.trk?.pause(); T.still = 0; f(); })(A.rpause);
  A.rres = ((f) => () => { T.trk?.resume(); T.last = Date.now(); f(); })(A.rres);
  R.rdone = phone ? noFeed(R.rdone) : rdoneView;
  A.rsv = ((f) => () => { treadmill(); f(); })(A.rsv);
  for (const k of ["qnext", "qdone"]) R[k] = ((f) => (p) => f(p).replace(/(>)0\.00km, /g, "$1"))(R[k]);
  pfeel = ((f) => (v) => {
    f(v);
    const u = QU.log.at(-1)?.u, r = u && B.log.read().find((q) => q.blockId === u);
    if (r) X.feel(r.id, v);
    Plan.save();
  })(pfeel);
  paint = ((f) => (x) => { keep(); f(x); })(paint);
  REAL.hand = hand;
  document.addEventListener("visibilitychange", () => { if ($("#lv")) awake(1); });
  // 기록. 첫 기록 전에는 곧 받을 배지 셋(564)
  const first_ = () => { const Z = ML5.calc(); return e0("첫 기록", "러닝 시작", a("hub")).replace('class="e0"', 'class="e0 e3"').replace("</h2>", () => `</h2><div class="b564">${ML5.LS("d", Z).slice(0, 3).map((id) => `<button ${a("go", "bdg1", JSON.stringify({ id }))}>${ML5.pic(id)}<b>${ML5.nm(id)}</b><small>${ML5.left(id, Z)[1]}</small></button>`).join("")}</div>`); };
  R.rec = phone ? ((f) => (p) => (RC.length || RGY.length ? f(p) : `${top_("기록")}${first_()}`))(BX.raw.rec) : recView;
  R.recd = phone ? recdNew(noFeed(BX.raw.recd)) : recdView(BX.raw.recd);
  A.bmr = () => { BX.rmax = (BX.rmax || 60) + 60; re(); };
  A.brm = (id) => { A.brm2 = () => { closeSheet(); RB.undone(id); BX.post({ t: "run-drop", id }); back(); toast("지웠어요"); }; ask("이 기록을 지울까요?", "", [["아니요", a("close")], ["지우기", a("brm2")]]); };
  A.grx = (id) => { A.gry = () => { closeSheet(); RB.undone(id); re(); toast("지웠어요"); }; ask("이 기록을 지울까요?", "", [["아니요", a("close")], ["지우기", a("gry")]]); };
  // 나
  R.me = meNew(BX.raw.me);
  R.set9 = ((f) => (p) => (BX.who.id ? f(p) : f(p).replace(/<button class="bye9"[^>]*>[^<]*<\/button>/, "")))(R.set9);
  R.conn = () => `${top_("기기 연결")}<div class="p"><div class="li" style="min-height:78px"><span style="width:48px;height:48px;border-radius:16px;background:#2b2f38;color:#fff;display:grid;place-items:center;flex:none">${ic("heart", 26)}</span><span class="f1"><b>헬스 커넥트</b><br><span class="s14 mut">시계 기록</span></span><button class="btn sm gh" ${a("bhc", "connect")}>연결</button><button class="btn sm" ${a("bhc", "import")}>가져오기</button></div></div>`;
  A.bhc = async (k) => { const r = await X.health(k); toast(BX.safe(r.text).replace(/\s*·\s*/g, ", ")); };
  A.bnoti = () => {
    if (BX.app?.perm?.notif) return toast("휴대폰 설정에서 끌 수 있어요");
    BX.askn = 1; // 답은 앱이 다시 보내는 init 에 실려 온다(real-b.js)
    BX.post({ t: "notif" });
  };
  A.blog = () => { closeSheet(); BX.goLogin(); };
  A.st = BX.raw["st@"];
  A.prof = () => {
    BX.raw["prof@"]();
    for (const e of $$('.sh [data-a^="swt|"]')) e.closest(".li").remove();
    const i = $("#mn");
    if (ME.n === "나" && i) { i.value = ""; i.placeholder = "이름"; }
    const p = $('.sh .p [style*="place-items:center"]');
    if (p) p.insertAdjacentHTML("beforeend", `<button class="btn sm gh" style="margin-top:10px" ${a("bpic")}>사진 변경</button>`);
  };
  A.bpic = pic;
  const named = () => rename($("#mn").value.trim()).catch((e) => { toast(BX.net(e)); return false; });
  // 훈련 계획이 있는 사람의 프로필 수정: 이름만 바꾼다
  A.psn9 = async () => {
    if (!(await named())) return;
    closeSheet();
    re();
    toast("저장했어요");
  };
  A.psv = async () => {
    const st = RNG[PR.dist][3];
    if (!(await named())) return;
    if (PF.now) {
      PR.now = PF.now;
      PR.goal = Math.max(RNG[PR.dist][0], Math.min(PF.goal, PF.now - st));
    }
    const ok = Plan.save() !== false;
    closeSheet();
    re();
    if (ok) toast("저장했어요");
  };
  ST.rset = ((f) => () => { const [t, h] = f(); return [t, h.replace(/<div class="li"[^>]*><span class="f1"><b>정모에서 내 자리 보이기[\s\S]*$/, "")]; })(ST.rset);
  ST.priv = privView;
  delete ST.ask;
  delete ST.noti;
  A.pv = (n) => {
    const to = { 도움말: "/help/", 물어보기: "/help/#ask", 탈퇴하기: "/account/delete/", "회원 탈퇴": "/account/delete/" }[n];
    if (to) return void (location.href = to);
    if (n === "내 기록 내려받기" || n === "기록 다운로드") return csv();
    if (n === "로그아웃") return ask("로그아웃할까요?", RB.saveState === "local" ? "이 기기에 있는 계획과 기록이 지워져요. 남기려면 먼저 내려받으세요" : "이 기기에서는 지워지고, 다시 로그인하면 돌아와요", [["아니요", a("close")], ["로그아웃", a("pv2", n)]]);
    PAGE(n);
  };
  A.pv2 = (n, force) => logout(force);
  R.coach = ((f) => (p) => f(p).replace(/<div class="p sec"><h2>주제<\/h2>[\s\S]*?<\/div><\/div>/, ""))(R.coach);
  REAL.wide(() => { WIDE.WM.me = BX.wide.me; }); // 받는 동안의 임시 화면을 진짜로 바꾼다
  const told = () => { if (BX.who.id && B.auth.needsLogin()) toast("로그인이 풀렸어요. 바꾼 것은 이 기기에 있어요", null, ["다시 로그인", BX.goLogin]); };
  BX.onWho.push(told);
  told();
  unfinished();
}
