// 시안 2판 옷 그림 한 벌(r6/design/wear.mjs 를 그대로 옮김). 그림을 고칠 땐 시안 쪽을 고친 뒤 다시 복사한다.
// 사람 없는 옷차림 그림 한 벌 (12/21) — 「오늘」 화면의 옷차림 칸에 쓰는 부품.
// 옷 하나 = 바닥에 펴 놓고 위에서 본 낱개 그림. 모두 같은 각도(정면 평면) · 같은 빛(왼쪽 위) · 같은 바닥 그림자.
// 색은 남색 · 회색 · 흰색 + 코랄 한 색. 로고 · 글자 · 무늬 · 사람 없음. (캡만 옆에서 본 모습, 양말은 한 켤레를 눕혀 겹친 모습)
// 작게 그릴 때(높이 60px 아래)는 윤곽을 굵게 하고 가는 솔기를 빼서 또렷하게 나옴. 따로 할 일 없음.
//   wear('tee', { s: 96 })                       → 옷 하나의 SVG 문자열
//   WEAR_NAME.tee                                → '반팔'   (WEAR_SHORT: 좁은 칸용 짧은 이름. 장갑은 어디서나 「장갑」, 두꺼운 것은 「방한장갑」)
//   wear('gloves', { s: 96, dark: true }) · outfit(items, { dark: true })  → 어두운 바탕용: 남색 옷이 한 단계 밝아지고 밝은 남회색 테가 생김(기본은 꺼짐)
//   outfit(['beanie','longsleeve','windbreaker','tights','gloves','socks'], { layout: 'body' | 'rail' | 'grid', w: 328, label: true, big: 1 })

// ── 색 ──
const T = {
  l: { hi: '#eef0f4', base: '#dde1e7', lo: '#c3c9d2', edge: '#7b8595', seam: '#8f97a5', sh: '#1a2230', so: 0.2, ho: 0.75, in: '#aab0ba' }, // 밝은 회색
  m: { hi: '#c9ced6', base: '#b3bac5', lo: '#99a1ae', edge: '#6c7584', seam: '#7b8391', sh: '#161d28', so: 0.24, ho: 0.5, in: '#868d99' }, // 중간 회색
  d: { hi: '#485773', base: '#33415a', lo: '#232e43', edge: '#172033', seam: '#7083a3', sh: '#04080f', so: 0.45, ho: 0.2, in: '#1b2536' }, // 남색
  c: { hi: '#f77e67', base: '#f35f46', lo: '#d93d22', edge: '#b02c14', seam: '#c4371d', sh: '#7a1b08', so: 0.3, ho: 0.36, in: '#b83017' }, // 코랄
  p: { hi: '#fbfcfd', base: '#eef0f4', lo: '#d6dbe2', edge: '#939cab', seam: '#a0a8b5', sh: '#1a2230', so: 0.16, ho: 0.9, in: '#bcc2cb' }, // 아주 밝은 회색(우비 · 물병)
  g: { hi: '#6f7a89', base: '#4b5563', lo: '#2c333e', edge: '#222830', seam: '#7b8696', sh: '#06090d', so: 0.4, ho: 0.28, in: '#242a33' }, // 렌즈
};
// 어두운 바탕용(dark: true): 남색과 렌즈만 한 단계 밝게, 테는 밝은 남회색
const TD = { d: { ...T.d, hi: '#60708f', base: '#4a5a78', lo: '#37455f', edge: '#a9b7cd', sh: '#0a111d' }, g: { ...T.g, hi: '#7d8898', base: '#596373', lo: '#3a424e', edge: '#a9b7cd' } };
const R = (v) => Math.round(v * 100) / 100;

// ── 길(path) 도구 ──
function parseD(d) { const re = /([MLCQAZ])([^MLCQAZ]*)/g; const out = []; let m; while ((m = re.exec(d))) out.push({ c: m[1], p: (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number) }); return out; }
function mapD(d, f, flip) {
  return parseD(d).map(({ c, p }) => {
    if (c === 'Z') return 'Z';
    if (c === 'A') { const [x, y] = f([p[5], p[6]]); return `A${p[0]} ${p[1]} ${flip ? -p[2] : p[2]} ${p[3]} ${flip ? 1 - p[4] : p[4]} ${R(x)} ${R(y)}`; }
    const q = []; for (let i = 0; i < p.length; i += 2) { const [x, y] = f([p[i], p[i + 1]]); q.push(R(x), R(y)); } return c + q.join(' ');
  }).join('');
}
const mirX = (d) => mapD(d, ([x, y]) => [100 - x, y], true);
const flipYd = (d) => mapD(d, ([x, y]) => [x, 100 - y], true);
/** 왼쪽 절반(가운데 위 → 왼쪽으로 돌아 → 가운데 아래)을 주면 좌우 대칭인 닫힌 길로 */
function sym(d) {
  const segs = parseD(d); let cur = null; const list = [];
  for (const s of segs) { const to = s.c === 'A' ? [s.p[5], s.p[6]] : s.p.slice(-2); if (s.c !== 'M') list.push({ ...s, from: cur }); cur = to; }
  const mx = ([x, y]) => `${R(100 - x)} ${R(y)}`; let back = '';
  for (let i = list.length - 1; i >= 0; i--) { const { c, p, from } = list[i];
    if (c === 'L') back += `L${mx(from)}`;
    else if (c === 'C') back += `C${mx([p[2], p[3]])} ${mx([p[0], p[1]])} ${mx(from)}`;
    else if (c === 'Q') back += `Q${mx([p[0], p[1]])} ${mx(from)}`;
    else if (c === 'A') back += `A${p[0]} ${p[1]} ${-p[2]} ${p[3]} ${p[4]} ${mx(from)}`; }
  return d + back + 'Z';
}
const ell = (cx, cy, rx, ry) => `M${R(cx - rx)} ${cy}A${rx} ${ry} 0 1 1 ${R(cx + rx)} ${cy}A${rx} ${ry} 0 1 1 ${R(cx - rx)} ${cy}Z`;
/** 두 끝이 둥근 막대(손가락 · 엄지) */
function capsule(x1, y1, x2, y2, r) { let dx = x2 - x1, dy = y2 - y1; const len = Math.hypot(dx, dy); dx /= len; dy /= len; const nx = dy * r, ny = -dx * r;
  return `M${R(x1 + nx)} ${R(y1 + ny)}L${R(x2 + nx)} ${R(y2 + ny)}A${r} ${r} 0 0 1 ${R(x2 - nx)} ${R(y2 - ny)}L${R(x1 - nx)} ${R(y1 - ny)}A${r} ${r} 0 0 1 ${R(x1 + nx)} ${R(y1 + ny)}Z`; }
/** 마디가 있는 통(패딩 소매): 가운데 선 점들 · 마디마다 폭 · 볼록한 정도 */
function tube(pts, ws, bulge = 0) {
  const n = pts.length, L = [], Q = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    L.push([pts[i][0] + dy * ws[i] / 2, pts[i][1] - dx * ws[i] / 2]); Q.push([pts[i][0] - dy * ws[i] / 2, pts[i][1] + dx * ws[i] / 2]); }
  const seg = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy); return `Q${R((A[0] + B[0]) / 2 + (dy / len) * bulge)} ${R((A[1] + B[1]) / 2 - (dx / len) * bulge)} ${R(B[0])} ${R(B[1])}`; };
  let d = `M${R(L[0][0])} ${R(L[0][1])}`; for (let i = 0; i < n - 1; i++) d += seg(L[i], L[i + 1]);
  d += `L${R(Q[n - 1][0])} ${R(Q[n - 1][1])}`; for (let i = n - 1; i > 0; i--) d += seg(Q[i], Q[i - 1]); d += 'Z';
  const ribs = []; for (let i = 1; i < n - 1; i++) ribs.push(`M${R(L[i][0])} ${R(L[i][1])}L${R(Q[i][0])} ${R(Q[i][1])}`);
  return { d, ribs, L, Q };
}

// ── 그리는 판 ──
function ctx(name, { flip = false, side = '', px = 1, dark = false } = {}) {
  const P = (t) => (dark && TD[t]) || T[t];
  // px = 화면 px / 그림 1칸. 윤곽은 언제나 바깥으로 0.8px 쯤, 0.45칸짜리 솔기는 1px 이 안 되는 크기에서 뺌
  const EW = Math.min(4.6, Math.max(1.3, 1.65 / px));
  const u = `w${name}${Math.random().toString(36).slice(2, 8)}`; const X = flip ? flipYd : (d) => d;
  let defs = '', edges = '', k = 0; const gid = {}; const bb = [100, 100, 0, 0];
  const grow = (d) => { for (const s of parseD(d)) { const p = s.c === 'A' ? s.p.slice(5) : s.p; for (let i = 0; i + 1 < p.length; i += 2) { bb[0] = Math.min(bb[0], p[i]); bb[2] = Math.max(bb[2], p[i]); bb[1] = Math.min(bb[1], p[i + 1]); bb[3] = Math.max(bb[3], p[i + 1]); } } };
  const grad = (t) => { if (!gid[t]) { gid[t] = `${u}${t}`; const o = P(t); defs += `<linearGradient id="${gid[t]}" gradientUnits="userSpaceOnUse" x1="16" y1="6" x2="84" y2="96"><stop offset="0" stop-color="${o.hi}"></stop><stop offset="0.5" stop-color="${o.base}"></stop><stop offset="1" stop-color="${o.lo}"></stop></linearGradient>`; } return `url(#${gid[t]})`; };
  const clipId = (d) => { const id = `${u}c${k++}`; defs += `<clipPath id="${id}"><path d="${d}"></path></clipPath>`; return id; };
  const c = {
    u, bb, T, alpha: 1,
    /** 한 켤레 중 그릴 쪽(몸 배치에서 한 짝씩 놓을 때) */
    sides: side === 'l' ? [(d) => d] : side === 'r' ? [mirX] : [(d) => d, mirX],
    /** 옷 조각: 바탕 그러데이션 + 가장자리 부드러운 음영. 테두리 선은 모든 조각 뒤에 따로 모아 그림(바깥 윤곽만 보이게) */
    shape(d0, t, { vol = 1, edge = true, rule = '', ew = EW } = {}) {
      const d = X(d0); grow(d); const o = P(t); const fr = rule ? ` fill-rule="${rule}" clip-rule="${rule}"` : '';
      if (edge) edges += `<path d="${d}" fill="${o.edge}" stroke="${o.edge}" stroke-width="${dark && TD[t] ? R(ew * 1.25) : ew}" stroke-linejoin="round"${fr}></path>`;
      let s = `<path d="${d}" fill="${grad(t)}"${fr}></path>`;
      if (vol) { const id = `${u}c${k++}`; defs += `<clipPath id="${id}"><path d="${d}"${fr}></path></clipPath>`;
        s += `<g clip-path="url(#${id})"><g filter="url(#${u}b)"><path d="${d}" fill="none" stroke="${o.sh}" stroke-opacity="${R(o.so * vol)}" stroke-width="5.5" transform="translate(-1 -1.5)"></path><path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="${R(Math.min(1, o.ho * vol))}" stroke-width="3.4" transform="translate(1.3 1.8)"></path></g></g>`; }
      return s;
    },
    /** 단색 조각(안감 · 덧댄 천) */
    flat: (d, fill, o = 1) => `<path d="${X(d)}" fill="${fill}"${o < 1 ? ` fill-opacity="${o}"` : ''}></path>`,
    /** 솔기선 */
    line: (d, col, w = 0.5, o = 0.85, x = '') => (w < 0.6 && px < 0.7) ? '' : `<path d="${X(d)}" fill="none" stroke="${col}" stroke-width="${w >= 0.6 && px < 0.95 ? R(Math.max(w, 0.95 / px)) : w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round" ${x}></path>`,
    /** 흐린 선(주름 · 그늘) */
    blur: (d, col, w, o) => `<path d="${X(d)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" filter="url(#${u}b)"></path>`,
    blurFill: (d, col, o) => `<path d="${X(d)}" fill="${col}" fill-opacity="${o}" filter="url(#${u}b)"></path>`,
    /** 조각 안에만 보이게 */
    clip: (d, inner) => `<g clip-path="url(#${clipId(X(d))})">${inner}</g>`,
    dot: (x, y, r, fill, o = 1) => `<circle cx="${x}" cy="${flip ? 100 - y : y}" r="${r}" fill="${fill}"${o < 1 ? ` fill-opacity="${o}"` : ''}></circle>`,
    grad, px,
    /** 지금까지 모인 테두리를 꺼냄(겹쳐 놓는 조각마다 테두리가 따로 보이게) */
    take() { const e = edges; edges = ''; return e; },
    done: (body, vb, s) => `<svg viewBox="${vb.join(' ')}" width="${R((s * vb[2]) / 100)}" height="${R((s * vb[3]) / 100)}" style="display: block; flex: none; overflow: visible" aria-hidden="true"><defs><filter id="${u}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.5"></feGaussianBlur></filter><filter id="${u}s" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="1.7" stdDeviation="1.5" flood-color="#1c2533" flood-opacity="0.2"></feDropShadow></filter>${defs}</defs><g filter="url(#${u}s)"${c.alpha < 1 ? ` opacity="${c.alpha}"` : ''}>${edges}${body}</g></svg>`,
  };
  return c;
}
const both = (f, d) => f(d) + f(mirX(d));

// ── 윗옷 공통 ──
/** 둥근 목: 안쪽(뒤판 안감)이 보이고 목 둘레 띠가 있음. (nx, ny) 어깨 쪽 목 점 · by 뒷목 깊이 · fy 앞목 깊이 */
function crew(c, t, nx, ny, by, fy, bw = 2.3) {
  const o = T[t];
  const back = `M${nx} ${ny}C${nx + 3} ${ny + 1.5} ${nx + 7} ${by} 50 ${by}C${100 - nx - 7} ${by} ${100 - nx - 3} ${ny + 1.5} ${100 - nx} ${ny}`;
  const fr = (e) => `C${R(100 - nx - 1.7 + e * 0.5)} ${R(ny + (fy - ny) * 0.72 + e * 0.8)} ${R(100 - nx - 5.8)} ${fy + e} 50 ${fy + e}C${R(nx + 5.8)} ${fy + e} ${R(nx + 1.7 - e * 0.5)} ${R(ny + (fy - ny) * 0.72 + e * 0.8)} ${R(nx - e * 0.55)} ${R(ny + e * 0.1)}`;
  const inner = back + fr(0) + 'Z', st = (e) => `M${R(100 - nx + e * 0.55)} ${R(ny + e * 0.1)}` + fr(e);
  let s = c.flat(inner, o.in);
  s += c.clip(inner, c.blur(back, o.sh, 3.2, 0.5) + c.line(back, o.base, 1.7, 0.75, 'transform="translate(0 0.9)"'));
  s += c.line(st(bw / 2), c.grad(t), bw, 1) + c.line(st(bw / 2), '#ffffff', bw, t === 'd' ? 0.06 : 0.22);
  s += c.line(st(0), o.edge, 0.45, 0.8) + c.line(st(bw), o.seam, 0.45, 0.8);
  return s;
}
/** 세운 깃 + 앞 지퍼. open > 0 이면 그 높이까지 열려 안감이 보임 */
function zipCollar(c, t, { top = 8.4, base = 17, half = 9.6, hem = 89.6, open = 0, lining = 'c', zip = '#2a313b', pull = '#2a313b' }) {
  const o = T[t]; const hx = 50 - half, bx = 50 - half - 3.6;
  const collar = sym(`M50 ${top}C46.4 ${top - 0.3} 43 ${top} ${hx} ${top + 0.9}C${hx - 1.2} ${top + 3.4} ${bx + 1.4} ${base - 2.4} ${bx} ${base}C${bx + 4} ${base + 2.6} 45 ${base + 3.8} 50 ${base + 3.8}`);
  let s = c.shape(collar, t);
  s += c.line(`M${bx} ${base}C${bx + 4} ${base + 2.6} 45 ${base + 3.8} 50 ${base + 3.8}C55 ${base + 3.8} ${100 - bx - 4} ${base + 2.6} ${100 - bx} ${base}`, o.seam, 0.45, 0.8);
  if (open) { const v = `M46.4 ${top + 0.1}C48.4 ${top - 0.6} 51.6 ${top - 0.6} 53.6 ${top + 0.1}L50 ${open}Z`;
    s += c.flat(v, T[lining].in) + c.clip(v, c.flat(`M46.4 ${top + 0.1}C48.4 ${top - 0.6} 51.6 ${top - 0.6} 53.6 ${top + 0.1}L52.4 ${top + 5}L47.6 ${top + 5}Z`, T[lining].base, 0.9) + c.blur(`M46.4 ${top}L50 ${open}L53.6 ${top}`, '#1a0a05', 1.6, 0.35));
    s += c.line(`M46.4 ${top + 0.1}L50 ${open}L53.6 ${top + 0.1}`, zip, 0.7, 1); }
  const z0 = open || top + 0.3;
  s += c.line(`M50 ${z0}L50 ${hem}`, zip, 0.9, 1) + c.line(`M48.9 ${z0 + 1}L48.9 ${hem - 0.4}`, o.seam, 0.35, 0.6) + c.line(`M51.1 ${z0 + 1}L51.1 ${hem - 0.4}`, o.seam, 0.35, 0.6);
  s += c.flat(`M49 ${z0 + 0.4}L51 ${z0 + 0.4}L51.3 ${z0 + 4.2}C51.3 ${z0 + 5} 48.7 ${z0 + 5} 48.7 ${z0 + 4.2}Z`, pull);
  return s;
}

// ── 옷 23가지 ──
const DRAW = {
  // 머리
  cap(c) { // 옆에서 본 모습: 낮은 반구, 앞으로 긴 챙, 뒤 조절 끈
    const t = 'd', o = T[t];
    const crown = 'M9 67.4C6.4 49 18 31 38 30C54 29.4 64.6 41 66.4 60L66.4 64.6C53 67 39 68.6 26.4 69C26.4 62.6 23.6 59.4 19.4 59.4C15.6 59.4 13 62 12.4 67.8Z';
    const brim = 'M63 59.4C76 59 90 62.6 97 69.4C98 70.8 97.2 72.2 95.6 72C87 68.8 76 67.2 64.4 67.6L63 64.5Z';
    const strap = 'M12.2 64.8L26.5 65.8L26.5 69.1L12.3 68Z';
    let s = c.shape(brim, t, { vol: 0.9 }) + c.clip(brim, c.blur('M63 57C67 60 68 64 66.4 70', '#000000', 5, 0.5) + c.blur('M72 61.4C80 62 88 64.4 94 68.4', '#ffffff', 2.4, 0.12));
    s += c.line('M65 67.5C76 67.2 87 68.8 95.6 71.9', T.c.base, 1.3, 1);
    s += c.shape(strap, t, { vol: 0.5 }) + c.flat('M17.6 64.6L21.2 64.9L21.2 69.2L17.6 68.9Z', '#aeb5bf');
    s += c.shape(crown, t, { vol: 1.2 });
    s += c.clip(crown, c.blurFill(ell(29, 43, 10, 8), '#ffffff', 0.1) + c.blur('M66.3 61.6C53 64 39 65.6 26.8 66', '#000000', 2.6, 0.32));
    s += c.line('M38 30.5C48 35 54.6 48 55.6 66', o.seam, 0.45, 0.75) + c.line('M38 30.5C28 35 22.6 46 21 59.6', o.seam, 0.45, 0.75) + c.line('M38 30.5C39.4 42 39.8 54 39.4 68.2', o.seam, 0.45, 0.6);
    s += c.line('M66.3 61.2C53 63.6 39 65.2 26.8 65.6', o.seam, 0.42, 0.7);
    s += c.dot(46.6, 44.6, 0.9, '#10182a') + c.dot(30, 45.6, 0.9, '#10182a');
    s += c.shape(ell(38, 29.6, 3.2, 1.7), t, { vol: 0.6 });
    c.bb.splice(0, 4, 6, 27, 98.4, 72.6);
    return s;
  },
  beanie(c) {
    const t = 'm', o = T[t];
    const dome = 'M24.6 65C23.4 40 32 14.6 50 14.6C68 14.6 76.6 40 75.4 65Z';
    const cuff = 'M22.6 62.6L77.4 62.6C78.5 62.6 79.1 63.4 79 64.6L78.3 80.2C78.2 81.7 77.4 82.5 76 82.5L24 82.5C22.6 82.5 21.8 81.7 21.7 80.2L21 64.6C20.9 63.4 21.5 62.6 22.6 62.6Z';
    let s = c.shape(dome, t), ribs = '', cr = '';
    for (let x = 27.4; x < 73; x += 3.24) ribs += c.line(`M${R(x)} 63Q${R(50 + (x - 50) * 0.94)} 40 ${R(50 + (x - 50) * 0.24)} 15.4`, o.seam, 0.4, 0.42);
    s += c.clip(dome, ribs + c.blur('M22 63L78 63', o.sh, 4, 0.4));
    s += c.shape(cuff, t);
    for (let x = 24.2; x < 77; x += 2.7) cr += c.line(`M${R(x)} 63.6L${R(x)} 81.6`, o.seam, 0.42, 0.55);
    s += c.clip(cuff, cr);
    return s;
  },
  band(c) {
    const t = 'c', o = T[t];
    const outer = 'M14 42A36 11 0 0 1 86 42L86 58A36 11 0 0 1 14 58Z', hole = 'M25.3 50A36 11 0 0 1 74.7 50A36 11 0 0 1 25.3 50Z';
    const back = 'M14 42A36 11 0 0 1 86 42A36 11 0 0 1 74.7 50A36 11 0 0 0 25.3 50A36 11 0 0 1 14 42Z';
    let s = c.shape(outer + hole, t, { rule: 'evenodd' });
    s += c.flat(back, o.in) + c.clip(back, c.blur('M14 42A36 11 0 0 1 86 42', '#3d0d02', 5, 0.45) + c.line('M25.3 50A36 11 0 0 1 74.7 50', o.hi, 1, 0.5, 'transform="translate(0 -0.9)"'));
    s += c.line('M14 42A36 11 0 0 0 86 42', o.edge, 0.5, 0.9);
    s += c.line('M14.4 45A36 11 0 0 0 85.6 45', o.seam, 0.4, 0.7) + c.line('M14.4 55.4A36 11 0 0 0 85.6 55.4', o.seam, 0.4, 0.7);
    c.bb.splice(0, 4, 14, 31, 86, 69);
    return s;
  },
  sunglasses(c) { // 스포츠 선글라스: 한 장 렌즈, 가는 눈썹 테, 코 받침, 뒤로 뻗은 가는 다리(끝만 코랄). 앞에서 조금 내려다본 모습
    const o = T.d;
    const lens = 'M12 43.4C12 40.8 13.8 39.5 17 39.2C28 38.1 39 37.7 50 37.7C61 37.7 72 38.1 83 39.2C86.2 39.5 88 40.8 88 43.4C88 52 81.4 58.6 71.4 58.6C63.6 58.6 58.6 54.2 56.6 48.6C55.6 45.8 53.2 44.4 50 44.4C46.8 44.4 44.4 45.8 43.4 48.6C41.4 54.2 36.4 58.6 28.6 58.6C18.6 58.6 12 52 12 43.4Z';
    const arm = 'M12 40.2L24.4 24.6C25.4 23.4 26.8 23 28.2 23.4L33 24.7C34 25 34.3 26 33.7 26.7C33.2 27.3 32.5 27.4 31.7 27.2L28.3 26.3C27.6 26.1 27 26.3 26.5 26.9L15 41.4Z';
    const brow = 'M11.4 43.4C11.4 40.2 13.4 38.3 17 38C28 36.9 39 36.5 50 36.5C61 36.5 72 36.9 83 38C86.6 38.3 88.6 40.2 88.6 43.4C87.4 41.7 85.6 40.9 83 40.7C72 39.7 61 39.3 50 39.3C39 39.3 28 39.7 17 40.7C14.4 40.9 12.6 41.7 11.4 43.4Z';
    let s = both((d) => c.shape(d, 'd', { vol: 0.5 }), arm);
    s += c.clip(arm, c.flat('M27.8 20L40 20L40 32L27.8 32Z', T.c.base)) + c.clip(mirX(arm), c.flat('M72.2 20L60 20L60 32L72.2 32Z', T.c.base));
    s += c.shape(lens, 'g');
    s += c.clip(lens, c.flat('M20 34L31 34L20 64L9 64Z', '#ffffff', 0.16) + c.flat('M35 34L39.6 34L28.6 64L24 64Z', '#ffffff', 0.1) + c.flat('M67 34L76 34L65 64L56 64Z', '#ffffff', 0.09) + c.blur('M14 56.6C26 61.4 38 58.6 43.4 50', T.c.base, 3, 0.18) + c.blur('M86 56.6C74 61.4 62 58.6 56.6 50', T.c.base, 3, 0.18));
    s += c.shape(brow, 'd', { vol: 0.4 });
    s += both((d) => c.flat(d, '#aeb5bf', 0.9), 'M45.5 48.3C46.3 48.2 46.8 48.8 46.6 49.6L46 52.2C45.8 53 44.9 53.1 44.5 52.4L44.1 51.2C43.7 49.9 44.3 48.6 45.5 48.3Z');
    s += c.line('M28.6 58.6C18.6 58.6 12 52 12 43.4', o.edge, 0.5, 0.7) + c.line('M71.4 58.6C81.4 58.6 88 52 88 43.4', o.edge, 0.5, 0.7);
    return s;
  },
  // 목
  gaiter(c) { // 목에 두르는 천(넥워머): 목에서 흘러내려 주름이 잡힌 넓적한 천 고리. 접힌 윗단(코랄 박음질 한 줄), 양옆이 울퉁불퉁, 물결진 아랫단
    const t = 'd', o = T[t];
    const body = 'M50 23A25 7.4 0 0 1 75 30.4C76.6 33 76.8 36.6 75.4 39.6C74.9 40.6 74.9 41.2 75.3 42C78.4 44.8 79.2 49.2 77.2 52.8C76.6 53.8 76.8 54.6 77.4 55.2C79.8 57.8 80.4 61.6 79 65C78.4 66.6 77 67.8 75 68.4C68 71 62 69.8 55 71.2C48 72.6 42 70.8 36 71.4C31 71.8 27 70.4 24 68C22.2 66.8 21.2 65.6 20.8 64C19.6 61.6 20 58.8 21.8 56.8C22.4 56 22.4 55.2 21.8 54.4C19.8 51.6 20.2 46.8 23.2 43.6C23.8 42.8 23.8 42 23.4 41.2C22.6 37.6 23.2 33.6 25 30.4A25 7.4 0 0 1 50 23Z';
    const mouth = ell(50, 30.4, 25, 7.4), front = 'M25 30.4A25 7.4 0 0 0 75 30.4', back = 'M25 30.4A25 7.4 0 0 1 75 30.4';
    const lip = 'M23.5 41.8C32 46.4 44 47.4 54 46.2C63 45.2 70 43.4 75.2 41.4'; // 접힌 윗단의 아래 끝
    const folds = ['M77.2 54.8C69 58.6 58 59.8 46 58.6', 'M21.9 55.6C28 59 36 60.8 45 61.4', 'M78.6 63.4C73 65.6 66 66.6 59 66.4', 'M30 50.6C36 52.6 43 53.2 49 52.8'];
    let s = c.shape(body, t, { vol: 0.8 });
    s += c.clip(body, `<g transform="translate(0 2.2)">${c.blur(lip, '#000000', 3.6, 0.6)}</g>`
      + folds.map((d, i) => `<g transform="translate(0 1.2)">${c.blur(d, '#000000', i < 2 ? 2.4 : 1.8, 0.5)}</g><g transform="translate(0 -2.2)">${c.blur(d, '#ffffff', 1.8, 0.1)}</g>`).join(''));
    s += c.line(lip, o.edge, 0.55, 0.9) + folds.slice(0, 3).map((d) => c.line(d, o.seam, 0.45, 0.6)).join('');
    s += c.line(lip, T.c.base, 1.2, 1, 'transform="translate(0 -2.6)"');
    s += c.line('M24.4 65.6C27 67.8 31 69 36 68.6C42 68 48 69.8 55 68.4C62 67 68 68.2 74.8 65.8', o.seam, 0.42, 0.7);
    s += c.flat(mouth, o.in) + c.clip(mouth, c.blur(back, '#000000', 5, 0.5) + c.line(front, o.hi, 1.7, 0.8, 'transform="translate(0 -0.9)"'));
    s += c.line(front, o.edge, 0.45, 0.8);
    c.bb.splice(0, 4, 19.6, 22.6, 80.4, 72.2);
    return s;
  },
  // 윗옷
  singlet(c) {
    const t = 'c', o = T[t];
    const torso = sym('M50 21.5C46 21.5 43.2 18.4 42.4 12.6L34.8 12.8C34.6 23 31.8 31.6 26.6 37.4C26.4 54 25.8 71 25.4 86.6C33.5 88 42 88.6 50 88.6');
    const back = 'M42.4 12.6C43.2 18.4 46 21.5 50 21.5C54 21.5 56.8 18.4 57.6 12.6', front = (e) => `M${R(57.6 + e * 0.9)} 12.6C${R(57.4 + e * 0.9)} 22.8 ${R(54.6 + e * 0.4)} ${29.4 + e} 50 ${29.4 + e}C${R(45.4 - e * 0.4)} ${29.4 + e} ${R(42.6 - e * 0.9)} 22.8 ${R(42.4 - e * 0.9)} 12.6`;
    const inner = back + 'L57.6 12.6' + front(0).slice(front(0).indexOf('C')) + 'Z';
    let s = c.shape(torso, t);
    s += c.flat(inner, o.in) + c.clip(inner, c.blur(back, '#3d0d02', 3.4, 0.5));
    s += c.line(front(0), o.edge, 0.45, 0.85) + c.line(front(2), o.seam, 0.45, 0.8);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M36.8 12.8C36.6 23.6 33.8 32.6 28.4 38.4');
    s += c.line('M25.5 84.2C33.5 85.6 42 86.2 50 86.2C58 86.2 66.5 85.6 74.5 84.2', o.seam, 0.42, 0.75);
    s += c.clip(torso, both((d) => c.blur(d, o.sh, 2.4, 0.16), 'M29 42C33 50 35 60 34.4 72'));
    return s;
  },
  tee(c) {
    const t = 'm', o = T[t];
    const torso = sym('M50 16.4C45.6 16.4 41.6 15.8 38.6 14.2C33 15.8 27.2 17.6 22.2 19.6C24.4 24.4 25.2 30 24.6 35.6C24.9 52 24.3 70 24 86.4C32 87.9 41 88.5 50 88.5');
    const slv = 'M24 18.9C20.2 20.4 17.4 22.4 15.6 25L5 39.6L15.6 46.2L26.5 34.5L27 22Z';
    let s = both((d) => c.shape(d, t), slv) + c.shape(torso, t);
    s += crew(c, t, 38.6, 14.2, 16.4, 23.4);
    s += both((d) => c.line(d, o.seam, 0.45, 0.75), 'M22.2 19.6C24.4 24.4 25.2 30 24.6 35.6') + both((d) => c.line(d, o.seam, 0.42, 0.75), 'M6.5 37.6L17.2 44.3');
    s += c.line('M24.1 84C32 85.4 41 86 50 86C59 86 68 85.4 75.9 84', o.seam, 0.42, 0.75);
    s += c.clip(torso, both((d) => c.blur(d, o.sh, 2.4, 0.15), 'M27 39C31.6 45 34 54 34 64'));
    return s;
  },
  longsleeve(c) {
    const t = 'l', o = T[t];
    const torso = sym('M50 16.4C45.6 16.4 41.6 15.8 38.6 14.2C33 15.8 27.2 17.6 22.2 19.6C24.4 24.4 25.2 30 24.6 35.6C24.9 52 24.3 70 24 86.4C32 87.9 41 88.5 50 88.5');
    const slv = 'M24 18.9C20.4 20.4 17.6 22.4 15.8 25.2C11 40 7 58 4.4 76.6L13.2 79C16 63 20.6 47.6 26.6 35L27 22Z';
    const cuff = 'M4.4 76.2L13.3 78.6L12.7 83.4C12.6 84.2 12 84.6 11.2 84.4L4.6 82.6C3.8 82.4 3.5 81.8 3.6 81Z';
    let s = both((d) => c.shape(d, t), slv) + both((d) => c.shape(d, t, { vol: 0.8 }), cuff) + c.shape(torso, t);
    s += crew(c, t, 38.6, 14.2, 16.4, 22.8);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M22.2 19.6C24.4 24.4 25.2 30 24.6 35.6') + both((d) => c.line(d, o.seam, 0.42, 0.8), 'M4.5 76.4L13.2 78.8');
    s += both((d) => c.line(d, o.seam, 0.4, 0.55), 'M16.4 27C13 42 9.6 60 7.6 77.2');
    s += c.line('M24.1 84C32 85.4 41 86 50 86C59 86 68 85.4 75.9 84', o.seam, 0.42, 0.8);
    s += c.clip(torso, both((d) => c.blur(d, o.sh, 2.4, 0.13), 'M27 39C31.6 45 34 54 34 64'));
    return s;
  },
  windbreaker(c) {
    const t = 'c', o = T[t];
    const torso = sym('M50 17.4L37 16.8C32 17.8 27 18.8 22.4 20.4C24.6 25 25.6 30.6 24.8 36C24.8 52 23.8 68 23.2 83.4L24.6 89C33 89.8 42 90.2 50 90.2');
    const slv = 'M24.2 19.6C20.4 21 17.4 23 15.6 26C10.6 41 6.8 58 4 76L13.6 78.6C16.4 63 20.8 48 26.8 35.6L27.2 22.6Z';
    const cuff = 'M4.1 75.6L13.7 78.2L13.1 82.8C13 83.6 12.4 84 11.6 83.8L4.4 81.8C3.6 81.6 3.3 81 3.4 80.2Z';
    let s = both((d) => c.shape(d, t), slv) + both((d) => c.shape(d, t, { vol: 0.8 }), cuff) + c.shape(torso, t);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M22.4 20.4C24.6 25 25.6 30.6 24.8 36') + both((d) => c.line(d, o.seam, 0.42, 0.8), 'M4.2 75.8L13.6 78.4');
    s += c.line('M24.9 31.4C33 33.6 42 34.2 50 34.2C58 34.2 67 33.6 75.1 31.4', o.seam, 0.45, 0.75);
    s += c.line('M23.3 83.6C32 84.6 41 85 50 85C59 85 68 84.6 76.7 83.6', o.seam, 0.45, 0.8);
    s += both((d) => c.line(d, '#2a313b', 0.7, 0.9), 'M31.4 60.5L34.2 72.5');
    s += c.clip(torso, both((d) => c.blur(d, o.sh, 2.4, 0.16), 'M27.4 40C32 46 34.6 52 35 58') + c.blur('M24 86.6C33 87.6 42 88 50 88C58 88 67 87.6 76 86.6', o.sh, 2, 0.16));
    s += zipCollar(c, t, { top: 8.6, base: 16.8, half: 9.4, hem: 89.8 });
    return s;
  },
  vest(c) { // 남색 누빔 조끼(긴팔과 색으로, 패딩과는 소매로 구분)
    const t = 'd', o = T[t];
    const torso = sym('M50 17.4L37 16.8C33.4 17.6 30 18.4 26.6 19.6C28.6 26 29.4 32 27.4 38.4C27 54 26 70 25.4 85C25.4 87.4 26.6 88.6 29 88.8C36 89.4 43 89.6 50 89.6');
    let s = c.shape(torso, t), q = '';
    for (const y of [40, 52, 64, 76]) { const d = `M23 ${y}C36 ${y + 1.8} 64 ${y + 1.8} 77 ${y}`; q += c.blur(d, '#000000', 2.6, 0.5) + c.line(d, o.seam, 0.45, 0.7) + `<g transform="translate(0 3)">${c.blur(d, '#ffffff', 1.8, 0.13)}</g>`; }
    s += c.clip(torso, q);
    s += both((d) => c.line(d, o.seam, 0.45, 0.75), 'M28.4 20C30.4 26.4 31.2 32.4 29.2 38.8');
    s += c.line('M25.5 86C33.4 87 42 87.4 50 87.4C58 87.4 66.6 87 74.5 86', o.seam, 0.42, 0.7);
    s += zipCollar(c, t, { top: 8.6, base: 16.8, half: 9.4, hem: 89.2, open: 25.5, zip: T.c.base, pull: T.c.base });
    return s;
  },
  jacket(c) {
    const t = 'd', o = T[t];
    const ys = [37.4, 47, 56.6, 66.2, 75.8, 85.2], xs = [22.2, 21.6, 21.2, 20.9, 20.8, 21.2];
    let side = ''; for (let i = 1; i < ys.length; i++) side += `Q${R((xs[i - 1] + xs[i]) / 2 - 1.5)} ${R((ys[i - 1] + ys[i]) / 2)} ${xs[i]} ${ys[i]}`;
    const torso = sym(`M50 17.6L36.6 17C31 18.2 25.4 19.6 20.4 21.6C22.4 26.4 23 32 22.2 37.4${side}C21.4 88 23.4 89.6 27 89.8C35 90.2 43 90.4 50 90.4`);
    const tb = tube([[28.6, 24.6], [21.4, 28.2], [17.8, 38.4], [14.8, 49.6], [12.2, 60.8], [10, 72], [8.4, 81]], [7, 17, 16.4, 15.2, 14.2, 13.2, 12.4], 1.2);
    const cuff = 'M3 79.4L14.2 82.3L13.6 86.2C13.5 87 12.9 87.4 12.1 87.2L3.5 85C2.7 84.8 2.4 84.2 2.5 83.4Z';
    let s = c.shape(tb.d, t) + c.shape(mirX(tb.d), t) + both((d) => c.shape(d, 'm', { vol: 0.8 }), cuff);
    for (const f of [(d) => d, mirX]) s += c.clip(f(tb.d), tb.ribs.slice(1).map((r) => c.blur(f(r), '#000000', 2.4, 0.5) + c.line(f(r), o.seam, 0.45, 0.7)).join(''));
    s += c.shape(torso, t);
    let q = ''; for (let i = 0; i < ys.length - 1; i++) { const d = `M${xs[i] - 1} ${ys[i]}C35 ${ys[i] + 1.6} 65 ${ys[i] + 1.6} ${101 - xs[i]} ${ys[i]}`; q += c.blur(d, '#000000', 2.6, 0.5) + c.line(d, o.seam, 0.45, 0.7) + c.blur(d, '#ffffff', 1.8, 0.13).replace('<path', '<path transform="translate(0 3)"'); }
    s += c.clip(torso, q);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M20.4 21.6C22.4 26.4 23 32 22.2 37.4');
    s += zipCollar(c, t, { top: 6.6, base: 17, half: 10.4, hem: 90, open: 23, zip: '#171b21', pull: T.c.base });
    return s;
  },
  raincoat(c) {
    const t = 'p', o = T[t];
    const torso = sym('M50 18L37.4 17.4C32 18.4 27 19.4 22.4 21C24.6 26 25.4 32 24.6 37.6C23.6 55 21.8 73 20.2 90.6C20.1 92 20.8 92.8 22.2 93C31.5 94 41 94.4 50 94.4');
    const slv = 'M24.2 20.2C20.2 21.6 17.2 23.8 15.4 27C10.6 42 6.6 59 3.6 77.4L13.8 80C16.4 64 20.6 49.6 26.6 37L27.2 23Z';
    const hood = sym('M50 2.6C42.6 2.6 36.6 5.8 35 11.4C34 15 34.8 18.6 37 21.4C41 23 45.6 23.6 50 23.6');
    const face = sym('M50 7C45.2 7 41.4 9.8 41.2 14C41 18 44.6 21.8 50 23');
    c.alpha = 0.88;
    let s = both((d) => c.shape(d, t), slv) + c.shape(torso, t);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M22.4 21C24.6 26 25.4 32 24.6 37.6') + both((d) => c.line(d, o.seam, 0.42, 0.75), 'M4.2 74.4L14.2 77');
    s += c.clip(torso, c.flat('M30 18L37 18L27 96L20 96Z', '#ffffff', 0.5) + c.flat('M62 18L65.5 18L59 96L55.5 96Z', '#ffffff', 0.4) + both((d) => c.blur(d, o.sh, 2.4, 0.13), 'M27 41C31 50 32 62 30 76'));
    s += c.line('M20.6 88.2C30 89.6 40.6 90 50 90C59.4 90 70 89.6 79.4 88.2', o.seam, 0.42, 0.7);
    s += c.line('M48.4 23.4L48.4 94.2', o.seam, 0.45, 0.8) + c.line('M51.6 23.4L51.6 94.2', o.seam, 0.45, 0.8);
    for (const y of [30, 43, 56, 69, 82]) s += c.dot(50, y, 1.25, '#8a919d') + c.dot(49.7, y - 0.3, 0.55, '#ffffff', 0.7);
    s += c.shape(hood, t);
    s += c.flat(face, o.in) + c.clip(face, c.blur(sym('M50 7C45.2 7 41.4 9.8 41.2 14C41 18 44.6 21.8 50 23'), o.sh, 4.5, 0.5));
    s += c.line(sym('M50 7C45.2 7 41.4 9.8 41.2 14C41 18 44.6 21.8 50 23'), o.edge, 0.5, 0.8) + c.line(sym('M50 5C43.8 5 39.4 8.6 39.2 14C39 18.6 42.4 22 46 23.2').replace(/Z$/, ''), o.seam, 0.4, 0.6);
    s += both((d) => c.line(d, T.c.base, 0.8, 1), 'M45 22.6C44.6 25.6 44.8 28 44.4 31') + both((d) => c.flat(d, T.c.lo), ell(44.4, 31.6, 0.8, 1.3));
    return s;
  },
  // 아랫옷
  shorts(c) {
    const t = 'd', o = T[t];
    const body = sym('M50 27.6L25.4 27.6C22.8 42 18.8 58 15.2 71.6C24 75.4 35 77.6 44.8 77.8L49 60.4C49.4 58.6 50 57.6 50 56.8');
    const band = sym('M50 21.6L27.2 21.8C26.1 21.9 25.5 22.5 25.4 23.5L25 28.2C33 29 42 29.2 50 29.2');
    let s = c.shape(body, t);
    s += c.clip(body, both((d) => c.blur(d, '#000000', 2.6, 0.34), 'M50 57C44 52 38 49 31 47.6') + both((d) => c.blur(d, '#ffffff', 1.8, 0.07), 'M49 53C43 48.4 37 45.6 30.4 44.4') + c.blur('M50 30L50 57', '#000000', 2.4, 0.3));
    s += c.line('M50 29.4L50 56.6', o.seam, 0.45, 0.7);
    s += both((d) => c.line(d, o.seam, 0.42, 0.7), 'M16 69.2C24.6 72.8 35.2 75 45.3 75.3');
    s += both((d) => c.line(d, T.c.base, 1.2, 1), 'M19.3 56.6C17.8 62 16.5 67 15.3 71.5C17.2 72.4 19.4 73.2 21.6 73.9');
    s += c.shape(band, t, { vol: 0.8 });
    s += c.line('M25.4 25C33 25.6 42 25.9 50 25.9C58 25.9 67 25.6 74.6 25', o.seam, 0.4, 0.5);
    s += both((d) => c.line(d, T.c.base, 0.8, 1), 'M48.7 26.6C48.2 30 47.6 33 46.6 36.4') + both((d) => c.flat(d, T.c.lo), ell(46.4, 37, 0.75, 1.2));
    return s;
  },
  halftights(c) {
    const t = 'd', o = T[t];
    const body = sym('M50 26.4L30 26.4C28.6 40 28 60 28.6 83.2L46.6 84.8L49.2 52C49.5 50.2 50 49.2 50 48.6');
    const band = sym('M50 19.4L31.8 19.6C30.8 19.7 30.2 20.3 30.2 21.3L29.9 27.2C36 28 43 28.2 50 28.2');
    let s = c.shape(body, t);
    s += c.clip(body, both((d) => c.blur(d, '#ffffff', 2.6, 0.1), 'M35 32C34.4 48 34.6 64 35.6 82') + c.blur('M50 29L50 49', '#000000', 2.2, 0.3) + both((d) => c.blur(d, '#000000', 2, 0.28), 'M50 49C47.6 47 45 46 42 45.6'));
    s += c.line('M50 28.4L50 48.4', o.seam, 0.45, 0.7);
    s += both((d) => c.line(d, o.seam, 0.45, 0.75), 'M41.6 28C39.2 44 36.2 62 31.6 83.4');
    s += both((d) => c.line(d, o.seam, 0.42, 0.7), 'M28.5 79.6L46.9 81.2');
    s += c.shape(band, t, { vol: 0.8 });
    s += c.line('M30 23.6C36 24.2 43 24.4 50 24.4C57 24.4 64 24.2 70 23.6', o.seam, 0.4, 0.5);
    return s;
  },
  tights(c) {
    const t = 'd', o = T[t];
    const body = sym('M50 11L32.2 11C30.2 21 29.6 30 30.4 40C31.4 56 33.6 76 35.7 93.4L43.7 94.4C44.1 76 46.1 52 49.3 32C49.6 30.4 50 29.6 50 29');
    const band = sym('M50 5.4L34.2 5.6C33.2 5.7 32.7 6.2 32.6 7.2L32.2 11.8C38 12.5 44 12.7 50 12.7');
    let s = c.shape(body, t);
    s += c.clip(body, both((d) => c.blur(d, '#ffffff', 2.4, 0.1), 'M35.6 16C35 34 37 60 39.4 92') + c.blur('M50 13L50 30', '#000000', 2.2, 0.3));
    s += c.line('M50 12.8L50 28.8', o.seam, 0.45, 0.7);
    s += both((d) => c.line(d, o.seam, 0.45, 0.75), 'M42.6 12.4C40 30 36.4 46 33.2 60') + both((d) => c.line(d, o.seam, 0.45, 0.7), 'M32.4 55.6C36 58.6 41 60.4 46 60.6');
    s += both((d) => c.line(d, T.c.base, 0.9, 1), 'M35.5 90.6L43.8 91.6');
    s += both((d) => c.line(d, o.seam, 0.42, 0.7), 'M36.6 79.6L37.9 91');
    s += c.shape(band, t, { vol: 0.8 });
    s += c.line('M32.5 8.9C38 9.5 44 9.7 50 9.7C56 9.7 62 9.5 67.5 8.9', o.seam, 0.4, 0.5);
    return s;
  },
  pants(c) {
    const t = 'm', o = T[t];
    const body = sym('M50 11.4L27.8 11.4C26.2 30 25.2 60 25.6 86.4L46 87C46.6 66 47.6 46 49.4 34C49.7 32.6 50 31.8 50 31');
    const cuff = 'M26.2 85.6L45.6 86.2L45.4 93.6C45.4 94.6 44.8 95.1 43.8 95.1L28 94.6C27 94.6 26.5 94 26.5 93Z';
    const band = sym('M50 5.4L29.8 5.6C28.8 5.7 28.2 6.2 28.2 7.2L27.8 12.2C35 13 43 13.2 50 13.2');
    let s = c.shape(body, t), rb = '';
    s += c.clip(body, both((d) => c.blur(d, o.sh, 2.2, 0.16), 'M50 33C47.6 36 46 40 45.4 45') + c.blur('M50 14L50 32', o.sh, 2.2, 0.22) + both((d) => c.blur(d, o.sh, 2.6, 0.14), 'M30 52C34 55 39 56 44 55') + both((d) => c.blur(d, o.sh, 2.2, 0.2), 'M26 85C33 85.6 40 85.8 46 86'));
    s += c.line('M50 13.4L50 30.8', o.seam, 0.45, 0.75);
    s += both((d) => c.line(d, o.seam, 0.45, 0.8), 'M36.4 13C35.6 18 32.6 22.6 27.2 24.6');
    s += both((d) => c.shape(d, t, { vol: 0.8 }), cuff);
    for (let x = 28.4; x < 45; x += 2.1) rb += c.line(`M${R(x)} 86.6L${R(x + 0.1)} 94.4`, o.seam, 0.4, 0.5);
    s += both((d) => c.clip(d, d === cuff ? rb : rb.replace(/d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g, (_, a, b, e, f) => `d="M${R(100 - a)} ${b}L${R(100 - e)} ${f}"`)), cuff);
    s += c.shape(band, t, { vol: 0.8 });
    s += c.line('M28 9C35 9.7 43 9.9 50 9.9C57 9.9 65 9.7 72 9', o.seam, 0.4, 0.55);
    s += both((d) => c.line(d, T.c.base, 0.85, 1), 'M48.7 10.4C48 15 47.4 19 46.2 23.4') + both((d) => c.flat(d, T.c.lo), ell(46, 24, 0.8, 1.3));
    return s;
  },
  // 손
  gloves(c) { // 장갑(얇은 것): 가는 손가락, 짧은 골지 손목
    const t = 'd', o = T[t];
    const hand = 'M14.6 76C13.2 68 13.5 60 13.5 52L13.5 35.6A2.55 2.55 0 0 1 18.6 35.6L18.6 50A0.5 0.5 0 0 0 19.6 50L19.6 27.8A2.7 2.7 0 0 1 25 27.8L25 49A0.5 0.5 0 0 0 26 49L26 24.3A2.7 2.7 0 0 1 31.4 24.3L31.4 50A0.5 0.5 0 0 0 32.4 50L32.4 30.2A2.6 2.6 0 0 1 37.6 30.2L37.6 52Q37.8 55.8 39.9 53.9L42.7 46.4A3 3 0 0 1 48.3 48.6L41.6 66.4C39.6 70 37 73 35.8 76Z';
    const cuff = 'M15 74.6L35.4 74.6L36 85.8C36.1 87.2 35.3 88 33.9 88L16.4 88C15 88 14.2 87.2 14.3 85.8Z';
    let s = '';
    for (const f of c.sides) { let rb = ''; for (let x = 16.6; x < 35; x += 2.3) rb += c.line(f(`M${R(x)} 76L${R(x)} 87.4`), o.seam, 0.4, 0.5);
      s += c.shape(f(hand), t) + c.shape(f(cuff), t, { vol: 0.8 }) + c.clip(f(cuff), rb);
      s += c.line(f('M19.1 51C19.1 56 19.3 60 19.8 63'), o.seam, 0.4, 0.5) + c.line(f('M25.5 50C25.5 56 25.5 60 25.6 64'), o.seam, 0.4, 0.5) + c.line(f('M31.9 51C31.9 56 31.7 60 31.3 63'), o.seam, 0.4, 0.5);
      s += c.clip(f(cuff), c.line(f('M13 85.4L37 85.4'), T.c.base, 1.3, 1)); }
    return s;
  },
  mittens(c) { // 방한장갑: 손가락 다섯, 도톰한 마디, 손등 누빔, 긴 손목과 조임 끈
    const t = 'd', o = T[t];
    const fingers = [[13.4, 55, 11.2, 39.8, 3.3], [20.2, 54, 19.4, 33.6, 3.4], [27.2, 54, 27.8, 31, 3.5], [34.2, 55, 36.4, 34.8, 3.4]].map((a) => capsule(...a));
    const thumb = capsule(38.4, 64.6, 45.4, 49.8, 3.7);
    const palm = 'M9.2 71C8.6 64.6 8.8 58.6 9.8 53.6C10.4 50.8 12.4 49.8 15 49.8L33 49.8C36 49.8 37.8 51.2 38 54.2L38.4 58.4C40 61.2 41.6 64 42.8 66.6C41.8 68.8 40 70 39.2 71Z';
    const cuff = 'M8.6 69.6L39.6 69.6L41.4 90C41.5 91.6 40.6 92.4 39.2 92.4L9 92.4C7.6 92.4 6.7 91.6 6.8 90Z', strap = 'M8.4 72.6L39.8 72.6L40.2 77.2L8 77.2Z';
    let s = '';
    for (const f of c.sides) {
      s += fingers.map((d) => c.shape(f(d), t, { vol: 1.15 })).join('') + c.shape(f(thumb), t, { vol: 1.15 });
      s += c.shape(f(palm), t, { vol: 1.1 });
      let q = ''; for (const y of [56.4, 63]) { const d = f(`M8 ${y}C18 ${y + 2} 30 ${y + 2} 40 ${y}`); q += c.blur(d, '#000000', 2.2, 0.5) + c.line(d, o.seam, 0.45, 0.7) + `<g transform="translate(0 2.6)">${c.blur(d, '#ffffff', 1.6, 0.13)}</g>`; }
      s += c.clip(f(palm), q);
      s += c.shape(f(cuff), t, { vol: 0.9 }) + c.clip(f(cuff), c.flat(f(strap), T.c.base) + c.blur(f('M8 77.6L40.4 77.6'), '#000000', 1.6, 0.35) + c.flat(f('M29.6 71.8L34.4 71.8L34.4 78L29.6 78Z'), '#10182a') + c.flat(f('M30.8 73.4L33.2 73.4L33.2 76.4L30.8 76.4Z'), '#aeb5bf'));
      s += c.line(f('M7.2 88.8L41.2 88.8'), o.seam, 0.42, 0.7); }
    return s;
  },
  // 발
  socks: (c) => sock(c, { t: 'p', patch: 'm', L: 10, cuffH: 6, k: 1.5, rot: -14, at: [6, 39], off: [11, -9.5], rot2: -7 }),
  longsocks: (c) => sock(c, { t: 'm', patch: 'd', L: 40, cuffH: 8, k: 1.22, rot: -9, at: [10, 17], off: [13.5, -5], rot2: -5, stripe: true }),
  // 소품
  armsleeves(c) {
    const t = 'c', o = T[t];
    const sl = 'M23.4 10.2L38.8 11.4C37.2 40 32 68 27.8 90.2L18 89C19.2 62 21.2 36 23.4 10.2Z', top = 'M23.4 10.2L38.8 11.4C38.6 13.8 38.4 15.6 38.2 17.4L22.9 16.1C23.1 14 23.2 12.2 23.4 10.2Z';
    let s = '';
    for (const f of c.sides) { s += c.shape(f(sl), t) + c.clip(f(sl), c.flat(f(top), o.lo, 0.75));
      s += c.line(f('M22.9 16.2L38.2 17.5'), o.seam, 0.42, 0.8) + c.line(f('M18.3 86.4L28.3 87.6'), o.seam, 0.42, 0.8) + c.line(f('M34.6 18C33 44 28.6 68 24.6 87'), o.seam, 0.4, 0.5); }
    return s;
  },
  light(c) {
    const o = T.d;
    const strap = 'M12 46A38 13.5 0 0 1 88 46L88 53A38 13.5 0 0 1 12 53Z', hole = 'M20.6 49.5A38 13.5 0 0 1 79.4 49.5A38 13.5 0 0 1 20.6 49.5Z';
    const back = 'M12 46A38 13.5 0 0 1 88 46A38 13.5 0 0 1 79.4 49.5A38 13.5 0 0 0 20.6 49.5A38 13.5 0 0 1 12 46Z';
    const lamp = 'M36.6 50C36.6 47 38.4 45.2 41.4 45.2L58.6 45.2C61.6 45.2 63.4 47 63.4 50L63.4 67C63.4 70 61.6 71.8 58.6 71.8L41.4 71.8C38.4 71.8 36.6 70 36.6 67Z';
    const lgid = `${c.u}lens`;
    let s = c.shape(strap + hole, 'c', { rule: 'evenodd', vol: 0.8 });
    s += c.flat(back, T.c.in) + c.clip(back, c.blur('M12 46A38 13.5 0 0 1 88 46', '#3d0d02', 4, 0.45));
    s += c.line('M12 46A38 13.5 0 0 0 88 46', T.c.edge, 0.45, 0.9);
    s += c.flat('M44 42.6L56 42.6C57 42.6 57.6 43.2 57.6 44.2L57.6 46L42.4 46L42.4 44.2C42.4 43.2 43 42.6 44 42.6Z', '#2a313b');
    s += c.shape(lamp, 'd');
    s += `<defs><radialGradient id="${lgid}" cx="0.42" cy="0.38" r="0.7"><stop offset="0" stop-color="#ffffff"></stop><stop offset="0.55" stop-color="#eef1f5"></stop><stop offset="1" stop-color="#b9c0ca"></stop></radialGradient></defs>`;
    s += c.dot(50, 58.5, 9.6, '#1c2128') + c.dot(50, 58.5, 8.6, '#8a919d') + c.dot(50, 58.5, 7.3, `url(#${lgid})`) + c.dot(50, 58.5, 2.6, '#ffffff', 0.9);
    s += c.line('M44.4 55.4A6.4 6.4 0 0 1 49 52.2', '#ffffff', 0.9, 0.9);
    c.bb.splice(0, 4, 12, 32.5, 88, 72);
    return s;
  },
  bottle(c) {
    const t = 'p', o = T[t];
    const body = 'M36.6 34C36.6 29.6 39 26.4 43.4 25.6L56.6 25.6C61 26.4 63.4 29.6 63.4 34L64.4 83C64.4 88.4 61.4 91.4 56.4 91.4L43.6 91.4C38.6 91.4 35.6 88.4 35.6 83Z';
    const neck = 'M42.4 18.6L57.6 18.6C58.6 18.6 59.2 19.2 59.2 20.2L59.2 26.4L40.8 26.4L40.8 20.2C40.8 19.2 41.4 18.6 42.4 18.6Z';
    const noz = 'M45.4 14C45.4 12.6 46.2 11.8 47.6 11.8L52.4 11.8C53.8 11.8 54.6 12.6 54.6 14L55 19L45 19Z', tip = 'M47.4 8.2L52.6 8.2C53.3 8.2 53.7 8.6 53.7 9.3L53.7 12.2L46.3 12.2L46.3 9.3C46.3 8.6 46.7 8.2 47.4 8.2Z';
    let s = c.shape(tip, 'd', { vol: 0.7 }) + c.shape(noz, 'c', { vol: 0.9 }) + c.shape(body, t);
    s += c.clip(body, c.flat('M30 44C40 46.4 60 46.4 70 44L70 96L30 96Z', '#8f97a3', 0.3) + c.line('M36 44.2C44 46.4 56 46.4 64 44.2', '#ffffff', 0.6, 0.8) + c.blurFill('M40 30L45.4 30L44.6 88L39.4 88Z', '#ffffff', 0.85) + c.blurFill('M58 32L60.6 32L61.4 86L58.6 86Z', '#ffffff', 0.5));
    s += c.line('M36.3 58C45 59.6 55 59.6 63.8 58', o.seam, 0.42, 0.55) + c.line('M36.1 66C45 67.6 55 67.6 64 66', o.seam, 0.42, 0.55) + c.line('M35.9 74C45 75.6 55 75.6 64.2 74', o.seam, 0.42, 0.55);
    s += c.shape(neck, 'd', { vol: 0.8 });
    for (let x = 43; x < 58; x += 2.4) s += c.line(`M${R(x)} 19.6L${R(x)} 25.6`, T.d.seam, 0.4, 0.5);
    return s;
  },
};
/**
 * 양말 한 켤레를 옆으로 눕혀 겹쳐 놓은 모습. 한 짝 = 목(골지) + 뒤꿈치와 발끝 덧댄 천.
 * L 목 길이 · cuffH 골지 높이 · k 크기 · rot 기울기(도) · at 앞 짝의 목 왼쪽 위 자리 · off 뒤 짝이 비낀 만큼 · stripe 줄무늬 한 줄
 */
function sock(c, { t, patch, L, cuffH, k, rot, at, off, rot2 = 0, stripe = false }) {
  const o = T[t], P = T[patch];
  const body = `M0 0L17 0C17.4 ${R(L * 0.3)} 16.5 ${R(L * 0.65)} 17 ${L - 3}C17.2 ${L - 0.5} 18.6 ${R(L + 0.4)} 21.4 ${R(L + 1.6)}L36.5 ${R(L + 10.3)}C41.5 ${R(L + 13.2)} 44 ${L + 18} 42 ${R(L + 22.6)}C40.4 ${R(L + 26.4)} 35.5 ${L + 29} 31 ${R(L + 26.9)}L9 ${R(L + 14.2)}C4 ${R(L + 11.5)} -1.5 ${R(L + 10.5)} -1.6 ${L + 4}C-1.6 ${L + 1} 0 ${L - 1} 0 ${L - 4}C0.5 ${R(L * 0.6)} -0.4 ${R(L * 0.3)} 0 0Z`;
  const heelLn = `M-0.4 ${R(L - 1.5)}C5.5 ${R(L + 1.5)} 10.6 ${R(L + 7.5)} 12.8 ${L + 17}`, heel = heelLn + `L-6 ${L + 19}L-6 ${R(L - 1.5)}Z`;
  const toeLn = `M34 ${R(L + 7)}C31.4 ${L + 13} 29.6 ${L + 19} 27.6 ${R(L + 26.4)}`, toe = toeLn + `L36 ${L + 34}L52 ${L + 20}L40 ${L + 4}Z`;
  const tf = (a, tx, ty) => { const cs = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180); return (d) => mapD(d, ([x, y]) => [tx + k * (x * cs - y * sn), ty + k * (x * sn + y * cs)]); };
  const one = (f) => { const B = f(body); let rb = ''; for (let x = 2; x < 16; x += 2.15) rb += c.line(f(`M${R(x)} 0.5L${R(x)} ${cuffH}`), o.seam, 0.42, 0.6);
    let s = c.shape(B, t, { vol: 0 });
    s += c.clip(B, c.flat(f(heel), P.base) + c.flat(f(toe), P.base) + c.line(f(heelLn), P.lo, 0.45, 0.9) + c.line(f(toeLn), P.lo, 0.45, 0.9) + rb + c.line(f(`M-2 ${cuffH}L19 ${cuffH}`), o.seam, 0.45, 0.85)
      + c.blur(f(`M18 ${L - 4}C19 ${L} 21 ${L + 2} 24 ${L + 3.4}`), o.sh, 2.4, 0.22)
      + `<g filter="url(#${c.u}b)"><path d="${B}" fill="none" stroke="${o.sh}" stroke-opacity="${o.so}" stroke-width="5.5" transform="translate(-1 -1.5)"></path><path d="${B}" fill="none" stroke="#ffffff" stroke-opacity="${R(o.ho * 0.6)}" stroke-width="3.4" transform="translate(1.3 1.8)"></path></g>`
      + (stripe ? c.flat(f(`M-3 ${cuffH + 3.4}L20 ${cuffH + 3.4}L20 ${cuffH + 7.4}L-3 ${cuffH + 7.4}Z`), T.c.base) : c.flat(f('M-3 -1L20 -1L20 2.3L-3 2.3Z'), T.c.base)));
    return c.take() + s; };
  const fb = tf(rot + rot2, at[0] + off[0], at[1] + off[1]), ff = tf(rot, at[0], at[1]);
  let s = one(fb);
  s += c.clip(fb(body), `<g transform="translate(-1.6 1.2)">${c.blurFill(ff(body), '#0b1220', 0.32)}</g>`); // 앞 짝이 뒤 짝에 드리운 그늘
  return s + one(ff);
}

// ── 이름 · 구역 ──
export const WEAR_NAME = {
  cap: '캡', beanie: '비니', band: '헤어밴드', sunglasses: '선글라스', gaiter: '넥게이터',
  singlet: '민소매', tee: '반팔', longsleeve: '긴팔', windbreaker: '바람막이', vest: '조끼', jacket: '패딩', raincoat: '우비',
  shorts: '반바지', halftights: '반타이츠', tights: '타이츠', pants: '긴바지',
  gloves: '장갑', mittens: '방한장갑', socks: '양말', longsocks: '긴 양말',
  armsleeves: '팔토시', light: '라이트', bottle: '물병',
};
/** 좁은 칸(옷걸이 줄)에서 쓰는 짧은 이름. 없으면 WEAR_NAME 그대로. 장갑 둘은 어디서나 같은 이름(얇은 것 「장갑」, 두꺼운 것 「방한장갑」) */
export const WEAR_SHORT = { gloves: '장갑', mittens: '방한장갑' };
const shortName = (n) => WEAR_SHORT[n] || WEAR_NAME[n];
export const WEAR_LIST = Object.keys(WEAR_NAME);
const CAT = {
  cap: 'head', beanie: 'head', band: 'head', sunglasses: 'eye', gaiter: 'neck',
  singlet: 'in', tee: 'in', longsleeve: 'in', windbreaker: 'out', vest: 'out', jacket: 'out', raincoat: 'out',
  shorts: 'low', halftights: 'low', tights: 'low', pants: 'low',
  gloves: 'hand', mittens: 'hand', socks: 'foot', longsocks: 'foot', armsleeves: 'arm', light: 'gear', bottle: 'gear',
};
const need = (name) => { if (!DRAW[name]) throw new Error('wear: 없는 옷 이름 ' + name + ' (있는 이름: ' + WEAR_LIST.join(' ') + ')'); };
function render(name, s, { vb = [0, 0, 100, 100], flip = false, side = '', dark = false } = {}) { need(name); const c = ctx(name, { flip, side, px: s / 100, dark }); const body = DRAW[name](c); return c.done(body, vb, s); }
const BOXES = {};
/** 그림이 실제로 차지하는 칸 [x0, y0, x1, y1] (100 기준) */
function box(name) { need(name); if (!BOXES[name]) { const c = ctx(name); DRAW[name](c); BOXES[name] = c.bb.map((v, i) => (i < 2 ? Math.floor(v) : Math.ceil(v))); } return BOXES[name]; }

/** 옷 하나의 SVG. 가로세로 s 상자, 배경 투명 */
export function wear(name, { s = 96, dark = false } = {}) { return render(name, s, { dark }); }

// ── 배치 ──
const LBL = 'font-size: 13px; line-height: 18px; font-weight: 500; color: #667080; white-space: nowrap';
const lblW = (name) => [...shortName(name)].reduce((a, ch) => a + (ch === ' ' ? 4 : 13), 0);
const abs = (x, y, z, inner) => `<div style="position: absolute; left: ${R(x)}px; top: ${R(y)}px; z-index: ${z}">${inner}</div>`;
// 몸 배치에서 쓰는 자리(100 기준): 목 높이 · 소매 끝 가운데 · 팔 시작점
const TOPS = {
  singlet: { neck: 17, hand: [14, 80], arm: [22, 30] }, tee: { neck: 17, hand: [8, 80], arm: [10.4, 41] }, longsleeve: { neck: 17, cuff: [8.2, 84] },
  windbreaker: { neck: 17, cuff: [8.4, 83.6] }, vest: { neck: 17, hand: [14, 80], arm: [22, 30] }, jacket: { neck: 17, cuff: [8.6, 87] }, raincoat: { neck: 17, cuff: [8.8, 80] },
};

// 뒤집어 놓은 장갑(손가락이 아래): 손목 가운데 x · 손목 끝 · 손가락 끝 · 왼쪽 끝
const HANDS = { gloves: { x: 25.2, top: 12, bot: 79, l: 12 }, mittens: { x: 24.1, top: 7.6, bot: 73, l: 6 } };
function bodyLayout(items, w, label, g = 1) {
  const f = (w / 328) * g /* g: 높이 260 을 넘을 때 줄이는 비율 */, cx = w / 2; const of = (cat) => items.filter((n) => CAT[n] === cat);
  const el = [], lab = []; // lab: {name, side, x, y}
  const put = (name, ux, uy, k, px, py, z, o = {}) => { // 옷의 (ux, uy) 점을 화면 (px, py) 에. k = 1 단위당 px
    const vb = o.vb || [0, 0, 100, 100]; el.push(abs(px - (ux - vb[0]) * k, py - (uy - vb[1]) * k, z, render(name, 100 * k, o)));
    const b = o.bb || box(name); return { l: px + (b[0] - ux) * k, t: py + (b[1] - uy) * k, r: px + (b[2] - ux) * k, b: py + (b[3] - uy) * k };
  };
  let y = 0;
  // 머리
  const head = of('head')[0], eye = of('eye')[0] || (items.includes('light') ? 'light' : undefined);
  if (head) { const b = box(head), k = 0.62 * f; const r = put(head, 50, b[1], k, cx, y, 5); lab.push({ name: head, side: 'R', x: r.r, y: (r.t + r.b) / 2 }); y = r.b + 2 * f; }
  if (eye) { const b = box(eye), k = 0.42 * f; const r = put(eye, 50, b[1], k, cx, y + (head ? 0 : 2 * f), 5); lab.push({ name: eye, side: 'L', x: r.l, y: (r.t + r.b) / 2 }); y = r.b + 2 * f; }
  // 목
  const neck = of('neck')[0]; let neckBox = null;
  if (neck) { const b = box(neck), k = 0.48 * f; neckBox = put(neck, 50, b[1], k, cx, y, 6); lab.push({ name: neck, side: 'R', x: neckBox.r, y: (neckBox.t + neckBox.b) / 2 - 7 * f }); y = neckBox.b - 15 * f; }
  else if (head || eye) y += 3 * f;
  // 윗옷(안쪽 → 바깥). 두 겹이면 20%쯤 비껴 겹침
  const tops = [...of('in'), ...of('out')]; const kT = 1.12 * f; let topB = y, yNeck = y; const placed = [];
  if (tops.length) {
    const minTop = Math.min(...tops.map((n) => box(n)[1])); yNeck = y + (17 - minTop) * kT; const shift = 24 * f, n = tops.length;
    tops.forEach((name, i) => { const x = cx + (i - (n - 1) / 2) * shift, yy = yNeck - (n - 1 - i) * 3 * f; const r = put(name, 50, 17, kT, x, yy, 3 + i); placed.push({ name, x, y: yy });
      lab.push(n > 1 && i < n - 1 ? { name, side: 'L', x: r.l, y: r.t + (r.b - r.t) * 0.3 } : { name, side: 'R', x: r.r, y: r.t + (r.b - r.t) * 0.3 });
      topB = Math.max(topB, r.b); });
  }
  // 소매 끝 · 팔 자리: 그 자리가 있는 가장 바깥 옷에서 찾음(조끼 밑 긴팔이면 긴팔 소매 끝)
  const anch = (...keys) => { for (const key of keys) for (let i = placed.length - 1; i >= 0; i--) { const p = TOPS[placed[i].name][key]; if (p) return { p, x: placed[i].x, y: placed[i].y }; } return null; };
  const pt = (a, sgn) => [a.x + sgn * (50 - a.p[0]) * kT, a.y + (a.p[1] - 17) * kT];
  // 팔 토시: 소매 아래로 이어짐
  const arm = of('arm')[0];
  if (arm) { const k = 0.8 * f, a = anch('arm'); let rr = null;
    for (const sgn of [-1, 1]) { const q = a ? pt(a, sgn) : [cx + sgn * 48 * f, y + 30 * f];
      const r = put(arm, sgn === -1 ? 31 : 69, 14, k, q[0], q[1], 2, { side: sgn === -1 ? 'l' : 'r', vb: sgn === -1 ? [0, 0, 50, 100] : [50, 0, 50, 100], bb: sgn === -1 ? [18, 10, 39, 91] : [61, 10, 82, 91] }); if (sgn === -1) rr = r; }
    lab.push({ name: arm, side: 'L', x: rr.l, y: rr.t + (rr.b - rr.t) * 0.62 }); }
  // 장갑: 소매 끝 아래(손가락이 아래로)
  const hand = of('hand')[0]; let gloveR = null;
  if (hand) { const k = 0.62 * f, a = anch('cuff', 'hand'), hp = HANDS[hand]; let rl = null;
    for (const sgn of [-1, 1]) { const q = a ? pt(a, sgn) : [cx + sgn * 47 * f, y + 70 * f];
      const r = put(hand, sgn === -1 ? hp.x : 100 - hp.x, hp.top, k, q[0] + sgn * 1.5 * f, q[1] + 2 * f, 6, { flip: true, side: sgn === -1 ? 'l' : 'r', vb: sgn === -1 ? [0, 0, 50, 100] : [50, 0, 50, 100], bb: sgn === -1 ? [hp.l, hp.top, 50, hp.bot] : [50, hp.top, 100 - hp.l, hp.bot] }); if (sgn === -1) rl = r; else gloveR = r; }
    lab.push({ name: hand, side: 'L', x: rl.l, y: rl.t + (rl.b - rl.t) * 0.6 }); }
  // 아랫옷
  const low = of('low')[0], foot = of('foot')[0]; const long = low === 'tights' || low === 'pants'; let lowB = topB, lowBox = null;
  if (low) { const b = box(low), k = (low === 'pants' ? 1.1 : long ? 1.22 : 1.06) * f; lowBox = put(low, 50, b[1], k, cx, tops.length ? topB - 10 * f : y, 2); lowB = lowBox.b;
    let lx = lowBox.r; const ly = lowBox.t + (lowBox.b - lowBox.t) * (long ? 0.5 : 0.6); if (gloveR && ly > gloveR.t - 9 && ly < gloveR.b + 9) lx = Math.max(lx, gloveR.r);
    lab.push({ name: low, side: 'R', x: lx, y: ly }); }
  // 발
  let H = Math.max(lowB, topB);
  if (foot) { const b = box(foot), k = 0.6 * f; const sh = (b[3] - b[1]) * k, legEnd = yNeck + 184 * f - sh; const fy = long ? lowB + 13 * f - sh : Math.max(lowB + 6 * f, legEnd); // 긴 바지면 발만 밑단 아래로 나옴
    const r = put(foot, 50, b[1], k, cx, fy, long ? 1 : 3); if (long) r.t = Math.max(r.t, lowB - 4 * f); lab.push({ name: foot, side: 'L', x: r.l, y: (r.t + r.b) / 2 }); H = Math.max(H, r.b); }
  // 소품: 왼쪽 손 자리부터 아래로
  let gy = (lowBox ? lowBox.t : topB) + (hand ? 50 : 6) * f;
  for (const name of of('gear').filter((n) => n !== eye)) { const b = box(name), k = (name === 'bottle' ? 0.46 : 0.42) * f;
    const r = put(name, 50, b[1], k, cx - 64 * f, gy, 4); lab.push({ name, side: 'L', x: r.l, y: (r.t + r.b) / 2 }); gy = r.b + 8 * f; H = Math.max(H, r.b); }
  H = Math.ceil(H + 5 * f);
  if (g === 1 && H > 260 * f) return bodyLayout(items, w, label, (258 * f) / H);
  // 이름: 옷 옆에, 서로 겹치지 않게
  let ls = '';
  if (label) for (const side of ['L', 'R']) { const list = lab.filter((a) => a.side === side).sort((a, b) => a.y - b.y); let last = -99;
    for (const a of list) { let ty = Math.max(a.y - 9, last + 19); ty = Math.min(ty, H - 18); last = ty;
      ls += side === 'R' ? `<div style="position: absolute; left: ${R(Math.min(a.x + 8 * f, w - lblW(a.name)))}px; top: ${R(ty)}px; z-index: 9; ${LBL}">${shortName(a.name)}</div>`
        : `<div style="position: absolute; right: ${R(Math.min(w - a.x + 8 * f, w - lblW(a.name)))}px; top: ${R(ty)}px; z-index: 9; text-align: right; ${LBL}">${shortName(a.name)}</div>`; } }
  return `<div style="position: relative; width: ${w}px; height: ${H}px; flex: none">${el.join('')}${ls}</div>`;
}

/**
 * 옷걸이 한 줄. 옷끼리 8px 넘게 띄우고, 이름끼리도 겹치지 않게 자리를 잡음(이름이 긴 옷 때문에 옆 옷이 줄지 않게 가운데 사이 거리로 계산).
 * big > 1 이면 자리가 남을 때 그 배까지 키움(높이도 따라 커짐)
 */
function railLayout(items, w, label, big = 1, dark = false) {
  const f = w / 328, barY = 7 * f;
  const order = ['in', 'out', 'low', 'head', 'eye', 'neck', 'hand', 'arm', 'foot', 'gear']; const main = (n) => ['in', 'out', 'low'].includes(CAT[n]);
  const list = order.flatMap((cat) => items.filter((n) => CAT[n] === cat));
  const k0 = (n) => (CAT[n] === 'low' ? (n === 'shorts' || n === 'halftights' ? 0.74 : 0.8) : main(n) ? 0.76 : CAT[n] === 'hand' ? 0.52 : CAT[n] === 'foot' ? 0.48 : n === 'cap' ? 0.5 : n === 'armsleeves' ? 0.44 : 0.46) * f;
  const pad = 4 * f, avail = w - pad * 2, LG = 7, Gmin = Math.max(8, 7 * f), Gmax = 16 * f;
  let q = Math.max(1, big), slots, G, total, wrap = false; // wrap: 자리가 모자라면 두 낱말 이름을 두 줄로
  const words = (n) => (lblW(n) > 56 ? shortName(n).split(' ') : [shortName(n)]), wordW = (n) => Math.max(...words(n).map((wd) => [...wd].length * 13));
  const kOf = (n) => k0(n) * (main(n) ? q : Math.max(1, 1 + (q - 1) * 0.7));
  const end = (a) => Math.max(a.gw, a.lw) / 2, dist = (a, b, g) => Math.max((a.gw + b.gw) / 2 + g, (a.lw + b.lw) / 2 + LG);
  const span = (g) => { let t = end(slots[0]) + end(slots[slots.length - 1]); for (let i = 0; i + 1 < slots.length; i++) t += dist(slots[i], slots[i + 1], g); return t; };
  for (;;) { slots = list.map((n) => { const b = box(n); return { n, gw: (b[2] - b[0]) * kOf(n), lw: !label ? 0 : wrap ? wordW(n) : lblW(n) }; });
    if (span(Gmin) <= avail) break;
    if (!wrap && label && q < 0.9 && list.some((n) => words(n).length > 1)) { wrap = true; q = Math.max(1, big); continue; }
    if (q <= 0.5) break; q -= 0.02; }
  G = Gmin; while (G + 0.5 <= Gmax && span(G + 0.5) <= avail) G += 0.5; total = span(G);
  const two = wrap && list.some((n) => words(n).length > 1), H = Math.round((q > 1 ? 46 + 72 * q : 118) * f) + (two ? 18 : 0), yL = H - (two ? 36 : 18);
  let x = (w - total) / 2 + end(slots[0]), el = '', hooks = '', ls = '';
  const ink = '#9aa1ad'; const hook = (mx, to, sw) => `<path d="M${R(mx - 3.4 * f)} ${R(barY)}A${R(3.4 * f)} ${R(3.4 * f)} 0 1 1 ${R(mx)} ${R(barY + 3.4 * f)}L${R(mx)} ${R(to)}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round"></path>`;
  slots.forEach((s, i) => { const n = s.n, b = box(n), k = kOf(n), mx = x, m = main(n);
    const top = m ? barY + (CAT[n] === 'low' ? 13 : 9) * f : barY + 34 * f; const bh = (b[3] - b[1]) * k; const ty = m ? top : Math.max(barY + 14 * f, Math.min(top, yL - 6 * f - bh));
    el += abs(mx - (b[0] + b[2]) / 2 * k, ty - b[1] * k, m ? 2 : 3, render(n, 100 * k, { dark }));
    if (CAT[n] === 'low') { const hw = ((b[2] - b[0]) * k) / 2 - 2 * f; hooks += hook(mx, barY + 8 * f, 1.5) + `<path d="M${R(mx - hw)} ${R(barY + 8 * f)}H${R(mx + hw)}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"></path><rect x="${R(mx - hw + 3 * f)}" y="${R(barY + 6 * f)}" width="${R(4 * f)}" height="${R(9 * f)}" rx="1.2" fill="#667080"></rect><rect x="${R(mx + hw - 7 * f)}" y="${R(barY + 6 * f)}" width="${R(4 * f)}" height="${R(9 * f)}" rx="1.2" fill="#667080"></rect>`; }
    else if (m) hooks += hook(mx, top + 4 * f, 1.5);
    else { const cx = mx + (CLIPX[n] || 0) * k, cy = ty + (CLIPY[n] || 0) * k; hooks += hook(cx, cy + 2 * f, 1.1) + `<rect x="${R(cx - 2.2 * f)}" y="${R(cy - 2 * f)}" width="${R(4.4 * f)}" height="${R(6 * f)}" rx="1.2" fill="#667080"></rect>`; }
    if (label) (wrap ? words(n) : [shortName(n)]).forEach((wd, j) => { const ww = wrap ? [...wd].length * 13 : lblW(n); ls += `<div style="position: absolute; left: ${R(mx - ww / 2)}px; top: ${yL + j * 18}px; z-index: 9; ${LBL}">${wd}</div>`; });
    if (i + 1 < slots.length) x += dist(s, slots[i + 1], G); });
  const bar = `<svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" style="position: absolute; left: 0; top: 0; display: block; z-index: 1" aria-hidden="true"><path d="M${R(3 * f)} ${R(barY)}H${R(w - 3 * f)}" stroke="#b6bcc6" stroke-width="${R(3 * f)}" stroke-linecap="round"></path>${hooks}</svg>`;
  return `<div style="position: relative; width: ${w}px; height: ${H}px; flex: none">${bar}${el}${ls}</div>`;
}
// 집게가 무는 자리(그림 가운데에서 옆으로 몇 칸): 캡은 머리 꼭대기, 양말은 목
const CLIPX = { cap: -14, socks: -22, longsocks: -19 };
// 집게가 그림 위 끝보다 내려와 무는 옷(선글라스는 다리 사이 눈썹 테)
const CLIPY = { sunglasses: 13.4 };

/** 진열 격자. 빈 칸이 생기지 않게 줄마다 칸 폭을 맞춤(넷이면 2x2, 다섯이면 셋과 둘) */
function gridLayout(items, w, label, dark = false) {
  const f = w / 328, gap = 8 * f, n = items.length, th = (w - gap * 2) / 3, s = (label ? 62 : 78) * f;
  const per = n === 4 ? [2, 2] : n % 3 === 1 && n > 3 ? [...Array((n - 4) / 3).fill(3), 2, 2] : [...Array(Math.floor(n / 3)).fill(3), ...(n % 3 ? [n % 3] : [])];
  let i = 0; const tiles = per.map((r) => { const tw = (w - gap * (r - 1)) / r; return items.slice(i, (i += r)).map((nm) => `<div style="width: ${R(tw)}px; height: ${R(th)}px; border-radius: 16px; background: #f5f0ea; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${R(4 * f)}px; flex: none">${render(nm, s, { dark })}${label ? `<div style="${LBL}">${WEAR_NAME[nm]}</div>` : ''}</div>`).join(''); }).join('');
  return `<div style="width: ${w}px; display: flex; flex-wrap: wrap; gap: ${R(gap)}px; flex: none">${tiles}</div>`;
}

/**
 * 옷 여러 개를 배치한 HTML.
 * dark: true 는 어두운 바탕용(남색 옷이 밝아지고 밝은 테). 기본은 꺼짐.
 * layout 'body' 몸 순서 세로(높이 260 이하. 12/21 밤부터 판에는 쓰지 않음) · 'rail' 옷걸이 한 줄(높이 120 이하, big: 1.2 처럼 주면 자리가 남을 때 그만큼 키움) · 'grid' 진열 격자(3열)
 */
export function outfit(items, { layout = 'body', w = 328, label = true, big = 1, dark = false } = {}) {
  items.forEach(need);
  if (layout === 'rail') return railLayout(items, w, label, big, dark);
  if (layout === 'grid') return gridLayout(items, w, label, dark);
  if (layout === 'body') return bodyLayout(items, w, label);
  throw new Error('outfit: 없는 배치 ' + layout + ' (body · rail · grid)');
}
