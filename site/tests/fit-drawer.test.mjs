// 훈련 고르기 폭별 자세히 자리: 1024~1439 는 늘 보이는 옆 칸(60:40), 1440~1679 는 칸을 누르면 여는 오른쪽 서랍(304),
// 1680~ 는 표가 본문을 다 쓰고 자세히는 훈련 화면 곁칸(304) 위쪽에 늘 보임(createPortal).
// CSS · 소스 글을 읽어 경계를 붙잡아 둬요(나중에 고치다 1440~1679 에 늘 열린 칸이 몰래 돌아오지 않게). 실제 화면은 e2e-page-train(CI).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const css = await readFile(new URL("../components/train/fit/fit.css", import.meta.url), "utf8");
const picker = await readFile(new URL("../components/train/fit/FitPicker.tsx", import.meta.url), "utf8");
const famous = await readFile(new URL("../components/train/fit/FamousRow.tsx", import.meta.url), "utf8");
const BAND = "(min-width: 1440px) and (max-width: 1679px)";

/** 맨 위 규칙들: { media: 조건 | null, selector, body } (중괄호 짝 맞춤, 주석 뺌). */
function rules(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const walk = (chunk, media) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf("{", i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (depth && j < chunk.length) { if (chunk[j] === "{") depth += 1; else if (chunk[j] === "}") depth -= 1; j += 1; }
      const body = chunk.slice(open + 1, j - 1);
      if (head.startsWith("@media")) walk(body, head.slice(6).trim());
      else if (!head.startsWith("@keyframes")) out.push({ media, selector: head, body });
      i = j;
    }
  };
  walk(text, null);
  return out;
}
const RULES = rules(css);

/** 이 폭에서 맞는 화면 폭 조건인가(min/max-width 만 · 다른 조건이 있으면 맞지 않음으로). */
function applies(media, width) {
  if (media == null) return true;
  const parts = media.split(/\s+and\s+/);
  return parts.every((part) => {
    const m = part.match(/^\((min|max)-width:\s*(\d+)px\)$/);
    if (!m) return false;
    return m[1] === "min" ? width >= Number(m[2]) : width <= Number(m[2]);
  });
}
/** 소스 순서로 마지막에 이긴 값(같은 선택자 · 같은 속성). */
function lastValue(selector, prop, width) {
  let value = null;
  for (const rule of RULES) {
    if (!applies(rule.media, width)) continue;
    if (!rule.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    const m = rule.body.match(new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+)`));
    if (m) value = m[1].trim();
  }
  return value;
}

test("자세히 옆 칸(본문 안): 1024~1439 만 늘 보임, 1440~1679 는 서랍 · 1680~ 는 곁칸이라 숨김", () => {
  const expect = { 768: "none", 1023: "none", 1024: "block", 1280: "block", 1439: "block", 1440: "none", 1600: "none", 1679: "none", 1680: "none", 1920: "none" };
  for (const [width, display] of Object.entries(expect)) assert.equal(lastValue(".fp-side", "display", Number(width)), display, `${width}: .fp-side`);
  // 1440~ 표는 한 칸(본문을 다 씀), 1024~1439 는 60 : 40.
  for (const width of [1440, 1679, 1680, 1920]) assert.equal(lastValue(".fp-body", "grid-template-columns", width), "minmax(0, 1fr)", `${width}: 표 한 칸`);
  for (const width of [1024, 1280, 1439]) assert.equal(lastValue(".fp-body", "grid-template-columns", width), "minmax(0, 3fr) minmax(0, 2fr)", `${width}: 60 : 40`);
});

test("서랍: 폭 304 · 오른쪽에 붙음 · 열리면 고르기가 서랍 폭 + 16 만큼 비켜요", () => {
  assert.equal(lastValue(".fp", "--fp-drawer-w", 1440), "304px");
  assert.equal(lastValue(".fp-drawer", "width", 1440), "var(--fp-drawer-w)");
  assert.equal(lastValue(".fp-drawer", "position", 1440), "fixed");
  assert.equal(lastValue(".fp-drawer", "right", 1440), "0");
  for (const width of [1440, 1679]) assert.equal(lastValue(".fp[data-drawer]", "padding-right", width), "calc(var(--fp-drawer-w) + 16px)", `${width}: 비킴`);
  for (const width of [1280, 1680]) assert.equal(lastValue(".fp[data-drawer]", "padding-right", width), null, `${width}: 서랍 폭 아님`);
  // 닫기 단추 44px · 글자 색은 --c-text-3 쓰지 않음.
  assert.equal(lastValue(".fp-drawer-x", "width", 1440), "44px");
  assert.equal(lastValue(".fp-drawer-x", "height", 1440), "44px");
  for (const rule of RULES.filter((r) => r.selector.includes("fp-drawer"))) assert.doesNotMatch(rule.body, /--c-text-3/, rule.selector);
});

test("주 버튼 하나: 서랍이 열리면 뒤의 [오늘 N분] 은 숨기고, 훈련법 창 규칙도 그대로", () => {
  for (const width of [1440, 1679]) assert.equal(lastValue(".fp[data-drawer] .fp-dock .ui-btn--primary", "visibility", width), "hidden", `${width}`);
  assert.equal(lastValue(":root:has(dialog.tr-sheet[open]) .fp .ui-btn--primary", "visibility", 1440), "hidden");
  // 옆 자세히가 늘 보이는 폭에서만 [오늘 N분]이 보조.
  assert.match(picker, /todayButton\(side \? "secondary" : "primary"\)/);
  assert.match(picker, /const side = wide && !band;/);
});

test("서랍 미끄러짐은 움직임 줄이기를 따라요", () => {
  const anim = RULES.filter((r) => r.selector === ".fp-drawer" && /animation\s*:/.test(r.body));
  assert.equal(anim.length, 1);
  assert.equal(anim[0].media, "(prefers-reduced-motion: no-preference)");
});

test("움직임 줄이기: 서랍이 열릴 때 비키는 칸 · 숨기는 버튼은 전환 없이 바로(공용 0.01ms 전환 때문에 첫 프레임이 옛 값 · CI b4r~b10c)", async () => {
  // 공용 규칙이 그대로일 때만 필요한 줄이에요 — 그 규칙이 바뀌면 이 시험이 알려 줘요.
  const base = await readFile(new URL("../styles/base.css", import.meta.url), "utf8");
  assert.match(base, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{[^}]*transition-duration: \.01ms !important;/, "공용 규칙: 모든 요소에 0.01ms 전환");
  const off = RULES.filter((r) => r.media === "(prefers-reduced-motion: reduce)" && /transition\s*:\s*none/.test(r.body));
  const selectors = off.flatMap((r) => r.selector.split(",").map((part) => part.trim()));
  assert.ok(selectors.includes(".fp"), "비키는 칸(.fp · padding-right)");
  assert.ok(selectors.includes(".fp-dock .ui-btn--primary"), "숨기는 버튼(visibility)");
});

test("FitPicker: JS 경계 = CSS 경계 · 칸(유명 훈련 포함)을 누르면 열림 · 닫기(✕ · Esc · 뒤로) · 이름 · 초점", () => {
  assert.ok(RULES.some((r) => r.media === BAND), "CSS 1440~1679 조건");
  assert.ok(picker.includes(`const DRAWER_QUERY = "${BAND}";`), "JS 1440~1679 조건");
  assert.match(picker, /useWide\(DRAWER_QUERY\)/);
  // 처음엔 닫힘(useState(false)), 고른 것이 있어야 보임.
  assert.match(picker, /const \[drawer, setDrawer\] = useState\(false\);/);
  assert.match(picker, /const drawerShown = band && drawer && !easy && sel != null && detail != null;/);
  assert.match(picker, /else if \(band\) \{ opener\.current = from; setDrawer\(true\); \}/);
  assert.match(picker, /pickCell\(row, cell, column, event\.currentTarget\)/);
  assert.match(famous, /card\.workout\.name, event\.currentTarget\)/);
  assert.match(picker, /role="dialog" aria-labelledby=\{HEADING\.drawer\}/);
  assert.match(picker, /<h2 id=\{HEADING\.drawer\}>/);
  assert.match(picker, /aria-label="닫기"/);
  assert.match(picker, /useBackClose\(drawerShown, closeDrawer\)/);
  assert.match(picker, /event\.key !== "Escape"/);
  assert.match(picker, /closeRef\.current\?\.focus\(\)/);
  assert.match(picker, /opener\.current\.focus\(\)/);
});

test("1680~ 곁칸 자세히: 1680 경계 하나 · 자리가 있을 때만 그 안에 하나 · 서랍과 같은 304 모양(떠 있지 않음) · 주 버튼 하나", () => {
  const COL = "(min-width: 1680px)";
  const col = RULES.filter((r) => r.media === COL);
  assert.deepEqual(col.map((r) => r.selector).sort(), [".fp-body", ".fp-side"], "1680~ 규칙은 표 한 칸 · 본문 안 자세히 숨김만");
  // 넓히는 다른 경계(1600 · 1700 …)가 없음.
  for (const rule of RULES) if (rule.media && /min-width/.test(rule.media)) assert.match(rule.media, /\((min|max)-width: (360|768|1024|1440|1680)px\)|\(max-width: (359|767|1023|1679)px\)/, rule.media);
  // 자세히는 자리(TrainScreen 곁칸 · 1680~ 에만 생김)가 있으면 그 안에만: 본문 안 옆 칸은 그리지 않음(같은 상태 하나).
  assert.match(picker, /import \{ createPortal \} from "react-dom";/);
  assert.match(picker, /const slot = phone\.slot;/);
  assert.match(picker, /\{!slot && <aside className="fp-side" aria-labelledby=\{HEADING\.side\}>\{detailNode\("side"\)\}<\/aside>\}/);
  assert.match(picker, /\{slot && !easy && detail && createPortal\(\s*<aside className="fp fp-col" aria-labelledby=\{HEADING\.col\}>/);
  assert.match(picker, /<h2 id=\{HEADING\.col\}>\{detail\.title\}<\/h2>/);
  assert.match(picker, /\{detailNode\("col"\)\}\s*<\/aside>,\s*slot,\s*\)\}/);
  assert.equal(picker.match(/detailNode\("col"\)/g).length, 1);
  assert.match(picker, /hideTitle=\{where !== "side"\}/, "곁칸 · 서랍은 머리가 제목");
  // 서랍과 같은 안쪽 여백 · 머리 글자 크기 · 칸 안(고정 · 서랍 움직임 없음).
  assert.equal(lastValue(".fp-col", "padding", 1680), lastValue(".fp-drawer", "padding", 1440));
  assert.equal(lastValue(".fp-col", "gap", 1680), lastValue(".fp-drawer", "gap", 1440));
  assert.equal(lastValue(".fp-col-head", "min-height", 1680), lastValue(".fp-drawer-head", "min-height", 1440));
  assert.equal(lastValue(".fp-col-head h2", "font-size", 1680), lastValue(".fp-drawer-head h2", "font-size", 1440));
  assert.equal(lastValue(".fp-col", "position", 1680), null);
  assert.equal(lastValue(".fp-col", "animation", 1680), null);
  // 주 버튼: 1680~ 도 [오늘 N분]은 보조(side = wide && !band), 코랄은 곁칸 자세히의 [넣기] 하나.
  for (const width of [1680, 1920]) assert.equal(lastValue(".fp[data-drawer] .fp-dock .ui-btn--primary", "visibility", width), null, `${width}`);
});

test("1679 아래는 그대로: 서랍 · 60:40 · 시트 규칙이 1680 규칙에 섞이지 않음", () => {
  for (const width of [1024, 1280, 1439]) assert.equal(lastValue(".fp-side", "position", width), "sticky", `${width}`);
  assert.equal(lastValue(".fp-side", "padding", 1280), "24px");
  for (const width of [1440, 1679]) {
    assert.equal(lastValue(".fp-side", "display", width), "none");
    assert.equal(lastValue(".fp-drawer", "position", width), "fixed");
  }
  // 서랍 · 시트 · 옆 칸의 그림 규칙은 1680 블록과 따로(서랍은 떠 있고, 곁칸 자세히는 칸 안).
  assert.equal(lastValue(".fp-drawer", "width", 1600), "var(--fp-drawer-w)");
  assert.equal(lastValue(".fp-drawer-head h2", "font-size", 1600), "var(--fs-subtitle)");
  assert.match(picker, /if \(!wide\) setSheet\("detail"\);\s*else if \(band\) \{ opener\.current = from; setDrawer\(true\); \}/);
});
