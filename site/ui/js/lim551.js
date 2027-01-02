// 끝에 닿은 빼기와 더하기(551): 눌러도 더 줄거나 늘 것이 없으면 그 단추를 흐리게 해서 끝이라고 알린다. 다른 것을 누르면 바로 돌아온다
(() => {
  const P = 'svg path[d*="5 12h14"]', R = "#layer,#hubx,#view,[data-win],#pc";
  const pm = (b) => b && !b.textContent.trim() && b.querySelector(P) ? b : null;
  // 둘이 짝으로 있을 때만(하나뿐인 더하기는 「새로 만들기」)
  const pair = (b) => {
    for (let e = b.parentElement, i = 0; e && i < 3; e = e.parentElement, i++) {
      const L = [...e.querySelectorAll("button")].filter(pm);
      if (L.length > 1) return L.length < 3 || i < 1;
    }
    return false;
  };
  const say = (r) => r.textContent + [...r.querySelectorAll("input,textarea,select")].map((i) => i.value).join() + [...document.querySelectorAll(".toast,#toast,[data-say]")].map((i) => i.textContent).join();
  const key = (b) => b.outerHTML.replace(/ (style|data-e5)="[^"]*"/g, "");
  let T = 0;
  const clear = () => document.querySelectorAll("[data-e5]").forEach((b) => {
    b.style.opacity = "";
    delete b.dataset.e5;
  });
  document.addEventListener("input", clear, true);
  document.addEventListener("click", (e) => {
    clear();
    clearTimeout(T);
    const b = pm(e.target.closest && e.target.closest("button")), r = b && b.closest(R);
    if (!r || b.disabled || !pair(b)) return;
    const s = say(r), k = key(b), id = r.id, n = [...r.querySelectorAll("button")].indexOf(b);
    T = setTimeout(() => {
      const q = r.isConnected ? r : id && document.getElementById(id);
      if (!q || say(q) !== s) return;
      const c = b.isConnected ? b : q.querySelectorAll("button")[n];
      if (!c || key(c) !== k) return;
      c.dataset.e5 = 1;
      c.style.opacity = ".35";
    }, 340);
  }, true);
})();
