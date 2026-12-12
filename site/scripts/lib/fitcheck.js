// 글자 맞춤 검사기(fitcheck) — 브라우저 안에서 실행: window.__fitcheck(root?, opts?) → 문제 목록.
// 저장소 한 곳에만 둔다(12/10 0-C): e2e-fitcheck.mjs 가 모든 쪽에, e2e-page-admin·auth 가 새 화면에 같은 파일을 쓴다.
// 예전에는 외장 하드 robom-site-work/tools/fitcheck.js 를 찾다가 CI 에서 없으면 건너뛰었다.
// 잡는 것: clip(잘림·줄임표) · wrap(짧은 말 두 줄) · spill(글자가 상자 밖) · overlap(글자끼리 겹침) · img(깨진 그림)
//          small(12px 미만, svg 글자 포함) · cover(다른 요소가 글자를 덮음, 줄 가운데 elementFromPoint)
//          lines(세 줄 이상인데 한 줄 적게 들어감) · orphan(40자 이하·3낱말 이상 글에서 한 낱말만 마지막 줄)
// cover 는 fixed·sticky 띠를 빼고, [data-fitcheck-skip] 안(네이버 지도처럼 남의 위젯)은 보지 않는다.
// ⑱-15 ㄴ(배치 규칙) — window.__fitcheck(root, { layout: true }) 일 때만 더 본다(e2e-fitcheck 는 늘 켬, 화면 시험은 골라 켬):
//   center  칩·버튼·탭·알약·도장·표 칸(td/th) 안 글자 덩어리(아이콘+글)의 가운데가 칸(테두리 안쪽) 가운데와 1px 넘게 어긋남.
//           가로 왼쪽 맞춤이 뜻인 칸만 그 칸에 data-fit-left 를 단다(세로는 그래도 봄). 쓰는 곳 수는 기준선 파일 leftMax 가 상한.
//   bump    글자 덩어리가 버튼·작은 그림과 겹침, 버튼끼리 겹침, 하단바·떠 있는 단추(position: fixed)에 가려 끝까지 내려도 안 보임.
(function () {
  function vis(el) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function path(el) {
    const p = [];
    for (let e = el; e && e.nodeType === 1 && p.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { s += '#' + e.id; p.unshift(s); break; }
      if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.');
      p.unshift(s);
    }
    return p.join('>');
  }
  function ownText(el) {
    let t = '';
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.textContent;
    return t.replace(/\s+/g, ' ').trim();
  }
  function lines(el) {
    const rg = document.createRange(); rg.selectNodeContents(el);
    const tops = [];
    for (const r of rg.getClientRects()) {
      if (r.width < 1) continue;
      if (!tops.some(t => Math.abs(t - r.top) < r.height * 0.5)) tops.push(r.top);
    }
    return tops.length;
  }
  function boxOf(el) { // 배경·테두리가 있는 가장 가까운 조상 = 눈에 보이는 상자
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const bg = cs.backgroundColor, hasBg = bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg);
      const hasBd = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
      if (hasBg || hasBd || cs.backgroundImage !== 'none') return e;
    }
    return null;
  }
  window.__fitcheck = function (root, opts) {
    // 쪽이 넘어가는 순간(예: 로그인 연결 중 → 약관)에는 body 가 잠깐 없다 → 문서 전체를 본다(검사를 건너뛰지 않음).
    root = root || document.body || document.documentElement; opts = opts || {};
    const SHORT = opts.short || 14, out = [];
    const all = [...root.querySelectorAll('*')].filter(el => !['SCRIPT', 'STYLE', 'svg', 'path', 'TEMPLATE'].includes(el.tagName) && !el.closest('svg') && !el.closest('[data-fitcheck-skip]') && vis(el)); // data-fitcheck-skip: 네이버 지도처럼 남의 위젯 속(우리가 못 고침)
    const texts = [];
    for (const el of all) {
      const cs = getComputedStyle(el);
      // clip: 잘림
      const clipX = el.scrollWidth > el.clientWidth + 1 && (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis');
      const clipY = el.scrollHeight > el.clientHeight + 2 && cs.overflowY === 'hidden' && el.clientHeight > 0;
      const srOnly = el.clientWidth <= 2 && el.clientHeight <= 2; // 화면 읽기 전용(sr-only) 글자: 일부러 숨긴 것
      if ((clipX || clipY) && !srOnly && el.textContent.trim() && !/auto|scroll/.test(cs.overflowX + cs.overflowY))
        out.push({ kind: 'clip', at: path(el), text: el.textContent.trim().slice(0, 40), w: el.clientWidth, need: el.scrollWidth });
      if (el.tagName === 'IMG' && el.complete && el.naturalWidth === 0) out.push({ kind: 'img', at: path(el), text: el.getAttribute('src') || '' });
      const t = ownText(el);
      if (!t) continue;
      const r = el.getBoundingClientRect();
      // small: 12px보다 작은 글자 (MASTER_PLAN §3-2 글자 최소 12px)
      { // 화면에 그려진 크기 = 글자 크기 × transform 배율
        let xf = false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if ((c.transform && c.transform !== 'none') || (c.zoom && c.zoom !== '1' && c.zoom !== 'normal')) { xf = true; break; } }
        const sc = xf && el.offsetWidth > 8 && Math.abs(r.width - el.offsetWidth) > 1.5 ? r.width / el.offsetWidth : 1, fpx = parseFloat(cs.fontSize) * (sc > 0.2 && sc < 5 ? sc : 1);
        if (fpx < 11.95 && !srOnly) out.push({ kind: 'small', at: path(el), text: t.slice(0, 30) + ' (' + fpx.toFixed(1) + 'px)' });
      }
      // 줄마다 실제 글자 자리(여러 줄에 걸친 inline 글자의 큰 네모 대신)
      const lr = [];
      for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width >= 1) {
        // 글자 네모(content area)가 줄 높이보다 크면 줄 높이만큼만 본다: 줄 간격이 촘촘한 두 줄 제목이 '겹침'으로 잡히지 않게
        const lh = parseFloat(cs.lineHeight), ins = lh > 0 && q.height > lh ? (q.height - lh) / 2 : 0;
        lr.push({ left: q.left, right: q.right, top: q.top + ins, bottom: q.bottom - ins });
      } }
      texts.push({ el, r, t, lr: lr.length ? lr : [r] });
      // wrap: 짧은 말이 두 줄
      const n = lines(el);
      if (n > 1 && t.length <= SHORT && el.children.length === 0) out.push({ kind: 'wrap', at: path(el), text: t, lines: n, w: Math.round(r.width) });
      // spill: 글자가 상자 밖
      const b = boxOf(el);
      if (b) {
        const br = b.getBoundingClientRect();
        if (r.right > br.right + 1 || r.left < br.left - 1 || r.bottom > br.bottom + 1) {
          const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect();
          if (tr.right > br.right + 1 || tr.left < br.left - 1 || tr.bottom > br.bottom + 1)
            out.push({ kind: 'spill', at: path(el), text: t.slice(0, 40), box: path(b) });
        }
      }
    }
    // svg 안 글자도 12px 이상 (화면에 그려진 크기 기준: viewBox 배율 반영)
    for (const tx of root.querySelectorAll('svg text')) {
      const tt = tx.textContent.trim(); if (!tt) continue;
      const cs = getComputedStyle(tx); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const bb = tx.getBoundingClientRect(); if (!bb.width) continue;
      const m = tx.getScreenCTM(); const sc = m ? Math.hypot(m.a, m.b) : 1;
      const px = parseFloat(cs.fontSize) * sc;
      if (px < 11.95) out.push({ kind: 'small', at: path(tx), text: tt.slice(0, 30) + ' (svg ' + px.toFixed(1) + 'px)' });
    }
    // overlap: 서로 다른 글자 덩어리가 겹침 (조상·자손 관계 제외)
    texts.sort((a, b) => a.r.top - b.r.top);
    for (let i = 0; i < texts.length; i++) {
      const A = texts[i];
      for (let j = i + 1; j < texts.length; j++) {
        const B = texts[j];
        if (B.r.top >= A.r.bottom) break;
        if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
        let hit = false;
        for (const ra of A.lr) { for (const rb of B.lr) {
          const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
          const iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (ix > 3 && iy > 3) { hit = true; break; }
        } if (hit) break; }
        if (hit) {
          const pa = getComputedStyle(A.el).position, pb = getComputedStyle(B.el).position;
          out.push({ kind: 'overlap', at: path(A.el), text: A.t.slice(0, 24) + ' ⨯ ' + B.t.slice(0, 24), with: path(B.el), pos: pa + '/' + pb });
        }
      }
    }

    // cover: 그림·표·칸 같은 다른 것이 글자를 덮음 (글자 줄 가운데 점의 맨 위 요소로 판단) — §15-1
    for (const T of texts) {
      if (T.r.width <= 2 && T.r.height <= 2) continue; // 화면 읽기 전용 글자
      for (const q of T.lr) {
        const cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2;
        if (cx < 0 || cy < 0 || cx > innerWidth - 1 || cy > innerHeight - 1) continue;
        // pointer-events:none 글자는 elementFromPoint에 안 잡히므로 잠깐 켜고 본다
        const pe = T.el.style.pointerEvents; T.el.style.pointerEvents = 'auto';
        const hit = document.elementFromPoint(cx, cy);
        T.el.style.pointerEvents = pe;
        if (!hit || hit === T.el || T.el.contains(hit) || hit.contains(T.el)) continue;
        if (getComputedStyle(hit).opacity === '0') continue;
        // 고정·붙는 띠(아래 탭 줄·위 머리줄)는 스크롤하면 비키므로 덮음으로 세지 않음(검사는 화면을 페이지 전체 높이로 늘려서 함)
        let fx = false; for (let e = hit; e && e.nodeType === 1; e = e.parentElement) { const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') { fx = true; break; } }
        if (fx) continue;
        out.push({ kind: 'cover', at: path(T.el), text: T.t.slice(0, 30), with: path(hit) });
        break;
      }
    }
    // lines: 줄을 쓸데없이 더 씀 — 세 줄 이상인데 한 줄 적게 들어가는 폭 / orphan: 한 낱말만 마지막 줄 — §15-1
    for (const T of texts) {
      const el = T.el;
      if (el.children.length) continue;
      const rg = document.createRange(); rg.selectNodeContents(el);
      const rows = [];
      for (const q of rg.getClientRects()) { if (q.width < 1) continue; const r0 = rows.find(r => Math.abs(r.top - q.top) < q.height * 0.5); if (r0) r0.w += q.width; else rows.push({ top: q.top, w: q.width }); }
      const n = rows.length; if (n < 2) continue;
      const cs = getComputedStyle(el), box = /inline/.test(cs.display) && cs.display !== 'inline-block' && cs.display !== 'inline-flex' ? el.parentElement : el;
      const bcs = getComputedStyle(box), avail = box.clientWidth - parseFloat(bcs.paddingLeft) - parseFloat(bcs.paddingRight);
      if (avail < 40) continue;
      const total = rows.reduce((a, r) => a + r.w, 0);
      if (n >= 3 && total <= (n - 1) * avail * 0.9) out.push({ kind: 'lines', at: path(el), text: T.t.slice(0, 40), lines: n, w: Math.round(avail) });
      rows.sort((a, b) => a.top - b.top);
      const last = rows[rows.length - 1], words = T.t.split(' ').filter(Boolean);
      const lastWords = (() => { const r2 = document.createRange(); let cnt = 0; for (const nd of el.childNodes) if (nd.nodeType === 3) { const tx = nd.textContent; for (let i = 0; i < tx.length; i++) { r2.setStart(nd, i); r2.setEnd(nd, i + 1); const rr = r2.getBoundingClientRect(); if (rr.width && Math.abs(rr.top - last.top) < rr.height * 0.5 && tx[i] === ' ') cnt++; } } return cnt; })();
      if (T.t.length <= 40 && words.length >= 3 && lastWords === 0 && last.w < avail * 0.22 && !/\n/.test(el.innerText.trim()))
        out.push({ kind: 'orphan', at: path(el), text: T.t.slice(0, 40), w: Math.round(avail) });
    }
    if (opts.layout) layout(all, texts, out);
    return out;
  };

  // ── ⑱-15 배치 검사(center · bump) ──
  const NOBOX = /^(transparent|rgba\([^)]*,\s*0(\.0+)?\))$/;
  function hasBox(cs) {
    const bd = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && !NOBOX.test(cs['border' + s + 'Color']));
    return !NOBOX.test(cs.backgroundColor) || bd || cs.backgroundImage !== 'none' || (cs.boxShadow && cs.boxShadow !== 'none');
  }
  // 칸으로 보는 것: 표 칸 · 누르는 것(button·role) · 이름이 칩/알약/버튼/탭/도장/딱지인 class. 눈에 보이는 상자(배경·테두리·그림자)가 있고 80px 이하.
  const SEMANTIC = 'button,[role="button"],[role="tab"],[role="radio"],[role="checkbox"],[role="switch"],[role="option"],[role="menuitem"],[role="menuitemradio"]';
  const CLS = /(chip|pill|btn|badge|stamp)(--[\w-]+)?$|(^|[-_])(tab|tag|seg|button)(--[\w-]+)?$/i;
  const NATIVE = { INPUT: 1, SELECT: 1, TEXTAREA: 1 };
  const MEDIA = { IMG: 1, PICTURE: 1, CANVAS: 1, VIDEO: 1, IFRAME: 1 };
  function cellKind(el, cs) {
    if (el.tagName === 'TD' || el.tagName === 'TH') return 'cell';
    if (NATIVE[el.tagName]) return null;
    if (!el.matches(SEMANTIC) && ![...el.classList].some((c) => CLS.test(c))) return null;
    if (!hasBox(cs) || el.getBoundingClientRect().height > 80) return null;
    return 'ctl';
  }
  function fixedOf(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return e;
    return null;
  }
  const hit = (a, b, m) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
  // 칸 안 덩어리: 글자 줄 + 그림·고르개 + 안쪽 칸(통째로). 떠 있는 것(absolute·fixed — 숫자 딱지 등)과 읽어 주기 글(2px 이하)은 뺀다.
  function contentRects(cell, cells) {
    const rects = [];
    (function walk(node) {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) {
          if (!n.textContent.trim()) continue;
          const g = document.createRange(); g.selectNodeContents(n);
          for (const q of g.getClientRects()) if (q.width >= 1 && q.height >= 1) rects.push(q);
          continue;
        }
        if (n.nodeType !== 1) continue;
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || cs.position === 'absolute' || cs.position === 'fixed') continue;
        const r = n.getBoundingClientRect();
        if (r.width <= 2 && r.height <= 2) continue;
        if (n.tagName.toLowerCase() === 'svg' || MEDIA[n.tagName] || NATIVE[n.tagName] || cells.has(n)) { if (r.width && r.height) rects.push(r); continue; }
        walk(n);
      }
    })(cell);
    return rects;
  }
  function layout(all, texts, out) {
    const cells = new Map();
    for (const el of all) { const k = cellKind(el, getComputedStyle(el)); if (k) cells.set(el, k); }
    // center
    for (const [el, k] of cells) {
      const rects = contentRects(el, cells);
      if (!rects.length) continue;
      const cs = getComputedStyle(el), b = el.getBoundingClientRect();
      const box = { left: b.left + parseFloat(cs.borderLeftWidth), right: b.right - parseFloat(cs.borderRightWidth), top: b.top + parseFloat(cs.borderTopWidth), bottom: b.bottom - parseFloat(cs.borderBottomWidth) };
      const u = { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) };
      if (u.left < box.left - 1 || u.right > box.right + 1 || u.top < box.top - 1 || u.bottom > box.bottom + 1) continue; // 넘친 것은 clip·spill 이 잡는다
      const dx = (u.left + u.right - box.left - box.right) / 2, dy = (u.top + u.bottom - box.top - box.bottom) / 2;
      const left = el.hasAttribute('data-fit-left');
      if (Math.abs(dy) > 1.01 || (!left && Math.abs(dx) > 1.01))
        out.push({ kind: 'center', at: path(el), text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30), dx: Math.round(dx * 10) / 10, dy: Math.round(dy * 10) / 10, cell: k });
    }
    // bump
    const ctls = [];
    for (const el of all) if ((cells.get(el) === 'ctl' || NATIVE[el.tagName]) && !fixedOf(el)) ctls.push({ el, r: el.getBoundingClientRect() });
    const icons = [];
    for (const sv of document.querySelectorAll('svg, img')) {
      if (sv.parentElement && sv.parentElement.closest('svg')) continue;
      if (sv.closest('[data-fitcheck-skip]') || !vis(sv) || fixedOf(sv)) continue;
      const r = sv.getBoundingClientRect();
      if (r.width <= 64 && r.height <= 64 && r.width > 2 && r.height > 2) icons.push({ el: sv, r });
    }
    const related = (a, b) => a === b || a.contains(b) || b.contains(a);
    for (const T of texts) {
      if (fixedOf(T.el)) continue;
      for (const C of ctls) {
        if (related(C.el, T.el) || !T.lr.some((q) => hit(q, C.r, 2))) continue;
        out.push({ kind: 'bump', at: path(T.el), text: T.t.slice(0, 24), with: path(C.el), sub: 'btn' });
      }
      for (const I of icons) {
        if (related(I.el, T.el) || !T.lr.some((q) => hit(q, I.r, 2))) continue;
        out.push({ kind: 'bump', at: path(T.el), text: T.t.slice(0, 24), with: path(I.el), sub: 'icon' });
      }
    }
    for (let i = 0; i < ctls.length; i++) for (let j = i + 1; j < ctls.length; j++) {
      const A = ctls[i], B = ctls[j];
      if (!related(A.el, B.el) && hit(A.r, B.r, 2)) out.push({ kind: 'bump', at: path(A.el), text: (A.el.textContent || '').trim().slice(0, 24), with: path(B.el), sub: 'btn2' });
    }
    // 하단바·떠 있는 단추: 맨 바깥 fixed 칸(화면의 35% 미만 — 덮개·창은 뺌)과 그 안의 누르는 것. 끝까지 내려도(쪽·안쪽 스크롤) 가린 채면 bump.
    const vw = innerWidth, vh = innerHeight, bars = [];
    for (const el of all) {
      if (getComputedStyle(el).position !== 'fixed' || (el.parentElement && fixedOf(el.parentElement))) continue;
      const r = el.getBoundingClientRect();
      if (r.width * r.height >= vw * vh * 0.35 || r.bottom <= 0 || r.top >= vh) continue;
      bars.push({ el, rs: [r, ...[...el.querySelectorAll('a,button')].filter(vis).map((a) => a.getBoundingClientRect())] });
    }
    if (!bars.length) return;
    const se = document.scrollingElement || document.documentElement;
    const pageMoves = se.scrollHeight > vh + 1;
    const canMove = (el) => {
      for (let e = el.parentElement; e && e !== se && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.position === 'fixed') return false;
        if (/auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) return true;
      }
      return pageMoves;
    };
    const under = (el, rs) => {
      for (const F of bars) {
        if (related(F.el, el)) continue;
        if (rs.some((q) => F.rs.some((f) => hit(q, f, 2))) && !canMove(el)) return F.el;
      }
      return null;
    };
    for (const T of texts) {
      const F = under(T.el, T.lr);
      if (F) out.push({ kind: 'bump', at: path(T.el), text: T.t.slice(0, 24), with: path(F), sub: 'bar' });
    }
    for (const C of ctls) {
      const F = under(C.el, [C.r]);
      if (F) out.push({ kind: 'bump', at: path(C.el), text: (C.el.textContent || '').trim().slice(0, 24), with: path(F), sub: 'bar' });
    }
  }
})();
