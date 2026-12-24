const Bf = { hit: {} };
const bmask = (u) => `-webkit-mask:url(${u}) center/contain no-repeat;mask:url(${u}) center/contain no-repeat`;
const bglow = (g, v, R) => R.filter((r) => BV[v].includes(r)).map((r) => {
  const m = bmask(`mv/bd_${g}_${v}_${r}.webp`);
  return `<i style="${m}"><b style="background:url(mv/${g}_body_${v}.webp) center/contain no-repeat"></b></i>`;
}).join("");
const bfig = (v, R) => {
  const g = S.who || "f";
  return `<span class="bf ${R.length ? "on" : ""}" data-v="${v}"><img src="mv/${g}_body_${v}.webp" alt="${v === "front" ? "앞모습" : "뒷모습"}" draggable="false"><span class="gx">${bglow(g, v, R)}</span></span>`;
};
const bset = (R) => $$(".bf").forEach((e) => {
  e.classList.toggle("on", !!R.length);
  if (R.length) e.querySelector(".gx").innerHTML = bglow(S.who || "f", e.dataset.v, R);
});
Bf.load = (v) => {
  const g = S.who || "f", K = g + v;
  if (Bf.hit[K]) return;
  const H = Bf.hit[K] = {};
  BV[v].forEach((r) => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement("canvas");
      c.width = 74;
      c.height = 200;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(i, 0, 0, 74, 200);
      try {
        H[r] = x.getImageData(0, 0, 74, 200).data;
      } catch (e) {
      }
    };
    i.src = `mv/mk_${g}_${v}_${r}.webp`;
  });
};
Bf.at = (e, ev) => {
  const b = e.getBoundingClientRect(), H = Bf.hit[(S.who || "f") + e.dataset.v] || {}, X = (ev.clientX - b.left) / b.width * 74, Y = (ev.clientY - b.top) / b.height * 200;
  let w = null, m = 0;
  for (const r in H) for (let dy = -9; dy <= 9; dy += 3) for (let dx = -9; dx <= 9; dx += 3) {
    const x = Math.round(X + dx), y = Math.round(Y + dy);
    if (x < 0 || y < 0 || x > 73 || y > 199) continue;
    const s = H[r][(y * 74 + x) * 4 + 3] / (1 + (dx * dx + dy * dy) * 0.25);
    if (s > m) {
      m = s;
      w = r;
    }
  }
  return m > 3 ? w : null;
};
Bf.on = (over, pick, out) => $$(".bf").forEach((e) => {
  Bf.load(e.dataset.v);
  let r = null, d = 0;
  const f = (ev) => {
    const n = Bf.at(e, ev);
    if (n && n !== r) {
      r = n;
      over(n);
    }
  };
  e.addEventListener("pointerdown", (ev) => {
    d = 1;
    r = null;
    f(ev);
  });
  e.addEventListener("pointermove", (ev) => {
    if (d || ev.pointerType === "mouse") f(ev);
  });
  e.addEventListener("pointerup", () => {
    if (d && r) pick(r);
    d = 0;
    r = null;
  });
  e.addEventListener("pointercancel", () => {
    d = 0;
    r = null;
    out();
  });
  e.addEventListener("pointerleave", () => {
    if (!d && r) out();
    d = 0;
    r = null;
  });
});
