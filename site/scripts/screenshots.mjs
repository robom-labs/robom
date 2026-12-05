// 만든 쪽을 390·834·1440 폭으로 찍어 눈으로 확인한다. 먼저 npm run build && node scripts/prerender-static.mjs 를 돌린다.
// 사용: node scripts/screenshots.mjs [저장 폴더] [경로…]      예) node scripts/screenshots.mjs ./shots / /races/
// 브라우저가 따로 있으면 PW_EXECUTABLE_PATH 로 실행 파일을 알려 준다.
// 개발 서버를 찍으려면 SHOT_BASE=http://localhost:4301 (정적 서버를 띄우지 않는다).
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { placeRoutes, previewRoutes, publicRoutes, raceRoutes } from "./site-routes.mjs";

const outDir = resolve(process.argv[2] ?? "screenshots/site");
const asked = process.argv.slice(3);
const routes = asked.length ? asked : [...publicRoutes, raceRoutes[0], placeRoutes[0], placeRoutes[1], ...previewRoutes, "/support/", "/get/runningbom/", "/privacy/", "/nope/"];
const widths = (process.env.SHOT_WIDTHS ?? "390,834,1440").split(",").map(Number);
const port = Number(process.env.SHOT_PORT ?? 4197);

await mkdir(outDir, { recursive: true });
const base = process.env.SHOT_BASE ?? `http://127.0.0.1:${port}`;
const server = process.env.SHOT_BASE ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    for (const route of routes) {
      await page.goto(`${base}${route}`, { waitUntil: "networkidle", timeout: 90_000 }).catch(() => {});
      // 늦게 뜨는 그림(lazy)과 글꼴 조각까지 받도록 끝까지 한 번 내렸다가 올라온다.
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)); } window.scrollTo(0, 0); await document.fonts.ready; });
      await page.waitForTimeout(900);
      await page.evaluate(() => document.fonts.ready);
      const name = route === "/" ? "home" : route.replace(/^\/|\/$/g, "").replaceAll("/", "_");
      await page.screenshot({ path: resolve(outDir, `${name}_${width}.png`), fullPage: true });
    }
    await context.close();
  }
  console.log(`${routes.length}개 경로 × ${widths.join("·")} → ${outDir}`);
} finally {
  await browser.close();
  server?.close();
}
