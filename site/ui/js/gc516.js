/* 근력과 준비운동에서 숫자를 세는 소리(말씀 516).
   소리는 한 파일(snd/g516.mp3)로 미리 받아 두고, 화면에 보이는 숫자와 같은 숫자를 그 동작의 가운데에서 읽는다. */
const GC = (() => {
  const AT = /*GC_AT*/{ n1: [0.3, 0.4], n2: [1.0, 0.39], n3: [1.69, 0.305], n4: [2.295, 0.295], n5: [2.89, 0.385], n6: [3.575, 0.41], n7: [4.285, 0.4], n8: [4.985, 0.43], n9: [5.715, 0.39], n10: [6.405, 0.32], n11: [7.025, 0.415], n12: [7.74, 0.415], n13: [8.455, 0.52], n14: [9.275, 0.4], n15: [9.975, 0.57], n16: [10.845, 0.445], n17: [11.59, 0.625], n18: [12.515, 0.63], n19: [13.445, 0.485], n20: [14.23, 0.395], n21: [14.925, 0.63], n22: [15.855, 0.59], n23: [16.745, 0.555], n24: [17.6, 0.42], n25: [18.32, 0.635], n26: [19.255, 0.64], n27: [20.195, 0.575], n28: [21.07, 0.64], n29: [22.01, 0.565], n30: [22.875, 0.42], n31: [23.595, 0.585], n32: [24.48, 0.41], n33: [25.19, 0.545], n34: [26.035, 0.545], n35: [26.88, 0.63], n36: [27.81, 0.635], n37: [28.745, 0.63], n38: [29.675, 0.63], n39: [30.605, 0.54], n40: [31.445, 0.445], ready: [32.19, 0.655], rest: [33.145, 1.17], next: [34.615, 0.88], half: [35.795, 1.905], done: [38.0, 1.385] }/*GC_END*/, F = "snd/g516.mp3";
  let cx = null, buf = null, ask = null, now = null, el = null, et = 0;
  const ctx = () => {
    try {
      cx = cx || new (window.AudioContext || window.webkitAudioContext)();
      if (cx.state !== "running") cx.resume().catch(() => {});
    } catch { cx = null; }
    return cx;
  };
  const load = (n = 0) => {
    const c = ctx();
    if (buf || ask || !c) return ask;
    return ask = fetch(F).then((r) => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then((b) => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then((b) => { buf = b; }).catch(() => {
      ask = null;
      if (n < 4) setTimeout(() => load(n + 1), 800 * (n + 1));
    });
  };
  const stop = () => {
    clearTimeout(et);
    if (el) el.pause();
    if (!now) return;
    const o = now;
    now = null;
    o.cb = null;
    try {
      o.g.gain.setTargetAtTime(0, cx.currentTime, 0.012);
      o.s.stop(cx.currentTime + 0.06);
    } catch { /* 이미 끝남 */ }
  };
  /** 소리 하나. 읽었으면 길이(초), 못 읽었으면 0 */
  const play = (k, cb) => {
    const t = AT[k];
    if (!t) return 0;
    stop();
    const c = ctx();
    if (buf && c && c.state === "running") {
      const s = c.createBufferSource(), g = c.createGain(), o = now = { s, g, cb, k, to: c.currentTime + t[1] };
      s.buffer = buf;
      s.connect(g).connect(c.destination);
      s.onended = () => {
        if (now === o) now = null;
        o.cb && o.cb();
      };
      s.start(0, Math.max(0, t[0] - 0.02), t[1] + 0.08);
      return t[1];
    }
    load();
    // 아직 못 받았거나 소리 장치가 덜 열렸으면 보통 재생기로
    try {
      el = el || Object.assign(new Audio(F), { preload: "auto" });
      el.currentTime = Math.max(0, t[0] - 0.02);
      el.play().then(() => { et = setTimeout(() => { el.pause(); cb && cb(); }, (t[1] + 0.08) * 1e3); }).catch(() => cb && cb());
      return t[1];
    } catch { return 0; }
  };
  const busy = () => !!(now && cx && cx.currentTime < now.to);
  /**
   * 지금 무엇을 읽을지. 화면이 그릴 때마다 부른다.
   * m = 쥐고 있는 것, z = { i 차례, wk 운동 중, hd 버티기, e 지난 초, s 길이, v 횟수, x 빠르기, run, wt 다시 시작까지, first, prep }
   */
  const tell = (m, z) => {
    if (m.i !== z.i) Object.assign(m, { i: z.i, n: 0, h: 0, r: 0 });
    if (z.wt > 0) {
      if (m.w !== z.wt && z.wt < 4) play("n" + z.wt);
      m.w = z.wt;
      return;
    }
    m.w = 0;
    if (!z.run) return;
    const left = Math.ceil(z.s - z.e - 1e-6);
    const down = (from) => {
      if (left > from || left < 1 || m.n === left) return;
      // 「준비」 같은 말이 아직 나오고 있으면 그 숫자 하나는 건너뛴다
      if (!(busy() && !/^n/.test(now.k))) play("n" + left);
      m.n = left;
    };
    if (!z.wk) {
      if (!m.r) {
        m.r = 1;
        if (z.e < 1.5) return void play(z.first ? "ready" : z.prep ? "next" : "rest");
      }
      return down(3);
    }
    if (z.hd) {
      const end = z.s >= 15 ? 5 : 3;
      if (!m.h && z.s >= 20 && z.e >= z.s / 2) {
        m.h = 1;
        if (left > end + 2) return void play("half");
      }
      return down(end);
    }
    const rp = z.s / z.v, q = z.e / rp + 0.5, n = Math.min(z.v, Math.floor(q));
    if (n < 1 || n === m.n) return;
    m.n = n;
    // 소리를 켠 직후처럼 이미 지난 숫자는 읽지 않는다
    if ((q - n) * rp / (z.x || 1) < 0.7) play("n" + n);
  };
  const warm = () => { if (!document.hidden && (buf || cx || document.querySelector("#plc, #hubx, [data-gy]"))) load(); };
  addEventListener("pointerdown", warm, true);
  addEventListener("keydown", warm, true);
  return { load, play, stop, tell, busy, at: AT, get ready() { return !!buf; } };
})();
window.GC = GC;
{
  // 예전 이름(g_ready, g_n3 …)으로 부르는 곳도 새 소리로
  const p = Snd.play, s = Snd.stop;
  Snd.play = function(k, cb) {
    const g = typeof k === "string" && k.startsWith("g_") ? k.slice(2) : "";
    if (!GC.at[g]) return GC.stop(), p.call(this, k, cb);
    this.stop();
    const me = this.cur = { pause() { GC.stop(); } };
    GC.play(g, () => {
      if (this.cur === me) this.cur = null;
      cb && cb();
    });
    return me;
  };
  Snd.stop = function() {
    GC.stop();
    return s.call(this);
  };
}
