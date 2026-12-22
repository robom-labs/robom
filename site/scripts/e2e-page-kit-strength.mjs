// 훈련 › 근력(12/20 다섯째 판: 달리기 전 · 달린 뒤 · 쉬는 날 · 보강 루틴 아홉) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 손님(PC 1280 · 태블릿 800 · 폰 360): 루틴 아홉을 모두 담아 보고 저장된 동작이 전부 사전에 있고 맨몸 · 꼭 필요한 것 없음 · 상세의 동작 이름 = 사전 이름 ·
// 시간 단계 10 · 15 · 20 · 러닝과 함께 [시작] → 진행 화면(준비 → 러닝 → 근력 → 마무리) · 준비 · 마무리 = 서서 · 맨몸뿐 ·
// 보이는 코랄 1개 · 가로 넘침 0 · axe 0 · 글자 맞춤 0 · 콘솔 오류 0 · 옛 키트 탭(자리 · 도구 칩 · 다시 뽑기 · 근육 지도 · 헬스 탭 링크)은 없어진 것 확인
// 설정 › 근력(서서만 · 바닥 OK · 맨몸 · 밴드)은 그대로: 고른 값이 진행 화면 칩으로 이어짐.
// 네트워크 기록: 자리 · 도구 값 · 고른 동작이 든 요청 0(주소 · 본문 · 주소 조각).
// BROWSER=webkit 로 웹킷. E2E_KIT_PORT 로 포트(기본 5182).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { visibleCoral } from "./lib/coral.mjs";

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
  const found = await page.evaluate(() => window.__fitcheck(document.querySelector("main")));
  if (full > size.height) await page.setViewportSize(size);
  assert.deepEqual(found, [], `${name} 글자 맞춤: ${JSON.stringify(found.slice(0, 5))}`);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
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
    if (width < 600) {
      // 휴대폰(시안 2판 StrA): 큰 그림 루틴 셋 + 다른 루틴 줄 → 누르면 루틴 안(동작 줄 · [시작]).
      const big = page.locator('.t3t-list[aria-label="근력 루틴"] .t3t-gym');
      await big.first().waitFor();
      assert.equal((await tabs(page).locator('[aria-selected="true"]').innerText()).trim(), "근력", `${where}: #strength → 근력 탭`);
      assert.equal(await page.locator(GONE).count(), 0, `${where}: 옛 키트 탭 · 헬스 탭 없음`);
      assert.equal(await page.evaluate((key) => localStorage.getItem(key), SETUP_KEY), null, `${where}: 열기만 하면 자리 · 도구를 저장하지 않음`);
      assert.deepEqual(await big.locator(".t3t-name b").allInnerTexts(), ["하체", "코어", "종아리"], `${where}: 그림 루틴 셋`);
      const more = page.locator('.t3t-more[aria-label="다른 근력 루틴"] button');
      assert.deepEqual(await more.locator("b").allInnerTexts(), ["달리기 전 몸풀기", "한 발 안정", "엉덩이 · 햄스트링", "무릎 보강", "발목 · 종아리 보강", "골반 보강"], `${where}: 다른 루틴 여섯(모두 아홉)`);
      assert.equal(await noOverflow(page), true, `${where}: 가로 넘침`);
      await axe(page, `근력 ${where}`);
      await fit(page, `근력 ${where}`);
      // 아홉 루틴을 하나씩 열어 동작 이름이 사전 이름인지 본다.
      const names = new Set([...MOVES.values()].map((move) => move.name));
      for (let index = 0; index < 9; index += 1) {
        const row = index < 3 ? big.nth(index) : more.nth(index - 3);
        await row.click();
        const detail = page.locator(".t3s");
        await detail.locator(".t3s-moves").waitFor();
        const moves = await detail.locator(".t3s-name > b").allInnerTexts();
        assert.ok(moves.length >= 3, `${where}: 루틴 ${index + 1} 동작 ${moves.length}`);
        for (const name of moves) assert.ok(names.has(name), `${where}: 동작 이름 ${name}`);
        if (index === 1) {
          // 동작 하나를 누르면 아래 판(그림 · 근육)
          await detail.locator(".t3s-move").first().click();
          await page.locator(".t3s-sheet").waitFor();
          await axe(page, `근력 동작 판 ${where}`);
          await page.keyboard.press("Escape");
          await page.locator(".t3s-sheet").waitFor({ state: "detached" });
          await axe(page, `근력 루틴 안 ${where}`);
        }
        await page.getByRole("button", { name: "근력 목록으로" }).click();
        await big.first().waitFor();
      }
      // 코어 [시작] → 오늘에 담기고(사전 동작 · 맨몸) 진행 화면: 준비 → 근력 → 마무리, 준비 · 마무리는 서서 · 맨몸뿐
      await big.nth(1).click();
      await page.locator(".t3s-start").click();
      await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes('"strength"'), DAYS_KEY);
      const gyms = await savedGyms(page);
      assert.equal(gyms.length, 1, `${where}: 근력 하나 담김`);
      assertMoves(gyms[0].moves.map((move) => move.moveId), `${where} 코어`);
      const runner = page.locator('.sq[role="dialog"]');
      await runner.waitFor();
      const kinds = await runner.locator(".sq-plan > li").evaluateAll((els) => els.map((el) => el.dataset.kind));
      // 근력만 담긴 날은 근력만(tests/today-line 「근력만 한 날」), 러닝이 있는 날은 준비 · 근력 · 마무리.
      const plain = kinds.filter((kind) => kind !== "run");
      assert.ok(JSON.stringify(plain) === JSON.stringify(["strength"]) || JSON.stringify(plain) === JSON.stringify(["warmup", "strength", "cooldown"]), `${where}: 근력 차례 ${kinds}`);
      for (const kind of ["warmup", "cooldown"].filter((each) => plain.includes(each))) {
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
      continue;
    }
    await page.locator(".tw-gym").waitFor();
    assert.equal((await tabs(page).locator('[aria-selected="true"]').innerText()).trim(), "근력", `${where}: #strength → 근력 탭`);
    assert.equal(await page.locator(GONE).count(), 0, `${where}: 옛 키트 탭 · 헬스 탭 없음`);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), SETUP_KEY), null, `${where}: 열기만 하면 자리 · 도구를 저장하지 않음`);
    const groups = await page.locator(".tw-gym .tw-gym-group").evaluateAll((els) => Object.fromEntries(els.map((el) => [el.getAttribute("aria-label"), [...el.querySelectorAll(".tw-row .tw-row-t b")].map((name) => name.textContent)])));
    assert.deepEqual(groups, GROUPS, `${where}: 묶음 넷 · 루틴 아홉`);
    assert.ok((await visibleCoral(page)).length <= 1, `${where}: 보이는 코랄 1개까지 ${await visibleCoral(page)}`);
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
      // 되돌리기 칸(undo)에는 방금 뺀 이름이 남는 것이 맞다 → 훈련 줄(lines)에서 빠졌는지를 본다.
      await gymRow(page, name).getByRole("button", { name: /에 담기$/ }).waitFor();
      assert.deepEqual(await savedGyms(page), [], `${where}: ${name} 빠짐`);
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
    if (width >= 768) { // 타이머와 [시작]은 휴대폰에서만
      await page.locator(".tw-run .tw-row").first().getByRole("button", { name: /빼기$/ }).waitFor();
      assert.equal(await start.count(), 0, `${where}: 시작 없음`);
      await context.close();
      continue;
    }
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
    // 고른 기본값이 시작하는 화면의 칩으로(오늘 표시 없음). 칩은 이 기기가 동작을 고르는 근력(전에 담은 줄 · 앱이 담은 줄)에만 있고,
    // 근력 탭에서 담은 루틴은 담은 동작 그대로라 칩이 없다 — 두 가지를 한날에 두고 둘 다 본다.
    await page.goto(`${baseUrl}/train/#strength`, { waitUntil: "load" });
    await gymRow(page, "코어").getByRole("button", { name: /에 담기$/ }).click();
    await gymRow(page, "코어").getByRole("button", { name: /서 빼기$/ }).waitFor();
    const coreMoves = (await savedGyms(page)).find((block) => block.title === "코어").moves.map((move) => move.moveId);
    await page.evaluate((key) => {
      const days = JSON.parse(localStorage.getItem(key));
      days.lines[0].blocks.push({ id: "b-template", kind: "strength", title: "근력 10분", min: 10, routineId: "strength-10" });
      localStorage.setItem(key, JSON.stringify(days));
    }, DAYS_KEY);
    await page.goto("about:blank");
    await page.goto(`${baseUrl}/train/`, { waitUntil: "load" });
    await page.locator(".tw-run .tw-row").first().getByRole("button", { name: /에 담기$/ }).click();
    await page.setViewportSize({ width: 390, height: 844 }); // 시작은 휴대폰 크기에서만
    await page.goto(`${baseUrl}/plan/`, { waitUntil: "load" }); // 시안 2판 TrainA: 휴대폰 [시작]은 내 플랜 오늘 칸에
    await page.locator('main a[href*="?run=today-"]').filter({ visible: true }).first().click();
    const runner = page.locator('.sq[role="dialog"]');
    const planRow = (title) => runner.locator('.sq-plan > li[data-kind="strength"]').filter({ has: page.locator(`.sq-plan-t:text-is("${title}")`) });
    const movesOf = (title) => planRow(title).locator(".sq-plan-more li[data-move]").evaluateAll((els) => els.map((el) => el.dataset.move));
    await planRow("코어").locator(".sq-plan-b").click();
    await planRow("코어").locator(".sq-plan-more").waitFor();
    assert.deepEqual(await movesOf("코어"), coreMoves, "근력 탭에서 담은 루틴은 담은 동작 그대로");
    assert.equal(await runner.locator("[data-kit-chip]").count(), 0, "담은 루틴에는 자리 · 도구 칩 없음");
    await planRow("근력 10분").locator(".sq-plan-b").click();
    await runner.locator('[data-kit-chip="floor"]').waitFor();
    assert.equal((await runner.locator('[data-kit-chip="floor"]').innerText()).trim(), "바닥 OK", "설정 → 진행 화면 자리 칩");
    assert.equal((await runner.locator('[data-kit-chip="band"]').innerText()).trim(), "밴드", "설정 → 진행 화면 도구 칩");
    assert.ok((await movesOf("근력 10분")).length >= 2, "고른 동작이 나옴");
    for (const id of await movesOf("근력 10분")) picked.add(id);
    assert.equal(await runner.locator(".kit-today").count(), 0, "기본값이라 오늘 표시 없음");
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
