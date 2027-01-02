window.NOI9 = () => "인터넷 연결 없음"; // 지도 위 작은 카드의 말. 화면 하나를 다 쓰는 곳은 net0
const CORE8 = /* @__PURE__ */ (() => {
  const T8 = (c) => {
    const { k, km, t9: t, n } = c;
    if (c.my) return "내 코스";
    if (/휴양림|수목원|생태숲|산림|치유의 ?숲/.test(n)) return "트레일";
    if (k === "운동장") return km <= 0.65 ? "트랙" : "공원";
    if (k === "해변" || t & 8 && /해수욕|해변|해안|바다|포구|갯벌/.test(n)) return "해안";
    if (/강변|하천/.test(k) || k === "공원" && /한강/.test(n)) return "강변";
    if (k === "호수" || k === "공원") return k;
    if (/언덕|성곽/.test(k)) return "언덕";
    return k === "숲길" ? "트레일" : k;
  };
  const up = (a2) => {
    let u = 0, lo = a2[0], hi = a2[0];
    for (const v of a2) {
      if (v > hi) hi = v;
      else if (hi - v > 3) {
        if (hi - lo > 3) u += hi - lo;
        lo = hi = v;
      }
      if (v < lo) {
        lo = hi = v;
      }
    }
    return hi - lo > 3 ? u + hi - lo : u;
  };
  const rise = (h, l, km) => {
    if (!h) return null;
    const z = [h[1]], s = h[0];
    for (let i = 2; i < h.length; i++) z.push(z.at(-1) + h[i]);
    const n = z.length - 1, f = (a2) => {
      const o = [];
      let i = 0;
      while (i < n) {
        const g = (a2[i + 1] - a2[i]) / s;
        if (g >= 0.04 && g <= 0.1) {
          let j = i + 1;
          while (j < n && (a2[j + 1] - a2[j]) / s >= 0.04 && (a2[j + 1] - a2[j]) / s <= 0.1) j++;
          o.push([i / n, j / n, Math.round(a2[j] - a2[i]), Math.round((j - i) * s)]);
          i = j;
        } else i++;
      }
      return o;
    }, r = z.slice().reverse(), A2 = up(z), B = l ? 0 : up(r);
    let mx = 0;
    for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(z[i + 1] - z[i]) / s);
    return { z, s, up: A2 + B, a: A2, uk: (A2 + B) / (l ? km : km * 2), mx, cl: f(z), cr: l ? [] : f(r).map((q) => [1 - q[1], 1 - q[0], q[2], q[3]]) };
  };
  const kind = (n, g) => /힐|언덕|오르막/.test(n) || g === "h" ? "h" : /인터벌|스피드|스트라이드|파틀렉|야소|변속/.test(n) || g === "f" ? "i" : /달리기와 걷기|걷뛰/.test(n) || g === "w" ? "w" : /템포|레이스|역치|크루즈/.test(n) || g === "t" ? "t" : /롱런|LSD/.test(n) || g === "l" ? "l" : "e";
  const OK = { "강변": 1, "호수": 1, "해안": 1, "공원": 1 };
  const flat = (c) => c.r ? c.r.uk < 10 : !!c.fl, can = (c, q, nt) => {
    const t = c.ty;
    if (c.bad || t === "내 코스" || /추모|현충|묘지|평화공원|평화 ?공원/.test(c.n)) return false;
    if (nt && (/트레일|둘레길|언덕/.test(t) || q === "h" && !c.lt)) return false;
    if (q === "h") return !!c.r && c.r.uk >= 10 && c.r.mx <= 0.15 && c.r.cl.concat(c.r.cr).some((z) => z[3] >= 100);
    if (q === "t" || q === "i") return t === "트랙" || OK[t] && flat(c) && c.sf !== 4 && c.tn <= 5 && c.km >= 1 && !(c.sg > c.km / 2);
    if (q === "w") return t === "트랙" || OK[t] && flat(c);
    return t === "트랙" || OK[t] && !(c.r && c.r.uk >= 20) || t === "둘레길" && flat(c);
  };
  const N8 = (c) => c.ty === "트랙" ? 30 : 6, run = (c, T, q) => {
    if (!c.l) {
      const v2 = +(c.km * 2).toFixed(1);
      return { v: Math.min(v2, T), n: 1, s: v2 >= T * 0.85 ? 1 : 0, w: 0 };
    }
    const n = Math.max(1, Math.min(N8(c), Math.round(T / c.km))), v = +(c.km * n).toFixed(1);
    return { v, n, s: Math.abs(v - T) <= T * 0.15 ? 1 : 0, w: c.ty === "트랙" ? q === "i" || q === "t" ? 0 : Math.max(0, n - 12) : 2 * Math.max(0, n - 3) };
  };
  const score = (c, d, T, nt, q) => {
    const r = run(c, T, q);
    return { c, d, ...r, p: 60 / (1 + d / 2) + (c.wc ? 10 : 0) + (c.sg >= 0 && c.sg <= c.km / 2 ? 5 : 0) + (c.wt ? 5 : 0) + (nt && c.lt ? 20 : 0) - r.w - (q !== "h" && c.r ? Math.min(20, Math.round(c.r.uk)) : 0) };
  };
  const pick = (L, q, T, nt) => {
    if (q === "i") {
      const a2 = L.filter((z) => z[0].ty === "트랙" && z[1] <= 10 && !z[0].bad);
      if (a2.length) L = a2;
    }
    for (const R2 of [5, 10, 20, 40]) {
      const o = L.filter((z) => z[1] <= R2 && can(z[0], q, nt)).map((z) => score(z[0], z[1], T, nt, q)).filter((z) => z.s).sort((a2, b) => b.p - a2.p);
      if (o.length) return { R: R2, L: o.slice(0, 12), n: o.length };
    }
    return { R: 0, L: [], n: 0 };
  };
  return { T8, rise, kind, flat, can, run, score, pick };
})();
(() => {
  const E = (i) => document.getElementById(i), X = () => window.MX9, nar = () => !document.querySelector("#app.wide"), Q = () => X().Q.course, RQ = window.RC5, kc = (v) => v >= 10 ? String(Math.round(v)) : String(+v.toFixed(1));
  S.cfav = S.cfav || [];
  S.cmy = S.cmy || [];
  S.cbad = S.cbad || {};
  S.gps8 = S.gps8 || 0;
  Object.assign(IC, { c8w: "M2 8c2.500-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-1M2 15c2.500-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-1", c8l: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM6 13c2-2 4-2 6 0s4 2 6 0", c8s: "M2 18c2.500-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-1M7 11a5 5 0 0 1 10 0M12 2v1.500M4 5l1 1M20 5l-1 1", c8p: "M12 21v-7M12 14c-4 0-6-2-6-5a6 6 0 0 1 12 0c0 3-2 5-6 5zM8 21h8", c8t: "M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6zM9 10h6a2 2 0 0 1 0 4H9a2 2 0 0 1 0-4z", c8d: "M12 4a8 8 0 1 1-7.500 5.200M12 4L8.500 1.500M12 4L9 7", c8m: "M8 4l5 9H3zM16 7l5 9h-9M8 13v7M16.500 16v4", c8h: "M2 19L9 7l4.500 7L16 10l6 9z", c8b: "M4 8h16v6H4zM8 8l-3 6M13 8l-3 6M18 8l-3 6M7 14v6M17 14v6", c8v: "M4 20l1-5L16 4l4 4L9 19z", locoff: "M12 3v3M12 18v3M3 12h3M18 12h3M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM4 4l16 16" });
  const KIC = { 강변: "c8w", 호수: "c8l", 해안: "c8s", 공원: "c8p", 트랙: "c8t", 둘레길: "c8d", 트레일: "c8m", 언덕: "c8h", "내 코스": "c8v" }, KND = ["강변", "호수", "해안", "공원", "트랙", "둘레길", "트레일", "언덕"];
  let J = null, err = 0, ready = null;
  /** 대회 코스 묶음의 열쇠는 대회 이름인데 해와 회차, 따옴표, 빈칸이 목록과 다른 것이 있다. 그것만 뺀 이름이 하나뿐이면 같은 대회다(571). */
  const ky8 = (n) => n.replace(/20\d\d년?|제\s*\d+\s*회|["“”\s]/g, "");
  let K8 = null;
  const rc8 = (x) => {
    if (!J || !x) return null;
    if (!K8) {
      K8 = {};
      for (const n in J.r) K8[ky8(n)] = ky8(n) in K8 ? null : J.r[n];
    }
    const d = J.r[x.n] || !x.own && K8[ky8(x.n)] || null, on = (z) => x.k.includes(z.n);
    return d && d.c && d.c.some(on) && !d.c.every(on) ? { ...d, c: d.c.filter(on) } : d; // 지난해에만 있던 종목의 코스는 뺀다
  };
  /** 고른 코스의 출발점이 대회장에서 150m 넘게 떨어져 있으면 그 자리와 부를 말. 길찾기는 여기로 간다. 지난 대회의 코스면 해를 적는다. */
  const st8 = (x, q) => {
    const d = rc8(x), v = d && d.v || x && x.px && x.at;
    if (!q || !q.p || !q.p.length || !v) return null;
    const s = [q.p[0] / 1e5, q.p[1] / 1e5];
    return kmp(v, s) > 0.15 ? [...s, (q.y && q.y !== +x.d.slice(0, 4) ? q.y + "년 " : "") + "출발"] : null;
  };
  const c0 = M9.courses.bind(M9), byI = /* @__PURE__ */ new Map();
  const gI8 = (i) => {
    if (/^pl-/.test(i)) return MP10.pg(i);
    let c = byI.get(i);
    if (!c && /^rv-/.test(i) && (c = COURSES.find((z) => z.i === i))) byI.set(i, c);
    return c;
  };
  const turn = (p) => {
    let n = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const f = (u, v) => Math.atan2((v[0] - u[0]) * 111.2, (v[1] - u[1]) * 88.3);
      let d = Math.abs(f(p[i - 1], p[i]) - f(p[i], p[i + 1])) * 57.3;
      if (d > 180) d = 360 - d;
      if (d > 48) n++;
    }
    return n;
  }, kmp = (a2, b) => Math.hypot((a2[0] - b[0]) * 111.2, (a2[1] - b[1]) * 111.32 * Math.cos(a2[0] * Math.PI / 180));
  const prep = (c, h, k) => {
    c.ty = CORE8.T8(c);
    c.r = CORE8.rise(h, c.l, c.km);
    c.tn = turn(c.p) / Math.max(0.5, c.km);
    c.fl = c.t9 & 1;
    c.sf = k ? k[0] : 0;
    c.lp = k ? k[1] === 2 : 0;
    c.L8 = !!(k && k[1] === 1 || c.t9 & 2);
    c.sg = k ? k[2] : -1;
    c.W8 = !!(k && k[3] >= 0 && k[3] <= 300);
    c.T8 = !!(c.t9 & 4 || k && k[4] >= 0 && k[4] <= 300);
    return c;
  };
  const view8 = (c) => ({ ...c, lt: c.L8, wt: c.W8, wc: c.T8 });
  const join = (L, j, H) => {
    L.forEach((c) => {
      const hg = /^hangang-(north|south)/.exec(c.i);
      if (hg) c.n = "한강 " + (hg[1] === "north" ? "북쪽 " : "남쪽 ") + c.n.replace(/^한강\s*(강북|강남)?\s*/, "");
      c.n = c.n.replace("4 3 평화", "4.3 평화");
      byI.set(c.i, c);
      prep(c, H[c.i], c.mv ? null : j.k[c.i]);
    });
    (j.j || []).forEach(([n, G], q) => {
      const P = G.map(([i, r]) => [byI.get(i), r, H[i], j.k[i]]);
      if (P.some((z2) => !z2[0])) return;
      const p = P.flatMap(([c2, r]) => r ? c2.p.slice().reverse() : c2.p), km = +P.reduce((s, z2) => s + z2[0].km, 0).toFixed(1), al = (f) => P.every(f), c = { i: "j8-" + q, n, k: "강변", c: "", s9: P[0][0].s9, km, l: false, p, far: 1, wc: 1, lt: 0, wt: 0, t9: 8 | (al((z2) => z2[0].fl) ? 1 : 0) | (P.some((z2) => z2[0].T8) ? 4 : 0), jn: P.map((z2) => z2[0]) };
      c.a = p.reduce((v, z2) => v + z2[0], 0) / p.length;
      c.g = p.reduce((v, z2) => v + z2[1], 0) / p.length;
      let z = null;
      if (al((q2) => q2[2])) {
        z = [P[0][2][0]];
        let last = null;
        P.forEach(([, r, h]) => {
          const a2 = [h[1]];
          for (let i = 2; i < h.length; i++) a2.push(a2.at(-1) + h[i]);
          if (r) a2.reverse();
          a2.forEach((v) => {
            z.push(last == null ? v : v - last);
            last = v;
          });
        });
      }
      const K2 = al((q2) => q2[3]) ? [al((q2) => q2[3][0] === P[0][3][0]) ? P[0][3][0] : 2, al((q2) => q2[3][1] === 1) ? 1 : P.some((q2) => q2[3][1] === 1 || q2[3][1] === 2) ? 2 : 0, al((q2) => q2[3][2] >= 0) ? P.reduce((s, q2) => s + q2[3][2], 0) : -1, P.some((q2) => q2[0].W8) ? 0 : -1, 0] : [0, 0, -1, P.some((q2) => q2[0].W8) ? 0 : -1, 0];
      prep(c, z, K2);
      COURSES.push(c);
      byI.set(c.i, M9.cu(c));
      L.push(c);
    });
    return L;
  };
  const nam8 = (L) => {
    const b = M9.bs, D = M9.dd;
    if (!b || !D) return;
    const P = D.map((d) => [b.ox + d[2] * b.k, b.oy + d[3] * b.k, d[0], Object.keys(b.j.x)[d[1]]]), n = {};
    L.filter((c) => c.k === "운동장" && /^(\S+ )?(이름 없는 |육상 )?트랙$/.test(c.n)).forEach((c) => {
      M9.cu(c);
      let m = 1e18, t = "";
      const g8 = c.s9 + " " + c.c, P8 = P.filter((q) => q[3].startsWith(g8));
      for (const q of P8.length ? P8 : P) {
        const d = (q[0] - c.cx) ** 2 + (q[1] - c.cy) ** 2;
        if (d < m) m = d, t = q[2];
      }
      if (!t) return;
      const k = c.s9 + c.c + t;
      n[k] = (n[k] || 0) + 1;
      c.n = t + " 트랙" + (n[k] > 1 ? " " + n[k] : "");
      c.n9 = null;
    });
  };
  const eng8 = (L) => {
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i];
      if (/[가-힣]/.test(c.n)) continue;
      const o = /(?:Olle ?gil|Olle trail) (\d+)/i.exec(c.n);
      if (o) {
        c.n = `올레길 ${o[1]}코스`;
        continue;
      }
      if (L.some((q) => q !== c && q.ty === c.ty && /[가-힣]/.test(q.n) && Math.hypot(q.cx - c.cx, q.cy - c.cy) < 0.6 * M9.kmu(37) && Math.abs(q.km - c.km) <= c.km * 0.3)) L.splice(i, 1);
    }
  };
  /** 답이 없으면 8초 뒤에 「다시 시도」. 받던 것은 그대로 두어 늦게라도 오면 열린다. */
  let tm8 = 0;
  const wide9 = () => !!(window.WIDE && WIDE.on) && tab === "find"; // 태블릿의 대회와 코스
  const arm8 = () => {
    clearTimeout(tm8);
    tm8 = setTimeout(() => {
      if (J || !ready || err) return;
      err = 1;
      if (E("r5b")) RQ.ui();
      else if (cur().n === "crs" || E("mxfr") || wide9()) re();
    }, 8e3);
  }, again8 = () => {
    err = 0;
    if (!ready) return;
    if (typeof REAL !== "undefined") REAL.kick();
    arm8();
  };
  M9.courses = () => ready || (arm8(), ready = Promise.all([c0().then(async (L) => {
    await M9.load();
    await M9.dongs();
    return L;
  }), fetch("data/cs8.json").then((r) => r.json()), fetch("data/m90/h.json").then((r) => r.json())]).then(([L, j, H]) => {
    join(L, j, H);
    nam8(L);
    eng8(L);
    const t8 = new Set(L.map((c) => c.mv)); // 옮긴 곳과 같은 공원이 다른 이름으로 또 있으면 하나만 보인다(저장해 둔 것은 byI 로 그대로 열린다)
    for (let i = L.length - 1; i >= 0; i--) if (t8.has(L[i].i)) L.splice(i, 1);
    J = j;
    err = 0;
    S.cmy.forEach(my8);
    pk8 = "";
    {
      const t = FT.t, q = Q();
      FT.t = "course";
      const h = q.hi;
      q.hi = h === 11 ? 10 : 11;
      X().its();
      q.hi = h;
      X().its();
      FT.t = t;
    }
    const u = E("mxv");
    if (u) {
      X().cnt();
      X().ask();
    }
    return L;
  }).catch((e) => {
    const was = err;
    ready = null;
    err = 1;
    console.warn("코스", e);
    if (E("r5b")) RQ.ui();
    else if (!was && wide9()) re(); // 다시 그리면 지도가 코스를 또 물어서, 못 받은 줄 처음 알 때만
    return [];
  }));
  const my8 = (o) => {
    let c = byI.get(o.id);
    if (!c) {
      c = { i: o.id, my: 1, far: 1, k: "내 코스", c: "", s9: "", t9: 0, wc: 0, lt: 0, wt: 0 };
      COURSES.push(c);
      byI.set(o.id, c);
    }
    Object.assign(c, { n: o.n, p: o.p, km: o.km, l: o.l, sl: o.s, u: null, m5: null, n9: null, PL: null, a: o.p[0][0], g: o.p[0][1] });
    c.ty = "내 코스";
    c.sg = -1;
    c.r = null;
    c.sf = 0;
    return M9.cu(c);
  };
  {
    const d0 = M9.draw;
    M9.draw = (cv, V, o) => {
      if (o && nar() && (S.gps8 || V.z < 8.2 && mode() === "c" && Q().sel == null)) o.me = null;
      return d0(cv, V, o);
    };
  }
  const td = () => {
    const L = (Plan.d[TODAY] || []).filter((x) => x.k === "run" && !x.done && !x.sk), c = L.length > 1 && cur(), i = c && c.n === "crs" ? +c.p.i : -1;
    return L.find((x) => x.crs === i) || L[0];
  }, dark = (x) => {
    const t = x && x.t, m = t ? +t.split(":")[0] * 60 + +t.split(":")[1] : SK.n0 * 60;
    const s = typeof SUNT !== "undefined" ? SUNT[T0.getMonth()] : [7.7, 17.3];
    return m < s[0] * 60 || m > s[1] * 60;
  }, nd = (k, n) => {
    const d = pd(k);
    d.setDate(d.getDate() + n);
    return kd8(d);
  }, kd8 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const nv8 = () => !(S.me9 && S.me9.now) && !did8().some((z) => z[2] !== "w" && z[1] >= 30), ep8 = () => {
    if (nv8()) return 450;
    try {
      const v = N5.ps(T9.pb("e", 10));
      return (v[0] + v.at(-1)) / 2;
    } catch {
      return 450;
    }
  }, tk8 = (x) => {
    if (x.dk) return x.dk;
    try {
      const p = T9.on9();
      if (p && p.lv && !p.p.nv && x.g) return PG5.rk(p.p, x);
    } catch {
    }
    return e20(x.m);
  };
  const did8 = () => {
    const o = [];
    for (const k in Plan.d) if (k <= TODAY) {
      for (const z of Plan.d[k]) if (z.k === "run" && z.done && !z.race) o.push([k, z.did || z.m, z.g]);
    }
    return o;
  }, e20 = (m) => Math.max(1, Math.round(m * 60 / ep8() * 2) / 2), off8 = () => {
    let p = null;
    try {
      p = T9.on9();
    } catch {
    }
    return !!(p && p.off && p.off[0] <= TODAY && p.off[1] > TODAY);
  };
  const day8 = () => {
    if ((Plan.d[TODAY] || []).some((z) => z.race) || off8()) return null;
    const x = td();
    if (x) {
      const n = TERM9(x);
      return { x, n, m: x.m, q: CORE8.kind(n + " " + (x.n || ""), x.g), T: x.g === "w" ? Math.max(1, Math.round(x.m / 9 * 2) / 2) : tk8(x), nt: dark(x) };
    }
    for (let i = -7; i < 8; i++) if ((Plan.d[nd(TODAY, i)] || []).some((z) => z.k === "run" && !z.sk && !z.c8)) return null;
    const A2 = did8(), B = A2.filter((z) => z[0] >= nd(TODAY, -30)).map((z) => z[1]).sort((p, q) => p - q);
    if (nv8()) return { x: null, n: "달리기와 걷기", m: 20, q: "w", T: 2, nt: dark() };
    const m = B.length ? Math.max(10, Math.round(B[B.length >> 1] / 5) * 5) : 20;
    return { x: null, n: "이지런", m, q: "e", T: e20(m), nt: dark() };
  };
  const hue = (q) => `var(--k${q === "i" || q === "h" ? "f" : q === "w" ? "e" : q})`;
  const fi8 = (c) => c.pl ? MP10.fid(c) : c.i, bad8 = (c) => {
    const b = S.cbad[fi8(c)];
    return b && Math.abs(diff(b.d)) <= 30 ? b : null;
  };
  let AT = null;
  const me8 = () => AT != null ? at8() : X().me(), at8 = () => {
    const d = rc8(RACES[AT]), v = d && d.v;
    if (!v) return null;
    const [a2, b] = M9.pj(v[0], v[1]);
    return { x: a2, y: b };
  };
  const far8 = (c) => {
    const p = me8();
    return p ? X().kmn9(c, p) : 0;
  }, ft8 = (v) => nar() && window.RG7 ? RG7.ft(v) : v < 0.1 ? "100m 이내" : v < 10 ? +v.toFixed(1) + "km" : Math.round(v) + "km", from8 = () => AT != null ? "대회장에서" : S.gps8 ? place() + "에서" : "여기서";
  let bk = "", bv = { L: [], R: 0 };
  const best8 = () => {
    const D = AT == null && J && day8(), p = X().me();
    if (!D || !p) return bv = { L: [], R: 0 };
    const s9 = Q(), K9 = kset(), C9 = cset(), k = [D.q, D.T, D.nt, p.x, p.y, Object.keys(S.cbad).join(), K9, C9, s9.lo, s9.hi].join();
    if (k === bk) return bv;
    bk = k;
    const lim = 48 * M9.kmu(37), C = M9.cl.filter((c) => Math.abs(c.cx - p.x) < lim && Math.abs(c.cy - p.y) < lim && okA(c, K9, C9, s9.lo, s9.hi)).map((c) => [Object.assign(view8(c), { bad: !!bad8(c), o: c }), X().kmn9(c, p)]);
    const o = CORE8.pick(C, D.q, D.T, D.nt), G = [];
    for (const z of o.L) {
      const c = z.c.o;
      if (G.length < 3 && !G.some((q) => q.c.jn && q.c.jn.includes(c) || c.jn && (c.jn.includes(q.c) || q.c.jn && q.c.jn.some((w) => c.jn.includes(w))))) G.push({ ...z, c, v: D.T, n: D.T / lp8(c) });
    }
    bv = { R: o.R, L: G, D };
    return bv;
  };
  const isB = (c) => best8().L.find((z) => z.c === c);
  const lp8 = (c) => c.l ? c.km : X().rkm9(c), v0 = (c) => {
    const D = day8(), l = lp8(c);
    if (D) return { n: D.T / l, v: D.T };
    const T = e20(30);
    if (!c.l) return { n: 1, v: Math.max(1, Math.min(T, l)) };
    const n = Math.max(1, Math.min(99, Math.round(T / l)));
    return { n, v: +(l * n).toFixed(1) };
  }, n1 = (n) => String(+n.toFixed(1)), way8 = (c, v) => {
    const l = lp8(c), V = +kc(v);
    if (c.rv && window.RG7) return v < l * 1.02 && !(plan8(c, v).e > 0.05) ? `${n1(V / 2 + 1e-6)}km에서 돌아오기` : `왕복 ${kc(v)}km`;
    if (!c.l && window.RG7 && v > l * 1.05) {
      const q = Math.round(v / l);
      return Math.abs(v - q * l) < 0.15 ? `왕복 ${q}회` : `왕복 ${kc(v)}km`;
    }
    if (v < l * 0.96 || !c.l && v < l * 1.05) {
      const R2 = c.rv && plan8(c, v);
      return R2 && R2.e > 0.05 ? `${n1(R2.h)}km, 반대쪽 ${n1(R2.e)}km` : `${n1(V / 2 + 1e-6)}km에서 돌아오기`;
    }
    ;
    let n = Math.floor(v / l + 0.02), m = +(V - n * l).toFixed(1);
    if (m < 0.15 || m < l * 0.06) m = 0;
    else if (m > l * 0.94) {
      n++;
      m = 0;
    }
    return (c.l ? n < 2 && !m ? "한 바퀴" : n + "바퀴" : `왕복 ${n}회`) + (m ? ` + ${n1(m)}km` : "");
  }, prt = (c, v) => !c.l || c.ty !== "트랙" && v < c.km * 0.96;
  const has = (k) => (c) => ({ flat: () => c.r ? c.r.uk < 10 : !!c.fl, hill: () => !!c.r && c.r.uk >= 10 && c.r.mx <= 0.15 && c.r.cl.concat(c.r.cr).some((z) => z[3] >= 100), sg: () => c.sg >= 0 && c.sg <= c.km / 2, pave: () => c.sf === 1 || c.sf === 5, dirt: () => c.sf === 4, lit: () => c.L8, wc: () => c.T8, wt: () => c.W8 })[k]();
  const CON = [["flat", "평지"], ["hill", "오르막"], ["sg", "신호등 적음"], ["pave", "포장"], ["dirt", "흙길"], ["lit", "야간 조명"], ["wc", "화장실"], ["wt", "급수대"]], DST = [["0,11", "전체"], ["0,4", "3km 이하"], ["4,6", "3 ~ 5km"], ["6,9", "5 ~ 10km"], ["9,10", "10 ~ 20km"], ["10,11", "20km 이상"]], DQ = { "0,11": [0, 11], "0,4": [0, 3], "4,6": [3, 5], "6,9": [5, 8], "9,10": [8, 10], "10,11": [10, 11] };
  const reg = (k, n, f) => {
    const F = X().FM;
    if (!F[k]) F[k] = [k, "", n, f];
    return k;
  };
  CON.forEach(([k]) => 0);
  const kset = () => {
    const f = Q().fx.find((z) => z.startsWith("k:"));
    return f ? f.slice(2).split(",") : [];
  }, cset = () => Q().fx.filter((z) => z.startsWith("x:")).map((z) => z.slice(2)), setF = (K2, C) => {
    Q().fx = [...K2.length ? [reg("k:" + K2.join(), K2.join(", "), (c) => K2.includes(c.ty))] : [], ...C.map((k) => reg("x:" + k, CON.find((z) => z[0] === k)[1], has(k)))];
  };
  const LEN = () => X().LEN, inD = (c, lo, hi) => {
    const v = X().rkm9(c), L = LEN();
    return v >= L[lo] - (lo ? 0 : 9) && (hi === 11 || v <= L[hi]);
  }, okA = (c, K2, C, lo, hi) => (!K2.length || K2.includes(c.ty)) && C.every((k) => has(k)(c)) && inD(c, lo, hi);
  const base = () => {
    const s = Q();
    return s.only && AT != null ? s.only : X().vis(M9.cl || []);
  }, n8 = (K2, C, lo, hi) => base().filter((c) => okA(c, K2, C, lo, hi)).length;
  const wn8 = () => {
    const s = Q();
    if (AT != null && s.only) return "대회장 근처 코스";
    if (s.only) return "여기 코스";
    const w = s.w, z = w && (X().WL().find((q) => q[0] === w) || [0, w.replace(/^(sd|g):/, "")])[1];
    return w === "r5" ? "5km 이내 코스" : w === "r10" ? "10km 이내 코스" : z ? z + " 코스" : base().nr ? "가까운 코스" : "지금 화면 코스";
  };
  const PL = (c) => {
    if (c.PL) return c.PL;
    const p = c.l ? [...c.p, c.p[0]] : c.p, s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + kmp(p[i - 1], p[i]));
    const T = s.at(-1) || 1, k = (c.km || T) / T;
    for (let i = 0; i < s.length; i++) s[i] *= k;
    const u = new Float64Array(p.length * 2);
    p.forEach((q, i) => {
      const [x, y] = M9.pj(q[0], q[1]);
      u[2 * i] = x;
      u[2 * i + 1] = y;
    });
    return c.PL = { s, u, T: s.at(-1), n: p.length };
  }, atk = (c, k) => {
    const P = PL(c);
    if (c.l) k = (k % P.T + P.T) % P.T;
    k = Math.max(0, Math.min(P.T, k));
    let a2 = 0, b = P.n - 1;
    while (b - a2 > 1) {
      const m = a2 + b >> 1;
      P.s[m] <= k ? a2 = m : b = m;
    }
    const f = (k - P.s[a2]) / (P.s[b] - P.s[a2] || 1);
    return [P.u[2 * a2] + (P.u[2 * b] - P.u[2 * a2]) * f, P.u[2 * a2 + 1] + (P.u[2 * b + 1] - P.u[2 * a2 + 1]) * f, a2];
  }, nearS = (c, x, y) => {
    const P = PL(c), u = P.u;
    let b = 1e18, r = 0;
    for (let i = 0; i < P.n - 1; i++) {
      const a2 = u[2 * i], e = u[2 * i + 1], dx = u[2 * i + 2] - a2, dy = u[2 * i + 3] - e, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a2) * dx + (y - e) * dy) / l)) : 0, d = (a2 + dx * t - x) ** 2 + (e + dy * t - y) ** 2;
      if (d < b) {
        b = d;
        r = P.s[i] + (P.s[i + 1] - P.s[i]) * t;
      }
    }
    return [r, Math.sqrt(b) / M9.kmu(37)];
  }, sub = (c, a2, b) => {
    if (c.l && Math.max(a2, b) > PL(c).T + 1e-6) {
      const T = PL(c).T, L = [...sub(c, Math.min(a2, b), T), ...sub(c, 0, Math.max(a2, b) - T)];
      return a2 > b ? L.reverse() : L;
    }
    const P = PL(c), o = [], lo = Math.min(a2, b), hi = Math.max(a2, b);
    o.push(atk(c, lo).slice(0, 2));
    for (let i = 0; i < P.n; i++) if (P.s[i] > lo && P.s[i] < hi) o.push([P.u[2 * i], P.u[2 * i + 1]]);
    o.push(atk(c, hi).slice(0, 2));
    return a2 > b ? o.reverse() : o;
  };
  const plan8 = (c, v) => {
    if (c.rv) {
      const p2 = X().me(), P2 = PL(c), s2 = p2 ? nearS(c, p2.x, p2.y)[0] : 0, h2 = Math.min(P2.T, v / 2), d2 = c.dr || (P2.T - s2 >= s2 ? 1 : -1), m = d2 > 0 ? P2.T - s2 : s2, b = Math.min(h2, m), e = h2 - b;
      return { s: s2, d: d2, h: b, v, e, lo: d2 > 0 ? s2 - e : s2 - b, hi: d2 > 0 ? s2 + b : s2 + e };
    }
    const p = X().me(), P = PL(c);
    let s = p && !c.my ? nearS(c, p.x, p.y)[0] : 0;
    if (!prt(c, v)) return { s, d: 1, h: P.T, v };
    if (c.l) return { s, d: 1, h: v / 2, v };
    const h = Math.min(P.T, v / 2);
    let d = P.T - s >= s ? 1 : -1;
    if (d > 0 && P.T - s < h) s = P.T - h;
    if (d < 0 && s < h) s = h;
    return { s, d, h, v };
  };
  window.RT8 = { tk: tk8, e20, of(c, v) {
    let q = null;
    try {
      q = plan8(c, v);
    } catch {
    }
    const T = PL(c).T;
    if (!q) q = { s: 0, d: 1, h: Math.min(T, v / 2) };
    if (c.l && !prt(c, v)) return { i: c.i, s: q.s, d: 1, o: T };
    return { i: c.i, s: q.s, d: q.d, h: Math.max(0.02, Math.min(q.h, T)), e: q.e > 0.02 ? q.e : 0 };
  }, len: (r) => r.o || 2 * (r.h + (r.e || 0)), _k(r) {
    return r.o ? [[0, r.s], [r.o, r.s + r.o]] : [[0, r.s], [r.h, r.s + r.d * r.h], [2 * r.h, r.s], ...r.e ? [[2 * r.h + r.e, r.s - r.d * r.e], [2 * r.h + 2 * r.e, r.s]] : []];
  }, _p(c, k) {
    const P = PL(c), T = P.T, p = c.p, n = P.n;
    if (c.l) k = (k % T + T) % T;
    k = Math.max(0, Math.min(T, k));
    let a2 = 0, b = n - 1;
    while (b - a2 > 1) {
      const m = a2 + b >> 1;
      P.s[m] <= k ? a2 = m : b = m;
    }
    const A2 = p[a2], B = p[b % p.length], f = (k - P.s[a2]) / (P.s[b] - P.s[a2] || 1);
    return [A2[0] + (B[0] - A2[0]) * f, A2[1] + (B[1] - A2[1]) * f];
  }, at(c, r, t) {
    t = Math.max(0, t) % this.len(r);
    const K2 = this._k(r);
    let i = 1;
    while (i < K2.length - 1 && K2[i][0] < t) i++;
    const [a2, x] = K2[i - 1], [b, y] = K2[i];
    return this._p(c, x + (y - x) * (t - a2) / (b - a2 || 1));
  }, to(c, r, t) {
    const L = this.len(r);
    t = Math.max(0.02, Math.min(t, L));
    const K2 = this._k(r), P = PL(c), T = P.T, o = [this._p(c, r.s)];
    for (let i = 1; i < K2.length; i++) {
      const [a2, x] = K2[i - 1], [b, y] = K2[i];
      if (a2 >= t) break;
      const q = Math.min(b, t), z = x + (y - x) * (q - a2) / (b - a2 || 1), lo = Math.min(x, z), hi = Math.max(x, z), M = [];
      for (let w = 0; w < (c.l ? 2 : 1); w++) for (let j = 0; j < P.n; j++) {
        const s = P.s[j] + w * T;
        if (s > lo + 1e-6 && s < hi - 1e-6) M.push(c.p[j % c.p.length]);
      }
      if (z < x) M.reverse();
      o.push(...M, this._p(c, z));
    }
    return o;
  } };
  const pat = (g, c, w) => {
    const t = c.ty;
    g.lineCap = "round";
    g.lineJoin = "round";
    if (nar()) return g.setLineDash([]);
    if (t === "공원") g.setLineDash([0.1, w * 2.1]);
    else if (/둘레길|트레일|언덕/.test(t)) g.setLineDash([w * 2.4, w * 2]);
    else g.setLineDash([]);
  }, way = (g, c, SX, SY) => {
    const P = PL(c), u = P.u;
    g.beginPath();
    let px = 1e9, py = 1e9;
    for (let i = 0; i < P.n; i++) {
      const x = SX(u[2 * i]), y = SY(u[2 * i + 1]);
      if (i && i < P.n - 1 && Math.abs(x - px) + Math.abs(y - py) < 1.6) continue;
      g[i ? "lineTo" : "moveTo"](x, y);
      px = x;
      py = y;
    }
  }, pts = (g, L, SX, SY) => {
    g.beginPath();
    L.forEach((q, i) => g[i ? "lineTo" : "moveTo"](SX(q[0]), SY(q[1])));
  }, line = (g, c, SX, SY, P, w, al) => {
    g.globalAlpha = al;
    way(g, c, SX, SY);
    if (c.ty === "트랙") {
      g.setLineDash([]);
      g.lineJoin = "round";
      g.strokeStyle = P.rt;
      g.lineWidth = w + 3;
      g.stroke();
      g.strokeStyle = P.h;
      g.lineWidth = Math.max(1, w - 1);
      g.stroke();
    } else {
      pat(g, c, w);
      g.strokeStyle = P.rt;
      g.lineWidth = c.ty === "공원" ? w + 0.8 : w;
      g.stroke();
    }
    g.setLineDash([]);
    g.globalAlpha = 1;
  };
  const NF = 'italic 700 18px "Barlow Condensed","Noto Sans KR",sans-serif', stp = (v) => v <= 6 ? 1 : v <= 12 ? 2 : v <= 30 ? 5 : 10, num = (g, x, y, t, P, w = 24) => {
    g.beginPath();
    w > 25 ? g.roundRect(x - w / 2, y - 12, w, 24, 12) : g.arc(x, y, 12, 0, 7);
    g.fillStyle = P.rt;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = P.h;
    g.stroke();
    g.fillStyle = P.h;
    g.font = NF;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t, x - 0.8, y + 1);
  }, dot = (g, x, y, f, P) => {
    g.beginPath();
    g.arc(x, y, 7.5, 0, 7);
    g.fillStyle = f ? P.rt : P.h;
    g.fill();
    g.lineWidth = 3.5;
    g.strokeStyle = f ? P.h : P.rt;
    g.stroke();
  }, chev = (g, x, y, a2, P, z = 6) => {
    g.save();
    g.translate(x, y);
    g.rotate(a2);
    g.beginPath();
    g.moveTo(-z * 0.7, -z);
    g.lineTo(z * 0.6, 0);
    g.lineTo(-z * 0.7, z);
    g.lineJoin = "round";
    g.lineCap = "round";
    g.strokeStyle = P.h;
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = P.rt;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
  }, lab = (g, x, y, t, P) => {
    g.font = NF;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = P.h;
    g.strokeText(t, x, y);
    g.fillStyle = P.rt;
    g.fillText(t, x, y);
  };
  const sd8 = (c, p, t) => {
    const mx = (c.b[0] + c.b[2]) / 2, my = (c.b[1] + c.b[3]) / 2;
    return Math.cos(t) * (p[0] - mx) + Math.sin(t) * (p[1] - my) < 0 ? Math.PI : 0;
  };
  let FB = null;
  const flg = (g, L, O, P) => {
    g.font = '700 13px "Noto Sans KR",sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    const D = [];
    L.forEach(([x, y, t]) => {
      const w = g.measureText(t).width + 16, h = 24, c = [];
      for (const dy of [-30, 30, -40, 40, -54, 54]) for (const dx of [0, w * 0.36, -w * 0.36, w * 0.62, -w * 0.62]) c.push([x + dx, y + dy]);
      for (const s of [-1, 1]) c.push([x + s * (w / 2 + 16), y]);
      let b = null, bs = 1e9;
      c.forEach(([X3, Y2], i) => {
        const r = [X3 - w / 2, Y2 - h / 2, X3 + w / 2, Y2 + h / 2];
        let s = i * 0.6;
        if (r[0] < FB[0] + 6 || r[1] < FB[1] + 4 || r[2] > FB[2] - 6 || r[3] > FB[3] - 4) s += 500;
        for (const [a2, q, m] of O) if (a2 > r[0] - m && a2 < r[2] + m && q > r[1] - m && q < r[3] + m) s += m > 10 ? 60 : 4;
        for (const d of D) if (d[0] < r[2] + 4 && d[2] > r[0] - 4 && d[1] < r[3] + 4 && d[3] > r[1] - 4) s += 300;
        if (s < bs) bs = s, b = r;
      });
      D.push(b);
      const X2 = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2;
      g.strokeStyle = "#1b1230";
      g.lineWidth = 2;
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(Math.max(b[0] + 8, Math.min(b[2] - 8, x)), Y);
      g.stroke();
      g.beginPath();
      g.roundRect(b[0], b[1], w, h, 8);
      g.fillStyle = "#1b1230";
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = "#fff";
      g.stroke();
      g.fillStyle = "#fff";
      g.fillText(t, X2, Y + 0.5);
    });
  };
  const one8 = (g, c, SX, SY, P, v, nh) => {
    const R2 = plan8(c, v), wide = c.ty === "트랙";
    if (FB && !wide && prt(c, v)) pts(g, c.rv ? sub(c, R2.lo, R2.hi) : sub(c, R2.s, R2.s + R2.d * R2.h), SX, SY);
    else way(g, c, SX, SY);
    g.setLineDash([]);
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = P.h;
    g.lineWidth = 11;
    g.stroke();
    const pr = prt(c, v);
    if (wide) line(g, c, SX, SY, P, 4, 1);
    else if (!pr) {
      line(g, c, SX, SY, P, 5.5, 1);
    } else {
      if (!FB) line(g, c, SX, SY, P, 3, 0.45);
      const L = c.rv ? sub(c, R2.lo, R2.hi) : sub(c, R2.s, R2.s + R2.d * R2.h);
      pts(g, L, SX, SY);
      g.strokeStyle = P.h;
      g.lineWidth = 10;
      g.stroke();
      pts(g, L, SX, SY);
      pat(g, c, 5.5);
      g.strokeStyle = P.rt;
      g.lineWidth = 5.5;
      g.stroke();
      g.setLineDash([]);
    }
    const T = [], far = (x, y, d) => T.every((q) => Math.hypot(q[0] - x, q[1] - y) > d), a2 = atk(c, R2.s), ax = SX(a2[0]), ay = SY(a2[1]);
    T.push([ax, ay]);
    let bx, by;
    if (pr) {
      const b = atk(c, R2.s + R2.d * R2.h);
      bx = SX(b[0]);
      by = SY(b[1]);
      T.push([bx, by]);
    }
    if (!nh && !(window.MP10 && MP10.on10()) && has("hill")(c) && !c.my) {
      const H = (R2.d > 0 || c.l ? c.r.cl : c.r.cr).filter((z) => z[3] >= 100);
      let big = null;
      H.forEach((z) => {
        if (!big || z[2] > big[2]) big = z;
        const A2 = z[0] * PL(c).T, B = z[1] * PL(c).T, st = 9 * (PL(c).T / Math.max(1, len(c, SX, SY)));
        g.beginPath();
        for (let k = A2; k <= B; k += st) {
          const p = atk(c, k), q = atk(c, Math.min(PL(c).T - 1e-4, k + 0.02)), t0 = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2, t = t0 + sd8(c, p, t0), x = SX(p[0]) + Math.cos(t) * 7, y = SY(p[1]) + Math.sin(t) * 7;
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t) * 8, y + Math.sin(t) * 8);
        }
        g.lineCap = "butt";
        g.strokeStyle = P.h;
        g.lineWidth = 4.5;
        g.stroke();
        g.strokeStyle = P.rt;
        g.lineWidth = 2;
        g.stroke();
      });
      if (big) {
        const K0 = (big[0] + big[1]) / 2 * PL(c).T, m = atk(c, K0), q = atk(c, Math.min(PL(c).T - 1e-4, K0 + 0.02)), t0 = Math.atan2(q[1] - m[1], q[0] - m[0]) - Math.PI / 2, t = t0 + sd8(c, m, t0), x = SX(m[0]) + Math.cos(t) * 38, y = SY(m[1]) + Math.sin(t) * 30;
        if (far(x, y, 30)) {
          lab(g, x - 18, y, `+${big[2]}m`, P);
          T.push([x, y]);
        }
      }
    }
    if (wide) {
      const u = PL(c).u, n = PL(c).n;
      let A2 = 0;
      for (let i = 0; i < n - 1; i++) A2 += u[2 * i] * u[2 * i + 3] - u[2 * i + 2] * u[2 * i + 1];
      const s = A2 < 0 ? 1 : -1, k = R2.s + PL(c).T * 0.25, p = atk(c, k), q = atk(c, k + s * 0.012);
      chev(g, SX(p[0]), SY(p[1]), Math.atan2(q[1] - p[1], q[0] - p[0]), P);
    } else {
      const st = stp(pr ? R2.h * 2 : Math.min(v, PL(c).T)), M = pr ? R2.h : Math.min(v, PL(c).T);
      for (let k = st; k < M + 1e-3; k += st) {
        const p = atk(c, R2.s + R2.d * k), x = SX(p[0]), y = SY(p[1]);
        if (!far(x, y, 28)) continue;
        T.push([x, y]);
        num(g, x, y, k, P);
      }
    }
    if (pr && R2.e > 0.05) {
      const e = atk(c, R2.d > 0 ? R2.lo : R2.hi);
      dot(g, SX(e[0]), SY(e[1]), 0, P);
    }
    if (FB) {
      const O = [...T.map((q) => [q[0], q[1], 13]), ...(FB.m || []).map((q) => [q[0], q[1], 14])], a0 = pr && c.rv ? R2.lo : 0, a1 = pr && c.rv ? R2.hi : PL(c).T;
      for (let i = 0; i <= 120; i++) {
        const p = atk(c, a0 + (a1 - a0) * Math.min(i / 120, 0.9999));
        O.push([SX(p[0]), SY(p[1]), 7]);
      }
      const B = pr ? null : c.l ? null : atk(c, PL(c).T);
      flg(g, [[ax, ay, "출발"], ...pr ? [[bx, by, "반환점"]] : B ? [[SX(B[0]), SY(B[1]), "반환점"]] : []], O, P);
      if (B) dot(g, SX(B[0]), SY(B[1]), 0, P);
    }
    if (pr) dot(g, bx, by, 0, P);
    dot(g, ax, ay, 1, P);
  }, len = (c, SX, SY) => {
    const u = PL(c).u;
    let L = 0;
    for (let i = 1; i < PL(c).n; i++) L += Math.hypot(SX(u[2 * i]) - SX(u[2 * i - 2]), SY(u[2 * i + 1]) - SY(u[2 * i - 1]));
    return L;
  };
  const mode = () => {
    const c = cur();
    return !nar() ? "r" : c.n === "cmk" ? "mk" : c.n === "rcs" ? "rc" : c.n === "find" && FT.t === "course" ? "c" : "r";
  }, pt = (c) => {
    if (c.m5) return c.m5;
    M9.cu(c);
    const u = c.u;
    let b = 0, bd = 1e18;
    for (let i = 0; i < u.length; i += 2) {
      const d = (u[i] - c.cx) ** 2 + (u[i + 1] - c.cy) ** 2;
      if (d < bd) bd = d, b = i;
    }
    return c.m5 = [u[b], u[b + 1]];
  };
  let HT = [];
  const pill = (c, x, y, t, q) => {
    const f = S.cfav.includes(c.i), b = bad8(c);
    return `<button class="c8k ${q ? "td" : ""} ${b ? "bd" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px${q ? `;--q:${hue(q)}` : ""}" ${a("mxo", COURSES.indexOf(c))} aria-label="${esc(c.n)}, ${c.ty} ${t}km${f ? ", 저장한 코스" : ""}${b ? ", " + b.r : ""}"><b>${ic(b ? "c8b" : f ? "heart" : KIC[c.ty], 16, !b && f)}<span>${t}${q ? "<small>km</small>" : ""}</span></b></button>`;
  };
  const SO8 = { 서울: [112, 36], 강원: [198, 54], 인천: [38, 70], 경기: [124, 82], 충남: [32, 124], 세종: [108, 130], 충북: [190, 126], 대전: [92, 176], 경북: [222, 168], 전북: [56, 228], 대구: [172, 214], 울산: [250, 252], 광주: [44, 282], 경남: [140, 274], 부산: [228, 298], 전남: [80, 332], 제주: [58, 380] };
  const rbox = (c, SX, SY, W = 1600, H = 1600, r = 15) => {
    const n = Math.max(2, Math.min(1600, Math.round(len(c, SX, SY) / 16))), o = [];
    for (let i = 0; i <= n; i++) {
      const p = atk(c, PL(c).T * Math.min(i / n, 0.9999)), x = SX(p[0]), y = SY(p[1]);
      if (x > -20 && x < W + 20 && y > -20 && y < H + 20) o.push([x - r, y - r, x + r, y + r]);
    }
    return o;
  };
  const cd8 = (c) => X().rkm9(c), ln8 = (c) => `${c.l ? "한 바퀴" : "왕복"} ${kc(X().rkm9(c))}km`;
  const pinC = (o) => {
    const { k, W, H, PD, me, sel } = o, SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, B = [[0, 0, W, o.top], [0, H - PD - bh8(), W, H], [W - PD - 72, H - PD - bh8() - 72, W - PD, H - PD], [PD, H - PD - bh8() - 48, PD + 160, H - PD]], P = pal();
    HT = [];
    let h = "";
    if (!J) return { paint() {
    }, B, html: "", G: [] };
    const on = sel != null ? COURSES[sel] : null;
    const vn = AT != null && at8();
    if (vn) {
      const x = SX(vn.x), y = SY(vn.y);
      B.push([x - 34, y - 46, x + 34, y + 13]);
      h += `<span class="c8k tg" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><b>대회장</b></span>`;
    }
    if (me && !S.gps8) {
      const x = SX(me.x), y = SY(me.y);
      B.push([x - 18, y - 18, x + 18, y + 18]);
    }
    if (!on && o.z < 8.2 && Q().w === "all" || !on && o.z < 8.2 && !Q().w) {
      const G = {};
      X().its().forEach((c) => {
        const g = G[c.s9] = G[c.s9] || [0, 0, 0];
        g[0]++;
        g[1] += c.cx;
        g[2] += c.cy;
      });
      const A3 = Object.entries(G).map(([s, g]) => {
        const t = s + g[0];
        return { s, n: g[0], x: SX(g[1] / g[0]), y: SY(g[2] / g[0]), w: 58 + String(g[0]).length * 9 };
      });
      const sm = o.z < 7.6 && A3.length > 12;
      if (sm) {
        const x0 = A3.reduce((s, q) => s + q.x, 0) / A3.length, mx = A3.reduce((s, q) => s + SO8[q.s][0], 0) / A3.length, T = o.top + 22, R2 = Math.min(1.25, (H - PD - bh8() - 82 - T) / 344);
        A3.forEach((q) => {
          q.x = x0 + (SO8[q.s][0] - mx) * 1.06;
          q.y = T + (SO8[q.s][1] - 36) * R2;
        });
      } else for (let z = 0; z < 60; z++) for (let i = 0; i < A3.length; i++) for (let j = 0; j < i; j++) {
        const p = A3[i], q = A3[j], dx = p.x - q.x, dy = p.y - q.y, ox = (p.w + q.w) / 2 + 12 - Math.abs(dx), oy = 46 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const m = ox / 2 * (dx < 0 ? -1 : 1);
            p.x += m;
            q.x -= m;
          } else {
            const m = oy / 2 * (dy < 0 ? -1 : 1);
            p.y += m;
            q.y -= m;
          }
        }
      }
      for (const q of A3) {
        q.x = Math.max(PD + q.w / 2 + 6, Math.min(W - PD - q.w / 2 - 6, q.x));
        h += `<button class="c8k sd" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px" ${a("mxw", "sd:" + q.s)} aria-label="${q.s} 코스 ${q.n}개"><b><em>${q.s}</em><span>${q.n}</span></b></button>`;
        B.push([q.x - q.w / 2, q.y - 17, q.x + q.w / 2, q.y + 17]);
      }
      return { paint() {
      }, B: sm ? [[0, 0, W, H]] : B, html: h, G: [] };
    }
    const D = best8(), tb = D.L[0] && o.L.includes(D.L[0].c) ? D.L[0] : null, C = [], A2 = [];
    let L = o.L;
    if (on && !L.includes(on)) L = [on, ...L];
    const mv = vn || me, n1c = vn && !on ? L.slice().sort((p, q) => X().kmn9(p, vn) - X().kmn9(q, vn))[0] : null;
    for (const c of L) {
      let p = pt(c);
      if (!on && (tb && c === tb.c || c === n1c)) {
        const w = (tb && c === tb.c ? 64 + kc(X().rkm9(c)).length * 8.5 : 42 + kc(X().rkm9(c)).length * 8.5) / 2 + 7, T = PL(c).T, ok = (q) => {
          const x2 = SX(q[0]), y2 = SY(q[1]);
          return x2 > PD + w && x2 < W - PD - w && y2 > o.top + 19 && y2 < H - PD - bh8() - 25 && !B.some((z, i) => i > 0 && z[0] < x2 + w && z[2] > x2 - w && z[1] < y2 + 23 && z[3] > y2 - 23);
        };
        if (!ok(p)) {
          const u = nearS(c, ...p)[0], Z = Array.from({ length: 41 }, (_, i) => i / 40 * T * 0.9999).sort((a2, b) => Math.abs(a2 - u) - Math.abs(b - u)).map((s) => atk(c, s)).find(ok);
          if (Z) p = Z;
          else for (const [dx, dy] of [[0, -44], [0, 44], [-w - 22, 0], [w + 22, 0], [-w - 14, -40], [w + 14, 40]]) {
            const q = [p[0] + dx / k, p[1] + dy / k];
            if (ok(q)) {
              p = q;
              break;
            }
          }
        }
      }
      const x = SX(p[0]), y = SY(p[1]);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      C.push({ c, x, y, s: tb && c === tb.c ? -1 : mv ? X().kmn9(c, mv) : 0 });
    }
    if (!on) {
      C.sort((p, q) => p.s - q.s);
      for (const q of C) {
        if (A2.length > 5) break;
        const t = kc(X().rkm9(q.c)), w = 42 + t.length * 8.5 + (tb && q.c === tb.c ? 22 : 0), b = [q.x - w / 2 - 7, q.y - 23, q.x + w / 2 + 7, q.y + 23];
        if (q.x < PD + w / 2 + 6 || q.x > W - PD - w / 2 - 6 || q.y < o.top + 18 || q.y > H - PD - bh8() - 24 || B.some((z, i) => i > 0 && z[0] < b[2] && z[2] > b[0] && z[1] < b[3] && z[3] > b[1])) continue;
        q.p = 1;
        A2.push(q);
        B.push(b);
        h += pill(q.c, q.x, q.y, t, tb && q.c === tb.c ? D.D.q : 0);
      }
    }
    const hid = (x, y) => B.some((b, i) => i > 0 && x > b[0] + 1 && x < b[2] - 1 && y > b[1] + 1 && y < b[3] - 1) || C.some((z) => z.d && Math.hypot(z.x - x, z.y - y) < 10);
    for (const q of C) if (!q.p && q.c !== on) {
      if (!on && hid(q.x, q.y)) {
        let f = 0;
        for (let d = 10; d < 80 && !f; d += 6) for (let t = 0; t < 16 && !f; t++) {
          const x = q.x + Math.cos(t * Math.PI / 8) * d, y = q.y + Math.sin(t * Math.PI / 8) * d;
          if (x > PD + 8 && x < W - PD - 8 && y > o.top + 8 && y < H - PD - bh8() - 8 && !hid(x, y)) {
            q.x = x;
            q.y = y;
            f = 1;
          }
        }
      } else if (on && B.some((b, i) => i > 3 && q.x > b[0] && q.x < b[2] && q.y > b[1] && q.y < b[3])) continue;
      q.d = 1;
      HT.push({ x: q.x - PD, y: q.y - PD, L: [q.c] });
    }
    const nl = o.z > 11.3 ? C.map((q) => q.c) : [], vv = on ? cd8(on) : 0;
    if (on) B.push(...rbox(on, SX, SY, W, H));
    return { B, html: h, G: [], paint: (g) => {
      for (const c of nl) if (c !== on) line(g, c, SX, SY, P, o.z > 13 ? 2.8 : 2.2, on ? 0.22 : tb && c === tb.c ? 1 : 0.5);
      if (!on || o.z > 10) {
        for (const q of C) if (q.d) {
          g.globalAlpha = on ? 0.4 : 1;
          g.beginPath();
          g.arc(q.x, q.y, 4, 0, 7);
          g.fillStyle = P.h;
          g.fill();
          g.lineWidth = 2;
          g.strokeStyle = P.rt;
          g.stroke();
          g.globalAlpha = 1;
        }
      }
      if (on) one8(g, on, SX, SY, P, vv);
      if (vn) dot(g, SX(vn.x), SY(vn.y), 1, P);
    } };
  };
  const pal = () => RQ.pal(), bh8 = () => (E("bar") && !E("bar").className.includes("off") ? E("bar").offsetHeight : 0) + (E("r5b") ? E("r5b").offsetHeight : 78);
  const p0 = RQ.pins, h0 = RQ.hit, u0 = RQ.ui, s0 = RQ.scr;
  RQ.pins = (o) => {
    const m = mode();
    return m === "c" ? pinC(o) : m === "mk" ? pinK(o) : m === "rc" ? pinR(o) : p0(o);
  };
  RQ.hit = (x, y) => {
    const m = mode();
    if (m === "mk") {
      tap8(x, y);
      return { L: [{}] };
    }
    if (m === "rc") return { L: [{}] };
    if (m !== "c") return h0(x, y);
    let b = null, bd = 24;
    for (const q of HT) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < bd) bd = d, b = q;
    }
    return b ? { L: b.L } : null;
  };
  RQ.ui = () => {
    const m = mode();
    return m === "c" ? ui8() : m === "mk" ? uiK() : m === "rc" ? uiR() : u0();
  };
  {
    const o = A.mxo;
    A.mxo = (i, ...z) => {
      const m = mode();
      if (m === "mk" || m === "rc") return;
      if (m === "c" && +i < 0 && Q().sel == null && !Q().s) return;
      const r = o(i, ...z);
      if (m === "c" && +i >= 0 && COURSES[+i] && COURSES[+i].km < 2) {
        X().fly(X().fitv(COURSES[+i].b, 62, 16));
        setTimeout(X().keep, 520);
      }
      return r;
    };
  }
  const frame = (top, cls = "") => `<section class="k5 rc5 cs8 ${cls}"><div id="mx" class="mx r5mx c8m"><div id="mxl"><canvas id="mxv"></canvas><div id="mxp"></div></div><div id="mxg" role="application" tabindex="0" aria-label="지도"></div><i class="r5g"></i>${top}<span class="r5os" id="mxo9">© OpenStreetMap</span><button class="r5lc" aria-label="현재 위치로" ${a("mxme")}>${ic("locate", 24)}</button><div id="r5b"></div><div id="r5p" hidden></div></div></section>`, head = (t, s = "", r = "") => `<div class="k5t r5t c8t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><span class="f1"><b>${t}</b>${s ? `<small>${s}</small>` : ""}</span>${r}</div>`;
  RQ.scr = () => {
    const m = mode();
    if (m !== "c") return s0();
    if (AT != null) return frame(head("대회장 근처 코스", esc(nmr8(RACES[AT]))), "at");
    return s0().replace('class="k5 rc5"', 'class="k5 rc5 cs8"').replace('class="mx r5mx"', 'class="mx r5mx c8m"');
  };
  const nmr8 = (x) => x.n.replace(/["“”]/g, "").replace(/^(20\d\d년?|제\s*\d+\s*회)\s*/g, "").replace(/제\s*\d+\s*회\s*/, "").replace(/ ?\((?!토|일)[^)]*\)/, "").trim();
  const nm8 = (n) => esc(n.replace(/ 구간$/, "").replace(/\s*~\s*/g, " ~ ")), em = (v, u = "km") => `<em class="r5v">${v}<small>${u}</small></em>`, sm8 = (a2, b) => `<span>${a2}</span><u><i class="ko">${b.replace(/ ?[\d.]+km$/, "")}</i>${(/ [\d.]+km$/.exec(b) || [""])[0]}</u>`, meta = (c) => sm8((bad8(c) ? bad8(c).r + ", " : "") + c.ty, `${from8()} ${ft8(far8(c))}`);
  const drop8 = () => {
    const s = Q(), K2 = kset(), C = cset(), o = [];
    K2.forEach((k) => o.push([["k", k], k, n8(K2.filter((z) => z !== k), C, s.lo, s.hi)]));
    if (s.lo || s.hi < 11) o.push([["len", "0,11"], DST.find((z) => DQ[z[0]] + "" === [s.lo, s.hi] + "")[1], n8(K2, C, 0, 11)]);
    C.forEach((k) => o.push([["x", k], CON.find((z) => z[0] === k)[1], n8(K2, C.filter((z) => z !== k), s.lo, s.hi)]));
    return o.sort((p, q) => q[2] - p[2])[0];
  };
  const put = (b, h) => {
    if (b._h !== h) {
      b._h = h;
      b.innerHTML = h;
    }
  };
  const b8 = () => {
    const m = E("mx"), e = E("bar");
    if (m) m.style.setProperty("--b8", (e && !e.className.includes("off") ? BAR9.get() : 0) + "px");
  };
  BAR9.on.push(b8);
  const ui8 = () => {
    const b = E("r5b");
    if (!b) return;
    b8();
    const s = Q(), mx = E("mx"), L = J ? X().VL() : [];
    mx.classList.toggle("sel", s.sel != null);
    let h;
    if (err) h = `<button class="c8c z0" ${a("re8")}><span class="f1"><small><span>${NOI9()}</span></small><b class="nofit">다시 시도</b></span>${ic("right", 20)}</button>${S.cmy.length ? `<button class="c8my" ${a("my8")}>내 코스</button>` : ""}`;
    else if (!J) h = '<div class="c8r"><span class="c8n e">코스 불러오는 중</span></div>';
    else if (s.sel != null) {
      const c = COURSES[s.sel], n = nm8(c.n), G9 = S.fs === "big", W9 = E("app").clientWidth - 102 - (G9 ? 30 : 42) - (kc(cd8(c)).length * 14 + (G9 ? 24 : 26)), t = tw(n, G9 ? 23 : 20) > W9, Z = G9 ? 20 : 18, [z9] = t ? fs8(n, W9, Z, 14) : [20];
      h = `<button class="c8c ${t ? "l" : ""}" ${a("c5go", s.sel)}><span class="f1"><b class="nofit"${t && z9 < Z ? ` style="font-size:${z9}px!important;letter-spacing:-.03em!important"` : ""}>${n}</b>${t ? "" : `<small>${meta(c)}</small>`}</span>${em(kc(cd8(c)))}</button>`;
    } else {
      const d = L.length ? null : drop8();
      h = d && d[2] ? `<button class="c8c z0" ${a("drp8", ...d[0])}><span class="f1"><small><span>${wn8()} 0</span></small><b class="nofit">${d[1]} 빼고 ${d[2].toLocaleString()}개</b></span>${ic("right", 20)}</button>` : `<div class="c8r"><button id="mxhb" class="c8n" ${L.length ? a("pan5c", 1) : "disabled"} aria-label="${wn8()} ${L.length}개, 목록 보기"><span>${wn8()}</span><b>${L.length.toLocaleString()}</b></button></div>`;
    }
    put(b, h);
    const hb = E("r5h");
    if (hb) {
      const on = kset().length || cset().length || s.lo || s.hi < 11, H = `<button class="ib" aria-label="검색" ${a("mxs")}>${ic("search", 24)}</button><button class="ib r5fb ${on ? "on" : ""}" aria-label="필터" aria-pressed="${!!on}" ${a("pan5c", 2)}>${ic("tune", 22)}</button>`;
      put(hb, H);
    }
    const lc = mx.querySelector(".r5lc");
    if (lc && lc._g !== S.gps8) {
      lc._g = S.gps8;
      lc.innerHTML = ic(S.gps8 ? "locoff" : "locate", 24);
    }
    panel8();
  };
  let cx_;
  const tw = (t, z) => {
    cx_ = cx_ || document.createElement("canvas").getContext("2d");
    cx_.font = `900 ${z}px ${getComputedStyle(E("app")).getPropertyValue("--disp") || '"Noto Sans KR"'},"Noto Sans KR"`;
    return cx_.measureText(t).width;
  };
  A.re8 = () => {
    again8();
    RQ.ui();
    setTimeout(() => M9.courses().then(() => {
      if (!J) return;
      if (cur().n === "rcs") {
        RQ.ui();
        RQ.fit8();
      } else if (AT != null && cur().p.at != null) {
        Q().only = RQ.nr8(+cur().p.at);
        cur().in = 0;
        re();
      }
    }), 500);
  };
  A.my8 = () => {
    A.pan5c(1);
    A.tb8(2);
  };
  A.drp8 = (k, v) => {
    k === "len" ? A.set8("len", v) : A.set8(k, v);
  };
  let pk8 = "", n40 = 40, tb8 = 0;
  const fs8 = (n, w, z, lo) => {
    const L = n.split(" ").sort((p, q) => q.length - p.length)[0];
    if (n.length < 17) {
      for (let q = z; q >= (z === 20 ? 18 : 17); q--) if (tw(n, q) * 0.98 <= w) return [q, 1];
    }
    for (let q = z; q >= lo; q--) if (tw(L, q) * 0.98 <= w) return [q, 0];
    return [lo, 0];
  }, nb8 = (n) => {
    const big = S.fs === "big", z = big ? 23 : 20, [q] = fs8(n, E("app").clientWidth - (big ? 122 : 154), z, 17);
    return `<b class="nofit"${q < z ? ` style="font-size:${q}px!important;letter-spacing:-.03em!important"` : ""}>${n}</b>`;
  };
  {
    const f = () => {
      pk8 = "";
      if (E("r5b") && J && mode() === "c") ui8();
    };
    try {
      document.fonts.ready.then(f);
      document.fonts.addEventListener("loadingdone", f);
    } catch {
    }
  }
  const nav8 = '<svg class="d3n" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 3 3 10.500l7.500 3L13.500 21z"/></svg>';
  const crow = (c, z, f = "c5go", o = {}) => {
    const bd = bad8(c), rv = c.rv, n = o.n || c.n;
    return `<li class="ac-r"><button ${a(f, COURSES.indexOf(c))}><i class="c8i q12i" style="--c:${MP10.col(c)}">${MP10.fv(c) ? ic("heart", 22, 1) : ic(KIC[c.ty === "둘레길" ? "트레일" : c.ty], 22)}</i><span class="f1">${nb8(nm8(n))}<small class="ac-s">${bd ? `<u>${bd.r}</u> ` : ""}${o.s != null ? o.s : rv ? `<span>${esc(MP10.rg(c).filter(Boolean).join(" "))}</span>` : MP10.ih(c)}</small></span>${rv ? ic("right", 20) : ""}</button>${rv ? "" : MP10.nvb(c, "ac-n")}</li>`;
  };
  const empty = (t, b, act) => `<div class="c8e"><b>${t}</b><button class="k5go" ${act}>${b}</button></div>`;
  const er8 = (f) => err ? net0(a(f || "re8")) : '<div class="c8e"><b>코스 불러오는 중</b></div>';
  const chip = (on, n, act, dis) => `<button class="${on ? "on" : ""}" aria-pressed="${!!on}" ${dis && !on ? "disabled" : ""} ${act}>${n}</button>`, grp = (t, h) => `<div class="c8g"><h2>${t}</h2><div class="c8q">${h}</div></div>`;
  const flt = () => {
    const s = Q(), K2 = kset(), C = cset(), W = X().WL(), g = GP8(), w = [["r5", "5km 이내"], ["r10", "10km 이내"], ...W.filter((z) => z[0] === "gu"), ...W.filter((z) => /^sd:/.test(z[0])).slice(0, 1), ...g ? [g] : [], ["all", "전국"]], o = w.some((z) => z[0] === s.w) || !s.w ? null : s.w.replace(/^(sd|g):/, "").split(" ").at(-1);
    return grp("지역", w.map(([k, n]) => chip(s.w === k, n, a("set8", "w", k))).join("") + chip(o, o || "다른 지역", a("sdo8"))) + grp("코스 종류", chip(!K2.length, "전체", a("set8", "k", "")) + KND.map((k) => chip(K2.includes(k), k, a("set8", "k", k), !n8([k], C, s.lo, s.hi))).join("")) + grp("거리", DST.map(([k, n]) => {
      const [l, h] = DQ[k];
      return chip(s.lo === l && s.hi === h, n, a("set8", "len", k), k !== "0,11" && !n8(K2, C, l, h));
    }).join("")) + grp("조건", CON.map(([k, n]) => chip(C.includes(k), n, a("set8", "x", k), !n8(K2, [...C, k], s.lo, s.hi))).join(""));
  }, GP8 = () => X().WL().find((z) => z[0] === "gr");
  A.sdo8 = () => sheet(`<div class="p c8s"><h2 class="h2">다른 지역</h2><div class="c8q">${SDN.map((k) => chip(Q().w === "sd:" + k, k, a("set8", "w", "sd:" + k))).join("")}</div></div>`);
  A.set8 = (k, v) => {
    const s = Q();
    s.sel = null;
    if (k === "w") {
      if ($(".sh")) closeSheet();
      s.only = null;
      s.w = v;
      X().go9(v);
    } else if (k === "len") [s.lo, s.hi] = DQ[v];
    else {
      let K2 = kset(), C = cset();
      if (k === "k") K2 = !v ? [] : K2.includes(v) ? K2.filter((z) => z !== v) : KND.filter((z) => z === v || K2.includes(z));
      else C = C.includes(v) ? C.filter((z) => z !== v) : [...C, v];
      if (K2.length === KND.length) K2 = [];
      setF(K2, C);
    }
    n40 = 40;
    pk8 = "";
    X().cnt();
    X().ask();
  };
  A.clr8 = () => {
    const s = Q();
    s.lo = 0;
    s.hi = 11;
    s.fx = [];
    pk8 = "";
    X().cnt();
    X().ask();
  };
  A.tb8 = (n) => {
    tb8 = +n;
    pk8 = "";
    n40 = 40;
    panel8();
  };
  const panel8 = () => {
    const e = E("r5p");
    if (!e) return;
    const s = Q(), N12 = window.MP10 && MP10.on10() && AT == null, L = N12 && J ? MP10[s.s === 1 && MP10.lst ? "lst" : "list"]() : X().VL();
    e.hidden = !s.s;
    E("mx").classList.toggle("pan", !!s.s);
    if (!s.s) {
      pk8 = "";
      e.innerHTML = "";
      return;
    }
    const D = day8(), key = [s.s, tb8, !!J, err, AT, s.w, L.length, L[0] && L[0].n, n40, s.fx, s.lo, s.hi, S.cfav, S.cmy.length, S.cmy.map((z) => z.n), Object.keys(S.cbad), D && D.n + D.T, place(), S.gps8, S.th, window.RG7 && RG7.w(), N12 && MP10.fk()].join();
    if (key === pk8) return;
    const nw = pk8 === "", st = e.querySelector(".r5s"), y = st && st.dataset.k === s.s + "." + tb8 ? st.scrollTop : 0;
    pk8 = key;
    let h;
    if (s.s === 2 && !J) h = `<div class="c8h"><h1>필터</h1><button class="ib r5c" aria-label="닫기" ${a("pan5c", 0)}>${ic("x", 24)}</button></div><div class="r5s" data-k="2.0">${er8()}</div>`;
    else if (s.s === 2) h = `<div class="c8h"><h1>필터</h1><button class="c8x" ${kset().length || cset().length || s.lo || s.hi < 11 ? "" : "disabled"} ${a("clr8")}>초기화</button><button class="ib r5c" aria-label="닫기" ${a("pan5c", 0)}>${ic("x", 24)}</button></div><div class="r5s" data-k="2.${tb8}">${flt()}</div><div class="r5ft"><button class="k5go" ${L.length ? "" : "disabled"} ${a("pan5c", 0)}>코스 ${L.length.toLocaleString()}개 보기</button></div>`;
    else {
      let b = "";
      if (!J && tb8 < 2) b = er8();
      else if (tb8 === 0) {
        const p = me8(), K2 = kset(), C = cset(), B0 = !N12 && AT == null && p && (!L.length || L.some((c) => X().kmn9(c, p) <= 40)) ? best8() : { L: [] }, B = { ...B0, L: B0.L.filter((z) => okA(z.c, K2, C, s.lo, s.hi)) }, M = N12 ? L : L.filter((c) => !B.L.some((z) => z.c === c)).map((c) => [p ? X().kmn9(c, p) : 0, c]).sort((p2, q) => p2[0] - q[0]).map((z) => z[1]);
        b = (B.L.length ? `<h2 class="td" style="color:${hue(B.D.q)}">오늘 ${B.D.n} ${kc(B.D.T)}km</h2><ul class="t5l">${B.L.map((z) => crow(z.c, { ...z, q: B.D.q })).join("")}</ul>` : "") + (M.length ? `${N12 ? "" : "<h2>가까운 순</h2>"}<ul class="t5l">${M.slice(0, n40).map((c) => crow(c)).join("")}</ul>${M.length > n40 ? `<button class="t5e" ${a("mor8")}>더 보기</button>` : ""}` : B.L.length ? "" : empty("코스가 없어요", "지역 바꾸기", N12 ? a("rg7") : a("pan5c", 2)));
      } else if (tb8 === 1) {
        const F = S.cfav.map(gI8).filter(Boolean).filter((c) => !c.st).reverse();
        b = F.length ? `<ul class="t5l">${F.map((c) => crow(c)).join("")}</ul>` : empty("저장한 곳이 없어요", "주변 코스 보기", a("tb8", 0));
      } else {
        const F = S.cmy.map((o) => byI.get(o.id) || my8(o)).reverse();
        b = F.length ? `<button class="k5go gh c8mk" ${a("mk8")}>${ic("plus", 20)}코스 만들기</button><ul class="t5l">${F.map((c) => crow(c)).join("")}</ul><p class="c8o">이 휴대폰에만 저장</p>` : empty("만든 코스가 없어요", "코스 만들기", a("mk8"));
      }
      const T = tb8 === 0 ? N12 ? [window.RG7 && RG7.w() !== "me" ? "추천순" : "가까운 순", null] : [wn8(), L.length] : tb8 === 1 ? ["저장한 곳", S.cfav.filter(gI8).length] : ["내 코스", S.cmy.length];
      h = `<div class="c8h"><h1>${T[0]}${T[1] != null && (J || tb8 === 2) ? `<b>${T[1].toLocaleString()}</b>` : ""}</h1>${N12 && tb8 === 0 && window.RG7 ? `<span class="c8rg">${RG7.btn()}</span>` : ""}${tb8 === 0 && nar() && AT == null && window.BP294 && BP294() ? `<button class="ib r5c" aria-label="현재 위치로" ${a("mxme")}>${ic("locate", 24)}</button>` : ""}<button class="ib r5c" aria-label="지도 보기" ${a("pan5c", 0)}>${ic("map", 24)}</button></div>${AT != null ? "" : `<div class="c8b" role="tablist">${["주변", "저장", "내 코스"].map((n, i) => `<button role="tab" aria-selected="${tb8 === i}" class="${tb8 === i ? "on" : ""}" ${a("tb8", i)}>${n}</button>`).join("")}${N12 && J && tb8 === 0 ? MP10.kbtn() : ""}</div>`}<div class="r5s" data-k="1.${tb8}">${b}</div>`;
    }
    e.innerHTML = h;
    rfit();
    const t = e.querySelector(".r5s");
    if (t) t.scrollTop = nw && s.s === 1 && ys.k === tb8 ? ys.y : y;
    if (t && s.s === 1) t.onscroll = () => {
      if (t.isConnected && t.offsetHeight) ys = { k: tb8, y: t.scrollTop };
    };
  };
  let ys = { k: 0, y: 0 };
  // 코스 줄의 설명과 이름을 한 줄에: 넘치는 줄만 한 단계, 그래도 넘치면 두 단계 줄인다(496)
  const rfit = () => {
    if (!nar() || S.fs === "big" || (document.getElementById("app") || {}).dataset.fs === "big") return;
    let T = [...document.querySelectorAll("#app li.ac-r")].filter((r) => !r.dataset.f9);
    for (const k of ["s1", "s2"]) {
      if (!T.length) return;
      const L = T.map((r) => [r, r.querySelector(".ac-s"), r.querySelector("b.nofit")]).map(([r, s, n]) => [r, s && s.offsetHeight > 27, n && n.offsetHeight > 34]);
      for (const [r, s, n] of L) {
        r.dataset.f9 = 1;
        if (s) r.classList.add("d" + k);
        if (n) {
          r.classList.add("n" + k);
          r.querySelector("b.nofit").removeAttribute("style"); // 이름마다 따로 넣은 크기보다 먼저
        }
      }
      T = L.filter((x) => x[1] || x[2]).map((x) => x[0]);
    }
  };
  {
    let w = 0, q = 0;
    const go = () => q || (q = requestAnimationFrame(() => {
      q = 0;
      rfit();
    }));
    new MutationObserver((M) => M.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches("li.ac-r") || n.querySelector("li.ac-r")))) && go()).observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
    addEventListener("resize", () => {
      if (w === innerWidth) return;
      w = innerWidth;
      document.querySelectorAll("#app li.ac-r[data-f9]").forEach((r) => {
        delete r.dataset.f9;
        r.classList.remove("ds1", "ds2", "ns1", "ns2");
      });
      go();
    });
    document.fonts && document.fonts.ready.then(go);
  }
  { // 아래 막대의 「대회 코스」나 「코스」를 한 번 더 눌러도 같은 목록(496: 예전 목록이 나오던 것)
    const o = RC5.kick;
    RC5.kick = () => {
      if (mode() !== "c") return o();
      pk8 = "";
      panel8();
    };
    window.C8K = () => { // 종류를 바꾸면 목록을 맨 위부터
      const e = E("r5p") && E("r5p").querySelector('.r5s[data-k^="1."]');
      if (e) e.scrollTop = 0;
      ys = { k: 0, y: 0 };
    };
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest('#r5p .r5s[data-k^="1."]');
    if (t && t.onscroll) ys = { k: tb8, y: t.scrollTop };
  }, true);
  A.mor8 = () => {
    n40 += 40;
    panel8();
  };
  {
    const o = A.pan5c;
    A.pan5c = (k) => {
      if (mode() !== "c") return o(k);
      const s = Q();
      k = +k;
      if (s.sel != null) A.mxo(-1);
      s.s = s.s === k ? 0 : k;
      if (s.s !== 1 && AT == null) s.only = null;
      if (k === 1 && s.s) ys = { k: 0, y: 0 }, tb8 = 0;
      pk8 = "";
      n40 = 40;
      X().cnt();
    };
  }
  {
    const o = A.mxme;
    A.mxme = () => {
      if (!nar() || mode() === "r") return o();
      if (S.gps8 === 1) return dlg(`<b class="s20">위치를 켤까요?</b><div class="row" style="margin-top:20px"><button class="btn gh" ${a("close")}>아니요</button><button class="btn" ${a("gon8")}>켜기</button></div>`);
      if (S.gps8 === 2) return dlg(`<b class="s20">위치 권한이 꺼져 있어요</b><div class="row" style="margin-top:20px"><button class="btn gh" ${a("gof8")}>동네 검색</button><button class="btn" ${a("gon8")}>설정 열기</button></div>`);
      const p = X().me();
      if (AT != null && mode() === "c") return fitV();
      if (mode() !== "c") {
        return p && X().fly({ x: p.x, y: p.y, z: Math.max(14, X().M.z) });
      }
      o();
    };
  }
  A.gon8 = () => {
    S.gps8 = 0;
    save();
    closeSheet();
    re();
    setTimeout(() => A.mxme(), 200);
  };
  A.gof8 = () => {
    closeSheet();
    A.mxs();
  };
  A.c5go = (i) => go("crs", { i: +i });
  A.c7ph = () => {
    const e = E("c7ph");
    e && e.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const oC = R.crs, oM = Mn.crs, row = (b, s, r, act) => `<li><button ${act}><span class="f1"><b>${b}</b>${s ? `<small>${s}</small>` : ""}</span>${r}</button></li>`;
  const FI8 = { w: '<svg width="18" height="18" viewBox="-11 -11 22 22" aria-hidden="true"><rect x="-10" y="-10" width="20" height="20" rx="6" fill="#3b4a63" stroke="#fff" stroke-width="1.6"/><g fill="#fff"><circle cx="-4" cy="-5" r="1.9"/><rect x="-6" y="-2.4" width="4" height="8" rx="1"/><circle cx="4" cy="-5" r="1.9"/><path d="M4-2.6L7 3H5.4v2.8H2.600V3H1z"/></g></svg>', u: '<svg width="18" height="18" viewBox="-11 -11 22 22" aria-hidden="true"><rect x="-10" y="-10" width="20" height="20" rx="6" fill="#b02a12" stroke="#fff" stroke-width="1.6"/><path d="M-6 5.500H6V-5.500z" fill="#fff"/></svg>' }, thm = (c, big) => {
    const o = c.my || !window.PC7 ? null : MP10.phi(c);
    return o && PC7.big(o) ? [PC7.big(o), PC7.cr(o) || []] : null;
  }, up8 = (c) => { // 오르막 몇 m. 휴대폰과 PC가 같은 셈을 쓴다(386)
    const u = c.r && !c.my && !c.pl && !nl8(c) ? Math.round(c.r.uk * X().rkm9(c)) : 0; // uk 는 1km 에 오르는 높이, rkm9 는 이미 왕복 거리라 또 두 배 하지 않는다(568)
    return u >= 10 ? u : 0;
  }, nl8 = (c) => (c.l || /공원|호수/.test(c.ty)) && !!J && (J.nk || []).includes(c.i), ftL = (c) => {
    const o = [], k = c.my ? 0 : MP10.wc(c);
    if (k) o.push(["w", k === true ? "화장실" : `화장실 ${k}곳`]);
    const u = up8(c);
    if (u) o.push(["u", `${c.l ? "" : "왕복 "}오르막 ${u}m`]);
    if (c.my && c.sl) o.push(["", "길 없는 구간 포함"]);
    return o;
  }, ner8 = (c) => {
    if (c.my) return [];
    const R2 = c.R || c, cx = c.cx, cy = c.cy, o = [];
    for (const z of M9.cl || []) {
      if (z === R2 || z === c || z.my || bad8(z)) continue;
      if (z.rv) {
        if (z.st || !z.ml) continue;
        let b = null, m = 6 * M9.kmu(37);
        for (const q of MP10.pls(z)) {
          const d = Math.hypot(q.u9[0] - cx, q.u9[1] - cy);
          if (d < m) m = d, b = q;
        }
        if (b) o.push([m, b]);
      } else {
        const d = Math.hypot(z.cx - cx, z.cy - cy);
        if (d < 6 * M9.kmu(37)) o.push([d, z]);
      }
    }
    return o.sort((p, q) => p[0] - q[0]).slice(0, 4).map((z) => z[1]).sort((p, q) => MP10.far(p) - MP10.far(q));
  }, hrt = (c, i) => c.my || c.rv ? "" : ((f) => `<button class="ib c8f ${f ? "on" : ""}" aria-label="저장" aria-pressed="${f}" ${a("fav8", i)}>${ic("heart", 24, f)}</button>`)(MP10.fv(c)), wai = (c) => `<section class="k5 st5 wk5 t5 rc5c c8p ac-p">${head("")}${err || c.er9 ? net0(a("re9")) : '<div class="c8e"><b>코스 불러오는 중</b></div>'}</section>`, mapb = (act, lb) => `<div class="ac-map"><${act ? `button aria-label="${lb}" ${act}` : "div"} class="ac-cv"><canvas id="mxcv"></canvas></${act ? "button" : "div"}><div id="ac-pn"></div></div>`, fig = (c, t) => t ? `<figure class="c7ph ${t[1][1] === "KOGL Type 3" ? "k3" : ""}" id="c7ph"><img src="${t[0]}" alt="${esc(c.n)}" loading="lazy"><figcaption>${t[1][0] ? "사진 " + esc(t[1][0]) : ""}</figcaption></figure>` : "";
  let rn8 = 30;
  A.ac9m = () => {
    rn8 += 30;
    keepY(re);
  };
  const far9 = (c) => {
    const b = c.B;
    return c.sds && c.sds.size > 1 || b && Math.max(b[2] - b[0], b[3] - b[1]) > 15 * M9.kmu(37);
  }, R_rv = (c, p) => {
    const L = MP10.all9(c), t = (q) => q.pl === 1 ? q.n : q.lb || q.n;
    return `<section class="k5 st5 wk5 t5 rc5c c8p ac-p rv">${head("")}<div class="ac-a">${mapb("", "")}<div class="ac-h"><span class="f1"><h2 class="nofit">${nm8(c.n)}</h2><p class="ac-t">${esc([c.ty, !far9(c) && MP10.rg(c).filter(Boolean).join(" ")].filter(Boolean).join(", "))}</p></span></div></div>
<ul class="t5l">${L.slice(0, rn8).map((q) => crow(q, null, "c5go", { n: t(q), s: `<b>${esc(MP10.whr(q))}</b>` })).join("")}</ul>${L.length > rn8 ? `<button class="t5e" ${a("ac9m")}>더 보기</button>` : ""}</section>`;
  };
  R.crs = (p) => {
    const c = COURSES[p.i];
    if (nar() && !c) return `<section class="k5 st5 wk5 t5 rc5c c8p ac-p">${head("")}${J && p.no9 ? '<div class="c8e"><b>코스 정보 없음</b></div>' : er8("re9")}</section>`;
    if (!nar() || !c) return oC(p);
    if ((!J || c.st || (c.R || c).st) && !c.my) return wai(c);
    if (!c.my && !c.pl && !M9.cl.includes(c)) {
      const q = M9.cl.find((z2) => z2.n === c.n);
      if (q) {
        p.i = COURSES.indexOf(q);
        return R.crs(p);
      }
      const w = MP10.pn(c.n);
      if (w) {
        p.i = COURSES.indexOf(w);
        return R.crs(p);
      }
    }
    if (!c.pl && !c.ty) {
      c.t9 = c.t9 || (c.lt ? 2 : 0) | (c.wc ? 4 : 0);
      prep(c, null, J.k[c.i]);
    }
    if (!c.pl) M9.cu(c);
    if (c.rv) return R_rv(c, p);
    const i = +p.i, bd = bad8(c), t = thm(c), F = ftL(c), near = ner8(c), up = c.r && !c.my && !c.pl && !nl8(c) ? c.r.uk * X().rkm9(c) : 0, l = MP10.lap(c), n = nm8(c.n), W = E("app").clientWidth - 40 - (t ? 96 : 0), [z] = fs8(c.n, W, S.fs === "big" ? 34 : 32, 20);
    return `<section class="k5 st5 wk5 t5 rc5c c8p ac-p">${head("", "", hrt(c, i))}<div class="ac-a">${mapb(c.my ? "" : a("mxsee", i), "지도에서 보기")}<div class="ac-h"><span class="f1">${bd ? `<span class="c8bd">${ic("c8b", 16)}${bd.r}</span>` : ""}<h2 class="nofit" style="font-size:${z}px!important">${n}</h2>${c.lb ? `<p class="ac-l">${esc(c.lb)}</p>` : ""}<p class="ac-t">${esc([c.pl === 1 ? c.R.n : c.ty, MP10.rg(c).filter(Boolean).join(" "), l && `${l[0]} ${l[1]}km`].filter(Boolean).join(", "))}</p>${F.length ? `<p class="ac-w">` : ""}${F.map(([k, q]) => `<span>${k ? FI8[k] : ""}${q}</span>`).join("")}${F.length ? "</p>" : ""}</span>${t ? `<button class="ac-th ${t[1][1] === "KOGL Type 3" ? "k3" : ""}" aria-label="사진" ${a("c7ph")}><img src="${t[0]}" alt=""></button>` : ""}</div></div>
${fig(c, t)}<ul class="t5l">${c.pl ? row(esc(c.R.n) + "의 다른 곳", "", ic("right", 20), a("c5go", COURSES.indexOf(c.R))) : ""}${c.my ? row("이름 변경", "", ic("right", 20), a("ren8", i)) + row("코스 삭제", "", ic("right", 20), a("del8", i)) : row("이 코스로 정모 만들기".replace("이 코스로", c.pl ? "여기서" : "이 코스로"), "", ic("right", 20), a("cjm", i)) + (bd ? row("신고 취소", bd.r, ic("right", 20), a("unb8", i)) : row("길 막힘 신고", "", ic("right", 20), a("bad8", i)))}</ul>
${up >= 20 ? `<h2>${c.l ? "한 바퀴" : "왕복"} 오르막 ${Math.round(up)}m</h2><div class="c8up">${prof(c)}</div>` : ""}${near.length ? `<h2>가까운 다른 코스</h2><ul class="t5l">${near.map((z2) => crow(z2)).join("")}</ul>` : ""}<div class="ac-f"><b>${esc(MP10.whr(c))}</b>${MP10.nvb(c, "ac-n")}</div></section>`;
  };
  const prof = (c) => {
    const z = c.r.z, n = z.length, lo = Math.min(...z), hi = Math.max(...z), W = 320, H = 84, s = Math.max(20, hi - lo), P = z.map((v, i) => [(i / (n - 1) * W).toFixed(1), (H - 4 - (v - lo) / s * (H - 14)).toFixed(1)].join(" "));
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H}L${P.join("L")}L${W} ${H}z"/></svg>`;
  };
  A.re9 = () => {
    again8();
    {
      const c = COURSES[(cur().p || {}).i];
      if (c) c.er9 = 0;
    }
    re();
    setTimeout(() => M9.courses().then(() => cur().n === "crs" && re()), 500);
  };
  const keepY = (f) => {
    const y = view().querySelector(".rc5c"), t = y ? y.scrollTop : 0, w = view().scrollTop;
    f();
    const z = view().querySelector(".rc5c");
    if (z) z.scrollTop = t;
    view().scrollTop = w;
  };
  A.fav8 = (i) => {
    const c = COURSES[+i], id = fi8(c), o = S.cfav.slice(), on = o.includes(id);
    if (!on && o.length >= 500) return toast("최대 500개까지 저장할 수 있어요", null, ["저장한 곳", () => {
      A.tab8(1);
    }]);
    S.cfav = on ? o.filter((z) => z !== id) : [...o, id];
    save();
    keepY(re);
    toast(on ? "저장을 취소했어요" : "저장했어요", () => {
      S.cfav = o;
      save();
    });
  };
  A.tab8 = (n) => {
    stack.length = 1;
    tabgo("find", "find", { t: "course" });
    Q().sel = null;
    Q().s = 1;
    tb8 = +n;
    pk8 = "";
    X().cnt();
  };
  let br = "공사";
  A.bad8 = (i) => {
    br = "공사";
    bsh(i);
  };
  const bsh = (i) => sheet(`<div class="p c8s"><h2 class="h2">길 막힘 신고</h2><div class="c8q">${["공사", "통제", "침수", "길 없음"].map((t) => chip(br === t, t, a("br8", i, t))).join("")}</div><button class="k5go" ${a("snd8", i)}>메일로 신고</button></div>`);
  A.br8 = (i, t) => {
    br = t;
    document.querySelectorAll(".c8s .c8q button").forEach((b) => {
      const o = b.textContent === t;
      b.classList.toggle("on", o);
      b.setAttribute("aria-pressed", o);
    });
  };
  A.snd8 = (i) => {
    const c = COURSES[+i];
    S.cbad[fi8(c)] = { r: br === "공사" ? "공사 중" : br === "통제" ? "통제 중" : br === "침수" ? "침수" : "길 없음", d: TODAY };
    save();
    closeSheet();
    keepY(re);
    toast("추천에서 제외했어요", () => {
      delete S.cbad[fi8(c)];
      save();
    });
  };
  A.unb8 = (i) => {
    const c = COURSES[+i], o = S.cbad[fi8(c)];
    delete S.cbad[fi8(c)];
    save();
    keepY(re);
    toast("신고를 취소했어요", () => {
      S.cbad[fi8(c)] = o;
      save();
    });
  };
  const nmS = (t, v, act) => sheet(`<div class="p c8s"><h2 class="h2">${t}</h2><input id="c8nm" maxlength="20" value="${esc(v)}" aria-label="코스 이름" autocomplete="off"><button class="k5go" ${act}>저장</button></div>`);
  A.ren8 = (i) => nmS("코스 이름", COURSES[+i].n, a("rnm8", i));
  A.rnm8 = (i) => {
    const c = COURSES[+i], o = S.cmy.find((z) => z.id === c.i), v = E("c8nm").value.trim(), b = o.n;
    if (!v) return E("c8nm").focus();
    o.n = c.n = v;
    save();
    closeSheet();
    keepY(re);
    toast("이름을 변경했어요", () => {
      o.n = c.n = b;
      save();
    });
  };
  A.del8 = (i) => {
    const c = COURSES[+i], o = S.cmy.slice(), L = [];
    for (const k in Plan.d) for (const x of Plan.d[k]) if (x.crs === +i && !x.done) {
      L.push(x);
      delete x.crs;
    }
    S.cmy = o.filter((z) => z.id !== c.i);
    save();
    Plan.save();
    back();
    setTimeout(() => {
      pk8 = "";
      if (E("r5p")) X().cnt();
      toast("코스를 삭제했어요", () => {
        S.cmy = o;
        L.forEach((x) => x.crs = +i);
        save();
        Plan.save();
        pk8 = "";
      });
    }, 80);
  };
  Mn.crs = (v, p) => {
    const c = COURSES[p.i];
    if (nar() && !c) {
      const b2 = E("bar");
      if (b2 && !cur().full) b2.className = "";
      if (!p.no9) M9.courses().then(() => {
        if (cur().n !== "crs" || cur().p !== p) return;
        if (J) p.no9 = 1;
        re();
      });
      return;
    }
    if (!nar() || !c) return oM(v, p);
    {
      const b2 = E("bar");
      if (b2 && !cur().full) b2.className = "";
      v.style.setProperty("--b9", (b2 && !b2.className ? b2.offsetHeight : 0) + "px");
      v.style.setProperty("--v9", v.clientHeight + "px");
    }
    const S8 = v.querySelector(".c8p");
    if (S8) {
      const f2 = () => S8.classList.toggle("sc", S8.scrollTop > 40);
      S8.addEventListener("scroll", f2, { passive: true });
      setTimeout(f2, 0);
    }
    if ((!J || c.st || (c.R || c).st) && !c.my) {
      M9.courses().then(() => {
        if (cur().n !== "crs" || !J || COURSES[cur().p.i] !== c) return;
        const q = c.R || c;
        if (!q.st) re();
        else if (!c.er9) {
          c.er9 = 1;
          re();
        }
      });
      return;
    }
    const cv = E("mxcv");
    if (!cv) return;
    const w = cv.clientWidth, h = cv.clientHeight, rv = c.rv, t = (v.querySelector(".c8t") || { offsetHeight: 56 }).offsetHeight;
    let b = c.b, z;
    if (rv) b = c.ml.reduce((b2, q) => [Math.min(b2[0], q.b[0]), Math.min(b2[1], q.b[1]), Math.max(b2[2], q.b[2]), Math.max(b2[3], q.b[3])], [1e12, 1e12, -1e12, -1e12]);
    if (c.pl) {
      const k2 = 1.1 * M9.kmu(37.5);
      b = [c.u9[0] - k2, c.u9[1] - k2 * 0.8, c.u9[0] + k2, c.u9[1] + k2 * 0.8];
    }
    const pt2 = rv || !c.pl ? 52 : 24, pb = rv ? 20 : 24;
    z = Math.min(17.2, 15 + Math.log2(Math.min((w - (rv ? 56 : 48)) / Math.max(20, b[2] - b[0]), (h - t - pt2 - pb) / Math.max(20, b[3] - b[1]))));
    const k = 2 ** (z - 15), V = { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 + (h / 2 - (t + pt2 + h - pb) / 2) / k, z, w, h }, SX = (x) => (x - V.x) * k + w / 2, SY = (y) => (y - V.y) * k + h / 2, R1 = c.R || c, L = R1.ml && (rv || c.pl) ? [...R1.sm || [], ...R1.ml.map((q) => q.u)] : [c.l ? [...c.u, c.u[0], c.u[1]] : c.u], C1 = MP10.col(c);
    const pn = E("ac-pn");
    let BX = [];
    if (rv && pn) {
      const B = [], q0 = (x0, y0, x1, y1) => {
        if (B.some((b2) => x0 < b2[2] && x1 > b2[0] && y0 < b2[3] && y1 > b2[1])) return 0;
        return 1;
      }, big = S.fs === "big", fz = big ? 16 : 13;
      cx_ = cx_ || document.createElement("canvas").getContext("2d");
      cx_.font = `700 ${fz}px "Noto Sans KR"`;
      const H = [], m = MP10.org(), mz = m && !S.gps8 ? [SX(m.x), SY(m.y)] : null;
      for (const q of MP10.all9(c)) {
        const x = SX(q.u9[0]), y = SY(q.u9[1]);
        if (x < 18 || x > w - 18 || y < t + 30 || y > h - 4 || !q0(x - 14, y - 38, x + 14, y)) continue;
        const n = q.pl === 1 ? q.n : q.lb.replace(/ 쪽$/, ""), W = n ? cx_.measureText(n).width + 4 : 0;
        let s = "";
        B.push([x - 15, y - 40, x + 15, y + 1]);
        if (n) for (const [a2, x0] of [["r", x + 15], ["l", x - 15 - W]]) {
          if (x0 < 6 || x0 + W > w - 6 || !q0(x0, y - 35, x0 + W, y - 35 + fz + 6)) continue;
          s = a2;
          B.push([x0 - 3, y - 36, x0 + W + 3, y - 34 + fz + 6]);
          break;
        }
        H.push([x, y, q, s, n]);
      }
      BX = B;
      pn.innerHTML = H.reverse().map(([x, y, q, s, n], j) => `<button class="ac-pin ${s}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${C1};font-size:${fz}px!important" aria-label="${esc(n || q.n)}" ${a("c5go", COURSES.indexOf(q))}><svg width="28" height="38" viewBox="-15 -41 30 42" aria-hidden="true"><path d="M0 0C-4-9-14-14-14-26a14 14 0 0 1 28 0C14-14 4-9 0 0z" fill="${C1}" stroke="#fff" stroke-width="2.4"/><circle cy="-26" r="5" fill="#fff"/></svg>${s ? `<span>${esc(n)}</span>` : ""}</button>`).join("");
    }
    const f = () => {
      if (!cv.isConnected) return;
      const m = X().me(), mx = m && !S.gps8 ? [SX(m.x), SY(m.y)] : null, p9 = rv ? null : MP10.pt(c, MP10.org()), sp = p9 ? [SX(p9[0]), SY(p9[1])] : null, MK = rv || c.my ? [] : MP10.marks([c], SX, SY, z, (x, y) => x > 14 && x < w - 14 && y > t + 12 && y < h - 12 && !(sp && Math.abs(x - sp[0]) < 28 && y > sp[1] - 54 && y < sp[1] + 14)), RB = [];
      for (const u of L) {
        let lx = 1e9, ly = 1e9;
        for (let i = 0; i < u.length; i += 2) {
          const x = SX(u[i]), y = SY(u[i + 1]);
          if (x < -9 || x > w + 9 || y < -9 || y > h + 9 || Math.hypot(x - lx, y - ly) < 14) continue;
          lx = x;
          ly = y;
          RB.push([x - 7, y - 7, x + 7, y + 7]);
        }
      }
      M9.draw(cv, V, { P: pal(), vx: [0, w], me: mx && mx[1] > t && mx[1] < h ? [m.x, m.y, m.g] : null, mk: { paint: (g) => {
        const st = (c1, W) => {
          g.strokeStyle = c1;
          g.lineWidth = W;
          g.beginPath();
          for (const u of L) for (let i = 0; i < u.length; i += 2) g[i ? "lineTo" : "moveTo"](SX(u[i]), SY(u[i + 1]));
          g.stroke();
        };
        g.lineCap = g.lineJoin = "round";
        g.setLineDash([]);
        const wd2 = rv ? 5 : 6;
        st("#fff", wd2 + 4);
        st(C1, wd2);
        for (const q of MK) MP10.badge(g, q[0], q[1], q[2]);
        if (sp) MP10.pin(g, sp[0], sp[1], C1, 1.25);
      } }, box: [[0, 0, w, t + 4], ...BX, ...sp ? [[sp[0] - 20, sp[1] - 54, sp[0] + 20, sp[1] + 4]] : [], ...MK.map((q) => [q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14]), ...RB, ...mx ? [[mx[0] - 18, mx[1] - 18, mx[0] + 18, mx[1] + 18]] : []] });
      if (M9.need(V)) setTimeout(f, 120);
    };
    Promise.all([M9.load(), M9.dongs(), document.fonts && document.fonts.load(NF, "1")]).then(f);
    if (p.hb && !cur().stay) cur().stay = () => {
      setTimeout(() => A.hub(), 60);
      return false;
    };
  };
  document.addEventListener("click", (e) => {
    const q = e.target.closest && e.target.closest(".p9-cr");
    if (!q || !nar()) return;
    const n = q.textContent.trim(), i = COURSES.findIndex((c) => c.n === n);
    if (i < 0) return;
    e.stopPropagation();
    e.preventDefault();
    closeSheet();
    go("crs", { i, hb: 1 });
  }, true);
  let K = null, ST = {};
  const stash = (k) => {
    const M = X().M;
    if (!ST[k] && M.z) ST[k] = { x: M.x, y: M.y, z: M.z };
  }, kp = () => K = K || S.cdr || { p: [], l: false };
  const seg8 = (A2, B) => {
    let b = null;
    for (const c of M9.cl || []) {
      const m = 60 * M9.kmu(37) / 1e3;
      if (c.b[0] - m > Math.min(A2[0], B[0]) || c.b[2] + m < Math.max(A2[0], B[0]) || c.b[1] - m > Math.min(A2[1], B[1]) || c.b[3] + m < Math.max(A2[1], B[1])) continue;
      if (c.jn) continue;
      const [s, d] = nearS(c, ...A2), [t, e] = nearS(c, ...B);
      if (d > 0.04 || e > 0.04) continue;
      if (!b || d + e < b.e) b = { e: d + e, c, s, t };
    }
    if (b) {
      const { c, s, t } = b, T = PL(c).T;
      let L = sub(c, s, t);
      if (c.l && Math.abs(t - s) > T / 2) {
        const lo = Math.min(s, t), hi = Math.max(s, t), R2 = [...sub(c, hi, T), ...sub(c, 0, lo)];
        L = s > t ? R2 : R2.reverse();
      }
      return { L: [A2, ...L, B], s: 0 };
    }
    return { L: [A2, B], s: 1 };
  };
  const path8 = () => {
    const k = kp(), P = k.p, o = [];
    let st = 0;
    const add = (A2, B) => {
      const r = seg8(A2, B);
      st += r.s;
      o.push(...o.length ? r.L.slice(1) : r.L);
    };
    for (let i = 1; i < P.length; i++) add(P[i - 1], P[i]);
    if (k.l && P.length > 2) add(P.at(-1), P[0]);
    const u = M9.kmu(37.5), lk = P.length ? M9.kmu(LA(P[0][1])) : u;
    let d = 0;
    for (let i = 1; i < o.length; i++) d += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]) / lk;
    return { L: o, st, km: d };
  }, LA = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / M9.U))) * 180 / Math.PI, LO = (x) => x / M9.U * 360 - 180;
  let pc8 = null;
  const chg = () => {
    pc8 = null;
    S.cdr = K;
    save();
    X().ask();
    uiK();
  }, cp8 = () => pc8 || (pc8 = path8());
  const tap8 = (x, y) => {
    const M = X().M, k = 2 ** (M.z - 15);
    if (y < E("mx").querySelector(".r5t").offsetHeight || y > M.h - bh8()) return;
    if (kp().p.length >= 200) return toast("최대 200개까지 찍을 수 있어요");
    K.p.push([M.x + (x - M.w / 2) / k, M.y + (y - M.h / 2) / k]);
    chg();
  };
  A.un8 = () => {
    const k = kp();
    k.p.pop();
    if (k.p.length < 3) k.l = false;
    chg();
  };
  A.lp8 = (v) => {
    kp().l = v === "1";
    chg();
  };
  A.mk8 = () => {
    if (S.cmy.length >= 50) return toast("최대 50개까지 만들 수 있어요");
    stash("course");
    go("cmk", {}, { full: 1 });
  };
  R.cmk = () => frame(head("코스 만들기"), "mk");
  Mn.cmk = (v) => {
    const fr = !cur().in;
    cur().in = 1;
    Mn.find(v);
    M9.courses().then(() => {
      if (cur().n !== "cmk") return;
      pc8 = null;
      uiK();
      if (fr) setTimeout(() => {
        if (cur().n !== "cmk") return;
        const P = kp().p, p = X().me();
        if (P.length > 1) {
          const b = P.reduce((b2, q) => [Math.min(b2[0], q[0]), Math.min(b2[1], q[1]), Math.max(b2[2], q[0]), Math.max(b2[3], q[1])], [1e12, 1e12, 0, 0]);
          X().fly(X().fitv(b, 40, 16));
        } else p && X().fly({ x: p.x, y: p.y + 60 / 2 ** -0.6, z: 14.4 });
      }, 90);
      X().ask();
    });
  };
  const uiK = () => {
    const b = E("r5b");
    if (!b || cur().n !== "cmk") return;
    const k = kp(), r = k.p.length > 1 ? cp8() : { km: 0, st: 0 }, v = k.l ? r.km : r.km * 2, n = k.p.length;
    put(b, `<div class="c8mkp"><div class="c8kr"><h1>${v ? v < 10 ? v.toFixed(1) : Math.round(v) : 0}<small>km</small></h1><span>${r.st ? "길 없는 구간 포함" : ""}</span></div><div class="c8q c8q2">${n < 2 ? "<button disabled>왕복</button><button disabled>한 바퀴</button>" : chip(!k.l, "왕복", a("lp8", 0)) + chip(k.l, "한 바퀴", a("lp8", 1), n < 3)}</div><div class="r5ft"><button class="k5go gh" ${n ? "" : "disabled"} ${a("un8")}>실행 취소</button><button class="k5go" ${n > 1 && v >= 0.1 ? "" : "disabled"} ${a("sv8")}>저장</button></div></div>`);
    h8();
  };
  const h8 = () => {
    const m = E("mx"), b = E("r5b");
    if (m && b) m.style.setProperty("--h8", b.offsetHeight + "px");
  };
  const f8 = Mn.mxfind;
  Mn.mxfind = (v, ...z) => {
    if (!nar() || FT.t !== "course") return f8(v, ...z);
    const e = E("mxfq"), b = E("mxfr");
    e.closest(".mxf").classList.add("c8fd", "cs8");
    const pl = (i, n, s, act) => `<li><button ${act}><i class="c8i">${ic(i, 22)}</i><span class="f1"><b>${n}</b><small><span>${s}</span></small></span></button></li>`, q8 = (t) => t.replace(/\s/g, ""), dr = () => {
      if (!E("mxfr")) return;
      if (!J) {
        b.innerHTML = er8("rs8");
        return;
      }
      const t = q8(e.value);
      if (!t) {
        b.innerHTML = `<h2>가까운 코스</h2><ul class="t5l">${M9.cl.filter((c) => !c.my && !(c.rv && !c.ml)).map((c) => c.rv ? MP10.ent(c, MP10.org()) : c).map((c) => [MP10.far(c), c]).sort((p, q) => p[0] - q[0]).slice(0, 8).map((z2) => crow(z2[1], 0, "ac9g")).join("")}</ul>`;
        return;
      }
      const o = [], K2 = Object.keys(M9.bs.j.x);
      SDN.filter((k) => k.startsWith(t)).forEach((k) => o.push(pl("map", k, "시도", a("mxgo", "sd:" + k))));
      K2.filter((k) => k.split(" ").slice(1).some((p) => p.startsWith(t))).slice(0, 6).forEach((k) => o.push(pl("map", k.split(" ").slice(1).join(" "), k.split(" ")[0], a("mxgo", "g:" + k))));
      M9.dd.filter((d) => d[0].startsWith(t)).slice(0, 4).forEach((d) => o.push(pl("pin", d[0], K2[d[1]], a("mxgd", d[2], d[3]))));
      const N = MP10.pn, C = [...M9.cl, ...MP10.RA().filter((c) => c.st)].filter((c) => q8(c.n).includes(t)).map((c) => [q8(c.n) === t ? 0 : q8(c.n).startsWith(t) ? 1 : 2, c.rv ? 0 : 1, c.jn ? 0 : 1, c.st ? 1e3 : far8(c), c]).sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]).slice(0, 30).map((z2) => z2[4]), E9 = C[0] && C[0].rv && q8(C[0].n) === t ? C[0] : null, H = E9 && !E9.st ? E9 : null, G9 = E9 && E9.st && E9.g266 !== 2 ? (E9.g266 || (E9.g266 = 1, MP10.get(E9).catch(() => {
      }).then(() => {
        if (E9.st) E9.g266 = 2;
        dr();
      })), 1) : 0, U = H ? MP10.all9(H).slice(0, 12) : [], P8 = [];
      for (const c of MP10.RA()) if (c !== H && !c.st) {
        for (const q of c.P0 || []) if (!q[0] && q8(q[1]).includes(t)) P8.push(MP10.pls(c).find((z2) => z2.n === q[1]));
      }
      const D8 = new Set(U.map((q) => q8(q.n)));
      if (G9) return;
      const X6 = H && (() => {
        const n6 = (q) => q8(String(q.lb || q.n)).replace(/쪽$/, ""), R6 = C[0].n ? q8(C[0].n) : "", xy = (q) => q.u9 || [q.cx, q.cy], K6 = 0.3 * M9.kmu(37), L = [...U, ...P8.filter((q) => q && !D8.has(q8(q.n))), ...C.slice(1).filter((c) => !D8.has(q8(c.n)))].map((q, i) => [q.st ? 1e6 + i : MP10.far(q), q]).sort((p, q) => p[0] - q[0]).map((z2) => z2[1]), o6 = [];
        for (const q of L) {
          const a2 = n6(q), j = q.st ? -1 : o6.findIndex((z2) => {
            if (z2.st) return 0;
            const b2 = n6(z2), [x, y] = xy(q), [u, v2] = xy(z2);
            return a2 !== R6 && b2 !== R6 && a2.length > 3 && b2.length > 3 && (a2.includes(b2) || b2.includes(a2)) && Math.hypot(x - u, y - v2) < (a2 === b2 ? 5 * K6 : K6);
          });
          if (j < 0) o6.push(q);
          else if (o6[j].pl && !q.pl) o6[j] = q;
        }
        return [H, ...o6.sort((p, q) => (p.st ? 1e6 : MP10.far(p)) - (q.st ? 1e6 : MP10.far(q))).slice(0, 40)];
      })();
      const h1 = C.slice(0, 1), lst = (X6 || [...H ? [H, ...U] : h1, ...((r) => H ? r.map((q) => [q.st ? 1e4 : MP10.far(q), q]).sort((p, q) => p[0] - q[0]).map((z2) => z2[1]) : r)([...P8.filter((q) => q && !D8.has(q8(q.n))).map((q) => [MP10.far(q), q]).sort((p, q) => p[0] - q[0]).slice(0, 10).map((z2) => z2[1]), ...C.slice(1).filter((c) => !D8.has(q8(c.n)))])]).map((c) => crow(c, 0, "ac9g")).join(""), ex = C[0] && q8(C[0].n) === t;
      b.innerHTML = o.length || lst ? `<ul class="t5l">${ex ? lst + o.join("") : o.join("") + lst}</ul>` : '<div class="c8e"><b>찾는 코스가 없어요</b></div>';
    };
    A.ac9g = (i) => {
      const c = COURSES[+i];
      if (!c) return;
      if (cur().n === "mxfind") stack.pop();
      go("crs", { i: +i });
    };
    e.oninput = dr;
    if (!J) dr();
    A.rs8 = () => {
      again8();
      dr();
      setTimeout(() => M9.courses().then(dr), 500);
    };
    Promise.all([M9.load(), M9.dongs(), M9.courses()]).then(dr);
    setTimeout(() => E("mxfq") && E("mxfq").focus(), 50);
  };
  const OS8 = (H, PD) => [PD, H - PD - bh8() - 42, PD + (S.fs === "big" ? 196 : 170), H - PD];
  const pinK = (o) => {
    const { k, W, H, PD } = o, SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, P = pal(), q = kp(), r = q.p.length > 1 ? cp8() : null, RB = [];
    if (r) {
      const l = r.L, f = Array.isArray(l[0]) ? l.map((z) => [SX(z[0]), SY(z[1])]) : Array.from({ length: l.length >> 1 }, (_, i) => [SX(l[2 * i]), SY(l[2 * i + 1])]);
      for (let i = 1; i < f.length && RB.length < 1500; i++) {
        const [a2, b] = [f[i - 1], f[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a2[0], b[1] - a2[1]) / 14));
        for (let j = 0; j <= n; j++) {
          const x = a2[0] + (b[0] - a2[0]) * j / n, y = a2[1] + (b[1] - a2[1]) * j / n;
          if (x > -20 && x < W + 20 && y > -20 && y < H + 20) RB.push([x - 10, y - 10, x + 10, y + 10]);
        }
      }
    }
    {
      const m = X().me();
      if (m && !S.gps8) RB.push([SX(m.x) - 18, SY(m.y) - 18, SX(m.x) + 18, SY(m.y) + 18]);
    }
    RB.push([W - PD - 78, H - PD - bh8() - 80, W - PD, H - PD - bh8() + 4]);
    return { B: [...RB, [0, 0, W, o.top], [0, H - PD - bh8(), W, H], OS8(H, PD), ...q.p.map((z) => [SX(z[0]) - 12, SY(z[1]) - 12, SX(z[0]) + 12, SY(z[1]) + 12]), ...q.p.length ? [] : [[W / 2 - 110, o.top + 20, W / 2 + 110, o.top + 90]]], html: q.p.length ? "" : `<span class="c8tip d3t" style="left:${W / 2}px;top:${Math.round((o.top + H - PD - bh8()) / 2) - 104}px"><svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" stroke="#1b1230" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M9 12V4.500a1.700 1.700 0 0 1 3.400 0V10l5.300 1.100c1.200.300 1.900 1.300 1.700 2.500l-.9 5.200c-.2 1.300-1.300 2.200-2.600 2.200h-4c-.9 0-1.700-.4-2.300-1.100L5 14.700c-.5-.7-.4-1.600.2-2.200.7-.6 1.700-.5 2.300.1z"/></svg><b>지도를 눌러 시작</b></span>`, G: [], paint: (g) => {
      if (J && o.z > 11.3) {
        for (const c of M9.cl) if (!c.jn && SX(c.b[2]) > 0 && SX(c.b[0]) < W && SY(c.b[3]) > 0 && SY(c.b[1]) < H) line(g, c, SX, SY, P, 2.4, 0.38);
      }
      if (r) {
        for (const [c, w] of [[P.h, 11], [P.rt, 5.5]]) {
          pts(g, r.L, SX, SY);
          g.lineCap = g.lineJoin = "round";
          g.strokeStyle = c;
          g.lineWidth = w;
          g.stroke();
        }
      }
      {
        const m = nar() && !S.gps8 && X().me();
        if (m) {
          const x = SX(m.x), y = SY(m.y);
          for (const [r2, f] of [[24, "#2f6bff38"], [12, "#fff"], [9, "#2f6bff"]]) {
            g.beginPath();
            g.arc(x, y, r2, 0, 7);
            g.fillStyle = f;
            g.fill();
          }
        }
      }
      q.p.forEach((z, i) => {
        const x = SX(z[0]), y = SY(z[1]);
        if (!i || i === q.p.length - 1 && !q.l) dot(g, x, y, !i, P);
        else {
          g.beginPath();
          g.arc(x, y, 4.5, 0, 7);
          g.fillStyle = P.h;
          g.fill();
          g.lineWidth = 2.4;
          g.strokeStyle = P.rt;
          g.stroke();
        }
      });
    } };
  };
  A.sv8 = () => {
    let n = 1;
    const pl = place();
    while (S.cmy.some((z) => z.n === `${pl} 코스 ${n}`)) n++;
    nmS("코스 이름", `${pl} 코스 ${n}`, a("svo8"));
  };
  A.svo8 = () => {
    const v = E("c8nm").value.trim(), k = kp(), r = cp8();
    if (!v) return E("c8nm").focus();
    const o = { id: "my-" + Date.now().toString(36), n: v, l: k.l, s: r.st ? 1 : 0, km: +r.km.toFixed(k.l ? 1 : 2), p: r.L.map((q) => [+LA(q[1]).toFixed(6), +LO(q[0]).toFixed(6)]) };
    if (o.l) o.p.pop();
    S.cmy.push(o);
    const c = my8(o);
    K = null;
    S.cdr = null;
    pc8 = null;
    save();
    closeSheet();
    stack.pop();
    const t = Q();
    t.s = 1;
    tb8 = 2;
    go("crs", { i: COURSES.indexOf(c) });
    toast("코스를 저장했어요");
  };
  let rk = 0;
  const rcD = (i) => {
    const d = rc8(RACES[i]);
    if (d && !d.c) d.c = [];
    if (d && !d.o8) {
      d.o8 = 1;
      d.c.sort((a2, b) => b.km - a2.km);
    }
    return d || null;
  }, uOf = (q) => {
    if (q.u) return q.u;
    const u = new Float64Array(q.p.length);
    for (let i = 0; i < q.p.length; i += 2) {
      const [x, y] = M9.pj(q.p[i] / 1e5, q.p[i + 1] / 1e5);
      u[i] = x;
      u[i + 1] = y;
    }
    return q.u = u;
  };
  const cr8 = (q) => {
    if (q.C) return q.C;
    const p = [];
    for (let i = 0; i < q.p.length; i += 2) p.push([q.p[i] / 1e5, q.p[i + 1] / 1e5]);
    return q.C = M9.cu({ p, km: q.km, l: false, ty: "강변", n: q.n });
  };
  const kq8 = (d, k) => d.c.findIndex((z) => z.n === k || RN8(z) === kch({ k: [k] })[0]);
  A.rcs8 = (i) => {
    stash("race");
    const x = RACES[+i], k = cur().n === "race" && x.k[cur().p.k == null && window.RC8 ? window.RC8.def(x) : cur().p.k || 0], d = rcD(+i);
    rk = k && d ? Math.max(0, kq8(d, k)) : 0;
    go("rcs", { i: +i }, { full: 1 });
  };
  R.rcs = (p) => {
    const x = RACES[p.i], d = rcD(+p.i), y = d && d.c[0] && d.c[0].y;
    return frame(head("대회 코스", esc(nmr8(x))), "rc");
  };
  const fitR = () => {
    const d = cur().n === "rcs" && E("mxv") && rcD(+cur().p.i);
    if (!d || !d.c[rk]) return;
    const c = cr8(d.c[rk]);
    const w = E("app").clientWidth, m = (c.b[0] + c.b[2]) / 2, q = (c.b[2] - c.b[0]) / 2 * (w - 108) / (w - 68);
    X().fly(X().fitv([m - q, c.b[1], m + q, c.b[3]], 54, 16));
  };
  Mn.rcs = (v, p) => {
    {
      const e = v.querySelector(".c8t small"), m = E("app").clientWidth - 76;
      if (e) {
        e.style.removeProperty("font-size");
        const R2 = document.createRange();
        R2.selectNodeContents(e);
        const w = R2.getBoundingClientRect().width;
        if (w > m) e.style.setProperty("font-size", Math.max(14, Math.floor(parseFloat(getComputedStyle(e).fontSize) * m / w * 2) / 2) + "px", "important");
      }
    }
    const fr = !cur().in;
    cur().in = 1;
    Mn.find(v);
    M9.courses().then(() => {
      if (cur().n !== "rcs" || !(rcD(+p.i) || { c: [] }).c.length) return;
      uiR();
      if (fr) setTimeout(fitR, 30);
      else X().ask();
    });
  };
  const uiR = () => {
    const b = E("r5b");
    if (b && !J) {
      put(b, `<div class="c8mkp c8er">${err ? `<button class="c8c z0" ${a("re8")}><span class="f1"><small><span>${NOI9()}</span></small><b class="nofit">다시 시도</b></span>${ic("right", 20)}</button>` : '<span class="c8n e">코스 불러오는 중</span>'}</div>`);
      return h8();
    }
    const d = cur().n === "rcs" && rcD(+cur().p.i);
    if (!b || !d) return;
    const q = d.c[rk];
    put(b, `<div class="c8mkp"><div class="c8kr"><h1>${EK8(q)}<small>km</small></h1><span>${q.y}년 코스</span></div>${d.c.length > 1 ? `<div class="c8q c8q2">${d.c.map((z, n) => chip(n === rk, RN8(z), a("rk8", n))).join("")}</div>` : ""}</div>`);
    h8();
  }, fu8 = (z) => /풀|full/i.test(z.n) || !/\d\s*k/i.test(z.n) && z.km > 42 && z.km < 43, EK8 = (z) => {
    const m = /(\d+(?:\.\d+)?)\s*k/i.exec(z.n);
    return fu8(z) ? "42.2" : m ? m[1] : kc(z.km);
  }, RN8 = (z) => fu8(z) ? "풀코스" : /하프|half/i.test(z.n) ? "하프" : /^[가-힣 ]+$/.test(z.n || "") && !/트레일|코스/.test(z.n) ? z.n : EK8(z) + "km";
  RQ.fit8 = fitR;
  RQ.nr8 = (i) => nearR(i);
  A.rk8 = (n) => {
    rk = +n;
    uiR();
    fitR();
  };
  const trn = (c) => {
    if (c.tr9 != null) return c.tr9;
    const T = PL(c).T, e = 0.06 * M9.kmu(37);
    let b = 0, bn = 0;
    for (let i = 60; i <= 180; i++) {
      const s = i / 240 * T;
      let n = 0;
      for (let j = 1; j <= 40; j++) {
        const d = j / 40 * 0.25 * T;
        if (s - d < 0 || s + d > T) break;
        const p = atk(c, s - d), q = atk(c, s + d);
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < e) n++;
        else if (n < j - 2) break;
      }
      if (n > bn) bn = n, b = s;
    }
    return c.tr9 = bn >= 14 ? b : 0;
  };
  const pinR = (o) => {
    const { k, W, H, PD } = o, SX = (x) => (x - o.x) * k + W / 2, SY = (y) => (y - o.y) * k + H / 2, P = pal(), d = rcD(+cur().p.i), B = [[0, 0, W, o.top], [0, H - PD - bh8(), W, H], OS8(H, PD)];
    if (!d) {
      const m = X().me();
      if (m && !S.gps8) B.push([SX(m.x) - 20, SY(m.y) - 20, SX(m.x) + 20, SY(m.y) + 20]);
      return { B, html: "", G: [], paint() {
      } };
    }
    const q = d.c[rk], c = cr8(q), A0 = atk(c, 0), A1 = atk(c, PL(c).T), same = Math.hypot(SX(A0[0]) - SX(A1[0]), SY(A0[1]) - SY(A1[1])) < 40, T = [], Z = PL(c).T, bot = H - PD - bh8(), big = S.fs === "big", PP = Array.from({ length: 500 }, (_, j) => {
      const p = atk(c, j / 500 * Z);
      return [SX(p[0]), SY(p[1])];
    }), hit = (a2, b, m = 0) => a2[0] < b[2] + m && a2[2] > b[0] - m && a2[1] < b[3] + m && a2[3] > b[1] - m, mw = (t) => {
      if (t.length < 3) return 24;
      cx_ = cx_ || document.createElement("canvas").getContext("2d");
      cx_.font = NF;
      return Math.max(24, cx_.measureText(t).width + 13);
    };
    let N = [];
    const v = q.km, st = v > 31 ? 10 : v > 6 ? 5 : 1, DS = [A0, ...same ? [] : [A1]].map((p) => [SX(p[0]), SY(p[1])]), nb = (z) => [z.x - z.w / 2, z.y - 12, z.x + z.w / 2, z.y + 12];
    for (let s = st; s < v - 0.3; s += st) {
      const u = s / v * Z, p = atk(c, u);
      let x = SX(p[0]), y = SY(p[1]);
      if (DS.some((t) => Math.hypot(t[0] - x, t[1] - y) < 23)) {
        let g = 0;
        for (let k2 = 1; k2 < 160 && !g; k2++) for (const q2 of [-1, 1]) {
          const z = u + q2 * k2 / 800 * Z;
          if (z < 0 || z >= Z) continue;
          const h = atk(c, z), X1 = SX(h[0]), Y1 = SY(h[1]);
          if (!DS.some((t) => Math.hypot(t[0] - X1, t[1] - Y1) < 23)) {
            x = X1;
            y = Y1;
            g = 1;
            break;
          }
        }
      }
      N.push({ x, y, u, L: [s], w: mw("" + s) });
    }
    for (let go2 = 1; go2; ) {
      go2 = 0;
      for (let i = 0; i < N.length && !go2; i++) for (let j = i + 1; j < N.length; j++) if (hit(nb(N[i]), nb(N[j]), 2)) {
        const a2 = N[i];
        a2.L = [...a2.L, ...N[j].L].sort((x, y) => x - y);
        a2.w = mw(a2.L.join(", "));
        N.splice(j, 1);
        go2 = 1;
        break;
      }
    }
    N.forEach((z) => {
      if (z.w > 25) DS.forEach((t) => {
        const g = z.w / 2 + 11;
        if (Math.abs(t[1] - z.y) < 21 && Math.abs(t[0] - z.x) < g) z.x = t[0] + (z.x < t[0] ? -g : g);
      });
      z.x = Math.max(PD + z.w / 2 + 10, Math.min(W - PD - z.w / 2 - 10, z.x));
    });
    const M0 = X().me(), me = M0 && !S.gps8 ? [SX(M0.x) - 18, SY(M0.y) - 18, SX(M0.x) + 18, SY(M0.y) + 18] : null, TG = [], put9 = (p, s, t) => {
      const x0 = SX(p[0]), y0 = SY(p[1]), w = (s ? big ? 96 : 84 : big ? 54 : 48) / 2, sd = w + 16, O = [], NP = PP.filter((z) => Math.hypot(z[0] - x0, z[1] - y0) < 170);
      [-28, 28, -32, 32, -36, 36, -42, 42, -48, 48, -56, 56, -64, 64].forEach((y) => {
        for (let x = 0; x < 14; x++) {
          O.push([x / 10 * w, y]);
          if (x) O.push([-x / 10 * w, y]);
        }
      });
      [1, -1].forEach((z) => O.push([z * sd, 0], [z * (sd + 16), 0]));
      const go2 = () => {
        let b2 = null;
        O.forEach(([dx, dy], i) => {
          const x = Math.max(PD + w + 12, Math.min(W - PD - w - 12, x0 + dx)), y = y0 + dy, R2 = [x - w, y - 14, x + w, y + 14];
          let c2 = Math.hypot(Math.max(0, Math.abs(x - x0) - w), dy) * 0.3 + Math.abs(x - x0) * 0.06;
          if (R2[1] < o.top + 8) c2 += 2e3;
          if (R2[3] > bot - 8) c2 += 2e3;
          if (hit(R2, B[2], 4)) c2 += 1500;
          TG.forEach((z) => {
            if (hit(R2, z, 4)) c2 += 1200;
          });
          DS.forEach((z) => {
            if (hit(R2, [z[0] - 9, z[1] - 9, z[0] + 9, z[1] + 9], 1)) c2 += 900;
          });
          N.forEach((z) => {
            if (hit(R2, nb(z), 2)) c2 += 600;
          });
          if (me && hit(R2, me, -6)) c2 += 300;
          c2 += NP.filter((z) => z[0] > R2[0] - 5 && z[0] < R2[2] + 5 && z[1] > R2[1] - 5 && z[1] < R2[3] + 5).length * 3 + NP.filter((z) => z[0] > R2[0] - 16 && z[0] < R2[2] + 16 && z[1] > R2[1] - 14 && z[1] < R2[3] + 14).length * 0.25;
          if (!b2 || c2 < b2.c) b2 = { c: c2, x, y, R: R2 };
        });
        return b2;
      };
      let b = go2();
      if (b.c > 14) N.filter((z) => z.L.length < 2 && Math.hypot(z.x - x0, z.y - y0) < 120).forEach((z) => {
        const o2 = [z.x, z.y];
        let m = o2, B1 = b;
        for (const q2 of [-1, 1]) for (const px of [8, 14, 20, 26]) {
          const h = atk(c, Math.max(0, Math.min(Z - 1e-4, z.u + q2 * px / len(c, SX, SY) * Z)));
          z.x = SX(h[0]);
          z.y = SY(h[1]);
          if (N.some((k3) => k3 !== z && hit(nb(k3), nb(z), 2))) continue;
          const k2 = go2();
          k2.c += px * 0.2;
          if (k2.c < B1.c - 3) {
            B1 = k2;
            m = [z.x, z.y];
          }
        }
        z.x = m[0];
        z.y = m[1];
        b = B1;
      });
      TG.push(b.R);
      return tag(b.x, b.y, t);
    }, TH = same ? put9(A0, 1, "출발, 도착") : put9(A0, 0, "출발") + put9(A1, 0, "도착"), TV = nar() ? trn(c) : 0, TB = TV ? put9(atk(c, TV), 0, "반환점") : "";
    N.forEach((z) => B.push(nb(z).map((t, i) => t + (i < 2 ? -3 : 3))));
    if (me) B.push(me);
    B.push(...rbox(c, SX, SY, W, H, 21), ...TG.map((z) => [z[0] - 4, z[1] - 3, z[2] + 4, z[3] + 3]), ...DS.map((z) => [z[0] - 16, z[1] - 16, z[0] + 16, z[1] + 16]));
    DS.forEach((z) => T.push(z));
    return { B, html: TH + TB, G: [], paint: (g) => {
      way(g, c, SX, SY);
      g.lineCap = g.lineJoin = "round";
      g.strokeStyle = P.h;
      g.lineWidth = 11;
      g.stroke();
      g.strokeStyle = P.rt;
      g.lineWidth = 5.5;
      g.stroke();
      if (q.d) {
        const L = len(c, SX, SY), n = Math.max(3, Math.min(nar() ? Math.round(v) : 12, Math.floor(L / (nar() ? 58 : 125)))), T92 = PL(c).T, two = (x, y, s) => {
          let u = -1, m = 10, fd = 0;
          for (let j = 0; j < 480; j++) {
            const z = j / 480 * T92, nr = Math.abs(z - s) < T92 * 0.03;
            if (nr && Math.abs(z - s) / T92 * L < 22) continue;
            const w = atk(c, z), k2 = Math.hypot(SX(w[0]) - x, SY(w[1]) - y);
            if (nr) {
              if (k2 < 10) fd = 1;
              continue;
            }
            if (k2 < m) {
              m = k2;
              u = z;
            }
          }
          return u < 0 && fd ? -2 : u;
        }, ok9 = (s) => {
          const p = atk(c, s), e = atk(c, Math.min(T92 - 1e-4, s + T92 * 4e-3)), t = Math.atan2(e[1] - p[1], e[0] - p[0]);
          let x = SX(p[0]), y = SY(p[1]);
          const u = two(x, y, s), w = u >= 0;
          if (u === -2) return null;
          if (w) {
            x -= Math.sin(t) * 13;
            y += Math.cos(t) * 13;
          }
          return T.every((z) => Math.hypot(z[0] - x, z[1] - y) > (w ? 22 : 26)) && ![...TG, ...N.map(nb)].some((z) => hit([x - 8, y - 8, x + 8, y + 8], z, 2)) && L * Math.min(s, T92 - s) / T92 > 28 && [-20, 20].every((o2) => {
            const g2 = atk(c, Math.max(0, Math.min(T92 - 1e-4, s + o2 / L * T92))), h = Math.atan2(g2[1] - p[1], g2[0] - p[0]) - (o2 < 0 ? Math.PI : 0) - t;
            return Math.cos(h) > 0.86;
          }) ? { x, y, t, u } : null;
        }, put2 = (z) => {
          chev(g, z.x, z.y, z.t, P, z.u >= 0 ? 4.5 : 5);
          T.push([z.x, z.y]);
        };
        let one = null, cn = 0;
        const CP = [];
        for (let i = 0; i < n; i++) for (const f of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36, 0.48]) {
          const a2 = ok9((i + 0.5 + f) / n * T92);
          if (!a2) continue;
          if (a2.u >= 0) {
            if (nar()) {
              if (a2.u < (i + 0.5 + f) / n * T92 || CP.some((z) => Math.hypot(z[0] - a2.x, z[1] - a2.y) < 30)) continue;
              put2(a2);
              CP.push([a2.x, a2.y]);
              cn++;
              break;
            }
            if (CP.some((z) => Math.hypot(z[0] - a2.x, z[1] - a2.y) < 84)) continue;
            const b = ok9(a2.u);
            if (!b || L * Math.abs(a2.u - (i + 0.5 + f) / n * T92) / T92 < 64 || Math.cos(b.t - a2.t) > -0.7) {
              one = one || a2;
              continue;
            }
            put2(b);
            CP.push([a2.x, a2.y]);
          }
          put2(a2);
          cn++;
          break;
        }
        if (!cn && one) put2(one);
      }
      N.forEach((z) => num(g, z.x, z.y, z.L.join(", "), P, z.w));
      if (!same) dot(g, SX(A1[0]), SY(A1[1]), 0, P);
      dot(g, SX(A0[0]), SY(A0[1]), 1, P);
    } };
  }, tag = (x, y, t) => `<span class="c8k tg at" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><b>${t}</b></span>`;
  let ns = {};
  const nearR = (i) => {
    const d = rcD(i);
    if (!d || !d.v) return [];
    const nl = (M9.cl || []).length;
    if (ns.n !== nl) ns = { n: nl };
    if (ns[i]) return ns[i];
    const [x, y] = M9.pj(...d.v), p = { x, y };
    return ns[i] = (M9.cl || []).filter((c) => Math.hypot(c.cx - x, c.cy - y) < 30 * M9.kmu(37)).filter((c) => {
      const k = c.n9, v = X().kmn9(c, p);
      c.n9 = k;
      return v <= 5;
    });
  };
  let sv5 = null;
  {
    const o = A.see5c;
    A.see5c = (i) => {
      const c = cur();
      sv5 = c.n === "race" ? { i: +i, k: c.p.k, y: c.y8 } : null;
      o(i);
    };
  }
  const rr0 = R.race, rm0 = Mn.race;
  R.race = (p) => {
    if (sv5 && nar()) {
      if (sv5.i === +p.i && p.k == null) {
        if (sv5.k != null) p.k = sv5.k;
        cur().y8 = sv5.y;
      }
      sv5 = null;
    }
    const h = rr0(p);
    if (!nar() || !RACES[p.i]) return h;
    if (FT.t === "course") FT.t = "race";
    if (!J) return h;
    const i = +p.i, d = rcD(i), g = d && d.c.length && d.c[0].y, o = (g ? RC5.li47("대회 코스", g + "년 코스", a("rcs8", i)) : "");
    return o ? h.replace("</ul>", o + "</ul>") : h;
  };
  const keep8 = (v) => {
    const e = v.querySelector(".wk5"), c = cur();
    if (!e) return;
    if (c.y8) e.scrollTop = c.y8;
    e.addEventListener("scroll", () => {
      if (e.isConnected && cur() === c) c.y8 = e.scrollTop;
    }, { passive: true });
  };
  {
    const m = Mn.crs;
    Mn.crs = (v, p, ...z) => {
      const r = m(v, p, ...z);
      if (nar()) keep8(v);
      return r;
    };
  }
  Mn.race = (v, p, ...z) => {
    const r = rm0 && rm0(v, p, ...z);
    if (nar()) keep8(v);
    if (nar() && !J) Promise.all([M9.load(), M9.courses()]).then(() => {
      if (cur().n === "race" && J) re();
    });
    return r;
  };
  const fitV = () => {
    const p = at8(), R2 = 5 * M9.kmu(37);
    if (!p) return;
    X().fly(X().fitv([p.x - R2, p.y - R2, p.x + R2, p.y + R2], 14));
    setTimeout(() => E("mxv") && X().keep(), 500);
  };
  let qs = null;
  A.nr8 = (i) => {
    const s = Q();
    if (!qs) qs = { ...s };
    FT.t = "course";
    Object.assign(s, { w: null, fx: [], lo: 0, hi: 11, sel: null, s: 0, only: nearR(+i) });
    go("find", { t: "course", at: +i }, { full: 1 });
  };
  {
    const f0 = R.find, m0 = Mn.find;
    R.find = (p) => {
      if (nar()) {
        AT = p && p.at != null ? +p.at : null;
        if (AT == null && qs) {
          Object.assign(Q(), qs);
          qs = null;
          ST.course = ST.course || "w";
        }
        bk = "";
        pk8 = "";
      }
      return f0(p);
    };
    Mn.find = (v, ...z) => {
      const r = m0(v, ...z);
      if (!nar()) return r;
      const n = cur().n, fr = !cur().in;
      cur().in = 1;
      if (n === "find") {
        const k = FT.t;
        Promise.all([M9.load(), M9.dongs()]).then(() => {
          if (cur().n !== "find" || !E("mxv")) return;
          if (AT != null && fr) return M9.courses().then(() => {
            if (cur().n !== "find" || AT == null || !E("mxv")) return;
            if (at8()) fitV();
          });
          const s = ST[k];
          if (s && AT == null) {
            delete ST[k];
            if (s === "w") {
              const w = Q().w || "r5";
              Q().w = w;
              Object.assign(X().M, X().fitv(X().bb(w), 14));
            } else Object.assign(X().M, s);
            X().keep();
            X().ask();
          }
        });
      }
      return r;
    };
  }
  let wd = "";
  const wide8 = () => {
    if (window.MP10 && MP10.on10()) return;
    const s = Q(), k = place() + (S.sd || "") + plg();
    if (!J || !M9.bs || wd === k || AT != null || mode() !== "c") return;
    if (s.w !== "r5") {
      wd = k;
      return;
    }
    wd = k;
    const W = ["r5", "r10", ...X().WL().filter((z) => z[0] === "gu" || /^sd:/.test(z[0])).map((z) => z[0]).slice(0, 2)];
    let w = "r5";
    for (w of W) {
      s.w = w;
      if (X().vis(X().its()).length > 2) break;
    }
    s.w = w;
    if (w !== "r5") {
      Object.assign(X().M, X().fitv(X().bb(w), 14, 16));
      X().keep();
      X().ask();
    }
  };
  {
    const u = ui8;
    RQ.ui = () => {
      const m = mode();
      if (m === "c") {
        wide8();
        return ui8();
      }
      return m === "mk" ? uiK() : m === "rc" ? uiR() : u0();
    };
  }
  const ix8 = (n) => COURSES.indexOf(M9.cl.find((c) => c.n === n));
  const cs = (f, t = 350) => () => {
    S.gps8 = 0;
    if (S.f12) Object.assign(S.f12, { k: "", d: 0, w: 1, u: 1 });
    crs_();
    const k = cur();
    f && setTimeout(() => {
      if (cur() === k && J && E("mxv")) f();
      else if (cur() === k) M9.courses().then(() => cur() === k && E("mxv") && f());
    }, t);
  }, G8 = null;
  const day = (o) => {
    const x = (Plan.d[TODAY] || []).find((x2) => x2.k === "run" && !x2.done);
    x && Object.assign(x, o);
  };
  const go8 = (f) => {
    const k = cur(), t = (n) => {
      if (cur() !== k) return;
      const i = f();
      if (i >= 0) go("crs", { i });
      else if (n) setTimeout(() => t(n - 1), 100);
    };
    t(400);
  };
  {
    const o = Plan.save.bind(Plan), k8 = (x) => x.pid + "|" + x.o;
    Plan.save = (...z) => {
      try {
        const M = S.c8m = S.c8m || {};
        for (const k in Plan.d) if (k >= TODAY) for (const x of Plan.d[k]) {
          if (x.k !== "run" || x.o == null || x.done) continue;
          const q = k8(x), m = M[q];
          if (x.crs != null) M[q] = { u: x.u, c: x.crs };
          else if (m) {
            if (m.u === x.u) delete M[q];
            else {
              x.crs = m.c;
              m.u = x.u;
            }
          }
        }
      } catch (e) {
        console.warn("코스 잇기", e);
      }
      return o(...z);
    };
  }
  {
    const o = A.cjm;
    A.cjm = (i) => {
      const c = COURSES[+i];
      if (!nar() || !c) return o(i);
      const t = c.n + (c.lb ? ", " + c.lb : ""), [x, y] = MP10.pt(c, MP10.org()), q = MP10.ll(x, y);
      tab = "meet";
      A.mkjm(t);
      NJ.at = [q[0], q[1]];
      NJ.p = t;
      re();
    };
  }
  {
    const o = Run.begin;
    Run.begin = function(x, ...z) {
      if (nar() && x) {
        x = { ...x };
        delete x.crs;
        delete x.kv;
      }
      return o.call(this, x, ...z);
    };
  }
  window.COURSES = window.COURSES || COURSES;
  window.CS8 = { up: up8, PL, atk, nearS, sub, best: best8, day: day8, J: () => J, bad: () => err, again: again8, has, plan8, one8, nearR, kp, race: rc8, start: (i, k) => {
    const d = rcD(i);
    return d && st8(RACES[i], d.c[kq8(d, k)]);
  }, st8 };
})();
