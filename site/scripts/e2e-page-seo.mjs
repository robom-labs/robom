// 검색에서 들어오는 새 쪽(SEO_PLAN 5-6·5-8)을 실제 정적 결과(dist/static)에서 브라우저로 연다:
// 대회 모아 보기(달·지역·거리·이번 주말) · 페이스 계산기 · 기온별 러닝 복장 · 러닝 코스 한 곳 · 대회 목록의 서버 링크 · 대회 상세의 가까운 러닝 코스.
// 폭 1440·390 에서 접근성(axe) 0 · 가로 넘침 0 · 콘솔 오류 0. 글자 맞춤은 e2e-fitcheck.mjs 가 모든 쪽을 따로 본다.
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
