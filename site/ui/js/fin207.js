window.FN7 = (() => {
  const wide = () => !!document.querySelector("#app.wide"), $q = (s) => document.querySelector(s), mm = (s) => {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), c = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${c}` : `${m}:${c}`;
  }, pc = (o) => o.km > 0 ? N5.pf(o.s / o.km) : "", kf = (v) => String(+(+v).toFixed(2));
  const ln = (q) => {
    let s = 0;
    for (let i = 1; i < q.length; i++) s += Math.hypot(q[i][0] - q[i - 1][0], (q[i][1] - q[i - 1][1]) * Math.cos(q[i][0] * Math.PI / 180));
    return s;
  };
  const cut = (q, nc) => {
    if (!q || q.length < 6 || nc || S.fn7cut === 0) return q;
    const d = (a2, b) => Math.hypot((a2[0] - b[0]) * 111.2, (a2[1] - b[1]) * 111.32 * Math.cos(a2[0] * Math.PI / 180)) * 1e3, A2 = q[0], B = q[q.length - 1];
    const r = q.filter((p) => d(p, A2) > 200 && d(p, B) > 200);
    return r.length > 5 && ln(r) >= ln(q) * 0.5 ? r : null;
  };
  const path = (o, W2, H, sw, c = "#fff", gl = "") => {
    const q = cut(o.q, o.nc);
    if (!q || q.length < 2) return "";
    const k0 = Math.cos(q[0][0] * Math.PI / 180), X = q.map((p) => p[1] * k0), Y = q.map((p) => -p[0]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min((W2 - sw * 3) / Math.max(1e-6, x1 - x0), (H - sw * 3) / Math.max(1e-6, y1 - y0)), P = q.map((_, i) => [((X[i] - (x0 + x1) / 2) * k + W2 / 2).toFixed(1), ((Y[i] - (y0 + y1) / 2) * k + H / 2).toFixed(1)]), d = "M" + P.map((p) => p.join(" ")).join("L");
    return `<svg class="fn7p" viewBox="0 0 ${W2} ${H}" aria-hidden="true">${gl ? `<path d="${d}" stroke="${gl}" stroke-width="${sw * 2.6}" opacity=".28"/>` : ""}<path d="${d}" stroke="${c}" stroke-width="${sw}"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="${wide() ? sw * 1.15 : sw * 1.7}" fill="#5fe08a"${wide() ? "" : ` stroke="#fff" stroke-width="${sw * 0.6}"`}/><circle cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="${sw * 1.15}" fill="#ff7a45"/></svg>`;
  };
  const ZM = { "": { r: 1.25, w: 0.8, h: 0.475, y: 0.494, x: 0, t: 0, s: 1 }, ig: { r: 4 / 3, w: 0.82, h: 0.55, y: 0.535, x: 0, t: 0, s: 1 }, is: { r: 16 / 9, w: 0.82, h: 0.475, y: 0.758, x: 0, t: 0.264, s: 1 }, kb: { r: 16 / 9, w: 0.7, h: 0.37, y: 0.579, x: 0.11, t: 0.194, s: 0.78 }, kp: { r: 1, w: 0.64, h: 0.31, y: 0.285, x: 0, t: 0, s: 1 } }, SZ = [["kp", "카톡 프로필", 1080, 1080], ["kb", "카톡 배경", 1080, 1920], ["ig", "인스타 게시물", 1080, 1440], ["is", "인스타 스토리", 1080, 1920]];
  const MQ = /* @__PURE__ */ new Map();
  let mq = 0;
  const mpd = async (e, o, w, big) => {
    await M9.load();
    const q = cut(o.q, o.nc);
    if (!q) return;
    const Z = ZM[o.z] || ZM[""], h = w * Z.r, P = q.map((p) => M9.pj(p[0], p[1])), X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.min(w * Z.w / Math.max(1, x1 - x0), w * Z.h / Math.max(1, y1 - y0)), z = Math.max(9, Math.min(16, 15 + Math.log2(s))), k = 2 ** (z - 15), V = { w, h, x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (h / 2 - w * Z.y) / k, z }, R2 = P.map((p) => [w / 2 + (p[0] - V.x) * k, h / 2 + (p[1] - V.y) * k]), u = w / 360, pk = ln(q) * 111.2, tk = Math.abs(pk / o.km - 1) < 0.18 ? o.km : pk, BX = [[0, w * (Z.y + Z.h / 2 + 0.03), w, h], ...o.z === "kp" ? [[w * 0.28, 0, w * 0.72, w * 0.075]] : [[w * (Z.x + 0.6 * Z.s), w * Z.t, w * (Z.x + Z.s), w * (Z.t + 0.07 * Z.s)], [w * (Z.x + 0.02 * Z.s), w * (Z.t + 0.025 * Z.s), w * (Z.x + Z.s * (o.on && !o.on.nm ? 0.3 : Math.min(0.8, 0.12 + 0.056 * Math.max(4, (o.nm || "").length)))), w * (Z.t + 0.25 * Z.s)]]];
    {
      let a2 = null;
      for (const p of R2) if (!a2 || Math.hypot(p[0] - a2[0], p[1] - a2[1]) > 12 * u) {
        BX.push([p[0] - 13 * u, p[1] - 13 * u, p[0] + 13 * u, p[1] + 13 * u]);
        a2 = p;
      }
    }
    const paint = (g) => {
      g.lineJoin = g.lineCap = "round";
      g.beginPath();
      R2.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1]));
      g.save();
      g.shadowColor = "#1b123055";
      g.shadowBlur = 8 * u;
      g.shadowOffsetY = 2 * u;
      g.strokeStyle = "#fff";
      g.lineWidth = Math.max(5, 12 * u);
      g.stroke();
      g.restore();
      g.strokeStyle = "#e6174f";
      g.lineWidth = Math.max(2.8, 7 * u);
      g.stroke();
      const dot = (p, r, f2, c) => {
        g.beginPath();
        g.arc(p[0], p[1], r, 0, 7);
        g.fillStyle = f2;
        g.fill();
        g.lineWidth = Math.max(1.6, 3 * u);
        g.strokeStyle = c;
        g.stroke();
      };
      if (w > 220) {
        let L = 0;
        const A2 = [0];
        for (let i = 1; i < R2.length; i++) A2.push(L += Math.hypot(R2[i][0] - R2[i - 1][0], R2[i][1] - R2[i - 1][1]));
        const st2 = tk > 24 ? 10 : tk > 13 ? 5 : tk > 8.6 ? 2 : 1, D = [];
        g.textAlign = "center";
        g.textBaseline = "middle";
        for (let m = st2; m < tk - 0.15; m += st2) {
          const t = L * m / tk, i = Math.max(1, A2.findIndex((a2) => a2 >= t)), f2 = (t - A2[i - 1]) / Math.max(1e-6, A2[i] - A2[i - 1]), p = [R2[i - 1][0] + (R2[i][0] - R2[i - 1][0]) * f2, R2[i - 1][1] + (R2[i][1] - R2[i - 1][1]) * f2];
          if ([R2[0], R2.at(-1), ...D].some((z2) => Math.hypot(z2[0] - p[0], z2[1] - p[1]) < 25 * u)) continue;
          D.push(p);
          dot(p, 10.5 * u, "#fff", "#e6174f");
          g.fillStyle = "#1b1230";
          g.font = `italic 700 ${14 * u}px "Barlow Condensed",sans-serif`;
          g.fillText(m, p[0] - 0.5 * u, p[1] + 0.6 * u);
        }
      }
      dot(R2[0], Math.max(3, 7 * u), "#17a34a", "#fff");
      const E9 = R2.at(-1);
      if (Math.hypot(E9[0] - R2[0][0], E9[1] - R2[0][1]) < w * 0.09 || o.nc) 0;
      else if (w > 220 && o.km > pk * 1.5) {
        dot(E9, 11.5 * u, "#e6174f", "#fff");
        const [x, y] = E9;
        g.strokeStyle = "#fff";
        g.lineWidth = 2.2 * u;
        g.beginPath();
        g.moveTo(x - 4.6 * u, y - 2.4 * u);
        g.lineTo(x + 1.6 * u, y - 2.4 * u);
        g.arc(x + 1.6 * u, y + 0.7 * u, 3.1 * u, -Math.PI / 2, Math.PI / 2);
        g.lineTo(x - 2 * u, y + 3.8 * u);
        g.moveTo(x - 2 * u, y - 5.2 * u);
        g.lineTo(x - 4.9 * u, y - 2.4 * u);
        g.lineTo(x - 2 * u, y + 0.4 * u);
        g.stroke();
      } else dot(E9, Math.max(3.4, 8.5 * u), "#e6174f", "#fff");
    };
    const f = (n) => {
      M9.draw(e, V, { P: window.RC5 ? RC5.pal() : void 0, bare: !big, box: BX, mk: { paint } });
      if (n && M9.need(V)) return new Promise((r) => setTimeout(() => r(f(n - 1)), 140));
    };
    await f(30);
  };
  const mp7 = (o) => {
    const id = "fn7mp" + ++mq;
    MQ.set(id, o);
    requestAnimationFrame(() => {
      const e = document.getElementById(id);
      if (e && e.clientWidth) mpd(e, o, e.clientWidth, e.clientWidth > 220);
      MQ.delete(id);
    });
    return `<canvas id="${id}" class="fn7mp" role="img" aria-label="지도 위의 달린 길"></canvas>`;
  };
  const hasM = (o) => !!(o.q && o.q.length > 5 && cut(o.q, o.nc)), SH = [["tb", "기록", (o) => 1], ["rd", "지도", hasM], ["ph", "사진", (o) => !!o.ph], ["bd", "배지", (o) => !!o.bd]];
  const def = (o) => o.shot ? "ph" : o.q && o.q.length > 5 && cut(o.q, o.nc) ? "rd" : o.bd ? "bd" : "tb";
  const bdd = (id) => {
    try {
      const g = ML5.calc().G[id];
      return g ? `${+g.at(-1).slice(5, 7)}월 ${+g.at(-1).slice(8)}일` : "";
    } catch {
      return "";
    }
  }, bdn = (id) => window.ML5 ? ML5.nm(id) : "";
  const IT = [["t", "시간", (o) => o.s && o.km > 0], ["p", "페이스", (o) => o.km > 0], ["up", "누적 상승", (o) => o.up], ["hr", "심박", (o) => o.hr], ["wx", "날씨", (o) => o.wx], ["nm", "코스 이름", (o) => o.nm]];
  const val = (k, o) => ({ t: mm(o.s), p: pc(o), up: o.up + "<small>m</small>", hr: o.hr, wx: o.wx })[k], lb = { t: "시간", p: "평균 페이스", up: document.querySelector("#app.wide") ? "고도" : "누적 상승", hr: "심박", wx: "날씨" };
  const card = (o, cl = "") => {
    const sh = o.sh || def(o), on = o.on || { t: 1, p: 1, up: 1, nm: 1 }, L = IT.filter(([k, , f]) => k !== "nm" && on[k] && f(o)).slice(0, 4), top = `<div class="fn7t"><span>${o.dt || ""}</span>${on.nm && o.nm ? `<b>${esc(o.nm)}</b>` : ""}</div>`, st2 = `<div class="fn7s" data-n="${L.length}">${L.map(([k]) => `<span><b>${val(k, o)}</b><i>${lb[k]}</i></span>`).join("")}</div>`, kb = o.km > 0 ? `<b>${kf(o.km)}</b><i>km</i>` : `<b>${mm(o.s)}</b>`, big = `<div class="fn7k ${o.km > 0 ? "" : "tm"}">${kb}</div>`, lg = '<span class="fn7l"><img src="img/runner.webp" alt="" draggable="false">로봄</span>', z = o.z || "";
    if (z === "kp") {
      const t = sh === "gy" ? o.nm : o.tr ? o.tr.n : o.nm || "러닝", g = sh === "gy" ? "e" : o.tr ? o.tr.g || (/^(이지|회복)/.test(o.tr.n) ? "e" : "w") : "e", bg = sh === "rd" ? `${mp7(o)}<i class="fn7g"></i>` : sh === "ph" ? `${o.ph ? `<img class="fn7i" src="${o.ph}" alt="">` : ""}<i class="fn7g"></i>` : "";
      if (sh === "bd") return `<div class="fn7 s-bd z-kp ${cl}"><div class="fn7b"><img src="img/bd_${o.bd}.webp" alt=""></div><div class="fn7n"><b>${esc(bdn(o.bd))}</b></div>${lg}</div>`;
      return `<div class="fn7 s-${sh} z-kp ${cl}">${bg}<div class="k7p"><b class="n" data-g="${g}">${esc(t)}</b><div class="k">${sh === "gy" ? `<b>${o.mi}</b><i>${o.un || "분"}</i>` : kb}</div>${sh === "gy" ? `<div class="s"><span><b>${o.mv.length}${wide() ? "" : "<small>개</small>"}</b><i>동작</i></span></div>` : `<div class="s">${L.slice(0, 3).map(([k]) => `<span><b>${val(k, o)}</b><i>${lb[k]}</i></span>`).join("")}</div>`}</div>${lg}${sh === "rd" ? '<small class="fn7o9">© OpenStreetMap</small>' : sh === "ph" && o.cr ? `<small class="fn7o9 w">${esc(o.cr)}</small>` : ""}</div>`;
    }
    let b = "";
    if (sh === "rd") b = `${mp7(o)}<i class="fn7g"></i><div class="fn7t"><span>${o.dt || ""}${o.tr && !(on.nm && o.nm === o.tr.n) ? `${o.dt ? ", " : ""}${esc(o.tr.n)}` : ""}</span>${on.nm && o.nm ? `<b>${esc(o.nm)}</b>` : ""}</div>${big}${st2}<small class="fn7o9">© OpenStreetMap</small>`;
    else if (sh === "ph") b = `${o.ph ? `<img class="fn7i" src="${o.ph}" alt="" draggable="false">` : ""}<i class="fn7g"></i>${top}<div class="fn7m">${path(o, 90, 90, 3.4)}</div>${big}${st2}${o.cr ? `<small class="fn7c">${esc(o.cr).replace(/^([^,]+)(,.*)$/, "$1<u>$2</u>")}</small>` : ""}`;
    else if (sh === "bd") b = `<div class="fn7b"><img src="img/bd_${o.bd}.webp" alt="" draggable="false"></div><div class="fn7n"><b>${esc(bdn(o.bd))}</b><span>${bdd(o.bd)}</span></div>`;
    else if (sh === "gy") b = `${top}<div class="fn7k"><b>${o.mi}</b><i>${o.un || "분"}</i></div><ol class="fn7o gy ${o.mv.length > 5 ? "two" : ""}" style="--rw:${Math.ceil(o.mv.length / 2)}">${o.mv.map((x) => `<li><b>${esc(x)}</b></li>`).join("")}</ol><div class="fn7s"><span><b>${o.mv.length}${wide() ? "" : "<small>개</small>"}</b><i>동작</i></span></div>`;
    else {
      const Q = (o.sp || []).slice(0, 12), mn = Math.min(...Q.map((x) => x[2] || 1e9));
      const tt = o.tr ? `<div class="fn7t tr"><span>${o.dt || ""}${on.nm && o.nm && o.nm !== o.tr.n ? `${o.dt ? ", " : ""}${esc(o.nm)}` : ""}</span><b data-g="${o.tr.g || (/^(이지|회복)/.test(o.tr.n) ? "e" : "w")}">${esc(o.tr.n)}</b>${o.tr.t ? `<em>${o.tr.t}</em>` : ""}${o.pin != null ? `<em class="pin7">목표 페이스 안 ${o.pin}%</em>` : ""}</div>` : top;
      b = `${tt}${big}${st2}<ol class="fn7o ${Q.length > 5 ? "two" : ""} ${Q.length > 10 ? "six" : ""}" style="--rw:${Math.ceil(Q.length / 2)}">${Q.map((x) => `<li class="${(o.tr && o.tr.L && o.tr.L.length ? o.tr.L.some((z2) => !z2[3]) && x[3] : x[2] === mn && Q.length > 1) ? "f" : ""}"><i>${x[0]}</i><b>${x[1]}</b></li>`).join("")}</ol>`;
    }
    if (z === "is" || z === "kb") {
      const m = /^((?:<canvas[^>]*><\/canvas>|<img class="fn7i"[^>]*>)?(?:<i class="fn7g"><\/i>)?)([\s\S]*)$/.exec(b);
      return `<div class="fn7 s-${sh} z-${z} ${cl}">${m[1]}<div class="fn7u s-${sh}">${m[2]}${lg}</div></div>`;
    }
    return `<div class="fn7 s-${sh} ${z ? "z-" + z : ""} ${cl}">${b}${lg}</div>`;
  };
  const from = (i) => {
    const r = RC[i];
    if (!r) return null;
    const c = typeof rcc === "function" ? rcc(r) : null, q = typeof rcp === "function" && !(r[5] && r[5].ind) ? rcp(r) : null, s = r[3].split(":").reduce((a2, b) => a2 * 60 + +b, 0), x = r[5] || {}, km = +r[2], n = Math.min(10, Math.floor(km)), v = km > 0 ? s / km : 0, W0 = typeof W !== "undefined" && W[0] || {};
    const sp = x.sg7 && x.sg7.length ? x.sg7 : ((g) => {
      const F = [0.03, 0.01, 0, -0.01, 0.02, -0.02, 0.01, -0.01, -0.02, -0.04, 0.02, 0.01], m = Math.floor(km / g), L = Array.from({ length: m }, (_, j) => {
        const z = Math.round(v * (1 + F[j % 12]));
        return [`${(j + 1) * g}km`, mm(g > 1 ? z * g : z), z];
      }), r2 = km - m * g;
      if (g > 1 && r2 >= 0.1) {
        const z = Math.round(v * 0.98);
        L.push([`${+km.toFixed(1)}km`, mm(Math.round(z * r2)), z]);
      }
      return L;
    })(km < 13 ? 1 : km < 56 ? 5 : 10);
    const G7 = km < 13 ? 1 : km < 56 ? 5 : 10, rl = x.sp && x.t7, sp7 = ((D) => {
      if (!D) return null;
      const o = [];
      let a2 = 0;
      for (let j = 0; j < D.length; j += G7) {
        const q2 = D.slice(j, j + G7);
        if (q2.length < G7) break;
        const t2 = q2.reduce((u, z) => u + z, 0);
        o.push([`${j + G7}km`, G7 > 1 ? mm(t2) : N5.pf(t2), Math.round(t2 / G7)]);
        a2 += t2;
      }
      const r2 = km - o.length * G7, t = s - a2;
      if (G7 === 1 && r2 >= 0.95 && t > 0) {
        o.push([`${o.length + 1}km`, N5.pf(t / r2), Math.round(t / r2)]);
        return o;
      }
      if (r2 >= (G7 > 1 ? 0.1 : 0.05) && t > 0 && o.length) o.push([`${+km.toFixed(G7 > 1 ? 1 : 2)}km`, G7 > 1 ? mm(t) : mm(t), Math.round(t / r2)]);
      return o;
    })(x.ind ? null : rl ? x.sp : ((m) => {
      const F = [0.03, 0.01, 0, -0.01, 0.02, -0.02, 0.01, -0.01, -0.02, -0.04, 0.02, 0.01], o = [];
      let a2 = 0, b = 0, w = 0;
      for (let j = 0; j < Math.ceil(km); j++) w += (1 + F[j % 12]) * Math.min(1, km - j);
      for (let j = 0; j < m; j++) {
        b += (1 + F[j % 12]) * s / w;
        const c2 = Math.round(b);
        o.push(c2 - a2);
        a2 = c2;
      }
      return o;
    })(Math.floor(km)));
    return { i, r, km, s, G7, nc: !!(c && /트랙|공원/.test((c.ty || "") + (c.k || ""))), nm: rpn(r[1]), n0: r[1], dt: wide() ? typeof rcd === "function" ? rcd(r) : "" : `${T0.getMonth() + 1}월 ${r[0]}일`, q: q && q.length > 5 ? q : null, ph: x.im || "", shot: !!x.im, cph: c && c.ph || "", up: x.ind && !wide() ? 0 : x.up || 0, hr: x.hr || 0, wx: W0.t != null && x.wx !== 0 && x.dt === TODAY ? `${W0.t}°` : "", sp: wide() || x.sg7 && x.sg7.length ? sp : sp7 || [], wk: !!(x.sg7 && x.sg7.length), bd: x.bd7 || "", pin: wide() ? null : x.pin };
  };
  const RT = { e: 1.13, l: 1.13, t: 0.9, f: 0.82, h: 0.96, r: 0.88, x: 1.9, w: 1.9, rest: 1.9 }, mn8 = (s) => s >= 60 ? s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분` : `${s}초`, tr7 = (r, o) => {
    const t = r[5].t7, S_ = r[5].sg || [], H = S_.filter((z) => z.h && z.s >= 20 && z.km > 0.02);
    if (!H.length) return { n: t.n, g: t.g };
    const pf = (z) => N5.pf(z.s / z.km), same = H.every((z) => z.n === H[0].n && Math.abs(z.m - H[0].m) < 0.02), rs = S_.find((z, i) => z.r && i), q = /^(\d+(?:\.\d+)?k?m)/.exec(H[0].n) || [], lb2 = q[1] || mn8(Math.round(H[0].m * 60));
    let L;
    if (t.hn > 2) L = H.slice(0, 12).map((z, i) => [`${i + 1}회`, pf(z), Math.round(z.s / z.km), 1]);
    else L = (o.sp || []).map((x, j) => {
      const a2 = j * o.G7, b = Math.min(o.km, a2 + o.G7), v = H.reduce((u, z) => u + Math.max(0, Math.min(b, z.k0 + z.km) - Math.max(a2, z.k0)), 0);
      return [x[0], x[1], x[2], v > (b - a2) / 2 ? 1 : 0];
    });
    return { n: t.n, g: t.g, L, t: t.hn > 1 ? `${same ? lb2 + " " : ""}${H.length}회${rs && H.length > 1 ? `, 휴식 ${mn8(Math.round(rs.m * 60))}` : ""}` : `${mn8(H[0].s)} ${pf(H[0])} 페이스` };
  }, trn = (r, o) => {
    if (o.tr !== void 0) return o.tr;
    if (!wide() && r[5] && r[5].t7) return tr7(r, o);
    const D = new Date(T0);
    D.setDate(r[0]);
    const key = iso(D);
    let x = (Plan.d[key] || []).filter((z) => z.k === "run" && z.done).sort((a2, b2) => Math.abs((a2.dk || 0) - o.km) - Math.abs((b2.dk || 0) - o.km))[0];
    if (x && o.km > 0 && x.dk && Math.abs(x.dk - o.km) > 1.5) x = null;
    if (!x) return null;
    let q = null;
    try {
      q = x.g && T9.sg9(x);
    } catch {
    }
    const n = wide() || !x.g ? x.nn || T9.nm9(x) : TERM9(x), F = q ? P9.flat(q).map((s) => ({ n: s.n, m: s.m })) : [], hard = F.filter((s) => /^[tfhr]$/.test(s.n));
    if (!hard.length || !(o.km > 0)) return { n, g: x.g };
    const rest = (s) => !/^[eltfhr]$/.test(s.n), b = F.reduce((a2, s) => a2 + s.m * 60 / (RT[s.n] || 1.13), 0) / o.km, jit = [4e-3, -6e-3, 2e-3, -3e-3, 6e-3, -8e-3, 3e-3, 0], pc7 = (s, i) => Math.round(b * (RT[s.n] || 1.13) * (1 + jit[i % 8])), mn7 = (m) => m >= 1 ? m % 1 ? `${Math.floor(m)}분 ${Math.round(m % 1 * 60)}초` : `${m}분` : `${Math.round(m * 60)}초`, L = [];
    let c = 0;
    const P7 = r[5] && r[5].p7 || [];
    if (hard.length > 2) hard.forEach((s, i) => {
      const p = P7[i] || pc7(s, i);
      L.push([`${i + 1}회`, N5.pf(p), Math.round(p), 1]);
    });
    else {
      let d = 0, t = 0, t0 = 0, k = 1;
      const st2 = o.km < 13 ? 1 : 5, I = [];
      F.forEach((s, i) => I.push([s.m * 60, pc7(s, i), /^[tfhr]$/.test(s.n)]));
      for (const [sec, p, h] of I) {
        let left = sec / p;
        while (d + left >= k * st2 - 1e-6 && k * st2 <= o.km + 5e-3) {
          const u = k * st2 - d;
          t += u * p;
          {
            const v = Math.round(t - t0 + [2, -3, 1, -2, 3, -1, 2, -2][k % 8] * st2);
            L.push([`${k * st2}km`, st2 > 1 ? mm(v) : N5.pf(v), Math.round(v / st2), h ? 1 : 0]);
          }
          t0 = t;
          d = k * st2;
          left -= u;
          k++;
        }
        d += left;
        t += left * p;
      }
    }
    const hl = (h0, p) => {
      const q2 = h0.m * 60 / p;
      return h0.m * 60 % 30 > 0.6 && h0.m * 60 % 30 < 29.4 ? [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.6, 2, 3, 5].reduce((a2, z) => Math.abs(z - q2) < Math.abs(a2 - q2) ? z : a2) + "km" : mn7(h0.m);
    };
    const same = hard.every((s) => Math.abs(s.m - hard[0].m) < 0.02), rs = F.find((s, i) => rest(s) && i), ez = F.filter((s) => /^[el]$/.test(s.n));
    return { n, g: x.g, L, t: hard.length > 1 ? `${same ? hl(hard[0], pc7(hard[0], 0)) + " " : ""}${hard.length}회${rs ? `, 휴식 ${mn7(rs.m)}` : ""}` : `${mn7(hard[0].m)} ${N5.pf(P7[0] || pc7(hard[0], F.indexOf(hard[0])))} 페이스` };
  };
  const ST = {};
  const get = (i) => {
    const o = from(i);
    if (!o) return null;
    const s = ST[i] = ST[i] || {};
    if (s.bd) o.bd = s.bd;
    if (s.ph != null) o.ph = s.ph;
    if (!o.ph && s.sh === "ph") o.ph = o.cph;
    if (o.ph && window.PC7) {
      const c = COURSES.find((c2) => PC7.big(c2) === o.ph) || (o.ph === o.cph ? COURSES.find((c2) => c2.n === (o.n0 || o.nm)) : null), r = c && PC7.cr(c);
      if (r) o.cr = r[0];
    }
    o.on = s.on || { t: 1, p: 1, up: 1, nm: 1 };
    o.tr = trn(o.r, o);
    delete o.r;
    if (o.tr && o.tr.L && o.tr.L.length) o.sp = o.tr.L;
    o.sh = s.sh && SH.find((x) => x[0] === s.sh)[2](o) ? s.sh : def(o);
    return o;
  };
  R.fin7 = (p) => {
    const o = get(p.i);
    if (!o) return "";
    const av = SH.filter(([k, , f]) => k === "ph" ? 1 : f(o));
    return `<section class="k5 st5 wk5 mo5 fn7e"><div class="k5t k5tt"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="mo5t">완성본</b></div><div class="fn7w">${card(o)}</div>
<div class="fn7v">${av.map(([k, n]) => `<button class="${o.sh === k ? "on" : ""}" aria-pressed="${o.sh === k}" ${a("fn7s", k)}>${n}</button>`).join("")}</div><div class="fn7v b ${o.sh === "bd" ? "no" : ""}"><button ${a("fn7p")}>${ic("photo", 19)}사진 변경</button><button ${a("fn7o")}>${ic("tune", 19)}표시 항목</button></div><div class="fn7x">${((z) => wide() ? z.join("") : z.reverse().join(""))([`<button class="k5go gh" ${a("fn7sv", p.i)}>사진 저장</button>`, pbt(pk7(p.i), "k5go", "fn7g", p.i)])}</div></section>`;
  };
  const rf = () => {
    const o = get(cur().p.i), w = $q(".fn7w");
    if (w) w.innerHTML = card(o);
    {
      const v = $q(".fn7v.b");
      v && v.classList.toggle("no", o.sh === "bd");
    }
    document.querySelectorAll(".fn7v:not(.b) button").forEach((b) => {
      const k = b.dataset.a.split("|")[1], n = o.sh === k;
      b.classList.toggle("on", n);
      b.setAttribute("aria-pressed", n);
    });
  };
  const st = () => ST[cur().p.i] = ST[cur().p.i] || {};
  A.fn7s = (k) => {
    const s = st();
    if (k === "ph" && !get(cur().p.i).ph) return A.fn7p();
    s.sh = k;
    rf();
  };
  A.fn7p = () => {
    const o = get(cur().p.i), c7 = (M9.cl || COURSES).filter((c) => c.n === (o.n0 || o.nm) && window.PC7 && PC7.big(c)).map((c) => PC7.big(c)), L = [o.cph, ...c7, ...typeof MYP === "function" ? MYP() : []].filter((x, i, z) => x && z.indexOf(x) === i).slice(0, 9);
    sheet(`<div class="p mo5s"><h2 class="h2">사진</h2><label class="k5go gh fn7f">${ic("photo", 20)}앨범에서 선택<input type="file" accept="image/*" hidden></label><div class="mo5n">${L.map((p) => `<button aria-label="사진" ${a("fn7q", p)}><img src="${p}" alt=""></button>`).join("")}</div></div>`);
    const f = $q(".fn7f input");
    f.onchange = () => {
      const z = f.files && f.files[0];
      if (z) A.fn7q(URL.createObjectURL(z));
    };
  };
  A.fn7q = (p) => {
    const s = st();
    s.ph = p;
    s.sh = "ph";
    closeSheet();
    rf();
  };
  const ob = () => {
    const o = get(cur().p.i);
    return IT.filter(([, , f]) => f(o)).map(([k, n]) => `<li class="mo5r"><b>${n}</b><button class="sw7 ${o.on[k] ? "on" : ""}" role="switch" aria-checked="${!!o.on[k]}" aria-label="${n}" ${a("fn7t", k)}><i></i></button></li>`).join("");
  };
  A.fn7o = () => sheet(`<div class="p mo5s"><h2 class="h2">표시 항목</h2><ul class="t5l" id="fn7l">${ob()}</ul></div>`);
  A.fn7t = (k) => {
    const s = st(), o = get(cur().p.i);
    s.on = { ...o.on, [k]: o.on[k] ? 0 : 1 };
    const b = document.querySelector(`#fn7l [data-a="fn7t|${k}"]`);
    if (b) {
      b.classList.toggle("on", !!s.on[k]);
      b.setAttribute("aria-checked", !!s.on[k]);
    }
    rf();
  };
  A.rc207 = (q) => {
    q = typeof q === "string" ? JSON.parse(q) : q || {};
    ST[0] = { ...ST[0] || {}, bd: q.bd, sh: "bd" };
    go("fin7", { i: 0 });
  };
  const pk7 = (i) => {
    const r = RC[i];
    return r ? [r[0], r[2], r[3]].join("_") : "";
  }, pkg = () => GY ? ["gy", GY.nm, GY.s].join("_") : "", pub = (k) => !wide() && k ? FD.findIndex((x) => x.my && x.pk === k) : -1, opn = (k) => {
    MT.t = "feed";
    MT.f7 = "my";
    tabgo("meet", "meet", { t: "feed" });
    const i = pub(k);
    setTimeout(() => {
      const e = $q(`#view [data-a="fmore|${i}"]`);
      if (e) {
        const p = e.closest("article");
        if (p && i) p.scrollIntoView({ block: "start" });
      }
    }, 60);
  }, pbt = (k, cl, ...f) => !REAL.feed ? "" : pub(k) >= 0 ? `<button class="${cl} dn25" ${a(...f)}>${ic("check", 20)}게시됨</button>` : `<button class="${cl}" ${a(...f)}>피드에 게시</button>`;
  A.fn7g = (i) => {
    i = +i;
    const K = pk7(i);
    if (pub(K) >= 0) return opn(K);
    const Z = wide() ? 0 : snp9(), bk = stack.slice(), tb_ = tab;
    const o = get(i);
    FD.unshift({ pk: K, w: "me", kd: "f7", o7: o, p: o.nm, km: o.km, t: mm(o.s), ag: "방금", x: "", lk: 0, c: [], my: 1, sd: S.sd || "서울" });
    MT.t = "feed";
    MT.f7 = "my";
    tabgo("meet", "meet", { t: "feed" });
    Z ? toast("피드에 게시했어요", () => {
      bak9(Z);
      re();
    }) : toast("피드에 게시했어요");
  };
  A.fn7sv = (i) => sav(get(+i));
  A.fd7s = (i) => {
    const o = of(FD[+i]);
    closeSheet();
    if (o) setTimeout(() => sav(o), 260);
  };
  const png = async (o) => {
    const [, , PW, PH] = SZ.find((x) => x[0] === o.z) || ["", "", 1080, 1350], w = 540, h = PH / 2, H = document.createElement("div");
    H.className = "fn7h";
    H.style.cssText = `position:fixed;left:-3000px;top:0;width:${w}px;pointer-events:none`;
    H.innerHTML = card(o);
    (document.getElementById("app") || document.body).appendChild(H);
    try {
      const C = H.firstElementChild;
      C.style.borderRadius = "0";
      const m7 = H.querySelector(".fn7mp");
      if (m7) {
        const id = m7.id;
        MQ.delete(id);
        const c = document.createElement("canvas");
        await mpd(c, o, w, 1);
        const i = new Image();
        i.src = c.toDataURL("image/jpeg", 0.95);
        i.className = "fn7mp";
        m7.replaceWith(i);
      }
      await Promise.all([...H.querySelectorAll("img")].map((i) => i.decode().catch(() => {
      })));
      const T = [], R0 = C.getBoundingClientRect(), W0 = document.createTreeWalker(C, 4);
      for (let n; n = W0.nextNode(); ) {
        if (!n.data.trim()) continue;
        const e = n.parentElement, s = getComputedStyle(e);
        if (s.display === "none") continue;
        let op = 1;
        for (let p = e; p && p !== H; p = p.parentElement) op *= +getComputedStyle(p).opacity;
        T.push([n, e, s, op, `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`]);
      }
      await Promise.all(T.map(([n, , , , f]) => document.fonts.load(f, n.data).catch(() => {
      })));
      const cv = document.createElement("canvas");
      cv.width = PW;
      cv.height = PH;
      const g = cv.getContext("2d"), k = PW / w;
      const D = C.cloneNode(true);
      {
        const a2 = [...C.querySelectorAll(".fn7t")], b = [...D.querySelectorAll(".fn7t")];
        a2.forEach((e, i) => {
          b[i].style.width = e.offsetWidth + "px";
          b[i].style.height = e.offsetHeight + "px";
        });
      }
      await Promise.all([...D.querySelectorAll("img")].map(async (e) => {
        const r = await fetch(e.getAttribute("src")), b = await r.blob();
        e.setAttribute("src", await new Promise((z) => {
          const f = new FileReader();
          f.onload = () => z(f.result);
          f.readAsDataURL(b);
        }));
      }));
      let css = "";
      for (const s of document.styleSheets) {
        let L;
        try {
          L = s.cssRules;
        } catch {
          continue;
        }
        for (const r of L) if (/\.fn7|\.k7p/.test(r.cssText)) css += r.cssText;
      }
      {
        const q = getComputedStyle(C);
        css += "#app{" + [...new Set((css.match(/var\(--[\w-]+/g) || []).map((v2) => v2.slice(4)))].map((k2) => [k2, q.getPropertyValue(k2).trim()]).filter((v2) => v2[1] && !/url\(/.test(v2[1])).map((v2) => v2.join(":")).join(";") + "}";
      }
      css += "#app#app#app#app .fn7 *{color:transparent!important;text-shadow:none!important}";
      const x = new XMLSerializer().serializeToString(D), v = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" id="app" data-th="${document.getElementById("app")?.dataset.th || ""}" style="width:${w}px;height:${h}px"><style>${css.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</style>${x}</div></foreignObject></svg>`, G = new Image();
      G.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(v);
      await G.decode();
      g.drawImage(G, 0, 0, PW, PH);
      g.scale(k, k);
      for (const [n, e, s, op, f] of T) {
        g.save();
        g.font = f;
        g.globalAlpha = op;
        g.fillStyle = s.color;
        if ("letterSpacing" in g) g.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
        if (s.textShadow !== "none") {
          g.shadowColor = "#000a";
          g.shadowBlur = 3 * k;
        }
        const r = document.createRange(), M = g.measureText("가8"), A2 = M.fontBoundingBoxAscent, Dd = M.fontBoundingBoxDescent;
        if (/vertical/.test(s.writingMode)) {
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.letterSpacing = "0px";
          [...n.data].forEach((c, i) => {
            r.setStart(n, i);
            r.setEnd(n, i + 1);
            const b = r.getBoundingClientRect();
            if (b.height) g.fillText(c, b.left - R0.left + b.width / 2, b.top - R0.top + b.height / 2);
          });
        } else {
          r.selectNodeContents(n);
          const b = r.getClientRects()[0];
          if (b) {
            let t = n.data.trim();
            const lim = s.textOverflow === "ellipsis" ? e.getBoundingClientRect().right - b.left : 1e9;
            if (b.width > lim + 1) {
              while (t.length > 1 && g.measureText(t + "…").width > lim) t = t.slice(0, -1);
              t += "…";
            }
            g.fillText(t, b.left - R0.left, b.top - R0.top + (b.height - A2 - Dd) / 2 + A2);
          }
        }
        g.restore();
      }
      return await new Promise((z, n) => cv.toBlob((b) => b ? z(b) : n(), "image/jpeg", 0.94));
    } finally {
      H.remove();
    }
  };
  const of = (x) => {
    if (!x) return null;
    if (x.o7) return x.o7;
    const km = +x.km || 0, s = String(x.t || "").split(":").reduce((a2, b) => a2 * 60 + (+b || 0), 0), ph = x.im || x.img || x.ph || "";
    if (!km || !s) return null;
    return { km, s, nm: rpn(x.p || ""), n0: x.p, dt: "", ph, sh: ph ? "ph" : "tb", sp: [], on: { t: 1, p: 1, nm: 1 } };
  };
  let SV = null;
  const svo = () => ({ ...SV.o, z: S.sz7 || "kp" }), svn = () => `로봄 ${SV.o.sh === "gy" ? SV.o.nm + " " + SV.o.mi + (SV.o.un || "분") : SV.o.sh === "bd" ? bdn(SV.o.bd) : SV.o.km > 0 ? kf(SV.o.km) + "km" : mm(SV.o.s).replace(/:/g, "_")} ${SZ.find((x) => x[0] === (S.sz7 || "kp"))[1]}.jpg`;
  const sav = (o) => {
    SV = { o };
    if (!SZ.some((x) => x[0] === S.sz7)) S.sz7 = "kp";
    sheet(`<div class="p sv7"><h2 class="h2">사진 저장</h2><div class="sv7p">${card(svo())}</div><div class="sv7g" role="radiogroup" aria-label="저장 크기">${SZ.map(([k, n]) => `<button role="radio" aria-checked="${k === S.sz7}" class="${k === S.sz7 ? "on" : ""}" data-k="${k}" ${a("sv7z", k)}><i class="z${k}"></i>${n}</button>`).join("")}</div><button class="k5go" ${a("sv7s")}>저장</button></div>`);
  };
  A.sv7z = (k) => {
    S.sz7 = k;
    save();
    const p = $q(".sv7p");
    if (p) p.innerHTML = card(svo());
    document.querySelectorAll(".sv7g button").forEach((b) => {
      const n = b.dataset.k === k;
      b.classList.toggle("on", n);
      b.setAttribute("aria-checked", n);
    });
  };
  const DL = window.claude && window.claude.use ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null);
  A.sv7s = async () => {
    if (!SV || SV.b) return;
    SV.b = 1;
    const n = svn(), b7 = $q(".sv7 .k5go");
    if (b7) b7.setAttribute("aria-busy", "true");
    try {
      const b = await png(svo()), d = await Promise.race([DL, new Promise((r) => setTimeout(r, 1500))]);
      if (REAL.save) await REAL.save(b, n);
      else if (d) await d.save({ filename: n, data: b });
      else {
        const u = URL.createObjectURL(b), l = document.createElement("a");
        l.href = u;
        l.download = n;
        l.click();
        setTimeout(() => URL.revokeObjectURL(u), 4e3);
      }
      closeSheet();
      toast("사진을 저장했어요");
    } catch (e) {
      window.__e7 = e;
      toast("사진을 저장할 수 없어요");
    } finally {
      if (SV) SV.b = 0;
      if (b7) b7.removeAttribute("aria-busy");
    }
  };
  const two = (o) => {
    const K = hasM(o) ? ["tb", "rd"] : ["tb"], s = ST[0] = ST[0] || {}, v = K.includes(s.sh) ? s.sh : s.sh = K[0];
    setTimeout(() => {
      const q = $q(".rd7v"), b = q && q.querySelector(".rd7c.on");
      if (!b) return;
      const x = b.offsetLeft - (q.clientWidth - b.offsetWidth) / 2;
      if (Math.abs(q.scrollLeft - x) > 2 && !(q._h > Date.now())) {
        q._h = Date.now() + 300;
        q.scrollLeft = x;
      }
    }, 0);
    return `<div class="rd7v ${K.length < 2 ? "one" : ""}" onscroll="FN7.sc(this)">${K.map((k) => `<button class="rd7c ${k === v ? "on" : ""}" data-k="${k}" aria-pressed="${k === v}" aria-label="${k === "tb" ? "기록" : "지도"} 인증" ${a("rd7s", k)}>${card({ ...o, sh: k })}<i class="rd7k">${ic("check", 18)}</i></button>`).join("")}</div><div class="rd7g">${K.map((k) => `<button class="${k === v ? "on" : ""}" data-k="${k}" aria-pressed="${k === v}" ${a("rd7s", k)}>${k === "tb" ? "기록" : "지도"}</button>`).join("")}<button class="e" ${a("go", "fin7", '{"i":0}')}>${ic("tune", 18)}수정</button></div>`;
  };
  const mark7 = (k) => {
    ST[0] = ST[0] || {};
    ST[0].sh = k;
    document.querySelectorAll(".rd7v [data-k],.rd7g [data-k]").forEach((b) => {
      const n = b.dataset.k === k;
      b.classList.toggle("on", n);
      b.setAttribute("aria-pressed", n);
    });
  };
  A.rd7s = (k) => {
    const v = $q(".rd7v"), b = v && v.querySelector(`[data-k="${k}"]`);
    if (!b) return;
    v._h = Date.now() + 600;
    v.scrollTo({ left: b.offsetLeft - (v.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
    mark7(k);
  };
  const sc = (v) => {
    if (v._h > Date.now()) return;
    clearTimeout(v._t);
    v._t = setTimeout(() => {
      let m = null, d = 1e9;
      for (const b of v.children) {
        const q = Math.abs(b.offsetLeft + b.offsetWidth / 2 - v.scrollLeft - v.clientWidth / 2);
        if (q < d) d = q, m = b;
      }
      if (m && !m.classList.contains("on")) mark7(m.dataset.k);
    }, 90);
  };
  {
    const o = R.rdone;
    R.rdone = (x) => {
      const h = o(x);
      if (wide()) return h;
      if (Run.e < 60) return `<section class="rd7 s496"><div class="rd7t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b>저장 안 됨</b><button class="q61dn" ${a("rsv")}>닫기</button></div><div class="s496b"><b class="n">${mm(Math.floor(Run.e))}</b><small>1분부터 저장</small></div></section>`;
      rlog();
      const r = RC[0];
      if (!r || !r[5]) return h;
      const O = Run.o || {}, q = r[5];
      if (!q.x7) {
        q.x7 = 1;
        q.wx = 1;
        if (O.im7) {
          q.im = O.im7;
        }
        if (!wide() && N90.pin) {
          const v = N90.pin();
          if (v != null) q.pin = v;
        }
        const sg = (Run.sg || []).filter((z) => /[ftr]/.test(z.c || "") || /^[ftrh]$/.test(z.k9 || ""));
        if (wide() && sg.length > 1 && N90.now) q.sg7 = sg.slice(0, 10).map((z, i) => {
          const p = O._p7 && O._p7[i];
          return p ? [`${i + 1}회`, mm(p), Math.round(p)] : null;
        }).filter(Boolean);
        ST[0] = null;
        delete ST[0];
      }
      const ff = h.indexOf(qask && '<div class="p9-') > 0 ? "" : "", o7 = get(0), fe = feels();
      return `<section class="rd7"><div class="rd7t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b>기록 저장됨</b><button class="q61dn" ${a("rsv")}>완료</button></div>${two(o7)}<div class="rd7b">${pbt(pk7(0), "k7b", "fn7g", 0)}<button class="k7b gh" ${a("fn7sv", 0)}>사진 저장</button></div><div class="p rd7f">${qask()}${fe}</div></section>`;
    };
  }
  let GY = null;
  const gyo = (p) => {
    const L = PL.dm && PL.dm.size ? [...PL.dm] : SET(p.id).mv;
    return { sh: "gy", nm: SET(p.id).n, dt: wide() ? "오늘" : `${T0.getMonth() + 1}월 ${T0.getDate()}일`, mi: p.s == null ? p.m : p.s < 60 ? Math.round(p.s) : Math.round(p.s / 60), un: p.s < 60 ? "초" : "분", n: 0, km: 0, s: p.s || p.m * 60, mv: [...new Set(L.map((k) => MOVES[k] && MOVES[k].n).filter(Boolean))].slice(0, 10) };
  };
  {
    const o = R.pdone;
    R.pdone = (p) => {
      if (wide() || !p.n || !p.id) return o(p);
      const g = GY = gyo(p);
      return `<section class="rd7"><div class="rd7t"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b>${p.s < 60 && !p.add ? "1분 미만, 기록 안 됨" : "기록 저장됨"}</b><button class="q61dn" ${a("back")}>완료</button></div><div class="rd7c">${card(g)}</div><div class="rd7b">${pbt(pkg(), "k7b", "gy7g")}<button class="k7b gh" ${a("gy7s")}>사진 저장</button></div><div class="p rd7f">${qask()}${feels()}</div></section>`;
    };
  }
  A.gy7g = () => {
    const K = pkg();
    if (pub(K) >= 0) return opn(K);
    const Z = wide() ? 0 : snp9();
    FD.unshift({ pk: K, w: "me", kd: "f7", o7: GY, p: GY.nm, km: 0, t: "", ag: "방금", x: "", lk: 0, c: [], my: 1, sd: S.sd || "서울" });
    MT.t = "feed";
    MT.f7 = "my";
    tabgo("meet", "meet", { t: "feed" });
    Z ? toast("피드에 게시했어요", () => {
      bak9(Z);
      re();
    }) : toast("피드에 게시했어요");
  };
  A.gy7s = () => sav(GY);
  return { card, get, from, mm, path, png, ST, wide, sc, sav, SZ, of };
})();
