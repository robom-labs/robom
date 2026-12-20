// 종류 × 시간 표 밀기 힌트 판정(components/train/fit/table-end.ts) + FitPicker 가 그 판정을 어디서 다시 재는지.
// 브라우저 확인은 scripts/e2e-page-train.mjs("끝까지 밀면 힌트 없음" · webkit 포함).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { END_SLACK, SETTLE_MAX, SETTLE_MS, SETTLE_START, SETTLE_STILL, settleStep, tableSwipe } from "../components/train/fit/table-end.ts";

const box = (over) => ({ scrollLeft: 0, clientWidth: 600, scrollWidth: 900, tableRight: 900, viewRight: 600, ...over });

test("표가 안 넘치면 힌트 없음(over false · end true)", () => {
  assert.deepEqual(tableSwipe(box({ scrollWidth: 600, tableRight: 600 })), { over: false, end: true });
  assert.deepEqual(tableSwipe(box({ scrollWidth: 601, tableRight: 601 })), { over: false, end: true }, "1px 는 넘침 아님");
  assert.equal(tableSwipe(box({ scrollWidth: 602, tableRight: 602 })).over, true, "2px 부터 넘침");
});

test("넘치는 표: 처음 · 가운데는 힌트, 끝까지 밀면 없음", () => {
  assert.deepEqual(tableSwipe(box({})), { over: true, end: false }, "처음");
  assert.deepEqual(tableSwipe(box({ scrollLeft: 150, tableRight: 750 })), { over: true, end: false }, "가운데");
  assert.deepEqual(tableSwipe(box({ scrollLeft: 300, tableRight: 600 })), { over: true, end: true }, "끝");
  assert.equal(tableSwipe(box({ scrollLeft: 299, tableRight: 601 })).end, true, "1px 남음 = 끝");
  assert.equal(tableSwipe(box({ scrollLeft: 298, tableRight: 602 })).end, false, "2px 남음 = 아직");
  assert.equal(END_SLACK, 1, "여유는 1px(늘리지 않음)");
});

test("스크롤 숫자가 반올림으로 어긋나도 실제 자리로 끝을 안다(소수점 폭)", () => {
  // 실제: 표 900.6 · 칸 600.4 → 끝까지 밀면 표 오른쪽 끝 = 칸 오른쪽 끝. 브라우저 숫자는 scrollWidth 901 · clientWidth 600 · scrollLeft 299 로 줄 수 있어요.
  const rounded = box({ scrollLeft: 299, clientWidth: 600, scrollWidth: 901, tableRight: 700.4, viewRight: 700.4 });
  assert.equal(rounded.scrollLeft + rounded.clientWidth >= rounded.scrollWidth - END_SLACK, false, "숫자만으로는 끝이 아님");
  assert.deepEqual(tableSwipe(rounded), { over: true, end: true });
  // 거꾸로: 자리로는 아직인데(표가 3px 더 남음) 숫자도 아직이면 힌트 그대로.
  assert.equal(tableSwipe(box({ scrollLeft: 297, tableRight: 603, viewRight: 600 })).end, false);
});

test("밀기 멈춤(settle): 같은 자리가 연달아 두 번이면 멈추고, 길어도 SETTLE_MAX 번", () => {
  assert.deepEqual([SETTLE_MS, SETTLE_STILL], [40, 2], "40ms · 두 번(시험의 100ms 기다림 안에 첫 재기)");
  let step = settleStep(SETTLE_START, 300);
  assert.equal(step.done, false, "첫 재기는 멈춤 아님");
  step = settleStep(step, 415);
  assert.deepEqual([step.still, step.done], [0, false], "자리가 바뀌면 다시 셈");
  step = settleStep(step, 415);
  assert.deepEqual([step.still, step.done], [1, false]);
  step = settleStep(step, 415);
  assert.deepEqual([step.still, step.done], [2, true], "같은 자리 두 번 더 = 멈춤");
  let moving = SETTLE_START;
  for (let i = 0; i < SETTLE_MAX - 1; i += 1) moving = settleStep(moving, i);
  assert.equal(moving.done, false);
  assert.equal(settleStep(moving, 999).done, true, "계속 움직여도 SETTLE_MAX 번에서 멈춤");
});

test("FitPicker: 끝 판정을 scroll 이벤트 하나에만 맡기지 않는다", () => {
  const source = readFileSync(new URL("../components/train/fit/FitPicker.tsx", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function watchTableOverflow"), source.indexOf("function CellArt"));
  assert.match(body, /tableSwipe\(\{/, "판정은 table-end.ts");
  assert.match(body, /const listen = \{ passive: true, capture: true \}/, "상자에서 잡는 단계로 들음");
  assert.match(body, /box\.addEventListener\("scroll", onScroll, listen\)/, "밀 때");
  assert.match(body, /requestAnimationFrame\(measure\)/, "밀고 난 다음 그림에서 한 번 더");
  assert.match(body, /setTimeout\(settleTick, SETTLE_MS\)/, "밀기가 멈출 때까지 시계로 다시");
  assert.match(body, /settleStep\(settle, /, "멈춤 판정은 table-end.ts");
  assert.match(body, /box\.addEventListener\("scrollend", measure, listen\)/, "밀기가 끝났을 때");
  assert.match(body, /new IntersectionObserver\(measure, \{ root: first/, "표 끝 칸이 보이게 된 때");
  assert.match(body, /new ResizeObserver\(measure\)/, "크기 바뀜");
  assert.match(body, /const measure = \(\) => \{\n\s*const wrap = box\.querySelector/, "잴 때마다 안쪽 칸을 새로 찾음");
  for (const off of ['removeEventListener("scroll", onScroll, listen)', 'removeEventListener("scrollend", measure, listen)', "sizes.disconnect()", "ends.disconnect()", "cancelAnimationFrame(frame)", "clearTimeout(timer)"]) assert.ok(body.includes(off), `정리: ${off}`);
  assert.doesNotMatch(body, /dataset\.end = String\(!over/, "옛 한 줄 판정 없음");
});
