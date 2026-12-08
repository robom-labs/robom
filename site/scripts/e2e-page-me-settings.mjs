// 내 정보(/me/)·설정(/settings/)을 정적 결과(dist/static)에서 브라우저로 눌러 본다.
// /me/: 1440 높이 약 3,000px, 배지 고르기 → 오른쪽 칸, 레벨 길 접힘. /settings/: 처음 알림, 연결 3줄 → QR 창, 표시 저장(localStorage)·바꾼 것 있을 때만 코랄 저장, 저장 막힌 브라우저, 휴대폰 목차 → 내용.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const port = Number(process.env.E2E_PORT ?? 4197);
const baseUrl = (process.env.BASE_URL || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const shotDir = process.env.SHOT_DIR ? resolve(process.env.SHOT_DIR) : null;
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
// 날씨는 이 시험의 대상이 아니라 실패(503)로 답한다. 운영 제공처는 빌드 때 받은 기상청 파일(/weather-data/kma/<nx>-<ny>.json), 예전 Open-Meteo 도 막아 둔다.
const stubWeather = async (context) => {
  await context.route(/\/weather-data\/kma\/\d+-\d+\.json$/, (route) => route.fulfill({ status: 503, body: "" }));
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 503, body: "" }));
};
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/open-meteo|503/.test(message.text())) errors.push(message.text()); });
  return errors;
}

const server = process.env.BASE_URL ? null : await startStaticServer({ port });
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
if (shotDir) await mkdir(shotDir, { recursive: true });

try {
  // ── 넓은 화면 1440 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);

    await open(page, "/me/");
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(height >= 2400 && height <= 3700, `/me/ 1440 높이 약 3,000px: ${height}`);
    const [left, right] = await Promise.all([page.locator(".me-l").boundingBox(), page.locator(".me-r").boundingBox()]);
    assert.ok(left && right && right.x > left.x + left.width - 1 && Math.abs(left.y - right.y) < 2, "왼쪽·오른쪽 두 칸");
    assert.ok(left.width / (left.width + right.width) > 0.6, "왼쪽이 약 2/3");
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 0, "/me/ 코랄 없음(§56: 보는 화면)");
    assert.equal(await page.locator(".me-badge").count(), 38);
    await page.locator('.me-badge[aria-label^="첫 10K"]').click();
    await page.waitForFunction(() => document.querySelector(".me-bd-name")?.textContent === "첫 10K");
    assert.match(await page.locator(".me-bd").innerText(), /2025\. 4\. 19 받음/);
    await page.locator(".me-nx").nth(1).click();
    await page.waitForFunction(() => document.querySelector(".me-bd-name")?.textContent === "올해 1,300km");
    // 내 목표 바꾸기(§15-3): 목표 1~3개 · 실력 · 요일, 서버와 같은 모양으로 저장.
    await page.locator(".me-mg-edit").click();
    const goalDialog = page.locator("dialog[open]");
    await goalDialog.waitFor();
    assert.equal(await goalDialog.locator(".ui-btn--primary").isDisabled(), true, "바꾼 것 없으면 저장 꺼짐");
    await goalDialog.locator('.me-mg-opt:has-text("건강")').click();
    assert.equal(await goalDialog.locator('.me-mg-opt:has-text("완주")').isDisabled(), true, "목표는 3개까지");
    await goalDialog.locator('.me-mg-day:text-is("일")').click();
    await goalDialog.locator('.me-mg-day:text-is("월")').click();
    await axe(page, "/me/ 내 목표 창");
    await goalDialog.locator(".ui-btn--primary").click();
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    const savedGoals = JSON.parse(await page.evaluate(() => localStorage.getItem("robom:me-goals:v1")));
    assert.deepEqual(savedGoals, { goals: ["record", "health", "race"], level: "recent", days: [0, 1, 3, 5], race_id: "ahn-jung-geun-peace-marathon" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => /기록 · 건강 · 대회/.test(document.querySelector(".me-mg")?.textContent ?? ""));
    assert.match(await page.locator(".me-mg").innerText(), /주 4회 · 월화목토/);
    assert.equal(await page.locator("#me-level-road").evaluate((node) => node.open), false, "레벨 길 접힘");
    await page.locator("#me-level-road summary").click();
    assert.equal(await page.locator(".me-ladder li").count(), 7);
    await axe(page, "/me/ 1440");
    if (shotDir) await page.screenshot({ path: resolve(shotDir, "e2e-me-1440.png"), fullPage: true });

    await open(page, "/settings/");
    assert.equal(await page.locator("#st-notify").isVisible(), true, "처음은 알림");
    assert.equal(await page.locator(".ui-btn--primary").count(), 0, "바꾼 것 없으면 코랄 없음");
    await page.locator('.st-toc a[href="#connect"]').click();
    await page.waitForURL(/#connect$/);
    assert.equal(await page.locator("#st-connect").isVisible(), true);
    assert.equal(await page.locator("#st-connect .st-conn").count(), 3);
    await page.locator('#st-connect .st-conn:has-text("가민") button').click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.match(await dialog.locator("h2").innerText(), /가민 연결/);
    assert.equal(await dialog.locator('img[src="/install/qr/runningbom.svg"]').isVisible(), true, "QR");
    await axe(page, "/settings/ QR 창");
    await dialog.locator(".ui-modal-close").click();
    await page.locator('#st-connect .st-conn:has-text("애플워치") button').click();
    await page.waitForFunction(() => /아이폰 앱/.test(document.querySelector(".ui-toasts")?.textContent ?? ""));

    // 표시: 바꾸면 코랄 저장이 나오고, 저장하면 이 브라우저에 남는다.
    await page.locator('.st-toc a[href="#display"]').click();
    await page.locator("#st-display").waitFor({ state: "visible" });
    assert.equal(await page.locator("#st-display .st-save").count(), 0);
    await page.locator('#st-display button:text-is("마일")').click();
    await page.locator('#st-display button:text-is("24시간")').click();
    assert.equal(await page.locator(".ui-btn--primary:visible").count(), 1, "바꾸면 코랄 저장 하나");
    assert.match(await page.locator(".st-pv").innerText(), /07:12[\s\S]*6\.21[\s\S]*mi/);
    await page.locator('#st-display button:text-is("km")').click();
    await page.locator('#st-display button:text-is("오전·오후")').click();
    assert.equal(await page.locator("#st-display .st-save").count(), 0, "되돌려 같아지면 저장 버튼 사라짐");
    await page.locator('#st-display button:text-is("마일")').click();
    await page.locator('#st-display button:text-is("일요일")').click();
    await page.locator("#st-display .st-save").click();
    await page.waitForFunction(() => /저장 완료/.test(document.querySelector(".ui-toasts")?.textContent ?? ""));
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem("robom:display:v1")));
    assert.equal(stored.unit, "mile");
    assert.equal(stored.weekStart, "sun");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('#st-display button[aria-pressed="true"]')?.textContent === "마일");
    assert.equal(await page.locator("#st-display").isVisible(), true, "주소 끝 #display 로 다시 열림");
    assert.equal(await page.locator(".ui-btn--primary").count(), 0, "저장 뒤 코랄 없음");
    await axe(page, "/settings/ 표시 1440");
    if (shotDir) await page.screenshot({ path: resolve(shotDir, "e2e-settings-display-1440.png"), fullPage: true });
    assert.deepEqual(errors, [], "1440 콘솔 오류");
    await context.close();
  }

  // ── 저장이 막힌 브라우저: 화면은 깨지지 않고 이번 화면에서만 바뀐다 ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await stubWeather(context);
    await context.addInitScript(() => {
      const fail = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "localStorage", { configurable: true, get: fail });
    });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/settings/#display");
    await page.locator("#st-display").waitFor({ state: "visible" });
    await page.locator('#st-display button:text-is("시속")').click();
    await page.locator("#st-display .st-save").click();
    await page.waitForFunction(() => /저장 막힘/.test(document.querySelector(".ui-toasts")?.textContent ?? ""));
    assert.equal(await page.locator('#st-display button:text-is("시속")').getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".st-err").isVisible(), true, "저장 실패 한 줄");
    assert.deepEqual(errors, [], "저장 막힘 콘솔 오류");
    await context.close();
  }

  // ── 휴대폰 390 · 태블릿 834 ──
  for (const [width, height] of [[390, 844], [834, 1112]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/me/");
    assert.equal(await noOverflow(page), true, `${width}: /me/ 가로 넘침`);
    const order = await page.evaluate(() => [...document.querySelectorAll(".me-b")].map((node) => [node.className.match(/me-b-(\w+)/)[1], node.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map(([key]) => key));
    if (width === 390) {
      // §56(MENU_SETTINGS_PLAN M3): 폰은 다음 할 일 → 목표 → 최고 기록 → 배지 → 자세히(me-56.css).
      assert.deepEqual(order.slice(0, 5), ["next", "goal", "bests", "badges", "detail"], `${width}: 폰 순서`);
      assert.equal(await page.locator(".me-fam:visible").count(), 1, "폰 배지 진열장은 접힘");
      await page.locator(".me-badges-more").click();
      assert.equal(await page.locator(".me-fam:visible").count(), 10, "모두 보기");
    }
    if (shotDir) await page.screenshot({ path: resolve(shotDir, `e2e-me-${width}.png`), fullPage: true });

    await open(page, "/settings/");
    assert.equal(await noOverflow(page), true, `${width}: /settings/ 가로 넘침`);
    if (width === 390) {
      assert.equal(await page.locator(".st-content").isVisible(), false, "폰 첫 화면은 목차");
      await page.locator('.st-toc a[href="#connect"]').click();
      assert.equal(await page.locator("#st-connect").isVisible(), true, "누르면 내용");
      assert.equal(await page.locator(".st-toc").isVisible(), false);
      await axe(page, "/settings/ 연결 390");
      await page.locator("#st-connect .st-back").click();
      assert.equal(await page.locator(".st-toc").isVisible(), true, "뒤로 → 목차");
    } else {
      assert.equal(await page.locator("#st-notify").isVisible(), true, `${width}: 알림 먼저`);
    }
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  console.log(`me·settings e2e (${process.env.BROWSER === "webkit" ? "webkit" : "chromium"}): 1440·1280·834·390 통과`);
} finally {
  await browser.close();
  server?.close();
}
