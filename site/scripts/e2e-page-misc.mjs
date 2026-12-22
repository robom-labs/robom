// 장소·프리미엄·고객센터·없는 주소·인터넷 끊김을 실제 정적 결과(dist/static)에서 브라우저로 눌러 본다(s4-misc 담당 쪽 전용).
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { premiumVisible } from "./site-routes.mjs";
import { mapFirst } from "./lib/places-map.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_MISC_PORT ?? 4194);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

// 날씨는 빌드 때 받은 기상청 예보 파일(/weather-data/kma/<nx>-<ny>.json)을 읽는다(s4-weather). 시험에서는 정해 둔 예보로 답한다(scripts/e2e.mjs 와 같은 모양).
const KMA_FILE = /\/weather-data\/kma\/\d+-\d+\.json$/;
function weatherFixture() {
  const base = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const next = new Date(Date.now() + 33 * 3_600_000).toISOString().slice(0, 10);
  const hours = [base, next].flatMap((day) => Array.from({ length: 24 }, (_, hour) => ({
    time: `${day}T${String(hour).padStart(2, "0")}:00`, hour, temp: 8, feel: 6, humidity: 55, dew: -3,
    pop: 0, rain: 0, wind: 2, uv: 1, code: 1, pm25: 12, light: hour >= 8 && hour <= 17,
  })));
  return { v: 1, provider: "kma", base: `${base}T05:00+09:00`, fetchedAt: Date.now(), grid: { nx: 60, ny: 127 }, hours };
}
async function stubWeather(context) {
  await context.route(KMA_FILE, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(weatherFixture()) }));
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
/** 화면에 보이는 산호색 채움 버튼 수. */
const visiblePrimaries = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((node) => { const box = node.getBoundingClientRect(); return box.width > 0 && box.height > 0 && getComputedStyle(node).visibility !== "hidden"; }).length);

const server = externalBase ? null : await startStaticServer({ port });
const browser = await chromium.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);
const errors = [];

try {
  // ── 장소: 넓은 PC(목록 칸 + 지도 + 오른쪽에 뜬 고른 장소 칸) ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`places 1440: ${message.text()}`); });
    await open(page, "/places/"); await mapFirst(page);
    // §54 내 위치 먼저: 위치·동네가 없으면 서울 근처부터(지역 칩은 안 눌림), 거리 숫자 없음.
    await page.waitForFunction(() => /서울 근처/.test(document.querySelector(".pl-count")?.textContent ?? ""));
    assert.equal(await page.locator('.pl-region[aria-pressed="true"]').count(), 0, "지역 칩 안 눌림");
    assert.doesNotMatch(await page.locator(".pl").innerText(), /자료 기준일|후기·별점 준비 중|장소 알려 주기/, "아래 작은 글 없음");
    const paneBox = await page.locator(".pl-pane").boundingBox();
    assert.ok(paneBox && Math.abs(paneBox.width - 400) <= 2, `목록 칸 400px: ${paneBox?.width}`);
    await page.locator(".pl-card").first().click();
    const panel = page.locator(".pl-panel");
    await panel.waitFor();
    // 대개편 6+7 1단계: 고른 코스 칸의 주 버튼(코랄)은 길찾기, 휴대폰으로 보내기는 흰 버튼(12/9 점검 · §52·§54).
    assert.match(await panel.locator(".ui-btn--primary").innerText(), /네이버 지도 길찾기/);
    assert.equal(await panel.locator('.ui-btn--secondary:has-text("휴대폰으로 보내기")').count(), 1);
    assert.match(await panel.locator('a:has-text("네이버 지도 길찾기")').getAttribute("href"), /^https:\/\/map\.naver\.com\//);
    assert.doesNotMatch(await panel.innerText(), /후기|자료 기준일/, "후기 준비 중·자료 기준일 줄 없음(§54)");
    await page.waitForFunction(() => document.querySelector(".pl-panel .pl-score[data-level]"));
    const panelBox = await panel.boundingBox();
    const mapBox = await page.locator(".pl-map").boundingBox();
    assert.ok(panelBox && mapBox && panelBox.width <= 362 && panelBox.x + panelBox.width <= mapBox.x + mapBox.width && panelBox.y + panelBox.height <= mapBox.y + mapBox.height + 1, "고른 장소 칸은 지도 안 오른쪽");
    assert.equal(await visiblePrimaries(page), 1, "코랄 하나");
    await axe(page, "장소 1440 고른 장소");
    await panel.locator(".pl-panel-close").click();
    assert.equal(await page.locator(".pl-panel").count(), 0, "✕로 닫기");
    // 동네를 골라 두었으면(위치는 못 받음) 그 동네에서 가까운 순으로 시작한다.
    await page.evaluate(() => window.localStorage.setItem("robom:region:v1", "부산 해운대구"));
    await open(page, "/places/"); await mapFirst(page);
    await page.waitForFunction(() => /해운대/.test(document.querySelector(".pl-where")?.textContent ?? ""));
    assert.ok(await page.locator(".pl-km").first().isVisible(), "가까운 순 거리");
    assert.equal(await noOverflow(page), true, "장소 1440 가로 스크롤");
    await context.close();
  }

  // ── 장소 사진(§15-21): 모든 곳 같은 모양 — 목록 왼쪽 작은 사진, 고른 장소 칸의 큰 사진 1/n·화살표·작은 사진 줄, 출처 한 줄, 네이버 지도 사진·리뷰 버튼 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`places photos 1440: ${message.text()}`); });
    await open(page, "/places/"); await mapFirst(page);
    const search = page.locator('.pl-tools input[type="search"]');
    await search.fill("이촌한강공원");
    const card = page.locator(".pl-card", { hasText: "이촌한강공원" }).first();
    await card.waitFor();
    const thumb = card.locator("img.pl-thumb");
    assert.equal(await thumb.getAttribute("alt"), "이촌한강공원 사진");
    assert.equal(await thumb.getAttribute("loading"), "lazy");
    assert.equal(await thumb.getAttribute("width"), "76");
    await page.waitForFunction(() => { const img = document.querySelector(".pl-card img.pl-thumb"); return img && img.complete && img.naturalWidth > 0; });
    assert.ok(await thumb.isVisible(), "목록 작은 사진 보임");
    await card.click();
    const panel = page.locator(".pl-panel");
    await panel.waitFor();
    const big = panel.locator(".pl-gal-frame img");
    const count = panel.locator(".pl-gal-count");
    assert.equal((await count.innerText()).replace(/\s+/g, " ").trim(), "사진 1 / 4");
    assert.match(await big.getAttribute("src"), /\/places\/photos\/ichon-hangang-1\.webp$/);
    assert.ok(await big.getAttribute("width") && await big.getAttribute("height"), "큰 사진 너비·높이");
    await page.waitForFunction(() => { const img = document.querySelector(".pl-panel .pl-gal-frame img"); return img && img.complete && img.naturalWidth > 0; });
    const frame = await panel.locator(".pl-gal-frame").boundingBox();
    assert.ok(frame && Math.abs(frame.width / frame.height - 1.6) < 0.02, `큰 사진 16:10: ${frame?.width}x${frame?.height}`);
    await panel.getByRole("button", { name: "다음 사진" }).click();
    assert.equal((await count.innerText()).replace(/\s+/g, " ").trim(), "사진 2 / 4");
    assert.match(await big.getAttribute("src"), /ichon-hangang-2\.webp$/);
    await panel.getByRole("button", { name: "이전 사진" }).click();
    await panel.getByRole("button", { name: "이전 사진" }).click();
    assert.equal((await count.innerText()).replace(/\s+/g, " ").trim(), "사진 4 / 4", "처음에서 이전 = 마지막");
    // 작은 사진 줄: 4장 모두 · 지금 사진이 눌린 상태 · 누르면 그 사진(한국관광공사 사진은 공공누리 출처 줄).
    const strip = panel.locator(".pl-gal-strip");
    assert.equal(await strip.getAttribute("aria-label"), "이촌한강공원 사진 고르기");
    assert.equal(await strip.locator("button.pl-gal-pick").count(), 4, "작은 사진 4장");
    assert.equal(await strip.getByRole("button", { name: "사진 4" }).getAttribute("aria-pressed"), "true");
    const stripBox = await strip.boundingBox();
    assert.ok(stripBox && frame && stripBox.y >= frame.y + frame.height - 1 && Math.abs(stripBox.width - frame.width) < 2, "작은 사진 줄 = 큰 사진 바로 아래 같은 폭");
    assert.match(await big.getAttribute("src"), /ichon-hangang-4\.webp$/);
    assert.match(await panel.locator(".pl-gal-credit").innerText(), /^사진 한국관광공사 · 공공누리 제1유형$/);
    assert.match(await panel.locator(".pl-gal-credit").getAttribute("href"), /^https:\/\/tong\.visitkorea\.or\.kr\//);
    await strip.getByRole("button", { name: "사진 1" }).click();
    assert.equal((await count.innerText()).replace(/\s+/g, " ").trim(), "사진 1 / 4", "작은 사진을 누르면 그 사진");
    assert.equal(await strip.getByRole("button", { name: "사진 1" }).getAttribute("aria-pressed"), "true");
    const credit = panel.locator(".pl-gal-credit");
    assert.ok(await credit.isVisible(), "출처 한 줄 보임");
    assert.match(await credit.innerText(), /^사진 © .+ · CC BY-SA 2\.0 · 위키미디어 공용$/);
    assert.match(await credit.getAttribute("href"), /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(parseFloat(await credit.evaluate((node) => getComputedStyle(node).fontSize)) >= 12, "출처 글자 12px 이상");
    const naver = panel.locator("a.pl-naver");
    assert.equal(await naver.innerText(), "네이버 지도에서 사진·리뷰 보기");
    assert.equal(await naver.getAttribute("href"), `https://map.naver.com/p/search/${encodeURIComponent("이촌한강공원")}`);
    assert.equal(await naver.getAttribute("target"), "_blank");
    assert.match(await naver.getAttribute("rel"), /noopener/);
    const creditBox = await credit.boundingBox();
    const naverBox = await naver.boundingBox();
    assert.ok(creditBox && naverBox && frame && creditBox.y >= frame.y + frame.height - 1 && naverBox.y >= creditBox.y + creditBox.height - 1, "사진 → 출처 → 네이버 버튼 순서");
    await axe(page, "장소 사진 1440");
    // 예전에 사진이 없던 곳(반포한강공원)도 같은 모양: 큰 사진 · 1/n · 작은 사진 줄 · 출처 한 줄 · 네이버 버튼(종류 그림 없음).
    await panel.locator(".pl-panel-close").click();
    await search.fill("반포한강공원");
    await page.locator(".pl-card", { hasText: "반포한강공원" }).first().click();
    await panel.waitFor();
    assert.match(await panel.locator(".pl-gal-frame img").getAttribute("src"), /banpo-hangang-1\.webp$/);
    assert.equal(await panel.locator(".pl-gal-frame .pl-kart").count(), 0, "종류 그림 없음");
    assert.equal((await panel.locator(".pl-gal-count").innerText()).replace(/\s+/g, " ").trim(), "사진 1 / 4");
    assert.equal(await panel.locator(".pl-gal-strip button.pl-gal-pick").count(), 4);
    assert.match(await panel.locator(".pl-gal-credit").innerText(), /^사진 한국관광공사 · 공공누리 제1유형$/);
    assert.equal(await panel.locator("a.pl-naver").getAttribute("href"), `https://map.naver.com/p/search/${encodeURIComponent("반포한강공원")}`);
    assert.ok(await page.locator(".pl-card", { hasText: "반포한강공원" }).first().locator("img.pl-thumb").isVisible(), "목록에도 사진");
    await axe(page, "장소 사진 반포 1440");
    // 진짜 사진이 없는 곳(안동시민운동장)도 같은 모양 3장: 로봄이 그린 코스 그림 → 장소 한눈에 → 어디쯤(그림이라고 적음).
    await panel.locator(".pl-panel-close").click();
    await search.fill("안동시민운동장");
    const zeroCard = page.locator(".pl-card", { hasText: "안동시민운동장" }).first();
    assert.ok(await zeroCard.locator(".pl-thumb--course svg").isVisible(), "목록 작은 그림 = 코스 그림");
    await zeroCard.click();
    await panel.waitFor();
    const zero = panel.locator(".pl-gal");
    assert.equal(await zero.getAttribute("data-kinds"), "course,info,where");
    assert.equal((await zero.locator(".pl-gal-count").innerText()).replace(/\s+/g, " ").trim(), "그림 1 / 3");
    assert.equal(await zero.locator(".pl-gal-strip button.pl-gal-pick").count(), 3);
    assert.ok(await zero.locator(".pl-tile--course .pl-cline-path").isVisible(), "코스 선");
    assert.equal(await zero.locator(".pl-tile-tag").innerText(), "코스 그림");
    assert.match(await zero.locator(".pl-tile-chip").innerText(), /^코스 \d+(\.\d)?(km|m) · (한 바퀴|편도)$/);
    assert.match(await zero.locator(".pl-gal-credit").innerText(), /^로봄이 그린 코스 그림 · 지도 자료 (OpenStreetMap|두루누비\(한국관광공사\))$/);
    const zeroFrame = await zero.locator(".pl-gal-frame").boundingBox();
    assert.ok(zeroFrame && Math.abs(zeroFrame.width / zeroFrame.height - 1.6) < 0.02, "그림도 16:10");
    await zero.getByRole("button", { name: "장소 한눈에 (2)" }).click();
    assert.equal(await zero.locator(".pl-tile-tag").innerText(), "장소 한눈에");
    assert.match(await zero.locator(".pl-tile--info").innerText(), /안동시민운동장[\s\S]*종류[\s\S]*운동장[\s\S]*지역[\s\S]*코스/);
    assert.match(await zero.locator(".pl-gal-credit").innerText(), /사진 아님/);
    await zero.locator('.pl-gal-arrow[data-dir="next"]').click();
    assert.equal(await zero.locator(".pl-tile-tag").innerText(), "어디쯤");
    assert.ok(await zero.locator(".pl-gal-frame .pl-where-pin").isVisible(), "어디쯤 핀");
    await axe(page, "장소 그림 안동 1440");
    await context.close();
  }

  // ── 장소: 태블릿(지도 아래에서 올라온 칸) · 휴대폰(카드 안에 펼침, 휴대폰으로 보내기 없음) ──
  for (const [width, height] of [[834, 1112], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    await open(page, "/places/"); await mapFirst(page);
    await page.locator(".pl-card").first().click();
    if (width >= 768) {
      await page.locator('.pl-panel[data-variant="sheet"]').waitFor();
    } else {
      await page.locator(".pl-inline").waitFor();
      assert.equal(await page.locator('.pl-inline :text("휴대폰으로 보내기")').count(), 0, "휴대폰에서는 휴대폰으로 보내기 없음");
      assert.equal(await page.locator('.pl-inline a:has-text("네이버 지도 길찾기")').count(), 1);
    }
    // 휴대폰·태블릿도 같은 사진 모양: 큰 사진 + 작은 사진 줄(3장 이상) + 출처 한 줄.
    const gallery = page.locator(width >= 768 ? '.pl-panel[data-variant="sheet"] .pl-gal' : ".pl-inline .pl-gal");
    assert.ok(await gallery.locator(".pl-gal-frame img").isVisible(), `장소 ${width}: 큰 사진`);
    assert.ok(await gallery.locator(".pl-gal-strip button.pl-gal-pick").count() >= 3, `장소 ${width}: 작은 사진 줄`);
    assert.ok(await gallery.locator(".pl-gal-credit").isVisible(), `장소 ${width}: 출처 한 줄`);
    const pick = await gallery.locator(".pl-gal-pick").first().boundingBox();
    assert.ok(pick && pick.height >= 40, `장소 ${width}: 작은 사진 누르기 쉬운 크기 ${pick?.height}`);
    assert.equal(await noOverflow(page), true, `장소 ${width} 가로 스크롤`);
    await axe(page, `장소 ${width} 고른 장소`);
    if (width < 768) {
      // 휴대폰: 진짜 사진이 없는 곳도 같은 16:10 틀 · 3장 · 그림 안 글자가 틀 밖으로 나가지 않음.
      await page.locator('.pl-tools input[type="search"]').fill("안동시민운동장");
      await page.locator(".pl-card", { hasText: "안동시민운동장" }).first().click();
      const zero = page.locator(".pl-inline .pl-gal");
      await zero.waitFor();
      assert.equal(await zero.getAttribute("data-slides"), "3");
      for (const name of ["코스 그림 (1)", "장소 한눈에 (2)", "어디쯤 (3)"]) {
        await zero.getByRole("button", { name }).click();
        const fits = await zero.locator(".pl-gal-frame").evaluate((frame) => [...frame.querySelectorAll(".pl-tile *")].every((node) => {
          const a = node.getBoundingClientRect(); const b = frame.getBoundingClientRect();
          return a.width === 0 || (a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1);
        }));
        assert.ok(fits, `휴대폰 ${name}: 틀 안`);
      }
      await axe(page, "장소 그림 390");
    }
    await context.close();
  }

  // ── 프리미엄: 값 3장(한 달 → 1년 → 평생 · 휴대폰은 골라 보기) · 알림 받기 미리 보기(브라우저에만 기억) ──
  // ㉒ §65-3: open 단계에는 이 화면이 없다(곧바로 넘김 — scripts/e2e-page-open.mjs 가 본다). paid 로 구우면 이 화면을 본다.
  for (const [width, height] of premiumVisible ? [[1440, 1000], [390, 844]] : []) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(s4-weather 합친 뒤 없으면 404 콘솔 오류)
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`premium ${width}: ${message.text()}`); });
    await open(page, "/premium/");
    assert.equal(await visiblePrimaries(page), 1, `프리미엄 ${width}: 보이는 코랄 하나`);
    // 값 3장: 왼쪽 → 오른쪽 한 달 → 1년 → 평생, 셋 다 첫 화면 안(스크롤 없이).
    const cards = await page.locator(".pm-plan").evaluateAll((nodes) => nodes.map((node) => { const box = node.getBoundingClientRect(); return { id: node.getAttribute("data-plan"), x: box.x, bottom: box.bottom }; }));
    assert.deepEqual(cards.map((card) => card.id), ["monthly", "yearly", "lifetime"], `프리미엄 ${width}: 카드 순서`);
    assert.ok(cards[0].x < cards[1].x && cards[1].x < cards[2].x, `프리미엄 ${width}: 왼 → 오`);
    for (const card of cards) assert.ok(card.bottom <= height, `프리미엄 ${width}: ${card.id} 카드 첫 화면 안(${card.bottom})`);
    const toggle = page.locator(".pm-notify:visible").first();
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await page.waitForLoadState("networkidle"); // 화면 코드가 다 붙은 뒤에 누른다(바쁜 기계에서 붙기 전에 눌러 아무 일도 없던 것)
    await toggle.click();
    await page.waitForFunction(() => document.querySelector(".pm-notify:not([hidden])")?.getAttribute("aria-pressed") === "true", null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => window.localStorage.getItem("robom:premium-notify:v1")), "1");
    await open(page, "/premium/");
    await page.waitForFunction(() => document.querySelector(".pm-notify:not([hidden])")?.getAttribute("aria-pressed") === "true");
    if (width < 768) {
      // 휴대폰: 처음엔 1년이 아래 크게 → 평생을 누르면 평생이 크게, 큰 버튼은 금.
      assert.equal(await page.locator(".pm-detail").getAttribute("data-plan"), "yearly", "휴대폰 처음 고른 것 1년");
      await page.waitForLoadState("networkidle");
      await page.locator('.pm-plan[data-plan="lifetime"] .pm-plan-pick').click();
      await page.waitForFunction(() => document.querySelector(".pm-detail")?.getAttribute("data-plan") === "lifetime", null, { timeout: 5000 });
      assert.equal(await page.locator(".pm-go .pm-notify--gold:visible").count(), 1, "평생 → 금 버튼");
      assert.equal(await page.locator('.pm-plan[data-plan="lifetime"] .pm-plan-pick').getAttribute("aria-pressed"), "true");
    }
    assert.equal(await noOverflow(page), true, `프리미엄 ${width} 가로 스크롤`);
    await axe(page, `프리미엄 ${width}`);
    await context.close();
  }

  // ── 고객센터: 찾기 0개 → 이렇게 찾아볼까요, 문의하기 창(메일 주소 + 복사) ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await open(page, "/help/");
    await page.locator(".hp-search-box input").fill("워치");
    await page.waitForFunction(() => /‘워치’ 질문 [1-9]/.test(document.querySelector(".hp-list-title")?.textContent ?? ""));
    await page.locator(".hp-search-box input").fill("zzz없는말");
    await page.locator(".hp-none").waitFor();
    assert.match(await page.locator(".hp-none").innerText(), /이렇게 찾아볼까요/);
    await page.locator('.ui-head-actions button:has-text("문의하기")').click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.match(await dialog.innerText(), /hello\.robom@gmail\.com/);
    assert.equal(await dialog.locator('button:has-text("주소 복사")').count(), 1);
    await axe(page, "고객센터 문의하기 창");
    await dialog.locator('button[aria-label="닫기"]').click();
    assert.equal(await noOverflow(page), true);
    await context.close();
  }

  // ── 없는 주소: 찾기 버튼이 진짜 찾기를 연다 ──
  if (!externalBase || process.env.E2E_CHECK_404 === "1") {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const response = await page.goto(`${baseUrl}/zzz-misc-nope/`, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 404);
    await page.waitForFunction(() => { const link = document.querySelector("a[href]"); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
    assert.equal(await page.locator('main a[href="/today/"]').isVisible(), true, "오늘로 가기");
    await page.locator(".nf-search").click();
    await page.locator("dialog.sh-palette input").waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    assert.equal(await noOverflow(page), true);
    await axe(page, "404 390");
    await context.close();
  }

  // ── 인터넷 끊김: 위 막대 아래 띠, 다시 연결되면 사라짐 ──
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await stubWeather(context);
    const page = await context.newPage();
    await open(page, "/places/"); await mapFirst(page);
    await context.setOffline(true);
    await page.locator(".st-offline").waitFor();
    assert.match(await page.locator(".st-offline").innerText(), /인터넷이 끊겼어요[\s\S]*받은 내용/);
    await context.setOffline(false);
    await page.locator(".st-offline").waitFor({ state: "detached" });
    await context.close();
  }

  // ── 초보 길(⑱-2 · ⑱-9 · 판 Easy ①②③): 첫 화면 그림 버튼 → 고르기 → 오늘 이거 하나 → 타이머 → 느낌 한 번 → 시간 도장 ──
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 1000]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await stubWeather(context);
    const page = await context.newPage();
    page.on("console", (message) => { if (message.type() === "error") errors.push(`start ${width}: ${message.text()}`); });
    await open(page, "/");
    const picks = page.locator(".ld-begin-pick");
    assert.equal(await picks.count(), 3, `${width}: 그림 버튼 3개`);
    for (const index of [0, 1, 2]) assert.equal(await picks.nth(index).isVisible(), true, `${width}: 그림 버튼 ${index + 1}`);
    assert.equal(await noOverflow(page), true, `${width}: 첫 화면 가로 스크롤`);
    await picks.nth(1).click();
    await page.waitForURL(/\/start\/\?from=walkrun/);
    await page.locator(".ez-pick").waitFor();
    assert.equal(await page.locator('.ez-stop-btn[aria-checked="true"]').innerText().then((text) => text.includes("1~5분")), true, `${width}: 걷다 뛰다가 골라져 있음`);
    assert.equal(await page.locator("h1").count(), 1, `${width}: 고르기 h1 하나`);
    assert.equal(await noOverflow(page), true, `${width}: 고르기 가로 스크롤`);
    if (width === 390) await axe(page, "start 고르기 390");
    await page.locator(".ez-go").click();
    await page.locator(".ez-today").waitFor();
    assert.equal(new URL(page.url()).search, "", `${width}: 고른 뒤 주소 깨끗`);
    assert.match(await page.locator(".ez-one").innerText(), /오늘 이거 하나[\s\S]*달리기 1분[\s\S]*걷기 2분[\s\S]*× 7[\s\S]*말 술술/);
    assert.equal(await page.locator(".ez-today h1").count(), 1, `${width}: 쉬운 화면 h1`);
    assert.equal(await noOverflow(page), true, `${width}: 쉬운 화면 가로 스크롤`);
    // 시작 단추는 아래 탭(가운데 + 포함)에 가리지 않는다.
    const go = await page.locator(".ez-start").boundingBox();
    const tabs = await page.locator(".sh-tabs").boundingBox().catch(() => null);
    if (tabs && (await page.locator(".sh-tabs").isVisible())) assert.ok(go && go.y + go.height <= tabs.y + 1, `${width}: 시작 단추가 아래 탭 위`);
    if (width === 390) await axe(page, "start 쉬운 화면 390");
    await page.locator(".ez-start").click();
    await page.locator(".ez-run").waitFor();
    assert.match(await page.locator(".ez-run-now").innerText(), /달리기/);
    // 30초 안이면 [그만] → 쉬운 화면. 시계를 앞으로 돌려 [여기까지]로 끝낸다.
    await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 6 * 60_000; });
    await page.locator(".ez-run-btns button", { hasText: "여기까지" }).click();
    await page.locator(".ez-done").waitFor();
    assert.match(await page.locator(".ez-done-title").innerText(), /끝!/);
    assert.equal(await page.locator('.ez-feel-btn[aria-pressed="true"]').innerText(), "딱 좋아요", `${width}: 느낌 처음 값`);
    assert.equal(await page.locator(".ez-feel-btn").count(), 3);
    if (width === 390) await axe(page, "start 끝난 뒤 390");
    await page.locator(".ez-done .ds-btn--primary").click();
    await page.locator(".pp-ladder").waitFor();
    const ladder = page.locator(".pp-ladder li");
    assert.equal(await ladder.count(), 9, `${width}: 여권 도장 9칸`);
    assert.deepEqual(await page.locator(".pp-ladder li[data-got]").evaluateAll((items) => items.map((item) => item.dataset.stamp)), ["first-walkrun", "first-walk"], `${width}: 첫 걷기 · 첫 걷뛰`);
    assert.match(await page.locator(".pp-ladder li[data-next]").innerText(), /5분 이어 달리기/);
    assert.equal(await page.locator('.pp-ladder li[data-stamp="first-5k"]').count(), 1, "first-5k 칸");
    assert.match(await page.locator(".pp-days").innerText(), /달린 날\s*1\s*일/);
    assert.match(await page.locator(".ez-one").innerText(), /오늘 끝/);
    assert.equal(await page.locator(".ez-start").count(), 0, `${width}: 한 날은 시작 단추 없음`);
    assert.equal(await noOverflow(page), true, `${width}: 도장 가로 스크롤`);
    // 완주 날(5K 첫 완주 끝 회차): 남은 거리 큰 숫자 하나 · 편하게 · 페이스 숫자 없음 → 여기까지 3km → this-far 도장.
    if (width === 390) {
      await page.evaluate(() => {
        const log = Array.from({ length: 15 }, (_, index) => ({ day: `2026-10-${String(index + 1).padStart(2, "0")}`, kind: "done", runMin: 20 }));
        localStorage.setItem("robom:easy:v1", JSON.stringify({ pick: "run30", startedDay: "2026-10-01", log }));
        localStorage.removeItem("robom:passport:v1");
      });
      await page.reload();
      await page.locator(".pp-finish").waitFor();
      assert.match(await page.locator(".pp-finish").innerText(), /5K 완주 날[\s\S]*5\.0[\s\S]*km[\s\S]*편하게/);
      assert.doesNotMatch(await page.locator(".ez-one").innerText(), /\/km|페이스|\d+:\d{2}/, "페이스 숫자 없음");
      await page.locator(".ez-start").click();
      await page.locator(".ez-run").waitFor();
      await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 25 * 60_000; });
      await page.locator(".ez-run-btns button", { hasText: "여기까지" }).click();
      await page.locator(".ez-km").waitFor();
      for (let step = 0; step < 4; step += 1) await page.locator(".ez-km-btn").first().click();
      assert.match(await page.locator(".ez-done-title").innerText(), /여기까지 3km/);
      await page.locator(".ez-done .ds-btn--primary").click();
      await page.locator(".pp-far").waitFor();
      assert.match(await page.locator(".pp-far").innerText(), /여기까지 3km/);
      assert.equal(await page.locator('.pp-ladder li[data-stamp="first-3k"][data-got]').count(), 1, "첫 3km");
      assert.equal(await page.locator('.pp-ladder li[data-stamp="first-5k"][data-got]').count(), 0, "5K 는 아직");
    }
    await context.close();
  }

  assert.deepEqual(errors, [], "console errors");
  console.log(`misc e2e: 장소(1440·834·390) · ${premiumVisible ? "프리미엄(1440·390)" : "프리미엄 화면 없음(open)"} · 고객센터 · 404 · 인터넷 끊김 · 초보 길(390·820·1440) — 통과`);
} finally {
  await browser.close();
  server?.close();
}
