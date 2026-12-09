#!/usr/bin/env node
// 견본 쪽 사진: 폭 390·820·1440 × 밝게·다크·글자 200% → 부품마다 한 장 + 쪽 전체 + 시트·낱말 팝업 열린 모습.
//   cd site && node components/ui/gallery/shoot.mjs <저장 폴더>
// 견본 쪽 서버(vite)를 스스로 켜고 끈다. 브라우저는 PLAYWRIGHT_BROWSERS_PATH 의 크로미움.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "../../..");
const out = resolve(process.argv[2] ?? join(site, "..", "..", "gallery-shots"));
const PORT = 5199;
const BASE = `http://127.0.0.1:${PORT}/`;
const WIDTHS = [390, 820, 1440];
const MODES = [
  { name: "light", query: "" },
  { name: "dark", query: "theme=dark" },
  { name: "zoom200", query: "zoom=200" },
];

async function waitFor(url, ms = 60000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const res = await fetch(url); if (res.ok) return; } catch { /* 아직 */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`견본 쪽이 안 떠요: ${url}`);
}

const server = spawn(process.execPath, [join(site, "node_modules/vite/bin/vite.js"), "--config", join(here, "vite.config.mjs")], { cwd: site, stdio: "inherit" });
const problems = [];
try {
  await waitFor(BASE);
  const browser = await chromium.launch();
  for (const width of WIDTHS) {
    for (const mode of MODES) {
      const dir = join(out, `${width}-${mode.name}`);
      mkdirSync(dir, { recursive: true });
      const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      page.on("pageerror", (err) => problems.push(`${width}-${mode.name}: ${err.message}`));
      page.on("console", (msg) => { if (msg.type() === "error") problems.push(`${width}-${mode.name}: ${msg.text()}`); });
      await page.goto(`${BASE}?${mode.query}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      // 가로 넘침 검사
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) problems.push(`${width}-${mode.name}: 가로 넘침 ${overflow}px`);
      // 44 미만 누르는 곳 검사(견본 안 모든 버튼·링크)
      const small = await page.evaluate(() => [...document.querySelectorAll("main button, main a, main [role=tab]")]
        .filter((el) => el.getClientRects().length && !el.closest(".ds-term"))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.height < 43.5 || r.width < 43.5)
        .map(({ el, r }) => `${el.tagName.toLowerCase()}.${el.className} ${Math.round(r.width)}×${Math.round(r.height)}`));
      if (small.length) problems.push(`${width}-${mode.name}: 44 미만 ${small.join(", ")}`);
      await page.screenshot({ path: join(dir, "_page.png"), fullPage: true });
      for (const section of await page.$$("main > section")) {
        const id = await section.getAttribute("id");
        await section.screenshot({ path: join(dir, `${id}.png`) });
      }
      await page.close();
      // 열린 모습: 시트·낱말 팝업·토스트
      const open = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 }, reducedMotion: "reduce" });
      await open.goto(`${BASE}?${mode.query}&sheet=1`, { waitUntil: "networkidle" });
      await open.evaluate(() => document.fonts.ready);
      await open.screenshot({ path: join(dir, "_sheet-open.png") });
      await open.goto(`${BASE}?${mode.query}&term=1&toast=1`, { waitUntil: "networkidle" });
      await open.evaluate(() => document.fonts.ready);
      await open.locator("#term").scrollIntoViewIfNeeded();
      await open.screenshot({ path: join(dir, "_term-open.png") });
      await open.close();
    }
  }
  await browser.close();
} finally {
  server.kill();
}
console.log(`사진을 남겼어요: ${out}`);
if (problems.length) { console.log("확인할 것:\n  " + problems.join("\n  ")); process.exitCode = 1; }
