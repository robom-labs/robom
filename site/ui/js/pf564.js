// 화면을 옮길 때 같은 크기를 거듭 재지 않기(565). 보이는 모양은 그대로
// 1. 휴대폰 크롬은 innerWidth 를 읽을 때마다 화면 전체 배치를 먼저 끝낸다. 창 크기가 바뀔 때만 다시 읽는다
{
  let c = {};
  const wipe = () => { c = {}; };
  for (const e of ["resize", "orientationchange", "pageshow"]) addEventListener(e, wipe, true);
  if (window.visualViewport) visualViewport.addEventListener("resize", wipe);
  for (const k of ["innerWidth", "innerHeight"]) {
    const d = Object.getOwnPropertyDescriptor(window, k);
    if (!d || !d.get || !d.configurable) continue;
    Object.defineProperty(window, k, { configurable: true, enumerable: true, set: d.set, get() {
      if (document.readyState !== "complete") return d.get.call(window);
      return c[k] === undefined ? c[k] = d.get.call(window) : c[k];
    } });
  }
}
// 2. 아래 메뉴 높이: 한 번 재고, 바뀌면 알려 준 곳(on)에 다시 적는다
const BAR9 = { h: 0, el: null, on: [], get() {
  const e = document.getElementById("bar");
  if (!e || e.classList.contains("off") || document.getElementById("app")?.classList.contains("wide")) return 0; // 넓은 틀은 아래 메뉴를 숨긴다
  if (e !== BAR9.el) {
    BAR9.el = e;
    BAR9.h = 0;
    if (window.ResizeObserver) new ResizeObserver(() => {
      const h = e.isConnected ? e.offsetHeight : 0;
      if (!h || h === BAR9.h) return;
      BAR9.h = h;
      for (const f of BAR9.on) f();
    }).observe(e, { box: "border-box" });
  }
  return BAR9.h || (BAR9.h = e.offsetHeight);
} };
// 3. 지도 위 머리줄 높이: 같은 칸은 한 번만 재고, 높이가 바뀌면 다시 적는다
const TOP9 = { m: new WeakMap(), ro: window.ResizeObserver && new ResizeObserver((L) => { for (const x of L) { const h = x.target.offsetHeight; if (h) TOP9.m.set(x.target, h); } }), get(e) {
  let h = TOP9.m.get(e);
  if (h === undefined || !TOP9.ro) {
    h = e.offsetHeight;
    if (h && TOP9.ro) {
      TOP9.m.set(e, h);
      TOP9.ro.observe(e);
    }
  }
  return h;
} };
