// 진짜 날짜 · 날씨 · 동네와 시작. 먼저 받는 묶음 끝에 붙어 그 안의 이름을 다시 정한다(scripts/build-ui.mjs).
// 오늘 화면에 필요 없는 것(계획 · 헬스 · 달리기 · 대회 · 코스 · 모임)은 나중 묶음(LATE)이라 여기서 바로 부르지 않는다. 대회 · 코스 · 지도는 real-a-late.js.
// 원칙: 자료가 없으면 지어내지 않는다 — 그 칸을 빼거나 「다시」 단추를 둔다. 사이트 기능은 window.RB(ui-src/a.ts)로만 부른다.
/** 바깥 링크. 앱에서는 real-b.js 가 다시 정한다. */
let LINK = (url) => { window.open(url, "_blank", "noopener"); };

/** hooks = 화면이 처음 뜬 뒤 한 번, days = 한국 날짜가 바뀔 때마다. real-b.js 는 여기에 함수를 더한다. */
const REAL = { hooks: [], days: [], wides: [] };
/** 못 받은 것(인터넷)과 우리 코드의 오류를 가른다. 코드 오류는 삼키지 않고 창에 올려 시험과 오류 알림이 잡게 하고, 인터넷 탓으로 적지 않는다. */
const told = new WeakSet();
REAL.net = (e) => {
  const code = [TypeError, ReferenceError, RangeError, SyntaxError].some((K) => e instanceof K) && !/failed to fetch|load failed|importing a module|dynamically imported|networkerror|network connection|error loading/i.test(e.message);
  if (!code) return "인터넷 연결을 봐 주세요";
  if (!told.has(e)) { told.add(e); setTimeout(() => { throw e; }); }
  return "화면을 다시 열어 주세요";
};
/**
 * 기다림. 사람이 「불러오는 중」을 보는 시간은 받는 일이 몇 가지로 나뉘어도 통틀어 8초까지다. 넘으면 「다시」를 보이고, 늦게라도 오면 저절로 열린다.
 * slow: 8초가 지났나. 아직이면 그때 draw 를 부른다. past: 지났는지만. slow0: 다 왔거나 「다시」를 눌러 새로 잰다.
 */
const WAIT = 8e3, CLK = {};
REAL.slow = (k, draw) => {
  const c = (CLK[k] ??= { at: Date.now() }), left = c.at + WAIT - Date.now();
  clearTimeout(c.t);
  if (left <= 0) return true;
  c.t = setTimeout(draw, left + 30);
  return false;
};
REAL.past = (k) => !!CLK[k] && Date.now() - CLK[k].at >= WAIT;
REAL.slow0 = (k) => { clearTimeout(CLK[k]?.t); delete CLK[k]; };
/** 사이트가 닿나. 답이 없는 것도 안 닿는 것이다. */
REAL.ping = () => Promise.race([fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then((r) => r.ok, () => false), new Promise((r) => setTimeout(r, WAIT, false))]);
/**
 * 자료 파일(data/*.json)을 받는 길. 연결이 바뀌면 답이 영영 안 오는 요청이 남는다: 기다리는 쪽은 그대로 두고 REAL.kick 으로 한 번 더 물어 먼저 온 답을 준다.
 * 다시 물을 때는 cache: "reload" 로. 그냥 물으면 브라우저가 같은 주소의 앞 요청이 끝나기를 기다린다.
 */
{
  const get = window.fetch.bind(window), on = new Map();
  window.fetch = (u, o) => {
    if (o || typeof u !== "string" || !/^data\/.*\.json$/.test(u)) return get(u, o);
    let w = on.get(u);
    if (!w) {
      w = { n: 0 };
      w.p = new Promise((ok, no) => {
        w.go = (q) => { w.n++; get(u, q).then(async (r) => ({ b: await r.arrayBuffer(), status: r.status, headers: r.headers })).then(ok, (e) => { if (!--w.n) no(e); }); };
      });
      on.set(u, w);
      const end = () => on.delete(u);
      w.p.then(end, end);
      w.go();
    }
    return w.p.then((r) => new Response(r.b, { status: r.status, headers: r.headers }));
  };
  REAL.kick = () => { for (const w of on.values()) w.go({ cache: "reload" }); };
  addEventListener("online", REAL.kick);
}
/** 넓은 틀(ui/js/wide*.js, window.WIDE)을 고치는 일은 이 안에서. 휴대폰에서는 그 파일을 처음에 받지 않고, 받은 뒤에 차례로 돈다. */
window.UIAT = () => String(cur()?.n ?? ""); // 화면 오류 알림이 볼 화면 이름(ui-src/a.ts)
REAL.wide = (f) => { window.WIDE ? f() : REAL.wides.push(f); };
// 기본은 색 띠. 「poster」는 예전 기본값이 저절로 적힌 것이라 고른 것으로 보지 않고, 직접 고른 포스터는 「poster!」로 적는다.
// 고른 테마는 화면 취향이라 따로 둔다. 로그아웃하면 다른 설정(robom:ui:v1)은 지워지고 이것은 남는다. 첫 그림 앞의 한 줄은 index.html.
{
  const THEME_KEY = "robom:theme:v1", ok = (t) => TH.some(([k]) => k === t), app = document.getElementById("app");
  try { const t = localStorage.getItem(THEME_KEY); if (t === "poster!") S.th = "poster"; else if (ok(t) && t !== "poster") S.th = t; else if (S.th === "poster") S.th = "band"; } catch { /* 저장 막힘 */ }
  new MutationObserver(() => { const t = app.dataset.th; if (ok(t)) try { localStorage.setItem(THEME_KEY, t === "poster" ? "poster!" : t); } catch { /* 저장 막힘 */ } }).observe(app, { attributes: true, attributeFilter: ["data-th"] });
}
/** 바깥에서 온 글(이름, 제목)을 화면 글에 끼워도 되게. 원본에는 글을 그대로 끼우는 자리가 있다. */
REAL.safe = (t) => String(t ?? "").replace(/[<>"`|\\]/g, "").replace(/&/g, "＆").replace(/'/g, "’").trim();

/**
 * 나중 묶음(window.__UI.late). 오늘 화면이 뜬 뒤 한가할 때 미리 받고, 그 전에 누르면 바로 받아 하던 일을 잇는다.
 * 다 내려받은 것을 본 뒤에 차례로 돌린다(반만 돌지 않게): RB.late() → 스크립트들 → 끝줄이 REAL.late().
 */
let LATE_GO;
const LATE = {
  on: 0, p: null, n: 0, mod: 0, ok: new Set(),
  /** 돌려도 되는 때: 오늘 날씨가 그려진 뒤(REAL.go), 또는 사람이 나중 것을 눌렀을 때. 그 전에 돌리면 날씨가 늦게 뜬다. */
  seen: new Promise((f) => { LATE_GO = f; }),
  load() {
    return (LATE.p ??= (async () => {
      // 한 번 못 받은 주소는 브라우저가 기억해 다시 받지 않는다. 다시 받을 때는 끝에 번호를 붙인다.
      const L = window.__UI.late.filter((u) => !LATE.ok.has(u)), at = (u) => (LATE.n ? `${u}?${LATE.n}` : u);
      const put = (tag, o) => new Promise((ok, no) => {
        const e = Object.assign(document.createElement(tag), o);
        e.onload = ok;
        e.onerror = () => { e.remove(); no(new Error("late")); };
        document.head.append(e);
      });
      if (!window.__UI.big && !LATE.n) for (const u of window.__UI.lib) document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href: u }));
      await Promise.all([RB.late().catch((e) => { LATE.mod = 1; throw e; }), ...L.map((u) => put("link", { rel: "preload", as: "script", href: at(u) })), ...(window.__CSS ? [put("link", { rel: "preload", as: "style", href: at(window.__CSS) })] : [])]);
      await LATE.seen;
      // 오늘 것만 담은 css 로 열었으면 온전한 것으로 바꿔 끼운다. 뒤엣것이 온 다음에 앞엣것을 빼므로 화면이 안 흔들린다.
      if (window.__CSS) { await put("link", { rel: "stylesheet", href: at(window.__CSS) }); window.__CSS = ""; $("#css1").remove(); }
      for (const u of L) { await put("script", { src: at(u) }); LATE.ok.add(u); }
    })().catch((e) => { REAL.net(e); LATE.p = null; LATE.n++; throw e; }));
  },
  /** 나중 묶음의 첫 줄: 이제부터 없는 이름은 정말 없는 것. */
  open() {
    LATE.on = 1;
    for (const o of [R, A]) Object.setPrototypeOf(o, Object.prototype);
    // 나중 묶음은 두 토막이다. 앞 토막만 돈 틈에 누른 것은 저장한 계획을 읽기 전의 화면에 가서 사라진다: 모아 두었다가 다 돈 뒤에 한다.
    addEventListener("click", LATE.hold, true);
  },
  hold(e) {
    const b = e.target.closest?.("[data-a]");
    if (!b) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const [f, ...x] = b.dataset.a.split("|");
    LATE.run(() => A[f]?.(...x, b, e));
  },
  /** 다 돌았다(저장한 계획까지 읽음). */
  fin: 0,
  end() {
    LATE.fin = 1;
    removeEventListener("click", LATE.hold, true);
  },
  /** 단추: 받은 뒤에 f. 오래 걸리면 말하고, 못 받으면 「다시」. */
  run(f) {
    LATE_GO();
    const t = setTimeout(() => toast("불러오는 중"), 400);
    LATE.slow(LATE.load()).then(f, () => toast("인터넷 연결을 봐 주세요", null, ["다시", () => LATE.again(() => LATE.run(f))])).finally(() => clearTimeout(t));
  },
  /** 대답이 없으면 15초까지만. */
  slow: (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("late")), 15e3))]),
  /** 다시. 모듈(RB.late)은 같은 쪽에서 다시 못 받고, 거듭 안 되면 새로 올린 뒤라 옛 묶음이 없는 것일 수 있다: 사이트가 닿으면 새로 연다(주소 끝 #train 이 남는다). */
  async again(f) {
    const hung = LATE.p && REAL.past("late"); // 답이 없는 채 8초
    REAL.slow0("late");
    if (hung) f();
    if ((hung || !LATE.p && (LATE.mod || LATE.n > 2)) && await REAL.ping()) {
      // 사파리는 못 받은 모듈을 새로 연 뒤에도 기억한다. 먼저 새로 받아 그 기억을 바꾼다. 그사이 앞의 것이 마저 왔으면 새로 열지 않는다.
      await Promise.all([...window.__UI.lib, ...(hung ? window.__UI.late : [])].map((u) => Promise.race([fetch(u, { cache: "reload" }).then((r) => r.blob()).catch(() => 0), new Promise((r) => setTimeout(r, 6000))])));
      if (!hung || LATE.p && !LATE.on && !$("#layer").innerHTML) location.reload();
    }
    else if (!hung) f();
  },
  /** 화면: 받는 동안의 자리. 받으면 그 화면이 이어진다. */
  wait() {
    const c = cur();
    if (!c.wait) {
      c.wait = 1;
      if (!LATE.p) REAL.slow0("late");
      LATE_GO();
      LATE.load().catch(() => { c.wait = 2; if (cur() === c) re(); });
    }
    if (c.wait === 2 || REAL.slow("late", () => { if (cur().wait) re(); })) return net0(a("lagain"));
    return '<div class="ra1 ra2"><b class="mut" role="status">불러오는 중</b></div>';
  },
};

// ── 앱 다리(앞쪽) ── 앱 안에서는 나중 묶음을 받기 전에도 위 여백과 뒤로 가기가 되어야 한다. 나머지 말은 모아 두었다가 real-b.js 가 받는다.
REAL.post = (m) => { try { window.ReactNativeWebView?.postMessage(JSON.stringify(m)); } catch { /* 앱이 아님 */ } };
if (/RobomApp\//.test(navigator.userAgent) && window.ReactNativeWebView) {
  document.documentElement.dataset.robomApp = "1";
  LINK = (url) => REAL.post({ t: "open", url });
  // 파일 저장: 앱의 웹 창은 화면이 만든 파일을 못 내려받는다(저장된 척만 한다). 앱이 받을 수 있다고 알렸을 때만(init 의 save) 넘기고, 앱이 저장했다고 답해야(saved) 저장한 것이다. 답이 5초 없으면 못 한 것.
  REAL.save = async (blob, name) => {
    if (!REAL.canSave) throw new Error("no-save");
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(blob); });
    if (!data || data.length > 119e5) throw new Error("save");
    await new Promise((ok, no) => {
      const t = setTimeout(no, 5000, new Error("save"));
      REAL.saved = (m) => { clearTimeout(t); m.ok === true ? ok() : no(new Error("save")); };
      REAL.post({ t: "save", name, type: blob.type.split(";")[0], data }); // t 가 맨 앞이어야 앱이 긴 글을 받는다
    });
  };
  REAL.msgs = [];
  REAL.onmsg = (m) => { REAL.msgs.push(m); };
  window.ROBOM = {
    on(m) {
      if (typeof m === "string") try { m = JSON.parse(m); } catch { return; }
      if (!m || typeof m !== "object") return;
      if (m.t === "back") {
        if ($("#hubx") && !$("#layer").innerHTML) { A.gx9(); return true; }
        if (!$("#layer").innerHTML && stack.length < 2 && tab === "today") return false;
        A.back();
        return true;
      }
      if (m.t === "saved") return REAL.saved?.(m);
      if (m.t === "init") {
        const px = (v) => (Number.isFinite(+v) ? Math.max(0, Math.min(120, +v)) : 0);
        if (m.safe) document.documentElement.style.setProperty("--sat", `${px(m.safe.t)}px`); // 위 여백: 앱이 준 값(웹뷰가 env 를 0 으로 주는 휴대폰이 있다). css 는 묶을 때 이 이름을 먼저 본다
        if (m.safe) document.documentElement.style.setProperty("--sab", `${px(m.safe.b)}px`); // 아래 여백: 첫 그림은 index.html 이 0 으로 둔다
        if (m.kind) REAL.kind(m.kind);
        REAL.canSave = m.save === true;
      }
      REAL.onmsg(m);
    },
  };
}
A.lagain = () => LATE.again(() => { if (cur().wait) { delete cur().wait; re(); } else LATE.load().catch(() => {}); });
Object.setPrototypeOf(R, new Proxy({}, { get: (_, k) => (typeof k === "string" ? LATE.wait : undefined) }));
Object.setPrototypeOf(A, new Proxy({}, { get: (_, k) => (typeof k === "string" ? (...q) => LATE.run(() => A[k]?.(...q)) : undefined) }));

// 아래는 이 파일만 쓰는 이름이라 한 칸 안에 둔다(화면 원본의 이름과 겹쳐도 되게).
{
const UID = window.__UI.data;

/** 틀은 너비로. 휴대폰은 눕혀도 휴대폰 틀, 접는 휴대폰을 펴면(짧은 변 600 이상) 넓은 틀. */
const wideOn = () => !window.__UI.pc && innerWidth >= 768 && !(window.KIND === "phone" && Math.min(screen.width, screen.height) < 600);
const wOn = () => !!window.WIDE?.on;

// ── 떠난 때(화면 설정 안의 숫자 하나) ──
const away = {
  /** 다른 탭이 적은 것을 덮지 않게, 저장된 것을 읽어 떠난 때만 바꿔 적는다. */
  mark() {
    S.vt = Date.now();
    try { const o = JSON.parse(localStorage.getItem("robom:ui:v1")); if (o) localStorage.setItem("robom:ui:v1", JSON.stringify({ ...o, vt: S.vt })); } catch { /* 못 적으면 보던 화면 그대로 */ }
  },
  far: () => !window.__UI.big && !wideOn() && S.vt > 0 && Date.now() - S.vt > 18e5 && !away.run(),
  tab: (h) => ["train", "gym", "race", "course", "meet", "me"].includes(h),
  /** 달리는 중이거나 끝내지 않은 달리기가 있으면 그 화면을 지킨다. */
  run() { try { return !!document.getElementById("lv") || !!localStorage.getItem("robom:ui:run:v1") || !!localStorage.getItem("robom:ui:gym:v1"); } catch { return false; } },
  /** 쓰던 글이 있으면 지킨다. */
  free: () => ![...document.querySelectorAll("#app textarea, #app input:not([type=range]):not([type=checkbox]):not([type=radio])")].some((e) => e.value.trim()),
};

// ── 시작 · 주소(#today · train · race · course · meet · me) ──
Object.assign(REAL, {
  start() {
    REAL.h0 = location.hash.slice(1);
    // 휴대폰: 30분 넘게 떠났다 다시 들어오면 보던 화면이 아니라 오늘(날씨)부터. 읽는 쪽에서 눌러 온 것과 톡방, 정모 링크는 그대로.
    const nav = (performance.getEntriesByType("navigation")[0] || {}).type;
    if (away.far() && away.tab(REAL.h0) && !(nav === "navigate" && document.referrer.startsWith(location.origin + "/"))) REAL.h0 = "today";
    clock(1);
    placed(1);
    // PC 와 태블릿은 틀부터 나중 묶음이라 받은 뒤에 연다. 못 받으면 휴대폰 틀의 오늘이라도.
    if (window.__UI.big) { LATE_GO(); LATE.load().then(REAL.go, REAL.go); }
    else REAL.go();
  },
  go() {
    if (LATE.on) REAL.data();
    REAL.open(REAL.h0, 1);
    addEventListener("resize", () => { clearTimeout(REAL.rz); REAL.rz = setTimeout(REAL.fit, 120); });
    RB.place.watch(() => placed());
    const w = wload();
    setInterval(clock, 15e3);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return away.mark();
      clock(); wload();
      if (away.far() && away.free()) { document.querySelector("#layer.on") && closeSheet(); REAL.open("today"); }
    });
    addEventListener("pagehide", away.mark);
    REAL.up = 1;
    if (window.ROBOM) REAL.post({ t: "ready" });
    if (LATE.on) return REAL.join();
    addEventListener("online", () => { if (!LATE.on) A.lagain(); });
    // 받기는 지금부터, 돌리기는 날씨가 그려진 뒤에(늦어도 1.5초).
    LATE.load().catch(() => {});
    w.catch(() => {}).then(() => requestAnimationFrame(() => setTimeout(LATE_GO)));
    setTimeout(LATE_GO, 1500);
  },
  /** 나중 묶음의 끝줄. 화면이 이미 떠 있으면 자료를 잇고 기다리던 화면을 연다. */
  late() {
    LATE.end();
    if (!REAL.up) return;
    REAL.data();
    if (REAL.want && tab === "find") { FT.t = REAL.want; FT.sel = null; }
    REAL.str();
    const c = cur();
    if (c.wait) { delete c.wait; re(); }
    else if (!wOn()) bar();
    REAL.fit();
    // 기다리던 화면부터 그리고 나머지(대회 목록, 로그인, 이어짐)는 그다음에.
    const j = setTimeout(REAL.join, 300);
    requestAnimationFrame(() => setTimeout(() => { clearTimeout(j); REAL.join(); }));
  },
  data() {
    Plan.init();
    REAL.placed(1);
  },
  join() {
    if (REAL.ok) return;
    REAL.ok = 1;
    REAL.scan();
    REAL.races();
    for (const f of REAL.hooks) f();
  },
  /** 넓은 틀과 휴대폰 틀. 창 크기가 바뀌면 다시 맞춘다. */
  fit() {
    const on = wideOn();
    if (on === wOn()) return;
    if (!LATE.on) { LATE.load().catch(() => {}); return; } // 넓은 틀은 나중 묶음 위에 선다. 받고 나면 REAL.late 가 다시 맞춘다.
    if (window.WIDE) { REAL.projs(); WIDE.set(on); return; }
    // 접는 휴대폰을 편 때: 넓은 틀을 그때 받는다. 못 받으면 하던 화면 그대로.
    if (REAL.wl) return;
    const e = document.createElement("script");
    const [js, css] = window.__UI.wide;
    e.src = js;
    document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${css}">`);
    e.onload = () => { REAL.wl = 0; for (const f of REAL.wides.splice(0)) f(); REAL.fit(); };
    e.onerror = () => { REAL.wl = 0; e.remove(); };
    REAL.wl = 1;
    document.head.append(e);
  },
  /** 기기 종류(phone · tablet · pc)를 앱이 알려 주면 바꾼다. 웹은 index.html 이 정한다. */
  kind(k) {
    if (!["phone", "tablet", "pc"].includes(k) || k === window.KIND) return;
    window.KIND = RB.kind = k;
    const on = wideOn();
    on !== wOn() ? REAL.fit() : wre_();
  },
  /** 주소 끝(#race 같은)으로 화면을 연다. 모르는 것은 오늘. */
  open(h, first) {
    if (/^w1\./.test(h) && !window.__UI.pc) { // PC의 「훈련을 휴대폰으로」 QR: 나중 묶음(w1_read.js)이 오늘 위에 연다
      if (LATE.on && window.W1) return window.W1.run(h.slice(0, 600));
      window.W1R = h.slice(0, 600);
      h = "today";
    }
    const to = /^(room|meetup)=([\w-]{1,80})$/.exec(h); // 폰 알림을 눌러 온 것: 톡방이나 정모. 받은 뒤 real-b-meet.js 가 연다.
    if (to) { REAL.to = to.slice(1); h = "meet"; }
    if (/^(prof|set)$/.test(h) && !window.__UI.pc) h = "me"; // PC 의 프로필과 설정 주소: 휴대폰과 태블릿에서는 내 프로필 하나
    const nw = /^new=([\w-]{1,80})\.(\d{4}-\d\d-\d\d)\.([0-2]\d)([0-5]\d)\.(\d{1,2})\.(\d{3})$/.exec(h); // 로그인 앞에서 짜 본 정모: 돌아오면 그대로 잇는다(real-b-meet.js)
    if (nw) { REAL.nw = nw.slice(1); h = "meet"; }
    if (h === "start") { let n = 0; const f = () => (LATE.on ? A.hub() : ++n < 75 && setTimeout(f, 200)); setTimeout(f, 60); } // 읽는 쪽의 가운데 단추: 오늘 위에 시작 화면
    const gym = h === "gym"; // 헬스: 휴대폰은 훈련 안의 탭, 태블릿은 제 자리가 있다
    const t = { train: "train", gym: "train", race: "find", course: "find", meet: "meet" }[h] || "today";
    if (t === "find") { if (LATE.on) FT.t = h, FT.sel = null; else REAL.want = h; }
    if (gym) { REAL.gym = 1; if (LATE.on) REAL.str(); }
    if (!first) { tabgo(t); if (/^(gym|rec)$/.test(h) && wOn()) WIDE.X.nav(h); if (h === "me") go("me"); if (to) REAL.deep?.(); return; }
    tab = t;
    stack = [{ n: t, p: {} }];
    window.WIDE && wideOn() ? WIDE.set(true) : paint("");
    if (/^(gym|rec)$/.test(h) && wOn()) WIDE.X.nav(h); // 태블릿: 새로 고쳐도 헬스와 기록 그대로
    if (h === "me") go("me");
  },
  hash() {
    return stack.some((x) => x.n === "me") ? "me" : tab === "find" ? ((LATE.on ? FT.t : REAL.want) === "course" ? "course" : "race") : tab === "train" && LATE.on && !wOn() && REAL.str(1) ? "gym" : tab;
  },
});
{
  // 우리가 넣은 기록에는 표시를 해 둔다: 표시가 없는 것은 사람이 주소를 바꾼 것(#race 링크)이라 그 화면을 연다.
  const push = history.pushState.bind(history), rep = history.replaceState.bind(history);
  history.pushState = (_, t, u) => push({ r: 1 }, t, u);
  const mark = (f) => (x) => {
    f(x);
    if (window.__UI.pc) return; // PC 새 화면은 주소를 제가 적는다
    const h = "#" + REAL.hash();
    if (location.hash !== h || !history.state) try { rep({ r: 1 }, "", h); } catch { /* 주소만 그대로 */ }
  };
  paint = mark(paint);
  REAL.wide(() => { paint = mark(paint); }); // 넓은 틀은 안쪽 paint 를 부르지 않는다
  addEventListener("popstate", (e) => {
    if (window.__UI.pc) return;
    if (e.state) return back();
    // 이 자리에도 표시를 남긴다. 안 남기면 뒤로 올 때마다 같은 화면을 다시 열어 갇힌다.
    rep({ r: 1 }, "");
    REAL.open(location.hash.slice(1));
  });
}

// ── 날짜와 시각(한국) ──
function clock(first) {
  const d = kstDay(), h = kstHour(), nd = iso(d) !== TODAY, nh = h !== SK.n0;
  if (!nd && !nh && !first) return;
  const old = TODAY;
  if (nd) {
    T0 = d;
    TODAY = iso(d);
  }
  if (LATE.on) REAL.tick(h, nd && old);
  const same = SK.h === SK.n0;
  SK.n0 = h;
  if (same || SK.h < h || nd) SK.h = WE.h = h;
  wput();
  if (nd) for (const f of REAL.days) f();
  if (first) return;
  if (!$("#layer").innerHTML && ["today", "find", "train", "meet"].includes(cur().n) && !document.activeElement?.matches("input,textarea")) re();
}

// ── 날씨 ──
const WX = { s: "", d: null, k: "", n: 0 };
/** 기상청 하늘 글 → 그림. */
const midk = (s, pop) => !s ? "" : /비\/눈|눈\/비/.test(s) ? "x" : /눈/.test(s) ? "n" : /비|소나기/.test(s) ? "r" : /흐림|흐리/.test(s) ? "c" : /구름/.test(s) ? "p" : "s";
const hk = (x) => x.sn ? "n" : x.mm ? "r" : x.cl > 1 ? "c" : x.cl ? "p" : "s";
const WNM = { s: "맑음", p: "구름", c: "흐림", r: "비", n: "눈", x: "비나 눈" };
const wi = (k, s = 28, nt = 0) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28" fill="none" role="img" aria-label="${WNM[k]}">${k === "p" ? '<circle cx="18.5" cy="10" r="5.2" fill="#ffbe2e"/><path d="M8 22a4.6 4.6 0 010-9.200A6.600 6.600 0 0120.200 14 4 4 0 0120 22z" fill="#b7c4d6"/>' : k === "s" && nt ? '<path d="M21 17.500A9 9 0 1 1 11.500 5.500 7.500 7.500 0 0 0 21 17.500z" fill="#f0b83a"/>' : d1i(k)}</svg>`;

/** 한 칸의 먼지: 지금은 가까운 측정소가 잰 값(3시간까지), 뒤 시각과 못 잰 것은 그날의 권역 등급. 없는 것은 null. */
function airput(x) {
  const A0 = WX.air, d = A0?.days[iso(dadd(T0, x.day))], m = (k) => { const q = x.h === SK.n0 && A0?.[k]; return q && Date.now() - Date.parse(q.at + ":00+09:00") <= 108e5 ? q : null; };
  const p = m("pm10"), f = m("pm25"), g10 = p ? p.grade : d?.pm10 ?? null, g25 = f ? f.grade : d?.pm25 ?? null, bad = p?.grade > 1 ? 0 : f?.grade > 1 ? 1 : g10 > 1 ? 0 : 1;
  return Object.assign(x, { pm: p ? p.value : null, pf: f ? f.value : null, g10, g25, a10: p, a25: f, bn: bad ? "초미세먼지" : "미세먼지", fc: (p?.grade > 1 || f?.grade > 1) ? 0 : 1 });
}
/** 받아 둔 예보를 화면의 표(W: 오늘 0시부터 내일 23시까지 한 시간씩)로. 없는 값은 null. */
function wput() {
  W.length = 0;
  const D = WX.d;
  if (!D) return;
  const t1 = iso(dadd(T0, 1));
  for (const h of D.hours) {
    const day = h.date === TODAY ? 0 : h.date === t1 ? 1 : -1;
    // 등급만 아는 시각(예보의 마지막 하루)은 시간별 칸에 넣지 않는다: 낡은 예보일 때만 생기고, 그때는 아래에서 「다시」가 된다.
    if (day >= 0 && !h.lv) W.push({ h: h.h + 24 * day, H: h.h, day, t: h.t, mm: h.mm, pp: h.pp, w: h.w, pm: null, pf: null, hu: h.hu, uv: null, vec: h.vec, sn: h.sn, cl: h.cloud });
  }
  // 막 나온 예보에 지금 시각이 아직 없으면 바로 다음 시각 값을 쓴다(두 시간까지만).
  if (W.length && !W.some((x) => x.h === SK.n0)) {
    const i = W.findIndex((x) => x.h > SK.n0);
    if (i >= 0 && W[i].h - SK.n0 <= 2) W.splice(i, 0, { ...W[i], h: SK.n0, H: SK.n0, day: 0 });
  }
  if (W.filter((x) => x.h >= SK.n0).length < 20 || !W.some((x) => x.h === SK.n0) || W.at(-1).h < 47) W.length = 0;
  W.forEach(airput);
  REAL.wup?.();
}
/** 동네를 고르기 전에 보여 주는 곳. */
const SEOUL = { key: "서울 중구", sido: "서울", city: "중구", region: { lat: 37.564, lng: 126.998 }, at: [37.564, 126.998] };
async function wload(force) {
  const p = RB.place.now() || SEOUL;
  if (WX.k === p.key && WX.d && !force && Date.now() - WX.at < 30 * 6e4) return;
  const n = ++WX.n, was = WX.k === p.key && WX.d;
  if (!was) { WX.d = WX.air = null; WX.s = "wait"; wput(); }
  WX.k = p.key;
  // 대기질은 따로 온다: 날씨보다 늦으면 온 뒤에 그 칸만 더하고, 못 받으면 칸이 없다.
  RB.air(p).then((v) => { if (n !== WX.n) return; WX.air = v; if (WX.d) { wput(); if (cur().n === "today" || $("#hubx")) wre_(); } });
  const r = await RB.weather(p);
  if (n !== WX.n) return;
  if (r.ok) { WX.d = r; WX.at = Date.now(); WX.s = "ok"; }
  else if (!was) WX.s = r.none ? "none" : "err";
  wput();
  if (r.ok && !W.length) WX.s = "err";
  if (cur().n === "today" || $("#hubx")) wre_();
}
const wre_ = () => { if (!$("#layer").innerHTML) re(); };
A.wagain = () => { WX.s = "wait"; re(); wload(1); };

const sunat = (d) => { const s = RB.sun(HERE, iso(dadd(T0, d))); return [s.rise, s.set]; };
const hm12 = (v) => { const m = Math.round(v * 60), h = Math.floor(m / 60); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`; };

const GDC = ["#1c8fe0", "#12935a", "#e07a00", "#d8361f"];
/** 자외선: 3시간마다 받은 값 가운데 가장 가까운 시각 것(그 시각을 함께 적는다). 해가 없으면 0. */
const uvat = (x, su) => {
  const U = WX.air?.uv;
  if (!U || !Object.keys(U).length) return null;
  if (x.H + 1 <= su[0] || x.H >= su[1]) return [0, "해 없음"];
  const h = Math.round(x.H / 3) * 3, v = U[iso(dadd(T0, x.day)) + "T" + String(h).padStart(2, "0")];
  return v == null ? null : [v, h === x.H ? v < 3 ? "낮음" : v < 6 ? "보통" : v < 8 ? "높음" : v < 11 ? "매우 높음" : "위험" : h + "시"];
};
/** 바람이 부는 쪽. 방향 자료가 없으면 세기만. */
const skwd = (x) => (x.vec == null ? (x.w < 4 ? "약함" : x.w < 8 ? "조금" : "강풍") : WD8[Math.round(x.vec / 45) % 8] + "풍");
/** 먼지 등급의 이름(둘 가운데 나쁜 쪽). 모르면 빈칸. */
const gdn = (x) => { const g = Math.max(x.g10 ?? -1, x.g25 ?? -1); return g < 0 ? "" : RB.airGrades[g]; };
/** 「지금」 아래의 네 칸(모양은 화면 원본의 sk4 그대로). 먼지는 지금만 숫자, 뒤는 그날 등급. 모르는 칸은 빼고, 먼지를 모두 모르면 해 뜨고 지는 때를 둔다. */
const sk4r = (x) => {
  const c = (n, v, s, l, co) => `<div><span>${n}</span><b>${v}${s !== "" ? `<i>${s}</i>` : ""}</b><em style="--c:${co}">${l == null ? "" : typeof l === "number" ? [1, 2, 3, 4].map((i) => `<u class="${i <= l ? "on" : ""}"></u>`).join("") : `<u class="hm" style="--h:${l[0]}%"></u>`}</em></div>`;
  const su = sunat(x.day), uv = uvat(x, su), d = (n, g, v, m) => (g == null ? "" : c(n, RB.airGrades[g], m && RB.airGrades[g].length < 3 ? v : "", g + 1, LVC[g + 1]));
  const L = [d("미세먼지", x.g10, x.pm, x.a10), d("초미세먼지", x.g25, x.pf, x.a25), c("습도", x.hu + "%", "", [x.hu], "var(--rn)"), uv ? (([n, l]) => c("자외선", n, n.length < 3 ? uv[0] : "", l, LVC[l]))(lvs("uv", uv[0])) : "", ...(x.g10 == null && x.g25 == null ? [c("일출", N5.ck(...suhm(su[0])), "", null, ""), c("일몰", N5.ck(...suhm(su[1])), "", null, "")] : [])].filter(Boolean);
  return L.join("") + (L.length < 4 ? `<style>#sk4{grid-template-columns:repeat(${L.length},minmax(0,1fr))}</style>` : "");
};
const suhm = (v) => { const m = Math.round(v * 60); return [Math.floor(m / 60), m % 60]; };
/** 아직 아무것도 없는 자리: 큰 제목과 단추 하나. */
const e0 = (t, n, act) => `<div class="e0"><h2>${t}</h2><button class="btn" ${act}>${n}</button></div>`;
Object.assign(window, { skwd, gdn, sk4r, sunat, hm12, e0 }); // 화면 원본(sky.js, today.js)의 바꾼 자리가 부른다

/** 맨 위 한마디: 지금 상태와 다음 비 · 눈. */
{
  const s0 = skt;
  skt = function() {
    const L = W.filter((x) => x.h >= SK.n0), n = L[0], i = L.findIndex(wet), st = st2(n), f = Math.round(chill(n.t, n.w));
    if (td10() || (i >= 0 && i <= 8) || st === "dust") return s0(); // 휴대폰은 화면 원본의 글 그대로
    const nx = i >= 0 ? `${dayw(L[i].h)}${hh(L[i].h)}부터 ${isn(L[i]) ? "눈" : "비"}` : "내일 밤까지 비 없어요";
    const t = st === "wet" ? "길이 젖어 있어요" : st === "ice" ? "길이 얼 수 있어요" : f <= -12 ? "많이 추워요" : f >= 31 ? "많이 더워요" : n.w >= 9 ? "바람이 세요" : night(n.h) ? (n.cl ? "비 없는 밤이에요" : "비 없는 맑은 밤이에요") : "지금 뛰기 좋아요";
    return [t, `${n.t}도, 바람 ${n.w}m<br>${nx}`];
  };
}

/** 오늘 · 내일 카드의 먼지: 그날 권역 예보 가운데 나쁜 쪽. 한쪽만 알고 그것이 좋으면 말하지 않는다. */
{
  const t0 = twoday;
  twoday = () => {
    let d = 0;
    return t0().replace(/<span class="row nw" style="gap:5px"><i class="dt"[^>]*><\/i>[^<]*먼지 [^<]*<\/span>/g, () => {
      const g = WX.air?.days[iso(dadd(T0, d++))], v = g ? Math.max(g.pm10 ?? -1, g.pm25 ?? -1) : -1;
      return v < 0 || (v < 2 && (g.pm10 == null || g.pm25 == null)) ? "" : `<span class="row" style="gap:5px"><i class="dt" style="background:${GDC[v]}"></i>먼지 ${RB.airGrades[v]}</span>`;
    });
  };
}

/** 앞으로 10일: 모레까지는 시간별 예보, 그 뒤는 중기예보(비 올 확률 · 하늘 · 최저와 최고 기온). 없는 기온은 비운다. */
ten = function() {
  const D = WX.d, day = (d) => D.hours.filter((x) => x.date === d).map((x) => ({ ...x, H: x.h, cl: x.cloud }));
  // 단기예보의 마지막 하루는 3시간 간격(8줄)이고 비 · 눈이 양이 아니라 등급(lv)이라, 그날은 양을 적지 않고 등급은 그림을 고를 때만 쓴다.
  // 비와 눈이 함께 온 반나절은 가장 센 쪽만 더한다(mm 와 cm 를 더하지 않게).
  const half = (Z) => {
    if (!Z.length) return 0;
    const far = Z.some((x) => x.lv);
    if (far) Z = Z.map((x) => (x.lv ? { ...x, sn: x.lv.snow || 0, mm: x.lv.snow ? 0 : x.lv.rain || x.mm } : x));
    const pk = Z.reduce((p, x) => (wet(x) > wet(p) ? x : p)), pp = Math.max(...Z.map((x) => x.pp)), m = Z.map((x) => x.cl).sort()[Z.length >> 1];
    return wet(pk) ? [hk(pk), pp, far ? "" : Math.round(Z.reduce((v, x) => v + (isn(x) === isn(pk) ? wet(x) : 0), 0) * 10) / 10 + (pk.sn ? "cm" : "mm")] : [["s", "p", "c"][m], pp];
  };
  const rows = [];
  for (let i = 0; i < 10; i++) {
    const q = dadd(T0, i), k = iso(q), all = day(k), L = all.filter((x) => i || x.H >= SK.n0), m = D.mid.find((x) => x.date === k), T = all.map((x) => x.t); // 비와 하늘은 남은 시간, 최저와 최고는 그날 전체
    if (i < 2 || L.length > 7) rows.push([q, half(L.filter((x) => x.H < 12)), half(L.filter((x) => x.H >= 12)), Math.min(...T), Math.max(...T)]);
    else if (m) rows.push(m.am && m.pm ? [q, [midk(m.am.sky), m.am.pop], [midk(m.pm.sky), m.pm.pop], m.lo, m.hi] : [q, [midk(m.sky), m.pop], 1, m.lo, m.hi]);
  }
  WX.n10 = rows.length;
  const cell = (c, cls = "") => `<span class="tc ${c[0]} ${cls}">${c[0] ? `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" role="img" aria-label="${WNM[c[0]]}">${d1i(c[0] === "p" ? "c" : c[0])}</svg>` : '<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" role="img" aria-label="비 올 확률" style="opacity:.45"><path d="M10 2.500c3 4 5 6.200 5 9a5 5 0 0 1-10 0c0-2.800 2-5 5-9z"/></svg>'}<span>${c[1] >= 20 || !c[0] || "rnx".includes(c[0]) ? `<b class="n">${c[1]}%</b>` : `<b class="ds">${WNM[c[0]]}</b>`}${c[2] ? `<em>${c[2]}</em>` : ""}</span></span>`;
  return `<div class="ten"><div class="tr th"><span></span><span>오전</span><span>오후</span><span class="tt h7">${N5.ph() ? "<i>최저</i><b>최고</b>" : ""}</span></div>${rows.map(([q, am, pm, lo, hi]) => `<div class="tr ${q.getDay() % 6 ? "" : "we"}"><span class="td"><b>${WD[q.getDay()]}</b><i>${q.getDate()}일</i></span>${pm === 1 ? cell(am, "all") : (am ? cell(am) : '<span class="tc past">지남</span>') + (pm ? cell(pm) : '<span class="tc past">지남</span>')}<span class="tt n">${lo == null ? "" : `<i>${lo}°</i><b>${hi}°</b>`}</span></div>`).join("")}</div>`;
};

/** 「지금 있는 곳」 단추 곁에는 늘 위치 약관이 있다(누르면 약관 기록이 남는 사이트 규칙 — lib/loc-terms). */
const LTERM = `<a class="s13 b mut" style="display:inline-block;padding:14px 0;text-decoration:underline" href="${RB.place.terms}">위치 약관</a>`;

/** 동네를 고르기 전: 서울 날씨를 보여 주고(왼쪽 위와 하늘 글에 「서울」), 하늘 바로 아래에서 고르게 한다. */
const nopl = () => (PLC.on ? "" : `<div class="p npl">${RB.place.canLocate() ? `<button class="chip" ${a("here")}>${ic("locate", 18)}지금 있는 곳</button>` : ""}<button class="chip" ${a("place")}>${ic("search", 18)}동네 찾기</button>${RB.place.canLocate() ? LTERM : ""}</div>`);
/** 사이트의 알림 띠와 같은 한 줄(누르면 약관). 만들 때 data/legal.ts 에서 받아 온다. 로그인 문을 켠 빌드에는 없다. */
const note = () => (__UI.note ? `<div class="p nnt"><a href="/terms/">${__UI.note}${ic("right", 16)}</a></div>` : "");
/** 날씨를 못 받았을 때. */
const wnone = () => {
  const s = WX.s, bt = (n, act, i, cl = "") => `<button class="btn ${cl}" style="flex:1" ${a(act)}>${ic(i, 20)}${n}</button>`;
  if (s === "wait" || !s) return `<div class="hero ra0" aria-busy="true"></div>${nopl()}${note()}`;
  return `<div class="hero ra0"><div class="p"><h1 class="d d34">${s === "none" ? "아직 예보가 없는 동네예요" : "날씨를 못 받았어요"}</h1><div class="row" style="gap:8px;margin-top:22px">${s === "none" ? bt("다른 동네", "place", "pin", "gh") : bt("다시", "wagain", "repeat", "go")}</div></div></div>${nopl()}${note()}`;
};
const wday = (view, mount) => {
  const v = view.today, m = mount.today;
  // 받은 날수만큼만 적는다(중기예보는 나온 때에 따라 9~10일).
  const here = (h) => (PLC.on ? h : h.replace("</h1><p>", "</h1><p>서울, ")).replace(/<div class="(?:p skvp|wtg)"/, (t) => nopl() + note() + t)
    .replace('<div class="wb98">', (t) => (PLC.on ? "" : nopl().replace(">", `><b>서울, 지금 ${W[0].t}°</b>`)) + note() + t); // PC 첫 화면은 시간 줄 바로 아래
  view.today = (...q) => (W.length ? here(v(...q)).replace("앞으로 10일", () => `앞으로 ${WX.n10}일`) : wnone());
  mount.today = (...q) => W.length && m(...q);
};
wday(R, Mn);
REAL.wide(() => wday(WIDE.WM, WIDE.WN));

// ── 동네 ──
// 「위치 모름」(점 없음, 「○○동에서」)은 화면 원본이 S.gps8 로 그린다. 진짜 위치와 잇는다: 기기가 알려 준 자리가 있을 때만 0(말씀 535).
Object.defineProperty(S, "gps8", { configurable: true, enumerable: false, get: () => (PLC.me && Date.now() < PLC.till ? 0 : 1), set() {} });
/** 동네가 바뀌었을 때: 기준점 · 지도 · 가까운 코스를 다시 맞춘다. */
function placed(first) {
  const p = RB.place.now(), k = p ? [p.key, p.name, p.at, p.me, p.acc].join() : "";
  PLC.till = p ? p.till : 0;
  PLC.mid = p ? p.mid : RCT[REAL.rgn()].slice(); // 동네 가운데(정모 지도의 첫 자리)
  if (!first && k === PLC.k) return;
  PLC.k = k;
  PLC.on = !!p;
  PLC.away = !!p?.away; // 고른 동네와 실제 자리가 다른 구
  PLC.me = p ? p.me : null; // 기기가 알려 준 내 자리(파란 점). 동네만 고른 사람은 null
  PLC.acc = p ? p.acc : 0;
  PLACE = p ? p.name : "서울";
  PLC.rg = p ? sdof(p.sido, p.city) : "";
  // 새 지도와 모임은 시도(S.sd)와 시군구 이름(PLC.gu)으로 내 주변을 정한다.
  PLC.gu = p ? p.city : "";
  S.sd = PLC.rg || REAL.rgn();
  HERE = p ? p.at.slice() : RCT[REAL.rgn()].slice();
  $("#app").toggleAttribute("data-noloc", !p);
  if (first) return;
  if (LATE.on) REAL.placed();
  wload();
  re();
}
const sdof = (s, c) => (s === "전남광주" ? (/^(동구|서구|남구|북구|광산구)$/.test(c) ? "광주" : "전남") : s);
/** 대회 이름의 곧은 따옴표는 굽은 것으로(화면 글 안에서 안 끊기고, 계획에 저장해도 같은 이름). */
REAL.qt = (n) => String(n).replace(/"([^"]*)"/g, "“$1”").replace(/"/g, "");
/** 다른 묶음(real-b-meet.js)도 쓰는 날씨. */
Object.assign(REAL, { wx: WX, midk, hk, wi, wload });
REAL.rgn = () => S.rgn || PLC.rg || "서울";

const PQ = { L: [], n: 0 };
/** 찾은 글자를 도드라지게(낱말의 앞에서 맞은 것만). */
const pmark = (n, q) => { const i = n.startsWith(q) ? 0 : n.indexOf(" " + q) + 1; return !q || (i === 0 && !n.startsWith(q)) ? esc(n) : `${esc(n.slice(0, i))}<span class="q7">${esc(q)}</span>${esc(n.slice(i + q.length))}`; };
const pdraw = async (q) => {
  const n = ++PQ.n, L = q.trim() ? await RB.place.find(q) : [];
  if (n !== PQ.n || !$("#pl")) return;
  PQ.L = L;
  $("#pl").innerHTML = L.map((x, i) => `<button class="li" style="min-height:56px" ${a("setp", i)}><span class="mut">${ic("pin", 20)}</span><b class="f1 el">${pmark(x.name, q.trim())}</b><span class="s14 mut nw">${esc(x.sub)}</span>${x.fill ? ic("right", 18) : ""}</button>`).join("") || (q.trim() ? '<b class="mut" style="display:block;padding:22px 0">없는 이름이에요</b>' : `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:6px 0 10px">${[...new Set(SDN.map((k) => (/광주|전남/.test(k) ? "전남광주" : k)))].map((k) => `<button class="chip" style="justify-content:center;height:46px;padding:0" ${a("psd", k)}>${k}</button>`).join("")}</div>`);
};
A.place = () => {
  then_ = null;
  sheet(`<div class="p" style="min-height:560px"><h2 class="h2">동네 검색</h2><div class="row" style="background:var(--sf);border-radius:16px;height:52px;padding:0 14px"><span class="mut">${ic("search")}</span><input id="pq" class="f1" style="height:52px;font-size:16px;width:100%;min-width:0" aria-label="동네 검색" placeholder="동네 이름" autocomplete="off"></div>${RB.place.canLocate() ? `<button class="btn" style="margin-top:12px" ${a("here")}>${ic("locate", 20)}현재 위치</button><div style="text-align:center;margin-bottom:-8px">${LTERM}</div>` : ""}<div id="pl" style="margin-top:14px"></div></div>`, () => {
    const q = $("#pq");
    let t;
    q.oninput = () => { clearTimeout(t); t = setTimeout(() => pdraw(q.value), 90); };
    pdraw("");
    if (matchMedia("(pointer:fine)").matches) q.focus();
  });
};
A.psd = (k) => { const q = $("#pq"); q.value = k + " "; q.focus(); pdraw(q.value); };
A.setp = (i) => {
  const x = PQ.L[+i];
  if (!x) return;
  if (x.fill) { const q = $("#pq"); q.value = x.fill; q.focus(); return pdraw(x.fill); }
  closeSheet();
  PLC.pick = 0;
  RB.place.set(x.key, x.dong);
};
/** 재는 동안: 위치 단추가 돈다(모양은 real.css, PC 는 pc257_frame.css 의 html[data-seek]). 그사이 사람이 지도를 밀면 적어 둔다(PLC.stay). */
const MAPS = "#mxg,#mxl,#pm,#mp,#app .wmap,#pc .x_mp";
let seek = 0, grab_ = null;
const hand = () => { if (seek) PLC.stay = Infinity; };
const onMap = (e) => e.target.closest?.(MAPS) && !e.target.closest(".wmz,[data-nomap]");
addEventListener("pointerdown", (e) => { grab_ = onMap(e) ? [e.clientX, e.clientY] : null; }, true);
addEventListener("pointermove", (e) => { if (grab_ && Math.hypot(e.clientX - grab_[0], e.clientY - grab_[1]) > 5) hand(); }, true);
addEventListener("pointerup", () => { grab_ = null; }, true);
addEventListener("pointercancel", () => { grab_ = null; }, true);
addEventListener("wheel", (e) => { if (onMap(e)) hand(); }, { capture: true, passive: true });
addEventListener("keydown", (e) => { if (/^Arrow/.test(e.key) && onMap(e)) hand(); }, true);
/** 새로 잰다(늘 새로: 옛 자리를 돌려주지 않는다). 폰, 태블릿, PC 의 모든 위치 단추가 이것 하나를 쓴다. pick = 동네 고르기의 「현재 위치」. */
REAL.seek = async (pick) => {
  if (seek) return { ok: false, reason: "busy" };
  seek = 1;
  PLC.stay = 0;
  const on = (v) => { document.documentElement.toggleAttribute("data-seek", v); document.querySelectorAll("[data-a='here'],[data-do='here'],[data-a='mxme'],[data-a='q8h'],[data-a='pmh'],[data-a='mhome'],[data-a='mhome2'],[data-w^='mh|'],[data-do='x_me']").forEach((b) => b.toggleAttribute("aria-busy", v)); };
  on(true);
  try { return await RB.place.locate(pick); } finally { seek = 0; on(false); if (PLC.stay) PLC.stay = Date.now() + 1500; }
};
/** 휴대폰과 태블릿: 못 찾으면 까닭을 알린다. 지도는 옮기지 않는다. */
REAL.find = async (pick) => {
  const r = await REAL.seek(pick);
  if (r.ok) { PLC.pick = 0; return true; }
  if (r.reason !== "busy") toast({ denied: `${REAL.msgs ? "휴대폰" : "브라우저"} 설정에서 위치를 허용해 주세요`, far: "국내에서만 찾을 수 있어요" }[r.reason] || "위치를 못 찾았어요", null, r.reason === "far" ? null : ["이름으로 찾기", () => ($("#pq") ? $("#pq").focus() : A.place())]);
  return false;
};
/** 지도의 단추로 열린 동네 창이면 그 지도의 일(next)을 이어서 한다: 고른 동네는 그대로, 점만 찍고 그리로. */
let then_ = null;
A.here = async () => {
  const then = then_;
  if (!(await REAL.find(!then))) return;
  closeSheet();
  if (then) then(); else toast(RB.place.now()?.name || "찾았어요");
};
/** 지도의 「내 위치」 단추: 새로 잰 다음 그 자리로. 재는 동안 사람이 지도를 밀었으면 옮기지 않고 점만 찍는다. 위치 약관을 아직 안 본 사람에게는 약관이 적힌 「현재 위치」 단추를 먼저 보인다. */
REAL.findFor = async (then) => {
  const c = cur(), go_ = () => { if (cur() === c && !PLC.stay) then(); };
  if (!RB.place.canLocate() || !RB.place.ready()) { A.place(); then_ = go_; return; }
  if (await REAL.find()) go_();
};
PLC.find = REAL.findFor; // 원본 화면(wide2.js)의 지도 단추도 이것을 쓴다

// ── 나 ──
/** 얼굴 자리(fav_): 나는 내 사진, 사진이 없는 사람은 이름 첫 글자. 없는 그림을 부르지 않게 화면에 넣는 글에서 바꾼다. */
REAL.pic = RB.photo();
ME.n = REAL.safe(S.nm).slice(0, 16) || "나";
{
  const P = Element.prototype, D = Object.getOwnPropertyDescriptor(P, "innerHTML");
  Object.defineProperty(P, "innerHTML", { ...D, set(h) {
    D.set.call(this, typeof h === "string" && h.includes('src="face/') ? h.replace(/<img src="face\/([^"]*)\.webp" data-n="([^"]*)" onerror="[^"]*" alt="[^"]*" width="(\d+)[^>]*>/g, (_, k, n, w) => (k[0] === "m" && k[1] === "e" && REAL.pic ? `<img src="${REAL.pic}" alt="" style="width:100%;height:100%;object-fit:cover">` : `<b style="color:var(--mut);width:100%;text-align:center;font-size:${Math.round(w * 0.4)}px">${n}</b>`)) : h);
  } });
}

// ── 약관 같은 사이트 쪽 ──
PAGE = (n) => { const u = { 이용약관: "/terms/", "개인정보 처리방침": "/privacy/", "위치기반서비스 약관": "/terms/location/", "오픈소스 라이선스": "/licenses/" }[n]; if (u) location.href = u; };

// 꾹 눌러 멈추거나 잠그거나 끝낼 때, 손을 떼는 순간 그 자리에 새로 생긴 단추(러닝 재개)가 눌리는 것을 막는다.
{
  let until = 0, held = null;
  const now = () => performance.now();
  addEventListener("pointerdown", (e) => { held = e.target.closest?.("[data-h]") || null; until = 0; }, true);
  addEventListener("pointerup", () => { if (held && !held.isConnected) until = now() + 350; held = null; }, true);
  addEventListener("pointercancel", () => { held = null; }, true);
  addEventListener("click", (e) => { if (now() < until) { until = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

Object.assign(REAL, { weather: wload, place: () => PLC, repaint: wre_ });
}
