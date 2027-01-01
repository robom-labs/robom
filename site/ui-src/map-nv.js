// 휴대폰 지도: 바탕은 네이버 지도, 길과 핀은 우리 것. 네이버 지도가 안 뜨면 우리 지도(M9)를 그대로 쓴다.
// 화면의 지도는 전부 M9.draw(캔버스, 자리, 꾸밈)를 지나므로 여기 한 곳에서 바꾼다.

/** 우리 지도의 배율(소수)을 네이버 배율(정수)과 늘임으로 나눈다. 네이버가 그리는 배율 밖이면 null. */
export function naverZoom(z, w, h) {
  const n = Math.round(z);
  if (!(z >= 6) || n > 21) return null;
  const s = 2 ** (z - n);
  return { n, s, w: Math.ceil(w / s), h: Math.ceil(h / s) };
}

/** 우리 지도의 자리(한 변 U)를 위도와 경도로. */
export function toLatLng(x, y, U) {
  return [Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / U))) * 180 / Math.PI, (x / U) * 360 - 180];
}

/**
 * 네이버는 그림 조각을 화소 하나 단위로 놓는다. 한가운데를 그 눈금에 맞추고 남는 소수를 돌려준다(그만큼 칸을 밀면
 * 미는 동안 바탕이 반 화소씩 떨리지 않는다, 529). 늘이지 않는 배율에서는 글자가 흐려지지 않게 밀지 않는다.
 */
export function onGrid(x, y, n, s, U, w, h) {
  const k = (256 * 2 ** n) / U, g = (v, half) => (Math.round(v * k - half) + half) / k, a = g(x, w / 2), b = g(y, h / 2);
  return Math.abs(s - 1) < 0.01 ? [x, y, 0, 0] : [a, b, (a - x) * k * s, (b - y) * k * s];
}

/** 늘인 조각은 끝이 화소 가운데에 걸려 틈이 비친다. 화면 화소 하나만큼 겹치게 조각을 키우는 값. 안 늘이고 배율이 정수면 1. */
export const overlap = (s, dpr = 1) => (Math.abs(s - 1) < 1e-4 && dpr % 1 === 0 ? 1 : +(1 + 1 / (256 * s * (dpr || 1))).toFixed(5));

/** 이보다 작은 칸은 우리 지도(목록의 작은 그림마다 지도를 부르지 않게), 한 화면에 까는 네이버 지도는 여기까지. */
export const SMALL = 200, MOST = 3, WAIT = 4000;

/** 네이버를 기다렸다가 늦게 그리면 부른 쪽이 그 위에 그려 둔 길과 표시가 지워진다. 부른 쪽은 그것을 o.after 로 넘기고, 늦게 그릴 때마다 여기서 다시 부른다(533). */
export function naverUnder(M9, naver, online = () => navigator.onLine !== false) {
  const own = M9.draw, need = M9.need, on = new Map(), free = [], mine = new WeakSet(), wait = new Map();
  let st = "", maps = null, timer = 0; // "" 아직 · wait 부르는 중 · ok · no
  const ownAll = () => { for (const [cv, [v, o]] of wait) if (cv.isConnected) again(cv, v, o, 24); wait.clear(); };
  /** 우리 지도로: 조각이 다 올 때까지 다시 그린다. */
  const again = (cv, v, o, n) => { if (!cv.isConnected) return; own(cv, v, o); o.after?.(); if (n && need(v)) setTimeout(() => again(cv, v, o, n - 1), 150); };
  const load = () => {
    st = "wait";
    timer = setTimeout(() => { if (st === "wait") { st = "no"; ownAll(); } }, WAIT);
    naver.load().then((m) => {
      clearTimeout(timer);
      maps = m;
      st = "ok"; // 늦게 와도 다음에 그릴 때부터 쓴다
      for (const [cv, [v, o]] of wait) if (cv.isConnected) { under(cv, v, o); o.after?.(); }
      wait.clear();
    }, () => { clearTimeout(timer); st = "no"; ownAll(); });
  };
  naver.onRefused(() => { st = "no"; for (const [cv, m] of on) { m.el.remove(); if (cv.isConnected && m.v) again(cv, m.v, m.o, 24); } on.clear(); free.length = 0; });
  const sweep = () => { for (const [cv, m] of on) if (!cv.isConnected) { on.delete(cv); m.el.remove(); free.push(m); } };
  const credit = (cv) => { for (const e of cv.closest("section,.fn7,.p")?.querySelectorAll("*") ?? []) if (!e.children.length && e.textContent.startsWith("© OpenStreetMap")) e.textContent = "© NAVER, OpenStreetMap"; };
  /** 캔버스 바로 밑에 네이버 지도를 깔고, 캔버스에는 길과 핀만 그린다. */
  function under(cv, v, o) {
    const q = naverZoom(v.z, v.w, v.h), [gx, gy, ox, oy] = onGrid(v.x, v.y, q.n, q.s, M9.U, q.w, q.h), at = new maps.LatLng(...toLatLng(gx, gy, M9.U));
    let m = on.get(cv);
    if (!m) {
      m = free.pop() || { el: Object.assign(document.createElement("div"), { className: "nv9" }) };
      on.set(cv, m);
      if (getComputedStyle(cv).position === "static") cv.style.position = "relative";
      cv.style.background = "none";
      cv.before(m.el);
      credit(cv);
    }
    const f = (cv.offsetWidth || v.w) / v.w;
    m.el.style.cssText = `left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${q.w}px;height:${q.h}px;transform:translate(${(ox * f).toFixed(2)}px,${(oy * f).toFixed(2)}px) scale(${(q.s * f).toFixed(5)});--o:${overlap(q.s * f, globalThis.devicePixelRatio)};--l:${(1 / (q.s * f)).toFixed(4)}`;
    // 크기를 직접 알린다: 안 알리면 늘여 놓은 칸(transform)을 재서, 배율이 소수일 때 바탕과 코스가 어긋난다(496)
    if (!m.map) m.map = new maps.Map(m.el, { center: at, zoom: q.n, ...maps.Size ? { size: new maps.Size(q.w, q.h) } : {}, draggable: false, pinchZoom: false, scrollWheel: false, keyboardShortcuts: false, disableDoubleClickZoom: true, disableDoubleTapZoom: true, disableTwoFingerTapZoom: true, disableKineticPan: true, tileTransition: false, scaleControl: false, zoomControl: false, mapDataControl: false, mapTypeControl: false });
    else {
      if (m.w !== q.w || m.h !== q.h) m.map.setSize?.(new maps.Size(q.w, q.h));
      if (m.n !== q.n) m.map.setZoom(q.n, false);
      m.map.setCenter(at);
    }
    Object.assign(m, { w: q.w, h: q.h, n: q.n, v, o });
    own(cv, v, { ...o, nv: 1, bare: 1 });
  }
  M9.draw = (cv, v, o = {}) => {
    sweep();
    mine.delete(v);
    const can = st !== "no" && cv.isConnected && v.w >= SMALL && naverZoom(v.z, v.w, v.h) && online() && (on.has(cv) || on.size < MOST);
    if (!can) {
      const m = on.get(cv);
      if (m) { on.delete(cv); m.el.remove(); free.push(m); }
      wait.delete(cv);
      return own(cv, v, o);
    }
    mine.add(v);
    if (st === "ok") return under(cv, v, o);
    wait.set(cv, [v, o]);
    if (!st) load();
  };
  M9.need = (v) => !mine.has(v) && need(v);
  return { state: () => st, live: () => on.size, retry() { if (st === "no") st = maps ? "ok" : ""; } };
}
