// 본문에서 코랄로 꽉 칠한 누르는 것(주 버튼)의 이름. 클래스 이름이 아니라 칠한 색(--c-accent-strong)으로 찾아서,
// 화면마다 따로 만든 단추(PC .tw-start · 태블릿 .twt-go · 모바일 .twm-start …)도 빠지지 않는다. 담김 · 완료는 흰 바탕이라 세지 않는다.
// 목록 줄 끝의 동그란 ＋(.tw-add)는 줄마다 하나씩 있는 표시라 주 버튼이 아니다 — 빼는 것은 이것 하나뿐.
export const visibleCoral = (page) => page.evaluate(() => {
  const main = document.querySelector("main");
  const probe = main.appendChild(document.createElement("i"));
  probe.style.cssText = "position:absolute;background:var(--c-accent-strong);transition:none";
  const coral = getComputedStyle(probe).backgroundColor;
  probe.remove();
  if (!coral || coral === "rgba(0, 0, 0, 0)") throw new Error("--c-accent-strong 색을 못 읽음");
  return [...main.querySelectorAll("button, a[href], [role=button], input[type=submit]")].filter((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.backgroundColor === coral && !el.matches(".tw-add") && !el.closest("dialog:not([open])");
  }).map((el) => (el.getAttribute("aria-label") ?? el.textContent).trim());
});
