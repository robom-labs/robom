// 검색에서 들어오는 새 쪽(SEO_PLAN 5-6·5-8)을 실제 정적 결과(dist/static)에서 브라우저로 연다:
// 대회 모아 보기(달·지역·거리·이번 주말) · 페이스 계산기 · 기온별 러닝 복장 · 러닝 코스 한 곳 · 대회 목록의 서버 링크 · 대회 상세의 가까운 러닝 코스.
// 폭 1440·390 에서 접근성(axe) 0 · 가로 넘침 0 · 콘솔 오류 0. 글자 맞춤은 e2e-fitcheck.mjs 가 모든 쪽을 따로 본다.
// 대회 목록(대개편 5 1단계): 결과 0개면 주 버튼 하나 · 0개 거리 칩 숨김 · 손님 예시에 "예시" · "가까운 순"은 누를 때만 위치를 묻고 정말 거리순.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { placeDetailRoutes, raceDistanceRoutes, raceMonthRoutes, raceRegionRoutes } from "./site-routes.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_SEO_PORT ?? 4199);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  assert.equal(response?.status(), 200, `${path} 200`);
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  return response;
}

const PAGES = [
  "/races/", "/races/weekend/", "/tools/pace/", "/guide/what-to-wear/",
  raceMonthRoutes[0], raceRegionRoutes[0], raceDistanceRoutes[1], raceDistanceRoutes.at(-1),
  "/places/busan/gwangalli-beach/", placeDetailRoutes.at(-1), "/places/busan/",
];

const server = externalBase ? null : await startStaticServer({ port });
const browser = await engine.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
const errors = [];

try {
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    // 바깥 주소(네이버 지도·사진 원본 등)는 막는다 → 지도는 그린 지도, 결과가 늘 같다.
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
    const page = await context.newPage();
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      // 막아 둔 바깥 주소를 못 불러온 것은 시험이 일부러 만든 것이다.
      if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|naver|Load failed/i.test(text)) return;
      errors.push(`${width} ${page.url()}: ${text}`);
    });
    for (const path of PAGES) {
      await open(page, path);
      assert.equal(await noOverflow(page), true, `${path} ${width} 가로 넘침`);
      await axe(page, `${path} ${width}`);
    }

    // 대회 목록: 자바스크립트 없이도 읽히는 대회 링크(서버에서 그린 전체 목록) + 모아 보기 길잡이.
    await open(page, "/races/");
    const indexLinks = await page.locator('.cx-index a[href^="/races/"]').count();
    assert.ok(indexLinks >= 20, `대회 목록 서버 링크 ${indexLinks}`);
    // §53: 모아 보기 길잡이는 맨 아래 접은 목록 "다가오는 대회 전체" 안(.rc-index-links)으로 옮겼다.
    assert.ok(await page.locator('.cx-index .rc-index-links a[href="/races/weekend/"]').count(), "이번 주말 길잡이");

    // 대회 목록(⑲ §62-4): 0개 거리 칩은 숨김(눌러 둔 것만 남김) · 손님에게는 ☆내 대회 칩 · 예시 러너 값 없음.
    // 머리 칸에 React 가 붙은 뒤에 고른다(붙기 전에 누르면 화면 상태가 안 바뀜).
    const reactReady = (target, selector) => target.waitForFunction((sel) => { const node = document.querySelector(sel); return Boolean(node) && Object.keys(node).some((key) => key.startsWith("__react")); }, selector);
    const totalOf = (target) => target.evaluate(() => Number(document.querySelector(".rc-layout")?.dataset.total));
    await reactReady(page, ".rc-near");
    assert.equal(await page.locator('.rc-dchip[data-zero]:not([aria-pressed="true"])').count(), 0, `${width}: 0개 거리 칩 숨김`);
    assert.equal(await page.locator(".rc-mine, .rc-mine-chip").count(), 0, `${width}: 손님에게 ☆내 대회 · D-day 없음`);
    const allTotal = await totalOf(page);
    assert.ok(allTotal > 0, `${width}: 대회 ${allTotal}`);

    // ?mine=1 = ☆내 대회를 켠 채로 열기. 손님(고른 대회 없음)은 0개 → 빈 표 대신 한 줄 + [처음대로] 하나(내 주변을 안 켰으니 [전국으로] 없음).
    await open(page, "/races/?mine=1");
    await reactReady(page, ".rc-near");
    assert.equal(await page.locator(".rc-mine").getAttribute("aria-pressed"), "true", `${width}: ?mine=1 → ☆내 대회 켜짐`);
    const empty = page.locator(".rc-empty");
    await empty.waitFor();
    assert.equal(await page.locator(".rc-grp:visible").count(), 0, `${width}: 0개면 묶음 없음`);
    assert.deepEqual((await empty.locator("button").allInnerTexts()).map((text) => text.trim()), ["처음대로"], `${width}: 0개 → [처음대로] 하나`);
    await empty.locator("button").click();
    await page.waitForFunction(() => !document.querySelector(".rc-empty"));
    assert.equal(await totalOf(page), allTotal, `${width}: [처음대로] → 대회가 다시 보임`);
    assert.equal(await page.locator(".rc-mine").count(), 0, `${width}: 끄면 손님 칩은 다시 숨김`);
    assert.equal(await noOverflow(page), true, `${width}: 0개 화면 가로 넘침`);

    // [전국으로](§62-14 ⑤): 내 동네가 먼 섬(울릉군 — 기준점 = 시·군·구 가운데)이고 ☆내 대회 0 + [내 주변] → 0개 화면에 [전국으로] · [처음대로].
    // [내 주변]은 기준점이 있으면 위치를 묻지 않는다. [전국으로]는 내 주변만 풀고(내 대회는 그대로 0) → [처음대로] 하나.
    {
      const farContext = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
      await farContext.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
      await farContext.addInitScript(() => {
        localStorage.setItem("robom:region:v1", "경북 울릉군");
        window.__geoAsks = 0;
        const geo = navigator.geolocation;
        for (const key of ["getCurrentPosition", "watchPosition"]) { const real = geo[key].bind(geo); geo[key] = (...args) => { window.__geoAsks += 1; return real(...args); }; }
      });
      const far = await farContext.newPage();
      await open(far, "/races/?mine=1");
      await reactReady(far, ".rc-near");
      await far.locator(".rc-near").click();
      assert.equal(await far.locator(".rc-near").getAttribute("aria-pressed"), "true", `${width}: [내 주변] 켜짐`);
      assert.equal(await far.evaluate(() => window.__geoAsks), 0, `${width}: 기준점이 있으면 [내 주변]이 위치를 묻지 않음`);
      const farEmpty = far.locator(".rc-empty");
      assert.deepEqual((await farEmpty.locator("button").allInnerTexts()).map((text) => text.trim()), ["전국으로", "처음대로"], `${width}: 0개 → [전국으로] · [처음대로]`);
      await farEmpty.locator('button:has-text("전국으로")').click();
      assert.equal(await far.locator(".rc-near").getAttribute("aria-pressed"), "false", `${width}: [전국으로] → 내 주변 풀림`);
      assert.deepEqual((await farEmpty.locator("button").allInnerTexts()).map((text) => text.trim()), ["처음대로"], `${width}: 내 대회만 남으면 [처음대로] 하나`);
      // 줄마다 거리(기준점 = 울릉군): 내 주변을 다시 켜면 남은 줄은 전부 50km 안.
      await farEmpty.locator("button").click();
      await far.waitForFunction(() => !document.querySelector(".rc-empty"));
      assert.ok(await far.locator(".rc-row .rc-row-place b").count() > 0, `${width}: 줄마다 거리 글`);
      await far.locator(".rc-near").click();
      for (const km of await far.locator(".rc-grp .rc-row[data-km]").evaluateAll((rows) => rows.map((row) => Number(row.dataset.km)))) assert.ok(km <= 50, `${width}: 내 주변 = 50km 안 (${km})`);
      await farContext.close();
    }

    // [내 주변]: 동네 · 위치가 없으면 누를 때만 위치를 묻고(누르기 전 0번), 찾으면 줄마다 거리 글 · 50km 안만.
    if (width === 1440) {
      const geoContext = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", geolocation: { latitude: 37.5663, longitude: 126.9019 }, permissions: ["geolocation"] });
      await geoContext.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
      await geoContext.addInitScript(() => {
        window.__geoAsks = 0;
        const geo = navigator.geolocation;
        for (const key of ["getCurrentPosition", "watchPosition"]) {
          const real = geo[key].bind(geo);
          geo[key] = (...args) => { window.__geoAsks += 1; return real(...args); };
        }
      });
      const geoPage = await geoContext.newPage();
      await open(geoPage, "/races/");
      const near = geoPage.locator(".rc-near");
      await near.waitFor();
      await near.evaluate((node) => new Promise((done) => { const tick = () => (Object.keys(node).some((key) => key.startsWith("__react")) ? done() : setTimeout(tick, 50)); tick(); }));
      // #273(next): 옛 달력 목록은 "이번 달 남은 대회"라 달 끝에 2줄뿐일 수 있어 목록 보기로 옮겼다. ⑲ 묶음은 달과 상관없이
      // 다가오는 대회 전부를 묶으니 그 걱정이 없다 — 같은 뜻(누르기 전 요청 0 · 줄마다 거리 · 거리순)을 묶음에서 본다.
      assert.equal(await geoPage.evaluate(() => window.__geoAsks), 0, "[내 주변]: 누르기 전 위치 요청 0번");
      await near.click();
      await geoPage.waitForFunction(() => document.querySelector(".rc-near")?.getAttribute("aria-pressed") === "true", null, { timeout: 15_000 });
      await geoPage.waitForFunction(() => document.querySelector(".rc-grp .rc-row[data-km]"), null, { timeout: 15_000 });
      const kms = await geoPage.locator(".rc-grp .rc-row").evaluateAll((rows) => rows.map((row) => Number(row.dataset.km)));
      assert.ok(kms.length >= 1 && kms.every((km) => Number.isFinite(km) && km <= 50), `[내 주변]: 줄마다 거리 · 50km 안 ${JSON.stringify(kms.slice(0, 8))}`);
      const todayKms = await geoPage.locator('.rc-grp[data-g="today"] .rc-row').evaluateAll((rows) => rows.map((row) => Number(row.dataset.km)));
      for (let index = 1; index < todayKms.length; index += 1) assert.ok(todayKms[index] >= todayKms[index - 1], "오늘 대회 = 가까운 순");
      await geoContext.close();
    }

    // 러닝 코스 한 곳: 위치 길(러닝 코스 › 시·도 › 이곳) · 길찾기 · 가까운 코스는 다른 코스 쪽으로.
    await open(page, "/places/busan/gwangalli-beach/");
    assert.equal(await page.locator("h1").innerText(), "광안리 해변");
    assert.match(await page.locator(".ui-crumb").innerText(), /러닝 코스[\s\S]*부산[\s\S]*광안리 해변/);
    assert.match(await page.locator('a:has-text("네이버 지도 길찾기")').first().getAttribute("href"), /^https:\/\/map\.naver\.com\//);
    const nearHref = await page.locator('section[aria-labelledby="cx-near-t"] .cx-list a').first().getAttribute("href");
    assert.match(nearHref, /^\/places\/busan\/[a-z0-9-]+\/$/);

    // 시·도 쪽 카드 이름은 그 코스 쪽으로 간다.
    await open(page, "/places/busan/");
    await page.locator(`.pl-r-name[href="/places/busan/gwangalli-beach/"]`).click();
    await page.waitForURL(/\/places\/busan\/gwangalli-beach\/$/);

    // 페이스 계산기(11b 새 부품): 하프를 고르고 2시간을 넣으면 평균 페이스 5:41/km.
    await open(page, "/tools/pace/");
    // 계산기 칸은 쪽 링크보다 늦게 살아날 수 있다(바쁜 기계): 칸에 React 가 붙은 뒤 누른다.
    await page.waitForFunction(() => { const box = document.querySelector(".tl-tool input"); return Boolean(box) && Object.keys(box).some((key) => key.startsWith("__react")); });
    await page.getByRole("radiogroup", { name: "거리" }).getByRole("radio", { name: "하프", exact: true }).click();
    await page.getByLabel("기록 시간", { exact: true }).fill("2");
    await page.getByLabel("기록 분", { exact: true }).fill("0");
    await page.getByLabel("기록 초", { exact: true }).fill("0");
    assert.match(await page.locator(".tl-result").innerText(), /5:41[\s\S]*2:00:00/);
    await context.close();
  }

  assert.deepEqual(errors, [], "console errors");
  console.log(`seo e2e(${process.env.BROWSER ?? "chromium"}): 모아 보기·도구·러닝 코스 ${PAGES.length}쪽 × 1440·390 axe 0 · 넘침 0 — 통과`);
} finally {
  await browser.close();
  server?.close();
}
