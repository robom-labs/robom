// 사전 동작 쪽(/dict/moves/<id>/, ⑱-17) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 1) 구운 쪽: 동작 133쪽 모두(하이드레이션 스크립트 · 제목 · 하는 법 3줄 · 흔한 실수). 그림 칸(art)이 빈 동작은 그림 칸 요소 0 ·
//    "준비 중" 글 0, 자료의 기록 칸(note · sources 의 이름 · 쓴 곳)은 어느 쪽에도 안 보임.
// 2) 폭 5(320 · 390 · 768 · 1024 · 1440)에서 fitcheck(잘림 · 꺾임 · 넘침 · 겹침 · 덮임 · 작은 글자) 0 · 가로 넘침 0 · 폰 누르는 곳 44.
// 3) 러닝 사전 › 동작(/dict/#moves) 카드 → 동작 쪽 → 더 쉽게 / 더 어렵게 링크 → 빵 부스러기 "동작" → 다시 동작 칸.
// 4) 콘솔 오류 0. BROWSER=webkit 로 웹킷. E2E_MOVES_PORT(기본 5163).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(siteRoot, "dist", "static");
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_MOVES_PORT ?? 5163);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const fitSource = readFileSync(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const doc = JSON.parse(readFileSync(join(siteRoot, "data/moves/moves.json"), "utf8"));
const MOVES = doc.moves;
const byId = new Map(MOVES.map((move) => [move.id, move]));
const WIDTHS = [[320, 700], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ── 1) 구운 쪽 ──
if (!externalBase) {
  // 기록 칸 글(문서 머리 note · 출처 이름 · 쓴 곳)은 화면 어디에도 없어야 해요.
  const hidden = [doc.note, ...doc.sources.flatMap((source) => [source.name, source.for])].filter(Boolean).map(escapeHtml);
  for (const move of MOVES) {
    const file = join(staticDir, "dict/moves", move.id, "index.html");
    assert.ok(existsSync(file), `${file} 없음 — 빌드 · 프리렌더 먼저`);
    const html = readFileSync(file, "utf8");
    assert.match(html, /<script id="_R_">import\("\/assets\//, `${move.id}: 하이드레이션`);
    assert.doesNotMatch(html, /화면을 못 그렸어요/, `${move.id}: 오류 화면으로 구워짐`);
    assert.ok(html.includes(`<h1 id="page-title">${escapeHtml(move.name)}</h1>`), `${move.id}: 제목`);
    for (const step of move.how) assert.ok(html.includes(escapeHtml(step)), `${move.id}: 하는 법 ${step}`);
    assert.ok(html.includes(escapeHtml(move.mistake)), `${move.id}: 흔한 실수`);
    if (!move.art.length) assert.doesNotMatch(html, /class="mv-art"/, `${move.id}: 빈 그림 칸은 그리지 않음`);
    assert.doesNotMatch(html, /그림 준비 중/, `${move.id}: "그림 준비 중" 글 없음`);
    for (const text of hidden) assert.ok(!html.includes(text), `${move.id}: 기록 칸 글이 보임 — ${text}`);
  }
  console.log(`구운 쪽: 동작 ${MOVES.length}`);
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

/** 화면 검사: fitcheck(main) 0 · 가로 넘침 0 · 폰 누르는 곳 44. */
async function screenCheck(page, where, { phone }) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const issues = await page.evaluate((src) => { if (!window.__fitcheck) (0, eval)(src); return window.__fitcheck(document.querySelector("main")); }, fitSource);
  assert.deepEqual(issues.map((issue) => `${issue.kind} ${issue.text ?? ""} @ ${issue.at}${issue.with ? ` / ${issue.with}` : ""}`), [], `${where}: fitcheck`);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over <= 0, `${where}: 가로 넘침 ${over}px`);
  if (phone) {
    const small = await page.evaluate(() => [...document.querySelectorAll("main :is(a, button)")]
      .filter((el) => el.getClientRects().length && !el.closest(".ui-crumb"))
      .map((el) => ({ text: el.textContent.trim().slice(0, 20), h: Math.round(el.getBoundingClientRect().height) }))
      .filter((item) => item.h < 44));
    assert.deepEqual(small, [], `${where}: 누르는 곳 44`);
  }
}

// ── 2) 폭마다 화면 ──
const SAMPLE = ["squat", "a-skip", "calf-stretch", "roll-calf", MOVES.at(-1).id];
for (const [width, height] of WIDTHS) {
  const { context, page } = await open({ width, height });
  for (const id of SAMPLE) {
    await go(page, `/dict/moves/${id}/`);
    assert.equal(await page.locator(".mv-how li").count(), 3, `${id}@${width}: 하는 법 3줄`);
    assert.equal(await page.locator(".mv-art").count(), byId.get(id).art.length ? 1 : 0, `${id}@${width}: 그림 칸`);
    await screenCheck(page, `${id}@${width}`, { phone: width < 768 });
  }
  await context.close();
}

// ── 3) 사전 › 동작 카드 → 동작 쪽 → 더 쉽게 / 더 어렵게 → 동작 칸 ──
{
  const { context, page } = await open({ width: 390, height: 844 });
  await go(page, "/dict/#moves");
  await page.getByRole("button", { name: "전체" }).click();
  const card = page.locator('.kt-card[data-move="single-leg-bridge"]');
  await card.waitFor();
  await card.click();
  await page.waitForURL(/\/dict\/moves\/single-leg-bridge\/$/);
  await settle(page);
  await page.locator('a.mv-alt[data-alt="easier"]').click();
  await page.waitForURL(/\/dict\/moves\/bridge\/$/);
  await settle(page);
  assert.equal(await page.locator("h1").textContent(), byId.get("bridge").name);
  await page.locator('a.mv-alt[data-alt="harder"]').click();
  await page.waitForURL(new RegExp(`/dict/moves/${byId.get("bridge").harder.move}/$`));
  await settle(page);
  await page.locator('.ui-crumb a[href="/dict/#moves"]').click();
  await page.waitForURL(/\/dict\/#moves$/);
  await page.locator(".kt-cards .kt-card").first().waitFor();
  await context.close();
}

await browser.close();
await server?.close();
assert.deepEqual(errors, [], "콘솔 오류");
console.log(`e2e-page-moves 통과 (${process.env.BROWSER === "webkit" ? "webkit" : "chromium"})`);
