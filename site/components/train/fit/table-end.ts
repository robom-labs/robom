// 종류 × 시간 표의 밀기 힌트(fp-swipe)를 켜고 끄는 판정. 숫자만 받아요(DOM 은 FitPicker 가 재서 넘김 · tests/fit-table-end).
// 끝 판정은 두 길로 봐요: ① 스크롤 숫자(scrollLeft + clientWidth ≥ scrollWidth − 1) ② 실제 자리(표 오른쪽 끝이 보이는 칸 오른쪽 끝 안 · 1px 여유).
// ①은 브라우저가 정수로 반올림해 줘서 소수점 폭에서 1~2px 어긋날 수 있고, ②는 소수점 그대로라 그때도 맞아요.

export type TableBox = {
  /** 표 상자(wrap)의 스크롤 숫자. */
  scrollLeft: number; clientWidth: number; scrollWidth: number;
  /** 화면 좌표: 표의 오른쪽 끝 · 상자에서 보이는 칸의 오른쪽 끝(테두리 · 세로 막대 뺀 안쪽). */
  tableRight: number; viewRight: number;
};

/** 여유(px): 반올림 · 확대 배율에서 생기는 한 픽셀. */
export const END_SLACK = 1;

export function tableSwipe(box: TableBox): { over: boolean; end: boolean } {
  const over = box.scrollWidth > box.clientWidth + END_SLACK;
  if (!over) return { over, end: true };
  const byScroll = box.scrollLeft + box.clientWidth >= box.scrollWidth - END_SLACK;
  const byPlace = box.tableRight <= box.viewRight + END_SLACK;
  return { over, end: byScroll || byPlace };
}

/** 밀기가 멈출 때까지 시계로 다시 재기(scroll 이벤트 · 그림 차례와 따로 도는 길).
 *  webkit 은 scrollend 가 없고, 마지막 자리로 옮긴 뒤 scroll 이벤트를 다시 안 줄 때가 있어요
 *  (CI webkit 768: scrollLeft 415 + clientWidth 644 = scrollWidth 1059 인데 판정은 그 전 자리에서 멈춤).
 *  scroll 이 올 때마다 처음부터 다시 세고, 같은 자리가 연달아 SETTLE_STILL 번 보이면 멈춰요(길어도 SETTLE_MAX 번). */
export const SETTLE_MS = 40;
export const SETTLE_STILL = 2;
export const SETTLE_MAX = 25;

export type Settle = { left: number; still: number; ticks: number };
export const SETTLE_START: Settle = { left: Number.NaN, still: 0, ticks: 0 };

export function settleStep(prev: Settle, left: number): Settle & { done: boolean } {
  const still = left === prev.left ? prev.still + 1 : 0;
  const ticks = prev.ticks + 1;
  return { left, still, ticks, done: still >= SETTLE_STILL || ticks >= SETTLE_MAX };
}
