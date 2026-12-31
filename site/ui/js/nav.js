for (const [k, f] of [["tt", () => TS.t], ["ft", () => FT.t], ["mt", () => MT.t]]) {
  const o = A[k], at = { tt: 0, ft: 1, mt: 2 }[k];
  // 위쪽 탭을 여러 번 오가도 뒤로 가기는 처음 탭 하나만 기억한다. 처음 탭으로 돌아오면 그것도 뺀다.
  const put = (v) => {
    const l = NAV.L.at(-1);
    if (!l || stack.length > 1 || l.tab !== tab || l.stack.length > 1 || l.stack[0].n !== cur().n) return NAV.put();
    if (l.s[at] === v) NAV.L.pop();
  };
  A[k] = (v, ...x) => {
    if (v !== f() && !(k === "ft" && v === "mine")) put(v);
    return o(v, ...x);
  };
}
{
  const o = A.lgo;
  A.lgo = (i, j) => {
    NAV.L.length = 0;
    stack.length = 0;
    tab = "today";
    o(i, j);
    NAV.L.length = 0;
  };
}
$("#view").addEventListener("scroll", (e) => {
  const v = e.currentTarget;
  v.classList.toggle("scr", v.scrollTop > 20);
}, { passive: true });
