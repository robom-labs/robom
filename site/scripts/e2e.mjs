// 로봄 사이트를 실제로 배포되는 정적 결과(dist/static)에서 브라우저로 검증한다.
// 지정 viewport(360·768·1280·1440·1920 포함)마다 틀 모양·터치 영역·가로 넘침·접근성(axe)·콘솔 오류를 보고,
// 찾기(Ctrl/⌘+K)·동네 고르기·필터·QR 모달과 예전 설치 안내 쪽의 계약을 확인한다.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 프리렌더를 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { checkRaceDetail } from "./e2e-race-detail.mjs";
import { startStaticServer } from "./serve-static.mjs";
import { legacyHiddenRoutes, legacyRoutes, oldAppIds, oldAppRoutes, ownBoardRoutes, placeRoutes, premiumRoutes, premiumVisible, previewRoutes, publicRoutes } from "./site-routes.mjs";
import { readRegistry, siteApps } from "../../ops/scripts/lib/registry.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browserType = browserName === "webkit" ? webkit : chromium;
const outputDir = fileURLToPath(new URL(`../screenshots/family-final/${browserName}/`, import.meta.url));
const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_PORT ?? 4193);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
// 사이트가 설치 안내를 싣는 앱은 로봄(러닝봄) 하나다(ops/scripts/lib/registry.mjs 의 SITE_APP_IDS).
const installApps = siteApps(await readRegistry()).map((app) => ({ id: app.id, googlePlayStatus: app.google_play_status, googlePlayUrl: app.google_play_url }));
const robomApp = installApps.find((app) => app.id === "runningbom");
assert.ok(robomApp, "runningbom registry metadata missing");
const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8")).races;
const viewports = [
  [320, 568], [360, 800], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 1000], [1920, 1080],
];

// 날씨는 빌드 때 받은 기상청 예보 파일(/weather-data/kma/<nx>-<ny>.json)을 읽는다. 시험에서는 정해 둔 예보로 답한다(성공 화면), 따로 실패·준비 중 화면도 본다.
const KMA_FILE = /\/weather-data\/kma\/\d+-\d+\.json$/;
function weatherFixture() {
  const base = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const next = new Date(Date.now() + 33 * 3_600_000).toISOString().slice(0, 10);
  const wave = (hour) => Math.round(6 * Math.sin(((hour - 8) / 24) * Math.PI * 2));
  const hours = [base, next].flatMap((day) => Array.from({ length: 24 }, (_, hour) => ({
    time: `${day}T${String(hour).padStart(2, "0")}:00`, hour, temp: 4 + wave(hour), feel: 2 + wave(hour), humidity: 55, dew: -3,
    pop: 0, rain: 0, wind: 2, uv: 1, code: 1, pm25: 12, light: hour >= 8 && hour <= 17,
  })));
  return { v: 1, provider: "kma", base: `${base}T05:00+09:00`, fetchedAt: Date.now(), grid: { nx: 60, ny: 127 }, hours };
}
// 중기예보(4~10일 뒤 하루 비 확률, /weather-data/kma-mid/<regId>.json)도 정해 둔 값으로 답한다.
const KMA_MID_FILE = /\/weather-data\/kma-mid\/(\w+)\.json$/;
function midFixture(url) {
  const regId = url.match(KMA_MID_FILE)?.[1] ?? "11B00000";
  const day = (n) => new Date(Date.now() + 9 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  return { v: 1, provider: "kma-mid", regId, tmFc: `${day(0).replaceAll("-", "")}0600`, fetchedAt: Date.now(), days: [3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ date: day(n), pop: 60 })) };
}
async function stubWeather(context) {
  await context.route(KMA_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(weatherFixture()) }));
  await context.route(KMA_MID_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(midFixture(route.request().url())) }));
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
// 보관용 전체 화면 사진: WebKit 은 32767px 넘는 사진을 못 찍는다 → 그보다 길면 첫 화면만.
const shot = async (page, path) => page.screenshot({ path, fullPage: (await page.evaluate(() => document.documentElement.scrollHeight)) < 32000 });
async function axe(page, name) {
  await page.addScriptTag({ content: axeSource });
  // 움직임 줄이기에서도 색 바뀜은 0.01ms 전환으로 남는다: 화면이 두 번 그려진 뒤(전환이 끝난 뒤) 잰다.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.slice(0, 5).map((node) => node.target), why: nodes.slice(0, 2).map((node) => node.any.map((check) => check.message).join(" | ")) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  // CSS까지 반영된 뒤 위치·넘침을 재고, React 가 붙은 뒤(하이드레이션) 눌러 본다.
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
  return response;
}

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
// 브라우저 리비전이 고정 설치본과 다른 샌드박스에서는 PW_EXECUTABLE_PATH로 실행 파일을 지정한다(CI는 미설정).
const browser = await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
const results = [];

try {
  for (const [width, height] of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    const errors = [];
    // 외부망이 차단된 샌드박스에서는 로컬 origin 밖 자산 실패만 무시한다(E2E_OFFLINE=1, CI는 미설정이라 엄격 유지).
    const isExternal = (url) => process.env.E2E_OFFLINE === "1" && typeof url === "string" && /^https?:\/\//.test(url) && !url.startsWith(baseUrl);
    page.on("console", (message) => { if (message.type() === "error" && !isExternal(message.location().url) && !isExternal((message.text().match(/https?:\/\/\S+/) || [])[0])) errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
    page.on("pageerror", (error) => errors.push(error.message));
    // 다음 쪽으로 넘어가면서 브라우저가 스스로 끊은 미리 받기(취소)는 실패가 아니다. 404·연결 실패 같은 진짜 실패만 모은다.
    const cancelled = (request) => /ERR_ABORTED|cancell?ed|NS_BINDING_ABORTED/i.test(request.failure()?.errorText ?? "");
    page.on("requestfailed", (request) => { if (!isExternal(request.url()) && !cancelled(request)) errors.push(`request failed: ${request.url()} · ${request.failure()?.errorText ?? "unknown"}`); });
    // 사이트는 바깥 주소(글꼴·아이콘·분석·날씨)를 스스로 부르지 않는다. 날씨도 빌드 때 받은 같은 사이트의 파일이다(운영에서는 Open-Meteo 를 부르지 않는다).
    page.on("request", (request) => { const url = request.url(); if (/^https?:/.test(url) && !url.startsWith(baseUrl) && request.resourceType() !== "document") errors.push(`external request: ${url}`); });
    await page.addInitScript(() => {
      window.__robomVitals = { lcp: 0, cls: 0, inp: 0 };
      try { new PerformanceObserver((list) => { const entries = list.getEntries(); window.__robomVitals.lcp = entries.at(-1)?.startTime ?? 0; }).observe({ type: "largest-contentful-paint", buffered: true }); } catch { /* 미지원 */ }
      try { new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__robomVitals.cls += entry.value; }).observe({ type: "layout-shift", buffered: true }); } catch { /* 미지원 */ }
      try { new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__robomVitals.inp = Math.max(window.__robomVitals.inp, entry.duration ?? 0); }).observe({ type: "event", buffered: true, durationThreshold: 16 }); } catch { /* 미지원 */ }
    });
    const phone = width < 768;
    const rail = width >= 768 && width < 1440; // ⑱-15: 태블릿 세로·가로(768–1439)는 76px 레일, PC 1440 부터 13줄

    // ── 첫 화면 ──
    await open(page, "/");
    assert.equal(await page.locator("h1").innerText().then((text) => text.replace(/\s+/g, " ")), "달리기 전에 여는 로봄", `${width}: 첫 화면 제목`);
    assert.equal(await noOverflow(page), true, `${width}: 첫 화면 가로 스크롤`);
    // 대개편 11a 첫 화면 3초(시안 보드 Home): 앱 틀(손님도 같은 메뉴) · 점수 카드 + 코랄 버튼 하나 · 타일 4개 · 곧 접수 대회 3개 · 홈 화면에 두기 한 줄.
    assert.equal(await page.locator(".pub-links, .pub-get, .pub-menu, .pub-login").count(), 0, `${width}: 옛 공개 머리 없음`);
    assert.equal(await page.locator(phone ? ".sh-tabs" : ".sh-side").isVisible(), true, `${width}: 첫 화면에도 메뉴(${phone ? "아래 탭" : "왼쪽 메뉴"})`);
    assert.equal(await page.locator("h1").count(), 1, `${width}: h1 하나`);
    // 결정 2: 앱 받기(Play·QR)·로그인 카드는 내렸다. 로그인은 작은 글자 버튼 하나.
    assert.equal(await page.locator('main a[href*="play.google.com"], main .ld-get, main .ld-start, main img[src*="/install/qr/"]').count(), 0, `${width}: 첫 화면에 앱 받기·로그인 카드 없음`);
    assert.equal(await page.locator('main .ld-login[href="/login/"]').isVisible(), true, `${width}: 작은 로그인 버튼`);
    assert.doesNotMatch(await page.locator("body").innerText(), /새 앱 준비 중|애플워치|Apple Watch|새 로봄 앱은 언제/, `${width}: 출시 전 문구·애플워치 없음`);
    // 점수 카드: 처음 온 사람(아직 "전국")에게도 빈 고르기 대신 바로 서울 점수. 기본값은 저장하지 않는다.
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector(".ld-score .ld-sc-num")?.textContent ?? ""));
    assert.equal(await page.locator(".ld-score").getAttribute("data-default"), "true", `${width}: 처음 온 사람은 기본 동네`);
    // ⑲ 62-1 · 62-3: 동네 칸 = 동네 칩 하나(코랄 테두리 "동네 설정") · 예시 동네 목록 0.
    assert.equal((await page.locator(".ld-score .ld-region").innerText()).trim(), "동네 설정", `${width}: 동네가 없으면 "동네 설정"`);
    assert.equal(await page.locator(".ld-score .ld-region").getAttribute("data-mode"), "none");
    assert.equal(await page.locator(".ld-score select, .ld-region option").count(), 0, `${width}: 예시 동네 목록 없음`);
    assert.match(await page.locator(".ld-score .ld-score-line").innerText(), /서울 마포구/, `${width}: 점수는 기본 동네 서울 마포구`);
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), null, `${width}: 기본 동네는 저장하지 않음`);
    assert.match(await page.locator(".ld-score .ld-sc-best").innerText(), /가장 좋아요|쉬어 가도/, `${width}: 좋은 때 한 줄`);
    // 코랄(주 버튼)은 첫 화면에 하나: [오늘 뛰어도 될까? 보기] → /today/, 첫 화면 안(스크롤 없이).
    const go = page.locator("main .ds-btn--primary:visible, main .ui-btn--primary:visible");
    assert.equal(await go.count(), 1, `${width}: 보이는 코랄 하나`);
    assert.equal(await go.getAttribute("href"), "/today/", `${width}: 코랄 → 오늘`);
    assert.match(await go.innerText(), /오늘 뛰어도 될까\? 보기/);
    const goBox = await go.boundingBox();
    // 첫 화면 안 = 아래 탭(휴대폰) 위까지.
    const foldY = phone ? (await page.locator(".sh-tabs").boundingBox()).y : height;
    assert.ok(goBox && goBox.height >= 56 && goBox.y + goBox.height <= foldY, `${width}: 코랄 버튼 56px · 첫 화면 안(${goBox?.y} + ${goBox?.height} ≤ ${foldY})`);
    // 동네 칩 → 동네 고르기 3판 → 찾기 두 글자 → 구 줄(동 목록이 있으면 "해운대구 전체") → 한 번에 바뀐다.
    await page.locator(".ld-score .ld-region").click();
    await page.locator("dialog[open] .rg-search input").fill("해운대");
    await page.locator('dialog[open] .rg-row:has-text("해운대구")').first().click();
    await page.waitForFunction(() => !document.querySelector("dialog[open]") || document.querySelector('dialog[open] .rg-row[data-kind="all"]'));
    if (await page.locator('dialog[open] .rg-row[data-kind="all"]').count()) await page.locator('dialog[open] .rg-row[data-kind="all"]').click();
    await page.waitForFunction(() => document.querySelector(".ld-score .ld-score-line")?.textContent?.includes("부산 해운대구"));
    assert.equal((await page.locator(".ld-score .ld-region").innerText()).trim(), "해운대구", `${width}: 칩 = 구 이름`);
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), "부산 해운대구", `${width}: 고른 동네는 저장`);
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector(".ld-score .ld-sc-num")?.textContent ?? ""));
    // v2 ⑯: 화면 안 위치 줄은 없다(위치는 윗줄 동네 알약 › 동네 고르기 맨 위 하나).
    assert.equal(await page.locator(".ld-score .loc-chip, .ld-score .loc-on").count(), 0, `${width}: 점수 카드에 위치 줄 없음`);
    // 큰 타일 4개(오늘·대회·러닝 코스·훈련), 누르는 곳 44px 이상, 타일 2개 이상은 첫 화면 안.
    const tiles = page.locator(".ld-tiles a");
    assert.deepEqual(await tiles.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href"))), ["/today/", "/races/", "/places/", "/plan/"], `${width}: 타일 4개`);
    for (const box of await tiles.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))) assert.ok(box >= 44, `${width}: 타일 44px`);
    // 시안(390×844): 점수 카드 + 타일 2×2 가 스크롤 없이. 아주 낮은 화면(320×568)은 점수 카드·코랄까지만 첫 화면에 들면 된다.
    const firstTile = await tiles.first().boundingBox();
    if (height >= 667) assert.ok(firstTile && firstTile.y + 44 <= foldY, `${width}: 타일이 첫 화면에서 보임(${firstTile?.y})`);
    // 곧 접수하는 대회: 진짜 대회 상세로 가는 줄 1~3개(접수 날짜를 아는 대회만), 줄 높이 56.
    const soon = page.locator(".ld-soon-list a");
    const soonCount = await soon.count();
    assert.ok(soonCount >= 1 && soonCount <= 3, `${width}: 곧 접수 대회 ${soonCount}개`);
    for (const href of await soon.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")))) assert.match(href, /^\/races\/[^/]+\/$/);
    for (const box of await soon.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))) assert.ok(box >= 56, `${width}: 대회 줄 56px`);
    // 홈 화면에 두기: 한 줄 + [방법 보기] 창(기기별 방법). 설치 창을 못 주는 브라우저에는 가짜 설치 버튼이 없다.
    await page.locator(".ld-home button").click();
    const homeSheet = page.locator("dialog[open].ds-sheet");
    await homeSheet.waitFor();
    assert.match(await homeSheet.innerText(), /아이폰 사파리[\s\S]*홈 화면에 추가/, `${width}: 홈 화면에 두는 법`);
    assert.equal(await homeSheet.locator('button:has-text("홈 화면에 두기")').count(), 0, `${width}: 설치 창이 없으면 설치 버튼 없음`);
    await page.keyboard.press("Escape");
    await homeSheet.waitFor({ state: "detached" });
    // 조금 내리면 검색 길: 대회·코스·도구 링크.
    for (const href of ["/help/", "/races/", "/places/", "/tools/pace/"]) assert.ok(await page.locator(`.ld-guide a[href^="${href}"]`).count() >= 1, `${width}: 바로 보기 ${href}`);
    assert.equal(await page.locator(oldAppIds.flatMap((id) => [`a[href*="/get/${id}"]`, `a[href*="/privacy/${id}"]`]).join(", ")).count(), 0, `${width}: 첫 화면에 다른 앱 링크 없음`);
    await go.focus();
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "none", `${width}: 키보드 focus`);
    if (width === 390 || width === 1440) await axe(page, `첫 화면 ${width}`);
    await shot(page, resolve(outputDir, `home-${width}x${height}.png`));
    const homeVitals = await page.evaluate(() => window.__robomVitals);

    // ── 대회(앱 틀) ──
    await open(page, "/races/");
    assert.equal(await noOverflow(page), true, `${width}: 대회 가로 스크롤`);
    const side = page.locator(".sh-side");
    const tabs = page.locator(".sh-tabs");
    if (phone) {
      assert.equal(await side.isVisible(), false, `${width}: 휴대폰에서는 왼쪽 메뉴 숨김`);
      const tabItems = tabs.locator("a, button");
      assert.equal(await tabItems.count(), 5, `${width}: 아래 탭 5칸(오늘·훈련·기록·대회·모임)`);
      assert.deepEqual(await tabItems.evaluateAll((nodes) => nodes.map((node) => node.querySelector(".sh-tab-lb").textContent)), ["오늘", "훈련", "기록", "대회", "모임"], `${width}: 아래 탭 이름(⑲ 62-2 · "전체" 없음)`);
      assert.equal(await tabs.locator("button").count(), 0, `${width}: 아래 탭에 시트 여는 단추 없음`);
      // v2 틀 1차 하단바 A안: 가운데 = ＋기록 코랄 동그라미(.sh-tab-rec), 주소는 틀 1차 진짜 주소(훈련 /plan/ · 모임 /meet/feed/).
      assert.equal(await tabItems.nth(2).getAttribute("class"), "sh-tab-rec", `${width}: 가운데 = ＋기록`);
      assert.deepEqual(await tabItems.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href"))), ["/today/", "/plan/", "/log/", "/races/", "/meet/feed/"], `${width}: 아래 탭 주소`);
      // ⑲ 62-2: 폰 윗줄 = 로고 · 동네 칩 · 프로필 3덩어리만 · 겹침 0 · 잘림 0 · 누르는 칸 48.
      const top = await page.locator(".sh-top").evaluate((bar) => {
        const shown = [...bar.querySelectorAll("a, button")].filter((node) => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(node).visibility !== "hidden"; });
        return shown.map((node) => { const r = node.getBoundingClientRect(); return { cls: node.className, x: r.x, right: r.right, w: r.width, h: r.height, label: node.getAttribute("aria-label") }; });
      });
      assert.deepEqual(top.map((item) => item.cls.split(" ")[0]), ["sh-top-brand", "sh-wx", "sh-me"], `${width}: 윗줄 3덩어리(찾기 · 종 · ▦ 없음) ${JSON.stringify(top)}`);
      for (let index = 1; index < top.length; index += 1) assert.ok(top[index].x >= top[index - 1].right, `${width}: 윗줄 겹침 0 ${JSON.stringify(top)}`);
      assert.ok(top.every((item) => item.x >= 0 && item.right <= width), `${width}: 윗줄 잘림 0`);
      for (const item of top.slice(1)) assert.ok(item.w >= 48 && item.h >= 48, `${width}: ${item.cls} 누르는 칸 48 (${item.w}×${item.h})`);
      assert.equal(top[2].label, "로그인", `${width}: 손님 프로필 = 로그인(레벨 · 닉네임 0)`);
      assert.equal(await page.locator(".sh-top .sh-me .me-frame, .sh-top .sh-me-lv").count(), 0, `${width}: 손님 머리줄에 레벨 그림 · 딱지 0`);
      assert.equal(await page.locator(".sh-menu").count(), 0, `${width}: 윗줄 메뉴 버튼 없음`);
      for (let index = 0; index < 5; index += 1) { const box = await tabItems.nth(index).boundingBox(); assert.ok(box && box.width >= 48 && box.height >= 48, `${width}: 아래 탭 ${index + 1} 터치 영역`); }
      assert.equal(await tabs.evaluate((element) => getComputedStyle(element).position), "fixed", `${width}: 아래 탭 고정`);
      assert.equal((await tabs.locator('a[aria-current="page"]').innerText()).trim(), "대회", `${width}: 지금 탭`);
      // 24판 §15: 아이콘 28px, 이름 12px 이상·굵게(꺼짐 600 #4a5668 / 켜짐 800 #c4361c).
      const tabLook = await tabs.evaluate((element) => [...element.querySelectorAll("a, button")].map((item) => {
        const label = getComputedStyle(item.querySelector(".sh-tab-lb"));
        const icon = item.querySelector("svg").getBoundingClientRect();
        return { on: item.getAttribute("aria-current") === "page", size: parseFloat(label.fontSize), weight: Number(label.fontWeight), color: label.color, icon: Math.round(icon.width) };
      }));
      for (const look of tabLook) {
        assert.equal(look.icon, 28, `${width}: 탭 아이콘 28px`);
        assert.ok(look.size >= 13, `${width}: 탭 글자 ${look.size}px(⑱-15 13px 부터)`);
        assert.equal(look.weight, look.on ? 800 : 600, `${width}: 탭 글자 굵기`);
        assert.equal(look.color, look.on ? "rgb(196, 54, 28)" : "rgb(74, 86, 104)", `${width}: 탭 글자 색`);
      }
    } else {
      const sideBox = await side.boundingBox();
      assert.equal(sideBox?.width, rail ? 76 : 248, `${width}: ${rail ? "아이콘 줄 76px" : "왼쪽 메뉴 248px"}`);
      assert.equal(await tabs.isVisible(), false, `${width}: 넓은 화면에서는 아래 탭 숨김`);
      assert.equal((await side.locator('a[aria-current="page"]').innerText()).trim(), "대회", `${width}: 지금 메뉴`);
      // v2 틀 1차: PC 5묶음 13줄(늘 펼침) · 아이패드 8칸(훈련·모임은 누르면 옆으로).
      const menu = await side.locator(".sh-it:visible").evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? el.textContent.trim()));
      if (rail) {
        assert.deepEqual(menu, ["/today/", "/log/", "훈련", "/races/", "/places/", "모임", "/tools/", "/dict/"], `${width}: 아이패드 8칸`);
        await side.locator(".sh-rail", { hasText: "훈련" }).click();
        const fly = page.locator(".sh-fly[data-grp=train]");
        await fly.waitFor({ state: "visible" });
        assert.deepEqual(await fly.locator("a").evaluateAll((els) => els.map((el) => el.getAttribute("href"))), ["/plan/", "/train/run/", "/train/strength/", "/train/diet/"], `${width}: 훈련 펼침`);
        const flyBox = await fly.boundingBox();
        assert.ok(flyBox && flyBox.x >= 76 && flyBox.x + flyBox.width <= width, `${width}: 펼침은 아이콘 줄 오른쪽`);
        await page.keyboard.press("Escape");
        await fly.waitFor({ state: "hidden" });
      } else {
        assert.equal(menu.length, 13, `${width}: PC 13줄`);
        assert.equal((await side.locator('.sh-it[href="/dict/"]').innerText()).trim(), "러닝 사전", `${width}: 러닝 사전 칸 이름`);
        const last = await side.locator('.sh-it[href="/dict/"]').boundingBox();
        const who = await side.locator(".sh-who").boundingBox();
        assert.ok(last && who && last.y + last.height <= who.y && who.y + who.height <= height, `${width}×${height}: 13줄 + 나 칸이 스크롤 없이 한 화면에`);
      }
    }
    // ⑲ §62-4 대회: 띠 · 탭 줄 · "접수 중만" 없이 달력 먼저 → 묶음 8(오늘 → 마감 임박 → 접수 중 → 접수 예정 → 접수 확인 필요 → 접힘 3).
    // 한 대회는 한 묶음에만(합 = 전체 · 겹침 0, 순수 함수는 tests/race-groups.test.mjs) · 0개 묶음 숨김 · 폰 길이 3,000px 이하(접힌 채).
    const layout = page.locator(".rc-layout");
    const groupTotal = async () => Number(await layout.getAttribute("data-total"));
    const hydrated = (locator) => locator.evaluate((element) => new Promise((done) => { const ready = () => Object.keys(element).some((key) => key.startsWith("__react")); const tick = () => (ready() ? done() : setTimeout(tick, 50)); tick(); }));
    const waitTotal = (n) => page.waitForFunction((want) => Number(document.querySelector(".rc-layout")?.dataset.total) === want, n, { timeout: 5_000 }).catch(() => {});
    assert.equal(await page.locator(".rc-cal-grid").isVisible(), true, `${width}: 달력이 먼저`);
    assert.equal(await page.locator(".rc-todayband, .rc-tabs, .rc-openonly, select[aria-label=\"지역 고르기\"]").count(), 0, `${width}: 띠 · 탭 줄 · 접수 중만 · 지역 상자 없음`);
    const calHead = await page.locator("#rc-cal-title").boundingBox();
    assert.ok(calHead && calHead.y + calHead.height <= height, `${width}: 첫 화면(스크롤 전)에 달 이름 ${JSON.stringify(calHead)}`);
    assert.equal(await page.evaluate(() => { const top = document.querySelector(".rc-cal").getBoundingClientRect().top; return [...document.querySelectorAll(".rc-row")].filter((row) => row.getBoundingClientRect().bottom <= top).length; }), 0, `${width}: 달력 위에 대회 줄 0`);
    await hydrated(page.locator(".rc-near"));
    const total = await groupTotal();
    assert.ok(total > 0, `${width}: 대회 ${total}`);
    const ORDER = ["today", "closing", "open", "soon", "check", "closed", "tba", "ended"];
    const FIRST = { today: Infinity, closing: 5, open: 5, soon: 5, check: 3, closed: 0, tba: 0, ended: 0 };
    const groups = await page.locator(".rc-grp").evaluateAll((nodes) => nodes.map((node) => ({ g: node.dataset.g, n: Number(node.dataset.n), rows: node.querySelectorAll(".rc-row").length })));
    assert.deepEqual(groups.map((item) => item.g), ORDER.filter((key) => groups.some((item) => item.g === key)), `${width}: 묶음 순서 ${groups.map((item) => item.g)}`);
    assert.ok(groups.every((item) => item.n > 0), `${width}: 0개 묶음 숨김`);
    assert.equal(groups.reduce((sum, item) => sum + item.n, 0), total, `${width}: 묶음 합 = 전체`);
    for (const item of groups) assert.equal(item.rows, Math.min(item.n, FIRST[item.g]), `${width}: ${item.g} 처음 보이는 줄`);
    const hrefs = await page.locator(".rc-grp .rc-row-name").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    assert.equal(new Set(hrefs).size, hrefs.length, `${width}: 같은 대회가 두 묶음에 없음`);
    for (const href of hrefs) assert.match(href, /^\/races\/[a-z0-9-]+\/$/, `${width}: 줄 이름 링크 ${href}`);
    const todayIso = await page.evaluate(() => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10));
    for (const iso of await page.locator('.rc-grp:not([data-g="ended"]) .rc-row[data-date]').evaluateAll((rows) => rows.map((row) => row.dataset.date))) assert.ok(iso >= todayIso, `${width}: 끝난 대회 묶음 밖은 오늘부터 (${iso})`);
    if (phone) {
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      assert.ok(pageHeight <= 3000, `${width}: 폰 길이 ${pageHeight}px ≤ 3,000(접힌 채)`);
    }
    if (width >= 1280 && await page.locator(".rc-side").count()) {
      // PC: 오른쪽 칸 = ① 오늘 대회 · ② 마감 임박(달력 오른쪽), 달력 아래 = ③부터.
      const cal = await page.locator(".rc-cal").boundingBox();
      const sideBox = await page.locator(".rc-side").boundingBox();
      assert.ok(sideBox.x >= cal.x + cal.width - 1 && sideBox.y < cal.y + cal.height, `${width}: 오른쪽 칸이 달력 옆`);
      assert.deepEqual(await page.locator(".rc-side .rc-grp").evaluateAll((nodes) => nodes.map((node) => node.dataset.g).filter((key) => !["today", "closing"].includes(key))), [], `${width}: 오른쪽 칸 = 오늘 · 마감 임박만`);
      const rest = await page.locator(".rc-rest").boundingBox();
      assert.ok(rest.y >= cal.y + cal.height - 1, `${width}: 접수 중부터는 달력 아래`);
    }
    // [더 보기 N] → 그 묶음 전부.
    const moreGroup = page.locator(".rc-grp:not([data-fold]):has(> .rc-grp-h .rc-more)").first();
    if (await moreGroup.count()) {
      const n = Number(await moreGroup.getAttribute("data-n"));
      await moreGroup.locator(".rc-more").click();
      assert.equal(await moreGroup.locator(".rc-row").count(), n, `${width}: 더 보기 → ${n}줄`);
      await moreGroup.locator(".rc-more").click();
    }
    // 접힌 묶음(날짜 미정 등): 펼치면 10줄 + 더 보기.
    const fold = page.locator(".rc-grp[data-fold]").first();
    if (await fold.count()) {
      const n = Number(await fold.getAttribute("data-n"));
      await fold.locator(".rc-grp-fold").click();
      assert.equal(await fold.locator(".rc-row").count(), Math.min(n, 10), `${width}: 접힌 묶음 펼치기`);
      await fold.locator(".rc-grp-fold").click();
      assert.equal(await fold.locator(".rc-row").count(), 0, `${width}: 접힌 묶음 다시 접기`);
    }
    const racesText = (await page.locator(".rc-tools, .rc-layout, .rc-index").allInnerTexts()).join("\n");
    assert.doesNotMatch(racesText, /자료 기준일|거르기|모든 요일|지우기|접수 중만|오늘 열리는 대회/, `${width}: 뺀 말`);
    for (const href of ["/tools/pace/", "/guide/what-to-wear/"]) assert.equal(await page.locator(`.rc-index a[href="${href}"]`).count(), 0, `${width}: 도구 링크 ${href} 없음`);
    if (!phone) {
      // 칸 안 이름 누르기 → 그 대회 시트 + 달력 바로 아래 그날 줄(✕로 풀기).
      const calName = page.locator(".rc-cal-name").first();
      assert.equal(await calName.isVisible(), true, `${width}: 칸 안 대회 이름`);
      const title = await calName.getAttribute("title");
      const cellN = Number((await calName.locator("xpath=ancestor::*[contains(@class,'rc-cal-day')]").locator(".rc-cal-hit").getAttribute("aria-label")).match(/대회 (\d+)개/)[1]);
      await calName.click();
      const sheet = page.locator("dialog.rp-sheet[open]");
      await sheet.waitFor();
      assert.equal((await sheet.locator(".rp-name a").innerText()).trim(), title, `${width}: 시트 = 고른 대회`);
      assert.match(await sheet.locator(".rp-name a").getAttribute("href"), /^\/races\/[a-z0-9-]+\/$/, `${width}: 시트 이름 = 상세 링크`);
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("dialog.rp-sheet[open]"));
      assert.equal(await page.locator("#rc-day .rc-row").count(), cellN, `${width}: 고른 날 줄`);
      assert.equal(await page.locator(".rc-cal-name[data-sel]").count(), 1, `${width}: 칸 안 고른 이름`);
    } else {
      // 휴대폰: 칸 안 짧은 이름을 보고 칸을 누르면 달력 바로 아래 그날 줄.
      const hit = page.locator(".rc-cal-day[data-has] .rc-cal-hit").first();
      assert.equal(await hit.locator(".rc-cal-tiny i").first().isVisible(), true, `${width}: 칸 안 짧은 이름`);
      const cellN = Number((await hit.getAttribute("aria-label")).match(/대회 (\d+)개/)[1]);
      await hit.click();
      await page.locator("#rc-day").waitFor();
      assert.equal(await page.locator("#rc-day .rc-row").count(), cellN, `${width}: 고른 날 줄`);
    }
    const cal = await page.locator(".rc-cal").boundingBox();
    const dayBox = await page.locator("#rc-day").boundingBox();
    assert.ok(dayBox.y >= cal.y + cal.height - 1 && dayBox.y - (cal.y + cal.height) <= 40, `${width}: 그날 줄은 달력 바로 아래`);
    await page.locator(".rc-day-x").click();
    assert.equal(await page.locator("#rc-day").count(), 0, `${width}: ✕로 풀기`);
    // 거리 칩 → 합이 줄거나 같음 · "처음대로"로 돌아온다(처음대로는 고른 게 있을 때만).
    const dchip = page.locator(".rc-dchip:not([data-zero])").first();
    await dchip.click();
    assert.equal(await dchip.getAttribute("aria-pressed"), "true", `${width}: 거리 칩 눌림`);
    const chipTotal = await groupTotal();
    assert.ok(chipTotal > 0 && chipTotal <= total, `${width}: 거리 칩 ${chipTotal}/${total}`);
    await page.locator(".rc-tools .rc-reset").click();
    await waitTotal(total);
    assert.equal(await groupTotal(), total, `${width}: 처음대로`);
    assert.equal(await page.locator(".rc-tools .rc-reset").count(), 0, `${width}: 처음대로는 고른 게 있을 때만`);
    assert.equal(await page.locator(".rc-mine").count(), 0, `${width}: 손님에게 ☆내 대회 칩 없음`);
    // 줄을 누르면 고른 대회 시트(접수 알림 · 내 대회는 시트에서).
    await page.locator(".rc-grp .rc-row .rc-row-d").first().click();
    await page.locator("dialog.rp-sheet[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog.rp-sheet[open]"));
    // 찾기 칸 = 통합 찾기 창(대회 먼저).
    await page.locator(".rc-sf").click();
    await page.waitForSelector("dialog.sh-palette[open]");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    // 맨 아래 접은 목록: 날짜 발표 전 대회.
    const tbaFold = page.locator(".rc-index details").first();
    const tbaCount = Number(await tbaFold.locator("summary b").innerText());
    await tbaFold.locator("summary").click();
    assert.equal(await tbaFold.locator("li").count(), tbaCount, `${width}: 날짜 발표 전 대회`);
    if (phone) {
      // 휴대폰: 주로 접기 → 한 주만.
      await page.locator(".rc-fold").click();
      assert.equal(await page.locator(".rc-cal-week:not(.rc-cal-wds):visible").count(), 1, `${width}: 주로 접기`);
      await page.locator(".rc-fold").click();
    } else {
      await page.locator('.rc-views .ui-seg button:has-text("지도")').click();
      assert.equal(await page.locator(".rc-map svg").first().isVisible(), true, `${width}: 지도 보기`);
      await page.locator('.rc-views .ui-seg button:has-text("달력")').click();
    }
    if (width === 390 || width === 1440) await axe(page, `대회 ${width}`);
    await shot(page, resolve(outputDir, `races-${width}x${height}.png`));

    // ── 대회 상세: 쪽 전용 검사(scripts/e2e-race-detail.mjs) ──
    await checkRaceDetail({ page, width, open, noOverflow, axe, races });

    // ── 장소 ──
    await open(page, "/places/");
    assert.equal(await page.locator("svg[role='img']").first().isVisible(), true, `${width}: 장소 지도`);
    assert.equal(await noOverflow(page), true, `${width}: 장소 가로 스크롤`);
    if (width === 390 || width === 1440) await axe(page, `장소 ${width}`);
    await shot(page, resolve(outputDir, `places-${width}x${height}.png`));

    // ── 나머지 공개 쪽·미리 보기 쪽: 넘침과 접근성 ──
    // ㉒ §65-3: open 단계의 /premium/ · /refund/ 는 그리자마자 다른 쪽으로 넘긴다 → 여기서 빼고 scripts/e2e-page-open.mjs 가 넘김을 본다.
    const shown = publicRoutes.filter((item) => !["/", "/races/", "/places/"].includes(item) && (premiumVisible || !premiumRoutes.includes(item)));
    for (const path of [...shown, placeRoutes[1], ...previewRoutes, "/support/", "/privacy/"]) {
      const response = await open(page, path);
      assert.equal(response?.status(), 200, `${width}: ${path} 응답`);
      assert.equal(await noOverflow(page), true, `${width}: ${path} 가로 스크롤`);
      assert.equal(await page.locator("h1").count(), 1, `${width}: ${path} h1 하나`);
      // 내 플랜 판 · 만들기는 이 기기의 내 값이라 띠 0개, 나머지 회원 화면은 예시 러너 띠가 보인다.
      if (ownBoardRoutes.includes(path)) assert.equal(await page.locator(".sh-preview").count(), 0, `${width}: ${path} 미리 보기 띠 없음(내 플랜)`);
      else if (previewRoutes.includes(path)) assert.equal(await page.locator(".sh-preview").isVisible(), true, `${width}: ${path} 미리 보기 띠`);
      if (width === 390) await axe(page, `${path} 390`);
    }

    // ── /get/runningbom/(QR 이 가리키는 바뀌지 않는 주소) = "로봄을 홈 화면에 두기" 안내(대개편 결정 2) ──
    // 스토어·QR 설치 안내는 내렸다: 가게 버튼·QR·수동 설치 안내 0. 기기별 방법 3가지 · 예전 러닝봄 앱 한 줄 · 첫 화면으로 가는 길.
    // 진짜 [홈 화면에 두기] 버튼은 브라우저가 설치 창을 줄 때만(beforeinstallprompt) — 시험 브라우저에서는 없음(가짜 버튼 0).
    await open(page, "/get/runningbom/");
    assert.equal(await page.locator("h1").innerText(), "로봄을 홈 화면에 두기", `${width}: 홈 화면에 두기 제목`);
    const installBody = await page.locator("main").innerText();
    for (const device of ["아이폰 사파리", "안드로이드 크롬", "PC 크롬"]) assert.ok(installBody.includes(device), `${width}: 기기별 방법 ${device}`);
    assert.ok(installBody.includes("예전 러닝봄 앱"), `${width}: 예전 앱 쓰던 분 안내`);
    assert.equal(await page.locator('main a[href="/"]').first().isVisible(), true, `${width}: 첫 화면으로 가는 길`);
    for (const gone of [".store-action", ".qr-card", ".manual-install-guide", 'a[href*="play.google.com"]']) assert.equal(await page.locator(gone).count(), 0, `${width}: ${gone} 없음`);
    assert.equal(await page.locator("main .ds-btn--primary:visible").count(), 0, `${width}: 설치 창이 없으면 코랄 설치 버튼 없음`);
    assert.equal(await noOverflow(page), true, `${width}: 설치 페이지 가로 스크롤`);
    if (width === 390) await axe(page, "설치 390");
    await shot(page, resolve(outputDir, `install-runningbom-${width}x${height}.png`));

    assert.deepEqual(errors, [], `${width}: console errors`);
    results.push({ width, height, goButtonY: Math.round(goBox.y), ...homeVitals });
    await context.close();
  }

  // ── 찾기·동네 고르기·휴대폰에서 이어 하기(넓은 화면) ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    await open(page, "/races/");
    // Ctrl+K(맥은 ⌘K)로 찾기를 열고, 진짜 대회·장소·훈련에서 찾는다. 틀이 단축키를 듣기 시작한 뒤에 누른다.
    await page.waitForSelector('html[data-shell-keys="ready"]', { state: "attached" });
    await page.keyboard.press("Control+k");
    const palette = page.locator("dialog.sh-palette");
    await palette.locator("input").waitFor({ state: "visible" });
    await palette.locator("input").fill("부산");
    await palette.locator(".sh-palette-item").first().waitFor();
    const kinds = await palette.locator(".sh-palette-group").allInnerTexts();
    assert.ok(kinds.includes("대회") && kinds.includes("장소"), `찾기 결과 묶음: ${kinds.join(",")}`);
    await palette.locator("input").fill("템포런");
    await palette.locator('.sh-palette-item:has-text("템포런")').waitFor();
    await palette.locator("input").fill("광안리");
    await palette.locator('.sh-palette-item:has-text("광안리")').waitFor();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/places\/busan\/#gwangalli-beach$/);
    // 동네 고르기 3판(⑲ 62-3 · 판 Locate): PC = 가운데 창 · 같은 부품. 위치를 모르면 [현재 위치로 찾기] + 찾기 칸 + 시·도 칩(서울 · 경기 · 그 외).
    // 찾기 두 글자부터("분당" → 성남시) · "부산" → 구·군 → 해운대구(동 목록이 있으면 "해운대구 전체") → 바로 고정 · 알약 = 구 이름 · 새로 열어도 유지.
    await open(page, "/races/");
    await page.locator(".sh-wx").click();
    const picker = page.locator("dialog[open]");
    await picker.locator(".rg-find").waitFor();
    const pop = await picker.boundingBox();
    assert.ok(pop && pop.width <= 480 && Math.abs(pop.x + pop.width / 2 - 640) <= 12, `PC 동네 고르기 = 가운데 창(${JSON.stringify(pop)})`);
    assert.deepEqual((await picker.locator(".rg-sido button").allInnerTexts()).map((text) => text.trim()), ["서울", "경기", "그 외"], "위치를 모르면 시·도 칩 셋");
    assert.equal(await picker.locator(".rg-card, .rg-row").count(), 0, "확인 카드 · 예시 동네 없음");
    await picker.locator(".rg-search input").fill("분");
    await page.waitForTimeout(150);
    assert.equal(await picker.locator(".rg-row").count(), 0, "한 글자는 찾지 않음");
    await picker.locator(".rg-search input").fill("분당");
    await picker.locator(".rg-row").first().waitFor();
    assert.match(await picker.locator(".rg-row").first().innerText(), /성남시/, "두 글자 찾기: 분당 → 성남시");
    await picker.locator(".rg-clear").click();
    await picker.locator('.rg-sido button:has-text("그 외")').click();
    assert.equal(await picker.locator(".rg-sido button").count(), 16, "그 외를 펼치면 시·도 16곳");
    await picker.locator('.rg-sido button:text-is("부산")').click();
    await picker.locator(".rg-row").first().waitFor();
    assert.equal(await picker.locator(".rg-search input").inputValue(), "부산 ");
    assert.equal(await page.evaluate(() => window.localStorage.getItem("robom:region:v1")), null, "고르기 전에는 바꾸지 않음");
    await picker.locator(".rg-more").click(); // 16곳 중 8곳 먼저(가나다) → 더 보기
    await picker.locator('.rg-row:has-text("해운대구")').first().click();
    await page.waitForFunction(() => !document.querySelector("dialog[open]") || document.querySelector('dialog[open] .rg-row[data-kind="all"]'));
    if (await page.locator('dialog[open] .rg-row[data-kind="all"]').count()) await page.locator('dialog[open] .rg-row[data-kind="all"]').click();
    await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "해운대구");
    assert.equal(await page.evaluate(() => window.localStorage.getItem("robom:region:v1")), "부산 해운대구");
    await page.waitForFunction(() => /\d+점/.test(document.querySelector(".sh-wx .sc")?.textContent ?? ""));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "해운대구");
    // 휴대폰에서 이어 하기: 맨 아래 "나" › 앱 받기 → QR 모달이 열리고 ✕ 로 닫힌다.
    await page.locator(".sh-who").click();
    await page.locator("#sh-me-pop").waitFor({ state: "visible" });
    await page.locator('#sh-me-pop button:has-text("앱 받기")').click();
    const handoff = page.locator("dialog[open]");
    assert.equal(await handoff.locator("img").getAttribute("src"), "/install/qr/runningbom.svg");
    assert.equal(await handoff.locator("h2").innerText(), "휴대폰에서 이어 하기");
    await handoff.locator('button[aria-label="닫기"]').click();
    assert.equal(await page.locator("dialog[open]").count(), 0, "모달 닫기");
    await context.close();
  }

  // ── 휴대폰: 프로필 → "나" 한 화면(⑲ 62-2 — 옛 "전체" 시트를 합침) ──
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    await open(page, "/places/");
    assert.equal(await page.locator(".sh-tabs").getByText("전체").count(), 0, "아래 탭에 전체 없음");
    // 손님: 프로필 동그라미 = 로그인. "나" 화면은 주소로 바로(회원은 프로필 한 번).
    assert.equal(await page.locator('.sh-top .sh-me[href="/login/"]').count(), 1, "손님 프로필 → 로그인");
    await open(page, "/me/");
    const hub = page.locator(".me-hub");
    assert.equal(await hub.isVisible(), true, '폰 "나" 화면');
    // 순서 5묶음: 프로필 → 알림 → 내 것 → 찾기 칸 + 전체 메뉴 → 설정 줄
    const order = await hub.evaluate((root) => [...root.children].map((node) => node.className || node.tagName).filter((name) => name !== "sr-only"));
    assert.deepEqual(order.map((name) => String(name).split(" ")[0]), ["me-hub-card", "nb", "me-hub-mine", "sf", "me-hub-menu", "me-hub-foot"], `"나" 순서 ${JSON.stringify(order)}`);
    // 틀 1차 13줄 중 아래 5칸이 곧바로 여는 줄(오늘 · 내 플랜 · 기록 · 대회 · 피드)만 빼고 메뉴 차례 그대로(옛 ▦ 시트와 같은 칸).
    assert.deepEqual((await hub.locator(".me-hub-menu a").allInnerTexts()).map((text) => text.trim()), ["러닝", "근력", "식단", "러닝 코스", "톡방", "정모", "러닝 도구", "러닝 사전"], "전체 메뉴 칸");
    const tabHrefs = await page.locator(".sh-tabs a").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
    assert.equal(tabHrefs.length, 5, "아래 탭 5칸");
    assert.equal(await hub.locator(tabHrefs.map((href) => `.me-hub-menu a[href="${href}"]`).join(", ")).count(), 0, `아래 탭 칸은 전체 메뉴에 없음 ${tabHrefs}`);
    // ㉒ §65-3: open 단계에는 "나" 화면에도 프리미엄 칸이 없다(paid 일 때만).
    for (const href of ["/settings/", "/help/", ...(premiumVisible ? ["/premium/"] : [])]) assert.equal(await hub.locator(`.me-hub-foot a[href="${href}"]`).count(), 1, `설정 줄: ${href}`);
    if (!premiumVisible) assert.equal(await hub.locator('a:has-text("프리미엄"), a[href="/premium/"]').count(), 0, "open: 나 화면에 프리미엄 없음");
    for (const box of await hub.locator(".me-hub-menu a, .me-hub-foot a, .me-hub-mine a").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))) assert.ok(box >= 48, "칸 48px");
    // 찾기 칸: 두 글자부터 메뉴를 거르고, 메뉴에 없으면 통합 찾기로
    const field = hub.locator(".sf input");
    await field.fill("러");
    assert.equal(await hub.locator(".me-hub-menu a").count() >= 4, true, "한 글자는 거르지 않음");
    await field.fill("사전");
    assert.deepEqual((await hub.locator(".me-hub-menu a").allInnerTexts()).map((text) => text.trim()), ["러닝 사전"], "두 글자면 결과");
    await field.fill("마라톤");
    await hub.locator(".me-hub-more").click();
    await page.locator("dialog.sh-palette input").waitFor({ state: "visible" });
    assert.equal(await page.locator("dialog.sh-palette input").inputValue(), "마라톤", "친 말 그대로 통합 찾기");
    await page.keyboard.press("Escape");
    await open(page, "/");
    // 대개편 11a: 첫 화면도 앱 틀 — 손님도 같은 아래 탭(옛 공개 머리·로고만 윗줄 없음).
    assert.equal(await page.locator(".pub-menu").count(), 0, "옛 공개 머리 없음");
    assert.equal(await page.locator(".sh-tabs").isVisible(), true, "첫 화면에도 아래 탭");
    assert.ok(await page.locator('.sh-tabs a[href="/races/"], .ld-tiles a[href="/races/"]').count() >= 2, "첫 화면에서 대회로 가는 길(아래 탭 + 타일)");
    await context.close();
  }

  // ── 현재 위치(대개편 0-B "위치는 한 번만"): 들어와도 묻지 않음 → 이유를 먼저 보고 눌러야 묻기 → 찾은 시·군·구 이름만 기억(좌표 없음)
  //    → 다른 쪽에서 다시 묻지 않음 → 다시 찾기·쓰지 않기·돌아가기(묻지 않음)·거절 기억 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await stubWeather(context);
    // 브라우저 위치 창 대신: 시험이 답을 줄 때까지 "묻는 중"으로 둔다. 몇 번 물었는지 센다(쪽마다 새로 셈).
    await context.addInitScript(() => {
      window.__locAsks = 0;
      const geo = { getCurrentPosition(ok, fail) { window.__locAsks += 1; window.__locAsk = { ok, fail }; }, watchPosition() { window.__locAsks += 1; return 0; }, clearWatch() {} };
      Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => geo });
    });
    const page = await context.newPage();
    const sent = [];
    page.on("request", (request) => { if (/35\.16|129\.16|37\.49|126\.86/.test(request.url() + (request.postData() ?? ""))) sent.push(request.url()); });
    const asks = () => page.evaluate(() => window.__locAsks);
    await open(page, "/");
    await page.waitForTimeout(600);
    assert.equal(await asks(), 0, "첫 화면: 들어와도 위치를 묻지 않음");
    assert.equal(await page.locator(".loc-notice").count(), 0, "물음창 옆 안내 띠 없음");
    assert.equal(await page.locator(".ld-score .loc-chip").count(), 0, "점수 카드에 위치 줄 없음(⑯ — 위치는 윗줄 알약)");
    // 윗줄 알약 → 동네 고르기 3판. 설명 글은 맨 아래 "위치 약관 ⓘ" 안에만(무엇을 기억하는지 · 약관). 열어도 아직 묻지 않음.
    await page.locator(".sh-wx").click();
    await page.waitForSelector("dialog[open] .rg-find");
    assert.equal(await asks(), 0, "창을 열어도 묻지 않음");
    assert.equal(await page.locator("dialog[open] .rg-info-pop").count(), 0, "설명 글은 눌렀을 때만");
    await page.locator("dialog[open] .rg-info-btn").click();
    assert.match(await page.locator("dialog[open] .rg-info-pop").innerText(), /찾은 위치는 이 탭에서 30분만 · 내 동네는 \[맞아요\]·직접 고를 때만 저장/, "ⓘ: 무엇을 기억하는지(이 탭 30분 · 내 동네는 맞아요·직접 고를 때만)");
    assert.equal(await page.locator('dialog[open] .rg-info-pop a[href="/terms/location/"]').count(), 1, "ⓘ: 위치 약관 링크");
    // ⓘ 안내는 다시 누르면 닫히고, 열린 채로도 [현재 위치로 찾기]를 누를 수 있다(누르면 안내는 닫힘 · e2e-page-frame 에 폭 3개).
    await page.locator("dialog[open] .rg-info-btn").click();
    assert.equal(await page.locator("dialog[open] .rg-info-pop").count(), 0, "ⓘ: 다시 누르면 닫힘");
    await page.locator("dialog[open] .rg-info-btn").click();
    await page.locator("dialog[open] .rg-info-pop").waitFor();
    await page.locator("dialog[open] .rg-find").click();
    await page.waitForFunction(() => window.__locAsk);
    assert.equal(await asks(), 1, "누르면 한 번 묻기");
    assert.equal(await page.locator("dialog[open] .rg-info-pop").count(), 0, "ⓘ: 찾기를 누르면 안내는 닫힘");
    await page.evaluate(() => window.__locAsk.ok({ coords: { latitude: 35.1631, longitude: 129.1636 } }));
    // 위치를 알면: 확인 카드 "부산 해운대구(…동) · 현재 위치가 맞나요?" [맞아요]. 시·도 칩은 없음.
    await page.waitForFunction(() => /^부산 해운대구/.test(document.querySelector("dialog[open] .rg-card-name")?.textContent ?? ""));
    assert.equal((await page.locator("dialog[open] .rg-card-q").innerText()).trim(), "현재 위치가 맞나요?");
    assert.equal(await page.locator("dialog[open] .rg-sido").count(), 0, "확인 카드가 있으면 시·도 칩 없음");
    // [맞아요]를 누르지 않고 닫으면: 고정하지 않고 지금 위치로 보여 줌(처음 온 사람).
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector(".ld-score-line")?.textContent?.includes("현재 위치 · 부산 해운대구"));
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), null, "현재 위치 동네는 '고른 동네'로 저장하지 않음");
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:loc:v2")), null, "옛 기록 없음");
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /35\.16|129\.16/, "좌표를 브라우저에 남기지 않음");
    // 다른 쪽: 다시 묻지 않고 지금 동네로 바로(알약 = 파란 ◎ 구 이름).
    await open(page, "/races/");
    await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "해운대구");
    await page.waitForTimeout(400);
    assert.equal(await asks(), 0, "다른 쪽에서는 다시 묻지 않음");
    assert.equal(await page.locator('.sh-wx[data-mode="here"]').count(), 1, "윗줄 알약 = 지금 위치");
    // §53: 대회 화면도 현재 위치가 기준. 화면 안 위치 칩은 없음(⑯).
    // ⑲ 19-R1(§62-4): "○○ 기준" 머리줄(.rc-where)은 없어지고 기준점(lib/here useBasePoint)은 줄마다 거리(data-km · 📍글)로 보인다.
    // 같은 뜻을 새 화면에서: 고른 동네가 없는 손님에게 거리가 붙는다 = 지금 위치가 기준 · 그 기준이 해운대(부산 줄은 가깝고 서울 줄은 멀다).
    await page.waitForFunction(() => document.querySelector(".rc-grp .rc-row[data-km]"), null, { timeout: 15_000 });
    const raceSido = new Map(races.map((race) => [race.id, race.sido]));
    const kmRows = await page.locator(".rc-grp .rc-row[data-km]").evaluateAll((rows) => rows.map((row) => ({ id: row.querySelector(".rc-row-name")?.getAttribute("href")?.split("/")[2], km: Number(row.dataset.km) })));
    const bySido = (sido) => kmRows.filter((row) => raceSido.get(row.id) === sido);
    assert.ok(bySido("부산").length + bySido("서울").length >= 1, `대회: 부산 · 서울 줄이 하나는 있어야 기준을 잴 수 있음 ${JSON.stringify(kmRows.slice(0, 6))}`);
    for (const row of bySido("부산")) assert.ok(row.km < 40, `대회 기준 = 지금 위치(해운대): 부산 줄은 가까움 ${row.id} ${row.km}`);
    for (const row of bySido("서울")) assert.ok(row.km > 250, `대회 기준 = 지금 위치(해운대): 서울 줄은 멂 ${row.id} ${row.km}`);
    assert.equal(await page.locator(".rc-tools .loc-chip, .rc-tools .loc-on, .rc-tools .loc-here").count(), 0, "대회 도구줄에 위치 칩 없음");
    // 처음 온 사람 띠(62-1 ②): "부산 해운대구" [바꾸기] → 동네 고르기.
    const first = page.locator('.rg-note[data-kind="first"]');
    await first.waitFor();
    await first.locator(".rg-note-btn").click();
    // 다시 찾기 → §57: 구로구 고척동(양천구청이 더 가까운 자리)도 경계 안이면 구로구. [아니에요] → [현재 위치로 찾기] = 새로 한 번.
    await page.locator("dialog[open] .rg-no").click();
    await page.locator("dialog[open] .rg-find").click();
    await page.waitForFunction(() => window.__locAsk);
    await page.evaluate(() => window.__locAsk.ok({ coords: { latitude: 37.4982, longitude: 126.8672 } }));
    await page.waitForFunction(() => /^서울 구로구/.test(document.querySelector("dialog[open] .rg-card-name")?.textContent ?? ""));
    assert.equal(await asks(), 1, "다시 찾기 = 한 번 묻기");
    // [맞아요] 한 번 = 내 동네 고정(시·군·구 이름 + 동 이름만).
    await page.locator("dialog[open] .rg-yes").click();
    await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "구로구");
    assert.equal(await page.evaluate(() => localStorage.getItem("robom:region:v1")), "서울 구로구", "[맞아요] = 고른 동네");
    assert.equal(await page.locator('.sh-wx[data-mode="home"]').count(), 1, "알약 = 내 동네");
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /37\.49|126\.86/, "고정해도 좌표 없음");
    // 거절: 기억하고, 다음엔 "켜는 법"으로.
    await page.locator(".sh-wx").click();
    await page.locator("dialog[open] .rg-no").click();
    await page.locator("dialog[open] .rg-find").click();
    await page.waitForFunction(() => window.__locAsks === 2);
    await page.evaluate(() => window.__locAsk.fail({ code: 1, PERMISSION_DENIED: 1 }));
    await page.waitForSelector('dialog[open] .rg-loc[data-state=denied] button:has-text("켜는 법")');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("robom:loc:v3")).mode), "denied", "거절 기억");
    await page.keyboard.press("Escape");
    await open(page, "/");
    await page.waitForFunction(() => document.querySelector(".ld-score-line")?.textContent === "서울 구로구 동네 예보");
    await page.waitForTimeout(400);
    assert.equal(await asks(), 0, "거절한 뒤에는 쪽을 열어도 묻지 않음");
    // 오늘 화면도 같은 날씨(§47·§48 "연장선"): 하루 하늘 띠(0~23시 한 줄) · 숫자 줄 · 막대 없음, 받은 시각 글자 없음, 출처는 바닥글 한 줄.
    await open(page, "/today/");
    await page.waitForFunction(() => document.querySelector(".db [role=slider]")?.getAttribute("aria-valuemax") === "23");
    assert.equal(await page.locator(".db-rows, .sky-band, .td-hch, table").count(), 0, "오늘: 띠에 숫자 줄 · 막대 · 표 없음([숫자]를 누르기 전)");
    assert.doesNotMatch(await page.locator("main").innerText(), /받음/, "오늘: 받은 시각 표시 없음");
    assert.match(await page.locator("footer").last().innerText(), /날씨(?: 자료)?: 기상청/, "오늘: 바닥글 날씨 출처");
    // §57: 하늘 창 알약에 지금 비(또는 "비 없음"), "달리기 전 비 알림"·플랜 칸 없음, 옷차림 챙길 것은 내가 더 적을 수 있고 이 브라우저에 남는다.
    await page.waitForSelector(".td-sky .tw-rain");
    const todayText = await page.locator("main").innerText();
    assert.doesNotMatch(todayText, /달리기 전 비 알림|처음 할 일|앱에서 첫 달리기/, "오늘: 뺀 칸 없음");
    assert.equal(await page.locator(".td-plan, .td-phone, .td-links").count(), 0, "오늘: 플랜 칸·휴대폰 칸·바로가기 없음");
    await page.locator(".td-carry-plus").click();
    await page.locator("#td-carry-in").fill("이어폰");
    await page.locator(".td-carry-add button").click();
    await page.waitForFunction(() => [...document.querySelectorAll(".td-carry li[data-mine] b")].some((item) => item.textContent === "이어폰"));
    await page.locator(".td-carry li[data-mine] .td-carry-pill").click();
    assert.equal(await page.locator(".td-carry li[data-mine] .td-carry-pill").getAttribute("aria-pressed"), "true", "오늘: 내가 적은 것도 챙김 표시");
    assert.match(await page.evaluate(() => localStorage.getItem("robom.carry.v1") ?? ""), /이어폰/, "오늘: 챙길 것 이 브라우저에 기억");
    assert.deepEqual(sent, [], "좌표를 서버로 보내지 않음");
    await context.close();
  }

  // ── 날씨를 못 받아도 화면은 조용히 안내만 한다 ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await context.addInitScript(() => { try { window.localStorage.setItem("robom:region:v1", "서울 마포구"); } catch { /* 없음 */ } });
    await context.route(KMA_FILE, (route) => route.fulfill({ status: 503, body: "" }));
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await open(page, "/");
    await page.waitForFunction(() => document.querySelector(".ld-score")?.getAttribute("data-state") === "error");
    assert.match(await page.locator(".ld-score-line").innerText(), /날씨를 불러오지 못했어요/);
    // 오늘(§4-1·§4-18): 안내는 히어로 칸 한 곳만 — 큰 "–점"·같은 문장 되풀이 없음, 윗줄 칩은 동네 이름만(QA 14).
    await open(page, "/today/");
    await page.waitForFunction(() => document.querySelector(".td-fail")?.textContent?.includes("날씨를 못 불러왔어요"));
    assert.equal((await page.locator("body").innerText()).split("날씨를 못 불러왔어요").length - 1, 1, "오늘: 실패 안내 한 번");
    assert.equal(await page.locator(".td-sky .tw-score").count(), 0, "오늘: 점수 없이 점수 줄 숨김");
    assert.equal(await page.locator(".td-sky .tw-rain, .db [role=slider]").count(), 0, "오늘: 비 알약 · 하루 띠 대신 하늘 창 안내");
    await open(page, "/races/");
    // ⑲ 62-1: 머리줄 알약 = 구 이름(REVISION §62 "동네 칩 '구로구'"). 날씨를 못 받아도 같은 이름.
    await page.waitForFunction(() => document.querySelector(".sh-wx .wx-place")?.textContent === "마포구");
    assert.doesNotMatch(await page.locator(".sh-wx").innerText(), /못 불러왔어요/, "윗줄 칩은 실패 문장을 되풀이하지 않음");
    assert.deepEqual(pageErrors, [], "날씨 실패 때 화면 오류 없음");
    await context.close();
  }

  // ── 기상청 예보 파일이 아직 없으면(404) "날씨 준비 중", 운영 빌드는 Open-Meteo 로 대신하지 않는다 ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await context.addInitScript(() => { try { window.localStorage.setItem("robom:region:v1", "서울 마포구"); } catch { /* 없음 */ } });
    await context.route(KMA_FILE, (route) => route.fulfill({ status: 404, body: "" }));
    const page = await context.newPage();
    const pageErrors = [];
    const fallbackCalls = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("request", (request) => { if (/open-meteo\.com/.test(request.url())) fallbackCalls.push(request.url()); });
    await open(page, "/");
    await page.waitForFunction(() => document.querySelector(".ld-score-line")?.textContent?.includes("날씨 준비 중"));
    assert.equal(await page.locator(".ld-score-line button").count(), 0, "준비 중에는 다시 시도 버튼 없음");
    await open(page, "/today/");
    await page.waitForFunction(() => document.querySelector(".td-fail")?.textContent?.includes("날씨 준비 중"));
    assert.doesNotMatch(await page.locator(".td-sky").innerText(), /보는 중|불러오는 중/, "오늘: 준비 중인데 '보는 중'으로 남지 않는다");
    assert.equal(await page.locator(".td-sky .tw-wait").count(), 0, "오늘: 준비 중에는 받는 중 뼈대 대신 안내");
    assert.equal(await page.locator(".td-fail button").count(), 0, "오늘: 준비 중에는 다시 시도 버튼 없음");
    await open(page, "/races/");
    await page.waitForFunction(() => document.querySelector(".sh-wx")?.textContent?.includes("날씨 준비 중"));
    assert.deepEqual(fallbackCalls, [], "운영 빌드는 Open-Meteo 를 부르지 않는다");
    assert.deepEqual(pageErrors, [], "날씨 준비 중 때 화면 오류 없음");
    await context.close();
  }

  // ── 없는 주소는 404 쪽 ──
  if (!externalBase || process.env.E2E_CHECK_404 === "1") {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const response = await page.goto(`${baseUrl}/zzznope/`, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 404, "없는 주소 404");
    assert.equal(await page.locator('main a[href="/races/"]').first().isVisible(), true, "404에서 대회로 가는 길");
    await context.close();
  }

  // 사이트가 싣는 앱 설치 주소(/get/<앱>/)는 출시 상태와 상관없이 "홈 화면에 두기" 안내다(대개편 결정 2): 가게 버튼·QR 없음, 손님 h1 하나.
  for (const { id } of installApps) {
    const installContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const installPage = await installContext.newPage();
    const response = await installPage.goto(`${baseUrl}/get/${id}/`, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 200, `${id}: 응답`);
    assert.equal(await installPage.locator("h1").innerText(), "로봄을 홈 화면에 두기", `${id}: 홈 화면에 두기 안내`);
    for (const gone of [".store-action", ".qr-card", 'a[href*="play.google.com"]']) assert.equal(await installPage.locator(gone).count(), 0, `${id}: ${gone} 없음`);
    await installContext.close();
  }

  // /support 에는 예전 패밀리 앱 안내가 없다(12/8 정리). 그 앱들의 설치·방침 주소는 아래 "예전부터 있던 주소"에서 200 으로 연다.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/support/`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator(".sp-family, img[src^='/install/qr/']").count(), 0, "고객 지원에 다른 앱 안내 없음");
    assert.doesNotMatch(await page.locator("body").innerText(), /야외봄|청약봄|자격증봄/, "고객 지원에 다른 앱 이름 없음");
    await context.close();
  }

  // 예전부터 있던 주소(스토어 등록 정보·검색엔진·광고 확인이 가리킨다)는 실제 배포물에서도 그대로 열린다.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    for (const path of [...legacyRoutes, ...oldAppRoutes, ...legacyHiddenRoutes].map((item) => (item.endsWith("/") ? item : `${item}/`))) {
      const response = await context.request.get(`${baseUrl}${path}`);
      assert.equal(response.status(), 200, `예전 주소 ${path}`);
      const body = await response.text();
      assert.match(body, /<h1/, `예전 주소 ${path} 본문`);
      // 예전 패밀리 앱의 개인정보 처리방침은 Play 정책 때문에 열려 있되 검색에서는 뺀다.
      if (oldAppRoutes.includes(path)) assert.match(body, /<meta name="robots" content="noindex/, `예전 앱 방침 ${path} noindex`);
    }
    // 예전 패밀리 앱의 설치 안내·QR·아이콘·워드마크와 /family/ 자료는 12/8 정리로 지웠다(404).
    for (const id of oldAppIds) {
      for (const path of [`/get/${id}/`, `/install/qr/${id}.svg`, `/install/qr/${id}.png`, `/icons/${id}.svg`, `/brand/bom-${id}.svg`]) {
        assert.equal((await context.request.get(`${baseUrl}${path}`)).status(), 404, `지운 주소 ${path}`);
      }
    }
    for (const path of ["/family/apps.json", "/family/icons.svg"]) assert.equal((await context.request.get(`${baseUrl}${path}`)).status(), 404, `지운 주소 ${path}`);
    const appAds = await context.request.get(`${baseUrl}/app-ads.txt`);
    assert.equal(appAds.status(), 200, "app-ads.txt");
    assert.equal((await appAds.text()).trim(), (await readFile(new URL("../public/app-ads.txt", import.meta.url), "utf8")).trim(), "app-ads.txt 내용");
    for (const path of ["/robots.txt", "/sitemap.xml", "/favicon.ico", "/install/qr/runningbom.svg", "/og-v2.png"]) assert.equal((await context.request.get(`${baseUrl}${path}`)).status(), 200, path);
    // v2 틀 1차: 옛 SVG(봄 꽃 마크·옛 탭 아이콘) 주소는 없다.
    for (const path of ["/favicon.svg", "/icons/robom.svg", "/icons/runningbom.svg", "/brand/bom-robom.svg", "/brand/bom-runningbom.svg"]) assert.equal((await context.request.get(`${baseUrl}${path}`)).status(), 404, `옛 SVG ${path}`);
    // 대회 RSS 와 IndexNow 키 파일(공개)도 배포물에 있다.
    const feed = await context.request.get(`${baseUrl}/races/feed.xml`);
    assert.equal(feed.status(), 200, "races/feed.xml");
    assert.match(await feed.text(), /<rss version="2\.0"[\s\S]*<item>/, "RSS 글");
    const indexNowKey = (await readdir(new URL("../public/", import.meta.url))).find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
    const keyResponse = await context.request.get(`${baseUrl}/${indexNowKey}`);
    assert.equal(keyResponse.status(), 200, "IndexNow 키 파일");
    assert.equal((await keyResponse.text()).trim(), indexNowKey.replace(".txt", ""), "IndexNow 키 내용");
    await context.close();
  }

  const zoomContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await stubWeather(zoomContext);
  const zoomPage = await zoomContext.newPage();
  await zoomPage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  await zoomPage.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  assert.equal(await noOverflow(zoomPage), true, "200% 글자 확대 가로 스크롤");
  await zoomContext.close();

  const authContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const authPage = await authContext.newPage();
  await authPage.goto(`${baseUrl}/auth/callback/?code=must-not-render&state=must-not-render`, { waitUntil: "domcontentloaded" });
  await authPage.waitForFunction(() => location.search === "");
  assert.equal((await authPage.locator("body").innerText()).includes("must-not-render"), false, "인증 query 화면 노출 금지");
  await authContext.close();

  await writeFile(resolve(outputDir, "metrics.json"), `${JSON.stringify(results, null, 2)}\n`);
  console.log(`${browserName}: ${viewports.length} viewports (${viewports.map(([width]) => width).join("·")}) · overflow 0 · touch 48px+ · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
