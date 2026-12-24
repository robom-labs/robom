// 시안 → 진짜 화면으로 옮길 때 바꾸는 표(scripts/build-ui.mjs --from 이 쓴다). 시안이 바뀌어도 이 표만으로 다시 옮겨진다.
// site/ui/ 는 이 표가 만든 결과라 손으로 고치지 않는다. 화면 동작을 바꾸려면 ui-src/real-*.js 에서 덮어쓴다.
//   init  맨 위 const/let 이름의 처음 값을 바꾼다(보기 자료를 비울 때)
//   fn    맨 위 function 이름의 몸을 바꾼다
//   let   맨 위 const 묶음을 let 으로(진짜 자료가 와서 값이 바뀌는 것)
//   drop  맨 위 A.이름 = … / R.이름 = … 문장을 뺀다(뒤 파일이 다시 정하는 옛것 · 진짜용이 새로 정하는 것)
//   text  글자를 그대로 바꾼다(없으면 멈춘다)
//   cut   맨 위 문장 가운데 이 글자로 시작하는 것을 뺀다(deep: 안쪽 문장까지 찾는다)

/** 옮기지 않는 파일: 목록 화면, 3D 몸 덩어리, 묶음 소리(소리는 mp3 하나씩 쓸 때 받는다). */
export const SKIP_JS = new Set(["list", "bodymesh", "snd"]);
/** 3D 무대는 쓰지 않고(동작은 사진), 여기서 동작 이름 · 시간만 뽑아 moves.js 하나로 만든다. */
export const MOVE_JS = ["body", "moves3d", "moves_stand", "moves_str"];
export const STAGE_JS = "stage";

/** 모든 js 에. 저장 이름은 사이트 규칙(robom:…:v1)으로. */
export const EVERY = [
  ["robom:draft8", "robom:ui:v1"],
  ["robom:r1", "robom:ui-retry"],
  // 고른 코스 없이 뛸 때: 보기 코스 대신 "코스 없음"
  [/COURSES\.find\(\((\w+)\) => \1\.n\.startsWith\("망원한강"\)\) \|\| COURSES\[2\]/g, "NOCRS()"],
  [/ \|\| COURSES\[2\]/g, " || null"],
];

export const SWAPS = [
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
  { op: "fn", file: "sky", name: "skv", to: '{ return ""; }' },
  { op: "fn", file: "sky", name: "ten", to: '{ return ""; }' },
  { op: "init", file: "sky", name: "d10", to: "0" },
  { op: "cut", file: "today", starts: "A.hrs = " },
  ...["cload", "cmap", "rst", "RL", "rxy", "rkm", "rgd", "rsd", "mimg", "ckey", "RCY", "RSD"].map((name) => ({ op: "init", file: "explore", name, to: "0" })),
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
  { op: "text", file: "me", from: 'rcd = (x) => x[0] === T0.getDate() ? "오늘" : `12월 ${x[0]}일`', to: 'rcd = (x) => iso(recDay(x)) === TODAY ? "오늘" : md(recDay(x))' },
  { op: "text", file: "me", from: 'c ? c.n : "망원한강공원"', to: 'c ? c.n : "달리기"' },
  { op: "text", file: "me", from: "{ ind, ci: c ? c.i : null", to: "{ ind, dt: TODAY, ci: c ? c.i : null" },
  { op: "text", file: "me", from: "12월에 ${RC.length}번", to: "${RC.length}번" },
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
  { op: "cut", file: "tr17", starts: "{ const g = SLST.find(", deep: true },
  { op: "cut", file: "wide2", starts: "window.PCGO =", deep: true },
  { op: "cut", file: "wide2", starts: 'addEventListener("load"', deep: true },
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
];

/** 표를 다 바꾼 뒤 남은 글자(여러 곳에 나올 수 있는 것). 보기 자리 좌표는 어디에 있든 고른 동네로. */
export const LATE = [["37.5552", "HERE[0]"], ["126.8953", "HERE[1]"]];
/** 넓은 틀(PC · 태블릿)에서만 쓰는 화면 파일: 따로 묶어 휴대폰은 처음에 받지 않는다. */
export const WIDE_JS = ["wide", "wide2"];
export const WIDE_CSS = "css/wide.css";

/**
 * 먼저 받는 화면 파일: 오늘 화면(날씨 · 옷차림)과 틀. 나머지는 모두 나중 묶음(ui-src/real-a.js 의 LATE)이다.
 * 새로 생긴 화면 파일은 저절로 나중 묶음에 든다.
 */
export const FIRST_JS = ["outfit", "ui", "looks", "look", "today", "sky", "tb21"];
/** 나중 파일에 있지만 먼저 필요한 이름: 그 문장만 앞으로 옮긴다. */
export const FIRST_NAMES = { moves: ["Stage"], explore: ["HERE", "RCT"] };
/** 먼저 받는 파일이 나중 이름을 부르는 자리: 아직 없으면 건너뛰게 바꾼다(없으면 만들기를 멈춘다). */
export const FIRST_FIX = [
  ["Run.quiet && Run.quiet()", 'typeof Run !== "undefined" && Run.quiet && Run.quiet()'],
  ["Mv.scan(", 'typeof Mv !== "undefined" && Mv.scan('],
];
/** 먼저 받는 파일이 불러도 되는 나중 이름: 있는지 먼저 보거나(typeof · LATE.on), 나중 화면만 부르는 함수 안이다. 표에 없는 것이 나오면 만들기를 멈춘다. */
export const FIRST_MAY = {
  ui: { NAV: ["TS", "FT", "MT"], tabgo: ["Run"], back: ["Run", "g16up"], bar: ["bdg", "lft", "band"], paint: ["Mv"], sheet: ["Mv"], toast: ["hdraw"], m3: ["mvk", "MOVES"], m3d: ["MOVES"] },
  moves: { Stage: ["MOVES"] },
  "real-a": { "": ["Plan", "FT"] },
};
