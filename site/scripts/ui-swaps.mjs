// 시안 → 진짜 화면으로 옮길 때 바꾸는 표(scripts/build-ui.mjs --from 이 쓴다). 시안이 바뀌어도 이 표만으로 다시 옮겨진다.
// site/ui/ 는 이 표가 만든 결과라 손으로 고치지 않는다. 화면 동작을 바꾸려면 ui-src/real-*.js 에서 덮어쓴다.
//   init  맨 위 const/let 이름의 처음 값을 바꾼다(보기 자료를 비울 때)
//   fn    맨 위 function 이름의 몸을 바꾼다
//   let   맨 위 const 묶음을 let 으로(진짜 자료가 와서 값이 바뀌는 것)
//   drop  맨 위 A.이름 = … / R.이름 = … 문장을 뺀다(뒤 파일이 다시 정하는 옛것 · 진짜용이 새로 정하는 것)
//   text  글자를 그대로 바꾼다(없으면 멈춘다)
//   cut   맨 위 문장 가운데 이 글자로 시작하는 것을 뺀다(deep: 안쪽 문장까지 찾는다)

/** 옮기지 않는 파일: 목록 화면, 3D 몸 덩어리(자세 셈에 드는 점만 m9/bodylow.js 로), 묶음 소리(소리는 mp3 하나씩 쓸 때 받는다). */
export const SKIP_JS = new Set(["list", "bodymesh", "snd"]);
/** 3D 무대는 쓰지 않고(동작은 사진), 여기서 동작 이름 · 시간만 뽑아 moves.js 하나로 만든다. */
export const MOVE_JS = ["body", "moves3d", "moves_stand", "moves_str"];
export const STAGE_JS = "stage";

/** 모든 js 에. 저장 이름은 사이트 규칙(robom:…:v1)으로. */
export const EVERY = [
  ["js/m9body_", "m9/m9body_"],
  ["robom:draft8", "robom:ui:v1"],
  ["robom:r1", "robom:ui-retry"],
  ["robom:run1", "robom:ui:run:v1"],
  ["robom:stk", "robom:ui:stk:v1"],
  // 날씨 칸 하나(class="skc wide")가 있으면 휴대폰을 넓은 틀로 잘못 보던 것(이어 하기, 훈련 이름, 끝난 화면이 PC 쪽으로 감)
  ['document.querySelector(".wide")', 'document.querySelector("#app.wide")'],
  // 하늘이 바뀔 때: 전환이 끝났다는 신호를 기다리지 않고 전환 시간(.9초) 뒤에 옛 그림을 치운다(줄임 동작에서는 신호가 안 온다 — tests/reduced-motion-root)
  [/(const cl5 = \(\) => O\.forEach\(\(x\) => x\.remove\(\)\)), an = [^;]+;\s*an \? [^;]+;/g, "$1; setTimeout(cl5, 900);"],
  // 고른 코스 없이 뛸 때: 보기 코스 대신 "코스 없음"
  [/COURSES\.find\(\((\w+)\) => \1\.n\.startsWith\("망원한강"\)\) \|\| COURSES\[2\]/g, "NOCRS()"],
  [/ \|\| COURSES\[2\]/g, " || null"],
];

export const SWAPS = [
  // 오픈소스 목록에 three.js
  { op: "text", file: "o90", from: '["글꼴", "Noto Sans KR, Noto Serif KR, Black Han Sans, Barlow Condensed", "SIL OFL 1.1"]]', to: '["글꼴", "Noto Sans KR, Noto Serif KR, Black Han Sans, Barlow Condensed", "SIL OFL 1.1"], ["움직이는 몸 그림", "three.js", "MIT"]]' },
  // 3D 그리는 도구(three.js)는 처음에 안 받고, 마네킹이 처음 나올 때 우리 자리에서 받는다. 없으면 멈춘 그림 그대로.
  { op: "text", file: "m90", from: "if (!window.THREE || !D || !D.img || !B) return 0;", to: 'if (!window.THREE && !init.t) { init.t = 1; for (const src of ["m9/three.min.js", "m9/bodylow.js"]) document.head.append(Object.assign(document.createElement("script"), { src, onload: () => kick() })); }\n    if (!window.THREE || !window.BODYLOW || !D || !D.img || !B) return 0;' },
  // 자세 셈(바닥에 닿기, 허리 너비)에 드는 점만 뽑은 작은 파일을 읽는다(만드는 곳은 build-ui bodyLow). 덩어리 1MB 는 안 옮긴다.
  { op: "text", file: "body", from: "  B.build = () => {\n    const D = window.BODYBIN, u = (k) => {", to: `  B.build = () => {
    const L = window.BODYLOW, r = (k) => Uint8Array.from(atob(L[k]), (c) => c.charCodeAt(0)), p = new Int16Array(r("pos").buffer);
    B.pos = Array.from({ length: L.n }, (_, i) => [p[i * 3] / 16e3, p[i * 3 + 1] / 16e3, p[i * 3 + 2] / 16e3]);
    B.si = [...r("si")];
    B.sw = [...r("sw")].map((x) => x / 255);
    for (let i = 0; i < L.n; i++) {
      const t = B.sw[i * 4] + B.sw[i * 4 + 1] + B.sw[i * 4 + 2] + B.sw[i * 4 + 3];
      for (let k = 0; k < 4; k++) B.sw[i * 4 + k] /= t;
    }
    B.waist = L.waist;
    B.low = B.pos.map((_, i) => i);
    return B;
  };
  B.build1 = () => {
    const D = window.BODYBIN, u = (k) => {` },
  // 지난달까지의 기록: 지어낸 달 대신 진짜 기록에서(RC 는 모든 날을 담는다).
  { op: "init", file: "w90", name: "YT", deep: true, to: "{}" },
  { op: "text", file: "w90", from: "if (y === T0Y && m === T0M) {\n      RC.forEach((x) => {", to: "{\n      RC.forEach((x) => {\n        if (iso(recDay(x)).slice(0, 7) !== `${y}-${p2(m)}`) return;" },
  { op: "text", file: "w90", from: "const s = secs(x[3]), d = `${y}-${p2(m)}-${p2(x[0])}`;", to: "const s = secs(x[3]), d = iso(recDay(x));" },
  { op: "text", file: "t90", from: 'RP[d] || "홍제천"', to: 'RP[d] || ""' },
  // 웹 러닝의 거리 재기가 꺼져 있는 동안: 묻지 않고 「위치 없이 시간만」으로 달린다(거리로 끝나는 훈련은 시간으로 바뀜).
  { op: "text", file: "p246_sa", from: "if (loc || Run.ind) return false;", to: "if (window.NOTRK9 && !Run.ind) { tk = 1; return false; }\n    if (loc || Run.ind) return false;" },
  { op: "text", file: "mt207", from: 'g ? g.sd + " " + g.gu : "서울 마포구"', to: 'g ? g.sd + " " + g.gu : ""' },
  { op: "cut", file: "em8", starts: '{ const k = ART.has("1_10")', deep: true },
  // 네이버 지도를 밑에 깔 때(ui-src/map-nv.js): 바탕은 비우고 길과 핀만 그린다.
  { op: "text", file: "o90", from: "z = v.z, hz = z >= 10.2;", to: "z = v.z, hz = !o.nv && z >= 10.2;" },
  { op: "text", file: "o90", from: "g.fillRect(0, 0, W, H);\n    if (!BS) return;", to: "o.nv ? g.clearRect(0, 0, W, H) : g.fillRect(0, 0, W, H);\n    if (!BS) return;" },
  { op: "text", file: "o90", from: "vis = (q, ox, oy) => q.b[2]", to: "vis = (q, ox, oy) => !o.nv && q.b[2]" },
  // 대회 자료가 오기 전에 연 빈 목록을 계속 쓰지 않게.
  { op: "text", file: "o90", from: "k = s.mo + s.f + s.op;", to: "k = s.mo + s.f + s.op + RACES.length;" },
  // 두 번 눌림 막기에서 「다시」는 뺀다: 스스로 바뀐 화면의 「다시」를 바로 눌러도 먹히지 않는 일이 없게.
  { op: "text", file: "ui", from: "if (!N5.ph()) return 0;\n  const n = performance.now(), d = n - NTX.l", to: "if (!N5.ph() || /^(lagain|bxre|mload)$/.test(b.dataset.a)) return 0;\n  const n = performance.now(), d = n - NTX.l" },
  // 아무것도 안 적은 사람에게 「10km 도전 중」이라 하지 않는다(사실이 아님)
  { op: "text", file: "o90", from: '"기록 "}${DN[m.dist] || ""} ${m.now ? hms(m.now) : "도전 중"}', to: '"기록 "}${m.now ? `${DN[m.dist] || ""} ${hms(m.now)}` : "없음"}' },
  { op: "text", file: "o90", from: "if (!RACES[0].u9)", to: "if (RACES[0] && !RACES[0].u9)" },
  // 달린 거리: 페이스로 셈한 거리 대신 잰 거리(ui-src/real-b-more.js 의 KM). 못 재면 늘지 않는다.
  // 달리기 시계는 지난 시각으로 센다. 휴대폰을 잠그거나 다른 앱을 쓰는 동안 화면이 멈춰도 돌아오면 그만큼 더해진다(5초까지만 더하던 것을 고침). performance.now 는 아이폰이 잠든 동안 안 간다.
  { op: "text", file: "n90", from: "const t = performance.now(), d = Math.min(5, (t - last) / 1e3);", to: "const t = Date.now(), d = Math.max(0, (t - last) / 1e3);" },
  { op: "text", file: "n90", from: "cad.sync();\n    quietly();\n    last = performance.now();", to: "cad.sync();\n    quietly();\n    last = Date.now();" },
  { op: "text", file: "n90", from: "if (!Run.gl && !Run.nl) Run.km += d * Run.sp / (nw7() && X.vp || mid9(s));", to: "if (REAL.km) REAL.km();" },
  // 계획이 없는 사람은 월 목표도 없다(원본은 견본 목표가 늘 있다고 본다).
  { op: "text", file: "ml5", from: "gm5(YM)[0]", to: "(gm5(YM) || [])[0]" },
  // 달릴 때와 끝난 뒤의 지어낸 수: 지금 페이스는 잰 것(없으면 "-"), 심박과 고도는 재는 것이 없으니 비운다. 날씨는 오늘 기록에만.
  { op: "text", file: "n90", from: "v7 = sim7(s, i, e - b, e, b9), vp7 = X.vp = v7 || 0, pa = v7 ? v7 : b9 ? avg2(b9) + (b9[1] - b9[0]) / 2 * (document.querySelector(\".wide\") ? 1.12 : 0.8) * Math.sin(pe / 53) : mid9(s) + 5 * Math.sin(pe / 53), s1 = ", to: "pa = REAL.pn && REAL.pn() || 999, s1 = " },
  { op: "text", file: "n90", from: 'st: !b9 ? "" :', to: 'st: !b9 || pa > 900 ? "" :' },
  { op: "text", file: "n90", from: "const ps = (s) => N5.pf(s),", to: 'const ps = (s) => s > 900 ? "-" : N5.pf(s),' },
  { op: "text", file: "n90", from: "hr: Math.round(132 + Math.min(1, e / Run.T) * 22 + ({ t: 14, f: 22 }[s.c] || 0))", to: 'hr: "-"' },
  { op: "text", file: "n90", from: "String(Math.round(d.km * 6))", to: '"-"' },
  { op: "text", file: "fin207", from: "x.up || Math.round(km * 6)", to: "x.up || 0" },
  { op: "text", file: "fin207", from: "W0.t != null && x.wx !== 0 ?", to: "W0.t != null && x.wx !== 0 && x.dt === TODAY ?" },
  // 처음 화면이 쓰는 그림 하나가 뒤 묶음(ez19)에 있어 빈 그림이 되던 것
  { op: "text", file: "ui", from: "const IC = {", to: 'const IC = { shoe: "M3 15.500c0-3 .6-6 1-7.500 1.200 1.300 3 1.300 4.200.2L10 6.800l5 5.200c1 .9 2.300 1.200 3.700 1.500 1.600.4 2.600 1.400 2.600 3v1.200H4.400c-.9 0-1.400-.6-1.400-1.400z",' },
  // 새 시작 화면의 [시작]: 위치 약관을 먼저 묻고(웹), 앱 안이면 앱의 달리기로 넘긴다(ui-src/real-b.js 의 REAL.run9).
  { op: "text", file: "g90", from: "if (WC.w) return wplay(\"w\", wseq(\"w\", WC.wm, x.k === \"run\" && (P9.hard(x.g || \"-\") || !x.g && !x.fg && wfast(x.id)), WC.ws), nx);\n    x.k === \"str\" ? qrun(x.u) : _bg(nx);",
    to: "const fire = () => WC.w ? wplay(\"w\", wseq(\"w\", WC.wm, x.k === \"run\" && (P9.hard(x.g || \"-\") || !x.g && !x.fg && wfast(x.id)), WC.ws), nx) : x.k === \"str\" ? qrun(x.u) : _bg(nx);\n    REAL.run9 ? REAL.run9(fire, Lx) : fire();" },
  // 다시 그린 단추의 150ms 색 번짐은 뺀다(줄임 동작을 안 살핀다).
  { op: "text", file: "st7", from: 'e.animate([{ backgroundColor: o[0], color: o[1] }, { backgroundColor: s.backgroundColor, color: s.color }], { duration: 150, easing: "ease-out" });', to: "void 0;" },
  // 새 「피드에 게시」는 이 기기의 목록에만 넣고 올렸다고 말한다. 서버에 이을 때까지(REAL.feed) 단추를 내지 않는다.
  { op: "text", file: "fin207", from: "pbt = (k, cl, ...f) => pub(k)", to: 'pbt = (k, cl, ...f) => !REAL.feed ? "" : pub(k)' },
  // 모임: 찾기 목록은 서버의 방 번호로, 서버가 안 알려 준 정원(100명)은 안 쓴다. 글 길게 누르기의 「답장」 자리는 real-b-meet.js 가 정한다.
  { op: "text", file: "mt207", from: '({ id: "t7" + i,', to: '({ id: r[7] || "t7" + i,' },
  { op: "text", file: "mt207", from: "m: r[5], l: r[6]", to: "m: r[5] ?? 1e9, l: r[6]" },
  { op: "text", file: "mt207", from: "ago = (m) => m < 1", to: 'ago = (m) => m > 1e8 ? "" : m < 1' },
  { op: "text", file: "mt207", from: "inn = TKR.some((t) => t.id === x.id), fl = x.c >= 100;", to: "inn = TKR.some((t) => t.id === x.id), fl = 0;" },
  { op: "text", file: "mt207", from: "`${x.c}<i>/100명</i>`", to: "`${x.c}<i>명</i>`" },
  { op: "text", file: "mt207", from: "<small>${x.sd} ${x.gu}, ${KN[x.kd] || x.kd}</small>", to: '<small>${[`${x.sd} ${x.gu}`.trim(), KN[x.kd] || x.kd].filter(Boolean).join(", ")}</small>' },
  { op: "text", file: "mt207", from: "(x.c >= 100 ? 2e4 : 0)", to: "0" },
  { op: "text", file: "mt207", from: "(p.c >= 100) - (r.c >= 100) || ", to: "" },
  { op: "text", file: "mt207", from: ".filter((x2) => x2.c < 100)", to: "" },
  { op: "text", file: "mt207", from: "fl = x.c >= 100, w =", to: "fl = 0, w =" },
  { op: "text", file: "mt207", from: "${x.sd} ${x.gu}, ${KN[x.kd] || x.kd}, ${x.c}/100명", to: '${[`${x.sd} ${x.gu}`.trim(), KN[x.kd] || x.kd, x.c + "명"].filter(Boolean).join(", ")}' },
  { op: "text", file: "mt207", from: '<div class="t7v"><small>${ago(x.m)}</small><p>${esc(x.l)}</p></div>', to: '${x.l ? `<div class="t7v"><small>${ago(x.m)}</small><p>${esc(x.l)}</p></div>` : ""}' },
  { op: "text", file: "mo9", from: "${p.dataset.mm != null && !wd() ?", to: "${REAL.mm9 ? REAL.mm9(p) : p.dataset.mm != null && !wd() ?" },
  { op: "text", file: "meet", from: "const jwc = (d, t) => {", to: "const jwc = (d, t) => {\n  if (REAL.jwc) return REAL.jwc();" },
  { op: "let", file: "meet", name: "ccs" },
  // 톡방 글, 정모, 피드를 이 기기에 통째로 적던 자리: 진짜는 서버에 있다. 쓰던 글(mt5.dr)만 남긴다.
  { op: "cut", file: "p225_da", starts: "{ const z = S.mt5; if (z && z.tk)", deep: true },
  { op: "init", file: "p225_da", name: "wait", to: "() => {}", deep: true },
  { op: "init", file: "p225_da", name: "snap", to: "() => {}", deep: true },
  // ── 자료: 대회와 코스는 실행할 때 진짜 자료로 채운다(real-a.js)
  { op: "assign", file: "data", name: "RACES", to: "[]" },
  { op: "assign", file: "data", name: "COURSES", to: "[]" },
  // ── 날짜와 시각: 한국 시간
  { op: "let", file: "ui", name: "T0" },
  { op: "init", file: "ui", name: "T0", to: "kstDay()" },
  { op: "init", file: "ui", name: "SIDE", to: "[]" },
  { op: "fn", file: "ui", name: "side", to: "{}" },
  { op: "drop", file: "ui", name: "A.side" },
  { op: "init", file: "ui", name: "start", to: "()=>{}" },
  { op: "init", file: "ui", name: "ME", to: "{n:'나',c:'#c4412b'}" },
  // ── 날씨: 34시간 보기 날씨를 빼고 진짜 예보로 채운다
  { op: "init", file: "today", name: "W", to: "[]" },
  { op: "init", file: "today", name: "HEAD", to: "{}" },
  { op: "init", file: "today", name: "WE", to: "{h:kstHour(),m:{t:3,w:2,mm:0,sn:0,H:12,pm:null,pf:null,se:'겨울'}}" },
  { op: "init", file: "today", name: "place", to: "()=>PLACE||'동네'" },
  { op: "drop", file: "today", name: "R.today" },
  { op: "drop", file: "today", name: "Mn.today" },
  { op: "drop", file: "today", name: "A.day" },
  { op: "drop", file: "today", name: "A.days" },
  { op: "drop", file: "today", name: "A.rnow" },
  { op: "drop", file: "today", name: "A.place" },
  { op: "drop", file: "today", name: "A.setp" },
  { op: "drop", file: "today", name: "A.here" },
  { op: "fn", file: "today", name: "plist", to: "{}" },
  { op: "init", file: "today", name: "loadD", to: "async()=>null" },
  { op: "init", file: "sky", name: "SKW0", to: "[]" },
  { op: "init", file: "sky", name: "SK", to: "{h:kstHour(),n0:kstHour(),sc:'',hint:0}" },
  { op: "fn", file: "sky", name: "wsc", to: "{}" },
  { op: "init", file: "sky", name: "D10", to: "[]" },
  { op: "init", file: "train", name: "CK", to: "{d:T0.getDay(),h:kstHour()}" },
  // 하늘(맑음 · 구름 · 흐림)은 예보의 하늘 값(cl)으로
  { op: "text", file: "sky", from: "c.pp >= 30 ? 0.75", to: "c.pp >= 30 || c.cl > 1 ? 0.75 : c.cl ? 0.4" },
  { op: "text", file: "sky", from: "c.pp < 40)", to: "c.pp < 40 && !(c.cl > 1))" },
  { op: "text", file: "sky", from: "pm: m.pm,", to: "pm: m.pm, cl: m.cl," },
  // 밤 9시부터는 오늘 남은 때가 하나뿐이라 그림에 점이 하나다 → 같은 값 둘로
  { op: "text", file: "sky", from: "P.map((p, i) => ({ ...p, x: (i + 0.5) / P.length * w }))", to: "(P.length > 1 ? P : [P[0], P[0]]).map((p, i, q) => ({ ...p, x: (i + 0.5) / q.length * w }))" },
  { op: "text", file: "look", from: '"어두움" : "맑음"', to: '"어두움" : x.cl > 1 ? "흐림" : x.cl ? "구름" : "맑음"' },
  // 시작 화면: 지금 몇 분인지까지, 예보가 없으면 기온 글을 뺀다
  { op: "text", file: "go17", from: "N0 = () => SK.n0 * 60", to: "N0 = () => { const d = kstNow(); return d.getUTCHours() * 60 + d.getUTCMinutes(); }" },
  { op: "text", file: "go17", from: "|| W.at(-1);", to: "|| W.at(-1) || NOWX;" },
  { op: "text", file: "go17", from: "o = [`${x.t}도`]", to: "o = x.t == null ? [] : [`${x.t}도`]" },
  { op: "text", file: "go17", from: '<span style="left:${i / h * 100}%">', to: '<span style="left:${(k ? i - (n + i * 60) % 60 / 60 : 0) / h * 100}%">' },
  // 뛰기 좋은 때의 기온은 그동안의 가장 낮은 값부터
  { op: "text", file: "wide", from: "const m = W.find((q) => q.h === s), on", to: "const m = { t: Math.min(...W.filter((q) => q.h >= s && q.h < e).map((q) => q.t)) }, on" },
  // 넓은 틀의 달력에서도 정모는 합계에 안 들고 자기 시각으로, 빈 즐겨찾기는 안 보이게(휴대폰과 같은 규칙)
  { op: "text", file: "wide", from: 'const sum = (L) => {\n', to: 'const sum = (L0) => {\n    const L = L0.filter((x) => x.jm == null || x.done);\n' },
  { op: "text", file: "wide", from: '<b class="el">${x.n}</b><i class="n">${dmin(x) < 100 ? dmin(x) : hmm(dmin(x))}</i></button>`;\n  };\n  function pstrip', to: '<b class="el">${x.jm != null && !x.done ? jnm(x) : x.n}</b>${x.jm != null && !x.done ? "" : `<i class="n">${dmin(x) < 100 ? dmin(x) : hmm(dmin(x))}</i>`}</button>`;\n  };\n  function pstrip' },
  { op: "text", file: "wide", from: '["fav", "즐겨찾기", "star"]].map(([g, n, i])', to: '...(S.favs.length || WS.lg === "fav" ? [["fav", "즐겨찾기", "star"]] : [])].map(([g, n, i])' },
  // ── real-a.js 가 통째로 다시 정하는 것: 안 쓰는 원본과 보기 표를 뺀다
  // 몸통을 {} 로 비우면 안 된다: esbuild 가 빈 함수를 부르는 자리째 없애서 real-a.js 가 다시 정한 것이 안 불린다.
  { op: "fn", file: "sky", name: "ten", to: '{ return ""; }' },
  { op: "init", file: "sky", name: "d10", to: "0" },
  // 「지금」 칸과 한 시간마다는 화면 원본 그대로 쓰고 자료만 진짜로: 먼지와 자외선은 아는 것만, 해 뜨고 지는 때는 그 동네 것으로
  { op: "init", file: "sky", name: "sk4", to: "(x) => sk4r(x)" },
  { op: "text", file: "sky", from: '${WD8[Math.round(x.vec / 45) % 8]}풍</span></div></div>', to: "${skwd(x)}</span></div></div>" },
  { op: "text", file: "sky", from: 'T("v_wd", WD8[Math.round(x.vec / 45) % 8] + "풍")', to: 'T("v_wd", skwd(x))' },
  { op: "text", file: "sky", from: "q.L.findIndex((x) => x.h < e && x.pp >= 30)", to: "q.L.findIndex((x) => x.h < e && (x.pp >= 30 || x.cl > 1))" },
  { op: "text", file: "sky", from: ": `${u} 맑음`, dry]", to: ': `${u} ${q.L.some((x) => x.h < e && x.cl) ? "구름" : "맑음"}`, dry]' },
  { op: "text", file: "sky", from: "q.L.find((x) => x.pm <= 80 && x.pf <= 35)", to: "q.L.find((x) => x.g10 != null && x.g25 != null && !dusty(x))" },
  { op: "text", file: "sky", from: "`미세먼지 ${n.pm}`]", to: "n.fc ? dry : `${n.bn} ${n.bn === \"미세먼지\" ? n.pm : n.pf}`]" },
  { op: "text", file: "sky", from: '[gr(x.pm, "pm")[0], gr(x.pf, "pf")[0]].some((g) => /나쁨/.test(g))', to: "dusty(x)" },
  { op: "text", file: "today", from: "<span>바람</span><span>먼지</span>", to: '<span>바람</span><span>${L.some((x) => gdn(x)) ? "먼지" : ""}</span>' },
  { op: "text", file: "today", from: "sv7 = SUNT[T0.getMonth()]", to: "sv7 = sunat(HR.d)" },
  { op: "text", file: "today", from: "const v = SUNT[T0.getMonth()][d2]", to: "const v = sv7[d2]" },
  { op: "text", file: "today", from: '[gr(x.pm, "pm")[0], gr(x.pf, "pf")[0]].sort((p, q) => lv(q) - lv(p))[0]', to: "gdn(x)" },
  { op: "text", file: "today", from: 'x.H === 8 ? sun("일출", "오전 7:43") : x.H === 18 ? sun("일몰", "오후 5:17") : ""', to: 'x === lt7 ? sun("일출", hm12(sv7[0])) : x === dk7 ? sun("일몰", hm12(sv7[1])) : ""' },
  ...["cload", "cmap", "rst", "rxy", "rkm", "rgd", "rsd", "mimg", "ckey", "RCY", "RSD"].map((name) => ({ op: "init", file: "explore", name, to: "0" })),
  ...["jmap", "jz"].map((name) => ({ op: "init", file: "meet", name, to: "0" })),
  // ── 먼지: 잰 값과 그날 예보를 가려 말한다(dusty · dwn · dsy 는 build-ui.mjs 의 PRELUDE)
  { op: "text", file: "look", from: "if (x.pm > 80 || x.pf > 35)", to: "if (dusty(x))" },
  { op: "text", file: "look", from: 'x.pm > 80 ? "먼지"', to: 'dusty(x) ? x.fc ? "먼지 예보" : "먼지"' },
  { op: "text", file: "today", from: "if (x.pm > 80 || x.pf > 35)", to: "if (dusty(x))" },
  { op: "text", file: "go17", from: "x.pf > 35 || x.pm > 80", to: "dusty(x)" },
  { op: "text", file: "go17", from: 'o.push("미세먼지 나쁨")', to: "o.push(dwn(x))" },
  { op: "text", file: "outfit", from: "x.pm > 80", to: "dusty(x)" },
  { op: "text", file: "today", from: '`${x.pm > 80 ? "미세먼지 " + x.pm : "초미세먼지 " + x.pf}, 나쁨이에요`', to: "dsy(x)" },
  { op: "text", file: "run", from: 'w.pm > 80 ? ", 미세먼지 나쁨"', to: 'dusty(w) ? ", " + dwn(w)' },
  { op: "init", file: "sky", name: "dst", to: "dsy" },
  { op: "text", file: "wide", from: '${dust(L).map(([p, q]) => `<span class="wdu" style="left:${(XX(p) + XX(q)) / 2}px"><b>먼지 나쁨</b></span>`).join("")}', to: "" }, // 시각 줄에는 먼지를 찍지 않는다(시간마다의 예보가 없다)
  // ── 움직임: 줄임 동작이면 안 하고, 끝 알림이 안 와도 남지 않게(tests/reduced-motion-root)
  { op: "text", file: "meet", from: "        h.animate(", to: '        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) h.animate(' },
  { op: "text", file: "train", from: ".onfinish = () => g.remove();", to: ".onfinish = () => g.remove();\n  setTimeout(() => g.remove(), 700);" },
  { op: "text", file: "tr17", from: '        $("#app").append(i);\n', to: '        $("#app").append(i);\n        setTimeout(() => i.remove(), 900);\n' },
  // ── 주소: 뒤로 가기는 real-a.js 가 듣는다
  { op: "cut", file: "ui", starts: 'addEventListener("popstate"' },
  // ── 계획: 보기 프로그램과 보기 지난 날을 빼고, 처음 온 사람은 아무 계획도 없이
  { op: "init", file: "train", name: "PRD", to: '{aim:"time",lvl:1,dist:10,now:0,goal:0,weeks:8,days:3,long:0,str:2,sm:15,at:"pm",kind:"both",fin:0,race:null,rd:null,hurt:[],nd:10,tm:[60,0,60,0,60,0,100],start:TODAY,on:false,rw:5,wa:5}' },
  { op: "text", file: "train", from: "this.sample();", to: "" },
  // ── 지도와 코스
  { op: "init", file: "explore", name: "RL", to: "() => []" },
  { op: "let", file: "explore", name: "HERE" },
  { op: "init", file: "explore", name: "HERE", to: "[37.5663,126.978]" },
  { op: "init", file: "explore", name: "RXY", to: "[]" },
  { op: "cut", file: "explore", starts: "setTimeout(() => cload(\"near\")" },
  // 찾은 것이 없을 때(real-a.js 의 NONE)
  { op: "text", file: "explore", from: `'<b class="mut" style="display:block;text-align:center;padding:30px 0">맞는 대회가 없어요</b>'`, to: `NONE("rmap")` },
  { op: "text", file: "explore", from: `'<b class="mut" style="padding:20px 0 30px">맞는 코스가 없어요</b>'`, to: `NONE("course")` },
  { op: "text", file: "explore", from: `'<p class="mut b" style="padding:36px 0;text-align:center">맞는 코스가 없어요</p>'`, to: `NONE("course")` },
  { op: "text", file: "explore", from: `'<p class="mut b" style="padding:40px 0;text-align:center">맞는 대회가 없어요</p>'`, to: `NONE("race")` },
  { op: "cut", file: "explore", starts: "[14, 12].forEach((z) =>" },
  { op: "text", file: "me", from: '<img src="img/map14.webp" width="1000" height="1300" alt=""', to: '<img src="${mimg(14)}" width="1000" height="1300" alt="네이버 지도"' },
  { op: "text", file: "run", from: '<img src="img/map14.webp" width="1000" height="1300" alt=""', to: '<img src="${mimg(14)}" width="1000" height="1300" alt="네이버 지도"' },
  { op: "text", file: "wide2", from: 'rgn() === "서울" || rgn() === "인천" || rgn() === "경기" ? 12 : RGK[rgn()] : 12', to: 'RGK[rgn()] : "kr"' },
  // ── 보기 사람 · 기록 · 정모 · 톡 · 글: 하나도 옮기지 않는다(진짜는 real-b.js 가 채운다)
  { op: "init", file: "meet", name: "JM", to: "[]" },
  { op: "init", file: "meet", name: "TKR", to: "[]" },
  { op: "init", file: "meet", name: "MS", to: "{}" },
  { op: "init", file: "meet", name: "FD", to: "[]" },
  { op: "init", file: "meet", name: "MYF", to: "[]" },
  { op: "init", file: "meet", name: "PP", to: "[]" },
  { op: "init", file: "meet", name: "VT0", to: "{q:'',o:[]}" },
  { op: "init", file: "meet", name: "JP", to: "[]" },
  { op: "init", file: "me", name: "RC", to: "[]" },
  { op: "text", file: "meet", from: '{ p: q || "망원한강공원", at: c && !c.far ? c.p[0].slice() : j ? j.slice(1) : [37.5552, 126.8953]', to: '{ p: q || "", at: c ? c.p[0].slice() : j ? j.slice(1) : HERE.slice()' },
  { op: "text", file: "meet", from: 'cph("여의도공원")', to: '""' },
  { op: "text", file: "meet", from: '|| {}).ph || "img/c2.webp"', to: '|| {}).ph || "img/runner.webp"' },
  // 기록: 날짜는 x[5].dt("2026-01-03"), 없던 값(구간 · 달마다 · 최고 기록)은 지어내지 않는다
  { op: "text", file: "me", from: 'rcd = (x) => x.k7 ? `${+x.k7.slice(5, 7)}월 ${+x.k7.slice(8)}일` : x[0] === T0.getDate() && wd5() ? "오늘" : `12월 ${x[0]}일`', to: 'rcd = (x) => iso(recDay(x)) === TODAY ? "오늘" : md(recDay(x))' },
  { op: "text", file: "me", from: 'c ? c.n : "망원한강공원"', to: 'c ? c.n : "달리기"' },
  { op: "text", file: "me", from: "{ ind, ci: c ? c.i : null", to: "{ ind, dt: TODAY, ci: c ? c.i : null" },
  { op: "text", file: "me", from: "12월에 ${RC.length}회", to: "${RC.length}회" },
  { op: "text", file: "me", from: "new Date(2026, 11, x[0])", to: "recDay(x)" },
  { op: "text", file: "me", from: "sh: 1,", to: "sh: 0," },
  { op: "text", file: "me", from: "Array.from({ length: Math.floor(x[2]) }, (_, j) => p * (1 + 0.045 * Math.sin(j * 1.7 + i) + 0.02 * Math.cos(j * 2.9) - 0.012 * (j / (x[2] || 1))))", to: "[]" },
  { op: "init", file: "wide2", name: "YR", deep: true, to: "() => Array.from({ length: 12 }, (_, m) => Math.round(RC.reduce((q, x) => { const d = recDay(x); return d.getMonth() === m && d.getFullYear() === T0.getFullYear() ? q + x[2] : q; }, 0)))" },
  { op: "text", file: "meet", from: '</span></span><b>${JM[i].km}km</b>', to: '</span></span><b>${JM[i].km === "자유" ? "" : JM[i].km + "km"}</b>' },
  // 정모 이름은 한 가지로: 참가한 것은 「참가 중」, 참가 전 단추는 「참가」.
  { op: "text", file: "wide2", from: '${me ? `<em>${ic("check", 14)}참가</em>` : ""}', to: '${me ? `<em>${ic("check", 14)}참가 중</em>` : ""}' },
  { op: "text", file: "wide2", from: "mx = Math.max(...Y)", to: "mx = Math.max(1, ...Y), M0 = T0.getMonth()" },
  { op: "text", file: "wide2", from: '<b>12월</b><span class="n">${Y[11]}</span>', to: '<b>${M0 + 1}월</b><span class="n">${Y[M0]}</span>' },
  { op: "text", file: "wide2", from: 'i === 11 ? "on"', to: 'i === M0 ? "on"' },
  { op: "text", file: "wide2", from: '<h2 class="h2">최고 기록</h2><div class="wmb">${[["5km", "19:42"], ["10km", PR.now && PR.dist === 10 ? mmss(PR.now) : "41:00"], ["하프", "1:31:20"], ["풀코스", "3:18:05"]].map(([n, v]) => `<div><b>${n}</b><span class="n">${v}</span></div>`).join("")}</div>', to: '${((B) => B.length ? `<h2 class="h2">최고 기록</h2><div class="wmb">${B.map(([n, v]) => `<div><b>${n}</b><span class="n">${v}</span></div>`).join("")}</div>` : "")(bestRec())}' },
  { op: "text", file: "me", from: 'toast("시안이라 여기까지만 보여요")', to: "PAGE(n)" },
  { op: "text", file: "me", from: 'toast("시안이라 실제로 바뀌지는 않아요")', to: "" },
  // ── 달리는 화면: 빨리 보기와 지어낸 심박을 뺀다
  { op: "text", file: "run", from: '<button class="chip" style="height:44px" ${a("rfast")} aria-label="시안에서 빨리 보기">${Run.sp > 1 ? "20배로 보는 중" : "빨리 보기"}</button>', to: "" },
  { op: "text", file: "run", from: '<div><span class="n">${Math.round(132 + at * 22 + ({ t: 14, f: 22 }[s.c] || 0))}</span><b>${ic("heart", 15, 1)}심박</b></div>', to: "" },
  { op: "drop", file: "run", name: "A.rfast" },
  // ── 큰 화면: 「휴대폰 · PC · 테마」 바꾸기 단추를 빼고 너비로 고른다(real-a.js)
  { op: "cut", file: "wide2", starts: "window.PCGO =", deep: true },
  { op: "cut", file: "wide2", starts: 'addEventListener("load"', deep: true },
  // ── 시안 목록(list.js 의 SLST)에 줄을 더하던 자리와 견본을 만드는 함수: 목록이 없으니 통째로 뺀다
  { op: "cut", file: "wk5", starts: "(() => {\n  const D = (o) => {\n    pr0_();" },
  { op: "cut", file: "ml5", starts: '{ const g = typeof SLST !== "undefined"', deep: true },
  { op: "cut", file: "ml5", starts: "const demoN = () =>", deep: true },
  { op: "text", file: "ml5", from: "{ demoN, demoH, runs }", to: "{ runs }" },
  { op: "text", file: "cs8", from: 'G8 = SLST.find((g) => g[0] === "대회와 코스")', to: "G8 = null" },
  { op: "cut", file: "cs8", starts: "if (G8) G8[1].push(", deep: true },
  { op: "cut", file: "cs8", starts: "SLST.forEach(", deep: true },
  // ── 아직 아무것도 없을 때: 한 줄 글 대신 큰 제목과 첫 것을 만드는 단추(e0 은 ui-src/real-a.js)
  { op: "text", file: "mt207", from: '`<p class="m7n">${dt !== "" || nc ? "조건에 맞는 정모가 없어요" : "예정된 정모가 없어요"}</p>`', to: '(dt !== "" || nc ? \'<p class="m7n">조건에 맞는 정모가 없어요</p>\' : my.length ? "" : e0("첫 정모", "정모 만들기", a("mkjm")))' },
  { op: "text", file: "mt207", from: `'<p class="m7n">찾는 톡방이 없어요</p>'`, to: `(q ? '<p class="m7n">찾는 톡방이 없어요</p>' : e0("첫 톡방", "톡방 만들기", a("newt")))` },
  { op: "text", file: "mt207", from: '`<p class="m7n">${{ my: "올린 글이 없어요", fr: "친구가 올린 글이 없어요" }[t] || "아직 올라온 글이 없어요"}</p>`', to: '(t === "fr" ? \'<p class="m7n">친구가 올린 글이 없어요</p>\' : e0("첫 글", "게시", a("postk")))' },
  // 휴대폰의 「정모 위치 공유」는 아직 못 누르는 단추라 뺀다. 정모와 톡이 열려 있으면 그 자리에 차단한 사람(ui-src/real-b-meet.js)
  { op: "text", file: "o90", from: `swr("pin", "정모 위치 공유", 0, "swo9", "here").replace('class="sr9"', 'class="sr9 d3x"').replace("<button role", "<button disabled role")`, to: `(window.BLK9?.() ? row("lock", "차단한 사람", "", a("bks")) : "")` },
  { op: "text", file: "meet", from: 'l: "같이 가게 돼서 반가워요", t: "방금", u: 1', to: 'l: "", t: "방금", u: 0' },
  { op: "text", file: "meet", from: 'MS[q.id] = [[x.w[0] || 0, "같이 가게 돼서 반가워요", "방금"]];', to: "MS[q.id] = [];" },
  { op: "text", file: "o90", from: 'N90.pv7("25:40", `4.12km, ${wd5() ? "6:14" : `6\'14"`}`', to: 'N90.pv7("0:00", "0.00km"' },
  { op: "text", file: "o90", from: '<b>25:40</b><span>4.12km, ${wd5() ? "6:14" : `6\'14"`}</span>', to: "<b>0:00</b><span>0.00km</span>" },
  { op: "text", file: "p273", from: 'SLST.find((z) => z[1].some((x) => x[0] === "jm1"))', to: "null" },
  { op: "cut", file: "dz5", starts: "SIDE.splice(" },
  { op: "cut", file: "dz5", starts: "side();" },
  { op: "cut", file: "w90", starts: "(() => {\n  const D = document, q = (s, t) => [...D.querySelectorAll(s)].find(" },
  { op: "fn", file: "e119", name: "demo", deep: true, to: "{}" },
  { op: "fn", file: "g90", name: "show", deep: true, to: "{}" },
  { op: "fn", file: "t90", name: "demo", deep: true, to: "{}" },
  { op: "init", file: "wk5", name: "demo", deep: true, to: "() => {}" },
  // 계획이 없는 사람에게 견본 계획을 저절로 만들던 두 자리: 처음 온 사람은 빈 계획 그대로
  { op: "text", file: "k90", from: "S.p9 || T9.demo();", to: "S.p9 || (S.p9 = { L: [], n: 1 });" },
  { op: "cut", file: "sp6", starts: "if (!wide() && !S.ho7 && !T9.st9().L.some(", deep: true },
  // ── 배지와 쌓은 거리: 지어낸 지난 한 해(기록 · 헬스 · 목표)를 빼고 진짜 기록의 날짜로, 해를 가리지 않고 센다
  ...["HM", "PL5", "HIS", "HH", "GO0"].map((name) => ({ op: "init", file: "ml5", name, deep: true, to: "[]" })),
  { op: "init", file: "ml5", name: "DC", deep: true, to: "{}" },
  { op: "text", file: "ml5", from: 'if (k <= TODAY && k.slice(0, 4) === "2026") {', to: "if (k <= TODAY) {" },
  { op: "text", file: "ml5", from: 'k: `${YM}-${String(x[0]).padStart(2, "0")}`', to: "k: iso(recDay(x))" },
  { op: "text", file: "ml5", from: 'return m.slice(0, 4) === "2026" ? [SG[+m.slice(5)], 1, "km"] : null;', to: "return null;" },
  { op: "text", file: "ml5", from: 'return [Math.round(SG[+w.slice(5, 7)] / 4.35), 1, "km"];', to: "return null;" },
  // ── 모임: 전국 견본 정모 · 톡방 · 글을 부르지 않고, 들어간 방에 지어낸 말을 넣지 않는다
  { op: "init", file: "mt207", name: "ld7", to: "() => {}", deep: true }, // 받은 표시(window.MT7D)는 real-b-meet.js 가 단다
  { op: "text", file: "mt207", from: 'MS[id] = [[100 + h7(id, "a") % 60, "반가워요. 이번 주 토요일에 같이 뛰어요", "어제"], [100 + h7(id, "b") % 60, x.l, ago(x.m)]];', to: "MS[id] = [];" },
  // 말을 다 받기 전의 톡방: 목록의 마지막 말을 엉뚱한 사람이 쓴 것처럼 그리지 않고 비워 둔다
  ...["meet", "mo5"].map((file) => ({ op: "text", file, from: 'MS[x.id] = [[x.id === "hn" ? 3 : 1, x.l, x.t]]', to: "MS[x.id] = []" })),
  // 이름을 모르는 사람(방을 나감, 아직 못 받음)의 얼굴 자리: 「undefined」 대신 「러너」의 첫 글자
  { op: "text", file: "mo5", from: 'px">${PP[i % 7][0][0]}</i>', to: 'px">${(PP[i % 7][0] || "러너")[0]}</i>' },
  { op: "init", file: "mt207", name: "GU", deep: true, to: "{}" },
  { op: "text", file: "mt207", from: '(place() === "성산동" ? "서울 마포구" : "")', to: '""' },
  { op: "text", file: "mt207", from: 'x.id === "mw" ? "오늘 저녁 8시, 주차장 앞" : ""', to: '""' },
  // ── 동네: 시안의 내 동네(한 곳)만 따로 다루던 자리. 진짜는 고른 동네의 좌표가 늘 HERE 에 있다
  { op: "text", file: "rg207", from: 'if (place() === "성산동" && (!S.sd || S.sd === "서울")) return HERE;', to: "if (PLC.on) return HERE;" },
  { op: "text", file: "o90", from: 'if (n === "성산동" && sd0() === "서울") {', to: "if (PLC.on) {" },
  { op: "text", file: "o90", from: 'g: "서울 마포구" };', to: "g: PLC.gu || null };" },
  { op: "text", file: "cs8", from: 'if (!nar() && place() !== "성산동") A.setp("성산동", "서울");', to: "" },
  // ── 시험용 주소(?loc=off, ?lab)와 시험 단추
  { op: "text", file: "p246_sa", from: "/[?&]loc=off/.test(location.search) ? 0 : 1", to: "1" },
  { op: "text", file: "p246_sa", from: "/loc=off/.test(location.search) || !navigator.geolocation", to: "!navigator.geolocation" },
  { op: "text", file: "n90", from: '${/[?&]lab/.test(location.search) ? `<button class="zcb9 q" ${a("n9lab")}>시안 시험</button>` : ""}', to: "" },
  { op: "text", file: "n90", from: '${p === "ps" && /[?&]lab/.test(location.search) ? `<button class="zcb9 q lab3" ${a("n9lab")}>시안 시험</button>` : ""}', to: "" },
  { op: "cut", file: "n90", starts: "A.n9lab = ", deep: true },
  // ── 거리의 기준: 진짜는 고른 동네가 늘 기준이라 「여기서」 대신 동네 이름으로. 기록의 곳 이름은 기록에 적힌 그대로
  { op: "text", file: "mp10", from: '(S.gps8 || place() !== "성산동") && at() == null', to: "at() == null" },
  { op: "text", file: "me", from: 'wd5() ? n : { 홍제천: "성산동", 안양천: "목동", 불광천: "증산동" }[n] || n', to: "n" },
];

/** 진짜 자료가 와서 다시 정하는 것: const → let. */
const AGAIN = {
  ui: ["TODAY"], explore: ["mimg", "ckey", "cmap", "rst", "kch", "RL", "rsd", "rxy", "rkm", "near_", "cols", "mz", "cload", "rgn", "rgd"], meet: ["jz", "jmap"], train: ["rcrs", "newb", "jnm"],
};
const lets = new Set(SWAPS.filter((s) => s.op === "let").map((s) => `${s.file}:${s.name}`));
for (const [file, names] of Object.entries(AGAIN)) for (const name of names) if (!lets.has(`${file}:${name}`)) SWAPS.push({ op: "let", file, name });

/** 시안에만 있던 글자: 옮긴 js 와 만든 화면에 하나라도 남으면 만들기를 멈춘다. */
export const LEFTOVER = [
  "성산동", "도윤", "서연", "민재", "하린", "유나", "태오",
  "망원", "하늘공원", "시안", "빨리 보기", "오후 5시부터 비", "1:31:20", "3:18:05", "37.5552",
  "25:40", "4.12km", "반가워요",
  "SLST", // 시안의 화면 목록. 진짜 화면에는 없는 이름이라 부르면 그 뒤 코드가 모두 안 돈다
];

/** 표를 다 바꾼 뒤 남은 글자(여러 곳에 나올 수 있는 것). 보기 자리 좌표는 어디에 있든 고른 동네로. */
export const LATE = [["37.5552", "HERE[0]"], ["126.8953", "HERE[1]"]];
/** 넓은 틀(PC · 태블릿)에서만 쓰는 화면 파일: 따로 묶어 휴대폰은 처음에 받지 않는다. */
export const WIDE_JS = ["wide", "wide2", "w90"];
export const WIDE_CSS = ["css/wide.css", "css/w90.css"];

/**
 * 먼저 받는 화면 파일: 오늘 화면(날씨 · 옷차림)과 틀. 나머지는 모두 나중 묶음(ui-src/real-a.js 의 LATE)이다.
 * 새로 생긴 화면 파일은 저절로 나중 묶음에 든다.
 */
export const FIRST_JS = ["outfit", "th236", "ui", "looks", "look", "today", "sky", "tb21"];
/** 나중 파일에 있지만 먼저 필요한 이름: 그 문장만 앞으로 옮긴다. */
export const FIRST_NAMES = { moves: ["Stage"], explore: ["HERE", "RCT"] };
/** 먼저 받는 파일이 나중 이름을 부르는 자리: 아직 없으면 건너뛰게 바꾼다(없으면 만들기를 멈춘다). */
export const FIRST_FIX = [
  ["Run.quiet && Run.quiet()", 'typeof Run !== "undefined" && Run.quiet && Run.quiet()'],
  ["Mv.scan(", 'typeof Mv !== "undefined" && Mv.scan('],
  // 계획은 나중 묶음에서 온다. 그 전의 오늘 화면은 계획 없이 그리고, 오면 다시 그린다(REAL.late).
  ["Plan.d[", '(typeof Plan !== "undefined" ? Plan.d : {})['],
];
/** 먼저 받는 파일이 불러도 되는 나중 이름: 있는지 먼저 보거나(typeof · LATE.on), 나중 화면만 부르는 함수 안이다. 표에 없는 것이 나오면 만들기를 멈춘다. */
export const FIRST_MAY = {
  ui: { NAV: ["TS", "FT", "MT"], NTX: ["TS", "FT", "MT"], snp9: ["RC", "FD", "Plan", "MT"], bak9: ["Plan", "MT"], bye: ["Run"], "": ["T9_wk", "Run"], tabgo: ["Run", "T9_wk"], back: ["Run", "g16up"], bar: ["bdg", "lft", "jml", "band"], paint: ["Mv"], sheet: ["Mv"], toast: ["hdraw"], m3: ["mvk", "MOVES"], m3d: ["MOVES"] },
  moves: { Stage: ["MOVES"] },
  look: { lookCard: ["newb", "WX5"] },
  today: { "": ["O218"] },
  sky: { "": ["O218", "WX5", "T9", "Plan"], skset: ["O218"], nrun: ["Plan"], c4h: ["Plan"], w4h: ["Plan"], rat: ["Plan"], bels: ["Plan"], wear4: ["O218"], wear2: ["O218"], blre: ["O218"] },
  tb21: { "": ["GO222", "BP294"] },
  "real-a": { "": ["Plan", "FT", "WIDE"] },
};

/**
 * 화면이 부르는 그림, 소리, 자료: [폴더, 옮길 이름]. 여기 없는 것은 안 옮긴다.
 * 안 옮기는 것: 견본 코스 사진(c숫자, 진짜는 /places/photos), 고르기용 견본 그림(l_, lt_), 큰 견본 지도(map), 견본 모임(mt7)과 자료를 만들 때 쓴 중간 파일.
 */
export const ASSETS = [
  ["img", /^(runner\.webp|qr\.png|map14\.webp|(bd_|mt_|pk|r_|st_|th_)[a-z0-9_]*\.webp|(stk|pc)\/[^/]+\.webp)$/],
  // 옛 코치 넷(dt, qt, st, ch)은 고를 수 없으므로 소리를 옮기지 않는다(5.6MB). 다시 고를 수 있게 되면 여기서 푼다.
  ["snd90", /^((?!(?:dt|qt|st|ch)_[fm]\.mp3$)[a-z0-9_]+\.mp3|pnk?(_[a-z_]+)?\.json)$/],
  ["snd236", /^([a-z0-9_]+\/)*[A-Za-z0-9_-]+\.(mp3|json)$/],
  ["m9", /^([fm]\/)?[A-Za-z0-9_]+\.(webp|png)$/],
  ["data", /^(cs8\.json|cv_[0-9]+\.json|pc\.json|dongs\.json|ct_[a-z0-9_]+\.json|m90\/[a-z0-9_]+\.json|rv\/[a-z0-9_-]+\.json)$/],
];

/** 글에만 남고 화면이 부르지 않는 그림: 옛 코스 목록(.lgw, .lst .lg)과 동작 사진(움직임 표가 비어 있음). 다시 쓰게 되면 여기서 지우고 ASSETS 에 더한다. */
export const DEAD_REF = ["img/l_w.webp", ...["lt", "lt5"].flatMap((n) => ["black", "neon", "poster", "track", "white"].map((t) => `img/${n}_${t}.webp`)), "still/${k}.webp"];

/** 확인이 덜 끝난 코치 줄(data/ct_*.json). 글 대신 sha256 앞 열 자. 옮길 때 빼고, 하나라도 못 찾으면 멈춘다. 확인이 끝난 것은 여기서 지운다. */
export const COACH_HOLD = [
  "1c710d7978", "386957b5df", "47d63610e7", "5ea88e7663", "875be85b03", "a1ce059e58", "afaa672963", "d77ebe708f",
  "e9dc606179",
];
