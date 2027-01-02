const SKW0 = [], SK = { h: kstHour(), n0: kstHour(), sc: "", hint: 0 };
const td10 = () => !document.querySelector("#app.wide"), hh24 = (h, z) => td10() ? `${h % 24}시` : hh(h, z), wet = (x) => x.mm || x.sn || 0, isn = (x) => !!x.sn;
const rlv = (x) => x.sn ? x.sn < 1 ? ["약한 눈", 1] : x.sn < 3 ? ["보통 눈", 2] : ["강한 눈", 3] : !x.mm ? ["없음", 0] : x.mm < 3 ? ["약한 비", 1] : x.mm < 15 ? ["보통 비", 2] : x.mm < 30 ? ["강한 비", 3] : ["매우 강한 비", 4];
const amt = (x) => x.sn ? x.sn + "cm" : x.mm + "mm";
function wsc(k) {
}
const SKL = () => W.filter((x) => x.h >= SK.n0 && x.h <= SK.n0 + 8), dayw = (h) => h >= 24 ? "내일 " : "";
const st2 = (x) => x.sn ? "snow" : stof(x);
IC.bolt = "M13 3L5 13.500h5.500L9.500 21 19 10h-6z";
IC.shirt = "M8 4L4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 2-7 2-8 0z";
const ST2 = { bolt: "번개 예보예요", good: "러닝하기 좋아요", rain: "비 오는 중", snow: "눈 오는 중", wet: "길이 젖어 있어요", ice: "길이 얼 수 있어요", dust: "미세먼지 나쁨", rest: "한밤이에요" }, dst = dsy;
/** 비도 먼지도 없지만 아주 춥거나 더운 때. 체감 영하 15도 아래, 33도 위(기상청 한파, 폭염 특보의 값). */
const hot9 = (x) => { const f = Math.round(chill(x.t, x.w)); return f <= -15 || x.t <= -12 ? "매우 추워요" : x.t >= 33 || f >= 33 ? "매우 더워요" : ""; };
const ngood = () => {
  const z = W.filter((x) => x.h >= SK.n0), i = z.findIndex((x) => st2(x) === "good");
  if (i < 0) return null;
  let e = i;
  while (z[e + 1] && st2(z[e + 1]) === "good") e++;
  return { s: z[i].h, e: z[e].h + 1 };
};
function skt() {
  return skt0().map((t) => typeof t === "string" ? t.replace(/(새벽|아침|낮|오후|저녁|밤) (\d+)시/g, "$1 $2시") : t);
}
const rnd1 = (v) => Math.round(v * 10) / 10, wq10 = () => {
  const L = W.filter((x) => x.h >= SK.n0), i = L.findIndex(wet);
  if (i < 0 || L[i].h - SK.n0 > 24) return { L, i: -1, nx: i < 0 ? 0 : L[i].h };
  let e = i;
  while (L[e + 1] && wet(L[e + 1])) e++;
  const Z = L.slice(i, e + 1), R2 = [];
  Z.forEach((x) => {
    const k = isn(x), z = R2.at(-1);
    if (z && z.k === k) z.v += wet(x);
    else R2.push({ k, s: x.h, v: wet(x) });
  });
  const sm = (k) => rnd1(R2.filter((r) => r.k === k).reduce((s, r) => s + r.v, 0));
  return { L, i, s: L[i].h, e: L[e].h + 1, R: R2, end: e === L.length - 1 && L[e].h === W.at(-1).h, mm: sm(false), cm: sm(true) };
};
const dh10 = (h) => h === 48 ? "내일 밤" : dayw(h) + hh24(h), rn10 = (k) => k ? "눈" : "비";
function sktp() {
  const q = wq10(), n = q.L[0];
  if (q.i >= 0) {
    const [a2, b] = q.R, far = q.e > SK.n0 + 8, sum = "총 " + [q.mm ? q.mm + "mm" : "", q.cm ? q.cm + "cm" : ""].filter(Boolean).join(", "), til = q.end ? "내일까지 계속" : dh10(q.e) + "까지";
    if (q.i === 0 && !b) return [q.end ? `내일까지 계속 ${rn10(a2.k)}` : `${dh10(q.e)}까지 ${rn10(a2.k)}`, sum];
    return [b ? `${q.i ? dh10(q.s) + "부터" : "지금"} ${rn10(a2.k)}, ${b.s >= 24 && q.s >= 24 && q.i ? hh24(b.s) : dh10(b.s)}부터 ${rn10(b.k)}` : `${dh10(q.s)}부터 ${rn10(a2.k)}`, far ? `${sum}, ${til}` : sum];
  }
  const e = n.H >= 19 ? 31 : 24, c = q.L.findIndex((x) => x.h < e && (x.pp >= 30 || x.cl > 1)), u = n.H >= 19 ? "내일 아침까지" : "밤까지", dry = `${q.nx ? dh10(q.nx) : "내일 밤"}까지 비 없음`;
  if (st2(n) === "dust") {
    const g = q.L.find((x) => x.g10 != null && x.g25 != null && !dusty(x));
    return [dst(n), g ? `${dh10(g.h)}부터 좋음` : n.fc ? dry : `${n.bn} ${n.bn === "미세먼지" ? n.pm : n.pf}`];
  }
  return [c === 0 ? `${u} 흐림` : c > 0 ? `${dh10(q.L[c].h)}부터 흐림` : `${u} ${q.L.some((x) => x.h < e && x.cl) ? "구름" : "맑음"}`, dry];
}
function skt0() {
  if (td10()) return sktp();
  const L = W.filter((x) => x.h >= SK.n0), n = L[0], i = L.findIndex(wet);
  const rn = (x) => isn(x) ? "눈" : "비", g = ngood(), gt = g && g.s > SK.n0 ? `${dayw(g.s)}${hh24(g.s)}부터 러닝하기 좋아요` : "";
  if (i >= 0 && i <= 8) {
    let e = i;
    while (L[e + 1] && wet(L[e + 1])) e++;
    const Z = L.slice(i, e + 1), pk = Z.reduce((a2, b) => wet(b) > wet(a2) ? b : a2), sum = Math.round(Z.reduce((s, x) => s + (isn(x) === isn(pk) ? wet(x) : 0), 0) * 10) / 10, u = isn(pk) ? "cm" : "mm", end = dayw(L[e].h + 1) + hh24(L[e].h + 1);
    if (td10()) {
      const sum2 = Math.round(L.slice(0, 9).reduce((s, x) => s + (isn(x) === isn(pk) ? wet(x) : 0), 0) * 10) / 10;
      return i === 0 ? [`${end}까지 ${rn(pk)}`, `총 ${sum2}${u}`] : [`${dayw(L[i].h)}${hh24(L[i].h)}부터 ${rn(pk)}`, `총 ${sum2}${u}`];
    }
    if (i === 0) return [`${end}에 ${rn(n)} 그쳐요`, `지금 ${rlv(n)[0]}${pk !== n ? `, ${hh24(pk.h)}에 가장 강해요` : ""}<br>${end}까지 총 ${sum}${u}`];
    return [`${dayw(L[i].h)}${hh24(L[i].h)}부터 ${rn(pk)}`, `${rlv(pk)[0]}, 총 ${sum}${u}<br>${((b) => b ? hh24(b.h) + "에 번개, " : Z.length > 1 ? hh24(pk.h) + "에 가장 강하고 " : "")(Z.find((x) => x.lt))}${end}에 그쳐요`];
  }
  if (td10()) {
    const c = L.slice(0, 9).findIndex((x) => x.pp >= 30), e = night(n.h) ? "내일 아침까지" : "밤까지";
    return st2(n) === "dust" ? [dst(n), g && g.s > SK.n0 ? `${dayw(g.s)}${hh24(g.s)}부터 좋음` : `미세먼지 ${n.pm}`] : [c === 0 ? `${e} 흐림` : c > 0 ? `${dayw(L[c].h)}${hh24(L[c].h)}부터 흐림` : `${e} 맑음`, "비 없음"];
  }
  if (st2(n) === "dust") return [dst(n), gt || "오늘은 실내 러닝을 추천해요"];
  if (night(n.h)) return ["비 없는 맑은 밤이에요", `${n.t}도, 바람 ${n.w}m. 내일 아침까지 비 없어요`];
  return ["지금 러닝하기 좋아요", "밤까지 비 없이 맑아요"];
}
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), mixc = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), cs = (c) => `rgb(${c.map((v) => v | 0)})`;
const skc = (x) => {
  const H = x.h % 24, d = H >= 19 || H < 6, k = H === 17 || H === 18 || H === 6;
  return (x.sn ? d ? ["#2b3c69", "#7a8fba"] : k ? ["#4d6390", "#a5b5d2"] : ["#5f7da6", "#b9cbe0"] : x.mm >= 15 ? d ? ["#0c1530", "#26375a"] : ["#2c3d55", "#5d7288"] : x.mm ? d ? ["#142142", "#34486f"] : k ? ["#2c3f64", "#5d7296"] : ["#3f5a7c", "#8199b3"] : x.pm > 80 ? d ? ["#3a3428", "#6e6046"] : ["#7f7d78", "#c9b48c"] : d ? ["#0f1b45", "#33498c"] : k ? ["#3c57a2", "#d08f8c"] : x.pp >= 30 ? ["#3f76b4", "#92b7da"] : ["#256fc9", "#79b6ee"]).map(hx);
};
const ease = (t) => t * t * (3 - 2 * t);
function Scene(cv, C, o) {
  if (C.length === 1) C = [{ ...C[0], x: 0 }, { ...C[0], lt: 0, x: cv.clientWidth }];
  const D = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * D;
  cv.height = h * D;
  const g = cv.getContext("2d");
  g.scale(D, D);
  const base = o.base, top = o.top, n = C.length, X = C.map((c) => c.x), cw = X[1] - X[0];
  const at = (f, x) => {
    if (x <= X[0]) return f(C[0]);
    for (let i = 1; i < n; i++) if (x <= X[i]) {
      const t = ease((x - X[i - 1]) / (X[i] - X[i - 1]));
      return f(C[i - 1]) * (1 - t) + f(C[i]) * t;
    }
    return f(C[n - 1]);
  };
  const K = [];
  C.forEach((c, i) => {
    const p = C[i - 1], m = wet(c);
    if (o.mid) {
      K.push([c.x, m]);
      return;
    }
    if (m && !(p && wet(p))) K.push([i ? c.x : c.x - cw, i ? 0 : m]);
    if (m) K.push([c.x + cw / 2, m]);
    else if (p && wet(p)) K.push([c.x, 0]);
    else K.push([c.x, 0]);
  });
  K.sort((a2, b2) => a2[0] - b2[0]);
  const amount = (x) => {
    if (!K.length || x <= K[0][0]) return K[0] ? K[0][1] : 0;
    for (let i = 1; i < K.length; i++) if (x <= K[i][0]) {
      const [a2, p] = K[i - 1], [b2, q] = K[i];
      return p + (q - p) * ease((x - a2) / Math.max(1, b2 - a2));
    }
    return K.at(-1)[1];
  };
  const MXD = C.some(isn) && C.some((c) => c.mm && !isn(c)), SA = MXD ? (() => {
    const L = C.filter(wet), A2 = [];
    for (let x = -12; x <= w + 12; x++) A2.push(isn(L.reduce((p, c) => Math.abs(c.x + cw / 2 - x) < Math.abs(p.x + cw / 2 - x) ? c : p)) ? 1 : 0);
    return A2;
  })() : 0, sa = (x) => SA ? SA[Math.max(0, Math.min(w + 24, Math.round(x) + 12))] : o.snow ? 1 : 0;
  if (MXD) o = { ...o, snow: 0 };
  const hg = (v, s) => v <= 0 ? 0 : Math.min(o.mx, (s ? 14 + v * 13 : 8 + Math.log2(1 + v) * 17) * (o.mx / 90)), wy = (x) => base - hg(amount(x), sa(x)) * Math.min(1, amount(x) * 3);
  const bgc = document.createElement("canvas");
  bgc.width = w;
  bgc.height = h;
  const b = bgc.getContext("2d"), SC = C.map(skc);
  const CX = [];
  for (let x = 0; x < w; x++) {
    let i = 1;
    while (i < n - 1 && x > X[i]) i++;
    const t = ease(Math.max(0, Math.min(1, (x - X[i - 1]) / (X[i] - X[i - 1]))));
    CX.push([...mixc(SC[i - 1][0], SC[i][0], t), ...mixc(SC[i - 1][1], SC[i][1], t)]);
  }
  let BL = CX;
  const br = Math.round(o.bl || cw * (o.mid ? 0.5 : 1.25));
  for (let k = 0; k < 3; k++) {
    const s = Array(6).fill(0), q = [], g_ = (i) => BL[Math.max(0, Math.min(w - 1, i))];
    for (let i = -br; i <= br; i++) g_(i).forEach((v, c) => s[c] += v);
    for (let x = 0; x < w; x++) {
      q.push(s.map((v) => v / (2 * br + 1)));
      const p = g_(x - br), z = g_(x + br + 1);
      for (let c = 0; c < 6; c++) s[c] += z[c] - p[c];
    }
    BL = q;
  }
  for (let x = 0; x < w; x++) {
    const A2 = BL[x].slice(0, 3), B = BL[x].slice(3), gr2 = b.createLinearGradient(0, 0, 0, h);
    gr2.addColorStop(0, cs(A2));
    gr2.addColorStop(0.42, cs(mixc(A2, B, 0.25)));
    gr2.addColorStop(1, cs(B));
    b.fillStyle = gr2;
    b.fillRect(x, 0, 1.5, h);
  }
  if (o.shade) {
    const G = b.createLinearGradient(0, 0, 0, o.shade);
    G.addColorStop(0, "rgba(8,20,52,.26)");
    G.addColorStop(0.7, "rgba(8,20,52,.16)");
    G.addColorStop(1, "rgba(8,20,52,0)");
    b.fillStyle = G;
    b.fillRect(0, 0, w, o.shade);
  }
  let sd = 7;
  const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, dk = (c) => {
    const H = c.h % 24;
    return H >= 19 || H < 6 ? 1 : 0;
  };
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * (base - 20), al = at((c) => dk(c) && !wet(c) && !(c.pm > 80) ? 1 : 0, x) * (0.25 + rnd() * 0.6);
    if (al > 0.03) {
      b.fillStyle = `rgba(255,255,255,${al})`;
      b.beginPath();
      b.arc(x, y, 0.5 + rnd() * 0.9, 0, 7);
      b.fill();
    }
  }
  const c0 = C.findIndex((c) => !wet(c) && c.pp < 40 && !(c.cl > 1));
  if (c0 >= 0 && o.sun !== 0 && (c0 === 0 || dk(C[c0]))) {
    const c = C[c0], mo = dk(c), x = Math.max(o.sx || 34, c.x + (o.sx ? 0 : 6)), y = o.sy || top + 16, r = o.sr || 15, al = c.pm > 80 ? 0.45 : 1;
    const G = b.createRadialGradient(x, y, r * 0.6, x, y, r * (mo ? 4 : 7));
    G.addColorStop(0, mo ? "rgba(255,246,214,.34)" : `rgba(255,232,150,${0.62 * al})`);
    G.addColorStop(1, "rgba(255,232,150,0)");
    b.fillStyle = G;
    b.fillRect(0, 0, w, h);
    b.fillStyle = mo ? "#fdf3d4" : c.pm > 80 ? "#f0d9a4" : "#ffe28a";
    b.beginPath();
    if (mo) {
      b.arc(x, y, r, -1.2, 2.2);
      b.quadraticCurveTo(x + r * 0.35, y + r * 0.1, x + r * Math.cos(-1.2), y + r * Math.sin(-1.2));
    } else b.arc(x, y, r, 0, 7);
    b.fill();
  }
  const CL = [];
  for (let x = -20; x < w + 20; x += o.mid ? 18 : 22) {
    const cl = at((c) => wet(c) ? 1 : c.pp >= 30 || c.cl > 1 ? 0.75 : c.cl ? 0.4 : c.pm > 80 ? 0 : 0, x);
    if (cl > 0.06) CL.push({ x: x + rnd() * 12, y: top + 6 + rnd() * 20, r: (16 + rnd() * 13) * (o.cl || 1), a: cl, d: at((c) => wet(c) ? Math.min(1, 0.45 + wet(c) / 14) : 0.1, x), k: at(dk, x), s: rnd() * 7 });
  }
  CL.forEach((c) => {
    const z = mixc(mixc([244, 248, 253], [104, 122, 150], c.d), [62, 76, 112], c.k * 0.6).map((e) => e | 0), k = document.createElement("canvas");
    k.width = k.height = 80;
    const q = k.getContext("2d"), G = q.createRadialGradient(40, 40, 0, 40, 40, 40);
    G.addColorStop(0, `rgba(${z},.9)`);
    G.addColorStop(0.55, `rgba(${z},.55)`);
    G.addColorStop(1, `rgba(${z},0)`);
    q.fillStyle = G;
    q.fillRect(0, 0, 80, 80);
    c.im = k;
  });
  const mxm = Math.max(0.01, ...C.map(wet)), N = o.snow ? Math.min(170, 60 + mxm * 45) : mxm > 0.02 && K.some((k) => k[1]) ? Math.min(o.nmax || 210, 46 + mxm * 22) : 0, P = [];
  const born = (p) => {
    for (let t = 0; t < 40; t++) {
      const x = Math.random() * (w + 20) - 10, m = amount(x);
      if (m > 0 && Math.random() < (o.snow ? 0.25 + m / 3 : 0.18 + Math.sqrt(m) / Math.sqrt(Math.max(3, mxm)))) {
        p.x = x;
        p.m = m;
        break;
      }
      p.m = 0;
    }
    p.y = top + 14 + Math.random() * 16;
    p.z = 0.55 + Math.random() * 0.45;
    p.s = sa(p.x);
    p.v = (p.s ? 0.55 + Math.random() * 0.5 : 5.2 + Math.min(4, p.m * 0.18) + Math.random() * 2) * p.z;
    p.q = Math.random() * 7;
    return p;
  };
  for (let i = 0; i < N; i++) {
    const p = born({});
    p.y = top + 14 + Math.random() * (base - top - 14);
    P.push(p);
  }
  const R2 = [], wind = at((c) => c.w, w * 0.6), sl = o.snow ? wind * 0.05 : 0.12 * wind * 0.5, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0, T = 0;
  const HZ = C.some((c) => c.pm > 80) ? Array.from({ length: 46 }, () => ({ x: Math.random() * w, y: top + Math.random() * (base - top), r: 0.8 + Math.random() * 1.7, v: 0.1 + Math.random() * 0.25 })) : [];
  function water(ph, off, al) {
    g.beginPath();
    g.moveTo(0, base + 1);
    for (let x = 0; x <= w; x += 4) {
      const a2 = amount(x), y = wy(x) + (o.snow ? 0 : Math.sin(x * 0.055 + ph) * Math.min(2.2, a2 * 1.4) + Math.sin(x * 0.021 - ph * 0.7) * Math.min(1.6, a2)) + off * Math.min(1, a2);
      g.lineTo(x, Math.min(base + 1, y));
    }
    g.lineTo(w, base + 1);
    g.closePath();
    g.fillStyle = al;
    g.fill();
  }
  function bolt(b2) {
    const k = o.mid ? 0.74 : 1.1, p = (T + b2.q * 60) % 260 / 260, fl = p < 0.05 ? 1 - p / 0.05 : p > 0.07 && p < 0.12 ? (1 - (p - 0.07) / 0.05) * 0.7 : 0, x = b2.x + (o.mid ? w / n * 0.27 : 0), y = o.mid ? top + 4 : top + 8;
    if (fl) {
      const G = g.createRadialGradient(x, y + 16, 4, x, y + 16, 80 * k);
      G.addColorStop(0, `rgba(255,238,170,${0.55 * fl})`);
      G.addColorStop(1, "rgba(255,238,170,0)");
      g.fillStyle = G;
      g.fillRect(x - 90, y - 60, 180, 190);
    }
    g.beginPath();
    [[8, 0], [-5, 19], [2, 19], [-4, 38], [13, 13], [5, 13], [11, 0]].forEach(([a2, c], i) => g[i ? "lineTo" : "moveTo"](x + a2 * k, y + c * k));
    g.closePath();
    g.fillStyle = fl ? "#fff6c9" : "#ffd02e";
    g.strokeStyle = "rgba(20,24,50,.45)";
    g.lineWidth = 1;
    g.lineJoin = "round";
    g.stroke();
    g.fill();
  }
  function draw() {
    g.clearRect(0, 0, w, h);
    g.drawImage(bgc, 0, 0, w, h);
    CL.forEach((c) => {
      const s = c.r * 2.7, x = c.x + Math.sin(T * 6e-3 + c.s) * 5;
      g.globalAlpha = c.a * 0.8;
      g.drawImage(c.im, x - s / 2, c.y - s * 0.36, s, s * 0.72);
    });
    g.globalAlpha = 1;
    BT.forEach(bolt);
    if (o.snow || MXD) {
      g.fillStyle = "#fff";
      P.forEach((p) => {
        if (!p.m || !p.s) return;
        g.globalAlpha = (0.5 + p.z * 0.45) * (p.y > top + 44 && p.y < top + 96 ? 0.4 : 1);
        g.beginPath();
        g.arc(p.x + Math.sin(T * 0.03 + p.q) * 3, p.y, p.z * (o.mid ? 1.5 : 2.1), 0, 7);
        g.fill();
      });
    }
    if (!o.snow) {
      g.strokeStyle = "#e4f0ff";
      g.lineCap = "round";
      P.forEach((p) => {
        if (!p.m || p.s) return;
        const l = (7 + Math.min(13, p.m * 1.1)) * p.z * (o.mid ? 0.7 : 1);
        g.globalAlpha = (0.24 + p.z * 0.4) * (p.y > top + 36 && p.y < top + 94 ? 0.55 : 1);
        g.lineWidth = p.z * (p.m >= 15 ? 1.9 : 1.35);
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - sl * l * 0.55, p.y + l);
        g.stroke();
      });
    }
    g.globalAlpha = 1;
    if (MXD) for (let x = 0; x < w; ) {
      const s = sa(x);
      let e = x;
      while (e < w && sa(e) === s) e++;
      if (s) {
        g.save();
        g.beginPath();
        g.rect(x, 0, e - x, h);
        g.clip();
        water(0, 0, "rgba(255,255,255,.94)");
        g.restore();
      }
      x = e;
    }
    if (MXD) {
      g.save();
      g.beginPath();
      for (let x = 0; x < w; ) {
        const s = sa(x);
        let e = x;
        while (e < w && sa(e) === s) e++;
        if (!s) g.rect(x, 0, e - x, h);
        x = e;
      }
      g.clip();
    }
    if (o.snow) {
      water(0, 0, "rgba(255,255,255,.94)");
    } else {
      const G = g.createLinearGradient(0, base - o.mx, 0, base);
      G.addColorStop(0, "rgba(120,184,255,.72)");
      G.addColorStop(1, "rgba(36,104,232,.92)");
      water(T * 0.035, -3, "rgba(170,212,255,.34)");
      water(T * 0.05 + 2, 1, G);
      g.lineWidth = 1;
      R2.forEach((r) => {
        g.globalAlpha = (1 - r.t) * 0.42;
        g.strokeStyle = "#eaf4ff";
        g.beginPath();
        g.ellipse(r.x, r.y, 2 + r.t * 6, 0.8 + r.t * 1.9, 0, 0, 7);
        g.stroke();
      });
      g.globalAlpha = 1;
    }
    if (MXD) g.restore();
    HZ.forEach((p) => {
      g.globalAlpha = 0.42 * at((c) => c.pm > 80 ? 1 : 0, p.x);
      g.fillStyle = "#f2dcae";
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
    });
    g.globalAlpha = 1;
  }
  function step(k) {
    T += k;
    P.forEach((p) => {
      p.y += p.v * k;
      p.x -= sl * p.v * 0.5 * k;
      const y = wy(p.x);
      if (p.y > y - (p.s ? 0 : 3)) {
        if (!p.s && p.m && R2.length < 12 && Math.random() < 0.22) R2.push({ x: p.x, y: Math.min(base - 2, y + 1), t: 0 });
        born(p);
      }
    });
    for (let i = R2.length; i--; ) if ((R2[i].t += 0.05 * k) > 1) R2.splice(i, 1);
    HZ.forEach((p) => {
      p.x += p.v * k;
      if (p.x > w) p.x = 0;
    });
  }
  const BT = C.filter((c) => c.lt).map((c) => ({ x: c.x + (o.mid ? 0 : cw * 0.5), q: Math.random() * 5 }));
  let vis = true;
  const io = new IntersectionObserver((e) => {
    vis = e[0].isIntersecting;
  });
  io.observe(cv);
  const tick = (t) => {
    if (!cv.isConnected) {
      io.disconnect();
      return;
    }
    if (vis && t - last > 30) {
      const k = Math.min(2.4, (t - last) / 16.7);
      last = t;
      step(k);
      draw();
    }
    requestAnimationFrame(tick);
  };
  draw();
  if (!still && !o.still) requestAnimationFrame(tick);
  else io.disconnect();
  return { wy, amount };
}
const SKX = (h) => 24 + (h - SK.n0) * ((SKX.w || 390) - 66) / 8, SKB = 212, SKT = 0;
function skax() {
  const L = SKL(), M = {}, i = L.findIndex(wet);
  if (i > 0) M[L[i].h] = [isn(L[i]) ? "눈 시작" : "비 시작", 1];
  L.forEach((x, k) => {
    if (x.lt && !M[x.h] && !(L[k - 1] || {}).lt) M[x.h] = ["번개", 2];
    if (k && !wet(x) && wet(L[k - 1])) M[x.h] = ["그침", 0];
  });
  if (td10()) {
    const sky = (x) => wet(x) ? isn(x) ? "눈" : "비" : st2(x) === "dust" ? "먼지" : x.pp >= 30 ? "흐림" : "맑음";
    for (const h in M) if (M[h][1] === 1) M[h][0] = M[h][0].split(" ")[0];
    for (let k = 1; k < L.length; k++) if (wet(L[k]) && (!wet(L[k - 1]) || isn(L[k]) !== isn(L[k - 1]))) M[L[k].h] = [isn(L[k]) ? "눈" : "비", 1];
    if (!M[L[0].h]) M[L[0].h] = [sky(L[0]), wet(L[0]) ? 1 : 3];
    for (let k = 1; k < L.length; k++) {
      const x = L[k], p = L[k - 1];
      if (!M[x.h] && !wet(x) && !wet(p) && sky(x) !== sky(p) && !(M[p.h] && M[p.h][1] === 0)) M[x.h] = [sky(x), 3];
    }
    if (Object.keys(M).length > 5) {
      for (const h in M) if (M[h][1] === 3 && +h !== L[0].h) delete M[h];
    }
  }
  return L.map((x, k) => {
    const m = M[x.h], l = k ? td10() && (!m || k > 1 && (M[L[k - 1].h] || [0, 3])[1] < 3 || L[k + 1] && (M[L[k + 1].h] || [0, 3])[1] < 3) ? String(x.h % 24) : hh24(x.h, 1) : "지금";
    return `<button class="skh ${m ? "mk" + m[1] : ""}" style="left:${SKX(x.h)}px" data-h="${x.h}" ${a("skh", x.h)} aria-label="${dayw(x.h)}${hh24(x.h)}${m ? " " + m[0] : ""}"><b>${l}</b>${m ? `<i>${m[1] === 2 ? gi("bolt", 15) : m[1] === 1 ? gi(isn(x) ? "flake" : "drop", 14) : ""}${m[0]}</i>` : ""}</button>`;
  }).join("");
}
function skgo() {
  if (td10()) return skgo10();
  const L = SKL(), o = [];
  L.forEach((x, i) => {
    if (st2(x) !== "good") return;
    const z = o.at(-1);
    if (z && z[1] === x.h) z[1] = x.h + 1;
    else o.push([x.h, x.h + 1]);
  });
  return o.map(([s, e]) => {
    const p = SKX(s), q = Math.min(SKX(e), (SKX.w || 390) - 14);
    return q - p < 34 ? "" : `<span class="skg" style="left:${p - (s === SK.n0 ? 10 : 0)}px;width:${q - p + (s === SK.n0 ? 10 : 0)}px">${q - p > (S.fs === "big" ? 112 : 74) ? "<em>러닝하기 좋아요</em>" : ""}</span>`;
  }).join("");
}
const h12 = (x) => x % 12 || 12, pre10 = (h) => h % 24 === 0 ? "밤" : h % 24 === 12 ? "낮" : h % 24 < 6 ? "새벽" : h % 24 < 12 ? "오전" : h % 24 < 18 ? "오후" : "밤", rx10 = (s, e) => {
  if (N5.ph()) return s === SK.n0 ? `지금~${e % 24}시` : `${s % 24}~${e % 24}시`;
  const p = pre10(s), q = pre10(e);
  return (s === SK.n0 ? "지금" : p + " " + h12(s)) + "~" + (s === SK.n0 || q !== p && !(p === "오전" && q === "낮") ? q + " " : "") + h12(e) + "시";
}, rg10 = (s, e) => N5.ph() ? rx10(s, e) : s === SK.n0 ? `지금~${h12(e)}시` : `${h12(s)}~${h12(e)}시`;
function skgo10() {
  const L = SKL(), o = [], W_ = SKX.w || 390;
  L.forEach((x) => {
    if (wet(x)) return;
    const z = o.at(-1), d = bd9(x);
    if (z && z[1] === x.h && z[2] === d) z[1] = x.h + 1;
    else o.push([x.h, x.h + 1, d]);
  });
  const Q = o;
  if (!Q.length) return "";
  const b = Q.reduce((p, q) => q[1] - q[0] > p[1] - p[0] ? q : p), end = (z) => {
    let e = z[1];
    if (e <= L.at(-1).h) return e;
    while (e < 24 && W.some((x) => x.h === e && st2(x) === "good")) e++;
    return e;
  }, rz = (z) => {
    const e = end(z);
    return z[0] === SK.n0 && e >= 24 ? "지금부터 밤까지" : rg10(z[0], e);
  };
  return Q.map((z) => {
    const p = Math.max(10, SKX(z[0]) - (z[0] === SK.n0 ? 14 : 0)), q = Math.min(SKX(z[1]), W_ - 12);
    return `<span class="gr10 ${z === b ? "" : "b"} ${z[2] ? "bd" : ""}" style="left:${p}px;width:${q - p}px"></span>`;
  }).join("");
}
const DG2 = { 0: "보통", 1: "나쁨" }, gcol = (g) => g === "좋음" ? "#1c8fe0" : g === "보통" ? "#12935a" : g === "나쁨" ? "#e07a00" : "#d8361f";
const lvs = (k, v) => k === "uv" ? v < 3 ? ["낮음", 1] : v < 6 ? ["보통", 2] : v < 8 ? ["높음", 3] : ["매우 높음", 4] : ((g) => [g, ["좋음", "보통", "나쁨", "매우 나쁨"].indexOf(g) + 1])(gr(v, k)[0]), LVC = ["", "#1c8fe0", "#12935a", "#e07a00", "#d8361f"], tcol = (t) => {
  const L = [[-8, [74, 96, 230]], [2, [47, 125, 246]], [10, [24, 160, 190]], [17, [38, 166, 98]], [24, [240, 158, 28]], [31, [232, 66, 40]]];
  let i = 0;
  while (i < L.length - 2 && t > L[i + 1][0]) i++;
  const [p, x] = L[i], [q, y] = L[i + 1], k = Math.max(0, Math.min(1, (t - p) / (q - p)));
  return `rgb(${x.map((c, j) => Math.round(c + (y[j] - c) * k))})`;
};
const skval = () => {
  const x = W.find((q) => q.h === SK.h) || W[0], D = W.filter((q) => q.day === x.day).map((q) => q.t), lo = Math.min(...D), hi = Math.max(...D);
  return { x, lo, hi, f: Math.round(chill(x.t, x.w)), k: (x.t - lo) / Math.max(1, hi - lo) };
};
const thead = (x) => {
  const st = st2(x), hc = st === "good" ? hot9(x) : "", ok = st === "good" && !hc;
  return `<span class="f1 thd${st === "dust" ? " du7" : ""}"><b class="d">${x.h === SK.n0 ? "지금" : dayw(x.h) + hh24(x.h)}</b><span class="${ok ? "ok" : "no"}">${ok ? ic("check", 17) : st === "bolt" ? gi("bolt", 17) : ""}${hc || (st === "dust" ? dst(x) : ST2[st])}</span></span>`;
}, thw = (x) => x.h === SK.n0 ? thead(x) : thead(x).replace(/<b class="d">[^<]*/, `<b class="d">${x.h < 24 ? "오늘" : "내일"} ${hh24(x.h)}`);
const ppk = (p) => p ? (0.16 + p * 82e-4).toFixed(3) : 0.05, rtxt = (x) => wet(x) ? `${rlv(x)[0]} <b>${amt(x)}</b>` : x.pp >= 30 ? "가능성 있음" : "비 없음";
function skv() {
  const { x, lo, hi, f, k } = skval();
  return `<div class="row skhr" id="skhr">${thead(x)}${tact(x)}</div>
<div class="sk3"><div class="sk3c tc_" style="--tc:${tcol(x.t)};--k:${k.toFixed(3)}"><span class="lb">기온</span><b class="n big_"><i id="v_t">${x.t}</i>°</b><span class="tkr"><i></i></span><span class="tkl n"><i id="v_lo">${lo}°</i><i id="v_hi">${hi}°</i></span><span class="ft">체감 <b id="v_f">${f}°</b></span></div>
<div class="sk3c rc_" style="--pp:${ppk(x.pp)}"><span class="lb" id="v_rn">${x.sn ? "눈" : "비"}</span><span class="drw"><svg viewBox="0 0 60 76" width="56" height="71" aria-hidden="true"><defs><clipPath id="drc"><path d="M30 3C42 20 56 33 56 49A26 25 0 0 1 4 49C4 33 18 20 30 3z"/></clipPath><linearGradient id="drg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb0ff"/><stop offset="1" stop-color="#1450d8"/></linearGradient></defs><path d="M30 3C42 20 56 33 56 49A26 25 0 0 1 4 49C4 33 18 20 30 3z" fill="color-mix(in srgb,var(--rn) 15%,var(--bg))"/><g clip-path="url(#drc)"><g class="lvl"><path class="wv b" d="M-60 6Q-45 0-30 6T0 6T30 6T60 6T90 6T120 6V90H-60z" fill="#8cc6ff"/><path class="wv" d="M-60 8Q-45 3-30 8T0 8T30 8T60 8T90 8T120 8V90H-60z" fill="url(#drg)"/></g></g><path d="M15 47c0 8 5 13 11 15" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".6"/></svg><b class="n"><i id="v_pp">${x.pp}</i><small>%</small></b></span><span class="ft" id="v_mm">${rtxt(x)}</span></div>
<div class="sk3c wc_ ${x.w >= 5 ? "st" : ""}" style="--wd:${x.vec + 90}deg;--ws:${(5.6 / (x.w + 0.9)).toFixed(2)}s;--wa:${Math.min(1, 0.35 + x.w * 0.13).toFixed(2)}"><span class="lb">바람<svg class="wdg" width="22" height="22" viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-8 0H7M1.500-5.500L7 0 1.500 5.500"/></svg></span><span class="wfl" aria-hidden="true"><svg viewBox="-60 -60 120 120"><g class="wdg">${[-44, -33, -22, -11, 0, 11, 22, 33, 44].map((y, i) => {
    const d = `M-80 ${y}C-50 ${y - 7} -30 ${y + 7} 0 ${y}S50 ${y - 7} 80 ${y}`;
    return `<path class="wl" d="${d}"/><path class="wm" d="${d}" style="animation-delay:${-(i * 1.7 % 2.9).toFixed(2)}s"/>`;
  }).join("")}</g></svg></span><b class="n"><i id="v_w">${x.w}</i><small>m/s</small></b><span class="ft" id="v_wd">${skwd(x)}</span></div></div>
<div class="sk4" id="sk4">${sk4(x)}</div>`;
}
const sk4 = (x) => sk4r(x);
function skvu() {
  const e = $("#skv");
  if (!e) return;
  if (!e.querySelector(".sk3")) {
    e.innerHTML = skv();
    return;
  }
  const { x, lo, hi, f, k } = skval(), T = (i, v) => {
    const q = $("#" + i);
    if (q && q.innerHTML !== String(v)) q.innerHTML = v;
  };
  $("#skhr").innerHTML = thead(x) + tact(x);
  T("v_t", x.t);
  T("v_lo", lo + "°");
  T("v_hi", hi + "°");
  T("v_f", f + "°");
  T("v_rn", x.sn ? "눈" : "비");
  T("v_pp", x.pp);
  T("v_mm", rtxt(x));
  T("v_w", x.w);
  T("v_wd", skwd(x));
  const t = e.querySelector(".tc_").style, r = e.querySelector(".rc_").style, w = e.querySelector(".wc_");
  t.setProperty("--tc", tcol(x.t));
  t.setProperty("--k", k.toFixed(3));
  r.setProperty("--pp", ppk(x.pp));
  w.style.setProperty("--wd", x.vec + 90 + "deg");
  w.style.setProperty("--ws", (5.6 / (x.w + 0.9)).toFixed(2) + "s");
  w.style.setProperty("--wa", Math.min(1, 0.35 + x.w * 0.13).toFixed(2));
  w.classList.toggle("st", x.w >= 5);
  $("#sk4").innerHTML = sk4(x);
}
const wmmk = () => {
  const L = SKL(), pk = Math.max(...L.map(wet));
  if (td10()) {
    const o = [];
    let u = 0;
    L.forEach((x) => {
      const z = o.at(-1);
      if (!wet(x)) return;
      if (z && z.v === wet(x) && z.s === isn(x) && z.h + z.n === x.h) z.n++;
      else o.push({ h: x.h, n: 1, v: wet(x), s: isn(x) });
    });
    return o.map((z) => {
      const h = z.h + (z.n - 1) / 2, f = z.v === Math.max(...o.filter((q) => q.s === z.s).map((q) => q.v)) && !(u & (z.s ? 2 : 1));
      if (f) u |= z.s ? 2 : 1;
      return `<span class="skm" data-m="${h}" style="left:${SKX(h + 0.5)}px"><b class="n">${z.v}${f ? `<small>${z.s ? "cm" : "mm"}</small>` : ""}</b></span>`;
    }).join("");
  }
  return L.filter(wet).map((x) => `<span class="skm" data-m="${x.h}" style="left:${SKX(x.h + 0.5)}px"><b class="n">${wet(x)}${wet(x) === pk ? `<small>${isn(x) ? "cm" : "mm"}</small>` : ""}</b></span>`).join("");
};
function sktemp() {
  const L = SKL(), t = L.map((x) => x.t), lo = Math.min(...t), r = Math.max(3, Math.max(...t) - lo);
  return L.map((x, i) => `<span class="skt n" style="left:${SKX(x.h)}px;top:${58 - (x.t - lo) / r * 12}px">${x.t}°<i class="${x.pp >= 50 ? "hi" : ""}">${td10() ? i ? x.pp : `${isn(x) ? "눈" : "비"} ${x.pp}%` : x.pp + "%"}</i></span>`).join("");
}
A.skh = (h) => skset(+h);
function skset(h, quiet) {
  SK.h = Math.max(SK.n0, Math.min(SK.n0 + 8, h));
  const q = $("#skh");
  if (!q) return;
  q.style.transform = `translateX(${SKX(SK.h)}px)`;
  $$(".skh").forEach((e) => e.classList.toggle("on", +e.dataset.h === SK.h));
  if (quiet) return;
  skvu();
  WE.h = SK.h;
  clearTimeout(SK.tm);
  SK.tm = setTimeout(() => {
    if (td10()) return A.we(SK.h);
    if (window.O218) O218.rst();
    const b = $("#wearb");
    if (b) b.innerHTML = wear2();
  }, 200);
}
const DPT = [["새벽", 0, 6], ["아침", 6, 11], ["낮", 11, 17], ["저녁", 17, 21], ["밤", 21, 24]];
function dparts(d) {
  return DPT.map(([n, s, e]) => {
    const L = W.filter((x) => x.day === d && x.h >= SK.n0 && x.H >= s && x.H < e);
    if (!L.length) return null;
    const pk = L.reduce((p, q) => wet(q) > wet(p) ? q : p), m = L[L.length >> 1], sm = (k) => Math.round(L.reduce((v, x) => v + (x[k] || 0), 0) * 10) / 10;
    return { n, h: m.h, t: m.t, w: m.w, pm: m.pm, cl: m.cl, lt: L.some((x) => x.lt) ? 1 : 0, mm: pk.sn ? 0 : pk.mm, sn: pk.sn || 0, sum: pk.sn ? sm("sn") + "cm" : pk.mm ? sm("mm") + "mm" : "", pp: Math.max(...L.map((x) => x.pp)) };
  }).filter(Boolean);
}
function dayln(d) {
  const L = W.filter((x) => x.day === d && x.h >= SK.n0), Z = [];
  L.forEach((x, i) => {
    if (!wet(x)) return;
    const z = Z.at(-1);
    if (z && z.at(-1).h === x.h - 1) z.push(x);
    else Z.push([x]);
  });
  if (Z.length) {
    const z = Z.reduce((p, q) => q.reduce((v, x) => v + wet(x), 0) > p.reduce((v, x) => v + wet(x), 0) ? q : p), sn = isn(z[0]), sum = Math.round(z.reduce((v, x) => v + (isn(x) === sn ? wet(x) : 0), 0) * 10) / 10, n = sn ? "눈" : "비", u = sn ? "cm" : "mm";
    return z[0].h === SK.n0 ? `${hh24(z.at(-1).h + 1)}까지 ${n}, 총 ${sum}${u}` : `${hh24(z[0].h)}부터 ${n}, 총 ${sum}${u}`;
  }
  if (L.some((x) => x.pm > 80 || x.pf > 35)) return "비 없음, 미세먼지 나쁨";
  return d ? "하루 내내 비 없어요" : "밤까지 비 없어요";
}
const bd9 = (x) => N5.ph() && !wet(x) && (/나쁨/.test(gr(x.pm, "pm")[0]) || /나쁨/.test(gr(x.pf, "pf")[0]));
const dry12 = (run, X, d, n) => {
  const G = run((x) => !wet(x) && !bd9(x)), B9 = run(bd9), R2 = run((x) => wet(x)), k0 = S.fs === "big" ? 1.12 : 1, w = (($("#app") || {}).clientWidth || 390) - 66, all = (z) => z[1] - z[0] >= n, pw = (z) => (X(z[1]) - X(z[0])) / 100 * w, wd = (t, q) => [...t].reduce((v, c) => v + (c >= "가" ? 0.94 : c === " " ? 0.3 : c === "~" ? 0.58 : 0.57), 0) * q + 7;
  const SG7 = [...G.map((z) => ({ z, g: 1 })), ...B9.map((z) => ({ z, b: 1 })), ...R2.map((z) => ({ z }))].sort((p, q) => p.z[0] - q.z[0]);
  SG7.forEach((o) => o.p = pw(o.z));
  SG7.forEach((o) => {
    const m = o.b ? 33 * k0 : (o.g ? 18 : 12) * (o.g ? k0 : 1);
    if (o.p < m) {
      const b = SG7.reduce((q, v) => v.p > q.p ? v : q, SG7[0]);
      if (b !== o && b.p - (m - o.p) > 40) {
        b.p -= m - o.p;
        o.p = m;
      }
    }
  });
  let x0 = SG7.length ? X(SG7[0].z[0]) / 100 * w : 0, tl = 0;
  SG7.forEach((o) => {
    o.x = x0;
    x0 += o.p;
  });
  const inn = (p, L) => {
    for (const [t, q] of L) if (wd(t, q * k0) <= p) return `<b style="font-size:calc(${(q * k0).toFixed(1)}px)">${t}</b>`;
    return "";
  }, dp = '<svg class="dp7" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1c2.600 3.600 4.500 6 4.500 8.700A4.500 4.500 0 0 1 6 14.300a4.500 4.500 0 0 1-4.500-4.600C1.500 7 3.400 4.600 6 1z"/></svg>', fl = '<svg class="dp7 s" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1v14M2 4.500l12 7M14 4.500l-12 7"/></svg>', st7 = (a2, b, z) => {
    tl = 1;
    const f = (v) => `<i class="${String(v).length > 1 ? "d2" : ""}">${v}</i>`;
    return `<b class="st7">${f(a2 === "지금" ? z[0] % 24 : a2)}<u></u>${f(b)}</b>`;
  };
  const H = SG7.map(({ z, g, b: b9, p, x }) => {
    const at = `left:${(x / w * 100).toFixed(2)}%;width:${(p / w * 100).toFixed(2)}%`;
    if (b9) {
      const h = `${z[0] === SK.n0 ? "지금" : z[0] % 24}~${z[1] % 24 || 24}`;
      return `<span class="bd" style="${at}" aria-label="미세먼지 나쁨 ${h}시">${inn(p - 6, all(z) ? [["종일 먼지", 15], ["먼지", 15], ["먼지", 13]] : [["먼지 " + h + "시", 15], ["먼지 " + h + "시", 13.5], ["먼지", 15], ["먼지", 13]])}</span>`;
    }
    if (!g) {
      const s = W.some((x2) => x2.h === z[0] && isn(x2)), t = s ? "눈" : "비";
      return `<span class="w ${s ? "sn" : ""}" style="${at}">${p >= 12 ? s ? fl : dp : ""}${p >= 44 ? `<b style="font-size:calc(${15 * k0}px)">${all(z) ? "종일 " : ""}${t}</b>` : ""}</span>`;
    }
    const a2 = z[0] === SK.n0 ? "지금" : z[0] % 24, b = z[1] % 24 || 24;
    return `<span style="${at}" aria-label="비 없음 ${a2}~${b}시">${p >= (all(z) ? 90 : 99) * k0 ? ic("shoe", 16) : ""}${all(z) ? inn(p, [["비 없음", 15]]) : inn(p, [[a2 + "~" + b + "시", 15], [a2 + "~" + b + "시", 13.5], [a2 + "~" + b, 14], [a2 + "~" + b, 13]]) || ""}</span>`;
  }).join("");
  return `<span class="g12 ${tl ? "tl7" : ""}">${H}</span>`;
};
function twoday() {
  return [0, 1].map((d) => {
    const P = dparts(d), L = W.filter((x) => x.day === d && x.h >= SK.n0), t = W.filter((x) => x.day === d).map((x) => x.t), D = dadd(T0, d), run = (f) => {
      const G = [];
      L.forEach((x) => {
        if (!f(x)) return;
        const z = G.at(-1);
        if (z && z[1] === x.h) z[1] = x.h + 1;
        else G.push([x.h, x.h + 1]);
      });
      return G;
    }, G2 = run((x) => st2(x) === "good").sort((p, q) => q[1] - q[0] - (p[1] - p[0])).slice(0, 2).filter((z) => z[1] - z[0] > 1 || !d && z[0] === SK.n0).sort((p, q) => p[0] - q[0]), gt = ([s, e]) => {
      const p = !d && s === SK.n0 ? "지금" : hh24(s), q = hh24(e), k = p.split(" ")[0];
      return q.startsWith(k + " ") ? p.replace("시", "") + " ~ " + q.slice(k.length + 1) : p + " ~ " + q;
    }, dr = run((x) => dusty(x)), lt = run((x) => x.lt);
    if (td10()) {
      const h0 = L[0].h, h1 = L.at(-1).h + 1, X = (h) => (h - h0) / (h1 - h0) * 100, big = G2.reduce((p, q) => !p || q[1] - q[0] > p[1] - p[0] ? q : p, null), h2 = (s, e) => `${s === SK.n0 ? "지금" : s % 24}~${e % 24 || 24}시`, pk = L.reduce((p, q) => wet(q) > wet(p) ? q : p), all = (z) => z[1] - z[0] >= L.length;
      const tk = [...d ? [] : [[h0, "지금"]], ...(d ? [[0, "0시"], [6, "6시"], [12, "12시"], [18, "18시"], [24, "24시"]] : [[6, "6시"], [12, "12시"], [18, "18시"], [21, "21시"], [24, "24시"]]).map(([k, n]) => [d * 24 + k, n, k]).filter(([k, , q]) => k >= h0 && k <= h1 && (d ? q !== 21 : k - h0 > 1.4 && (q !== 21 || h1 - h0 < 20)))];
      const pos = (z, lo, hi) => {
        const m = X((z[0] + z[1]) / 2);
        return m < lo ? `left:${Math.max(3, X(z[0]))}%;transform:none` : m > hi ? `right:${Math.max(3, 100 - X(z[1]))}%;left:auto;transform:none` : `left:${m}%`;
      };
      return `<button class="dcd d10 dy${d}" ${a("hrs", d)} aria-label="${d ? "내일" : "오늘"} 한 시간마다 보기"><span class="dch"><b class="d">${d ? "내일" : "오늘"}</b><span>${md(D)} ${WD[D.getDay()]}요일</span><span class="f1"></span><span class="n">${Math.min(...t)}° ~ ${Math.max(...t)}°</span>${ic("right", 20)}</span>
<span class="ddc"><canvas data-d="${d}"></canvas>${dr.slice(0, 2).map((z) => `<span class="z10" style="left:${X(z[0])}%;width:${X(z[1]) - X(z[0])}%"></span>${N5.ph() ? "" : `<span class="y10" style="${pos(z, 27, 73)}">미세먼지 나쁨${all(z) ? "" : " " + h2(...z)}</span>`}`).join("")}${lt.map((z) => `<span class="b10" style="left:${X(z[0] + 0.5)}%">${z[0] % 24}시</span>`).join("")}${P.map((p) => `<span class="ddp" style="left:${Math.max(7, Math.min(93, X(p.h + 0.5)))}%"><span class="n">${p.t}°</span><i>${(W.find((x) => x.day === d && x.h === Math.round(p.h)) || p).pp}%</i></span>`).join("")}${wet(pk) ? `<span class="m10${isn(pk) ? " sn" : ""}" style="left:${Math.max(8, Math.min(92, X(pk.h + 0.5)))}%">${amt(pk)}</span>` : ""}${dry12(run, X, d, L.length)}</span>
<span class="a10">${tk.map(([k, n]) => {
        const x = X(k);
        return `<i style="${x < 3 ? "left:0;transform:none" : x > 97 ? "right:0;left:auto;transform:none" : `left:${x}%`}">${n}</i>`;
      }).join("")}</span></button>`;
    }
    return `<button class="dcd dy${d}" ${a("hrs", d)} aria-label="${d ? "내일" : "오늘"} 한 시간마다 보기"><span class="dch"><b class="d">${d ? "내일" : "오늘"}</b><span>${md(D)} ${WD[D.getDay()]}요일</span><span class="f1"></span><span class="n">${Math.min(...t)}° ~ ${Math.max(...t)}°</span>${ic("right", 20)}</span>
<b class="dcl">${dayln(d)}</b>
<span class="ddc"><canvas data-d="${d}"></canvas>${P.map((p, i) => `<span class="ddp" style="left:${(i + 0.5) / P.length * 100}%;width:${100 / P.length}%"><b>${p.n}</b><span class="n">${p.t}°</span><i>${p.pp}%</i><em>${p.sum || "&nbsp;"}</em></span>`).join("")}</span>
<span class="dcg"><span>${ic("shoe", 20)}<b>추천 시간</b><i>${G2.length ? G2.map(gt).join("<br>") : "실내 러닝"}</i></span>${lt.length ? `<span>${gi("bolt", 20)}<b>번개</b><i>${lt.map((z) => hh24(z[0])).join(", ")}</i></span>` : ""}${dr.length ? `<span>${gi("mask", 20)}<b>미세먼지 나쁨</b><i>${dr.slice(0, 2).map((z) => z[1] - z[0] === L.length ? "종일" : gt(z)).join("<br>")}</i></span>` : ""}</span></button>`;
  }).join("");
}
const nrun = () => {
  for (const d of [0, 1]) for (const x of (Plan.d[iso(dadd(T0, d))] || []).filter((x2) => x2.k === "run" && !x2.done && !x2.sk).sort((p, q) => (p.t || "19:00") < (q.t || "19:00") ? -1 : 1)) {
    const h = d * 24 + +(x.t || "19:00").split(":")[0];
    if (h > SK.n0 && h <= W.at(-1).h) return [h, 1];
  }
  const L = W.filter((x) => x.h > SK.n0 && x.H >= 6 && x.H < 22), ok = (h) => {
    const x = W.find((q) => q.h === h);
    return x && st2(x) === "good";
  }, g = ok(19) && SK.n0 < 19 ? 19 : (L.find((x) => ok(x.h) && ok(x.h + 1)) || L.find((x) => ok(x.h)) || {}).h;
  return g ? [g, 0] : [[...L].sort((p, q) => (p.lt ? 1 : 0) - (q.lt ? 1 : 0) || wet(p) - wet(q) || p.pp - q.pp || p.h - q.h)[0]?.h ?? W.at(-1).h, 1];
};
const wcel = () => {
  const [r, pl] = nrun();
  return [[SK.n0, "지금", ""], [r, pl ? "다음 러닝" : "추천 시간", (r < 24 ? "오늘 " : "내일 ") + hh24(r)], r > 28 && r < 36 ? [43, "내일 저녁", hh24(43)] : [31, "내일 아침", hh24(31)]];
};
const DP4 = [["새벽", 0, 5, 3], ["아침", 5, 10, 7], ["낮", 10, 17, 13], ["저녁", 17, 21, 19], ["밤", 21, 24, 22]], dpx = (H) => DP4.findIndex((p) => H >= p[1] && H < p[2]);
const c4h = (d, p) => {
  const [, s, e, r] = DP4[p], L = W.filter((x) => x.day === d && x.H >= s && x.H < e && x.h >= SK.n0);
  if (!L.length) return null;
  if (L[0].h === SK.n0) return SK.n0;
  const y = (Plan.d[hdk(d * 24)] || []).filter((x) => x.k === "run" && !x.done && !x.sk && x.t).map((x) => d * 24 + +x.t.split(":")[0]).find((h) => L.some((x) => x.h === h));
  if (y != null) return y;
  const Q = L.filter(wet);
  if (Q.length * 2 >= L.length) return Q.reduce((a2, b) => wet(b) > wet(a2) ? b : a2).h;
  const z = L.find((x) => x.H >= r && !(p === 1 && dark(x.H))) || L.at(-1);
  return z.h;
};
const wc4 = () => {
  const n = SK.n0 % 24, C = (n < 10 ? [[0, 1], [0, 2], [0, 3], [1, 1]] : n < 17 ? [[0, 2], [0, 3], [1, 2], [1, 3]] : n < 21 ? [[0, 3], [1, 1], [1, 2], [1, 3]] : [[0, 4], [1, 1], [1, 2], [1, 3]]).map(([d, p]) => ({ d, p, h: c4h(d, p) })).filter((c) => c.h != null), h = WE.h, x = W.find((q) => q.h === h);
  if (x) {
    let c = C.find((c2) => c2.h === h) || C.find((c2) => c2.d === x.day && c2.p === dpx(x.H));
    if (!c) {
      c = C.filter((c2) => c2.d === x.day).sort((a2, b) => Math.abs(a2.p - dpx(x.H)) - Math.abs(b.p - dpx(x.H)))[0] || C[0];
      c.p = dpx(x.H);
    }
    c.h = h;
    c.on = 1;
  }
  return C;
};
const w4h = () => {
  for (const d of [0, 1]) for (const x of (Plan.d[hdk(d * 24)] || []).filter((x2) => x2.k === "run" && !x2.done && !x2.sk && x2.t).sort((p, q) => p.t < q.t ? -1 : 1)) {
    const h = d * 24 + +x.t.split(":")[0];
    if (h >= SK.n0 && h <= W.at(-1).h) return h;
  }
  WE.h = -1;
  return (wc4()[0] || { h: SK.n0 }).h;
};
const wear4 = () => {
  let x = W.find((q) => q.h === WE.h);
  if (!x) {
    WE.h = w4h();
    x = W.find((q) => q.h === WE.h) || W[0];
  }
  const y = window.O218 ? O218.mix(x) : x;
  return `<div class="owc c4">${wc4().map((c) => {
    const q = W.find((z) => z.h === c.h) || W[0];
    return `<button class="${c.on ? "on" : ""}" aria-pressed="${!!c.on}" data-h="${c.h}" ${a("we", c.h)}><span>${c.d ? "내일" : "오늘"}</span><b>${DP4[c.p][0]}</b><i class="n">${q.t}°</i></button>`;
  }).join("")}</div><div class="row skhr owt">${window.O218 && O218.on() ? O218.hd(y) : thw(x) + tact(x)}</div>${window.O218 ? O218.row(x) : ""}${wsl4(y)}`;
};
const wsl4 = (y) => {
  const C = wc4(), i = Math.max(0, C.findIndex((c) => c.on));
  return `<div class="wlk9 w4s"><div class="w4t" style="transform:translate3d(${-i * 100}%,0,0)">${C.map((c, k) => `<div class="w4c${k === i ? " on" : ""}" data-h="${c.h}"${k === i ? "" : " data-cold"}>${k === i ? lookw(y) : ""}</div>`).join("")}</div></div>`;
};
const wear2 = () => {
  if (td10()) return wear4();
  const x = W.find((q) => q.h === WE.h) || W[0], y = window.O218 && !document.querySelector("#app.wide") ? O218.mix(x) : x;
  return `<div class="owc">${wcel().map(([h, n, t]) => {
    const q = W.find((z) => z.h === h) || W[0];
    return `<button class="${x.h === h ? "on" : ""}" aria-pressed="${x.h === h}" ${a("we", h)}><b>${n}</b><span>${t || hh24(h)}</span><i>체감 <b class="n">${Math.round(chill(q.t, q.w))}°</b></i></button>`;
  }).join("")}</div><div class="row skhr owt">${window.O218 && !document.querySelector("#app.wide") && O218.on() ? O218.hd(y) : thead(x) + tact(x)}</div>${window.O218 && !document.querySelector("#app.wide") ? O218.row(x) : ""}<div class="wlk9">${lookw(y)}</div>`;
};
window.WEAR2 = wear2;
window.WSW = /* @__PURE__ */ (() => {
  let tm = 0, D = null, mv = 0;
  const S4 = () => $("#wearb .w4s"), T4 = () => $("#wearb .w4t"), CC = () => $$("#wearb .w4c"), ix = () => CC().findIndex((e) => e.classList.contains("on")), idle = (f) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 60);
  const card = (h) => {
    const z = LZ, x = W.find((q) => q.h === +h);
    LZ = null;
    const t = x ? `<div class="lkw">${lookCard(x)}</div>` : "";
    LZ = z;
    return t;
  }, make = (e) => {
    e.dataset.cold = "";
    e.dataset.k = e.dataset.h;
    e.innerHTML = card(e.dataset.h);
    const im = e.querySelector(".ph img");
    im && im.decode && im.decode().catch(() => {
    });
  }, hot = (e) => {
    e.removeAttribute("data-cold");
    WX5.heat(e);
  };
  const fill = () => {
    CC().forEach((e) => {
      if (!e.classList.contains("on") && e.dataset.k !== e.dataset.h) make(e);
    });
    warm();
  };
  const warm = () => {
    clearTimeout(tm);
    tm = setTimeout(() => idle(() => {
      if (D || mv || !S4()) return;
      const i = ix(), L = CC(), e = L.filter((e2) => e2.hasAttribute("data-cold") && e2.dataset.k).sort((a2, b) => Math.abs(L.indexOf(a2) - i) - Math.abs(L.indexOf(b) - i))[0];
      if (!e) return;
      const im = e.querySelector(".ph img");
      if (!im || im.complete) hot(e);
      warm();
    }), 160);
  };
  const hd = () => {
    const x = W.find((q) => q.h === WE.h) || W[0], y = window.O218 ? O218.mix(x) : x, o = $("#wearb .owt");
    o.innerHTML = window.O218 && O218.on() ? O218.hd(y) : thw(x) + tact(x);
    window.O218 && O218.row(x);
    $$("#wearb .owc button").forEach((b) => {
      const n = +b.dataset.h === WE.h;
      b.classList.toggle("on", n);
      b.setAttribute("aria-pressed", n);
    });
    return y;
  };
  const put = (i, an) => {
    const t = T4();
    if (!t) return;
    t.style.transition = an ? "transform .26s cubic-bezier(.22,.8,.3,1)" : "none";
    t.style.transform = `translate3d(${-i * 100}%,0,0)`;
  };
  const rest = () => {
    clearTimeout(mv);
    mv = setTimeout(() => {
      mv = 0;
      const e = CC()[ix()];
      if (e && e.hasAttribute("data-cold")) hot(e);
      WX5.hold(0);
      warm();
    }, 300);
  };
  const sel = (i, an) => {
    const L = CC(), e = L[i];
    if (!e) return;
    const o = L[ix()];
    if (e === o) {
      put(i, an);
      rest();
      return;
    }
    WX5.hold(1);
    LZ = null;
    const od = o && (window.O218 && O218.on() || o.querySelector(".ph.z"));
    if (window.O218) O218.rst();
    WE.h = +e.dataset.h;
    if (!e.innerHTML) make(e);
    if (o) {
      o.classList.remove("on");
      o.dataset.k = od ? "" : o.dataset.h;
    }
    e.classList.add("on");
    LX = W.find((q) => q.h === WE.h);
    put(i, an);
    hd();
    rest();
    if (od) setTimeout(() => D || fill(), 700);
  };
  const at = () => {
    const s = S4();
    if (!s || s._w) return;
    s._w = 1;
    let x0 = 0, y0 = 0, t0 = 0, w = 0;
    s.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || LZ !== null) return;
      D = { id: e.pointerId, on: 0, i: ix(), d: 0 };
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = e.timeStamp;
      w = s.clientWidth;
    });
    s.addEventListener("pointermove", (e) => {
      if (!D || e.pointerId !== D.id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!D.on) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
          D = null;
          return;
        }
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        D.on = 1;
        D.x = e.clientX;
        WX5.hold(1);
        try {
          s.setPointerCapture(e.pointerId);
        } catch {
        }
        CC().forEach((q) => {
          if (!q.innerHTML) make(q);
        });
      }
      const n = CC().length;
      let d = e.clientX - D.x;
      if (D.i === 0 && d > 0 || D.i === n - 1 && d < 0) d *= 0.28;
      D.d = d;
      const t = T4();
      t.style.transition = "none";
      t.style.transform = `translate3d(calc(${-D.i * 100}% + ${d.toFixed(1)}px),0,0)`;
    });
    const up = (e) => {
      if (!D || e.pointerId !== D.id) return;
      const q = D;
      D = null;
      if (!q.on) return;
      s._c = performance.now();
      const v = q.d / Math.max(16, e.timeStamp - t0), n = CC().length, k = Math.max(0, Math.min(n - 1, q.i + (Math.abs(q.d) > w * 0.4 || Math.abs(v) > 0.35 && Math.abs(q.d) > 24 ? q.d < 0 ? 1 : -1 : 0)));
      CC().forEach((c) => {
        const E = c.querySelector(".lk");
        if (E && E.e5) E.e5.c.cx = 0;
      });
      sel(k, 1);
    };
    s.addEventListener("pointerup", up);
    s.addEventListener("pointercancel", up);
    s.addEventListener("click", (e) => {
      if (s._c && performance.now() - s._c < 350) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((L) => {
        if (!s.isConnected) return io.disconnect();
        if (L.some((x) => x.isIntersecting)) {
          io.disconnect();
          setTimeout(fill, 250);
        }
      }, { rootMargin: "500px" });
      io.observe(s);
    } else setTimeout(fill, 400);
  };
  return { at, go(h) {
    h = +h;
    const i = CC().findIndex((e) => +e.dataset.h === h);
    if (i < 0) return 0;
    const r = S4().getBoundingClientRect();
    sel(i, r.top < innerHeight && r.bottom > 0);
    return 1;
  }, wx() {
    const y = hd(), e = CC()[ix()];
    LZ = null;
    e.dataset.k = "";
    e.innerHTML = lookw(y);
  } };
})();
A.we = (h) => {
  const b = $("#wearb");
  if (td10() && b && $("#wearb .w4s") && WSW.go(h)) return;
  LZ = null;
  if (window.O218) O218.rst();
  WE.h = +h;
  if (!b) return re();
  b.innerHTML = wear2();
  if (td10()) WSW.at();
};
const D10 = [];
const D1N = { l: "번개와 비", s: "맑음", c: "흐림", r: "비", n: "눈", x: "비나 눈" }, d1i = (k, s = 28) => ({ s: `<circle cx="14" cy="14" r="6" fill="#ffbe2e"/><g stroke="#ffbe2e" stroke-width="2.2" stroke-linecap="round"><path d="M14 3v2M14 23v2M3 14h2M23 14h2M6.2 6.2l1.4 1.4M20.4 20.4l1.4 1.4M21.8 6.2l-1.4 1.4M7.6 20.4l-1.4 1.4"/></g>`, c: `<path d="M8 21a5 5 0 010-10 7 7 0 0113.200 1.500A4.300 4.300 0 0120.500 21z" fill="#9fb0c6"/>`, r: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#8fa3bf"/><g stroke="#1f6fff" stroke-width="2.300" stroke-linecap="round"><path d="M9.500 20l-1 3.500M14.500 20l-1 3.500M19.500 20l-1 3.500"/></g>`, n: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#a9b9d0"/><g fill="#5fa8f5"><circle cx="9" cy="22" r="1.700"/><circle cx="14" cy="24" r="1.700"/><circle cx="19" cy="22" r="1.700"/></g>`, l: `<path d="M8 16a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 8.300 3.900 3.900 0 0120 16z" fill="#8fa3bf"/><path d="M15.500 12l-5 7h3.500l-1.300 6.500 6.300-8.500h-3.600l1.400-5z" fill="#ffc21a" stroke="#8a5a00" stroke-width=".8" stroke-linejoin="round"/>`, x: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#8fa3bf"/><path d="M10 20l-1 3.500" stroke="#1f6fff" stroke-width="2.300" stroke-linecap="round"/><circle cx="18" cy="22.500" r="1.800" fill="#5fa8f5"/>` })[k];
const d10 = 0;
function ten() {
  return "";
}
R.today = () => {
  if (SK.off && td10()) return `<div class="hero sky2 off10"><div class="p skhd"><h1 class="d d34">날씨를 불러오지<br>못했어요</h1><button class="btn" ${a("skrt", "")}>새로고침</button></div></div>`;
  if (td10() && !cur().we4) {
    cur().we4 = 1;
    window.O218 && O218.rst();
    WE.h = w4h();
  }
  const [t, s] = skt();
  return `<div class="hero sky2" id="sky2"><canvas id="skcv"></canvas>
<div class="p skhd"><h1 class="d d34${t.length > 13 && td10() ? " l2" : ""}">${t}</h1><p>${s}</p></div>
<div class="sks" id="sks" role="slider" tabindex="0" aria-label="시간 선택" aria-valuemin="${SK.n0}" aria-valuemax="${SK.n0 + 8}" aria-valuenow="${SK.h}">${sktemp()}${wmmk()}${skgo()}<span id="skh" class="skln"><i></i></span></div><div class="skaxs">${skax()}</div></div>
<div class="p skvp" id="skv">${skv()}</div>
<div class="p"><div id="two">${twoday()}</div>
<div class="sec"><div class="row sb"><h2 class="h2" style="margin:0">옷차림</h2><button class="s14 b mut" style="height:48px;padding-left:20px" ${a(document.querySelector("#app.wide") ? "go" : "go218", "fit")}>날씨별 옷차림</button></div><div id="wearb">${wear2()}</div></div>
<div class="sec" id="days10"><h2 class="h2">앞으로 10일</h2>${ten()}</div></div>`;
};
A.skrt = () => {
  SK.off = 0;
  re();
};
Mn.today = () => {
  const box = $("#sky2"), cv = $("#skcv"), s = $("#sks");
  if (!box) return;
  SKX.w = box.clientWidth;
  s.innerHTML = sktemp() + wmmk() + skgo() + '<span id="skh" class="skln"><i></i></span>';
  $(".skaxs").innerHTML = skax();
  const y0 = s.offsetTop, L = SKL(), sc = Scene(cv, L.map((x) => ({ ...x, x: SKX(x.h) })), { base: y0 + SKB, top: y0 - 4, mx: 78, snow: L.some((x) => x.sn), shade: y0 + 40, sx: SK.n0 === 20 ? 300 : 46, sy: y0 + 22 });
  $$(".skm").forEach((e) => {
    const h = +e.dataset.m;
    e.style.top = Math.max(96, sc.wy(SKX(h + 0.5)) - y0 - 23) + "px";
  });
  skset(SK.h, 1);
  const pick = (e) => {
    const r = s.getBoundingClientRect(), k = r.width / s.offsetWidth;
    skset(SK.n0 + Math.round(((e.clientX - r.left) / k - 24) / ((SKX.w - 66) / 8)));
  };
  let dn = 0;
  s.onpointerdown = (e) => {
    dn = 1;
    s.setPointerCapture(e.pointerId);
    pick(e);
  };
  s.onpointermove = (e) => dn && pick(e);
  s.onpointerup = s.onpointercancel = () => dn = 0;
  s.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      skset(SK.h + d);
      s.setAttribute("aria-valuenow", SK.h);
    }
  };
  if (!SK.hint && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    SK.hint = 1;
    const q = $("#skh");
    setTimeout(() => {
      q.style.transform = `translateX(${SKX(SK.n0 + 0.6)}px)`;
      setTimeout(() => skset(SK.h, 1), 420);
    }, 700);
  }
  ddraw(view());
  if (td10()) WSW.at();
};
const ddraw = (v, still) => $$(".ddc canvas", v).forEach((c) => {
  if (!c.clientWidth) return;
  if (td10()) {
    const d = +c.dataset.d, L = W.filter((x) => x.day === d && x.h >= SK.n0), w2 = c.clientWidth, n = L.length;
    return Scene(c, L.map((x, i) => ({ ...x, lt: x.lt && !(L[i - 1] || {}).lt ? 1 : 0, x: (i + 0.5) / n * w2 })), { base: c.clientHeight - 44, top: 2, mx: 34, mid: 1, snow: L.some((p) => p.sn), sun: 1, bl: w2 * 0.075, sx: 26, sy: 20, sr: 9, cl: 0.6, nmax: 70, still });
  }
  const P = dparts(+c.dataset.d), w = c.clientWidth;
  Scene(c, (P.length > 1 ? P : [P[0], P[0]]).map((p, i, q) => ({ ...p, x: (i + 0.5) / q.length * w })), { base: c.clientHeight, top: 2, mx: 26, mid: 1, snow: P.some((p) => p.sn), sun: 0, cl: 0.62, nmax: 60, still });
});
A.days = () => {
  const e = $("#days10");
  e && e.scrollIntoView({ block: "start", behavior: "smooth" });
};
const hdk = (h) => iso(dadd(T0, Math.floor(h / 24))), h2p = (h) => String(h % 24).padStart(2, "0"), rat = (h) => (Plan.d[hdk(h)] || []).find((x) => x.k === "run" && !x.done && !x.sk && (x.t || !td10()) && +(x.t || "19:00").split(":")[0] === h % 24);
const belk = (h) => hdk(h) + "T" + h2p(h), belg = (h) => {
  const y = rat(h);
  return y && y.al && y.al.length ? y.al : (S.bl || {})[belk(h)] || [];
}, bels = (h, L) => {
  const y = rat(h);
  S.bl = S.bl || {};
  if (y) {
    y.al = L;
    delete S.bl[belk(h)];
    Plan.save();
  } else if (L.length) S.bl[belk(h)] = L;
  else delete S.bl[belk(h)];
  if (L.length) S.bld = L;
  save();
};
const hm9 = (m) => {
  const h = Math.floor(m / 60), n = m % 60;
  return (h >= 24 ? "내일 " : "") + (n ? (N5.ph() ? h % 24 + "시" : h % 24 === 0 ? "밤 12시" : h % 24 === 12 ? "낮 12시" : hh24(h)) + " " + n + "분" : hh24(h));
}, bmin = (h) => {
  const y = rat(h);
  return h * 60 + (y ? +(y.t || "19:00").split(":")[1] : 0);
}, bago = (v) => !v ? "정각" : v % 60 ? v > 60 ? `${Math.floor(v / 60)}시간 ${v % 60}분 전` : v + "분 전" : v / 60 + "시간 전";
const tact = (x) => {
  if (x.h === SK.n0) return "";
  const y = rat(x.h), L = belg(x.h), v = L.length ? Math.max(...L) : 0;
  return `<span class="tac">${y ? `<button class="obp in" ${a("item", y.u)} aria-label="${td10() ? "러닝 추가됨" : "담은 러닝 보기"}">${ic("check", 18)}${td10() ? "러닝 " : ""}추가됨</button>` : `<button class="obp" aria-label="러닝 추가" ${a("radd", x.h)}>${ic("plus", 18)}러닝${td10() ? " 추가" : ""}</button>`}<button class="obt ${L.length ? "on" : ""}" ${a("bel", x.h)} aria-label="${L.length ? "알림 " + bago(v) : "알림 켜기"}">${ic("bell", 22, L.length ? 1 : 0)}${L.length ? `<b>${bago(v)}</b>` : ""}</button></span>`;
};
const blre = () => {
  if ($("#skv")) {
    const x = W.find((q) => q.h === SK.h);
    $("#skhr").innerHTML = thead(x) + tact(x);
    const b = $("#wearb .owt"), z = W.find((q) => q.h === WE.h);
    if (b && !(window.O218 && O218.on())) b.innerHTML = (td10() ? thw(z) : thead(z)) + tact(z);
  }
};
const belsh = (h) => {
  const L = belg(h), now = SK.n0 * 60, B = bmin(h), c = S.blc || 45, P = [[0, "정각"], [10, "10분 전"], [20, "20분 전"], [30, "30분 전"], [60, "1시간 전"]], b = (v, n, k = "") => `<button class="chip ${L.includes(v) ? "on" : ""} ${k}" aria-pressed="${L.includes(v)}" ${B - v <= now ? "disabled" : ""} ${a("belv", h, v)}>${n}</button>`, o = $(".sh .blk");
  const T = [...L].sort((p, q) => q - p).map((v, i, A2) => {
    const s = hm9(B - v), p = i ? hm9(B - A2[i - 1]).split(" ").slice(0, -1).join(" ").replace(/ \d+시$/, "") : "";
    return p && s.startsWith(p + " ") ? s.slice(p.length + 1) : s;
  }).join(", ");
  sheet(`<div class="p blk"><div class="row sb blh"><h2 class="d">${hm9(B)}</h2>${L.length ? `<button class="obp" ${a("belx", h)}>알림 끄기</button>` : ""}</div><div class="blg">${P.map(([v, n]) => b(v, n)).join("")}</div><div class="bld"><button class="ib" ${a("belc", h, -5)} aria-label="5분 줄이기">${ic("minus", 22)}</button>${b(c, bago(c), "f1")}<button class="ib" ${a("belc", h, 5)} aria-label="5분 늘리기">${ic("plus", 22)}</button></div><p class="blt" aria-live="polite">${L.length ? `${T}에 알려 드려요` : "언제 알려 드릴까요?"}</p>${rat(h) ? "" : `<button class="btn" ${a("radd", h)}>${ic("shoe", 20)}이 시간에 러닝 추가</button>`}</div>`, blre);
  if (o) $(".sh").style.animation = "none";
};
A.bel = (h) => {
  h = +h;
  if (!belg(h).length) {
    const B = bmin(h), L = (S.bld || [30]).filter((v) => B - v > SK.n0 * 60);
    bels(h, L.length ? L : [0]);
    blre();
  }
  belsh(h);
};
A.belv = (h, v) => {
  h = +h;
  v = +v;
  const L = belg(h);
  bels(h, L.includes(v) ? L.filter((z) => z !== v) : [...L, v]);
  blre();
  belsh(h);
};
A.belx = (h) => {
  bels(+h, []);
  blre();
  closeSheet();
};
A.belc = (h, d) => {
  h = +h;
  const L = belg(h), o = S.blc || 45, B = bmin(h), max = Math.min(180, Math.floor((B - SK.n0 * 60 - 5) / 5) * 5), fx = [0, 10, 20, 30, 60];
  let v = o + +d;
  while (fx.includes(v)) v += +d;
  v = Math.max(5, Math.min(max, v));
  if (fx.includes(v)) v = o;
  S.blc = v;
  bels(h, [...L.filter((z) => z !== o), v]);
  blre();
  belsh(h);
};
A.radd = (h) => {
  h = +h;
  const o = S.lt9, e = T9.ez9();
  S.lt9 = h2p(h) + ":00";
  S.ad9 = hdk(h);
  A.tadd("run", e.id, e.m, e.g);
  S.ad9 = null;
  S.lt9 = o;
};
