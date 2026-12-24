const SKW0 = [], SK = { h: kstHour(), n0: kstHour(), sc: "", hint: 0 };
const wet = (x) => x.mm || x.sn || 0, isn = (x) => !!x.sn;
const rlv = (x) => x.sn ? x.sn < 1 ? ["약한 눈", 1] : x.sn < 3 ? ["보통 눈", 2] : ["강한 눈", 3] : !x.mm ? ["없음", 0] : x.mm < 3 ? ["약한 비", 1] : x.mm < 15 ? ["보통 비", 2] : x.mm < 30 ? ["강한 비", 3] : ["매우 강한 비", 4];
const amt = (x) => x.sn ? x.sn + "cm" : x.mm + "mm";
function wsc(k) {
}
const SKL = () => W.filter((x) => x.h >= SK.n0 && x.h <= SK.n0 + 8), dayw = (h) => h >= 24 ? "내일 " : "";
const st2 = (x) => x.sn ? "snow" : stof(x);
const ST2 = { good: "뛰기 좋아요", rain: "비가 와요", snow: "눈이 와요", wet: "길이 젖어 있어요", ice: "길이 얼 수 있어요", dust: "미세먼지가 나빠요", rest: "한밤이에요" };
const ngood = () => {
  const z = W.filter((x) => x.h >= SK.n0), i = z.findIndex((x) => st2(x) === "good");
  if (i < 0) return null;
  let e = i;
  while (z[e + 1] && st2(z[e + 1]) === "good") e++;
  return { s: z[i].h, e: z[e].h + 1 };
};
function skt() {
  const L = W.filter((x) => x.h >= SK.n0), n = L[0], i = L.findIndex(wet);
  const rn = (x) => isn(x) ? "눈" : "비", g = ngood(), gt = g && g.s > SK.n0 ? `${dayw(g.s)}${hh(g.s)}부터 뛰기 좋아요` : "";
  if (i >= 0 && i <= 8) {
    let e = i;
    while (L[e + 1] && wet(L[e + 1])) e++;
    const Z = L.slice(i, e + 1), pk = Z.reduce((a2, b) => wet(b) > wet(a2) ? b : a2), sum = Math.round(Z.reduce((s, x) => s + wet(x), 0) * 10) / 10, u = isn(pk) ? "cm" : "mm", end = dayw(L[e].h + 1) + hh(L[e].h + 1);
    if (i === 0) return [`${end}에 ${rn(n)} 그쳐요`, `지금 ${rlv(n)[0]}${pk !== n ? `, ${hh(pk.h)}에 가장 세요` : ""}<br>${end}까지 모두 ${sum}${u}`];
    return [`${dayw(L[i].h)}${hh(L[i].h)}부터 ${rn(pk)}`, `${rlv(pk)[0]}, 모두 ${sum}${u}<br>${Z.length > 1 ? hh(pk.h) + "에 가장 세고 " : ""}${end}에 그쳐요`];
  }
  if (st2(n) === "dust") return ["미세먼지가 나빠요", gt || "오늘은 실내에서 뛰어요"];
  if (night(n.h)) return ["비 없는 맑은 밤이에요", `${n.t}도, 바람 ${n.w}m. 내일 아침까지 비 없어요`];
  return ["지금 뛰기 좋아요", "밤까지 비 없이 맑아요"];
}
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), mixc = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), cs = (c) => `rgb(${c.map((v) => v | 0)})`;
const skc = (x) => {
  const H = x.h % 24, d = H >= 19 || H < 6, k = H === 17 || H === 18 || H === 6;
  return (x.sn ? d ? ["#2b3c69", "#7a8fba"] : k ? ["#4d6390", "#a5b5d2"] : ["#5f7da6", "#b9cbe0"] : x.mm >= 15 ? d ? ["#0c1530", "#26375a"] : ["#2c3d55", "#5d7288"] : x.mm ? d ? ["#142142", "#34486f"] : k ? ["#2c3f64", "#5d7296"] : ["#3f5a7c", "#8199b3"] : x.pm > 80 ? d ? ["#3a3428", "#6e6046"] : ["#7f7d78", "#c9b48c"] : d ? ["#0f1b45", "#33498c"] : k ? ["#3c57a2", "#d08f8c"] : x.pp >= 30 ? ["#3f76b4", "#92b7da"] : ["#256fc9", "#79b6ee"]).map(hx);
};
const ease = (t) => t * t * (3 - 2 * t);
function Scene(cv, C, o) {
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
  const hg = (v) => v <= 0 ? 0 : Math.min(o.mx, (o.snow ? 14 + v * 13 : 8 + Math.log2(1 + v) * 17) * (o.mx / 90)), wy = (x) => base - hg(amount(x)) * Math.min(1, amount(x) * 3);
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
  const br = Math.round(cw * (o.mid ? 0.5 : 1.25));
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
  const c0 = C.findIndex((c) => !wet(c) && c.pp < 40);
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
    const cl = at((c) => wet(c) ? 1 : c.pp >= 30 ? 0.75 : c.pm > 80 ? 0 : 0, x);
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
    p.v = (o.snow ? 0.55 + Math.random() * 0.5 : 5.2 + Math.min(4, p.m * 0.18) + Math.random() * 2) * p.z;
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
  function draw() {
    g.clearRect(0, 0, w, h);
    g.drawImage(bgc, 0, 0, w, h);
    CL.forEach((c) => {
      const s = c.r * 2.7, x = c.x + Math.sin(T * 6e-3 + c.s) * 5;
      g.globalAlpha = c.a * 0.8;
      g.drawImage(c.im, x - s / 2, c.y - s * 0.36, s, s * 0.72);
    });
    g.globalAlpha = 1;
    if (o.snow) {
      g.fillStyle = "#fff";
      P.forEach((p) => {
        if (!p.m) return;
        g.globalAlpha = (0.5 + p.z * 0.45) * (p.y > top + 44 && p.y < top + 96 ? 0.4 : 1);
        g.beginPath();
        g.arc(p.x + Math.sin(T * 0.03 + p.q) * 3, p.y, p.z * (o.mid ? 1.5 : 2.1), 0, 7);
        g.fill();
      });
    } else {
      g.strokeStyle = "#e4f0ff";
      g.lineCap = "round";
      P.forEach((p) => {
        if (!p.m) return;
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
      if (p.y > y - (o.snow ? 0 : 3)) {
        if (!o.snow && p.m && R2.length < 12 && Math.random() < 0.22) R2.push({ x: p.x, y: Math.min(base - 2, y + 1), t: 0 });
        born(p);
      }
    });
    for (let i = R2.length; i--; ) if ((R2[i].t += 0.05 * k) > 1) R2.splice(i, 1);
    HZ.forEach((p) => {
      p.x += p.v * k;
      if (p.x > w) p.x = 0;
    });
  }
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
  if (!still) requestAnimationFrame(tick);
  return { wy, amount };
}
const SKX = (h) => 24 + (h - SK.n0) * ((SKX.w || 390) - 66) / 8, SKB = 212, SKT = 0;
function skax() {
  const L = SKL(), M = {}, i = L.findIndex(wet);
  if (i > 0) M[L[i].h] = [isn(L[i]) ? "눈 시작" : "비 시작", 1];
  L.forEach((x, k) => {
    if (k && !wet(x) && wet(L[k - 1])) M[x.h] = ["그침", 0];
  });
  return L.map((x, k) => {
    const m = M[x.h], l = k ? hh(x.h, 1) : "지금";
    return `<button class="skh ${m ? "mk" + m[1] : ""}" style="left:${SKX(x.h)}px" data-h="${x.h}" ${a("skh", x.h)} aria-label="${dayw(x.h)}${hh(x.h)}${m ? " " + m[0] : ""}"><b>${l}</b>${m ? `<i>${m[1] ? gi(isn(x) ? "flake" : "drop", 14) : ""}${m[0]}</i>` : ""}</button>`;
  }).join("");
}
function skgo() {
  const L = SKL(), o = [];
  L.forEach((x, i) => {
    if (st2(x) !== "good") return;
    const z = o.at(-1);
    if (z && z[1] === x.h) z[1] = x.h + 1;
    else o.push([x.h, x.h + 1]);
  });
  return o.map(([s, e]) => {
    const p = SKX(s), q = Math.min(SKX(e), (SKX.w || 390) - 14);
    return q - p < 34 ? "" : `<span class="skg" style="left:${p - (s === SK.n0 ? 10 : 0)}px;width:${q - p + (s === SK.n0 ? 10 : 0)}px">${q - p > 74 ? "<em>뛰기 좋아요</em>" : ""}</span>`;
  }).join("");
}
const DG2 = { 0: "보통", 1: "나쁨" }, gcol = (g) => g === "좋음" ? "#1c8fe0" : g === "보통" ? "#12935a" : g === "나쁨" ? "#e07a00" : "#d8361f";
function skv() {
  const x = W.find((q) => q.h === SK.h) || W[0], now = x.h === SK.n0, f = Math.round(chill(x.t, x.w)), st = st2(x), lv = rlv(x), dg = (k) => SK.sc === "dust" ? gr(k ? x.pf : x.pm, k ? "pf" : "pm")[0] : now ? gr(k ? x.pf : x.pm, k ? "pf" : "pm")[0] : x.day ? DG2[1] : "보통", rd = { rain: "젖음", wet: "젖음", ice: "살얼음", snow: "눈길" }[st] || "마름", uv = x.uv < 3 ? "낮음" : x.uv < 6 ? "보통" : "높음";
  const c = (n, v, s, i = "", k = "") => `<div class="skc ${k}"><span>${n}</span><b class="n">${i}${v}</b><em>${s}</em></div>`, dot = (g) => `<i class="dt" style="background:${gcol(g)}"></i>`, dr = `<span class="dr4" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${lv[1] >= i ? "on" : ""}"></i>`).join("")}</span>`, un = (t) => `<small>${t}</small>`;
  return `<div class="row sb" style="height:34px"><b class="s18">${now ? "지금" : dayw(x.h) + hh(x.h)}</b><span class="skst ${st === "good" ? "ok" : "no"}">${st === "good" ? ic("check", 16) : ""}${ST2[st]}</span></div>
<div class="skr2">${c("기온", x.t + "°", "체감 " + f + "°")}${c(x.sn ? "눈" : "비", `${x.pp}${un("%")}`, wet(x) ? `<b>${amt(x)}</b> ${lv[0]}${dr}` : x.pp >= 30 ? "올 수도 있어요" : "안 와요", "", "wide")}${c("바람", `${x.w}${un("m")}`, WD8[Math.round(x.vec / 45) % 8] + "풍", `<svg width="17" height="17" viewBox="0 0 20 20" style="transform:rotate(${x.vec + 180}deg);margin-right:3px"><path d="M10 2l5.5 15L10 13.6 4.5 17z" fill="currentColor"/></svg>`)}</div>
<div class="skr3">${c("미세먼지", dg(0), now ? x.pm : "예보", dot(dg(0)))}${c("초미세", dg(1), now ? x.pf : "예보", dot(dg(1)))}${c("습도", x.hu + "%", x.hu > 80 ? "눅눅" : x.hu < 35 ? "건조" : "알맞음")}${c("자외선", uv, "지수 " + x.uv)}${c("길바닥", rd, rd === "마름" ? "잘 붙어요" : "미끄러워요")}</div>`;
}
const wmmk = () => {
  const L = SKL(), pk = Math.max(...L.map(wet));
  return L.filter(wet).map((x) => `<span class="skm" data-m="${x.h}" style="left:${SKX(x.h + 0.5)}px"><b class="n">${wet(x)}${wet(x) === pk ? `<small>${isn(x) ? "cm" : "mm"}</small>` : ""}</b></span>`).join("");
};
function sktemp() {
  const L = SKL(), t = L.map((x) => x.t), lo = Math.min(...t), r = Math.max(3, Math.max(...t) - lo);
  return L.map((x) => `<span class="skt n" style="left:${SKX(x.h)}px;top:${58 - (x.t - lo) / r * 12}px">${x.t}°<i class="${x.pp >= 50 ? "hi" : ""}">${x.pp}%</i></span>`).join("");
}
A.skh = (h) => skset(+h);
function skset(h, quiet) {
  SK.h = Math.max(SK.n0, Math.min(SK.n0 + 8, h));
  const q = $("#skh");
  if (!q) return;
  q.style.transform = `translateX(${SKX(SK.h)}px)`;
  $$(".skh").forEach((e) => e.classList.toggle("on", +e.dataset.h === SK.h));
  if (quiet) return;
  $("#skv").innerHTML = skv();
  WE.h = SK.h;
  clearTimeout(SK.tm);
  SK.tm = setTimeout(() => {
    const b = $("#wearb");
    if (b) b.innerHTML = wear2();
  }, 160);
}
const DPT = [["새벽", 0, 6], ["아침", 6, 11], ["낮", 11, 17], ["저녁", 17, 21], ["밤", 21, 24]];
function dparts(d) {
  return DPT.map(([n, s, e]) => {
    const L = W.filter((x) => x.day === d && x.h >= SK.n0 && x.H >= s && x.H < e);
    if (!L.length) return null;
    const pk = L.reduce((p, q) => wet(q) > wet(p) ? q : p), m = L[L.length >> 1], sm = (k) => Math.round(L.reduce((v, x) => v + (x[k] || 0), 0) * 10) / 10;
    return { n, h: m.h, t: m.t, w: m.w, pm: m.pm, mm: pk.sn ? 0 : pk.mm, sn: pk.sn || 0, sum: pk.sn ? sm("sn") + "cm" : pk.mm ? sm("mm") + "mm" : "", pp: Math.max(...L.map((x) => x.pp)) };
  }).filter(Boolean);
}
function twoday() {
  return [0, 1].map((d) => {
    const P = dparts(d), L = W.filter((x) => x.day === d && x.h >= SK.n0), t = L.map((x) => x.t), G = [];
    L.forEach((x) => {
      if (st2(x) !== "good") return;
      const z = G.at(-1);
      if (z && z[1] === x.h) z[1] = x.h + 1;
      else G.push([x.h, x.h + 1]);
    });
    const G2 = G.sort((p, q) => q[1] - q[0] - (p[1] - p[0])).slice(0, 2).filter((z) => z[1] - z[0] > 1).sort((p, q) => p[0] - q[0]), gtx = G2.map(([s, e]) => {
      const p = !d && s === SK.n0 ? "지금" : hh(s), q = hh(e), k = p.split(" ")[0];
      return q.startsWith(k + " ") ? p.replace("시", "") + "~" + q.slice(k.length + 1) : p + "~" + q;
    }).join(", "), dst = SK.sc === "dust" ? "나쁨" : d ? "나쁨" : "보통";
    return `<button class="dd" ${a("hrs", d)} aria-label="${d ? "내일" : "오늘"} 한 시간마다 보기"><span class="row ddh"><b class="s18">${d ? "내일" : "오늘"}</b><span class="n">${Math.min(...t)}° ~ ${Math.max(...t)}°</span><span class="row" style="gap:5px"><i class="dt" style="background:${gcol(dst)}"></i>먼지 ${dst}</span><span class="f1"></span>${ic("right", 18)}</span>
<span class="ddc"><canvas data-d="${d}"></canvas>${P.map((p, i) => `<span class="ddp" style="left:${(i + 0.5) / P.length * 100}%;width:${100 / P.length}%"><b>${p.n}</b><span class="n">${p.t}°</span><i>${p.pp}%</i><em>${p.sum || "&nbsp;"}</em></span>`).join("")}</span>
<span class="ddg">${G2.length ? `${ic("check", 17)}<b>${gtx} 뛰기 좋아요</b>` : "<b>쉬거나 실내에서 뛰어요</b>"}</span></button>`;
  }).join("");
}
const wear2 = () => {
  const x = W.find((q) => q.h === WE.h) || W[0], T = [[SK.h, SK.h === SK.n0 ? "지금" : dayw(SK.h) + hh(SK.h)], [29, "내일 새벽 5시"], [36, "내일 낮 12시"], [43, "내일 저녁 7시"]];
  return `<div class="hs wes" style="gap:8px;margin:6px -20px 12px;padding:0 20px">${T.map(([h, n]) => `<button class="chip ${x.h === h ? "on" : ""}" aria-pressed="${x.h === h}" ${a("we", h)}>${n}</button>`).join("")}</div><div style="margin:0 -20px">${lookw(x)}</div>`;
};
A.we = (h) => {
  LZ = null;
  WE.h = +h;
  const b = $("#wearb");
  if (!b) return re();
  const s = b.querySelector(".hs").scrollLeft;
  b.innerHTML = wear2();
  b.querySelector(".hs").scrollLeft = s;
};
const D10 = [];
const D1N = { s: "맑음", c: "흐림", r: "비", n: "눈", x: "비나 눈" }, d1i = (k, s = 28) => ({ s: `<circle cx="14" cy="14" r="6" fill="#ffbe2e"/><g stroke="#ffbe2e" stroke-width="2.2" stroke-linecap="round"><path d="M14 3v2M14 23v2M3 14h2M23 14h2M6.2 6.2l1.4 1.4M20.4 20.4l1.4 1.4M21.8 6.2l-1.4 1.4M7.6 20.4l-1.4 1.4"/></g>`, c: `<path d="M8 21a5 5 0 010-10 7 7 0 0113.200 1.500A4.300 4.300 0 0120.500 21z" fill="#9fb0c6"/>`, r: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#8fa3bf"/><g stroke="#1f6fff" stroke-width="2.300" stroke-linecap="round"><path d="M9.500 20l-1 3.500M14.500 20l-1 3.500M19.500 20l-1 3.500"/></g>`, n: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#a9b9d0"/><g fill="#5fa8f5"><circle cx="9" cy="22" r="1.700"/><circle cx="14" cy="24" r="1.700"/><circle cx="19" cy="22" r="1.700"/></g>`, x: `<path d="M8 17a4.600 4.600 0 010-9.200A6.600 6.600 0 0120.600 9.300 3.900 3.900 0 0120 17z" fill="#8fa3bf"/><path d="M10 20l-1 3.500" stroke="#1f6fff" stroke-width="2.300" stroke-linecap="round"/><circle cx="18" cy="22.500" r="1.800" fill="#5fa8f5"/>` })[k];
const d10 = (d) => {
  const L = W.filter((x) => x.day === d && x.h >= SK.n0), half = (q) => {
    const Z = L.filter(q);
    if (!Z.length) return 0;
    const pk = Z.reduce((p, x) => wet(x) > wet(p) ? x : p), pp = Math.max(...Z.map((x) => x.pp)), sm = Math.round(Z.reduce((v, x) => v + wet(x), 0) * 10) / 10;
    return wet(pk) ? [pk.sn ? "n" : "r", pp, sm + (pk.sn ? "cm" : "mm")] : [pp >= 30 ? "c" : "s", pp];
  }, t = L.map((x) => x.t);
  return [half((x) => x.H < 12), half((x) => x.H >= 12), Math.min(...t), Math.max(...t)];
};
function ten() {
  const D10_ = D10.map((r, i) => i < 2 ? [r[0], r[1], ...d10(i)] : r);
  const cell = (c, cls = "") => `<span class="tc ${c[0]} ${cls}"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" role="img" aria-label="${D1N[c[0]]}">${d1i(c[0])}</svg><span>${c[1] >= 20 || "rnx".includes(c[0]) ? `<b class="n">${c[1]}%</b>` : `<b class="ds">${D1N[c[0]]}</b>`}${c[2] ? `<em>${c[2]}</em>` : ""}</span></span>`;
  return `<div class="ten"><div class="tr th"><span></span><span>오전</span><span>오후</span><span></span></div>${D10_.map(([d, n, am, pm, lo, hi]) => `<div class="tr ${d === "토" || d === "일" ? "we" : ""}"><span class="td"><b>${d}</b><i>${n}일</i></span>${pm === 1 ? cell(am, "all") : (am ? cell(am) : '<span class="tc past">지남</span>') + cell(pm)}<span class="tt n"><i>${lo}°</i><b>${hi}°</b></span></div>`).join("")}</div>`;
}
R.today = () => {
  const [t, s] = skt();
  return `<div class="hero sky2" id="sky2"><canvas id="skcv"></canvas>
<div class="p skhd"><h1 class="d d34">${t}</h1><p>${s}</p></div>
<div class="sks" id="sks" role="slider" tabindex="0" aria-label="시각 고르기" aria-valuemin="${SK.n0}" aria-valuemax="${SK.n0 + 8}" aria-valuenow="${SK.h}">${sktemp()}${wmmk()}${skgo()}<span id="skh" class="skln"><i></i></span></div><div class="skaxs">${skax()}</div></div>
<div class="p skvp" id="skv">${skv()}</div>
<div class="p"><div class="sec" id="two"><h2 class="h2">오늘과 내일</h2>${twoday()}</div>
<div class="sec"><div class="row sb"><h2 class="h2" style="margin:0">옷차림</h2><button class="s14 b mut" style="height:44px;padding-left:20px" ${a("go", "fit")}>다른 날씨로 보기</button></div><div id="wearb">${wear2()}</div></div>
<div class="sec" id="days10"><h2 class="h2">앞으로 10일</h2>${ten()}</div></div>`;
};
Mn.today = () => {
  const box = $("#sky2"), cv = $("#skcv"), s = $("#sks");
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
  $$(".ddc canvas").forEach((c) => {
    const P = dparts(+c.dataset.d), w = c.clientWidth;
    Scene(c, P.map((p, i) => ({ ...p, x: (i + 0.5) / P.length * w })), { base: c.clientHeight, top: 2, mx: 26, mid: 1, snow: P.some((p) => p.sn), sun: 0, cl: 0.62, nmax: 60 });
  });
};
A.days = () => {
  const e = $("#days10");
  e && e.scrollIntoView({ block: "start", behavior: "smooth" });
};
