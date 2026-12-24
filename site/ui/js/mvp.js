const Mv = { im: {}, on: /* @__PURE__ */ new Set() };
const MAL = { walk: "march", highk: "kneeup", breath: "stand" };
const mvk = (mv) => {
  mv = mv.replace(/^(walk|highk|breath)(?=$|_)/, (x) => MVS[(S.who || "f") + "_" + x] ? x : MAL[x]);
  const g = S.who || "f", b = /_R$/.test(mv) && !MVS[g + "_" + mv] ? mv.slice(0, -2) : mv, k = g + "_" + b;
  return MVS[k] ? [k, b !== mv] : null;
};
Mv.load = (k) => Mv.im[k] || (Mv.im[k] = (() => {
  const i = new Image();
  i.decoding = "async";
  i.src = `${MVS[k] && MVS[k][5] ? "mv2" : "mv"}/${k}.webp`;
  i.onload = () => Mv.kick();
  return i;
})());
Mv.frame = (mv, k, t) => {
  const [, , n, , lp] = MVS[k], M = MOVES[mv] || MOVES[k.slice(2)];
  if (n < 2) return 0;
  const T = M.T, p = T.reduce((a2, b2) => a2 + b2, 0);
  t = (t % p + p) % p;
  if (lp) {
    let i = 0;
    while (t >= T[i] && i < T.length - 1) {
      t -= T[i];
      i++;
    }
    return Math.floor((i + t / T[i]) / T.length * n) % n;
  }
  const a = T[0], b = p - a, e = (x) => x * x * (3 - 2 * x), u = t < a ? e(Math.min(1, t / (a * 0.82))) : 1 - e(Math.min(1, (t - a) / (b * 0.82)));
  return Math.round(u * (n - 1));
};
Mv.draw = (c, t) => {
  const o = c._m, k = o.k, i = Mv.load(k);
  if (!i.complete || !i.naturalWidth) return 0;
  const [w, h, n, cols] = MVS[k], d = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d);
  if (!W || !H) return 0;
  const f = o.still ? Math.round((MVS[k][4] ? 0.35 : 1) * (n - 1)) : Mv.frame(o.mv, k, t);
  if (o.f === f && c.width === W && c.height === H) return 1;
  o.f = f;
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const g = c.getContext("2d"), B = o.still ? Mv.box(k, i, f) : [0, 0, w, h], z = Math.min(W / B[2], H / B[3]) * (o.still ? 0.94 : 0.98), x = (W - B[2] * z) / 2, y = H - B[3] * z - (H - B[3] * z) * (o.mid || c.clientHeight < 130 ? 0.5 : 0.12);
  g.clearRect(0, 0, W, H);
  g.save();
  if (o.fl) {
    g.translate(W, 0);
    g.scale(-1, 1);
  }
  g.imageSmoothingQuality = "high";
  g.drawImage(i, f % cols * w + B[0], Math.floor(f / cols) * h + B[1], B[2], B[3], x, y, B[2] * z, B[3] * z);
  g.restore();
  return 1;
};
Mv.bx = {};
Mv.box = (k, i, f) => Mv.bx[k + f] || (Mv.bx[k + f] = (() => {
  const [w, h, , cols] = MVS[k], q = 4, W = Math.ceil(w / q), H = Math.ceil(h / q), e = document.createElement("canvas");
  e.width = W;
  e.height = H;
  const g = e.getContext("2d", { willReadFrequently: true });
  g.drawImage(i, f % cols * w, Math.floor(f / cols) * h, w, h, 0, 0, W, H);
  let d;
  try {
    d = g.getImageData(0, 0, W, H).data;
  } catch (x) {
    return [0, 0, w, h];
  }
  let a = W, b = H, c = 0, r = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) {
    a = Math.min(a, x);
    c = Math.max(c, x);
    b = Math.min(b, y);
    r = Math.max(r, y);
  }
  if (c < a) return [0, 0, w, h];
  a = Math.max(0, a * q - q);
  b = Math.max(0, b * q - q);
  return [a, b, Math.min(w - a, (c + 2) * q - a), Math.min(h - b, (r + 2) * q - b)];
})());
Mv.kick = () => {
  if (!Mv.r) Mv.r = requestAnimationFrame(Mv.tick);
};
Mv.tick = (now) => {
  Mv.r = 0;
  let go = 0;
  for (const c of Mv.on) {
    if (!c.isConnected) {
      Mv.on.delete(c);
      continue;
    }
    if (c.offsetParent === null) continue;
    const o = c._m, ok = Mv.draw(c, c._clock ? c._clock() : (now - o.t0) / 1e3);
    if (o.still && ok) Mv.on.delete(c);
    else if (!o.still) go = 1;
  }
  if (go && !document.hidden) Mv.kick();
};
Mv.scan = (r) => {
  r.querySelectorAll("canvas[data-mvp]").forEach((c) => {
    if (c._m) return;
    c._m = { k: c.dataset.mvp, mv: c.dataset.mv, fl: c.dataset.fl !== void 0, still: c.dataset.live === void 0, t0: performance.now(), mid: c.dataset.mid !== void 0 };
    Mv.on.add(c);
  });
  Mv.kick();
};
Mv.swap = (c, mv) => {
  const q = mvk(mv);
  if (!q) return 0;
  Object.assign(c._m, { k: q[0], mv, fl: q[1], t0: performance.now(), f: -1 });
  return 1;
};
document.addEventListener("visibilitychange", () => Mv.kick());
const BV = { front: "quads shin core side chest shoulders arms hipside inner ankle".split(" "), back: "glutes hams calves side back shoulders arms hipside ankle".split(" ") };
const mbody = (v, rg, st = "") => {
  const g = S.who || "f";
  return `<span class="mbd" style="${st}"><img src="mv/${g}_body_${v}.webp" alt="${v === "front" ? "앞모습" : "뒷모습"}">${rg.filter((r) => BV[v].includes(r)).map((r) => `<img class="mk" src="mv/mk_${g}_${v}_${r}.webp" alt="">`).join("")}</span>`;
}, bview = (r) => BV.back.includes(r) && !["side", "shoulders", "arms", "ankle"].includes(r) ? "back" : "front";
