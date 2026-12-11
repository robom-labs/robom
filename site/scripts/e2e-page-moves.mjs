// 사전 "동작" 칸 · 동작 쪽 · 루틴 고치기(⑱-17 · ⑱-15) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 1) 구운 쪽: /dict/moves/ · 동작 쪽 60 · /dict/routines/ (하이드레이션 스크립트 포함).
// 2) 11폭(320 · 360 · 390 · 430 · 768 · 800 · 820 · 1024 · 1180 · 1280 · 1440)에서 동작 칸 · 동작 쪽 · 루틴 고치기(줄 하나 펼침)마다
//    글자 맞춤(fitcheck: 잘림 · 꺾임 · 넘침 · 겹침 · 덮임 · 작은 글자) 0 · 가로 넘침 0 · 칩/단추 글자 가운데(1px) · 폰 누르는 곳 44 · 칸 수(폰 1 · 태블릿 2 · PC 3).
// 3) 거르기(근육) → 옆 칸 자세히 → 더 어렵게 / 더 쉽게 링크가 서로 오감 · 폰은 카드 → 동작 쪽 · 거르기 단추.
// 4) 루틴 열기 → 키보드로 순서 바꾸기(손잡이 · 스페이스 · ↓ · 스페이스) → 새로고침 뒤 남음 → ± 로 전체 시간 바뀜 → [동작 더하기](시트 · PC 옆 칸) → [원래대로].
// 5) 콘솔 오류 0. BROWSER=webkit 로 웹킷. E2E_MOVES_PORT(기본 5163).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

register("../tests/support/ts-resolve.mjs", import.meta.url);
const M = await import("../lib/moves/index.ts");

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(siteRoot, "dist", "static");
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_MOVES_PORT ?? 5163);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const fitSource = readFileSync(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const WIDTHS = [[320, 700], [360, 800], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900]];
const MY_KEY = "robom:routines:v1";

// ── 1) 구운 쪽 ──
if (!externalBase) {
  const pages = ["dict/moves", ...M.MOVES.map((move) => `dict/moves/${move.id}`), "dict/routines"];
  for (const page of pages) {
    const file = join(staticDir, page, "index.html");
    assert.ok(existsSync(file), `${file} 없음 — 빌드 · 프리렌더 먼저`);
    const html = readFileSync(file, "utf8");
    assert.match(html, /<script id="_R_">import\("\/assets\//, `${page}: 하이드레이션`);
    assert.doesNotMatch(html, /화면을 못 그렸어요/, `${page}: 오류 화면으로 구워짐`);
  }
  for (const move of M.MOVES) assert.ok(readFileSync(join(staticDir, "dict/moves", move.id, "index.html"), "utf8").includes(`<h1 id="page-title">${move.name}</h1>`), `${move.id}: 제목`);
  console.log(`구운 쪽: 동작 칸 1 + 동작 ${M.MOVES.length} + 루틴 1`);
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];

async function open({ width = 390, height = 844 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await stubKmaWeather(context);
  await context.addInitScript((value) => { window.__robomAuthMock = value; }, { signedIn: false });
  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${page.url()}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  return { context, page };
}
async function settle(page) {
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 20_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready);
}
async function go(page, path) {
  if (page.url().startsWith(baseUrl)) await settle(page);
  await page.goto(`${baseUrl}${path}`, { waitUntil: "load" });
  await settle(page);
}
const movesReady = (page) => page.locator(".mv-wrap[data-ready]").first().waitFor();
const routinesReady = (page) => page.locator(".rt-wrap[data-ready]").waitFor();

/** 화면 검사: fitcheck(main) 0 · 가로 넘침 0 · 칩/단추 글자 가운데 · 폰 누르는 곳 44. */
async function screenCheck(page, where, { phone }) {
  // 맨 위에서 재요(붙어 있는 루틴 머리줄이 스크롤된 줄 위에 뜬 것을 겹침으로 세지 않게 — 쪽 전체 fitcheck 와 같은 자리).
  await page.evaluate(() => window.scrollTo(0, 0));
  const issues = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); return window.__fitcheck(document.querySelector("main")); }, fitSource);
  assert.deepEqual(issues.map((issue) => `${issue.kind} ${issue.text ?? ""} @ ${issue.at}${issue.with ? ` / ${issue.with}` : ""}`), [], `${where}: fitcheck`);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  // 넘치면 어느 요소가 오른쪽으로 나갔는지 함께 적어요(조건은 그대로 0).
  const sticking = over > 0 ? await page.evaluate(() => [...document.querySelectorAll("body *")]
    .filter((el) => el.getClientRects().length)
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.right > window.innerWidth + 0.5)
    .map(({ el, box }) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).trim().replace(/\s+/g, ".")} x=${Math.round(box.left)}~${Math.round(box.right)} "${(el.textContent || "").trim().slice(0, 16)}"`)
    .slice(0, 12)) : [];
  assert.ok(over <= 0, `${where}: 가로 넘침 ${over}px ${sticking.join(" | ")}`);
  const offCenter = await page.evaluate(() => [...document.querySelectorAll("main :is(.ds-tchip, .mv-tag, .mv-dose-k, .mv-alt-k, .rt-group, .rt-step-v, .mv-filter-btn, .dict-switch .ds-tab, .mv-badge)")]
    .filter((el) => el.getClientRects().length && el.textContent.trim())
    .map((el) => {
      const box = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      const dx = Math.abs((text.left + text.right) / 2 - (box.left + box.right) / 2);
      const dy = Math.abs((text.top + text.bottom) / 2 - (box.top + box.bottom) / 2);
      return { name: `${el.className} "${el.textContent.trim().slice(0, 12)}"`, dx, dy };
    })
    .filter(({ dx, dy }) => dx > 1 || dy > 1)
    .map(({ name, dx, dy }) => `${name} dx=${dx.toFixed(1)} dy=${dy.toFixed(1)}`));
  assert.deepEqual(offCenter, [], `${where}: 글자 가운데`);
  if (phone) {
    const small = await page.evaluate(() => [...document.querySelectorAll("main a, main button, main input, main summary")]
      .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && !el.closest(".sr-only"))
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && (box.height < 43.5 || box.width < 43.5))
      .map(({ el, box }) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 16)}" ${Math.round(box.width)}×${Math.round(box.height)}`));
    assert.deepEqual(small, [], `${where}: 44 미만 누르는 곳`);
  }
}
/** 동작 칸의 보이는 칸 수(거르기 · 목록 · 자세히). */
const columns = (page) => page.evaluate(() => [".mv-side .mv-filters", ".mv-main", ".mv-pane"].filter((sel) => { const el = document.querySelector(sel); return el && el.getClientRects().length; }).length);
const names = (page) => page.locator(".rt-list .rt-row-name").allInnerTexts();

// ── 2) 11폭 화면 검사 ──
let checked = 0;
for (const [width, height] of WIDTHS) {
  const phone = width < 768;
  const { context, page } = await open({ width, height });
  // 동작 칸
  await go(page, "/dict/moves/");
  await movesReady(page);
  assert.equal(await page.locator(".mv-main .mv-card").count(), M.MOVES.length, `${width}: 동작 ${M.MOVES.length}개`);
  const cols = await columns(page);
  // 폰 = 목록 하나(거르기는 단추로) · 태블릿 = 목록 + 자세히 · PC(1440) = 거르기 · 목록 · 자세히
  assert.equal(cols, width >= 1440 ? 3 : width >= 768 ? 2 : 1, `${width}: 칸 수 ${cols}`);
  await screenCheck(page, `${width} 동작 칸`, { phone });
  if (width < 1440) {
    await page.locator(".mv-filter-btn").click();
    await page.locator(".mv-filters[data-open]").waitFor();
    await screenCheck(page, `${width} 동작 칸 · 거르기 펼침`, { phone });
  }
  // 동작 쪽(그림 있음 · 없음)
  for (const id of ["squat", "bulgarian-split-squat", "a-skip"]) {
    await go(page, `/dict/moves/${id}/`);
    await screenCheck(page, `${width} 동작 쪽 ${id}`, { phone });
  }
  // 루틴 고치기(가장 긴 이름이 든 루틴, 줄 하나 펼침)
  await go(page, "/dict/routines/?r=cooldown-long-15");
  await routinesReady(page);
  await page.locator(".rt-list .rt-row").first().waitFor();
  assert.equal(await page.locator(".rt-pick").isVisible(), !phone, `${width}: 폰은 목록 대신 고치기`);
  await page.locator(".rt-row-main").first().click();
  await page.locator(".rt-row-edit").waitFor();
  await screenCheck(page, `${width} 루틴 고치기`, { phone });
  await go(page, "/dict/routines/");
  await routinesReady(page);
  await screenCheck(page, `${width} 루틴 목록`, { phone });
  checked += 1;
  await context.close();
}
console.log(`11폭 화면 검사: ${checked}폭 × 7화면 · fitcheck 0 · 넘침 0 · 글자 가운데 · 폰 44`);

// ── 3) 거르기 → 자세히 → 쉽게/어렵게 ──
{
  const { context, page } = await open({ width: 1440, height: 900 });
  await go(page, "/dict/moves/");
  await movesReady(page);
  await page.locator(".mv-filters .ds-tchip", { hasText: "큰 엉덩이" }).click();
  const expected = M.filterMoves(M.MOVES, { muscle: "gmax" });
  await page.waitForFunction((n) => document.querySelectorAll(".mv-main .mv-card").length === n, expected.length);
  assert.match(page.url(), /mu=gmax/, "거르기가 주소에");
  await page.locator(".mv-groups .ds-tchip", { hasText: "근력" }).click();
  const both = M.filterMoves(M.MOVES, { muscle: "gmax", group: "strength" });
  await page.waitForFunction((n) => document.querySelectorAll(".mv-main .mv-card").length === n, both.length);
  // 카드 → 옆 칸 자세히(쪽 이동 없음)
  await page.locator('.mv-main a.mv-card[href="/dict/moves/bridge/"]').click();
  await page.locator('.mv-pane [data-move="bridge"]').waitFor();
  assert.match(page.url(), /\/dict\/moves\/\?.*id=bridge/, "옆 칸 · 주소 id");
  assert.equal(await page.locator('.mv-main a.mv-card[aria-current="true"]').getAttribute("href"), "/dict/moves/bridge/");
  // 새로고침해도 거르기 · 고른 동작이 남음
  await page.reload();
  await settle(page);
  await page.locator('.mv-pane [data-move="bridge"]').waitFor();
  assert.equal(await page.locator(".mv-main .mv-card").count(), both.length, "새로고침 뒤 거르기");
  // 더 어렵게 → 한 발 브리지 → 더 쉽게 → 브리지
  await page.locator('.mv-pane a[data-alt="harder"]').click();
  await page.waitForURL(/\/dict\/moves\/single-leg-bridge\/$/);
  await settle(page);
  assert.equal(await page.locator("h1").innerText(), M.moveOf("single-leg-bridge").name);
  await page.locator('a[data-alt="easier"]').click();
  await page.waitForURL(/\/dict\/moves\/bridge\/$/);
  await settle(page);
  assert.equal(await page.locator("h1").innerText(), M.moveOf("bridge").name);
  // 이 동작이 든 루틴 → 루틴 쪽에서 열림
  const inRoutine = M.routinesWith("bridge")[0];
  await page.locator(`.mv-in a[href="/dict/routines/?r=${inRoutine.id}"]`).click();
  await page.waitForURL(/\/dict\/routines\/\?r=/);
  await settle(page);
  await routinesReady(page);
  assert.equal(await page.locator(".rt-name").innerText(), inRoutine.name, "루틴이 열림");
  await context.close();
}
{
  // 폰: 거르기 단추 → 칩 · 카드 → 동작 쪽
  const { context, page } = await open({ width: 390, height: 844 });
  await go(page, "/dict/moves/");
  await movesReady(page);
  assert.equal(await page.locator(".mv-filters").isVisible(), false, "폰은 거르기 접힘");
  await page.locator(".mv-filter-btn").click();
  await page.locator(".mv-filters .ds-tchip", { hasText: "폼롤러" }).click();
  const foam = M.filterMoves(M.MOVES, { gear: "foam" });
  await page.waitForFunction((n) => document.querySelectorAll(".mv-main .mv-card").length === n, foam.length);
  assert.equal(await page.locator(".mv-filter-btn .mv-badge").innerText(), "1");
  await page.locator(".mv-main a.mv-card").first().click();
  await page.waitForURL(new RegExp(`/dict/moves/${foam[0].id}/$`));
  await context.close();
}
console.log("거르기 → 자세히 → 더 어렵게 / 더 쉽게 서로 링크 · 새로고침 뒤 남음 · 폰 카드 → 동작 쪽: 통과");

// ── 4) 루틴 고치기: 키보드 순서 바꾸기 → 새로고침 → ± → 더하기 → 원래대로 ──
{
  const { context, page } = await open({ width: 390, height: 844 });
  const base = M.routineOf("warmup-easy-5");
  const baseNames = base.moves.map((ref) => M.moveOf(ref.moveId).name);
  await go(page, "/dict/routines/");
  await routinesReady(page);
  await page.locator(`a.rt-card[href="/dict/routines/?r=${base.id}"]`).click();
  await page.locator(".rt-list .rt-row").first().waitFor();
  assert.deepEqual(await names(page), baseNames, "원본 순서");
  assert.equal(await page.locator(".rt-total-v").innerText(), M.clock(M.routineSeconds(base.moves)));
  // 키보드: 첫 손잡이 → 스페이스 → ↓ → 스페이스
  await page.locator(".rt-list .drag-handle").first().focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  const swapped = [baseNames[1], baseNames[0], ...baseNames.slice(2)];
  await page.waitForFunction((want) => JSON.stringify([...document.querySelectorAll(".rt-list .rt-row-name")].map((el) => el.textContent)) === JSON.stringify(want), swapped);
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), MY_KEY);
  assert.equal(stored.routines[0].id, `my-${base.id}`, "내 루틴으로 기기에");
  assert.equal(stored.routines[0].moves[0].moveId, base.moves[1].moveId);
  // 다시 열어도 남음(주소로 다시 읽기 — 새로고침과 같고, 뒤로 = 닫기 칸이 섞이지 않게 새 칸으로)
  await go(page, `/dict/routines/?r=${base.id}`);
  await routinesReady(page);
  await page.locator(".rt-list .rt-row").first().waitFor();
  assert.deepEqual(await names(page), swapped, "새로고침 뒤 순서");
  assert.equal(await page.locator(".rt-saved").count(), 1, "내 루틴 표시");
  // ± : 첫 줄 세트 늘리기 → 전체 시간이 늘어요
  const before = Number(await page.locator(".rt-total-v").getAttribute("data-sec"));
  await page.locator(".rt-row-main").first().click();
  await page.locator('.rt-row-edit button[aria-label="세트 늘리기"]').click();
  await page.waitForFunction((sec) => Number(document.querySelector(".rt-total-v").dataset.sec) > sec, before);
  // [동작 더하기] 시트 → ＋ 하나
  const count = await page.locator(".rt-list .rt-row").count();
  await page.locator(".rt-foot button", { hasText: "동작 더하기" }).click();
  await page.locator("dialog.rt-sheet[open] .mv-add").first().click();
  await page.waitForFunction((n) => document.querySelectorAll(".rt-list .rt-row").length === n, count + 1);
  assert.equal(await page.locator("dialog.rt-sheet[open]").count(), 0, "넣으면 시트 닫힘");
  // [원래대로]
  await page.locator(".rt-reset").click();
  await page.waitForFunction((want) => JSON.stringify([...document.querySelectorAll(".rt-list .rt-row-name")].map((el) => el.textContent)) === JSON.stringify(want), baseNames);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), MY_KEY), null, "원래대로 = 내 루틴 지움");
  assert.equal(await page.locator(".rt-reset").count(), 0);
  // 폰 뒤로 = 루틴 목록(쪽을 떠나지 않음)
  await page.goBack();
  await page.locator(".rt-pick").waitFor({ state: "visible" });
  assert.match(page.url(), /\/dict\/routines\/$/);
  await context.close();
}
{
  // PC: [동작 더하기] = 옆 칸, 카드 ＋ 로 넣기
  const { context, page } = await open({ width: 1440, height: 900 });
  await go(page, "/dict/routines/?r=strength-core-10");
  await routinesReady(page);
  await page.locator(".rt-list .rt-row").first().waitFor();
  const count = await page.locator(".rt-list .rt-row").count();
  await page.locator(".rt-foot button", { hasText: "동작 더하기" }).click();
  await page.locator(".rt-side .mv-card").first().waitFor();
  assert.equal(await page.locator("dialog[open]").count(), 0, "PC 는 시트 대신 옆 칸");
  await screenCheck(page, "1440 루틴 고치기 + 옆 칸", { phone: false });
  await page.locator(".rt-side .mv-add").first().click();
  await page.waitForFunction((n) => document.querySelectorAll(".rt-list .rt-row").length === n, count + 1);
  await page.locator(".rt-reset").click();
  await page.waitForFunction((n) => document.querySelectorAll(".rt-list .rt-row").length === n, count);
  await context.close();
}
console.log("루틴: 키보드 순서 바꾸기 → 새로고침 뒤 남음 → ± → 더하기(폰 시트 · PC 옆 칸) → 원래대로 · 뒤로 = 목록: 통과");

await browser.close();
server?.close();
assert.deepEqual(errors, [], "콘솔 오류");
console.log("e2e-page-moves: 통과");
