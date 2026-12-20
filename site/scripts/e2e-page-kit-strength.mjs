// 훈련 › 근력(21-W1 · REVISION §64-7 · 시안 Kit ⑧) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 손님(PC 1280 · 태블릿 800 · 폰 360): 처음 = 서서만 · 맨몸 · 칩 한 번 → 300ms 안에 목록이 바뀌고 조합 밖 동작 0 · 작은 "오늘" · [계속 이렇게]
// · 새로 고쳐도 기억(이 브라우저 안) · 부위 · 분 칩 · [↻] · 준비 블록 = 서서 · 맨몸뿐(바닥 OK · 밴드여도 바닥 동작 0) · 마무리도 같음
// · PC · 태블릿 근육 지도 빛 · 폰은 지도 없음 · 보이는 코랄 1개 · [따라 하기] → 진행 화면(블록 3) · 가로 넘침 0 · axe 0 · 글자 맞춤 0 · 콘솔 오류 0
// · 네트워크 기록: 자리 · 도구 값이 든 요청 0(주소 · 본문 · 주소 조각).
// BROWSER=webkit 로 웹킷. E2E_KIT_PORT 로 포트(기본 5182).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const port = Number(process.env.E2E_KIT_PORT ?? 5182);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitcheckSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const MOVES = new Map(JSON.parse(await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8")).moves.map((move) => [move.id, move]));
const SETUP_KEY = "robom:strength:setup:v1";

/** 오늘 조합 안(lib/kit inSetup 과 같은 뜻 · 바닥 OK ⊃ 서서 · 밴드 ⊃ 맨몸). */
const inSetup = (move, setup) => (setup.floor || move.stance === "stand") && (move.gear === "none" || (setup.band && move.gear === "band"));
/** 자리 · 도구 값이 요청에 실렸나: 주소의 물음 · 조각 · 본문만 본다(그림 파일 이름은 그대로). */
const SETUP_WORDS = /floor|band|stand|setup|recent|robom:strength|robom:kit|서서|바닥|맨몸|밴드|%EC%84%9C%EC%84%9C|%EB%B0%94%EB%8B%A5/i;
const RECENT_KEY = "robom:kit:recent:v1";
/** 따라 하기로 고른 동작 id(요청에 실리면 안 됨). */
const picked = new Set();

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));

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
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector(".kt")));
  if (full > size.height) await page.setViewportSize(size);
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visiblePrimary = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }).map((el) => el.textContent.trim()));
const listIds = (page) => page.locator(".kt-list .kt-item").evaluateAll((els) => els.map((el) => el.dataset.move));
const setupOf = async (page) => { const [place, tool] = (await page.locator(".kt-list").getAttribute("data-setup")).split("-"); return { floor: place === "floor", band: tool === "band" }; };
async function assertInSetup(page, where) {
  const setup = await setupOf(page);
  const ids = await listIds(page);
  assert.ok(ids.length >= 3, `${where}: 동작 ${ids.length}`);
  for (const id of ids) {
    const move = MOVES.get(id);
    assert.ok(move, `${where}: ${id} 사전에 있음`);
    assert.ok(inSetup(move, setup), `${where}: ${id} 조합 밖(${JSON.stringify(setup)})`);
    assert.equal(move.need, null, `${where}: ${id} 꼭 필요한 것`);
  }
  return ids;
}
/** 칩 한 번 → 목록이 다시 짜일 때까지(쪽 안에서 잰 ms). */
const clickAndTime = (page, chip, setupKey) => page.evaluate(async ([k, want]) => {
  const t = performance.now();
  document.querySelector(`.kt-chip[data-k="${k}"]`).click();
  await new Promise((done) => { const tick = () => (document.querySelector(`.kt-list[data-setup="${want}"] .kt-item`) ? done() : requestAnimationFrame(tick)); tick(); });
  return performance.now() - t;
}, [chip, setupKey]);
async function easyBlock(page, kind, where) {
  await page.locator(`.kt-block[data-k="${kind}"]`).click();
  const ids = await page.locator(`.kt-easy[data-k="${kind}"] li`).evaluateAll((els) => els.map((el) => el.dataset.move));
  assert.ok(ids.length >= 2, `${where}: ${kind} 동작 ${ids.length}`);
  for (const id of ids) {
    const move = MOVES.get(id);
    assert.equal(move.stance, "stand", `${where}: ${kind} ${id} 바닥 동작`);
    assert.equal(move.gear, "none", `${where}: ${kind} ${id} 도구`);
    assert.equal(move.need, null, `${where}: ${kind} ${id} 꼭 필요한 것`);
    if (kind === "warmup") assert.notEqual(move.space, "lane", `${where}: 준비 ${id} 길 동작(근력만 하는 날 = 제자리)`);
  }
  await page.locator(`.kt-block[data-k="${kind}"]`).click();
  return ids;
}

const errors = [];
const sent = [];
try {
  for (const [width, height] of [[1280, 800], [800, 1024], [360, 800]]) {
    const where = `${width}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 600 });
    await stubKmaWeather(context);
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`${where}: ${message.text()}`); });
    page.on("pageerror", (error) => errors.push(`${where}: ${error.message}`));
    page.on("request", (request) => sent.push({ where, url: request.url(), body: request.postData() ?? "" }));

    await page.goto(`${baseUrl}/train/#strength`, { waitUntil: "load" });
    await page.locator(".kt-list .kt-item").first().waitFor();
    assert.equal(await page.locator('.tr-tabs .ui-seg button[aria-pressed="true"]').innerText(), "근력", `${where}: #strength → 근력 탭`);
    // 손님 처음 = 서서만 · 맨몸 · 칩 테두리 빛남 · 저장 칸 아직 없음
    assert.match(await page.locator('.kt-chip[data-k="place"]').innerText(), /서서만/);
    assert.match(await page.locator('.kt-chip[data-k="tool"]').innerText(), /맨몸/);
    assert.equal(await page.locator(".kt-setup[data-new]").count(), 1, `${where}: 처음엔 칩이 빛남`);
    assert.equal(await page.locator(".kt-today").count(), 0);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), SETUP_KEY), null);
    const first = await assertInSetup(page, `${where} 서서만 · 맨몸`);
    assert.deepEqual(await setupOf(page), { floor: false, band: false });
    for (const id of first) assert.equal(MOVES.get(id).stance, "stand", `${where}: 서서만인데 ${id}`);
    assert.equal(await page.locator(".kt-stop").innerText(), "아프면 멈춤");
    assert.equal(await page.locator('a.kt-gym[href="/train/#gym"]').innerText(), "헬스 기록", `${where}: [헬스 기록]`);
    assert.deepEqual(await visiblePrimary(page), ["따라 하기"], `${where}: 보이는 코랄 1개`);
    assert.equal(await page.locator(".kt-map").isVisible(), width >= 600, `${where}: 근육 지도`);
    if (width >= 600) assert.ok(await page.locator(".kt-map-glow").count() >= 1, `${where}: 근육 빛`);
    // 준비 · 마무리 = 서서 · 맨몸
    await easyBlock(page, "warmup", `${where} 서서만`);
    await easyBlock(page, "cooldown", `${where} 서서만`);

    // 칩 한 번 → 바닥 OK(오늘만) · 300ms 안에 목록이 바뀜 · 조합 밖 0
    const ms = await clickAndTime(page, "place", "floor-none");
    if (browserName === "chromium") assert.ok(ms < 300, `${where}: 칩 → 목록 ${Math.round(ms)}ms`);
    assert.match(await page.locator('.kt-chip[data-k="place"]').innerText(), /바닥 OK/);
    const floor = await assertInSetup(page, `${where} 바닥 OK · 맨몸`);
    assert.notDeepEqual(floor, first, `${where}: 칩을 바꾸면 목록이 바뀜`);
    assert.equal(await page.locator(".kt-today").innerText(), "오늘");
    assert.equal(await page.locator('.kt-line button:text-is("계속 이렇게")').count(), 1, `${where}: [계속 이렇게]`);
    await clickAndTime(page, "tool", "floor-band");
    const both = await assertInSetup(page, `${where} 바닥 OK · 밴드`);
    assert.notDeepEqual(both, floor);
    // 바닥 OK · 밴드여도 준비 · 마무리는 서서 · 맨몸(바닥 동작 0)
    await easyBlock(page, "warmup", `${where} 바닥 OK · 밴드`);
    await easyBlock(page, "cooldown", `${where} 바닥 OK · 밴드`);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SETUP_KEY);
    assert.equal(saved.floor, false, "기본은 그대로");
    assert.deepEqual([saved.today.floor, saved.today.band], [true, true], "오늘만 = 바닥 OK · 밴드");

    // 새로 고쳐도 이 브라우저 안에서 기억
    await page.reload({ waitUntil: "load" });
    await page.locator('.kt-list[data-setup="floor-band"] .kt-item').first().waitFor();
    assert.deepEqual(await listIds(page), both, `${where}: 같은 날 · 같은 칩 = 같은 목록`);

    // [↻] · 부위 · 분
    await page.locator(".kt-reroll").click();
    await page.waitForFunction((before) => [...document.querySelectorAll(".kt-list .kt-item")].map((el) => el.dataset.move).join() !== before, both.join());
    await assertInSetup(page, `${where} 다시 뽑기`);
    await page.locator('.kt-row[aria-label="부위"] button:has-text("코어")').click();
    const core = await assertInSetup(page, `${where} 코어`);
    for (const id of core) assert.equal(MOVES.get(id).part, "core", `${where}: 코어 칩인데 ${id}`);
    await page.locator('.kt-row[aria-label="분"] button:has-text("30")').click();
    await assertInSetup(page, `${where} 코어 30분`);
    await page.locator('.kt-row[aria-label="부위"] button:has-text("온몸")').click();

    // 칩을 다시 눌러 기본(서서만 · 맨몸)으로 → 오늘만 사라짐
    await clickAndTime(page, "place", "stand-band");
    await clickAndTime(page, "tool", "stand-none");
    assert.equal(await page.locator(".kt-today").count(), 0, `${where}: 기본과 같으면 오늘 표시 없음`);

    assert.equal(await noOverflow(page), true, `${where}: 가로 넘침`);
    await axe(page, `근력 ${where}`);
    await fit(page, `근력 ${where}`);

    // [따라 하기] → 이 기기 진행 화면(준비 → 근력 → 마무리)
    await page.locator(".kt-follow:visible").click();
    const runner = page.locator('.sq[role="dialog"]');
    await runner.waitFor();
    // 따라 하기 화면: 시작 전 순서 줄(준비 · 근력 · 마무리) · 근력 줄을 펼치면 칩 2
    assert.deepEqual(await runner.locator(".sq-plan > li").evaluateAll((els) => els.map((el) => el.dataset.kind)), ["warmup", "strength", "cooldown"], `${where}: 순서 줄`);
    await runner.locator('.sq-plan > li[data-kind="strength"] .sq-plan-b').click();
    assert.equal(await runner.locator(".sq-plan-more .kit-chip").count(), 2, `${where}: 근력 줄 칩 2`);
    const recent = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), RECENT_KEY);
    assert.ok(recent?.strength?.length >= 1, `${where}: 최근 목록(근력)`);
    for (const entry of recent.strength) {
      assert.deepEqual(Object.keys(entry).sort(), ["date", "picks", "salt"], `${where}: 날 · 블록 · 칸 · 동작 id 만`);
      for (const pick of entry.picks) picked.add(pick.move);
    }
    await runner.press("Escape");
    await runner.waitFor({ state: "detached" });
    await context.close();
  }

  // 설정 › 근력(시안 Kit ⑩): 그림 4칸에서 기본을 바닥 OK · 밴드로 → 근력 탭이 그 조합으로(오늘 표시 없음)
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`설정: ${message.text()}`); });
    page.on("pageerror", (error) => errors.push(`설정: ${error.message}`));
    page.on("request", (request) => sent.push({ where: "설정", url: request.url(), body: request.postData() ?? "" }));
    await page.goto(`${baseUrl}/settings/#strength`, { waitUntil: "load" });
    const tiles = page.locator("#st-strength .kt-tile");
    await tiles.first().waitFor();
    assert.deepEqual(await tiles.locator("b").allInnerTexts(), ["서서만", "바닥 OK", "맨몸", "밴드"], "그림 4칸 · 낱말 하나씩");
    assert.deepEqual(await tiles.evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed"))), ["true", "false", "true", "false"], "손님 기본 = 서서만 · 맨몸");
    await tiles.filter({ hasText: "바닥 OK" }).click();
    await tiles.filter({ hasText: "밴드" }).click();
    assert.deepEqual(await tiles.evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed"))), ["false", "true", "false", "true"]);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SETUP_KEY);
    assert.deepEqual([saved.floor, saved.band, saved.today], [true, true, null], "기본값으로 저장");
    await axe(page, "설정 › 근력 1280");
    await page.goto(`${baseUrl}/train/#strength`, { waitUntil: "load" });
    await page.locator('.kt-list[data-setup="floor-band"] .kt-item').first().waitFor();
    assert.equal(await page.locator(".kt-today").count(), 0, "기본값이라 오늘 표시 없음");
    assert.equal(await page.locator(".kt-setup[data-new]").count(), 0, "고른 뒤엔 칩이 빛나지 않음");
    await context.close();
  }
} finally {
  await browser.close();
  await server?.close();
}

// 네트워크 기록: 자리 · 도구 값이 든 요청 0
const carries = (text) => SETUP_WORDS.test(text) || [...picked].some((id) => text.includes(id));
const leaks = sent.filter(({ url, body }) => { const u = new URL(url); return carries(decodeURIComponent(u.search)) || SETUP_WORDS.test(decodeURIComponent(u.hash)) || carries(body); });
assert.ok(picked.size > 0, "따라 하기로 고른 동작 기록");
assert.deepEqual(leaks, [], `자리 · 도구가 요청에 실림: ${JSON.stringify(leaks.slice(0, 3))}`);
assert.ok(sent.length > 0, "요청 기록");
assert.deepEqual(errors, [], "콘솔 오류");
console.log(`e2e-page-kit-strength 통과 (${browserName}): 1280 · 800 · 360 손님 · 칩 → 목록 · 조합 밖 0 · 준비 · 마무리 바닥 0 · 기억 · [↻] · 부위 · 분 · 근육 지도 · 코랄 1 · 따라 하기 · axe 0 · 글자 맞춤 0 · 요청 ${sent.length}개 중 자리 · 도구 0`);
