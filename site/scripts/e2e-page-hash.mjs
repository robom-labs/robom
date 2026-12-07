// 같은 쪽 안에서 주소의 # 만 바뀔 때(건너뛰기 링크·#장소 링크·뒤로 가기) 앱 라우터가 <쪽>.rsc 를 받으러 가지 않는지 본다.
// (정적 배포에는 .rsc 가 없어 404 가 되풀이되던 문제. app/layout.tsx 의 HASH_NAV_GUARD 가 막는다.)
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const port = Number(process.env.E2E_HASH_PORT ?? 4198);
const baseUrl = (process.env.BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const server = process.env.BASE_URL ? null : await startStaticServer({ port });
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

async function hydrated(page) {
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
}

try {
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const rsc = [];
    const notFound = [];
    page.on("request", (request) => { if (/\.rsc(\?|$)|_rsc=/.test(request.url())) rsc.push(request.url()); });
    page.on("response", (response) => { if (response.status() === 404) notFound.push(response.url()); });
    for (const path of ["/places/busan/", "/races/"]) {
      await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
      await hydrated(page);
      await page.evaluate(() => { window.__sameDocument = true; });
      const target = await page.evaluate(() => [...document.querySelectorAll("main [id]")].map((element) => element.id).find((id) => /^[a-z][\w-]*$/.test(id) && id !== "main"));
      assert.ok(target, `${width} ${path}: 쪽 안 # 대상`);
      // 1) 건너뛰기 링크(키보드로 #main) 2) 코드로 # 바꾸기 3) 뒤로·앞으로
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => location.hash === "#main");
      await page.evaluate((id) => { location.hash = id; }, target);
      await page.waitForFunction((id) => location.hash === `#${id}`, target);
      await page.goBack();
      await page.waitForFunction(() => location.hash === "#main");
      await page.goForward();
      await page.waitForTimeout(800);
      assert.equal(await page.evaluate(() => window.__sameDocument), true, `${width} ${path}: # 만 바뀌면 쪽을 다시 읽지 않는다`);
      assert.equal(new URL(page.url()).pathname, path, `${width} ${path}: 같은 쪽`);
    }
    assert.deepEqual(rsc, [], `${width}: # 만 바뀔 때 .rsc 요청 없음`);
    assert.deepEqual(notFound, [], `${width}: 404 없음`);
    await context.close();
  }
  console.log("hash e2e: /places/busan/ · /races/ × 1440·390 — # 바꾸기·건너뛰기 링크·뒤로/앞으로에 .rsc 요청 0 · 404 0 — 통과");
} finally {
  await browser.close();
  server?.close();
}
