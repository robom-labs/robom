// PC 왼쪽 메뉴 접기 계산(SideFold 가 부른다). React 밖 DOM 함수 하나라 시험에서도 그대로 쓴다.
// 손가락 화면(pointer: coarse)은 줄 높이 44 를 지키므로, 메뉴가 넘치면 아래 줄부터 접고 [더보기] 칸을 보인다.
// 모든 줄이 접힌 묶음은 이름까지 숨긴다. 지금 쪽이 접힌 줄이면 처음부터 펼친다(open 이 null 일 때). 펼치면 메뉴 전체가 스크롤.
export type FoldResult = { folded: number; opened: boolean };

const ITEM = ".sh-it:not(.sh-rail):not(.sh-fold)";

export function foldSide(side: HTMLElement, button: HTMLElement, coarse: boolean, open: boolean | null): FoldResult {
  const scroll = side.querySelector<HTMLElement>(".sh-scroll");
  if (!scroll) return { folded: 0, opened: false };
  const items = [...scroll.querySelectorAll<HTMLElement>(ITEM)];
  const groups = [...scroll.querySelectorAll<HTMLElement>(".sh-grp")];
  const unfold = () => { for (const el of [...items, ...groups]) el.removeAttribute("data-fold"); };
  unfold();
  side.removeAttribute("data-open");
  // 버튼은 재는 동안 숨기지 않는다: 펼치기·접기를 누른 직후 다시 잴 때 숨겼다 보이면 버튼이 초점을 잃어
  // 키보드로 다시 누를 수 없다(크롬). 버튼 없이 들어가는지는 버튼 자리만큼 빼고 본다.
  const room = button.hidden ? 0 : button.offsetHeight + parseFloat(getComputedStyle(button).marginTop || "0");
  // 아이콘 줄(좁은 메뉴)에서는 묶음 안 줄(.sh-full)이 숨는다 — 그때는 접지 않는다.
  const full = scroll.querySelector<HTMLElement>(".sh-full");
  const wide = !full || getComputedStyle(full).display !== "none";
  const over = () => scroll.scrollHeight > scroll.clientHeight;
  if (!coarse || !wide || scroll.scrollHeight - room <= scroll.clientHeight) {
    button.hidden = true;
    return { folded: 0, opened: false };
  }
  if (button.hidden) button.hidden = false;
  let folded = 0;
  while (over() && folded < items.length - 1) {
    folded += 1;
    items[items.length - folded].setAttribute("data-fold", "");
    for (const group of groups) if ([...group.querySelectorAll(ITEM)].every((el) => el.hasAttribute("data-fold"))) group.setAttribute("data-fold", "");
  }
  const opened = open ?? items.slice(items.length - folded).some((el) => el.hasAttribute("aria-current"));
  if (opened) {
    unfold();
    side.setAttribute("data-open", "");
  }
  return { folded, opened };
}
