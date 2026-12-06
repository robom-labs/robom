// 네이버 지도 화면 찍기(열쇠를 넣은 빌드에서만, 손으로 돌림 — e2e 에 넣지 않음): 장소 지도를 배율 7·11·14·16·18 에서 찍는다.
// 쓰는 법: (열쇠 넣고 빌드·프리렌더 뒤) node scripts/map-shots-naver.mjs <정적 주소, 예 http://localhost:8790> <저장 폴더>
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const [base = "http://localhost:8790", out = "screenshots/map-naver"] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on("pageerror", (error) => console.error("pageerror:", error.message));
page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") console.error(`console ${message.type()}:`, message.text().slice(0, 300)); });
// 여의도 한강공원 둘레(장소가 모인 곳)
const at = process.env.MAP_AT ?? "37.5285,126.9330";
const results = [];
for (const zoom of (process.env.MAP_ZOOMS ?? "7,11,14,16,18").split(",").map(Number)) {
  await page.goto(`${base}/places/?c=${at}&z=${zoom}`, { waitUntil: "domcontentloaded" });
  const engine = await page.waitForSelector('.pl-map .wmap[data-engine="naver"][data-zoom]', { timeout: 20_000 }).then(() => "naver").catch(() => "drawn");
  await page.waitForTimeout(3000);
  const state = await page.evaluate(() => ({ zoom: document.querySelector(".pl-map .wmap")?.getAttribute("data-zoom"), mode: document.querySelector(".pl-map .wmap")?.getAttribute("data-mode"), count: document.querySelector(".pl-count")?.textContent }));
  const path = resolve(out, `places-naver-z${zoom}.png`);
  await page.screenshot({ path });
  results.push({ zoom, engine, ...state, path });
}
console.log(JSON.stringify(results, null, 1));
await browser.close();
