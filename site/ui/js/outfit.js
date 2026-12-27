const CW = { sun: ["#ff6a3d", "#ffd9c2", "#ffffff", "#1f2a44", "#fff3ea", "#ff6a3d", "#1f2a44", "#ffffff", "#ffb38f"], sea: ["#1fa7a0", "#d6f3ef", "#ffffff", "#14313b", "#e9fbf8", "#1fa7a0", "#14313b", "#ffffff", "#8fded6"], leaf: ["#c7502b", "#f3c58d", "#fff1dc", "#2c2a33", "#f2e3cc", "#c7502b", "#2c2a33", "#fbf4e8", "#e2a45e"], sky: ["#2f6bff", "#cfe0ff", "#ffffff", "#1b2233", "#eef4ff", "#2f6bff", "#ff5a45", "#ffffff", "#a9c3ff"], rose: ["#e8486f", "#ffd3dd", "#ffffff", "#2a2233", "#fff0f3", "#e8486f", "#2a2233", "#ffffff", "#ffa9bc"], frost: ["#2743c9", "#aebcf5", "#ffffff", "#171b29", "#dfe5ff", "#2743c9", "#ff5a45", "#ffffff", "#8fa2f2"], night: ["#d6ff3a", "#20263a", "#ffffff", "#20263a", "#d6ff3a", "#20263a", "#ffffff", "#f5f7ff", "#20263a"], dawn: ["#ff8a5c", "#3a3f63", "#ffffff", "#23273d", "#ffe1d3", "#ff8a5c", "#23273d", "#ffffff", "#ffb79a"], ember: ["#e23b2e", "#2a2d38", "#ffd9c9", "#1d2029", "#ffe7df", "#e23b2e", "#1d2029", "#ffffff", "#ff9a86"], moss: ["#3f7d4e", "#cfe6c9", "#fff3d6", "#22301f", "#eef5e6", "#3f7d4e", "#ffb31a", "#fffdf4", "#a9cf9d"] };
const CWF = { sun: ["#ff7fa0", "#ffe3ea", "#ffffff", "#3a2f55", "#fff2f5", "#ff7fa0", "#3a2f55", "#ffffff", "#ffc2d1"], leaf: ["#b9805a", "#f6e3cf", "#ffffff", "#3b2f35", "#fbf1e6", "#b9805a", "#3b2f35", "#fffaf2", "#e6b48f"], rose: ["#b58cff", "#eee4ff", "#ffffff", "#35305a", "#f6f1ff", "#b58cff", "#35305a", "#ffffff", "#d6c1ff"], frost: ["#6fa8ff", "#e4efff", "#ffffff", "#262c44", "#f1f6ff", "#6fa8ff", "#ff7fa0", "#ffffff", "#bcd6ff"], ember: ["#ff8fa8", "#fff0f3", "#ffffff", "#2e2a3a", "#fff3f5", "#ff8fa8", "#2e2a3a", "#ffffff", "#ffc8d4"], sky: ["#ffd23f", "#fff3c4", "#ffffff", "#2b3350", "#fffbea", "#ffd23f", "#2b3350", "#ffffff", "#ffe58a"], moss: ["#7ccfa9", "#e2f6ec", "#ffffff", "#23423a", "#f0fbf5", "#7ccfa9", "#ff8fa8", "#ffffff", "#b9e8d2"] };
const chill = (t, w) => {
  const v = (w * 3.6) ** 0.16;
  return t <= 10 && w > 1.3 ? 13.12 + 0.6215 * t - 11.37 * v + 0.3965 * v * t : t;
}, SUNT = [[7.8, 17.6], [7.4, 18.1], [6.75, 18.6], [6, 19.1], [5.4, 19.5], [5.2, 19.9], [5.4, 19.9], [5.8, 19.4], [6.25, 18.7], [6.7, 17.95], [7.2, 17.4], [7.7, 17.3]], dark = (H) => {
  const s = SUNT[(typeof T0 !== "undefined" ? T0 : /* @__PURE__ */ new Date()).getMonth()];
  return H + 0.5 > s[1] || H + 0.5 < s[0];
};
const seas = (x) => x.se || (x.t >= 22 ? "여름" : x.t <= 4 ? "겨울" : x.sp ? "봄" : "가을");
function outfit(x) {
  const who = x.who || Stage.me || "m", fem = who === "f", f = chill(x.t, x.w), wet = x.mm > 0, sn = x.sn > 0, dk = dark(x.H), dust = dusty(x) && !wet && !sn, gale = x.w >= 8, L = [], W = [], se = seas(x), dawn = x.H >= 5 && x.H < 8;
  const cn = dk && !dawn ? "night" : dawn ? "dawn" : wet ? x.t >= 14 ? "sea" : "sky" : sn ? "ember" : se === "여름" ? "sun" : se === "봄" ? x.t < 9 ? "moss" : "rose" : se === "가을" ? "leaf" : f < -5 ? "ember" : "frost", C = fem && CWF[cn] || CW[cn], dkc = "#20242f";
  const put = (n, p, item, th) => {
    L.push({ n, k: item || p.map((q) => q.k), th });
    W.push(...p);
  }, g = (k, m, c, c2, c3, pu) => ({ k, m, c, c2, c3, pu });
  const cap = () => put("챙 모자", [g("cap", "cap", C[3] === C[0] ? dkc : C[3]), g("brim", "cap", C[0])]), bean = () => put("비니", [g("beanie", "fleece", C[2] === "#ffffff" ? C[0] : C[2])], 0, f < -5 ? 3 : 2), band = () => fem ? put("귀마개", [g("muff", "fleece", C[2] === "#ffffff" ? C[1] : C[2], C[3])], 0, 3) : put("귀 덮는 헤드밴드", [g("band", "fleece", C[3])], 0, 2);
  const lon = (n, m = "tights", th = 2) => {
    put(n, [g("tights", m, C[3], C[0], "#e9edf5")], 0, th);
    if (!fem && f > -6) put("덧입는 반바지", [g("short", "short", C[3] === "#20263a" ? "#39415c" : "#4a5068", C[0])], 0, 1);
  }, lpan = () => put("긴 러닝 바지", [g("jog", "pant", C[3], C[0], C[3])], 0, 1), glv = () => put("장갑", [g("glove", "knit", C[3])], 0, 1), warm = () => put("기모 장갑", [g("warm", "fleece", C[3])], 0, 2);
  const half = (sil) => {
    const p = g("half", "shirt", sil ? C[1] : C[0], C[1], C[2]);
    sil ? W.push(p) : put(f < 2 ? "기모 긴팔" : "반집업 긴팔", [p], 0, f < 2 ? 3 : 2);
  };
  const crew = () => put("쿠션 양말", [g("crew", "knit", "#f4f6fa")]), low = () => W.push(g("lowsock", "knit", "#f4f6fa", "", "", -12e-4));
  if (sn) {
    if (f < -6) put(f < -8 ? "두꺼운 패딩" : "경량 패딩", [g(f < -8 ? "puff" : "lite", "puff", C[0], C[0], C[1])], 0, f < -8 ? 3 : 2);
    else {
      half(1);
      put("눈 막는 바람막이", [g("wind", "wind", C[0], C[1], C[2])], 0, 2);
    }
    if (f < -6) put("방풍 바지", [g("jog", "wind", C[3], C[3], C[3])], 0, 3);
    else lon("기모 타이츠", "fleece", 3);
    bean();
    if (f < -2) put("넥워머", [g(f < -9 ? "gaitup" : "gaiter", "fleece", C[3])], 0, 2);
    warm();
    low();
  } else if (wet) {
    if (x.t >= 22) {
      put("빨리 마르는 반팔", [g("tee", "shirt", C[0], C[1], C[2])], 0, 1);
      put("가벼운 반바지", [g("split", "short", C[3], C[0])], 0, 1);
      low();
    } else {
      if (f < 8) half(1);
      put(x.t >= 14 ? "얇은 방수 재킷" : "방수 재킷", [g("rain", "rain", C[0], C[1], C[2]), g("hood", "rain", C[0], C[1], C[2])]);
      if (f < 11) {
        lon("긴 타이츠");
        low();
      } else {
        put("반바지", [g("short", "short", C[3], C[0])]);
        low();
      }
    }
    cap();
    if (f < 8) glv();
  } else if (f >= 24) {
    put("민소매", [g("tank", "shirt", C[0], C[1], C[2])], 0, 1);
    put("짧은 반바지", [g("split", "short", C[3], C[0])], 0, 1);
    low();
    if (!dk) {
      cap();
      put("선글라스", [g("glass", "lens", "#2a2f3d")]);
    }
  } else if (f >= 16) {
    put("반팔", [g("tee", "shirt", C[0], C[1], C[2])], 0, 1);
    put("반바지", [g("short", "short", C[3], C[0])]);
    crew();
    if (!dk && x.H < 17 && x.t >= 19) cap();
  } else if (f >= 10) {
    if (gale) {
      put("바람막이", [g("wind", "wind", C[0], C[1], C[2])], 0, f >= 5 ? 1 : 2);
    } else half();
    put(f >= 13 ? "반바지" : "하프 타이츠", f >= 13 ? [g("short", "short", C[3], C[0])] : [g("htight", "tights", C[3], C[0], "#e9edf5")]);
    crew();
  } else if (f >= 5) {
    if (gale || x.w >= 5) {
      half(1);
      put("바람막이", [g("wind", "wind", C[0], C[1], C[2])], 0, f >= 5 ? 1 : 2);
    } else half();
    fem && f >= 7.5 ? lpan() : lon("긴 타이츠", "tights", 1);
    low();
    if (f < 8) {
      glv();
      if (!dk) band();
    }
  } else if (f >= 0) {
    half(1);
    put("바람막이", [g("wind", "wind", C[0], C[1], C[2])], 0, f >= 5 ? 1 : 2);
    lon("긴 타이츠");
    low();
    dk ? bean() : band();
    glv();
  } else if (f >= -5) {
    half();
    put("패딩 조끼", [g("vest", "puff", C[3], C[0], C[0])], 0, 2);
    lon("기모 타이츠", "fleece", 3);
    low();
    bean();
    warm();
  } else if (f >= -11) {
    put(f < -8 ? "두꺼운 패딩" : "경량 패딩", [g(f < -8 ? "puff" : "lite", "puff", C[0], C[0], C[1])], 0, f < -8 ? 3 : 2);
    lon("기모 타이츠", "fleece", 3);
    low();
    bean();
    put("넥워머", [g("gaiter", "fleece", C[3])]);
    warm();
  } else {
    put(f < -8 ? "두꺼운 패딩" : "경량 패딩", [g(f < -8 ? "puff" : "lite", "puff", C[0], C[0], C[1])], 0, f < -8 ? 3 : 2);
    put("방풍 바지", [g("jog", "wind", C[3], C[3], C[3])], 0, 3);
    low();
    bean();
    put("얼굴 덮는 넥워머", [g("gaitup", "fleece", C[3])]);
    put("벙어리장갑", [g("mitt", "puff", C[3])], 0, 3);
  }
  if (dust) put("KF80 마스크", [g("mask", "fleece", C[1] === "#ffffff" ? "#9fb0c8" : C[1])]);
  const rough = sn || wet, sh = Stage.SHOE(rough ? C[3] : C[4], C[5], C[6], rough ? "#e9ecf3" : C[7], rough ? C[5] : C[8], rough ? C[0] : "#ffffff");
  put(sn ? "눈길 러닝화" : wet ? "방수 러닝화" : f >= 16 ? "가벼운 러닝화" : "쿠션 러닝화", sh);
  if (!sn && !(f < 0) && x.w < 8) W.push(g("watch", "cap", "#15181f"));
  const F = { w: W, sl: 9, hem: 9, leg: 0, col: -9, bot: "#222" };
  if (dk) {
    F.lamp = 1;
    const hat = W.some((p) => /beanie|cap/.test(p.k)), hood = W.some((p) => p.k === "rain");
    F.lift = W.some((p) => p.k === "brim") ? 2 : hat ? 1 : 0;
    if (!hood) W.push(g(hat ? "strap" : "strap0", "cap", "#11141c"));
    put("전등과 반사띠", [g("rankle", "refl", "#d6ff3a", "", "#ffffff"), ...f >= 5 && !wet ? [g("rwrist0", "refl", "#d6ff3a", "", "#ffffff")] : []], ["rankle"]);
  }
  const tip = [];
  if (!dk && !wet && !sn && x.t >= 20) tip.push("선크림");
  if (x.t >= 25) tip.push("물 500ml");
  if (wet) tip.push("마른 양말");
  F.nm = cn;
  const key = "o" + who + W.map((p) => p.k + p.c).join("").replace(/[#]/g, "") + (F.lamp || 0);
  Stage.FIT[key] = F;
  return { who, feel: Math.round(f), L, tip, F, key, sea: se };
}
{
  const C = CW.sun;
  for (const k in Stage.FIT) Stage.FIT[k].w = [{ k: "tee", m: "knit", c: "#ff5a45", c2: "#ffd9c2" }, { k: "short", m: "short", c: "#1c1046", c2: "#ff5a45" }, { k: "crew", m: "knit", c: "#f4f6fa" }, { k: "watch", m: "cap", c: "#15181f" }, ...Stage.SHOE("#fff3ea", "#ff6a4d", "#1c1046", "#ffffff", "#ffc93c", "#1c1046")];
}
