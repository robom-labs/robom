// 기록(⑱-7 판 Sync · /log/) · 기록 넣기(/log/new/) 를 실제 배포물(dist/static)에서 브라우저로 확인한다.
// 11폭(폰 320 · 360 · 390 · 430 / 태블릿 768 · 800 · 820 / 가로 1024 · 1180 · 1280 / PC 1440)마다:
//   빈 화면 3버튼 · 도장 판 → 틀린 입력 오류 한 줄 → 수기 넣기 → 목록 → 새로고침 유지 → 타이머 + 워치 카드 하나(⌚) · [워치 거리로] · [따로 두기]
//   → 기록 5개면 도장 판 대신 이번 달 → 공유 카드(시간만 · 그림 저장) → 지우기 · 되돌리기 · 새로고침. 상태마다 가로 넘침 0 · 글자 맞춤(fitcheck: 겹침 · 잘림 · 덮임) 0 · 칩 · 버튼 글자 가운데(1px) · 하단바 가림 0.
//   390 · 1440: 파일 불러오기(GPX 진짜 읽기 → 같은 파일 두 번이면 "이미 있어요") · 접근성(axe) 0. 모든 폭 콘솔 오류 0.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_LOG_SYNC_PORT ?? 4231);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const fitSource = await readFile(process.env.FITCHECK ?? new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const viewports = [[320, 640], [360, 800], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 1000]]
  .filter(([width]) => !process.env.E2E_WIDTHS || process.env.E2E_WIDTHS.split(",").includes(String(width)));
/** lib/records/quick.ts QUICK_ERROR.time 과 같은 글(오류 한 줄). */
const TIME_ERROR = "시간을 분:초로 적어 주세요(예: 28:30 또는 1:02:30).";
const LOG_KEY = "robom:log:v1";

const kst = (ms) => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);
// 어제부터 닷새의 기록을 이번 달에서 찾는다. 달이 바뀐 지 닷새가 안 됐으면 브라우저의 오늘을 15일로 두고 본다.
const REAL = Date.now(), DAY = Number(kst(REAL).slice(8));
const NOW = DAY > 5 ? REAL : REAL + (15 - DAY) * 86_400_000;
const TODAY = kst(NOW);

/** 타이머 4.85km + 워치 5.03km(시작 1분 차이 · 거의 다 겹침 · 거리 3.7% 차이). */
function mergedSeed() {
  const start = NOW - 3 * 3_600_000;
  const base = { date: kst(start), sec: 1800, kind: "run", elapsedSec: 1800 };
  return [
    { ...base, id: "e2e-timer", km: 4.85, from: "timer", origin: "timer", startAt: start, at: NOW - 1000 },
    { ...base, id: "e2e-watch", km: 5.03, sec: 1841, from: "watch", origin: "watch", startAt: start + 60_000, hrAvg: 158, cadence: 176, at: NOW - 900 },
  ];
}
/** 서로 다른 날 기록 n개(걷기 · 달리기 섞음). */
function manySeed(n) {
  return Array.from({ length: n }, (_, i) => ({ id: `e2e-m${i}`, date: kst(NOW - (i + 1) * 86_400_000), km: i % 2 ? 0 : 3 + i, sec: 1500 + i * 60, from: "quick", origin: "manual", kind: i % 2 ? "walk" : "run", at: NOW - i }));
}
/** 작은 GPX(10초마다 28m · 약 6분/km · 5분). */
function gpx() {
  const start = NOW - 30 * 3_600_000;
  const pts = Array.from({ length: 31 }, (_, i) => `<trkpt lat="${(37.55 + i * 0.000252).toFixed(6)}" lon="126.92"><ele>20</ele><time>${new Date(start + i * 10_000).toISOString()}</time></trkpt>`).join("");
  return `<?xml version="1.0"?><gpx version="1.1" creator="e2e"><trk><type>running</type><trkseg>${pts}</trkseg></trk></gpx>`;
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
/** 기기 기록 화면이 다 그려질 때까지(뼈대가 빠짐). */
const ready = (page) => page.waitForFunction(() => document.querySelector(".lgs") && !document.querySelector('.lgs [aria-busy="true"]'));
/** 창을 Esc · ✕ · 지우기로 닫으면 쌓았던 history 칸을 스스로 되돌려요(lib/back-close). 그 되돌리기가 끝난 뒤에 새로고침 · 다시 열기. */
const settled = (page) => page.waitForFunction(() => !history.state?.__robomLayer);
const seed = (page, runs) => page.evaluate(([key, value]) => { localStorage.setItem(key, value); }, [LOG_KEY, JSON.stringify({ v: 1, runs })]);

/** 칩 · 버튼 · 표 칸 · 숫자 칸 글자가 가로 · 세로 가운데인지(1px). 어긋난 것 목록. */
function offCenter(page, rootSel) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return ["root 없음"];
    const out = [];
    for (const el of root.querySelectorAll(".ds-tchip, .ds-btn, .ds-chip, .lgs-file, .lgs-stats > div, .lgs-cal-day, .lgs-cal th, .lgs-stamp-mark")) {
      const box = el.getBoundingClientRect();
      if (box.width < 1 || box.height < 1 || getComputedStyle(el).visibility === "hidden") continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const parts = [...range.getClientRects()].filter((rect) => rect.width > 1.5 && rect.height > 1.5);
      if (!parts.length) continue;
      const left = Math.min(...parts.map((rect) => rect.left));
      const right = Math.max(...parts.map((rect) => rect.right));
      const top = Math.min(...parts.map((rect) => rect.top));
      const bottom = Math.max(...parts.map((rect) => rect.bottom));
      const dx = Math.abs((left + right) / 2 - (box.left + box.right) / 2);
      const dy = Math.abs((top + bottom) / 2 - (box.top + box.bottom) / 2);
      if (dx > 1 || dy > 1) out.push(`${el.className} "${el.textContent.trim().slice(0, 16)}" dx ${dx.toFixed(1)} dy ${dy.toFixed(1)}`);
    }
    return out;
  }, rootSel);
}

/** 겹침 · 잘림 · 말줄임 · 덮임 · 작은 글자(fitcheck) — 화면 높이를 쪽 전체로 늘려서 본다. */
async function fit(page, rootSel, name) {
  const size = page.viewportSize();
  const full = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  await page.setViewportSize({ width: size.width, height: Math.max(size.height, Math.min(full, 6000)) });
  await page.evaluate(fitSource);
  const found = await page.evaluate((sel) => window.__fitcheck(document.querySelector(sel) ?? undefined).filter((item) => ["clip", "overlap", "cover", "small", "spill"].includes(item.kind)), rootSel);
  await page.setViewportSize(size);
  assert.deepEqual(found, [], `${name}: 글자 맞춤 ${JSON.stringify(found.slice(0, 5))}`);
}

/** 폰: 쪽 끝까지 내려도 하단바가 화면 내용을 가리지 않는다(내용 끝 ≤ 하단바 위). */
async function tabsClear(page, rootSel, name) {
  const result = await page.evaluate(async (sel) => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const tabs = document.querySelector(".sh-tabs");
    const root = document.querySelector(sel);
    if (!tabs || !root || getComputedStyle(tabs).display === "none") return null;
    return { tabsTop: tabs.getBoundingClientRect().top, bottom: root.getBoundingClientRect().bottom };
  }, rootSel);
  if (result) assert.ok(result.bottom <= result.tabsTop + 1, `${name}: 하단바가 가림 ${JSON.stringify(result)}`);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function layout(page, rootSel, name) {
  assert.equal(await noOverflow(page), true, `${name}: 가로 스크롤`);
  assert.deepEqual(await offCenter(page, rootSel), [], `${name}: 가운데`);
  await fit(page, rootSel, name);
  await tabsClear(page, rootSel, name);
  const primary = await page.locator(`${rootSel} .ds-btn--primary:visible`).count();
  assert.ok(primary <= 1, `${name}: 주 버튼 ${primary}개`);
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
let checks = 0;
try {
  for (const [width, height] of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", locale: "ko-KR", timezoneId: "Asia/Seoul" });
    await context.route(/oapi\.map\.naver\.com/, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    await stubKmaWeather(context);
    if (NOW !== REAL) await context.clock.setSystemTime(NOW);
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    page.on("pageerror", (error) => errors.push(error.message));
    const wide = width >= 1024;
    const axeHere = width === 390 || width === 1440;

    // ── 1. 빈 화면: 3버튼 + 도장 판 ──
    assert.equal((await open(page, "/log/"))?.status(), 200);
    await ready(page);
    assert.equal(await page.locator("h1").count(), 1, `${width}: h1`);
    const empty = page.locator(".lgs-empty");
    await empty.waitFor();
    assert.equal(await empty.locator('a[href="/log/new/"]').isVisible(), true, `${width}: [+ 기록]`);
    assert.equal(await empty.locator('button:has-text("파일 불러오기")').isVisible(), true, `${width}: [파일 불러오기]`);
    assert.equal(await empty.locator('a[href="/get/runningbom/"]:has-text("앱으로 달리기")').isVisible(), true, `${width}: [앱으로 달리기] 진짜 링크`);
    assert.equal(await page.locator(".lgs-stamps .lgs-stamp").count(), 8, `${width}: 도장 판 8칸`);
    assert.equal(await page.locator(".l3-recent").count(), 0, `${width}: 기록 전에는 최근 줄 없음`);
    await layout(page, ".lgs", `${width} 빈 화면`);
    if (axeHere) await axe(page, `/log/ 빈 화면 ${width}`);

    // ── 2. 기록 넣기: 틀린 입력 → 오류 한 줄, 맞으면 저장 → 목록 ──
    await empty.locator('a[href="/log/new/"]').click();
    await page.waitForURL(/\/log\/new\/$/);
    await page.locator(".lgw input[name=time]").waitFor();
    await layout(page, ".lgw", `${width} 기록 넣기`);
    if (axeHere) await axe(page, `/log/new/ ${width}`);
    await page.locator(".lgw input[name=time]").fill("abc");
    await page.locator('.lgw button[type=submit]').click();
    const error = page.locator(".lgw-error");
    await page.waitForFunction(() => document.querySelector(".lgw-error")?.textContent?.length > 0);
    assert.equal((await error.innerText()).trim(), TIME_ERROR, `${width}: 오류 글`);
    const errBox = await error.evaluate((node) => { const r = document.createRange(); r.selectNodeContents(node); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; });
    assert.ok(errBox <= 2, `${width}: 오류는 한 줄 글(줄바꿈 ${errBox})`);
    assert.match(page.url(), /\/log\/new\/$/, `${width}: 틀리면 그대로`);
    await layout(page, ".lgw", `${width} 오류`);
    // [몇 바퀴]로 바꿨다가 거리로
    await page.locator('.lgw-laps').click();
    assert.equal(await page.locator(".lgw input[name=laps]").isVisible(), true, `${width}: 바퀴 칸`);
    await page.locator('.lgw-laps').click();
    await page.locator(".lgw input[name=time]").fill("30:00");
    await page.locator(".lgw input[name=km]").fill("5");
    await page.locator('.lgw-chip:has-text("딱 좋아요")').click();
    await page.locator('.lgw button[type=submit]').click();
    await page.waitForURL(/\/log\/$/);
    await ready(page);
    await page.locator(".l3-recent .l3-line").first().waitFor();
    assert.equal(await page.locator(".l3-recent .l3-line").count(), 1, `${width}: 넣은 기록 한 장`);
    assert.match(await page.locator(".l3-recent .l3-line").first().innerText(), /5\.0\s*km/, `${width}: 줄에 5.0km`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    await page.locator(".l3-recent .l3-line").first().waitFor();
    assert.equal(await page.locator(".l3-recent .l3-line").count(), 1, `${width}: 새로고침해도 그대로`);
    assert.equal(await page.locator(".lgs-stamps").count(), 1, `${width}: 기록 1개 → 도장 판`);

    // ── 3. 합치기: 타이머 + 워치 = 카드 하나(⌚), [워치 거리로] · [따로 두기] ──
    await seed(page, mergedSeed());
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    await page.locator(".l3-recent .l3-line").first().waitFor();
    assert.equal(await page.locator(".l3-recent .l3-line").count(), 1, `${width}: 겹친 두 기록은 카드 하나`);
    await layout(page, ".lgs", `${width} 목록`);
    if (axeHere) await axe(page, `/log/ 목록 ${width}`);
    const pane = wide ? page.locator(".lgs-side") : page.locator("dialog.lgs-sheet[open]");
    if (!wide) {
      await page.locator(".l3-recent .l3-line").first().click();
      await pane.waitFor({ state: "visible" });
      assert.equal(await noOverflow(page), true, `${width}: 시트 가로 스크롤`);
      assert.deepEqual(await offCenter(page, "dialog.lgs-sheet[open]"), [], `${width}: 시트 가운데`);
      if (axeHere) await axe(page, `/log/ 시트 ${width}`);
    } else {
      assert.equal(await pane.isVisible(), true, `${width}: 오른쪽 자세히`);
    }
    assert.equal(await pane.locator(".lgs-from li").count(), 2, `${width}: 어디서 온 값 2줄`);
    await pane.locator('button:has-text("워치 거리로")').click();
    await pane.locator('button:has-text("타이머 거리로")').waitFor();
    assert.match(await pane.innerText(), /5\.03\s*km/, `${width}: 워치 거리`);
    await pane.locator('button:has-text("따로 두기")').click();
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 2);
    if (!wide) {
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("dialog.lgs-sheet[open]"));
    }
    await settled(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 2);

    // ── 4. 기록 5개 → 도장 판 대신 이번 달(걷기만 한 날도 색칠) · 종류 칩 ──
    await seed(page, manySeed(5));
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    await page.locator(".l3-cal").waitFor();
    assert.equal(await page.locator(".lgs-stamps").count(), 0, `${width}: 5개면 도장 판 없음`);
    // 시안 2판 LogA: 종류 칩 대신 색 이름표(.l3-lgd) · 줄마다 종류 글자
    assert.ok((await page.locator(".l3-lgd li").allInnerTexts()).includes("걷기"), `${width}: 색 이름표에 걷기`);
    assert.equal(await page.locator(".l3-recent .l3-line small", { hasText: "걷기" }).count(), 2, `${width}: 걷기 줄 둘`);
    await layout(page, ".lgs", `${width} 이번 달`);
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 5);
    const detail = wide ? page.locator(".lgs-side") : page.locator("dialog.lgs-sheet[open]");
    const openFirst = async () => {
      await settled(page);
      await page.locator(".l3-recent .l3-line").first().click();
      if (!wide) await detail.waitFor({ state: "visible" });
    };

    // ── 5. 공유 카드 → 그림 저장(진짜 파일) ──
    // 시험 브라우저마다 Web Share 가 다르니 "그림 저장" 길로 맞춰 본다(공유 길 고르기는 tests/share-card 의 shareWay).
    await page.evaluate(() => Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true }));
    await openFirst();
    await detail.locator('button:has-text("공유 카드")').click();
    const share = page.locator("dialog.lgs-share[open]");
    await share.waitFor({ state: "visible" });
    // 시안 2판 LogC: 모양 셋(숫자 · 지도 · 사진). 선 없는 기록은 지도 없음 → 처음은 숫자(선이 나가는 것은 고를 때만).
    await share.locator(".sc-art img").waitFor();
    assert.deepEqual((await share.locator(".sc-look").allInnerTexts()).map((text) => text.trim()), ["숫자", "사진"], `${width}: 공유 모양`);
    assert.match(await share.locator(".sc-art img").getAttribute("alt"), /^숫자 카드 \d+월 \d+일/, `${width}: 처음은 숫자`);
    await share.locator('.sc-look:has-text("사진")').click();
    assert.equal(await share.locator('.sc-cam[aria-label="내 사진 고르기"]').isVisible(), true, `${width}: 내 사진 고르기`);
    const [download] = await Promise.all([page.waitForEvent("download"), share.locator('.ds-sheet-foot button:has-text("저장")').click()]);
    assert.match(download.suggestedFilename(), /^robom-\d{4}-\d{2}-\d{2}-.+\.png$/, `${width}: 저장 파일 이름`);
    assert.deepEqual(await offCenter(page, "dialog.lgs-share[open]"), [], `${width}: 공유 창 가운데`);
    if (axeHere) await axe(page, `공유 창 ${width}`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    await settled(page);

    // ── 6. 지우기: 기기 기록에서 빠짐 → 5초 안 되돌리기 → 다시 지우고 새로고침해도 없음 ──
    const stored = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).runs.length, LOG_KEY);
    await openFirst();
    await detail.locator('button:has-text("지우기")').click();
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 4);
    assert.equal(await stored(), 4, `${width}: 지우면 기기 기록 4`);
    await page.locator('.lgs-undo button:has-text("되돌리기")').click();
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 5);
    assert.equal(await stored(), 5, `${width}: 되돌리기`);
    await openFirst();
    await detail.locator('button:has-text("지우기")').click();
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 4);
    await settled(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready(page);
    await page.waitForFunction(() => document.querySelectorAll(".l3-recent .l3-line").length === 4);
    assert.equal(await stored(), 4, `${width}: 새로고침해도 지운 그대로`);

    // ── 7. 파일 불러오기(390 · 1440): 진짜 읽기 → 같은 파일은 이미 있어요 ──
    if (axeHere) {
      await page.locator('.lgs-head button:has-text("불러오기")').click();
      const sheet = page.locator("dialog.lgs-import[open]");
      await sheet.waitFor({ state: "visible" });
      assert.equal(await sheet.locator("button").count(), 1, `${width}: 불러오기 창 누르는 것은 닫기뿐(앱에서 · 나중은 딱지)`);
      for (const tag of ["앱에서", "나중"]) assert.ok(await sheet.locator(`.lgs-way-tag:has-text("${tag}")`).count() >= 1, `${width}: ${tag} 딱지`);
      const file = { name: "run.gpx", mimeType: "application/gpx+xml", buffer: Buffer.from(gpx()) };
      await sheet.locator("input[type=file]").setInputFiles(file);
      await page.waitForFunction(() => /넣었어요/.test(document.querySelector(".lgs-note")?.textContent ?? ""));
      await sheet.locator("input[type=file]").setInputFiles(file);
      await page.waitForFunction(() => document.querySelector(".lgs-note")?.textContent === "이미 있어요");
      await sheet.locator("input[type=file]").setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
      await page.waitForFunction(() => document.querySelector(".lgs-note--error"));
      assert.deepEqual(await offCenter(page, "dialog.lgs-import[open]"), [], `${width}: 불러오기 창 가운데`);
      await axe(page, `불러오기 창 ${width}`);
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      const n = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).runs.length, LOG_KEY);
      assert.equal(n, 5, `${width}: 파일 한 줄만 더해짐`);
    }

    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    checks += 1;
    await context.close();
  }
  console.log(`log-sync e2e: ${checks} 폭 · 빈 화면 3버튼 · 오류 한 줄 · 수기 → 목록 · 새로고침 유지 · 합치기(워치 거리 · 따로 두기) · 도장 판 → 이번 달 · 공유 카드 저장 · 지우기/되돌리기 · 파일 불러오기 · 넘침 0 · 글자 맞춤 0 · 가운데 0 · 하단바 가림 0 · axe 0 · console error 0 (오늘 ${TODAY})`);
} finally {
  await browser.close();
  server?.close();
}
