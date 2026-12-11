// ⑱-15 배치 틀(판 Layout): 폭 기준이 부품(PANES_BP) · 배치 CSS(.ly) · 앱 틀(shell.css) 세 곳에서 같은지,
// 곁칸을 한 번만 그리는지, 배치 CSS 가 토큰만 쓰는지. 진짜 브라우저 확인(11개 크기 메뉴 · 가운데 · 겹침)은 scripts/e2e-page-frame.mjs ④.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const panes = await read("components/ui/ds/Panes.tsx");
const ds = await read("styles/ds.css");
const shell = await read("styles/shell.css");
const lyCss = ds.slice(ds.indexOf("/* ── 배치 틀 Panes"));

test("폭 기준 768 · 1024 · 1440 이 부품과 CSS 에서 같다", () => {
  assert.match(panes, /PANES_BP = \{ tablet: 768, landscape: 1024, pc: 1440 \}/);
  for (const query of ["(max-width: 1023px)", "(max-width: 767px)", "(min-width: 768px) and (max-width: 1023px)", "(min-width: 1024px)", "(min-width: 1024px) and (max-width: 1439px)", "(min-width: 1440px)"]) {
    assert.ok(lyCss.includes(`@media ${query}`), `배치 CSS 에 ${query}`);
  }
});

test("앱 틀: 태블릿 세로·가로(768–1439)는 아이콘 줄, PC 1440 부터 13줄", () => {
  assert.ok(shell.includes("@media (max-width: 1439px) {\n  .sh-main { margin-left: var(--rail-w); }"), "1439 까지 아이콘 줄");
  assert.ok(!/\((?:max-width: 1279px|min-width: 1280px)\)/.test(shell), "옛 1280 경계 없음");
  assert.ok(shell.includes("@media (min-width: 1440px) and (max-height: 820px)"), "PC 13줄 촘촘(높이 820 이하)");
});

test("곁칸은 한 번만 그린다(폭마다 두 벌 없음) · 열린 동안 뒤로 = 닫기", () => {
  assert.equal(panes.split("<aside").length - 1, 1);
  assert.match(panes, /useBackClose\(showAside, closeAside\)/);
});

test("배치 CSS 는 토큰만: px 글자 · 날 색 0", () => {
  const body = lyCss.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(body, /font-size:\s*\d/);
  assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
