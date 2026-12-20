// 훈련 › 근력(12/20 다섯째 판: 달리기 전 · 달린 뒤 · 쉬는 날 · 보강 루틴 아홉) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 손님(PC 1280 · 태블릿 800 · 폰 360): 루틴 아홉을 모두 담아 보고 저장된 동작이 전부 사전에 있고 맨몸 · 꼭 필요한 것 없음 · 상세의 동작 이름 = 사전 이름 ·
// 시간 단계 10 · 15 · 20 · 러닝과 함께 [시작] → 진행 화면(준비 → 러닝 → 근력 → 마무리) · 준비 · 마무리 = 서서 · 맨몸뿐 ·
// 보이는 코랄 1개 · 가로 넘침 0 · axe 0 · 글자 맞춤 0 · 콘솔 오류 0 · 옛 키트 탭(자리 · 도구 칩 · 다시 뽑기 · 근육 지도 · 헬스 탭 링크)은 없어진 것 확인
// 설정 › 근력(서서만 · 바닥 OK · 맨몸 · 밴드)은 그대로: 고른 값이 기기에 남고, 정해진 루틴이라 진행 화면에 칩은 없음.
// 네트워크 기록: 자리 · 도구 값 · 고른 동작이 든 요청 0(주소 · 본문 · 주소 조각).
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

const DAYS_KEY = "robom:days:v1";
/** 자리 · 도구 값이 요청에 실렸나: 주소의 물음 · 조각 · 본문만 본다(그림 파일 이름은 그대로). */
const SETUP_WORDS = /floor|band|stand|setup|recent|robom:strength|robom:kit|서서|바닥|맨몸|밴드|%EC%84%9C%EC%84%9C|%EB%B0%94%EB%8B%A5/i;
/** 담은 루틴 · 진행 화면에 나온 동작 id(요청에 실리면 안 됨). */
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
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector("main")).filter((item) => !(item.kind === "overlap" && [item.at, item.with].includes("h1#page-title")))); // 화면 읽기용 제목(.sr-only)은 1px 로 잘려 눈에 안 보임
  if (full > size.height) await page.setViewportSize(size);
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visiblePrimary = (page) => page.evaluate(() => [...document.querySelectorAll("main :is(.tw-go:not([data-in]), .tw-start:not([data-done]), .ui-btn--primary)")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }).map((el) => el.textContent.trim()));
const tabs = (page) => page.getByRole("tablist", { name: "훈련" });
const gymRow = (page, name) => page.locator(".tw-gym .tw-row").filter({ visible: true }).filter({ has: page.locator(`b:text-is("${name}")`) }).first();
/** 오늘에 저장된 근력 블록들. */
const savedGyms = (page) => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) || "null")?.lines ?? []).flatMap((line) => line.blocks).filter((block) => block.kind === "strength"), DAYS_KEY);
/** 옛 키트 탭 조각. */
const GONE = ".kt, .kt-chip, .kt-setup, .kt-list, .kt-reroll, .kt-map, .kt-follow, .kt-easy, .tr-tabs, a[href='/train/#gym']";
const GROUPS = { "달리기 전": ["달리기 전 몸풀기"], "달린 뒤": ["코어", "종아리 · 발"], "쉬는 날": ["하체 기초", "한 발 안정", "엉덩이 · 햄스트링"], "보강": ["무릎 보강", "발목 · 종아리 보강", "골반 보강"] };
/** 사전에 있는 동작 · 맨몸 · 꼭 필요한 것 없음. */
function assertMoves(ids, where) {
  assert.ok(ids.length >= 3, `${where}: 동작 ${ids.length}`);
  for (const id of ids) {
    const move = MOVES.get(id);
    assert.ok(move, `${where}: ${id} 사전에 있음`);
    assert.equal(move.gear, "none", `${where}: ${id} 도구`);
    assert.equal(move.need, null, `${where}: ${id} 꼭 필요한 것`);
    picked.add(id);
  }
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
    await page.locator(".tw-gym").waitFor();
    assert.equal((await tabs(page).locator('[aria-selected="true"]').innerText()).trim(), "근력", `${where}: #strength → 근력 탭`);
    assert.equal(await page.locator(GONE).count(), 0, `${where}: 옛 키트 탭 · 헬스 탭 없음`);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), SETUP_KEY), null, `${where}: 열기만 하면 자리 · 도구를 저장하지 않음`);
    const groups = await page.locator(".tw-gym .tw-gym-group").evaluateAll((els) => Object.fromEntries(els.map((el) => [el.getAttribute("aria-label"), [...el.querySelectorAll(".tw-row .tw-row-t b")].map((name) => name.textContent)])));
    assert.deepEqual(groups, GROUPS, `${where}: 묶음 넷 · 루틴 아홉`);
    assert.ok((await visiblePrimary(page)).length <= 1, `${where}: 보이는 코랄 1개까지 ${await visiblePrimary(page)}`);
    assert.equal(await noOverflow(page), true, `${where}: 가로 넘침`);
    await axe(page, `근력 ${where}`);
    await fit(page, `근력 ${where}`);

    // 한 번에 10 · 15 · 20분: 담기는 블록도 그 분
    const up = page.getByRole("button", { name: "근력 시간 늘리기" }).filter({ visible: true }).first();
    const down = page.getByRole("button", { name: "근력 시간 줄이기" }).filter({ visible: true }).first();
    const minOf = async (name) => Number((await gymRow(page, name).locator(".tw-min").innerText()).match(/\d+/)[0]);
    assert.equal(await minOf("코어"), 10, `${where}: 처음 10분`);
    await up.click();
    await page.waitForFunction(() => [...document.querySelectorAll(".tw-gym .tw-row")].some((row) => /코어/.test(row.textContent) && /15/.test(row.querySelector(".tw-min").textContent)));
    await up.click();
    await page.waitForFunction(() => [...document.querySelectorAll(".tw-gym .tw-row")].some((row) => /코어/.test(row.textContent) && /20/.test(row.querySelector(".tw-min").textContent)));
    assert.equal(await up.isDisabled(), true, `${where}: 20분이 끝`);
    await down.click();
    await down.click();
    assert.equal(await minOf("코어"), 10, `${where}: 다시 10분`);

    // 루틴 아홉을 하나씩 담았다 빼며 저장된 동작을 사전과 견줌
    for (const name of Object.values(GROUPS).flat()) {
      const want = await minOf(name);
      await gymRow(page, name).getByRole("button", { name: /에 담기$/ }).click();
      await page.waitForFunction(([key, title]) => (localStorage.getItem(key) || "").includes(`"${title}"`), [DAYS_KEY, name]);
      const gyms = await savedGyms(page);
      assert.deepEqual(gyms.map((block) => [block.title, block.min]), [[name, want]], `${where}: ${name} 담김`);
      assertMoves(gyms[0].moves.map((move) => move.moveId), `${where} ${name}`);
      await gymRow(page, name).getByRole("button", { name: /에서 빼기$/ }).click();
      await page.waitForFunction(([key, title]) => !JSON.parse(localStorage.getItem(key) || "null")?.lines.some((line) => line.blocks.some((block) => block.title === title)), [DAYS_KEY, name]); // 되돌리기용으로 남긴 것은 줄이 아님
    }

    // 상세: 동작 이름 = 사전 이름(넓은 화면은 옆, 폰은 새 화면)
    await gymRow(page, "코어").locator(".tw-row-t").click();
    const detail = page.locator(".tw-gym-detail").filter({ visible: true }).first();
    await detail.locator('h2:text-is("코어")').waitFor();
    const names = new Set([...MOVES.values()].map((move) => move.name));
    for (const name of await detail.locator(".tw-gym-moves li > b").allInnerTexts()) assert.ok(names.has(name), `${where}: 상세 동작 이름 ${name}`);
    await detail.getByRole("button", { name: /에 담기$/ }).click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes('"코어"'), DAYS_KEY);
    await axe(page, `근력 상세 ${where}`);

    // 러닝도 담고 [시작] → 진행 화면: 준비 → 러닝 → 근력 → 마무리, 준비 · 마무리는 서서 · 맨몸뿐
    await page.goto("about:blank");
    await page.goto(`${baseUrl}/train/`, { waitUntil: "load" });
    await page.locator(".tw-run .tw-row").first().waitFor();
    await page.locator(".tw-run .tw-row").first().getByRole("button", { name: /에 담기$/ }).click();
    const start = page.locator('main a[href*="?run=today-"]').filter({ visible: true }).first();
    await start.waitFor();
    await start.click();
    const runner = page.locator('.sq[role="dialog"]');
    await runner.waitFor();
    assert.deepEqual(await runner.locator(".sq-plan > li").evaluateAll((els) => els.map((el) => el.dataset.kind)), ["warmup", "run", "strength", "cooldown"], `${where}: 준비 · 러닝 · 근력 · 마무리`);
    for (const kind of ["warmup", "cooldown"]) {
      // 순서 줄을 눌러야 동작이 펼쳐져요.
      await runner.locator(`.sq-plan > li[data-kind="${kind}"] .sq-plan-b`).click();
      const ids = await runner.locator(`.sq-plan > li[data-kind="${kind}"] .sq-plan-more li[data-move]`).evaluateAll((els) => els.map((el) => el.dataset.move));
      assert.ok(ids.length >= 2, `${where}: ${kind} 동작 ${ids.length}`);
      for (const id of ids) {
        const move = MOVES.get(id);
        assert.equal(move.stance, "stand", `${where}: ${kind} ${id} 바닥 동작`);
        assert.equal(move.gear, "none", `${where}: ${kind} ${id} 도구`);
        assert.equal(move.need, null, `${where}: ${kind} ${id} 꼭 필요한 것`);
        picked.add(id);
      }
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
    // 고른 기본값은 훈련을 담고 시작해도 그대로
    await page.goto(`${baseUrl}/train/#strength`, { waitUntil: "load" });
    await gymRow(page, "코어").getByRole("button", { name: /에 담기$/ }).click();
    await page.goto("about:blank");
    await page.goto(`${baseUrl}/train/`, { waitUntil: "load" });
    await page.locator(".tw-run .tw-row").first().getByRole("button", { name: /에 담기$/ }).click();
    await page.locator('main a[href*="?run=today-"]').filter({ visible: true }).first().click();
    const runner = page.locator('.sq[role="dialog"]');
    await runner.waitFor();
    // 루틴은 동작이 정해져 있어요 → 자리 · 도구 칩 없음, 설정 값은 그대로(타이머 속 [다른 동작으로] 가 써요).
    assert.equal(await runner.locator("[data-kit-chip], .kit-today").count(), 0, "진행 화면에 자리 · 도구 칩 없음");
    assert.deepEqual(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SETUP_KEY), saved, "설정 › 근력 값 그대로");
    await context.close();
  }
} finally {
  await browser.close();
  await server?.close();
}

// 네트워크 기록: 자리 · 도구 값이 든 요청 0
const carries = (text) => SETUP_WORDS.test(text) || [...picked].some((id) => text.includes(id));
const leaks = sent.filter(({ url, body }) => { const u = new URL(url); return carries(decodeURIComponent(u.search)) || SETUP_WORDS.test(decodeURIComponent(u.hash)) || carries(body); });
assert.ok(picked.size > 0, "담은 동작 기록");
assert.deepEqual(leaks, [], `자리 · 도구가 요청에 실림: ${JSON.stringify(leaks.slice(0, 3))}`);
assert.ok(sent.length > 0, "요청 기록");
assert.deepEqual(errors, [], "콘솔 오류");
console.log(`e2e-page-kit-strength 통과 (${browserName}): 1280 · 800 · 360 손님 · 묶음 넷 · 루틴 아홉(동작 사전 · 맨몸) · 시간 10~20 · 상세 · 시작 → 준비 · 마무리 바닥 0 · 설정 › 근력 · 옛 키트 탭 없음 · axe 0 · 글자 맞춤 0 · 요청 ${sent.length}개 중 자리 · 도구 · 동작 0`);
