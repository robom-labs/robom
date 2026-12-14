// PC 왼쪽 메뉴: 38 촘촘은 마우스(pointer: fine)만, 손가락 화면(pointer: coarse)은 줄 44 + 넘치면 [더보기](총괄 결정 12/12).
// 화면 재기는 scripts/e2e-page-frame.mjs ⑥(1440 · coarse · 높이 900·1000·1200 넘침 0 · 겹침 0 · 글자 맞춤 1440×900 coarse).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const src = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("촘촘 간격(높이 930·1000 이하)은 pointer: fine 에서만, 손가락 화면 줄은 44 그대로", async () => {
  const shell = await src("styles/shell.css");
  const heights = [...shell.matchAll(/@media \(min-width: \d+px\) and \(max-height: (\d+)px\)([^{]*)\{/g)].filter((m) => ["930", "1000"].includes(m[1]));
  assert.equal(heights.length, 2, "930·1000 두 곳");
  for (const m of heights) assert.match(m[2], /and \(pointer: fine\)/, `${m[1]}: pointer fine`);
  const dense = shell.slice(shell.indexOf("(max-height: 930px)"), shell.indexOf("\n}", shell.indexOf("(max-height: 930px)")));
  assert.match(dense, /\.sh-it \{ height: 38px; \}/);
  assert.doesNotMatch(shell, /\(pointer: coarse\)[^{]*\{[^}]*\.sh-it \{ height: 38px/, "손가락 화면에 38 없음");
});

test("[더보기]: 메뉴 안 버튼 · 접근성 이름 · aria-expanded · aria-controls · 지금 쪽이 접히면 펼침", async () => {
  const shell = await src("components/shell/AppShell.tsx");
  assert.match(shell, /<div className="sh-scroll" id="sh-scroll">/);
  assert.match(shell, /<SideFold \/>\n {8}<\/div>\n {8}<div className="sh-sfoot">/, "목록 맨 끝(나 칸 앞)");
  const fold = await src("components/shell/SideFold.tsx");
  assert.match(fold, /type="button"/);
  assert.match(fold, /aria-expanded=\{opened\}/);
  assert.match(fold, /aria-controls="sh-scroll"/);
  assert.match(fold, /aria-label=\{opened \? "메뉴 접기" : `메뉴 \$\{folded\}줄 더보기`\}/);
  assert.match(fold, /matchMedia\("\(pointer: coarse\)"\)/);
  assert.match(fold, /new ResizeObserver/);
  const logic = await src("components/shell/side-fold.ts");
  assert.match(logic, /if \(!coarse \|\| !wide \|\| scroll\.scrollHeight - room <= scroll\.clientHeight\) \{\n {4}button\.hidden = true;/, "마우스·아이콘 줄·넉넉하면 접지 않음");
  assert.doesNotMatch(logic.slice(0, logic.indexOf("const room")), /button\.hidden = true/, "다시 잴 때 버튼을 숨겼다 보이지 않음(초점 지킴)");
  assert.match(logic, /const opened = open \?\? items\.slice\(items\.length - folded\)\.some\(\(el\) => el\.hasAttribute\("aria-current"\)\)/, "지금 쪽이 접힌 줄이면 펼침");
  const css = await src("styles/shell.css");
  assert.match(css, /\.sh-fold\[hidden\], \.sh-scroll \[data-fold\] \{ display: none; \}/);
  assert.match(css, /\.sh-side\[data-open\] \{ overflow-y: auto; \}/);
  // 줄임 동작(base.css 모든 칸 0.01ms 전환)에서도 접기 계산이 바로 바뀐 값을 재게: 목록 · 묶음은 전환 없음(e2e-page-frame ⑥ 다시 접기).
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce) { .sh-scroll, .sh-grp { transition: none; } }"), "목록 · 묶음 전환 없음");
});
