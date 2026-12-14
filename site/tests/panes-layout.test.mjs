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

test("폭 기준 768 · 1024 · 1440 · 1680 이 부품과 CSS 에서 같다", () => {
  assert.match(panes, /PANES_BP = \{ tablet: 768, landscape: 1024, pc: 1440, wide: 1680 \}/);
  for (const query of ["(max-width: 1023px)", "(max-width: 767px)", "(min-width: 768px) and (max-width: 1023px)", "(min-width: 1024px)", "(min-width: 1024px) and (max-width: 1679px)", "(min-width: 1440px)", "(min-width: 1680px)", "(min-width: 1440px) and (max-width: 1679px)"]) {
    assert.ok(lyCss.includes(`@media ${query}`), `배치 CSS 에 ${query}`);
  }
});

test("앱 틀: 태블릿 세로·가로(768–1439)는 아이콘 줄, PC 1440 부터 13줄", () => {
  assert.ok(shell.includes("@media (max-width: 1439px) {\n  .sh-main { margin-left: var(--rail-w); }"), "1439 까지 아이콘 줄");
  assert.ok(!/\((?:max-width: 1279px|min-width: 1280px)\)/.test(shell), "옛 1280 경계 없음");
  assert.ok(shell.includes("@media (min-width: 1440px) and (max-height: 930px)"), "PC 13줄 촘촘(높이 930 이하 — 821~930 에서 러닝 사전이 나 칸 밑에 깔리지 않게)");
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

test("토스트는 아래 고정 막대(--dock-h) · 하단바 · 안전 영역 위에 뜬다 — 겹침 0", async () => {
  const ui = await read("styles/ui.css");
  for (const css of [ds, ui]) {
    assert.match(css, /toasts \{ position: fixed; left: 50%; bottom: calc\([^;]*var\(--dock-h, 0px\)/, "넓은 화면도 막대 위");
    assert.match(css, /toasts \{ bottom: calc\(var\(--tabs-h\) \+ var\(--dock-h, 0px\) \+ env\(safe-area-inset-bottom, 0px\)/, "폰: 하단바 + 막대 + 안전 영역 위");
    assert.match(css, /html\[data-robom-app\] \.(ds|ui)-toasts \{ bottom: calc\(var\(--dock-h, 0px\)/, "앱 안: 막대 위");
  }
  assert.match(panes, /useDockHeight\(trayRef/, "서랍 시트가 막대 높이를 알린다");
});

test("창 닫기(✕) 누르는 곳 44px 이상", async () => {
  const ui = await read("styles/ui.css");
  assert.match(ui, /\.ui-modal-close \{[^}]*width: var\(--tap\); height: var\(--tap\)/);
});

test("PC 1440 기본 본문 = .sh-page 안쪽 1,120(1,192 − 72) · 1,080 은 3단 본문만", () => {
  assert.match(shell, /\.sh-page \{[^}]*max-width: 1192px;[^}]*padding: 28px 36px 72px;/, "틀 1,192 − 안쪽 36 × 2");
  const pc = lyCss.slice(lyCss.indexOf("@media (min-width: 1440px) {"));
  const pcLy = pc.slice(0, pc.indexOf("}\n}") + 3);
  assert.match(pcLy, /\.ly \{ width: 100%; margin-inline: auto; \}/);
  assert.doesNotMatch(pcLy, /max-width/, "1440 기본 .ly 는 본문을 따로 줄이지 않는다(곁칸 서랍은 본문 위로)");
  assert.match(lyCss, /--ly-body-max: 1080px/);
  for (const rule of [".ly--aside { grid-template-columns", ".ly--rail1440.ly--aside { grid-template-columns"]) {
    const at = lyCss.indexOf(rule);
    assert.ok(at > 0 && lyCss.slice(at, lyCss.indexOf("}", at)).includes("max-width: calc(var(--ly-body-max) + var(--ly-gap3) + var(--ly-aside-w))"), `3단 ${rule}`);
  }
});

test("줄임 동작에서도 틀 상자(메뉴 · 본문 틀 · 본문)는 전환 없이 바로 바뀐다 — 3단 · 플랜 옵션 폭이 옛 값에 남지 않게", async () => {
  const base = await read("styles/base.css");
  assert.match(base, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{[^}]*transition-duration: 0s !important/, "모든 칸 전환 0s(#292 뿌리 고침) — 틀 상자 따로 끄는 줄도 그대로 지킴");
  assert.ok(shell.includes("@media (prefers-reduced-motion: reduce) { .sh-side, .sh-main, .sh-page { transition: none; } }"));
});

test("플랜 옵션: 1440–1679 에서 아이콘 줄 + 3단, 다른 화면은 13줄 + 곁칸 서랍", () => {
  assert.match(panes, /compactRailFrom1440 && "ly--rail1440"/);
  assert.ok(shell.includes("@media (min-width: 1440px) and (max-width: 1679px) {\n  html:has(.ly--rail1440) .sh-main { margin-left: var(--rail-w); }"));
  assert.match(lyCss, /:root:has\(\.ly--rail1440\.ly--aside\) \{ --frame-right:/);
});
