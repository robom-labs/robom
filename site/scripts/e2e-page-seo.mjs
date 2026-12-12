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

    // 대회 목록: 0개 거리 칩은 숨김(눌러 둔 것만 남김) · 손님에게는 예시 러너의 내 대회·알림을 보이지 않는다(v2 5 대회 B-6: 빈 "내 대회 정하기" 칸).
    // 고르기 칸에 React 가 붙은 뒤에 고른다(붙기 전에 바꾸면 화면 상태가 안 바뀜).
    await page.waitForFunction(() => { const select = document.querySelector('select[aria-label="지역 고르기"]'); return Boolean(select) && Object.keys(select).some((key) => key.startsWith("__react")); });
    assert.equal(await page.locator('.rc-dchip[data-zero]:not([aria-pressed="true"])').count(), 0, `${width}: 0개 거리 칩 숨김`);
    assert.equal(await page.locator(".rc-mine-chip").count(), 0, `${width}: 손님에게 내 대회 D-day 없음`);
    if (width >= 1024) {
      assert.doesNotMatch(await page.locator(".rc-minec").innerText(), /예시|D-\d|\d\/3/, `${width}: 곁 칸에 예시 러너 값 없음`);
      assert.match(await page.locator(".rc-minec .rc-mine-empty").innerText(), /내 대회 정하기/, `${width}: 빈 내 대회 칸`);
    }
    // 결과 0개: 대회 없는 시·도(아래 묶음)를 고르면 빈 표 대신 EmptyState + 주 버튼 하나, 누르면 다시 대회가 보인다.
    const zeroSido = await page.locator('select[aria-label="지역 고르기"] optgroup option').evaluateAll((items) => items.map((item) => item.value)[0] ?? null);
    if (zeroSido) {
      await page.locator('select[aria-label="지역 고르기"]').selectOption(zeroSido);
      const empty = page.locator(".rc-empty");
      await empty.waitFor();
      assert.equal(await page.locator(".rc-table:visible, .rc-cards > *:visible").count(), 0, `${width}: 0개면 빈 표 없음`);
      assert.equal(await empty.locator("button").count(), 1, `${width}: 0개 → 버튼 하나`);
      await empty.locator("button").click();
      await page.waitForFunction(() => !document.querySelector(".rc-empty"));
      assert.ok(Number(await page.locator(".rc-count .num").innerText()) > 0, `${width}: 버튼을 누르면 대회가 다시 보임`);
      assert.equal(await noOverflow(page), true, `${width}: 0개 화면 가로 넘침`);
    }

    // "가까운 순"(⑲ 62-1): 위치를 이미 허락한 브라우저(서울 마포)는 쪽이 열릴 때 조용히 한 번(chromium) → 처음부터 가까운 순.
    // 허락을 미리 알 수 없는 브라우저(webkit)는 누를 때 한 번. 어느 쪽이든 위치 요청은 1번뿐이고 목록이 거리 글 차례대로.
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
      const near = geoPage.locator('.rc-count-r .ui-seg button:has-text("가까운 순")');
      await near.waitFor();
      await near.evaluate((node) => new Promise((done) => { const tick = () => (Object.keys(node).some((key) => key.startsWith("__react")) ? done() : setTimeout(tick, 50)); tick(); }));
      if (engine === chromium) await geoPage.waitForFunction(() => window.__geoAsks === 1, null, { timeout: 10_000 });
      else await geoPage.waitForTimeout(1500);
      assert.ok(await geoPage.evaluate(() => window.__geoAsks) <= 1, "가까운 순: 누르기 전 위치 요청은 허락이 이미 있을 때만 1번");
      await geoPage.waitForTimeout(600);
      if (await near.getAttribute("aria-selected") !== "true" && await near.getAttribute("aria-pressed") !== "true") {
        await near.click();
        await geoPage.waitForFunction(() => window.__geoAsks >= 1, null, { timeout: 10_000 });
      }
      // 찾은 뒤: 정렬 버튼이 "가까운 순"으로 눌리고, 목록 줄마다 거리 글(… · 20km / 내 동네)이 붙는다.
      await geoPage.waitForFunction(() => {
        const on = document.querySelector('.rc-count-r .ui-seg button[aria-pressed="true"]')?.textContent === "가까운 순";
        const place = document.querySelector(".rc-table tbody tr .rc-td-place")?.textContent ?? "";
        return on && /· (내 동네|[\d.]+(km|mi))$/.test(place);
      }, null, { timeout: 15_000 });
      assert.match(await geoPage.locator(".rc-where").innerText(), /기준 · 가까운 대회부터/, "가까운 순: 머리 글");
      const kms = await geoPage.locator(".rc-table tbody tr .rc-td-place").evaluateAll((cells) => cells.map((cell) => {
        const tail = (cell.textContent ?? "").split("·").at(-1).trim();
        return tail === "내 동네" ? 0 : Number.parseFloat(tail);
      }));
      assert.ok(kms.length >= 3 && kms.every((km) => Number.isFinite(km)), `가까운 순: 거리 글 ${JSON.stringify(kms.slice(0, 8))}`);
      for (let index = 1; index < kms.length; index += 1) assert.ok(kms[index] >= kms[index - 1], `가까운 순 = 거리순 (${index}: ${kms[index - 1]} → ${kms[index]})`);
      assert.equal(await geoPage.evaluate(() => window.__geoAsks), 1, "가까운 순: 위치 요청은 이 탭에서 1번");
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
