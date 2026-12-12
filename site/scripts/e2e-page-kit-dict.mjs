// 러닝 사전 › 동작(21-W1 · REVISION §64-7 · 시안 Kit ⑨) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 1) 손님 PC 1280: [동작] → #moves · 내 조합(서서만 · 맨몸) 미리 고름 = 조합 안 동작만 · [전체] = 133 · 칩을 바꾸면 카드가 바뀜
//    (도구 · 부위 · 묶음 · 뜀 없음) · 카드 아이콘(자리 · 도구 · 짚어도 됨 · 꼭 필요한 것, 꼭 필요한 것 없으면 계단 · 의자 · 문틀 · 걸 곳 0) · "아프면 멈춤".
// 2) 기기에 바닥 OK · 밴드가 기본이면 그 조합이 미리 골라짐(#moves 로 바로 열기).
// 3) 폰 360: [필터] 로 접고 펴기 · 누르는 곳 44 · 가로 넘침 0. 어디서나 axe 0 · 글자 맞춤 0 · 콘솔 오류 0 · 자리 · 도구 값이 든 요청 0.
// BROWSER=webkit 로 웹킷. E2E_KIT_DICT_PORT 로 포트(기본 5183).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const port = Number(process.env.E2E_KIT_DICT_PORT ?? 5183);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitcheckSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const MOVES = JSON.parse(await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8")).moves;
const BY_ID = new Map(MOVES.map((move) => [move.id, move]));
const SETUP_KEY = "robom:strength:setup:v1";
const NEED_LABELS = ["계단", "의자", "문틀", "걸 곳"];
const SETUP_WORDS = /floor|band|stand|setup|서서|바닥|맨몸|밴드/i;

const inSetup = (move, setup) => (setup.floor || move.stance === "stand") && (move.gear === "none" || (setup.band && move.gear === "band"));
const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];
const sent = [];

async function open({ width = 1280, height = 800, setup } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 600 });
  await stubKmaWeather(context);
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  if (setup) await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [SETUP_KEY, JSON.stringify({ v: 1, ...setup, answered: true, closed: 0, today: null, log: [] })]);
  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${width}: ${message.text()}`); });
  page.on("pageerror", (error) => errors.push(`${width}: ${error.message}`));
  page.on("request", (request) => sent.push({ url: request.url(), body: request.postData() ?? "" }));
  return { context, page };
}
async function axe(page, name) {
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function fit(page, name) {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
  if (full > size.height) { await page.setViewportSize({ width: size.width, height: full }); await page.waitForTimeout(300); }
  await page.evaluate(fitcheckSource);
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector(".kt-dict")));
  if (full > size.height) await page.setViewportSize(size);
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}
const cardIds = (page) => page.locator(".kt-cards .kt-card").evaluateAll((els) => els.map((el) => el.dataset.move));
const pressed = (page, f) => page.locator(`[data-f="${f}"]`).getAttribute("aria-pressed");
const count = async (page) => Number(await page.locator(".kt-count .num").innerText());

try {
  // ── 1) 손님 PC ──
  {
    const { context, page } = await open();
    await page.goto(`${baseUrl}/dict/`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 20_000 });
    assert.equal(await page.locator('.kt-kinds button[aria-pressed="true"]').innerText(), "낱말", "처음은 낱말");
    await page.locator('.kt-kinds button:text-is("동작")').click();
    await page.locator(".kt-cards .kt-card").first().waitFor();
    assert.match(page.url(), /#moves$/, "동작 → #moves");
    assert.equal(await page.locator(".dict-tabs").isVisible(), false, "낱말 칸은 숨김");
    // 내 조합(손님 = 서서만 · 맨몸) 미리 고름
    assert.deepEqual([await pressed(page, "stance:stand"), await pressed(page, "stance:floor"), await pressed(page, "gear:none"), await pressed(page, "gear:band")], ["true", "false", "true", "false"]);
    const guest = MOVES.filter((move) => inSetup(move, { floor: false, band: false })).map((move) => move.id);
    assert.deepEqual((await cardIds(page)).sort(), [...guest].sort(), "서서만 · 맨몸 동작만");
    assert.equal(await count(page), guest.length);
    // [전체] = 133
    await page.locator('.kt-fquick button:text-is("전체")').click();
    assert.equal((await cardIds(page)).length, MOVES.length, "[전체] = 133");
    assert.equal(await page.locator('.kt-fquick button:text-is("전체")').getAttribute("aria-pressed"), "true");
    // 카드 아이콘
    for (const id of await cardIds(page)) {
      const move = BY_ID.get(id);
      const labels = await page.locator(`.kt-card[data-move="${id}"] .kt-card-ic`).evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
      assert.equal(labels[0], move.stance === "floor" ? "바닥 OK" : "서서만", `${id} 자리`);
      assert.equal(labels.includes("짚어도 됨"), move.aid, `${id} 짚어도 됨`);
      const needs = labels.filter((label) => NEED_LABELS.includes(label));
      assert.equal(needs.length, move.need ? 1 : 0, `${id} 꼭 필요한 것 ${JSON.stringify(labels)}`);
    }
    // 칩을 바꾸면 카드가 바뀜: 도구 밴드 → 밴드 동작만 · 부위 엉덩이 더하기 → 밴드 · 엉덩이 · 뜀 없음 · 묶음 근력
    await page.locator('[data-f="gear:band"]').click();
    const band = await cardIds(page);
    assert.ok(band.length > 0 && band.every((id) => BY_ID.get(id).gear === "band"), "밴드만");
    await page.locator('[data-f="part:hip"]').click();
    const hipBand = await cardIds(page);
    assert.ok(hipBand.length > 0 && hipBand.length < band.length && hipBand.every((id) => BY_ID.get(id).part === "hip"), "밴드 · 엉덩이");
    await page.locator('.kt-fquick button:text-is("전체")').click();
    await page.locator('.kt-fquick button:has-text("뜀 없음")').click();
    const noJump = await cardIds(page);
    assert.ok(noJump.length < MOVES.length && noJump.every((id) => !BY_ID.get(id).jump), "뜀 없음");
    await page.locator('[data-f="group:strength"]').click();
    assert.ok((await cardIds(page)).every((id) => BY_ID.get(id).group === "strength"), "묶음 근력");
    assert.equal(await page.locator(".kt-dict .kt-stop").innerText(), "아프면 멈춤");
    await page.locator('.kt-fquick button:text-is("전체")').click();
    await axe(page, "사전 동작 1280");
    await fit(page, "사전 동작 1280");
    // 낱말로 돌아가기
    await page.locator('.kt-kinds button:text-is("낱말")').click();
    assert.equal(await page.locator(".kt-cards").count(), 0);
    assert.doesNotMatch(page.url(), /#moves/);
    await context.close();
  }

  // ── 2) 기기 기본 = 바닥 OK · 밴드 · #moves 로 바로 ──
  {
    const { context, page } = await open({ setup: { floor: true, band: true } });
    await page.goto(`${baseUrl}/dict/#moves`, { waitUntil: "load" });
    await page.locator(".kt-cards .kt-card").first().waitFor();
    assert.deepEqual([await pressed(page, "stance:stand"), await pressed(page, "stance:floor"), await pressed(page, "gear:none"), await pressed(page, "gear:band"), await pressed(page, "gear:dumbbell")], ["true", "true", "true", "true", "false"]);
    const mine = MOVES.filter((move) => inSetup(move, { floor: true, band: true })).map((move) => move.id);
    assert.deepEqual((await cardIds(page)).sort(), [...mine].sort(), "바닥 OK · 밴드 조합 안 동작");
    await context.close();
  }

  // ── 3) 폰 360 ──
  {
    const { context, page } = await open({ width: 360, height: 800 });
    await page.goto(`${baseUrl}/dict/#moves`, { waitUntil: "load" });
    await page.locator(".kt-cards .kt-card").first().waitFor();
    assert.equal(await page.locator(".kt-fbody").isVisible(), false, "폰: 거르기 접힘");
    await page.locator(".kt-ftoggle").click();
    assert.equal(await page.locator(".kt-fbody").isVisible(), true, "폰: 거르기 펼침");
    const small = await page.evaluate(() => [...document.querySelectorAll(".kt-dict button, .kt-kinds button")]
      .filter((el) => el.getClientRects().length)
      .map((el) => ({ t: el.textContent.trim(), box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.height < 43.5 || box.width < 43.5)
      .map(({ t, box }) => `${t} ${Math.round(box.width)}×${Math.round(box.height)}`));
    assert.deepEqual(small, [], "폰: 44 미만 누르는 곳");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true, "폰: 가로 넘침");
    await axe(page, "사전 동작 360");
    await fit(page, "사전 동작 360");
    await context.close();
  }
} finally {
  await browser.close();
  await server?.close();
}

const leaks = sent.filter(({ url, body }) => { const u = new URL(url); return SETUP_WORDS.test(decodeURIComponent(u.search)) || SETUP_WORDS.test(body); });
assert.deepEqual(leaks, [], `자리 · 도구가 요청에 실림: ${JSON.stringify(leaks.slice(0, 3))}`);
assert.deepEqual(errors, [], "콘솔 오류");
console.log(`e2e-page-kit-dict 통과 (${browserName}): 내 조합 미리 고름(손님 · 바닥 OK · 밴드) · [전체] 133 · 도구 · 부위 · 묶음 · 뜀 없음 · 카드 아이콘 · 폰 접기 · 44 · axe 0 · 글자 맞춤 0 · 요청 ${sent.length}개 중 자리 · 도구 0`);
