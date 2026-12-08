// 훈련(/train/) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다(REVISION §50, 보드 PcTrain25Run·Gym·Diet).
// PC(1440·1280): 카드 40 → 오른쪽 자세히 보기(따라옴), 거르기(목적·별 여러 개·장소)·정렬·결과 수, 프리미엄 3개(숫자 없음) · 태블릿(834)·휴대폰(390): 시트·거르기 접기.
// 헬스(몸 지도 확대·동작 자세히 틀·프로그램 주차)·식단(일~토 칸·달리기 시각 규칙·장보기), 가로 넘침·접근성(axe)·콘솔 오류·화면에 보이는 코랄 주 버튼 1개.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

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
const tab = (page, name) => page.locator(`.tr-tabs .ui-seg button:has-text("${name}")`).click();
const shownCount = async (page) => Number(await page.locator(".tr-count .num").innerText());
const watchErrors = (page) => {
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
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
  // ── PC ──
  for (const [width, height] of [[1440, 1000], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.equal(await page.locator(".tr-card").count(), 40, `${width}: 카드 40`);
    // 카드 그림은 모두 높이 44px(같은 바닥선).
    const heights = await page.locator(".tr-card .tr-mini").evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().height)))]);
    assert.deepEqual(heights, [44], `${width}: 그림 높이 ${heights}`);
    const panel = page.locator(".tr-panel");
    assert.equal(await panel.isVisible(), true, `${width}: 자세히 보기 칸`);
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).position), "sticky", `${width}: 칸이 따라온다`);
    assert.equal(await panel.locator("h2").innerText(), "롱런", `${width}: 기본은 오늘 플랜`);
    assert.deepEqual(await visiblePrimary(page), ["플랜에 넣기"], `${width}: 보이는 코랄 주 버튼 1개`);
    // 카드 누르기 → 자세히 보기 바뀜(쪽 이동 아님)
    await page.locator('.tr-card:has(.tr-card-pick:text-is("템포런")) .tr-card-pick').click();
    assert.equal(await panel.locator("h2").innerText(), "템포런", `${width}: 고른 훈련`);
    assert.doesNotMatch(page.url(), /\.rsc/, `${width}: 고르기는 쪽 이동이 아니다`);
    // 시간 고르기 → 요약 칸의 시간이 바뀐다
    const quick = panel.locator('.tr-time-quick button[aria-pressed="false"]').first();
    const label = await quick.innerText();
    await quick.click();
    assert.equal(await panel.locator(".tr-sum dd").first().innerText(), label, `${width}: 시간 바꾸기`);
    // 플랜에 넣기 → 넣음
    await panel.locator(".ui-btn--primary").click();
    assert.match(await panel.locator(".ui-btn--primary").innerText(), /플랜에 넣음/);
    // 거르기: 목적 회복 → 개수 = 카드 수
    assert.equal(await shownCount(page), 40);
    await page.locator('[aria-label="목적"] button:has-text("회복")').click();
    const recN = await shownCount(page);
    assert.ok(recN > 0 && recN < 40, `${width}: 회복 ${recN}`);
    assert.equal(await page.locator(".tr-card").count(), recN);
    for (const text of await page.locator(".tr-card .tr-pur").allInnerTexts()) assert.equal(text, "회복");
    await page.locator(".tr-clear").click();
    // 별 여러 개: ★4 + ★5 = 14 + 7
    await page.locator('[aria-label="별 4개 · 힘들게"]').click();
    await page.locator('[aria-label="별 5개 · 아주 힘들게"]').click();
    assert.equal(await shownCount(page), 21, `${width}: 별 4·5`);
    await page.locator('[aria-label="장소"] button:has-text("러닝머신")').click();
    assert.equal(await shownCount(page), 0);
    assert.match(await page.locator(".tr-empty").innerText(), /조건 하나를 빼 볼까요/);
    await page.locator(".tr-empty button").click();
    assert.equal(await shownCount(page), 21, `${width}: 장소 조건 빼기`);
    await page.locator(".tr-clear").click();
    assert.equal(await shownCount(page), 40, `${width}: 조건 지우기`);
    // 정렬: 짧은 순 → 첫 카드가 가장 짧다
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("짧은 순")').click();
    assert.match(await page.locator(".tr-card .tr-card-foot b").first().innerText(), /^(15|20)분$/, `${width}: 짧은 순`);
    await page.locator('.ui-seg[aria-label="정렬"] button:has-text("기본순")').click();
    // 프리미엄 3개: 자물쇠, 본 훈련 페이스 숫자는 화면에 없다
    assert.equal(await page.locator(".tr-card[data-locked]").count(), 3);
    await page.locator('.tr-card:has(.tr-card-pick:text-is("레이스 페이스런")) .tr-card-pick').click();
    assert.match(await panel.locator(".ui-btn--primary").innerText(), /내 대회 페이스로 열기/);
    assert.match(await panel.locator(".tr-steps").innerText(), /프리미엄/);
    assert.doesNotMatch(await panel.locator(".tr-steps").innerText(), /5:00\/km/, `${width}: 잠긴 페이스 숫자 없음`);
    // 찾기 주소(#id)로 들어오면 그 훈련이 열린다.
    await page.goto("about:blank");
    await open(page, "/train/#yasso-800");
    assert.equal(await panel.locator("h2").innerText(), "야소 800", `${width}: #id 로 열기`);
    if (width === 1440) {
      await open(page, "/train/");
      await axe(page, "훈련 1440");
      await page.screenshot({ path: resolve(outputDir, `train-run-${width}.png`), fullPage: true });
      // ── 헬스: 몸 지도 → 확대 → 전신, 동작 자세히 틀, 프로그램 주차 ──
      await tab(page, "헬스");
      await page.waitForSelector(".tr-stage .tr-full");
      await page.waitForFunction(() => { const img = document.querySelector(".tr-stage .tr-full"); return img.complete && img.naturalWidth > 0; });
      assert.ok(await page.locator(".tr-dot").count() >= 5, "몸 지도 점");
      await page.locator('.tr-dot[aria-label="종아리 보기"]').click();
      await page.waitForSelector(".tr-zimg img");
      assert.equal(await page.locator("#tr-part-title").innerText(), "종아리");
      await page.locator('.tr-zc button[aria-label="더 크게"]').click();
      assert.match(await page.locator(".tr-zimg").getAttribute("style"), /scale\(1\.5\)/);
      await page.locator(".tr-inset").click();
      await page.waitForSelector(".tr-stage .tr-full");
      assert.match(await page.locator(".tr-movelist").innerText(), /카프레이즈/);
      assert.equal(await page.locator(".tr-mtb tr").count(), 7, "동작 자세히: 같은 틀 7줄");
      assert.equal(await page.locator(".tr-ph").count(), 0, "사진 준비 중 칸 없음");
      await page.locator('.tr-pchips button:has-text("허벅지 앞")').click();
      await page.locator(".tr-movelist button").filter({ has: page.locator(".tr-mv-t b", { hasText: /^스쿼트/ }) }).click();
      await page.waitForFunction(() => [...document.querySelectorAll(".tr-seq img")].length === 3 && [...document.querySelectorAll(".tr-seq img")].every((img) => img.complete && img.naturalWidth > 0));
      await page.locator(".tr-glow-btn").click();
      assert.equal(await page.locator(".tr-shot-glow").count(), 3, "근육 빛 판");
      await page.locator('.tr-pgs button:has-text("러너 종아리 강화")').click();
      assert.equal(await page.locator(".tr-wk button").count(), 4, "4주 프로그램");
      await page.locator('.tr-wk button:has-text("3주")').click();
      assert.match(await page.locator(".tr-ab").innerText(), /3주 · A/);
      assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 따라 하기"], "헬스: 코랄 1개");
      await axe(page, "헬스 1440");
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      // ── 식단: 일~토 칸, 달리기 시각을 바꾸면 시간표가 다시 계산된다 ──
      await tab(page, "식단");
      assert.equal(await page.locator(".tr-dweek li").count(), 7, "일~토 7칸");
      assert.match(await page.locator('.tr-dweek button[aria-pressed="true"]').innerText(), /오늘/);
      assert.match(await page.locator(".tr-tl").innerText(), /롱런 90분/);
      assert.match(await page.locator(".tr-tl").innerText(), /꿀물·젤/, "75분 넘는 달리기: 달리는 중 간식");
      const before = await page.locator(".tr-tl").innerText();
      await page.locator('[aria-label="달리기 시각"] button:has-text("오전 7:00")').click();
      const after = await page.locator(".tr-tl").innerText();
      assert.notEqual(after, before, "시각을 바꾸면 시간표가 바뀐다");
      assert.match(after, /아침밥은 끝난 뒤에 먹어요/, "아침 달리기: 전 간식");
      await page.locator(".tr-dweek button").nth(3).click();
      assert.ok(await page.locator(".tr-tl li").count() >= 4);
      assert.ok(await page.locator(".tr-shop li").count() >= 8, "장보기 목록");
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
    assert.deepEqual(await visiblePrimary(page), [], `${width}: 코랄은 시트에만`);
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
    assert.deepEqual(await visiblePrimary(page), [await sheet.locator(".ui-btn--primary").innerText()], `${width}: 시트 주 버튼`);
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
      await tab(page, "헬스");
      assert.equal(await noOverflow(page), true, `${width}: 헬스 가로 스크롤`);
      await axe(page, `헬스 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
      await tab(page, "식단");
      assert.equal(await noOverflow(page), true, `${width}: 식단 가로 스크롤`);
      await axe(page, `식단 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log(`train (${browserName}): 1440·1280·834·768·390·360 · 자세히 보기 칸/시트 · 거르기(별 여러 개)·정렬 · 프리미엄 3 · 헬스 몸 지도·동작 틀·주차 · 식단 규칙·장보기 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
