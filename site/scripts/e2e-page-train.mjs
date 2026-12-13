// 훈련(/train/) 쪽을 실제 배포 결과(dist/static)에서 브라우저로 눌러 본다(⑱-1 판 Fit · ⑱-15).
// 11 폭(320 · 360 · 390 · 430 · 768 · 800 · 820 · 1024 · 1180 · 1280 · 1440): fitcheck 0 · 칩/칸 글자 가운데(1px) · 누르는 곳 44px · 하단바 가림 0 ·
// 가로 넘침 0 · 보이는 코랄 주 버튼 1 · 트랙 그림 4크기 · 폭마다 배치(폰 카드 / 태블릿 세로 표 4칸 + 첫 칸 붙잡기 / 가로 · PC 표 60 : 자세히 40).
// 390 · 820 · 1440: 범위 밖 칸 → 가까운 시간 · [+ 넣기] → 새로 고친 뒤 남음 · [오늘 N분] · 걷기 · km/h · 유명 훈련 · 수준 칩 → 쉬운 화면.
// 옛 주소 /train/#id 창의 [+ 오늘에 넣기] · 근력 · 식단(1차 고침), 접근성(axe) · 콘솔 오류.
// 내 폰 미리보기(⑱-4): 1440 오른쪽 칸 · 1024~1280 접은 단추(열고 닫기 · 뒤로 = 닫기) · 820 아래 0, 1440 [+ 넣기] → ① ② · 합친 분 · × → [+ 넣기]로 · 새로 고침 · /plan/ 같은 날.
// 먼저 `npm run build && node scripts/prerender-static.mjs` 가 돌아 있어야 한다(`npm run test:e2e` 가 함께 돌린다).
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";
import { startStaticServer } from "./serve-static.mjs";
import { stubKmaWeather } from "./e2e-weather-stub.mjs";
import { pinPreviewDay } from "./e2e-preview-day.mjs";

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
  await page.waitForFunction(() => { const button = document.querySelector(".fp-level, .tr-tabs button"); return Boolean(button) && Object.keys(button).some((key) => key.startsWith("__react")); });
  return response;
}
const tab = (page, name) => page.locator(`.tr-tabs .ui-seg button:has-text("${name}")`).click();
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
  const full = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 16000));
  if (full > size.height) { await page.setViewportSize({ width: size.width, height: full }); await page.waitForTimeout(300); }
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
  return { over: wrap.scrollWidth > wrap.clientWidth + 1, flag: box.dataset.overflow, hint: hint.width > 0 && hint.height > 0, bar: wrap.offsetHeight - wrap.clientHeight, overflowX: getComputedStyle(wrap).overflowX };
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
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: phone });
    await stubKmaWeather(context); // 윗줄 날씨 칩: 기상청 예보 파일(합친 뒤 404 콘솔 오류 막기)
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");

    // ── 모든 폭: 겹침 · 잘림 · 글자 가운데 · 하단바 가림 0, 가로 넘침 0, 주 버튼 하나 ──
    assert.equal(await noOverflow(page), true, `${width}: 가로 스크롤`);
    assert.deepEqual(await fit(page, ".tr"), [], `${width}: 글자 맞춤(fitcheck)`);
    const center = [
      ...(await offCenter(page, ".fp .ui-chip, .fp-mode button, .fp-today, .fp-colbtn, .tr-tabs .ui-seg button")),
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
    // 내 폰 미리보기: PC 1440~ 칸 하나 · 태블릿 가로 접은 단추 하나 · 그보다 좁으면 DOM 0.
    if (width >= 1440) await page.locator(".tr-phone .pd-phone").waitFor();
    if (width >= 1024 && width < 1440) await page.locator(".tr-phone-fold").waitFor();
    const phoneUi = await page.evaluate(() => ({ phone: document.querySelectorAll(".pd-phone").length, fold: document.querySelectorAll(".tr-phone-fold").length }));
    assert.deepEqual(phoneUi, width >= 1440 ? { phone: 1, fold: 0 } : width >= 1024 ? { phone: 0, fold: 1 } : { phone: 0, fold: 0 }, `${width}: 폰 미리보기 ${JSON.stringify(phoneUi)}`);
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
        assert.equal((await tableSwipe(page)).hint, false, `${width}: 끝까지 밀면 힌트 없음`);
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
        // 태블릿 가로 · PC: 표 60 : 자세히 40, 자세히 트랙은 크게.
        const side = await rect(page, ".fp-side");
        const body = await rect(page, ".fp-body");
        const share = side.w / body.w;
        assert.ok(share > 0.36 && share < 0.44, `${width}: 자세히 몫 ${share.toFixed(2)}`);
        assert.equal(await page.locator(".fp-side [data-size=large]").count(), 1);
        assert.deepEqual(await visiblePrimary(page), ["+ 오늘에 넣기"], `${width}: 주 버튼은 자세히의 [넣기]`);
      }
    }

    if (FLOW.has(width)) {
      const sheet = page.locator("dialog.fp-sheet[open]");
      const detailTitle = async () => (await (wide ? page.locator(".fp-side .fp-dtitle") : sheet.locator(".ui-modal-head h2")).innerText()).replace(/^★/, "").trim();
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
      assert.equal(await detailTitle(), "LSD 60분", `${width}: 가까운 시간 자세히`);
      if (!wide) {
        assert.equal(await sheet.locator("[data-size=large]").count(), 1, `${width}: 시트 트랙 크게`);
        if (width === 390) await axe(page, `자세히 시트 ${width}`);
        await page.screenshot({ path: resolve(outputDir, `train-fit-detail-${width}.png`) });
      }
      // ── [+ 오늘에 넣기] → 블록 줄에 진짜 저장(준비 · 마무리 제안은 흐리게) → 새로 고쳐도 남음 ──
      const addIn = wide ? page.locator(".fp-side .fp-add") : sheet.locator(".fp-add");
      await addIn.click();
      await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("LSD 60분"), DAYS_KEY);
      assert.match(await addIn.innerText(), /넣었어요/, `${width}: 넣음 표시`);
      if (!wide) { await page.keyboard.press("Escape"); await sheet.waitFor({ state: "detached" }).catch(() => {}); }
      const titles = await savedTitles(page);
      assert.ok(titles.includes("LSD 60분"), `${width}: 저장 ${titles}`);
      assert.ok(titles.some((title) => title.startsWith("~")), `${width}: 준비 · 마무리 제안 ${titles}`);
      const line = await page.locator(".fp-todayline li").count();
      assert.equal(line, titles.length, `${width}: 오늘 줄`);
      assert.ok(await page.locator(".fp-todayline li[data-suggested]").count() >= 1, `${width}: 제안은 흐리게`);
      await page.reload({ waitUntil: "domcontentloaded" });
      await open(page, "/train/");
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
        assert.match(await page.locator(".fp-side .fp-pv").innerText(), /\/km/);
        await page.locator(".fp-kmh").click();
        assert.equal(await page.locator(".fp-kmh").getAttribute("aria-pressed"), "true");
        assert.match(await page.locator(".fp-side .fp-pv").innerText(), /km\/h/, `${width}: km/h`);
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
      await axe(page, `훈련 고르기 ${width}`);
      await page.screenshot({ path: resolve(outputDir, `train-fit-${width}.png`), fullPage: true });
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

  // ── 아주 넓은 폭(검사용 1680 · 1920): 넘침 표시가 실제와 같고, 7칸이 다 들어가면 가로 막대 · 밀기 힌트가 없다 ──
  // 60 : 40 에서도 이제 다 들어가요(PC 칸은 칸 폭에 맞춤). 자세히를 표 아래로 내린 넓은 표에서도 "다 들어감"을 따로 잰다.
  for (const [width, height] of [[1680, 1000], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    const now = await tableSwipe(page);
    assert.equal(now.overflowX, "auto", `${width}: 표 상자 overflow-x auto`);
    assert.equal(now.flag, String(now.over), `${width}: 넘침 표시 ${JSON.stringify(now)}`);
    assert.equal(now.hint, now.over, `${width}: 넘칠 때만 밀기 힌트 ${JSON.stringify(now)}`);
    await page.addStyleTag({ content: ".fp-body { grid-template-columns: minmax(0, 1fr) !important; }" });
    await page.waitForFunction(() => document.querySelector(".fp-tablebox").dataset.overflow === "false");
    const fits = await tableSwipe(page);
    assert.equal(fits.over, false, `${width}: 7칸이 다 들어감 ${JSON.stringify(fits)}`);
    assert.equal(fits.hint, false, `${width}: 다 들어가면 밀기 힌트 없음`);
    assert.ok(fits.bar <= 0, `${width}: 다 들어가면 가로 막대 없음 ${fits.bar}`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 찾기(⌘K)의 옛 주소 /train/#id → 그 훈련법 창, [+ 오늘에 넣기] 진짜 저장 ──
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/#yasso-800");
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
    // 창을 닫으면 고르기의 제 주 버튼이 다시 보여요(PC 자세히 [+ 오늘에 넣기] · 폰 하단 [오늘 N분]).
    const back = await visiblePrimary(page);
    assert.equal(back.length, 1, `${width}: 닫은 뒤 주 버튼 하나 ${back}`);
    assert.match(back[0], width >= 1024 ? /^\+ 오늘에 넣기$/ : /^오늘 \d+분$/, `${width}: 닫은 뒤 고르기 주 버튼 다시 보임`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await open(page, "/train/");
    assert.ok((await savedTitles(page)).includes("야소 800"), `${width}: 새로 고친 뒤 남음`);
    assert.deepEqual(errors, [], `${width}: 콘솔 오류`);
    await context.close();
  }

  // ── 근력 · 식단(1차 고침: 이름 "근력" · 안 되는 버튼 숨김 · 없는 설정 글 없음) ──
  for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce", hasTouch: width < 768 });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    await tab(page, "근력");
    await page.waitForSelector(".tr-stage .tr-full");
    assert.equal(await noOverflow(page), true, `${width}: 근력 가로 스크롤`);
    const gymText = await page.locator(".tr-gym").innerText();
    for (const gone of ["오늘 플랜의 헬스", "헬스 루틴", "러너 헬스", "이 루틴 시작", "이 프로그램 시작", "누르면", "설정에서"]) assert.ok(!gymText.includes(gone), `${width}: 근력에 ${gone} 없음`);
    if (width === 1440) {
      await page.waitForFunction(() => { const img = document.querySelector(".tr-stage .tr-full"); return img.complete && img.naturalWidth > 0; });
      assert.ok(await page.locator(".tr-dot").count() >= 5, "몸 지도 점");
      await page.locator('.tr-dot[aria-label="종아리 보기"]').click();
      await page.waitForSelector(".tr-zimg img");
      assert.equal(await page.locator("#tr-part-title").innerText(), "종아리");
      await page.locator(".tr-inset").click();
      await page.waitForSelector(".tr-stage .tr-full");
      assert.equal(await page.locator(".tr-mtb tr").count(), 7, "동작 자세히: 같은 틀 7줄");
      await page.locator('.tr-pgs button:has-text("러너 종아리 강화")').click();
      assert.equal(await page.locator(".tr-wk button").count(), 4, "4주 프로그램");
      assert.deepEqual(await visiblePrimary(page), ["휴대폰으로 따라 하기"], "근력: 코랄 1개");
    }
    // 루틴 [+ 오늘에 넣기]는 진짜 저장.
    await page.locator('.tr-routine button:has-text("+ 오늘에 넣기")').click();
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("근력"), DAYS_KEY);
    await axe(page, `근력 ${width}`);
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
  // ── 내 폰 미리보기(⑱-4) · PC 1440: [+ 넣기] → ① → ② · 합친 분 · × → 카드가 [+ 넣기]로 · 새로 고침 · /plan/ 같은 날 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    const phone = page.locator(".tr-phone .pd-phone");
    await phone.waitFor();
    assert.equal(await phone.locator("h2").innerText(), "내 폰 미리보기");
    assert.equal((await phone.locator(".pd-sync").innerText()).trim(), "", "넣기 전 위 표시 없음");
    for (const fake of ["폰과 맞춰짐", "폰에 알림", "전송"]) assert.equal(await page.getByText(fake).count(), 0, `${fake} 없음`);
    // 날아가는 카드(.pd-fly)를 센다.
    await page.evaluate(() => { window.__fly = 0; new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("pd-fly")) window.__fly += 1; }))).observe(document.body, { childList: true }); });
    const add = page.locator(".fp-side .fp-add");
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
    await open(page, "/train/");
    await phone.locator(".pd-phone-flow").waitFor();
    assert.equal(await phone.locator(".pd-phone-flow").innerText(), kept, "새로 고친 뒤 그대로");
    assert.match(await phone.locator(".pd-sync").innerText(), /이 기기에 저장됨/);
    await page.screenshot({ path: resolve(outputDir, "train-phone-1440.png") });
    await axe(page, "폰 미리보기 1440");
    // 플랜 화면(/plan/)도 같은 날 같은 훈련(자료 한 곳)
    await page.goto(`${baseUrl}/plan/`, { waitUntil: "domcontentloaded" });
    await page.locator(".pd-grid .pd-phone .pd-phone-flow").waitFor();
    assert.equal(await page.locator(".pd-grid .pd-phone .pd-phone-flow").innerText(), kept, "/plan/ 폰 미리보기도 같음");
    assert.deepEqual(errors, [], "폰 미리보기 1440: 콘솔 오류");
    await context.close();
  }
  // ── 움직임 줄이기: 날아가지 않고 바로 나타남 ──
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    await open(page, "/train/");
    await page.locator(".tr-phone .pd-phone").waitFor();
    await page.evaluate(() => { window.__fly = 0; new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("pd-fly")) window.__fly += 1; }))).observe(document.body, { childList: true }); });
    await page.locator(".fp-side .fp-add").click();
    await page.locator(".tr-phone .pd-phone-flow").waitFor();
    assert.equal(await page.evaluate(() => window.__fly), 0, "움직임 줄이기면 날지 않음");
    await context.close();
  }
  // ── 태블릿 가로 1024 · 1180 · 1280: 접은 단추 → 오른쪽에서 열림 · 뒤로 / Esc / × = 닫기 ──
  for (const [width, height] of [[1024, 768], [1180, 820], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await stubKmaWeather(context);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await open(page, "/train/");
    const fold = page.locator(".tr-phone-fold");
    await fold.waitFor();
    assert.equal(await page.locator(".pd-phone").count(), 0, `${width}: 접혀 있음`);
    assert.equal(await fold.getAttribute("aria-expanded"), "false");
    const panel = page.locator(".tr-phone-panel");
    await fold.click();
    await panel.locator(".pd-phone").waitFor();
    const box = await panel.boundingBox();
    assert.ok(box && Math.abs(box.x + box.width - width) <= 1, `${width}: 오른쪽에 붙어 열림`);
    assert.deepEqual(await fit(page, ".tr-phone-panel"), [], `${width}: 폰 미리보기 글자 맞춤`);
    if (width === 1180) await page.screenshot({ path: resolve(outputDir, `train-phone-${width}.png`) });
    await page.goBack();
    await panel.waitFor({ state: "detached" });
    assert.equal(new URL(page.url()).pathname, "/train/", `${width}: 뒤로 = 닫기(쪽은 그대로)`);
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
  console.log(`train (${browserName}): ${SIZES.map(([w]) => w).join("·")} · fitcheck 0 ×${counts.fit} · 글자 가운데 ×${counts.center} · 트랙 크기 ${counts.sizes}개 · 밀기 힌트는 넘칠 때만(+1680 · 1920 다 들어감) · 범위 밖 → 가까운 시간 · 넣기 → 새로 고침 뒤 남음 · 오늘 N분 · 수준 칩 → 쉬운 화면 · #id 창 넣기 · 근력 · 식단 · 폰 미리보기 ×${counts.phone}(1440 ① ② · 빼기 · 새로 고침 · /plan/ 같음 · 태블릿 가로 접은 단추) · axe 0 · console error 0`);
} finally {
  await browser.close();
  server?.close();
}
