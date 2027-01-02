const W = [];
const hh = (h, s) => {
  h %= 24;
  if (N5.ph()) return h + "시";
  if (!s && h % 12 === 0) return h ? "낮 12시" : "밤 12시";
  const x = h % 12 || 12;
  return (s ? "" : h < 12 ? h < 6 ? "새벽 " : "아침 " : h < 18 ? "오후 " : h < 21 ? "저녁 " : "밤 ") + x + "시";
}, gr = (v, k) => {
  const c = k === "pf" ? [15, 35, 75] : [30, 80, 150];
  return v <= c[0] ? ["좋음", "#d9f0ff"] : v <= c[1] ? ["보통", "#e9f7d8"] : v <= c[2] ? ["나쁨", "#ffd9a8"] : ["매우 나쁨", "#ffb3a8"];
};
const night = (h) => {
  h %= 24;
  return N5.ph() ? dark(h) : h >= 18 || h < 7;
}, TD = { k: "mm", at: null };
const skyc = (x) => {
  const h = x.H, wet2 = x.mm > 0;
  if (h < 5 || h >= 20) return wet2 ? "#1d2a44" : "#0f1a3a";
  if (h < 7) return "#2b3b70";
  if (h === 7) return "#e79a7a";
  if (h === 8) return "#9cc3ea";
  if (h === 17) return wet2 ? "#6b6f8e" : "#ef8a5e";
  if (h === 18) return wet2 ? "#3c4766" : "#4a4a86";
  if (h === 19) return wet2 ? "#28344f" : "#24305f";
  return h === 16 ? "#6f93c4" : "#4f9be6";
};
const HEAD = {};
const gd = (g) => g === "좋음" ? "#0f8f55" : g === "보통" ? "#e0a100" : "#d8361f", MK = (x) => [["mm", "비", x ? x.pp + "%" : "5시부터"], ["t", "기온", (x || W[0]).t + "°"], ["w", "바람", (x || W[0]).w + "m"], ...[["pm", "미세먼지"], ["pf", "초미세"]].map(([k, n]) => {
  const g = gr((x || W[0])[k], k)[0];
  return [k, n, g, gd(g)];
})];
const mtabs = (x) => `<div class="mt5">${MK(x).map(([k, n, v, c]) => `<button class="${TD.k === k ? "on" : ""}" aria-pressed="${TD.k === k}" ${a("met", k)}><small>${n}</small><b>${c ? `<i style="background:${c}"></i>` : ""}${v}</b></button>`).join("")}</div>`;
const SAY = { bolt: "번개가 칠 수 있어요", good: "러닝하기 좋아요", rain: "비 오는 중", wet: "비가 그쳤지만 길이 젖어 있어요", ice: "길이 얼어 있을 수 있어요", dust: "미세먼지 나쁨", rest: "한밤이라 쉬는 게 좋아요" };
const wic = (x, s = 26) => {
  const n = night(x.h);
  if (x.sn) return `<svg width="${s}" height="${s}" viewBox="0 0 28 28">${d1i("n")}</svg>`;
  if (x.lt) return `<svg width="${s}" height="${s}" viewBox="0 0 26 26"><path d="M7 15a4.500 4.500 0 0 1 .6-9A6 6 0 0 1 19 7.500a3.800 3.800 0 0 1 .3 7.500z" fill="#fff"/><path d="M14.500 11l-5 7h3.400l-1.200 6 6-8h-3.500l1.400-5z" fill="#ffc21a" stroke="#8a5a00" stroke-width=".8" stroke-linejoin="round"/></svg>`;
  if (x.mm) return `<svg width="${s}" height="${s}" viewBox="0 0 26 26"><path d="M7 16a4.500 4.500 0 0 1 .6-9A6 6 0 0 1 19 8.500a3.800 3.800 0 0 1 .3 7.500z" fill="#fff"/><path d="M9 19l-1 3M13.500 19l-1 3M18 19l-1 3" stroke="#bfe0ff" stroke-width="2" stroke-linecap="round"/></svg>`;
  if (x.pp > 25) return `<svg width="${s}" height="${s}" viewBox="0 0 26 26"><path d="M7 19a5 5 0 0 1 .6-10A6.500 6.500 0 0 1 20 10.500a4.300 4.300 0 0 1 0 8.500z" fill="#fff" opacity=".94"/></svg>`;
  return n ? `<svg width="${s}" height="${s}" viewBox="0 0 26 26"><path d="M20 16A8.500 8.500 0 1 1 10.500 5 7 7 0 0 0 20 16z" fill="#ffe9a8"/></svg>` : `<svg width="${s}" height="${s}" viewBox="0 0 26 26"><circle cx="13" cy="13" r="6.500" fill="#ffd84d"/></svg>`;
};
const skyin = () => {
  const w = 54, n = W.length, ty = (v) => 112 - v * 6;
  let h = `<div class="bg" style="background:linear-gradient(90deg,${W.map((x, i) => `${skyc(x)} ${((i + 0.5) / n * 100).toFixed(1)}%`).join(",")})"></div>`;
  for (const x of W) if (x.mm) h += `<div class="rainy" style="left:${(x.h - 14) * w}px;width:${w + 1}px;top:0;bottom:30px;opacity:${Math.min(0.85, 0.22 + x.mm * 0.2)}"><i></i></div>`;
  const pts = W.map((x, i) => [i * w + 27, ty(x.t)]);
  if (TD.k === "t") h += `<svg width="${n * w}" height="186" style="position:absolute;left:0;top:0;pointer-events:none"><path d="M${pts.map((p) => p.join(" ")).join("L")}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff"/>`).join("")}</svg>`;
  h += WIN(2).filter((z) => z.k === "good").map(({ s, e }) => `<div style="position:absolute;left:${(s - 14) * w + 5}px;width:${(e - s) * w - 10}px;bottom:36px;height:26px;border-radius:13px;background:#fff;color:#11141a;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:4px;z-index:1">${ic("check", 15)}러닝하기 좋아요</div>`).join("");
  h += W.map((x, i) => {
    const lb = i === 0 ? "지금" : x.H === 0 ? "내일 0시" : hh(x.h, x.H % 6 !== 0).replace("오후 ", "").replace("새벽 ", "").replace("아침 ", "").replace("저녁 ", "").replace("밤 ", "");
    let v = "", u = "", y = 70;
    if (TD.k === "mm") {
      v = x.mm ? x.mm + '<small style="font-size:13px">mm</small>' : "";
      u = "";
    } else if (TD.k === "t") {
      v = x.t + "°";
      y = Math.min(92, ty(x.t) - 34);
    } else if (TD.k === "w") {
      v = x.w + "m";
      u = "";
    } else {
      v = x[TD.k];
      u = gr(x[TD.k], TD.k)[0];
    }
    const top = TD.k === "t" ? "" : `<span style="position:absolute;left:14px;top:22px">${wic(x)}</span>`;
    return `<button class="hr ${TD.at === x.h ? "on" : ""}" style="left:${i * w}px" ${a("hour", x.h)} aria-label="${hh(x.h)}">${top}${v !== "" ? `<span class="v n" style="top:${y}px">${v}</span>` : ""}${u ? `<span class="u ${/나쁨/.test(u) ? "bd" : ""}" style="top:${v !== "" ? y + 25 : y}px">${/나쁨/.test(u) ? `<i>${u}</i>` : u}</span>` : ""}${x.pp ? `<span class="u" style="top:128px;color:#d8ecff">${x.pp}%</span>` : ""}${x.mm && !(W[i - 1] || {}).mm ? '<span class="rs">비 시작</span>' : !x.mm && (W[i - 1] || {}).mm ? '<span class="rs e">그침</span>' : ""}${TD.k === "w" ? `<svg width="26" height="26" viewBox="0 0 26 26" style="position:absolute;left:14px;top:92px;transform:rotate(${60 + x.w * 8}deg)"><path d="M13 23V4M7 10l6-6 6 6" fill="none" stroke="#fff" stroke-width="${1.4 + x.w * 0.45}" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}<span class="lb ${x.mm && !(W[i - 1] || {}).mm ? "rl" : ""}">${x.mm && !(W[i - 1] || {}).mm ? hh(x.h) : lb}</span></button>`;
  }).join("");
  return h;
}, sky = () => `<div class="sky" id="sky"><div class="in" style="width:${W.length * 54}px">${skyin()}</div></div>`;
A.hour = (h) => {
  h = +h;
  TD.at = TD.at === h ? null : h;
  const y = $("#sky").scrollLeft;
  re();
  const s = $("#sky");
  s.style.scrollBehavior = "auto";
  s.scrollLeft = y;
};
A.met = (k) => {
  const x = TD.at ? W.find((q) => q.h === TD.at) : null, num = (e) => {
    const v = e.querySelector(".v");
    return v ? parseFloat(v.textContent) : NaN;
  }, old = $$("#sky .hr").map(num);
  TD.k = k;
  const I = $("#sky .in");
  if (!I) return re();
  I.innerHTML = skyin();
  I.classList.remove("chg");
  void I.offsetWidth;
  I.classList.add("chg");
  $(".mt5").outerHTML = mtabs(x);
  if (!x) {
    const [h1, h2] = HEAD[k]();
    $("#hd1").textContent = h1;
    $("#hd2").textContent = h2;
  }
  const V = [];
  $$("#sky .hr").forEach((e, i) => {
    const n = e.querySelector(".v")?.firstChild, b = num(e);
    if (!n || isNaN(b) || isNaN(old[i]) || old[i] === b) return;
    V.push([n, old[i], b, n.data, n.data.replace(/[-\d.]/g, "")]);
  });
  const t0 = performance.now(), f = (t) => {
    const p = Math.min(1, (t - t0) / 320), e = 1 - (1 - p) ** 3;
    V.forEach(([n, a2, b, full, u]) => n.data = p < 1 ? Math.round(a2 + (b - a2) * e) + u : full);
    if (p < 1 && I.isConnected) requestAnimationFrame(f);
  };
  if (V.length) requestAnimationFrame(f);
};
const WST = { bolt: ["번개", "bolt"], good: ["러닝하기 좋아요", "check"], rain: ["비", "drop"], wet: ["젖은 길", "drop"], ice: ["살얼음", "flake"], dust: ["미세먼지 나쁨", "mask"], rest: ["한밤", "moon"] };
const stof = (x) => {
  if (x.lt) return "bolt";
  if (x.mm) return "rain";
  if (dusty(x)) return "dust";
  if (x.H < 5) return "rest";
  const L = W.filter((q) => (q.mm || q.sn) && q.h < x.h).at(-1);
  if (L && x.t <= 1 && x.h - L.h < 14) return "ice";
  if (L && x.h - L.h < 4) return "wet";
  return "good";
};
function WIN(d) {
  const L = W.filter((x) => d === 2 || x.day === d), o = [];
  for (const x of L) {
    const k = stof(x), z = o.at(-1);
    if (z && z.k === k) z.e = x.h + 1;
    else o.push({ k, s: x.h, e: x.h + 1 });
  }
  return o;
}
const gi = (k, s = 20) => k === "bolt" ? `<svg width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><path d="M11.500 1.500L4 11.200h4.600L7.400 18.500 16 8.200h-5z" fill="var(--bolt,#ffd02e)" stroke="var(--bolt2,rgba(60,38,0,.55))" stroke-width="1" stroke-linejoin="round"/></svg>` : `<svg width="${s}" height="${s}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${{ check: '<path d="M4 10.500l4 4 8-9"/>', drop: '<path d="M10 2.500c3 4 5 6.200 5 9a5 5 0 0 1-10 0c0-2.800 2-5 5-9z"/>', flake: '<path d="M10 2v16M3 6l14 8M17 6L3 14"/>', mask: '<path d="M3 8c4 0 5-2 7-2s3 2 7 2c0 5-3 8-7 8s-7-3-7-8z"/>', moon: '<path d="M16 12A7 7 0 1 1 8 4a6 6 0 0 0 8 8z"/>' }[k]}</svg>`;
const rsc = (x) => {
  const k = stof(x), f = chill(x.t, x.w);
  let s = 100;
  if (k === "rain") s = 24 - x.mm * 6;
  else {
    s -= { wet: 52, ice: 78, dust: 52, rest: 62 }[k] || 0;
    s -= Math.max(0, x.pm - 35) * (k === "good" ? 0.42 : 0.3);
    s -= Math.max(0, 3 - f) * 2.6 + Math.max(0, f - 22) * 4;
    if (k === "good" && night(x.h)) s -= 8;
    s -= Math.max(0, x.w - 4) * 6;
    if (k === "good") s = Math.max(66, s);
  }
  return Math.max(5, Math.min(100, s));
};
const RST = [[0, [226, 48, 36]], [0.3, [255, 118, 92]], [0.5, [240, 190, 208]], [0.68, [126, 170, 255]], [1, [22, 88, 244]]], rcol = (v) => {
  v = Math.max(0, Math.min(1, v / 100));
  let i = 0;
  while (i < RST.length - 2 && v > RST[i + 1][0]) i++;
  const [a2, p] = RST[i], [b, q] = RST[i + 1], t = (v - a2) / (b - a2);
  return `rgb(${p.map((c, j) => Math.round(c + (q[j] - c) * t))})`;
};
const rcv = (P) => {
  const n = P.length, D = [], M = [];
  for (let i = 0; i < n - 1; i++) D.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) M.push(i === 0 ? D[0] : i === n - 1 ? D[n - 2] : D[i - 1] * D[i] <= 0 ? 0 : 2 * D[i - 1] * D[i] / (D[i - 1] + D[i]));
  let d = `M${P[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (P[i + 1][0] - P[i][0]) / 3;
    d += `C${(P[i][0] + h).toFixed(1)} ${(P[i][1] + M[i] * h).toFixed(1)} ${(P[i + 1][0] - h).toFixed(1)} ${(P[i + 1][1] - M[i + 1] * h).toFixed(1)} ${P[i + 1]}`;
  }
  return d;
};
const HW = 350, HH = 118, WN = { at: null }, hn_ = (h) => hh(h).replace(/^(새벽|아침|오후|저녁|밤|낮) /, ""), hpos = (x) => {
  const L = W.filter((q2) => q2.day === x.day), i = L.indexOf(x), q = (j) => {
    const y = L[Math.max(0, Math.min(L.length - 1, j))];
    return rsc(!!y.mm === !!x.mm ? y : x);
  }, v = q(i - 1) * 0.2 + q(i) * 0.6 + q(i + 1) * 0.2;
  return [+(i / (L.length - 1) * HW).toFixed(1), +(HH - 6 - v / 100 * (HH - 34)).toFixed(1), v];
};
const RNS = (d) => {
  const L = W.filter((x) => x.day === d), o = [];
  L.forEach((x, i) => {
    const p = !!(L[i - 1] || W[W.indexOf(x) - 1] || {}).mm;
    if (!!x.mm !== p && (i || x.mm)) o.push({ h: x.h, on: !!x.mm });
  });
  return o;
};
const WYN = { bolt: "번개", rain: "비", wet: "젖은 길", ice: "살얼음", dust: "먼지", rest: "한밤" };
function hill(d) {
  const L = W.filter((x) => x.day === d), RN = RNS(d), P = L.flatMap((x, i) => {
    const p = hpos(x);
    return i && RN.some((q) => q.h === x.h) ? [[+(p[0] - 0.8).toFixed(1), hpos(L[i - 1])[1], hpos(L[i - 1])[2]], p] : [p];
  }), X = (h) => Math.max(0, Math.min(HW, (h - L[0].h) / (L.length - 1) * HW)), Yt = (a2, b) => Math.min(...L.filter((x) => x.h >= a2 && x.h <= b).map((x) => hpos(x)[1]));
  let t = "";
  WIN(d).forEach(({ k, s, e }) => {
    const g = k === "good", a2 = X(s), b = X(e - 1), c = (a2 + b) / 2, now = s === 14, last = e % 24 === 0, tx = g ? now ? `${hh(e)}까지` : last ? `${hh(s)}부터` : `${hh(s).replace("시", "")}~${hn_(e)}` : k === "rain" ? `비 ${Math.max(...L.filter((x) => x.h >= s && x.h < e).map((x) => x.pp))}%` : WYN[k], hw = tx.length * (g ? 6.2 : 6.4);
    if (!g && b - a2 < 14) return;
    t += `<text x="${Math.max(hw, Math.min(HW - hw, g && now ? hw : c)).toFixed(0)}" y="${(Yt(s, e - 1) - 10).toFixed(0)}" text-anchor="middle" class="${g ? "gd" : "bd"}">${tx}</text>`;
  });
  const T = (d ? [[24, "0시"], [30, "아침 6시"], [36, "낮 12시"], [42, "저녁 6시"]] : [[14, "지금"], [18, "저녁 6시"], [23, "밤 11시"]]).filter(([h], i) => !i || !RN.some((q) => Math.abs(X(q.h) - X(h)) < 92)).filter(([h]) => !RN.some((q) => q.h === h));
  const zr = WIN(d).filter((z) => z.k === "rain"), rain = zr.map((z) => {
    const a2 = X(z.s), b = X(Math.min(z.e, L.at(-1).h)), top = Yt(z.s, z.e - 1);
    let s = "";
    for (let i = 0; a2 + 9 + i * 13 < b - 3; i++) for (let j = 0; j < 4; j++) {
      const y = top + 9 + j * 17 + i % 2 * 8;
      if (y < HH - 9) s += `M${(a2 + 11 + i * 13).toFixed(0)} ${y.toFixed(0)}l-3 8`;
    }
    return `<path d="${s}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  }).join("") + RN.map((q) => `<path d="M${X(q.h)} ${q.on ? 10 : Yt(q.h, q.h) - 4}V${HH + 7}" stroke="var(--ink)" stroke-width="${q.on ? 3 : 2}" stroke-linecap="round"/>`).join("");
  return `<div class="hl" data-d="${d}"><b class="hld">${d ? "내일" : "오늘"}</b><svg viewBox="0 0 ${HW} ${HH}" role="img" aria-label="${d ? "내일" : "오늘"} 뛰기 좋은 정도"><defs><linearGradient id="hg${d}" gradientUnits="userSpaceOnUse" x1="0" x2="${HW}" y1="0" y2="0">${P.map((p) => `<stop offset="${(p[0] / HW).toFixed(3)}" stop-color="${rcol(p[2])}"/>`).join("")}</linearGradient></defs><path d="${rcv(P.map((p) => p.slice(0, 2)))}V${HH}H0Z" fill="url(#hg${d})"/>${rain}${t}<g class="hcu"></g></svg><div class="hlx ${RN.length ? "rn" : ""}">${RN.map((q) => {
    const p = X(q.h) / HW * 100;
    return `<span class="rnt ${q.on ? "on" : ""}" style="left:${p.toFixed(1)}%;transform:translateX(${p < 14 ? 0 : p > 86 ? -100 : -50}%)"><b>${hh(q.h)}</b><em>${q.on ? gi("drop", 14) + "비 시작" : "비 그침"}</em></span>`;
  }).join("")}${T.map(([h, n], i) => `<span style="left:${(X(h) / HW * 100).toFixed(1)}%;transform:translateX(${i === 0 ? 0 : h === L.at(-1).h ? -100 : -50}%)">${n}</span>`).join("")}</div></div>`;
}
const hwhy = (x) => {
  const k = stof(x), f = Math.round(chill(x.t, x.w));
  return k === "rain" ? `비가 ${x.mm}mm 와요` : k === "wet" ? "비는 그쳤지만 길이 젖어 있어요" : k === "ice" ? "길에 살얼음이 있을 수 있어요" : k === "dust" ? dsy(x) : k === "rest" ? "한밤이라 쉬는 게 좋아요" : night(x.h) ? "러닝하기 좋아요, 밝은 옷을 입어요" : f <= 1 ? `러닝하기 좋아요, 체감 ${f}도` : x.pp >= 30 ? "아직 괜찮아요, 곧 비가 와요" : `러닝하기 좋아요, 체감 ${f}도`;
};
const hdef = () => {
  const z = WIN(2).filter((z2) => z2.k === "good")[1];
  return z ? `다음은 ${z.s >= 24 ? "내일 " : ""}${hh(z.s)}부터 ${hh(z.e).split(" ")[0] === hh(z.s).split(" ")[0] ? hn_(z.e) : hh(z.e)}까지` : "";
};
function hcur() {
  const x = WN.at == null ? null : W.find((q) => q.h === WN.at), l = $("#hy");
  if (!l) return;
  l.innerHTML = x ? `<span style="color:var(--ink)">${x.day ? "내일 " : ""}${x.h === 14 ? "지금" : hh(x.h)}</span>, ${hwhy(x)}` : hdef();
  $$(".hl").forEach((e) => {
    const g = e.querySelector(".hcu"), y = x ? x.day === +e.dataset.d ? x : null : e.dataset.d === "0" ? W[0] : null;
    if (!y) {
      g.innerHTML = "";
      return;
    }
    const [a2, b, v] = hpos(y), A2 = Math.max(8, Math.min(HW - 8, a2));
    g.innerHTML = `<path d="M${A2} ${b}V${HH}" stroke="#fff" stroke-width="2.500" opacity=".85"/><circle cx="${A2}" cy="${b}" r="7" fill="${rcol(v)}" stroke="#fff" stroke-width="3"/>`;
  });
}
function hon() {
  $$(".hl svg").forEach((s) => {
    const L = W.filter((x) => x.day === +s.parentNode.dataset.d), f = (e) => {
      const r = s.getBoundingClientRect(), h = L[Math.max(0, Math.min(L.length - 1, Math.round((e.clientX - r.left) / r.width * (L.length - 1))))].h;
      if (h !== WN.at) {
        WN.at = h;
        hcur();
      }
    };
    s.addEventListener("pointerdown", (e) => {
      try {
        s.setPointerCapture(e.pointerId);
      } catch {
      }
      s._d = 1;
      f(e);
    });
    s.addEventListener("pointermove", (e) => {
      if (s._d || e.pointerType === "mouse") f(e);
    });
    ["pointerup", "pointercancel"].forEach((n) => s.addEventListener(n, () => s._d = 0));
  });
  hcur();
}
function when() {
  const z = WIN(2).find((q) => q.k === "good");
  WN.at = null;
  return `<div class="sec" id="wn"><h2 class="h2" style="margin:0">${z.s === 14 ? `지금부터 ${hh(z.e)}까지 러닝하기 좋아요` : `${hh(z.s)}부터 러닝하기 좋아요`}</h2><p class="b mut" id="hy" style="margin-top:4px;min-height:23px">${hdef()}</p>${hill(0)}${hill(1)}</div>`;
}
const WD8 = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
function air(x) {
  const f = Math.round(chill(x.t, x.w)), st = stof(x), rd = { rain: "젖음", wet: "젖음", ice: "살얼음" }[st] || "마름", uv = x.uv < 3 ? "낮음" : x.uv < 6 ? "보통" : "높음", sv = (b) => `<svg width="52" height="52" viewBox="0 0 52 52" fill="none" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`, I = "var(--ink)", M = "color-mix(in srgb,var(--ink) 20%,var(--sf))", ht = Math.max(3, Math.min(24, (f + 15) * 0.55));
  const T = [["체감", f + "°", `기온 ${x.t}°`, sv(`<rect x="19" y="4" width="14" height="34" rx="7" fill="${M}"/><circle cx="26" cy="40" r="9" fill="${f < 8 ? "var(--rn)" : "var(--act)"}"/><path d="M26 38V${36 - ht}" stroke="${f < 8 ? "var(--rn)" : "var(--act)"}" stroke-width="6"/>`)], ["바람", x.w + "m", WD8[Math.round(x.vec / 45) % 8] + "풍", sv(`<circle cx="26" cy="26" r="21" stroke="${M}" stroke-width="5"/><g transform="rotate(${x.vec + 180} 26 26)"><path d="M26 8l9 28-9-6-9 6z" fill="${I}"/></g>`)], ["습도", x.hu + "%", x.hu < 40 ? "건조" : x.hu > 75 ? "눅눅" : "알맞음", sv(`<defs><clipPath id="hc${x.h}"><path d="M26 4c9 12 15 19 15 28a15 15 0 0 1-30 0c0-9 6-16 15-28z"/></clipPath></defs><g clip-path="url(#hc${x.h})"><rect width="52" height="52" fill="${M}"/><rect y="${48 - x.hu * 0.44}" width="52" height="52" fill="var(--rn)"/></g>`)], ...[["pm", "미세먼지", 6.5], ["pf", "초미세먼지", 3.4]].map(([k, n, dv]) => [n, gr(x[k], k)[0], x[k], sv(Array.from({ length: 16 }, (_, i) => {
    const on = i < x[k] / dv, t = i * 2.4, q = 4.6 * Math.sqrt(i + 0.6);
    return `<circle cx="${26 + Math.cos(t) * q * 1.15}" cy="${26 + Math.sin(t) * q * 1.15}" r="${2.1 + i % 3 * 0.9}" fill="${on ? gd(gr(x[k], k)[0]) : M}"/>`;
  }).join(""))]), ["자외선", x.uv, uv, sv(`<circle cx="26" cy="26" r="10" fill="${x.uv ? "#ffb31a" : M}"/>${Array.from({ length: 8 }, (_, i) => {
    const t = i * Math.PI / 4, c = Math.cos(t), s = Math.sin(t);
    return `<path d="M${26 + c * 16} ${26 + s * 16}L${26 + c * 22} ${26 + s * 22}" stroke="${i < x.uv ? "#ffb31a" : M}" stroke-width="5"/>`;
  }).join("")}`)], ["길바닥", rd, rd === "마름" ? "잘 붙어요" : rd === "젖음" ? "미끄러워요" : "걸어요", sv(`<path d="M17 6h18l13 40H4z" fill="${M}"/><path d="M26 10v6M26 23v7M26 37v8" stroke="var(--bg)" stroke-width="4"/>${rd === "젖음" ? '<ellipse cx="17" cy="37" rx="9" ry="4" fill="var(--rn)"/><ellipse cx="34" cy="24" rx="6" ry="3" fill="var(--rn)"/>' : rd === "살얼음" ? '<path d="M9 40l8-8 6 7 9-13 9 14z" fill="#8fd0ea"/>' : ""}`)]];
  return `<div class="sec"><div class="row sb"><h2 class="h2" style="margin:0">${x.h === 14 ? "지금 공기" : (x.day ? "내일 " : "") + hh(x.h) + " 공기"}</h2></div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:12px">${T.map(([n, v, u, g], i) => i > 2 ? `<div class="aw"><span>${g}</span><span><b class="s13 mut nw">${n}</b><b class="aw1">${n === "자외선" ? u : v}</b><b class="s13 nw">${n === "자외선" ? "지수 " + v : u}</b></span></div>` : `<div style="grid-column:span 2;background:var(--sf);border-radius:min(20px,var(--r));padding:12px 6px 12px;text-align:center"><b class="s13 mut">${n}</b><div style="margin:6px auto 2px;width:52px">${g}</div><div class="n nw" style="font-size:${n === "길바닥" ? 21 : 26}px;line-height:32px${n === "길바닥" ? ";font-family:inherit;font-weight:800" : ""}">${v}</div><b class="s13 nw">${u}</b></div>`).join("")}</div></div>`;
}
const scn = (x) => x.sn ? dark(x.H) ? ["#5a6a96", "#1f2c52"] : ["#d4dfec", "#7f95b4"] : x.pm > 80 && !x.mm ? ["#d8c49a", "#8f8368"] : dark(x.H) ? x.mm ? ["#55668f", "#18233f"] : x.H < 7 && x.H > 4 ? ["#f3b48c", "#4a5590"] : ["#4b5fa0", "#101b3c"] : x.mm ? ["#a3b3c6", "#566a82"] : x.H >= 17 ? ["#f0a071", "#54528f"] : x.t >= 20 ? ["#a9dcff", "#2473c8"] : ["#c3e0fb", "#3f80c4"];
const sbt = (k, u, s) => `<span style="width:${s}px;height:${s}px;flex:none;border-radius:14px;background:${/rank/.test(k[0]) ? "#0c1226" : "rgba(255,255,255,.9)"};overflow:hidden"><canvas data-move="stand" data-item="${k.join()}" data-fit="${u}" data-yaw="${/shoe/.test(k[0]) ? 62 : 26}" style="width:100%;height:100%"></canvas></span>`;
const TH3 = ["", "얇은 옷감", "보통 두께", "두꺼운 옷감"];
function stg(x, big_) {
  const big = big_;
  const o = outfit(x), n = o.L.length, [c1, c2] = scn(x), h = Math.max(big ? 440 : 396, 104 + n * 46 + (o.tip.length ? 16 + o.tip.length * 26 : 0) + 16);
  return `<div class="stg" style="position:relative;height:${h}px;overflow:hidden;background:linear-gradient(${c2},${c1});color:#fff"><i style="position:absolute;left:-10%;bottom:-16%;width:96%;height:62%;background:radial-gradient(closest-side,rgba(255,255,255,${dark(x.H) ? 0.3 : 0.55}),transparent)"></i><div style="position:absolute;right:0;top:0;bottom:0;width:54%;background:linear-gradient(90deg,transparent,${c2}c8 34%);pointer-events:none"></div>${x.sn ? '<i style="position:absolute;left:-20%;right:-20%;bottom:-104px;height:130px;border-radius:50%;background:#f4f8fd"></i>' : ""}<div style="position:absolute;inset:0">${m3("run", "", { live: 1, turn: 1, fit: o.key, vh: 2.2, cx: 0.53, yaw: 52 })}</div>${x.mm ? '<div class="rainy" style="inset:0;opacity:.62;pointer-events:none;-webkit-mask:linear-gradient(90deg,#000 44%,rgba(0,0,0,.16) 56%);mask:linear-gradient(90deg,#000 44%,rgba(0,0,0,.16) 56%)"><i></i></div>' : x.sn ? '<div class="snowy"><i></i><i></i><i></i></div>' : ""}<div style="position:absolute;left:55%;right:10px;top:18px;pointer-events:none"><div class="row" style="gap:8px;align-items:center;height:62px"><span class="n" style="font-size:52px">${x.t}°</span><b class="s14" style="line-height:1.35">체감 ${o.feel}°<br>${x.sn ? "눈" : x.mm ? "비" : x.pm > 80 ? "먼지" : x.w >= 8 ? "강풍" : dark(x.H) ? "어두움" : "맑음"}</b></div><div class="col" style="gap:6px;margin-top:8px">${o.L.map((l) => `<div class="row" style="gap:9px;height:40px">${sbt(l.k, o.key, 40)}<b class="s14" style="line-height:1.25">${l.n}${l.th ? `<small style="display:block;font-weight:600;font-size:13px;opacity:.82">${TH3[l.th]}</small>` : ""}</b></div>`).join("")}</div>${o.tip.length ? `<div style="margin-top:10px">${o.tip.map((t) => `<div class="row" style="gap:9px;height:26px"><span style="width:40px;display:grid;place-items:center">${ic("check", 17)}</span><b class="s14">${t}</b></div>`).join("")}</div>` : ""}</div></div>`;
}
const WE = { h: kstHour(), m: { t: 3, w: 2, mm: 0, sn: 0, H: 12, pm: null, pf: null, se: "겨울" } };
A.we = (h) => {
  LZ = null;
  WE.h = +h;
  TD.at = null;
  const y = $("#sky").scrollLeft, z = $(".wes")?.scrollLeft || 0;
  re();
  const s = $("#sky");
  s.style.scrollBehavior = "auto";
  s.scrollLeft = y;
  $(".wes").scrollLeft = z;
  hsee(view());
};
const WHEN = [[14, "지금"], [19, "저녁 7시"], [29, "내일 새벽 5시"], [36, "내일 낮 12시"], [43, "내일 저녁 7시"]];
const wear = () => {
  const x = W.find((q) => q.h === (TD.at || WE.h));
  return `<div class="sec"><div class="row sb"><h2 class="h2" style="margin:0">옷차림</h2><button class="s14 b mut" style="height:48px;padding-left:20px" ${a("go", "fit")}>날씨별 옷차림</button></div><div class="hs wes" style="gap:8px;margin:6px -20px 12px;padding:0 20px">${WHEN.map(([h, n]) => `<button class="chip ${x.h === h ? "on" : ""}" aria-pressed="${x.h === h}" ${a("we", h)}>${n}</button>`).join("")}</div><div style="margin:0 -20px">${lookw(x)}</div></div>`;
};
R.fit = () => {
  const x = WE.m, sg = (L, on, f) => `<div class="row" style="gap:6px">${L.map(([k, n]) => `<button class="chip ${on === k ? "on" : ""}" style="flex:1;justify-content:center;height:46px;padding:0 2px" aria-pressed="${on === k}" ${a(f, k)}>${n}</button>`).join("")}</div>`;
  return `${top_("옷차림", `<span class="row" style="gap:6px;padding-right:12px">${[["f", "여자"], ["m", "남자"]].map(([k, n]) => `<button class="chip ${who() === k ? "on" : ""}" aria-pressed="${who() === k}" ${a("who", k)}>${n}</button>`).join("")}</span>`)}<div id="fst" class="fst">${lookw(x)}</div>${window.O218 && !document.querySelector("#app.wide") ? O218.fit(x) : ""}${ruler("ft", -20, 35, 1, 5, (v) => v + "°")}${window.O218 && !document.querySelector("#app.wide") ? O218.fit2(x) : `<div class="p col" style="gap:10px;margin-top:8px">${sg([["봄", "봄"], ["여름", "여름"], ["가을", "가을"], ["겨울", "겨울"]], x.se, "fts")}${sg([["0", "맑음"], ["r", "비"], ["s", "눈"], ["w", "강풍"], ["d", "먼지"]], x.sn ? "s" : x.mm ? "r" : x.w >= 8 ? "w" : x.pm > 80 ? "d" : "0", "ftw")}${sg([["6", "새벽"], ["12", "낮"], ["19", "저녁"], ["22", "밤"]], String(x.H), "fth")}</div>`}<div style="height:40px"></div>`;
};
Mn.fit = () => mruler("ft", -20, 35, 1, WE.m.t, (v) => {
  const x = WE.m;
  x.t = v;
  if (N5.ph()) {
    const s = v >= 22 ? "여름" : v <= 3 ? "겨울" : x.se === "여름" && v < 18 ? "가을" : x.se === "겨울" && v > 12 ? "봄" : x.se;
    if (s !== x.se) {
      x.se = s;
      document.querySelectorAll('[data-a^="fts|"]').forEach((b) => {
        const o = b.dataset.a === "fts|" + s;
        b.classList.toggle("on", o);
        b.setAttribute("aria-pressed", o);
      });
    }
  }
  const z0 = x.sn && v > 2 || x.mm && v < 0;
  if (x.sn && v > 2) {
    x.sn = 0;
    x.mm = 3;
  } else if (x.mm && v < 0) {
    x.mm = 0;
    x.sn = 2;
  }
  if (z0) {
    if (document.querySelector("#app.wide") || !window.O218) {
      re();
      return;
    }
    const q = document.querySelector('[data-a^="fw218|"]'), o = q && q.closest(".o218");
    if (o) o.outerHTML = O218.fit(x);
  }
  clearTimeout(TD.z);
  TD.z = setTimeout(() => {
    const e = $("#fst");
    if (e) {
      LZ = null;
      e.innerHTML = lookw(x);
    }
  }, 70);
});
const rset = () => {
  const s = $("#ft .sc");
  if (s && !WE.rl) {
    s.style.scrollBehavior = "auto";
    s.scrollLeft = (WE.m.t + 20) * 16;
  }
};
A.fts = (k) => {
  const x = WE.m;
  x.se = k;
  x.t = { 봄: 12, 여름: 27, 가을: 14, 겨울: -3 }[k];
  if (k !== "겨울" && x.sn) {
    x.sn = 0;
    x.mm = 3;
  }
  if (k === "겨울" && x.mm) {
    x.mm = 0;
    x.sn = 2;
  }
  re();
  rset();
};
A.ftw = (k) => {
  const x = WE.m;
  x.mm = k === "r" ? 3 : 0;
  x.sn = k === "s" ? 2 : 0;
  x.w = k === "w" ? 9 : 2;
  x.pm = k === "d" ? 96 : 30;
  if (x.sn && x.t > 2) {
    x.t = -1;
    x.se = "겨울";
  }
  if (x.mm && x.t < 0) x.t = 3;
  re();
  rset();
};
A.fth = (k) => {
  WE.m.H = +k;
  re();
};
const HR = { d: 0, h: null };
A.hrs = (d, h) => {
  HR.d = +d || 0;
  HR.h = h === void 0 || h === "" || typeof h === "object" ? null : +h;
  const L = W.filter((x) => x.day === HR.d && x.h >= SK.n0), sun = (n, t) => `<div class="hrsun"><i></i><b>${n} ${t}</b><i></i></div>`, lv = (v) => ["좋음", "보통", "나쁨", "매우 나쁨"].indexOf(v);
  const op = $(".sh .hrh"), y = $(".sh")?.scrollTop || 0;
  const P7 = N5.ph(), sv7 = sunat(HR.d), dk7 = L.find((x, i) => i && x.H > sv7[1] && L[i - 1].H <= sv7[1]), lt7 = L.find((x, i) => i && x.H > sv7[0] && L[i - 1].H <= sv7[0]), S7 = (d2) => {
    const v = sv7[d2], m = Math.round(v * 60);
    return N5.ck(Math.floor(m / 60), m % 60);
  };
  sheet(`<div class="p${P7 ? " hr7" : ""}">${P7 ? '<h2 class="h2">시간별 날씨</h2>' : ""}<div class="hrh"><div class="row" style="gap:8px">${[["0", "오늘"], ["1", "내일"]].map(([k, n]) => `<button class="chip ${+k === HR.d ? "on" : ""}" style="flex:1;justify-content:center;height:48px;font-size:16px" aria-pressed="${+k === HR.d}" ${a("hrs", k)}>${n} ${md(dadd(T0, +k))}</button>`).join("")}</div><div class="hrr hrt"><span></span><span></span><span>기온</span><span>${P7 ? L.some((x) => x.sn) ? "비, 눈" : "비" : "비 올 확률"}</span><span>바람</span><span>${L.some((x) => gdn(x)) ? "먼지" : ""}</span></div></div>${L.map((x, i) => {
    const q0 = wet(L[i - 1] || {}) && x.H !== 18, q1 = wet(L[i + 1] || {}) && L[i + 1].H !== 18, g = gdn(x), bad = /나쁨/.test(g), on = HR.h === x.h, R2 = on ? 12 : 0;
    return (P7 ? x === lt7 ? sun("일출", S7(0)) : x === dk7 ? sun("일몰", S7(1)) : "" : x === lt7 ? sun("일출", hm12(sv7[0])) : x === dk7 ? sun("일몰", hm12(sv7[1])) : "") + `<div class="ohw ${wet(x) ? "wt" : ""} ${on ? "on" : ""}" style="border-radius:${q0 && !on ? 0 : 14}px ${q0 && !on ? 0 : 14}px ${q1 && !on ? 0 : 14}px ${q1 && !on ? 0 : 14}px"><button class="hrr" aria-pressed="${on}" ${a("hrs", HR.d, on ? "" : x.h)}><b class="nw">${x.h === SK.n0 ? "지금" : hh(x.h)}</b><span>${wic(x, 26).replaceAll("#fff", "var(--x)").replaceAll("#bfe0ff", "var(--rn)")}</span><span class="n" style="font-size:22px">${x.t}°</span><b class="nw ${x.pp >= 60 || wet(x) ? "hi7" : x.pp < 30 ? "lo7" : ""}" style="color:var(--rn)">${x.pp ? x.pp + "%" : ""}${wet(x) ? ` <span>${amt(x)}</span>` : ""}${x.lt ? `<em class="ltg">번개</em>` : ""}</b><span class="mut nw${x.w >= 8 ? " st7" : ""}">${P7 ? N5.ws(x.w) : x.w + "m"}</span><b class="nw" style="font-size:14px;color:${bad ? P7 ? "#ffb35c" : "var(--act)" : g === "좋음" ? "var(--ok)" : "var(--mut)"}${bad && P7 ? ";font-weight:800!important" : ""}">${P7 && g === "매우 나쁨" ? "매우<br>나쁨" : g}</b></button>${on ? `<div class="hrx">${tact(x)}<button class="obp" ${a("hrwe", x.h)}>${ic("shirt", 20)}옷차림</button></div>` : ""}</div>`;
  }).join("")}</div>`);
  if (op) {
    $(".sh").style.animation = "none";
    $(".sh").scrollTop = y;
  }
};
A.hrwe = (h) => {
  closeSheet();
  h = +h;
  if (h <= SK.n0 + 8 && $("#skh")) skset(h);
  A.we(h);
  const e = $("#wearb");
  e && e.parentNode.scrollIntoView({ block: "start", behavior: "smooth" });
};
const SDN = ["서울", "경기", "인천", "강원", "대전", "세종", "충북", "충남", "부산", "대구", "울산", "경북", "경남", "광주", "전북", "전남", "제주"], place = () => PLACE || "동네", plg = () => S.gu3 && S.gu3[0] === place() ? S.gu3[1].replace(/ /g, "") : "";
let DG = null;
const loadD = async () => null;
function plist(q) {
}
const eu3 = (n) => {
  const c = n.charCodeAt(n.length - 1) - 44032;
  return c >= 0 && c < 11172 && c % 28 && c % 28 !== 8 ? "으로" : "로";
};
