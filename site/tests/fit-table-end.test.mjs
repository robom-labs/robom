// 종류 × 시간 표 밀기 힌트 판정(components/train/fit/table-end.ts) + FitPicker 가 그 판정을 어디서 다시 재는지.
// 브라우저 확인은 scripts/e2e-page-train.mjs("끝까지 밀면 힌트 없음" · webkit 포함).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { END_SLACK, tableSwipe } from "../components/train/fit/table-end.ts";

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

test("FitPicker: 끝 판정을 scroll 이벤트 하나에만 맡기지 않는다", () => {
  const source = readFileSync(new URL("../components/train/fit/FitPicker.tsx", import.meta.url), "utf8");
  const body = source.slice(source.indexOf("function watchTableOverflow"), source.indexOf("function CellArt"));
  assert.match(body, /tableSwipe\(\{/, "판정은 table-end.ts");
  assert.match(body, /addEventListener\("scroll", onScroll/, "밀 때");
  assert.match(body, /requestAnimationFrame\(measure\)/, "밀고 난 다음 그림에서 한 번 더");
  assert.match(body, /addEventListener\("scrollend", measure/, "밀기가 끝났을 때");
  assert.match(body, /new IntersectionObserver\(measure, \{ root: wrap/, "표 끝 칸이 보이게 된 때");
  assert.match(body, /new ResizeObserver\(measure\)/, "크기 바뀜");
  for (const off of ['removeEventListener("scroll", onScroll)', 'removeEventListener("scrollend", measure)', "sizes.disconnect()", "ends.disconnect()", "cancelAnimationFrame(frame)"]) assert.ok(body.includes(off), `정리: ${off}`);
  assert.doesNotMatch(body, /dataset\.end = String\(!over/, "옛 한 줄 판정 없음");
});
