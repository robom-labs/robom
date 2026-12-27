(() => {
  const NO = ["live", "player"], app = $("#app"), e = document.createElement("div");
  e.id = "tb";
  app.insertBefore(e, $("#layer"));
  const draw = () => {
    e.innerHTML = `<button class="tbl" aria-label="동네 바꾸기, 지금 ${window.BP294 && BP294() || place()}" ${a("tbp")}>${ic("pin", 20)}<b>${window.BP294 && BP294() || place()}</b>${ic("down", 16)}</button><button class="tbf" aria-label="내 프로필" ${a("tbm")}>${fav_("me", 40, ME.n)}</button>`;
  };
  const hid = () => NO.includes(cur().n);
  const p0 = paint;
  paint = function(x) {
    app.toggleAttribute("data-nb", hid());
    draw();
    p0(x);
    const v = $("#view"), f = v.firstElementChild;
    app.toggleAttribute("data-hr", !!(f && (f.matches(".hero,.zhr") || f.querySelector(":scope>.hero"))));
    v.classList.toggle("scr", v.scrollTop > 20);
    scr();
  };
  const scr = () => app.toggleAttribute("data-sc", $("#view").scrollTop > 8);
  $("#view").addEventListener("scroll", scr, { passive: true });
  A.tbp = () => {
    A.place();
  };
  A.tbm = () => {
    const h = $("#hubx") && !document.querySelector("#app.wide");
    if (h) GO222.kp();
    if ($("#hubx")) A.close();
    if (cur().n !== "me") go("me");
    if (h) GO222.rt();
  };
})();
