// 러닝 사전 화면(대개편 14 1단계) e2e. 먼저 `npm run build && node scripts/prerender-static.mjs`.
// 1) 구운 쪽 세기: dist/static/dict/<id>/index.html 이 낱말 183개 모두 + 모음 쪽(하이드레이션 스크립트 포함).
// 2) 모음 쪽(손님·폰 390): 메뉴 칸 · 준비 뒤 검색 · 초성 검색 · 검색 0개(버튼 하나) · 지우기 · ?q= · 탭 6칸 · #주소 조각 · 오늘의 용어.
// 3) 준비 중: 자바스크립트가 아직 안 왔을 때 목록은 보이고 검색 칸은 "준비 중"(aria-busy).
// 4) 낱말 쪽: 제목·설명·DefinedTerm · 응급 = 119 줄(전화 링크) · 통증 = 병원 줄 · 아픈 말 아니면 없음 · 이어 보기 주소 200 · 밑줄 팝업.
// 5) 글자 16·누르는 곳 44(폰) · 회원(가짜 로그인)도 같은 화면 · 콘솔 오류 0. PC 1440 에서 왼쪽 메뉴 "러닝 사전" 켜짐.
// BROWSER=webkit 로 웹킷. E2E_DICT_PORT 로 포트(14번 묶음 범위 5160~5179, 기본 5161).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(siteRoot, "dist", "static");
const browserType = process.env.BROWSER === "webkit" ? webkit : chromium;
const port = Number(process.env.E2E_DICT_PORT ?? 5161);
const externalBase = process.env.BASE_URL;
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const MEMBER = { signedIn: true, nickname: "새벽러너", regionLabel: "서울 마포구", state: { termsOk: true, profileOk: true, quizOk: true, planOk: true, appSeen: true } };

const { TERMS } = await import("../data/dict/terms.ts");
const { pickTermOfDay } = await import("../data/dict/today.ts");
const beginnerCount = TERMS.filter((term) => term.level === "beginner").length;
const topicCount = (topic) => TERMS.filter((term) => term.topic === topic).length;

// ── 1) 구운 쪽 세기 ──
if (!externalBase) {
  const dictDir = join(staticDir, "dict");
  assert.ok(existsSync(join(dictDir, "index.html")), "dist/static/dict/index.html 없음 — 빌드·프리렌더 먼저");
  const built = readdirSync(dictDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && existsSync(join(dictDir, entry.name, "index.html"))).map((entry) => entry.name);
  assert.equal(built.length, TERMS.length, `낱말 쪽 ${built.length}/${TERMS.length}`);
  for (const term of TERMS) {
    const html = readFileSync(join(dictDir, term.id, "index.html"), "utf8");
    assert.match(html, /<script id="_R_">import\("\/assets\//, `${term.id}: 하이드레이션`);
    assert.doesNotMatch(html, /화면을 못 그렸어요/, `${term.id}: 오류 화면으로 구워짐`);
    assert.ok(html.includes(`<h1 id="page-title">${term.word}</h1>`), `${term.id}: 제목`);
    assert.ok(html.includes(`"@type":"DefinedTerm"`), `${term.id}: DefinedTerm`);
  }
  console.log(`구운 쪽: 모음 1 + 낱말 ${built.length}`);
}

const server = externalBase ? null : await startStaticServer({ port });
const browser = pinPreviewDay(await browserType.launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}));
const errors = [];

async function open({ width = 390, height = 844, seed, noScript = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/open-meteo\.com/, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
  await stubKmaWeather(context);
  if (seed) await context.addInitScript((value) => { window.__robomAuthMock = value; }, seed);
  if (noScript) await context.route(/\/assets\/.*\.js$/, (route) => route.abort());
  const page = await context.newPage();
  if (!noScript) {
    page.on("console", (message) => { if (message.type() === "error") errors.push(`${page.url()}: ${message.text()}`); });
    page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  }
  return { context, page };
}
/** 쪽을 떠나기 전에: 틀이 살아나고(shellKeys) 받던 조각이 끝난 뒤에 떠난다. 받는 중에 떠나면 WebKit 이 떠나는 문서에
 *  "Importing a module script failed." 를 남긴다(사람은 못 보는 오류). 기다릴 뿐 콘솔 검사는 그대로. */
async function leaveReady(page) {
  if (!page.url().startsWith(baseUrl)) return;
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready", null, { timeout: 20_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
}
async function go(page, url, options) {
  await leaveReady(page);
  return page.goto(url, options);
}
const ready = (page) => page.locator(".dict-search-hint", { hasText: `낱말 ${TERMS.length}개` }).waitFor();
const visibleRows = (page) => page.locator(".dict-panel:not([hidden]) .ds-row, .dict-results .ds-row");

/** 폰에서 main 안의 보이는 누르는 곳이 모두 44 이상(글 속 밑줄 낱말은 누르는 칸을 ::after 로 44 로 넓혀 뺌). */
async function tapSizes(page, where) {
  const small = await page.evaluate(() => [...document.querySelectorAll("main a, main button, main input, main summary")]
    .filter((el) => !el.closest(".ds-term-word") && !el.classList.contains("ds-term-word") && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && (box.height < 43.5 || box.width < 43.5))
    .map(({ el, box }) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20)}" ${Math.round(box.width)}×${Math.round(box.height)}`));
  assert.deepEqual(small, [], `${where}: 44 미만 누르는 곳`);
}
async function fontAtLeast(page, selector, px, where) {
  const sizes = await page.locator(selector).evaluateAll((els) => els.filter((el) => el.getClientRects().length).map((el) => parseFloat(getComputedStyle(el).fontSize)));
  assert.ok(sizes.length > 0, `${where}: ${selector} 없음`);
  assert.ok(Math.min(...sizes) >= px, `${where}: ${selector} 글자 ${Math.min(...sizes)}px < ${px}`);
}

// ── 2) 모음 쪽 · 손님 · 폰 ──
{
  const { context, page } = await open({ seed: { signedIn: false } });
  await go(page, `${baseUrl}/dict/`, { waitUntil: "load" });
  await ready(page);
  assert.equal(await page.locator("h1").innerText(), "러닝 사전");
  assert.equal(await page.locator(".mb-login-first").count(), 0, "손님도 로그인 안내 없이");
  // 오늘의 러닝 용어 = 오늘(한국 날짜) 고른 낱말
  const pageNow = await page.evaluate(() => Date.now());
  const todayId = pickTermOfDay(TERMS, new Date(pageNow)).id;
  assert.equal(await page.locator(".dict-today [data-term-of-day]").getAttribute("data-term-of-day"), todayId, "오늘의 용어");
  assert.equal(await page.locator(`.dict-today a[href="/dict/${todayId}/"]`).count(), 1, "오늘의 용어 자세히");
  assert.match(await page.locator(".dict-today-eyebrow").innerText(), /오늘의 러닝 용어\s*· \d+월 \d+일/);
  // 탭 6칸: 초보 먼저가 기본
  assert.equal(await page.locator('.dict-tabs [role="tab"]').count(), 6);
  assert.equal(await page.locator('#dict-tab-beginner[aria-selected="true"]').count(), 1);
  assert.equal(await visibleRows(page).count(), beginnerCount, "초보 먼저 낱말 수");
  assert.equal(await page.locator('.dict-panel a.ds-row[href^="/dict/"]').count(), beginnerCount + TERMS.length, "모든 낱말 주소가 쪽에 있음(숨은 탭 포함)");
  await page.locator("#dict-tab-body").click();
  assert.equal(await visibleRows(page).count(), topicCount("body"), "몸 탭");
  assert.match(page.url(), /#body$/, "탭 → 주소 조각");
  await page.locator("#dict-tab-body").press("ArrowRight");
  assert.equal(await page.locator('#dict-tab-beginner[aria-selected="true"]').count(), 1, "← → 키로 탭 옮김(끝에서 처음으로)");
  await tapSizes(page, "모음 390");
  await fontAtLeast(page, ".dict-panel:not([hidden]) .ds-row-title, .dict-hint, .dict-today-short, .dict-search .sf input, .dict-lead", 16, "모음 390");
  await fontAtLeast(page, ".dict-panel:not([hidden]) .ds-row-sub", 14, "모음 390 보조");

  // 검색: 초성 → 페이스가 맨 위, 주소에 ?q=
  const input = page.locator(".dict-search .sf input");
  // 찾기 칸 두 글자 결과(19-P2): 두 글자만 쳐도 결과
  await input.fill("페이");
  await page.locator(".dict-results").waitFor();
  assert.equal(await page.locator(".dict-results a.ds-row").first().getAttribute("href"), "/dict/pace/", "두 글자 검색");
  await input.fill("ㅍㅇㅅ");
  await page.locator(".dict-results").waitFor();
  assert.equal(await page.locator(".dict-results a.ds-row").first().getAttribute("href"), "/dict/pace/", "초성 검색");
  assert.match(page.url(), /\?q=%E3%85%8D%E3%85%87%E3%85%85/, "검색어가 주소에");
  assert.equal(await page.locator(".dict-today").count(), 0, "검색 중엔 오늘의 용어·탭을 숨김");
  // 검색 0개 → 버튼 하나
  await input.fill("zzzq없는말");
  const empty = page.locator(".dict-results .ds-empty");
  await empty.waitFor();
  assert.match(await empty.innerText(), /낱말이 아직 없어요/);
  assert.equal(await page.locator(".dict-results button, .dict-results a").count(), 1, "빈 화면 버튼은 하나");
  await tapSizes(page, "검색 0개 390");
  await page.locator(".dict-results button", { hasText: "검색 지우기" }).click();
  assert.equal(await input.inputValue(), "", "지우기");
  await page.locator(".dict-today").waitFor();
  assert.doesNotMatch(page.url(), /\?q=/, "지우면 주소에서도 빠짐");
  // 지우개(x) 버튼
  await input.fill("lsd");
  await page.locator(".dict-search .sf-x").click();
  assert.equal(await input.inputValue(), "");
  // "나" 전체 메뉴에 러닝 사전(⑲ 62-2: 옛 "전체" 시트를 "나"로 합침)
  await go(page, `${baseUrl}/me/`, { waitUntil: "load" });
  await page.locator('.me-hub-menu a[href="/dict/"]').first().waitFor();
  await leaveReady(page);
  await context.close();
}

// ?q= 와 #주소 조각으로 들어오기
{
  const { context, page } = await open();
  await go(page, `${baseUrl}/dict/?q=lsd`, { waitUntil: "load" });
  await ready(page);
  assert.equal(await page.locator(".dict-search .sf input").inputValue(), "lsd");
  assert.equal(await page.locator(".dict-results a.ds-row").first().getAttribute("href"), "/dict/lsd/", "?q= 로 들어오면 바로 결과");
  await go(page, `${baseUrl}/dict/#training`, { waitUntil: "load" });
  await ready(page);
  await page.locator('#dict-tab-training[aria-selected="true"]').waitFor();
  assert.equal(await visibleRows(page).count(), topicCount("training"), "#training → 훈련 탭");
  await go(page, `${baseUrl}/dict/#beginner`, { waitUntil: "load" });
  await ready(page);
  assert.equal(await page.locator('section#beginner #dict-tab-beginner[aria-selected="true"]').count(), 1, "#beginner(가입 끝 화면 링크) → 초보 먼저");
  await leaveReady(page);
  await context.close();
}

// ── 3) 준비 중(자바스크립트 전): 목록은 보이고 검색 칸은 준비 중 ──
{
  const { context, page } = await open({ noScript: true });
  await go(page, `${baseUrl}/dict/`, { waitUntil: "load" });
  assert.equal(await page.locator('.dict-search[aria-busy="true"] .sf input').count(), 1, "검색 칸 aria-busy");
  assert.match(await page.locator(".dict-search-hint").innerText(), /준비 중/);
  assert.equal(await visibleRows(page).count(), beginnerCount, "목록은 서버에서 그려 바로 보임");
  await context.close();
}

// ── 4) 낱말 쪽 ──
{
  const { context, page } = await open();
  const emergency = TERMS.find((term) => term.id === "heat-stroke");
  await go(page, `${baseUrl}/dict/heat-stroke/`, { waitUntil: "load" });
  assert.equal(await page.locator("h1").innerText(), emergency.word);
  assert.match(await page.title(), /^열사병 뜻 · 러닝 사전 \| 로봄$/);
  assert.match(await page.locator('meta[name="description"]').getAttribute("content"), /^열사병 뜻: /);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://robom.kr/dict/heat-stroke/");
  const care = page.locator('.dict-care[data-care="emergency"]');
  assert.match(await care.innerText(), /119/);
  assert.match(await care.innerText(), /병원/);
  assert.equal(await care.locator('a[href="tel:119"]').count(), 1, "119 전화 링크");
  const graphs = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((el) => JSON.parse(el.textContent)));
  const nodes = graphs.flatMap((graph) => graph["@graph"] ?? [graph]);
  const defined = nodes.find((node) => node["@type"] === "DefinedTerm");
  assert.equal(defined.name, "열사병");
  assert.equal(defined.url, "https://robom.kr/dict/heat-stroke/");
  assert.equal(defined.inDefinedTermSet["@id"], "https://robom.kr/dict/#set");
  assert.ok(nodes.some((node) => node["@type"] === "BreadcrumbList"), "빵부스러기");
  // 이어 보기 주소가 모두 있음
  for (const href of await page.locator(".dict-term-related a.ds-row").evaluateAll((els) => els.map((el) => el.getAttribute("href")))) {
    const response = await page.request.get(`${baseUrl}${href}`);
    assert.equal(response.status(), 200, `이어 보기 ${href}`);
  }
  await tapSizes(page, "응급 낱말 390");
  await fontAtLeast(page, ".dict-term-long p:not(.dict-term-source), .dict-care-text, .dict-care-title", 16, "낱말 390");

  await go(page, `${baseUrl}/dict/plantar-fasciitis/`, { waitUntil: "load" });
  const clinic = page.locator('.dict-care[data-care="clinic"]');
  assert.match(await clinic.innerText(), /아프면 쉬고/);
  assert.equal(await clinic.locator('a[href="tel:119"]').count(), 0, "통증 낱말엔 119 전화 버튼 없음");
  await go(page, `${baseUrl}/dict/lsd/`, { waitUntil: "load" });
  assert.equal(await page.locator(".dict-care").count(), 0, "아픈 말이 아니면 알림 줄 없음");
  assert.equal(await page.locator('.ui-crumb a[href="/dict/#training"]').count(), 1, "빵부스러기 → 주제 탭");

  // 밑줄 팝업: 긴 설명 안의 다른 낱말 → 한 줄 뜻 + 사전에서 자세히
  let found = null;
  for (const term of TERMS) {
    await go(page, `${baseUrl}/dict/${term.id}/`, { waitUntil: "load" });
    if (await page.locator(".dict-term-long .ds-term-word").count()) { found = term; break; }
  }
  assert.ok(found, "긴 설명에 밑줄 낱말이 있는 쪽");
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
  const word = page.locator(".dict-term-long .ds-term-word").first();
  const termId = await page.locator(".dict-term-long .ds-term").first().getAttribute("data-term");
  assert.notEqual(termId, found.id, "자기 자신엔 밑줄 없음");
  assert.ok(!found.related.includes(termId), "이어 보기 낱말엔 밑줄 없음");
  await word.click();
  const pop = page.locator(".ds-term-pop");
  await pop.waitFor();
  assert.equal(await pop.locator(`a[href="/dict/${termId}/"]`).count(), 1, "사전에서 자세히");
  await page.keyboard.press("Escape");
  assert.equal(await pop.count(), 0, "Esc 로 닫힘");
  await leaveReady(page);
  await context.close();
}

// ── 5) PC 1440 · 회원(가짜 로그인)도 같은 화면 ──
{
  const { context, page } = await open({ width: 1440, height: 900, seed: MEMBER });
  await go(page, `${baseUrl}/dict/`, { waitUntil: "load" });
  await ready(page);
  assert.equal(await page.locator('.sh-side a[href="/dict/"][aria-current="page"]').count(), 1, "왼쪽 메뉴 러닝 사전 켜짐");
  assert.equal(await page.locator(".mb-login-first").count(), 0);
  assert.equal(await visibleRows(page).count(), beginnerCount, "회원도 같은 목록");
  await go(page, `${baseUrl}/dict/hyponatremia/`, { waitUntil: "load" });
  assert.equal(await page.locator('.sh-side a[href="/dict/"][aria-current="page"]').count(), 1, "낱말 쪽에서도 메뉴 켜짐");
  await leaveReady(page);
  await context.close();
}

await browser.close();
await server?.close();
assert.deepEqual(errors, [], "콘솔 오류");
console.log(`e2e-page-dict 통과 (${process.env.BROWSER === "webkit" ? "webkit" : "chromium"})`);
