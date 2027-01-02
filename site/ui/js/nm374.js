/* 훈련 숫자 그대로(말씀 374). 적힌 km(kx)가 곧 저장되는 숫자다. 한 번이라도 손으로 고친 주(dx)는 계획 엔진이 다시 짜지 않는다.
   날마다의 거리를 여기서만 바꾼다: 누른 날만 바뀌고, 한 주와 한 달은 보이는 날의 합이다. 다른 기기로도 숫자 그대로 넘어간다 */
(() => {
  const D = (k, n) => iso(dadd(pd(k), n)), sun = (k) => D(k, -pd(k).getDay()), week = (k) => { const a = sun(k); return [0, 1, 2, 3, 4, 5, 6].map((i) => D(a, i)); };
  const pr_ = () => T9.on9() || T9.st9().L.find((x) => x.df && x.st === "on"), nv = () => { const p = pr_(); return !!(p && p.p && p.p.nv); };
  const FAST = "tfhr", MAX = 300, NAME = [["l", /롱런|LSD/i], ["t", /템포/], ["f", /인터벌/], ["h", /힐|언덕/], ["r", /레이스/], ["w", /걷/]];
  const kind = (x) => x.lg ? "l" : x.g && "eltfhrw".includes(x.g) ? x.g : Object.keys(P9.LID).find((g) => "eltfhrw".includes(g) && P9.LID[g] === x.id) || (NAME.find((q) => q[1].test(x.n || "")) || ["e"])[0], fast = (x) => FAST.includes(kind(x));
  const box = () => S.nm7 = S.nm7 || {}, L_ = (k) => Plan.d[k] || [];
  const race = (k) => PG5.rcs().some((r) => r.d === k) || L_(k).some((x) => x.race);
  const open = (x) => x.k === "run" && !x.done && !x.race && !x.sk && x.jm == null;
  const ph = () => !WB5() && !document.querySelector("#app.wide,body.pcx"); // 진짜 휴대폰 화면. PC가 휴대폰 셈을 빌려 쓸 때는 아니다
  /** 그날의 훈련. 휴대폰은 하루에 둘을 둘 수 있다: 계획의 것이 먼저 */
  const first = (R) => R.length > 1 ? ph() && R.find((y) => y.src === "p9" && !y.ev) || R.find((y) => !y.ev) || R[0] : R[0];
  const main = (k) => first(L_(k).filter(open)), val = (x, k) => !x ? 0 : nv() ? x.m : (x.kx && x.kq === x.m ? x.kx : 0) || Math.max(1, Math.round(PG5.kv(x))); // 날이 지나도, PC와 휴대폰에서도 같은 km(말씀 491)
  const on = (k) => { const a = sun(k); return !!(S.nm7 && S.nm7[a]) || week(k).some((q) => L_(q).some((x) => x.dx)); };
  // 보이는 날의 합(말씀 374, 491)에는 그날 실제로 뛴 것도 들어간다(564): 뛴 날은 뛴 거리, 남은 날은 계획
  const seen = (k) => { const L = L_(k).filter((x) => !x.sk); return window.RX8 && k <= TODAY ? RX8(k, L) : L; };
  const kmDay = (L, k) => L.filter((x) => x.k === "run" && !x.sk && (!x.race || x.rk)).reduce((t, x) => t + (nv() ? x.done ? x.did || x.m : x.m : x.rk ? x.dk : x.done ? PG5.r1(PG5.kv(x)) : val(x, k)), 0) + (nv() ? 0 : Math.round(PG5.rkm(k) || 0));
  const sumDay = (k) => kmDay(seen(k), k);
  /** 계획의 합보다 얼마나 더 뛰었나. 계획 엔진에 숫자를 넘길 때는 이만큼 뺀다 */
  const more = (K) => K.reduce((t, k) => t + (k <= TODAY ? sumDay(k) - kmDay(L_(k), k) : 0), 0);
  /** 그 날들에 실제로 뛴 합 */
  const ran = (K) => +(K.reduce((t, k) => t + (k > TODAY ? 0 : seen(k).filter((x) => x.k === "run" && x.done).reduce((q, x) => q + (nv() ? x.did || x.m : x.rk ? x.dk : PG5.r1(PG5.kv(x))), 0)), 0)).toFixed(1);
  const went = (k) => k <= TODAY && seen(k).some((x) => x.rx);
  const sum = (K) => PG5.r1(K.reduce((t, k) => t + sumDay(k), 0));
  /** 그 날들에 안 뛴 러닝이나 대회가 남았나 */
  const left = (K) => K.some((k) => seen(k).some((x) => x.k === "run" && !x.done && !x.race) || PG5.rkm(k) > 0);
  /* 분과 횟수: 설명(「10분 3회, 약 1시간 30분」)에만 쓴다. 거리는 kx가 정한다 */
  const prm = () => { const p = pr_(); return p && p.p && p.p.dist ? p.p : { dist: 10, goal: 3600, now: 3600 }; };
  const fit = (x) => {
    if (nv() || !x.kx) return x;
    if (x.i && typeof x.i === "object") { // 짜임이 정해진 훈련(800m 반복, 회복런)은 짜임을 그대로 두고 시간만
      let m = x.m, b = m, bd = 1e9;
      for (let n = 0; n < 14; n++) { const q = PG5.kv({ ...x, m, kx: 0 }), d = Math.abs(q - x.kx); if (!(q > 0)) break; if (d < bd) { bd = d; b = m; } if (!d) break; const z = Math.max(5, Math.min(9999, Math.round(m * Math.max(0.4, Math.min(2.5, x.kx / q))))); m = z === m ? m + (q < x.kx ? 1 : -1) : z; }
      x.m = x.kq = b; return x;
    }
    const g = kind(x), v = x.kx, p = prm(), lk = x.lk || { 1: "r", 2: "b", 3: "s" }[(x.i || 0) & 15], li = (m) => { const q = Math.round(lk === "b" ? m * 0.4 : Math.min(m * (p.dist >= 21 ? 0.45 : 0.3), 60)); return q < 9 ? void 0 : q << 4 | { r: 1, b: 2, s: 3 }[lk]; }, mk = (m) => FAST.includes(g) && window.HDM5 ? HDM5(p, g, m) : { g, m, i: g === "l" && lk && lk !== "e" ? li(m) : void 0 }, km = (m) => { try { return g === "w" ? m / 9 : PG5.kmr(p, mk(m)); } catch (e) { return m / 7; } };
    let m = Math.max(10, Math.round(v * 7));
    let bm = m, bd = 1e9; // 가장 가까운 분을 고른다. 짧은 빠른 훈련도 페이스를 바꾸면 시간이 따라온다
    for (let n = 0; n < 10; n++) { const q = km(m), d = Math.abs(q - v); if (!(q > 0)) break; if (d < bd) { bd = d; bm = m; } if (d < 0.05) break; const z = Math.max(5, Math.min(9999, Math.round(m * Math.max(0.4, Math.min(2.5, v / q))))); m = z === m ? m + (q < v ? 1 : -1) : z; }
    m = bm;
    const z = mk(m); x.m = x.kq = z.m; if (z.i != null) x.i = z.i; else delete x.i;
    return x;
  };
  const set = (x, v) => { v = Math.max(1, Math.min(nv() ? 600 : MAX, Math.round(v))); if (nv()) x.m = Math.max(5, v); else { x.kx = v; fit(x); } x.dx = 1; };
  const make = (k, g, v) => { const p = pr_(), x = Plan.mk("run", P9.LID[g] || P9.LID.e, nv() ? v : 40, "p9"), y = nv() && Object.values(Plan.d).flat().find((z) => z.k === "run" && z.src === "p9" && z.p0); x.g = g; x.n = P9.NM[g] || x.n;
    if (y) ["g", "id", "n", "run", "p0", "i"].forEach((q) => { if (y[q] != null) x[q] = y[q]; }); else if (g === "l") x.lg = 1; if (p) x.pid = p.id; set(x, v); (Plan.d[k] = L_(k)).unshift(x); return x; };
  const drop = (k, f) => { const a = L_(k).length; Plan.d[k] = L_(k).filter((x) => !f(x)); return a !== L_(k).length; };
  /* 대회 날이나 쉬는 날이라 잠시 뺀 것(571). 대회를 지우거나 훈련을 재개하면 그대로 돌아온다. 굳지 않은 주는 계획이 알아서 한다 */
  const mine = (x) => open(x) && x.src === "p9", resting = (k) => { const p = pr_(); return !!(p && p.off && k >= p.off[0] && k < p.off[1]); };
  // 이미 빼 둔 날에 러닝이 또 생겼으면 덧붙이지 않고 바꿔 넣는다: 쌓였다가 재개할 때 둘셋으로 겹쳤다
  const aside = (k, f) => { const p = pr_(), L = L_(k).filter(f); if (!p || !L.length) return false; const run = (x) => x.k === "run"; (p.rst = p.rst || {})[k] = [...(p.rst[k] || []).filter((x) => !run(x) || !L.some(run)), ...L]; Plan.d[k] = L_(k).filter((x) => !f(x)); return true; };
  const sweep = () => {
    const p = pr_(); let r = false; if (!p) return r;
    for (const k in p.rst || {}) { if (k >= TODAY && (race(k) || resting(k))) continue; if (k >= TODAY) { const has = L_(k).some(open), B = p.rst[k].filter((x) => x.k !== "run" || !has); Plan.d[k] = [...B, ...L_(k)]; r = r || B.length > 0; } delete p.rst[k]; }
    for (const k in Plan.d) if (k >= TODAY && (resting(k) || ph() && race(k)) && on(k)) r = aside(k, ph() ? mine : (x) => !x.done && !x.race && x.jm == null) || r;
    return r;
  };
  /** 굳히지 않았다면 계획이 그 주에 짤 것 */
  const plain = (k) => {
    const p = pr_(), a = sun(k), K = week(k), b = box(), h = b[a], keep = K.map(L_);
    delete b[a]; K.forEach((q, i) => { Plan.d[q] = keep[i].filter((x) => x.done || x.race).map((x) => ({ ...x, dx: 0 })); });
    try { T9.fill9(p); return Object.fromEntries(K.map((q) => [q, L_(q).filter((x) => open(x) && !x.ev)])); } finally { K.forEach((q, i) => { Plan.d[q] = keep[i]; }); if (h) b[a] = h; }
  };
  /** 그 주를 지금 보이는 숫자로 굳힌다. 하루에 러닝은 하나(휴대폰은 더 넣은 것도 그대로), 대회 날의 다른 러닝은 뺀다 */
  const hold = (k) => {
    const a = sun(k), p = pr_(), b = box(), me = ph();
    for (const q in b) if (q < D(TODAY, -70)) delete b[q];
    if (me && !nv() && !on(k)) (S.dn7 = S.dn7 || {})[a] = 1; // 휴대폰에서 날마다 고친 주: 뛰는 날은 고른 그대로
    for (const q of week(k)) {
      const R = L_(q).filter(open);
      if (!R.length) continue;
      if (q >= TODAY && race(q)) { me ? aside(q, mine) : drop(q, open); continue; }
      const x = first(R);
      if (R.length > 1 && !me) drop(q, (y) => y !== x && R.includes(y));
      if (!me) delete x.ev;
      for (const y of me ? R : [x]) { const v = val(y, q); if (!nv()) { y.kx = Math.min(MAX, v); y.kq = y.m; } y.dx = 1; }
    }
    b[a] = 1;
    if (p) { if (p.tg) for (const j in p.tg) if (T9.ks7(p, +j)[0] === a) delete p.tg[j]; if (p.mk7) for (const q of week(k)) delete p.mk7[q.slice(0, 7)]; }
  };
  /** 다 바꾼 뒤 한 번 */
  const end = () => { for (const k in Plan.d) if (!Plan.d[k].length) delete Plan.d[k]; T9.redo(); return true; };
  const can = (k) => k >= TODAY && !race(k) && !L_(k).some((x) => x.k === "run" && (x.done || x.jm != null)), may = (k) => can(k) || ph() && k >= TODAY && !race(k) && !!main(k); // 휴대폰: 먼저 뛴 것이 있어도 남은 훈련은 고친다
  /* 나누기: total을 무게대로, 저마다 min 이상, 합은 정확히 */
  const share = (total, W, min) => {
    const n = W.length, s = W.reduce((a, b) => a + b, 0) || n, V = W.map((w) => Math.max(min, total * (W.some(Boolean) ? w : 1) / s)), F = V.map(Math.floor);
    let r = total - F.reduce((a, b) => a + b, 0);
    const O = V.map((v, i) => [v - F[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((q) => q[1]);
    for (let z = 0; r > 0; z++, r--) F[O[z % n]]++;
    for (let z = 0; r < 0 && z < 1e5; z++) { const i = F.indexOf(Math.max(...F)); if (F[i] <= min) break; F[i]--; r++; }
    return F;
  };
  // 한 주나 한 달을 여러 번 누르는 동안의 처음 모양. +를 누른 만큼 -를 누르면 처음 숫자로 돌아온다
  let SH = null;
  /** 여러 날의 합을 want로. 쉬운 날이 비율대로 나눠 갖고, 빠른 날은 쉬운 날이 바닥날 때만 준다 */
  const total = (K, want) => {
    const I = K.filter((k) => k >= TODAY && !race(k) && main(k)), rest = sum(K) - I.reduce((t, k) => t + val(main(k)), 0), T = Math.round(want) - rest, u = nv() ? 10 : 1;
    if (!I.length || T < I.length * u) return false;
    const X = I.map(main), now = X.map(val), sig = I.map((k, i) => k + kind(X[i])).join(), B = SH && SH.sig === sig && SH.last.join() === now.join() ? SH.base : now, E = X.map((x, i) => fast(x) ? -1 : i).filter((i) => i >= 0), F = X.map((x, i) => fast(x) ? i : -1).filter((i) => i >= 0), V = B.slice(), put = (J, t, m) => share(t, J.map((i) => B[i]), m).forEach((v, q) => { V[J[q]] = v; });
    const sf = F.reduce((t, i) => t + B[i], 0), low = E.length ? Math.min(2 * u, Math.floor(T / I.length)) : 0;
    if (!E.length) put(F, T, u);
    else if (T - sf >= E.length * low) { const b0 = E.reduce((t, i) => t + B[i], 0), more = T - sf - b0, w = E.map((i) => kind(X[i]) === "l" ? 1.5 : 1), sw = w.reduce((a, b) => a + b, 0); // 늘어난 만큼은 쉬운 날이 고르게(롱런은 1.5배), 줄 때는 비율대로
      if (more > 0) share(T - sf, E.map((i, q) => B[i] + more * w[q] / sw), low).forEach((v, q) => { V[E[q]] = v; }); else put(E, T - sf, low); }
    else { E.forEach((i) => { V[i] = low; }); put(F, T - E.length * low, u); }
    if (!nv() && V.some((v) => v > MAX)) return false;
    X.forEach((x, i) => set(x, V[i])); SH = { sig, base: B, last: V };
    return true;
  };
  const NEW = (k, g) => { const E = week(k).map((q) => q !== k && main(q)).filter((x) => x && !fast(x)).map(val).sort((a, b) => a - b), m = E.length ? E[E.length >> 1] : 5; return nv() ? 30 : FAST.includes(g) ? 8 : g === "l" ? Math.max(12, Math.min(30, Math.round(m * 1.5))) : Math.max(3, m); };
  const turn = (x, g) => { ["i", "lg", "fin", "run", "rw", "was", "dd", "full", "mx", "w2", "fe", "lk"].forEach((n) => delete x[n]); x.g = g; x.id = P9.LID[g] || x.id; x.n = P9.NM[g] || x.n; if (g === "l") x.lg = 1; };
  const N = window.NM7 = {
    /** 내 기록이 바뀌면 km는 그대로, 걸리는 분과 횟수만 새 페이스로 다시 잰다(386) */
    repace: () => { if (nv()) return; for (const k in Plan.d) if (k >= TODAY) for (const x of L_(k)) if (open(x) && x.kx && x.dx) { x.kx = val(x, k); fit(x); } T9.redo(); },
    on, sum, left, sumDay, more, ran, main, kind, fast, val, week, sun, race, hold, MAX,
    /** 달리기를 끝낼 거리(571): 계획의 달리기는 하루 창에 보이던 그 km. 걷기를 섞은 것, 쉬는 시간이 있는데 마무리 조깅이 없는 것, 시간으로 짠 계획, 시작하면서 분을 바꾼 것은 0 */
    far: (x, m = x && x.m) => { const L = x && x.m === m && open(x) && !x.fg && "eltfhr".includes(x.g || "-") && (x.src === "p9" || x.kx && x.kq === x.m) && !nv() ? P9.flat(T9.sg9(x) || []) : null, z = L && L.at(-1); return L && !L.some((s) => s.n === "walk") && (!L.some((s) => s.n === "rest") || z.n === "e" && /^(천천히|조깅)/.test(z.t)) ? val(x) : 0; },
    /** 마무리 조깅이 있는 훈련인가(달리는 화면의 구간 목록). 앞 구간은 적힌 만큼 다 하고 마무리 조깅이 온 거리까지 이어진다. 앱 webui.ts wholeKm 과 같은 셈 */
    cool: (L) => L.length > 2 && L.at(-1).c === "e" && /^(천천히|조깅)/.test(L.at(-1).n || ""),
    /** 구간 이름에 적힌 거리(km). 계획한 시간(초)과 견주어 말이 안 되는 빠르기면 0. 앱 run/workout.ts namedMeters 와 같은 셈 */
    named: (n, sec) => { const f = /^(?:편하게 )?(\d+(?:\.\d+)?)(km|m)(째| 구간| (?!속도|풀코스 속도로).+)?$/.exec(n || ""), v = f ? /^(째| 구간)$/.test(f[3] || "") ? 1 : f[1] / (f[2] === "km" ? 1 : 1e3) : 0, p = v && sec / v; return v >= 0.05 && v <= 42.195 && p >= (v >= 3 ? 205 : 150) && p <= 720 ? v : 0; },
    /** 하루: v로 */
    day: (k, v) => { hold(k); const x = main(k); if (!x || !may(k) && k >= TODAY) return false; if (val(x) === Math.round(v) || v < 1 || !nv() && v > MAX) return false; set(x, v); SH = null; return end(); },
    /** 하루의 종류. x는 휴식. 길게 뛰던 날을 빠른 날로 바꾸면 10km로 줄이고 나머지는 쉬운 날이 나눠 갖는다 */
    turn: (k, g) => {
      if (g !== "x" && resting(k) && !main(k)) return false; // 쉬는 날에는 훈련을 새로 넣지 않는다(571)
      hold(k); if (!may(k)) return false; const x = main(k), K = week(k), w = sum(K); SH = null;
      if (g === "x") { if (!x) return false; drop(k, open); return end(); }
      if (!x) { make(k, g, NEW(k, g)); return end(); }
      if (kind(x) === g) return false;
      const v = val(x); turn(x, g);
      if (ph() && FAST.includes(g) && v > 12 && !nv()) set(x, 10); // 휴대폰: 다른 날은 그대로(571)
      else if (FAST.includes(g) && v > 12 && !nv() && K.some((q) => q >= TODAY && main(q) && !fast(main(q)))) { set(x, 10); total(K, w); SH = null; } else set(x, v);
      return end();
    },
    sweep, resting, phone: ph,
    /** 그 주에 적을 수 있는 가장 작은 km: 뛴 것에 남은 날마다 1km씩 */
    least: (K) => { const I = K.filter((k) => k >= TODAY && !race(k) && main(k)); return Math.ceil(sum(K) - I.reduce((t, k) => t + val(main(k), k), 0)) + I.length; },
    /** 시간으로 고칠 때(휴대폰의 훈련 창): 고른 분 그대로, 거리는 그 시간에 뛰는 만큼 */
    mins: (k, u, m) => {
      hold(k); const x = L_(k).find((y) => y.u === u); if (!x || !open(x)) return false; const g = kind(x), m0 = x.m; x.m = m;
      if (FAST.includes(g) && window.HDM5 && typeof x.i !== "object") { const i = HDM5(prm(), g, m).i; if (i == null) delete x.i; else x.i = i; } else if (g === "l" && x.i > 15) x.i = Math.round((x.i >> 4) * m / m0) << 4 | x.i & 15;
      x.kx = Math.max(1, Math.min(MAX, Math.round(PG5.kv({ ...x, kx: 0 })))); x.kq = m; x.dx = 1; SH = null; return end();
    },
    /** 이날 계획의 훈련만 뺀다(그 자리에 다른 것을 담을 때) */
    away: (k) => { hold(k); SH = null; return drop(k, mine); },
    /** 여러 날의 종류를 한꺼번에. 합은 그대로 */
    turns: (L) => { const K = week(L[0][0]); hold(K[0]); const w = sum(K); L.forEach(([k, g]) => { const x = main(k); if (!x) return; const v = val(x); turn(x, g); set(x, FAST.includes(g) && !nv() ? Math.min(v, 10) : v); }); total(K, w); SH = null; return end(); },
    week_: (k, v) => { hold(k); const K = week(k), up = v > sum(K); if (sum(K) === v || !total(K, v) || !end()) return false; if (up) N.spread(k); return true; },
    /** 거리가 늘면 뛰는 날도 늘려 하루에 몰리지 않게(말씀 291, 489). 사람이 날 수를 고른 주(S.dn7)는 그대로 */
    spread: (k) => { const K = week(k), v = sum(K), r = nv() || (S.dn7 || {})[K[0]] ? null : N.runs(k); if (!r || !r.on || v <= 20) return false; const n = Math.min(r.max, v <= 50 ? 3 : v <= 70 ? 4 : v <= 95 ? 5 : v <= 130 ? 6 : 7); return n > r.on && N.runs(k, n); },
    month: (K, v) => { K.forEach((k) => { if (k >= TODAY && main(k)) hold(k); }); const up = v > sum(K); if (sum(K) === v || !total(K, v) || !end()) return false; if (up) K.forEach((k) => { const w = week(k); if (w[0] === k && w[0] >= TODAY && w.every((q) => K.includes(q))) N.spread(k); }); return true; },
    /** 나누기: 똑같이 또는 롱런을 길게 */
    even: (k) => { const V = week(k).filter((q) => q >= TODAY && main(q) && !fast(main(q))).map((q) => val(main(q))); return V.length > 1 && Math.max(...V) - Math.min(...V) <= 1; },
    shape: (k, ev) => { hold(k); const K = week(k), J = K.filter((q) => q >= TODAY && !race(q) && main(q) && !fast(main(q))); if (J.length < 2) return false; const w = J.reduce((t, q) => t + val(main(q)), 0), l = J.find((q) => kind(main(q)) === "l") || J[J.length - 1]; SH = null; if (!ev && kind(main(l)) !== "l") turn(main(l), "l"); share(w, J.map((q) => ev ? 1 : q === l ? 2 : 1), 1).forEach((v, i) => set(main(J[i]), v)); return end(); },
    /** 뛰는 날 수(480). 한 주 거리는 그대로 두고 고른 날 수로 다시 나눈다. n이 없으면 지금 몇 일이고 몇 일까지 되는지 */
    runs: (k, n, w0) => {
      if (nv()) return null;
      const K = week(k), R = K.filter((q) => race(q) || went(q) || L_(q).some((x) => x.k === "run" && !x.sk)), E = K.filter((q) => can(q) && !resting(q) && !main(q) && !went(q)), J = K.filter((q) => can(q) && main(q)), lock = R.length - J.length;
      if (n == null) return { on: R.length, min: Math.max(1, lock), max: R.length + E.length };
      n = +n; if (n < Math.max(1, lock) || n > R.length + E.length || n === R.length && !w0) return false;
      hold(k); const w = w0 || sum(K), ev = J.length > 1 && N.even(k); SH = null;
      if (n > R.length) { // 뛰는 날끼리 가장 멀리, 같으면 주말부터
        let B = null; const at = R.map((q) => K.indexOf(q)), F = E.map((q) => K.indexOf(q)), m = n - R.length, f = (i, S_) => { if (S_.length === m) { const A_ = [...at, ...S_].sort((x, y) => x - y), g = A_.map((v, j) => (A_[j + 1] ?? A_[0] + 7) - v), v = [Math.min(...g), -g.filter((q) => q < 2).length, S_.includes(6) ? 1 : 0]; if (!B || v.some((q, j) => q !== B.v[j]) && v.find((q, j) => q !== B.v[j]) > B.v[v.findIndex((q, j) => q !== B.v[j])]) B = { v, S_ }; return; } for (let q = i; q < F.length; q++) f(q + 1, [...S_, F[q]]); };
        f(0, []); B.S_.forEach((i) => make(K[i], "e", 1));
      } else { // 줄일 때: 롱런과 빠른 날은 두고 이지런부터 빼되, 남는 날끼리 가장 멀리
        const c = R.length - n, rk = (q) => "ewhrtfl".indexOf(kind(main(q))), at = R.map((q) => K.indexOf(q)), F = J.map((q) => K.indexOf(q)); let B = null;
        const f = (i, S_) => { if (S_.length === c) { const A_ = at.filter((v) => !S_.includes(v)).sort((x, y) => x - y), g = A_.map((v, j) => (A_[j + 1] ?? A_[0] + 7) - v), v = [-S_.reduce((t, q) => t + (rk(K[q]) > 0 ? rk(K[q]) : 0), 0), Math.min(...g), -g.filter((q) => q < 2).length, -S_.reduce((t, q) => t + val(main(K[q])), 0)], j = B ? v.findIndex((q, z) => q !== B.v[z]) : 0; if (!B || j >= 0 && v[j] > B.v[j]) B = { v, S_ }; return; } for (let q = i; q < F.length; q++) f(q + 1, [...S_, F[q]]); };
        f(0, []); B.S_.forEach((i) => drop(K[i], open));
      }
      const L = K.filter((q) => can(q) && main(q)), fs = L.filter((q) => fast(main(q))), es = L.filter((q) => !fast(main(q))), left = w - (sum(K) - L.reduce((t, q) => t + val(main(q)), 0));
      if (!L.length || left < L.length) return end();
      let l = es.find((q) => kind(main(q)) === "l"); if (!l && !ev && es.length > 1) { l = es.includes(K[6]) ? K[6] : es[es.length - 1]; turn(main(l), "l"); }
      const fk = es.length ? Math.min(fs.reduce((t, q) => t + Math.min(10, val(main(q))), 0), Math.floor(left / 2)) : left;
      if (fs.length) share(fk, fs.map((q) => val(main(q))), 1).forEach((v, i) => set(main(fs[i]), v));
      if (es.length) share(left - fk, es.map((q) => ev ? 1 : q === l ? 2 : 1), 1).forEach((v, i) => set(main(es[i]), v));
      return end();
    },
    /** 빈 주에 한 주 거리부터 적은 때: 뛰는 날은 앞 주와 같게, 앞 주가 없으면 거리에 맞춰 */
    start: (k, v) => { const p = week(D(k, -7)).filter((q) => main(q) || L_(q).some((x) => x.k === "run")).length, r = N.runs(k); return !!r && !r.on && v >= 3 && N.runs(k, Math.max(1, Math.min(r.max, v, p > 2 ? p : v <= 20 ? 3 : v <= 40 ? 4 : v <= 60 ? 5 : 6)), Math.round(v)); },
    /** 넣기, 지우기 */
    put: (k, g, v, gym) => { if (race(k) || g && resting(k) || L_(k).some((x) => x.done && x.k === "run")) return false; hold(k); SH = null; if (g) { drop(k, open); make(k, g, v || NEW(k, g)); } (gym || []).forEach((y) => { const n = { ...JSON.parse(JSON.stringify(y)), u: Plan.mk("str", y.id, y.m).u, hd: 1 }; ["done", "did", "pid", "wk", "lost", "sk", "tu", "t"].forEach((q) => delete n[q]); (Plan.d[k] = L_(k)).push(n); }); return end(); },
    wipe: (K) => { let r = false; K.forEach((k) => { hold(k); r = drop(k, (x) => !x.done && !x.race && x.jm == null) || r; }); SH = null; return r && end(); },
    /** 옮기기: [[어디서, 어디로]]. 하루에 있는 것을 통째로. 그 자리에 있던 것은 비는 날로 가서 서로 바뀐다. 뛴 날과 대회 날은 못 옮긴다 */
    free: (k) => !race(k) && !L_(k).some((x) => x.done || x.jm != null),
    has: (k) => L_(k).some((x) => !x.done && !x.race && !x.sk && x.jm == null),
    move: (M) => {
      M = M.filter(([a, b]) => a !== b); if (!M.length || M.some(([a, b]) => !N.free(a) || !N.free(b))) return false;
      const A = M.map((m) => m[0]), B = M.map((m) => m[1]); [...new Set([...A, ...B].map(sun))].forEach(hold);
      const old = {}; [...A, ...B].forEach((k) => { old[k] = L_(k).slice(); });
      const out = B.filter((k) => !A.includes(k)), hole = A.filter((k) => !B.includes(k));
      M.forEach(([a, b]) => { Plan.d[b] = old[a]; }); hole.forEach((k, i) => { Plan.d[k] = old[out[i]] || []; });
      [...A, ...B].forEach((k) => (Plan.d[k] || []).forEach((x) => { delete x.lost; delete x.sk; if (x.k === "run") x.dx = 1; })); SH = null; return end();
    },
    /** 하나만(헬스 따위) */
    one: (a, u, b) => { const x = L_(a).find((y) => y.u === u); if (!x || x.done || !N.free(b)) return false; hold(a); hold(b); drop(a, (y) => y === x); if (x.k === "run") { drop(b, open); (Plan.d[b] = L_(b)).unshift(x); } else (Plan.d[b] = L_(b)).push(x); SH = null; return end(); },
    /** 롱런의 종류: e 천천히, b 점점 빠르게, r 끝만 대회 페이스, s 대회 페이스 3회 */
    long: (k) => { const q = week(k).find((z) => z >= TODAY && main(z) && kind(main(z)) === "l"), x = q && main(q); return x ? { k: q, lk: x.lk || { 1: "r", 2: "b", 3: "s" }[(x.i || 0) & 15] || "e" } : null; },
    longTo: (k, v) => { hold(k); const o = N.long(k), x = o && main(o.k); if (!x || o.lk === v) return false; x.lk = v; delete x.i; fit(x); return end(); },
    /** 빈 주 채우기: 가장 가까운 앞 주를 그대로. 앞 주가 없으면 false(그때는 엔진이 짠다) */
    like: (k) => { let a = sun(k); for (let n = 0; n < 10; n++) { a = D(a, -7); if (week(a).some((q) => main(q) || L_(q).some((x) => x.k === "run" && x.done))) break; if (n === 9) return false; }
      const F = week(a), T = week(k); let r = false; hold(k); T.forEach((q, i) => { const x = L_(F[i]).find((y) => y.k === "run" && !y.race && y.jm == null); if (!x || !can(q) || resting(q) || main(q)) return; make(q, kind(x), nv() ? x.m : val({ ...x, done: 0 }, F[i])); r = true; }); SH = null; return r && end(); },
    refit: (x) => { if (x.kx && !nv()) { x.dx = 1; fit(x); } },
    /** 새 계획을 만들 때: 앞날은 다시 엔진이 짠다 */
    clear: () => { const me = ph(), p = pr_(), a = sun(TODAY); S.nm7 = {}; if (p) delete p.rst; for (const k in Plan.d) if (k >= a) { if (k >= TODAY) Plan.d[k] = Plan.d[k].filter((x) => !(x.dx && open(x) && !(me && x.src === "own"))); Plan.d[k].forEach((x) => { delete x.dx; }); } },
    /** 입문으로 바꿀 때 굳힌 주들을 싸 두고, 입문을 그만두면 그대로 푼다(571) */
    pack: () => {
      const o = { a: [], d: {}, n: [], r: (pr_() || {}).rst }; for (let a = sun(TODAY), n = 0; n < 60; n++, a = D(a, 7)) if (on(a)) { o.a.push(a); if ((S.dn7 || {})[a]) o.n.push(a); week(a).forEach((k) => { const L = k >= TODAY ? L_(k).filter(mine) : []; if (L.length) o.d[k] = L; }); }
      const s = JSON.stringify(o); N.clear(); return JSON.parse(s);
    },
    unpack: (o) => {
      const p = pr_(), b = box(); if (o.r && p) p.rst = o.r;
      o.a.forEach((a) => { if (D(a, 6) < TODAY) return; b[a] = 1; if (o.n.includes(a)) (S.dn7 = S.dn7 || {})[a] = 1; week(a).forEach((k) => { if (k < TODAY) return; drop(k, mine); if (o.d[k] && !L_(k).some((x) => x.k === "run" && x.done && x.src === "p9")) Plan.d[k] = [...o.d[k], ...L_(k)]; }); });
    },
    /** 남은 날마다의 km */
    kms: (K) => Object.fromEntries(K.filter((k) => k >= TODAY && main(k)).map((k) => [k, val(main(k), k)])),
    /** 기록만 바꾸거나 날을 옮길 때: 계획이 다시 짜며 달라진 날을 적어 둔 km로 되돌린다 */
    keep: (B) => { const K = Object.keys(B).filter((k) => k >= TODAY && !race(k) && main(k) && val(main(k), k) !== B[k]); K.forEach((k) => { hold(k); set(main(k), B[k]); }); SH = null; return K.length; }
  };
  /* 휴대폰: 하루를 고치면 그 주를 PC와 같은 셈으로 굳힌다(571): 누른 날만 바뀌고 한 주는 보이는 날의 합. 한 주나 한 달만 고친 주는 하던 대로 */
  const held = (k) => !WB5() && !!k && on(k), show = () => { re(); T9.r12(); }, wk_ = (d) => { const p = pr_(), k = p && T9.ks7(p, T9.W9.i)[0]; return held(k) && (d == null ? k : T9.ks7(p, T9.W9.i).find((q) => T9.dw(q) === +d)); }, day_ = (k) => { const p = pr_(); if (!k || !ph() || nv() || !p || !p.lv || p.df || p.nr || k < TODAY || race(k)) return false; const R = L_(k).filter((x) => x.k === "run" && !x.sk), x = first(R); return !x || open(x); }, dk_ = () => { const k = T9.DK(); return (held(k) || day_(k)) && k; }, rest_ = (k) => `${PG5.wd1(k)}요일을 휴식일로 바꿨어요`;
  const say = (t, s) => T9.say9(t, T9.undo(s)), days = (m) => { const [y, q] = m.split("-").map(Number); return [...Array(new Date(y, q, 0).getDate())].map((_, i) => `${m}-${String(i + 1).padStart(2, "0")}`); };
  N.days = days;
  N.ph = {
    week: (v, f, n) => { const k = wk_(); if (!k) return false; const s = T9.snap(); v = Math.round(+v); if (N.week_(k, v) || N.start(k, v)) { f && f(); show(); say(`${n || "한 주"} ${sum(week(k))}km로 변경했어요`, s); } return true; },
    month: (m, v, f) => { const K = days(m); if (WB5() || !K.some((k) => k >= TODAY && on(k))) return false; const s = T9.snap(); if (N.month(K, Math.round(+v))) { f && f(); show(); say(`${+m.slice(5)}월 ${sum(K)}km로 변경했어요`, s); } return true; },
    move: (a, b) => { if (!held(a) && !held(b)) return false; const s = T9.snap(), w = N.has(b);
      if (ph() && !nv()) { // 휴대폰은 러닝만 옮긴다. 그날의 헬스는 그 자리에
        const R = (k) => L_(k).filter(open), no = (k) => resting(k) || L_(k).some((x) => x.k === "run" && (x.done || x.jm != null)), x = R(a), y = R(b), W = PG5.wd1;
        if (race(b)) return toast("대회 날이에요"), true;
        if (b < TODAY || !x.length || race(a) || no(a) || no(b)) return true;
        hold(a); hold(b); Plan.d[a] = [...y, ...L_(a).filter((z) => !x.includes(z))]; Plan.d[b] = [...x, ...L_(b).filter((z) => !y.includes(z))];
        [...x, ...y].forEach((z) => { delete z.lost; z.dx = 1; }); SH = null; end(); show(); say(y.length ? `${W(a)}요일과 ${W(b)}요일을 맞바꿨어요` : `${sun(a) === sun(b) ? W(b) + "요일" : T9.dfull(b)}로 이동했어요`, s); return true;
      } if (N.move([[a, b]])) { show(); say(w ? "맞바꿨어요" : `${T9.dfull(b)}로 이동했어요`, s); } return true; }
  };
  const rt = (n, c, f) => { const o = A[n]; if (o) A[n] = (...q) => { const z = c(...q); return z ? f(z, ...q) : o(...q); }; };
  rt("dn12", dk_, (k, n) => { N.day(k, val(main(k)) + +n * (nv() ? 5 : 1)); show(); });
  rt("dk12", dk_, (k, g) => { if (g === "x" && ph() && !nv() && week(k).filter((q) => L_(q).some((x) => x.k === "run" && !x.sk)).length < 2) return; N.turn(k, g); show(); });
  A.dy7 = (n) => { const p = pr_(), k = p && T9.ks7(p, T9.W9.i)[0]; if (!k || WB5() || nv()) return; const s = T9.snap(); if (N.runs(k, +n)) { (S.dn7 = S.dn7 || {})[week(k)[0]] = 1; show(); say(`${n}일로 나눴어요`, s); } };
  rt("eq7", () => wk_(), (k, v) => { N.shape(k, +v); show(); });
  rt("ed7", (d) => !nv() && wk_(d), (k, d, g) => { N.turn(k, g === "h" ? "f" : g); show(); });
  const mo_ = () => { const m = (TS.cm || TS.cd || TODAY).slice(0, 7); return !WB5() && days(m).some((k) => k >= TODAY && on(k)) && m; };
  rt("m7x", mo_, (m, d) => { const t = sum(days(m)); N.ph.month(m, +d > 0 ? Math.floor(t / 10) * 10 + 10 : Math.max(10, Math.ceil(t / 10) * 10 - 10)); });
  const of_ = (u) => { const f = T9.F9(u); return f && f[2] && f[2].k === "run" && open(f[2]) && held(f[0]) && (f[2].src === "p9" || !ph() || nv()) && f; }; // 휴대폰에서 직접 담은 러닝은 하던 대로
  rt("min9", of_, (f, u, m) => { if (ph() && !nv()) { const s = T9.snap(); m = Math.max(5, Math.round(+m)); if (m !== f[2].m && N.mins(f[0], u, m)) { re(); if (document.querySelector("#hubx")) A.gsw9(u); say(`${PG5.wd1(f[0])}요일 ${m}분으로 변경했어요`, s); } return; } const x = f[2], v = nv() ? +m : Math.round(PG5.kv({ ...x, kx: 0, m: +m })); N.day(f[0], v === val(x) ? v + (+m > x.m ? 1 : -1) : v); re(); if (document.querySelector("#hubx")) A.gsw9(u); });
  rt("x9", of_, (f, u) => { const s = T9.snap(); closeSheet(); hold(f[0]); drop(f[0], (x) => x.u === u); const p = pr_(), no = !L_(f[0]).some((x) => x.k === "run"); if (no && p) (p.rsd = p.rsd || {})[f[0]] = 1; end(); re(); say(no ? rest_(f[0]) : "삭제했어요", s); });
  /* 며칠 쉬기: 굳은 주는 계획이 비우지 못한다. 쉬는 날의 훈련을 빼 두었다가 재개하면 그대로 되돌린다(571) */
  { const o = A.k5rs; if (o) A.k5rs = (...q) => { const r = o(...q), p = pr_(); if (!WB5() && p && p.off) { p.rsk = []; for (let k = sun(p.off[0]); k < p.off[1]; k = D(k, 7)) if (on(k)) p.rsk.push(k); if (sweep()) { end(); show(); } else save(); } return r; }; }
  N.resume = (go) => {
    const p0 = pr_(), f = !WB5() && p0 && p0.off ? [p0.off[0], p0.off[1], p0.rsk || []] : 0, r = go(), p = pr_(); if (!f || !p) return r;
    let ch = sweep();
    for (let k = f[0] > TODAY ? f[0] : TODAY; k < f[1]; k = D(k, 1)) if (on(k) && !f[2].includes(sun(k)) && can(k) && !main(k)) { const L = plain(k)[k]; L.forEach((y) => { y.kx = val(y, k); y.kq = y.m; y.dx = 1; }); if (L.length) { Plan.d[k] = [...L, ...L_(k)]; ch = true; } } // 쉬는 동안 처음 고친 주에는 빼 둔 것이 없다
    delete p.rsk; if (ch) { end(); show(); } else save(); return r;
  };
})();
