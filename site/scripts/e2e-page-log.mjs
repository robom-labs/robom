// 기록(/log/)·기록 상세(/log/<id>/) 를 실제 배포물(dist/static)에서 브라우저로 확인한다.
// 폭마다 가로 넘침·h1·미리 보기 띠·접근성(axe)·콘솔 오류를 보고, 탭·거르기·줄 고르기·시트·그래프 따라가기·공유 카드 창을 눌러 본다.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { logRoutes } from "./site-routes.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_LOG_PORT ?? 4194);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const viewports = [[360, 800], [390, 844], [768, 1024], [834, 1112], [1280, 800], [1440, 1000], [1920, 1080]]
  .filter(([width]) => !process.env.E2E_WIDTHS || process.env.E2E_WIDTHS.split(",").includes(String(width)));

// 윗줄 날씨는 바깥 서비스라 정해 둔 예보로 답한다.
function weatherFixture(url) {
  const base = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const next = new Date(Date.now() + 33 * 3_600_000).toISOString().slice(0, 10);
  const time = [base, next].flatMap((day) => Array.from({ length: 24 }, (_, hour) => `${day}T${String(hour).padStart(2, "0")}:00`));
  const fill = (make) => time.map((_, index) => make(index % 24));
  if (url.includes("air-quality")) return { hourly: { time, pm2_5: fill(() => 12) } };
  return {
    hourly: {
      time, temperature_2m: fill(() => 5), apparent_temperature: fill(() => 3), relative_humidity_2m: fill(() => 55), dew_point_2m: fill(() => -3),
      precipitation_probability: fill(() => 0), precipitation: fill(() => 0), wind_speed_10m: fill(() => 2), uv_index: fill(() => 1), weather_code: fill(() => 1),
    },
    daily: { sunrise: [`${base}T07:30`, `${next}T07:31`], sunset: [`${base}T17:15`, `${next}T17:15`] },
  };
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  return response;
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
try {
  for (const [width, height] of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    // 네이버 지도 열쇠를 넣고 빌드했더라도 시험은 바깥 지도 없이(그린 지도로) 본다.
    await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(weatherFixture(route.request().url())) }));
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(s4-weather 합친 뒤)
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    page.on("pageerror", (error) => errors.push(error.message));
    const phone = width < 768;
    const step = (name) => { if (process.env.E2E_VERBOSE) console.log(`  ${width}: ${name}`); };
    const wide = width >= 1100;

    // ── 기록 목록 ──
    step("목록");
    assert.equal((await open(page, "/log/"))?.status(), 200);
    assert.equal(await page.locator("h1").count(), 1, `${width}: h1`);
    assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: 미리 보기 띠`);
    assert.equal(await noOverflow(page), true, `${width}: /log/ 가로 스크롤`);
    // 맨 위는 가장 최근 기록 + 이번 주 7칸(§52 11-5). 12달 막대는 분석 칸에만
    assert.equal(await page.locator(".lg-now").isVisible(), true, `${width}: 최근 기록 카드`);
    assert.equal(await page.locator(".lg-wk7 li").count(), 7, `${width}: 이번 주 7칸`);
    assert.equal(await page.locator(".lg-mbar").count(), 0, `${width}: 목록 칸 막대 없음`);
    step("‹ 11월");
    await page.waitForFunction(() => { const b = document.querySelector(".lg-mnav-a"); return Boolean(b) && Object.keys(b).some((key) => key.startsWith("__react")); });
    await page.locator(".lg-mnav-a").first().click();
    await page.waitForFunction(() => document.querySelector(".lg-cal h3")?.textContent === "11월 달력");
    assert.match(page.url(), /\?m=2026-11$/, `${width}: 주소에 고른 달`);
    assert.equal(await page.locator(".lg-now").count(), 0, `${width}: 지난달엔 최근 카드 없음`);
    step("분석 → 막대 9월");
    await page.evaluate(() => { window.location.hash = "#analysis"; });
    await page.locator(".lg-mbar").first().waitFor();
    assert.equal(await page.locator(".lg-mbar").count(), 12, `${width}: 분석 칸 막대 12개`);
    await page.locator('.lg-mbar[data-m="9"]').click();
    await page.waitForFunction(() => document.querySelector(".lg-cal h3")?.textContent === "9월 달력");
    assert.match(page.url(), /\?m=2026-09$/, `${width}: 막대 → 그달 목록`);
    assert.match(await page.locator("#lg-list-title").innerText(), /^9월 기록/);
    step("이번 달");
    await page.locator('.lg-head button:has-text("이번 달")').click();
    await page.waitForFunction(() => document.querySelector(".lg-cal h3")?.textContent === "12월 달력");
    assert.doesNotMatch(page.url(), /\?m=/, `${width}: 이번 달은 주소에 달 없음`);
    const coralVisible = await page.locator(".ui-btn--primary:visible").count();
    assert.ok(coralVisible <= 1, `${width}: 코랄 ${coralVisible}개`);
    if (wide) {
      // 표 머리는 첫 화면 안쪽, 오른쪽 칸은 따라온다
      const pane = page.locator(".lg-pane-slot .lg-pane");
      assert.equal(await pane.isVisible(), true, `${width}: 고른 기록 칸`);
      // "이번 달"(12월)로 돌아왔으니 표에는 12월 기록만 있다
      await page.locator(".lg-table tbody tr:has-text('이지런')").first().click();
      assert.match(await pane.locator(".lg-pane-title").innerText(), /이지런/, `${width}: 줄 고르기`);
      assert.equal(await pane.locator(".ui-btn--primary").getAttribute("href"), "/log/2026-12-01-easy/");
      await page.locator('.lg-table th button:has-text("거리")').click();
      assert.equal(await page.locator('.lg-table th[aria-sort="descending"]').innerText().then((t) => t.trim()), "거리", `${width}: 거리 정렬`);
      assert.equal(await page.locator(".lg-week").count(), 0, `${width}: 정렬하면 주 묶음 없음`);
    } else {
      // 좁은 화면: 줄(카드)을 누르면 시트가 열리고 "자세히 보기"가 있다
      const opener = phone ? page.locator(".lg-card").first() : page.locator(".lg-table tbody tr[data-click]").first();
      await opener.click();
      const sheet = page.locator("dialog.lg-sheet[open]");
      await sheet.waitFor({ state: "visible" });
      assert.equal(await sheet.locator('a:has-text("자세히 보기")').getAttribute("href"), "/log/2026-12-03-tempo/", `${width}: 시트 자세히 보기`);
      assert.equal(await noOverflow(page), true, `${width}: 시트 가로 스크롤`);
      if (width === 390) await axe(page, `/log/ 시트 ${width}`);
      await sheet.locator('button[aria-label="닫기"]').click();
      await sheet.waitFor({ state: "detached" }).catch(() => {});
      assert.equal(await page.locator("dialog.lg-sheet[open]").count(), 0, `${width}: 시트 닫기`);
    }
    step("거르기");
    // 거르기: 헬스만 → 줄어들고, 지우면 그대로
    const total = await page.locator("#lg-list-title b").innerText();
    await page.locator('.lg-fgroup[aria-label="종류"] button:has-text("헬스")').click();
    await page.waitForFunction((n) => document.querySelector("#lg-list-title b")?.textContent !== n, total);
    await page.locator('.lg-filters button:has-text("필터 지우기")').click();
    await page.waitForFunction((n) => document.querySelector("#lg-list-title b")?.textContent === n, total);
    // 기록 가져오기 창: 휴대폰 앱 · 가민 두 줄(파일 올리기 없음)
    await page.locator('.lg-head button:has-text("기록 가져오기")').click();
    await page.locator(".lg-import .st-conn").first().waitFor();
    assert.equal(await page.locator(".lg-import .st-conn").count(), 2, `${width}: 가져오기 2줄`);
    await page.keyboard.press("Escape");
    assert.equal((await page.locator("body").innerText()).includes("파일 올리기"), false);
    if (width === 390 || width === 1440) await axe(page, `/log/ ${width}`);
    step("분석");
    // 분석 탭
    await page.locator('.lg-head .ui-seg button:has-text("분석")').click();
    await page.locator(".lg-weeks").waitFor();
    assert.equal(await noOverflow(page), true, `${width}: 분석 가로 스크롤`);
    // 워치·건강 분석(실력 예측 맨 위), 페이스 흐름은 "더 보기" 안(보드 PcHistory 분석)
    assert.match(await page.locator(".ins-an .ins-card").first().innerText(), /실력 예측/);
    await page.locator(".ins-more-btn").click();
    assert.equal(await page.locator(".ins-more-btn").getAttribute("aria-expanded"), "true");
    assert.equal(await noOverflow(page), true, `${width}: 분석 더 보기 가로 스크롤`);
    await page.locator('.lg-flow-dot[aria-label^="12.1 "]').click();
    assert.match(await page.locator(".lg-flow-tip").innerText(), /12\.1 이지런/);
    if (width === 390 || width === 1440) await axe(page, `/log/#analysis ${width}`);
    await page.locator('.lg-head .ui-seg button:has-text("목록")').click();
    await page.locator(".lg-list").waitFor();

    step("상세");
    // ── 기록 상세 ──
    for (const path of logRoutes) {
      if (width !== 390 && width !== 1440 && path !== logRoutes[0]) continue;
      assert.equal((await open(page, path))?.status(), 200, `${width}: ${path}`);
      assert.equal(await page.locator("h1").count(), 1, `${width}: ${path} h1`);
      assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: ${path} 띠`);
      assert.equal(await noOverflow(page), true, `${width}: ${path} 가로 스크롤`);
      assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, `${width}: ${path} 코랄 하나`);
      if (path === logRoutes[0] || width === 1440) await axe(page, `${path} ${width}`);
    }
    await open(page, logRoutes[0]);
    if (wide) {
      // 그래프 위를 움직이면 지도 점·숫자가 따라간다
      const before = await page.locator(".lgd-map-now").evaluate((node) => node.textContent);
      const plot = page.locator('.lgd-chart[data-k="pace"] .lgd-plot');
      await plot.scrollIntoViewIfNeeded();
      const box = await plot.boundingBox();
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
      await page.waitForFunction((prev) => document.querySelector(".lgd-map-now")?.textContent !== prev, before, { timeout: 5000 }).catch(() => {});
      assert.notEqual(await page.locator(".lgd-map-now").evaluate((node) => node.textContent), before, `${width}: 따라가기`);
      await page.locator('.lgd-table tbody th button:has-text("1")').first().click();
      assert.match(await page.locator(".lgd-map-now").innerText(), /0\.5/, `${width}: 1km 줄 → 지도`);
    }
    step("공유 창");
    // 공유 카드 창
    await page.locator(".ui-btn--primary:visible").click();
    const dialog = page.locator("dialog[open]");
    await dialog.locator("#lgd-share-title").waitFor();
    assert.equal(await dialog.locator(".ui-btn--primary").count(), 1, `${width}: 창의 코랄 하나`);
    await dialog.locator('button:has-text("평균 페이스")').click();
    assert.equal(await dialog.locator('button:has-text("평균 페이스")').getAttribute("aria-pressed"), "false");
    if (width === 390 || width === 1440) await axe(page, `공유 창 ${width}`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));

    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log(`log e2e: ${viewports.length} viewports · /log/ + ${logRoutes.length} 상세 · overflow 0 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
