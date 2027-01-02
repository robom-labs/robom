const TY = { e: ["편하게", "--e"], l: ["오래", "--l"], t: ["꾸준히 빠르게", "--t"], f: ["짧고 빠르게", "--f"], h: ["언덕", "--f"], s: ["헬스", "--s"] };
LIB.forEach((x) => {
  x.d = x.d.replace(/ · /g, ", ").replace(/·/g, ", ").replace(/ \(Long.*$/, "");
  x.g = x.p === "base" || x.p === "rec" ? "e" : x.p === "speed" ? "f" : x.p === "hill" ? "h" : /롱런|마라톤/.test(x.n) ? "l" : "t";
});
const PH = { "이지런": "대화하며 편하게", "회복주": "힘든 다음 날 아주 천천히", "롱런": "편한 속도로 길게", "느린 롱런": "아주 느리게 아주 오래", "걷뛰기": "4분 뛰고 1분 걷기", "쉐이크아웃 런": "대회 전날 몸 깨우기", "트레드밀 이지": "러닝머신에서 편하게", "VO2max 인터벌": "3분 빠르게, 2분 반 천천히", "1km 반복": "5km 목표 속도로 1km씩", "800m 반복": "트랙 두 바퀴씩", "400m 반복": "트랙 한 바퀴씩 빠르게", "템포런": "숨차지만 버틸 만하게", "빌드업": "갈수록 조금씩 빠르게", "프로그레션런": "편하게 시작해 빠르게", "패스트 피니시 롱런": "마지막 20분만 빠르게", "기록 측정": "5km를 힘껏", "스트라이드": "20초씩 가볍게 빠르게", "네거티브 스플릿 런": "후반을 더 빠르게", "스테디 스테이트 런": "고르게 조금 빠르게", "마라톤 페이스런": "풀코스 속도로 길게", "레이스 페이스런": "대회 페이스 익히기", "노르웨이식 역치": "1km씩 숨차게", "오버언더 인터벌": "1분 빠르게, 2분 살짝", "피라미드 인터벌": "1분, 2분, 3분, 2분, 1분", "사다리 인터벌": "1분, 2분, 3분, 4분", "모나 파틀렉": "90초부터 15초까지 20분", "1600m 반복": "1.6km씩 길게 빠르게", "200m 반복": "200m씩 아주 빠르게", "언덕 롱런": "언덕길을 길게", "트레일 런": "산길을 편하게", "타바타 런": "20초 힘껏, 10초 쉬기", "30-30 인터벌": "30초 빠르게, 30초 천천히", "계단 오르기": "1분씩 힘 있게", "파틀렉": "마음껏 빠르게, 편하게", "역치런": "1시간 버틸 속도로 쭉", "야소 800": "800m와 같은 시간 쉬기", "크루즈 인터벌": "1.6km씩 숨차게", "언덕 스프린트": "가파른 길 10초 힘껏", "언덕 반복": "오르막 75초 힘 있게", "가로등 런": "가로등마다 빠르게, 편하게" };
const lib = (n) => LIB.find((x) => x.n === n) || LIB[0], phr = (x) => PH[x.n] || x.d.split(/[,.]/)[0];
const B5R = (d) => ({ l: ["r", d], t: ["r", d], f: ["r", d] }), B5 = { "회복주": { e: ["s", 0, 30] }, "느린 롱런": { l: ["s", -34, 0] }, "걷뛰기": { e: ["p", 0.72, 0.58] }, "10km 속도런": { t: ["r", 10] }, "하프 속도런": { t: ["r", 21] }, "마라톤 페이스런": { t: ["r", 42] }, "패스트 피니시 롱런": { t: ["r", 42] }, "풀코스 번갈아": { t: ["r", 42] }, "역치런": { t: ["p", 0.9, 0.86] }, "크루즈 인터벌": { t: ["p", 0.9, 0.86] }, "노르웨이식 역치": { t: ["p", 0.87, 0.83] }, "스테디 스테이트 런": { t: ["p", 0.82, 0.77] }, "2km 숨차게 반복": { t: ["p", 0.9, 0.86] }, "3km 숨차게 반복": { t: ["p", 0.89, 0.85] }, "3km 템포": { t: ["p", 0.9, 0.86] }, "오버언더 인터벌": { f: ["p", 0.94, 0.9], t: ["p", 0.87, 0.83] }, "번갈아 달리기": { l: ["p", 0.8, 0.75] }, "빠른 400 이어 달리기": { l: ["p", 0.82, 0.76] }, "계단식 템포": { l: ["p", 0.82, 0.78], t: ["p", 0.87, 0.83], f: ["p", 0.92, 0.88] }, "프로그레션런": { l: ["p", 0.8, 0.75], t: ["p", 0.88, 0.83] }, "네거티브 스플릿 런": { l: ["p", 0.72, 0.66], t: ["p", 0.8, 0.75] }, "기록 측정": { f: ["r", 5] }, "1km 기록 재기": { f: ["d", 1e3] }, "3km 기록 재기": { f: ["d", 3e3] }, "달리기 체력 시험": { f: ["d", 3e3] }, "5km 대회처럼": B5R(5), "10km 대회처럼": B5R(10), "하프 대회처럼": B5R(21), "풀코스 대회처럼": B5R(42) };
for (const n of ["15km", "하프", "25km", "30km", "32km"]) B5[n + " 대회 페이스"] = { t: ["r", 42] };
const rp5 = (d, v) => P9.tm(1e4, v) / 10 * Math.pow((P9.DM[d] || d * 1e3) / 1e4, 0.06);
const vk5 = () => typeof T9 !== "undefined" && T9.vd9 && T9.vd9() || 0, hil5 = (t) => /오르|계단|경사|언덕|내려/.test(t || ""), vr5 = () => vk5() || (vr5.v = vr5.v || P9.v0(1e4, 3780)), b5 = (n, c, mi, t) => vk5() ? b5v(n, c, mi, t) : null, b5v = (n, c, mi, t, v = vr5()) => {
  if (c === "x" || hil5(t)) return null;
  const q = (B5[n] || {})[c];
  if (q && q[0] === "s") {
    const e = P9.band(v, "e");
    return P9.w20([q[1] < 0 ? (e[0] + e[1]) / 2 : e[1] + q[1], e[1] + q[2]]);
  }
  if (q && q[0] === "p") return P9.w20([P9.pc(v, q[1]), P9.pc(v, q[2])]);
  if (q) {
    const p = q[0] === "r" ? rp5(q[1], v) : P9.tm(q[1], v) / q[1] * 1e3;
    return [p - 10, p + 10];
  }
  return P9.band(v, c === "s" ? "r" : c, T9.me9().dist, mi);
}, pbx = (x, d, mi) => {
  const o = x.i && x.i.pc && R9.bnd(x, R9.main(R9.sg(x)).n), b = o || x.i && x.i.v === "e0" && b5("회복주", "e"); // 직접 정한 페이스가 먼저(571)
  return b ? N5.pr(b[0], b[1]) : T9.pb(x.g, d, mi);
}, p5 = (n, c, mi, t) => {
  const b = b5v(n, c, mi, t);
  if (b) return (b[0] + b[1]) / 2;
  const v = vr5();
  return c === "x" ? (P9.pc(v, 0.58) + P9.pc(v, 0.5)) / 2 : hil5(t) ? p5(n, "e") : ((q) => (q[0] + q[1]) / 2)(P9.band(v, "e"));
}, n5m = (v) => v < 60 ? Math.max(5, Math.round(v)) : Math.round(v / 5) * 5, wd5 = () => !!document.querySelector("#app.wide"), k5t = (n, c, d) => {
  let m = d * p5(n, c) / 60;
  for (let i = 0; i < 3; i++) m = d * p5(n, c, m) / 60;
  return m;
};
let n5 = "";
const kmm = (g, d, k = 1) => wd5() ? pc(g)[0] * d * k / 60 : k5t(n5, g, d), RX = { "이지런": { a: 20, r: [30, 60], b: 90 }, "회복주": { a: 15, r: [20, 30], b: 45 }, "쉐이크아웃 런": { a: 10, r: [15, 20], b: 30 }, "트레드밀 이지": { a: 20, r: [30, 45], b: 60 }, "울트라 걷고 달리기": { a: 180, r: [240, 300], b: 360, w: 0, c: 0, k: [6, 14], set: () => [["l", 20, "편하게 달리기"], ["x", 5, "걸으며 먹고 마시기"]] }, "걷뛰기": { a: 15, r: [20, 30], b: 120, w: 0, c: 0, k: [3, 24], set: () => [["e", 4, "달리기"], ["x", 1, "걷기"]] }, "롱런": { a: 60, r: [75, 120], b: 180, lg: 0.2 }, "느린 롱런": { a: 90, r: [100, 150], b: 240, lg: 0 }, "언덕 롱런": { a: 60, r: [75, 120], b: 150, lg: 0 }, "트레일 런": { a: 45, r: [60, 180], b: 360, lg: 0 }, "패스트 피니시 롱런": { a: 75, r: [90, 120], b: 150, fin: 20 }, "마라톤 페이스런": { a: 60, r: [75, 105], b: 120, w: 10, c: 5, mn: "풀코스 속도로" }, "템포런": { a: 30, r: [35, 50], b: 60, w: 10, c: 5, mn: "숨차게", mx: 40 }, "역치런": { a: 35, r: [40, 50], b: 55, w: 12, c: 8, mn: "1시간 버틸 속도로", mx: 30 }, "스테디 스테이트 런": { a: 35, r: [45, 60], b: 70, w: 10, c: 5, mn: "고르게 조금 빠르게", mx: 50 }, "레이스 페이스런": { a: 30, r: [40, 50], b: 60, w: 12, c: 5, mn: "대회 페이스로", mx: 35 }, "빌드업": { a: 30, r: [40, 60], b: 75, up: 1 }, "프로그레션런": { a: 30, r: [45, 70], b: 90, up: 1 }, "네거티브 스플릿 런": { a: 30, r: [40, 70], b: 90, up: 1 }, "크루즈 인터벌": { a: 40, r: [45, 60], b: 70, w: 10, c: 5, k: [3, 6], set: () => [["t", kmm("t", 1.6), "1.6km 숨차게"], ["x", 1, "천천히"]] }, "노르웨이식 역치": { a: 45, r: [55, 70], b: 80, w: 10, c: 5, k: [5, 10], set: () => [["t", kmm("t", 1, 1.03), "1km 숨차게"], ["x", 1, "천천히"]] }, "오버언더 인터벌": { a: 30, r: [40, 50], b: 60, w: 10, c: 5, k: [5, 12], set: () => [["f", 1, "조금 더 빠르게"], ["t", 2, "조금 덜 빠르게"]] }, "VO2max 인터벌": { a: 35, r: [40, 50], b: 55, w: 10, c: 5, k: [3, 6], set: () => [["f", 3, "빠르게"], ["x", 2.5, "천천히"]] }, "1km 반복": { a: 40, r: [45, 60], b: 70, w: 10, c: 5, k: [3, 8], set: () => [["f", kmm("f", 1), "1km 빠르게"], ["x", 2.5, "천천히"]] }, "800m 반복": { a: 40, r: [45, 55], b: 65, w: 10, c: 5, k: [4, 8], set: () => [["f", kmm("f", 0.8), "800m 빠르게"], ["x", 2, "천천히"]] }, "400m 반복": { a: 35, r: [40, 50], b: 60, w: 10, c: 5, k: [6, 12], set: () => [["f", kmm("f", 0.4, 0.96), "400m 빠르게"], ["x", 1.5, "천천히"]] }, "200m 반복": { a: 30, r: [30, 40], b: 50, w: 10, c: 5, k: [6, 14], set: () => [["f", kmm("f", 0.2, 0.92), "200m 빠르게"], ["x", 1.25, "천천히"]] }, "1600m 반복": { a: 50, r: [55, 65], b: 75, w: 10, c: 5, k: [3, 5], set: () => [["f", kmm("f", 1.6, 1.04), "1.6km 빠르게"], ["x", 3, "천천히"]] }, "야소 800": { a: 45, r: [55, 75], b: 85, w: 10, c: 5, k: [4, 10], set: () => [["f", kmm("f", 0.8), "800m 빠르게"], ["x", kmm("f", 0.8), "같은 시간 천천히"]] }, "피라미드 인터벌": { a: 35, r: [40, 50], b: 60, w: 10, c: 5, k: [1, 2], set: () => [1, 2, 3, 2, 1].flatMap((v) => [["f", v, v + "분 빠르게"], ["x", 1.5, "천천히"]]) }, "사다리 인터벌": { a: 35, r: [40, 55], b: 60, w: 10, c: 5, k: [1, 2], set: () => [1, 2, 3, 4].flatMap((v) => [["f", v, v + "분 빠르게"], ["x", 2, "천천히"]]) }, "30-30 인터벌": { a: 25, r: [30, 40], b: 45, w: 10, c: 5, k: [10, 24], set: () => [["f", 0.5, "빠르게"], ["x", 0.5, "천천히"]] }, "타바타 런": { a: 20, r: [20, 25], b: 30, w: 8, c: 5, k: [1, 3], set: () => [...Array.from({ length: 8 }, () => [["f", 1 / 3, "힘껏"], ["x", 1 / 6, "쉬기"]]).flat(), ["x", 2.5, "천천히"]] }, "스트라이드": { a: 20, r: [30, 40], b: 60, w: 12, c: 2, k: [4, 8], set: () => [["f", 1 / 3, "가볍고 빠르게"], ["x", 1, "천천히"]] }, "기록 측정": { a: 35, r: [40, 45], b: 55, w: 12, c: 5, one: () => ["f", VD.time(5e3, myv()) / 60, "5km 힘껏"] }, "파틀렉": { a: 30, r: [35, 50], b: 60, w: 10, c: 5, k: [4, 9], set: () => [["f", 2, "마음껏 빠르게"], ["x", 2, "편하게"]] }, "모나 파틀렉": { a: 35, r: [40, 45], b: 50, w: 10, c: 5, k: [1, 1], set: () => [[1.5, 2], [1, 4], [0.5, 4], [0.25, 4]].flatMap(([v, k]) => Array.from({ length: k }, () => [["f", v, "빠르게"], ["x", v, "편하게"]]).flat()) }, "가로등 런": { a: 25, r: [30, 40], b: 50, w: 8, c: 5, k: [8, 20], set: () => [["f", 0.75, "가로등 하나 빠르게"], ["x", 0.75, "하나 편하게"]] }, "언덕 스프린트": { a: 30, r: [30, 40], b: 45, w: 12, c: 5, k: [6, 10], set: () => [["f", 1 / 6, "힘껏 오르기"], ["x", 1.75, "걸어 내려오기"]] }, "언덕 반복": { a: 35, r: [40, 50], b: 60, w: 10, c: 5, k: [5, 10], set: () => [["f", 1.25, "오르기"], ["x", 2.25, "내려오기"]] }, "계단 오르기": { a: 25, r: [30, 40], b: 45, w: 8, c: 5, k: [6, 12], set: () => [["f", 1, "오르기"], ["x", 1.5, "걸어 내려오기"]] } };
if (!LIB.some((x) => x.n === "울트라 걷고 달리기")) LIB.push({ ...LIB.find((x) => x.n === "느린 롱런"), i: "ultra", n: "울트라 걷고 달리기", p: "20분 달리고 5분 걸으며 아주 오래", m: 240 });
LIB.forEach((x) => {
  const q = RX[x.n];
  if (!q) return;
  x.a = q.a;
  x.b = q.b;
  x.r = q.r;
  x.m = Math.max(q.r[0], Math.min(q.r[1], x.m));
});
const hmm = (v) => Math.floor(v / 60) + ":" + String(v % 60).padStart(2, "0"), hmw = (v) => v < 100 ? v : `${Math.floor(v / 60)}<b class="hu">시간</b>${v % 60 ? ` ${v % 60}<b class="hu">분</b>` : ""}`, hsh = (v) => v < 100 ? v + "분" : v % 60 ? `${Math.floor(v / 60)}시간 ${v % 60}분` : v / 60 + "시간", rtx = (x) => x.km ? "약 " + hm(x.m) : x.r[1] < 100 ? `${x.r[0]}~${x.r[1]}분` : `${x.r[0] === 60 ? "1시간" : hsh(x.r[0])}~${hsh(x.r[1])}`, rlb = (v) => v < 100 ? v : v % 60 ? "" : v / 60 + "시간", isr = (x, m) => m >= x.r[0] && m <= x.r[1];
const L5 = (t) => {
  const m = /(\d+(?:\.\d+)?)(km|m)(?![a-z]| 속도| 페이스)/.exec(t || "");
  return m ? +m[1] / (m[2] === "m" ? 1e3 : 1) : 0;
}, S5 = (n, c, m, t, r) => ({ c, m, n: t, r, b: b5(n, c, m, t), p: p5(n, c, m, t), ...hil5(t) && c !== "x" ? { k9: "h" } : {} }), K5 = (n, L) => L.map(([c, km, t]) => ({ ...S5(n, c, k5t(n, c, km), t, 1), km })), q5 = (n) => {
  const q = RX[n] || {}, d = q.km, v = d ? Math.min(10, Math.round(d * 0.3)) : 0;
  n5 = n;
  if (d && /대회처럼/.test(n)) return { fix: 1, L: K5(n, [["l", d * 0.12, "차분하게 시작"], ["t", d * 0.7, "대회 페이스로"], ["f", d * 0.18, "끝까지 힘내기"]]) };
  if (d && /걷고/.test(n)) {
    const c = d > 20 ? "l" : "e", r = d > 20 ? 9 : 4, p = k5t(n, c, 1) * 60, o = [];
    let z = d;
    for (; z > 1e-6; ) {
      const k = Math.min(z, r * 60 / p);
      z -= k;
      o.push({ ...S5(n, c, k * p / 60, "달리기", 1), km: k });
      if (z < 0.1) {
        o.at(-1).km += z;
        o.at(-1).m += z * p / 60;
        break;
      }
      const w = Math.min(z, 60 / 700);
      z -= w;
      o.push({ ...S5(n, "x", w * 700 / 60, "걷기", 1), km: w });
    }
    return { fix: 1, L: o };
  }
  if (d && /후반/.test(n)) return { L: K5(n, [["l", d - v, "편하게 길게"], ["t", v, v + "km 빠르게"]]) };
  if (d && /대회 페이스/.test(n)) return { L: K5(n, [["l", d * 0.32, "편하게"], ["t", d * 0.44, "풀코스 속도로"], ["l", d * 0.24, "편하게"]]) };
  if (d && /마다/.test(n)) {
    const k = Math.floor(d / 5), z = +(d - k * 5).toFixed(2);
    return { L: K5(n, [...Array.from({ length: k }, () => [["l", 4, "4km 편하게"], ["t", 1, "1km 빠르게"]]).flat(), ...z > 0.3 ? [["l", z, "편하게"]] : []]) };
  }
  if (d) return { L: K5(n, d > 10 ? [["l", d * 0.8, "편하게 길게"], ["l", d * 0.2, "자세 지키며 끝까지"]] : [["e", d, "편하게"]]) };
  return null;
}, nat5 = (n) => {
  const q = q5(n);
  return q && q.L ? q.L.reduce((a2, s) => a2 + s.m, 0) : 0;
}, tid = (L) => {
  const o = L.filter((s) => s.m > 0.02);
  o.forEach((s) => {
    s.m = Math.round(s.m * 1e4) / 1e4;
  });
  return o;
};
function seg5(n, m) {
  const q = RX[n] || {}, k = q5(n);
  if (k && k.L) {
    const L2 = k.L, T = L2.reduce((a2, s) => a2 + s.m, 0), ez = L2.filter((s) => k.fix || /[el]/.test(s.c)), E = ez.reduce((a2, s) => a2 + s.m, 0), z = Math.max(0.3, (m - (T - E)) / E);
    ez.forEach((s) => {
      s.m *= z;
      const p = s.m * 60 / s.km;
      if (s.b) {
        const h = (s.b[1] - s.b[0]) / 2;
        if (Math.abs(p - (s.b[0] + s.b[1]) / 2) > (h <= 10 ? 5 : h)) s.b = [p - h, p + h];
      }
      s.p = p;
    });
    const D = m - L2.reduce((a2, s) => a2 + s.m, 0);
    if (Math.abs(D) > 1e-3) L2.at(-1).m += D;
    return tid(L2);
  }
  const F = (L2) => tid(L2.map((x) => S5(n, x[0], x[1], x[2], 1)));
  if (n === "빌드업") {
    const v = m / 4;
    return (() => {
      const w2 = vr5(), e = P9.band(w2, "e");
      return [["편하게", e], ["조금 빠르게", w2 && [rp5(42, w2), e[0]]], ["빠르게", w2 && [rp5(21, w2), rp5(42, w2)]], ["가장 빠르게", w2 && [rp5(10, w2), rp5(21, w2)]]].map(([t, b], i) => ({ c: "eltt"[i], m: v, n: t, p: b ? (b[0] + b[1]) / 2 : 0, b: vk5() ? P9.w20(b) : null }));
    })();
  }
  if (n === "프로그레션런") return F([["e", m * 0.4, "편하게"], ["l", m * 0.35, "보통"], ["t", m * 0.25, "빠르게"]]);
  if (n === "네거티브 스플릿 런") return F([["l", m / 2, "편하게"], ["t", m / 2, "더 빠르게"]]);
  if (q.up) return F([["e", m * 0.4, "편하게"], ["l", m * 0.35, "조금 빠르게"], ["t", m * 0.25, "빠르게"]]);
  if (q.lg != null) {
    const z = Math.round(m * q.lg);
    return F(z ? [["l", m - z, "편하게 길게"], ["l", z, "자세 지키며 끝까지"]] : [["l", m, n === "느린 롱런" ? "아주 느리게 길게" : "편하게 길게"]]);
  }
  if (q.fin) {
    const f = Math.min(q.fin, Math.round(m * 0.4));
    return F([["l", m - f, "편하게 길게"], ["t", f, "풀코스 속도로"]]);
  }
  if (!q.set && !q.mn && !q.one && !q.mk) return F([[q.km > 20 ? "l" : "e", m, "편하게"]]);
  const w0 = m < 45 ? 5 : 10, c0 = m < 45 ? 3 : 5;
  let M = null;
  if (n === "점점 빠른 5km") {
    const v = vk5(), p = p5(n, "e");
    M = [0, 1, 2, 3, 4].map((i) => ({ c: i < 2 ? "l" : i < 4 ? "t" : "f", km: 1, m: (p - i * 5) / 60, p: p - i * 5, n: `${i + 1}km 구간`, r: 1, b: v ? [p - i * 5 - 10, p - i * 5 + 10] : null }));
  } else if (q.mn) M = [S5(n, "t", Math.max(5, Math.min(window.TL259 ? TL259.mid(n, m, q.mx || 99) : q.mx || 99, m - w0 - c0)), q.mn, 1)];
  else if (q.one) {
    const o = q.one(), d = L5(o[2]);
    M = [S5(n, o[0], d ? k5t(n, o[0], d) : o[1], o[2], 1)];
  } else if (q.set) {
    const u = q.set(), t = u.reduce((a2, x) => a2 + x[1], 0), k_ = n === "걷뛰기" || n === "울트라 걷고 달리기", k1 = k_ ? 999 : window.TL259 ? TL259.rep(n, m, t, q.k[1]) : q.k[1], r = Math.max(1, Math.min(k1, Math.floor((m - (k_ ? 0 : w0 + c0) + 1e-6) / t)));
    M = Array.from({ length: r }, () => u.map((x) => S5(n, x[0], x[1], x[2], 1))).flat();
    if (k_) {
      const left2 = m - r * t, o = [...M];
      if (left2 > 0.02) o.push(left2 <= u[0][1] ? S5(n, u[0][0], left2, u[0][2], 1) : S5(n, u[0][0], u[0][1], u[0][2], 1), ...left2 > u[0][1] ? [S5(n, "x", left2 - u[0][1], u[1][2], 1)] : []);
      return tid(o);
    }
    while (M.length > 1 && M.at(-1).c === "x" && !/걸어|내려/.test(M.at(-1).n)) M.pop();
  } else {
    const L2 = q.mk(m).map((x) => S5(n, x[0], x[1], x[2], 1)).filter((s) => s.m > 0), E = [L2[0], L2.at(-1)].filter((s, i, z) => s && /[el]/.test(s.c) && z.indexOf(s) === i), D = m - L2.reduce((a2, s) => a2 + s.m, 0);
    if (Math.abs(D) > 1e-4) {
      if (E.length && E.reduce((a2, s) => a2 + s.m, 0) + D > 1) {
        const t = E.reduce((a2, s) => a2 + s.m, 0);
        E.forEach((s) => s.m += D * s.m / t);
      } else L2.forEach((s, i, z) => {
        s.m *= m / (m - D);
      });
    }
    return tid(L2);
  }
  M.forEach((s) => {
    const d = s.km || L5(s.n);
    if (d && s.c !== "x") s.km = d;
  });
  const left = m - M.reduce((a2, s) => a2 + s.m, 0);
  if (left < 2) {
    const z = (m - 2) / (m - left);
    if (z > 0) M.forEach((s) => {
      s.m *= Math.min(1, z);
    });
  }
  const L = Math.max(0, m - M.reduce((a2, s) => a2 + s.m, 0)), w = Math.round(L * (L > 12 ? 0.6 : 0.62));
  return tid([S5(n, "e", w, "천천히 시작"), ...M, S5(n, "e", L - w, "천천히 끝")]);
}
const km5m = (n) => {
  const v = /^\S+ (편하게|롱런|완주런)$/.test(n) ? RX[n].km * G9.kmin() : nat5(n);
  return /대회처럼/.test(n) ? Math.max(5, Math.round(v)) : n5m(v);
};
const lim5 = (n) => {
  const q = RX[n] || {}, x = LIB.find((z) => z.n === n) || {}, c5 = (v) => Math.ceil(v / 5 - 1e-6) * 5, f52 = (v) => Math.floor(v / 5 + 1e-6) * 5;
  n5 = n;
  if (q.km) {
    const N = km5m(n);
    return [N, N];
  }
  if (q.set) {
    const t = q.set().reduce((a2, s) => a2 + s[1], 0);
    if (n === "걷뛰기" || n === "울트라 걷고 달리기") return [c5(t), 360];
    return [c5(8 + t), n === "풀코스 번갈아" ? 180 : 120];
  }
  if (q.one) {
    const o = q.one(), d = L5(o[2]);
    return [c5(8 + (d ? k5t(n, o[0], d) : o[1])), 120];
  }
  if (q.mn) return [c5(8 + (/페이스|속도/.test(q.mn) ? 10 : 8)), n === "마라톤 페이스런" ? 180 : 120];
  if (n === "점점 빠른 5km") return [c5(8 + (p5(n, "e") - 10) * 5 / 60), 120];
  const S2 = { "10-20-30": [15, 120], "빌드업": [20, 120], "프로그레션런": [20, 120], "네거티브 스플릿 런": [20, 120], "계단식 템포": [25, 120], "템포 사이 질주": [35, 120], "이지런 끝에 질주": [15, 120], "롱런 파틀렉": [50, 360], "롱런 끝에 질주": [40, 360], "물과 젤 연습 롱런": [50, 360], "패스트 피니시 롱런": [40, 180], "산길 달리기와 걷기": [25, 360], "회복주": [20, 60], "느린 롱런": [60, 360], "쉐이크아웃 런": [10, 60] }[n];
  if (S2) return S2;
  if (q.mk && /걷/.test(n)) {
    const u = +(/^\d+/.exec(n) || [1])[0];
    return [Math.max(5, c5(u + 1)), 360];
  }
  return [/롱런/.test(n) ? 40 : 10, 360];
};
function segs(n, m) {
  if (!wd5() && RX[n]) return seg5(n, m);
  const q = RX[n] || {}, S0 = (c, v, t, r) => ({ c, m: v, n: t, r });
  if (q.mk) {
    const L = q.mk(m), t = L.reduce((p, x) => p + x[1], 0);
    return L.map((x) => S0(x[0], x[1] * m / t, x[2], 1));
  }
  if (q.lg != null) {
    const z = Math.round(m * q.lg);
    return z ? [S0("l", m - z, "편하게 길게"), S0("l", z, "자세 지키며 끝까지")] : [S0("l", m, n === "느린 롱런" ? "아주 느리게 길게" : "편하게 길게")];
  }
  if (q.fin) return [S0("l", m - q.fin, "편하게 길게"), S0("t", q.fin, "풀코스 속도로")];
  if (q.up) {
    const a2 = Math.round(m * 0.4), b = Math.round(m * 0.35);
    return [S0("e", a2, "편하게"), S0("l", b, "조금 빠르게"), S0("t", m - a2 - b, "빠르게")];
  }
  let M = [];
  if (q.mn) {
    M = [S0("t", Math.min(q.mx || 99, m - q.w - q.c), q.mn)];
  } else if (q.one) {
    const o = q.one();
    M = [S0(...o)];
  } else if (q.set) {
    const u = q.set(), t = u.reduce((p, x) => p + x[1], 0), k = Math.max(q.k[0], Math.min(q.k[1], Math.floor((m - q.w - q.c + 0.05) / t)));
    M = Array.from({ length: k }, () => u.map((x) => S0(x[0], x[1], x[2], 1))).flat();
  } else return [S0("e", m, "편하게")];
  const left = m - M.reduce((p, x) => p + x.m, 0);
  if (n === "걷뛰기") {
    const v = Math.max(0, left);
    if (v > 0.4) M.push(S0("e", v, "가볍게 걷기"));
    return M;
  }
  if (left < 4) {
    const z = (m - 4) / (m - left);
    M.forEach((x) => x.m *= z);
    return [S0("e", 2.5, "천천히 시작"), ...M, S0("e", 1.5, "천천히 끝")];
  }
  const w = n === "스트라이드" ? left - q.c : Math.round(left * 0.62);
  return [S0("e", w, "천천히 시작"), ...M, S0("e", left - w, "천천히 끝")];
}
const VD = { v(m, s) {
  const t = s / 60, v = m / t;
  return (-4.6 + 0.182258 * v + 104e-6 * v * v) / (0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t));
}, time(m, vd) {
  let a2 = m / 12, b = m / 1.2;
  for (let i = 0; i < 50; i++) {
    const c = (a2 + b) / 2;
    this.v(m, c) > vd ? a2 = c : b = c;
  }
  return a2;
}, pace(vd, p) {
  const o = vd * p;
  return 6e4 / ((-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 104e-6 * (o + 4.6))) / (2 * 104e-6));
} };
const PRD = { aim: "time", lvl: 1, dist: 10, now: 0, goal: 0, weeks: 8, days: 3, long: 0, str: 2, sm: 15, at: "pm", kind: "both", fin: 0, race: null, rd: null, hurt: [], nd: 10, tm: [60, 0, 60, 0, 60, 0, 100], start: TODAY, on: false, rw: 5, wa: 5 }, PR = S.prog || (S.prog = { ...PRD });
const DM = { 5: 5e3, 10: 1e4, 21: 21097.5, 42: 42195 }, DN = { 5: "5km", 10: "10km", 21: "하프", 42: "풀코스" };
const gain = (vd, wk, d) => vd + wk * (vd < 35 ? 0.3 : vd < 45 ? 0.3 : vd < 52 ? 0.2 : vd < 60 ? 0.15 : 0.1) * ({ 2: 0.7, 3: 0.85, 4: 1, 5: 1.15, 6: 1.25, 7: 1.25 }[d] || 1);
const SPL = { 1: ["w1"], 2: ["w2a", "w2b"], 3: ["w3a", "w3b", "w3c"] }, LEGW = { w1: 1, w2a: 1, w2b: 0.7, w3a: 1, w3b: 0.4, w3c: 0.1 };
const hz = (L) => L.some((y) => y.k === "run" && (y.m >= 75 || "tfh".includes(lib(y.id).g)));
function sdays(ids, at, lg, ok) {
  const hz_ = (d) => d === lg || hz(at(d));
  let best = null, bc = 1e9;
  const n = ids.length, go2 = (D) => {
    if (D.length === n) {
      let c = 0;
      D.forEach((d, i) => {
        const w = LEGW[ids[i]] ?? 0.5;
        if (hz_(d)) c += 4 * w + 0.5;
        if (hz_((d + 1) % 7)) c += 5 * w + 0.3;
        if (lg != null && d === (lg + 1) % 7) c += 0.9 * w;
        if (!at(d).length) c += 0.4;
        if (ok && !ok.includes(d)) c += 30;
        D.forEach((e, j) => {
          if (j > i) {
            const g = Math.min((e - d + 7) % 7, (d - e + 7) % 7);
            if (g === 0) c += 99;
            if (g === 1) c += 4;
            if (g === 2) c += 0.6;
          }
        });
      });
      if (c < bc) {
        bc = c;
        best = D.slice();
      }
      return;
    }
    for (let d = 0; d < 7; d++) go2(D.concat(d));
  };
  go2([]);
  return best;
}
function bstr(p) {
  const n = p.weeks, r = n - 1, L = [Math.round(r * 0.3), Math.round(r * 0.4)];
  L.push(r - L[0] - L[1], 1);
  const ph = ["자세 익히기", "몸 만들기", "힘 키우기", "몸 가볍게"], W = [];
  let k = 0;
  L.forEach((c, i) => {
    for (let j = 0; j < c; j++) {
      const rd = [2, 3, 4, 2][i], ids = SPL[Math.min(3, p.str || 2)], D = p.wd ? p.wd.slice().sort((x, y) => (x + 6) % 7 - (y + 6) % 7) : { 1: [3], 2: [1, 4], 3: [1, 3, 5] }[ids.length], s = ids.map((id, q) => {
        const mv = hmvs(id, p.hurt);
        return { d: D[q], k: "str", id, rd, m: setm(id, rd, mv), ...mv ? { mv } : {} };
      });
      W.push({ i: k++, ph: i, name: ph[i], s, km: s.reduce((a2, x) => a2 + x.m, 0) });
    }
  });
  return { vd: 28, lv: 0, L, ph, W, best: 0, ok: true, need: n, str: 1 };
}
const ptt = (p) => p.kind === "str" ? "헬스" : p.aim === "start" ? "쉬지 않고 30분" : `${DN[p.dist]} ${p.now && !p.fin ? mst_(p.goal) : "완주"}`, pun = (p, v) => v + (p.kind === "str" ? "분" : "km");
function build(p) {
  if (p.kind === "str") return bstr(p);
  const p0 = p;
  if (p.kind === "run") p = { ...p, str: 0 };
  const vd = p.now ? VD.v(DM[p.dist], p.now) : 28, lv = !p.now ? 0 : vd < 38 ? 1 : vd < 48 ? 2 : 3, Wn = p.weeks, cut = Math.min(p.weeks, p.cut || TCW[p.dist]), wds = p.wd && p.wd.length > 1 ? p.wd : null, H = (p.hurt || []).length, ph = [["걷고 달리기", "쉬지 않고 달리기", "거리 늘리기", "몸 가볍게"], ["기초 다지기", "속도 붙이기", "대회처럼", "몸 가볍게"], ["속도 깨우기", "버티는 힘", "대회처럼", "몸 가볍게"], ["스피드 깨우기", "한계 속도 올리기", "대회 페이스 굳히기", "몸 가볍게"]][lv], r = Wn - cut, L = [Math.round(r * 0.3), Math.round(r * 0.4)];
  L.push(r - L[0] - L[1], cut);
  const base = { 5: [14, 20, 30, 42], 10: [16, 26, 36, 52], 21: [20, 32, 44, 60], 42: [26, 40, 54, 72] }[p.dist][lv] * (0.7 + p.days * 0.075), W = [];
  let k = 0;
  L.forEach((n, i) => {
    for (let j = 0; j < n; j++) {
      const f = i === 3 ? 0.55 - 0.1 * j : 0.78 + 0.34 * (k / r) - (k % 4 === 3 ? 0.16 : 0);
      W.push({ i: k, ph: i, name: ph[i], km: base * f });
      k++;
    }
  });
  const Q2 = [["걷뛰기", "걷뛰기"], ["언덕 스프린트", "스트라이드"], ["200m 반복", "400m 반복"], ["400m 반복", "언덕 반복"]][lv], T = [["이지런"], ["템포런"], ["템포런", "크루즈 인터벌"], ["크루즈 인터벌", "역치런"]][lv], X = [["이지런"], ["1km 반복"], ["1km 반복", "800m 반복"], ["VO2max 인터벌", "1km 반복"]][lv];
  const c5 = (v) => Math.round(v / 5) * 5, cl = (id, v) => {
    const x = lib(id);
    return Math.max(x.a, Math.min(x.b, c5(v)));
  }, cap = p.dist === 42 && lv < 2 ? 180 : 150, RP2 = { 10: "10km 속도런", 21: "하프 속도런", 42: "마라톤 페이스런" }[p.dist], kmin = (d) => VD.pace(vd, 0.71) * d / 60 * (1 + Math.max(0, d - 15) * 22e-4), lg = { 5: 0.3, 10: 0.32, 21: 0.38, 42: 0.42 }[p.dist];
  let mxL = 0;
  W.forEach((w) => {
    const s = [], i = w.i, f = Math.min(1, i / Math.max(1, r - 1)), cutw = i % 4 === 3 && w.ph < 3 ? 0.88 : 1, tp = w.ph === 3, last = i === Wn - 1, add = (d, id, m) => s.push({ d, k: "run", id, m: cl(id, m) }), lgd = last && p.rd != null ? p.rd : p.long, day = (o) => (lgd + o) % 7, O = wds ? wds.map((d) => (d - lgd + 7) % 7).filter((o) => o).sort((x, y) => x - y) : ODEF[p.days], ez = H && i < 3, ok_ = O.filter((o) => o > 1 && o < 6), h1 = ez ? -1 : ok_.slice().sort((x, y) => Math.abs(x - 3) - Math.abs(y - 3))[0] ?? -1, h2 = ez ? -1 : ok_.filter((o) => Math.abs(o - h1) > 1).sort((x, y) => y - x)[0] ?? -1;
    if (H && !i && !last) {
      w.s = [];
      w.off = 1;
      w.name = "달리기 쉬는 주";
    } else {
      if (last) {
        const id = (p.dist === 21 ? "하프" : p.dist === 42 ? "풀코스" : p.dist + "km") + " 대회처럼", g = p.now ? Math.max(p.goal, VD.time(DM[p.dist], gain(vd, Wn, p.days))) : VD.time(DM[p.dist], vd);
        s.push({ d: lgd, k: "run", id, m: Math.ceil(g / 300) * 5 });
      }
      if (!lv) {
        const v = (25 + f * { 5: 15, 10: 45, 21: 95, 42: 130 }[p.dist]) * (tp ? 0.6 : cutw), e = (20 + f * { 5: 10, 10: 15, 21: 25, 42: 40 }[p.dist]) * (tp ? last ? 0.6 : 0.75 : cutw), nm = (m, L2) => i === 0 ? "처음 걷뛰기" : i === 1 ? "2분씩 걷뛰기" : w.ph === 0 || i < 3 || w.ph === 1 && L2 && m <= 45 ? "걷뛰기" : L2 && m >= 60 ? "롱런" : "이지런";
        if (!last) add(p.long, nm(v, 1), Math.min(v, cap));
        O.forEach((o) => add(day(o), nm(e), e));
      } else {
        const lm = w.km * lg * (lv > 2 ? 4.6 : lv > 1 ? 5.4 : 6.6);
        if (!last) {
          let id = tp || lm < 58 ? "이지런" : "롱런", m = Math.max(40, Math.min(lm, tp || lm < 58 ? 90 : cap));
          if (!tp && i > 1 && i % 2 === 0) {
            const far = p.dist === 42 ? w.ph === 2 ? [30, 32] : [25, 21.1] : p.dist === 21 && w.ph ? [15, 21.1] : 0, d = far && far[(i >> 1) % 2];
            if (d && kmin(d) <= cap + 10 && kmin(d) <= mxL * 1.3) {
              id = dkn(d) + " 롱런";
              m = kmin(d);
            } else if (d && kmin(d) > mxL) m = Math.max(m, Math.min(cap, mxL * 1.18));
          }
          if (!tp) mxL = Math.max(mxL, m);
          add(p.long, id, m);
        }
        const HD = (w.ph === 0 ? Q2 : w.ph === 1 ? T : X).map((z) => H && /언덕/.test(z) ? "스트라이드" : z), H2 = w.ph === 0 ? ["템포런"] : w.ph === 1 ? X : T.slice();
        if (w.ph === 2 && RP2) (lv > 1 ? H2 : HD).unshift(RP2);
        const hm_ = (id) => {
          const x = lib(id);
          return Math.min(id === RP2 && lv < 2 ? 75 : 999, x.r[0] + (x.r[1] - x.r[0]) * f) * (tp ? 0.75 : cutw);
        }, E = [0, 32, 36, 42][lv] + f * [0, 12, 14, 18][lv];
        O.forEach((o) => {
          if (o === h1) {
            const id = last ? lv > 1 ? "스트라이드" : "이지런" : HD[i % HD.length];
            add(day(o), id, last ? 30 : hm_(id));
          } else if (o === h2 && lv > 1 && !tp) {
            const id = H2[i % H2.length];
            add(day(o), id, hm_(id));
          } else if ((o === 1 || o - 1 === h1 && h2 > 0) && lv > 1) add(day(o), "회복주", 20 + f * 10);
          else add(day(o), "이지런", E * (tp ? last ? 0.6 : 0.75 : cutw));
        });
      }
      if (ez) s.forEach((y) => {
        if (/롱런/.test(y.id) && y.m > 60) Object.assign(y, { id: "이지런", m: 60 });
      });
      if (last && p.rd != null) {
        for (let z = s.length - 1; z >= 0; z--) if ((s[z].d + 6) % 7 > (lgd + 6) % 7) s.splice(z, 1);
      }
      w.s = s;
    }
    {
      const s2 = w.s;
      const km = (L2) => Math.round(L2.reduce((q, y) => q + y.m * 60 / VD.pace(vd, /걷뛰기/.test(y.id) ? 0.6 : { e: 0.69, l: 0.71, t: 0.78, f: 0.74, h: 0.66 }[lib(y.id).g]), 0));
      w.km = km(s2);
      w.kb = km(s2.filter((y) => !/대회처럼/.test(y.id)));
      if (p.str > 0) {
        let ids = SPL[Math.min(3, p.str)];
        if (last) ids = ids.slice(-1);
        if (wds) ids = ids.slice(0, wds.length);
        const rd = last ? 1 : tp ? 2 : 3, D = last ? [(() => {
          const L2 = (wds || []).filter((d) => d !== lgd && (p.rd == null || (d + 6) % 7 < (lgd + 6) % 7));
          return L2.length ? L2.sort((x, y) => (x - lgd + 7) % 7 - (y - lgd + 7) % 7)[0] : wds && p.rd != null ? -1 : (p.long + 2) % 7;
        })()] : sdays(ids, (d) => s2.filter((y) => y.d === d), p.long, wds);
        ids.forEach((id, q) => {
          if (D[q] < 0) return;
          const mv = hmvs(id, p.hurt);
          s2.push({ d: D[q], k: "str", id, rd, m: setm(id, rd, mv), ...mv ? { mv } : {} });
        });
      }
    }
  });
  const g2 = gain(vd, Wn, p.days), best = VD.time(DM[p.dist], g2);
  return { vd, lv, L, ph, W, best, ok: !p.now || p.goal >= best - 3, need: p.now ? Math.ceil(Wn * Math.max(1, (VD.v(DM[p.dist], p.goal) - vd) / (g2 - vd))) : Wn };
}
const f5 = (v) => Math.floor(v / 5) * 5, dm = (d) => (d + 6) % 7, jd = (d) => (d + 1) % 7, D0 = [0, 1, 2, 3, 4, 5, 6], MW = "월화수목금토일";
const STL = [20, 30, 45, 60], TGL = { 5: [35, 40, 60, 60], 10: [60, 60, 90, 90], 21: [100, 100, 120, 120], 42: [150, 150, 165, 165] }, upl = (v) => Math.max(v + 5, f5(v * 1.15));
const CST = [1, 2, 5, 10, 15, 20], cup = (v) => v < 20 ? CST[CST.indexOf(v) + 1] : Math.max(v + 5, f5(v * 1.1)), crun = (dist, W, t = TGL[dist][0]) => {
  const L = [];
  let v = 0;
  for (let i = 0; i < W; i++) {
    if (!v) v = 1;
    else if (i % 4 !== 3 || i < 4) v = Math.min(t, cup(v));
    L.push(v);
  }
  return L;
};
const TCW = { 5: 1, 10: 1, 21: 2, 42: 3 }, rcut = (p, rd) => TCW[p.dist] + (p.aim !== "start" && rd != null && rd < 4 ? 1 : 0), tvol = (p, r) => r <= 0 ? 0 : r < 7 ? p.aim === "start" ? 0.65 : 0.55 : r < 15 ? p.dist >= 21 ? 0.8 : 1 : r < 22 && p.dist === 42 ? 0.9 : 1, tlong = (p, r) => p.aim === "start" ? r < 4 ? 0 : 1 : r < 5 ? 0 : r < 7 ? 0.5 : r === 7 ? { 5: p.lvl ? 0.8 : 1, 10: p.lvl ? 0.8 : 1, 21: 0.6, 42: 0.5 }[p.dist] : r < 14 ? { 21: 0.7, 42: 0.6 }[p.dist] || 1 : r < 21 && p.dist === 42 ? 0.8 : 1, tday = (r) => r === 1 ? 20 : r < 4 ? 30 : r < 7 ? 45 : 999, tnear = (w) => !w.sf && (!!w.fin || w.tg != null && w.tg < 11);
const longs = (lvl, dist, W, m0, ct = TCW[dist]) => {
  const cut = Math.min(W, ct), t = TGL[dist][lvl], L = [], C = lvl ? null : crun(dist, W - cut);
  let m = Math.min(STL[lvl], m0 || 999);
  for (let i = 0; i < W - cut; i++) {
    if (C) m = C[i] < 5 ? 20 : Math.max(25, C[i]);
    else if (i && i % 4 !== 3) m = Math.min(t, upl(m));
    L.push(i % 4 === 3 ? Math.max(15, f5(m * 0.8)) : C && C[i] === 20 ? 20 : m);
  }
  for (let i = 0; i < cut; i++) L.push(Math.max(15, f5(m * [0.5, 0.7, 0.8, 0.8][cut - 1 - i])));
  return L;
};
const needw = (lvl, dist, m0) => {
  for (let W = 4; W < 70; W++) if (Math.max(...longs(lvl, dist, W, m0)) >= TGL[dist][lvl]) return lvl ? W : W + W % 2;
  return 69;
};
const SHR = { f: ["1km 반복", "400m 반복", "30-30 인터벌", "짧게 힘껏 두 번"], t: ["템포런", "긴 템포", "짧은 템포"], h: ["언덕 반복", "언덕 스프린트", "언덕 8초 질주"] };
const kpick = (id, want, R2) => {
  const g = lib(id).g;
  for (const n of [id, ...(SHR[g] || []).filter((z) => z !== id).sort((p, q) => lib(q).a - lib(p).a)]) {
    const x = lib(n);
    if (x.a <= R2) return { id: n, m: Math.min(R2, Math.max(x.a, Math.min(x.b, n === id ? f5(want) : x.b))) };
  }
  return null;
};
const room = (T) => T < 15 ? 0 : T < 30 ? T - 5 : T - 10;
const isHd = (x) => x.k === "run" && (x.jm != null ? x.m >= 75 || /인터벌|템포|언덕|롱런/.test(x.n) : x.id !== FREE_) && (x.jm != null || (x.rc || "tfh".includes(lib(x.id).g) || x.m >= 75 || x.m >= 60 && (x.lg || lib(x.id).g === "l")));
const WRU = [[1, "처음 걷뛰기"], [2, "2분씩 걷뛰기"], [5, "5분씩 걷뛰기"], [10, "10분씩 걷뛰기"], [15, "15분씩 걷뛰기"]], enm = (w, m, L) => {
  if (!w.lv && w.c && m > w.c) {
    const n = WRU.filter((z) => z[0] <= w.c).at(-1)[1], x = lib(n);
    if (m >= x.a && m <= x.b) return n;
    if (m < 15) return "짧은 걷뛰기";
  }
  return L && m >= 60 ? "롱런" : m < 20 ? "짧은 이지런" : "이지런";
};
const ctg = () => {
  if (!newb()) return 999;
  if (!PR.on) return 1;
  const G = big(PR), i = Math.min(G.length - 1, wkno());
  return pover() ? G.at(-1).c || 1 : wkw(PR, i).c || Math.max(1, ...G.slice(0, i + 1).map((w) => w.c || 0));
}, wrn = (m, c) => {
  const z = WRU.filter((z2) => z2[0] <= c && lib(z2[1]).a <= m).at(-1);
  return z ? { id: z[1], m: Math.min(m, lib(z[1]).b) } : { id: "짧은 걷뛰기", m };
}, shr = (x, m) => {
  const c = ctg(), W = /걷뛰기/.test(x.id), u = W ? (WRU.find((z) => z[1] === x.id) || [x.id === "걷뛰기" ? 4 : 1])[0] : 0;
  if (W && u <= c && m >= lib(x.id).a && m <= lib(x.id).b) return { id: x.id, m };
  return W || m > c || c < 20 ? wrn(m, W ? Math.min(c, u) : c) : { id: m < 20 ? "짧은 이지런" : "이지런", m };
};
const wk0 = (p) => dm((p === PR && p.start ? pd(p.start) : T0).getDay());
const BC = /* @__PURE__ */ new Map();
function big(p) {
  const K = JSON.stringify([p.aim, p.kind, p.dist, p.now, p.goal, p.weeks, p.tm, p.long, p.lvl, p.m0, p.hurt, p.rd, p.race && p.race.d, p.str, p.rep, p.fin, p.wt, p.ad, p.sm, wk0(p), p.hb, S.who]);
  if (BC.has(K)) return BC.get(K);
  const n = p.tm.filter((x) => x).length, rp = p.rep || [], W0 = p.weeks - rp.length, H = (p.hurt || []).length;
  let G;
  if (p.aim === "str") {
    const k = W0 - Math.floor(W0 / 4), s0 = p.hb || 0, M = Math.max(10, Math.min(60, ...fitS(p.tm, { i: 0, s: 0 }, { str: p.str }, []).S.map((x) => f5(room(p.tm[x.d])))));
    let j = 0, ps = -1, pw = 0;
    G = Array.from({ length: W0 }, (_, i) => {
      const lt = i % 4 === 3 ? 1 : 0;
      if (!lt) j++;
      let s = stm(Math.min(STP.length - 1, (k === 5 && j > 3 ? j : j - 1) + s0), M, hno(p));
      while (s && STP[s][0] > pw + 1) s--;
      pw = Math.max(pw, STP[s][0]);
      const rp2 = !lt && s === ps;
      if (!lt) ps = s;
      return { i, ph: Math.min(2, Math.floor(i / W0 * 3)), name: lt ? "가볍게 쉬는 주" : rp2 ? "힘 지키기" : s0 && !i ? "몸 만들기" : STP[s][4], st: 1, lv: 1, s, lt };
    });
    let pv = 0, pn = 0, mx = null;
    G.forEach((w) => {
      const see = () => fitS(p.tm, { ...w, no: hno(p) }, { str: p.str }, []).S, sum = (S3) => S3.reduce((q, x) => q + x.m, 0);
      if (w.lt && mx) w.mx = mx;
      let S2 = see();
      if (!w.lt) {
        const hi = S2.length === pn ? pv + 10 : 999;
        for (let k2 = 0; k2 < 60 && sum(S2) > hi; k2++) {
          const x = S2.slice().sort((a2, b) => b.m - a2.m || b.d - a2.d)[0];
          if (x.m <= 5) break;
          w.mx = w.mx || Object.fromEntries(S2.map((z) => [z.d, z.m]));
          w.mx[x.d] = x.m - 5;
          S2 = see();
        }
        pv = sum(S2);
        pn = S2.length;
        mx = Object.fromEntries(S2.map((z) => [z.d, z.m]));
      }
      w.cap = S2.reduce((q, x) => q + x.m, 0);
    });
  } else {
    const wd = n > 1 ? D0.filter((d) => p.tm[d]).map(jd) : wdd(2, p.long), fd = p.rd != null ? dm(p.rd) : p.tm[dm(p.long)] ? dm(p.long) : D0.slice().sort((x, y) => p.tm[y] - p.tm[x] || y - x)[0], cut = Math.min(W0, rcut(p, fd)), b = build({ ...p, kind: "run", weeks: W0, cut, wd, long: wd.includes(p.long) ? p.long : wd[0], days: wd.length, str: 0, hurt: [] }), Lg = longs(p.lvl || 0, p.dist, W0, p.m0, cut), fast = p.aim === "time" || p.aim === "race";
    G = b.W.map((w, i) => {
      const s = w.s.filter((x) => !/대회처럼/.test(x.id)), fin = i === W0 - 1 && w.s.find((x) => /대회처럼/.test(x.id)), lj = wd.includes(p.long) ? p.long : wd[0], hd = s.filter((x) => "tfh".includes(lib(x.id).g)), ez = s.filter((x) => lib(x.id).g === "e" && x.d !== lj), ok = fast && !(H && i < 3);
      let easy = ez.length ? Math.max(...ez.map((x) => x.m)) : 30;
      const tg = (W0 - 1 - i) * 7 + fd;
      if (tg < 14 && i) easy = Math.max(15, Math.min(easy, tg < 11 ? 25 : 35));
      return { i, ph: w.ph, name: H && !i ? "달리기 쉬는 주" : w.name, lv: b.lv, long: Lg[i], key: ok && hd[0] ? hd[0].id : null, km: hd[0]?.m, key2: ok && hd[1] ? hd[1].id : null, km2: hd[1]?.m, easy, cap: Math.max(Lg[i] + easy, s.filter((x) => x.d !== lj).reduce((q, x) => q + x.m, 0) * (w.ph === 3 ? 0.8 : 1) + Lg[i]), nr: H && !i ? 1 : 0, tg, ...p.aim === "start" ? { sf: 1 } : {}, fin: fin ? p.aim === "start" ? { id: "이지런", m: 30 } : { id: fin.id, m: fin.m, rc: p.race ? 1 : 0 } : null };
    });
    G[W0 - 1].rd = p.rd == null ? null : dm(p.rd);
    evn(p, G);
    const z = G[W0 - 1];
    if (!p.lvl && p.dist === 5 && p.aim !== "start" && z.fin && Math.max(...G.map((w) => w.c || 0)) < 30) z.fin = { ...z.fin, id: "15분씩 걷뛰기", m: z.fin.m + 5 };
  }
  for (const r of rp.slice().sort((x, y) => x - y)) G.splice(r, 0, { ...G[Math.max(0, r - 1)] });
  G = G.map((w, i) => ({ ...w, at: i }));
  if (p.aim !== "str") G.push({ i: 9, at: G.length, ph: 3, lv: 1, name: "몸 푸는 주", rec: 1, easy: 25, cap: 50, long: 0, ...G.length && !G.at(-1).lv ? { c: G.at(-1).c || 1 } : {} });
  if (BC.size > 400) BC.clear();
  BC.set(K, G);
  wnam(p, G);
  return G;
}
const wnam = (p, G) => {
  let top = 0;
  G.forEach((w, i) => {
    if (w.st || w.rec || w.nr) return;
    const g = i ? 0 : wk0(p), R2 = fit(wT(p, i).map((v, d) => d < g ? 0 : v), wkw(p, i), { long: dm(p.long), str: p.str, sm: p.sm }).S.filter((x) => x.k === "run"), l = Math.max(0, ...R2.map((x) => x.m)), h = R2.filter((x) => "tfh".includes(lib(x.id).g));
    if (w.ph < 3 && R2.length) {
      if (w.lt) w.name = "가볍게 쉬는 주";
      else if (!w.lv && R2.every((x) => /걷뛰기/.test(x.id))) w.name = "걷고 달리기";
      else if (!w.lv && w.ph < 2) w.name = "쉬지 않고 달리기";
      else if (w.lv && h.length) {
        const t = h.some((x) => lib(x.id).g === "t"), f = h.some((x) => lib(x.id).g !== "t");
        if (w.ph > 1 ? !h.some((x) => /페이스런|속도런|1km|800m|VO2/.test(x.id)) : w.name === "버티는 힘" ? !t : !f) w.name = t ? "버티는 힘" : "속도 붙이기";
      } else if (w.lv && !w.ph) w.name = "기초 다지기";
      else w.name = top && l > top ? "거리 늘리기" : "꾸준히 달리기";
    }
    top = Math.max(top, l);
  });
};
const LSH = { 2: 0.6, 3: 0.5, 4: 0.45, 5: 0.4, 6: 0.36, 7: 0.36 }, vup = (v) => Math.ceil(v * 1.15 / 5 - 1e-9) * 5;
const evn = (p, G) => {
  const lg = dm(p.long), l0 = !G[0].lv, C = crun(p.dist, G.length), V = [], Ls = [], nd = p.tm.filter((v) => v >= 15).length;
  let pe = 0, ca = 0, pv = false, pk = 0, pl = 0;
  G.forEach((w, i) => {
    w.cap0 = w.cap;
    if (w.nr) {
      V.push(0);
      Ls.push(0);
      return;
    }
    const see = () => {
      const S2 = fit(p.tm, w, { long: lg, pv, str: p.str, sm: p.sm }).S.filter((x) => x.k === "run"), f = S2.find((x) => w.fin && x.lg), R2 = S2.filter((x) => x !== f);
      return { S: S2, R: R2, v: R2.reduce((q, x) => q + x.m, 0), L: R2.find((x) => x.lg) };
    }, last = Math.max(0, ...V.slice(-4)), ll = Math.max(0, ...Ls.slice(-4)), lt = i % 4 === 3 && w.ph < 3 && last > 0, dt = D0.filter((d) => p.tm[d] >= 15), tf = dt.length ? dt.reduce((q, d) => q + tvol(p, w.tg - d), 0) / dt.length : 1, tl2 = w.fin ? 1 : tlong(p, w.tg - lg), tp = tf < 1 && pk > 0;
    let lim = last ? vup(last) : 999;
    if (l0 && w.ph < 3) {
      w.c = Math.min(p.aim === "start" ? 30 : 999, C[i], ca ? ca < 20 ? CST.find((v) => v > ca) : cup(ca) : 1);
      if (w.c >= 20) w.long = lt ? w.long : w.c;
      w.easy = w.c < 15 ? w.long : w.c === 15 ? 20 : Math.min(w.c, Math.max(20, w.easy));
      if (w.c === 15 && nd < 2) w.long = 15;
    } else if (l0) w.c = Math.max(ca, 1);
    else if (ll) w.long = Math.min(w.long, upl(ll));
    if (lt) {
      lim = Math.max(30, f5(last * 0.85));
      w.long = Math.max(15, f5((Ls.at(-1) || ll) * 0.8));
      w.easy = Math.max(15, f5(Math.min(w.easy, pe || w.easy) * 0.8));
      if (l0 && w.c >= 20 && !w.hold) w.easy = Math.min(w.easy, w.c);
    }
    if (tp) lim = Math.min(lim, Math.max(15, f5(pk * tf)));
    if (!tl2) w.long = 0;
    else if (tl2 < 1) w.long = Math.max(15, Math.min(w.long, w.tg - lg < 7 ? 55 : 999, f5((pl || w.long) * tl2)));
    w.cap = Math.min(w.cap, lim);
    let z = see();
    for (let k = 0; k < 40 && z.L && z.L.m > 30 && z.R.length > 1 && z.L.m > z.v * (LSH[z.R.length] || 0.6) + 0.01; k++) {
      const o = [w.easy, w.cap], e = w.easy + 5;
      if (e <= (l0 ? Math.min(70, w.c) : 70)) {
        w.easy = e;
        w.cap = Math.min(lim, Math.max(w.cap, z.v) + 5 * (z.R.length - 1));
        const y = see();
        if (y.v > z.v && y.v <= lim) {
          z = y;
          continue;
        }
        [w.easy, w.cap] = o;
        if (!tp && y.v === z.v && z.v < lim) break;
      }
      if (z.L.m <= 35) break;
      w.long = z.L.m - 5;
      z = see();
    }
    for (let k = 0; k < 60 && z.v > lim; k++) {
      if (w.cap > lim) w.cap = lim;
      else if (w.easy > 15) w.easy -= 5;
      else if (w.long > 15 && !w.fin) w.long -= 5;
      else if ((lt || tp) && w.key) w.key = w.key2 = null;
      else if (w.cap > 15) w.cap -= 5;
      else break;
      z = see();
    }
    w.lt = lt && z.v <= last * 0.9 + 0.01 ? 1 : 0;
    V.push(z.v);
    const lm = z.L ? z.L.m : 0;
    Ls.push(lm);
    if (w.ph < 3) {
      pk = Math.max(pk, z.v);
      pl = Math.max(pl, lm);
    }
    pe = Math.max(0, ...z.R.filter((x) => !x.lg && !isHd(x)).map((x) => x.m));
    if (l0) ca = Math.max(ca, ...z.R.map((x) => /걷뛰기/.test(x.id) ? Math.min(w.c, x.m) : x.m));
    pv = z.S.some((x) => x.d === 6 && isHd(x));
  });
};
const smax = (p) => {
  const G = big(p), g = dm(T0.getDay());
  for (let s = 3; s; s--) if (G.every((w, i) => {
    const T = wT(p, i);
    if (w.st || w.rec || tnear(w) || !i && g || !T.some((v) => v)) return true;
    return !fit(T, wkw(p, i), { long: dm(p.long), str: s, sm: p.sm }).miss;
  })) return s;
  return 0;
};
const sfe = (p) => {
  const G = big(p);
  let m = p.sm;
  G.forEach((w, i) => {
    if (!i || w.rec || w.fin || tnear(w) || w.nr) return;
    for (const x of fit(p.tm, wkw(p, i), { long: dm(p.long), str: p.str, sm: p.sm }).S) if (x.k === "str") m = Math.min(m, x.m);
  });
  return m;
}, smn = (p) => {
  const L = [10, 15, 20, 30, 40, 50, 60].filter((m) => sfe({ ...p, sm: m }) >= m);
  return L.length ? L : [sfe({ ...p, sm: 10 })];
};
const wkd = (p, i) => {
  const m = wkmon(p, i);
  return D0.map((d) => iso(dadd(m, d)));
}, wT = (p, i) => p.wt && p.wt[i] || p.tm;
const offd = (p, k) => (p.off || []).some((o) => k >= o.a && k <= o.b), hurd = (p, k) => p.ht && k >= p.ht.a && k <= p.ht.b;
const wkw = (p, i) => {
  const G = big(p), w = { ...G[i], ...G[i].st ? { no: hno(p) } : {} }, ad = p.ad && p.ad[i];
  if (!ad || w.st || w.rec) return w;
  if (ad.hold && i) {
    w.long = Math.min(w.long, Math.max(20, G[i - 1].long));
    w.cap = Math.min(w.cap, G[i - 1].cap);
  }
  if (ad.f) {
    const q = (v) => v && Math.max(15, f5(v * ad.f));
    w.long = q(w.long);
    w.easy = q(w.easy);
    w.km = q(w.km);
    w.km2 = q(w.km2);
    w.cap = Math.max(w.long + w.easy, f5(w.cap * ad.f));
  }
  if (ad.e) w.key = w.key2 = null;
  return w;
};
function fit(T, w, q = {}) {
  const fx = q.fx || [], S2 = fx.slice(), R2 = T.map(room), nr = q.nr || [], ds = (x, y) => Math.abs(x - y), run = (d) => S2.find((x) => x.d === d && x.k === "run"), put = (x) => {
    S2.push(x);
    return x;
  };
  if (w.st) return fitS(T, w, q, S2);
  let tg = w.tg;
  if (w.fin) {
    const D = S2.find((x) => x.lg);
    if (D) tg = D.d;
    else {
      let d = w.rd;
      const no = (z) => q.pv && z === 0 && T.some((v, i) => i && v);
      if (d == null) d = T[q.long] && !no(q.long) ? q.long : D0.filter((z) => T[z] && !no(z)).sort((x, y) => T[y] - T[x] || y - x)[0];
      if (d != null) {
        tg = d;
        if (R2[d] > 0 || w.rd != null) put({ d, k: "run", ...w.fin, must: 1, lg: 1 });
        for (let z = d; z < 7; z++) R2[z] = 0;
      }
    }
  }
  const rm = (d) => tg == null || tg <= d ? 99 : tg - d, RL2 = R2.slice();
  D0.forEach((d) => R2[d] = Math.min(R2[d], tday(rm(d))));
  const free = () => D0.filter((d) => R2[d] >= 10 && !run(d) && !nr[d] && !w.nr), hd = () => [...S2.filter((x) => !x.gone && isHd(x)).map((x) => x.d), ...q.pv ? [-1] : [], ...q.nx ? [7] : []], near = (d) => hd().some((h) => ds(h, d) < 2);
  let cap = w.cap - S2.filter((x) => x.k === "run" && !x.own && !x.gone && !(w.fin && x.lg)).reduce((s, x) => s + x.m, 0), L = S2.find((x) => x.lg)?.d;
  const nd = D0.filter((d) => T[d] >= 15).length + (fx.some((x) => x.must) ? 1 : 0);
  if (w.rec) {
    const c = free();
    if (c.length) {
      const x = c[0], y = c.filter((d) => d > x + 1).at(-1);
      for (const d of [x, y]) if (d != null && S2.filter((z) => z.k === "run" && !z.own).length < 2) {
        const m = f5(Math.min(25, R2[d]));
        put({ d, k: "run", id: w.c ? enm({ c: w.c }, m) : m < 20 ? "짧은 이지런" : "이지런", m });
      }
    }
    return { S: S2.filter((x) => !fx.includes(x)), miss: 0 };
  }
  if (L == null && !(w.tg != null && rm(q.long) < 5)) {
    const c = free().filter((d) => rm(d) > 4);
    if (c.length) {
      const ok = c.filter((d) => !near(d)), C = ok.length ? ok : c;
      L = C.includes(q.long) && R2[q.long] >= 20 ? q.long : C.slice().sort((x, y) => R2[y] - R2[x] || y - x)[0];
      const m = Math.min(w.long, RL2[L], near(L) ? 55 : 999);
      put({ d: L, k: "run", id: enm(w, m, 1), m, must: 1, lg: 1 });
      cap -= m;
    }
  }
  if (nd > 1 && !S2.some((x) => x.must && !x.lg && x.k === "run")) {
    const c0 = free(), H = [...hd(), ...L != null ? [L] : []], far = (d2) => Math.min(9, ...H.map((h) => ds(h, d2)));
    let k = null, d;
    if (w.key) {
      const mn = lib(w.key).a, c = c0.filter((d2) => far(d2) > 1 && rm(d2) > 3).sort((x, y) => (R2[y] >= mn) - (R2[x] >= mn) || far(y) - far(x) || R2[y] - R2[x] || x - y);
      d = c[0];
      if (d != null && R2[d] >= 15) k = kpick(w.key, w.km, Math.min(R2[d], Math.max(20, cap)));
    }
    if (!k) {
      if (!w.lv && w.c === 15 && !w.fin && L != null && S2.some((x) => x.d === L && x.m > 15)) w = { ...w, easy: 15 };
      d = c0.slice().sort((x, y) => R2[y] - R2[x] || far(y) - far(x) || x - y)[0];
      if (d != null) {
        const m = Math.min(w.easy, R2[d], Math.max(15, cap));
        k = { id: enm(w, m), m };
      }
    }
    if (k) {
      put({ d, k: "run", ...k, ...rm(d) > 3 ? { must: 1 } : {} });
      cap -= k.m;
    }
    if (w.key2 && nd >= 5) {
      const c = free().filter((d2) => rm(d2) > 7 && Math.min(9, ...[...hd(), L ?? -9].map((h) => ds(h, d2))) > 1 && R2[d2] >= lib(w.key2).a).sort((x, y) => R2[y] - R2[x] || x - y)[0];
      if (c != null && cap >= lib(w.key2).a) {
        const z = kpick(w.key2, w.km2, Math.min(R2[c], cap));
        put({ d: c, k: "run", ...z });
        cap -= z.m;
      }
    }
  }
  for (const d of free().sort((x, y) => R2[y] - R2[x] || x - y)) {
    const m = f5(Math.min(w.easy, R2[d], cap));
    if (m < 15) continue;
    put({ d, k: "run", id: enm(w, m), m });
    cap -= m;
  }
  if (w.lv > 1) {
    for (const x of S2) if (!fx.includes(x) && !x.must && x.id === "이지런" && x.m <= 40 && hd().includes(x.d - 1)) x.id = "회복주";
  }
  let n = (q.str || 0) - S2.filter((x) => x.k === "str" && !x.own).length;
  const eve = (d) => S2.some((x) => x.k === "run" && !x.gone && (x.lg || isHd(x)) && x.d === d + 1), hs = S2.filter((x) => x.k === "str").slice(), ph = (d, m) => {
    const x = put({ d, k: "str", m, z: eve(d) || rm(d) < 3 && !w.sf ? 1 : 0 });
    hs.push(x);
    n--;
  };
  const sd = D0.filter((d) => R2[d] >= 5), sm = q.sm || 15;
  for (const [adj, cut, mu, mn, big_] of [[0, 0, 0, 10, 0], [0, 30, 0, 10, 0], [1, 0, 0, 10, 0], [1, 30, 0, 10, 0], [1, 25, 1, 10, 0], [1, 0, 0, 5, 0], [1, 20, 1, 5, 0], [1, 15, 1, 5, 0], [1, 0, 0, 10, 1], [1, 30, 1, 10, 1], [1, 0, 0, 5, 1], [1, 20, 1, 5, 1]]) for (const d of sd.slice().sort((x, y) => eve(x) - eve(y) || x - y)) {
    if (n < 1 || hs.some((x) => x.d === d || !adj && ds(x.d, d) < 2) || rm(d) < 2 && !(w.sf && big_) || rm(d) === 2 && !w.sf && !big_) continue;
    const r = S2.find((x) => x.d === d && x.k === "run" && !x.gone), old = r && fx.includes(r), hv = r && (r.lg || isHd(r));
    if (hv && !big_ || w.fin && r && r.lg) continue;
    const sp = f5(R2[d] - (r && !old ? r.m : 0)), lo = r ? Math.max(20, f5(r.m * 0.6)) : 0, wt = big_ || rm(d) < 8 ? Math.min(10, sm) : sm;
    if (!cut) {
      if (sp >= mn) {
        let m = Math.min(wt, sp);
        if (m < wt && r && !old && !r.must && !hv && r.m - (wt - m) >= lo) {
          r.m -= wt - m;
          m = wt;
        }
        ph(d, m);
      }
    } else if (r && !old && (!r.must || mu) && r.m >= cut && !isHd(r)) {
      const m = mn < 10 ? mn : Math.max(mn, Math.min(wt, f5(R2[d] - lo)));
      r.m = Math.max(r.m - m, Math.min(r.m, f5(R2[d] - m)));
      if (r.m < lib(r.id).a) r.id = enm(w, r.m);
      ph(d, m);
    }
  }
  return { S: S2.filter((x) => !fx.includes(x)), miss: tnear(w) ? 0 : Math.max(0, n) };
}
function fitS(T, w, q, S2) {
  const fx = S2.slice(), R2 = T.map(room);
  let n = (q.str || 2) - S2.filter((x) => x.k === "str" && !x.own).length;
  const c = D0.filter((d) => R2[d] >= 10 && !S2.some((x) => x.d === d && x.k === "str")), free = c.slice();
  let best = [], bc = 1e9;
  const go2 = (o, i) => {
    if (o.length && o.length <= n) {
      let k = -(o.length * 50);
      const A2 = [...o, ...fx.filter((x) => x.k === "str" && !x.gone).map((x) => x.d)].sort((x, y) => x - y);
      for (let j = 1; j < A2.length; j++) k += A2[j] - A2[j - 1] < 2 ? 20 : A2[j] - A2[j - 1] === 2 ? 1 : 0;
      k -= o.reduce((s, d) => s + R2[d], 0) / 50;
      if (k < bc) {
        bc = k;
        best = o;
      }
    }
    if (o.length < n) for (let j = i; j < free.length; j++) go2([...o, free[j]], j + 1);
  };
  go2([], 0);
  const H = [...best.map((d) => ({ d })), ...fx.filter((x) => x.k === "str")].sort((x, y) => x.d - y.d), odd = (w.at ?? w.i) * (q.str || 2);
  let mu = fx.filter((x) => x.must).length, ty = "", cn = 0;
  H.forEach((h, j) => {
    const nr = H[j - 1] && !H[j - 1].gone && h.d - H[j - 1].d < 2, nx = H[j + 1] && !H[j + 1].gone && H[j + 1].d - h.d < 2;
    if (!h.gone) ty = nr ? ty === "L" ? "U" : "L" : nx ? "L" : "AB"[(odd + cn) % 2];
    if (!h.k || h.src === "p") cn++;
    if (h.k || !best.includes(h.d)) return;
    const id = stx(ty, w.s || 0, w.lt, Math.max(w.mx ? 5 : 10, Math.min(w.mx ? w.mx[h.d] ?? Math.max(...Object.values(w.mx)) : 60, f5(Math.min(60, R2[h.d])))), w.no);
    S2.push({ d: h.d, k: "str", sid: id, m: SET(id).m, z: 0, ...mu < 2 ? { must: 1 } : {} });
    mu++;
    n--;
  });
  return { S: S2.filter((x) => !fx.includes(x)), miss: Math.max(0, n) };
}
const hno = (p) => [...new Set([...p.hurt || [], ...p.ht ? p.ht.k : []].flatMap((h) => HURT[h][2]))], sid = (p, m, z, i, w = i) => p.aim !== "str" && !p.lvl && !z && w < 4 && xez(m, hno(p), w > 0) || hmk(m, z ? "up+core" : "rn", { no: hno(p), z: p.aim === "str" ? i % 3 : 0 });
function wsim(p, i = 0) {
  const at = (j, pv2) => {
    const g2 = j ? 0 : dm(T0.getDay());
    return [fit(wT(p, j).map((v, d) => d < g2 ? 0 : v), wkw(p, j), { pv: pv2, long: dm(p.long), str: p.str, sm: p.sm }), g2];
  };
  let pv = (Plan.d[iso(dadd(wkmon({ start: TODAY }, 0), -1))] || []).some((x) => isHd(x) && x.done), r, g;
  for (let j = 0; j <= i; j++) {
    [r, g] = at(j, pv);
    pv = r.S.some((x) => x.d === 6 && isHd(x));
  }
  const s6 = p.aim !== "str" && r.S.find((x) => x.d === 6 && x.k === "str" && !x.z);
  if (s6 && i + 1 < big(p).length && at(i + 1, pv)[0].S.some((x) => x.d === 0 && isHd(x))) s6.z = 1;
  r.S.forEach((x, j) => {
    if (x.k === "str") {
      x.id = x.sid || sid(p, x.m, x.z, i + j, i);
      x.m = SET(x.id).m;
    }
  });
  return { ...r, gone: g };
}
const Plan = { d: S.plan || {}, uid: 1, mk(k, id, m, src) {
  return { u: "u" + Date.now().toString(36) + this.uid++, k, id, m, n: k === "str" ? SET(id).n : id, src };
}, init() {
  this.d = S.plan || this.d;
  for (const k in this.d) this.d[k].forEach((x) => {
    if (x.id === "그냥 달리기") x.id = x.n = FREE_;
  });
  if (PR.start === PRD.start && (PR.now === 2520 || !PR.tm)) Object.assign(PR, JSON.parse(JSON.stringify(PRD)));
  if (PR.start === PRD.start && !PR.hk && PR.goal === PRD.goal) PR.hk = [PR.tm, PR.dist, PR.goal, PR.weeks] + "";
  if (!PR.tm && PR.start) {
    const p = pbase();
    Object.assign(p, { start: PR.start, on: PR.on, rw: Math.max(0, wkraw()), wa: wkraw() });
    pfix(p, "");
    Object.assign(PR, p);
  }
  for (const k in this.d) this.d[k].forEach((x) => {
    if (x.k === "str") {
      x.n = SET(x.id).n;
      if (!/^x\d/.test(x.id)) x.m = setm(x.id, x.rd, x.mv);
    }
  });
  if (!S.plan || S.plv !== 3) {
    for (const k in this.d) this.d[k] = this.d[k].filter((x) => !["p", "w"].includes(x.src));
    S.plv = 3;
  }
  for (const k in this.d) this.d[k].sort((p, q) => !!q.done - !!p.done);
  this.save();
  roll();
}, sample() {
  if (!PR.on) return;
  this.fill(PR, 1);
  for (let i = 0; i <= wkno(); i++) wkd(PR, i).forEach((k) => {
    if (k < TODAY) (this.d[k] || []).forEach((x) => {
      if (x.src === "p" && !(i === 2 && x.must && !x.lg)) x.done = 1;
    });
  });
}, save() {
  S.plan = this.d;
  S.prog = PR;
  save();
}, fill(p, all, re2) {
  const G = big(p), lo = all ? p.start : TODAY;
  for (const k in this.d) if (k >= lo) this.d[k] = this.d[k].filter((x) => x.src !== "p" || x.done || x.hd);
  p.ms = {};
  G.forEach((_, i) => {
    const ks = wkd(p, i);
    if (ks[6] < lo) return;
    const T = wT(p, i).slice(), us = D0.map(() => 0), fx = [], nr = ks.map((k) => !!hurd(p, k)), lost = [];
    ks.forEach((k, d) => {
      for (const x of this.d[k] || []) {
        if (k < TODAY && !x.done && !all) {
          if (x.src === "p" && !x.sk) {
            if (re2 && x.must) lost.push(x);
            else if (x.must || x.k === "str") fx.push({ ...x, d, gone: 1 });
          }
          continue;
        }
        if (k >= lo) us[d] += dmin(x);
        fx.push({ ...x, d, m: dmin(x), own: x.src !== "p" });
      }
      if (k < lo || offd(p, k)) T[d] = 0;
      else if (us[d]) {
        const v = room(T[d]) - us[d];
        T[d] = v < 10 ? 0 : v + (v < 25 ? 5 : 10);
      }
    });
    ((p.dl || {})[i] || []).forEach((x) => fx.push({ ...x, gone: 1 }));
    const y = iso(dadd(pd(ks[0]), -1)), pv = (this.d[y] || []).some((x) => isHd(x) && (all || x.done || y >= TODAY)), nx = (this.d[iso(dadd(pd(ks[6]), 1))] || []).some((x) => isHd(x) && (x.done || x.hd || x.src !== "p")), r = fit(T, wkw(p, i), { fx, nr, pv, nx, long: dm(p.long), str: nr.some(Boolean) ? Math.max(2, p.str || 0) : p.str, sm: p.sm || 15 });
    if (r.miss && T.some((v) => v >= 15)) p.ms[i] = r.miss;
    r.S.forEach((x, j) => {
      const id = x.k === "str" ? x.sid || sid(p, x.m, x.z, i + j, i) : x.id;
      (this.d[ks[x.d]] = this.d[ks[x.d]] || []).push({ ...this.mk(x.k, id, x.k === "str" ? SET(id).m : x.m, "p"), ...x.must ? { must: 1 } : {}, ...x.lg ? { lg: 1 } : {}, ...x.rc ? { rc: 1, ...p.race ? { n: p.race.n, rl: rdl(p.dist) } : {} } : {} });
    });
    if (lost.length && r.S.some((x) => x.must)) lost.forEach((x) => {
      x.sk = 1;
      x.lost = 1;
    });
  });
  this.eves(p, lo);
  for (const k in this.d) if (k >= lo) this.d[k].sort((x, y) => !!y.done - !!x.done || (x.k === "str") - (y.k === "str"));
  this.save();
}, eves(p, lo) {
  for (const k in this.d) {
    if (k < lo) continue;
    const h = (this.d[iso(dadd(pd(k), 1))] || []).some((x) => isHd(x) || x.lg);
    if (h) {
      for (const x of this.d[k]) if (x.src === "p" && x.k === "str" && !x.done && !x.hd && /^x\d+\.(p\.rn|u\.first)/.test(x.id) && p.aim !== "str") {
        x.id = sid(p, xpar(x.id).m, 1, 0);
        x.m = SET(x.id).m;
        x.n = SET(x.id).n;
      }
    }
  }
}, find(u) {
  for (const k in this.d) {
    const i = this.d[k].findIndex((x) => x.u === u);
    if (i >= 0) return [k, i, this.d[k][i]];
  }
} };
const col = (x) => x.k === "str" ? "s" : x.id === FREE_ ? "x" : lib(x.id).g === "h" ? "f" : lib(x.id).g;
IC.swap = "M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4";
let FREE_ = "자유 러닝", tdl = () => Plan.d[TODAY] || [], lft = () => tdl().filter((x) => !x.done && x.jm == null), jml = () => tdl().filter((x) => !x.done && x.jm != null && JM[x.jm]).sort((p, q) => JM[p.jm].t < JM[q.jm].t ? -1 : 1), jnm = (x) => `${jt(JM[x.jm].t)} 정모`, dne = () => tdl().filter((x) => x.done), dmin = (x) => x.done && x.did || x.m, tdm = (L) => L.reduce((s, x) => s + dmin(x), 0), toff = () => {
  $("#toast").className = "";
}, D7 = () => Array.from({ length: 7 }, (_, i) => iso(dadd(T0, i)));
const dsrt = (k) => {
  const L = Plan.d[k] || [];
  Plan.d[k] = [...L.filter((x) => x.done), ...L.filter((x) => !x.done)];
};
const dput = (k, x, front) => {
  dsrt(k);
  delete x.sk;
  const L = Plan.d[k];
  front || x.k === "run" ? L.splice(L.filter((y) => y.done).length, 0, x) : L.push(x);
  if (k === TODAY) HB.c = "day";
  return x;
};
const tkey = (k, id) => k === "run" ? "r:" + id : "s:" + hfk(id), tfind = (k, id, d = TODAY) => (Plan.d[d] || []).find((x) => !x.done && tkey(x.k, x.id) === tkey(k, id));
const dnm = (k) => k === TODAY ? "오늘" : k === iso(dadd(T0, 1)) ? "내일" : WD[pd(k).getDay()] + "요일", mshort = (m) => hm(m), lead1 = (x) => leads([x.id])[0];
const dpic = (x, w = 52) => x.k === "str" ? m3((x.mv || []).filter(mvk)[0] || lead1(x)) : trk(w, segs(x.id, x.m));
const hdn = (k) => (Plan.d[k] || []).filter((x) => isHd(x) && !x.lost && (x.done || k >= TODAY)).length, rgap = (k) => [1, 2, 3].find((n) => (Plan.d[iso(dadd(pd(k), n))] || []).some(rday)) || 0, hwarn = (t, ...K) => K.some((k) => hdn(k) > 1) ? t + ". 힘든 훈련 겹침" : K.some((k) => hdn(k) && rgap(k)) ? t + `. 대회 ${rgap(K.find((k) => hdn(k) && rgap(k)))}일 전` : K.some((k) => nb(k)) ? t + ". 힘든 훈련 이틀 연속" : t;
const rday = (x) => !!(x && x.rc && !x.done && x.rl), rdl = (d) => d === 42 ? "풀코스" : d === 21 ? "하프" : d + "km";
const adb = (k, id, m) => {
  const x = tfind(k, id);
  return `<button class="adb ${x ? "on" : ""}" data-k="${k}" data-id="${id}" data-m="${m}" aria-pressed="${!!x}" aria-label="${x ? "오늘에서 빼기" : "오늘에 담기"}" ${a("tadd", k, id, m)}>${x ? `<small>오늘</small><b>${mshort(x.m)}</b>` : "<b>담기</b>"}</button>`;
};
const dtg = (k, id) => {
  const ds = D7().slice(1).filter((d) => tfind(k, id, d)).slice(0, 2).map((d) => WD[pd(d).getDay()]).join(", "), dn = dne().some((x) => tkey(x.k, x.id) === tkey(k, id));
  return `<i class="dtg" data-k="${k}" data-id="${id}">${dn ? ic("check", 15) : ""}${ds ? `<em>${ds}${ds.length < 2 ? "요일" : ""}</em>` : ""}</i>`;
};
function dref() {
  Plan.save();
  const c = cur();
  if (c.n === "train" && ["cal", "prog"].includes(TS.t) && stack.length === 1 || c.n === "prog") re();
  else {
    $$("#view .adb").forEach((b) => b.outerHTML = adb(b.dataset.k, b.dataset.id, b.dataset.m));
    $$("#view .dtg").forEach((b) => b.outerHTML = dtg(b.dataset.k, b.dataset.id));
    const f = $("#app>.fix");
    if (f && c.n === "run") f.innerHTML = rfix(c.p);
    if (f && c.n === "set") f.innerHTML = sfix(c.p);
    bar();
  }
  if ($("#hubx")) hdraw();
}
const dun = (f) => () => {
  f();
  dref();
}, dcut = (u) => {
  const f = Plan.find(u);
  return f && Plan.d[f[0]].splice(f[1], 1)[0];
};
const IT = { h: 0 }, kp = () => {
  IT.h = $("#hubx") ? 1 : $("#dkp") ? IT.h : 0;
}, dsh = (h) => {
  const had = !!$("#dkp");
  sheet(`<div id="dkp">${h}</div>`);
  if (had) $(".sh").style.animation = "none";
};
A.close = () => {
  const h = $("#dkp") && IT.h;
  IT.h = 0;
  h ? hub() : closeSheet();
};
const dend = () => {
  if (!$("#dkp") && $("#hubx")) return;
  A.close();
};
const dayc = (k, on, f, ...x) => {
  const d = pd(k);
  return `<button class="dyc ${on ? "on" : ""}" aria-pressed="${on}" ${a(f, ...x, k)}><span class="s13 b">${k === TODAY ? "오늘" : WD[d.getDay()]}</span><span class="n">${d.getDate()}</span><span class="row dyd">${(Plan.d[k] || []).slice(0, 3).map((z) => `<i style="background:${TC[col(z)]}"></i>`).join("")}</span></button>`;
};
const DP = {};
function dpk(cb, sel, t = "언제 할까요") {
  kp();
  DP.f = cb;
  dsh(`<div class="p"><h2 class="h2">${t}</h2><div class="dy7">${D7().map((k) => dayc(k, k === sel, "dpk")).join("")}</div></div>`);
}
A.dpk = (k) => DP.f(k);
A.mvd = (u) => dpk((k) => A.mv(u, k), Plan.find(u)[0]);
function fly(b) {
  const s = b && b.closest && b.closest(".row")?.querySelector("svg,canvas"), t = $("#band") || $("#bar .st");
  if (!s || !t || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const p = $("#app").getBoundingClientRect(), r = s.getBoundingClientRect(), q = t.getBoundingClientRect();
  if (!q.width) return;
  const g = document.createElement("div");
  let c = s.cloneNode(true);
  if (s.tagName === "CANVAS") {
    c.removeAttribute("data-mvp");
    c.width = s.width;
    c.height = s.height;
    c.getContext("2d").drawImage(s, 0, 0);
  }
  c.style.cssText = "width:100%;height:100%;display:block";
  g.append(c);
  g.style.cssText = `position:absolute;left:${r.left - p.left}px;top:${r.top - p.top}px;width:${r.width}px;height:${r.height}px;z-index:20;pointer-events:none`;
  $("#app").append(g);
  const x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2;
  g.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * 0.3}px,${y * 0.35 - 26}px) scale(1.05)`, opacity: 1, offset: 0.4 }, { transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0.2 }], { duration: 420, easing: "cubic-bezier(.4,.1,.5,1)" }).onfinish = () => g.remove();
  setTimeout(() => g.remove(), 700);
}
const dnew = (k, id, m, rd) => {
  const x = Plan.mk(k, id, +m);
  if (+rd) x.rd = +rd;
  return x;
};
const dsay = (x) => toast(hwarn("오늘에 담음", TODAY), dun(() => dcut(x.u)), ["다른 날로", () => A.mvd(x.u)]);
A.tadd = (k, id, m, b) => {
  const y = tfind(k, id);
  if (y) return A.del(y.u);
  const x = dput(TODAY, dnew(k, id, m));
  fly(b);
  dref();
  dsay(x);
};
A.tget = (k, id, m, rd) => {
  const x = dput(TODAY, dnew(k, id, m, rd));
  dref();
  dsay(x);
};
A.tset = (u, id, m, rd) => {
  const x = Plan.find(u)[2], o = { ...x };
  Object.assign(x, { id, m: +m, n: x.k === "str" ? SET(id).n : id }, +rd ? { rd: +rd } : {});
  dref();
  toast(hm(+m) + "으로 변경", dun(() => Object.assign(x, o)));
};
const dbtn = (k, id, m, rd = "") => {
  const y = tfind(k, id);
  return y ? y.m === +m ? `<button class="btn gh" ${a("del", y.u)}>오늘에서 빼기</button>` : `<button class="btn go" ${a("tset", y.u, id, m, rd)}>${hm(m)}으로 바꾸기</button>` : `<button class="btn go" ${a("tget", k, id, m, rd)}>${ic("plus", 20)}오늘에 담기</button>`;
}, fxs = (at, i, n, f) => `<button class="fxs" ${at}>${ic(i, 20, f)}<b>${n}</b></button>`;
A.tocal = (id, m, k = "run", rd = "") => dpk((d) => {
  const x = dput(d, dnew(k, id, m, rd));
  dend();
  dref();
  toast(hwarn(dnm(d) + "에 담음", d), dun(() => dcut(x.u)));
});
const ezof = (x, k) => x.src === "p" && x.k === "run" && k >= TODAY ? (Plan.d[k] || []).find((y) => y.u !== x.u && y.src === "p" && y.k === "run" && !y.done && !y.must && !y.lg && !isHd(y)) : null, mvsay = (x, y, k) => `${dnm(k)} ${y.n}${y.n === x.n ? " " + hm(y.m) : ""} 대신 ${x.n}${y.n === x.n ? " " + hm(x.m) : ""}`;
const dlx = (o, y) => {
  const i = PR.on ? wkof(o) : -1, L = PR.dl && PR.dl[i];
  if (!L) return;
  const j = L.findIndex((t) => t.id === y.id && t.k === y.k && t.m === y.m);
  if (j >= 0) L.splice(j, 1);
  if (!L.length) delete PR.dl[i];
};
const mvto = (u, k) => {
  const f = Plan.find(u);
  if (!f || f[0] === k) return null;
  const [o, , x] = f, sn = JSON.stringify([Plan.d, PR.dl || {}]), wn = (q) => PR.on ? wkof(q) : -1;
  if (x.src === "p" && !x.ho) x.ho = { k: o, must: x.must, lg: x.lg };
  if (x.ev && x.ev.k === o) {
    dlx(o, x.ev.y);
    dput(o, x.ev.y);
  }
  delete x.ev;
  const y = ezof(x, k);
  if (y) {
    x.ev = { k, y: { ...y } };
    hand(y, k, null);
    dcut(y.u);
  }
  if (x.ho && wn(o) !== wn(x.ho.k)) {
    x.hd = 1;
    if (wn(k) === wn(x.ho.k)) {
      dlx(x.ho.k, x);
      if (x.ho.must) x.must = 1;
      if (x.ho.lg) x.lg = 1;
    }
  } else hand(x, o, k);
  if (x.ho && k === x.ho.k) delete x.ho;
  dcut(u);
  dput(k, x);
  return { x, y, say: hwarn(y && !(y.id === x.id && y.m === x.m) ? mvsay(x, y, k) : (k === TODAY ? "오늘로" : dnm(k) + "로") + " 이동", k), undo() {
    const [d, l] = JSON.parse(sn);
    Plan.d = d;
    PR.dl = l;
  } };
};
const mvout = (u) => {
  const f = Plan.find(u);
  if (!f) return null;
  const [o, , x] = f, sn = JSON.stringify([Plan.d, PR.dl || {}]);
  hand(x, o, null);
  dcut(u);
  if (x.ev && x.ev.k === o) {
    dlx(o, x.ev.y);
    dput(o, x.ev.y);
  }
  return { x, undo() {
    const [d, l] = JSON.parse(sn);
    Plan.d = d;
    PR.dl = l;
  } };
};
A.mv = (u, k) => {
  const f = Plan.find(u);
  if (!f) return;
  if (rday(f[2]) && k !== f[0]) {
    dend();
    dref();
    return toast("대회 날짜는 변경할 수 없어요");
  }
  if (f[2].jm != null && k !== f[0]) {
    dend();
    dref();
    return toast("정모 날짜는 변경할 수 없어요");
  }
  if (f[0] === k) return dend();
  const r = mvto(u, k);
  dend();
  dref();
  toast(r.say, dun(r.undo));
};
A.del = (u, q) => {
  const f = Plan.find(u);
  if (!f) return;
  if (rday(f[2]) && q !== 1) return A.rday(u);
  if (f[2].jm != null && !f[2].done && q !== 1 && MT.joined[f[2].jm]) {
    dend();
    if (JM[f[2].jm].mine) return go("jm", { i: f[2].jm });
    return A.join(f[2].jm);
  }
  const [k, , x] = f, un = HM.cut(u);
  if (q === 1) return;
  dend();
  dref();
  toast(`${x.n} 빼기`, dun(un), x.done ? null : ["다른 날로", () => dpk((d) => {
    dput(d, x);
    dend();
    dref();
    toast(hwarn(dnm(d) + "에 담음", d), dun(() => dcut(x.u)));
  }, k)]);
};
A.hfst = (u) => {
  HM.move(u);
  dref();
};
A.skp = (u) => {
  const x = Plan.find(u)[2];
  x.sk = 1;
  dref();
  toast("건너뜀", dun(() => delete x.sk));
};
A.again = (u) => {
  const z = Plan.find(u)[2], x = dput(TODAY, { ...z, u: Plan.mk(z.k, z.id, z.m).u, done: void 0, did: void 0, sc: void 0, dk: void 0, src: void 0, must: void 0, lg: void 0, hd: void 0, fl: void 0, ev: void 0, ho: void 0, pf: void 0, ss: void 0 }, 1);
  dend();
  dref();
  toast("오늘에 담음", dun(() => dcut(x.u)));
};
const dlim = (v, lo, hi) => v < lo ? (toast(`최소 ${hsh(lo)}`), 0) : v > hi ? (toast(`최대 ${hsh(hi)}`), 0) : 1;
function tadj(u, n) {
  n = +n;
  const f = Plan.find(u)[2];
  const up = (v) => n > 0 ? Math.floor(v / 5) * 5 + 5 : Math.ceil(v / 5) * 5 - 5;
  if (f.k === "run") {
    const L = lib(f.id), v = up(f.m);
    if (!dlim(v, L.a, L.b)) return;
    f.m = v;
  } else if (/^x\d/.test(f.id) && !f.mv && !SET(f.id).c) {
    const v = up(f.m);
    if (!dlim(v, 5, 60)) return;
    const id = xre(f.id, v);
    f.id = id;
    f.m = v;
    f.rd = SET(f.id).rd;
  } else {
    const d = (f.rd || SRD(f.id)) + n;
    if (d < 1 || d > 4) return toast(d < 1 ? "1세트는 해요" : "4세트면 충분해요");
    f.rd = d;
    f.m = setm(f.id, d, f.mv);
  }
  if (f.src === "p") f.hd = 1;
  dref();
}
A.itm = (u, n) => {
  tadj(u, n);
  A.item(u);
};
const dlog = (k, id, m, u) => {
  let z, f = u && Plan.find(u);
  if (!f || f[2].done) {
    const y = tfind(k, id);
    f = y && Plan.find(y.u);
  }
  if (f) {
    const x = f[2];
    if (f[0] !== TODAY) {
      dcut(x.u);
      dput(TODAY, x);
    }
    x.done = 1;
    x.did = m;
    z = x;
  } else {
    const x = z = Plan.mk(k, id, m);
    x.done = 1;
    (Plan.d[TODAY] = tdl()).push(x);
  }
  dsrt(TODAY);
  Plan.save();
  return z;
};
function band() {
  let e = $("#band");
  if (pon()) {
    const k = "p" + S.th + pid();
    if (e && e._k === k) return;
    e && e.remove();
    e = document.createElement("div");
    e.id = "band";
    e.className = "pk";
    e._k = k;
    $("#app").append(e);
    return pband(e);
  }
  if (e && e.className === "pk") {
    e.remove();
    e = null;
  }
  const L = lft();
  if (!L.length || stack.length !== 1 || cur().n !== "train") {
    e && e.remove();
    return;
  }
  const key = S.th + JSON.stringify(L.map((x) => [x.id, x.m]));
  if (!e) {
    e = document.createElement("button");
    e.id = "band";
    e.dataset.a = "hub";
    $("#app").append(e);
  }
  if (e._k === key) return;
  e._k = key;
  e.setAttribute("aria-label", `오늘 할 것 ${L.length}개, 시작 창 열기`);
  e.innerHTML = `<span class="bnp">${L.slice(0, 3).map((x) => `<span>${dpic(x, 40)}</span>`).join("")}</span><span class="f1"><small>오늘 할 것</small><b class="el">${L.length}개, ${hm(tdm(L))}</b></span>${ic("right", 20)}`;
  Mv.scan(e);
}
const bdg = () => {
  const n = lft().length + jml().length;
  return n ? `<i class="tdn n">${n}</i>` : dne().length ? `<i class="tdn">${ic("check", 14)}</i>` : "";
};
const mswap = (y) => {
  if (!y.must || y.k !== "run" || !PR.on) return null;
  const ks = wkd(PR, wkno()).filter((k) => k >= TODAY), hdk = (k) => (Plan.d[k] || []).some((x) => isHd(x) && (x.done || k >= TODAY));
  for (const k of ks) {
    const e = (Plan.d[k] || []).find((x) => x.src === "p" && !x.done && !x.must && x.k === "run" && lib(x.id).g === "e");
    if (!e || e.id === y.id && e.m >= y.m) continue;
    if (isHd(y) && (hdk(iso(dadd(pd(k), -1))) || hdk(iso(dadd(pd(k), 1))))) continue;
    const T = wT(PR, wkno())[dm(pd(k).getDay())], R2 = Math.max(e.m, room(T) - (Plan.d[k] || []).filter((x) => x !== e && !x.done).reduce((s, x) => s + x.m, 0)), z = y.m <= R2 ? { id: y.id, m: y.m } : "tfh".includes(lib(y.id).g) ? kpick(y.id, y.m, R2) : R2 >= lib(y.id).a ? { id: y.id, m: f5(R2) } : shr(y, f5(R2));
    if (z) return { k, e, z };
  }
  return null;
};
A.msw = (u) => {
  const f = Plan.find(u), y = f[2], w = mswap(y);
  if (!w) return A.mv(u, TODAY);
  const o = psnap();
  dcut(w.e.u);
  dcut(u);
  const x = { ...y, ...w.z, n: w.z.id, hd: 1 };
  delete x.sk;
  (Plan.d[w.k] = Plan.d[w.k] || []).unshift(x);
  dsrt(w.k);
  Plan.d[f[0]].splice(f[1], 0, { ...y, u: y.u + "x", sk: 1, lost: 1 });
  dref();
  toast(mvsay(x, w.e, w.k), () => pback(o));
};
function misd() {
  const y = (Plan.d[iso(dadd(T0, -1))] || []).find((x) => !x.done && !x.sk);
  if (!y) return "";
  const w = mswap(y);
  return `<div class="p"><div class="msd" id="msd"><span class="mpi">${dpic(y, 44)}</span><span class="f1"><small>어제 놓침</small><b class="el">${y.n}</b></span><button class="chip" ${a("skp", y.u)}>건너뛰기</button><button class="chip on" ${w ? a("msw", y.u) : a("mv", y.u, TODAY)}>${w && w.k !== TODAY ? dnm(w.k) + "로" : "오늘로"}</button></div></div>`;
}
const hand = (x, o, k) => {
  if (x.src !== "p" || x.done) return () => {
  };
  const z = { ...x }, i = PR.on ? wkof(o) : -1, t = { d: dm(pd(o).getDay()), k: x.k, id: x.id, m: x.m, must: x.must, lg: x.lg };
  x.hd = 1;
  const out = k === null || PR.on && wkof(k) !== i;
  if (out && i >= 0) {
    PR.dl = PR.dl || {};
    (PR.dl[i] = PR.dl[i] || []).push(t);
    if (k !== null) {
      delete x.must;
      delete x.lg;
    }
  }
  return () => {
    x.hd = z.hd;
    if (z.must) x.must = 1;
    if (z.lg) x.lg = 1;
    if (out && i >= 0 && PR.dl && PR.dl[i]) PR.dl[i] = PR.dl[i].filter((q) => q !== t);
  };
};
const TS = { t: "", cd: TODAY, cm: null, ws: iso(dadd(T0, -((T0.getDay() + 6) % 7))), m: 45, g: "all", mon: false, by: "t", km: 10, q: "" };
const TT = [["prog", "프로그램"], ["run", "러닝"], ["str", "헬스"], ["cal", "달력"]];
R.train = (p) => {
  if (p.t) {
    TS.t = p.t;
    delete p.t;
  }
  if (!TT.some((q) => q[0] === TS.t)) TS.t = TT.some((q) => q[0] === S.ttb) ? S.ttb : "prog";
  if (!p.pv) S.ttb = TS.t;
  return `<div class="hero"><div style="height:8px"></div><div class="seg" role="tablist">${TT.map(([k, n]) => `<button role="tab" aria-selected="${TS.t === k}" class="${TS.t === k ? "on" : ""}" ${a("tt", k)}>${n}</button>`).join("")}</div>${{ prog: progHead, cal: calHead, run: runHead, str: strHead }[TS.t]()}</div>${{ prog: progBody, cal: calBody, run: runBody, str: strBody }[TS.t]()}`;
};
A.tt = (k) => {
  TS.t = k;
  cur().y = 0;
  paint("up");
};
Mn.train = () => {
  if (TS.t === "run") mruler("rm", 10, 360, 5, TS.m, (v) => {
    TS.m = v;
    if (TS.g === "q" && v > 20) {
      TS.g = "all";
      $$(".hero .hs .chip").forEach((c, i) => c.classList.toggle("on", !i));
    }
    $("#rmv").innerHTML = bigt(v);
    clearTimeout(TS.x);
    TS.x = setTimeout(() => {
      const e = $("#rlist");
      if (e) e.innerHTML = rlist();
    }, 60);
  });
  if (TS.t === "cal") dragOn();
  if (TS.t === "str") strMount && strMount();
};
const cmon = () => pd(TS.cd.slice(0, 8) + "01");
function calHead() {
  const f = TS.cm ? pd(TS.cm) : cmon(), s = dadd(f, -dm(f.getDay())), n = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7);
  return `<div class="row sb p" style="margin-top:6px"><h1 class="d d24" style="line-height:44px">${f.getMonth() + 1}월</h1><span class="row" style="gap:0"><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back")}</button><button class="s14 b" style="height:44px;padding:0 10px" ${a("dayj", TODAY)}>오늘</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right")}</button></span></div><div class="cgr">${[...MW].map((x) => `<span class="s13 mut b">${x}</span>`).join("")}${Array.from({ length: n * 7 }, (_, i) => dadd(s, i)).map((d) => {
    const k = iso(d), L = Plan.d[k] || [], t = k === TODAY, o = d.getMonth() !== f.getMonth();
    return `<button class="dayr cdy ${k === TS.cd ? "on" : ""} ${t ? "td" : ""}" data-day="${k}" style="${o ? "opacity:.4" : ""}" aria-pressed="${k === TS.cd}" ${a("dayj", k)} aria-label="${md(d)}, ${L.length ? L.map((x) => x.n + (x.done ? " 했어요" : "")).join(", ") : "비어 있어요"}"><span class="n">${d.getDate()}</span><span class="cdt">${L.slice(0, 3).map((x) => `<i class="${x.done ? "" : k < TODAY ? "no" : "yet"}" style="--c:${TC[col(x)]}"></i>`).join("")}</span></button>`;
  }).join("")}</div>`;
}
const itrow = (x, k) => {
  const past = k < TODAY;
  return `<button class="it row" data-u="${x.u}" ${past && !x.done ? `aria-label="${x.n}, 못 했어요"` : ""} style="${past && !x.done ? "opacity:.5;" : ""}touch-action:pan-y;min-height:66px;border-radius:min(18px,var(--r));background:color-mix(in srgb,${TC[col(x)]} ${S.th === "black" ? 18 : 14}%,var(--bg));padding:6px 14px 6px 10px;gap:11px;width:100%" ${a("item", x.u)}>${x.k === "str" ? `<span style="width:50px;height:54px;flex:none">${m3((x.mv || SET(x.id).mv).filter(mvk)[0] || SET(x.id).mv[0])}</span>` : trk(50, segs(x.id, x.m))}<span class="f1 el">${x.must ? pill : ""}<b>${x.n}</b></span><span class="nw"><span class="n" style="font-size:24px">${hmn(dmin(x))}</span>${dmin(x) < 100 ? '<b class="s13"> 분</b>' : ""}</span>${x.done ? `<span style="color:var(--ok)">${ic("check", 20)}</span>` : ""}</button>`;
};
function calBody() {
  const k = TS.cd, d = pd(k), L = Plan.d[k] || [];
  return `${k === TODAY ? misd() : ""}<div class="p" id="week"><div data-day="${k}"><div class="row sb" style="margin:16px 0 8px"><h2 class="d d24">${k === TODAY ? "오늘" : md(d) + " " + WD[d.getDay()] + "요일"}</h2><button class="chip" ${a("add", k)}>${ic("plus", 18)}담기</button></div><div class="col" style="gap:8px">${L.map((x) => itrow(x, k)).join("") || `<p class="b mut" style="padding:14px 0">${"휴식"}</p>`}</div></div></div>${iso(dadd(pd(TS.ws), 6)) < TODAY ? "" : `<div class="p" style="margin-top:18px"><button class="btn gh" ${a("fillw")}>${ic("repeat", 20)}이 주 채우기</button></div>`}`;
}
A.cmv = (n) => {
  const f = TS.cm ? pd(TS.cm) : cmon();
  TS.cm = iso(new Date(f.getFullYear(), f.getMonth() + +n, 1));
  re();
};
A.wk = (n) => A.dayj(+n ? iso(dadd(pd(TS.cd), +n)) : TODAY);
A.mon = () => {
};
A.dayj = (k) => {
  const d = pd(k);
  TS.cd = k;
  TS.cm = null;
  TS.ws = iso(dadd(d, -dm(d.getDay())));
  re();
};
const AD = { k: null, g: "run", c: "e", m: 15, sw: null };
A.adm = (m) => {
  AD.m = +m;
  addS();
};
A.adc = (c) => {
  AD.c = c;
  addS();
};
A.add = (k) => {
  AD.k = k;
  AD.sw = null;
  AD.g = "run";
  addS();
};
A.hadd = (g) => {
  AD.k = TODAY;
  AD.sw = null;
  AD.g = g;
  addS();
};
A.adsw = (u) => {
  const f = Plan.find(u), x = f[2];
  AD.k = f[0];
  AD.sw = u;
  AD.g = x.k;
  if (x.k === "run") AD.c = lib(x.id).g;
  addS();
};
A.adbk = () => AD.sw ? A.item(AD.sw) : A.close();
A.adg = (g) => {
  AD.g = g;
  addS();
};
const seg3 = (L, on, f) => `<div class="sg3">${L.map(([k, n]) => `<button class="${on === k ? "on" : ""}" aria-pressed="${on === k}" ${a(f, k)}>${n}</button>`).join("")}</div>`;
function addS() {
  if (AD.g === "fav" && !S.favs.length && !S.hfav.length) AD.g = "run";
  kp();
  const d = pd(AD.k), sx = AD.sw && Plan.find(AD.sw)[2], me = (k, id) => sx && tkey(sx.k, sx.id) === tkey(k, id), row = (k, id, l, n, s, m) => {
    const y = !sx && tfind(k, id, AD.k);
    return me(k, id) ? "" : `<button class="li" ${a("put", k, id, m)}>${l}<span class="f1"><b class="el" style="display:block">${n}</b><span class="s14 mut">${s}</span></span>${y ? `<span class="adb on"><small>${dnm(AD.k)}</small><b>${mshort(y.m)}</b></span>` : `<b class="nw">${hm(m)}</b>`}</button>`;
  }, rr = (x) => row("run", x.n, trk(52, segs(x.n, x.m)), x.n, "", x.m), hr = (id, k) => row("str", id, `<span style="width:52px;height:56px;flex:none">${m3(k || SET(id).mv[0])}</span>`, SET(id).n, hsub(id), SET(id).m);
  let L;
  if (AD.g === "run") L = `<div class="hs" style="gap:8px;margin:0 -20px 6px;padding:0 20px">${RG.filter((q) => !["all", "fav"].includes(q[0])).map(([k, n]) => `<button class="chip ${AD.c === k ? "on" : ""}" aria-pressed="${AD.c === k}" ${a("adc", k)}>${n}</button>`).join("")}</div>` + (AD.c === "q" ? LIB.filter((x) => !x.km && x.r[0] <= 20).sort((p, q) => p.r[0] - q.r[0]).map((x) => ({ ...x, m: Math.max(x.a, Math.min(20, x.r[0])) })) : LIB.filter((x) => x.g === AD.c)).map(rr).join("");
  else if (AD.g === "fav") {
    const e = !S.favs.length && !S.hfav.length;
    L = (e ? '<b style="display:block;padding:8px 0 4px">처음엔 이런 것부터</b>' : "") + (e ? ["이지런", "회복주"] : S.favs).map((n) => rr(lib(n))).join("") + (e ? ["p.all"] : S.hfav).map((k) => hr(hfi(k, 15))).join("");
  } else {
    const D = [hrun(AD.m).id, ...Object.keys(GP).filter((g) => g !== "rn").map((g) => xmk(AD.m, "p", g)), ...Object.keys(GU).map((u) => xmk(AD.m, "u", u))], K = leads(D);
    L = `<div class="hs" style="gap:8px;margin:0 -20px 6px;padding:0 20px">${[10, 15, 20, 30, 45, 60].map((m) => `<button class="chip ${AD.m === m ? "on" : ""}" aria-pressed="${AD.m === m}" ${a("adm", m)}>${m}분</button>`).join("")}</div>` + D.map((id, i) => hr(id, K[i])).join("");
  }
  const T = sx ? `${sx.n} 대신` : AD.k === TODAY ? "오늘에 담기" : `${WD[d.getDay()]}요일에 담기`;
  dsh(`<div style="min-height:600px"><div class="p row" style="gap:4px;margin:0 0 10px -10px"><button class="ib" aria-label="뒤로" ${a("adbk")}>${ic("back", 24)}</button><h2 class="d d24 f1 el">${T}</h2></div><div class="p" style="margin-bottom:12px">${seg3([["run", "러닝"], ["str", "헬스"], ...S.favs.length + S.hfav.length ? [["fav", "즐겨찾기"]] : []], AD.g, "adg")}</div><div class="p" style="margin-top:8px">${L}</div></div>`);
}
A.put = (k, id, m) => {
  if (AD.sw) {
    const f = Plan.find(AD.sw), x2 = f[2], o = { ...x2 };
    if (x2.src === "p") x2.hd = 1;
    delete x2.rd;
    delete x2.mv;
    Object.assign(x2, { k, id, m: +m, n: k === "str" ? SET(id).n : id });
    dend();
    dref();
    return toast(hwarn("바꿨어요", f[0]), dun(() => {
      for (const q in x2) delete x2[q];
      Object.assign(x2, o);
    }));
  }
  const y = tfind(k, id, AD.k), fv = AD.g === "fav", w = AD.k;
  if (y) {
    if (fv) {
      dcut(y.u);
      dput(w, y, 1);
      dend();
      dref();
      return w === TODAY ? 0 : toast("맨 앞으로 이동했어요");
    }
    return toast("이미 추가했어요");
  }
  const x = dput(w, dnew(k, id, m), fv);
  dend();
  dref();
  toast(hwarn(dnm(w) + "에 담음", w), dun(() => dcut(x.u)), ["다른 날로", () => A.mvd(x.u)]);
};
A.rday = (u) => {
  const [k, , x] = Plan.find(u), i = RACES.findIndex((r) => r.n === x.n && r.d === k);
  toff();
  if (i >= 0) {
    const h = !!$("#hubx");
    if (h || $("#layer").innerHTML) closeSheet();
    go("race", { i });
    if (h) {
      const c = cur();
      c.stay = () => {
        c.stay = null;
        setTimeout(hub, 30);
        return false;
      };
    }
    return;
  }
  kp();
  dsh(`<div class="p"><div class="row" style="gap:14px">${EZ.til("r", 52)}<span class="f1"><b class="s20 d" style="display:block">${x.n}</b><span class="mut b">${x.rl}, ${md(pd(k))} ${WD[pd(k).getDay()]}요일</span></span><b class="n" style="font-size:34px;color:var(--act)">D-${diff(k)}</b></div><button class="btn gh" style="margin-top:18px" ${a("rdch")}>${ic("flag", 20)}대회 바꾸기</button></div>`);
};
A.rdch = () => {
  closeSheet();
  setTimeout(() => {
    A.newp(1);
    PS.q = "race";
    re();
  }, 40);
};
A.item = (u) => {
  if (rday(Plan.find(u)[2])) return A.rday(u);
  kp();
  toff();
  const [k, i, x] = Plan.find(u), jm = x.jm != null && !x.done, mv = x.k === "str" ? x.mv || SET(x.id).mv : 0, fr = x.id === FREE_, past = k < TODAY, far = diff(k) > 6, ds = far ? Array.from({ length: 7 }, (_, j) => iso(dadd(pd(k), j - 3))) : D7();
  dsh(`<div class="p"><button class="row" style="gap:16px;width:100%;text-align:left" aria-label="${x.n} 자세히" ${fr ? a("close") : a("itgo", u)}>${mv ? `<span style="width:92px;height:96px;flex:none">${m3(mv[0], "", { live: 1 })}</span>` : jm ? EZ.til("j", 52) : trk(104, segs(x.id, x.m), null)}<span class="f1"><b class="s20 d" style="display:block">${x.must ? pill : ""}${jm ? jnm(x) : x.n}</b><span class="mut s14">${jm ? x.n : ""}${x.done ? dnm2(k) + " 완료" : mv ? "동작 " + mv.length + "개" : ""}</span></span>${fr ? "" : ic("right", 20)}</button>
${x.done ? `<div class="row sb" style="margin-top:18px"><b>시간</b><span class="n" style="font-size:34px">${x.sc ? x.sc : hmn(dmin(x))}${x.sc ? '<b class="s14"> 초</b>' : dmin(x) < 100 ? '<b class="s14"> 분</b>' : ""}</span></div><div class="row" style="margin-top:18px;gap:8px"><button class="btn gh" style="flex:.7" ${a("del", u)}>${ic("trash", 20)}빼기</button>${fr ? "" : `<button class="btn go" style="flex:1.3" ${a("again", u)}>${ic("repeat", 20)}오늘 또 하기</button>`}</div>` : `${jm ? "" : `<div class="row sb" style="margin-top:18px"><span><b>시간</b>${mv ? `<span class="s14 b mut" style="display:block">${x.rd || SRD(x.id)}세트</span>` : `<span class="s14 b" style="display:block;color:${isr(lib(x.id), x.m) ? "var(--ok)" : "var(--mut)"}">권장 ${rtx(lib(x.id))}</span>`}</span><span class="row" style="gap:6px"><button class="ib" style="background:var(--sf)" aria-label="줄이기" ${a("itm", u, -1)}>${ic("minus")}</button><span class="nw" style="min-width:84px;text-align:center"><span class="n" style="font-size:34px">${hmn(x.m)}</span>${x.m < 100 ? '<b class="s14"> 분</b>' : ""}</span><button class="ib" style="background:var(--sf)" aria-label="늘리기" ${a("itm", u, 1)}>${ic("plus")}</button></span></div>`}
${mv ? `<b style="display:block;margin:14px 0 8px">동작</b><div class="hs" style="margin:0 -20px">${mv.map((q, j) => `<button style="width:92px;flex:none;text-align:center;position:relative" ${a("itr", u, j)} aria-label="${MOVES[q].n} 빼기"><span style="display:block;height:92px;background:var(--sf);border-radius:16px;overflow:hidden">${m3(q)}</span><span class="s13 b el" style="display:block;margin-top:4px">${MOVES[q].n}</span><span style="position:absolute;right:4px;top:4px;width:26px;height:26px;border-radius:13px;background:var(--bg);display:grid;place-items:center">${ic("x", 15)}</span></button>`).join("")}<button style="width:92px;height:92px;flex:none;border-radius:16px;background:var(--sf);display:grid;place-items:center" aria-label="동작 더하기" ${a("ita", u)}>${ic("plus", 26)}</button></div>` : ""}
${x.jm != null ? `<div class="itb" style="margin-top:18px"><button ${a("jmgo", x.jm)}>${ic("ppl", 20)}<b>정모 보기</b></button><button ${a("del", u)}>${ic("trash", 20)}<b>참가 취소</b></button></div>${k === TODAY ? `<button class="btn go" style="margin-top:12px" ${a("goit", u)}>${ic("play", 20, 1)}시작</button>` : ""}` : `<b style="display:block;margin:18px 0 8px">날짜</b><div class="dy7">${ds.map((q) => dayc(q, q === k, "mv", u)).join("")}</div>
<div class="itb"><button ${a("adsw", u)}>${ic(mv ? "swap" : "swap", 20)}<b>다른 훈련으로</b></button><button ${a("rep", u)}>${ic("repeat", 20)}<b>매주</b></button><button ${a("del", u)}>${ic("trash", 20)}<b>빼기</b></button></div>
${diff(k) > 6 ? `<button class="chip" style="margin:12px auto 0;display:flex" ${a("mv", u, TODAY)}>오늘로 가져오기</button>` : `<button class="btn go" style="margin-top:12px" ${k === TODAY ? a("goit", u) : a("mv", u, TODAY)}>${k === TODAY ? ic("play", 20, 1) + "이것부터 시작" : ic("cal", 20) + "오늘로 가져오기"}</button>`}`}`}</div>`);
};
A.jmgo = (i) => {
  closeSheet();
  tab = "meet";
  MT.t = "jm";
  stack = [{ n: "meet", p: {} }, { n: "jm", p: { i: +i } }];
  paint("");
};
const dnm2 = (k) => k === TODAY ? "오늘" : k === iso(dadd(T0, -1)) ? "어제" : md(pd(k)).replace(/^.*월 /, "") + "에";
const NB = ["", "한", "두", "세", "네", "다섯"], hmn = hmw;
A.itgo = (u) => {
  const x = Plan.find(u)[2], h = IT.h;
  IT.h = 0;
  x.k === "str" ? go("set", { id: x.id, rd: x.rd, mv: x.mv, u: x.u }) : go("run", { n: x.id, m: x.m });
  if (h) {
    const c = cur();
    c.stay = () => {
      c.stay = null;
      setTimeout(hub, 30);
      return false;
    };
  }
};
A.itr = (u, j) => {
  const x = Plan.find(u)[2];
  x.mv = [...x.mv || SET(x.id).mv];
  if (x.mv.length > 1) x.mv.splice(+j, 1);
  if (x.src === "p") x.hd = 1;
  x.m = setm(x.id, x.rd, x.mv);
  dref();
  A.item(u);
};
A.ita = (u) => sheet(`<div class="p"><h2 class="h2">동작 더하기</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${SMV().sort((p, q) => !!mvk(q) - !!mvk(p)).map((k) => `<button ${a("itp", u, k)}><span style="display:block;aspect-ratio:1;background:var(--sf);border-radius:16px;overflow:hidden">${m3(k)}</span><span class="s14 b el" style="display:block;margin-top:4px">${MOVES[k].n}</span></button>`).join("")}</div></div>`);
A.itp = (u, k) => {
  const x = Plan.find(u)[2];
  x.mv = [...x.mv || SET(x.id).mv, k];
  if (x.src === "p") x.hd = 1;
  x.m = setm(x.id, x.rd, x.mv);
  dref();
  A.item(u);
};
A.rep = (u) => {
  const [k, i, x] = Plan.find(u), add = [];
  for (let w = 1; w <= 8; w++) {
    const q = iso(dadd(pd(k), 7 * w)), c = { ...x, u: x.u + "w" + w, src: void 0, must: void 0, lg: void 0, hd: void 0, ev: void 0, ho: void 0 };
    if (tfind(x.k, x.id, q)) continue;
    (Plan.d[q] = Plan.d[q] || []).push(c);
    add.push(c.u);
  }
  dend();
  dref();
  toast(hwarn(`${WD[pd(k).getDay()]}요일마다 8주 넣었어요`, ...add.map((u2) => Plan.find(u2)[0])), () => {
    add.forEach((z) => A.del(z, 1));
  });
};
const FW = { e3: { 1: [["run", "이지런", 40]], 3: [["run", "이지런", 40], ["str", "core"]], 5: [["run", "롱런", 80]] }, h4: { 1: [["run", "템포런", 45], ["str", "leg"]], 3: [["run", "1km 반복", 50]], 4: [["run", "회복주", 30], ["str", "core"]], 5: [["run", "롱런", 90]] } }, fwl = (i) => (Plan.d[iso(dadd(pd(TS.ws), i - 7))] || []).filter((x) => !x.lost), fillr = () => {
  const D = D0.filter((i) => iso(dadd(pd(TS.ws), i)) >= TODAY), n = (k) => D.filter((i) => FW[k][i]).length;
  return [...PR.on ? [["prog", "프로그램대로"]] : [], ...D.some((i) => fwl(i).length) ? [["last", "지난주 그대로"]] : [], ...[["e3", "가볍게"], ["h4", "제대로"]].filter(([k]) => n(k)).map(([k, t]) => [k, `${t} ${n(k)}번`])];
};
A.fillw = () => sheet(`<div class="p"><h2 class="h2">한 주 채우기</h2>${fillr().map(([k, n]) => `<button class="li" ${a("fw", k)}><span class="f1"><b>${n}</b></span>${ic("right", 20)}</button>`).join("")}</div>`);
A.fw = (k) => {
  const ws = pd(TS.ws), old = psnap(), d = (i) => iso(dadd(ws, i)), keep = (i) => d(i) < TODAY;
  if (k === "prog") Plan.fill(PR);
  else for (let i = 0; i < 7; i++) {
    if (keep(i)) continue;
    (Plan.d[d(i)] || []).forEach((x) => hand(x, d(i), null));
    const X = FW[k];
    Plan.d[d(i)] = k === "last" ? fwl(i).map((x) => ({ ...x, u: Plan.mk(x.k, x.id, x.m).u, src: void 0, done: void 0, did: void 0, must: void 0, lg: void 0, hd: void 0, sk: void 0, fl: void 0, ev: void 0, ho: void 0 })) : (X[i] || []).map(([y, id, m]) => Plan.mk(y, id, m || SET(id).m, "w"));
  }
  Plan.save();
  closeSheet();
  re();
  toast("한 주를 채웠어요", () => pback(old));
};
function dragOn() {
  $$(".it").forEach((b) => {
    let t, g, sy, sx, mvd;
    const end = (e) => {
      clearTimeout(t);
      if (!g) return;
      const h = document.elementFromPoint(e.clientX, e.clientY)?.closest(".dayr");
      g.remove();
      g = null;
      b.style.opacity = "";
      $$(".dayr").forEach((x) => x.style.background = "");
      setTimeout(() => b._drag = 0, 50);
      if (h && h.dataset.day) A.mv(b.dataset.u, h.dataset.day);
    };
    b.addEventListener("pointerdown", (e) => {
      sx = e.clientX;
      sy = e.clientY;
      t = setTimeout(() => {
        b._drag = 1;
        const r = b.getBoundingClientRect(), q = $("#app").getBoundingClientRect();
        g = b.cloneNode(true);
        const c0 = $$("canvas", b), c1 = $$("canvas", g);
        c1.forEach((c, i) => {
          c.removeAttribute("data-move");
          c.width = c0[i].width;
          c.height = c0[i].height;
          c.getContext("2d").drawImage(c0[i], 0, 0);
        });
        g.style.cssText += `;position:absolute;left:${r.left - q.left}px;width:${r.width}px;top:${r.top - q.top}px;z-index:50;box-shadow:var(--sh);transform:scale(1.03);pointer-events:none`;
        g._t = r.top - q.top;
        $("#app").append(g);
        b.style.opacity = 0.3;
        try {
          b.setPointerCapture(e.pointerId);
        } catch {
        }
        navigator.vibrate && navigator.vibrate(12);
      }, 260);
    });
    b.addEventListener("pointermove", (e) => {
      if (!g) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) > 9) clearTimeout(t);
        return;
      }
      g.style.top = g._t + e.clientY - sy + "px";
      const h = document.elementFromPoint(e.clientX, e.clientY)?.closest(".dayr");
      $$(".dayr").forEach((x) => x.style.background = x === h ? "var(--sf)" : "");
    });
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
    b.addEventListener("touchmove", (e) => {
      if (g) e.preventDefault();
    }, { passive: false });
  });
}
const bigt = (v) => v < 100 ? `<span class="n" style="font-size:72px">${v}</span><b style="margin-left:4px">분</b>` : `<span class="n" style="font-size:72px">${Math.floor(v / 60)}</span><b style="margin:0 10px 0 4px">시간</b>${v % 60 ? `<span class="n" style="font-size:72px">${v % 60}</span><b style="margin-left:4px">분</b>` : ""}`;
const RG = [["all", "전체"], ["q", "20분 안에"], ["e", "편하게"], ["l", "오래"], ["t", "꾸준히 빠르게"], ["f", "짧고 빠르게"], ["h", "언덕"], ["fav", "즐겨찾기"]];
const kmt = (d) => {
  const x = LIB.find((q) => q.km === d);
  return x ? x.m : d * 6;
};
A.by = (k) => {
  TS.by = k;
  TS.g = "all";
  re();
};
A.kmd = (d) => {
  TS.km = +d;
  re();
};
A.rfind = () => {
  TS.q = TS.q == null ? "" : null;
  re();
  const e = $("#rfq");
  e && e.focus();
};
function runHead() {
  const t = TS.by === "t", sgm = `<div class="p row" style="margin-top:12px;gap:8px">${[["t", "시간으로"], ["k", "거리로"]].map(([k, n]) => `<button class="chip ${TS.by === k ? "on" : ""}" style="flex:1;justify-content:center;height:46px" aria-pressed="${TS.by === k}" ${a("by", k)}>${n}</button>`).join("")}</div>`;
  return t ? `${sgm}<div class="p" style="text-align:center;margin-top:6px"><span id="rmv" style="display:inline-block;height:86px">${bigt(TS.m)}</span></div>${ruler("rm", 10, 360, 5, 30, rlb)}${chips(RG, TS.g, "rg")}` : `${sgm}<div class="p" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">${DK.map((d) => {
    const on = TS.km === d;
    return `<button class="col" style="height:68px;align-items:center;justify-content:center;border-radius:min(18px,var(--r));${on ? "background:var(--btn);color:var(--onbtn)" : "background:color-mix(in srgb,var(--onhero) 7%,transparent)"}" aria-pressed="${on}" ${a("kmd", d)}><b class="s20">${dkn(d)}</b><span class="s13 b" style="opacity:.8">${hm(kmt(d))}</span></button>`;
  }).join("")}</div>`;
}
A.rg = (g) => {
  TS.g = g;
  if (g === "q" && TS.m > 20) TS.m = 20;
  re();
};
const fitm = (x) => Math.max(x.a, Math.min(x.b, TS.m));
const rrow = (x, m, o) => `<div class="zrr"><button class="zib" ${a("go", "run", JSON.stringify({ n: x.n, m }))}>${EZ.til(x.g, 46)}<span class="f1"><b class="dnl"><span class="el">${TS.by === "k" && x.km === TS.km ? x.n.replace(dkn(x.km) + " ", "") : x.n}</span>${dtg("run", x.n)}</b><span class="zrm">${EZ.lvt(EZ.lvl(x, m))}<span class="rcd">${o ? (TS.m < x.a ? "최소 " : "최대 ") + hsh(TS.m < x.a ? x.a : x.b) : x.km ? rtx(x) : rtx(x)}</span></span></span>${EZ.chv("run", x.n)}</button></div>`;
function klist() {
  const d = TS.km, L = LIB.filter((x) => x.km === d), t = kmt(d), M = LIB.filter((x) => !x.km && x.a <= t && x.b >= t && (d <= 10 || "el".includes(x.g))).sort((p, q) => isr(q, t) - isr(p, t)).slice(0, d <= 10 ? 6 : 4);
  return `<div class="row" style="height:44px;margin-top:14px"><b>${dkn(d)} 달리는 방법</b></div>${L.map((x) => rrow(x, x.m)).join("")}${M.length ? `<div class="row" style="height:44px;margin-top:20px"><b>비슷한 시간 훈련</b></div>${M.map((x) => rrow(x, Math.max(x.a, Math.min(x.b, Math.round(t / 5) * 5)))).join("")}` : ""}`;
}
function rlist() {
  if (TS.by === "k") return klist();
  if (TS.by === "t" && TS.g === "q") return LIB.filter((x) => !x.km && x.r[0] <= 20).sort((p, q) => p.r[0] - q.r[0]).map((x) => rrow(x, Math.max(x.a, Math.min(20, x.r[0])))).join("");
  const f = (x) => TS.g === "all" || (TS.g === "fav" ? S.favs.includes(x.n) : x.g === TS.g), A0 = LIB.filter(f), L = A0.filter((x) => TS.g === "fav" || x.a <= TS.m && x.b >= TS.m).sort((p, q) => S.favs.includes(q.n) - S.favs.includes(p.n) || isr(q, TS.m) - isr(p, TS.m) || p.s - q.s), far = A0.filter((x) => !x.km && !L.includes(x)).sort((p, q) => Math.abs(fitm(p) - TS.m) - Math.abs(fitm(q) - TS.m));
  const row = rrow;
  let h = "";
  if (TS.g === "all") {
    for (const k of "eltfh") {
      const q = L.filter((x) => x.g === k).slice(0, k === "e" ? 2 : 3);
      if (q.length) h += `<div class="row sb" style="margin-top:20px;height:44px"><b class="row" style="gap:8px"><i style="width:18px;height:8px;border-radius:4px;background:var(${TY[k][1]})"></i>${TY[k][0]}</b><button class="s14 b mut" style="height:44px;padding-left:20px" ${a("rg", k)}>더 보기</button></div>` + q.map((x) => row(x, TS.m)).join("");
    }
  } else h = L.map((x) => row(x, TS.m)).join("") + (far.length ? `<div class="row" style="margin-top:20px;height:44px"><b>시간을 바꾸면</b></div>` + far.map((x) => row(x, fitm(x), 1)).join("") : "") || '<p class="mut" style="padding:30px 0">별을 누르면 여기 모여요</p>';
  return h;
}
function runBody() {
  return `<div class="p" id="rlist">${rlist()}</div>`;
}
A.fav = (n) => {
  const i = S.favs.indexOf(n);
  i < 0 ? S.favs.push(n) : S.favs.splice(i, 1);
  save();
  re();
  toast(i < 0 ? "즐겨찾기 추가" : "즐겨찾기 해제");
};
let newb = () => !PR.now && (!PR.on || PR.aim === "start" || !PR.lvl), nbr = () => {
  if (PR.on) for (const k of Object.keys(Plan.d).filter((k2) => k2 >= TODAY).sort()) {
    const x = Plan.d[k].find((x2) => x2.src === "p" && x2.k === "run" && /걷뛰기/.test(x2.id));
    if (x) return x.id;
  }
  return "처음 걷뛰기";
}, NEWV = (() => {
  let a2 = 10, b = 40;
  for (let i = 0; i < 40; i++) {
    const m = (a2 + b) / 2;
    VD.pace(m, 0.74) > 450 ? a2 = m : b = m;
  }
  return a2;
})();
const myv = () => PR.now ? VD.v(DM[PR.dist], PR.now) : newb() ? NEWV : 33, pc = (g) => {
  const v = myv(), z = { e: [0.66, 0.72], l: [0.68, 0.74], t: [0.86, 0.89], f: [0.96, 1], x: [0.5, 0.58] }[g] || [0.7, 0.7];
  return [VD.pace(v, z[1]), VD.pace(v, z[0])];
};
const WY = { e: ["오래 달리는 바탕", "작은 보폭", "말이 술술 나와요", 3, "힘든 날 다음"], l: ["지구력", "처음 10분 느리게", "긴 문장으로 말할 수 있어요", 5, "시간이 넉넉한 주말"], t: ["속도 지구력", "같은 속도로", "짧은 말만 나와요", 7, "가벼운 날 다음"], f: ["심장과 다리", "빠를 땐 고르게", "한두 마디도 힘들어요", 9, "쉰 다음 날"], h: ["미는 힘", "가슴 펴고 짧은 걸음", "한두 마디도 힘들어요", 8, "다리 가벼운 날"] };
const WO = [[/회복|쉐이크아웃/, ["피로 회복", "느리다 싶을 만큼 천천히", "노래도 할 수 있어요", 2, "힘든 날 다음"]], [/울트라/, ["긴 시간 버티는 몸", "걸을 때 먹고 마시기", "말이 술술 나와요", 5, "하루를 통째로 비운 날"]], [/걷뛰기|걷고 달리기/, ["쉬지 않고 달리는 몸", "숨차기 전에 걷기", "말이 술술 나와요", 3, "주 3번"]], [/스트라이드/, ["가볍고 빠른 자세", "힘껏 말고 시원하게", "빠를 때만 숨차요", 4, "이지런 끝에, 언제든"]], [/마라톤 페이스|풀코스 페이스/, ["대회 페이스 적응", "목표 속도로", "짧은 문장은 말할 수 있어요", 6, "대회 4~10주 전"]], [/패스트 피니시|프로그레션|빌드업|네거티브/, ["지친 뒤에도 속도를 내는 힘", "앞은 아끼고 뒤는 빠르게", "갈수록 말이 짧아져요", 6, "대회 준비 한가운데"]], [/트레일/, ["발목 힘과 균형 감각", "시선은 세 걸음 앞", "말이 술술 나와요", 5, "길이 마른 날"]], [/언덕 롱런/, ["오르막에서 안 무너지는 다리", "내리막은 짧은 걸음", "긴 문장으로 말할 수 있어요", 6, "시간이 넉넉한 주말"]], [/200m|타바타|스프린트/, ["빠른 발", "짧게", "말이 안 나와요", 9, "푹 쉰 다음 날"]], [/기록 측정|테스트/, ["지금 실력 확인", "첫 1km 천천히", "말이 안 나와요", 10, "한 달에 한 번"]], [/풀코스|32km|35km|30km/, ["풀코스 뒤쪽을 버티는 힘", "5km마다 물", "긴 문장으로 말할 수 있어요", 7, "대회 3~8주 전"]]];
const why = (x) => (WO.find((q) => q[0].test(x.n)) || [0, WY[x.g] || WY.e])[1];
const TALK = [0, "노래도 부를 수 있어요", "노래도 부를 수 있어요", "이 속도면 하루 종일 얘기할 수 있어요", "길게 얘기해도 숨이 안 차요", "길게 얘기해도 숨이 안 차요", "한 문장씩은… 말할 수 있어요", "짧게만… 말해요…", "헉… 한두 마디만…", "헉… 헉… 말 못 해요", "헉… 헉…"];
const wybox = (x) => {
  const w = why(x);
  return `<div class="tkb"><span class="tkp" data-cad="${cadk(x)}">${m3("run", "", { live: 1 })}</span><span class="f1"><span class="tks">${TALK[w[3]]}</span><b class="d s20">${w[0]}</b><b class="mut">${w[1]}</b></span></div>`;
};
R.run = (p) => {
  const x = lib(p.n), m = p.m || x.m, sg = segs(x.n, m);
  const rows = [];
  let i = 0;
  while (i < sg.length) {
    const sm = (p2, q) => p2 && q && p2.n === q.n && Math.abs(p2.m - q.m) < 0.01;
    if (sg[i].r && sg[i].c !== "x" && sm(sg[i], sg[i + 2]) && sg[i].n !== sg[i + 1].n) {
      let k = 1;
      while (sm(sg[i], sg[i + k * 2])) k++;
      rows.push({ rep: k, a: sg[i], b: sg[i + 1] });
      i += k * 2;
    } else rows.push(sg[i++]);
  }
  const kz = x.km ? sg.reduce((q, s) => q + s.m * 60 / pc(s.c)[0], 0) / x.km : 1, mt = (v) => {
    if (v >= 100) return hm(v);
    const q = v >= 10 ? Math.round(v) * 60 : v < 0.4 ? Math.round(v * 60) : Math.round(v * 12) * 5, z = Math.floor(q / 60);
    return [z && z + "분", q % 60 && q % 60 + "초"].filter(Boolean).join(" ");
  }, ln = (s, k) => `<div class="row" style="min-height:52px;gap:12px"><i style="width:18px;height:8px;border-radius:4px;background:${TC[s.c]}"></i><b class="f1">${s.n}</b><span class="s14 mut">1km ${mmss(pc(s.c)[0] * kz)}</span><span class="n" style="font-size:20px;min-width:74px;text-align:right">${mt(s.m).replace(/(시간|분|초)/g, '<span class="un">$1</span>')}</span></div>`;
  return `${top_("", `<button class="ib" aria-label="즐겨찾기" style="color:${S.favs.includes(x.n) ? "var(--t)" : "inherit"}" ${a("fav", x.n)}>${ic("star", 24, S.favs.includes(x.n))}</button>`)}<div class="p" style="text-align:center"><h1 class="d d34">${x.n}</h1><p class="mut b" style="margin-top:6px">${phr(x)}</p><div style="display:grid;place-items:center;margin:26px 0 8px">${trk(310, sg, null, x.km ? `<span class="n" style="font-size:76px">${x.km}</span><b class="s14" style="margin-top:2px">km</b>` : `<span class="n" style="font-size:${m < 100 ? 76 : 64}px" id="rmv">${hmw(m)}</span><b class="s14" id="rmu" style="margin-top:2px">${m < 100 ? "분" : ""}</b>`)}</div></div>${`<div class="p row sb" style="height:34px;margin-bottom:4px">${x.km ? `<b class="f1" style="text-align:center"><span id="rmv">${hm(m)}</span>, 1km <span id="rpk">${mmss(m * 60 / x.km)}</span></b><span hidden id="rcm"></span>` : `<span class="s14 b mut nw" style="width:92px">최소 ${hsh(x.a)}</span><span class="row" style="gap:6px;color:${isr(x, m) ? "var(--ok)" : "var(--mut)"}" id="rcm">${isr(x, m) ? ic("check", 16) : ""}<b>권장 ${rtx(x)}</b></span><span class="s14 b mut nw" style="width:92px;text-align:right">최대 ${hsh(x.b)}</span>`}</div>` + ruler("rd", x.a, x.b, 5, x.b - x.a > 150 ? 30 : 15, rlb, x.r)}<div class="p" style="margin-top:22px">${wybox(x)}${wrow("w", x.n)}<div style="padding:10px 0;border-top:1px solid var(--line)">${rows.map((r) => r.rep ? `<div style="border-left:3px solid ${TC[r.a.c]};padding-left:14px;margin:6px 0"><b class="s14" style="color:var(--act)">${r.rep}번 되풀이</b>${ln(r.a)}${ln(r.b)}</div>` : ln(r)).join("")}</div>${wrow("c", x.n)}</div>${rcrs(x)}<div style="height:90px"></div><div class="fix">${rfix(p)}</div>`;
};
Mn.run = (v, p) => {
  cadon(v);
  const x = lib(p.n);
  mruler("rd", x.a, x.b, 5, p.m || x.m, (q) => {
    p.m = q;
    $("#rmv").textContent = x.km || q >= 100 ? hm(q) : q;
    if ($("#rmu")) $("#rmu").textContent = q < 100 ? "분" : "";
    if (x.km) $("#rpk").textContent = mmss(q * 60 / x.km);
    const e = $("#rcm");
    if (e) {
      const k = isr(x, q);
      e.style.color = k ? "var(--ok)" : "var(--mut)";
      e.innerHTML = (k ? ic("check", 16) : "") + `<b>권장 ${rtx(x)}</b>`;
    }
    clearTimeout(TS.x);
    TS.x = setTimeout(() => {
      if (cur().n === "run") re();
    }, 260);
  });
};
let rcrs = (x) => {
  const L = COURSES.filter((c) => !c.far && c.d != null && CP[x.g](c)).sort((p, q) => p.d - q.d).slice(0, 8);
  return L.length ? `<div class="p row sb" style="margin-top:22px;height:44px"><b class="s20 d">코스</b><button class="s14 b mut" style="height:44px;padding-left:20px" ${a("cfor", x.g)}>지도</button></div><div class="hs" style="gap:10px;margin-top:6px">${L.map((c) => ccard(c, () => a("crs2", COURSES.indexOf(c)))).join("")}</div>` : "";
};
A.cfor = (g) => {
  Object.assign(FT, { t: "course", k: g, r: 10, reg: "내 주변", sel: null, fs: [] });
  MP.x = null;
  tabgo("find");
};
const hrd = (k) => (Plan.d[k] || []).some((x) => isHd(x) && (x.done || k >= TODAY)), nb = (k) => hrd(k) && (hrd(iso(dadd(pd(k), -1))) || hrd(iso(dadd(pd(k), 1))));
const rfix = (p) => {
  const x = lib(p.n), m = p.m || x.m;
  return FX2("run", x.n, m, "", a("begin", x.n, m));
};
A.begin = (n, m) => Run.begin({ n, m: +m });
const wkraw = () => Math.floor((-diff(PR.start) + dm(pd(PR.start).getDay())) / 7), wkmax = () => big(PR).length - 1, wkno = () => Math.max(0, Math.min(wkmax(), wkraw())), pover = () => PR.on && wkraw() > wkmax();
const mst_ = (s) => s >= 3600 ? s % 60 ? mmss(s) : `${Math.floor(s / 3600)}시간${s % 3600 ? " " + Math.floor(s % 3600 / 60) + "분" : ""}` : s % 60 ? mmss(s) : s / 60 + "분";
function hill(b, at, { act = "pw", ft = null } = {}) {
  const n = b.W.length;
  return `<span class="wks hs">${b.W.map((w, i) => {
    const f = ft ? ft[i] : 0, on = i === at, t = !on && f === 2 ? ic("check", 18) : !on && i === n - 1 ? ic("flag", 18) : i + 1, c = `wk${on ? " on" : f === 2 ? " ok" : f === 1 ? " hf" : ""}${i <= at && ft ? " ps" : ""}`, l = `${i + 1}주차${i === n - 1 ? ", 끝나는 주" : ""}${f === 2 ? ", 중요한 훈련 다 함" : ""}`;
    return act ? `<button class="${c}" aria-label="${l}" ${on ? 'aria-current="true"' : ""} ${a(act, i)}><i>${t}</i></button>` : `<span class="${c}"><i>${t}</i></span>`;
  }).join("")}</span>`;
}
const PS = { w: null, q: "aim", p: null }, CK = { d: T0.getDay(), h: kstHour() };
const wkmon = (p, w) => dadd(pd(p.start), -((pd(p.start).getDay() + 6) % 7) + w * 7);
const hG = (p) => ({ str: p.aim === "str", W: big(p).filter((w) => !w.rec).map((w) => ({ km: w.nr ? Math.round(w.cap * 0.6) : w.cap })) }), wkgo = (p) => big(p).filter((w) => !w.rec).length;
const wits = (i) => wkd(PR, i).flatMap((k) => (Plan.d[k] || []).filter((x) => x.src === "p" && !x.lost).map((x) => [k, x])), wmu = (i) => wits(i).filter((z) => z[1].must), wfoot = (i) => {
  const L = wmu(i), d = L.filter((z) => z[1].done).length;
  return !d ? 0 : d >= L.length ? 2 : 1;
};
const pill = '<i class="kk">중요</i>', wdn = (k) => k === TODAY ? "오늘" : WD[pd(k).getDay()] + "요일", leftd = () => PR.on ? wkd(PR, wkno()).filter((k) => k >= TODAY) : D7();
const mring = (x, s) => x.k === "str" ? `<span style="display:block;width:${s}px;height:${s}px">${m3((x.mv || SET(x.id).mv).filter(mvk)[0], "", { live: 1 })}</span>` : trk(s, segs(x.id, x.m), null, `<span class="nw" style="margin-top:-2px"><span class="n" style="font-size:${dmin(x) < 100 ? 36 : 28}px">${hmn(dmin(x))}</span>${dmin(x) < 100 ? '<b class="s13 mut">분</b>' : ""}</span>`, { th: 11 });
function mtile([k, x]) {
  const dn = x.done, late = k < TODAY && !dn, can = late && leftd().length;
  return `<div class="mst ${dn ? "dn" : ""}"><button ${a("item", x.u)} aria-label="${wdn(k)} ${x.n} ${hm(dmin(x))}${dn ? ", 했어요" : ""}"><span class="mwd ${k === TODAY && !dn ? "now" : ""}">${wdn(k)}${dn ? `<i>${ic("check", 18)}</i>` : ""}</span><span class="mrg" ${late ? 'style="opacity:.4"' : ""}>${mring(x, 132)}</span><b class="mnm">${x.n}${x.k === "str" ? ` <span class="nw">${hm(x.m)}</span>` : ""}</b></button>${can ? `<button class="btn go sm" ${a("pday", x.u)}>날 고르기</button>` : ""}</div>`;
}
const wrow1 = ([k, x]) => `<button class="li wr1" ${a("item", x.u)}><b class="s14 ${k === TODAY ? "" : "mut"}" style="width:32px;flex:none;${k === TODAY ? "color:var(--act)" : ""}">${k === TODAY ? "오늘" : WD[pd(k).getDay()]}</b><span class="mpi" style="${k < TODAY && !x.done ? "opacity:.4" : ""}">${dpic(x, 46)}</span><b class="f1 el">${x.n}</b><span class="nw"><span class="n" style="font-size:22px">${hmn(dmin(x))}</span>${dmin(x) < 100 ? '<b class="s13 mut"> 분</b>' : ""}</span>${x.done ? `<span style="color:var(--ok)">${ic("check", 20)}</span>` : ""}</button>`;
const tmc = (T, sel, f, gone = -1, x = "") => `<div class="tm7">${D0.map((d) => {
  const v = T[d], off = d < gone;
  return `<button class="${v ? "on" : ""} ${sel === d ? "sel" : ""}" ${off ? "disabled" : a(f, d)} aria-pressed="${sel === d}" aria-label="${MW[d]}요일 ${off ? "지남" : v ? "최대 " + hm(v) : "휴식"}"><b>${MW[d]}</b>${off ? "<small>지남</small>" : v ? `<small class="tmx">최대</small><span class="n">${v}</span>` : "<small>휴식</small>"}${x === d ? "<em>오래</em>" : ""}</button>`;
}).join("")}</div>`;
const askw = () => PR.on && (CK.d === 0 && CK.h >= 18 || CK.d === 1) && !pover() ? ((i) => i <= wkmax() && !((PR.wa ?? -1) >= i) ? i : null)(wkno() + (CK.d === 0 ? 1 : 0)) : null;
const pbox = (t, h, cls = "") => `<div class="p"><div class="pbx ${cls}"><b class="d s20">${t}</b>${h}</div></div>`, pbtn = (L) => `<div class="pbb">${L.map(([n, f, go2]) => `<button class="btn ${go2 ? "go" : "gh"}" ${a(...f)}>${n}</button>`).join("")}</div>`;
function pcard() {
  if (PR.ht) {
    const n = PR.ht.k.map((h) => HURT[h][0]).join(", ");
    return pbox(`${n} 쉬는 중`, `<p class="b" style="margin-top:6px">계속 아프면 병원</p>${pbtn([...TODAY >= PR.ht.b ? [["더 쉬기", ["phm"]]] : [], ["회복", ["phx"], 1]])}`);
  }
  const q = PR.ask, w = askw();
  if (q === "four") return pbox("계획 다시 맞추기", pbtn([["계속하기", ["pan", "go"]], ["다시 맞추기", ["pan", "new"], 1]]));
  if (q === "one") return pbox("지난주 휴식", pbtn([...PR.race ? [] : [["지난주를 한 번 더", ["pan", "rep"]]], ["계속하기", ["pan", "go"], 1]]) + (w != null ? `<b class="pbq">${CK.d ? "이번 주" : "다음 주"} 시간</b>${tmc(wT(PR, w), null, "wts1")}` : ""));
  if (q === "short") return pbox("롱런 세 주째 없음", pbtn([...PR.race ? [] : [["한 주 늦추기", ["pan", "rep"]]], ["목표 바꾸기", ["newp"]], ["이대로", ["pan", "keep"], 1]]), PR.race ? "" : "b3");
  if (w != null) return pbox(`${CK.d ? "이번 주" : "다음 주"} 시간`, `<div style="margin-top:12px">${tmc(wT(PR, w), null, "wts1")}</div>${pbtn([["바꾸기", ["wts", w]], ["이대로", ["wok", w], 1]])}`);
  if (q === "up") return pbox("목표 올리기", pbtn([["이대로", ["pan", "keep"]], [`${mst_(gup())}으로`, ["pan", "up"], 1]]));
  return "";
}
const gup = () => {
  const g = RNG[PR.dist];
  return Math.max(g[0], Math.round(PR.goal * 0.98 / g[3]) * g[3]);
};
A.wok = (i) => {
  const o = PR.wa;
  PR.wa = +i;
  save();
  re();
  toast("이 시간으로 할게요", () => {
    PR.wa = o;
    save();
  });
};
A.wts1 = (d) => A.wts(askw(), d);
A.pan = (k) => {
  const o = psnap();
  if (k === "new") {
    delete PR.ask;
    return A.newp(1);
  }
  const i = wkno();
  delete PR.ask;
  if (k === "rep") {
    PR.rep = [...PR.rep || [], i];
    PR.weeks++;
    for (const f of ["wt", "ad", "dl"]) {
      const m = PR[f] || {}, z = {};
      for (const q in m) z[+q > i ? +q + 1 : q] = m[q];
      PR[f] = z;
    }
  }
  if (k === "up") PR.goal = gup();
  if (k === "keep") PR.sk3 = i;
  Plan.fill(PR);
  re();
  toast({ rep: "한 주 늦췄어요", go: "계속해요", keep: "이대로 갈게요", up: "목표를 올렸어요" }[k], () => pback(o));
};
const psnap = () => JSON.stringify({ d: Plan.d, p: PR }), pback = (o) => {
  const z = JSON.parse(o);
  Plan.d = z.d;
  for (const k in PR) delete PR[k];
  Object.assign(PR, z.p);
  PS.w = null;
  Plan.save();
};
const NTH = ["", "한", "두", "세", "네"], smiss = () => {
  const i = wkno(), n = wits(i).filter((z) => z[1].k === "str").length;
  return (PR.ms || {})[i] && n < PR.str && leftd().length ? `<div class="p"><div class="pln"><b class="f1">이번 주 헬스 ${n}번</b><button class="chip" ${a("pstr")}>헬스 요일</button></div></div>` : "";
};
A.pstr = () => {
  kp();
  DP.f = (k) => {
    const id = sid(PR, Math.min(PR.sm || 15, 20), (Plan.d[iso(dadd(pd(k), 1))] || []).some(isHd) ? 1 : 0, 0), x = dput(k, { ...Plan.mk("str", id, SET(id).m, "p"), hd: 1 });
    dend();
    dref();
    toast(dnm(k) + "에 담음", dun(() => dcut(x.u)));
  };
  dsh(`<div class="p"><h2 class="h2">헬스 요일</h2><div class="dy7">${leftd().map((k) => dayc(k, 0, "dpk")).join("")}</div></div>`);
};
A.pday = (u) => {
  const f = Plan.find(u);
  if (rday(f[2])) return A.rday(u);
  kp();
  DP.f = (k) => A.mv(u, k);
  dsh(`<div class="p"><h2 class="h2">${f[2].n}, 언제 할까요</h2><div class="dy7">${leftd().map((k) => dayc(k, k === f[0], "dpk")).join("")}</div></div>`);
};
const PKQ = [["5km", 5, "처음 5km"], ["10km", 10, "10km 완주"], ["하프", 21, "하프 완주"]];
function progHead() {
  if (!PR.on) return '<div style="height:6px"></div>';
  const r = PR.race, i = wkno(), w = big(PR)[i];
  return `<div class="p" style="margin-top:12px"><h1 class="d d34">${ptt(PR)}</h1><p class="b mut" style="margin-top:4px">${pover() ? `${wkgo(PR)}주를 마쳤어요` : `${w.rec ? "" : `${i + 1}주차, `}${w.name}${r && r.d >= TODAY ? `, 대회까지 ${diff(r.d)}일` : ""}`}</p></div>`;
}
const pnew = (t) => `<div class="p"><b class="pql" style="margin-top:0">${t}</b><div class="pk3">${PKQ.map(([n, d, s]) => `<button ${a("pquick", d)}><span class="n">${d === 21 ? "21" : d}</span><b>${s}</b></button>`).join("")}</div></div>`;
function progBody() {
  if (!PR.on) return `<div class="p" style="text-align:center"><div style="height:min(300px,36vh)">${m3("run", "", { live: 1 })}</div><button class="btn go" style="margin:14px 0 26px" ${a("newp")}>${PS.dr ? "만들던 프로그램 이어서" : "프로그램 만들기"}</button></div>${pnew("바로 고르기")}`;
  if (pover()) {
    const nx = { 5: 10, 10: 21, 21: 42 }[PR.dist];
    return `<div class="p" style="text-align:center"><div style="height:120px">${m3("stand", "", { live: 1 })}</div><h1 class="d d28">${nx && PR.aim !== "str" ? `다음은 ${nx === 42 ? "풀코스" : DN[nx]} 어때요` : "다음 목표를 정해요"}</h1><button class="btn go" style="margin-top:16px" ${nx && PR.aim !== "str" ? a("pquick", nx) : a("newp")}>${nx && PR.aim !== "str" ? "이어서 하기" : "프로그램 만들기"}</button>${nx && PR.aim !== "str" ? `<button class="btn gh" style="margin-top:10px" ${a("newp")}>다른 목표</button>` : ""}</div>`;
  }
  const i = wkno(), W = big(PR), w = W[i], L = wits(i), M = L.filter((z) => z[1].must), E = L.filter((z) => !z[1].must), T = wT(PR, i), g = dm(T0.getDay()), z0 = !L.length;
  return `${misd()}${pcard()}${w.rec ? "" : `<div class="p"><button class="hlb_" aria-label="모든 주 보기" ${a("go", "prog")}>${hill(hG(PR), Math.min(i, wkgo(PR) - 1), { act: "", ft: W.map((_, j) => j < i ? wfoot(j) : 0) })}</button></div>`}
${M.length ? `<div class="p"><h2 class="d d24 pht">이번 주 중요한 훈련</h2><div class="mst2 ${M.length < 2 ? "one" : ""}">${M.map(mtile).join("")}</div>${M.length < 2 && !w.nr && T.filter((v) => v >= 15).length < 2 ? '<p class="b mut" style="margin-top:8px">이번 주는 하나면 돼요</p>' : ""}</div>` : ""}${z0 ? `<div class="p"><h2 class="d d24 pht">쉬어 가는 주</h2></div>` : ""}
${E.length ? `<div class="p"><h2 class="d s20 pht">${M.length ? "시간 되면" : w.rec ? "가볍게 둘만" : "이번 주"}</h2>${E.map(wrow1).join("")}</div>` : ""}${smiss()}
<div class="p"><div class="row sb pht"><h2 class="d s20">이번 주 시간</h2><button class="chip" ${a("wts", i)}>바꾸기</button></div>${tmc(T, null, "wtsd", g)}</div>
<div class="p"><h2 class="d s20 pht">프로그램 수정</h2><div class="itb p4">${[["newp", "flag", "목표"], ["wtu0", "cal", "평소 시간"], ["prest", "moon", "쉬어 가기"], ["poff", "x", "끝내기"]].map(([f, c, n]) => `<button ${a(f)}>${ic(c, 22)}<b>${n}</b></button>`).join("")}</div></div>`;
}
A.wtsd = (d) => A.wts(wkno(), d);
R.prog = () => {
  if (!PR.on || pover()) return top_("프로그램") + progHead() + progBody();
  const W = big(PR), n = W.length, w = Math.min(n - 1, PS.w ?? wkno()), x = W[w], mon = wkmon(PR, w), L = wits(w), r = tdm(L.filter((z) => z[1].k === "run").map((z) => z[1])), s = L.filter((z) => z[1].k === "str").length;
  return `${top_("모든 주")}<div class="p" style="margin-top:6px">${hill(hG(PR), Math.min(w, wkgo(PR) - 1), { ft: W.map((_, j) => j < wkno() ? wfoot(j) : 0) })}<div class="row sb" style="margin-top:12px"><button class="ib" aria-label="앞 주" style="margin-left:-10px;${w ? "" : "visibility:hidden"}" ${a("pw", Math.max(0, w - 1))}>${ic("back")}</button><div style="text-align:center"><b class="s20">${x.rec ? "" : `${w + 1}주차 `}${x.name}</b><div class="s14 mut b">${md(mon)}부터${r ? `, 달리기 ${hm(r)}` : s ? `, 헬스 ${NTH[s]} 번` : ""}</div></div><button class="ib" aria-label="다음 주" style="margin-right:-10px;${w < n - 1 ? "" : "visibility:hidden"}" ${a("pw", Math.min(n - 1, w + 1))}>${ic("right")}</button></div><div style="margin-top:8px">${L.map((z) => wrow1(z).replace('<b class="f1 el">', `<b class="f1 el">${z[1].must ? pill : ""}`)).join("") || '<p class="mut b" style="padding:20px 0;text-align:center">쉬어 가는 주</p>'}</div>${w >= wkno() && !x.rec ? `<button class="btn gh" style="margin-top:18px" ${a("wts", w)}>이 주 시간 바꾸기</button>` : ""}</div>`;
};
A.pw = (i) => {
  PS.w = +i;
  re();
};
A.poff = () => dlg(`<b class="s20">프로그램 끝내기</b><p class="mut" style="margin-top:6px">오늘부터의 계획만 빠져요</p><div class="row" style="margin-top:20px"><button class="btn gh" ${a("close")}>계속</button><button class="btn go" ${a("poffy")}>끝내기</button></div>`);
A.poffy = () => {
  const o = psnap();
  for (const k in Plan.d) if (k >= TODAY) Plan.d[k] = Plan.d[k].filter((x) => x.src !== "p" || x.done);
  PR.on = false;
  Plan.save();
  closeSheet();
  TS.t = "prog";
  stack = [{ n: "train", p: {} }];
  paint("up");
  toast("프로그램 끝", () => pback(o));
};
const WTS = {};
A.wts = (i, d) => {
  i = +i;
  const T = wT(PR, i), g = i === wkno() ? dm(T0.getDay()) : 0, L = D0.filter((q) => q >= g);
  Object.assign(WTS, { i, u: 0, g, o: psnap(), T: T.slice(), ch: 0, l0: wlong(i), d0: wlday(i)[1] });
  WTS.s = d != null && d !== "" && typeof d !== "object" && +d >= g ? +d : L.find((q) => T[q]) ?? L[0];
  if (!WTS.T[WTS.s] && d != null && typeof d !== "object") WTS.T[WTS.s] = 0;
  wtS();
};
A.wtu0 = () => {
  Object.assign(WTS, { i: Math.min(wkno() + 1, wkgo(PR) - 1), u: 1, g: 0, o: psnap(), T: PR.tm.slice(), ch: 0, s: D0.find((d) => PR.tm[d]) ?? 0 });
  WTS.l0 = wlong(WTS.i);
  WTS.d0 = wlday(WTS.i)[1];
  wtS();
};
const wlday = (i) => {
  const z = wits(i).find((q) => q[1].lg);
  return z ? [pd(z[0]).getDay(), dsum(Plan.d[z[0]])] : [0, 0];
};
const wlong = (i) => {
  const z = wits(i).find((q) => q[1].lg);
  return z ? dmin(z[1]) : 0;
}, wsht = (i) => i >= 0 && !big(PR)[i]?.rec && !big(PR)[i]?.st && wlong(i) < wkw(PR, i).long * 2 / 3;
const wtn = () => WTS.u ? "요일과 시간" : `${WTS.i === wkno() ? "이번 주" : WTS.i === wkno() + 1 ? "다음 주" : WTS.i + 1 + "주차"} 시간`;
function wtS() {
  sheet(`<div class="p" id="wtx"><h2 class="d d24">${wtn()}</h2><div id="wtc" style="margin-top:12px"></div><div class="wtv"><span id="wtn"></span></div><div id="wtr" style="margin:0 -20px">${ruler("wt", 15, 180, 5, 30, rlb)}</div><div id="wtp"></div><div class="row" style="gap:8px;margin-top:14px"><button class="btn gh" style="flex:.7" id="wtun" ${a("wtun")}>실행 취소</button><button class="btn go" style="flex:1" ${a("wtok")}>완료</button></div></div>`);
  wtc();
  wtp();
  wtm();
}
const mxt = '<b class="mxt">최대</b>';
const wtc = () => {
  const v = WTS.T[WTS.s];
  $("#wtc").innerHTML = tmc(WTS.T, WTS.s, "wtd", WTS.g, WTS.u ? dm(PR.long) : "");
  $("#wtn").innerHTML = v ? mxt + bigt2(v) : '<b class="d d28">휴식</b>';
  $("#wtr").style.opacity = v ? 1 : 0.35;
  $("#wtun").disabled = !WTS.ch;
  $("#wtun").style.opacity = WTS.ch ? 1 : 0.4;
}, bigt2 = (v) => v < 100 ? `<span class="n">${v}</span><b>분</b>` : `<span class="n">${Math.floor(v / 60)}</span><b>시간</b>${v % 60 ? `<span class="n" style="margin-left:8px">${v % 60}</span><b>분</b>` : ""}`;
const wtm = () => mruler("wt", 15, 180, 5, WTS.T[WTS.s] || PS.lt || 40, (v) => {
  if (WTS.T[WTS.s] === v) return;
  WTS.T[WTS.s] = PS.lt = v;
  WTS.ch = 1;
  wtc();
  clearTimeout(WTS.x);
  WTS.x = setTimeout(wta, 90);
});
const wtrr = () => {
  $("#wtr").innerHTML = ruler("wt", 15, 180, 5, 30, rlb);
  wtm();
};
A.wtd = (d) => {
  d = +d;
  const T = WTS.T;
  if (WTS.s === d && T[d]) {
    T[d] = 0;
    WTS.ch = 1;
  } else {
    if (!T[d]) {
      T[d] = PS.lt || 40;
      WTS.ch = 1;
    }
    WTS.s = d;
  }
  wtc();
  wtrr();
  clearTimeout(WTS.x);
  if (WTS.ch) wta();
};
function wta() {
  const p = PR, i = WTS.i;
  if (WTS.u) {
    p.tm = WTS.T.slice();
    const m = WTS.T[dm(p.long)];
    if (!m) {
      const b = D0.slice().sort((x, y) => WTS.T[y] - WTS.T[x] || y - x)[0];
      if (WTS.T[b]) p.long = jd(b);
    }
    p.days = p.tm.filter((x) => x).length;
  } else {
    p.wt = p.wt || {};
    if (WTS.T + "" === p.tm + "") delete p.wt[i];
    else p.wt[i] = WTS.T.slice();
    if (p.dl) delete p.dl[i];
  }
  Plan.fill(p, 0, 1);
  wtp();
}
const xsc = (x) => x.done && x.sc ? x.sc : dmin(x) * 60, dsec = (L) => (L || []).filter((x) => !x.lost && (x.jm == null || x.done)).reduce((s, x) => s + xsc(x), 0), dsum = (L) => {
  const s = dsec(L);
  return s ? Math.max(1, Math.round(s / 60)) : 0;
}, dtx = (L) => {
  const s = dsec(L);
  return s < 60 ? s + "초" : hm(dsum(L));
}, xtx = (x) => x.done && x.sc ? x.sc + "초" : hm(dmin(x));
const dwm = (L, k) => {
  const q = (L || []).filter((x) => !x.lost && x.jm == null && !x.done && !x.sk && !(k && k < TODAY)), m = q.every((x) => x.k === "str") ? tdm(q) : null, d = k ? Math.round(((S.wu || {})[k] || 0) / 60) : 0, w = q.length && won("w", m) ? WC.wm : 0, c = q.length && won("c", m) ? WC.cm : 0;
  return { w, c, d, all: w + c + d };
}, dwt = (L, k) => {
  const z = dwm(L, k);
  return z.all ? `${z.d || z.w && z.c ? "준비, 마무리" : z.w ? "준비" : "마무리"} ${hm(z.all)}` : "";
};
const wpw = (L) => {
  const T = D0.map((d) => dwt(L.filter((x) => x.d === d))).filter(Boolean);
  return T.length ? `<small class="zwm">${T.sort((p, q) => q.length - p.length)[0]}</small>` : "";
};
const wpv = (L, T, g = -1) => `<div class="w7 w7s">${D0.map((d) => {
  const q = L.filter((x) => x.d === d);
  return `<span class="w7d ${q.length ? "on" : ""}"><b>${MW[d]}</b><span class="w7i">${q.map((x) => {
    const k = EZ.kx(x);
    return `<i class="w7c" style="--c:var(--${k === "h" ? "f" : k === "z" ? "e" : k})">${EZ.KD[k][1]}</i>`;
  }).join("")}</span><small>${q.length ? dsum(q) ? hm(dsum(q)).replace(" ", "<br>") : "정모" : d < g ? "지남" : "휴식"}</small></span>`;
}).join("")}</div>`;
function wmsg() {
  const i = WTS.i, w = wkw(PR, i), l = wlong(i), B = w.long;
  if (!WTS.T.some((v) => v)) return "휴식 주";
  if (w.st || w.rec || w.nr || !B) return "";
  if (wsht(i) && wsht(i - 1)) return "다음 주 롱런 필요";
  const z = wlday(i), f = hm;
  return l < B && l < WTS.l0 && z[1] !== WTS.d0 ? `${WD[z[0]]}요일 ${f(WTS.d0)} → ${f(z[1])}` : l < B ? "롱런 짧음" : "목표 그대로";
}
function wtp() {
  const e = $("#wtp");
  if (!e) return;
  const i = WTS.i, L = wkd(PR, i).flatMap((k) => (Plan.d[k] || []).filter((x) => !x.lost).map((x) => ({ ...x, m: dmin(x), d: dm(pd(k).getDay()) }))), ms = (PR.ms || {})[i], n = L.filter((x) => x.k === "str").length, h = WTS.u && hon(PR), same = !WTS.u && WTS.ch && PR.wt && PR.wt[i] && PR.wt[i - 1] && PR.wt[i] + "" === PR.wt[i - 1] + "";
  e.innerHTML = `<b class="pql" style="margin-top:0">${i === wkno() ? "이번 주" : i === wkno() + 1 ? "다음 주" : i + 1 + "주차"} 훈련${wpw(L)}</b>${wpv(L, WTS.T, WTS.g)}<p class="b wtl">${h ? h.t : WTS.ch ? wmsg() : ""}${ms && WTS.ch && PR.str ? ` <span class="nw">헬스 ${n}번</span>` : ""}</p>${h ? `<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">${h.b.map(([n2, k]) => `<button class="chip" ${a("hon1", k)}>${n2}</button>`).join("")}</div>` : same ? `<button class="chip on" ${a("wtsv")}>평소 시간으로도 쓰기</button>` : ""}`;
  Mv.scan(e);
}
A.wtsv = () => {
  PR.tm = WTS.T.slice();
  delete PR.wt[WTS.i];
  Plan.fill(PR);
  toast("평소 시간도 바꿨어요");
  wtp();
};
A.wtun = () => {
  pback(WTS.o);
  WTS.T = (WTS.u ? PR.tm : wT(PR, WTS.i)).slice();
  WTS.ch = 0;
  WTS.s = WTS.T[WTS.s] ? WTS.s : D0.find((d) => d >= WTS.g && WTS.T[d]) ?? WTS.g;
  wtc();
  wtrr();
  wtp();
};
A.wtok = () => {
  clearTimeout(WTS.x);
  if (WTS.ch) wta();
  if (!WTS.u && askw() === WTS.i) PR.wa = WTS.i;
  if (WTS.ch && !PR.ask && [0, 1, 2].every((j) => wsht(WTS.i - j)) && PR.sk3 !== wkno()) PR.ask = "short";
  const o = WTS.o, ch = WTS.ch;
  save();
  closeSheet();
  re();
  if (ch) toast("시간을 바꿨어요", () => pback(o));
};
function hon(p) {
  if (p.aim === "str") return null;
  const rl = rlate(p);
  if (rl && p.hk !== [p.tm, p.dist, p.goal, p.weeks] + "") return { late: 1, t: `${rdl(p.dist)} ${rl > 26 ? "26주 넘게" : rl + "주"} 필요, 대회까지 ${p.weeks}주`, b: [...ralt(p), ["이대로", "hk"]] };
  const mx = Math.max(...p.tm), ld = p.tm[dm(p.long)] || mx, dn = p.dist === 42 ? "풀코스" : DN[p.dist], dw = { 42: 21, 21: 10, 10: 5 }[p.dist];
  if (p.hk === [p.tm, p.dist, p.goal, p.weeks] + "") return null;
  if (!p.now || p.fin || p.aim === "dist" || p.aim === "start") {
    const nd = (p.aim === "start" ? 30 : TGL[p.dist][p.lvl || 0]) + 10;
    if (ld < nd && nd <= 180) return { t: `롱런 ${hsh(nd)} 필요`, b: [[`${hsh(nd)}으로`, "hl"], ...dw && p.aim !== "start" && !p.race ? [[`${DN[dw]}로`, "hd"]] : [], ["이대로", "hk"]] };
    return null;
  }
  const b = hbest(p);
  if (b - p.goal <= Math.max(10, p.goal * 6e-3)) return null;
  const g = RNG[p.dist][3], v = Math.ceil(b / g) * g;
  if (p.race && v >= p.now && p.goal >= p.now - g) return null;
  return { v, t: `알맞은 목표 ${mst_(v)}`, b: [[`${mst_(v)}으로`, "hg"], ...p.tm.filter((x) => x).length < 6 ? [["하루 더", "h1"]] : [], ["이대로", "hk"]] };
}
const hbest = (p) => {
  const G = big(p).filter((w) => !w.rec && !w.fin);
  let c = 0, r = 0;
  G.forEach((w, i) => {
    c += w.cap0 || w.cap;
    r += fit(p.tm, w, { long: dm(p.long), str: 0 }).S.reduce((s, x) => s + x.m, 0);
  });
  const vd = VD.v(DM[p.dist], p.now);
  return VD.time(DM[p.dist], vd + (gain(vd, p.weeks, Math.max(2, p.tm.filter((x) => x).length)) - vd) * Math.min(1, r / Math.max(1, c)));
};
function hfix(p, k) {
  const h = hon(p);
  if (/^r[sn]\|/.test(k)) {
    const [q, v, d] = k.split("|");
    if (q === "rs") p.dist = +v;
    else {
      const x = RACES[v];
      p.dist = +d;
      p.race = { n: x.n, d: x.d };
    }
    p.hk = "";
    pfix(p, "lvl");
    return pfix(p, "race");
  }
  if (k === "hl") {
    p.tm[dm(p.long)] = (p.aim === "start" ? 30 : TGL[p.dist][p.lvl || 0]) + 10;
  }
  if (k === "hd") {
    p.dist = { 42: 21, 21: 10, 10: 5 }[p.dist];
    pfix(p, "dist");
  }
  if (k === "hg" && h) p.goal = h.v;
  if (k === "h1") {
    const z = D0.filter((d2) => !p.tm[d2]), d = z.sort((x, y) => Math.min(...D0.filter((q) => p.tm[q]).map((q) => Math.abs(q - y))) - Math.min(...D0.filter((q) => p.tm[q]).map((q) => Math.abs(q - x))))[0];
    if (d != null) p.tm[d] = PS.lt || 40;
    p.days++;
  }
  if (k === "hk") p.hk = [p.tm, p.dist, p.goal, p.weeks] + "";
}
A.hon1 = (...K) => {
  hfix(PR, K.filter((x) => typeof x === "string").join("|"));
  WTS.T = PR.tm.slice();
  WTS.ch = 1;
  Plan.fill(PR, 0, 1);
  wtc();
  wtrr();
  wtp();
};
const RS = {};
A.prest = () => {
  RS.a = RS.b = null;
  RS.k = [];
  sheet(`<div class="p"><h2 class="d d24" style="margin-bottom:12px">쉬어 가기</h2><div class="col" style="gap:10px"><button class="aim" ${a("prt")}>${ic("cal", 26)}<span class="f1"><b>여행이나 일</b></span>${ic("right", 20)}</button><button class="aim" ${a("prh")}>${ic("heart", 26)}<span class="f1"><b>부상</b></span>${ic("right", 20)}</button></div></div>`);
};
A.prt = () => {
  const m = dadd(T0, -dm(T0.getDay()));
  sheet(`<div class="p"><h2 class="d d24" style="margin-bottom:12px">언제부터 언제까지</h2><div class="rsg">${[...MW].map((x) => `<small>${x}</small>`).join("")}${Array.from({ length: 35 }, (_, i) => iso(dadd(m, i))).map((k) => `<button ${k < TODAY ? "disabled" : a("prd2", k)} class="${RS.a && k >= RS.a && k <= (RS.b || RS.a) ? "on" : ""}" aria-label="${md(pd(k))}">${pd(k).getDate()}</button>`).join("")}</div><button class="btn ${RS.a ? "go" : "gh"}" style="margin-top:16px" ${a("prgo")}>${RS.a ? `${((n) => n + "일 쉬기")(diff(RS.b || RS.a) - diff(RS.a) + 1)}` : "날을 눌러 주세요"}</button></div>`);
};
A.prd2 = (k) => {
  if (!RS.a || RS.b || k < RS.a) {
    RS.a = k;
    RS.b = null;
  } else RS.b = k;
  A.prt();
};
const wkof = (k) => Math.floor((diff(k) - diff(iso(wkmon(PR, 0)))) / 7), easeb = (k, n) => {
  const i = wkof(k);
  PR.ad = PR.ad || {};
  if (n >= 14) {
    PR.ad[i] = { f: 0.6, e: 1 };
    PR.ad[i + 1] = { f: 0.8 };
  } else if (n > 7) PR.ad[i] = { f: 0.8 };
};
A.prgo = () => {
  if (!RS.a) return toast("휴식일을 선택해 주세요");
  const o = psnap(), b = RS.b || RS.a, n = diff(b) - diff(RS.a) + 1;
  PR.off = [...(PR.off || []).filter((x) => x.b >= TODAY), { a: RS.a, b }];
  easeb(iso(dadd(pd(b), 1)), n);
  for (const k in Plan.d) if (k >= RS.a && k <= b) Plan.d[k] = Plan.d[k].filter((x) => x.src !== "p" || x.done);
  Plan.fill(PR, 0, 1);
  closeSheet();
  re();
  toast(`${n}일 비웠어요`, () => pback(o));
};
A.prh = () => sheet(`<div class="p"><h2 class="d d24" style="margin-bottom:6px">어디를 쉬게 할까요</h2><div class="hbf" style="height:min(300px,34vh)">${bfig("front", RS.k.flatMap((h) => HURT[h][1]))}${bfig("back", RS.k.flatMap((h) => HURT[h][1]))}</div><div class="hbc">${Object.entries(HURT).map(([k, v]) => `<button class="chip ${RS.k.includes(k) ? "on" : ""}" aria-pressed="${RS.k.includes(k)}" ${a("prk", k)}>${v[0]}</button>`).join("")}</div><button class="btn ${RS.k.length ? "go" : "gh"}" style="margin-top:16px" ${a("prhg")}>${RS.k.length ? "일주일 달리기 쉬기" : "부위를 선택해 주세요"}</button></div>`, () => Bf.on(() => {
}, (r) => {
  const k = Object.keys(HURT).find((h) => HURT[h][1].includes(r));
  k ? A.prk(k) : toast("다리와 허리만 여쭤 봐요");
}, () => {
}));
A.prk = (k) => {
  const i = RS.k.indexOf(k);
  i < 0 ? RS.k.push(k) : RS.k.splice(i, 1);
  A.prh();
};
const htset = (b) => {
  PR.ht.b = b;
  const i = wkof(iso(dadd(pd(b), 1)));
  PR.ad = PR.ad || {};
  for (const q of PR.ht.w || []) delete PR.ad[q];
  PR.ht.w = [i];
  PR.ad[i] = { f: 0.6, e: 1 };
  for (const k in Plan.d) if (k >= TODAY) Plan.d[k] = Plan.d[k].filter((x) => x.src !== "p" || x.done || !x.hd);
};
A.prhg = () => {
  if (!RS.k.length) return toast("부위를 선택해 주세요");
  const o = psnap();
  PR.ht = { k: RS.k.slice(), a: TODAY };
  htset(iso(dadd(T0, 6)));
  Plan.fill(PR, 0, 1);
  closeSheet();
  re();
  toast("1주 헬스만", () => pback(o));
};
A.phm = () => {
  const o = psnap();
  htset(iso(dadd(pd(PR.ht.b), 7)));
  Plan.fill(PR, 0, 1);
  re();
  toast("일주일 더 쉬어요", () => pback(o));
};
A.phx = () => {
  const o = psnap(), i = wkno();
  PR.ad = PR.ad || {};
  for (const q of PR.ht.w || []) delete PR.ad[q];
  PR.ad[i] = { f: 0.6, e: 1 };
  if (dm(T0.getDay()) > 2) PR.ad[i + 1] = { f: 0.6, e: 1 };
  delete PR.ht;
  Plan.fill(PR, 0, 1);
  re();
  toast("편한 달리기부터 다시 넣었어요", () => pback(o));
};
const wzero = (i) => !wT(PR, i).some((v) => v) || wkd(PR, i).every((k) => offd(PR, k) || hurd(PR, k)), wany = (i) => wkd(PR, i).some((k) => (Plan.d[k] || []).some((x) => x.done && (x.k === "run" || PR.aim === "str")));
function roll() {
  if (!PR.on || PR.rw === wkno()) return;
  const i = wkno();
  PR.rw = i;
  PR.ad = PR.ad || {};
  if (PR.ask && PR.ask !== "up") delete PR.ask;
  let c = 0;
  while (i - 1 - c >= 0 && !wany(i - 1 - c)) c++;
  if (c === 1 && wzero(i - 1)) c = 0;
  if (c >= 4) PR.ask = "four";
  if (c >= 2) {
    PR.ad[i] = { f: 0.6, e: 1 };
    PR.ad[i + 1] = { f: 0.8 };
  } else if (c === 1) {
    PR.ad[i] = { f: 0.8 };
    PR.ask = "one";
  } else if (i && wfoot(i - 1) === 1) PR.ad[i] = { hold: 1, ...PR.ad[i] };
  Plan.fill(PR);
}
function pfeel(v) {
  const o = QU.log.at(-1), x = (o && o.u && Plan.find(o.u) || [])[2] || dne().filter((z) => z.did).at(-1);
  if (!x) return;
  x.fl = v;
  if (x.k === "run") x.fe = v + 1;
  const L = Object.keys(Plan.d).filter((k) => k <= TODAY).sort().flatMap((k) => Plan.d[k].filter((z) => z.done && z.fl != null && z.k === x.k)), n = (q, c) => L.length >= c && L.slice(-c).every((z) => z.fl === q);
  if (x.k === "str") {
    if (n(0, 2) || n(2, 2)) {
      S.hl = Math.max(-2, Math.min(3, (S.hl || 0) + (v ? -1 : 1)));
      L.slice(-2).forEach((z) => z.fl = 1);
      xclr();
      Plan.save();
      toast(v ? "다음 헬스는 횟수를 줄일게요" : "다음 헬스는 횟수를 늘릴게요");
    }
    return Plan.save();
  }
  if (PR.on && n(2, 2)) {
    const k = Object.keys(Plan.d).filter((q) => q > TODAY).sort().find((q) => Plan.d[q].some((z) => z.src === "p" && !z.done && z.k === "run" && "tfh".includes(lib(z.id).g) && !z.rc));
    if (k) {
      const z = Plan.d[k].find((z2) => z2.src === "p" && !z2.done && z2.k === "run" && "tfh".includes(lib(z2.id).g)), o2 = { ...z };
      Object.assign(z, { id: "이지런", n: "이지런", m: Math.max(20, Math.min(45, z.m)), hd: 1 });
      L.slice(-2).forEach((q) => q.fl = 1);
      Plan.save();
      return toast(`${WD[pd(k).getDay()]}요일 ${o2.n}은 이지런으로 변경`.replace(/([가-힣])은 이지/, (m, c) => c + ((c.charCodeAt() - 44032) % 28 ? "은" : "는") + " 이지"), () => {
        Object.assign(z, o2);
        z.hd = o2.hd;
        Plan.save();
      });
    }
  }
  if (PR.on && PR.aim !== "str" && !PR.fin && PR.now && n(0, 3) && !PR.ask) {
    PR.ask = "up";
    L.slice(-3).forEach((q) => q.fl = 1);
  }
  Plan.save();
}
const AIM = [["start", "달리기 시작", "쉬지 않고 30분"], ["dist", "완주", "5km부터 풀코스"], ["time", "기록 단축", ""], ["race", "대회", ""], ["str", "헬스", ""]];
const LVL = [["처음", 0, 3], ["30분 연속 가능", 34, 3], ["주 2~3번", 40, 4], ["주 4번 이상", 47, 5]];
const HURT = { knee: ["무릎과 허벅지 앞", ["quads"], ["lunge", "squat"]], shin: ["정강이", ["shin"], ["toe", "calf"]], calf: ["종아리", ["calves"], ["calf", "calfb"]], ankle: ["발목과 발바닥", ["ankle"], ["calf", "calfb", "toe"]], hams: ["허벅지 뒤", ["hams"], ["sldl", "goodm"]], hip: ["엉덩이", ["glutes", "hipside"], ["sldl", "slbr", "lunge"]], back: ["허리", ["back"], ["goodm", "superm", "sldl"]] };
const hmvs = (id, H) => {
  if (!H || !H.length) return null;
  const no = H.flatMap((h) => HURT[h][2]), mv = SET(id).mv, o = mv.filter((k) => !no.includes(k));
  if (o.length === mv.length) return null;
  for (const k of ["bridge", "plank", "birddog", "bandw", "sideplank", "pushup"]) if (o.length < Math.min(5, mv.length) && mvk(k) && !o.includes(k) && !no.includes(k)) o.push(k);
  return o;
};
const WREC = { start: 8, str: 8, 5: 8, 10: 10, 21: 12, 42: 16 }, ODEF = { 2: [3], 3: [3, 5], 4: [2, 3, 5], 5: [2, 3, 4, 5], 6: [1, 2, 3, 4, 5], 7: [1, 2, 3, 4, 5, 6] }, wdd = (n, l) => [l, ...(ODEF[n] || ODEF[3]).map((o) => (l + o) % 7)];
const nwk = (p) => Math.max(4, needw(p.lvl || 0, p.dist, p.m0)), PWK = (p) => p.aim === "str" ? [4, 6, 8, 12] : p.aim === "start" ? [8, 10, 12] : p.aim === "dist" || !p.lvl ? ((n) => [n, n + 2, n + 4, n + 6])(nwk(p)) : p.dist === 42 ? [12, 14, 16, 18, 20] : p.dist === 21 ? [8, 10, 12, 14, 16] : p.dist === 10 ? [6, 8, 10, 12, 14] : [4, 6, 8, 10, 12];
const rwk = (d) => Math.floor((pd(d) - wkmon({ start: TODAY }, 0)) / 6048e5 + 0.01) + 1;
const RN8 = (k) => /풀/.test(k) ? 42 : /하프/.test(k) ? 21 : parseFloat(String(k).replace(/[^\d.]/g, "")) || 0, rdi = (x) => {
  if (x.n && !document.querySelector("#app.wide")) {
    const c = (S.rk8 || {})[x.n];
    if (c) return [RN8(c)];
    const L = rdi0(x);
    return L.length ? L : [Math.max(0, ...x.k.map(RN8))];
  }
  return rdi0(x);
}, rdi0 = (x) => x.k.flatMap((k) => /트레일/.test(k) ? [] : /^풀|^42/.test(k) ? [42] : /하프/.test(k) ? [21] : /^10K/.test(k) ? [10] : /^5K/.test(k) ? [5] : []), rcan = (d) => RL().filter((x) => !x.nd && rdi(x).includes(d) && diff(x.d) >= 10 && rwk(x.d) <= 26).sort((p, q) => S.races.includes(q.n) - S.races.includes(p.n) || rnb(p) - rnb(q) || (p.d < q.d ? -1 : 1)), rnb = (x) => Math.min(6, Math.floor(rgd(x, rgn()) / 60)), rneed = (p, d = p.dist) => needw(p.lvl || 0, d, p.m0), rok = (p, x, d = p.dist) => d <= [0, 5, 10, 21][p.lvl || 0] || rwk(x.d) + 1 >= rneed(p, d), rlate = (p) => p.race && p.aim !== "str" && !rok(p, p.race) ? rneed(p) : 0, ralt = (p) => {
  const x = RACES.find((r) => r.n === p.race.n && r.d === p.race.d), s = (x ? rdi(x) : [5, 10, 21]).filter((d) => d < p.dist && rok(p, p.race, d)).sort((a2, b) => b - a2)[0], o = s ? [[`${x ? "이 대회" : "같은 날"} ${rdl(s)}`, "rs|" + s]] : [], f = (d) => rcan(d).filter((z) => rok(p, z, d) && (!x || z !== x)).sort((a2, b) => rnb(a2) - rnb(b) || (a2.d < b.d ? -1 : 1))[0], n = f(p.dist);
  if (n) o.push([`${md(pd(n.d))} ${n.n}`, `rn|${RACES.indexOf(n)}|${p.dist}`]);
  else {
    const d = [21, 10, 5].find((d2) => d2 < p.dist && f(d2));
    if (d) o.push([`${md(pd(f(d).d))} ${rdl(d)}, ${f(d).n}`, `rn|${RACES.indexOf(f(d))}|${d}`]);
  }
  return o;
};
const PSQ = (p) => p.aim === "str" || p.aim === "start" ? ["aim", "when"] : ["aim", p.aim === "race" ? "race" : "dist", "lvl", ...p.now && p.aim !== "dist" ? ["goal"] : [], "when"];
const tmdef = (p) => {
  const T = Array(7).fill(0);
  if (p.aim === "str") {
    T[1] = T[4] = 40;
    return T;
  }
  for (const d of wdd(LVL[p.lvl || 0][2], p.long ?? 0)) T[dm(d)] = 40;
  T[dm(p.long ?? 0)] = p.aim === "start" ? 40 : TGL[p.dist][p.lvl || 0] + 10;
  return T;
};
const plong = (p) => {
  if (p.lf != null && p.tm[dm(p.lf)]) {
    p.long = p.lf;
    return;
  }
  const b = D0.filter((d) => p.tm[d]).sort((x, y) => p.tm[y] - p.tm[x] || y - x)[0];
  if (b != null) p.long = jd(b);
};
const long30 = () => {
  const L = Object.keys(Plan.d).filter((k) => k <= TODAY && diff(k) > -31).flatMap((k) => Plan.d[k].filter((x) => x.done && x.k === "run").map(dmin));
  return L.length > 2 ? Math.max(...L) : 0;
};
const krt = (z, d) => +z.d === +d ? z.t : Math.round(z.t * (DM[d] / DM[z.d]) ** 1.06 / RNG[d][3]) * RNG[d][3];
const hst = (p) => {
  const z = p.aim !== "str" && !p.lvl;
  if (p.s0) p.str = z ? 0 : 2;
  else if (!p.sx) {
    if (z && p.str) {
      p.s2 = p.s3 || p.str;
      p.str = 0;
      delete p.s3;
    } else if (!z && p.s2) {
      p.str = p.s2;
      delete p.s2;
      delete p.s3;
    }
  }
};
const pfix = (p, k) => {
  const g = () => RNG[p.dist];
  p.hurt = p.hurt || [];
  if (k === "aim") {
    p.race = null;
    p.rd = null;
    p.fin = 0;
    p.gt = 0;
    if (p.aim === "start") {
      if (p.kr && p.lvl) p.lv0 = p.lvl;
      p.dist = 5;
      p.now = 0;
      p.lvl = 0;
      p.fin = 1;
    } else if (p.lv0 && !p.lvl) {
      p.lvl = p.lv0;
      p.lv0 = 0;
    }
    if (p.aim === "race") pfix(p, "rdist");
    if (p.aim === "dist" && p.lvl == null) p.lvl = 1;
    hst(p);
  }
  if (k === "lvl") hst(p);
  if (k === "rdist") {
    const L = rcan(p.dist);
    if (!p.race || !p.race.own && !L.some((x) => x.n === p.race.n && x.d === p.race.d)) {
      const z = L.find((x) => S.races.includes(x.n)) || L.find((x) => rok(p, x) && rnb(x) < 3) || L[0];
      p.race = z ? { n: z.n, d: z.d } : null;
    }
  }
  if (["aim", "dist", "lvl", "rdist"].includes(k) && p.aim !== "str" && p.aim !== "start") {
    const v = LVL[p.lvl ?? 1][1];
    if (k !== "aim" || !p.now || p.nd !== p.dist) p.now = p.kr ? krt(p.kr, p.dist) : v ? Math.round(VD.time(DM[p.dist], p.vd0 && k === "dist" ? p.vd0 : v) / g()[3]) * g()[3] : 0;
    p.now = p.now && Math.max(g()[0], Math.min(g()[1], p.now));
    p.nd = p.dist;
    p.gt = 0;
  }
  if (k === "lvl") p.vd0 = 0;
  if (["aim", "dist", "lvl", "rdist"].includes(k) || !p.tm) {
    const m = long30();
    p.m0 = m && m < STL[p.lvl || 0] ? Math.max(20, f5(m)) : 0;
    if (!p.tt || !p.tm) {
      p.tm = tmdef(p);
      p.lf = null;
    }
  }
  if (p.aim === "str") p.str = Math.min(3, p.tm.filter((x) => x).length);
  if (p.aim === "str" && k === "aim") p.hb = Object.keys(Plan.d).filter((d) => d <= TODAY && diff(d) > -31).flatMap((d) => Plan.d[d]).filter((x) => x.done && x.k === "str").length > 3 ? 2 : 0;
  p.kind = p.aim === "str" ? "str" : "both";
  p.days = p.tm.filter((x) => x).length;
  plong(p);
  if (p.race) {
    p.weeks = rwk(p.race.d);
    p.rd = pd(p.race.d).getDay();
  } else {
    p.rd = null;
    const L = PWK(p), z = WREC[p.aim] || WREC[p.dist];
    if (["aim", "dist", "lvl", "rdist"].includes(k) || !L.includes(p.weeks)) p.weeks = p.aim === "dist" ? L[0] : L.includes(z) ? z : L[1];
  }
  if (!p.now) p.fin = 1;
  else if (p.aim === "dist") p.fin = 1;
  else if (p.aim === "time") p.fin = 0;
  pgoal(p, k);
  if (p.aim !== "str" && (p.str || p.s3)) {
    const w = p.s3 || p.str, m = smax(p);
    p.str = Math.min(w, m);
    if (p.str < w) p.s3 = w;
    else delete p.s3;
  }
  if (p.aim !== "str" && p.str) {
    const w = p.sw || p.sm || 15, L = smn(p);
    p.sm = L.filter((m) => m <= w).at(-1) || L[0];
    if (p.sm < w) p.sw = w;
    else delete p.sw;
  }
};
const pgoal = (p, k) => {
  if (k === "now" && p.now) p.kr = { d: p.dist, t: p.now };
  if (!p.now || p.aim === "str") return;
  const g = RNG[p.dist], b = VD.time(DM[p.dist], gain(VD.v(DM[p.dist], p.now), p.weeks, Math.max(2, p.days)));
  if (p.fin) p.goal = Math.ceil(b);
  else if (!p.goal || p.goal >= p.now || p.goal < p.now * 0.8 || k !== "wd") {
    p.goal = Math.max(g[0], Math.ceil(b / g[3]) * g[3]);
    if (p.goal >= p.now) {
      p.goal = p.now - g[3];
      if (p.aim === "race" && k !== "fin" && (!p.kr || PR.on && PR.fin)) {
        p.fin = 1;
        p.goal = Math.ceil(b);
      }
    }
  }
};
const pbase = () => {
  const p = { ...PR };
  for (const k of ["tm", "wt", "ad", "dl", "rep", "off", "ht", "ask", "ms", "wa", "rw", "hk", "sk3", "m0", "lf", "tt", "s2", "s3", "sx", "sw"]) delete p[k];
  p.hurt = [];
  if (!p.aim) {
    p.aim = "start";
    p.dist = 5;
    p.now = 0;
    p.lvl = 0;
    p.fin = 1;
    if (p.str == null) {
      p.str = 0;
      p.s0 = 1;
    }
  }
  if (p.lvl == null) p.lvl = 1;
  if (!p.kr && p.now && p.aim !== "start") p.kr = { d: p.dist, t: p.now };
  p.str = p.str ?? 2;
  p.sm = p.sm || 15;
  p.at = p.at || "pm";
  p.long = p.long ?? 0;
  p.nd = p.dist;
  if (p.race && diff(p.race.d) < 10) p.race = null;
  return p;
}, ptm = (p) => {
  if (PR.on || PR.tm) {
    p.tm = PR.tm && PR.tm.slice();
    p.tt = 1;
  }
  return p;
};
A.newp = (f) => {
  if (PS.dr && PS.p && f !== 1) return go("newp", {}, { full: 1, up: 1 });
  const p = ptm(pbase());
  PS.p = p;
  pfix(p, "");
  if (PR.on && PR.goal && !PR.fin) {
    p.goal = PR.goal;
    p.weeks = PR.weeks;
    p.hk = [p.tm, p.dist, p.goal, p.weeks] + "";
  }
  PS.q = "aim";
  PS.back = 0;
  PS.w2 = null;
  PS.ts = null;
  PS.dr = 1;
  go("newp", {}, { full: 1, up: 1 });
};
A.pquick = (d) => {
  const p = ptm(pbase());
  Object.assign(p, { aim: "dist", dist: +d, lvl: p.kr ? p.lvl : +d === 5 ? 0 : 1, now: 0, race: null, rd: null, weeks: 0 });
  PS.p = p;
  pfix(p, "aim");
  PS.q = +d === 5 ? "when" : "lvl";
  PS.back = 0;
  PS.w2 = null;
  PS.ts = null;
  PS.dr = 1;
  go("newp", {}, { full: 1, up: 1 });
};
const AIP = { dist: (() => {
  let c = "";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) c += `<rect x="${8 + x * 9}" y="${8 + y * 9}" width="9" height="9" fill="var(--ink)"/>`;
  return `<path d="M7 5V84" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><rect x="8" y="8" width="45" height="36" fill="var(--bg)"/>${c}<rect x="8" y="8" width="45" height="36" fill="none" stroke="var(--ink)" stroke-width="2.5"/>`;
})(), time: `<path d="M34 5h12M40 5v9M64 20l5-5" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="47" r="32" fill="var(--bg)" stroke="var(--t)" stroke-width="6"/><path d="M40 47V15A32 32 0 0 1 40 79" fill="var(--t)" opacity=".32"/><path d="M40 22v5M40 67v5M15 47h5" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><path d="M40 47L23 33" stroke="var(--act)" stroke-width="4.5" stroke-linecap="round"/><circle cx="40" cy="47" r="4" fill="var(--act)"/>`, race: `<g transform="rotate(-7 34 42)"><rect x="2" y="15" width="64" height="52" rx="7" fill="var(--l)"/><g fill="var(--bg)"><circle cx="9" cy="22" r="2.6"/><circle cx="9" cy="60" r="2.6"/><circle cx="59" cy="22" r="2.6"/><circle cx="59" cy="60" r="2.6"/></g><text x="27" y="54" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="36" fill="var(--bg)">128</text></g>` };
const aimp = (k, on) => k === "str" || k === "start" ? `<span class="nop"><i>${ic(k === "str" ? "gym" : "shoe", 34)}</i></span>` : "";
const dch = (p, f) => `<div class="g4">${[5, 10, 21, 42].map((k) => `<button class="${p.dist === k ? "on" : ""}" aria-pressed="${p.dist === k}" ${a(f, k)}><b>${k === 42 ? "풀코스" : DN[k]}</b></button>`).join("")}</div>`;
const Q = { aim: ["목표", (p) => `<div class="col" style="gap:10px">${AIM.map(([k, n, s]) => `<button class="aim ${p.aim === k ? "on" : ""}" aria-pressed="${p.aim === k}" ${a("pa", k)}><span class="aip" ${p.aim === k && k !== "str" && k !== "start" ? `data-cad="${k === "dist" ? 1 : 1.35}"` : ""}>${AIP[k] ? `<svg viewBox="-6 0 92 88" aria-hidden="true">${AIP[k]}</svg>` : ""}<span>${aimp(k, p.aim === k)}</span></span><span class="f1"><b>${n}</b>${s ? `<small class="ams">${s}</small>` : ""}</span>${p.aim === k ? ic("check", 22) : ""}</button>`).join("")}</div>`], race: ["대회", (p) => {
  const L = rcan(p.dist), own = p.race && !p.race.n0 && !L.some((x) => x.n === p.race.n);
  return `${dch(p, "prd")}<label class="aim ${p.race && p.race.own ? "on" : ""}" style="margin-top:14px;min-height:60px"><span class="f1"><b style="font-size:16px">다른 대회 날짜</b></span><input type="date" id="prdate" aria-label="대회 날" min="${iso(dadd(T0, 10))}" max="${iso(dadd(T0, 178))}" value="${p.race && p.race.own ? p.race.d : ""}"></label><div style="margin-top:8px">${[...L.reduce((m, x) => m.set(rsd(x), [...m.get(rsd(x)) || [], x]), /* @__PURE__ */ new Map())].map(([g, Z]) => `<h2 class="d s20" style="margin:18px 0 2px">${g}</h2>` + Z.map((x) => {
    const on = p.race && p.race.n === x.n && p.race.d === x.d;
    return `<button class="li" aria-pressed="${!!on}" ${a("prc", RACES.indexOf(x))}><span class="f1"><b class="el" style="display:block">${x.n}</b><span class="s14 mut">${md(pd(x.d))} ${WD[pd(x.d).getDay()]}요일, ${x.s}</span></span>${S.races.includes(x.n) ? `<span class="tag rn">내 대회</span>` : ""}<span class="rad ${on ? "on" : ""}">${on ? ic("check", 16) : ""}</span></button>`;
  }).join("")).join("") || '<p class="mut b" style="padding:24px 0">26주 안 대회 없음</p>'}</div>`;
}], dist: ["거리", (p) => `<div class="col" style="gap:10px">${[[5, "5km", ""], [10, "10km", ""], [21, "하프", "21.1km"], [42, "풀코스", "42.2km"]].map(([k, n, s]) => opt(p.dist === k, n, s, "pq", "dist", k)).join("")}</div>`], lvl: ["지금 실력", (p) => `<div class="col" style="gap:8px">${LVL.map(([n], i) => `<button class="lvb ${p.lvl === i ? "on" : ""}" aria-pressed="${p.lvl === i}" ${a("pl", i)}><b class="f1">${n}</b>${p.lvl === i ? ic("check", 20) : ""}</button>`).join("")}</div>${p.now ? `<div class="row sb" style="margin-top:24px;align-items:flex-end"><b style="line-height:1.4">지금 ${DN[p.dist]} 기록<br><span class="mut s14" id="pnp">1km ${mmss(p.now / DM[p.dist] * 1e3)}</span></b><span class="n" style="font-size:60px" id="pn">${mmss(p.now)}</span></div><div style="margin:8px -20px 0">${ruler("pr", ...RNG[p.dist].slice(0, 2), RNG[p.dist][3], RNG[p.dist][4], tl)}</div>` : ""}`], goal: ["목표 기록", (p) => `<div style="text-align:center"><span class="n" style="font-size:84px;opacity:${p.fin ? 0.3 : 1}" id="pn">${mmss(p.goal)}</span><div class="b mut" id="pnp" style="margin-top:6px"></div></div><div style="margin:14px -20px 0">${ruler("pg", ...RNG[p.dist].slice(0, 2), RNG[p.dist][3], RNG[p.dist][4], tl)}</div><div id="gp" style="margin-top:22px"></div>${p.aim === "race" ? `<button class="lvb ${p.fin ? "on" : ""}" style="margin-top:18px" aria-pressed="${!!p.fin}" ${a("pf")}><b class="f1">기록보다 완주</b>${p.fin ? ic("check", 20) : ""}</button>` : ""}`], when: ["요일과 시간", (p) => pwhen(p)] };
const phch = (p) => [["", "없음"], ...Object.entries(HURT).map(([k, v]) => [k, v[0]])].map(([k, n]) => {
  const on = k ? p.hurt.includes(k) : !p.hurt.length;
  return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" ${a("ph", k)}>${n}</button>`;
}).join(""), phnt = (p) => p.hurt.length ? `<p class="b" style="margin-top:16px;line-height:1.5">${p.aim === "str" ? "첫 주 그 부위 제외" : "첫 주 달리기 휴식, 2주 편하게"}. 계속 아프면 병원</p>` : "";
const PAT = [["am", "아침", 7], ["no", "낮", 12], ["pm", "저녁", 19]];
const pwcell = (p) => {
  const v = p.tm[PS.ts];
  return `${tmc(p.tm, PS.ts, "pd", -1, p.aim === "str" ? "" : dm(p.long))}<div class="wtv"><span>${v ? mxt + bigt2(v) : '<b class="d d28">휴식</b>'}</span></div>`;
};
const pwprev = (p) => {
  let i = 0, w = wsim(p, 0);
  if (!w.S.length) {
    i = 1;
    w = wsim(p, 1);
  }
  return `<b class="pql">${i ? "다음 주" : "이번 주"} 훈련${wpw(w.S)}</b>${wpv(w.S.map((x) => ({ ...x, mv: x.k === "str" ? SET(x.id).mv : 0 })), p.tm, w.gone)}`;
};
const pwopt = (p) => `${p.aim === "str" ? "" : `<b class="pql">오래 달릴 날</b><div class="hs" style="margin:0 -20px">${D0.filter((d) => p.tm[d]).map((d) => `<button class="chip ${dm(p.long) === d ? "on" : ""}" style="min-width:52px" aria-pressed="${dm(p.long) === d}" ${a("plg", d)}>${MW[d]}</button>`).join("")}</div>`}<b class="pql">시간대</b><div class="sg3">${PAT.map(([k, t]) => `<button class="${p.at === k ? "on" : ""}" aria-pressed="${p.at === k}" ${a("pat", k)}>${t}</button>`).join("")}</div>${p.aim === "str" ? "" : `<b class="pql">헬스</b><div class="sg3">${[[0, "없음"], [1, "한 번"], [2, "두 번"], [3, "세 번"]].filter(([k]) => !k || k <= smax(p)).map(([k, t]) => `<button class="${p.str === k ? "on" : ""}" aria-pressed="${p.str === k}" ${a("pst", k)}>${t}</button>`).join("")}</div>${p.str ? `<div class="hs" style="margin:10px -20px 0">${smn(p).map((m) => `<button class="chip ${p.sm === m ? "on" : ""}" aria-pressed="${p.sm === m}" ${a("psm", m)}>${m}분</button>`).join("")}</div>` : ""}`}<button class="li" style="margin-top:18px;border-top:1px solid var(--line)" ${a("phs")}><b class="f1">아픈 곳</b><b class="mut el" style="max-width:52%">${p.hurt.length ? p.hurt.map((h) => HURT[h][0]).join(", ") : "없음"}</b>${ic("right", 20)}</button>`;
const pwk5 = (p) => p.race ? "" : `<div class="pwk5" role="group" aria-label="기간">${PWK(p).map((k) => `<button class="chip ${p.weeks === k ? "on" : ""}" aria-pressed="${p.weeks === k}" ${a("pwe", k)}>${k}주</button>`).join("")}</div>`;
const pwhen = (p) => `${pwk5(p)}<div id="pwc">${pwcell(p)}</div><div id="wtr" style="margin:0 -20px">${ruler("wt", 15, 180, 5, 30, rlb)}</div><div id="pwv">${pwprev(p)}</div><div id="pwo">${pwopt(p)}</div>`;
const pwre = (k = "wd", r = 1) => {
  const p = PS.p;
  p.tt = 1;
  pfix(p, k);
  const w5 = $(".pwk5");
  if (w5) w5.outerHTML = pwk5(p);
  $("#pwc").innerHTML = pwcell(p);
  $("#wtr").style.opacity = p.tm[PS.ts] ? 1 : 0.35;
  clearTimeout(PS.x);
  const f = () => {
    const e = $("#pwv");
    if (!e) return;
    e.innerHTML = pwprev(p);
    Mv.scan(e);
    const o = $("#pwo"), xs = $$(".hs", o).map((x) => x.scrollLeft);
    o.innerHTML = pwopt(p);
    $$(".hs", o).forEach((x, i) => x.scrollLeft = xs[i] || 0);
  };
  r ? f() : PS.x = setTimeout(f, 90);
  if (r === 2) {
    $("#wtr").innerHTML = ruler("wt", 15, 180, 5, 30, rlb);
    pwm();
  }
};
const pwm = () => {
  const p = PS.p;
  $("#wtr").style.opacity = p.tm[PS.ts] ? 1 : 0.35;
  mruler("wt", 15, 180, 5, p.tm[PS.ts] || PS.lt || 40, (v) => {
    if (p.tm[PS.ts] === v) return;
    if (p.aim === "str" && !p.tm[PS.ts] && p.days > 2) return;
    p.tm[PS.ts] = PS.lt = v;
    pwre("wd", 0);
  });
};
A.pd = (d) => {
  d = +d;
  const p = PS.p, T = p.tm, n = T.filter((x) => x).length;
  if (PS.ts === d && T[d]) {
    if (n < 2) return toast("하루는 필수");
    T[d] = 0;
  } else {
    if (!T[d]) {
      if (p.aim === "str" && n > 2) return toast("헬스는 주 3번까지");
      T[d] = PS.lt || 40;
    }
    PS.ts = d;
  }
  pwre("wd", 2);
};
A.plg = (d) => {
  PS.p.lf = jd(+d);
  pwre();
};
A.pat = (k) => {
  PS.p.at = k;
  pwre();
};
A.pst = (n) => {
  for (const k of ["s0", "s2", "s3"]) delete PS.p[k];
  PS.p.sx = 1;
  PS.p.str = +n;
  pwre();
};
A.psm = (n) => {
  delete PS.p.sw;
  PS.p.sm = +n;
  pwre();
};
A.pwe = (n) => {
  PS.p.weeks = +n;
  pwre();
};
A.phs = () => sheet(`<div class="p"><h2 class="d d24">아픈 곳</h2><div class="hbf" style="height:min(300px,34vh)">${bfig("front", PS.p.hurt.flatMap((h) => HURT[h][1]))}${bfig("back", PS.p.hurt.flatMap((h) => HURT[h][1]))}</div><div class="hbc" id="phc">${phch(PS.p)}</div><div id="phn">${phnt(PS.p)}</div><button class="btn go" style="margin-top:14px" ${a("phsx")}>다 골랐어요</button></div>`, () => Bf.on(() => {
}, (r) => {
  const k = Object.keys(HURT).find((h) => HURT[h][1].includes(r));
  k ? A.ph(k) : toast("다리와 허리만 여쭤 봐요");
}, () => {
}));
A.phsx = () => {
  closeSheet();
  pwre();
};
A.pa = (k) => {
  const p = PS.p;
  if (p.aim === k) return;
  p.aim = k;
  pfix(p, "aim");
  re();
};
A.prd = (d) => {
  PS.p.dist = +d;
  pfix(PS.p, "rdist");
  re();
};
A.prc = (i) => {
  const x = RACES[i];
  PS.p.race = { n: x.n, d: x.d };
  pfix(PS.p, "race");
  re();
};
A.pl = (i) => {
  const p = PS.p;
  p.lvl = +i;
  p.now = 0;
  p.kr = null;
  pfix(p, "lvl");
  re();
};
A.pf = () => {
  const p = PS.p;
  p.fin = p.fin ? 0 : 1;
  p.gt = 1;
  pgoal(p, "fin");
  re();
};
A.ph = (k) => {
  const p = PS.p, H = p.hurt;
  if (!k) H.length = 0;
  else {
    const i = H.indexOf(k);
    i < 0 ? H.push(k) : H.splice(i, 1);
  }
  bset(H.flatMap((h) => HURT[h][1]));
  $("#phc").innerHTML = phch(p);
  $("#phn").innerHTML = phnt(p);
};
const tl = (v) => v >= 3600 ? `${Math.floor(v / 3600)}:${String(v % 3600 / 60).padStart(2, "0")}` : v / 60;
const RNG = { 5: [840, 2700, 1500, 15, 60], 10: [1740, 5400, 3e3, 30, 300], 21: [3900, 12600, 6600, 60, 600], 42: [8400, 21600, 14400, 120, 1800] };
const opt = (on, n, s, ...f) => `<button class="row" style="width:100%;min-height:62px;border-radius:min(20px,var(--r));padding:10px 18px;gap:10px;text-align:left;${on ? "background:var(--btn);color:var(--onbtn)" : "background:var(--sf)"}" aria-pressed="${on}" ${a(...f)}><b class="f1" style="font-size:20px">${n}</b>${s ? `<span class="s14" style="opacity:.78">${s}</span>` : ""}${on ? ic("check", 22) : ""}</button>`;
const pfrom = () => {
  const s = stack.at(-2), x = s && s.n === "race" && RACES[s.p.i];
  if (typeof PS.q !== "number") return;
  const z = pbase(), p = PS.p = Object.assign(z, { dist: PS.p.dist, race: null });
  p.aim = "race";
  p.lvl = p.now ? p.lvl ?? 2 : 0;
  if (x) {
    const D = rdi(x);
    if (D.length && !D.includes(p.dist)) p.dist = D[0];
    p.race = D.length ? { n: x.n, d: x.d } : { n: x.n, d: x.d, own: 1 };
  }
  if (p.race && (diff(p.race.d) < 10 || rwk(p.race.d) > 26)) p.race = null;
  PS.q = "lvl";
  PS.w2 = null;
  PS.ts = null;
  PS.dr = 1;
  pfix(p, p.race ? "lvl" : "rdist");
};
R.newp = () => {
  pfrom();
  cur().stay = () => {
    if (PS.back || PS.q === "done" || PSQ(PS.p).indexOf(PS.q) > 0) {
      A.pqb();
      return true;
    }
  };
  const p = PS.p;
  if (PS.ts == null || !p.tm[PS.ts]) PS.ts = p.aim === "str" ? D0.find((d) => p.tm[d]) : dm(p.long);
  const L = PSQ(p), i = L.indexOf(PS.q);
  if (PS.q === "done") return progDone(p);
  const no = PS.q === "race" && !p.race;
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("pqb")}>${ic("back", 24)}</button><b class="f1"></b><b class="mut" style="padding-right:12px"><span class="n" style="font-size:20px;color:var(--ink)">${i + 1}</span> / ${L.length}</b></div><div class="p"><h1 class="d d28" style="margin:10px 0 20px">${Q[PS.q][0]}</h1>${Q[PS.q][1](p)}</div><div style="height:96px"></div><div class="fix"><button class="btn ${no ? "gh" : ""}" ${no ? "disabled" : ""} ${a("pqn")}>${no ? "대회 선택" : PS.back ? "완료" : i === L.length - 1 ? "계획 보기" : "다음"}</button></div>`;
};
function gpic(p, v, b) {
  if (v >= p.now) return "";
  const N = Math.max(b.need, p.weeks), w = 350, h = 210, lo = Math.min(v, b.best), X = (i) => 14 + i / N * (w - 28), Y = (t) => 34 + (p.now - t) / (p.now - lo) * (h - 78), e = (t) => 1 - Math.pow(1 - t, 1.6), K = b.ok ? p.weeks : N, pt = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return [X(t * K), Y(p.now - (p.now - v) * e(t))];
  }), P = pt.map((q) => q.map((z) => z.toFixed(1)).join(" ")).join("L"), rx = X(p.weeks), ry = b.ok ? Y(v) : Y(p.now - (p.now - v) * e(p.weeks / K)), tx = (x, y, t, c, s = 16, an = "middle") => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="${s}" font-weight="700" fill="${c}">${t}</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;display:block" role="img" aria-label="지금 ${mmss(p.now)}에서 ${mmss(v)}까지 ${K}주"><path d="M${P}L${pt.at(-1)[0]} ${h - 30}L14 ${h - 30}Z" fill="var(--sf)"/><path d="M${P}" fill="none" stroke="var(--line)" stroke-width="7" stroke-linecap="round"/><path d="M${pt.filter((q) => q[0] <= rx + 0.5).map((q) => q.join(" ")).join("L")}" fill="none" stroke="var(--ac)" stroke-width="7" stroke-linecap="round"/><circle cx="14" cy="${Y(p.now)}" r="8" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/>${tx(4, Y(p.now) - 18, "지금 " + mmss(p.now), "var(--mut)", 14, "start")}<circle cx="${rx}" cy="${ry}" r="9" fill="var(--ac)" stroke="var(--bg)" stroke-width="3"/>${b.ok ? "" : `<circle cx="${X(N)}" cy="${Y(v)}" r="8" fill="var(--bg)" stroke="var(--mut)" stroke-width="3" stroke-dasharray="4 4"/>`}${tx(b.ok ? w - 8 : rx, h - 8, p.weeks + "주", b.ok ? "var(--ink)" : "var(--ink)", 15, b.ok ? "end" : "middle")}${b.ok ? "" : tx(w - 6, h - 8, N + "주", "var(--mut)", 15, "end")}</svg>`;
}
Mn.newp = (v) => {
  cadon(v);
  const p = PS.p, g = RNG[p.dist];
  if (PS.q === "lvl" && p.now) mruler("pr", g[0], g[1], g[3], p.now, (x) => {
    p.now = x;
    p.vd0 = VD.v(DM[p.dist], x);
    p.nd = p.dist;
    $("#pn").textContent = mmss(x);
    $("#pnp").textContent = `1km ${mmss(x / DM[p.dist] * 1e3)}`;
    pgoal(p, "now");
  });
  if (PS.q === "goal") {
    const f = () => {
      const b = build({ ...p, kind: "run", str: 0, wd: D0.filter((d) => p.tm[d]).map(jd) });
      $("#pnp").innerHTML = p.fin ? "" : p.goal >= p.now ? "지금보다 빠르게" : b.ok ? `${mmss(p.now - p.goal)} 줄이기, 1km ${mmss(p.goal / DM[p.dist] * 1e3)}` : `${p.weeks}주 최고 ${mst_(Math.round(hbest(p) / g[3]) * g[3])}`;
      $("#gp").innerHTML = p.fin ? "" : gpic(p, p.goal, b);
    };
    f();
    mruler("pg", g[0], g[1], g[3], Math.round(p.goal / g[3]) * g[3], (x) => {
      const z = p.fin;
      p.fin = 0;
      p.goal = x;
      $("#pn").textContent = mmss(x);
      $("#pn").style.opacity = 1;
      if (z) return re();
      f();
    });
  }
  if (PS.q === "when") pwm();
  const e = $("#prdate");
  if (e) e.onchange = () => {
    if (!e.value || e.value < e.min || e.value > e.max) return toast("열흘 뒤부터 26주 안에서 골라요");
    p.race = { n: "내 대회", d: e.value, own: 1 };
    pfix(p, "race");
    re();
  };
};
A.pq = (k, v) => {
  const p = PS.p;
  p[k] = +v;
  if (typeof PS.q === "number") {
    p.weeks = 8;
    return;
  }
  pfix(p, k);
  re();
};
A.pqb = () => {
  const L = PSQ(PS.p), i = PS.q === "done" ? L.length : L.indexOf(PS.q);
  if (PS.back) {
    PS.back = 0;
    PS.q = "done";
    return paint("in");
  }
  if (i <= 0) return back();
  PS.q = L[i - 1];
  paint("in");
};
A.pqn = () => {
  const p = PS.p, L = PSQ(p), i = L.indexOf(PS.q);
  if (PS.q === "goal" && !p.fin && p.goal >= p.now) return toast("지금보다 빠르게");
  PS.w2 = null;
  if (PS.back) {
    PS.back = 0;
    PS.q = "done";
  } else PS.q = L[i + 1] || "done";
  paint("in");
};
A.pgoq = (q) => {
  PS.back = 1;
  PS.q = q;
  paint("in");
};
function progDone(p) {
  const G = big(p), n = wkgo(p), wi = Math.min(n - 1, PS.w2 ?? 0), w = wsim(p, wi), h = hon(p), dn = p.dist === 42 ? "풀코스" : DN[p.dist], S1 = w.S.map((x) => ({ ...x, mv: x.k === "str" ? SET(x.id).mv : 0 })), r = tdm(w.S.filter((x) => x.k === "run")), E = [["aim", AIM.find((q) => q[0] === p.aim)[1]], ...p.aim === "race" ? [["race", p.race.n.length > 12 ? p.race.n.slice(0, 11) + "…" : p.race.n]] : ["dist", "time"].includes(p.aim) ? [["dist", dn]] : [], ...PSQ(p).includes("goal") ? [["goal", p.fin ? "기록보다 완주" : `목표 ${mst_(p.goal)}`]] : [], ...p.aim === "str" || p.aim === "start" ? [] : [["lvl", p.now ? `지금 ${mst_(p.now)}` : "걷뛰기부터"]], ...p.race ? [] : [["when", `${p.weeks}주`]], ["when", D0.filter((d) => p.tm[d]).map((d) => MW[d]).join(" ")], ...p.aim === "str" ? [] : [["when", `롱런 ${MW[dm(p.long)]}요일`]], ...p.aim === "str" || !p.str ? [] : [["when", ((q) => `헬스 ${p.str}번 ${q.length ? Math.max(...q.map((x) => x.m)) : p.sm}분`)(w.S.filter((x) => x.k === "str"))]], ...p.hurt.length ? [["when", `${p.hurt.map((h2) => HURT[h2][0]).join(", ")} 휴식`]] : []];
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("pqb")}>${ic("back", 24)}</button></div><div class="p"><h1 class="d d34">${p.race ? md(pd(p.race.d)) : `${p.weeks}주`}<br>${p.aim === "str" ? "헬스" : p.aim === "start" ? "쉬지 않고 30분" : `${dn} ${p.fin ? "완주" : mst_(p.goal)}`}</h1>${p.race && !p.race.own ? `<p class="b mut" style="margin-top:6px">${p.race.n}</p>` : ""}</div>
${h ? `<div class="p"><div class="pbx"><b style="font-size:17px">${h.t}</b><div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px">${h.b.map(([t, k], i) => `<button class="chip" ${a("honp", k)}>${t}</button>`).join("")}</div></div></div>` : p.race && p.weeks < 4 ? '<p class="b p" style="margin-top:10px">가벼운 대회 준비</p>' : ""}
<div class="p" style="margin-top:4px">${hill(hG(p), wi, { act: "pw2" })}</div><div class="p row sb" style="margin-top:8px"><b class="s20">${wi + 1}주차 ${G[wi].name}</b><b class="mut">${r ? `달리기 ${hm(r)}` : wpw(w.S)}</b></div><div class="p" style="margin-top:12px">${w.S.length ? wpv(S1, wT(p, wi), w.gone) : '<p class="mut b" style="padding:14px 0">다음 주 시작</p>'}</div>
<div class="p" style="margin-top:6px"><b class="pql">바꾸기</b><div style="display:flex;flex-wrap:wrap;gap:8px">${E.map(([q, t]) => `<button class="chip" style="color:var(--ink)" ${a("pgoq", q)}>${t}</button>`).join("")}</div></div><div style="height:100px"></div><div class="fix row" style="gap:10px">${psm(p) ? `<button class="btn gh" style="flex:.7" ${a("pgsv")}>처음부터</button><button class="btn go" style="flex:1" ${a("pgsv", 1)}>이어서</button>` : `<button class="btn go" ${a("pgsv")}>계획 저장</button>`}</div>`;
}
A.honp = (...K) => {
  K = K.filter((x) => typeof x === "string").join("|");
  if ($(".sh")) closeSheet();
  hfix(PS.p, K);
  pfix(PS.p, "wd");
  re();
};
A.pw2 = (i) => {
  PS.w2 = +i;
  re();
};
const psm = (p) => PR.on && !pover() && p.aim === PR.aim && p.dist === PR.dist && !p.race === !PR.race && p.weeks > wkno() + 1;
A.pgno = () => {
  hfix(PS.p, "hk");
  closeSheet();
  A.pgo("");
};
A.pgsv = (q) => {
  q = q === "1" ? q : "";
  const h0 = hon(PS.p);
  if (h0 && h0.late) return sheet(`<div class="p"><h2 class="d d24">지금은 무리한 대회</h2><b class="mut" style="display:block;margin:6px 0 16px">${h0.t}</b><div class="col" style="gap:10px">${h0.b.slice(0, -1).map(([t, k]) => `<button class="aim" style="min-height:62px;padding:10px 18px" ${a("honp", k)}><b class="f1">${t}</b>${ic("right", 20)}</button>`).join("")}</div><button class="btn gh" style="margin-top:14px" ${a("pgno")}>이대로 저장</button></div>`);
  A.pgo(q);
};
A.pgo = (q) => {
  const p = PS.p, o = psnap(), cn = q === "1" && psm(p), st = PR.start;
  if (!cn) for (const k in Plan.d) Plan.d[k] = Plan.d[k].filter((x) => x.src !== "p" || x.done || k < TODAY).map((x) => x.src === "p" ? { ...x, src: "o" } : x);
  for (const k of ["wt", "ad", "dl", "rep", "off", "ht", "ask", "ms", "wa", "hk", "sk3", "vd0", "tt", "s0", "lv0", "s2", "s3", "sx", "sw"]) delete p[k];
  p.start = cn ? st : TODAY;
  p.on = true;
  p.rw = 0;
  for (const k in PR) delete PR[k];
  Object.assign(PR, p);
  kmrel();
  Plan.fill(PR);
  PS.w = null;
  PS.dr = 0;
  PS.p = null;
  TS.t = "prog";
  NAV.L = NAV.L.filter((n) => n.stack.at(-1).n !== "newp");
  tab = "train";
  stack = [{ n: "train", p: {} }];
  paint("up");
  toast(`${PR.weeks}주 계획 완성`, () => pback(o));
  $("#toast").classList.add("tup");
};
