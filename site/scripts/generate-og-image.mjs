// 공유 그림(og:image, 1200×630)을 저장소 안의 그림·글꼴로 만든다(SEO_PLAN 4-5 · 5-1).
// - 로봄 러너 마스코트는 세 사람 전체(brand/mascot/robom-runner-cutout.png)를 자르지 않고 쓴다(MASTER_PLAN §20).
// - 워드마크는 components/brand/Wordmark.tsx 의 윤곽선 그대로, 글자는 사이트 글꼴(Noto Sans KR, public/fonts).
// - AI 그림·네이버·카카오·구글 사진은 쓰지 않는다. 카톡이 2:1(가운데)로 잘라도 중요한 것이 다 보이게 위아래 여백을 둔다.
// - 카톡·블로그가 옛 그림을 기억하므로 그림을 바꿀 때는 파일 이름을 바꾼다(OG_IMAGE in lib/seo.ts 와 같이).
// 실행: node scripts/generate-og-image.mjs [--out public/og-v2.png] [--copy <다른 곳>]  (Playwright Chromium 필요)
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const site = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const argOf = (name) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : null; };
const out = resolve(site, argOf("--out") ?? "public/og-v2.png");
const copyTo = argOf("--copy");

const wordmarkSource = await readFile(join(site, "components/brand/Wordmark.tsx"), "utf8");
const constant = (name) => wordmarkSource.match(new RegExp(`const ${name} = "([^"]+)"`))[1];
const [LETTERS, RUNNER, PETAL] = ["LETTERS", "RUNNER", "PETAL"].map(constant);
const PETAL_TURNS = [-8, 64, 136, 208, 280];
const mascot = (await readFile(join(site, "../brand/mascot/robom-runner-cutout.png"))).toString("base64");

const wordmark = (width) => `<svg width="${width}" height="${Math.round((width * 104) / 292)}" viewBox="0 0 292 104" aria-hidden="true">
  <g transform="translate(16 0) skewX(-9)" fill="#f35f46">
    <path d="${LETTERS}"/>
    <rect x="156" y="46" width="96" height="9" rx="4.5"/>
    <g transform="translate(198 46.5) scale(.305) translate(9 -85.3)"><path d="${RUNNER}"/></g>
    <g transform="translate(257 50.5) scale(1.38)">${PETAL_TURNS.map((turn) => `<path d="${PETAL}" transform="rotate(${turn})"/>`).join("")}<circle r="1.9" fill="#ffd3c7"/></g>
  </g></svg>`;

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { font-family: "Noto Sans KR", sans-serif; background: #fff9f5; color: #1d3047; position: relative; }
  .glow { position: absolute; border-radius: 50%; }
  .g1 { left: -120px; top: -160px; width: 760px; height: 760px; background: radial-gradient(circle, #ffe3da 0%, #ffe3da00 68%); }
  .g2 { right: -180px; bottom: -260px; width: 720px; height: 720px; background: radial-gradient(circle, #fff0c9 0%, #fff0c900 66%); }
  .track { position: absolute; left: 0; right: 0; bottom: 78px; height: 2px; background: repeating-linear-gradient(90deg, #f3d6cc 0 26px, transparent 26px 44px); }
  .mascot { position: absolute; left: 70px; top: 92px; width: 520px; height: auto; }
  .copy { position: absolute; left: 610px; top: 150px; width: 540px; }
  .copy svg { display: block; margin-left: -18px; }
  h1 { margin-top: 30px; font-size: 52px; line-height: 1.22; font-weight: 900; letter-spacing: -0.02em; }
  h1 em { font-style: normal; color: #d93d22; }
  .url { position: absolute; right: 64px; bottom: 44px; font-size: 24px; font-weight: 900; color: #1d3047; background: #fff; padding: 8px 18px 9px; border-radius: 999px; box-shadow: inset 0 0 0 2px #f3d6cc; }
</style></head><body>
  <i class="glow g1"></i><i class="glow g2"></i><i class="track"></i>
  <img class="mascot" src="data:image/png;base64,${mascot}" alt="">
  <div class="copy">
    ${wordmark(330)}
    <h1>전국 <em>마라톤 대회 일정</em><br>동네 러닝 코스까지</h1>
  </div>
  <span class="url">robom.kr</span>
</body></html>`;

const TYPES = { ".css": "text/css", ".woff2": "font/woff2" };
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.route("https://og.local/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/og.html") return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html });
    const file = join(site, "public", path);
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] ?? "application/octet-stream", body: await readFile(file) });
  });
  await page.goto("https://og.local/og.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() => [...document.fonts].filter((font) => font.status === "error").length);
  if (missing) throw new Error(`글꼴 ${missing}개를 못 불러옴`);
  await writeFile(out, await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: 1200, height: 630 } }));
} finally {
  await browser.close();
}
if (copyTo) await copyFile(out, copyTo);
console.log(`공유 그림 → ${out}${copyTo ? ` (+ ${copyTo})` : ""}`);
