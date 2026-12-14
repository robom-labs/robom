// 훈련(/train/run/ · /train/strength/ · /train/gym/ · /train/diet/, v2 틀 1차 진짜 주소) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다(⑱-1 판 Fit · ⑱-15).
// 11 폭(320 · 360 · 390 · 430 · 768 · 800 · 820 · 1024 · 1180 · 1280 · 1440): fitcheck 0 · 칩/칸 글자 가운데(1px) · 누르는 곳 44px · 하단바 가림 0 ·
// 가로 넘침 0 · 보이는 코랄 주 버튼 1 · 트랙 그림 4크기 · 폭마다 배치(폰 카드 / 태블릿 세로 표 4칸 + 첫 칸 붙잡기 / 태블릿 가로 1024~1439 표 60 : 자세히 40 /
// PC 1440~1679 표가 본문을 다 쓰고 자세히는 칸을 누르면 오른쪽 서랍(304 · 고른 칸을 덮지 않음 · ✕ · Esc · 초점 되돌림) /
// 1680 · 1920 3단: 표가 본문을 다 쓰고 오른쪽 곁칸(304) 하나에 자세히(위) + 내 폰(아래)이 늘 보임 · 칸을 누르면 곁칸 자세히만 바뀜).
// 390 · 820 · 1440: 범위 밖 칸 → 가까운 시간 · [+ 넣기] → 새로 고친 뒤 남음 · [오늘 N분] · 걷기 · km/h · 유명 훈련 · 수준 칩 → 쉬운 화면.
// 옛 주소 /train/ · /train/#strength · /train/#gym · /train/#id 넘김, /train/run/#id 창의 [+ 오늘에 넣기] · 헬스(/train/gym/) · 식단(1차 고침), 접근성(axe) · 콘솔 오류.
// 내 폰 미리보기(⑱-4 · ⑱-15): 1680~ 오른쪽 곁칸(304, 자세히 아래) · 1024~1679 접은 단추(열고 닫기 · 뒤로 = 닫기, 1440 은 본문 1,120 그대로 · 서랍과 함께) · 820 아래 0,
// 1680 [+ 넣기] → ① ② · 합친 분 · × → [+ 넣기]로 · 새로 고침 · /plan/ 같은 날.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";
import { premiumVisible } from "./site-routes.mjs";

const externalBase = process.env.BASE_URL;
const port = Number(process.env.E2E_TRAIN_PORT ?? 4197);
const baseUrl = (externalBase || `http://127.0.0.1:${port}`).replace(/\/$/, "");
const outputDir = process.env.SHOTS_DIR || fileURLToPath(new URL("../screenshots/train/", import.meta.url));
const axeSource = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

const fitcheckSource = await readFile(new URL("./lib/fitcheck.js", import.meta.url), "utf8");
const DAYS_KEY = "robom:days:v1";
const ME_KEY = "robom:me:v1";

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visiblePrimary = (page) => page.evaluate(() => [...document.querySelectorAll(".ui-btn--primary")].filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("dialog:not([open])"); }).map((el) => el.textContent.trim()));
/** 창이 모달인지 + 창 안에 보이는 주 버튼 글. */
const sheetPrimary = (page, selector) => page.evaluate((selector) => {
  const sheet = document.querySelector(selector);
  const inSheet = sheet ? [...sheet.querySelectorAll(".ui-btn--primary")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }).map((el) => el.textContent.trim()) : [];
  return { modal: Boolean(sheet?.matches(":modal")), inSheet };
}, selector);
async function axe(page, name) {
  // 칩·버튼 색 바뀜(0.12초)이 끝난 뒤에 잰다(바뀌는 중간 색을 대비 위반으로 읽지 않게).
  await page.waitForTimeout(300);
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } })).violations.map(({ id, nodes }) => ({ id, targets: nodes.slice(0, 5).map((node) => node.target) })));
  assert.deepEqual(violations, [], `${name} 접근성 위반: ${JSON.stringify(violations)}`);
}
/** 하이드레이션이 끝날 때까지(고르기 화면의 수준 칩 또는 옛 #id 창). */
async function open(page, path) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const button = document.querySelector(".fp-level, .tr-tabs a"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
// v2 틀 1차: 탭마다 진짜 주소(/train/run|gym|diet/). 탭 = 링크 → 새 쪽이 다 그려질 때까지 기다린다.
const TAB_PATH = { 러닝: "/train/run/", 근력: "/train/strength/", 헬스: "/train/gym/", 식단: "/train/diet/" };
async function tab(page, name) {
  await page.locator(`.tr-tabs a:has-text("${name}")`).click();
  await page.waitForURL(`**${TAB_PATH[name]}`, { waitUntil: "load" });
  await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet));
  await page.waitForFunction(() => { const link = document.querySelector('.tr-tabs a[aria-current="page"]'); return Boolean(link) && Object.keys(link).some((key) => key.startsWith("__react")); });
}
const readStore = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) || "null"), key);
/** 저장된 블록 제목(모든 날 · 모든 줄). */
const savedTitles = async (page) => {
  const days = await readStore(page, DAYS_KEY);
  return (days?.lines ?? []).flatMap((line) => line.blocks.map((block) => `${block.suggested ? "~" : ""}${block.title}`));
};
const watchErrors = (page) => {
  const errors = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url || "inline"}`); });
  // 고르기·탭 바꾸기가 쪽 자료(.rsc)를 다시 받으려 하면 안 된다(정적 배포에는 없다).
  page.on("response", (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => { if (!/ERR_ABORTED|cancel/i.test(request.failure()?.errorText ?? "")) errors.push(`request failed: ${request.url()}`); });
  return errors;
};
/** 글자 맞춤(scripts/lib/fitcheck.js): 쪽 전체 높이로 늘려서 root 안을 잰다. */
async function fit(page, selector) {
  await page.evaluate(() => document.fonts?.ready);
  const size = page.viewportSize();
  // 화면 높이를 따라 길어지는 칸(1680~ 곁칸: 화면 높이까지 · 안에서 밀기)이 있어, 쪽 높이가 멈출 때까지 늘린다(3번까지).
  let full = size.height;
  for (let i = 0; i < 3; i += 1) {
    const next = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
    if (next <= full) break;
    full = next;
    await page.setViewportSize({ width: size.width, height: full });
    await page.waitForTimeout(300);
  }
  const found = await page.evaluate(({ src, sel }) => { if (!window.__fitcheck) (0, eval)(src); const root = document.querySelector(sel); return root ? window.__fitcheck(root) : [{ kind: "missing", text: sel }]; }, { src: fitcheckSource, sel: selector });
  if (full > size.height) { await page.setViewportSize(size); await page.waitForTimeout(150); }
  return found;
}
/** 칩 · 버튼 · 칸 글자가 상자 가운데(1px 안). 보이는 것만 잰다. */
const offCenter = (page, selector, axis = "xy") => page.evaluate(({ sel, axis }) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1 || getComputedStyle(el).visibility === "hidden" || el.closest("dialog:not([open])")) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const parts = [...range.getClientRects()].filter((r) => r.width >= 1);
    if (!parts.length) continue;
    const left = Math.min(...parts.map((r) => r.left)), right = Math.max(...parts.map((r) => r.right));
    const top = Math.min(...parts.map((r) => r.top)), bottom = Math.max(...parts.map((r) => r.bottom));
    const cs = getComputedStyle(el);
    const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth);
    const dx = (left + right) / 2 - (box.left + bl + box.right - br) / 2;
    const dy = (top + bottom) / 2 - (box.top + bt + box.bottom - bb) / 2;
    if ((axis.includes("x") && Math.abs(dx) > 1) || (axis.includes("y") && Math.abs(dy) > 1)) out.push(`${el.className} "${el.textContent.trim().slice(0, 16)}" dx ${dx.toFixed(1)} dy ${dy.toFixed(1)}`);
  }
  return out;
}, { sel: selector, axis });
/** 보이는 버튼은 44px 이상 · 폰 글자는 13px 이상(svg 글자는 fitcheck 가 12px 로 잰다). */
const smallTaps = (page) => page.evaluate(() => [...document.querySelectorAll(".fp button, .fp summary")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("dialog:not([open])") && (r.height < 43.5 || r.width < 43.5); }).map((el) => `${el.className} "${el.textContent.trim().slice(0, 12)}" ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`));
const smallText = (page) => page.evaluate(() => [...document.querySelectorAll(".fp *")].filter((el) => {
  if (el.closest("svg") || el.closest(".sr-only")) return false;
  const own = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
  const r = el.getBoundingClientRect();
  return own && r.width > 2 && r.height > 2 && parseFloat(getComputedStyle(el).fontSize) < 12.95;
}).map((el) => `${el.className || el.tagName} "${el.textContent.trim().slice(0, 12)}" ${getComputedStyle(el).fontSize}`));
/** 표 상자: 실제 넘침 · data-overflow · 밀기 힌트 보임 · 가로 막대 높이. */
const tableSwipe = (page) => page.evaluate(() => {
  const box = document.querySelector(".fp-tablebox");
  const wrap = box.querySelector(".fp-tablewrap");
  const hint = box.querySelector(".fp-swipe").getBoundingClientRect();
  // left · client · full · end · gap(표 오른쪽 끝 − 보이는 칸 오른쪽 끝)은 실패 글에 찍는 잰 값(판정에는 안 써요).
  const view = wrap.getBoundingClientRect();
  const gap = Math.round((wrap.querySelector("table").getBoundingClientRect().right - (view.left + wrap.clientLeft + wrap.clientWidth)) * 100) / 100;
  return { over: wrap.scrollWidth > wrap.clientWidth + 1, flag: box.dataset.overflow, hint: hint.width > 0 && hint.height > 0, bar: wrap.offsetHeight - wrap.clientHeight, overflowX: getComputedStyle(wrap).overflowX, left: wrap.scrollLeft, client: wrap.clientWidth, full: wrap.scrollWidth, end: box.dataset.end, gap };
});
const shown = (page, selector) => page.locator(selector).first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }).catch(() => false);
const rect = (page, selector) => page.locator(selector).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });

const server = externalBase ? null : await startStaticServer({ port });
await mkdir(outputDir, { recursive: true });
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const browser = await (browserName === "webkit" ? webkit : chromium).launch(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {});
pinPreviewDay(browser);

try {
  const SIZES = [[320, 640], [360, 800], [390, 844], [430, 932], [768, 1024], [800, 1280], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900]];
  const FLOW = new Set([390, 820, 1440]);
  const counts = { fit: 0, center: 0, sizes: 0, phone: 0 };
  for (const [width, height] of SIZES) {
    const phone = width < 768;
    const wide = width >= 1024;
    // PC 1440~1679: 자세히는 늘 열린 칸이 아니라 서랍.
    const drawerBand = width >= 1440 && width < 1680;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: phone });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");

    // ── 모든 폭: 겹침 · 잘림 · 글자 가운데 · 하단바 가림 0, 가로 넘침 0, 주 버튼 하나 ──
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.deepEqual(await fit(page, ".tr"), [], `${width}: 글자 맞춤(fitcheck)`);
    const center = [
      ...(await offCenter(page, ".fp .ui-chip, .fp-mode button, .fp-today, .fp-colbtn, .tr-tabs .ui-seg a")),
      ...(phone ? [] : await offCenter(page, ".fp-table .fp-cell")),
    ];
    assert.deepEqual(center, [], `${width}: 칩 · 칸 글자 가운데`);
    assert.deepEqual(await smallTaps(page), [], `${width}: 누르는 곳 44px`);
    if (phone) assert.deepEqual(await smallText(page), [], `${width}: 폰 글자 13px`);
    assert.equal((await visiblePrimary(page)).length, 1, `${width}: 보이는 코랄 주 버튼 1 ${await visiblePrimary(page)}`);
    counts.fit += 1;
    counts.center += 1;
    // 트랙 그림은 4크기만: 칩 56×36 · 카드 120×76 · 크게 320×200(폭이 좁으면 같은 비율로 줄임).
    // PC(1024+) 표 칸의 카드만 칸 폭에 맞춰 같은 비율로 48~72px(총괄 12-12 결정: 표가 가로로 밀리지 않게).
    const sizes = await page.evaluate(() => [...document.querySelectorAll(".tr [data-size]")].map((el) => { const r = el.getBoundingClientRect(); return { size: el.dataset.size, w: Math.round(r.width), h: Math.round(r.height), table: !!el.closest(".fp-table") && window.innerWidth >= 1024 }; }).filter((item) => item.w > 0));
    for (const item of sizes) {
      if (item.size === "card" && item.table) assert.ok(item.w >= 48 && item.w <= 72 && Math.abs(item.h / item.w - 76 / 120) < 0.03, `${width}: 표 칸 카드 ${item.w}×${item.h}`);
      else if (item.size === "card") assert.deepEqual([item.w, item.h], [120, 76], `${width}: 카드 크기`);
      else if (item.size === "chip") assert.deepEqual([item.w, item.h], [56, 36], `${width}: 칩 크기`);
      else if (item.size === "large") assert.ok(item.w <= 320 && Math.abs(item.h / item.w - 200 / 320) < 0.02, `${width}: 크게 ${item.w}×${item.h}`);
      else assert.fail(`${width}: 모르는 크기 ${item.size}`);
    }
    counts.sizes += sizes.length;
    // 수준 칩은 위 왼쪽(맨 처음).
    const level = await rect(page, ".fp-level");
    const top = await rect(page, ".fp-top");
    assert.ok(Math.abs(level.x - top.x) <= 1 && Math.abs(level.y - top.y) <= 1, `${width}: 수준 칩 위 왼쪽`);
    // 내 폰 미리보기: 넓은 PC 1680~ 칸 하나 · 1024~1679 접은 단추 하나 · 그보다 좁으면 DOM 0.
    if (width >= 1680) await page.locator(".tr-phone .pd-phone").waitFor();
    if (width >= 1024 && width < 1680) await page.locator(".tr-phone-fold").waitFor();
    const phoneUi = await page.evaluate(() => ({ phone: document.querySelectorAll(".pd-phone").length, fold: document.querySelectorAll(".tr-phone-fold").length }));
    assert.deepEqual(phoneUi, width >= 1680 ? { phone: 1, fold: 0 } : width >= 1024 ? { phone: 0, fold: 1 } : { phone: 0, fold: 0 }, `${width}: 폰 미리보기 ${JSON.stringify(phoneUi)}`);
    if (drawerBand) {
      // 1440~1679(2단 + 서랍): 늘 보이는 폰 칸 없음 · 본문은 틀 기본 폭(1,120) 그대로(넓히지 않음).
      assert.equal(await page.locator(".tr-phone, .tr-cols[data-phone=col]").count(), 0, `${width}: 폰 칸 없음`);
      const frame = await page.evaluate(() => ({ max: getComputedStyle(document.querySelector("main.tr-main")).maxWidth, body: document.querySelector(".tr").getBoundingClientRect().width }));
      assert.ok(frame.max !== "1456px" && frame.body <= 1121, `${width}: 본문 넓히지 않음 ${JSON.stringify(frame)}`);
    }
    counts.phone += 1;

    if (phone) {
      // 폰: 시간 칩 한 줄(가로 밀기) → 종류 카드 6(세로) → [오늘 30분] 하단바 바로 위.
      assert.equal(await shown(page, ".fp-tablewrap"), false, `${width}: 표 숨김`);
      assert.equal(await shown(page, ".fp-side"), false);
      assert.equal(await page.locator(".fp-cards .fp-card").count(), 6);
      const tops = await page.locator(".fp-times .ui-chip").evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().top)))]);
      assert.equal(tops.length, 1, `${width}: 시간 칩 한 줄`);
      const xs = await page.locator(".fp-card").evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().left)))]);
      assert.equal(xs.length, 1, `${width}: 카드 세로 한 줄`);
      const dock = await rect(page, ".fp-dock");
      const tabs = await rect(page, ".sh-tabs");
      assert.ok(Math.abs(dock.bottom - tabs.y) <= 1, `${width}: [오늘 N분] 하단바 바로 위 ${dock.bottom} / ${tabs.y}`);
      assert.match(await page.locator(".fp-dock .fp-today").innerText(), /오늘\s*30\s*분/);
      // 맨 아래까지 내려도 마지막 줄(유명 훈련)이 [오늘 N분] · 하단바에 가리지 않는다.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(100);
      const last = await rect(page, ".fp-famous");
      const dockNow = await rect(page, ".fp-dock");
      assert.ok(last.bottom <= dockNow.y + 1, `${width}: 하단바 가림 ${last.bottom} > ${dockNow.y}`);
      await page.evaluate(() => window.scrollTo(0, 0));
    } else {
      assert.equal(await shown(page, ".fp-cards"), false, `${width}: 카드 숨김`);
      assert.equal(await shown(page, ".fp-tablewrap"), true, `${width}: 표`);
      assert.equal(await page.locator(".fp-table tbody tr").count(), 6);
      // 첫 칸(종류)은 붙잡고 가로로 민다.
      assert.equal(await page.locator('.fp-table th[scope="row"]').first().evaluate((el) => getComputedStyle(el).position), "sticky");
      const scrollable = await page.locator(".fp-tablewrap").evaluate((el) => el.scrollWidth > el.clientWidth + 1);
      if (scrollable) {
        const before = await rect(page, '.fp-table th[scope="row"]');
        await page.locator(".fp-tablewrap").evaluate((el) => { el.scrollLeft = 240; });
        const after = await rect(page, '.fp-table th[scope="row"]');
        assert.ok(Math.abs(before.x - after.x) <= 1, `${width}: 첫 칸 붙잡기`);
        await page.locator(".fp-tablewrap").evaluate((el) => { el.scrollLeft = 0; });
      }
      // 밀기 힌트는 실제로 넘칠 때만(첫 화면: 넘치면 보임), 끝까지 밀면 사라짐.
      const swipe = await tableSwipe(page);
      assert.equal(swipe.flag, String(swipe.over), `${width}: 넘침 표시 ${JSON.stringify(swipe)}`);
      assert.equal(swipe.hint, swipe.over, `${width}: 넘칠 때만 밀기 힌트 ${JSON.stringify(swipe)}`);
      if (swipe.over) {
        await page.locator(".fp-tablewrap").evaluate((el) => { el.scrollLeft = el.scrollWidth; });
        await page.waitForTimeout(100);
        const pushed = await tableSwipe(page);
        assert.equal(pushed.hint, false, `${width}: 끝까지 밀면 힌트 없음 ${JSON.stringify(pushed)}`);
        await page.locator(".fp-tablewrap").evaluate((el) => { el.scrollLeft = 0; });
        await page.waitForTimeout(100);
      }
      if (!wide) {
        // 태블릿 세로: 보이는 시간 칸 4쯤 + 가로 밀기, 자세히는 아래 시트.
        assert.equal(await shown(page, ".fp-side"), false, `${width}: 오른쪽 자세히 없음`);
        const fully = await page.evaluate(() => { const wrap = document.querySelector(".fp-tablewrap").getBoundingClientRect(); return [...document.querySelectorAll(".fp-table thead th:not(.fp-corner)")].filter((th) => { const r = th.getBoundingClientRect(); return r.left >= wrap.left - 1 && r.right <= wrap.right + 1; }).length; });
        assert.ok(fully >= 3 && fully <= 5, `${width}: 보이는 시간 칸 ${fully}`);
        assert.equal(scrollable, true, `${width}: 가로 밀기`);
      } else {
        // 태블릿 가로 · PC: 7시간 칸이 다 보임(몰래 가로로 밀리지 않음 · 총괄 12-12), 칸 그림은 칸 폭에 맞춰 작게(72px 까지).
        assert.equal(swipe.over, false, `${width}: PC 표는 가로 밀기 없이 다 보임 ${JSON.stringify(swipe)}`);
        const art = await page.locator(".fp-table [data-size=card]").first().boundingBox();
        assert.ok(art && art.width >= 48 && art.width <= 72.5, `${width}: 표 칸 그림 폭 ${art?.width}`);
        if (width === 1024 || width === 1440) await page.screenshot({ path: resolve(outputDir, `train-fit-table-${width}.png`) });
        if (!drawerBand) {
          // 태블릿 가로(1024~1439): 표 60 : 자세히 40, 자세히 트랙은 크게.
          const side = await rect(page, ".fp-side");
          const body = await rect(page, ".fp-body");
          const share = side.w / body.w;
          assert.ok(share > 0.36 && share < 0.44, `${width}: 자세히 몫 ${share.toFixed(2)}`);
          assert.equal(await page.locator(".fp-side [data-size=large]").count(), 1);
          assert.deepEqual(await visiblePrimary(page), ["+ 오늘에 넣기"], `${width}: 주 버튼은 자세히의 [넣기]`);
          // 칸을 눌러도 서랍 · 시트 없이 옆 자세히만 바뀜.
          if (!FLOW.has(width)) {
            await page.locator(".fp-table tbody .fp-cell:not([data-off])").first().click();
            assert.equal(await page.locator(".fp-drawer").count(), 0, `${width}: 서랍 없음`);
            assert.equal(await page.locator("dialog.fp-sheet[open]").count(), 0, `${width}: 시트 없음`);
            assert.equal(await shown(page, ".fp-side"), true, `${width}: 옆 자세히 그대로`);
          }
        } else {
          // PC 1440~1679: 처음엔 서랍 없이 표가 본문을 다 써요. 주 버튼은 [오늘 N분] 하나.
          const dockText = /^오늘 \d+분$/;
          const drawer = page.locator(".fp-drawer");
          const drawerTitle = async () => (await page.locator(".fp-drawer-head h2").innerText()).trim();
          const focusIn = (sel) => page.evaluate((s) => Boolean(document.activeElement?.closest(s)), sel);
          const focusedLabel = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null);
          // 서랍 · 고른 칸 · 고르기 상자를 같은 순간에 한 번에 잰다(따로 재면 그 사이 화면이 바뀐 것과 가려낼 수 없음 · CI b4r · b8b).
          // 실패하면 그 순간의 화면 상태(서랍 수 · data-drawer · 비킨 폭 · 폭 조건 · history 칸)를 같이 적는다.
          const clear = async () => {
            const s = await page.evaluate(() => {
              const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
              const fp = document.querySelector(".fp");
              const pressed = [...document.querySelectorAll('.fp-table .fp-cell[aria-pressed="true"]')];
              return {
                vw: document.documentElement.clientWidth,
                box: r(document.querySelector(".fp-drawer")),
                cell: r(pressed[0]),
                fp: r(fp),
                wrap: r(document.querySelector(".fp-tablewrap")),
                table: r(document.querySelector(".fp-table")),
                drawers: document.querySelectorAll(".fp-drawer").length,
                pressed: pressed.length,
                pickers: document.querySelectorAll(".fp").length,
                attr: fp ? fp.getAttribute("data-drawer") : null,
                pad: fp ? getComputedStyle(fp).paddingRight : null,
                band: window.matchMedia("(min-width: 1440px) and (max-width: 1679px)").matches,
                layer: window.history.state?.__robomLayer?.depth ?? 0,
                focus: document.activeElement?.className ?? null,
              };
            });
            const { box, cell, vw } = s;
            // 서랍 밑이면 그 순간의 CSS 를 같이 적는다(CI b4s: data-drawer 는 켜졌는데 비킨 폭 0px — 규칙이 왜 안 먹는지 가려내기).
            // 어느 CSS 파일의 어느 규칙이 .fp 에 닿는지 · 그 @media 가 지금 맞는지 · 변수 값 · 안에 적힌 style · 0.6초 뒤 폭.
            const under = Boolean(box && cell) && cell.right > box.x && cell.x < box.right && cell.bottom > box.y && cell.y < box.bottom;
            const css = !under ? null : await page.evaluate(async () => {
              const fp = document.querySelector(".fp");
              const seen = [];
              const sheets = [];
              const walk = (rules, file, chain) => {
                for (const rule of rules) {
                  const cond = rule.media ? rule.media.mediaText : rule.conditionText ?? (rule.name != null && rule.cssRules ? `layer ${rule.name}` : null);
                  if (rule.cssRules && !rule.selectorText) { walk(rule.cssRules, file, cond ? [...chain, cond] : chain); continue; }
                  if (!rule.selectorText) continue;
                  let on = false;
                  try { on = fp.matches(rule.selectorText); } catch { on = false; }
                  // .fp 를 가리키는 규칙은 모두 · 그 밖에는 .fp 에 닿으면서 padding 을 정하는 규칙(덮어쓰는 것 찾기)
                  if (!/(^|[\s,>])\.fp(\[data-drawer\])?(\s*,|$)/.test(rule.selectorText) && !(on && /padding/.test(rule.style.cssText))) continue;
                  seen.push({ file, sel: rule.selectorText.slice(0, 80), on, media: chain, mediaOk: chain.map((text) => (/^\(|^screen|^all|^not|^only/.test(text) ? window.matchMedia(text).matches : null)), text: rule.style.cssText.slice(0, 120) });
                }
              };
              for (const sheet of document.styleSheets) {
                const file = (sheet.href ?? "inline").split("/").pop();
                try { sheets.push(`${file}${sheet.disabled ? "(꺼짐)" : ""}:${sheet.cssRules.length}`); walk(sheet.cssRules, file, sheet.media.mediaText ? [sheet.media.mediaText] : []); }
                catch (error) { sheets.push(`${file}:못 읽음 ${error.name}`); }
              }
              const read = () => { const style = getComputedStyle(fp); return { pad: style.paddingRight, w: fp.getBoundingClientRect().width, table: document.querySelector(".fp-table")?.getBoundingClientRect().width ?? null }; };
              const now = read();
              await new Promise((done) => setTimeout(done, 600));
              return { rules: seen, sheets, links: [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => `${link.getAttribute("href").split("/").pop()}${link.sheet ? "" : "(아직)"}`), inline: fp.getAttribute("style"), drawerW: getComputedStyle(fp).getPropertyValue("--fp-drawer-w"), box: getComputedStyle(fp).boxSizing, now, later: read(), attrLater: fp.getAttribute("data-drawer"), drawersLater: document.querySelectorAll(".fp-drawer").length };
            });
            // 그 순간 브라우저가 읽은 CSS 파일 · 화면 글 · 그림을 CI 가 올리는 곳(screenshots/family-final/)에 남긴다(실패한 일의 빌드 결과를 보려고).
            if (under) {
              const keep = fileURLToPath(new URL(`../screenshots/family-final/train-drawer-${browserName}/`, import.meta.url));
              await mkdir(keep, { recursive: true });
              const files = await page.evaluate(async () => Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].map(async (link, index) => {
                const name = `${String(index).padStart(2, "0")}-${link.getAttribute("href").split("/").pop().split("?")[0]}`;
                try { return { name, text: await (await fetch(link.href)).text() }; } catch (error) { return { name: `${name}.error.txt`, text: String(error) }; }
              })));
              for (const file of files) await writeFile(resolve(keep, file.name), file.text);
              await writeFile(resolve(keep, "page.html"), await page.content());
              await writeFile(resolve(keep, "state.json"), JSON.stringify({ ...s, css }, null, 2));
              await page.screenshot({ path: resolve(keep, "page.png") });
            }
            const note = JSON.stringify(css ? { ...s, css } : s);
            assert.ok(box && cell, `${width}: 서랍과 고른 칸이 있음 ${note}`);
            assert.ok(Math.abs(box.w - 304) <= 1 && Math.abs(box.right - vw) <= 1, `${width}: 서랍 304 · 오른쪽 끝 ${note}`);
            const hit = cell.right > box.x && cell.x < box.right && cell.bottom > box.y && cell.y < box.bottom;
            assert.equal(hit, false, `${width}: 고른 칸이 서랍 밑 ${note}`);
            assert.ok(cell.x >= 0 && cell.right <= box.x, `${width}: 고른 칸은 서랍 왼쪽에 다 보임 ${note}`);
          };
          assert.equal(await drawer.count(), 0, `${width}: 처음엔 서랍 없음`);
          assert.equal(await shown(page, ".fp-side"), false, `${width}: 늘 열린 자세히 없음`);
          const body = await rect(page, ".fp-body");
          const wrap = await rect(page, ".fp-tablewrap");
          assert.ok(Math.abs(wrap.w - body.w) <= 2, `${width}: 표가 본문을 다 씀 ${wrap.w} / ${body.w}`);
          const first = await visiblePrimary(page);
          assert.equal(first.length, 1, `${width}: 주 버튼 1 ${first}`);
          assert.match(first[0], dockText, `${width}: 서랍 없을 때 주 버튼은 [오늘 N분]`);
          // 맨 오른쪽 열(서랍이 덮기 쉬운 자리)의 칸 → 서랍(304, 오른쪽 끝) · 고른 칸은 서랍 밖.
          await page.locator(".fp-table tbody td:last-child .fp-cell:not([data-off])").first().click();
          await drawer.waitFor();
          await clear();
          assert.equal(await page.locator(".fp-drawer [data-size=large]").count(), 1, `${width}: 서랍 트랙 크게`);
          const named = await page.evaluate(() => { const el = document.querySelector(".fp-drawer"); return { role: el.getAttribute("role"), name: document.getElementById(el.getAttribute("aria-labelledby") ?? "")?.textContent.trim() ?? "" }; });
          assert.equal(named.role, "dialog", `${width}: 서랍 역할`);
          assert.equal(named.name, await drawerTitle(), `${width}: 서랍 이름 = 제목`);
          assert.ok(named.name.length > 0, `${width}: 서랍 이름`);
          assert.equal(await focusIn(".fp-drawer"), true, `${width}: 열면 초점이 서랍 안`);
          // 코랄은 서랍의 [넣기] 하나(뒤 [오늘 N분]은 숨김).
          assert.deepEqual(await visiblePrimary(page), ["+ 오늘에 넣기"], `${width}: 서랍 열림 주 버튼 1`);
          assert.deepEqual((await sheetPrimary(page, ".fp-drawer")).inSheet, ["+ 오늘에 넣기"], `${width}: 주 버튼은 서랍 안`);
          assert.equal(await shown(page, ".fp-dock .fp-today"), false, `${width}: 뒤 [오늘 N분] 숨김`);
          assert.deepEqual(await fit(page, ".fp-drawer"), [], `${width}: 서랍 글자 맞춤`);
          assert.equal(await noOverflow(page), true, `${width}: 서랍 열림 가로 스크롤`);
          // 다른 칸 → 서랍 그대로, 내용만 바뀜.
          const before = await drawerTitle();
          const other = page.locator(".fp-table tbody td:nth-child(2) .fp-cell:not([data-off])").first();
          const otherLabel = await other.getAttribute("aria-label");
          await other.click();
          assert.equal(await drawer.count(), 1, `${width}: 다른 칸에도 서랍 그대로`);
          assert.notEqual(await drawerTitle(), before, `${width}: 다른 칸 → 제목 바뀜`);
          await clear();
          // ✕ → 닫힘 · 초점은 연 칸 · 뒤 주 버튼 다시 보임.
          await drawer.locator('button[aria-label="닫기"]').click();
          await drawer.waitFor({ state: "detached" });
          assert.equal(await focusedLabel(), otherLabel, `${width}: 닫으면 초점은 연 칸`);
          const back = await visiblePrimary(page);
          assert.equal(back.length, 1, `${width}: 닫은 뒤 주 버튼 1 ${back}`);
          assert.match(back[0], dockText, `${width}: 닫은 뒤 [오늘 N분] 다시 보임`);
          // 다시 열고 Esc → 닫힘 · 초점은 연 칸.
          await other.click();
          await drawer.waitFor();
          assert.equal(await focusIn(".fp-drawer"), true, `${width}: 다시 열면 초점이 서랍 안`);
          await page.keyboard.press("Escape");
          await drawer.waitFor({ state: "detached" });
          assert.equal(await focusedLabel(), otherLabel, `${width}: Esc 로 닫으면 초점은 연 칸`);
          assert.match((await visiblePrimary(page)).join("|"), /^오늘 \d+분$/, `${width}: Esc 뒤 주 버튼 1`);
          assert.equal(await noOverflow(page), true, `${width}: 서랍 닫힘 가로 스크롤`);
        }
      }
    }

    if (FLOW.has(width)) {
      const sheet = page.locator("dialog.fp-sheet[open]");
      const drawer = page.locator(".fp-drawer");
      const detailTitle = async () => (await (drawerBand ? page.locator(".fp-drawer-head h2") : wide ? page.locator(".fp-side .fp-dtitle") : sheet.locator(".ui-modal-head h2")).innerText()).replace(/^★/, "").trim();
      /** 자세히가 있는 곳: 옆 칸 · 서랍(1440~1679) · 시트. */
      const detailBox = drawerBand ? drawer : wide ? page.locator(".fp-side") : sheet;
      // ── 범위 밖 칸 → 가장 가까운 시간(LSD 20분 → 60분) ──
      if (phone) {
        await page.locator('.fp-times .ui-chip:text-is("20분")').click();
        const off = page.locator(".fp-card[data-off]").filter({ hasText: "LSD" });
        assert.match(await off.innerText(), /60분부터/);
        await off.click();
        assert.equal(await page.locator('.fp-times .ui-chip[aria-pressed="true"]').innerText(), "60분", `${width}: 가까운 시간으로`);
      } else {
        const row = page.locator(".fp-table tbody tr").filter({ has: page.locator('th:has-text("LSD")') });
        await row.locator(".fp-cell[data-off]").first().click();
        assert.match(await page.locator('.fp-colbtn[aria-pressed="true"]').innerText(), /60/, `${width}: 가까운 시간 칸으로`);
      }
      if (!wide) await sheet.waitFor();
      if (drawerBand) await drawer.waitFor();
      assert.equal(await detailTitle(), "LSD 60분", `${width}: 가까운 시간 자세히`);
      if (!wide) {
        assert.equal(await sheet.locator("[data-size=large]").count(), 1, `${width}: 시트 트랙 크게`);
        if (width === 390) await axe(page, `자세히 시트 ${width}`);
        await page.screenshot({ path: resolve(outputDir, `train-fit-detail-${width}.png`) });
      }
      // ── [+ 오늘에 넣기] → 블록 줄에 진짜 저장(준비 · 마무리 제안은 흐리게) → 새로 고쳐도 남음 ──
      const addIn = detailBox.locator(".fp-add");
      await addIn.click();
      await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("LSD 60분"), DAYS_KEY);
      assert.match(await addIn.innerText(), /넣었어요/, `${width}: 넣음 표시`);
      if (!wide) { await page.keyboard.press("Escape"); await sheet.waitFor({ state: "detached" }).catch(() => {}); }
      if (drawerBand) { await page.keyboard.press("Escape"); await drawer.waitFor({ state: "detached" }); }
      const titles = await savedTitles(page);
      assert.ok(titles.includes("LSD 60분"), `${width}: 저장 ${titles}`);
      assert.ok(titles.some((title) => title.startsWith("~")), `${width}: 준비 · 마무리 제안 ${titles}`);
      const line = await page.locator(".fp-todayline li").count();
      assert.equal(line, titles.length, `${width}: 오늘 줄`);
      assert.ok(await page.locator(".fp-todayline li[data-suggested]").count() >= 1, `${width}: 제안은 흐리게`);
      await page.reload({ waitUntil: "domcontentloaded" });
      await open(page, "/train/run/");
      assert.equal(await page.locator(".fp-todayline li").count(), line, `${width}: 새로 고친 뒤 남음`);
      assert.deepEqual(await savedTitles(page), titles, `${width}: 저장 그대로`);
      // ── [오늘 N분]: 추천 1 + 다른 것 2 → 넣기 ──
      await page.locator(".fp-today").click();
      await sheet.waitFor();
      assert.equal(await sheet.locator(".ui-modal-head h2").innerText(), "오늘 쓸 시간");
      assert.equal(await sheet.locator(".fp-qopt").count(), 3, `${width}: 추천 1 + 다른 것 2`);
      assert.match(await sheet.locator(".fp-qopt").first().innerText(), /추천/);
      await sheet.locator('button[aria-label="5분 늘리기"]').click();
      assert.match(await sheet.locator(".fp-stepper b").innerText(), /35/);
      await sheet.locator(".fp-add").click();
      await sheet.waitFor({ state: "detached" });
      assert.ok((await savedTitles(page)).length > titles.length, `${width}: 오늘 N분 넣기`);
      // ── 달리기 | 걷기: 걷기 빠르기 3단계 ──
      await page.locator('.fp-mode button:text-is("걷기")').click();
      assert.equal(await page.locator('[aria-label="걷기 빠르기"] button').count(), 3, `${width}: 걷기 빠르기 3`);
      assert.equal(await page.locator(phone ? ".fp-card" : ".fp-table tbody tr").count(), 6, `${width}: 걷기 6종류`);
      if (width === 1440) await page.screenshot({ path: resolve(outputDir, `train-fit-walk-${width}.png`), fullPage: true });
      await page.locator('.fp-mode button:text-is("달리기")').click();
      // ── km/h 로 보기 ──
      if (wide) {
        // 1440~1679 는 칸을 눌러 서랍을 열고 본다(서랍은 열어 둔 채 유명 훈련으로).
        if (drawerBand) { await page.locator(".fp-table tbody .fp-cell:not([data-off])").first().click(); await drawer.waitFor(); }
        assert.match(await detailBox.locator(".fp-pv").innerText(), /\/km/);
        await page.locator(".fp-kmh").click();
        assert.equal(await page.locator(".fp-kmh").getAttribute("aria-pressed"), "true");
        assert.match(await detailBox.locator(".fp-pv").innerText(), /km\/h/, `${width}: km/h`);
        await page.locator(".fp-kmh").click();
      }
      // ── 유명 훈련(접힘) → 고르면 자세히 ──
      await page.locator(".fp-famous summary").click();
      // 목록은 details toggle(비동기) → React 상태 뒤에 그려진다. count() 는 기다리지 않으니 첫 카드가 뜰 때까지 기다린 뒤 센다.
      await page.locator(".fp-fam").first().waitFor({ timeout: 5000 }).catch(() => {});
      assert.ok(await page.locator(".fp-fam").count() > 0, `${width}: 유명 훈련 목록`);
      assert.equal(await page.locator('.fp-famous [aria-label="유명 훈련 종류"] button[aria-pressed="true"]').innerText(), "전체", `${width}: 유명 훈련 처음은 전체`);
      const famous = (await page.locator(".fp-fam b").first().innerText()).trim();
      await page.locator(".fp-fam").first().click();
      if (!wide) await sheet.waitFor();
      assert.equal(await detailTitle(), famous, `${width}: 유명 훈련 자세히`);
      if (!wide) await page.keyboard.press("Escape");
      await page.locator(".fp-famous summary").click();
      // 1440~1679: 서랍이 열린 채로 접근성을 재요.
      if (drawerBand) assert.equal(await drawer.count(), 1, `${width}: 유명 훈련도 서랍`);
      await axe(page, `훈련 고르기 ${width}${drawerBand ? " 서랍 열림" : ""}`);
      await page.screenshot({ path: resolve(outputDir, `train-fit-${width}.png`), fullPage: true });
      if (drawerBand) { await page.keyboard.press("Escape"); await drawer.waitFor({ state: "detached" }); }
      // ── 수준 칩 → 그림 답 5개 → "1~5분" = 첫걸음 2(기기에 수준만 저장) → 쉬운 화면 ──
      await page.locator(".fp-level").click();
      await sheet.waitFor();
      assert.equal(await sheet.locator(".fp-answer").count(), 5, `${width}: 그림 답 5`);
      assert.equal(await sheet.locator(".fp-answer [data-size=chip]").count(), 5, `${width}: 답마다 칩 그림`);
      if (width === 390) await axe(page, `수준 시트 ${width}`);
      await sheet.locator('.fp-answer:has-text("1~5분")').click();
      await sheet.waitFor({ state: "detached" });
      assert.deepEqual(await readStore(page, ME_KEY), { fitLevel: 1 }, `${width}: 수준만 저장`);
      await page.locator(".fp-one").waitFor();
      assert.match(await page.locator(".fp-level").innerText(), /내 수준\s*첫걸음 2/);
      assert.equal(await page.locator(".fp-one .fp-breath").isVisible(), true, `${width}: 숨 기준`);
      assert.equal(await page.locator(".fp-one .fp-pv").count(), 0, `${width}: 숫자는 눌러야`);
      await page.locator('.fp-one button:text-is("숫자 보기")').click();
      assert.equal(await page.locator(".fp-one .fp-pv").isVisible(), true);
      assert.ok(await page.locator(".fp-prog").count() >= 1, `${width}: 내 프로그램`);
      assert.deepEqual(await fit(page, ".tr"), [], `${width}: 쉬운 화면 글자 맞춤`);
      assert.equal((await visiblePrimary(page)).length, 1, `${width}: 쉬운 화면 주 버튼 1`);
      if (width === 390) await axe(page, `쉬운 화면 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-fit-easy-${width}.png`), fullPage: true });
      // [전체 보기] → 표, 첫걸음은 그 단계 종류만 + 걷뛰 비율 칩.
      await page.locator('.fp-progs button:text-is("전체 보기")').click();
      assert.equal(await page.locator('[aria-label="걷뛰 비율"]').isVisible(), true, `${width}: 걷뛰 비율 칩`);
      const rows = await page.locator(phone ? ".fp-card" : ".fp-table tbody tr").count();
      assert.ok(rows >= 1 && rows < 6, `${width}: 첫걸음 단계 종류만 ${rows}`);
      assert.deepEqual(await fit(page, ".tr"), [], `${width}: 첫걸음 표 글자 맞춤`);
    }
    assert.equal(await noOverflow(page), true, `${width}: 끝 가로 스크롤`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 넓은 PC(1680 · 1920 · 3단): 왼쪽 메뉴 + 본문(표가 다 씀) + 오른쪽 곁칸 하나(304 · 위 자세히 · 아래 내 폰) ──
  // 곁칸은 늘 보이고, 칸을 누르면 곁칸 자세히만 바뀌어요(서랍 · 시트 없음). 7칸이 다 들어가니 가로 막대 · 밀기 힌트가 없다.
  for (const [width, height] of [[1680, 1000], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    // 곁칸 하나: 자세히(훈련 고르기가 그려 넣음)와 폰 미리보기가 함께, 접은 단추 · 여는 칸은 없음.
    await page.locator(".tr-side .pd-phone").waitFor();
    await page.locator(".tr-side .fp-col").waitFor();
    assert.equal(await shown(page, ".tr-side"), true, `${width}: 곁칸 보임`);
    // 곁칸과 본문을 같은 순간에 한 번에 잰다(따로 재면 그 사이 화면이 바뀐 것과 가려낼 수 없음 · CI b4r). 실패하면 그 순간의 배치를 같이 적는다.
    const cols = await page.evaluate(() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
      const box = document.querySelector(".tr-cols");
      const main = document.querySelector("main.tr-main");
      const style = box ? getComputedStyle(box) : null;
      return {
        vw: document.documentElement.clientWidth,
        bar: window.innerWidth - document.documentElement.clientWidth,
        side: r(document.querySelector(".tr-side")),
        maincol: r(document.querySelector(".tr-maincol")),
        cols: r(box),
        page: r(main),
        attr: box ? box.getAttribute("data-phone") : null,
        display: style ? style.display : null,
        tracks: style ? style.gridTemplateColumns : null,
        kids: box ? [...box.children].map((el) => el.className) : [],
        max: main ? getComputedStyle(main).maxWidth : null,
        wide: window.matchMedia("(min-width: 1680px)").matches,
      };
    });
    const colsNote = JSON.stringify(cols);
    const sideCol = cols.side;
    const mainCol = cols.maincol;
    assert.ok(sideCol && mainCol, `${width}: 곁칸과 본문이 있음 ${colsNote}`);
    assert.ok(Math.abs(sideCol.w - 304) <= 1, `${width}: 곁칸 304 ${colsNote}`);
    assert.ok(sideCol.x >= mainCol.right, `${width}: 곁칸은 본문 오른쪽 ${colsNote}`);
    // 기획서 ⑱-15: 본문은 1680에서 1,056(화면 폭에 맞춤 · 세로 막대가 자리를 먹으면 그만큼 빼요), 1920에서 1,080(더 넓어지지 않음). 본문과 곁칸 사이 24.
    const want = width === 1680 ? 1056 - cols.bar : 1080;
    assert.ok(Math.abs(mainCol.w - want) <= 1, `${width}: 본문 폭 ${mainCol.w}(기획 ${want}) ${colsNote}`);
    assert.ok(Math.abs(sideCol.x - mainCol.right - 24) <= 1, `${width}: 본문과 곁칸 사이 ${sideCol.x - mainCol.right}(기획 24) ${colsNote}`);
    assert.deepEqual(await page.evaluate(() => ({ side: document.querySelectorAll(".tr-side").length, col: document.querySelectorAll(".tr-side .fp-col").length, phone: document.querySelectorAll(".tr-side .pd-phone").length, track: document.querySelectorAll(".tr-side .fp-col [data-size=large]").length })), { side: 1, col: 1, phone: 1, track: 1 }, `${width}: 곁칸 = 자세히(트랙 크게) + 폰`);
    assert.equal(await page.locator(".tr-phone-fold, .tr-phone-panel").count(), 0, `${width}: 접은 단추 없음`);
    assert.equal(await shown(page, ".fp-side"), false, `${width}: 본문 안 자세히 없음`);
    assert.equal(await page.locator(".fp-drawer").count(), 0, `${width}: 처음 서랍 없음`);
    // 순서: 자세히(위) → 폰(아래).
    await page.locator(".tr-side").evaluate((el) => { el.scrollTop = 0; });
    const colBox = await rect(page, ".tr-side .fp-col");
    const phoneBox = await rect(page, ".tr-side .tr-phone");
    assert.ok(colBox.bottom <= phoneBox.y + 1 && Math.abs(colBox.y - sideCol.y) <= 1, `${width}: 자세히 위 · 폰 아래 ${JSON.stringify(colBox)} / ${JSON.stringify(phoneBox)}`);
    assert.ok(colBox.x >= sideCol.x - 1 && colBox.right <= sideCol.right + 1 && phoneBox.x >= sideCol.x - 1 && phoneBox.right <= sideCol.right + 1, `${width}: 자세히 · 폰은 곁칸 안 ${JSON.stringify(sideCol)}`);
    counts.phone += 1;
    // 표는 본문을 다 쓰고(한 칸), 7칸이 다 들어가요: 넘침 표시 = 실제 · 넘칠 때만 밀기 힌트 · 가로 막대 없음.
    const body = await rect(page, ".fp-body");
    const wrap = await rect(page, ".fp-tablewrap");
    assert.ok(Math.abs(wrap.w - body.w) <= 2, `${width}: 표가 본문을 다 씀 ${wrap.w} / ${body.w}`);
    const now = await tableSwipe(page);
    assert.equal(now.overflowX, "auto", `${width}: 표 상자 overflow-x auto`);
    assert.equal(now.flag, String(now.over), `${width}: 넘침 표시 ${JSON.stringify(now)}`);
    assert.equal(now.hint, now.over, `${width}: 넘칠 때만 밀기 힌트 ${JSON.stringify(now)}`);
    assert.equal(now.over, false, `${width}: 7칸이 다 들어감 ${JSON.stringify(now)}`);
    assert.equal(now.hint, false, `${width}: 다 들어가면 밀기 힌트 없음`);
    assert.ok(now.bar <= 0, `${width}: 다 들어가면 가로 막대 없음 ${now.bar}`);
    // 보이는 코랄 주 버튼은 곁칸 자세히의 [+ 넣기] 하나([오늘 N분]은 보조).
    assert.deepEqual(await visiblePrimary(page), ["+ 오늘에 넣기"], `${width}: 주 버튼은 자세히의 [넣기]`);
    assert.deepEqual((await sheetPrimary(page, ".tr-side")).inSheet, ["+ 오늘에 넣기"], `${width}: 주 버튼은 곁칸 안`);
    // 글자 맞춤 · 가운데 · 44px(곁칸 포함).
    assert.deepEqual(await fit(page, ".tr"), [], `${width}: 글자 맞춤(fitcheck)`);
    assert.deepEqual(await fit(page, ".tr-side"), [], `${width}: 곁칸 글자 맞춤`);
    assert.deepEqual([...(await offCenter(page, ".fp .ui-chip, .fp-mode button, .fp-today, .fp-colbtn, .tr-tabs .ui-seg a")), ...(await offCenter(page, ".fp-table .fp-cell"))], [], `${width}: 칩 · 칸 글자 가운데`);
    assert.deepEqual(await smallTaps(page), [], `${width}: 누르는 곳 44px`);
    counts.fit += 1;
    counts.center += 1;
    // 다른 칸을 누르면 곁칸 자세히만 바뀜(서랍 · 시트 없음).
    const colTitle = async () => (await page.locator(".tr-side .fp-col-head h2").innerText()).trim();
    await page.locator(".fp-table tbody td:last-child .fp-cell:not([data-off])").first().click();
    const before = await colTitle();
    await page.locator(".fp-table tbody td:nth-child(2) .fp-cell:not([data-off])").first().click();
    await page.waitForFunction((title) => document.querySelector(".tr-side .fp-col-head h2")?.textContent.trim() !== title, before, { timeout: 3000 }).catch(() => {});
    assert.notEqual(await colTitle(), before, `${width}: 다른 칸 → 곁칸 자세히 바뀜`);
    assert.equal(await page.locator(".fp-drawer").count(), 0, `${width}: 서랍 없음`);
    assert.equal(await page.locator("dialog.fp-sheet[open]").count(), 0, `${width}: 시트 없음`);
    assert.equal(await page.locator(".tr-side .fp-col").count(), 1, `${width}: 누른 뒤에도 곁칸 자세히`);
    assert.equal((await visiblePrimary(page)).length, 1, `${width}: 누른 뒤 주 버튼 1`);
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    if (width === 1680) await page.screenshot({ path: resolve(outputDir, "train-fit-1680.png") });
    // 근력(/train/strength/ 키트) · 헬스(/train/gym/) 탭(네 탭 · §64-7): 곁칸은 폰만(빈 자세히 상자 · 빈 제목 없음). 식단 탭: 곁칸 없음.
    for (const name of ["근력", "헬스"]) {
      await tab(page, name);
      assert.equal(await page.locator('.tr-tabs a[aria-current="page"]').innerText(), name, `${width}: ${name} 탭`);
      await page.locator(".tr-side .pd-phone").waitFor();
      assert.equal(await page.locator(".tr-side .fp-col").count(), 0, `${width}: ${name} 곁칸에 자세히 없음`);
      assert.equal(await shown(page, ".tr-side-slot"), false, `${width}: ${name} 곁칸 빈 상자 없음`);
      assert.equal(await page.locator(".tr-side h2").count(), 1, `${width}: ${name} 곁칸 제목은 폰 하나`);
      await page.locator(".tr-side").evaluate((el) => { el.scrollTop = 0; });
      const gymSide = await rect(page, ".tr-side");
      assert.ok(Math.abs(gymSide.w - 304) <= 1 && Math.abs((await rect(page, ".tr-side .tr-phone")).y - gymSide.y) <= 1, `${width}: ${name} 곁칸 = 폰이 맨 위 ${JSON.stringify(gymSide)}`);
    }
    await tab(page, "식단");
    assert.equal(await page.locator(".tr-side").count(), 0, `${width}: 식단 곁칸 없음`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 찾기(⌘K)의 주소 /train/run/#id → 그 훈련법 창(옛 /train/#id 는 쪽 안 한 줄이 /train/run/#id 로 넘긴다), [+ 오늘에 넣기] 진짜 저장 ──
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    if (width === 1440) {
      // 옛 주소: /train/ → /train/run/ · /train/#gym → /train/gym/ · /train/#strength → /train/strength/ · /train/#yasso-800 → /train/run/#yasso-800(정적 배포라 쪽 안 한 줄이 넘긴다).
      await page.goto(`${baseUrl}/train/`, { waitUntil: "commit" });
      await page.waitForURL("**/train/run/", { waitUntil: "load" });
      await page.goto(`${baseUrl}/train/#gym`, { waitUntil: "commit" });
      await page.waitForURL("**/train/gym/", { waitUntil: "load" });
      await page.goto(`${baseUrl}/train/#strength`, { waitUntil: "commit" });
      await page.waitForURL("**/train/strength/", { waitUntil: "load" });
      await page.goto(`${baseUrl}/train/#yasso-800`, { waitUntil: "commit" });
      await page.waitForURL("**/train/run/#yasso-800", { waitUntil: "load" });
    }
    await open(page, "/train/run/#yasso-800");
    const sheet = page.locator("dialog.tr-sheet[open]");
    await sheet.waitFor();
    assert.equal(await sheet.locator("h2").innerText(), "야소 800", `${width}: #id 로 열기`);
    for (const label of ["예시 세션", "이렇게 해요", "왜 좋아요", "조심할 점", "이런 분께", "비슷한 훈련"]) assert.equal(await sheet.locator("h3", { hasText: label }).count(), 1, `${width}: ${label}`);
    assert.equal(await sheet.locator("[data-size=large]").count(), 1, `${width}: 트랙 그림 크게`);
    assert.equal(await sheet.locator(".tr-chart, .tr-mini, .tr-big").count(), 0, `${width}: 막대 그림 없음`);
    assert.match(await sheet.innerText(), /10K \d+:\d+ 기준/);
    // 코랄은 창에만: 쪽 전체에 보이는 주 버튼 = 창의 [+ 오늘에 넣기] 하나(뒤 고르기의 자세히 [넣기] · 하단 [오늘 N분]은 숨김).
    assert.deepEqual(await visiblePrimary(page), ["+ 오늘에 넣기"], `${width}: 창의 주 버튼`);
    const layer = await sheetPrimary(page, "dialog.tr-sheet[open]");
    assert.equal(layer.modal, true, `${width}: 창은 모달(뒤 화면 막힘)`);
    assert.deepEqual(layer.inSheet, ["+ 오늘에 넣기"], `${width}: 주 버튼은 창 안에`);
    assert.equal(await sheet.getByText("내 훈련에 담기").count(), 0, `${width}: 안 되는 버튼 없음`);
    await sheet.locator(".ui-btn--primary").click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("야소 800"), DAYS_KEY);
    assert.match(await sheet.locator(".ui-btn--primary").innerText(), /오늘에 넣음/);
    const acts = await sheet.locator(".tr-detail-acts").boundingBox();
    const box = await sheet.boundingBox();
    assert.ok(acts && box && Math.abs(acts.y + acts.height - (box.y + box.height)) <= 2, `${width}: 버튼 줄이 맨 아래`);
    await axe(page, `훈련법 창 ${width}`);
    await sheet.locator(".tr-sim button").first().click();
    assert.notEqual(await sheet.locator("h2").innerText(), "야소 800", `${width}: 비슷한 훈련으로`);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: Esc 로 닫기`);
    // 창을 닫으면 고르기의 제 주 버튼이 다시 보여요(옆 자세히가 늘 보이는 폭은 [+ 오늘에 넣기] · 1440~1679(서랍 닫힘)와 폰은 [오늘 N분]).
    const back = await visiblePrimary(page);
    assert.equal(back.length, 1, `${width}: 닫은 뒤 주 버튼 하나 ${back}`);
    const sideOpen = width >= 1024 && !(width >= 1440 && width < 1680);
    assert.match(back[0], sideOpen ? /^\+ 오늘에 넣기$/ : /^오늘 \d+분$/, `${width}: 닫은 뒤 고르기 주 버튼 다시 보임`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await open(page, "/train/run/");
    assert.ok((await savedTitles(page)).includes("야소 800"), `${width}: 새로 고친 뒤 남음`);
    // 22-P1(§65-1) 대회 속도 훈련 #race-pace-run: 옛 길(paid)은 자물쇠 · 본 훈련 페이스 숫자 없음, 열림은 잠금 없이 [+ 오늘에 넣기].
    await page.goto("about:blank");
    await open(page, "/train/run/#race-pace-run");
    await sheet.waitFor();
    assert.equal(await sheet.locator("h2").innerText(), "레이스 페이스런", `${width}: 대회 속도 훈련 창`);
    if (premiumVisible) {
      assert.match(await sheet.locator(".ui-btn--primary").innerText(), /내 대회 페이스로 열기/);
      assert.match(await sheet.locator(".tr-steps").innerText(), /프리미엄/);
      assert.doesNotMatch(await sheet.innerText(), /5:00\/km/, `${width}: 잠긴 페이스 숫자 없음`);
    } else {
      assert.equal(await sheet.locator("[data-locked], .tr-lock, .tr-locked-t").count(), 0, `${width}: 대회 속도 훈련 잠금 없음`);
      assert.match(await sheet.locator(".ui-btn--primary").innerText(), /오늘에 넣기/, `${width}: 대회 속도 훈련 넣기 버튼`);
      assert.doesNotMatch(await sheet.innerText(), /프리미엄/, `${width}: 자세히 보기에 프리미엄 없음`);
    }
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog.tr-sheet[open]").count(), 0, `${width}: 대회 속도 훈련 창 닫기`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 헬스(#gym) · 식단(1차 고침: 안 되는 버튼 숨김 · 없는 설정 글 없음). "근력" 탭은 ㉑ 키트(#strength, e2e-page-kit-strength) — 64-7. ──
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    await tab(page, "헬스");
    assert.equal(await page.locator('.tr-tabs a[aria-current="page"]').innerText(), "헬스", `${width}: 헬스 탭(/train/gym/)`);
    await page.waitForSelector(".tr-stage .tr-full");
    assert.equal(await noOverflow(page), true, `${width}: 헬스 가로 스크롤`);
    const gymText = await page.locator(".tr-gym").innerText();
    for (const gone of ["오늘 플랜의 헬스", "헬스 루틴", "러너 헬스", "이 루틴 시작", "이 프로그램 시작", "누르면", "설정에서"]) assert.ok(!gymText.includes(gone), `${width}: 헬스에 ${gone} 없음`);
    if (width === 1440) {
      await page.waitForFunction(() => { const img = document.querySelector(".tr-stage .tr-full"); return img.complete && img.naturalWidth > 0; });
      assert.ok(await page.locator(".tr-dot").count() >= 5, "몸 지도 점");
      await page.locator('.tr-dot[aria-label="종아리 보기"]').click();
      await page.waitForSelector(".tr-zimg img");
      assert.equal(await page.locator("#tr-part-title").innerText(), "종아리");
      await page.locator(".tr-inset").click();
      await page.waitForSelector(".tr-stage .tr-full");
      // 동작 자세히는 처음엔 닫힘(정적 HTML 설명 글 0) — 동작을 눌러 열면 같은 틀 7줄.
      assert.equal(await page.locator(".tr-mdet").count(), 0, "동작 자세히: 누르기 전 닫힘");
      await page.locator(".tr-movelist button").first().click();
      await page.locator(".tr-mdet").waitFor();
      assert.equal(await page.locator(".tr-movelist button[aria-pressed=\"true\"]").count(), 1, "누른 동작 하나 켜짐");
      assert.equal(await page.locator(".tr-mtb tr").count(), 7, "동작 자세히: 같은 틀 7줄");
      await page.locator('.tr-pgs button:has-text("러너 종아리 강화")').click();
      assert.equal(await page.locator(".tr-wk button").count(), 4, "4주 프로그램");
      assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 따라 하기"], "헬스: 코랄 1개");
    }
    // 루틴 [+ 오늘에 넣기]는 진짜 저장.
    await page.locator('.tr-routine button:has-text("+ 오늘에 넣기")').click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("근력"), DAYS_KEY);
    await axe(page, `헬스 ${width}`);
    await page.screenshot({ path: resolve(outputDir, `train-gym-${width}.png`), fullPage: true });
    await tab(page, "식단");
    assert.equal(await noOverflow(page), true, `${width}: 식단 가로 스크롤`);
    const dietText = await page.locator(".tr").innerText();
    for (const gone of ["설정에서 바꿔요", "내 정보에서 바꿔요", "누르면"]) assert.ok(!dietText.includes(gone), `${width}: 식단에 ${gone} 없음`);
    assert.equal(await page.locator(".tr-mac i, .tr-mac s").count(), 0, `${width}: 막대 없음`);
    if (width === 1440) {
      assert.equal(await page.locator(".tr-dweek li").count(), 7, "일~토 7칸");
      const before = await page.locator(".tr-tl").innerText();
      await page.locator('[aria-label="달리기 시각"] button:has-text("오전 7:00")').click();
      assert.notEqual(await page.locator(".tr-tl").innerText(), before, "시각을 바꾸면 시간표가 바뀐다");
      assert.ok(await page.locator(".tr-shop li").count() >= 8, "장보기 목록");
    }
    await axe(page, `식단 ${width}`);
    await page.screenshot({ path: resolve(outputDir, `train-diet-${width}.png`), fullPage: true });
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  // ── 내 폰 미리보기(⑱-4) · 넓은 PC 1680(곁칸: 위 자세히 · 아래 폰): [+ 넣기] → ① → ② · 합친 분 · × → 카드가 [+ 넣기]로 · 새로 고침 · /plan/ 같은 날 ──
  {
    const context = await browser.newContext({ viewport: { width: 1680, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    const phone = page.locator(".tr-phone .pd-phone");
    await phone.waitFor();
    assert.equal(await phone.locator("h2").innerText(), "내 폰 미리보기");
    assert.equal((await phone.locator(".pd-sync").innerText()).trim(), "", "넣기 전 위 표시 없음");
    for (const fake of ["폰과 맞춰짐", "폰에 알림", "전송"]) assert.equal(await page.getByText(fake).count(), 0, `${fake} 없음`);
    // 날아가는 카드(.pd-fly)를 센다.
    await page.evaluate(() => { window.__fly = 0; new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("pd-fly")) window.__fly += 1; }))).observe(document.body, { childList: true }); });
    const add = page.locator(".tr-side .fp-add");
    const flow = phone.locator(".pd-phone-flow");
    await add.click();
    await flow.waitFor();
    assert.match(await flow.innerText(), /^①/, "넣으면 ①");
    assert.equal(await page.evaluate(() => window.__fly), 1, "카드가 폰 그림으로 날아감");
    assert.match(await phone.locator(".pd-sync").innerText(), /이 기기에 저장됨/);
    // 다른 칸을 골라 하나 더 → ②
    await page.locator(".fp-table tbody tr").nth(1).locator(".fp-cell:not([data-off])").first().click();
    await add.click();
    await page.waitForFunction(() => document.querySelector(".tr-phone .pd-phone-flow")?.textContent.includes("②"));
    const mains = await page.evaluate((key) => (JSON.parse(localStorage.getItem(key))?.lines ?? []).flatMap((line) => line.blocks.filter((block) => !block.suggested)), DAYS_KEY);
    assert.equal(mains.length, 2);
    assert.equal(Number((await phone.locator(".pd-phone-sum").innerText()).replace(/\D/g, "")), mains[0].min + mains[1].min, "합친 분");
    assert.equal(await phone.locator(".pd-prow:not([data-suggested])").count(), 2);
    // × 로 빼기(방금 넣은 ②) → 카드가 다시 [+ 넣기]
    assert.equal(await add.getAttribute("aria-pressed"), "true");
    await phone.locator(".pd-prow:not([data-suggested])").nth(1).locator(".drag-remove").click();
    await page.waitForFunction(() => !document.querySelector(".tr-phone .pd-phone-flow")?.textContent.includes("②"));
    assert.equal(await add.getAttribute("aria-pressed"), "false", "뺀 훈련은 다시 [+ 넣기]");
    assert.match(await add.innerText(), /\+ 오늘에 넣기/);
    const kept = await flow.innerText();
    // 새로 고쳐도 그대로(이 기기 저장)
    await open(page, "/train/run/");
    await phone.locator(".pd-phone-flow").waitFor();
    assert.equal(await phone.locator(".pd-phone-flow").innerText(), kept, "새로 고친 뒤 그대로");
    assert.match(await phone.locator(".pd-sync").innerText(), /이 기기에 저장됨/);
    await page.screenshot({ path: resolve(outputDir, "train-phone-1680.png") });
    await axe(page, "폰 미리보기 1680");
    // 플랜 화면(/plan/)도 같은 날 같은 훈련(자료 한 곳)
    await page.goto(`${baseUrl}/plan/`, { waitUntil: "domcontentloaded" });
    await page.locator(".pd-grid .pd-phone .pd-phone-flow").waitFor();
    assert.equal(await page.locator(".pd-grid .pd-phone .pd-phone-flow").innerText(), kept, "/plan/ 폰 미리보기도 같음");
    assert.deepEqual(errors, [], "폰 미리보기 1680: 콘솔 오류");
    await context.close();
  }
  // ── 움직임 줄이기(1680 · 오른쪽 칸): 날아가지 않고 바로 나타남 ──
  {
    const context = await browser.newContext({ viewport: { width: 1680, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    await open(page, "/train/run/");
    await page.locator(".tr-phone .pd-phone").waitFor();
    await page.evaluate(() => { window.__fly = 0; new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("pd-fly")) window.__fly += 1; }))).observe(document.body, { childList: true }); });
    await page.locator(".tr-side .fp-add").click();
    await page.locator(".tr-phone .pd-phone-flow").waitFor();
    assert.equal(await page.evaluate(() => window.__fly), 0, "움직임 줄이기면 날지 않음");
    await context.close();
  }
  // ── 1024 · 1180 · 1280 · 1440(1024~1679): 접은 단추 → 오른쪽에서 열림 · 뒤로 / Esc / × = 닫기 ──
  for (const [width, height] of [[1024, 768], [1180, 820], [1280, 800], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    const fold = page.locator(".tr-phone-fold");
    await fold.waitFor();
    assert.equal(await page.locator(".pd-phone").count(), 0, `${width}: 접혀 있음`);
    assert.equal(await page.locator(".tr-phone").count(), 0, `${width}: 늘 보이는 폰 칸 없음`);
    assert.equal(await fold.getAttribute("aria-expanded"), "false");
    const panel = page.locator(".tr-phone-panel");
    await fold.click();
    await panel.locator(".pd-phone").waitFor();
    const box = await panel.boundingBox();
    assert.ok(box && Math.abs(box.x + box.width - width) <= 1, `${width}: 오른쪽에 붙어 열림`);
    assert.deepEqual(await fit(page, ".tr-phone-panel"), [], `${width}: 폰 미리보기 글자 맞춤`);
    if (width === 1180 || width === 1440) await page.screenshot({ path: resolve(outputDir, `train-phone-${width}.png`) });
    await page.goBack();
    await panel.waitFor({ state: "detached" });
    assert.equal(new URL(page.url()).pathname, "/train/run/", `${width}: 뒤로 = 닫기(쪽은 그대로)`);
    await fold.click();
    await panel.waitFor();
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    await fold.click();
    await panel.waitFor();
    await panel.locator(".tr-phone-close").click();
    await panel.waitFor({ state: "detached" });
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }
  // ── 1440~1679: 자세히 서랍과 접은 폰 칸이 함께 — 서랍이 열려도 단추는 서랍 왼쪽에 보임 · [+ 넣기]는 단추로 날아감 · 폰 칸은 서랍 위 · Esc 는 맨 위(폰 칸)만 ──
  {
    const width = 1440;
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/run/");
    const fold = page.locator(".tr-phone-fold");
    const drawer = page.locator(".fp-drawer");
    const panel = page.locator(".tr-phone-panel");
    await fold.waitFor();
    await page.evaluate(() => { window.__fly = 0; new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("pd-fly")) window.__fly += 1; }))).observe(document.body, { childList: true }); });
    await page.locator(".fp-table tbody td:last-child .fp-cell:not([data-off])").first().click();
    await drawer.waitFor();
    await page.waitForTimeout(300); // 서랍 미끄러짐(0.2초)이 끝난 자리에서 잰다
    const box = await rect(page, ".fp-drawer");
    const button = await rect(page, ".tr-phone-fold");
    assert.ok(button.right <= box.x + 1, `${width}: 서랍이 열려도 접은 단추는 서랍 왼쪽 ${JSON.stringify(button)} / ${JSON.stringify(box)}`);
    const onTop = await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest(".tr-phone-fold")), { x: button.x + button.w / 2, y: button.y + button.h / 2 });
    assert.equal(onTop, true, `${width}: 접은 단추가 가려지지 않음`);
    // 서랍의 [+ 넣기] → 저장 · 카드는 (칸이 없으니) 접은 단추로 날아감.
    const title = (await page.locator(".fp-drawer-head h2").innerText()).replace(/^★/, "").trim();
    await drawer.locator(".fp-add").click();
    await page.waitForFunction(({ key, title }) => (localStorage.getItem(key) || "").includes(title), { key: DAYS_KEY, title });
    assert.equal(await page.evaluate(() => window.__fly), 1, `${width}: 카드가 접은 단추로 날아감`);
    // 서랍을 연 채 폰 칸 열기 → 폰 칸이 서랍 위(같은 자료 ①).
    await fold.click();
    await panel.locator(".pd-phone .pd-phone-flow").waitFor();
    assert.match(await panel.locator(".pd-phone-flow").innerText(), /^①/, `${width}: 폰 칸에 넣은 것 ①`);
    // 폰 칸이 미끄러져 들어온 뒤: 서랍 가운데를 누르면 폰 칸(위)이 받는다.
    const cover = await page.waitForFunction(() => { const r = document.querySelector(".fp-drawer").getBoundingClientRect(); return Boolean(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".tr-phone-panel")); }, null, { timeout: 3000 }).then(() => true, () => false);
    assert.equal(cover, true, `${width}: 폰 칸이 서랍 위`);
    assert.equal(await noOverflow(page), true, `${width}: 서랍 + 폰 칸 가로 스크롤`);
    // Esc 한 번 = 맨 위 폰 칸만 닫힘(서랍 그대로), 한 번 더 = 서랍 닫힘.
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.equal(await drawer.count(), 1, `${width}: Esc 한 번에 서랍은 그대로`);
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
    assert.equal(new URL(page.url()).pathname, "/train/run/", `${width}: 쪽은 그대로`);
    assert.deepEqual(errors, [], `${width}: 서랍 + 폰 칸 콘솔 오류`);
    await context.close();
  }
  console.log(`train (${browserName}): ${SIZES.map(([w]) => w).join("·")} · 1440 서랍(304 · 고른 칸 안 덮음 · ✕ · Esc · 초점) · 1680 · 1920 곁칸(304 · 자세히 + 폰 · 칸 → 자세히 바뀜) · fitcheck 0 ×${counts.fit} · 글자 가운데 ×${counts.center} · 트랙 크기 ${counts.sizes}개 · 밀기 힌트는 넘칠 때만(1680 · 1920 표 한 칸 · 다 들어감) · 범위 밖 → 가까운 시간 · 넣기 → 새로 고침 뒤 남음 · 오늘 N분 · 수준 칩 → 쉬운 화면 · #id 창 넣기 · 근력 · 식단 · 폰 미리보기 ×${counts.phone}(1680 곁칸 304 · ① ② · 빼기 · 새로 고침 · /plan/ 같음 · 1024~1440 접은 단추 · 1440 서랍 + 폰 칸 Esc 맨 위만) · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
