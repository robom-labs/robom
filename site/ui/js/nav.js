for (const [k, f] of [["tt", () => TS.t], ["ft", () => FT.t], ["mt", () => MT.t]]) {
  const o = A[k];
  A[k] = (v, ...x) => {
    if (v !== f() && !(k === "ft" && v === "mine")) NAV.put();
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
