// 기록 상세(/log/<id>/) 를 실제 배포물(dist/static)에서 브라우저로 확인한다(기록 목록 /log/ · 기록 넣기 /log/new/ 는 e2e-page-log-sync.mjs).
// 폭마다 가로 넘침·h1·미리 보기 띠·접근성(axe)·콘솔 오류를 보고, 그래프 따라가기·코랄 "기록 카드"(카드 · [저장] 칸으로)를 눌러 본다.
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
  await page.waitForFunction(() => !document.querySelector(".sh-main") || document.documentElement.dataset.shellKeys === "ready"); // 틀까지 살아난 뒤(붙이는 중에 누르면 사라짐)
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
    const step = (name) => { if (process.env.E2E_VERBOSE) console.log(`  ${width}: ${name}`); };
    const wide = width >= 1100;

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
    step("기록 카드");
    // 기록 카드(20-P2): 공유 카드 창은 없어졌고, 코랄 "기록 카드" 하나가 카드 · [저장] 칸(#lgd-cert)으로 데려가요.
    assert.equal(await page.locator("#lgd-share-title").count(), 0, `${width}: 옛 공유 카드 창 없음`);
    assert.equal(await page.locator("dialog[open]").count(), 0, `${width}: 열린 창 없음`);
    const coral = page.locator(".ui-btn--primary:visible, .ds-btn--primary:visible");
    assert.equal(await coral.count(), 1, `${width}: 쪽의 코랄 하나`);
    assert.equal(((await coral.innerText()) ?? "").trim(), "기록 카드", `${width}: 코랄 글자`);
    assert.equal(await coral.getAttribute("href"), "#lgd-cert", `${width}: 코랄은 기록 카드 칸으로`);
    await coral.click();
    await page.waitForFunction(() => window.location.hash === "#lgd-cert");
    const cert = page.locator('#lgd-cert [data-cert-box="record"]');
    await cert.locator("svg.rc").waitFor();
    await page.waitForFunction(() => { const box = document.querySelector("#lgd-cert")?.getBoundingClientRect(); return Boolean(box) && box.top < window.innerHeight && box.bottom > 0; });
    assert.equal(await page.locator("dialog[open]").count(), 0, `${width}: 눌러도 창이 안 뜸`);
    assert.equal(await cert.locator("[data-cert-save]").count(), 1, `${width}: [저장] 하나`);
    assert.equal(await cert.locator("[data-cert-go]").count(), 0, `${width}: 미리 보기 기록 = [인증] 없음`);
    assert.equal(await page.locator(".ui-btn--primary:visible, .ds-btn--primary:visible").count(), 1, `${width}: 기록 카드 칸에 코랄을 더하지 않음`);
    // 같은 날 기록이 여럿이면 칩으로 묶음을 고른다(하나는 늘 남음).
    const chips = cert.locator(".cb-chip");
    if (await chips.count() > 1) {
      await chips.nth(1).click();
      assert.equal(await chips.nth(1).getAttribute("aria-pressed"), "false", `${width}: 칩 끄기`);
      await chips.nth(1).click();
      assert.equal(await chips.nth(1).getAttribute("aria-pressed"), "true", `${width}: 칩 다시 켜기`);
    }
    assert.equal(await noOverflow(page), true, `${width}: 기록 카드 가로 넘침`);
    if (width === 390 || width === 1440) await axe(page, `기록 카드 ${width}`);

    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log(`log e2e: ${viewports.length} viewports · ${logRoutes.length} 상세 · overflow 0 · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
