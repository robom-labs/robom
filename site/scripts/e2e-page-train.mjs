// 훈련(/train/) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다(LAYOUT_MAP §4).
// PC(1440·1280): 카드 → 오른쪽 상세 칸, 거르기·정렬·결과 수, 사전 체험(localStorage) · 태블릿(834): 시트 · 휴대폰(390): 시트·거르기 접기.
// 헬스(사진 묶음)·식단 탭, 저장이 막힌 브라우저, 가로 넘침·접근성(axe)·콘솔 오류·화면에 보이는 코랄 주 버튼 1개.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { abortedByLeaving } from "./e2e-nav-abort.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TRAIN_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const outputDir = process.env.SHOTS_DIR || fileURLToPath(new URL("../screenshots/train/", import.meta.url));
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visiblePrimary = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("dialog:not([open])"); }).map((el) => el.textContent.trim()));
async function axe(page, name) {
  // 칩·버튼 색 바뀜(0.12초)이 끝난 뒤에 잰다(바뀌는 중간 색을 대비 위반으로 읽지 않게).
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector(".tr-card-pick"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
const shownCount = async (page) => Number(await page.locator(".tr-count .num").innerText());
const watchErrors = (page) => {
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error" && !abortedByLeaving(page, message)) errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
  // 고르기·탭 바꾸기가 쪽 자료(.rsc)를 다시 받으려 하면 안 된다(정적 배포에는 없다).
  page.on("response", (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => { if (!/ERR_ABORTED|cancel/i.test(request.failure()?.errorText ?? "")) errors.push(`request failed: ${request.url()}`); });
  return errors;
};

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

try {
  // ── PC 1440 ──
  for (const [width, height] of [[1440, 1000], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    assert.equal(await page.locator("h1").innerText(), "훈련");
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.equal(await page.locator(".tr-rec").count(), 3, `${width}: 추천 3`);
    assert.equal(await page.locator(".tr-card").count(), 18, `${width}: 카드 18`);
    // 카드 2열 + 오른쪽 상세 칸(따라옴).
    const [a, b, c] = await Promise.all([0, 1, 2].map((i) => page.locator(".tr-card").nth(i).boundingBox()));
    assert.ok(a && b && c && Math.abs(a.y - b.y) < 2 && c.y > a.y + 10, `${width}: 카드 2열`);
    const panel = page.locator(".tr-panel");
    assert.equal(await panel.isVisible(), true, `${width}: 상세 칸`);
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).position), "sticky", `${width}: 상세 칸이 따라온다`);
    assert.equal(await panel.locator("h2").innerText(), "1km 반복", `${width}: 기본은 추천 1번`);
    assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 보내기"], `${width}: 보이는 코랄 주 버튼 1개`);
    // 카드 누르기 → 상세 칸 바뀜 + 주소 #id
    await page.locator('.tr-card:has(.tr-card-pick:text-is("템포런")) .tr-card-pick').click();
    assert.equal(await panel.locator("h2").innerText(), "템포런", `${width}: 고른 훈련`);
    assert.doesNotMatch(page.url(), /\.rsc/, `${width}: 고르기는 쪽 이동이 아니다`);
    // 시간 조절은 구간 표를 다시 계산한다.
    const before = await panel.locator(".tr-time-v .num").innerText();
    await panel.locator('button[aria-label="5분 늘리기"]').click();
    assert.equal(Number(await panel.locator(".tr-time-v .num").innerText()), Number(before) + 5, `${width}: 시간 +5`);
    // 거르기: 목적 회복 → 개수 = 카드 수, 지우기
    const total = await shownCount(page);
    assert.equal(total, 40);
    await page.locator('[aria-label="목적"] button:has-text("회복")').click();
    const recN = await shownCount(page);
    assert.ok(recN > 0 && recN < total, `${width}: 회복 ${recN}`);
    assert.equal(await page.locator(".tr-card").count(), recN, `${width}: 회복 카드 수`);
    for (const text of await page.locator(".tr-card .tr-pur").allInnerTexts()) assert.equal(text, "회복");
    await page.locator('[aria-label="장소"] button:has-text("트랙")').click();
    if (await shownCount(page) === 0) {
      assert.match(await page.locator(".tr-empty").innerText(), /조건 하나를 빼 볼까요/);
      await page.locator(".tr-empty button").click();
      assert.ok(await shownCount(page) > 0, `${width}: 조건 빼기`);
    }
    await page.locator(".tr-clear").click();
    assert.equal(await shownCount(page), total, `${width}: 필터 지우기`);
    // 정렬: 짧은 순 → 첫 카드가 가장 짧다
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("짧은 순")').click();
    const firstMinutes = await page.locator(".tr-card").first().locator(".tr-meta-it").nth(1).innerText();
    assert.match(firstMinutes, /^\s*(15|20)분/, `${width}: 짧은 순 ${firstMinutes}`);
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("추천순")').click();
    // 더 보기 → 40개
    await page.locator(".tr-more").click();
    assert.equal(await page.locator(".tr-card").count(), 40, `${width}: 모두 보기`);
    // 프리미엄 사전 체험: 3개까지, 브라우저에 남는다.
    const lockedCard = page.locator(".tr-card[data-locked]").first();
    const lockedName = await lockedCard.locator("h3").innerText();
    await lockedCard.locator(".tr-taste").click();
    await page.waitForFunction(() => /남은 2\/3/.test(document.querySelector(".tr-taste-band")?.textContent ?? ""));
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("robom:train:taste:v1"))).length, 1);
    assert.equal(await page.locator(`.tr-card:has(.tr-card-pick:text-is("${lockedName}"))`).getAttribute("data-locked"), null, `${width}: 연 훈련은 잠김 풀림`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => /남은 2\/3/.test(document.querySelector(".tr-taste-band")?.textContent ?? ""));
    // 내 훈련 탭
    await page.locator('.tr-libtabs button:has-text("내 훈련")').click();
    assert.equal(await page.locator(".tr-card").count(), 5, `${width}: 내 훈련 5`);
    assert.match(await page.locator(".tr-mine-head").innerText(), /3\/3/);
    await page.locator('.tr-libtabs button:has-text("전체 훈련")').click();
    // 상세 칸 ✕ 닫기 → 목록이 넓어진다
    await panel.locator('button[aria-label="설명 닫기"]').click();
    assert.equal(await page.locator(".tr-body[data-panel]").count(), 0, `${width}: 상세 칸 닫기`);
    await page.locator(".tr-card-pick").first().click();
    assert.equal(await page.locator(".tr-body[data-panel]").count(), 1, `${width}: 다시 열기`);
    // 찾기 주소(#id)로 들어오면 그 훈련이 열린다. 다른 쪽에서 들어오는 경우로 본다
    // (같은 쪽 안에서 #만 바꾸는 이동은 틀의 라우터가 .rsc 를 계속 다시 받는 문제가 있어 따로 보고함).
    await page.goto("about:blank");
    await open(page, "/train/#yasso-800");
    assert.equal(await panel.locator("h2").innerText(), "야소 800", `${width}: #id 로 열기`);
    if (width === 1440) {
      await page.evaluate(() => localStorage.clear());
      await open(page, "/train/");
      await axe(page, "훈련 1440");
      await page.screenshot({ path: resolve(outputDir, `train-run-${width}.png`), fullPage: true });
      // 헬스: 스쿼트 사진 묶음(순서 3장 · 잘된 자세 | 실수), 없는 사진은 "사진 준비 중".
      await page.locator('.ui-head .ui-seg button:has-text("헬스")').click();
      await page.waitForSelector(".tr-seq img");
      assert.equal(await page.locator(".tr-seq img").count(), 3, "스쿼트 순서 사진 3장");
      await page.waitForFunction(() => [...document.querySelectorAll(".tr-seq img")].every((img) => img.complete && img.naturalWidth > 0));
      assert.ok(await page.locator(".tr-ph").count() >= 2, "실수 사진 자리");
      assert.match(await page.locator(".tr-pairs").innerText(), /사진 준비 중/);
      await page.locator(".tr-glow-btn").click();
      assert.equal(await page.locator(".tr-shot-glow").count(), 3, "근육 빛 판");
      await page.locator('[aria-label="몸 부위"] button:has-text("몸통")').click();
      assert.equal(await page.locator(".tr-seq .tr-ph").count(), 3, "사진 없는 동작은 준비 중 3장");
      assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 보내기"], "헬스: 코랄 1개");
      await axe(page, "헬스 1440");
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      await page.locator('.ui-head .ui-seg button:has-text("식단")').click();
      assert.equal(await page.locator(".tr-meals li").count(), 4, "식단 4끼");
      await page.locator(".tr-swap").first().click();
      assert.match(await page.locator(".tr-swap").first().innerText(), /2\/2/);
      await axe(page, "식단 1440");
      await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    }
    assert.equal(await noOverflow(page), true, `${width}: 끝 가로 스크롤`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 태블릿·휴대폰: 시트 ──
  for (const [width, height] of [[834, 1112], [768, 1024], [390, 844], [360, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.equal(await page.locator(".tr-panel").isVisible(), false, `${width}: 오른쪽 칸 없음`);
    const primary = await visiblePrimary(page);
    if (width < 768) assert.equal(primary.length, 1, `${width}: 휴대폰 코랄 1개 (${primary})`);
    else assert.deepEqual(primary, [], `${width}: 태블릿은 시트에만 코랄`);
    if (width < 768) {
      assert.equal(await page.locator(".tr-fbody").isVisible(), false, `${width}: 거르기 접힘`);
      await page.locator(".tr-ftoggle").click();
      assert.equal(await page.locator(".tr-fbody").isVisible(), true, `${width}: 거르기 펼침`);
      for (const box of await page.locator(".tr-frow .ui-chip").evaluateAll((els) => els.slice(0, 6).map((el) => el.getBoundingClientRect().height))) assert.ok(box >= 44, `${width}: 칩 높이 ${box}`);
      await page.locator(".tr-ftoggle").click();
    }
    await page.locator(".tr-card-pick").nth(2).click();
    const sheet = page.locator("dialog.tr-sheet[open]");
    await sheet.waitFor();
    const title = await sheet.locator("h2").innerText();
    assert.ok(title.length > 0, `${width}: 시트 제목`);
    assert.deepEqual(await visiblePrimary(page).then((list) => list.filter((text) => text !== "앱에서 달리기 90분")), [await sheet.locator(".ui-btn--primary").innerText()], `${width}: 시트 주 버튼`);
    const box = await sheet.boundingBox();
    if (width < 768) assert.ok(box && Math.round(box.x) === 0 && box.y > 40, `${width}: 아래 시트`);
    else assert.ok(box && box.x > width * 0.3 && box.width <= width * 0.7, `${width}: 오른쪽 시트`);
    if (width === 390 || width === 834) await axe(page, `훈련 시트 ${width}`);
    // 시트 안 비슷한 훈련 → 내용 바뀜
    await sheet.locator(".tr-sim button").first().click();
    assert.notEqual(await sheet.locator("h2").innerText(), title, `${width}: 비슷한 훈련으로`);
    await sheet.locator('button[aria-label="설명 닫기"]').click();
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: 시트 닫기`);
    if (width === 390 || width === 834) {
      await axe(page, `훈련 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-run-${width}.png`), fullPage: true });
      await page.locator('.ui-head .ui-seg button:has-text("헬스")').click();
      assert.equal(await noOverflow(page), true, `${width}: 헬스 가로 스크롤`);
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      await page.locator('.ui-head .ui-seg button:has-text("식단")').click();
      assert.equal(await noOverflow(page), true, `${width}: 식단 가로 스크롤`);
      await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 저장이 막힌 브라우저: 사전 체험은 이 화면 안에서만 기억하고 오류가 없다 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    await context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });
    });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    await page.locator(".tr-more").click();
    await page.locator(".tr-card[data-locked] .tr-taste").first().click();
    await page.waitForFunction(() => /남은 2\/3/.test(document.querySelector(".tr-taste-band")?.textContent ?? ""));
    assert.deepEqual(errors, [], "저장 막힘: 오류 없음");
    await context.close();
  }
  console.log(`train (${browserName}): 1440·1280·834·768·390·360 · 상세 칸/시트 · 거르기·정렬 · 사전 체험 · 헬스·식단 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
